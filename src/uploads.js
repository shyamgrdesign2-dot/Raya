/* Files you upload in a chat (Proposed, 18 Oct 2026). Read in the browser, nothing leaves it: text, CSV, TSV, Markdown and JSON are
   read (the first TEXT_CAP characters, so a chat stays small in localStorage). PDF, Office and images keep their name, type and size
   only: the prototype has no parser for them, and Raya says so instead of guessing what is inside. */
const TEXT_EXT = ['txt', 'csv', 'tsv', 'md', 'markdown', 'json', 'log', 'xml', 'html', 'htm', 'yaml', 'yml']
export const MAX_FILES = 5
export const MAX_BYTES = 10 * 1024 * 1024
const TEXT_CAP = 20000

const extOf = name => (String(name).split('.').pop() || '').toLowerCase()
export const fmtSize = n => n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`
const isText = f => TEXT_EXT.includes(extOf(f.name)) || /^text\//.test(f.type) || f.type === 'application/json'

let seq = 0
const uid = () => 'upl_' + Date.now().toString(36) + (seq++).toString(36)

// A File (input, drop or paste) to { id, name, size, type, ext, readable, text?, truncated?, error? }.
export async function readUpload(file) {
  const base = { id: uid(), name: file.name || 'Pasted file', size: file.size, type: file.type || '', ext: extOf(file.name || '') }
  if (file.size > MAX_BYTES) return { ...base, readable: false, error: `Over ${fmtSize(MAX_BYTES)}. Not attached.` }
  if (!isText(file)) return { ...base, readable: false }
  try {
    const all = await file.text()
    return { ...base, readable: true, text: all.slice(0, TEXT_CAP), truncated: all.length > TEXT_CAP }
  } catch { return { ...base, readable: false, error: 'Could not be read.' } }
}

const splitRow = (line, sep) => {
  if (sep === '\t') return line.split('\t')
  const out = []; let cur = '', q = false
  for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = '' } else cur += ch }
  out.push(cur); return out.map(x => x.trim())
}

/* What Raya can say about a file from what it read. Never more than the file shows.
   { kind: 'table' | 'json' | 'text' | 'unread', lines: [string], head?: [col], rows?: [[cell]] } */
export function summarize(f) {
  if (!f.readable) return { kind: 'unread', lines: [f.error || `${(f.ext || 'This').toUpperCase()} files are not read in the prototype. Paste the text you want me to use.`] }
  const t = f.text || ''
  const more = f.truncated ? ' (first part read)' : ''
  if (f.ext === 'csv' || f.ext === 'tsv') {
    const rows = t.split(/\r?\n/).filter(l => l.trim()), sep = f.ext === 'tsv' ? '\t' : ','
    if (!rows.length) return { kind: 'text', lines: ['The file is empty.'] }
    const head = splitRow(rows[0], sep), body = rows.slice(1).map(r => splitRow(r, sep))
    const emailCol = head.findIndex(h => /e-?mail/i.test(h)), withEmail = emailCol >= 0 ? body.filter(r => /@/.test(r[emailCol] || '')).length : 0
    const lines = [`${body.length} rows${more}, ${head.length} columns: ${head.slice(0, 8).join(', ')}${head.length > 8 ? ', and more' : ''}.`]
    if (emailCol >= 0) lines.push(`${withEmail} of ${body.length} rows have an email.`)
    return { kind: 'table', lines, head: head.slice(0, 6), rows: body.slice(0, 5).map(r => r.slice(0, 6)) }
  }
  if (f.ext === 'json') {
    try {
      const v = JSON.parse(t)
      const lines = [Array.isArray(v) ? `A list of ${v.length} items${more}.` : `An object with ${Object.keys(v).length} keys${more}: ${Object.keys(v).slice(0, 8).join(', ')}.`]
      if (Array.isArray(v) && v[0] && typeof v[0] === 'object') lines.push(`Each item has: ${Object.keys(v[0]).slice(0, 8).join(', ')}.`)
      return { kind: 'json', lines }
    } catch { return { kind: 'text', lines: [`Not valid JSON${more}. Read as text.`], preview: t.split(/\r?\n/).slice(0, 6) } }
  }
  const all = t.split(/\r?\n/), words = t.split(/\s+/).filter(Boolean).length
  const title = all.find(l => /^#\s+/.test(l))?.replace(/^#\s+/, '') || all.find(l => l.trim())?.trim().slice(0, 80)
  return { kind: 'text', lines: [`${words} words, ${all.length} lines${more}.${title ? ` Starts with: "${title}".` : ''}`], preview: all.filter(l => l.trim()).slice(0, 6) }
}

// The message's copy of a file: no File object, the text capped, so it saves with the chat.
export const fileMeta = f => ({ id: f.id, name: f.name, size: f.size, ext: f.ext, readable: f.readable, ...(f.readable ? { text: f.text, truncated: !!f.truncated } : {}), ...(f.error ? { error: f.error } : {}) })
