import { useState } from 'react'
import { Building2, Check, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { BusinessForm } from '@/features/business/BusinessForm'
import { useBusinesses, useDeleteBusiness } from '@/features/business/useBusinesses'
import { useBusiness } from '@/features/business/BusinessContext'
import { cn } from '@/lib/utils'
import type { Business } from '@/types/business.types'

export function BusinessSwitcher() {
  const { data: businesses = [], isLoading } = useBusinesses()
  const { activeBusiness, setActiveBusiness } = useBusiness()
  const deleteBusiness = useDeleteBusiness()

  const [createOpen, setCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Business | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Business | null>(null)

  // Auto-select first business if none active
  if (!activeBusiness && businesses.length > 0) {
    setActiveBusiness(businesses[0])
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 max-w-[200px] justify-between font-medium"
            disabled={isLoading}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Building2 className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
              <span className="truncate">
                {activeBusiness?.name ?? (isLoading ? 'Loading…' : 'Select business')}
              </span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 flex-shrink-0 opacity-50" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel className="text-xs text-muted-foreground">Your businesses</DropdownMenuLabel>
          <DropdownMenuSeparator />

          {businesses.map((biz) => (
            <DropdownMenuItem
              key={biz.id}
              className="group flex items-center justify-between gap-2 pr-1"
              onSelect={(e) => {
                // Prevent closing when clicking action icons
                const target = e.target as HTMLElement
                if (target.closest('[data-action]')) {
                  e.preventDefault()
                  return
                }
                setActiveBusiness(biz)
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Check className={cn(
                  'h-3.5 w-3.5 flex-shrink-0',
                  activeBusiness?.id === biz.id ? 'opacity-100' : 'opacity-0'
                )} />
                <span className="truncate">{biz.name}</span>
              </div>
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                <button
                  data-action
                  onClick={(e) => { e.stopPropagation(); setEditTarget(biz) }}
                  className="p-1 rounded hover:bg-muted"
                >
                  <Pencil className="h-3 w-3 text-muted-foreground" />
                </button>
                <button
                  data-action
                  onClick={(e) => { e.stopPropagation(); setDeleteTarget(biz) }}
                  className="p-1 rounded hover:bg-destructive/10"
                >
                  <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                </button>
              </div>
            </DropdownMenuItem>
          ))}

          {businesses.length === 0 && (
            <div className="text-xs text-muted-foreground px-2 py-3 text-center">
              No businesses yet
            </div>
          )}

          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setCreateOpen(true)} className="gap-2 text-muted-foreground">
            <Plus className="h-3.5 w-3.5" />
            New business
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Create dialog */}
      <BusinessForm open={createOpen} onOpenChange={setCreateOpen} />

      {/* Edit dialog */}
      <BusinessForm
        open={!!editTarget}
        onOpenChange={(open) => { if (!open) setEditTarget(null) }}
        business={editTarget}
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteTarget?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the business and all its products. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (!deleteTarget) return
                await deleteBusiness.mutateAsync(deleteTarget.id)
                if (activeBusiness?.id === deleteTarget.id) setActiveBusiness(null)
                setDeleteTarget(null)
              }}
            >
              Delete business
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
