// Build your CRM (11 Nov 2026, after the call with Suraj Sharma; Mothi: "to make it liquid saas").
// Part 1 runs the headless proposal (src/blueprint). Part 2 drives #/build: say it, answer, build, open what was built, undo.
// Run: BASE=http://localhost:5175/ node tests/build.test.mjs
import { launch, page, fresh, go, newUser, suite, wt } from './lib.mjs'
const { ok, done } = suite('build')
const b = await launch(); const p = await page(b, 1440, 1500); await fresh(p, '/home'); await wt(600)

const M = await p.evaluate(async () => {
  const Q = await import('/src/blueprint/questions.js'), { blueprint } = await import('/src/blueprint/generate.js'), { readSheet } = await import('/src/blueprint/ingest.js'), { parseCsv } = await import('/src/contactImport.js')
  const t1 = 'We sell a subscription. Most customers start on a free trial. The founders sell.', r1 = Q.read(t1), a1 = Q.answersOf(t1), b1 = blueprint(a1)
  const a2 = Q.answersOf('We make software.', { pay: 'usage', sells: 'team', motion: ['events'], slips: ['payments', 'stalls'] }), b2 = blueprint(a2)
  const none = Q.answersOf('We make software.'), a3 = Q.answersOf(t1, { pay: 'oneoff' })
  const tAm = 'Subscription customers. Renewals sneak up on me and some go quiet.', am = blueprint(Q.answersOf(tAm, {}, 'am'), 'am'), tS = 'Inbound demo requests and events. Trials end and we never hear back.', sdr = blueprint(Q.answersOf(tS, { slips: ['leads', 'events', 'trials'] }, 'sdr'), 'sdr')
  const known = { person: [{ key: 'Name', label: 'Name' }, { key: 'Email', label: 'Email' }, { key: 'Title', label: 'Title' }] }
  const people = readSheet('Customers.csv', parseCsv('Name,Email,Plan,MRR\nJane Doe,jane@a.com,Pro,$400\nRavi K,ravi@b.com,Starter,$90'), known)
  const rows = ['Name,Tier,Seats,Signed'].concat(Array.from({ length: 7 }, (_, i) => `Co ${i},${['Gold', 'Silver'][i % 2]},${i * 10 + 5},2026-0${i + 1}-15`)).join('\n'), list = readSheet('partner_accounts', parseCsv(rows), known)
  const grounded = items => items.every(x => x.title && x.detail && x.why && (x.cmd || x.to))
  const RS = await import('/src/blueprint/research.js'), r = RS.research('raya.ai'), ra = Q.answersOf(RS.researchText(r)), slipsQ = Q.questionsFor('admin')[3]
  const res = { dom: [RS.domainOf('ben@raya.ai'), RS.domainOf('jo@gmail.com'), RS.domainOf('nobody'), RS.research('unknown.io')], sample: r.sample, pages: r.facts.every(f => f.text && f.page), vals: [ra.values.pay, ra.values.sells, ra.values.motion.join()], page: RS.pageOf(r, 'Per seat'), left: Q.pending(RS.researchText(r)).map(q => q.id).join(),
    suggest: Q.suggestFor(slipsQ, ra.values).join(), noSuggest: Q.suggestFor(slipsQ, { pay: 'oneoff', motion: ['outbound'] }).length, goals: slipsQ.options.map(o => o[4]).join() }
  const seats = { qs: ['admin', 'am', 'sdr'].map(r => Q.questionsFor(r).map(q => q.id).join()), amAsk: Q.questionsFor('am')[1].ask, amPending: Q.pending(tAm, {}, 'am').length, am: am.map(x => [x.id, !!x.cmd, !!x.ask]), sdr: sdr.map(x => [x.id, !!x.cmd, !!x.ask]), sdrAsk: Q.questionsFor('sdr')[1].ask }
  return { res, seats, heard: Object.fromEntries(Object.entries(r1.heard).map(([k, v]) => [k, v.map(x => x.value + '|' + x.phrase)])), open: Q.pending(t1).map(q => q.id), ready1: Q.pending(t1).map(q => q.id).join() === 'slips' && Q.pending(t1, { slips: [] }).length === 0,
    b1: b1.map(x => x.id), why1: b1.find(x => x.id === 'object:trial')?.why, g: grounded(b1) && grounded(b2), b2: b2.map(x => x.id), why2: b2.find(x => x.id === 'object:usage')?.why,
    chase: b2.find(x => x.id === 'automation:payments').cmd.auto.steps.map(s => s[0]).join(), needs: b2.some(x => x.id === 'object:subscription'), planType: b1.find(x => x.id === 'object:subscription').cmd.object.fields.find(f => f.key === 'plan').type,
    none: [Q.pending('We make software.').length, blueprint(none).length], picked: [a3.values.pay, a3.source['pay:oneoff']], same: JSON.stringify(blueprint(a1)) === JSON.stringify(b1),
    people: [people.object, people.isNew, people.count, people.items.map(x => x.id).join(), people.columns.map(c => c.type).join(), people.items.at(-1).cmd.rows[0]],
    list: [list.object, list.isNew, list.columns.map(c => c.type).join(), list.columns[1].options?.join(), list.items.map(x => x.kind).join()], bad: readSheet('x', parseCsv('Name'), known).problem }
})
ok('Read: the description answers 3 of 4 questions, each with the words it was read from; "none of these" answers the last', M.heard.pay[0] === 'subscription|subscription' && /plg\|free trial/.test(M.heard.motion[0]) && /founder/.test(M.heard.sells[0]) && M.open.join() === 'slips' && M.ready1, JSON.stringify(M.heard))
ok('Propose: a subscription and a free trial give Subscriptions, Trials and 2 deal fields', M.b1.join() === 'object:subscription,field:deal.x_plan,field:deal.x_seats,object:trial', M.b1.join())
ok('Propose: every item has what it is, why it is here and something to do, and the why quotes the person', M.g && /You wrote "free trial"/.test(M.why1) && /You answered "By usage"/.test(M.why2), `${M.why1} | ${M.why2}`)
ok('Propose: a failed payment chase is write, wait, write, wait, then a call, and it brings the list it needs', M.chase === 'email,wait,email,wait,call' && M.needs, M.chase)
ok('Propose: events are already in Raya, a sales team is pointed to routing, and nothing is added for either', ['have:events', 'next:team', 'automation:stalls'].every(x => M.b2.includes(x)), M.b2.join())
ok('Honest: no plan names are made up. Plan is a text field', M.planType === 'text')
ok('Honest: a description that answers nothing gives no proposal and leaves all 4 questions to ask', M.none[0] === 4 && M.none[1] === 0)
ok('A picked answer wins over what was read, and the same answers give the same proposal', M.picked[0] === 'oneoff' && /You answered/.test(M.picked[1]) && M.same)
const R = M.res
ok('Research: a work email gives the domain; a personal address or a bad one gives none; an unknown site gives no result', R.dom[0] === 'raya.ai' && R.dom[1] === null && R.dom[2] === null && R.dom[3] === null, JSON.stringify(R.dom))
ok('Research: every fact names its page, the result is marked a sample, and a phrase can be traced to its page', R.pages && R.sample === true && R.page === 'pricing page')
ok('Research: the facts answer 3 of 4 questions, and "sales teams" as the customer is not read as who sells', R.vals.join('|') === 'subscription|team|plg,inbound' && R.left === 'slips', JSON.stringify(R.vals))
ok('Suggest: a subscription with a free trial ticks 3 of 5, each tied to 1 of the 3 problems. Nothing to go on ticks nothing', R.suggest === 'trials,payments,renewals' && R.noSuggest === 0 && R.goals === 'Activation,Retention,Retention,Conversion,Conversion', R.suggest)
const S = M.seats, has = (list, id, cmd, ask) => list.some(x => x[0] === id && x[1] === cmd && x[2] === ask)
ok('Seats: an admin gets 4 questions, an account manager 2, an SDR 2, each in its own words', S.qs.join(' | ') === 'motion,pay,sells,slips | pay,slips | motion,slips' && /catch early/.test(S.amAsk) && /chase for you/.test(S.sdrAsk), S.qs.join(' | '))
ok('Account manager: jobs to build, pages to open, and the shared list shown as needing an admin', S.amPending === 0 && has(S.am, 'object:subscription', false, true) && has(S.am, 'show:renewal', false, true) && has(S.am, 'automation:renewals', true, false) && has(S.am, 'automation:usage', true, false) && has(S.am, 'have:/customers', false, false), JSON.stringify(S.am))
ok('SDR: 3 follow-up jobs to build; the Trials list needs an admin', has(S.sdr, 'automation:leads', true, false) && has(S.sdr, 'automation:events', true, false) && has(S.sdr, 'automation:trials', true, false) && has(S.sdr, 'object:trial', false, true) && has(S.sdr, 'have:/review', false, false), JSON.stringify(S.sdr))
ok('Ingest: an Email column makes the rows people; Plan and MRR are new fields; MRR is read as currency', M.people[0] === 'person' && !M.people[1] && M.people[2] === 2 && M.people[3] === 'field:person.x_plan,field:person.x_mrr,import:person' && M.people[4] === 'text,email,text,currency' && M.people[5].x_mrr === 400 && M.people[5].Email === 'jane@a.com', JSON.stringify(M.people))
ok('Ingest: a sheet with no Email, Amount, Stage or Website is its own list; types come from the values', M.list[0] === 'partner-accounts' && M.list[1] && M.list[2] === 'text,select,number,date' && M.list[3] === 'Gold,Silver' && M.list[4] === 'object,import', JSON.stringify(M.list))
ok('Ingest: a sheet with no rows is refused', /header row/.test(M.bad))

// In the app. The onboarding is a Raya chat: a thread, nudges above the box, 1 approval card.
const text = sel => p.evaluate(s => document.querySelector(s)?.innerText || '', sel)
const thread = '.thread-col', foot = '.chat-foot'
const press = async (scope, re) => { await p.evaluate((c, r) => [...document.querySelectorAll(c + ' button')].find(x => new RegExp(r).test(x.textContent.trim()))?.click(), scope, re); await wt(500) }
const type = async t => { await p.click(foot + ' textarea'); await p.keyboard.type(t); await p.keyboard.press('Enter'); await wt(500) }
const nudges = () => p.evaluate(() => [...document.querySelectorAll('.agent-chat-chips .starter')].map(x => x.textContent.trim()))
const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('raya_state_v1')).build)
const built = async k => { for (let i = 0; i < 40; i++) { if (Object.keys((await saved()).done || {}).length >= k && !(await text(thread)).includes('Building ·')) return true; await wt(150) } return false }
await go(p, '/build', 1200)
const r0 = await text(thread)
ok('Research: before asking anything, Raya shows what it found for the sign-up email, each fact with its page, marked a sample', /You signed up as ben@raya\.ai, so I looked up raya\.ai/.test(r0) && /Per seat plans, billed yearly\. From the pricing page\./.test(r0) && /Sample research\. This prototype cannot open a website/.test(r0) && /Is this your business\?/.test(r0) && /step 2 of 5/.test(r0) && /Look up raya\.ai/.test(r0), r0.slice(0, 300))
await press(thread, '^Not quite$')
const start = await p.evaluate(() => ({ h1: document.querySelector('main h1')?.innerText, h1s: document.querySelectorAll('main h1').length, boxes: document.querySelectorAll('main textarea').length, cards: document.querySelectorAll('main .card, main .approval-card, main .data-table').length, pill: !!document.querySelector('.ask-pill'), mode: !!document.querySelector('main .mode-pill') }))
ok('Start: 1 line and 1 prompt box. No second ask box, no mode menu, nothing else', /Raya builds your CRM/.test(start.h1) && start.h1s === 1 && start.boxes === 1 && start.cards === 0 && !start.pill && !start.mode, JSON.stringify(start))
await p.click('main textarea'); await p.keyboard.type('We sell a subscription. Most customers start on a free trial. The founders sell.'); await p.keyboard.press('Enter'); await wt(700)
const choices = () => p.evaluate(() => [...document.querySelectorAll('.thread-col .choices:not(.done) .choice')].map(x => x.innerText.replace(/\s+/g, ' ').trim()))
const t1 = await text(thread), c1 = await choices()
ok('Understanding: 1 card shows your business as Raya sees it, row by row: the answer, the words it came from, what it adds, and what is not known yet', /Your business, as Raya understands it\s*3 of 4 known/.test(t1) && /How they pay\s*A subscription\s*Change\s*From "subscription"\.\s*Adds Subscriptions, and Plan and Seats on deals\./.test(t1) && /How customers find you\s*A free trial or free plan\s*Change\s*From "free trial"\.\s*Adds a Trials list\./.test(t1) && /What slips through\s*Not known yet\. I will ask\./.test(t1), t1.slice(0, 400))
ok('Steps: Raya shows its plan, with the step it is on', /Raya's plan · step 2 of 4/.test(t1) && /Read what you said/.test(t1) && /Ask what is missing: 1 question left/.test(t1) && /Build it/.test(t1))
ok('Question: only the 1 left is asked, as a card whose options say what each one does', /What slips through today\?/.test(t1) && /Last question\. Pick any that apply\./.test(t1) && !/How do they pay\?/.test(t1) && c1.length === 5 && /^B Failed payments Retention\. Write, wait 3 days, write again, then a call task\.$/.test(c1[1]) && !/Your setup is ready/.test(t1), JSON.stringify(c1))
ok('Nudges: none while a question is open, so there is 1 way to answer on screen', (await nudges()).length === 0)
await p.evaluate(() => document.querySelector('.thread-col [aria-label="Change: How do they pay?"]')?.click()); await wt(300); await p.evaluate(() => [...document.querySelectorAll('[role="menu"] button, [role="menuitem"], .menu button')].find(x => /By usage/.test(x.textContent))?.click()); await wt(400)
const tc = await text(thread)
ok('Generative: a fact is changed in place from its own menu, and the plan follows', /How they pay\s*By usage\s*Change\s*You said so\.\s*Adds Usage accounts, and Committed spend on deals\./.test(tc) && (await saved()).picked.pay === 'usage', tc.slice(0, 500))
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); delete s.build.picked.pay; localStorage.setItem('raya_state_v1', JSON.stringify(s)) }); await go(p, '/home', 300); await go(p, '/build', 900)
await type('purple elephants')
ok('Chat: a reply Raya cannot read is said so, the question stays, nothing is picked', /I did not catch that/.test(await text(thread)) && (await choices()).length === 5 && !(await saved()).picked.slips)
await p.focus('.thread-col .choices'); await wt(150)
ok('Suggested: the card opens with 3 ticked, and says why', await p.evaluate(() => document.querySelectorAll('.thread-col .choice.on').length === 3 && /I ticked 3 that a business like yours usually needs/.test(document.querySelector('.thread-col .choices').innerText)))
await p.keyboard.press('a'); await p.keyboard.press('c'); await wt(200)
ok('Keys: letters tick and untick options on the card', await p.evaluate(() => document.querySelectorAll('.thread-col .choice.on').length === 1 && /Failed payments/.test(document.querySelector('.thread-col .choice.on').innerText)))
await p.keyboard.press('Enter'); await wt(500)
const t3 = await text(thread)
ok('Answer: it joins the thread as your message, and Raya says what it adds', /What slips through today\?\s*Failed payments\s*Change\s*Write, wait 3 days, write again, then a call task\./.test(t3), t3.slice(-600))
ok('Proposal: the setup as a list to untick from, then 1 card with Build it and Not now. Nothing added yet', /Untick anything you do not want\. Nothing is added yet\./.test(t3) && /Subscriptions\. A new list\.\s*Company\s*Plan\s*Status\s*Monthly amount\s*Renewal date/.test(t3) && /Chase a failed payment\. A follow-up job, a draft until you publish it\.\s*Email, for your approval\s*Wait 3 days\s*Email, for your approval\s*Wait 3 days\s*Call task/.test(t3) && /Your setup is ready/.test(t3) && /2 lists, 2 fields, 1 follow-up job/.test(t3) && /Build it/.test(t3) && /Not now/.test(t3) && !/Added/.test(t3) && /step 3 of 4/.test(t3) && await p.evaluate(() => document.querySelectorAll('.thread-col .choice[role=checkbox]').length === 5), t3.slice(-500))
await p.evaluate(() => [...document.querySelectorAll('.thread-col .choice[role=checkbox]')].find(x => /Seats/.test(x.getAttribute('aria-label')))?.click()); await wt(300)
ok('Generative: unticking a change takes it out of the build, and the card says so', /Build 4 changes/.test(await text(thread)) && /2 lists, 1 field, 1 follow-up job/.test(await text(thread)))
await p.evaluate(() => [...document.querySelectorAll('.thread-col .choice[role=checkbox]')].find(x => /Seats/.test(x.getAttribute('aria-label')))?.click()); await wt(300)
await press(thread, '^Build it$')
const mid = await text(thread)
ok('Building: the plan runs its last step, 1 thing at a time, with a count', /Building · \d of 5/.test(mid), mid.slice(0, 200))
ok('Built: all 5 are made', await built(5))
const t4 = await text(thread), nav = await text('nav, .sidebar, aside'), n4 = await nudges()
ok('Built: the card says Built with Undo, each line says Added, and the lists are in the sidebar', /Your CRM is built/.test(t4) && /Undo/.test(t4) && (t4.match(/Added/g) || []).length === 5 && /\nDone\n/.test(t4) && /Subscriptions/.test(nav) && /Trials/.test(nav), t4.slice(-300))
ok('Nudges: after the build they are the next moves', n4.join('|') === 'Open Subscriptions|Open the follow-up job|Bring my data', n4.join('|'))
await press(foot, '^Bring my data$')
ok('Data: Raya asks for the rows in the box', /Paste the rows into the box below/.test(await text(thread)))
await p.evaluate(() => { const el = document.querySelector('.chat-foot textarea'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, 'Name,Email,Plan\nJane Doe,jane@yourco.com,Pro\nRavi K,ravi@yourco.com,Starter'); el.dispatchEvent(new Event('input', { bubbles: true })) }); await wt(200); await p.click(foot + ' .send'); await wt(600)
const t5 = await text(thread)
ok('Data: pasted rows are read in the chat, and their changes wait on the same card', /2 rows, 3 columns\. It has a column called Email, so these are people\./.test(t5) && /2 more changes ready/.test(t5) && /2 rows into People/.test(t5), t5.slice(-400))
await go(p, '/crm/subscription', 1400)
ok('The new list opens as a grid with its fields', /Subscriptions/.test(await text('main')) && /Monthly amount/.test(await text('main')) && /Renewal date/.test(await text('main')), (await text('main')).slice(0, 200))
await go(p, '/automations', 1400)
ok('The job is in Automations as a draft', /Chase a failed payment/.test(await text('main')))
await go(p, '/build', 1200); await press(thread, '^Not now$')
ok('Not now adds nothing, and can be taken back', (await saved()).later === true && Object.keys((await saved()).done).length === 5 && (await nudges()).includes('Build it now'))
await p.evaluate(() => [...document.querySelectorAll('.thread-col .approval-card button')].find(x => /^Undo$/.test(x.textContent))?.click()); await wt(300)
await press(thread, '^Not now$'); await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('raya_state_v1')); s.build.sheet = null; s.build.later = false; localStorage.setItem('raya_state_v1', JSON.stringify(s)) }); await go(p, '/home', 300); await go(p, '/build', 1000)
await p.evaluate(() => [...document.querySelectorAll('.thread-col .approval-card button')].find(x => /^Undo$/.test(x.textContent))?.click()); await wt(500)
const nav2 = await text('nav, .sidebar, aside'), after = await text(thread)
await go(p, '/automations', 1200)
ok('Undo on the built card takes the whole build back: lists, fields and the job', !/Added/.test(after) && !/Subscriptions/.test(nav2) && !/Chase a failed payment/.test(await text('main')), after.slice(-200))

// Files and voice: every way in.
// Sample files to drop in: a text doc, a sheet, and 2 that cannot be read (the image and the PDF are 4 bytes each, not real ones).
const DROP = new URL('./fixtures/drop', import.meta.url).pathname
const attach = async (sel, names) => { const input = await p.$(sel + ' input[type=file]'); await input.uploadFile(...names.map(x => `${DROP}/${x}`)); await wt(500) }
await go(p, '/build', 900); await press('main', '^Start again$'); await wt(300)
const ways = await p.evaluate(() => ({ mic: !!document.querySelector('main .composer [aria-label="Dictate"]'), attach: !!document.querySelector('main .composer [aria-label="Attach a file"]'), note: document.querySelector('.home-fall')?.innerText }))
ok('Ways in: the box takes typing, the mic and files, and says so', ways.mic && ways.attach && /Type it, say it with the mic, or drop a file/.test(ways.note), JSON.stringify(ways))
await attach('main .composer', ['how-we-sell.md', 'pricing-page.png', 'deck.pdf']); await p.click('main .composer .send'); await wt(700)
const f1 = await text(thread)
ok('Files: a text doc is read like something you said, and each row names the file it came from', /how-we-sell\.md[\s\S]*Read\. What I took from it/.test(f1) && /How they pay\s*By usage\s*Change\s*From "by usage" in how-we-sell\.md\./.test(f1) && /Who sells\s*A sales team with a manager\s*Change\s*From "sales team" in how-we-sell\.md\./.test(f1) && /4 of 4 known/.test(f1), f1.slice(0, 700))
ok('Files: an image and a PDF are kept by name, and Raya says it cannot read them', /pricing-page\.png[\s\S]*An image\. This prototype cannot read images, so I kept only its name\./.test(f1) && /deck\.pdf[\s\S]*A PDF I cannot read in this prototype\. Paste its text, or tell me what it says\./.test(f1))
ok('Files: nothing is taken from a file Raya could not read', !/pricing page/.test(f1) && (await saved()).docs.length === 1)
await attach(foot, ['customers.csv']); await p.click(foot + ' .send'); await wt(700)
const f2 = await text(thread)
ok('Files: a dropped sheet is read as a sheet, and its rows and new field join the setup', /customers\.csv[\s\S]*Read as a sheet/.test(f2) && /2 rows, 3 columns\. It has a column called Email, so these are people\./.test(f2) && /2 rows into People/.test(f2) && /Plan on people/.test(f2), f2.slice(-500))

// The other 2 seats.
// The other 2 seats.
await go(p, '/build', 1000); await press('main', '^Start again$'); await wt(300)
await press('main', '^SDR$')
ok('SDR: the start speaks to an SDR', /where your leads come from/i.test(await text('main h1')))
await p.click('main textarea'); await p.keyboard.type('Inbound demo requests and events.'); await p.keyboard.press('Enter'); await wt(600)
const s1 = await text(thread)
ok('SDR: the 1 question left is in SDR words', /setting Raya up as an SDR/.test(s1) && /What should Raya chase for you\?/.test(s1) && (await choices()).some(x => /Every new lead/.test(x)), s1.slice(0, 240))
await press(thread, 'Every new lead'); await press(thread, 'Trials about to end'); await press(thread, '^Continue$')
const s2 = await text(thread)
ok('SDR: the card offers 3 jobs, 1 of them suggested from "events", and says the Trials list needs an admin', /Your follow-up is ready/.test(s2) && /3 follow-up jobs/.test(s2) && /1 change needs an admin, so it is not added: Trials/.test(s2) && /Needs an admin/.test(s2) && !(await nudges()).includes('Bring my data'), s2.slice(-300))
await press(thread, '^Build it$'); await built(3)
const cs = await p.evaluate(() => JSON.parse(localStorage.getItem('raya_crm_settings_v1') || '{}').customs?.map(o => o.id).join())
ok('SDR: Build it adds the 3 jobs and no list', /Your follow-up is set/.test(await text(thread)) && !/trial/.test(cs || ''), cs)
await p.evaluate(() => [...document.querySelectorAll('.thread-col .approval-card button')].find(x => /^Undo$/.test(x.textContent))?.click()); await wt(400)
await press('main', '^Start again$'); await press('main', '^Account manager$')
ok('Account manager: the start speaks to an account manager', /which customers you look after/i.test(await text('main h1')))
await press('main', '^Admin$')

// On Home, for a new workspace: research first, then the rest.
await newUser(p, { onboarding: true })
const h0 = await p.evaluate(() => ({ hash: location.hash, t: document.querySelector('.thread-col')?.innerText || '', skip: [...document.querySelectorAll('main button')].some(x => /^Skip for now$/.test(x.textContent)), pill: !!document.querySelector('.ask-pill') }))
ok('Home, new workspace: the first thing on Home is what Raya found about your company, with Skip for now', /home/.test(h0.hash) && /I looked up raya\.ai/.test(h0.t) && /Is this your business\?/.test(h0.t) && h0.skip && !h0.pill, h0.t.slice(0, 120))
await press(thread, '^Yes, that is us$')
const h2 = await text(thread)
ok('Home, new workspace: after Yes, each row of the business card still names its page, and only 1 question is left', /How they pay\s*A subscription\s*Change\s*From "Per seat" on the pricing page\./.test(h2) && /Who sells\s*A sales team with a manager\s*Change\s*From "account executives" on the careers page\./.test(h2) && /step 3 of 5/.test(h2) && /What slips through today\?/.test(h2) && !/How do they pay\?/.test(h2), h2.slice(0, 500))
ok('Home, new workspace: the last question comes with 3 suggestions ticked', await p.evaluate(() => document.querySelectorAll('.thread-col .choice.on').length === 3))
await press(thread, '^Continue$'); await press(thread, '^Build it$'); await built(8)
ok('Home, new workspace: it builds in place, then a nudge offers Go to Home', /Your CRM is built/.test(await text(thread)) && /2 lists, 2 fields, 3 follow-up jobs, 1 sidebar change/.test(await text(thread)) && (await nudges()).includes('Go to Home'), (await text(thread)).slice(-200))
await press(foot, '^Go to Home$'); await wt(600)
const h1 = await p.evaluate(() => ({ h1: document.querySelector('main h1')?.innerText, closed: JSON.parse(localStorage.getItem('raya_state_v1')).build.closed }))
ok('Home, new workspace: after that, Home is Home, and stays so', !/Raya builds your CRM/.test(h1.h1) && h1.closed === true, JSON.stringify(h1))
await newUser(p)
ok('Home, new workspace: Skip for now goes straight to Home', !/I looked up/.test(await text('main')) && await p.evaluate(() => JSON.parse(localStorage.getItem('raya_state_v1')).build?.closed === true))
await go(p, '/setup', 900)
ok('The old setup wizard is gone: its link opens the chat onboarding', /Raya builds your CRM|Build your CRM|I looked up/.test(await text('main')) && !/Mail and calendar\s*\n?\s*3/.test(await text('main')) && !(await p.evaluate(() => !!document.querySelector('.ask-pill'))))
await b.close(); done()
