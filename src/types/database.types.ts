export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      businesses: {
        Row: {
          id: string
          owner_id: string
          name: string
          default_margin: number
          gst_category_map: Json
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          name: string
          default_margin?: number
          gst_category_map?: Json
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          name?: string
          default_margin?: number
          gst_category_map?: Json
          created_at?: string
        }
      }
      business_members: {
        Row: {
          id: string
          business_id: string
          user_id: string
          role: string
          joined_at: string
        }
        Insert: {
          id?: string
          business_id: string
          user_id: string
          role?: string
          joined_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          user_id?: string
          role?: string
          joined_at?: string
        }
      }
      products: {
        Row: {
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
          custom_values: Json
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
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
          custom_values?: Json
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          business_id?: string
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
          custom_values?: Json
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
      }
      custom_columns: {
        Row: {
          id: string
          business_id: string
          name: string
          type: string
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          business_id: string
          name: string
          type?: string
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          name?: string
          type?: string
          sort_order?: number
          created_at?: string
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
