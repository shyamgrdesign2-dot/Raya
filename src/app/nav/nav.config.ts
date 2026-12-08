import type { IconName } from '@/components/icons'

type Group = 'workspace' | 'records' | 'raya' | 'threads' | 'footer'

export interface NavItem {
  id: string
  label: string
  icon: IconName
  href: string
  group: Group
  match?: readonly string[]
  keys?: string
  badge?: number
  attention?: boolean
}

const fixedNavigation = [
  { id: 'home', label: 'Home', icon: 'home', href: '/home', group: 'workspace', match: ['/', '/welcome', '/today', '/brief', '/get-started'], keys: 'G H' },
  // Apps (8 Dec 2026): the PRD's name for Artifacts (docs/prd/apps.md, "was Artifacts"); top of the sidebar like the live build.
  { id: 'artifacts', label: 'Apps', icon: 'apps', href: '/apps', group: 'workspace', match: ['/artifacts', '/reports', '/dashboards'], keys: 'G R' },
  { id: 'inbox', label: 'Inbox', icon: 'inbox', href: '/inbox', group: 'workspace', match: ['/review', '/activity', '/for-review'], keys: 'G I' },
  { id: 'deals', label: 'Deals', icon: 'deal', href: '/pipeline', group: 'records', match: ['/deals', '/opportunities', '/crm/deals', '/pipeline-review'], keys: 'G D' },
  { id: 'companies', label: 'Companies', icon: 'company', href: '/accounts', group: 'records', match: ['/companies', '/crm/companies', '/customers', '/crm/renewals'], keys: 'G C' },
  { id: 'people', label: 'People', icon: 'person', href: '/accounts?tab=people', group: 'records', match: ['/people', '/contacts', '/crm/people', '/crm/contacts'], keys: 'G P' },
  { id: 'leads', label: 'Leads', icon: 'personAdd', href: '/accounts?tab=leads', group: 'records', match: ['/crm/leads'] },
  { id: 'events', label: 'Events', icon: 'calendar', href: '/events', group: 'records', match: ['/crm/events', '/crm/attendance'], keys: 'G E' },
  // Meetings as its own record item (8 Dec 2026, the live build's sidebar), no longer folded under Events.
  { id: 'meetings', label: 'Meetings', icon: 'meet', href: '/meetings', group: 'records', match: ['/accounts?tab=meetings', '/crm/meetings', '/calls'], keys: 'G M' },
  { id: 'agents', label: 'Agents', icon: 'agent', href: '/agents', group: 'raya', match: ['/team', '/skills', '/brief/agents'], keys: 'G A' },
  { id: 'automations', label: 'Automations', icon: 'flow', href: '/automations', group: 'raya', match: ['/journeys', '/plays', '/sequences', '/signals', '/tasks', '/agents/new/custom'], keys: 'G U' },
  { id: 'knowledge', label: 'Knowledge', icon: 'knowledge', href: '/knowledge', group: 'raya', match: ['/files', '/vault'], keys: 'G K' },
  { id: 'connectors', label: 'Connectors', icon: 'connector', href: '/connectors', group: 'raya', match: [], keys: 'G O' },
  { id: 'threads', label: 'All threads', icon: 'chat', href: '/chats', group: 'threads', match: ['/chat', '/team-thread'] },
  { id: 'settings', label: 'Settings', icon: 'settings', href: '/settings', group: 'footer', match: ['/preferences'], keys: 'G ,' },
] as const satisfies readonly NavItem[]

export interface NavContext {
  needsAttention?: number
  waitingAgents?: number
  leads?: boolean
  tasksUnderHome?: boolean
  meetingsUnderHome?: boolean
  canonicalThreads?: boolean
  customRecords?: readonly Pick<NavItem, 'id' | 'label' | 'href' | 'icon'>[]
  recentThreads?: readonly Pick<NavItem, 'id' | 'label' | 'href'>[]
}

export function buildNav(context: NavContext = {}) {
  const append = (group: Group): NavItem[] => {
    if (group === 'records') return (context.customRecords ?? []).map(item => ({ ...item, group }))
    if (group === 'threads') return (context.recentThreads ?? []).slice(0, 8).map(item => ({ ...item, icon: 'chat', group }))
    return []
  }

  const result: NavItem[] = []
  for (const item of fixedNavigation) {
    if (item.id === 'leads' && context.leads === false) continue
    if (item.id === 'meetings' && context.meetingsUnderHome) continue
    if (item.id === 'threads') result.push(...append('threads'))
    const badge = item.id === 'inbox' ? context.needsAttention : item.id === 'agents' ? context.waitingAgents : undefined
    let match: readonly string[] = item.match
    let href: string = item.href
    if (item.id === 'home') {
      match = [...match, ...(context.tasksUnderHome ? ['/tasks', '/upnext'] : []),
        ...(context.meetingsUnderHome ? ['/meetings', '/accounts?tab=meetings', '/calls', '/crm/meetings'] : [])]
    }
    if (item.id === 'automations' && context.tasksUnderHome) match = match.filter(path => path !== '/tasks')
    if (item.id === 'threads' && context.canonicalThreads) {
      href = '/threads'
      match = [...match, '/chats']
    }
    result.push({ ...item, href, badge, match })
    if (item.id === (context.meetingsUnderHome ? 'events' : 'meetings')) result.push(...append('records'))
  }
  return result
}

function matchLength(path: string, query: URLSearchParams, candidate: string) {
  const [prefix, rawQuery] = candidate.split('?')
  if (prefix === '/' ? path !== '/' : path !== prefix && !path.startsWith(prefix + '/')) return 0
  if (rawQuery && !Array.from(new URLSearchParams(rawQuery)).every(([key, value]) => query.get(key) === value)) return 0
  return candidate.length
}

export function resolveActiveNav(path: string, nav: readonly NavItem[]) {
  const [pathname, search] = path.replace(/^#/, '').split('?')
  const normalized = pathname.replace(/\/$/, '') || '/'
  const query = new URLSearchParams(search)
  let selected: NavItem | undefined
  let best = 0
  for (const item of nav) {
    for (const candidate of [item.href, ...(item.match ?? [])]) {
      const length = matchLength(normalized, query, candidate)
      if (length > best) {
        selected = item
        best = length
      }
    }
  }
  return selected
}
