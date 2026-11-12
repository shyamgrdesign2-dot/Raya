// Outbound plan (Proposed, 18 Oct 2026). Pure: data.js, model.js and jobs.js only, never the store or a page.
// After Rox's Reasoning panel and named loader captions (mKk4glxynss @ 1:00.0 and 1:02.8, recap 1:42.6) and its dismiss and
// re-propose loop (TPrHqqD_zTg @ 0:43.0). Raya says its plan in plain words before anything is saved: what it will search, the
// defaults it chose for what the prompt left out and why, and which sample person the preview drafts for.
// Nothing here is a model. The plan reads the prompt with a few word rules, and the search is the simulated prospect set (jobs.js).
import { companyOf, companyProfile, displayName, fmtCount, personById } from './model'
import { noStop, prospectSet, titleFrom } from './jobs'
import { prospectSearch } from './prospectSearch'

// The captions the search shows while it works (Rox: "Validating fit", "Building your prospect list", "Researching your accounts",
// "Discovering matching prospects"). Raya's words. Each step is paced by the prototype, not by real work.
export const LOADER_STEPS = ['Validating fit', 'Building your prospect list', 'Researching your companies', 'Finding matching people']
export const LOADER_MS = 520

const num = s => Number(String(s).replace(/,/g, ''))

/* 1 constraint from a chat line, or null. Kinds: minEmployees, maxEmployees, emails (step count), weeks (spread), channel (call or
   linkedin), text (anything else: kept as a search note, and the sample search cannot filter on it, which Raya says). */
export function parseConstraint(line) {
  const t = (line || '').toLowerCase().trim()
  if (!t) return null
  let m
  if ((m = /(at least|more than|over|minimum of|min\.?|\b)\s*([\d,]+)\s*\+?\s*(employees|people|staff|headcount)/.exec(t)) && !/(under|fewer than|less than|below|at most|up to|max)/.test(t))
    return { kind: 'minEmployees', n: num(m[2]), text: `at least ${fmtCount(num(m[2]))} employees` }
  if ((m = /(under|fewer than|less than|below|at most|up to|max\.?)\s*([\d,]+)\s*(employees|people|staff)/.exec(t)))
    return { kind: 'maxEmployees', n: num(m[2]), text: `under ${fmtCount(num(m[2]))} employees` }
  if ((m = /\b(\d+)\s*(emails?|steps?|touches)\b/.exec(t))) return { kind: 'emails', n: Math.max(1, Math.min(8, +m[1])), text: `${m[1]} emails` }
  if ((m = /over\s*(\d+)\s*weeks?/.exec(t))) return { kind: 'weeks', n: Math.max(1, Math.min(8, +m[1])), text: `over ${m[1]} weeks` }
  if (/\b(call|phone|dial)/.test(t)) return { kind: 'channel', channel: 'Call', text: 'a call step' }
  if (/linkedin/.test(t)) return { kind: 'channel', channel: 'LinkedIn', text: 'a LinkedIn step' }
  return { kind: 'text', text: noStop(line.trim()) }
}

// The prompt's own cadence and channels, read the same way, so the defaults only fill what it left out.
function fromPrompt(prompt) {
  const t = (prompt || '').toLowerCase(), out = []
  let m
  if ((m = /\b(\d+)[- ]?(emails?|steps?|touches)\b/.exec(t))) out.push({ kind: 'emails', n: Math.max(1, Math.min(8, +m[1])) })
  if ((m = /over\s*(\d+)\s*weeks?/.exec(t))) out.push({ kind: 'weeks', n: Math.max(1, Math.min(8, +m[1])) })
  if (/\b(call|phone|dial)/.test(t)) out.push({ kind: 'channel', channel: 'Call' })
  if (/linkedin/.test(t)) out.push({ kind: 'channel', channel: 'LinkedIn' })
  if ((m = /(under|fewer than|less than|below)\s*([\d,]+)\s*(employees|people)/.exec(t))) out.push({ kind: 'maxEmployees', n: num(m[2]), text: `under ${fmtCount(num(m[2]))} employees` })
  if ((m = /(at least|more than|over)\s*([\d,]+)\s*(employees|people)/.exec(t))) out.push({ kind: 'minEmployees', n: num(m[2]), text: `at least ${fmtCount(num(m[2]))} employees` })
  return out
}

/* The search result with every size constraint applied. A row already rejected keeps its reason. A company whose size the sample data
   does not have stays in, and the plan says so (unknown), so no size is guessed. */
function applyConstraints(rows, cons) {
  const min = Math.max(0, ...cons.filter(c => c.kind === 'minEmployees').map(c => c.n)), maxes = cons.filter(c => c.kind === 'maxEmployees').map(c => c.n)
  const max = maxes.length ? Math.min(...maxes) : Infinity
  return rows.map(r => {
    if (r.ok === false) return r
    const e = companyProfile(personById(r.whoId)).employees
    if (e == null) return r
    if (e < min) return { ...r, ok: false, reason: `Under ${fmtCount(min)} employees (${fmtCount(e)})` }
    if (e >= max) return { ...r, ok: false, reason: `${fmtCount(max)} employees or more (${fmtCount(e)})` }
    return r
  })
}
const unknownSize = (rows, cons) => cons.some(c => /Employees$/.test(c.kind)) ? rows.filter(r => r.ok !== false && companyProfile(personById(r.whoId)).employees == null).length : 0

/* The sequence the plan builds. Emails only unless the prompt or a chat line asks for a call or LinkedIn. Default: 3 emails over
   about 2 weeks (Rox's default when no cadence is given, mKk4glxynss @ 1:00.0). Every step starts on manual (review mode). */
function planSteps(cons, subject) {
  const emails = cons.filter(c => c.kind === 'emails').at(-1)?.n ?? 3, weeks = cons.filter(c => c.kind === 'weeks').at(-1)?.n ?? 2
  const span = weeks * 7 - 2, gap = emails > 1 ? Math.max(1, Math.round(span / (emails - 1))) : 0
  const steps = Array.from({ length: emails }, (_, i) => ({ channel: 'Email', day: 1 + i * gap, mode: 'manual', subject: i === 0 ? subject : i === emails - 1 && emails > 2 ? 'Closing the loop' : 'Re: ' + subject }))
  const add = (ch, day, sub) => { if (cons.some(c => c.kind === 'channel' && c.channel === ch)) steps.push({ channel: ch, day, mode: 'manual', subject: sub }) }
  add('LinkedIn', 2, 'Connection request with note')
  add('Call', Math.min(4, steps.at(-1).day), 'Call with a generated script')
  return steps.sort((a, b) => a.day - b.day)
}

const cadenceWords = steps => {
  const e = steps.filter(s => s.channel === 'Email').length, last = steps.at(-1)?.day || 1, wk = Math.round(last / 7)
  const extra = steps.filter(s => s.channel !== 'Email').map(s => s.channel === 'Call' ? '1 call' : '1 LinkedIn step')
  return `${e} ${e === 1 ? 'email' : 'emails'}${extra.length ? ' and ' + extra.join(' and ') : ''} over ${last <= 7 ? 'about 1 week' : `about ${wk} weeks`}`
}

// The job name: jobs.js titleFrom, cut back to a whole word when it ran into the 42 character limit.
const shortTitle = prompt => { const t = titleFrom(prompt); return t.length >= 42 ? t.replace(/\s+\S*$/, '') : t }

/* The whole plan for a prompt and the constraints added in chat (in order). Returns what the panel, the proposal card and the
   search need: { title, criteria, rows, steps, sample, reasoning: [lines], defaults: [{ label, value, why }], search }.
   Company filters (Proposed, 18 Oct 2026, after the Unify reference): when the prompt names a funding round, tech stack, industry or
   location, the rows come from prospectSearch.js over the real seed accounts and people, not the role-only sample set. search: that
   result (filters for the chips, notFiltered, and Round, Tech stack and Email per row), else null. answers: state.answers. */
export function outboundPlan({ prompt, cons = [], mine = false, inbound = false, answers = {} }) {
  const found = prospectSearch(prompt, answers), search = found.company ? found : null
  const set = search ? { rows: search.rows.map(r => ({ whoId: r.whoId, ok: r.ok, ...(r.ok ? {} : { reason: r.reason }) })), matched: true } : prospectSet(prompt)
  const own = fromPrompt(prompt), all = [...own, ...cons]
  const rows = applyConstraints(set.rows, all)
  const ok = rows.filter(r => r.ok !== false)
  const sp = ok[0] ? personById(ok[0].whoId) : null
  const co = sp ? companyOf(sp) : null, subject = co ? `Quick idea for ${co}` : 'Quick idea'
  const steps = planSteps(all, subject)
  const sizeCons = all.filter(c => /Employees$/.test(c.kind)).map(c => c.text)
  const notes = cons.filter(c => c.kind === 'text').map(c => c.text)
  const criteria = [noStop(prompt), ...sizeCons.filter(x => !own.some(o => o.text === x)), ...notes].filter(Boolean).join(' · ')
  const said = k => own.some(c => c.kind === k), saidCh = all.some(c => c.kind === 'channel')
  const defaults = [
    { label: 'Cadence', value: cadenceWords(steps), why: said('emails') || said('weeks') || cons.some(c => c.kind === 'emails' || c.kind === 'weeks') ? 'You set it.' : 'You did not give a cadence, so I used the usual 3 emails over about 2 weeks.' },
    { label: 'Channels', value: saidCh ? [...new Set(steps.map(s => s.channel))].join(', ') : 'Email only', why: saidCh ? 'You asked for it.' : 'You did not ask for calls or LinkedIn. Add them in chat.' },
    { label: 'Companies', value: mine ? 'Only your companies' : 'Any company', why: mine ? 'You turned on My companies only.' : 'You did not limit it to your companies.' },
    { label: 'Number of results', value: 'As many as the search finds', why: `The sample search has ${rows.length}. The count is not guaranteed.` },
    { label: 'Sending', value: 'Every email waits for your approval', why: 'A new job starts in review mode.' },
  ]
  const who = sp ? `${displayName(sp)}${sp.Title ? `, ${sp.Title}` : ''}${co ? ` at ${co}` : ''}` : null
  const emp = sp ? companyProfile(sp).employees : null
  const fitWhy = sp?.raya?.fitReason ? sp.raya.fitReason.replace(/\.$/, '') : sp?.Title ? `the title matches the role you asked for` : ''
  const unk = unknownSize(rows, all)
  const reasoning = [
    `You want to reach: ${noStop(prompt)}. I will build an ${inbound ? 'inbound' : 'outbound'} job for ${inbound ? 'Inbound Responder' : 'Outbound Prospector'}.`,
    search ? `I read these filters from your prompt: ${search.filters.map(x => `${x.label} ${x.value}`).join(', ')}. I filtered the sample companies and people on them.`
      : `First I search for people who match, then I check each one for fit and a verified email.${set.matched ? '' : ' The sample search has no list for this role, so it shows its general list.'}`,
    ...(search ? [`Round and tech stack come from each company record. Where the record has none, I show Unknown and do not count the person as a match.`,
      `${search.ok} ${search.ok === 1 ? 'person matches' : 'people match'} every filter.${search.rows.length > search.ok ? ` I also list ${search.rows.length - search.ok} who miss on 1 filter, with the reason.` : ''}`,
      ...search.notFiltered.map(x => `Not filtered: ${x}. The sample data has nothing to check it against.`)] : []),
    ...sizeCons.map(x => `Only companies with ${x}.`),
    ...(unk ? [`${unk} ${unk === 1 ? 'company has' : 'companies have'} no size on file, so I kept ${unk === 1 ? 'it' : 'them'} in. Check before you approve.`] : []),
    ...notes.map(x => `I added “${x}” to the search notes. The sample search cannot filter on it.`),
    said('emails') || said('weeks') ? `You set the cadence: ${cadenceWords(steps)}.` : cons.some(c => c.kind === 'emails' || c.kind === 'weeks') ? `Cadence from chat: ${cadenceWords(steps)}.` : `No cadence was given, so I default to ${cadenceWords(steps)}.`,
    who ? `For the sample preview I picked ${who}${fitWhy ? `, because ${fitWhy.charAt(0).toLowerCase() + fitWhy.slice(1)}` : ''}${emp != null ? `. ${co} has ${fmtCount(emp)} people on file` : ''}.` : 'Nobody in the sample list matches yet, so there is no sample preview.',
  ]
  return { title: shortTitle(prompt), criteria, rows, ok: ok.length, rejected: rows.length - ok.length, steps, sample: sp ? { whoId: sp.Id, who } : null, reasoning, defaults, matched: set.matched, search }
}

/* What changed between 2 plans, in 1 or 2 short lines (the re-proposal says it, TPrHqqD_zTg @ 0:43.8). */
export function planDiff(before, after, con) {
  const moved = after.rejected - before.rejected
  const lines = [con.kind === 'text' ? `Added “${con.text}” to the search notes.` : `Added ${con.text}.`]
  if (/Employees$/.test(con.kind)) lines.push(moved > 0 ? `${moved} ${moved === 1 ? 'person moves' : 'people move'} to Rejected. ${after.ok} still ${after.ok === 1 ? 'matches' : 'match'}.` : `Everyone in the sample list already meets it. ${after.ok} still ${after.ok === 1 ? 'matches' : 'match'}.`)
  if (['emails', 'weeks', 'channel'].includes(con.kind)) lines.push(`The rhythm is now ${cadenceWords(after.steps)}.`)
  if (con.kind === 'text') lines.push('The sample search cannot filter on it, so the list is the same.')
  if (before.sample?.whoId !== after.sample?.whoId && after.sample) lines.push(`The sample preview is now for ${after.sample.who}.`)
  return lines
}
