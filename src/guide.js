/* Setup guide (redesigned 22 Oct 2026 after growth.design onboarding case studies). Every step ticks itself from what the user did,
   never from a click on it. Shown to every user, new or repeat. go: a route; need: an app to connect instead.
   - Endowed progress: "Create your workspace" is done the moment you sign in, so nobody starts at 0.
   - Value first: steps are ordered so the aha moment (approve a change with its source) comes right after data is in.
   - Every step says why it matters in 1 line (why), so the next action is worth doing. */
import { has } from './connect'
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
      { id: 'edit', title: 'Edit a field yourself', why: 'Your edit is pinned. Raya can suggest, never overwrite.', done: crmOf(s).history.some(h => h.by === 'you'), go: '/crm/deals' },
      { id: 'invite', title: 'Invite a teammate', why: 'Raya works best when the whole team sells from it.', done: (s.invites || []).some(i => !i.revokedAt), go: '/settings/team' },
      { id: 'hire', title: 'Hire an AI teammate', why: 'Hand a job like renewals or follow-ups to a teammate.', done: s.agents.some(a => a.visibility !== 'shared'), go: '/agents/explore' },
    ] },
  ]
  for (const t of sections) { t.total = t.steps.length; t.done = t.steps.filter(x => x.done).length }
  const steps = sections.flatMap(t => t.steps)
  // tabs: the old name, kept so older callers and tests that count by tab keep working.
  return { sections, tabs: sections, steps, done: steps.filter(x => x.done).length, total: steps.length }
}
