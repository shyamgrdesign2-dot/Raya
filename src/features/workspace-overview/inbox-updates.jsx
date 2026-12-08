import { useState } from 'react'
import { Icon } from '@/components/icons'
import LegacyIcon from '@/icons'
import Face from '@/components/Face'
import { Button } from '@/components/ui/button'
import { Sheet, SheetBody, SheetContent, SheetNavHeader } from '@/components/ui/sheet'
import { SectionDivider } from '@/components/patterns/section-divider'
import { ProgressiveList } from '@/components/patterns/progressive-list'
import { InboxCardSkeleton } from '@/components/patterns/page-skeletons'
import { AppDrawer } from '@/components/ConnectSheet'
import { feedOf } from '@/components/Notifications'
import { Brief } from '@/pages/Brief'
import { APPS } from '@/data'
import { needsOf } from '@/connect'
import { useStore } from '@/store'
import { dayDiff, fmtTime, rel } from '@/time'

/* Inbox Updates (Dec 2026 review). The feed reads like Needs you: day sections under the same section tags, each update a card
   (tile, what happened, a small time tag, 1 action). Acting never strands you on another page:
   - Reconnect runs the reconnect flow in place; a connector waiting on an admin opens its drawer in place.
   - Read (the morning brief) and Open (a finished job, loop or thread) open a side sheet over the Inbox, with Open full page
     as an explicit second step. Closing the sheet leaves you exactly where you were. */

const ms = iso => (iso ? Date.parse(iso) : 0) || 0
const DAYS = [
  { id: 'today', title: 'Today', test: d => d <= 0 },
  { id: 'yesterday', title: 'Yesterday', test: d => d === 1 },
  { id: 'week', title: 'Earlier this week', test: d => d > 1 && d < 7 },
  { id: 'older', title: 'Older', test: () => true },
]
const kindOf = update => update.key.split(':')[0]
const KIND_LABEL = { conn: 'Connector', brief: 'Morning brief', run: 'Job', loop: 'Loop', thr: 'Team thread' }
const KIND_TONE = { conn: 'warning', brief: 'ai', run: 'success', loop: 'info', thr: 'info' }

function UpdateTile({ update }) {
  if (update.mate) return <span data-update-tile="" data-tone="neutral"><Face teammate={update.mate} size={24} dot={false} /></span>
  const tone = update.tone === 'warn' ? 'warning' : KIND_TONE[kindOf(update)] || 'neutral'
  return <span data-update-tile="" data-tone={tone} aria-hidden="true"><LegacyIcon name={update.icon || 'notification'} /></span>
}

function UpdateRow({ update, unread, onAct }) {
  const kind = kindOf(update)
  return <li data-update-card="" data-unread={unread || undefined}>
    <UpdateTile update={update} />
    <div data-update-what="">
      <p>{unread && <span className="sr-only">Unread. </span>}{update.mate && <b>{update.mate.name}: </b>}{update.text}</p>
      <span data-update-meta="">
        <span data-update-kind="">{KIND_LABEL[kind] || 'Update'}</span>
        {update.at && <time data-update-when="" dateTime={update.at} title={fmtTime(update.at)}>{rel(update.at)}</time>}
      </span>
    </div>
    <Button type="button" size="sm" variant={kind === 'conn' && update.tone === 'warn' ? 'solid' : 'tonal'}
      theme={kind === 'conn' && update.tone === 'warn' ? 'primary' : 'neutral'} onClick={() => onAct(update)}>
      {update.act}{kind !== 'conn' && <Icon name="right" size="sm" />}
    </Button>
  </li>
}

function UpdateSheet({ update, onClose, onFull }) {
  const kind = kindOf(update)
  const brief = kind === 'brief'
  return <Sheet open onOpenChange={open => { if (!open) onClose() }}>
    <SheetContent data-update-sheet="" data-wide={brief || undefined} showCloseButton={false}>
      <SheetNavHeader onBack={onClose} backLabel="Close" title={brief ? 'Morning brief' : update.mate ? `${update.mate.name}` : KIND_LABEL[kind] || 'Update'}
        description={update.at ? `${KIND_LABEL[kind] || 'Update'}, ${rel(update.at)}` : KIND_LABEL[kind]} />
      <SheetBody>
        {brief ? <Brief embedded /> : <div data-update-detail="">
          <UpdateTile update={update} />
          <p>{update.text}</p>
          {update.at && <time dateTime={update.at}>{fmtTime(update.at)}</time>}
        </div>}
      </SheetBody>
    </SheetContent>
  </Sheet>
}

export function InboxUpdates({ filter, seen }) {
  const { state, go, openConnect } = useStore()
  const [open, setOpen] = useState(null)
  const [drawer, setDrawer] = useState(null)
  const all = feedOf(state)
  const list = filter ? all.filter(filter) : all

  function act(update) {
    if (kindOf(update) === 'conn') {
      const app = update.key.slice(5)
      if (update.tone === 'warn') openConnect({ need: needsOf(app)[0], app, reason: APPS.find(item => item.name === app)?.desc, mode: 'reconnect' })
      else setDrawer(app)
      return
    }
    setOpen(update)
  }

  if (!all.length) return <div className="empty"><h3>No updates yet</h3><p>Finished jobs, sync problems and your morning brief show up here.</p></div>
  if (!list.length) return <div className="empty"><h3>Nothing matches</h3><p>Try other words, another type or a wider date range.</p></div>
  const used = new Set()
  const sections = DAYS.map(day => {
    const items = list.filter(update => !used.has(update.key) && day.test(update.at ? dayDiff(update.at) : 99))
    items.forEach(update => used.add(update.key))
    return { ...day, items }
  }).filter(day => day.items.length)

  return <>
    {sections.map(day => <section key={day.id} data-inbox-cluster="" aria-labelledby={'updates-' + day.id}>
      <SectionDivider id={'updates-' + day.id} icon={day.id === 'today' ? 'notification' : 'clock'}
        aside={<span data-section-divider-count="">{day.items.length}</span>}>{day.title}</SectionDivider>
      <ul data-update-list="">
        <ProgressiveList initial={6} step={4} skeleton={<li data-update-skeleton=""><InboxCardSkeleton /></li>}>
          {day.items.map(update => <UpdateRow key={update.key} update={update} unread={ms(update.at) > ms(seen)} onAct={act} />)}
        </ProgressiveList>
      </ul>
    </section>)}
    {open && <UpdateSheet update={open} onClose={() => setOpen(null)} onFull={() => { const to = open.to; setOpen(null); go(to) }} />}
    {drawer && <AppDrawer name={drawer} onClose={() => setDrawer(null)} />}
  </>
}
