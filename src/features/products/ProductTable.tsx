import { useMemo, useState } from 'react'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnFiltersState,
  type SortingState,
  type RowSelectionState,
} from '@tanstack/react-table'
import { Copy, Plus, Trash2, ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/misc'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { buildColumnDefs } from './columnDefs'
import { calcAll } from './calculations'
import { useAutoSave } from './useAutoSave'
import {
  useCreateProduct, useBulkDeleteProducts, useDuplicateProduct, useDeleteProduct,
} from './useProducts'
import { useCustomColumns } from './useCustomColumns'
import { SaveIndicator } from '@/components/SaveIndicator'
import type { Product, ProductWithCalculated } from '@/types/product.types'
import type { Business } from '@/types/business.types'
import { cn } from '@/lib/utils'

interface Props {
  products: Product[]
  business: Business
  isLoading: boolean
  globalFilter: string
}

export function ProductTable({ products, business, isLoading, globalFilter }: Props) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  const { save, status: saveStatus } = useAutoSave()
  const createProduct = useCreateProduct()
  const deleteProduct = useDeleteProduct()
  const bulkDelete = useBulkDeleteProducts()
  const duplicate = useDuplicateProduct()
  const { data: customColumns = [] } = useCustomColumns(business.id)

  const gstMap = (business.gst_category_map as Record<string, number>) ?? {}

  const rows = useMemo<ProductWithCalculated[]>(
    () => products.map((p) => ({ ...p, ...calcAll(p) })),
    [products]
  )

  function handleCellChange(id: string, field: string, value: string | number | Record<string, unknown>) {
    save(id, { [field]: value })
  }

  const columns = useMemo(
    () => buildColumnDefs({
      onCellChange: handleCellChange,
      gstCategoryMap: gstMap,
      customColumns,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customColumns, gstMap]
  )

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, columnFilters, rowSelection, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  const selectedIds = Object.keys(rowSelection)
    .map((idx) => table.getRowModel().rows[Number(idx)]?.original.id)
    .filter(Boolean) as string[]

  async function handleAddRow() {
    await createProduct.mutateAsync({ business_id: business.id })
  }

  async function handleBulkDelete() {
    await bulkDelete.mutateAsync(selectedIds)
    setRowSelection({})
  }

  if (isLoading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full rounded" />
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── Toolbar ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2 border-b bg-background/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <SaveIndicator status={saveStatus} />

          {selectedIds.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-1">
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete {selectedIds.length} row{selectedIds.length > 1 ? 's' : ''}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {selectedIds.length} product{selectedIds.length > 1 ? 's' : ''}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. Selected products will be permanently deleted.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleBulkDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{table.getFilteredRowModel().rows.length} products</span>
        </div>
      </div>

      {/* ── Table ────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm border-collapse" style={{ minWidth: '1800px' }}>
          <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur-sm">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    style={{ width: header.getSize() }}
                    className={cn(
                      'px-2 py-2.5 text-left text-xs font-semibold text-muted-foreground border-b',
                      'whitespace-nowrap select-none',
                      header.column.getCanSort() && 'cursor-pointer'
                    )}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanSort() && (
                        <span className="text-muted-foreground/50">
                          {header.column.getIsSorted() === 'asc' ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : header.column.getIsSorted() === 'desc' ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronsUpDown className="h-3 w-3 opacity-40" />
                          )}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
                <th className="px-2 py-2.5 text-left text-xs font-semibold text-muted-foreground border-b w-16">
                  Actions
                </th>
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="text-center py-16 text-muted-foreground"
                >
                  No products yet. Click "Add product" below to get started.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row, i) => (
                <tr
                  key={row.id}
                  className={cn(
                    'border-b group',
                    row.getIsSelected() && 'bg-primary/5',
                    i % 2 === 0 ? 'bg-slate-800' : 'bg-background',
                    'hover:bg-foreground/5 transition-colors'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      style={{ width: cell.column.getSize() }}
                      className="px-2 py-1 border-r border-border/30 last:border-r-0"
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                  <td className="px-2 py-1 w-16">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => duplicate.mutate(row.original)}
                        className="p-1 rounded hover:bg-foreground/10 text-muted-foreground hover:text-foreground"
                        title="Duplicate row"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button
                            className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                            title="Delete row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete this product?</AlertDialogTitle>
                            <AlertDialogDescription>
                              "{row.original.product_name || 'Untitled product'}" will be permanently deleted.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => deleteProduct.mutate(row.original.id)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── Add row ─────────────────────────────────────────── */}
      <div className="border-t px-4 py-2 bg-background">
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground gap-1.5 text-xs"
          onClick={handleAddRow}
          disabled={createProduct.isPending}
        >
          <Plus className="h-3.5 w-3.5" />
          Add product
        </Button>
      </div>

      {/* ── Pagination ──────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-2 border-t text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            className="border rounded px-1 py-0.5 bg-background text-foreground text-xs"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <span>
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline" size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="h-7 px-2 text-xs"
            >
              ‹ Prev
            </Button>
            <Button
              variant="outline" size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="h-7 px-2 text-xs"
            >
              Next ›
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
