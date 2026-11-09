import Icon from '../icons'
import { fmtClock, fmtWhen, ymd } from '../time'
import { Logo, cssVars } from './ui'
import Face from './Face'
import { TEAMMATE } from '../teammates'

/* Week view (Proposed), after the calendar scene of the outbound SDR demo teardown: the proof lands in the calendar the user already has.
   No timers: every animation state comes from props, so a chat run and #/demo can play, pause, seek or show a still.
   t: the caller's clock. drops: { eventId: ms } shows that event once t >= its time, with week-calendar-drop only during its first 300 ms.
   An event in drops is this run's booking: it keeps a ring (week-calendar-event new) after it lands, so the credit points at 3 events you can
   tell apart from other agents' green bookings, and the legend names it.
   creditAt: the credit chip shows once t >= creditAt. Without t nothing waits: every event and the credit show still.
   variant 'raya' (default): [Today] [prev] [next] range, app logo + account on the right. 'gcal': the calendar app's logo + 'Calendar' first.
   events: calendar.js calendarEvents ({ id, title, at, min, kind: 'busy' | 'booked', to }). onEvent makes events with a page buttons.
   A booked event reads time first ('14:00 Fernhill Software intro'), so a narrow column clips the name, never the time.
   compact (portrait demo, the chat card at 640px and below): a 40px gutter and no minimum grid width. */

// 1 hour is 48px tall: --hour-height in styles.css .week-calendar-col.
const H0 = 9, H1 = 17, DROP_MS = 300
const minuteOf = iso => { const d = new Date(iso); return d.getHours() * 60 + d.getMinutes() }
const WEEKDAY = { weekday: 'short' }

// Events of 1 day side by side where they overlap: each gets a lane and the lane count of its overlap group.
function lanes(list) {
  const out = []
  let group = [], ends = [], end = -Infinity
  const close = () => { group.forEach(x => { x.of = ends.length }); out.push(...group); group = []; ends = [] }
  for (const e of [...list].sort((x, y) => x.start - y.start || y.end - x.end)) {
    if (e.start >= end) { close(); end = -Infinity }
    let lane = ends.findIndex(x => x <= e.start)
    if (lane < 0) { lane = ends.length; ends.push(e.end) } else ends[lane] = e.end
    group.push({ ...e, lane }); end = Math.max(end, e.end)
  }
  close()
  return out
}

export default function WeekCalendar({ days = [], events = [], t = Infinity, drops = {}, creditAt = Infinity, credit, app, account, rangeLabel, onPrev, onNext, onToday, atToday, onEvent, variant = 'raya', compact }) {
  const today = ymd(new Date().toISOString()), nowMin = minuteOf(new Date().toISOString())
  const shown = e => drops[e.id] == null || t >= drops[e.id]
  const dropping = e => drops[e.id] != null && t - drops[e.id] < DROP_MS
  const hours = Array.from({ length: H1 - H0 + 1 }, (_, i) => H0 + i)
  const cols = { '--week-day-count': days.length || 5 }
  const ev = e => {
    const from = Math.max(minuteOf(e.at), H0 * 60), to = Math.min(minuteOf(e.at) + e.min, H1 * 60)
    // Data only, as variables; styles.css .week-calendar-event turns minutes and lanes into place and size.
    const style = { '--event-start-minute': from - H0 * 60, '--event-length-minute': to - from, '--event-lane': e.lane, '--event-lane-count': e.of }
    const cls = 'week-calendar-event ' + e.kind + (drops[e.id] != null ? ' new' : '') + (dropping(e) ? ' week-calendar-drop' : '')
    const text = e.kind !== 'booked' ? e.title : `${fmtClock(e.at)} ${e.title}`
    return onEvent && e.to
      ? <button key={e.id} type="button" className={cls} ref={cssVars(style)} aria-label={`${e.title}, ${fmtWhen(e.at)}`} onClick={() => onEvent(e)}>{text}</button>
      : <span key={e.id} className={cls} ref={cssVars(style)} title={`${e.title}, ${fmtWhen(e.at)}`}>{text}</span>
  }
  return (
    <div className={'week-calendar ' + variant + (compact ? ' compact' : '')}>
      <div className="week-calendar-head">
        {variant === 'gcal' && <span className="week-calendar-app"><Logo name={app} size={24} /><b>Calendar</b></span>}
        {/* atToday: the current week is on screen (a weekend shows next week), so there is nowhere to go. */}
        {onToday && <button type="button" className="btn" disabled={atToday} title={atToday ? 'This week is in view' : undefined} onClick={onToday}>Today</button>}
        {onPrev && <button type="button" className="icon-button" aria-label="Previous week" onClick={onPrev}><Icon name="prev" /></button>}
        {onNext && <button type="button" className="icon-button" aria-label="Next week" onClick={onNext}><Icon name="right" /></button>}
        <h3 className="week-calendar-range">{rangeLabel}</h3>
        <span className="grow" />
        <span className="chip" title={`${days.length} work days`}>{days.length}d</span>
        <span className="week-calendar-account">{variant !== 'gcal' && <Logo name={app} size={20} />}<span className="muted truncate">{account}</span></span>
      </div>
      <div className="week-calendar-legend"><span><i className="busy" />Your calendar</span><span><i className="booked" />Booked by Raya</span>{Object.keys(drops).length > 0 && <span><i className="booked new" />Booked by this run</span>}</div>
      <div className="week-calendar-scroll">
        <div className="week-calendar-grid">
          <div className="week-calendar-row wk-heads" ref={cssVars(cols)}>
            <span />
            {days.map(d => {
              const on = ymd(d) === today, x = new Date(d)
              return <div key={d} className="week-calendar-day-heading"><small>{x.toLocaleDateString('en-GB', WEEKDAY)}</small><b className={on ? 'today' : ''} aria-current={on ? 'date' : undefined}>{x.getDate()}</b></div>
            })}
          </div>
          <div className="week-calendar-row week-calendar-body" ref={cssVars(cols)}>
            <div className="week-calendar-gutter" aria-hidden="true">{hours.map(h => <span key={h} ref={cssVars({ '--hour-index': h - H0 })}>{h}:00</span>)}</div>
            {days.map(d => {
              const day = ymd(d)
              const list = lanes(events.filter(e => ymd(e.at) === day && shown(e)).map(e => ({ ...e, start: Date.parse(e.at), end: Date.parse(e.at) + e.min * 60e3 }))
                .filter(e => minuteOf(e.at) < H1 * 60 && minuteOf(e.at) + e.min > H0 * 60))
              return (
                <div key={d} className="week-calendar-col">
                  {list.map(ev)}
                  {day === today && nowMin >= H0 * 60 && nowMin <= H1 * 60 && <i className="week-calendar-now" ref={cssVars({ '--now-minute': nowMin - H0 * 60 })} aria-hidden="true" />}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {credit && t >= creditAt && <div className="week-calendar-foot"><span className={'week-calendar-credit' + (t - creditAt < DROP_MS ? ' week-calendar-drop' : '')} role="status">
        <Face teammate={TEAMMATE.sachin} size={24} dot={false} /><span className="min-width-0">{credit}</span><i className="week-calendar-ok" aria-hidden="true" />
      </span></div>}
    </div>
  )
}
