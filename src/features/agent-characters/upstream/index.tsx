import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import { ACCESSORY_GROUPS, ACCESSORY_OPTIONS, accessoryMarkup } from './avatar-studio-accessories.js'

export type AvatarPoint = Readonly<{ x: number; y: number }>
const originalSize = 240
const displayInset = 7.2
const displayScale = .94
const contourSteps = 160

// Equal angular samples keep each deformation aligned to the same silhouette.
function ring(sample: (angle: number) => AvatarPoint): AvatarPoint[] {
  return Array.from({ length: contourSteps }, (_, index) => sample(-Math.PI / 2 + 2 * Math.PI * index / contourSteps))
}

/* A horizontal capsule, a soft "screen face": full-radius ends joined by straight top and bottom edges. */
const capsuleHalfHeight = 32
const capsuleHalfStraight = 14

function capsule(angle: number): AvatarPoint {
  const dx = Math.cos(angle), dy = Math.sin(angle)
  const edge = Math.abs(dy) > 1e-6 ? capsuleHalfHeight / Math.abs(dy) : Infinity
  let radius = edge
  if (Math.abs(edge * dx) > capsuleHalfStraight) {
    const k = Math.sign(dx) * capsuleHalfStraight
    radius = dx * k + Math.sqrt((dx * k) ** 2 - k * k + capsuleHalfHeight ** 2)
  }
  return { x: 50 + dx * radius, y: 50 + dy * radius }
}

export const sharedBodyOutline: readonly AvatarPoint[] = ring(capsule)

export function pathFromOutline(points: readonly AvatarPoint[]): string {
  if (!points.length) return ''
  return `M ${points.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L ')} Z`
}

export const sharedBodyPath = pathFromOutline(sharedBodyOutline)

const groups = [
  { id: 'antenna', label: 'Eyes and antennas', source: 'Ears & antennae' },
  { id: 'hat', label: 'Hat and headwear', source: 'Hats & headwear' },
  { id: 'eyewear', label: 'Eyewear', source: 'Eyewear' },
  { id: 'face', label: 'Audio and face', source: 'Audio & face' },
  { id: 'neckwear', label: 'Neckwear', source: 'Neckwear' },
  { id: 'pin', label: 'Flowers and pins', source: 'Flowers & pins' },
] as const

export type AvatarAccessoryCategory = typeof groups[number]['id']

export const upstreamAccessoryOptions = groups.map(({ id, label, source }) => ({
  id,
  label,
  options: [
    { id: 'none', label: 'None' },
    ...ACCESSORY_GROUPS[source].map(id => ({
      id,
      label: ACCESSORY_OPTIONS[id as keyof typeof ACCESSORY_OPTIONS][0],
    })),
  ],
}))

const allowedAccessories = new Set(upstreamAccessoryOptions.flatMap(group => group.options.map(option => option.id)))

export const legacyAccessoryAliases: Readonly<Record<string, string>> = {
  signal: 'alien-antennae',
  radar: 'alien-antennae',
  lashes: 'none',
  round: 'round-glasses',
  headset: 'headphones',
  earbuds: 'headphones',
  freckles: 'none',
  collar: 'tie',
  sprig: 'leaf-pin',
  star: 'star-pin',
}

function originalCoordinate(normalized: number) {
  // The upstream fitting code applies the same presentation inset.
  return (normalized * originalSize / 100 - displayInset) / displayScale
}

export function upstreamAccessory(id: string, points: readonly AvatarPoint[], eyeSize = 100, spacing = 0): string {
  const accessory = Object.hasOwn(legacyAccessoryAliases, id) ? legacyAccessoryAliases[id] : id
  if (!allowedAccessories.has(accessory) || !points.length || points.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y))) return ''
  const geometry = points.map(({ x, y }) => ({ x: originalCoordinate(x), y: originalCoordinate(y) }))
  // The reviewed upstream renderer takes two geometry methods. The path placeholder never reaches markup.
  const face = { _parseHeadPoints: () => geometry, _headShape: { getAttribute: () => '' } }
  const size = Number.isFinite(eyeSize) ? Math.max(60, Math.min(125, eyeSize)) : 100
  const gap = Number.isFinite(spacing) ? Math.max(-12, Math.min(12, spacing)) : 0
  return accessoryMarkup(face, { accessory, eyeSize: size, spacing: gap })
}

const accessoryStyle = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  overflow: 'visible',
  pointerEvents: 'none',
  zIndex: 'var(--character-outfit, 3)',
  '--robot-accessory-color': 'var(--character-accessory-override, var(--character-rim))',
} as CSSProperties

export function UpstreamAccessory({ id, points, eyeSize, spacing }: {
  id: string
  points: readonly AvatarPoint[]
  eyeSize?: number
  spacing?: number
}) {
  const markup = useMemo(() => upstreamAccessory(id, points, eyeSize, spacing), [id, points, eyeSize, spacing])
  // This markup comes from the included, reviewed artwork and bounded numeric inputs.
  return markup
    ? <svg aria-hidden="true" data-upstream-accessory={id} viewBox="0 0 240 240" style={accessoryStyle} dangerouslySetInnerHTML={{ __html: markup }} />
    : null
}
