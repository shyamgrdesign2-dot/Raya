/* Formula fields (9 Nov 2026, after Airtable). A small language, parsed here and never run as JavaScript (no eval, no Function), so a
   formula can only read fields of its own record and call the functions below.
     References   {Amount}, {Close date}: a field of the same record, by its label (or key).
     Values       12, 3.5, "text", TRUE, FALSE
     Operators    + - * /   & joins text   = != < > <= >= compare   ( )
     Functions    IF(test, then, else)  AND(...)  OR(...)  NOT(x)  ROUND(x, places)  ABS(x)  MIN(...)  MAX(...)  SUM(...)
                  CONCAT(...)  LEN(text)  UPPER(text)  LOWER(text)  BLANK()  TODAY()  DAYS(later, earlier)  DATEADD(date, days)
   compile(text, fields) -> { ok, refs, error, run(get) }: get(fieldKey) returns that field's value on the record.
   An error names the problem and where it is ("Unknown field {Amout}"), so the editor can say it in plain words. */

const FN = {
  IF: a => (truthy(a[0]) ? a[1] : a[2] ?? null),
  AND: a => a.every(truthy), OR: a => a.some(truthy), NOT: a => !truthy(a[0]),
  ROUND: a => { const p = 10 ** (Number(a[1]) || 0); return Math.round(num(a[0]) * p) / p },
  ABS: a => Math.abs(num(a[0])),
  MIN: a => Math.min(...a.flat().map(num)), MAX: a => Math.max(...a.flat().map(num)), SUM: a => a.flat().reduce((n, x) => n + num(x), 0),
  CONCAT: a => a.map(str).join(''), LEN: a => str(a[0]).length, UPPER: a => str(a[0]).toUpperCase(), LOWER: a => str(a[0]).toLowerCase(),
  BLANK: () => null,
  TODAY: () => new Date().toISOString().slice(0, 10),
  DAYS: a => { const x = Date.parse(a[0]), y = Date.parse(a[1]); return Number.isFinite(x) && Number.isFinite(y) ? Math.round((x - y) / 864e5) : null },
  DATEADD: a => { const x = Date.parse(a[0]); return Number.isFinite(x) ? new Date(x + num(a[1]) * 864e5).toISOString().slice(0, 10) : null },
}
export const FUNCTIONS = Object.keys(FN)
const truthy = v => !(v == null || v === '' || v === 0 || v === false)
const num = v => { if (v == null || v === '') return 0; const n = Number(v); return Number.isFinite(n) ? n : 0 }
const str = v => v == null ? '' : String(v)

class FormulaError extends Error {}
function tokens(src) {
  const out = []
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (/\s/.test(c)) { i++; continue }
    if (c === '{') { const j = src.indexOf('}', i); if (j < 0) throw new FormulaError('A { has no closing }'); out.push({ t: 'ref', v: src.slice(i + 1, j).trim(), at: i }); i = j + 1; continue }
    if (c === '"' || c === "'") { const j = src.indexOf(c, i + 1); if (j < 0) throw new FormulaError('Text needs a closing quote'); out.push({ t: 'str', v: src.slice(i + 1, j), at: i }); i = j + 1; continue }
    const n = /^\d+(\.\d+)?/.exec(src.slice(i)); if (n) { out.push({ t: 'num', v: Number(n[0]), at: i }); i += n[0].length; continue }
    const w = /^[A-Za-z_]+/.exec(src.slice(i)); if (w) { out.push({ t: 'word', v: w[0].toUpperCase(), at: i }); i += w[0].length; continue }
    const op = /^(<=|>=|!=|[-+*/&=<>(),])/.exec(src.slice(i)); if (op) { out.push({ t: 'op', v: op[0], at: i }); i += op[0].length; continue }
    throw new FormulaError(`"${c}" is not allowed here`)
  }
  return out
}
// Recursive descent: compare < join < add < mul < unary < atom. Builds a tree of plain objects.
function parse(list) {
  let i = 0
  const peek = () => list[i], take = v => { const t = list[i]; if (!t || (v && t.v !== v)) throw new FormulaError(t ? `Expected "${v}" before "${t.v}"` : `Expected "${v}" at the end`); i++; return t }
  const bin = (next, ops) => () => { let l = next(); while (peek()?.t === 'op' && ops.includes(peek().v)) { const op = take().v; l = { k: 'bin', op, l, r: next() } } return l }
  const atom = () => {
    const t = peek(); if (!t) throw new FormulaError('The formula ends too soon')
    if (t.t === 'num' || t.t === 'str') { i++; return { k: 'lit', v: t.v } }
    if (t.t === 'ref') { i++; return { k: 'ref', name: t.v } }
    if (t.t === 'op' && t.v === '(') { i++; const e = cmp(); take(')'); return e }
    if (t.t === 'word') {
      i++
      if (t.v === 'TRUE' || t.v === 'FALSE') return { k: 'lit', v: t.v === 'TRUE' }
      if (!FN[t.v]) throw new FormulaError(`${t.v} is not a function here. Use ${FUNCTIONS.slice(0, 6).join(', ')} and more`)
      take('('); const args = []
      if (peek()?.v !== ')') { args.push(cmp()); while (peek()?.v === ',') { i++; args.push(cmp()) } }
      take(')'); return { k: 'call', fn: t.v, args }
    }
    throw new FormulaError(`"${t.v}" is not expected here`)
  }
  const unary = () => peek()?.t === 'op' && peek().v === '-' ? (i++, { k: 'neg', e: unary() }) : atom()
  const mul = bin(unary, ['*', '/']), add = bin(mul, ['+', '-']), join = bin(add, ['&']), cmp = bin(join, ['=', '!=', '<', '>', '<=', '>='])
  const tree = cmp()
  if (i < list.length) throw new FormulaError(`"${list[i].v}" is not expected here`)
  return tree
}
function evalTree(n, get) {
  switch (n.k) {
    case 'lit': return n.v
    case 'ref': return get(n.key)
    case 'neg': return -num(evalTree(n.e, get))
    case 'call': return FN[n.fn](n.args.map(a => evalTree(a, get)))
    case 'bin': {
      const a = evalTree(n.l, get), b = evalTree(n.r, get)
      switch (n.op) {
        case '+': return num(a) + num(b)
        case '-': return num(a) - num(b)
        case '*': return num(a) * num(b)
        case '/': return num(b) === 0 ? null : num(a) / num(b)
        case '&': return str(a) + str(b)
        case '=': return str(a) === str(b)
        case '!=': return str(a) !== str(b)
        default: { const x = typeof a === 'number' || typeof b === 'number' ? [num(a), num(b)] : [str(a), str(b)]
          return n.op === '<' ? x[0] < x[1] : n.op === '>' ? x[0] > x[1] : n.op === '<=' ? x[0] <= x[1] : x[0] >= x[1] }
      }
    }
  }
  return null
}
// fields: [{ key, label, type }]. A reference matches a label (any case) or a key. A formula may not use itself or another formula
// that uses it: refs are resolved 1 level, and formula fields are not offered as references, so there are no loops.
export function compile(text, fields) {
  const src = String(text || '').trim()
  if (!src) return { ok: false, error: 'Write a formula.', refs: [] }
  try {
    const tree = parse(tokens(src)), refs = []
    const walk = n => {
      if (n.k === 'ref') {
        const f = fields.find(x => x.label.toLowerCase() === n.name.toLowerCase() || x.key === n.name)
        if (!f) throw new FormulaError(`Unknown field {${n.name}}`)
        if (f.type === 'formula') throw new FormulaError(`{${f.label}} is a formula. Use the fields it reads instead`)
        n.key = f.key; refs.push(f.key)
      }
      ;(n.args || []).forEach(walk); if (n.l) walk(n.l); if (n.r) walk(n.r); if (n.e) walk(n.e)
    }
    walk(tree)
    return { ok: true, refs: [...new Set(refs)], run: get => { try { const v = evalTree(tree, get); return typeof v === 'number' && !Number.isFinite(v) ? null : v } catch { return null } } }
  } catch (e) {
    return { ok: false, error: e instanceof FormulaError ? e.message : 'This formula cannot be read.', refs: [] }
  }
}
