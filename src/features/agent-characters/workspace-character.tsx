import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AgentCharacter } from './character'
import { characterFor } from './presets'
import type { CharacterStateId } from './presets'
import type { BodyShape } from './shapes'
import { useCharacterLook } from './appearance'
import './hero.css'

/** States the Home hero understands. listening reads `--voice-level` (0..1) from any ancestor or the hero itself. */
export type HeroCharacterState = 'idle' | 'thinking' | 'listening' | 'speaking'

const heroFaces: Record<HeroCharacterState, CharacterStateId> = {
  idle: 'idle',
  thinking: 'thinking',
  listening: 'idle',
  speaking: 'idle',
}

const isHeroState = (state: string): state is HeroCharacterState => state in heroFaces

const states: Record<string, CharacterStateId> = {
  resting: 'idle',
  active: 'idle',
  working: 'writing',
  waiting: 'notification',
  done: 'wink',
  paused: 'sleeping',
}

export function workspaceCharacterState(status: string): CharacterStateId {
  return states[status] ?? 'idle'
}

/* Fifteenth review (8 Dec 2026): "if it's idle, it looks like something is not working". A resting Raya is always alive: it blinks
   and follows the pointer (animated), cycles through small expressions every few seconds, greets you with wide eyes when it
   scrolls into view, and plays while the pointer is over the card or control it sits in. Reduced motion keeps it still. */
const restingMoods: CharacterStateId[] = ['orbit', 'wink', 'thinking', 'notification', 'play', 'burst', 'alert']
const MOOD_MS = 1600

function useAliveFace(rest: CharacterStateId, on: boolean) {
  const host = useRef<HTMLSpanElement>(null)
  const [mood, setMood] = useState<CharacterStateId | null>(null)
  useEffect(() => {
    const node = host.current
    if (!on || !node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer = 0, back = 0, hovering = false, turn = Math.floor(Math.random() * restingMoods.length)
    const flash = (next: CharacterStateId, ms = MOOD_MS) => {
      window.clearTimeout(back)
      setMood(next)
      back = window.setTimeout(() => { if (!hovering) setMood(null) }, ms)
    }
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!hovering && document.visibilityState === 'visible') flash(restingMoods[turn++ % restingMoods.length])
        schedule()
      }, 4200 + Math.random() * 3200)
    }
    schedule()
    const seen = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) flash('wide', 1200) }, { threshold: 0.6 })
    seen.observe(node)
    const zone = node.closest<HTMLElement>('button, a, article, [data-raya-card], .approval-card, header, section') ?? node
    const enter = () => { hovering = true; window.clearTimeout(back); setMood('play') }
    const leave = () => { hovering = false; flash('wink', 900) }
    zone.addEventListener('pointerenter', enter)
    zone.addEventListener('pointerleave', leave)
    return () => {
      window.clearTimeout(timer); window.clearTimeout(back); seen.disconnect()
      zone.removeEventListener('pointerenter', enter); zone.removeEventListener('pointerleave', leave)
    }
  }, [on])
  return { host, face: on && mood ? mood : rest }
}

export function WorkspaceCharacter({ id = 'raya', state = 'idle', size = 32, animated = true, hero = false, shape }: {
  id?: string
  state?: CharacterStateId | HeroCharacterState
  size?: number
  animated?: boolean
  /** Large animated presentation for Home: entrance, float, blink and an AI-gradient aura. No disc behind it. */
  hero?: boolean
  /** Overrides the silhouette for a moment (the pending-reply loader morphs through shapes). */
  shape?: BodyShape
}) {
  const look = useCharacterLook(id)
  const heroState: HeroCharacterState | undefined = hero ? (isHeroState(state) ? state : 'idle') : undefined
  const baseFace: CharacterStateId = heroState ? heroFaces[heroState] : state as CharacterStateId
  const { host, face } = useAliveFace(baseFace, animated && baseFace === 'idle' && heroState !== 'listening' && heroState !== 'speaking')
  const character = <AgentCharacter preset={characterFor(id)} state={face} size={size} animated={animated || hero} shape={shape}
    accessories={look?.accessories} color={look?.color} eyeColor={look?.eyeColor} accessoryColor={look?.accessoryColor}
    expression={face === 'idle' ? look?.expression : undefined} />
  if (!heroState) return <span ref={host} data-workspace-character={id} aria-hidden="true">{character}</span>
  return <span ref={host} data-workspace-character={id} data-character-hero={heroState} aria-hidden="true"
    style={{ '--hero-size': `${Number.isFinite(size) && size > 0 ? size : 88}px` } as CSSProperties}>
    <span data-character-hero-aura="" />
    <span data-character-hero-body="">{character}</span>
  </span>
}
