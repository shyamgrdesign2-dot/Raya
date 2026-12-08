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
