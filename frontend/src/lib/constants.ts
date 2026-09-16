export const DEFAULT_GST_CATEGORY_MAP: Record<string, number> = {
  Books: 0,
  Clothing: 5,
  Electronics: 18,
  Furniture: 18,
  'Home Decor': 18,
  Kitchen: 18,
  Custom: 0,
}

export const PRODUCT_CATEGORIES = Object.keys(DEFAULT_GST_CATEGORY_MAP)

export const DEFAULT_MARGIN = 30

export const SYSTEM_COLUMNS = [
  'product_name',
  'category',
  'quantity',
  'purchase_price',
  'purchase_gst_pct',
  'transportation_cost',
  'packaging_cost',
  'misc_cost',
  'target_margin_pct',
  'actual_listing_price',
  'notes',
] as const

export const CALCULATED_COLUMNS = [
  'input_gst',
  'total_purchase_cost',
  'suggested_listing_price',
  'output_gst',
  'final_gst_payable',
  'expected_profit',
  'margin_pct',
] as const

export const CSV_HEADERS = [
  'product_name',
  'category',
  'quantity',
  'purchase_price',
  'purchase_gst_pct',
  'transportation_cost',
  'packaging_cost',
  'misc_cost',
  'target_margin_pct',
  'actual_listing_price',
  'notes',
]

export const QUERY_KEYS = {
  businesses: ['businesses'] as const,
  business: (id: string) => ['businesses', id] as const,
  products: (businessId: string) => ['products', businessId] as const,
  product: (id: string) => ['products', 'detail', id] as const,
  customColumns: (businessId: string) => ['customColumns', businessId] as const,
  inventory: (businessId: string) => ['inventory', businessId] as const,
}
