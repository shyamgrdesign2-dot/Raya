import { openStageOf, roleOf, stageMeta } from './model'
import { filledKey } from './qualify'

/* Deal selectors shared by the brief, insights, review cards and the Deals page. Moved out of pages/Opportunities.jsx (23 Oct 2026,
   performance pass) so the shell can use them without loading that page; Opportunities.jsx re-exports them. */

export const probOf = o => stageMeta(o.StageName)?.DefaultProbability ?? 0
export const openRisks = o => !o.IsClosed ? (o.raya?.risks || []).filter(r => !r.resolved) : []
const roles = o => o.contactRoles || []

// Required fields to leave the current stage (Salesforce key fields). A closed deal reads the stage it reopens at.
// q_ keys (21 Oct 2026, docs/agentic-crm-vnext.md 3.4): a qualification element a person or the Auto dial stands behind (qualify.js).
// modes: state.qualifyModes. Callers without state read Auto rows as not filled yet.
export function missing(o, modes) {
  const has = { nextStep: !!o.NextStep?.trim(), contact: roles(o).length > 0, amount: o.Amount > 0, close: !!o.CloseDate, economic: roles(o).some(r => roleOf(r) === 'Economic Buyer'), decision: roles(o).some(r => roleOf(r) === 'Decision Maker') }
  return (stageMeta(openStageOf(o))?.raya?.need || []).filter(k => k.startsWith('q_') ? !filledKey(o, k.slice(2), modes) : !has[k])
}
