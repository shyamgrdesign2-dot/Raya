/* Chat lifecycle (22 Oct 2026, Mothi: "think of chat lifecycle"; Recents after Claude's).
   A chat moves: new -> working (Raya is replying) -> answered -> needs you (Raya asked something and waits) -> read -> pinned or
   renamed at any time -> archived (out of Recents, kept in All chats, restorable) -> deleted (gone, with a 5 second Undo).
   Fields on a Chat: pinned (bool), archivedAt (ISO), lastReadAt (ISO; opening a chat sets it), title (renamable).
   Pure helpers: status, the outputs a chat made, and when it last moved. */
import { rel } from './time'

// Replies that ask the user something and wait for an answer.
const ASKS = new Set(['skillAsk', 'pick', 'connect', 'slots'])
// Replies that are a piece of work: icon and words for Recents and its hover card.
const OUTPUT = {
  skillRun: { icon: 'brain', label: 'Skill result' }, doc: { icon: 'file', label: 'Doc' }, rfp: { icon: 'checklist', label: 'Questionnaire' },
  insight: { icon: 'signal', label: 'Answer from your deals' }, triage: { icon: 'inbox', label: 'Inbox triage' }, booked: { icon: 'meet', label: 'Meeting booked' },
  segmentProposal: { icon: 'people', label: 'Segment' }, journeyProposal: { icon: 'journey', label: 'Journey' },
}
const ms = iso => (iso ? Date.parse(iso) : 0) || 0

export const lastAt = c => c.messages?.length ? c.messages[c.messages.length - 1].createdAt || c.createdAt : c.createdAt
const lastReply = c => [...(c.messages || [])].reverse().find(m => m.role === 'assistant')

// 'working' | 'needs' | 'unread' | null. open: the chat on screen now is never unread.
export function chatStatus(c, open) {
  if (c.pending) return 'working'
  const r = lastReply(c)
  if (!r) return null
  if (ASKS.has(r.kind) && !r.pickedId) return 'needs'
  if (!open && ms(r.createdAt) > ms(c.lastReadAt)) return 'unread'
  return null
}
export const STATUS_WORDS = { working: 'Raya is working', needs: 'Waiting on you', unread: 'New reply' }

// What the chat made, newest first: [{ icon, label }]. A skill result names its skill when the message carries it.
export function outputsOf(c, skillName = id => id) {
  return (c.messages || []).filter(m => m.role === 'assistant' && OUTPUT[m.kind]).reverse()
    .map(m => m.kind === 'skillRun' ? { icon: 'brain', label: skillName(m.skillId) } : OUTPUT[m.kind])
}

export const whenOf = c => rel(lastAt(c))
export const isArchived = c => !!c.archivedAt
// Recents order: pinned first, then by last activity. Archived chats are left out.
/* Conversations (9 Nov 2026, Mothi: "why still team threads & recents are separate"). 1 list for every conversation: a chat with
   Raya, or a team conversation where several agents hand work to each other (handoff.js). Same order for both: pinned chats first,
   then by last activity. A team conversation is told apart by its faces, not by a second list.
   Entry: { kind: 'chat' | 'team', id, title, at, to, c? , t? }. */
const threadAt = t => t.messages?.length ? t.messages[t.messages.length - 1].createdAt || t.createdAt : t.createdAt
export function conversationsOf(chats, threads = []) {
  const a = chats.filter(c => !isArchived(c)).map(c => ({ kind: 'chat', id: c.id, title: c.title, at: lastAt(c), pinned: !!c.pinned, to: '/chat/' + c.id, c }))
  const b = threads.map(t => ({ kind: 'team', id: t.id, title: t.title, at: threadAt(t), pinned: false, to: '/team-thread/' + t.id, t }))
  return [...a, ...b].sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) || ms(y.at) - ms(x.at))
}
