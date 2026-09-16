import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { productsService } from '@/services/products.service'
import { QUERY_KEYS } from '@/lib/constants'
import type { CreateProductInput, Product, UpdateProductInput } from '@/types/product.types'

export function useProducts(businessId: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.products(businessId ?? ''),
    queryFn: () => productsService.getAll(businessId!),
    enabled: !!businessId,
  })
}

export function useCreateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateProductInput) => productsService.create(input),
    onSuccess: (newProduct) => {
      qc.setQueryData(
        QUERY_KEYS.products(newProduct.business_id),
        (old: Product[] | undefined) => [...(old ?? []), newProduct]
      )
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateProductInput }) =>
      productsService.update(id, input),
    // Optimistic update
    onMutate: async ({ id, input }) => {
      const queryKey = QUERY_KEYS.products(
        (qc.getQueryData<Product[]>(QUERY_KEYS.products('')) ?? []).find((p) => p.id === id)
          ?.business_id ?? ''
      )
      await qc.cancelQueries({ queryKey })
      const previous = qc.getQueryData<Product[]>(queryKey)

      qc.setQueryData<Product[]>(queryKey, (old) =>
        old?.map((p) => (p.id === id ? { ...p, ...input } : p))
      )
      return { previous, queryKey }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(context.queryKey, context.previous)
      }
    },
    onSettled: (_data, _err, { id }) => {
      // Find which business this product belongs to and invalidate
      qc.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'products',
      })
    },
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => productsService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === 'products' })
      toast.success('Product deleted')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useBulkDeleteProducts() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[]) => productsService.bulkDelete(ids),
    onSuccess: (_data, ids) => {
      qc.setQueriesData<Product[]>(
        { predicate: (q) => q.queryKey[0] === 'products' },
        (old) => old?.filter((p) => !ids.includes(p.id))
      )
      toast.success(`${ids.length} product${ids.length > 1 ? 's' : ''} deleted`)
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDuplicateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (product: Product) => productsService.duplicate(product),
    onSuccess: (newProduct) => {
      qc.setQueryData<Product[]>(
        QUERY_KEYS.products(newProduct.business_id),
        (old) => [...(old ?? []), newProduct]
      )
      toast.success('Row duplicated')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useBulkCreateProducts() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (inputs: CreateProductInput[]) => productsService.bulkCreate(inputs),
    onSuccess: (products) => {
      if (products.length > 0) {
        qc.invalidateQueries({ queryKey: QUERY_KEYS.products(products[0].business_id) })
        toast.success(`${products.length} products imported`)
      }
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
