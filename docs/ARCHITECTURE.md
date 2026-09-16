# Meemo — Architecture Overview
> For AI tools and developers joining this project
> Last updated: September 2026

---

## System Design (v2 — full platform)

```
┌─────────────────────────────────────────────────────────┐
│                    Browser (Vercel CDN)                  │
│         React 18 + TypeScript + Vite + TailwindCSS      │
│    TanStack Table/Query · ShadCN UI · React Router      │
└────────────────────┬────────────────────────────────────┘
                     │ REST/JSON
          ┌──────────┴──────────┐
          │                     │
          ▼                     ▼
┌─────────────────┐   ┌──────────────────────┐
│  Supabase       │   │  Spring Boot Backend  │
│  - Auth (JWT)   │   │  - Parsing Engine     │
│  - PostgREST    │   │  - Business Logic     │
│  - Storage      │   │  - Virtual Threads    │
│  - PostgreSQL   │   │  - File processing    │
└────────┬────────┘   └──────────┬───────────┘
         │                       │
         └──────────┬────────────┘
                    ▼
          ┌──────────────────┐
          │   PostgreSQL     │
          │   (Supabase)     │
          └──────────────────┘
```

**Why two backends?**
- Supabase PostgREST handles: CRUD for products, businesses, inventory items, auth
- Spring Boot handles: file parsing (PDF/Excel/CSV), heavy computation, batch inserts, export report generation
- This keeps Supabase as the fast CRUD layer and Spring Boot for CPU-bound work

---

## Module: GST & Margins (v1 — BUILT)

```
src/
  components/         # Shared UI (AppShell, SummaryCard, SaveIndicator, EmptyState)
    ui/               # ShadCN primitives
  features/
    auth/             # AuthContext, Login/Register forms
    business/         # BusinessContext, BusinessForm, hooks
    products/         # ProductTable, EditableCell, CalculatedCell, calculations.ts, columnDefs
    csv/              # CsvImportModal, csvParser.ts (basic CSV only)
    customColumns/    # CustomColumnManager
  pages/              # DashboardPage, SettingsPage, LoginPage, RegisterPage, OnboardingPage
  services/           # supabase.ts, *.service.ts files
  types/              # database.types.ts, business.types.ts, product.types.ts
  lib/                # queryClient.ts, constants.ts, utils.ts
  routes/             # React Router config, ProtectedRoute
supabase/
  migrations/
    001_init_schema.sql
    002_rls_policies.sql
    003_helpers.sql
```

### Calculation engine (pure functions, never stored)
| Field | Formula |
|---|---|
| input_gst | purchase_price × (gst% / 100) |
| total_purchase_cost | (price × qty) + input_gst + transport + packaging + misc |
| suggested_listing_price | total_cost × (1 + margin% / 100) |
| output_gst | actual_listing_price × (gst% / 100) |
| final_gst_payable | output_gst − input_gst |
| expected_profit | listing_price − total_cost |
| margin_pct | (profit / total_cost) × 100 |

---

## Module: Inventory Management (v2 — PLANNED)

### Frontend additions
```
src/features/inventory/
  InventoryDashboard.tsx     # Main view with Daily/Weekly/Monthly filter
  InventoryTable.tsx         # Per-SKU: stock, sold, returns, remaining, status
  StockSetupForm.tsx         # Manual entry of initial stock
  ImportWizard.tsx           # 4-step: upload → mapping → preview → confirm
  ColumnMapper.tsx           # Drag-drop column assignment UI
  ReturnsTab.tsx             # Separate returns view
  LowStockAlert.tsx          # Threshold warnings
```

### Spring Boot parsing engine
```
src/main/java/com/meemo/
  parser/
    FileFormatDetector.java        # Sniffs PDF/XLSX/CSV
    PlatformDetector.java          # Matches column fingerprint to platform
    FlipkartOrderParser.java       # Fulfillment + Sales report specific
    AmazonOrderParser.java         # (schema TBD)
    MeeshoOrderParser.java         # (schema TBD)
    GenericColumnMapper.java       # Fallback for unknown formats
    ParseResult.java               # { validRows, skippedRows, warnings }
  service/
    InventoryService.java          # Ledger logic, stock calculation
    ImportService.java             # Orchestrates parse → validate → persist
    LowStockService.java           # Velocity calc + threshold logic
  model/
    InventoryItem.java
    StockTransaction.java
    OrderImport.java
    ImportedOrder.java
    Return.java
  controller/
    ImportController.java          # POST /api/import/preview, /api/import/confirm
    InventoryController.java       # GET /api/inventory, /api/inventory/summary
```

### Parsing pipeline (virtual threads)
```java
// Spring Boot 3.x + Java 21 virtual threads
@Bean
public TomcatProtocolHandlerCustomizer<?> virtualThreads() {
    return handler -> handler.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
}

// Parallel row processing in ImportService
try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
    List<Future<ParsedRow>> futures = rawRows.stream()
        .map(row -> scope.fork(() -> parseRow(row, columnMapping)))
        .toList();
    scope.join().throwIfFailed();
    return futures.stream().map(Future::resultNow).toList();
}
```

---

## Database Schema (v1 existing + v2 additions)

### Existing (v1)
```sql
businesses          -- id, owner_id, name, default_margin, gst_category_map (JSONB)
business_members    -- id, business_id, user_id, role
products            -- id, business_id, all cost fields, custom_values (JSONB)
custom_columns      -- id, business_id, name, type, sort_order
```

### New (v2)
```sql
inventory_items (
  id uuid PK,
  business_id uuid FK,
  product_name text NOT NULL,
  sku text,                          -- seller's own SKU (primary identifier)
  platform_ids jsonb,               -- {"flipkart_fsn": "...", "amazon_asin": "..."}
  unit text DEFAULT 'piece',
  low_stock_days_threshold int DEFAULT 7,   -- warn if < N days of stock
  low_stock_unit_fallback int DEFAULT 5,    -- fallback if no velocity data
  restock_included boolean DEFAULT true,    -- include returns in stock count
  created_at timestamptz DEFAULT now()
)

stock_transactions (
  id uuid PK,
  business_id uuid FK,
  inventory_item_id uuid FK,
  transaction_type text,            -- 'initial_stock' | 'sale' | 'return' | 'manual_adjustment'
  quantity int NOT NULL,            -- positive = IN, negative = OUT
  transaction_date date NOT NULL,
  platform text,                    -- 'flipkart' | 'amazon' | 'meesho' | 'manual'
  order_id text,                    -- marketplace order ID if from import
  import_id uuid FK,                -- which import batch this came from
  notes text,
  created_at timestamptz DEFAULT now()
)

order_imports (
  id uuid PK,
  business_id uuid FK,
  file_name text,
  platform text,
  report_type text,                 -- 'fulfillment' | 'sales' | 'unknown'
  imported_at timestamptz,
  rows_total int,
  rows_imported int,
  rows_skipped int,
  date_range_start date,
  date_range_end date,
  imported_by uuid FK              -- auth.users
)

returns (
  id uuid PK,
  business_id uuid FK,
  inventory_item_id uuid FK,
  quantity int NOT NULL,
  return_date date,
  platform text,
  order_id text,
  return_reason text,
  restock_included boolean DEFAULT true,
  import_id uuid FK,
  created_at timestamptz DEFAULT now()
)

invoice_files (
  id uuid PK,
  business_id uuid FK,
  invoice_type text,               -- 'sale' | 'purchase'
  platform text,                   -- 'flipkart' | 'amazon' | 'meesho' | 'supplier' | 'other'
  file_name text,
  storage_path text,               -- Supabase Storage path
  invoice_date date,
  month_year text,                 -- 'YYYY-MM' for filtering
  notes text,
  uploaded_at timestamptz DEFAULT now(),
  uploaded_by uuid FK
)
```

---

## Auth & Security
- Supabase Auth (JWT, email/password)
- RLS on all tables — users see only their business data
- Spring Boot validates Supabase JWT on every request
- Known RLS fix: `businesses_select` must include `auth.uid() = owner_id` not just `is_business_member()`

---

## Environment Variables

**Frontend (.env.local)**
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_API_BASE_URL=http://localhost:8080
```

**Spring Boot (application.yml)**
```yaml
supabase:
  url: ${SUPABASE_URL}
  jwt-secret: ${SUPABASE_JWT_SECRET}
spring:
  datasource:
    url: ${DATABASE_URL}
  threads:
    virtual:
      enabled: true
```
