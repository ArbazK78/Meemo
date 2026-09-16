import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateBusiness, useUpdateBusiness } from './useBusinesses'
import type { Business } from '@/types/business.types'

const schema = z.object({
  name: z.string().min(1, 'Business name is required').max(80),
  default_margin: z.coerce.number().min(0).max(1000),
})

type FormData = z.infer<typeof schema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  business?: Business | null
}

export function BusinessForm({ open, onOpenChange, business }: Props) {
  const isEdit = !!business
  const createMutation = useCreateBusiness()
  const updateMutation = useUpdateBusiness()
  const isPending = createMutation.isPending || updateMutation.isPending

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as any,
    defaultValues: { name: '', default_margin: 30 },
  })

  useEffect(() => {
    if (business) {
      reset({ name: business.name, default_margin: business.default_margin })
    } else {
      reset({ name: '', default_margin: 30 })
    }
  }, [business, reset])

  async function onSubmit(data: FormData) {
    if (isEdit && business) {
      await updateMutation.mutateAsync({ id: business.id, input: data })
    } else {
      await createMutation.mutateAsync(data)
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit business' : 'New business'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="biz-name">Business name</Label>
            <Input
              id="biz-name"
              placeholder="e.g. Rizz Living"
              {...register('name')}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="biz-margin">Default margin (%)</Label>
            <Input
              id="biz-margin"
              type="number"
              step="0.01"
              placeholder="30"
              {...register('default_margin')}
            />
            {errors.default_margin && (
              <p className="text-xs text-destructive">{errors.default_margin.message}</p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Save changes' : 'Create business'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
