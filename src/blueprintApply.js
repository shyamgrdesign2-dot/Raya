/* Build your CRM, the part that writes (11 Nov 2026). src/blueprint proposes items and writes nothing; this file is the only place
   an item becomes a change, and it knows the 3 stores a setup lives in: the data model (data/crmSettings.js), automations
   (data/automations.js) and records (data/crmViews.js).
     stateOf(item, done)   'added' (this build added it) | 'there' (Raya already has it) | 'blocked' (why) | 'open'
     applyItem(item)       makes the change, writes 1 line to the data model's change log, returns what to remember for Undo
     undoBuild(build)      puts the data model back as it was before the build, removes its automations and its imported rows
   An automation is added as a draft: it runs only after a dry run and Publish (pages/Automations.jsx). */
import { OBJECTS, fieldsAllOf } from './crm'
import { fieldsOf, getCs, logLine, putFields, setCs } from './data/crmSettings'
import { addAuto, autoOf, defFrom, removeAuto } from './data/automations'
import { addRecord, newId, removeRecords } from './data/crmViews'

export const knownFields = () => Object.fromEntries(['person', 'company', 'deal'].map(o => [o, fieldsAllOf(o).map(({ key, label }) => ({ key, label }))]))
const save = (fn, text, object) => setCs(s => ({ ...fn(s), log: [logLine(`${text}, from Build your CRM`, 'build', object), ...(s.log || [])] }))
const custom = (cs, id) => cs.customs.find(o => o.id === id)

export function stateOf(item, done = {}) {
  const cs = getCs(), c = item.cmd, mine = done[item.id]
  if (!c) return 'open'
  if (c.name === 'addAutomation') return mine && autoOf(mine.autoId) ? 'added' : 'open'
  if (c.name === 'importRows') return mine ? 'added' : c.object === 'deal' ? 'blocked' : !OBJECTS[c.object] ? 'blocked' : 'open'
  const there = c.name === 'addObject' ? !!OBJECTS[c.object.id] : c.name === 'addField' ? fieldsOf(cs, c.object).some(f => f.key === c.field.key) : !!custom(cs, c.id)?.inSidebar
  return there ? (mine ? 'added' : 'there') : 'open'
}
// Why an item cannot be added yet, in plain words.
export const blockOf = item => item.cmd?.name !== 'importRows' ? '' : item.cmd.object === 'deal' ? 'Importing deals is not built yet. A deal needs a stage, and Raya will not pick one.' : 'Add the list first, then import its rows.'

export function applyItem(item) {
  const c = item.cmd
  if (c.name === 'addObject') { const o = c.object; save(s => ({ ...s, customs: [...s.customs, { ...o, custom: true, inSidebar: true, fields: o.fields.map(f => ({ unknown: false, ...f })) }] }), `${o.label} created`, o.id); return { at: Date.now() } }
  if (c.name === 'addField') { save(s => putFields(s, c.object, [...fieldsOf(s, c.object), { unknown: false, ...c.field, added: true }]), `${c.field.label} added`, c.object); return { at: Date.now() } }
  if (c.name === 'showObject') { save(s => ({ ...s, customs: s.customs.map(o => o.id === c.id ? { ...o, inSidebar: true } : o) }), `${custom(getCs(), c.id)?.label || c.id} shown in the sidebar`, c.id); return { at: Date.now() } }
  if (c.name === 'addAutomation') return { autoId: addAuto({ name: c.auto.name, object: c.auto.object, def: defFrom(c.auto) }) }
  const rows = c.rows.map(r => ({ Id: newId(c.object.slice(0, 3)), ...r })); [...rows].reverse().forEach(r => addRecord(c.object, r))
  return { object: c.object, rowIds: rows.map(r => r.Id) }
}

// before: { objects, customs } as getCs() held them when the build began. done: { [itemId]: what applyItem returned }.
export function undoBuild({ before, done = {} }) {
  for (const d of Object.values(done)) { if (d.autoId) removeAuto(d.autoId); if (d.rowIds) removeRecords(d.object, d.rowIds) }
  if (before) setCs(s => ({ ...s, objects: before.objects, customs: before.customs, log: [logLine('Undid a build from Build your CRM', 'build'), ...(s.log || [])] }))
}
export const snapshot = () => { const { objects, customs } = getCs(); return { objects, customs } }
