/* Sales cycle (22 Oct 2026, from a design partner call: "bring down your sales cycle by 20%"). Pure selectors over state, never stored,
   so a number always matches the deals behind it. The point is a baseline now, and a measured before and after later.

   Definitions (shown in the UI next to each number):
   - Days to close, a won deal: days from opened to Closed Won. Past deals (data.js PAST_OPPS) have days per stage only, so theirs is the
     sum of those days. Deals closed in Raya use raya.openedAt (or CreatedDate) to raya.closedAt.
   - Usual days in a stage: the median across won and lost past deals that passed through it.
   - Age, an open deal: days since opened. Opened is CreatedDate when the CRM gives it, else the first thing on record (estimated: the
     deal row says so).
   - Days in stage: since LastStageChangeDate.
   - Expected total: age, plus what is left of the usual for its stage, plus the usual for each stage still to go. With no opened date,
     the stages before this one count at their usual (the first record only shows when the deal reached this stage).
   - Raya era: deals that closed won after Raya was connected (raya.closedAt on the deal). The before and after comparison shows only
     with MIN_COMPARE of them, so 1 lucky deal never makes the pitch.
   All seed numbers are Demo data. */
import { PAST_OPPS, STAGES, CLOSED_WON } from './data'

const DAY = 864e5, MIN_COMPARE = 3
const t = iso => (iso ? Date.parse(iso) : NaN)
const days = (a, b) => Math.max(0, Math.round((t(b) - t(a)) / DAY))
const median = xs => { const s = [...xs].filter(x => x != null && !Number.isNaN(x)).sort((a, b) => a - b); if (!s.length) return null; const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2) }
const sum = o => Object.values(o || {}).reduce((a, b) => a + (b || 0), 0)

// Usual days per stage: { stage: { median, n } }, from past deals.
function stageUsual() {
  return Object.fromEntries(STAGES.map(st => { const xs = PAST_OPPS.map(h => h.raya?.stageDays?.[st]).filter(d => d != null); return [st, { median: median(xs), n: xs.length }] }))
}

// When a deal opened, and whether that date is the CRM's or estimated from its first record.
export function openedOf(o) {
  if (o.CreatedDate) return { at: o.CreatedDate, estimated: false }
  if (o.raya?.openedAt) return { at: o.raya.openedAt, estimated: false }
  const first = [o.LastStageChangeDate, ...(o.activity || []).map(a => a.CreatedDate || a.StartDateTime)].filter(Boolean).sort()[0]
  return first ? { at: first, estimated: true } : null
}

// 1 open deal: { age, inStage, usualStage, over, left, expected, estimated }.
export function dealCycle(o, now = new Date().toISOString()) {
  const usual = stageUsual(), op = openedOf(o)
  const age = op ? days(op.at, now) : null
  const inStage = o.LastStageChangeDate ? days(o.LastStageChangeDate, now) : null
  const u = usual[o.StageName]?.median ?? null
  const i = STAGES.indexOf(o.StageName), later = STAGES.slice(i + 1).map(st => usual[st]?.median || 0)
  // Earlier stages at their usual, for stages enough past deals passed through (Lead Staging was only seen on 2 lost deals).
  const before = op?.estimated ? STAGES.slice(0, Math.max(0, i)).map(st => usual[st]?.n >= MIN_COMPARE ? usual[st].median : 0).reduce((a, b) => a + b, 0) : 0
  const left = o.IsClosed ? 0 : Math.max(0, (u ?? 0) - (inStage ?? 0)) + later.reduce((a, b) => a + b, 0)
  return { age, inStage, usualStage: u, over: u != null && inStage != null ? inStage - u : null, left, expected: age != null ? before + age + left : null, estimated: !!op?.estimated }
}

// Days to close for won deals: past (sum of stage days) and Raya era (opened to closedAt).
function wonDays(s) {
  const past = PAST_OPPS.filter(h => h.IsWon).map(h => ({ name: h.Name, days: sum(h.raya?.stageDays), source: h.LeadSource || null, era: 'before' }))
  const raya = (s.opps || []).filter(o => o.IsWon && o.StageName === CLOSED_WON && o.raya?.closedAt).map(o => { const op = openedOf(o); return op ? { name: o.Name, days: days(op.at, o.raya.closedAt), source: o.LeadSource || null, era: 'raya' } : null }).filter(Boolean)
  return [...past, ...raya]
}

// The whole picture for the cycle view and the pitch.
export function cycleSummary(s, now = new Date().toISOString()) {
  const won = wonDays(s), before = won.filter(w => w.era === 'before'), after = won.filter(w => w.era === 'raya')
  const baseline = { median: median(before.map(w => w.days)), n: before.length, min: before.length ? Math.min(...before.map(w => w.days)) : null, max: before.length ? Math.max(...before.map(w => w.days)) : null }
  const raya = { median: median(after.map(w => w.days)), n: after.length }
  const ready = raya.n >= MIN_COMPARE && baseline.median
  const change = ready ? Math.round(((baseline.median - raya.median) / baseline.median) * 100) : null
  const usual = stageUsual()
  // Slowest: only stages with MIN_COMPARE past deals or more, so 2 odd deals never name it.
  const slowest = Object.entries(usual).filter(([, v]) => v.median != null && v.n >= MIN_COMPARE).sort((a, b) => b[1].median - a[1].median)[0] || null
  const open = (s.opps || []).filter(o => !o.IsClosed).map(o => ({ o, ...dealCycle(o, now) }))
  const behind = open.filter(d => d.over != null && d.over > 0).sort((a, b) => b.over - a.over)
  // By lead source: won deals' median days, where the source is known.
  const sources = [...new Set(won.map(w => w.source).filter(Boolean))]
  const bySource = sources.map(src => { const xs = won.filter(w => w.source === src).map(w => w.days); return { source: src, median: median(xs), n: xs.length } }).sort((a, b) => a.median - b.median)
  return { baseline, raya, ready, change, need: Math.max(0, MIN_COMPARE - raya.n), usual, slowest, open, behind, bySource }
}

export const dayWord = n => n == null ? 'unknown' : `${n} ${n === 1 ? 'day' : 'days'}`
