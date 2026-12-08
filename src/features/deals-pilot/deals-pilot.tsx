import { RecordsListPilot } from '@/features/records-list/records-list'
import type { RecordOpenEvent, RecordsListProps } from '@/features/records-list/records-list'
import { DealBoard } from './deal-board'

type DealsPilotProps = Omit<RecordsListProps, 'object' | 'BoardComponent' | 'onPeek' | 'onInbox'> & {
  onPeek?: (target: { object: 'deal'; id: string }, event?: RecordOpenEvent) => void
  onInbox?: (scope: 'deal') => void
}

export function DealsPilot({ onPeek, onInbox, ...props }: DealsPilotProps) {
  return <RecordsListPilot {...props} object="deal" BoardComponent={DealBoard}
    onPeek={onPeek ? ({ id }, event) => onPeek({ object: 'deal', id }, event) : undefined}
    onInbox={onInbox ? () => onInbox('deal') : undefined} />
}
