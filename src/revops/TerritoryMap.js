/* TerritoryMap (11 Nov 2026): which territory a lead falls in, and who covers it. Reads the model; writes nothing. Pure.
   Match: every rule of the territory must hold. A territory with no rule matches no lead. When 2 match, the most specific wins:
   the most conditions, then the deepest in the tree, then the name. Cover: the members on the territory, or on the nearest
   parent that has any. */
import { passes } from './conditions'

export class TerritoryMap {
  constructor(model) { this.m = model; this.all = model.list('territory') }
  depth(t) { let d = 0; for (let p = t; p?.parentId && d < 50; p = this.m.get('territory', p.parentId)) d++; return d }
  matches(subject) { return this.all.filter(t => passes(t.rules, subject)).sort((x, y) => y.rules.length - x.rules.length || this.depth(y) - this.depth(x) || x.name.localeCompare(y.name)) }
  match(subject) { return this.matches(subject)[0] || null }
  members(id) { return this.m.list('member').filter(x => (x.territoryIds || []).includes(id)) }
  // { members, via }: via is the territory whose members they are (the territory itself, or a parent).
  cover(id) { for (let t = this.m.get('territory', id), k = 0; t && k < 50; t = this.m.get('territory', t.parentId), k++) { const members = this.members(t.id); if (members.length) return { members, via: t } }
    return { members: [], via: null } }
  // How many of these subjects land in each territory: { [territoryId]: count }.
  tally(subjects) { const out = {}; for (const s of subjects || []) { const t = this.match(s); if (t) out[t.id] = (out[t.id] || 0) + 1 } return out }
}
