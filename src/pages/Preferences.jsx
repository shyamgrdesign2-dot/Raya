import { useEffect, useState } from 'react'
import Icon from '../icons'
import { memoryItems } from '../memory'
import { BRIEF_TIMES } from '../data'
import { useStore } from '../store'
import { SettingsRow, SettingsSection, modernSettings } from '@/features/settings-wave/settings-controls'
import { Switch } from '@/components/ui/switch'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Logo, Modal, Toggle as LegacyToggle, Select, Segmented } from '../components/ui'
import { CHANNELS, REACH, channelOf, methodLabel, prefsOf, reachLabel } from '../account'
import { maskedCount } from '../safety'
import { SlackMention } from '../components/SlackMention'
import { ContactCard } from './Workspace'
import { teamOf } from '../teammates'
import { deliveryLabel, fmtDay, rel } from '../time'

/* Settings sections from the old Preferences page (Proposed, after the earlier live app's Preferences, 13 Oct 2026): how Raya works with you.
   #/preferences now redirects to #/settings/profile (App.jsx).
   The morning check-in time is the brief's own setting (User.raya.brief.time), not a copy: the brief card and this page edit 1 value.
   At that time Raya checks in with the morning brief, on the channel set in 'Where Raya reaches you first'. */

function Toggle({ on, label, onChange }) {
  return modernSettings ? <Switch checked={on} aria-label={label} onCheckedChange={onChange} /> : <LegacyToggle on={on} label={label} onChange={onChange} />
}

function NotificationSection({ id, title, children }) {
  if (modernSettings) return <SettingsSection id={id} title={title}>{children}</SettingsSection>
  return <section className="card set-card notif-sec" aria-labelledby={id}><h2 id={id} className="notif-h">{title}</h2>{children}</section>
}

const EVENTS = [['drafts', 'Drafts need approval', 'An agent wrote something for you'], ['runs', 'Runs finished', 'An agent finished a job run'], ['lowCredits', 'Low on credits', 'Your credits are running low']]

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
      {/* 8 Nov 2026 (UX and 4px grid): 3 sections, 1 heading style, every row says what it does (was a hover title).
          Where Raya reaches you and Reach me were 2 sections about the same thing: 1 now, the channels first. */}
      <NotificationSection id="notif-reach-h" title="Where Raya reaches you">
        <div data-settings-channels={modernSettings || undefined}><ContactCard bare /></div>
        <Row label="Reach me first on" sub="Nudges and drafts go here first.">
          <Segmented label="Where Raya reaches you first" value={p.reach} onChange={v => save({ reach: v }, `Raya reaches you on ${reachLabel(v)}`)} opts={REACH.map(([v, l]) => ({ id: v, label: l }))} />
        </Row>
        {unlinked.length > 0 && <p className="pref-warn row gap8 wrap" data-settings-notice={modernSettings || undefined}><Icon name="info" /><span className="grow">{unlinked.map(ch => CHANNELS.find(c => c.id === ch).label).join(' and ')} {unlinked.length === 1 ? 'is' : 'are'} not linked</span></p>}
        <Row label="Morning check-in" sub={`Your day in 1 message on ${reachLabel(p.reach)}. Next: ${deliveryLabel(time)}.`}>
          <Select className="input select set-pick" aria-label="Morning check-in time" value={time} onChange={e => setTime(e.target.value)}>{BRIEF_TIMES.map(t => <option key={t}>{t}</option>)}</Select>
        </Row>
        <Row label="@Raya in Slack" sub="Mention Raya in a thread. It reads the thread and starts.">
          <button className="btn" onClick={() => setSlack(true)}>Try it</button>
        </Row>
      </NotificationSection>

      <NotificationSection id="notif-quiet-h" title="Quiet hours">
        <Row label="Quiet at night" sub={q.on && quietOk(q) ? `Nudges wait from ${q.from} to ${q.until}. Raya keeps working.` : 'Nudges wait. Raya keeps working.'}>
          <Toggle on={q.on} label="Quiet hours" onChange={() => setQuiet({ on: !q.on })} />
        </Row>
        {q.on && <Row label="Hours" sub={!quietOk(q) ? <span className="bad">Pick 2 different times.</span> : null}>
          <span className="row gap8"><input className="input set-pick" type="time" aria-label="Quiet from" value={q.from} onChange={e => setQuiet({ from: e.target.value })} /><span className="muted">to</span><input className="input set-pick" type="time" aria-label="Quiet until" value={q.until} onChange={e => setQuiet({ until: e.target.value })} /></span>
        </Row>}
      </NotificationSection>

      <NotificationSection id="notif-when-h" title="Message me when">
        {EVENTS.map(([k, l, sub]) => (
          <Row key={k} label={l} sub={sub + '.'}><Toggle on={!!p.notify[k]} label={l} onChange={() => save({ notify: { ...p.notify, [k]: !p.notify[k] } }, `${l}: ${p.notify[k] ? 'off' : 'on'}`)} /></Row>
        ))}
      </NotificationSection>
    </>
  )
}

// 1 settings row: label and 1 line on what it does, the control on the right (8 Nov 2026).
function Row({ label, sub, children }) {
  if (modernSettings) return <SettingsRow label={label} hint={sub} inline>{children}</SettingsRow>
  return <div className="set-line notif-row"><span className="grow min-width-0"><b>{label}</b>{sub && <small className="muted">{sub}</small>}</span>{children}</div>
}

/* Settings > Writing style: write in the user's tone, or plain and neutral. Saves on change. */
export function WritingStyle() {
  const { p, save } = useAutosave()
  const opts = [[true, 'In my tone', 'Your greetings, length and sign-off'], [false, 'Plain and neutral', 'Short and the same for all']]
  if (modernSettings) return <SettingsSection id="set-draft-tone" title="Draft tone" why="Drafts wait for your approval.">
    <RadioGroup data-settings-radios="" aria-label="Draft tone" value={String(p.ownTone)} onValueChange={value => {
      const next = opts.find(([id]) => String(id) === value)
      if (next) save({ ownTone: next[0] }, `Drafts now use: ${next[1].toLowerCase()}`)
    }}>
      {opts.map(([id, label, help]) => <label key={String(id)} htmlFor={`draft-tone-${id}`}>
        <RadioGroupItem id={`draft-tone-${id}`} value={String(id)} /><span><b>{label}</b><small>{help}</small></span>
      </label>)}
    </RadioGroup>
  </SettingsSection>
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
    <SettingsSection id="set-signin" title={modernSettings ? "Sign-in methods" : "Sign in"} why={state.session ? `Signed in with ${methodLabel(state.session.via)}, ${rel(state.session.createdAt)}. Link more ways in.` : 'The ways you can sign in.'}>
      <div data-settings-signin={modernSettings || undefined}>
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
    </SettingsSection>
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
      <SettingsSection id="set-rules" title="How Raya handles your data" why="What Raya does with what it reads, and what it never does."><DataRules /></SettingsSection>
      <SettingsSection id="set-download" title="Download my data" why="What Raya remembers about you, as 1 file. Things you told it to forget are left out."
        action={<button className="btn sm" onClick={download}><Icon name="download" />Download</button>} />
      {!modernSettings && <SettingsSection id="set-memory" title="What Raya remembers" why="Fix or forget anything it learned from your email, calendar and chats."
        action={<button className="btn sm" onClick={() => go('/settings/memory')}>Open</button>} />}
      <SettingsSection id="set-logout" title="Log out" why="This browser only. Your data stays."
        action={<button className="btn sm" onClick={() => signOut()}><Icon name="logout" />Log out</button>} />
      <SettingsSection id="set-delete" tone="danger" title="Delete account" why="Removes your account and everything Raya remembers. This cannot be undone."
        action={<button className="btn sm danger" onClick={() => setAsk('delete')}>Delete account</button>} />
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
      <li>{tm} {tm === 1 ? 'agent' : 'agents'}, {state.agents.length} {state.agents.length === 1 ? 'job' : 'jobs'}, {state.chats.length} {state.chats.length === 1 ? 'chat' : 'chats'} and {state.drafts.length} {state.drafts.length === 1 ? 'draft' : 'drafts'}</li>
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
      {RULES.map(r => (
        <div key={r.title} className="tr row top gap12">
          <span className="vault-icon"><Icon name={r.icon} /></span>
          <span className="grow min-width-0"><b>{r.title}</b><small className="muted">{r.line}{r.masking ? ` Masked so far: ${k}.` : ''}</small></span>
        </div>
      ))}
    </div>
  )
}
