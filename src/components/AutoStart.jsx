/* Automation templates (22 Oct 2026; compact pass the same day, Mothi: "too clumsy and spread across", "group similar things together").
   1 section: a heading with the job filter beside it, 1 line that says nothing runs until it is tested, then a 3-column grid. A card:
   the trigger, the name, why it helps (2 lines), then steps and credits with Turn on (or Open when it is already yours). Grouped by job
   (After meetings, Deal risk, Renewals) through the filter, not by sub-headings. first: a workspace with no automations, where the
   templates lead the page. Raya rules kept: 32px controls, linear.css tokens, 1 primary button per page (the header's). */
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { Tabs } from './ui'
import { ActionCard, CardGrid } from './Cards'
import { TRIGGERS, TEMPLATES, creditsPerRun } from '../data/automations'

export const TEMPLATE_GROUPS = [
  { id: 'meetings', label: 'After meetings' },
  { id: 'pipeline', label: 'Deal risk' },
  { id: 'renewals', label: 'Renewals' },
  { id: 'signals', label: 'Signals' },
]
const GROUP_OF = { followup: 'meetings', createdeal: 'meetings', atrisk: 'pipeline', closedlost: 'pipeline', renewal: 'renewals', signaljourney: 'signals', sigweb: 'signals', sigjob: 'signals', sigusage: 'signals', sigcrm: 'signals' }
export const templateGroupOf = tp => GROUP_OF[tp.key] || 'pipeline'
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`

export function AutoStart({ onTurnOn, inUse, onOpen, first }) {
  // #/automations?templates=signals opens on that group and scrolls here (old signal play links land this way).
  const { route } = useStore(), want = route.query.templates, box = useRef()
  const [group, setGroup] = useState(TEMPLATE_GROUPS.some(g => g.id === want) ? want : 'all')
  useEffect(() => { if (want) box.current?.scrollIntoView({ block: 'start' }) }, [want])
  const count = id => TEMPLATES.filter(tp => templateGroupOf(tp) === id).length
  const tabs = [{ id: 'all', label: 'All', count: TEMPLATES.length }, ...TEMPLATE_GROUPS.filter(g => count(g.id)).map(g => ({ ...g, count: count(g.id) }))]
  const list = TEMPLATES.filter(tp => group === 'all' || templateGroupOf(tp) === group)
  return (
    <section ref={box} className={'auto-start' + (first ? ' first' : '')} aria-labelledby="as-h">
      <div className="auto-start-head">
        <div className="grow min-width-0">
          <h2 id="as-h" className="automation-heading">{first ? 'Start with a template' : 'Templates'}</h2>
          <p className="auto-start-note">Turn on makes a draft. Nothing runs until you test it and publish.</p>
        </div>
        <Tabs className="auto-start-tabs" tabs={tabs} value={group} onChange={setGroup} />
      </div>
      <CardGrid labelledBy="as-h">
        {list.map(tp => { const def = tp.def(), have = inUse(tp.name), trig = TRIGGERS[def.trigger.kind] || TRIGGERS.manual
          return <ActionCard key={tp.key} icon={trig.icon} eyebrow={trig.label} title={tp.name} body={tp.why}
            meta={`${plural(def.steps.length, 'step')} · about ${creditsPerRun(def)} credits a run`}
            action={have ? <button className="btn ghost sm" onClick={() => onOpen(have)}>Open</button> : <button className="btn sm" onClick={() => onTurnOn(tp)}>Turn on</button>} /> })}
      </CardGrid>
    </section>
  )
}
