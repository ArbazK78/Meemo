export interface Business {
  id: string
  owner_id: string
  name: string
  default_margin: number
  gst_category_map: Record<string, number>
  created_at: string
}

export interface BusinessMember {
  id: string
  business_id: string
  user_id: string
  role: 'owner' | 'member'
  joined_at: string
}

export interface CreateBusinessInput {
  name: string
  default_margin?: number
}

export interface UpdateBusinessInput {
  name?: string
  default_margin?: number
  gst_category_map?: Record<string, number>
}
