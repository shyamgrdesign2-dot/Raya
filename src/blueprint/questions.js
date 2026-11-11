/* What Raya needs to know to build a CRM around a business (11 Nov 2026, after the call with Suraj Sharma: "can it ingest all the
   data, ask about the workflow, then build the components", and Mothi: "to make it liquid saas"; buyer: SaaS and AI-native companies).
   4 questions, and 3 seats that each get the ones that fit (ROLES, below). read(text) finds the ones the description already answers, with the words it took the answer from, and returns the
   rest to ask. Raya never asks what it was told, and never fills an answer nobody gave.
   Rule-based: each `hear` is a pattern. This is the stand-in for a model reading the description; the shape it returns is the one a
   model would return. Pure. */
/* The things Raya can chase. Each seat words them its own way, so they are named once here. The 5th part is which of the 3 problems
   it solves, in Suraj Sharma's words on the 11 Nov 2026 call: "activation, retention, conversion ... solve any 1 and they pay". */
const SLIP = {
  trials: ['trials', 'Trials that end quietly', 'A follow-up before each trial ends. Adds a Trials list.', 'trials ending', 'Activation'],
  payments: ['payments', 'Failed payments', 'Write, wait 3 days, write again, then a call task.', 'failed payments', 'Retention'],
  renewals: ['renewals', 'Renewals that come as a surprise', 'Reminders at 120, 90 and 60 days.', 'renewals', 'Retention'],
  leads: ['leads', 'Leads nobody follows up', 'A first note to every new lead, then 2 follow-ups.', 'new leads', 'Conversion'],
  stalls: ['stalls', 'Deals that go quiet', 'A flag when a deal that is closing goes quiet.', 'quiet deals', 'Conversion'],
  usage: ['usage', 'Customers going quiet', 'A note to the owner when usage jumps or drops.', 'quiet customers', 'Retention'],
  events: ['events', 'People met at events', 'A note to everyone met, then 2 follow-ups.', 'event contacts', 'Conversion'],
}
const reword = (o, label) => [o[0], label, o[2], o[3], o[4]]
/* An option: [value, label, what picking it does, how it reads in a sentence]. The 3rd is shown under the option, so the person
   sees the consequence before they pick. It must stay true to generate.js. lead: the words before the answer in Raya's summary. */
const QUESTIONS = [
  { id: 'motion', topic: 'How customers find you', ask: 'How do customers find you?', lead: 'Customers find you through', multi: true,
    options: [['inbound', 'They come to us', 'Raya already records where each lead came from.', 'inbound'], ['outbound', 'We reach out', 'Leads, scoring and first emails are ready to use.', 'outbound'],
      ['events', 'Events', 'Booth lists and event follow-up are ready to use.', 'events'], ['plg', 'A free trial or free plan', 'Adds a Trials list.', 'a free trial']],
    hear: [['plg', /free trials?|free plan|freemium|self[- ]serve|sign[- ]?ups?|product[- ]led/i], ['events', /events?\b|conferences?|booths?|meetups?/i], ['outbound', /outbound|cold (emails?|calls?)|prospecting/i], ['inbound', /inbound|demo requests?|website leads?|content|seo/i]] },
  { id: 'pay', topic: 'How they pay', ask: 'How do they pay?', lead: 'They pay',
    options: [['subscription', 'A subscription', 'Adds Subscriptions, and Plan and Seats on deals.', 'by subscription'], ['usage', 'By usage', 'Adds Usage accounts, and Committed spend on deals.', 'by usage'],
      ['oneoff', 'One time, or by project', 'Adds Project type and Start date on deals.', 'one time']],
    hear: [['usage', /usage[- ]based|per (api )?call|per token|pay as you go|metered|by usage/i], ['subscription', /subscriptions?|per seat|seats\b|monthly plan|annual plan|\barr\b|\bmrr\b/i], ['oneoff', /one[- ]time|by project|implementation fee|fixed fee/i]] },
  { id: 'sells', topic: 'Who sells', ask: 'Who sells?', lead: 'Selling is done by',
    options: [['founder', 'Just me, or the founders', 'No team setup needed.', 'the founders'], ['small', 'A small team', 'Raya points you to adding them.', 'a small team'],
      ['team', 'A sales team with a manager', 'Raya points you to lead routing and quotas.', 'a sales team']],
    hear: [['founder', /founder[- ]led|just me|i sell|solo founder|the founders sell/i], ['team', /sales team|account executives?|\baes\b|\bsdrs?\b|\bbdrs?\b|sales manager/i], ['small', /small team|\b[2-5] (reps|sellers|people sell)/i]] },
  { id: 'slips', topic: 'What slips through', ask: 'What slips through today?', lead: 'What slips through:', multi: true,
    options: [SLIP.trials, SLIP.payments, SLIP.renewals, SLIP.leads, SLIP.stalls],
    hear: [['trials', /trials? (that )?(end|expire|lapse|never convert)|trial conversion/i], ['payments', /failed payments?|dunning|cards? (that )?(declin|fail)|unpaid invoices?/i], ['renewals', /renewals?|churn/i], ['leads', /leads? (that )?(go|get|are) (cold|lost|ignored)|nobody follows up|no follow[- ]?up/i], ['stalls', /deals? (that )?(stall|go quiet|go cold)|ghost/i]] },
]
/* Who is being onboarded (11 Nov 2026, Mothi: "see this as user/admin/account manager, sdr"). 3 seats, 1 flow.
   A seat decides the opening line, the examples, which questions are asked and how they are worded, and what the person may build.
   An admin builds the shared setup: lists, fields, jobs. An account manager and an SDR build their own follow-up jobs; a list or a
   field their answers call for is shown as needing an admin, and is not added (generate.js).
   questions: [id] in order, or [id, { ask, options, hear }] to reword 1 for this seat. */
const QUIET = ['usage', /usage (drops?|falls?)|go(es|ing)? quiet|inactive|stopp?ed using|churn risk/i]
export const ROLES = {
  admin: { label: 'Admin', one: 'an admin', line: 'Say how your business runs. Raya builds your CRM.', ready: 'Your setup is ready', built: 'Your CRM is built',
    placeholder: 'We sell a subscription, most customers start on a free trial, and the founders sell',
    examples: [['Subscription with a free trial', 'We sell a subscription. Most customers start on a free trial. The founders sell.'], ['Usage-based API', 'Usage-based API. We reach out and also do events. Sales team with 3 AEs. Deals go quiet.'], ['Per seat SaaS', 'Per seat SaaS, inbound demo requests, a small team. Renewals surprise us and cards fail.']],
    questions: ['motion', 'pay', 'sells', 'slips'] },
  am: { label: 'Account manager', one: 'an account manager', line: 'Say which customers you look after. Raya watches them with you.', ready: 'Your watch list is ready', built: 'Your watch list is set',
    placeholder: 'I look after 40 customers on annual subscriptions. Renewals sneak up on me',
    examples: [['Renewals sneak up', 'I look after customers on annual subscriptions. Renewals sneak up on me.'], ['Usage-based accounts', 'My accounts pay by usage. Some go quiet and I find out late.'], ['Cards fail', 'Subscription customers. Cards fail and nobody tells me.']],
    questions: ['pay', ['slips', { topic: 'What to catch early', ask: 'What do you need to catch early?', lead: 'Raya watches for', options: [reword(SLIP.renewals, 'Renewals coming up'), SLIP.payments, SLIP.usage, reword(SLIP.stalls, 'Expansion deals that go quiet')] }]] },
  sdr: { label: 'SDR', one: 'an SDR', line: 'Say where your leads come from. Raya keeps every follow-up going.', ready: 'Your follow-up is ready', built: 'Your follow-up is set',
    placeholder: 'Inbound demo requests and 2 events a quarter. Leads go cold when I am busy',
    examples: [['Inbound and events', 'Inbound demo requests and events. Nobody follows up when I am out.'], ['Outbound', 'I do outbound. Deals go quiet after I hand them over.'], ['Free trials', 'Leads come from free trial sign-ups. Trials end and we never hear back.']],
    questions: [['motion', { topic: 'Where leads come from', ask: 'Where do your leads come from?', lead: 'Your leads come from' }], ['slips', { topic: 'What Raya chases', ask: 'What should Raya chase for you?', lead: 'Raya chases', options: [reword(SLIP.leads, 'Every new lead'), SLIP.events, reword(SLIP.trials, 'Trials about to end'), reword(SLIP.stalls, 'Deals that go quiet after the handoff')] }]] },
}
const MORE_HEAR = { slips: [QUIET, ['events', /after (an? |the )?events?|booth leads?|people (i|we) met/i]] }
// A seat's questions, reworded for it. Each keeps only the patterns for the options it offers.
export function questionsFor(role = 'admin') {
  return (ROLES[role] || ROLES.admin).questions.map(x => { const [id, over = {}] = [x].flat(), base = QUESTIONS.find(q => q.id === id), q = { ...base, ...over }
    return { ...q, hear: [...base.hear, ...(MORE_HEAR[id] || [])].filter(h => q.options.some(o => o[0] === h[0])) } })
}
const optionText = (q, value) => (q.options.find(o => o[0] === value) || [])[1] || value

/* { heard: { [questionId]: [{ value, phrase }] } }. A question with 1 answer takes the first thing heard; a question with several
   takes all of them. */
export function read(text, role) {
  const heard = {}
  for (const q of questionsFor(role)) { const got = q.hear.map(([value, re]) => { const m = re.exec(text || ''); return m && { value, phrase: m[0].trim() } }).filter(Boolean)
    if (got.length) heard[q.id] = q.multi ? got : [got[0]] }
  return { heard }
}
// The answers a blueprint is built from: what was heard, then what the person picked. A picked answer wins, and an empty pick on a
// question with several answers means "none of these".
// { values: { motion: [..], pay, sells, slips: [..] }, source: { 'motion:plg': 'You wrote "free trial".' | 'You answered "..."' } }
export function answersOf(text, picked = {}, role) {
  const { heard } = read(text, role), values = {}, source = {}
  for (const q of questionsFor(role)) { const mine = picked[q.id], got = heard[q.id] || [], list = mine != null ? [mine].flat() : got.map(x => x.value)
    for (const v of list) { const h = got.find(x => x.value === v); source[q.id + ':' + v] = h ? `You wrote "${h.phrase}".` : `You answered "${optionText(q, v)}".` }
    values[q.id] = q.multi ? list : list[0] || null }
  return { values, source }
}
// The questions still to ask, in order: not read from the description and not picked. "None of these" (an empty pick) is an answer.
export const pending = (text, picked = {}, role) => { const { heard } = read(text, role); return questionsFor(role).filter(q => picked[q.id] == null && !heard[q.id]) }

/* A typed reply to 1 question (the chat's composer). The values it names, by the question's patterns or by an option's own words.
   [] when it names none: the page then says so and asks again, and never picks for the person. */
export function answerFrom(q, typed) {
  const t = String(typed || '').toLowerCase().trim(); if (!t) return []
  const got = q.options.filter(([v, label]) => t.includes(label.toLowerCase()) || label.toLowerCase().includes(t) && t.length > 3 || q.hear.some(([hv, re]) => hv === v && re.test(t))).map(o => o[0])
  return q.multi ? got : got.slice(0, 1)
}

/* What Raya suggests for a question, from what it already knows. Only "what slips" has suggestions: a free trial suggests trials
   ending; a subscription suggests failed payments and renewals; usage billing suggests quiet customers; events suggest the people
   met there. It is kept short on purpose: ticking everything suggests nothing. A suggestion is a tick the person can remove, and
   nothing is built from it until they press Continue. */
const SUGGEST = { 'motion:plg': ['trials'], 'pay:subscription': ['payments', 'renewals'], 'pay:usage': ['usage'], 'motion:events': ['events'] }
export function suggestFor(q, values) {
  if (q.id !== 'slips') return []
  const keys = Object.entries(values).flatMap(([id, v]) => [v].flat().filter(Boolean).map(x => `${id}:${x}`))
  return [...new Set(keys.flatMap(k => SUGGEST[k] || []))].filter(v => q.options.some(o => o[0] === v))
}
