/* Authority follows the channel (23 Oct 2026, after Rox Tether: an outside agent gets 403 CHANNEL_REQUIRED for the actions that need a person
   in the app). Slack, WhatsApp, email replies and MCP clients can read, suggest and draft. Send, approve, delete and pay happen in Raya only:
   the outside channel gets a handle and a deep link to the card, never the power to act. */
const APP = 'app'
const APP_ONLY = ['send', 'approve', 'delete', 'pay']
export const allowed = (action, channel = APP) => channel === APP || !APP_ONLY.includes(action)

// Handles, not copies: what an outside channel gets back is the record's id and a link into Raya, so the record stays the 1 copy.
const deepLink = path => `${typeof location === 'undefined' ? '' : location.origin + location.pathname}#${path}`
export const channelRequired = (action, path) => ({ ok: false, status: 403, code: 'CHANNEL_REQUIRED', action, open: deepLink(path),
  message: `${action[0].toUpperCase() + action.slice(1)} happens in Raya. Open the link to do it there.` })
