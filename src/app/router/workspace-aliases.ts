import { locationWith } from './surfaces.ts'

interface WorkspaceRoute {
  parts: readonly string[]
  query: Record<string, string>
}

interface WorkspaceAliases {
  decisions: boolean
  agentActivity: boolean
  automations: boolean
  threads: boolean
  shell: boolean
}

function threadListPath(view: string | undefined) {
  return view === 'loops' || view === 'archived' ? '/threads/' + view : '/threads'
}

export function workspaceAlias({ parts: [page, section, detail], query }: WorkspaceRoute, options: WorkspaceAliases) {
  if (options.decisions) {
    if (page === 'activity' && !section) return locationWith('/inbox/decided', query, {})
    if (page === 'inbox' && !section && query.tab === 'decided') return locationWith('/inbox/decided', query, { tab: null })
    if (page === 'for-review' && query.tab === 'done') return locationWith('/inbox/decided', query, { tab: null })
  }
  if (options.shell && page === 'for-review' && !section && query.tab !== 'done') {
    return locationWith('/home', query, { tab: null, inbox: 'needs' })
  }
  if (!options.shell && page === 'inbox' && section === 'decided' && !detail) return locationWith('/activity', query, { tab: null })
  if (page === 'agents' && !detail) {
    if (options.agentActivity && section === 'runs') return locationWith('/agents/activity', query, {})
    if (!options.agentActivity && section === 'activity') return locationWith('/agents/runs', query, {})
  }
  if (options.automations && page === 'signals' && !section) return locationWith('/automations/signals', query, {})
  if (!options.automations && page === 'automations' && !detail) {
    if (section === 'signals') return locationWith('/signals', query, {})
    if (section === 'templates') return locationWith('/automations', query, { group: null, templates: query.group || 'all' })
  }
  if (options.threads && !section && (page === 'chats' || page === 'team-thread')) {
    return locationWith(threadListPath(query.tab || query.view), query, { tab: null, view: null })
  }
  if (!options.threads && page === 'threads' && !detail && (!section || section === 'loops' || section === 'archived')) {
    return locationWith('/chats', query, { tab: section || null })
  }
  return null
}
