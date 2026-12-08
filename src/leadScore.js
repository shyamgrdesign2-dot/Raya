/* Lead score (8 Dec 2026, docs/prd/selling.md §9 and agents/list-builder.md §1 to §7). 0 to 100, computed in code, no model:
     Fit         up to 50: company ICP fit, company size, the person's seniority. Unknown counts half.
     Engagement  up to 50: replies, meetings, an inbound form. Each event halves every 14 days; 30 days quiet costs 5 points.
   Every point is on a signed line and the lines sum exactly to the score. MQL ready at 60. Marking MQL is the person's call
   (lifecycle stage, with Undo); Raya never marks it and never moves a stage. Page and pricing views are not tracked yet, so
   they give no points. The weights are proposed defaults (RULES_VERSION), not tuned against won deals. */
import { ICP } from './data'
import { meetingRows } from './calendar'
import { employeesOf, icpFitOf, isContact } from './model'

export const RULES_VERSION = 'v1'
export const MQL_AT = 60
const HALF_LIFE_DAYS = 14
const DAY = 864e5

const SENIOR = /\b(chief|c[a-z]o|vp|vice president|head of|founder|president|owner)\b/i
const MID = /\b(director|manager|lead)\b/i

const line = (part, points, text, src) => ({ part, points, text, src })
const decay = (at, nowMs) => at ? Math.pow(0.5, Math.max(0, nowMs - Date.parse(at)) / DAY / HALF_LIFE_DAYS) : 1
const ago = (at, nowMs) => { const d = Math.max(0, Math.round((nowMs - Date.parse(at)) / DAY)); return d === 0 ? 'today' : d === 1 ? '1 day ago' : `${d} days ago` }

function fitLines(p) {
  const out = []
  if (isContact(p)) {
    const known = typeof p.raya?.fit === 'boolean'
    out.push(known ? line('fit', p.raya.fit ? 30 : 0, p.raya.fit ? 'Fits your ICP' : 'Outside your ICP', p.raya?.fitReason || 'Person record')
      : line('fit', 15, 'ICP fit unknown, counts half', 'No fit on record'))
  } else {
    const fit = icpFitOf(p)
    out.push(fit == null ? line('fit', 15, 'ICP fit unknown, counts half', 'No fit on record')
      : line('fit', Math.round(fit * 0.3), `ICP fit ${fit} of 100`, p.raya?.fitReason || 'Company record'))
  }
  const size = employeesOf(p)
  out.push(size == null ? line('fit', 5, 'Company size unknown, counts half', 'No headcount on record')
    : size >= ICP.minSize ? line('fit', 10, `${size.toLocaleString('en-US')} people, ${ICP.minSize} or more`, 'Company size')
      : line('fit', 0, `${size.toLocaleString('en-US')} people, under ${ICP.minSize}`, 'Company size'))
  const title = p.Title || ''
  out.push(!title ? line('fit', 5, 'Title unknown, counts half', 'No title on record')
    : SENIOR.test(title) ? line('fit', 10, `${title}, a buyer`, 'Title')
      : MID.test(title) ? line('fit', 5, `${title}, an influencer`, 'Title')
        : line('fit', 0, `${title}, not a buyer`, 'Title'))
  return out
}

function engagementLines(state, p, nowMs) {
  const out = [], times = []
  const replies = (state?.runs || []).flatMap(r => Array.isArray(r?.replies) ? r.replies : []).filter(x => x?.whoId === p.Id)
  const lastReply = replies.map(x => x.at).filter(Boolean).sort().pop()
  if (replies.length) {
    out.push(line('engagement', Math.round(20 * decay(lastReply, nowMs)), replies.length === 1 ? 'Replied to your email' : `Replied ${replies.length} times`,
      lastReply ? `Reply, ${ago(lastReply, nowMs)}` : 'Reply'))
    if (lastReply) times.push(lastReply)
  }
  const met = meetingRows(state).filter(m => (m.whoIds || []).includes(p.Id) && m.at && Date.parse(m.at) <= nowMs).map(m => m.at).sort().pop()
  const booked = !met && meetingRows(state).some(m => (m.whoIds || []).includes(p.Id))
  if (met) { out.push(line('engagement', Math.round(25 * decay(met, nowMs)), 'Met with you', `Meeting, ${ago(met, nowMs)}`)); times.push(met) }
  else if (booked) out.push(line('engagement', 20, 'Booked a meeting', 'Calendar'))
  if (p.LeadSource === 'Web') out.push(line('engagement', 15, 'Filled in your website form', 'Lead source'))
  if (!out.length) out.push(line('engagement', 0, 'No replies, meetings or forms yet', 'Email and calendar'))
  const last = times.sort().pop()
  if (last && nowMs - Date.parse(last) > 30 * DAY) out.push(line('engagement', -5, 'Quiet for 30 days or more', `Last touch ${ago(last, nowMs)}`))
  const sum = out.reduce((n, l) => n + l.points, 0)
  if (sum > 50) out.push(line('engagement', 50 - sum, 'Engagement capped at 50', 'Scoring rules'))
  if (sum < 0) out.push(line('engagement', -sum, 'Engagement floor at 0', 'Scoring rules'))
  return out
}

/* { score, fit, engagement, lines, mqlReady, marked, version, computedAt } for a person or a lead. Lines are signed and sum to score. */
export function leadScore(state, p, at = Date.now()) {
  if (!p) return null
  const fit = fitLines(p), engagement = engagementLines(state, p, at)
  const total = list => list.reduce((n, l) => n + l.points, 0)
  const score = total(fit) + total(engagement)
  return {
    score, fit: total(fit), engagement: total(engagement), lines: [...fit, ...engagement],
    mqlReady: score >= MQL_AT, marked: p.raya?.lifecycle === 'MQL' || p.raya?.lifecycle === 'SQL',
    version: RULES_VERSION, computedAt: new Date(at).toISOString(),
  }
}
