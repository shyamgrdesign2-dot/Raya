import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { resolveActiveNav } from '@/app/nav/nav.config'
import { flags } from '@/app/flags'
import type { NavItem } from '@/app/nav/nav.config'
import { Icon, iconNames } from '@/components/icons'
import type { IconName } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { groupsFor as settingsGroups, pathOf as settingsPath } from '@/components/SettingsNav'
import { recordPath } from '@/components/Suggestion'
import { filterVisible } from '@/access'
import { accessOf, artifactsOf } from '@/artifacts'
import { canAccessThreadChat } from '@/features/threads/thread-access'
import { visibleAccounts } from '@/connect'
import { OBJECTS, customObjectsList, getPath, isTrashed, localRecords, openTasks, primaryOf, recordsOf } from '@/crm'
import { APPS, STAGES, TEMPLATES } from '@/data'
import { useAutos } from '@/data/automations'
import { createRecord, useLocal } from '@/data/crmViews'
import { eventsOf } from '@/data/events'
import { libraryOf } from '@/data/files'
import { MEETINGS } from '@/data/meetings'
import { visibleMeetings } from '@/features/meetings/meeting-read-model'
import { allSkills, useSkills } from '@/data/skills'
import { listPathOf } from '@/ia'
import { accountName, newId, userName } from '@/model'
import { useStore } from '@/store'
import { jobName, jobPath, teamOf, teamPath } from '@/teammates'

export interface CommandAction {
  id: string
  label: string
  icon: IconName
  onSelect(): void
}

interface CommandPaletteProps {
  open: boolean
  onClose(): void
  onNavigate(path: string): void
  onPeek?(path: string, object: string, id: string): void
  nav: readonly NavItem[]
  path: string
  actions?: readonly CommandAction[]
}

interface Result {
  id: string
  label: string
  icon: IconName
  detail?: string
  extra?: readonly string[]
  to?: string
  keys?: string
  peek?: readonly [object: string, id: string]
  run?(): void
}

interface Group {
  id: string
  label: string
  rows: Result[]
  kind?: 'record' | 'people' | 'agent' | 'action'
  all?(query: string): string
}

interface IndexedRecord {
  Id: string
  AccountId?: string
  OwnerId?: string
  Amount?: number
  Company?: string
  Email?: string
  Name?: string
  StageName?: string
  Status?: string
  Subject?: string
  Title?: string
  Industry?: string
  Website?: string
}

interface SearchState {
  stage: string
  user: { Id: string }
  chats?: { id: string; title: string; ownerId?: string }[]
  journeys?: { id: string; name: string; status: string }[]
}

interface SearchAutomation {
  id: string
  name: string
  status: string
}

interface SearchStore {
  state: SearchState
  dispatch(action: Record<string, unknown>): void
  send(query: string, thread?: string, forced?: unknown, options?: { mode: 'ask' }): string
}

interface Recent {
  to: string
  at: number
}

const prefixInfo = {
  '>': { label: 'Actions', hint: 'Run a command' },
  '@': { label: 'People and agents', hint: 'Find a person or agent' },
  '#': { label: 'Records', hint: 'Find a record' },
} as const

type Prefix = keyof typeof prefixInfo
type Session = { query: string; scope: string; closedAt: number }
type Mode = 'page' | 'peek' | 'tab'

const prefixes = Object.keys(prefixInfo) as Prefix[]
const recentKey = 'raya:recent:v1'
const five = 5
const week = 7 * 24 * 60 * 60 * 1000
const knownIcons = new Set<string>(iconNames)
const defaultActions: readonly CommandAction[] = []
const recordTypes = [
  ['deal', 'Deals', 'deal'],
  ['company', 'Companies', 'company'],
  ['person', 'People', 'person'],
  ['lead', 'Leads', 'lead'],
  ['event', 'Events', 'event'],
  ['attendance', 'Attendance', 'record'],
] as const

function validIcon(icon: string | undefined, fallback: IconName): IconName {
  return icon && knownIcons.has(icon) ? icon as IconName : fallback
}

function readRecent(): Recent[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(recentKey) ?? '[]')
    if (!Array.isArray(saved)) return []
    return saved.filter((row): row is Recent => typeof row?.to === 'string' && typeof row.at === 'number')
  } catch {
    return []
  }
}

function remember(to: string) {
  const recent = [{ to, at: Date.now() }, ...readRecent().filter(row => row.to !== to)].slice(0, 50)
  try {
    localStorage.setItem(recentKey, JSON.stringify(recent))
  } catch { /* Search remains usable when the browser blocks storage. */ }
}

const note = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' · ')
const routeTo = (prefix: string, id: string) => prefix + encodeURIComponent(id)

function buildIndex(
  state: SearchState,
  nav: readonly NavItem[],
  automations: readonly SearchAutomation[],
  skillState: ReturnType<typeof useSkills>,
): Group[] {
  const accountIds = new Set(filterVisible(state, visibleAccounts(state)).map((account: IndexedRecord) => account.Id))
  const objectTypes: readonly (readonly [string, string, IconName])[] = [
    ...recordTypes,
    ...customObjectsList().map(object => [object.id, object.label, validIcon(object.icon, 'record')] as const),
  ]
  const records = objectTypes
    .filter(([object]) => Object.hasOwn(OBJECTS, object) && (object !== 'lead' || nav.some(item => item.id === 'leads')))
    .map(([object, label, icon]): Group => {
      if (object === 'event') return {
        id: object, label, kind: 'record', all: query => listPathOf(object, query),
        rows: eventsOf(state).map(event => ({
          id: 'event-' + event.id, label: event.name, detail: note(event.city, event.date),
          icon, to: recordPath(object, event.id), peek: [object, event.id] as const,
        })),
      }
      const field = primaryOf(object)?.key ?? 'Name'
      const local = localRecords(object) as IndexedRecord[]
      const localIds = new Set(local.map(row => row.Id))
      const visible: IndexedRecord[] = filterVisible(state, [...local, ...recordsOf(state, object)])
      const rows = [...new Map(visible.map(row => [row.Id, row])).values()]
        .filter(row => !isTrashed(row.Id) && (object !== 'company' || localIds.has(row.Id) || accountIds.has(row.Id))
          && (object !== 'person' || !row.AccountId || accountIds.has(row.AccountId)))
        .map((row): Result => ({
          id: object + '-' + row.Id,
          label: String(getPath(row, field) ?? row.Name ?? row.Subject ?? row.Id),
          detail: object === 'deal' ? note(row.StageName, row.AccountId && accountName(row.AccountId))
            : note(row.Title ?? row.Industry ?? row.Status, row.Company),
          extra: [row.Email, row.Website, row.OwnerId && userName(row.OwnerId)].filter((value): value is string => Boolean(value)),
          icon,
          to: recordPath(object, row.Id),
          peek: [object, row.Id],
        }))
      const all = (query: string) => listPathOf(object, query)
      return { id: object, label, kind: object === 'person' ? 'people' : 'record', all, rows }
    })
  const teammates = (teamOf(state) as { t: { id: string; name: string; role: string }; jobs: { id: string; name: string; status: string }[]; status: { words: string } }[])
  return [
    ...records,
    { id: 'meeting', label: 'Meetings', kind: 'record', rows: (flags.pages.meetings ? visibleMeetings(state) : MEETINGS)
      .filter(meeting => !meeting.accountId || accountIds.has(meeting.accountId))
      .map(meeting => ({
        id: 'meeting-' + meeting.id, label: meeting.title, detail: meeting.company,
        icon: 'meet', to: routeTo('/meetings/', meeting.id), peek: flags.pages.meetings ? undefined : ['meeting', meeting.id],
      })) },
    { id: 'task', label: 'Tasks', kind: 'record', rows: (openTasks(state) as (IndexedRecord & { deal: IndexedRecord })[])
      .filter(task => !isTrashed(task.deal.Id) && filterVisible(state, [task.deal]).length)
      .map(task => ({
        id: 'task-' + task.Id, label: task.Subject || task.Name || 'Task', detail: task.deal.Name,
        icon: 'task', to: recordPath('deal', task.deal.Id), peek: ['deal', task.deal.Id],
      })) },
    { id: 'agents', label: 'Agents', kind: 'agent', rows: teammates.map(({ t, jobs, status }) => ({
      id: 'agent-' + t.id, label: t.name, detail: note(t.role, status.words), extra: jobs.map(jobName), icon: 'agent', to: teamPath(t.id),
    })) },
    { id: 'jobs', label: 'Jobs', kind: 'agent', rows: teammates.flatMap(({ t, jobs }) => jobs.map(job => ({
      id: 'job-' + job.id, label: jobName(job), detail: t.name, extra: [job.status], icon: 'agent',
      to: jobPath(job), peek: ['job', job.id] as const,
    }))) },
    { id: 'explore', label: 'Explore jobs', kind: 'agent', all: query => '/agents/explore?q=' + encodeURIComponent(query), rows: TEMPLATES.map(template => ({
      id: 'template-' + template.id, label: template.title, extra: [template.desc], icon: 'agent',
      to: '/agents/explore?a=' + encodeURIComponent(template.id), peek: ['template', template.id] as const,
    })) },
    { id: 'automations', label: 'Automations', rows: automations.map(automation => ({
      id: 'automation-' + automation.id, label: automation.name, icon: 'flow', to: routeTo('/automations/', automation.id),
    })) },
    { id: 'skills', label: 'Skills', rows: allSkills(skillState).map(skill => ({
      id: 'skill-' + skill.id, label: skill.name, icon: 'spark', to: routeTo('/skills/', skill.id),
    })) },
    { id: 'journeys', label: 'Journeys', rows: (state.journeys ?? []).map(journey => ({
      id: 'journey-' + journey.id, label: journey.name, detail: journey.status === 'live' ? 'Live' : 'Paused',
      icon: 'journey', to: routeTo('/journeys/', journey.id),
    })) },
    { id: 'knowledge', label: 'Knowledge', rows: libraryOf(state)
      .filter(file => !file.whatId || accountIds.has(file.whatId))
      .map(file => ({
        id: 'file-' + file.id, label: file.title, detail: file.by, icon: 'knowledge',
        to: file.to || routeTo('/knowledge?tab=made&f=', file.id), peek: ['file', file.id] as const,
      })) },
    { id: 'artifacts', label: 'Artifacts', rows: artifactsOf(state)
      .filter((artifact: { title?: string }) => artifact.title && accessOf(state, artifact).ok)
      .map((artifact: { id: string; title: string }) => ({
        id: 'artifact-' + artifact.id, label: artifact.title, icon: 'artifact' as const, to: routeTo('/artifacts/', artifact.id),
      })) },
    { id: 'chats', label: 'Threads', rows: [
      ...(state.chats ?? []).filter(chat => canAccessThreadChat(chat, state.user.Id)).map(chat => ({
        id: 'chat-' + chat.id, label: chat.title, icon: 'chat' as const, to: routeTo('/chat/', chat.id),
      })),
      ...nav.filter(item => item.href.startsWith('/team-thread/')).map(item => ({
        id: 'thread-' + item.id, label: item.label, icon: 'threads' as const, to: item.href,
      })),
    ] },
    { id: 'settings', label: 'Settings', rows: settingsGroups(state).flatMap(group => group.items.map(([id, icon, label, keywords]: string[]) => ({
      id: 'settings-' + id, label, detail: group.group, extra: [keywords ?? ''], icon: validIcon(icon, 'settings'), to: settingsPath(id),
    }))) },
    { id: 'connectors', label: 'Connectors', rows: APPS.map(app => ({
      id: 'connector-' + app.name, label: app.name, detail: app.cat, icon: 'connector', to: '/connectors',
      peek: ['app', app.name] as const,
    })) },
    { id: 'pages', label: 'Pages', rows: [
      ...nav.filter(item => !item.href.startsWith('/chat/') && !item.href.startsWith('/team-thread/')).map(item => ({
        id: 'page-' + item.id, label: item.label, icon: item.icon, to: item.href, keys: item.keys,
      })),
      ...(flags.pages.tasks ? [{ id: 'page-tasks', label: 'Tasks', icon: 'task' as const, to: '/tasks', keys: 'G T' }] : []),
      ...(flags.pages.meetings ? [{ id: 'page-meetings', label: 'Meetings', icon: 'meet' as const, to: '/meetings', keys: 'G M' }] : []),
      ...(flags.pages.activity ? [
        { id: 'page-decided', label: 'Decided activity', icon: 'history' as const, to: flags.pages.inbox ? '/inbox/decided' : '/activity' },
        { id: 'page-agent-activity', label: 'Agent activity', icon: 'agent' as const, to: '/agents/activity' },
      ] : []),
    ] },
  ]
}

function matchField(text: string, query: string) {
  const lower = text.toLowerCase()
  const first = lower.indexOf(query)
  if (first <= 0) return first === 0 ? { rank: 0, at: 0 } : undefined
  for (let at = first; at !== -1; at = lower.indexOf(query, at + 1)) {
    if (!/[\p{L}\p{N}]/u.test(lower[at - 1])) return { rank: 1, at }
  }
  return { rank: 2, at: first }
}

interface Ranked {
  row: Result
  rank: number
  at: number
  field: number
  text: string
  group: string
}

function rank(row: Result, query: string, group: string): Ranked | undefined {
  const fields = [row.label, row.detail ?? '', ...(row.extra ?? [])]
  for (const [field, value] of fields.entries()) {
    const match = matchField(value, query)
    if (match) return { row, rank: match.rank + (field ? 3 : 0), at: match.at, field, text: value, group }
  }
}

function marked(text: string, start: number, size: number) {
  return <>{text.slice(0, start)}<mark>{text.slice(start, start + size)}</mark>{text.slice(start + size)}</>
}

function includesGroup(group: Group, scope: string) {
  if (scope === '>') return group.kind === 'action'
  if (scope === '@') return group.kind === 'people' || group.kind === 'agent'
  if (scope === '#') return group.kind === 'record' || group.kind === 'people'
  return scope === '' || group.id === scope
}

const naturalQuestion = (text: string) => /\?|^(how|who|when|where|what|why|which|can|could|would|does|do|is|are)\b/i.test(text)
  || text.split(/\s+/).length > 5

export function CommandPalette({ open, onClose, onNavigate, onPeek, nav, path, actions = defaultActions }: CommandPaletteProps) {
  const { state, send, dispatch } = useStore() as unknown as SearchStore
  const automations = useAutos().autos as readonly SearchAutomation[]
  const skillState = useSkills()
  const local = useLocal()
  const index = useMemo(() => open ? buildIndex(state, nav, automations, skillState) : [], [open, state, nav, automations, skillState, local])
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState('')
  const [active, setActive] = useState('')
  const [expanded, setExpanded] = useState<string[]>([])
  const [help, setHelp] = useState(false)
  const [dealName, setDealName] = useState<string | null>(null)
  const [recent, setRecent] = useState(readRecent)
  const input = useRef<HTMLInputElement>(null)
  const session = useRef<Session>({ query: '', scope: '', closedAt: 0 })
  const opener = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (open) return
    session.current = { query, scope, closedAt: Date.now() }
    setHelp(false)
    setDealName(null)
  }, [open, query, scope])

  const term = query.trim()
  const lower = term.toLowerCase()
  const module = resolveActiveNav(path, nav)?.id
  const preferred = module === 'deals' ? 'deal' : module === 'companies' ? 'company' : module === 'people' ? 'person'
    : module === 'leads' ? 'lead' : module === 'events' ? 'event' : module
  const canCreateDeal = nav.some(item => item.id === 'deals')
  const showShortcuts = () => window.dispatchEvent(new Event('raya:shortcuts'))
  const starter: Result[] = [
    { id: 'new-chat', label: 'New chat', icon: 'compose', to: '/home' },
    { id: 'explore-jobs', label: 'Explore jobs', icon: 'agent', to: '/agents/explore' },
    { id: 'add-connector', label: 'Add a connector', icon: 'connector', to: '/connectors' },
  ]
  const commands: Group = { id: 'actions', label: 'Actions', kind: 'action', rows: [
    ...starter,
    ...(canCreateDeal ? [{ id: 'new-deal', label: 'Create deal', icon: 'add' as const, run: () => setDealName('') }] : []),
    { id: 'new-automation', label: 'New automation', icon: 'flow', to: '/automations/new' },
    { id: 'import', label: 'Import records', icon: 'upload', to: '/import' },
    { id: 'invite', label: 'Invite teammates', icon: 'personAdd', to: '/settings/team' },
    { id: 'shortcuts', label: 'Keyboard shortcuts', icon: 'keyboard', run: () => { close(); showShortcuts() } },
  ] }
  const pageActions: Group = {
    id: 'on-page', label: 'On this page', kind: 'action',
    rows: actions.map(action => ({
      id: 'action-' + action.id, label: action.label, icon: action.icon, run: () => { close(); action.onSelect() },
    })),
  }
  const pages = index.find(group => group.id === 'pages')
  const drafts: Result[] = automations
    .filter(automation => automation.status === 'draft')
    .slice(0, five).map(automation => ({
      id: 'draft-' + automation.id, label: automation.name, detail: 'Draft automation', icon: 'flow', to: routeTo('/automations/', automation.id),
    }))
  const recentByRoute = new Map(recent.map(row => [row.to, row.at]))
  const byPath = new Map(index.flatMap(group => group.rows).flatMap(row => row.to ? [[row.to, row] as const] : []))
  const recentRows = recent.flatMap(({ to }) => {
    const item = byPath.get(to)
    return item ? [{ ...item, id: 'recent-' + item.id }] : []
  }).slice(0, five)
  const candidates = [pageActions, ...index, commands].filter(group => includesGroup(group, scope))
  const scored = candidates.flatMap(group => group.rows.flatMap(row => {
    const matched = lower && rank(row, lower, group.id)
    return matched ? [matched] : []
  }))
  const recentAfter = Date.now() - week
  const scoreSort = (a: Ranked, b: Ranked) => a.rank - b.rank
    || Number((recentByRoute.get(b.row.to ?? '') ?? 0) > recentAfter) - Number((recentByRoute.get(a.row.to ?? '') ?? 0) > recentAfter)
    || Number(b.group === preferred) - Number(a.group === preferred)
  const exact = scored.filter(item => item.row.label.toLowerCase() === lower).sort(scoreSort)[0]
  const matchById = new Map(scored.map(item => [item.row.id, item]))
  const matches = new Map<string, Ranked[]>()
  for (const item of scored) {
    const same = matches.get(item.group) ?? []
    same.push(item)
    matches.set(item.group, same)
  }
  const groups = (() => {
    if (!term && !scope) {
      if (state.stage === 'new') return [pages && { ...pages, label: 'Go to' }, { ...commands, rows: starter }].filter(isFilled)
      return [
        pageActions, { id: 'recent', label: 'Recent', rows: recentRows }, { id: 'drafts', label: 'Your drafts', rows: drafts },
        pages && { ...pages, label: 'Go to' }, commands,
      ].filter(isFilled)
    }
    const ordered = [...candidates].sort((a, b) => {
      const aRecord = a.kind === 'record' || a.kind === 'people'
      const bRecord = b.kind === 'record' || b.kind === 'people'
      return aRecord && bRecord ? Number(b.id === preferred) - Number(a.id === preferred) : 0
    })
    const shown: Group[] = exact ? [{ id: 'exact', label: 'Best match', rows: [exact.row] }] : []
    for (const group of ordered) {
      const rows = term
        ? (matches.get(group.id) ?? []).filter(item => item !== exact).sort(scoreSort).map(item => item.row)
        : group.rows
      if (!rows.length) continue
      if (rows.length <= five || expanded.includes(group.id)) {
        shown.push({ ...group, rows })
        continue
      }
      const all: Result = {
        id: 'all-' + group.id, label: 'Show all ' + rows.length, icon: 'arrowR',
        ...(group.all && term ? { to: group.all(term) } : { run: () => setExpanded(current => [...current, group.id]) }),
      }
      shown.push({ ...group, rows: [...rows.slice(0, five), all] })
    }
    return shown
  })()
  const failed = Boolean(term && !groups.length)
  const ask: Result = {
    id: 'ask', label: 'Ask Raya: ' + term, icon: 'ai-mark',
    run: () => { close(); onNavigate('/chat/' + send(term, undefined, undefined, { mode: 'ask' })) },
  }
  const helpRow: Result = { id: 'help', label: 'Search help', icon: 'help', run: () => setHelp(true) }
  const createRow: Result = { id: 'create', label: 'Create deal “' + term + '”', icon: 'add', run: () => setDealName(term) }
  const clearRow: Result = { id: 'clear-scope', label: 'Search all of Raya', icon: 'search', run: () => changeScope('') }
  const fallbackRows = [
    ...(!scope ? [ask] : []),
    ...(failed && !scope && canCreateDeal ? [createRow] : []),
    ...(failed && scope ? [clearRow] : []),
    ...(failed ? [helpRow] : []),
  ]
  if (term && fallbackRows.length) {
    const suggestions = { id: 'ask', label: '', rows: fallbackRows }
    if (!failed && naturalQuestion(term)) groups.unshift(suggestions)
    else groups.push(suggestions)
  }

  function isFilled(group: Group | undefined): group is Group {
    return Boolean(group?.rows.length)
  }

  function close() {
    session.current = { query, scope, closedAt: Date.now() }
    setHelp(false)
    setDealName(null)
    onClose()
  }

  function resetSelection() {
    setActive('')
    setExpanded([])
  }

  function changeScope(value: string) {
    setScope(value)
    resetSelection()
    input.current?.focus()
  }

  function changeQuery(value: string) {
    const prefix = value[0] as Prefix
    if (!scope && prefixes.includes(prefix)) {
      changeScope(prefix)
      setQuery(value.slice(1).trimStart())
    } else {
      setQuery(value)
      resetSelection()
    }
  }

  function select(row: Result, mode: Mode = 'page') {
    if (row.run) {
      row.run()
      return
    }
    if (!row.to) return
    const to = row.to
    remember(to)
    close()
    if (mode === 'tab') {
      const url = new URL(window.location.href)
      url.hash = to
      window.open(url.href, '_blank', 'noopener,noreferrer')
    } else if (mode === 'peek' && row.peek && onPeek) {
      onPeek(to, ...row.peek)
    } else {
      onNavigate(to)
    }
  }

  function handleKeys(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.target !== input.current) return
    if (event.key === 'Backspace' && !query && scope) {
      event.preventDefault()
      changeScope('')
      return
    }
    const group = groups.find(candidate => candidate.rows.some(row => row.id === active)) ?? groups[0]
    const first = group?.rows.find(row => row.id === active) ?? group?.rows[0]
    const groupId = group?.id === 'exact' ? exact?.group : group?.id
    if (event.key === 'Tab' && !event.shiftKey && !scope && groupId && candidates.some(candidate => candidate.id === groupId)) {
      event.preventDefault()
      changeScope(groupId)
    } else if (event.key === 'Enter' && first && (event.metaKey || event.ctrlKey || event.shiftKey)) {
      event.preventDefault()
      event.stopPropagation()
      select(first, event.metaKey || event.ctrlKey ? 'tab' : 'peek')
    }
  }

  function createDeal() {
    const name = dealName?.trim()
    if (!canCreateDeal || !name) return
    const id = newId('deal')
    createRecord(dispatch, 'deal', {
      Id: id, Name: name, StageName: STAGES[0], IsClosed: false, OwnerId: state.user.Id,
      activity: [], roles: [], risks: [], raya: {},
    })
    const to = recordPath('deal', id)
    remember(to)
    close()
    onNavigate(to)
  }

  const activeResult = groups.some(group => group.rows.some(row => row.id === active)) ? active : groups[0]?.rows[0]?.id
  const prefix = prefixes.find(value => value === scope)
  const scopeLabel = prefix ? prefixInfo[prefix].label : candidates.find(group => group.id === scope)?.label
  const showSearch = !help && dealName === null

  return (
    <Dialog open={open} onOpenChange={next => { if (!next) close() }}>
      <DialogContent
        aria-label="Search Raya"
        data-raya-command-palette=""
        onOpenAutoFocus={event => {
          event.preventDefault()
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          const saved = session.current
          setQuery(Date.now() - saved.closedAt < 30000 ? saved.query : '')
          setScope(Date.now() - saved.closedAt < 30000 ? saved.scope : '')
          setRecent(readRecent())
          resetSelection()
          input.current?.focus()
        }}
        onCloseAutoFocus={event => {
          event.preventDefault()
          if (opener.current?.isConnected) opener.current.focus()
        }}
      >
        <DialogTitle className="sr-only">Search Raya</DialogTitle>
        <DialogDescription className="sr-only">Find records, navigate to pages, or run a command.</DialogDescription>
        {showSearch ? (
          <Command data-palette-part="command" style={{ backgroundColor: 'transparent' }} label="Search Raya" loop shouldFilter={false} value={activeResult ?? ''} onValueChange={setActive}>
            <div data-palette-part="search">
              <Icon name="search" size="sm" />
              {scopeLabel && (
                <button data-palette-part="scope" type="button" onClick={() => changeScope('')} aria-label={'Clear ' + scopeLabel + ' scope'}>
                  {prefix && <span aria-hidden="true">{prefix}</span>}
                  <span>{scopeLabel}</span><Icon name="x" size="xs" />
                </button>
              )}
              <CommandInput ref={input} style={{ border: 0, boxShadow: 'none', backgroundColor: 'transparent' }} aria-label="Search" placeholder={prefix ? prefixInfo[prefix].hint : 'Search Raya'} value={query}
                onValueChange={changeQuery} onKeyDown={handleKeys} />
            </div>
            {failed && <p role="status" data-palette-part="empty">No results for “{term}”.</p>}
            <CommandList data-palette-part="list" style={{ maxHeight: 'var(--palette-results-height)' }} label="Search results">
              {groups.map(group => {
                const canScope = group.label && candidates.some(candidate => candidate.id === group.id) && !scope
                return (
                  <CommandGroup key={group.id} heading={group.label && (canScope
                    ? <button type="button" tabIndex={-1} onClick={() => changeScope(group.id)}>{group.label}</button>
                    : group.label)}>
                    {group.rows.map(row => {
                      const match = matchById.get(row.id)
                      const secondary = match && match.field > 1 ? match.text : row.detail
                      return (
                        <CommandItem key={row.id} value={row.id} onSelect={() => select(row)} data-ask={row.icon === 'ai-mark' || undefined}>
                          <span data-palette-part="icon"><Icon name={row.icon} size="sm" variant="bold" /></span>
                          <span data-palette-part="result">
                            <span>{match?.field === 0 ? marked(row.label, match.at, term.length) : row.label}</span>
                            {secondary && <small>{match && match.field > 0 ? marked(secondary, match.at, term.length) : secondary}</small>}
                          </span>
                          {row.keys && <kbd>{row.keys}</kbd>}
                          <Icon name="enter" size="xs" data-palette-part="enter" />
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>
                )
              })}
            </CommandList>
            <footer data-palette-part="footer">
              <div data-palette-part="keys" aria-hidden="true">
                <span><kbd>↑</kbd><kbd>↓</kbd> Move</span><span><kbd>Enter</kbd> Open</span>
                {onPeek && <span><kbd>Shift</kbd><kbd>Enter</kbd> Peek</span>}
              </div>
              <div data-palette-part="prefixes" aria-label="Search scopes">
                {prefixes.map(value => (
                  <button key={value} type="button" aria-label={prefixInfo[value].hint} aria-pressed={scope === value} onClick={() => changeScope(scope === value ? '' : value)}>
                    <kbd>{value}</kbd> {prefixInfo[value].label}
                  </button>
                ))}
              </div>
            </footer>
          </Command>
        ) : (
          <div data-palette-part="detail">
            {help ? <>
              <h2>Search help</h2>
              <ul>{prefixes.map(value => <li key={value}><kbd>{value}</kbd> {prefixInfo[value].hint}</li>)}</ul>
              <p>Use the arrow keys to move and Enter to open. Press Tab to scope to the highlighted group.</p>
              <Button variant="outline" onClick={() => { setHelp(false); requestAnimationFrame(() => input.current?.focus()) }}>Back to search</Button>
            </> : (
              <form onSubmit={event => { event.preventDefault(); createDeal() }}>
                <h2>Create deal</h2>
                <label htmlFor="palette-deal-name">Deal name</label>
                <input id="palette-deal-name" autoFocus value={dealName ?? ''} onChange={event => setDealName(event.target.value)} />
                <div data-palette-part="detail-actions">
                  <Button type="button" variant="outline" onClick={() => { setDealName(null); requestAnimationFrame(() => input.current?.focus()) }}>Back to search</Button>
                  <Button type="submit" disabled={!dealName?.trim()}>Create deal</Button>
                </div>
              </form>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default CommandPalette
