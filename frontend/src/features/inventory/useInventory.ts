import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { inventoryService } from '@/services/inventory.service'
import { QUERY_KEYS } from '@/lib/constants'
import type { CreateInventoryItemInput, InventoryItem } from '@/types/inventory.types'

export function useInventory(businessId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.inventory(businessId ?? ''),
    queryFn: () => inventoryService.getItems(businessId!),
    enabled: !!businessId,
  })
}

export function useCreateInventoryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateInventoryItemInput) => inventoryService.createItem(input),
    onSuccess: (newItem) => {
      qc.setQueryData(
        QUERY_KEYS.inventory(newItem.business_id),
        (old: InventoryItem[] | undefined) => [newItem, ...(old ?? [])]
      )
      qc.invalidateQueries({ queryKey: QUERY_KEYS.inventory(newItem.business_id) })
      toast.success(`Product "${newItem.product_name}" added successfully!`)
    },
    onError: (err: Error) => {
      if (err.message.includes('MIGRATION_REQUIRED')) {
        toast.error('Supabase Migration Required: Please run 005_inventory_complete.sql in your Supabase SQL Editor.', {
          duration: 8000,
        })
      } else {
        toast.error(err.message || 'Failed to add product')
      }
    },
  })
}

export function useDeleteInventoryItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: string; businessId: string }) =>
      inventoryService.deleteItem(id),
    onSuccess: (_data, { businessId, id }) => {
      qc.setQueryData(
        QUERY_KEYS.inventory(businessId),
        (old: InventoryItem[] | undefined) => old?.filter((item) => item.id !== id) ?? []
      )
      toast.success('Product deleted')
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to delete product'),
  })
}

export function useUpdateStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      businessId,
      itemId,
      newStock,
      currentStock,
    }: {
      businessId: string
      itemId: string
      newStock: number
      currentStock: number
    }) => inventoryService.updateStock(businessId, itemId, newStock, currentStock),
    onMutate: async ({ businessId, itemId, newStock }) => {
      await qc.cancelQueries({ queryKey: QUERY_KEYS.inventory(businessId) })
      const previous = qc.getQueryData<InventoryItem[]>(QUERY_KEYS.inventory(businessId))
      qc.setQueryData<InventoryItem[]>(QUERY_KEYS.inventory(businessId), (old) =>
        old?.map((item) => {
          if (item.id !== itemId) return item
          const stock = Math.max(0, newStock)
          const stock_status: 'in_stock' | 'low' | 'critical' | 'out' =
            stock <= 0 ? 'out' : stock <= 5 ? 'critical' : stock <= 10 ? 'low' : 'in_stock'
          return {
            ...item,
            current_stock: stock,
            stock_status,
          }
        })
      )
      return { previous, businessId }
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(QUERY_KEYS.inventory(context.businessId), context.previous)
      }
      toast.error(err.message || 'Failed to update stock')
    },
    onSuccess: () => {
      toast.success('Stock updated successfully')
    },
    onSettled: (_data, _err, { businessId }) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.inventory(businessId) })
    },
  })
}

export function useMarkOutOfStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      businessId,
      itemId,
      currentStock,
    }: {
      businessId: string
      itemId: string
      currentStock: number
    }) => inventoryService.markOutOfStock(businessId, itemId, currentStock),
    onMutate: async ({ businessId, itemId }) => {
      await qc.cancelQueries({ queryKey: QUERY_KEYS.inventory(businessId) })
      const previous = qc.getQueryData<InventoryItem[]>(QUERY_KEYS.inventory(businessId))
      qc.setQueryData<InventoryItem[]>(QUERY_KEYS.inventory(businessId), (old) =>
        old?.map((item) =>
          item.id === itemId ? { ...item, current_stock: 0, stock_status: 'out' } : item
        )
      )
      return { previous, businessId }
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(QUERY_KEYS.inventory(context.businessId), context.previous)
      }
      toast.error(err.message || 'Failed to zero-out stock')
    },
    onSuccess: () => {
      toast.success('Product marked as Out of Stock')
    },
    onSettled: (_data, _err, { businessId }) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.inventory(businessId) })
    },
  })
}
