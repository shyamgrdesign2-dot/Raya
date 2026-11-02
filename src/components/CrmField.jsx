import { useEffect, useRef, useState } from 'react'
import { display, optionsOf, parse } from '../crm'

/* 1 display and 1 input per field type (crm.js OBJECTS), reused by the table, the record page and suggestion cards (after Twenty's
   display/input pairs). The input commits on Enter or blur, and Escape cancels. A select commits as soon as it changes. */
export function FieldValue({ f, v, empty = 'Empty' }) {
  const t = display(f, v)
  if (!t) return <span className="crm-field-empty">{empty}</span>
  if (f.type === 'url') return <span className="crm-field-url">{t}</span>
  if (f.type === 'select') return <span className={'crm-field-pill ' + tone(t)}>{t}</span>
  if (f.type === 'owner') return <span className="crm-field-owner"><i className="crm-field-avatar" aria-hidden="true">{t[0]}</i>{t}</span>
  return <span className="cf-text">{t}</span>
}
const tone = t => /won|champion|tier 1/i.test(t) ? 'g' : /lost|blocker/i.test(t) ? 'r' : /proposal|negotiation|supporter|tier 2/i.test(t) ? 'b' : ''

const INPUT = { number: 'text', currency: 'text', date: 'date', email: 'email', url: 'text', text: 'text' }
export function FieldInput({ f, value, onCommit, onCancel, label }) {
  const ref = useRef(null), done = useRef(false)
  const [text, setText] = useState(value == null ? '' : String(value))
  const [bad, setBad] = useState(false)
  useEffect(() => { ref.current?.focus(); ref.current?.select?.() }, [])
  const commit = t => { if (done.current) return; const v = parse(f, t); if (v === undefined) { setBad(true); return } done.current = true; onCommit(v) }
  const cancel = () => { done.current = true; onCancel() }
  const keys = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); commit(text) } else if (e.key === 'Escape') { e.preventDefault(); cancel() } }
  if (f.type === 'select' || f.type === 'owner' || f.type === 'relation') return (
    <select ref={ref} className="crm-field-input" aria-label={label || f.label} value={value ?? ''} onKeyDown={keys}
      onChange={e => commit(e.target.value)} onBlur={() => !done.current && cancel()}>
      {value == null && <option value="">Choose…</option>}
      {optionsOf(f).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
  return <input ref={ref} className={'crm-field-input' + (bad ? ' bad' : '')} type={INPUT[f.type] || 'text'} aria-label={label || f.label} aria-invalid={bad || undefined}
    inputMode={f.type === 'number' || f.type === 'currency' ? 'decimal' : undefined} value={text}
    onChange={e => { setText(e.target.value); setBad(false) }} onKeyDown={keys} onBlur={() => commit(text)} />
}
