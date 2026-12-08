import './stage-path.css'
/* Stage path, shared by every record with a status flow (user, 8 Dec 2026): deals (stages) and leads (statuses). 1 row of steps:
   done steps filled, the current one coloured and labelled, later ones quiet. A step with onMove is a button; the move goes through
   the record's own edit, so gates still apply. An outcome off the path (Closed Lost, Unqualified) shows on the right instead.
   steps: string[]. current: string. outcome: { label, tone: 'won' | 'lost' } | null. meta: what to say on the right (ReactNode). */
export function StagePath({ steps, current, outcome, meta, onMove, label = 'Stage' }) {
  const at = steps.indexOf(current)
  return <div data-stage-path="">
    <ol aria-label={label}>
      {steps.map((step, index) => {
        const state = outcome?.tone === 'won' ? 'done' : at < 0 ? 'next' : index < at ? 'done' : index === at ? 'current' : 'next'
        const move = onMove && index !== at ? () => onMove(step) : undefined
        const inner = <><span data-stage-bar="" /><span data-stage-label="">{step}</span></>
        return <li key={step} data-step={state}>
          {move ? <button type="button" onClick={move} aria-label={`Move to ${step}`}>{inner}</button>
            : <span aria-current={state === 'current' ? 'step' : undefined}>{inner}</span>}
        </li>
      })}
    </ol>
    <span data-stage-meta="">
      {outcome ? <strong data-outcome={outcome.tone}>{outcome.label}</strong>
        : <><strong>{at >= 0 ? `Step ${at + 1} of ${steps.length}` : current}</strong>{meta}</>}
    </span>
  </div>
}
