import { supabase } from './supabase'
import type { Business, CreateBusinessInput, UpdateBusinessInput } from '@/types/business.types'
import { DEFAULT_GST_CATEGORY_MAP, DEFAULT_MARGIN } from '@/lib/constants'

export const businessesService = {
  async getAll(): Promise<Business[]> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data: memberRows, error: memberErr } = await supabase
      .from('business_members')
      .select('business_id')
      .eq('user_id', user.id)

    if (memberErr) throw memberErr

    const businessIds: string[] = (memberRows ?? []).map((r: { business_id: string }) => r.business_id)
    if (businessIds.length === 0) return []

    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .in('id', businessIds)
      .order('created_at', { ascending: true })

    if (error) throw error
    return (data ?? []) as Business[]
  },

  async getById(id: string): Promise<Business> {
    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data as Business
  },

  async create(input: CreateBusinessInput): Promise<Business> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data: business, error: bizError } = await supabase
      .from('businesses')
      .insert({
        owner_id: user.id,
        name: input.name,
        default_margin: input.default_margin ?? DEFAULT_MARGIN,
        gst_category_map: DEFAULT_GST_CATEGORY_MAP,
      })
      .select()
      .single()

    if (bizError) throw bizError

    const biz = business as Business

    const { error: memberError } = await supabase
      .from('business_members')
      .insert({
        business_id: biz.id,
        user_id: user.id,
        role: 'owner',
      })

    if (memberError) throw memberError

    return biz
  },

  async update(id: string, input: UpdateBusinessInput): Promise<Business> {
    const { data, error } = await supabase
      .from('businesses')
      .update(input)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as Business
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('businesses').delete().eq('id', id)
    if (error) throw error
  },
}
