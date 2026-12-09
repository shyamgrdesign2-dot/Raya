export const PAGE_FLAGS = [
  'home', 'inbox', 'agents', 'deals', 'companies', 'people', 'leads', 'events',
  'tasks', 'meetings', 'records', 'activity', 'automations', 'threads', 'knowledge',
  'artifacts', 'connectors', 'settings', 'chat', 'onboarding', 'auth', 'import',
  'journeys', 'job-settings', 'custom-records',
] as const

export type PageFlag = typeof PAGE_FLAGS[number]

const STORAGE_KEY = 'raya_ui'

function readStoredFlags(storage: Storage): string {
  try {
    return storage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function resolveFlags(search = '', stored = '') {
  const query = new URLSearchParams(search).get('ui')
  // The new UI is the default (8 Dec 2026): with no ?ui= and nothing stored, every flag is on. ?ui=legacy turns it all off.
  const raw = query ?? stored
  const all = ['shell', ...PAGE_FLAGS].join(',')
  const names = new Set((raw === '' ? all : raw).split(',').map(name => name.trim()))
  const pages = {} as Record<PageFlag, boolean>
  for (const page of PAGE_FLAGS) pages[page] = names.has(page)
  return { shell: names.has('shell'), pages } as const
}

export function getFlags() {
  if (typeof window === 'undefined') return resolveFlags()
  try {
    return resolveFlags(window.location.search, readStoredFlags(window.localStorage))
  } catch {
    return resolveFlags(window.location.search)
  }
}

export const flags = getFlags()

/* Thread shell (9 Dec 2026, docs/chat-first-shell-plan.md): the chat-first shell is the default. ?shell=legacy brings back the old
   sidebar and top bar (kept per browser), ?shell=thread returns to the new one. */
export function resolveThreadShell(search = '', stored = '') {
  const query = new URLSearchParams(search).get('shell')
  return (query ?? stored) !== 'legacy'
}

function readThreadShell() {
  if (typeof window === 'undefined') return true
  const query = new URLSearchParams(window.location.search).get('shell')
  try {
    if (query === 'legacy' || query === 'thread') window.localStorage.setItem('raya_shell', query)
    return resolveThreadShell(window.location.search, window.localStorage.getItem('raya_shell') ?? '')
  } catch {
    return resolveThreadShell(window.location.search)
  }
}

export const threadShell = readThreadShell()
