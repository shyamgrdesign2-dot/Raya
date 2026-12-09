import { useEffect, useRef, useState } from 'react'
import { OBJECT_OF, customObjectsList } from '../crm'
import { homeOf } from '../ia'
import { useCs } from '../data/crmSettings'
import { SECTION_OF } from './SectionTabs'
import { createPortal } from 'react-dom'
import Icon from '../icons'
import { DEFAULT_JOBS, JOBS, NAV, NEEDS, ROLES } from '../data'
import { nextMeeting } from '../calendar'
import { useStore } from '../store'
import { Menu, Meter, Modal } from './ui'
import { SegmentedControl } from './patterns/section-toolbar'
import { Badge } from './ui/badge'
import Face, { FaceStack } from './Face'
import { TEAMMATE, routedMate, teamOf, teamPath } from '../teammates'
import { RunCard, SuccessStrip } from './Outputs'
import { RunHeadSlot, ShellReply } from './run-head-slot'
import { BookedChips, DocAnswer, SlotsCard, TriageCard, UserLine } from './Assist'
import { JourneyProposal } from './JourneySequence'
import { SegmentProposal } from './SegmentCard'
import { DemoButton, OutboundRunLive } from './OutboundRun'
import { current, firstWin } from '../metrics'
import { JOB_CHIP, crmReq, runStatus } from '../jobs'
import { appFor, has, holdsNeed } from '../connect'
import { searchHint, searchKeys } from './GlobalSearch'
import { Help, WhatsNew, markNewsSeen, newsUnseen } from './RailPanels'
import { creditsOf, fmtCredits, planOf, withFrom } from '../billing'
import { accountName, liveId } from '../model'
import { InsightAnswer } from './Insights'
import { RfpCard } from './RfpCard'
import { SettingsNav } from './SettingsNav'
import { NotificationsRow } from './ReviewTable'
import { OBJECTS } from '../crm'
import { SEED_VIEWS } from '../data/crmViews'
import { activeRun, nowLine, runsOf, syncPct, syncing } from '../sync'
import { SkillRunCard, SkillAskReply } from './SkillRun'
import { RecentChats } from './RecentChats'
import { LoopMark, LoopChanges } from './Loop'
import { fmtSize } from '../uploads'
import { guideOf } from '../guide'
import { flags, threadShell } from '../app/flags'
import { checklistIsDismissed, onboardingGuideOf } from '../features/first-run-wave/model'
import { ReplyBar } from './ReplyBar'
import { ChevronDown, Icon as RayaIcon, iconNames } from '@/components/icons'
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'
import { threadCast, threadCharacter } from '@/features/conversations/thread-character'
import { Bubbles, PendingReply, QuickReplies, TopicChip, isFresh } from './AgentState'
import { Ring } from './Ring'
import { THEMES, setTheme } from '../theme'
import { useBrowserTheme } from '../features/settings-wave/use-browser-theme'
import { OptionChip } from './OutputCard'
import { ImportReply } from '../features/agent-blocks/import-reply'
import { ShowcaseReply } from '../features/showcase-thread'
import { SetupMention, openOnboarding, onboardingProgress } from '../features/onboarding-thread'

/* Plays show only on the Growth plan, id team (18 Oct 2026): shared plays hand work from a leader to reps, so a solo workspace has no use for
   them. Signal plays became a sequence's Start when tab. */
export const navFor = state => NAV_ALL.filter(n => n !== '-')
/* The nav, plus Plays (Proposed, 18 Oct 2026, after Rox GefvL2XtDEI) after Opportunities. RFP autofill and Files were here too:
   RFP is now a job you ask Raya for in chat, and Files is a tab of Knowledge base, with Docs and Memory (18 Oct 2026). */
// Customers is a tab of Accounts (components/SectionTabs.jsx). Plays replaced Journeys, Sequences and the Team-plan Plays (19 Oct 2026).
const WORK_NAV = [
]
const NAV_ALL = (() => { const i = NAV.findIndex(n => n.id === 'opportunities'); return [...NAV.slice(0, i + 1), ...WORK_NAV, ...NAV.slice(i + 1)] })()

export function Logo() {
  return <span className="logo-box"><Icon name="spark" /></span>
}

/* Profile menu, as on Sarvam Indus: rail foot on desktop, top bar at 900px and below. Opens above the row. Real items first
   (Settings, Plans and billing, Support, Report a problem), then the 'Prototype only' items, then Log out. Confirms are portalled to body so the rail's hover and stacking do not touch them. */
// onNews and onHelp (22 Oct 2026): What's new and Help moved from the sidebar foot into this menu (Mothi). Without them (top bar on phones),
// Help goes to Support and What's new is left out.
/* Credits coin (8 Dec 2026): the exact bulk coin glyph the user supplied (a disc with a diamond), in currentColor. */
const CreditCoin = () => <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" focusable="false" className="shrink-0">
  <path opacity=".4" fill="currentColor" d="M19.0278 4.925C21.8778 7.775 22.7478 12.065 21.1978 15.795C19.6578 19.525 16.0178 21.955 11.9778 21.955C7.93781 21.955 4.30781 19.525 2.75781 15.795C1.21781 12.065 2.06781 7.775 4.91781 4.925C8.81781 1.025 15.1278 1.025 19.0278 4.925Z" />
  <path fill="currentColor" d="M16.433 12.0121L11.957 7.53613L7.48105 12.0121L11.957 16.4881L16.433 12.0121Z" />
</svg>
const THEME_ICON = { system: 'monitor', light: 'sun', dark: 'moon' }
export function UserMenu({ align = 'left up', onNews, onHelp, onSearch, unseen, compact = false, named = false }) {
  const { state, go, dispatch, notify, reset, signOut, newId } = useStore()
  const [confirm, setConfirm] = useState(null)
  const [panel, setPanel] = useState(null)
  const [compactNewsUnseen, setCompactNewsUnseen] = useState(newsUnseen)
  // Appearance in Ben's menu (10 Nov 2026, Mothi): the same choice as Settings, Account, Appearance, 1 click away.
  const theme = useBrowserTheme()
  const pickTheme = (id, label) => { setTheme(id); notify(id === 'system' ? 'Raya follows your computer' : `${label} mode is on`) }
  const workspaceMenu = compact && flags.shell
  const shellMenu = flags.shell // 8 Dec 2026: the profile menu changes apply wherever the shell renders it
  const modernSetup = workspaceMenu && flags.pages.onboarding
  // Thread shell (plan A): setup progress is the Getting started thread's own (4 decisions); done once that thread closes.
  // Skipped steps keep the ring open after setup closes (plan B), so Set up Raya stays here until they are done.
  const g = threadShell && state.stage === 'new' ? onboardingProgress(state)
    : modernSetup ? onboardingGuideOf(state) : guideOf(state)
  const hiddenSetup = modernSetup ? checklistIsDismissed(state) : state.gettingStartedHidden
  const openNews = workspaceMenu ? () => {
    markNewsSeen()
    setCompactNewsUnseen(false)
    setPanel('news')
  } : onNews
  const hasNews = workspaceMenu ? compactNewsUnseen && (state.stage !== 'new' || !!state.firstApprovalAt) : unseen
  const restoreSetup = () => {
    dispatch({ type: 'set', key: 'gettingStartedHidden', value: false })
    if (modernSetup && state.stage === 'new') {
      dispatch({ type: 'set', key: 'firstRun', value: { ...state.firstRun, checklistRestoredAt: new Date().toISOString() } })
    }
    go('/home')
  }
  const fresh = () => { setConfirm(null); reset('new'); go('/home'); notify('New user started') }
  // Setup progress (8 Dec 2026, user): a tag with a ring beside the avatar until setup is done. No ring on the avatar: the tag already says it.
  // Thread shell (9 Dec 2026, client): the sidebar foot is the avatar only; setup lives in this menu and reopens the onboarding thread.
  const setupPending = !threadShell && modernSetup && g.done < g.total && !hiddenSetup
  const openSetup = () => { if (threadShell && state.stage === 'new') openOnboarding({ state, dispatch, newId, go }); else go('/get-started') }
  const setupLabel = `Set up Raya, ${g.done} of ${g.total} done`
  return (
    <>
      {setupPending && <button type="button" className="topbar-setup-tag" data-topbar-setup="" aria-label={setupLabel} title={setupLabel} onClick={() => go('/get-started')}>
        <Ring n={g.done} total={g.total} size={16} /><span>Setup</span><span className="topbar-setup-count">{g.done}/{g.total}</span>
      </button>}
      {/* Grouped (22 Oct 2026, Mothi: "too clumsy"): who you are on top, then account, then help, then prototype tools, then Log out.
         1 line per row; extra detail sits on the right as meta, never as a 2nd line. Support lives inside Help. */}
      <Menu align={align} width={shellMenu ? 288 : 260} items={[
        { label: state.user.Name, sub: state.user.Email, lead: <span className={'avatar user-menu-avatar' + (shellMenu ? ' user-avatar' : '')}>{shellMenu ? userInitials(state.user.Name) : state.user.Name[0]}</span>, className: workspaceMenu ? 'raya-profile-identity' : undefined, onClick: () => go('/settings/profile') },
        '-',
        // Setup (Mothi, 22 Oct 2026: moved from the sidebar foot into this menu). Gone when every step is done.
        ...(g.done < g.total && (!modernSetup || !hiddenSetup) ? [{ label: 'Set up Raya', lead: <Ring n={g.done} total={g.total} size={16} />, meta: shellMenu ? <Badge variant="neutral">{g.done} of {g.total}</Badge> : `${g.done} / ${g.total}`, className: 'mi-setup', aria: `Setup, ${g.done} of ${g.total} done`, onClick: openSetup }] : []),
        // Plan B: sample data is always one click from gone.
        ...(state.sampleData ? [{ label: 'Remove sample data', icon: 'trash', onClick: () => { dispatch({ type: 'sampleRemove' }); notify('Sample data removed') } }] : []),
        // 8 Dec 2026 (user): Settings has its own top-bar button, so the shell menu does not repeat it.
        ...(shellMenu ? [] : [{ label: 'Settings', icon: 'gear', onClick: () => go('/settings') }]),
        { label: shellMenu ? 'Plan and credits' : 'Plans and billing', icon: 'wallet', meta: shellMenu ? <Badge variant="warning" className="menu-tag-credits"><CreditCoin />{fmtCredits(creditsOf(state))} {creditsOf(state) === 1 ? 'credit' : 'credits'}</Badge> : `${fmtCredits(creditsOf(state))} ${creditsOf(state) === 1 ? 'credit' : 'credits'}`, onClick: () => go(withFrom('/settings/plans', 'user_menu')) },
        '-',
        ...(openNews ? [{ label: "What's new", icon: 'news', meta: hasNews ? (shellMenu ? <Badge variant="success" className="menu-tag-new">New</Badge> : 'New') : undefined, onClick: openNews }] : []),
        { label: 'Keyboard shortcuts', icon: 'bolt', meta: shellMenu ? undefined : '?', onClick: () => window.dispatchEvent(new Event('raya:shortcuts')) },
        { label: 'Help', icon: 'help', onClick: workspaceMenu ? () => setPanel('help') : onHelp || (() => go((window.location.hash.slice(1).startsWith('/settings/support') ? window.location.hash.slice(1) : '/settings/support?here=' + encodeURIComponent(window.location.hash.slice(1))))) },
        { label: 'Report a problem', icon: 'flag', onClick: () => go('/settings/support?topic=' + encodeURIComponent('Something broke') + '&at=' + encodeURIComponent(window.location.hash.slice(1))) },
        ...(hiddenSetup && (!modernSetup || g.done < g.total) ? [{ label: 'Show getting started', icon: 'checklist', onClick: restoreSetup }] : []),
        '-',
        // 8 Dec 2026 (user): after Help, before the prototype tools. In the shell, Appearance is 1 segmented switch with icons, not 3 radio rows.
        ...(shellMenu ? [{ custom: <div className="user-menu-theme">
          <SegmentedControl label="Appearance" value={theme} options={THEMES.map(([id, label]) => ({ value: id, label, icon: THEME_ICON[id] }))}
            onChange={id => pickTheme(id, THEMES.find(t => t[0] === id)?.[1])} /></div> }]
          : [{ heading: 'Appearance' }, ...THEMES.map(([id, label]) => ({ label, check: theme === id, onClick: () => pickTheme(id, label) }))]),
        '-',
        { heading: 'Prototype only' },
        { label: 'Start as new user', icon: 'refresh', onClick: () => setConfirm('fresh') },
        { label: 'Switch to repeat user', icon: 'history', onClick: () => { reset('repeat'); go('/home'); notify('Repeat user loaded') } },
        '-',
        { label: 'Log out', icon: 'logout', danger: true, onClick: () => signOut() },
].map(it => shellMenu && it && it.icon ? { ...it, icon: undefined, lead: <RayaIcon name={it.icon} size="sm" /> } : it)} trigger={({ toggle, open }) => (
        <button className="user-button" data-topbar-profile={compact ? '' : undefined} onClick={toggle} aria-label={`${state.user.Name}, profile menu${hasNews ? ', new updates' : ''}${setupPending ? `, setup ${g.done} of ${g.total} done` : ''}`} aria-haspopup="menu" aria-expanded={open}><span className="avatar user-avatar">{userInitials(state.user.Name)}{hasNews && !compact && <i className="rail-new" aria-hidden="true" />}</span>{!compact && <><span className="label grow truncate user-name">{state.user.Name}</span><Icon name="chevUp" className="label user-chev" /></>}
          {/* Thread shell (plan E, Claude's footer): name and a quiet status line with an up / down chevron; the rail hides the words. */}
          {compact && named && <><span data-user-named=""><span data-user-named-name="">{state.user.Name}</span></span>
            <ChevronDown aria-hidden="true" data-user-named-chev="" /></>}</button>
      )} />
      {confirm === 'fresh' && createPortal(
        <Modal title="Start as a new user?" onClose={() => setConfirm(null)} size="small" foot={<><span className="grow" /><button className="btn" onClick={() => setConfirm(null)}>Cancel</button><button className="btn primary" onClick={fresh}>Start fresh</button></>}>
          <p>This clears agents, chats, drafts and connections in this browser. The activation log is kept.</p>
        </Modal>, document.body)}
      {panel === 'news' && <WhatsNew onClose={() => setPanel(null)} />}
      {panel === 'help' && <Help onClose={() => setPanel(null)} onSearch={onSearch} />}
    </>
  )
}

// Status words on sidebar rows (19 Oct 2026): Working, Needs you, Paused. The sidebar Team section that also used them was removed 22 Oct 2026.

/* Upcoming meeting card (Nov 2026, after Slack's call card): the meeting on now or starting within 60 minutes, in the sidebar foot.
   Join opens its call link when it has one (raya.joinUrl, https only), else its brief. The X hides it until the page reloads.
   It re-checks every 30 seconds, so "In 1 min" turns into "Live now" without a click. */
const startsIn = (at, now) => { const d = Date.parse(at) - now; return d <= 0 ? 'Live now' : `In ${Math.ceil(d / 60e3)} min` }
function UpcomingMeeting() {
  const { state, go } = useStore()
  const [now, setNow] = useState(() => Date.now())
  const [hidden, setHidden] = useState(null)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30e3); return () => clearInterval(t) }, [])
  // 9 Nov 2026 (happy-flow test): only meetings Raya can know about. A calendar on record (connected or expired), or a meeting an agent
  // booked. A new account with nothing connected showed a seeded 'Live now' call it never had.
  const m = nextMeeting(state, now)
  if (!m || m.id === hidden || !(holdsNeed(state, 'calendar') || m.kind === 'booking')) return null
  const n = m.whoIds.length, join = m.event?.raya?.joinUrl
  return (
    <section className="upcoming-meeting" aria-label="Upcoming meeting">
      <div className="upcoming-meeting-head">
        <div className="upcoming-meeting-text grow">
          <b className="upcoming-meeting-title truncate" title={m.title}>{m.title}</b>
          <small className="upcoming-meeting-meta">{startsIn(m.at, now)} · {n} {n === 1 ? 'person' : 'people'}</small>
        </div>
        <button className="icon-button sm" aria-label="Hide this meeting" title="Hide" onClick={() => setHidden(m.id)}><Icon name="x" /></button>
      </div>
      {/^https:\/\//.test(join || '') ? <a className="btn primary upcoming-meeting-join" href={join} target="_blank" rel="noopener noreferrer">Join meeting</a>
        : <button className="btn primary upcoming-meeting-join" onClick={() => go('/meetings/' + m.id)}>Meeting brief</button>}
    </section>
  )
}

/* Sync card (25 Oct 2026, roadmap 24, after Clarify's "Syncing Gmail, imported N emails" card): while a connected app syncs, the
   sidebar foot shows which app and how far along, on every page. Opens Home, where the full sync panel is. */
function SideSync() {
  const { state, go } = useStore()
  if (!syncing(state)) return null
  const run = activeRun(state) || runsOf(state).find(r => r.status !== 'done')
  const pct = syncPct(state)
  return <button className="side-sync" onClick={() => go('/home')} aria-label={`Syncing ${run?.app || ''}, ${pct}%`}><b>Syncing {run?.app}</b><span>{nowLine(run) || 'Starting'}</span><Meter value={pct} size="small" label="Sync progress" /></button>
}

/* Favorites (25 Oct 2026, roadmap 20, after Clarify's starred lists): views starred on a list page (Crm.jsx RecordIndex), 1 row each,
   with the object's icon. Only once 1 exists. A renamed view shows its new name; a deleted one leaves (the page unpins it). */
function FavViews() {
  const { state, route, go } = useStore()
  const pins = (state.favViews || []).map(p => ({ ...p, v: (state.crmViews?.[p.object] || SEED_VIEWS[p.object] || []).find(v => v.id === p.id) })).filter(p => p.v)
  if (!pins.length) return null
  const here = route.path + '?' + new URLSearchParams(route.query).toString()
  return (
    <section className="side-favorites" aria-label="Favorites">
      <div className="recent-heading"><span>Favorites</span></div>
      {pins.map(p => <button key={p.object + p.id} className={'nav-row' + (here === p.to ? ' on' : '')} aria-current={here === p.to ? 'page' : undefined} title={p.v.name} onClick={() => go(p.to)}><Icon name={OBJECTS[p.object].icon} /><span className="grow truncate">{p.v.name}</span></button>)}
    </section>
  )
}

/* Sidebar: title, search (App.jsx opens it), new chat (to Home, where every chat starts) and collapse, nav rows, Team, Recent chats (once there are any). */
/* Settings back row (22 Oct 2026, after DevRev): in Settings the sidebar head is "‹ Settings", back to the page you came from
   (Settings.jsx keeps it in sessionStorage), so the main menu is 1 click away. */
function SettingsBack() {
  const { go } = useStore()
  const back = () => { let to = '/home'; try { to = sessionStorage.getItem('raya_settings_back') || '/home' } catch {} go(to) }
  return <button className="side-back" onClick={back} aria-label="Back to the main menu"><Icon name="prev" />Settings</button>
}

/* Sidebar sections (22 Oct 2026): a divider, then the section's rows, each with its own icon. No header row (Mothi, 22 Oct 2026:
   the Records and Automate labels came out). The label stays as the group's name for screen readers. */
const NAV_SECTIONS = []
function NavSection({ sec, items, row }) {
  if (!items.length) return null
  return (
    <div className="nav-sec" role="group" aria-label={sec.label}>
      {items.map(row)}
    </div>
  )
}

// The sidebar row a route lights (24 Oct 2026). Pages that moved under a row light that row; old links keep working.
const ROW_OF = { meetings: 'accounts', accounts: 'accounts', contacts: 'accounts', opportunities: 'pipeline', pipeline: 'pipeline', automations: 'automations', skills: 'agents', team: 'agents', 'team-thread': 'agents', agents: 'agents', autofill: 'knowledge', knowledge: 'knowledge', settings: 'settings' }
const navOf = route => { const p = route.parts[0]; if (p === 'agents' && route.parts[1] === 'new' && route.parts[2] === 'custom') return 'automations'; if (p === 'agents' && route.parts[1] === 'jobs' && route.query?.kind === 'custom') return 'automations'; if (p === 'crm') return route.parts[1] === 'deals' ? 'pipeline' : 'accounts'; return ROW_OF[p] || SECTION_OF[p] || p || 'home' }
export function Sidebar({ collapsed, onCollapse, onSearch }) {
  const { state, route, go } = useStore()
  // A questionnaire's review table sits under Vault, where its file is.
  // Sequences sit under Journeys in the sidebar (19 Oct 2026).
  // A tab of a section (Customers) lights its section (SectionTabs.jsx SECTION_OF).
  // A custom object an admin put in the sidebar (Settings > Data model) gets its own row after Accounts, to /crm/<id> (9 Nov 2026).
  useCs()
  const customRows = customObjectsList().filter(o => o.inSidebar).map(o => ({ id: 'crm/' + o.id, label: o.label, icon: o.icon, core: true }))
  // A Records page or record lights the module its object belongs to (src/ia.js): Attendance lights Events, Renewals Companies.
  const cur = route.parts[0] === 'crm' && route.parts[1] ? homeOf(OBJECT_OF[route.parts[1]] || route.parts[1]).nav || 'accounts' : navOf(route)
  // New user: only the core pages, the rest under 'Show more' (Vault and Preferences too). The page you are on always shows. Repeat user: everything.
  const [more, setMore] = useState(false)
  const pages = navFor(state).flatMap(n => n.id === 'accounts' ? [n, ...customRows] : [n])
  const beginner = state.stage === 'new'
  const shown = beginner && !more ? pages.filter(n => cur === n.id || n.core) : pages
  const hidden = pages.length - shown.length
  const row = n => <button key={n.id} className={'nav-row' + (cur === n.id ? ' on' : '')} aria-current={cur === n.id ? 'page' : undefined} title={collapsed ? n.label : undefined} onClick={() => go('/' + n.id)}><Icon name={n.icon} fill={cur === n.id} />{n.label}</button>
  // Settings sits in the foot with the profile (18 Oct 2026), not in the nav.
  const you = shown.filter(n => n.group === 'you' && n.id !== 'settings')
  // Settings (18 Oct 2026, after Clay): the same sidebar shows the settings groups instead of the app nav.
  const inSettings = cur === 'settings'
  const [panel, setPanel] = useState(null)
  const [unseen, setUnseen] = useState(newsUnseen)
  const openNews = () => { setPanel('news'); markNewsSeen(); setUnseen(false) }
  return (
    <aside className={'side side-dark' + (collapsed ? ' mini' : '')} aria-label="Sidebar">
      <div className="side-head">{inSettings ? <SettingsBack /> : <WorkspaceMenu />}<button className="icon-button side-toggle" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={onCollapse}><Icon name={collapsed ? 'sidebarOpen' : 'sidebar'} /></button></div>
      <div className="side-scroll">
      {inSettings ? <SettingsNav /> : <>
      <nav className="nav">
        <button className="nav-row side-search" onClick={onSearch} title={searchHint} aria-label="Search"><Icon name="search" /><span className="grow">Search</span><kbd>{searchKeys}</kbd></button>
        {shown.filter(n => n.group !== 'you' && !n.section).map(n => n.id === 'home' ? <Frag key="home">{row(n)}<NotificationsRow collapsed={collapsed} /></Frag> : row(n))}
        {NAV_SECTIONS.map(sec => <NavSection key={sec.id} sec={sec} items={shown.filter(n => n.group !== 'you' && n.section === sec.id)} row={row} />)}
        {beginner && (hidden > 0 || more) && <button className="nav-row more-row" onClick={() => setMore(m => !m)}><Icon name={more ? 'up' : 'chev'} />{more ? 'Show less' : `Show ${hidden} more`}</button>}
        {you.map(row)}
      </nav>
      {/* Team section removed from the sidebar (Mothi, 22 Oct 2026). Teammates stay reachable from #/agents, Home and search. */}
      <FavViews />
      <RecentChats />
      </>}
      </div>
      {/* Foot (18 Oct 2026, 1 sidebar): What's new and Help, the plan, then the profile row, which opens Settings, billing and Log out. */}
      <div className="side-foot">
        {/* Settings, What's new and Help live in the profile menu (Mothi, 22 Oct 2026: "they are in Ben dropdown"). */}
        <UpcomingMeeting />
        <SideSync />
        <div className="side-user"><UserMenu onNews={openNews} onHelp={() => setPanel('help')} unseen={unseen} /></div>
      </div>
      {panel === 'news' && <WhatsNew onClose={() => setPanel(null)} />}
      {panel === 'help' && <Help onClose={() => setPanel(null)} onSearch={onSearch} />}
    </aside>
  )
}

/* Workspace switcher (18 Oct 2026), top of the sidebar. The prototype has 1 workspace, so the menu shows it ticked, then its settings,
   invites and plan. No other workspace is listed or created. */

function WorkspaceMenu() {
  const { state, go } = useStore()
  const name = (state.user.Name || 'Your').split(' ')[0] + "'s workspace", plan = planOf(state)
  return (
    <Menu width={248} items={[
      { heading: 'Workspace' },
      { label: name, sub: `${plan.name} plan`, check: true, onClick: () => go('/home') },
      '-',
      { label: 'Workspace settings', icon: 'gear', onClick: () => go('/settings') },
      { label: 'Plans and billing', icon: 'wallet', onClick: () => go(withFrom('/settings/plans', 'workspace_menu')) },
    ]} trigger={({ open, toggle }) => (
      <button className="workspace-switcher-button" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label={`Workspace: ${name}`}>
        <Logo /><span className="workspace-switcher-text"><b>Raya</b><small className="truncate">{name}</small></span><Icon name="chev" />
      </button>
    )} />
  )
}

/* What Raya read in uploaded files (18 Oct 2026, uploads.js summarize): 1 card per file, its facts, and a preview of what it read. */
function FilesReply({ m }) {
  return (
    <div className="stack8 mt8">{m.files.map(f => (
      <div key={f.id} className="card file-result-card">
        <div className="row gap8"><Icon name="file" /><b className="grow truncate">{f.name}</b><small className="muted nowrap">{typeof f.size === 'number' ? fmtSize(f.size) : ''}</small><span className={'chip' + (f.readable ? ' confidence' : '')}>{f.readable ? 'Read' : 'Not read'}</span></div>
        {f.lines.map(l => <p key={l} className="small">{l}</p>)}
        {f.head && <div className="plays-scroll file-result-table" tabIndex={0} role="region" aria-label={`First rows of ${f.name}`}><table className="autofill-table"><thead><tr>{f.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{f.rows.map((r, i) => <tr key={i}>{f.head.map((_, j) => <td key={j}>{r[j] || ''}</td>)}</tr>)}</tbody></table></div>}
        {f.preview?.length > 0 && <pre className="file-result-preformatted">{f.preview.join('\n')}</pre>}
      </div>
    ))}</div>
  )
}

/* Chat thread. A job run renders as a RunCard, an outbound run as OutboundRunLive; the success strip sits under the output that earned this run's first win.
   Routed replies (Proposed): 'pick' asks for a company, 'jobs' lists what Raya can run, 'connect' asks for the 1 app a job needs. */
function ArtifactLink({ id }) {
  const { state, go, dispatch } = useStore()
  const a = (state.published || {})[id]
  /* Thread shell (plan L, 9 Dec 2026, client: "open it like Claude's canvas"): opening a page from a thread keeps the same thread
     open in the chat column on the left and shows the page to its right. */
  const open = () => {
    const m = threadShell && /^#\/chat\/([^?/]+)/.exec(location.hash)
    go('/artifacts/' + id)
    if (m) dispatch({ type: 'set', key: 'sideChat', value: m[1] })
  }
  if (!a) return <div className="artifact-link"><span className="muted small">This page was deleted.</span></div>
  /* Thread shell: one clickable artifact card like Claude's (icon, title, kind), the whole card opens it beside the chat. */
  if (threadShell) return <button type="button" data-reply-artifact="" onClick={open} aria-label={`Open ${a.title}`}>
    <span data-reply-artifact-icon="" aria-hidden="true"><Icon name="artifact" /></span>
    <span data-reply-artifact-text=""><b>{a.title}</b><small>{a.kind ? a.kind[0].toUpperCase() + a.kind.slice(1) : 'Page'} · Click to open</small></span>
    <span data-reply-artifact-go="" aria-hidden="true"><RayaIcon name="arrowR" size="xs" /></span>
  </button>
  return <div className="artifact-link"><span className="chip"><Icon name="artifact" />{a.title}</span><button className="btn sm" onClick={open}>Open page</button></div>
}
export function Thread({ chat }) {
  const { state, go } = useStore()
  const end = useRef()
  // Events logged before the data model change keep their old message ids: liveId maps them to today's.
  const win = firstWin(current(state.analytics)), winMsg = liveId(state, 'message', win?.msgId)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [chat.messages.length, chat.pending])
  // Chief of Staff routes it (Proposed, 18 Oct 2026): 1 chip above the first reply that ran a teammate's job.
  const routed = chat.messages.find(m => routedMate(m))
  // Multi-agent threads (thirteenth review): every reply wears the face of the agent that wrote it. The name shows at a hand-off,
  // the first reply from an agent other than the one before it.
  const replies = chat.messages.filter(m => m.role === 'assistant' && m.kind !== 'loopMark'), { byId } = threadCast(chat, routedMate)
  const handOff = m => { const i = replies.indexOf(m), agent = byId[m.id], prev = i > 0 ? byId[replies[i - 1].id] : null
    if (prev && agent && agent.id !== prev.id) return { id: agent.id, name: agent.label }
    return !prev && routedMate(m) ? routedMate(m) : null }
  // The last Raya reply always shows its actions; earlier ones show them on hover.
  const lastAi = [...chat.messages].reverse().find(m => m.role !== 'user' && m.kind !== 'loopMark')
  // Topic chips (23 Oct 2026, after Claude Duet): the first Raya message after each ask carries what the group is about, with its state.
  const topicOf = m => { const i = chat.messages.indexOf(m), prev = chat.messages[i - 1]; if (!prev || prev.role !== 'user') return null
    const t = prev.text || chat.title; return t.length > 48 ? t.slice(0, 46) + '…' : t }
  // The topic chip follows the run: working until it ends (finished, failed or stopped; jobs.js runStatus).
  const runState = m => { if (!m.result?.steps?.length) return 'done'; const x = runStatus(m).state; return x === 'running' ? 'working' : x === 'failed' ? 'needs' : 'done' }
  // Shell thread (8 Dec 2026 chat review): the thread's character answers, with its avatar on the first reply after each ask instead of
  // the echoed topic chip. A run's state now reads in its step disclosure in the same head (thread redesign, 8 Dec 2026).
  const modern = flags.shell, who = modern ? threadCharacter(chat) : null
  return (
    <div className="thread-col">
      {chat.messages.map(m => m.role === 'user' ? <UserLine key={m.id} m={m} /> : <Frag key={m.id}>{!modern && routed === m && <RouteChip chat={chat} mate={routedMate(m)} />}{m.kind === 'loopMark' ? <LoopMark m={m} /> : m.kind === 'run' ? (
        // Thread redesign (8 Dec 2026): the run's 'Ran 3 steps' sits in the answer head, so the head carries no separate state note.
        <Answer key={m.id} className="answer run-answer" modern={modern} who={who} head={!!topicOf(m)} route={modern ? handOff(m) : routed === m ? routedMate(m) : null} face={byId[m.id]} chat={chat} run>
          {!modern && topicOf(m) && <TopicChip label={topicOf(m)} state={runState(m)} />}
          <RunCard chat={chat} m={m} />
          {win && winMsg === m.id && <SuccessStrip ev={win} />}
          <ReplyBar chat={chat} m={m} last={m === lastAi} extra={m.result?.title} />
        </Answer>
      ) : m.kind === 'outbound' ? (
        <Answer key={m.id} className="answer run-answer" modern={modern} who={who} head={!!topicOf(m)} route={modern ? handOff(m) : routed === m ? routedMate(m) : null} face={byId[m.id]} chat={chat} run>
          <OutboundRunLive chat={chat} m={m} />
          {win && winMsg === m.id && <SuccessStrip ev={win} />}
          <ReplyBar chat={chat} m={m} last={m === lastAi} />
        </Answer>
      ) : (
        <Answer key={m.id} className="answer" modern={modern} who={who} head={!!topicOf(m)} route={modern ? handOff(m) : routed === m ? routedMate(m) : null} face={byId[m.id]} chat={chat}>
          {/* Elapsed time (Proposed, 18 Oct 2026, after Rox's "Thought for 36s", UMiPGZ15ALg @ 0:56). Home replies land after a fixed 1100 ms
             (store.jsx), so this is the prototype's pace, not a model's time. */}
          {!modern && topicOf(m) && <TopicChip label={topicOf(m)} state="done" />}
          {/* Short bubbles that land 1 after another (Claude Duet). Lines join as the last bubble. */}
          {m.text ? <Bubbles text={m.text} fresh={isFresh(m)}>{m.lines?.length > 0 && <ul className="checks">{m.lines.map(l => <li key={l}><Icon name="right" />{l}</li>)}</ul>}</Bubbles>
            : m.lines?.length > 0 && <ul className="checks">{m.lines.map(l => <li key={l}><Icon name="right" />{l}</li>)}</ul>}
          {/* A reply that made a page (src/artifacts.js): its name and Open, under the words. */}
          {m.artifactId && <ArtifactLink id={m.artifactId} />}
          {m.kind === 'triage' && <TriageCard chat={chat} m={m} />}
          {m.kind === 'insight' && <InsightAnswer chat={chat} m={m} />}
          {m.kind === 'rfp' && <RfpCard m={m} />}
          {m.kind === 'files' && <FilesReply m={m} />}
          {m.kind === 'slots' && <SlotsCard chat={chat} m={m} />}
          {m.kind === 'booked' && <BookedChips chat={chat} m={m} />}
          {m.kind === 'doc' && <DocAnswer m={m} />}
          {m.kind === 'journeyProposal' && <JourneyProposal chat={chat} m={m} />}
          {m.kind === 'segmentProposal' && <SegmentProposal chat={chat} m={m} />}
          {m.kind === 'pick' && <PickReply chat={chat} m={m} />}
          {m.kind === 'skillRun' && <SkillRunCard m={m} />}
          {m.loopRun && <LoopChanges m={m} />}
          {m.kind === 'skillAsk' && <SkillAskReply chat={chat} m={m} />}
          {m.kind === 'jobs' && <JobsReply chat={chat} />}
          {m.kind === 'connect' && <ConnectReply chat={chat} m={m} />}
          {m.kind === 'import' && <ImportReply chat={chat} m={m} />}
          {m.kind === 'showcase' && <ShowcaseReply chat={chat} m={m} />}
          {m.card?.kind === 'outbound' && (
            <div className="plan-card">
              <div className="row gap8 faint small"><Face teammate={TEAMMATE.sachin} size={24} dot={false} />Outbound Prospector · Outbound</div>
              <b>{m.card.title}</b>
              <p className="muted small clamp2">{m.card.desc}</p>
              {/* Start Prospecting stays primary: its prospects follow this prompt, the RevOps demo run would not. */}
              <div className="row gap8 wrap">
                <button className="btn primary sm" onClick={() => go('/agents/new/outbound?p=' + encodeURIComponent(m.card.prompt))}>Start Prospecting</button>
                <DemoButton from="chat" className="btn sm" />
              </div>
            </div>
          )}
          {m.link && <button className="btn sm" onClick={() => go(m.link.to)}>{m.link.label}<Icon name="right" /></button>}
          {m === lastAi && <SetupMention chat={chat} />}
          <ReplyBar chat={chat} m={m} last={m === lastAi} />
          {m === lastAi && <QuickReplies chat={chat} m={m} />}
        </Answer>
      )}</Frag>)}
      {/* Thinking, then the scaffold of the answer (Claude Duet): replaces the 1 grey dot. */}
      {chat.pending && <PendingReply chat={chat} />}
      <div ref={end} />
    </div>
  )
}

const Frag = ({ children }) => <>{children}</>

/* 1 Raya reply. Legacy: the plain .answer column. Shell: the character avatar and its quiet label lead the first reply after each ask,
   then the reply reads as prose in a column aligned under the label (conversation.css).
   Thread redesign (8 Dec 2026): the head is 1 compact line. Character and name (the teammate's, when its job ran it, with "is on this"
   and Switch),
   and the run's step disclosure (RunCard portals it into data-answer-run), in place of a separate route chip and step row. */
function Answer({ modern, who, head, note, route, face, chat, run, className, children }) {
  const [slot, setSlot] = useState(null)
  if (!modern) return <div className={className}>{children}</div>
  const showHead = head || !!route
  const inline = showHead && !route && !note && !run
  return (
    <div className={className} data-thread-answer="" data-answer-layout={inline ? 'inline' : undefined}>
      {showHead && <div data-answer-head="">
        {/* Thirteenth review: the character alone leads a reply (animated, so it blinks at rest); a name shows only when another
            teammate took the ask, so a hand-off still reads. */}
        <span data-answer-avatar=""><WorkspaceCharacter id={(route || face || who).id} size={30} animated /></span>
        {route && <span data-answer-who="">{route.name}</span>}
        {route && <RouteSwitch chat={chat} mate={route} />}
        {note && <span data-answer-note={note.state}><i aria-hidden="true" />{note.label}</span>}
        {run && <span data-answer-run="" ref={setSlot} aria-live="polite" />}
      </div>}
      <div data-answer-body=""><ShellReply.Provider value><RunHeadSlot.Provider value={showHead && run ? slot : null}>{children}</RunHeadSlot.Provider></ShellReply.Provider></div>
    </div>
  )
}

/* Shell: "on this" and a small tonal Switch in the answer head. Switch hands the same ask to another teammate on your team. */
function RouteSwitch({ chat, mate }) {
  const { state, go, teammateAsk } = useStore()
  const ask = chat.messages.find(m => m.role === 'user')?.text || ''
  const others = teamOf(state).map(x => x.t).filter(t => t.id !== mate.id)
  return <>
    <span data-answer-on="">is on this</span>
    {others.length > 0 && <Menu align="left" width={220} items={others.map(t => ({ label: t.name, lead: <Face teammate={t} size={20} dot={false} />, sub: t.role, onClick: () => { teammateAsk(t.id, ask); go(teamPath(t.id)) } }))}
      trigger={({ toggle, open }) => <button type="button" data-answer-switch="" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label={`Switch from ${mate.name} to another teammate`}>Switch<RayaIcon name="chev" size="xs" /></button>} />}
  </>
}

/* 'Chief of Staff sent this to Outbound Prospector': both faces, and Switch to hand the same ask to another teammate on your team (their chat). */
function RouteChip({ chat, mate }) {
  const { state, go, teammateAsk } = useStore()
  const ask = chat.messages.find(m => m.role === 'user')?.text || ''
  const others = teamOf(state).map(x => x.t).filter(t => t.id !== mate.id)
  const vad = TEAMMATE.vad
  return (
    // 9 Nov 2026 (happy-flow test): say who is on it, not the internal hand-off ("Chief of Staff sent this to ...").
    <div className="route-chip" role="note" aria-label={`${mate.name} is on this`}>
      <FaceStack mates={[{ t: vad }, { t: mate }]} size={20} dot={false} label={`Chief of Staff and ${mate.name}`} />
      <span><b>{mate.name}</b> is on this</span>
      {others.length > 0 && <Menu align="left" width={220} items={others.map(t => ({ label: t.name, lead: <Face teammate={t} size={20} dot={false} />, sub: t.role, onClick: () => { teammateAsk(t.id, ask); go(teamPath(t.id)) } }))}
        trigger={({ toggle, open }) => <button className="link-button route-switch" onClick={toggle} aria-haspopup="menu" aria-expanded={open}>Switch<Icon name="chev" /></button>} />}
    </div>
  )
}

/* 'Which company?': each chip runs the job on that account in this chat. */
function PickReply({ chat, m }) {
  const { dispatch, runJob } = useStore()
  const pick = id => { dispatch({ type: 'chatMessageUpdate', chatId: chat.id, id: m.id, patch: { pickedId: id } }); runJob(m.jobId, { whatId: id }, { chatId: chat.id, say: accountName(id) }) }
  // 8 Dec 2026 review: option chips (OutputCard.jsx OptionChip): tonal, logo or tinted initials, a green hairline and arrow on hover.
  return <div className="chat-chips" data-option-chips="" role="group" aria-label="Pick a company">{(m.whatIds || []).map(id =>
    <OptionChip key={id} name={accountName(id)} selected={m.pickedId === id} onClick={() => pick(id)} />)}</div>
}

/* No job matched: the jobs Raya can run, in the user's role order. A company job asks for its company:
   a new user goes to that job card on Home, a repeat user (no job cards on Home) gets the question here. */
function JobsReply({ chat }) {
  const { state, go, send, runJob } = useStore()
  const order = ROLES.find(r => r.id === state.role)?.jobs || DEFAULT_JOBS
  const crm = has(state, 'crm')
  const run = j => {
    if (j.input) return state.stage === 'new' ? go('/home?job=' + j.id) : send(j.title, chat.id, { job: j.id })
    runJob(j.id, j.id === 'pipeline_risk' ? { source: crm ? 'crm' : 'sample' } : {}, { chatId: chat.id, say: j.title })
  }
  const jobs = order.map(id => JOBS.find(j => j.id === id)).filter(Boolean)
  if (flags.shell) return <SuggestionList jobs={jobs} crm={crm} onRun={run} />
  return <div className="chat-chips">{jobs.map(j => (
    <button key={j.id} className="btn" onClick={() => run(j)}><Icon name={j.icon} />{j.title}{j.id === 'pipeline_risk' && !crm && <span className="faint">· sample deals</span>}</button>
  ))}</div>
}

/* Suggested follow-ups in the shell: the Home suggestion chip (AI wash, gradient hairline), wrapping in a row so a full set fits in
   about 2 lines (thirteenth review, 8 Dec 2026). Label and bulk icon both take the AI ink; no icon tile. 6 show; the rest wait
   behind Show more. */
const SUGGESTIONS_SHOWN = 6
const iconOk = name => iconNames.includes(name) ? name : 'spark'
function SuggestionList({ jobs, crm, onRun }) {
  const [all, setAll] = useState(false)
  // Thread shell (client, seventh session): every next prompt shows, wrapping onto a second line, never behind Show more.
  const shown = all || threadShell ? jobs : jobs.slice(0, SUGGESTIONS_SHOWN), hidden = jobs.length - shown.length
  return (
    <div data-thread-suggestions="" role="group" aria-label="Suggested next">
      {shown.map(j => <button key={j.id} type="button" data-thread-suggestion="" title={j.title} onClick={() => onRun(j)}>
        <RayaIcon name={iconOk(j.icon)} size="sm" variant="bulk" />
        <span data-suggestion-label="">{JOB_CHIP[j.id] || j.title}{!threadShell && j.id === 'pipeline_risk' && !crm && <small>Sample deals</small>}</span>
        {threadShell && <span data-suggestion-go="" aria-hidden="true"><RayaIcon name="arrowR" size="xs" /></span>}
      </button>)}
      {hidden > 0 && <button type="button" data-thread-suggestions-more="" onClick={() => setAll(true)}>
        <RayaIcon name="down" size="xs" />Show {hidden} more
      </button>}
    </div>
  )
}

/* A job needs an app the user has not connected. Once it is connected, the button runs the job instead.
   The morning brief asks for a CRM too (m.brief): its connect opens the brief, and so does the button once connected. */
function ConnectReply({ chat, m }) {
  const { state, go, runJob, openConnect, send } = useStore()
  const label = NEEDS[m.need].label, on = has(state, m.need)
  // An assistant job (store.jsx assist) asks for its app, then runs the same line again in this chat once it is connected.
  if (m.retry) return (
    <div className="chat-chips">
      {on ? <button className="btn primary" disabled={chat.pending} onClick={() => send(m.retry.text, chat.id)}><Icon name="refresh" />{m.retry.label}</button>
        : <button className="btn primary" onClick={() => openConnect({ need: m.need, reason: m.text, doneLabel: m.retry.label, onDone: () => send(m.retry.text, chat.id) })}>Connect {m.need === 'docs' ? 'Google Workspace' : label}</button>}
      {!on && m.alt && <button className="btn" onClick={() => runJob(m.alt.jobId, m.alt.input, { chatId: chat.id, say: m.alt.label })}>{m.alt.label}</button>}
    </div>
  )
  if (m.brief) return (
    <div className="chat-chips">
      {on ? <button className="btn primary" onClick={() => go('/brief')}><Icon name="brief" />Open brief</button>
        : <button className="btn primary" onClick={() => openConnect({ need: 'crm', reason: 'Connect your CRM so Raya can prepare your morning brief.', job: 'brief', doneLabel: 'Open my brief', onDone: () => go('/brief') })}>Connect {label}</button>}
    </div>
  )
  const connect = () => m.need === 'crm' ? openConnect(crmReq(runJob, chat.id))
    : openConnect({ need: m.need, reason: `Connect your ${label.toLowerCase()} so Raya can prep your meetings.` })
  return (
    <div className="chat-chips">
      {on ? (m.need === 'crm'
        ? <button className="btn primary" onClick={() => runJob('pipeline_risk', { source: 'crm' }, { chatId: chat.id, say: `Check my ${appFor(state, 'crm')} deals` })}><Icon name="flag" />Check my {appFor(state, 'crm')} deals</button>
        : null)
        : <button className="btn primary" onClick={connect}>Connect {label}</button>}
      {m.alt && <button className="btn" onClick={() => runJob(m.alt.jobId, m.alt.input, { chatId: chat.id, say: m.alt.label })}>{m.alt.label}</button>}
    </div>
  )
}

// Two initials for the profile (fifth review): first and last name, or the first 2 letters of a single name.
function userInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase()
}
