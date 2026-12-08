import { EMAIL_MESSAGES, MEETINGS, SEED_IDS } from '@/data'
import { filterVisible } from '@/access'
import { meetingRows } from '@/calendar'
import { meetingOf } from '@/data/meetings'
import { emailsOf, meetingsOf } from '@/data/crmViews'
import { DealCompose, DealOverlay, EmailThread, MeetingPreview } from '@/features/deal-record-pilot/deal-overlays'
import { fmtClock, fmtDate } from '@/time'
import { liveRecords } from './record-frame'

export function companyMeetings(state, local, company) {
  const dealIds = new Set(liveRecords(state, local, 'deal').filter(deal => deal.AccountId === company.Id).map(deal => deal.Id))
  const targets = new Set([company.Id, ...dealIds])
  const rows = meetingRows(state).filter(meeting => targets.has(meeting.whatId)
    || (!meeting.whatId && meeting.company === company.Name))
  const allowed = state.user?.Id ? new Set(filterVisible(state, rows.map(row => row.event)).map(event => event.Id)) : null
  const current = rows.filter(meeting => !allowed || allowed.has(meeting.id))
  const currentIds = new Set(current.map(meeting => meeting.id))
  const history = recordedMeetings(state, 'company', company).filter(meeting => !currentIds.has(SEED_IDS.event[meeting.id]))
  return [...current, ...history].sort((a, b) => b.at.localeCompare(a.at))
}

function recordedMeetings(state, object, row) {
  const linked = meetingsOf(object, row)
  if (!state.user?.Id) return linked
  const allowed = new Set(filterVisible(state, MEETINGS).map(event => event.Id))
  return linked.filter(meeting => allowed.has(SEED_IDS.event[meeting.id]))
}

export function meetingsForRecord(state, local, object, row) {
  return object === 'company' ? companyMeetings(state, local, row) : recordedMeetings(state, object, row)
}

export function RecordDetailsOverlay({ type, object, row, local, state, close, saveDraft }) {
  if (!type || type === 'convert') return null
  if (type === 'compose') {
    if (object !== 'company' && object !== 'person') return null
    const contacts = object === 'company' ? liveRecords(state, local, 'person').filter(person => person.AccountId === row.Id) : [row]
    const recipients = contacts.filter(person => person.Email)
    return recipients.length ? <DealCompose people={recipients} onSave={saveDraft} onClose={close} />
      : <DealOverlay title="New email" description="No contact email is available." onClose={close} narrow>
        <p>Add an email address in Details first.</p>
      </DealOverlay>
  }
  const [kind, id] = type.split(':')
  if (kind === 'email') {
    const email = emailsOf(object, row).find(item => item.id === id)
    if (email) {
      const original = EMAIL_MESSAGES.find(item => item.FromAddress === email.email && item.TextBody.includes(email.snippet))
      const thread = { ...email, body: original?.TextBody ?? email.snippet, to: original?.ToAddress ?? email.to }
      return <EmailThread thread={thread} canReply={false} onClose={close} />
    }
  }
  if (kind === 'meeting') {
    const list = meetingsForRecord(state, local, object, row)
    const meeting = list.find(item => item.id === id || item.id === SEED_IDS.event[id])
    if (meeting) {
      const detail = meetingOf(SEED_IDS.event[id] || id)
      if (detail) return <MeetingPreview meeting={{ ...meeting, id: detail.id }} onClose={close} />
      return <DealOverlay title={meeting.title} description={fmtDate(meeting.at.slice(0, 10))} onClose={close}>
        <dl data-deal-part="sheet-details">
          <dt>When</dt><dd><time dateTime={meeting.at}>{fmtClock(meeting.at)}</time></dd>
          <dt>Duration</dt><dd>{meeting.min} minutes</dd>
        </dl>
      </DealOverlay>
    }
  }
  return <DealOverlay title="Preview unavailable" description="This item is unavailable on the record." onClose={close}>
    <p>Choose another item from the record.</p>
  </DealOverlay>
}
