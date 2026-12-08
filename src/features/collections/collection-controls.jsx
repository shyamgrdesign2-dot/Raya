import { useEffect, useRef } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export const CollectionTabSet = TabsPrimitive.Root

export function CollectionTabs({ label, value, items }) {
  const ref = useRef(null)
  useEffect(() => {
    const list = ref.current
    const selected = list?.querySelector('[aria-selected="true"]')
    if (!selected) return
    const row = list.getBoundingClientRect()
    const tab = selected.getBoundingClientRect()
    if (tab.right > row.right) list.scrollLeft += tab.right - row.right + 8
    if (tab.left < row.left) list.scrollLeft -= row.left - tab.left + 8
  }, [value])
  return <TabsPrimitive.List ref={ref} data-workspace-tabs="" data-collection-tabs="" aria-label={label}>
    {items.map(({ id, text, icon, count }) => <TabsPrimitive.Trigger key={id} value={id}>
      <Icon name={icon} size="sm" variant={id === value ? 'bulk' : 'linear'} />
      <span>{text}</span>
      {count != null && <span data-collection-count="">{count}</span>}
    </TabsPrimitive.Trigger>)}
  </TabsPrimitive.List>
}

export function CollectionSearch({ label, placeholder = label, value, onChange }) {
  const ref = useRef(null)
  return <div data-collection-search="">
    <Icon name="search" size="sm" />
    <Input ref={ref} aria-label={label} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} />
    {value && <TooltipProvider delayDuration={250}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button type="button" size="icon-xs" variant="ghost" aria-label="Clear search" onClick={() => { onChange(''); ref.current?.focus() }}>
            <Icon name="x" size="sm" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Clear search</TooltipContent>
      </Tooltip>
    </TooltipProvider>}
  </div>
}

export function CollectionEmpty({ title, detail, icon = 'search', children }) {
  return <Empty className="border-solid" data-collection-empty="">
    <EmptyHeader>
      <EmptyMedia variant="icon"><Icon name={icon} size="md" variant="bold" /></EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      {detail && <EmptyDescription>{detail}</EmptyDescription>}
    </EmptyHeader>
    {children}
  </Empty>
}
