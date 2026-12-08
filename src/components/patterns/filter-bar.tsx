import type { ReactNode } from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/* Applied-filters bar (Dec 2026 review, after the HMS reference Filter: "chosen options appear as removable chips below the bar",
   with Clear all). A quiet tonal card across the full width under the toolbar. It shows only while something is applied: a filter
   icon and "Filtered by", every applied filter, sort or grouping as a removable chip (pass them as children), anything extra
   (Match all / Match any), and Clear all at the far right. Chips wrap onto more lines; the bar never scrolls sideways. */
export function FilterBar({ label = 'Active filters', children, extra, note, onClearAll, clearLabel = 'Clear all' }: {
  label?: string
  children: ReactNode
  extra?: ReactNode
  /** Where the view's data comes from (a saved view's note). Shown as an info tip beside Clear all, not as a loose line. */
  note?: string
  onClearAll: () => void
  clearLabel?: string
}) {
  return <div data-filter-bar="" role="group" aria-label={label}>
    <span data-filter-bar-lead=""><Icon name="filter" size="sm" variant="bulk" />Filtered by</span>
    <div data-filter-bar-chips="">{children}{extra}</div>
    {note && <Tooltip>
      <TooltipTrigger asChild><Button type="button" size="icon-sm" variant="ghost" theme="neutral" data-filter-bar-note="" aria-label={note}>
        <Icon name="info" size="sm" />
      </Button></TooltipTrigger>
      <TooltipContent side="bottom">{note}</TooltipContent>
    </Tooltip>}
    <Button type="button" size="sm" variant="ghost" theme="neutral" data-filter-bar-clear="" onClick={onClearAll}>
      <Icon name="x" size="sm" />{clearLabel}
    </Button>
  </div>
}
