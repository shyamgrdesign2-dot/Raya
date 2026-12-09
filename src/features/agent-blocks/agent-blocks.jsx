import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store'
import { fmtAgo } from '@/time'
import { Logo } from '@/components/ui'
import { ConnectBlock, TeammateBlock, UploadBlock } from './rich-blocks'
import { ImportBlock } from './import-block'
import { PhoneBlock } from './phone-block'
import { AboutBlock } from './about-block'
import { WorkLogBlock } from '@/features/conversations/work-log'
import { BarsBlock, DonutBlock, FunnelBlock, TableBlock, TrendBlock } from './chart-blocks'
import './agent-blocks.css'

/* Agent blocks (Dec 2026, from the user's "find the pattern across every card the agent makes, and build 1 dynamically
   configurable component the agent's own output drives"). Every agent reply card, across emails, record changes, questions,
   plans and approvals, is the same anatomy: a card (tone, lead, title, status, header actions) holding a stack of typed blocks and
   a footer of actions. The agent emits data; the app draws it with its own parts. Nothing the agent says can draw off-brand.

   Spec (docs/prd/agent-blocks-spec.md is the long form):
     card     { type:'card', tone, icon|lead, title, sub, option?:n, recommended?, status:{label,tone,running?}, pager, menu:[action],
                blocks:[block], footer:{ meta, actions:[action] }, resolved?:{ tone, icon, text, undo?:action } }
     text     { type:'text', text, tone?:'muted' }
     banner   { type:'banner', tone:'info'|'warning'|'error'|'success', title, text }
     fields   { type:'fields', items:[{ label, value, flag?:{label,tone}, mono? }], copy? }
     message  { type:'message', to, from, via, subject, body, flag?, copy? }
     choice   { type:'choice', question?, note?, options:[{value,label,sub?,icon?}], multi?, value?, submit?:{label}, action, done? }
     rows     { type:'rows', items:[{ icon?, logo?:appName, title, meta?, tag?:{label,tone}, action? }] }   (logo: the app's own mark)
     change   { type:'change', items:[{ label, from, to }] }
     why      { type:'why', title?, confidence?:'high'|'medium'|'low', points:[text], next? }
     steps    { type:'steps', items:[{ text, state:'done'|'run'|'wait'|'failed' }] }
     actions  { type:'actions', items:[action] }
     progress { type:'progress', items:[{ label, value, of, tone?, note? }] }
     range    { type:'range', label, min, max, low, likely, high, target?, delta?:{label,tone} }   (each point { value, label })
     quote    { type:'quote', text, author, where?, n? }
     sources  { type:'sources', label?, items:[{ icon?, label, meta?, action? }] }
     compare  { type:'compare', columns:[{label,tag?}], rows:[{ label, values:[], keep?:index }], reason? }
     rule     { type:'rule', when, then, scope? }
     stats    { type:'stats', items:[{ label, value, note? }], source? }   (analytics tiles: 2 to 4 numbers, then where they came from)
     trend / bars / funnel / table: see chart-blocks.jsx (plan D, docs/agent-card-spec.md)
     connect / import / teammate: see rich-blocks.jsx (plan C): an app connection with its states and tool permissions, a file
              import (source, column mapping, preview, duplicates, result with Undo), and a teammate draft or created teammate.
     carousel { type:'carousel', title, hint?, numbered?, items:[card], actions?:[action] }   (numbered adds Option 1, 2, 3 to each card)
     action   { label, icon?, kind:'primary'|'tonal'|'neutral'|'ghost'|'skip'|'danger'|'destructive', trail?, name, context? }  ->  onAction(name, context)
   House rules the renderer enforces: tonal wells inside a card, never inner strokes; one solid primary per card; linear icons at
   rest, bulk when chosen; no em dashes in copy. */

const TONES = ['neutral', 'ai', 'info', 'success', 'warning', 'error']
const tone = value => TONES.includes(value) ? value : 'neutral'

/* CTA semantics. The kind says what the action means; the renderer picks the ink, so every agent's buttons read the same.
     primary      the one decision (Approve, Send, Use this). Solid green, last on the right. One per card.
     tonal        a positive second step (Approve all, Find email). Green tonal.
     neutral      a side step (Edit, Preview, Open). Neutral tonal.
     ghost        quiet (Later, Close).
     skip         step back without deciding. Warning ink, always at the far left.
     danger       a reversible no (Reject, Stop, Pause, Remove). Red tonal with its icon.
     destructive  an irreversible no (Delete). Solid red, asks before it runs.
   Direction icons (right, arrowR, chev) trail the label; every icon is linear at rest. */
const ACTION_LOOK = {
  primary: ['solid', 'primary'], tonal: ['tonal', 'primary'], neutral: ['tonal', 'neutral'], ghost: ['ghost', 'neutral'],
  // skip (Later, Not now, Keep them) is warning tonal (client, 9 Dec 2026): a real choice, never plain text that reads as a dead end.
  skip: ['tonal', 'warning'], danger: ['tonal', 'error'], destructive: ['solid', 'error'],
}
const ACTION_ORDER = { skip: 0, ghost: 1, danger: 2, neutral: 3, tonal: 4, primary: 5, destructive: 5 }
const TRAILING = new Set(['right', 'arrowR', 'chev'])
const byOrder = (a, b) => (ACTION_ORDER[a.kind || 'tonal'] ?? 3) - (ACTION_ORDER[b.kind || 'tonal'] ?? 3)

function ActionButton({ a, send, size }) {
  const kind = ACTION_LOOK[a.kind] ? a.kind : 'tonal'
  const [variant, theme] = ACTION_LOOK[kind]
  const trail = a.icon && (a.trail ?? TRAILING.has(a.icon))
  const [armed, setArmed] = useState(false)
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t) }, [armed])
  const icon = a.icon && <Icon name={a.icon} size="sm" variant="linear" />
  function click() {
    if (kind === 'destructive' && !armed) { setArmed(true); return }
    setArmed(false)
    send(a)
  }
  return <Button type="button" size={size} variant={variant} theme={theme} disabled={a.disabled} title={a.why}
    data-action-kind={kind} data-skip-action={kind === 'skip' ? '' : undefined} data-icon-trail={trail || undefined}
    onClick={click}>{!trail && icon}{armed ? `Confirm ${a.label.toLowerCase()}` : a.label}{trail && icon}</Button>
}

function CopyButton({ text, label = 'Copy' }) {
  const { notify } = useStore()
  return <Button type="button" size="icon-sm" variant="ghost" theme="neutral" aria-label={label} title={label} data-block-copy=""
    onClick={() => { navigator.clipboard?.writeText(text); notify('Copied') }}><Icon name="copy" size="sm" /></Button>
}

function ChoiceBlock({ b, send, onDismiss }) {
  const multi = !!b.multi
  const [sel, setSel] = useState(b.value ?? (multi ? [] : null))
  const done = b.done != null
  const picked = done ? b.done : sel
  const has = v => multi ? [].concat(picked || []).includes(v) : picked === v
  const tap = v => { if (!done) setSel(multi ? (sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v]) : v) }
  const ready = multi || sel != null
  const submit = v => { if (!done && (v !== undefined || ready)) send(b.action, { value: v !== undefined ? v : sel }) }
  const box = useRef(null)
  const name = useId()
  useEffect(() => { if (b.autoFocus && !done) box.current?.querySelector('[role=radio],[role=checkbox]')?.focus({ preventScroll: true }) }, [b.autoFocus, done])
  function onKey(event) {
    if (done || event.metaKey || event.ctrlKey || event.altKey) return
    const i = event.key.length === 1 ? 'ABCDEFGHIJ'.indexOf(event.key.toUpperCase()) : -1
    if (i >= 0 && i < b.options.length) { event.preventDefault(); tap(b.options[i].value); return }
    if (event.key === 'Enter' && ready) { event.preventDefault(); submit() }
  }
  return <div data-block="choice" data-done={done || undefined} ref={box} onKeyDown={onKey}>
    {(b.question || (onDismiss && !done)) && <div data-block-choice-head="">
      {b.question && <p data-block-question="" id={name}>{b.question}</p>}
      {onDismiss && !done && <Button type="button" size="icon-sm" variant="ghost" theme="neutral" aria-label="Dismiss" onClick={onDismiss}>
        <Icon name="x" size="sm" /></Button>}
    </div>}
    {b.note && <p data-block-note="">{b.note}</p>}
    <div role={multi ? 'group' : 'radiogroup'} aria-labelledby={b.question ? name : undefined} aria-label={b.question ? undefined : b.label || 'Options'} data-block-options="">
      {b.options.map((o, i) => {
        const on = has(o.value)
        return <button key={String(o.value)} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} data-state={on ? 'on' : 'off'}
          disabled={done && !on} onClick={() => tap(o.value)} onDoubleClick={() => { if (!multi) submit(o.value) }}>
          <span data-block-indicator={multi ? 'check' : 'radio'} aria-hidden="true">{multi && on && <Icon name="check" size="xs" />}</span>
          {o.icon && <Icon name={o.icon} size="sm" variant={on ? 'bulk' : 'linear'} />}
          <span data-block-option-text=""><span>{o.label}</span>{o.sub && <small>{o.sub}</small>}</span>
          {!done && <kbd data-block-key="" aria-hidden="true">{'ABCDEFGHIJ'[i]}</kbd>}
        </button>
      })}
    </div>
    {!done && <div data-block-choice-foot="">
      <small>{multi ? 'Pick any, then Enter' : 'Pick one, then Enter'}</small>
      <Button type="button" size="sm" variant="solid" theme="primary" disabled={!ready} onClick={() => submit()}>
        {multi && !sel.length ? (b.emptyLabel || 'None of these') : (b.submit?.label || 'Continue')}
      </Button>
    </div>}
  </div>
}

function WhyBlock({ b }) {
  const [open, setOpen] = useState(!!b.open)
  const conf = b.confidence
  return <div data-block="why" data-ai-surface="" data-open={open || undefined}>
    <button type="button" data-block-why-head="" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span data-ai-surface-icon="" aria-hidden="true"><Icon name="spark" size="sm" variant="bulk" /></span>
      <span data-ai-surface-title="">{b.title || 'Why this'}</span>
      {conf && <span data-block-tag={conf === 'low' ? 'warning' : conf === 'medium' ? 'info' : 'success'}>{conf[0].toUpperCase() + conf.slice(1)} confidence</span>}
      <span data-block-chevron="" aria-hidden="true"><Icon name="chev" size="sm" /></span>
    </button>
    {open && <div data-block-why-body="">
      <ul>{b.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
      {b.next && <p data-block-next=""><b>Suggested:</b> {b.next}</p>}
    </div>}
  </div>
}

/* Reply actions for a plain agent line outside a chat message (onboarding answers): Copy, Good, Bad, like ReplyBar. */
function MiniBar({ text, when }) {
  const [fb, setFb] = useState(null)
  return <div className="reply-bar" role="toolbar" aria-label="Reply actions">
    <button type="button" className="reply-bar-button" aria-label="Copy" onClick={() => { try { navigator.clipboard?.writeText(text) } catch {} }}><Icon name="copy" size="sm" /></button>
    <button type="button" className={'reply-bar-button' + (fb === 'up' ? ' on' : '')} aria-label="Good reply" aria-pressed={fb === 'up'} onClick={() => setFb(v => v === 'up' ? null : 'up')}><Icon name="thumbUp" size="sm" variant={fb === 'up' ? 'bulk' : 'linear'} /></button>
    <button type="button" className={'reply-bar-button' + (fb === 'down' ? ' on' : '')} aria-label="Bad reply" aria-pressed={fb === 'down'} onClick={() => setFb(v => v === 'down' ? null : 'down')}><Icon name="thumbDown" size="sm" variant={fb === 'down' ? 'bulk' : 'linear'} /></button>
    {when && <span className="reply-bar-when" title={new Date(when).toLocaleString('en-GB')}>{fmtAgo(when)}</span>}
  </div>
}
// **x** in agent text renders bold (the only inline markup agent text supports).
const bold = text => typeof text !== 'string' || !text.includes('**') ? text : text.split(/\*\*(.+?)\*\*/g).map((part, i) => i % 2 ? <b key={i}>{part}</b> : part)
/* Live work list (onboarding's first look): each row spins, then checks off with what it found, on its own clock from startedAt. */
function LiveBlock({ b }) {
  const [now, setNow] = useState(Date.now())
  const total = b.items.reduce((n, x) => n + x.ms, 0)
  useEffect(() => {
    if (Date.now() - b.startedAt > total) return
    const t = window.setInterval(() => setNow(Date.now()), 150)
    return () => window.clearInterval(t)
  }, [b.startedAt, total])
  let at = 0
  // Round 14 (client): once every step is done, a folding list folds into the same "N steps ›" line as a normal thread's work log.
  if (b.fold && now - b.startedAt >= total) return <WorkLogBlock state="done" label={b.label || `${b.items.length} steps`}
    steps={b.items.map(x => ({ label: x.text, meta: x.done, state: 'done', icon: 'check' }))} defaultOpen={false} />
  return <ol data-block="live" aria-live="polite">{b.items.map(x => {
    const start = at; at += x.ms
    const gone = now - b.startedAt
    const state = gone >= at ? 'done' : gone >= start ? 'running' : 'waiting'
    return <li key={x.text} data-state={state}>
      <span data-live-mark="" aria-hidden="true">{state === 'done' ? <Icon name="check" size="xs" /> : state === 'running' ? <i data-live-spin="" /> : null}</span>
      <span>{x.text}</span>{state === 'done' && <b>{x.done}</b>}
    </li>
  })}</ol>
}
/* Found (onboarding's first look): a highlight with the headline numbers and the next thing, instead of a sentence. */
function FoundBlock({ b }) {
  return <section data-block="found" aria-label={b.title} data-bare={b.bare ? '' : undefined}>
    {b.title && !b.bare && <p data-found-title=""><Icon name="spark" size="xs" variant="bulk" />{b.title}</p>}
    <ul>{b.items.map(x => <li key={x.label} data-tone={x.tone}><b>{x.value}</b><span>{x.label}</span></li>)}</ul>
    {b.next && <p data-found-next=""><Icon name={b.next.icon} size="sm" variant="bulk" /><span>{b.next.text}</span></p>}
  </section>
}
const BLOCKS = {
  about: AboutBlock,
  found: FoundBlock,
  phone: PhoneBlock,
  live: LiveBlock,
  // The end of a Raya turn that is not a chat message (onboarding steps): the same Copy, Good, Bad and time as ReplyBar.
  replyBar: ({ b }) => <MiniBar text={b.text} when={b.when} />,
  text: ({ b }) => b.bar ? <div data-block-text-wrap=""><p data-block="text" data-tone={b.tone}>{bold(b.text)}</p><MiniBar text={b.text} when={b.when} /></div>
    : <p data-block="text" data-tone={b.tone}>{bold(b.text)}</p>,
  /* highlights { type:'highlights', title?, items:[{ icon, title, text, action? }], note? }: what you get, as 2 to 6 tiles (an opening,
     a welcome, a table of contents). Tiles with an action are buttons. The note is the quiet safety line under them. */
  highlights: ({ b, send }) => <div data-block="highlights" data-compact={b.compact ? '' : undefined}>
    {b.title && <p data-highlights-title="">{bold(b.title)}</p>}
    {b.items.length > 0 && <ul data-highlights-count={Math.min(b.items.length, 4)}>{b.items.map(it => {
      const body = <><span data-highlights-icon="" aria-hidden="true"><Icon name={it.icon} size="sm" variant="bulk" /></span>
        <b>{it.title}</b>{it.text && <small>{it.text}</small>}</>
      return <li key={it.title}>{it.action ? <button type="button" onClick={() => send?.(it.action)}>{body}</button> : <div>{body}</div>}</li>
    })}</ul>}
    {/* Trust marker (client, fifth session): a shield in a quiet success pill, not a bare lock line. */}
    {b.note && <p data-highlights-note=""><span data-trust-mark="" aria-hidden="true"><Icon name="shield" size="xs" variant="bulk" /></span>{b.note}</p>}
  </div>,
  banner: ({ b }) => <div data-block="banner" data-tone={tone(b.tone)} role={b.tone === 'error' ? 'alert' : 'status'}>
    <Icon name={b.tone === 'error' || b.tone === 'warning' ? 'warn' : b.tone === 'success' ? 'check' : 'info'} size="sm" variant="bulk" />
    <p>{b.title && <b>{b.title} </b>}{b.text}</p>
  </div>,
  fields: ({ b }) => <div data-block="fields">
    <dl>{b.items.map(f => <div key={f.label}><dt>{f.label}</dt><dd data-mono={f.mono || undefined}>{f.value}
      {f.flag && <span data-block-tag={tone(f.flag.tone)}>{f.flag.label}</span>}</dd></div>)}</dl>
    {b.copy && <CopyButton text={b.items.map(f => `${f.label}: ${f.value}`).join('\n')} />}
  </div>,
  message: ({ b }) => <div data-block="message">
    <dl>
      {b.to && <div><dt>To</dt><dd>{b.to}{b.flag && <span data-block-tag={tone(b.flag.tone)}>{b.flag.label}</span>}</dd></div>}
      {b.from && <div><dt>From</dt><dd>{b.from}{b.via && <span data-block-muted=""> via {b.via}</span>}</dd></div>}
      {b.subject && <div><dt>Subject</dt><dd>{b.subject}</dd></div>}
    </dl>
    {b.body && <p data-block-body="">{b.body}</p>}
    {b.copy !== false && <CopyButton label="Copy email" text={[b.subject && `Subject: ${b.subject}`, b.body].filter(Boolean).join('\n\n')} />}
  </div>,
  choice: ChoiceBlock,
  rows: ({ b, send }) => <ul data-block="rows">{b.items.map((r, i) => <li key={r.id || i} data-tone={r.tone} data-disabled={r.disabled ? '' : undefined} aria-disabled={r.disabled || undefined}>
    {r.logo ? <span data-block-row-logo=""><Logo name={r.logo} size={20} /></span> : r.icon && <span data-block-row-tile=""><Icon name={r.icon} size="sm" variant="bulk" /></span>}
    <span data-block-row-text=""><span>{r.title}</span>{r.meta && <small>{r.meta}</small>}</span>
    {r.tag && <span data-block-tag={tone(r.tag.tone)}>{r.tag.label}</span>}
    {r.action && <ActionButton a={{ kind: 'tonal', ...r.action }} send={send} size="sm" />}
  </li>)}</ul>,
  change: ({ b }) => <ul data-block="change">{b.items.map((c, i) => <li key={i}>
    <span data-block-change-label="">{c.label}</span>
    <span data-block-change-values="">{c.from && <s>{c.from}</s>}{c.from && <Icon name="arrowR" size="xs" />}<b>{c.to}</b></span>
  </li>)}</ul>,
  why: WhyBlock,
  steps: ({ b }) => b.fold && b.items.every(s => s.state === 'done')
    ? <WorkLogBlock state="done" label={`Worked through ${b.items.length} steps`} steps={b.items.map(s => ({ label: s.text, state: 'done', icon: 'check' }))} defaultOpen={false} />
    : <ol data-block="steps">{b.items.map((s, i) => <li key={i} data-state={s.state}>
    <span data-block-step-mark="" aria-hidden="true">{s.state === 'done' && <Icon name="check" size="xs" />}{s.state === 'failed' && <Icon name="x" size="xs" />}</span>
    <span>{s.text}</span>
  </li>)}</ol>,
  actions: ({ b, send }) => <div data-block="actions">{[...b.items].sort(byOrder).map((a, i) => <ActionButton key={i} a={a} send={send} size="sm" />)}</div>,
  /* Progress: one or more meters (answering 31 of 48, weekly cap 38 of 50), each with optional counts under it. */
  progress: ({ b }) => <div data-block="progress">{b.items.map((m, i) => {
    const pct = m.of ? Math.min(100, Math.round((m.value / m.of) * 100)) : 0
    return <div key={m.label || i} data-block-meter="" data-tone={tone(m.tone)}>
      <div data-block-meter-head=""><span>{m.label}</span><b>{m.value}<small> of {m.of}</small></b></div>
      <div data-block-meter-track="" role="progressbar" aria-label={m.label} aria-valuemin={0} aria-valuemax={m.of} aria-valuenow={m.value}>
        <span style={{ inlineSize: pct + '%' }} /></div>
      {m.note && <small data-block-meter-note="">{m.note}</small>}
    </div>
  })}</div>,
  /* Range: a forecast as low, likely and high, never one number. */
  range: ({ b }) => {
    const span = (b.max - b.min) || 1
    const at = v => ((v - b.min) / span) * 100 + '%'
    return <div data-block="range">
      <div data-block-range-head=""><span>{b.label}</span>{b.delta && <span data-block-tag={tone(b.delta.tone)}>{b.delta.label}</span>}</div>
      <div data-block-range-track="" aria-hidden="true">
        <span data-block-range-band="" style={{ insetInlineStart: at(b.low.value), inlineSize: `calc(${at(b.high.value)} - ${at(b.low.value)})` }} />
        <span data-block-range-mark="" style={{ insetInlineStart: at(b.likely.value) }} />
        {b.target && <span data-block-range-target="" style={{ insetInlineStart: at(b.target.value) }} />}
      </div>
      <dl data-block-range-legend="">
        {[['Low', b.low], ['Likely', b.likely], ['High', b.high], b.target && ['Target', b.target]].filter(Boolean).map(([k, v]) =>
          <div key={k} data-key={k.toLowerCase()}><dt>{k}</dt><dd>{v.label}</dd></div>)}
      </dl>
    </div>
  },
  /* Quote: the evidence itself, with who said it and where. */
  quote: ({ b }) => <figure data-block="quote">
    <blockquote>{b.text}</blockquote>
    <figcaption>{b.author}{b.where && <span data-block-muted="">{b.where}</span>}{b.n && <span data-block-source-n="">{b.n}</span>}</figcaption>
  </figure>,
  /* Sources: numbered chips the text cites as [1], [2]. */
  sources: ({ b, send }) => <div data-block="sources">
    <small>{b.label || 'Sources'}</small>
    <ul>{b.items.map((src, i) => <li key={i}><button type="button" onClick={() => send(src.action || { name: 'source', context: { n: i + 1 } })}>
      <span data-block-source-n="">{i + 1}</span>{src.icon && <Icon name={src.icon} size="xs" />}<span>{src.label}</span>{src.meta && <small>{src.meta}</small>}
    </button></li>)}</ul>
  </div>,
  /* Compare: two or more records side by side (duplicates, theirs and mine). Rows that differ are marked; the kept value is bold. */
  compare: ({ b }) => <div data-block="compare">
    <table>
      <thead><tr><th scope="col"><span className="sr-only">Field</span></th>{b.columns.map((c, i) => <th key={i} scope="col">{c.label}
        {c.tag && <span data-block-tag={tone(c.tag.tone)}>{c.tag.label}</span>}</th>)}</tr></thead>
      <tbody>{b.rows.map((r, i) => {
        const differs = new Set(r.values).size > 1
        return <tr key={i} data-differs={differs || undefined}><th scope="row">{r.label}</th>
          {r.values.map((v, j) => <td key={j} data-kept={r.keep === j || undefined}>{v || <span data-block-muted="">Empty</span>}</td>)}</tr>
      })}</tbody>
    </table>
    {b.reason && <p data-block-compare-reason=""><Icon name="info" size="xs" />{b.reason}</p>}
  </div>,
  /* Rule: a standing rule proposed from chat. It only saves once confirmed in the app. */
  stats: ({ b }) => <div data-block="stats">
    <ul>{b.items.map((m, i) => <li key={i}><b>{m.value}</b><span>{m.label}</span>{m.note && <small>{m.note}</small>}</li>)}</ul>
    {b.source && <p data-block-stats-source="">{b.source}</p>}
  </div>,
  trend: TrendBlock,
  bars: BarsBlock,
  funnel: FunnelBlock,
  donut: DonutBlock,
  table: TableBlock,
  connect: ConnectBlock,
  import: ImportBlock,
  upload: UploadBlock,
  teammate: TeammateBlock,
  rule: ({ b }) => <div data-block="rule">
    <span data-block-rule-when="">When</span><p>{b.when}</p>
    <span data-block-rule-when="">Then</span><p>{b.then}</p>
    {b.scope && <><span data-block-rule-when="">Scope</span><p>{b.scope}</p></>}
  </div>,
}

export function AgentBlock({ block, send }) {
  const Part = BLOCKS[block?.type]
  return Part ? <Part b={block} send={send} /> : null
}

/* The card: one per agent reply that needs a look or a decision. Header (lead, title, status, pager, menu), body (blocks),
   footer (meta on the left, actions on the right, the primary last). */
export function AgentCard({ card, onAction }) {
  const send = (action, more) => action?.name && onAction?.(action.name, { ...(action.context || {}), ...(more || {}) })
  const [menu, setMenu] = useState(false)
  const t = tone(card.tone)
  return <section data-raya-card={t} data-agent-card="" aria-label={card.title}>
    <header data-card-zone="header">
      {card.option == null && (card.icon || card.lead) && <span data-card-tile="" aria-hidden="true">{card.lead || <Icon name={card.icon} size="sm" variant="bulk" />}</span>}
      <div data-agent-card-heading="">
        <h3>
          {card.option != null && <span data-block-option-tag="">Option {card.option}</span>}
          <span data-agent-card-title="">{card.title}</span>
          {card.titleMeta && <span data-agent-card-title-meta="">· {card.titleMeta}</span>}
          {card.recommended && <span data-block-tag="ai"><Icon name="spark" size="xs" variant="bulk" />Recommended</span>}
          {card.status && <span data-block-tag={tone(card.status.tone)} data-running={card.status.running || undefined}>
            {card.status.running && <span data-block-pulse="" aria-hidden="true" />}{card.status.label}</span>}
        </h3>
        {card.sub && <p>{card.sub}</p>}
      </div>
      {card.pager && <div data-agent-card-pager="" role="group" aria-label="Items">
        <Button type="button" size="icon-sm" variant="ghost" theme="neutral" aria-label="Previous" disabled={card.pager.at <= 1}
          onClick={() => send(card.pager.action, { at: card.pager.at - 1 })}><Icon name="prev" size="sm" /></Button>
        <span>{card.pager.at} of {card.pager.of}</span>
        <Button type="button" size="icon-sm" variant="ghost" theme="neutral" aria-label="Next" disabled={card.pager.at >= card.pager.of}
          onClick={() => send(card.pager.action, { at: card.pager.at + 1 })}><Icon name="right" size="sm" /></Button>
      </div>}
      {card.menu?.length > 0 && <div data-agent-card-menu="">
        <Button type="button" size="icon-sm" variant="ghost" theme="neutral" aria-label="More" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <Icon name="more" size="sm" /></Button>
        {menu && <ul role="menu">{card.menu.map((m, i) => <li key={i} role="none"><button type="button" role="menuitem"
          onClick={() => { setMenu(false); send(m) }}>{m.icon && <Icon name={m.icon} size="sm" />}{m.label}</button></li>)}</ul>}
      </div>}
    </header>
    {card.blocks?.length > 0 && <div data-card-zone="body" data-agent-card-body="">
      {card.blocks.map((b, i) => <AgentBlock key={b.id || i} block={b} send={send} />)}
    </div>}
    {card.resolved ? <footer data-card-zone="footer" data-agent-card-foot="" data-resolved={tone(card.resolved.tone)}>
      {/* Decided: the card folds to one line saying what happened, with Undo while it still can be. */}
      <span data-agent-card-resolved=""><Icon name={card.resolved.icon || 'checkCircle'} size="sm" variant="bulk" />{card.resolved.text}</span>
      {card.resolved.undo && <ActionButton a={{ kind: 'neutral', icon: 'undo', label: 'Undo', ...card.resolved.undo }} send={send} size="sm" />}
    </footer> : card.footer && <footer data-card-zone="footer" data-agent-card-foot="">
      {/* Skip is a step back, not a decision: warning ink at the far left, away from Approve. The rest run quiet to loud, primary last. */}
      {(card.footer.actions || []).filter(a => a.kind === 'skip').map((a, i) => <ActionButton key={'s' + i} a={a} send={send} size="sm" />)}
      {card.footer.meta && <span data-agent-card-meta="">{card.footer.meta}</span>}
      <div data-agent-card-actions="">{(card.footer.actions || []).filter(a => a.kind !== 'skip').sort(byOrder).map((a, i) => <ActionButton key={i} a={a} send={send} size="sm" />)}</div>
    </footer>}
  </section>
}

/* Carousel: several cards of the same kind (3 drafts, 3 variants to choose from) side by side. The count sits in the open above
   them, not hidden in a header pager, so the person sees at once there are 3 and can scroll or step through them. */
function Carousel({ c, onAction }) {
  const track = useRef(null)
  const [at, setAt] = useState(0)
  const count = c.items.length
  function step(dir) {
    const el = track.current
    const slide = el?.firstElementChild
    if (!el || !slide) return
    el.scrollBy({ left: dir * (slide.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || '0')), behavior: 'smooth' })
  }
  function onScroll() {
    const el = track.current, slide = el?.firstElementChild
    if (!el || !slide) return
    setAt(Math.min(count - 1, Math.round(el.scrollLeft / (slide.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || '0')))))
  }
  const send = (action, more) => action?.name && onAction?.(action.name, { ...(action.context || {}), ...(more || {}) })
  return <section data-block="carousel" aria-label={c.title}>
    <header data-block-carousel-head="">
      <p>{c.title}<span data-block-tag="neutral">{count}</span></p>
      {c.hint && <small>{c.hint}</small>}
      <div data-block-carousel-nav="" role="group" aria-label="Browse">
        <span aria-live="polite">{at + 1} of {count}</span>
        <Button type="button" size="icon-sm" variant="tonal" theme="neutral" aria-label="Previous" disabled={at === 0} onClick={() => step(-1)}><Icon name="prev" size="sm" /></Button>
        <Button type="button" size="icon-sm" variant="tonal" theme="neutral" aria-label="Next" disabled={at >= count - 1} onClick={() => step(1)}><Icon name="right" size="sm" /></Button>
      </div>
    </header>
    <div data-block-carousel-track="" ref={track} onScroll={onScroll} tabIndex={0} aria-label={`${count} cards, scroll sideways`}>
      {c.items.map((card, i) => <div key={card.id || i} data-block-slide="" data-current={i === at || undefined}>
        <AgentCard card={c.numbered ? { ...card, option: i + 1 } : card} onAction={onAction} /></div>)}
    </div>
    {c.actions?.length > 0 && <div data-block="actions">{[...c.actions].sort(byOrder).map((a, i) => <ActionButton key={i} a={a} send={send} size="sm" />)}</div>}
  </section>
}

/* A reply: plain blocks and cards in order. This is what an agent emits for a turn. */
export function AgentReply({ items, onAction }) {
  const send = (action, more) => action?.name && onAction?.(action.name, { ...(action.context || {}), ...(more || {}) })
  return <div data-agent-reply="">{items.map((item, i) => item.type === 'card'
    ? <AgentCard key={item.id || i} card={item} onAction={onAction} />
    : item.type === 'carousel' ? <Carousel key={item.id || i} c={item} onAction={onAction} />
    : <AgentBlock key={item.id || i} block={item} send={send} />)}</div>
}

export { ChoiceBlock }
