/* Import (Proposed, 22 Oct 2026). Route: #/import (?object=deal | company | person). A 4-step stepper: Source, Map, Dry run, Import.
   Matches Lightfield's agentic import: Raya proposes the column mapping, maps stage values, finds duplicates and runs the import as
   readable steps. Raya does better on trust: a dry run shows new, updated, unchanged and failing rows before anything is written;
   values already on a record are kept unless you choose to overwrite; every write goes through the same edit path as yours, logged
   as Imported, with Undo for 24 hours; a re-run of the same file changes nothing (idempotent); system senders never become people.
   CSV and XLSX are read in the browser. The other-CRM connectors are a demo: they load the built-in sample. Demo data only. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import { Modal, Select, Tabs, Toggle, Meter } from '../components/ui'
import { recordPath } from '../components/Suggestion'
import { OBJECTS, recordsOf, getPath, display, fieldOf, primaryOf, optionsOf, historyOf, localRecords, isTrashed } from '../crm'
import { addRecord, newId, patchTraced, removeRecords } from '../data/crmViews'
import { listPathOf } from '../ia'
import { STAGES, CLOSED_WON, CLOSED_LOST, USERS } from '../data'
import { rel } from '../time'
import { tempId } from '../model'
import '../styles/crm.css'
import '../styles/dashboards.css'
import '../styles/import.css'

const SLUG = { company: 'companies', person: 'people', deal: 'deals' }
const STEPS = ['Source', 'Map', 'Dry run', 'Import']
const DAY = 864e5
const ALL_STAGES = [...STAGES, CLOSED_WON, CLOSED_LOST]

/* ---------- Reading files ---------- */
function parseCsv(text) {
  const src = String(text || '').replace(/^﻿/, '')
  const first = src.split(/\r?\n/)[0] || ''
  const sep = first.includes('\t') ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',')
  const rows = []; let row = [], cell = '', q = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (q) { if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c; continue }
    if (c === '"') q = true
    else if (c === sep) { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && src[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return toTable(rows)
}
const toTable = rows => {
  const clean = rows.map(r => r.map(c => String(c ?? '').trim())).filter(r => r.some(Boolean))
  const headers = (clean[0] || []).map((h, i) => h || 'Column ' + (i + 1))
  return { headers, rows: clean.slice(1).map(r => headers.map((_, i) => r[i] ?? '')) }
}
// XLSX is a zip of XML. Read the first sheet with the browser's own inflate (DecompressionStream). No library.
async function readXlsx(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), td = new TextDecoder()
  let e = -1
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break }
  if (e < 0) throw new Error('not a zip')
  const files = {}
  let p = dv.getUint32(e + 16, true)
  for (let n = dv.getUint16(e + 10, true); n > 0; n--) {
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true)
    files[td.decode(u8.subarray(p + 46, p + 46 + nl))] = { method, size, off }
    p += 46 + nl + xl + cl
  }
  const read = async name => {
    const f = files[name]; if (!f) return null
    const start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true), data = u8.slice(start, start + f.size)
    if (f.method === 0) return td.decode(data)
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
  }
  const xml = s => new DOMParser().parseFromString(s, 'application/xml')
  const ss = await read('xl/sharedStrings.xml')
  const strings = ss ? [...xml(ss).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : []
  const sheetName = Object.keys(files).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0]
  const sheet = sheetName && await read(sheetName)
  if (!sheet) throw new Error('no sheet')
  const col = r => [...r.replace(/\d+/g, '')].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1
  const rows = [...xml(sheet).getElementsByTagName('row')].map(row => {
    const out = []
    for (const c of row.getElementsByTagName('c')) {
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]?.textContent ?? ''
      out[col(c.getAttribute('r') || 'A')] = t === 's' ? strings[Number(v)] ?? '' : t === 'inlineStr' ? [...c.getElementsByTagName('t')].map(x => x.textContent).join('') : v
    }
    return [...out].map(x => x ?? '')
  })
  return toTable(rows)
}

/* ---------- Built-in sample files (Demo data, sample text only) ---------- */
const isoIn = d => { const x = new Date(Date.now() + d * DAY); return x.toISOString().slice(0, 10) }
const us = ymd => { const [y, m, d] = String(ymd).split('-').map(Number); return `${m}/${d}/${y}` }
const csvCell = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v)
const toCsv = (headers, rows) => [headers, ...rows].map(r => r.map(csvCell).join(',')).join('\n')
// Matched rows read the live record, so 1 is unchanged and 2 differ on purpose.
function sampleTable(state, object, crm) {
  if (object === 'deal') {
    const d = name => recordsOf(state, 'deal').find(x => x.Name.startsWith(name)) || {}
    const close = name => d(name).CloseDate ? us(d(name).CloseDate) : us(isoIn(30))
    const H = { salesforce: ['Opportunity Name', 'Account Name', 'Amount', 'Stage', 'Close Date', 'Opportunity Owner', 'Next Step', 'Region'],
      hubspot: ['Deal Name', 'Associated Company', 'Amount', 'Deal Stage', 'Close Date', 'Deal Owner', 'Next Step', 'Region'],
      pipedrive: ['Title', 'Organization', 'Value', 'Stage', 'Expected close date', 'Owner', 'Next activity', 'Region'],
      zoho: ['Deal Name', 'Account Name', 'Amount', 'Stage', 'Closing Date', 'Deal Owner', 'Next Step', 'Region'] }[crm] || ['Deal Name', 'Company', 'Deal Value', 'Stage', 'Close Date', 'Owner', 'Next Step', 'Region']
    return { headers: H, rows: [
      ['Acme Corp, Platform expansion', 'Acme Corp', '$450,000', 'Negotiation', close('Acme'), 'Alex Morgan', 'Send the security pack to Priya', 'North America'],
      ['Northstar Bio, Pilot', 'Northstar Bio', '$180,000', 'Demo Scheduled', close('Northstar'), 'Jordan Blake', 'Agree pilot success criteria', 'Europe'],
      ['Helix Data, Enterprise', 'Helix Data', '$260,000', 'Qualified', close('Helix'), 'Casey Nolan', 'Book technical deep dive', 'North America'],
      ['Brightline Health, Renewal + upsell', 'Brightline Health', '$640,000', 'Proposal Sent', close('Brightline'), 'Taylor Reed', 'Send renewal paperwork to Ines', 'North America'],
      ['Limon Industries, New logo', 'Limon Industries', '$1,200,000', 'Proposal Sent', close('Limon'), 'Taylor Reed', '', 'North America'],
      ['Orbitline, 25 seats', 'Orbitline', '$75,000', 'Qualified', us(isoIn(40)), 'Jordan Blake', 'Send pricing for 25 seats', 'North America'],
      ['HarborGrid, Pipeline cleanup', 'HarborGrid', '$90,000', 'New', us(isoIn(70)), 'Casey Nolan', 'Book the demo for next week', 'North America'],
      ['Kinetic Foods, Pilot', 'Kinetic Foods', '$60,000', 'Qualified', us(isoIn(80)), 'Taylor Reed', 'Agree pilot scope before January', 'Europe'],
      ['Valeo Systems, Expansion', 'Valeo Systems', '$210,000', 'Verbal commit', us(isoIn(25)), 'Riley Parker', 'Send the order form', 'Europe'],
      ['', 'Fernhill Software', '$30,000', 'New', us(isoIn(50)), 'Ben', 'Intro call', 'North America'],
      ['Quarry Labs, Starter', 'Quarry Labs', 'TBD', 'Qualified', us(isoIn(60)), 'Riley Parker', 'Decide whether to disqualify', 'North America'],
      ['Copperline, New logo', 'Copperline', '$120,000', 'Negotiation', 'end of Q1', 'Alex Morgan', 'Send MSA', 'North America'],
    ] }
  }
  if (object === 'company') return { headers: ['Company Name', 'Website', 'Industry', 'Employees', 'Account Owner', 'Tier'], rows: [
    ['Acme Corp', 'acme.com', 'Industrial software', '1,250', 'Alex Morgan', 'Tier 1'], ['Northstar Bio', 'northstarbio.com', 'Biotech', '640', 'Jordan Blake', 'Tier 1'],
    ['Limon Industries', 'limon.io', 'Manufacturing', '3,400', 'Taylor Reed', 'Tier 1'], ['Helix Data', 'helixdata.ai', 'Data infrastructure', '410', 'Casey Nolan', 'Tier 2'],
    ['Brightline Health', 'brightline.health', 'Health technology', '2,300', 'Taylor Reed', 'Tier 1'], ['Fernhill Software', 'fernhill.io', 'B2B software', '220', 'Ben', 'Tier 2'],
    ['Copperline', 'copperline.com', 'B2B software', '240', 'Alex Morgan', 'Tier 2'], ['Wrenfield Analytics', 'wrenfield.com', 'B2B software', '310', 'Casey Nolan', 'Tier 2'],
    ['Kinetic Foods', 'kineticfoods.com', 'Consumer goods', '4,600', 'Taylor Reed', 'Tier 2'], ['Kestrel Data', 'kestreldata.com', 'B2B software', '400', 'Riley Parker', 'Tier 3'],
    ['', 'saltmarsh.io', 'B2B software', '35', 'Ben', 'Tier 3'], ['Ironbridge Group', 'ironbridge.com', 'B2B software', 'lots', 'Riley Parker', 'Tier 3'],
  ] }
  return { headers: ['Full Name', 'Job Title', 'Company', 'Email', 'City'], rows: [
    ['Ron Blankfield', 'Chief Revenue Officer', 'Acme Corp', 'ron@acme.com', 'Chicago'], ['Priya Natarajan', 'VP Sales Operations', 'Acme Corp', 'priya.n@acme.com', 'Chicago'],
    ['Ines Duarte', 'VP Revenue Operations', 'Brightline Health', 'ines.d@brightline.health', 'San Francisco Bay Area'], ['Maya Reeves', 'Chief Revenue Officer', 'Northstar Bio', 'maya@northstarbio.com', 'Boston'],
    ['Lena Morris', 'Chief Revenue Officer', 'Limon Industries', 'lena.morris@limon.io', 'Detroit'], ['Jada Fox', 'Head of Sales', 'Orbitline', 'jada@orbitline.io', 'Denver'],
    ['Tom Reyes', 'VP Sales', 'HarborGrid', 'tom.reyes@harborgrid.com', 'Houston'], ['Rosa Lin', 'Sales Operations', 'Kinetic Foods', 'rosa.lin@kineticfoods.com', 'Minneapolis'],
    ['Dana Whitfield', 'VP Revenue', 'Fernhill Software', 'dana@fernhill.io', 'Austin'], ['Figma notifications', '', '', 'notifications@figma.com', ''],
    ['Marcus Hale', 'CRO', 'Copperline', 'marcus at copperline', 'Denver'], ['RevOps Weekly', '', '', 'newsletter@revopsweekly.io', ''],
  ] }
}

/* ---------- Mapping ---------- */
const SYN = {
  deal: { Name: ['deal name', 'opportunity name', 'opportunity', 'deal', 'title', 'name'], AccountId: ['company', 'account name', 'account', 'organization', 'associated company', 'company name'],
    StageName: ['stage', 'deal stage', 'pipeline stage', 'status'], Amount: ['amount', 'deal value', 'value', 'acv', 'arr', 'contract value'], CloseDate: ['close date', 'expected close date', 'closing date', 'close'],
    NextStep: ['next step', 'next activity', 'next action'], OwnerId: ['owner', 'deal owner', 'opportunity owner', 'rep', 'sales rep', 'account owner'] },
  company: { Name: ['company name', 'company', 'account name', 'organization', 'name'], Website: ['website', 'domain', 'url', 'web'], Industry: ['industry', 'sector', 'vertical'],
    NumberOfEmployees: ['employees', 'headcount', 'company size', 'number of employees'], OwnerId: ['account owner', 'owner', 'rep'], 'raya.tier': ['tier', 'segment'], 'raya.nextStep': ['next step'] },
  person: { Name: ['full name', 'name', 'contact name', 'contact'], Title: ['job title', 'title', 'role', 'position'], AccountId: ['company', 'account', 'organization', 'company name'],
    Email: ['email', 'work email', 'email address', 'e-mail'], MailingCity: ['city', 'location'], 'raya.stance': ['stance'] },
}
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const MONEY = /^\$?\s?-?[\d,]+(\.\d+)?\s*(k|m)?$/i
const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i
const DOMAIN = /^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+\/?$/i
function parseDateText(v) {
  const t = String(v || '').trim()
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (m) return ymd(+m[1], +m[2], +m[3])
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m) return ymd(+m[3], +m[1], +m[2])
  const d = /[a-z]{3}/i.test(t) && /\d{4}/.test(t) ? new Date(t) : null
  return d && !Number.isNaN(+d) ? ymd(d.getFullYear(), d.getMonth() + 1, d.getDate()) : null
}
const ymd = (y, m, d) => (m < 1 || m > 12 || d < 1 || d > 31) ? null : `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
const parseMoney = v => { const t = String(v || '').trim(); if (!MONEY.test(t)) return null; const k = /k$/i.test(t) ? 1e3 : /m$/i.test(t) ? 1e6 : 1; return Number(t.replace(/[$,\skm]/gi, '')) * k }
const ownerOf = v => { const n = norm(v); return n ? USERS.find(u => norm(u.Name) === n || norm(u.FirstName) === n) || null : null }
const STAGE_SYN = [[/negotiat|verbal|contract sent|commit/, 'Negotiation'], [/proposal|quote|pricing sent/, 'Proposal'], [/demo|pilot|evaluat|trial|poc/, 'Evaluation'],
  [/qualif|discover|meeting booked|sql/, 'Discovery'], [/^new$|lead|prospect|mql|open/, 'Lead Staging'], [/won/, CLOSED_WON], [/lost|dead|disqual/, CLOSED_LOST]]
function proposeStage(v) {
  const n = norm(v), exact = ALL_STAGES.find(s => norm(s) === n)
  if (exact) return { stage: exact, why: 'Same name as your stage.' }
  const hit = STAGE_SYN.find(([re]) => re.test(n))
  return hit ? { stage: hit[1], why: `'${v}' usually means ${hit[1]}.` } : { stage: '', why: 'No stage like this. Pick one.' }
}

function proposeMapping(object, table, state) {
  const used = new Set(), cols = table.headers.map((h, i) => ({ col: i, header: h, values: table.rows.map(r => r[i]).filter(Boolean) }))
  const companies = recordsOf(state, 'company').map(c => norm(c.Name))
  const sniff = (key, vals) => {
    const f = fieldOf(object, key), n = vals.length || 1, share = fn => vals.filter(fn).length / n
    if (!f) return { ok: 0, note: '' }
    if (f.type === 'currency') { const s = share(v => parseMoney(v) != null); return { ok: s, note: s > .7 ? 'values look like USD amounts' : `${Math.round(s * 100)}% of values are amounts` } }
    if (f.type === 'number') { const s = share(v => parseMoney(v) != null); return { ok: s, note: s > .7 ? 'values are numbers' : `${Math.round(s * 100)}% of values are numbers` } }
    if (f.type === 'date') { const s = share(v => parseDateText(v)); return { ok: s, note: `${vals.filter(v => parseDateText(v)).length} of ${vals.length} values read as dates${vals.some(v => /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v)) ? ' (month first)' : ''}` } }
    if (f.type === 'email') { const s = share(v => EMAIL.test(v)); return { ok: s, note: `${vals.filter(v => EMAIL.test(v)).length} of ${vals.length} values are email addresses` } }
    if (f.type === 'url') { const s = share(v => DOMAIN.test(v)); return { ok: s, note: 'values look like web domains' } }
    if (f.type === 'owner') { const s = share(v => ownerOf(v)); return { ok: s, note: `${vals.filter(v => ownerOf(v)).length} of ${vals.length} values match a teammate` } }
    if (f.type === 'relation') { const s = share(v => companies.includes(norm(v))); return { ok: s, note: `${vals.filter(v => companies.includes(norm(v))).length} of ${vals.length} values match your companies` } }
    if (key === 'StageName') { const s = share(v => proposeStage(v).stage); return { ok: s, note: `${new Set(vals).size} stage values, ${new Set(vals.filter(v => proposeStage(v).stage)).size} matched` } }
    return { ok: 1, note: 'values are text' }
  }
  return cols.map(c => {
    const h = norm(c.header), syn = SYN[object]
    let key = Object.keys(syn).find(k => !used.has(k) && syn[k].includes(h)), how = 'exact'
    if (!key) { key = Object.keys(syn).find(k => !used.has(k) && syn[k].some(w => h.includes(w) && w.length > 3)); how = 'partial' }
    if (!key) { // No header match: try the values alone.
      const byVal = Object.keys(syn).filter(k => !used.has(k)).map(k => ({ k, ...sniff(k, c.values) })).filter(x => x.ok > .8 && ['email', 'url', 'currency', 'date', 'owner', 'relation'].includes(fieldOf(object, x.k)?.type)).sort((a, b) => b.ok - a.ok)[0]
      if (byVal) { used.add(byVal.k); return { ...c, field: byVal.k, conf: .62, reason: `No header match, but ${byVal.note}.` } }
      return { ...c, field: '', conf: 0, reason: `No field like '${c.header}'. Create a custom field or skip it.` }
    }
    used.add(key)
    const s = sniff(key, c.values), conf = Math.min(.99, (how === 'exact' ? .82 : .66) + .16 * s.ok)
    return { ...c, field: key, conf, reason: `Header '${c.header}'${s.note ? ' and ' + s.note : ''}.` }
  })
}
const confLabel = c => c >= .9 ? 'High' : c >= .7 ? 'Medium' : c > 0 ? 'Low' : 'None'

/* ---------- Dry run ---------- */
const SYSTEM = /(^|[._-])(no-?reply|noreply|notifications?|newsletter|mailer-daemon|calendar-notification|jira|bounce)([._@-]|$)/i
const fp = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) }
function dryRun(state, object, table, mapping, stageMap, overwrite, log) {
  const meta = OBJECTS[object], primary = primaryOf(object).key
  // A custom object (9 Nov 2026) also matches the records made in Raya, so a second import updates them instead of adding twins.
  const existing = meta.custom ? [...localRecords(object), ...recordsOf(state, object)].filter(r => !isTrashed(r.Id)) : recordsOf(state, object)
  const prior = log.filter(x => !x.undone && x.object === object).flatMap(x => x.created)
  const companies = recordsOf(state, 'company')
  const keyOf = v => object === 'person' ? norm(v.Email || v.Name) : object === 'company' ? norm(String(v.Website || '').replace(/^(https?:\/\/)?(www\.)?/, '') || v.Name) : norm(v.Name)
  const rows = table.rows.map((cells, i) => {
    const values = {}, errors = [], notes = [], custom = {}
    for (const m of mapping) {
      const raw = cells[m.col]
      if (!m.field || !raw) continue
      if (m.field === '__custom') { custom[m.header] = raw; continue }
      const f = fieldOf(object, m.field)
      if (f.type === 'currency' || f.type === 'number') { const n = parseMoney(raw); if (n == null) errors.push(`${m.header} '${raw}' is not a number`); else values[m.field] = n }
      else if (f.type === 'date') { const d = parseDateText(raw); if (!d) errors.push(`${m.header} '${raw}' is not a date`); else values[m.field] = d }
      else if (f.type === 'owner') { const u = ownerOf(raw); if (u) values[m.field] = u.Id; else notes.push(`Owner '${raw}' is not on your team. Left empty.`) }
      else if (f.type === 'relation') { const c = companies.find(x => norm(x.Name) === norm(raw)); if (c) values[m.field] = c.Id; else notes.push(`New company: ${raw}`) }
      else if (m.field === 'StageName') { const s = stageMap[raw]; if (s) values[m.field] = s; else errors.push(`Stage '${raw}' is not mapped`) }
      else if (f.type === 'email') { if (!EMAIL.test(raw)) errors.push(`Email '${raw}' is not an email address`); else values[m.field] = raw.toLowerCase() }
      else if (f.type === 'select') { const o = optionsOf(f).find(x => norm(x.label) === norm(raw)); if (o) values[m.field] = o.value; else notes.push(`${m.header} '${raw}' is not an option. Left empty.`) }
      else values[m.field] = f.type === 'url' ? raw.replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/$/, '') : raw
    }
    if (!values[primary]) errors.unshift(`${fieldOf(object, primary).label} is empty`)
    if (object === 'person' && values.Email && SYSTEM.test(values.Email.split('@')[0] + '@')) errors.unshift('System sender. Raya never makes these people')
    const k = keyOf(values)
    const match = errors.length ? null : existing.find(r => keyOf(r) === k) || null
    const again = !match && !errors.length ? prior.find(c => c.key === k) : null
    const base = match || again?.values || null
    const changes = [], kept = []
    if (base) for (const [field, to] of Object.entries(values)) {
      const from = getPath(base, field)
      if (from === to || String(from ?? '') === String(to)) continue
      // A value you edited or approved from email is newer evidence than a file with no date: keep it unless you choose to overwrite.
      const guarded = match && historyOf(state, object, match.Id).some(h => h.field === field && h.by !== 'import')
      if (from == null || from === '' || overwrite || !guarded) changes.push({ field, from: from ?? null, to }); else kept.push({ field, from, to })
    }
    const status = errors.length ? 'failing' : again ? 'unchanged' : !match ? 'new' : changes.length ? 'updated' : 'unchanged'
    return { i, cells, values, custom, errors, notes, match, status, changes, kept, key: k, title: values[primary] || cells.find(Boolean) || 'Row ' + (i + 2) }
  })
  const by = st => rows.filter(r => r.status === st)
  return { rows, newRows: by('new'), updated: by('updated'), unchanged: by('unchanged'), failing: by('failing'), kept: rows.reduce((a, r) => a + r.kept.length, 0),
    dupes: rows.filter(r => r.match && (r.changes.length || r.kept.length)).concat(rows.filter(r => r.match && !r.changes.length && !r.kept.length)).slice(0, 3), meta,
    fp: fp(object + JSON.stringify(table.rows) + JSON.stringify(mapping.map(m => [m.col, m.field])) + JSON.stringify(stageMap)) }
}


/* ---------- Import history (kept in the browser until a backend exists) ---------- */
const LOG_KEY = 'raya.imports.v1'
const loadLog = () => { try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]') } catch { return [] } }
const saveLog = l => { try { localStorage.setItem(LOG_KEY, JSON.stringify(l.slice(0, 20))) } catch { /* storage off */ } }

/* ---------- Page ---------- */
const CRMS = [
  { id: 'salesforce', name: 'Salesforce', reads: 'Deals, companies and people' }, { id: 'hubspot', name: 'HubSpot', reads: 'Deals, companies and people' },
  { id: 'pipedrive', name: 'Pipedrive', reads: 'Deals, organizations and people' }, { id: 'zoho', name: 'Zoho CRM', reads: 'Deals, companies and people' },
]
export function Import({ query = {} }) {
  const { state, go, dispatch, notify } = useStore()
  const [object, setObject] = useState(OBJECTS[query.object] ? query.object : 'deal')
  const [step, setStep] = useState(0)
  const [source, setSource] = useState(null) // { kind, name }
  const [table, setTable] = useState(null)
  const [mapping, setMapping] = useState([])
  const [stageMap, setStageMap] = useState({})
  const [overwrite, setOverwrite] = useState(false)
  const [log, setLog] = useState(loadLog)
  const [done, setDone] = useState(null) // the run just written
  const live = useRef(state); live.current = state // Undo runs from a toast, after state has moved on
  useEffect(() => { saveLog(log) }, [log])
  const meta = OBJECTS[object]

  const load = (t, src) => {
    if (!t.headers.length || !t.rows.length) { notify('I found no rows in that table. The first row should be the column names.'); return }
    setTable(t); setSource(src)
    const m = proposeMapping(object, t, state); setMapping(m)
    const sc = m.find(x => x.field === 'StageName')
    setStageMap(sc ? Object.fromEntries([...new Set(t.rows.map(r => r[sc.col]).filter(Boolean))].map(v => [v, proposeStage(v).stage])) : {})
  }
  const restart = () => { setStep(0); setTable(null); setSource(null); setMapping([]); setStageMap({}); setDone(null); setOverwrite(false) }
  const pickObject = o => { setObject(o); restart(); go('/import?object=' + o) }
  const plan = useMemo(() => table && step >= 2 ? dryRun(state, object, table, mapping, stageMap, overwrite, log) : null, [table, step, state, object, mapping, stageMap, overwrite, log])

  const undo = run => {
    if (run.undone) return
    // New deals the run created are removed first (by Id), then changed values go back. Companies and people are not created yet.
    const made = new Set(run.created.map(c => c.id).filter(Boolean))
    if (made.size && OBJECTS[run.object]?.custom) removeRecords(run.object, [...made])
    else if (made.size) dispatch({ type: 'oppsSet', opps: live.current.opps.filter(o => !made.has(o.Id)) })
    for (const u of [...run.updated].reverse()) writeValue(run.object, u.id, u.field, u.from)
    setLog(l => l.map(x => x.id === run.id ? { ...x, undone: true } : x))
    setDone(d => d && d.id === run.id ? { ...d, undone: true } : d)
    notify(`Import undone. ${run.updated.length} ${run.updated.length === 1 ? 'value' : 'values'} restored, ${run.created.length} new ${run.created.length === 1 ? 'record' : 'records'} removed.`)
  }
  // A record made in Raya changes in the Records store; a synced one through crmEdit, the same path as your edits.
  const writeValue = (object, id, field, value) => localRecords(object).some(r => r.Id === id) ? patchTraced(dispatch, object, id, field, value, 'import') : dispatch({ type: 'crmEdit', object, id, field, value, by: 'import' })
  const write = () => {
    const run = { id: 'imp_' + Math.random().toString(36).slice(2, 8), at: new Date().toISOString(), name: source?.name || 'Import', object, fp: plan.fp,
      created: plan.newRows.map(r => ({ key: r.key, title: r.title, values: r.values, custom: r.custom, ...(object === 'deal' ? { id: tempId('Opportunity') } : meta.custom ? { id: newId(object) } : {}) })),
      updated: plan.updated.flatMap(r => r.changes.map(c => ({ id: r.match.Id, title: r.title, ...c }))),
      counts: { new: plan.newRows.length, updated: plan.updated.length, unchanged: plan.unchanged.length, failing: plan.failing.length, kept: plan.kept } }
    setDone({ ...run, progress: 0 }); setStep(3)
  }
  // Write the run 1 row at a time, so progress is real. Each value goes through crmEdit (the same path as your edits) as actor 'import'.
  useEffect(() => {
    if (!done || done.finished || done.undone) return
    const total = done.updated.length + done.created.length
    if (done.progress >= total) {
      setLog(l => [{ ...done, finished: true }, ...l]); setDone(d => ({ ...d, finished: true }))
      const n = done.counts.new + done.counts.updated
      notify(`Imported ${n} ${n === 1 ? 'row' : 'rows'}. Undo within 24 hours.`, { label: 'Undo', onClick: () => undo({ ...done, finished: true }) })
      return
    }
    const t = setTimeout(() => {
      const u = done.updated[done.progress], c = !u && done.created[done.progress - done.updated.length]
      if (u) writeValue(done.object, u.id, u.field, u.to)
      // A new record of a custom object goes to the Records store, the same place New on its list puts it.
      else if (c?.id && OBJECTS[done.object]?.custom) addRecord(done.object, { Id: c.id, ...c.values, ...c.custom })
      // A new deal is written through oppCreate, the same path as New deal on Opportunities.
      else if (c?.id) dispatch({ type: 'oppCreate', opp: { Id: c.id, Name: c.values.Name, StageName: c.values.StageName || STAGES[0], CloseDate: c.values.CloseDate || '', NextStep: c.values.NextStep || '', ...(c.values.Amount != null ? { Amount: c.values.Amount } : {}), ...(c.values.AccountId ? { AccountId: c.values.AccountId } : {}), ...(c.values.OwnerId ? { OwnerId: c.values.OwnerId } : {}) } })
      setDone(d => ({ ...d, progress: d.progress + 1 }))
    }, 140)
    return () => clearTimeout(t)
  }, [done])

  const canMap = mapping.some(m => m.field === primaryOf(object).key)
  const stageOpen = Object.values(stageMap).some(v => !v)
  return (
    <>
      <div className="page-hero row gap8"><h1 className="grow">Import {meta.label.toLowerCase()}</h1>
        {step > 0 && step < 3 && <button className="btn ghost" onClick={restart}>Start over</button>}</div>
      <div className="crm-bar row gap8">
        {/* Every object takes a file, custom ones too (9 Nov 2026). Events are planned on the Events page and Attendance is read from it, so neither is imported here. */}
        <Tabs value={object} onChange={o => step < 3 || done?.finished ? pickObject(o) : null} tabs={Object.values(OBJECTS).filter(o => !['event', 'attendance'].includes(o.id)).map(o => ({ id: o.id, label: o.label }))} />
      </div>
      <div className="crm-body import-body">
        <ol className="import-steps" aria-label="Import steps">
          {STEPS.map((s, i) => <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>
            {i < step && step < 3 ? <button className="import-step-button" onClick={() => setStep(i)}><span className="import-dot"><Icon name="check" /></span>{s}</button>
              : <span className="import-step-button static"><span className="import-dot">{i < step ? <Icon name="check" /> : i + 1}</span>{s}</span>}
          </li>)}
        </ol>
        {step === 0 && <SourceStep object={object} table={table} source={source} log={log} onLoad={load} onUndo={undo} onNext={() => setStep(1)} onClear={restart}
          sample={crm => load(sampleTable(state, object, crm), { kind: crm ? 'crm' : 'sample', name: crm ? CRMS.find(c => c.id === crm).name + ' ' + meta.label.toLowerCase() : `sample-${SLUG[object]}.csv` })} />}
        {step === 1 && table && <MapStep object={object} table={table} mapping={mapping} setMapping={setMapping} stageMap={stageMap} setStageMap={setStageMap}
          canNext={canMap && !stageOpen} onBack={() => setStep(0)} onNext={() => setStep(2)} />}
        {step === 2 && plan && <DryRun object={object} plan={plan} table={table} log={log} overwrite={overwrite} setOverwrite={setOverwrite} mapping={mapping} stageMap={stageMap} onBack={() => setStep(1)} onWrite={write} />}
        {step === 3 && done && <Result run={done} object={object} onUndo={() => undo(done)} onAgain={restart} />}
      </div>
    </>
  )
}

/* ---------- Step 1: Source ---------- */
function SourceStep({ object, table, source, log, onLoad, onUndo, onNext, onClear, sample }) {
  const { notify } = useStore()
  const [mode, setMode] = useState(null) // 'paste'
  const [paste, setPaste] = useState('')
  const [crm, setCrm] = useState(null)
  const [over, setOver] = useState(false)
  const input = useRef()
  const readFile = async f => {
    if (!f) return
    try {
      if (/\.xlsx$/i.test(f.name)) onLoad(await readXlsx(await f.arrayBuffer()), { kind: 'file', name: f.name })
      else if (/\.(csv|tsv|txt)$/i.test(f.name)) onLoad(parseCsv(await f.text()), { kind: 'file', name: f.name })
      else notify('I read CSV and XLSX files. Save the sheet as 1 of those.')
    } catch { notify(`I could not read ${f.name}. Save it as CSV and try again.`) }
  }
  const meta = OBJECTS[object], recent = log.filter(x => x.finished).slice(0, 5)
  return (
    <div className="import-step">
      {!table && <>
        <div className="import-sources">
          <label className={'import-card import-drop' + (over ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); readFile(e.dataTransfer.files[0]) }}>
            <Icon name="upload" /><span className="import-card-title">Upload a file</span><span className="import-card-subtitle">CSV or XLSX. The first row holds the column names.</span>
            <input ref={input} type="file" accept=".csv,.tsv,.txt,.xlsx" className="import-file" onChange={e => readFile(e.target.files[0])} aria-label="Upload a CSV or XLSX file" />
          </label>
          <button className={'import-card' + (mode === 'crm' ? ' on' : '')} onClick={() => setMode(m => m === 'crm' ? null : 'crm')} aria-expanded={mode === 'crm'}><Icon name="sync" /><span className="import-card-title">From another CRM</span><span className="import-card-subtitle">Salesforce, HubSpot, Pipedrive or Zoho. Read only.</span></button>
          <button className={'import-card' + (mode === 'paste' ? ' on' : '')} onClick={() => setMode(m => m === 'paste' ? null : 'paste')} aria-expanded={mode === 'paste'}><Icon name="column" /><span className="import-card-title">Paste a table</span><span className="import-card-subtitle">Copy rows from a sheet, headers included.</span></button>
        </div>
        {mode === 'crm' && <div className="import-crms">{CRMS.map(c => <button key={c.id} className="import-crm" onClick={() => setCrm(c)}><span className="import-crm-name">{c.name}</span><span className="crm-meta">{c.reads}</span><span className="grow" /><span className="btn sm">Connect</span></button>)}</div>}
        {mode === 'paste' && <div className="import-paste">
          <textarea className="input" rows={6} value={paste} onChange={e => setPaste(e.target.value)} placeholder={'Deal Name\tCompany\tDeal Value\nAcme Corp, Platform expansion\tAcme Corp\t$450,000'} aria-label="Pasted table" />
          <button className="btn" disabled={!paste.trim()} onClick={() => onLoad(parseCsv(paste), { kind: 'paste', name: 'Pasted table' })}>Read table</button>
        </div>}
        <p className="import-sample">No file to hand? <button className="link-button" onClick={() => sample(null)}>Use the sample file</button> with 12 {meta.label.toLowerCase()}.</p>
      </>}
      {table && <div className="import-loaded">
        <div className="import-loaded-head"><Icon name="file" /><span className="grow"><b>{source?.name}</b> <span className="crm-meta">{table.rows.length} rows, {table.headers.length} columns</span></span><button className="btn ghost sm" onClick={onClear}>Change source</button></div>
        <Preview table={table} />
        <div className="import-foot"><span className="grow crm-meta">Nothing is written until the last step.</span><button className="btn primary" onClick={onNext}>Map columns<Icon name="right" /></button></div>
      </div>}
      {recent.length > 0 && <section className="import-history" aria-labelledby="im-hist">
        <h2 id="im-hist" className="record-page-heading">Recent imports</h2>
        <ul className="crm-list">{recent.map(r => {
          const live = !r.undone && Date.now() - Date.parse(r.at) < DAY
          return <li key={r.id} className="crm-row static"><Icon name="history" /><span className="grow truncate">{r.name} <span className="crm-meta">{OBJECTS[r.object].label.toLowerCase()}, {r.counts.new} new, {r.counts.updated} updated · {rel(r.at)}</span></span>
            {r.undone ? <span className="crm-meta">Undone</span> : live ? <button className="btn ghost sm" onClick={() => onUndo(r)}><Icon name="undo" />Undo</button> : <span className="crm-meta">Undo closed</span>}</li>
        })}</ul>
      </section>}
      {crm && <ConnectModal crm={crm} object={object} onClose={() => setCrm(null)} onDone={() => { sample(crm.id); setCrm(null) }} />}
    </div>
  )
}
function ConnectModal({ crm, object, onClose, onDone }) {
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (!busy) return; const t = setTimeout(onDone, 900); return () => clearTimeout(t) }, [busy])
  return (
    <Modal title={`Connect ${crm.name}`} onClose={onClose} size="small" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy} onClick={() => setBusy(true)}>{busy ? 'Connecting' : 'Connect'}</button></>}>
      <ul className="import-connect">
        <li><Icon name="check" />I read {crm.reads.toLowerCase()}. Read only.</li>
        <li><Icon name="lock" />Nothing in {crm.name} changes. You can disconnect in Settings.</li>
        <li><Icon name="file" />I load {OBJECTS[object].label.toLowerCase()} as a table, then you map and dry run it like a file.</li>
      </ul>
    </Modal>
  )
}
function Preview({ table, rows = 5 }) {
  return (
    <div className="record-table-wrap import-preview"><table className="record-table">
      <thead><tr>{table.headers.map((h, i) => <th key={i} scope="col"><span className="import-header-cell">{h}</span></th>)}</tr></thead>
      <tbody>{table.rows.slice(0, rows).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c || <span className="crm-field-empty">Empty</span>}</td>)}</tr>)}</tbody>
      {table.rows.length > rows && <tfoot><tr><td colSpan={table.headers.length}>{table.rows.length - rows} more rows</td></tr></tfoot>}
    </table></div>
  )
}

/* ---------- Step 2: Map ---------- */
function MapStep({ object, table, mapping, setMapping, stageMap, setStageMap, canNext, onBack, onNext }) {
  const meta = OBJECTS[object], primary = primaryOf(object)
  const set = (col, field) => setMapping(ms => ms.map(m => m.col === col ? { ...m, field, conf: field ? Math.max(m.conf, .99) : 0, reason: field === '__custom' ? `New text field '${m.header}' on ${meta.label.toLowerCase()}.` : field ? 'Set by you.' : 'Skipped. This column is not imported.' } : m))
  const matched = mapping.filter(m => m.field && m.field !== '__custom').length, unsure = mapping.filter(m => m.field && m.conf < .9).length
  const taken = mapping.reduce((a, m) => { if (m.field && m.field !== '__custom') a[m.field] = (a[m.field] || 0) + 1; return a }, {})
  const stageCol = mapping.find(m => m.field === 'StageName')
  return (
    <div className="import-step">
      <p className="raya-note import-raya"><Icon name="spark" />I matched {matched} of {mapping.length} columns{unsure ? `. Check the ${unsure} not marked High` : ''}. Change any field before the dry run.</p>
      <div className="import-map" role="table" aria-label="Column mapping">
        <div className="import-map-row head" role="row"><span role="columnheader">Column in file</span><span role="columnheader">Raya field</span><span role="columnheader">Confidence</span></div>
        {mapping.map(m => (
          <div key={m.col} className="import-map-row" role="row">
            <div role="cell" className="import-col"><b>{m.header}</b><span className="crm-meta truncate">{m.values.slice(0, 3).join(', ') || 'No values'}</span></div>
            <div role="cell" className="import-field">
              <Select value={m.field} onChange={e => set(m.col, e.target.value)} aria-label={`Field for ${m.header}`}>
                <option value="">Skip column</option>
                {meta.fields.map(f => <option key={f.key} value={f.key}>{f.label}{f.primary ? ' (required)' : ''}</option>)}
                <option value="__custom">{`New field: ${m.header}`}</option>
              </Select>
              {!m.field && <button className="btn ghost sm" onClick={() => set(m.col, '__custom')}><Icon name="plus" />Create custom field</button>}
              {m.field && taken[m.field] > 1 && <span className="import-warn">2 columns map here</span>}
            </div>
            <div role="cell" className="import-conf"><span className={'crm-field-pill ' + (m.conf >= .9 ? 'tone-good' : m.conf >= .7 ? 'tone-warning' : m.field ? 'tone-bad' : '')}>{m.field ? confLabel(m.conf) + ' ' + Math.round(m.conf * 100) + '%' : 'Not mapped'}</span></div>
            <p className="import-why" role="cell">{m.reason}</p>
          </div>
        ))}
      </div>
      {stageCol && <section className="import-sec" aria-labelledby="import-stages">
        <h2 id="import-stages" className="record-page-heading">Stage values</h2>
        <p className="crm-meta import-lead">Values in '{stageCol.header}' and the pipeline stage each becomes.</p>
        <div className="import-stages">{Object.keys(stageMap).map(v => {
          const p = proposeStage(v)
          return <div key={v} className="import-stage-row"><span className="crm-field-pill">{v}</span><Icon name="arrowR" /><Select value={stageMap[v]} onChange={e => setStageMap(s => ({ ...s, [v]: e.target.value }))} aria-label={`Stage for ${v}`}><option value="">Pick a stage</option>{ALL_STAGES.map(s => <option key={s} value={s}>{s}</option>)}</Select><span className="crm-meta">{stageMap[v] === p.stage ? p.why : 'Set by you.'}</span></div>
        })}</div>
      </section>}
      <div className="import-foot"><button className="btn ghost" onClick={onBack}>Back</button><span className="grow crm-meta">{!mapping.some(m => m.field === primary.key) ? `Map a column to ${primary.label} to continue.` : !canNext ? 'Pick a stage for every value.' : 'Nothing is written yet.'}</span><button className="btn primary" disabled={!canNext} onClick={onNext}>Dry run<Icon name="right" /></button></div>
    </div>
  )
}

/* ---------- Step 3: Dry run ---------- */
function DryRun({ object, plan, table, log, overwrite, setOverwrite, mapping, stageMap, onBack, onWrite }) {
  const meta = OBJECTS[object], again = log.find(x => x.fp === plan.fp && x.finished && !x.undone)
  const writes = plan.newRows.length + plan.updated.length
  const credits = writes // Demo pricing: 1 credit per row written. <TBD: source>
  const download = () => {
    const csv = toCsv([...table.headers, 'Reason'], plan.failing.map(r => [...r.cells, r.errors.join('; ')]))
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'failing-rows.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const tiles = [['new', 'New', plan.newRows.length, 'tone-good'], ['updated', 'Updated', plan.updated.length, 'tone-info'], ['unchanged', 'Unchanged', plan.unchanged.length, ''], ['failing', 'Failing', plan.failing.length, 'tone-bad']]
  return (
    <div className="import-step">
      <div className="import-nothing"><Icon name="shield" /><span><b>Nothing is written yet.</b> This is what the import would do to your {meta.label.toLowerCase()}.</span></div>
      {again && <p className="raya-note import-raya"><Icon name="info" />You imported this file {rel(again.at)}. Running it again changes nothing that is already in Raya.</p>}
      <div className="import-counts">{tiles.map(([k, l, n, tone]) => <div key={k} className={'import-count ' + tone}><span className="import-count-count">{n}</span><span className="import-count-label">{l}</span></div>)}</div>
      <div className="import-option"><Toggle on={overwrite} onChange={() => setOverwrite(v => !v)} label="Overwrite values you set or approved" /><span><b>Overwrite values you set or approved</b><span className="crm-meta import-option-subtitle">{overwrite ? 'File values replace every value on the record.' : `Off: values you edited, or approved from email and meetings, stay. ${plan.kept} ${plan.kept === 1 ? 'value' : 'values'} kept.`}</span></span></div>

      {plan.dupes.length > 0 && <section className="import-sec" aria-labelledby="import-dupes">
        <h2 id="import-dupes" className="record-page-heading">Matched to records already in Raya <span className="record-page-count">{plan.rows.filter(r => r.match).length}</span></h2>
        <p className="crm-meta import-lead">Matched by {object === 'person' ? 'email' : object === 'company' ? 'domain, then name' : 'deal name'}. These records were built from your email and meetings.</p>
        <div className="import-dupes">{plan.dupes.map(r => <Dupe key={r.i} r={r} object={object} />)}</div>
      </section>}

      {plan.failing.length > 0 && <section className="import-sec" aria-labelledby="import-fail">
        <h2 id="import-fail" className="record-page-heading">Failing rows <span className="record-page-count">{plan.failing.length}</span><span className="grow" /><button className="btn ghost sm" onClick={download}><Icon name="file" />Download failing rows</button></h2>
        <ul className="crm-list">{plan.failing.map(r => <li key={r.i} className="crm-row static import-fail"><Icon name="warn" /><span className="grow"><span className="import-error-row-title">Row {r.i + 2}: {r.title}</span><span className="crm-meta import-error-row-meta">{r.errors.join('. ')}.</span></span></li>)}</ul>
      </section>}

      {plan.newRows.length > 0 && <section className="import-sec" aria-labelledby="im-new">
        <h2 id="im-new" className="record-page-heading">New {meta.label.toLowerCase()} <span className="record-page-count">{plan.newRows.length}</span></h2>
        <ul className="crm-list">{plan.newRows.map(r => <li key={r.i} className="crm-row static"><Icon name="plus" /><span className="grow truncate">{r.title}{r.notes.length > 0 && <span className="crm-meta"> {r.notes.join('. ')}</span>}</span>{object === 'deal' && r.values.Amount != null && <span className="crm-meta">{display(fieldOf('deal', 'Amount'), r.values.Amount)}</span>}</li>)}</ul>
      </section>}

      <details className="import-code"><summary>See the steps I will run</summary>
        <pre>{[`read ${table.rows.length} rows`,
          ...mapping.filter(m => m.field).map(m => m.field === '__custom' ? `column '${m.header}' -> new field '${m.header}'` : `column '${m.header}' -> ${fieldOf(object, m.field).label}`),
          ...Object.entries(stageMap).map(([v, s]) => `stage '${v}' -> ${s}`),
          `match on ${object === 'person' ? 'email' : object === 'company' ? 'domain, then name' : 'deal name'}`,
          `skip rows that fail (${plan.failing.length})`, overwrite ? 'overwrite every differing value' : 'keep values you edited or approved, update the rest',
          `write ${plan.newRows.length} new, ${plan.updated.length} updated as actor 'import'`, 'log every change in history as Imported, undo open 24 hours'].join('\n')}</pre>
      </details>

      <div className="import-foot"><button className="btn ghost" onClick={onBack}>Back</button><span className="grow crm-meta">{writes ? `Cost: ${credits} ${credits === 1 ? 'credit' : 'credits'}. Undo for 24 hours.` : 'Nothing to write. Every row is already in Raya or failing.'}</span>
        <button className="btn primary" disabled={!writes} onClick={onWrite}>{writes ? `Import ${writes} ${writes === 1 ? 'row' : 'rows'}` : 'Nothing to import'}</button></div>
    </div>
  )
}
function Dupe({ r, object }) {
  const fields = OBJECTS[object].fields.filter(f => r.values[f.key] != null)
  const changed = new Set(r.changes.map(c => c.field)), kept = new Set(r.kept.map(c => c.field))
  return (
    <div className="import-dupe">
      <div className="import-dupe-head"><span className="grow truncate"><b>{r.title}</b></span><span className={'crm-field-pill ' + (r.changes.length ? 'tone-info' : '')}>{r.changes.length ? `${r.changes.length} to update` : r.kept.length ? 'Record kept' : 'No change'}</span></div>
      <table className="import-side"><thead><tr><th scope="col">Field</th><th scope="col">In Raya</th><th scope="col">In file</th></tr></thead>
        <tbody>{fields.map(f => { const a = getPath(r.match, f.key), b = r.values[f.key], diff = String(a ?? '') !== String(b ?? '')
          return <tr key={f.key} className={changed.has(f.key) ? 'chg' : kept.has(f.key) ? 'kept' : ''}><th scope="row">{f.label}</th><td>{display(f, a) || <span className="crm-field-empty">Empty</span>}</td><td>{display(f, b)}{diff && <span className="import-tag">{changed.has(f.key) ? 'Update' : 'Kept'}</span>}</td></tr> })}</tbody>
      </table>
    </div>
  )
}

/* ---------- Step 4: Import ---------- */
function Result({ run, object, onUndo, onAgain }) {
  const { go } = useStore()
  const total = run.updated.length + run.created.length, pct = total ? Math.round(Math.min(run.progress, total) / total * 100) : 100
  const meta = OBJECTS[object], live = !run.undone && Date.now() - Date.parse(run.at) < DAY
  if (!run.finished) return (
    <div className="import-step import-progress" aria-live="polite">
      <p><b>Importing</b> <span className="crm-meta">{Math.min(run.progress, total)} of {total} writes</span></p>
      <Meter value={pct} label="Import progress" />
    </div>
  )
  return (
    <div className="import-step">
      <div className="import-nothing done"><Icon name="checkCircle" /><span><b>{run.undone ? 'Import undone.' : 'Imported.'}</b> {run.counts.new} new, {run.counts.updated} updated, {run.counts.unchanged} unchanged, {run.counts.failing} failed{run.counts.kept ? `, ${run.counts.kept} values kept` : ''}.</span></div>
      {run.updated.length > 0 && <section className="import-sec" aria-labelledby="im-upd"><h2 id="im-upd" className="record-page-heading">Changed in history as Imported <span className="record-page-count">{run.updated.length}</span></h2>
        <ul className="crm-list">{run.updated.map((u, i) => { const f = fieldOf(object, u.field); return <li key={i}><button className="crm-row" onClick={() => go(recordPath(object, u.id))}><Icon name="history" /><span className="grow truncate">{u.title} <span className="crm-meta">{f.label}: {u.from != null && u.from !== '' ? <><s>{display(f, u.from)}</s> to </> : ''}{display(f, u.to)}</span></span><Icon name="right" /></button></li> })}</ul>
      </section>}
      {run.created.length > 0 && <section className="import-sec" aria-labelledby="im-crt"><h2 id="im-crt" className="record-page-heading">New {meta.label.toLowerCase()} <span className="record-page-count">{run.created.length}</span></h2>
        <ul className="crm-list">{run.created.map(c => <li key={c.key} className="crm-row static"><Icon name="plus" /><span className="grow truncate">{c.title}</span>{Object.keys(c.custom || {}).length > 0 && <span className="crm-meta">{Object.entries(c.custom).map(([k, v]) => `${k}: ${v}`).join(', ')}</span>}</li>)}</ul>
      </section>}
      <div className="import-foot">
        {live ? <button className="btn ghost" onClick={onUndo}><Icon name="undo" />Undo import</button> : <span className="crm-meta">{run.undone ? 'Undone.' : 'Undo closed after 24 hours.'}</span>}
        <span className="grow" /><button className="btn" onClick={onAgain}>Import another</button>
        <button className="btn primary" onClick={() => go(listPathOf(object))}>View {meta.label.toLowerCase()}</button>
      </div>
    </div>
  )
}
