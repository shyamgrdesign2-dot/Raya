import { useLayoutEffect, useState } from 'react'
import { Icon } from '../../components/icons'
import { Input } from '../../components/ui/input'
import { TabsList, TabsTrigger } from '../../components/ui/tabs'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '../../components/ui/empty'

export function useCompactWorkList(root) {
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 40rem)').matches)
  useLayoutEffect(() => {
    const element = root.current
    if (!element) return
    const threshold = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * 40
    const resize = () => setCompact(element.clientWidth <= threshold)
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    return () => observer.disconnect()
  }, [root])
  return compact
}

export function WorkListViews({ label, items, value }) {
  return <div data-work-list-nav=""><TabsList variant="line" className="w-full justify-start border-0 p-0" data-workspace-tabs="" aria-label={label}>
    {items.map(item => <TabsTrigger key={item.id} className="flex-none" value={item.id} aria-label={item.label}>
      <Icon name={item.icon} size="sm" active={item.id === value} />
      <span>{item.label}</span>
      <span data-work-list-count="" aria-hidden="true">{item.count}</span>
    </TabsTrigger>)}
  </TabsList></div>
}

export function WorkListSearch({ label, value, onChange }) {
  return <label data-work-list-search="">
    <Icon name="search" size="sm" />
    <Input type="search" aria-label={label} placeholder={label} value={value} onChange={event => onChange(event.target.value)} />
  </label>
}

export function WorkListEmpty({ icon, title, description }) {
  return <Empty className="border-0">
    <EmptyHeader>
      <EmptyMedia variant="icon"><Icon name={icon} variant="bold" size="md" /></EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      <EmptyDescription>{description}</EmptyDescription>
    </EmptyHeader>
  </Empty>
}

export function workListPath(path, query, updates) {
  const params = new URLSearchParams(query)
  for (const [name, value] of Object.entries(updates)) {
    if (value) params.set(name, value)
    else params.delete(name)
  }
  const search = params.toString()
  return search ? `${path}?${search}` : path
}

// Restore the row when Back remounts a list after opening a related detail page.
const returnPositions = new Map()
export function rememberWorkListRow(event, path) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.defaultPrevented) return
  const target = event.currentTarget
  const pane = target.closest('main')
  const table = target.closest('[data-slot="table-container"]')
  returnPositions.set(path, {
    id: target.id, top: pane?.scrollTop ?? window.scrollY, tableTop: table?.scrollTop, entry: window.history.state?.__TSR_key,
  })
}

export function useWorkListReturn(path, root) {
  useLayoutEffect(() => {
    const position = returnPositions.get(path)
    if (!position) return
    returnPositions.delete(path)
    if (position.entry !== window.history.state?.__TSR_key) return
    const target = document.getElementById(position.id)
    if (!target || !root.current?.contains(target)) return
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!target.isConnected) return
      const pane = target.closest('main')
      if (pane) pane.scrollTop = position.top
      else window.scrollTo(0, position.top)
      const table = target.closest('[data-slot="table-container"]')
      if (table && position.tableTop != null) table.scrollTop = position.tableTop
      target.focus({ preventScroll: true })
    }))
  }, [path, root])
}
