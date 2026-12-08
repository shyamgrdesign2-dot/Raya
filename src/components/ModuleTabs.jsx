/* The tabs of a module page (9 Nov 2026, src/ia.js): Companies shows Companies, People, Leads, Meetings and the custom objects homed
   there; Events shows Events and Attendance. 1 tab row per module, never a row of every object, so a tab never opens a screen that
   belongs to another module. */
import { useLayoutEffect, useRef } from 'react'
import { flags } from '../app/flags'
import { Icon } from './icons'
import { useStore } from '../store'
import { Tabs } from './ui'
import { hubTabs, tabPath } from '../ia'

export default function ModuleTabs({ nav, value }) {
  const { go } = useStore()
  const list = useRef(null)
  const modern = flags.shell && flags.pages.records && flags.pages['custom-records']
  const tabs = hubTabs(nav)
  useLayoutEffect(() => {
    if (!modern) return
    const strip = list.current
    const active = strip?.querySelector('[aria-current="page"]')
    if (!active) return
    const item = active.getBoundingClientRect()
    const viewport = strip.getBoundingClientRect()
    if (item.right > viewport.right) strip.scrollLeft += item.right - viewport.right
    else if (item.left < viewport.left) strip.scrollLeft -= viewport.left - item.left
  }, [modern, nav, value])

  if (modern) {
    const icons = { company: 'building', person: 'user', lead: 'lead', deal: 'deal', event: 'calendar', attendance: 'checklist' }
    return <nav ref={list} data-workspace-tabs="" aria-label="Related record lists">
      {tabs.map(({ id, label, object }) => {
        const path = tabPath(nav, id)
        const active = id === value
        const icon = icons[object] || (id === 'meetings' ? 'calendar' : 'record')
        return <a key={id} href={'#' + path} aria-current={active ? 'page' : undefined} onClick={event => {
          if (event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return
          event.preventDefault()
          go(path)
        }}>
          <Icon size="sm" name={icon} variant={active ? 'bulk' : 'linear'} />{label}
        </a>
      })}
    </nav>
  }
  return <Tabs tabs={tabs.map(({ id, label, icon }) => ({ id, label, icon }))} value={value}
    onChange={id => go(tabPath(nav, id))} className="crm-tabs scroll-tabs" />
}
