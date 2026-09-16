import { cn } from '@/lib/utils'

interface Props {
  value: string
  highlight?: boolean
  variant?: 'default' | 'success' | 'danger' | 'warning'
}

export function CalculatedCell({ value, highlight, variant = 'default' }: Props) {
  return (
    <div
      className={cn(
        'w-full h-full min-h-[28px] px-1.5 py-0.5 text-sm text-right font-medium rounded select-none',
        highlight && 'bg-muted/40',
        variant === 'success' && 'text-emerald-700',
        variant === 'danger' && 'text-red-600',
        variant === 'warning' && 'text-amber-700',
        variant === 'default' && 'text-foreground/80',
      )}
    >
      {value}
    </div>
  )
}
