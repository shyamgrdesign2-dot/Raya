/* Inbox triage (Proposed, after the earlier live app: "Reads the mail you allow, sorts what needs a human, drafts the rest").
   Pure: derives EmailThread views from mail that already exists in the seed (data.js INBOX_THREADS points at EmailMessages and email
   Tasks), and builds the reply drafts. Nothing here sends. Imports data.js, model.js and time.js only.
   EmailThread (derived, never stored): { id (thr_), whoId, whatId, from, subject, snippet, at, bucket, why, reply? }. */
import { EMAIL_MESSAGES, INBOX_THREADS, seedOpps } from './data'
import { accountIdOf, accountName, firstName, newId, personById, whoName } from './model'

export const BUCKETS = [['needs', 'Needs you'], ['draft', 'Drafted for your yes'], ['fyi', 'FYI']]

// 'Priya: "Procurement will need the full security pack."' reads as the quote. A Task with no quote reads as its Subject.
const quoteOf = subject => (/"([^"]+)"/.exec(subject || '') || [])[1] || subject || ''

// Every thread the triage reads, newest first. An email Task is read from the seed deals, so its date is the seed's.
export function inboxThreads() {
  const tasks = Object.fromEntries(seedOpps().flatMap(o => o.activity || []).filter(x => x.TaskSubtype === 'Email').map(x => [x.Id, x]))
  return INBOX_THREADS.map(t => {
    const m = t.messageId ? EMAIL_MESSAGES.find(x => x.Id === t.messageId) : null, k = t.taskId ? tasks[t.taskId] : null
    if (!m && !k) return null
    const p = personById(t.whoId), incoming = m ? m.Incoming : /^[^:]+:\s*"/.test(k.Subject || '')
    const at = m ? m.MessageDate : k.CreatedDate || (k.ActivityDate ? k.ActivityDate + 'T12:00:00' : null)
    return {
      id: t.id, whoId: t.whoId, whatId: t.whatId, accountId: accountIdOf(p), from: incoming ? whoName(t.whoId) : 'You',
      subject: t.subject || accountName(accountIdOf(p)) || whoName(t.whoId), snippet: m ? m.TextBody : quoteOf(k.Subject), at, incoming,
      bucket: t.bucket, why: t.why, reply: t.reply || null,
    }
  }).filter(Boolean).sort((a, b) => Date.parse(b.at || 0) - Date.parse(a.at || 0))
}

// The reply draft for a 'draft' thread: a Draft (DATA_MODEL section 4) with origin 'triage' and its threadId. Waits for approval.
export function triageDraft(t, s) {
  const p = personById(t.whoId)
  return {
    id: newId('drf'), origin: 'triage', threadId: t.id, status: 'pending', whoId: t.whoId, whatId: t.accountId || null, toAddress: p?.Email || '',
    subject: `Re: ${t.subject}`, body: [`Hi ${firstName(p)},`, '', ...(t.reply || []), '', s.user?.Name || 'Ben'].join('\n'),
  }
}

// The thread's draft already in state (pending or sent), so a second triage never drafts the same reply twice.
export const draftFor = (s, threadId) => (s.drafts || []).find(d => d.origin === 'triage' && d.threadId === threadId && d.status !== 'skipped') || null

// Pending triage drafts a chat holds: the ones its triage cards list.
export function chatTriageDrafts(s, chat) {
  const ids = new Set((chat?.messages || []).filter(m => m.kind === 'triage').flatMap(m => m.draftIds || []))
  return (s.drafts || []).filter(d => ids.has(d.id) && d.status === 'pending')
}

// 'send', 'send it', 'yes send', 'send them', 'send all', 'ok send'.
export const isSendWord = t => /^\s*(?:(?:yes|ok|okay|sure)[,.]?\s+)?send(?:\s+(?:it|them|all|both|now|all of them))?\s*[.!]?\s*$/i.test(t || '')
export const isTriageAsk = t => /\b(triage|sort|clean up|go through|check)\b.*\b(inbox|mail|email|emails)\b|\binbox\b/i.test(t || '')
