import type { MouseEvent } from 'react'
import { useStore } from '@/store'
import type { PeekTarget } from '@/app/router/surfaces'
import { recordPath } from '@/components/Suggestion'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import {
  Sheet, SheetBody, SheetContent, SheetFooter, SheetNavHeader,
} from '@/components/ui/sheet'
import { useIsMobile } from '@/hooks/use-mobile'
import { peekSummary } from './record-summary'

interface Props {
  target: PeekTarget
  level?: 1 | 2
  onClose: () => void
  onOpenRelated: (target: PeekTarget) => void
  onNavigate: (path: string) => void
}

export default function RecordPeek({ target, level = 1, onClose, onOpenRelated, onNavigate }: Props) {
  const { state } = useStore() as unknown as { state: Record<string, unknown> }
  const mobile = useIsMobile()
  const model = peekSummary(state, target)
  function follow(event: MouseEvent<HTMLAnchorElement>, open: () => void) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    open()
  }

  return <Sheet open onOpenChange={open => { if (!open) onClose() }}>
    <SheetContent data-record-peek="" data-peek-level={level} showCloseButton={false}>
      <SheetNavHeader onBack={onClose} backLabel={level === 2 ? 'Back to record' : 'Close'} title={model?.title || 'Record unavailable'}
        description={model?.object ?? 'Check the link or open a record from the list.'} />
      {!!model?.fields.length && <SheetBody>
        <dl data-record-peek-fields="">{model.fields.map(field => {
          const related = field.relation
          return <div key={field.key}>
            <dt>{field.label}</dt>
            <dd>{related ? <a href={'#' + recordPath(related.object, related.id)}
              onClick={event => follow(event, () => level === 1 ? onOpenRelated(related) : onNavigate(recordPath(related.object, related.id)))}>{field.value}</a> : field.value}</dd>
          </div>
        })}</dl>
      </SheetBody>}
      {model && <SheetFooter data-record-peek-footer="">
        <Button variant="tonal" theme="neutral" onClick={onClose}>Close</Button>
        <Button onClick={() => onNavigate(model.href)}>Open full record<Icon name="right" size="sm" /></Button>
      </SheetFooter>}
    </SheetContent>
  </Sheet>
}
