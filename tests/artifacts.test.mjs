// Artifacts (10 Nov 2026, src/artifacts.js, pages/Artifacts.jsx). Mothi: "add artifacts for reporting, scorecard which are shareable
// with limited access control for ex: only within org can see or access artifact".
// Checks, in the browser, on real state:
//   a scorecard is made private, with numbers that match the deals in state;
//   3 access levels, and who each one lets in: the owner, a named teammate, another teammate, someone outside the org, signed out;
//   a person with no access sees why and nothing of the artifact; the list shows only what you can open;
//   delete has an Undo.
// Run: BASE=http://localhost:5175/ node tests/artifacts.test.mjs
import { launch, page, go, fresh, st, put, suite } from './lib.mjs'
const { ok, done } = suite('artifacts')
const b = await launch(); const p = await page(b, 1440, 900), wait = ms => new Promise(r => setTimeout(r, ms))
await fresh(p, '/artifacts'); await wait(500)
const text = sel => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
const newArtifact = async name => { await p.evaluate(() => [...document.querySelectorAll('.page-hero .btn.primary, .empty .btn.primary')][0]?.click()); await wait(250); await p.evaluate(n => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => x.querySelector('.grow')?.childNodes[0]?.textContent === n)?.click(), name) }
const pick = async (label, opt) => { await p.evaluate(l => document.querySelector(`.modal .select-button[aria-label^="${l}"]`)?.click(), label); await wait(250); await p.evaluate(o => [...document.querySelectorAll('[role="menu"] [role="menuitemradio"]')].find(x => x.textContent.trim() === o)?.click(), opt); await wait(300) }

ok('the sidebar has Artifacts and the page starts empty', (await text('.side .nav-row.on')).trim() === 'Artifacts' && /No artifacts yet/.test(await text('main')))
await newArtifact('Pipeline scorecard'); await wait(800)
let s = await st(p); const id = Object.keys(s.published || {})[0], a0 = s.published[id], me = s.user.Id
const open = s.opps.filter(o => !o.IsClosed), sum = open.reduce((t, o) => t + (Number(o.Amount) || 0), 0)
const rows = await p.evaluate(() => [...document.querySelectorAll('.list-card-row')].map(r => [r.querySelector('.list-card-title').textContent, r.querySelector('.list-card-value')?.textContent]))
ok('New scorecard makes a private scorecard owned by you', a0.kind === 'scorecard' && a0.audience === 'me' && a0.byId === me && /^#\/artifacts\/art/.test(await p.evaluate(() => location.hash)), JSON.stringify({ kind: a0.kind, aud: a0.audience }))
ok('its numbers come from the deals in state: open count and total', a0.data.deals === open.length && rows.length === 6 && new RegExp(`^${open.length} open`).test(a0.data.rows[0].note) && Math.abs(open.reduce((t, o) => t + (Number(o.Amount) || 0), 0) - sum) === 0 && rows[2][1] === `${open.filter(o => (o.raya?.risks || []).some(r => !r.resolved)).length} of ${open.length}`, JSON.stringify(rows))

// Who gets in at each level. Viewers are tried by changing who is signed in, on the same saved artifact.
const roster = Object.keys(s.admin?.roles || {}).filter(u => u !== me), named = roster[0], other = roster[1]
const viewAs = async (userId, signedIn = true) => {
  await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(userId)} }; s.session = ${signedIn ? 's.session || { at: 1 }' : 'null'}`)
  await go(p, '/artifacts/' + id, 700)
  return p.evaluate(() => ({ hash: location.hash, blocked: /You cannot open this/.test(document.querySelector('main')?.innerText || ''), main: (document.querySelector('main')?.innerText || '').slice(0, 400) }))
}
const setLevel = (audience, people = []) => put(p, `s.user = { ...s.user, Id: ${JSON.stringify(me)} }; s.published[${JSON.stringify(id)}] = { ...s.published[${JSON.stringify(id)}], audience: ${JSON.stringify(audience)}, people: ${JSON.stringify(people)} }`)
const sess = JSON.stringify(s.session)
const matrix = {}
for (const [level, people] of [['me', []], ['people', [named]], ['org', []]]) {
  await setLevel(level, people)
  const r = {}
  r.owner = !(await viewAs(me)).blocked
  r.named = !(await viewAs(named)).blocked
  r.other = !(await viewAs(other)).blocked
  r.outside = !(await viewAs('005OUTSIDER0000001')).blocked
  matrix[level] = r
}
await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(me)} }; s.session = ${sess}`)
ok('Only you: the owner gets in, nobody else', matrix.me.owner && !matrix.me.named && !matrix.me.other && !matrix.me.outside, JSON.stringify(matrix.me))
ok('Named people: the owner and the named person get in, others do not', matrix.people.owner && matrix.people.named && !matrix.people.other && !matrix.people.outside, JSON.stringify(matrix.people))
ok('Everyone in your org: every teammate gets in, someone outside the org does not', matrix.org.owner && matrix.org.named && matrix.org.other && !matrix.org.outside, JSON.stringify(matrix.org))

// No access shows the reason and leaks nothing.
await setLevel('me'); const blocked = await viewAs(other)
ok('no access says why and shows no title, owner or number', blocked.blocked && /Only its owner can open this/.test(blocked.main) && !/Pipeline scorecard|Open pipeline|\$/.test(blocked.main), blocked.main.replace(/\n+/g, ' | '))
await go(p, '/artifacts', 600)
ok('the list shows only what you can open', /No artifacts yet/.test(await text('main')) && !/Pipeline scorecard/.test(await text('main')))
await setLevel('org'); await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(other)} }`); await go(p, '/artifacts', 600)
const asOther = await p.evaluate(() => ({ listed: /Pipeline scorecard/.test(document.querySelector('main').innerText) }))
await go(p, '/artifacts/' + id, 600)
await p.evaluate(() => document.querySelector('main [aria-label="More artifact actions"]')?.click()); await wait(250)
const otherMenu = await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].map(x => x.textContent.trim())); await p.keyboard.press('Escape'); await wait(200)
const otherPage = { share: await p.evaluate(() => [...document.querySelectorAll('main .btn')].some(x => /^Share$/.test(x.textContent.trim()))), copy: otherMenu.includes('Copy link'), del: otherMenu.includes('Delete') }
ok('a teammate sees an org artifact in their list, can copy its link, and cannot change who it is shared with or delete it', asOther.listed && otherPage.copy && !otherPage.share && !otherPage.del, JSON.stringify({ asOther, otherPage }))

// The share dialog, as the owner. Google Drive's layout: add people, people with access and their roles, general access, Copy link, Done.
await put(p, `s.user = { ...s.user, Id: ${JSON.stringify(me)} }; s.published[${JSON.stringify(id)}] = { ...s.published[${JSON.stringify(id)}], audience: 'me', people: [] }`); await go(p, '/artifacts/' + id, 600)
await p.evaluate(() => [...document.querySelectorAll('main .btn.primary')].find(x => /Share/.test(x.textContent))?.click()); await wait(300)
const dlg = await p.evaluate(() => { const m = document.querySelector('.modal'); return { title: m.querySelector('h3')?.textContent, sections: [...m.querySelectorAll('h4')].map(x => x.textContent), owner: m.querySelector('.list-card-row')?.innerText.replace(/\n+/g, ' | '), foot: [...m.querySelectorAll('.modal-foot .btn')].map(x => x.textContent.trim()), general: m.querySelector('.select-button[aria-label^="General access"]')?.textContent.trim() } })
ok('Share is laid out like Drive: add people, People with access (owner first), General access, Copy link and Done', /^Share "Pipeline scorecard"$/.test(dlg.title) && dlg.sections.join() === 'People with access,General access' && /\(you\).*Owner/.test(dlg.owner) && dlg.foot.join() === 'Copy link,Done' && dlg.general === 'Restricted', JSON.stringify(dlg))
const mateName = await p.evaluate(() => { document.querySelector('.modal .select-button[aria-label^="Add people"]')?.click(); return new Promise(r => setTimeout(() => r([...document.querySelectorAll('[role="menu"] [role="menuitemradio"]')].map(x => x.textContent.trim()).filter(x => x !== 'Add people')[0]), 250)) })
await p.keyboard.press('Escape'); await wait(150)
await pick('Add people', mateName); s = await st(p)
const added = s.published[id]
ok('adding a person applies at once: they are a Viewer and the level is Named people', added.audience === 'people' && added.people.length === 1 && added.people[0].role === 'viewer' && added.v === 3, JSON.stringify({ aud: added.audience, people: added.people, v: added.v }))
await pick('Role for ' + mateName, 'Editor'); s = await st(p)
ok('a role change saves', s.published[id].people[0].role === 'editor')
await pick('General access', s.workspace?.name || `${s.user.Name.split(' ')[0]}'s workspace`); s = await st(p)
ok('General access can be the whole org, with a role, and never public', s.published[id].audience === 'org' && s.published[id].orgRole === 'viewer' && !/anyone with the link$|public/i.test(await p.evaluate(() => document.querySelector('.modal').innerText)), JSON.stringify({ aud: s.published[id].audience, role: s.published[id].orgRole }))
await pick('Role for ' + mateName, 'Remove access'); s = await st(p)
ok('Remove access takes the person off', s.published[id].people.length === 0)
await p.evaluate(() => [...document.querySelectorAll('.modal-foot .btn')].find(x => x.textContent.trim() === 'Done')?.click()); await wait(300)

// Delete has an Undo.
await p.evaluate(() => document.querySelector('main [aria-label="More artifact actions"]')?.click()); await wait(250)
await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].find(x => /Delete/.test(x.textContent))?.click()); await wait(400)
const gone = !(await st(p)).published[id]
await p.evaluate(() => document.querySelector('.toast.show .toast-button')?.click()); await wait(400)
ok('Delete removes it and Undo brings it back', gone && !!(await st(p)).published[id])
await done(b)
