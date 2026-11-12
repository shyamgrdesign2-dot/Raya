/* Section tabs (19 Oct 2026). The sidebar lists the things a revenue team works on. Every other view of one of them is a tab inside
   it, not a sidebar item. 1 rule on every section: the section name is the page title, these tabs sit under it, each tab names what
   it shows, and a tab's own actions sit on the right of the title. Old links keep working: each tab is its own route, and the
   sidebar lights the parent (Shell.jsx SECTION_OF). */
import { useStore } from '../store'
import { Tabs } from './ui'

const SECTIONS = {
  accounts: { title: 'Companies', tabs: [['accounts', 'All companies'], ['customers', 'Customers']] },
  // Signals sits with what it starts (10 Nov 2026, Mothi: "signals ... should be moved under automations not companies"). A signal is
  // a trigger; the feed, its sources and the signal templates are 1 click apart. #/signals keeps working and lights Automations.
  automations: { title: 'Automations', tabs: [['automations', 'Automations'], ['signals', 'Signals']] },
}
// Route (first path part) to its sidebar section.
export const SECTION_OF = Object.fromEntries(Object.entries(SECTIONS).flatMap(([k, s]) => s.tabs.map(([r]) => [r, k])))

export default function SectionTabs({ at }) {
  const { go } = useStore()
  const s = SECTIONS[SECTION_OF[at]]
  if (!s) return null
  return <Tabs tabs={s.tabs.map(([id, label]) => ({ id, label }))} value={at} onChange={id => go('/' + id)} className="page-tabs" />
}
