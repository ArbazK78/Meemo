import { supabase } from './supabase'
import type { CustomColumn, CreateCustomColumnInput } from '@/types/product.types'

export const customColumnsService = {
  async getAll(businessId: string): Promise<CustomColumn[]> {
    const { data, error } = await supabase
      .from('custom_columns')
      .select('*')
      .eq('business_id', businessId)
      .order('sort_order', { ascending: true })

    if (error) throw error
    return (data ?? []) as CustomColumn[]
  },

  async create(input: CreateCustomColumnInput): Promise<CustomColumn> {
    const { data: maxRow } = await supabase
      .from('custom_columns')
      .select('sort_order')
      .eq('business_id', input.business_id)
      .order('sort_order', { ascending: false })
      .limit(1)
      .maybeSingle()

    const nextOrder = maxRow ? (maxRow as { sort_order: number }).sort_order + 1 : 0

    const { data, error } = await supabase
      .from('custom_columns')
      .insert({
        business_id: input.business_id,
        name: input.name,
        type: input.type ?? 'text',
        sort_order: input.sort_order ?? nextOrder,
      })
      .select()
      .single()

    if (error) throw error
    return data as CustomColumn
  },

  async update(id: string, updates: Partial<Pick<CustomColumn, 'name' | 'sort_order'>>): Promise<CustomColumn> {
    const { data, error } = await supabase
      .from('custom_columns')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as CustomColumn
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('custom_columns').delete().eq('id', id)
    if (error) throw error
  },
}
