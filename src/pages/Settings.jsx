import { createFormRecovery } from '@/lib/persist'
import { flags } from '@/app/flags'
import { useUnsavedChanges } from '@/lib/unsaved'
import { TeamChat } from '../components/TeamChat'
import { TEAM_SETUP_IDS, TeamLists, TeamSetupPage } from './TeamSetup'
import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../icons'
import { CONTACTS, LEADS, SUPPORT_TOPICS } from '../data'
import { useStore } from '../store'
import { Memory } from './Vault'
import { CopyField, PillPicker, Segmented, Select, Tabs } from '../components/ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Icon as RayaIcon } from '@/components/icons'
import { SettingsFrame } from '@/features/settings-wave/settings'
import { SettingsRow, SettingsSection, TextSave, modernSettings, useDraftAction } from '@/features/settings-wave/settings-controls'
import { THEMES, setTheme } from '../theme'
import { useBrowserTheme } from '@/features/settings-wave/use-browser-theme'
import { CHANNELS, INVITE_LIMIT, ZONES, channelOf, invitesLeft, prefsOf } from '../account'
import { CURRENCIES, currencyOf, regionsOf } from '../locale'
import { DataControls, Notifications, SignInCard, WritingStyle } from './Preferences'
// Your voice, learned from edits (Proposed, 18 Oct 2026, after Unify's "Written in your voice").
import VoiceProfile from '../components/VoiceProfile'
import { InviteLinks } from '../components/Invite'
import { CrmSync } from './Platform'
// Email validation through mailguard (19 Oct 2026).
import EmailCheck from '../components/EmailCheck'
import { Sending } from '../components/Sending'
import { Billing, PaymentHistory, Plans, Usage } from './Billing'
import { backOf, creditsOf, lowOnCredits, planOf } from '../billing'
import { dayMonth, fmtClock } from '../time'
// Admin group (Proposed, Salesforce Admin console): sections live in Admin.jsx.
import { AdminSection, AskAdminNote, TeamRoles } from './Admin'
import { ADMIN_IDS } from '@/features/settings-wave/admin-settings-nav'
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
  Object.values(state.conn || {}).filter(c => c.status === 'expired').forEach(c => out.push({ k: 'conn' + c.app, icon: 'sync', text: `${c.app} stopped syncing`, sub: 'Agents using it work from older data.', act: 'Reconnect', to: '/settings/connectors' }))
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
export function Settings({ section, query = {}, embedded = false, onSectionChange }) {
  const { state, go, navigation, setInviteOpen } = useStore()
  const known = section && (TITLE[section] || (modernSettings && ['developers', 'usage'].includes(section)))
  const [addCredits, setAddCredits] = useState(false)
  const [addObject, setAddObject] = useState(false)
  const replace = path => navigation ? navigation.replace(path) : window.location.replace('#' + path)
  useEffect(() => {
    if (embedded) return
    if (!section && !modernSettings) replace('/settings/workspace')
    else if (section === 'signin') replace('/settings/profile?' + new URLSearchParams({ ...query, tab: 'security' }))
    else if (section === 'usage') replace('/settings/billing?' + new URLSearchParams(query))
    else if (section === 'connectors') replace('/connectors' + (Object.keys(query).length ? '?' + new URLSearchParams(query) : ''))
    else if (section && !known) replace(modernSettings ? '/settings' : '/settings/workspace')
  }, [section, embedded, known, query.cat, query.tab])
  if (!section && modernSettings) return <SettingsFrame />
  if (!known || ['signin', 'usage', 'connectors'].includes(section)) return modernSettings ? <SettingsFrame /> : null
  const body = section === 'workspace' ? <WorkspaceSettings embedded={embedded} /> : section === 'profile' ? <Account tab={query.tab} embedded={embedded} /> : section === 'memory' ? <Memory /> : section === 'team' ? <Team /> : TEAM_SETUP_IDS.includes(section) ? <TeamSetupPage id={section} />
    : section === 'sync' ? <CrmSync />
    : section === 'data-model' ? <DataModel query={query} openAdd={addObject} onAddClose={() => setAddObject(false)} /> : section === 'capture' ? <Capture /> : section === 'developers' ? (isAdmin(state) ? <Developers /> : <AskAdminNote />) : section === 'trash' ? <Trash />
    : section === 'sending' ? <><Sending /><EmailCheck /></> : section === 'notifications' ? <Notifications /> : section === 'writing' ? <><WritingStyle /><VoiceProfile /></> : section === 'plans' ? <Plans query={query} /> : section === 'billing' ? <><Billing query={query} openAdd={addCredits} onAddClose={() => setAddCredits(false)} /><Usage embedded query={query} /><PaymentHistory /></>
    : section === 'privacy' ? <DataControls /> : ADMIN_IDS.includes(section) ? <AdminSection id={section} /> : <Support query={query} />
  if (modernSettings) {
    const primary = section === 'team' ? { id: 'invite', label: 'Invite', icon: 'personAdd', variant: 'solid', onSelect: () => setInviteOpen(true) }
      : section === 'billing' ? { id: 'add-credits', label: 'Add credits', icon: 'add', variant: 'solid', onSelect: () => setAddCredits(true) }
      : section === 'data-model' && !query.object ? { id: 'new-object', label: 'New object', icon: 'add', variant: 'solid', onSelect: () => setAddObject(true) }
      : undefined
    const actions = section === 'data-model' && !query.object
      ? [{ id: 'describe', label: 'Build from a description', icon: 'ai-mark', variant: 'tonal', theme: 'ai', onSelect: () => go('/build') }]
      : undefined
    return <SettingsFrame section={section} embedded={embedded} primary={primary} actions={actions}>{body}</SettingsFrame>
  }
  const sec = sectionOf(section), tabs = sec && visiblePages(state, sec).length > 1 ? visiblePages(state, sec) : null
  const tabsEl = tabs && <Tabs tabs={tabs.map(id => ({ id, label: TITLE[id] }))} value={section} onChange={id => onSectionChange ? onSectionChange(id) : go(pathOf(id))} className="settings-tabs" />
  const H1 = { workspace: 'Workspace settings', profile: 'Your profile' }
  if (embedded) return <div data-embedded-settings="">
    <h3>{TITLE[section]}</h3>
    {tabsEl}
    {body}
  </div>
  return (
    <div className="set-page">
      {/* Top bar, as in Clay: back, Settings > this page, then Upgrade and Help on the right. */}
      <header className="set-top">
        <button className="icon-button set-back" aria-label="Back" title={backOf(query) ? `Back to ${backOf(query).label}` : "Back to where you were"} onClick={() => go(backOf(query)?.to || backTo())}><Icon name="left" /></button>
        <nav className="set-crumbs" aria-label="Breadcrumb"><span className="row gap6"><Icon name="gear" />Settings</span><Icon name="right" className="faint" /><span className="row gap6" aria-current="page"><Icon name={sec ? sec.icon : (ICON[section] || 'gear')} />{sec ? sec.label : TITLE[section]}</span></nav>
        {/* Phones: the sidebar hides, so the sections are a dropdown here. */}
        <span className="settings-picker-mobile"><Select prefix="Settings" aria-label="Settings section" value={section} onChange={e => go(pathOf(e.target.value))}>{groupsFor(state).flatMap(g => g.items).map(([id, , label]) => <option key={id} value={id}>{label}</option>)}</Select></span>
        <span className="grow" />
        {/* No Upgrade here (8 Nov 2026): it put a 2nd green button on every settings page, beside Save. The sidebar has Upgrade. */}
      </header>
      <div className={'set-main min-width-0' + (!SET_NARROW.includes(section) ? ' set-wide' : '')}>
        {/* Every page: the section's name, its tabs, then the page, with no 2nd heading (8 Nov 2026). Was a heading above the tabs on
            Account and below them on Plan and credits, each repeating the tab's name. */}
        <div className="stack16"><h1 className="set-h1">{sec ? sec.label : (H1[section] || TITLE[section])}</h1>{tabsEl}{body}</div>
      </div>
    </div>
  )
}

/* A Clay-style field: label, 1 line on what it is, an input with a leading icon. */
// required: a red * after the label (read as "required" by screen readers).
function Field({ label, hint, icon, required, children }) {
  return <label className="set-field"><b>{label}{required && <span className="set-required" aria-label="required">*</span>}</b>{hint && <small className="muted">{hint}</small>}<span className="set-input">{icon && <Icon name={icon} />}{children}</span></label>
}
// A picture (8 Nov 2026, compact): 40px, Upload, and an icon-only Delete that shows only when there is a picture. It sits inside its
// section's body. The image is kept small, as a data URL in this browser.
function PictureRow({ src, initials, onPick, onDelete, square, label = 'picture' }) {
  const { notify } = useStore()
  const picker = useRef(null)
  const pick = e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (!/^image\//.test(f.type)) return notify('Pick an image file.'); if (f.size > 400 * 1024) return notify('Pick an image under 400 KB.'); const r = new FileReader(); r.onload = () => onPick(r.result); r.readAsDataURL(f) }
  return (
    <div className="set-pic-row">
      {src ? <img className={'set-avatar' + (square ? ' square' : '')} src={src} alt="" /> : <span className={'set-avatar' + (square ? ' square' : '')} aria-hidden="true">{initials}</span>}
      {modernSettings ? <>
        <input ref={picker} type="file" accept="image/*" hidden onChange={pick} />
        <Button type="button" variant="outline" size="sm" onClick={() => picker.current?.click()}><RayaIcon name="upload" size="sm" />Upload {label}</Button>
        {src && <Button type="button" size="icon-sm" variant="ghost" aria-label={`Delete ${label}`} title={`Delete ${label}`} onClick={onDelete}><RayaIcon name="trash" size="sm" /></Button>}
      </> : <>
        <label className="btn sm"><input type="file" accept="image/*" hidden onChange={pick} /><Icon name="upload" />Upload {label}</label>
        {src && <button className="icon-button" aria-label={`Delete ${label}`} title={`Delete ${label}`} onClick={onDelete}><Icon name="trash" /></button>}
      </>}
    </div>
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
  return <SettingsSection id="set-setup-h" title={left ? 'Set up Raya' : 'Raya is set up'} why={left ? `${steps.length - left} of ${steps.length} done.` : 'Every step is done.'}>
    {steps.map(x => <div key={x.label} className="set-line"><Icon name={x.done ? 'checkCircle' : 'info'} className={x.done ? 'ok' : 'muted'} /><span className="grow min-width-0"><b>{x.label}</b>{x.note && !x.done && <small className="muted block">{x.note}</small>}</span>{!x.done && <button className="btn sm" onClick={() => go(pathOf(x.to))}>{x.act}</button>}</div>)}
  </SettingsSection>
}
function WorkspaceSettings({ embedded }) {
  const { state, dispatch, notify } = useStore()
  const ws = { name: ((state.user.Name || 'Your').split(' ')[0]) + "'s workspace", billingEmail: state.user.Email || '', logo: null, ...(state.workspace || {}) }
  const [f, setF] = useState({ name: ws.name, billingEmail: ws.billingEmail })
  const put = (patch, message) => {
    dispatch(modernSettings ? { type: 'workspacePatch', patch } : { type: 'set', key: 'workspace', value: { ...(state.workspace || {}), ...patch } })
    if (message) notify(message)
  }
  const dirty = f.name.trim() !== ws.name || f.billingEmail.trim() !== ws.billingEmail
  const emailOk = /^\S+@\S+\.\S+$/.test(f.billingEmail.trim())
  const ok = !!f.name.trim() && emailOk
  const needs = needsOf(state)
  const discard = () => setF({ name: ws.name, billingEmail: ws.billingEmail })
  const save = () => {
    if (!dirty || !ok) return false
    const patch = { name: f.name.trim(), billingEmail: f.billingEmail.trim() }
    put(patch, 'Workspace saved')
    setF(patch)
    return true
  }
  useDraftAction({ id: 'workspace', dirty, ok, save, discard })
  useUnsavedChanges(embedded ? 'drawer-workspace' : 'workspace-identity', embedded || modernSettings ? {
    label: 'Workspace', scope: embedded ? 'overlay:workspace-settings' : 'page', dirty: () => dirty, discard, save,
    invalidFields: Number(!f.name.trim()) + Number(!emailOk),
  } : null)
  if (modernSettings) return <>
    <SettingsSection id="set-ws" title="Workspace identity">
      <SettingsRow label="Workspace picture">
        <PictureRow square label="workspace picture" src={ws.logo} initials={initialsOf(ws.name)} onPick={logo => put({ logo }, 'Workspace picture updated')} onDelete={() => put({ logo: null }, 'Workspace picture removed')} />
      </SettingsRow>
      <SettingsRow label="Workspace name" htmlFor="workspace-name">
        <Input id="workspace-name" value={f.name} required onChange={e => setF({ ...f, name: e.target.value })}
          aria-invalid={!f.name.trim() || undefined} aria-describedby={!f.name.trim() ? 'workspace-name-error' : undefined} />
        {!f.name.trim() && <small data-setting-error="" role="alert" id="workspace-name-error">Add a workspace name.</small>}
      </SettingsRow>
      <SettingsRow label="Billing email" hint="Raya sends receipts here." htmlFor="billing-email">
        <Input id="billing-email" type="email" autoComplete="email" required value={f.billingEmail} onChange={e => setF({ ...f, billingEmail: e.target.value })}
          aria-invalid={!emailOk || undefined} aria-describedby={!emailOk ? 'billing-email-error' : undefined} />
        {!emailOk && <small data-setting-error="" role="alert" id="billing-email-error">Add a valid billing email.</small>}
      </SettingsRow>
      <SettingsRow label="Your user ID" hint="Support may ask for this." inline><CopyField label="Your user ID" value={state.user.Id} notify={notify} /></SettingsRow>
    </SettingsSection>
    <WorkspaceLocale embedded={embedded} />
  </>
  return (
    <>
      <SetupSteps />
      {needs.length > 0 && <section className="set-needs" aria-label="Needs you">{needs.map(n => <div key={n.k} className="row gap12 wrap"><Icon name={n.icon} className="warn" /><span className="grow min-width-0"><b>{n.text}</b><small className="muted block">{n.sub}</small></span><button className="btn sm" onClick={() => window.location.assign('#' + n.to)}>{n.act}</button></div>)}</section>}
      <SettingsSection id="set-ws" title="Workspace" why="How your team sees this workspace, and where receipts go."
        action={<TextSave dirty={dirty} ok={ok} onSave={() => put({ name: f.name.trim(), billingEmail: f.billingEmail.trim() }, 'Workspace saved')} onDiscard={() => setF({ name: ws.name, billingEmail: ws.billingEmail })} />}>
        <PictureRow square label="workspace picture" src={ws.logo} initials={initialsOf(ws.name)} onPick={logo => put({ logo }, 'Workspace picture updated')} onDelete={() => put({ logo: null }, 'Workspace picture removed')} />
        <div className="set-block-grid">
          <Field label="Workspace name" icon="orgs" required><input value={f.name} onChange={e => setF({ ...f, name: e.target.value })} aria-label="Workspace name" aria-invalid={!f.name.trim() || undefined} /></Field>
          <Field label="Billing email" icon="mail" required><input type="email" autoComplete="email" value={f.billingEmail} onChange={e => setF({ ...f, billingEmail: e.target.value })} aria-label="Billing email" aria-invalid={!/^\S+@\S+\.\S+$/.test(f.billingEmail.trim()) || undefined} /></Field>
        </div>
        {!ok && <small className="bad block" role="alert">{!f.name.trim() ? 'Add a workspace name.' : 'Add a valid billing email.'}</small>}
        <CopyField label="Your user ID" hint="Support asks for this." value={state.user.Id} notify={notify} />
      </SettingsSection>
      <WorkspaceLocale embedded={embedded} />
    </>
  )
}

/* Currency and regions (9 Nov 2026, Mothi: "admin should configure this in settings"). The workspace's currency for every deal amount,
   event cost and answer, and the regions Events uses: a region holds the places a rep can reach, so a new event's city picks its region
   and the invite list finds people who live there. Admins edit; members read. Stored in state.workspace (locale.js reads it). */
const placesIn = regions => regions.flatMap(r => r.places.map(x => x.trim().toLowerCase()))
function WorkspaceLocale({ embedded }) {
  const { state, dispatch, notify } = useStore()
  const admin = isAdmin(state)
  const saved = { currency: currencyOf(state), regions: regionsOf(state).map(r => ({ name: r.name, places: [...r.places] })) }
  const [f, setF] = useState(saved)
  // Cities where people in the CRM live that no region covers yet: offered as pills, so regions match the data.
  const covered = new Set(placesIn(f.regions))
  const cities = [...new Set([...CONTACTS, ...LEADS].map(p => p.MailingCity || p.City).filter(Boolean))].filter(c => !covered.has(c.toLowerCase())).sort()
  const dirty = JSON.stringify(modernSettings ? f.regions : f) !== JSON.stringify(modernSettings ? saved.regions : saved)
  const names = f.regions.map(r => r.name.trim().toLowerCase())
  const bad = f.regions.findIndex((r, i) => !r.name.trim() || names.indexOf(r.name.trim().toLowerCase()) !== i)
  const ok = bad < 0
  const setRegion = (i, patch) => setF(x => ({ ...x, regions: x.regions.map((r, j) => j === i ? { ...r, ...patch } : r) }))
  const save = () => {
    const regions = f.regions.map(r => ({ name: r.name.trim(), places: r.places }))
    if (!ok) return false
    if (modernSettings) {
      dispatch({ type: 'workspacePatch', patch: { regions } })
      setF(value => ({ ...value, regions }))
      notify('Regions saved')
    } else {
      dispatch({ type: 'set', key: 'workspace', value: { ...(state.workspace || {}), currency: f.currency, regions } })
      notify('Currency and regions saved')
    }
    return true
  }
  const discard = () => setF(saved)
  useDraftAction({ id: 'workspace-locale', dirty: admin && dirty, ok, save, discard })
  useUnsavedChanges(embedded ? 'drawer-workspace-locale' : 'workspace-locale', flags.shell && admin ? {
    label: 'Currency and regions',
    scope: embedded ? 'overlay:workspace-settings' : 'page',
    dirty: () => dirty,
    discard,
    save,
    invalidFields: Number(!ok),
  } : null)
  if (modernSettings) {
    const selectCurrency = value => {
      const old = saved.currency
      dispatch({ type: 'workspacePatch', patch: { currency: value } })
      notify(`Workspace currency is now ${value}`, { label: 'Undo', onClick: () => {
        dispatch({ type: 'workspacePatch', patch: { currency: old } })
        notify('Currency change undone')
      } })
    }
    return <SettingsSection id="set-locale" title="Currency and regions" why={!admin ? 'Your workspace admin sets the currency and regions.' : undefined}>
      <SettingsRow label="Currency" htmlFor="workspace-currency" hint="For deal amounts, event costs and Raya’s answers." inline>
        <Select id="workspace-currency" className="input select" aria-label="Currency" value={saved.currency} disabled={!admin} onChange={e => selectCurrency(e.target.value)}>
          {CURRENCIES.map(c => <option key={c}>{c}</option>)}
        </Select>
      </SettingsRow>
      <SettingsRow label="Regions" hint="Raya uses these cities to find people to invite to an event.">
        <ul className="locale-regions">{f.regions.map((r, i) => <li key={i} className="locale-region">
          <Input aria-label={`Region ${i + 1} name`} placeholder="Region" value={r.name} disabled={!admin}
            aria-invalid={i === bad || undefined} aria-describedby={i === bad ? 'regions-error' : undefined}
            onChange={e => setRegion(i, { name: e.target.value })} />
          <span><PillPicker values={r.places} disabled={!admin} limit={20} placeholder="Type a city, then Enter" suggest={cities}
            onChange={places => setRegion(i, { places })} /></span>
          {admin && <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${r.name || 'region'}`}
            onClick={() => setF(x => ({ ...x, regions: x.regions.filter((_, j) => j !== i) }))}><RayaIcon name="trash" size="sm" /></Button>}
        </li>)}</ul>
        {admin && <Button type="button" variant="outline" size="sm" onClick={() => setF(x => ({ ...x, regions: [...x.regions, { name: '', places: [] }] }))}>
          <RayaIcon name="add" size="sm" />Add region
        </Button>}
        {!ok && <small data-setting-error="" id="regions-error" role="alert">Each region needs its own name.</small>}
      </SettingsRow>
    </SettingsSection>
  }
  return (
    <SettingsSection id="set-locale" title="Currency and regions" why={admin ? 'Deal amounts and event costs show in this currency. Regions group the places your reps can reach.' : 'Set by an admin. Deal amounts and event costs show in this currency.'}
      action={admin ? <TextSave dirty={dirty} ok={ok} onSave={save} onDiscard={discard} /> : null}>
      <label className="set-field"><b>Currency</b><small className="muted">For deal amounts, event costs and Raya's answers. Raya's own plans are billed in USD.</small>
        <Select className="input select" aria-label="Currency" value={f.currency} disabled={!admin} onChange={e => setF({ ...f, currency: e.target.value })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</Select></label>
      <div className="set-field"><b>Regions</b><small className="muted">A new event picks its region from its city. Raya invites people who live in the event's region.</small>
        <ul className="locale-regions">{f.regions.map((r, i) => (
          <li key={i} className="locale-region">
            <input className="input" aria-label={`Region ${i + 1} name`} placeholder="Region" value={r.name} disabled={!admin} aria-invalid={i === bad || undefined} onChange={e => setRegion(i, { name: e.target.value })} />
            <span className="grow min-width-0"><PillPicker values={r.places} disabled={!admin} limit={20} placeholder="Type a city, then Enter" suggest={cities}
              onChange={places => setRegion(i, { places })} /></span>
            {admin && <button className="icon-button" aria-label={`Remove ${r.name || 'region'}`} onClick={() => setF(x => ({ ...x, regions: x.regions.filter((_, j) => j !== i) }))}><Icon name="trash" /></button>}
          </li>))}</ul>
        {admin && <button className="btn sm locale-add" onClick={() => setF(x => ({ ...x, regions: [...x.regions, { name: '', places: [] }] }))}><Icon name="plus" />Add region</button>}
        {!ok && <small className="bad block" role="alert">Each region needs its own name.</small>}
      </div>
    </SettingsSection>
  )
}

/* Account (8 Nov 2026): 1 page, no sub-tabs. Your details, then how you sign in. Where Raya reaches you moved to Notifications, next to
   "Reach me first on" (both are how Raya contacts you). Old ?tab=reach links land there. Name and email are identity, so Save is explicit. */
/* Appearance (10 Nov 2026): light, dark, or follow the computer. Yours alone and kept in this browser, so it sits in Your profile,
   not Workspace settings. Saves on change; the page repaints at once. */
function Appearance() {
  const { notify } = useStore()
  const v = useBrowserTheme()
  const pick = theme => {
    const old = v
    if (theme === old) return
    setTheme(theme)
    notify(theme === 'system' ? 'Raya follows your computer' : `${theme === 'dark' ? 'Dark' : 'Light'} mode is on`,
      modernSettings ? { label: 'Undo', onClick: () => setTheme(old) } : undefined)
  }
  const control = <Segmented label="Appearance" value={v} onChange={pick} opts={THEMES.map(([id, label]) => ({ id, label }))} />
  return modernSettings
    ? <SettingsSection id="set-appearance" title="Appearance"><SettingsRow label="Color mode" hint="Sets the appearance in this browser." inline>{control}</SettingsRow></SettingsSection>
    : <SettingsSection id="set-appearance" title="Appearance" why="Light, dark, or the same as your computer. Only you see this, in this browser." action={control} />
}

function Account({ tab, embedded }) {
  const { go, navigation } = useStore()
  useEffect(() => {
    if (tab === 'reach') {
      if (modernSettings && navigation) navigation.replace('/settings/notifications')
      else go('/settings/notifications')
    }
    if (modernSettings && tab === 'security') {
      const frame = requestAnimationFrame(() => document.getElementById('set-signin')?.scrollIntoView({ block: 'start' }))
      return () => cancelAnimationFrame(frame)
    }
  }, [tab])
  return <><Profile embedded={embedded} /><Appearance /><SignInCard />
    {/* Account deletion was a whole card to say it lives elsewhere: 1 line now, at the foot of the page. */}
    <p className="muted small">To delete your account, go to <button className="link-button" onClick={() => go('/settings/privacy')}>Your data</button>.</p></>
}

function Profile({ embedded }) {
  const { state, dispatch, notify } = useStore()
  const p = prefsOf(state)
  // Currency moved to the workspace (Currency and regions, 9 Nov 2026): it was personal here and nothing used it.
  const saved = { name: state.user.Name || '', email: state.user.Email || '', timezone: p.timezone }
  const recovery = useMemo(() => {
    if (!flags.shell || !state.user.Id) return null
    try {
      return createFormRecovery({ userId: state.user.Id, formKey: 'profile', recordId: state.user.Id, fields: ['name', 'email', 'timezone'] })
    } catch {
      return null
    }
  }, [state.user.Id])
  const baselineAt = p.savedAt || new Date(0).toISOString()
  const [restored, setRestored] = useState(() => {
    try { return recovery?.read(baselineAt) ?? null } catch { return null }
  })
  const [f, setF] = useState(() => restored && !restored.stale ? { ...saved, ...restored.data } : saved)
  const set = patch => {
    const next = { ...f, ...patch }
    setF(next)
    try {
      const clean = next.name.trim() === saved.name && next.email.trim() === saved.email && next.timezone === saved.timezone
      if (clean) recovery?.clear()
      else recovery?.write(next, { baselineAt, route: '/settings/profile', label: 'Profile' })
    } catch {}
  }
  const dirty = f.name.trim() !== saved.name || f.email.trim() !== saved.email || f.timezone !== saved.timezone
  const emailOk = /^\S+@\S+\.\S+$/.test(f.email.trim())
  const valid = f.name.trim() && emailOk
  const save = () => {
    if (!dirty || !valid) return false
    const normalized = { name: f.name.trim(), email: f.email.trim(), timezone: f.timezone }
    dispatch({ type: 'profileSave', ...normalized })
    setF(normalized)
    setRestored(null)
    try { recovery?.clear() } catch {}
    notify('Profile saved')
    return true
  }
  const discard = () => {
    setF(saved)
    setRestored(null)
    try { recovery?.clear() } catch {}
  }
  useDraftAction({ id: 'profile', dirty, ok: !!valid, save, discard })
  useUnsavedChanges(embedded ? 'drawer-profile' : 'profile', flags.shell ? {
    label: 'Profile',
    scope: embedded ? 'overlay:workspace-settings' : 'page',
    dirty: () => f.name.trim() !== saved.name || f.email.trim() !== saved.email || f.timezone !== saved.timezone,
    discard,
    save,
    invalidFields: Number(!f.name.trim()) + Number(!emailOk),
  } : null)
  const recoveryStrip = restored && <div data-shell-recovery="" role="status">
        <span>{restored.stale ? 'These unsaved changes are older than your current profile.' : 'Unsaved changes restored.'}</span>
        {restored.stale && <button className="link-button" onClick={() => {
          set(restored.data)
          setRestored({ ...restored, stale: false })
        }}>Restore</button>}
        <button className="link-button" onClick={discard}>Discard</button>
      </div>
  const picture = <PictureRow label="picture" src={state.avatar} initials={initialsOf(f.name)} onPick={v => { dispatch({ type: 'set', key: 'avatar', value: v }); notify('Picture updated') }} onDelete={() => { dispatch({ type: 'set', key: 'avatar', value: null }); notify('Picture removed') }} />
  if (modernSettings) return <SettingsSection id="set-profile" title="Your details">
    {recoveryStrip}
    <SettingsRow label="Picture">{picture}</SettingsRow>
    <SettingsRow label="Name" hint="Teammates and prospects see this name." htmlFor="profile-name">
      <Input id="profile-name" autoComplete="name" value={f.name} required aria-invalid={!f.name.trim() || undefined}
        aria-describedby={!f.name.trim() ? 'profile-name-error' : undefined} onChange={e => set({ name: e.target.value })} />
      {!f.name.trim() && <small id="profile-name-error" data-setting-error="" role="alert">Add your name.</small>}
    </SettingsRow>
    <SettingsRow label="Email" hint="Use this email to sign in." htmlFor="profile-email">
      <Input id="profile-email" autoComplete="email" type="email" value={f.email} required aria-invalid={!emailOk || undefined}
        aria-describedby={!emailOk ? 'profile-email-error' : undefined} onChange={e => set({ email: e.target.value })} />
      {!emailOk && <small id="profile-email-error" data-setting-error="" role="alert">Add a valid email.</small>}
    </SettingsRow>
    <SettingsRow label="Timezone" hint="For check-ins and quiet hours." htmlFor="profile-timezone" inline>
      <Select id="profile-timezone" aria-label="Timezone" className="input select" value={f.timezone} onChange={e => set({ timezone: e.target.value })}>
        {ZONES().map(z => <option key={z}>{z}</option>)}
      </Select>
    </SettingsRow>
  </SettingsSection>
  return (
    <SettingsSection id="set-profile" title="Your details" why="Teammates and prospects see your name. You sign in with your email."
      action={<TextSave dirty={dirty} ok={!!valid} onSave={save} onDiscard={discard} />}>
      {recoveryStrip}
      {picture}
      <div className="set-block-grid">
        <Field label="Name" icon="user" required><input autoComplete="name" value={f.name} aria-label="Name" aria-invalid={!f.name.trim() || undefined} aria-describedby={!f.name.trim() ? 'profile-err' : undefined} onChange={e => set({ name: e.target.value })} /></Field>
        <Field label="Email" icon="mail" required><input type="email" autoComplete="email" value={f.email} aria-label="Email" aria-invalid={!emailOk || undefined} aria-describedby={!emailOk ? 'profile-err' : undefined} onChange={e => set({ email: e.target.value })} /></Field>
        <label className="set-field"><b>Timezone</b><small className="muted">For check-ins and quiet hours.</small><Select className="input select" aria-label="Timezone" value={f.timezone} onChange={e => set({ timezone: e.target.value })}>{ZONES().map(z => <option key={z}>{z}</option>)}</Select></label>
      </div>
      <small id="profile-err" className="bad block" role="alert">{!valid ? (!f.name.trim() ? 'Add your name.' : 'Add a valid email.') : ''}</small>
    </SettingsSection>
  )
}

/* Invite your team (18 Oct 2026: the only place Invite lives; it left the sidebar). Invite by email first, then members with their
   roles, then invite links. */
function Team() {
  const { state, setInviteOpen } = useStore()
  const left = invitesLeft(state)
  // Roles (Proposed): Admin, Manager, Member. Admins change them (Admin.jsx TeamRoles).
  return (
    <>
      {!modernSettings && <SettingsSection id="set-invite" title="Invite by email" why="They see shared jobs and plays. Org facts are for managers and admins."
        action={<button className="btn primary sm" onClick={() => setInviteOpen(true)}><Icon name="personAdd" />Invite</button>} />}
      {!modernSettings && <TeamChat />}
      {modernSettings && <TeamRoles />}
      <TeamLists />
      {!modernSettings && <TeamRoles />}
      <SettingsSection id="set-links" title="Invite links" why={<>Each link adds 1 person as a Member. {left ? <><strong data-emph="">{left} left</strong>.</> : <><strong data-emph="">All {INVITE_LIMIT} used</strong>. Revoke 1 to add.</>}</>}><div data-settings-body-spacing={modernSettings || undefined}><InviteLinks bare /></div></SettingsSection>
    </>
  )
}

// A page's name, not its path: 'Opportunities' for /opportunities (billing.js backOf names). '' when it has none.
const pageName = r => { const l = r && backOf({ from: 'user_menu', back: r })?.label; return l && l !== 'where you were' ? l : '' }
/* Where Support was opened from. ?at= (Report a problem) and ?here= (Help) can wrap another Support link when Help is pressed on this
   page; unwrap to the page the person was really on, and keep the topic it carried (9 Nov 2026). */
function supportOrigin(query) {
  let at = query.at || query.here || '', topic = query.topic || '', reported = !!query.at
  for (let i = 0; i < 5 && at.startsWith('/settings/support'); i++) {
    const q = Object.fromEntries(new URLSearchParams(at.split('?')[1] || ''))
    topic = topic || q.topic || ''; reported = reported || !!q.at; at = q.at || q.here || ''
  }
  return { at, topic, reported }
}
/* Support (Demo): a short request saved in this browser. Nothing is sent anywhere. ?topic= and ?at= prefill it (Report a problem). */
function Support({ query }) {
  const { state, dispatch, notify } = useStore()
  // at: attach by default (Report a problem). here: offered, not ticked (Help > Contact support).
  const origin = supportOrigin(query)
  const at = origin.at
  const named = pageName(at)
  const [topic, setTopic] = useState(SUPPORT_TOPICS.includes(origin.topic) ? origin.topic : 'Other')
  const [msg, setMsg] = useState('')
  const [attach, setAttach] = useState(origin.reported && !!at)
  const [sent, setSent] = useState(false)
  useEffect(() => { if (SUPPORT_TOPICS.includes(origin.topic)) setTopic(origin.topic); setAttach(origin.reported && !!origin.at) }, [query.topic, query.at, query.here])
  const send = () => {
    if (!msg.trim()) return
    dispatch({ type: 'supportSend', topic, message: msg.trim(), route: attach ? at || '/settings/support' : null })
    setMsg(''); setSent(true); notify('Sent. Reply via Slack or Telegram.')
  }
  const list = state.support || []
  return (
    <>
      {/* Reach us directly (8 Dec 2026, user): an email and a phone line beside the form. Sample contact details for the prototype. */}
      <section className="card support-direct" aria-label="Reach us directly">
        <h4 className="sub flush">Reach us directly</h4>
        <div className="support-direct-grid">
          <a className="support-direct-item" href="mailto:support@raya.ai"><span className="support-direct-icon"><Icon name="mail" /></span><span><b>support@raya.ai</b><small>We reply within 1 business day</small></span></a>
          <a className="support-direct-item" href="tel:+919876543210"><span className="support-direct-icon"><Icon name="call" /></span><span><b>+91 98765 43210</b><small>Mon to Fri, 9 am to 7 pm IST</small></span></a>
        </div>
      </section>
      <section className="card prefs">
        <div className="row gap8"><h4 className="sub flush grow">Contact support</h4></div>
        {sent && <p className="ok-line row gap8 mt8" role="status"><Icon name="checkCircle" />Sent. Reply via Slack or Telegram.<small className="faint">Simulated</small></p>}
        <label className="pref-field mt12"><span className="small muted">Topic</span><Select className="input select" value={topic} onChange={e => setTopic(e.target.value)}>{SUPPORT_TOPICS.map(t => <option key={t}>{t}</option>)}</Select></label>
        <label className="pref-field mt12"><span className="small muted">What happened?</span><textarea className="input" rows={4} value={msg} maxLength={2000} placeholder="A few words" onChange={e => { setMsg(e.target.value); setSent(false) }} /></label>
        <div className="support-actions mt12">
          {at && <label className="row gap8 pref-check"><input type="checkbox" checked={attach} onChange={e => setAttach(e.target.checked)} />Attach the page you were on{named ? `: ${named}` : ''}</label>}
          <span className="grow" /><button className="btn primary" disabled={!msg.trim()} onClick={send}><Icon name="send" />Send</button>
        </div>
      </section>
      <section className="card">
        <h4 className="sub">Your requests</h4>
        {!list.length ? <p className="muted small">Nothing sent yet. What you send shows here.</p> : list.map(t => (
          <div key={t.id} className="tr row top gap12">
            <span className="grow min-width-0"><b>{t.topic}</b><small className="muted clamp2">{t.message}</small><small className="faint">{dayMonth(t.createdAt)}, {fmtClock(t.createdAt)}{pageName(t.route) ? ` · ${pageName(t.route)}` : ''}</small></span>
            <span className="status running">Sent</span>
          </div>
        ))}
      </section>
    </>
  )
}
