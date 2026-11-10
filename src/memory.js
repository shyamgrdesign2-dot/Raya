/* The Vault (Proposed, after the earlier live app): what Raya knows, as MemoryItems. Every item is derived from seed data and state that
   exist, and only from a source the user connected (an expired token keeps what it already brought in, connect.js holdsNeed).
   The user's choices sit in state.memory: { items: { [key]: { id, status, text, corrected, mine, masked, forgottenAt } },
   sources: { [source]: forgotAt }, kept: { [source]: { app, at } } }. kept: a source whose app was disconnected with 'Keep what it
   learned' on (Proposed, after the earlier live app's disconnect dialog). Its items stay until the user forgets them; reconnecting clears it.
   MemoryItem: { id (mem_), key, tab, source, text, at, status ('unconfirmed' | 'confirmed'), corrected, mine, masked, whoId?, whatId? }. */
import { CALL_NOTES, EMAIL_MESSAGES, MEETINGS } from './data'
import { accountById, accountName, attendeesOf, personByEmail, userName, whoName } from './model'
import { appFor, holdsNeed } from './connect'
import { dayMonth, fmtDate, fmtShortDay } from './time'
import { channelOf, prefsOf, reachLabel } from './account'
import { voiceLines, voiceProfile } from './voice'
import { currencyCode, fmtMoneyShort } from './locale'

export const VAULT_TABS = [['people', 'People'], ['accounts', 'Companies'], ['deals', 'Deals'], ['facts', 'Facts'], ['prefs', 'Preferences']]
// Sources: the need a source reads, and how its chip reads.
// thread: what teammates learned in a team thread (handoff.js learn steps, state.memory.learned). Listed once a thread taught something.
export const SOURCES = ['crm', 'email', 'calendar', 'calls', 'thread', 'you']
const NEED = { crm: 'crm', email: 'email', calendar: 'calendar', calls: 'calls' }
// A source is on while its app holds the need, or while what it taught is kept after a disconnect.
export const keptOf = (s, src) => s?.memory?.kept?.[src] || null
export const sourceOn = (s, src) => src === 'you' || (src === 'thread' ? Object.keys(s?.memory?.learned || {}).length > 0 : holdsNeed(s, NEED[src]) || !!keptOf(s, src))
export const sourceName = (s, src) => src === 'you' ? 'You' : src === 'thread' ? 'Team threads' : src === 'calendar' ? 'Calendar' : src === 'calls' ? 'Calls' : !holdsNeed(s, NEED[src]) && keptOf(s, src) ? keptOf(s, src).app : appFor(s, NEED[src])
// The memory sources an app feeds (its needs that the Vault reads), for the disconnect confirm.
export const sourcesOfApp = needs => SOURCES.filter(x => x !== 'you' && x !== 'thread' && needs.includes(NEED[x]))
// Where an item came from, as its chip reads. The user's own items read 'You told Raya'; a correction reads 'You corrected this'.
export const chipOf = (s, x) => x.corrected ? 'You corrected this' : x.mine || x.source === 'you' ? 'You told Raya' : fromLabel(s, x.source)
const fromLabel = (s, src) => src === 'you' ? 'You told Raya' : src === 'thread' ? 'Learned in a team thread' : src === 'email' ? 'From your mail' : src === 'calendar' ? 'From your calendar' : src === 'calls' ? 'From your calls' : 'From ' + appFor(s, 'crm')

// A stable seed-format id per key, so an item keeps its id across reloads before the user touches it.
const hash = str => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
export const memId = key => 'mem_0000000000RAYASEED' + String(hash(key) % 1e8).padStart(8, '0')
// Workspace currency (locale.js, 9 Nov 2026): $45K, ₹45K, €1.2M.
const money = fmtMoneyShort

// Every item the sources can give now, before the user's choices.
function derive(s) {
  const out = [], add = (key, tab, source, text, at, more = {}) => out.push({ key, tab, source, text, at: at || null, ...more })
  const syncAt = src => s.conn?.[appFor(s, NEED[src])]?.lastSyncAt || s.conn?.[appFor(s, NEED[src])]?.connectedAt || keptOf(s, src)?.at || null
  const opps = (s.opps || []).filter(o => !o.IsClosed)
  if (sourceOn(s, 'crm')) {
    for (const o of opps) {
      add('crm:deal:' + o.Id, 'deals', 'crm', `${o.Name}: ${o.StageName}, ${money(o.Amount)}, closes ${fmtDate(o.CloseDate)}.${o.NextStep ? ' Next step: ' + o.NextStep + '.' : ''}`, syncAt('crm'), { whatId: o.Id })
      for (const r of o.contactRoles || []) {
        const role = r.raya?.role || r.Role
        if (role) add(`crm:role:${o.Id}:${r.ContactId}`, 'people', 'crm', `${whoName(r.ContactId)} is the ${role} on ${o.Name}.`, syncAt('crm'), { whoId: r.ContactId, whatId: o.Id })
      }
    }
    for (const id of [...new Set(opps.map(o => o.AccountId))]) {
      const a = accountById(id)
      if (a) add('crm:acct:' + id, 'accounts', 'crm', `${a.Name}: ${[a.Industry, a.NumberOfEmployees != null && a.NumberOfEmployees.toLocaleString('en-US') + ' employees'].filter(Boolean).join(', ') || 'No size on record'}. Owner ${userName(a.OwnerId) || 'not set'}.`, syncAt('crm'), { whatId: id })
    }
  }
  if (sourceOn(s, 'email')) {
    // Incoming mail: the sender's last contact, and what they said.
    for (const m of EMAIL_MESSAGES) {
      const p = personByEmail(m.FromAddress)
      if (!p) continue
      add('email:last:' + p.Id, 'people', 'email', `${p.Name} last wrote on ${dayMonth(m.MessageDate)}.`, m.MessageDate, { whoId: p.Id })
      add('email:msg:' + m.Id, 'facts', 'email', `${accountName(p.AccountId)}: "${m.TextBody}" (${p.Name}, ${dayMonth(m.MessageDate)})`, m.MessageDate, { whoId: p.Id, whatId: p.AccountId })
    }
    // Email activity logged on open deals.
    for (const o of opps) for (const x of o.activity || []) {
      if (x.TaskSubtype !== 'Email') continue
      const at = x.CreatedDate || (x.ActivityDate ? x.ActivityDate + 'T12:00:00' : null)
      add('email:task:' + x.Id, 'facts', 'email', `${accountName(o.AccountId)}: ${x.Subject}`, at, { whatId: o.Id })
    }
  }
  if (sourceOn(s, 'calendar')) {
    for (const e of MEETINGS) for (const who of attendeesOf(e)) {
      const past = Date.parse(e.StartDateTime) < Date.now()
      add(`cal:${e.Id}:${who}`, 'people', 'calendar', `${past ? 'You met' : 'You meet'} ${whoName(who)} on ${fmtShortDay(e.StartDateTime)}: ${e.Subject}.`, e.StartDateTime, { whoId: who, whatId: e.WhatId })
    }
  }
  if (sourceOn(s, 'calls')) {
    for (const c of CALL_NOTES) {
      if (!accountById(c.WhatId)) continue
      if (c.raya?.objection) add('calls:obj:' + c.Id, 'accounts', 'calls', `${accountName(c.WhatId)} objection: "${c.raya.objection}"`, null, { whoId: c.WhoId, whatId: c.WhatId })
      if (c.raya?.quote) add('calls:quote:' + c.Id, 'facts', 'calls', `${whoName(c.WhoId)}, ${accountName(c.WhatId)}: "${c.raya.quote}"`, null, { whoId: c.WhoId, whatId: c.WhatId })
    }
  }
  // Learned in a team thread (Proposed): 'Noted for next time' facts. Not confirmed until you confirm them.
  for (const x of Object.values(s.memory?.learned || {})) if (x?.key && x.text) add(x.key, 'facts', 'thread', x.text, x.at, { teammateId: x.teammateId, threadId: x.threadId })
  // What the user told Raya: preferences and the pitch line. The user set these, so they start confirmed.
  const p = prefsOf(s), saved = p.savedAt, brief = s.user?.raya?.brief?.time || '8:00'
  const you = (key, text) => add('you:' + key, 'prefs', 'you', text, saved, { status: 'confirmed' })
  you('reach', `Prefers ${reachLabel(p.reach)} for alerts and nudges.`)
  you('brief', `Wants the morning brief at ${brief}.`)
  if (p.quiet.on) you('quiet', `No messages from ${p.quiet.from} to ${p.quiet.until}.`)
  you('tone', p.ownTone ? 'Drafts are written in your tone.' : 'Drafts are written in a plain, neutral tone.')
  // Your voice (Proposed, 18 Oct 2026, after Unify's "Written in your voice"): what Raya learned from edits in this browser (voice.js).
  const v = voiceProfile(s)
  if (p.ownTone && v.n) you('voice', `${v.ready ? `Your voice, from ${v.n} examples` : `Learning your voice, ${v.n} of ${v.need} examples`}: ${voiceLines(v).slice(0, 3).join(' ')}`)
  you('zone', `Works in ${p.timezone}. Amounts in ${currencyCode()}.`) // the workspace currency (locale.js)
  if (s.pitch) you('pitch', `Pitches with: ${s.pitch}`)
  for (const ch of ['slack', 'telegram']) if (channelOf(s, ch).linked) you('ch:' + ch, `Reach me on ${ch === 'slack' ? 'Slack' : 'Telegram'}${channelOf(s, ch).handle ? ' as ' + channelOf(s, ch).handle : ''}.`)
  return out
}

// The Vault's items: derived, then the user's choices applied. Forgotten items and forgotten sources drop out.
export function memoryItems(s) {
  const mem = s.memory || {}, own = mem.items || {}, gone = mem.sources || {}
  return derive(s).filter(x => !gone[x.source]).map(x => {
    const o = own[x.key] || {}
    return { ...x, id: o.id || memId(x.key), text: o.text || x.text, status: o.status || x.status || 'unconfirmed', corrected: !!o.corrected, mine: !!o.mine, masked: o.masked || null, forgottenAt: o.forgottenAt || null }
  }).filter(x => !x.forgottenAt)
}
// Items a source would give, counted even when forgotten, for the Sources card.
export const sourceCount = (s, src) => derive(s).filter(x => x.source === src).length
