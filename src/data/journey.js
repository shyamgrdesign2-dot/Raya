/* Journeys (10 Nov 2026, Mothi: "think of it like CleverTap, MoEngage, Netcore which can give complex GTM journeys", then "Automations
   canvas"). A journey is an automation whose steps branch. It stays 1 Def: { trigger, steps, goal?, exits?, entry? }.
   A branching step carries paths: [{ id, label, rule?, share?, timeout?, other?, steps: [Step] }]. Nothing follows a branching step in its own list:
   the run goes down 1 of its paths. Paths never merge, so a Def is a tree and needs no graph store.
   Pure helpers. Imports nothing, so the data store, the page and tests can all use them. */

const BRANCHING = new Set(['split', 'abtest', 'waitFor'])
export const isBranching = s => BRANCHING.has(s?.type)

// Every step, depth first, in reading order: top to bottom, then each path left to right.
export function flatten(steps, out = []) {
  for (const s of steps) { out.push(s); for (const p of s.paths || []) flatten(p.steps, out) }
  return out
}
export const findStep = (def, id) => flatten(def.steps).find(s => s.id === id) || null

// Rebuild a step list with fn applied to every list (the top one and each path's), so edits work at any depth.
function mapLists(steps, fn) {
  return fn(steps).map(s => s.paths ? { ...s, paths: s.paths.map(p => ({ ...p, steps: mapLists(p.steps, fn) })) } : s)
}
export const updateStep = (def, id, patch) => ({ ...def, steps: mapLists(def.steps, list => list.map(s => s.id === id ? { ...s, ...patch } : s)) })
export const removeStep = (def, id) => ({ ...def, steps: mapLists(def.steps, list => list.filter(s => s.id !== id)) })
// at: { parent: stepId | null, path: pathId | null }. Appends to the end of that list. A list that ends in a branch takes nothing more.
export function appendStep(def, at, s) {
  if (!at.parent) return isBranching(def.steps.at(-1)) ? def : { ...def, steps: [...def.steps, s] }
  return { ...def, steps: mapLists(def.steps, list => list.map(x => x.id !== at.parent ? x
    : { ...x, paths: x.paths.map(p => p.id !== at.path || isBranching(p.steps.at(-1)) ? p : { ...p, steps: [...p.steps, s] }) })) }
}

// The 1 line a run follows. pick(step) names the path at each branch (data/journeyFacts.js choosePath reads the CRM to decide).
export function* walk(steps, pick) {
  for (const s of steps) { yield s; if (s.paths?.length) { yield* walk(pick(s).steps, pick); return } }
}

// Paths a new branching step starts with.
const pid = () => 'p' + Math.random().toString(36).slice(2, 8)
export function newPaths(type, s = {}) {
  if (type === 'waitFor') return [{ id: pid(), label: 'Happened', steps: [] }, { id: pid(), label: `No ${(s.event || 'reply').toLowerCase()} in ${s.days || 3} days`, timeout: true, steps: [] }]
  // A split path starts on an activity rule, since every object has activity; change it to a field rule in the panel.
  if (type === 'abtest') return [{ id: pid(), label: 'A', share: 50, steps: [] }, { id: pid(), label: 'B', share: 50, steps: [] }]
  return [newPath(1), { id: pid(), label: 'Everyone else', other: true, steps: [] }]
}
export const newPath = n => ({ id: pid(), label: `Path ${n}`, rule: { kind: 'event', event: 'Reply', days: 7 }, steps: [] })

// Goals, exits and events live with their CRM sources in data/journeyFacts.js.
export const ENTRY = ['Once only', 'Again after 90 days', 'Every time']
