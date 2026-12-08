import { useCallback, useSyncExternalStore } from 'react'
import { useStore } from '@/store'
import { accessoryChoices, characterExpressions } from './presets'
import { legacyAccessoryAliases } from './upstream'
import type { CharacterAccessories, CharacterExpressionId } from './presets'

const eventName = 'raya:character-appearance'
const keyFor = (scope: string, id: string) => `raya:character:v1:${scope}:${encodeURIComponent(id)}`
export type CharacterLook = {
  accessories?: CharacterAccessories
  expression?: CharacterExpressionId
  color?: string
  eyeColor?: string
  accessoryColor?: string
}

const cache = new Map<string, { raw: string; value: CharacterLook }>()
const colorFields = ['color', 'eyeColor', 'accessoryColor'] as const
const validColor = (value: unknown) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

type ScopeStore = {
  state: {
    workspace?: { id?: string }
    user?: { Id?: string; raya?: { org?: string } }
  }
}

export function useCharacterScope() {
  const state = (useStore() as ScopeStore | null)?.state
  const workspace = state?.workspace?.id || state?.user?.raya?.org || 'raya'
  return [workspace, state?.user?.Id || 'preview'].map(value => encodeURIComponent(value)).join(':')
}

function subscribe(listener: () => void) {
  window.addEventListener(eventName, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(eventName, listener)
    window.removeEventListener('storage', listener)
  }
}

function validAccessories(input: unknown): CharacterAccessories {
  if (!input || typeof input !== 'object') return {}
  const entries = input as Record<string, unknown>
  return Object.fromEntries(accessoryChoices.flatMap(({ id, options }) => {
    const stored = entries[id]
    if (typeof stored !== 'string') return []
    const choice = legacyAccessoryAliases[stored] ?? stored
    return options.some(option => option.id === choice) || choice === 'none' ? [[id, choice]] : []
  })) as CharacterAccessories
}

export function normalizeCharacterLook(input: unknown): CharacterLook {
  if (!input || typeof input !== 'object') return {}
  const look = input as Record<string, unknown>
  const expression = characterExpressions.find(item => item.id === look.expression)?.id
  const result: CharacterLook = { accessories: validAccessories(look.accessories ?? look), expression }
  for (const field of colorFields) {
    const color = look[field]
    if (typeof color === 'string' && validColor(color)) result[field] = color.toLowerCase()
  }
  return result
}

function storedLook(key: string) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      cache.delete(key)
      return undefined
    }
    const previous = cache.get(key)
    if (previous?.raw === raw) return previous.value
    const value = normalizeCharacterLook(JSON.parse(raw))
    cache.set(key, { raw, value })
    return value
  } catch {
    return undefined
  }
}

export function useCharacterLook(id: string) {
  const key = keyFor(useCharacterScope(), id)
  const read = useCallback(() => storedLook(key), [key])
  return useSyncExternalStore(subscribe, read, () => undefined)
}

export function saveCharacterLook(scope: string, id: string, look: CharacterLook) {
  try {
    localStorage.setItem(keyFor(scope, id), JSON.stringify(normalizeCharacterLook(look)))
  } catch {
    return false
  }
  window.dispatchEvent(new Event(eventName))
  return true
}
