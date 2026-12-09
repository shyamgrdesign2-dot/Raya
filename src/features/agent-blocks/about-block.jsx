/* About you (seventh session, client: "are we following their existing flow?"). UAT asks role, company, size and industry in a
   form before setup (Welcome.jsx on main). In the chat Raya guesses them from the first look and asks one question: "Did I get this
   right?". Looks right saves in one click; Change opens the same choices inline. With nothing to guess from (no first look), the
   choices are open from the start.
   b: { type:'about', guess:{ role, company, size, industry }, ask?:boolean, action:{ name } } */
import { useState } from 'react'
import { ROLES } from '../../data'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'

export const SIZES = ['Just me', '2 to 10', '11 to 50', '51 to 200', '201 to 500', '500+']
export const INDUSTRIES = ['Software and SaaS', 'Payments and fintech', 'Ecommerce and D2C', 'Agencies and services', 'Manufacturing', 'Healthcare', 'Education', 'Other']
export const roleLabel = id => ROLES.find(r => r.id === id)?.label || ''

function Pick({ label, options, value, onPick }) {
  return <fieldset data-about-pick="">
    <legend>{label}</legend>
    <div role="radiogroup" aria-label={label}>{options.map(([id, text]) => <button key={id} type="button" role="radio" aria-checked={value === id}
      data-about-option="" data-on={value === id ? '' : undefined} onClick={() => onPick(id)}>
      {value === id && <Icon name="check" size="xs" />}{text}</button>)}</div>
  </fieldset>
}

export function AboutBlock({ b, send }) {
  const [a, setA] = useState(() => ({ role: '', company: '', size: '', industry: '', ...(b.guess || {}) }))
  const [editing, setEditing] = useState(Boolean(b.ask))
  const put = (k, v) => setA(x => ({ ...x, [k]: v }))
  const save = () => send({ ...b.action, context: { op: 'save', answers: a } })
  const ready = a.role && a.company.trim()
  const facts = <dl data-about-facts="">
      <div><dt>Role</dt><dd>{roleLabel(a.role) || 'Not set'}</dd></div>
      <div><dt>Company</dt><dd>{a.company || 'Not set'}</dd></div>
      <div><dt>Team size</dt><dd>{a.size ? `${a.size} people` : 'Not set'}</dd></div>
      <div><dt>Industry</dt><dd>{a.industry || 'Not set'}</dd></div>
    </dl>
  // Round 12 (client): once saved, the card keeps the details readable, so nobody scrolls back to see what was saved.
  if (b.readOnly) return <div data-block="about" data-saved="">{facts}</div>
  if (!editing) return <div data-block="about">
    {facts}
    <div data-about-actions=""><Button size="sm" variant="tonal" theme="neutral" onClick={() => setEditing(true)}>Change</Button>
      <Button size="sm" theme="primary" data-action-kind="primary" onClick={save} disabled={!ready}>Looks right</Button></div>
  </div>
  return <div data-block="about" data-editing="">
    <Pick label="Your role" options={ROLES.map(r => [r.id, r.label])} value={a.role} onPick={v => put('role', v)} />
    <label data-about-text=""><span>Company</span><input className="input" data-about-input="" value={a.company} placeholder="Your company" onChange={e => put('company', e.target.value)} /></label>
    <Pick label="Team size" options={SIZES.map(s => [s, s])} value={a.size} onPick={v => put('size', v)} />
    <Pick label="Industry" options={INDUSTRIES.map(s => [s, s])} value={a.industry} onPick={v => put('industry', v)} />
    <div data-about-actions="">{!b.ask && <Button size="sm" variant="ghost" theme="neutral" onClick={() => setEditing(false)}>Cancel</Button>}
      <Button size="sm" theme="primary" data-action-kind="primary" onClick={save} disabled={!ready}>Save</Button></div>
  </div>
}
