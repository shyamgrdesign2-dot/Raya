/* Skill runs outside the Skills page (22 Oct 2026, model-invoked skills). The Run panel, chat and teammates all build a run here, so a
   skill gives the same result wherever it runs. recordFor picks the record a request names; runSkill builds the result and logs the run.
   Demo data only: results come from the seed quotes in data/skills.js. */
import { recordsOf, titleOf, fieldOf, getPath } from './crm'
import { rel } from './time'
import { evidenceOf, accountName, addRun } from './data/skills'
import { ACCOUNTS } from './data'
import { cycleSummary, dealCycle, dayWord } from './cycle'

/* ---------- Results (Demo data) ---------- */
// Builds what a run returns for 1 record. Every line carries its source; with nothing to read, the result says so instead of guessing.
export function buildResult(state, sk, object, id) {
  const rec = recordsOf(state, object).find(r => r.Id === id)
  const acct = object === 'company' ? id : rec?.AccountId
  const ev = evidenceOf(acct), name = titleOf(state, object, id), company = accountName(acct) || name
  const blocks = [], sugs = []
  const sug = (field, value, e, why) => { const f = fieldOf(object, field) || { key: field, label: field === 'raya.health' ? 'Health' : field, type: 'text' }; sugs.push({ f, current: rec ? getPath(rec, field) : null, value, e, why }) }
  if (!ev.length) {
    blocks.push({ h: 'Not enough to go on', items: [{ t: `I found no emails or meetings with ${company} in the last 90 days. I can only read the fields on the record, so I stopped here.` }] })
    return { blocks, sugs }
  }
  const last = ev[0]
  if (sk.id === 'account-health') {
    const score = Math.min(92, 48 + ev.length * 11) // Demo data: score from how much recent, positive contact there is.
    blocks.push({ score, h: `Health ${score} of 100`, items: ev.slice(0, 3).map(e => ({ t: e.kind === 'meeting' ? 'Engaged in a live meeting and talked about growth.' : 'Replied within the week and named next steps.', e })) })
    blocks.push({ h: 'Renewal note', items: [{ t: `Renewal talk is open with ${company}. Confirm the budget owner before the contract value changes.`, e: last }] })
    sug('raya.health', score >= 70 ? 'Healthy' : 'Watch', last, `Score ${score} from 3 sourced reasons.`)
  } else if (sk.id === 'deal-review') {
    blocks.push({ h: 'Summary', items: [{ t: `${name} is moving. The buyer replied ${rel(last.at)}.`, e: last }] })
    blocks.push({ h: 'Risks', items: ev.slice(1, 3).map(e => ({ t: /weeks|lock|board/.test(e.quote) ? 'Timeline depends on a step the buyer controls.' : 'Only 1 person is driving this internally.', e })) })
    blocks.push({ h: 'MEDDPICC', items: [{ t: 'Champion: known. Economic buyer: partial. Paper process: missing.', e: ev[1] || last }] })
    blocks.push({ h: 'Next step', items: [{ t: 'Reply to the latest buyer request before your next call.', e: last }] })
    if (/weeks/.test(last.quote) && rec?.CloseDate) { const d = new Date(rec.CloseDate + 'T12:00:00'); d.setDate(d.getDate() + 14); sug('CloseDate', d.toISOString().slice(0, 10), last, 'The buyer moved the date.') }
    else sug('NextStep', 'Reply to: ' + last.quote.slice(0, 48), last, 'The buyer named the next action.')
  } else if (sk.id === 'cycle-check' && object === 'deal' && rec) {
    // Sales cycle check (22 Oct 2026): the deal's own numbers from cycle.js, then the latest buyer line as the reason to act.
    const cy = dealCycle(rec), base = cycleSummary(state).baseline
    blocks.push({ h: 'Where it stands', items: [{ t: `Open ${dayWord(cy.age)}${cy.estimated ? ' (from the first thing on record)' : ''}. Your usual to close is ${dayWord(base.median)}, from ${base.n} won deals.` }] })
    blocks.push({ h: 'This stage', items: [{ t: cy.usualStage == null ? `In ${rec.StageName} ${dayWord(cy.inStage)}. No usual for this stage yet.` : `In ${rec.StageName} ${dayWord(cy.inStage)}; usually ${dayWord(cy.usualStage)}.${cy.over > 0 ? ` ${dayWord(cy.over)} over.` : ' On pace.'}` }] })
    blocks.push({ h: 'On this pace', items: [{ t: `About ${dayWord(cy.expected)} in all, against ${dayWord(base.median)} usual.` }] })
    blocks.push({ h: 'What is holding it', items: [{ t: `The latest from ${company}: “${last.quote}”`, e: last }] })
  } else if (sk.output === 'email') {
    blocks.push({ email: true, h: `To ${last.from}`, items: [{ t: `Hi ${last.from.split(' ')[0]},\n\nThanks for this. You asked: "${last.quote}" Here is where we are, and what I propose next.\n\nBen` , e: last }] })
  } else if (sk.output === 'table') {
    blocks.push({ table: true, h: company, items: ev.map(e => ({ t: e.from, sub: e.kind === 'meeting' ? 'Spoke in a meeting' : 'Wrote by email', e })) })
  } else if (sk.output === 'fields') {
    blocks.push({ h: 'What I found', items: ev.slice(0, 2).map(e => ({ t: e.quote, e })) })
    sug(object === 'deal' ? 'NextStep' : 'raya.nextStep', 'Follow up on: ' + last.quote.slice(0, 48), last, 'Latest buyer message.')
  } else {
    blocks.push({ h: 'Context', items: [{ t: `Latest from ${company}.`, e: last }] })
    blocks.push({ h: 'Draft', items: ev.slice(0, 3).map(e => ({ t: `Address: ${e.quote}`, e })) })
  }
  return { blocks, sugs: sk.suggests ? sugs : [] }
}

// A company the request names: its full name, its website, or its first word ('Acme' for Acme Corp).
const companyIn = text => { const t = String(text).toLowerCase()
  return ACCOUNTS.find(a => t.includes(a.Name.toLowerCase()) || (a.Website && t.includes(a.Website)) || new RegExp('\\b' + a.Name.split(' ')[0].toLowerCase() + '\\b').test(t))?.Id || null }

// The record a request names: a company in the text, then its open deal when the skill runs on deals. Null when none is named.
export function recordFor(state, sk, text) {
  const acct = companyIn(text)
  if (!acct) return null
  const deal = sk.on.includes('deal') && recordsOf(state, 'deal').find(d => d.AccountId === acct && !d.IsClosed)
  if (deal) return { object: 'deal', id: deal.Id }
  return sk.on.includes('company') ? { object: 'company', id: acct } : deal ? { object: 'deal', id: deal.Id } : null
}

// Runs a skill on 1 record for chat or a teammate. by: who ran it, for the run history. Returns what the answer card needs.
export function runSkill(state, sk, rec, by) {
  const r = buildResult(state, sk, rec.object, rec.id)
  const acct = rec.object === 'company' ? rec.id : recordsOf(state, rec.object).find(x => x.Id === rec.id)?.AccountId
  const cost = evidenceOf(acct).length ? sk.credits : 1
  addRun({ id: 'r' + Date.now(), skill: sk.id, by, object: rec.object, recordId: rec.id, at: new Date().toISOString(), credits: cost })
  return { ...r, cost, title: titleOf(state, rec.object, rec.id) }
}
