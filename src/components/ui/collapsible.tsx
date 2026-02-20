import { useState } from 'react'
import { cn } from '../../lib/utils'

type CollapsibleProps = React.HTMLAttributes<HTMLDivElement> & {
  defaultOpen?: boolean
  trigger: React.ReactNode
  triggerClassName?: string
}

export function Collapsible({
  className,
  defaultOpen = true,
  trigger,
  triggerClassName,
  children,
  ...props
}: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div
      className={cn(
        'overflow-hidden rounded-lg bg-[#18181b]',
        'border border-white/[0.06] transition-colors hover:border-white/[0.08]',
        className,
      )}
      {...props}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-[#efeff1] transition-colors hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/20 focus-visible:ring-inset',
          triggerClassName ?? 'bg-[#1f1f23] hover:bg-white/[0.04]',
        )}
      >
        <span className="flex min-h-[1.5em] flex-1 items-center justify-between gap-3">
          {trigger}
        </span>
        <span
          className={cn(
            'shrink-0 text-[#adadb8] text-[0.6rem] transition-transform',
            !open && '-rotate-90',
          )}
          aria-hidden
        >
          ▼
        </span>
      </button>
      {open && (
        <div className="border-t border-white/[0.06] bg-[#18181b]">
          {children}
        </div>
      )}
    </div>
  )
}
