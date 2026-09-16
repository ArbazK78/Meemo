export const PRODUCT_CATEGORIES = [
  'Electronics',
  'Fashion',
  'Home & Kitchen',
  'Beauty & Personal Care',
  'Sports & Fitness',
  'Toys & Baby Products',
  'Books & Stationery',
  'Grocery & Gourmet Foods',
  'Automotive & Accessories',
  'Jewelry & Accessories',
  'Other',
] as const

export type ProductCategory = typeof PRODUCT_CATEGORIES[number]

export interface InventoryItem {
  id: string
  business_id: string
  product_name: string
  sku: string
  category: ProductCategory
  description?: string | null
  price: number
  cost_price?: number
  image_url?: string | null
  hsn_code?: string | null
  platform_ids: {
    asin?: string
    fsn?: string
    [key: string]: string | undefined
  }
  unit: string
  low_stock_days: number
  low_stock_units: number
  restock_returns: boolean
  velocity_window_days?: number
  created_at: string
  updated_at?: string
  // Computed fields populated via ledger aggregations
  current_stock?: number
  total_sold?: number
  total_returned?: number
  stock_status?: 'in_stock' | 'low' | 'critical' | 'out'
}

export interface StockTransaction {
  id: string
  business_id: string
  inventory_item_id: string
  transaction_type: 'initial_stock' | 'sale' | 'return' | 'adjustment'
  quantity: number
  transaction_date: string
  platform?: string
  order_id?: string
  order_item_id?: string
  notes?: string
  created_at: string
}

export interface CreateInventoryItemInput {
  business_id: string
  product_name: string
  sku: string
  category: ProductCategory
  description?: string
  price: number
  cost_price?: number
  current_stock: number
  image_url?: string
  hsn_code?: string
  platform_ids?: {
    asin?: string
    fsn?: string
  }
  unit?: string
  low_stock_units?: number
}
