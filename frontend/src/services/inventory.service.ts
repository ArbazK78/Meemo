import { supabase } from './supabase'
import type {
  InventoryItem,
  CreateInventoryItemInput,
  StockTransaction,
} from '@/types/inventory.types'

export const inventoryService = {
  /**
   * Fetch all inventory items for a business along with current stock computed from the transaction ledger
   */
  async getItems(businessId: string): Promise<InventoryItem[]> {
    // 1. Fetch inventory master items
    const { data: items, error: itemsError } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })

    if (itemsError) {
      // Catch table not yet migrated
      if (itemsError.code === 'PGRST205' || itemsError.message?.includes('inventory_items')) {
        throw new Error('MIGRATION_REQUIRED: Table public.inventory_items not found. Please run 005_inventory_complete.sql in your Supabase SQL Editor.')
      }
      throw itemsError
    }

    if (!items || items.length === 0) return []

    // 2. Fetch stock transactions to compute real-time stock levels
    const itemIds = items.map((i: any) => i.id)
    const { data: transactions, error: txError } = await supabase
      .from('stock_transactions')
      .select('*')
      .eq('business_id', businessId)
      .in('inventory_item_id', itemIds)

    if (txError) {
      console.warn('Could not fetch stock transactions, defaulting to 0:', txError)
    }

    const txs: StockTransaction[] = transactions ?? []

    // Aggregate transactions per item
    const stockMap = new Map<string, { currentStock: number; totalSold: number; totalReturned: number }>()

    for (const item of items) {
      stockMap.set(item.id, { currentStock: 0, totalSold: 0, totalReturned: 0 })
    }

    for (const tx of txs) {
      const entry = stockMap.get(tx.inventory_item_id)
      if (!entry) continue

      if (tx.transaction_type === 'initial_stock' || tx.transaction_type === 'adjustment') {
        entry.currentStock += tx.quantity
      } else if (tx.transaction_type === 'sale') {
        entry.currentStock -= Math.abs(tx.quantity)
        entry.totalSold += Math.abs(tx.quantity)
      } else if (tx.transaction_type === 'return') {
        entry.currentStock += Math.abs(tx.quantity)
        entry.totalReturned += Math.abs(tx.quantity)
      }
    }

    return items.map((item: any) => {
      const stats = stockMap.get(item.id) || { currentStock: 0, totalSold: 0, totalReturned: 0 }
      let stock_status: 'in_stock' | 'low' | 'critical' | 'out' = 'in_stock'
      if (stats.currentStock <= 0) {
        stock_status = 'out'
      } else if (stats.currentStock <= 5) {
        stock_status = 'critical'
      } else if (stats.currentStock <= 10) {
        stock_status = 'low'
      } else {
        stock_status = 'in_stock'
      }

      return {
        ...item,
        current_stock: stats.currentStock,
        total_sold: stats.totalSold,
        total_returned: stats.totalReturned,
        stock_status,
      } as InventoryItem
    })
  },

  /**
   * Create an inventory item and register initial stock in the event ledger
   */
  async createItem(input: CreateInventoryItemInput): Promise<InventoryItem> {
    // 1. Insert master inventory item
    const { data: item, error: itemError } = await supabase
      .from('inventory_items')
      .insert({
        business_id: input.business_id,
        product_name: input.product_name.trim(),
        sku: input.sku.trim(),
        category: input.category,
        description: input.description?.trim() || null,
        price: Number(input.price) || 0,
        cost_price: Number(input.cost_price) || 0,
        image_url: input.image_url || null,
        hsn_code: input.hsn_code?.trim() || null,
        platform_ids: input.platform_ids || {},
        unit: input.unit || 'piece',
        low_stock_units: Number(input.low_stock_units) || 5,
        low_stock_days: 7,
        restock_returns: true,
      })
      .select()
      .single()

    if (itemError) {
      if (itemError.code === '23505') {
        throw new Error(`A product with SKU "${input.sku}" already exists for this business.`)
      }
      if (itemError.code === 'PGRST205' || itemError.message?.includes('inventory_items')) {
        throw new Error('MIGRATION_REQUIRED: Table public.inventory_items not found. Please run 005_inventory_complete.sql in your Supabase SQL Editor.')
      }
      throw itemError
    }

    // 2. Insert initial stock into ledger if quantity > 0
    if (input.current_stock > 0) {
      const { error: txError } = await supabase
        .from('stock_transactions')
        .insert({
          business_id: input.business_id,
          inventory_item_id: item.id,
          transaction_type: 'initial_stock',
          quantity: Math.max(0, Math.floor(input.current_stock)),
          transaction_date: new Date().toISOString().split('T')[0],
          platform: 'manual',
          notes: 'Initial stock on item creation',
        })

      if (txError) {
        console.error('Failed to log initial stock transaction:', txError)
      }
    }

    return {
      ...item,
      current_stock: input.current_stock,
      total_sold: 0,
      total_returned: 0,
      stock_status:
        input.current_stock <= 0
          ? 'out'
          : input.current_stock <= 5
          ? 'critical'
          : input.current_stock <= 10
          ? 'low'
          : 'in_stock',
    }
  },

  /**
   * Strict image file validation and upload to Supabase Storage (with Base64 fallback)
   */
  async uploadProductImage(businessId: string, file: File): Promise<string> {
    // 1. Strict format validation: only PNG, JPEG, JPG, HEVC/HEIC allowed
    const validExtensions = ['png', 'jpg', 'jpeg', 'heic', 'heif', 'hevc']
    const fileExt = file.name.split('.').pop()?.toLowerCase() || ''
    const validMimes = [
      'image/png',
      'image/jpeg',
      'image/pjpeg',
      'image/heic',
      'image/heif',
      'image/hevc',
    ]

    const isValidExt = validExtensions.includes(fileExt)
    const isValidMime = validMimes.includes(file.type.toLowerCase()) || fileExt === 'heic' || fileExt === 'hevc'

    if (!isValidExt || !isValidMime) {
      throw new Error(
        `Invalid file type "${file.name}". Only PNG, JPEG, JPG, and HEVC/HEIC image files are allowed. WEBP, PDF, and other formats are strictly prohibited.`
      )
    }

    // Max 10MB
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Image file size must be less than 10MB.')
    }

    // 2. Try Supabase Storage upload
    try {
      const timestamp = Date.now()
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
      const storagePath = `${businessId}/${timestamp}-${cleanFileName}`

      const { data, error } = await supabase.storage
        .from('product-images')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: true,
        })

      if (!error && data) {
        const { data: publicUrlData } = supabase.storage
          .from('product-images')
          .getPublicUrl(storagePath)
        if (publicUrlData?.publicUrl) {
          return publicUrlData.publicUrl
        }
      }
    } catch (err) {
      console.warn('Supabase storage upload failed, converting to optimized Data URL fallback:', err)
    }

    // 3. Fallback to Data URL if storage bucket is not configured yet
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(new Error('Failed to read image file'))
      reader.readAsDataURL(file)
    })
  },

  /**
   * Delete an inventory item
   */
  async deleteItem(itemId: string): Promise<void> {
    const { error } = await supabase
      .from('inventory_items')
      .delete()
      .eq('id', itemId)

    if (error) throw error
  },

  /**
   * Adjust stock to a new exact quantity by inserting an event ledger transaction
   */
  async updateStock(
    businessId: string,
    itemId: string,
    newStock: number,
    currentStock: number
  ): Promise<void> {
    const diff = newStock - currentStock
    if (diff === 0) return

    const { error } = await supabase.from('stock_transactions').insert({
      business_id: businessId,
      inventory_item_id: itemId,
      transaction_type: 'adjustment',
      quantity: diff,
      transaction_date: new Date().toISOString().split('T')[0],
      platform: 'manual',
      notes: `Manual stock adjustment to ${newStock} units`,
    })

    if (error) throw error
  },

  /**
   * Zero-out the entire stock for a product
   */
  async markOutOfStock(
    businessId: string,
    itemId: string,
    currentStock: number
  ): Promise<void> {
    if (currentStock <= 0) return

    const { error } = await supabase.from('stock_transactions').insert({
      business_id: businessId,
      inventory_item_id: itemId,
      transaction_type: 'adjustment',
      quantity: -currentStock,
      transaction_date: new Date().toISOString().split('T')[0],
      platform: 'manual',
      notes: 'Manual inventory zero-out (Marked Out of Stock)',
    })

    if (error) throw error
  },
}
