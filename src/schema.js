/* The schema (9 Nov 2026, Mothi: "I will add formulae, views as forms, kanban ... can we make json to table?"). Raya is schema-driven:
   an object's fields and its views are data (JSON); the grid, the board and the form are renderers that read them.
     1. Field types: this registry. 1 entry per type says its icon, its column width, how it lines up, whether a person can edit it,
        whether a column of it can be totalled, and how its value sorts. Add a type here once and every view gets it.
     2. Fields: built-in ones in crm.js OBJECTS, plus the ones an admin adds in Settings > Data model (data/crmSettings.js). Those
        reach every view through setExtraFields, so a field added there is a column, a filter, a board group and a form input.
     3. Views: data/crmViews.js. { layout: 'table' | 'board' | 'form', filters, sorts, groupBy, columns, formFields }.
   Formula fields (formula.js) are computed per record by withFormulas before filters, sorts and totals run, so they filter, sort,
   group and total like any field, and are never written: no person, approval or Raya suggestion can set them.
   Imports formula.js only, so crm.js and the settings store can both import it without a cycle. */
import { compile } from './formula'

const TYPES = {
  text: { icon: 'fText', width: 200, editable: true },
  email: { icon: 'mail', width: 220, editable: true },
  url: { icon: 'chain', width: 200, editable: true },
  phone: { icon: 'call', width: 160, editable: true },
  number: { icon: 'fNumber', width: 120, align: 'right', editable: true, total: true, sort: 'number' },
  currency: { icon: 'amount', width: 140, align: 'right', editable: true, total: true, sort: 'number' },
  date: { icon: 'calendar', width: 140, editable: true, sort: 'date' },
  select: { icon: 'fSelect', width: 160, editable: true, group: true },
  owner: { icon: 'user', width: 160, editable: true, group: true },
  relation: { icon: 'fLink', width: 180, editable: true },
  yesno: { icon: 'fCheck', width: 100, editable: true, group: true },
  formula: { icon: 'function', width: 160, editable: false },
}
export const typeOf = f => TYPES[f?.type] || TYPES.text
// A formula's result shows as its format: number, currency, date or text.
export const FORMULA_FORMATS = [['number', 'Number'], ['currency', 'Currency'], ['date', 'Date'], ['text', 'Text']]

// Fields an admin added in Settings > Data model, per object. Set by the settings store on load and on every change.
let EXTRA = {}
export const setExtraFields = byObject => { EXTRA = byObject || {} }
export const extraFields = object => EXTRA[object] || []

// Formula fields: compiled once per formula text and field list, then run per record. Values land on the row under the field key.
const cache = new Map()
const compiled = (f, fields) => {
  const k = f.key + '|' + f.formula + '|' + fields.map(x => x.key + ':' + x.label).join(',')
  if (!cache.has(k)) { if (cache.size > 200) cache.clear(); cache.set(k, compile(f.formula, fields.filter(x => x.key !== f.key))) }
  return cache.get(k)
}
const read = (row, key) => key.split('.').reduce((o, p) => o == null ? o : o[p], row)
export function withFormulas(fields, rows) {
  const fx = fields.filter(f => f.type === 'formula' && f.formula)
  if (!fx.length) return rows
  return rows.map(r => { const out = { ...r }; for (const f of fx) { const c = compiled(f, fields); out[f.key] = c.ok ? c.run(k => read(r, k)) : null } return out })
}
export const formulaCheck = (f, fields) => compiled(f, fields)
