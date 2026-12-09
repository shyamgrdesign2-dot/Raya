import { characterFor } from '@/features/agent-characters/presets'

/* Which agent character answers a thread (8 Dec 2026 chat review).
   Raya picks a face from the first 1 or 2 asks in the thread, so a forecast question is answered by the Forecast Analyst and a
   prospecting question by the Outbound Prospector. It is a plain keyword score, deterministic and cheap:
     1. Join the first 2 user messages, lower-case them.
     2. Count how many of each character's keywords appear (whole-word prefix match, so "deal" also matches "deals").
     3. The highest count wins. A tie goes to the character listed first below. No hit at all keeps Raya.
   Later messages never change the pick, so the face stays put for the whole thread. */

export type ThreadCharacter = {
  /** Character id from agent-characters/presets.ts. */
  id: string
  /** Quiet label shown beside the avatar, e.g. "Forecast Analyst". */
  label: string
  /** What the character looks through while thinking, for the step line "Checking your …". */
  focus: string
}

const rules: ReadonlyArray<{ id: string, focus: string, words: readonly string[] }> = [
  { id: 'arjun', focus: 'pipeline', words: ['pipeline', 'forecast', 'deal', 'risk', 'slip', 'quota', 'revenue', 'commit', 'close date', 'win rate', 'stage'] },
  { id: 'sachin', focus: 'prospects', words: ['outbound', 'lead', 'prospect', 'cold', 'sequence', 'lookalike', 'buying signal', 'signal', 'icp', 'qualify'] },
  { id: 'neel', focus: 'calendar', words: ['meeting', 'calendar', 'agenda', 'follow-up', 'follow up', 'prep', 'call', 'schedule', 'book'] },
  { id: 'isha', focus: 'accounts', words: ['renewal', 'renew', 'churn', 'health', 'expansion', 'upsell', 'retention', 'customer success'] },
  { id: 'kabir', focus: 'deal desk', words: ['pricing', 'price', 'quote', 'discount', 'proposal', 'cpq', 'contract', 'rfp'] },
]

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const matchers = rules.map(rule => ({ ...rule, tests: rule.words.map(word => new RegExp(`\\b${escape(word)}`, 'i')) }))

const raya: ThreadCharacter = { id: 'raya', label: 'Raya', focus: 'workspace' }

/** Pure: the character for a list of asks (only the first 2 count). */
export function pickThreadCharacter(asks: readonly string[]): ThreadCharacter {
  const text = asks.slice(0, 2).join(' \n ').toLowerCase()
  if (!text.trim()) return raya
  let best: (typeof matchers)[number] | null = null, bestScore = 0
  for (const rule of matchers) {
    const score = rule.tests.reduce((sum, test) => sum + (test.test(text) ? 1 : 0), 0)
    if (score > bestScore) { best = rule; bestScore = score }
  }
  if (!best) return raya
  return { id: best.id, label: characterFor(best.id).name, focus: best.focus }
}

type ChatLike = { messages?: ReadonlyArray<{ role?: string, text?: string }> } | null | undefined

/** The character for a chat: its first 2 user messages, through pickThreadCharacter. */
export function threadCharacter(chat: ChatLike): ThreadCharacter {
  const asks = (chat?.messages || []).filter(m => m.role === 'user' && m.text).slice(0, 2).map(m => m.text as string)
  return pickThreadCharacter(asks)
}

/* The cast of a thread (thirteenth review, 8 Dec 2026): every agent that has answered in it, in order of first reply, the active one
   (whoever answered last), and who wrote each reply (byId). A reply belongs to the teammate whose job ran it (resolve), else to the
   character picked from the asks made up to that reply, so an earlier reply never changes face when a later ask comes in.
   Works for any number of agents, user-made ones included: characterFor gives an unknown id a stable generated look. */
type CastMessage = { id?: string, role?: string, text?: string, kind?: string, agent?: string }
export type ThreadCast = { active: ThreadCharacter, cast: ThreadCharacter[], byId: Record<string, ThreadCharacter> }

export function threadCast(
  chat: { messages?: ReadonlyArray<CastMessage> } | null | undefined,
  resolve: (message: CastMessage) => { id: string, name: string } | null,
): ThreadCast {
  const cast: ThreadCharacter[] = [], byId: Record<string, ThreadCharacter> = {}, asks: string[] = []
  let active = raya
  for (const message of chat?.messages || []) {
    if (message.role === 'user' && message.text) { asks.push(message.text); continue }
    if (message.role !== 'assistant' || message.kind === 'loopMark') continue
    const base = pickThreadCharacter(asks)
    // A reply can name the agent that did the work (message.agent, a character id): its face then shows that agent (client, 9 Dec
    // 2026: "the animated icon changes with whichever agent is working").
    const mate = resolve(message) || (message.agent ? { id: message.agent, name: characterFor(message.agent).name } : null)
    const agent = mate ? { id: mate.id, label: mate.name, focus: base.focus } : base
    if (!cast.some(member => member.id === agent.id)) cast.push(agent)
    if (message.id) byId[message.id] = agent
    active = agent
  }
  if (!cast.length) active = threadCharacter(chat)
  return { active, cast: cast.length ? cast : [active], byId }
}
