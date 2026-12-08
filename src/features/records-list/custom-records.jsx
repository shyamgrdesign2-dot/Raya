import { RecordIndex } from '@/pages/Crm'
import { RecordsBoard } from '@/features/records-board'
import { RecordsListPilot } from './records-list'

export function CustomRecordsList(props) {
  return <RecordsListPilot {...props} Records={RecordIndex} BoardComponent={RecordsBoard} />
}
