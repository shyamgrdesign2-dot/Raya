// Conductor OSS export (10 Nov 2026, .pipeline/adr/ADR-003.md). No browser, no server: exports every seeded automation and 1 agent,
// then checks the shape Conductor needs and the ADR-002 rules. Writes the JSON to tests/.artifacts/conductor/ for the backend.
// Run: node tests/conductor-export.test.mjs
import fs from 'fs'
import { loadSrc, suite, ART } from './lib.mjs'
const { ok, done } = suite('conductor-export')
const { toConductor, agentWorkflow } = await loadSrc('engine/conductor.js')
const DIR = ART + 'conductor/'; fs.mkdirSync(DIR, { recursive: true })

// Task types in the Conductor OSS docs, read 10 Nov 2026 (system tasks, operators, AI tasks), plus SIMPLE workers.
const TYPES = new Set(['SIMPLE', 'HTTP', 'INLINE', 'EVENT', 'WAIT', 'HUMAN', 'SWITCH', 'DO_WHILE', 'SUB_WORKFLOW', 'TERMINATE', 'FORK_JOIN', 'JOIN', 'SET_VARIABLE', 'LLM_CHAT_COMPLETE', 'CALL_MCP_TOOL'])
// Every task in a list, depth first, with the list it sits in.
function* all(tasks) { for (const t of tasks) { yield [t, tasks]; for (const c of Object.values(t.decisionCases || {})) yield* all(c); if (t.defaultCase) yield* all(t.defaultCase); if (t.loopOver) yield* all(t.loopOver) } }
function check(label, tasks) {
  const list = [...all(tasks)].map(([t]) => t)
  const refs = list.map(t => t.taskReferenceName)
  ok(`${label}: every taskReferenceName is unique`, new Set(refs).size === refs.length, refs.filter((r, i) => refs.indexOf(r) !== i).join(', '))
  ok(`${label}: every task type is a Conductor OSS type`, list.every(t => TYPES.has(t.type)), list.filter(t => !TYPES.has(t.type)).map(t => t.type).join(', '))
  const llmRefs = new Set(list.filter(t => t.type === 'LLM_CHAT_COMPLETE').map(t => t.taskReferenceName))
  ok(`${label}: rules route: no SWITCH reads a model's output`, list.filter(t => t.type === 'SWITCH').every(t => ![...llmRefs].some(r => JSON.stringify(t.inputParameters).includes('${' + r + '.'))))
  // People approve: an email send sits right after a HUMAN task in the same list.
  ok(`${label}: every email send waits on a HUMAN approval first`, [...all(tasks)].filter(([t]) => t.name === 'raya_send_email').every(([t, l]) => l[l.indexOf(t) - 1]?.type === 'HUMAN'))
  return list
}

const S = await loadSrc('src/data/automations.js')
const seeds = ['a1', 'a2', 'a3', 'a4', 'a5'].map(id => S.autoOf(id)).filter(Boolean)
ok('5 seeded automations load', seeds.length === 5, seeds.map(a => a.id).join(','))
for (const a of seeds) {
  const def = a.draft || S.liveDef(a), out = toConductor(a, def)
  fs.writeFileSync(DIR + a.id + '.json', JSON.stringify(out, null, 2))
  ok(`${a.id}: a WorkflowDef with schemaVersion 2 and tasks`, out.workflowDef.schemaVersion === 2 && out.workflowDef.tasks.length > 0 && out.workflowDef.name === 'raya_' + a.id)
  check(a.id, out.workflowDef.tasks)
}
// The journey: each branch becomes a SWITCH whose cases are exactly its paths, and the goal is checked at the start and after waits.
const a5 = S.autoOf('a5'), j = toConductor(a5, a5.draft).workflowDef
const sw = [...all(j.tasks)].map(([t]) => t).filter(t => t.type === 'SWITCH' && ['waitFor', 'split', 'abtest'].includes(t.name))
ok('a5: 3 branch SWITCHes (wait until, split, A/B)', sw.length === 3, sw.map(t => t.name).join(','))
ok('a5: goal checked at the start', j.tasks[0].name === 'raya_check_goal')
ok('a5: goal checked again on both paths after Wait until', Object.values(sw.find(t => t.name === 'waitFor').decisionCases).every(c => c[0]?.name === 'raya_check_goal'))
const slack = [...all(j.tasks)].map(([t]) => t).find(t => t.type === 'CALL_MCP_TOOL')
ok('a5: the Slack step calls the Slack MCP server', slack?.inputParameters.mcpServer === 'Slack' && slack.inputParameters.method === 'post')

// Agent creation: a loop toward the goal, a model picks from a fixed list, a worker checks the pick, writes wait on a person.
const ag = agentWorkflow({ id: 'sachin', name: 'Sachin', goal: 'Meeting booked', moves: [{ id: 'draft_reply', label: 'Draft a reply', writes: true }, { id: 'offer_times', label: 'Offer meeting times', writes: true }, { id: 'research', label: 'Research the company' }] })
fs.writeFileSync(DIR + 'agent-sachin.json', JSON.stringify(ag, null, 2))
const loop = ag.tasks[0]
ok('agent: 1 DO_WHILE loop with a turn limit', loop.type === 'DO_WHILE' && loop.inputParameters.maxTurns === 10)
ok('agent: the move SWITCH reads the checked move, not the model', loop.loopOver.find(t => t.type === 'SWITCH').inputParameters.move.includes('turn_check.output'))
ok('agent: a move off the list stops the agent', loop.loopOver.find(t => t.type === 'SWITCH').defaultCase[0].type === 'TERMINATE')
ok('agent: moves that write wait on a HUMAN approval', ['draft_reply', 'offer_times'].every(m => loop.loopOver.find(t => t.type === 'SWITCH').decisionCases[m][0].type === 'HUMAN'))
check('agent', ag.tasks)
console.log('JSON written to ' + DIR)
await done()
