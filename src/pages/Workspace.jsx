import { Build } from './Build'
import { useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { APPS, CONNECTOR_GROUPS, CONSENT, FALLIBLE, OUTBOUND_RUN, TRUST, connectorGroup, groupApps } from '../data'
import { COVERED_BY, INVITE_PROMPT, useStore } from '../store'
import { Composer, Logo, Menu, Modal, MoreMenu, Select, useFootSpace } from '../components/ui'
import { ActionCard, CardGrid } from '../components/Cards'
import { chatActions } from '../components/RecentChats'
import { NameModal } from '../components/RecordViews'
import { mentionList } from '../mentions'
import { AppDrawer, STATUS } from '../components/ConnectSheet'
import { CHANNELS, CHANNEL_LINK, channelOf, prefsOf } from '../account'
import { has, holdsNeed, needsOf } from '../connect'
import { Thread } from '../components/Shell'
import { PageHead } from '../components/PageHead'
import { LoopBar, LoopButton } from '../components/Loop'
import { AgentBadge } from '../components/AgentState'
import { LogoDot } from '../components/Face'
import { GettingStarted, JobGrid } from '../components/Onboarding'
import { ConnectFirst, SyncPanel } from '../components/Sync'
import { syncing } from '../sync'
import { isToday, rel } from '../time'
import { meetingRows } from '../calendar'
import { updatesOf } from '../components/Suggestion'
import { openApprovals } from '../components/ReviewTable'
import { isArchived, lastAt } from '../chatLife'
import { accountIn, chatRunning, jobFor, jobsIn } from '../jobs'
// Salesforce is the admin's (Proposed): members and managers see 'Connected by your admin' and a read-only Manage.
import { SalesforceReadOnly, byAdmin } from './Admin'
// Team threads (Proposed): a multi-step goal on Home goes to a thread of teammates (handoff.js). Today shows who hands to whom.
import { isTeamGoal } from '../handoff'
import '../styles/connections.css'
import { YourDay } from './Today'


// Short chip labels for the jobs. The full titles stay on the job cards and in chat.
// Short chip labels (VQA 15 Oct 2026): 4 fit 1 row on a laptop and a clean 2 x 2 on a phone. The chip still sends the job's full text.
const JOB_CHIP = { brief_email: 'Research a company', lookalike: 'Find lookalikes', signals: 'Buying signals', pipeline_risk: 'Deals at risk', outbound: 'Find and book leads' }
// What a starter chip sends as the user's message. The outbound run starts from its demo prompt, the others from their title.
const starterText = j => j.id === 'outbound' ? OUTBOUND_RUN.prompt : j.title

/* As the user types, up to 2 jobs the text could mean (Proposed). A chip sends the typed text routed to that job. */
function JobSuggest({ text, onRun }) {
  const ids = text.trim() ? jobsIn(text).slice(0, 2) : []
  if (!ids.length) return null
  return (
    <div className="starters">
      {ids.map(id => <button key={id} className="starter run" onClick={() => onRun(id)}><Icon name={jobFor(id).icon} />Run: {jobFor(id).title}</button>)}
    </div>
  )
}

// Inbox triage and finding a time (Proposed, after the earlier live app): chips once email or calendar is connected.
const TRIAGE = 'Triage my inbox'

/* 4 suggestions (Hick's law: 4, not 6), in the pitch's words (docs/messaging-and-lifecycle.md section 2). The first is first value
   on public data, 'Research a company' (onboarding step 2), or 'Triage inbox' once email is connected. Then 1 per pillar, in order:
   Pipeline (the outbound run), Renewals (the Brightline save, a team thread), The CRM (deals likely to slip, from the CRM or sample deals).
   Typing swaps them for jobs that match the text. */
const RENEWAL_GOAL = 'Save the Brightline renewal'
function homeChips(state) {
  const job = (id, label) => { const j = jobFor(id); return j && { key: id, label: label || JOB_CHIP[id] || j.title, icon: j.icon, text: starterText(j), job: id } }
  const first = has(state, 'email') ? { key: 'triage', label: 'Triage inbox', icon: 'inbox', text: TRIAGE } : job('brief_email')
  return [first, job('outbound', 'Build pipeline'), { key: 'renewal', label: 'Save a renewal', icon: 'people', text: RENEWAL_GOAL }, job('pipeline_risk', 'Check CRM deals')].filter(Boolean)
}

// The composer's rotating tips (Grok-style, 16 Oct 2026), 1 every 4 seconds while it is empty. Reduced motion keeps the first.
// Morning, Afternoon or Evening, from the clock in this browser.
const greeting = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening' }


/* Home suggestion cards (22 Oct 2026, Mothi: "make home screen clean like indus.sarvam.ai/indus"): 3 cards under the composer, each an
   icon, a title and 1 line. A card asks Raya in a new chat, like the chips it replaces. */
const CARD_LINE = { triage: 'Sort what needs a reply today', brief_email: 'A 1 page brief on any company', outbound: 'Find, qualify and email new leads',
  renewal: 'Plan the save with your agents', pipeline_risk: 'Deals likely to slip, and why' }
function HomeCards({ start }) {
  const { state } = useStore()
  const all = homeChips(state), cards = all.length > 3 ? all.slice(1) : all
  return (
    <ul className="home-cards" aria-label="Suggestions">
      {cards.map(c => (
        <li key={c.key}><button className="home-card" onClick={() => start(c.text, c.job ? { job: c.job } : undefined)} title={c.text}>
          <Icon name={c.icon} /><b>{c.label}</b><span>{CARD_LINE[c.key] || c.text}</span>
        </button></li>
      ))}
    </ul>
  )
}

/* Home's 2 quick actions on a normal day (10 Nov 2026, after Attio's "Prep for next meeting" and "Recap last call"): the next meeting's
   brief, and the changes waiting for approval. When either has nothing to act on, a suggestion from homeChips takes its place. */
function dayChips(state, go) {
  const cal = holdsNeed(state, 'calendar')
  const next = meetingRows(state).filter(m => isToday(m.at) && (cal || m.kind === 'booking') && Date.parse(m.at) + m.min * 60e3 > Date.now()).sort((a, b) => a.at.localeCompare(b.at))[0]
  const waiting = updatesOf(state).length + (state.drafts || []).filter(d => d.status === 'pending').length
  const own = [next && { key: 'prep', label: 'Prep for next meeting', icon: 'meet', text: 'Open the brief for ' + next.title, go: () => go('/meetings/' + next.id) },
    waiting > 0 && { key: 'review', label: `Review ${waiting} ${waiting === 1 ? 'change' : 'changes'}`, icon: 'spark', text: 'Open what waits for your approval', go: openApprovals }].filter(Boolean)
  return [...own, ...homeChips(state)].slice(0, 2)
}

// The last chat, 1 quiet line above the ask box (Attio's "Recent chat"). Opens it.
function RecentChatLine() {
  const { state, go } = useStore()
  const c = (state.chats || []).filter(x => !isArchived(x)).sort((a, b) => (lastAt(b) || '').localeCompare(lastAt(a) || ''))[0]
  if (!c) return null
  return <button className="home-recent link-button" onClick={() => go('/chat/' + c.id)}><Icon name="history" /><span className="home-recent-kind">Recent chat</span><span className="truncate">{c.title}</span></button>
}

function ChatHero({ children, examples, day }) {
  const { state, send, go, command, startThread } = useStore()
  const [text, setText] = useState('')
  // The website's hero prompt (main.jsx keeps it in sessionStorage): prefill the composer once, never send it. Removed after use.
  const [heroPrompt] = useState(() => { try { return sessionStorage.getItem('raya_hero_prompt') || '' } catch { return '' } })
  useEffect(() => { if (heroPrompt) try { sessionStorage.removeItem('raya_hero_prompt') } catch {} }, [heroPrompt])
  // A multi-step goal ('save the Brightline renewal', 'prep me for the Acme negotiation', 'fill next week's pipeline') starts a team thread.
  // An upsell brief names a customer ('... with Brightline Health'), which the Brightline playbook would catch: it stays a chat job.
  const start = (t, forced, o = {}) => !forced && o.mode !== 'ask' && !o.files?.length && isTeamGoal(t) && !jobsIn(t).includes('upsell_brief') ? go('/team-thread/' + startThread(t, { from: 'home' })) : go('/chat/' + send(t, undefined, forced, o))
  const name = (state.user.Name || '').split(' ')[0]
  return (
    <div className="hero home-hero">
      {/* Simplified 10 Nov 2026 (Attio's home, at Mothi's ask): the greeting alone. A new workspace keeps the line that says what Raya does. */}
      <h1>{greeting()}{name ? `, ${name}` : ''}.</h1>
      {examples !== false && !day && <p className="home-what">Raya keeps your deals up to date from your email and meetings. Nothing changes until you approve.</p>}
      <div className="home-compose">{day && <RecentChatLine />}<Composer big autoFocus initial={heroPrompt} onSend={(t, o) => start(t, undefined, o)} onCommand={t => command(t)} onText={setText} placeholder="Ask Raya" mentions={mentionList(state)} />
        <p className="home-fall">{FALLIBLE}</p></div>
      {text.trim() && jobsIn(text).length ? <JobSuggest text={text} onRun={id => start(text.trim(), { job: id, whatId: accountIn(text) })} />
        : examples ? <HomeCards start={start} />
        : <div className="starters home-chips">{(day ? dayChips(state, go) : homeChips(state)).map(c => <button key={c.key} className="starter" title={c.text} onClick={() => c.go ? c.go() : start(c.text, c.job ? { job: c.job } : undefined)}><Icon name={c.icon} /><span className="truncate">{c.label}</span></button>)}</div>}
      {children}
    </div>
  )
}

/* Home (Proposed, redesigned 15 Oct 2026 after Grok): 1 greeting, 1 composer, 4 chips. Below, 1 quiet stack that shows only what is
   there: what needs your approval, the morning brief as 1 row, and Today (1 line per teammate who worked, reminders).
   Signals, a broken connection and low credits are 1 line each, only when they apply. A new user sees the greeting, the composer,
   4 chips and the Getting started pill. #/home?job=<id> shows that job's card under the composer (its company field focused). */
export function Home() {
  const { route, state } = useStore()
  const job = route.query.job && jobFor(route.query.job) ? route.query.job : null
  // A brand-new workspace connects first (components/Sync.jsx): sample cards and Getting started wait until Google or the CRM is in, or the user skips.
  const first = !state.sync?.skipped && !has(state, 'email') && !has(state, 'crm')
  // Someone who typed an ask on the landing page gets that ask first: Home opens with it in the box, as before.
  const [asked] = useState(() => { try { return !!sessionStorage.getItem('raya_hero_prompt') } catch { return false } })
  /* A new workspace starts by saying how it runs (11 Nov 2026, Mothi: "Yes, on Home", after first.new and the call with Suraj Sharma):
     the onboarding (pages/Build.jsx) is Home until it is built or skipped. Then Home is the page below, as before. */
  if (state.stage === 'new' && !state.build?.closed && !job && !asked) return <Build home />
  return (
    <div className="scroll grok">
      {/* While a sync runs, its progress takes the spot under the composer, where the sample cards would be (the reference's layout). */}
      {/* Clean Home (22 Oct 2026, after Indus Cowork): greeting, composer, 3 cards. What used to stack below moved to where it is acted on:
          approvals to the bell, the morning brief and finished jobs to Notifications > Updates, Today and Raya noticed to Today.
          A new workspace still sees its connect step and the Getting started pill; #/home?job=<id> still shows that job's card. */}
      {/* 9 Nov 2026 (docs/ia-home-2026-11-09.md): Home is the 1 daily page. Once there is a day to show (not a brand-new account,
          not mid-sync), the day sits under the ask box and the example cards give way to the small chips. */}
      <ChatHero examples={!first && !syncing(state) && state.stage === 'new'} day={!first && !syncing(state) && state.stage !== 'new'}>{first ? <ConnectFirst /> : syncing(state) ? <SyncPanel /> : state.stage === 'new' ? <GettingStarted /> : null}</ChatHero>
      {/* The invite line stays: 1 quiet line after a new account's first approval, until dismissed (growth loop). */}
      <div className="content home-stack">{job && <JobGrid only={job} focus={job} />}<InviteLine />{!first && !syncing(state) && state.stage !== 'new' && <YourDay />}</div>
    </div>
  )
}

/* The invite prompt's quiet line (growth loop, Proposed): after the first approval, until dismissed or a link is made. */
function InviteLine() {
  const { state, dispatch, setInviteOpen, track } = useStore()
  if (!state.invitePrompt?.shownAt || state.invitePrompt.dismissedAt || (state.invites || []).length) return null
  return (
    <div className="home-setup-line invite-line">
      <span className="home-setup-icon"><Icon name="personAdd" /></span>
      <span className="grow min-width-0">{INVITE_PROMPT}</span>
      <button className="btn sm" onClick={() => { track('invite_prompt_clicked', { from: 'home' }); setInviteOpen(true) }}>Invite your team</button>
      <button className="icon-button sm" aria-label="Dismiss" onClick={() => dispatch({ type: 'invitePrompt', op: 'dismissed' })}><Icon name="x" /></button>
    </div>
  )
}






// The composer area: it publishes its height (useFootSpace), so toasts sit above it.
function ChatFoot({ children }) { const foot = useRef(); useFootSpace(foot); return <div className="chat-foot" ref={foot}>{children}</div> }

export function Chat({ id }) {
  const store = useStore(), { state, send, command, dispatch } = store
  const chat = state.chats.find(c => c.id === id)
  const [renaming, setRenaming] = useState(false)
  // Lifecycle (chatLife.js): a chat on screen is read, including replies that land while it is open.
  const lastId = chat?.messages?.[chat.messages.length - 1]?.id
  useEffect(() => { if (chat) dispatch({ type: 'chatPatch', id: chat.id, patch: { lastReadAt: new Date().toISOString() } }) }, [chat?.id, lastId])
  // A link to a chat that is gone (deleted, or from another browser) says so, then offers a new one. It never looks like a blank chat.
  if (!chat) return <div className="scroll grok grok-new">{id && <p className="chat-gone" role="status"><Icon name="info" />That chat is gone: it was deleted, or it lives in another browser. Start a new one below.</p>}<ChatHero /><div className="grok-foot"><Icon name="lock" />{TRUST}</div></div>
  // The chat's ⋮ in its header: the same actions as its row in Recents (RecentChats.jsx chatActions).
  const actions = chatActions(chat, { ...store, onRename: () => setRenaming(true) })
  return (
    <>
      <PageHead title={chat.title}><AgentBadge chat={chat} /><LoopButton chat={chat} /><MoreMenu label="Chat options" items={actions} /></PageHead>
      {renaming && <NameModal title="Rename chat" initial={chat.title} action="Rename" onDone={t => dispatch({ type: 'chatPatch', id: chat.id, patch: { title: t } })} onClose={() => setRenaming(false)} />}
      <div className="chat grok">
        <LoopBar chat={chat} />
        <div className="thread"><Thread chat={chat} /></div>
        <ChatFoot><Composer onSend={(t, o) => send(t, chat.id, undefined, o)} onCommand={t => command(t, { chatId: chat.id })} placeholder="Ask Raya" disabled={chat.pending} running={chatRunning(chat)} onStop={() => dispatch({ type: 'chatStop', id: chat.id })} mentions={mentionList(state)} /><p className="fallible">{FALLIBLE}</p></ChatFoot>
      </div>
    </>
  )
}

// '12 Oct': when a connection stopped syncing (Connections rows).
const shortDay = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
// The dot on a connector logo: green connected, yellow expired or waiting on admin, none when not connected.
const dotOf = st => st === 'connected' ? 'connected' : st ? 'attention' : null

/* Connectors (Proposed, redesigned 14 Oct 2026 for non-technical founders): 1 reading-width column.
   Where Raya talks to you (Slack, Telegram), Connected (1 quiet row each, details in Manage), Add more (search and plain-language groups).
   ?cat= scrolls to its place: a group id or any need in it, 'connected' to Connected, 'chat' to the channels. */
// embedded: inside Settings (Proposed, 15 Oct 2026). Settings shows the title and nav, so the page header and padding go.
/* Connections (redesigned 22 Oct 2026 after Pipedrive's Marketplace, scanned in Mothi's account the same day).
   Plugins (renamed from Connections, 22 Oct 2026). Top: 1 search, a goal dropdown and Connected. A banner when a connection needs you. Then, with no search: Recommended for you (key tools you
   have not connected), Connected (cards with their state and Manage), a goal dropdown beside the search (11 goals, 1 per group)
   and All apps by group. A search, a goal or "Manage connected" shows 1 grid with a way back. Every app card opens a detail dialog:
   what it is, what Raya reads and writes (CONSENT) and how setup goes, then Connect. No ratings or install counts: Raya has none.
   ?cat= still lands on its group. Test hooks kept: #cx-connected .plugin-catalog-row, its Manage button. */
const GOALS = [
  { id: 'crm', label: 'Keep my CRM current', icon: 'record' }, { id: 'email', label: 'Prep and recap meetings', icon: 'meet' },
  { id: 'calls', label: 'Learn from my calls', icon: 'meet' }, { id: 'chat', label: 'Get updates in team chat', icon: 'people' },
  { id: 'prospects', label: 'Find new prospects', icon: 'search' }, { id: 'signals', label: 'Spot buying signals', icon: 'signals' },
  { id: 'engagement', label: 'Run my outreach', icon: 'send' }, { id: 'social', label: 'Sell on social', icon: 'globe' },
  { id: 'payments', label: 'See payments and renewals', icon: 'wallet' }, { id: 'support', label: 'Know open support issues', icon: 'help' },
  { id: 'data', label: 'Use product usage', icon: 'sheet' },
]
// Apps each person signs in to with their own account (Connectors, Team and Personal).
const PERSONAL = ['email', 'calendar', 'calls', 'social', 'x', 'reddit']
const isPersonal = name => needsOf(name).some(n => PERSONAL.includes(n))
const RECOMMEND = ['email', 'crm', 'calls', 'prospects', 'signals', 'chat']
export function Connectors({ embedded }) {
  const { state, route, openConnect } = useStore()
  const [managing, setManaging] = useState(null)
  const [detail, setDetail] = useState(null)
  const [q, setQ] = useState('')
  const [view, setView] = useState('home') // home | connected | <group id>
  const [flash, setFlash] = useState(null)
  const conn = state.conn || {}
  const connected = APPS.filter(a => conn[a.name])
  const connect = (name, mode) => openConnect({ need: needsOf(name)[0], app: name, reason: APPS.find(a => a.name === name)?.desc, mode })
  const covered = new Set(Object.keys(conn).flatMap(n => COVERED_BY[n] || []))
  const groupOf = name => CONNECTOR_GROUPS.find(g => groupApps(g).includes(name))
  const app = n => APPS.find(a => a.name === n)
  const cat = route.query.cat
  useEffect(() => {
    if (!cat) return
    const g = connectorGroup(cat)
    setQ(''); setView(cat === 'connected' ? 'connected' : g ? g.id : 'home')
    setFlash(cat === 'connected' ? 'cx-connected' : g ? 'cx-' + g.id : null)
    const t = setTimeout(() => setFlash(null), 1600)
    return () => clearTimeout(t)
  }, [cat])
  const ql = q.trim().toLowerCase()
  const hits = a => !ql || [a.name, a.line, a.desc || '', groupOf(a.name)?.label || ''].some(x => x.toLowerCase().includes(ql))
  const needing = connected.filter(a => ['expired', 'admin'].includes(conn[a.name].status))
  const recs = RECOMMEND.map(id => CONNECTOR_GROUPS.find(g => g.id === id)).filter(g => g && !groupApps(g).some(n => conn[n] || covered.has(n)))
    .map(g => app(groupApps(g)[0])).filter(Boolean).slice(0, 4)
  const back = () => { setView('home'); setQ('') }
  const fGroup = CONNECTOR_GROUPS.find(g => g.id === view)
  const card = a => <AppCard key={a.name} a={a} c={conn[a.name]} covered={covered.has(a.name)} onOpen={() => setDetail(a.name)} />
  const connectedSec = list => <section id="cx-connected" className={'plugin-catalog-sec' + (flash === 'cx-connected' ? ' plugin-catalog-flash' : '')} aria-labelledby="cx-connected-h">
    <h2 id="cx-connected-h" className="plugin-catalog-heading">Connected <span className="plugin-catalog-count">{list.length}</span></h2>
    {/* Team and Personal (25 Oct 2026, roadmap 31, after Clarify's Connectors): mail, calendar, calls and social sign in per person;
        everything else is set up once for the workspace. */}
    {[['team', 'Team', 'Shared across your workspace. Set up once for everyone.', list.filter(a => !isPersonal(a.name))],
      ['personal', 'Personal', 'Connected with your own account. Each teammate connects their own.', list.filter(a => isPersonal(a.name))]].map(([id, title, sub, part]) => part.length > 0 && (
      <div key={id} className="plugin-catalog-scope" aria-label={title}>
        <h3 className="plugin-catalog-scope-heading">{title}</h3><p className="plugin-catalog-scope-sub">{sub}</p>
        <div className="plugin-catalog-list plugin-catalog-grid">{part.map(a => <ConnectedRow key={a.name} name={a.name} c={conn[a.name]} admin={byAdmin(state, a.name)} onManage={() => setManaging(a.name)} onReconnect={() => connect(a.name, 'reconnect')} />)}</div>
      </div>))}
  </section>
  const results = ql ? APPS.filter(hits) : fGroup ? groupApps(fGroup).map(app).filter(Boolean) : []
  return (
    <>
      {!embedded && <PageHead title="Connectors" hero />}
      <div className={embedded ? 'plugin-catalog-embed' : 'page-body'}>
        <div className="plugin-catalog plugin-catalog-cat">
          <section className="plugin-catalog-hero">
            <div className="grow min-width-0">
              <h2>Connect your apps</h2>
              <p>Raya reads them. You approve every change.</p>
              {/* Goal is 1 dropdown beside the search (Mothi, 22 Oct 2026: "this can be a simple dropdown"), not a grid of tiles. */}
              <div className="plugin-catalog-hero-row">
                <label className="plugin-catalog-hero-search"><Icon name="search" />
                  <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search apps" aria-label="Search tools" />
                  {q && <button className="icon-button cx-clear" aria-label="Clear search" onClick={() => setQ('')}><Icon name="x" /></button>}
                </label>
                <Select className="plugin-catalog-goal-pick" aria-label="Goal" value={GOALS.some(g => g.id === view) ? view : ''} onChange={e => { setQ(''); setView(e.target.value || 'home') }}>
                  <option value="">All goals</option>
                  {GOALS.filter(g => CONNECTOR_GROUPS.some(x => x.id === g.id)).map(g => <option key={g.id} value={g.id}>{g.label}</option>)}
                </Select>
              </div>
            </div>
            <button className="btn plugin-catalog-manage" onClick={() => { setQ(''); setView('connected') }}><Icon name="checkCircle" />Connected<span className="plugin-catalog-count">{connected.length}</span></button>
          </section>
          {needing.length > 0 && <div className="plugin-catalog-alert" role="status"><Icon name="warn" /><span className="grow">{needing.map(a => conn[a.name].status === 'expired' ? `${a.name} stopped syncing ${shortDay(conn[a.name].failedAt)}` : `${a.name} waits on your admin`).join('. ')}.</span>
            {needing.some(a => conn[a.name].status === 'expired') && <button className="btn sm" onClick={() => connect(needing.find(a => conn[a.name].status === 'expired').name, 'reconnect')}>Reconnect</button>}</div>}

          {ql || view !== 'home' ? <>
            <div className="plugin-catalog-crumbs"><button className="link-button" onClick={back}><Icon name="left" />All apps</button>
              <h2 className="plugin-catalog-heading">{ql ? `Results for “${q.trim()}”` : view === 'connected' ? 'Connected' : GOALS.find(g => g.id === view)?.label || fGroup?.label}</h2></div>
            {view === 'connected' && !ql ? (connected.length ? connectedSec(connected) : <p className="muted">Nothing connected yet.</p>)
              : results.length ? <div id={fGroup ? 'cx-' + fGroup.id : undefined} className={fGroup && flash === 'cx-' + fGroup.id ? 'plugin-catalog-flash' : undefined}><CardGrid label={fGroup?.label || 'Apps'}>{results.map(card)}</CardGrid></div>
              : <p className="muted">No apps match “{q.trim()}”. <button className="link-button" onClick={back}>Show all apps</button></p>}
          </> : <>
            {recs.length > 0 && <section className="plugin-catalog-sec" aria-labelledby="cx-rec-h"><h2 id="cx-rec-h" className="plugin-catalog-heading">Recommended for you</h2><CardGrid labelledBy="cx-rec-h">{recs.map(card)}</CardGrid></section>}
            {connected.length > 0 && connectedSec(connected)}
            <section className="plugin-catalog-sec" aria-labelledby="cx-all-h"><h2 id="cx-all-h" className="plugin-catalog-heading">All apps</h2>
              {CONNECTOR_GROUPS.map(g => <div key={g.id} id={'cx-' + g.id} className="plugin-catalog-group">
                <div className="plugin-catalog-group-heading"><h3>{g.label}</h3>{g.pick1 && <span className="plugin-catalog-caption" title="Raya uses 1 at a time">1 at a time</span>}</div>
                <CardGrid label={g.label}>{groupApps(g).map(app).filter(Boolean).map(card)}</CardGrid>
              </div>)}
            </section>
          </>}
        </div>
      </div>
      {detail && <AppDetail a={app(detail)} c={conn[detail]} covered={covered.has(detail)} group={groupOf(detail)} onClose={() => setDetail(null)}
        onConnect={() => { setDetail(null); connect(detail) }} onManage={() => { setDetail(null); setManaging(detail) }} />}
      {managing && (byAdmin(state, managing) ? <SalesforceReadOnly onClose={() => setManaging(null)} /> : <AppDrawer name={managing} onClose={() => setManaging(null)} />)}
    </>
  )
}

/* 1 app in the catalog: logo, name, what it gives Raya (2 lines), its group, and its state. The whole card opens the detail. */
function AppCard({ a, c, covered, onOpen }) {
  const st = c?.status
  // 10 Nov 2026 (screen audit): the design system's ActionCard, the same card as Automations. The name opens the detail; the foot
  // says the state and offers the 1 next step. Was a card built for this page, clickable as a whole.
  const state = st ? <span className={'chip ' + (st === 'connected' ? 'new' : 'warn')}>{st === 'connected' ? 'Connected' : st === 'expired' ? 'Needs you' : 'Waiting on admin'}</span> : covered ? <span className="chip new">Included</span> : null
  return <ActionCard lead={<Logo name={a.name} size={32} />} title={a.name} onOpen={onOpen} body={a.desc || a.line} meta={state}
    action={<button className={'btn sm' + (st || covered ? ' ghost' : '')} onClick={onOpen} aria-label={`${st ? 'Manage' : covered ? 'Details for' : 'Connect'} ${a.name}`}>{st ? 'Manage' : covered ? 'Details' : 'Connect'}</button>} />
}

/* App detail (after Pipedrive's app dialog, cut to what it does, 22 Oct 2026): logo, name, group, 1 line, then Reads, Writes, Never.
   The foot connects it, or manages it once connected. */
function AppDetail({ a, c, covered, group, onClose, onConnect, onManage }) {
  const consent = CONSENT[needsOf(a.name)[0]] || {}
  return (
    <Modal title={a.name} onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Close</button>
      {c ? <button className="btn primary" onClick={onManage}>Manage</button> : covered ? null : <button className="btn primary" onClick={onConnect}>Connect</button>}</>}>
      <div className="plugin-catalog-detail-heading"><Logo name={a.name} size={56} />
        <span className="min-width-0"><b>{a.name}</b><small>{group?.label}{group?.pick1 ? ' · 1 at a time' : ''}</small>
          <span className={'plugin-catalog-state ' + (c?.status === 'connected' || covered ? 'on' : c ? 'warn' : '')}>{c ? (c.status === 'connected' ? 'Connected' : 'Needs you') : covered ? 'Included' : 'Not connected'}</span></span></div>
      <p className="plugin-catalog-detail-line">{a.desc || a.line}</p>
      <dl className="plugin-catalog-detail-can">
        <div><dt><Icon name="search" />Reads</dt><dd>{consent.read || a.line}</dd></div>
        <div><dt><Icon name="edit" />Writes</dt><dd>{consent.write || 'Nothing.'}</dd></div>
        <div><dt><Icon name="lock" />Never</dt><dd>{consent.never || 'Changes anything without your approval.'}</dd></div>
      </dl>
    </Modal>
  )
}

/* 1 connected tool: logo with its dot, name, 1 muted line and 1 action. Scopes, accounts and Disconnect live in Manage (AppDrawer).
   An expired row's text opens Manage too, so its Disconnect stays in reach. */
function ConnectedRow({ name, c, admin, onManage, onReconnect }) {
  const st = c.status, chip = STATUS[st]
  const line = admin ? 'Connected by your admin' : st === 'admin' ? `Requested ${rel(c.requestedAt)}` : st === 'expired' ? `${c.accountEmail} · stopped ${shortDay(c.failedAt)}` : c.accountEmail
  const Who = st === 'expired' ? 'button' : 'div'
  return (
    <div className="plugin-catalog-row">
      <Who className="plugin-catalog-who" onClick={onManage} {...(st === 'expired' ? { 'aria-label': `Manage ${name}` } : {})}>
        <LogoDot name={name} size={32} state={dotOf(st)} words={chip ? `${name}: ${chip[1]}` : undefined} />
        <span className="grow min-width-0"><b className="truncate">{name}</b><small className="muted truncate">{line}</small></span>
      </Who>
      {st === 'expired' ? <button className="btn" onClick={onReconnect}>Reconnect</button>
        : st === 'admin' ? <button className="plugin-catalog-wait" onClick={onManage}>Waiting on admin</button>
        : <button className="btn" onClick={onManage}>Manage</button>}
    </div>
  )
}

/* Where Raya talks to you (Proposed, after the earlier live app's Workspace): Slack and Telegram, Slack first since teams work there.
   Open or Link says hi there (simulated). Copy link sits in the row's menu. The first-choice channel is set in Preferences. */
export function ContactCard({ flash, bare }) {
  const { state, dispatch, notify } = useStore()
  const reach = prefsOf(state).reach
  const copy = ch => { try { navigator.clipboard?.writeText(CHANNEL_LINK[ch])?.catch?.(() => {}) } catch {} notify('Link copied') }
  const open = c => { const was = channelOf(state, c.id).linked; dispatch({ type: 'channelHi', ch: c.id }); notify(`${was ? 'Opened' : 'Linked'} ${c.label}. Raya said hi there. Messages are simulated.`) }
  // Black only on the first channel still to link.
  const next = CHANNELS.find(c => !channelOf(state, c.id).linked)?.id
  return (
    <section id="cx-talk" className={'plugin-catalog-sec' + (flash ? ' plugin-catalog-flash' : '')} aria-labelledby="cx-talk-h">
      {!bare && <h2 id="cx-talk-h" className="plugin-catalog-heading">Where Raya reaches you</h2>}
      <div className="plugin-catalog-list">{CHANNELS.map(c => { const l = channelOf(state, c.id), first = reach === c.id || reach === 'both'; return (
        <div key={c.id} className="plugin-catalog-row">
          <LogoDot name={c.logo} size={32} state={l.linked ? 'connected' : null} words={l.linked ? `${c.label} linked` : undefined} />
          <span className="grow min-width-0">
            <b className="row gap6">{c.label}{first && <Icon name="star" fill className="plugin-catalog-first" title="Reaches you first" />}</b>
            {l.linked && <small className="muted truncate">{l.handle || state.user.Email}</small>}
          </span>
          <button className={'btn' + (c.id === next ? ' secondary' : '')} onClick={() => open(c)}>{l.linked ? 'Open' : 'Link'}</button>
          <Menu align="right" width={180} items={[{ label: 'Copy link', icon: 'copy', onClick: () => copy(c.id) }]}
            trigger={({ open: on, toggle }) => <button className="icon-button plugin-catalog-more" aria-label={`More for ${c.label}`} aria-haspopup="menu" aria-expanded={on} onClick={toggle}><Icon name="dotsH" /></button>} />
        </div>
      ) })}</div>
    </section>
  )
}

