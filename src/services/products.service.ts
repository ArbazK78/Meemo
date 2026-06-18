import { supabase } from './supabase'
import type { Product, CreateProductInput, UpdateProductInput } from '@/types/product.types'

export const productsService = {
  async getAll(businessId: string): Promise<Product[]> {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('business_id', businessId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })

    if (error) throw error
    return (data ?? []) as Product[]
  },

  async create(input: CreateProductInput): Promise<Product> {
    const { data: maxRow } = await supabase
      .from('products')
      .select('sort_order')
      .eq('business_id', input.business_id)
      .order('sort_order', { ascending: false })
      .limit(1)
      .maybeSingle()

    const nextOrder = maxRow ? (maxRow as { sort_order: number }).sort_order + 1 : 0

    const { data, error } = await supabase
      .from('products')
      .insert({
        business_id: input.business_id,
        product_name: input.product_name ?? '',
        category: input.category ?? 'Custom',
        quantity: input.quantity ?? 1,
        purchase_price: input.purchase_price ?? 0,
        purchase_gst_pct: input.purchase_gst_pct ?? 0,
        transportation_cost: input.transportation_cost ?? 0,
        packaging_cost: input.packaging_cost ?? 0,
        misc_cost: input.misc_cost ?? 0,
        target_margin_pct: input.target_margin_pct ?? 30,
        actual_listing_price: input.actual_listing_price ?? 0,
        notes: input.notes ?? '',
        custom_values: input.custom_values ?? {},
        sort_order: input.sort_order ?? nextOrder,
      })
      .select()
      .single()

    if (error) throw error
    return data as Product
  },

  async update(id: string, input: UpdateProductInput): Promise<Product> {
    const { data, error } = await supabase
      .from('products')
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as Product
  },

  async duplicate(product: Product): Promise<Product> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, created_at, updated_at, sort_order, ...rest } = product
    return productsService.create({
      ...rest,
      product_name: `${rest.product_name} (copy)`,
    })
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) throw error
  },

  async bulkDelete(ids: string[]): Promise<void> {
    const { error } = await supabase.from('products').delete().in('id', ids)
    if (error) throw error
  },

  async bulkCreate(products: CreateProductInput[]): Promise<Product[]> {
    const rows = products.map((input) => ({
      business_id: input.business_id,
      product_name: input.product_name ?? '',
      category: input.category ?? 'Custom',
      quantity: input.quantity ?? 1,
      purchase_price: input.purchase_price ?? 0,
      purchase_gst_pct: input.purchase_gst_pct ?? 0,
      transportation_cost: input.transportation_cost ?? 0,
      packaging_cost: input.packaging_cost ?? 0,
      misc_cost: input.misc_cost ?? 0,
      target_margin_pct: input.target_margin_pct ?? 30,
      actual_listing_price: input.actual_listing_price ?? 0,
      notes: input.notes ?? '',
      custom_values: input.custom_values ?? {},
      sort_order: input.sort_order ?? 0,
    }))

    const { data, error } = await supabase
      .from('products')
      .insert(rows)
      .select()

    if (error) throw error
    return (data ?? []) as Product[]
  },
}
