import { useLayoutEffect, useRef, useState } from 'react'
import { pathFromOutline } from './upstream'
import type { AvatarPoint } from './upstream'

type MorphFrame = {
  path: string
  points: readonly AvatarPoint[]
}

const morphDuration = 560
const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

function interpolateOutline(from: readonly AvatarPoint[], to: readonly AvatarPoint[], elapsed: number) {
  const progress = elapsed / morphDuration
  const eased = progress * progress * (3 - 2 * progress)

  return from.map(({ x, y }, index) => ({
    x: x + (to[index].x - x) * eased,
    y: y + (to[index].y - y) * eased,
  }))
}

/**
 * Upstream outlines use the same clockwise angular samples for every preset.
 * Keep the last painted contour for an interruption, and restore the exact source path at rest.
 */
export function useMorphedPath(points: readonly AvatarPoint[], path: string, animated: boolean): MorphFrame {
  const [frame, setFrame] = useState<MorphFrame>({ path, points })
  const current = useRef(frame)

  useLayoutEffect(() => {
    current.current = frame
  }, [frame])

  useLayoutEffect(() => {
    const from = current.current
    if (from.path === path) return

    const target = { path, points }
    const preference = animated ? window.matchMedia(reducedMotionQuery) : null
    let request = 0

    function finish() {
      cancelAnimationFrame(request)
      setFrame(target)
    }

    if (!animated || preference?.matches || from.points.length !== points.length) {
      setFrame(target)
      return
    }

    let start: number | undefined
    function step(time: number) {
      start ??= time
      const elapsed = time - start
      if (elapsed >= morphDuration) {
        finish()
        return
      }

      const outline = interpolateOutline(from.points, points, elapsed)
      setFrame({ path: pathFromOutline(outline), points: outline })
      request = requestAnimationFrame(step)
    }

    function onPreferenceChange(event: MediaQueryListEvent) {
      if (event.matches) finish()
    }

    request = requestAnimationFrame(step)
    preference?.addEventListener('change', onPreferenceChange)
    return () => {
      cancelAnimationFrame(request)
      preference?.removeEventListener('change', onPreferenceChange)
    }
  }, [animated, path, points])

  return animated ? frame : { path, points }
}
