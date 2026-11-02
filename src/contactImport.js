/* Contact import (Proposed, 19 Oct 2026). Pure: CSV text in, a plan out. Nothing is added until the user confirms (ImportContacts.jsx).
   Pipeline, the same shape the backend runs at scale (docs/contacts-at-scale.md):
   1. parse    RFC 4180-ish CSV: quotes, escaped quotes, commas and line breaks inside quotes, CRLF.
   2. map      guess each column from its header (Email, E-mail address, Job title, Company, First/Last name...). The user can change it.
   3. validate a row needs a name or an email. An email must look like one. Bad rows go to an error file, with the reason.
   4. dedupe   by email, against everyone already in Contacts and within the file. The first copy wins.
   5. resolve  each person to an account: company name first, then the email's domain against the account's website.
   No model, no network: the prototype keeps imported people in state.importedContacts. */
import { ACCOUNTS } from './data'
import { newId } from './model'

export const FIELDS = [
  ['name', 'Full name'], ['first', 'First name'], ['last', 'Last name'], ['email', 'Email'], ['title', 'Job title'],
  ['company', 'Company'], ['phone', 'Phone'], ['place', 'Location'], ['linkedin', 'LinkedIn URL'], ['', 'Do not import'],
]
const GUESS = [
  ['email', /e-?mail/i], ['first', /^first|given/i], ['last', /^last|surname|family/i], ['name', /^(full )?name$|contact name|person/i],
  ['title', /title|role|position|designation/i], ['company', /company|account|organi[sz]ation|employer/i], ['phone', /phone|mobile|tel/i],
  ['place', /city|location|country|region|state/i], ['linkedin', /linkedin/i],
]
export const guessField = h => (GUESS.find(([, re]) => re.test(h)) || [''])[0]

// CSV text to rows of cells. Handles quoted cells with commas, quotes ("") and line breaks.
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false
  const s = String(text || '').replace(/^﻿/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c; continue }
    if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter(r => r.some(x => x.trim()))
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const host = w => String(w || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]
// Company name, else email domain against account websites. Free mail (gmail and the like) never matches an account.
const FREE = /^(gmail|yahoo|outlook|hotmail|icloud|proton|rediffmail)\./
function accountFor(company, email) {
  const c = String(company || '').trim().toLowerCase()
  const byName = c && ACCOUNTS.find(a => a.Name.toLowerCase() === c)
  if (byName) return byName
  const d = String(email || '').split('@')[1]?.toLowerCase()
  return d && !FREE.test(d) ? ACCOUNTS.find(a => host(a.Website) === d) || null : null
}

/* The plan for an import. map: { [columnIndex]: field }. known: emails already in Contacts (lowercase).
   Returns { add: [row view], dupes: [{ line, email }], bad: [{ line, why, cells }], header } */
export function planImport(cells, map, known, file = 'CSV') {
  const [header, ...body] = cells
  const seen = new Set(), add = [], dupes = [], bad = []
  const at = new Date().toISOString()
  body.forEach((r, i) => {
    const v = {}; header.forEach((_, j) => { const f = map[j]; if (f) v[f] = (r[j] || '').trim() })
    const name = v.name || [v.first, v.last].filter(Boolean).join(' '), email = (v.email || '').toLowerCase()
    const line = i + 2
    if (!name && !email) return bad.push({ line, why: 'No name and no email', cells: r })
    if (email && !EMAIL.test(email)) return bad.push({ line, why: 'Email does not look valid', cells: r })
    if (email && (known.has(email) || seen.has(email))) return dupes.push({ line, email })
    if (email) seen.add(email)
    const a = accountFor(v.company, email), id = newId('imp')
    add.push({ id, whoId: id, name: name || email, title: v.title || '', company: a?.Name || v.company || '', accountId: a?.Id || null, place: v.place || '',
      fit: null, email, verified: false, stance: 'Neutral', why: `Imported from ${file}`, phone: v.phone || '', linkedin: v.linkedin || '', imported: at, source: 'Imported' })
  })
  return { add, dupes, bad, header }
}

// A CSV of the rows that could not be imported, with the reason first, so the user can fix and re-import them.
export const errorCsv = (header, bad) => [['Reason', 'Line', ...header], ...bad.map(b => [b.why, b.line, ...b.cells])]
  .map(r => r.map(x => /[",\n]/.test(String(x)) ? '"' + String(x).replace(/"/g, '""') + '"' : String(x)).join(',')).join('\n')

// A template users can fill in.
export const TEMPLATE = 'First name,Last name,Email,Job title,Company,Location,LinkedIn URL\nAsha,Rao,asha.rao@example.com,VP Sales,Example Co,Bengaluru,'
