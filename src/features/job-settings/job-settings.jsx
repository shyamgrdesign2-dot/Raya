import { useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetBody, SheetContent, SheetNavHeader } from '@/components/ui/sheet'
import { ConfirmDialog } from '@/components/patterns/page-frames'
import { Icon } from '@/components/icons'
import { AgentOutput } from '@/components/Outputs'
import { fmtCredits } from '@/billing'
import { fmtWhen } from '@/time'
import { jobRunRevertPlan } from './run-model'

export function JobRunHistory({ runs, earlier, active, onOpen, fallbackRef }) {
  return <section data-job-run-history="" aria-labelledby="job-runs-heading">
    <header><h2 id="job-runs-heading" tabIndex={-1} ref={fallbackRef}>Run history</h2>
      <span>{runs.length} {runs.length === 1 ? 'recorded run' : 'recorded runs'}</span></header>
    {runs.length ? <ul>
      {runs.map(run => <li key={run.id || run.at}><button type="button"
        aria-label={`Open run: ${run.output?.headline || 'Job output'}`} aria-haspopup="dialog" aria-expanded={active === run.id}
        onClick={event => onOpen(run.id, event.currentTarget)}>
        <span data-job-run-icon=""><Icon name="history" size="sm" variant="bulk" /></span>
        <span data-job-run-identity=""><strong>{run.output?.headline || 'Job output'}</strong><time dateTime={run.at}>{fmtWhen(run.at)}</time></span>
        {run.revertedAt && <Badge variant="neutral">Reverted</Badge>}
        {run.sample && <Badge variant="ai">Sample</Badge>}
        <Icon name="right" size="sm" />
      </button></li>)}
    </ul> : <p>No recorded runs yet.</p>}
    {earlier > 0 && <p>{earlier} {earlier === 1 ? 'earlier run has' : 'earlier runs have'} no saved output.</p>}
  </section>
}

export function JobRunSheet({ run, record, state, job, onClose, onRevert, returnFocus, fallbackRef }) {
  const [confirm, setConfirm] = useState(false)
  const revert = useRef(null)
  const plan = jobRunRevertPlan(state, job.id, run.id)
  const charge = state.billing?.ledger?.find(item => item.reason === 'run' && item.runId === run.id)
  const draftCount = record?.draftIds?.length
  function restoreFocus(event) {
    event.preventDefault()
    const opener = returnFocus.current
    const target = opener?.isConnected ? opener : fallbackRef.current
    target?.focus({ preventScroll: true })
  }

  return <>
    <Sheet open onOpenChange={open => { if (!open && !confirm) onClose() }}>
      <SheetContent data-job-run-sheet="" onCloseAutoFocus={restoreFocus} showCloseButton={false}>
        <SheetNavHeader onBack={onClose} backLabel="Close" icon="history" title="Job run"
          description={`${fmtWhen(run.at)}, ${run.revertedAt ? 'Reverted' : 'Completed'}`} />
        <SheetBody data-job-run-sheet-body="">
          {run.revertedAt && <p role="status" data-job-run-note="">Pending drafts from this run were removed. The audit entry remains.</p>}
          <dl>
            <div><dt>Run ID</dt><dd>{run.id}</dd></div>
            {record?.specV != null && <div><dt>Instructions version</dt><dd>{record.specV}</dd></div>}
            <div><dt>Credits</dt><dd>{charge ? fmtCredits(-charge.delta) : run.seeded ? '0' : 'Unavailable'}</dd></div>
            {draftCount != null && <div><dt>Drafts generated</dt><dd>{draftCount}</dd></div>}
          </dl>
          <section aria-label="Run output"><AgentOutput entry={run} when={false} /></section>
          {plan.length > 0 && <div data-job-revert="">
            <Button type="button" variant="tonal" theme="neutral" ref={revert} onClick={() => setConfirm(true)}>
              <Icon name="undo" size="sm" />Revert this run
            </Button>
            <p>Removes the {plan.length} pending {plan.length === 1 ? 'draft' : 'drafts'} from this run. Credits already spent stay on the ledger.</p>
          </div>}
        </SheetBody>
      </SheetContent>
    </Sheet>
    <ConfirmDialog open={confirm} returnFocusRef={revert} title="Revert this run?"
      description="The pending drafts from this run will be removed from Review. The run history and credit charge will stay."
      onOpenChange={setConfirm} primary={{ label: "Revert run", onSelect: onRevert }} />
  </>
}
