/* CSV helpers (19 Oct 2026). Pure, no network: parseCsv turns CSV text into rows of cells (quotes, escaped quotes, commas and
   line breaks inside quotes, CRLF); guessField maps a header to a person field. Used by booth-lead import (Events) and data/events.js. */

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

