# Meemo — Product Requirements Document
> Status: ✅ FINAL — ready for implementation
> Last updated: September 2026

---

## Problem Statement

Rizwan and his wife run a multi-platform e-commerce business (Kiono/KIYOZA) with 200+ SKUs across Flipkart, Amazon, and Meesho. All inventory tracking, GST calculation, and invoice management is currently manual or mental. Unsustainable at current scale (17–54 orders/day) and will break as the business grows.

---

## Users

| User | Role | Behaviour |
|---|---|---|
| Rizwan | Owner / developer | Prefers PDFs, technical, power user |
| Wife | Co-operator | Prefers Excel, non-technical, needs clean UX |

Two concurrent users maximum. Internal tool — not public-facing.

---

## Module Roadmap

```
Meemo Platform
├── Module 1: GST & Margins         ✅ BUILT (Meemo v1)
├── Module 2: Inventory Management  🔲 BUILD NEXT
│   ├── Stock setup (manual + import)
│   ├── Order report upload (PDF / Excel / CSV / TSV)
│   ├── Returns tab
│   └── Dashboard (Daily / Weekly / Monthly)
├── Module 3: Invoices              🔲 PHASE 2
│   ├── Sale invoices (platform-generated)
│   └── Purchase invoices (supplier)
└── Cross-module: Export Reports    🔲 Per module, throughout
```

---

## Tech Stack (locked)

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite + TailwindCSS v4 |
| UI | ShadCN UI, Radix UI, Lucide Icons |
| Table / Data | TanStack Table v8, TanStack Query v5 |
| Routing | React Router v6 |
| Backend | Java 21 + Spring Boot 3.x |
| Concurrency | Virtual Threads (Project Loom) + Structured Concurrency |
| Primary DB | PostgreSQL (via Supabase) |
| Auth | Supabase Auth (JWT) |
| File storage | Supabase Storage (invoice files only) |
| Deploy | Vercel (frontend) + Railway / Render (Spring Boot) |

---

## Module 1: GST & Margins ✅ (DONE — Meemo v1)

Fully built. See existing codebase. Key features:
- Per-product cost entry with inline editing and auto-save
- Live calculated fields: input GST, total cost, suggested price, output GST, GST payable, profit, margin %
- Category → GST% auto-fill with per-business override map
- CSV import with preview/skip UI
- Multi-business support
- Custom columns (JSONB)

---

## Module 2: Inventory Management 🔲

### 2.1 Initial Stock Setup

**Manual entry (always available):**
- Required: Product Name only
- Optional: SKU, FSN (Flipkart), ASIN (Amazon), Meesho SKU ID, Unit, Initial Quantity
- Same inline-editing UX as Meemo v1 product table

**File import (for bulk setup):**
- Supported: PDF, Excel (.xlsx/.xls), CSV, TSV (.txt)
- Parser handles all formats — format auto-detected by content sniffing, NOT file extension
- Amazon reports come as `.txt` (TSV) — extension cannot be trusted

### 2.2 Product Identifier Strategy

| Context | Primary ID | Secondary / Fallback |
|---|---|---|
| Import matching | Seller SKU (`sku` column) | FSN, ASIN, product name |
| Manual entry | Product Name | SKU and platform IDs optional |
| Cross-platform | Same SKU across platforms → shared inventory row | Configurable |

All three platforms expose `sku` (Flipkart), `sku` (Amazon), `SKU ID` (Meesho) — normalised to `sku` internally.

### 2.3 Inventory Pool Configuration

Set at business onboarding, editable in Settings:
- **Shared pool (default):** One stock count per SKU, depleted by sales from any platform
- **Split pool:** Each platform maintains its own stock bucket per SKU

### 2.4 Import Pipeline

The core of the module. Mirrors Rizwan's CPM planner MSP/Primavera import from VisiLean.

```
User selects file (any format)
        ↓
[Spring Boot] Format detector
  → Sniff delimiter: tab = TSV, comma = CSV, binary = PDF/Excel
  → NOT based on file extension
        ↓
[Spring Boot] Platform detector
  → Match column fingerprint against known platforms
  → Flipkart Fulfillment: ["order_item_id", "sku", "fsn", "order_item_status"]
  → Flipkart Sales:       ["Seller GSTIN", "FSN", "Event Type", "Seller Share"]
  → Amazon Orders:        ["amazon-order-id", "sku", "asin", "item-status"] + tab delimiter
  → Meesho:               TBD when schema confirmed
  → Unknown:              User manually assigns columns
        ↓
[Spring Boot] Column mapper
  → Known platform: auto-maps all columns
  → Unknown/partial: returns unmapped columns to client
        ↓
[Client] Mapping UI (if needed)
  → Dropdown per unmapped column: assign to our field or "skip"
        ↓
[Client] Preview screen
  → ✅ Green: valid rows — will import
  → ⚠️  Amber: rows with warnings — imports with flag
  → ❌ Red: invalid rows — skipped, shown to user
  → Summary: "X will import, Y will skip, Z warnings"
        ↓
User confirms
        ↓
[Spring Boot] Batch processing via virtual threads
  → Parallel row parsing (StructuredTaskScope)
  → Transaction classification per row (see logic below)
  → Batch insert to stock_transactions
        ↓
Response: { imported: N, skipped: M, warnings: [...], date_range: {...} }
```

### 2.5 Transaction Classification Logic

**Flipkart Fulfillment Report:**
```
return_id IS NOT NULL          → type='return',  qty=+quantity  (stock back IN)
order_cancellation_date IS NOT NULL → SKIP       (no inventory impact)
else                           → type='sale',    qty=-quantity  (stock OUT)
```

**Flipkart Sales Report:**
```
Event Type = 'Return'          → type='return',  qty=+quantity
Event Type = 'Cancellation'    → SKIP
Event Type = 'Sale'            → type='sale',    qty=-quantity
```

**Amazon Orders Report (TSV):**
```
order-status = 'Shipped'       → type='sale',    qty=-quantity
order-status = 'Cancelled'     → SKIP
order-status = 'Pending'       → SKIP (hold, re-evaluate on next import)
order-status = 'Returned'      → type='return',  qty=+quantity
```
Note: `item-price` is TOTAL for the quantity row — divide by `quantity` for unit price if needed.

### 2.6 Stock Calculation (Event-Sourced Ledger)

Never store current stock as a mutable number. Always derived:

```sql
SELECT
  ii.sku,
  ii.product_name,
  SUM(CASE WHEN st.transaction_type IN ('initial_stock','return') THEN st.quantity
           WHEN st.transaction_type = 'sale' THEN -st.quantity
           ELSE 0 END) AS current_stock
FROM inventory_items ii
JOIN stock_transactions st ON st.inventory_item_id = ii.id
WHERE ii.business_id = $1
  AND st.transaction_date BETWEEN $2 AND $3  -- dashboard filter
GROUP BY ii.id, ii.sku, ii.product_name;
```

Benefits: fully auditable, reversible (delete a bad import = stock corrects itself), time-filterable.

### 2.7 Low Stock Detection (two-mode)

**Mode 1 — Time-based (primary, when enough data exists):**
```
sales_velocity = units_sold_last_30_days / 30   -- rolling average
days_remaining = current_stock / sales_velocity
IF days_remaining < threshold (default: 7 days) → LOW STOCK warning
```
- 30-day rolling average (confirmed, default)
- Per-product configurable window (later)
- Shows: "~N days of stock remaining at current sales rate"

**Mode 2 — Unit count fallback (when < 30 days of sales data):**
```
IF current_stock < 5 → LOW STOCK warning
```
- Fallback threshold: 5 units (configurable per business in settings)
- Shows: "Low stock — N units remaining"

### 2.8 Dashboard

**Filters:** Daily | Weekly | Monthly (toggle, persisted per session)

**Empty states:**
- No stock set up → "Add your first products to start tracking inventory"
- Stock exists, no report for period → "No order data for [date]. Upload your report to update stock."

**Summary cards:**
- Total SKUs tracked
- Units sold (in filter period)
- Units remaining (total across all SKUs)
- Low stock alerts count (clickable → filtered table)
- Returns in period

**Inventory table columns:**
| Column | Description |
|---|---|
| Product Name | |
| SKU | |
| Platform(s) | Which platforms this SKU sells on |
| Opening Stock | Stock at start of filter period |
| Sold | Units sold in period |
| Returns | Units returned in period |
| Remaining | Current stock (live calculation) |
| Days Remaining | Velocity-based estimate |
| Status | ✅ OK / ⚠️ Low / ❌ Out of stock |

- Sortable, searchable, filterable by status / platform
- Export Report button → Excel download of current view

### 2.9 Returns Tab

Separate tab, never mixed into main inventory dashboard.

**Columns:** Product Name | SKU | Quantity | Date | Platform | Order ID | Reason | Restock Status

**Restock toggle (per SKU, in settings):**
- ON (default): returned units counted back into stock
- OFF: excluded from stock (defective, unsellable)
- Dashboard shows: "Returns included / excluded" indicator with toggle

**Return detection during import:**
- Auto: detected from `return_id` (Flipkart) or `order-status = Returned` (Amazon)
- Manual: user can add a return manually (for cases not in reports)

---

## Module 3: Invoices 🔲 (Phase 2)

### Invoice Types (clearly separated in UI)

| Type | Source | Storage |
|---|---|---|
| Sale Invoice | Platform-generated (Flipkart/Amazon/Meesho) | Supabase Storage |
| Purchase Invoice | Supplier | Supabase Storage |

Tool does NOT generate invoices. Tool generates **Reports** only.

### Phase 1 scope (storage + viewer)
- Upload PDF or Excel invoice
- Categorise: Sale / Purchase, Platform / Supplier
- View by month
- Viewer: full screen, pan, zoom, download
- No OCR / data extraction in phase 1

### Phase 2 scope (deferred)
- OCR layer to extract: date, amount, GST breakdown, HSN codes
- Auto-link sale invoices to imported orders
- GST reconciliation view

---

## Cross-Module: Export Reports

Every module has an "Export Report" button:
- Exports exactly what user sees (respects active date filter, platform filter, business)
- Format: Excel (.xlsx) primary
- Auto-named: `[Module]_[BusinessName]_[DateRange].xlsx`
- Generated server-side by Spring Boot (Apache POI)

---

## Platform Report Schemas (confirmed)

See `flipkart-report-schema.md` for full column mappings.

### Summary

| Platform | Format | Key columns | Return detection |
|---|---|---|---|
| Flipkart Fulfillment | XLSX | `sku`, `fsn`, `quantity`, `order_item_status` | `return_id IS NOT NULL` |
| Flipkart Sales | XLSX | `SKU`, `Event Type`, `Item Quantity` | `Event Type = 'Return'` |
| Amazon Orders | TSV (.txt) | `sku`, `asin`, `quantity`, `order-status` | `order-status = 'Returned'` |
| Meesho | TBD | TBD | TBD |

---

## Database Schema (v2 additions)

```sql
-- Stock master per SKU per business
inventory_items (
  id                      uuid PK DEFAULT gen_random_uuid(),
  business_id             uuid FK → businesses(id) ON DELETE CASCADE,
  product_name            text NOT NULL,
  sku                     text,
  platform_ids            jsonb DEFAULT '{}',  -- {"fsn":"...","asin":"..."}
  unit                    text DEFAULT 'piece',
  low_stock_days          int  DEFAULT 7,      -- warn if < N days remaining
  low_stock_units         int  DEFAULT 5,      -- fallback unit threshold
  restock_returns         bool DEFAULT true,   -- include returns in stock
  velocity_window_days    int  DEFAULT 30,     -- rolling average window
  created_at              timestamptz DEFAULT now(),
  UNIQUE(business_id, sku)
)

-- Immutable event ledger — source of truth for all stock levels
stock_transactions (
  id                  uuid PK DEFAULT gen_random_uuid(),
  business_id         uuid FK,
  inventory_item_id   uuid FK → inventory_items(id),
  transaction_type    text NOT NULL,  -- 'initial_stock'|'sale'|'return'|'adjustment'
  quantity            int  NOT NULL,  -- always positive; sign determined by type
  transaction_date    date NOT NULL,
  platform            text,           -- 'flipkart'|'amazon'|'meesho'|'manual'
  order_id            text,
  order_item_id       text,
  import_id           uuid FK,
  notes               text,
  created_at          timestamptz DEFAULT now()
)

-- Import history — one row per file uploaded
order_imports (
  id                  uuid PK DEFAULT gen_random_uuid(),
  business_id         uuid FK,
  file_name           text,
  platform            text,
  report_type         text,  -- 'fulfillment'|'sales'|'orders'|'unknown'
  rows_total          int,
  rows_imported       int,
  rows_skipped        int,
  rows_warning        int,
  date_range_start    date,
  date_range_end      date,
  imported_at         timestamptz DEFAULT now(),
  imported_by         uuid FK → auth.users(id)
)

-- Return events (also reflected in stock_transactions)
returns (
  id                  uuid PK DEFAULT gen_random_uuid(),
  business_id         uuid FK,
  inventory_item_id   uuid FK,
  quantity            int NOT NULL,
  return_date         date,
  platform            text,
  order_id            text,
  return_reason       text,
  restock_included    bool DEFAULT true,
  import_id           uuid FK,
  created_at          timestamptz DEFAULT now()
)

-- Invoice file storage metadata
invoice_files (
  id              uuid PK DEFAULT gen_random_uuid(),
  business_id     uuid FK,
  invoice_type    text,    -- 'sale'|'purchase'
  platform        text,    -- 'flipkart'|'amazon'|'meesho'|'supplier'|'other'
  file_name       text,
  storage_path    text,    -- Supabase Storage key
  invoice_date    date,
  month_year      text,    -- 'YYYY-MM' for fast filtering
  notes           text,
  uploaded_at     timestamptz DEFAULT now(),
  uploaded_by     uuid FK → auth.users(id)
)
```

---

## Open Items (non-blocking — can build without these)

| Item | Status | Impact |
|---|---|---|
| Meesho report schema | ⏳ Pending | Meesho parser only; everything else ready |
| Amazon Returns report | ⏳ Pending | Amazon may have a separate returns file |
| Low stock unit fallback threshold | Default=5, configurable | Non-blocking |
| Platform name for rebranding | Defer to production | Non-blocking |
| Invoice OCR / data extraction | Phase 2 | Non-blocking for phase 1 |

---

## What We Are NOT Building (v1)

- No real-time marketplace API sync
- No barcode scanning
- No shipping / logistics management
- No accounting / Tally integration
- No OCR on invoices (phase 2)
- No public product — internal only
- No mobile app
