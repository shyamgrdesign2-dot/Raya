/* Agent states in chat (23 Oct 2026, after Claude Duet's thread, claude.com/product/claude-duet). Raya shows what it is doing:
     thinking     the request is in; a 3-dot bubble under a topic chip
     scaffolding  the shape of the answer, ghosted bubbles that resolve into words (Duet blurs the next bubble before it lands)
     working      a job is running: "Working · 2 of 4 · Reading emails", the topic chip spins until the run is done
     needs you    something waits for approval
     done         the topic chip gets a check
   The header badge (AgentBadge) carries the same state with Raya's mark, so it reads from anywhere in a long thread.
   Replies land as short bubbles, 1 or 2 sentences each, 1 after another; a reply that ends on a question offers Yes, No, Not now.
   All colours are tokens (styles/agent-state.css); every motion stops under prefers-reduced-motion. */
import { useEffect, useRef, useState } from 'react'
import { flags } from '@/app/flags'
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'
import Icon from '../icons'
import { Icon as RayaIcon } from '@/components/icons'
import { threadCast } from '@/features/conversations/thread-character'
import { routedMate } from '../teammates'
import { useStore } from '../store'
import { Rich } from './ui'
import { ShimmerStatus } from '@/components/ui/shimmer-status'
import { CharacterLoader } from '@/features/agent-characters/character-loader'
import { runStatus } from '../jobs'

const THINK_MS = 500 // thinking, then scaffolding, while a reply is pending
const since = iso => { const s = Date.parse(iso); return Number.isFinite(s) ? Date.now() - s : Infinity }

// Re-render on a timer while something is moving.
function useTick(on, ms = 250) {
  const [, set] = useState(0)
  useEffect(() => { if (!on) return; const t = setInterval(() => set(x => x + 1), ms); return () => clearInterval(t) }, [on, ms])
}

// When did the chat start waiting? Kept per chat while pending is true.
function usePendingSince(chat) {
  const at = useRef(null)
  if (chat.pending && !at.current) at.current = Date.now()
  if (!chat.pending) at.current = null
  return at.current
}

// The run that is still working, if any: its step index and the step's words.
// A run that ended early (jobs.js runStatus): failed needs you; stopped is simply over.
function liveRun(chat) {
  const m = [...chat.messages].reverse().find(x => x.kind === 'run' && x.result?.steps?.length)
  if (!m) return null
  const rs = runStatus(m)
  if (rs.state === 'failed') return { failed: true, m }
  return rs.state !== 'running' ? null : { m, k: rs.k, i: rs.done + 1, step: m.result.steps[rs.done] }
}

function phaseOf(chat, pendingSince) {
  if (chat.pending) return Date.now() - (pendingSince || Date.now()) < THINK_MS ? { id: 'thinking', label: 'Thinking' } : { id: 'scaffolding', label: 'Shaping the answer' }
  const run = liveRun(chat)
  if (run?.failed) return { id: 'needs', label: 'Needs you', detail: run.m.result.fail.reason }
  if (run) return { id: 'working', label: `Working · ${run.i} of ${run.k}`, detail: run.step }
  if (chat.messages.some(x => x.needs || x.kind === 'pick' && !x.pickedId)) return { id: 'needs', label: 'Needs you' }
  return chat.messages.some(x => x.role !== 'user') ? { id: 'done', label: 'Done' } : { id: 'idle', label: 'Ready' }
}

/* Raya's mark, animated by state: thinking breathes, scaffolding shimmers, working orbits, needs you shows an amber dot. */
function RayaMark({ phase = 'idle', size = 24 }) {
  return (
    <span className={'raya-mark raya-mark-' + phase + ' raya-mark-size-' + size} aria-hidden="true">
      <Icon name="spark" fill />
      {phase === 'working' && <i className="raya-mark-orbit" />}
      {phase === 'needs' && <i className="raya-mark-dot" />}
    </span>
  )
}

/* Header badge: the mark and the state in words. Live region, so screen readers hear the change. */
export function AgentBadge({ chat }) {
  const since0 = usePendingSince(chat), ph = phaseOf(chat, since0)
  useTick(['thinking', 'scaffolding', 'working'].includes(ph.id))
  return (
    <span className={'agent-state-badge agent-state-' + ph.id} role="status" aria-live="polite">
      <RayaMark phase={ph.id} size={20} />
      <span className="agent-state-label">{ph.label}{ph.detail && <small>{ph.detail}</small>}</span>
    </span>
  )
}

/* Topic chip above a reply group: what this part of the thread is about, spinning while it works, a check when done. */
export function TopicChip({ label, state = 'done' }) {
  return (
    <span className={'agent-state-topic agent-state-topic-' + state}>
      {state === 'working' ? <span className="agent-state-spin" aria-hidden="true" /> : state === 'done' ? <Icon name="checkCircle" fill /> : <RayaMark phase={state} size={14} />}
      <span className="truncate">{label}</span>
    </span>
  )
}

/* Thread header status (8 Dec 2026 chat review): a small dot and the phase in words, in place of the floating badge.
   Same phases as AgentBadge and the same live region, so screen readers still hear Thinking, Working, Done. */
export function ThreadStatus({ chat }) {
  const since0 = usePendingSince(chat), ph = phaseOf(chat, since0)
  useTick(['thinking', 'scaffolding', 'working'].includes(ph.id))
  const label = ph.id === 'scaffolding' ? 'Thinking' : ph.label
  return (
    <span data-thread-status={ph.id} role="status" aria-live="polite" title={ph.detail || undefined}>
      <i aria-hidden="true" />{label}
    </span>
  )
}

/* Thinking state in the shell (8 Dec 2026 chat review): the thread's character in its thinking pose, a shimmering step label in the
   agent colours, and the steps so far, revealed 1 by 1 while the reply is pending. The steps follow phaseOf: reading the ask, then
   looking through the character's focus, then shaping the answer. Motion stops under prefers-reduced-motion (conversation.css). */
// Each step holds about a third of the shell's 5 s think (store.jsx THINK_MS).
const STEP_MS = 1650
const PENDING_POSES = [{ step: 'thinking', label: 'Thinking' }, { step: 'searching', label: 'Searching' }, { step: 'writing', label: 'Writing' }]
function ThinkingReply({ chat }) {
  const since0 = usePendingSince(chat)
  useTick(true, 140)
  // The agent that answered last thinks the next reply (a multi-agent thread keeps its active face).
  const who = threadCast(chat, routedMate).active
  const steps = ['Reading your ask', `Checking your ${who.focus}`, 'Shaping the answer']
  const elapsed = Date.now() - (since0 || Date.now())
  const at = Math.min(steps.length - 1, Math.floor(elapsed / STEP_MS))
  // Thirteenth review (8 Dec 2026): no name in the head. The character is the loader: its body morphs through petal shapes and
  // turns while its eyes act out the step (up while thinking, scanning while searching, down while writing), beside a shimmering
  // status with 3 pulsing dots.
  const pose = PENDING_POSES[at]
  return (
    <div className="answer agent-state-pending" data-thread-answer="" data-thread-pending="" aria-live="polite" aria-label={steps[at]}>
      <div data-answer-head="">
        <span data-answer-avatar=""><CharacterLoader id={who.id} size={30} step={pose.step} /></span>
        <ShimmerStatus label={pose.label} />
      </div>
      <div data-answer-body="">
        <ol data-thinking-steps="">
          {steps.slice(0, at + 1).map((step, i) => <li key={step} data-step-state={i < at ? 'done' : 'active'}>
            {i < at ? <RayaIcon name="check" size="xs" /> : <i aria-hidden="true" />}
            <span>{step}</span>
          </li>)}
        </ol>
      </div>
    </div>
  )
}

/* While a reply is pending: the topic chip, then a thinking bubble, then the ghosted shape of the answer. */
export function PendingReply({ chat }) {
  if (flags.shell) return <ThinkingReply chat={chat} />
  return <LegacyPendingReply chat={chat} />
}

function LegacyPendingReply({ chat }) {
  const since0 = usePendingSince(chat), ph = phaseOf(chat, since0)
  useTick(true)
  const ask = [...chat.messages].reverse().find(m => m.role === 'user')?.text || chat.title
  return (
    <div className="answer agent-state-pending" aria-live="polite" aria-label={ph.label}>
      <TopicChip label={ask.length > 48 ? ask.slice(0, 46) + '…' : ask} state={ph.id} />
      {flags.shell && flags.pages.agents ? <div data-character-loader="">
        <WorkspaceCharacter size={36} state={ph.id === 'thinking' ? 'thinking' : 'writing'} animated />
        <span>{ph.id === 'thinking' ? 'Thinking' : 'Writing'}</span>
      </div> : ph.id === 'thinking' ? <span className="agent-state-bubble agent-state-typing" aria-label="Thinking"><i /><i /><i /></span>
        : <div className="agent-state-ghosts" aria-label="Shaping the answer"><span className="agent-state-bubble agent-state-ghost agent-state-ghost-long" /><span className="agent-state-bubble agent-state-ghost agent-state-ghost-short" /><span className="agent-state-bubble agent-state-typing"><i /><i /><i /></span></div>}
    </div>
  )
}

// Split a reply into bubbles: paragraphs stay apart; long paragraphs break after every 2 sentences. Lists stay in 1 bubble.
function bubblesOf(text = '') {
  const out = []
  for (const para of text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)) {
    if (/^(\s*([-*•]|\d+[.)])\s)/m.test(para) || para.includes('\n')) { out.push(para); continue }
    const s = para.match(/[^.!?]+[.!?]+["')\]]?\s*|[^.!?]+$/g) || [para]
    for (let i = 0; i < s.length; i += 2) out.push(s.slice(i, i + 2).join('').trim())
  }
  return out.length ? out : [text]
}

/* Short bubbles that land 1 after another. fresh: only a reply that just arrived animates; older ones render still. */
export function Bubbles({ text, fresh, children }) {
  const parts = bubblesOf(text)
  return (
    <div className={'agent-state-bubbles' + (fresh ? ' fresh' : '')}>
      {parts.map((p, i) => <div key={i} className="agent-state-bubble"><Rich text={p} /></div>)}
      {children && <div className="agent-state-bubble">{children}</div>}
    </div>
  )
}

/* A reply that ends on a question offers 3 quick answers. Each sends its words as the next message. */
export function QuickReplies({ chat, m }) {
  const { send } = useStore()
  if (!/\?\s*$/.test(m.text || '') || chat.pending) return null
  return (
    <div className="agent-state-quick" role="group" aria-label="Quick replies">
      {['Yes', 'No', 'Not now'].map(x => <button key={x} className="agent-state-chip" onClick={() => send(x, chat.id)}><Icon name="arrowR" />{x}</button>)}
    </div>
  )
}

export const isFresh = m => since(m.createdAt) < 4000
