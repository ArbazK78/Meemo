import { useState } from 'react'
import {
  Package,
  AlertTriangle,
  ArrowDownToLine,
  Archive,
  Plus,
  Copy,
  Check,
  Database,
  ExternalLink,
} from 'lucide-react'
import { SummaryCard } from '@/components/SummaryCard'
import { EmptyState } from '@/components/EmptyState'
import { Button } from '@/components/ui/button'
import { useBusiness } from '@/features/business/BusinessContext'
import { useInventory } from './useInventory'
import { AddProductModal } from './AddProductModal'
import { InventoryTable } from './InventoryTable'
import { toast } from 'sonner'

interface Props {
  globalFilter: string
}

export function InventoryDashboard({ globalFilter }: Props) {
  const { activeBusiness } = useBusiness()
  const [filterPeriod, setFilterPeriod] = useState<'Daily' | 'Weekly' | 'Monthly'>('Weekly')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [copiedMigration, setCopiedMigration] = useState(false)

  const {
    data: items = [],
    isLoading,
    isError,
    error,
  } = useInventory(activeBusiness?.id ?? null)

  const isMigrationRequired =
    isError &&
    (error?.message?.includes('MIGRATION_REQUIRED') ||
      error?.message?.includes('PGRST205') ||
      error?.message?.includes('inventory_items'))

  if (!activeBusiness) {
    return (
      <EmptyState
        icon={<Package className="h-6 w-6" />}
        title="No business selected"
        description="Select a business from the switcher in the top navigation bar."
      />
    )
  }

  // Aggregate metrics
  const totalSkus = items.length
  const totalUnitsSold = items.reduce((acc, item) => acc + (item.total_sold ?? 0), 0)
  const totalUnitsRemaining = items.reduce((acc, item) => acc + (item.current_stock ?? 0), 0)
  const lowStockCount = items.filter(
    (item) => item.stock_status === 'low' || item.stock_status === 'critical' || item.stock_status === 'out'
  ).length

  function handleCopyMigrationNote() {
    navigator.clipboard.writeText('supabase/migrations/005_inventory_complete.sql')
    setCopiedMigration(true)
    toast.success('Migration file path copied to clipboard!')
    setTimeout(() => setCopiedMigration(false), 2500)
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-background">
      {/* Migration Notice Banner if table is not yet created in Supabase */}
      {isMigrationRequired && (
        <div className="mx-6 mt-4 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 backdrop-blur-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-amber-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-amber-300">
                Supabase Schema Setup Needed
              </h4>
              <p className="text-xs text-amber-200/80 mt-0.5">
                The <code className="bg-black/30 px-1.5 py-0.5 rounded text-amber-300">inventory_items</code> table is ready in migration file <code className="bg-black/30 px-1.5 py-0.5 rounded text-amber-300">005_inventory_complete.sql</code>. Paste and run it in your Supabase SQL Editor to enable full cloud sync.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleCopyMigrationNote}
            className="border-amber-500/40 text-amber-300 hover:bg-amber-500/20 text-xs h-8 gap-1.5 flex-shrink-0"
          >
            {copiedMigration ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            Copy SQL Path
          </Button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-background/50 backdrop-blur-md">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            Inventory Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Real-time multi-channel stock levels, SKU tracking, and low-stock alerts
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Period selector */}
          <div className="hidden sm:flex items-center gap-1 bg-secondary/40 p-1 rounded-lg border border-border/40">
            {['Daily', 'Weekly', 'Monthly'].map((period) => (
              <button
                key={period}
                onClick={() => setFilterPeriod(period as any)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-all duration-200 ${
                  filterPeriod === period
                    ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                }`}
              >
                {period}
              </button>
            ))}
          </div>

          {/* Add Product Button */}
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="gap-2 shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-all hover:scale-[1.02]"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 px-6 py-5">
        <SummaryCard
          label="Total SKUs"
          value={totalSkus.toString()}
          icon={<Package className="h-5 w-5 text-blue-400" />}
          loading={isLoading}
        />
        <SummaryCard
          label="Units Sold"
          value={totalUnitsSold.toLocaleString()}
          icon={<ArrowDownToLine className="h-5 w-5 text-emerald-400" />}
          loading={isLoading}
        />
        <SummaryCard
          label="Units Remaining"
          value={totalUnitsRemaining.toLocaleString()}
          icon={<Archive className="h-5 w-5 text-purple-400" />}
          loading={isLoading}
        />
        <SummaryCard
          label="Low Stock Alerts"
          value={lowStockCount.toString()}
          icon={<AlertTriangle className="h-5 w-5 text-amber-400" />}
          loading={isLoading}
          variant={lowStockCount > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 px-6 pb-6">
        <div className="h-full border border-border/40 rounded-xl bg-card/30 shadow-sm overflow-hidden flex flex-col">
          {items.length > 0 ? (
            <InventoryTable
              items={items}
              globalFilter={globalFilter}
              onAddClick={() => setIsAddModalOpen(true)}
            />
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
                <Package className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                No inventory tracked yet
              </h2>
              <p className="text-muted-foreground max-w-sm mb-6 text-sm">
                Add your first product to establish master SKU records, monitor real-time stock levels, and receive automated low-stock warnings.
              </p>
              <div className="flex gap-3">
                <Button
                  onClick={() => setIsAddModalOpen(true)}
                  className="gap-2 shadow-lg shadow-primary/20 transition-all hover:scale-105"
                >
                  <Plus className="h-4 w-4" />
                  Add Product
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Product Modal Overlay */}
      <AddProductModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        businessId={activeBusiness.id}
      />
    </div>
  )
}
