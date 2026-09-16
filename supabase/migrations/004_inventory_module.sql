-- Inventory and Order Imports Schema (v2 Module)

-- Stock master per SKU per business
CREATE TABLE IF NOT EXISTS inventory_items (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id             uuid REFERENCES businesses(id) ON DELETE CASCADE,
  product_name            text NOT NULL,
  sku                     text,
  platform_ids            jsonb DEFAULT '{}',
  unit                    text DEFAULT 'piece',
  low_stock_days          int  DEFAULT 7,
  low_stock_units         int  DEFAULT 5,
  restock_returns         boolean DEFAULT true,
  velocity_window_days    int  DEFAULT 30,
  created_at              timestamptz DEFAULT now(),
  UNIQUE(business_id, sku)
);

-- Immutable event ledger — source of truth for all stock levels
CREATE TABLE IF NOT EXISTS stock_transactions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id         uuid REFERENCES businesses(id) ON DELETE CASCADE,
  inventory_item_id   uuid REFERENCES inventory_items(id) ON DELETE CASCADE,
  transaction_type    text NOT NULL,
  quantity            int  NOT NULL,
  transaction_date    date NOT NULL,
  platform            text,
  order_id            text,
  order_item_id       text,
  import_id           uuid,
  notes               text,
  created_at          timestamptz DEFAULT now()
);

-- Import history
CREATE TABLE IF NOT EXISTS order_imports (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id         uuid REFERENCES businesses(id) ON DELETE CASCADE,
  file_name           text,
  platform            text,
  report_type         text,
  rows_total          int,
  rows_imported       int,
  rows_skipped        int,
  rows_warning        int,
  date_range_start    date,
  date_range_end      date,
  imported_at         timestamptz DEFAULT now(),
  imported_by         uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Return events
CREATE TABLE IF NOT EXISTS returns (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id         uuid REFERENCES businesses(id) ON DELETE CASCADE,
  inventory_item_id   uuid REFERENCES inventory_items(id) ON DELETE CASCADE,
  quantity            int NOT NULL,
  return_date         date,
  platform            text,
  order_id            text,
  return_reason       text,
  restock_included    boolean DEFAULT true,
  import_id           uuid REFERENCES order_imports(id) ON DELETE CASCADE,
  created_at          timestamptz DEFAULT now()
);

-- Invoice file storage metadata
CREATE TABLE IF NOT EXISTS invoice_files (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id     uuid REFERENCES businesses(id) ON DELETE CASCADE,
  invoice_type    text,
  platform        text,
  file_name       text,
  storage_path    text,
  invoice_date    date,
  month_year      text,
  notes           text,
  uploaded_at     timestamptz DEFAULT now(),
  uploaded_by     uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

-- RLS Enablement
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_files ENABLE ROW LEVEL SECURITY;

-- Note: RLS policies depend on existing 003_helpers.sql (e.g. is_business_member function)
