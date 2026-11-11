/* CRM settings data (Proposed, 22 Oct 2026). Demo data only: every count, key, rate and date below is made up for the prototype.
   Matches Lightfield's data model (field definitions, autonomy), capture settings (creation rule, backsync, visibility, do-not-track),
   open platform (REST, SDKs, CLI, MCP) and Twenty's metadata model, API keys with a role, signed webhooks, trash and merge.
   Raya does it better: Auto is earned per field from a track record, backfills land as suggestions, MCP writes go to Approvals,
   system senders never become people, and every merge picks field by field.
   State lives in this module (a small external store), so it survives moving between the 4 settings pages in 1 session. */
import { useSyncExternalStore } from 'react'
import { OPPORTUNITY_STAGES, ACCOUNT_IDS as A } from '../data'
import { OBJECTS, setCustomObjects } from '../crm'
import { setExtraFields } from '../schema'

// Auto is earned: at least 10 decisions and 90% approved without an edit (common brief rule).
export const AUTO_BAR = { decisions: 10, rate: 90 }
export const autoGate = t => {
  if (!t || !t.decisions) return { ok: false, why: 'No decisions yet. Raya needs 10 to earn Auto.' }
  const rate = Math.round(t.unedited / t.decisions * 100)
  if (t.decisions < AUTO_BAR.decisions) return { ok: false, rate, why: `${t.decisions} of 10 decisions so far.` }
  if (rate < AUTO_BAR.rate) return { ok: false, rate, why: `${rate}% approved unedited. Auto needs 90%.` }
  return { ok: true, rate, why: '' }
}
export const trackLine = t => !t || !t.decisions ? 'No decisions yet' : `${t.decisions} decisions, ${Math.round(t.unedited / t.decisions * 100)}% approved unedited`

// The 14 field types a new field can take. icon: names from icons.jsx MAP.
export const FIELD_TYPES = [
  ['text', 'Text', 'title'], ['number', 'Number', 'metrics'], ['currency', 'Currency', 'amount'], ['date', 'Date', 'calendar'],
  ['select', 'Select', 'chev'], ['multi', 'Multi-select', 'checklist'], ['email', 'Email', 'mail'], ['phone', 'Phone', 'call'],
  ['url', 'Link', 'link'], ['relation', 'Relation', 'chain'], ['person', 'Person', 'user'], ['rich', 'Rich text', 'notes'],
  ['checkbox', 'Checkbox', 'checkCircle'], ['rating', 'Rating', 'star'], ['formula', 'Formula', 'function'],
].map(([id, label, icon]) => ({ id, label, icon }))
export const typeLabel = id => ({ owner: 'Person', url: 'Link' }[id] || FIELD_TYPES.find(t => t.id === id)?.label || id)

// Track record per field: decisions Raya made on it and how many were approved without an edit. Demo numbers.
export const TRACK = {
  'deal.StageName': { decisions: 18, unedited: 17 }, 'deal.Amount': { decisions: 7, unedited: 7 }, 'deal.CloseDate': { decisions: 22, unedited: 17 },
  'deal.NextStep': { decisions: 31, unedited: 29 }, 'company.Industry': { decisions: 40, unedited: 39 }, 'company.NumberOfEmployees': { decisions: 12, unedited: 10 },
  'company.raya.tier': { decisions: 9, unedited: 9 }, 'company.raya.fitScore': { decisions: 64, unedited: 61 }, 'company.raya.nextStep': { decisions: 14, unedited: 11 },
  'person.Title': { decisions: 26, unedited: 25 }, 'person.AccountId': { decisions: 11, unedited: 11 }, 'person.raya.stance': { decisions: 15, unedited: 12 },
  'person.MailingCity': { decisions: 48, unedited: 47 }, 'renewal.renewalDate': { decisions: 6, unedited: 6 }, 'renewal.health': { decisions: 13, unedited: 12 },
}

// A custom object, seeded so the list shows what one looks like. Renewals are first class.
const RENEWALS = {
  id: 'renewal', label: 'Renewals', one: 'Renewal', icon: 'refresh', custom: true, inSidebar: false,
  fields: [
    { key: 'name', label: 'Name', type: 'text', primary: true, def: 'Company and contract year, for example Brightline Health 2027.', autonomy: 'off' },
    { key: 'company', label: 'Company', type: 'relation', target: 'company', def: 'The customer that renews.', autonomy: 'off' },
    { key: 'renewalDate', label: 'Renewal date', type: 'date', def: 'When does the current contract end? Take it from the signed order form only.', autonomy: 'suggest' },
    { key: 'value', label: 'Contract value', type: 'currency', def: 'What is the yearly contract value in USD at renewal?', autonomy: 'suggest' },
    { key: 'health', label: 'Health', type: 'select', options: ['Green', 'Amber', 'Red'], def: 'Is this customer healthy? Green, Amber or Red, judged from usage and the last 2 meetings.', autonomy: 'suggest' },
    { key: 'champion', label: 'Champion', type: 'relation', target: 'person', def: 'Who argues for us inside the customer?', autonomy: 'suggest' },
  ],
  // Demo records, so the example object opens with rows (9 Nov 2026). Made-up values on the seeded demo accounts.
  seed: [
    { Id: 'rnw_01', name: 'Brightline Health 2027', company: A.brightline, renewalDate: '2027-02-28', value: 640000, health: 'Green' },
    { Id: 'rnw_02', name: 'Acme Corp 2027', company: A.acme, renewalDate: '2027-04-30', value: 180000, health: 'Amber' },
    { Id: 'rnw_03', name: 'Helix Data 2027', company: A.helix, renewalDate: '2027-06-30', value: 96000, health: 'Red' },
  ],
}

const PIPELINE = OPPORTUNITY_STAGES.filter(s => !s.IsClosed).map((s, i) => ({
  id: 's' + i, name: s.MasterLabel, prob: s.DefaultProbability ?? [10, 20, 40, 60, 80][i] ?? 50,
  rules: [[], ['Next step'], ['Amount', 'Close date'], ['Amount', 'Decision maker'], ['Decision maker', 'Close date']][i] || [],
}))
export const RULE_FIELDS = ['Amount', 'Close date', 'Next step', 'Decision maker', 'Champion', 'Success criteria', 'Paper process']

export const CREATE_RULES = [['off', 'Off'], ['reply', 'When someone replies'], ['reach', 'When you reach out'], ['always', 'Always']]
export const HISTORY = [30, 90, 180, 365, 730]
export const RECORDING = [['external', 'External only'], ['all', 'All meetings'], ['off', 'Off']]

// Demo API key, clearly fake. Never a real secret.
export const fakeKey = () => 'raya_test_' + Array.from({ length: 24 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('')
export const ROLES = [['admin', 'Admin', 'Read and write every object, settings included'], ['member', 'Member', 'Read and write records'], ['read', 'Read only', 'Read records, no writes']]
export const EXPIRY = [['30', '30 days'], ['90', '90 days'], ['365', '1 year'], ['never', 'Never']]
export const EVENTS = [['record.created', 'Record created'], ['record.updated', 'Record updated'], ['suggestion.approved', 'Suggestion approved'], ['deal.stage_changed', 'Deal stage changed']]
export const MCP_URL = 'https://mcp.raya.ai/v1/workspace/demo'
/* MCP tools (23 Oct 2026, after Rox Tether): [name, what it does, action, what it returns]. action follows channels.js: read, suggest and
   draft work from any client; approve and send are Raya only and answer 403 CHANNEL_REQUIRED with a link. Results are handles (id + link),
   not copies. propose_update carries read_at; a person's newer edit to the field answers 409 PRECONDITION_FAILED. */
export const MCP_TOOLS = [
  ['search_records', 'Find companies, people and deals', 'read', 'ids and links'],
  ['get_record', 'Read 1 record with its history', 'read', 'record, read_at'],
  ['context_sync', 'What changed since your last call', 'read', 'typed events, cursor'],
  ['list_suggestions', 'See what waits in Approvals', 'read', 'ids and links'],
  ['propose_update', 'Suggest a field change with a source', 'suggest', 'id and link, or 409'],
  ['create_note', 'Draft a note on a record', 'draft', 'id and link'],
  ['approve_suggestion', 'Approve a waiting change', 'approve', '403, link to Raya'],
  ['send_email', 'Send an approved draft', 'send', '403, link to Raya'],
]
export const SNIPPETS = {
  python: `pip install raya-sdk

from raya import Raya
raya = Raya(api_key="raya_test_...")

deals = raya.deals.list(stage="Proposal")
raya.suggestions.create(
    object="deal", record_id=deals[0].id,
    field="Amount", value=640000,
    source="Call with Ines Duarte, 21 Oct",
)  # waits in Approvals`,
  typescript: `npm install @raya/sdk

import { Raya } from "@raya/sdk"
const raya = new Raya({ apiKey: "raya_test_..." })

const deals = await raya.deals.list({ stage: "Proposal" })
await raya.suggestions.create({
  object: "deal", recordId: deals[0].id,
  field: "Amount", value: 640000,
  source: "Call with Ines Duarte, 21 Oct",
}) // waits in Approvals`,
  cli: `npm install -g @raya/cli
raya login --key raya_test_...
raya deals list --stage Proposal
raya fields describe deal.StageName`,
}

const ago = (d, h = 0) => new Date(Date.now() - d * 864e5 - h * 3600e3).toISOString()

const INITIAL = () => ({
  objects: {},            // { [object]: { fields: [...] } } overrides for the 3 built-in objects, filled on first edit
  customs: [RENEWALS],
  log: [],               // the settings change log (9 Nov 2026, the trace): [{ id, at, by, text, area, object }], newest first, append-only
  backfills: [],
  pipeline: PIPELINE,
  mailboxes: [
    { id: 'gmail', app: 'Gmail', address: 'ben@raya.ai', create: 'reach', history: 30, store: 'full', recording: 'external' },
    { id: 'outlook', app: 'Outlook', address: 'ben@raya-ops.com', create: 'reply', history: 90, store: 'details', recording: 'off' },
  ],
  noTrack: ['gmail.com', 'outlook.com', 'yahoo.com', 'legal-counsel.com', 'hr.raya.ai'],
  skipped: [
    { id: 'k1', from: 'no-reply@docusign.net', name: 'DocuSign', rule: 'No-reply address', n: 14 },
    { id: 'k2', from: 'news@saastr.com', name: 'SaaStr', rule: 'Newsletter (List-Unsubscribe header)', n: 22 },
    { id: 'k3', from: 'notifications@github.com', name: 'GitHub', rule: 'Tool notification', n: 61 },
    { id: 'k4', from: 'billing@stripe.com', name: 'Stripe', rule: 'Billing system', n: 6 },
    { id: 'k5', from: 'marta@pellam.co', name: 'Marta Ruiz', rule: 'Bulk send to 40+ people', n: 3 },
  ],
  keys: [
    { id: 'k1', name: 'Zapier', role: 'member', prefix: 'raya_test_7hq2', created: ago(40), lastUsed: ago(0, 2), expires: ago(-50) },
    { id: 'k2', name: 'Warehouse sync', role: 'read', prefix: 'raya_test_m4xk', created: ago(90), lastUsed: ago(1, 5), expires: null },
  ],
  hooks: [
    { id: 'h1', url: 'https://hooks.acme-ops.dev/raya', events: ['record.created', 'deal.stage_changed'], secret: 'whsec_test_9f2c4a7e1b', on: true },
  ],
  deliveries: [
    { id: 'd1', event: 'deal.stage_changed', at: ago(0, 1), status: 200, ms: 182, body: 'Brightline Health, Renewal + upsell: Evaluation to Proposal' },
    { id: 'd2', event: 'record.created', at: ago(0, 4), status: 500, ms: 3012, body: 'Person: Ines Duarte' },
    { id: 'd3', event: 'record.created', at: ago(1, 2), status: 200, ms: 141, body: 'Company: Northstar Bio' },
  ],
  trash: [
    { id: 't1', object: 'person', name: 'Dana Fields', by: 'Taylor Reed', at: ago(2) },
    { id: 't2', object: 'deal', name: 'Quarry Labs, Pilot (old)', by: 'You', at: ago(6) },
    { id: 't3', object: 'company', name: 'Orbit Systems (test)', by: 'Riley Parker', at: ago(21) },
  ],
  dups: [
    { id: 'p1', object: 'person', key: 'Same email: priya.n@acme.com', a: { Name: 'Priya Natarajan', Title: 'VP Sales Operations', Company: 'Acme Corp', Phone: '' },
      b: { Name: 'Priya N.', Title: 'VP Sales Ops', Company: 'Acme Corp', Phone: '+1 312 555 0148' } },
    { id: 'p2', object: 'company', key: 'Same domain: northstarbio.com', a: { Name: 'Northstar Bio', Industry: 'Biotech', Employees: '420', Owner: 'Jordan Blake' },
      b: { Name: 'Northstar Biosciences', Industry: 'Life sciences', Employees: '', Owner: 'Jordan Blake' } },
  ],
})

/* 9 Nov 2026: the data model is kept in this browser (it used to reset on reload), and every field an admin added on a built-in object
   is handed to schema.js, so it shows in the grid, filters, the board and forms, and can be edited (crm.js fieldOf finds it). */
const KEY = 'raya_crm_settings_v1'
const load = () => { const base = INITIAL(); try { const saved = JSON.parse(localStorage.getItem(KEY)); return saved && typeof saved === 'object' ? { ...base, objects: saved.objects || base.objects, customs: saved.customs || base.customs, log: saved.log || [] } : base } catch { return base } }
// Settings types to the grid's types: a checkbox is yes or no, a person is an owner, a rating is a number, rich text and multi-select read as text.
const GRID_TYPE = { checkbox: 'yesno', person: 'owner', rating: 'number', rich: 'text', multi: 'text', select: 'text' }
// Custom objects reach crm.js OBJECTS with grid types (9 Nov 2026), so /crm/<id> opens the same grid, board and form as Companies.
const gridField = f => ({ ...f, type: f.type === 'select' && f.options?.length ? 'select' : f.type === 'relation' ? 'relation' : GRID_TYPE[f.type] || f.type,
  ...(f.type === 'select' && f.options?.length ? { options: f.options.map(o => typeof o === 'string' ? { value: o, label: o } : o) } : {}), ...(f.type === 'formula' ? { ro: true } : {}) })
// A Renewals object saved before 9 Nov 2026 lacks Health's options and Champion's target: take them from the current seed definition.
const upgrade = (o, f) => { const d = o.id === 'renewal' && RENEWALS.fields.find(x => x.key === f.key); return d ? { ...f, type: d.type, options: f.options?.length ? f.options : d.options, target: f.target || d.target } : f }
const publishObjects = s => setCustomObjects((s.customs || []).map(o => ({ ...o, seed: o.seed || (o.id === 'renewal' ? RENEWALS.seed : []), fields: (o.fields || []).map(f => gridField(upgrade(o, f))) })))
const publish = s => publishObjects(s) || setExtraFields(Object.fromEntries(Object.entries(s.objects || {}).map(([id, fields]) => [id, (fields || []).filter(f => f.added).map(gridField)])))
let S = load()
publish(S)
const subs = new Set()
export const getCs = () => S
export const setCs = fn => {
  S = typeof fn === 'function' ? fn(S) : { ...S, ...fn }
  try { localStorage.setItem(KEY, JSON.stringify({ objects: S.objects, customs: S.customs, log: (S.log || []).slice(0, 500) })) } catch {}
  publish(S); subs.forEach(f => f())
}
const subscribe = cb => { subs.add(cb); return () => subs.delete(cb) }
export const useCs = () => useSyncExternalStore(subscribe, getCs)

/* The data model's 3 small rules, shared by Settings > Data model and Build your CRM (11 Nov 2026, moved here from CrmSettings.jsx
   so there is 1 copy). builtIn: company, person, deal and the like, whose first fields come from crm.js. fieldsOf: an object's
   fields as settings sees them. putFields: the settings with 1 object's fields replaced. logLine: 1 line of the change log. */
export const builtIn = id => !!OBJECTS[id] && !OBJECTS[id].custom
export function fieldsOf(cs, id) {
  if (builtIn(id)) return cs.objects[id] || OBJECTS[id].fields.map(({ key, label, type, def, autonomy, primary }) => ({ key, label, type, def, autonomy, primary, unknown: true }))
  return cs.customs.find(o => o.id === id)?.fields || []
}
export const putFields = (cs, id, fields) => builtIn(id) ? { ...cs, objects: { ...cs.objects, [id]: fields } } : { ...cs, customs: cs.customs.map(o => o.id === id ? { ...o, fields } : o) }
export const logLine = (text, area, object) => ({ id: 'log_' + Math.random().toString(36).slice(2, 9), at: new Date().toISOString(), by: 'You', text, area, object: object || null })
