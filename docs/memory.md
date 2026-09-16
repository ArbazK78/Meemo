# Meemo — Project Memory
> Single source of truth for all AI tools (Claude, Codex, Cursor, etc.)
> Update on every significant decision or context shift.
> Last updated: September 2026

---

## Who & What

**Owner:** Rizwan (full-stack dev, ~1.2 yrs exp, Java + Spring Boot + React + TypeScript + PostgreSQL)
**Co-operator:** Wife (non-technical, Excel-preferred, needs clean UX)
**Business:** Kiono (Flipkart) / KIYOZA (Amazon, expanding)
**Products:** Brass idols, home decor — ~200+ active SKUs
**Platforms:** Flipkart (primary), Amazon (expanding), Meesho
**Scale:** 17–54 orders/day, 200+ SKUs

---

## Module Status

| Module | Status | Notes |
|---|---|---|
| GST & Margins | ✅ BUILT | Meemo v1 — live and working |
| Inventory Management | 🔲 NEXT | Full spec in PRD.md |
| Returns | 🔲 NEXT | Sub-module of Inventory |
| Invoices | 🔲 PLANNED | Storage-only phase 1 |
| Export Reports | 🔲 Per module | Every module gets one |

---

## Tech Stack (confirmed)

| Layer | Tech | Notes |
|---|---|---|
| Frontend | React 18 + TypeScript + Vite + TailwindCSS v4 | Continues from Meemo v1 |
| UI | ShadCN UI, Radix UI, Lucide Icons | Continues from Meemo v1 |
| Table | TanStack Table v8 | Continues |
| Data fetching | TanStack Query v5 | Continues |
| Routing | React Router v6 | Continues |
| Backend | Java + Spring Boot | **Strict requirement** |
| Backend concurrency | Java Streams + Virtual Threads (Project Loom) | For parsing engine |
| Primary DB | PostgreSQL (via Supabase) | Supabase continues |
| File storage | Supabase Storage | Invoice files |
| Auth | Supabase Auth | Continues |
| Deploy | Vercel (frontend) + TBD (Spring Boot backend) | |
| File parsing | SheetJS (Excel client-side preview), Java (server-side full parse) | |

---

## Confirmed Decisions

### Parsing engine
- Formats: PDF + Excel (.xlsx) + CSV — all three required, zero data loss
- Architecture: client-side preview (column mapping UI) → server-side parse (Spring Boot + virtual threads)
- UX: CPM-planner style — show what imports (green), what has warnings (amber), what skips (red)
- Primary match key: **Seller SKU** (universal across Flipkart, Amazon, Meesho)

### Inventory
- Event-sourced ledger — never store "current stock" as mutable number
- Current stock = SUM of all transactions (IN: initial stock + returns) (OUT: sales)
- Shared pool by default; configurable per-platform split at business setup
- Dashboard filters: Daily / Weekly / Monthly

### Low stock threshold (two-mode)
- **Primary:** Time-based — "X days of stock remaining at current sales velocity"
- **Fallback:** When insufficient sales history → unit count fallback, warn if < 5 units
- This is what makes it a real product vs a hobby project

### Returns
- Separate tab, never mixed into main inventory view
- Auto-detected from report import (return_id / Event Type columns)
- Per-SKU restock toggle: ON (default) = back to stock, OFF = excluded (defective)

### Invoices (Phase 1)
- Storage only — NO OCR in phase 1
- Viewer: full screen, pan, zoom, download
- Two types clearly separated: Sale invoices (platform) vs Purchase invoices (supplier)
- Tool generates Reports, NOT invoices — critical distinction

### Product naming
- Keep "Meemo" until production launch, then rebrand
- No umbrella naming — each module gets a simple meaningful name
- Not a priority right now

---

## Flipkart Report Schema (from real files)

### File 1: Fulfillment Report → "Orders" sheet (39 columns)

| Column | Our field | Notes |
|---|---|---|
| order_item_id | order_item_id | Unique per item |
| order_id | order_id | |
| sku | sku | **Primary match key** |
| fsn | platform_product_id | Flipkart Serial Number |
| product_title | product_name | |
| quantity | quantity_sold | |
| order_item_status | status | Use to detect returns/cancellations |
| order_date | order_date | |
| order_approval_date | approval_date | |
| return_id | return_id | Non-null = return event |
| return_reason | return_reason | |
| return_sub_reason | return_sub_reason | |
| order_cancellation_date | cancellation_date | Non-null = cancelled |
| cancellation_reason | cancellation_reason | |
| fulfilment_type | fulfilment_type | FK vs self-ship |
| dispatched_date | dispatched_date | |
| order_delivery_date | delivery_date | |

### File 2: Sales Report → "Sales Report" sheet (60 columns)

| Column | Our field | Notes |
|---|---|---|
| Order ID | order_id | |
| Order Item ID | order_item_id | |
| SKU | sku | **Primary match key** |
| FSN | platform_product_id | |
| Product Title/Description | product_name | |
| Item Quantity | quantity_sold | |
| Event Type | event_type | Sale / Return / Cancellation |
| Event Sub Type | event_sub_type | Granular status |
| Order Date | order_date | |
| Seller Share | seller_revenue | Net amount to seller |
| Price after discount | sale_price | |
| IGST Amount | igst_amount | For GST reconciliation |
| CGST Amount | cgst_amount | |
| SGST Amount | sgst_amount | |
| Total TCS Deducted | tcs_total | Tax collected at source |
| Buyer Invoice ID | invoice_id | |
| Buyer Invoice Date | invoice_date | |
| Seller GSTIN | seller_gstin | |
| HSN Code | hsn_code | |

### "Cash Back Report" sheet (32 columns)
- Credit notes / debit notes
- Links back via Order ID + Order Item ID
- Document Type + Document Sub Type identify credit/debit nature

### Return detection logic (Flipkart)
- Fulfillment report: `return_id IS NOT NULL` → return event
- Sales report: `Event Type = 'Return'` or `Event Sub Type` contains return indicator
- Cancellation: `order_cancellation_date IS NOT NULL` (Fulfillment) or `Event Type = 'Cancellation'`

---

## Amazon Report Schema
- **PENDING** — files still processing, Rizwan to share

## Meesho Report Schema
- **PENDING** — to be confirmed

---

## New DB Tables Needed (v2)

```sql
inventory_items       -- SKU master per business (name, sku, platform_ids, unit, restock_threshold)
stock_transactions    -- ledger: every IN/OUT (type, sku, qty, date, source, import_id)
order_imports         -- import log (file name, platform, date, rows imported/skipped)
imported_orders       -- parsed order rows linked to imports
returns               -- return events (sku, qty, date, reason, platform, restock_included)
invoice_files         -- metadata + Supabase Storage path
```

---

## Architecture: Parsing Engine (Spring Boot)

```
Client uploads file
    ↓ (multipart to Spring Boot)
Format detector (PDF / XLSX / CSV)
    ↓
Platform detector (Flipkart / Amazon / Meesho / Unknown)
  → matches known column fingerprints
    ↓
Column mapper
  → known columns: auto-mapped
  → unknown columns: returned to client for manual mapping
    ↓
Client shows mapping UI + preview (green/amber/red rows)
    ↓
Client confirms → POST /import/confirm
    ↓
Spring Boot processes full file using virtual threads
  → parallel row parsing via structured concurrency
  → writes to stock_transactions via batch insert
    ↓
Response: { imported: N, skipped: M, warnings: [...] }
```

---

## What NOT To Do
- Don't store current stock as a mutable field — use transaction ledger
- Don't add OCR in phase 1 (invoices are storage-only first)
- Don't call tool outputs "invoices" — they are Reports
- Don't mix sale invoices with purchase invoices in UI
- Don't build a full ERP
- Don't use MERN stack (Rizwan's explicit preference against it)
- Don't add flashy animations
