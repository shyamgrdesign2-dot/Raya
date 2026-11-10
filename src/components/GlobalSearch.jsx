import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../icons'
import { APPS, CONTACTS, NAV, TEMPLATES, connectorGroup, groupOf } from '../data'
import { useStore } from '../store'
import { Avatar, money } from './ui'
import { STATUS } from './ConnectSheet'
import Face, { LogoDot } from './Face'
import { jobName, ownerOfRole, teamOf, teamPath } from '../teammates'
import { briefCardShown } from '../brief'
import { briefUnread, needsOf, visibleAccounts } from '../connect'
import { filterVisible } from '../access'
import { leadPeople } from '../outbound'
import { reviewCounts } from '../jobs'
import { accountName, personView, userName } from '../model'
import { customObjectsList, getPath, isTrashed, localRecords, primaryOf, recordsOf } from '../crm'
import { eventsOf } from '../data/events'
import { recordPath } from './Suggestion'
import { listPathOf } from '../ia'

/* Global search (Proposed). Cmd K (Ctrl K off a Mac) from anywhere, or the search icon in the sidebar head, beside the
   collapsed sidebar's expand button and in the mobile top bar. App.jsx keeps it open and puts focus back on the trigger.
   Each group reads what its own page shows for this state, so a result never opens onto an empty page.
   Classes are cmdk-*: gs-* belongs to Home's Getting started checklist. */

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '')
export const searchHint = `Search (${isMac ? 'Cmd' : 'Ctrl'} K)`
export const searchKeys = isMac ? '⌘K' : 'Ctrl K'
export const isSearchKey = e => (isMac ? e.metaKey : e.ctrlKey) && !e.altKey && (e.key || '').toLowerCase() === 'k'

const MAX = 5
const enc = encodeURIComponent
const join = (...xs) => xs.filter(Boolean).join(' · ')
// aria-activedescendant needs an id without spaces ('Google Calendar').
const oid = o => 'command-palette-' + o.key.replace(/[^\w-]/g, '_')

// Where q sits in text: rank 0 at the start, 1 at a word start, 2 inside a word. null when absent.
function hit(text, q) {
  const t = (text || '').toLowerCase()
  let i = t.indexOf(q)
  if (i < 0) return null
  if (i === 0) return { rank: 0, at: 0 }
  const first = i
  for (; i > 0; i = t.indexOf(q, i + 1)) if (!/[a-z0-9]/.test(t[i - 1])) return { rank: 1, at: i }
  return { rank: 2, at: first }
}
// The name ranks above the secondary line, which ranks above hidden fields (email, domain, attendees). A hidden match shows as the secondary line.
function score(it, q) {
  const fields = [it.label, it.sub, ...(it.extra || [])]
  for (let f = 0; f < fields.length; f++) { const h = hit(fields[f], q); if (h) return { rank: (f ? 3 : 0) + h.rank, f, at: h.at, sub: f > 1 ? fields[f] : it.sub } }
  return null
}

// Everything searchable, in group order. all(q): where 'Show all' goes, a page whose search box takes ?q= and matches the same
// fields. No all (Meetings, Sequences, Connectors have no search box): the group expands in place, so 'Show all N' shows N.
function groupsFor(state) {
  const waiting = reviewCounts(state).total
  // Review is not in the nav: it shows here for a repeat user, or once something waits. The brief while Home shows its card.
  const pages = NAV.filter(n => n !== '-').map(n => ({ key: 'pg-' + n.id, label: n.label, sub: '', icon: n.icon, to: '/' + n.id, core: n.core }))
  if (state.stage !== 'new' || waiting > 0) pages.splice(1, 0, { key: 'pg-review', label: 'Review', sub: waiting ? `${waiting} waiting` : '', icon: 'inbox', to: '/review', core: true })
  if (briefCardShown(state)) pages.splice(1, 0, { key: 'pg-brief', label: 'Morning brief', sub: briefUnread(state) ? 'New brief' : '', icon: 'brief', to: '/brief', core: true })
  // The People page's rule (Records.jsx People): contacts at visible accounts, then outbound leads who are not contacts.
  // Both are People rows (model.js personView): a lead who is also a contact is 1 record, so it shows once, as the contact.
  const vis = new Set(visibleAccounts(state).map(a => a.Id))
  const contacts = CONTACTS.filter(p => vis.has(p.AccountId)).map(personView), known = new Set(contacts.map(p => p.whoId))
  const people = [...contacts, ...leadPeople(state).filter(l => !known.has(l.whoId))]
  return [
    // start: the empty palette's pages. A new user sees the sidebar's core pages only, as the sidebar shows them before 'Show more'.
    { id: 'pages', title: 'Pages', items: pages, start: state.stage === 'new' ? pages.filter(p => p.core) : pages },
    // 1 row per hired teammate: face with the presence dot, role and jobs. A job's name finds its teammate.
    { id: 'agents', title: 'Your team', items: teamOf(state).map(({ t, jobs, status }) => ({ key: 'tm-' + t.id, label: t.name, sub: join(t.role, jobs.length === 1 ? jobName(jobs[0]) : `${jobs.length} jobs`), extra: jobs.map(jobName), lead: <Face teammate={t} size={24} state={status.state} words={status.words} />, to: teamPath(t.id) })) },
    { id: 'explore', title: 'Explore jobs', all: q => '/agents/explore?q=' + enc(q), items: TEMPLATES.map(t => { const who = ownerOfRole(t.id); return { key: 'tp-' + t.id, label: t.title, sub: join(who && who.name + ' does this', groupOf(t)?.label), extra: [t.desc, who?.name].filter(Boolean), icon: 'agents', lead: who ? <Face teammate={who} size={24} dot={false} /> : null, to: '/agents/explore?a=' + t.id } }) },
    { id: 'accounts', title: 'Companies', all: q => listPathOf('company', q), items: filterVisible(state, visibleAccounts(state)).map(a => ({ key: 'ac-' + a.Id, label: a.Name, sub: a.Industry, extra: [a.Website], lead: <span className="favicon">{a.Name[0]}</span>, to: '/accounts/' + a.Id })) },
    // A contact opens its account, a lead its run's chat (while it exists), as on the People page.
    { id: 'people', title: 'People', all: q => listPathOf('person', q), items: people.map(p => ({ key: 'pp-' + p.whoId, label: p.name, sub: join(p.title, p.company), extra: [p.email], lead: <Avatar name={p.name} />,
      to: p.fromRun ? (p.chatId ? '/chat/' + p.chatId : '/contacts?q=' + enc(p.name)) : '/accounts/' + p.accountId })) },
    { id: 'deals', title: 'Deals', all: q => '/opportunities?q=' + enc(q), items: filterVisible(state, state.opps || []).map(o => ({ key: 'dl-' + o.Id, label: o.Name, sub: join(o.StageName, money(o.Amount)), extra: [accountName(o.AccountId), userName(o.OwnerId)], icon: 'handshake', to: '/opportunities/' + o.Id })) },
    // Events and custom objects (9 Nov 2026): every object in the data model is searchable, with its own icon from the ontology.
    { id: 'events', title: 'Events', all: q => listPathOf('event', q), items: eventsOf(state).map(e => ({ key: 'ev-' + e.id, label: e.name, sub: join(e.city, e.date), icon: 'calendar', to: '/events/' + e.id })) },
    ...customObjectsList().map(o => { const key = primaryOf(o.id)?.key || 'name'
      return { id: 'obj-' + o.id, title: o.label, all: q => listPathOf(o.id, q), items: [...localRecords(o.id), ...recordsOf(state, o.id)].filter(r => !isTrashed(r.Id)).map(r => ({ key: o.id + '-' + r.Id, label: String(getPath(r, key) ?? r.Id), icon: o.icon || 'record', to: recordPath(o.id, r.Id) })) } }),
    // Journeys (19 Oct 2026): every journey, sequences included (each lives in a journey as its rhythm).
    { id: 'plays', title: 'Journeys', items: (state.journeys || []).map(j => ({ key: 'pl-' + j.id, label: j.name, sub: join(j.status === 'live' ? 'Live' : 'Paused', j.goal?.text), icon: 'journey', to: '/journeys/' + j.id })) },
    { id: 'chats', title: 'Chats', items: state.chats.map(c => ({ key: 'ch-' + c.id, label: c.title, icon: 'chat', to: '/chat/' + c.id })) },
    // The second line is the Connectors tab the row opens: the tab of the app's first need that has one (tab: false needs have none).
    { id: 'connectors', title: 'Connectors', items: APPS.map(a => {
      const st = STATUS[state.conn?.[a.name]?.status], tab = needsOf(a.name).map(connectorGroup).find(Boolean)
      return { key: 'cn-' + a.name, label: a.name, sub: tab?.label || a.cat, lead: <LogoDot name={a.name} size={24} state={st ? (st[0] === 'running' ? 'connected' : 'attention') : null} words={st ? `${a.name}: ${st[1]}` : undefined} />, to: '/connectors' + (tab ? '?cat=' + tab.id : '') }
    }) },
  ]
}

const ACTIONS = [
  { key: 'qa-chat', label: 'New chat', icon: 'compose', to: '/home' },
  { key: 'qa-agent', label: 'Explore jobs', icon: 'agents', to: '/agents/explore' },
  { key: 'qa-conn', label: 'Add a connector', icon: 'apps', to: '/connectors' },
]

// Empty query: Pages, up to 5 recent chats, quick actions. A query: matches per group, at most 5 and a 'Show all N' row.
function build(groups, term, raw, more) {
  if (!term) {
    const chats = groups.find(g => g.id === 'chats').items.slice(0, MAX)
    return [{ id: 'pages', title: 'Pages', rows: groups[0].start }, ...(chats.length ? [{ id: 'recent', title: 'Recent chats', rows: chats }] : []), { id: 'actions', title: 'Quick actions', rows: ACTIONS }]
  }
  const out = []
  for (const g of groups) {
    const found = g.items.map(it => ({ ...it, m: score(it, term) })).filter(x => x.m).sort((x, y) => x.m.rank - y.m.rank)
    if (!found.length) continue
    const cut = found.length > MAX && !more[g.id]
    out.push({ id: g.id, title: g.title, rows: cut ? [...found.slice(0, MAX), { key: 'all-' + g.id, label: `Show all ${found.length}`, icon: 'arrowR', more: true, to: g.all?.(raw), expand: g.all ? null : g.id }] : found })
  }
  return out
}

const Mark = ({ text, at, n }) => <>{text.slice(0, at)}<b>{text.slice(at, at + n)}</b>{text.slice(at + n)}</>

export function GlobalSearch({ onClose }) {
  const { state, go, send } = useStore()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [more, setMore] = useState({})
  const input = useRef(), list = useRef()
  const raw = q.trim(), term = raw.toLowerCase()
  const all = useMemo(() => groupsFor(state), [state])
  const view = useMemo(() => build(all, term, raw, more), [all, term, raw, more])
  // Whenever there is a query the last row asks Raya, the way Home starts a chat (store send).
  const groups = term ? [...view, { id: 'ask', rows: [{ key: 'ask', label: 'Ask Raya: ' + raw, icon: 'spark', ask: raw }] }] : view
  const flat = groups.flatMap(g => g.rows), idx = new Map(flat.map((o, i) => [o.key, i]))
  const cur = flat[Math.min(active, flat.length - 1)]

  // Esc closes here first, so a modal underneath stays open.
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose() } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [onClose])
  useEffect(() => {
    if (!cur) return
    if (cur === flat[0]) { if (list.current) list.current.scrollTop = 0 }
    else document.getElementById(oid(cur))?.scrollIntoView({ block: 'nearest' })
  }, [cur?.key])

  const pick = o => {
    if (!o) return
    if (o.expand) return setMore(m => ({ ...m, [o.expand]: true }))
    onClose()
    go(o.ask != null ? '/chat/' + send(o.ask) : o.to)
  }
  const onKey = e => {
    if (e.nativeEvent.isComposing) return
    const n = flat.length
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) setActive(i => (Math.min(i, n - 1) + (e.key === 'ArrowDown' ? 1 : n - 1)) % n) }
    else if (e.key === 'Enter') { e.preventDefault(); pick(cur) }
    else if (e.key === 'Tab') e.preventDefault()
  }

  return (
    <div className="overlay command-palette-overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      {/* A click inside keeps focus in the input, so the arrow keys keep working. */}
      <div className="command-palette" role="dialog" aria-modal="true" aria-label="Search" onMouseDown={e => e.target !== input.current && e.preventDefault()}>
        <div className="command-palette-input"><Icon name="search" />
          <input ref={input} autoFocus value={q} placeholder="Search companies, people, deals, agents" aria-label="Search" role="combobox" aria-expanded="true" aria-controls="command-palette-list" aria-autocomplete="list"
            aria-activedescendant={cur ? oid(cur) : undefined} onChange={e => { setQ(e.target.value); setActive(0); setMore({}) }} onKeyDown={onKey} />
          {/* Phones have no Esc: a Cancel button, shown at 640px and below. */}
          <button type="button" className="link-button command-palette-cancel" onClick={onClose}>Cancel</button>
        </div>
        {term && !view.length && <p className="command-palette-none" role="status">No matches for “{raw}”.</p>}
        <div className="command-palette-list" id="command-palette-list" role="listbox" aria-label="Results" ref={list}>
          {groups.map(g => (
            <div key={g.id} role="group" aria-labelledby={g.title ? 'command-palette-heading-' + g.id : undefined} aria-label={g.title ? undefined : 'Ask Raya'}>
              {g.title && <div className="command-palette-head" id={'command-palette-heading-' + g.id} role="presentation">{g.title}</div>}
              {g.rows.map(o => { const on = o === cur, sub = o.m ? o.m.sub : o.sub; return (
                <div key={o.key} id={oid(o)} role="option" aria-selected={on} className={'command-palette-row' + (on ? ' on' : '') + (o.more ? ' more' : '')} onMouseMove={() => !on && setActive(idx.get(o.key))} onClick={() => pick(o)}>
                  <span className="command-palette-lead">{o.lead || <Icon name={o.icon} />}</span>
                  <span className="grow min-width-0">
                    <span className="truncate">{o.m?.f === 0 ? <Mark text={o.label} at={o.m.at} n={term.length} /> : o.label}</span>
                    {sub && <small className="truncate">{o.m?.f > 0 ? <Mark text={sub} at={o.m.at} n={term.length} /> : sub}</small>}
                  </span>
                  {o.chip}
                  {on && <span className="command-palette-enter" aria-hidden="true"><Icon name="enter" /></span>}
                </div>
              ) })}
            </div>
          ))}
        </div>
        <div className="command-palette-foot">
          <span className="command-palette-keys" aria-hidden="true">
            <span><kbd><Icon name="up" /></kbd><kbd><Icon name="down" /></kbd>to move</span>
            <span><kbd>Enter</kbd>to open</span>
            <span><kbd>Esc</kbd>to close</span>
          </span>
          <span className="grow" />
        </div>
      </div>
    </div>
  )
}
