/* Answers across the book of business (Proposed, 15 Oct 2026, after the Rox platform tour). Pure selectors over the store state.
   Every line carries its sources: the deal record, an email, a call, a meeting or an outside signal, each 1 click from the evidence.
   Nothing is stored: a chat answer keeps only its question kind and is worked out again on every render, so it stays current.
   Like brief.js, this reads Opportunities.jsx and is never imported by store.jsx. */
import { accountById, activityKind, activityText, activityTime, openStageOf, signalWhen, signalsFor, userName } from './model'
import { isToday, ymd, now, dayMonth, fmtDate } from './time'
import { movements, stalls } from './brief'
import { missing, openRisks, probOf } from './deals'
import { ICP, LEADS, NEED_LABEL, USER_IDS } from './data'
import { filterVisible } from './access'

const T = iso => Date.parse(iso) || 0
const money = n => '$' + (n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'M' : Math.round(n / 1e3) + 'K')
const dealSrc = o => ({ kind: 'deal', label: o.Name, to: '/opportunities/' + o.Id })
const KIND = { email: 'mail', call: 'call', event: 'meet', note: 'notes' }
// The newest call, email or meeting on a deal, as a source chip.
function lastTouchSrc(o) {
  const x = (o.activity || []).filter(a => ['email', 'call', 'event'].includes(activityKind(a))).sort((a, b) => T(activityTime(b)) - T(activityTime(a)))[0]
  return x ? { kind: KIND[activityKind(x)] || 'notes', label: `${activityText(x)} · ${dayMonth(activityTime(x))}`, to: '/opportunities/' + o.Id } : null
}
const riskSrcs = (o, r) => (r.evidence || []).map(e => ({ kind: e.kind === 'record' ? 'deal' : e.kind, label: e.text, to: '/opportunities/' + o.Id }))
const sigSrc = sig => ({ kind: 'signal', label: `${sig.type}: ${sig.text} (${signalWhen(sig)})`, to: '/accounts/' + sig.whatId + '?sig=' + sig.id })
// Record privacy (Proposed, 18 Oct 2026, SECfT2o7ixY): chat answers only read deals the signed-in user can see (access.js).
const open = s => filterVisible(s, s.opps || []).filter(o => !o.IsClosed)
const stake = o => (o.Amount || 0) * probOf(o) / 100
const pastDue = o => !o.IsClosed && o.CloseDate && o.CloseDate < ymd(now())

/* 'What changed across my accounts and what should I do?' Ranked by urgency, then by revenue at stake:
   1 risk the deal already carries, 2 a deal idle longer than its stage usually takes, 3 a buying-committee change outside,
   4 a close date in the past, 5 what moved since the last brief. 1 item per deal per kind, at most 6. */
export function changes(s, accountId = null) {
  const deals = open(s).filter(o => !accountId || o.AccountId === accountId)
  const out = []
  for (const o of deals) for (const r of openRisks(o)) out.push({ rank: 1, o, tag: 'Risk', title: `${o.Name}: ${r.title}`, why: r.why, action: o.NextStep?.trim() || 'Set a next step', sources: [dealSrc(o), ...riskSrcs(o, r)] })
  for (const x of stalls(s).stalled.filter(x => deals.includes(x.o))) {
    if (out.some(i => i.o === x.o)) continue
    out.push({ rank: 2, o: x.o, tag: 'Stalled', title: `${x.o.Name} has gone quiet`, why: `No activity for ${x.idle} days. Deals in ${openStageOf(x.o)} usually move in ${x.norm.avg}.`, action: x.o.NextStep?.trim() || 'Re-engage the champion', sources: [dealSrc(x.o), lastTouchSrc(x.o)].filter(Boolean) })
  }
  const accounts = [...new Set(deals.map(o => o.AccountId))]
  for (const id of accounts) for (const sig of signalsFor(id).filter(g => g.whoId || /leader|hire|role/i.test(g.type))) {
    const o = deals.find(d => d.AccountId === id)
    out.push({ rank: 3, o, tag: 'Buying committee', title: `${accountById(id)?.Name}: ${sig.text}`, why: `${sig.type}, ${signalWhen(sig)}. It can change who signs ${o.Name}.`, action: sig.nextStep || 'Send a note to the new leader', sources: [sigSrc(sig), dealSrc(o)] })
  }
  for (const o of deals.filter(pastDue)) if (!out.some(i => i.o === o && i.rank <= 2)) out.push({ rank: 4, o, tag: 'Past due', title: `${o.Name} is past its close date`, why: `Close date was ${fmtDate(o.CloseDate)}. It still counts in this quarter's forecast.`, action: 'Move the date with a reason, or close it', sources: [dealSrc(o)] })
  for (const m of movements(s).filter(m => deals.includes(m.o)).slice(0, 3)) if (!out.some(i => i.o === m.o)) out.push({ rank: 5, o: m.o, tag: 'Moved', title: `${m.o.Name}: ${m.text}`, why: `By ${m.by}, ${dayMonth(m.ts)}.`, action: 'Check the next step still fits', sources: [dealSrc(m.o)] })
  return out.sort((a, b) => a.rank - b.rank || stake(b.o) - stake(a.o)).slice(0, 6)
}

/* 'What are the biggest risks to the forecast this quarter?' Where the risk sits (by stage and by owner), which deals are exposed,
   the evidence for each and what to do. A deal is exposed when it carries an open risk, is stalled, is past due or misses a key field. */
export function forecastRisk(s) {
  const st = stalls(s).stalled
  const deals = open(s).map(o => {
    const why = [], sources = [dealSrc(o)]
    for (const r of openRisks(o)) { why.push(r.title); sources.push(...riskSrcs(o, r)) }
    const x = st.find(y => y.o.Id === o.Id); if (x) { why.push(`idle ${x.idle} days`); const t = lastTouchSrc(o); if (t && sources.length === 1) sources.push(t) }
    if (pastDue(o)) why.push('past its close date')
    const need = missing(o); if (need.length) why.push('missing ' + need.map(k => NEED_LABEL[k].toLowerCase()).join(', '))
    return { o, why, sources, stake: stake(o) }
  }).filter(d => d.why.length).sort((a, b) => b.stake - a.stake)
  const by = key => Object.values(deals.reduce((m, d) => { const k = key(d.o); (m[k] = m[k] || { name: k, n: 0, amount: 0 }); m[k].n++; m[k].amount += d.o.Amount || 0; return m }, {})).sort((a, b) => b.amount - a.amount)
  const total = deals.reduce((n, d) => n + (d.o.Amount || 0), 0), all = open(s).reduce((n, o) => n + (o.Amount || 0), 0)
  return { deals, total, all, byStage: by(o => openStageOf(o)), byOwner: by(o => userName(o.OwnerId)), money }
}

/* The weekly pipeline review as a report (Proposed, 18 Oct 2026, after Rox's "Weekly Pipeline Brief" KPI tiles, QcB8AyMTFzg @ 22.29s).
   4 tiles, each with its 1-line context, all counted from the same selectors as the answer below them. No targets, no benchmarks. */
export function weeklyReview(s) {
  const o = open(s), st = stalls(s).stalled, mv = movements(s), list = changes(s), exposed = forecastRisk(s)
  return {
    tiles: [
      { label: 'Open pipeline', value: money(o.reduce((n, x) => n + (x.Amount || 0), 0)), sub: `${o.length} open ${o.length === 1 ? 'deal' : 'deals'}` },
      { label: 'Needs you', value: String(list.length), sub: 'Ranked by urgency, then revenue', bad: list.length > 0 },
      { label: 'Stalled', value: String(st.length), sub: 'Idle past their stage norm', bad: st.length > 0 },
      { label: 'Moved', value: String(mv.length), sub: 'Logged since your last brief' },
    ],
    exposed: exposed.total, list,
  }
}

// 'What moved today?' Logged deal changes from today, newest first. Falls back to the brief window when today is quiet.
export function movedToday(s) {
  const all = movements(s), today = all.filter(m => isToday(m.ts))
  return { today: today.length > 0, list: (today.length ? today : all).slice(0, 6) }
}

// The team email: 1 line per exposed deal with its owner and the action. Never sent anywhere in the prototype.
export function teamEmail(s) {
  const r = forecastRisk(s)
  const lines = r.deals.slice(0, 5).map(d => `- ${d.o.Name} (${userName(d.o.OwnerId)}, ${money(d.o.Amount || 0)}): ${d.why.join('; ')}. Next: ${d.o.NextStep?.trim() || 'set a next step'}.`)
  return { subject: `Forecast risks: ${r.deals.length} ${r.deals.length === 1 ? 'deal' : 'deals'}, ${money(r.total)} exposed`, body: ['Team,', '', 'Here is where the forecast is exposed and what each deal needs this week.', '', ...lines, '', 'Reply on the deal thread if a next step is wrong.'].join('\n') }
}

/* Inbound routing (Proposed, after the Rox tour: 1 agent qualifies and routes inbound leads the moment they land). Inbound Responder's rule, shown
   with every lead: an existing account goes to its owner, 500 people or more to Alex (enterprise), 200 to 499 to Taylor (mid-market),
   under the ICP floor to nurture. Size unknown: Inbound Responder asks before routing. Web leads only (LeadSource 'Web'). */
export function routeInbound() {
  return LEADS.filter(l => l.LeadSource === 'Web').map(l => {
    const acc = l.raya?.accountId ? accountById(l.raya.accountId) : null, n = l.NumberOfEmployees
    const to = acc ? { who: userName(acc.OwnerId), why: `${acc.Name} is an existing account. Its owner takes it.` }
      : n == null ? { who: null, why: 'Company size unknown. Inbound Responder asks 1 question before routing.' }
      : n < ICP.minSize ? { who: null, why: `${n} people, under the ${ICP.minSize}-person ICP floor. Goes to nurture.` }
      : n >= 500 ? { who: userName(USER_IDS.alex), why: `${n} people. Enterprise.` } : { who: userName(USER_IDS.taylor), why: `${n} people. Mid-market.` }
    return { l, ...to, qualified: !!to.who }
  }).sort((a, b) => b.qualified - a.qualified)
}

export { money }
