/* Meetings (Proposed, 22 Oct 2026). #/meetings (Today, Upcoming, Past) and #/meetings/<id> (prep brief before, summary,
   transcript, action items and follow-up after). Matches Lightfield's meeting recorder, pre-meeting brief, summary, action items
   and follow-up drafts. Raya does it better on trust: every brief line and summary bullet cites its source with a quote and a
   timestamp, record changes from a call are suggestions you approve (nothing writes on its own), the follow-up waits in Approvals,
   and internal meetings are never recorded unless you turn it on. Demo data: src/data/meetings.js. */
import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import { Avatar, Toggle, Segmented, SectionLabel } from '../components/ui'
import { SuggestionCard, recordPath, updatesOf } from '../components/Suggestion'
import { crmOf, display, fieldOf, recordsOf } from '../crm'
import { CONTACTS } from '../data'
import { dayMonth, fmtClock, fmtDate, fmtShortDay, isToday, rel } from '../time'
import { MEETINGS, RECORDER_LABEL, fmtT, isPast, meetUi, meetingOf, recorderOf, setMeetUi, useMeetUi } from '../data/meetings'
import '../styles/crm.css'
import '../styles/meetings.css'

const them = m => m.attendees.filter(a => !a.us)
const firstName = n => n.split(' ')[0]

// A meeting suggestion in the store: seeded ones by id, mapped ones (queued with crmSuggest) by record, field and quote.
const storeSugOf = (state, s) => crmOf(state).suggestions.find(x => s.seed ? x.id === s.seed : s.map && x.status !== 'replaced' && x.object === s.map.object && x.recordId === s.map.recordId && x.field === s.map.field && x.quote === s.quote) || null
// Queue every mapped change from recorded meetings into Approvals once, as real pending suggestions. Nothing is written to a record.
function useQueueSuggestions() {
  const { state, dispatch } = useStore()
  useEffect(() => {
    if (meetUi().queued) return
    setMeetUi(x => ({ ...x, queued: true }))
    MEETINGS.forEach(m => (m.suggestions || []).filter(s => s.map && !storeSugOf(state, s)).forEach(s => dispatch({ type: 'crmSuggest', ...s.map, value: s.value, quote: s.quote,
      source: { kind: 'meeting', from: s.who, at: m.at, title: m.title }, why: s.why, origin: 'meeting' })))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
}
// Store suggestions are decided with crmApprove and crmSkip; the rest (no field yet) are decided here.
function pendingCount(m, state, u) {
  return (m.suggestions || []).filter(s => s.seed || s.map ? storeSugOf(state, s)?.status === 'pending' : !u.local[s.id]).length
}

function Faces({ people }) {
  return <span className="meeting-faces" aria-label={people.map(p => p.name).join(', ')}>{people.slice(0, 3).map(p => <span key={p.name} title={p.name}><Avatar name={p.name} /></span>)}{people.length > 3 && <span className="meeting-more">+{people.length - 3}</span>}</span>
}
function Recorder({ state }) {
  return <span className={'meeting-rec ' + state}><Icon name={state === 'will' || state === 'recorded' ? 'record' : 'lock'} />{RECORDER_LABEL[state]}</span>
}

/* ---------- List (redesigned 22 Oct 2026, growth.design principles) ----------
   - Von Restorff: the next call gets 1 highlighted card with a countdown, what to prepare and 1 primary action.
   - Zeigarnik and goal gradient: unfinished work from past calls is totalled in 1 bar with 1 action, not spread over rows.
   - Proximity: status chips sit next to the meeting name; the company sits under the title; recording is a quiet icon.
   - Hick's law: 1 filter (External only, All) with the hidden count shown, 1 primary action per block.
   - Progressive disclosure: the recording policy is a 1-line footnote with a link, not a paragraph. */
function Status({ m, state, u }) {
  if (!isPast(m)) return m.prep ? <span className="meeting-list-chip">{u.brief[m.id] ? 'Brief by email at 8:00' : 'Brief ready'}</span> : null
  if (!m.transcript) return null
  const n = pendingCount(m, state, u), draft = !u.drafts[m.id]?.queued && m.followup
  return <>{n > 0 && <span className="meeting-list-chip act">{n} to approve</span>}{draft && <span className="meeting-list-chip act">Follow-up draft</span>}</>
}
function MeetingList({ inHub }) {
  const { state, go } = useStore()
  const u = useMeetUi()
  const [all, setAll] = useState(false)
  const shown = MEETINGS.filter(m => all || m.external), hidden = MEETINGS.length - MEETINGS.filter(m => m.external).length
  const upcoming = shown.filter(m => !isPast(m)).sort((a, b) => a.at.localeCompare(b.at))
  const next = upcoming.find(m => m.external && m.prep) || null
  const groups = [
    ['Today', shown.filter(m => isToday(m.at) && m !== next).sort((a, b) => a.at.localeCompare(b.at))],
    ['Upcoming', shown.filter(m => !isToday(m.at) && !isPast(m) && m !== next).sort((a, b) => a.at.localeCompare(b.at))],
    ['Past', shown.filter(m => !isToday(m.at) && isPast(m)).sort((a, b) => b.at.localeCompare(a.at))],
  ].filter(([, rows]) => rows.length)
  const past = MEETINGS.filter(m => isPast(m) && m.transcript)
  const approvals = past.reduce((n, m) => n + pendingCount(m, state, u), 0), drafts = past.filter(m => m.followup && !u.drafts[m.id]?.queued).length
  const calls = past.filter(m => pendingCount(m, state, u) || (m.followup && !u.drafts[m.id]?.queued)).length
  const p = next?.prep
  return (
    <>
      {/* In Accounts (inHub) the page h1 is "Accounts" and the tab says Meetings: 1 h1 per page (8 Nov 2026). 9 Nov 2026: the filter sits
          in a slim bar at the left, like Table/Board on the other lists, not alone on an empty title row. */}
      {(() => { const seg = <Segmented label="Which meetings" value={all ? 'all' : 'external'} onChange={v => setAll(v === 'all')}
          opts={[{ id: 'external', label: 'External only' }, { id: 'all', label: 'All', count: hidden > 0 ? MEETINGS.length : null }]} />
        return inHub ? <div className="meeting-list-bar">{seg}</div> : <div className="page-hero row gap8"><h1 className="grow">Meetings</h1>{seg}</div> })()}
      <div className="crm-body meeting-body meeting-list">
        {next && <section className="meeting-list-next" aria-labelledby="ml-next-h">
          <div className="meeting-list-next-main">
            <p className="meeting-list-kicker"><span className="meeting-prep-until">{untilLabel(next.at) || 'Soon'}</span>Next up · {isToday(next.at) ? 'Today' : fmtShortDay(next.at)}, {fmtClock(next.at)} · {next.mins} min</p>
            <h2 id="ml-next-h" className="meeting-list-next-title">{next.title}</h2>
            <p className="meeting-list-next-subtitle">{next.company}<Faces people={next.attendees} /></p>
            {p && <ul className="meeting-list-prep">
              {p.asks.length > 0 && <li className="ask"><span className="meeting-list-icon"><Icon name="reply" /></span><span><b>{p.asks.length} to answer.</b> {p.asks[0].text}</span></li>}
              {p.risks.length > 0 && <li className="risk"><span className="meeting-list-icon"><Icon name="warn" /></span><span><b>{p.risks.length} to handle.</b> {p.risks[0].text}</span></li>}
            </ul>}
          </div>
          <div className="meeting-list-next-action">
            <button className="btn primary lg" onClick={() => go('/meetings/' + next.id)}>Open brief<Icon name="right" /></button>
            <Recorder state={recorderOf(next, u)} />
            {u.brief[next.id] && <span className="meeting-rec"><Icon name="mail" />Brief by email at 8:00</span>}
          </div>
        </section>}
        {(approvals > 0 || drafts > 0) && <section className="meeting-list-wait" aria-label="Waiting on you">
          <span className="meeting-list-icon go"><Icon name="checkCircle" /></span>
          <span className="grow"><b>Waiting on you from {calls} {calls === 1 ? 'call' : 'calls'}:</b> {[approvals && `${approvals} ${approvals === 1 ? 'change' : 'changes'} to approve`, drafts && `${drafts} follow-up ${drafts === 1 ? 'draft' : 'drafts'}`].filter(Boolean).join(' and ')}.</span>
          <button className="btn sm" onClick={() => go('/for-review')}>Open approvals</button>
        </section>}
        {groups.map(([label, rows]) => (
          <section key={label} className="meeting-group" aria-labelledby={'meeting-g-' + label}>
            <SectionLabel id={'meeting-g-' + label} icon={label === 'Past' ? 'clock' : 'calendar'} title={label} count={rows.length} />
            <div className="crm-list meeting-list-card">{rows.map(m => (
              <button key={m.id} className="crm-row meeting-list-row" onClick={() => go('/meetings/' + m.id)}>
                <span className="meeting-list-time"><b>{isToday(m.at) ? fmtClock(m.at) : fmtShortDay(m.at)}</b>{!isToday(m.at) && <span>{fmtClock(m.at)}</span>}</span>
                <span className="meeting-list-what min-width-0"><span className="meeting-list-title-row"><b className="meeting-list-title truncate">{m.title}</b><Status m={m} state={state} u={u} /></span><span className="meeting-list-company">{m.company}{!m.external && m.company !== 'Internal' && ' · internal'}</span></span>
                <Faces people={m.attendees} />
                <span className="meeting-list-rec" title={RECORDER_LABEL[recorderOf(m, u)]}><Icon name={recorderOf(m, u) === 'will' || recorderOf(m, u) === 'recorded' ? 'record' : 'lock'} /><span>{RECORDER_LABEL[recorderOf(m, u)]}</span></span>
                <Icon name="right" className="meeting-list-go" />
              </button>
            ))}</div>
          </section>
        ))}
        <p className="meeting-list-foot"><Icon name="shield" />Raya records external meetings only, never internal calls unless you turn it on. <button className="link-button" onClick={() => go('/settings/capture')}>Change the default</button></p>
      </div>
    </>
  )
}


/* ---------- Header shared by both meeting views ---------- */
function Head({ m }) {
  const { go } = useStore()
  return (
    <>
      <div className="page-hero row gap8">
        <nav className="crm-breadcrumb" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/accounts')}>Companies</button><Icon name="chev" /><button className="link-button" onClick={() => go('/accounts?tab=meetings')}>Meetings</button><Icon name="chev" /><span aria-current="page">{m.title}</span></nav>
      </div>
      <div className="meeting-head">
        <h1 className="record-page-title">{m.title}</h1>
        <p className="record-page-subtitle"><Icon name="calendar" />{isToday(m.at) ? 'Today' : fmtShortDay(m.at)}, {fmtClock(m.at)} · {m.mins} min
          {m.accountId && <> · <button className="link-button" onClick={() => go(recordPath('company', m.accountId))}>{m.company}</button></>}</p>
        <p className="meeting-who">{m.attendees.map(a => <span key={a.name} className="meeting-att"><Avatar name={a.name} />{a.name}<span className="crm-meta">{a.role}</span></span>)}</p>
      </div>
    </>
  )
}

/* ---------- Before: prep brief (redesigned 22 Oct 2026, growth.design principles) ----------
   - Von Restorff: 1 highlighted card, "Before you join", holds what to answer and what to handle. Everything else is quieter.
   - Common region and proximity: asks and risks share 1 frame; each line's source sits right after the sentence and opens below it.
   - Hick's law: 1 primary action (Send agenda, a draft that waits in Approvals).
   - Progressive disclosure: set-once settings (record, email brief) move to the side; quotes open on demand.
   - Chunking: 2 columns. Left: what to do (prepare, agenda, deal). Right: who (attending, not invited) and how (settings, sources). */
function Source({ src }) {
  const { go } = useStore()
  const [open, setOpen] = useState(false)
  const label = `${src.kind === 'email' ? 'Email' : 'Meeting'} · ${dayMonth(src.at)}${src.t != null ? ' · ' + fmtT(src.t) : ''}`
  return (
    <>
      <button className="meeting-prep-src" aria-expanded={open} onClick={() => setOpen(!open)} title={src.title || label}><Icon name={src.kind === 'email' ? 'mail' : 'meet'} />{label}</button>
      {open && <span className="meeting-prep-quote">
        <span className="meeting-prep-question">“{src.quote}”</span>
        <span className="crm-meta">{src.from}{src.title ? ', ' + src.title : ''} · {rel(src.at)}</span>
        {src.meetingId && <button className="link-button" onClick={() => go('/meetings/' + src.meetingId)}>Open meeting</button>}
      </span>}
    </>
  )
}
const Line = ({ x }) => <li className="preview-line"><span className="pv-text">{x.text}</span> <Source src={x.src} /></li>
const untilLabel = at => { const m = Math.round((Date.parse(at) - Date.now()) / 60e3); return m <= 0 ? 'Now' : m < 60 ? `In ${m} min` : m < 24 * 60 ? `In ${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim() : null }
const emailOf = name => CONTACTS.find(c => c.Name === name)?.Email || ''

function Prep({ m }) {
  const { state, go, dispatch, notify } = useStore()
  const u = useMeetUi()
  const rec = recorderOf(m, u) === 'will'
  const brief = !!u.brief[m.id]
  const p = m.prep
  const deal = m.accountId ? recordsOf(state, 'deal').find(d => d.AccountId === m.accountId && !d.IsClosed) : null
  const attending = new Set(m.attendees.map(a => a.name))
  const people = p ? p.people : []
  const inRoom = people.filter(x => attending.has(x.name)), missing = people.filter(x => !attending.has(x.name))
  const ours = m.attendees.filter(a => a.us)
  const sources = p ? [...new Map([...p.people, ...p.deal, ...p.asks, ...p.risks].map(x => x.src).map(s => [s.kind + s.at + (s.t ?? ''), s])).values()] : []
  const emails = sources.filter(s => s.kind === 'email').length, meets = sources.length - emails
  const until = untilLabel(m.at)
  const sendAgenda = () => {
    const to = them(m).map(a => emailOf(a.name)).filter(Boolean).join(', ')
    dispatch({ type: 'draftCreate', draft: { id: 'd_agenda_' + m.id + '_' + Date.now().toString(36), status: 'pending', subject: `Agenda: ${m.title}`, toAddress: to,
      body: `Hi ${them(m).map(a => firstName(a.name)).join(' and ')},\n\nFor our ${m.mins} minutes today:\n${p.agenda.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n\n${firstName(ours[0]?.name || 'Ben')}`, source: { kind: 'meeting', title: m.title, at: m.at } } })
    notify('Agenda draft is waiting in Approvals.', { label: 'Open', onClick: () => go('/for-review') })
  }
  const noteTo = x => {
    dispatch({ type: 'draftCreate', draft: { id: 'd_note_' + m.id + '_' + Date.now().toString(36), status: 'pending', subject: `${m.company}: where the security review stands`, toAddress: emailOf(x.name),
      body: `Hi ${firstName(x.name)},\n\nWe meet your team today about the security review. A short update after, so you have what you need to sign off.\n\n${firstName(ours[0]?.name || 'Ben')}`, source: { kind: 'meeting', title: m.title, at: m.at } } })
    notify(`Note to ${firstName(x.name)} is waiting in Approvals.`, { label: 'Open', onClick: () => go('/for-review') })
  }
  return (
    <>
      <div className="page-hero row gap8">
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/accounts')}>Companies</button><Icon name="right" /><button className="link-button" onClick={() => go('/accounts?tab=meetings')}>Meetings</button><Icon name="right" /><span aria-current="page">{m.title}</span></nav>
      </div>
      <div className="meeting-prep">
        <header className="meeting-prep-head">
          <div className="min-width-0 grow">
            <h1 className="meeting-prep-title">{m.title}</h1>
            <p className="meeting-prep-meta">
              {until && <span className="meeting-prep-until">{until}</span>}
              <span><Icon name="calendar" />{isToday(m.at) ? 'Today' : fmtShortDay(m.at)}, {fmtClock(m.at)} · {m.mins} min</span>
              {m.accountId && <button className="link-button" onClick={() => go(recordPath('company', m.accountId))}>{m.company}</button>}
              {deal && <button className="link-button" onClick={() => go(recordPath('deal', deal.Id))}>{deal.Name}</button>}
            </p>
          </div>
          {p && <button className="btn primary" onClick={sendAgenda}><Icon name="send" />Send agenda</button>}
        </header>
        {!p ? <p className="crm-none">No brief for this meeting. Raya writes briefs for external meetings.</p> : (
          <div className="meeting-prep-cols">
            <div className="meeting-prep-main">
              <section className="meeting-prep-card meeting-prep-key" aria-labelledby="pv-prep">
                <h2 id="pv-prep" className="meeting-prep-heading">Before you join</h2>
                {p.asks.length > 0 && <div className="meeting-prep-group"><h3 className="meeting-prep-group-heading"><Icon name="reply" />To answer <span className="meeting-prep-count">{p.asks.length}</span></h3><ul className="meeting-prep-list">{p.asks.map((x, i) => <Line key={i} x={x} />)}</ul></div>}
                {p.risks.length > 0 && <div className="meeting-prep-group"><h3 className="meeting-prep-group-heading"><Icon name="warn" />To handle <span className="meeting-prep-count">{p.risks.length}</span></h3><ul className="meeting-prep-list">{p.risks.map((x, i) => <Line key={i} x={x} />)}</ul></div>}
              </section>
              <section className="meeting-prep-card" aria-labelledby="meeting-prep-agenda">
                <div className="meeting-prep-heading-row"><h2 id="meeting-prep-agenda" className="meeting-prep-heading">Agenda</h2><span className="crm-meta">{m.mins} min</span></div>
                <ol className="meeting-prep-agenda">{p.agenda.map((a, i) => { const [what, mins] = a.split(/, (?=\d+ minutes?$)/); return <li key={a}><span className="meeting-prep-step">{i + 1}</span><span className="grow">{what}</span>{mins && <span className="meeting-prep-minutes">{mins.replace(' minutes', ' min')}</span>}</li> })}</ol>
              </section>
              <section className="meeting-prep-card" aria-labelledby="pv-deal">
                <h2 id="pv-deal" className="meeting-prep-heading">Where the deal stands</h2>
                {deal && <dl className="meeting-prep-facts">
                  {['StageName', 'Amount', 'CloseDate'].map(k => { const f = fieldOf('deal', k); return <div key={k}><dt>{f.label}</dt><dd>{display(f, deal[k]) || 'Empty'}</dd></div> })}
                </dl>}
                <ul className="meeting-prep-list">{p.deal.map((x, i) => <Line key={i} x={x} />)}</ul>
              </section>
            </div>
            <aside className="meeting-prep-side" aria-label="People and settings">
              <section className="meeting-prep-card" aria-labelledby="meeting-prep-people">
                <h2 id="meeting-prep-people" className="meeting-prep-heading">People</h2>
                <h3 className="meeting-prep-group-heading">Attending <span className="meeting-prep-count">{inRoom.length + ours.length}</span></h3>
                <ul className="meeting-prep-people">
                  {inRoom.map(x => { const [stance, waits] = x.stance.split(', waiting for your approval'); return (
                    <li key={x.name}><Avatar name={x.name} /><div className="min-width-0 grow"><b>{x.name}</b><span className="crm-meta">{x.role}</span>
                      <span className="meeting-prep-tags"><span className="crm-field-pill">{stance}</span>{waits !== undefined && <button className="link-button meeting-prep-wait" onClick={() => go('/for-review')}>Change waiting for approval</button>}</span>
                      <span className="meeting-prep-last">Last: {x.last} <Source src={x.src} /></span></div></li>) })}
                  {ours.map(a => <li key={a.name} className="pv-us"><Avatar name={a.name} /><div className="min-width-0 grow"><b>{a.name}</b><span className="crm-meta">{a.role}, your team</span></div></li>)}
                </ul>
                {missing.length > 0 && <>
                  <h3 className="meeting-prep-group-heading meeting-prep-warn"><Icon name="warn" />Not invited <span className="meeting-prep-count">{missing.length}</span></h3>
                  <ul className="meeting-prep-people">{missing.map(x => (
                    <li key={x.name}><Avatar name={x.name} /><div className="min-width-0 grow"><b>{x.name}</b><span className="crm-meta">{x.role.replace(', not invited', '')}</span>
                      <span className="meeting-prep-tags"><span className="crm-field-pill">{x.stance}</span></span><span className="meeting-prep-last">Last: {x.last} <Source src={x.src} /></span>
                      <button className="btn sm meeting-prep-action" onClick={() => noteTo(x)}><Icon name="mail" />Draft a note</button></div></li>))}</ul>
                </>}
              </section>
              <section className="meeting-prep-card" aria-labelledby="pv-set">
                <h2 id="pv-set" className="meeting-prep-heading">This meeting</h2>
                <label className="meeting-prep-toggle"><Toggle on={rec} label="Record this meeting" onChange={() => { setMeetUi(x => ({ ...x, record: { ...x.record, [m.id]: !rec } })); notify(rec ? 'Raya will not record this meeting.' : 'Raya will record this meeting.') }} /><span><b>Record</b><span className="crm-meta">Raya joins as a notetaker and says so.</span></span></label>
                <label className="meeting-prep-toggle"><Toggle on={brief} label="Send brief by email at 8:00" onChange={() => { setMeetUi(x => ({ ...x, brief: { ...x.brief, [m.id]: !brief } })); notify(brief ? 'Brief email off.' : 'Brief goes to your inbox at 8:00.') }} /><span><b>Email this brief</b><span className="crm-meta">At 8:00 on the day.</span></span></label>
              </section>
              <p className="meeting-prep-read"><Icon name="spark" />Written from {emails} {emails === 1 ? 'email' : 'emails'} and {meets} earlier {meets === 1 ? 'meeting' : 'meetings'} with {m.company}. Every line links to its source.</p>
            </aside>
          </div>
        )}
      </div>
    </>
  )
}

/* ---------- After: summary, transcript, action items, suggestions, follow-up ---------- */
function Stamp({ t, onJump }) {
  return <button className="meeting-stamp" onClick={() => onJump(t)} aria-label={`Open transcript at ${fmtT(t)}`}><Icon name="clock" />{fmtT(t)}</button>
}

function Transcript({ m, hi }) {
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const rows = t ? m.transcript.filter(x => (x.text + ' ' + x.who).toLowerCase().includes(t)) : m.transcript
  useEffect(() => { if (hi != null) document.getElementById(`turn-${m.id}-${hi}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [hi, m.id])
  return (
    <div>
      <div className="row gap8 meeting-toolbar">
        <label className="crm-search"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search transcript" aria-label="Search transcript" /></label>
        {t && <span className="crm-count">{rows.length} {rows.length === 1 ? 'turn' : 'turns'}</span>}
      </div>
      <ol className="meeting-turns">{rows.map(x => (
        <li key={x.t} id={`turn-${m.id}-${x.t}`} className={'meeting-turn' + (hi === x.t ? ' hi' : '')}>
          <span className="meeting-timestamp">{fmtT(x.t)}</span>
          <div><b>{x.who}</b><p>{x.text}</p></div>
        </li>
      ))}</ol>
      {!rows.length && <p className="crm-none">No turn matches “{q}”.</p>}
    </div>
  )
}

function Actions({ m }) {
  const { notify } = useStore()
  const u = useMeetUi()
  const created = id => !!u.tasks[id]
  const left = m.actions.filter(a => !created(a.id))
  const create = list => { setMeetUi(x => ({ ...x, tasks: { ...x.tasks, ...Object.fromEntries(list.map(a => [a.id, true])) } })); notify(list.length === 1 ? 'Task created.' : `${list.length} tasks created.`) }
  return (
    <div>
      <div className="row gap8 meeting-toolbar"><span className="crm-count grow">{m.actions.length} action items</span>{left.length > 0 && <button className="btn sm" onClick={() => create(left)}>Create all</button>}</div>
      <ul className="meeting-actions">{m.actions.map(a => (
        <li key={a.id}>
          <Icon name="task" />
          <div className="grow"><span>{a.text}</span><span className="crm-meta">{a.owner} · Due {fmtDate(a.due)} · said at {fmtT(a.t)}</span></div>
          {created(a.id) ? <span className="meeting-done"><Icon name="check" />Task created</span> : <button className="btn sm" onClick={() => create([a])}>Create task</button>}
        </li>
      ))}</ul>
    </div>
  )
}

// A change Raya heard that has no seeded suggestion: same card shape as SuggestionCard, decided in local state.
function LocalCard({ s, m, onJump }) {
  const { notify } = useStore()
  const u = useMeetUi()
  const d = u.local[s.id]
  const decide = v => { setMeetUi(x => ({ ...x, local: { ...x.local, [s.id]: v } })); notify(v === 'applied' ? `${s.field} updated.` : 'Skipped. The record is unchanged.') }
  return (
    <article className={'suggestion' + (d ? ' done' : '')} aria-label={`${s.field}: ${s.value}`}>
      <div className="suggestion-head"><span className="suggestion-icon" aria-hidden="true"><Icon name="spark" /></span><span className="suggestion-rec">{s.record}</span><span className="suggestion-field">{s.field}</span>
        {d && <span className={'suggestion-state ' + d}>{d === 'applied' ? 'Approved' : 'Skipped'}</span>}</div>
      <div className="suggestion-change"><span className="suggestion-from">{s.current}</span><Icon name="arrowR" className="suggestion-arrow" /><span className="suggestion-to">{s.value}</span></div>
      <blockquote className="suggestion-quote">“{s.quote}”</blockquote>
      <div className="suggestion-foot">
        <span className="suggestion-src">{s.who}, {m.title} · {rel(m.at)} · <span className="suggestion-why">{s.why}</span></span>
        <Stamp t={s.t} onJump={onJump} />
        {!d && <><button className="btn ghost sm" onClick={() => decide('skipped')}>Skip</button><button className="btn sm" onClick={() => decide('applied')}>Approve</button></>}
        {d === 'skipped' && <button className="btn ghost sm" onClick={() => setMeetUi(x => { const local = { ...x.local }; delete local[s.id]; return { ...x, local } })}>Restore</button>}
      </div>
    </article>
  )
}

function Followup({ m }) {
  const { notify, go, dispatch } = useStore()
  const u = useMeetUi()
  const d = u.drafts[m.id] || { body: m.followup.body, queued: false }
  const [edit, setEdit] = useState(false)
  const [text, setText] = useState(d.body)
  const save = patch => setMeetUi(x => ({ ...x, drafts: { ...x.drafts, [m.id]: { ...d, ...patch } } }))
  // The draft goes to the contact's email address, so Send in Approvals passes the send check (a name alone is held as unverified).
  const to = CONTACTS.find(c => c.Name === m.followup.to)
  return (
    <section className="record-page-sec" aria-labelledby="mt-fu">
      <h2 id="mt-fu" className="record-page-heading"><Icon name="mail" />Follow-up email</h2>
      <div className="meeting-mail">
        <p className="crm-meta">To {m.followup.to} · {m.followup.subject}</p>
        {edit ? <textarea className="meeting-textarea" value={text} onChange={e => setText(e.target.value)} aria-label="Follow-up email" rows={12} />
          : <pre className="meeting-body-text">{d.body}</pre>}
        <div className="row gap8 meeting-mail-foot">
          {d.queued ? <><span className="meeting-done"><Icon name="check" />Waiting in Approvals</span><span className="grow" /><button className="btn ghost sm" onClick={() => go('/for-review')}>Open approvals</button></>
            : edit ? <><span className="grow" /><button className="btn ghost sm" onClick={() => { setText(d.body); setEdit(false) }}>Cancel</button><button className="btn sm" onClick={() => { save({ body: text }); setEdit(false) }}>Save</button></>
            : <><span className="crm-meta grow">Nothing sends until you approve it in Approvals.</span><button className="btn sm" onClick={() => setEdit(true)}>Edit</button>
              {/* A real draft in state.drafts (store.jsx draftCreate), so it shows in Approvals with Send and Skip. */}
              <button className="btn primary sm" onClick={() => { dispatch({ type: 'draftCreate', draft: { id: 'd_meet_' + m.id + '_' + Date.now().toString(36), status: 'pending', subject: m.followup.subject, toAddress: to?.Email || m.followup.to, ...(to ? { whoId: to.Id } : {}), body: d.body, source: { kind: 'meeting', title: m.title, at: m.at } } }); save({ queued: true }); notify('Waiting in Approvals') }}>Send to Approvals</button></>}
        </div>
      </div>
    </section>
  )
}

function Recap({ m }) {
  const { state } = useStore()
  const [tab, setTab] = useState('summary')
  const [hi, setHi] = useState(null)
  const jump = t => { setTab('transcript'); setHi(t) }
  const seeded = useMemo(() => [...updatesOf(state, { status: 'pending' }), ...updatesOf(state, { status: 'done' })], [state])
  const TABS = [['summary', 'Summary'], ['transcript', 'Transcript'], ['actions', 'Action items']]
  return (
    <div className="meeting-main">
      <div className="tabs tabs-line" role="tablist" aria-label="Meeting">
        {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={'tab' + (tab === id ? ' on' : '')} onClick={() => setTab(id)}>{label}{id === 'actions' && <span className="tab-number">{m.actions.length}</span>}</button>)}
      </div>
      <div className="meeting-pane" role="tabpanel">
        {tab === 'summary' && <ul className="meeting-summary">{m.summary.map(s => <li key={s.t}><span>{s.text}</span><Stamp t={s.t} onJump={jump} /></li>)}</ul>}
        {tab === 'transcript' && <Transcript m={m} hi={hi} />}
        {tab === 'actions' && <Actions m={m} />}
      </div>
      {!!m.suggestions?.length && <section className="record-page-sec" aria-labelledby="mt-sg">
        <h2 id="mt-sg" className="record-page-heading"><Icon name="spark" />What Raya suggests</h2>
        <p className="crm-meta meeting-suggestion-note">Changes I heard in this meeting. Nothing is written until you approve.</p>
        <div className="suggestion-list">{m.suggestions.map(s => {
          const x = (s.seed || s.map) && storeSugOf(state, s), card = x && seeded.find(c => c.key === x.id)
          if (card) return <div key={s.id || s.seed} className="meeting-suggestion-wrap"><SuggestionCard u={card} showRecord /><Stamp t={s.t} onJump={jump} /></div>
          return s.seed ? null : <LocalCard key={s.id} s={s} m={m} onJump={jump} />
        })}</div>
      </section>}
      {m.followup && <Followup m={m} />}
    </div>
  )
}

function Unrecorded({ m }) {
  return <div className="meeting-main"><p className="crm-none">{m.external ? 'This meeting was not recorded.' : 'Internal meeting. Raya does not record or summarise internal meetings unless you turn it on.'}</p></div>
}

export function Meetings({ id, inHub }) {
  const { go } = useStore()
  useQueueSuggestions()
  const m = id ? meetingOf(id) : null
  if (!id) return <MeetingList inHub={inHub} />
  if (!m) return <div className="crm-body meeting-body"><h1 className="record-page-title">Meeting not found</h1><p className="crm-none">This meeting is not here anymore. <button className="link-button" onClick={() => go('/accounts?tab=meetings')}>Back to Meetings</button></p></div>
  return (
    <div className="meeting-page">
      {!isPast(m) ? <Prep m={m} /> : <><Head m={m} />{m.transcript ? <Recap m={m} /> : <Unrecorded m={m} />}</>}
    </div>
  )
}
