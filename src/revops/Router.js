/* Router (11 Nov 2026): who gets a lead. Reads the model; assign() returns the next model. Pure.
   Rules that are on run in order; the first that applies and has someone to give the lead to wins. A rule that applies but has
   nobody is skipped, and the chain says so. No rule: the fallback member. No fallback: unassigned. Nothing is scored.
   A decision has the shape of every other read in Raya (chain.js, reason.js), so the same card draws it:
     { subjectId, memberId, ruleId, territoryId, headline, tone, level, levelWhy, facts, steps, points: [], next: { label, why } }
   Strategy: how a rule shares leads among several people. Each one is a class with 1 method, pick(pool, mine, all):
     pool the members (by name), mine this rule's past assignments, all every assignment. Returns { member, why }. */
import { chain } from '../chain'
import { FIELDS, describeAll, firstFail, passes, test } from './conditions'
import { MATCHED, METHODS } from './schema'

class Strategy {
  constructor(id) { this.id = id; this.label = METHODS[id] }
  pick(pool) { return { member: pool[0], why: 'The first person in the pool' } }
}
// Turns come from the count of this rule's past assignments, so there is no counter to drift.
class RoundRobin extends Strategy {
  pick(pool, mine) { const i = mine.length % pool.length; return { member: pool[i], why: `Round robin: this rule has sent ${mine.length}, so it is turn ${i + 1} of ${pool.length}` } }
}
class Fewest extends Strategy {
  pick(pool, mine, all) { const n = m => all.filter(x => x.memberId === m.id).length, member = [...pool].sort((x, y) => n(x) - n(y))[0]
    return { member, why: `Fewest leads: ${member.name} holds ${n(member)}, the least in the pool` } }
}
const STRATEGIES = { roundRobin: new RoundRobin('roundRobin'), fewest: new Fewest('fewest') }

const SRC = { lead: 'Lead record', rule: 'Settings > Lead routing', territory: 'Settings > Territories' }

export class Router {
  constructor(model) { this.m = model }
  get log() { return Object.values(this.m.data.assignments || {}) }
  of(subjectId) { return this.m.data.assignments?.[subjectId] || null }

  // The people a rule can give a lead to: { pool, who } (who: what the pool is, in words), by name.
  pool(rule, territory) { const m = this.m, map = m.territories, byName = xs => [...xs].sort((x, y) => x.name.localeCompare(y.name))
    if (rule.toId === MATCHED) { if (!territory) return { pool: [], who: 'the lead falls in no territory' }; const c = map.cover(territory.id); return { pool: byName(c.members), who: `nobody covers ${territory.name}`, via: c.via } }
    const to = m.locate(rule.toId, ['member', 'team', 'territory']); if (!to) return { pool: [], who: 'the rule points at nobody' }
    if (to.kind === 'member') return { pool: [to.record], who: '' }
    if (to.kind === 'team') return { pool: byName(m.list('member').filter(x => x.teamId === to.record.id)), who: `nobody is on ${to.record.name}` }
    const c = map.cover(to.record.id); return { pool: byName(c.members), who: `nobody covers ${to.record.name}`, via: c.via } }

  decide(subject) {
    const m = this.m, c = chain(), others = this.log.filter(x => x.id !== subject.id)
    for (const k of Object.keys(FIELDS)) c.fact(k, test({ field: k, op: 'in', value: [] }, subject).text, SRC.lead)
    const territory = m.territories.match(subject)
    const fTerr = c.fact('territory', territory ? `Falls in ${territory.name}: ${describeAll(territory.rules)}.` : m.list('territory').length ? 'Falls in no territory.' : 'No territory is set up.', SRC.territory)
    const done = (member, rule, text, why) => ({ subjectId: subject.id, memberId: member?.id || null, ruleId: rule?.id || null, territoryId: territory?.id || null,
      headline: member ? `${member.name} gets ${subject.name}.` : `${subject.name} stays unassigned.`, tone: member ? 'match' : 'gaps', level: member ? 'high' : 'low',
      levelWhy: member ? 'Decided by a rule an admin wrote. Nothing is scored.' : 'No rule claims this lead and no fallback is set.',
      facts: c.facts, steps: c.steps, points: [], next: { label: text, why } })

    for (const rule of m.list('rule').filter(r => r.on)) {
      const fRule = c.fact('rule:' + rule.id, `Rule ${rule.order} "${rule.name}": ${describeAll(rule.when) || 'every lead'}, to ${m.label(rule.toId)}.`, SRC.rule), used = [fRule, ...rule.when.map(w => w.field)]
      if (rule.when.length && !passes(rule.when, subject)) { c.step(`"${rule.name}" does not apply. ${firstFail(rule.when, subject).text}`, 'Every condition of a rule must hold', used); continue }
      const { pool, who, via } = this.pool(rule, territory)
      if (!pool.length) { c.step(`"${rule.name}" applies, but ${who}. Skipped.`, 'A rule needs a person to give the lead to', [fRule, fTerr]); continue }
      const pick = pool.length === 1 ? { member: pool[0], why: 'Only 1 person can take it' } : (STRATEGIES[rule.method] || STRATEGIES.roundRobin).pick(pool, others.filter(x => x.ruleId === rule.id), others)
      c.step(`"${rule.name}" applies. ${pick.member.name} gets it${via && territory && via.id !== territory.id ? `, through ${via.name}` : ''}.`, pick.why, [...used, fTerr])
      return done(pick.member, rule, `Route to ${pick.member.name}`, `Rule ${rule.order}, "${rule.name}".`)
    }
    const fb = m.get('member', m.data.settings?.fallbackId)
    const fFb = c.fact('fallback', fb ? `Fallback: ${fb.name}.` : 'No fallback is set.', SRC.rule)
    c.step(fb ? `No rule claims it. ${fb.name} gets it as the fallback.` : 'No rule claims it, so it stays unassigned.', 'A lead no rule claims goes to the fallback, if there is one', [fFb])
    return fb ? done(fb, null, `Route to ${fb.name}`, 'The fallback for leads no rule claims.') : done(null, null, 'Add a rule or set a fallback', 'Until then this lead has no owner in Raya.')
  }

  // Route these subjects in order (so round robin moves on). { model, decisions }. An unassigned lead is left out of the log.
  assign(subjects, at) { let model = this.m; const decisions = []
    for (const s of subjects) { const d = model.router.decide(s); decisions.push(d)
      if (d.memberId) model = model.patch({ assignments: { ...model.data.assignments, [s.id]: { id: s.id, name: s.name, memberId: d.memberId, ruleId: d.ruleId, territoryId: d.territoryId, at, why: d.steps[d.steps.length - 1].text } } }) }
    return { model, decisions } }
}
