import { OPPORTUNITY_IDS } from '@/data'
import { useEffect, useRef, useState } from 'react'
import { StateGallery } from './state-gallery'
import { RecordPatterns } from './record-patterns'
import { AgentBlocksGallery } from '@/features/agent-blocks/agent-blocks-gallery'
import { RayaThemeScope, useTheme } from '@/app/providers/raya-theme-provider'
import { BrandMark, Icon } from '@/components/icons'
import { DateRangePicker } from '@/components/patterns/date-range-picker'
import { CardAction, CardShell } from '@/components/patterns/card-shell'
import { SourceCitation, SourcesList } from '@/components/patterns/source-citation'
import type { CitationSource } from '@/components/patterns/source-citation'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const source: CitationSource = {
  id: 'northstar-note',
  name: 'Email from Maya Reeves',
  type: 'email',
  quote: 'Procurement needs until 7 January to sign.',
  date: '3 December 2026',
  dateTime: '2026-12-03',
  href: '#/ds?source=northstar-note',
}
const values = [
  { name: 'Close date', old: '24 Dec 2026', next: '7 Jan 2027' },
  { name: 'Stage', old: 'Proposal', next: 'Negotiation' },
] as const

export default function DesignSystem() {
  const { resolvedScheme, setScheme, density, setDensity } = useTheme()
  const [included, setIncluded] = useState([true, true])
  const [applied, setApplied] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const sourceOpen = new URLSearchParams(location.hash.split('?')[1]).get('source') === source.id
  const sourcePanel = useRef<HTMLElement>(null)
  const count = included.filter(Boolean).length

  useEffect(() => {
    document.title = 'Raya design system'
  }, [])

  useEffect(() => {
    if (!countdown) return
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [countdown])

  useEffect(() => {
    if (sourceOpen) sourcePanel.current?.querySelector<HTMLElement>('[data-card-title]')?.focus()
  }, [sourceOpen])

  const undo = () => { setApplied(false); setCountdown(0) }

  return <RayaThemeScope data-raya-ds="">
    <header data-ds-top="">
      <a href="#/ds"><BrandMark /><span>Raya design system</span></a>
      <nav aria-label="Design system">
        <a href="#/ds/foundations">Foundations</a>
        <a href="#/ds/characters">Characters</a>
        <a href="#/home">Open the app</a>
        <Button variant="ghost" onClick={() => setDensity(density === 'compact' ? 'default' : 'compact')}>
          {density === 'compact' ? 'Default density' : 'Compact density'}
        </Button>
        <Button variant="outline" onClick={() => setScheme(resolvedScheme === 'dark' ? 'light' : 'dark')}>
          {resolvedScheme === 'dark' ? 'Light' : 'Dark'}
        </Button>
      </nav>
    </header>
    <main data-ds-content="">
      <h1>Components</h1>
      <section aria-labelledby="ds-actions">
        <h2 id="ds-actions">Actions</h2>
        <div data-ds-actions="">
          <Button>Save</Button>
          <Button variant="outline"><Icon name="download" />Export</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="link">Learn more</Button>
        </div>
      </section>
      <section aria-labelledby="ds-inputs">
        <h2 id="ds-inputs">Inputs</h2>
        <div data-ds-actions="">
          <DateRangePicker label="Close date" />
          <DateRangePicker label="Close window" mode="range" />
          <DateRangePicker label="Close month" mode="month" />
        </div>
      </section>
      <section aria-labelledby="ds-cards">
        <h2 id="ds-cards">Cards</h2>
        <p data-ds-context="">Maya expects procurement to sign in January. <SourceCitation number={1} source={source} /></p>
        <CardShell title="Northstar Bio pilot" tone={applied ? 'success' : 'ai'} icon="record"
          facts={[{ key: 'system', text: 'HubSpot' }, { key: 'owner', text: 'Owner Anika Rao' }]}
          status={applied ? { label: 'Applied', tone: 'success' } : { label: 'Review', tone: 'warning' }}
          headerActions={<DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="More actions"><Icon name="more" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end"><DropdownMenuGroup>
              <DropdownMenuItem asChild><a href="#/accounts">View companies</a></DropdownMenuItem>
            </DropdownMenuGroup></DropdownMenuContent>
          </DropdownMenu>}
          footerMeta={applied ? `${count} fields applied` : 'Sachin suggested this from 1 source'}
          secondaryAction={applied
            ? <CardAction href={'#/crm/deals/' + OPPORTUNITY_IDS.o3} label="Open record" kind="open-record" />
            : <CardAction label="Clear selection" onClick={() => setIncluded([false, false])} />}
          primaryAction={applied
            ? countdown > 0 && <CardAction label="Undo" kind="undo" detail={`${countdown}s`} onClick={undo} />
            : <CardAction label="Apply" roleInFooter="primary" detail={count} disabled={!count}
                onClick={() => { setApplied(true); setCountdown(8) }} />}>
          <Table aria-label="Proposed field changes" data-field-changes="">
            <colgroup>
              <col data-field-include="" />
              <col />
              <col />
              <col />
              <col data-field-source="" />
            </colgroup>
            <TableHeader><TableRow>
              <TableHead><span className="sr-only">Include</span></TableHead>
              <TableHead>Field</TableHead>
              <TableHead>Current</TableHead>
              <TableHead>Proposed</TableHead>
              <TableHead>Source</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {values.map((row, index) => <TableRow key={row.name}>
                <TableCell>
                  <Checkbox aria-label={'Include ' + row.name.toLowerCase()} checked={included[index]} disabled={applied}
                    onCheckedChange={checked => setIncluded(previous => previous.map((value, at) => at === index ? checked === true : value))} />
                </TableCell>
                <TableCell>{row.name}</TableCell>
                <TableCell><s>{row.old}</s></TableCell>
                <TableCell>{row.next}</TableCell>
                <TableCell><SourceCitation number={1} source={source} /></TableCell>
              </TableRow>)}
            </TableBody>
          </Table>
        </CardShell>
        <SourcesList sources={[source]} />
        {sourceOpen && <section ref={sourcePanel} aria-label="Selected source">
          <CardShell title={source.name} icon="mail" titleFocus facts={[{ key: 'date', text: source.date }]}>
            <blockquote>{source.quote}</blockquote>
          </CardShell>
        </section>}
      </section>
      <StateGallery />
      <RecordPatterns />
      <AgentBlocksGallery />
    </main>
  </RayaThemeScope>
}
