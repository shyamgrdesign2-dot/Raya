/* Setup guide (redesigned 22 Oct 2026 after growth.design onboarding case studies). Every step ticks itself from what the user did,
   never from a click on it. Shown to every user, new or repeat. go: a route; need: an app to connect instead.
   - Endowed progress: "Create your workspace" is done the moment you sign in, so nobody starts at 0.
   - Value first: steps are ordered so the aha moment (approve a change with its source) comes right after data is in.
   - Every step says why it matters in 1 line (why), so the next action is worth doing. */
import { has, briefUnlocked } from './connect'
import { crmOf } from './crm'
import { setupOf } from './setup'

export function guideOf(s) {
  const approved = (s.reviewItems || []).some(u => u.status === 'applied') || crmOf(s).suggestions.some(x => x.status === 'applied') || (s.drafts || []).some(d => d.status === 'sent')
  const sections = [
    { id: 'data', label: 'Get your data in', steps: [
      { id: 'workspace', title: 'Create your workspace', why: 'Done when you signed in.', done: !!s.session },
      { id: 'email', title: 'Connect your email', why: 'Raya builds people, companies and deals from your threads.', done: has(s, 'email'), need: 'email' },
      { id: 'calendar', title: 'Connect your calendar', why: 'Every external meeting gets a prep brief and a summary.', done: has(s, 'calendar'), need: 'calendar' },
      { id: 'crm', title: 'Bring your deals', why: 'Connect your old CRM or import a spreadsheet.', done: has(s, 'crm') || !!setupOf(s)?.doneAt, go: '/setup' },
    ] },
    { id: 'see', label: 'See Raya work', steps: [
      { id: 'approve', title: 'Approve a suggested change', why: 'See the words it came from, then approve it in 1 click.', done: approved, go: '/for-review' },
      { id: 'decide', title: 'Edit or skip a suggestion', why: 'Correct a wrong guess. Raya learns from it.', done: crmOf(s).suggestions.some(x => x.status === 'skipped' || x.edited) || (s.reviewItems || []).some(u => u.status === 'skipped' || u.edited), go: '/for-review' },
      { id: 'brief', title: 'Read your morning brief', why: '1 page each morning: what moved and what needs you.', done: !!s.brief?.readAt, go: '/brief' },
    ] },
    { id: 'yours', label: 'Make it yours', steps: [
      { id: 'edit', title: 'Edit a field yourself', why: 'Your edit is pinned. Raya can suggest, never overwrite.', done: crmOf(s).history.some(h => h.by === 'you'), go: '/pipeline' },
      { id: 'invite', title: 'Invite a teammate', why: 'Raya works best when the whole team sells from it.', done: (s.invites || []).some(i => !i.revokedAt), go: '/settings/team' },
      { id: 'hire', title: 'Hire an AI agent', why: 'Hand a job like renewals or follow-ups to an agent.', done: s.agents.some(a => a.visibility !== 'shared'), go: '/agents/explore' },
    ] },
  ]
  // Blocked (10 Nov 2026, docs/get-started-ux-2026-11-10.md): an open step that cannot be done yet says what unlocks it, and its
  // action goes to the unlock instead of a page with nothing to do. Up next never points at a blocked step while another is open.
  const pending = (s.reviewItems || []).some(u => u.status === 'pending') || crmOf(s).suggestions.some(x => x.status === 'pending')
  const crm = has(s, 'crm'), noCrm = why => ({ blocked: why, need: 'crm', go: undefined })
  const wait = { blocked: 'Nothing waiting yet. New suggestions arrive as email and meetings come in.', need: undefined, go: undefined }
  const suggest = !pending && (crm ? wait : noCrm('Unlocks when your CRM is connected. Suggestions come from its open deals.'))
  const block = {
    approve: suggest, decide: suggest,
    brief: !s.brief?.issuedAt && (!crm ? noCrm('Unlocks when your CRM is connected. The brief reads its deals.')
      : (s.opps || []).length && !briefUnlocked(s) && { blocked: 'Your first brief comes after you keep a first result from an agent.', need: undefined, go: '/agents/explore' }),
  }
  for (const t of sections) for (const x of t.steps) if (!x.done && block[x.id]) Object.assign(x, block[x.id])
  for (const t of sections) { t.total = t.steps.length; t.done = t.steps.filter(x => x.done).length }
  const steps = sections.flatMap(t => t.steps)
  // tabs: the old name, kept so older callers and tests that count by tab keep working.
  return { sections, tabs: sections, steps, done: steps.filter(x => x.done).length, total: steps.length }
}
