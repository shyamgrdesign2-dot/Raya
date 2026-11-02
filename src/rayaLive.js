/* Live mode (19 Oct 2026): the first journey on real data. The Mavis backend (mavis-backend, branch app/raya-web, `mavis raya
   serve` on 127.0.0.1:8020, reached at /raya through the Vite proxy) reads 1 test Google Calendar and Gmail, writes a meeting-prep
   brief with quoted sources, posts it to Slack with Approve, Edit and Reject, and serves the same brief and approval here.
   Every task, brief and approval carries a teammate id. Meeting prep belongs to Meeting Coordinator ('neel', teammates.js).
   When the API is not running, health() returns null and the brief page keeps its seed data. Nothing here writes to Google. */
const BASE = '/raya'
const json = { Accept: 'application/json' }

export async function health() {
  try { const r = await fetch(BASE + '/health', { headers: json }); if (!r.ok) return null; const j = await r.json(); return j?.status === 'ok' ? j : null } catch { return null }
}

// Newest first: [{ id, teammate_id, meeting: { title, start, link }, attendees: [{ email, name, threads: [n], questions, last_contact }],
// sources: [{ n, subject, from, from_me, date, quote, url }], text, edited_text, slack_ts, approval: { id, status, decided_by, decided_via, decided_at } }]
export async function briefs(teammateId = 'neel') {
  try { const r = await fetch(`${BASE}/briefs?teammate_id=${encodeURIComponent(teammateId)}`, { headers: json }); return r.ok ? await r.json() : null } catch { return null }
}

// decision: 'approve' | 'reject' | 'edit' (with text). Resolves { ok, approval } or { ok: false, status, detail }.
export async function decide(approvalId, decision, text) {
  try {
    const r = await fetch(`${BASE}/approvals/${encodeURIComponent(approvalId)}`, { method: 'POST', headers: { ...json, 'Content-Type': 'application/json' }, body: JSON.stringify({ decision, text }) })
    const j = await r.json().catch(() => ({}))
    return r.ok ? { ok: true, approval: j } : { ok: false, status: r.status, detail: j.detail || 'Failed' }
  } catch { return { ok: false, status: 0, detail: 'Raya API is not running' } }
}

export async function runPrep() {
  try { const r = await fetch(BASE + '/meeting-prep/run', { method: 'POST', headers: json }); const j = await r.json().catch(() => ({})); return r.ok ? { ok: true, result: j } : { ok: false, detail: j.detail || 'Failed' } } catch { return { ok: false, detail: 'Raya API is not running' } }
}

export const STATUS = { pending: ['Waiting for approval', 'paused'], approved: ['Approved', 'running'], edited: ['Approved with edits', 'running'], rejected: ['Rejected', 'cadence-bad'] }
export const via = a => a?.decided_via === 'slack' ? 'in Slack' : a?.decided_via === 'web' ? 'on the dashboard' : ''
