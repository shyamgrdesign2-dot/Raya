import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Face from '../components/Face'
import { TEAMMATE } from '../teammates'
import Icon from '../icons'
import { NAV, OUTBOUND_RUN } from '../data'
import { useStore } from '../store'
import { DEMO_BEATS as B, DEMO_STATE, LOOP_MS, chapterAt, demoRun, n } from '../outbound'
import { calendarEvents } from '../calendar'
import { fmtRange, now, workdays, ymd } from '../time'
import { ChapterChips, OutboundRun, approveNote } from '../components/OutboundRun'
import WeekCalendar from '../components/WeekCalendar'
import { Composer, useMedia, cssVars } from '../components/ui'

/* #/demo (Proposed), after the outbound SDR demo teardown: a silent 25s loop of the run a repeat user gets in chat.
   Every number, name, reply time and calendar event comes from outbound.js demoRun, the same seed and functions as the product,
   so the demo's names, numbers and reply times agree with a repeat user's run on the same day. The demo calendar has no agents,
   so it leaves out the seeded NY AI Startup CTOs bookings and shows Helix Data's Discovery as plain busy time.
   Watching dispatches nothing but 2 events: demo_viewed and demo_completed.
   1 clock: t in ms from 0 to LOOP_MS, moved by requestAnimationFrame while playing. Each step is capped at 100ms, so a tab that
   was hidden for 30s resumes where it was and never fakes a full play. Everything on the stage is a function of t, so Pause,
   a chapter seek and a still frame are only a different t. */

const LAND = { w: 1280, h: 720 }, PORT = { w: 340, h: 640 }
// The landscape stage plays only at this scale or more (12px text stays 9px or larger). Below it, portrait when that is larger.
const MIN_LAND = 0.75
// Reduced motion: no autoplay, 5 still frames. Chapter 1, chapter 2, the approval, the calendar, the outcome.
const STILLS = [8900, 11900, 13900, 19500, 23000]
// A chip seeks to the start of its chapter.
const SEEK = [0, B.ch2, B.ch3]
const SIDE = NAV.filter(x => x !== '-').slice(0, 5)
const GLIDE_MS = 370, MOVE_MS = 400, PRESS_MS = 150, BACK_MS = 800

const clamp01 = x => Math.min(1, Math.max(0, x))
const ramp = (t, a, b) => clamp01((t - a) / (b - a))
const easeOut = p => 1 - Math.pow(1 - p, 3)
const easeInOut = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
const lerp = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k })

// The prompt types at an even pace from B.type[0] and is whole 200ms before the click, so the cursor sends the full sentence.
const TYPE_END = B.type[1] - 200
const typedAt = t => t < B.type[0] || t >= B.send ? '' : OUTBOUND_RUN.prompt.slice(0, Math.ceil(OUTBOUND_RUN.prompt.length * ramp(t, B.type[0], TYPE_END)))
// Cross-fades: the empty state out at send (0.33s) and back over the reset (0.8s); the calendar in (0.6s) and out (1.4s).
const emptyAlpha = t => t < B.emptyOut[0] ? 1 : t < B.reset[0] ? 1 - ramp(t, ...B.emptyOut) : ramp(t, ...B.reset)
const threadAlpha = t => t < B.reset[0] ? 1 : 1 - ramp(t, ...B.reset)
const calAlpha = t => t < B.calOut[0] ? ramp(t, ...B.calIn) : 1 - ramp(t, ...B.calOut)

/* The cursor moves twice (teardown): to Send and click, then to Approve and click. It is parked right the rest of the time.
   Each click: MOVE in, a 0.15s press, BACK to the park. find(selector) reads the target's centre on the stage, live. */
const CLICKS = [{ sel: '.composer .send', at: [B.send - MOVE_MS, B.send] }, { sel: '.outbound-approval-go', at: B.cursorToApprove }]
function cursorPose(t, park, find) {
  for (const { sel, at: [a, b] } of CLICKS) {
    if (t < a || t >= b + PRESS_MS + BACK_MS) continue
    const to = find(sel) || park
    if (t < b) return { ...lerp(park, to, easeInOut(ramp(t, a, b))), s: 1 }
    if (t < b + PRESS_MS) return { ...to, s: 0.85 }
    return { ...lerp(to, park, easeInOut(ramp(t, b + PRESS_MS, b + PRESS_MS + BACK_MS))), s: 1 }
  }
  return { ...park, s: 1 }
}

// The stage's static sidebar (landscape): Raya, the first 5 nav rows, and the agent this demo shows, highlighted.
function StageSide() {
  return (
    <div className="demo-side">
      <div className="demo-org"><span className="logo-box"><Icon name="spark" /></span><b>Raya</b></div>
      {SIDE.map(x => <span key={x.id} className="nav-row"><Icon name={x.icon} />{x.label}</span>)}
      <small className="demo-sec">Team</small>
      <span className="nav-row on"><Face teammate={TEAMMATE.sachin} size={24} dot={false} />{OUTBOUND_RUN.agent}</span>
    </div>
  )
}

/* The player. canBack: this page load came here from another route, so Close goes back; else it opens Agents > Outbound.
   The stage is a picture: its window is inert and the stage is aria-hidden. The chips stay clickable (mouse seek, out of the tab order),
   so Tab goes from the control bar straight past the stage. A screen reader gets 1 sentence built from the same numbers. */
export function OutboundDemo({ canBack = false }) {
  const { route, go, runJob, track } = useStore()
  const from = useRef(route.query.from).current
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  // Fit (measured below): the space under the control bar. The stage is picked from it, not from a width query:
  // 1280x720 while it fits at MIN_LAND or more, else the 340x640 portrait stage when that is larger. So text never shrinks to 6px.
  const fitRef = useRef()
  const [avail, setAvail] = useState(null)
  const scale = st => avail && avail.w > 0 && avail.h > 0 ? Math.min(1, avail.w / st.w, avail.h / st.h) : 1
  const portrait = !!avail && scale(LAND) < MIN_LAND && scale(PORT) > scale(LAND)
  const S = portrait ? PORT : LAND

  // The run, decided once on open: the seed a repeat user's run reads, with the same functions, anchored now.
  // Its drafts and booked Events stay objects in the demo (nothing is stored); the run carries their ids, like a stored run.
  const [anchor] = useState(now)
  const demo = useMemo(() => demoRun(anchor), [anchor])
  const { plan, nums } = demo
  const run = useMemo(() => ({ id: demo.id, ...plan, status: 'demo', draftIds: demo.drafts.map(d => d.id), eventIds: demo.bookings.map(b => b.Id), replies: demo.replies, via: demo.via, from: demo.from, cal: demo.cal, dest: demo.dest }), [demo])
  // The calendar: 5 work days from today, or in portrait only the days that hold the bookings. Events from calendar.js, the bookings among them.
  const week = useMemo(() => {
    const all = workdays(anchor), held = new Set(demo.bookings.map(b => ymd(b.StartDateTime)))
    const days = portrait ? all.filter(d => held.has(ymd(d))) : all
    return { days, events: calendarEvents({ ...DEMO_STATE, bookings: demo.bookings }, days), account: DEMO_STATE.conn?.[demo.cal]?.accountEmail || DEMO_STATE.user.Email }
  }, [demo, anchor, portrait])
  // Bookings drop 0.5s apart from B.events, in reply order, like the thread's calendar card.
  const drops = useMemo(() => Object.fromEntries(demo.bookings.map((b, i) => [b.Id, B.events[i] ?? B.events.at(-1) + (i - B.events.length + 1) * 500])), [demo])
  // The approval note under the card, as in chat. Portrait leaves it out so the card fits the 340px stage.
  const ctx = useMemo(() => ({
    crm: plan.crm, sample: plan.sample, expired: false, via: demo.via, from: demo.from, cal: demo.cal, needs: [],
    note: portrait ? undefined : approveNote(DEMO_STATE, demo.drafts.length), week,
  }), [demo, plan, portrait, week])
  const sr = `${OUTBOUND_RUN.agent} finds ${nums.found} companies, leaves out ${nums.skipped} with open deals, qualifies ${nums.qualified} of ${nums.fresh} new leads, sends ${nums.emailed} emails after 1 approval and books ${nums.booked} meetings.`

  // The clock. tRef is what the frame loop reads; t is what renders.
  const [t, setT] = useState(() => reduced ? STILLS[0] : 0)
  const tRef = useRef(t)
  const [playing, setPlaying] = useState(!reduced)
  // OutboundRun shows a block still when its beat is more than 1s before mountT. A seek sets it past the target, so the frame
  // it lands on is whole at once (a paused page would hold a fade at its first frame); the loop's wrap clears it.
  const [mountT, setMountT] = useState(-Infinity)
  const jump = useRef(true)
  const setClock = (to, seek) => { tRef.current = to; setT(to); if (seek) { jump.current = true; setMountT(to + 1001) } }

  // 1 view per open, behind a ref: StrictMode runs mount effects twice in dev.
  const viewed = useRef(false), completed = useRef(false)
  useEffect(() => { if (viewed.current) return; viewed.current = true; track('demo_viewed', { from }) }, [])

  // Reduced motion, live: no autoplay, snap to the nearest still. Turned off again, the loop plays on from there.
  useEffect(() => {
    if (!reduced) { setPlaying(true); return }
    setPlaying(false)
    setClock(STILLS.reduce((a, x) => Math.abs(x - tRef.current) < Math.abs(a - tRef.current) ? x : a), true)
  }, [reduced])

  // The frame loop, only while playing. dt is capped at 100ms. The first wrap is the first full play.
  useEffect(() => {
    if (!playing || reduced) return
    let raf = 0, last = null
    const step = ts => {
      const dt = last == null ? 0 : Math.min(100, Math.max(0, ts - last))
      last = ts
      let next = tRef.current + dt
      if (next >= LOOP_MS) {
        next %= LOOP_MS
        setMountT(-Infinity)
        if (!completed.current) { completed.current = true; track('demo_completed', { from }) }
      }
      tRef.current = next
      setT(next)
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, reduced])

  // Fit: k = the largest scale up to 1 that fits the picked stage in the space under the control bar.
  useLayoutEffect(() => {
    const el = fitRef.current
    if (!el) return
    const read = () => {
      const cs = getComputedStyle(el), px = k => parseFloat(cs[k]) || 0
      const w = el.clientWidth - px('paddingLeft') - px('paddingRight'), h = el.clientHeight - px('paddingTop') - px('paddingBottom')
      setAvail(a => a && a.w === w && a.h === h ? a : { w, h })
    }
    read()
    if (typeof ResizeObserver !== 'function') { window.addEventListener('resize', read); return () => window.removeEventListener('resize', read) }
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const k = scale(S)

  /* After every frame: the thread keeps its newest block bottom-aligned, gliding 370ms (ease-out) on the demo clock when content
     grows, so Pause holds the glide too. A seek, a wrap or reduced motion jumps. Then the cursor goes where t puts it. */
  const stageRef = useRef(), threadRef = useRef(), curRef = useRef(), glide = useRef({ t0: -Infinity, from: 0, to: 0 })
  useLayoutEffect(() => {
    const el = threadRef.current
    if (el) {
      const to = Math.max(0, el.scrollHeight - el.clientHeight), g = glide.current
      if (jump.current || reduced || t < g.t0) { glide.current = { t0: t, from: to, to }; jump.current = false }
      else if (Math.abs(to - g.to) > 0.5) glide.current = { t0: t, from: el.scrollTop, to }
      const G = glide.current
      el.scrollTop = G.from + (G.to - G.from) * easeOut(ramp(t, G.t0, G.t0 + GLIDE_MS))
    }
    const c = curRef.current, st = stageRef.current
    if (c && st) {
      const box = st.getBoundingClientRect()
      const find = sel => {
        const e = st.querySelector(sel)
        if (!e) return null
        const r = e.getBoundingClientRect()
        return { x: (r.left + r.width / 2 - box.left) / k, y: (r.top + r.height / 2 - box.top) / k }
      }
      const p = cursorPose(t, { x: S.w * 0.9, y: S.h * 0.66 }, find)
      // Per-frame geometry as variables; .demo-cursor turns them into its transform (styles.css).
      c.style.setProperty('--cursor-x', p.x - 2 + 'px'); c.style.setProperty('--cursor-y', p.y - 2 + 'px'); c.style.setProperty('--cursor-scale', p.s)
    }
  })

  const stillIdx = STILLS.indexOf(t)
  const showStill = i => setClock(STILLS[Math.max(0, Math.min(STILLS.length - 1, i))], true)
  const pick = ch => reduced ? showStill(STILLS.findIndex(x => chapterAt(B, x) === ch)) : setClock(SEEK[ch - 1], true)
  const active = t >= B.reset[0] ? 1 : chapterAt(B, t)
  const mt = reduced ? Infinity : mountT
  const ea = emptyAlpha(t), ca = calAlpha(t)
  const close = () => canBack ? window.history.back() : go('/agents/jobs?kind=outbound')
  const tryIt = () => { track('demo_try', { from }); runJob('outbound') }

  return (
    <div className={'demo-page' + (playing ? '' : ' paused')}>
      <header className="demo-bar">
        <button type="button" className="icon-button" aria-label="Close demo" onClick={close}><Icon name="x" /></button>
        <div className="demo-name">
          <h1>{OUTBOUND_RUN.agent} at work, in {LOOP_MS / 1000} seconds</h1>
        </div>
        <span className="grow" />
        {reduced ? (
          <div className="demo-steps" role="group" aria-label="Still frames">
            <button type="button" className="icon-button" aria-label="Previous frame" disabled={stillIdx <= 0} onClick={() => showStill(stillIdx - 1)}><Icon name="prev" /></button>
            <span className="muted">{stillIdx + 1} of {STILLS.length}</span>
            <button type="button" className="icon-button" aria-label="Next frame" disabled={stillIdx >= STILLS.length - 1} onClick={() => showStill(stillIdx + 1)}><Icon name="right" /></button>
          </div>
        ) : (
          <button type="button" className="icon-button" aria-label="Pause demo" aria-pressed={!playing} title={playing ? 'Pause' : 'Play'} onClick={() => setPlaying(p => !p)}>
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
        )}
        <button type="button" className="btn primary" onClick={tryIt}>Try it in chat</button>
      </header>
      <p className="sr-only">{sr}</p>
      <div className="demo-fit" ref={fitRef}>
        <div className="demo-box" ref={cssVars({ '--demo-stage-width': S.w + 'px', '--demo-stage-height': S.h + 'px', '--demo-scale': k })}>
          <div ref={stageRef} className={'demo-stage' + (portrait ? ' portrait' : '')} aria-hidden="true">
            <div className="demo-chips"><ChapterChips active={active} onPick={pick} keyboard={false} /></div>
            {/* inert as a string attribute: React 18.3 has no boolean inert. */}
            <div className="demo-screen" inert="">
              <div className="demo-win" ref={cssVars({ '--layer-opacity': 1 - ca })}>
                {!portrait && <StageSide />}
                <div className="demo-main">
                  <div className="demo-head">
                    <Face teammate={TEAMMATE.sachin} size={32} state="working" words="working now" />
                    <b>{OUTBOUND_RUN.agent}</b>
                    <span className="muted truncate">{OUTBOUND_RUN.desc}</span>
                  </div>
                  <div className="demo-body">
                    <div ref={cssVars({ '--layer-opacity': threadAlpha(t) }, threadRef)} className="demo-thread">
                      {t >= B.send && <div className="thread-col">
                        <div className={'bubble outbound-run-rise' + (mt - B.send > 1000 ? ' no-anim' : '')}>{OUTBOUND_RUN.prompt}</div>
                        <div className="answer run-answer">
                          <OutboundRun run={run} nums={nums} drafts={demo.drafts} bookings={demo.bookings} ctx={ctx} beats={B} t={t} mountT={mt}
                            interactive={false} head={false} chips={false} calCard={false} compact={portrait} />
                        </div>
                      </div>}
                    </div>
                    {ea > 0 && <div className="demo-empty" ref={cssVars({ '--layer-opacity': ea })}>
                      <Face teammate={TEAMMATE.sachin} size={48} dot={false} />
                      <h2>{OUTBOUND_RUN.agent}</h2>
                      <p className="muted">{OUTBOUND_RUN.desc}</p>
                      <p className="muted">{plan.crm ? `Knows your ICP and your ${plan.crm} pipeline.` : 'Knows your ICP and the sample deals.'}</p>
                    </div>}
                  </div>
                  <div className="demo-foot">
                    <Composer value={typedAt(t)} readOnly tabIndex={-1} placeholder={`Message ${OUTBOUND_RUN.agent}`} onSend={() => {}} />
                  </div>
                </div>
              </div>
              {ca > 0 && week.days.length > 0 && <div className="demo-calwin" ref={cssVars({ '--layer-opacity': ca })}>
                <WeekCalendar variant="gcal" compact={portrait} app={demo.cal} account={week.account} days={week.days} events={week.events} rangeLabel={fmtRange(week.days[0], week.days.at(-1))}
                  t={t} drops={drops} creditAt={B.credit} credit={`${OUTBOUND_RUN.agent} booked ${n(demo.bookings.length, 'meeting')}`} />
              </div>}
            </div>
            {!reduced && <svg ref={curRef} className="demo-cursor" width="20" height="24" viewBox="0 0 20 24" aria-hidden="true"><path d="M2 2v17.5l4.6-4.3 3 6.6 3-1.4-3-6.5 6.3-.3z" /></svg>}
          </div>
        </div>
      </div>
    </div>
  )
}
