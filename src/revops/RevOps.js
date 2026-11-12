/* RevOps (11 Nov 2026, Mothi: "plan full data model e2e ... strong dry principle, oops modular design, headless design").
   The team model: teams, members, territories, quotas, routing rules, lead assignments. 1 plain object, kept at state.admin.team:
     { v: 2, teams, members, territories, quotas, rules: { [id]: record }, assignments: { [leadId]: assignment }, settings: { fallbackId } }
   This class is the only writer. It is immutable: save() and remove() return the next model. It holds no hidden state, so the
   model saves, replays and tests as data. Headless: no React, no store, no CRM data. Screens, the chat and tests call the same methods.
     save(kind, input, at)   names become ids (resolve), a named team or territory that does not exist is created, the schema's
                             checks run, the record is stored. { model, record, created, text } or { problems }.
     plan(kind, input)       the same, as a dry run: what would be created and what stops it. The card shows this before Confirm.
     remove(kind, id)        blocked while another record points at it, unless that field cascades (a quota goes with its owner).
   Services read the model and write nothing: territories (TerritoryMap), quotas (QuotaBook), router (Router). */
import { ENTITIES, KINDS, MATCHED } from './schema'
import { Collection } from './Collection'
import { TerritoryMap } from './TerritoryMap'
import { QuotaBook } from './QuotaBook'
import { Router } from './Router'
import { periodLabel, periodOf } from './periods'

const empty = () => ({ v: 2, teams: {}, members: {}, territories: {}, quotas: {}, rules: {}, assignments: {}, settings: { fallbackId: null } })
const tidy = v => String(v ?? '').trim().replace(/\s+/g, ' ')
const plural = (k, word) => `${k} ${word.toLowerCase()}${k === 1 ? '' : word.endsWith('y') ? '' : 's'}`.replace(/y$/, k === 1 ? 'y' : 'ies')

/* The shape before 11 Nov 2026 ({ teams: [{ id, name }], territories: [name], members: { [key]: { ..., territories, quota } } }) is
   read as version 2: territory names become records, and a member's quota becomes that year's Quota record. */
function upgrade(d, at) {
  if (d?.v === 2) return d
  const out = empty(); if (!d) return out
  for (const t of d.teams || []) out.teams[t.id] = { id: t.id, name: t.name, parentId: null, leadId: null }
  const terr = {}; (d.territories || []).forEach((name, i) => { const id = `ter_${i + 1}`; terr[name.toLowerCase()] = id; out.territories[id] = { id, name, parentId: null, rules: [] } })
  Object.entries(d.members || {}).forEach(([id, m], i) => {
    out.members[id] = { id, name: m.name || id, email: m.email || '', title: m.title || '', teamId: m.teamId || null, territoryIds: (m.territories || []).map(n => terr[n.toLowerCase()]).filter(Boolean), userId: m.userId || null }
    if (Number(m.quota) > 0) out.quotas[`quo_${i + 1}`] = { id: `quo_${i + 1}`, ownerId: id, period: periodOf(m.at || at), amount: Number(m.quota) } })
  return out
}

export class RevOps {
  constructor(data, at) { this.at = at || new Date().toISOString(); this.data = upgrade(data, this.at) }
  patch(part) { return new RevOps({ ...this.data, ...part }, this.at) }

  col(kind) { return new Collection(kind, this) }
  list(kind) { return this.col(kind).list() }
  get(kind, id) { return this.data[ENTITIES[kind].key][id] || null }
  // Any record by id: { kind, record }. Ids are unique across kinds.
  locate(id, kinds = KINDS) { for (const kind of kinds) { const record = this.get(kind, id); if (record) return { kind, record } } return null }
  // What to call a record on screen and in the log.
  label(id) { if (id === MATCHED) return "the lead's territory"; const x = this.locate(id); return !x ? '' : x.kind === 'quota' ? `${this.label(x.record.ownerId)} · ${periodLabel(x.record.period)}` : x.record.name }
  get territories() { return new TerritoryMap(this) }
  get quotas() { return new QuotaBook(this) }
  get router() { return new Router(this) }

  // Every signed-in person is a member. people: [{ Id, Name, Email }]. Adds the ones that are missing; changes nobody.
  withPeople(people) { const add = (people || []).filter(u => !this.data.members[u.Id]); if (!add.length) return this
    return this.patch({ members: { ...this.data.members, ...Object.fromEntries(add.map(u => [u.Id, { id: u.Id, name: u.Name, email: u.Email || '', title: '', teamId: null, territoryIds: [], userId: u.Id }])) } }) }

  // Names to ids on every ref field given. { input, creates: [{ kind, name, field }], problems }.
  resolve(kind, input) { const out = { ...input }, creates = [], problems = []
    for (const f of ENTITIES[kind].fields) { if (!f.ref || !(f.key in input)) continue
      const one = v => { if (v == null || v === '') return null
        if ((f.extra || []).some(x => x[0] === v) || this.locate(v, f.ref)) return v
        for (const k of f.ref) { const r = this.col(k).find(v); if (r) return r.id }
        if (f.create) { if (!creates.some(c => c.name.toLowerCase() === tidy(v).toLowerCase())) creates.push({ kind: f.ref[0], name: tidy(v), field: f.key }); return tidy(v) }
        problems.push(`No ${f.ref.map(k => ENTITIES[k].label.toLowerCase()).join(' or ')} called ${v}.`); return null }
      out[f.key] = f.type === 'refs' ? [input[f.key]].flat().map(one).filter(Boolean) : one(input[f.key]) }
    return { input: out, creates, problems } }

  save(kind, input, at = this.at) { const def = ENTITIES[kind], r = this.resolve(kind, input); if (r.problems.length) return { problems: r.problems }
    let model = this; const vals = r.input
    for (const c of r.creates) { const made = model.save(c.kind, { name: c.name }, at); if (made.problems) return made
      model = made.model; vals[c.field] = Array.isArray(vals[c.field]) ? vals[c.field].map(x => x === c.name ? made.record.id : x) : made.record.id }
    const col = model.col(kind), id = col.identity(vals), prev = id ? col.get(id) : null
    const record = { ...prev, ...col.clean(vals, prev), id: id || (def.idFrom && vals[def.idFrom]) || model.nextId(kind) }
    if (def.ordered && record.order == null) record.order = col.list().length + 1
    const problems = col.check(record); if (problems.length) return { problems }
    model = model.patch({ [def.key]: { ...model.data[def.key], [record.id]: record } })
    if (def.after) model = def.after(model, record, vals, at) || model
    return { model, record, created: !prev, text: def.say ? def.say(model, record, !prev, vals) : `${def.label} ${model.label(record.id)} ${prev ? 'updated' : 'created'}` } }

  // The dry run the card shows before Confirm: { id, created, creates, problems }.
  plan(kind, input) { const r = this.resolve(kind, input), out = r.problems.length ? { problems: r.problems } : this.save(kind, input)
    return { id: this.col(kind).identity(r.input), created: !!out.created, creates: r.creates, problems: out.problems || [] } }

  // Who points at a record: [{ kind, field, ids }].
  users(kind, id) { return KINDS.flatMap(k => ENTITIES[k].fields.filter(f => f.ref?.includes(kind)).map(field => ({ kind: k, field, ids: this.list(k).filter(r => [r[field.key]].flat().includes(id)).map(r => r.id) }))).filter(u => u.ids.length) }

  remove(kind, id) { const def = ENTITIES[kind], record = this.get(kind, id); if (!record) return { problems: ['That is already gone.'] }
    const users = this.users(kind, id), blocks = users.filter(u => !u.field.cascade), what = def.label.toLowerCase()
    const problems = blocks.map(u => `${plural(u.ids.length, ENTITIES[u.kind].label)} ${u.ids.length === 1 ? 'uses' : 'use'} this ${what}. Change ${u.ids.length === 1 ? 'it' : 'them'} first.`)
    if (this.data.settings.fallbackId === id) problems.push('Unrouted leads fall back to this member. Pick another fallback first.')
    if (problems.length) return { problems }
    const data = { ...this.data, [def.key]: { ...this.data[def.key] } }, name = this.label(id); delete data[def.key][id]
    let gone = 0; for (const u of users) { data[ENTITIES[u.kind].key] = { ...data[ENTITIES[u.kind].key] }; for (const x of u.ids) { delete data[ENTITIES[u.kind].key][x]; gone++ } }
    if (def.ordered) Object.values(data[def.key]).sort((x, y) => x.order - y.order).forEach((r, i) => { data[def.key][r.id] = { ...r, order: i + 1 } })
    return { model: new RevOps(data, this.at), text: `${def.label} ${name} removed${gone ? `, with ${plural(gone, 'quota')}` : ''}` } }

  // A new id: the prefix and the next number. No clock and no randomness, so a replay gives the same ids.
  nextId(kind) { const p = ENTITIES[kind].prefix + '_', top = Object.keys(this.data[ENTITIES[kind].key]).map(k => k.startsWith(p) ? Number(k.slice(p.length)) : 0).filter(Number.isFinite)
    return p + (Math.max(0, ...top) + 1) }
}
