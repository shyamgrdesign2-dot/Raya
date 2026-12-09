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
import { channelOf } from '../../account'
import { meetingRows } from '../../calendar'
import { tempId } from '../../model'
import { STAGES } from '../../data'
import { consentFor } from '../../components/ConnectSheet'
import { Icon as RayaIcon } from '@/components/icons'
import { roleLabel } from '../agent-blocks/about-block'
import './onboarding-thread.css'

const CRMS = ['Salesforce', 'HubSpot', 'Zoho CRM', 'Pipedrive', 'Attio']
const MAILS = ['Google Workspace', 'Outlook']
const JOBS = [
  { value: 'followups', label: 'Follow-ups', sub: 'Drafts a follow-up after every meeting, for you to approve', schedule: 'After each meeting', needs: ['email'] },
  { value: 'prep', label: 'Meeting prep', sub: 'A one-page brief before each external meeting', schedule: '30 min before each meeting', needs: ['calendar'] },
  { value: 'hygiene', label: 'Pipeline hygiene', sub: 'Flags stale deals and missing next steps every morning', schedule: 'Weekdays at 8:00', needs: ['crm'] },
  { value: 'events', label: 'Event prospecting', sub: 'Who to meet at your next event, from your accounts and lookalikes', schedule: 'Before each event', needs: ['crm'] },
]
// 'about' (seventh session): UAT's sign-up questions (role, company, size, industry) as one confirm card after the first look.
// It is not one of the counted steps: a single click, and the answers only tune what Raya suggests.
const ROLE_JOB = { ae: 'followups', sdr: 'events', leader: 'hygiene', revops: 'hygiene', founder: 'prep' }
const ORDER = ['scan', 'about', 'crm', 'email', 'found', 'import', 'teammate', 'done']
/* The first look (client, fifth session: "it should make him say wow"): signed in with Google, Raya offers to read the calendar and
   the last 90 days of email before asking anything, works while you watch, and shows what it found. Prototype numbers, read only. */
const SCAN_STEPS = [
  { text: 'Checking your calendar', done: '9 meetings this week, 4 with customers', ms: 900 },
  { text: 'Reading 90 days of email', done: '1,240 emails, 312 with customers', ms: 1500 },
  { text: 'Matching people to companies', done: '61 people at 24 companies', ms: 1200 },
  { text: 'Sketching your pipeline', done: '7 open deals worth $412k', ms: 1100 },
]
const FOUND = [{ value: '$412k', label: 'moving across 7 deals', tone: 'success' }, { value: '3', label: 'deals gone quiet', tone: 'warning' }]
const SCAN_MS = SCAN_STEPS.reduce((n, x) => n + x.ms, 0) + 300
// The CRM a team admin connected before inviting (prototype: the demo workspace runs on HubSpot).
const TEAM_CRM = 'HubSpot'
// How the user signed in: Google covers email and calendar; Slack and Telegram do not, so the first look starts with a connect.
const viaOf = state => state.session?.via || 'google'
const CHANNEL_NAME = { slack: 'Slack', telegram: 'Telegram' }
// UAT's questions, guessed from what the first look read (prototype: the Google account is ben@northwind.io).
function aboutGuess(state, ob) {
  const domain = (state.user?.Email || '').split('@')[1] || ''
  const own = domain && !/gmail|outlook|yahoo|hotmail|raya\.ai/.test(domain) ? domain.split('.')[0].replace(/^\w/, c => c.toUpperCase()) : ''
  const looked = ob.scan === 'done'
  return { role: state.role || (looked ? 'ae' : ''), company: state.onboarding?.company || state.workspace?.name && state.invitedBy && state.workspace.name || own || (looked ? 'Northwind' : ''),
    size: state.onboarding?.size || (looked ? '11 to 50' : ''), industry: state.onboarding?.industry || (looked ? 'Software and SaaS' : '') }
}

export function onboardingThreadOpen(state) {
  return state.stage === 'new' && !state.onboardingThread?.closedAt
}

// Setup progress for the sidebar ring and the "Finish setup" tile: the four decisions (CRM, email, what Raya found, teammate).
const DECIDED = ['scan', 'crm', 'email', 'found', 'teammate']
// Only real outcomes count (plan B): a skipped step stays open in the ring, so it keeps nudging after setup closes.
export function onboardingProgress(state) {
  const ob = state.onboardingThread || { step: 'scan' }
  const at = ORDER.indexOf(ob.step)
  const real = {
    scan: ob.scan === 'done',
    crm: ob.crm && !['later', 'admin'].includes(ob.crm),
    email: ob.email && !['later', 'admin'].includes(ob.email),
    found: ORDER.indexOf('found') < at,
    teammate: ob.teammate && ob.teammate !== 'later',
  }
  // The next step still open, named for the home setup strip (seventh session).
  const next = DECIDED.find(id => !real[id])
  return { done: DECIDED.filter(id => real[id]).length, total: DECIDED.length, next: next && NEXT_LABEL[next] }
}
const NEXT_LABEL = { scan: 'Take a first look', crm: 'Connect your CRM', email: 'Connect email and calendar', found: 'See what I found', teammate: 'Create your first teammate' }

/* The Getting started thread (plan A, 9 Dec 2026): onboarding is a real chat in state.chats (kind 'onboarding'), pinned at the top
   of the sidebar. It is created once per workspace; if the user deleted it, opening setup makes it again. Returns its id. */
// The id being created, so a second call before the store updates (React's double effects) reuses it instead of making two.
let creating = null
export function ensureOnboardingChat(state, dispatch, newId) {
  const ob = state.onboardingThread || { step: 'scan' }
  const found = ob.chatId && state.chats.find(c => c.id === ob.chatId)
  if (found) return found.id
  const other = state.chats.find(c => c.kind === 'onboarding')
  if (other) { dispatch({ type: 'set', key: 'onboardingThread', value: { step: 'scan', ...ob, chatId: other.id } }); return other.id }
  if (creating) return creating
  const id = newId ? newId('cht') : 'cht_' + Date.now()
  creating = id
  window.setTimeout(() => { creating = null }, 1000)
  dispatch({ type: 'chatCreate', id, title: 'Getting started', kind: 'onboarding' })
  dispatch({ type: 'set', key: 'onboardingThread', value: { step: 'scan', ...ob, chatId: id } })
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
  const { state, dispatch, openConnect, go, notify, newId, send, getState } = store
  const ob = state.onboardingThread || { step: 'scan' }
  // Always merge into the latest thread state: a step can move after a delay (reply → act), and a stale copy would drop notes.
  const latest = useRef(ob)
  latest.current = ob
  const set = patch => { latest.current = { ...latest.current, ...patch }; dispatch({ type: 'set', key: 'onboardingThread', value: latest.current }) }
  const next = (from, patch = {}) => {
    let at = ORDER.indexOf(from) + 1
    const crm = patch.crm || latest.current.crm
    // Import only matters when no CRM came in and email is connected; with nothing connected, the found step already offers
    // Import and Sample data (plan B), so it is not asked twice.
    const now = getState ? getState() : state
    // Email already in from the first look (client, seventh session): no step to ask, straight to what Raya found.
    // Joined a team (invite): the team's CRM is already in, so that step is done for them, said in one line.
    if (ORDER[at] === 'crm' && now.invitedBy) {
      if (!has(now, 'crm')) dispatch({ type: 'connectResult', name: TEAM_CRM, outcome: 'connected' })
      patch = { ...patch, crm: TEAM_CRM, crmTeam: true }; at += 1
    }
    const crmNow = patch.crm || crm
    if (ORDER[at] === 'email' && has(now, 'email')) { patch = { ...patch, email: appFor(now, 'email'), emailAuto: true }; at += 1 }
    if (ORDER[at] === 'found' && hasData(now, { ...latest.current, ...patch })) at += 1
    if (ORDER[at] === 'import' && (crmNow && crmNow !== 'none' && crmNow !== 'later' || !has(now, 'email'))) at += 1
    // Reaching the end closes setup (plan A): the home stops nudging, the thread stays in the sidebar.
    set({ ...patch, step: ORDER[at], ...(ORDER[at] === 'done' ? { closedAt: new Date().toISOString() } : {}) })
  }
  const onAction = (action, context = {}) => {
    // Plan C: picking an app opens its connect card inline; the card's Connect opens the sign-in, Not now goes back to the list.
    // One click (client, seventh session): a row's Connect opens the sign-in at once; the inline card follows its state.
    if (action === 'pick') { set({ picked: { need: context.need, app: context.app }, cleared: state.connectLast?.at }); return onAction('connect', context) }
    if (action === 'connect' && context.op) {
      const p = latest.current.picked
      if (context.op === 'later') return set({ picked: undefined, cleared: state.connectLast?.at })
      if (context.op === 'copy') return onAction('admin-copy')
      if (context.op === 'connect' || context.op === 'retry') return onAction('connect', { need: p?.need || context.need, app: p?.app || context.app })
      return
    }
    if (action === 'connect') {
      // Remember what was tried, so a cancelled or failed sign-in can show in this step with Try again (plan B).
      set({ tried: { need: context.need, app: context.app, at: Date.now() } })
      return openConnect({ need: context.need, app: context.app, origin: 'onboarding' })
    }
    if (action === 'retry' && latest.current.tried) return onAction('connect', latest.current.tried)
    if (action === 'pick-other') return set({ cleared: state.connectLast?.at, picked: undefined })
    // No CRM (plan B): tell me about a deal, in one line, and I add it.
    // Raya's ask is a note, so it lands in order with what the user types back.
    if (action === 'deal-ask') return latest.current.dealAsk ? undefined : set({ dealAsk: true, notes: [...(latest.current.notes || []), { id: 'n' + Date.now(), step: 'email', a: DEAL_ASK }] })
    if (action === 'sample-load') { dispatch({ type: 'sampleLoad' }); return set({ sample: true }) }
    if (action === 'sample-remove') { dispatch({ type: 'sampleRemove' }); return set({ sample: undefined }) }
    // Admin approval (plan B): a drafted request to copy or send, a waiting state, and (prototype) a way to approve it.
    if (action === 'admin-copy') {
      try { navigator.clipboard?.writeText(adminRequest(ob.adminApp, state)) } catch { /* copy is best effort */ }
      return notify?.('Request copied. Paste it to your admin.')
    }
    if (action === 'admin-send') { notify?.(`Request sent to your ${ob.adminApp} admin.`); return set({ adminSent: new Date().toISOString() }) }
    if (action === 'admin-approve' && ob.adminApp) return dispatch({ type: 'connectResult', name: ob.adminApp, outcome: 'connected' })
    if (action === 'scan-go') {
      set({ scan: 'running', scanAt: Date.now() })
      // The Google sign-in already covers Gmail and Calendar (simulated consent at sign-in), so the email step is done too.
      window.setTimeout(() => {
        if (latest.current.scan !== 'running') return // stopped while it ran
        const now = getState ? getState() : state
        if (!has(now, 'email')) dispatch({ type: 'connectResult', name: 'Google Workspace', outcome: 'connected' })
        next('scan', { scan: 'done' })
      }, SCAN_MS)
      return
    }
    if (action === 'scan-skip') {
      // Google sign-in already gave Gmail and Calendar: stopping the look does not take that back, so the email step stays done.
      const now = getState ? getState() : state
      if (viaOf(now) === 'google' && !has(now, 'email')) dispatch({ type: 'connectResult', name: 'Google Workspace', outcome: 'connected' })
      return next('scan', { scan: 'skipped' })
    }
    // About you: saved where UAT's Welcome saves it (state.onboarding, state.role, the workspace name), then on to the CRM.
    if (action === 'about' && context.op === 'save') {
      dispatch({ type: 'welcomeDone', answers: { ...(state.onboarding || {}), ...context.answers, via: 'chat' } })
      return next('about', { about: context.answers })
    }
    if (action === 'crm-none') return next('crm', { crm: 'none' })
    if (action === 'crm-later') return next('crm', { crm: 'later' })
    if (action === 'email-later') return next('email', { email: 'later' })
    if (action === 'found-ok') return next('found')
    // Import runs inside the thread as an import card (plan C), anchored under the card that offered it.
    if (action === 'import' && !context.op) return set({ importFrom: latest.current.step === 'found' ? 'found' : latest.current.step, importOpen: true })
    if (action === 'import' && context.op === 'later' && latest.current.step === 'found') return next('found')
    if (action === 'import' && context.op === 'later') return latest.current.step === 'import' && !latest.current.importOpen ? next('import', { imported: 'later' }) : set({ importOpen: false })
    if (action === 'import' && context.op === 'run') {
      const f = context.file, col = field => f.columns.findIndex(c => context.mapping[c] === field)
      const [nameAt, acctAt, amtAt, stageAt] = ['name', 'account', 'amount', 'stage'].map(col)
      const close = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)
      const ids = f.rows.map(row => {
        const id = tempId('Opportunity')
        const stage = STAGES.find(x => stageAt >= 0 && new RegExp(x.split(/[\s/]/)[0], 'i').test(row[stageAt])) || STAGES[0]
        dispatch({ type: 'oppCreate', opp: { Id: id, Name: row[nameAt] || row[acctAt] || 'Imported deal', Amount: amtAt >= 0 ? Number(row[amtAt]) || 0 : 0, StageName: stage, CloseDate: close, NextStep: '', imported: true } })
        return id
      })
      const from = latest.current.importFrom || (latest.current.step === 'import' || latest.current.imported ? 'import' : undefined)
      if (latest.current.step === 'found') return next('found', { importIds: ids })
      if (from === 'email') return next('email', { email: 'import', importIds: ids })
      if (from === 'import') return next('import', { imported: 'done', importIds: ids })
      return set({ importIds: ids })
    }
    if (action === 'import' && context.op === 'undo') {
      (latest.current.importIds || []).forEach(id => dispatch({ type: 'oppRemove', id }))
      const from = latest.current.importFrom || (latest.current.step === 'import' || latest.current.imported ? 'import' : undefined)
      return set({ importIds: undefined, ...(from === 'email' || from === 'import' ? { step: from, email: from === 'email' ? undefined : latest.current.email, imported: undefined } : {}) })
    }
    if (action === 'teammate' && context.op === 'undo') return onAction('undo', { step: 'teammate', key: 'teammate' })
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
      if (context.key === 'crm' && ob.adminApp && state.conn?.[ob.adminApp]) dispatch({ type: 'disconnect', name: ob.adminApp })
      if (context.key === 'email' && has(state, 'email') && ob.email && !['later', 'admin'].includes(ob.email)) dispatch({ type: 'disconnect', name: ob.email })
      if (context.key === 'teammate' && ob.teammateId) dispatch({ type: 'agentDelete', id: ob.teammateId })
      if (context.key === 'deal' && ob.dealId) dispatch({ type: 'oppRemove', id: ob.dealId })
      const keep = ORDER.slice(0, ORDER.indexOf(context.step))
      const cleared = Object.fromEntries([...(context.step === 'scan' ? ['scan', 'scanAt'] : []), 'crm', 'email', 'imported', 'teammate', 'teammateId', ...(context.step === 'crm' ? ['adminApp', 'adminSent', 'dealAsk', 'dealId', 'deal'] : [])].filter(k => !keep.includes(k === 'imported' ? 'import' : k === 'teammateId' ? 'teammate' : k)).map(k => [k, undefined]))
      // The exchanges about the reopened steps go with them, so the thread reads as one path. Undoing a typed deal says so.
      const from = ORDER.indexOf(context.step)
      const notes = (latest.current.notes || []).filter(n => ORDER.indexOf(n.step === 'admin' ? 'crm' : n.step) < from || n.step === 'email' && context.key === 'deal')
      const deal = context.key === 'deal' && ob.dealId ? { dealId: undefined, deal: undefined, dealAsk: true, email: undefined,
        notes: [...notes, { id: 'n' + Date.now(), step: 'email', a: `Removed ${ob.deal?.company || 'that deal'}. Tell me another, or pick another way to start.` }] } : { notes }
      return set({ ...cleared, ...deal, step: context.step, closedAt: undefined })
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
    // Skip words and questions are never a deal name.
    const skipping = /^(skip|later|not now|maybe later|no thanks|no|nope|cancel)\b/i.test(t) || /\b(skip|later)\b/i.test(t) && t.split(/\s+/).length <= 4
    const asking = /\?\s*$/.test(t) || /^(what|how|why|who|can|do|does|is)\b/i.test(t)
    const deal = step === 'email' && ob.dealAsk && !ob.dealId && !skipping && !asking && !app ? parseDeal(t) : null
    // The first look: yes words start it, skip words pass it.
    if (step === 'scan' && !ob.scan && !asking && (/\b(yes|yeah|sure|ok|okay|go|go ahead|take a look|look|start|do it)\b/i.test(t) || skipping)) {
      set({ notes: [...(latest.current.notes || []), { id: 'n' + Date.now(), step, q: t, a: skipping ? 'No problem. I will wait.' : 'On it.' }] })
      return onAction(skipping ? 'scan-skip' : 'scan-go')
    }
    if (step === 'about' && /^(yes|yep|yeah|right|correct|looks right|ok|okay|sure)\b/i.test(t)) {
      const g = aboutGuess(state, ob)
      if (g.role && g.company) { answer = 'Great.'; act = () => onAction('about', { op: 'save', answers: g }) }
    }
    if (act) { /* handled above */ } else if (deal) {
      const id = tempId('Opportunity')
      const close = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)
      dispatch({ type: 'oppCreate', opp: { Id: id, Name: deal.company, Amount: deal.amount, StageName: deal.stage, CloseDate: close, NextStep: '' } })
      answer = `Added ${deal.company} at ${deal.stage}${deal.amount ? `, ${money(deal.amount)}` : ''}. It is in your Deals now.`
      act = () => next('email', { email: 'deal', dealId: id, deal })
    } else if (step === 'email' && ob.dealAsk && !ob.dealId && !app && !skipping && !asking) {
      answer = 'I need a company name, then the amount and stage if you know them. For example: Acme, $40k, Proposal.'
    } else if (skipping) {
      const later = { crm: 'crm-later', email: 'email-later', import: 'import-later', teammate: 'teammate-later', found: 'found-ok' }[step]
      answer = later ? 'Sure, skipping that for now. You can come back to it from setup any time.' : 'Nothing left to skip. Ask me anything.'
      act = later && (() => onAction(later))
    } else if (app && (step === app[2] || step === 'crm' || step === 'email')) {
      answer = `Opening ${app[1]}. You sign in there; I only get read access until you approve more.`
      act = () => { onAction('pick', { need: app[2], app: app[1] }); onAction('connect', { need: app[2], app: app[1] }) }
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
    } else if (/\bimport\b/i.test(t) && step !== 'done') {
      // + menu > Import a list (or typed): open setup's own import card instead of a dead end (fifth session).
      answer = 'Sure. Send me the list and I will map the columns. Nothing is saved until you press Import.'
      act = () => onAction('import')
    } else if (/what (is|are) raya|who are you|what (do|can) you do|how does (this|it|raya) work/i.test(t)) {
      answer = ABOUT + ' ' + ASK_AGAIN[step]
    } else {
      answer = `I can help with that once setup is done. ${ASK_AGAIN[step] || ''}`.trim()
    }
    set({ notes: [...(latest.current.notes || []), { id: 'n' + Date.now(), step, q: t, a: answer }] })
    // The step moves after Raya's line lands, so the order reads naturally.
    if (act) window.setTimeout(act, 450)
  }
  return { state, ob, onAction, reply, go }
}

const ASK_AGAIN = {
  scan: 'Want me to take a look at your calendar and email first? Say "take a look", or "not now".',
  about: 'Does that look right? Say "yes", or press Change.',
  crm: 'For now: which CRM do your deals live in? Or say "no CRM".',
  email: 'For now: Google Workspace or Outlook? Or say "later".',
  found: 'Say "continue" when you are ready.',
  import: 'Want to import a list, or skip it for now?',
  teammate: 'Which job should your first teammate do: follow-ups, meeting prep, pipeline hygiene or event prospecting?',
}

const DEAL_ASK = 'Tell me one deal in a line: company, amount and stage. For example: Acme, $40k, Proposal.'
const money = n => n >= 1e6 ? `$${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}k` : `$${n}`

// "Acme, $40k, Proposal" → { company, amount, stage }. The company is the first part; amount and stage are found anywhere.
function parseDeal(text) {
  const parts = text.split(/[,;]| at | for /i).map(x => x.trim()).filter(Boolean)
  const company = parts[0]?.replace(/^(it'?s|the deal is|deal:?|add)\s+/i, '').trim()
  if (!company || company.length > 60 || /^\$?\d/.test(company)) return null
  const m = text.match(/\$?\s?(\d+(?:\.\d+)?)\s*(k|m)?\b/i)
  const amount = m ? Math.round(parseFloat(m[1]) * (m[2]?.toLowerCase() === 'm' ? 1e6 : m[2] ? 1e3 : 1)) : 0
  const stage = STAGES.find(x => new RegExp(x.split(/[\s/]/)[0], 'i').test(text)) || STAGES[0]
  return { company, amount, stage }
}

// Real data to show (connected tools, a typed deal or an import): the found card reads it out and the thread moves on by itself.
const hasData = (state, ob) => has(state, 'crm') || has(state, 'email') || Boolean(ob.dealId || ob.importIds?.length)
const adminRequest = (app, state) => `Hi, could you approve Raya for ${app}? It reads companies, people and deals, and changes nothing without approval. Requested by ${state.user?.Name || 'me'}.`

function buildItems(state, ob, connecting) {
  const at = ORDER.indexOf(ob.step)
  const reached = id => ORDER.indexOf(id) <= at
  const name = (state.user?.Name || '').split(' ')[0]
  const via = viaOf(state), channel = CHANNEL_NAME[via] ? via : null
  // Signed in with Slack or Telegram and no inbox yet: the first look starts by connecting one.
  const needMail = via !== 'google' && !has(state, 'email')
  const open = state.opps || []
  const deals = open.filter(o => !o.IsClosed)
  const companies = new Set(open.map(o => o.AccountId).filter(Boolean)).size
  // Meetings come only from a connected calendar (gap 5): no calendar, no meetings count.
  const week = has(state, 'calendar') || has(state, 'email') ? meetingRows(state).filter(m => Date.parse(m.at) - Date.now() < 7 * 864e5 && Date.parse(m.at) > Date.now()).length : null

  // A cancelled or failed sign-in for this step shows in its card with one line, Try again and Pick another app (plan B).
  const last = state.connectLast
  const failedHere = need => ob.tried?.need === need && last && last.name === ob.tried.app && last.at >= ob.tried.at && last.at !== ob.cleared && ob.step === need
  const notice = need => failedHere(need) ? [{ type: 'banner', tone: last.outcome === 'failed' ? 'error' : 'warning',
    text: last.outcome === 'failed' ? last.reason || `${last.name} did not respond. Nothing was shared.` : `${last.name} was not connected. You closed the sign-in, so nothing was shared.` }] : []
  const retry = need => failedHere(need) && !(ob.picked?.need === need) ? [{ kind: 'neutral', label: 'Pick another app', name: 'pick-other' }, { kind: 'tonal', label: 'Try again', name: 'retry' }] : []
  // An app already connected reads Connected with a check; one waiting on an admin reads Requested.
  const appRow = (app, need) => {
    const st = state.conn?.[app]?.status
    return { logo: app, title: app, ...(st === 'connected' ? { tag: { label: 'Connected', tone: 'success' } }
      : { action: { label: st === 'admin' ? 'Requested' : 'Connect', name: 'pick', context: { need, app } } }) }
  }
  // The picked app's inline connect card (plan C), its state read from the sign-in sheet, the last result and the connection.
  const connectBlock = need => {
    const app = ob.picked.app, c = consentFor(app) || {}, st = state.conn?.[app]?.status
    const stateOf = connecting && connecting.app === app ? 'connecting' : st === 'admin' ? 'admin' : failedHere(need) ? 'failed' : st === 'connected' ? 'connected' : 'idle'
    return { type: 'connect', app, state: stateOf, account: state.user?.Email, reason: stateOf === 'failed' && last.outcome === 'cancelled' ? `You closed the ${app} sign-in, so nothing was shared.` : last?.reason,
      read: c.read, can: c.write, never: c.never, skipLabel: 'Other apps', action: { name: 'connect', context: { need, app } } }
  }
  const pickedFor = need => ob.picked?.need === need && ob.step === need
  // Client (round 11): once an app is connected the card keeps its list. The connected row is green with its logo and a Connected
  // tag, first; the others stay listed, dimmed, since one CRM (or one inbox) is used at a time.
  const keptRows = (apps, linked, meta) => [linked, ...apps.filter(a => a !== linked)].map(app => app === linked
    ? { logo: app, title: app, meta, tone: 'success', tag: { label: 'Connected', tone: 'success' } } : { logo: app, title: app, disabled: true })
  const crmLinked = Boolean(ob.crm) && !['later', 'none', 'admin'].includes(ob.crm)
  const fold = (text, step, key, tone = 'success') => ({ resolved: { text, tone, undo: { name: 'undo', context: { step, key } } } })
  const label = v => v === 'later' ? 'Skipped for now' : v === 'none' ? 'Starting without a CRM' : v === 'admin' ? 'Waiting for your admin' : `${v} connected`

  const items = [
    // Client (fifth session): warmer, with the key words bold.
    // Client (fifth session, "too many boxes"): one line of intro with the value in it, then ONE card for the first look. The
    // card keeps its checked list as the result; the findings are one sentence under it. No tiles, no stat boxes.
    { type: 'text', id: 'hi', text: state.invitedBy
        ? `Hi${name ? ' ' + name : ''} 👋 Welcome to **${state.workspace?.name || 'your team'}**. ${state.invitedBy} set me up for the team, so your CRM is already here. Let me take a quick look at your week.`
      : channel ? `Hi${name ? ' ' + name : ''} 👋 I'm **Raya**. You came in through **${CHANNEL_NAME[channel]}**, so I'll message you there when something needs you. First, let me see your week.`
      : `Hi${name ? ' ' + name : ''} 👋 I'm **Raya**. I keep your pipeline moving while you sell. Let me take a quick look at your week.` },
    { type: 'card', id: 'scan', icon: 'search',
      title: ob.scan === 'running' || (!ob.scan && !needMail) ? 'Taking a first look' : ob.scan === 'done' ? 'Your week at a glance' : needMail ? 'Connect email and calendar' : 'Take a first look?',
      sub: ob.scan ? undefined : needMail ? 'Read only. Then I look at your calendar and 90 days of email.' : 'Your calendar and 90 days of email, from your Google sign-in. About 5 seconds.',
      status: ob.scan === 'running' ? { label: 'Working', tone: 'info' } : null,
      // Round 14 (client): one card for the first look. While it runs it shows the steps; once done the title carries the time,
      // the steps fold into "4 steps ›" (the same work-log line as any thread) and the findings are the body. No "Done in" footer.
      ...(ob.scan === 'done' ? { titleMeta: `${Math.round(SCAN_MS / 1000)}s` } : {}),
      blocks: ob.scan === 'running' ? [{ type: 'live', startedAt: ob.scanAt, items: SCAN_STEPS, fold: true }]
        : ob.scan === 'done' ? [{ type: 'live', startedAt: ob.scanAt, items: SCAN_STEPS, fold: true }, { type: 'found', bare: true, title: 'What I found', items: FOUND,
          next: { icon: 'calendar', text: "Helix Health, tomorrow at 10:00. I'll have your brief ready an hour before." } }]
        : needMail && !ob.scan ? [{ type: 'rows', items: MAILS.map(app => appRow(app, 'email')) }] : [],
      ...(ob.scan === 'done' ? {}
        : ob.scan === 'skipped' ? fold('Skipped. Say "take a look" any time', 'scan', 'scan', 'warning')
        // It starts by itself (client, seventh session: Google sign-in already allowed it, and a click to begin is one too many).
        // Stop keeps the human in charge while it runs; Take a look is there only if it was stopped before starting.
        : ob.scan === 'running' || (!ob.scan && !needMail) ? { footer: { actions: [{ kind: 'skip', label: 'Stop', name: 'scan-skip' }] } }
        : ob.scan ? {} : needMail ? { footer: { actions: [{ kind: 'skip', label: 'Not now', name: 'scan-skip' }] } }
        : { footer: { actions: [{ kind: 'skip', label: 'Not now', name: 'scan-skip' }, { kind: 'primary', label: 'Take a look', name: 'scan-go' }] } }) },
  ]
  if (reached('about')) {
    const g = aboutGuess(state, ob), saved = ob.about
    items.push({ type: 'text', id: 'about-lead', text: saved ? 'Got it.' : g.role ? 'From your email, here is what I think you do. Did I get this right?' : 'A little about you, so I suggest the right things.' })
    items.push({ type: 'card', id: 'about', icon: 'people', title: 'About you',
      // Round 12 (client): saved, the card keeps the 2-column details, read only, with the saved line as its footer.
      ...(saved ? { blocks: [{ type: 'about', guess: saved, readOnly: true }], resolved: { text: 'Saved. Change it any time in Settings', tone: 'success' } }
        : { blocks: [{ type: 'about', guess: g, ask: !g.role, action: { name: 'about' } }] }) })
  }
  if (reached('crm')) items.push(
    { type: 'text', id: 'crm-lead', text: ob.crmTeam ? `Your team's **${ob.crm}** is already connected.` : ob.scan === 'done' ? 'I spotted **HubSpot** in your inbox. Is that where your deals live?'
      : "Sure. Where do your deals live?" },
    // No CRM or Later (client, fifth session): the choice reads as the user's own message, and Raya carries on from it. No folded
    // stub card. The anchor keeps typed exchanges about this step in place.
    ...(ob.crm === 'none' || ob.crm === 'later' ? [(ob.notes || []).some(n => n.step === 'crm' && n.q) ? { type: 'anchor', id: 'crm-choice', anchor: 'crm' }
      : { type: 'user', id: 'crm-choice', anchor: 'crm', text: ob.crm === 'none' ? "I don't use a CRM. Let's start fresh." : "I'll connect my CRM later." }] : [{ type: 'card', id: 'crm', icon: 'connector', title: 'Connect your CRM',
      status: null,
      blocks: crmLinked ? [{ type: 'rows', items: keptRows(CRMS.includes(ob.crm) ? CRMS : [ob.crm, ...CRMS], ob.crm, ob.crmTeam ? `Connected by ${state.invitedBy || 'your admin'}` : 'Reading your deals, companies and people') }]
        : ob.crm ? [] : pickedFor('crm') ? [connectBlock('crm')] : [...notice('crm'), { type: 'rows', items: (ob.scan === 'done' ? ['HubSpot', ...CRMS.filter(a => a !== 'HubSpot')] : CRMS)
        .map(app => { const row = appRow(app, 'crm'); return ob.scan === 'done' && app === 'HubSpot' && row.action
          ? { ...row, meta: 'Spotted in your email', action: { ...row.action, kind: 'primary' } } : row }) }],
      // Connected (client, seventh session): the card itself turns green with the app's logo. No Undo: it meant nothing here;
      // disconnecting lives in Connectors.
      ...(crmLinked ? { ...(ob.crmTeam ? { sub: `${state.invitedBy || 'Your admin'} connected it. You see the team's deals; your own email stays yours.` } : {}) }
        : ob.crm ? fold(label(ob.crm), 'crm', 'crm', ob.crm === 'later' || ob.crm === 'admin' ? 'warning' : 'success')
        : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'crm-later' }, ...retry('crm'), { kind: 'neutral', label: 'No CRM, start fresh', name: 'crm-none' }] } }) }]),
    ) // No trust line (client: read as filler).
  // Admin approval needed (plan B): a drafted request, Copy or Send, then the thread goes on while it waits.
  if (ob.adminApp && (ob.crm === 'admin' || ob.adminApprovedAt)) {
    items.push({ type: 'text', id: 'admin-lead', text: `${ob.adminApp} needs your admin to approve me. I've drafted a request for them.` })
    items.push({ type: 'card', id: 'admin', icon: 'lock', title: `Request for your ${ob.adminApp} admin`,
      status: ob.adminApprovedAt ? null : { label: ob.adminSent ? 'Waiting for admin' : 'Draft', tone: ob.adminSent ? 'warning' : 'neutral' },
      blocks: [{ type: 'message', to: `Your ${ob.adminApp} admin`, subject: `Approve Raya for ${ob.adminApp}`, body: adminRequest(ob.adminApp, state), copy: false }],
      ...(ob.adminApprovedAt ? { resolved: { text: `Approved. ${ob.adminApp} connected`, tone: 'success' } }
        : { footer: { meta: ob.adminSent ? 'Sent. I will tell you here when it connects.' : undefined, actions: ob.adminSent
          ? [{ kind: 'ghost', label: 'Simulate approval', name: 'admin-approve' }, { kind: 'neutral', icon: 'copy', label: 'Copy', name: 'admin-copy' }]
          : [{ kind: 'neutral', icon: 'copy', label: 'Copy', name: 'admin-copy' }, { kind: 'primary', label: 'Send to admin', name: 'admin-send' }] } }) })
  }
  const none = ob.crm === 'none'
  const emailLead = ob.adminApp ? 'While we wait, connect your email and calendar.'
    : none ? 'No problem. I can start your pipeline from your inbox or a list.'
    : ob.crm === 'later' ? "Sure. Let's start from your email and calendar."
    : ob.scan === 'done' ? `**${ob.crm}** is in. Your email and calendar are already connected.`
    : `**${ob.crm}** is in. Now your email and calendar.`
  const askEmail = reached('email') && !ob.emailAuto
  if (askEmail) items.push({ type: 'text', id: 'email-lead', text: emailLead })
  if (askEmail) items.push({ type: 'card', id: 'email', icon: none ? 'spark' : 'mail', title: none ? 'Start your pipeline' : 'Connect email and calendar',
    status: null,
    blocks: MAILS.includes(ob.email) ? [{ type: 'rows', items: keptRows(MAILS, ob.email, 'Reading this week\'s meetings and threads') }]
      : ob.email ? (ob.deal ? [{ type: 'fields', items: [{ label: 'Company', value: ob.deal.company }, { label: 'Stage', value: ob.deal.stage }, ...(ob.deal.amount ? [{ label: 'Amount', value: money(ob.deal.amount) }] : [])] }] : [])
      : pickedFor('email') ? [connectBlock('email')] : [...notice('email'), { type: 'rows', items: [
        ...MAILS.map((app, i) => ({ ...appRow(app, 'email'), ...(none && i === 0 ? { tag: { label: 'Recommended', tone: 'success' } } : {}) })),
        ...(none ? [
          { icon: 'upload', title: 'Import a file', meta: 'CSV or spreadsheet', action: { label: 'Import', name: 'import' } },
          { icon: 'chat', title: 'Tell me about a deal', meta: 'One line in the chat', action: { label: ob.dealAsk ? 'Asked' : 'Start', name: 'deal-ask' } },
        ] : []),
      ] }],
    // An import is undone from its own card, which also removes the deals, so this fold carries no second Undo.
    ...(ob.email === 'import' ? { resolved: { text: `Imported ${ob.importIds?.length || 0} deals`, tone: 'success' } }
      : MAILS.includes(ob.email) ? {}
      : ob.email ? fold(ob.email === 'deal' ? `Started with ${ob.deal?.company}` : label(ob.email), 'email', ob.email === 'deal' ? 'deal' : 'email', ob.email === 'later' || ob.email === 'admin' ? 'warning' : 'success')
      : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'email-later' }, ...retry('email')] } }) })

  if (reached('found')) {
    const nothing = !has(state, 'crm') && !has(state, 'email') && !ob.dealId && !ob.importIds?.length
    // Nothing to read (plan B): two ways to see value today, a list or sample data, so the user still tries something.
    if (nothing && !ob.sample) {
      // One card (client, seventh session: "why a card that opens another card?"): the import itself is here, sample data is the
      // other way in, as a button. Done or skipped, it folds to one line.
      items.push({ type: 'text', id: 'found-lead', text: "Nothing is connected yet. Drop your deals here and I'll start from them, or try me on sample data." })
      items.push({ type: 'card', id: 'found', icon: 'upload', title: 'Bring in your deals',
        status: null,
        blocks: ob.step === 'found' || ob.importIds?.length ? [importBlock(state, ob)] : [],
        ...(ob.step === 'found' && !ob.importIds?.length ? { footer: { meta: 'No file to hand?', actions: [{ kind: 'neutral', icon: 'spark', label: 'Try sample data', name: 'sample-load' }] } }
          : ob.importIds?.length ? {} : { resolved: { text: 'Skipped for now', tone: 'warning' } }) })
    } else if (nothing && ob.sample) {
      items.push({ type: 'text', id: 'found-lead', text: 'Sample deals loaded.' })
      items.push({ type: 'card', id: 'found', icon: 'spark', title: 'What I found in the sample',
        status: { label: 'Sample', tone: 'warning' },
        blocks: [{ type: 'stats', items: [{ label: 'Open deals', value: deals.length }, { label: 'Companies', value: companies }], source: 'Sample data' }],
        ...(ob.step === 'found' ? { footer: { actions: [{ kind: 'neutral', label: 'Remove sample data', name: 'sample-remove' }, { kind: 'primary', label: 'Continue', name: 'found-ok' }] } }
          : state.sampleData ? { footer: { actions: [{ kind: 'neutral', label: 'Remove sample data', name: 'sample-remove' }] } } : { resolved: { text: 'Sample data removed', tone: 'neutral' } }) })
    }
    // Only a deal the user typed (plan B): show their pipeline so far, without pretending to read tools.
    const told = !has(state, 'crm') && !has(state, 'email') && (ob.dealId || ob.importIds?.length)
    if (told) {
      const value = deals.reduce((k, o) => k + (o.Amount || 0), 0)
      items.push({ type: 'text', id: 'found-lead', text: 'Here is your pipeline so far.' })
      items.push({ type: 'card', id: 'found', icon: 'spark', title: 'Your pipeline so far', status: null,
        blocks: [{ type: 'stats', items: [{ label: 'Open deals', value: deals.length }, { label: 'Pipeline', value: money(value) }], ...(ob.importIds?.length ? {} : { source: 'What you told me' }) }, ...(ob.importIds?.length ? [importBlock(state, ob)] : [])],
        ...(ob.step === 'found' ? { footer: { actions: [{ kind: 'primary', label: 'Continue', name: 'found-ok' }] } } : {}) })
    }
    // The first look already showed the inbox (client, seventh session): with no CRM after it, no second summary that reads 0 deals.
    const seen = ob.scan === 'done' && !has(state, 'crm')
    if (!nothing && !told && !seen) items.push({ type: 'text', id: 'found-lead', text: 'Reading your tools now.' })
    // The wow moment: Raya visibly reads the user's own tools, then shows what it found.
    // Round 12 (client): once done the steps fold into one "Worked through 3 steps" line, like the work log in any thread.
    if (!nothing && !told && !seen) items.push({ type: 'steps', id: 'reading', fold: true, items: [
      has(state, 'crm') && { text: `Reading ${appFor(state, 'crm')}: companies, people, open deals`, state: 'done' },
      has(state, 'email') && { text: `Reading ${appFor(state, 'email')}: this week's meetings and threads`, state: 'done' },
      { text: 'Matching activity to deals', state: 'done' },
    ].filter(Boolean) })
    if (!nothing && !told && !seen) items.push({ type: 'card', id: 'found', icon: 'spark', title: 'Here is what I found',
      status: null,
      blocks: [{ type: 'stats', items: [
        { label: 'Open deals', value: deals.length }, { label: 'Companies', value: companies },
        ...(week === null ? [] : [{ label: 'Meetings this week', value: week }]),
      ], source: [has(state, 'crm') && appFor(state, 'crm'), has(state, 'email') && appFor(state, 'email')].filter(Boolean).join(' and ') },
        // No CRM yet: one quiet nudge (the spotted CRM first), so the full picture is one click away.
        ...(!has(state, 'crm') && ob.crm !== 'none' ? [{ type: 'rows', items: [{ ...appRow(ob.scan === 'done' ? 'HubSpot' : 'Salesforce', 'crm'),
          title: 'Connect your CRM for the full picture', meta: ob.scan === 'done' ? 'HubSpot, spotted in your email' : 'Deal stages, owners and amounts' }] }] : [])],
      ...(ob.step === 'found' ? { footer: { actions: [{ kind: 'primary', label: 'Continue', name: 'found-ok' }] } } : {}) })
  }
  // Only when the import step was actually asked (it is skipped when found already offered Import).
  if ((ob.step === 'import' || ob.imported) && ob.crm && ['none', 'later'].includes(ob.crm)) {
    items.push({ type: 'text', id: 'import-lead', text: ob.scan === 'done' ? "No problem. I'll work from your inbox for now. Got your deals in a spreadsheet? Drop it here and I'll fill in the rest." : 'Or bring in a list and I start from that.' })
    items.push({ type: 'card', id: 'import', icon: 'upload', title: 'Import a list',
      // The import itself sits in this card (client, seventh session): no "Import a file" button that opens a second card.
      blocks: ob.imported === 'later' ? [] : [importBlock(state, ob)],
      // Done: the block above already says what came in, with Undo, so no second line repeats it.
      ...(ob.imported ? (ob.imported === 'done' ? {} : fold('Skipped for now', 'import', 'imported', 'warning'))
        : {}) })
  }
  if (reached('teammate')) items.push({ type: 'text', id: 'teammate-lead', text: 'Last step. Give your first teammate a job. It works in the background and asks before anything goes out.' })
  if (reached('teammate')) items.push({ type: 'card', id: 'teammate', icon: 'agent', title: 'Create your first teammate',
    status: null,
    blocks: ob.teammate && ob.teammate !== 'later' ? [teammateBlock(state, ob)] : ob.teammate ? [] : [(() => {
      // The role from About you picks the first job, as UAT's Welcome recommends teammates from its answers.
      const rec = ROLE_JOB[state.role]
      const options = rec ? [...JOBS.filter(j => j.value === rec).map(j => ({ ...j, sub: `Recommended for ${/^[aeiou]/i.test(roleLabel(state.role)) ? 'an' : 'a'} ${roleLabel(state.role).toLowerCase()}. ${j.sub}` })), ...JOBS.filter(j => j.value !== rec)] : JOBS
      return { type: 'choice', options, value: rec, label: 'First job', submit: { label: 'Create teammate' }, action: { name: 'teammate-create' } }
    })()],
    ...(ob.teammate === 'later' ? fold('Skipped for now', 'teammate', 'teammate', 'warning')
      : ob.teammate ? { resolved: { text: `${JOBS.find(j => j.value === ob.teammate)?.label} teammate created`, tone: 'success' } }
      : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'teammate-later' }] } }) })
  if (reached('done')) {
    // One set of suggestions only (client): the follow-up chips above the composer carry them (followUps below), never buttons here.
    // Raya on your phone (client, seventh session; plan H): the last card, nothing to press unless they want it.
    items.push({ type: 'text', id: 'phone-lead', text: CHANNEL_NAME[viaOf(state)] && channelOf(state, viaOf(state)).linked ? `One more thing. You're on **${CHANNEL_NAME[viaOf(state)]}** already. Scan to add the other one too.` : 'One more thing. I also work in **Slack** and **Telegram**. Scan to take me with you.' })
    items.push({ type: 'card', id: 'phone', icon: 'chat', title: 'Raya on your phone', blocks: [{ type: 'phone', hint: 'Scan with your phone camera to chat with me there.' }] })
    // All set (client, seventh session): setup ends and the thread turns into a plain chat with Raya. A divider, Raya's character,
    // a congrats line and the next asks, like a new chat starting under the setup above.
    items.push({ type: 'allset', id: 'done-lead', name: (state.user?.Name || '').split(' ')[0] })
  }
  // The import card sits under the card that offered it (plan C). It stays after a run, showing the result with Undo.
  if ((ob.importOpen || ob.importIds?.length) && ob.importFrom && !['import', 'found'].includes(ob.importFrom)) {
    const at = items.findIndex(i => i.type === 'card' && i.id === ob.importFrom)
    const card = { type: 'card', id: 'import-run', icon: 'deal', title: 'Import deals', sub: 'Nothing is saved until you press Import.', blocks: [importBlock(state, ob)] }
    items.splice(at >= 0 ? at + 1 : items.length, 0, card)
  }
  return items
}

const importBlock = (state, ob) => ({ type: 'import', object: 'deals', apps: [has(state, 'crm') && appFor(state, 'crm')].filter(Boolean),
  existing: (state.opps || []).filter(o => !o.imported).map(o => String(o.Name || '').toLowerCase()),
  ...(ob.importIds?.length ? { result: { created: ob.importIds.length, merged: 0, skipped: 0 } } : {}), fields: IMPORT_FIELDS, action: { name: 'import' } })
const IMPORT_FIELDS = [
  { value: 'account', label: 'Company', match: 'company|account' }, { value: 'name', label: 'Deal name', match: 'deal|name' },
  { value: 'amount', label: 'Amount', match: 'value|amount' }, { value: 'stage', label: 'Stage', match: 'stage' }, { value: 'owner', label: 'Owner', match: 'owner' },
]
// The teammate the user just made, drawn as a created teammate block (plan C).
function teammateBlock(state, ob) {
  const job = JOBS.find(j => j.value === ob.teammate)
  const tools = (job?.needs || []).map(n => appFor(state, n === 'calendar' ? 'email' : n)).filter(Boolean)
  return { type: 'teammate', state: 'created', name: job?.label, job: job?.sub, trigger: job?.schedule, tools, asks: ['sending anything', 'changing a deal'], action: { name: 'teammate' } }
}

// A note is the user's line and Raya's answer, or Raya alone (a nudge such as an admin approval).
const noteWhen = n => { const t = Number(String(n.id).slice(1)); return t > 0 ? new Date(t).toISOString() : undefined }
const noteItems = n => [...(n.q ? [{ type: 'user', id: n.id + 'q', text: n.q }] : []), { type: 'text', id: n.id + 'a', text: n.a, bar: true, when: noteWhen(n) }]

export function OnboardingThread({ chat }) {
  const { state, ob, onAction } = useOnboarding()
  const { dispatch } = useStore()
  // A connection made in the ConnectSheet moves the thread on by itself; "needs your admin" moves on too, marked as waiting.
  useAutoAdvance(state, ob, dispatch)
  // The first look starts on its own once Raya's opening line has played (reduced motion: at once). Once only.
  const started = useRef(false)
  useEffect(() => {
    if (started.current || ob.scan || ob.step !== 'scan') return
    if (viaOf(state) !== 'google' && !has(state, 'email')) return // Slack or Telegram: waits for an inbox to be connected
    started.current = true
    const t = window.setTimeout(() => onAction('scan-go'), ob.played ? 300 : 1600)
    return () => { window.clearTimeout(t); started.current = false }
  }, [ob.scan, ob.step, has(state, 'email')]) // eslint-disable-line react-hooks/exhaustive-deps

  const { connectReq } = useStore()
  const items = buildItems(state, ob, connectReq)
  // Free-text exchanges sit after the card of the step they were about.
  const notes = ob.notes || []
  // Client (fifth session): every Raya turn ends with Copy, Good, Bad and its time, like any chat answer. A step's turn ends
  // after its card (and the trust line under the CRM card), before the next lead line or the user's own words.
  const merged = []
  let open = null
  // Seventh session (client: "is this even copyable?"): Copy, Good and Bad only follow a reply with something in it to keep or
  // rate, the first look's findings or a stats card. Setup cards (connect, about, import, teammate, phone) are actions: no bar.
  // Round 12 (client: "do we need this copy icon?"): not in setup at all. Answers to typed questions keep theirs (noteItems).
  const worthBar = () => false
  const close = () => { if (open && worthBar(open)) merged.push({ type: 'replyBar', id: open.id + '-bar', text: open.title, when: chat?.createdAt }); open = null }
  for (const item of items) {
    if ((item.type === 'text' || item.type === 'user') && !String(item.id).startsWith('scan-')) close()
    if (item.type === 'anchor') { close(); notes.filter(n => n.step === item.anchor).forEach(n => merged.push(...noteItems(n))); continue }
    merged.push(item)
    if (item.type === 'user' && item.anchor) notes.filter(n => n.step === item.anchor).forEach(n => merged.push(...noteItems(n)))
    if (item.type === 'card') {
      open = item
      const mine = notes.filter(n => n.step === item.id)
      if (mine.length) { close(); mine.forEach(n => merged.push(...noteItems(n))) }
    }
  }
  close()
  notes.filter(n => !items.some(i => i.type === 'card' && i.id === n.step || i.anchor === n.step)).forEach(n => merged.push(...noteItems(n)))

  return <>
    <PacedReply items={merged} onAction={onAction} follow={followUps(state, ob)} fresh={!ob.played} onPlayed={() => !ob.played && dispatch({ type: 'set', key: 'onboardingThread', value: { ...ob, played: true } })} />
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
      if (ORDER[at] === 'email' && has(state, 'email')) { patch = { ...patch, email: appFor(state, 'email'), emailAuto: true }; at += 1 }
      if (ORDER[at] === 'found' && hasData(state, { ...ob, ...patch })) at += 1
      if (ORDER[at] === 'import' && crm && crm !== 'none' && crm !== 'later') at += 1
      set({ ...patch, step: ORDER[at] })
    }
    if (ob.step === 'crm' && has(state, 'crm')) after('crm', { crm: appFor(state, 'crm') })
    else if (ob.step === 'crm' && CRMS.some(name => pending(state, name))) after('crm', { crm: 'admin', adminApp: CRMS.find(name => pending(state, name)) })
    // The admin approved later (plan B): the CRM step becomes connected and Raya says so in the thread, once.
    if (ob.crm === 'admin' && ob.adminApp && state.conn?.[ob.adminApp]?.status === 'connected') {
      set({ crm: ob.adminApp, adminApprovedAt: new Date().toISOString(),
        notes: [...(ob.notes || []), { id: 'n' + Date.now(), step: ob.step, a: `Your admin approved ${ob.adminApp}. I'm reading your deals now, and I'll use them from here on.` }] })
    }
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
  // Round 14 intro: only the very first time a new user lands here, and never under reduced motion (the thread then opens at once).
  const [intro, setIntro] = useState(() => !ob.played && !ob.scan && ob.step === 'scan'
    && !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const spot = useRef(null)
  return <div className="chat grok" data-conversation-layout="" data-onboarding-chat="" data-intro={intro ? '' : undefined}>
    {intro && <OnboardingIntro name={(state.user?.Name || '').split(' ')[0]} target={spot} onDone={() => setIntro(false)} />}
    <div className="thread" data-conversation-thread="" role="log" aria-label="Getting started" aria-live="polite">
      <div className="thread-col">
        {/* The first line starts beside Raya's character, as in every reply (inline answer layout). */}
        <div data-thread-answer="" data-answer-layout="inline">
          <div data-answer-head=""><span data-answer-avatar="" ref={spot}><WorkspaceCharacter size={30} animated /></span></div>
          <div data-answer-body="">{!intro && <OnboardingThread chat={chat} />}</div>
        </div>
      </div>
    </div>
    <div data-conversation-footer="">
      <Composer onSend={onSend} placeholder={closed ? 'Ask Raya' : 'Reply to Raya, or ask a question'} disabled={chat.pending}
        onStop={() => dispatch({ type: 'chatStop', id: chat.id })} />
    </div>
  </div>
}

/* Intro (round 14, client: "like a carousel… so beautiful"). Three short beats on an empty page: Raya's character arrives in the
   centre, "Hi Ben 👋 I'm Raya" streams in word by word, then the character glides into its avatar spot in the margin and the
   thread begins beside it. About 1.8s in all. The greeting is decoration (the thread's first line says it again), so it is hidden
   from screen readers. */
function OnboardingIntro({ name, target, onDone }) {
  const char = useRef(null)
  const words = `Hi${name ? ' ' + name : ''} 👋 I'm Raya`.split(' ')
  const [shown, setShown] = useState(0)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    const timers = words.map((_, i) => window.setTimeout(() => setShown(i + 1), 360 + i * 110))
    timers.push(window.setTimeout(() => {
      setLeaving(true)
      const from = char.current?.getBoundingClientRect(), to = target.current?.getBoundingClientRect()
      if (!from || !to || !char.current.animate) return onDone()
      const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2)
      const glide = char.current.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${to.width / from.width})` }],
        { duration: 600, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'forwards' })
      glide.onfinish = onDone
    }, 360 + words.length * 110 + 520))
    return () => timers.forEach(t => window.clearTimeout(t))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div data-onboarding-intro="" data-leaving={leaving ? '' : undefined} aria-hidden="true">
    <span data-intro-character="" ref={char}><span><WorkspaceCharacter size={72} hero /></span></span>
    <p data-intro-greeting="">{words.map((w, i) => <span key={i} data-on={i < shown ? '' : undefined}>{w}</span>)}</p>
  </div>
}

/* Paced reply (client rounds 4 and 6): Raya's lines arrive one at a time. Typing dots, then each line streams word by word
   (~25 ms a word); cards fade in after the line that introduces them. A fresh thread plays from the top; on return everything
   already said shows at once and only new lines are paced. Reduced motion shows them at once. User lines show at once. */
/* Follow-ups (client, fifth session): after the first look, three next prompts sit at the end of the thread, just above the
   composer. They ask Raya in this thread. */
// The one set of suggestions at the end of setup: the first look's findings when it ran, else asks that fit what is connected.
function followUps(state, ob) {
  // While a step card waits, the card is the next action; chips come once setup is done (one set at a time).
  if (ORDER.indexOf(ob.step) < ORDER.indexOf('done')) return null
  // No CRM yet: the last chip keeps the nudge (client: keep hooking them to connect it for better data).
  // All set (client, seventh session): 4 or 5 asks that fit what Raya can read now, the CRM nudge last when there is none.
  const crm = has(state, 'crm'), email = has(state, 'email'), deals = ob.importIds?.length || ob.dealId || ob.sample
  const nudge = !crm && { icon: 'connector', label: 'Connect HubSpot', action: 'connect', context: { need: 'crm', app: 'HubSpot' } }
  if (ob.scan === 'done') return [...FOLLOW_UPS, { icon: 'pipeline', label: 'Pipeline this quarter', text: 'How is my pipeline looking this quarter?' }].slice(0, nudge ? 3 : 4).concat(nudge || [])
  return [
    crm && { icon: 'signal', label: 'Deals that need me this week', text: 'Which deals need attention this week?' },
    crm && { icon: 'flag', label: 'Deals with no next step', text: 'Which deals have no next step?' },
    email && { icon: 'calendar', label: 'Prep my next meeting', text: 'Prep me for my next meeting' },
    email && { icon: 'mail', label: 'Who have I not replied to?', text: 'Which customer emails have I not replied to?' },
    !crm && deals && { icon: 'metrics', label: 'Summarise my deals', text: 'Summarise the deals I have so far' },
    { icon: 'spark', label: 'What you can do for my team', text: 'What can you do for my sales team?' },
    !crm && !deals && { icon: 'upload', label: 'Import a list', text: 'Import my deals' },
  ].filter(Boolean).slice(0, nudge ? 3 : 4).concat(nudge || [])
}
const FOLLOW_UPS = [
  { icon: 'calendar', label: 'Prep Helix Health', text: 'Brief me for my Helix Health meeting tomorrow' },
  { icon: 'signal', label: 'Show quiet deals', text: 'Show me the 3 deals that have gone quiet' },
  { icon: 'mail', label: 'Draft follow-ups', text: 'Draft follow-ups for my quiet deals' },
]
function PacedReply({ items, onAction, follow, fresh, onPlayed }) {
  const total = items.length
  const [shown, setShown] = useState(() => fresh ? 0 : total)
  const [words, setWords] = useState(Infinity)
  const [typing, setTyping] = useState(false)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const played = useRef(false)
  const end = useRef(null)
  const current = items[shown - 1]
  const count = current?.type === 'text' ? current.text.split(/\s+/).length : 0
  // A card that changes in place (Two ways → Sample) scrolls too: the effect follows the items' shape, not only their count.
  const shape = items.map(i => `${i.id}:${i.title || ''}:${i.resolved ? 1 : 0}`).join('|')
  // Keep the newest line in view as it arrives, and open a resumed thread at its end, like any chat.
  useEffect(() => { if (shown > 0) end.current?.scrollIntoView({ block: 'end', behavior: reduce || !played.current && !fresh ? 'auto' : 'smooth' }) }, [shown, total, words > count, shape])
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
  // Round 14 (client): Raya speaking again reads as a new turn. A line after a user line or after a finished step's card starts
  // its own group, with Raya's character in the margin and a little room above it.
  const groups = []
  let prev = null
  for (const item of visible) {
    const last = groups[groups.length - 1]
    if (item.type === 'user' || item.type === 'allset') groups.push(item)
    else if (Array.isArray(last) && !(item.type === 'text' && prev?.type === 'card')) last.push(item)
    else groups.push(Object.assign([item], { turn: groups.length > 0 }))
    prev = item
  }
  const allset = visible.some(i => i.type === 'allset')
  const chips = list => list.map(f => <button key={f.label} type="button" data-thread-suggestion="" onClick={() => f.action ? onAction(f.action, f.context) : onAction('ask', { text: f.text })}>
    <RayaIcon name={f.icon} size="sm" variant="bulk" /><span data-suggestion-label="">{f.label}</span>
    <span data-suggestion-go="" aria-hidden="true"><RayaIcon name="arrowR" size="xs" /></span>
  </button>)
  return <section data-onboarding-thread="" aria-label="Get started with Raya" aria-busy={typing || shown < total}>
    {groups.map((g, i) => Array.isArray(g)
      ? g.turn ? <div key={g[0].id || i} data-onboarding-turn="">
        <span data-answer-avatar="" data-turn-avatar=""><WorkspaceCharacter size={30} animated /></span>
        <AgentReply items={g} onAction={onAction} />
      </div> : <AgentReply key={g[0].id || i} items={g} onAction={onAction} />
      : g.type === 'allset' ? <section key={g.id} data-onboarding-allset="" aria-label="Setup complete">
        {/* A plain agent reply (client, seventh session): Raya on the left, one line, the next asks under it. */}
        <span data-answer-avatar="" data-allset-avatar=""><WorkspaceCharacter size={30} animated /></span>
        <div data-allset-body="">
          <p>You're all set{g.name ? `, ${g.name}` : ''} 🎉 Here's what I can do for you next.</p>
        </div>
      </section>
      : <div key={g.id} data-onboarding-user=""><UserLine m={{ text: g.text }} /></div>)}
    {typing && <span data-onboarding-typing="" role="status" aria-label="Raya is typing"><i /><i /><i /></span>}
    {/* After the all-set reply too (client, seventh session): one row, sticky above the composer when the thread scrolls. */}
    {follow && !typing && shown >= total && <div data-thread-suggestions="" data-allset-follow={allset ? '' : undefined} data-follow-ups="" role="group" aria-label="Ask next">{chips(follow)}</div>}
    <div ref={end} />
  </section>
}

/* Skipped steps come back (plan B): the first chat answer after setup closed without a CRM says so once, with Connect. It sits
   in that one thread only (ob.mentionChat), never in the Getting started thread. */
export function SetupMention({ chat }) {
  const { state, dispatch, openConnect } = useStore()
  const ob = state.onboardingThread
  const skipped = state.stage === 'new' && ob?.closedAt && ['later', 'none', 'admin'].includes(ob.crm) && !has(state, 'crm')
  const mine = skipped && chat.kind !== 'onboarding' && (!ob.mentionChat || ob.mentionChat === chat.id)
  useEffect(() => { if (mine && !ob.mentionChat) dispatch({ type: 'set', key: 'onboardingThread', value: { ...ob, mentionChat: chat.id } }) }, [mine])
  if (!mine) return null
  return <p data-setup-mention="">
    <span>I don't have your CRM yet, so this answer only uses what I can see. Connect it and I'll use your real deals.</span>
    <button type="button" onClick={() => openConnect({ need: 'crm', origin: 'mention' })}>Connect your CRM</button>
  </p>
}
