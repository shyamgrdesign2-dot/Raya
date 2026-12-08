import { useEffect, useState } from 'react'
import { guideOf } from '../guide'
import { useStore } from '../store'
import Icon from '../icons'
import { SetupChecklist } from '../features/first-run-wave'

/* Setup (#/get-started, redesigned 22 Oct 2026 after growth.design onboarding case studies).
   - Goal gradient: a progress bar and "N steps left" up top; the bar fills step by step.
   - Hick's law: 1 Up next card with 1 primary action; every other step has a quiet Start.
   - Chunking: 3 short groups on 1 page, every step visible (no tabs, nothing folded).
   - Zeigarnik: open steps stay listed with their reason until done; done steps keep a green check.
   - Peak-end: when the last step is done, a finish card says what Raya now does and where to go next.
   10 Nov 2026 (docs/get-started-ux-2026-11-10.md): Skip for now lasts the browser session; Up next skips blocked steps; a blocked step
   says what unlocks it; steps done since the last visit are named once in the Up next card. */
const SKIP = 'raya_setup_skipped', SEEN = 'raya_setup_seen'
const read = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)) } catch {} }
const and = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]

export function Guide({ modern }) {
  return modern ? <SetupChecklist /> : <LegacyGuide />
}

function LegacyGuide() {
  const { state, go, openConnect } = useStore()
  const g = guideOf(state)
  const first = state.onboarding?.doneAt && !state.onboarding.skipped ? (state.user?.Name || '').split(' ')[0] : ''
  const [skipped, setSkipped] = useState(() => read(SKIP, []))
  const doneIds = g.steps.filter(x => x.done).map(x => x.id)
  // Seen: the done steps when this visit began. The first visit has nothing to celebrate yet.
  const [seen] = useState(() => read(SEEN, doneIds))
  useEffect(() => { write(SEEN, doneIds) }, [doneIds.join()])
  const just = g.steps.filter(x => x.done && !seen.includes(x.id))
  const open = g.steps.filter(x => !x.done)
  const ready = open.filter(x => !x.blocked)
  const next = ready.find(x => !skipped.includes(x.id)) || ready[0] || open[0] || null
  const canSkip = next && ready.some(x => x.id !== next.id && !skipped.includes(x.id))
  const skip = () => { const v = [...skipped.filter(id => id !== next.id), next.id]; setSkipped(v); write(SKIP, v) }
  const act = x => x.need ? openConnect({ need: x.need }) : go(x.go)
  const label = x => x.need === 'crm' ? 'Connect CRM' : x.need ? 'Connect' : 'Start'
  const can = x => !!(x.need || x.go)
  const left = g.total - g.done
  return (
    <div className="setup-guide">
      <div className="page-hero row gap8 setup-guide-hero">
        <div className="grow min-width-0">
          <h1>{first ? `Hi ${first}, let's get you set up` : 'Set up Raya'}</h1>
          <p className="setup-guide-left">{left ? `${left} ${left === 1 ? 'step' : 'steps'} left` : 'All set'} · {g.done} of {g.total} done</p>
        </div>
        <button className="btn ghost" onClick={() => go('/settings/support?here=' + encodeURIComponent('/get-started'))}><Icon name="help" />Get help</button>
      </div>
      <div className="setup-guide-body">
        <div className="setup-guide-bar" role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={g.total} aria-valuenow={g.done}>
          {g.steps.map((x, i) => <span key={x.id} className={i < g.done ? 'on' : ''} />)}
        </div>

        {next ? (
          <section className="setup-guide-next" aria-labelledby="gd-next-h">
            {just.length > 0 && <p className="setup-guide-just" role="status"><Icon name="checkCircle" />{and(just.map(x => x.title))} {just.length === 1 ? 'is' : 'are'} done.</p>}
            <span className="setup-guide-next-key">Up next</span>
            <h2 id="gd-next-h">{next.title}</h2>
            <p>{next.blocked || next.why}</p>
            <div className="row gap8">
              {can(next) && <button className="btn primary lg" onClick={() => act(next)}>{label(next)}<Icon name="right" /></button>}
              {canSkip && <button className="btn ghost lg" onClick={skip}>Skip for now</button>}
            </div>
          </section>
        ) : (
          <section className="setup-guide-next gd-done" aria-labelledby="gd-done-h">
            <span className="setup-guide-next-key"><Icon name="checkCircle" />All set</span>
            <h2 id="gd-done-h">Raya is set up</h2>
            <p>Raya now reads your mail and meetings, keeps your records current, and asks before it changes anything.</p>
            <div className="row gap8"><button className="btn primary lg" onClick={() => go('/home')}>Go to Home<Icon name="right" /></button></div>
          </section>
        )}

        {g.sections.map(sec => (
          <section key={sec.id} className="gd-sec" aria-labelledby={'gd-' + sec.id}>
            <h2 id={'gd-' + sec.id} className="setup-guide-sec-heading">{sec.label}<span className="setup-guide-sec-count">{sec.done} of {sec.total}</span></h2>
            <ol className="setup-guide-list">
              {sec.steps.map(x => (
                <li key={x.id} className={'setup-guide-step' + (x.done ? ' done' : '') + (next && x.id === next.id ? ' now' : '') + (x.blocked ? ' blocked' : '') + (just.includes(x) ? ' just' : '')}>
                  <span className="setup-guide-check" aria-hidden="true">{x.done && <Icon name="check" />}</span>
                  <span className="grow min-width-0"><b>{x.title}</b><span className="setup-guide-why">{x.blocked || x.why}</span><span className="sr-only">{x.done ? ', done' : x.blocked ? ', not ready yet' : skipped.includes(x.id) ? ', skipped' : ', not done'}</span></span>
                  {x.done ? <span className="setup-guide-tag">Done</span> : next && x.id === next.id ? <span className="setup-guide-tag now">Next</span>
                    : can(x) ? <button className="btn sm" onClick={() => act(x)}>{label(x)}</button> : <span className="setup-guide-tag">Waiting</span>}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}
