import { Check, Loader2, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SaveStatus } from '@/features/products/useAutoSave'

interface Props {
  status: SaveStatus
}

export function SaveIndicator({ status }: Props) {
  if (status === 'idle') return null

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 text-xs px-2 py-1 rounded-full transition-all duration-200',
        status === 'saving' && 'text-muted-foreground bg-muted',
        status === 'saved' && 'text-emerald-700 bg-emerald-50',
        status === 'error' && 'text-red-600 bg-red-50',
      )}
    >
      {status === 'saving' && <Loader2 className="h-3 w-3 animate-spin" />}
      {status === 'saved' && <Check className="h-3 w-3" />}
      {status === 'error' && <AlertCircle className="h-3 w-3" />}
      <span>
        {status === 'saving' && 'Saving…'}
        {status === 'saved' && 'Saved'}
        {status === 'error' && 'Save failed'}
      </span>
    </div>
  )
}
