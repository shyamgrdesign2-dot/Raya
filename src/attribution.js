/* Pipeline attribution (Proposed, 19 Oct 2026): what started each deal, shown as 'Started by' on the deal. The Reports page that grouped
   deals by it was removed the same day. Pure selectors over the store state: nothing is stored, so it is always current. Like insights.js, never imported by store.jsx.
   Credit rule (first touch): a deal is credited to the earliest thing Raya can show on its account, before the deal opened when the
   opened date is on file:
     1. A signal play email (draft.signal): the play and its signal.
     2. A sequence or outbound email sent to someone at the account: the sequence.
     3. A buyer signal on the account (data.js SIGNALS): the signal type.
     4. The CRM's LeadSource.
   Nothing found: 'No source on file'. The seed deals carry no opened date (CreatedDate), so for them Raya uses the earliest touch and
   says so on the deal. Every credit names its evidence, so it can be checked. */
import { SIGNALS } from './data'
import { accountIdOf, displayName, personById, sequenceById } from './model'

const T = iso => Date.parse(iso) || 0
const KIND_LABEL = { play: 'Signal play', sequence: 'Play', signal: 'Buyer signal', crm: 'CRM lead source', none: 'No source on file' }
const accountOfWho = whoId => { const p = personById(whoId); return p ? accountIdOf?.(p) || p.AccountId || null : null }
const openedAt = o => o.CreatedDate || null

// Every Raya touch on 1 account, oldest first.
function touchesOn(s, accountId) {
  const out = []
  for (const d of s.drafts || []) {
    if (d.status !== 'sent' || !d.sentAt) continue
    const acct = d.whatId || accountOfWho(d.whoId)
    if (acct !== accountId) continue
    if (d.signal) out.push({ kind: 'play', at: d.sentAt, label: (s.signalPlays || []).find(p => p.id === d.signal.playId)?.name || 'Signal play', detail: d.signal.text || d.signal.type, evidence: `Email to ${displayName(personById(d.whoId)) || 'a contact'}` })
    else if (d.sequenceId || d.runId) out.push({ kind: 'sequence', at: d.sentAt, label: sequenceById(s, d.sequenceId)?.name || 'Outbound run', detail: d.subject, evidence: `Email to ${displayName(personById(d.whoId)) || 'a contact'}` })
  }
  for (const e of s.enrollments || []) for (const x of (e.log || []).slice(1)) if (x.status === 'sent' && accountOfWho(e.whoId) === accountId)
    out.push({ kind: 'sequence', at: x.at, label: sequenceById(s, e.sequenceId)?.name || 'Sequence', detail: 'Later step', evidence: `Email to ${displayName(personById(e.whoId)) || 'a contact'}` })
  for (const g of SIGNALS) if (g.whatId === accountId && g.detectedAt) out.push({ kind: 'signal', at: g.detectedAt, label: g.type, detail: g.text, evidence: 'Signal on the company' })
  return out.sort((a, b) => T(a.at) - T(b.at))
}

export function sourceOf(s, o) {
  const opened = openedAt(o), list = touchesOn(s, o.AccountId).filter(t => !opened || T(t.at) <= T(opened))
  const first = list[0]
  if (first) return { ...first, kindLabel: KIND_LABEL[first.kind], basis: opened ? 'First touch before the deal opened.' : 'Earliest touch. No opened date on file.' }
  if (o.LeadSource) return { kind: 'crm', label: o.LeadSource, kindLabel: KIND_LABEL.crm, basis: 'From the CRM', evidence: 'LeadSource on the deal' }
  return { kind: 'none', label: KIND_LABEL.none, kindLabel: KIND_LABEL.none, basis: 'No touch found.' }
}
