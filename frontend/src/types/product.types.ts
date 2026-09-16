export interface Product {
  id: string
  business_id: string
  product_name: string
  category: string
  quantity: number
  purchase_price: number
  purchase_gst_pct: number
  transportation_cost: number
  packaging_cost: number
  misc_cost: number
  target_margin_pct: number
  actual_listing_price: number
  notes: string
  custom_values: Record<string, string | number>
  sort_order: number
  created_at: string
  updated_at: string
}

// Calculated fields derived at render time — never stored
export interface ProductCalculated {
  input_gst: number
  total_purchase_cost: number
  suggested_listing_price: number
  output_gst: number
  final_gst_payable: number
  expected_profit: number
  margin_pct: number
}

export type ProductWithCalculated = Product & ProductCalculated

export interface CreateProductInput {
  business_id: string
  product_name?: string
  category?: string
  quantity?: number
  purchase_price?: number
  purchase_gst_pct?: number
  transportation_cost?: number
  packaging_cost?: number
  misc_cost?: number
  target_margin_pct?: number
  actual_listing_price?: number
  notes?: string
  custom_values?: Record<string, string | number>
  sort_order?: number
}

export type UpdateProductInput = Partial<Omit<Product, 'id' | 'business_id' | 'created_at'>>

export interface CustomColumn {
  id: string
  business_id: string
  name: string
  type: 'text' | 'number'
  sort_order: number
  created_at: string
}

export interface CreateCustomColumnInput {
  business_id: string
  name: string
  type?: 'text' | 'number'
  sort_order?: number
}
