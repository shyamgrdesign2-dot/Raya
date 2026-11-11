/* Commands (11 Nov 2026): the 1 write path into the team model. A form, a sentence in the chat and a test all produce
   { name, fields }; admin.js runs it (admin only) and logs the line it returns. Nothing else changes the model.
   A Command has 2 methods and no state. Its fields (for a save, the record's schema fields) are what a card or form draws:
     plan(model, fields, ctx)      a dry run: { problems, creates }. The card and the form's Save button read it.
     run(model, fields, at, ctx)   { model, text } (text: the log line) or { problems }.
   Save and remove for every record are generated from the schema: save<Kind>, remove<Kind>. 4 more are written out: moveRule,
   setFallback, routeLeads, unrouteLead. ctx.subjects: the leads as plain subjects (teamSetup.js), needed by routeLeads only. */
import { ENTITIES, KINDS } from './schema'

const Cap = k => k[0].toUpperCase() + k.slice(1)
const ok = { problems: [], creates: [] }

class Command {
  constructor(name, spec) { Object.assign(this, { name, fields: [], title: () => name, done: 'Saved', icon: 'check' }, spec) }
  plan() { return ok }
}
class Save extends Command {
  constructor(kind) { const d = ENTITIES[kind]; super('save' + Cap(kind), { kind, fields: d.fields, icon: d.icon, title: f => f.id ? d.label : `New ${d.label.toLowerCase()}`, done: `${d.label} saved` }) }
  plan(model, fields) { return model.plan(this.kind, fields) }
  run(model, fields, at) { return model.save(this.kind, fields, at) }
}
class Remove extends Command {
  constructor(kind) { const d = ENTITIES[kind]; super('remove' + Cap(kind), { kind, icon: 'trash', title: () => `Remove ${d.label.toLowerCase()}`, done: `${d.label} removed` }) }
  plan(model, fields) { return { creates: [], problems: model.remove(this.kind, fields.id).problems || [] } }
  run(model, fields) { return model.remove(this.kind, fields.id) }
}
// { id, dir: -1 | 1 }: a routing rule moves 1 place. Order is the rule's rank, so the 2 rules swap.
class MoveRule extends Command {
  run(model, { id, dir }) { const list = model.list('rule'), i = list.findIndex(r => r.id === id), j = i + dir; if (i < 0 || j < 0 || j >= list.length) return { problems: ['It cannot move further.'] }
    const a = list[i], b = list[j]
    return { model: model.patch({ rules: { ...model.data.rules, [a.id]: { ...a, order: b.order }, [b.id]: { ...b, order: a.order } } }), text: `Routing rule ${a.name} moved to place ${b.order}` } }
}
// { memberId }: who gets a lead no rule claims. Empty clears it.
class SetFallback extends Command {
  plan(model, { memberId }) { return { creates: [], problems: memberId && !model.col('member').find(memberId) ? [`Nobody called ${memberId} is on the team.`] : [] } }
  run(model, { memberId }) { const m = memberId ? model.col('member').find(memberId) : null; if (memberId && !m) return this.plan(model, { memberId })
    return { model: model.patch({ settings: { ...model.data.settings, fallbackId: m?.id || null } }), text: m ? `Unrouted leads now go to ${m.name}` : 'Fallback for unrouted leads cleared' } }
}
// { ids }: route these leads now, in the order given. Leads no rule claims stay unassigned and are counted in the line.
class RouteLeads extends Command {
  pick(fields, ctx) { return (fields.ids || []).map(id => (ctx.subjects || []).find(s => s.id === id)).filter(Boolean) }
  plan(model, fields, ctx = {}) { return { creates: [], problems: this.pick(fields, ctx).some(s => model.router.decide(s).memberId) ? [] : ['No rule or fallback claims these leads.'] } }
  run(model, fields, at, ctx = {}) { const out = model.router.assign(this.pick(fields, ctx), at), got = out.decisions.filter(d => d.memberId), left = out.decisions.length - got.length; if (!got.length) return this.plan(model, fields, ctx)
    const by = {}; for (const d of got) by[d.memberId] = (by[d.memberId] || 0) + 1
    return { model: out.model, text: `${got.length} ${got.length === 1 ? 'lead' : 'leads'} routed: ${Object.entries(by).map(([id, k]) => `${out.model.label(id)} ${k}`).join(', ')}${left ? `. ${left} left unassigned` : ''}` } }
}
// { id }: take a lead's assignment back. The lead waits to be routed again.
class UnrouteLead extends Command {
  run(model, { id }) { const x = model.router.of(id); if (!x) return { problems: ['That lead is not routed.'] }
    const assignments = { ...model.data.assignments }; delete assignments[id]
    return { model: model.patch({ assignments }), text: `${x.name} unassigned from ${model.label(x.memberId) || 'a removed member'}` } }
}

export const COMMANDS = Object.fromEntries([
  ...KINDS.flatMap(k => [new Save(k), new Remove(k)]),
  new MoveRule('moveRule'), new SetFallback('setFallback', { fields: [{ key: 'memberId', label: 'Unrouted leads go to', type: 'ref', ref: ['member'], none: 'Nobody. They stay unassigned.' }], icon: 'flow', title: () => 'Fallback', done: 'Fallback set' }), new RouteLeads('routeLeads', { done: 'Leads routed' }), new UnrouteLead('unrouteLead', { done: 'Lead unassigned' }),
].map(c => [c.name, c]))

// What admin.js calls. model: a RevOps. Returns { team (the next model's data), text } or null when the command cannot run.
export function runCommand(model, cmd, at, ctx) {
  const c = COMMANDS[cmd?.name]; if (!c) return null
  const out = c.run(model, cmd.fields || {}, at, ctx)
  return out?.model ? { team: out.model.data, text: out.text } : null
}
