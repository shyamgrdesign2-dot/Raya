import { pathFromOutline } from './upstream'
import type { AvatarPoint } from './upstream'

/* Body silhouettes (8 Dec 2026 design review: the wide capsule with 2 eyes read as a snout).
   Every shape is sampled at the same 160 clockwise angles from the top, so poses and state changes can morph between them.
   Each one is about as tall as it is wide, so the eyes sit in the upper half and read as a face, not nostrils. */
export const characterShapes = ['squircle', 'flower', 'bloom', 'clover'] as const
export type CharacterShape = typeof characterShapes[number]

const steps = 160
const top = -Math.PI / 2

function ring(radius: (angle: number) => number): AvatarPoint[] {
  return Array.from({ length: steps }, (_, index) => {
    const angle = top + 2 * Math.PI * index / steps
    const r = radius(angle)
    return { x: 50 + Math.cos(angle) * r, y: 50 + Math.sin(angle) * r }
  })
}

/* Superellipse |x/a|^n + |y/b|^n = 1: a soft rounded square, a touch wider than tall. */
function squircle(angle: number) {
  const a = 38, b = 36, n = 4.2
  return (Math.abs(Math.cos(angle) / a) ** n + Math.abs(Math.sin(angle) / b) ** n) ** (-1 / n)
}

/* Soft lobes around a round core. The lobe count sets the character; a lobe points straight up unless turned. */
const petals = (lobes: number, base: number, depth: number, turn = 0) => (angle: number) =>
  base + depth * Math.cos(lobes * (angle - top - turn))

/* Shallow lobes: deeper ones read as a star or a splat at 24px. The clover's 4 lobes sit on the diagonals, like a soft quatrefoil. */
const radii: Record<CharacterShape, (angle: number) => number> = {
  squircle,
  flower: petals(6, 36, 3),
  bloom: petals(5, 36, 3.2),
  clover: petals(4, 36, 3.6, Math.PI / 4),
}

/* Loader-only silhouettes (thirteenth review, 8 Dec 2026): busier petal rings the body morphs through while a reply is pending.
   Not offered as a saved look. Same 160 samples, so they morph with the others. */
export const loaderShapes = ['petal8', 'petal10'] as const
export type LoaderShape = typeof loaderShapes[number]
export type BodyShape = CharacterShape | LoaderShape

const loaderRadii: Record<LoaderShape, (angle: number) => number> = {
  petal8: petals(8, 36, 3.4, Math.PI / 8),
  petal10: petals(10, 36.5, 2.8),
}

export const shapeOutlines = Object.fromEntries([...characterShapes, ...loaderShapes].map(shape => {
  const points = ring({ ...radii, ...loaderRadii }[shape])
  return [shape, { points, path: pathFromOutline(points) }]
})) as Record<BodyShape, { points: AvatarPoint[]; path: string }>

/* Petal shapes get a slow sway at idle; the squircle breathes instead. */
export const swayingShapes: ReadonlySet<BodyShape> = new Set(['flower', 'bloom', 'clover', 'petal8', 'petal10'])
