// Every seeded date in Raya is a timestamp relative to now, formatted en-GB. No hard-coded weekday labels.
export const SESSION_GAP_MS = 30 * 60 * 1000

export const now = () => new Date().toISOString()
export const hoursAgo = n => new Date(Date.now() - n * 3600e3).toISOString()
// n = 0 is today, a negative n is a future day: daysAgo(-1, 10) is tomorrow at 10:00.
export const daysAgo = (n, hour = 9, min = 0) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(hour, min, 0, 0); return d.toISOString() }

const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
const dayOffset = iso => Math.round((dayStart(Date.parse(iso)) - dayStart(Date.now())) / 864e5)
export const isToday = iso => dayOffset(iso) === 0
export const isTomorrow = iso => dayOffset(iso) === 1
const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
// '14:05'
export const fmtClock = iso => hhmm(new Date(iso))

// 'just now', '5 min ago', '4h ago', 'yesterday', '3 days ago'. Days count calendar days.
export function rel(iso) {
  const t = Date.parse(iso), ms = Date.now() - t
  if (!(ms >= 60e3)) return 'just now'
  if (ms < 3600e3) return Math.floor(ms / 60e3) + ' min ago'
  if (ms < 864e5) return Math.floor(ms / 3600e3) + 'h ago'
  const d = Math.max(1, Math.round((dayStart(Date.now()) - dayStart(t)) / 864e5))
  return d === 1 ? 'yesterday' : d + ' days ago'
}

// 'Sunday 11 Oct'
export const fmtDay = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })

// '13 Nov 2026', from a 'YYYY-MM-DD' date (deal close dates). Read as a local date, so the day never shifts.
export const fmtDate = ymd => ymd ? new Date(ymd + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set'

// 'Sun 11 Oct, 17:00'
export function fmtTime(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + hhmm(d)
}

// 'Today, 11:00', 'Tomorrow, 10:00', else 'Tue 6 Oct, 14:00'
export const fmtWhen = iso => isToday(iso) ? 'Today, ' + hhmm(new Date(iso)) : isTomorrow(iso) ? 'Tomorrow, ' + hhmm(new Date(iso)) : fmtTime(iso)

// Morning brief (P10). hoursBefore('...T08:00', 6) is 02:00 the same day.
export const hoursBefore = (iso, h) => new Date(Date.parse(iso) - h * 3600e3).toISOString()
// A local clock time such as '8:00' on today's date, moved by dayShift days.
const atClock = (time, dayShift = 0) => { const [h, m] = String(time).split(':').map(Number); const d = new Date(); d.setDate(d.getDate() + dayShift); d.setHours(h || 0, m || 0, 0, 0); return d }
// The latest local {time} at or before now, and the next one after now.
export const lastDelivery = (time = '8:00') => { const d = atClock(time); return (d.getTime() > Date.now() ? atClock(time, -1) : d).toISOString() }
const nextDelivery = (time = '8:00') => { const d = atClock(time); return (d.getTime() > Date.now() ? d : atClock(time, 1)).toISOString() }
// 'tomorrow 8:00'
export const deliveryLabel = (time = '8:00') => `${isToday(nextDelivery(time)) ? 'today' : 'tomorrow'} ${time}`
// Whole local calendar days from iso to today: 0 is today, 1 is yesterday.
export const dayDiff = iso => Math.round((dayStart(Date.now()) - dayStart(Date.parse(iso))) / 864e5)
const pad = n => String(n).padStart(2, '0')
// Local 'YYYY-MM-DD'
export const ymd = iso => { const d = new Date(iso); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) }
// '2 Oct'
export const dayMonth = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/* Workdays and slots (outbound run, calendar.js). Local time. Saturday and Sunday are never workdays. */
const weekend = d => d.getDay() === 0 || d.getDay() === 6
// n weekdays forward, clock kept. n = 0: the same day if it is a weekday, else the next weekday.
export function addWorkdays(iso, n) {
  const d = new Date(iso)
  if (!(n > 0)) { while (weekend(d)) d.setDate(d.getDate() + 1); return d.toISOString() }
  for (let left = n; left > 0;) { d.setDate(d.getDate() + 1); if (!weekend(d)) left-- }
  return d.toISOString()
}
// The same local day at 'HH:MM'.
export const atTime = (iso, hm) => { const [h, m] = String(hm).split(':').map(Number); const d = new Date(iso); d.setHours(h || 0, m || 0, 0, 0); return d.toISOString() }
// n workdays at 00:00, from that day if it is a weekday, else from the next weekday.
export function workdays(iso, n = 5) {
  const out = []
  for (let d = addWorkdays(atTime(iso, '00:00'), 0); out.length < n; d = addWorkdays(d, 1)) out.push(d)
  return out
}
// n workdays from today at 'HH:MM'. n = 0: today if it is a weekday, else the next weekday. A negative n counts back from that day.
// Seeded meetings use it, so a seeded meeting never lands on a Saturday or Sunday.
export function workdayAt(n, hm) {
  const d = new Date(addWorkdays(now(), 0))
  if (n >= 0) return atTime(addWorkdays(d.toISOString(), n), hm)
  for (let left = -n; left > 0;) { d.setDate(d.getDate() - 1); if (!weekend(d)) left-- }
  return atTime(d.toISOString(), hm)
}
// The latest local {time} on weekday dow (0 Sunday to 6 Saturday) at or before now. Seeded weekly runs use it.
export function lastWeekly(dow, time) {
  const [h, m] = String(time).split(':').map(Number), d = new Date()
  d.setHours(h || 0, m || 0, 0, 0)
  while (d.getDay() !== dow || d.getTime() > Date.now()) d.setDate(d.getDate() - 1)
  return d.toISOString()
}
// 'Fri 16 Oct'
export const fmtShortDay = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
// 'Friday at 14:00'
export const fmtWeekdayClock = iso => new Date(iso).toLocaleDateString('en-GB', { weekday: 'long' }) + ' at ' + hhmm(new Date(iso))
// '13 to 19 Oct 2026', '28 Sep to 2 Oct 2026', '29 Dec 2026 to 2 Jan 2027'. Fixed month names, so every browser reads 'Sep'.
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function fmtRange(a, b) {
  const x = new Date(a), y = new Date(b), dm = d => d.getDate() + ' ' + MON[d.getMonth()]
  if (x.getFullYear() !== y.getFullYear()) return `${dm(x)} ${x.getFullYear()} to ${dm(y)} ${y.getFullYear()}`
  if (x.getMonth() !== y.getMonth()) return `${dm(x)} to ${dm(y)} ${y.getFullYear()}`
  return `${x.getDate()} to ${dm(y)} ${y.getFullYear()}`
}

// '42 s' or '2 min 5 s'
export function fmtDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000))
  return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + (s % 60) + ' s'
}

/* Data model formatters (DATA_MODEL section 4: dates are ISO in data, formatted at render). */
// '5 min ago', '4h ago', '1d ago', '3d ago': a signal's age at `at` (ms, default now). Whole units, rounded down.
export function fmtAgo(iso, at = Date.now()) {
  const ms = Math.max(0, at - Date.parse(iso))
  if (ms < 3600e3) return Math.max(1, Math.floor(ms / 60e3)) + ' min ago'
  if (ms < 864e5) return Math.floor(ms / 3600e3) + 'h ago'
  return Math.floor(ms / 864e5) + 'd ago'
}
// 'February': the local month name of iso.
export const fmtMonth = iso => new Date(iso).toLocaleDateString('en-GB', { month: 'long' })
// Whole local calendar days from today to a 'YYYY-MM-DD' date: 0 is today, 1 is tomorrow, negative is past.
export const daysUntil = d => d ? -dayDiff(String(d).slice(0, 10) + 'T12:00:00') : null
// A 'YYYY-MM-DD' date as a local-noon ISO time, so formatting and day maths never shift the day.
export const noonOf = d => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toISOString() : null
