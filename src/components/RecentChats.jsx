/* Recents in the sidebar (22 Oct 2026, after Claude's Recents; lifecycle in chatLife.js).
   Header (9 Nov 2026, Mothi: "name it threads, plus instead of external link"): the word 'Threads' opens All threads (#/chats, archived
   too), the chevron beside it folds the list (remembered in this browser), and + starts a new thread on Home.
   9 Nov 2026: team conversations (handoff.js) sit in this same list, led by their faces. The separate Team threads section is gone.
   Row: the title fades out instead of '…'. On the right, 1 mark: a spinner while Raya works, a yellow dot when it waits on you, a blue
   dot for a reply you have not opened, else the icon of what the chat made. Hover or focus swaps the mark for ⋮. Resting on a row for
   half a second shows a card: full title, when, and what it made (+N). ⋮ holds the lifecycle: Pin, Rename, Mark as unread, Archive,
   Delete (Undo for 5 seconds). The letter beside each works while the menu is open. Pinned chats sit on top under 'Pinned'. */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../store'
import Icon from '../icons'
import { Menu, cssVars } from './ui'
import { skillOf, skillsNow } from '../data/skills'
import { STATUS_WORDS, chatStatus, conversationsOf, outputsOf, whenOf } from '../chatLife'
import { FaceStack } from './Face'
import { outcomeOf, threadLine, threadMates, threadsOf } from '../handoff'
import { loopWords, whenWords } from '../loop'
import '../styles/recents.css'

const FOLD_KEY = 'raya_recents_folded'
const readFold = () => { try { return localStorage.getItem(FOLD_KEY) === '1' } catch { return false } }
const skillName = id => skillOf(skillsNow(), id)?.name || 'Skill result'

export function RecentChats() {
  const { state, go } = useStore()
  const [folded, setFolded] = useState(readFold)
  const toggle = () => setFolded(f => { try { localStorage.setItem(FOLD_KEY, f ? '0' : '1') } catch {} return !f })
  const list = conversationsOf(state.chats, threadsOf(state))
  if (!list.length) return null
  const pinned = list.filter(e => e.pinned), rest = list.filter(e => !e.pinned)
  const row = e => e.kind === 'team' ? <TeamRow key={e.id} t={e.t} /> : <RecentRow key={e.id} c={e.c} />
  return (
    <section className="recent-chats" aria-label="Threads">
      <div className="recent-chats-heading">
        <span className="recent-chats-head">
          <button className="recent-chats-fold" title="All threads" onClick={() => go('/chats')}>Threads</button>
          <button className="recent-chats-chev" aria-label={folded ? 'Show threads' : 'Hide threads'} aria-expanded={!folded} onClick={toggle}><Icon name={folded ? 'right' : 'chev'} /></button>
        </span>
        <button className="icon-button sm" aria-label="New thread" title="New thread" onClick={() => go('/home')}><Icon name="plus" /></button>
      </div>
      {!folded && <>
        {pinned.length > 0 && <><div className="recent-chats-subtitle">Pinned</div>{pinned.map(row)}{rest.length > 0 && <div className="recent-chats-subtitle">Recent</div>}</>}
        {rest.slice(0, 20).map(row)}
      </>}
    </section>
  )
}

export function chatActions(c, { dispatch, go, notify, route, onRename }) {
  const here = route.path === '/chat/' + c.id
  const patch = p => dispatch({ type: 'chatPatch', id: c.id, patch: p })
  const unread = chatStatus(c, false) === 'unread'
  return [
    { label: c.pinned ? 'Unpin' : 'Pin', icon: 'pin', meta: 'P', key: 'p', onClick: () => patch({ pinned: !c.pinned }) },
    ...(onRename ? [{ label: 'Rename', icon: 'edit', meta: 'R', key: 'r', onClick: onRename }] : []),
    { label: unread ? 'Mark as read' : 'Mark as unread', icon: 'unread', meta: 'U', key: 'u', onClick: () => patch({ lastReadAt: unread ? new Date().toISOString() : null }) },
    '-',
    c.archivedAt
      ? { label: 'Restore', icon: 'undo', meta: 'A', key: 'a', onClick: () => { patch({ archivedAt: null }); notify('Restored to Threads.') } }
      : { label: 'Archive', icon: 'vault', meta: 'A', key: 'a', onClick: () => { patch({ archivedAt: new Date().toISOString(), pinned: false }); if (here) go('/home'); notify('Archived. Find it in All threads.', { label: 'Undo', onClick: () => patch({ archivedAt: null }) }) } },
    { label: 'Delete', icon: 'trash', danger: true, meta: 'D', key: 'd', onClick: () => { dispatch({ type: 'chatDelete', id: c.id }); if (here) go('/home'); notify('Chat deleted.', { label: 'Undo', onClick: () => dispatch({ type: 'chatRestore', chat: c }) }) } },
  ]
}

/* A team conversation in the same list: its agents' faces lead the row, and the right mark follows the same rules as a chat:
   a spinner while they hand off, a yellow dot while it waits on you. */
export const teamStatus = (state, t) => t.status === 'working' ? 'working' : (t.status === 'asking' || outcomeOf(state, t)?.waiting) ? 'needs' : null
function TeamRow({ t }) {
  const { state, route, go } = useStore()
  const at = '/team-thread/' + t.id, here = route.path === at, status = teamStatus(state, t)
  return (
    <div className={'recent-chats-row recent-chats-team' + (here ? ' on' : '') + (status ? ' is-' + status : '')} title={`${t.title}, ${threadLine(state, t)}`}>
      <button className="recent-chats-open" onClick={() => go(at)} aria-current={here ? 'page' : undefined} aria-label={`${t.title}, team thread` + (status ? `, ${STATUS_WORDS[status]}` : '')}>
        <FaceStack mates={threadMates(state, t)} size={16} max={2} dot={false} /><span className="recent-chats-title">{t.title}</span>
      </button>
      <span className="recent-chats-mark" aria-hidden="true">{status === 'working' ? <span className="recent-chats-spin" /> : status ? <span className={'recent-chats-dot ' + status} /> : null}</span>
    </div>
  )
}

function RecentRow({ c }) {
  const store = useStore(), { route, go, dispatch } = store
  const here = route.path === '/chat/' + c.id
  const [renaming, setRenaming] = useState(false)
  const [hover, setHover] = useState(null)
  const timer = useRef(), row = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const status = chatStatus(c, here), outs = outputsOf(c, skillName)
  const enter = () => { clearTimeout(timer.current); timer.current = setTimeout(() => { const r = row.current?.getBoundingClientRect(); r && setHover({ top: r.top, left: r.right + 8 }) }, 500) }
  const leave = () => { clearTimeout(timer.current); setHover(null) }
  const save = v => { const t = v.trim(); if (t && t !== c.title) dispatch({ type: 'chatPatch', id: c.id, patch: { title: t } }); setRenaming(false) }
  const items = chatActions(c, { ...store, onRename: () => setRenaming(true) })
  if (renaming) return (
    <div className="recent-chats-row on" ref={row}>
      <input className="recent-chats-rename" autoFocus defaultValue={c.title} aria-label="Chat name" onBlur={e => save(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') save(e.target.value); if (e.key === 'Escape') setRenaming(false) }} />
    </div>
  )
  return (
    <div className={'recent-chats-row' + (here ? ' on' : '') + (status ? ' is-' + status : '')} ref={row} onMouseEnter={enter} onMouseLeave={leave}>
      <button className="recent-chats-open" onClick={() => go('/chat/' + c.id)} onFocus={enter} onBlur={leave} aria-current={here ? 'page' : undefined}
        aria-label={c.title + (status ? `, ${STATUS_WORDS[status]}` : '')}>
        <span className="recent-chats-title">{c.title}</span>
      </button>
      <span className="recent-chats-mark" aria-hidden="true">
        {status === 'working' ? <span className="recent-chats-spin" /> : status ? <span className={'recent-chats-dot ' + status} /> : c.loop?.status === 'on' ? <Icon name="loop" /> : outs[0] ? <Icon name={outs[0].icon} /> : null}
      </span>
      <span className="recent-chats-more" onClick={e => e.stopPropagation()}>
        <Menu align="left" width={232} items={items} trigger={({ open, toggle }) => (
          <button className="recent-chats-more-button" aria-label={`${c.title}: chat options`} aria-haspopup="menu" aria-expanded={open} onClick={() => { leave(); toggle() }}><Icon name="dots" /></button>)} />
      </span>
      {hover && createPortal(
        <div className="recent-chats-card" role="tooltip" ref={cssVars({ '--hover-card-top': hover.top + 'px', '--hover-card-left': hover.left + 'px' })}>
          <b>{c.title}</b>
          <span className="recent-chats-card-when">{status ? STATUS_WORDS[status] + ' · ' : ''}{whenOf(c)}</span>
          {c.loop && c.loop.status !== 'done' && <span className="recent-chats-card-loop"><Icon name="loop" />{loopWords(c.loop)}{c.loop.status === 'on' ? ` · next ${whenWords(c.loop.nextAt)}` : ' · paused'}</span>}
          {outs.length > 0 && <span className="recent-chats-card-outs"><span className="recent-chats-card-chip"><Icon name={outs[0].icon} />{outs[0].label}</span>{outs.length > 1 && <span className="recent-chats-card-more">+{outs.length - 1}</span>}</span>}
        </div>, document.body)}
    </div>
  )
}
