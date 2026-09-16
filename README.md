# Meeqo — Multi-Channel E-Commerce Business Suite

<p align="center">
  <img src="frontend/src/assets/returns-preview.jpg" alt="Meeqo Banner" width="280" style="border-radius: 16px;" />
</p>

<p align="center">
  <strong>The all-in-one inventory command center and profit engine for Indian marketplace sellers (Flipkart, Amazon, Meesho).</strong>
</p>

---

## 🌟 Evolution: From Meemo to Meeqo

### What was Meemo?
**Meemo** was originally conceived as a focused unit economics and GST margin calculator. It solved a critical problem for e-commerce sellers: accurately factoring in purchase prices, packaging costs, shipping overheads, and multi-slab GST percentages (0%, 5%, 12%, 18%, 28%) to determine true profitability and suggested listing prices before putting products live.

### What happens to Meemo?
**Meemo is now a foundational pillar of Meeqo.** Rather than being discarded, Meemo's entire GST and profit engine has been modernized and preserved as a dedicated sub-module at `/gst-calculator`. You can calculate product margins, run tax simulations, and model costs with zero friction while managing your broader inventory.

### Why Meeqo?
As multi-channel e-commerce operations expand across Flipkart, Amazon, and Meesho, calculating margins alone is not enough. Sellers face severe inventory fragmentation, unexpected stockouts, high return-to-origin (RTO) rates, and disconnected order reports.

**Meeqo** evolves the product into a unified business operating system:
- **Centralized Master Inventory**: Single source of truth mapped across marketplace-specific identifiers (Flipkart FSN, Amazon ASIN, Seller SKUs, HSN codes).
- **Event-Sourced Stock Ledger**: Immutable transaction history (`initial_stock`, `sale`, `return`, `adjustment`) replacing fragile static quantity counters.
- **Reverse Logistics & Returns**: Automated distinction between customer returns and courier returns (RTO) with auto-restocking.
- **GST Reconciliation**: Bridging order reports with unit purchase costs for tax filing.

---

## 🚀 Core Modules & Features

### 1. Inventory Dashboard (`/`)
- **Real-Time Stock Tracking**: Live stock visibility with aggregated metrics (Total SKUs, Units Sold, Units Remaining, Low Stock Alerts).
- **Inline Stock Editing**: 1-click inline whole-integer stock editor directly within the table cell for instant updates.
- **4-Tier Status Indicator**:
  - 🟢 **In Stock**: Healthy inventory levels (> 10 units).
  - 🟡 **Low Stock**: Inventory nearing reorder threshold (6–10 units).
  - 🔴 **Critical Stock**: Urgent restock alert (1–5 units, pulsing visual warning).
  - ⚪ **Out of Stock**: Depleted stock (0 units).
- **Quick Actions**:
  - ✏️ *Adjust Stock*: Instant focus on inline quantity adjustment.
  - 🚫 *Mark Out of Stock*: Centered confirmation modal to safely zero out stock.
  - 🗑️ *Delete Product*: Custom confirmation modal with SKU verification and ledger cleanup.
- **Add Product Modal**:
  - High-contrast frosted glass overlay (`backdrop-blur-xl`).
  - Real-world category selection (`Electronics`, `Fashion`, `Home & Kitchen`, `Beauty & Personal Care`, etc.) via custom Radix UI dropdown.
  - Strict product image picker: Supports **PNG, JPEG, JPG, and HEVC/HEIC** only (strictly blocks WebP, PDF, etc.).
  - Accidental close protection: Confirmation warning intercepting `ESC`, backdrop clicks, and discard triggers when forms contain unsaved data.

### 2. Returns & Reverse Logistics (`/returns`)
- Dedicated module tracking incoming customer returns and RTO packages.
- Automated restock integration to credit undamaged parcels back to active inventory.
- Claim tracking for transit damages and SAFE-T / SPF seller protection claims.

### 3. GST & Margins Engine (formerly Meemo) (`/gst-calculator`)
- Granular cost breakdown: purchase price, input GST, transportation, packaging, and miscellaneous overheads.
- Real-time margin calculation and suggested listing price generation.
- Dynamic category GST percentage mapping.

### 4. High-Performance Report Ingestion Backend (`/backend`)
- Built with **Java 21** and **Spring Boot 3.3**, utilizing **Virtual Threads (Project Loom)** for non-blocking file processing.
- Multi-channel parsing engine designed for Flipkart Fulfillment & Sales reports and Amazon TSV order reports.

---

## 🛠️ Architecture & Monorepo Structure

```
├── .github/              # CI/CD and modernization workflows
├── backend/              # Spring Boot 3.3 (Java 21, Virtual Threads)
│   ├── src/main/java/    # Ingestion services, parsers & controllers
│   └── pom.xml           # Maven configuration
├── frontend/             # React 19 + Vite application
│   ├── src/
│   │   ├── features/     # Modular features (inventory, business, products, auth)
│   │   ├── components/   # Radix UI design system, AppShell & modals
│   │   ├── services/     # Supabase client & ledger operations
│   │   └── types/        # TypeScript schemas
│   └── package.json
├── supabase/             # PostgreSQL database schemas & RLS policies
│   └── migrations/
│       ├── 001_init_schema.sql
│       ├── 002_rls_policies.sql
│       ├── 003_helpers.sql
│       ├── 004_inventory_module.sql
│       └── 005_inventory_complete.sql  # Complete V2 schema & image storage
└── docs/                 # Product Requirements (PRD), Architecture & Report Schemas
```

---

## ⚡ Quick Start

### Prerequisites
- **Node.js**: v18 or higher
- **Java**: OpenJDK 21
- **Maven**: 3.9+
- **Supabase Account**: PostgreSQL database with Supabase Storage enabled

### 1. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The frontend will start at `http://localhost:5173`.

### 2. Database Migrations
Run the migration script located at `supabase/migrations/005_inventory_complete.sql` in your **Supabase SQL Editor** to initialize the inventory tables, stock ledger, category enums, RLS policies, and product image storage bucket.

### 3. Backend Setup
```bash
cd backend
./mvnw clean install
./mvnw spring-boot:run
```
The ingestion service will start at `http://localhost:8080`.

---

## 📄 License
Private & Proprietary. All rights reserved by Arbaz Khan.
