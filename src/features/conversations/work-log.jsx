import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon as RayaIcon } from '@/components/icons'
import { ShimmerStatus } from '@/components/ui/shimmer-status'
import { threadShell } from '@/app/flags'

/* The work log (chat structure review, 8 Dec 2026, after Claude's collapsed reasoning and tool calls).
   Every reply that does work reads in 1 order: who (the answer head), how (this log, 1 line, collapsed), what (the answer itself).
   The log's 1 line sits in the answer head when the head has a slot for it, else at the top of the body. Opened, it lists the steps
   1 below another on a rail, and each step carries its own reasoning and tool calls, so nothing about the process sits loose in
   the answer. Used by job runs (Outputs.jsx RunCard) and the outbound run (OutboundRun.jsx); any agent's run uses the same shape.

   State, for the log and for each step:
   run      working now (shimmer in the line, a pulse on the rail)
   you      waiting on you (an approval or a connect)
   done     finished
   failed   broke on this step
   stopped  you stopped it here
   wait     not started yet
   skipped  never reached, or not needed */

const LEAD = { done: 'checklist', failed: 'warn', stopped: 'pause', you: 'hourglass' }
const MARK = { done: 'check', failed: 'warn', stopped: 'pause' }

/* The 1 line: icon, the summary, a chevron. While running the summary shimmers. */
export function WorkLogToggle({ state, label, open, onToggle }) {
  const lead = LEAD[state]
  return (
    <button type="button" className="tool-call-head" data-work-log-toggle="" data-run-disclosure={state} aria-expanded={open} onClick={onToggle}>
      {/* Thread shell (client, 9 Dec 2026, "like Codex / Perplexity"): a plain spinner and plain words while it works, no shimmer. */}
      {lead ? <RayaIcon name={lead} size="xs" /> : <i data-work-log-pulse="" data-work-log-spin={threadShell ? '' : undefined} aria-hidden="true" />}
      {state === 'run' && !threadShell ? <ShimmerStatus label={label} announce={false} /> : <span>{label}</span>}
      <RayaIcon name="chev" size="xs" data-run-chev="" />
    </button>
  )
}

/* A verb icon per step (thread shell), read from the step's first word unless the step names one: reads and searches are quiet,
   writes and waits stand out. */
const VERB = [[/^(read|reading|pulled|opened|looked)/i, 'file'], [/^(search|searched|found|finding|checked|checking|tested|matched)/i, 'search'],
  [/^(draft|drafted|writing|wrote|write)/i, 'edit'], [/^(update|updated|prepared|changed|imported|created)/i, 'record'],
  [/^(approve|wait|waiting)/i, 'hourglass'], [/^(sent|send|sending)/i, 'mail']]
const verbIcon = s => s.icon || VERB.find(([re]) => re.test(s.label))?.[1] || 'checklist'

/* The steps on a rail. steps: [{ label, state, meta?, items?: node[] }]. Items are WorkLogNote and WorkLogTool, in the order they happened. */
export function WorkLog({ steps, label = 'Steps' }) {
  return (
    <ol data-work-log="" aria-label={label}>
      {steps.map((s, i) => (
        <li key={i} data-work-log-step={s.state}>
          <span data-work-log-marker="" aria-hidden="true">{threadShell
            ? (s.state === 'run' ? <i data-work-log-spin="" /> : <RayaIcon name={s.state === 'failed' ? 'warn' : s.state === 'you' ? 'hourglass' : verbIcon(s)} size="xs" />)
            : MARK[s.state] ? <RayaIcon name={MARK[s.state]} size="xs" /> : <i />}</span>
          <div data-work-log-main="">
            <p data-work-log-line="">
              <span data-work-log-label="">{s.label}</span>
              {s.meta && <span data-work-log-meta="">{s.meta}</span>}
            </p>
            {s.items?.length > 0 && <div data-work-log-items="">{s.items}</div>}
          </div>
        </li>
      ))}
    </ol>
  )
}

/* A line of the agent's reasoning inside a step. */
export const WorkLogNote = ({ children }) => <p data-work-log-note="">{children}</p>

/* 1 tool call inside a step: its icon (an app logo or an icon node), the call, what it touched, and where it is. */
export function WorkLogTool({ icon, name, detail, state }) {
  return (
    <p data-work-log-tool={state}>
      {icon && <span data-work-log-tool-icon="" aria-hidden="true">{icon}</span>}
      <span data-work-log-tool-name="">{name}</span>
      {detail && <span data-work-log-tool-detail="">{detail}</span>}
      <span data-work-log-tool-state="">{state === 'done' ? 'Done' : state === 'run' ? 'Running' : 'Next'}</span>
    </p>
  )
}

/* The whole thing for a reply: the line in the head slot (or inline), the rail under it when open. Collapsed by default, like Claude,
   so the answer stays in view; a failed or stopped run opens itself so you see where it ended. */
export function WorkLogBlock({ slot, state, label, steps, defaultOpen }) {
  const [open, setOpen] = useState(null)
  const expanded = open ?? (defaultOpen ?? (state === 'failed' || state === 'stopped'))
  const toggle = <WorkLogToggle state={state} label={label} open={expanded} onToggle={() => setOpen(!expanded)} />
  return (
    <div data-work-log-block="">
      {slot ? createPortal(toggle, slot) : toggle}
      {expanded && <WorkLog steps={steps} />}
    </div>
  )
}
