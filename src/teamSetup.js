/* The bridge between the team model (src/revops, headless) and the app's CRM data (11 Nov 2026). The only file that knows both.
   leadSubjects: the leads as the plain subjects conditions read ({ id, name, company, state, country, industry, employees }).
   Industry and size come from the lead, else from its account. A field neither holds stays empty, and a condition on it fails.
   dealTotals: closed-won and open amounts by deal owner for 1 period, from the deals' own close dates. Pure. */
import { LEADS } from './data'
import { accountById } from './model'
import { inPeriod } from './revops/periods'

const leadSubject = p => { const a = accountById(p.raya?.accountId)
  return { id: p.Id, name: p.Name, company: p.Company || a?.Name || '', state: p.State || '', country: p.Country || '', industry: p.Industry || a?.Industry || '', employees: p.NumberOfEmployees ?? a?.NumberOfEmployees ?? null } }
export const leadSubjects = () => LEADS.filter(p => !p.IsConverted).map(leadSubject)

// { [ownerId]: { won, open } } for deals whose close date is in the period.
export function dealTotals(state, period) {
  const out = {}
  for (const o of state.opps || []) { if (!o.OwnerId || !o.Amount || !inPeriod(o.CloseDate, period) || (o.IsClosed && !o.IsWon)) continue
    const x = out[o.OwnerId] || (out[o.OwnerId] = { won: 0, open: 0 }); x[o.IsWon ? 'won' : 'open'] += Number(o.Amount) }
  return out
}
