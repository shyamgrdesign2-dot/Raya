/* Welcome (#/welcome, 22 Oct 2026, after Pipedrive's sign-up, scanned in Mothi's own account the same day).
   Pipedrive: 3 steps (About you, Your company, Your goals) in a modal over the blurred app, "Create account" at the end, then a
   "Creating your account..." card, then a Setup guide page as home. Raya does the same, in its own words:
   - About you: your role, and where your customers live today (that also routes what happens after).
   - Your company: name, size, industry, how many people will use Raya ("just for info"), how you win customers.
   - Your goals: what Raya should help with first (pick any). The teammates that fit show as 1 line under it.
   Create workspace shows "Creating your workspace" for a moment, then: no CRM yet to #/setup, a spreadsheet to Import, a CRM to its
   connect sheet, just looking to the setup guide. Answers go to state.onboarding (role also to state.role, company to user.raya.org);
   the teammates start as jobs (startTemplate). The app behind is the real app (App.jsx renders Home under this), blurred. Skip is
   always there. Demo: nothing leaves this browser. */
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import Face from '../components/Face'
import { ROLES, TEMPLATES } from '../data'
import { TEAMMATE, teammateIdFor } from '../teammates'
import '../styles/welcome.css'

const SIZES = ['Just me', '2 to 10', '11 to 50', '51 to 200', '201 to 500', '500+']
const INDUSTRIES = ['Software and SaaS', 'Payments and fintech', 'Ecommerce and D2C', 'Agencies and services', 'Manufacturing', 'Healthcare', 'Education', 'Other']
const USERS = ['1', '2 to 5', '6 to 10', '11 to 50', '50+']
const WAYS = [
  { id: 'Event', label: 'Events', icon: 'calendar' }, { id: 'Outbound', label: 'Outbound', icon: 'send' }, { id: 'Web', label: 'Website and inbound', icon: 'globe' },
  { id: 'Referral', label: 'Referrals', icon: 'people' }, { id: 'Partner', label: 'Partners', icon: 'chain' },
]
const DATA = [
  { id: 's1', label: 'Nowhere yet', sub: 'Raya builds it from your inbox and calendar.' },
  { id: 'sheet', label: 'A spreadsheet', sub: 'Bring them in from a CSV.' },
  { id: 'crm', label: 'HubSpot or Salesforce', sub: 'Raya reads it first and changes nothing.' },
  { id: 'explore', label: 'Just looking', sub: 'Start with sample data.' },
]
const GOALS = [
  { id: 'records', label: 'Keep my CRM up to date without typing' },
  { id: 'followup', label: 'Never miss a follow-up' },
  { id: 'leads', label: 'Find more leads' },
  { id: 'cycle', label: 'Close deals faster' },
  { id: 'renewals', label: 'Keep and grow customers' },
  { id: 'team', label: 'Bring my team into Raya' },
]
const REACH = [{ id: 'app', label: 'Here in Raya' }, { id: 'slack', label: 'Slack', logo: 'Slack' }, { id: 'telegram', label: 'Telegram', logo: 'Telegram' }]

// Teammate jobs that fit the answers: goals first, then how you win customers, then the role. Up to 3, each once.
function recommend(a) {
  const byWay = { Event: 'event-prospector', Outbound: 'timing-scout', Web: 'demo-requests', Referral: 'warm-intros', Partner: 'warm-intros' }
  const byGoal = { followup: 'followup', cycle: 'cycle-coach', renewals: 'renewals', records: 'risk' }
  const goals = a.goals || []
  const ids = [...goals.filter(g => g !== 'leads').map(g => byGoal[g]), ...(goals.includes('leads') || !goals.length ? (a.ways || []).map(w => byWay[w]) : []),
    a.role === 'leader' || a.role === 'revops' ? 'cycle-coach' : 'followup']
  return [...new Set(ids.filter(Boolean))].map(id => TEMPLATES.find(t => t.id === id)).filter(Boolean).slice(0, 3)
}

const toggle = (list, id) => list.includes(id) ? list.filter(x => x !== id) : [...list, id]

/* The chat (25 Oct 2026, roadmap 27, after Clarify's onboarding; docs/clarify-ux-by-roadmap.md M5). Raya asks 1 question at a time with
   numbered options (keys 1 to 9 pick, Enter confirms), the answers stack as the user's lines, then Raya proposes the workspace:
   objects, lists and teammates, with Approve, Request changes and Skip. Unlike Clarify, teammates are offered switched off: each one
   is a tick the user turns on. Same answers and the same finish as the form it replaced. */
const QUESTIONS = [
  { k: 'role', q: 'What do you do?', opts: ROLES.map(r => [r.id, r.label]) },
  { k: 'data', q: 'Where do your customers live today?', opts: DATA.map(d => [d.id, d.label, d.sub]) },
  { k: 'company', q: 'What is your company called?', text: 'Acme' },
  { k: 'size', q: 'How big is your company?', opts: SIZES.map(s => [s, s]) },
  { k: 'industry', q: 'Which industry?', opts: INDUSTRIES.map(s => [s, s]) },
  { k: 'ways', q: 'How do you win customers? Pick all that apply.', multi: WAYS.map(w => [w.id, w.label]) },
  { k: 'users', q: 'How many people will use Raya?', opts: USERS.map(u => [u, u]), optional: true },
  { k: 'goals', q: 'What should Raya help with first? Pick any.', multi: GOALS.map(g => [g.id, g.label]) },
  { k: 'reach', q: 'Where should Raya reach you?', opts: REACH.map(r => [r.id, r.label]) },
]
const labelOf = (Q, v) => Q.text ? v : Q.multi ? Q.multi.filter(([id]) => v.includes(id)).map(([, l]) => l).join(', ') : (Q.opts.find(([id]) => id === v)?.[1] || 'Skipped')

export function Welcome() {
  const { state, dispatch, go, openConnect, startTemplate, notify, track } = useStore()
  const first = (state.user?.Name || '').split(' ')[0]
  const domain = (state.user?.Email || '').split('@')[1] || ''
  const [a, setA] = useState(() => ({ role: state.role || '', data: '', company: state.onboarding?.company || (domain && !/gmail|outlook|yahoo|raya\.ai/.test(domain) ? domain.split('.')[0].replace(/^\w/, c => c.toUpperCase()) : ''),
    size: '', industry: '', users: '', ways: [], goals: [], reach: 'slack', ...(state.onboarding || {}) }))
  const [i, setI] = useState(Math.min(state.onboarding?.q || 0, QUESTIONS.length))
  const [multi, setMulti] = useState([]), [text, setText] = useState(a.company)
  const [picked, setPicked] = useState([]) // teammates the user turned on in the proposal
  const [making, setMaking] = useState(false), [thinking, setThinking] = useState(false)
  const end = useRef(null)
  const recs = recommend(a)
  useEffect(() => { dispatch({ type: 'set', key: 'onboarding', value: { ...a, q: i } }) }, [i])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [i, thinking])
  const answer = v => { const Q = QUESTIONS[i]; setA(x => ({ ...x, [Q.k]: v })); setMulti([]); setThinking(true); setTimeout(() => { setThinking(false); setI(i + 1) }, 450) }
  const finish = () => {
    const picks = picked
    dispatch({ type: 'welcomeDone', answers: { ...a, picks } })
    if (a.reach !== 'app') dispatch({ type: 'prefsSave', prefs: { reach: a.reach } })
    track('onboarding_completed', { role: a.role, data: a.data, size: a.size, industry: a.industry, users: a.users, ways: a.ways.join(','), goals: a.goals.join(','), teammates: picks.length })
    picks.forEach(id => { const t = TEMPLATES.find(x => x.id === id); if (t) startTemplate(t) })
    if (a.data === 's1') { dispatch({ type: 'set', key: 'setup', value: { path: 's1', step: 1 } }); go('/setup') }
    else if (a.data === 'sheet') go('/import?object=deal')
    else { go('/get-started'); if (a.data === 'crm') openConnect({ need: 'crm', reason: 'Raya reads your CRM first and changes nothing.' }) }
    notify(`Your workspace is ready, ${first || 'welcome'}.`)
  }
  useEffect(() => { if (!making) return; const t = setTimeout(finish, 1200); return () => clearTimeout(t) }, [making])
  const skip = () => { dispatch({ type: 'welcomeDone', answers: { ...a, picks: [], skipped: true } }); go('/home') }
  const Q = QUESTIONS[i]
  // Number keys pick an option, as in Clarify's question cards.
  const onKey = e => {
    if (!Q || thinking || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
    const n = Number(e.key); const list = Q.opts || Q.multi
    if (n >= 1 && list && n <= list.length) { e.preventDefault(); const id = list[n - 1][0]; Q.multi ? setMulti(m => toggle(m, id)) : answer(id) }
    if (e.key === 'Enter' && Q.multi && multi.length) { e.preventDefault(); answer(multi) }
  }
  const lists = ['Open deals', 'Closing in 30 days', ...(a.ways.includes('Event') ? ['Invite lists per event'] : []), ...(a.goals.includes('renewals') ? ['Renewals in 120 days'] : [])]
  const objects = ['Companies', 'People', 'Deals', 'Meetings', ...(a.ways.includes('Event') ? ['Events'] : [])]

  return (
    <div className="welcome-scrim">
      <div className="welcome-card welcome-chat" role="dialog" aria-modal="true" aria-labelledby="wl-h" onKeyDown={onKey}>
        <header className="welcome-chat-head"><Face teammate={TEAMMATE.vad} size={28} dot={false} /><h1 id="wl-h" className="grow">Set up Raya</h1>
          <ol className="welcome-chat-dots" aria-label={`Question ${Math.min(i + 1, QUESTIONS.length)} of ${QUESTIONS.length}`}>{QUESTIONS.map((x, k) => <li key={x.k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}</ol>
          <button className="link-button" onClick={skip}>Skip setup</button></header>
        <div className="welcome-chat-body">
          <p className="welcome-chat-note">Raya is AI, so check anything important.</p>
          <p className="welcome-chat-rep">Hi {first || 'there'}. I'm Raya. A few quick questions and I'll set up your workspace.</p>
          {QUESTIONS.slice(0, i).map((x, k) => <div key={x.k} className="welcome-chat-pair">
            <p className="welcome-chat-asked"><Icon name="chat" />{x.q}</p>
            <div className="welcome-chat-answer"><small>{x.q}</small><b>{labelOf(x, a[x.k]) || 'Skipped'}</b>{k === i - 1 && i < QUESTIONS.length && <button className="link-button" onClick={() => setI(k)}>Change</button>}</div>
          </div>)}
          {thinking && <span className="typing" aria-label="Raya is typing"><i /><i /><i /></span>}
          {!thinking && Q && <section className="welcome-q" aria-labelledby="wl-q">
            <h2 id="wl-q"><Icon name="chat" />{Q.q}</h2>
            {Q.text ? <div className="welcome-q-text"><input className="input" autoFocus aria-labelledby="wl-q" value={text} placeholder={Q.text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && text.trim() && answer(text.trim())} />
              <button className="btn primary" disabled={!text.trim()} onClick={() => answer(text.trim())}>Continue</button></div>
              : Q.multi ? <><div className="welcome-chips" role="group" aria-labelledby="wl-q">{Q.multi.map(([id, l], n) => <button key={id} aria-pressed={multi.includes(id)} className={'welcome-chip' + (multi.includes(id) ? ' on' : '')} onClick={() => setMulti(m => toggle(m, id))}><span className="welcome-num">{n + 1}</span>{l}</button>)}</div>
                <div className="welcome-q-foot"><span>1 to {Q.multi.length} to pick, Enter to confirm</span><button className="btn primary" disabled={!multi.length} onClick={() => answer(multi)}>Confirm</button></div></>
                : <><div className="welcome-options" role="radiogroup" aria-labelledby="wl-q">{Q.opts.map(([id, l, sub], n) => <button key={id} role="radio" aria-checked={a[Q.k] === id} className="welcome-option" onClick={() => answer(id)}>
                  <span className="welcome-num">{n + 1}</span><span className="grow min-width-0"><b>{l}</b>{sub && <small>{sub}</small>}</span></button>)}</div>
                  <div className="welcome-q-foot"><span>1 to {Q.opts.length} or click to pick</span>{Q.optional && <button className="btn ghost" onClick={() => answer('')}>Skip</button>}</div></>}
          </section>}
          {!thinking && i >= QUESTIONS.length && <>
            <p className="welcome-chat-rep">Here is the workspace I'll set up for {a.company || 'you'}. Nothing runs until you say so.</p>
            <section className="welcome-proposal" aria-label="Proposed workspace">
              <div className="welcome-proposal-head"><span className="welcome-proposal-icon"><Icon name="spark" /></span><div className="grow"><b>{a.company || 'Your'} sales workspace</b><small>{objects.length} objects, {lists.length} lists{recs.length ? `, ${recs.length} teammates to turn on` : ''}</small></div></div>
              <div className="welcome-proposal-cols">
                <div><h3>Objects</h3><ul>{objects.map(o => <li key={o}><Icon name="check" />{o}</li>)}</ul></div>
                <div><h3>Lists</h3><ul>{lists.map(l => <li key={l}><Icon name="check" />{l}</li>)}</ul></div>
              </div>
              {recs.length > 0 && <div className="welcome-proposal-team"><h3>Teammates, off until you turn them on</h3>
                {recs.map(t => { const mate = TEAMMATE[teammateIdFor({ templateId: t.id })], on = picked.includes(t.id); return (
                  <label key={t.id} className="welcome-mate">{mate && <Face teammate={mate} size={28} dot={false} />}<span className="grow min-width-0"><b>{t.title}</b><small>{t.desc || t.blurb || ''}</small></span>
                    <input type="checkbox" role="switch" checked={on} onChange={() => setPicked(p => toggle(p, t.id))} aria-label={`Turn on ${t.title}`} /></label>) })}</div>}
              <div className="welcome-proposal-foot"><button className="btn ghost" onClick={() => setI(0)}>Request changes</button><span className="grow" />
                <button className="btn primary" disabled={making} onClick={() => setMaking(true)}>{making ? 'Setting up' : 'Approve'}</button></div>
            </section>
            {making && <p className="welcome-chat-rep" role="status">Setting up your workspace{picked.length ? ` and ${picked.length} ${picked.length === 1 ? 'teammate' : 'teammates'}` : ''}.</p>}
          </>}
          <div ref={end} />
        </div>
      </div>
    </div>
  )
}
