/* Conductor OSS export (10 Nov 2026, Mothi: "use conductor-oss.org for workflow engine & agent creation"). Proposed in
   .pipeline/adr/ADR-003.md. Pure functions: Raya's automation model in, Conductor WorkflowDefs out. No server is called; the
   backend registers these. The UI says nothing about Conductor (18 Oct 2026 rule, adr-conductor-format.md).
   Task types used, all listed in the Conductor OSS docs (read 10 Nov 2026): SWITCH, WAIT, HUMAN, HTTP, INLINE, SUB_WORKFLOW,
   TERMINATE, DO_WHILE, SIMPLE, LLM_CHAT_COMPLETE, CALL_MCP_TOOL. AI tasks need conductor.integrations.ai.enabled=true.
   ADR-002 holds: rules route (SWITCH on a worker's rule check, never on a model), AI writes (LLM tasks fill text only), goals end
   (a goal check after the start and after every wait), people approve (HUMAN before anything that leaves Raya).
   Worker names (raya_*) are the backend's contract. They do not exist yet. */
import { isBranching } from '../src/data/journey'
import { actionOf } from '../src/data/journeyApps'

const ref = s => 'step_' + s.id.replace(/\W/g, '_')
const dur = (n, unit = 'days') => `${n} ${/hour/.test(unit) ? 'hours' : 'days'}`
const ctx = { recordId: '${workflow.input.recordId}', object: '${workflow.input.object}', automationId: '${workflow.input.automationId}' }
const human = (r, what) => ({ name: 'raya_approval', taskReferenceName: r + '_approval', type: 'HUMAN', inputParameters: { ...ctx, what } })
const simple = (name, r, input = {}) => ({ name, taskReferenceName: r, type: 'SIMPLE', inputParameters: { ...ctx, ...input } })
const llm = (r, instructions) => ({ name: 'raya_write', taskReferenceName: r, type: 'LLM_CHAT_COMPLETE', inputParameters: { ...ctx, llmProvider: '${workflow.input.llmProvider}', model: '${workflow.input.model}', instructions, messages: [{ role: 'user', message: '${' + r + '_facts.output.context}' }] } })
// The goal and exit rules, checked by a worker against CRM records. A record that meets one leaves.
function goalGate(def, at) {
  if (!def.goal && !def.exits?.length) return []
  const r = 'goal_' + at
  return [simple('raya_check_goal', r, { goal: def.goal || null, exits: def.exits || [] }),
    { name: 'leave_if_met', taskReferenceName: r + '_switch', type: 'SWITCH', evaluatorType: 'value-param', expression: 'met', inputParameters: { met: '${' + r + '.output.met}' },
      decisionCases: { true: [{ name: 'leave', taskReferenceName: r + '_leave', type: 'TERMINATE', inputParameters: { terminationStatus: 'COMPLETED', terminationReason: 'Met the goal or an exit rule' } }] }, defaultCase: [] }]
}

function tasksOf(steps, def) {
  const out = []
  for (const s of steps) {
    const r = ref(s)
    if (s.type === 'agent') out.push(simple('raya_read_context', r + '_facts', { reads: s.inputs || [] }), llm(r, s.text))
    else if (s.type === 'email') out.push(simple('raya_read_context', r + '_facts', { reads: ['emails', 'meetings'] }), llm(r, s.text), human(r, 'email'), simple('raya_send_email', r + '_send', { to: s.to || 'Main contact', subject: s.subject || '', body: '${' + r + '.output.result}' }))
    else if (s.type === 'update' || s.type === 'create') out.push(simple('raya_crm_suggest', r, { kind: s.type, field: s.field || null, target: s.target || null, text: s.text }))
    else if (s.type === 'task' || s.type === 'call' || s.type === 'linkedin') out.push(simple('raya_create_task', r, { kind: s.type, title: s.title || s.text, dueDays: s.due ?? 1 }))
    else if (s.type === 'wait') out.push({ name: 'wait', taskReferenceName: r, type: 'WAIT', inputParameters: { duration: dur(s.amount || 1, s.unit) } }, ...goalGate(def, r))
    else if (s.type === 'http') out.push({ name: 'http', taskReferenceName: r, type: 'HTTP', inputParameters: { http_request: { uri: s.url || '', method: s.method || 'POST', body: s.body || '' } } })
    else if (s.type === 'code') out.push(simple('raya_python_sandbox', r, { code: s.code || '' }))
    else if (s.type === 'assign') out.push({ name: 'agent_' + s.agent, taskReferenceName: r, type: 'SUB_WORKFLOW', subWorkflowParam: { name: 'raya_agent_' + s.agent, version: 1 }, inputParameters: { ...ctx, goal: def.goal || null } })
    else if (s.type === 'app') {
      const a = actionOf(s.app, s.action) || {}
      if (a.write) out.push(human(r, `${s.app}: ${a.label}`))
      out.push({ name: 'app_' + s.app.replace(/\W/g, '_').toLowerCase(), taskReferenceName: r, type: 'CALL_MCP_TOOL', inputParameters: { ...ctx, mcpServer: s.app, method: s.action, arguments: { text: s.text || '', channel: s.channel || null } } })
    } else if (s.type === 'branch') out.push(simple('raya_check_rule', r + '_rule', { rule: { kind: 'field', field: s.field, op: s.op, value: s.value } }),
      { name: 'if_else', taskReferenceName: r, type: 'SWITCH', evaluatorType: 'value-param', expression: 'holds', inputParameters: { holds: '${' + r + '_rule.output.holds}' },
        decisionCases: { true: [] }, defaultCase: [{ name: 'stop', taskReferenceName: r + '_stop', type: 'TERMINATE', inputParameters: { terminationStatus: 'COMPLETED', terminationReason: 'Condition not met' } }] })
    else if (isBranching(s)) {
      // Each branch: a deterministic pick (a worker reading the CRM, or a hash for A/B), then a SWITCH on the path id.
      let pick
      if (s.type === 'waitFor') pick = [{ name: 'wait_for', taskReferenceName: r + '_wait', type: 'WAIT', inputParameters: { duration: dur(s.days || 3), event: s.event || 'Reply' } },
        { name: 'which_path', taskReferenceName: r + '_pick', type: 'INLINE', inputParameters: { evaluatorType: 'graaljs', happened: '${' + r + '_wait.output.happened}', expression: `(function(){ return { path: $.happened ? '${s.paths[0].id}' : '${(s.paths.find(p => p.timeout) || s.paths[1]).id}' } })()` } }]
      else if (s.type === 'abtest') pick = [{ name: 'ab_draw', taskReferenceName: r + '_pick', type: 'INLINE', inputParameters: { evaluatorType: 'graaljs', recordId: '${workflow.input.recordId}', shares: s.paths.map(p => [p.id, Number(p.share) || 0]),
        expression: `(function(){ var h = 7, id = String($.recordId) + '${s.id}'; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; var n = h % 100; for (var j = 0; j < $.shares.length; j++) { if (n < $.shares[j][1]) return { path: $.shares[j][0] }; n -= $.shares[j][1] } return { path: $.shares[$.shares.length - 1][0] } })()` } }]
      else pick = [simple('raya_pick_path', r + '_pick', { paths: s.paths.map(p => ({ id: p.id, rule: p.rule || null, other: !!p.other })) })]
      out.push(...pick, { name: s.type, taskReferenceName: r, type: 'SWITCH', evaluatorType: 'value-param', expression: 'path', inputParameters: { path: '${' + r + '_pick.output.path}' },
        decisionCases: Object.fromEntries(s.paths.map(p => [p.id, [...(s.type === 'waitFor' ? goalGate(def, r + '_' + p.id) : []), ...tasksOf(p.steps, def)]])), defaultCase: [] })
    }
  }
  return out
}

// 1 automation or journey, as a Conductor WorkflowDef. The trigger, goal and exits travel beside it in `raya`, since Conductor starts
// workflows by API, not from a trigger field.
export function toConductor(a, def) {
  return {
    workflowDef: { name: 'raya_' + a.id, description: a.name, version: a.liveV || 1, schemaVersion: 2, restartable: true, ownerEmail: 'workflows@raya.ai',
      inputParameters: ['recordId', 'object', 'automationId', 'llmProvider', 'model'], tasks: [...goalGate(def, 'start'), ...tasksOf(def.steps, def)],
      timeoutPolicy: 'TIME_OUT_WF', timeoutSeconds: 0 },
    raya: { trigger: def.trigger, entry: def.entry || null, goal: def.goal || null, exits: def.exits || [], object: a.object },
  }
}

/* Agent creation (ADR-002 rule 4): an agent is a workflow that loops toward its goal. Each turn a model picks 1 move from a fixed
   list, a worker checks the pick is on the list and inside limits, a SWITCH runs that move, and a goal check ends the loop.
   moves: [{ id, label, writes }]. A move that writes waits for a HUMAN approval. */
export function agentWorkflow({ id, name, goal, moves, maxTurns = 10 }) {
  const turn = 'turn'
  return {
    name: 'raya_agent_' + id, description: `${name}: works toward "${goal}" with ${moves.length} allowed moves`, version: 1, schemaVersion: 2, ownerEmail: 'workflows@raya.ai',
    inputParameters: ['recordId', 'object', 'goal', 'llmProvider', 'model'],
    tasks: [{ name: 'agent_loop', taskReferenceName: turn, type: 'DO_WHILE', inputParameters: { maxTurns },
      loopCondition: `if ($.${turn}['iteration'] < $.maxTurns && !$.${turn}_goal['met']) { true; } else { false; }`,
      loopOver: [
        simple('raya_read_context', turn + '_facts', { reads: ['emails', 'meetings', 'notes', 'signals'] }),
        { name: 'choose_move', taskReferenceName: turn + '_choose', type: 'LLM_CHAT_COMPLETE', inputParameters: { ...ctx, llmProvider: '${workflow.input.llmProvider}', model: '${workflow.input.model}',
          instructions: `Pick exactly 1 move id from: ${moves.map(m => m.id).join(', ')}. Goal: ${goal}. Answer with the id and 1 line why.`, messages: [{ role: 'user', message: '${' + turn + '_facts.output.context}' }] } },
        simple('raya_check_move', turn + '_check', { allowed: moves.map(m => m.id), pick: '${' + turn + '_choose.output.result}' }),
        { name: 'run_move', taskReferenceName: turn + '_move', type: 'SWITCH', evaluatorType: 'value-param', expression: 'move', inputParameters: { move: '${' + turn + '_check.output.move}' },
          decisionCases: Object.fromEntries(moves.map(m => [m.id, [...(m.writes ? [human(turn + '_' + m.id, m.label)] : []), simple('raya_move_' + m.id, turn + '_' + m.id + '_run')]])),
          defaultCase: [{ name: 'stop', taskReferenceName: turn + '_stop', type: 'TERMINATE', inputParameters: { terminationStatus: 'COMPLETED', terminationReason: 'The model picked a move that is not allowed' } }] },
        simple('raya_check_goal', turn + '_goal', { goal }),
      ] }],
  }
}
