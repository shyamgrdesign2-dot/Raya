import { useEffect, useRef, useState } from 'react'
import { WorkspaceCharacter } from './workspace-character'
import type { CharacterStateId } from './presets'
import type { BodyShape } from './shapes'

/* CharacterLoader (thirteenth review, 8 Dec 2026): the agent's own face as the loader. Each pending step gets an eye pose and a
   loop of silhouettes the body morphs through (shapes share 160 points, so every change is a smooth morph), and the body turns
   slowly (character.css [data-character-loading]). Thinking: soft blooms. Searching: busier petal rings, a little faster.
   Writing: settles back toward the resting squircle. Under prefers-reduced-motion it holds one shape per step. */
export type LoaderStep = 'thinking' | 'searching' | 'writing'

const STEPS: Record<LoaderStep, { state: CharacterStateId; shapes: BodyShape[]; ms: number }> = {
  thinking: { state: 'thinking', shapes: ['squircle', 'flower', 'bloom', 'flower'], ms: 700 },
  searching: { state: 'orbit', shapes: ['petal8', 'petal10', 'clover', 'petal10'], ms: 520 },
  writing: { state: 'writing', shapes: ['bloom', 'clover', 'squircle'], ms: 640 },
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function CharacterLoader({ id = 'raya', step, size = 30 }: { id?: string; step: LoaderStep; size?: number }) {
  const plan = STEPS[step]
  // The shape follows the time since this step began, so a step change never shows the last step's shape for a frame.
  const began = useRef({ step, at: 0 })
  const [now, setNow] = useState(0)
  if (began.current.step !== step) began.current = { step, at: now }
  if (!began.current.at && now) began.current.at = now
  useEffect(() => {
    if (reduced()) return
    const timer = window.setInterval(() => setNow(Date.now()), 120)
    return () => window.clearInterval(timer)
  }, [])
  const n = began.current.at && now ? Math.max(0, Math.floor((now - began.current.at) / plan.ms)) : 0
  const shape = step === 'writing' ? plan.shapes[Math.min(n, plan.shapes.length - 1)] : plan.shapes[n % plan.shapes.length]
  return <span data-character-loading={step}>
    <WorkspaceCharacter id={id} size={size} state={plan.state} shape={shape} animated />
  </span>
}
