import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { businessesService } from '@/services/businesses.service'
import { QUERY_KEYS } from '@/lib/constants'
import type { CreateBusinessInput, UpdateBusinessInput } from '@/types/business.types'

export function useBusinesses() {
  return useQuery({
    queryKey: QUERY_KEYS.businesses,
    queryFn: () => businessesService.getAll(),
  })
}

export function useCreateBusiness() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateBusinessInput) => businessesService.create(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.businesses })
      toast.success('Business created')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateBusiness() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateBusinessInput }) =>
      businessesService.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.businesses })
      toast.success('Business updated')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteBusiness() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => businessesService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.businesses })
      toast.success('Business deleted')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
