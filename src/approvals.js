/* Stage approvals (Proposed, 18 Oct 2026, after Rox OMPhKYQD3lw @ 3:18 and @ 4:28 to 5:06). Pure module, no store.
   A forward move that leaves a gated stage does not move the deal. It opens an approval request with the phases of every gated stage
   it leaves. Each phase needs `required` approvals from its named approvers. 1 rejection ends the request. The deal moves only after
   the last phase passes, so board totals change only then. Who may act: a named approver of the open phase, who did not submit it and
   has not decided it yet, and whose role may approve a manager's write (admin.js canApprove, the same rule as the Team queue).
   State: state.stageApprovals (an array of requests, data/approvals.js). A repeat workspace starts from the seed log; a new one from none. */
import { STAGES, USERS } from './data'
import { newId } from './model'
import { now } from './time'
import { canApprove, roleOf } from './admin'
import { SEED_APPROVALS, STAGE_APPROVALS } from './data/approvals'

export const approvalsOf = s => Array.isArray(s.stageApprovals) ? s.stageApprovals : s.stage === 'new' ? [] : SEED_APPROVALS
export const nameOf = (s, id) => id === s.user?.Id ? s.user.Name : USERS.find(u => u.Id === id)?.Name || 'Someone'
export const namesOf = (s, ids) => { const n = ids.map(id => nameOf(s, id)); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' or ' + n[n.length - 1] }

// The phases a move from `from` to `to` needs: 1 set per gated stage it leaves, in order. [] when nothing is gated or the move goes back.
export function phasesFor(from, to) {
  const i = STAGES.indexOf(from), j = STAGES.indexOf(to)
  if (i < 0 || j <= i) return []
  return STAGES.slice(i, j).flatMap(st => (STAGE_APPROVALS[st]?.phases || []).map(p => ({ ...p, stage: st })))
}
export const ruleText = (s, stage) => {
  const ph = STAGE_APPROVALS[stage]?.phases
  if (!ph) return ''
  return `Leaving ${stage} needs ${ph.map((p, k) => `${ph.length > 1 ? `phase ${k + 1}: ` : ''}${p.required} ${p.required === 1 ? 'approval' : 'approvals'} from ${namesOf(s, p.approvers)}`).join(', then ')}.`
}

// The open request on a deal: waiting, and the deal still sits in the stage it asked to leave. A request whose deal moved some other way reads as withdrawn.
export const pendingOf = (s, o) => approvalsOf(s).find(r => r.oppId === o.Id && r.status === 'waiting' && r.from === o.StageName) || null
export const statusOf = (r, o) => r.status === 'waiting' && o && r.from !== o.StageName ? 'withdrawn' : r.status
export const STATUS_LABEL = { waiting: 'Waiting approval', approved: 'Approved', rejected: 'Rejected', withdrawn: 'Withdrawn' }

// Can the signed-in user decide this request now? { ok, why }.
export function canAct(s, r, o) {
  if (statusOf(r, o) !== 'waiting') return { ok: false, why: '' }
  const ph = r.phases[r.phase], me = s.user?.Id
  if (!ph.approvers.includes(me)) return { ok: false, why: `Waiting for ${namesOf(s, ph.approvers)}.` }
  if (r.submittedBy === me) return { ok: false, why: `You sent this for approval, so ${namesOf(s, ph.approvers.filter(x => x !== me)) || 'another approver'} decides.` }
  if (r.decisions.some(d => d.phase === r.phase && d.by === me)) return { ok: false, why: 'You already approved this phase.' }
  if (!canApprove(roleOf(s), 'manager')) return { ok: false, why: 'Your role cannot approve stage moves. A manager or an admin can.' }
  return { ok: true, why: '' }
}

export const newRequest = (s, o, to) => ({ id: newId('apv'), oppId: o.Id, from: o.StageName, to, phases: phasesFor(o.StageName, to), phase: 0, status: 'waiting', submittedAt: now(), submittedBy: s.user.Id, decisions: [], decidedAt: null })

// A decision. Returns { list, done } where done is 'moved' (the last phase passed), 'next' (on to the next phase), 'rejected' or 'counted'.
export function decide(s, id, verdict, comment = '') {
  let done = 'counted'
  const list = approvalsOf(s).map(r => {
    if (r.id !== id) return r
    const d = { id: newId('apd'), phase: r.phase, by: s.user.Id, verdict, comment: comment.trim(), at: now() }
    const decisions = [...r.decisions, d]
    if (verdict === 'rejected') { done = 'rejected'; return { ...r, decisions, status: 'rejected', decidedAt: d.at } }
    const yes = decisions.filter(x => x.phase === r.phase && x.verdict === 'approved').length
    if (yes < r.phases[r.phase].required) return { ...r, decisions }
    if (r.phase + 1 < r.phases.length) { done = 'next'; return { ...r, decisions, phase: r.phase + 1 } }
    done = 'moved'; return { ...r, decisions, status: 'approved', decidedAt: d.at }
  })
  return { list, done }
}
