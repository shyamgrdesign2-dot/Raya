import type { CharacterStateId } from './presets'
import './motion.css'

type MotionEffectsProps = {
  state: CharacterStateId
  animated: boolean
}

function Comet() {
  return <>
    <path data-character-comet-fragment="near" d="M50 66L42 69L28 77L34 82L49 74Z" />
    <path data-character-comet-fragment="middle" d="M41 80L34 82L24 88L29 92L40 85Z" />
    <path data-character-comet-fragment="far" d="M17 88H21L24 92L21 96H17L14 92Z" />
  </>
}

function Thought() {
  return <>
    <path data-character-thought-track="" d="M72 19C80 24 84 15 93 17C98 18 100 20 104 19" pathLength="1" />
    <circle data-character-thought-bead="" cx="93" cy="17" r="2.4" />
  </>
}

function Ink() {
  return <>
    <path data-character-ink-track="" d="M81 82C85 81 87 88 91 86C95 84 98 79 101 81C104 83 106 86 109 84" pathLength="1" />
    <path data-character-ink-tip="" d="M99 76L103 68Q104 67 105 68L107 70Q108 71 107 72L100 78L98 79Z" />
  </>
}

function Orbit() {
  return <>
    <path data-character-orbit-track="" d="M11 79C1 68 25 47 57 38C88 29 111 33 113 47C116 61 93 78 63 86C34 95 15 90 11 79Z" />
    <circle data-character-orbit-bead="" cx="10" cy="79" r="2.8" />
  </>
}

function Burst() {
  return <>
    <path data-character-burst-petal="north-west" d="M25 27Q14 27 14 20Q21 16 25 27Z" />
    <path data-character-burst-petal="north-east" d="M95 28Q97 18 105 19Q107 26 95 28Z" />
    <path data-character-burst-petal="south-east" d="M96 86Q107 83 111 90Q106 96 96 86Z" />
    <path data-character-burst-petal="south-west" d="M22 82Q17 93 10 90Q8 83 22 82Z" />
    <circle data-character-burst-detail="" cx="32" cy="16" r="1.4" />
    <circle data-character-burst-detail="" cx="107" cy="78" r="1.1" />
  </>
}

const drawings = {
  thinking: Thought,
  writing: Ink,
  orbit: Orbit,
  burst: Burst,
  comet: Comet,
}

export function CharacterMotionEffects({ state, animated }: MotionEffectsProps) {
  if (!(state in drawings)) return null
  const Drawing = drawings[state as keyof typeof drawings]

  return (
    <svg
      key={state}
      data-character-motion-effect={state}
      data-character-motion-playing={animated ? 'on' : undefined}
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
    >
      <Drawing />
    </svg>
  )
}
