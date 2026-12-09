/* Showcase thread (fifth session, 9 Dec 2026, client: "one pinned thread that shows every card and answer variant, so we can demo
   them one by one"). Seeded once per user (new and repeat) in the thread shell, pinned in the sidebar, kind 'showcase'.
   Each turn is a user ask and Raya's answer, drawn by the real renderers: AgentReply (every block in docs/agent-card-spec.md §2),
   the work log (activity timeline), FileCard (View opens the canvas) and the artifact card (opens beside the chat).
   Buttons are live but safe: a decision folds the card to its resolved line with Undo, rich blocks move to their next state, and
   nothing touches the user's real records. Doc: docs/showcase-thread.md. */
import { useStore } from '@/store'
import { makePage } from '@/artifacts'
import { seedOpps } from '@/data'
import { AgentReply } from '@/features/agent-blocks/agent-blocks'
import { AGENT_BLOCK_EXAMPLES } from '@/features/agent-blocks/examples'
import { WorkLogBlock, WorkLogTool } from '@/features/conversations/work-log'
import { FileCard } from '@/components/ReplyBar'
import { Icon } from '@/components/icons'

const ex = id => (AGENT_BLOCK_EXAMPLES.find(e => e.id === id)?.items || []).map(x => structuredClone(x))
// A question asked on its own (choice outside a card) is shown inside a card here, so its answer can fold like any decision.
const carded = items => items.map(it => it.type === 'choice' && it.question
  ? { type: 'card', tone: 'neutral', icon: 'chat', title: it.question, blocks: [{ ...it, question: undefined }] } : it)

const EXPORT_ROWS = [
  { Deal: 'Helix renewal', Company: 'Helix Data', Stage: 'Negotiation', Amount: '$61,000', Close: '19 Dec 2026', Owner: 'Ben' },
  { Deal: 'Northstar expansion', Company: 'Northstar Bio', Stage: 'Proposal', Amount: '$48,000', Close: '8 Jan 2027', Owner: 'Ben' },
  { Deal: 'Brightline renewal', Company: 'Brightline Health', Stage: 'Proposal', Amount: '$39,000', Close: '15 Jan 2027', Owner: 'Lina' },
  { Deal: 'Limon pilot', Company: 'Limon Industries', Stage: 'Discovery', Amount: '$22,000', Close: '30 Jan 2027', Owner: 'Ben' },
  { Deal: 'Acme new team', Company: 'Acme', Stage: 'Qualification', Amount: '$15,000', Close: '6 Feb 2027', Owner: 'Sam' },
]

/* The turns, in demo order. `id` is stable (docs/showcase-thread.md uses it). show: 'blocks' | 'log' | 'file' | 'artifact'. */
export const SHOWCASE_TURNS = [
  // Client (9 Dec 2026): not a wall of text. A table of contents: each tile jumps to its turn.
  { id: 'intro', ask: 'What can you show me here?', show: 'blocks', items: [
    { type: 'text', text: 'Here is what I can do. The first one is below; pick any part, or follow my suggestions as you go.' },
    { type: 'highlights', items: [
      { icon: 'check', title: 'Approvals', text: 'Record changes, email drafts, Approve all', action: { name: 'jump', context: { turn: 'timeline' } } },
      { icon: 'chat', title: 'Questions', text: 'Pick one, pick many, variants', action: { name: 'jump', context: { turn: 'question' } } },
      { icon: 'metrics', title: 'Charts and numbers', text: 'Trend, bars, funnel, table, forecast', action: { name: 'jump', context: { turn: 'analytics' } } },
      { icon: 'connector', title: 'Setup cards', text: 'Connect, import, teammate, rules', action: { name: 'jump', context: { turn: 'connect' } } },
      { icon: 'warn', title: 'When things fail', text: 'Errors, retries, destructive actions', action: { name: 'jump', context: { turn: 'failed' } } },
      { icon: 'artifact', title: 'Files and pages', text: 'A sheet to view, a dashboard beside the chat', action: { name: 'jump', context: { turn: 'file' } } },
    ], note: 'Buttons work, but nothing here changes your real deals. Decisions fold with Undo.' },
  ] },
  // The first 2 asks pick the thread's face (thread-character.ts); they hold no teammate keywords, so Raya answers throughout.
  { id: 'timeline', ask: "Update Northstar from Maya's email", show: 'log', log: { state: 'done', label: 'Worked for 9s · 4 steps', steps: [
    { label: 'Read the email from Maya Reeves', state: 'done', meta: 'Gmail' },
    { label: 'Searched records for "Northstar Bio"', state: 'done', meta: '1 match' },
    { label: 'Found 2 changes for Northstar Bio, Pilot', state: 'done' },
    { label: 'Prepared the update for your approval', state: 'done' },
  ] }, items: ex('record-change') },
  { id: 'drafts', agent: 'neel', ask: 'Follow up with my quiet deals', show: 'log', log: { state: 'you', label: 'Drafted 3 emails · waiting on you', steps: [
    { label: 'Searched deals with no reply in 10+ days', state: 'done', meta: '3 found' },
    { label: 'Read the last thread for each', state: 'done' },
    { label: 'Drafted 3 follow-ups', state: 'done' },
    { label: 'Approve to send', state: 'you' },
  ] }, items: ex('email-approval') },
  { id: 'variants', ask: 'Write three versions of the opener', show: 'blocks', items: ex('variants') },
  { id: 'held', ask: 'Send to everyone you found', show: 'blocks', items: ex('held') },
  { id: 'question', ask: 'Find me prospects in New York', show: 'blocks', items: carded([...ex('question'), ...ex('multi')]) },
  { id: 'running', agent: 'sachin', ask: 'Run the outbound plan', show: 'log', log: { state: 'run', label: 'Writing 12 emails', steps: [
    { label: 'Found 40 companies', state: 'done' }, { label: 'Checked fit for 40', state: 'done' },
    { label: 'Writing 12 emails', state: 'run', items: [<WorkLogTool key="t" name="Draft email" detail="Quill Labs, Maya Chen" state="run" />] },
    { label: 'Wait for your approval', state: 'wait' },
  ] }, // The timeline above already lists the steps, so the plan card keeps only its settings (no duplicate steps list).
  items: ex('plan').map(c => ({ ...c, blocks: c.blocks.filter(b => b.type !== 'steps') })) },
  { id: 'progress', agent: 'kabir', ask: 'How far along is the RFP?', show: 'blocks', items: ex('rfp') },
  { id: 'forecast', agent: 'arjun', ask: 'What will we close this quarter?', show: 'blocks', items: ex('forecast') },
  { id: 'evidence', ask: 'Why do you think Helix is at risk?', show: 'blocks', items: ex('evidence') },
  { id: 'merge', ask: 'Are there duplicates in my companies?', show: 'blocks', items: ex('merge') },
  { id: 'rule', ask: 'Tell me every Monday which deals went quiet', show: 'blocks', items: ex('rule') },
  { id: 'failed', agent: 'arjun', ask: 'Run the weekly forecast', show: 'log', log: { state: 'failed', label: 'Stopped at step 2 of 3', steps: [
    { label: 'Pulled 214 deals', state: 'done' }, { label: 'Tested commits against email', state: 'failed', meta: 'HubSpot token expired' },
    { label: 'Write next steps', state: 'skipped' },
  ] }, items: ex('failed') },
  { id: 'decided', ask: 'What did I decide earlier?', show: 'blocks', items: ex('resolved') },
  { id: 'destructive', ask: 'Delete my stale leads', show: 'blocks', items: ex('delete') },
  { id: 'connect', ask: 'Connect HubSpot', show: 'blocks', items: [...ex('connect'), ...ex('connect-states')] },
  { id: 'import', ask: 'Import a list of deals', show: 'blocks', items: ex('import') },
  { id: 'upload', ask: 'Here are the RFP files', show: 'blocks', items: ex('upload') },
  { id: 'teammate', ask: 'Make me a teammate for meeting prep', show: 'blocks', items: ex('teammate') },
  { id: 'analytics', agent: 'arjun', ask: 'How is my pipeline trending?', show: 'blocks', items: [...ex('analytics'), ...ex('charts')] },
  { id: 'file', agent: 'arjun', ask: 'Export my open deals', show: 'file', text: 'Here are your 5 largest open deals. View opens them beside this thread.' },
  { id: 'artifact', agent: 'arjun', ask: 'Make me a pipeline dashboard', show: 'artifact', text: 'I made a pipeline dashboard. Only you can open it until you share it.' },
]

// Every card gets an id, and every action carries which card (and block) it came from, so one handler can fold any of them.
function tagged(items, turn) {
  let n = 0
  const tagAction = (a, card, bi, opts) => a && ({ ...a, context: { ...(a.context || {}), sc: { card, bi, label: a.label, kind: a.kind, ...(opts ? { opts } : {}) } } })
  const labels = b => b.options && Object.fromEntries(b.options.map(o => [o.value, o.label]))
  const tagCard = card => {
    const id = card.id ? `${turn}-${card.id}` : `${turn}-c${n++}`
    return { ...card, id,
      blocks: (card.blocks || []).map((b, bi) => b.action ? { ...b, action: tagAction(b.action, id, bi, labels(b)) }
        : b.type === 'rows' ? { ...b, items: b.items.map(r => r.action ? { ...r, action: tagAction(r.action, id, bi) } : r) } : b),
      footer: card.footer && { ...card.footer, actions: (card.footer.actions || []).map(a => ({ ...tagAction(a, id), context: { ...tagAction(a, id).context, sc: { ...tagAction(a, id).context.sc, mail: (card.blocks || []).some(b => b.type === 'message') } } })) },
      resolved: card.resolved && { ...card.resolved, undo: card.resolved.undo && tagAction(card.resolved.undo, id) } }
  }
  return items.map(it => it.type === 'card' ? tagCard(it)
    : it.type === 'carousel' ? { ...it, items: it.items.map(tagCard), ...(it.actions ? { actions: it.actions.map(a => tagAction(a, `${turn}-all`)) } : {}) } : it)
}

// Apply what the user did (chat.showcase[msgId][cardId]) on top of the seeded data.
/* Run states (client, 9 Dec 2026: "once I click Stop or Pause, how does the status change?"). A running card never folds away:
     Pause   status Paused (amber), a note says where it stopped and that nothing is lost, footer Stop + Resume.
     Stop    status Stopped (grey), the live step ends, the rest are skipped, the note says what was kept, footer Start again.
     Resume / Start again   back to Running.
   The work log above the card follows the same state (see runLog). */
const RUN = {
  paused: card => ({ status: { label: 'Paused', tone: 'warning' },
    note: { type: 'banner', tone: 'warning', text: `Paused${card.blocks?.some(b => b.type === 'progress') ? ' at 31 of 48' : ' before email 4 of 12'}. Nothing is lost; Resume picks up where it left off.` },
    actions: [{ label: 'Stop', icon: 'stop', kind: 'danger', name: 'stop' }, { label: 'Resume', icon: 'play', kind: 'primary', name: 'resume' }] }),
  stopped: () => ({ status: { label: 'Stopped', tone: 'neutral' },
    note: { type: 'banner', tone: 'neutral', text: 'Stopped by you. What was done is kept, nothing was sent, and nothing else will run.' },
    actions: [{ label: 'Open the run', icon: 'right', kind: 'neutral', name: 'open' }, { label: 'Start again', icon: 'refresh', kind: 'primary', name: 'resume' }] }),
}
const tagRun = (card, id) => ({ ...card, footer: { ...card.footer, actions: card.footer.actions.map(a => ({ ...a, context: { sc: { card: id, label: a.label, kind: a.kind } } })) } })
const STEP_AFTER = { stopped: { run: 'failed', wait: 'wait' }, paused: { run: 'wait' } }
export const runLog = (log, run) => !run || !log ? log : {
  ...log, state: run === 'stopped' ? 'stopped' : 'you', label: run === 'stopped' ? 'Stopped by you · 2 of 4 steps done' : 'Paused · waiting for you',
  steps: log.steps.map(st => st.state === 'run' ? { ...st, state: run === 'stopped' ? 'stopped' : 'you', items: undefined } : st),
}

function applied(items, done = {}) {
  const fix = card => {
    const d = done[card.id]
    if (!d) return card
    if (d.cleared) return { ...card, resolved: undefined }
    if (d.run) {
      const r = RUN[d.run](card)
      const blocks = (card.blocks || []).map(b => b.type === 'steps' ? { ...b, items: b.items.map(st => ({ ...st, state: STEP_AFTER[d.run][st.state] || st.state })) } : b)
      return tagRun({ ...card, status: r.status, blocks: [r.note, ...blocks], footer: { ...card.footer, actions: r.actions } }, card.id)
    }
    return { ...card, ...(d.resolved ? { resolved: d.resolved } : {}),
      blocks: (card.blocks || []).map((b, bi) => d.blocks?.[bi] ? { ...b, ...d.blocks[bi] } : b) }
  }
  return items.map(it => it.type === 'card' ? fix(it) : it.type === 'carousel' ? { ...it, items: it.items.map(fix) } : it)
}

const WORDS = { send: 'Sent', approve: 'Approved', retry: 'Retried. It finished this time', delete: 'Deleted', archive: 'Archived', merge: 'Merged',
  confirm: 'Turned on', stop: 'Stopped', keep: 'Kept them', skip: 'Skipped', reject: 'Rejected', pick: 'Picked', apply: 'Applied' }
const verb = (name, label) => WORDS[name] || (label ? label.replace(/\s+\d+$/, '') + ': done' : 'Done')

/* One Raya answer in the showcase. */
export function ShowcaseReply({ chat, m }) {
  const { dispatch, notify, newId, getState } = useStore()
  const turn = SHOWCASE_TURNS.find(t => t.id === m.turn)
  if (!turn) return null
  const done = chat.showcase?.[m.id] || {}
  const base = turn.items ? tagged(turn.items, turn.id) : null
  const save = (card, value) => dispatch({ type: 'chatPatch', id: chat.id, patch: { showcase: { ...(chat.showcase || {}), [m.id]: { ...done, [card]: value } } } })
  const onAction = (name, context = {}) => {
    // A tile for a part not opened yet adds it to the tour; one already there scrolls to it.
    if (name === 'jump' && chat.tour && !chat.messages.some(x => x.turn === context.turn)) {
      const getChat = () => getState().chats.find(c => c.id === chat.id)
      return addTourTurn(getChat() || chat, context.turn, dispatch, newId, getChat)
    }
    if (name === 'jump') return document.querySelector(`[data-showcase-turn="${context.turn}"]`)?.closest('.answer')?.previousElementSibling?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const sc = context.sc
    if (!sc) return
    const prev = done[sc.card] || {}
    const block = patch => save(sc.card, { ...prev, blocks: { ...(prev.blocks || {}), [sc.bi]: patch } })
    const fold = (text, tone = 'success', icon) => save(sc.card, { ...prev, resolved: { tone, icon, text, undo: { name: 'undo', context: { sc: { card: sc.card } } } } })
    if (name === 'undo') return save(sc.card, { cleared: true })
    // A carousel's own action (Approve all) folds every card in it.
    if (sc.card.endsWith('-all')) {
      const ids = (base || []).filter(it => it.type === 'carousel').flatMap(it => it.items.map(c => c.id))
      const next = { ...done }
      ids.forEach(id => { next[id] = { resolved: { tone: 'success', text: `${verb(name, sc.label)}. Showcase only, nothing was sent.`, undo: { name: 'undo', context: { sc: { card: id } } } } } })
      return dispatch({ type: 'chatPatch', id: chat.id, patch: { showcase: { ...(chat.showcase || {}), [m.id]: next } } })
    }
    // Run controls change the card's state instead of folding it.
    if (name === 'pause') return save(sc.card, { run: 'paused' })
    if (name === 'stop' && (base || []).some(it => it.id === sc.card && it.status?.running || done[sc.card]?.run === 'paused')) return save(sc.card, { run: 'stopped' })
    if (name === 'resume') return save(sc.card, { cleared: true })
    if (context.op === 'later') return fold('Not now. Ask me again any time.', 'neutral', 'clock')
    if (name === 'connect' && context.op) {
      if (context.op === 'copy') return notify?.('Copied the request for your admin.')
      if (context.op === 'permission') return notify?.('Saved. This is the showcase, so no app changed.')
      return block({ state: context.op === 'disconnect' ? 'idle' : 'connected', account: 'ben@raya.ai' })
    }
    if (name === 'import' && context.op === 'run') return block({ result: { created: context.file?.rows?.length || 6, merged: context.duplicates === 'merge' ? 1 : 0, skipped: 0 } })
    if (name === 'import' && context.op === 'undo') return block({ result: undefined })
    if (name === 'upload' && context.op) return block(context.op === 'undo' ? { state: undefined } : { state: context.op === 'send' ? 'sent' : 'saved', count: context.count })
    if (name === 'teammate' && context.op) return block({ state: context.op === 'undo' ? 'draft' : 'created', character: 'raya' })
    if (context.value !== undefined) return fold(`You picked ${[].concat(context.value).map(v => sc.opts?.[v] || v).join(', ')}. I will use that.`)
    if (name === 'open' || name === 'find' || name === 'reconnect' || name === 'edit') return notify?.('In a real thread this opens it. The showcase keeps you here.')
    const tone = sc.kind === 'skip' || sc.kind === 'ghost' ? 'neutral' : sc.kind === 'destructive' || sc.kind === 'danger' ? 'error' : 'success'
    return fold(`${verb(name, sc.label)}. Showcase only, ${sc.mail ? 'nothing was sent' : 'nothing changed in your CRM'}.`, tone, tone === 'neutral' ? 'x' : undefined)
  }
  const items = base ? applied(base, done) : null
  const log = runLog(turn.log, Object.values(done).find(d => d.run)?.run)
  return <>
    <span data-showcase-turn={turn.id} hidden />
    {log && <WorkLogBlock key={log.state} state={log.state} label={log.label} steps={log.steps} defaultOpen={log.state !== 'done'} />}
    {turn.show === 'file' && <FileCard name="Open deals, top 5" rows={EXPORT_ROWS} />}
    {items && <AgentReply items={items} onAction={onAction} />}
    {chat.tour && chat.messages.at(-1)?.id === m.id && <TourNext chat={chat} />}
  </>
}

/* Two ways in (client, 9 Dec 2026):
   New user    one pinned thread, "Showcase: every answer", that starts with the first use case only. Suggestion pills under the
               last answer offer what to try next, picked from what was just shown (NEXT), so the tour unfolds as they go.
   Repeat user every use case lives in an ordinary thread among their others (THREADS), dated across the last 2 weeks, so the
               product looks lived in. No showcase pin.
   Bump SHOWCASE_V when turns or threads change: the seeded threads are replaced. Start as new user / Switch to repeat user reset
   state, so each user starts fresh. */
export const SHOWCASE_V = 10
export const TOUR_ORDER = ['timeline', 'drafts', 'running', 'question', 'analytics', 'file', 'artifact', 'progress', 'upload', 'forecast',
  'connect', 'import', 'teammate', 'variants', 'held', 'evidence', 'merge', 'rule', 'failed', 'decided', 'destructive']
// What to try after each use case: its natural next steps, the way a rep would go on.
const NEXT = {
  timeline: ['drafts', 'forecast', 'connect'], drafts: ['variants', 'held', 'running'], variants: ['held', 'running'], held: ['running', 'rule'],
  running: ['question', 'progress', 'failed'], question: ['running', 'teammate'], progress: ['upload', 'evidence'], upload: ['progress', 'import'],
  forecast: ['evidence', 'analytics', 'file'], evidence: ['analytics', 'decided'], analytics: ['file', 'artifact', 'forecast'], file: ['artifact', 'analytics'],
  artifact: ['analytics', 'connect'], connect: ['import', 'teammate'], import: ['merge', 'upload'], teammate: ['rule', 'connect'],
  merge: ['destructive', 'rule'], rule: ['teammate', 'failed'], failed: ['decided', 'destructive'], decided: ['destructive'], destructive: ['merge'],
}
const TURN_ICON = { timeline: 'record', drafts: 'mail', variants: 'mail', held: 'clock', question: 'chat', running: 'flow', progress: 'file',
  forecast: 'metrics', evidence: 'search', merge: 'building', rule: 'checklist', failed: 'warn', decided: 'check', destructive: 'trash',
  connect: 'connector', import: 'deal', upload: 'attachment', teammate: 'agent', analytics: 'metrics', file: 'sheet', artifact: 'artifact' }
export const THREADS = [
  { title: 'Tools and teammates', turns: ['connect', 'import', 'teammate'], days: 12 },
  { title: 'Clean up companies', turns: ['merge', 'destructive', 'rule'], days: 9 },
  { title: 'Q1 forecast', turns: ['forecast', 'evidence', 'failed'], days: 4 },
  { title: 'Northstar security questionnaire', turns: ['upload', 'progress'], days: 3 },
  { title: 'Outbound plan, NY AI CTOs', turns: ['question', 'running'], days: 1 },
  { title: 'Follow up with quiet deals', turns: ['drafts', 'variants', 'held'], days: 1 },
  { title: 'Pipeline review', turns: ['analytics', 'file', 'artifact'], days: 0 },
  { title: "Northstar update from Maya's email", turns: ['timeline', 'decided'], days: 0 },
]
export const showcaseStale = state => state.showcaseV !== SHOWCASE_V
const turnOf = id => SHOWCASE_TURNS.find(t => t.id === id)

function turnMessages(newId, ids, at, ctx) {
  return ids.flatMap((tid, i) => {
    const t = turnOf(tid), when = new Date(at + i * 60000).toISOString()
    return [
      { id: newId('msg'), createdAt: when, role: 'user', text: t.ask },
      { id: newId('msg'), createdAt: when, role: 'assistant', demo: true, kind: 'showcase', turn: t.id, ...(t.agent ? { agent: t.agent } : {}),
        ...(t.text ? { text: t.show === 'artifact' && ctx.sample ? t.text.replace('I made', 'You have no deals yet, so I made') + ' It uses sample deals.' : t.text } : {}),
        ...(t.show === 'artifact' ? { artifactId: ctx.art } : {}) },
    ]
  })
}

let seeding = false
export function ensureShowcaseChat(state, dispatch, newId) {
  if (seeding || !showcaseStale(state)) return
  seeding = true
  window.setTimeout(() => { seeding = false }, 1000)
  // Replace whatever an older version seeded.
  state.chats.filter(c => c.kind === 'showcase').forEach(c => dispatch({ type: 'chatDelete', id: c.id }))
  const repeat = state.stage === 'repeat'
  // A user with no deals yet gets the dashboard drawn from the sample deals, so the demo is never a page of zeros.
  const sample = !(state.opps || []).length
  const art = newId('art')
  const published = { ...(state.published || {}) }
  Object.keys(published).forEach(k => { if (published[k]?.source?.showcase) delete published[k] })
  const day = 86_400_000, now = Date.now()
  if (repeat) {
    // Oldest first: chatCreate puts each new thread on top, so the list ends newest first.
    THREADS.forEach(th => {
      const id = newId('cht'), at = now - th.days * day - 3600_000
      if (th.turns.includes('artifact')) published[art] = makePage(sample ? { ...state, opps: seedOpps() } : state, 'pipeline', {}, { chatId: id, prompt: 'Make me a pipeline dashboard', showcase: true })
      dispatch({ type: 'chatCreate', id, title: th.title, kind: 'showcase' })
      dispatch({ type: 'chatPatch', id, patch: { createdAt: new Date(at).toISOString(), messages: turnMessages(newId, th.turns, at, { sample, art }), showcase: {} } })
    })
  } else {
    const id = newId('cht')
    published[art] = makePage(sample ? { ...state, opps: seedOpps() } : state, 'pipeline', {}, { chatId: id, prompt: 'Make me a pipeline dashboard', showcase: true })
    dispatch({ type: 'chatCreate', id, title: 'Showcase: every answer', kind: 'showcase' })
    dispatch({ type: 'chatPatch', id, patch: { tour: true, showcaseArt: art, showcaseSample: sample, pinned: true, showcase: {},
      messages: turnMessages(newId, ['intro', TOUR_ORDER[0]], now - 120000, { sample, art }) } })
  }
  dispatch({ type: 'set', key: 'published', value: published })
  dispatch({ type: 'set', key: 'showcaseV', value: SHOWCASE_V })
}

/* Add a use case to the tour: the ask lands now, the answer a beat later, then the thread scrolls to it. */
export function addTourTurn(chat, tid, dispatch, newId, getChat) {
  const t = turnOf(tid)
  if (!t || chat.messages.some(m => m.turn === tid)) return
  const [ask, reply] = turnMessages(newId, [tid], Date.now(), { sample: chat.showcaseSample, art: chat.showcaseArt })
  dispatch({ type: 'chatPatch', id: chat.id, patch: { messages: [...chat.messages, ask] } })
  window.setTimeout(() => {
    const now = getChat?.() || { ...chat, messages: [...chat.messages, ask] }
    dispatch({ type: 'chatPatch', id: chat.id, patch: { messages: [...now.messages, reply] } })
    window.setTimeout(() => document.querySelector(`[data-showcase-turn="${tid}"]`)?.closest('.answer')?.previousElementSibling?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }, 650)
}

/* Suggestion pills under the last answer of the tour: up to 3 next steps for what was just shown, then the rest in tour order,
   and Show everything. They change with each turn the user opens. */
export function tourNext(chat) {
  const seen = new Set(chat.messages.map(m => m.turn).filter(Boolean))
  const last = [...chat.messages].reverse().find(m => m.turn && m.turn !== 'intro')?.turn
  const picks = [...(NEXT[last] || []), ...TOUR_ORDER].filter((id, i, all) => !seen.has(id) && all.indexOf(id) === i)
  return { picks: picks.slice(0, 3), left: TOUR_ORDER.filter(id => !seen.has(id)) }
}
export function TourNext({ chat }) {
  const { dispatch, newId, getState } = useStore()
  const { picks, left } = tourNext(chat)
  if (!left.length) return <p data-tour-done="">That is every answer. Ask me anything below.</p>
  const getChat = () => getState?.().chats.find(c => c.id === chat.id)
  const add = tid => addTourTurn(getChat() || chat, tid, dispatch, newId, getChat)
  const all = () => {
    const c = getChat() || chat
    const [msgs] = [left.flatMap(tid => turnMessages(newId, [tid], Date.now(), { sample: c.showcaseSample, art: c.showcaseArt }))]
    dispatch({ type: 'chatPatch', id: c.id, patch: { messages: [...c.messages, ...msgs] } })
  }
  return <div data-thread-suggestions="" data-tour-next="" role="group" aria-label="Try next">
    {picks.map(tid => <button key={tid} type="button" data-thread-suggestion="" onClick={() => add(tid)}>
      <Icon name={TURN_ICON[tid] || 'spark'} size="sm" variant="bulk" /><span data-suggestion-label="">{turnOf(tid).ask}</span>
    </button>)}
    <button type="button" data-thread-suggestions-more="" onClick={all}><Icon name="down" size="xs" />Show all {left.length}</button>
  </div>
}
