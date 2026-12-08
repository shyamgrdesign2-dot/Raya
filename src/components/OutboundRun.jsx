import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import Face from './Face'
import { TEAMMATE } from '../teammates'
import Icon from '../icons'
import { ICP, OUTBOUND_RUN, OUTBOUND_STEPS } from '../data'
import { useStore } from '../store'
import { appFor, has, missingNeeds } from '../connect'
import { LOOP_MS, chapterAt, leadsDest, n, namesList, nextBeat, outcomeChips, runBeats, runBookings, runNumbers } from '../outbound'
import { batchDrafts } from '../jobs'
import { calendarEvents } from '../calendar'
import { fmtCount, recipientOf, runById, runLead } from '../model'
import { fmtRange, rel, workdays, ymd } from '../time'
import DataTable from './DataTable'
import WeekCalendar from './WeekCalendar'
import { Logo, Menu, useMedia } from './ui'
import { sendCheck } from '../deliverability'
import { capText, draftMailbox, primaryMailbox, sendCap, unsubLine } from './Sending'
// Signal-grounded drafts and the voice profile (Proposed, 18 Oct 2026, after Unify's drafts; signals.js, voice.js).
import { DraftWhy } from './DraftWhy'
import { GroundingBar, PersonalBody, PersonalizingLine, SuggestBody } from './Grounding'
import { withEdit } from '../voice'
import { RunHeadSlot, ShellReply } from './run-head-slot'
import { flags } from '../app/flags'
import { Button } from '@/components/ui/button'
import { Icon as RayaIcon } from '@/components/icons'
import '@/features/approvals/approval-card.css'
import { WorkLogBlock, WorkLogNote, WorkLogTool } from '@/features/conversations/work-log'

/* Outbound run in chat (Proposed), after the outbound SDR demo teardown: 1 prompt finds, qualifies and books.
   Every component here is presentational: values come in by props, so #/demo can replay the same run on its own clock.
   OutboundRunLive is the only part that reads the store. App names come from ctx (crm, via, from, cal, dest), never literals.
   Colour does 1 job: blue running or active, green done and scores, yellow needs a human, black the primary action. */

const first = v => Array.isArray(v) ? v[0] : v
// A block whose beat passed more than 1s before the component mounted shows still: a reload never replays the run.
const still = (mountT, at) => mountT - at > 1000 ? ' no-anim' : ''

/* What is on screen at t. fresh 0 ends the run after the result line, qualified 0 after the verdict.
   wrote waits for the drafts (run.status leaves 'working' at the approval beat). The card shows pending and sent batch drafts.
   sending: the send row under the card, from POST.sending (Infinity until approved). skipped: the batch was skipped or emptied.
   After sending, a block renders when t passes its beat AND its data exists, so no frame shows an empty reply or calendar:
   reply and saidYes need run.replies, book, cal and closing need bookings. noReply: the replies landed with no time in them.
   heldOff: every qualified lead was already in another batch (store.jsx outboundReady), so no email was written. */
function runBlocks(run, nums, drafts, beats, t, bookings = []) {
  const at = k => beats[k] != null && t >= first(beats[k])
  const fresh = nums.fresh > 0, fits = fresh && nums.qualified > 0
  const card = (drafts || []).filter(d => d.status === 'pending' || d.status === 'sent')
  const replies = Array.isArray(run.replies) ? run.replies : null, said = !!replies?.length, k = (bookings || []).length > 0
  return {
    fresh, fits, card, chapterCap: !fresh ? 1 : !fits ? 2 : 3,
    ack: at('ack'), tools: at('tools'), result: at('result'), rows: fresh && at('rows'), verdict: fresh && at('verdict'),
    wrote: fits && run.status !== 'working' && run.status !== 'empty' && at('wrote'), heldOff: fits && run.status === 'empty' && at('wrote'),
    approval: fits && card.length > 0 && at('approval'),
    sending: fits && card.length > 0 && at('sending'), skipped: fits && run.status === 'skipped' && at('approval'),
    reply: said && at('reply'), noReply: !!replies && !said && at('reply'), saidYes: said && at('saidYes'),
    book: k && at('book'), cal: k && at('cal'), closing: k && at('closing'), chips: !!replies && at('chips'),
  }
}

/* The card's phase on the beat clock: Needs approval until POST.approved, Approved until POST.sent, then Sent.
   A live run has POST times only once approvedAt is set; #/demo carries them in its own beats. */
export function phaseAt(run, beats, t) {
  if (t >= beats.sent || (['sent', 'booked'].includes(run?.status) && !Number.isFinite(beats.sent))) return 'sent'
  return t >= beats.approved ? 'approved' : 'awaiting'
}

/* 1 clock for a run's beats: t = ms since startIso, read at every render, so the render that follows an approval already shows Approved.
   1 setTimeout waits for the next beat (outbound.js nextBeat) and re-renders; it is re-armed after each fire and cleared on unmount.
   No interval. mountT: t when the component mounted (blocks whose beat passed before it show still). */
export function useBeatClock(startIso, beats, counts = {}) {
  const calc = () => { const s = Date.parse(startIso); return Number.isFinite(s) ? Date.now() - s : Infinity }
  const [fired, tick] = useState(0)
  const [mountT] = useState(calc)
  const t = calc(), nb = nextBeat(beats, t, counts)
  useEffect(() => {
    if (nb == null) return
    const id = setTimeout(() => tick(x => x + 1), Math.max(0, nb - calc()))
    return () => clearTimeout(id)
  }, [nb, fired, startIso])
  return { t, mountT }
}

/* What the 1 click does, in full, under the card. k = the drafts still in the batch. */
export function approveNote(state, k) {
  return `Approve also ${leadsDest(state).line(k)}, books picked times on ${appFor(state, 'calendar')} and starts a ${OUTBOUND_STEPS.length}-step rhythm. Later steps wait in Review.`
}
// The connect rows on the card: 1 per missing need, with the app Raya would use.
export const cardNeeds = (state, needs = ['email', 'calendar']) => missingNeeds(state, needs).map(need => ({ need, app: appFor(state, need) }))
// The ConnectSheet a card's Connect opens. No onDone: the card re-renders with the new connection.
// job: what the event log credits the connect to ('outbound' for a run's card and the chat, 'enroll' for an enroll batch).
export const batchConnect = (need, k, job = 'outbound') => ({
  need, job, doneLabel: 'Back to your emails',
  reason: need === 'email' ? `Connect your email so Raya can send ${k === 1 ? 'this email' : `these ${k} emails`} from your address.` : 'Connect your calendar so Raya can book the times people pick.',
})

/* A button, or with live false (#/demo) the same look drawn as a span: the picture has nothing to focus or click.
   A disabled span carries aria-disabled, so it reads as disabled the way the button would. */
function Btn({ live = true, onClick, disabled, tabIndex, ...rest }) {
  return live ? <button type="button" onClick={onClick} disabled={disabled} tabIndex={tabIndex} {...rest} />
    : <span {...rest} aria-disabled={disabled ? 'true' : undefined} />
}

/* 'Watch the 25s demo': every entry point to #/demo. from names where it was opened; #/demo logs it on demo_viewed. */
export function DemoButton({ from, className = 'btn' }) {
  const { go } = useStore()
  return <button type="button" className={className} onClick={() => go('/demo?from=' + from)}><Icon name="movie" />Watch the {LOOP_MS / 1000}s demo</button>
}

/* The prompt's 3 verbs as chapters. Active: blue. Before it: green check. After: muted. Buttons only with onPick (#/demo).
   keyboard false (#/demo stage): mouse only, out of the tab order, and a click does not take focus.
   The label sits in its own span, so a narrow stage can show only the number on the chips that are not active. */
export function ChapterChips({ active, onPick, keyboard = true }) {
  return (
    <nav className="outbound-run-chips" aria-label="Run chapters">
      {OUTBOUND_RUN.chapters.map((label, i) => {
        const k = i + 1, cls = 'outbound-run-chip ' + (k === active ? 'on' : k < active ? 'past' : 'next'), cur = k === active ? 'step' : undefined
        const inner = <>{k < active && <Icon name="check" />}{k}<span className="outbound-run-chip-label"> · {label}</span></>
        return onPick
          ? <button key={k} type="button" className={cls} aria-current={cur} tabIndex={keyboard ? undefined : -1}
              onMouseDown={keyboard ? undefined : e => e.preventDefault()} onClick={() => onPick(k)}>{inner}</button>
          : <span key={k} className={cls} aria-current={cur}>{inner}</span>
      })}
    </nav>
  )
}

/* 1 tool row: icon, name, detail, then a blue dot and runLabel until doneAt, a green check and Done after.
   ic: an Icon name or a node (an app Logo), optional. note: a small muted line under the row. Outside a ToolCard it draws its own box.
   wait: before startAt the row shows a faint ring and this label (job steps, the connect sync). Without it the row appears at startAt. */
// status (8 Nov 2026): set by a run that ended early. 'failed' (the step broke: note says why), 'stopped' (you stopped it on this
// step), 'skipped' (never reached). Without it the row follows the clock: waiting, running, done.
const ENDED = { failed: ['fail', 'warn', 'Failed'], stopped: ['stop', 'pause', 'Stopped'], skipped: ['skip', null, 'Not run'] }
export function ToolRow({ ic, name, detail, t, startAt = 0, doneAt, runLabel = 'Running', note, wait, status }) {
  const ended = status && ENDED[status]
  const waiting = !ended && t < startAt
  if (waiting && !wait) return null
  const done = !ended && !waiting && t >= doneAt
  return (
    <div className={'tool-call-row' + (waiting ? ' wait' : '') + (ended ? ' ' + ended[0] : '')}>
      <div className="tool-call-line">
        {ic != null && <span className="tool-call-icon">{typeof ic === 'string' ? <Icon name={ic} /> : ic}</span>}
        <span className="tool-call-name">{name}</span>
        {detail && <span className="tool-call-detail truncate">· {detail}</span>}
        <span className={'tool-call-status ' + (ended ? ended[0] : waiting ? 'wait' : done ? 'done' : 'run')}>{ended ? <>{ended[1] && <Icon name={ended[1]} />}{ended[2]}</> : waiting ? <><i className="tool-call-ring" />{wait}</> : done ? <><Icon name="check" />Done</> : <><i className="tool-call-dot" />{runLabel}</>}</span>
      </div>
      {note && <p className="tool-call-note">{note}</p>}
    </div>
  )
}

/* 'Using 3 tools' with every row, then 'Used 3 tools' collapsed at collapseAt. The header expands or collapses it any time.
   interactive false (#/demo): the header is a span and follows collapseAt only. */
function ToolCard({ rows, t, startAt = 0, collapseAt = Infinity, interactive = true }) {
  const [open, setOpen] = useState(null)
  const used = t >= collapseAt, expanded = (interactive ? open : null) ?? !used
  const head = <><Icon name="record" />{used ? 'Used' : 'Using'} {n(rows.length, 'tool')}<Icon name="chev" className={expanded ? 'flip' : ''} /></>
  return (
    <div className="tool-call">
      {interactive ? <button type="button" className="tool-call-head" aria-expanded={expanded} onClick={() => setOpen(!expanded)}>{head}</button>
        : <span className="tool-call-head">{head}</span>}
      {expanded && <div className="tool-call-rows">{rows.map(r => <ToolRow key={r.name} {...r} t={t} startAt={startAt} />)}</div>}
    </div>
  )
}

/* The fresh leads, 1 row per rowStep from beats.rows, fit scores 1 per fitStep from beats.fit, by fit.
   Green score: fit >= ICP.fitMin (the Accounts 'ICP fit 75 or above' rule). Qualified rows get a blue rule and tint at highlight.
   compact (portrait demo, 340px stage): Company and Fit only, 156 + 140px, the size without the industry and the reason on up to 2 lines.
   The table is keyed on compact, so a stage that turns portrait swaps its columns (DataTable reads defaultCols once).
   run: the run (leads.fresh and leads.qualified are whoIds, postedAt is keyed by whoId). Each row is model.js runLead(whoId). */
const people = l => `${fmtCount(l.employees)} people`
const sizeText = l => `${l.industry} · ${people(l)}`
function LeadTable({ run, t, beats, compact, mountT = -Infinity }) {
  const fresh = run.leads?.fresh || [], qualified = run.leads?.qualified || []
  const rowAt = i => beats.rows + i * beats.rowStep, fitAt = i => beats.fit + i * beats.fitStep
  const rows = fresh.filter((_, i) => t >= rowAt(i)).map(runLead).filter(Boolean)
  const hi = t >= beats.highlight
  const idx = whoId => fresh.indexOf(whoId)
  const firstCol = { k: 'co', label: 'Company', w: compact ? 156 : 172, cell: l => <span className="dstack"><b className="truncate">{l.company}</b><small className="muted truncate">{compact ? people(l) : sizeText(l)}</small></span> }
  const columns = [
    { k: 'contact', label: 'Person', w: 122, cell: l => <span className="dstack"><span className="truncate">{l.name}</span><small className="muted truncate">{l.title}</small></span> },
    { k: 'signal', label: 'Signal', w: 180, cell: l => <span className="dstack"><span className="truncate">{l.signal}</span><small className="muted truncate">Posted {rel(run.postedAt?.[l.whoId])}</small></span> },
    { k: 'fit', label: 'Fit', w: compact ? 140 : 228, cell: l => {
      const i = idx(l.whoId)
      if (t < fitAt(i)) return null
      return <span className={'row gap8 min-width-0 outbound-run-fit' + still(mountT, fitAt(i))}><span className={'fit-percent' + (l.fit >= ICP.fitMin ? ' ok' : '')}>{l.fit}</span><span className={'muted ' + (compact ? 'outbound-run-why2' : 'truncate')}>{l.reason}</span></span>
    } },
  ]
  return (
    <div className="outbound-run-leads">
      <DataTable key={compact ? 'compact' : 'full'} id="outbound-run-leads" plain rows={rows} rowKey={l => l.whoId} first={firstCol} columns={columns} defaultCols={compact ? ['fit'] : ['contact', 'signal', 'fit']}
        rowClass={l => 'outbound-run-input' + still(mountT, rowAt(idx(l.whoId))) + (hi && qualified.includes(l.whoId) ? ' outbound-run-highlight' : '')}
        footText={t >= beats.footer ? n(fresh.length, 'new lead') : undefined} empty="" />
    </div>
  )
}

/* Needs approval: 1 card for the whole batch, the only yellow element in a run. To starts with the email on screen.
   Connect rows first: each missing need (needs: [{need, app}]) has its own Connect, and Approve stays disabled until all are in,
   so Approve is always the 1 click that sends. Foot row 1: pager and Remove from batch. Foot row 2: Skip, Edit, Approve.
   Edit swaps in Subject and Body; Done saves through onEdit only when something changed.
   From approval: pill green 'Approved' and the button greys to 'Approved' together (0.3s); pager, Remove, Skip and Edit go. Then 'Sent'.
   interactive false (#/demo): the card is a picture. Its buttons are spans (Btn), so nothing in it takes focus or clicks, and Approve
   looks ready while the card waits. compact (portrait demo): To names the first lead and how many more, and the Email row goes.
   block: why the batch cannot send now (an enroll batch's paused sequence or agent). Approve stays disabled and the text shows
   as the hint, the way a missing connection does. A draft's swap ({ from, to, text }) shows its reason under the Subject while the subject is unchanged. */
const PILL = { awaiting: ['human', 'warn', 'Needs approval'], approved: ['done', 'check', 'Approved'], sent: ['done', 'check', 'Sent'] }
const HINT = { email: 'Connect your email to approve', calendar: 'Connect your calendar to approve' }
// name: what the batch is for, after the count ('Send 2 emails · New CRO welcome'). per: who each email is written for (pager line).
export function ApprovalCard({ drafts, from, via, phase = 'awaiting', interactive = true, compact, note, needs = [], block, name, per = 'lead', onConnect, onApprove, onEdit, onRemove, onSkip }) {
  const [at, setAt] = useState(0)
  const [buf, setBuf] = useState(null) // {id, subject, body} while editing
  const strip = useRef(null)
  const { state, dispatch, go, notify } = useStore()
  const i = Math.min(at, Math.max(0, drafts.length - 1)), d = drafts[i]
  if (!d) return null
  const [tone, ic, label] = PILL[phase] || PILL.awaiting
  const open = phase === 'awaiting', k = drafts.length
  const shown = compact ? 1 : 3, to = x => recipientOf(x).name, names = [to(d), ...drafts.filter((_, j) => j !== i).map(to)], more = names.length - shown
  const live = interactive
  // Sent today vs the cap you set (Sending.jsx sendCap, Proposed 18 Oct 2026). A batch bigger than what is left today cannot be approved.
  // Not on the #/demo picture (interactive false): it plays the same run whatever this browser sent.
  const cap = interactive && open ? sendCap(state) : null, over = cap?.limit != null && k > cap.left
  const overText = over ? (cap.left ? `Over today's limit: ${cap.left} of ${cap.limit} left. Remove ${n(k - cap.left, 'email')} or raise the limit.` : `Today's limit of ${cap.limit} is used up. Approve again tomorrow or raise the limit.`) : null
  /* From is the mailbox this email sends from (Proposed, 18 Oct 2026, after Rox's per-sequence mailbox, bBZ1bg7xifw @ 0:25.7): its
     sequence's pick, else the primary (Sending.jsx draftMailbox). The #/demo picture keeps the from it is given. */
  const fromBox = interactive ? draftMailbox(state, d) : from
  const noEmail = needs.some(x => x.need === 'email'), blocked = needs.length > 0 || !!block || over
  const hint = block || (needs.length ? (needs.length > 1 ? 'Connect email and calendar to approve' : HINT[needs[0]?.need]) : overText)
  const done = () => {
    if (buf && (buf.subject !== d.subject || buf.body !== d.body)) {
      onEdit?.(buf.id, { subject: buf.subject, body: buf.body, edited: true })
      // 1 edit is 1 voice example (voice.js), learned in this browser only.
      if (interactive && buf.body !== d.body) dispatch({ type: 'set', key: 'voice', value: withEdit(state, d, buf.body) })
    }
    setBuf(null)
  }
  /* Dec 2026 review: a batch's emails sit in 1 horizontal strip, each about 80% wide so the next one peeks in (1.25 in view).
     Scrolling picks the email on screen; the pager arrows scroll the strip. */
  const slideTo = j => { const el = strip.current?.children[j]; el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' }) }
  const onStrip = e => { const el = e.currentTarget, w = el.children[0]?.getBoundingClientRect().width || 1; const j = Math.round(el.scrollLeft / w); if (j !== i) setAt(Math.max(0, Math.min(k - 1, j))) }
  const move = j => { if (buf) done(); const to = Math.max(0, Math.min(k - 1, i + j)); setAt(to); slideTo(to) }
  // The next email slides into this place. An open edit is dropped with the email it belongs to.
  const remove = () => { setBuf(null); onRemove?.(d.id) }
  const heldCount = live && open ? drafts.filter(x => sendCheck(state, x)).length : 0
  const thisHeld = live && open ? (d.held || sendCheck(state, d)) : null
  const editToggle = () => buf ? done() : setBuf({ id: d.id, subject: d.subject, body: d.body })
  const copy = () => { navigator.clipboard?.writeText(`${d.subject}\n\n${d.body}`); notify('Email copied') }
  if (flags.shell && interactive) return (
    /* Shell (fourteenth review): the Today card anatomy. Header: what, which one, more. Body: 1 held banner, the email with Copy,
       why (folded). Footer: the day's count and the decision, Skip, Edit (tonal), Approve. Nothing loose between them. */
    <section data-raya-card={open ? (heldCount ? 'warning' : 'ai') : 'success'} data-approval-card={phase} aria-label={label}>
      <header data-card-zone="header" data-approval-zone="head">
        <span data-approval-tile={tone} aria-hidden="true"><Icon name={ic} /></span>
        <div data-approval-title><h4>Send {n(k, 'email')}{name ? ` · ${name}` : ''}</h4><span>{label}</span></div>
        {open && k > 1 && <div data-approval-pager="">
          <Button variant="ghost" size="icon-sm" aria-label="Previous email" disabled={i === 0} onClick={() => move(-1)}><RayaIcon name="prev" size="sm" /></Button>
          <span title={`Each written for its ${per}`}>{i + 1} of {k}</span>
          <Button variant="ghost" size="icon-sm" aria-label="Next email" disabled={i >= k - 1} onClick={() => move(1)}><RayaIcon name="right" size="sm" /></Button>
        </div>}
        {open && <Menu align="right" width={220} items={[
          { label: 'Copy email', icon: 'copy', onClick: copy },
          ...(!noEmail ? [{ label: 'Send a test to me', icon: 'send', onClick: () => notify(`Test of the email to ${recipientOf(d).name} sent to ${state.user.Email}. Sending is simulated.`) }] : []),
          ...(onRemove ? [{ label: 'Remove this email', icon: 'trash', onClick: remove }] : []),
        ]} trigger={({ toggle, open: o }) => <Button variant="ghost" size="icon-sm" aria-label="More email actions" aria-haspopup="menu" aria-expanded={o} onClick={toggle}><RayaIcon name="more" size="sm" variant="bold" /></Button>} />}
      </header>
      <div data-card-zone="body" data-approval-zone="body">
        {heldCount > 0 && <div data-approval-held="" role="note">
          <RayaIcon name="warn" size="sm" variant="bulk" />
          <p><b>{heldCount === k ? 'Nothing will send yet.' : `${heldCount} of ${k} will wait.`}</b> {heldCount === k ? (k === 1 ? 'This lead has' : `All ${k} leads have`) : `${heldCount} ${heldCount === 1 ? 'lead has' : 'leads have'}`} no verified email. {heldCount === k ? 'Approving sends nothing until you add one.' : 'The rest send on Approve.'}</p>
        </div>}
        {open && !buf && <PersonalizingLine drafts={drafts} />}
        {buf ? <div className="stack16">
          <label className="draft-field"><span className="small muted">Subject</span><input className="input" value={buf.subject} onChange={e => setBuf(b => ({ ...b, subject: e.target.value }))} /></label>
          <label className="draft-field"><span className="small muted">Body</span><SuggestBody d={d} rows={8} value={buf.body} onChange={v => setBuf(b => ({ ...b, body: v }))} /></label>
        </div> : k > 1 && !compact ? <>
          <p data-approval-from="">{noEmail ? 'From: not connected' : <>From {fromBox} <span className="muted">via {via}</span></>}</p>
          <div data-approval-strip="" ref={strip} onScroll={onStrip} tabIndex={0} aria-label={`${k} emails, each written for its ${per}`}>
            {drafts.map((x, j) => {
              const held = live && open ? (x.held || sendCheck(state, x)) : null
              return <article key={x.id} data-approval-email="" data-approval-slide="" aria-current={j === i || undefined} onClick={() => j !== i && (setAt(j), slideTo(j))}>
                <dl>
                  <dt>To</dt><dd>{to(x)}{held && <span data-approval-flag="">{held}</span>}</dd>
                  <dt>Subject</dt><dd>{x.subject}</dd>
                </dl>
                <div data-approval-body=""><PersonalBody d={x} flat /></div>
              </article>
            })}
          </div>
          {unsubLine(state) && <small className="muted">{unsubLine(state)}</small>}
        </> : <div data-approval-email="">
          <dl>
            <dt>To</dt><dd>{to(d)}{thisHeld && <span data-approval-flag="">{thisHeld}</span>}</dd>
            <dt>From</dt><dd>{noEmail ? <span className="muted">Not connected</span> : <>{fromBox} <span className="muted">via {via}</span></>}</dd>
            <dt>Subject</dt><dd>{d.subject}{d.swap && d.swap.to === d.subject && <small className="muted">{d.swap.text}</small>}</dd>
          </dl>
          {!compact && <div data-approval-body=""><PersonalBody d={d} flat />{unsubLine(state) && <small className="muted">{unsubLine(state)}</small>}</div>}
          <Button variant="ghost" size="icon-sm" data-approval-copy="" aria-label="Copy email" title="Copy email" onClick={copy}><RayaIcon name="copy" size="sm" /></Button>
        </div>}
        {open && needs.filter((x, j, all) => all.findIndex(y => y.app === x.app) === j).map(x => (
          <div key={x.need} data-approval-need="">
            <Logo name={x.app} size={20} /><span>{x.app} is not connected</span>
            <Button variant="tonal" size="sm" onClick={() => onConnect?.(x.need)}>Connect</Button>
          </div>
        ))}
        {!compact && open && !buf && <div data-approval-why=""><DraftWhy key={'why' + d.id} d={d} fold /><GroundingBar key={d.id} d={d} /></div>}
      </div>
      <footer data-card-zone="footer" data-approval-zone="foot">
        {open && onSkip && <Button variant="ghost" theme="neutral" data-approval-skip="" data-skip-action="" onClick={() => { setBuf(null); onSkip() }}><RayaIcon name="x" size="sm" />Skip</Button>}
        <span data-approval-meta="">{open && blocked ? hint : cap ? <button type="button" className={over ? 'over' : undefined} title="Daily limit, set in Settings > Sending" onClick={() => go('/settings/sending')}>{capText(cap)}</button> : note}</span>
        {open && <Button variant="tonal" theme="neutral" onClick={editToggle}><RayaIcon name={buf ? 'check' : 'edit'} size="sm" />{buf ? 'Done' : 'Edit'}</Button>}
        <Button variant="solid" theme="primary" disabled={!open || blocked || !onApprove} onClick={() => { if (buf) done(); onApprove?.() }}>
          {open ? <><RayaIcon name="check" size="sm" />{k > 1 ? `Approve ${k}` : 'Approve'}</> : <><RayaIcon name="check" size="sm" />{label}</>}
        </Button>
      </footer>
    </section>
  )
  return (
    <section className={'outbound-approval' + (interactive ? '' : ' static')} aria-label={label}>
      <span className={'spill icon-only ' + tone} role="img" aria-label={label} title={label}><Icon name={ic} /></span>
      <h4 className="outbound-approval-title">Send {n(k, 'email')}{name ? ` · ${name}` : ''}</h4>
      {interactive && open && !buf && <PersonalizingLine drafts={drafts} />}
      {buf ? <div className="stack16">
        <label className="draft-field"><span className="small muted">Subject</span><input className="input" value={buf.subject} onChange={e => setBuf(b => ({ ...b, subject: e.target.value }))} /></label>
        <label className="draft-field"><span className="small muted">Body</span><SuggestBody d={d} rows={8} value={buf.body} onChange={v => setBuf(b => ({ ...b, body: v }))} /></label>
      </div> : <dl className="key-value key-value-box">
        <dt>To</dt><dd>{names.slice(0, shown).join(', ')}{more > 0 && <span className="muted"> + {more} more</span>}</dd>
        <dt>From</dt><dd>{noEmail ? <span className="muted">Not connected</span> : <>{fromBox} <span className="muted">· via {via}</span></>}</dd>
        <dt>Subject</dt><dd>{d.subject}{d.swap && d.swap.to === d.subject && <small className="muted">{d.swap.text}</small>}</dd>
        {live && open && (d.held || sendCheck(state, d)) && <><dt>Held</dt><dd className="held-why">{d.held || sendCheck(state, d)}</dd></>}
        {!compact && <><dt>Email</dt><dd className="outbound-approval-body"><PersonalBody d={d} flat />{interactive && unsubLine(state) && <small className="muted outbound-approval-unsubscribe">{unsubLine(state)}</small>}</dd></>}
      </dl>}
      {/* Why this email, for the one on screen (11 Nov 2026, DraftWhy). Not on the #/demo picture or the compact card. */}
      {interactive && !compact && open && !buf && <DraftWhy key={'why' + d.id} d={d} />}
      {interactive && !buf && !compact && <GroundingBar key={d.id} d={d} />}
      {/* Email and calendar can both point at 1 app (Google Workspace): 1 row per app, its Connect covers both. */}
      {open && needs.filter((x, j, all) => all.findIndex(y => y.app === x.app) === j).map(x => (
        <div key={x.need} className="outbound-approval-need">
          <Logo name={x.app} size={20} /><span className="grow min-width-0">{x.app} · Not connected</span>
          <Btn live={live} className="btn sm" onClick={() => onConnect?.(x.need)}>Connect</Btn>
        </div>
      ))}
      {open && <div className="outbound-approval-pager">
        <Btn live={live} className="icon-button" aria-label="Previous email" disabled={i === 0} onClick={() => move(-1)}><Icon name="prev" /></Btn>
        <Btn live={live} className="icon-button" aria-label="Next email" disabled={i >= k - 1} onClick={() => move(1)}><Icon name="right" /></Btn>
        <span className="small muted min-width-0" title={`Each written for its ${per}`}>{i + 1} of {k}</span>
        <span className="grow" />
        {cap && <button type="button" className={'link-button small outbound-approval-caption' + (over ? ' over' : '')} title="Daily limit, set in Settings > Sending" onClick={() => go('/settings/sending')}>{capText(cap)}</button>}
        {/* Send a test of the email on screen to yourself (Proposed, 18 Oct 2026, after Rox's Send Test Email, LkZVpDM0QhQ @ 1:13). */}
        {interactive && !noEmail && <Btn live={live} className="link-button outbound-approval-remove" onClick={() => notify(`Test of the email to ${recipientOf(d).name} sent to ${state.user.Email}. Sending is simulated.`)}>Send test to me</Btn>}
        {onRemove && <Btn live={live} className="link-button outbound-approval-remove" onClick={remove}>Remove</Btn>}
      </div>}
      <div className="outbound-approval-actions">
        {open && onSkip && <Btn live={live} className="btn" onClick={() => { setBuf(null); onSkip() }}>Skip</Btn>}
        <span className="grow" />
        {open && <Btn live={live} className="btn" onClick={() => buf ? done() : setBuf({ id: d.id, subject: d.subject, body: d.body })}><Icon name={buf ? 'check' : 'edit'} />{buf ? 'Done' : 'Edit'}</Btn>}
        <Btn live={live} className={'btn primary outbound-approval-go' + (open ? '' : ' done')} disabled={!open || blocked || (live && !onApprove)} onClick={() => { if (buf) done(); onApprove?.() }}>
          {open ? 'Approve' : <><Icon name="check" />Approved</>}
        </Btn>
      </div>
      {open && blocked && <p className="small muted outbound-approval-hint">{hint}</p>}
      {/* Checked at send time (18 Oct 2026): how many of this batch will be held, and why. The rest send on Approve. */}
      {live && open && drafts.some(x => sendCheck(state, x)) && <p className="small admin-warn row top gap6"><Icon name="warn" />{(() => { const h = drafts.filter(x => sendCheck(state, x)).length; return `${h} of ${k} held: email missing or not verified. ${h === k ? 'Nothing sends.' : 'The rest send.'}` })()}</p>}
      {open && note && <p className="small muted">{note}</p>}
    </section>
  )
}

/* The send row under the card, from POST.sending: Sending (blue) until POST.sent, then Done (green). Sending is simulated. */
export function SendRow({ via, from, count, t, beats }) {
  return <ToolRow ic={<Logo name={via} size={16} />} name={`Send with ${via}`} detail={`${n(count, 'email')} sent from ${from}`}
    t={t} startAt={beats.sending} doneAt={beats.sent} runLabel="Sending" note="Sending is simulated." />
}

const cap = x => x ? x[0].toUpperCase() + x.slice(1) : x
/* The first reply, as it lands in the email app: who, the quote in curly quotes, when, and that it is seed text.
   reply: outbound.js bookSlots output ({ whoId, at, text }). at: when it landed (run.repliedAt); none reads 'Just now'. */
function ReplyCard({ reply, via, at }) {
  const l = runLead(reply?.whoId)
  if (!l) return null
  return (
    <div className="reply-card">
      <Logo name={via} size={20} />
      <div className="grow min-width-0">
        <b>{l.name} replied</b>
        <p className="reply-quote">“{reply.text}”</p>
        <small className="muted">Seed reply.</small>
      </div>
      <span className="muted nowrap">{at ? cap(rel(at)) : 'Just now'}</span>
    </div>
  )
}

/* The 3 outcome chips: a number and what it counts, every one from runNumbers. Leads written to a CRM carry the same
   simulated note as the send and book rows, once the last chip is in. */
function OutcomeChips({ run, nums, t = Infinity, beats, mountT = -Infinity }) {
  const last = beats ? beats.chips + 2 * beats.chipStep : -Infinity, crm = run.dest && run.dest !== 'Raya'
  return <>
    <div className="outcomes">
      {outcomeChips(run, nums).map(([v, label], i) => {
        const at = beats ? beats.chips + i * beats.chipStep : -Infinity
        return t >= at && <span key={label} className={'outcome outbound-run-rise' + still(mountT, at)}><b>{v}</b>{label}</span>
      })}
    </div>
    {crm && t >= last && <p className={'outcome-note outbound-run-rise' + still(mountT, last)}>Writing to {run.dest} is simulated.</p>}
  </>
}

/* '2 already have open deals in Salesforce, so I left them out.' The sample data drops 'already': nothing was there before.
   3 reasons, in planRun's order: an open deal, an earlier run, an existing contact (a sequence or a meeting). */
function skipLine({ skippedDeal: d = 0, skippedEarlier: e = 0, skippedContact: c = 0 }, where, sample, skipped = []) {
  const deals = d === 1 ? 'has an open deal' : 'have open deals', were = e === 1 ? 'was' : 'were', them = d + e + c === 1 ? 'it' : 'them'
  const x = skipped.find(z => z.why === 'contact')
  const contact = c === 1 ? (x?.sequenceName ? `1 is already in ${x.sequenceName}` : '1 already has a meeting with you') : `${c} are already your people`
  const parts = [d && `${d} ${sample || e || c ? '' : 'already '}${deals} in ${where}`, e && `${e} ${were} in an earlier run`, c && contact].filter(Boolean)
  if (!parts.length) return `None of them has an open deal in ${where}.`
  return `${namesList(parts)}, so I left ${them} out.`
}

/* The run's 3 tool calls: search, enrich, read the CRM (or the sample deals). doneAt is each call's beat. */
const runTools = (ctx, beats) => [
  { ic: 'globe', name: 'Search the web', detail: 'Open RevOps roles' },
  { ic: 'spark', name: 'Enrich leads', detail: 'Headcount, buyer, verified email' },
  ctx.sample ? { ic: 'record', name: 'Read sample deals', detail: 'No CRM connected' }
    : { ic: <Logo name={ctx.crm} size={16} />, name: `Read ${ctx.crm}`, detail: ctx.expired ? 'Imported deals, not syncing' : 'Open deals and owners' },
].map((r, i) => ({ ...r, doneAt: beats.toolDone[i] }))

/* The run, block by block, on its beats. Each block rises in when it arrives, or shows still when it arrived more than 1s before mount.
   run: the stored run (its planRun snapshot flat on it: leads, skipped, postedAt, matched). nums: runNumbers. drafts: the batch drafts in fit order.
   ctx: { crm, sample, expired, via, from, cal, dest, needs, note, week }. needs: [{need, app}] still to connect before Approve.
   week: the calendar card's { days, events, account, compact } (calendar.js calendarEvents on the days from booking).
   bookings: the run's booked Event records, in reply order.
   Handlers: onEdit(id, patch), onApprove(), onRemove(draftId), onSkip(), onRestore(), onConnect(need), onConnectCrm(), onSeeWeek(). */
export function OutboundRun({ run, nums, drafts = [], bookings = [], ctx, beats, t, mountT = -Infinity, interactive = true, head = true, chips = true, calCard = true, compact, reasoning, log, onEdit, onApprove, onRemove, onSkip, onRestore, onConnect, onConnectCrm, onSeeWeek }) {
  const b = runBlocks(run, nums, drafts, beats, t, bookings)
  const rise = k => 'outbound-run-rise' + still(mountT, first(beats[k]))
  const where = ctx.sample ? 'the sample CRM data' : ctx.crm
  const toolRows = runTools(ctx, beats)
  const skipped = run.skipped || []
  const leftOut = [...skipped.filter(x => x.why === 'deal').map(x => `${x.company} (${x.stage})`), ...skipped.filter(x => x.why === 'contact').map(x => `${x.company} (${x.sequenceName ? 'in ' + x.sequenceName : 'meeting booked'})`),
    ...(nums.skippedEarlier ? [`${nums.skippedEarlier} from an earlier run`] : [])]
  const held = (run.leads?.held || []).length
  return (
    <div className="outbound-run">
      {head && <div className="outbound-run-head">
        <Face teammate={TEAMMATE.sachin} size={24} dot={false} />
        <b>{OUTBOUND_RUN.agent}</b>
        <span className="muted grow min-width-0 truncate">{OUTBOUND_RUN.desc}</span>
      </div>}
      {chips && <ChapterChips active={Math.min(chapterAt(beats, t), b.chapterCap)} />}
      {log}
      {b.ack && <p className={'outbound-run-say ' + rise('ack')}>On it. I'll search{ctx.prospects ? ` ${ctx.prospects}` : ''}, enrich and check {ctx.sample ? 'the sample deals' : ctx.crm} before anyone gets an email.</p>}
      {b.ack && reasoning}
      {b.tools && !log && <div className={rise('tools')}><ToolCard rows={toolRows} t={t} startAt={beats.tools} collapseAt={beats.collapse} interactive={interactive} /></div>}
      {b.result && <div className={'outbound-run-block ' + rise('result')}>
        <p className="outbound-run-say">Found {nums.found} companies hiring RevOps. {skipLine(nums, where, ctx.sample, skipped)}</p>
        {leftOut.length > 0 && <p className="outbound-run-say muted">Left out: {namesList(leftOut)}.</p>}
        {/* A note, not a block: the run carries on with the sample deals, so the bar is grey. Needs approval stays the only yellow. */}
        {ctx.sample && <div className="draft-bar info row gap8 wrap">
          <Icon name="info" /><span className="grow">I checked the sample deals, not your CRM.</span>
          {onConnectCrm && <Btn live={interactive} className="btn sm" onClick={onConnectCrm}>Connect CRM</Btn>}
        </div>}
        {!run.matched && <div className="draft-bar info row gap8"><Icon name="info" /><span className="grow">Sample leads for a RevOps search. The list does not follow your prompt.</span></div>}
        {!b.fresh && <p className="outbound-run-say">Nothing new to email.</p>}
      </div>}
      {b.rows && <div className={rise('rows')}><LeadTable run={run} t={t} beats={beats} compact={compact} mountT={mountT} /></div>}
      {b.verdict && <div className={'outbound-run-block ' + rise('verdict')}>
        {b.fits ? <>
          <p className="outbound-run-say"><b>{nums.qualified} {nums.qualified === 1 ? 'matches' : 'match'} your ICP:</b> {ICP.line}</p>
          {nums.low > 0 && <p className="outbound-run-say">The other {nums.low} {nums.low === 1 ? "doesn't fit, so I won't email it" : "don't fit, so I won't email them"}.</p>}
        </> : <p className="outbound-run-say">None of them match your ICP, so I won't email anyone.</p>}
      </div>}
      {/* The count follows the batch (Remove takes 1 out). A skipped batch keeps the number it was written with. */}
      {b.wrote && <p className={'outbound-run-say ' + rise('wrote')}>I wrote {n(nums.batch || (run.draftIds || []).length, 'email')}, 1 for each lead.{held ? ` ${held} ${held === 1 ? 'is' : 'are'} already in another batch.` : ''} Nothing sends until you approve.</p>}
      {b.heldOff && <p className={'outbound-run-say muted ' + rise('wrote')}>Another batch already has {held === 1 ? 'this lead' : 'these leads'}, so I wrote no emails.</p>}
      {b.approval && <div className={rise('approval')}>
        <ApprovalCard drafts={b.card} from={ctx.from} via={ctx.via} phase={phaseAt(run, beats, t)} interactive={interactive} compact={compact} needs={ctx.needs || []} note={ctx.note}
          onConnect={onConnect} onApprove={onApprove} onEdit={onEdit} onRemove={onRemove} onSkip={onSkip} />
      </div>}
      {b.sending && <div className={rise('sending')}><SendRow via={run.via || ctx.via} from={run.from || ctx.from} count={nums.emailed} t={t} beats={beats} /></div>}
      {b.skipped && <p className={'outbound-run-say muted row gap8 wrap ' + rise('approval')}><span>You skipped these emails. Nothing was sent.</span>
        {onRestore && interactive && <button type="button" className="link-button" onClick={onRestore}>Restore</button>}</p>}
      <PostBlocks run={run} nums={nums} bookings={bookings} b={b} ctx={ctx} beats={beats} t={t} mountT={mountT} rise={rise} calCard={calCard}
        onSeeWeek={interactive ? onSeeWeek : undefined} />
    </div>
  )
}

/* After sending: the reply, who said yes, the booking row, the calendar card, the closing line and the 3 outcome chips.
   The calendar card is the proof in the user's own calendar, with no click after Approve: the run's bookings drop in at
   beats.events, then the credit chip at beats.credit. Every number reads the run's bookings, never a constant. */
function PostBlocks({ run, nums, bookings, b, ctx, beats, t, mountT, rise, calCard, onSeeWeek }) {
  const replies = Array.isArray(run.replies) ? run.replies : []
  const via = run.via || ctx.via, cal = run.cal || ctx.cal, k = bookings.length
  const firsts = replies.map(r => runLead(r.whoId)?.first).filter(Boolean)
  const week = ctx.week || { days: [], events: [] }, days = week.days || []
  const inView = new Set(days.map(ymd)), allInView = k > 0 && bookings.every(x => inView.has(ymd(x.StartDateTime)))
  const ev = beats.events || [], dropAt = i => i < ev.length ? ev[i] : (ev.at(-1) ?? beats.cal) + (i - ev.length + 1) * 500
  const drops = Object.fromEntries(bookings.map((x, i) => [x.Id, dropAt(i)]))
  // #/demo types the closing line from beats.closing to beats.closingTypeEnd, then makes it bold at beats.bold.
  // The product has neither beat: the line shows whole and bold at closing.
  const bold = beats.bold == null || t >= beats.bold
  const closing = `Done. ${allInView ? 'Your week has' : 'Your calendar has'} ${k} new first ${k === 1 ? 'meeting' : 'meetings'}.`
  const c0 = first(beats.closing), c1 = beats.closingTypeEnd
  const typed = c1 > c0 ? closing.slice(0, Math.ceil(closing.length * Math.min(1, Math.max(0, (t - c0) / (c1 - c0))))) : closing
  const lastChip = beats.chips + 2 * (beats.chipStep || 0)
  return <>
    {b.reply && <div className={rise('reply')}><ReplyCard reply={replies[0]} via={via} at={run.repliedAt} /></div>}
    {b.saidYes && <p className={'outbound-run-say ' + rise('saidYes')}>{namesList(firsts)} said yes. Booking the {firsts.length === 1 ? 'time' : 'times'} they picked.</p>}
    {b.noReply && <p className={'outbound-run-say muted ' + rise('reply')}>No replies with a time yet. Replies come to you.</p>}
    {b.book && <div className={rise('book')}><ToolRow ic={<Logo name={cal} size={16} />} name={`Book with ${cal}`} detail={`${n(k, 'meeting')}, ${OUTBOUND_RUN.meetingMin} minutes each`}
      t={t} startAt={beats.book} doneAt={beats.booked} runLabel="Booking" note="Booking is simulated." /></div>}
    {b.cal && calCard && days.length > 0 && <div className={'cal-card ' + rise('cal')}>
      <WeekCalendar variant="gcal" compact={!!week.compact} app={cal} account={week.account} days={days} events={week.events || []} rangeLabel={fmtRange(days[0], days.at(-1))}
        t={t} drops={drops} creditAt={beats.credit} credit={`${OUTBOUND_RUN.agent} booked ${n(k, 'meeting')}`} />
    </div>}
    {b.closing && <p className={'outbound-run-say ' + (bold ? 'strong ' : '') + rise('closing')}>{typed}</p>}
    {b.chips && <OutcomeChips run={run} nums={nums} t={t} beats={beats} mountT={mountT} />}
    {b.chips && onSeeWeek && t >= lastChip && <button type="button" className={'link-button see-week ' + rise('chips')} onClick={onSeeWeek}>See your week<Icon name="arrowR" /></button>}
  </>
}

/* The run in a chat thread. t = ms since startedAt on useBeatClock: 1 setTimeout per beat, no interval, so rows and scores reveal
   1 at a time on their own beats. Approve, Remove, Skip and Restore go through the store, so chat and Review show 1 state.
   Scroll: only when a block arrives, only while the reader is within 80px of the bottom. A reader who scrolls up stays put. */
const SCROLL_ON = ['result', 'verdict', 'wrote', 'approval', 'sending', 'reply', 'saidYes', 'book', 'cal', 'closing', 'chips']
const GLIDE_MS = 370
export function OutboundRunLive({ chat, m }) {
  const slot = useContext(RunHeadSlot), shell = useContext(ShellReply)
  const { state, dispatch, openConnect, approveOutbound, removeFromBatch, skipBatch, restoreBatch, showRun } = useStore()
  const run = runById(state, m.runId)
  const beats = useMemo(() => runBeats(run), [run?.startedAt, run?.approvedAt])
  // The batch drafts in the run's own order (fit order), from state.drafts. The booked Events in reply order, from state.bookings.
  const drafts = batchDrafts(state, run)
  const bookings = runBookings(run, state)
  const nums = run ? runNumbers(run, state) : null
  const fresh = nums?.fresh || 0
  const { t, mountT } = useBeatClock(run?.startedAt, beats, { fresh, chips: 3 })
  // On screen: the store shows no booking toast for this run while the thread is open (the calendar card is the credit).
  useEffect(() => run?.id ? showRun(run.id) : undefined, [run?.id])
  /* The calendar card: 5 work days from when the run booked (bookedAt, the later of approval and now, the same anchor as
     outbound.js runReplies), so every booking and the reply that names it are in view. Before the replies land: from approval.
     At 640px and below the card is compact and shows only the days that hold a booking, so nothing hides behind a sideways scroll. */
  const narrow = useMedia('(max-width: 640px)')
  const anchor = run?.bookedAt || run?.approvedAt
  const week5 = useMemo(() => anchor ? workdays(anchor) : [], [anchor])
  const heldDays = bookings.map(x => ymd(x.StartDateTime)).sort().join()
  const days = useMemo(() => narrow && heldDays ? week5.filter(d => heldDays.split(',').includes(ymd(d))) : week5, [week5, narrow, heldDays])

  // Is the reader at the bottom? Kept from scroll events, so content that grows under a still reader keeps them following.
  const root = useRef(), pinned = useRef(true), raf = useRef(0)
  useEffect(() => {
    const sc = root.current?.closest('.thread')
    if (!sc) return
    const on = () => { pinned.current = sc.scrollHeight - sc.scrollTop - sc.clientHeight <= 80 }
    const stop = () => cancelAnimationFrame(raf.current)
    on()
    sc.addEventListener('scroll', on, { passive: true }); sc.addEventListener('wheel', stop, { passive: true }); sc.addEventListener('touchstart', stop, { passive: true })
    return () => { stop(); sc.removeEventListener('scroll', on); sc.removeEventListener('wheel', stop); sc.removeEventListener('touchstart', stop) }
  }, [])
  const blocks = run ? runBlocks(run, nums, drafts, beats, t, bookings) : {}
  const arrived = SCROLL_ON.filter(k => blocks[k]).join()
  const prev = useRef(arrived)
  useEffect(() => {
    const grew = arrived.length > prev.current.length
    prev.current = arrived
    const sc = root.current?.closest('.thread')
    if (!grew || !sc || !pinned.current) return
    const from = sc.scrollTop, to = sc.scrollHeight - sc.clientHeight
    if (to <= from) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { sc.scrollTop = to; return }
    cancelAnimationFrame(raf.current)
    const t0 = performance.now()
    const step = at => { const k = Math.min(1, (at - t0) / GLIDE_MS); sc.scrollTop = from + (to - from) * (1 - Math.pow(1 - k, 3)); if (k < 1) raf.current = requestAnimationFrame(step) }
    raf.current = requestAnimationFrame(step)
  }, [arrived])

  if (!run) return <p className="muted">This run is not saved in this browser.</p>
  const via = appFor(state, 'email'), k = drafts.filter(d => d.status === 'pending').length, cal = run.cal || appFor(state, 'calendar')
  const ctx = {
    crm: run.crm, sample: !!run.sample, expired: !!run.expired, prospects: has(state, 'prospects') ? 'Apollo' : null,
    via, from: primaryMailbox(state), cal: appFor(state, 'calendar'),
    dest: leadsDest(state), needs: cardNeeds(state), note: approveNote(state, k),
    week: { days, compact: narrow, events: bookings.length ? calendarEvents(state, days) : [], account: state.conn?.[cal]?.accountEmail || state.user.Email },
  }
  const onConnectCrm = has(state, 'crm') ? undefined
    : () => openConnect({ need: 'crm', job: 'outbound', reason: 'Connect your CRM so Raya checks your real deals before it emails anyone.' })
  // Shell: the answer head already names the agent, so no run head and no chapter chips; the work log carries the steps,
  // the reasoning and the tool calls, collapsed (chat structure review, 8 Dec 2026).
  const log = shell ? <RunWorkLog run={run} nums={nums} drafts={drafts} bookings={bookings} ctx={ctx} beats={beats} t={t} slot={slot} /> : null
  return (
    <div ref={root} className="outbound-run-live">
      <OutboundRun run={run} nums={nums} drafts={drafts} bookings={bookings} ctx={ctx} beats={beats} t={t} mountT={mountT} head={!shell} chips={!shell} log={log}
        reasoning={shell ? null : <RunReasoning run={run} nums={nums} ctx={ctx} t={t} beats={beats} />}
        onEdit={(id, patch) => dispatch({ type: 'draftUpdate', id, patch })} onConnectCrm={onConnectCrm}
        onApprove={() => approveOutbound(run.id, 'chat')} onRemove={id => removeFromBatch(run.id, id)} onSkip={() => skipBatch(run.id)}
        onRestore={() => restoreBatch(run.id)} onConnect={need => openConnect(batchConnect(need, k))} />
    </div>
  )
}

/* Reasoning for the run in chat (Proposed, 18 Oct 2026, after Rox's Reasoning panel, mKk4glxynss @ 1:00.0): the plan in plain words,
   the defaults the prompt left open and why, and the first person Raya drafts for once the fit check is in. Collapsed by default,
   so the run's own blocks stay in view. Every name and number reads the run (runNumbers, runLead), never a constant. */
function reasonLines(run, nums, ctx, t, beats) {
  const firstFit = (run.leads?.qualified || []).map(runLead).find(Boolean)
  const verdict = beats.verdict != null && t >= first(beats.verdict)
  const lines = [
    `You asked me to find, qualify and book. I search the web for companies hiring RevOps, enrich them, then check ${ctx.sample ? 'the sample deals' : ctx.crm} so nobody with an open deal gets an email.`,
    `Fit is your ICP: ${ICP.line} Fit ${ICP.fitMin} or above gets an email.`,
    `No cadence was given, so I use the ${OUTBOUND_STEPS.length}-step rhythm: ${OUTBOUND_STEPS.map(x => x.channel === 'LinkedIn' ? x.channel : x.channel.toLowerCase()).join(', ')} over ${OUTBOUND_STEPS.at(-1).day} days. Later steps wait for your review.`,
    `No number of results was given, so I take every new lead the search finds (${nums.found} here). The count is not guaranteed.`,
    verdict ? (firstFit ? `I draft for each lead that fits. The first is ${firstFit.name}, ${firstFit.title} at ${firstFit.company}, fit ${firstFit.fit}.` : 'Nobody fits, so I draft for nobody.') : 'I pick who to draft for once the fit check is done.',
  ]
  return lines
}
function RunReasoning({ run, nums, ctx, t, beats }) {
  const [open, setOpen] = useState(false)
  const lines = reasonLines(run, nums, ctx, t, beats)
  return (
    <section className="outbound-run-reason" aria-label="Reasoning">
      <button type="button" className="tool-call-head" aria-expanded={open} onClick={() => setOpen(o => !o)}><Icon name="spark" />Reasoning<Icon name="chev" className={open ? 'flip' : ''} /></button>
      {open && <ol className="outbound-run-reason-lines small">{lines.map(l => <li key={l}>{l}</li>)}</ol>}
    </section>
  )
}

/* The outbound run as a work log (chat structure review, 8 Dec 2026). The 3 chapters are the steps, 1 below another; each carries
   its reasoning and its tool calls, so the reply body keeps only what Raya found and what needs you. Collapsed by default.
   Where it stands: working on a step, waiting on your approval, waiting for replies, or done (including a run that ended early
   because nothing was new or nothing fit; those steps read 'Not needed'). Every line reads the run, never a constant. */
function RunWorkLog({ run, nums, drafts, bookings, ctx, beats, t, slot }) {
  const b = runBlocks(run, nums, drafts, beats, t, bookings)
  const chapters = OUTBOUND_RUN.chapters, active = Math.min(chapterAt(beats, t), b.chapterCap)
  const ended = b.closing || b.chips || b.skipped || b.heldOff || (b.result && !b.fresh) || (b.verdict && !b.fits)
  const phase = phaseAt(run, beats, t), awaiting = b.approval && phase === 'awaiting' && !b.skipped
  const waitingReplies = phase === 'sent' && !b.closing && !b.noReply
  const lines = reasonLines(run, nums, ctx, t, beats)
  const toolState = r => t >= r.doneAt ? 'done' : 'run'
  const tools = b.tools ? runTools(ctx, beats).map(r => <WorkLogTool key={r.name} icon={typeof r.ic === 'string' ? <Icon name={r.ic} /> : r.ic}
    name={r.name} detail={r.detail} state={toolState(r)} />) : []
  const items = [
    [lines[0] && <WorkLogNote key="plan">{lines[0]}</WorkLogNote>, lines[3] && <WorkLogNote key="count">{lines[3]}</WorkLogNote>, ...tools,
      b.result && <WorkLogNote key="found">Found {nums.found} {nums.found === 1 ? 'company' : 'companies'}, {nums.fresh} new.</WorkLogNote>],
    [<WorkLogNote key="icp">{lines[1]}</WorkLogNote>,
      b.verdict && <WorkLogNote key="fit">{nums.qualified} of {nums.fresh} fit. {lines[4]}</WorkLogNote>],
    [<WorkLogNote key="cadence">{lines[2]}</WorkLogNote>,
      b.wrote && <WorkLogNote key="wrote">Wrote {n(nums.batch || (run.draftIds || []).length, 'email')}.</WorkLogNote>,
      awaiting && <WorkLogNote key="wait">Waiting for your approval. Nothing sends before it.</WorkLogNote>,
      b.skipped && <WorkLogNote key="skip">You skipped the batch. Nothing was sent.</WorkLogNote>,
      phase === 'sent' && <WorkLogNote key="sent">Sent {n(nums.emailed || 0, 'email')}.</WorkLogNote>,
      b.closing && <WorkLogNote key="booked">Booked {n(bookings.length, 'meeting')}.</WorkLogNote>],
  ].map(x => x.filter(Boolean))
  const stepState = k => k > b.chapterCap && ended ? 'skipped' : k < active || (k === active && ended) ? 'done'
    : k === active ? (awaiting ? 'you' : 'run') : 'wait'
  const steps = chapters.map((label, i) => {
    const st = stepState(i + 1)
    return { label, state: st, meta: st === 'skipped' ? 'Not needed' : undefined, items: st === 'wait' || st === 'skipped' ? [] : items[i] }
  })
  const label = ended ? `Worked through ${active} of ${chapters.length} steps`.replace(`${chapters.length} of ${chapters.length}`, `${chapters.length}`)
    : awaiting ? 'Waiting for your approval' : waitingReplies ? 'Waiting for replies' : `${chapters[active - 1]}`
  const state = ended ? 'done' : awaiting ? 'you' : 'run'
  return <WorkLogBlock slot={slot} state={state} label={label} steps={steps} />
}
