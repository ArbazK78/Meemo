import { cn } from '@/lib/utils'

interface Props {
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ icon, title, description, action, className }: Props) {
  return (
    <div className={cn(
      'flex flex-col items-center justify-center text-center py-20 px-6',
      className
    )}>
      <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-muted mb-4 text-muted-foreground">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs mb-5">{description}</p>
      {action}
    </div>
  )
}
