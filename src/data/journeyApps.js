/* Journey app actions (10 Nov 2026, Mothi: "this canvas should able to call all connectors, data models to build complex gtm journeys").
   1 step type, "App action", calls any connector. What it may do comes from that connector's consent (data.js CONSENT): an app whose
   consent writes "Nothing." gets read actions only. Anything that leaves Raya waits in Approvals (ADR-002, rule 5). Slack posts go to
   your own team's channels, as its consent says, so they do not wait.
   A step on an app that is not connected is blocked, never faked. Connecting stays in Settings > Connectors.
   Every connector also feeds Wait until and Split where the CRM holds its data (data/journeyFacts.js EVENT_SOURCES). */
import { APPS, NEEDS, CONSENT } from '../data'

const needOf = app => Object.keys(NEEDS).find(k => NEEDS[k].apps.includes(app) && NEEDS[k].tab !== false)
// write: true leaves Raya, so it waits in Approvals. read: it only fetches.
const BY_NEED = {
  crm: [{ id: 'writeBack', label: 'Write the change back', write: true, needsWriteBack: true }],
  email: [{ id: 'reply', label: 'Draft a reply in the thread', write: true }],
  calendar: [{ id: 'offerTimes', label: 'Offer 3 meeting times', write: true }],
  calls: [{ id: 'lastCall', label: 'Read the last call transcript', read: true }],
  prospects: [{ id: 'enrich', label: 'Find email and title', read: true }, { id: 'lookalikes', label: 'Find people with the same title at the company', read: true }],
  signals: [{ id: 'watch', label: 'Watch the company for new signals', read: true }],
  docs: [{ id: 'findDoc', label: 'Find the latest proposal doc', read: true }],
  chat: [{ id: 'post', label: 'Post to a channel', team: true, field: 'channel' }],
  social: [{ id: 'connect', label: 'Send a connection request', write: true }, { id: 'comment', label: 'Reply to their latest post', write: true }],
  x: [{ id: 'xReply', label: 'Reply to their latest post', write: true }],
  reddit: [{ id: 'redditReply', label: 'Reply in the thread', write: true }],
  data: [{ id: 'usage', label: 'Read product usage for 30 days', read: true }],
  payments: [{ id: 'payments', label: 'Read payments and failed charges', read: true }],
  support: [{ id: 'tickets', label: 'Read open tickets', read: true }],
  engagement: [{ id: 'campaigns', label: 'Read campaign replies', read: true }],
}
export const actionsOf = app => BY_NEED[needOf(app)] || []
export const actionOf = (app, id) => actionsOf(app).find(a => a.id === id) || actionsOf(app)[0] || null
export const consentOf = app => CONSENT[needOf(app)] || null
// Every connector that can do something in a journey, in the Connectors page order.
export const JOURNEY_APPS = APPS.map(a => a.name).filter(n => actionsOf(n).length)

const conn = (state, app) => state?.conn?.[app]
// Whether the step can run, and why not, in words.
export function appStatus(state, s) {
  const a = actionOf(s.app, s.action), c = conn(state, s.app)
  if (!s.app || !a) return { ok: false, text: 'Pick an app and what it should do.' }
  if (c?.status !== 'connected') return { ok: false, text: `${s.app} is ${c?.status === 'expired' ? 'disconnected: its sign-in expired' : 'not connected'}. Connect it in Settings > Connectors.` }
  if (a.needsWriteBack && !c.writeBack) return { ok: false, text: `Write-back to ${s.app} is off. Turn it on in Settings > Connectors.` }
  return { ok: true, text: a.write ? 'Waits in Approvals before it goes out.' : a.team ? 'Posts to your team only. It does not wait.' : 'Reads only. Nothing goes out.' }
}
// What a dry run says this step would do.
export function appDryRun(state, s, recordName) {
  const st = appStatus(state, s), a = actionOf(s.app, s.action)
  if (!st.ok) return { status: 'blocked', text: `Blocked. ${st.text}` }
  if (a.team) return { status: 'ok', text: `Would post to ${s.channel || '#sales'} in ${s.app}: "${s.text || recordName}". Nothing leaves your team.` }
  if (a.write) return { status: 'ok', text: `Would wait in Approvals: ${a.label.toLowerCase()} in ${s.app} for ${recordName}. Nothing goes out until you approve.` }
  return { status: 'ok', text: `Would ${a.label.toLowerCase()} in ${s.app} for ${recordName}. Reads only.` }
}
