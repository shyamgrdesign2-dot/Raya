import { upstreamAccessoryOptions } from './upstream'
import { characterShapes } from './shapes'
import type { CharacterShape } from './shapes'

export const characterStates = [
  { id: 'idle', label: 'Idle', detail: 'At rest, with an occasional blink. The eyes follow the pointer.' },
  { id: 'thinking', label: 'Thinking', detail: 'The eyes look up to one side and drift slowly.' },
  { id: 'wink', label: 'Wink', detail: 'One eye curves closed while the other stays open.' },
  { id: 'wide', label: 'Wide eyes', detail: 'The eyes open round and the body lifts.' },
  { id: 'alert', label: 'Alert', detail: 'The face leans in with a focused look.' },
  { id: 'notification', label: 'Notification', detail: 'The eyes look up, as if something just arrived.' },
  { id: 'exclaim', label: 'Exclaim', detail: 'The body stretches with surprised, round eyes.' },
  { id: 'writing', label: 'Working', detail: 'A slight squint, eyes down on the work.' },
  { id: 'sleeping', label: 'Sleeping', detail: 'Closed lids and slow breathing.' },
  { id: 'egg', label: 'Stretch', detail: 'The same silhouette stretches upward.' },
  { id: 'hexagon', label: 'Settle', detail: 'The silhouette settles into a broader stance.' },
  { id: 'play', label: 'Play', detail: 'Happy eyes and a light bounce.' },
  { id: 'orbit', label: 'Look around', detail: 'The eyes glance from side to side.' },
  { id: 'burst', label: 'Delight', detail: 'Happy, curved eyes as the body widens.' },
  { id: 'comet', label: 'Dash', detail: 'The body leans forward with a determined look.' },
] as const

export type CharacterStateId = typeof characterStates[number]['id']

export const characterExpressions = [
  { id: 'neutral', label: 'Neutral' },
  { id: 'attentive', label: 'Attentive' },
  { id: 'focused', label: 'Focused' },
  { id: 'surprised', label: 'Surprised' },
  { id: 'excited', label: 'Excited' },
  { id: 'happy', label: 'Happy' },
  { id: 'laughing', label: 'Laughing' },
  { id: 'angry', label: 'Angry' },
  { id: 'sad', label: 'Sad' },
  { id: 'worried', label: 'Worried' },
  { id: 'scared', label: 'Scared' },
  { id: 'suspicious', label: 'Suspicious' },
  { id: 'confused', label: 'Confused' },
  { id: 'curious', label: 'Curious' },
  { id: 'proud', label: 'Proud' },
  { id: 'smug', label: 'Smug' },
  { id: 'shy', label: 'Shy' },
  { id: 'unimpressive', label: 'Unimpressed' },
  { id: 'sleepy', label: 'Sleepy' },
  { id: 'pleading', label: 'Pleading' },
  { id: 'determined', label: 'Determined' },
  { id: 'tired', label: 'Tired' },
  { id: 'cross-eyed', label: 'Cross-eyed' },
  { id: 'content', label: 'Content' },
  { id: 'dreamy', label: 'Dreamy' },
] as const

export type CharacterExpressionId = typeof characterExpressions[number]['id']

export const accessoryChoices = upstreamAccessoryOptions

export type CharacterAccessoryCategory = typeof accessoryChoices[number]['id']
export type CharacterAccessories = Partial<Record<CharacterAccessoryCategory, string>>

export const characterEyeColor = "#1b1730"

const palette = {
  brand: ['#5b5bd6', '#2c2a7a'],
  iris: ['#b3a0f7', '#5844a3'],
  blue: ['#9ac8f5', '#285b94'],
  amber: ['#f9c077', '#a2482d'],
  mint: ['#83d8bc', '#25745c'],
  opal: ['#adcceb', '#64558f'],
  rose: ['#f6a6c9', '#9a3c70'],
  sage: ['#c3d597', '#567840'],
  apricot: ['#f5a68c', '#945347'],
  ice: ['#91d8e8', '#267084'],
  lilac: ['#d4b4ee', '#77448e'],
  gold: ['#eed578', '#966e2e'],
  jade: ['#83d6a5', '#316a40'],
  periwinkle: ['#a9b7fd', '#485990'],
} as const

type Material = keyof typeof palette

export type CharacterPreset = {
  id: string
  name: string
  role: string
  tone: Material
  color: string
  rim: string
  accessories: CharacterAccessories
  /** Optional material hues (CSS colours): key-lit side, shadow side, and a warm reflected light. */
  hues?: { from: string; mid?: string; to: string; glint?: string }
  /** Optional default eye colour (hex), used instead of the contrast-picked ink. */
  eye?: string
  /** Body silhouette (shapes.ts). Raya is the squircle; teammates get petal shapes, so each reads as its own face. */
  shape: CharacterShape
}

function preset(id: string, name: string, role: string, tone: Material, accessories: CharacterAccessories = {},
  extra: Partial<Pick<CharacterPreset, 'hues' | 'eye' | 'shape'>> = {}): CharacterPreset {
  const [color, rim] = palette[tone]
  return { id, name, role, tone, color, rim, accessories, shape: 'flower', ...extra }
}

/* Raya wears calm tones of the AI palette (8 Dec 2026 design review): a soft lavender body from the agent glow tokens, a slightly
   deeper shadow side and deep indigo eyes, so the squircle reads as a quiet face rather than a loud violet badge. */
const rayaHues = {
  from: 'color-mix(in oklab, var(--agent-glow-1, #9a82ff) 45%, white)',
  mid: 'color-mix(in oklab, var(--agent-glow-1, #9a82ff) 72%, var(--agent-glow-2, #d3a8ff))',
  to: 'color-mix(in oklab, var(--agent-glow-1, #9a82ff) 78%, var(--agent-1, #5227ff))',
  glint: 'var(--agent-glow-3, #ffc6fd)',
}

export const characterPresets = [
  preset('raya', 'Raya', 'Workspace assistant', 'brand', {}, { hues: rayaHues, eye: '#251a5c', shape: 'squircle' }),
  preset('arjun', 'Forecast Analyst', 'RevOps analyst', 'blue', { eyewear: 'round-glasses', neckwear: 'tie' }, { shape: 'clover' }),
  preset('sachin', 'Outbound Prospector', 'Outbound sales', 'amber', { hat: 'cap', neckwear: 'scarf' }, { shape: 'bloom' }),
  preset('tara', 'Inbound Responder', 'Inbound sales', 'mint', { face: 'headphones', pin: 'leaf-pin' }, { shape: 'flower' }),
  preset('vad', 'Chief of Staff', 'Team coordination', 'opal', { hat: 'fedora', neckwear: 'bow' }, { shape: 'clover' }),
  preset('gagan', 'Deal Manager', 'Account management', 'rose', { neckwear: 'tie' }, { shape: 'bloom' }),
  preset('neel', 'Meeting Coordinator', 'Calendar and follow-up', 'sage', { face: 'headphones' }, { shape: 'flower' }),
  preset('isha', 'Renewals Manager', 'Customer success', 'apricot', { pin: 'flower' }, { shape: 'clover' }),
  preset('kabir', 'Deal Desk Analyst', 'Quotes and pricing', 'ice', { eyewear: 'monocle' }, { shape: 'bloom' }),
  preset('meera', 'Demo Engineer', 'Sales engineering', 'lilac', { antenna: 'alien-antennae', eyewear: 'goggles' }, { shape: 'flower' }),
  preset('zoya', 'Collections Manager', 'Invoice follow-up', 'gold', { neckwear: 'bandana' }, { shape: 'clover' }),
  preset('rohan', 'Content Scout', 'Social listening', 'jade', { hat: 'beret', pin: 'lightning-pin' }, { shape: 'bloom' }),
  preset('naina', 'List Builder', 'Lead scoring', 'periwinkle', { antenna: 'alien-antennae', pin: 'flower' }, { shape: 'flower' }),
] as const

const presetsById = new Map(characterPresets.map(item => [item.id, item]))
const fallbackTones = (Object.keys(palette) as Material[]).filter(tone => tone !== 'brand')
const fallbackPins = ['none', 'star-pin', 'leaf-pin', 'flower']
const fallbackAntennae = ['none', 'alien-antennae', 'cat-ears', 'bear-ears']

export function characterFor(id?: string): CharacterPreset {
  const key = id?.trim().toLowerCase()
  if (!key) return characterPresets[0]
  const known = presetsById.get(key)
  if (known) return known

  let seed = 2166136261
  for (const letter of key) seed = Math.imul(seed ^ letter.codePointAt(0)!, 16777619)
  const color = fallbackTones[(seed >>> 0) % fallbackTones.length]
  const petalShapes = characterShapes.filter(shape => shape !== 'squircle')
  return preset(key, 'Agent', 'Workspace agent', color, {
    antenna: fallbackAntennae[(seed >>> 16) % fallbackAntennae.length],
    pin: fallbackPins[(seed >>> 24) % fallbackPins.length],
  }, { shape: petalShapes[(seed >>> 8) % petalShapes.length] })
}
