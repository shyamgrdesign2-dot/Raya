import { flags } from '@/app/flags'
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'
import { BrandMark, Icon as RayaIcon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { OBJECTS, OBJECT_OF, titleOf } from '../crm'
import { meetingOf } from '../data/meetings'
import { mentionList } from '../mentions'
import { Composer, MoreMenu, useDictation } from './ui'
import { chatActions } from './RecentChats'
import { NameModal } from './RecordViews'
import { LoopSheet, canRepeat } from './Loop'
import { chatRunning } from '../jobs'
import { STATUS_WORDS, chatStatus, isArchived, lastAt, whenOf } from '../chatLife'
import { Thread } from './Shell'
import Face from './Face'
import { TEAMMATE, teamPath } from '../teammates'
import { canAccessThreadChat } from '../features/threads/thread-access'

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

/* Quick-action cards in the empty panel (8 Dec 2026, after the TatvaPractice Dr. Agent welcome): a 2x2 grid, each an icon, a short
   title and 1 line on what it does. The card sends the starter ask above; the 4th card is the 1 extra ask per context. */
const startersFor = ctx => {
  const [a, b, c] = asksFor(ctx)
  return ctx ? [
    { icon: 'notes', title: 'Summary', line: 'Key facts and recent activity', text: a },
    { icon: 'lightbulb', title: 'Next step', line: 'What to do next, and why', text: b },
    { icon: 'mail', title: 'Draft follow-up', line: 'An email ready to review', text: c },
    { icon: 'people', title: 'Who is involved', line: 'People, roles, who decides', text: `Who is involved in ${ctx.label}?` },
  ] : [
    { icon: 'flag', title: 'Needs attention', line: 'What to act on first today', text: a },
    { icon: 'deal', title: 'Deals at risk', line: 'Deals likely to slip, and why', text: b },
    { icon: 'meet', title: 'Meeting prep', line: 'A brief for your next call', text: c },
    { icon: 'reply', title: 'Follow-ups', line: 'Who is waiting on a reply', text: 'Who should I follow up with?' },
  ]
}

// Morning, afternoon or evening, from the clock in this browser (same hours as the Home greeting).
const greetingNow = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening' }

function AskPanelAction({ label, icon, onClick, ...props }) {
  return <Tooltip>
    <TooltipTrigger asChild>
      <Button type="button" variant="ghost" theme="neutral" size="icon-sm" aria-label={label} onClick={onClick} {...props}>
        <RayaIcon name={icon} size="sm" />
      </Button>
    </TooltipTrigger>
    <TooltipContent side="bottom">{label}</TooltipContent>
  </Tooltip>
}

function AskPanelHistory({ chats, active, onChoose, onAll, onRestore }) {
  const recent = chats.filter(chat => !isArchived(chat) && chat.messages?.length)
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || Date.parse(lastAt(b)) - Date.parse(lastAt(a)))
    .slice(0, 5)
  const switching = useRef(false)
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button type="button" variant="tonal" theme="neutral" size="icon-sm" aria-label="Chat history" title="Chat history">
        <RayaIcon name="history" size="sm" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent data-ask-history="" aria-label="Chat history" align="end" collisionPadding={12}
      onCloseAutoFocus={event => {
        if (!switching.current) return
        switching.current = false
        event.preventDefault()
        requestAnimationFrame(onRestore)
      }}>
      <DropdownMenuLabel>Recent chats</DropdownMenuLabel>
      {recent.length ? recent.map(chat => <DropdownMenuItem key={chat.id} onSelect={() => {
        switching.current = true
        onChoose(chat.id)
      }}>
        <RayaIcon name="chat" size="sm" variant="bulk" />
        <span data-ask-history-title="" title={chat.title}>{chat.title}</span>
        {active === chat.id
          ? <RayaIcon name="check" size="xs" label="Current chat" />
          : <span data-ask-history-time="">{whenOf(chat)}</span>}
      </DropdownMenuItem>) : <p data-ask-history-empty="">No recent chats</p>}
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onAll}>
        <RayaIcon name="right" size="sm" variant="bulk" />View all threads
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
}

export function SideChat() {
  const store = useStore()
  const { state, route, send, command, go, dispatch, teammateAsk } = store
  const [renaming, setRenaming] = useState(false)
  const [repeating, setRepeating] = useState(false)
  const [removedScope, setRemovedScope] = useState('')
  const composerInput = useRef(null)
  const id = state.sideChat
  const scopedThreads = flags.shell && flags.pages.threads
  const chats = scopedThreads ? state.chats.filter(entry => canAccessThreadChat(entry, state.user?.Id)) : state.chats
  const chat = id && id !== 'new' ? chats.find(c => c.id === id) : null
  const record = contextOf(state, route)
  const ctx = flags.shell && removedScope === route.path ? null : record
  const teammates = mentionList(state).filter(item => item.kind === 'teammate')
  const focusComposer = () => composerInput.current?.focus({ preventScroll: true })
  const startNew = () => {
    dispatch({ type: 'set', key: 'sideChat', value: 'new' })
    if (flags.shell) requestAnimationFrame(focusComposer)
  }
  // Focus goes back to what you were on before the panel (30 Oct 2026): the last focused element outside it.
  const back = useRef(null)
  useEffect(() => { const f = e => { if (!e.target.closest?.('.side-chat, [data-ask-history]')) back.current = e.target }; document.addEventListener('focusin', f); return () => document.removeEventListener('focusin', f) }, [])
  const close = () => { dispatch({ type: 'set', key: 'sideChat', value: null }); const el = back.current; requestAnimationFrame(() => (el?.isConnected ? el : document.querySelector('main'))?.focus?.()) }
  // Escape closes the panel, unless a menu or the composer's picker took it first (they preventDefault).
  const onKey = e => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="menu"]')) { e.preventDefault(); close() } }
  // A chat deleted elsewhere closes its panel.
  useEffect(() => { if (id && id !== 'new' && !chat) close() }, [id, !!chat])
  const ask = (t, o = {}) => {
    const teammate = flags.shell && o.teammateId && teammates.find(item => item.id === o.teammateId)
    if (teammate) {
      teammateAsk(teammate.id, t)
      close()
      go(teamPath(teammate.id))
      return
    }
    const cid = send(t, chat?.id, undefined, { ...o, context: ctx || undefined })
    if (!chat) dispatch({ type: 'set', key: 'sideChat', value: cid })
  }
  if (!id) return null
  const firstName = (state.user?.FirstName || state.user?.Name || '').trim().split(/\s+/)[0]
  const panelMeta = chat ? STATUS_WORDS[chatStatus(chat, true)] || 'Ask Raya' : ctx?.label
  return (
    <aside className="side-chat" data-ask-panel={flags.shell ? '' : undefined} aria-label="Ask Raya" onKeyDown={onKey}>
      {flags.shell ? <header className="side-chat-head">
        <span data-ask-mark="">
          {flags.pages.agents ? <WorkspaceCharacter size={24} state={chat?.pending ? 'thinking' : 'idle'} animated />
            : <BrandMark size="sm" />}
        </span>
        <div data-ask-heading="">
          <h2 title={chat?.title} data-ask-title={chat?.title ? undefined : 'brand'}>{chat?.title || 'Ask Raya'}</h2>
          {panelMeta && <p>{panelMeta}</p>}
        </div>
        <div data-ask-actions="">
          <AskPanelHistory chats={chats} active={chat?.id} onRestore={focusComposer}
            onChoose={id => dispatch({ type: 'set', key: 'sideChat', value: id })}
            onAll={() => { close(); go('/chats') }} />
          <AskPanelAction label="New chat" icon="edit" disabled={!chat} onClick={startNew} />
          {chat && <AskPanelAction label="Open full page" icon="expand" onClick={() => { close(); go('/chat/' + chat.id) }} />}
          {/* The thread's ⋮ (9 Dec 2026, client): the same actions as the thread page and its sidebar row. */}
          {chat && <MoreMenu label="Thread options" items={[
            { label: 'New conversation', icon: 'newChat', onClick: startNew },
            ...(canRepeat(chat) ? [{ label: 'Repeat on a schedule', icon: 'loop', onClick: () => setRepeating(true) }] : []),
            '-',
            ...chatActions(chat, { ...store, onRename: () => setRenaming(true) }),
          ]} />}
          {/* Beside a page the chat hides (sidebar icon), so the only × on screen is the page's own close (docs/side-panel-headers.md). */}
          <AskPanelAction label="Hide chat" icon="sidebar" onClick={close} variant="ghost" />
        </div>
      </header> : <header className="side-chat-head">
        <h2 className="grow truncate">{chat?.title || 'New chat'}</h2>
        <button className="icon-button" aria-label="New chat" title="New chat" onClick={startNew}><Icon name="newChat" /></button>
        {chat && <button className="icon-button" aria-label="Open full page" title="Open full page" onClick={() => { close(); go('/chat/' + chat.id) }}><Icon name="link" /></button>}
        <button className="icon-button" aria-label="Close chat" title="Close" onClick={close}><Icon name="x" /></button>
      </header>}
      {renaming && chat && <NameModal title="Rename chat" initial={chat.title} action="Rename" onDone={t => dispatch({ type: 'chatPatch', id: chat.id, patch: { title: t } })} onClose={() => setRenaming(false)} />}
      {repeating && chat && <LoopSheet chat={chat} onClose={() => setRepeating(false)} />}
      {/* role=log + polite: screen reader users hear each reply (Nov 2026 committee: replies were silent). */}
      {chat?.messages.length ? <div className="side-chat-thread" role="log" aria-live="polite" aria-relevant="additions"><Thread chat={chat} /></div> : (
        flags.shell ? <div className="side-chat-empty" data-ask-starters="" data-ask-character={flags.pages.agents ? '' : undefined}>
          <div data-ask-welcome="">
            {flags.pages.agents ? <div data-ask-character-lead=""><WorkspaceCharacter size={72} hero /></div>
              : <span data-ask-welcome-mark=""><BrandMark size="md" /></span>}
            <h3>{greetingNow()}{firstName ? `, ${firstName}` : ''}</h3>
            <p title={ctx ? `How can I help with ${ctx.label}?` : undefined}>{ctx ? `How can I help with ${ctx.label}?` : 'What can I help you with today?'}</p>
          </div>
          <ul aria-label="Suggestions">
            {startersFor(ctx).map(card => <li key={card.text}>
              <button type="button" className="side-chat-ask" data-ask-card="" title={card.text} onClick={() => ask(card.text)}>
                <RayaIcon name={card.icon} size="md" variant="bulk" />
                <span data-ask-card-title="">{card.title}</span>
                <span data-ask-card-line="">{card.line}</span>
              </button>
            </li>)}
          </ul>
        </div> : <div className="side-chat-empty">
          <Face teammate={TEAMMATE.vad} size={40} dot={false} />
          <h3>How can I help?</h3>
          {asksFor(ctx).map(a => <button key={a} className="btn side-chat-ask" onClick={() => ask(a)}><Icon name="chat" />{a}</button>)}
        </div>
      )}
      <div className="side-chat-foot">
        {ctx && <span className="side-chat-context" title="Sent with your question"><Icon name={ctx.icon} /><span>{ctx.label}</span>
          {flags.shell && <button type="button" className="icon-button sm" aria-label="Remove record context" onClick={() => {
            setRemovedScope(route.path)
            focusComposer()
          }}><Icon name="x" /></button>}
        </span>}
        <Composer key={chat?.id || 'new'} autoFocus inputRef={composerInput} onSend={ask} onCommand={t => command(t, chat ? { chatId: chat.id } : { onChat: cid => dispatch({ type: 'set', key: 'sideChat', value: cid }) })} placeholder="Ask Raya" teammates={teammates} disabled={chat?.pending} running={chatRunning(chat)} onStop={() => dispatch({ type: 'chatStop', id: chat.id })} mentions={mentionList(state)} />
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
