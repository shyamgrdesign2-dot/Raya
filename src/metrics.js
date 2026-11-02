
function segments(events = []) {
  const out = []
  for (const e of events) {
    if (e.name === 'stage_start' || !out.length) out.push({ stage: e.stage, start: e.at, events: [] })
    out[out.length - 1].events.push(e)
  }
  return out
}

export const current = events => segments(events).at(-1) || null

// The segment's first_win event: {job, action, chatId, msgId, ttfs_ms}. Home and the chat success strip read it.
export const firstWin = seg => seg?.events.find(e => e.name === 'first_win') || null

// Every event an Approve (or an approved send) logs. The first one is onboarding step 6 and triggers the invite prompt.
// crm_suggestion_approved (22 Oct 2026): approving a field change in the Notifications drawer is an approval too.
export const APPROVAL_EVENTS = ['draft_approved', 'draft_batch_approved', 'brief_update_approved', 'crm_suggestion_approved', 'outbound_approved', 'draft_sent', 'meeting_followup_sent']
export const firstApproval = seg => seg?.events.find(e => APPROVAL_EVENTS.includes(e.name)) || null

