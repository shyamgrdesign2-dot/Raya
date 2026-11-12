import { useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { OBJECTS, OBJECT_OF, titleOf } from '../crm'
import { meetingOf } from '../data/meetings'
import { mentionList } from '../mentions'
import { Composer, useDictation } from './ui'
import { chatRunning } from '../jobs'
import { Thread } from './Shell'
import Face from './Face'
import { TEAMMATE } from '../teammates'
import '../styles/side-chat.css'

/* Ask Raya beside any page (25 Oct 2026, roadmap 16, after Clarify's chat panel; docs/clarify-ux-by-roadmap.md M1).
   The chat opens as a panel at the right of the page (8 Nov 2026; it sat between the sidebar and the page before) and stays open while
   you move between pages, so a result card on the right opens its list or record on the left. The record on screen rides along as a chip in the composer and is sent with the ask.
   state.sideChat: null (closed), 'new' (empty panel) or a chat id. #/chat/<id> is the same chat full page. */

// The record or meeting on screen, as { label, icon, path }. Null on pages that are not 1 record.
function contextOf(state, route) {
  const [p0, p1, p2] = route.parts
  const rec = (object, id) => { const label = titleOf(state, object, id); return label ? { label, icon: OBJECTS[object].icon, path: route.path } : null }
  if (p0 === 'crm' && OBJECT_OF[p1] && p2) return rec(OBJECT_OF[p1], p2)
  if (p0 === 'accounts' && p1) return rec('company', p1)
  if (p0 === 'meetings' && p1) { const m = meetingOf(p1); return m ? { label: m.title, icon: 'meet', path: route.path } : null }
  return null
}

// Asks that fit the page you are on. Clarify shows 3 under "How can I help?".
const asksFor = ctx => ctx ? [`Summarise ${ctx.label}`, `What should I do next on ${ctx.label}?`, `Draft a follow-up for ${ctx.label}`]
  : ['What needs my attention today?', 'Which deals are at risk?', 'Prep me for my next meeting']

export function SideChat() {
  const { state, route, send, command, go, dispatch } = useStore()
  const id = state.sideChat
  const chat = id && id !== 'new' ? state.chats.find(c => c.id === id) : null
  const ctx = contextOf(state, route)
  // Focus goes back to what you were on before the panel (30 Oct 2026): the last focused element outside it.
  const back = useRef(null)
  useEffect(() => { const f = e => { if (!e.target.closest?.('.side-chat')) back.current = e.target }; document.addEventListener('focusin', f); return () => document.removeEventListener('focusin', f) }, [])
  const close = () => { dispatch({ type: 'set', key: 'sideChat', value: null }); const el = back.current; requestAnimationFrame(() => (el?.isConnected ? el : document.querySelector('main'))?.focus?.()) }
  // Escape closes the panel, unless a menu or the composer's picker took it first (they preventDefault).
  const onKey = e => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="menu"]')) { e.preventDefault(); close() } }
  // A chat deleted elsewhere closes its panel.
  useEffect(() => { if (id && id !== 'new' && !chat) close() }, [id, !!chat])
  const ask = (t, o = {}) => { const cid = send(t, chat?.id, undefined, { ...o, context: ctx || undefined }); if (!chat) dispatch({ type: 'set', key: 'sideChat', value: cid }) }
  if (!id) return null
  return (
    <aside className="side-chat" aria-label="Ask Raya" onKeyDown={onKey}>
      <header className="side-chat-head">
        <h2 className="grow truncate">{chat?.title || 'New chat'}</h2>
        <button className="icon-button" aria-label="New chat" title="New chat" onClick={() => dispatch({ type: 'set', key: 'sideChat', value: 'new' })}><Icon name="newChat" /></button>
        {chat && <button className="icon-button" aria-label="Open full page" title="Open full page" onClick={() => { close(); go('/chat/' + chat.id) }}><Icon name="link" /></button>}
        <button className="icon-button" aria-label="Close chat" title="Close" onClick={close}><Icon name="x" /></button>
      </header>
      {/* role=log + polite: screen reader users hear each reply (Nov 2026 committee: replies were silent). */}
      {chat?.messages.length ? <div className="side-chat-thread" role="log" aria-live="polite" aria-relevant="additions"><Thread chat={chat} /></div> : (
        <div className="side-chat-empty">
          <Face teammate={TEAMMATE.vad} size={40} dot={false} />
          <h3>How can I help?</h3>
          {asksFor(ctx).map(a => <button key={a} className="btn side-chat-ask" onClick={() => ask(a)}><Icon name="chat" />{a}</button>)}
        </div>
      )}
      <div className="side-chat-foot">
        {ctx && <span className="side-chat-context" title="Sent with your question"><Icon name={ctx.icon} />{ctx.label}</span>}
        <Composer key={chat?.id || 'new'} autoFocus onSend={ask} onCommand={t => command(t, chat ? { chatId: chat.id } : { onChat: cid => dispatch({ type: 'set', key: 'sideChat', value: cid }) })} placeholder="Ask Raya" disabled={chat?.pending} running={chatRunning(chat)} onStop={() => dispatch({ type: 'chatStop', id: chat.id })} mentions={mentionList(state)} />
      </div>
    </aside>
  )
}

// The Ask pill at the bottom of every page that has no composer of its own (Clarify's "Ask anything..."). Enter opens the panel with the ask.
// build, setup: the onboarding has its own prompt box. 2 boxes on 1 screen ask the person to choose (11 Nov 2026).
const NO_PILL = ['home', 'today', 'welcome', 'chat', 'settings', 'team', 'team-thread', 'demo', 'build', 'setup']
export function AskPill() {
  const { state, route, send, dispatch } = useStore()
  const [v, setV] = useState(''), box = useRef()
  const { mic, micNote, dictate } = useDictation(v, setV, () => box.current?.focus())
  if (state.sideChat || NO_PILL.includes(route.parts[0])) return null
  const ctx = contextOf(state, route)
  const go = e => { e.preventDefault(); const t = v.trim(); if (!t) return dispatch({ type: 'set', key: 'sideChat', value: 'new' }); setV(''); dispatch({ type: 'set', key: 'sideChat', value: send(t, undefined, undefined, { context: ctx || undefined }) }) }
  return (
    <form className="ask-pill" onSubmit={go} role="search" aria-label="Ask Raya">
      <input ref={box} value={v} onChange={e => setV(e.target.value)} placeholder={mic === 'on' ? 'Listening' : 'Ask Raya'} aria-label={ctx ? `Ask Raya about ${ctx.label}` : 'Ask Raya'} />
      {/* Voice (10 Nov 2026, Mothi: "voice mode should be there"): the mic dictates into the pill, as in the composer. Enter sends. */}
      <button type="button" className={'icon-button' + (mic === 'on' ? ' on' : '')} aria-label={mic === 'on' ? 'Stop dictation' : 'Dictate'} aria-pressed={mic === 'on'} title={micNote || undefined} onClick={dictate}><Icon name="mic" /></button>
    </form>
  )
}
