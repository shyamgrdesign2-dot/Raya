import { useId, useState } from 'react'
import { Icon } from '@/components/icons'
import type { IconName } from '@/components/icons'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'

const icons = {
  email: 'mail',
  meeting: 'meet',
  record: 'record',
  document: 'file',
  web: 'globe',
} as const satisfies Record<string, IconName>

export interface CitationSource {
  id: string
  name: string
  type: keyof typeof icons
  date: string
  dateTime?: string
  quote: string
  href: string
}

export function SourceCitation({ number, source }: { number: number; source: CitationSource }) {
  const [open, setOpen] = useState(false)
  const previewId = useId()
  return <HoverCard open={open} onOpenChange={setOpen} openDelay={150} closeDelay={100}>
    <HoverCardTrigger asChild>
      <a
        href={source.href}
        data-citation-marker=""
        aria-describedby={open ? previewId : undefined}
        onClick={() => setOpen(false)}
        aria-label={`Source ${number}, ${source.name}`}
      >{number}</a>
    </HoverCardTrigger>
    <HoverCardContent data-citation-preview="" id={previewId} role="tooltip" sideOffset={8} align="start">
      <div data-citation-heading="">
        <Icon name={icons[source.type]} variant="bold" size="sm" />
        <strong>{source.name}</strong>
      </div>
      <time dateTime={source.dateTime}>{source.date}</time>
      <blockquote>{source.quote}</blockquote>
    </HoverCardContent>
  </HoverCard>
}

export function SourcesList({ sources }: { sources: readonly CitationSource[] }) {
  if (!sources.length) return null
  return <section aria-label="Sources" data-citation-sources="">
    <ol>
      {sources.map((source, index) => <li key={source.id}>
        <SourceCitation number={index + 1} source={source} />{' '}
        <a href={source.href}>{source.name}</a>
      </li>)}
    </ol>
  </section>
}
