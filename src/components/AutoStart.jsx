/* Automation templates (22 Oct 2026; compact pass the same day, Mothi: "too clumsy and spread across", "group similar things together").
   1 section: a heading with the job filter beside it, 1 line that says nothing runs until it is tested, then a 3-column grid. A card:
   the trigger, the name, why it helps (2 lines), then steps and credits with Turn on (or Open when it is already yours). Grouped by job
   (After meetings, Deal risk, Renewals) through the filter, not by sub-headings. first: a workspace with no automations, where the
   templates lead the page. Raya rules kept: 32px controls, linear.css tokens, 1 primary button per page (the header's). */
import { useState } from 'react'
import Icon from '../icons'
import { Tabs } from './ui'
import { TRIGGERS, TEMPLATES, creditsPerRun } from '../data/automations'
import '../styles/auto-start.css'

const GROUPS = [
  { id: 'meetings', label: 'After meetings' },
  { id: 'pipeline', label: 'Deal risk' },
  { id: 'renewals', label: 'Renewals' },
]
const GROUP_OF = { followup: 'meetings', createdeal: 'meetings', atrisk: 'pipeline', closedlost: 'pipeline', renewal: 'renewals' }
const groupOf = tp => GROUP_OF[tp.key] || 'pipeline'
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`

export function AutoStart({ onTurnOn, inUse, onOpen, first }) {
  const [group, setGroup] = useState('all')
  const count = id => TEMPLATES.filter(tp => groupOf(tp) === id).length
  const tabs = [{ id: 'all', label: 'All', count: TEMPLATES.length }, ...GROUPS.filter(g => count(g.id)).map(g => ({ ...g, count: count(g.id) }))]
  const list = TEMPLATES.filter(tp => group === 'all' || groupOf(tp) === group)
  return (
    <section className={'auto-start' + (first ? ' first' : '')} aria-labelledby="as-h">
      <div className="auto-start-head">
        <div className="grow min-width-0">
          <h2 id="as-h" className="automation-heading">{first ? 'Start with a template' : 'Templates'}</h2>
          <p className="auto-start-note">Turn on makes a draft. Nothing runs until you test it and publish.</p>
        </div>
        <Tabs className="auto-start-tabs" tabs={tabs} value={group} onChange={setGroup} />
      </div>
      <ul className="auto-start-grid">
        {list.map(tp => { const def = tp.def(), have = inUse(tp.name), trig = TRIGGERS[def.trigger.kind] || TRIGGERS.manual
          return (
            <li key={tp.key} className="auto-start-template">
              <span className="auto-start-trigger"><Icon name={trig.icon} />{trig.label}</span>
              <b className="auto-start-name">{tp.name}</b>
              <span className="auto-start-why">{tp.why}</span>
              <div className="auto-start-foot">
                <span className="auto-start-meta">{plural(def.steps.length, 'step')} · about {creditsPerRun(def)} credits a run</span>
                {have ? <button className="btn ghost sm" onClick={() => onOpen(have)}>Open</button> : <button className="btn sm" onClick={() => onTurnOn(tp)}>Turn on</button>}
              </div>
            </li>
          ) })}
      </ul>
    </section>
  )
}
