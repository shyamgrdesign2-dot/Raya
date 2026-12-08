import { useId, useRef } from 'react'
import type { CSSProperties } from 'react'
import { characterEyeColor, characterFor } from './presets'
import type { CharacterAccessories, CharacterExpressionId, CharacterPreset, CharacterStateId } from './presets'
import { pathFromOutline } from './upstream'
import type { AvatarPoint } from './upstream'
import { characterShapes, loaderShapes, shapeOutlines, swayingShapes } from './shapes'
import type { BodyShape } from './shapes'
import { useMorphedPath } from './motion'
import { useCharacterGaze } from './gaze'
import './character.css'
import './expressions.css'

type AgentCharacterProps = {
  preset?: CharacterPreset
  state?: CharacterStateId
  expression?: CharacterExpressionId
  color?: string
  eyeColor?: string
  accessoryColor?: string
  accessories?: CharacterAccessories
  size?: number
  animated?: boolean
  label?: string
  className?: string
  /** Overrides the preset's silhouette (shapes.ts), loader shapes included. */
  shape?: BodyShape
}

function shapePose(outline: readonly AvatarPoint[], width: number, height: number) {
  const points = outline.map(({ x, y }) => ({
    x: 50 + (x - 50) * width,
    y: 50 + (y - 50) * height,
  }))
  return { points, path: pathFromOutline(points) }
}

/* Per silhouette: at rest, Stretch (taller and narrower) and Settle (state id kept as 'hexagon' for saved looks: wider and lower). */
type Pose = { points: readonly AvatarPoint[]; path: string }
const shapePoses = {} as Record<BodyShape, Record<'idle' | 'egg' | 'hexagon', Pose>>
for (const shape of [...characterShapes, ...loaderShapes]) {
  const resting = shapeOutlines[shape]
  shapePoses[shape] = { idle: resting, egg: shapePose(resting.points, .93, 1.1), hexagon: shapePose(resting.points, 1.04, .9) }
}

/* The face is only eyes. Moods reshape them with lids and masks; the mouth half of each expression is kept for saved looks but not drawn. */
type Mood = 'open' | 'look' | 'scan' | 'wink' | 'wide' | 'squint' | 'down' | 'closed' | 'happy' | 'sad' | 'angry' | 'sleepy'
type Mouth = 'smile' | 'grin' | 'open' | 'small' | 'flat' | 'frown'

const stateMoods: Record<CharacterStateId, Mood> = {
  idle: 'open', thinking: 'look', wink: 'wink', wide: 'wide', alert: 'squint', notification: 'look', exclaim: 'wide',
  writing: 'down', sleeping: 'closed', egg: 'open', hexagon: 'open', play: 'happy', orbit: 'scan', burst: 'happy', comet: 'angry',
}

const expressionFaces: Record<CharacterExpressionId, [Mood, Mouth?]> = {
  neutral: ['open'], attentive: ['wide'], focused: ['squint'], surprised: ['wide', 'open'], excited: ['happy', 'grin'],
  happy: ['happy', 'smile'], laughing: ['happy', 'grin'], angry: ['angry', 'frown'], sad: ['sad', 'frown'], worried: ['sad', 'flat'],
  scared: ['wide', 'small'], suspicious: ['squint', 'flat'], confused: ['look', 'flat'], curious: ['look'], proud: ['happy'],
  smug: ['sleepy', 'smile'], shy: ['happy', 'small'], unimpressive: ['sleepy', 'flat'], sleepy: ['sleepy'], pleading: ['sad', 'small'],
  determined: ['angry', 'flat'], tired: ['sleepy', 'flat'], 'cross-eyed': ['squint', 'flat'], content: ['happy'], dreamy: ['sleepy', 'smile'],
}

/* Mirrors --character-slope in character.css, so the body gradient counter-rotates and light keeps coming from the top-left. */
const stateSlopes: Partial<Record<CharacterStateId, number>> = {
  thinking: -7, wink: 5, alert: -7, writing: 6, sleeping: -5, hexagon: -12, play: 14, orbit: -8, comet: 19,
}

/* Halftone signature: the same dot grid at three sizes, each revealed by a tighter core-shadow mask, so dots grow into the shadow. */
const halftoneLayers = [
  { radius: .45, reach: .78, opacity: .34 },
  { radius: .8, reach: .54, opacity: .42 },
  { radius: 1.15, reach: .32, opacity: .5 },
] as const

function safeColor(color?: string) {
  return color && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color) ? color : undefined
}

function luminance(color: string) {
  const hex = color.slice(1)
  const digits = hex.length === 3 ? [...hex].map(digit => digit.repeat(2)).join('') : hex
  const channels = [0, 2, 4].map(offset => parseInt(digits.slice(offset, offset + 2), 16) / 255)
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
}

export function AgentCharacter({
  preset = characterFor(), state = 'idle', expression, color, eyeColor, accessoryColor,
  size = 40, animated = false, label, className, shape,
}: AgentCharacterProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const ids = {
    tone: `${uid}-tone`, key: `${uid}-key`, warm: `${uid}-warm`, core: `${uid}-core`, clip: `${uid}-clip`,
    soft: `${uid}-soft`, rim: `${uid}-rim`, rimFade: `${uid}-rim-fade`, dots: `${uid}-dots`, dotFade: `${uid}-dot-fade`,
  }
  const slope = stateSlopes[state] ?? 0
  const silhouette = shape ?? preset.shape ?? 'squircle'
  const poses = shapePoses[silhouette] ?? shapePoses.squircle
  const pose = state === 'egg' || state === 'hexagon' ? poses[state] : poses.idle
  const { path, points } = useMorphedPath(pose.points, pose.path, animated)
  const root = useRef<HTMLSpanElement>(null)
  // Accessories stay in the data model for saved looks, but the character renders body and face only.
  // Eyes only (8 Dec 2026 design review): no mouth on any state or expression. Expressions keep their eye mood.
  const [mood] = expression ? expressionFaces[expression] ?? ['open'] : [stateMoods[state] ?? 'open']
  useCharacterGaze(root, animated && size > 28)
  const customColor = safeColor(color)
  const chosenEye = safeColor(eyeColor)
  const body = customColor ?? preset.color
  const bodyLuminance = luminance(body)
  const highContrastInk = bodyLuminance < 0.179 ? '#ffffff' : characterEyeColor
  const rim = customColor
    ? `color-mix(in srgb, ${body} 65%, ${highContrastInk})`
    : preset.rim
  const hues = customColor ? undefined : preset.hues
  const eye = chosenEye ?? (customColor ? undefined : safeColor(preset.eye)) ?? highContrastInk
  const eyeLuminance = luminance(eye)
  const eyeContrast = (Math.max(bodyLuminance, eyeLuminance) + 0.05) / (Math.min(bodyLuminance, eyeLuminance) + 0.05)
  const turn = slope ? `rotate(${-slope} .5 .5)` : undefined
  const style = {
    '--character-blink-delay': `${-(uid.split('').reduce((sum, letter) => sum + letter.charCodeAt(0) * 97, 0) % 5400)}ms`,
    '--character-size': Number.isFinite(size) && size > 0 ? size + 'px' : '40px',
    '--character-color': body,
    '--character-from': hues?.from ?? `color-mix(in oklab, ${body} 92%, white)`,
    '--character-mid': hues?.mid ?? `color-mix(in oklab, ${body} 80%, ${rim})`,
    '--character-to': hues?.to ?? `color-mix(in oklab, ${body} 58%, ${rim})`,
    '--character-warm': hues?.glint ?? 'transparent',
    '--character-rim': rim,
    '--character-ink': eye,
    '--character-expression-ink': eye,
    '--character-expression-pupil': eyeLuminance < 0.179 ? '#ffffff' : characterEyeColor,
    '--character-accessory-override': safeColor(accessoryColor),
    '--character-eye-edge': eyeContrast < 2 ? highContrastInk : 'transparent',
    '--character-glint': eyeLuminance < 0.179 ? `color-mix(in srgb, ${body} 55%, white)` : 'transparent',
  } as CSSProperties

  return <span ref={root} className={className} data-agent-character="" data-character-id={preset.id} data-character-shape={silhouette}
    data-character-sway={swayingShapes.has(silhouette) ? '' : undefined}
    data-character-state={state} data-character-expression={expression} data-character-mood={mood} data-character-animation={animated ? 'on' : 'off'}
    data-character-compact={size <= 32 ? '' : undefined} data-character-tiny={size < 28 ? '' : undefined}
    style={style} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label || undefined}>
    <span data-character-scene="">
      <span data-character-shadow="" />
      <span data-character-figure="">
        <svg data-character-body="" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            {/* Light, not lines: a two-hue body, a top-left key light, a warm reflected light, a deep core shadow. */}
            <linearGradient id={ids.tone} x1=".2" y1="0" x2=".8" y2="1" gradientTransform={turn}>
              <stop offset="0" style={{ stopColor: 'var(--character-from)' }} />
              <stop offset=".5" style={{ stopColor: 'var(--character-mid)' }} />
              <stop offset="1" style={{ stopColor: 'var(--character-to)' }} />
            </linearGradient>
            <radialGradient id={ids.key} cx=".3" cy=".2" r=".62" gradientTransform={turn}>
              <stop offset="0" style={{ stopColor: 'var(--character-light)', stopOpacity: 'var(--character-key-strength)' }} />
              <stop offset=".55" style={{ stopColor: 'var(--character-light)', stopOpacity: 'calc(var(--character-key-strength) * .2)' }} />
              <stop offset="1" style={{ stopColor: 'var(--character-light)', stopOpacity: 0 }} />
            </radialGradient>
            <radialGradient id={ids.warm} cx=".9" cy=".26" r=".4" gradientTransform={turn}>
              <stop offset="0" style={{ stopColor: 'color-mix(in oklab, var(--character-warm) 70%, white)', stopOpacity: .5 }} />
              <stop offset="1" style={{ stopColor: 'var(--character-warm)', stopOpacity: 0 }} />
            </radialGradient>
            <radialGradient id={ids.core} cx=".8" cy=".9" r=".72" gradientTransform={turn}>
              <stop offset="0" style={{ stopColor: 'var(--character-deep)', stopOpacity: 'var(--character-core-strength)' }} />
              <stop offset=".5" style={{ stopColor: 'var(--character-deep)', stopOpacity: 'calc(var(--character-core-strength) * .35)' }} />
              <stop offset="1" style={{ stopColor: 'var(--character-deep)', stopOpacity: 0 }} />
            </radialGradient>
            <radialGradient id={ids.rimFade} cx=".82" cy=".86" r=".42">
              <stop offset="0" stopColor="white" />
              <stop offset="1" stopColor="black" />
            </radialGradient>
            <clipPath id={ids.clip}><path d={path} /></clipPath>
            <filter id={ids.soft} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" /></filter>
            <mask id={ids.rim} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
              <rect width="100" height="100" fill={`url(#${ids.rimFade})`} />
            </mask>
            {halftoneLayers.map(({ radius, reach }, index) => <g key={index}>
              <pattern id={`${ids.dots}-${index}`} width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
                <circle cx="1.6" cy="1.6" r={radius} />
              </pattern>
              <radialGradient id={`${ids.dotFade}-${index}`} cx=".78" cy=".88" r={reach}>
                <stop offset="0" stopColor="white" />
                <stop offset="1" stopColor="black" />
              </radialGradient>
              <mask id={`${ids.dots}-mask-${index}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
                <rect width="100" height="100" fill={`url(#${ids.dotFade}-${index})`} />
              </mask>
            </g>)}
          </defs>
          <path d={path} fill={`url(#${ids.tone})`} />
          <g clipPath={`url(#${ids.clip})`} data-character-shading="">
            <rect width="100" height="100" fill={`url(#${ids.warm})`} data-character-warm="" />
            <rect width="100" height="100" fill={`url(#${ids.core})`} />
            <g data-character-texture="">
              {halftoneLayers.map(({ opacity }, index) => <rect key={index} width="100" height="100" fill={`url(#${ids.dots}-${index})`}
                mask={`url(#${ids.dots}-mask-${index})`} opacity={opacity} />)}
            </g>
            <rect width="100" height="100" fill={`url(#${ids.key})`} />
            <path d={path} data-character-rimlight="" mask={`url(#${ids.rim})`} />
            <ellipse data-character-specular="" cx="35" cy="18" rx="10" ry="4.6" transform={`rotate(${-28 - slope} 35 18)`} filter={`url(#${ids.soft})`} />
          </g>
        </svg>
        <span data-character-eyes=""><i /><i /></span>
      </span>
    </span>
  </span>
}
