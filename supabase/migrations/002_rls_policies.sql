-- ============================================================
-- Meemo — Migration 002: Row Level Security Policies
-- Run AFTER 001_init_schema.sql
-- ============================================================

-- ============================================================
-- Enable RLS on all tables
-- ============================================================
alter table public.businesses       enable row level security;
alter table public.business_members enable row level security;
alter table public.products         enable row level security;
alter table public.custom_columns   enable row level security;

-- ============================================================
-- Helper function: is the current user a member of a business?
-- ============================================================
create or replace function public.is_business_member(p_business_id uuid)
returns boolean as $$
  select exists (
    select 1 from public.business_members
    where business_id = p_business_id
      and user_id = auth.uid()
  );
$$ language sql security definer stable;

-- ============================================================
-- BUSINESSES policies
-- ============================================================
-- SELECT: user can see businesses they are a member of
create policy "businesses_select"
  on public.businesses for select
  using (public.is_business_member(id));

-- INSERT: any authenticated user can create a business
create policy "businesses_insert"
  on public.businesses for insert
  with check (auth.uid() = owner_id);

-- UPDATE: only the owner can update business settings
create policy "businesses_update"
  on public.businesses for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- DELETE: only the owner can delete the business
create policy "businesses_delete"
  on public.businesses for delete
  using (auth.uid() = owner_id);

-- ============================================================
-- BUSINESS_MEMBERS policies
-- ============================================================
-- SELECT: members can see the membership rows for their businesses
create policy "business_members_select"
  on public.business_members for select
  using (
    user_id = auth.uid()
    or public.is_business_member(business_id)
  );

-- INSERT: only the business owner can add members
--         owner inserting themselves is handled by create flow
create policy "business_members_insert"
  on public.business_members for insert
  with check (
    -- allow self-insert when creating a business (owner_id check done at business level)
    user_id = auth.uid()
    or exists (
      select 1 from public.businesses
      where id = business_id and owner_id = auth.uid()
    )
  );

-- DELETE: owner can remove members; members can remove themselves
create policy "business_members_delete"
  on public.business_members for delete
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.businesses
      where id = business_id and owner_id = auth.uid()
    )
  );

-- ============================================================
-- PRODUCTS policies
-- ============================================================
-- SELECT: members of the business can view products
create policy "products_select"
  on public.products for select
  using (public.is_business_member(business_id));

-- INSERT: members of the business can add products
create policy "products_insert"
  on public.products for insert
  with check (public.is_business_member(business_id));

-- UPDATE: members of the business can edit products
create policy "products_update"
  on public.products for update
  using (public.is_business_member(business_id))
  with check (public.is_business_member(business_id));

-- DELETE: members of the business can delete products
create policy "products_delete"
  on public.products for delete
  using (public.is_business_member(business_id));

-- ============================================================
-- CUSTOM_COLUMNS policies
-- ============================================================
create policy "custom_columns_select"
  on public.custom_columns for select
  using (public.is_business_member(business_id));

create policy "custom_columns_insert"
  on public.custom_columns for insert
  with check (public.is_business_member(business_id));

create policy "custom_columns_update"
  on public.custom_columns for update
  using (public.is_business_member(business_id))
  with check (public.is_business_member(business_id));

create policy "custom_columns_delete"
  on public.custom_columns for delete
  using (public.is_business_member(business_id));
