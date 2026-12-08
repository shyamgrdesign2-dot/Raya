import { useEffect } from 'react'
import type { RefObject } from 'react'

/*
 * One pointer listener for every character on the page. Each animation frame writes
 * --character-track-x / --character-track-y (-1..1, clamped by distance) on the tracked roots;
 * CSS eases the eyes toward them. After two idle seconds the eyes return to centre.
 */
const tracked = new Set<HTMLElement>()
const reach = 260
const idleDelay = 2000
let pointer: { x: number; y: number } | null = null
let frame = 0
let idleTimer = 0
let reducedMotion: MediaQueryList | null = null

function clear(element: HTMLElement) {
  element.style.removeProperty('--character-track-x')
  element.style.removeProperty('--character-track-y')
  delete element.dataset.characterNoticed
}

function paint() {
  frame = 0
  for (const element of tracked) {
    if (!pointer || reducedMotion?.matches || element.dataset.characterAnimation === 'off') {
      clear(element)
      continue
    }
    const box = element.getBoundingClientRect()
    if (!box.width) continue
    const dx = pointer.x - (box.left + box.width / 2)
    const dy = pointer.y - (box.top + box.height / 2)
    const distance = Math.hypot(dx, dy) || 1
    const strength = Math.min(1, distance / reach)
    element.style.setProperty('--character-track-x', (dx / distance * strength).toFixed(3))
    element.style.setProperty('--character-track-y', (dy / distance * strength).toFixed(3))
    const inside = pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom
    if (inside) element.dataset.characterNoticed = ''
    else delete element.dataset.characterNoticed
  }
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(paint)
}

function rest() {
  pointer = null
  schedule()
}

function onPointerMove(event: PointerEvent) {
  pointer = { x: event.clientX, y: event.clientY }
  schedule()
  window.clearTimeout(idleTimer)
  idleTimer = window.setTimeout(rest, idleDelay)
}

function start() {
  reducedMotion ??= window.matchMedia('(prefers-reduced-motion: reduce)')
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', rest)
}

function stop() {
  window.removeEventListener('pointermove', onPointerMove)
  document.documentElement.removeEventListener('pointerleave', rest)
  window.clearTimeout(idleTimer)
  cancelAnimationFrame(frame)
  frame = 0
  pointer = null
}

export function useCharacterGaze(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const element = ref.current
    if (!enabled || !element) return
    tracked.add(element)
    if (tracked.size === 1) start()
    return () => {
      tracked.delete(element)
      clear(element)
      if (!tracked.size) stop()
    }
  }, [ref, enabled])
}
