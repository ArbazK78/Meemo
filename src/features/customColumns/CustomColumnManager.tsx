import { useState } from 'react'
import { Plus, Trash2, GripVertical } from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  useCustomColumns, useCreateCustomColumn,
  useDeleteCustomColumn, useUpdateCustomColumn,
} from '@/features/products/useCustomColumns'
import type { Business } from '@/types/business.types'
import { Badge } from '@/components/ui/misc'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  business: Business
}

export function CustomColumnManager({ open, onOpenChange, business }: Props) {
  const { data: columns = [] } = useCustomColumns(business.id)
  const createCol = useCreateCustomColumn()
  const deleteCol = useDeleteCustomColumn()
  const updateCol = useUpdateCustomColumn()

  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState<'text' | 'number'>('text')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  async function handleAdd() {
    if (!newName.trim()) return
    await createCol.mutateAsync({
      business_id: business.id,
      name: newName.trim(),
      type: newType,
    })
    setNewName('')
  }

  async function handleRename(id: string) {
    if (!editName.trim()) return
    await updateCol.mutateAsync({
      id,
      updates: { name: editName.trim() },
      businessId: business.id,
    })
    setEditingId(null)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manage columns</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* System columns notice */}
          <p className="text-xs text-muted-foreground">
            System columns cannot be deleted. Add custom columns for additional data specific to{' '}
            <span className="font-medium text-foreground">{business.name}</span>.
          </p>

          {/* Custom columns list */}
          {columns.length === 0 ? (
            <div className="text-center py-6 text-sm text-muted-foreground">
              No custom columns yet
            </div>
          ) : (
            <ul className="space-y-1.5">
              {columns.map((col) => (
                <li key={col.id} className="flex items-center gap-2 group">
                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground/40 flex-shrink-0" />

                  {editingId === col.id ? (
                    <Input
                      value={editName}
                      autoFocus
                      onChange={(e) => setEditName(e.target.value)}
                      onBlur={() => handleRename(col.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRename(col.id)
                        if (e.key === 'Escape') setEditingId(null)
                      }}
                      className="h-7 text-sm flex-1"
                    />
                  ) : (
                    <span
                      className="flex-1 text-sm cursor-pointer hover:text-foreground text-foreground/80 py-1"
                      onClick={() => { setEditingId(col.id); setEditName(col.name) }}
                    >
                      {col.name}
                    </span>
                  )}

                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                    {col.type}
                  </Badge>

                  <button
                    onClick={() => deleteCol.mutate({ id: col.id, businessId: business.id })}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-opacity"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Add new column */}
          <div className="flex gap-2 items-center pt-1 border-t border-border">
            <Input
              placeholder="Column name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleAdd() }}
              className="h-8 text-sm flex-1"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as 'text' | 'number')}
              className="h-8 rounded-md border border-input bg-transparent px-2 text-sm text-foreground"
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
            </select>
            <Button
              size="sm"
              className="h-8 gap-1"
              onClick={handleAdd}
              disabled={!newName.trim() || createCol.isPending}
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
