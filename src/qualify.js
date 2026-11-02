/* Qualification from evidence and the autonomy dial (Proposed, 21 Oct 2026, docs/agentic-crm-vnext.md 3.1, 3.2, 3.4). Pure module.
   1 row per MEDDPICC element on a deal. Raya never writes a value it has no source for.
   States: 'backed' (value + source, the rep accepted it), 'auto' (Raya filled it on Auto, undo on the deal), 'rep' (the rep kept their own
   entry over the evidence), 'conflict' (rep entry and evidence disagree), 'suggested' (waiting for the rep), 'missing' (nothing heard).
   Decisions live on the deal: o.raya.qualify[key] = { status: 'accepted' | 'dismissed' | 'kept' | 'undone', at, by }.
   The dial lives in state.qualifyModes[key] = 'off' | 'suggest' | 'auto'. Default 'suggest'. It covers Raya-owned fields only:
   CRM fields keep the 15 Oct 2026 rule, every write needs approval (admin.js). */
import { QUALIFY, QUALIFY_SEED, QUALIFY_TRACK } from './data/qualify'

export const MODES = [['off', 'Off'], ['suggest', 'Suggest'], ['auto', 'Auto']]
export const MODE_HELP = { off: 'Raya does not fill it.', suggest: 'Raya suggests, a person accepts.', auto: 'Raya fills it and logs it. Undo on the deal.' }
// The bar Auto has to clear. A product choice, not a measured threshold (docs/agentic-crm-vnext.md section 7).
const AUTO_MIN = 10, AUTO_RATE = 0.9

export const modeOf = (modes, key) => modes?.[key] || 'suggest'
export const trackOf = key => QUALIFY_TRACK[key] || { accepted: 0, total: 0 }
// Can this element be set to Auto? { ok, why }: why says what is left when it cannot.
export function autoReady(key) {
  const t = trackOf(key), rate = t.total ? t.accepted / t.total : 0
  if (t.total < AUTO_MIN) return { ok: false, why: `${AUTO_MIN - t.total} more decisions before Auto` }
  if (rate < AUTO_RATE) return { ok: false, why: `Needs ${Math.round(AUTO_RATE * 100)}% accepted for Auto` }
  return { ok: true, why: 'Ready for Auto' }
}

function rowOf(o, q, modes) {
  const ev = QUALIFY_SEED[o.Id]?.[q.key], d = o.raya?.qualify?.[q.key], mode = modeOf(modes, q.key)
  const base = { ...q, ev, d, mode }
  if (d?.status === 'kept' && ev?.rep) return { ...base, state: 'rep', value: ev.rep }
  if (!ev) return { ...base, state: 'missing' }
  if (d?.status === 'accepted' || (ev.backed && !d)) return { ...base, state: 'backed', value: ev.value }
  if (mode === 'off') return { ...base, state: 'missing' }
  if (d?.status === 'dismissed' || d?.status === 'undone') return { ...base, state: 'missing', dismissed: true }
  if (ev.rep && ev.rep !== ev.value) return { ...base, state: 'conflict', value: ev.value }
  if (mode === 'auto') return { ...base, state: 'auto', value: ev.value }
  return { ...base, state: 'suggested', value: ev.value }
}
export const rowsOf = (o, modes) => QUALIFY.map(q => rowOf(o, q, modes))
// Counts toward stage rules and the summary: a value a person or the dial stands behind.
const isFilled = r => r.state === 'backed' || r.state === 'auto' || r.state === 'rep'
export const filledKey = (o, key, modes) => isFilled(rowOf(o, QUALIFY.find(q => q.key === key), modes))

export function summaryOf(rows) {
  const filled = rows.filter(isFilled).length, need = rows.filter(r => r.state === 'conflict' || r.state === 'suggested').length
  const conflict = rows.filter(r => r.state === 'conflict').length
  return { filled, need, conflict, total: rows.length }
}
