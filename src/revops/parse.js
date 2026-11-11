/* A sentence to a command (11 Nov 2026; the first 4 sentences are from 11 Nov's settings chat, after DreamTeam's Admin Assistant).
   parseCommand(text, model, ctx) returns 1 of:
     { name, fields, from }   a command for commands.js. from[field]: where the value came from, shown on the card.
     { help, example }        the sentence was not enough. An example to edit.
     { answer }               a read-only reply: a routing decision (Router.decide) for "Who gets Dana Whitfield?"
   Raya's rule holds: a value the sentence did not give is left empty and marked 'not given'. An email, a quota, a territory rule
   or a routing condition is never filled in. What stops a command is not decided here: the card asks the command's plan().
   Pure. model: RevOps. ctx.subjects: the leads as subjects, for "who gets". */
import { MATCHED, TITLES } from './schema'
import { describeAll, parse as parseConditions } from './conditions'
import { parsePeriod, periodLabel, periodOf } from './periods'

export const STARTERS = [
  { scope: 'team', label: 'Add member', ask: 'Add a new member', bare: /^(add|invite)( a)?( new)?( team)? member\.?$/, help: 'Tell me who, like:', example: 'Add Jane Doe, jane.doe@yourco.com, as a BDR to the Mid-Market team' },
  { scope: 'team', label: 'Create team', ask: 'Create a team', bare: /^create( a)?( new)? team\.?$/, help: 'Tell me its name, like:', example: 'Create a team called Mid-Market' },
  { scope: 'territories', label: 'Create territory', ask: 'Create a territory', bare: /^create( a)?( new)? territory\.?$/, help: 'Tell me its name and which leads fall in it, like:', example: 'Create a territory called West where state is California, Oregon or Washington' },
  { scope: 'territories', label: 'Assign territories', ask: 'Assign territories', bare: /^assign territories\.?$/, help: 'Tell me who and where, like:', example: 'Assign Alex to West and Central' },
  { scope: 'quotas', label: 'Set a quota', ask: 'Set a quota', bare: /^set( a)? quota\.?$/, help: 'Tell me whose, how much and for when, like:', example: "Set Alex's quota to $500k for Q4 2026" },
  { scope: 'routing', label: 'Add a routing rule', ask: 'Add a routing rule', bare: /^(add|create)( a)?( new)?( routing)? rule\.?$/, help: 'Tell me which leads and who gets them, like:', example: 'Route leads where employees over 200 to the Mid-Market team' },
  { scope: 'routing', label: 'Route by territory', ask: 'Route leads to their territory' },
  { scope: 'routing', label: 'Set a fallback', ask: 'Set a fallback', bare: /^set( a| the)? fallback\.?$/, help: 'Tell me who gets a lead no rule claims, like:', example: 'Send unrouted leads to Alex' },
]

const cap = t => String(t || '').trim().replace(/\s+/g, ' ').replace(/(^|[\s-])[a-z]/g, c => c.toUpperCase())
const amount = t => { const m = /\$\s?([\d.,]+)\s*(k|m|thousand|million)?/i.exec(t || ''); if (!m) return null; const v = parseFloat(m[1].replace(/,/g, '')); return Math.round(v * (/^m/i.test(m[2] || '') ? 1e6 : /^(k|t)/i.test(m[2] || '') ? 1e3 : 1)) || null }
const names = t => String(t || '').split(/,| and /i).map(x => cap(x.replace(/\b(the|territor(y|ies))\b/gi, ''))).filter(Boolean)
const teamName = t => cap(String(t || '').replace(/\b(the|sales|team|us)\b/gi, ' '))
const matchTitle = t => TITLES.find(x => x.toLowerCase() === String(t || '').trim().toLowerCase() || x.split(' ').map(w => w[0]).join('').toLowerCase() === String(t || '').trim().toLowerCase()) || cap(t)
const SAID = 'from your sentence', LIST = 'from the team list', NOT = 'not given'

export function parseCommand(text, model, ctx = {}) {
  const t = String(text || '').trim(), low = t.toLowerCase(), member = n => model.col('member').find(n)
  const bare = STARTERS.find(s => s.bare?.test(low)); if (bare) return { help: bare.help, example: bare.example }

  let m = /^add (?:a|another) member to (?:the )?(.+?) team\.?$/i.exec(t)
  if (m) return { help: 'Tell me who, like:', example: `Add Jane Doe, jane.doe@yourco.com, to the ${teamName(m[1])} team` }

  m = /^create (?:a )?(?:new )?team (?:called |named )?(.+?)\.?$/i.exec(t)
  if (m) return { name: 'saveTeam', fields: { name: teamName(m[1]) }, from: { name: SAID } }

  m = /^create (?:a )?(?:new )?territory (?:called |named )?(.+?)(?:\s*[,:]?\s+(?:for leads where|where|with|for|covering)\s+(.+?))?\.?$/i.exec(t)
  if (m) { const rules = parseConditions(m[2])
    if (m[2] && !rules.length) return { help: 'I could not read which leads fall in it. Name the field, like:', example: `Create a territory called ${cap(m[1])} where state is California or Oregon` }
    return { name: 'saveTerritory', fields: { name: cap(m[1]), rules }, from: { name: SAID, rules: rules.length ? SAID : NOT } } }

  m = /^set (.+?)(?:['’]s)? (?:annual |quarterly )?quota (?:to|at|of) (.+)$/i.exec(t)
  if (m) { const who = member(m[1]) || model.col('team').find(teamName(m[1])), q = amount(m[2]), said = parsePeriod(m[2].replace(/\$\s?[\d.,]+\s*\w*/, '')), period = said || periodOf(model.at)
    return { name: 'saveQuota', fields: { ownerId: who?.id || cap(m[1]), period, amount: q }, from: { ownerId: who ? LIST : SAID, period: said ? SAID : `${NOT}, so ${periodLabel(period)}`, amount: q ? SAID : NOT } } }

  m = /^(?:send|route) (?:unrouted|unmatched|unclaimed|other|all other|the rest of the) leads to (.+?)\.?$/i.exec(t) || /^set (?:the )?fallback (?:to|as) (.+?)\.?$/i.exec(t)
  if (m) { const who = member(m[1]); return { name: 'setFallback', fields: { memberId: who?.id || cap(m[1]) }, from: { memberId: who ? LIST : SAID } } }

  m = /^(?:route|send|give) (?:all |new |inbound )*leads?(?: (?:where|with|from|whose) (.+?))? to (.+?)(?:,? (?:by|using|with) (round robin|fewest(?: leads)?))?\.?$/i.exec(t)
  if (m) { const when = parseConditions(m[1]), dest = m[2].trim()
    if (m[1] && !when.length) return { help: 'I could not read which leads. Name the field, like:', example: 'Route leads where state is Texas to Alex' }
    const matched = /^(?:their|its|the lead'?s?|the matching|the right|the) territor(?:y|ies)(?: owners?)?$/i.test(dest), plain = dest.replace(/^the /i, '').replace(/ (team|territory)$/i, '')
    const to = matched ? null : member(plain) || model.col('team').find(teamName(dest)) || model.col('territory').find(plain)
    const toId = matched ? MATCHED : to?.id || cap(plain), method = /fewest/i.test(m[3] || '') ? 'fewest' : 'roundRobin'
    return { name: 'saveRule', fields: { name: `${describeAll(when) || 'Every lead'} to ${matched ? 'its territory' : to?.name || cap(plain)}`, when, toId, method, on: true },
      from: { name: 'written from the rule below', when: when.length ? SAID : `${NOT}, so every lead`, toId: matched ? SAID : to ? LIST : SAID, method: m[3] ? SAID : `${NOT}, so round robin`, on: 'a new rule starts on' } } }

  m = /^who (?:gets|would get|will get|owns) (.+?)\??$/i.exec(t)
  if (m) { const k = m[1].trim().toLowerCase(), s = (ctx.subjects || []).find(x => x.name.toLowerCase() === k) || (ctx.subjects || []).find(x => x.name.toLowerCase().includes(k) || String(x.company).toLowerCase() === k)
    return s ? { answer: model.router.decide(s) } : { help: `No lead called ${cap(m[1])}. Ask about a lead on the list, like:`, example: `Who gets ${ctx.subjects?.[0]?.name || 'Dana Whitfield'}?` } }

  m = /^assign (.+?) to (?:the )?(.+?)\.?$/i.exec(t)
  if (m) { const who = member(m[1]); if (!who) return { help: `Nobody called ${cap(m[1])} is on the team. Add them first, like:`, example: `Add ${cap(m[1])} to the Mid-Market team` }
    return / team$/i.test(m[2]) ? { name: 'saveMember', fields: { id: who.id, name: who.name, teamId: teamName(m[2]) }, from: { name: LIST, teamId: SAID } }
      : { name: 'saveMember', fields: { id: who.id, name: who.name, territoryIds: names(m[2]) }, from: { name: LIST, territoryIds: SAID } } }

  m = /^(?:add|invite) (.+)$/i.exec(t)
  if (m) {
    const rest = m[1], email = (/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(rest) || [])[0] || ''
    const title = (/ as (?:an? )?([a-z ]+?)(?= to | on | in | with |,|\.|$)/i.exec(rest) || [])[1]
    const tm = (/(?: to| on| in) (?:the )?([\w -]+?) team\b/i.exec(rest) || [])[1], terr = (/(?:covering|territor(?:y|ies):?) (.+?)(?= with |\.|$)/i.exec(rest) || [])[1], quota = amount(rest)
    const name = cap(rest.split(/,| \(| as | to the | to | on the | with |[\w.+-]+@/i)[0]), old = member(name)
    const given = { email, title: title ? matchTitle(title) : '', teamId: tm ? teamName(tm) : '', territoryIds: terr ? names(terr) : [], quota }
    const from = { name: old ? LIST : SAID, email: email ? SAID : NOT, title: title ? SAID : NOT, teamId: tm ? SAID : NOT, territoryIds: terr ? SAID : NOT, quota: quota ? SAID : NOT }
    // Someone already on the list: only what the sentence gave changes. A new person: every field is on the card, empty or not.
    const has = v => Array.isArray(v) ? v.length > 0 : !!v
    return { name: 'saveMember', fields: old ? { id: old.id, name: old.name, ...Object.fromEntries(Object.entries(given).filter(([, v]) => has(v))) } : { name, ...given, userId: null }, from }
  }
  return { help: 'I can add a member, create a team or a territory, set a quota, or write a routing rule. Try:', example: STARTERS[0].example }
}

// What to offer after a command ran: the fields it left empty, as sentences ready to send. A sentence that ends in a space or $ is a draft.
export function nextFor(cmd, model) {
  const f = cmd.fields, who = f.name
  if (cmd.name === 'saveTeam') return [`Add a member to the ${f.name} team`]
  if (cmd.name === 'saveTerritory') return ['Route leads to their territory']
  if (cmd.name === 'saveMember') return [f.teamId && `Add a member to the ${model.label(f.teamId) || f.teamId} team`, !f.quota && `Set ${who}'s quota to $`, !(f.territoryIds || []).length && `Assign ${who} to `].filter(Boolean)
  return []
}
