import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { pipelineInsight } from '../reason'
import { PageHead } from '../components/PageHead'
import { SectionLabel, money } from '../components/ui'
import { ListCard, ListRow } from '../components/List'
import { Reasoning } from '../components/Reasoning'
import { recordPath } from '../components/Suggestion'
import Face from '../components/Face'
import { TEAMMATE } from '../teammates'
import { fmtDate, now, ymd } from '../time'

/* Pipeline review in words (11 Nov 2026, after DreamTeam's Revops Assistant page, at Mothi's ask). #/pipeline-review.
   The Forecast Analyst's page: 1 paragraph, the on-track call, 3 things to watch, 3 actions this week, then 3 groups (at risk,
   committed, gaps), each with its count, its amount and the deals in it. All of it is reason.js pipelineInsight: arithmetic over the
   deals you may see. The on-track call needs a quota (Settings > Team). With none set, the page says so and makes no call.
   The charts for the same numbers stay in Artifacts. Parts: PageHead, SectionLabel, ListCard, ListRow, the reasoning card. */
export function PipelineReview() {
  const { state, go } = useStore()
  const r = pipelineInsight(state), [open, setOpen] = useState('risk'), mate = TEAMMATE.arjun
  const verdict = r.steps[0]
  return (
    <>
      <PageHead title="Pipeline review" hero><button className="btn" onClick={() => go('/artifacts')}><Icon name="metrics" />Charts</button></PageHead>
      <div className="page-body"><div className="review-col stack16">
        <Reasoning r={{ ...r, points: [] }} title={`${mate.name}, as of ${fmtDate(ymd(now()))}`} lead={<Face teammate={mate} size={24} />} />
        <section aria-labelledby="pr-week">
          <SectionLabel id="pr-week" icon="metrics" title="This week" />
          <ListCard label="This week">
            <ListRow lead={<Icon name={r.quota ? (r.weighted >= r.quota ? 'checkCircle' : 'warn') : 'info'} className="muted" />} title={<span className="list-card-title text">{verdict.text}</span>} sub={<>Rule: {verdict.rule}.</>}
              trail={!r.quota && <button className="btn sm" onClick={() => go('/settings/quotas')}>Set a quota</button>} />
          </ListCard>
        </section>
        <section aria-labelledby="pr-watch">
          <SectionLabel id="pr-watch" icon="warn" title="Things to watch" count={r.watch.length || null} />
          <ListCard label="Things to watch" empty={{ title: 'Nothing to watch.', body: 'No open deal is at risk or stalled.' }}>
            {r.watch.map(w => <ListRow key={w.id} title={w.text} onOpen={() => go(recordPath('deal', w.id))} trail={<span className="list-card-value">{money(w.amount)}</span>} />)}
          </ListCard>
        </section>
        <section aria-labelledby="pr-act">
          <SectionLabel id="pr-act" icon="task" title="Actions this week" count={r.actions.length || null} />
          <ListCard label="Actions this week" empty={{ title: 'No action queued.', body: 'Actions come from deals at risk and from updates a buyer stated.' }}>
            {r.actions.map((a, i) => <ListRow key={a.id} lead={<span className="list-card-count">{i + 1}</span>} title={a.text} onOpen={() => go(recordPath('deal', a.id))} trail={<span className="list-card-value">{a.why}</span>} />)}
          </ListCard>
        </section>
        {r.groups.map(g => <section key={g.key} aria-labelledby={'pr-' + g.key}>
          <SectionLabel id={'pr-' + g.key} title={g.title} count={g.n} action={<span className="list-card-value">{money(g.amount)}</span>} />
          <ListCard label={g.title} empty={{ title: 'None.', body: g.line }}>
            {g.n > 0 && <ListRow title={<span className="list-card-title text">{g.line}</span>} trail={<button className="btn ghost sm" aria-expanded={open === g.key} onClick={() => setOpen(open === g.key ? null : g.key)}>{open === g.key ? 'Hide deals' : 'Show deals'}</button>} />}
            {open === g.key && g.deals.map(d => <ListRow key={d.id} title={d.name} onOpen={() => go(recordPath('deal', d.id))} sub={d.why} trail={<span className="list-card-value">{money(d.amount)}</span>} />)}
          </ListCard>
        </section>)}
      </div></div>
    </>
  )
}
