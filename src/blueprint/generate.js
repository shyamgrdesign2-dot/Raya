/* The blueprint (11 Nov 2026): answers in, a proposed CRM out. Raya does not write screens or code. It writes the setup the screens
   already draw from: objects and fields (schema.js), automations as drafts (data/automations.js), and pointers to the team setup
   (src/revops). Each item is 1 command, shown as a row to accept or skip. Nothing is added by this file.
   Every item says why it is there, in the person's own words (answersOf's source). An item with no answer behind it does not exist.
   An item: { id, kind, title, detail, why, cmd?, to?, ask? }   ask: it needs an admin, so it carries no command.
     kind  object | field | show | automation | have | next
     cmd   { name: 'addObject', object } | { name: 'addField', object, field } | { name: 'showObject', id }
           | { name: 'addAutomation', auto: { name, object, template? | trigger, steps: [[type, text, extra]] } }
     have  Raya already has it; nothing to add.   next: a setup step on another page (to).
   Raya's rule holds: no plan names, prices, stage names or numbers are made up. A Plan field is text, not a list of invented plans.
   Rule-based, the stand-in for a model; a model would return these same commands. Pure. */
const f = (key, label, type, def, more) => ({ key, label, type, def, autonomy: type === 'relation' || key === 'name' ? 'off' : 'suggest', ...(key === 'name' ? { primary: true } : {}), ...more })
const obj = (id, label, one, icon, def, fields) => ({ id, label, one, icon, def, fields: [f('name', 'Name', 'text', `What people call this ${one.toLowerCase()}.`), ...fields] })
const company = f('company', 'Company', 'relation', 'The customer this belongs to.', { target: 'company' })

const OBJECTS = {
  subscription: obj('subscription', 'Subscriptions', 'Subscription', 'refresh', 'A paying customer\'s plan: what they pay, since when, and whether a payment failed.', [company,
    f('plan', 'Plan', 'text', 'Which plan are they on? Take it from the order or the billing system only.'),
    f('status', 'Status', 'select', 'Is the subscription active, past due or cancelled?', { options: ['Active', 'Past due', 'Cancelled'] }),
    f('mrr', 'Monthly amount', 'currency', 'What do they pay each month?'),
    f('renewalDate', 'Renewal date', 'date', 'When does the current term end?')]),
  trial: obj('trial', 'Trials', 'Trial', 'hourglass', 'A company trying the product before it pays.', [company,
    f('contact', 'Main contact', 'relation', 'Who signed up?', { target: 'person' }),
    f('startedOn', 'Started on', 'date', 'When did the trial start?'),
    f('endsOn', 'Ends on', 'date', 'When does the trial end?'),
    f('activated', 'Activated', 'checkbox', 'Have they done the 1 thing that shows the product works for them?')]),
  usage: obj('usage', 'Usage accounts', 'Usage account', 'metrics', 'A customer billed by what they use.', [company,
    f('monthlyUsage', 'Usage this month', 'number', 'How much did they use this month, in your billing unit?'),
    f('committed', 'Committed spend', 'currency', 'What did they commit to spend, if anything?'),
    f('lastActive', 'Last active', 'date', 'When did they last use the product?')]),
}
const FIELDS = {
  subscription: [['deal', f('x_plan', 'Plan', 'text', 'Which plan is this deal for?')], ['deal', f('x_seats', 'Seats', 'number', 'How many seats are they buying?')]],
  usage: [['deal', f('x_committed_spend', 'Committed spend', 'currency', 'What will they commit to spend?')]],
  oneoff: [['deal', f('x_project_type', 'Project type', 'text', 'What kind of project is this?')], ['deal', f('x_start_date', 'Start date', 'date', 'When does the work start?')]],
}
// The chase, in the shape Suraj described: write, wait, write again, then a person calls. Every email waits for approval.
const chase = (first, second, call) => [['email', first, { to: 'Main contact', tone: 'Plain and short' }], ['wait', 'Wait 3 days for a reply or a change.', { days: 3 }],
  ['email', second, { to: 'Main contact', tone: 'Plain and short' }], ['wait', 'Wait 3 more days.', { days: 3 }], ['call', call, {}]]
const JOBS = {
  trials: { needs: 'trial', auto: { name: 'Follow up a trial before it ends', object: 'company', trigger: { kind: 'schedule', every: 'Every day', at: '8:00' },
    steps: [['branch', 'Continue only for trials that end within 3 days and have not paid.', { field: 'endsOn', op: 'is within days', value: '3' }],
      ['agent', 'Read what this company did in the trial and what they wrote to you.', { inputs: ['emails', 'notes'] }],
      ...chase('Draft a note that names what they tried and offers help before the trial ends.', 'Draft a second note on the day the trial ends.', 'Call the main contact about the trial.')] } },
  payments: { needs: 'subscription', auto: { name: 'Chase a failed payment', object: 'company', trigger: { kind: 'record', object: 'subscription', change: 'becomes Past due' },
    steps: chase('Draft a note that says the payment did not go through and how to fix it.', 'Draft a second, shorter note.', 'Call the main contact about the failed payment.') } },
  renewals: { show: 'renewal', auto: { name: 'Renewal reminders at 120, 90 and 60 days', object: 'company', template: 'renewal' } },
  leads: { auto: { name: 'Follow up every new lead', object: 'person', trigger: { kind: 'record', object: 'lead', change: 'is created' },
    steps: chase('Draft a first note from what the lead asked for.', 'Draft a follow-up that adds 1 useful thing.', 'Call the lead.') } },
  stalls: { auto: { name: 'At-risk flag', object: 'deal', template: 'atrisk' } },
  usage: { auto: { name: 'Product usage change', object: 'company', template: 'sigusage' } },
  events: { auto: { name: 'Follow up everyone met at an event', object: 'person', trigger: { kind: 'record', object: 'attendance', change: 'is created' },
    steps: chase('Draft a note that names where you met and what they asked.', 'Draft a follow-up that adds 1 useful thing.', 'Call them.') } },
}
// The pages a seat works from every day. Already in Raya; the row is a way in, not a change.
const PAGES = {
  am: [['Your customers', 'Health, renewals and the people at each customer.', '/customers'], ['Review', 'Every email Raya drafts for you waits here for your approval.', '/review']],
  sdr: [['Your leads', 'Every lead, its fit and where it came from.', '/accounts?tab=leads'], ['Review', 'Every email Raya drafts for you waits here for your approval.', '/review']],
}
const HAVE = {
  events: ['Events and attendance', 'Booth lists, attendance and event follow-up are already in Raya.', '/events'],
  outbound: ['Leads and sequences', 'Finding leads, scoring them and writing the first email are already in Raya.', '/accounts?tab=leads'],
  inbound: ['Lead source on every deal', 'Raya already records where a lead came from.', '/pipeline'],
}
const NEXT = {
  founder: null,
  small: ['Add the people who sell', 'So a lead or a task can belong to someone.', '/settings/team'],
  team: ['Set up lead routing and quotas', 'Rules for who gets a lead, and a number for each person.', '/settings/routing'],
}
const fieldsLine = o => o.fields.slice(1).map(x => x.label).join(', ')
const stepsLine = a => a.template ? 'From Raya\'s template. A draft until you test and publish it.' : `${a.steps.length} steps: ${a.steps.filter(s => s[0] === 'email').length} emails for your approval, then a call task. A draft until you test and publish it.`

// Only an admin changes the shared setup. For any other seat a list, a field or a sidebar change is shown, not added.
const SHARED = ['object', 'field', 'show']
export function blueprint({ values, source }, role = 'admin') {
  const items = [], seen = new Set(), why = k => source[k] || ''
  const add = it => { if (seen.has(it.id)) return; seen.add(it.id)
    items.push(role !== 'admin' && SHARED.includes(it.kind) ? { ...it, cmd: null, ask: true, detail: `${it.detail} The team shares this, so an admin adds it.` } : it) }
  const object = (key, because) => add({ id: 'object:' + key, kind: 'object', title: OBJECTS[key].label, detail: `A new list with ${fieldsLine(OBJECTS[key])}.`, why: because, cmd: { name: 'addObject', object: OBJECTS[key] } })
  if (values.pay && OBJECTS[values.pay]) object(values.pay, why('pay:' + values.pay))
  for (const [on, field] of FIELDS[values.pay] || []) add({ id: `field:${on}.${field.key}`, kind: 'field', title: `${field.label} on deals`, detail: field.def, why: why('pay:' + values.pay), cmd: { name: 'addField', object: on, field } })
  for (const m of values.motion || []) {
    if (m === 'plg') object('trial', why('motion:plg'))
    else if (HAVE[m]) add({ id: 'have:' + m, kind: 'have', title: HAVE[m][0], detail: HAVE[m][1], why: why('motion:' + m), to: HAVE[m][2] })
  }
  for (const s of values.slips || []) { const j = JOBS[s], because = why('slips:' + s)
    if (!j) continue
    if (j.needs) object(j.needs, because)
    if (j.show) add({ id: 'show:' + j.show, kind: 'show', title: 'Renewals in the sidebar', detail: 'The Renewals list exists. This puts it in the sidebar.', why: because, cmd: { name: 'showObject', id: j.show } })
    add({ id: 'automation:' + s, kind: 'automation', title: j.auto.name, detail: stepsLine(j.auto), why: because, cmd: { name: 'addAutomation', auto: j.auto } }) }
  const nx = NEXT[values.sells]
  for (const [title, detail, to] of items.length ? PAGES[role] || [] : []) add({ id: 'have:' + to, kind: 'have', title, detail, why: 'Where you work each day.', to })
  if (nx) add({ id: 'next:' + values.sells, kind: 'next', title: nx[0], detail: nx[1], why: why('sells:' + values.sells), to: nx[2] })
  return items
}
