import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/misc'
import { cn } from '@/lib/utils'

interface Props {
  label: string
  value: string
  subtext?: string
  icon: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger'
  loading?: boolean
}

export function SummaryCard({ label, value, subtext, icon, variant = 'default', loading }: Props) {
  return (
    <Card className="relative overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">
              {label}
            </p>
            {loading ? (
              <Skeleton className="h-7 w-28 mb-1" />
            ) : (
              <p className={cn(
                'text-2xl font-semibold tracking-tight truncate',
                variant === 'success' && 'text-emerald-700',
                variant === 'warning' && 'text-amber-700',
                variant === 'danger' && 'text-red-600',
                variant === 'default' && 'text-foreground',
              )}>
                {value}
              </p>
            )}
            {subtext && (
              <p className="text-xs text-muted-foreground mt-1">{subtext}</p>
            )}
          </div>

          <div className={cn(
            'flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-xl',
            variant === 'success' && 'bg-emerald-50 text-emerald-600',
            variant === 'warning' && 'bg-amber-50 text-amber-600',
            variant === 'danger' && 'bg-red-50 text-red-600',
            variant === 'default' && 'bg-muted text-muted-foreground',
          )}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
