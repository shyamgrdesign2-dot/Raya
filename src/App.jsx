import { flags, threadShell } from './app/flags'
import { dirtyForms } from './lib/unsaved'
import { ConfirmDialog } from './components/patterns/page-frames'
import { buildNav } from './app/nav/nav.config'
import { isAskShortcut } from './app/nav/keymap'
import { locationWith, readPeek, readRecordScope } from './app/router/surfaces'
import { workspaceAlias } from './app/router/workspace-aliases'
import { canAccessThreadChat } from './features/threads/thread-access'
import { accessOf, artifactOf } from './artifacts'
import { recordPath, updatesOf } from './components/Suggestion'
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
import { canReadJobWork, jobName, jobsVisibleToUser, leadsFirst, teamOf, teamPath } from './teammates'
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
import { OBJECTS, OBJECT_OF, titleOf, customObjectsList } from './crm'
import { hubTabs, listPathOf } from './ia'
import { useCs } from './data/crmSettings'
import { localRecords } from './crm'
import { removeRecords } from './data/crmViews'
import ModuleTabs from './components/ModuleTabs'
import { TITLE as SETTINGS_TITLE, settingsSidebar } from './components/SettingsNav'
import { threadsOf } from './handoff'
// Plays and the RFP review table (Proposed, 18 Oct 2026, after Rox GefvL2XtDEI, 82KLSJ1IlEQ). Files lives in Vault.

// Lightfield parity screens (Proposed, 22 Oct 2026): meetings, skills, automations, import. Dashboards removed the same day (below).
import { meetingOf } from './data/meetings'
import { visibleMeetingOf } from './features/meetings/meeting-read-model'
// Approvals as notifications plus an Activity log (22 Oct 2026, Mothi: no Approvals tab).
import { ActivityPage, ApprovalsDrawer, NotificationsBell } from './components/ReviewTable'
import { AskPill, SideChat } from './components/SideChat'
import { AskDock } from './features/ask-dock'
import { NotFound, PageError, PageSkeleton, RouteHold, RouteProgress, useRouteLoad } from './components/PageGuard'
import { ShortcutSheet, useShortcuts } from './components/Shortcuts'
import { eventOf, sourcedSuggestions } from './data/events'
import { StageGateHost } from './components/Suggestion'
import { Toast } from '@/components/ui/toast'
// Unique page titles per view (a11y, WCAG 2.4.2): skill and automation names.
import { skillOf, skillsNow } from './data/skills'
import { autoOf } from './data/automations'
import { Ring } from './components/Ring'
import { onboardingProgress, onboardingThreadOpen, openOnboarding } from './features/onboarding-thread'
import { PhoneStrip } from './features/phone-entry'
import { ensureShowcaseChat, showcaseStale } from './features/showcase-thread'
// All chats (22 Oct 2026, chat lifecycle): active and archived chats.
// Sales cycle (22 Oct 2026): days to close, per stage and per deal, before and after Raya.

/* Pages load on first visit (23 Oct 2026, performance pass): 1 chunk each, so Home ships without the other 30 pages. Home, Chat,
   sign-in and the shell stay in the first chunk. The stylesheet entry preserves the original global cascade order. */
const lazyNamed = (load, ...names) => names.map(n => lazy(() => load().then(m => ({ default: m[n] }))))
const Customers = lazy(() => import('./pages/Customers'))
const [AgentDetail, Agents] = lazyNamed(() => import('./pages/Agents'), 'AgentDetail', 'Agents')
const AgentsPilot = lazy(() => import('./features/agents-pilot'))
const [DealsPilot] = lazyNamed(() => import('./features/deals-pilot/deals-pilot'), 'DealsPilot')
const DealRecordPilot = lazy(() => import('./features/deal-record-pilot/deal-record-pilot'))
const [AgentChat, NewChat, TeammateChat] = lazyNamed(() => import('./pages/AgentChat'), 'AgentChat', 'NewChat', 'TeammateChat')
const [NewOutbound] = lazyNamed(() => import('./pages/Outbound'), 'NewOutbound')
const [AccountsHub] = lazyNamed(() => import('./pages/AccountsHub'), 'AccountsHub')
const [PlaysList, PlayPage, RunPage] = lazyNamed(() => import('./pages/Journeys'), 'JourneyList', 'PlayPage', 'RunPage')
const [Review, Inbox, ToReview] = lazyNamed(() => import('./pages/Review'), 'Review', 'Inbox', 'ToReview')
const [Brief] = lazyNamed(() => import('./pages/Brief'), 'Brief')
const [OutboundDemo] = lazyNamed(() => import('./pages/Demo'), 'OutboundDemo')
const [Welcome] = lazyNamed(() => import('./pages/Welcome'), 'Welcome')
const [Vault] = lazyNamed(() => import('./pages/Vault'), 'Vault')
const [DeleteAccountModal] = lazyNamed(() => import('./pages/Preferences'), 'DeleteAccountModal')
const [Settings] = lazyNamed(() => import('./pages/Settings'), 'Settings')
const [TeamThread, TeamThreads] = lazyNamed(() => import('./pages/TeamThread'), 'TeamThread', 'TeamThreads')
const [CustomRecordsList] = lazyNamed(() => import('./features/records-list/custom-records'), 'CustomRecordsList')
const [RecordIndex, RecordPage] = lazyNamed(() => import('./pages/Crm'), 'RecordIndex', 'RecordPage')
const [Tasks] = lazyNamed(() => import('./pages/Today'), 'Tasks')
const [TasksPilot] = lazyNamed(() => import('./features/tasks'), 'TasksPilot')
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
const AGENT_TABS = { marketplace: 'Library', explore: 'Library: agents', jobs: 'Jobs', runs: 'Activity', activity: 'Activity', skills: 'Library: skills', connectors: 'Library: apps', outbound: 'Outbound jobs', inbound: 'Inbound jobs', custom: 'Custom jobs' }
function viewTitle(state, route) {
  const [p0, p1, p2] = route.parts, q = route.query
  if (p0 === 'signin') return q.mode === 'signin' ? 'Sign in' : 'Start free'
  if (p0 === 'welcome') return 'Welcome'
  if (p0 === 'tokens') return 'Design tokens'
  if (p0 === 'invite') return 'Invite'
  if (!p0 || p0 === 'home') return 'Home'
  if (p0 === 'chat') return state.chats.find(c => c.id === p1 && canAccessThreadChat(c, state.user?.Id))?.title || 'New chat'
  if (p0 === 'brief') return 'Morning brief'
  if (p0 === 'inbox') return p1 === 'decided' ? 'Decided · Inbox' : 'Inbox'
  if (p0 === 'review') return 'Review' + (q.tab && q.tab !== 'review' ? ': ' + q.tab[0].toUpperCase() + q.tab.slice(1) : '')
  if (p0 === 'agents' && p1 === 'new') return q.kind === 'inbound' ? 'New inbound job' : 'New outbound job'
  if (p0 === 'agents' && p1 === 'a') {
    const job = jobsVisibleToUser(state).find(item => item.id === p2)
    return job ? jobName(job) + ' settings' : 'Job settings'
  }
  if (p0 === 'agents' && q.tab === 'characters' && flags.shell && flags.pages.agents) return 'Character studio'
  if (p0 === 'agents') return AGENT_TABS[p1] ? 'Agents: ' + AGENT_TABS[p1] : 'Agents'
  if (p0 === 'team' && p1 === 'new') return 'New message'
  if (p0 === 'team') return p1 && TEAMMATE[p1] ? nameOf(state, TEAMMATE[p1]) : 'Agents'
  if (p0 === 'team-thread') {
    if (p1 === 'new') return 'New team thread'
    if (!p1) return 'Threads'
    const thread = threadById(state, p1)
    return canAccessThreadChat(thread, state.user?.Id) ? thread.title : 'Team thread'
  }
  if (p0 === 'accounts') return p1 ? accountById(p1)?.Name || 'Company' : q.tab === 'leads' ? 'Leads' : q.tab === 'people' ? 'People' : 'Companies'
  if (p0 === 'pipeline') return 'Deals'
  if (p0 === 'events') return p1 ? eventOf(state, p1)?.name || 'Event' : 'Events'
  if (p0 === 'signals') return 'Signals'
  if (p0 === 'projects') return 'Projects'
  if (p0 === 'connectors') return 'Connectors'
  if (p0 === 'artifacts' || p0 === 'apps') {
    if (!p1) return 'Apps'
    const artifact = artifactOf(state, p1)
    return accessOf(state, artifact).ok ? artifact.title || 'App' : 'App'
  }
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
  if (p0 === 'meetings') {
    if (!p1) return 'Meetings'
    const meeting = modernMeetings ? visibleMeetingOf(state, p1) : meetingOf(p1)
    return meeting?.title || 'Meeting'
  }
  if (p0 === 'skills') return p1 === 'new' ? 'New skill' : p1 ? skillOf(skillsNow(), p1)?.name || 'Skill' : 'Skills'
  if (p0 === 'automations') {
    if (p1 === 'new') return 'New automation'
    if (modernAutomations && p1 === 'templates') return 'Templates · Automations'
    if (modernAutomations && p1 === 'signals') return 'Signals · Automations'
    return p1 ? autoOf(p1)?.name || 'Automation' : 'Automations'
  }
  if (p0 === 'import') return 'Import'
  if (p0 === 'threads' && p1 === 'loops') return 'Loops · Threads'
  if (p0 === 'threads' && p1 === 'archived') return 'Archived · Threads'
  if (p0 === 'chats' || p0 === 'threads') return 'Threads'
  if (p0 === 'cycle') return 'Sales cycle'
  if (p0 === 'customers') return 'Customers'
  if (p0 === 'setup') return 'Set up your CRM'
  if (p0 === 'journeys') return p1 === 'r' ? (journeyRunById(state, p2) ? accountName(journeyRunById(state, p2).accountId) + ' journey' : 'Journey run') : p1 ? journeyById(state, p1)?.name || 'Journey' : 'Journeys'
  if (p0 === 'plays') return p1 === 'new' ? 'New shared play' : p1 === 'signal-new' ? 'New signal play' : [...(state.plays || []), ...(state.signalPlays || [])].find(x => x.id === p1)?.name || 'Play'
  if (p0 === 'autofill') return (state.autofill?.docs || []).find(x => x.id === p1)?.name || 'Questionnaire'
  return 'Raya'
}

// The mobile nav menu shows what waits in Review under its label, and 'New brief' while a brief is unread.

const KNOWN_ROUTES = new Set(['pipeline-review', 'build', 'home', 'welcome', 'brief', 'review', 'inbox', 'chat', 'agents', 'team-thread', 'team', 'accounts', 'pipeline', 'contacts', 'get-started',
  'today', 'events', 'signals', 'activity', 'crm', 'opportunities', 'knowledge', 'customers', 'setup', 'journeys', 'plays', 'autofill', 'meetings',
  'skills', 'automations', 'connectors', 'artifacts', 'import', 'chats', 'threads', 'cycle', 'tokens', 'settings',
  // Old links, moved on by the effects in App: never shown as not found.
  'onboarding', 'apps', 'preferences', 'people', 'calls', 'reports', 'dashboards', 'upnext', 'for-review', 'tasks', 'files', 'vault', 'sequences'])

const modernMeetings = flags.shell && flags.pages.meetings
const modernTasks = flags.shell && flags.pages.tasks
const modernActivity = flags.shell && flags.pages.activity
const modernAutomations = flags.shell && flags.pages.automations
const modernThreads = flags.shell && flags.pages.threads
function settingsReturnPath() {
  try {
    const previous = sessionStorage.getItem('raya_settings_back')
    const path = previous?.split('?')[0]
    return safeNext(path) && !/^\/(?:settings|get-started)(?:\/|$)/.test(path) ? previous : '/home'
  } catch {
    return '/home'
  }
}

const modernDecisions = modernActivity && flags.pages.inbox
const modernOnboarding = flags.shell && flags.pages.onboarding
const modernAuth = flags.shell && (flags.pages.auth || flags.pages.onboarding)
const modernSettings = flags.shell && flags.pages.settings
const modernJourneys = flags.shell && flags.pages.journeys
const modernCustomRecords = flags.shell && flags.pages.records && flags.pages['custom-records']
const modernChat = flags.shell && flags.pages.chat
const modernJobSettings = flags.shell && flags.pages['job-settings']
const customList = slug => modernCustomRecords && OBJECTS[OBJECT_OF[slug]]?.custom
const automationSections = new Set(['templates', 'signals', 'new'])
const recordDetailFlags = { companies: 'companies', people: 'people', leads: 'leads' }
const modernRecordDetails = slug => flags.shell && flags.pages.records && (customList(slug) || (Object.hasOwn(recordDetailFlags, slug) && flags.pages[recordDetailFlags[slug]]))

const DesignSystem = lazy(() => import('./features/ds/design-system'))
const RecordPeek = lazy(() => import('./layouts/shell/record-peek'))
const CommandPalette = lazy(() => import('./layouts/shell/command-palette'))
const AppShell = lazy(() => import('./layouts/shell/app-shell').then(module => ({ default: module.AppShell })))
// Chat-first thread shell (9 Dec 2026): the default; the old AppShell stays behind ?shell=legacy.
const ThreadShell = lazy(() => import('./layouts/thread-shell/thread-shell').then(module => ({ default: module.ThreadShell })))
const Projects = lazy(() => import('./layouts/thread-shell/projects-page').then(module => ({ default: module.ProjectsPage })))
const WorkspaceDrawers = lazy(() => import('./layouts/shell/workspace-drawers'))
const Foundations = lazy(() => import('./features/ds/foundations'))
const CharacterStudio = lazy(() => import('./features/agent-characters/studio'))
const AgentBlocksPage = lazy(() => import('./features/agent-blocks/agent-blocks-page'))
const DsScope = lazy(() => import('./app/providers/raya-theme-provider').then(module => ({ default: module.RayaThemeScope })))

export default function App() {
  useCs()
  const { route } = useStore()
  // Design system showcase (8 Dec 2026): #/design-system is an alias of #/ds; #/ds/characters shows the Raya character studio.
  if (route.path === '/ds' || route.path === '/design-system') return <Suspense fallback={null}><DesignSystem /></Suspense>
  if (route.path === '/ds/agent-blocks' || route.path === '/agent-blocks') return <Suspense fallback={null}><AgentBlocksPage /></Suspense>
  if (route.path === '/ds/characters') return <Suspense fallback={null}><DsScope data-raya-ds=""><CharacterStudio /></DsScope></Suspense>
  if (route.path === '/ds/foundations') return <Suspense fallback={null}><Foundations /></Suspense>
  return <LegacyApp />
}

function LegacyApp() {
  const { state, route, go, navigation, persistenceIssue, reloadWorkspace, dispatch, newId, toast, undoLast, connectReq, closeConnect, inviteOpen, setInviteOpen, dismissToast, holdToast, agentPending, confirmAsk, askFor } = useStore()
  // Collapsed (18 Oct 2026): the sidebar shrinks to an icon strip instead of hiding, so nothing floats over the page. Kept per browser.
  const [collapsed, setCollapsedRaw] = useState(() => { try { return localStorage.getItem('raya_side_mini') === '1' } catch { return false } })
  const setCollapsed = v => { setCollapsedRaw(v); try { localStorage.setItem('raya_side_mini', v ? '1' : '0') } catch {} }
  // Global search: open here, so Cmd K or Ctrl K works on every page, while typing too. Closing puts focus back on what opened it.
  const [searching, setSearching] = useState(false), searchFrom = useRef(null)
  const [utility, setUtility] = useState(null), utilityFrom = useRef(null)
  // Settings is a stacked drawer, never a page (8 Dec 2026): #/settings[/<section>] reopens the page the user came from with the
  // Settings drawer on top, at that section. settingsAt carries the section across that hash change.
  const [utilitySection, setUtilitySection] = useState(null), settingsAt = useRef(null)
  const [pendingUtility, setPendingUtility] = useState(null), utilityEditFrom = useRef(null)
  const guardUtility = action => {
    const pending = dirtyForms('overlay:workspace-settings')
    if (pending.length) {
      utilityEditFrom.current = document.activeElement
      setPendingUtility(() => () => {
        pending.forEach(form => form.discard())
        action()
      })
    } else action()
  }
  useEffect(() => {
    if (settingsAt.current) {
      setUtilitySection(settingsAt.current.section ?? null)
      setUtility(settingsAt.current.kind || 'settings')
      settingsAt.current = null
    } else setUtility(null)
  }, [route.path])
  const closeUtility = () => {
    setUtility(null)
    const trigger = utilityFrom.current
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (trigger?.isConnected && !document.querySelector('[data-workspace-drawer]')) trigger.focus({ preventScroll: true })
    }))
  }
  // The approvals drawer: opened by the bell, by openApprovals() from any page, or by an old #/for-review link.
  const [approvals, setApprovals] = useState(false)
  const openedPeekHere = useRef(null)
  const openedPeekLevel = useRef(null)
  const peekFrom = useRef(null)
  useEffect(() => {
    if (route.query.peek || !peekFrom.current) return
    const { path, trigger } = peekFrom.current
    peekFrom.current = null
    if (path === route.path) requestAnimationFrame(() => trigger.isConnected && trigger.focus({ preventScroll: true }))
  }, [route.path, route.query.peek])
  const openedInbox = useRef(null)
  const inboxFrom = useRef(null)
  useEffect(() => {
    if (route.query.inbox || !inboxFrom.current) return
    const { trigger, path } = inboxFrom.current
    inboxFrom.current = null
    if (path === route.path) requestAnimationFrame(() => trigger.isConnected && trigger.focus({ preventScroll: true }))
  }, [route.path, route.query.inbox])
  const openedInboxLevel = useRef(null)
  // Showcase thread (fifth session): one pinned thread per user with every answer variant, seeded once in the thread shell.
  const showcaseDue = threadShell && !!state.user?.Id && showcaseStale(state)
  useEffect(() => { if (showcaseDue) ensureShowcaseChat(state, dispatch, newId) }, [showcaseDue])
  // Deals made before 10 Nov 2026 with New deal lived in the Records store, where search and Home never looked (UX research P0-1).
  // Once, on load, each moves to the deal list with its id kept, so its links still work; then it leaves the store.
  useEffect(() => { const old = localRecords('deal'); if (!old.length) return
    old.forEach(o => dispatch({ type: 'oppCreate', opp: o })); removeRecords('deal', old.map(o => o.Id)) }, [])
  // Sourced by event (9 Nov 2026): when a booth lead's account has an open deal with no event, Raya proposes the event in Approvals.
  const sourceKey = sourcedSuggestions(state).map(x => x.recordId + x.value).join()
  useEffect(() => { sourcedSuggestions(state).forEach(x => dispatch({ type: 'crmSuggest', ...x })) }, [sourceKey])
  const openInbox = (scope = null, trigger) => {
    if (!flags.shell) return setApprovals(true)
    if (trigger instanceof HTMLElement) inboxFrom.current = { trigger, path: route.path }
    const next = locationWith(route.path, route.query, { inbox: 'needs', scope, peek: null, related: null })
    if (route.query.inbox) navigation.replace(next)
    else {
      openedInbox.current = locationWith(route.path, route.query, { peek: null, related: null })
      go(next)
    }
  }
  const closeInbox = path => {
    if (path) return navigation.replace(path)
    const base = locationWith(route.path, route.query, { inbox: null, scope: null, peek: null, related: null })
    const pushed = openedInbox.current === base
    openedInbox.current = null
    if (pushed) navigation.back(base)
    else navigation.replace(base)
  }
  const openInboxRecord = target => {
    openedInboxLevel.current = locationWith(route.path, route.query, { peek: null })
    go(locationWith(route.path, route.query, { peek: target.object + ':' + target.id }))
  }
  const closeInboxRecord = () => {
    const base = locationWith(route.path, route.query, { peek: null })
    const pushed = openedInboxLevel.current === base
    openedInboxLevel.current = null
    if (pushed) navigation.back(base)
    else navigation.replace(base)
  }
  useEffect(() => {
    const show = () => openInbox(null, document.activeElement)
    window.addEventListener('raya:approvals', show)
    return () => window.removeEventListener('raya:approvals', show)
  }, [route.path, route.query, go])
  const openSearch = e => { searchFrom.current = e?.currentTarget instanceof HTMLElement ? e.currentTarget : document.activeElement; setSearching(true) }
  const closeSearch = () => { setSearching(false); const el = searchFrom.current; requestAnimationFrame(() => el?.isConnected && el.focus?.()) }
  useEffect(() => {
    const k = e => { if (!isSearchKey(e)) return; e.preventDefault(); searching ? closeSearch() : openSearch() }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [searching])
  const replaceHash = href => navigation ? navigation.replace(href.replace(/^#/, '')) : window.location.replace(href)
  const [p0, p1, p2, p3] = route.parts
  let workspaceRedirect = workspaceAlias(route, {
    decisions: modernDecisions,
    agentActivity: flags.shell && (flags.pages.agents || modernActivity),
    automations: modernAutomations,
    threads: modernThreads,
    shell: flags.shell,
  })
  if (p0 === 'threads' && p1 && !p2 && p1 !== 'loops' && p1 !== 'archived') {
    const chat = state.chats.find(item => item.id === p1 && canAccessThreadChat(item, state.user?.Id))
    const teamThread = threadById(state, p1)
    const root = canAccessThreadChat(teamThread, state.user?.Id) ? '/team-thread/' : chat ? '/chat/' : null
    if (root) workspaceRedirect = locationWith(root + p1, route.query, {})
  }
  const automationModule = modernAutomations && p0 === 'automations' && !p2 && (!p1 || automationSections.has(p1))
  // Twelfth review (8 Dec 2026): Home is itself the ask box, so the top bar's Ask Raya and the side panel are not offered there.
  const askHere = !['home', 'welcome', 'chat', 'team-thread', 'build', 'setup'].includes(p0) && (!modernChat || p0 !== 'team' || !p1)
  useEffect(() => { if (p0 === 'home' && state.sideChat) dispatch({ type: 'set', key: 'sideChat', value: null }) }, [p0])
  /* Plan L (9 Dec 2026, client: "collapse the left chat and bring it back, like Claude"): closing the chat column only hides it; Ask
     Raya brings the same thread back. */
  const lastAsk = useRef(null)
  useEffect(() => { if (state.sideChat && state.sideChat !== 'new') lastAsk.current = state.sideChat }, [state.sideChat])
  // Opening something from inside a thread (a company, deal or person link in a reply) keeps the thread beside it, like an
  // artifact: the chat stays as the left column and the record opens on the right (9 Dec 2026, client). Sidebar navigation
  // sets sidebarNav first, so it still opens pages full width.
  const sidebarNav = useRef(false)
  const prevPath = useRef(route.path)
  useEffect(() => {
    const before = prevPath.current
    prevPath.current = route.path
    const fromSidebar = sidebarNav.current
    sidebarNav.current = false
    if (!threadShell || fromSidebar || state.sideChat) return
    const m = /^\/chat\/([^/?]+)/.exec(before || '')
    if (m && !/^\/(chat|home|welcome|signin|signup)(\/|$|\?)/.test(route.path) && (state.chats || []).some(c => c.id === m[1]))
      dispatch({ type: 'set', key: 'sideChat', value: m[1] })
  }, [route.path]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!flags.shell || !state.session) return
    const mac = /mac/i.test(navigator.platform)
    const onKey = event => {
      if (event.defaultPrevented || !isAskShortcut(event, mac) || document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return
      event.preventDefault()
      if (askHere) dispatch({ type: 'set', key: 'sideChat', value: state.sideChat ? null : 'new' })
      else document.querySelector('main textarea[aria-label="Message"]')?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [askHere, state.session, state.sideChat, dispatch])
  // ? shows the shortcut sheet, G then a letter goes to a page (components/Shortcuts.jsx). The user menu opens the sheet too.
  const keys = useShortcuts()
  useEffect(() => { const h = () => keys.show(); window.addEventListener('raya:shortcuts', h); return () => window.removeEventListener('raya:shortcuts', h) }, [])
  // Cmd or Ctrl+Z (10 Nov 2026, Apple HIG: support the standard undo shortcut) runs the Undo on the toast that is up. In a text field
  // the browser's own undo wins.
  useEffect(() => {
    const h = e => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.repeat || e.key.toLowerCase() !== 'z') return
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return
      if (flags.shell) {
        if (document.querySelector('[aria-modal="true"], [role="menu"]')) return
        if (toast?.action?.label === 'Undo') dismissToast()
        if (undoLast()) e.preventDefault()
      } else if (toast?.action?.label === 'Undo') {
        e.preventDefault()
        const run = toast.action.onClick
        dismissToast()
        run()
      }
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [toast, undoLast])
  // Title and a polite announcement on every route change. The first load is not announced.
  const title = viewTitle(state, route)
  const [said, setSaid] = useState(''), firstLoad = useRef(true)
  useEffect(() => { document.title = title === 'Raya' ? 'Raya' : title + ' · Raya'; if (firstLoad.current) { firstLoad.current = false; return } setSaid(title) }, [title])
  const announcer = <div id="route-announcer" className="sr-only" aria-live="polite" aria-atomic="true">{said}</div>
  // Each reset opens a new event segment. Keying the page on its start remounts it, so no input from the old run survives.
  const run = current(state.analytics)?.start
  // The setup wizard is gone: a new user starts on Home inside the shell. Old #/onboarding links land there too.
  // Home is where every chat starts, so a bare #/chat (old links) lands there too.
  useEffect(() => { if (!p0 || p0 === 'onboarding' || (p0 === 'chat' && !p1 && !modernChat)) go('/home') }, [p0, p1])
  // Apps was renamed Connectors, and Agents > Templates is Agents > Explore. Old links keep their query.
  // 10 Nov 2026: Connectors is its own page (#/connectors). #/apps, #/settings/connectors and #/agents/connectors land there.
  useEffect(() => { if ((p0 === 'agents' && p1 === 'connectors') || (p0 === 'agents' && p1 === 'marketplace' && route.query.sec === 'connectors')) replaceHash('#/connectors' + (route.query.cat ? '?cat=' + route.query.cat : '')) }, [p0, p1, route.query.sec])
  // Signal plays are automation templates now (10 Nov 2026). Their list and builder land on the Signals templates.
  useEffect(() => {
    if (p0 === 'plays' && (p1 === 'signal-new' || (!p1 && route.query.tab === 'signal'))) {
      replaceHash(modernAutomations ? '#/automations/templates?group=signals' : '#/automations?templates=signals')
    }
  }, [p0, p1, route.query.tab])
  // Preferences moved into Settings: old links land on Profile.
  useEffect(() => { if (p0 === 'preferences') replaceHash('#/settings/profile') }, [p0])
  // People became Contacts (19 Oct 2026). Old #/people links land on #/contacts with their query (?q=, ?seg=).
  useEffect(() => { if (p0 === 'people') replaceHash('#/contacts' + (window.location.hash.includes('?') ? '?' + window.location.hash.split('?')[1] : '')) }, [p0])
  // Recordings were removed (19 Oct 2026). Meetings came back on 22 Oct 2026 (Lightfield parity): #/meetings. Old #/calls links land on it.
  useEffect(() => { if (p0 === 'calls') replaceHash('#' + locationWith('/meetings', route.query, {})) }, [p0, route.query])
  /* Reports became Dashboards, then Dashboards was removed (Mothi, 22 Oct 2026: the brief, Raya noticed and Up next already bring
     those numbers to you). Old #/reports and #/dashboards links land on Home. */
  /* Pipeline pages folded into Records and Automate (Mothi, 22 Oct 2026). Accounts are companies, Contacts are people, Opportunities are
     deals: same records and ids. The Journeys list lands on Automations; a journey or run link (#/journeys/<id>) still opens. */
  useEffect(() => {
    const id = p1 && p1 !== 'new' ? '/' + p1 : ''
    if (p0 === 'accounts' && p1) {
      const path = '/crm/companies' + id
      replaceHash('#' + (modernRecordDetails('companies') ? locationWith(path, route.query, {}) : path))
    }
    else if (p0 === 'contacts') {
      const detail = modernRecordDetails('people') && id
      replaceHash('#' + (detail ? locationWith('/crm/people' + id, route.query, {}) : listPathOf('person')))
    }
    else if (p0 === 'opportunities') replaceHash('#' + (p1 ? '/crm/deals/' + p1 : route.query.o ? '/crm/deals/' + route.query.o : '/pipeline'))
    // 1 list per object (9 Nov 2026, src/ia.js): the old generic list #/crm/<object> opens that object's tab in its module, with its
    // search and view kept. Its record pages (#/crm/<object>/<id>) stay. A custom object in the sidebar keeps #/crm/<id> as its page.
    else if (p0 === 'crm' && !p1) replaceHash('#/pipeline')
    // An event has 1 page, its Events page (UX research P2-14): the generic record page for events is not used.
    else if (p0 === 'crm' && p1 === 'events' && p2) replaceHash('#/events/' + p2)
    else if (p0 === 'crm' && p1 && !p2 && OBJECT_OF[p1] && listPathOf(OBJECT_OF[p1]) !== '/crm/' + p1) {
      // The old generic list was a table; Deals opens as a board, so an old deals link asks for the table it used to show.
      const to = listPathOf(OBJECT_OF[p1]), qs = new URLSearchParams({ ...(p1 === 'deals' && !route.query.layout ? { layout: 'table' } : {}), ...route.query }).toString()
      replaceHash('#' + to + (qs ? (to.includes('?') ? '&' : '?') + qs : ''))
    }
    // 10 Nov 2026 (docs/ia-agents-automations-2026-11-10.md): journeys are agent jobs; #/automations is its own list again.
    else if (p0 === 'journeys' && !p1) replaceHash('#/agents/jobs')
    else if (p0 === 'agents' && p1 === 'jobs' && route.query.kind === 'custom') replaceHash('#/automations')
    else if (p0 === 'agents' && p1 === 'marketplace' && route.query.sec === 'automations') {
      replaceHash(modernAutomations ? '#' + locationWith('/automations/templates', route.query, { sec: null }) : '#/automations')
    }
    // 10 Nov 2026 (IA step 2): 1 builder. The step builder's links open New automation, with the words typed so far.
    else if (p0 === 'agents' && p1 === 'new' && p2 === 'custom') replaceHash('#/automations/new' + (route.query.p ? '?p=' + encodeURIComponent(route.query.p) : ''))
    // A step-built job became an automation with the same id: its old job and settings links open it.
    else if (p0 === 'agents' && p1 === 'a' && p2 && autoOf(p2)) replaceHash('#/automations/' + p2)
    else if (p0 === 'skills' && !p1) replaceHash('#/agents/skills')
  }, [p0, p1, p2, route.query.o, route.query.kind, route.query.sec, route.query.p])
  useEffect(() => { if (p0 === 'reports' || p0 === 'dashboards') replaceHash('#/home') }, [p0])
  // Approvals is no longer a page: its links open the approvals drawer over Up next (Done goes to Activity).
  // Up next became Today (23 Oct 2026). Old #/upnext links keep working.
  // Today merged into Home (9 Nov 2026, docs/ia-home-2026-11-09.md): #/today and #/upnext go to Home, their Tasks tab to #/tasks.
  // The standalone Meetings list retains the former Accounts tab as an alias.
  // 9 Nov 2026: 1 list of conversations. The old Team threads list opens it; /team-thread/new and /team-thread/<id> stay.
  useEffect(() => { if (workspaceRedirect) replaceHash('#' + workspaceRedirect) }, [workspaceRedirect])
  useEffect(() => { if (p0 === 'team-thread' && !p1 && !modernThreads) replaceHash('#/chats') }, [p0, p1])
  useEffect(() => {
    if (modernMeetings && p0 === 'accounts' && !p1 && route.query.tab === 'meetings') {
      replaceHash('#' + locationWith('/meetings', route.query, { tab: null }))
    } else if (!modernMeetings && p0 === 'meetings' && !p1) {
      replaceHash('#' + locationWith('/accounts', route.query, { tab: 'meetings' }))
    }
  }, [p0, p1, route.query])
  useEffect(() => {
    if (p0 !== 'upnext' && p0 !== 'today') return
    if (route.query.tab === 'tasks') replaceHash('#' + locationWith('/tasks', modernTasks ? route.query : {}, { tab: null }))
    else replaceHash('#/home')
  }, [p0, route.query])
  useEffect(() => { if (p0 !== 'for-review' || workspaceRedirect) return; if (route.query.tab === 'done') replaceHash('#/activity'); else { replaceHash('#/home'); setApprovals(true) } }, [p0, route.query.tab, workspaceRedirect])
  // Files and RFP autofill's Knowledge merged into Vault (18 Oct 2026). Old links land on the matching tab; a file link keeps ?f=.
  /* Plays refactor (19 Oct 2026): every sequence lives in a journey as its Rhythm. Old sequence links land on the journey.
     A sequence whose play is not made yet (ensurePlays runs on the next change) waits a moment, then lands. */
  const SEQ_TAB = { overview: 'rhythm', tuning: 'writing', people: 'people', settings: 'settings', trigger: 'settings' }
  useEffect(() => {
    if (p0 !== 'sequences') return
    if (!p1) return replaceHash('#/journeys')
    if (p1 === 'new') return replaceHash('#/journeys?new=1')
    const j = (state.journeys || []).find(x => x.sequenceId === p1)
    if (j) replaceHash('#/journeys/' + j.id + '?tab=' + (SEQ_TAB[route.query.tab] || 'rhythm'))
    else if (!(state.sequences || []).some(q => q.id === p1)) replaceHash('#/journeys')
  }, [p0, p1, p2, state.journeys])
  // Shared plays (the Growth-plan play a leader hands to reps) keep their pages under #/plays/<id>. Off the Growth plan they land on Plays.
  const sharedPlay = p0 === 'plays' && p1 && p1 !== 'r' && !journeyById(state, p1) && (p1 === 'new' || p1 === 'signal-new' || [...(state.plays || []), ...(state.signalPlays || [])].some(x => x.id === p1))
  // #/plays/<journeyId> and #/plays/r/<runId> (links from the same day, when journeys were briefly called plays) land on Journeys.
  useEffect(() => { if (p0 === 'plays' && !sharedPlay && route.query.tab !== 'signal') replaceHash('#/journeys' + (p1 ? '/' + p1 : '') + (p2 ? '/' + p2 : '') + (route.query.tab ? '?tab=' + route.query.tab : '')) }, [p0, p1, p2, sharedPlay])
  useEffect(() => { if (sharedPlay && planOf(state).id !== 'team' && p1 !== 'signal-new' && !(state.signalPlays || []).some(x => x.id === p1)) replaceHash('#/journeys') }, [sharedPlay, state.billing?.plan])
  // Preserve the originating view and its filters when opening Settings.
  const currentLocation = locationWith(route.path, route.query, {})
  useEffect(() => {
    if (p0 && !['settings', 'signin', 'invite', 'get-started'].includes(p0)) {
      try { sessionStorage.setItem('raya_settings_back', currentLocation) } catch {}
    }
  }, [p0, currentLocation])
  useEffect(() => {
    if (p0 !== 'settings' || !modernSettings) return
    settingsAt.current = { section: p1 && SETTINGS_TITLE[p1] ? p1 : null }
    replaceHash('#' + settingsReturnPath())
  }, [p0, p1])
  // Set up Raya is a drawer in the shell (8 Dec 2026): #/get-started reopens the previous page with the Setup drawer on top.
  useEffect(() => {
    if (p0 !== 'get-started' || !flags.shell || !modernOnboarding) return
    settingsAt.current = { kind: 'setup' }
    replaceHash('#' + settingsReturnPath())
  }, [p0])
  // Vault became Knowledge base (#/knowledge): Vault was Memory, Files is Made by Raya, RFP autofill's Knowledge is Docs.
  useEffect(() => { const f = route.query.f ? '&f=' + encodeURIComponent(route.query.f) : ''
    if (p0 === 'files') replaceHash('#/knowledge?tab=made' + f)
    // Vault was Memory: that is Settings > Memory now (18 Oct 2026). So is Knowledge base's old Memory tab.
    else if (p0 === 'vault') replaceHash(route.query.f || route.query.tab === 'files' ? '#/knowledge?tab=made' + f : route.query.tab === 'knowledge' ? '#/knowledge' : '#/settings/memory')
    else if (p0 === 'knowledge' && route.query.tab === 'memory') replaceHash('#/settings/memory')
    else if (p0 === 'autofill' && !p1) replaceHash('#/knowledge') }, [p0, p1, route.query.tab])
  useEffect(() => { if (p0 === 'agents' && p1 === 'templates') go('/agents/explore' + (route.query.a ? '?a=' + route.query.a : '')) }, [p0, p1])
  // The 3 job tabs became 1 Jobs tab with a kind filter (VQA 15 Oct 2026). replace: Back skips the old link.
  useEffect(() => { if (p0 === 'agents' && ['outbound', 'inbound', 'custom'].includes(p1) && !p2) replaceHash(p1 === 'custom' ? '#/automations' : '#/agents/jobs?kind=' + p1) }, [p0, p1, p2])
  useEffect(() => {
    if (modernOnboarding && p0 === 'welcome') replaceHash('#' + locationWith('/home', route.query, {}))
    // Thread shell (client, fifth session): no All threads page. The sidebar lists threads and Search finds any of them; the old
    // page's Loops and Archived tabs have nothing to show here. Legacy keeps it.
    if (threadShell && p0 === 'chats') replaceHash('#/home')
  }, [p0, currentLocation])
  // Signed out: any app route moves to #/signin, keeping the route as ?next= so signing in lands there. Signed in: #/signin moves to
  // its ?next= (a website deep link, account.js safeNext), else where the last sign-out left, else Home.
  useEffect(() => {
    const here = window.location.hash.slice(1)
    // StrictMode runs this twice on mount: the 2nd run already sees #/signin?next=..., so it must not replace it again.
    if (!state.session && /^\/(signin|invite)/.test(here)) return
    if (!state.session && p0 && p0 !== 'signin' && p0 !== 'invite') replaceHash('#/signin' + (p0 !== 'home' && safeNext(here) ? '?next=' + encodeURIComponent(here) : ''))
    else if (state.session && p0 === 'signin' && !(modernAuth && route.query.invite)) replaceHash('#' + (safeNext(route.query.next) || state.returnTo || '/home'))
  }, [p0, !!state.session, route.query.invite])
  // Links saved before the data model change carry old ids (#/accounts/acme, ?o=o1, #/agents/a/a-ny). model.js remapRoute rewrites
  // them through the remap table. replace, not go: Back then skips the old link instead of landing on it and bouncing forward again.
  // Until the new link loads, no page renders, so an old id never shows a 'not found' page for a frame.
  const remapTo = remapRoute(window.location.hash.slice(1), state)
  useEffect(() => { if (remapTo) replaceHash('#' + remapTo) }, [remapTo, route.path, route.query])
  // Has this page load moved between routes? Then #/demo's Close can go back; a demo opened as the first page goes to Agents > Outbound.
  const entry = useRef(route.path), [moved, setMoved] = useState(false)
  const previousPath = useRef(route.path)
  useEffect(() => {
    if (flags.shell && previousPath.current !== route.path) {
      const isAutomationOverlay = automationModule && (p1 === 'new' || previousPath.current === '/automations/new')
      previousPath.current = route.path
      if (isAutomationOverlay) return
      const frame = requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }))
      return () => cancelAnimationFrame(frame)
    }
  }, [route.path])
  useEffect(() => { if (route.path !== entry.current) setMoved(true) }, [route.path])
  // Peerlist's route bar and skeleton hold (10 Nov 2026): timed, since the data is already here. PageGuard.jsx says when.
  const load = useRouteLoad(route.path, route.parts[0])

  // Rendered on every layout: the metrics panel opens from the user menu, the ConnectSheet from any connect entry point, search from Cmd K.
  const overlays = <>
    {connectReq && <ConnectSheet key={connectReq.id} req={connectReq} onClose={closeConnect} />}
    {searching && !flags.shell && <GlobalSearch onClose={closeSearch} />}
    {keys.open && state.session && <ShortcutSheet onClose={keys.close} />}
    {approvals && state.session && !flags.shell && <ApprovalsDrawer onClose={() => setApprovals(false)} />}
    {flags.shell && state.session && ['needs', 'updates'].includes(route.query.inbox) && <ApprovalsDrawer shell
      scope={route.query.scope}
      renderJobQueue={flags.pages.agents ? jobId => <Suspense fallback={<PageSkeleton />}><ToReview key={jobId} jobId={jobId} /></Suspense> : undefined}
      renderInbox={flags.pages.inbox ? (tab, onTab, scope) => <Suspense fallback={<PageSkeleton />}><Inbox embedded tab={tab} onTab={onTab} scope={scope} /></Suspense> : undefined}
      initialTab={route.query.inbox}
      onTabChange={inbox => navigation.replace(locationWith(route.path, route.query, { inbox }))}
      detail={readPeek(route.query.peek)} onRecord={openInboxRecord} onBack={closeInboxRecord}
      onClose={closeInbox} />}
    {state.session && <StageGateHost />}
    {inviteOpen && state.session && <InviteModal onClose={() => setInviteOpen(false)} />}
    {/* Slash commands (store.jsx command): each destructive one opens its confirm here, on every page. */}
    {state.session && confirmAsk?.kind === 'clear' && <ClearConfirm ask={confirmAsk} onClose={() => askFor(null)} />}
    {state.session && confirmAsk?.kind === 'disconnect' && state.conn[confirmAsk.app] && <DisconnectConfirm name={confirmAsk.app} onClose={() => askFor(null)} />}
    {state.session && confirmAsk?.kind === 'delete' && <Suspense fallback={null}><DeleteAccountModal onClose={() => askFor(null)} /></Suspense>}
    {/* A toast with an action (Undo, Done) takes clicks; a plain one never blocks the page. */}
    {flags.shell ? <Toast open={!!toast} status={toast?.status} title={typeof toast?.text === 'function' ? toast.text(state) : toast?.text}
      action={toast?.action ? { label: toast.action.label, onClick: () => { const run = toast.action.onClick; dismissToast(); run() } } : null}
      onDismiss={dismissToast} onPointerEnter={() => holdToast(true)} onPointerLeave={() => holdToast(false)} onFocus={() => holdToast(true)} onBlur={() => holdToast(false)} />
    : <div className={'toast' + (toast ? ' show' : '') + (toast?.action ? ' act' : '')} role="status" onPointerEnter={() => holdToast(true)} onPointerLeave={() => holdToast(false)} onFocus={() => holdToast(true)} onBlur={() => holdToast(false)}>{typeof toast?.text === 'function' ? toast.text(state) : toast?.text}{toast?.action && <button className="toast-button" onClick={() => { const run = toast.action.onClick; dismissToast(); run() }}>{toast.action.label}</button>}</div>}
  </>

  // #/demo (Proposed): a player outside the rail and shell, with its own control bar instead of PageHead.
  if (p0 === 'demo') return <><Suspense fallback={null}><OutboundDemo canBack={moved} /></Suspense>{overlays}</>
  // Entry (Proposed): the invite page works signed in or out. Signed out, every other route shows sign-in (the effect above moves the URL).
  if (p0 === 'invite') return <>{announcer}<InviteLanding code={p1} modern={modernAuth} />{overlays}</>
  if (!state.session || p0 === 'signin') return <>{announcer}<SignIn invite={route.query.invite} mode={route.query.mode} next={route.query.next} modern={modernAuth} />{overlays}</>

  const dealRecordPilot = flags.shell && flags.pages.deals && flags.pages.records && p0 === 'crm' && p1 === 'deals' && !!p2
  const dealRecordOwnsPeek = dealRecordPilot && /^(compose$|(?:email|file|person|company|meeting):[\w.-]+(?:~reply)?$)/.test(route.query.peek || '') && !route.query.related
  const showPeek = (path, object, id, event) => {
    if (window.matchMedia('(max-width: 47.99rem)').matches) return go(path)
    const next = locationWith(route.path, route.query, { peek: object + ':' + id, related: null, inbox: null, scope: null })
    if (route.query.peek) navigation.replace(next)
    else {
      const candidate = event?.currentTarget instanceof HTMLElement ? event.currentTarget : document.activeElement
      if (candidate instanceof HTMLElement && candidate !== document.body) {
        peekFrom.current = { trigger: candidate, path: route.path }
      }
      openedPeekHere.current = locationWith(route.path, route.query, { peek: null })
      go(next)
    }
  }
  const detailPilot = modernRecordDetails(p1) ? {
    navigation,
    onOpenRecord: (object, id, event) => showPeek(recordPath(object, id), object, id, event),
    onReviewRecord: (object, id, event) => openInbox(`record:${object}:${id}`, event?.currentTarget || document.activeElement),
  } : undefined
  let page = null
  if (remapTo || workspaceRedirect) page = null
  // Welcome (22 Oct 2026, after Pipedrive): the real app renders under the setup card, blurred.
  else if (p0 === 'home' || p0 === 'welcome') page = <Home />
  else if (p0 === 'brief') page = <Brief section={route.query.s} />
  else if (p0 === 'inbox' && flags.shell) page = <Inbox tab={p1 === 'decided' ? p1 : route.query.tab} filter={route.query.f}
    scope={flags.pages.agents || flags.pages.inbox || (flags.pages.records && readRecordScope(route.query.scope)) ? route.query.scope : undefined} />
  else if (p0 === 'review' || p0 === 'inbox') page = <Review tab={route.query.tab} />
  else if (p0 === 'chat') page = <Chat key={p1 || 'new'} id={p1} />
  else if (p0 === 'agents' && p1 === 'new') page = p2 === 'custom' ? null : <NewOutbound key={route.path + (route.query.p || '') + (route.query.kind || '')} />
  // A job's settings stay at #/agents/a/<id>/settings. Its old thread link opens its teammate's chat (AgentChat redirects).
  else if (p0 === 'agents' && p1 === 'a' && autoOf(p2)) page = null
  else if (p0 === 'agents' && p1 === 'a') page = p3 === 'settings' ? <AgentDetail key={p2} id={p2} modern={modernJobSettings} /> : <AgentChat key={p2} id={p2} />
  // A teammate's chat (Proposed): every job they own in 1 thread. ?job= focuses 1 job.
  // New message (Proposed): 'To:' picks a teammate or opens Hire.
  // Team threads (Proposed): several teammates in 1 thread. #/team-thread lists them, /new starts one, /<id> is 1 thread.
  else if (p0 === 'team-thread') page = p1 && p1 !== 'new' ? <TeamThread key={p1} id={p1} /> : <TeamThreads key={p1 || 'all'} isNew={p1 === 'new'} />
  else if (p0 === 'team' && p1 === 'new') page = <NewChat />
  else if (p0 === 'team' && p1) page = <TeammateChat key={p1} id={p1} focus={route.query.job} />
  else if (p0 === 'team') page = <Agents tab="team" />
  else if (p0 === 'agents') page = flags.shell && flags.pages.agents
    ? <AgentsPilot tab={p1} legacy={Agents} modernActivity={modernActivity} onOpenApproval={jobId => openInbox(`batch:${jobId}`)} />
    : <Agents tab={modernActivity && p1 === 'activity' ? 'runs' : p1} modernActivity={modernActivity} />
  else if (p0 === 'accounts') page = modernMeetings && !p1 && route.query.tab === 'meetings' ? null
    : p1 ? <RecordPage key={p1} slug="companies" id={p1} /> : <AccountsHub tab={route.query.tab} onPeek={({ object, id }, event) => showPeek(recordPath(object, id), object, id, event)} onInbox={openInbox} />
  // Deals: 1 list. A custom object homed to Deals (src/ia.js) adds a tab beside it.
  else if (p0 === 'pipeline') page = route.query.tab && route.query.tab !== 'deals' && hubTabs('pipeline').some(t => t.id === route.query.tab)
    ? customList(route.query.tab) ? <CustomRecordsList key={route.query.tab} object={OBJECT_OF[route.query.tab]}
      query={route.query} moduleTabs={<ModuleTabs nav="pipeline" value={route.query.tab} />} />
      : <RecordIndex key={route.query.tab} slug={route.query.tab} title="Deals" head={<ModuleTabs nav="pipeline" value={route.query.tab} />} />
    : flags.shell && flags.pages.deals ? <DealsPilot Records={RecordIndex} query={route.query}
      moduleTabs={hubTabs('pipeline').length > 1 ? <ModuleTabs nav="pipeline" value="deals" /> : undefined}
      onPeek={({ object, id }, event) => showPeek('/crm/deals/' + id, object, id, event)} onInbox={openInbox} />
    : <RecordIndex key="pipeline" slug="deals" title="Deals" head={hubTabs('pipeline').length > 1 ? <ModuleTabs nav="pipeline" value="deals" /> : null} defaultLayout="board" />
  else if (p0 === 'get-started') page = <Guide tab={route.query.tab} modern={modernOnboarding} />
  else if (p0 === 'tasks') page = modernTasks ? <TasksPilot /> : <Tasks />
  else if (p0 === 'pipeline-review') page = <PipelineReview />
  else if (p0 === 'build') page = <Build modern={modernOnboarding} />
  else if (p0 === 'events') page = <Events key={p1 || 'all'} id={p1} tab={route.query.tab} />
  else if (p0 === 'signals') page = <Signals />
  else if (p0 === 'activity') page = <ActivityPage filter={route.query.f || 'all'} modern={modernActivity} />
  else if (dealRecordPilot) page = <DealRecordPilot key={p2} id={p2} tab={route.query.tab} navigation={navigation} legacy={RecordPage} />
  else if (p0 === 'crm' && !p2 && customList(p1) && listPathOf(OBJECT_OF[p1]) === route.path) {
    page = <CustomRecordsList key={p1} object={OBJECT_OF[p1]} query={route.query} />
  }
  else if (p0 === 'crm') page = p2 ? (p1 === 'events' ? null : <RecordPage key={p2} slug={p1} id={p2} detailPilot={detailPilot} />) : OBJECT_OF[p1] && listPathOf(OBJECT_OF[p1]) === '/crm/' + p1 ? <RecordIndex key={p1} slug={p1} /> : null
  else if (p0 === 'connectors') page = <Connectors modern={flags.shell && flags.pages.connectors} />
  else if (p0 === 'artifacts' || p0 === 'apps') page = <Artifacts key={p1 || 'all'} id={p1} modern={flags.shell && flags.pages.artifacts} />
  else if (p0 === 'knowledge') page = <Vault query={route.query} modern={flags.shell && flags.pages.knowledge} />
  else if (p0 === 'customers') page = <Customers />
  // Inbox-first setup for a team new to CRM (21 Oct 2026, docs/mvp-data-onboarding.md S1).
  // The 4-step setup wizard is gone (11 Nov 2026, Mothi: "too cliche saas onboarding not like chatgpt"). Its links open the chat onboarding.
  else if (p0 === 'setup') page = <Build modern={modernOnboarding} />
  // Journeys (19 Oct 2026): #/journeys, #/journeys/<id>?tab=, #/journeys/r/<runId>. Shared plays (Growth plan, id team) keep #/plays/<id>.
  else if (p0 === 'journeys') page = p1 === 'r' ? <RunPage key={p2} id={p2} modern={modernJourneys} /> : p1 ? <PlayPage key={p1} id={p1} tab={route.query.tab} modern={modernJourneys} /> : <PlaysList tab={route.query.tab} />
  else if (p0 === 'plays') page = sharedPlay ? <Plays key={p1} id={p1} /> : null
  else if (p0 === 'autofill' && p1) page = <Autofill key={p1} id={p1} />
  else if (p0 === 'meetings' && (p1 || modernMeetings)) page = <Meetings key={p1 || 'all'} id={p1} modern={modernMeetings} />
  else if (p0 === 'skills') page = <Skills key={p1 || 'all'} id={p1} query={route.query} />
  else if (p0 === 'automations') page = <Automations key={automationModule ? 'module' : p1 || 'all'}
    id={p1} section={p2} query={route.query} navigation={navigation} modern={modernAutomations} />
  else if (p0 === 'import') page = <Import query={route.query} modern={flags.shell && flags.pages.import} />
  else if (p0 === 'chats') page = <Chats />
  else if (p0 === 'projects') page = <Projects />
  else if (p0 === 'threads') page = modernThreads && !p2 && (!p1 || p1 === 'loops' || p1 === 'archived')
    ? <Chats section={p1} modern /> : <NotFound onSearch={openSearch} />
  else if (p0 === 'cycle') page = <Cycle />
  else if (p0 === 'tokens') page = <Tokens />
  else if (p0 === 'settings') page = modernSettings ? <PageSkeleton /> : <Settings key={p1 || 'hub'} section={p1} query={route.query} modern={modernSettings} />
  // Every route above, plus the old links the effects above move on. Anything else is a page that does not exist (8 Nov 2026).
  else if (!KNOWN_ROUTES.has(p0)) page = <NotFound onSearch={openSearch} />

  if (flags.shell) {
    const nav = buildNav({
      tasksUnderHome: modernTasks,
      meetingsUnderHome: false, // Meetings is its own Records item, like the live build (8 Dec 2026)
      canonicalThreads: modernThreads,
      needsAttention: updatesOf(state).length + (state.drafts || []).filter(d => d.status === 'pending' && canReadJobWork(state, d)).length,
      waitingAgents: leadsFirst(teamOf(state, agentPending)).filter(({ status }) => status.state === 'needs-you').length,
      customRecords: customObjectsList().filter(object => object.inSidebar).map(object => ({
        id: object.id, label: object.label, href: '/crm/' + object.id, icon: 'record',
      })),
      recentThreads: threadsOf(state).filter(thread => canAccessThreadChat(thread, state.user?.Id)).map(thread => ({
        id: thread.id, label: thread.title, href: '/team-thread/' + thread.id,
      })),
    })
    const peek = readPeek(route.query.peek)
    const relatedPeek = peek && readPeek(route.query.related)
    const closePeek = () => {
      if (relatedPeek) {
        const first = locationWith(route.path, route.query, { related: null })
        const pushed = openedPeekLevel.current === first
        openedPeekLevel.current = null
        if (pushed) navigation.back(first)
        else navigation.replace(first)
        return
      }
      const base = locationWith(route.path, route.query, { peek: null, related: null })
      const owned = openedPeekHere.current === base
      openedPeekHere.current = null
      if (owned) navigation.back(base)
      else navigation.replace(base)
    }
    const openRelated = target => {
      openedPeekLevel.current = locationWith(route.path, route.query, { related: null })
      go(locationWith(route.path, route.query, { related: target.object + ':' + target.id }))
    }
    const toggleAsk = () => guardUtility(() => {
      setUtility(null)
      if (!askHere) {
        document.querySelector('main textarea')?.focus()
        return
      }
      dispatch({ type: 'set', key: 'sideChat', value: state.sideChat ? null : 'new' })
    })
    const toggleUtility = (id, trigger) => guardUtility(() => {
      utilityFrom.current = trigger
      if (state.sideChat) dispatch({ type: 'set', key: 'sideChat', value: null })
      // A section opened straight from a link (Plans) is its own drawer: the gear then opens the Settings index instead of closing.
      if (utility === id && !utilitySection) closeUtility()
      else if (utility === id) { setUtilitySection(null); setUtility(null); requestAnimationFrame(() => setUtility(id)) }
      else { setUtilitySection(null); setUtility(id) }
    })
    const pageActions = [
      ...(p0 === 'crm' && p2 ? [{ id: 'ask-record', label: 'Ask Raya about this record', icon: 'chat', onSelect: () => dispatch({ type: 'set', key: 'sideChat', value: 'new' }) }] : []),
      ...(p0 === 'pipeline' ? [{ id: 'deal-inbox', label: 'Open deal inbox', icon: 'inbox',
        onSelect: () => openInbox('deal') }] : []),
    ]
    return <>
      <a className="skip-link" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to main content</a>
      {announcer}
      <Suspense fallback={<PageSkeleton />}>
        {threadShell ? <ThreadShell path={currentLocation} onNavigate={to => {
          sidebarNav.current = true
          // Sidebar navigation opens the page full width (9 Dec 2026, client): the chat column belongs only to an item opened from a
          // card inside a chat, like Claude, so it closes when you go somewhere from the sidebar.
          if (state.sideChat) dispatch({ type: 'set', key: 'sideChat', value: null })
          go(to)
        }} onSearch={openSearch}
          threads={state.chats.filter(chat => canAccessThreadChat(chat, state.user?.Id)).map(chat => chat.kind !== 'onboarding' ? chat : (() => {
            // Plan A: the Getting started thread carries its setup ring and "2 of 4" while setup is open.
            const open = onboardingThreadOpen(state), p = onboardingProgress(state)
            return { ...chat, lead: open ? <Ring n={p.done} total={p.total} size={16} /> : null, meta: open ? `${p.done} of ${p.total}` : undefined }
          })())}
          onRenameThread={(id, title) => dispatch({ type: 'chatPatch', id, patch: { title } })}
          onPinThread={(id, on) => dispatch({ type: 'chatPatch', id, patch: { pinned: on } })}
          onDeleteThread={id => { dispatch({ type: 'chatDelete', id }); if (p0 === 'chat' && p1 === id) go('/home') }}
          inboxCount={nav.find(item => item.id === 'inbox')?.badge ?? 0}
          // Inbox is a page in the main area, like Projects (9 Dec 2026, client: "not a sheet").
          onInbox={() => { if (state.sideChat) dispatch({ type: 'set', key: 'sideChat', value: null }); setUtility(null); go('/inbox') }}
          setup={onboardingThreadOpen(state) ? (() => { const p = onboardingProgress(state)
            return { done: p.done, total: p.total, ring: <Ring n={p.done} total={p.total} size={16} />, onOpen: () => openOnboarding({ state, dispatch, newId, go }) } })() : undefined}
          customRecords={customObjectsList().map(object => ({ id: object.id, label: object.label, href: listPathOf(object.id), match: ['/crm/' + object.id] }))}
          phone={<PhoneStrip />}
          userMenu={<UserMenu align="left up" compact named onSearch={openSearch} />} banner={<>
            <AdminBanner />
            {/* Plan B: sample data is labelled everywhere while it is loaded, with Remove beside the label. */}
            {state.sampleData && <div data-sample-strip="" role="status"><span data-sample-tag="">Sample</span>Demo deals are loaded so you can try Raya.
              <button type="button" onClick={() => dispatch({ type: 'sampleRemove' })}>Remove sample data</button></div>}
            {persistenceIssue && <div data-shell-offline="" role="status">
              {persistenceIssue.kind === 'conflict' ? 'This workspace changed in another tab.' : 'Raya could not save changes on this device.'}
              {persistenceIssue.kind === 'conflict' && <button className="link-button" onClick={reloadWorkspace}>Reload</button>}
            </div>}
          </>} askPanel={<SideChat />} onAsk={askHere ? () => dispatch({ type: 'set', key: 'sideChat', value: lastAsk.current && (state.chats || []).some(c => c.id === lastAsk.current) ? lastAsk.current : 'new' }) : undefined} askOpen={askHere && !!state.sideChat}>
          <main className="main" id="main" tabIndex={-1} key={run}><PageError key={automationModule ? '/automations/module' : route.path} resetKey={route.path}>
            <Suspense fallback={<PageSkeleton />}>{page}</Suspense>
          </PageError></main>
          {/* Ask Raya (9 Dec 2026, client): the glass ask box at the bottom of the page, plain neutral glass in the thread shell.
              Sending opens the chat column on the left (plan L). */}
          {askHere && !state.sideChat && !utility && <AskDock />}
        </ThreadShell> : <AppShell nav={nav} path={currentLocation} workspace="Raya workspace"
          onSearch={openSearch} onAsk={modernChat && ['chat', 'team', 'team-thread'].includes(p0) ? undefined : askHere || p0 === 'chat' || p0 === 'team-thread' ? toggleAsk : undefined} activeAsk={!!state.sideChat} onNavigate={go}
          onUtility={toggleUtility} activeUtility={utility} activeInbox={Boolean(route.query.inbox)} onInbox={trigger => guardUtility(() => {
            setUtility(null)
            inboxFrom.current = { trigger, path: route.path }
            openInbox()
          })}
          userMenu={<UserMenu align="right" compact onSearch={openSearch} />} banner={<>
            <AdminBanner />
            {persistenceIssue && <div data-shell-offline="" role="status">
              {persistenceIssue.kind === 'conflict' ? 'This workspace changed in another tab.' : 'Raya could not save changes on this device.'}
              {persistenceIssue.kind === 'conflict' && <button className="link-button" onClick={reloadWorkspace}>Reload</button>}
            </div>}
          </>} askPanel={<SideChat />}>
          <main className="main" id="main" tabIndex={-1} key={run}><PageError key={automationModule ? '/automations/module' : route.path} resetKey={route.path}>
            <Suspense fallback={<PageSkeleton />}>{page}</Suspense>
          </PageError></main>
          {/* Ask Raya lives in a page-aware glass ask box at the bottom (user, 8 Dec 2026), not a top-bar button. */}
          {askHere && !utility && <AskDock />}
        </AppShell>}
      </Suspense>
      {!modernOnboarding && p0 === 'welcome' && <Suspense fallback={null}><Welcome /></Suspense>}
      <Suspense fallback={null}>
        {utility && <WorkspaceDrawers key={utility} kind={utility} triggerRef={utilityFrom}
          onClose={() => guardUtility(closeUtility)} onGuard={guardUtility} connectOpen={Boolean(connectReq)}
          section={utilitySection} onSection={setUtilitySection} />}
      </Suspense>
      <ConfirmDialog open={Boolean(pendingUtility)} returnFocusRef={utilityEditFrom}
        onOpenChange={open => { if (!open) setPendingUtility(null) }}
        title="Discard changes?" description="Your edits to these settings will be lost."
        tone="error" primary={{ label: 'Discard changes', onSelect: () => pendingUtility?.() }}
        secondary={{ label: 'Keep editing' }} />
      <Suspense fallback={null}><CommandPalette open={searching} onClose={closeSearch} onNavigate={go} onPeek={showPeek} actions={pageActions} nav={nav} path={route.path} />
        {peek && !route.query.inbox && !dealRecordOwnsPeek && <RecordPeek target={relatedPeek || peek} level={relatedPeek ? 2 : 1}
          onClose={closePeek} onOpenRelated={openRelated} onNavigate={navigation.replace} />}</Suspense>
      {overlays}
      <SyncDriver />
      {!(modernOnboarding && p0 === 'home') && <SyncToast />}
    </>
  }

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
      {!modernOnboarding && p0 === 'welcome' && <Suspense fallback={null}><Welcome /></Suspense>}
      {overlays}
      <SyncDriver />
      {!(modernOnboarding && p0 === 'home') && <SyncToast />}
    </div>
  )
}
