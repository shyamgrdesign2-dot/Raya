/* Email validation through mailguard (19 Oct 2026; github.com/mothivenkatesh/mailguard, run locally, reached at /mailguard through the
   Vite proxy). mailguard runs 9 checks (syntax, typo, disposable, role, free vs work, MX, catch-all, SMTP, reputation) and returns a
   0 to 100 score and a verdict: deliverable (80+), risky (50 to 79), undeliverable (under 50) or unknown. Raya calls it without the
   SMTP probe and catch-all check, so it never knocks on a recipient's mail server.
   state.verify: { status: 'on' | 'off', version, at, results: { [email]: { verdict, score, reason, typo, mx, disposable, role, at } } }.
   Results are kept 24 hours. When mailguard is not running, status is 'off' and the send check falls back to the verified flag on file.
   How the send check uses a verdict (deliverability.js): undeliverable is held. Risky with a typo suggestion is held (likely a wrong
   address). Other risky addresses send, with the reason shown. Deliverable sends. Unknown falls back to the verified flag. */
const BASE = '/mailguard'
const KEEP_MS = 24 * 3600 * 1000
const key = e => String(e || '').trim().toLowerCase()

export const verifyOf = s => ({ status: null, results: {}, ...(s.verify || {}) })
export const resultFor = (s, email) => verifyOf(s).results[key(email)] || null

// Addresses that need a check: pending drafts and people in active sequences, never checked or checked over 24 hours ago.
export function toCheck(s, emailOfWho) {
  const now = Date.now(), R = verifyOf(s).results
  const out = new Set()
  for (const d of s.drafts || []) if (d.status === 'pending' && d.toAddress) out.add(key(d.toAddress))
  for (const e of s.enrollments || []) if (['active', 'paused'].includes(e.status)) { const a = key(emailOfWho(e.whoId)); if (a) out.add(a) }
  return [...out].filter(a => !R[a] || now - Date.parse(R[a].at) > KEEP_MS)
}

export async function health() {
  try { const r = await fetch(BASE + '/health', { headers: { Accept: 'application/json' } }); if (!r.ok) return null; const j = await r.json(); return j?.status === 'ok' ? j : null } catch { return null }
}

// 1 bulk call. Returns { [email]: result } or null when mailguard is not reachable.
export async function check(emails) {
  if (!emails.length) return {}
  try {
    const r = await fetch(BASE + '/validate/bulk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ emails, concurrency: 20, check_smtp: false, check_catchall: false, timeout: 8 }) })
    if (!r.ok) return null
    const j = await r.json(), at = new Date().toISOString()
    return Object.fromEntries((j.results || []).map(x => [key(x.email), { verdict: x.verdict, score: x.score, reason: x.reason, typo: x.typo_suggestion || null, mx: x.mx_ok, disposable: !!x.disposable, role: !!x.role_based, at }]))
  } catch { return null }
}

export const VERDICT = { deliverable: ['Deliverable', 'running'], risky: ['Risky', 'paused'], undeliverable: ['Undeliverable', 'cadence-bad'], unknown: ['Unknown', ''] }
// The words the send check uses for a result. null: fine to send.
export function holdReason(v) {
  if (!v) return undefined
  if (v.verdict === 'undeliverable') return `Undeliverable, score ${v.score}. ${cap(v.reason)}.`
  if (v.verdict === 'risky' && v.typo) return `Likely a typo. Did you mean @${v.typo}? Held so it does not bounce.`
  if (v.verdict === 'deliverable' || v.verdict === 'risky') return null
  return undefined // unknown: no signal, the caller falls back
}
const cap = t => { const x = String(t || 'failed checks').replace(/→/g, 'to'); return x[0].toUpperCase() + x.slice(1) }
