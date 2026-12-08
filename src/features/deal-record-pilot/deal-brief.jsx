import { useState } from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store'
import { dealRead } from '@/context'
import { dealInsight, levelLabel } from '@/reason'
import { sourceOf } from '@/attribution'
import { rel } from '@/time'

/* Raya's read on the full deal page, as 1 AI card (user, 8 Dec 2026: "minimal and better"). The old block said the same line twice
   (the read and the reasoning headline) and spread "Started by", the read, Why and Next over 4 rows. Now: the verdict chip and how
   sure, 1 line on why, the 1 next step with a button to make it the deal's next step, then the reasoning folded. Where the deal came
   from is a quiet footer. Nothing here is written by a model: it is the same rule-based read (context.js, reason.js). */
const TONE = { high: 'match', medium: 'gaps', low: 'risk' }

export function DealBrief({ o, onSetNextStep }) {
  const { state } = useStore()
  const [open, setOpen] = useState(false)
  const read = o.IsClosed ? null : dealRead(state, o)
  const insight = dealInsight(state, o)
  const src = sourceOf(state, o)
  const next = insight.next?.label
  const isNext = next && String(o.NextStep || '').trim().toLowerCase() === next.trim().toLowerCase()
  return <section data-deal-brief="" aria-label="Raya's read">
    <header data-deal-brief-head="">
      <span data-deal-brief-title=""><Icon name="spark" size="sm" variant="bulk" />Raya's read</span>
      {read && <span className={'read-chip read-' + read.tone}><span className="read-dot" aria-hidden="true" />{read.label}</span>}
      <span data-deal-brief-level="" title={insight.levelWhy}>{levelLabel(insight.level)}</span>
    </header>
    <p data-deal-brief-why="">{read ? read.why : insight.headline}</p>
    {next && <div data-deal-brief-next="">
      <span data-deal-brief-next-copy=""><small>Next</small><strong>{next}</strong>{insight.next.why && <span>{insight.next.why}</span>}</span>
      {onSetNextStep && !isNext && <Button type="button" variant="tonal" size="sm" theme="ai" onClick={() => onSetNextStep(next)}>Make it the next step</Button>}
      {isNext && <span data-deal-brief-set=""><Icon name="checkCircle" size="sm" variant="bold" />On the deal</span>}
    </div>}
    <button type="button" data-deal-brief-fold="" aria-expanded={open} onClick={() => setOpen(!open)}>
      How Raya got here · {insight.steps.length} {insight.steps.length === 1 ? 'step' : 'steps'} from {insight.facts.length} {insight.facts.length === 1 ? 'fact' : 'facts'}
      <Icon name={open ? 'chevUp' : 'chev'} size="xs" />
    </button>
    {open && <ol data-deal-brief-steps="">
      {insight.steps.map((step, i) => <li key={i}><strong>{step.text}</strong><span>Rule: {step.rule}</span></li>)}
      {insight.facts.map(fact => <li key={fact.id} data-fact=""><span>{fact.text}</span><small>{fact.src}{fact.at ? ` · ${rel(fact.at)}` : ''}</small></li>)}
    </ol>}
    <footer data-deal-brief-source=""><Icon name="source" size="xs" />
      <span>Started by {src.kind === 'none' ? src.label : `${src.kindLabel}: ${src.label}`}{src.detail ? `. ${src.detail.replace(/\.$/, '')}` : ''}</span>
    </footer>
  </section>
}
