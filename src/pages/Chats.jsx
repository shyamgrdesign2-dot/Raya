/* All conversations (#/chats, 22 Oct 2026, chat lifecycle; 9 Nov 2026 team conversations join it, so there is 1 list): every chat
   and team conversation, searchable, in 3 tabs. Active: what Recents shows, pinned first.
   Archived: out of Recents, kept here; Restore puts a chat back. Each row: title, status or what it made, when it last moved, and the
   same ⋮ menu as Recents (RecentChats.jsx chatActions). */
import { useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import { MoreMenu, Tabs } from '../components/ui'
import { chatActions, teamStatus } from '../components/RecentChats'
import { FaceStack } from '../components/Face'
import { threadLine, threadMates, threadsOf } from '../handoff'
import { rel } from '../time'
import { skillOf, skillsNow } from '../data/skills'
import { STATUS_WORDS, chatStatus, conversationsOf, isArchived, outputsOf, whenOf, lastAt } from '../chatLife'
import { loopWords, whenWords } from '../loop'
import { ThreadsList } from '../features/threads'

const skillName = id => skillOf(skillsNow(), id)?.name || 'Skill result'

export function Chats({ modern = false, section }) {
  return modern ? <ThreadsList section={section} /> : <LegacyChats />
}

function LegacyChats() {
  const store = useStore(), { state, go } = store
  const [tab, setTab] = useState('active')
  const [q, setQ] = useState('')
  const [renaming, setRenaming] = useState(null)
  const save = (c, v) => { const t = v.trim(); if (t && t !== c.title) store.dispatch({ type: 'chatPatch', id: c.id, patch: { title: t } }); setRenaming(null) }
  const archived = state.chats.filter(isArchived).sort((a, b) => Date.parse(lastAt(b)) - Date.parse(lastAt(a)))
  const loops = state.chats.filter(c => c.loop && !isArchived(c))
  const active = conversationsOf(state.chats, threadsOf(state))
  const wrap = c => ({ kind: 'chat', id: c.id, title: c.title, c })
  const base = tab === 'active' ? active : (tab === 'loops' ? loops : archived).map(wrap)
  const list = base.filter(e => !q.trim() || e.title.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <div className="page-hero row gap8">
        <h1 className="grow">Threads</h1>
        {/* 1 button (9 Nov 2026, Mothi: "why 2 buttons?"). Home picks a team when the goal needs one; Loop in agents adds them later. */}
        <button className="btn primary" onClick={() => go('/home')}><Icon name="plus" />New thread</button>
      </div>
      <div className="crm-bar row gap8">
        <Tabs tabs={[{ id: 'active', label: 'Active', count: active.length }, { id: 'loops', label: 'Loops', count: loops.length }, { id: 'archived', label: 'Archived', count: archived.length }]} value={tab} onChange={setTab} />
        <span className="grow" />
        <label className="crm-search"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search threads" aria-label="Search threads" /></label>
      </div>
      <div className="chat-list-body">
        {list.length ? <ul className="chat-list-list">
          {list.map(e => { if (e.kind === 'team') { const t = e.t, st = teamStatus(state, t)
              return (
                <li key={t.id} className="chat-list-row chat-list-team">
                  <button className="chat-list-open" onClick={() => go(e.to)}>
                    <span className="chat-list-title"><FaceStack mates={threadMates(state, t)} size={20} max={3} dot={false} />{t.title}</span>
                    <span className="chat-list-meta">{st ? <span className={'chat-list-status ' + st}>{STATUS_WORDS[st]}</span> : <span>{threadLine(state, t)}</span>}<span>{rel(e.at)}</span></span>
                  </button>
                </li>
              ) }
            const c = e.c, st = chatStatus(c, false), outs = outputsOf(c, skillName)
            return (
              <li key={c.id} className="chat-list-row">
                {renaming === c.id ? <input className="input grow" autoFocus defaultValue={c.title} aria-label="Chat name" onBlur={e => save(c, e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') save(c, e.target.value); if (e.key === 'Escape') setRenaming(null) }} /> : <>
                <button className="chat-list-open" onClick={() => go('/chat/' + c.id)}>
                  <span className="chat-list-title">{c.pinned && <Icon name="pin" fill className="chat-list-pin" title="Pinned" />}{c.title}</span>
                  <span className="chat-list-meta">{c.loop && <span className={'chat-list-loop ' + c.loop.status}><Icon name="loop" />{loopWords(c.loop)}{c.loop.status === 'on' ? ` · next ${whenWords(c.loop.nextAt)}` : c.loop.status === 'paused' ? ' · paused' : ' · finished'}</span>}{st ? <span className={'chat-list-status ' + st}>{STATUS_WORDS[st]}</span> : outs[0] ? <span className="row gap6"><Icon name={outs[0].icon} />{outs[0].label}{outs.length > 1 ? ` +${outs.length - 1}` : ''}</span> : null}<span>{whenOf(c)}</span></span>
                </button>
                <MoreMenu label={`${c.title}: chat options`} items={chatActions(c, { ...store, onRename: () => setRenaming(c.id) })} /></>}
              </li>
            ) })}
        </ul> : <div className="empty"><Icon name="chat" /><h3>{q ? 'No thread matches' : tab === 'archived' ? 'Nothing archived' : 'No threads yet'}</h3><p>{tab === 'archived' ? 'Archive a chat from its ⋮ menu to keep it out of Threads.' : 'Ask Raya something on Home to start one.'}</p></div>}
      </div>
    </>
  )
}
