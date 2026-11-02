import { useEffect, useState } from 'react'
import Icon from '../icons'
import { SUPPORT_TOPICS } from '../data'
import { useStore } from '../store'
import { Memory } from './Vault'
import { Empty, Select, Tabs } from '../components/ui'
import { CHANNELS, CURRENCIES, ZONES, channelOf, prefsOf } from '../account'
import { DataControls, Notifications, SignInCard, WritingStyle } from './Preferences'
// Your voice, learned from edits (Proposed, 18 Oct 2026, after Unify's "Written in your voice").
import VoiceProfile from '../components/VoiceProfile'
import { InviteLinks } from '../components/Invite'
import { ContactCard, Connectors } from './Workspace'
import { CrmSync } from './Platform'
// Email validation through mailguard (19 Oct 2026).
import EmailCheck from '../components/EmailCheck'
import { Sending } from '../components/Sending'
import { Billing, Plans, Usage } from './Billing'
import { backOf, creditsOf, lowOnCredits, planOf } from '../billing'
import { dayMonth, fmtClock } from '../time'
// Admin group (Proposed, Salesforce Admin console): sections live in Admin.jsx.
import { ADMIN_IDS, AdminSection, TeamRoles } from './Admin'
import { ICON, TITLE, groupsFor, nOf, pathOf } from '../components/SettingsNav'
export { SettingsNav, TITLE } from '../components/SettingsNav'
import { sectionOf, visiblePages } from '../components/SettingsNav'
import { holdsNeed } from '../connect'
// CRM group (Proposed, 22 Oct 2026, Lightfield and Twenty parity): data model, capture, developers, trash.
import { Capture, DataModel, Developers, Trash } from './CrmSettings'
import { adminOf, envOf, isAdmin, paused, sfOn } from '../admin'

/* Settings (Proposed, redesigned 15 Oct 2026). 1 pattern everywhere: a row with an icon, a name and its current value.
   - The hub opens with who you are (name, plan, credits), then 'Needs you' (only what is broken or waiting), then search, then 6 groups.
   - Rows say the value, not a description: 'Slack · check-in 8:00', not 'Quiet hours, check-in and what messages you'.
   - Switches and pickers save on change with an Undo toast. Only Profile (name, email) keeps an explicit Save.
   - People who are not admins see 1 'Salesforce admin' row naming who manages it, instead of 6 locked rows.
   #/settings is the hub. #/settings/<section> shows the section beside the nav (on a phone: a Settings back link). */
/* 'Needs you': only what is broken or waiting, each with the 1 action that fixes it. Empty means the strip is hidden. */
function needsOf(state) {
  const out = [], p = prefsOf(state)
  Object.values(state.conn || {}).filter(c => c.status === 'expired').forEach(c => out.push({ k: 'conn' + c.app, icon: 'sync', text: `${c.app} stopped syncing`, sub: 'Teammates using it work from older data.', act: 'Reconnect', to: '/settings/connectors' }))
  const want = p.reach === 'both' ? ['slack', 'telegram'] : [p.reach]
  const off = want.filter(ch => !channelOf(state, ch).linked)
  if (off.length) out.push({ k: 'reach', icon: 'bell', text: `${off.map(ch => CHANNELS.find(c => c.id === ch).label).join(' and ')} is not linked`, sub: 'Until then, nudges wait in the app.', act: 'Link', to: '/settings/connectors' })
  if (lowOnCredits(state)) out.push({ k: 'credits', icon: 'wallet', text: `${nOf(creditsOf(state), 'credit')} left`, sub: 'Agents stop starting runs at 0.', act: 'Add credits', to: '/settings/billing?add=1' })
  if (isAdmin(state) && paused(state)) out.push({ k: 'pause', icon: 'pause', text: 'Salesforce writes are paused', sub: 'Approved changes wait until you resume.', act: 'Open kill switch', to: '/settings/pause' })
  else if (isAdmin(state) && sfOn(state) && envOf(state) === 'sandbox') out.push({ k: 'sandbox', icon: 'connectors', text: 'Salesforce is on the sandbox', sub: 'Approved writes do not reach your org yet.', act: 'Finish setup', to: '/settings/org' })
  return out
}


// Where the back arrow goes: the last page outside Settings (App.jsx keeps it), else Home.
const backTo = () => { try { return sessionStorage.getItem('raya_settings_back') || '/home' } catch { return '/home' } }

// Short forms keep a narrow column (design system: forms keep their width). Lists, tables and grids use the full width.
const SET_NARROW = ['workspace', 'profile', 'notifications', 'writing', 'org', 'pause', 'signin', 'support']
export function Settings({ section, query }) {
  const { state, go } = useStore()
  // #/settings opens Workspace, the first page (Clay has no hub). Sign-in methods is Account's Security tab.
  useEffect(() => { if (!section) window.location.replace('#/settings/workspace'); else if (section === 'signin') window.location.replace('#/settings/profile?tab=security') }, [section])
  const known = section && TITLE[section]
  // Plugins (Connectors) moved into the Agents hub (24 Oct 2026). Old settings links land there.
  useEffect(() => { if (section === 'usage') go('/settings/billing'); else if (section === 'connectors') go('/agents/connectors'); else if (section && !known) go('/settings/workspace') }, [section, known])
  if (!known || section === 'signin') return null
  const body = section === 'workspace' ? <WorkspaceSettings /> : section === 'profile' ? <Account tab={query.tab} /> : section === 'memory' ? <Memory /> : section === 'team' ? <Team />
    : section === 'sync' ? <CrmSync />
    : section === 'data-model' ? <DataModel query={query} /> : section === 'capture' ? <Capture /> : section === 'developers' ? <Developers /> : section === 'trash' ? <Trash />
    : section === 'connectors' ? <Connectors embedded /> : section === 'sending' ? <><Sending /><EmailCheck /></> : section === 'notifications' ? <Notifications /> : section === 'writing' ? <><WritingStyle /><VoiceProfile /></> : section === 'plans' ? <Plans query={query} /> : section === 'billing' ? <><Billing query={query} /><Usage embedded query={query} /></>
    : section === 'usage' ? <><Billing query={query} /><Usage embedded query={query} /></> : section === 'privacy' ? <DataControls /> : ADMIN_IDS.includes(section) ? <AdminSection id={section} /> : <Support query={query} />
  const own = ['plans', 'billing', 'usage'].includes(section)
  // Inside a section with more than one page, its pages show as tabs (SettingsNav SECTIONS).
  const sec = sectionOf(section), tabs = sec && visiblePages(state, sec).length > 1 ? visiblePages(state, sec) : null
  const tabsEl = tabs && <Tabs tabs={tabs.map(id => ({ id, label: TITLE[id] }))} value={section} onChange={id => go(pathOf(id))} className="settings-tabs" />
  const H1 = { workspace: 'Workspace settings', profile: 'Your profile' }
  return (
    <div className="set-page">
      {/* Top bar, as in Clay: back, Settings > this page, then Upgrade and Help on the right. */}
      <header className="set-top">
        <button className="icon-button set-back" aria-label="Back" title={backOf(query) ? `Back to ${backOf(query).label}` : "Back to where you were"} onClick={() => go(backOf(query)?.to || backTo())}><Icon name="left" /></button>
        <nav className="set-crumbs" aria-label="Breadcrumb"><span className="row gap6"><Icon name="gear" />Settings</span><Icon name="right" className="faint" /><span className="row gap6" aria-current="page"><Icon name={sec ? 'gear' : (ICON[section] || 'gear')} />{sec ? sec.label : TITLE[section]}</span></nav>
        {/* Phones: the sidebar hides, so the sections are a dropdown here. */}
        <span className="settings-picker-mobile"><Select prefix="Settings" aria-label="Settings section" value={section} onChange={e => go(pathOf(e.target.value))}>{groupsFor(state).flatMap(g => g.items).map(([id, , label]) => <option key={id} value={id}>{label}</option>)}</Select></span>
        <span className="grow" />
        {planOf(state).id === 'starter' && section !== 'plans' && <button className="btn primary sm set-upgrade" aria-label="Upgrade your plan" onClick={() => go('/settings/plans')}><Icon name="spark" /><span>Upgrade your plan</span></button>}
      </header>
      <div className={'set-main min-width-0' + (!SET_NARROW.includes(section) ? ' set-wide' : '')}>
        {own ? <>{tabsEl}{body}</> : <div className="stack16"><h1 className="set-h1">{H1[section] || TITLE[section]}</h1>{tabsEl}{body}</div>}
      </div>
    </div>
  )
}

/* A Clay-style field: label, 1 line on what it is, an input with a leading icon. */
function Field({ label, hint, icon, children }) {
  return <label className="set-field"><b>{label}</b>{hint && <small className="muted">{hint}</small>}<span className="set-input">{icon && <Icon name={icon} />}{children}</span></label>
}
// A picture: an uploaded image (kept small, as a data URL in this browser) or the initials. Upload new picture and Delete.
function PictureRow({ src, initials, onPick, onDelete, square }) {
  const { notify } = useStore()
  const pick = e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (!/^image\//.test(f.type)) return notify('Pick an image file.'); if (f.size > 400 * 1024) return notify('Pick an image under 400 KB.'); const r = new FileReader(); r.onload = () => onPick(r.result); r.readAsDataURL(f) }
  return (
    <section className="set-sec set-pic">
      {src ? <img className={'set-avatar' + (square ? ' square' : '')} src={src} alt="" /> : <span className={'set-avatar' + (square ? ' square' : '')} aria-hidden="true">{initials}</span>}
      <span className="grow" />
      <label className="btn primary sm"><input type="file" accept="image/*" hidden onChange={pick} />Upload new picture</label>
      <button className="btn sm" disabled={!src} onClick={onDelete}>Delete</button>
    </section>
  )
}
// 1 letter, as on every avatar (19 Oct 2026).
const initialsOf = n => ((n || '').trim()[0] || '?').toUpperCase()

/* Workspace (Clay's Workspace settings): picture, name, billing email, then the danger zone. State: state.workspace. */
// Three steps to a working workspace. Done steps stay visible, so a person can see what is left without reading every page.
function SetupSteps() {
  const { state, go } = useStore()
  const steps = [
    { label: 'Connect your email', done: holdsNeed(state, 'email'), to: '/agents/connectors', act: 'Connect' },
    { label: 'Choose who approves writes', done: !!adminOf(state).setup?.doneAt, to: 'rules', act: 'Set approvals', note: isAdmin(state) ? null : 'An admin sets this.' },
    { label: 'Pick a plan', done: planOf(state).id !== 'starter', to: 'plans', act: 'See plans', note: 'Starter is a free trial.' },
  ]
  const left = steps.filter(x => !x.done).length
  return <section className="card set-setup" aria-labelledby="set-setup-h">
    <h2 id="set-setup-h" className="sub">{left ? `Set up Raya: ${steps.length - left} of ${steps.length} done` : 'Raya is set up'}</h2>
    {steps.map(x => <div key={x.label} className="set-line"><Icon name={x.done ? 'checkCircle' : 'info'} className={x.done ? 'ok' : 'muted'} /><span className="grow min-width-0"><b>{x.label}</b>{x.note && !x.done && <small className="muted block">{x.note}</small>}</span>{!x.done && <button className="btn sm" onClick={() => go(pathOf(x.to))}>{x.act}</button>}</div>)}
  </section>
}
function WorkspaceSettings() {
  const { state, dispatch, notify } = useStore()
  const ws = { name: ((state.user.Name || 'Your').split(' ')[0]) + "'s workspace", billingEmail: state.user.Email || '', logo: null, ...(state.workspace || {}) }
  const [f, setF] = useState({ name: ws.name, billingEmail: ws.billingEmail })
  const put = (patch, msg) => { dispatch({ type: 'set', key: 'workspace', value: { ...(state.workspace || {}), ...patch } }); if (msg) notify(msg) }
  const dirty = f.name !== ws.name || f.billingEmail !== ws.billingEmail
  const ok = f.name.trim() && /^\S+@\S+\.\S+$/.test(f.billingEmail.trim())
  const needs = needsOf(state)
  return (
    <>
      <SetupSteps />
      {needs.length > 0 && <section className="set-needs" aria-label="Needs you">{needs.map(n => <div key={n.k} className="row gap12 wrap"><Icon name={n.icon} className="warn" /><span className="grow min-width-0"><b>{n.text}</b><small className="muted block">{n.sub}</small></span><button className="btn sm" onClick={() => window.location.assign('#' + n.to)}>{n.act}</button></div>)}</section>}
      <PictureRow square src={ws.logo} initials={initialsOf(ws.name)} onPick={logo => put({ logo }, 'Workspace picture updated')} onDelete={() => put({ logo: null }, 'Workspace picture removed')} />
      <section className="set-sec">
        <Field label="Workspace name" icon="orgs"><input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} aria-label="Workspace name" /></Field>
        <Field label="Billing email" hint="Receipts go here." icon="mail"><input type="email" value={f.billingEmail} onChange={e => setF({ ...f, billingEmail: e.target.value })} aria-label="Billing email" /></Field>
        {!ok && <small className="bad block" role="alert">{!f.name.trim() ? 'Add a workspace name.' : 'Add a valid billing email.'}</small>}
        <div className="row gap8"><button className="btn primary sm" disabled={!dirty || !ok} onClick={() => put({ name: f.name.trim(), billingEmail: f.billingEmail.trim() }, 'Workspace saved')}>Save</button>{dirty && <button className="btn sm" onClick={() => setF({ name: ws.name, billingEmail: ws.billingEmail })}>Discard</button>}</div>
      </section>
    </>
  )
}

/* Account (Clay's Your profile): tabs Your details and Security (sign-in methods). Name and email are identity, so Save is explicit. */
function Account({ tab }) {
  const { go } = useStore()
  // Where Raya reaches you moved here from Plugins (22 Oct 2026, Mothi): it is yours, not the workspace's.
  const t = ['security', 'reach'].includes(tab) ? tab : 'details'
  return (
    <>
      <div className="set-tabs" role="tablist" aria-label="Your profile">
        {[['details', 'Your details'], ['reach', 'Where Raya reaches you'], ['security', 'Security']].map(([id, label]) => <button key={id} role="tab" aria-selected={t === id} className={t === id ? 'on' : ''} onClick={() => go('/settings/profile' + (id === 'details' ? '' : '?tab=' + id))}>{label}</button>)}
      </div>
      {t === 'security' ? <SignInCard /> : t === 'reach' ? <ContactCard bare /> : <Profile />}
    </>
  )
}

function Profile() {
  const { state, dispatch, notify, go } = useStore()
  const p = prefsOf(state)
  const saved = { name: state.user.Name || '', email: state.user.Email || '', timezone: p.timezone, currency: p.currency }
  const [f, setF] = useState(saved)
  const set = patch => setF(x => ({ ...x, ...patch }))
  const dirty = JSON.stringify(f) !== JSON.stringify(saved)
  const emailOk = /^\S+@\S+\.\S+$/.test(f.email.trim())
  const valid = f.name.trim() && emailOk
  const save = () => { if (!dirty || !valid) return; dispatch({ type: 'profileSave', name: f.name.trim(), email: f.email.trim(), timezone: f.timezone, currency: f.currency }); notify('Profile saved') }
  return (
    <>
      <PictureRow src={state.avatar} initials={initialsOf(f.name)} onPick={v => { dispatch({ type: 'set', key: 'avatar', value: v }); notify('Picture updated') }} onDelete={() => { dispatch({ type: 'set', key: 'avatar', value: null }); notify('Picture removed') }} />
      <section className="set-sec">
        <Field label="Name" hint="Teammates and prospects see this." icon="user"><input autoComplete="name" value={f.name} aria-label="Name" aria-invalid={!f.name.trim() || undefined} aria-describedby={!f.name.trim() ? 'profile-err' : undefined} onChange={e => set({ name: e.target.value })} /></Field>
        <Field label="Email" hint="You sign in with this." icon="mail"><input type="email" autoComplete="email" value={f.email} aria-label="Email" aria-invalid={!emailOk || undefined} aria-describedby={!emailOk ? 'profile-err' : undefined} onChange={e => set({ email: e.target.value })} /></Field>
        <div className="set-pair">
          <label className="set-field"><b>Timezone</b><small className="muted">For check-ins and quiet hours.</small><Select className="input select" aria-label="Timezone" value={f.timezone} onChange={e => set({ timezone: e.target.value })}>{ZONES().map(z => <option key={z}>{z}</option>)}</Select></label>
          <label className="set-field"><b>Currency</b><small className="muted">For deal amounts.</small><Select className="input select" aria-label="Currency" value={f.currency} onChange={e => set({ currency: e.target.value })}>{CURRENCIES.map(z => <option key={z}>{z}</option>)}</Select></label>
        </div>
        <small id="profile-err" className="bad block" role="alert">{!valid ? (!f.name.trim() ? 'Add your name.' : 'Add a valid email.') : ''}</small>
        <div className="row gap8"><button className="btn primary sm" disabled={!dirty || !valid} onClick={save}>Save</button>{dirty && <button className="btn sm" onClick={() => setF(saved)}>Discard</button>}</div>
      </section>
      <section className="set-sec">
        <b>Account deletion</b>
        <small className="muted block">Done in Data and privacy.</small>
        <span className="mt8 block"><button className="btn danger sm" onClick={() => go('/settings/privacy')}><Icon name="trash" />Delete account</button></span>
      </section>
    </>
  )
}

/* Invite your team (18 Oct 2026: the only place Invite lives; it left the sidebar). Invite by email first, then members with their
   roles, then invite links. */
function Team() {
  const { setInviteOpen } = useStore()
  // Roles (Proposed): Admin, Manager, Member. Admins change them (Admin.jsx TeamRoles).
  return (
    <>
      <section className="card row gap12 wrap"><span className="grow min-width-0"><b>Invite by email</b><small className="muted block">They see shared jobs and plays. Org facts are for managers and admins.</small></span><button className="btn primary" onClick={() => setInviteOpen(true)}><Icon name="personAdd" />Invite</button></section>
      <TeamRoles />
      <section className="card"><InviteLinks /></section>
    </>
  )
}

// A page's name, not its path: 'Opportunities' for /opportunities (billing.js backOf names). '' when it has none.
const pageName = r => { const l = r && backOf({ from: 'user_menu', back: r })?.label; return l && l !== 'where you were' ? l : '' }
/* Support (Demo): a short request saved in this browser. Nothing is sent anywhere. ?topic= and ?at= prefill it (Report a problem). */
function Support({ query }) {
  const { state, dispatch, notify } = useStore()
  // at: attach by default (Report a problem). here: offered, not ticked (Help > Contact support).
  const at = query.at || query.here || ''
  const named = pageName(at)
  const [topic, setTopic] = useState(SUPPORT_TOPICS.includes(query.topic) ? query.topic : 'Other')
  const [msg, setMsg] = useState('')
  const [attach, setAttach] = useState(!!at)
  const [sent, setSent] = useState(false)
  useEffect(() => { if (SUPPORT_TOPICS.includes(query.topic)) setTopic(query.topic); setAttach(!!query.at) }, [query.topic, query.at, query.here])
  const send = () => {
    if (!msg.trim()) return
    dispatch({ type: 'supportSend', topic, message: msg.trim(), route: attach ? at || '/settings/support' : null })
    setMsg(''); setSent(true); notify('Sent. Reply via Slack or Telegram.')
  }
  const list = state.support || []
  return (
    <>
      <section className="card prefs">
        <div className="row gap8"><h4 className="sub flush grow">Contact support</h4></div>
        {sent && <p className="ok-line row gap8 mt8" role="status"><Icon name="checkCircle" />Sent. Reply via Slack or Telegram.<small className="faint">Simulated</small></p>}
        <label className="pref-field mt12"><span className="small muted">Topic</span><Select className="input select" value={topic} onChange={e => setTopic(e.target.value)}>{SUPPORT_TOPICS.map(t => <option key={t}>{t}</option>)}</Select></label>
        <label className="pref-field mt12"><span className="small muted">What happened?</span><textarea className="input" rows={4} value={msg} maxLength={2000} placeholder="A few words" onChange={e => { setMsg(e.target.value); setSent(false) }} /></label>
        <label className="row gap8 pref-check mt12"><input type="checkbox" checked={attach} onChange={e => setAttach(e.target.checked)} />Attach this page{named ? `: ${named}` : ''}</label>
        <div className="row gap8 mt16"><span className="grow" /><button className="btn primary" disabled={!msg.trim()} onClick={send}><Icon name="send" />Send</button></div>
      </section>
      <section className="card">
        <h4 className="sub">Your requests</h4>
        {!list.length ? <Empty icon="help" title="No requests yet" /> : list.map(t => (
          <div key={t.id} className="tr row top gap12">
            <span className="grow min-width-0"><b>{t.topic}</b><small className="muted clamp2">{t.message}</small><small className="faint">{dayMonth(t.createdAt)}, {fmtClock(t.createdAt)}{pageName(t.route) ? ` · ${pageName(t.route)}` : ''}</small></span>
            <span className="status running">Sent</span>
          </div>
        ))}
      </section>
    </>
  )
}
