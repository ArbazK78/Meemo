import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { customColumnsService } from '@/services/customColumns.service'
import { QUERY_KEYS } from '@/lib/constants'
import type { CreateCustomColumnInput, CustomColumn } from '@/types/product.types'

export function useCustomColumns(businessId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.customColumns(businessId ?? ''),
    queryFn: () => customColumnsService.getAll(businessId!),
    enabled: !!businessId,
  })
}

export function useCreateCustomColumn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateCustomColumnInput) => customColumnsService.create(input),
    onSuccess: (col) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.customColumns(col.business_id) })
      toast.success('Column added')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateCustomColumn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates, businessId }: { id: string; updates: Partial<Pick<CustomColumn, 'name' | 'sort_order'>>; businessId: string }) =>
      customColumnsService.update(id, updates),
    onSuccess: (_data, { businessId }) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.customColumns(businessId) })
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteCustomColumn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: string; businessId: string }) => customColumnsService.delete(id),
    onSuccess: (_data, { businessId }) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.customColumns(businessId) })
      toast.success('Column deleted')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
