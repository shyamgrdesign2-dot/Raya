import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { CHANNELS, linkedChannels, prefsOf, reachLabel } from '../account'
import { capText, sendCap, sendingOf } from './Sending'
import { billingOf, creditsOf, fmtCredits, lowOnCredits, planOf, usageOf } from '../billing'
import { memoryItems } from '../memory'
import { maskedCount } from '../safety'
import { conflicts, crmName, crmOn, syncOf } from '../crmSync'
import { adminOf, envOf, isAdmin, paused, roster, sfOn } from '../admin'
import { ADMIN_NAV } from '../pages/Admin'

/* The Settings nav and its rows' values. Moved from pages/Settings.jsx (23 Oct 2026, performance pass): the sidebar shows the nav on
   every Settings route, so it must not pull in the whole Settings page and the 7 pages it imports. Settings.jsx re-exports TITLE. */
/* 18 Oct 2026, after Clay's settings: 2 groups, Workspace settings and Account settings, shown in the app's 1 sidebar while you are
   in Settings (SettingsNav). The Salesforce admin group sits between them for admins. Sign-in methods is the Security tab of Account. */
const SETTINGS_NAV = [
  { group: 'Workspace', items: [
    ['workspace', 'orgs', 'Workspace', 'name logo workspace'],
  ] },
  { group: 'Team and approvals', items: [
    ['team', 'personAdd', 'Invite your team', 'invite members team roles admin manager link'],
  ] },
  { group: 'CRM', items: [
    ['capture', 'mail', 'Mail and calendar', 'capture creation rule backsync history metadata do not track domains recording bots skipped'],
    ['data-model', 'record', 'Data model', 'objects fields custom definition autonomy suggest auto pipeline stages'],
    ['trash', 'trash', 'Trash and duplicates', 'deleted restore merge duplicates'],
  ] },
  { group: 'Salesforce admin', admin: true, items: ADMIN_NAV.map(([id, ic, label, sub]) => [id, ic, label, sub]) },
  { group: 'Credits and plan', items: [
    ['plans', 'ribbon', 'Plan', 'pricing upgrade seats'],
    ['billing', 'wallet', 'Credits and usage', 'credits usage top-up auto payment history teammate job'],
  ] },
  { group: 'Me', items: [
    ['profile', 'user', 'Account', 'name email timezone currency picture security sign-in slack telegram reach channel google login'],
    ['notifications', 'bell', 'Notifications', 'quiet hours check-in morning brief reach slack telegram alerts'],
    ['writing', 'edit', 'Writing style', 'tone drafts replies voice'],
    ['memory', 'vault', 'Memory', 'vault what raya knows remembers forget correct export'],
    ['privacy', 'lock', 'Data and privacy', 'delete account masking policy download my data'],
  ] },
]

/* Seven sections, named by the job (23 Oct 2026, first principles review). The nav shows these. Inside a section, its pages
   show as tabs. Every page keeps its route, so old links still open it. adminPages are shown to admins only. */
const SECTIONS = [
  { id: 'workspace', label: 'Workspace', icon: 'orgs', pages: ['workspace'] },
  { id: 'people', label: 'People and approvals', icon: 'personAdd', pages: ['team', 'rules', 'pause'], adminPages: ['rules', 'pause'] },
  // Connections left Settings on 24 Oct 2026: apps connect in Agents > Connectors, the 1 place. #/settings/connectors redirects there.
  { id: 'crm', label: 'CRM setup', icon: 'record', pages: ['capture', 'data-model', 'mapping', 'org', 'access', 'trace', 'trash'], adminPages: ['mapping', 'org', 'access', 'trace'] },
  { id: 'plan', label: 'Plan and credits', icon: 'ribbon', pages: ['plans', 'billing'] },
  { id: 'account', label: 'Account', icon: 'user', pages: ['profile', 'notifications', 'writing'] },
  { id: 'data', label: 'Your data', icon: 'lock', pages: ['memory', 'privacy', 'audit'], adminPages: ['audit'] },
]
// The section a page belongs to, and the pages a person may open inside it (admin pages only for admins).
export const sectionOf = page => SECTIONS.find(x => x.pages.includes(page)) || null
export const visiblePages = (state, sec) => sec.pages.filter(p => !(sec.adminPages || []).includes(p) || isAdmin(state))
// Reachable by link, not listed. Sending and CRM sync are hidden until a real mail provider and CRM connection exist (23 Oct 2026):
// the links from Sequences and Settings still open them. Sign-in methods is the Security tab of Account; Support is the sidebar's Help.
const HIDDEN = [['connectors', 'connectors', 'Plugins'], ['signin', 'key', 'Sign-in methods'], ['support', 'help', 'Support'], ['sync', 'sync', 'CRM sync'], ['sending', 'send', 'Sending']]
export const pathOf = id => id.startsWith('/') ? id : '/settings/' + id
export const TITLE = Object.fromEntries([...SETTINGS_NAV.flatMap(g => g.items), ...HIDDEN].map(([id, , label]) => [id, label]))
export const ICON = Object.fromEntries([...SETTINGS_NAV.flatMap(g => g.items), ...HIDDEN].map(([id, icon]) => [id, icon]))
export const nOf = (n, w) => `${fmtCredits(n)} ${w}${n === 1 ? '' : 's'}`

/* The current value each row shows, and whether it needs a look (warn). */
function valueOf(state, id) {
  const p = prefsOf(state), A = adminOf(state)
  switch (id) {
    case 'profile': return { v: `${state.user.Name || 'Add your name'} · ${p.timezone}` }
    case 'signin': { const l = [...(state.session?.via === 'google' ? ['Google'] : []), ...linkedChannels(state).map(c => CHANNELS.find(x => x.id === c).label)]; return l.length ? { v: l.join(', ') } : { v: 'Not set up', warn: true } }
    case 'notifications': return { v: `${reachLabel(p.reach)} · check-in ${state.user.raya?.brief?.time || '8:00'}${p.quiet.on ? ' · quiet at night' : ''}` }
    case 'writing': return { v: p.ownTone ? 'In your tone' : 'Plain and neutral' }
    case 'memory': return { v: nOf(memoryItems(state).filter(x => !x.forgottenAt).length, 'thing') }
    case 'team': return { v: nOf(roster(state).length, 'member') }
    case 'connectors': { const c = Object.values(state.conn || {}), bad = c.filter(x => x.status === 'expired').length; return { v: `${c.filter(x => x.status === 'connected').length} connected${bad ? ` · ${bad} not syncing` : ''}`, warn: bad > 0 } }
    case 'sending': { const d = sendingOf(state).domains, c = sendCap(state); return { v: d.length ? `${nOf(d.length, 'domain')} · ${capText(c)}` : c.limit ? capText(c) : 'Not set up' } }
    case 'org': return sfOn(state) ? { v: envOf(state) === 'sandbox' ? 'Sandbox' : 'Production' } : { v: 'Not connected' }
    // Before setup is done, unset access and mapping need a look. After it, the defaults are a real state, not a problem.
    case 'access': return { v: A.accessAt ? 'Custom' : 'Read only (default)', warn: !A.accessAt && !A.setup?.doneAt }
    case 'mapping': return { v: A.mapping?.confirmedAt ? 'Confirmed' : 'Suggested by Raya', warn: !A.mapping?.confirmedAt && !A.setup?.doneAt }
    case 'rules': { const n = Object.keys(A.rules || {}).length; return { v: n ? nOf(n, 'custom rule') : 'Default approvals' } }
    case 'pause': return paused(state) ? { v: 'Writes paused', warn: true } : { v: 'Writes on' }
    case 'audit': return { v: nOf(A.audit.length, 'write') }
    case 'plans': return { v: planOf(state).name }
    case 'sync': { if (!crmOn(state)) return { v: 'No CRM connected' }; const k = conflicts(state).length; return k ? { v: `${crmName(state)} · ${k} to resolve`, warn: true } : { v: `${crmName(state)} · ${syncOf(state).lastAt ? 'synced' : 'not synced yet'}` } }
    case 'billing': { const b = billingOf(state); return { v: `${nOf(creditsOf(state), 'credit')} left${b.autoTopUp?.on ? ' · auto top-up' : ''}`, warn: lowOnCredits(state) } }
    case 'usage': return { v: `${nOf(usageOf(state).total, 'credit')} this month` }
    case 'privacy': { const k = maskedCount(state); return { v: k ? `${k} masked in this browser` : 'Policy and account' } }
    case 'support': { const n = (state.support || []).length; return { v: n ? nOf(n, 'request') : 'Get help' } }
    default: return { v: '' }
  }
}

// The groups a person sees. Not an admin: the Salesforce group becomes 1 row that names who manages it.
export function groupsFor(state) {
  return SETTINGS_NAV.map(g => g.admin && !isAdmin(state) ? { ...g, locked: true, items: [['org', 'lock', 'Salesforce admin', 'salesforce admin org access mapping rules kill switch audit']] } : g)
}
const match = (q, [id, , label, kw]) => !q || (label + ' ' + (kw || '') + ' ' + id).toLowerCase().includes(q.toLowerCase().trim())

/* Settings nav, in the app's sidebar while #/settings is open (components/Shell.jsx Sidebar). Search filters the rows; a dot marks
   one that needs a look. Sign out ends the group, as in Clay. */
export function SettingsNav() {
  const { state, route, go, signOut } = useStore()
  const [q, setQ] = useState('')
  const section = route.parts[1] || 'workspace'
  const cur = sectionOf(section)
  const groups = groupsFor(state)
  const shown = groups.map(g => ({ ...g, items: g.items.filter(it => match(q, it)) })).filter(g => g.items.length)
  return (
    <nav className="nav set-nav" aria-label="Settings">
      <label className="side-find"><Icon name="search" /><input value={q} placeholder="Search settings" aria-label="Search settings" onChange={e => setQ(e.target.value)} /></label>
      {q ? <>
        {shown.map(g => (
          <div key={g.group} className="set-group" role="group" aria-label={g.group}>
            <div className="set-group-heading">{g.group}</div>
            {g.items.map(([id, icon, label]) => <button key={id} className="nav-row" onClick={() => go(pathOf(id))}><Icon name={icon} /><span className="grow truncate">{label}</span></button>)}
          </div>
        ))}
        {!shown.length && <p className="recent-empty">No setting matches.</p>}
      </> : SECTIONS.filter(x => visiblePages(state, x).length).map(x => {
        const first = visiblePages(state, x)[0], on = cur?.id === x.id
        const needs = visiblePages(state, x).some(id => valueOf(state, id).warn)
        return <button key={x.id} className={'nav-row' + (on ? ' on' : '')} aria-current={on ? 'page' : undefined} onClick={() => go(pathOf(first))}>
          <Icon name={x.icon} /><span className="grow truncate">{x.label}</span>{needs && <span className="set-needs-dot" role="img" aria-label="Needs a look" />}
        </button>
      })}
      {!q && <button className="nav-row" onClick={() => signOut()}><Icon name="logout" />Sign out</button>}
    </nav>
  )
}
