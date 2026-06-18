# Meemo — GST & Profit Dashboard

A production-quality internal dashboard for tracking product costs, GST, and profitability across Amazon and Flipkart listings.

## Tech Stack

React · TypeScript · Vite · TailwindCSS v4 · ShadCN UI · TanStack Table · TanStack Query · React Router · Supabase Auth + PostgreSQL · Vercel

---

## Getting Started

### 1. Create Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Go to **SQL Editor** and run the migrations in order:
   - `supabase/migrations/001_init_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_helpers.sql`

### 2. Configure environment

Copy `.env.local` and fill in your Supabase credentials:

```bash
cp .env.local .env.local
```

Edit `.env.local`:
```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Find these in your Supabase project → **Settings → API**.

### 3. Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Deploy to Vercel

1. Push to GitHub
2. Import repository in [vercel.com](https://vercel.com)
3. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy — `vercel.json` handles SPA routing automatically

---

## Features

| Feature | Status |
|---|---|
| Email/password auth | ✅ |
| Multi-business management | ✅ |
| Product table (TanStack Table) | ✅ |
| Inline cell editing + auto-save | ✅ |
| GST calculations (live) | ✅ |
| Category → GST% auto-fill | ✅ |
| Dashboard summary cards | ✅ |
| CSV import (3-step wizard) | ✅ |
| Custom columns | ✅ |
| Settings page (GST map editor) | ✅ |
| Row duplicate / delete | ✅ |
| Bulk row delete | ✅ |
| Sorting + filtering + pagination | ✅ |
| Row Level Security (Supabase RLS) | ✅ |
| Optimistic updates | ✅ |
| Error boundaries + toast system | ✅ |

---

## Calculation Logic

| Field | Formula |
|---|---|
| Input GST | `purchase_price × (gst% / 100)` |
| Total Purchase Cost | `(purchase_price × qty) + input_gst + transport + packaging + misc` |
| Suggested Listing Price | `total_cost × (1 + margin% / 100)` |
| Output GST | `actual_listing_price × (gst% / 100)` |
| Final GST Payable | `output_gst − input_gst` |
| Expected Profit | `listing_price − total_cost` |
| Margin % | `(profit / total_cost) × 100` |

All calculated fields are derived at render time and never stored in the database.

---

## Project Structure

```
src/
  components/       # Reusable UI (AppShell, SummaryCard, etc.)
    ui/             # ShadCN primitives (Button, Dialog, etc.)
  features/
    auth/           # AuthContext, Login/Register forms
    business/       # BusinessContext, BusinessForm, hooks
    products/       # ProductTable, EditableCell, calculations
    csv/            # CSV import pipeline
    customColumns/  # Custom column manager
  pages/            # Route-level components
  hooks/            # useDebounce
  services/         # Supabase service layer
  types/            # TypeScript interfaces
  lib/              # queryClient, constants, utils
  routes/           # React Router config + ProtectedRoute
supabase/
  migrations/       # SQL migrations (run in Supabase SQL editor)
```
