import React, { useState, useRef, useEffect } from 'react'
import type { InventoryItem } from '@/types/inventory.types'
import {
  Package,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Trash2,
  PackageX,
  Edit2,
  Check,
  X,
  ExternalLink,
  Layers,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useDeleteInventoryItem, useUpdateStock, useMarkOutOfStock } from './useInventory'

interface Props {
  items: InventoryItem[]
  globalFilter: string
  onAddClick: () => void
}

export function InventoryTable({ items, globalFilter, onAddClick }: Props) {
  const deleteMutation = useDeleteInventoryItem()
  const updateStockMutation = useUpdateStock()
  const markOutOfStockMutation = useMarkOutOfStock()

  // Modal States
  const [productToDelete, setProductToDelete] = useState<InventoryItem | null>(null)
  const [productToZeroStock, setProductToZeroStock] = useState<InventoryItem | null>(null)

  // Inline Stock Edit State
  const [editingStockId, setEditingStockId] = useState<string | null>(null)
  const [editingStockValue, setEditingStockValue] = useState<string>('')
  const stockInputRef = useRef<HTMLInputElement>(null)

  // Focus stock input when opening editor
  useEffect(() => {
    if (editingStockId && stockInputRef.current) {
      stockInputRef.current.focus()
      stockInputRef.current.select()
    }
  }, [editingStockId])

  const filteredItems = items.filter((item) => {
    if (!globalFilter) return true
    const q = globalFilter.toLowerCase()
    return (
      item.product_name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.platform_ids?.asin?.toLowerCase().includes(q) ||
      item.platform_ids?.fsn?.toLowerCase().includes(q)
    )
  })

  // Start inline stock edit
  function handleStartEditStock(item: InventoryItem) {
    setEditingStockId(item.id)
    setEditingStockValue(String(item.current_stock ?? 0))
  }

  // Cancel inline stock edit
  function handleCancelEditStock() {
    setEditingStockId(null)
    setEditingStockValue('')
  }

  // Save inline stock edit
  function handleSaveStock(item: InventoryItem) {
    const parsed = parseInt(editingStockValue, 10)
    if (isNaN(parsed) || parsed < 0) {
      handleCancelEditStock()
      return
    }

    if (parsed !== (item.current_stock ?? 0)) {
      updateStockMutation.mutate({
        businessId: item.business_id,
        itemId: item.id,
        newStock: parsed,
        currentStock: item.current_stock ?? 0,
      })
    }
    setEditingStockId(null)
  }

  // Keydown handler restricting to whole integers only
  function handleStockKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    item: InventoryItem
  ) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSaveStock(item)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      handleCancelEditStock()
    } else if (
      // Allow navigation and edit keys
      ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)
    ) {
      return
    } else if (!/^[0-9]$/.test(e.key)) {
      // Disallow any non-digit character (no '.', '-', '+', 'e', etc.)
      e.preventDefault()
    }
  }

  // Confirm delete
  function handleConfirmDelete() {
    if (productToDelete) {
      deleteMutation.mutate({
        id: productToDelete.id,
        businessId: productToDelete.business_id,
      })
      setProductToDelete(null)
    }
  }

  // Confirm zero stock
  function handleConfirmZeroStock() {
    if (productToZeroStock) {
      markOutOfStockMutation.mutate({
        businessId: productToZeroStock.business_id,
        itemId: productToZeroStock.id,
        currentStock: productToZeroStock.current_stock ?? 0,
      })
      setProductToZeroStock(null)
    }
  }

  // Helper to render read-only status badge based on stock level
  function renderStatusBadge(currentStock: number) {
    if (currentStock === 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/25">
          <XCircle className="h-3.5 w-3.5 flex-shrink-0" />
          Out of Stock
        </span>
      )
    }

    if (currentStock <= 5) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/30 animate-pulse">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          Critical Stock
        </span>
      )
    }

    if (currentStock <= 10) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
          <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
          Low Stock
        </span>
      )
    }

    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" />
        In Stock
      </span>
    )
  }

  if (items.length === 0) {
    return null
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-border/60 bg-muted/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider sticky top-0 backdrop-blur-md z-10">
              <th className="py-4 px-5 min-w-[320px]">Product Details</th>
              <th className="py-4 px-4">Category</th>
              <th className="py-4 px-4">SKU / Platform IDs</th>
              <th className="py-4 px-4 text-right">Selling Price</th>
              <th className="py-4 px-4 text-right">Cost Price</th>
              <th className="py-4 px-4 text-center min-w-[140px]">Current Stock</th>
              <th className="py-4 px-4 text-center min-w-[140px]">Status</th>
              <th className="py-4 px-5 text-right min-w-[140px]">Quick Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {filteredItems.map((item) => {
              const currentStock = item.current_stock ?? 0
              const isEditingStock = editingStockId === item.id

              return (
                <tr
                  key={item.id}
                  className="group hover:bg-secondary/30 transition-colors"
                >
                  {/* Product Details & Enlarged Image */}
                  <td className="py-5 px-5">
                    <div className="flex items-center gap-4">
                      {/* Enlarged image container */}
                      <div className="w-20 h-20 rounded-xl border border-border/60 bg-secondary/50 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm group-hover:border-primary/40 transition-all">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.product_name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        ) : (
                          <Package className="h-8 w-8 text-muted-foreground/60" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground text-base tracking-tight leading-snug line-clamp-2">
                          {item.product_name}
                        </p>
                        {item.description ? (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        ) : (
                          <span className="text-[11px] text-muted-foreground/50 italic mt-0.5 block">
                            No description provided
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Category */}
                  <td className="py-5 px-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-secondary/80 border border-border/50 text-foreground">
                      {item.category}
                    </span>
                  </td>

                  {/* SKU & Marketplace IDs */}
                  <td className="py-5 px-4 font-mono text-xs">
                    <div className="space-y-1">
                      <div className="text-foreground font-semibold text-xs tracking-wider">
                        {item.sku}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.platform_ids?.asin && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]">
                            ASIN: {item.platform_ids.asin}
                          </span>
                        )}
                        {item.platform_ids?.fsn && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px]">
                            FSN: {item.platform_ids.fsn}
                          </span>
                        )}
                        {item.hsn_code && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[10px]">
                            HSN: {item.hsn_code}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Selling Price */}
                  <td className="py-5 px-4 text-right font-semibold text-foreground text-sm">
                    ₹{Number(item.price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>

                  {/* Cost Price */}
                  <td className="py-5 px-4 text-right text-muted-foreground text-sm">
                    {item.cost_price ? `₹${Number(item.cost_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '—'}
                  </td>

                  {/* Current Stock (Inline Editable) */}
                  <td className="py-5 px-4 text-center">
                    {isEditingStock ? (
                      <div className="inline-flex items-center gap-1 bg-background/90 p-1 rounded-lg border border-primary shadow-md">
                        <input
                          ref={stockInputRef}
                          type="text"
                          value={editingStockValue}
                          onChange={(e) =>
                            setEditingStockValue(e.target.value.replace(/[^0-9]/g, ''))
                          }
                          onKeyDown={(e) => handleStockKeyDown(e, item)}
                          onBlur={() => handleSaveStock(item)}
                          className="w-16 h-7 text-center font-bold text-sm bg-secondary/50 rounded text-foreground outline-none px-1"
                        />
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSaveStock(item)}
                          className="w-6 h-6 rounded flex items-center justify-center text-emerald-400 hover:bg-emerald-500/20 transition-colors"
                          title="Save stock"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={handleCancelEditStock}
                          className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:bg-secondary transition-colors"
                          title="Cancel"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => handleStartEditStock(item)}
                        className="group/stock cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-transparent hover:border-primary/40 hover:bg-secondary/60 transition-all"
                        title="Click to edit current stock"
                      >
                        <span className="font-bold text-base text-foreground tracking-tight">
                          {currentStock}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {item.unit === 'piece' ? 'unit' : item.unit || 'unit'}
                        </span>
                        <Edit2 className="h-3 w-3 text-muted-foreground opacity-0 group-hover/stock:opacity-100 transition-opacity ml-0.5" />
                      </div>
                    )}
                  </td>

                  {/* Status Indicator (Read-only) */}
                  <td className="py-5 px-4 text-center select-none pointer-events-none">
                    {renderStatusBadge(currentStock)}
                  </td>

                  {/* Actions Column (3 action buttons) */}
                  <td className="py-5 px-5 text-right">
                    <div className="inline-flex items-center gap-1">
                      {/* Action 1: Edit / Adjust Stock */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleStartEditStock(item)}
                        className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                        title="Adjust current stock"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>

                      {/* Action 2: Out of Stock (Zero-out stock) */}
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={currentStock === 0}
                        onClick={() => setProductToZeroStock(item)}
                        className="h-8 w-8 text-muted-foreground hover:text-amber-400 hover:bg-amber-500/10 disabled:opacity-30 transition-colors"
                        title="Mark Out of Stock (Zero-out inventory)"
                      >
                        <PackageX className="h-4 w-4" />
                      </Button>

                      {/* Action 3: Delete Product */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setProductToDelete(item)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        title="Delete product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {filteredItems.length === 0 && (
        <div className="p-8 text-center text-muted-foreground">
          No products matched your search query "{globalFilter}".
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      <AlertDialog
        open={!!productToDelete}
        onOpenChange={(open) => !open && setProductToDelete(null)}
      >
        <AlertDialogContent className="max-w-md bg-card/95 backdrop-blur-xl border-border/80 shadow-2xl">
          <AlertDialogHeader>
            <div className="flex items-center gap-2.5 text-destructive mb-1">
              <div className="w-8 h-8 rounded-lg bg-destructive/20 border border-destructive/30 flex items-center justify-center">
                <Trash2 className="h-4 w-4 text-destructive" />
              </div>
              <AlertDialogTitle className="text-lg font-bold text-foreground">
                Delete Product?
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
              Are you sure you want to delete <strong className="text-foreground">{productToDelete?.product_name}</strong> (SKU: {productToDelete?.sku})? This will permanently remove the product and all associated stock transactions from the ledger.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2">
            <AlertDialogCancel
              onClick={() => setProductToDelete(null)}
              className="border-border/60 hover:bg-secondary/60 text-muted-foreground hover:text-foreground"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-medium"
            >
              Delete Product
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Custom Out-of-Stock Confirmation Modal */}
      <AlertDialog
        open={!!productToZeroStock}
        onOpenChange={(open) => !open && setProductToZeroStock(null)}
      >
        <AlertDialogContent className="max-w-md bg-card/95 backdrop-blur-xl border-border/80 shadow-2xl">
          <AlertDialogHeader>
            <div className="flex items-center gap-2.5 text-amber-400 mb-1">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                <PackageX className="h-4 w-4 text-amber-400" />
              </div>
              <AlertDialogTitle className="text-lg font-bold text-foreground">
                Mark Out of Stock?
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
              This action will make all stock out for <strong className="text-foreground">{productToZeroStock?.product_name}</strong> and immediately set available inventory to 0 units. Are you sure you want to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4 gap-2">
            <AlertDialogCancel
              onClick={() => setProductToZeroStock(null)}
              className="border-border/60 hover:bg-secondary/60 text-muted-foreground hover:text-foreground"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmZeroStock}
              className="bg-amber-600 hover:bg-amber-700 text-white font-medium"
            >
              Apply
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
