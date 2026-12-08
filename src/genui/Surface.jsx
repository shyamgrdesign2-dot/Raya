import Icon from '../icons'
import { Choices, Menu, Meter, Rich } from '../components/ui'
import ApprovalCard from '../components/ApprovalCard'
import { AgentCard, AgentReply } from '../features/agent-blocks/agent-blocks'

/* Generative UI, the declarative kind (11 Nov 2026, Mothi: "use this for more generative agentic ui to show interactive experience
   instead of plain text", pointing at CopilotKit/generative-ui and its A2UI page).
   That repo names 3 kinds: the app's own components picked by the agent, a UI the agent describes as data and the app draws, and a
   UI the agent ships whole. This is the middle one. The agent's reply is a surface: data that names components from a catalog and
   the action each control sends back. The app draws it with its own design system, so nothing the agent says can look off-brand or
   do something the app does not offer.
     surface    { root, components: { [id]: { type, ...props, children?: [id] } } }
     action     { name, context }: what a control sends. onAction(name, { ...context, plus what the person chose }).
   The catalog below is every type an agent may use. Each maps onto 1 design system part. An unknown type draws nothing.
   Honest scope: the shape follows A2UI's idea (a surface, components by id, a root, named actions). It is not checked against the
   A2UI spec, and CopilotKit is not installed: its renderer needs a runtime and a model, and this prototype has neither. The agent
   here is rule-based (src/blueprint/surfaces.js). A model can emit the same surfaces with no change to this file. */
const Change = ({ c, send }) => c.options
  ? <Menu align="left" width={260} items={c.options.map(o => ({ label: o.label, sub: o.sub, check: o.value === c.value, onClick: () => send(c.action, { value: o.value }) }))}
      trigger={({ open, toggle }) => <button className="link-button" aria-haspopup="menu" aria-expanded={open} aria-label={c.label} onClick={toggle}>Change</button>} />
  : <button className="link-button" aria-label={c.label} onClick={() => send(c.action)}>Change</button>

const CATALOG = {
  /* Agent blocks (Dec 2026): a Card is the 1 reply card (header, typed blocks, footer actions); Blocks is a run of plain blocks.
     Their own actions come back through the same send, so an agent writes {name, context} once for any control. */
  Card: ({ c, send }) => <AgentCard card={c} onAction={(name, context) => send({ name, context })} />,
  Blocks: ({ c, send }) => <AgentReply items={c.items} onAction={(name, context) => send({ name, context })} />,
  Column: ({ c, draw }) => <div className="stack16">{(c.children || []).map(draw)}</div>,
  Text: ({ c }) => c.tone === 'muted' ? <div className="muted"><Rich text={c.text} /></div> : <Rich text={c.text} />,
  // The agent's own plan: steps that are done, the 1 it is on, and the ones ahead. live: it is working now.
  Steps: ({ c }) => <div className="work" role="status">
    <p className="work-heading">{c.live && <span className="pulse" />}{c.heading}</p>
    <ol className="work-steps">{c.steps.map((s, i) => <li key={i} className={(s.sub ? 'sub ' : '') + s.state}><Icon name={s.state === 'done' ? 'check' : s.state === 'on' ? 'sync' : 'more'} />{s.text}</li>)}</ol>
    {c.max > 0 && <Meter value={c.value} max={c.max} size="small" label={c.heading} />}
  </div>,
  /* Your business as the agent understands it. 1 row per thing it needs to know: the answer as chips, where it came from, what it
     adds, and a way to change it. A row it does not know says so. The bar shows how much is known. */
  Profile: ({ c, send }) => <div className="stack8">
    <div className="row gap8"><b className="grow">{c.title}</b><span className="small muted">{c.known} of {c.total} known</span></div>
    <Meter value={c.known} max={c.total} size="small" label={`${c.known} of ${c.total} known`} />
    <dl className="key-value key-value-box">{c.rows.map(r => [<dt key={r.id + 't'}>{r.label}</dt>,
      <dd key={r.id}>{r.values.length ? <span className="row gap6 wrap">{r.values.map(v => <span key={v.text} className="status">{v.text}</span>)}{r.change && <Change c={r.change} send={send} />}</span> : <span className="muted">{r.none}{r.known && r.change && <> <Change c={r.change} send={send} /></>}</span>}
        {r.source && <small className="muted block">{r.source}</small>}
        {r.values.filter(v => v.adds).map(v => <small key={v.text} className="muted block">{v.adds}</small>)}</dd>])}</dl>
  </div>,
  // Files the person dropped in: read as a sheet, read as text, or kept by name because this build cannot read that kind.
  Files: ({ c }) => <ul className="checks" aria-label="Files">{c.items.map(f => <li key={f.id}><Icon name={f.how === 'sheet' ? 'sheet' : f.how === 'text' ? 'file' : 'warn'} />
    <span className="grow min-width-0"><b>{f.name}</b> <span className="muted">{f.size}</span><small className="muted block">{f.note}</small></span></li>)}</ul>,
  // What the agent took from the person's words. Each fact says where it came from and what it leads to, and can be changed in place.
  Facts: ({ c, send }) => <ul className="checks">{c.items.map(f => <li key={f.id}><Icon name="right" /><span className="grow min-width-0">{f.lead} <b>{f.value}</b>{f.from && <>, from "{f.from}"{f.where}</>}. <span className="muted">{f.adds}</span> {f.change && <Change c={f.change} send={send} />}</span></li>)}</ul>,
  // 1 question. Options carry what picking them does. multi: any number, answered together.
  Choice: ({ c, send }) => <Choices autoFocus question={c.question} note={c.note} label={c.question} multi={c.multi} options={c.options} initial={c.initial} submitLabel={c.submitLabel || 'Continue'} emptyLabel={c.emptyLabel}
    onSubmit={v => send(c.action, { values: [v].flat() })} />,
  /* A list the person edits by ticking: what to include. A row to tick is the design system's option row, the same as a question's
     (40px tall, so it is easy to hit on a phone). A row that is only information (made already, already in Raya, needs an admin)
     is a plain line, with an optional link. */
  Checklist: ({ c, send }) => { const picks = c.items.filter(it => it.pick), rest = c.items.filter(it => !it.pick)
    return <>
      {picks.length > 0 && <div className="choices-list" role="group" aria-label={c.label}>{picks.map(it => <button key={it.id} type="button" role="checkbox" aria-checked={it.on} aria-label={`Include ${it.title}`} className={'choice' + (it.on ? ' on' : '')} onClick={() => send(c.action, { id: it.id, on: !it.on })}>
        <span className="choice-key" aria-hidden="true"><Icon name={it.icon} /></span><span className="grow min-width-0"><b>{it.title}</b>{it.text}{it.chips?.length > 0 && <span className="row gap6 wrap">{it.chips.map((x, i) => <span key={i} className="status">{x}</span>)}</span>}</span>{it.on && <Icon name="check" />}</button>)}</div>}
      {rest.length > 0 && <ul className="checks" aria-label={picks.length ? 'Also' : c.label}>{rest.map(it => <li key={it.id}><Icon name={it.icon} />
        <span className="grow min-width-0">{it.open ? <button className="link-button" onClick={() => send(it.open)}><b>{it.title}</b></button> : <b>{it.title}</b>}{it.text}
          {it.chips?.length > 0 && <span className="row gap6 wrap">{it.chips.map((x, i) => <span key={i} className="status">{x}</span>)}</span>}
          {it.link && <> <button className="link-button" onClick={() => send(it.link)}>Open</button></>}
          {it.status === 'added' ? <> <span className="read-chip read-match"><span className="read-dot" aria-hidden="true" />Added</span></> : it.status && <span className="muted"> {it.status}</span>}</span></li>)}</ul>}
    </> },
  // The 1 consent card: nothing happens before its button.
  Approval: ({ c, send }) => <ApprovalCard lead={<Icon name="spark" />} title={c.title} sub={c.sub} meta={c.decided ? undefined : 'Waits for you'} warn={c.warn} decided={!!c.decided} badge={c.decided} tone={c.tone || 'done'}
    approveLabel={c.approve?.label} approveIcon="check" disabled={c.approve?.off} disabledWhy={c.approve?.why} onApprove={() => send(c.approve.action)} laterLabel={c.later?.label} onLater={c.later ? () => send(c.later.action) : undefined}
    onUndo={c.undo ? () => send(c.undo) : undefined} />,
}

export function Surface({ spec, onAction }) {
  if (!spec) return null
  const send = (action, more) => action && onAction(action.name, { ...(action.context || {}), ...(more || {}) })
  const draw = id => { const c = spec.components[id], Part = c && CATALOG[c.type]; return Part ? <Part key={id} c={c} draw={draw} send={send} /> : null }
  return draw(spec.root)
}
