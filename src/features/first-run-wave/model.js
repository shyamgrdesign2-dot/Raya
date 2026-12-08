import { realRole } from '../../admin'
import { appFor, has } from '../../connect'
import { APPROVAL_EVENTS, current } from '../../metrics'
import { setupOf } from '../../setup'

const WEEK = 7 * 24 * 60 * 60 * 1000

export const sessionEvents = state => current(state.analytics)?.events || []

export const memberFirstRun = state => state.stage === 'new' && realRole(state) === 'member'

export function accountEventProps(state) {
  const signup = sessionEvents(state).find(event => event.name === 'signup_completed')
  const elapsed = signup ? Math.max(0, Date.now() - Date.parse(signup.at)) : 0
  return { seat: realRole(state), day_index: Math.floor(elapsed / (24 * 60 * 60 * 1000)) }
}

export function dealsReady(state) {
  return has(state, 'crm') || !!setupOf(state)?.doneAt ||
    Object.keys(state.build?.done || {}).length > 0 ||
    sessionEvents(state).some(event => event.name === 'deals_import_completed' && !event.sample)
}

export function checklistIsDismissed(state) {
  if (state.gettingStartedHidden) return true
  const signup = sessionEvents(state).find(event => event.name === 'signup_completed')
  return !!signup && Date.now() - Date.parse(signup.at) >= 2 * WEEK && !state.firstRun?.checklistRestoredAt
}

export function shouldShowGettingStarted(state, completed) {
  return state.stage === 'new' && !completed && !checklistIsDismissed(state)
}

export function workspaceLabel(state) {
  return state.workspace?.name?.trim() || state.user?.raya?.org?.trim() || 'Raya workspace'
}

export function onboardingGuideOf(state) {
  const events = sessionEvents(state)
  const approval = state.firstApprovalAt || events.find(event => event.name === 'first_approval' ||
    (!event.sample && event.source !== 'sample' && APPROVAL_EVENTS.includes(event.name)))
  const brief = !!state.brief?.readAt || events.some(event => event.name === 'brief_opened')
  const request = state.admin?.requests?.find(item => item.status === 'open' &&
    item.userId === state.user.Id)
  const activeInvite = state.invites?.some(invite => !invite.revokedAt)
  const agent = state.agents?.find(item => item.visibility !== 'shared' && item.schedule &&
    (!item.ownerId || item.ownerId === state.user.Id))
  const connect = {
    id: 'connect', title: 'Connect your deals', done: dealsReady(state),
    detail: dealsReady(state) ? (appFor(state, 'crm') ? appFor(state, 'crm') + ' connected.' : 'Your deals are in Raya.')
      : request ? 'Waiting for your admin to connect your CRM.' : 'Connect a CRM, import a file, or build your pipeline.',
    action: 'Choose a source',
    why: 'Raya reads them to spot risk. Read only.',
  }
  const approve = {
    id: 'approve', title: 'Approve your first update', done: !!approval,
    detail: approval ? 'First update approved.' : 'Check a deal and review the evidence before you approve.',
    action: 'Check my deals',
    why: 'Check 1 change Raya suggests, then approve it.',
  }
  const schedule = {
    id: 'agent', title: 'Give an agent a job', done: !!agent,
    detail: agent ? agent.name + ' has a schedule.' : 'Pick recurring work for one of your agents.',
    action: 'Pick a job',
    why: 'Let an agent check your deals on a schedule.',
  }
  const team = {
    id: 'team', title: 'Bring your team', done: !!(activeInvite || request),
    detail: activeInvite ? 'An invite link is ready.' : request ? 'An admin request was sent.' : 'Create an invite link for your teammates.',
    action: 'Invite teammates',
    why: 'Reps approve updates on their own deals.',
  }
  const daily = {
    id: 'brief', title: 'Read your first brief', done: brief, blocked: !brief && !approval,
    detail: brief ? 'Your first brief was opened.' : approval ? 'See what moved and what needs you.' : 'Your first brief comes after your first approval.',
    action: state.brief?.issuedAt ? 'Open brief' : 'Set brief time',
    why: 'What moved and what needs you, each morning.',
  }
  const mail = {
    id: 'email', title: 'Connect your email', done: has(state, 'email'),
    detail: has(state, 'email') ? appFor(state, 'email') + ' connected.' : 'Connect yours so drafts send from you.',
    action: 'Connect email',
    why: 'Drafts send from your own address.',
  }
  const steps = memberFirstRun(state) ? [mail, approve, daily] : [connect, approve, schedule, team, daily]
  const done = steps.filter(step => step.done).length
  return { steps, done, total: steps.length, next: steps.find(step => !step.done && !step.blocked) }
}
