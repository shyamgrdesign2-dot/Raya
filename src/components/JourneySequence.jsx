/* Sequencing inside a journey (Proposed, 19 Oct 2026). JourneySequence: the journey's sequence on its page, steps edited in place
   (the same Sequence record the Sequences page shows), how many open runs sit on each step, and a picker to link another one.
   RunPeople: on a run page, each person's steps in the sequence (cadence.js timeline). NewJourney: make a journey from a template,
   with a new sequence or an existing one. Sending stays simulated and manual steps wait in Review, as everywhere else. */
import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Modal, Select, Toggle } from './ui'
import { StepTimeline } from './Cadence'
import { REPLY_KINDS } from '../cadence'
import { LIMITS, TEMPLATES, contactsAt, hasRhythm, stepCounts } from '../journey'
import { peopleByIds, planEnroll } from '../outbound'
import { accountName, displayName, newId, personById, signalsFor } from '../model'
import { TEAMMATE, nameOf } from '../teammates'
import { contactRows, matchSegment, segmentsOf } from '../segments'
import { BlockedNote, TurnOnConfirm, startBlocker } from './TurnOn'

const CH = { Email: 'mail', Call: 'call', LinkedIn: 'linkedin' }
const plural = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`

export function JourneySequence({ j }) {
  const { state, dispatch, notify } = useStore()
  const seqs = state.sequences || [], q = seqs.find(x => x.id === j.sequenceId)
  const counts = stepCounts(state, j)
  if (!hasRhythm(j)) return (
    <section className="card"><h4 className="sub">Messages</h4>
      <p className="small muted">Renewal emails come from its stages. The value recap waits in Review. Pricing is always a person.</p></section>
  )
  const link = id => { dispatch({ type: 'journeySet', id: j.id, patch: { sequenceId: id } }); notify(`${j.name} now reaches out with ${seqs.find(x => x.id === id)?.name}.`) }
  const make = () => {
    const id = newId('seq')
    dispatch({ type: 'seqCreate', seq: { id, name: `${j.name} outreach`, ownerId: state.user.Id, agentKind: 'outbound', active: true, steps: [{ channel: 'Email', day: 1, mode: 'manual', subject: 'Quick idea for your team' }] } })
    dispatch({ type: 'journeySet', id: j.id, patch: { sequenceId: id } }); notify('New sequence linked. Add its steps below.')
  }
  if (!q) return (
    <section className="card"><h4 className="sub">Rhythm</h4>
      <p className="small muted">Reach needs a rhythm. Every run's people follow it.</p>
      <div className="row gap8 wrap mt8"><button className="btn primary sm" onClick={make}><Icon name="plus" />New rhythm</button>
        {seqs.length > 0 && <Select className="pill-select" aria-label="Use a sequence" value="" onChange={e => e.target.value && link(e.target.value)}><option value="">Use an existing one</option>{seqs.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>}</div>
    </section>
  )
  const steps = q.steps || []
  const save = next => dispatch({ type: 'seqUpdate', id: q.id, patch: { steps: next } })
  const set = (i, patch) => save(steps.map((s, k) => k === i ? { ...s, ...patch } : s))
  const add = () => { const last = steps[steps.length - 1]; save([...steps, { id: newId('stp'), channel: 'Email', day: (last?.day || 0) + 3, mode: 'auto', subject: 'Following up' }]) }
  const remove = i => { if (steps.length > 1) save(steps.filter((_, k) => k !== i)) }
  return (
    <section className="card jsq" aria-label="Sequence">
      <div className="row gap8 wrap"><h4 className="sub grow flush">Steps <span className="muted">· Reach stage</span></h4>
</div>
      <p className="small muted mt4">{j.template === 'outreach' ? "Each company's people follow these steps. A reply hands the company to you." : "Each company's people follow these steps. A reply moves the company to Engage."}</p>
      <ol className="journey-sequence-steps">
        <li className="journey-sequence-header-cell" aria-hidden="true"><span /><span>Channel</span><span>Day</span><span>Subject</span><span>Sends</span><span /><span /></li>
        {steps.map((s, i) => <li key={s.id || i}>
        <span className="journey-sequence-number">{i + 1}</span>
        <Select className="pill-select" aria-label={`Channel for step ${i + 1}`} value={s.channel} onChange={e => set(i, { channel: e.target.value })}><option>Email</option><option>LinkedIn</option><option>Call</option></Select>
        <label className="journey-sequence-day small"><input className="input" type="number" min="1" value={s.day} aria-label={`Day for step ${i + 1}`} onChange={e => set(i, { day: Math.max(1, Number(e.target.value) || 1) })} /></label>
        <input className="input journey-sequence-subject" value={s.subject || ''} aria-label={`Subject for step ${i + 1}`} onChange={e => set(i, { subject: e.target.value })} />
        {s.channel === 'Email' ? <span className="row gap6 small journey-sequence-auto"><Toggle on={s.mode === 'auto'} label={`Send step ${i + 1} on its own`} onChange={() => set(i, { mode: s.mode === 'auto' ? 'manual' : 'auto' })} />{s.mode === 'auto' ? 'On its own' : 'After approval'}</span>
          : <span className="small muted journey-sequence-auto">Task</span>}
        <span className="small journey-sequence-count" title="Open runs on this step">{counts[s.id] ? plural(counts[s.id], 'person') : ''}</span>
        <button className="icon-button sm" aria-label={`Remove step ${i + 1}`} disabled={steps.length < 2} onClick={() => remove(i)}><Icon name="trash" /></button>
      </li>)}</ol>
      <button className="btn sm mt8" onClick={add}><Icon name="plus" />Add step</button>
    </section>
  )
}

export function RunPeople({ r }) {
  const { state, dispatch, go, notify } = useStore()
  const ens = (state.enrollments || []).filter(e => (r.enrollmentIds || []).includes(e.id))
  if (!ens.length) return r.stageId === 'reach' && r.whoIds?.length ? (
    <section className="card"><h4 className="sub">Rhythm</h4><p className="small muted">Step 1 waits in Review. Steps show here once it is sent.</p></section>
  ) : null
  return (
    <section className="card" aria-label="Rhythm progress"><h4 className="sub">Rhythm <span className="muted">{plural(ens.length, 'person')}</span></h4>
      {ens.map(e => { const k = e.reply && (REPLY_KINDS[e.reply.kind] || REPLY_KINDS.other)
        return <div key={e.id} className="journey-sequence-person">
          <div className="row gap8 wrap"><b className="grow min-width-0 truncate">{displayName(personById(e.whoId)) || 'Someone'}</b>{k && <span className={'status cadence-' + k.tone}>{k.label}</span>}</div>
          {e.due && e.status === 'active' && (() => { const st = (state.sequences || []).find(q => q.id === e.sequenceId)?.steps.find(x => x.id === e.due.stepId)
            return <div className="journey-sequence-due row gap8 wrap mt8"><Icon name={CH[st?.channel] || 'mail'} /><span className="grow min-width-0 small"><b>Due now:</b> {st?.channel === 'LinkedIn' ? 'LinkedIn task' : st?.channel === 'Call' ? 'Call' : 'Email waits in Review'}. {st?.subject}</span>
              {e.due.kind === 'task' ? <><button className="btn sm" onClick={() => { dispatch({ type: 'cadenceTask', id: e.id, skip: true }); notify('Skipped. Next step scheduled.') }}>Skip</button>
                <button className="btn primary sm" onClick={() => { dispatch({ type: 'cadenceTask', id: e.id }); notify('Done. Next step scheduled.') }}><Icon name="check" />Done</button></>
                : <button className="btn sm" onClick={() => go('/review')}>Open Review</button>}</div> })()}
          {e.log ? <StepTimeline e={e} /> : <p className="small muted">Enrolled before steps were tracked.</p>}
        </div> })}
    </section>
  )
}

/* New journey (agentic, 19 Oct 2026, docs/adr-agentic-journeys.md). 2 questions, in words: what should it achieve, and who.
   No templates to read and no rhythm to pick: Raya infers the kind from the goal (or a quick-start chip), and the teammate who runs
   it plans each account. Who is a Contacts segment (segments.js) or "add accounts later". With a segment, Create goes through the
   guarded confirm (TurnOn.jsx) and starts 1 run per account with only that segment's people. segmentId: preselected (Contacts page). */
const KINDS = [
  { id: 'newlogo', label: 'Win new customers', goal: 'Book demos and win new customers' },
  { id: 'outreach', label: 'Get replies', goal: 'Get a reply from the right person at each company' },
  { id: 'renewal', label: 'Renew customers', goal: 'Renew every customer before the contract ends' },
]
const kindOf = g => /renew|churn|retain|contract end/i.test(g) ? 'renewal' : /\b(reply|replies|intro|introduce|reach out|warm up)\b/i.test(g) && !/\b(demo|meeting|win|close)\b/i.test(g) ? 'outreach' : 'newlogo'
export function NewJourney({ onClose, segmentId = '' }) {
  const { state, dispatch, go, notify } = useStore()
  const [goal, setGoal] = useState(''), [seg, setSeg] = useState(segmentId), [confirm, setConfirm] = useState(false)
  const template = kindOf(goal), t = TEMPLATES[template]
  const mate = TEAMMATE[t.stages[0].teammateId], who = mate ? nameOf(state, mate) : 'Raya'
  const segs = segmentsOf(state), rows = contactRows(state), chosen = segs.find(x => x.id === seg)
  const matched = chosen ? matchSegment(chosen.query, rows).filter(p => p.accountId) : []
  // People by account, only the segment's own people. Who could start today: planEnroll (verified, free, not already in a journey).
  const byAcct = {}
  for (const p of matched) (byAcct[p.accountId] ||= []).push(p.whoId)
  const accountIds = Object.keys(byAcct)
  const ready = hasRhythm({ template }) ? planEnroll(state, peopleByIds(state, matched.map(p => p.whoId))).add.map(x => ({ name: x.name, accountId: matched.find(p => p.whoId === x.whoId)?.accountId })) : []
  const name = goal.trim() ? (goal.trim().length > 40 ? goal.trim().slice(0, 40).replace(/\s+\S*$/, '') : goal.trim()).replace(/^./, c => c.toUpperCase()) : ''
  const blocked = !goal.trim() ? 'Say what the journey should achieve.' : null
  const create = start => {
    const id = newId('jny')
    dispatch({ type: 'journeyCreate', id, journey: { name, template, goal: goal.trim() }, sequence: 'new' })
    if (start && accountIds.length) dispatch({ type: 'journeyStart', journeyId: id, accountIds, people: byAcct, from: `Segment: ${chosen.name}` })
    notify(start && accountIds.length ? `${name} started for ${accountIds.length === 1 ? '1 company' : accountIds.length + ' accounts'}. The first emails wait in Review.` : `${name} created. Add companies when you are ready.`)
    onClose(); go('/journeys/' + id)
  }
  if (confirm) return <TurnOnConfirm name={name} mate={{ name: who }} autoOn outreach={hasRhythm({ template })} people={ready} accountIds={accountIds} onCancel={() => setConfirm(false)} onConfirm={() => create(true)} />
  return (
    <Modal title="New journey" onClose={onClose} size="medium"
      foot={<><BlockedNote id="nj-why" text={blocked} /><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button>
        {chosen && accountIds.length > 0
          ? <button className="btn primary" disabled={!!blocked} aria-describedby={blocked ? 'nj-why' : undefined} onClick={() => setConfirm(true)}>Review and start</button>
          : <button className="btn primary" disabled={!!blocked} aria-describedby={blocked ? 'nj-why' : undefined} onClick={() => create(false)}>Create journey</button>}</>}>
      <div className="stack16">
        <label className="stack8"><b className="small">What should it achieve?</b>
          <textarea className="input" rows={2} autoFocus value={goal} placeholder="For example: book demos with new CROs at Series B companies" aria-label="Journey goal" onChange={e => setGoal(e.target.value)} /></label>
        <div className="row gap6 wrap" aria-label="Quick start">{KINDS.map(k => <button key={k.id} type="button" className={'chip' + (goal.trim() && template === k.id ? ' confidence' : '')} onClick={() => setGoal(k.goal)}>{k.label}</button>)}</div>
        <label className="stack8"><b className="small">Who</b>
          <Select aria-label="Who" value={seg} onChange={e => setSeg(e.target.value)}>
            <option value="">I will add companies later</option>
            {segs.map(x => <option key={x.id} value={x.id}>{`${x.name} (${matchSegment(x.query, rows).length})`}</option>)}
          </Select>
          <small className="muted">{chosen ? `${matched.length === 1 ? '1 contact' : matched.length + ' contacts'} at ${accountIds.length === 1 ? '1 company' : accountIds.length + ' accounts'}. Make a new segment in People.` : 'Segments come from People. You can also add companies on the journey page.'}</small></label>
        {goal.trim() && <p className="small next-journey-who"><b>{who}</b> runs this. {who} plans each company's next move and tells you why. Emails wait in Review until you let {who} send without you.</p>}
      </div>
    </Modal>
  )
}

/* The proposal Raya makes when you describe a journey in chat (journey.js proposeJourney). A plain brief (19 Oct 2026), agentic the
   same day (docs/adr-agentic-journeys.md): a goal and guardrails, not a flow. 4 numbered lines a rep can read in 10 seconds:
   Goal, Who, First moves (the teammate's opening move per account and why, Proposed: written from seed signals, no model runs),
   Guardrails (the fixed fence, journey.js LIMITS). No stages, days or rules to set. Accounts can be dropped here.
   Review and start opens the guarded confirm (TurnOn.jsx). Create without starting: creates it and opens it. m.done remembers. */
export function JourneyProposal({ chat, m }) {
  const { state, dispatch, go, notify } = useStore()
  const p = m.proposal, [keep, setKeep] = useState(p.accountIds), [confirm, setConfirm] = useState(false)
  // Who could start today at each account (outbound.js planEnroll): verified contacts not already in another journey.
  const plans = Object.fromEntries(p.accountIds.map(id => [id, planEnroll(state, peopleByIds(state, contactsAt(id).map(x => x.Id)))]))
  const rhythm = hasRhythm({ template: p.template }), t = TEMPLATES[p.template]
  const mate = TEAMMATE[t.stages[0].teammateId], who = mate ? nameOf(state, mate) : 'Raya'
  const people = keep.flatMap(id => plans[id].add.map(x => ({ name: x.name, accountId: id })))
  const blocked = startBlocker({ accounts: keep.length, ready: rhythm ? people.length : null, rhythm })
  const done = m.done && (state.journeys || []).find(j => j.id === m.done)
  // The opening move per account, in 1 line: who to write to and the reason to talk now (the account's newest signal).
  const firstMove = id => {
    if (!rhythm) return 'Read usage and open escalations first, then plan the renewal.'
    const to = plans[id].add[0]?.name, sig = signalsFor(id)[0]
    if (!to) return 'Find the right person first: nobody here has a free, verified email.'
    return `Write to ${to}${sig ? `, opening on: ${sig.text.replace(/\.$/, '')}` : ', with a reason to talk now from their profile'}.`
  }
  const create = start => {
    const id = newId('jny')
    dispatch({ type: 'journeyCreate', id, journey: { name: p.name, template: p.template, goal: p.goal }, sequence: 'new' })
    if (start && keep.length) dispatch({ type: 'journeyStart', journeyId: id, accountIds: keep, from: 'Described in chat' })
    dispatch({ type: 'chatMessageUpdate', chatId: chat.id, id: m.id, patch: { done: id, started: !!(start && keep.length) } })
    notify(start && keep.length ? `${p.name} started for ${`${keep.length} ${keep.length === 1 ? 'company' : 'companies'}`}. The first emails wait in Review.` : `${p.name} created. Nothing has started.`)
    setConfirm(false)
    if (!start) go('/journeys/' + id)
  }
  if (done) return (
    <div className="journey-sequence-property card row gap8 wrap"><Icon name="checkCircle" className="ok" /><span className="grow min-width-0 small">{m.started ? `${done.name} is running.` : `${done.name} is created, not started.`}</span>
      <button className="btn sm" onClick={() => go('/journeys/' + done.id)}>Open journey</button></div>
  )
  return (
    <div className="journey-sequence-property card">
      <small className="journey-brief-eyebrow">New journey · {who} runs it</small>
      <h3 className="journey-brief-title">{p.name}</h3>
      <p className="small muted">You set the goal and the limits. {who} decides each next move and tells you why. Check it, then review before anything starts.</p>
      <ol className="journey-brief-brief">
        <li><span className="journey-brief-count">1</span><div className="grow min-width-0"><b>Goal</b>
          <p className="small">{p.goal ? p.goal[0].toUpperCase() + p.goal.slice(1) + '.' : t.goal.text} Done when: {t.goal.done.toLowerCase()}</p></div></li>
        <li><span className="journey-brief-count">2</span><div className="grow min-width-0"><b>Who</b>
          <p className="small">{`${keep.length} ${keep.length === 1 ? 'company' : 'companies'}`}{rhythm ? `, ${people.length === 1 ? '1 person' : people.length + ' people'} ready to contact` : ''}. Tap to leave one out.</p>
          <div className="row gap6 wrap mt8">{p.accountIds.map(id => { const on = keep.includes(id); return <button key={id} type="button" className={'chip' + (on ? ' confidence' : '')} aria-pressed={on} onClick={() => setKeep(k => on ? k.filter(x => x !== id) : [...k, id])}>{on && <Icon name="check" />}{accountName(id)}{rhythm && <span className="muted"> · {plans[id].n} ready</span>}</button> })}</div>
          {p.reasons.length > 0 && <p className="small muted mt8">Picked because: {p.reasons.slice(0, 2).join(' ')}</p>}
          {p.leftOut.length > 0 && <p className="small muted">Already in a {t.name} journey, so left out: {p.leftOut.join(', ')}.</p>}
        </div></li>
        <li><span className="journey-brief-count">3</span><div className="grow min-width-0"><b>{who}'s first moves</b>
          <ul className="journey-brief-moves small">{keep.slice(0, 4).map(id => <li key={id}><b>{accountName(id)}:</b> {firstMove(id)}</li>)}</ul>
          {keep.length > 4 && <p className="small muted">And {keep.length - 4} more. After the first move, replies and meetings decide what comes next.</p>}
          {keep.length > 0 && keep.length <= 4 && <p className="small muted">After that, replies and meetings decide what comes next.</p>}
        </div></li>
        <li><span className="journey-brief-count">4</span><div className="grow min-width-0"><b>Guardrails</b>
          <ul className="journey-brief-moves small">{LIMITS.slice(0, 3).map(l => <li key={l}>{l}</li>)}</ul></div></li>
      </ol>
      <div className="row gap8 wrap journey-brief-action"><span className="grow" />
        <button className="btn" onClick={() => create(false)}>Create without starting</button>
        <button className="btn primary" disabled={!!blocked} aria-describedby={blocked ? 'journey-brief-why-' + m.id : undefined} onClick={() => setConfirm(true)}>Review and start</button></div>
      <BlockedNote id={'journey-brief-why-' + m.id} text={blocked} />
      {confirm && <TurnOnConfirm name={p.name} mate={{ name: who }} autoOn outreach={rhythm} people={people} accountIds={keep} onCancel={() => setConfirm(false)} onConfirm={() => create(true)} />}
    </div>
  )
}
