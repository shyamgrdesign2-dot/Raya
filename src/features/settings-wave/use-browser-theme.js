import { useSyncExternalStore } from 'react'
import { getTheme } from '@/theme'

function subscribe(onChange) {
  window.addEventListener('raya:appearance', onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener('raya:appearance', onChange)
    window.removeEventListener('storage', onChange)
  }
}

export function useBrowserTheme() {
  return useSyncExternalStore(subscribe, getTheme, () => 'system')
}
