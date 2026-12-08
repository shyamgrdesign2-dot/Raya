/* The signed-in person and where Raya reaches them (Proposed, after the earlier live app, 13 Oct 2026).
   Pure helpers: sessions, sign-in links, channels, preferences, scopes, invites and reminders. Imports data.js, model.js and time.js only.
   Shapes are in DATA_MODEL.md section 4: Session (ses_), Invite (ivt_), Reminder (rem_). Preferences and channel links sit on User.raya. */
import { NEEDS } from './data'
import { newId } from './model'
import { fmtClock, isToday, isTomorrow, now } from './time'

/* ---------- Channels ---------- */
// Raya reaches the user on Slack and Telegram. Slack first: revenue teams live there.
export const CHANNELS = [
  { id: 'slack', label: 'Slack', logo: 'Slack', line: 'Message Raya from Slack, in any workspace you add it to.' },
  { id: 'telegram', label: 'Telegram', logo: 'Telegram', line: 'Message Raya from Telegram, on any device.' },
]
export const channelLabel = id => CHANNELS.find(c => c.id === id)?.label || 'Slack'
// Links the Contact rows copy. The prototype opens nothing. <TBD: source> for the real bot and app links.
export const CHANNEL_LINK = { slack: 'https://raya.ai/open/slack', telegram: 'https://raya.ai/open/telegram' }

// A channel link: { linked, handle, linkedAt, saidHiAt }. Missing means not linked.
const noLink = { linked: false, handle: null, linkedAt: null, saidHiAt: null }
export const channelOf = (s, id) => ({ ...noLink, ...(s?.user?.raya?.channels?.[id] || {}) })
export const linkedChannels = s => CHANNELS.filter(c => channelOf(s, c.id).linked).map(c => c.id)

/* ---------- Preferences ---------- */
// The browser's own time zone is the default: real, not invented. Currency follows the seed amounts ($).
// Old IANA aliases some browsers still report map to the current name, so the Timezone list has no duplicate.
const ZONE_ALIAS = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Katmandu': 'Asia/Kathmandu' }
const browserZone = () => { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; return ZONE_ALIAS[z] || z } catch { return 'UTC' } }
export const ZONES = () => [...new Set([browserZone(), 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Singapore', 'Australia/Sydney', 'UTC'])]
// Currencies moved to locale.js (workspace setting, 9 Nov 2026).
// reach: where Raya reaches out first. ownTone: write drafts in the user's tone. Quiet hours default to the live app's sample, off.
export const defaultPrefs = () => ({ timezone: browserZone(), currency: 'USD', quiet: { on: false, from: '23:00', until: '07:00' }, reach: 'slack', ownTone: true, notify: { drafts: true, runs: true, lowCredits: true }, savedAt: null })
export const prefsOf = s => { const d = defaultPrefs(), p = s?.user?.raya?.prefs || {}; return { ...d, ...p, quiet: { ...d.quiet, ...(p.quiet || {}) }, notify: { ...d.notify, ...(p.notify || {}) } } }
export const REACH = [['slack', 'Slack'], ['telegram', 'Telegram'], ['both', 'Both']]
export const reachLabel = r => r === 'both' ? 'Slack and Telegram' : channelLabel(r)
// Where a nudge goes: the first-choice channel when it is linked, else any linked channel, else the app.
export function nudgeChannel(s) {
  const r = prefsOf(s).reach, linked = linkedChannels(s)
  if (r === 'both' && linked.length) return linked.map(channelLabel).join(' and ')
  if (linked.includes(r)) return channelLabel(r)
  return linked.length ? channelLabel(linked[0]) : null
}
const mins = hm => { const [h, m] = String(hm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0) }
// Quiet hours can cross midnight (23:00 to 07:00).
export function inQuietHours(s, at = new Date()) {
  const q = prefsOf(s).quiet
  if (!q.on) return false
  const t = at.getHours() * 60 + at.getMinutes(), a = mins(q.from), b = mins(q.until)
  return a <= b ? t >= a && t < b : t >= a || t < b
}

/* ---------- Sign-up and sign-in methods (Proposed, PLG, 16 Oct 2026) ---------- */
// Anyone can start free: no invite needed. Google signs in at once (simulated consent). Slack and Telegram send a link that lasts 10 minutes.
export const SIGNIN_METHODS = [
  { id: 'google', label: 'Google', logo: 'Google Workspace', link: false },
  { id: 'slack', label: 'Slack', logo: 'Slack', link: true },
  { id: 'telegram', label: 'Telegram', logo: 'Telegram', link: true },
]
export const methodLabel = id => SIGNIN_METHODS.find(m => m.id === id)?.label || channelLabel(id)
/* ?next= from the website (#/signin?next=/agents/explore?a=renewals): where to land after sign-up or sign-in. App routes only:
   a path that starts with 1 '/', whose first part is a known page, with no scheme, no '//' and no backslash. Anything else is dropped. */
const NEXT_ROOTS = ['home', 'brief', 'review', 'inbox', 'activity', 'chat', 'chats', 'threads', 'agents', 'team', 'team-thread', 'automations', 'signals', 'accounts', 'contacts', 'people', 'sequences', 'meetings', 'opportunities', 'vault', 'settings', 'connectors', 'apps', 'demo', 'pipeline', 'events', 'crm', 'tasks', 'artifacts', 'knowledge', 'get-started', 'build', 'import', 'journeys', 'skills']
export function safeNext(raw) {
  if (typeof raw !== 'string') return null
  let v = raw.trim()
  try { if (/^(?:%23)?%2f/i.test(v)) v = decodeURIComponent(v) } catch { return null }
  if (v.startsWith('#')) v = v.slice(1)
  if (!v.startsWith('/') || v.startsWith('//') || /[\\\s]|:\/\//.test(v) || v.length > 300) return null
  const root = v.slice(1).split(/[/?#]/)[0]
  return NEXT_ROOTS.includes(root) ? v : null
}

/* ---------- Sessions and sign-in links ---------- */
// A Session: { id, createdAt, ownerId, via: 'google' | 'slack' | 'telegram', device }. state.session is this browser's, null when signed out.
export const newSession = (ownerId, via) => ({ id: newId('ses'), createdAt: now(), ownerId, via, device: 'This browser' })
// Sign-in links last 10 minutes (live app copy: "Links last ten minutes").
export const LINK_MS = 10 * 60 * 1000
export const linkLeft = login => login?.sentAt ? Date.parse(login.sentAt) + LINK_MS - Date.now() : 0
export const mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') }

/* ---------- Invites ---------- */
// An Invite: { id, createdAt, ownerId, name, code, uses, maxUses, revokedAt }. The limit and uses are Proposed: <TBD: source>.
export const INVITE_LIMIT = 3, INVITE_USES = 5
// A demo link from Taylor Reed, so the invite page works on a fresh browser. Demo seed.
export const DEMO_INVITE = 'RAYADEMO'
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const inviteCode = () => Array.from({ length: 10 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')
export const inviteUrl = code => `${location.origin}${location.pathname}#/invite/${code}`
export const liveInvites = s => (s.invites || []).filter(i => !i.revokedAt)
export const invitesLeft = s => Math.max(0, INVITE_LIMIT - liveInvites(s).length)

/* ---------- Scopes ---------- */
// What each connector lets Raya read and act on, as chips on its Connectors card. Apps not listed read as their needs.
const SCOPES = {
  Salesforce: ['Accounts', 'Contacts', 'Leads', 'Opportunities', 'Tasks'],
  HubSpot: ['Companies', 'Contacts', 'Deals'], HighLevel: ['Contacts', 'Opportunities'], 'Zoho CRM': ['Accounts', 'Contacts', 'Leads', 'Deals'],
  Pipedrive: ['Organizations', 'People', 'Deals'], Attio: ['Companies', 'People', 'Deals'],
  // Google Workspace: the 8 scopes the earlier live app's Workspace screen shows. Mail, Calendar and Docs (Drive, Docs, Sheets) feed Raya's
  // needs; Tasks, Meet and Contacts are shown as granted and not read yet (Proposed).
  'Google Workspace': ['Mail', 'Calendar', 'Drive', 'Docs', 'Sheets', 'Tasks', 'Meet', 'Contacts'],
  Gmail: ['Mail'], Outlook: ['Mail', 'Calendar'], 'Google Calendar': ['Calendar'],
  Zoom: ['Recordings', 'Transcripts'], Gong: ['Recordings', 'Transcripts'],
  Slack: ['Channels you invite Raya to', 'Messages'],
}
// A scope chip's mark (logos.generated.js, open-licence packs). Contacts has no open-licence mark, so its chip shows the word only.
export const SCOPE_LOGO = { Mail: 'Gmail', Calendar: 'Google Calendar', Drive: 'Google Drive', Docs: 'Google Docs', Sheets: 'Google Sheets', Tasks: 'Google Tasks', Meet: 'Google Meet' }
// Google shows an unverified-app screen until Raya passes its review (the earlier live app shows the same note). Copy, Proposed.
export const GOOGLE_APPS = ['Google Workspace', 'Gmail', 'Google Calendar']
export const GOOGLE_NOTE = 'Google will say it has not verified Raya yet. Tap Advanced, then Go to Raya.'
export const scopesOf = app => SCOPES[app] || [...new Set(Object.keys(NEEDS).filter(k => NEEDS[k].apps.includes(app) && NEEDS[k].tab !== false).map(k => NEEDS[k].label))]

/* ---------- Reminders ---------- */
// 'remind me to call Ron at 3pm', '... tomorrow at 9:30', '... in 20 minutes', '... in 2 hours'. Returns { text, dueAt } or null.
export function parseReminder(input, base = new Date()) {
  const m = /^\s*(?:please\s+)?remind me to\s+(.+?)\s+(?:(tomorrow)\s+)?(?:at|by)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(tomorrow)?\s*\.?\s*$/i.exec(input || '')
  if (m) {
    let h = Number(m[3]); const min = Number(m[4] || 0), ap = (m[5] || '').toLowerCase()
    if (h > 23 || min > 59) return null
    if (ap === 'pm' && h < 12) h += 12
    if (ap === 'am' && h === 12) h = 0
    const d = new Date(base); d.setHours(h, min, 0, 0)
    if (m[2] || m[6]) d.setDate(d.getDate() + 1)
    else if (d.getTime() <= base.getTime()) d.setDate(d.getDate() + 1)
    return { text: clean(m[1]), dueAt: d.toISOString() }
  }
  const r = /^\s*(?:please\s+)?remind me to\s+(.+?)\s+in\s+(\d{1,3})\s*(min|mins|minutes?|h|hrs?|hours?)\s*\.?\s*$/i.exec(input || '')
  if (r) {
    const n = Number(r[2]), ms = /^h/i.test(r[3]) ? n * 3600e3 : n * 60e3
    if (!n) return null
    return { text: clean(r[1]), dueAt: new Date(base.getTime() + ms).toISOString() }
  }
  return null
}
const clean = t => t.replace(/[.\s]+$/, '')
export const isReminderAsk = t => /^\s*(?:please\s+)?remind me to\b/i.test(t || '')
export const newReminder = (ownerId, { text, dueAt }, chatId) => ({ id: newId('rem'), createdAt: now(), ownerId, text, dueAt, status: 'open', nudgedAt: null, chatId: chatId || null })
// 'Today 15:00', 'Tomorrow 09:30', else '16 Oct 09:30'.
export const dueLabel = iso => (isToday(iso) ? 'Today ' : isTomorrow(iso) ? 'Tomorrow ' : new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' ') + fmtClock(iso)
