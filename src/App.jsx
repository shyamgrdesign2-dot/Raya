import { SyncDriver, SyncToast } from './components/Sync'
import './data/crmSettings' // custom objects register in crm.js OBJECTS before the first render (9 Nov 2026)
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useStore } from './store'
import { Sidebar, UserMenu, navFor } from './components/Shell'
import { planOf } from './billing'
import Icon from './icons'
import { Menu } from './components/ui'
import { ConnectSheet, DisconnectConfirm } from './components/ConnectSheet'
import { ClearConfirm } from './components/Assist'
import { GlobalSearch, isSearchKey, searchHint } from './components/GlobalSearch'
import { leadsFirst, teamOf, teamPath } from './teammates'
import Face from './components/Face'
import { Chat, Connectors, Home } from './pages/Workspace'
import { journeyById, runById as journeyRunById } from './journey'
import { accountName } from './model'
import { current } from './metrics'
import { remapRoute } from './model'
import { safeNext } from './account'
import { InviteLanding, SignIn } from './pages/Auth'
// Welcome (22 Oct 2026): the first-run setup, full screen, after Start free.
import { TEAMMATE, nameOf } from './teammates'
import { accountById, opportunityById } from './model'
import { threadById } from './handoff'
import { InviteModal } from './components/Invite'
import { AdminBanner } from './pages/Admin'
import { OBJECTS, OBJECT_OF, titleOf } from './crm'
import { hubTabs, listPathOf } from './ia'
import { localRecords } from './crm'
import { removeRecords } from './data/crmViews'
import ModuleTabs from './components/ModuleTabs'
import { TITLE as SETTINGS_TITLE } from './components/SettingsNav'
import { threadsOf } from './handoff'
// Plays and the RFP review table (Proposed, 18 Oct 2026, after Rox GefvL2XtDEI, 82KLSJ1IlEQ). Files lives in Vault.

// Lightfield parity screens (Proposed, 22 Oct 2026): meetings, skills, automations, import. Dashboards removed the same day (below).
import { meetingOf } from './data/meetings'
// Approvals as notifications plus an Activity log (22 Oct 2026, Mothi: no Approvals tab).
import { ActivityPage, ApprovalsDrawer, NotificationsBell } from './components/ReviewTable'
import { AskPill, SideChat } from './components/SideChat'
import { NotFound, PageError, PageSkeleton, RouteHold, RouteProgress, useRouteLoad } from './components/PageGuard'
import { ShortcutSheet, useShortcuts } from './components/Shortcuts'
import { eventOf, sourcedSuggestions } from './data/events'
import { StageGateHost } from './components/Suggestion'
// Unique page titles per view (a11y, WCAG 2.4.2): skill and automation names.
import { skillOf, skillsNow } from './data/skills'
import { autoOf } from './data/automations'
// All chats (22 Oct 2026, chat lifecycle): active and archived chats.
// Sales cycle (22 Oct 2026): days to close, per stage and per deal, before and after Raya.

/* Pages load on first visit (23 Oct 2026, performance pass): 1 chunk each, so Home ships without the other 30 pages. Home, Chat,
   sign-in and the shell stay in the first chunk. pageStyles.js keeps every stylesheet in the first CSS file, in its old order. */
const lazyNamed = (load, ...names) => names.map(n => lazy(() => load().then(m => ({ default: m[n] }))))
const Customers = lazy(() => import('./pages/Customers'))
const [AgentDetail, Agents] = lazyNamed(() => import('./pages/Agents'), 'AgentDetail', 'Agents')
const [AgentChat, NewChat, TeammateChat] = lazyNamed(() => import('./pages/AgentChat'), 'AgentChat', 'NewChat', 'TeammateChat')
const [NewOutbound] = lazyNamed(() => import('./pages/Outbound'), 'NewOutbound')
const [AccountsHub] = lazyNamed(() => import('./pages/AccountsHub'), 'AccountsHub')
const [PlaysList, PlayPage, RunPage] = lazyNamed(() => import('./pages/Journeys'), 'JourneyList', 'PlayPage', 'RunPage')
const [Review] = lazyNamed(() => import('./pages/Review'), 'Review')
const [Brief] = lazyNamed(() => import('./pages/Brief'), 'Brief')
const [OutboundDemo] = lazyNamed(() => import('./pages/Demo'), 'OutboundDemo')
const [Welcome] = lazyNamed(() => import('./pages/Welcome'), 'Welcome')
const [Vault] = lazyNamed(() => import('./pages/Vault'), 'Vault')
const [DeleteAccountModal] = lazyNamed(() => import('./pages/Preferences'), 'DeleteAccountModal')
const [Settings] = lazyNamed(() => import('./pages/Settings'), 'Settings')
const [TeamThread, TeamThreads] = lazyNamed(() => import('./pages/TeamThread'), 'TeamThread', 'TeamThreads')
const [RecordIndex, RecordPage] = lazyNamed(() => import('./pages/Crm'), 'RecordIndex', 'RecordPage')
const [Tasks] = lazyNamed(() => import('./pages/Today'), 'Tasks')
const [PipelineReview] = lazyNamed(() => import('./pages/PipelineReview'), 'PipelineReview')
const [Build] = lazyNamed(() => import('./pages/Build'), 'Build')
const [Events] = lazyNamed(() => import('./pages/Events'), 'Events')
const [Signals] = lazyNamed(() => import('./pages/Signals'), 'Signals')
const [Guide] = lazyNamed(() => import('./pages/Guide'), 'Guide')
const [Plays] = lazyNamed(() => import('./pages/Plays'), 'Plays')
const [Autofill] = lazyNamed(() => import('./pages/Autofill'), 'Autofill')
const [Meetings] = lazyNamed(() => import('./pages/Meetings'), 'Meetings')
const [Skills] = lazyNamed(() => import('./pages/Skills'), 'Skills')
const [Automations] = lazyNamed(() => import('./pages/Automations'), 'Automations')
const [Artifacts] = lazyNamed(() => import('./pages/Artifacts'), 'Artifacts')
const [Import] = lazyNamed(() => import('./pages/Import'), 'Import')
const [Chats] = lazyNamed(() => import('./pages/Chats'), 'Chats')
const [Cycle] = lazyNamed(() => import('./pages/Cycle'), 'Cycle')
const [Tokens] = lazyNamed(() => import('./pages/Tokens'), 'Tokens')

/* Each view's name for document.title and the route announcer (WCAG 2.4.2, 4.1.3). Unique per view: records add their own name. */
const AGENT_TABS = { marketplace: 'Library', explore: 'Library: agents', jobs: 'Jobs', runs: 'Activity', skills: 'Library: skills', connectors: 'Library: apps', outbound: 'Outbound jobs', inbound: 'Inbound jobs', custom: 'Custom jobs' }
function viewTitle(state, route) {
  const [p0, p1, p2] = route.parts, q = route.query
  if (p0 === 'signin') return q.mode === 'signin' ? 'Sign in' : 'Start free'
  if (p0 === 'welcome') return 'Welcome'
  if (p0 === 'tokens') return 'Design tokens'
  if (p0 === 'invite') return 'Invite'
  if (!p0 || p0 === 'home') return 'Home'
  if (p0 === 'chat') return state.chats.find(c => c.id === p1)?.title || 'New chat'
  if (p0 === 'brief') return 'Morning brief'
  if (p0 === 'review') return 'Review' + (q.tab && q.tab !== 'review' ? ': ' + q.tab[0].toUpperCase() + q.tab.slice(1) : '')
  if (p0 === 'agents' && p1 === 'new') return q.kind === 'inbound' ? 'New inbound job' : 'New outbound job'
  if (p0 === 'agents' && p1 === 'a') return 'Job settings'
  if (p0 === 'agents') return AGENT_TABS[p1] ? 'Agents: ' + AGENT_TABS[p1] : 'Agents'
  if (p0 === 'team' && p1 === 'new') return 'New message'
  if (p0 === 'team') return p1 && TEAMMATE[p1] ? nameOf(state, TEAMMATE[p1]) : 'Agents'
  if (p0 === 'team-thread') return p1 === 'new' ? 'New team thread' : p1 ? threadById(state, p1)?.title || 'Team thread' : 'Threads'
  if (p0 === 'accounts') return p1 ? accountById(p1)?.Name || 'Company' : 'Companies'
  if (p0 === 'pipeline') return 'Deals'
  if (p0 === 'events') return p1 ? eventOf(state, p1)?.name || 'Event' : 'Events'
  if (p0 === 'signals') return 'Signals'
  if (p0 === 'connectors') return 'Connectors'
  if (p0 === 'artifacts') return p1 ? (state.published || {})[p1]?.title || 'Artifact' : 'Artifacts'
  if (p0 === 'contacts') return 'People'
  if (p0 === 'get-started') return 'Raya set up'
  if (p0 === 'tasks') return 'Tasks'
  if (p0 === 'pipeline-review') return 'Pipeline review'
  if (p0 === 'build') return 'Build your CRM'
  if (p0 === 'for-review') return 'Approvals'
  if (p0 === 'activity') return 'Activity'
  if (p0 === 'crm') return p2 ? (titleOf(state, OBJECT_OF[p1] || 'deal', p2) || 'Record') + ': ' + OBJECTS[OBJECT_OF[p1] || 'deal'].one.toLowerCase() + ' record' : 'Records: ' + OBJECTS[OBJECT_OF[p1] || 'deal'].label
  if (p0 === 'opportunities') return p1 ? opportunityById(state, p1)?.Name || 'Deal' : 'Deals'
  if (p0 === 'knowledge') return q.tab === 'made' ? 'Knowledge base: Made by Raya' : 'Knowledge base'
  if (p0 === 'settings') return p1 && SETTINGS_TITLE[p1] ? 'Settings: ' + SETTINGS_TITLE[p1] : 'Settings'
  if (p0 === 'demo') return 'Demo'
  if (p0 === 'meetings') return p1 ? meetingOf(p1)?.title || 'Meeting' : 'Meetings'
  if (p0 === 'skills') return p1 === 'new' ? 'New skill' : p1 ? skillOf(skillsNow(), p1)?.name || 'Skill' : 'Skills'
  if (p0 === 'automations') return p1 === 'new' ? 'New automation' : p1 ? autoOf(p1)?.name || 'Automation' : 'Automations'
  if (p0 === 'import') return 'Import'
  if (p0 === 'chats') return 'Threads'
  if (p0 === 'cycle') return 'Sales cycle'
  if (p0 === 'customers') return 'Customers'
  if (p0 === 'setup') return 'Set up your CRM'
  if (p0 === 'journeys') return p1 === 'r' ? (journeyRunById(state, p2) ? accountName(journeyRunById(state, p2).accountId) + ' journey' : 'Journey run') : p1 ? journeyById(state, p1)?.name || 'Journey' : 'Journeys'
  if (p0 === 'plays') return p1 === 'new' ? 'New shared play' : p1 === 'signal-new' ? 'New signal play' : [...(state.plays || []), ...(state.signalPlays || [])].find(x => x.id === p1)?.name || 'Play'
  if (p0 === 'autofill') return (state.autofill?.docs || []).find(x => x.id === p1)?.name || 'Questionnaire'
  return 'Raya'
}

// The mobile nav menu shows what waits in Review under its label, and 'New brief' while a brief is unread.

const KNOWN_ROUTES = new Set(['pipeline-review', 'build', 'home', 'welcome', 'brief', 'review', 'chat', 'agents', 'team-thread', 'team', 'accounts', 'pipeline', 'contacts', 'get-started',
  'today', 'events', 'signals', 'activity', 'crm', 'opportunities', 'knowledge', 'customers', 'setup', 'journeys', 'plays', 'autofill', 'meetings',
  'skills', 'automations', 'connectors', 'artifacts', 'import', 'chats', 'cycle', 'tokens', 'settings',
  // Old links, moved on by the effects in App: never shown as not found.
  'onboarding', 'apps', 'preferences', 'people', 'calls', 'reports', 'dashboards', 'upnext', 'for-review', 'tasks', 'files', 'vault', 'sequences'])

export default function App() {
  const { state, route, go, dispatch, toast, connectReq, closeConnect, inviteOpen, setInviteOpen, dismissToast, holdToast, agentPending, confirmAsk, askFor } = useStore()
  // Collapsed (18 Oct 2026): the sidebar shrinks to an icon strip instead of hiding, so nothing floats over the page. Kept per browser.
  const [collapsed, setCollapsedRaw] = useState(() => { try { return localStorage.getItem('raya_side_mini') === '1' } catch { return false } })
  const setCollapsed = v => { setCollapsedRaw(v); try { localStorage.setItem('raya_side_mini', v ? '1' : '0') } catch {} }
  // Global search: open here, so Cmd K or Ctrl K works on every page, while typing too. Closing puts focus back on what opened it.
  const [searching, setSearching] = useState(false), searchFrom = useRef(null)
  // The approvals drawer: opened by the bell, by openApprovals() from any page, or by an old #/for-review link.
  const [approvals, setApprovals] = useState(false)
  // Deals made before 10 Nov 2026 with New deal lived in the Records store, where search and Home never looked (UX research P0-1).
  // Once, on load, each moves to the deal list with its id kept, so its links still work; then it leaves the store.
  useEffect(() => { const old = localRecords('deal'); if (!old.length) return
    old.forEach(o => dispatch({ type: 'oppCreate', opp: o })); removeRecords('deal', old.map(o => o.Id)) }, [])
  // Sourced by event (9 Nov 2026): when a booth lead's account has an open deal with no event, Raya proposes the event in Approvals.
  const sourceKey = sourcedSuggestions(state).map(x => x.recordId + x.value).join()
  useEffect(() => { sourcedSuggestions(state).forEach(x => dispatch({ type: 'crmSuggest', ...x })) }, [sourceKey])
  useEffect(() => { const h = () => setApprovals(true); window.addEventListener('raya:approvals', h); return () => window.removeEventListener('raya:approvals', h) }, [])
  const openSearch = e => { searchFrom.current = e?.currentTarget instanceof HTMLElement ? e.currentTarget : document.activeElement; setSearching(true) }
  const closeSearch = () => { setSearching(false); const el = searchFrom.current; requestAnimationFrame(() => el?.isConnected && el.focus?.()) }
  useEffect(() => {
    const k = e => { if (!isSearchKey(e)) return; e.preventDefault(); searching ? closeSearch() : openSearch() }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [searching])
  const [p0, p1, p2, p3] = route.parts
  // ? shows the shortcut sheet, G then a letter goes to a page (components/Shortcuts.jsx). The user menu opens the sheet too.
  const keys = useShortcuts()
  useEffect(() => { const h = () => keys.show(); window.addEventListener('raya:shortcuts', h); return () => window.removeEventListener('raya:shortcuts', h) }, [])
  // Cmd or Ctrl+Z (10 Nov 2026, Apple HIG: support the standard undo shortcut) runs the Undo on the toast that is up. In a text field
  // the browser's own undo wins.
  useEffect(() => {
    const h = e => { if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z' || toast?.action?.label !== 'Undo') return
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return
      e.preventDefault(); const run = toast.action.onClick; dismissToast(); run() }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [toast])
  // Title and a polite announcement on every route change. The first load is not announced.
  const title = viewTitle(state, route)
  const [said, setSaid] = useState(''), firstLoad = useRef(true)
  useEffect(() => { document.title = title === 'Raya' ? 'Raya' : title + ' · Raya'; if (firstLoad.current) { firstLoad.current = false; return } setSaid(title) }, [title])
  const announcer = <div id="route-announcer" className="sr-only" aria-live="polite" aria-atomic="true">{said}</div>
  // Each reset opens a new event segment. Keying the page on its start remounts it, so no input from the old run survives.
  const run = current(state.analytics)?.start
  // The setup wizard is gone: a new user starts on Home inside the shell. Old #/onboarding links land there too.
  // Home is where every chat starts, so a bare #/chat (old links) lands there too.
  useEffect(() => { if (!p0 || p0 === 'onboarding' || (p0 === 'chat' && !p1)) go('/home') }, [p0, p1])
  // Apps was renamed Connectors, and Agents > Templates is Agents > Explore. Old links keep their query.
  // 10 Nov 2026: Connectors is its own page (#/connectors). #/apps, #/settings/connectors and #/agents/connectors land there.
  useEffect(() => { if (p0 === 'apps' || (p0 === 'agents' && p1 === 'connectors') || (p0 === 'agents' && p1 === 'marketplace' && route.query.sec === 'connectors')) window.location.replace('#/connectors' + (route.query.cat ? '?cat=' + route.query.cat : '')) }, [p0, p1, route.query.sec])
  // Signal plays are automation templates now (10 Nov 2026). Their list and builder land on the Signals templates.
  useEffect(() => { if (p0 === 'plays' && (p1 === 'signal-new' || (!p1 && route.query.tab === 'signal'))) window.location.replace('#/automations?templates=signals') }, [p0, p1, route.query.tab])
  // Preferences moved into Settings: old links land on Profile.
  useEffect(() => { if (p0 === 'preferences') window.location.replace('#/settings/profile') }, [p0])
  // People became Contacts (19 Oct 2026). Old #/people links land on #/contacts with their query (?q=, ?seg=).
  useEffect(() => { if (p0 === 'people') window.location.replace('#/contacts' + (window.location.hash.includes('?') ? '?' + window.location.hash.split('?')[1] : '')) }, [p0])
  // Recordings were removed (19 Oct 2026). Meetings came back on 22 Oct 2026 (Lightfield parity): #/meetings. Old #/calls links land on it.
  useEffect(() => { if (p0 === 'calls') window.location.replace('#/meetings') }, [p0])
  /* Reports became Dashboards, then Dashboards was removed (Mothi, 22 Oct 2026: the brief, Raya noticed and Up next already bring
     those numbers to you). Old #/reports and #/dashboards links land on Home. */
  /* Pipeline pages folded into Records and Automate (Mothi, 22 Oct 2026). Accounts are companies, Contacts are people, Opportunities are
     deals: same records and ids. The Journeys list lands on Automations; a journey or run link (#/journeys/<id>) still opens. */
  useEffect(() => {
    const id = p1 && p1 !== 'new' ? '/' + p1 : ''
    if (p0 === 'accounts' && p1) window.location.replace('#/crm/companies' + id)
    else if (p0 === 'contacts') window.location.replace('#' + listPathOf('person'))
    else if (p0 === 'opportunities') window.location.replace('#' + (p1 ? '/crm/deals/' + p1 : route.query.o ? '/crm/deals/' + route.query.o : '/pipeline'))
    // 1 list per object (9 Nov 2026, src/ia.js): the old generic list #/crm/<object> opens that object's tab in its module, with its
    // search and view kept. Its record pages (#/crm/<object>/<id>) stay. A custom object in the sidebar keeps #/crm/<id> as its page.
    else if (p0 === 'crm' && !p1) window.location.replace('#/pipeline')
    // An event has 1 page, its Events page (UX research P2-14): the generic record page for events is not used.
    else if (p0 === 'crm' && p1 === 'events' && p2) window.location.replace('#/events/' + p2)
    else if (p0 === 'crm' && p1 && !p2 && OBJECT_OF[p1] && listPathOf(OBJECT_OF[p1]) !== '/crm/' + p1) {
      // The old generic list was a table; Deals opens as a board, so an old deals link asks for the table it used to show.
      const to = listPathOf(OBJECT_OF[p1]), qs = new URLSearchParams({ ...(p1 === 'deals' && !route.query.layout ? { layout: 'table' } : {}), ...route.query }).toString()
      window.location.replace('#' + to + (qs ? (to.includes('?') ? '&' : '?') + qs : ''))
    }
    // 10 Nov 2026 (docs/ia-agents-automations-2026-11-10.md): journeys are agent jobs; #/automations is its own list again.
    else if (p0 === 'journeys' && !p1) window.location.replace('#/agents/jobs')
    else if (p0 === 'agents' && p1 === 'jobs' && route.query.kind === 'custom') window.location.replace('#/automations')
    else if (p0 === 'agents' && p1 === 'marketplace' && route.query.sec === 'automations') window.location.replace('#/automations')
    // 10 Nov 2026 (IA step 2): 1 builder. The step builder's links open New automation, with the words typed so far.
    else if (p0 === 'agents' && p1 === 'new' && p2 === 'custom') window.location.replace('#/automations/new' + (route.query.p ? '?p=' + encodeURIComponent(route.query.p) : ''))
    // A step-built job became an automation with the same id: its old job and settings links open it.
    else if (p0 === 'agents' && p1 === 'a' && p2 && autoOf(p2)) window.location.replace('#/automations/' + p2)
    else if (p0 === 'skills' && !p1) window.location.replace('#/agents/skills')
  }, [p0, p1, p2, route.query.o, route.query.kind, route.query.sec, route.query.p])
  useEffect(() => { if (p0 === 'reports' || p0 === 'dashboards') window.location.replace('#/home') }, [p0])
  // Approvals is no longer a page: its links open the approvals drawer over Up next (Done goes to Activity).
  // Up next became Today (23 Oct 2026). Old #/upnext links keep working.
  // Today merged into Home (9 Nov 2026, docs/ia-home-2026-11-09.md): #/today and #/upnext go to Home, their Tasks tab to #/tasks.
  // The meeting list lives on Accounts (9 Nov 2026, Mothi: "no path back to Accounts"): #/meetings lands on its tab, so the tabs and
  // the sidebar agree. A meeting's own page stays at #/meetings/<id>, with Accounts › Meetings in its breadcrumb.
  // 9 Nov 2026: 1 list of conversations. The old Team threads list opens it; /team-thread/new and /team-thread/<id> stay.
  useEffect(() => { if (p0 === 'team-thread' && !p1) window.location.replace('#/chats') }, [p0, p1])
  useEffect(() => { if (p0 === 'meetings' && !p1) window.location.replace('#/accounts?tab=meetings') }, [p0, p1])
  useEffect(() => { if (p0 === 'upnext' || p0 === 'today') window.location.replace(route.query.tab === 'tasks' ? '#/tasks' : '#/home') }, [p0, route.query.tab])
  useEffect(() => { if (p0 !== 'for-review') return; if (route.query.tab === 'done') window.location.replace('#/activity'); else { window.location.replace('#/home'); setApprovals(true) } }, [p0, route.query.tab])
  // Files and RFP autofill's Knowledge merged into Vault (18 Oct 2026). Old links land on the matching tab; a file link keeps ?f=.
  /* Plays refactor (19 Oct 2026): every sequence lives in a journey as its Rhythm. Old sequence links land on the journey.
     A sequence whose play is not made yet (ensurePlays runs on the next change) waits a moment, then lands. */
  const SEQ_TAB = { overview: 'rhythm', tuning: 'writing', people: 'people', settings: 'settings', trigger: 'settings' }
  useEffect(() => {
    if (p0 !== 'sequences') return
    if (!p1) return window.location.replace('#/journeys')
    if (p1 === 'new') return window.location.replace('#/journeys?new=1')
    const j = (state.journeys || []).find(x => x.sequenceId === p1)
    if (j) window.location.replace('#/journeys/' + j.id + '?tab=' + (SEQ_TAB[route.query.tab] || 'rhythm'))
    else if (!(state.sequences || []).some(q => q.id === p1)) window.location.replace('#/journeys')
  }, [p0, p1, p2, state.journeys])
  // Shared plays (the Growth-plan play a leader hands to reps) keep their pages under #/plays/<id>. Off the Growth plan they land on Plays.
  const sharedPlay = p0 === 'plays' && p1 && p1 !== 'r' && !journeyById(state, p1) && (p1 === 'new' || p1 === 'signal-new' || [...(state.plays || []), ...(state.signalPlays || [])].some(x => x.id === p1))
  // #/plays/<journeyId> and #/plays/r/<runId> (links from the same day, when journeys were briefly called plays) land on Journeys.
  useEffect(() => { if (p0 === 'plays' && !sharedPlay && route.query.tab !== 'signal') window.location.replace('#/journeys' + (p1 ? '/' + p1 : '') + (p2 ? '/' + p2 : '') + (route.query.tab ? '?tab=' + route.query.tab : '')) }, [p0, p1, p2, sharedPlay])
  useEffect(() => { if (sharedPlay && planOf(state).id !== 'team' && p1 !== 'signal-new' && !(state.signalPlays || []).some(x => x.id === p1)) window.location.replace('#/journeys') }, [sharedPlay, state.billing?.plan])
  // The settings back arrow returns here: the last page outside Settings (pages/Settings.jsx backTo).
  useEffect(() => { if (p0 && p0 !== 'settings' && p0 !== 'signin') { try { sessionStorage.setItem('raya_settings_back', route.path + (window.location.hash.includes('?') ? '?' + window.location.hash.split('?')[1] : '')) } catch {} } }, [route.path])
  // Vault became Knowledge base (#/knowledge): Vault was Memory, Files is Made by Raya, RFP autofill's Knowledge is Docs.
  useEffect(() => { const f = route.query.f ? '&f=' + encodeURIComponent(route.query.f) : ''
    if (p0 === 'files') window.location.replace('#/knowledge?tab=made' + f)
    // Vault was Memory: that is Settings > Memory now (18 Oct 2026). So is Knowledge base's old Memory tab.
    else if (p0 === 'vault') window.location.replace(route.query.f || route.query.tab === 'files' ? '#/knowledge?tab=made' + f : route.query.tab === 'knowledge' ? '#/knowledge' : '#/settings/memory')
    else if (p0 === 'knowledge' && route.query.tab === 'memory') window.location.replace('#/settings/memory')
    else if (p0 === 'autofill' && !p1) window.location.replace('#/knowledge') }, [p0, p1, route.query.tab])
  useEffect(() => { if (p0 === 'agents' && p1 === 'templates') go('/agents/explore' + (route.query.a ? '?a=' + route.query.a : '')) }, [p0, p1])
  // The 3 job tabs became 1 Jobs tab with a kind filter (VQA 15 Oct 2026). replace: Back skips the old link.
  useEffect(() => { if (p0 === 'agents' && ['outbound', 'inbound', 'custom'].includes(p1) && !p2) window.location.replace(p1 === 'custom' ? '#/automations' : '#/agents/jobs?kind=' + p1) }, [p0, p1, p2])
  // Signed out: any app route moves to #/signin, keeping the route as ?next= so signing in lands there. Signed in: #/signin moves to
  // its ?next= (a website deep link, account.js safeNext), else where the last sign-out left, else Home.
  useEffect(() => {
    const here = window.location.hash.slice(1)
    // StrictMode runs this twice on mount: the 2nd run already sees #/signin?next=..., so it must not replace it again.
    if (!state.session && /^\/(signin|invite)/.test(here)) return
    if (!state.session && p0 && p0 !== 'signin' && p0 !== 'invite') window.location.replace('#/signin' + (p0 !== 'home' && safeNext(here) ? '?next=' + encodeURIComponent(here) : ''))
    else if (state.session && p0 === 'signin') window.location.replace('#' + (safeNext(route.query.next) || state.returnTo || '/home'))
  }, [p0, !!state.session])
  // Links saved before the data model change carry old ids (#/accounts/acme, ?o=o1, #/agents/a/a-ny). model.js remapRoute rewrites
  // them through the remap table. replace, not go: Back then skips the old link instead of landing on it and bouncing forward again.
  // Until the new link loads, no page renders, so an old id never shows a 'not found' page for a frame.
  const remapTo = remapRoute(window.location.hash.slice(1), state)
  useEffect(() => { if (remapTo) window.location.replace('#' + remapTo) }, [remapTo, route.path, route.query])
  // Has this page load moved between routes? Then #/demo's Close can go back; a demo opened as the first page goes to Agents > Outbound.
  const entry = useRef(route.path), [moved, setMoved] = useState(false)
  useEffect(() => { if (route.path !== entry.current) setMoved(true) }, [route.path])
  // Peerlist's route bar and skeleton hold (10 Nov 2026): timed, since the data is already here. PageGuard.jsx says when.
  const load = useRouteLoad(route.path, route.parts[0])

  // Rendered on every layout: the metrics panel opens from the user menu, the ConnectSheet from any connect entry point, search from Cmd K.
  const overlays = <>
    {connectReq && <ConnectSheet key={connectReq.id} req={connectReq} onClose={closeConnect} />}
    {searching && <GlobalSearch onClose={closeSearch} />}
    {keys.open && state.session && <ShortcutSheet onClose={keys.close} />}
    {approvals && state.session && <ApprovalsDrawer onClose={() => setApprovals(false)} />}
    {state.session && <StageGateHost />}
    {inviteOpen && state.session && <InviteModal onClose={() => setInviteOpen(false)} />}
    {/* Slash commands (store.jsx command): each destructive one opens its confirm here, on every page. */}
    {state.session && confirmAsk?.kind === 'clear' && <ClearConfirm ask={confirmAsk} onClose={() => askFor(null)} />}
    {state.session && confirmAsk?.kind === 'disconnect' && state.conn[confirmAsk.app] && <DisconnectConfirm name={confirmAsk.app} onClose={() => askFor(null)} />}
    {state.session && confirmAsk?.kind === 'delete' && <Suspense fallback={null}><DeleteAccountModal onClose={() => askFor(null)} /></Suspense>}
    {/* A toast with an action (Undo, Done) takes clicks; a plain one never blocks the page. */}
    <div className={'toast' + (toast ? ' show' : '') + (toast?.action ? ' act' : '')} role="status" onPointerEnter={() => holdToast(true)} onPointerLeave={() => holdToast(false)} onFocus={() => holdToast(true)} onBlur={() => holdToast(false)}>{typeof toast?.text === 'function' ? toast.text(state) : toast?.text}{toast?.action && <button className="toast-button" onClick={() => { const run = toast.action.onClick; dismissToast(); run() }}>{toast.action.label}</button>}</div>
  </>

  // #/demo (Proposed): a player outside the rail and shell, with its own control bar instead of PageHead.
  if (p0 === 'demo') return <><Suspense fallback={null}><OutboundDemo canBack={moved} /></Suspense>{overlays}</>
  // Entry (Proposed): the invite page works signed in or out. Signed out, every other route shows sign-in (the effect above moves the URL).
  if (p0 === 'invite') return <>{announcer}<InviteLanding code={p1} />{overlays}</>
  if (!state.session || p0 === 'signin') return <>{announcer}<SignIn invite={route.query.invite} mode={route.query.mode} next={route.query.next} />{overlays}</>

  let page = null
  if (remapTo) page = null
  // Welcome (22 Oct 2026, after Pipedrive): the real app renders under the setup card, blurred.
  else if (p0 === 'home' || p0 === 'welcome') page = <Home />
  else if (p0 === 'brief') page = <Brief section={route.query.s} />
  else if (p0 === 'review') page = <Review tab={route.query.tab} />
  else if (p0 === 'chat') page = <Chat key={p1 || 'new'} id={p1} />
  else if (p0 === 'agents' && p1 === 'new') page = p2 === 'custom' ? null : <NewOutbound key={route.path + (route.query.p || '') + (route.query.kind || '')} />
  // A job's settings stay at #/agents/a/<id>/settings. Its old thread link opens its teammate's chat (AgentChat redirects).
  else if (p0 === 'agents' && p1 === 'a' && autoOf(p2)) page = null
  else if (p0 === 'agents' && p1 === 'a') page = p3 === 'settings' ? <AgentDetail key={p2} id={p2} /> : <AgentChat key={p2} id={p2} />
  // A teammate's chat (Proposed): every job they own in 1 thread. ?job= focuses 1 job.
  // New message (Proposed): 'To:' picks a teammate or opens Hire.
  // Team threads (Proposed): several teammates in 1 thread. #/team-thread lists them, /new starts one, /<id> is 1 thread.
  else if (p0 === 'team-thread') page = p1 && p1 !== 'new' ? <TeamThread key={p1} id={p1} /> : <TeamThreads key={p1 || 'all'} isNew={p1 === 'new'} />
  else if (p0 === 'team' && p1 === 'new') page = <NewChat />
  else if (p0 === 'team' && p1) page = <TeammateChat key={p1} id={p1} focus={route.query.job} />
  else if (p0 === 'team') page = <Agents tab="team" />
  else if (p0 === 'agents') page = <Agents tab={p1} />
  else if (p0 === 'accounts') page = p1 ? <RecordPage key={p1} slug="companies" id={p1} /> : <AccountsHub tab={route.query.tab} />
  // Deals: 1 list. A custom object homed to Deals (src/ia.js) adds a tab beside it.
  else if (p0 === 'pipeline') page = route.query.tab && route.query.tab !== 'deals' && hubTabs('pipeline').some(t => t.id === route.query.tab)
    ? <RecordIndex key={route.query.tab} slug={route.query.tab} title="Deals" head={<ModuleTabs nav="pipeline" value={route.query.tab} />} />
    : <RecordIndex key="pipeline" slug="deals" title="Deals" head={hubTabs('pipeline').length > 1 ? <ModuleTabs nav="pipeline" value="deals" /> : null} defaultLayout="board" />
  else if (p0 === 'get-started') page = <Guide tab={route.query.tab} />
  else if (p0 === 'tasks') page = <Tasks />
  else if (p0 === 'pipeline-review') page = <PipelineReview />
  else if (p0 === 'build') page = <Build />
  else if (p0 === 'events') page = <Events key={p1 || 'all'} id={p1} tab={route.query.tab} />
  else if (p0 === 'signals') page = <Signals />
  else if (p0 === 'activity') page = <ActivityPage filter={route.query.f || 'all'} />
  else if (p0 === 'crm') page = p2 ? (p1 === 'events' ? null : <RecordPage key={p2} slug={p1} id={p2} />) : OBJECT_OF[p1] && listPathOf(OBJECT_OF[p1]) === '/crm/' + p1 ? <RecordIndex key={p1} slug={p1} /> : null
  else if (p0 === 'connectors') page = <Connectors />
  else if (p0 === 'artifacts') page = <Artifacts key={p1 || 'all'} id={p1} />
  else if (p0 === 'knowledge') page = <Vault query={route.query} />
  else if (p0 === 'customers') page = <Customers />
  // Inbox-first setup for a team new to CRM (21 Oct 2026, docs/mvp-data-onboarding.md S1).
  // The 4-step setup wizard is gone (11 Nov 2026, Mothi: "too cliche saas onboarding not like chatgpt"). Its links open the chat onboarding.
  else if (p0 === 'setup') page = <Build />
  // Journeys (19 Oct 2026): #/journeys, #/journeys/<id>?tab=, #/journeys/r/<runId>. Shared plays (Growth plan, id team) keep #/plays/<id>.
  else if (p0 === 'journeys') page = p1 === 'r' ? <RunPage key={p2} id={p2} /> : p1 ? <PlayPage key={p1} id={p1} tab={route.query.tab} /> : <PlaysList tab={route.query.tab} />
  else if (p0 === 'plays') page = sharedPlay ? <Plays key={p1} id={p1} /> : null
  else if (p0 === 'autofill' && p1) page = <Autofill key={p1} id={p1} />
  else if (p0 === 'meetings') page = <Meetings key={p1 || 'all'} id={p1} />
  else if (p0 === 'skills') page = <Skills key={p1 || 'all'} id={p1} query={route.query} />
  else if (p0 === 'automations') page = <Automations key={p1 || 'all'} id={p1} query={route.query} />
  else if (p0 === 'import') page = <Import query={route.query} />
  else if (p0 === 'chats') page = <Chats />
  else if (p0 === 'cycle') page = <Cycle />
  else if (p0 === 'tokens') page = <Tokens />
  else if (p0 === 'settings') page = <Settings key={p1 || 'hub'} section={p1} query={route.query} />
  // Every route above, plus the old links the effects above move on. Anything else is a page that does not exist (8 Nov 2026).
  else if (!KNOWN_ROUTES.has(p0)) page = <NotFound onSearch={openSearch} />

  return (
    <div className="app-col">
      {/* Skip link (WCAG 2.4.1): first Tab stop. The hash router owns '#', so it moves focus instead of following the href. */}
      <a className="skip-link" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to main content</a>
      {announcer}
      <RouteProgress phase={load.phase} />
      {/* Top bar at 900px and below, where the sidebar nav hides: navigation and the user menu stay reachable. */}
      <header className="margin-top">
        <Menu align="left" width={240} items={[...navFor(state).map(n => ({ label: n.label, icon: n.icon, onClick: () => go('/' + n.id) })),
          // Each teammate, as in the sidebar's Team section, with their state and role as the sub line.
          ...(state.agents.length ? ['-', ...leadsFirst(teamOf(state, agentPending)).map(({ t, status }) => ({ label: t.name, lead: <Face teammate={t} size={24} state={status.state} words={status.words} />, sub: t.role, onClick: () => go(teamPath(t.id)) }))] : []),
          ...(threadsOf(state).length ? [{ label: 'Threads', icon: 'chat', onClick: () => go('/chats') }] : [])]}
          trigger={({ toggle }) => <button className="icon-button" aria-label="Open navigation" onClick={toggle}><Icon name="menu" /></button>} />
        <b>Raya</b>
        <span className="grow" />
        <button className="icon-button" aria-label="Search" title={searchHint} onClick={openSearch}><Icon name="search" /></button>
        <NotificationsBell />
        <UserMenu align="right" />
      </header>
      <div className="app">
        {/* 1 sidebar (18 Oct 2026): the rail is gone; workspace, nav, What's new, Help and profile all live in the dark sidebar. */}
        <Sidebar collapsed={collapsed} onCollapse={() => setCollapsed(!collapsed)} onSearch={openSearch} />
        <div className={'shell' + (state.sideChat ? ' shell-chat-open' : '')}>
          <main className="main" id="main" tabIndex={-1} key={run}>
            {/* Admin console banners (Proposed): writes paused, connected to a sandbox, prototype role view. */}
            <AdminBanner />
            {/* 1 crash shows a way back, not a blank app; keyed on the route so the next page starts clean. Skeleton while a page's code loads. */}
            <PageError key={route.path}><Suspense fallback={<PageSkeleton held={load.held} />}>{load.held ? <RouteHold /> : page}</Suspense></PageError>
            <AskPill />
          </main>
          {/* Ask Raya beside the page (25 Oct 2026, after Clarify): stays open while you move between pages.
              Right of the page since 8 Nov 2026, like an agent panel: the page keeps its place by the nav, the chat sits beside it. */}
          <SideChat />
        </div>
      </div>
      {p0 === 'welcome' && <Suspense fallback={null}><Welcome /></Suspense>}
      {overlays}
      <SyncDriver />
      <SyncToast />
    </div>
  )
}
