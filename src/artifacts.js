/* Artifacts (10 Nov 2026, Mothi: "add artifacts for reporting, scorecard which are shareable with limited access control for ex: only
   within org can see or access artifact"; capability reference: Lyzr Open Cowork's Artifacts area, lyzr.ai/open-cowork).
   An artifact is something Raya produced that people keep and share: a published brief or report, and a scorecard.
   They live where published reports already did, state.published[id], so the brief's Publish and this page are 1 list:
     { title, kind, audience, people?: [userId], at, byId, data? }
   Access has 3 levels and no public link:
     me      only the owner
     people  the owner and the named people
     org     anyone signed in who is on this workspace's roster. Nobody outside it, and nobody signed out.
   'workspace' is the old name for org (components/Report.jsx) and reads as org.
   Pure: no store, no page. The page and the tests ask accessOf. */
import { roster, userName } from './admin'
import { ACCOUNTS, CONTACTS, MEETINGS, NEEDS, PAST_OPPS, STAGES } from './data'
import { appFor, missingNeeds } from './connect'
import { openRisks, probOf } from './deals'
import { fmtMoneyShort } from './locale'
import { capture, hashOf } from './record'
import { filterVisible } from './access'

const ACCESS = [
  { id: 'me', label: 'Only you', sub: 'Nobody else can open it.' },
  { id: 'people', label: 'Named people', sub: 'You and the people you pick.' },
  { id: 'org', label: 'Everyone in your org', sub: 'Anyone signed in to this workspace. Nobody outside it.' },
]
/* Sharing, Google Drive's way (10 Nov 2026, Mothi: "design share component exactly like google drive"):
     people         [{ id, role }]  the people added by name
     general        'restricted' (only people added) or 'org' (anyone in the workspace), with orgRole
     roles          viewer (open it) and editor (open it and refresh its data). Only the owner shares, renames or deletes.
   audience stays on the artifact as the 1-word level (me, people, org), worked out from the two above. */
export const ROLES = [['viewer', 'Viewer'], ['editor', 'Editor']]
export const peopleOf = a => (a.people || []).map(x => typeof x === 'string' ? { id: x, role: 'viewer' } : x)
export const generalOf = a => levelOf(a) === 'org' ? 'org' : 'restricted'
// The stored fields for a sharing choice, so every writer saves the same shape.
export const sharePatch = (people, general, orgRole = 'viewer') => ({ v: ARTIFACT_VERSION, people, audience: general === 'org' ? 'org' : people.length ? 'people' : 'me', orgRole: general === 'org' ? orgRole : undefined })
const KINDS = { scorecard: 'Scorecard', brief: 'Brief', report: 'Report', page: 'Page' }
export const kindLabel = k => KINDS[k] || 'Report'
export const levelOf = a => a.audience === 'workspace' ? 'org' : ACCESS.some(x => x.id === a.audience) ? a.audience : 'me'
export const accessLabel = a => ACCESS.find(x => x.id === levelOf(a)).label

/* Format version (after deepseek-harness's session log versions): 1 integer on every artifact. An artifact saved by a newer build
   is refused with a reason, never half-read. One with no version is version 1. Bump this when the stored shape changes, and add
   the step that upgrades the older shape on read.
   2 (10 Nov 2026): people is [{ id, role }]. Version 1 held user ids only; they read as viewers.
   3 (10 Nov 2026): a page keeps its input, its record and its past records (record.js). An older page has none: it opens as before,
     and Replay asks for 1 refresh first. */
export const ARTIFACT_VERSION = 3
export const artifactOf = (state, id) => { const a = (state.published || {})[id]; return a ? { id, v: 1, ...a, people: peopleOf(a) } : null }
// What happened to it, newest last: made, shared, refreshed. Who and when only: attribution, not content.
export const logged = (a, what, byId, at = new Date().toISOString()) => [...(a.log || []), { what, byId: byId || null, at }].slice(-20)
export const artifactsOf = state => Object.keys(state.published || {}).map(id => artifactOf(state, id)).sort((x, y) => String(y.at).localeCompare(String(x.at)))

/* Can this person open it, and if not, why. viewer: { userId, signedIn }, by default the person using the app.
   Reasons: 'signin' (signed out), 'outside' (not on the roster), 'private' (only the owner), 'not-named' (named people, not 1 of them). */
export function accessOf(state, a, viewer = { userId: state.user?.Id, signedIn: !!state.session }) {
  if (!a) return { ok: false, why: 'missing' }
  if ((a.v || 1) > ARTIFACT_VERSION) return { ok: false, why: 'newer' }
  if (!viewer.signedIn || !viewer.userId) return { ok: false, why: 'signin' }
  if (!roster(state).some(u => u.Id === viewer.userId)) return { ok: false, why: 'outside' }
  if (a.byId === viewer.userId) return { ok: true, why: 'owner', role: 'owner' }
  // A person added by name keeps their own role, even when the org can open it too.
  const named = peopleOf(a).find(x => x.id === viewer.userId), level = levelOf(a)
  if (named) return { ok: true, why: 'named', role: named.role === 'editor' || (level === 'org' && a.orgRole === 'editor') ? 'editor' : 'viewer' }
  if (level === 'org') return { ok: true, why: 'org', role: a.orgRole === 'editor' ? 'editor' : 'viewer' }
  return { ok: false, why: level === 'people' ? 'not-named' : 'private' }
}
export const WHY = {
  signin: 'Sign in to open this. It is shared inside 1 workspace only.',
  outside: 'This is shared inside another workspace. Ask its owner to add you there.',
  private: 'Only its owner can open this. Ask them to share it with you.',
  'not-named': 'It is shared with named people, and you are not 1 of them. Ask its owner.',
  missing: 'It was deleted, or the link is wrong.',
  newer: 'It was saved by a newer version of Raya. Reload the page to get that version.',
}
// Who can open it, in words, for the list and the share dialog.
export function audienceLine(state, a) {
  const level = levelOf(a), n = roster(state).length
  if (level === 'org') return `${n} ${n === 1 ? 'person' : 'people'} in your org`
  if (level === 'people') return [userName(state, a.byId), ...peopleOf(a).map(x => userName(state, x.id))].join(', ')
  return userName(state, a.byId)
}

/* Pipeline scorecard: 6 numbers from the open deals, each with the rule it used and where to check it. A snapshot: it is saved with
   the artifact and does not move afterwards, so everyone who opens it sees the same numbers. Nothing here is estimated. */
export function pipelineScorecard(state, at = new Date().toISOString()) {
  const open = (state.opps || []).filter(o => !o.IsClosed), n = open.length
  const sum = list => list.reduce((t, o) => t + (Number(o.Amount) || 0), 0)
  const today = at.slice(0, 10)
  const noStep = open.filter(o => !String(o.NextStep || '').trim()), late = open.filter(o => o.CloseDate && o.CloseDate < today), risky = open.filter(o => openRisks(o).length)
  const pct = k => n ? Math.round(k / n * 100) + '%' : 'None'
  return { at, deals: n, rows: [
    { key: 'open', label: 'Open pipeline', value: fmtMoneyShort(sum(open)), note: `${n} open ${n === 1 ? 'deal' : 'deals'}, amounts added up.`, to: '/pipeline' },
    { key: 'weighted', label: 'Weighted pipeline', value: fmtMoneyShort(open.reduce((t, o) => t + (Number(o.Amount) || 0) * probOf(o) / 100, 0)), note: 'Each amount times its stage probability.', to: '/pipeline' },
    { key: 'risk', label: 'Deals with an open risk', value: `${risky.length} of ${n}`, note: `${fmtMoneyShort(sum(risky))} at risk. A risk Raya flagged and nobody resolved.`, to: '/pipeline', tone: risky.length ? 'warn' : '' },
    { key: 'step', label: 'Deals with a next step', value: pct(n - noStep.length), note: `${noStep.length} ${noStep.length === 1 ? 'deal has' : 'deals have'} none.`, to: '/pipeline', tone: noStep.length ? 'warn' : '' },
    { key: 'late', label: 'Close date in the past', value: `${late.length} of ${n}`, note: 'Open deals whose close date has gone by.', to: '/pipeline', tone: late.length ? 'warn' : '' },
    { key: 'top', label: 'Largest open deal', value: n ? fmtMoneyShort(Math.max(...open.map(o => Number(o.Amount) || 0))) : 'None', note: n ? [...open].sort((x, y) => (y.Amount || 0) - (x.Amount || 0))[0].Name : 'No open deals.', to: n ? '/crm/deals/' + [...open].sort((x, y) => (y.Amount || 0) - (x.Amount || 0))[0].Id : '/pipeline' },
  ] }
}
// Where a published report lives, so the artifact can open the real thing.
export const sourcePath = a => a.kind === 'brief' ? '/brief' : null
// The card's type word and icon: the recipe's for a page, else the kind's.
export const typeOf = a => a.kind === 'page' && RECIPES[a.recipe] ? { label: RECIPES[a.recipe].type, icon: RECIPES[a.recipe].icon } : { label: kindLabel(a.kind), icon: a.kind === 'scorecard' ? 'metrics' : 'file' }
// The HTML to draw for any artifact: the page itself, a scorecard's rows as a page, or 1 line for a published report.
export const htmlOf = a => a.html || (a.kind === 'scorecard' && a.data ? `<h1>${esc(a.title)}</h1><div class="tiles">${a.data.rows.slice(0, 3).map(r => tile(r.label, r.value, r.note)).join('')}</div><h2>All rows</h2>${table(['Measure', 'Value', 'Rule'], a.data.rows.map(r => [r.label, r.value, r.note]), [1])}` : `<h1>${esc(a.title)}</h1><p class="lead">${esc(kindLabel(a.kind))}, as it was when published.</p>`)

/* ---------- Pages from a conversation (10 Nov 2026, Mothi: "think of it like html iframe which claude creates") ----------
   The whole chain, 1 link at a time:
     conversation  You ask in chat. A prompt that matches a recipe gets a page back, saved as an artifact, private to you.
     connectors    Each recipe names what it needs to read (CRM, calendar). The apps it read are saved on the artifact.
     artifact      A page of HTML that Raya wrote from the data. It is shown in a sandboxed frame: no scripts, no access to the app.
     refresh       The recipe can run again. Manual, daily or weekly. A missing connector blocks it and says which app to reconnect.
     sharing       The same 3 levels as every artifact. People see the page as the owner's data produced it.
   Stored on the artifact: { kind: 'page', recipe, args, source: { chatId, prompt }, connectors: [{ need, app }],
     refresh: { policy, lastAt, runs }, data, html }. html is the body only; the frame adds the stylesheet from today's tokens. */
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const tile = (label, value, note) => `<div class="tile"><span class="k">${esc(label)}</span><b>${esc(value)}</b>${note ? `<span class="n">${esc(note)}</span>` : ''}</div>`
// nums: the column indexes that hold numbers; they sit right, words sit left.
const table = (head, rows, nums = []) => rows.length ? `<div class="scroll"><table><thead><tr>${head.map((h, i) => `<th${nums.includes(i) ? ' class="num"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${nums.includes(i) ? ' class="num"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="none">Nothing to show.</p>'
const sum = list => list.reduce((t, o) => t + (Number(o.Amount) || 0), 0)

// What the dashboards read. A deal row and a closed-deal row carry only what a chart or its filter needs.
const total = list => list.reduce((t, x) => t + x.amount, 0)
const INBOUND_SOURCES = ['Web', 'Referral']
// A category's colour: the first 3 names, in A to Z order, take series tones 1 to 3; any after that share the quiet tone 0.
// A to Z, not biggest first, so a name keeps its colour when the numbers or a filter change.
const tonesOf = names => Object.fromEntries([...new Set(names)].sort().map((n, i) => [n, i < 3 ? i + 1 : 0]))
const legendOf = tones => Object.entries(tones).map(([name, tone]) => ({ name, tone }))
const BAND_TONE = { Commit: 1, 'Best case': 2, Pipeline: 3 }
const bandOf = prob => prob >= 70 ? 'Commit' : prob >= 40 ? 'Best case' : 'Pipeline'
const dealRows = (state, nowMs = state.clock ?? Date.now()) => (state.opps || []).filter(o => !o.IsClosed).map(o => ({ name: o.Name, source: o.LeadSource || 'Unknown', owner: userName(state, o.OwnerId), stage: o.StageName, amount: Number(o.Amount) || 0, prob: probOf(o),
  days: o.LastStageChangeDate ? Math.max(0, Math.round((nowMs - Date.parse(o.LastStageChangeDate)) / 864e5)) : null, noStep: !String(o.NextStep || '').trim(), next: o.NextStep || '', risk: openRisks(o).length > 0, riskTitle: openRisks(o)[0]?.title || '' }))
// Closed deals. The seed has 5, with days per stage and no amounts (data.js PAST_OPPS), so win rate and cycle come from these and money does not.
const pastRows = () => PAST_OPPS.map(o => ({ name: o.Name, source: o.LeadSource || 'Unknown', won: !!o.IsWon, stageDays: o.raya?.stageDays || {}, cycle: Object.values(o.raya?.stageDays || {}).reduce((t, n) => t + n, 0) }))
// An agent kind's running counts, added up across its jobs: prospects, touches sent, replies, meetings.
const countsOf = (state, kind) => (state.agents || []).filter(a => a.kind === kind).reduce((t, a) => ({ prospects: t.prospects + (a.counts?.prospects || 0), sent: t.sent + (a.counts?.sent || 0), replies: t.replies + (a.counts?.replies || 0), meetings: t.meetings + (a.counts?.meetings || 0), jobs: t.jobs + 1 }), { prospects: 0, sent: 0, replies: 0, meetings: 0, jobs: 0 })

/* Chart builders. Each returns 1 chart of the spec components/Charts.jsx draws. */
const one = (label, tone = 1) => [{ key: 'v', label, tone }]
// A grid of 2 categories. rowOrder keeps stages in pipeline order; columns go A to Z.
const heatOf = (id, title, sub, rows, rowKey, colKey, val, fmt, rowOrder) => {
  const rs = (rowOrder || [...new Set(rows.map(rowKey))]).filter(r => rows.some(x => rowKey(x) === r)), found = [...new Set(rows.map(colKey))]
  // Stages read in pipeline order; any other column set reads A to Z. More than 4 columns takes the full row.
  const cs = found.every(c => STAGES.includes(c)) ? STAGES.filter(c => found.includes(c)) : found.sort()
  return { id, title, sub, kind: 'heat', fmt, wide: cs.length > 4, cols: cs, rows: rs.map(r => ({ name: r, cells: cs.map(c => rows.filter(x => rowKey(x) === r && colKey(x) === c).reduce((t, x) => t + val(x), 0)) })) }
}
// 1 dot per deal: amount up the side, another measure along the bottom, coloured by a category.
const dotsOf = (id, title, sub, deals, xKey, x, tones, by) => ({ id, title, sub, kind: 'scatter', x, y: { label: 'Amount', fmt: 'money' }, legend: legendOf(tones),
  rows: deals.filter(d => d[xKey] != null).map(d => ({ name: d.name, x: d[xKey], y: d.amount, tone: tones[by(d)] ?? 0, tip: `${by(d)}. ${d.stage}` })) })
const stageBars = (id, deals) => ({ id, title: 'Open pipeline by stage', kind: 'cols', fmt: 'money', rows: STAGES.map(st => ({ name: st, v: total(deals.filter(x => x.stage === st)), tip: `${deals.filter(x => x.stage === st).length} deals` })).filter(x => x.v), series: one('Open pipeline') })

// A funnel is ranked bars on 1 baseline, each step with its share of the first. steps: [[label, countKey]].
function funnelView(d, steps, sentLabel, dealsLabel) {
  const c = d.counts, top = c[steps[0][1]], pct = k => top ? Math.round(c[k] / top * 100) : 0
  return { tiles: [{ label: steps[0][0], value: top, note: `${c.jobs} ${c.jobs === 1 ? 'job' : 'jobs'} running` }, { label: 'Reply rate', value: top ? pct('replies') + '%' : 'No data yet', note: `${c.replies} of ${top}` }, { label: 'Meeting rate', value: top ? pct('meetings') + '%' : 'No data yet', note: `${c.meetings} of ${top}` }, { label: sentLabel, value: c.sent, note: top ? (c.sent / top).toFixed(1).replace(/\.0$/, '') + ' for each' : '' }],
    charts: [{ id: 'funnel', title: 'From first contact to a meeting', sub: 'Each bar is a count. Hover for its share of the first step.', fmt: 'n', rows: steps.map(([label, k], i) => ({ name: label, v: c[k], tip: i ? `${pct(k)}% of ${steps[0][0].toLowerCase()}` : 'The start' })), series: one('Count') },
      { id: 'steps', title: 'Kept at each step', sub: 'Share of the step before.', kind: 'cols', fmt: 'pct', rows: steps.slice(1).map(([label, k], i) => ({ name: label, v: c[steps[i][1]] ? Math.round(c[k] / c[steps[i][1]] * 100) : 0, tip: `${c[k]} of ${c[steps[i][1]]}` })), series: one('Kept', 2) },
      { id: 'deals', title: dealsLabel, sub: 'By amount.', fmt: 'money', rows: [...d.deals].sort((x, y) => y.amount - x.amount).map(x => ({ name: x.name, v: x.amount, tip: x.stage })), series: one('Amount') },
      stageBars('stages', d.deals)] }
}
// The still page of a dashboard: its tiles, then each chart as plain bars (an SVG rect per bar) or a table. No script, no style
// attribute. Used for the card preview and the download, so an artifact looks like itself before you open it.
const FMT_STILL = { money: fmtMoneyShort, n: v => String(v), pct: v => v + '%', days: v => v + (v === 1 ? ' day' : ' days') }
function stillChart(c) {
  const fmt = FMT_STILL[c.fmt] || FMT_STILL.n
  if (!(c.rows || []).length) return '<p class="none">Nothing to show yet.</p>'
  if (c.kind === 'rows') return table(c.head, c.rows, c.nums)
  if (c.kind === 'heat') return table(['', ...c.cols], c.rows.map(r => [r.name, ...r.cells.map(v => v ? fmt(v) : '')]), c.cols.map((_, i) => i + 1))
  if (c.kind === 'scatter') return table(['', c.x.label, c.y.label], c.rows.map(r => [r.name, (FMT_STILL[c.x.fmt] || FMT_STILL.n)(r.x), (FMT_STILL[c.y.fmt] || FMT_STILL.n)(r.y)]), [1, 2])
  const keys = c.series.map(x => x.key), sumOf = r => keys.reduce((t, k) => t + (Number(r[k]) || 0), 0), max = Math.max(1, ...c.rows.map(sumOf))
  return `<div class="bars">${c.rows.map(r => { let x = 0
    const rects = c.series.map(sr => { const w = Math.round((Number(r[sr.key]) || 0) / max * 1000) / 10, tone = c.mark ? (r.name === c.mark ? 1 : 0) : keys.length === 1 && r.tone != null ? r.tone : sr.tone, at = x; x += w; return w ? `<rect class="t${tone}" x="${at}" y="0" width="${w}" height="10"></rect>` : '' }).join('')
    return `<div class="bar"><span class="bn">${esc(r.name)}</span><svg class="bs" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="${esc(r.name)}: ${esc(keys.map(k => fmt(r[k] || 0)).join(', '))}">${rects}</svg><b class="bv">${esc(keys.map(k => fmt(r[k] || 0)).join(' / '))}</b></div>` }).join('')}</div>`
}
const stillOf = (title, v) => `<h1>${esc(title)}</h1><div class="tiles">${v.tiles.map(t => tile(t.label, t.value, t.note)).join('')}</div>${v.charts.map(c => `<h2>${esc(c.title)}</h2>${(c.series || []).length > 1 ? `<p class="lead">${esc(c.series.map(x => x.label).join(' / '))}</p>` : ''}${stillChart(c)}`).join('')}`

/* 11 recipes. Every artifact is a dashboard (10 Nov 2026, Mothi: "make it extremely high data viz", "for each artifact"). The first
   6 began as pages of tiles and tables; the last 5 follow Aurasell's dashboards. Each reads only what is in Raya's data: nothing is
   predicted, and where the data is missing the dashboard says so. */
export const RECIPES = {
  pipeline: {
    title: () => 'Pipeline health', type: 'Dashboard', icon: 'metrics', needs: ['crm'], ask: 'Show me pipeline health',
    read(state) {
      const rows = dealRows(state)
      return { deals: rows.length, open: total(rows), weighted: rows.reduce((t, x) => t + x.amount * x.prob / 100, 0), rows,
        stages: STAGES.map(st => ({ stage: st, n: rows.filter(x => x.stage === st).length, amount: total(rows.filter(x => x.stage === st)) })).filter(x => x.n),
        risks: rows.filter(x => x.risk).map(x => ({ name: x.name, amount: x.amount, risk: x.riskTitle })) }
    },
    view(d) {
      const rows = d.rows || [], tones = tonesOf(rows.map(x => x.source))
      return { tiles: [{ label: 'Open pipeline', value: fmtMoneyShort(d.open), note: `${d.deals} open deals` }, { label: 'Weighted', value: fmtMoneyShort(d.weighted), note: 'Amount times stage probability' }, { label: 'Deals with an open risk', value: `${d.risks.length} of ${d.deals}`, note: fmtMoneyShort(d.risks.reduce((t, r) => t + r.amount, 0)) + ' at risk' }],
        charts: [{ id: 'stage', title: 'Open pipeline by stage', kind: 'cols', fmt: 'money', rows: d.stages.map(x => ({ name: x.stage, v: x.amount, tip: `${x.n} ${x.n === 1 ? 'deal' : 'deals'}` })), series: one('Open pipeline') },
          heatOf('grid', 'Where the deals sit', 'Open deals by stage and lead source.', rows, x => x.stage, x => x.source, () => 1, 'n', STAGES),
          dotsOf('stuck', 'Big and stuck', 'Each dot is a deal. Up is bigger, right is longer in its stage.', rows, 'days', { label: 'Days in the current stage', fmt: 'n' }, tones, x => x.source),
          { id: 'risk', title: 'Amount at risk by deal', fmt: 'money', rows: [...d.risks].sort((x, y) => y.amount - x.amount).map(r => ({ name: r.name, v: r.amount, tip: r.risk })), series: one('At risk', 3) }] }
    },
    html: d => stillOf('Pipeline health', RECIPES.pipeline.view(d)),
  },
  account: {
    title: (state, args) => `Account brief: ${ACCOUNTS.find(a => a.Id === args.accountId)?.Name || 'Company'}`, type: 'Dashboard', icon: 'building', needs: ['crm', 'calendar'], ask: 'Make an account brief for Acme Corp',
    read(state, args) {
      const acc = ACCOUNTS.find(a => a.Id === args.accountId) || {}, open = (state.opps || []).filter(o => o.AccountId === args.accountId && !o.IsClosed)
      return { name: acc.Name, industry: acc.Industry || '', open: sum(open),
        deals: open.map(o => ({ name: o.Name, stage: o.StageName, amount: Number(o.Amount) || 0, prob: probOf(o), next: o.NextStep || 'No next step', risk: openRisks(o)[0]?.title || '', roles: (o.contactRoles || []).length })),
        people: CONTACTS.filter(c => c.AccountId === args.accountId).map(c => ({ name: c.Name, title: c.Title || '' })),
        meetings: (state.meetings || MEETINGS).filter(m => m.WhatId === args.accountId).map(m => ({ title: m.Subject || 'Meeting' })) }
    },
    view: d => ({ tiles: [{ label: 'Open pipeline', value: fmtMoneyShort(d.open), note: `${d.deals.length} open ${d.deals.length === 1 ? 'deal' : 'deals'}` }, { label: 'People we know', value: d.people.length, note: d.industry }, { label: 'Open risks', value: d.deals.filter(x => x.risk).length }, { label: 'Meetings', value: d.meetings.length }],
      charts: [{ id: 'deals', title: 'Open deals by amount', fmt: 'money', rows: [...d.deals].sort((x, y) => y.amount - x.amount).map(x => ({ name: x.name, v: x.amount, tip: `${x.stage}. Next: ${x.next}` })), series: one('Amount') },
        { id: 'weighted', title: 'Amount and weighted amount', sub: 'Weighted is the amount times its stage probability.', kind: 'cols', fmt: 'money', rows: d.deals.flatMap(x => [{ name: 'Amount', v: x.amount, tone: 1, tip: x.name }, { name: 'Weighted', v: Math.round(x.amount * (x.prob ?? 0) / 100), tone: 2, tip: `${x.prob ?? 0}% at ${x.stage}` }]), series: one('Amount') },
        { id: 'next', title: 'Deals, risks and next steps', kind: 'rows', wide: true, head: ['Deal', 'Stage', 'Amount', 'Open risk', 'Next step'], nums: [2], rows: d.deals.map(x => [x.name, x.stage, fmtMoneyShort(x.amount), x.risk || 'None', x.next]) },
        { id: 'people', title: 'People', kind: 'rows', head: ['Name', 'Title'], rows: d.people.map(x => [x.name, x.title]) },
        { id: 'meetings', title: 'Meetings', kind: 'rows', head: ['Meeting'], rows: d.meetings.map(x => [x.title]) }] }),
    html: d => stillOf(`Account brief: ${d.name || 'Company'}`, RECIPES.account.view(d)),
  },
  forecast: {
    title: () => 'Forecast by confidence', type: 'Dashboard', icon: 'metrics', needs: ['crm'], ask: 'Build a forecast page',
    read(state) {
      const open = dealRows(state), bands = ['Commit', 'Best case', 'Pipeline'].map(b => { const l = open.filter(o => bandOf(o.prob) === b); return { band: b, n: l.length, amount: total(l), weighted: l.reduce((t, o) => t + o.amount * o.prob / 100, 0) } })
      return { deals: open.length, bands, rows: [...open].sort((x, y) => y.prob - x.prob || y.amount - x.amount).map(o => ({ name: o.name, band: bandOf(o.prob), stage: o.stage, prob: o.prob, amount: o.amount, close: '' })) }
    },
    view: d => ({ tiles: d.bands.map(b => ({ label: b.band, value: fmtMoneyShort(b.amount), note: `${b.n} ${b.n === 1 ? 'deal' : 'deals'}, ${fmtMoneyShort(b.weighted)} weighted` })),
      charts: [{ id: 'bands', title: 'Pipeline by confidence', sub: '70% and up is Commit, 40% to 69% is Best case, the rest is Pipeline.', kind: 'cols', fmt: 'money', legend: legendOf(BAND_TONE), rows: d.bands.map(b => ({ name: b.band, v: b.amount, tone: BAND_TONE[b.band], tip: `${b.n} ${b.n === 1 ? 'deal' : 'deals'}` })), series: one('Amount') },
        { id: 'odds', title: 'Size against odds', sub: 'Each dot is a deal. Up is bigger, right is more likely.', kind: 'scatter', x: { label: 'Stage probability', fmt: 'pct' }, y: { label: 'Amount', fmt: 'money' }, legend: legendOf(BAND_TONE), rows: d.rows.map(r => ({ name: r.name, x: r.prob, y: r.amount, tone: BAND_TONE[r.band], tip: `${r.band}. ${r.stage}` })) },
        { id: 'weighted', title: 'Weighted amount by deal', sub: 'What each deal adds to the forecast.', fmt: 'money', legend: legendOf(BAND_TONE), rows: [...d.rows].map(r => ({ name: r.name, v: Math.round(r.amount * r.prob / 100), tone: BAND_TONE[r.band], tip: `${fmtMoneyShort(r.amount)} at ${r.prob}%` })).sort((x, y) => y.v - x.v), series: one('Weighted') },
        heatOf('grid', 'Deals by band and stage', 'How many deals sit where.', d.rows, x => x.band, x => x.stage, () => 1, 'n', ['Commit', 'Best case', 'Pipeline'])] }),
    html: d => stillOf('Forecast by confidence', RECIPES.forecast.view(d)),
  },
  risks: {
    title: () => 'Deal risk review', type: 'Dashboard', icon: 'warn', needs: ['crm'], ask: 'Write a deal risk review',
    read(state) {
      const open = (state.opps || []).filter(o => !o.IsClosed), risky = open.filter(o => openRisks(o).length)
      return { deals: open.length, atRisk: sum(risky), total: sum(open), rows: risky.flatMap(o => openRisks(o).map(r => ({ name: o.Name, amount: Number(o.Amount) || 0, stage: o.StageName, owner: userName(state, o.OwnerId), risk: r.title, why: r.why || '', next: o.NextStep || 'No next step' }))) }
    },
    view(d) {
      const deals = [...new Map(d.rows.map(r => [r.name, r])).values()], safe = Math.max(0, (d.total ?? d.atRisk) - d.atRisk)
      return { tiles: [{ label: 'Open risks', value: d.rows.length, note: `across ${deals.length} of ${d.deals} open deals` }, { label: 'Amount at risk', value: fmtMoneyShort(d.atRisk), note: d.total ? `${Math.round(d.atRisk / d.total * 100)}% of open pipeline` : '' }, { label: 'Not at risk', value: fmtMoneyShort(safe) }],
        charts: [{ id: 'amount', title: 'Amount at risk by deal', fmt: 'money', rows: [...deals].sort((x, y) => y.amount - x.amount).map(r => ({ name: r.name, v: r.amount, tip: r.risk })), series: one('At risk', 3) },
          { id: 'share', title: 'Pipeline at risk', sub: 'Open pipeline, split by whether a risk is open.', kind: 'cols', fmt: 'money', legend: [{ name: 'At risk', tone: 3 }, { name: 'Not at risk', tone: 1 }], rows: [{ name: 'At risk', v: d.atRisk, tone: 3 }, { name: 'Not at risk', v: safe, tone: 1 }], series: one('Amount') },
          heatOf('grid', 'Risks by stage and rep', 'Where the open risks sit.', d.rows.filter(r => r.stage), r => r.stage, r => r.owner, () => 1, 'n', STAGES),
          { id: 'list', title: 'Each risk, and the next step on the deal', kind: 'rows', wide: true, head: ['Deal', 'Amount', 'Risk', 'Why Raya flagged it', 'Next step'], nums: [1], rows: d.rows.map(r => [r.name, fmtMoneyShort(r.amount), r.risk, r.why, r.next]) }] }
    },
    html: d => stillOf('Deal risk review', RECIPES.risks.view(d)),
  },
  promises: {
    title: () => 'Promises from meetings', type: 'Dashboard', icon: 'checklist', needs: ['calendar'], ask: 'List the promises we made in meetings',
    read(state) {
      const rows = (state.meetings || MEETINGS).filter(m => m.raya?.followUp?.lines?.length).flatMap(m => m.raya.followUp.lines.map(l => ({ meeting: m.Subject, company: ACCOUNTS.find(a => a.Id === m.WhatId)?.Name || '', promise: l, next: m.raya.followUp.next || '' })))
      return { meetings: new Set(rows.map(r => r.meeting)).size, rows }
    },
    view(d) {
      const by = k => Object.entries(d.rows.reduce((t, r) => ({ ...t, [r[k] || 'Unknown']: (t[r[k] || 'Unknown'] || 0) + 1 }), {})).sort((x, y) => y[1] - x[1])
      return { tiles: [{ label: 'Promises', value: d.rows.length }, { label: 'Meetings', value: d.meetings }, { label: 'Companies', value: by('company').length }],
        charts: [{ id: 'meeting', title: 'Promises by meeting', fmt: 'n', rows: by('meeting').map(([name, v]) => ({ name, v })), series: one('Promises') },
          { id: 'company', title: 'Promises by company', kind: 'cols', fmt: 'n', rows: by('company').map(([name, v]) => ({ name, v })), series: one('Promises', 2) },
          { id: 'list', title: 'What we said we would do', kind: 'rows', wide: true, head: ['Meeting', 'Company', 'We said', 'Agreed next step'], rows: d.rows.map(r => [r.meeting, r.company, r.promise, r.next]) }] }
    },
    html: d => stillOf('Promises from meetings', RECIPES.promises.view(d)),
  },
  reps: {
    title: () => 'Rep scorecard', type: 'Dashboard', icon: 'people', needs: ['crm'], ask: 'Make a rep scorecard',
    read(state) {
      const open = dealRows(state), owners = [...new Set(open.map(o => o.owner))]
      return { rows: open, reps: owners.map(r => { const l = open.filter(o => o.owner === r); return { name: r, n: l.length, amount: total(l), noStep: l.filter(o => o.noStep).length, risks: l.filter(o => o.risk).length } }).sort((x, y) => y.amount - x.amount) }
    },
    view: d => ({ tiles: [{ label: 'Reps with open deals', value: d.reps.length }, { label: 'Deals with no next step', value: d.reps.reduce((t, r) => t + r.noStep, 0) }, { label: 'Deals with an open risk', value: d.reps.reduce((t, r) => t + r.risks, 0) }],
      charts: [{ id: 'pipe', title: 'Open pipeline by rep', fmt: 'money', rows: d.reps.map(r => ({ name: r.name, v: r.amount, tip: `${r.n} open ${r.n === 1 ? 'deal' : 'deals'}` })), series: one('Open pipeline') },
        { id: 'coach', title: 'Where to coach', sub: 'Deals with no next step, and deals with an open risk.', kind: 'stack', fmt: 'n', rows: d.reps.map(r => ({ name: r.name, v: r.noStep, v2: r.risks })), series: [{ key: 'v', label: 'No next step', tone: 3 }, { key: 'v2', label: 'Open risk', tone: 2 }] },
        { id: 'count', title: 'Open deals by rep', kind: 'cols', fmt: 'n', rows: d.reps.map(r => ({ name: r.name.split(' ')[0], v: r.n, tip: r.name })), series: one('Open deals', 2) },
        heatOf('grid', 'Pipeline by rep and stage', 'Open amount in each stage.', d.rows || [], x => x.owner, x => x.stage, x => x.amount, 'money')] }),
    html: d => stillOf('Rep scorecard', RECIPES.reps.view(d)),
  },
  marketing: {
    title: () => 'Marketing effectiveness', type: 'Dashboard', icon: 'metrics', needs: ['crm'], ask: 'Build a marketing effectiveness dashboard',
    read: state => ({ deals: dealRows(state), past: pastRows() }),
    view(d) {
      const src = [...new Set([...d.deals, ...d.past].map(x => x.source))], tones = tonesOf(src)
      const by = src.map(sn => { const o = d.deals.filter(x => x.source === sn), c = d.past.filter(x => x.source === sn), won = c.filter(x => x.won).length; return { name: sn, pipeline: total(o), n: o.length, won, lost: c.length - won, rate: c.length ? Math.round(won / c.length * 100) : null } }).sort((x, y) => y.pipeline - x.pipeline)
      const closed = d.past.length, won = d.past.filter(x => x.won).length
      return { tiles: [{ label: 'Open pipeline', value: fmtMoneyShort(total(d.deals)), note: `${d.deals.length} open deals from ${by.filter(x => x.n).length} sources` }, { label: 'Win rate', value: closed ? Math.round(won / closed * 100) + '%' : 'No closed deals', note: `${won} won of ${closed} closed` }, { label: 'Top source by pipeline', value: by[0]?.name || 'None', note: by[0] ? fmtMoneyShort(by[0].pipeline) : '' }],
        charts: [{ id: 'pipe', title: 'Open pipeline by lead source', fmt: 'money', legend: legendOf(tones), rows: by.map(x => ({ name: x.name, v: x.pipeline, tone: tones[x.name], tip: `${x.n} open ${x.n === 1 ? 'deal' : 'deals'}` })), series: one('Open pipeline') },
          { id: 'rate', title: 'Win rate by lead source', sub: 'Sources with closed deals.', kind: 'cols', fmt: 'pct', legend: legendOf(tones), rows: by.filter(x => x.rate != null).map(x => ({ name: x.name, v: x.rate, tone: tones[x.name], tip: `${x.won} won of ${x.won + x.lost} closed` })), series: one('Win rate') },
          { id: 'closed', title: 'Closed deals by lead source', sub: 'Won and lost, by count.', kind: 'stack', fmt: 'n', rows: by.filter(x => x.won + x.lost).map(x => ({ name: x.name, v: x.won, v2: x.lost, tip: x.rate == null ? '' : `${x.rate}% win rate` })), series: [{ key: 'v', label: 'Won', tone: 1 }, { key: 'v2', label: 'Lost', tone: 0 }] },
          heatOf('grid', 'Open deals by source and stage', 'How far each source\'s deals have got.', d.deals, x => x.source, x => x.stage, () => 1, 'n')] }
    },
    html: d => stillOf('Marketing effectiveness', RECIPES.marketing.view(d)),
  },
  inbound: {
    title: () => 'Inbound funnel', type: 'Dashboard', icon: 'metrics', needs: ['crm', 'email'], ask: 'Build an inbound funnel dashboard',
    read: state => ({ counts: countsOf(state, 'inbound'), deals: dealRows(state).filter(x => INBOUND_SOURCES.includes(x.source)) }),
    view: d => funnelView(d, [['Leads in', 'prospects'], ['Leads who replied', 'replies'], ['Meetings booked', 'meetings']], 'First replies sent', `Open deals from ${INBOUND_SOURCES.join(' and ')}`),
    html: d => stillOf('Inbound funnel', RECIPES.inbound.view(d)),
  },
  outbound: {
    title: () => 'Outbound funnel', type: 'Dashboard', icon: 'metrics', needs: ['crm', 'email'], ask: 'Build an outbound funnel dashboard',
    read: state => ({ counts: countsOf(state, 'outbound'), deals: dealRows(state).filter(x => x.source === 'Outbound') }),
    view: d => funnelView(d, [['Prospects', 'prospects'], ['Prospects who replied', 'replies'], ['Meetings booked', 'meetings']], 'Touches sent', 'Open deals from Outbound'),
    html: d => stillOf('Outbound funnel', RECIPES.outbound.view(d)),
  },
  velocity: {
    title: () => 'Pipeline velocity', type: 'Dashboard', icon: 'metrics', needs: ['crm'], ask: 'Build a pipeline velocity dashboard',
    read: state => ({ deals: dealRows(state), past: pastRows() }),
    filters: d => [{ id: 'source', label: 'Lead source', options: ['All', ...new Set(d.deals.map(x => x.source))] }],
    view(d, f = {}) {
      const on = x => !f.source || f.source === 'All' || x.source === f.source, deals = d.deals.filter(on), past = d.past.filter(on)
      const tones = tonesOf([...d.deals, ...d.past].map(x => x.source)) // from every source, so a filter does not repaint
      const n = deals.length, won = past.filter(x => x.won).length, rate = past.length ? won / past.length : null, avg = n ? total(deals) / n : 0, cyc = past.filter(x => x.won), cycle = cyc.length ? Math.round(cyc.reduce((t, x) => t + x.cycle, 0) / cyc.length) : null
      const v = rate != null && cycle ? Math.round(n * rate * avg / cycle) : null
      const stages = STAGES.map(st => { const l = past.filter(x => x.stageDays[st] != null); return { name: st, v: l.length ? Math.round(l.reduce((t, x) => t + x.stageDays[st], 0) / l.length) : null, k: l.length } }).filter(x => x.v != null)
      return { tiles: [{ label: 'Velocity', value: v == null ? 'Not enough closed deals' : fmtMoneyShort(v) + ' a day', note: 'Open deals x win rate x average deal, over the won cycle in days' }, { label: 'Open deals', value: n, note: fmtMoneyShort(avg) + ' average' }, { label: 'Win rate', value: rate == null ? 'No closed deals' : Math.round(rate * 100) + '%', note: `${won} won of ${past.length} closed` }, { label: 'Won cycle', value: cycle == null ? 'No won deals' : cycle + ' days', note: 'Average, first stage to close' }],
        charts: [{ id: 'stage', title: 'Average days in each stage', sub: 'From closed deals.', kind: 'cols', fmt: 'n', rows: stages.map(x => ({ name: x.name, v: x.v, tip: `${x.v} days, from ${x.k} closed ${x.k === 1 ? 'deal' : 'deals'}` })), series: one('Days') },
          { id: 'age', title: 'Days in the current stage', sub: 'Open deals, longest first. Colour is the lead source.', fmt: 'days', legend: legendOf(tones), rows: [...deals].filter(x => x.days != null).sort((x, y) => y.days - x.days).map(x => ({ name: x.name, v: x.days, tone: tones[x.source], tip: `${x.source}. ${x.stage}, ${fmtMoneyShort(x.amount)}` })), series: one('Days') },
          dotsOf('stuck', 'Big and stuck', 'Each dot is a deal. Up is bigger, right is longer in its stage.', deals, 'days', { label: 'Days in the current stage', fmt: 'n' }, tones, x => x.source),
          { id: 'cycle', title: 'Days to close, by closed deal', sub: 'Won and lost.', fmt: 'days', legend: [{ name: 'Won', tone: 1 }, { name: 'Lost', tone: 0 }], rows: [...past].sort((x, y) => y.cycle - x.cycle).map(x => ({ name: x.name, v: x.cycle, tone: x.won ? 1 : 0, tip: `${x.won ? 'Won' : 'Lost'}. ${x.source}` })), series: one('Days') }] }
    },
    html: d => stillOf('Pipeline velocity', RECIPES.velocity.view(d)),
  },
  team: {
    title: () => 'Sales team', type: 'Dashboard', icon: 'people', needs: ['crm'], ask: 'Build a sales team dashboard',
    read: state => ({ deals: dealRows(state) }),
    filters: d => [{ id: 'rep', label: 'Rep', options: ['Everyone', ...new Set(d.deals.map(x => x.owner))] }],
    view(d, f = {}) {
      const deals = d.deals.filter(x => !f.rep || f.rep === 'Everyone' || x.owner === f.rep)
      const reps = [...new Set(d.deals.map(x => x.owner))].map(r => { const l = d.deals.filter(x => x.owner === r); return { name: r, v: total(l), n: l.length, noStep: l.filter(x => x.noStep).length, risks: l.filter(x => x.risk).length } }).sort((x, y) => y.v - x.v)
      return { tiles: [{ label: 'Open pipeline', value: fmtMoneyShort(total(deals)), note: `${deals.length} open deals` }, { label: 'Weighted', value: fmtMoneyShort(deals.reduce((t, x) => t + x.amount * x.prob / 100, 0)), note: 'Amount times stage probability' }, { label: 'No next step', value: deals.filter(x => x.noStep).length, note: 'Open deals to coach' }, { label: 'Open risk', value: deals.filter(x => x.risk).length, note: 'Deals Raya flagged' }],
        charts: [{ id: 'reps', title: 'Open pipeline by rep', sub: 'Everyone, so 1 rep can be read against the rest.', fmt: 'money', mark: f.rep && f.rep !== 'Everyone' ? f.rep : null, rows: reps.map(x => ({ name: x.name, v: x.v, tip: `${x.n} open ${x.n === 1 ? 'deal' : 'deals'}` })), series: one('Open pipeline') },
          stageBars('stages', deals),
          { id: 'coach', title: 'Where to coach', sub: 'Deals with no next step, and deals with an open risk.', kind: 'stack', fmt: 'n', rows: reps.map(r => ({ name: r.name, v: r.noStep, v2: r.risks })), series: [{ key: 'v', label: 'No next step', tone: 3 }, { key: 'v2', label: 'Open risk', tone: 2 }] },
          heatOf('grid', 'Pipeline by rep and stage', 'Open amount in each stage.', deals, x => x.owner, x => x.stage, x => x.amount, 'money')] }
    },
    html: d => stillOf('Sales team', RECIPES.team.view(d)),
  },
}
// A chat line that asks for a page. Ask-only chat never makes one: it is a saved thing, and ask-only changes nothing.
export function matchArtifact(text) {
  const t = String(text || '').toLowerCase()
  const acct = ACCOUNTS.find(a => t.includes(a.Name.toLowerCase()))
  if (/\baccount (brief|summary|overview|page)\b|\bbrief (on|for|about)\b/.test(t) && acct) return { recipe: 'account', args: { accountId: acct.Id } }
  if (/\bpipeline (health|review|report|page|summary)\b/.test(t)) return { recipe: 'pipeline', args: {} }
  if (/\bforecast (page|report|summary|by)\b|\bbuild a forecast\b/.test(t)) return { recipe: 'forecast', args: {} }
  if (/\b(deal )?risk (review|report|page|summary)\b/.test(t)) return { recipe: 'risks', args: {} }
  if (/\bpromises?\b.*\bmeetings?\b|\bmeeting promises\b/.test(t)) return { recipe: 'promises', args: {} }
  if (/\brep scorecard\b|\bscorecard (for|by) (each |the )?reps?\b/.test(t)) return { recipe: 'reps', args: {} }
  if (/\bmarketing (effectiveness|dashboard|performance)\b/.test(t)) return { recipe: 'marketing', args: {} }
  if (/\binbound funnel\b/.test(t)) return { recipe: 'inbound', args: {} }
  if (/\boutbound funnel\b/.test(t)) return { recipe: 'outbound', args: {} }
  if (/\bpipeline velocity\b/.test(t)) return { recipe: 'velocity', args: {} }
  if (/\bsales team (dashboard|page|report)\b|\bteam dashboard\b/.test(t)) return { recipe: 'team', args: {} }
  return null
}
/* Recipe versions (10 Nov 2026, deterministic AI: "every action points to the rule, and the rule version, that caused it").
   1 integer per recipe. Bump it whenever that recipe's read changes what it returns for the same input. tests/determinism.test.mjs
   holds a fingerprint per recipe over a fixed input and fails when the result moves and the version did not. */
const RECIPE_VER = { pipeline: 1, account: 1, forecast: 1, risks: 1, promises: 1, reps: 1, marketing: 1, inbound: 1, outbound: 1, velocity: 1, team: 1 }
export const recipeVer = key => RECIPE_VER[key] || 1
/* Record privacy (11 Nov 2026, RBAC test finding 2): a recipe reads only the deals the person making or refreshing the artifact may
   see (access.js). The saved input holds those deals and no others, so a shared artifact cannot carry a deal its maker could not open.
   Read for a recipe, with its record. The clock is part of the input (state.clock), so a deal's days in stage are the same on replay.
   So are the meetings (state.meetings): the demo's meetings are dated from today, so they are input, not code.
   input: the parts of state the recipe read. record: { recipe, ver, input, output, at, byId }, where input and output are fingerprints. */
function readRecipe(state, key, args = {}, at = new Date().toISOString()) {
  const { input, out: data } = capture({ ...state, opps: state.user?.Id ? filterVisible(state, state.opps || []) : state.opps, clock: Date.parse(at), meetings: state.meetings || MEETINGS }, st => RECIPES[key].read(st, args))
  return { data, input, record: { recipe: key, ver: recipeVer(key), input: hashOf({ input, args }), output: hashOf(data), at, byId: state.user?.Id || null } }
}
/* Replay: the same recipe version on the saved input. same: the result matches the record. It reads nothing live. */
export function replayPage(a) {
  const r = RECIPES[a.recipe]
  if (!r) return { ok: false, why: 'This artifact was not made from a recipe, so there is nothing to replay.' }
  if (!a.input || !a.record) return { ok: false, why: 'This artifact was made before Raya kept its inputs. Refresh it once, then it can be replayed.' }
  if (recipeVer(a.recipe) !== a.record.ver) return { ok: false, why: `It was made with version ${a.record.ver} of this recipe. Raya now runs version ${recipeVer(a.recipe)}. Refresh it to rebuild on the new version.` }
  const output = hashOf(r.read(a.input, a.args || {})), input = hashOf({ input: a.input, args: a.args || {} })
  return { ok: true, same: output === a.record.output && input === a.record.input && output === hashOf(a.data), output, want: a.record.output }
}
// The apps a recipe reads, by name, as they are connected now.
const connectorsFor = (state, key) => RECIPES[key].needs.map(need => ({ need, label: NEEDS[need].label, app: appFor(state, need) }))
// Build a new page artifact from a recipe. source: { chatId, prompt }.
export function makePage(state, key, args = {}, source = {}, at = new Date().toISOString()) {
  const r = RECIPES[key], { data, input, record } = readRecipe(state, key, args, at)
  return { v: ARTIFACT_VERSION, input, record, records: [record], title: r.title(state, args), kind: 'page', recipe: key, args, audience: 'me', people: [], at, byId: state.user?.Id || null, source, log: logged({}, 'made', state.user?.Id, at),
    connectors: connectorsFor(state, key), refresh: { policy: 'manual', lastAt: at, runs: 1 }, data, html: r.html(data) }
}
/* Starters (10 Nov 2026, Mothi: "I dont see any artifacts"). Artifacts live in each browser, so a first visit found none. The first
   time the Artifacts page opens, Raya makes 1 of each recipe it can read for and you do not have yet: private, built from your own data,
   and marked as a starter (source.starter) so its lineage does not claim a conversation that never happened.
   A recipe whose apps are not connected is left out. Returns { id: artifact } to merge into state.published. */
export function starterArtifacts(state, newId, at = new Date().toISOString()) {
  const acct = (state.opps || []).find(o => !o.IsClosed)?.AccountId
  // A recipe you already have an artifact for is left alone: starters fill the gaps, they never duplicate.
  const have = new Set(Object.values(state.published || {}).map(a => a.recipe).filter(Boolean))
  return Object.fromEntries(Object.keys(RECIPES).filter(k => !have.has(k) && !missingNeeds(state, RECIPES[k].needs).length && (k !== 'account' || acct))
    .map((k, i) => [newId('art'), makePage(state, k, k === 'account' ? { accountId: acct } : {}, { starter: true, prompt: RECIPES[k].ask }, new Date(Date.parse(at) - i * 1000).toISOString())]))
}
export const REFRESH = [['manual', 'When I ask'], ['daily', 'Every day'], ['weekly', 'Every week']]
const EVERY = { daily: 864e5, weekly: 7 * 864e5 }
export const refreshDue = (a, nowMs = Date.now()) => !!EVERY[a.refresh?.policy] && nowMs - Date.parse(a.refresh.lastAt) >= EVERY[a.refresh.policy]
/* Run the recipe again. Blocked, with the app to reconnect, when a connector it needs is gone. changed: whether the data moved. */
export function refreshPage(state, a, at = new Date().toISOString()) {
  const r = RECIPES[a.recipe]; if (!r) return { ok: false, why: 'This artifact was not made from a recipe, so it cannot refresh.' }
  const gone = missingNeeds(state, r.needs)
  if (gone.length) return { ok: false, why: `Connect ${gone.map(n => appFor(state, n)).join(' and ')} to refresh. It shows what it read ${a.refresh?.lastAt ? 'last time' : 'when it was made'}.`, need: gone[0] }
  const { data, input, record } = readRecipe(state, a.recipe, a.args || {}, at), changed = record.output !== hashOf(a.data)
  // Past records keep their fingerprints (the last 50). Only the latest read keeps its full input: the browser has no room for more.
  return { ok: true, changed, patch: { v: ARTIFACT_VERSION, data, input, record, records: [...(a.records || []), record].slice(-50), html: r.html(data), connectors: connectorsFor(state, a.recipe), log: logged(a, changed ? 'refreshed, data changed' : 'refreshed', state.user?.Id, at), refresh: { ...(a.refresh || { policy: 'manual' }), lastAt: at, runs: (a.refresh?.runs || 1) + 1, byId: state.user?.Id || null } } }
}
/* The frame's stylesheet. It names tokens only; the page copies today's token values into the frame, so it follows light and dark.
   FRAME_TOKENS is that list. No script runs in the frame. */
export const FRAME_TOKENS = ['--font', '--bg-surface', '--bg-subtle', '--text-default', '--text-secondary', '--text-muted', '--border-default', '--fs-body', '--lh-body', '--fs-caption', '--lh-caption', '--fs-h2', '--lh-h2', '--fs-h1', '--lh-h1', '--fw-regular', '--fw-medium', '--fw-semibold', '--radius-12', '--s-1', '--s-2', '--s-3', '--s-4', '--s-6', '--s-8', '--s-40', '--primary-solid', '--info-solid', '--warning-solid', '--border-strong']
export const FRAME_CSS = `html{height:auto}html,body{margin:0;background:var(--bg-surface);color:var(--text-default)}
/* The size goes on body only: on html it would shrink every rem inside the page (found by the type-scale check, 10 Nov 2026). */
body{font-family:var(--font);font-size:var(--fs-body);line-height:var(--lh-body)}
body{padding:var(--s-6)}
h1{margin:0 0 var(--s-1);font-size:var(--fs-h1);line-height:var(--lh-h1);font-weight:var(--fw-semibold)}
h2{margin:var(--s-8) 0 var(--s-2);font-size:var(--fs-h2);line-height:var(--lh-h2);font-weight:var(--fw-semibold)}
.lead{margin:0;color:var(--text-secondary)}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(var(--s-40),1fr));gap:var(--s-3);margin-top:var(--s-4)}
.tile{display:flex;flex-direction:column;gap:var(--s-1);padding:var(--s-3) var(--s-4);border:1px solid var(--border-default);border-radius:var(--radius-12);background:var(--bg-subtle)}
.tile .k,.tile .n{font-size:var(--fs-caption);line-height:var(--lh-caption);color:var(--text-muted)}
.tile b{font-size:var(--fs-h1);line-height:var(--lh-h1);font-weight:var(--fw-semibold)}
table{width:100%;border-collapse:collapse}\n.scroll{overflow-x:auto}\n@media (max-width:640px){body{padding:var(--s-4)}.tiles{grid-template-columns:1fr}th,td{padding:var(--s-2)}}
th,td{padding:var(--s-2) var(--s-3);border-bottom:1px solid var(--border-default);text-align:left;vertical-align:top}
th{font-size:var(--fs-caption);line-height:var(--lh-caption);font-weight:var(--fw-semibold);color:var(--text-muted)}
.num{text-align:right;white-space:nowrap}
.none{margin:0;color:var(--text-muted)}
.bars{display:flex;flex-direction:column;gap:var(--s-2)}
.bar{display:grid;grid-template-columns:minmax(0,30%) minmax(0,1fr) auto;align-items:center;gap:var(--s-3)}
.bn{font-size:var(--fs-caption);line-height:var(--lh-caption);color:var(--text-secondary);text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bs{display:block;width:100%;height:var(--s-4)}
.bv{font-size:var(--fs-caption);line-height:var(--lh-caption);font-weight:var(--fw-semibold)}
.t0{fill:var(--border-strong)}.t1{fill:var(--primary-solid)}.t2{fill:var(--info-solid)}.t3{fill:var(--warning-solid)}`
