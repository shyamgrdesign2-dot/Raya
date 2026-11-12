/* The schema (11 Nov 2026): every record of the team model and every field, named once. Validation (Collection.js), names to ids
   (RevOps.js), the form and the list (components/RevOps.jsx) and the chat card (components/TeamChat.jsx) are all drawn from this.
   A field: { key, label, type, required?, need?, unique?, ref?: [kinds], create?, extra?: [[id, label]], options?, labels?, default?,
              virtual?, cascade?, none? }
     type     text | email | select | ref | refs | money | period | conditions | bool | hidden
     ref      the kinds this field points at. A value may be an id or a name; RevOps.resolve turns names into ids.
     create   a name that matches nothing is created on save (and the card says so first).
     cascade  when the record pointed at is removed, this record goes with it. Without it, the removal is blocked.
     virtual  shown and accepted, not stored on the record. The entity's after() hook saves it elsewhere.
     none     what the card says when the field is empty. Raya never fills it in.
   An entity: { key (the collection), prefix, label, article, icon, fields, uniqueBy?, idFrom?, ordered?, say?, after? }. */
import { fmtMoneyShort } from '../locale'
import { periodOf } from './periods'

export const TITLES = ['Account Executive', 'BDR', 'SDR', 'Sales Manager', 'Customer Success Manager', 'Sales Engineer', 'RevOps']
export const METHODS = { roundRobin: 'Round robin', fewest: 'Fewest leads' }
export const MATCHED = 'matched'
const f = (key, label, type, more) => ({ key, label, type, ...more })
const name = f('name', 'Name', 'text', { required: true, unique: true })

export const ENTITIES = {
  team: { key: 'teams', prefix: 'tm', label: 'Team', article: 'A team', icon: 'people', fields: [
    name,
    f('parentId', 'Part of', 'ref', { ref: ['team'], none: 'No parent team' }),
    f('leadId', 'Team lead', 'ref', { ref: ['member'], none: 'No lead' }),
  ] },
  member: { key: 'members', prefix: 'mem', label: 'Member', article: 'A member', icon: 'personAdd', idFrom: 'userId', fields: [
    name,
    f('email', 'Email', 'email', { none: 'Not given. Nothing is sent to them until you add one.' }),
    f('title', 'Role', 'select', { options: TITLES, none: 'Not given' }),
    f('teamId', 'Team', 'ref', { ref: ['team'], create: true, none: 'No team' }),
    f('territoryIds', 'Territories', 'refs', { ref: ['territory'], create: true, none: 'None' }),
    f('quota', 'Annual quota', 'money', { virtual: true, none: 'Not set. Raya does not guess a quota.' }),
    f('userId', 'Signed-in person', 'hidden'),
  ],
    say: (m, r, created, input) => created ? `${r.name} added${r.teamId ? ` to ${m.label(r.teamId)}` : ''}${input.quota ? `, quota ${fmtMoneyShort(input.quota)}` : ''}` : `${r.name} updated`,
    // The annual quota given with a member is a Quota record for this year, like any other.
    after: (m, r, input, at) => Number(input.quota) > 0 ? m.save('quota', { ownerId: r.id, period: periodOf(at), amount: input.quota }, at).model : m },
  territory: { key: 'territories', prefix: 'ter', label: 'Territory', article: 'A territory', icon: 'globe', fields: [
    name,
    f('parentId', 'Inside', 'ref', { ref: ['territory'], none: 'Top level' }),
    f('rules', 'Leads where', 'conditions', { none: 'No rule. It matches no lead yet.' }),
  ] },
  quota: { key: 'quotas', prefix: 'quo', label: 'Quota', article: 'A quota', icon: 'amount', uniqueBy: ['ownerId', 'period'], fields: [
    f('ownerId', 'Owner', 'ref', { ref: ['member', 'team'], required: true, cascade: true }),
    f('period', 'Period', 'period', { required: true }),
    f('amount', 'Amount', 'money', { required: true }),
  ],
    say: (m, r) => `${m.label(r.ownerId)}: quota set to ${fmtMoneyShort(r.amount)} for ${m.label(r.id).split(' · ')[1]}` },
  rule: { key: 'rules', prefix: 'rul', label: 'Routing rule', article: 'A routing rule', icon: 'flow', ordered: true, fields: [
    name,
    f('when', 'Leads where', 'conditions', { none: 'Every lead' }),
    f('toId', 'Send to', 'ref', { ref: ['member', 'team', 'territory'], extra: [[MATCHED, "The lead's territory"]], required: true, need: 'someone to send leads to' }),
    f('method', 'Share by', 'select', { options: Object.keys(METHODS), labels: METHODS, default: 'roundRobin' }),
    f('on', 'On', 'bool', { default: true }),
  ] },
}
export const KINDS = Object.keys(ENTITIES)
