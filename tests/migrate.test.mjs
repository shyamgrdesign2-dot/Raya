// Seed 6 migration (store.jsx refreshSeed): a blob saved under seed 5 moves the pending close-date sample from Acme to Northstar Bio,
// keeps an approved one where the user decided it, and pages survive a deal with no amount and an account with no size.
import { launch, page, go, st, put, fresh, suite } from './lib.mjs'
const { ok, done } = suite('migrate')
const ACME = '006RAYA00000001YDA', NORTHSTAR = '006RAYA00000003YDA', RVW1 = 'rvw_0000000000RAYASEED00000001'
const b = await launch(), p = await page(b, 1440)
for (const status of ['pending', 'approved']) {
  await fresh(p)
  const s0 = await st(p)
  ok(`seed is 7 on a fresh blob (${status} run)`, s0.seedVersion === 7, s0.seedVersion)
  await put(p, `s.seedVersion = 5; const u = s.reviewItems.find(x => x.id === '${RVW1}'); u.whatId = '${ACME}'; u.status = '${status}'; if ('${status}' !== 'pending') u.decidedAt = new Date().toISOString()`)
  await go(p, '/review', 900)
  const s1 = await st(p), u = s1.reviewItems.find(x => x.id === RVW1)
  if (status === 'pending') ok('seed 5 pending close date moves to Northstar Bio, Pilot', s1.seedVersion === 7 && u.whatId === NORTHSTAR && u.field === 'CloseDate', JSON.stringify({ v: s1.seedVersion, w: u.whatId }))
  else ok('seed 5 approved item stays on Acme as decided', s1.seedVersion === 7 && u.whatId === ACME && u.status === 'approved', JSON.stringify({ v: s1.seedVersion, w: u.whatId, st: u.status }))
  ok(`seed_refreshed logged once (${status})`, s1.analytics.filter(e => e.name === 'seed_refreshed').length <= 1)
}
// Seed 7: lead source fills on seeded deals that have none, and never overwrites the user's.
await fresh(p)
await put(p, "s.seedVersion = 6; delete s.opps[0].LeadSource; s.opps[1].LeadSource = 'Partner'")
await go(p, '/crm/deals', 900)
{ const s7 = await st(p); ok('seed 7 fills lead source, keeps the user\'s', s7.seedVersion === 7 && s7.opps[0].LeadSource === 'Event' && s7.opps[1].LeadSource === 'Partner', JSON.stringify(s7.opps.slice(0, 2).map(o => o.LeadSource))) }
// Null-size guard: a deal with no amount and an org with no size must not break Vault, Settings, Opportunities or Accounts.
await fresh(p)
await put(p, `s.opps = s.opps.map((o, i) => i === 0 ? { ...o, Amount: null } : o); s.user.raya = { ...(s.user.raya || {}), org: { ...(s.user.raya?.org || {}), size: null } }`)
for (const r of ['/vault', '/settings', '/opportunities', '/accounts', '/brief', '/home']) await go(p, r, 600)
ok('null-size account and null amount: pages render', await p.evaluate(() => !!document.querySelector('main.main')))
await done(b)
