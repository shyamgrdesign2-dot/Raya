import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flags } from '@/app/flags'
import { BrandMark, Icon } from '@/components/icons'
import { HeaderStatusTag } from '@/components/patterns/card-shell'
import { PageHeader } from '@/components/patterns/page-frames'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { TabsContent } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { CollectionEmpty, CollectionSearch, CollectionTabSet, CollectionTabs } from '@/features/collections/collection-controls'
import { rememberWorkListRow, useWorkListReturn, workListPath } from '@/features/tasks/work-list'
import { chatActions, teamStatus } from '@/components/RecentChats'
import { FaceStack } from '@/components/Face'
import { threadLine, threadMates, threadsOf } from '@/handoff'
import { STATUS_WORDS, chatStatus, conversationsOf, isArchived, lastAt, outputsOf } from '@/chatLife'
import { skillOf, skillsNow } from '@/data/skills'
import { loopWords, whenWords } from '@/loop'
import { useStore } from '@/store'
import { rel } from '@/time'
import { canAccessThreadChat } from './thread-access'

const tabs = [
  { id: 'active', text: 'Active', icon: 'threads' },
  { id: 'loops', text: 'Loops', icon: 'loop' },
  { id: 'archived', text: 'Archived', icon: 'archive' },
]
const statuses = { working: 'info', needs: 'warning', unread: 'info' }
const loopStatuses = { on: { label: 'Scheduled', tone: 'success' }, paused: { label: 'Paused', tone: 'warning' }, done: { label: 'Finished' } }

const skillName = id => skillOf(skillsNow(), id)?.name || 'Skill result'
const newThreadPath = flags.shell && flags.pages.chat ? '#/chat' : '#/home'
const newThread = { id: 'new', label: 'New thread', icon: 'add', variant: 'solid', href: newThreadPath }
const linkOf = entry => 'thread-open-' + entry.kind + '-' + entry.id

function threadGroups(state) {
  const chats = state.chats.filter(chat => canAccessThreadChat(chat, state.user?.Id))
  const teams = threadsOf(state).filter(thread => canAccessThreadChat(thread, state.user?.Id))
  const active = conversationsOf(chats, teams)
  return {
    active,
    loops: active.filter(entry => entry.kind === 'chat' && entry.c.loop),
    archived: chats.filter(isArchived)
      .map(c => ({ kind: 'chat', id: c.id, title: c.title, at: lastAt(c), to: '/chat/' + c.id, c }))
      .sort((a, b) => (b.at || '').localeCompare(a.at || '')),
  }
}

function threadContent(state, entry) {
  if (entry.kind === 'team') {
    const team = entry.t
    const status = teamStatus(state, team)
    const line = threadLine(state, team)
    const mates = threadMates(state, team)
    const names = mates.map(mate => mate.t?.name).filter(Boolean).join(' · ')
    const teamStatusLabel = {
      done: { label: 'Done' },
      stopped: { label: 'Stopped', tone: 'warning' },
    }
    return {
      status: status ? { label: STATUS_WORDS[status], tone: statuses[status] } : teamStatusLabel[team.status],
      description: ['Done', 'Working now'].includes(line) ? names || 'Team thread' : line,
      icon: 'people',
      ai: status === 'working',
      mates: mates.filter(mate => mate.t),
    }
  }
  const chat = entry.c
  const status = isArchived(chat) ? null : chatStatus(chat, false)
  const results = outputsOf(chat, skillName)
  const loop = chat.loop
  const schedule = loop ? [loopWords(loop), loop.status === 'on' && loop.nextAt ? 'Next ' + whenWords(loop.nextAt) : null].filter(Boolean).join(' · ') : ''
  const description = schedule || (results.length
    ? results[0].label + (results.length > 1 ? ` +${results.length - 1}` : '')
    : '')
  return {
    status: status ? { label: STATUS_WORDS[status], tone: statuses[status] }
      : loop && !isArchived(chat) ? loopStatuses[loop.status] : undefined,
    description,
    icon: loop ? 'loop' : results[0]?.icon || 'chat',
    unread: status === 'unread',
    ai: status === 'working',
  }
}

function RowActions({ chat, actions, open, onOpenChange, afterAction }) {
  const selected = useRef(false)
  function run(action) {
    selected.current = true
    action.onClick()
    afterAction(action.key)
    onOpenChange(false)
  }
  return <DropdownMenu open={open} onOpenChange={onOpenChange}>
    <DropdownMenuTrigger asChild>
      <Button type="button" size="icon-sm" variant="ghost" aria-label={`${chat.title}: chat options`} data-thread-overflow="">
        <Icon name="more" size="sm" variant="bold" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" data-thread-menu="" onCloseAutoFocus={event => {
      if (!selected.current) return
      event.preventDefault()
      selected.current = false
    }} onKeyDownCapture={event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const action = actions.find(action => action?.key === event.key.toLowerCase())
      if (!action) return
      event.preventDefault()
      event.stopPropagation()
      run(action)
    }}>
      {actions.map((action, index) => action === '-'
        ? <DropdownMenuSeparator key={`separator-${index}`} />
        : <DropdownMenuItem key={action.key} data-thread-destructive={action.danger || undefined} onSelect={() => run(action)}>
          <Icon name={action.icon} size="sm" variant="bulk" className={action.danger ? 'text-[var(--destructive-soft-foreground)]' : undefined} />
          <span>{action.label}</span>
          {action.meta && <kbd aria-hidden="true">{action.meta}</kbd>}
        </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>
}

function RenameThread({ title, onSave, onCancel }) {
  const [value, setValue] = useState(title)
  const settled = useRef(false)
  function save(restoreFocus) {
    if (settled.current) return
    settled.current = true
    onSave(value, restoreFocus)
  }
  return <Input type="text" aria-label="Chat name" value={value} autoFocus onFocus={event => event.target.select()}
    onChange={event => setValue(event.target.value)}
    onBlur={() => save(false)}
    onKeyDown={event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        settled.current = true
        onCancel()
      } else if (event.key === 'Enter') {
        event.preventDefault()
        save(true)
      }
    }} />
}

function ThreadRow({ state, entry, path, openMenu, onMenu, editor, onRename, onSave, onCancel, afterAction, store }) {
  const content = threadContent(state, entry)
  const timestamp = entry.at && !Number.isNaN(Date.parse(entry.at)) ? entry.at : null
  const name = useRef(null)
  const [truncated, setTruncated] = useState(false)
  useLayoutEffect(() => {
    const element = name.current
    if (!element) return
    const update = () => setTruncated(element.scrollWidth > element.clientWidth + 1)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [editor, entry.title])
  return <li data-thread-row="" data-thread-unread={content.unread || undefined} data-thread-working={content.ai || undefined}
    data-thread-editing={editor || undefined}>
    {editor ? <RenameThread title={entry.title} onSave={onSave} onCancel={onCancel} /> : <>
      <Tooltip>
        <TooltipTrigger asChild>
          <a id={linkOf(entry)} href={'#' + entry.to} data-thread-link="" onClick={event => rememberWorkListRow(event, path)}>
            {content.mates?.length
              ? <span data-thread-avatar="" data-thread-team="" aria-hidden="true"><FaceStack mates={content.mates} size={20} max={2} dot={false} /></span>
              : <span data-thread-avatar="" data-thread-avatar-tone={entry.kind === 'chat' && !entry.c.loop ? 'ai' : undefined} aria-hidden="true">
                {content.icon === 'chat' ? <BrandMark size="sm" /> : <Icon name={content.icon} size="sm" variant="bold" />}
              </span>}
            <span data-thread-copy="">
              <span data-thread-title="">
                {entry.pinned && <Icon name="pinned" size="xs" label="Pinned" />}
                <span ref={name} data-thread-name="">{entry.title}</span>
                {content.status && <HeaderStatusTag {...content.status} />}
              </span>
              {content.description && <span data-thread-description="">{content.description}</span>}
            </span>
            {timestamp && <time dateTime={timestamp} data-thread-time="" title={new Date(timestamp).toLocaleString()}>{rel(timestamp)}</time>}
          </a>
        </TooltipTrigger>
        {truncated && <TooltipContent side="top">{entry.title}</TooltipContent>}
      </Tooltip>
      {entry.kind === 'chat'
        ? <RowActions chat={entry.c} actions={chatActions(entry.c, { ...store, onRename })} open={openMenu} onOpenChange={onMenu} afterAction={afterAction} />
        : <span data-thread-team-arrow="" aria-hidden="true"><Icon name="right" size="sm" /></span>}
    </>}
  </li>
}

function EmptyThreads({ search, view, onClear }) {
  if (search) return <CollectionEmpty title="No matching threads" detail="Try another search.">
    <Button type="button" variant="tonal" theme="neutral" onClick={onClear}>Clear search</Button>
  </CollectionEmpty>
  if (view === 'archived') return <CollectionEmpty title="Nothing archived" detail="Archived threads will appear here." icon="archive" />
  if (view === 'loops') return <CollectionEmpty title="No loops yet" detail="Set a schedule in a chat to run it again." icon="loop" />
  return <CollectionEmpty title="No threads yet" detail="Ask Raya a question to start one." icon="threads">
    <Button asChild variant="outline"><a href={newThreadPath}><Icon name="spark" size="sm" />Ask Raya</a></Button>
  </CollectionEmpty>
}

export function ThreadsList({ section }) {
  const store = useStore()
  const { state, route, navigation, go, dispatch, getState, notify } = store
  const groups = threadGroups(state)
  const requested = section || route.query.tab || route.query.view
  const view = Object.hasOwn(groups, requested) ? requested : 'active'
  const search = route.query.q || ''
  const term = search.trim().toLowerCase()
  const rows = groups[view].filter(entry => !term || (entry.title || '').toLowerCase().includes(term))
  const [renaming, setRenaming] = useState(null)
  const [menu, setMenu] = useState(null)
  const root = useRef(null)
  const path = workListPath(route.path, route.query, {})
  useWorkListReturn(path, root)

  function replace(nextView, query) {
    const destination = nextView === 'active' ? '/threads' : '/threads/' + nextView
    const next = workListPath(destination, route.query, { tab: null, view: null, q: query })
    if (next !== path) (navigation?.replace || go)(next)
  }

  function focusRow(entry, preferred = 'link') {
    const links = [...(root.current?.querySelectorAll('[data-thread-link]') || [])]
    const previous = links.findIndex(link => link.id === linkOf(entry))
    requestAnimationFrame(() => {
      const element = document.getElementById(linkOf(entry))
      const trigger = element?.closest('[data-thread-row]')?.querySelector('[data-thread-overflow]')
      const nearby = [...(root.current?.querySelectorAll('[data-thread-link]') || [])]
      const fallback = nearby[Math.max(0, Math.min(previous, nearby.length - 1))]
      const searchBox = root.current?.querySelector('[aria-label="Search threads"]')
      const focusTarget = preferred === 'menu' && trigger ? trigger : element || fallback || searchBox
      focusTarget?.focus()
    })
  }

  function finishRename(entry, value, focus) {
    setRenaming(null)
    if (value != null) {
      const title = value.trim()
      const latest = getState()
      const current = latest.chats.find(chat => chat.id === entry.id)
      if (title && title !== current?.title && canAccessThreadChat(current, latest.user?.Id)) {
        dispatch({ type: 'chatPatch', id: entry.id, patch: { title } })
        notify('Thread renamed.')
      }
    }
    if (focus) focusRow(entry)
  }

  useEffect(() => {
    function onKey(event) {
      const element = event.target instanceof Element ? event.target : null
      if (!element || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        element.closest('input, textarea, select, [contenteditable="true"], [role="menu"], [role="dialog"]') ||
        document.querySelector('[role="menu"], [aria-modal="true"]')) return
      const container = root.current
      if (!container || !(container.contains(element) || element === container.closest('main') || element === document.body)) return
      const key = event.key.toLowerCase()
      if (!['j', 'k', '.'].includes(key)) return
      const items = [...container.querySelectorAll('[data-thread-link]')]
      if (!items.length) return
      const current = element.closest('[data-thread-row]')?.querySelector('[data-thread-link]')
      const index = items.indexOf(current)
      if (key === '.') {
        const target = current || items[0]
        const action = target.closest('[data-thread-row]')?.querySelector('[data-thread-overflow]')
        if (!action) return
        event.preventDefault()
        action.focus()
        setMenu(target.id)
        return
      }
      event.preventDefault()
      const next = index < 0 ? (key === 'j' ? items[0] : items.at(-1)) : items[Math.max(0, Math.min(items.length - 1, index + (key === 'j' ? 1 : -1)))]
      next.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return <section ref={root} data-collection="threads" data-threads-list="" aria-labelledby="threads-title">
    <PageHeader title="Threads" titleId="threads-title" icon="threads" variant="section" primary={newThread} />
    <CollectionTabSet value={view} activationMode="manual" onValueChange={next => { setMenu(null); setRenaming(null); replace(next, search) }}>
      <CollectionTabs label="Thread sections" items={tabs.map(tab => ({ ...tab, count: groups[tab.id].length }))} value={view} />
      {tabs.map(tab => <TabsContent key={tab.id} value={tab.id} data-collection-body="">
        {tab.id === view && <>
          <div data-collection-toolbar="">
            <CollectionSearch label="Search threads" value={search} onChange={value => replace(view, value)} />
            <span className="sr-only" aria-live="polite">{rows.length} {rows.length === 1 ? 'thread' : 'threads'}</span>
          </div>
          {rows.length ? <TooltipProvider delayDuration={250}><ul data-thread-rows="" aria-label={tabs.find(tab => tab.id === view).text + ' threads'} aria-keyshortcuts="J K .">
            {rows.map(entry => {
              const id = linkOf(entry)
              return <ThreadRow key={id} state={state} entry={entry} store={store} path={path}
                editor={renaming === id} openMenu={menu === id} onMenu={open => setMenu(open ? id : null)}
                onRename={() => setRenaming(id)} onSave={(value, focus) => finishRename(entry, value, focus)}
                onCancel={() => finishRename(entry, null, true)}
                afterAction={key => { if (key !== 'r') focusRow(entry, key === 'a' || key === 'd' ? 'link' : 'menu') }} />
            })}
          </ul></TooltipProvider> : <EmptyThreads search={term} view={view} onClear={() => replace(view, '')} />}
        </>}
      </TabsContent>)}
    </CollectionTabSet>
  </section>
}
