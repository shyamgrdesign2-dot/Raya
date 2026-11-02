import { useState } from 'react'
import { guideOf } from '../guide'
import { useStore } from '../store'
import Icon from '../icons'
import '../styles/guide.css'

/* Setup (#/get-started, redesigned 22 Oct 2026 after growth.design onboarding case studies).
   - Goal gradient: a progress bar and "N steps left" up top; the bar fills step by step.
   - Hick's law: 1 Up next card with 1 primary action; every other step has a quiet Start.
   - Chunking: 3 short groups on 1 page, every step visible (no tabs, nothing folded).
   - Zeigarnik: open steps stay listed with their reason until done; done steps keep a green check.
   - Peak-end: when the last step is done, a finish card says what Raya now does and where to go next. */

export function Guide() {
  const { state, go, openConnect } = useStore()
  const g = guideOf(state)
  const first = state.onboarding?.doneAt && !state.onboarding.skipped ? (state.user?.Name || '').split(' ')[0] : ''
  const [skipped, setSkipped] = useState([])
  const open = g.steps.filter(x => !x.done)
  const next = open.find(x => !skipped.includes(x.id)) || open[0] || null
  const act = x => x.need ? openConnect({ need: x.need }) : go(x.go)
  const label = x => x.need ? 'Connect' : 'Start'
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
            <span className="setup-guide-next-key">Today</span>
            <h2 id="gd-next-h">{next.title}</h2>
            <p>{next.why}</p>
            <div className="row gap8">
              <button className="btn primary lg" onClick={() => act(next)}>{label(next)}<Icon name="right" /></button>
              {open.length > 1 && <button className="btn ghost lg" onClick={() => setSkipped(s => [...s, next.id])}>Skip for now</button>}
            </div>
          </section>
        ) : (
          <section className="setup-guide-next gd-done" aria-labelledby="gd-done-h">
            <span className="setup-guide-next-key"><Icon name="checkCircle" />All set</span>
            <h2 id="gd-done-h">Raya is set up</h2>
            <p>Raya now reads your mail and meetings, keeps your records current, and asks before it changes anything.</p>
            <div className="row gap8"><button className="btn primary lg" onClick={() => go('/today')}>Go to Today<Icon name="right" /></button></div>
          </section>
        )}

        {g.sections.map(sec => (
          <section key={sec.id} className="gd-sec" aria-labelledby={'gd-' + sec.id}>
            <h2 id={'gd-' + sec.id} className="setup-guide-sec-heading">{sec.label}<span className="setup-guide-sec-count">{sec.done} of {sec.total}</span></h2>
            <ol className="setup-guide-list">
              {sec.steps.map(x => (
                <li key={x.id} className={'setup-guide-step' + (x.done ? ' done' : '') + (next && x.id === next.id ? ' now' : '')}>
                  <span className="setup-guide-check" aria-hidden="true">{x.done && <Icon name="check" />}</span>
                  <span className="grow min-width-0"><b>{x.title}</b><span className="setup-guide-why">{x.why}</span><span className="sr-only">{x.done ? ', done' : ', not done'}</span></span>
                  {x.done ? <span className="setup-guide-tag">Done</span> : next && x.id === next.id ? <span className="setup-guide-tag now">Next</span> : <button className="btn sm" onClick={() => act(x)}>{label(x)}</button>}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}
