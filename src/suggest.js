/* Flows suggested from how you work (Proposed, 15 Oct 2026, after the Rox tour: "Rox watches how we work and suggests what's worth
   keeping"). Pure. Each suggestion comes from something you did (the event log) or something in your data, says why, and opens the
   custom job builder with the prompt filled in. A suggestion hides once a job with its name exists. */
import { stalls } from './brief'

const n = (s, name, test = () => true) => (s.analytics || []).filter(e => e.name === name && test(e)).length
const times = k => (k === 1 ? 'once' : `${k} times`)

export function suggestions(s) {
  const out = []
  const stalled = (s.opps || []).length ? stalls(s).stalled.length : 0
  if (stalled) out.push({ id: 'noreply', title: 'Re-engage deals that go quiet', why: `${stalled} ${stalled === 1 ? 'deal has' : 'deals have'} gone quiet longer than usual.`,
    prompt: 'When a deal has no reply for 2 weeks, check the last email thread and the last call, work out who is still engaged, draft a re-engagement note to the person most likely to reply, and flag it to me and the deal owner.' })
  const fu = n(s, 'meeting_followup_sent') + (s.drafts || []).filter(d => d.origin === 'meeting' && d.status === 'sent').length
  if (fu) out.push({ id: 'followup', title: 'Draft the follow-up after every meeting', why: `You sent a meeting follow-up ${times(fu)}.`,
    prompt: 'After a meeting ends, draft the follow-up email with what was said, the action items and the next step, and wait for my approval.' })
  const risk = n(s, 'insight_asked', e => e.q === 'risk')
  if (risk) out.push({ id: 'riskmail', title: 'Send the team the forecast risks every Monday', why: `You asked about forecast risk ${times(risk)}.`,
    prompt: 'Every Monday at 9:00, find the deals that put the forecast at risk, with the evidence for each, and draft an email to my team with what each deal needs this week.' })
  const tri = n(s, 'inbox_triaged')
  if (tri) out.push({ id: 'triage', title: 'Triage my inbox every morning', why: `You triaged your inbox ${times(tri)}.`,
    prompt: 'Every day at 8:00, read my inbox, sort it into needs me, drafted for my yes and FYI, and draft the routine replies.' })
  const upd = (s.reviewItems || []).filter(u => u.status === 'approved').length
  if (upd) out.push({ id: 'fields', title: 'Keep deal fields current after calls', why: `You approved ${upd} CRM ${upd === 1 ? 'update' : 'updates'} by hand.`,
    prompt: 'After a meeting ends, read the notes and the call, and propose updates to the deal stage, close date and next step for my approval.' })
  const have = new Set((s.agents || []).map(a => (a.prompt || '').slice(0, 40)))
  return out.filter(x => !have.has(x.prompt.slice(0, 40))).slice(0, 3)
}
