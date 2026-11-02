// @ mentions in the composer (Proposed, 16 Oct 2026): accounts, people (contacts and leads) and teammates, as { id, label, kind, sub }.
// Files (19 Oct 2026): every library file (data/files.js libraryOf), so a teammate's deck or doc is the input to the next ask.
// Pure: imports data.js, data/files.js and teammates.js only. Teammates read their display name (the alias you gave them, teammates.js nameOf).
import { ACCOUNTS, CONTACTS, LEADS } from './data'
import { TEAM, isHired, nameOf } from './teammates'
import { accountName } from './model'
import { libraryOf, typeOf } from './data/files'

export function mentionList(state) {
  const mates = TEAM.filter(t => isHired(state, t.id)).map(t => ({ id: t.id, label: nameOf(state, t), kind: 'teammate', sub: 'Agent · ' + t.role }))
  const accounts = ACCOUNTS.map(a => ({ id: a.Id, label: a.Name, kind: 'account', sub: 'Account' + (a.Industry ? ' · ' + a.Industry : '') }))
  const people = [...CONTACTS, ...LEADS].map(p => ({ id: p.Id, label: p.Name, kind: 'person', sub: [p.Title, p.Company || accountName(p.AccountId)].filter(Boolean).join(' · ') }))
  const files = libraryOf(state).map(f => ({ id: f.id, label: f.title, kind: 'file', sub: typeOf(f.type).label + ' · ' + f.by }))
  return [...mates, ...accounts, ...people, ...files]
}
