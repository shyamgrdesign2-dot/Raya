/* Decision records (10 Nov 2026, Mothi: "is artifacts, data models, agents everything strictly following
   kognitos.com/deterministic-ai" and then "Yes, build them"). The page's 4 tests: repeatable, traceable, replayable, honest about doubt.
   This module is the shared part: what a run read, a short fingerprint of it, and a way to run the same rule on the same input again.
     capture(state, fn)   runs fn and keeps the top-level parts of state it read. That copy is the run's input.
     hashOf(x)            8 hex characters over x with its keys in A to Z order. Same value, same fingerprint, on any machine.
     decisionId(at, key)  a readable id for 1 record: DEC-2026-11-10-1a2b3c.
   Confidence is a level from evidence (jobs.js confidenceOf), never a model score or an invented percentage. So the threshold is a
   level too: LEVELS, and clears(level, min).
   Pure: no store, no page, no clock. The caller passes the time in. */

// Keys in A to Z order at every depth, so 2 objects with the same values give the same text.
const stable = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(key => [key, v[key]])) : v)

// FNV-1a, 32 bit. A fingerprint for comparing 2 results, not a security hash.
export function hashOf(x) {
  const text = typeof x === 'string' ? x : stable(x) || ''
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return (h >>> 0).toString(16).padStart(8, '0')
}

/* Run fn against state and keep what it read. The result is worked out a second time from the saved copy, so the record's output is
   the output of exactly the input that is stored: a value that does not survive saving (undefined, a Date) cannot make a replay differ. */
export function capture(state, fn) {
  const seen = {}
  fn(new Proxy(state, { get(target, key) { if (typeof key === 'string' && key in target) seen[key] = target[key]; return target[key] } }))
  const input = JSON.parse(JSON.stringify(seen))
  return { input, out: fn(input) }
}

export const decisionId = (at, key) => `DEC-${String(at).slice(0, 10)}-${hashOf(String(key)).slice(0, 6)}`

/* The threshold. A write from an AI step goes through on its own only when the step's confidence clears the automation's level and the
   field is set to Auto. 'never' sends every such write to a person. */
export const LEVELS = [['high', 'High confidence only'], ['medium', 'Medium and up'], ['never', 'Never. Always ask a person']]
const RANK = { low: 0, medium: 1, high: 2 }
const clears = (level, min = 'high') => min !== 'never' && RANK[level] >= (RANK[min] ?? 2)
/* How 1 record change leaves a run. 1 rule, used by every automation:
     blocked  the field is not in the fields this automation may change
     auto     the field is set to Auto, and the value is fixed or the AI step's confidence clears the level
     review   everything else: it waits for a person in Approvals
   doubt: the field is Auto but the AI step was not sure enough, so a person decides. */
export function writeMode({ allowed, autonomy, fromAi, level, min = 'high' }) {
  if (!allowed) return { mode: 'blocked', doubt: false }
  const sure = !fromAi || (!!level && clears(level, min))
  return autonomy === 'auto' && sure ? { mode: 'auto', doubt: false } : { mode: 'review', doubt: autonomy === 'auto' }
}
export const levelWord = level => ({ high: 'High', medium: 'Medium', low: 'Low' })[level] || 'None'

/* Agent versions (10 Nov 2026). An agent decides at run time, so it is not a fixed rule. What can be versioned is what it was told:
   its prompt, the rules from chat, its tools and its tuning. Every change to those is a new version, and every run keeps the version
   it ran under, so a result always points at the instructions that produced it.
     agent.specV          the current version number (none: 1)
     agent.specVersions   [{ v, at, by, hash, changed: [part], spec }], oldest first, the last 20 */
const SPEC_PARTS = [['prompt', 'prompt'], ['instructions', 'rules from chat'], ['tools', 'tools'], ['tuning', 'tuning'], ['brief', 'brief'], ['sendMode', 'send mode']]
const specOf = agent => Object.fromEntries(SPEC_PARTS.filter(([k]) => agent[k] !== undefined).map(([k]) => [k, agent[k]]))
export const specV = agent => agent.specV || 1
export const specVersions = agent => agent.specVersions?.length ? agent.specVersions : [{ v: 1, at: agent.createdAt || null, by: agent.ownerId || null, hash: hashOf(specOf(agent)), changed: [], spec: specOf(agent) }]
// next is the agent after a change. When what it was told is the same, next comes back as it is.
export function withSpec(prev, next, by, at) {
  const before = specOf(prev), after = specOf(next), hash = hashOf(after)
  if (hashOf(before) === hash) return next
  const changed = SPEC_PARTS.filter(([k]) => hashOf(before[k] ?? null) !== hashOf(after[k] ?? null)).map(([, label]) => label), v = specV(prev) + 1
  return { ...next, specV: v, specVersions: [...specVersions(prev), { v, at, by: by || null, hash, changed, spec: after }].slice(-20) }
}
