import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ComponentType, CSSProperties, KeyboardEvent, MouseEvent, ReactNode, RefObject } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import Face from '@/components/Face'
import { Icon, type IconName } from '@/components/icons'
import { CardAction, CardShell } from '@/components/patterns/card-shell'
import type { HeaderStatus } from '@/components/patterns/card-shell'
import { ConfirmDialog, PageHeader } from '@/components/patterns/page-frames'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { SectionToolbar } from '@/components/patterns/section-toolbar'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { NEEDS, TEMPLATES } from '@/data'
import { allSkills, useSkills } from '@/data/skills'
import { missingNeeds, needWord } from '@/connect'
import { allHandoffs, threadsOf } from '@/handoff'
import { agentRunLog } from '@/model'
import { useStore } from '@/store'
import { jobName, leadsFirst, teamOf, teamPath } from '@/teammates'
import { rel } from '@/time'
import { AgentActivity, agentActivityCount } from '@/features/activity/agent-activity'
import { characterFor } from '@/features/agent-characters/presets'
import { visibleJobs } from './job-access'
import { LibraryDetailSheet } from './library-detail-sheet'
import type { LibraryDetailSheetProps } from './library-detail-sheet'

const CharacterStudio = lazy(() => import('@/features/agent-characters/studio'))

type PilotTab = 'team' | 'jobs' | 'activity' | 'skills' | 'library' | 'characters'
type LegacyTab = 'jobs' | 'runs' | 'skills' | 'explore'
type Go = (path: string) => void

interface AgentsPilotProps {
  tab?: string
  legacy: ComponentType<{
    tab?: string
    embedded?: boolean
    renderTemplateSheet?: (props: LibraryDetailSheetProps) => ReactNode
    skillEntry?: { uploadOpen: boolean; onUploadClose: () => void }
  }>
  onOpenApproval?: (jobId: string) => void
  modernActivity?: boolean
}

interface SkillAction {
  trigger: RefObject<HTMLButtonElement | null>
  onUpload: () => void
}

interface Job {
  id: string
  name: string
  status: string
  needs: string[]
}

type AgentStatus = 'waiting' | 'working' | 'active' | 'done' | 'paused' | 'resting'
type Need = keyof typeof NEEDS

interface JobStatus {
  state: AgentStatus
  words: string
  need?: Need
  credits?: boolean
}

interface Agent {
  t: { id: string; name: string; role: string; lead?: boolean }
  jobs: Job[]
  statuses: JobStatus[]
  status: JobStatus
}

interface AgentRun {
  id?: string
  at: string
  output?: { headline?: string }
}

interface Store {
  state: {
    agents: Job[]
    [key: string]: unknown
  }
  route: { path: string; query: Record<string, string | undefined> }
  go: Go
  dispatch(action: Record<string, unknown>): void
  notify(message: string): void
  agentPending: Record<string, unknown>
  openConnect(request: { need: Need; reason: string }): void
  runJob(kind: string): void
}

const tabs: readonly { id: PilotTab; label: string; path: string; icon: IconName }[] = [
  { id: 'team', label: 'Agents', path: '/agents', icon: 'agents' },
  { id: 'jobs', label: 'Jobs', path: '/agents/jobs', icon: 'task' },
  { id: 'activity', label: 'Activity', path: '/agents/activity', icon: 'history' },
  { id: 'skills', label: 'Skills', path: '/agents/skills', icon: 'bolt' },
  { id: 'library', label: 'Library', path: '/agents/library', icon: 'bookOpen' },
  { id: 'characters', label: 'Characters', path: '/agents?tab=characters', icon: 'user' },
]

const legacyTabs: Record<Exclude<PilotTab, 'team' | 'characters'>, LegacyTab> = {
  jobs: 'jobs',
  activity: 'runs',
  skills: 'skills',
  library: 'explore',
}

const agentStates: Record<AgentStatus, HeaderStatus> = {
  waiting: { label: 'Needs you', tone: 'warning' },
  working: { label: 'Working', tone: 'info' },
  active: { label: 'Active', tone: 'success' },
  done: { label: 'Done', tone: 'success' },
  paused: { label: 'Paused' },
  resting: { label: 'Active' },
}

function activeTab(tab: string | undefined, section: string | undefined): PilotTab {
  if (tab === 'characters') return 'characters'
  if ((tab === 'marketplace' || tab === 'library') && section === 'skills') return 'skills'
  if (tab === 'runs' || tab === 'activity') return 'activity'
  if (tab === 'marketplace' || tab === 'explore' || tab === 'templates' || tab === 'library') return 'library'
  if (tab === 'jobs' || tab === 'skills') return tab
  return 'team'
}

function navigate(event: MouseEvent<HTMLAnchorElement>, go: Go, to: string) {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  go(to)
}

function latestRuns(state: Store['state'], agent: Agent) {
  return agent.jobs.flatMap(job => (agentRunLog(state, job.id) as AgentRun[]).slice(0, 1).map(run => ({ run, job })))
    .sort((a, b) => Date.parse(b.run.at) - Date.parse(a.run.at))
}

function CreateMenu({ store, skill }: { store: Store; skill?: SkillAction }) {
  const [open, setOpen] = useState(false)
  const jobTrigger = useRef<HTMLButtonElement>(null)
  const openingUpload = useRef(false)
  const trigger = skill?.trigger ?? jobTrigger
  const { go, runJob } = store
  const path = skill ? '/skills/new' : '/agents/new'
  const label = skill ? 'New skill' : 'New job'
  const shortcutOpensMenu = !skill
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'n' || event.repeat || event.ctrlKey || event.metaKey || event.altKey
        || event.defaultPrevented || event.isComposing
        || (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]'))
        || [...document.querySelectorAll('[aria-modal="true"], [role="menu"]')].some(popup =>
          popup.getAttribute('data-state') !== 'closed' && popup.getClientRects().length)) return
      event.preventDefault()
      if (!shortcutOpensMenu) go(path)
      else {
        const button = trigger.current
        requestAnimationFrame(() => {
          if (!button?.isConnected) return
          button.focus()
          setOpen(true)
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, path, shortcutOpensMenu, trigger])

  return <div data-agents-create-split={skill ? 'skill' : 'job'} role="group" aria-label={skill ? 'Create a skill' : 'Create a job'}>
    <Button asChild variant="solid" data-agents-create-action="primary">
      <a href={'#' + path} onClick={event => navigate(event, go, path)} aria-keyshortcuts={skill ? 'N' : undefined}>
        <Icon name="add" size="sm" />{label}
      </a>
    </Button>
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="solid" size="icon" ref={trigger} data-agents-create-action="options"
          aria-label={`${label} options`} aria-keyshortcuts={shortcutOpensMenu ? 'N' : undefined}><Icon name="chev" size="sm" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onCloseAutoFocus={event => {
        if (!openingUpload.current) return
        event.preventDefault()
        openingUpload.current = false
      }}>
        {skill ? <DropdownMenuItem onSelect={() => { openingUpload.current = true; skill.onUpload() }}>
          <Icon name="upload" variant="bulk" />Upload a skill file
        </DropdownMenuItem> : <>
          <DropdownMenuItem onSelect={() => go('/agents/library')}><Icon name="agent" variant="bulk" />From the library</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => go('/agents/new?kind=inbound')}><Icon name="mail" variant="bulk" />Inbound job</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem data-menu-ai="" onSelect={() => runJob('outbound')}>
            <Icon name="spark" variant="bulk" /><span>Run an outbound job in chat</span>
          </DropdownMenuItem>
        </>}
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
}

function AgentsHeader({ store, tab, count, skill }: { store: Store; tab: PilotTab; count: number; skill?: SkillAction }) {
  const threadCount = threadsOf(store.state).length
  return <div data-agents-header="" data-page-masthead="">
    <PageHeader icon="agents" variant="section" title={tab === 'characters' ? 'Character studio' : 'Agents'} count={tab === 'characters' ? undefined : count || undefined} data-agents-title="" />
    {tab !== 'characters' && <div data-agents-header-actions="">
      {/* 1 or 2 actions, so they are tonal buttons, not a ⋯ menu (the PageHeader rule). */}
      {threadCount > 0 && <Button asChild variant="tonal" theme="neutral">
        <a href="#/chats" onClick={event => navigate(event, store.go, '/chats')}><Icon name="threads" size="sm" />All threads</a>
      </Button>}
      <Button asChild variant="tonal" theme="neutral">
        <a href="#/team-thread/new" onClick={event => navigate(event, store.go, '/team-thread/new')}><Icon name="people" size="sm" />New team thread</a>
      </Button>
      <CreateMenu key={tab} store={store} skill={skill} />
    </div>}
  </div>
}

function AgentCard({ agent, store, onOpenApproval, active, onFocus }: {
  agent: Agent; store: Store; onOpenApproval?: (jobId: string) => void; active: boolean; onFocus(): void
}) {
  const { t, jobs, statuses, status } = agent
  const { state, go, dispatch, notify, openConnect, agentPending } = store
  const [remove, setRemove] = useState(false)
  const moreButton = useRef<HTMLButtonElement>(null)
  const home = teamPath(t.id)
  const recent = latestRuns(state, agent)[0]
  const approval = jobs.find((_, index) => statuses[index].state === 'waiting' && !statuses[index].need && !statuses[index].credits)
  const requires = !approval && jobs.find((_, index) => statuses[index].need)
  const need = requires ? missingNeeds(state, requires.needs)[0] as Need | undefined : undefined
  const working = jobs.find(job => agentPending[job.id])
  const anyRunning = jobs.some(job => job.status === 'running')
  const line = working ? `Running ${jobName(working)} now.`
    : approval ? statuses[jobs.indexOf(approval)].words : recent?.run.output?.headline || jobs.map(jobName).join(', ')
  const result = line.charAt(0).toUpperCase() + line.slice(1)
  const action = approval
    ? <CardAction label="Approve" icon="check"
      onClick={() => onOpenApproval ? onOpenApproval(approval.id) : go(home + '?job=' + encodeURIComponent(approval.id) + '&approve=1')} />
    : need && requires && <CardAction label={`Connect ${NEEDS[need].label}`} icon="connector"
      onClick={() => openConnect({ need, reason: `${t.name} needs your ${needWord(need)} for ${jobName(requires)}.` })} />

  return (
    <article data-agents-card="" data-agent-state={status.state}
      style={{ '--agent-tone': characterFor(t.id).color } as CSSProperties}>
      <CardShell title={<a href={'#' + home} onClick={event => navigate(event, go, home)} data-agents-card-link=""
        tabIndex={active ? 0 : -1} onFocus={onFocus}>{t.name}</a>}
        facts={[{ key: 'role', text: t.role }]} status={agentStates[status.state]}
        lead={<Face teammate={t} size={32} state={status.state} words={status.words} title={false} />}
        headerActions={<DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" variant="ghost" theme="neutral" size="icon-sm" ref={moreButton}
            aria-label={`More actions for ${t.name}`}><Icon name="more" variant="bold" size="sm" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => {
              jobs.forEach(job => dispatch({ type: 'agentUpdate', id: job.id, patch: { status: anyRunning ? 'paused' : 'running' } }))
              notify(anyRunning ? `${t.name} is paused` : `${t.name} is back on`)
            }}><Icon name={anyRunning ? 'pause' : 'play'} variant="bulk" />{anyRunning ? 'Pause' : 'Resume'}</DropdownMenuItem>
            {jobs.map(job => <DropdownMenuItem key={job.id} onSelect={() => go('/agents/a/' + job.id + '/settings')}>
              <Icon name="settings" variant="bulk" />{jobs.length === 1 ? 'Settings' : `Settings for ${jobName(job)}`}
            </DropdownMenuItem>)}
            <DropdownMenuItem onSelect={() => go('/agents?tab=characters&character=' + encodeURIComponent(t.id))}>
              <Icon name="edit" variant="bulk" />Edit appearance
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" style={{ '--destructive': 'var(--destructive-soft-foreground)' } as CSSProperties}
              onSelect={() => setRemove(true)}><Icon name="trash" variant="bulk" />Remove agent</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>}
        footerMeta={<>
          <span data-agents-job-tag=""><Icon name="task" size="xs" />{jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}</span>
          {recent?.run.at && <time dateTime={recent.run.at}>Last run {rel(recent.run.at)}</time>}
        </>}
        secondaryAction={action || undefined}>
        <p data-agents-card-summary="">{result}</p>
      </CardShell>
      {remove && <ConfirmDialog open onOpenChange={setRemove} tone="error" icon="trash" title={`Remove ${t.name}?`}
        description={`${t.name} will stop ${jobs.map(jobName).join(', ')} and leave your team. Drafts already in the Inbox stay there.`}
        returnFocusRef={moreButton}
        primary={{ label: 'Remove agent', variant: 'destructive', onSelect: () => {
          jobs.forEach(job => dispatch({ type: 'agentDelete', id: job.id }))
          notify(`${t.name} left your team`)
        } }} />}
    </article>
  )
}

function StartEmpty({ kind, go }: { kind: 'agents' | 'runs'; go: Go }) {
  const team = kind === 'agents'
  return <Empty data-agents-empty="" className="items-start border-none p-0 text-left md:p-0">
    <EmptyHeader className="items-start text-left">
      <EmptyMedia variant="icon"><Icon name={team ? 'agent' : 'history'} variant="bold" /></EmptyMedia>
      <EmptyTitle>{team ? 'No agents yet' : 'No runs yet'}</EmptyTitle>
      <EmptyDescription>{team ? 'Choose an agent to give the team its first job.' : 'Completed runs appear here with their results.'}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent className="items-start"><Button variant="tonal" onClick={() => go('/agents/library')}>Open the library</Button></EmptyContent>
  </Empty>
}

function Collection({ agents, store, onOpenApproval }: { agents: readonly Agent[]; store: Store; onOpenApproval?: (jobId: string) => void }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState('')
  const grid = useRef<HTMLDivElement>(null)
  const words = query.trim().toLowerCase()
  const matches = words ? agents.filter(agent => [agent.t.name, agent.t.role, ...agent.jobs.map(jobName)].some(label => label.toLowerCase().includes(words))) : agents
  const items = [...matches.map(agent => agent.t.id), 'hire']
  const current = items.includes(active) ? active : items[0]
  const recent = agents.flatMap(agent => latestRuns(store.state, agent).map(entry => ({ ...entry, t: agent.t })))
    .sort((a, b) => Date.parse(b.run.at) - Date.parse(a.run.at)).slice(0, 4)
  const hirePath = '/agents/library'

  function onGridKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Home', 'End', '.'].includes(event.key) || !grid.current) return
    const links = Array.from(grid.current.querySelectorAll<HTMLAnchorElement>('[data-agents-card-link]'))
    const index = links.indexOf(event.target as HTMLAnchorElement)
    if (index < 0) return
    if (event.key === '.') {
      const menu = links[index].closest('[data-agents-card]')?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')
      if (menu) {
        event.preventDefault()
        menu.focus()
        menu.click()
      }
      return
    }
    const count = getComputedStyle(grid.current).gridTemplateColumns.split(' ').length
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: count, ArrowUp: -count }
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : Math.max(0, Math.min(links.length - 1, index + offsets[event.key]))
    event.preventDefault()
    links[next]?.focus()
  }

  if (!agents.length) return <StartEmpty kind="agents" go={store.go} />

  return <>
    {agents.length > 8 && <SectionToolbar search={{ label: 'Search agents', value: query, onChange: setQuery }} />}
    <div data-agents-collection="">
      <div data-agents-grid="" ref={grid} onKeyDown={onGridKey} aria-label="Your agents" role="group">
        {matches.map(agent => <AgentCard key={agent.t.id} agent={agent} store={store} onOpenApproval={onOpenApproval}
          active={current === agent.t.id} onFocus={() => setActive(agent.t.id)} />)}
        {!matches.length && <p role="status">No agents match “{query.trim()}”.</p>}
        <a href={'#' + hirePath} data-agents-add="" data-agents-card-link="" onClick={event => navigate(event, store.go, hirePath)}
          tabIndex={current === 'hire' ? 0 : -1} onFocus={() => setActive('hire')}>
          <span data-agents-add-icon=""><Icon name="plus" size="md" /></span>
          <span>Hire an agent</span>
        </a>
      </div>
      {recent.length > 0 && <aside data-agents-activity="" aria-label="Recent agent activity">
        <CardShell title="Recent activity">
          <ul>
            {recent.map(({ run, job, t }) => {
              const path = teamPath(t.id) + '?job=' + encodeURIComponent(job.id) + (run.id ? '&run=' + encodeURIComponent(run.id) : '')
              return <li key={job.id + run.at}>
                <a href={'#' + path} onClick={event => navigate(event, store.go, path)}>
                  <span data-agents-recent-name="">{t.name}</span><time dateTime={run.at}>{rel(run.at)}</time>
                  {run.output?.headline && <span data-agents-recent-line="">{run.output.headline}</span>}
                </a>
              </li>
            })}
          </ul>
        </CardShell>
      </aside>}
    </div>
  </>
}

export function AgentsPilot({ tab, legacy: LegacyAgents, onOpenApproval, modernActivity = false }: AgentsPilotProps) {
  const store = useStore() as unknown as Store
  const skillState = useSkills()
  const selected = activeTab(store.route.query.tab === 'characters' ? 'characters' : tab, store.route.query.sec)
  const [skillUploadOpen, setSkillUploadOpen] = useState(false)
  const skillTrigger = useRef<HTMLButtonElement>(null)
  const isSkills = selected === 'skills'
  const tabStrip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const strip = tabStrip.current
    const current = strip?.querySelector('[aria-selected="true"]')
    if (!strip || !current || strip.scrollWidth <= strip.clientWidth) return
    const bounds = strip.getBoundingClientRect()
    const active = current.getBoundingClientRect()
    const inset = parseFloat(getComputedStyle(strip).paddingInlineStart)
    const overflowEnd = active.right - bounds.right + inset
    const overflowStart = active.left - bounds.left - inset
    if (overflowEnd > 0) strip.scrollBy(overflowEnd, 0)
    else if (overflowStart < 0) strip.scrollBy(overflowStart, 0)
  }, [selected])
  function closeSkillUpload() {
    setSkillUploadOpen(false)
    requestAnimationFrame(() => skillTrigger.current?.focus({ preventScroll: true }))
  }
  const jobs = visibleJobs(store.state) as Job[]
  const agents = leadsFirst(teamOf({ ...store.state, agents: jobs }, store.agentPending)) as Agent[]
  const counts: Record<PilotTab, number> = {
    team: agents.length,
    jobs: jobs.length,
    activity: modernActivity ? agentActivityCount(store.state)
      : jobs.reduce((total, job) => total + agentRunLog(store.state, job.id).length, 0) + allHandoffs(store.state).length,
    skills: allSkills(skillState).length,
    library: TEMPLATES.length,
    characters: 0,
  }

  return <section data-agents-pilot="" data-agents-tab={selected}>
    <AgentsHeader store={store} tab={selected} count={counts.team}
      skill={isSkills ? { trigger: skillTrigger, onUpload: () => setSkillUploadOpen(true) } : undefined} />
    <Tabs data-agents-sections="" value={selected} onValueChange={value => {
      const next = tabs.find(item => item.id === value)
      if (next) store.go(next.path)
    }} activationMode="manual">
      <TabsPrimitive.List ref={tabStrip} data-agents-tabs="" data-workspace-tabs="" aria-label="Agents sections">
        {tabs.map(item => <TabsPrimitive.Trigger data-agents-tab-trigger="" key={item.id} value={item.id}>
          <Icon name={item.icon} size="sm" variant={item.id === selected ? 'bulk' : 'linear'} />
          <span>{item.label}</span>{counts[item.id] > 0 && <span data-agents-tab-count="">{counts[item.id]}</span>}
        </TabsPrimitive.Trigger>)}
      </TabsPrimitive.List>
      <div data-agents-content="">
        {tabs.map(item => <TabsContent key={item.id} value={item.id}>
          {item.id === selected && (selected === 'team' ? <Collection agents={agents} store={store} onOpenApproval={onOpenApproval} />
            : selected === 'characters' ? <Suspense fallback={<p role="status">Loading character studio…</p>}>
              <CharacterStudio initialId={store.route.query.character} />
            </Suspense>
            : selected === 'activity' && modernActivity ? <AgentActivity />
            : selected === 'activity' && counts.activity === 0 ? <StartEmpty kind="runs" go={store.go} />
            : <>
              <div data-agents-legacy={selected}><LegacyAgents tab={legacyTabs[selected]} embedded
                skillEntry={isSkills ? { uploadOpen: skillUploadOpen, onUploadClose: closeSkillUpload } : undefined}
                renderTemplateSheet={props => <LibraryDetailSheet {...props} />} /></div>
            </>)}
        </TabsContent>)}
      </div>
    </Tabs>
  </section>
}

export default AgentsPilot
