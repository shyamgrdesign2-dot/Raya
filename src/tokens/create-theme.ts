export type ColorScheme = 'light' | 'dark' | 'system'
export type ResolvedScheme = Exclude<ColorScheme, 'system'>
export type Density = 'default' | 'compact'
export type MotionPreference = 'system' | 'reduce' | 'off'
export type TokenOverrides = Partial<Record<`--${string}`, string>>

const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
type Step = typeof steps[number]
type Ramp = Record<Step, string>
type Seed = string | (Partial<Ramp> & Pick<Ramp, 500>)
type Intent = 'success' | 'warning' | 'error' | 'info'

export interface ThemeSeed {
  brand?: Seed
  accent?: Seed
  neutral?: Seed
  semantic?: Partial<Record<Intent, Seed>>
  radius?: string | number
  fonts?: { sans?: string; mono?: string }
  colorScheme?: ColorScheme
  extend?: { common?: TokenOverrides; light?: TokenOverrides; dark?: TokenOverrides }
}

export interface RayaTheme {
  colorScheme: ColorScheme
  light: TokenOverrides
  dark: TokenOverrides
}

const white = '#FFFFFF'
const darkCanvas = '#0A0A0A'
const darkSurface = '#262626'

function channels(hex: string) {
  if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex)) {
    throw new TypeError('A Raya color seed must be a three- or six-digit hex color.')
  }
  const value = hex.length === 4 ? [...hex.slice(1)].map(c => c.repeat(2)).join('') : hex.slice(1)
  return [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16))
}

function mix(from: string, to: string, weight: number) {
  const end = channels(to)
  return '#' + channels(from)
    .map((part, i) => Math.round(part + (end[i] - part) * weight).toString(16).padStart(2, '0'))
    .join('')
}

function luminance(color: string) {
  const [r, g, b] = channels(color).map(part => {
    const value = part / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const l1 = luminance(a)
  const l2 = luminance(b)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

function readable(color: string, background: string, direction: string) {
  for (let i = 0; i < 20; i++) {
    if (contrast(color, background) >= 4.5) return color
    color = mix(color, direction, 0.2)
  }
  return direction
}

function ramp(seed: Seed): Ramp {
  const overrides = typeof seed === 'string' ? { 500: seed } : seed
  const base = overrides[500]
  const weights = [0.94, 0.87, 0.72, 0.54, 0.29, 0, 0.16, 0.29, 0.44, 0.6, 0.74]
  const result = {} as Ramp
  for (const [index, step] of steps.entries()) {
    const value = overrides[step] ?? mix(base, step < 500 ? white : darkCanvas, weights[index])
    channels(value)
    result[step] = value
  }
  return result
}

function addRamp(tokens: TokenOverrides, name: string, values: Ramp) {
  for (const step of steps) tokens[`--${name}-${step}`] = values[step]
}

function useIntent(name: string, values: Ramp, mode: ResolvedScheme) {
  const dark = mode === 'dark'
  const soft = dark ? mix(values[500], darkSurface, 0.78) : values[50]
  const fill = dark ? values[600] : values[700]
  return {
    [`--${name}`]: fill,
    [`--${name}-foreground`]: contrast(fill, white) >= 4.5 ? white : '#000000',
    [`--${name}-hover`]: dark ? values[500] : values[800],
    [`--${name}-soft`]: soft,
    [`--${name}-soft-foreground`]: readable(dark ? values[200] : values[800], soft, dark ? white : darkCanvas),
    [`--${name}-solid`]: dark ? values[300] : values[700],
    [`--${name}-line`]: dark ? mix(values[500], darkSurface, 0.54) : values[200],
    [`--${name}-ring`]: dark ? values[300] : values[700],
  } as TokenOverrides
}

export function createTheme(seed: ThemeSeed = {}): RayaTheme {
  const common: TokenOverrides = {}
  const light: TokenOverrides = {}
  const dark: TokenOverrides = {}

  if (seed.brand) {
    const green = ramp(seed.brand)
    addRamp(common, 'green', green)
    for (const [tokens, mode] of [[light, 'light'], [dark, 'dark']] as const) {
      const isDark = mode === 'dark'
      const fill = readable(green[700], white, darkCanvas)
      Object.assign(tokens, {
        '--primary': fill,
        '--primary-foreground': white,
        '--primary-hover': readable(green[800], white, darkCanvas),
        '--sidebar-primary': fill,
        '--sidebar-primary-foreground': white,
        '--ring': isDark ? readable(green[300], darkSurface, white) : readable(green[700], white, darkCanvas),
        '--sidebar-ring': 'var(--ring)',
        '--brand': isDark ? green[300] : green[500],
        '--brand-solid': isDark ? green[300] : green[700],
        '--brand-fg': isDark ? readable(green[200], darkSurface, white) : readable(green[800], green[50], darkCanvas),
        '--brand-soft': isDark ? mix(green[500], darkSurface, 0.8) : green[50],
        '--brand-line': isDark ? mix(green[500], darkSurface, 0.55) : green[200],
      })
    }
  }
  if (seed.accent) {
    const accent = ramp(seed.accent)
    for (const [tokens, mode] of [[light, 'light'], [dark, 'dark']] as const) {
      const isDark = mode === 'dark'
      const surface = isDark ? darkSurface : white
      const background = isDark ? mix(accent[500], darkSurface, 0.76) : accent[50]
      const fill = readable(accent[700], white, darkCanvas)
      Object.assign(tokens, {
        '--ai-fg': readable(isDark ? accent[200] : accent[800], background, isDark ? white : darkCanvas),
        '--ai-solid': readable(isDark ? accent[300] : accent[700], surface, isDark ? white : darkCanvas),
        '--ai-fill': fill,
        '--ai-on-fill': white,
        '--ai-fill-hover': readable(accent[800], white, darkCanvas),
        '--ai-bg-subtle': background,
        '--ai-bg-subtle-hover': isDark ? mix(accent[500], darkSurface, 0.65) : accent[100],
        '--ai-border': isDark ? mix(accent[500], darkSurface, 0.53) : accent[200],
        '--ai-ring': 'var(--ai-solid)',
      })
    }
  }
  if (seed.neutral) {
    const neutral = ramp(seed.neutral)
    addRamp(common, 'neutral', neutral)
    Object.assign(light, {
      '--background': neutral[50],
      '--background-subtle': neutral[100],
      '--muted': neutral[100],
      '--selected': neutral[100],
      '--foreground': readable(neutral[800], neutral[50], darkCanvas),
      '--heading': readable(neutral[900], neutral[50], darkCanvas),
      '--border': neutral[200],
      '--border-strong': neutral[300],
      '--input': neutral[300],
    })
  }
  for (const [intent, value] of Object.entries(seed.semantic ?? {})) {
    const values = ramp(value)
    addRamp(common, intent, values)
    const name = intent === 'error' ? 'destructive' : intent
    Object.assign(light, useIntent(name, values, 'light'))
    Object.assign(dark, useIntent(name, values, 'dark'))
  }

  if (seed.radius != null) common['--raya-radius'] = typeof seed.radius === 'number' ? `${seed.radius}px` : seed.radius
  if (seed.fonts?.sans) common['--raya-font-sans'] = seed.fonts.sans
  if (seed.fonts?.mono) common['--raya-font-mono'] = seed.fonts.mono

  return {
    colorScheme: seed.colorScheme ?? 'system',
    light: { ...common, ...light, ...seed.extend?.common, ...seed.extend?.light },
    dark: { ...common, ...dark, ...seed.extend?.common, ...seed.extend?.dark },
  }
}

export const defaultTheme = createTheme()

