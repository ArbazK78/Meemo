-- ============================================================
-- Meemo — Migration 003: Seed defaults & helper views
-- Run AFTER 002_rls_policies.sql
-- ============================================================

-- ============================================================
-- View: products_with_meta (optional convenience view)
-- Returns products joined with business name for exports
-- ============================================================
create or replace view public.products_with_meta as
select
  p.*,
  b.name         as business_name,
  b.default_margin as business_default_margin
from public.products p
join public.businesses b on b.id = p.business_id;

-- RLS on views is inherited from underlying tables in Supabase
-- so no additional policy needed here.

-- ============================================================
-- Function: duplicate_product
-- Copies a product row and returns the new id
-- ============================================================
create or replace function public.duplicate_product(p_product_id uuid)
returns uuid as $$
declare
  v_new_id uuid;
begin
  insert into public.products (
    business_id, product_name, category, quantity,
    purchase_price, purchase_gst_pct, transportation_cost,
    packaging_cost, misc_cost, target_margin_pct,
    actual_listing_price, notes, custom_values, sort_order
  )
  select
    business_id,
    product_name || ' (copy)',
    category, quantity,
    purchase_price, purchase_gst_pct, transportation_cost,
    packaging_cost, misc_cost, target_margin_pct,
    actual_listing_price, notes, custom_values,
    sort_order + 1
  from public.products
  where id = p_product_id
  returning id into v_new_id;

  return v_new_id;
end;
$$ language plpgsql security definer;
