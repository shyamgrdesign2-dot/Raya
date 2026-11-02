/* Contact segments (Proposed, 19 Oct 2026). A segment is a saved description of who, in your words: "CROs at fintech companies",
   "decision makers not contacted yet". Raya reads it with a few word rules (no model in the prototype) and shows what it understood
   as plain chips, so you can see why each contact is in. A segment re-reads its description every time, so it stays current.
   Shape: { id, name, query, seeded? }. state.segments holds the ones you made. Journeys can start from a segment. */
import { accountById, personView } from './model'
import { CONTACTS } from './data'
import { visibleAccounts } from './connect'
import { leadPeople, personStatus } from './outbound'

// Seed segments every workspace starts with. Written as descriptions, read by the same rules as yours.
const SEED_SEGMENTS = [
  { id: 'seg_decision', name: 'Decision makers', query: 'decision makers', seeded: true },
  { id: 'seg_new', name: 'Not contacted yet', query: 'not contacted yet', seeded: true },
  { id: 'seg_active', name: 'In a journey', query: 'in a journey', seeded: true },
  { id: 'seg_verified', name: 'Verified email, good fit', query: 'verified email good fit', seeded: true },
]
// "Create a segment: CROs not contacted yet", "make a segment of decision makers", "new contact segment for fintech CFOs".
export const isSegmentAsk = t => /^\s*(create|make|new|build|save|add|set up)\s+(a\s+)?(new\s+)?(contact\s+)?segment\b/i.test(t || '')
export const segmentQueryOf = t => String(t || '').replace(/^\s*(create|make|new|build|save|add|set up)\s+(a\s+)?(new\s+)?(contact\s+)?segment\b\s*(of|for|with|called|:|-)?\s*/i, '').trim()
export const segmentsOf = state => [...SEED_SEGMENTS, ...(Array.isArray(state?.segments) ? state.segments : [])]

const LEADER = /\b(chief|ceo|cfo|cro|cto|coo|cmo|vp|vice president|head|director|founder|president|owner)\b/i
const STOP = new Set(['at', 'in', 'the', 'a', 'an', 'of', 'and', 'or', 'with', 'who', 'are', 'is', 'for', 'to', 'people', 'contacts', 'companies', 'company', 'accounts', 'all', 'my', 'our'])

/* What Raya reads in a description: [{ label, test(p, status) }]. Phrases first, then any leftover word must appear in the contact's
   title, company, industry or location. p is a personView row with status (outbound.js personStatus) added. */
export function readSegment(query) {
  let t = ` ${String(query || '').toLowerCase()} `
  const rules = []
  const take = (re, label, test) => { if (re.test(t)) { rules.push({ label, test }); t = t.replace(re, ' ') } }
  // Negatives first, so "not a fit" is not read as "fit" and "not verified" not as "verified".
  take(/\b(not senior|individual contributors?|non-managers?)\b/g, 'Not a senior title', p => !LEADER.test(p.title))
  take(/\b(not a fit|poor fit|bad fit)\b/g, 'Not a fit', p => p.fit !== 'Good Fit')
  take(/\b(not verified|unverified)( email)?\b/g, 'Email not verified', p => !p.verified)
  take(/\b(decision makers?|leaders?|executives?|senior)\b/g, 'Senior title (VP, Head, Director, C-level, Founder)', p => LEADER.test(p.title))
  take(/\b(not contacted( yet)?|not in a journey|never contacted|new)\b/g, 'Not contacted yet', p => p.status === 'Not enrolled')
  take(/\b(in a journey|being contacted|contacted|active)\b/g, 'In a journey now', p => p.status !== 'Not enrolled')
  take(/\b(verified( email)?)\b/g, 'Verified email', p => p.verified)
  take(/\b(good fit|fit)\b/g, 'Good fit', p => p.fit === 'Good Fit')
  take(/\b(supporters?|champions?)\b/g, 'Supporter', p => p.stance === 'Supporter')
  // Leftover words: each must appear somewhere. Words joined by "or" make 1 rule where any of them will do ("health or software").
  const toks = t.split(/[^a-z0-9+&-]+/).filter(w => w === 'or' || (w.length > 1 && !STOP.has(w)))
  const groups = []
  toks.forEach((w, i) => { if (w === 'or') return; if (toks[i - 1] === 'or' && groups.length) groups[groups.length - 1].push(w); else groups.push([w]) })
  const hit = (p, w) => { const k = w.replace(/s$/, ''), syn = SYN[k]; return hay(p).includes(k) || (!!syn && hay(p).includes(syn)) }
  const say = w => { const k = w.replace(/s$/, ''); return SYN[k] ? k.toUpperCase() : w }
  for (const g of groups) rules.push({ label: g.length > 1 ? `Mentions ${g.map(w => `"${say(w)}"`).join(' or ')}` : SYN[g[0].replace(/s$/, '')] ? `Title or company has "${say(g[0])}"` : `Mentions "${g[0]}"`, test: p => g.some(w => hit(p, w)) })
  return rules
}
// Titles are often spelled out: "CROs" should find a Chief Revenue Officer.
const SYN = { cro: 'chief revenue', cfo: 'chief financial', cto: 'chief technology', ceo: 'chief executive', coo: 'chief operating', cmo: 'chief marketing', vp: 'vice president' }
const hay = p => [p.title, p.company, accountById(p.accountId)?.Industry, p.place].filter(Boolean).join(' ').toLowerCase()

// The contacts a description matches: every rule must hold. An empty description matches nobody.
export function matchSegment(query, rows) {
  const rules = readSegment(query)
  return rules.length ? rows.filter(p => rules.every(r => r.test(p))) : []
}

// Everyone on the Contacts page: contacts at the accounts you can see (connect.js visibleAccounts), then leads from outbound runs
// (outbound.js leadPeople) not already shown, then imported people. Each row says where it came from (source: CRM, Outbound, Imported). Each row carries its journey status, which segments read.
export function contactRows(state) {
  const vis = new Set(visibleAccounts(state).map(a => a.Id))
  const contacts = CONTACTS.filter(p => vis.has(p.AccountId)).map(personView)
  const knownIds = new Set(contacts.map(p => p.whoId)), knownEmails = new Set(contacts.map(p => p.email))
  const crm = contacts.map(p => ({ ...p, source: 'CRM' }))
  const leads = leadPeople(state).filter(l => !knownIds.has(l.whoId) && !knownEmails.has(l.email)).map(p => ({ ...p, source: 'Outbound' }))
  // Imported people (contactImport.js): deduped by email at import time, so they never repeat a CRM contact.
  const imported = Array.isArray(state?.importedContacts) ? state.importedContacts : []
  return [...crm, ...leads, ...imported].map(p => ({ ...p, status: personStatus(state, p) }))
}
