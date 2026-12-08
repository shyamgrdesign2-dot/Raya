/* Agentic CRM layer (Proposed, 22 Oct 2026; after Twenty's metadata model and Lightfield's suggested updates, see
   research/twenty/capability-map.md). 3 objects described as metadata: company, person, deal. Each field has a type, a natural-language
   definition (what it means, how Raya fills it) and an autonomy level (off | suggest | auto). Every table, record page and review row
   renders from these definitions.

   Records: companies and people are seed constants (ACCOUNTS, CONTACTS) with the user's edits laid over them (state.crm.edits).
   Deals are state.opps, so a deal edit goes through oppUpdate (store.jsx) and every other page sees it.
   state.crm = { edits: { [object]: { [id]: { [fieldKey]: value } } }, history: [Change], suggestions: [Suggestion] }
   Change     = { id, object, recordId, field, from, to, by: 'you' | 'raya' | 'import', source?, at, text?, icon? }
   text: a change that is not 1 field's value (a tag added, a draft saved), said in words. Written by withLog.
   Suggestion = { id, object, recordId, field, value, quote, source: { kind: 'email' | 'meeting', from, at, title? }, why, status, decidedAt? }
   A suggestion is written only on approval, except on a field set to Auto. Demo data: every quote is seed text. */
import { ACCOUNTS, CONTACTS, USERS, STAGES, CLOSED_WON, CLOSED_LOST, CLOSE_IN, ACCOUNT_IDS as A, CONTACT_IDS as C, SEED_IDS, LEAD_SOURCES } from './data'
import { fmtMoney } from './locale'
import { extraFields } from './schema'
import { filterVisible } from './access'

const O = SEED_IDS.opp
const OWNERS = USERS.map(u => ({ value: u.Id, label: u.Name }))
const STANCES = ['Champion', 'Supporter', 'Neutral', 'Blocker', 'Changed role'].map(v => ({ value: v, label: v }))
const HEALTH = ['Healthy', 'Watch', 'At risk'].map(v => ({ value: v, label: v }))
const TIERS = ['Tier 1', 'Tier 2', 'Tier 3'].map(v => ({ value: v, label: v }))
const SOURCES = LEAD_SOURCES.map(v => ({ value: v, label: v }))
const DEAL_STAGES = [...STAGES, CLOSED_WON, CLOSED_LOST].map(v => ({ value: v, label: v }))
// Records made in this browser (data/crmViews.js registers them, 8 Nov 2026): a company made by Convert to deal is a Company option, and
// recordOf finds it, so a deal or person linked to it shows its name, not its id.
let localOf = () => []
// Objects whose records live in another module register them here (events.js for 'event'), so crm.js needs no import of it.
const BASES = {}
export const registerBase = (object, fn) => { BASES[object] = fn }
export const registerLocal = fn => { localOf = fn }
export const localRecords = object => localOf(object)
// The trash (data/crmViews.js registers it, 9 Nov 2026): a module that lists records on its own page (Events) leaves trashed ones out.
let trashOf = () => []
export const registerTrash = fn => { trashOf = fn }
export const isTrashed = id => trashOf().includes(id)
const companyOptions = () => [...localOf('company'), ...ACCOUNTS].map(a => ({ value: a.Id, label: a.Name }))
const ATTEND_STATUS = ['Invite drafted', 'Invited', 'Registered', 'Attended', 'Met', 'No-show'].map(v => ({ value: v, label: v }))
const ATTEND_SOURCE = ['Invite list', 'Booth scan', 'Import', 'By hand'].map(v => ({ value: v, label: v }))
const LIFECYCLE = ['Lead', 'MQL', 'SQL'].map(v => ({ value: v, label: v }))
const LEAD_STATUSES = ['New', 'Contacted', 'Qualified', 'Unqualified', 'Converted'].map(v => ({ value: v, label: v }))

// key: where the value lives on the record ('raya.tier' is nested). primary: the record's title column.
export const OBJECTS = {
  company: {
    id: 'company', label: 'Companies', one: 'Company', icon: 'building',
    fields: [
      { key: 'Name', label: 'Name', type: 'text', primary: true, def: 'The company’s trading name.', autonomy: 'off' },
      { key: 'Website', label: 'Domain', type: 'url', def: 'The main web domain. Raya matches email senders to it.', autonomy: 'off' },
      { key: 'Industry', label: 'Industry', type: 'text', def: 'What the company sells, in 2 or 3 words.', autonomy: 'suggest' },
      { key: 'NumberOfEmployees', label: 'Employees', type: 'number', def: 'Headcount from the latest public source.', autonomy: 'suggest' },
      { key: 'raya.tier', label: 'Tier', type: 'select', options: TIERS, def: 'Tier 1 = ICP fit 85+ and an open deal.', autonomy: 'suggest' },
      { key: 'raya.fitScore', label: 'ICP fit', type: 'number', def: 'Fit against your ICP, 0 to 100.', autonomy: 'auto' },
      { key: 'raya.nextStep', label: 'Next step', type: 'text', def: 'The next agreed action with this company, from the latest email or meeting.', autonomy: 'suggest' },
      // Health (22 Oct 2026): the Account health skill suggests it; Raya never sets it without approval.
      { key: 'raya.health', label: 'Health', type: 'select', options: HEALTH, def: 'Healthy, Watch or At risk, judged from the last 90 days of email and meetings. Each change cites its reasons.', autonomy: 'suggest' },
      { key: 'OwnerId', label: 'Owner', type: 'owner', options: OWNERS, def: 'Who on your team owns the relationship.', autonomy: 'off' },
    ],
  },
  person: {
    id: 'person', label: 'People', one: 'Person', icon: 'people',
    fields: [
      { key: 'Name', label: 'Name', type: 'text', primary: true, def: 'Full name as they sign emails.', autonomy: 'off' },
      { key: 'Title', label: 'Title', type: 'text', def: 'Current job title. Raya updates it when a signature or LinkedIn changes.', autonomy: 'suggest' },
      { key: 'AccountId', label: 'Company', type: 'relation', target: 'company', options: companyOptions, def: 'Where they work now.', autonomy: 'suggest' },
      { key: 'Email', label: 'Email', type: 'email', def: 'Work email.', autonomy: 'off' },
      { key: 'raya.lifecycle', label: 'Lifecycle stage', type: 'select', options: LIFECYCLE, def: 'Lead, MQL or SQL. Marking MQL is your call; Raya shows when the score crosses 60 and never sets it.', autonomy: 'off' },
      { key: 'raya.stance', label: 'Stance', type: 'select', options: STANCES, def: 'How they lean on your deal, from what they said.', autonomy: 'suggest' },
      { key: 'MailingCity', label: 'City', type: 'text', def: 'City they work from.', autonomy: 'auto' },
    ],
  },
  deal: {
    id: 'deal', label: 'Deals', one: 'Deal', icon: 'handshake',
    fields: [
      { key: 'Name', label: 'Name', type: 'text', primary: true, def: 'Company and what they are buying.', autonomy: 'off' },
      { key: 'AccountId', label: 'Company', type: 'relation', target: 'company', options: companyOptions, def: 'The buying company.', autonomy: 'off' },
      { key: 'StageName', label: 'Stage', type: 'select', options: DEAL_STAGES, def: 'Where the deal is, judged from the buyer’s own words.', autonomy: 'suggest' },
      { key: 'Amount', label: 'Amount', type: 'currency', def: 'Total contract value in USD.', autonomy: 'suggest' },
      { key: 'CloseDate', label: 'Close date', type: 'date', def: 'When the buyer expects to sign. Moves only on a buyer’s date.', autonomy: 'suggest' },
      { key: 'NextStep', label: 'Next step', type: 'text', def: 'The next agreed action and its owner.', autonomy: 'suggest' },
      // Lead source (22 Oct 2026): where the deal came from. Event sits beside Web, Outbound and Referral, so cycle time splits by it.
      { key: 'LeadSource', label: 'Lead source', type: 'select', options: SOURCES, def: 'Where the deal came from: an event, the website, outbound, a referral or a partner.', autonomy: 'suggest' },
      // Step 4 of docs/ia-data-model-2026-11-09.md: the event a deal came from. Event results add these up as Sourced pipeline.
      { key: 'SourceEventId', label: 'Sourced by event', type: 'relation', target: 'event', options: () => recordOptions('event')(), def: 'The event this deal came from. Set it when the first real conversation happened at the event.', autonomy: 'suggest' },
      { key: 'OwnerId', label: 'Owner', type: 'owner', options: OWNERS, def: 'The rep who owns the deal.', autonomy: 'off' },
    ],
  },
  /* Leads (8 Nov 2026, Frappe CRM parity, docs/crm-parity-frappe-2026-11-08.md): a person and a company name not yet worked as a deal.
     Convert to deal (pages/Crm.jsx ConvertLeadModal) makes the company (or links an existing one), the person and the deal, then marks
     the lead Converted. Status is Raya's own list. */
  lead: {
    id: 'lead', label: 'Leads', one: 'Lead', icon: 'personAdd',
    fields: [
      { key: 'Name', label: 'Name', type: 'text', primary: true, def: 'Full name of the person.', autonomy: 'off' },
      { key: 'Company', label: 'Company', type: 'text', def: 'Where they work, as they wrote it. Matched to a company on convert.', autonomy: 'off' },
      { key: 'Title', label: 'Title', type: 'text', def: 'Job title.', autonomy: 'suggest' },
      { key: 'Email', label: 'Email', type: 'email', def: 'Work email.', autonomy: 'off' },
      { key: 'Status', label: 'Status', type: 'select', options: LEAD_STATUSES, def: 'New, Contacted, Qualified or Unqualified. Converted once it becomes a deal.', autonomy: 'suggest' },
      { key: 'raya.lifecycle', label: 'Lifecycle stage', type: 'select', options: LIFECYCLE, def: 'Lead, MQL or SQL. Marking MQL is your call; Raya shows when the score crosses 60 and never sets it.', autonomy: 'off' },
      { key: 'LeadSource', label: 'Lead source', type: 'select', options: SOURCES, def: 'Where the lead came from.', autonomy: 'off' },
      // A booth scan's new lead names its event (10 Nov 2026, UX research P0-6); Convert to deal carries it to the deal's Sourced by event.
      { key: 'SourceEventId', label: 'Sourced by event', type: 'relation', target: 'event', options: () => recordOptions('event')(), def: 'The event where this lead was scanned.', autonomy: 'off' },
      { key: 'OwnerId', label: 'Owner', type: 'owner', options: OWNERS, def: 'Who works the lead.', autonomy: 'off' },
    ],
  },
  /* Event (9 Nov 2026, step 2 of docs/ia-data-model-2026-11-09.md): a program for many people that you plan, built in like a deal.
     Its records are state.events, the same list the Events page plans, invites and follows up from, so there is 1 source.
     An admin can add fields to it in Settings > Data model; the Events page shows them. A Meeting stays a calendar interaction. */
  event: {
    id: 'event', label: 'Events', one: 'Event', icon: 'calendar',
    fields: [
      { key: 'name', label: 'Name', type: 'text', primary: true, def: 'What the event is called.', autonomy: 'off' },
      { key: 'date', label: 'Date', type: 'date', def: 'The first day.', autonomy: 'off' },
      { key: 'days', label: 'Days', type: 'number', def: 'How many days it runs.', autonomy: 'off' },
      { key: 'city', label: 'City', type: 'text', def: 'Where it is, as City, State.', autonomy: 'off' },
      { key: 'region', label: 'Region', type: 'text', def: 'The region it is in, from Settings > Workspace.', autonomy: 'suggest' },
      { key: 'audience', label: 'Audience', type: 'text', def: 'Who attends.', autonomy: 'off' },
      { key: 'cost', label: 'Cost', type: 'currency', def: 'What it costs us in total.', autonomy: 'off' },
      { key: 'goal', label: 'Goal', type: 'text', def: 'What a good result looks like.', autonomy: 'off' },
      { key: 'booth', label: 'Booth team', type: 'text', def: 'Who staffs the booth.', autonomy: 'off' },
    ],
  },
  /* Attendance (9 Nov 2026, step 3): 1 person at 1 event, with how far they got. The value of an event lives here, not on the event:
     who was invited, who came, who met us. Rows come from what the Events page already holds (invites, booth leads), so nothing is
     typed twice; edits lay over them like any record. A booth lead with no match yet has no person, only their email and company. */
  attendance: {
    id: 'attendance', label: 'Attendance', one: 'Attendance', icon: 'ribbon',
    fields: [
      { key: 'name', label: 'Name', type: 'text', primary: true, def: 'Who, at which event.', autonomy: 'off' },
      { key: 'person', label: 'Person', type: 'relation', target: 'person', options: () => recordOptions('person')(), def: 'The person in Raya, once matched.', autonomy: 'suggest' },
      { key: 'event', label: 'Event', type: 'relation', target: 'event', options: () => recordOptions('event')(), def: 'The event.', autonomy: 'off' },
      { key: 'status', label: 'Status', type: 'select', options: ATTEND_STATUS, def: 'Invite drafted, Invited, Registered, Attended, Met or No-show.', autonomy: 'suggest' },
      { key: 'source', label: 'Source', type: 'select', options: ATTEND_SOURCE, def: 'How they came in: the invite list, a booth scan, an import or by hand.', autonomy: 'off' },
      { key: 'meetingBooked', label: 'Meeting booked', type: 'yesno', def: 'Did a meeting come out of it?', autonomy: 'suggest' },
      { key: 'company', label: 'Company', type: 'text', def: 'Where they work, as given.', autonomy: 'off' },
      { key: 'email', label: 'Email', type: 'email', def: 'Their email, as given.', autonomy: 'off' },
    ],
  },
}
// Order of the object tabs on #/crm: a lead comes before the deal it becomes.
// (OBJECT_ORDER, the order of the old cross-object Records tabs, is gone: each module lists its own tabs, src/ia.js.)
// Built-in fields, then the ones an admin added in Settings > Data model (schema.js, 9 Nov 2026).
export const fieldsAllOf = object => [...(OBJECTS[object]?.fields || []), ...extraFields(object)]
export const fieldOf = (object, key) => OBJECTS[object]?.fields.find(f => f.key === key) || extraFields(object).find(f => f.key === key) || null
export const primaryOf = object => OBJECTS[object].fields.find(f => f.primary)
export const optionsOf = f => typeof f.options === 'function' ? f.options() : f.options || []

/* ---------- Values ---------- */
export const getPath = (row, key) => key.split('.').reduce((v, k) => v == null ? v : v[k], row)
const setPath = (row, key, value) => {
  const [head, ...rest] = key.split('.')
  return rest.length ? { ...row, [head]: setPath(row[head] || {}, rest.join('.'), value) } : { ...row, [head]: value }
}
const SEED_EXTRA = {
  [A.acme]: { tier: 'Tier 1', nextStep: 'Security review with Priya' }, [A.limon]: { tier: 'Tier 1', nextStep: 'Re-engage Lena after the board' },
  [A.northstar]: { tier: 'Tier 1', nextStep: 'Send pricing for the full rollout' }, [A.helix]: { tier: 'Tier 2' }, [A.brightline]: { tier: 'Tier 1' },
}
export const crmOf = s => s.crm || { edits: {}, history: [], suggestions: [] }
// Leads (Demo): made-up people at made-up companies. No real person or company.
const LEADS = [
  { Id: 'ld_01', Name: 'Arjun Mehta', Company: 'Corvid Freight', Title: 'Head of Sales Ops', Email: 'arjun@corvidfreight.com', Status: 'New', LeadSource: 'Web', OwnerId: USERS[0].Id },
  { Id: 'ld_02', Name: 'Hana Okafor', Company: 'Pellucid Labs', Title: 'VP Revenue', Email: 'hana@pellucidlabs.io', Status: 'Contacted', LeadSource: 'Event', OwnerId: USERS[1].Id },
  { Id: 'ld_03', Name: 'Tomás Rivera', Company: 'Ferrow Systems', Title: 'CRO', Email: 'tomas@ferrow.com', Status: 'Qualified', LeadSource: 'Referral', OwnerId: USERS[2].Id },
  { Id: 'ld_04', Name: 'Mei Tanaka', Company: 'Quillon Health', Title: 'Sales Director', Email: 'mei.t@quillonhealth.com', Status: 'New', LeadSource: 'Outbound', OwnerId: USERS[0].Id },
  { Id: 'ld_05', Name: 'Oskar Brandt', Company: 'Veldt Analytics', Title: 'Founder', Email: 'oskar@veldt.ai', Status: 'Unqualified', LeadSource: 'Web', OwnerId: USERS[1].Id },
  { Id: 'ld_06', Name: 'Nadia Haddad', Company: 'Acme Corp', Title: 'Director of Procurement', Email: 'nadia.h@acme.com', Status: 'Contacted', LeadSource: 'Partner', OwnerId: USERS[2].Id },
].map(l => ({ ...l, raya: {} }))
/* Record privacy (11 Nov 2026, RBAC test finding 3): the deals this person may see (access.js). Every CRM list, record page and
   automation run reads deals through here, so a private deal is not in a list, opens as not found, and cannot be run on.
   With nobody signed in there is no viewer to filter for, and the callers that pass a bare state get the list as it is. */
const visibleDeals = s => s?.user?.Id ? filterVisible(s, s.opps || []) : s?.opps || []
const base = (s, object) => object === 'lead' ? LEADS : object === 'company' ? ACCOUNTS.map(a => ({ ...a, raya: { ...(a.raya || {}), ...(SEED_EXTRA[a.Id] || {}) } }))
  : object === 'person' ? CONTACTS.filter(c => c.AccountId) : object === 'deal' ? visibleDeals(s) : BASES[object] ? BASES[object](s) : (OBJECTS[object]?.seed || [])
// Records of 1 object with the user's edits laid over (deals carry their own edits). Newest edit wins.
export function recordsOf(s, object) {
  const edits = crmOf(s).edits[object] || {}
  return base(s, object).map(r => Object.entries(edits[r.Id] || {}).reduce((row, [k, v]) => setPath(row, k, v), r))
}
export const recordOf = (s, object, id) => recordsOf(s, object).find(r => r.Id === id) || localOf(object).find(r => r.Id === id) || null
export const titleOf = (s, object, id) => { const r = recordOf(s, object, id); return r ? getPath(r, primaryOf(object).key) : '' }

export function display(f, v) {
  if (v == null || v === '') return ''
  // A formula shows its result in the format the admin picked (schema.js); true and false read Yes and No.
  if (f.type === 'formula') return typeof v === 'boolean' ? (v ? 'Yes' : 'No') : display({ ...f, type: f.format || (typeof v === 'number' ? 'number' : 'text') }, v)
  if (f.type === 'yesno') return v === true || v === 'true' ? 'Yes' : 'No'
  if (f.type === 'currency') return fmtMoney(v) // workspace currency (locale.js)
  if (f.type === 'number') return Number(v).toLocaleString('en-US')
  if (f.type === 'date') { const d = new Date(v + (String(v).length === 10 ? 'T00:00:00' : '')); return Number.isNaN(+d) ? String(v) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }
  if (f.type === 'select' || f.type === 'owner' || f.type === 'relation') return optionsOf(f).find(o => o.value === v)?.label || String(v)
  return String(v)
}
// Text from an input back to the stored value. Bad input returns undefined, so the edit is refused.
export function parse(f, text) {
  const t = String(text ?? '').trim()
  if (f.type === 'number' || f.type === 'currency') { if (!t) return null; const n = Number(t.replace(/[$,\s]/g, '')); return Number.isFinite(n) ? n : undefined }
  if (f.type === 'date') return !t ? null : /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : undefined
  return t
}

/* ---------- Suggestions (Demo seed) ---------- */
const hoursAgo = h => new Date(Date.now() - h * 3600e3).toISOString()
const inDays = d => { const x = new Date(); x.setDate(x.getDate() + d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') }
export const seedSuggestions = () => [
  { id: 'sug_01', object: 'deal', recordId: O.o1, field: 'CloseDate', value: inDays(CLOSE_IN[O.o1] + 14), quote: 'Procurement needs 2 more weeks after the security review.', source: { kind: 'email', from: 'Ron Blankfield', at: hoursAgo(16) }, why: 'The buyer moved the date. Close date moves only on a buyer’s date.' },
  { id: 'sug_03', object: 'deal', recordId: O.o3, field: 'NextStep', value: 'Send full-rollout pricing to Maya by Friday', quote: 'Please send pricing for the full rollout.', source: { kind: 'email', from: 'Maya Reeves', at: hoursAgo(14) }, why: 'The buyer named the next action.' },
  { id: 'sug_04', object: 'deal', recordId: O.o5, field: 'Amount', value: 720000, quote: 'If we add the 2 APAC teams, we are looking at about 720 seats.', source: { kind: 'meeting', from: 'Ines Duarte', at: hoursAgo(26), title: 'Brightline renewal sync' }, why: '720 seats at the current $1,000 per seat.' },
  { id: 'sug_05', object: 'person', recordId: C.ines, field: 'Title', value: 'VP Revenue Operations', quote: 'Ines Duarte, VP Revenue Operations, Brightline Health', source: { kind: 'email', from: 'Ines Duarte', at: hoursAgo(30) }, why: 'Her email signature changed.' },
  { id: 'sug_06', object: 'person', recordId: C.priya, field: 'raya.stance', value: 'Champion', quote: 'I will take this to Dan myself and push for this quarter.', source: { kind: 'meeting', from: 'Priya Natarajan', at: hoursAgo(40), title: 'Acme security review kickoff' }, why: 'She offered to sell it internally.' },
  { id: 'sug_07', object: 'company', recordId: A.limon, field: 'raya.nextStep', value: 'Board decision on 4 Nov, Lena to confirm budget', quote: 'The board meets on the 4th. I will know about budget after that.', source: { kind: 'email', from: 'Lena Morris', at: hoursAgo(8) }, why: 'The buyer gave a date and an owner.' },
  { id: 'sug_08', object: 'company', recordId: A.northstar, field: 'NumberOfEmployees', value: 720, quote: 'We just crossed 700 people across Boston and Basel.', source: { kind: 'meeting', from: 'Maya Reeves', at: hoursAgo(50), title: 'Northstar pilot check-in' }, why: 'The buyer stated headcount. The record says 640.' },
].map(x => ({ status: 'pending', ...x }))
const pendingOf = (s, object, recordId) => crmOf(s).suggestions.filter(x => x.status === 'pending' && (!object || x.object === object) && (!recordId || x.recordId === recordId))
export const suggestionFor = (s, object, recordId, field) => pendingOf(s, object, recordId).find(x => x.field === field) || null

/* ---------- Writes (pure; store.jsx calls them) ---------- */
/* The trace (9 Nov 2026, Mothi: "everything has to be auditable, traceable, more deterministic"; Kognitos "Traceable"). Every write
   that does not go through withEdit still leaves 1 Change: a record made in Raya (its value lives in the Records store), a tag, a
   draft saved from the record, an event edited in its form. Same shape as withEdit's, so Activity, field history and the audit read
   1 list. Append-only: nothing here edits or removes an earlier Change. */
export function withLog(s, { object, id, field = null, from = null, to = null, by = 'you', source, text, icon }) {
  if (!object || !id || (field && !text && from === to)) return s
  const c = crmOf(s)
  const change = { id: 'chg_' + Math.random().toString(36).slice(2, 10), object, recordId: id, field, from: from ?? null, to: to ?? null, by,
    ...(source ? { source } : {}), ...(text ? { text } : {}), ...(icon ? { icon } : {}), at: new Date().toISOString() }
  return { ...s, crm: { ...c, history: [change, ...c.history] } }
}
// An edit to a company or person: lay the value over the seed and log a Change. Deals go through oppUpdate in store.jsx.
export function withEdit(s, { object, id, field, value, by = 'you', source, edited, approvedBy, suggestionId, decisionId }) {
  const c = crmOf(s), from = getPath(recordOf(s, object, id) || {}, field)
  if (from === value) return s
  const edits = object === 'deal' || object === 'event' ? c.edits : { ...c.edits, [object]: { ...(c.edits[object] || {}), [id]: { ...((c.edits[object] || {})[id] || {}), [field]: value } } }
  const change = { id: 'chg_' + Math.random().toString(36).slice(2, 10), object, recordId: id, field, from: from ?? null, to: value, by, ...(edited ? { edited: true } : {}), ...(source ? { source } : {}),
    // Trace (11 Nov 2026, findings 5, 6, 8): who approved Raya's change, the suggestion it came from, and the automation run's decision record.
    ...(approvedBy ? { approvedBy } : {}), ...(suggestionId ? { suggestionId } : {}), ...(decisionId ? { decisionId } : {}), at: new Date().toISOString() }
  // An edit that already sets a pending suggestion's value resolves it, so Approvals never offers a change that does nothing.
  // A person's edit to a different value no longer skips the suggestion silently (23 Oct 2026, after Rox Tether's preconditions):
  // it stays pending, marked conflict, so Approvals says "You changed this after Raya read it" and Keep mine is the default.
  const suggestions = c.suggestions.map(x => x.status !== 'pending' || x.object !== object || x.recordId !== id || x.field !== field ? x
    : x.value === value ? { ...x, status: 'applied', decidedAt: change.at }
    : by === 'raya' ? { ...x, status: 'skipped', decidedAt: change.at }
    : { ...x, conflict: { from: from ?? null, value, by, at: change.at } })
  return { ...s, crm: { ...c, edits, history: [change, ...c.history], suggestions } }
}
export const historyOf = (s, object, recordId) => crmOf(s).history.filter(h => h.object === object && h.recordId === recordId)
export const decide = (s, id, status, extra = {}) => { const c = crmOf(s); return { ...s, crm: { ...c, suggestions: c.suggestions.map(x => x.id === id ? { ...x, status, decidedAt: new Date().toISOString(), decidedBy: s.user?.Id || null, ...extra } : x) } } }

/* ---------- Up next ---------- */
export const openTasks = s => (s.opps || []).flatMap(o => (o.activity || []).filter(x => x.Status === 'Not Started' && !x.IsClosed).map(t => ({ ...t, deal: o })))
  .sort((a, b) => (a.ActivityDate || '').localeCompare(b.ActivityDate || ''))

/* ---------- Provenance (Proposed 22 Oct 2026; after Attio's autofill icon and Monaco's reasoning popover) ----------
   The newest Change for 1 field (history is newest first), and the applied suggestion behind it, so a cell can say who set its value. */
export const latestChange = (s, object, recordId, field) => crmOf(s).history.find(h => h.object === object && h.recordId === recordId && h.field === field) || null
/* Precondition on agent writes (23 Oct 2026, after Rox Tether: "the write carries what the agent read; a newer human edit refuses it").
   The newest change a person made to this field after `since` (when Raya read the record), or null. Raya's own writes never count. */
export const changedSince = (s, object, recordId, field, since) => {
  const h = crmOf(s).history.find(x => x.object === object && x.recordId === recordId && x.field === field && x.by !== 'raya')
  return h && since && Date.parse(h.at) > Date.parse(since) ? h : null
}
export const appliedFor = (s, object, recordId, field) => crmOf(s).suggestions.filter(x => x.status === 'applied' && x.object === object && x.recordId === recordId && x.field === field)
  .sort((a, b) => String(b.decidedAt || '').localeCompare(String(a.decidedAt || '')))[0] || null

// Route slug to object (#/crm/<slug>). Moved from pages/Crm.jsx (23 Oct 2026, performance pass): App.jsx titles use it.
export const OBJECT_OF = { companies: 'company', people: 'person', deals: 'deal', leads: 'lead', events: 'event', attendance: 'attendance' }
export const SLUG_OF = { company: 'companies', person: 'people', deal: 'deals', lead: 'leads', event: 'events', attendance: 'attendance' }

/* ---------- Custom objects (9 Nov 2026, Mothi: "do step by step", step 1 of docs/ia-data-model-2026-11-09.md) ----------
   An object an admin makes in Settings > Data model joins OBJECTS here, so every view that reads OBJECTS (the grid, board, form,
   record page, import, search chips) handles it like a built-in one. Its slug is its id: /crm/<id>. Its records are its seed plus the
   ones made here (data/crmViews.js local store). A relation field points at any object (target) and lists that object's records.
   data/crmSettings.js calls setCustomObjects on load and on every change. */
const recordOptions = target => () => [...localOf(target), ...base(null, target)].map(r => ({ value: r.Id, label: String(getPath(r, primaryOf(target)?.key || 'Name') ?? r.Id) }))
export function setCustomObjects(list) {
  for (const k of Object.keys(OBJECTS)) if (OBJECTS[k].custom) { delete OBJECTS[k]; delete OBJECT_OF[k]; delete SLUG_OF[k] }
  for (const o of list || []) {
    if (!o?.id || OBJECTS[o.id]) continue
    OBJECTS[o.id] = { ...o, fields: (o.fields || []).map(f => f.type === 'relation' ? { ...f, target: f.target || 'company', options: recordOptions(f.target || 'company') } : f) }
    OBJECT_OF[o.id] = o.id; SLUG_OF[o.id] = o.id
  }
}
export const customObjectsList = () => Object.values(OBJECTS).filter(o => o.custom)
