/* Onboarding thread (9 Dec 2026, docs/review-call-2026-12-09.md): a new workspace starts as a conversation, not a wizard or a form.
   Raya greets, says the 4 promises once, then asks one thing at a time with agent cards: CRM, email and calendar, what it found
   (real numbers from the user's own data), a list import when there is no CRM, and the first teammate. Every step has Later; a
   decided step folds to one line; the thread resumes where it stopped (state.onboardingThread). Connecting uses the real
   ConnectSheet, so cancel, failure and "needs your admin" all come back here as states. */
import { useEffect, useState } from 'react'
import { useStore } from '../../store'
import { AgentReply } from '../agent-blocks/agent-blocks'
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

function pending(state, name) { return state.conn?.[name]?.status === 'admin' }

export function OnboardingThread() {
  const { state, dispatch, openConnect, go, notify, newId } = useStore()
  const ob = state.onboardingThread || { step: 'crm' }
  const set = patch => dispatch({ type: 'set', key: 'onboardingThread', value: { ...ob, ...patch } })
  const next = (from, patch = {}) => {
    let at = ORDER.indexOf(from) + 1
    // Import only matters when no CRM came in; skip it otherwise.
    if (ORDER[at] === 'import' && (patch.crm || ob.crm) && (patch.crm || ob.crm) !== 'none' && (patch.crm || ob.crm) !== 'later') at += 1
    set({ ...patch, step: ORDER[at] })
  }

  // A connection made in the ConnectSheet moves the thread on by itself; "needs your admin" moves on too, marked as waiting.
  useEffect(() => {
    if (ob.step === 'crm' && has(state, 'crm')) next('crm', { crm: appFor(state, 'crm') })
    else if (ob.step === 'crm' && CRMS.some(name => pending(state, name))) next('crm', { crm: 'admin' })
    if (ob.step === 'email' && has(state, 'email')) next('email', { email: appFor(state, 'email') })
    else if (ob.step === 'email' && MAILS.some(name => pending(state, name))) next('email', { email: 'admin' })
  }, [ob.step, state.conn])

  const at = ORDER.indexOf(ob.step)
  const reached = id => ORDER.indexOf(id) <= at
  const name = (state.user?.Name || '').split(' ')[0]
  const open = state.opps || []
  const deals = open.filter(o => !o.IsClosed)
  const companies = new Set(open.map(o => o.AccountId).filter(Boolean)).size
  const week = meetingRows(state).filter(m => Date.parse(m.at) - Date.now() < 7 * 864e5 && Date.parse(m.at) > Date.now()).length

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
    if (action === 'finish') return set({ closedAt: new Date().toISOString() })
    if (action === 'undo') {
      // Undo is real: a connection made here is disconnected, a teammate made here is removed. Later steps reopen in order.
      if (context.key === 'crm' && has(state, 'crm') && ob.crm && !['later', 'none', 'admin'].includes(ob.crm)) dispatch({ type: 'disconnect', name: ob.crm })
      if (context.key === 'email' && has(state, 'email') && ob.email && !['later', 'admin'].includes(ob.email)) dispatch({ type: 'disconnect', name: ob.email })
      if (context.key === 'teammate' && ob.teammateId) dispatch({ type: 'agentDelete', id: ob.teammateId })
      const keep = ORDER.slice(0, ORDER.indexOf(context.step))
      const cleared = Object.fromEntries(['crm', 'email', 'imported', 'teammate', 'teammateId'].filter(k => !keep.includes(k === 'imported' ? 'import' : k === 'teammateId' ? 'teammate' : k)).map(k => [k, undefined]))
      return set({ ...cleared, step: context.step })
    }
  }

  const fold = (text, step, key, tone = 'success') => ({ resolved: { text, tone, undo: { name: 'undo', context: { step, key } } } })
  const label = v => v === 'later' ? 'Skipped for now' : v === 'none' ? 'Starting without a CRM' : v === 'admin' ? 'Waiting for your admin' : `${v} connected`

  const items = [
    { type: 'text', text: `Hi${name ? ' ' + name : ''}. I am Raya. I keep your CRM up to date from your email, calls and meetings, so you do not have to.` },
    // The 4 promises as one quiet line (client round 4: minimal), not 4 big rows.
    { type: 'text', tone: 'muted', text: 'Read only until you approve. Every change waits for you, can be undone, and is logged.' },
    { type: 'text', text: 'First, where do your deals live?' },
    { type: 'card', id: 'crm', icon: 'connector', title: 'Where do your deals live?', sub: 'Connect your CRM and I will read your companies, people and deals.',
      status: ob.crm ? null : { label: 'Step 1 of 4', tone: 'neutral' },
      blocks: ob.crm ? [] : [{ type: 'rows', items: CRMS.map(app => ({ title: app, action: { label: state.conn?.[app]?.status === 'admin' ? 'Requested' : 'Connect', name: 'connect', context: { need: 'crm', app } } })) }],
      ...(ob.crm ? fold(label(ob.crm), 'crm', 'crm', ob.crm === 'later' || ob.crm === 'admin' ? 'warning' : 'success')
        : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'crm-later' }, { kind: 'neutral', label: 'No CRM, start fresh', name: 'crm-none' }] } }) },
  ]
  if (reached('email')) items.push({ type: 'text', text: ob.crm && !['later', 'none', 'admin'].includes(ob.crm) ? `${ob.crm} is in. Next, your email and calendar, so I can see the conversations behind each deal.` : 'No problem. Next, your email and calendar, so I can see the conversations behind each deal.' })
  if (reached('email')) items.push({ type: 'card', id: 'email', icon: 'mail', title: 'Connect your email and calendar',
    sub: 'So I can log activity, prep your meetings and send drafts from your own address.',
    status: ob.email ? null : { label: 'Step 2 of 4', tone: 'neutral' },
    blocks: ob.email ? [] : [{ type: 'rows', items: MAILS.map(app => ({ title: app, action: { label: state.conn?.[app]?.status === 'admin' ? 'Requested' : 'Connect', name: 'connect', context: { need: 'email', app } } })) }],
    ...(ob.email ? fold(label(ob.email), 'email', 'email', ob.email === 'later' || ob.email === 'admin' ? 'warning' : 'success')
      : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'email-later' }] } }) })
  if (reached('found')) {
    const nothing = !has(state, 'crm') && !has(state, 'email')
    // The wow moment: Raya visibly reads the user's own tools, then shows what it found.
    if (!nothing) items.push({ type: 'steps', items: [
      has(state, 'crm') && { text: `Reading ${appFor(state, 'crm')}: companies, people, open deals`, state: 'done' },
      has(state, 'email') && { text: `Reading ${appFor(state, 'email')}: this week's meetings and threads`, state: 'done' },
      { text: 'Matching activity to deals', state: 'done' },
    ].filter(Boolean) })
    items.push({ type: 'card', id: 'found', icon: 'spark', title: nothing ? 'Nothing to read yet' : 'Here is what I found',
      sub: nothing ? 'Connect a tool any time from the + in the chat, or import a list next.' : 'From your own data, read only.',
      status: ob.step === 'found' ? { label: 'Step 3 of 4', tone: 'neutral' } : null,
      blocks: nothing ? [] : [{ type: 'stats', items: [
        { label: 'Open deals', value: deals.length }, { label: 'Companies', value: companies },
        { label: 'Meetings this week', value: week },
      ], source: [has(state, 'crm') && appFor(state, 'crm'), has(state, 'email') && appFor(state, 'email')].filter(Boolean).join(' and ') }],
      ...(ob.step === 'found' ? { footer: { actions: [{ kind: 'primary', label: 'Continue', name: 'found-ok' }] } } : { resolved: { text: 'Seen', tone: 'neutral' } }) })
  }
  if (reached('import') && ob.crm && ['none', 'later'].includes(ob.crm)) items.push({ type: 'card', id: 'import', icon: 'up', title: 'Bring in a list instead',
    sub: 'A CSV or spreadsheet of companies, people or deals. I map the columns and show duplicates before anything is saved.',
    ...(ob.imported ? fold('Skipped for now', 'import', 'imported', 'warning')
      : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'import-later' }, { kind: 'primary', label: 'Import a file', name: 'import' }] } }) })
  if (reached('teammate')) items.push({ type: 'text', text: 'Last thing. A teammate is an agent that does one job for you in the background. Pick its first job.' })
  if (reached('teammate')) items.push({ type: 'card', id: 'teammate', icon: 'agent', title: 'Create your first teammate',
    sub: 'Pick one job. It works in the background and asks you before anything goes out.',
    status: ob.teammate ? null : { label: 'Step 4 of 4', tone: 'neutral' },
    blocks: ob.teammate ? [] : [{ type: 'choice', options: JOBS, label: 'First job', submit: { label: 'Create teammate' }, action: { name: 'teammate-create' } }],
    ...(ob.teammate ? fold(ob.teammate === 'later' ? 'Skipped for now' : `${JOBS.find(j => j.value === ob.teammate)?.label} teammate created`, 'teammate', 'teammate', ob.teammate === 'later' ? 'warning' : 'success')
      : { footer: { actions: [{ kind: 'skip', label: 'Later', name: 'teammate-later' }] } }) })
  if (reached('done')) items.push({ type: 'card', id: 'done', icon: 'checkCircle', title: 'You are set up',
    sub: 'Ask me anything below, or pick a suggestion. Setup stays in the sidebar until every step is done.',
    footer: { actions: [{ kind: 'primary', label: 'Start using Raya', name: 'finish' }] } })

  return <PacedReply items={items} onAction={onAction} fresh={!state.onboardingThread} />
}

/* Paced reply (client round 4): Raya's lines and cards arrive one at a time, with typing dots before each, like a real turn.
   A fresh workspace plays from the top; on return everything already said shows at once and only new lines are paced. Reduced
   motion shows them at once. */
function PacedReply({ items, onAction, fresh }) {
  const total = items.length
  const [shown, setShown] = useState(() => fresh ? 1 : total)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (shown > total) { setShown(total); return }
    if (shown >= total) return
    if (reduce) { setShown(total); return }
    const t = window.setTimeout(() => setShown(n => n + 1), items[shown]?.type === 'card' ? 700 : 900)
    return () => window.clearTimeout(t)
  }, [shown, total])
  const typing = shown < total
  return <section data-onboarding-thread="" aria-label="Get started with Raya" aria-busy={typing}>
    <AgentReply items={items.slice(0, Math.min(shown, total))} onAction={onAction} />
    {typing && <span data-onboarding-typing="" role="status" aria-label="Raya is typing"><i /><i /><i /></span>}
  </section>
}
