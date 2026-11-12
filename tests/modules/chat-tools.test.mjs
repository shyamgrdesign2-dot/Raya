// Chat tool calling (8 Nov 2026, Mothi: "rigorously test chat experience like tool calling, inspire from copilotkit.ai/opendots").
// OpenDots' patterns, checked against Raya's chat:
//   steps     every tool step shows inline as it happens: waiting, running, done; in order; never backwards; 1 running at a time
//   recover   a reload mid-run resumes the run where it was; it does not restart, duplicate or charge twice
//   hitl      nothing is sent or saved until you approve; the card says it waits; the decision shows on the card after
//   retry     approving twice (a double click, a retry) makes 1 record, not 2 ("retries don't duplicate")
//   edit      an edit made before approving is kept through a reload and is what gets saved
//   connect   a job that needs a missing app says so, offers to connect, and offers a sample run; the sample run works
//   pick      a job that needs an account asks which one, then runs on the pick
//   unmatched an ask no job takes lists what Raya can run; picking 1 runs it
//   credits   out of credits: the run is blocked with a way to add credits, and nothing is charged
//   overlap   a 2nd ask while a run is going: both runs finish, each with its own steps
//   a11y      step updates and the agent's status are announced (aria-live); 0 console errors
// Run: BASE=http://localhost:5175/ node tests/modules/chat-tools.test.mjs
import { launch, page, go, wt, st, put, fresh, newUser, suite, errs } from '../lib.mjs'
const { ok, done } = suite('chat-tools')
const b = await launch(), p = await page(b, 1440, 900)
const e0 = () => errs.length
const until = (fn, arg, ms = 8000) => p.waitForFunction(fn, { timeout: ms, polling: 50 }, arg).then(() => true, () => false)
const hash = () => p.evaluate(() => location.hash)
const fill = (sel, text) => p.evaluate((sel, text) => { const el = document.querySelector(sel); el.focus()
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, text); el.dispatchEvent(new Event('input', { bubbles: true })) }, sel, text)
// Ask from Home (a new chat) or from the open chat's composer.
const ask = async (text, inChat = false) => {
  const sel = inChat ? 'main .chat textarea' : 'main textarea'
  await until(s => !!document.querySelector(s), sel)
  await fill(sel, text); await p.keyboard.press('Enter')
  if (!inChat) await until(() => /^#\/chat\/cht_/.test(location.hash))
  await wt(150)
}
const runs = () => p.evaluate(() => [...document.querySelectorAll('main .run-answer > .run')].length)
// Each step row's status: wait, run or done. Collapsed rows (after the run) read as null.
const rowStates = (n = -1) => p.evaluate(n => { const r = [...document.querySelectorAll('main .run-answer > .run')].at(n); if (!r) return null
  return { head: r.querySelector('.tool-call-head')?.textContent.trim() || '', expanded: r.querySelector('.tool-call-head')?.getAttribute('aria-expanded'),
    rows: [...r.querySelectorAll('.tool-call-row')].map(x => (x.querySelector('.tool-call-status')?.className.match(/\b(wait|run|done)\b/) || [])[1] || '?'),
    live: r.querySelector('.tool-call-steps')?.getAttribute('aria-live'), out: !!r.querySelector('.run-out') } }, n)
const ORDER = { wait: 0, run: 1, done: 2 }
// Set the credit balance from a quiet page (no run ticking, so the app cannot write its old state over this), then confirm it stuck.
const setCredits = async n => { await go(p, '/settings/workspace', 300); await put(p, `s.billing = { ...(s.billing || {}), credits: ${n} }`); await go(p, '/home', 500); return (await st(p)).billing.credits === n }

/* ---------- steps ---------- */
await fresh(p, '/home')
const s0 = await st(p), credits0 = s0.billing?.credits
await ask('Research Acme Corp')
ok('steps: the ask opens a chat with a run block', await until(() => !!document.querySelector('main .run-answer > .run .tool-call-steps')), await hash())
const frames = []; const t0 = Date.now()
while (Date.now() - t0 < 6000) { const f = await rowStates(); if (f) frames.push(f); if (f?.out) break; await wt(120) }
const seen = frames.filter(f => f.rows.length)
const k = Math.max(...seen.map(f => f.rows.length))
let backwards = 0, twoRunning = 0, outOfOrder = 0
for (let i = 1; i < seen.length; i++) for (let r = 0; r < seen[i].rows.length; r++) if (ORDER[seen[i].rows[r]] < ORDER[seen[i - 1].rows[r]]) backwards++
for (const f of seen) { if (f.rows.filter(x => x === 'run').length > 1) twoRunning++; const d = f.rows.map(x => x === 'done'); if (d.some((x, i) => !x && d.slice(i + 1).some(Boolean))) outOfOrder++ }
ok(`steps: ${k} steps show, each waiting -> running -> done, never backwards`, k >= 3 && !backwards, `k=${k} backwards=${backwards} frames=${seen.length}`)
ok('steps: 1 step runs at a time and they finish in order', !twoRunning && !outOfOrder, `two=${twoRunning} order=${outOfOrder}`)
ok('steps: the header says Running while going, then Ran N steps', seen.some(f => /^Running \d+ steps?/.test(f.head)) && /^Ran \d+ steps?/.test(frames.at(-1).head), frames.map(f => f.head).filter((x, i, a) => a.indexOf(x) === i).join(' | '))
ok('steps: the step list is announced as it changes (aria-live)', frames.every(f => f.live === 'polite'))
await until(() => document.querySelector('main .run-answer > .run .tool-call-head')?.getAttribute('aria-expanded') === 'false', null, 3000)
const collapsed = await rowStates()
await p.evaluate(() => document.querySelector('main .run-answer > .run .tool-call-head').click()); await wt(150)
const reopened = await rowStates()
ok('steps: when done the steps fold to 1 line; a click shows them all done', collapsed.expanded === 'false' && reopened.rows.length === k && reopened.rows.every(x => x === 'done'), JSON.stringify({ c: collapsed.expanded, r: reopened.rows }))
ok('steps: the result shows under the steps (brief and draft)', await p.evaluate(() => !!document.querySelector('main .run-answer > .run .run-out .out-card') && !!document.querySelector('main .run-answer > .run .draft-card')))
const s1 = await st(p)
ok('steps: 1 run charges credits once', s1.billing?.credits != null && credits0 - s1.billing.credits > 0 && (s1.billing.ledger || []).filter(x => x.reason === 'run').length - (s0.billing.ledger || []).filter(x => x.reason === 'run').length === 1, `${credits0} -> ${s1.billing?.credits}`)

/* ---------- hitl and retry ---------- */
const acmeChat = await hash()
const before = (await st(p)).drafts.length
ok('hitl: the draft card waits for you and nothing is saved or sent yet', await p.evaluate(() => /Waits for you/.test(document.querySelector('main .draft-card')?.textContent || '')) && (await st(p)).drafts.length === before)
const emailOn = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); return Object.entries(s.conn || {}).some(([a, c]) => /Gmail|Outlook|Google Workspace/.test(a) && c?.status === 'connected') })
// A double click: 2 clicks in the same tick, before React re-renders the card.
await p.evaluate(() => { const bt = document.querySelector('main .draft-card .apv-go'); bt.click(); bt.click() }); await wt(500)
if (emailOn) {
  const ds = (await st(p)).drafts
  ok('retry: a double click on Approve makes 1 record, not 2', ds.length - before === 1, `${before} -> ${ds.length}`)
  ok('hitl: after approving, the card shows the decision (Sent at a time) and its actions are gone', await p.evaluate(() => { const c = document.querySelector('main .draft-card'); return c.classList.contains('decided') && /Sent \d/.test(c.textContent) && !c.querySelector('.apv-go') }))
  await p.reload({ waitUntil: 'networkidle0' }); await wt(600)
  ok('retry: after a reload there is still 1 record and the card still reads Sent', (await st(p)).drafts.length - before === 1 && await p.evaluate(() => /Sent \d/.test(document.querySelector('main .draft-card')?.textContent || '')))
} else {
  ok('hitl: with no email connected, Approve asks to connect first (a permission check)', await until(() => !!document.querySelector('[role=dialog]')), await hash())
  ok('retry: asking to connect saves nothing', (await st(p)).drafts.length === before)
  await p.keyboard.press('Escape'); await wt(200)
}

/* ---------- edit, save for later, send ---------- */
await go(p, '/home', 500)
await ask('Research Northstar Bio')
await until(() => !!document.querySelector('main .draft-card .apv-go'), null, 9000)
const b2 = (await st(p)).drafts.length
await p.evaluate(() => [...document.querySelectorAll('main .draft-card .link-button')].find(x => /Edit/.test(x.textContent)).click()); await wt(200)
const EDIT = 'Edited before approving, 8 Nov.'
await p.evaluate(t => { const ta = document.querySelector('main .draft-card textarea'); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(ta, ta.value + '\n\n' + t); ta.dispatchEvent(new Event('input', { bubbles: true })) }, EDIT)
await p.evaluate(() => [...document.querySelectorAll('main .draft-card .link-button')].find(x => /Done editing/.test(x.textContent)).click()); await wt(200)
await p.reload({ waitUntil: 'networkidle0' }); await wt(700)
ok('edit: an edit made before approving survives a reload', await p.evaluate(t => (document.querySelector('main .draft-card')?.textContent || '').includes(t) || JSON.parse(localStorage.getItem('raya_state_v1')).chats.some(c => c.messages.some(m => m.result?.draft?.body?.includes(t))), EDIT))
await p.evaluate(() => document.querySelector('main .draft-card .apv-later')?.click()); await wt(300)
const saved = (await st(p)).drafts.filter(d => d.body?.includes(EDIT))
ok('edit: Save for later stores 1 draft, with the edit, status saved', saved.length === 1 && saved[0].status === 'saved' && (await st(p)).drafts.length - b2 === 1, JSON.stringify(saved.map(d => d.status)))
ok('hitl: a saved draft reads Saved for later and offers Send now', await p.evaluate(() => /Saved for later/.test(document.querySelector('main .draft-card')?.textContent || '') && [...document.querySelectorAll('main .draft-card .link-button')].some(x => /Send now/.test(x.textContent))))

/* ---------- decline ---------- */
// OpenDots' review card offers Approve or Decline. Declining sends and saves nothing but the decision; Undo asks again.
await go(p, '/home', 500)
await ask('Research Acme Corp')
await until(() => !!document.querySelector('main .draft-card .apv-decline'), null, 9000)
const d0 = (await st(p)).drafts.length
await p.evaluate(() => document.querySelector('main .draft-card .apv-decline').click()); await wt(300)
const dec = (await st(p)).drafts
ok('decline: Decline records 1 skipped draft and sends nothing', dec.length - d0 === 1 && dec[0].status === 'skipped' && !dec[0].sentAt, dec[0]?.status)
ok('decline: the card reads Declined and its actions are gone', await p.evaluate(() => { const c = document.querySelector('main .draft-card'); return /Declined/.test(c.querySelector('.approval-card-badge')?.textContent || '') && !c.querySelector('.apv-go') }))
await p.evaluate(() => [...document.querySelectorAll('main .draft-card .link-button')].find(x => /Undo/.test(x.textContent)).click()); await wt(300)
ok('decline: Undo removes the decision and the card asks again', (await st(p)).drafts.length === d0 && await p.evaluate(() => !!document.querySelector('main .draft-card .apv-go')))

/* ---------- stop ---------- */
// A running job can be stopped: steps after it read Not run, nothing is saved, and Run again starts it over.
await go(p, '/home', 500)
await ask('Research Northstar Bio')
await until(() => [...document.querySelectorAll('main .run-answer > .run .tool-call-status')].some(x => x.classList.contains('done')), null, 5000)
ok('stop: a running job shows Stop', await p.evaluate(() => !!document.querySelector('main .run-stop')))
await p.evaluate(() => document.querySelector('main .run-stop').click()); await wt(1800)
const stopped = await p.evaluate(() => { const r = document.querySelector('main .run-answer > .run'); return { head: r.querySelector('.tool-call-head')?.textContent.trim(), rows: [...r.querySelectorAll('.tool-call-status')].map(x => x.textContent.trim()), out: !!r.querySelector('.run-out'), stop: !!r.querySelector('.run-stop'), end: r.querySelector('.run-end')?.innerText || '' } })
ok('stop: the run ends where you stopped it: Stopped after N of M, later steps Not run', /^Stopped after \d+ of \d+ steps?$/.test(stopped.head) && stopped.rows.includes('Stopped') && stopped.rows.at(-1) === 'Not run' && !stopped.out && !stopped.stop, JSON.stringify(stopped))
ok('stop: it says nothing was saved and offers Run again', /Nothing was saved/.test(stopped.end) && /Run again/.test(stopped.end))
await p.reload({ waitUntil: 'networkidle0' }); await wt(500)
ok('stop: a reload keeps it stopped, with no result', await p.evaluate(() => /^Stopped after/.test(document.querySelector('main .run-answer > .run .tool-call-head')?.textContent.trim() || '') && !document.querySelector('main .run-answer > .run .run-out')))
await p.evaluate(() => [...document.querySelectorAll('main .run-end button')].find(b => /Run again/.test(b.textContent)).click())
ok('stop: Run again starts a fresh run in the same chat', await until(() => document.querySelectorAll('main .run-answer > .run').length === 2, null, 4000))

/* ---------- failed step ---------- */
// The CRM sign-in expired: the risk job starts, its 1st step fails with the reason, later steps are not run, nothing is charged,
// and Reconnect or Try again are offered. The agent status says Needs you.
ok('failed: setup, credits set', await setCredits(500))
await go(p, '/settings/workspace', 300)
await put(p, `const a = ['Salesforce', 'HubSpot', 'HighLevel', 'Zoho CRM', 'Pipedrive', 'Attio'].find(x => s.conn?.[x]?.status === 'connected'); s.conn[a] = { ...s.conn[a], status: 'expired', failedAt: new Date().toISOString() }`)
await go(p, '/home', 500)
const cF = (await st(p)).billing.credits
await ask('Find stalled deals in my pipeline')
await until(() => !!document.querySelector('main .run-answer > .run .run-end'), null, 6000)
const failed = await p.evaluate(() => { const r = document.querySelector('main .run-answer > .run'); return { head: r?.querySelector('.tool-call-head')?.textContent.trim(), rows: [...(r?.querySelectorAll('.tool-call-status') || [])].map(x => x.textContent.trim()), note: r?.querySelector('.tool-call-row.fail .tool-call-note')?.textContent || '', end: r?.querySelector('.run-end')?.innerText || '', alert: r?.querySelector('.run-end')?.getAttribute('role'), out: !!r?.querySelector('.run-out'), chip: document.querySelector('.agent-state-topic')?.className || '', badge: document.querySelector('.agent-state-badge')?.textContent || '' } })
ok('failed: the failing step says Failed and why; later steps read Not run', failed.rows[0] === 'Failed' && failed.rows.slice(1).every(x => x === 'Not run') && /sign-in expired/.test(failed.note), JSON.stringify(failed))
ok('failed: the header says where it stopped and there is no result', /^Stopped at step 1 of \d+$/.test(failed.head) && !failed.out, failed.head)
ok('failed: an alert offers Reconnect and Try again', failed.alert === 'alert' && /Reconnect/.test(failed.end) && /Try again/.test(failed.end), failed.end)
ok('failed: nothing is charged', (await st(p)).billing.credits === cF, `${cF} -> ${(await st(p)).billing.credits}`)
ok('failed: the status says Needs you and the topic chip stops spinning', /Needs you/.test(failed.badge) && /needs/.test(failed.chip), failed.badge + ' | ' + failed.chip)

/* ---------- overlap ---------- */
// A 2nd ask while a run is going: it is answered (here an insight on deal risk), and the run keeps going to its end, in order.
await go(p, '/home', 500)
await ask('Research Limon Industries')
await until(() => !!document.querySelector('main .run-answer > .run .tool-call-steps'), null, 5000) // the run has started
await ask('Which deals are at risk?', true)
const answered = await until(() => { const id = location.hash.split('/chat/')[1]; const c = JSON.parse(localStorage.getItem('raya_state_v1')).chats.find(x => x.id === id); return c && c.messages.filter(m => m.role === 'assistant').length >= 2 }, null, 5000)
const finished = await until(() => /^Ran /.test(document.querySelector('main .run-answer > .run .tool-call-head')?.textContent.trim() || ''), null, 9000)
const order = await p.evaluate(() => { const id = location.hash.split('/chat/')[1]; return JSON.parse(localStorage.getItem('raya_state_v1')).chats.find(x => x.id === id).messages.map(m => m.role[0] + (m.kind ? ':' + m.kind : '')) })
ok('overlap: a 2nd ask during a run is answered, and the run still finishes', answered && finished, order.join(' '))
ok('overlap: messages stay in the order they were asked', /^u a:run u a/.test(order.join(' ')), order.join(' '))

/* ---------- recover ---------- */
ok('recover: setup, credits topped up so earlier runs cannot block this one', await setCredits(1000))
const c0 = (await st(p)).billing?.credits
await ask('Research Helix Data')
await until(() => [...document.querySelectorAll('main .run-answer > .run .tool-call-status')].filter(x => x.classList.contains('done')).length >= 1, null, 4000)
const mid = await rowStates()
await p.reload({ waitUntil: 'networkidle0' }); await wt(300)
const after = await rowStates()
const doneMid = mid.rows.filter(x => x === 'done').length, doneAfter = after?.rows.filter(x => x === 'done').length ?? -1
ok('recover: a reload mid-run resumes it, not from step 1', after && (doneAfter >= doneMid || after.expanded === 'false'), `mid ${mid.rows} after ${after?.rows} ${after?.head}`)
await until(() => /^Ran /.test(document.querySelector('main .run-answer > .run .tool-call-head')?.textContent.trim() || ''), null, 8000)
const sR = await st(p)
ok('recover: 1 run, charged once, after the reload', (await runs()) === 1 && c0 - sR.billing.credits === (s0.billing.credits - s1.billing.credits), `${c0} -> ${sR.billing.credits}`)

/* ---------- pick ---------- */
await go(p, '/home', 500)
await ask('Research an account for me')
const pick = await until(() => /Which company\?/.test(document.querySelector('main .thread')?.innerText || '') && !!document.querySelector('main .chat-chips .btn'), null, 5000)
ok('pick: a job that needs an account asks which one', pick && !(await runs()), await p.evaluate(() => document.querySelector('main .thread')?.innerText.slice(-200)))
if (pick) {
  await p.evaluate(() => document.querySelector('main .chat-chips .btn').click())
  ok('pick: picking an account runs the job on it', await until(() => !!document.querySelector('main .run-answer > .run .tool-call-steps'), null, 5000))
}

/* ---------- unmatched ---------- */
await go(p, '/home', 500)
await ask('zzqx blorp vrrm')
ok('unmatched: an ask no job takes lists what Raya can run', await until(() => /Here is what I can run now/.test(document.querySelector('main .thread')?.innerText || ''), null, 4000) && !(await runs()))

/* ---------- connect ---------- */
await newUser(p)
await go(p, '/home', 600)
await ask('Which deals are at risk?')
const conn = await until(() => /Connect your CRM|can't see your deals/i.test(document.querySelector('main .thread')?.innerText || ''), null, 5000)
ok('connect: a job that needs a missing app says so and offers to connect', conn && !(await runs()), await p.evaluate(() => document.querySelector('main .thread')?.innerText.slice(-240)))
const alt = await p.evaluate(() => { const bt = [...document.querySelectorAll('main .thread button')].find(x => /sample deals/i.test(x.textContent)); bt?.click(); return bt ? bt.textContent.trim() : null })
const altRan = await until(() => /^Ran /.test(document.querySelector('main .run-answer > .run .tool-call-head')?.textContent.trim() || ''), null, 9000)
ok('connect: the sample run is offered and runs', alt && altRan, JSON.stringify({ alt, credits: (await st(p)).billing?.credits, toast: await p.evaluate(() => document.querySelector('.toast')?.innerText || ''), tail: await p.evaluate(() => document.querySelector('main .thread')?.innerText.slice(-200)) }))

/* ---------- credits ---------- */
await fresh(p, '/home')
ok('credits: setup, balance set to 0', await setCredits(0))
const cBefore = (await st(p)).billing.credits
await fill('main textarea', 'Research Acme Corp'); await p.keyboard.press('Enter')
await until(() => /Out of credits/.test(document.querySelector('.toast')?.innerText || ''), null, 4000) // after the thinking beat
const toast = await p.evaluate(() => document.querySelector('.toast')?.innerText || '')
ok('credits: out of credits blocks the run with a way to add credits', /Out of credits/.test(toast) && /Add credits/.test(toast) && !(await runs()), toast)
ok('credits: a blocked run charges nothing', (await st(p)).billing.credits === cBefore)

ok('a11y: the agent status badge is announced (role=status, aria-live)', await (async () => { await go(p, acmeChat.slice(1), 600); return p.evaluate(() => [...document.querySelectorAll('.agent-state-badge')].every(x => x.getAttribute('role') === 'status' && x.getAttribute('aria-live') === 'polite')) })())
ok('0 console errors through every flow', errs.length === 0, errs.slice(0, 5).join('\n'))
await b.close()
done()
