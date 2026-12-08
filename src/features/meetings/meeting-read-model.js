import { filterVisible } from '../../access'
import { meetingRows } from '../../calendar'
import { isTrashed, recordOf, recordsOf } from '../../crm'
import { MEETINGS as CALENDAR_MEETINGS } from '../../data'
import { MEETINGS, meetingOf } from '../../data/meetings'
import { displayName, personById, typeOf } from '../../model'

const active = (state, records) => filterVisible(state, records).filter(record => !isTrashed(record.Id))

export function visibleMeetings(state) {
  const companies = new Set(active(state, recordsOf(state, 'company')).map(company => company.Id))
  const deals = new Set(active(state, state.opps).map(deal => deal.Id))
  const permitted = new Set(active(state, CALENDAR_MEETINGS).map(event => event.Id))
  const fixtures = MEETINGS.filter(meeting => {
    const event = CALENDAR_MEETINGS.find(item => meetingOf(item.Id)?.id === meeting.id)
    return (!meeting.accountId || companies.has(meeting.accountId)) && (!event || permitted.has(event.Id))
  })
  const bookings = meetingRows(state).filter(row => !meetingOf(row.id) && !isTrashed(row.id) && filterVisible(state, [row.event]).length
    && (typeOf(row.whatId) !== 'Account' || companies.has(row.whatId))
    && (typeOf(row.whatId) !== 'Opportunity' || deals.has(row.whatId)))
  return [...fixtures, ...bookings.map(row => ({
    id: row.id, title: row.title, at: row.at, mins: row.min,
    accountId: typeOf(row.whatId) === 'Account' ? row.whatId : null,
    company: row.company || 'Calendar', external: row.whoIds.length > 0, calendarOnly: true,
    attendees: row.whoIds.map(id => personById(id) || recordOf(state, 'lead', id) || recordOf(state, 'person', id)).filter(Boolean)
      .map(person => ({ name: displayName(person), role: person.Title || '' })).filter(person => person.name),
  }))]
}

export function visibleMeetingOf(state, id, meetings = visibleMeetings(state)) {
  const canonical = meetingOf(id)?.id ?? id
  return meetings.find(meeting => meeting.id === canonical) || null
}
