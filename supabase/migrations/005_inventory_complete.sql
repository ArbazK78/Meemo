-- ============================================================
-- Meeqo — Migration 005: Complete Inventory, Returns & Image Storage
-- Run this in your Supabase SQL Editor
-- ============================================================

-- 1. Real-world Product Category Enum
DO $$ BEGIN
  CREATE TYPE product_category AS ENUM (
    'Electronics',
    'Fashion',
    'Home & Kitchen',
    'Beauty & Personal Care',
    'Sports & Fitness',
    'Toys & Baby Products',
    'Books & Stationery',
    'Grocery & Gourmet Foods',
    'Automotive & Accessories',
    'Jewelry & Accessories',
    'Other'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. Inventory Items Table
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id             uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  product_name            text NOT NULL,
  sku                     text NOT NULL,
  category                text NOT NULL DEFAULT 'Other',
  description             text,
  price                   numeric(12, 2) NOT NULL DEFAULT 0.00,
  cost_price              numeric(12, 2) NOT NULL DEFAULT 0.00,
  image_url               text,
  hsn_code                text,
  platform_ids            jsonb NOT NULL DEFAULT '{}'::jsonb, -- e.g. {"asin": "...", "fsn": "..."}
  unit                    text NOT NULL DEFAULT 'piece',
  low_stock_days          int NOT NULL DEFAULT 7,
  low_stock_units         int NOT NULL DEFAULT 5,
  restock_returns         boolean NOT NULL DEFAULT true,
  velocity_window_days    int NOT NULL DEFAULT 30,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  UNIQUE(business_id, sku)
);

-- In case inventory_items already existed, ensure new columns are present
ALTER TABLE public.inventory_items 
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Other',
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS price numeric(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS cost_price numeric(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS hsn_code text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 3. Stock Transactions (Event Ledger)
CREATE TABLE IF NOT EXISTS public.stock_transactions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id         uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  inventory_item_id   uuid NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  transaction_type    text NOT NULL, -- 'initial_stock' | 'sale' | 'return' | 'adjustment'
  quantity            int NOT NULL,
  transaction_date    date NOT NULL DEFAULT CURRENT_DATE,
  platform            text DEFAULT 'manual', -- 'manual' | 'flipkart' | 'amazon' | 'meesho'
  order_id            text,
  order_item_id       text,
  import_id           uuid,
  notes               text,
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- 4. Returns Events Table
CREATE TABLE IF NOT EXISTS public.returns (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id         uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  inventory_item_id   uuid REFERENCES public.inventory_items(id) ON DELETE SET NULL,
  quantity            int NOT NULL DEFAULT 1,
  return_date         date DEFAULT CURRENT_DATE,
  platform            text DEFAULT 'manual',
  order_id            text,
  return_reason       text,
  return_type         text DEFAULT 'customer_return', -- 'customer_return' | 'rto' | 'courier_return'
  restock_included    boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- 5. Indexes for fast retrieval
CREATE INDEX IF NOT EXISTS idx_inventory_items_biz ON public.inventory_items(business_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_sku ON public.inventory_items(business_id, sku);
CREATE INDEX IF NOT EXISTS idx_stock_transactions_biz_item ON public.stock_transactions(business_id, inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_returns_biz ON public.returns(business_id);

-- 6. Enable Row Level Security (RLS)
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.returns ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies for inventory_items
DROP POLICY IF EXISTS "inventory_items_select" ON public.inventory_items;
CREATE POLICY "inventory_items_select" ON public.inventory_items
  FOR SELECT USING (public.is_business_member(business_id));

DROP POLICY IF EXISTS "inventory_items_insert" ON public.inventory_items;
CREATE POLICY "inventory_items_insert" ON public.inventory_items
  FOR INSERT WITH CHECK (public.is_business_member(business_id));

DROP POLICY IF EXISTS "inventory_items_update" ON public.inventory_items;
CREATE POLICY "inventory_items_update" ON public.inventory_items
  FOR UPDATE USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

DROP POLICY IF EXISTS "inventory_items_delete" ON public.inventory_items;
CREATE POLICY "inventory_items_delete" ON public.inventory_items
  FOR DELETE USING (public.is_business_member(business_id));

-- 8. RLS Policies for stock_transactions
DROP POLICY IF EXISTS "stock_transactions_select" ON public.stock_transactions;
CREATE POLICY "stock_transactions_select" ON public.stock_transactions
  FOR SELECT USING (public.is_business_member(business_id));

DROP POLICY IF EXISTS "stock_transactions_insert" ON public.stock_transactions;
CREATE POLICY "stock_transactions_insert" ON public.stock_transactions
  FOR INSERT WITH CHECK (public.is_business_member(business_id));

DROP POLICY IF EXISTS "stock_transactions_update" ON public.stock_transactions;
CREATE POLICY "stock_transactions_update" ON public.stock_transactions
  FOR UPDATE USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

DROP POLICY IF EXISTS "stock_transactions_delete" ON public.stock_transactions;
CREATE POLICY "stock_transactions_delete" ON public.stock_transactions
  FOR DELETE USING (public.is_business_member(business_id));

-- 9. RLS Policies for returns
DROP POLICY IF EXISTS "returns_select" ON public.returns;
CREATE POLICY "returns_select" ON public.returns
  FOR SELECT USING (public.is_business_member(business_id));

DROP POLICY IF EXISTS "returns_insert" ON public.returns;
CREATE POLICY "returns_insert" ON public.returns
  FOR INSERT WITH CHECK (public.is_business_member(business_id));

DROP POLICY IF EXISTS "returns_update" ON public.returns;
CREATE POLICY "returns_update" ON public.returns
  FOR UPDATE USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

DROP POLICY IF EXISTS "returns_delete" ON public.returns;
CREATE POLICY "returns_delete" ON public.returns
  FOR DELETE USING (public.is_business_member(business_id));

-- 10. Product Images Storage Bucket Setup
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public Read Product Images" ON storage.objects;
CREATE POLICY "Public Read Product Images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Auth Insert Product Images" ON storage.objects;
CREATE POLICY "Auth Insert Product Images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'product-images' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Auth Update Product Images" ON storage.objects;
CREATE POLICY "Auth Update Product Images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'product-images' AND auth.role() = 'authenticated');
