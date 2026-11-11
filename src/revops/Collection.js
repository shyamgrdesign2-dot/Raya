/* Collection (11 Nov 2026): 1 kind of record, read through the schema. It lists, finds, cleans and checks; it never writes
   (RevOps.save does). Generic: nothing here names a team, a quota or a rule. Pure. */
import { ENTITIES } from './schema'
import { clean as cleanConditions, problems as conditionProblems } from './conditions'
import { isPeriod } from './periods'

const low = v => String(v ?? '').trim().toLowerCase()
const CAST = {
  text: v => String(v ?? '').trim().replace(/\s+/g, ' '), email: v => low(v), select: v => String(v ?? ''), hidden: v => v || null,
  ref: v => v || null, refs: v => [...new Set([v].flat().filter(Boolean))], money: v => Number(v) > 0 ? Math.round(Number(v)) : null,
  period: v => String(v ?? ''), conditions: cleanConditions, bool: v => !!v,
}
const blank = f => f.default !== undefined ? f.default : CAST[f.type](f.type === 'bool' ? false : f.type === 'refs' || f.type === 'conditions' ? [] : '')
const empty = v => v == null || v === '' || (Array.isArray(v) && !v.length)
const a = word => (/^[aeiou]/i.test(word) ? 'an ' : 'a ') + word

export class Collection {
  constructor(kind, model) { this.kind = kind; this.def = ENTITIES[kind]; this.model = model; this.rows = model.data[this.def.key] || {} }

  list() { const all = Object.values(this.rows), key = r => String(r.name || r.period || '')
    return this.def.ordered ? all.sort((x, y) => x.order - y.order) : all.sort((x, y) => key(x).localeCompare(key(y))) }
  get(id) { return this.rows[id] || null }
  // By id, by full name, or by first name when exactly 1 record has it. 2 people called Alex: no match, never a guess.
  find(text) { const t = low(text).replace(/['’]s$/, ''); if (!t) return null
    const all = this.list(), first = all.filter(r => low(r.name).split(' ')[0] === t)
    return this.rows[text] || all.find(r => low(r.name) === t) || (first.length === 1 ? first[0] : null) }
  // The record an input is about: its id, or the record that already holds the same unique key (1 quota per owner per period).
  identity(input) { const id = input.id || (this.def.idFrom && input[this.def.idFrom]); if (id && this.rows[id]) return id
    const by = this.def.uniqueBy; return by ? this.list().find(r => by.every(k => r[k] === input[k]))?.id || null : null }
  // Input to stored values. Only the keys given change, so a partial input is an update. A new record gets blanks and defaults.
  clean(input, prev) { const out = {}
    for (const f of this.def.fields) { if (f.virtual) continue
      if (f.key in input) out[f.key] = CAST[f.type](input[f.key]); else if (!prev) out[f.key] = blank(f) }
    return out }
  // What stops this record from being saved, in plain words. [] when it is fine.
  check(rec) { const out = [], d = this.def, m = this.model
    for (const f of d.fields) { const v = rec[f.key]; if (f.virtual) continue
      if (f.required && empty(v)) { out.push(`${d.article} needs ${f.need || a(f.label.toLowerCase())}.`); continue }
      if (empty(v)) continue
      if (f.unique && this.list().some(r => r.id !== rec.id && low(r[f.key]) === low(v))) out.push(`${d.article} called ${v} already exists.`)
      if (f.type === 'email' && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(v)) out.push('That email does not look right.')
      if (f.type === 'period' && !isPeriod(v)) out.push('Pick a period.')
      if (f.type === 'conditions') out.push(...conditionProblems(v))
      if (f.ref) for (const id of [v].flat()) if (!(f.extra || []).some(x => x[0] === id) && !m.locate(id, f.ref)) out.push(`${f.label} points at something that no longer exists.`)
      if (f.key === 'parentId') for (let p = v, k = 0; p && k < 50; p = this.rows[p]?.parentId, k++) if (p === rec.id) { out.push(`${d.article} cannot sit inside itself.`); break }
    }
    return out }
}
