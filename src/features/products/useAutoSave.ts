import { useCallback, useRef, useState } from 'react'
import { useUpdateProduct } from './useProducts'
import type { UpdateProductInput } from '@/types/product.types'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export function useAutoSave() {
  const updateMutation = useUpdateProduct()
  const [status, setStatus] = useState<SaveStatus>('idle')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const save = useCallback(
    (id: string, input: UpdateProductInput) => {
      // Clear any pending debounce
      if (timerRef.current) clearTimeout(timerRef.current)
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)

      setStatus('saving')

      timerRef.current = setTimeout(async () => {
        try {
          await updateMutation.mutateAsync({ id, input })
          setStatus('saved')
          // Reset to idle after 2.5s
          savedTimerRef.current = setTimeout(() => setStatus('idle'), 2500)
        } catch {
          setStatus('error')
          savedTimerRef.current = setTimeout(() => setStatus('idle'), 3000)
        }
      }, 400)
    },
    [updateMutation]
  )

  return { save, status }
}
