/* The tabs of a module page (9 Nov 2026, src/ia.js): Companies shows Companies, People, Leads, Meetings and the custom objects homed
   there; Events shows Events and Attendance. 1 tab row per module, never a row of every object, so a tab never opens a screen that
   belongs to another module. */
import { useStore } from '../store'
import { Tabs } from './ui'
import { hubTabs, tabPath } from '../ia'

export default function ModuleTabs({ nav, value }) {
  const { go } = useStore()
  return <Tabs tabs={hubTabs(nav).map(({ id, label, icon }) => ({ id, label, icon }))} value={value} onChange={id => go(tabPath(nav, id))} className="crm-tabs scroll-tabs" />
}
