import { buildNav } from './nav.config.ts'

const navShortcuts = buildNav().flatMap(item => {
  if (!item.keys?.startsWith('G ')) return []
  return [{ key: item.keys.slice(2).toLowerCase(), label: item.label, href: item.href }]
})

export const goShortcuts = [
  ...navShortcuts,
  { key: 't', label: 'Tasks', href: '/tasks' },
  { key: 'm', label: 'Meetings', href: '/meetings' },
]

export function matchGoShortcut(key: string, elapsed: number) {
  if (elapsed < 0 || elapsed >= 1200) return undefined
  return goShortcuts.find(item => item.key === key.toLowerCase())
}

export function isAskShortcut(event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'repeat'>, mac: boolean) {
  if (event.repeat || event.altKey || (mac ? !event.metaKey || event.ctrlKey : !event.ctrlKey || event.metaKey)) return false
  return mac ? !event.shiftKey && event.key.toLowerCase() === 'j' : event.shiftKey && event.key === ' '
}
