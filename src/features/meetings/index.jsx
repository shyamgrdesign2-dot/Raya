import { useRef } from 'react'
import { useStore } from '../../store'
import { fmtClock, fmtShortDay, isToday } from '../../time'
import { isPast, RECORDER_LABEL, recorderOf } from '../../data/meetings'
import { Icon } from '../../components/icons'
import { CardShell, HeaderStatusTag, HeadingFacts } from '../../components/patterns/card-shell'
import { PageHeader, StateBanner } from '../../components/patterns/page-frames'
import { Avatar, AvatarFallback } from '../../components/ui/avatar'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table'
import { Tabs, TabsContent } from '../../components/ui/tabs'
import { rememberWorkListRow, useCompactWorkList, useWorkListReturn, WorkListEmpty, workListPath, WorkListSearch, WorkListViews } from '../tasks/work-list'

const dateOrder = (a, b) => a.at.localeCompare(b.at)
const initials = name => name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase()
const meetingDate = meeting => isToday(meeting.at) ? 'Today' : fmtShortDay(meeting.at)

function Attendees({ people }) {
  if (!people.length) return <span data-meeting-row-meta="">No participants</span>
  const names = people.map(person => person.name).join(', ')
  return <span data-meeting-attendees="" role="img" aria-label={names} title={names}>
    {people.slice(0, 3).map(person => <Avatar key={person.name} size="sm" aria-hidden="true">
      <AvatarFallback>{initials(person.name)}</AvatarFallback>
    </Avatar>)}
    {people.length > 3 && <Badge aria-hidden="true" variant="count">+{people.length - 3}</Badge>}
  </span>
}

function RecorderStatus({ meeting, ui }) {
  const status = recorderOf(meeting, ui)
  const records = status === 'will' || status === 'recorded'
  return <span data-meeting-recording={status}>
    <span aria-hidden="true"><Icon name={records ? 'record' : 'lock'} variant="bulk" size="xs" /></span>
    {meeting.calendarOnly && isPast(meeting) ? 'No recording available' : RECORDER_LABEL[status]}
  </span>
}

function meetingStatus(meeting, ui, pending) {
  if (!isPast(meeting)) return meeting.prep ? { label: ui.brief[meeting.id] ? 'Brief scheduled' : 'Brief ready', tone: 'success' } : null
  if (!meeting.transcript) return null
  if (pending) return { label: `${pending} to approve`, tone: 'warning' }
  return meeting.followup && !ui.drafts[meeting.id]?.queued ? { label: 'Follow-up draft', tone: 'neutral' } : null
}

function NextMeeting({ meeting, ui, path, untilLabel }) {
  const facts = [
    { key: 'time', text: <time dateTime={meeting.at}>{meetingDate(meeting)} · {fmtClock(meeting.at)}</time> },
    { key: 'duration', text: `${meeting.mins} min` },
    { key: 'company', text: meeting.company },
  ]
  const next = untilLabel(meeting.at)
  const { asks, risks } = meeting.prep
  const preview = [
    asks.length > 0 && { key: 'ask', label: `${asks.length} to answer`, text: asks[0].text, icon: 'chat' },
    risks.length > 0 && { key: 'risk', label: `${risks.length} to handle`, text: risks[0].text, icon: 'warn' },
  ].filter(Boolean)
  return <div data-meeting-next="">
    <CardShell icon="spark" title={meeting.title} titleElement="h2" tone="ai"
      status={{ label: next || 'Next up', tone: 'info' }} facts={facts}
      footerMeta={<><Attendees people={meeting.attendees} /><RecorderStatus meeting={meeting} ui={ui} />
        {ui.brief[meeting.id] && <span>Brief by email at 8:00</span>}</>}
      primaryAction={<Button type="button" size="sm" asChild>
        <a id={`meeting-brief-${meeting.id}`} href={`#/meetings/${meeting.id}`} onClick={event => rememberWorkListRow(event, path)}>Open brief<Icon name="arrowR" size="sm" /></a>
      </Button>}>
      <ul data-meeting-prep-preview="">{preview.map(item => <li key={item.key} data-meeting-prep-kind={item.key}>
        <span data-meeting-prep-tile=""><Icon name={item.icon} variant="bulk" size="sm" /></span>
        <span><strong>{item.label}</strong>{item.text}</span>
      </li>)}</ul>
    </CardShell>
  </div>
}

function MeetingRows({ groups, ui, path, pending, compact }) {
  return <div data-work-list-frame=""><Table aria-label="Meetings">
    <TableHeader><TableRow>
      <TableHead scope="col">Meeting</TableHead>
      {!compact && <><TableHead scope="col" data-meeting-people-column="">Participants</TableHead>
      <TableHead scope="col" data-meeting-record-column="">Recording</TableHead></>}
      <TableHead scope="col" className="text-right" data-work-list-date="">When</TableHead>
    </TableRow></TableHeader>
    {groups.map(group => <TableBody key={group.label} aria-label={group.label}>
      <TableRow data-work-list-group=""><th scope="rowgroup" colSpan={compact ? 2 : 4}><span>{group.label}</span><Badge variant="count">{group.items.length}</Badge></th></TableRow>
      {group.items.map(meeting => {
        const status = meetingStatus(meeting, ui, pending[meeting.id])
        return <TableRow key={meeting.id} data-work-list-row="">
          <TableCell className="whitespace-normal" data-work-list-name="">
            <div data-meeting-row-title="">
              <a href={`#/meetings/${meeting.id}`} id={`meeting-list-${meeting.id}`} onClick={event => rememberWorkListRow(event, path)}>{meeting.title}</a>
              {status && <HeaderStatusTag {...status} />}
            </div>
            <div data-meeting-row-meta=""><HeadingFacts facts={[
              { key: 'company', text: meeting.company },
              { key: 'duration', text: `${meeting.mins} min` },
            ]} /></div>
            {compact && <div data-meeting-row-compact=""><Attendees people={meeting.attendees} /><RecorderStatus meeting={meeting} ui={ui} /></div>}
          </TableCell>
          {!compact && <><TableCell className="whitespace-normal" data-meeting-people-column=""><Attendees people={meeting.attendees} /></TableCell>
          <TableCell className="whitespace-normal" data-meeting-record-column=""><RecorderStatus meeting={meeting} ui={ui} /></TableCell></>}
          <TableCell data-work-list-date=""><time dateTime={meeting.at}>{meetingDate(meeting)}<span>{fmtClock(meeting.at)}</span></time></TableCell>
        </TableRow>
      })}
    </TableBody>)}
  </Table></div>
}

export function MeetingsPilot({ meetings, ui, pendingCount, untilLabel, onApprovals }) {
  const { route, go, navigation } = useStore()
  const root = useRef(null)
  const compact = useCompactWorkList(root)
  const view = route.query.view === 'all' ? 'all' : 'external'
  const search = route.query.q || ''
  const term = search.trim().toLowerCase()
  const path = workListPath('/meetings', route.query, {})
  const external = meetings.filter(meeting => meeting.external)
  const scope = view === 'all' ? meetings : external
  const items = scope.filter(meeting => !term || [meeting.title, meeting.company, ...meeting.attendees.map(person => person.name)].some(text => text.toLowerCase().includes(term)))
  const upcoming = items.filter(meeting => !isPast(meeting)).sort(dateOrder)
  const next = upcoming.find(meeting => meeting.external && meeting.prep) || null
  const groups = [
    { label: 'Today', items: items.filter(meeting => isToday(meeting.at) && meeting !== next).sort(dateOrder) },
    { label: 'Upcoming', items: upcoming.filter(meeting => !isToday(meeting.at) && meeting !== next) },
    { label: 'Past', items: items.filter(meeting => !isToday(meeting.at) && isPast(meeting)).sort((a, b) => dateOrder(b, a)) },
  ].filter(group => group.items.length)
  const pending = Object.fromEntries(scope.map(meeting => [meeting.id, pendingCount(meeting)]))
  const past = scope.filter(meeting => isPast(meeting) && meeting.transcript)
  const approvals = past.reduce((sum, meeting) => sum + pending[meeting.id], 0)
  const drafts = past.filter(meeting => meeting.followup && !ui.drafts[meeting.id]?.queued).length
  const needs = [approvals && `${approvals} ${approvals === 1 ? 'change' : 'changes'} to approve`, drafts && `${drafts} follow-up ${drafts === 1 ? 'draft' : 'drafts'}`].filter(Boolean)
  useWorkListReturn(path, root)

  return <section ref={root} data-work-list="meetings" aria-labelledby="meetings-title">
    <PageHeader title="Meetings" titleId="meetings-title" icon="meet" variant="section" count={scope.length} />
    <Tabs className="gap-0" value={view} onValueChange={value => go(workListPath('/meetings', route.query, { view: value === 'external' ? null : value }))} activationMode="manual" data-work-list-tabs="">
      <WorkListViews label="Meeting views" value={view} items={[
        { id: 'external', label: 'External only', icon: 'people', count: external.length },
        { id: 'all', label: 'All', icon: 'calendar', count: meetings.length },
      ]} />
      <TabsContent value={view} data-work-list-body="">
        <div data-work-list-tools=""><WorkListSearch label="Search meetings" value={search} onChange={value => navigation.replace(workListPath('/meetings', route.query, { q: value }))} /></div>
        {next && <NextMeeting meeting={next} ui={ui} path={path} untilLabel={untilLabel} />}
        {needs.length > 0 && <StateBanner tone="ai" icon="checkCircle" title={needs.join(' and ')}
          description="From recorded meetings" action={{ id: 'approval', label: 'Open approvals', icon: 'arrowR', theme: 'neutral', onSelect: onApprovals }} />}
        {groups.length > 0 && <MeetingRows groups={groups} ui={ui} path={path} pending={pending} compact={compact} />}
        {!items.length && <div data-work-list-frame=""><WorkListEmpty icon={term ? 'search' : 'meet'}
          title={term ? 'No matching meetings' : 'No meetings in this view'} description={term ? 'Try a different meeting, company, or participant.' : 'Meetings appear here as they are added to your workspace.'} /></div>}
        <footer data-meeting-policy="">
          <span data-meeting-policy-tile="" aria-hidden="true"><Icon name="shield" variant="bulk" size="sm" /></span>
          <span>Raya records external meetings by default. <a href="#/settings/capture">Change recording settings</a></span>
        </footer>
      </TabsContent>
    </Tabs>
  </section>
}
