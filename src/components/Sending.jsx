import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Menu, Toggle, Select, Meter } from './ui'
import { isToday } from '../time'
import { appFor } from '../connect'
import { USERS } from '../data'
import { NEW_DAYS, SAMPLE_DOMAINS, SAMPLE_GROUPS, WARM_DAYS } from '../data/mailboxes'
import { newId, userName } from '../model'
import { sendCheck } from '../deliverability'
import '../styles/mailboxes.css'

/* Settings > Sending (Proposed, 15 Oct 2026, after the Rox tour: outbound at volume). Prototype only: no domain is checked, no
   mailbox exists and nothing is sent. Domains warm up before they send; each mailbox has a daily limit the user sets. Health shows
   nothing until there are real sends, so no rate is ever invented. State: user.raya.sending { domains, rules }. */
const LIMITS = [20, 30, 50]
const RULES = [['replyFromInbox', 'Replies come from your own inbox', 'Prospects who answer reach you directly.'], ['spread', 'Spread sends across mailboxes', 'No mailbox goes over its daily limit.'], ['pauseOnBounce', 'Pause a domain if bounces rise', 'Stops it before it gets flagged.']]
const UNSUB_TAG = '{unsubscribe}'
export const sendingOf = s => ({ domains: [], inboxLimit: null, gapSec: 60, unsub: { on: false, text: `Not the right person? ${UNSUB_TAG}` }, rules: { replyFromInbox: true, spread: true, pauseOnBounce: true }, ...(s.user?.raya?.sending || {}) })
// The footer as it reads at the bottom of an email: the tag becomes a link label. '' when the footer is off.
export const unsubLine = s => { const u = sendingOf(s).unsub; return u?.on ? (u.text || '').replace(UNSUB_TAG, 'Unsubscribe') : '' }

/* Sent today vs the daily cap (Proposed, 18 Oct 2026, after Rox's '0 / 250 sent today', vkhdyzBliWk @ 10.2s). sent: drafts sent today
   in this browser. limit: your inbox's cap plus every domain's mailboxes x its cap, the numbers the user set here. null when none is set:
   Raya then shows the count with no cap, never a made-up one. left: what can still go today. */
const sentToday = s => (s.drafts || []).filter(d => d.status === 'sent' && isToday(d.sentAt || d.decidedAt)).length
export function sendCap(s) {
  const sg = sendingOf(s), sent = sentToday(s)
  const limit = (sg.inboxLimit || 0) + sg.domains.reduce((t, d) => t + (d.boxes ? d.boxes.length : d.mailboxes || 0) * (d.limit || 0), 0)
  return { sent, limit: limit || null, left: limit ? Math.max(0, limit - sent) : null }
}
export const capText = c => c.limit ? `${c.sent} / ${c.limit} sent today` : `${c.sent} sent today`

/* Mailboxes (Proposed, 18 Oct 2026, after Rox's multiple mailboxes, bBZ1bg7xifw @ 0:03 to 0:06 and 0:25.7): your inbox plus each
   domain's mailboxes, 1 row each with sent today vs its own cap, a Primary pill and 'Set as primary'. A sequence picks its mailbox
   (sequence.mailbox, Sequences > Settings); one with none, and every run batch, sends from the primary. Domain mailbox addresses are
   made from your inbox's name on that domain (ben@, ben2@), or from the domain's own boxes (sample domains): sample addresses,
   nothing is created. Sent today is counted per mailbox from the drafts sent today, each credited to its sequence's mailbox.
   State: user.raya.sending.primary, .assign ({ address: userId }), .groups.
   Warm-up and assigned user (Proposed, 18 Oct 2026, after the Unify reference: capability only): each mailbox takes its domain's
   warm-up (data/mailboxes.js warmupOf: New, Warming, Warmed) and has 1 assigned user from the seeded users. */
const inboxOf = s => s.conn?.[appFor(s, 'email')]?.accountEmail || s.user?.Email || 'you@yourcompany.com'
function warmupOf(d) {
  if (!d || d.status === 'ready') return 'Warmed'
  if (!d.addedAt) return 'Warming'
  const age = (Date.now() - Date.parse(d.addedAt)) / 864e5
  return age < NEW_DAYS ? 'New' : age < WARM_DAYS ? 'Warming' : 'Warmed'
}
export function mailboxList(s) {
  const sg = sendingOf(s), inbox = inboxOf(s), local = inbox.split('@')[0], me = s.user?.Id || null, assign = sg.assign || {}
  const list = [{ address: inbox, kind: 'inbox', cap: sg.inboxLimit || null, ready: true, warmup: 'Warmed', userId: me }]
  sg.domains.forEach(d => {
    const w = warmupOf(d), boxes = d.boxes || Array.from({ length: d.mailboxes || 0 }, (_, k) => ({ local: `${local}${k ? k + 1 : ''}`, userId: me }))
    boxes.forEach(x => { const address = `${x.local}@${d.name}`; list.push({ address, kind: 'domain', domain: d.name, sample: !!d.sample, cap: d.limit || null, ready: w === 'Warmed', warmup: w, userId: assign[address] || x.userId || me }) })
  })
  const primary = list.some(m => m.address === sg.primary) ? sg.primary : inbox
  return list.map(m => ({ ...m, primary: m.address === primary }))
}
export const primaryMailbox = s => mailboxList(s).find(m => m.primary).address
export const groupsOf = s => sendingOf(s).groups || []
const groupById = (s, id) => groupsOf(s).find(g => g.id === id) || null
// A group's mailboxes that still exist, in the group's order.
export const groupBoxes = (s, g) => { const list = mailboxList(s); return (g?.mailboxes || []).map(a => list.find(m => m.address === a)).filter(Boolean) }
export const seqGroup = (s, q) => q?.mailboxGroup ? groupById(s, q.mailboxGroup) : null
// The mailbox a sequence sends from: its own pick while that mailbox exists, else the primary. A group: its first warmed mailbox.
export const seqMailbox = (s, q) => {
  const list = mailboxList(s), g = seqGroup(s, q)
  if (g) { const w = groupBoxes(s, g).find(m => m.ready); if (w) return w.address }
  return list.some(m => m.address === q?.mailbox) ? q.mailbox : list.find(m => m.primary).address
}

// sendCheck moved to deliverability.js (the store enforces it). Re-exported here for existing imports.
export { sendCheck }

/* Rotation for a sequence that sends from a group. Its drafts (pending, and sent today) go in order to the group's warmed
   mailboxes, round robin, skipping any mailbox that reached its own daily cap. New and Warming mailboxes are skipped. A pending
   draft that fails sendCheck is held and takes no mailbox. Sends from mailboxes outside this rotation count toward each cap.
   Returns { group, warmed, skipped, assign: { draftId: address }, held: [{ draftId, whoId, reason }], full: draftIds with no room }. */
const ROT = new WeakMap()
const baseSent = (s, address) => (s.drafts || []).filter(d => d.status === 'sent' && isToday(d.sentAt || d.decidedAt) && !seqGroup(s, seqOf(s, d)) && seqMailbox(s, seqOf(s, d)) === address).length
const seqOf = (s, d) => (s.sequences || []).find(q => q.id === d?.sequenceId)
export function groupRotation(s, q) {
  let memo = ROT.get(s); if (!memo) ROT.set(s, memo = new Map())
  if (memo.has(q.id)) return memo.get(q.id)
  const group = seqGroup(s, q), boxes = groupBoxes(s, group), warmed = boxes.filter(m => m.ready), skipped = boxes.filter(m => !m.ready)
  const used = Object.fromEntries(warmed.map(m => [m.address, baseSent(s, m.address)]))
  const drafts = (s.drafts || []).filter(d => d.sequenceId === q.id && (d.status === 'pending' || (d.status === 'sent' && isToday(d.sentAt || d.decidedAt)))).sort((a, b) => Date.parse(a.createdAt || 0) - Date.parse(b.createdAt || 0))
  const assign = {}, held = [], full = []
  let at = 0
  drafts.forEach(d => {
    const why = d.status === 'pending' ? sendCheck(s, d) : null
    if (why) { held.push({ draftId: d.id, whoId: d.whoId, reason: why }); return }
    for (let k = 0; k < warmed.length; k++) {
      const m = warmed[(at + k) % warmed.length]
      if (m.cap == null || used[m.address] < m.cap) { assign[d.id] = m.address; used[m.address]++; at = (at + k + 1) % warmed.length; return }
    }
    full.push(d.id)
  })
  const out = { group, warmed, skipped, assign, held, full }
  memo.set(q.id, out)
  return out
}
// The From on a draft's approval card: its sequence's mailbox (or its turn in the group), else the primary. Run batches use the primary.
export const draftMailbox = (s, d) => { const q = seqOf(s, d); return (seqGroup(s, q) && groupRotation(s, q).assign[d?.id]) || seqMailbox(s, q) }
const mailboxSent = (s, address) => (s.drafts || []).filter(d => d.status === 'sent' && isToday(d.sentAt || d.decidedAt) && draftMailbox(s, d) === address).length
export const mailboxCapText = (s, m) => { const n = mailboxSent(s, m.address); return m.cap ? `${n} / ${m.cap} sent today` : `${n} sent today` }
const WCLS = { New: 'new', Warming: 'warming', Warmed: 'warmed' }
export const WarmPill = ({ w }) => <span className={'mailbox-warm ' + WCLS[w]}>{w}</span>

/* The mailbox table: 1 row per mailbox. The row menu holds Set as primary, the Rox kebab (Edit, Set as primary, Remove); Remove sits on the
   domain row below, since a domain's mailboxes go together. Warm-up and Assigned to (Proposed, 18 Oct 2026, Unify reference). */
const userOpts = () => USERS.filter(u => u.IsActive)
function Mailboxes() {
  const { state, dispatch, notify } = useStore()
  const list = mailboxList(state), sg = sendingOf(state)
  const setPrimary = a => { dispatch({ type: 'sendingSet', patch: { primary: a } }); notify(`${a} is your primary mailbox. Journeys with no mailbox picked send from it.`) }
  const assign = (a, id) => { dispatch({ type: 'sendingSet', patch: { assign: { ...(sg.assign || {}), [a]: id } } }); notify(`${a} is assigned to ${userName(id)}.`) }
  return (
    <section className="card set-card" id="mailboxes">
      <div className="sending-heading"><span className="grow min-width-0"><h4 className="sub">Mailboxes</h4><small className="muted">Journeys send from their picked mailbox or group, else the primary.</small></span></div>
      <div className="mailbox" role="table" aria-label="Mailboxes">
        <div className="mailbox-row mailbox-head" role="row"><span role="columnheader">Mailbox</span><span role="columnheader" title={`New under ${NEW_DAYS} days, Warming under ${WARM_DAYS} days, then Warmed`}>Warm-up</span><span role="columnheader">Assigned to</span><span role="columnheader">Sent today</span><span role="columnheader"><span className="sr-only">Actions</span></span></div>
        {list.map(m => { const sent = mailboxSent(state, m.address), pct = m.cap ? Math.min(100, Math.round(sent / m.cap * 100)) : 0
          return (
            <div key={m.address} className="mailbox-row" role="row">
              <span role="cell" className="min-width-0 mailbox-name"><Icon name="mail" /><span className="min-width-0"><b className="truncate">{m.address}</b><small className="muted truncate">{m.kind === 'inbox' ? 'Your inbox' : m.domain + (m.sample ? ' · Sample data' : '')}</small></span>
                {m.primary && <span className="mailbox-primary">Primary</span>}</span>
              <span role="cell" className="mbx-w"><WarmPill w={m.warmup} /></span>
              <span role="cell" className="mailbox-user min-width-0">{m.kind === 'inbox' ? <span className="small truncate">{userName(m.userId) || 'You'}</span>
                : <Select className="input select mailbox-user-pick" aria-label={`Assigned user for ${m.address}`} value={m.userId || ''} onChange={e => assign(m.address, e.target.value)}>{userOpts().map(u => <option key={u.Id} value={u.Id}>{u.Name}</option>)}</Select>}</span>
              <span role="cell" className="mailbox-sent"><span className="small">{sent}{m.cap ? ` / ${m.cap}` : ''}<span className="muted">{m.cap ? '' : ' · no limit'}</span></span><Meter value={pct} size="small" className="mailbox-bar" /></span>
              <span role="cell" className="mailbox-action">{!m.primary && <button className="btn sm" onClick={() => setPrimary(m.address)}>Make primary</button>}</span>
            </div>
          ) })}
      </div>
    </section>
  )
}

/* Mailbox groups (Proposed, 18 Oct 2026, after the Unify reference: 'Founders mailboxes', 'SDRs mailboxes', '+ Mailbox group'). A group
   holds mailboxes from several domains. A sequence that sends from a group rotates across its warmed mailboxes, each within its own
   cap; New and Warming mailboxes wait (groupRotation). Create, rename, add or remove mailboxes, delete. State: user.raya.sending.groups
   [{ id, name, mailboxes: [address] }]. With no domains yet, 'Load sample mailboxes' adds 3 sample domains and 2 sample groups. */
function MailboxGroups() {
  const { state, dispatch, notify } = useStore()
  const sg = sendingOf(state), groups = groupsOf(state), list = mailboxList(state)
  const [edit, setEdit] = useState(null) // { id, name } while renaming or naming a new group
  const save = (groups, msg) => { dispatch({ type: 'sendingSet', patch: { groups } }); if (msg) notify(msg) }
  const setG = (id, f) => save(groups.map(g => g.id === id ? f(g) : g))
  const create = () => { const id = newId('mbg'); save([...groups, { id, name: 'New mailbox group', mailboxes: [] }]); setEdit({ id, name: 'New mailbox group' }) }
  const rename = () => { const nm = edit.name.trim(); if (nm) setG(edit.id, g => ({ ...g, name: nm })); setEdit(null); if (nm) notify(`Group named ${nm}.`) }
  const sample = () => {
    const have = new Set(sg.domains.map(d => d.name)), ids = new Set(groups.map(g => g.id))
    dispatch({ type: 'sendingSet', patch: { domains: [...sg.domains, ...SAMPLE_DOMAINS().filter(d => !have.has(d.name))], groups: [...groups, ...SAMPLE_GROUPS().filter(g => !ids.has(g.id))] } })
    notify('Sample mailboxes added. Nothing is created.')
  }
  const hasSample = sg.domains.some(d => d.sample)
  return (
    <section className="card set-card" id="mailbox-groups">
      <div className="sending-heading"><span className="grow min-width-0"><h4 className="sub">Mailbox groups</h4><small className="muted">A journey rotates across a group's warmed mailboxes.</small></span>
        {groups.length > 0 && <button className="btn sm" onClick={create}><Icon name="plus" />New group</button>}</div>
      {!groups.length && <div className="sending-empty"><Icon name="people" /><span className="grow min-width-0"><b>No groups yet</b><small className="muted">Group mailboxes so 1 sequence sends more without overloading any.</small></span>
        <span className="row gap8 wrap">{!hasSample && <button className="btn sm" onClick={sample}>Try sample mailboxes</button>}<button className="btn sm primary" onClick={create}><Icon name="plus" />New group</button></span></div>}
      {groups.map(g => {
        const boxes = groupBoxes(state, g), warmed = boxes.filter(m => m.ready).length, out = list.filter(m => !g.mailboxes.includes(m.address))
        return (
          <div key={g.id} className="mailbox-group">
            <div className="row gap8 mailbox-group-head">
              {edit?.id === g.id ? <input className="input grow" autoFocus value={edit.name} aria-label="Group name" onChange={e => setEdit({ ...edit, name: e.target.value })} onKeyDown={e => { if (e.key === 'Enter') rename(); if (e.key === 'Escape') setEdit(null) }} onBlur={rename} />
                : <span className="grow min-width-0"><b className="truncate">{g.name}</b><small className="muted">{boxes.length === 1 ? '1 mailbox' : boxes.length + ' mailboxes'} · {warmed} warmed{g.sample ? ' · Sample data' : ''}</small></span>}
              <Menu align="right" width={240} items={out.length ? out.map(m => ({ label: m.address, icon: 'mail', sub: `${m.warmup} · ${userName(m.userId) || 'You'}`, onClick: () => { setG(g.id, x => ({ ...x, mailboxes: [...x.mailboxes, m.address] })); notify(`${m.address} added to ${g.name}.`) } })) : [{ label: 'Every mailbox is in this group', icon: 'info', onClick: () => {} }]}
                trigger={({ toggle, open }) => <button className="btn sm" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="plus" />Add mailbox</button>} />
              <Menu align="right" width={200} items={[{ label: 'Rename', icon: 'edit', onClick: () => setEdit({ id: g.id, name: g.name }) }, { label: 'Delete group', icon: 'trash', danger: true, onClick: () => save(groups.filter(x => x.id !== g.id), `${g.name} deleted. Its mailboxes stay.`) }]}
                trigger={({ toggle, open }) => <button className="icon-button" aria-label={`More for ${g.name}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="dots" /></button>} />
            </div>
            {boxes.length ? <ul className="mailbox-group-list">{boxes.map(m => (
              <li key={m.address} className="mailbox-group-row">
                <span className="min-width-0 grow"><b className="truncate small">{m.address}</b><small className="muted truncate">{userName(m.userId) || 'You'}</small></span>
                <WarmPill w={m.warmup} />
                <button className="icon-button" aria-label={`Remove ${m.address} from ${g.name}`} onClick={() => { setG(g.id, x => ({ ...x, mailboxes: x.mailboxes.filter(a => a !== m.address) })); notify(`${m.address} removed from ${g.name}.`) }}><Icon name="x" /></button>
              </li>))}</ul> : <p className="small muted">No mailboxes yet. Add some.</p>}
          </div>
        )
      })}
    </section>
  )
}

export function Sending() {
  const { state, dispatch, notify } = useStore()
  const sg = sendingOf(state)
  const [name, setName] = useState('')
  const save = (patch, msg) => { dispatch({ type: 'sendingSet', patch }); if (msg) notify(msg) }
  const valid = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(name.trim())
  const add = () => { if (!valid) return; save({ domains: [...sg.domains, { name: name.trim().toLowerCase(), mailboxes: 2, limit: 30, status: 'warming', addedAt: new Date().toISOString() }] }, `${name.trim()} added. Warm-up started.`); setName('') }
  const set = (i, patch) => save({ domains: sg.domains.map((d, k) => k === i ? { ...d, ...patch } : d) })
  const cap = sendCap(state), boxes = mailboxList(state), warmed = boxes.filter(m => m.warmup === 'Warmed').length
  const unsubOk = !sg.unsub?.on || (sg.unsub.text || '').includes(UNSUB_TAG)
  /* Settings > Sending, reordered (18 Oct 2026): an overview of today, then the order you set sending up in. Mailboxes and the domains
     they live on, groups, limits and pacing, then what every email carries and the rules. 1 demo note at the top, not 1 per card. */
  return (
    <>
      <section className="card set-card sending-summary" aria-label="Sending today">
        <div className="sending-stat"><small className="muted">Sent today</small><b>{cap.sent}<span className="muted">{cap.limit ? ` / ${cap.limit}` : ''}</span></b><small className="muted">{cap.limit ? `${cap.left} left` : 'No daily limit set'}</small></div>
        <div className="sending-stat"><small className="muted">Mailboxes</small><b>{boxes.length}</b><small className="muted">{warmed} warmed</small></div>
        <div className="sending-stat"><small className="muted">Domains</small><b>{sg.domains.length}</b><small className="muted">{sg.domains.length ? sg.domains.filter(d => warmupOf(d) !== 'Warmed').length + ' warming' : 'Add 1 below'}</small></div>
        <div className="sending-stat"><small className="muted">Unsubscribe footer</small><b className={sg.unsub?.on && unsubOk ? 'ok' : ''}>{sg.unsub?.on ? (unsubOk ? 'On' : 'Needs link') : 'Off'}</b><small className="muted">{sg.unsub?.on ? 'On every sequence email' : 'Turn on below'}</small></div>
        <p className="small muted sending-demo"><Icon name="info" />Demo: no domain is checked and nothing is sent.</p>
      </section>
      <Mailboxes />
      <section className="card set-card" id="domains">
        <div className="sending-heading"><span className="grow min-width-0"><h4 className="sub">Sending domains</h4><small className="muted">A separate domain protects your main one. New domains warm up for {WARM_DAYS} days.</small></span></div>
        {sg.domains.map((d, i) => (
          <div key={d.name} className="set-line">
            <Icon name="globe" /><span className="grow min-width-0"><b className="truncate">{d.name}</b><small className="muted">{d.boxes ? d.boxes.length : d.mailboxes} mailboxes · {warmupOf(d)}{d.sample ? ' · Sample data' : ''}</small></span>
            <Select className="input select set-pick" aria-label={`Daily limit per mailbox for ${d.name}`} value={d.limit} onChange={e => set(i, { limit: Number(e.target.value) })}>{LIMITS.map(n => <option key={n} value={n}>{n} a day each</option>)}</Select>
            <button className="icon-button" aria-label={`Remove ${d.name}`} title="Remove domain" onClick={() => save({ domains: sg.domains.filter((_, k) => k !== i) }, `${d.name} removed`)}><Icon name="trash" /></button>
          </div>
        ))}
        <div className="sending-add">
          <input className="input grow" inputMode="url" autoComplete="off" spellCheck={false} value={name} placeholder="outreach.yourcompany.com" aria-label="New sending domain" onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
          <button className="btn" disabled={!valid} onClick={add}><Icon name="plus" />Add domain</button>
        </div>
        {name.trim() && !valid && <small className="admin-warn">Enter a domain like outreach.yourcompany.com.</small>}
      </section>
      <MailboxGroups />
      <section className="card set-card" id="limits">
        <div className="sending-heading"><span className="grow min-width-0"><h4 className="sub">Limits and pacing</h4><small className="muted">Approve stops at the limit. The rest waits for tomorrow.</small></span></div>
        <div className="set-line">
          <span className="grow min-width-0"><b>Your inbox, per day</b><small className="muted">{capText(cap)}</small></span>
          <Select className="input select set-pick" aria-label="Daily limit for your inbox" value={sg.inboxLimit || ''} onChange={e => save({ inboxLimit: e.target.value ? Number(e.target.value) : null }, e.target.value ? `Your inbox sends up to ${e.target.value} a day` : 'No daily limit on your inbox')}>
            <option value="">No limit</option>{LIMITS.map(n => <option key={n} value={n}>{n} a day</option>)}</Select>
        </div>
        <label className="set-line"><span className="grow min-width-0"><b>Wait between emails</b><small className="muted">Per mailbox.</small></span>
          <span className="sending-number"><input type="number" min={0} className="input num-input" value={sg.gapSec} onChange={e => save({ gapSec: Math.max(0, Number(e.target.value) || 0) })} aria-label="Seconds between emails" /><span className="small muted">sec</span></span></label>
      </section>
      <section className="card set-card" id="compliance">
        <div className="sending-heading"><span className="grow min-width-0"><h4 className="sub">Every email</h4><small className="muted">Applied to each email Raya sends.</small></span></div>
        <div className="set-line"><span className="grow min-width-0"><b>Unsubscribe footer</b><small className="muted">At the end of each email.</small></span>
          <Toggle on={!!sg.unsub?.on} label="Unsubscribe footer" onChange={() => save({ unsub: { ...sg.unsub, on: !sg.unsub?.on } }, `Unsubscribe footer ${sg.unsub?.on ? 'off' : 'on'}`)} /></div>
        {sg.unsub?.on && <div className="sending-footer">
          <input className="input" value={sg.unsub.text} onChange={e => save({ unsub: { ...sg.unsub, text: e.target.value } })} aria-label="Footer text" />
          {unsubOk ? <small className="muted">Preview: {(sg.unsub.text || '').replace(UNSUB_TAG, 'Unsubscribe')}</small>
            : <small className="admin-warn row top gap6"><Icon name="warn" />Add {UNSUB_TAG} where the link goes, so people can opt out.</small>}
        </div>}
        <div className="set-line"><span className="grow min-width-0"><b>Check every email at send time</b><small className="muted">Unverified emails are held with the reason.</small></span><span className="chip confidence"><Icon name="verified" />Always on</span></div>
        {RULES.map(([k, l, sub]) => <div key={k} className="set-line"><span className="grow min-width-0"><b>{l}</b><small className="muted">{sub}</small></span><Toggle on={!!sg.rules[k]} label={l} onChange={() => save({ rules: { ...sg.rules, [k]: !sg.rules[k] } }, `${l}: ${sg.rules[k] ? 'off' : 'on'}`)} /></div>)}
      </section>
      <section className="card set-card" id="health">
        <div className="sending-heading"><span className="grow min-width-0"><h4 className="sub">Health</h4><small className="muted">Bounce, reply and spam rates.</small></span></div>
        <div className="sending-empty"><Icon name="metrics" /><span className="grow min-width-0"><b>{cap.sent ? `${cap.sent} sent today, no rates yet` : 'No sends yet'}</b><small className="muted">Rates show once real emails go out.</small></span></div>
      </section>
    </>
  )
}

