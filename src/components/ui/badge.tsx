import { cn } from '../../lib/utils'

type BadgeProps = React.HTMLAttributes<HTMLDivElement> & {
  variant?: 'default' | 'secondary' | 'outline' | 'success' | 'pending'
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: BadgeProps) {
  const base =
    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors'

  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    default:
      'border-transparent bg-primary text-primary-foreground hover:bg-primary/90',
    secondary:
      'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
    outline: 'text-foreground border-slate-600',
    success:
      'border-transparent bg-emerald-600/90 text-white hover:bg-emerald-600',
    pending:
      'border-amber-500/60 bg-amber-500/15 text-amber-200',
  }

  return (
    <div className={cn(base, variants[variant], className)} {...props} />
  )
}

