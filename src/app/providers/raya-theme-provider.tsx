import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { CSSProperties, ComponentProps, ReactNode } from 'react'
import { defaultTheme } from '@/tokens/index'
import type { ColorScheme, Density, MotionPreference, RayaTheme, ResolvedScheme } from '@/tokens/index'

const KEYS = { scheme: 'raya_theme', density: 'raya_density', motion: 'raya_motion' } as const

function read(key: string) {
  if (typeof window === 'undefined') return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function store(key: string, value: string, defaultValue: string) {
  try {
    if (value === defaultValue) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // Appearance still works for the current visit.
  }
}

function savedScheme(fallback: ColorScheme) {
  const value = read(KEYS.scheme)
  return value === 'dark' || value === 'light' ? value : fallback
}

function usePreference(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const update = () => setMatches(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

type Appearance = {
  scheme: ColorScheme
  resolvedScheme: ResolvedScheme
  density: Density
  motion: MotionPreference
  resolvedMotion: 'full' | 'reduce' | 'off'
  theme: RayaTheme
  setScheme: (value: ColorScheme) => void
  setDensity: (value: Density) => void
  setMotion: (value: MotionPreference) => void
}

const ThemeContext = createContext<Appearance | null>(null)

export function RayaThemeProvider({ theme = defaultTheme, children }: { theme?: RayaTheme; children: ReactNode }) {
  const [scheme, setRawScheme] = useState<ColorScheme>(() => savedScheme(theme.colorScheme))
  const [density, setRawDensity] = useState<Density>(() => read(KEYS.density) === 'compact' ? 'compact' : 'default')
  const [motion, setRawMotion] = useState<MotionPreference>(() => {
    const value = read(KEYS.motion)
    return value === 'reduce' || value === 'off' ? value : 'system'
  })
  const prefersDark = usePreference('(prefers-color-scheme: dark)')
  const prefersReducedMotion = usePreference('(prefers-reduced-motion: reduce)')

  useEffect(() => {
    const syncScheme = () => setRawScheme(savedScheme(theme.colorScheme))
    const syncStorage = (event: StorageEvent) => {
      if (event.key === KEYS.scheme || event.key === null) syncScheme()
      if (event.key === KEYS.density || event.key === null) setRawDensity(read(KEYS.density) === 'compact' ? 'compact' : 'default')
      if (event.key === KEYS.motion || event.key === null) {
        const value = read(KEYS.motion)
        setRawMotion(value === 'reduce' || value === 'off' ? value : 'system')
      }
    }
    window.addEventListener('raya:appearance', syncScheme)
    window.addEventListener('storage', syncStorage)
    return () => {
      window.removeEventListener('raya:appearance', syncScheme)
      window.removeEventListener('storage', syncStorage)
    }
  }, [theme.colorScheme])

  /* Keep <html data-theme> in step with the scheme whatever changed it (this tab, another tab, a reset). Legacy colours read it; when
     only the shell flipped, old text kept light-mode ink on dark cards and went invisible. */
  useEffect(() => {
    if (scheme === 'system') document.documentElement.removeAttribute('data-theme')
    else document.documentElement.dataset.theme = scheme
  }, [scheme])

  const value = useMemo<Appearance>(() => ({
    scheme,
    resolvedScheme: scheme === 'system' ? (prefersDark ? 'dark' : 'light') : scheme,
    density,
    motion,
    resolvedMotion: motion === 'system' ? (prefersReducedMotion ? 'reduce' : 'full') : motion,
    theme,
    setScheme(next) {
      setRawScheme(next)
      store(KEYS.scheme, next, 'system')
      if (next === 'system') document.documentElement.removeAttribute('data-theme')
      else document.documentElement.dataset.theme = next
    },
    setDensity(next) {
      setRawDensity(next)
      store(KEYS.density, next, 'default')
    },
    setMotion(next) {
      setRawMotion(next)
      store(KEYS.motion, next, 'system')
    },
  }), [scheme, density, motion, theme, prefersDark, prefersReducedMotion])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme requires a RayaThemeProvider.')
  return context
}

export function RayaThemeScope({ style, ...props }: ComponentProps<'div'>) {
  const { theme, resolvedScheme, density, resolvedMotion } = useTheme()
  const variables = theme[resolvedScheme] as CSSProperties
  return <div {...props} data-ui="v2" data-agent-palette={agentPalette()} data-theme={resolvedScheme} data-density={density} data-motion={resolvedMotion}
    style={{ ...variables, ...style }} />
}

/* Agent palette for review (8 Dec 2026): localStorage raya_agent_palette = "tatva", "aurora", "ember" or "pearl" swaps the agent
   colours (tokens/components.css). Anything else keeps the default "dusk". */
function agentPalette(): string | undefined {
  try {
    const value = localStorage.getItem('raya_agent_palette')
    return value === 'tatva' || value === 'aurora' || value === 'ember' || value === 'pearl' ? value : undefined
  } catch {
    return undefined
  }
}
