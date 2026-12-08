import { useId, useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import { ConfirmDialog } from '@/components/patterns/page-frames'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { useUnsavedChanges } from '@/lib/unsaved'
import { creditsPerRun, draftFromText, STEPS, triggerSummary } from '@/data/automations'

export function NewAutomationDialog({ prompt, ideas, onClose, onCreate, onBlank }) {
  const [text, setText] = useState(prompt || '')
  const [plan, setPlan] = useState(null)
  const [confirmBlank, setConfirmBlank] = useState(false)
  const committed = useRef(false)
  const box = useRef(null)
  const id = useId()
  const sample = text.trim()
  const guess = sample.length > 8 ? draftFromText(sample).def.trigger : null
  const draft = () => {
    if (!sample) return
    setPlan(draftFromText(sample))
  }
  const restart = () => {
    setText('')
    setPlan(null)
    box.current?.focus()
  }
  useUnsavedChanges(id, {
    scope: 'overlay:automation-idea', label: 'the automation description',
    dirty: () => !committed.current && (sample !== (prompt || '').trim() || Boolean(plan)),
    discard: () => { committed.current = true },
  })
  const accept = () => {
    if (!plan || committed.current) return
    committed.current = true
    onCreate(plan)
  }
  const startBlank = () => { committed.current = true; onBlank() }
  return <><Dialog open onOpenChange={open => { if (!open) onClose() }}>
    <DialogContent data-auto-new="" onCloseAutoFocus={event => event.preventDefault()}>
      <DialogHeader>
        <DialogTitle>New automation</DialogTitle>
        <DialogDescription>Describe what should happen. Test the draft before it can run.</DialogDescription>
      </DialogHeader>
      <div data-auto-new-body="">
        <label htmlFor={id}>Describe the automation</label>
        <Textarea ref={box} id={id} value={text} rows={3} placeholder="When a deal moves to Proposal, draft a recap for the champion"
          onChange={event => { setText(event.target.value); setPlan(null) }}
          onKeyDown={event => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); draft() } }} />
        {guess && <p data-auto-new-starts=""><Icon name="bolt" variant="bold" size="sm" />Starts: {triggerSummary(guess)}</p>}
        {plan
          ? <section data-auto-new-plan="" aria-label="Drafted steps">
            <h3>{plan.name}</h3>
            <ol>{plan.def.steps.map(step => <li key={step.id}>
              <span data-auto-tile=""><Icon name={STEPS[step.type]?.icon || 'flow'} variant="bold" size="sm" /></span>
              <span><strong>{STEPS[step.type]?.label || 'Step'}</strong><span>{step.text}</span></span>
            </li>)}</ol>
          </section>
          : <ul data-auto-ideas="" aria-label="Suggested automation descriptions">{ideas.map(idea => <li key={idea}>
            <Button type="button" variant="outline" size="sm" onClick={() => { setText(idea); box.current?.focus() }}>{idea}</Button>
          </li>)}</ul>}
      </div>
      <DialogFooter data-auto-new-footer="">
        <Button type="button" variant="ghost" size="sm" onClick={() => sample ? setConfirmBlank(true) : startBlank()}>Start blank</Button>
        {plan && <span data-auto-new-cost="">About {creditsPerRun(plan.def)} cr a run</span>}
        {plan
          ? <><Button type="button" variant="tonal" theme="neutral" onClick={restart}>Start over</Button><Button type="button" onClick={accept}>Open draft</Button></>
          : <><Button type="button" variant="tonal" theme="neutral" onClick={onClose}>Cancel</Button>
            <Button type="button" variant="solid" theme="ai" disabled={!sample} onClick={draft}><Icon name="spark" variant="bold" size="sm" />Draft it</Button></>}
      </DialogFooter>
    </DialogContent>
  </Dialog>
    {confirmBlank && <ConfirmDialog open title="Start with a blank automation?"
      description="Your current description and generated steps will be discarded."
      onOpenChange={next => { if (!next) setConfirmBlank(false) }}
      primary={{ label: 'Start blank', onSelect: startBlank }} />}
  </>
}
