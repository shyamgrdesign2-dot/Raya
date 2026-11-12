// Call script (Proposed, 18 Oct 2026, after Rox's dialer script, 1O76ZwInJCc @ 12.33s to 17.88s): Why you, Why now (with Useful
// questions), Value prop, generated from the person's record, their account, its signals and open deals. Pure: data.js and model.js.
// No fact is invented. A section with nothing on file says so, and the questions ask instead of telling.
import { SIGNALS } from './data'
import { accountById, accountIdOf, companyOf, companyProfile, displayName, firstName, fmtCount, personById } from './model'
import { dayMonth } from './time'

const lc = t => t ? t.charAt(0).toLowerCase() + t.slice(1) : t
const stop = t => (t || '').trim().replace(/[.]+$/, '')

/* { whoId } to { name, first, title, company, email, phone, whyYou, whyNow, questions, value, sources }. Each list holds short lines.
   state: for open deals (state.opps) and the user's pitch line (state.pitch). */
export function callScript(state, whoId) {
  const p = personById(whoId)
  if (!p) return null
  const a = accountById(accountIdOf(p)), prof = companyProfile(p), co = companyOf(p) || prof.name || 'their company', r = a?.raya || {}
  const sources = new Set(['Person record'])
  const whyYou = []
  if (p.Title) whyYou.push(`${p.Title} at ${co}.`)
  if (p.raya?.fitReason) whyYou.push(`Fit: ${stop(p.raya.fitReason)}.`)
  if (p.raya?.stance && p.raya.stance !== 'Neutral') whyYou.push(`Stance on file: ${lc(p.raya.stance)}.`)
  if (!whyYou.length) whyYou.push('No title or fit note on file. Ask what they own today.')

  const whyNow = []
  const sig = SIGNALS.filter(x => x.whatId === prof.accountId)
  sig.forEach(x => { whyNow.push(`${x.type}: ${stop(x.text)} (${dayMonth(x.detectedAt)}).`); sources.add('Signals') })
  if (/^Yes/.test(r.cro || '') && !sig.some(x => x.type === 'Leadership change')) { whyNow.push(`${stop(r.cro)}.`); sources.add('Company research') }
  if (r.lastFunding && !sig.some(x => x.type === 'Funding')) { whyNow.push(`Last funding: ${r.lastFunding}.`); sources.add('Company research') }
  const open = (state?.opps || []).filter(o => o.AccountId === prof.accountId && !/^Closed/.test(o.StageName || ''))
  open.forEach(o => { whyNow.push(`Open deal: ${o.Name}, ${o.StageName}${o.NextStep ? `. Next step: ${stop(o.NextStep)}` : ''}.`); sources.add('CRM deals') })
  if (!whyNow.length) whyNow.push('No recent signal on file. Ask what changed for them this quarter.')

  const questions = []
  if (sig.some(x => x.type === 'Leadership change') || /^Yes/.test(r.cro || '')) questions.push('What is the new revenue leader changing first?')
  if (sig.some(x => x.type === 'Funding') || r.lastFunding) questions.push('How does the new funding change your sales hiring plan?')
  if (sig.some(x => x.type === 'Hiring' || x.type === 'Headcount')) questions.push('With the team growing, how do new reps learn your companies?')
  if (r.warehouse) { questions.push(`How does company data get from ${r.warehouse} to your reps today?`); sources.add('Company research') }
  if (prof.employees != null) questions.push(`At ${fmtCount(prof.employees)} people, who keeps the CRM up to date?`)
  questions.push('How does your team prep for calls and follow ups today?')

  const value = [stop(state?.pitch) + '.'].filter(x => x.length > 1)
  if (open.length) value.push(`Tie it to the open deal: ${open[0].NextStep ? lc(stop(open[0].NextStep)) : 'agree the next step'}.`)
  value.push('Ask for 30 minutes next week.')

  return { whoId, name: displayName(p), first: firstName(p), title: p.Title || '', company: co, email: p.Email || '', phone: p.Phone || p.MobilePhone || null,
    accountId: prof.accountId, whyYou, whyNow, questions: questions.slice(0, 4), value, sources: [...sources] }
}
