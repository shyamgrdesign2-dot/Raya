/* Conditions (11 Nov 2026): the 1 language for "which leads". A territory's rules and a routing rule's "when" are both lists of
   { field, op, value }, and every one must hold. A subject is a plain object: { id, name, state, country, industry, employees }.
   Raya's rule holds: a field that is not on the record fails the condition. Nothing is assumed. Pure. */
export const FIELDS = {
  state: { label: 'State', type: 'text' },
  country: { label: 'Country', type: 'text' },
  industry: { label: 'Industry', type: 'text' },
  employees: { label: 'Employees', type: 'number' },
}
export const OPS = { in: { label: 'is', type: 'text' }, gte: { label: 'at least', type: 'number' }, lte: { label: 'at most', type: 'number' } }
export const opsFor = field => Object.keys(OPS).filter(o => OPS[o].type === FIELDS[field]?.type)

const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()
const or = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`
const num = v => Number(v).toLocaleString('en-US')
const cap = t => String(t || '').trim().replace(/\s+/g, ' ').replace(/(^|\s)[a-z]/g, c => c.toUpperCase())

function cleanOne(c) {
  const f = FIELDS[c?.field]; if (!f) return null
  const op = opsFor(c.field).includes(c.op) ? c.op : opsFor(c.field)[0]
  return f.type === 'number' ? { field: c.field, op, value: Number(String(c.value ?? '').replace(/[^\d.]/g, '')) || 0 }
    : { field: c.field, op, value: [c.value].flat().map(v => String(v ?? '').trim()).filter(Boolean) }
}
export const clean = cs => (Array.isArray(cs) ? cs : []).map(cleanOne).filter(Boolean)
export const problems = cs => clean(cs).filter(c => Array.isArray(c.value) ? !c.value.length : !(c.value > 0)).map(c => `${FIELDS[c.field].label} needs a value.`)
const describe = c => c.op === 'in' ? `${FIELDS[c.field].label} is ${or(c.value)}` : `${FIELDS[c.field].label} ${OPS[c.op].label} ${num(c.value)}`
export const describeAll = cs => clean(cs).map(describe).join(', and ')

// 1 condition against 1 subject. { pass, known, text }: text is the fact the record gives, for the reasoning chain.
export function test(c, subject) {
  const f = FIELDS[c.field], v = subject?.[c.field]
  if (v == null || v === '') return { pass: false, known: false, text: `${f.label} is not on the record.` }
  const pass = c.op === 'in' ? c.value.some(x => same(x, v)) : c.op === 'gte' ? Number(v) >= c.value : Number(v) <= c.value
  return { pass, known: true, text: `${f.label} is ${f.type === 'number' ? num(v) : v}.` }
}
// Every condition holds. An empty list matches nothing here; a caller that means "every lead" checks the length itself.
export const passes = (cs, subject) => cs?.length > 0 && cs.every(c => test(c, subject).pass)
export const firstFail = (cs, subject) => (cs || []).map(c => ({ c, ...test(c, subject) })).find(x => !x.pass) || null

/* A sentence to conditions: "state is Texas or Colorado and employees over 200". The field word is required: "in Texas" alone
   does not say whether Texas is a state, and Raya does not guess. Returns [] when it reads none. */
const WORD = { state: 'state', states: 'state', country: 'country', countries: 'country', industry: 'industry', industries: 'industry', employees: 'employees', headcount: 'employees', size: 'employees' }
const NAMES = Object.keys(WORD).join('|')
export function parse(text) {
  const parts = String(text || '').replace(/[.]+$/, '').split(new RegExp(`\\s*(?:;|,?\\s+and\\s+(?=(?:the\\s+)?(?:${NAMES})\\b))\\s*`, 'i'))
  return clean(parts.map(p => {
    const m = new RegExp(`^(?:the\\s+|with\\s+|where\\s+)*(${NAMES})\\s*(is|are|in|=|of|over|above|more than|at least|>=|>|under|below|less than|at most|<=|<)?\\s*(.+)$`, 'i').exec(p.trim()); if (!m) return null
    const field = WORD[m[1].toLowerCase()], w = (m[2] || '').toLowerCase(), n = Number(m[3].replace(/[^\d.]/g, ''))
    if (FIELDS[field].type !== 'number') return { field, op: 'in', value: m[3].split(/,|\s+or\s+/i).map(cap) }
    const under = /under|below|less|<|at most/.test(w), strict = /over|above|more than|^>$|under|below|less than|^<$/.test(w)
    return { field, op: under ? 'lte' : 'gte', value: strict ? n + (under ? -1 : 1) : n }
  }))
}
