import { createColumnHelper } from '@tanstack/react-table'
import type { ProductWithCalculated } from '@/types/product.types'
import type { CustomColumn } from '@/types/product.types'
import { EditableCell } from './EditableCell'
import { CalculatedCell } from './CalculatedCell'
import { formatCurrency, formatPercent } from '@/lib/utils'
import { PRODUCT_CATEGORIES } from '@/lib/constants'

const ch = createColumnHelper<ProductWithCalculated>()

interface ColumnDefsOptions {
  onCellChange: (id: string, field: string, value: string | number) => void
  gstCategoryMap: Record<string, number>
  customColumns: CustomColumn[]
}

export function buildColumnDefs({ onCellChange, gstCategoryMap, customColumns }: ColumnDefsOptions) {
  return [
    // ── Selection checkbox ──────────────────────────────────────
    ch.display({
      id: 'select',
      size: 40,
      enableSorting: false,
      header: ({ table }) => (
        <input
          type="checkbox"
          className="rounded border-border cursor-pointer"
          checked={table.getIsAllRowsSelected()}
          onChange={table.getToggleAllRowsSelectedHandler()}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          className="rounded border-border cursor-pointer"
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
          aria-label="Select row"
        />
      ),
    }),

    // ── Editable: Product Name ──────────────────────────────────
    ch.accessor('product_name', {
      header: 'Product Name',
      size: 220,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="text"
          placeholder="Product name"
          onChange={(v) => onCellChange(row.original.id, 'product_name', v)}
        />
      ),
    }),

    // ── Editable: Category ─────────────────────────────────────
    ch.accessor('category', {
      header: 'Category',
      size: 140,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="select"
          options={PRODUCT_CATEGORIES}
          onChange={(v) => {
            onCellChange(row.original.id, 'category', v)
            // Auto-fill GST% from the map
            const gstPct = gstCategoryMap[v as string] ?? 0
            if (v !== 'Custom') {
              onCellChange(row.original.id, 'purchase_gst_pct', gstPct)
            }
          }}
        />
      ),
    }),

    // ── Editable: Quantity ─────────────────────────────────────
    ch.accessor('quantity', {
      header: 'Qty',
      size: 70,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="number"
          placeholder="1"
          onChange={(v) => onCellChange(row.original.id, 'quantity', Number(v) || 1)}
        />
      ),
    }),

    // ── Editable: Purchase Price ───────────────────────────────
    ch.accessor('purchase_price', {
      header: 'Purchase Price',
      size: 130,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="number"
          placeholder="0.00"
          onChange={(v) => onCellChange(row.original.id, 'purchase_price', Number(v))}
        />
      ),
    }),

    // ── Editable: Purchase GST% ────────────────────────────────
    ch.accessor('purchase_gst_pct', {
      header: 'GST %',
      size: 80,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="number"
          placeholder="0"
          onChange={(v) => onCellChange(row.original.id, 'purchase_gst_pct', Number(v))}
        />
      ),
    }),

    // ── Calculated: Input GST ──────────────────────────────────
    ch.accessor('input_gst', {
      header: 'Input GST',
      size: 110,
      enableSorting: true,
      cell: ({ getValue }) => (
        <CalculatedCell value={formatCurrency(getValue())} />
      ),
    }),

    // ── Editable: Transportation ───────────────────────────────
    ch.accessor('transportation_cost', {
      header: 'Transport',
      size: 110,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="number"
          placeholder="0.00"
          onChange={(v) => onCellChange(row.original.id, 'transportation_cost', Number(v))}
        />
      ),
    }),

    // ── Editable: Packaging ────────────────────────────────────
    ch.accessor('packaging_cost', {
      header: 'Packaging',
      size: 110,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="number"
          placeholder="0.00"
          onChange={(v) => onCellChange(row.original.id, 'packaging_cost', Number(v))}
        />
      ),
    }),

    // ── Editable: Misc Cost ────────────────────────────────────
    ch.accessor('misc_cost', {
      header: 'Misc',
      size: 90,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="number"
          placeholder="0.00"
          onChange={(v) => onCellChange(row.original.id, 'misc_cost', Number(v))}
        />
      ),
    }),

    // ── Calculated: Total Purchase Cost ───────────────────────
    ch.accessor('total_purchase_cost', {
      header: 'Total Cost',
      size: 120,
      cell: ({ getValue }) => (
        <CalculatedCell value={formatCurrency(getValue())} highlight />
      ),
    }),

    // ── Editable: Target Margin% ───────────────────────────────
    ch.accessor('target_margin_pct', {
      header: 'Target Margin %',
      size: 130,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="number"
          placeholder="30"
          onChange={(v) => onCellChange(row.original.id, 'target_margin_pct', Number(v))}
        />
      ),
    }),

    // ── Calculated: Suggested Listing Price ───────────────────
    ch.accessor('suggested_listing_price', {
      header: 'Sug. Listing Price',
      size: 140,
      cell: ({ getValue }) => (
        <CalculatedCell value={formatCurrency(getValue())} />
      ),
    }),

    // ── Editable: Actual Listing Price ────────────────────────
    ch.accessor('actual_listing_price', {
      header: 'Listing Price',
      size: 130,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="number"
          placeholder="0.00"
          onChange={(v) => onCellChange(row.original.id, 'actual_listing_price', Number(v))}
        />
      ),
    }),

    // ── Calculated: Output GST ─────────────────────────────────
    ch.accessor('output_gst', {
      header: 'Output GST',
      size: 110,
      cell: ({ getValue }) => (
        <CalculatedCell value={formatCurrency(getValue())} />
      ),
    }),

    // ── Calculated: Final GST Payable ─────────────────────────
    ch.accessor('final_gst_payable', {
      header: 'GST Payable',
      size: 115,
      cell: ({ getValue }) => (
        <CalculatedCell value={formatCurrency(getValue())} variant="warning" />
      ),
    }),

    // ── Calculated: Expected Profit ────────────────────────────
    ch.accessor('expected_profit', {
      header: 'Est. Profit',
      size: 115,
      cell: ({ getValue }) => {
        const v = getValue()
        return <CalculatedCell value={formatCurrency(v)} variant={v >= 0 ? 'success' : 'danger'} />
      },
    }),

    // ── Calculated: Margin % ──────────────────────────────────
    ch.accessor('margin_pct', {
      header: 'Actual Margin %',
      size: 100,
      cell: ({ getValue }) => {
        const v = getValue()
        return <CalculatedCell value={formatPercent(v)} variant={v >= 0 ? 'success' : 'danger'} />
      },
    }),

    // ── Editable: Notes ────────────────────────────────────────
    ch.accessor('notes', {
      header: 'Notes',
      size: 180,
      enableSorting: false,
      cell: ({ row, getValue }) => (
        <EditableCell
          value={getValue()}
          type="text"
          placeholder="Add notes…"
          onChange={(v) => onCellChange(row.original.id, 'notes', v)}
        />
      ),
    }),

    // ── Dynamic: Custom Columns ────────────────────────────────
    ...customColumns.map((col) =>
      ch.display({
        id: `custom_${col.id}`,
        header: col.name,
        size: 130,
        cell: ({ row }) => (
          <EditableCell
            value={(row.original.custom_values?.[col.id] as string | number) ?? ''}
            type={col.type === 'number' ? 'number' : 'text'}
            placeholder="—"
            onChange={(v) => {
              const current = row.original.custom_values ?? {}
              onCellChange(row.original.id, 'custom_values', {
                ...current,
                [col.id]: col.type === 'number' ? Number(v) : v,
              } as unknown as string)
            }}
          />
        ),
      })
    ),
  ]
}
