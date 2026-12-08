/* Knowledge base docs (19 Oct 2026). 1 list every reader uses: chat answers (assist.js answerDoc), RFP autofill (data/autofill.js),
   sequence tuning and Plays. It is the sample docs (data/autofill.js KNOWLEDGE) plus the docs you add here (state.kb.docs).
   Adding a doc: upload a file (read in this browser, nothing leaves it) or paste text. Text, Markdown, CSV, TSV and JSON are read and
   split into pages Raya can cite. PDF, Word and images keep their name and size only: the prototype has no parser for them, so the doc
   says "Can't read yet" and Raya never answers from it. Whether Raya answers from a doc is the existing switch (state.autofill.index).
   KbDoc: { id (kbd_), name, kind ('upload' | 'text'), ext, app, category, size, addedAt, addedBy, readable, note?, pages: [{ n, title, keys[], text }] }. */
import { KNOWLEDGE, CATEGORY } from './data/autofill'
import { newId } from './model'

export const CATEGORIES = ['Infosec', 'Product document', 'Pricing', 'Legal', 'Sales plan', 'Playbook', 'Competitive', 'Other']
export const userDocs = s => s.kb?.docs || []
export const knowledgeOf = s => [...KNOWLEDGE, ...userDocs(s)]
export const docOf = (s, id) => knowledgeOf(s).find(d => d.id === id) || null
export const isMine = (s, id) => userDocs(s).some(d => d.id === id)
export const categoryOf = (s, d) => d.category || s.kb?.cats?.[d.id] || CATEGORY[d.id] || 'Other'
export const readableDoc = d => d.readable !== false && (d.pages || []).length > 0

const STOP = new Set('the a an and or of to in on for is are was were be by with as at it this that from your you our we they their will can not no yes if then than into about which what when who how all any each per'.split(' '))
// The words a page is found by: the most frequent terms, 4+ letters, not stop words. answerDoc matches question words against them.
function keysOf(text, title = '') {
  const count = new Map()
  for (const w of (title + ' ' + title + ' ' + text).toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/)) {
    if (w.length < 3 || STOP.has(w)) continue
    count.set(w, (count.get(w) || 0) + 1)
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([w]) => w)
}

const PAGE_CHARS = 1500
// Markdown headings start a new page. Without headings, paragraphs are grouped up to PAGE_CHARS a page.
function pagesFrom(text, ext = 'txt') {
  const t = String(text || '').replace(/\r\n?/g, '\n').trim()
  if (!t) return []
  let parts = []
  if (/^#{1,3}\s/m.test(t) && ['md', 'markdown', 'txt'].includes(ext)) {
    let cur = null
    for (const line of t.split('\n')) {
      const h = /^#{1,3}\s+(.*)/.exec(line)
      if (h) { if (cur && cur.text.trim()) parts.push(cur); cur = { title: h[1].trim(), text: '' } }
      else { if (!cur) cur = { title: '', text: '' }; cur.text += line + '\n' }
    }
    if (cur && cur.text.trim()) parts.push(cur)
  } else {
    const paras = ext === 'csv' || ext === 'tsv' ? t.split('\n') : t.split(/\n\s*\n/)
    let cur = ''
    for (const p of paras) { if ((cur + '\n' + p).length > PAGE_CHARS && cur) { parts.push({ title: '', text: cur }); cur = p } else cur = cur ? cur + '\n' + p : p }
    if (cur) parts.push({ title: '', text: cur })
  }
  return parts.map((p, i) => { const text = p.text.trim(); return { n: i + 1, title: p.title || firstWords(text) || `Page ${i + 1}`, keys: keysOf(text, p.title), text } })
}
const firstWords = t => { const s = t.split('\n').find(l => l.trim()) || ''; const w = s.trim().split(/\s+/).slice(0, 6).join(' '); return w.length < s.trim().length ? w + '…' : w }

// An upload (uploads.js readUpload) to a KbDoc.
export function docFromUpload(s, f, category = 'Other') {
  const pages = f.readable ? pagesFrom(f.text, f.ext) : []
  return { id: newId('kbd'), name: f.name, kind: 'upload', ext: f.ext, app: 'Uploaded', category, size: f.size, addedAt: new Date().toISOString(), addedBy: s.user.Id,
    readable: !!f.readable && pages.length > 0, pages,
    note: f.error || (!f.readable ? `${(f.ext || 'This').toUpperCase()} files can't be read in the prototype yet. Paste the text instead.` : f.truncated ? 'Long file: the first part was read.' : pages.length ? null : 'The file is empty.') }
}
export function docFromText(s, name, text, category = 'Other') {
  const pages = pagesFrom(text, 'md')
  return { id: newId('kbd'), name: name.trim() || 'Untitled doc', kind: 'text', ext: 'md', app: 'Written in Raya', category, size: text.length, addedAt: new Date().toISOString(), addedBy: s.user.Id, readable: pages.length > 0, pages }
}

// Reducer (store.jsx). New docs Raya can read start on: Raya answers from them right away.
export function kbCore(s, a) {
  const kb = { docs: [], cats: {}, ...(s.kb || {}) }, af = { index: {}, docs: [], ...(s.autofill || {}) }
  switch (a.type) {
    case 'kbAdd': return { ...s, kb: { ...kb, docs: [...a.docs, ...kb.docs] }, autofill: { ...af, index: { ...af.index, ...Object.fromEntries(a.docs.filter(readableDoc).map(d => [d.id, true])) } } }
    case 'kbUpdate': return isMine(s, a.id) ? { ...s, kb: { ...kb, docs: kb.docs.map(d => d.id === a.id ? { ...d, ...a.patch } : d) } } : a.patch.category ? { ...s, kb: { ...kb, cats: { ...kb.cats, [a.id]: a.patch.category } } } : s
    case 'kbRemove': { const { [a.id]: _, ...index } = af.index; return { ...s, kb: { ...kb, docs: kb.docs.filter(d => d.id !== a.id) }, autofill: { ...af, index } } }
    case 'kbRestore': {
      const { doc, before, after, offset, indexed, indexValue } = a
      if (kb.docs.some(item => item.id === doc.id)) return s
      const docs = [...kb.docs]
      const preceding = docs.findIndex(item => item.id === after)
      const following = docs.findIndex(item => item.id === before)
      docs.splice(following !== -1 ? following : preceding !== -1 ? preceding + 1 : Math.min(offset, docs.length), 0, doc)
      const { [doc.id]: _, ...oldIndex } = af.index
      const index = indexed ? { ...oldIndex, [doc.id]: indexValue } : oldIndex
      return { ...s, kb: { ...kb, docs }, autofill: { ...af, index } }
    }
    default: return s
  }
}
