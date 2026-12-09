/* Projects (9 Dec 2026, docs/chat-first-shell-plan.md): Claude-style projects. A project groups threads under shared instructions,
   e.g. "Q1 enterprise push". Header with New project, search, sort, a card grid; creation asks two questions, like Claude. */
import { useMemo, useState } from 'react'
import { FolderClosed, MoreHorizontal, Plus, Search } from '@/components/icons'
import { useStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogBody, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import './projects-page.css'

export interface Project { id: string; name: string; goal?: string; updatedAt: number; threadIds: string[] }

function ago(at: number) {
  const minutes = Math.round((Date.now() - at) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

export function ProjectsPage() {
  const { state, dispatch, notify } = useStore() as unknown as { state: { projects?: Project[] }; dispatch: (action: object) => void; notify?: (text: string) => void }
  const projects: Project[] = Array.isArray(state.projects) ? state.projects : []
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'recent' | 'name'>('recent')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')

  const shown = useMemo(() => projects
    .filter(project => (project.name + ' ' + (project.goal ?? '')).toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : b.updatedAt - a.updatedAt), [projects, query, sort])

  const create = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    const project: Project = { id: 'p' + Date.now().toString(36), name: trimmed, goal: goal.trim() || undefined, updatedAt: Date.now(), threadIds: [] }
    dispatch({ type: 'set', key: 'projects', value: [project, ...projects] })
    notify?.(`${trimmed} is ready`)
    setCreating(false); setName(''); setGoal('')
  }

  return <div data-projects="">
    <header data-projects-head="">
      <h1>Projects</h1>
      <span data-projects-spacer="" />
      {/* Sort is rarely changed (9 Dec 2026, client): it sits in ⋯, not in view. */}
      {projects.length > 1 && <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Sort projects"><MoreHorizontal aria-hidden="true" /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Sort by</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={sort} onValueChange={value => setSort(value as 'recent' | 'name')}>
            <DropdownMenuRadioItem value="recent">Recent activity</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>}
      {/* One solid primary action (9 Dec 2026, client: "not tonal"); with no projects the empty state carries it instead. */}
      {projects.length > 0 && <Button type="button" onClick={() => setCreating(true)}><Plus aria-hidden="true" />New project</Button>}
    </header>

    {projects.length > 0 && <div data-projects-tools="">
      <label data-projects-search="">
        <Search aria-hidden="true" />
        <input type="search" placeholder="Search projects" value={query} onChange={event => setQuery(event.target.value)} aria-label="Search projects" />
      </label>
    </div>}

    {projects.length === 0 ? <div data-projects-empty="">
      <FolderClosed aria-hidden="true" />
      <h2>Keep related threads together</h2>
      <p>A project holds threads, files and instructions for one goal, like a quarter's enterprise push or a key account.</p>
      <Button type="button" onClick={() => setCreating(true)}><Plus aria-hidden="true" />New project</Button>
    </div> : shown.length === 0 ? <p data-projects-none="">No projects match “{query}”.</p> : <ul data-projects-grid="">
      {shown.map(project => <li key={project.id}>
        <a href={'#/projects/' + project.id} data-project-card="">
          <FolderClosed aria-hidden="true" data-project-icon="" />
          <span data-project-text=""><strong>{project.name}</strong>
          {project.goal && <span data-project-goal="">{project.goal}</span>}</span>
          <span data-project-meta="">{project.threadIds.length} {project.threadIds.length === 1 ? 'thread' : 'threads'} · Updated {ago(project.updatedAt)}</span>
        </a>
      </li>)}
    </ul>}

    <Dialog open={creating} onOpenChange={setCreating}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a project</DialogTitle>
          <DialogDescription>Threads in a project share its instructions and files.</DialogDescription>
        </DialogHeader>
        <form data-projects-form="" onSubmit={event => { event.preventDefault(); create() }}>
          {/* Fields sit in the dialog body so they get its padding (9 Dec 2026, client: "popups break without padding"). */}
          <DialogBody data-projects-fields="">
          <label>
            <span>What are you working on?</span>
            <Input autoFocus value={name} onChange={event => setName(event.target.value)} placeholder="Name your project" />
          </label>
          <label>
            <span>What are you trying to achieve?</span>
            <textarea value={goal} onChange={event => setGoal(event.target.value)} rows={3}
              placeholder="Describe the goal, the accounts involved, and what good looks like" />
          </label>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setCreating(false)}>Cancel</Button>
            <Button type="submit" disabled={!name.trim()}>Create project</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
}
