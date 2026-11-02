// Company-filter search (Proposed, 18 Oct 2026, after the Unify reference: capability only, Raya's look). Pure: data.js and model.js.
// A prompt like "Find sales and revenue leaders at Series B to D startups using Snowflake" is read for funding round (Seed to Series E),
// tech stack, title, location and industry. Raya filters the real seed accounts and people on them and returns 1 row per person:
// Name, Company, Round, Tech stack, Email. Nothing here is a model: a few word rules over the prompt.
// Honesty: round comes from Account.raya.lastFunding and tech stack from Account.raya.warehouse plus the account research answers
// (state.answers). A person whose record has neither shows "Unknown", never a guess, and is not counted as a match.
// Anything the prompt asks that Raya cannot filter on comes back as "Not filtered: <term>".
import { ACCOUNTS, CONTACTS, LEADS } from './data'
import { accountById, accountIdOf, companyOf, displayName, emailVerified, industryOf, placeOf, RUN_LEAD_IDS } from './model'

const ROUNDS = ['Seed', 'Series A', 'Series B', 'Series C', 'Series D', 'Series E']
const roundIx = t => { const x = String(t || '').toLowerCase().trim(); if (x === 'seed') return 0; const m = /^(?:series\s*)?([a-e])$/.exec(x); return m ? ' abcde'.indexOf(m[1]) : -1 }

/* Rounds asked for: a range ("Series B to D", "Series B-D", "Seed through Series B"), "Series B+" (B and later), or single rounds. */
function readRounds(prompt) {
  const t = (prompt || '').toLowerCase(), set = new Set()
  let m
  const range = /\b(seed|series\s*[a-e])\s*(?:to|-|–|through|thru)\s*(seed|(?:series\s*)?[a-e])\b/g
  while ((m = range.exec(t))) { const a = roundIx(m[1]), b = roundIx(m[2]); if (a >= 0 && b >= 0) for (let i = Math.min(a, b); i <= Math.max(a, b); i++) set.add(i) }
  const plus = /\bseries\s*([a-e])\s*\+/g
  while ((m = plus.exec(t))) for (let i = roundIx(m[1]); i < ROUNDS.length; i++) set.add(i)
  const one = /\b(seed|series\s*[a-e])\b/g
  if (!set.size) while ((m = one.exec(t))) set.add(roundIx(m[1]))
  return [...set].filter(i => i >= 0).sort((a, b) => a - b)
}
const roundText = ix => !ix.length ? '' : ix.length === 1 ? ROUNDS[ix[0]] : ix.every((v, i) => !i || v === ix[i - 1] + 1) ? `${ROUNDS[ix[0]]} to ${ROUNDS[ix.at(-1)].replace('Series ', '')}` : ix.map(i => ROUNDS[i]).join(', ')

// The round on file for an account: the start of raya.lastFunding ('Series C, $85M' is Series C). null when the seed has none.
const roundOf = a => { const m = /^(seed|series\s*[a-e])\b/i.exec(a?.raya?.lastFunding || ''); return m ? ROUNDS[roundIx(m[1])] : null }

// Tools Raya can find on file: every account's data warehouse. Other tools are known words it cannot check (no stack data).
const ON_FILE = [...new Set(ACCOUNTS.map(a => a.raya?.warehouse).filter(Boolean))]
const KNOWN_ELSEWHERE = ['Salesforce', 'HubSpot', 'Segment', 'dbt', 'Looker', 'Tableau', 'Stripe', 'Gong', 'Outreach', 'Salesloft', 'Marketo', 'Zendesk', 'Intercom', 'Mixpanel', 'Amplitude', 'Fivetran', 'Kafka', 'AWS', 'Azure', 'GCP', 'Shopify', 'Slack', 'Jira', 'Notion', 'MongoDB', 'MySQL']
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const word = w => new RegExp(`\\b${esc(w.toLowerCase())}\\b`)
// The tech stack on file for an account: its warehouse, then any research answer that names a tool on file.
function stackOf(a, answers = {}) {
  if (!a) return []
  const own = a.raya?.warehouse ? [a.raya.warehouse] : []
  const said = Object.values(answers?.[a.Id] || {}).map(v => String(v || '').toLowerCase())
  return [...new Set([...own, ...ON_FILE.filter(tool => said.some(v => word(tool).test(v)))])]
}

// Title words: what the prompt says, and the titles it matches.
const TITLES = [
  ['sales', /sales|revenue|\bcro\b/i], ['revenue', /revenue|\bcro\b|revops/i], ['revops', /revops|revenue operations|sales operations/i],
  ['cto', /\bcto\b|chief technology/i], ['ceo', /\bceo\b|founder/i], ['founder', /founder/i], ['engineering', /engineering|\bcto\b/i],
  ['cfo', /\bcfo\b|finance/i], ['finance', /\bcfo\b|finance/i], ['growth', /growth/i], ['marketing', /marketing|growth/i], ['coo', /\bcoo\b|operations/i],
]
// Terms Raya recognises and cannot filter on in the sample data. Size words are left to outboundPlan.js (employee rules).
const CANNOT = ['recently hired', 'new hires', 'hiring', 'raised', 'funding', 'startups', 'startup', 'enterprise', 'smb', 'mid-market', 'ai', 'saas', 'fintech', 'public', 'remote', 'fast-growing', 'growing', 'b2c', 'europe', 'emea', 'apac', 'india']

// The people Raya searches: contacts at the seed accounts, then leads with an email or a matched account (1 per name and company).
function pool() {
  const seen = new Set(CONTACTS.map(p => p.Name + '|' + companyOf(p)))
  return [...CONTACTS, ...LEADS.filter(l => (l.Email || l.raya?.accountId) && !seen.has(l.Name + '|' + companyOf(l)))]
}
const PLACES = () => [...new Set(pool().flatMap(p => placeOf(p).split(', ')).filter(Boolean))]
const INDUSTRIES = () => [...new Set(pool().map(industryOf).filter(Boolean))]

/* Read the prompt. filters: [{ kind, label, value, test }] in the order they are shown as chips. notFiltered: terms it cannot use. */
function readFilters(prompt) {
  const t = ' ' + (prompt || '').toLowerCase() + ' ', filters = [], notFiltered = []
  const rounds = readRounds(prompt)
  if (rounds.length) filters.push({ kind: 'round', label: 'Round', value: roundText(rounds), rounds })
  const tools = ON_FILE.filter(x => word(x).test(t)), others = KNOWN_ELSEWHERE.filter(x => word(x).test(t))
  if (tools.length) filters.push({ kind: 'stack', label: 'Tech stack', value: tools.join(' or '), tools })
  others.forEach(x => notFiltered.push(x))
  // "using Foo" with a tool Raya does not know at all.
  const m = /\b(?:using|uses|running|runs|built on)\s+([a-z][\w.+-]*)/i.exec(prompt || '')
  if (m && /^[A-Z]/.test(m[1]) && ![...ON_FILE, ...KNOWN_ELSEWHERE].some(x => x.toLowerCase() === m[1].toLowerCase())) notFiltered.push(m[1])
  const titles = TITLES.filter(([w]) => new RegExp(`\\b${w}s?\\b`).test(t))
  if (titles.length) filters.push({ kind: 'title', label: 'Title', value: titles.map(([w]) => w.length <= 3 ? w.toUpperCase() : w).join(' or '), res: titles.map(x => x[1]) })
  const places = PLACES().filter(x => word(x).test(t))
  if (places.length) filters.push({ kind: 'place', label: 'Location', value: places.join(' or '), places })
  const inds = INDUSTRIES().filter(x => word(x).test(t))
  if (inds.length) filters.push({ kind: 'industry', label: 'Industry', value: inds.join(' or '), inds })
  CANNOT.forEach(x => { if (word(x).test(t) && !(x === 'funding' && rounds.length) && !(x === 'startup' && /startups/.test(t)) && !(x === 'growing' && /fast-growing/.test(t)) && !(x === 'hiring' && /recently hired/.test(t))) notFiltered.push(x) })
  return { filters, notFiltered: [...new Set(notFiltered)] }
}
// Company filters are what the role-only sample sets cannot do: round, tech stack, industry or location.
const hasCompanyFilters = r => r.filters.some(f => ['round', 'stack', 'industry', 'place'].includes(f.kind))

// 1 filter against 1 person: 'pass', 'unknown' or 'fail', and the words for the Fit column when it is not a pass.
function check(f, p, a, answers) {
  if (f.kind === 'round') { const r = roundOf(a); return !r ? ['unknown', 'Round unknown'] : f.rounds.includes(ROUNDS.indexOf(r)) ? ['pass'] : ['fail', `Round is ${r}`] }
  if (f.kind === 'stack') { const s = stackOf(a, answers); return !s.length ? ['unknown', 'Tech stack unknown'] : s.some(x => f.tools.includes(x)) ? ['pass'] : ['fail', `Runs ${s.join(', ')}, not ${f.value}`] }
  if (f.kind === 'title') return !p.Title ? ['unknown', 'Title unknown'] : f.res.some(re => re.test(p.Title)) ? ['pass'] : ['fail', `Title is ${p.Title}`]
  if (f.kind === 'place') { const pl = placeOf(p); return !pl ? ['unknown', 'Location unknown'] : f.places.some(x => pl.includes(x)) ? ['pass'] : ['fail', `Based in ${pl}`] }
  if (f.kind === 'industry') { const i = industryOf(p); return !i ? ['unknown', 'Industry unknown'] : f.inds.includes(i) ? ['pass'] : ['fail', `Industry is ${i}`] }
  return ['pass']
}

/* The search. rows: matches first, then near misses (people who miss on exactly 1 filter, with the reason), so the user sees why the
   list is short. Each row: { whoId, ok, reason?, name, company, round, stack, email, verified }. Round and stack read 'Unknown'
   when the seed has none. answers: state.answers (Accounts > Add column). */
export function prospectSearch(prompt, answers = {}) {
  const read = readFilters(prompt)
  const rows = pool().map(p => {
    const a = accountById(accountIdOf(p)), res = read.filters.map(f => check(f, p, a, answers)), misses = res.filter(r => r[0] !== 'pass')
    const stack = stackOf(a, answers)
    return { whoId: p.Id, ok: !misses.length, reason: misses[0]?.[1], misses: misses.length, fails: res.filter(r => r[0] === 'fail').length,
      name: displayName(p), company: companyOf(p), round: roundOf(a) || 'Unknown', stack: stack.length ? stack.join(', ') : 'Unknown',
      email: p.Email || '', verified: !!p.Email && (emailVerified(p) || RUN_LEAD_IDS.includes(p.Id)) }
  }).filter(r => r.misses <= 1).sort((x, y) => x.misses - y.misses || x.fails - y.fails)
  return { ...read, rows, ok: rows.filter(r => r.ok).length, company: hasCompanyFilters(read) }
}
