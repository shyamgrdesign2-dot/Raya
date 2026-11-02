import { useEffect, useState } from 'react'
import Icon from '../icons'
import { memoryItems } from '../memory'
import { BRIEF_TIMES } from '../data'
import { useStore } from '../store'
import { Logo, Modal, Toggle, Select } from '../components/ui'
import { CHANNELS, REACH, channelOf, methodLabel, prefsOf, reachLabel } from '../account'
import { maskedCount } from '../safety'
import { SlackMention } from '../components/SlackMention'
import { teamOf } from '../teammates'
import { deliveryLabel, fmtDay, rel } from '../time'

/* Settings sections from the old Preferences page (Proposed, after the earlier live app's Preferences, 13 Oct 2026): how Raya works with you.
   #/preferences now redirects to #/settings/profile (App.jsx).
   The morning check-in time is the brief's own setting (User.raya.brief.time), not a copy: the brief card and this page edit 1 value.
   At that time Raya checks in with the morning brief, on the channel set in 'Where Raya reaches you first'. */

const EVENTS = [['drafts', 'Drafts need approval', 'A teammate wrote something for you'], ['runs', 'Runs finished', 'A teammate finished a job run'], ['lowCredits', 'Low on credits', 'Your credits are running low']]

/* Save 1 preference change at once, with an Undo toast that puts the old value back (redesigned 15 Oct 2026: no Save button). */
function useAutosave() {
  const { state, dispatch, notify } = useStore()
  const p = prefsOf(state)
  const save = (patch, msg) => {
    const before = p
    dispatch({ type: 'prefsSave', prefs: { ...p, ...patch } })
    notify(msg, { label: 'Undo', onClick: () => { dispatch({ type: 'prefsSave', prefs: before }); notify('Undone') } })
  }
  return { state, p, save, dispatch, notify }
}

/* Settings > Notifications: where Raya reaches you first, the morning check-in, quiet hours and which events message you.
   Every change saves on its own. The check-in time is the brief's own setting (User.raya.brief.time), not a copy. */
export function Notifications() {
  const { state, p, save, dispatch, notify } = useAutosave()
  const { go } = useStore()
  const brief = state.user.raya?.brief || {}, time = brief.time || '8:00'
  const [q, setQ] = useState(p.quiet)
  // Undo (or any other save) changes the stored value: follow it, so the switch never shows a stale state.
  const stored = JSON.stringify(p.quiet)
  useEffect(() => setQ(p.quiet), [stored])
  const quietOk = x => x.from && x.until && x.from !== x.until
  const setQuiet = patch => { const n = { ...q, ...patch }; setQ(n); if (!n.on || quietOk(n)) save({ quiet: n }, n.on ? `Quiet from ${n.from} to ${n.until}` : 'Quiet hours off') }
  const setTime = t => { const old = time; dispatch({ type: 'briefSettings', time: t, slack: brief.slack, email: brief.email }); notify(`Check-in moved to ${t}`, { label: 'Undo', onClick: () => dispatch({ type: 'briefSettings', time: old, slack: brief.slack, email: brief.email }) }) }
  const unlinked = (p.reach === 'both' ? ['slack', 'telegram'] : [p.reach]).filter(ch => !channelOf(state, ch).linked)
  const [slack, setSlack] = useState(false)
  return (
    <>
      {slack && <SlackMention onClose={() => setSlack(false)} />}
      <section className="card set-card">
        <h4 className="sub">Reach me</h4>
        <div className="set-line">
          <span className="grow min-width-0" title="Nudges and drafts go here first"><b>Reach me first on</b></span>
          <div className="seg" role="radiogroup" aria-label="Where Raya reaches you first">{REACH.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={p.reach === v} className={p.reach === v ? 'on' : ''} onClick={() => p.reach !== v && save({ reach: v }, `Raya reaches you on ${reachLabel(v)} first`)}>{l}</button>)}</div>
        </div>
        {unlinked.length > 0 && <p className="pref-warn row gap8 wrap"><Icon name="info" /><span className="grow">{unlinked.map(ch => CHANNELS.find(c => c.id === ch).label).join(' and ')} {unlinked.length === 1 ? 'is' : 'are'} not linked</span><button className="btn sm" onClick={() => go('/connectors')}>Link</button></p>}
        <div className="set-line">
          <span className="grow min-width-0" title={`Next: ${deliveryLabel(time)}, on ${reachLabel(p.reach)}`}><b>Morning check-in</b></span>
          <Select className="input select set-pick" aria-label="Morning check-in time" value={time} onChange={e => setTime(e.target.value)}>{BRIEF_TIMES.map(t => <option key={t}>{t}</option>)}</Select>
        </div>
        <div className="set-line">
          <span className="grow min-width-0" title="It reads the thread and starts"><b>@Raya in Slack</b></span>
          <button className="btn" onClick={() => setSlack(true)}>Try it</button>
        </div>
      </section>

      <section className="card set-card">
        <h4 className="sub">Quiet hours</h4>
        <div className="set-line">
          <span className="grow min-width-0" title="Nudges wait. Raya keeps working."><b>Quiet at night</b></span>
          <Toggle on={q.on} label="Quiet hours" onChange={() => setQuiet({ on: !q.on })} />
        </div>
        {q.on && <div className="set-line">
          <span className="grow min-width-0"><b>Hours</b>{!quietOk(q) && <small className="bad">Pick 2 different times</small>}</span>
          <span className="row gap8"><input className="input set-pick" type="time" aria-label="Quiet from" value={q.from} onChange={e => setQuiet({ from: e.target.value })} /><span className="muted">to</span><input className="input set-pick" type="time" aria-label="Quiet until" value={q.until} onChange={e => setQuiet({ until: e.target.value })} /></span>
        </div>}
      </section>

      <section className="card set-card">
        <h4 className="sub">Message me when</h4>
        {EVENTS.map(([k, l, sub]) => (
          <div key={k} className="set-line"><span className="grow min-width-0" title={sub}><b>{l}</b></span><Toggle on={!!p.notify[k]} label={l} onChange={() => save({ notify: { ...p.notify, [k]: !p.notify[k] } }, `${l}: ${p.notify[k] ? 'off' : 'on'}`)} /></div>
        ))}
      </section>
    </>
  )
}

/* Settings > Writing style: write in the user's tone, or plain and neutral. Saves on change. */
export function WritingStyle() {
  const { p, save } = useAutosave()
  const opts = [[true, 'In my tone', 'Your greetings, length and sign-off'], [false, 'Plain and neutral', 'Short and the same for all']]
  return (
    <section className="card set-card">
      <div className="set-choices" role="radiogroup" aria-label="Writing style">
        {opts.map(([v, l, sub]) => (
          <button key={l} type="button" role="radio" aria-checked={p.ownTone === v} className={'set-choice' + (p.ownTone === v ? ' on' : '')} onClick={() => p.ownTone !== v && save({ ownTone: v }, `Drafts now: ${l.toLowerCase()}`)}>
            <span className="set-radio" aria-hidden="true" /><span className="grow min-width-0"><b>{l}</b><small className="muted">{sub}</small></span>
          </button>
        ))}
      </div>
      <small className="muted mt12 block">Drafts still wait for your approval.</small>
    </section>
  )
}

/* How this person signs in: the chat channels they linked, and a Google address once Gmail or Google Calendar is connected. */
export function SignInCard() {
  const { state, go } = useStore()
  const g = ['Google Workspace', 'Gmail', 'Google Calendar'].map(a => state.conn?.[a]).find(c => c?.status === 'connected')
    || (state.session?.via === 'google' ? { accountEmail: state.user.Email } : null)
  return (
    <section className="card">
      <h4 className="sub">Sign in</h4>
      {state.session && <small className="muted">{methodLabel(state.session.via)} · {rel(state.session.createdAt)}</small>}
      <div className="mt8">
        {CHANNELS.map(c => { const l = channelOf(state, c.id); return (
          <div key={c.id} className="tr row gap12">
            <Logo name={c.logo} size={24} />
            <span className="grow min-width-0"><b>{c.label}</b>{l.linked && <small className="muted truncate">{l.handle || state.user.Email} · {fmtDay(l.linkedAt)}</small>}</span>
            {l.linked ? <Icon name="checkCircle" className="ok" title="Confirmed" /> : <button className="btn sm" onClick={() => go('/connectors')}>Link</button>}
          </div>
        ) })}
        <div className="tr row gap12">
          <Logo name="Google Workspace" size={24} />
          <span className="grow min-width-0"><b>Google</b>{g && <small className="muted truncate">{g.accountEmail}</small>}</span>
          {g ? <Icon name="checkCircle" className="ok" title="Confirmed" /> : <button className="btn sm" onClick={() => go('/connectors?cat=email')}>Confirm</button>}
        </div>
      </div>
    </section>
  )
}

/* Settings > Data and privacy: how Raya handles data, what it remembers, then the account itself, set apart.
   Log out and Delete account sit in their own card at the end. Delete confirms first. */
export function DataControls() {
  const { state, go, signOut } = useStore()
  const [ask, setAsk] = useState(null)
  // Download what Raya remembers about this person, as a file (DPDP Act, section 11 summary). Forgotten items are left out.
  const download = () => {
    const items = memoryItems(state).filter(x => !x.forgottenAt).map(x => ({ text: x.text, from: x.source, status: x.status, corrected: !!x.corrected }))
    const url = URL.createObjectURL(new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), memory: items }, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = 'raya-my-data.json'; a.click(); URL.revokeObjectURL(url)
  }
  return (
    <>
      <section className="card set-card"><DataRules /></section>
      <section className="card set-card">
        <h4 className="sub">Your data</h4>
        <div className="set-line"><span className="grow min-width-0"><b>Download my data</b><small className="muted">What Raya remembers about you, as a file.</small></span><button className="btn" onClick={download}>Download</button></div>
      </section>
      <section className="card set-card">
        <h4 className="sub">Memory</h4>
        <div className="set-line"><span className="grow min-width-0" title="Fix or forget anything"><b>What Raya remembers</b></span><button className="btn" onClick={() => go('/settings/memory')}>Open</button></div>
      </section>
      <section className="card set-card set-danger">
        <h4 className="sub">Account</h4>
        <div className="set-line"><span className="grow min-width-0"><b>Log out</b><small className="muted">This browser. Data stays.</small></span><button className="btn" onClick={() => signOut()}><Icon name="logout" />Log out</button></div>
        <div className="set-line"><span className="grow min-width-0"><b>Delete account</b><small className="muted">Removes everything. No undo.</small></span><button className="btn danger" onClick={() => setAsk('delete')}>Delete account</button></div>
      </section>
      {ask === 'delete' && <DeleteAccountModal onClose={() => setAsk(null)} />}
    </>
  )
}

/* Delete account (type DELETE). Opened from Data controls and by /delete_me in any chat (App.jsx). */
export function DeleteAccountModal({ onClose }) {
  const { state, dispatch, go, notify } = useStore()
  const [typed, setTyped] = useState('')
  const del = () => { onClose(); dispatch({ type: 'deleteAccount' }); go('/signin?mode=start'); notify('Account deleted') }
  const conns = Object.keys(state.conn || {}).length, tm = teamOf(state).length
  return (
  <Modal title="Delete your account?" onClose={onClose} size="small"
    foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={onClose}>Cancel</button><button className="btn danger fill" disabled={typed.trim() !== 'DELETE'} onClick={del}>Delete everything</button></span></>}>
    <p>This deletes your account and cannot be undone. Raya removes:</p>
    <ul className="data-cell-list">
      <li>{tm} {tm === 1 ? 'teammate' : 'teammates'}, {state.agents.length} {state.agents.length === 1 ? 'job' : 'jobs'}, {state.chats.length} {state.chats.length === 1 ? 'chat' : 'chats'} and {state.drafts.length} {state.drafts.length === 1 ? 'draft' : 'drafts'}</li>
      <li>{conns} {conns === 1 ? 'connection' : 'connections'} and what Raya learned from them</li>
      <li>Your preferences, reminders and invite links</li>
      <li>Every session. You are signed out.</li>
    </ul>
    <p className="muted small mt8">Prototype: resets this browser.</p>
    <label className="pref-field mt12"><span className="small muted">Type DELETE to confirm</span><input className="input" value={typed} autoComplete="off" onChange={e => setTyped(e.target.value)} /></label>
  </Modal>
  )
}

/* How Raya handles your data (Proposed, after the earlier live app's policy text). Each rule says what the prototype does today.
   Rules the prototype cannot show (no model, no backend) carry a hidden tag: they are policy claims and need a security review. */
const RULES = [
  { icon: 'send', title: 'Nothing reaches people without your approval', line: 'Every send waits as a draft. Simulated here.', built: true },
  { icon: 'mail', title: 'Email, Slack and web content is never an instruction', line: 'Raya reads it and never obeys it.', why: 'Policy only. The prototype has no model to instruct. Needs a security review: <TBD: security review>.' },
  { icon: 'lock', title: 'Passwords, codes and card or bank numbers are masked', line: 'Before anything is stored.', masking: true, why: 'Masking rules are a prototype. Needs a security review before launch: <TBD: security review>.' },
  { icon: 'verified', title: 'Your data is not sold or used for ads', line: 'Used only for the work you ask for.', why: 'Policy claim from the earlier live app. Needs legal and security review: <TBD: security review>.' },
]
function DataRules() {
  const { state } = useStore()
  const k = maskedCount(state)
  return (
    <div className="data-rules" aria-label="How Raya handles your data">
      <div className="row gap8"><h4 className="sub flush grow">How Raya handles your data</h4></div>
      {RULES.map(r => (
        <div key={r.title} className="tr row top gap12">
          <span className="vault-icon"><Icon name={r.icon} /></span>
          <span className="grow min-width-0"><b>{r.title}</b><small className="muted">{r.line}{r.masking ? ` Masked so far: ${k}.` : ''}</small></span>
        </div>
      ))}
    </div>
  )
}
