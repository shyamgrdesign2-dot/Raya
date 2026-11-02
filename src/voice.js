/* Your voice (Proposed, 18 Oct 2026, after Unify's "Written in your voice": copy draws on the user's voice and past outreach,
   and the user reviews before send. Reference capture from the build brief, no video id).
   Learned in this browser only, from 2 things the user did: drafts they edited (the text before and after) and drafts they
   sent after editing. Nothing is sent anywhere. state.voice: { edits: [{ draftId, at, before, after }], resetAt }.
   The profile is plain counts over those examples: average length, the greeting and sign-off used most, and words added or cut
   in at least 2 edits. Drafts follow it only once there are VOICE_NEED examples and Writing style is 'In my tone'. */
import { prefsOf } from './account'

// Proposed setting, <TBD: source>. Examples needed before drafts follow the profile.
const VOICE_NEED = 3
// Edits kept. The oldest drop out first.
const KEEP = 20
const GREET = /^(hi|hey|hello|dear|good (morning|afternoon)|morning)\b/i
const SIGN = /^(thanks|thank you|best|cheers|regards|best regards|kind regards|warmly|talk soon|all the best)\b[ ,!.]*$/i
// Short words and the template's own glue are never counted as a habit.
const STOP = new Set('the and for you your our that this with are was were have has had but not all can will just from into about what when then than they them their there here its it\'s i\'m we\'re'.split(' '))

const after = (iso, since) => !since || (Date.parse(iso) || 0) > (Date.parse(since) || 0)
const nonEmpty = body => String(body || '').split('\n').map(x => x.trim()).filter(Boolean)
const words = t => (String(t || '').toLowerCase().match(/[a-z][a-z']+/g) || []).filter(w => w.length > 2 && !STOP.has(w))
const mode = list => { const c = new Map(); for (const x of list) if (x) c.set(x, (c.get(x) || 0) + 1); return [...c.entries()].sort((a, b) => b[1] - a[1])[0] || null }

/* 1 body in parts: greeting word ('Hi'), sign-off line ('Thanks,') or null, the name line, and the middle text. */
function bodyParts(body) {
  const lines = nonEmpty(body)
  const greet = lines.length && GREET.test(lines[0]) ? GREET.exec(lines[0])[0].replace(/^./, c => c.toUpperCase()) : null
  const name = lines.length > 1 ? lines.at(-1) : null
  const sign = lines.length > 2 && SIGN.test(lines.at(-2)) ? lines.at(-2) : null
  const middle = lines.slice(greet ? 1 : 0, lines.length - (name ? 1 : 0) - (sign ? 1 : 0)).join(' ')
  return { greet, sign, name, middle }
}

// Every example since the last reset: the edits, then edited drafts that were sent and have no edit on file.
function voiceExamples(state) {
  const v = state?.voice || {}, since = v.resetAt
  const edits = (Array.isArray(v.edits) ? v.edits : []).filter(x => x?.after && after(x.at, since))
  const seen = new Set(edits.map(x => x.draftId))
  const sent = (Array.isArray(state?.drafts) ? state.drafts : []).filter(d => d?.status === 'sent' && d.edited && d.body && !seen.has(d.id) && after(d.sentAt, since))
    .map(d => ({ draftId: d.id, at: d.sentAt, before: null, after: d.body }))
  return [...edits, ...sent]
}

/* The profile: { n, need, ready, avgWords, greet, sign, added, cut }. added and cut: words changed in at least 2 edits, most first. */
export function voiceProfile(state) {
  const ex = voiceExamples(state), n = ex.length
  const parts = ex.map(x => bodyParts(x.after))
  const avgWords = n ? Math.round(parts.reduce((t, p) => t + p.middle.split(/\s+/).filter(Boolean).length, 0) / n) : null
  const g = mode(parts.map(p => p.greet)), s = mode(parts.map(p => p.sign))
  const add = new Map(), cut = new Map()
  for (const x of ex) {
    if (!x.before) continue
    const b = new Set(words(bodyParts(x.before).middle)), a = new Set(words(bodyParts(x.after).middle))
    for (const w of a) if (!b.has(w)) add.set(w, (add.get(w) || 0) + 1)
    for (const w of b) if (!a.has(w)) cut.set(w, (cut.get(w) || 0) + 1)
  }
  const habit = m => [...m.entries()].filter(([, k]) => k >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w]) => w)
  return {
    n, need: VOICE_NEED, ready: n >= VOICE_NEED, avgWords,
    // A greeting or sign-off counts once it is the user's choice in at least half the examples.
    greet: g && g[1] * 2 >= n ? g[0] : null, sign: s && s[1] * 2 >= n ? s[0] : null,
    added: habit(add), cut: habit(cut),
  }
}

// Whether new drafts follow the profile now: In my tone, and enough examples.
const voiceOn = (state, prof = voiceProfile(state)) => prefsOf(state).ownTone !== false && prof.ready

/* What the draft says about its tone, stored on the draft when it is written: { on, n, need, off }.
   off: Writing style is 'Plain and neutral', so Raya does not learn into drafts. */
export function voiceStamp(state) {
  const prof = voiceProfile(state), off = prefsOf(state).ownTone === false
  return { on: !off && prof.ready, n: prof.n, need: prof.need, off }
}
export function voiceLabel(v) {
  if (!v) return ''
  if (v.off) return 'Plain and neutral, as set in Writing style'
  if (v.on) return `Written in your voice · learned from ${v.n} ${v.n === 1 ? 'example' : 'examples'}`
  return `Plain tone, learning your voice (${Math.min(v.n, v.need)} of ${v.need} examples)`
}

/* The profile applied to the template's own text (never to a signal sentence, a name or the pitch facts the user set):
   greeting, sign-off, words the user cuts, and how many opening lines fit the length they write. */
export function voiceShape(state) {
  const prof = voiceProfile(state), on = voiceOn(state, prof)
  const strip = t => !on || !prof.cut.length ? t : prof.cut.reduce((x, w) => x.replace(new RegExp(`\\b${w}\\b\\s?`, 'gi'), ''), t).replace(/\s+([.,?])/g, '$1').replace(/\s{2,}/g, ' ').trim()
  return {
    on, greet: (on && prof.greet) || 'Hi', sign: on ? prof.sign : null, strip,
    // Default 2 opening lines. A short writer gets 1, a long one 3.
    maxLines: !on || prof.avgWords == null ? 2 : prof.avgWords < 45 ? 1 : prof.avgWords > 90 ? 3 : 2,
  }
}

// 1 edit on a Raya draft: the new state.voice. Same draft again replaces its edit, so 1 draft is 1 example.
export function withEdit(state, draft, nextBody, at = new Date().toISOString()) {
  if (!draft?.id || !nextBody || nextBody === draft.body) return state?.voice || { edits: [] }
  const v = state?.voice || {}, edits = (Array.isArray(v.edits) ? v.edits : []).filter(x => x?.draftId !== draft.id)
  const before = edits.length === (v.edits || []).length ? draft.body : (v.edits || []).find(x => x?.draftId === draft.id)?.before || draft.body
  return { ...v, edits: [...edits, { draftId: draft.id, at, before, after: nextBody }].slice(-KEEP) }
}
// Reset: examples before now no longer count. Edits are cleared too.
export const voiceReset = (state, at = new Date().toISOString()) => ({ edits: [], resetAt: at })

/* The profile in plain words for Settings: 1 line per thing learned. Empty when nothing is learned yet. */
export function voiceLines(prof) {
  if (!prof.n) return []
  return [
    prof.avgWords != null && `Your emails run about ${prof.avgWords} words between the greeting and your name.`,
    prof.greet ? `You open with "${prof.greet}".` : 'No greeting habit yet.',
    prof.sign ? `You sign off with "${prof.sign}".` : 'No sign-off habit yet.',
    prof.added.length ? `Words you add: ${prof.added.join(', ')}.` : null,
    prof.cut.length ? `Words you cut: ${prof.cut.join(', ')}.` : null,
    !prof.added.length && !prof.cut.length ? 'No word habits yet. A word counts once you add or cut it in 2 edits.' : null,
  ].filter(Boolean)
}
