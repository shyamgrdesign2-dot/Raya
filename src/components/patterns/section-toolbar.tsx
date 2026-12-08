import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { Icon, type IconName } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SearchField } from '@/components/patterns/search-field'
import { DateRangePicker, type DateRange } from '@/components/patterns/date-range-picker'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

/* The section toolbar (docs/prd/inbox-rework-spec.md, Step 1; reworked Dec 2026 after the HMS reference filter bar). One line,
   always: search on the left, filters on the right, no box of its own and no result count, on the page padding like the list under
   it. Segments that do not fit (more than 4, or a narrow page) fold into 1 dropdown filter. Scrolled, it pins under the section
   tabs and takes the same liquid glass as the masthead. "/" focuses the search from anywhere on the page. */

const SEGMENT_MAX = 4

export type SegmentOption = { value: string; label: string; icon?: IconName; count?: number; disabled?: boolean }

export function SegmentedControl({ label, value, options, onChange, iconOnly = false }: {
  label: string; value: string; options: SegmentOption[]; onChange: (value: string) => void
  /* Icon-only (8 Dec 2026): a layout switch like Table / Calendar shows just the glyphs; the label stays as the name and tooltip. */
  iconOnly?: boolean
}) {
  const group = useRef<HTMLDivElement>(null)
  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    const enabled = options.filter(option => !option.disabled)
    const at = enabled.findIndex(option => option.value === value)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1
      : (at + (event.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length
    event.preventDefault()
    onChange(enabled[next].value)
    requestAnimationFrame(() => group.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus())
  }
  return <div ref={group} role="radiogroup" aria-label={label} data-segmented="" onKeyDown={onKey}>
    {options.map(option => {
      const on = option.value === value
      return <button key={option.value} type="button" role="radio" aria-checked={on} data-state={on ? 'on' : 'off'}
        tabIndex={on ? 0 : -1} disabled={option.disabled} onClick={() => onChange(option.value)}
        aria-label={iconOnly ? option.label : undefined} title={iconOnly ? option.label : undefined} data-icon-only={iconOnly || undefined}>
        {option.icon && <Icon name={option.icon} size="sm" variant={on ? 'bulk' : 'linear'} />}
        {!iconOnly && <span>{option.label}</span>}
        {option.count != null && <span data-segmented-count="">{option.count}</span>}
      </button>
    })}
  </div>
}

/* The folded form of a segmented control: 1 tonal button naming the choice, a radio menu under it. */
export function SegmentMenu({ label, value, options, onChange }: {
  label: string; value: string; options: SegmentOption[]; onChange: (value: string) => void
}) {
  const current = options.find(option => option.value === value) ?? options[0]
  const filtered = current && current !== options[0]
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button type="button" size="sm" variant="tonal" theme="neutral" data-segment-menu="" aria-label={`${label}: ${current?.label}`}>
        <Icon name={current?.icon ?? 'filter'} size="sm" variant={filtered ? 'bulk' : 'linear'} />
        <span>{current?.label}</span>
        {current?.count != null && <span data-segmented-count="">{current.count}</span>}
        <Icon name="chev" size="sm" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
        {options.map(option => <DropdownMenuRadioItem key={option.value} value={option.value} disabled={option.disabled}>
          {option.icon && <Icon name={option.icon} size="sm" variant={option.value === value ? 'bulk' : 'linear'} />}
          <span>{option.label}</span>
          {option.count != null && <span data-segmented-count="" data-menu-count="">{option.count}</span>}
        </DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
}

/* Pin under the masthead and the tab strip: measure the strip, and mark the bar stuck once it reaches its pinned line. Shared with
   the Connectors filter bar (8 Dec 2026, user: every section's filter toolbar stays pinned under the header). */
export function useStickyToolbar(bar: RefObject<HTMLElement | null>, setStuck: (stuck: boolean) => void) {
  useLayoutEffect(() => {
    const el = bar.current
    // The page scroller, or a drawer body when the section is embedded in a sheet (Inbox drawer).
    const scroller = el?.closest<HTMLElement>('[data-inbox-embedded-body], #main')
    if (!el || !scroller) return
    const tabs = scroller.querySelector<HTMLElement>(':scope :is([data-workspace-tabs], [data-work-list-nav])')
    // The masthead condenses on scroll, so its height is read live (not from the --page-masthead-h it set earlier) and observed.
    const band = scroller.querySelector<HTMLElement>(':scope :is([data-page-masthead], [data-page-frame-variant="section"]:not([data-page-masthead] *))')
    const place = () => {
      const top = (band?.getBoundingClientRect().height ?? 0) + (tabs?.getBoundingClientRect().height ?? 0)
      el.style.setProperty('--section-toolbar-top', `${top}px`)
      return top
    }
    let top = place()
    const check = () => setStuck(el.getBoundingClientRect().top - scroller.getBoundingClientRect().top <= top + 1 && scroller.scrollTop > 0)
    const observer = new ResizeObserver(() => { top = place(); check() })
    observer.observe(scroller)
    if (tabs) observer.observe(tabs)
    if (band) observer.observe(band)
    const onScroll = () => { top = place(); check() }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    check()
    return () => { observer.disconnect(); scroller.removeEventListener('scroll', onScroll) }
  }, [])

}

export function SectionToolbar({ search, segments, dates, actions, children }: {
  search: { label: string; value: string; onChange: (value: string) => void }
  segments?: { label: string; value: string; options: SegmentOption[]; onChange: (value: string) => void }
  dates?: { label: string; value: DateRange | null; onChange: (value: DateRange | null) => void; placeholder?: string }
  actions?: ReactNode
  children?: ReactNode
}) {
  const bar = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [stuck, setStuck] = useState(false)

  useStickyToolbar(bar, setStuck)

  /* "/" from anywhere on the page (not while typing) jumps to the search. */
  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key !== '/' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      if (!(event.target instanceof HTMLElement) || event.target.closest('input,textarea,select,[contenteditable="true"],[role="menu"]')) return
      if (document.querySelector('[role="dialog"],[role="alertdialog"]')) return
      event.preventDefault()
      field.current?.focus()
      field.current?.select()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const fold = (segments?.options.length ?? 0) > SEGMENT_MAX
  return <div ref={bar} data-section-toolbar="" data-stuck={stuck || undefined} role="search" aria-label={search.label}>
    <SearchField data-section-search="" label={search.label} value={search.value} onChange={search.onChange} shortcut="/" inputRef={field} />
    <div data-section-facets="">
      {children}
      {segments && (fold ? <SegmentMenu {...segments} /> : <>
        <span data-segment-wide=""><SegmentedControl {...segments} /></span>
        <span data-segment-narrow=""><SegmentMenu {...segments} /></span>
      </>)}
      {dates && <DateRangePicker mode="range" label={dates.label} value={dates.value} onChange={dates.onChange}
        placeholder={dates.placeholder ?? 'All dates'} />}
      {actions}
    </div>
  </div>
}

/* Shared matching for section lists. Search is a plain contains over the item's visible words; dates are inclusive days. */
export const matchesQuery = (query: string, ...words: unknown[]) => {
  const q = query.trim().toLowerCase()
  return !q || words.some(word => typeof word === 'string' && word.toLowerCase().includes(q))
}
export const inRange = (range: DateRange | null, at?: string | number | Date | null) => {
  if (!range || !at) return true
  const time = new Date(at).getTime()
  const end = new Date(range.end); end.setHours(23, 59, 59, 999)
  return time >= new Date(range.start).setHours(0, 0, 0, 0) && time <= end.getTime()
}
