/* QuotaBook (11 Nov 2026): quotas by owner and period. Reads the model; writes nothing. Pure.
   Raya's rule holds: a number that is not on record is null, never an estimate. A year is not split into quarters, and a team's
   number is the sum of its members only when every member has one. */
import { isYear, periodOf, quartersOf, yearOf } from './periods'

export class QuotaBook {
  constructor(model) { this.m = model; this.all = model.list('quota') }
  get(ownerId, period) { return this.all.find(q => q.ownerId === ownerId && q.period === period)?.amount ?? null }
  // What a person is measured against today: this quarter's quota if set, else this year's. { amount, period } or null.
  current(ownerId, at) { for (const period of [periodOf(at, 'quarter'), periodOf(at, 'year')]) { const amount = this.get(ownerId, period); if (amount) return { amount, period } } return null }
  // A member's quota for a period. A year with no quota of its own is the sum of its 4 quarters, only when all 4 are set.
  member(id, period) { const own = this.get(id, period); if (own || !isYear(period)) return own
    const parts = quartersOf(yearOf(period)).map(p => this.get(id, p)); return parts.every(Boolean) ? parts.reduce((k, v) => k + v, 0) : null }
  // A team's quota: { amount, own, set, of }. own: set on the team itself. Else the roll-up, null unless all of its members have one.
  team(id, period) { const own = this.get(id, period), members = this.m.list('member').filter(x => x.teamId === id), parts = members.map(x => this.member(x.id, period))
    const set = parts.filter(Boolean).length
    return { amount: own || (members.length && set === members.length ? parts.reduce((k, v) => k + v, 0) : null), own: !!own, set, of: members.length } }
  // For a set of owners today: who has a quota, and the total only when all of them do.
  coverage(ownerIds, at) { const rows = ownerIds.map(id => this.current(id, at)), covered = rows.filter(Boolean).length
    return { covered, of: ownerIds.length, amount: ownerIds.length && covered === ownerIds.length ? rows.reduce((k, r) => k + r.amount, 0) : 0 } }
}
