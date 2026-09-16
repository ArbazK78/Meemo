import { useState } from 'react'
import {
  Package, ReceiptText, ArrowUpRight, TrendingUp, Wallet, Upload,
} from 'lucide-react'
import { AppShell } from '@/components/AppShell'
import { SummaryCard } from '@/components/SummaryCard'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { ProductTable } from '@/features/products/ProductTable'
import { CsvImportModal } from '@/features/csv/CsvImportModal'
import { CustomColumnManager } from '@/features/customColumns/CustomColumnManager'
import { OnboardingPage } from './OnboardingPage'
import { useBusiness } from '@/features/business/BusinessContext'
import { useBusinesses } from '@/features/business/useBusinesses'
import { useProducts } from '@/features/products/useProducts'
import { calcDashboardSummary } from '@/features/products/calculations'
import { formatCurrency } from '@/lib/utils'
import { Skeleton } from '@/components/ui/misc'

export function GstDashboardPage() {
  const [globalFilter, setGlobalFilter] = useState('')
  const [csvOpen, setCsvOpen] = useState(false)
  const [colManagerOpen, setColManagerOpen] = useState(false)

  const { data: businesses = [], isLoading: bizLoading } = useBusinesses()
  const { activeBusiness, setActiveBusiness } = useBusiness()

  // Sync active business once loaded
  if (!activeBusiness && businesses.length > 0 && !bizLoading) {
    setActiveBusiness(businesses[0])
  }

  const { data: products = [], isLoading: productsLoading } = useProducts(
    activeBusiness?.id ?? null
  )

  const summary = calcDashboardSummary(products)

  // ── Loading state ───────────────────────────────────────────
  if (bizLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-40" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }

  // ── No businesses yet ───────────────────────────────────────
  if (businesses.length === 0) {
    return <OnboardingPage />
  }

  return (
    <AppShell onSearchChange={setGlobalFilter}>
      <div className="flex flex-col flex-1 min-h-0">
        {/* ── Page header ────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h1 className="text-lg font-semibold text-foreground">
              {activeBusiness?.name ?? 'Dashboard'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {products.length} product{products.length !== 1 ? 's' : ''} · GST & profit overview
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => setColManagerOpen(true)}
            >
              Columns
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => setCsvOpen(true)}
            >
              <Upload className="h-3.5 w-3.5" />
              Import CSV
            </Button>
          </div>
        </div>

        {/* ── Summary cards ─────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 px-6 py-4">
          <SummaryCard
            label="Products"
            value={String(summary.totalProducts)}
            icon={<Package className="h-5 w-5" />}
            loading={productsLoading}
          />
          <SummaryCard
            label="Total Input GST"
            value={formatCurrency(summary.totalInputGST)}
            icon={<ReceiptText className="h-5 w-5" />}
            loading={productsLoading}
            variant="default"
          />
          <SummaryCard
            label="Total Output GST"
            value={formatCurrency(summary.totalOutputGST)}
            icon={<ArrowUpRight className="h-5 w-5" />}
            loading={productsLoading}
          />
          <SummaryCard
            label="GST Payable"
            value={formatCurrency(summary.totalGSTPayable)}
            icon={<Wallet className="h-5 w-5" />}
            loading={productsLoading}
            variant={summary.totalGSTPayable > 0 ? 'warning' : 'default'}
          />
          <SummaryCard
            label="Est. Profit"
            value={formatCurrency(summary.totalEstimatedProfit)}
            icon={<TrendingUp className="h-5 w-5" />}
            loading={productsLoading}
            variant={summary.totalEstimatedProfit >= 0 ? 'success' : 'danger'}
          />
        </div>

        {/* ── Product table ──────────────────────────────────── */}
        <div className="flex-1 min-h-0 border border-border rounded-xl mx-6 mb-6 overflow-hidden shadow-sm">
          {activeBusiness ? (
            <ProductTable
              products={products}
              business={activeBusiness}
              isLoading={productsLoading}
              globalFilter={globalFilter}
            />
          ) : (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No business selected"
              description="Select a business from the switcher in the nav bar."
            />
          )}
        </div>
      </div>

      {/* Modals */}
      {activeBusiness && (
        <>
          <CsvImportModal
            open={csvOpen}
            onOpenChange={setCsvOpen}
            business={activeBusiness}
          />
          <CustomColumnManager
            open={colManagerOpen}
            onOpenChange={setColManagerOpen}
            business={activeBusiness}
          />
        </>
      )}
    </AppShell>
  )
}
