import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { groundingOf, markedSpans, signalsLabel, suggestionsFor } from '../signals'
import { voiceLabel } from '../voice'
import '../styles/grounding.css'

/* Signal-grounded drafts on the cards (Proposed, 18 Oct 2026, after Unify's drafting UI: personalised sentences marked apart
   from the template, "5 signals used" opening the list with source and date, "Written in your voice", "Personalizing email for
   each prospect" with 1 line of why, and Tab to accept a suggested next line. Reference capture from the build brief, no video id).
   Every part reads draft.grounding (signals.js). A draft written before this rule has none, and these parts render nothing.
   Colour: Raya blue (--run, --run-bg) marks what Raya personalised. Never orange. */

/* The body with personalised sentences marked. flat: whitespace collapsed (the approval card's 4-line preview). */
export function PersonalBody({ d, flat }) {
  const g = groundingOf(d), text = flat ? String(d?.body || '').replace(/\s*\n+\s*/g, ' ').trim() : String(d?.body || '')
  const spans = markedSpans(text, g)
  if (!spans.length) return text
  const out = []
  let at = 0
  spans.forEach((s, i) => {
    if (s.start > at) out.push(text.slice(at, s.start))
    out.push(<mark key={i} className="pause-zone" title="Personalised from a signal">{text.slice(s.start, s.end)}</mark>)
    at = s.end
  })
  if (at < text.length) out.push(text.slice(at))
  return out
}

/* 'N signals used', which opens the list (source and date per signal), and the voice line. */
export function GroundingBar({ d }) {
  const g = groundingOf(d), [open, setOpen] = useState(false), id = useId()
  if (!g) return null
  const used = g.signals.filter(s => s.use === 'line'), rest = g.signals.filter(s => s.use !== 'line')
  const row = s => (
    <li key={s.id} className="grounding-signal">
      <span className="grounding-signal-key">{s.label}</span>
      <span className="grounding-signal-text">{s.text}</span>
      <small className="muted">{s.source} · {s.when}</small>
    </li>
  )
  return (
    <div className="grounding">
      <div className="grounding-bar">
        {g.signals.length
          ? <button type="button" className="grounding-count" aria-expanded={open} aria-controls={id} onClick={() => setOpen(x => !x)}><Icon name="signal" />{signalsLabel(g)}<Icon name="chev" className={open ? 'flip' : ''} /></button>
          : <span className="grounding-count none"><Icon name="info" />No signals found. Plain template.</span>}
        {g.voice && <span className={'grounding-voice' + (g.voice.on ? ' on' : '')}><Icon name={g.voice.on ? 'spark' : 'edit'} />{voiceLabel(g.voice)}</span>}
      </div>
      {open && <div id={id} className="grounding-list">
        {used.length > 0 && <><p className="small muted">In the email, marked in blue</p><ul>{used.map(row)}</ul></>}
        {rest.length > 0 && <><p className="small muted">Also found, kept as context. Not written in.</p><ul>{rest.map(row)}</ul></>}
        <p className="small muted">Sample data. Each signal is a record Raya read, nothing guessed.</p>
      </div>}
    </div>
  )
}

/* 'Personalizing email for each prospect' while a batch is new (its newest draft is under 2.4s old), then 1 quiet line of what happened.
   Drafts with no grounding are not counted. Nothing shows when no draft in the batch has grounding. */
const STREAM_MS = 2400
export function PersonalizingLine({ drafts }) {
  const list = drafts.filter(x => groundingOf(x))
  const newest = Math.max(0, ...list.map(x => Date.parse(x.createdAt) || 0)), [, tick] = useState(0)
  const age = newest ? Date.now() - newest : Infinity, running = age < STREAM_MS
  useEffect(() => { if (!running) return; const t = setTimeout(() => tick(x => x + 1), STREAM_MS - age + 50); return () => clearTimeout(t) }, [running, age])
  if (!list.length) return null
  const k = list.length, withSig = list.filter(x => groundingOf(x).lines.length).length, plain = k - withSig
  const done = withSig === k ? `All ${k} open with their own signals.` : withSig ? `${withSig} of ${k} open with their own signals. ${plain} had none, so ${plain === 1 ? 'it uses' : 'they use'} the plain template.` : `No signals found for ${k === 1 ? 'this person' : 'these people'}, so the plain template is used.`
  return (
    <div className={'grounding-stream' + (running ? ' run' : '')} aria-live="polite">
      {running ? <i className="tool-call-dot" aria-hidden="true" /> : <Icon name="check" />}
      <span className="min-width-0"><b>{running ? 'Personalizing email for each prospect' : 'Personalized'}</b>
        <span className="muted"> · {running ? 'Raya reads each person’s signals and writes the first lines from the strongest ones.' : done}</span></span>
    </div>
  )
}

/* The body editor with Tab to accept (Proposed). After a sentence ends at the caret, Raya offers the next unused signal sentence
   in grey. Tab accepts it, Esc dismisses it, typing goes on as normal. Nothing is ever inserted without Tab. With no suggestion,
   Tab moves focus as usual. The grey text is drawn by a mirror behind a transparent-text textarea, and a live region reads it out. */
export function SuggestBody({ d, value, onChange, rows = 8, className = 'input draft-edit' }) {
  const g = groundingOf(d), ta = useRef(null), mirror = useRef(null), hintId = useId()
  const [caret, setCaret] = useState(null), [focus, setFocus] = useState(false), [gone, setGone] = useState([])
  const next = suggestionsFor(value, g).find(s => !gone.includes(s.id))
  const before = caret == null ? '' : value.slice(0, caret)
  const at = focus && next && caret != null && /[.?!,]\s?$|\n\s*$/.test(before) && before.trim().length > 0
  const ghost = at ? (/\s$/.test(before) ? '' : ' ') + next.line : ''
  const rest = caret == null ? '' : value.slice(caret), add = ghost + (rest && !/^\s/.test(rest) ? ' ' : '')
  const sync = () => { const t = ta.current; if (!t) return; setCaret(t.selectionStart === t.selectionEnd ? t.selectionStart : null); if (mirror.current) mirror.current.scrollTop = t.scrollTop }
  // The textarea grows with its text, so the mirror and the textarea always wrap the same way (no inner scrollbar).
  // The height is measured at auto, then shared by the textarea and its mirror as --grow-height on their parent (styles/grounding.css).
  useLayoutEffect(() => { const t = ta.current, box = t?.parentElement; if (!box) return; box.style.setProperty('--grow-height', 'auto')
    const h = Math.max(t.scrollHeight + 2, mirror.current ? mirror.current.scrollHeight + 2 : 0); box.style.setProperty('--grow-height', h + 'px') }, [value, ghost])
  const key = e => {
    if (!ghost) return
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault()
      const v = before + add + rest, pos = (before + add).length
      onChange(v)
      requestAnimationFrame(() => { const t = ta.current; if (t) { t.selectionStart = t.selectionEnd = pos; setCaret(pos) } })
    } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setGone(x => [...x, next.id]) }
  }
  return (
    <div className={'suggestion' + (ghost ? ' on' : '')}>
      {ghost && <div ref={mirror} className={className + ' grounded-mirror'} aria-hidden="true">{before}<span className="grounded-ghost-text">{add}</span>{rest}{'​'}</div>}
      <textarea ref={ta} className={className + ' grounded-textarea'} rows={rows} value={value} aria-describedby={hintId}
        onChange={e => { onChange(e.target.value); setCaret(e.target.selectionStart === e.target.selectionEnd ? e.target.selectionStart : null) }}
        onSelect={sync} onKeyUp={sync} onClick={sync} onScroll={sync} onKeyDown={key} onFocus={() => { setFocus(true); sync() }} onBlur={() => setFocus(false)} />
      <p id={hintId} className="small muted grounded-hint" aria-live="polite">
        {ghost ? <><kbd>Tab</kbd> adds the {next.label.toLowerCase()} line · <kbd>Esc</kbd> dismisses</> : g && suggestionsFor(value, g).length ? 'End a sentence and Raya suggests a line from an unused signal.' : ''}
      </p>
    </div>
  )
}
