import { flags } from '@/app/flags'
import { useUnsavedChanges } from '@/lib/unsaved'
import { useRef, useId, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Modal, Segmented, Select } from './ui'
import { ACCOUNTS, STAGES } from '../data'
import { accountName, openStageOf } from '../model'
import { editToast } from '../admin'
import { fmtDate, now, ymd } from '../time'
import { STATUS_LABEL, approvalsOf, canAct, decide, nameOf, namesOf, newRequest, pendingOf, phasesFor, ruleText, statusOf } from '../approvals'
import { recordPath } from './Suggestion'

/* Deal work that lived only on the old Opportunities page (retired 10 Nov 2026, cleanup step 1). Each piece now sits on the deal's own
   page or the Deals list, and writes through the same store actions as before:
   - LogActivity: log a call, an email, a note or a task on a deal (oppActivity). It shows in the deal's Activity and Tasks.
   - useApprovalHold: a forward move that leaves a gated stage opens an approval request instead of moving (approvals.js).
   - StageApprovals: the deal's Approvals tab. A named approver decides; the last approval moves the deal.
   - NewDealModal: New deal with a preset, used by Found in email on the Deals list. */

const KINDS = { call: ['call', 'Log a call', 'What was discussed?', 'Call logged'], email: ['mail', 'Email', 'Summary of the email', 'Email logged'],
  note: ['notes', 'Note', 'Write a note', 'Note saved'], task: ['task', 'Task', 'What needs doing?', 'Task added'] }

export function LogActivity({ o }) {
  const { state, dispatch, notify } = useStore()
  const [kind, setKind] = useState('call')
  const [text, setText] = useState('')
  const [due, setDue] = useState('')
  const add = () => {
    if (!text.trim()) return
    dispatch({ type: 'oppActivity', id: o.Id, item: kind === 'task' ? { kind, text: text.trim(), due: due || ymd(now()) } : { kind, text: text.trim() } })
    notify(kind === 'note' ? KINDS[kind][3] : editToast(state, KINDS[kind][3], 'Task', 'Subject')); setText(''); setDue('')
  }
  return (
    <div className="record-view-notes deal-log">
      <Segmented mode="pressed" size="sm" label="Kind of activity" value={kind} onChange={setKind} opts={Object.entries(KINDS).map(([id, [icon, label]]) => ({ id, icon, label }))} />
      <label className="sr-only" htmlFor="deal-log-text">{KINDS[kind][1]}</label>
      <textarea id="deal-log-text" className="input record-view-textarea" rows={2} value={text} placeholder={KINDS[kind][2]} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add() }} />
      <div className="row gap8">
        {kind === 'task' && <label className="row gap8"><small className="muted">Due</small><input className="input date" type="date" value={due} onChange={e => setDue(e.target.value)} /></label>}
        <span className="grow" /><button className="btn lg" disabled={!text.trim()} onClick={add}>Save</button>
      </div>
    </div>
  )
}

/* A stage move that needs approval (18 Oct 2026 rule, after Rox's live gate). Returns hold(row, to): true when the move is held, either
   because a request is already open or because a new one was just sent. The deal stays in its stage until the last approval. */
const waitWord = (s, ph) => ph.length === 1 ? `once ${namesOf(s, ph[0].approvers)} approves` : `once ${ph.length} approval phases pass`
export function useApprovalHold() {
  const { getState, dispatch, notify, go } = useStore()
  return (row, to) => {
    const s = getState(), open = pendingOf(s, row), ph = row.IsClosed ? [] : phasesFor(row.StageName, to)
    if (open) { notify(`Already waiting approval to move to ${open.to}.`); return true }
    if (!ph.length) return false
    dispatch({ type: 'set', key: 'stageApprovals', value: [newRequest(s, row, to), ...approvalsOf(s)] })
    notify(`Sent for approval. It moves to ${to} ${waitWord(s, ph)}.`, { label: 'Open', onClick: () => go(recordPath('deal', row.Id) + '?tab=approvals') })
    return true
  }
}

// The Approvals tab shows when the deal has a request, or its stage has a rule. Count: requests still waiting.
export function approvalTab(state, o) {
  const list = approvalsOf(state).filter(r => r.oppId === o.Id)
  if (!list.length && !ruleText(state, openStageOf(o))) return null
  return ['approvals', 'Approvals', list.filter(r => statusOf(r, o) === 'waiting').length || null]
}

const fday = iso => fmtDate(ymd(iso))
export function StageApprovals({ o }) {
  const { state, getState, dispatch, notify } = useStore()
  const [note, setNote] = useState({})
  const list = approvalsOf(state).filter(r => r.oppId === o.Id).sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
  const rule = ruleText(state, openStageOf(o))
  const act = (r, verdict) => {
    const s = getState(), { list: next, done } = decide(s, r.id, verdict, note[r.id] || '')
    dispatch({ type: 'set', key: 'stageApprovals', value: next }); setNote(x => ({ ...x, [r.id]: '' }))
    if (done === 'moved') { dispatch({ type: 'oppUpdate', id: o.Id, patch: { StageName: r.to }, log: { text: `Stage changed from ${r.from} to ${r.to} after approval` } }); notify(editToast(s, `Approved. Moved to ${r.to}`, 'Opportunity', 'StageName')) }
    else notify(done === 'rejected' ? `Rejected. It stays in ${r.from}.` : done === 'next' ? `Approved. Phase ${r.phase + 2} goes to ${namesOf(s, r.phases[r.phase + 1].approvers)}.` : 'Approval counted')
  }
  return (
    <div className="stack16">
      <p className="crm-none">{rule || `Leaving ${openStageOf(o) || 'this stage'} needs no approval.`}</p>
      {!list.length && <p className="crm-none">No approval requests on this deal.</p>}
      {list.map(r => { const st = statusOf(r, o), can = canAct(state, r, o); return (
        <div key={r.id} className={'stage-approval-card stage-approval-' + st}>
          <div className="row gap8 wrap"><b className="grow min-width-0">{r.from} <Icon name="arrowR" /> {r.to}</b><span className={'stage-approval-pill ' + st}>{STATUS_LABEL[st]}</span></div>
          <small className="muted block approval-card-meta">Sent by {nameOf(state, r.submittedBy)} · {fday(r.submittedAt)}{r.decidedAt ? ` · Decided ${fday(r.decidedAt)}` : ''}</small>
          <div className="stage-approval-phases mt8">{r.phases.map((p, k) => { const ds = r.decisions.filter(d => d.phase === k), yes = ds.filter(d => d.verdict === 'approved').length
            const ph = ds.some(d => d.verdict === 'rejected') ? 'rejected' : yes >= p.required ? 'approved' : st === 'waiting' && k === r.phase ? 'waiting' : 'later'
            return (
              <div key={k} className={'stage-approval-phase ' + ph}>
                <small className="row gap6"><b>Phase {k + 1}</b><span className="faint">{yes} of {p.required} · {namesOf(state, p.approvers)}</span></small>
                {ds.map(d => <div key={d.id} className="stage-approval-decision small"><span className={d.verdict === 'approved' ? 'ok' : 'bad'}>{d.verdict === 'approved' ? 'Approved' : 'Rejected'}</span> by {nameOf(state, d.by)} · {fday(d.at)}{d.comment && <p className="muted">{d.comment}</p>}</div>)}
              </div>
            ) })}</div>
          {st === 'waiting' && (can.ok ? <div className="mt12 stack8">
            <input className="input" value={note[r.id] || ''} placeholder="Comment (optional)" aria-label="Comment on this approval" onChange={e => setNote(x => ({ ...x, [r.id]: e.target.value }))} />
            <div className="row gap8"><span className="grow" /><button className="btn sm apv-reject" onClick={() => act(r, 'rejected')}><Icon name="x" />Reject</button><button className="btn sm primary" onClick={() => act(r, 'approved')}><Icon name="check" />Approve</button></div>
          </div> : <p className="small muted mt8">{can.why}</p>)}
        </div>
      ) })}
    </div>
  )
}

/* New deal with a preset (a deal found in email: company, name, amount, stage, next step, the quote it came from). Written through
   oppCreate, so it lands in the deal list like every deal. Opens the new deal's page. */
export function NewDealModal({ preset = {}, onClose }) {
  const { dispatch, go, tempId, notify } = useStore()
  const in60 = ymd(new Date(Date.now() + 60 * 864e5).toISOString())
  const [baseline] = useState(() => ({ account: preset.account || '', name: preset.name || '', amount: preset.amount ?? '', close: in60, stage: preset.stage || STAGES[0], nextStep: preset.nextStep || '' }))
  const [f, setF] = useState(baseline)
  const formId = useId()
  const committed = useRef(false)
  const [tried, setTried] = useState(false)
  const errs = { account: !f.account && 'Pick a company', name: !f.name.trim() && 'Add a name', amount: !(Number(f.amount) > 0) && 'Add an amount above 0', close: !f.close && 'Add a close date' }
  const set = (k, v) => setF(x => ({ ...x, [k]: v, ...(k === 'account' && !x.name ? { name: accountName(v) + ', New deal' } : {}) }))
  const create = () => {
    setTried(true)
    if (Object.values(errs).some(Boolean) || committed.current) return false
    committed.current = true
    const id = tempId('Opportunity')
    dispatch({ type: 'oppCreate', opp: { Id: id, Name: f.name.trim(), AccountId: f.account, Amount: Number(f.amount), CloseDate: f.close, StageName: f.stage, NextStep: f.nextStep } })
    if (preset.from) dispatch({ type: 'oppActivity', id, item: { kind: 'system', text: 'Created from email. ' + preset.from } })
    preset.onCreated?.(id)
    notify('Deal created.'); onClose(); go(recordPath('deal', id))
    return true
  }
  useUnsavedChanges(formId, flags.shell ? {
    label: 'New deal',
    scope: `overlay:${formId}`,
    dirty: () => !committed.current && Object.entries(f).some(([key, value]) => String(value ?? '').trim() !== String(baseline[key] ?? '').trim()),
    discard: onClose,
    invalidFields: Object.values(errs).filter(Boolean).length,
  } : null)
  const E = k => tried && errs[k] && <small className="bad">{errs[k]}</small>
  return (
    <Modal title="New deal" onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={create}>Create</button></>}>
      <div className="form">
        {preset.from && <p className="qualification-src small"><Icon name="mail" /><span>{preset.from}</span></p>}
        <label>Company<Select className="input select" value={f.account} onChange={e => set('account', e.target.value)}><option value="">Select a company</option>{ACCOUNTS.map(a => <option key={a.Id} value={a.Id}>{a.Name}</option>)}</Select>{E('account')}</label>
        <label>Deal name<input className="input" value={f.name} onChange={e => set('name', e.target.value)} placeholder="Acme Corp, Platform expansion" />{E('name')}</label>
        <div className="grid2 gap12"><label>Amount ($)<input className="input" type="number" min="0" value={f.amount} onChange={e => set('amount', e.target.value)} placeholder="250000" />{E('amount')}</label><label>Close date<input className="input" type="date" value={f.close} onChange={e => set('close', e.target.value)} />{E('close')}</label></div>
        <label>Stage<Select className="input select" value={f.stage} onChange={e => set('stage', e.target.value)}>{STAGES.map(s => <option key={s}>{s}</option>)}</Select></label>
        <label>Next step <span className="faint">(optional)</span><input className="input" value={f.nextStep} onChange={e => set('nextStep', e.target.value)} placeholder="Book discovery call" /></label>
      </div>
    </Modal>
  )
}
