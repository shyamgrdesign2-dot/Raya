/* Onboarding thread (9 Dec 2026, docs/review-call-2026-12-09.md): a new workspace starts as a conversation, not a wizard or a form.
   Raya greets, says the 4 promises once, then asks one thing at a time with agent cards: CRM, email and calendar, what it found
   (real numbers from the user's own data), a list import when there is no CRM, and the first teammate. Every step has Later; a
   decided step folds to one line; the thread resumes where it stopped (state.onboardingThread). Connecting uses the real
   ConnectSheet, so cancel, failure and "needs your admin" all come back here as states. */
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../store'
import { AgentReply } from '../agent-blocks/agent-blocks'
import { Composer } from '../../components/ui'
import { UserLine } from '../../components/Assist'
import { Thread } from '../../components/Shell'
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'
import { appFor, has } from '../../connect'
import { meetingRows } from '../../calendar'
import './onboarding-thread.css'

const CRMS = ['Salesforce', 'HubSpot', 'Zoho CRM', 'Pipedrive', 'Attio']
const MAILS = ['Google Workspace', 'Outlook']
const JOBS = [
  { value: 'followups', label: 'Follow-ups', sub: 'Drafts a follow-up after every meeting, for you to approve', schedule: 'After each meeting', needs: ['email'] },
  { value: 'prep', label: 'Meeting prep', sub: 'A one-page brief before each external meeting', schedule: '30 min before each meeting', needs: ['calendar'] },
  { value: 'hygiene', label: 'Pipeline hygiene', sub: 'Flags stale deals and missing next steps every morning', schedule: 'Weekdays at 8:00', needs: ['crm'] },
  { value: 'events', label: 'Event prospecting', sub: 'Who to meet at your next event, from your accounts and lookalikes', schedule: 'Before each event', needs: ['crm'] },
]
const ORDER = ['crm', 'email', 'found', 'import', 'teammate', 'done']

export function onboardingThreadOpen(state) {
  return state.stage === 'new' && !state.onboardingThread?.closedAt
}

// Setup progress for the sidebar ring and the "Finish setup" tile: the four decisions (CRM, email, what Raya found, teammate).
const DECIDED = ['crm', 'email', 'found', 'teammate']
export function onboardingProgress(state) {
  const ob = state.onboardingThread || { step: 'crm' }
  const at = ORDER.indexOf(ob.step)
  const done = DECIDED.filter(id => ORDER.indexOf(id) < at).length
  return { done, total: DECIDED.length }
}

/* The Getting started thread (plan A, 9 Dec 2026): onboarding is a real chat in state.chats (kind 'onboarding'), pinned at the top
   of the sidebar. It is created once per workspace; if the user deleted it, opening setup makes it again. Returns its id. */
// The id being created, so a second call before the store updates (React's double effects) reuses it instead of making two.
let creating = null
export function ensureOnboardingChat(state, dispatch, newId) {
  const ob = state.onboardingThread || { step: 'crm' }
  const found = ob.chatId && state.chats.find(c => c.id === ob.chatId)
  if (found) return found.id
  const other = state.chats.find(c => c.kind === 'onboarding')
  if (other) { dispatch({ type: 'set', key: 'onboardingThread', value: { step: 'crm', ...ob, chatId: other.id } }); return other.id }
  if (creating) return creating
  const id = newId ? newId('cht') : 'cht_' + Date.now()
  creating = id
  window.setTimeout(() => { creating = null }, 1000)
  dispatch({ type: 'chatCreate', id, title: 'Getting started', kind: 'onboarding' })
  dispatch({ type: 'set', key: 'onboardingThread', value: { step: 'crm', ...ob, chatId: id } })
  return id
}

// Open setup from anywhere (profile menu, Finish setup tile): reopens the thread where it stopped.
export function openOnboarding({ state, dispatch, newId, go }) {
  const id = ensureOnboardingChat(state, dispatch, newId)
  go('/chat/' + id)
}

function pending(state, name) { return state.conn?.[name]?.status === 'admin' }

// Words the composer understands while a step is open (plan A: "we use HubSpot" opens HubSpot, "skip" is Later).
const ALIASES = [
  [/salesforce|sfdc/i, 'Salesforce', 'crm'], [/hub ?spot/i, 'HubSpot', 'crm'], [/zoho/i, 'Zoho CRM', 'crm'],
  [/pipedrive/i, 'Pipedrive', 'crm'], [/attio/i, 'Attio', 'crm'],
  [/gmail|google/i, 'Google Workspace', 'email'], [/outlook|office ?365|microsoft/i, 'Outlook', 'email'],
]
const ABOUT = 'I am an AI teammate for sales. I read your CRM, email and calendar, keep deals current, draft follow-ups and prep your meetings. I only suggest; you approve, and you can undo anything.'

function useOnboarding() {
  const store = useStore()
  const { state, dispatch, openConnect, go, notify, newId, send } = store
  const ob = state.onboardingThread || { step: 'crm' }
  // Always merge into the latest thread state: a step can move after a delay (reply → act), and a stale copy would drop notes.
  const latest = useRef(ob)
  latest.current = ob
  const set = patch => { latest.current = { ...latest.current, ...patch }; dispatch({ type: 'set', key: 'onboardingThread', value: latest.current }) }
  const next = (from, patch = {}) => {
    let at = ORDER.indexOf(from) + 1
    const crm = patch.crm || latest.current.crm
    // Import only matters when no CRM came in; skip it otherwise.
    if (ORDER[at] === 'import' && crm && crm !== 'none' && crm !== 'later') at += 1
    // Reaching the end closes setup (plan A): the home stops nudging, the thread stays in the sidebar.
    set({ ...patch, step: ORDER[at], ...(ORDER[at] === 'done' ? { closedAt: new Date().toISOString() } : {}) })
  }
  const onAction = (action, context = {}) => {
    if (action === 'connect') return openConnect({ need: context.need, app: context.app, origin: 'onboarding' })
    if (action === 'crm-none') return next('crm', { crm: 'none' })
    if (action === 'crm-later') return next('crm', { crm: 'later' })
    if (action === 'email-later') return next('email', { email: 'later' })
    if (action === 'found-ok') return next('found')
    if (action === 'import') return go('/import')
    if (action === 'import-later') return next('import', { imported: 'later' })
    if (action === 'teammate-create') {
      const job = JOBS.find(j => j.value === context.value)
      if (!job) return
      // A real custom teammate job (same shape as a template pick), so it shows in Plugins and runs like any other.
      const id = newId ? newId('agt') : 'agt_' + Date.now()
      dispatch({ type: 'agentCreate', id, agent: { kind: 'custom', name: job.label, desc: job.sub, prompt: job.sub, status: 'running', schedule: job.schedule, needs: job.needs, onHome: true, counts: { runs: 0 }, fromOnboarding: true } })
      const missing = job.needs.filter(n => !has(state, n))
      notify?.(`${job.label} teammate is set up. It asks before anything goes out.${missing.length ? ` It starts once ${missing.join(' and ')} is connected.` : ''}`)
      return next('teammate', { teammate: job.value, teammateId: id })
    }
    if (action === 'teammate-later') return next('teammate', { teammate: 'later' })
    // A starter after setup asks in this same thread, like any chat.
    if (action === 'ask' && context.text && ob.chatId) return send(context.text, ob.chatId)
    if (action === 'undo') {
      // Undo is real: a connection made here is disconnected, a teammate made here is removed. Later steps reopen in order.
      if (context.key === 'crm' && has(state, 'crm') && ob.crm && !['later', 'none', 'admin'].includes(ob.crm)) dispatch({ type: 'disconnect', name: ob.crm })
      if (context.key === 'email' && has(state, 'email') && ob.email && !['later', 'admin'].includes(ob.email)) dispatch({ type: 'disconnect', name: ob.email })
      if (context.key === 'teammate' && ob.teammateId) dispatch({ type: 'agentDelete', id: ob.teammateId })
      const keep = ORDER.slice(0, ORDER.indexOf(context.step))
      const cleared = Object.fromEntries(['crm', 'email', 'imported', 'teammate', 'teammateId'].filter(k => !keep.includes(k === 'imported' ? 'import' : k === 'teammateId' ? 'teammate' : k)).map(k => [k, undefined]))
      return set({ ...cleared, step: context.step, closedAt: undefined })
    }
  }

  // Free text while a step is open: answer it, or explain and ask the step again. Each exchange is kept in ob.notes, placed after
  // the step it was about, so a refresh shows the same thread.
  const reply = text => {
    const t = text.trim()
    if (!t) return
    const step = ob.step
    let answer, act
    const app = ALIASES.find(([re]) => re.test(t))
    if (/^(skip|later|not now|maybe later|no thanks)\b/i.test(t) || /\b(skip|later)\b/i.test(t) && t.split(/\s+/).length <= 4) {
      const later = { crm: 'crm-later', email: 'email-later', import: 'import-later', teammate: 'teammate-later', found: 'found-ok' }[step]
      answer = later ? 'Sure, skipping that for now. You can come back to it from setup any time.' : 'Nothing left to skip. Ask me anything.'
      act = later && (() => onAction(later))
    } else if (app && (step === app[2] || step === 'crm' || step === 'email')) {
      answer = `Opening ${app[1]}. You sign in there; I only get read access until you approve more.`
      act = () => onAction('connect', { need: app[2], app: app[1] })
    } else if (step === 'crm' && /\b(no crm|don'?t have|do not have|none|spreadsheet|excel|sheets?)\b/i.test(t)) {
      answer = 'No problem. We can start without a CRM.'
      act = () => onAction('crm-none')
    } else if (step === 'found' && /^(ok|okay|yes|continue|next|go|sure|looks good)\b/i.test(t)) {
      answer = 'Great.'
      act = () => onAction('found-ok')
    } else if (step === 'teammate' && JOBS.find(j => new RegExp(j.label.split(' ')[0].slice(0, 6), 'i').test(t))) {
      const job = JOBS.find(j => new RegExp(j.label.split(' ')[0].slice(0, 6), 'i').test(t))
      answer = `Setting up a ${job.label} teammate.`
      act = () => onAction('teammate-create', { value: job.value })
    } else if (/what (is|are) raya|who are you|what (do|can) you do|how does (this|it|raya) work/i.test(t)) {
      answer = ABOUT + ' ' + ASK_AGAIN[step]
    } else {
      answer = `I can help with that once setup is done. ${ASK_AGAIN[step] || ''}`.trim()
    }
    set({ notes: [...(ob.notes || []), { id: 'n' + Date.now(), step, q: t, a: answer }] })
    // The step moves after Raya's line lands, so the order reads naturally.
    if (act) window.setTimeout(act, 450)
  }
  return { state, ob, onAction, reply, go }
}

const ASK_AGAIN = {
  crm: 'For now: which CRM do your deals live in? Or say "no CRM".',
  email: 'For now: Google Workspace or Outlook? Or say "later".',
  found: 'Say "continue" when you are ready.',
  import: 'Want to import a list, or skip it for now?',
  teammate: 'Which job should your first teammate do: follow-ups, meeting prep, pipeline hygiene or event prospecting?',
}

function buildItems(state, ob) {
  const at = ORDER.indexOf(ob.step)
  const reached = id => ORDER.indexOf(id) <= at
  const name = (state.user?.Name || '').split(' ')[0]
  const open = state.opps || []
  const deals = open.filter(o => !o.IsClosed)
  const companies = new Set(open.map(o => o.AccountId).filter(Boolean)).size
  // Meetings come only from a connected calendar (gap 5): no calendar, no meetings count.
  const week = has(state, 'calendar') || has(state, 'email') ? meetingRows(state).filter(m => Date.parse(m.at) - Date.now() < 7 * 864e5 && Date.parse(m.at) > Date.now()).length : null

  const fold = (text, step, key, tone = 'success') => ({ resolved: { text, tone, undo: { name: 'undo', context: { step, key } } } })
  const label = v => v === 'later' ? 'Skipped for now' : v === 'none' ? 'Starting without a CRM' : v === 'admin' ? 'Waiting for your admin' : `${v} connected`

  const items = [
    { type: 'text', id: 'hi', text: `Hi${name ? ' ' + name : ''}, I'm Raya. I keep your CRM current from your email, calls and meetings, so you never update it by hand.` },
    // The 4 promises as one quiet line (client round 4: minimal), not 4 big rows.
    { type: 'text', id: 'promise', tone: 'muted', text: 'Nothing changes without your OK. You can undo anything, and every step is logged.' },
    { type: 'text', id: 'crm-lead', text: "Let's start with where your deals live." },
    { type: 'card', id: 'crm', icon: 'connector', title: 'Where do your deals live?', sub: 'Connect your CRM and I will read your companies, people and deals.',
      status: ob.crm ? null : { label: 'Step 1 of 4', tone: 'neutral' },
      blocks: ob.crm ? [] : [{ type: 'rows', items: CRMS.map(app => ({ title: app, action: { label: state.conn?.[app]?.status === 'admin' ? 'Requested' : 'Connect', name: 'connect', context: { need: 'crm', app } } })) }],
      ...(ob.crm ? fold(label(ob.crm), 'crm', 'crm', ob.crm === 'later' || ob.crm === 'admin' ? 'warning' : 'success')
        : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'crm-later' }, { kind: 'neutral', label: 'No CRM, start fresh', name: 'crm-none' }] } }) },
  ]
  if (reached('email')) items.push({ type: 'text', id: 'email-lead', text: ob.crm && !['later', 'none', 'admin'].includes(ob.crm) ? `${ob.crm} is in. Next, your email and calendar, so I can see the conversations behind each deal.` : 'No problem. Next, your email and calendar, so I can see the conversations behind each deal.' })
  if (reached('email')) items.push({ type: 'card', id: 'email', icon: 'mail', title: 'Connect your email and calendar',
    sub: 'So I can log activity, prep your meetings and send drafts from your own address.',
    status: ob.email ? null : { label: 'Step 2 of 4', tone: 'neutral' },
    blocks: ob.email ? [] : [{ type: 'rows', items: MAILS.map(app => ({ title: app, action: { label: state.conn?.[app]?.status === 'admin' ? 'Requested' : 'Connect', name: 'connect', context: { need: 'email', app } } })) }],
    ...(ob.email ? fold(label(ob.email), 'email', 'email', ob.email === 'later' || ob.email === 'admin' ? 'warning' : 'success')
      : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'email-later' }] } }) })
  if (reached('found')) {
    const nothing = !has(state, 'crm') && !has(state, 'email')
    items.push({ type: 'text', id: 'found-lead', text: nothing ? 'Nothing is connected yet, so there is nothing for me to read.' : 'Let me take a look.' })
    // The wow moment: Raya visibly reads the user's own tools, then shows what it found.
    if (!nothing) items.push({ type: 'steps', id: 'reading', items: [
      has(state, 'crm') && { text: `Reading ${appFor(state, 'crm')}: companies, people, open deals`, state: 'done' },
      has(state, 'email') && { text: `Reading ${appFor(state, 'email')}: this week's meetings and threads`, state: 'done' },
      { text: 'Matching activity to deals', state: 'done' },
    ].filter(Boolean) })
    items.push({ type: 'card', id: 'found', icon: 'spark', title: nothing ? 'Nothing to read yet' : 'Here is what I found',
      sub: nothing ? 'Connect a tool any time from the + in the chat, or import a list next.' : 'From your own data, read only.',
      status: ob.step === 'found' ? { label: 'Step 3 of 4', tone: 'neutral' } : null,
      blocks: nothing ? [] : [{ type: 'stats', items: [
        { label: 'Open deals', value: deals.length }, { label: 'Companies', value: companies },
        ...(week === null ? [] : [{ label: 'Meetings this week', value: week }]),
      ], source: [has(state, 'crm') && appFor(state, 'crm'), has(state, 'email') && appFor(state, 'email')].filter(Boolean).join(' and ') }],
      ...(ob.step === 'found' ? { footer: { actions: [{ kind: 'primary', label: 'Continue', name: 'found-ok' }] } } : { resolved: { text: 'Seen', tone: 'neutral' } }) })
  }
  if (reached('import') && ob.crm && ['none', 'later'].includes(ob.crm)) {
    items.push({ type: 'text', id: 'import-lead', text: 'You can also bring in a list, and I will start from that.' })
    items.push({ type: 'card', id: 'import', icon: 'up', title: 'Bring in a list instead',
      sub: 'A CSV or spreadsheet of companies, people or deals. I map the columns and show duplicates before anything is saved.',
      ...(ob.imported ? fold('Skipped for now', 'import', 'imported', 'warning')
        : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'import-later' }, { kind: 'primary', label: 'Import a file', name: 'import' }] } }) })
  }
  if (reached('teammate')) items.push({ type: 'text', id: 'teammate-lead', text: 'Last thing. A teammate is an agent that does one job for you in the background. Pick its first job.' })
  if (reached('teammate')) items.push({ type: 'card', id: 'teammate', icon: 'agent', title: 'Create your first teammate',
    sub: 'Pick one job. It works in the background and asks you before anything goes out.',
    status: ob.teammate ? null : { label: 'Step 4 of 4', tone: 'neutral' },
    blocks: ob.teammate ? [] : [{ type: 'choice', options: JOBS, label: 'First job', submit: { label: 'Create teammate' }, action: { name: 'teammate-create' } }],
    ...(ob.teammate ? fold(ob.teammate === 'later' ? 'Skipped for now' : `${JOBS.find(j => j.value === ob.teammate)?.label} teammate created`, 'teammate', 'teammate', ob.teammate === 'later' ? 'warning' : 'success')
      : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'teammate-later' }] } }) })
  if (reached('done')) {
    const crm = has(state, 'crm'), email = has(state, 'email')
    const asks = crm || email
      ? [crm && 'Which deals need attention this week?', email && 'Prep me for my next meeting', crm && !email && 'Which deals have no next step?', 'What can you do for my sales team?'].filter(Boolean).slice(0, 3)
      : ['What can you do for my sales team?', 'How do I connect my CRM later?', 'Show me an example with sample data']
    items.push({ type: 'text', id: 'done-lead', text: "You're set up. Ask me anything, or try one of these." })
    items.push({ type: 'actions', id: 'done-asks', items: asks.map(text => ({ kind: 'neutral', label: text, name: 'ask', context: { text } })) })
  }
  return items
}

export function OnboardingThread({ chat }) {
  const { state, ob, onAction } = useOnboarding()
  const { dispatch } = useStore()
  // A connection made in the ConnectSheet moves the thread on by itself; "needs your admin" moves on too, marked as waiting.
  useAutoAdvance(state, ob, dispatch)

  const items = buildItems(state, ob)
  // Free-text exchanges sit after the card of the step they were about.
  const notes = ob.notes || []
  const merged = []
  for (const item of items) {
    merged.push(item)
    if (item.type === 'card') notes.filter(n => n.step === item.id).forEach(n => merged.push({ type: 'user', id: n.id + 'q', text: n.q }, { type: 'text', id: n.id + 'a', text: n.a }))
  }
  notes.filter(n => !items.some(i => i.type === 'card' && i.id === n.step)).forEach(n => merged.push({ type: 'user', id: n.id + 'q', text: n.q }, { type: 'text', id: n.id + 'a', text: n.a }))

  return <>
    <PacedReply items={merged} onAction={onAction} fresh={!ob.played} onPlayed={() => !ob.played && dispatch({ type: 'set', key: 'onboardingThread', value: { ...ob, played: true } })} />
    {/* After setup the thread is an ordinary chat: what the user asks next lands under it. */}
    {chat?.messages?.length > 0 && <Thread chat={chat} />}
  </>
}

// CRM / email connected (or waiting on an admin) in the ConnectSheet: move the thread on.
function useAutoAdvance(state, ob, dispatch) {
  useEffect(() => {
    const set = patch => dispatch({ type: 'set', key: 'onboardingThread', value: { ...ob, ...patch } })
    const after = (from, patch) => {
      let at = ORDER.indexOf(from) + 1
      const crm = patch.crm || ob.crm
      if (ORDER[at] === 'import' && crm && crm !== 'none' && crm !== 'later') at += 1
      set({ ...patch, step: ORDER[at] })
    }
    if (ob.step === 'crm' && has(state, 'crm')) after('crm', { crm: appFor(state, 'crm') })
    else if (ob.step === 'crm' && CRMS.some(name => pending(state, name))) after('crm', { crm: 'admin' })
    if (ob.step === 'email' && has(state, 'email')) after('email', { email: appFor(state, 'email') })
    else if (ob.step === 'email' && MAILS.some(name => pending(state, name))) after('email', { email: 'admin' })
  }, [ob.step, state.conn])
}

/* The Getting started chat body (plan A): Raya's turn with her avatar, the paced items, and a composer that answers the open step.
   Once setup is closed, the composer is an ordinary chat composer for this same thread. */
export function OnboardingChat({ chat }) {
  const { state, ob, reply } = useOnboarding()
  const { send, dispatch } = useStore()
  const closed = Boolean(ob.closedAt)
  const onSend = text => closed ? send(text, chat.id) : reply(text)
  return <div className="chat grok" data-conversation-layout="" data-onboarding-chat="">
    <div className="thread" data-conversation-thread="" role="log" aria-label="Getting started" aria-live="polite">
      <div className="thread-col">
        <div data-thread-answer="">
          <div data-answer-head=""><span data-answer-avatar=""><WorkspaceCharacter size={30} animated /></span></div>
          <div data-answer-body=""><OnboardingThread chat={chat} /></div>
        </div>
      </div>
    </div>
    <div data-conversation-footer="">
      <Composer onSend={onSend} placeholder={closed ? 'Ask Raya' : 'Reply to Raya, or ask a question'} disabled={chat.pending}
        onStop={() => dispatch({ type: 'chatStop', id: chat.id })} />
    </div>
  </div>
}

/* Paced reply (client rounds 4 and 6): Raya's lines arrive one at a time. Typing dots, then each line streams word by word
   (~25 ms a word); cards fade in after the line that introduces them. A fresh thread plays from the top; on return everything
   already said shows at once and only new lines are paced. Reduced motion shows them at once. User lines show at once. */
function PacedReply({ items, onAction, fresh, onPlayed }) {
  const total = items.length
  const [shown, setShown] = useState(() => fresh ? 0 : total)
  const [words, setWords] = useState(Infinity)
  const [typing, setTyping] = useState(false)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const played = useRef(false)
  const end = useRef(null)
  const current = items[shown - 1]
  const count = current?.type === 'text' ? current.text.split(/\s+/).length : 0
  // Keep the newest line in view as it arrives, and open a resumed thread at its end, like any chat.
  useEffect(() => { if (shown > 0) end.current?.scrollIntoView({ block: 'end', behavior: reduce || !played.current && !fresh ? 'auto' : 'smooth' }) }, [shown, total, words > count])
  useEffect(() => {
    if (shown > total) { setShown(total); return }
    if (reduce) { setShown(total); setWords(Infinity); return }
    // Still streaming the last line.
    if (current?.type === 'text' && words < count) {
      const t = window.setTimeout(() => setWords(n => n + 1), 28)
      return () => window.clearTimeout(t)
    }
    if (shown >= total) {
      setTyping(false)
      if (!played.current) { played.current = true; onPlayed?.() }
      return
    }
    const nextItem = items[shown]
    // The user's own words show at once; Raya's next line comes after a short typing beat.
    if (nextItem?.type === 'user') { setShown(n => n + 1); setWords(Infinity); return }
    setTyping(true)
    const t = window.setTimeout(() => {
      setTyping(false)
      setShown(n => n + 1)
      setWords(nextItem?.type === 'text' ? 1 : Infinity)
    }, nextItem?.type === 'text' ? 650 : 380)
    return () => window.clearTimeout(t)
  }, [shown, total, words])

  const visible = items.slice(0, Math.min(shown, total)).map((item, i) =>
    i === shown - 1 && item.type === 'text' && words < count ? { ...item, text: item.text.split(/\s+/).slice(0, words).join(' ') } : item)
  // Group runs of Raya items into one AgentReply; user lines render as the user's bubble.
  const groups = []
  for (const item of visible) {
    if (item.type === 'user') groups.push(item)
    else if (Array.isArray(groups[groups.length - 1])) groups[groups.length - 1].push(item)
    else groups.push([item])
  }
  return <section data-onboarding-thread="" aria-label="Get started with Raya" aria-busy={typing || shown < total}>
    {groups.map((g, i) => Array.isArray(g)
      ? <AgentReply key={g[0].id || i} items={g} onAction={onAction} />
      : <div key={g.id} data-onboarding-user=""><UserLine m={{ text: g.text }} /></div>)}
    {typing && <span data-onboarding-typing="" role="status" aria-label="Raya is typing"><i /><i /><i /></span>}
    <div ref={end} />
  </section>
}
