/* What the onboarding agent says, as surfaces (11 Nov 2026). A surface is data: components from the catalog in genui/Surface.jsx
   and the action each control sends back. Nothing here draws, and nothing here changes anything.
   This file is the agent's voice. Today it is rule-based; a model would return these same shapes, and the page would not change.
     surface(...nodes)   a flat surface: each node is { type, ...props }.
   Actions the page understands: confirmResearch · rejectResearch · set { q, value } · reask { q } · answer { q, values }
     · toggle { id, on } · build · later · resume · undo · go { to }.
   Pure. Items arrive with their state already worked out (blueprintApply.js stateOf): open | added | there | blocked. */
const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const NOUN = { object: 'list', field: 'field', show: 'sidebar change', automation: 'follow-up job', import: 'import' }
const ICON = { object: 'record', field: 'fText', show: 'sidebar', automation: 'flow', import: 'upload', have: 'checkCircle', next: 'arrowR' }
const tally = list => Object.entries(list.reduce((t, it) => ({ ...t, [it.kind]: (t[it.kind] || 0) + 1 }), {})).map(([k, c]) => n(c, NOUN[k])).join(', ')
const act = (name, context) => ({ name, context })

function surface(...nodes) {
  const list = nodes.filter(Boolean), components = { root: { type: 'Column', children: list.map((_, i) => 'c' + i) } }
  list.forEach((node, i) => { components['c' + i] = node })
  return { root: 'root', components }
}

/* The agent's plan as steps: the ones done, the 1 it is on, the ones ahead. With a company site to read there are 5 (look it up,
   check it with you, ask, draft, build); with a typed description there are 4. During a build the thing being made shows, with a count. */
export function planSurface({ domain, confirming, questionsLeft, changes, open, added, busy }) {
  const tail = [`Ask what is missing${questionsLeft ? `: ${n(questionsLeft, 'question')} left` : ''}`, `Draft your setup${changes ? `: ${n(changes, 'change')}` : ''}`, 'Build it']
  const names = domain ? [`Look up ${domain}`, 'Check it with you', ...tail] : ['Read what you said', ...tail], shift = domain ? 1 : 0
  const at = confirming ? 1 : (questionsLeft ? 1 : busy ? 3 : open && !added ? 2 : added ? 4 : 2) + shift
  const steps = names.map((text, i) => ({ text, state: i < at ? 'done' : i === at ? 'on' : 'todo' }))
  return surface({ type: 'Steps', live: !!busy, heading: busy ? `Building · ${busy.k + 1} of ${busy.of}` : at >= names.length ? 'Done' : `Raya's plan · step ${at + 1} of ${names.length}`,
    steps: busy ? [...steps, { text: busy.title, state: 'on', sub: true }] : steps, ...(busy ? { value: busy.k, max: busy.of } : {}) })
}

/* What the research agent found, shown before anything is asked. Each fact names its page. Then 1 card: is this your business?
   r: { domain, sample, facts: [{ text, page }] } (blueprint/research.js). */
export const researchSurface = ({ email, r }) => surface(
  { type: 'Text', text: `You signed up as ${email}, so I looked up **${r.domain}** before asking you anything. Here is what its pages say.` },
  { type: 'Facts', items: r.facts.map((f, i) => ({ id: 'r' + i, lead: '', value: f.text.replace(/\.$/, ''), from: '', adds: `From the ${f.page}.` })) },
  r.sample && { type: 'Text', tone: 'muted', text: 'Sample research. This prototype cannot open a website, so these lines stand in for what a research agent would bring back.' },
  { type: 'Approval', title: 'Is this your business?', sub: `${n(r.facts.length, 'fact')} from ${r.domain}`, approve: { label: 'Yes, that is us', action: act('confirmResearch') }, later: { label: 'Not quite', action: act('rejectResearch') } })

// What the agent took from the description: each fact, the words it came from, what it adds, and a way to change it.
/* Your business, as Raya understands it: 1 card with a row for each thing it needs to know. A row it knows shows the answer, where
   it came from, and what Raya adds because of it. A row it does not know says so. The card fills as the conversation goes.
   where(phrase): where a phrase was read, e.g. " on the pricing page" or " in notes.md", when it did not come from the person's own words.
   picked: the answers the person gave by hand. */
export function profileSurface({ seat, questions, heard, values, picked = {}, where = () => '' }) {
  const rows = questions.map(q => { const now = [values[q.id]].flat().filter(Boolean), mine = picked[q.id] != null, hs = heard[q.id] || []
    const known = now.length > 0 || (mine && q.multi)
    return { id: q.id, label: q.topic, known,
      values: now.map(v => { const o = q.options.find(x => x[0] === v) || [v, v, '', v]; return { text: o[1], adds: o[2] } }),
      none: mine && q.multi && !now.length ? 'None of these' : 'Not known yet. I will ask.',
      source: !known ? '' : mine ? 'You said so.' : hs.map(h => `From "${h.phrase}"${where(h.phrase)}.`).join(' '),
      change: !known ? null : q.multi ? { label: `Change: ${q.ask}`, action: act('reask', { q: q.id }) } : { label: `Change: ${q.ask}`, value: now[0], action: act('set', { q: q.id }), options: q.options.map(x => ({ value: x[0], label: x[1], sub: x[2] })) } } })
  const known = rows.filter(r => r.known).length
  return surface({ type: 'Text', text: known ? `Got it. You are setting Raya up as ${seat}. This is how I understand your business so far. Change anything that is off.` : `You are setting Raya up as ${seat}. I could not take much from that yet, so I will ask.` },
    { type: 'Profile', title: 'Your business, as Raya understands it', known, total: rows.length, rows })
}

// The files a person dropped in: what each one is and what Raya could do with it. It never says it read a file it could not.
export const filesSurface = files => surface({ type: 'Files', items: files.map((f, i) => ({ id: 'f' + i, name: f.name, size: f.size, how: f.how, note: f.note })) })

/* 1 question, as a card: every option says which problem it solves and what picking it does. suggested: the options Raya ticks
   for this business (questions.js suggestFor). They are ticks to keep or remove, never answers. */
export const questionSurface = (q, left, suggested = []) => surface({ type: 'Choice', question: q.ask, multi: !!q.multi, initial: q.multi ? suggested : undefined,
  note: `${left === 1 ? 'Last question.' : `${n(left, 'question')} left.`}${q.multi ? ' Pick any that apply.' : ''}${suggested.length ? ` I ticked ${suggested.length} that a business like yours usually needs. Keep what fits.` : ''}`,
  options: q.options.map(o => ({ value: o[0], label: o[1], sub: o[4] ? `${o[4]}. ${o[2]}` : o[2] })), action: act('answer', { q: q.id }) })

// 1 item of the setup: a few words on what it is, and its parts as chips (a list's fields, a job's steps in order, a sheet's columns).
const CHIP = { email: 'Email, for your approval', wait: 'Wait 3 days', call: 'Call task', branch: 'Only if it applies', agent: 'Read the context' }
function describe(it) {
  const c = it.cmd || {}
  if (it.kind === 'object' && c.object) return { text: '. A new list.', chips: c.object.fields.slice(1).map(f => f.label) }
  if (it.kind === 'automation' && c.auto?.steps) return { text: '. A follow-up job, a draft until you publish it.', chips: c.auto.steps.map(s => CHIP[s[0]] || s[0]) }
  if (it.kind === 'import' && c.rows) return { text: `. ${it.detail}`, chips: Object.keys(c.rows[0] || {}) }
  return { text: `. ${it.detail}`, chips: [] }
}
/* The setup, as a list the person edits by ticking, then the 1 consent card.
   items: [{ ...item, state, link?, block? }]. off: { [itemId]: true } for what the person unticked. words: the seat's { ready, built }. */
export function proposalSurface({ items, off = {}, words, busy, later }) {
  const can = items.filter(it => it.cmd && it.state === 'open'), open = can.filter(it => !off[it.id]), added = items.filter(it => it.state === 'added'), asks = items.filter(it => it.ask)
  const needs = asks.length ? `${n(asks.length, 'change')} ${asks.length === 1 ? 'needs' : 'need'} an admin, so ${asks.length === 1 ? 'it is' : 'they are'} not added: ${asks.map(it => it.title).join(', ')}.` : null
  if (!items.length) return surface({ type: 'Text', text: 'Raya already has what these answers call for. Nothing to add.' })
  const rows = items.map(it => ({ id: it.id, icon: ICON[it.kind], title: it.title, ...describe(it), pick: it.cmd && it.state === 'open' && !busy, on: !off[it.id],
    status: it.ask ? 'Needs an admin.' : it.state === 'added' ? 'added' : it.state === 'there' ? 'Already there.' : it.state === 'blocked' ? it.block : '',
    open: it.state === 'added' && it.link ? act('go', { to: it.link }) : null, link: it.to ? act('go', { to: it.to }) : null }))
  const done = added.length > 0 && !open.length
  // The card: waiting for a go-ahead, put off, or built. With nothing ticked and nothing built it stays, with its button off.
  const card = busy ? null
    : can.length && later ? { type: 'Approval', title: words.ready, sub: tally(open) || 'Nothing is ticked.', decided: 'Not now', tone: 'later', undo: act('resume') }
    : open.length || (can.length && !added.length) ? { type: 'Approval', title: added.length ? `${n(open.length, 'more change')} ready` : words.ready, sub: open.length ? tally(open) : 'Nothing is ticked.', warn: needs,
        approve: { label: open.length === can.length && !added.length ? 'Build it' : `Build ${n(open.length, 'change')}`, action: act('build'), off: !open.length, why: 'Tick at least 1 change.' }, later: { label: 'Not now', action: act('later') } }
    : added.length ? { type: 'Approval', title: words.built, sub: tally(added), decided: 'Built', undo: act('undo') }
    : needs && { type: 'Text', tone: 'muted', text: needs }
  return surface({ type: 'Text', text: done ? 'Done. Lists are in your sidebar. Follow-up jobs are drafts in Automations until you test and publish them.' : can.length ? 'Here is the setup I would build. Untick anything you do not want. Nothing is added yet.' : 'Here is where that leaves you.' },
    { type: 'Checklist', label: 'Your setup', items: rows, action: act('toggle') }, card)
}
