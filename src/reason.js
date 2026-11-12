/* Reasoning (11 Nov 2026, Mothi: "cover fully", then "be super strong in reasoning").
   DreamTeam's agents write an analysis beside each record. Raya's version of that has to stay true to Raya's rule: nothing is guessed.
   So a read here is not a paragraph a model wrote. It is a chain a person can check, in 3 layers:
     facts   what a record says. Each fact names the record it came from (an email, a meeting, a CRM field, a task) and its date.
     steps   what follows. Each step names its rule in plain words and the facts it used. No fact, no step.
     next    the 1 thing to do, with the reason and what it protects.
   On top: a headline (the conclusion in 1 line), a level (High: a person said it; Medium: inferred from activity; Low: nothing backs
   it) with its reason, and points (a checklist: what the buyer asked and whether the draft answers it, or what an email should cover).
   4 builders, 1 shape. dealInsight, draftInsight, personInsight and pipelineInsight all return
     { headline, tone, level, levelWhy, facts: [{ id, text, src, at }], steps: [{ text, rule, from }], points: [{ text, done, why }], next: { label, why } }
   Pure: no store, no page, no model. The same state gives the same read. */
import { chain } from './chain'
import { EMAIL_MESSAGES, MEETINGS, NEED_LABEL } from './data'
import { accountById, accountIdOf, activityDate, attendeesOf, displayName, firstName, openStageOf, personByEmail, personById, recipientOf, reviewSource, roleOf } from './model'
import { missing, openRisks, probOf } from './deals'
import { dealRead } from './context'
import { collectSignals, groundingOf } from './signals'
import { sendCheck } from './deliverability'
import { inboxThreads } from './inbox'
import { filterVisible } from './access'
import { revOf } from './admin'
import { dayDiff, fmtDate, now, rel, ymd } from './time'
import { fmtMoneyShort } from './locale'

const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const days = k => n(k, 'day')
const money = v => fmtMoneyShort(v || 0)
const LEVEL = { high: 'High confidence', medium: 'Medium confidence', low: 'Low confidence' }
export const levelLabel = l => LEVEL[l] || LEVEL.low
const visible = state => state?.user?.Id ? filterVisible(state, state.opps || []) : state?.opps || []
const lastMailFrom = email => !email ? null : EMAIL_MESSAGES.filter(m => m.Incoming && String(m.FromAddress).toLowerCase() === String(email).toLowerCase()).sort((a, b) => Date.parse(b.MessageDate) - Date.parse(a.MessageDate))[0] || null

/* ---------- A deal ---------- */
const STALL = 14, SOON = 14
export function dealInsight(state, o) {
  const c = chain(), read = dealRead(state, o), today = ymd(now())
  const acts = (o.activity || []).filter(x => activityDate(x)).sort((a, b) => activityDate(b).localeCompare(activityDate(a)))
  const last = acts.find(x => x.Status !== 'Not Started'), quiet = last ? dayDiff(activityDate(last)) : null
  const fStage = c.fact('stage', `Stage is ${openStageOf(o)}${o.Amount ? `, ${money(o.Amount)}` : ''}.`, 'CRM field', o.LastStageChangeDate)
  const fLast = last && c.fact('last', `Last activity: ${last.Subject || 'logged activity'}.`, 'CRM activity', activityDate(last))
  const toClose = o.CloseDate ? -dayDiff(o.CloseDate) : null
  const fClose = o.CloseDate && c.fact('close', `Close date is ${fmtDate(o.CloseDate)}, ${toClose >= 0 ? `${days(toClose)} away` : `${days(-toClose)} ago`}.`, 'CRM field')
  const risks = openRisks(o), fRisks = risks.map((r, i) => c.fact('risk' + i, `${r.title}. ${r.why || ''}`.trim(), (r.evidence || []).map(e => e.text).join(' · ') || 'Risk flag'))
  const roles = o.contactRoles || [], econ = roles.find(r => roleOf(r) === 'Economic Buyer')
  const fRoles = c.fact('roles', roles.length ? `${roles.length} ${roles.length === 1 ? 'person' : 'people'} on the deal: ${roles.map(r => `${displayName(personById(r.ContactId))} (${roleOf(r) || 'no role'})`).join(', ')}.` : 'No person is on the deal.', 'Contact roles')
  const pend = (state.reviewItems || []).filter(u => u.status === 'pending' && u.whatId === o.Id)
  // What a buyer wrote on this deal, and the field changes Raya drew from mail and meetings that still wait for you.
  const mail = EMAIL_MESSAGES.filter(m => m.Incoming && m.RelatedToId === o.Id).sort((a, b) => Date.parse(b.MessageDate) - Date.parse(a.MessageDate))[0]
  const fMail = mail && c.fact('mail', `${displayName(personByEmail(mail.FromAddress)) || mail.FromAddress} wrote: "${mail.TextBody}"`, 'Email', mail.MessageDate)
  const sugg = (state.crm?.suggestions || []).filter(u => u.status === 'pending' && u.object === 'deal' && u.recordId === o.Id)
  const fSugg = sugg.map((u, i) => c.fact('sugg' + i, `Raya suggests ${u.field === 'CloseDate' ? `close date ${fmtDate(u.value)}` : `${u.field}: ${u.value}`}${u.quote ? `, from "${u.quote}"` : ''}.`, u.source?.from ? `${u.source.kind === 'meeting' ? 'Meeting' : 'Email'} from ${u.source.from}` : 'Suggested update', u.source?.at))
  const fPend = pend.map((u, i) => { const s = reviewSource(u); return c.fact('said' + i, s.quote ? `${s.who} said: "${s.quote}"` : s.note, s.kind === 'email' ? 'Email' : `Meeting: ${s.title}`, s.at) })
  const miss = missing(o, state.qualifyModes), fMiss = miss.length ? c.fact('miss', `Not on record: ${miss.map(k => NEED_LABEL[k].toLowerCase()).join(', ')}.`, 'CRM fields') : null
  const tasks = (o.activity || []).filter(x => x.Status === 'Not Started' && !x.IsClosed), late = tasks.filter(t => t.ActivityDate && t.ActivityDate < today)
  const fLate = late.length ? c.fact('late', `${n(late.length, 'task')} overdue: ${late.map(t => t.Subject).join('; ')}.`, 'Tasks') : null

  if (quiet != null && quiet >= STALL) c.step(`Stalled. Nothing has happened in ${days(quiet)}.`, `No activity in ${STALL} days or more means stalled`, [fLast])
  const laterClose = pend.find(u => u.field === 'CloseDate' && o.CloseDate && u.value > o.CloseDate), laterSugg = sugg.find(u => u.field === 'CloseDate' && o.CloseDate && u.value > o.CloseDate)
  risks.forEach((r, i) => c.step(`${r.title}.`, (r.evidence || []).length ? `A risk flag with ${n(r.evidence.length, 'piece')} of evidence on record` : 'A risk flag on the deal', [fRisks[i], i === 0 ? fMail : null]))
  if (laterClose) c.step(`The close date will slip to ${fmtDate(laterClose.value)}.`, 'A buyer stated a later date than the CRM holds', [fClose, fPend[pend.indexOf(laterClose)]])
  else if (laterSugg) c.step(`The close date should move to ${fmtDate(laterSugg.value)}. The CRM is ${days(Math.round((Date.parse(laterSugg.value) - Date.parse(o.CloseDate)) / 864e5))} early.`, 'What the buyer wrote puts the date later than the CRM holds', [fClose, fSugg[sugg.indexOf(laterSugg)], fMail])
  else if (risks.length && toClose != null && toClose <= SOON) c.step(`The close date is at risk. It is ${toClose >= 0 ? `${days(toClose)} away` : 'past'} with a risk still open.`, `An open risk within ${SOON} days of close`, [fClose, fRisks[0]])
  if (roles.length === 1) c.step(`Single-threaded. If ${displayName(personById(roles[0].ContactId))} goes quiet, the deal does.`, 'Only 1 person on a deal is a risk', [fRoles])
  if (roles.length && !econ) c.step('No economic buyer is named, so nobody on record can sign.', 'A deal needs an economic buyer to close', [fRoles])
  if (fMiss) c.step(`It cannot leave ${openStageOf(o)} yet.`, 'Each stage has fields that must be filled first', [fMiss])
  if (fLate) c.step('Your own next step is overdue.', 'An open task past its date', [fLate])
  if (!c.steps.length) c.step('Nothing is wrong on record.', 'Recent activity, no open risk, key fields in', [fStage, fLast || fStage])

  const said = pend.some(u => reviewSource(u).quote) || !!fMail || sugg.some(u => u.quote), level = said ? 'high' : risks.some(r => (r.evidence || []).length) || last ? 'medium' : 'low'
  const levelWhy = said ? 'A buyer said it, in their own words.' : level === 'medium' ? 'Inferred from activity and risk flags. Nobody said it outright.' : 'No activity or quote is on record.'
  const task = late[0] || tasks[0]
  const waits = pend.length + sugg.length
  const next = waits ? { label: `Review ${n(waits, 'update')} drawn from the buyer's words`, why: 'The CRM is behind what the buyer said.' }
    : task ? { label: task.Subject, why: `${late.includes(task) ? `${days(dayDiff(task.ActivityDate))} late. ` : ''}It is the open task on this deal${o.Amount ? `, and ${money(o.Amount)} rides on it` : ''}.` }
    : o.NextStep ? { label: o.NextStep, why: 'It is the next step on record.' } : { label: 'Add a next step', why: 'The deal has none on record.' }
  return { headline: `${read.label}. ${read.why}`, tone: read.tone, level, levelWhy, facts: c.facts, steps: c.steps, points: [], next }
}

/* ---------- An email draft ---------- */
// What the buyer asked for: sentences of their email that ask, need or wait for something.
const ASK = /\?|\b(need|needs|needed|please|send|share|can you|could you|want|wants|require|requires|waiting|looking for)\b/i
const STOP = new Set(['about', 'after', 'again', 'their', 'there', 'these', 'those', 'would', 'could', 'should', 'please', 'needs', 'which', 'where', 'while', 'being', 'weeks', 'happy'])
const words = t => new Set(String(t || '').toLowerCase().match(/[a-z]{5,}/g)?.filter(w => !STOP.has(w)) || [])
const sentences = t => String(t || '').split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean)
export function draftInsight(state, d) {
  const c = chain(), to = recipientOf(d), p = to.person, g = groundingOf(d)
  const thread = d.threadId ? inboxThreads().find(t => t.id === d.threadId) : null
  const mail = lastMailFrom(to.email), theirs = thread?.incoming ? { text: thread.snippet, at: thread.at } : mail ? { text: mail.TextBody, at: mail.MessageDate } : null
  const fWho = c.fact('who', `${to.name}${to.title ? ` is ${to.title}` : ''}${to.company ? ` at ${to.company}` : ''}.`, 'Person record')
  if (p?.raya?.fitReason) c.fact('fit', `${p.raya.fit === false ? 'Not a fit' : 'Fit'}: ${p.raya.fitReason}.`, 'Person record')
  const fMail = theirs && c.fact('mail', `${to.first} wrote: "${theirs.text}"`, 'Email', theirs.at)
  const sent = (state.drafts || []).filter(x => x.status === 'sent' && x.id !== d.id && to.whoId && recipientOf(x).whoId === to.whoId)
  const fSent = c.fact('sent', sent.length ? `${n(sent.length, 'email')} already sent to ${to.first} from Raya.` : `No earlier email to ${to.first} from Raya.`, 'Sent drafts', sent[0]?.sentAt)
  const o = visible(state).find(x => !x.IsClosed && to.accountId && x.AccountId === to.accountId), read = o ? dealRead(state, o) : null
  const fDeal = o && c.fact('deal', `${o.Name}: ${openStageOf(o)}, ${money(o.Amount)}. ${read.label}.`, 'CRM deal')
  const rev = revOf(state), routed = rev.router.of(p.Id)
  if (routed) c.fact('route', `Routed to ${rev.label(routed.memberId) || 'a removed member'}${routed.ruleId ? ` by the rule "${rev.label(routed.ruleId) || 'since removed'}"` : ' as the fallback'}.`, 'Settings > Lead routing', routed.at)
  const used = (g?.signals || []).filter(s => s.use === 'line'), fSig = used.map((s, i) => c.fact('sig' + i, `${s.label}: ${s.text}`, s.source, null))
  const held = d.held || sendCheck(state, d), fHeld = held ? c.fact('held', `Send check: ${held}`, 'Deliverability check') : null

  // Points: what they asked, and whether the draft's words answer it. With no email from them, what the draft opens with.
  const asks = theirs ? sentences(theirs.text).filter(s => ASK.test(s)) : []
  const body = words(d.body + ' ' + d.subject)
  const points = asks.length ? asks.map(a => { const hit = [...words(a)].filter(w => body.has(w)); return { text: a, done: hit.length > 0, why: hit.length ? `The draft mentions ${hit.slice(0, 3).join(', ')}.` : 'The draft does not mention it.' } })
    : used.map(s => ({ text: `Opens with ${s.label.toLowerCase()}: ${s.text}`, done: true, why: `${s.source}${s.when ? ` · ${s.when}` : ''}` }))
  const answered = points.filter(x => x.done).length

  if (fMail && asks.length) c.step(answered === asks.length ? `The draft answers ${asks.length === 1 ? 'the ask' : `all ${asks.length} asks`} in ${to.first}'s email.` : `The draft answers ${answered} of ${n(asks.length, 'ask')}. Check the rest before you send.`, 'Each ask in their email is matched against the words of the draft', [fMail])
  else if (fMail) c.step(`${to.first}'s last email asks for nothing. This is a follow-up, not an answer.`, 'No sentence in their email asks or needs something', [fMail])
  if (!fMail && !sent.length) c.step('This is a first touch. They have not heard from you through Raya.', 'No email in either direction is on record', [fSent])
  if (!fMail && sent.length) c.step(`${to.first} has not replied to ${n(sent.length, 'email')}. This one should say something new.`, 'Sent mail with no reply on record', [fSent])
  if (fSig.length) c.step(`It is personal: ${n(fSig.length, 'line')} come from a signal about ${to.company || to.first}.`, 'A line in the draft matches a signal Raya read', fSig)
  else if (!fMail) c.step('It is the plain template. Nothing in it is specific to this person.', 'No signal was found to write from', [fWho])
  if (fDeal && read.tone !== 'match') c.step(`The deal behind it is not healthy: ${read.label.toLowerCase()}. The email should move that.`, 'The open deal on this company has a read', [fDeal])
  if (fHeld) c.step('It will not send as it stands.', 'The send check fails', [fHeld])

  const level = fHeld ? 'low' : fMail && asks.length && answered === asks.length ? 'high' : fMail || fSig.length ? 'medium' : 'low'
  const levelWhy = fHeld ? 'The send check fails, so approving sends nothing.' : level === 'high' ? 'It answers what the buyer wrote, in the buyer\'s own terms.' : level === 'medium' ? (fMail ? 'It replies to their email, but not every ask is matched.' : 'It is written from a signal, not from anything they said.') : 'Nothing they said or did backs this email.'
  const headline = [fMail ? `${to.first} wrote ${rel(theirs.at)}` : sent.length ? `${to.first} has not replied to ${n(sent.length, 'email')}` : `${to.first} has not heard from you`,
    asks.length ? `the draft answers ${answered} of ${asks.length}` : fSig.length ? `the draft opens with ${used[0].label.toLowerCase()}` : 'the draft is the plain template'].join('. ').replace(/\. (\w)/, (m, ch) => '. ' + ch.toUpperCase()) + '.'
  const next = fHeld ? { label: `Fix first: ${String(held).replace(/\.$/, '')}`, why: 'Approve sends nothing until this is fixed.' }
    : asks.length && answered < asks.length ? { label: 'Edit the draft', why: `${n(asks.length - answered, 'ask')} from ${to.first} ${asks.length - answered === 1 ? 'is' : 'are'} not answered.` }
    : level === 'low' ? { label: 'Edit before you send', why: 'It reads like a template. A specific first line gets replies.' } : { label: 'Approve and send', why: 'The checks pass.' }
  return { headline, tone: level === 'high' ? 'match' : level === 'medium' ? 'gaps' : 'risk', level, levelWhy, facts: c.facts, steps: c.steps, points, next, thread: theirs ? [{ who: to.name, at: theirs.at, text: theirs.text }] : [] }
}

/* ---------- A person or a lead ---------- */
export function personInsight(state, p) {
  const c = chain(), a = accountById(accountIdOf(p)), first = firstName(p), co = a?.Name || p.Company || ''
  const fit = p.raya?.fit ?? (a?.raya?.icp ?? null), why = p.raya?.fitReason || (a?.raya?.icp ? `${co} is in your ICP` : '')
  const fFit = fit != null || why ? c.fact('fit', `${fit === false ? 'Not a fit' : 'Fit'}${why ? `: ${why}` : ''}.`, 'Person record') : null
  const fRole = c.fact('role', `${p.Title || 'No title on record'}${co ? ` at ${co}` : ''}${p.raya?.stance ? `. Stance: ${p.raya.stance}` : ''}.`, 'Person record')
  const fCo = a && c.fact('co', [a.Industry, a.NumberOfEmployees && `${a.NumberOfEmployees.toLocaleString('en-US')} people`, a.raya?.lastFunding, a.raya?.warehouse && `runs ${a.raya.warehouse}`].filter(Boolean).join(', ') + '.', 'Company record')
  const fCro = a?.raya?.cro && c.fact('cro', `Revenue leader: ${a.raya.cro}.`, 'Company record')
  const mailIn = p.Email ? EMAIL_MESSAGES.filter(m => m.Incoming && String(m.FromAddress).toLowerCase() === p.Email.toLowerCase()) : []
  const sent = (state.drafts || []).filter(x => x.status === 'sent' && recipientOf(x).whoId === p.Id)
  const met = (state.meetings || MEETINGS).filter(e => attendeesOf(e).includes(p.Id)), past = met.filter(e => Date.parse(e.StartDateTime) < Date.now()), ahead = met.filter(e => Date.parse(e.StartDateTime) >= Date.now())
  const fTouch = c.fact('touch', `${n(mailIn.length, 'email')} from ${first}, ${n(sent.length, 'email')} sent from Raya, ${n(past.length, 'meeting')} held${ahead.length ? `, ${ahead.length} ahead` : ''}.`, 'Email and calendar')
  const last = mailIn.sort((x, y) => Date.parse(y.MessageDate) - Date.parse(x.MessageDate))[0]
  const fSaid = last && c.fact('said', `${first} wrote: "${last.TextBody}"`, 'Email', last.MessageDate)
  const fReach = c.fact('reach', p.Email ? `Email on file${p.raya?.emailVerified === false ? ', not verified' : p.raya?.emailVerified ? ', verified' : ''}.` : 'No email on file.', 'Person record')
  const sig = collectSignals(state, { whoId: p.Id, accountId: a?.Id }).filter(s => !['deal', 'activity', 'email'].includes(s.kind)), fSig = sig.slice(0, 4).map((s, i) => c.fact('sig' + i, `${s.label}: ${s.text}`, s.source, null))
  const o = visible(state).find(x => !x.IsClosed && a && x.AccountId === a.Id), role = o && (o.contactRoles || []).find(r => r.ContactId === p.Id)
  const fDeal = o && c.fact('deal', `${o.Name}: ${openStageOf(o)}, ${money(o.Amount)}${role ? `. ${first} is ${roleOf(role) || 'on it with no role'}` : `. ${first} is not on it`}.`, 'CRM deal')

  if (fFit) c.step(fit === false ? `${first} is the wrong person to sell to.` : `${first} is worth your time.`, 'Fit comes from the title and the company, not from a score', [fFit, fRole])
  if (fCro || fCo) c.step(`${co} has the shape you sell to.`, 'The company record matches your ICP fields', [fCo, fCro])
  c.step(mailIn.length || past.length ? `Warm. ${first} has written or met with you.` : sent.length ? `Cold so far. ${n(sent.length, 'email')} out, nothing back.` : `Untouched. Nobody has reached out to ${first}.`, 'Counted from mail and meetings on record', [fTouch])
  if (fSig.length) c.step(`There is a reason to write now: ${sig[0].label.toLowerCase()}.`, 'A recent signal is the best opening line', [fSig[0]])
  if (!p.Email || p.raya?.emailVerified === false) c.step('An email will not reach them as things stand.', 'No address, or one that is not verified', [fReach])
  if (o && !role) c.step(`${first} should be on ${o.Name}.`, 'An open deal at their company does not list them', [fDeal])

  const level = fSaid ? 'high' : fit != null && (fSig.length || fTouch) ? 'medium' : 'low'
  const levelWhy = fSaid ? `${first} has written to you. That is on record.` : level === 'medium' ? 'From the person and company records. They have not said anything yet.' : 'Little is on record about this person.'
  const points = fSaid ? sentences(last.TextBody).filter(s => ASK.test(s)).map(s => ({ text: s, done: false, why: 'From their last email.' })) : sig.filter(s => s.line).slice(0, 3).map(s => ({ text: s.text, done: false, why: `${s.label} · ${s.source}` }))
  const cannot = !p.Email || p.raya?.emailVerified === false
  const next = fit === false ? { label: 'Skip this person', why: why || 'Not a fit.', kind: 'skip' } : cannot ? { label: 'Find a verified email', why: 'Raya holds no address it can send to.', kind: 'fix' }
    : { label: `Email ${first}`, why: fSaid ? 'They wrote last. The reply is yours.' : fSig.length ? `Open with the ${sig[0].label.toLowerCase()}.` : 'A first note, in your voice.', kind: 'email' }
  const headline = [fit === false ? 'Not a fit' : fit ? 'A fit' : 'Fit unknown', mailIn.length || past.length ? 'warm' : sent.length ? 'no reply yet' : 'not contacted', fSig.length ? `reason to write: ${sig[0].label.toLowerCase()}` : 'no signal'].join(', ') + '.'
  return { headline, tone: fit === false ? 'risk' : level === 'low' ? 'gaps' : 'match', level, levelWhy, facts: c.facts, steps: c.steps, points, next, company: a, deal: o || null }
}

/* ---------- The pipeline ---------- */
const COMMIT = 70
export function pipelineInsight(state) {
  const c = chain(), open = visible(state).filter(o => !o.IsClosed), total = v => v.reduce((k, o) => k + (o.Amount || 0), 0)
  const reads = new Map(open.map(o => [o.Id, dealRead(state, o)]))
  const risky = open.filter(o => ['risk', 'stalled'].includes(reads.get(o.Id).tone)).sort((x, y) => (y.Amount || 0) - (x.Amount || 0))
  const commit = open.filter(o => probOf(o) >= COMMIT), both = commit.filter(o => risky.includes(o))
  const gaps = open.filter(o => missing(o, state.qualifyModes).length), ahead = open.filter(o => reads.get(o.Id).tone === 'ahead')
  const weighted = Math.round(open.reduce((k, o) => k + (o.Amount || 0) * probOf(o) / 100, 0))
  // A verdict is only fair when every owner of an open deal has a quota. A quota for some of them would flatter the number.
  const owners = [...new Set(open.map(o => o.OwnerId).filter(Boolean))], cov = revOf(state).quotas.coverage(owners, now()), quota = cov.amount
  const fOpen = c.fact('open', `${n(open.length, 'open deal')}, ${money(total(open))}. Weighted by stage: ${money(weighted)}.`, 'CRM deals')
  const fRisk = c.fact('risk', risky.length ? `${n(risky.length, 'deal')} at risk or stalled, ${money(total(risky))}: ${risky.map(o => o.Name.split(',')[0]).join(', ')}.` : 'No deal is at risk or stalled.', 'Risk flags and activity')
  const fCommit = c.fact('commit', commit.length ? `${n(commit.length, 'deal')} at ${COMMIT}% stage probability or more, ${money(total(commit))}.` : `No deal is at ${COMMIT}% stage probability or more.`, 'CRM stage')
  const fGaps = gaps.length ? c.fact('gaps', `${n(gaps.length, 'deal')} with fields missing for the next stage, ${money(total(gaps))}.`, 'CRM fields') : null
  const fAhead = ahead.length ? c.fact('ahead', `${n(ahead.length, 'deal')} where a buyer stated a later stage than the CRM holds.`, 'Email and meetings') : null
  const fQuota = c.fact('quota', quota ? `Quota on record for all ${n(owners.length, 'deal owner')}: ${money(quota)}.` : `A quota is set for ${cov.covered} of ${n(owners.length, 'deal owner')}.`, 'Settings > Quotas')

  if (quota) c.step(weighted >= quota ? `On track. Weighted pipeline covers the quota ${(weighted / quota).toFixed(1)} times.` : `Behind. Weighted pipeline is ${money(quota - weighted)} short of quota.`, 'Weighted pipeline against the quota on record', [fOpen, fQuota])
  else c.step(`No on-track call. ${cov.covered} of ${n(owners.length, 'deal owner')} ${cov.covered === 1 ? 'has' : 'have'} a quota.`, 'A verdict needs a quota for every person who owns an open deal', [fQuota])
  if (risky.length) c.step(`${Math.round(total(risky) / (total(open) || 1) * 100)}% of open pipeline by amount sits in deals that are at risk or stalled.`, 'Amount at risk over open amount', [fOpen, fRisk])
  if (both.length) c.step(`${n(both.length, 'commit deal')} ${both.length === 1 ? 'is' : 'are'} also at risk. The commit number is softer than it looks.`, 'A deal in commit with an open risk', [fCommit, fRisk])
  if (fGaps) c.step('Some deals cannot move a stage until fields are filled.', 'Each stage has required fields', [fGaps])
  if (fAhead) c.step('The CRM is behind the buyers. Approving those updates raises the forecast.', 'A stated stage waits in Review', [fAhead])

  const taskOf = o => (o.activity || []).filter(x => x.Status === 'Not Started' && !x.IsClosed).sort((x, y) => (x.ActivityDate || '').localeCompare(y.ActivityDate || ''))[0]
  const watch = risky.slice(0, 3).map(o => ({ id: o.Id, text: `${o.Name.split(',')[0]}: ${reads.get(o.Id).why}`, amount: o.Amount || 0 }))
  const actions = [...ahead, ...risky].filter((o, i, all) => all.indexOf(o) === i).slice(0, 3).map(o => { const t = taskOf(o), r = reads.get(o.Id)
    return { id: o.Id, text: r.tone === 'ahead' ? `Approve the stage update on ${o.Name.split(',')[0]}` : t ? `${t.Subject} (${o.Name.split(',')[0]})` : o.NextStep ? `${o.NextStep} (${o.Name.split(',')[0]})` : `Add a next step on ${o.Name.split(',')[0]}`, why: `${r.tone === 'ahead' ? 'Moves' : 'Protects'} ${money(o.Amount)}` } })
  const group = (key, title, list, line) => ({ key, title, n: list.length, amount: total(list), line, deals: list.map(o => ({ id: o.Id, name: o.Name, amount: o.Amount || 0, why: reads.get(o.Id).why })) })
  const blockers = Object.entries(risky.reduce((m, o) => { const k = reads.get(o.Id).tone === 'stalled' ? 'no activity' : (openRisks(o)[0]?.title || 'A risk'); m[k] = (m[k] || 0) + 1; return m }, {})).map(([k, v]) => `${k} (${v})`).join(', ')
  const groups = [group('risk', 'At-risk deals', risky, risky.length ? `Blockers: ${blockers}.` : 'None.'),
    group('commit', 'Committed deals', commit, commit.length ? `${COMMIT}% stage probability or more.${both.length ? ` ${both.length} also on the at-risk list.` : ' None on the at-risk list.'}` : 'None yet.'),
    group('gaps', 'Qualification gaps', gaps, gaps.length ? `Missing: ${[...new Set(gaps.flatMap(o => missing(o, state.qualifyModes)).map(k => NEED_LABEL[k].toLowerCase()))].join(', ')}.` : 'None.')]
  const headline = `Pipeline at ${money(total(open))}: ${n(risky.length, 'deal')} at risk (${money(total(risky))}), ${commit.length} committed (${money(total(commit))})${both.length ? ` with ${both.length} overlapping` : ''}. ${n(gaps.length, 'deal')} with gaps (${money(total(gaps))}). ${n(actions.length, 'action')} queued.`
  return { headline, tone: risky.length ? 'risk' : 'match', level: 'medium', levelWhy: 'Worked out from CRM fields, risk flags and activity dates. Stage probability is the CRM default, not a prediction.', facts: c.facts, steps: c.steps, points: [], next: actions[0] ? { label: actions[0].text, why: actions[0].why + '.' } : { label: 'Nothing queued', why: 'No deal is at risk.' }, watch, actions, groups, quota, weighted, total: total(open) }
}
