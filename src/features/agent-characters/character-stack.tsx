import type { CSSProperties } from 'react'
import { WorkspaceCharacter } from './workspace-character'
import { characterFor } from './presets'
import type { CharacterStateId } from './presets'
import './character-stack.css'

/* CharacterStack (thirteenth review, 8 Dec 2026): who is working in a thread. Alone, the agent shows as its bare character.
   With a cast (fourteenth review), it reads as an avatar stack: every agent sits centred in a round tile tinted with its own
   colour, the active one first and on top (animated, so it blinks and thinks), the rest overlapping behind it, up to `max`, then a
   +N tag. Scales to any roster, user-made agents included (characterFor gives any id a stable colour); the label names everyone.
   Tokens and layout: character-stack.css. */
type Member = { id: string, label: string }

const tone = (id: string) => ({ '--stack-tone': characterFor(id).color }) as CSSProperties

export function CharacterStack({ lead, state = 'idle', cast = [], max = 2, size = 28 }: {
  lead: Member
  state?: CharacterStateId
  cast?: Member[]
  max?: number
  size?: number
}) {
  const others = cast.filter(member => member.id !== lead.id)
  const shown = others.slice(0, max), more = others.length - shown.length
  const names = [lead, ...others].map(member => member.label).join(', ')
  if (!others.length) {
    return <span data-character-stack="" role="img" aria-label={lead.label} title={lead.label}>
      <span data-character-stack-lead="" key={lead.id}><WorkspaceCharacter id={lead.id} size={size} state={state} animated /></span>
    </span>
  }
  const inner = Math.round(size * 0.72)
  return (
    <span data-character-stack="" data-character-stack-cast="" role="img" aria-label={`Working in this thread: ${names}`} title={names}
      style={{ '--stack-tile': `${size}px` } as CSSProperties}>
      <span data-character-stack-tile="" data-character-stack-lead="" key={lead.id} style={tone(lead.id)}>
        <WorkspaceCharacter id={lead.id} size={inner} state={state} animated />
      </span>
      {shown.map(member => <span data-character-stack-tile="" key={member.id} style={tone(member.id)}>
        <WorkspaceCharacter id={member.id} size={inner} />
      </span>)}
      {more > 0 && <span data-character-stack-tile="" data-character-stack-more="">+{more}</span>}
    </span>
  )
}
