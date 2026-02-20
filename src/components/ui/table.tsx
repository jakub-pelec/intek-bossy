import { cn } from '../../lib/utils'

type TableProps = React.HTMLAttributes<HTMLTableElement>

export function Table({ className, ...props }: TableProps) {
  return (
    <div className="relative w-full overflow-auto rounded-b-lg bg-[#18181b]">
      <table
        className={cn('w-full caption-bottom text-sm', className)}
        {...props}
      />
    </div>
  )
}

type TableHeaderProps = React.HTMLAttributes<HTMLTableSectionElement>

export function TableHeader({ className, ...props }: TableHeaderProps) {
  return (
    <thead
      className={cn(
        '[&_tr]:border-b border-white/[0.06] bg-[#1f1f23] text-[0.75rem] font-semibold uppercase text-[#adadb8]',
        className,
      )}
      {...props}
    />
  )
}

type TableBodyProps = React.HTMLAttributes<HTMLTableSectionElement>

export function TableBody({ className, ...props }: TableBodyProps) {
  return (
    <tbody
      className={cn(
        '[&_tr:last-child]:border-0 divide-y divide-white/[0.06]',
        className,
      )}
      {...props}
    />
  )
}

type TableRowProps = React.HTMLAttributes<HTMLTableRowElement>

export function TableRow({ className, ...props }: TableRowProps) {
  return (
    <tr
      className={cn(
        'border-b border-border/60 transition-colors hover:bg-muted/40',
        className,
      )}
      {...props}
    />
  )
}

type TableHeadProps = React.ThHTMLAttributes<HTMLTableCellElement>

export function TableHead({ className, ...props }: TableHeadProps) {
  return (
    <th
      className={cn(
        'h-10 px-4 text-left align-middle font-medium text-[#adadb8]',
        className,
      )}
      {...props}
    />
  )
}

type TableCellProps = React.TdHTMLAttributes<HTMLTableCellElement>

export function TableCell({ className, ...props }: TableCellProps) {
  return (
    <td
      className={cn('p-4 align-middle text-sm text-foreground', className)}
      {...props}
    />
  )
}

