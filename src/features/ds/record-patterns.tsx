import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { NumberField, PeopleStack } from '@/components/patterns/field-extras'
import { Gauge, StatCard } from '@/components/patterns/metrics'
import { ConfirmDialog, NotificationList, NotificationRow, PageHeader, StateBanner } from '@/components/patterns/page-frames'
import { Stepper, Timeline } from '@/components/patterns/progress-history'
import type { ProgressEntry } from '@/components/patterns/progress-history'
import { RecordCombobox, RecordFilter, RecordMultiSelect } from '@/components/patterns/record-controls'
import type { RecordFilterClause, RecordFilterField } from '@/components/patterns/record-controls'

const companies = [
  { value: 'northstar', label: 'Northstar Bio', description: 'Biotech' },
  { value: 'acme', label: 'Acme Corp', description: 'Industrial software' },
  { value: 'limon', label: 'Limon Health', description: 'Healthcare' },
] as const
const filterFields: readonly RecordFilterField[] = [
  { key: 'company', label: 'Company', operators: [{ id: 'eq', label: 'Is', input: 'choice' }], options: companies },
  { key: 'amount', label: 'Amount', operators: [{ id: 'gte', label: 'At least', input: 'number', unit: 'USD' }] },
]
const steps: readonly ProgressEntry[] = [
  { id: 'plan', label: 'Review source', state: 'done' },
  { id: 'apply', label: 'Review changes', state: 'working' },
  { id: 'sync', label: 'Sync record', state: 'pending' },
]
const events: readonly ProgressEntry[] = [
  { id: 'receipt', label: 'Recorded changes', state: 'done', meta: '10:24 AM', dateTime: '2026-12-07T10:24:00+05:30' },
  { id: 'check', label: 'Follow-up', state: 'waiting', meta: 'Today' },
]

export function RecordPatterns() {
  const [amount, setAmount] = useState<number | null>(180000)
  const [days, setDays] = useState<number | null>(30)
  const [company, setCompany] = useState<string | null>('northstar')
  const [companiesSelected, setCompaniesSelected] = useState<string[]>(['northstar', 'acme'])
  const [filters, setFilters] = useState<RecordFilterClause[]>([])
  const [unread, setUnread] = useState(true)
  return <>
    <section aria-labelledby="ds-record-fields">
      <h2 id="ds-record-fields">Record fields</h2>
      <div data-raya-pattern-grid="">
        <NumberField label="Deal value" currency="USD" min={0} value={amount} onChange={setAmount} />
        <NumberField label="Time to close" suffix="days" min={0} max={365} value={days} onChange={setDays} />
        <RecordCombobox label="Company" options={companies} value={company} onChange={setCompany} />
        <RecordMultiSelect label="Companies" options={companies} value={companiesSelected} onChange={setCompaniesSelected} />
      </div>
      <RecordFilter fields={filterFields} value={filters} onChange={setFilters} />
    </section>
    <section aria-labelledby="ds-performance">
      <h2 id="ds-performance">Performance and activity</h2>
      <div data-raya-pattern-grid="">
        <StatCard label="Qualified pipeline" value={2_400_000} delta={5.4} icon="deal" series={1}
          format={value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'USD', notation: 'compact' }).format(value)}
          spark={[1, 3, null, 4, 5, 4, 7]} footer="Updated today" />
        <Gauge label="Review completion" value={75} max={100} detail="9 of 12 reviewed" />
        <Stepper steps={steps} current="apply" label="Field review" />
        <Timeline events={events} label="Recent changes" />
      </div>
    </section>
    <section aria-labelledby="ds-page-frames">
      <h2 id="ds-page-frames">Page frames</h2>
      <PageHeader title="Northstar Bio" titleElement="h2" icon="company" status={{ label: 'Active', tone: 'success' }}
        facts={[{ key: 'owner', text: 'Owner Jordan Blake' }, { key: 'when', text: 'Updated today' }]}
        primary={{ id: 'settings', label: 'Open settings', href: '#/settings/profile' }} />
      <div data-raya-pattern-stack="">
        <PeopleStack people={[{ id: 'jordan', name: 'Jordan Blake' }, { id: 'anika', name: 'Anika Rao' }, { id: 'maya', name: 'Maya Reeves' }, { id: 'ron', name: 'Ron Blankfield' }]} limit={3} />
        {filters.length > 0 && <StateBanner tone="info" title="Filters active"
          description={`${filters.length} applied to this view`} />}
        <NotificationList aria-label="Recent notifications">
          <NotificationRow actor="Raya" message="found a new close date" source="Northstar Bio" time="20m ago"
            icon="calendar" unread={unread} onMarkRead={() => setUnread(false)} />
        </NotificationList>
        <ConfirmDialog title="Clear the filters?" description="The view will show all companies."
          trigger={<Button variant="outline">Clear filters</Button>}
          primary={{ label: 'Clear filters', onSelect: () => setFilters([]) }} secondary={{ label: 'Keep filters' }} />
      </div>
    </section>
  </>
}
