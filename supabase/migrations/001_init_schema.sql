-- ============================================================
-- Meemo — Migration 001: Core Schema
-- Run this in your Supabase SQL editor
-- ============================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================
-- TABLE: businesses
-- ============================================================
create table if not exists public.businesses (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references auth.users(id) on delete cascade,
  name            text not null,
  default_margin  numeric(5, 2) not null default 30.00,
  -- Stores category -> GST% map: {"Electronics": 18, "Books": 0, ...}
  gst_category_map jsonb not null default '{
    "Books": 0,
    "Clothing": 5,
    "Electronics": 18,
    "Furniture": 18,
    "Home Decor": 18,
    "Kitchen": 18,
    "Custom": 0
  }'::jsonb,
  created_at      timestamptz not null default now()
);

comment on table public.businesses is 'Each business entity (e.g. Rizz Living, Kiara Homes)';

-- ============================================================
-- TABLE: business_members
-- ============================================================
create table if not exists public.business_members (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null default 'owner' check (role in ('owner', 'member')),
  joined_at    timestamptz not null default now(),
  unique(business_id, user_id)
);

comment on table public.business_members is 'Maps users to businesses they have access to';

-- ============================================================
-- TABLE: products
-- ============================================================
create table if not exists public.products (
  id                    uuid primary key default gen_random_uuid(),
  business_id           uuid not null references public.businesses(id) on delete cascade,

  -- Editable fields
  product_name          text not null default '',
  category              text not null default 'Custom',
  quantity              integer not null default 1 check (quantity >= 1),
  purchase_price        numeric(12, 2) not null default 0,
  purchase_gst_pct      numeric(5, 2) not null default 0,
  transportation_cost   numeric(12, 2) not null default 0,
  packaging_cost        numeric(12, 2) not null default 0,
  misc_cost             numeric(12, 2) not null default 0,
  target_margin_pct     numeric(5, 2) not null default 30,
  actual_listing_price  numeric(12, 2) not null default 0,
  notes                 text not null default '',

  -- Custom column values stored as JSON: { "col_uuid": "value", ... }
  custom_values         jsonb not null default '{}',

  -- For manual row ordering
  sort_order            integer not null default 0,

  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

comment on table public.products is 'Products belonging to a business with all cost/GST input fields';
comment on column public.products.custom_values is 'Key-value map of custom column id to user-supplied value';

-- ============================================================
-- TABLE: custom_columns
-- ============================================================
create table if not exists public.custom_columns (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id) on delete cascade,
  name         text not null,
  type         text not null default 'text' check (type in ('text', 'number')),
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

comment on table public.custom_columns is 'User-defined extra columns per business';

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_business_members_user_id
  on public.business_members(user_id);

create index if not exists idx_business_members_business_id
  on public.business_members(business_id);

create index if not exists idx_products_business_id
  on public.products(business_id);

create index if not exists idx_products_sort_order
  on public.products(business_id, sort_order);

create index if not exists idx_products_created_at
  on public.products(created_at);

create index if not exists idx_custom_columns_business_id
  on public.custom_columns(business_id);

-- ============================================================
-- updated_at auto-trigger for products
-- ============================================================
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();
