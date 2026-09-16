import { CSV_HEADERS } from '@/lib/constants'
import type { CreateProductInput } from '@/types/product.types'

export interface ParsedRow {
  raw: Record<string, string>
  mapped: Partial<CreateProductInput>
  errors: string[]
  rowIndex: number
}

export interface ParseResult {
  rows: ParsedRow[]
  headers: string[]
  totalRows: number
  validRows: number
  invalidRows: number
}

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, '_')
}

export function parseCSV(text: string): ParseResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) {
    return { rows: [], headers: [], totalRows: 0, validRows: 0, invalidRows: 0 }
  }

  const rawHeaders = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
  const normalizedHeaders = rawHeaders.map(normalizeHeader)

  const rows: ParsedRow[] = []

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i])
    const raw: Record<string, string> = {}
    rawHeaders.forEach((h, idx) => {
      raw[h] = cells[idx]?.trim().replace(/^"|"$/g, '') ?? ''
    })

    const mapped: Partial<CreateProductInput> = {}
    const errors: string[] = []

    // Map known columns
    normalizedHeaders.forEach((norm, idx) => {
      const val = cells[idx]?.trim().replace(/^"|"$/g, '') ?? ''

      switch (norm) {
        case 'product_name': mapped.product_name = val; break
        case 'category': mapped.category = val || 'Custom'; break
        case 'quantity': mapped.quantity = Math.max(1, parseInt(val) || 1); break
        case 'purchase_price': mapped.purchase_price = parseFloat(val) || 0; break
        case 'purchase_gst_pct': mapped.purchase_gst_pct = parseFloat(val) || 0; break
        case 'transportation_cost': mapped.transportation_cost = parseFloat(val) || 0; break
        case 'packaging_cost': mapped.packaging_cost = parseFloat(val) || 0; break
        case 'misc_cost': mapped.misc_cost = parseFloat(val) || 0; break
        case 'target_margin_pct': mapped.target_margin_pct = parseFloat(val) || 30; break
        case 'actual_listing_price': mapped.actual_listing_price = parseFloat(val) || 0; break
        case 'notes': mapped.notes = val; break
      }
    })

    // Validation
    if (!mapped.product_name?.trim()) {
      errors.push('product_name is required')
    }
    if (mapped.purchase_price !== undefined && mapped.purchase_price < 0) {
      errors.push('purchase_price must be ≥ 0')
    }

    rows.push({ raw, mapped, errors, rowIndex: i })
  }

  const validRows = rows.filter((r) => r.errors.length === 0).length

  return {
    rows,
    headers: rawHeaders,
    totalRows: rows.length,
    validRows,
    invalidRows: rows.length - validRows,
  }
}

function splitCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      result.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current)
  return result
}

export function generateSampleCSV(): string {
  const header = CSV_HEADERS.join(',')
  const row1 = [
    'Wireless Earbuds', 'Electronics', '10', '800', '18',
    '50', '30', '20', '40', '1500', 'Sample product',
  ].join(',')
  const row2 = [
    'Cotton Kurta', 'Clothing', '25', '250', '5',
    '15', '10', '0', '35', '450', '',
  ].join(',')
  return [header, row1, row2].join('\n')
}
