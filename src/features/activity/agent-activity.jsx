import { useRef } from 'react'
import { useStore } from '../../store'
import { allHandoffs } from '../../handoff'
import { agentRunLog } from '../../model'
import { TEAMMATE, jobName, teamPath, teammateIdFor, withAlias } from '../../teammates'
import { fmtCredits } from '../../billing'
import Face from '../../components/Face'
import { Icon } from '../../components/icons'
import { Badge } from '../../components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table'
import { useCompactWorkList, useWorkListReturn, rememberWorkListRow } from '../tasks/work-list'
import { visibleJobs } from '../agents-pilot/job-access'
import { canAccessThreadChat } from '../threads/thread-access'
import { flags } from '../../app/flags'
import { locationWith } from '../../app/router/surfaces'
import { ActivityEmpty, ActivityTime, ActivityToolbar, groupActivityByDay, useActivityFilters } from './activity-filters'

const visibleHandoffs = state => allHandoffs(state).filter(({ t }) => canAccessThreadChat(t, state.user?.Id))

export function agentActivityCount(state) {
  return visibleJobs(state).reduce((total, job) => total + agentRunLog(state, job.id).length, 0) + visibleHandoffs(state).length
}

function runRows(state) {
  const used = new Set()
  const ledger = (state.billing?.ledger || []).filter(entry => entry.reason === 'run' && entry.agentId && Number.isFinite(entry.delta) && entry.delta <= 0)
  const chargesByRun = new Map(ledger.filter(entry => entry.runId).map(entry => [entry.runId, entry]))
  const legacyCharges = ledger.filter(entry => !entry.runId)
  const events = visibleJobs(state).flatMap(job => agentRunLog(state, job.id).map(run => ({ job, run })))
    .filter(({ run }) => Number.isFinite(Date.parse(run.at)))
    .sort((left, right) => Date.parse(right.run.at) - Date.parse(left.run.at))
  const runs = events.map(({ job, run }) => {
    const agent = withAlias(state, TEAMMATE[teammateIdFor(job)])
    const at = Date.parse(run.at)
    const bound = chargesByRun.get(run.id)
    const charge = bound?.agentId === job.id ? bound : legacyCharges
      .filter(entry => entry.agentId === job.id && !used.has(entry.id) && Math.abs(Date.parse(entry.createdAt) - at) < 5000)
      .sort((left, right) => Math.abs(Date.parse(left.createdAt) - at) - Math.abs(Date.parse(right.createdAt) - at))[0]
    if (charge) used.add(charge.id)
    return {
      id: run.id || `${job.id}-${run.at}`, at: run.at, agent, name: jobName(job),
      result: run.output?.headline || 'No result details', sample: run.sample, credits: charge ? Math.abs(charge.delta) : run.seeded ? 0 : null,
      path: flags.pages['job-settings'] && run.id
        ? locationWith(`/agents/a/${job.id}/settings`, {}, { tab: 'runs', run: run.id })
        : locationWith(teamPath(agent.id), {}, { job: job.id, run: run.id || null }),
    }
  })
  const handoffs = visibleHandoffs(state).flatMap(({ h, t }) => {
    const agent = withAlias(state, TEAMMATE[h.to])
    if (!agent || !Number.isFinite(Date.parse(h.createdAt))) return []
    const sender = h.from === 'user' ? 'You' : withAlias(state, TEAMMATE[h.from])?.name || 'Teammate'
    return [{ id: h.id, at: h.createdAt, agent, name: t.title || 'Team thread', from: h.from, sender,
      result: h.what || 'Work handed off', credits: Number.isFinite(h.credits) ? h.credits : null, path: `/team-thread/${t.id}` }]
  })
  return [...runs, ...handoffs].sort((left, right) => Date.parse(right.at) - Date.parse(left.at))
}

function CreditValue({ value }) {
  if (value == null) return <span data-credits-unknown="" title="No credit charge was recorded">Unknown</span>
  return <span aria-label={`${fmtCredits(value)} ${value === 1 ? 'credit' : 'credits'}`}>{fmtCredits(value)}</span>
}

export function AgentActivity() {
  const { state, route } = useStore()
  const root = useRef(null)
  const compact = useCompactWorkList(root)
  const path = locationWith(route.path, route.query, {})
  useWorkListReturn(path, root)
  const filters = useActivityFilters(7)
  const who = filters.query.who || 'all'
  const all = runRows(state)
  const mates = new Set(all.flatMap(row => [row.agent.id, row.from]).filter(id => TEAMMATE[id]))
  const entries = all.filter(row => filters.inRange(row.at) && filters.matches(row.name, row.agent.name, row.sender, row.result, row.sample ? 'Sample data' : ''))
  const matchingAgent = (row, id) => row.agent.id === id || row.from === id
  const options = [{ id: 'all', name: 'All agents', count: entries.length }, ...[...mates]
    .map(id => ({ id, name: withAlias(state, TEAMMATE[id]).name, count: entries.filter(row => matchingAgent(row, id)).length }))
    .sort((left, right) => left.name.localeCompare(right.name))]
  const agent = options.some(option => option.id === who) ? who : 'all'
  const visible = agent === 'all' ? entries : entries.filter(row => matchingAgent(row, agent))
  const clear = () => filters.update({ q: null, who: null, from: null, to: null, range: 'all' }, true)
  const filtered = Boolean(filters.search || agent !== 'all' || filters.customRange)

  return <section ref={root} data-raya-activity="runs" aria-label="Agent activity">
    <ActivityToolbar searchLabel="Search runs" filters={filters}>
      <Select value={agent} onValueChange={value => filters.update({ who: value === 'all' ? null : value }, true)}>
        <SelectTrigger className="data-[size=default]:h-9" aria-label="Filter by agent">
          <Icon name="people" size="sm" /><SelectValue>{options.find(option => option.id === agent)?.name}</SelectValue>
        </SelectTrigger>
        <SelectContent position="popper" align="start" data-activity-options="">
          {options.map(option => <SelectItem key={option.id} value={option.id} textValue={option.name}>
            <span>{option.name}</span><Badge variant="count">{option.count}</Badge>
          </SelectItem>)}
        </SelectContent>
      </Select>
    </ActivityToolbar>
    {visible.length ? <div data-activity-frame="">
      <Table aria-label="Agent run history">
        <TableHeader><TableRow>
          <TableHead scope="col" data-activity-time-column="">Time</TableHead>
          <TableHead scope="col" data-activity-identity-column="">{compact ? 'Run' : 'Job and agent'}</TableHead>
          {!compact && <TableHead scope="col">Result</TableHead>}
          <TableHead scope="col" className="text-right" data-activity-credits-column="">Credits</TableHead>
        </TableRow></TableHeader>
        {groupActivityByDay(visible).map(group => <TableBody key={group.key} aria-label={group.label}>
          <TableRow data-activity-day=""><th scope="rowgroup" colSpan={compact ? 3 : 4}>{group.label}<Badge variant="count">{group.rows.length}</Badge></th></TableRow>
          {group.rows.map(row => <TableRow key={row.id} data-activity-run-row="">
            <TableCell data-activity-time-column=""><ActivityTime at={row.at} /></TableCell>
            <TableCell className="whitespace-normal" data-activity-identity-column="">
              <div data-activity-run-identity="">
                <Face teammate={row.agent} size={28} dot={false} title={false} />
                <div>
                  <a id={`activity-run-${row.id}`} href={'#' + row.path} onClick={event => rememberWorkListRow(event, path)}>{row.name}</a>
                  <span data-activity-run-meta="">{row.sender ? `${row.sender} to ${row.agent.name}` : row.agent.name}</span>
                  {compact && <span data-activity-run-result="">{row.result}{row.sample && <Badge variant="secondary">Sample data</Badge>}</span>}
                </div>
              </div>
            </TableCell>
            {!compact && <TableCell className="whitespace-normal"><span data-activity-run-result="">{row.result}{row.sample && <Badge variant="secondary">Sample data</Badge>}</span></TableCell>}
            <TableCell className="text-right whitespace-normal" data-activity-credits-column=""><CreditValue value={row.credits} /></TableCell>
          </TableRow>)}
        </TableBody>)}
      </Table>
    </div> : <ActivityEmpty icon="history" title={all.length ? 'No matching runs' : 'No recorded runs'}
      description={all.length ? 'Try a different agent, search, or date range.' : 'Job runs and team handoffs appear here as they happen.'}
      action={all.length ? { label: filtered ? 'Clear filters' : 'Show all dates', onSelect: clear }
        : { label: 'Open jobs', href: '#/agents/jobs' }} />}
  </section>
}
