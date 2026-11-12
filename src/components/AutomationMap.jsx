/* Automation canvas (10 Nov 2026). React Flow. Mothi: "can we use React Flow for automations?", "add it", then "think of it like
   CleverTap, MoEngage, Netcore which can give complex GTM journeys" and "Automations canvas".
   Draws the Def as a tree (src/data/journey.js): the trigger, steps down the page, and each branching step's paths side by side,
   each path named on its first line. The goal and exit rules sit beside the trigger.
   Editing: a click on a node opens it in the side panel. In a draft, a "+" ends every open path; a click on it opens the add list in
   the panel. Nothing is dragged: the layout is computed, so a journey always reads top to bottom, left to right.
   Loaded lazily, so React Flow downloads only when the canvas opens. Hidden under 640px. Docs: docs/automations-ux-2026-11-10.md. */
import { useMemo } from 'react'
import { ReactFlow, Background, Controls, Handle, Position, MarkerType } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import Icon from '../icons'
import { Logo } from './ui'
import { actionOf } from '../data/journeyApps'
import { TRIGGERS, STEPS, triggerSummary } from '../data/automations'
import { isBranching } from '../data/journey'
import '../styles/automation-map.css'

const COL = 360, ROW = 170
const WAITS = { email: 'Waits for approval', update: 'Approval', create: 'Approval' }

function StepNode({ data }) {
  if (data.kind === 'add') return (
    <div className={'au-map-add' + (data.on ? ' on' : '')} title={data.title}>
      <Handle className="au-map-handle" type="target" position={Position.Top} isConnectable={false} />
      <Icon name="plus" aria-label={data.title} />
    </div>
  )
  return (
    <div className={'au-map-node' + (data.kind ? ' ' + data.kind : '') + (data.on ? ' on' : '')}>
      <Handle className="au-map-handle" type="target" position={Position.Top} isConnectable={false} />
      <span className="au-map-icon" aria-hidden="true">{data.logo ? <Logo name={data.logo} size={16} /> : <Icon name={data.icon} />}</span>
      <span className="au-map-text"><b>{data.title}</b>{data.text && <span>{data.text}</span>}{data.tag && <em className="au-map-tag">{data.tag}</em>}</span>
      <Handle className="au-map-handle" type="source" position={Position.Bottom} isConnectable={false} />
    </div>
  )
}
const TYPES = { step: StepNode }

// Columns a list needs: 1, or the sum of its last step's paths when it ends in a branch.
const width = list => { const last = list.at(-1); return isBranching(last) ? Math.max(1, last.paths.reduce((n, p) => n + width(p.steps), 0)) : 1 }

function build(def, sel, editing, blocked) {
  const nodes = [], edges = [], arrow = { type: MarkerType.ArrowClosed, width: 16, height: 16 }
  let n = 0
  const edge = (from, to, label) => edges.push({ id: from + '>' + to, source: from, target: to, type: 'smoothstep', markerEnd: arrow, className: 'au-map-edge', ...(label ? { label } : {}) })
  const mid = (width(def.steps) - 1) * COL / 2
  nodes.push({ id: 'trigger', type: 'step', position: { x: mid, y: 0 }, data: { kind: 'trig', icon: TRIGGERS[def.trigger.kind]?.icon || 'bolt', title: 'Trigger', text: triggerSummary(def.trigger), tag: def.entry, on: sel === 'trigger' } })
  if (def.goal) nodes.push({ id: 'goal', type: 'step', position: { x: mid + COL, y: 0 }, data: { kind: 'goal', icon: 'flag', title: `Goal: ${def.goal}`, text: def.exits?.length ? `Also leaves when: ${def.exits.map(x => /^[A-Z][a-z]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x).join(', ')}` : 'Leaves on the goal', on: sel === 'goal' } })
  // Lay out 1 list from column x0, row y, under node prev. label names the path on its first edge.
  const place = (list, x0, y, prev, label, at) => {
    const x = x0 + (width(list) - 1) * COL / 2
    let from = prev, lab = label
    for (const s of list) {
      const m = STEPS[s.type] || { label: s.type, icon: 'bolt' }
      n += 1
      const app = s.type === 'app', why = app && blocked?.(s)
      const tag = why ? 'Blocked: ' + why : s.type === 'branch' ? 'Stops if not met' : s.type === 'waitFor' ? `${s.event || 'Reply'}, up to ${s.days || 3} days` : app && actionOf(s.app, s.action)?.write ? 'Waits for approval' : WAITS[s.type]
      nodes.push({ id: s.id, type: 'step', position: { x, y }, data: { kind: (isBranching(s) ? 'fork' : '') + (why ? ' blocked' : ''), icon: m.icon, logo: app ? s.app : null, title: app ? `${n}. ${s.app}: ${actionOf(s.app, s.action)?.label || 'Pick an action'}` : `${n}. ${m.label}`, text: s.text, tag, on: sel === s.id } })
      edge(from, s.id, lab); from = s.id; lab = null; y += ROW
      if (isBranching(s)) {
        let xi = x0
        for (const p of s.paths) { place(p.steps, xi, y, s.id, p.share != null ? `${p.label}, ${p.share}%` : p.label, { parent: s.id, path: p.id }); xi += width(p.steps) * COL }
        return
      }
    }
    if (editing) {
      const id = `add:${at.parent || 'root'}:${at.path || 'root'}`
      nodes.push({ id, type: 'step', position: { x: x + 160 - 16, y: y - ROW / 2 + 40 }, data: { kind: 'add', title: 'Add a step here', on: sel === id } })
      edge(from, id, lab)
    }
  }
  place(def.steps, 0, ROW, 'trigger', null, { parent: null, path: null })
  // No goal yet (10 Nov 2026): while editing, the goal's spot offers one. Added last, so the step nodes keep their order.
  if (!def.goal && editing) nodes.push({ id: 'goal', type: 'step', position: { x: mid + COL, y: 0 }, data: { kind: 'goal', icon: 'flag', title: 'Add a goal', text: 'Optional. Records stop when they get there.', on: sel === 'goal' } })
  return { nodes, edges }
}

// blocked(step): why an app step cannot run (not connected, write-back off), or null. The node says so.
export default function AutomationMap({ def, sel, onSelect, editing, blocked }) {
  const { nodes, edges } = useMemo(() => build(def, sel, editing, blocked), [def, sel, editing, blocked])
  // Open at 100% on the trigger, the goal and the first step, so the words are readable; pan or zoom out for the rest.
  const fit = useMemo(() => ({ nodes: nodes.filter(x => x.position.y <= ROW && x.data.kind !== 'add').map(x => ({ id: x.id })), padding: 0.4, minZoom: 1, maxZoom: 1 }), [nodes.length])
  return (
    <div className="au-map" role="region" aria-label="Automation canvas">
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={TYPES} attributionPosition="bottom-left" fitView fitViewOptions={fit} minZoom={0.3} maxZoom={1.5}
        nodesDraggable={false} nodesConnectable={false} elementsSelectable zoomOnScroll={false} panOnScroll
        onNodeClick={(_, x) => onSelect(x.id)}>
        <Background gap={16} size={1} />
        <Controls className="au-map-controls" showInteractive={false} position="bottom-right" />
      </ReactFlow>
    </div>
  )
}
