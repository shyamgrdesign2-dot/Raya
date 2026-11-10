import { useEffect, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { BlastConfirm, Empty, Modal, Tabs, Select, Meter } from '../components/ui'
import { PageHead } from '../components/PageHead'
import { ACCOUNTS } from '../data'
import { KNOWLEDGE } from '../data/autofill'
import { knowledgeOf } from '../knowledge'
import { SAMPLE_STRATEGY, TEAMS, accountsFor, cellOf, cellText, contactsAt, expired, fill, funnel, receivers, suggest, userName } from '../data/plays'
import { newId } from '../model'
import { fmtDate, now } from '../time'
import '../styles/plays.css'
import { NewSignalPlay, SignalPlayPage, SignalPlaysTab } from './SignalPlays'

/* Plays (Proposed, 18 Oct 2026, after Rox Plays, GefvL2XtDEI). A leader turns a strategy into something reps can work.
   - New play (@ 0:30 to 1:35): name, the strategy in plain words, then Raya's suggested columns (@ 0:59) and filters (@ 1:06), each
     with 1 line saying why, knowledge docs (@ 1:12 products and case studies, here the docs Raya answers from), email templates
     (narrated at 1:18) and an expiry date (@ 1:25). Raya shows its plan while it suggests (@ 0:46).
   - Share (@ 2:12): pick teams. The warning says what locks: after sharing only the teams and the expiry date change.
   - Rep view (@ 2:33): each rep sees the play's filters run on their own accounts. Opening it counts as Opened.
   - Emails: a rep picks accounts, Raya drafts 1 email per contact from the template, and nothing sends until the rep approves the batch
     (@ 2:57: 'you will review and approve emails before they send'). Sending is simulated.
   - Funnel (@ 3:42): distributed, opened, emails drafted, emails sent, all counted from state. 0 when nothing happened. */

const usePlays = () => {
  const { state, dispatch, getState } = useStore()
  const plays = state.plays || []
  const save = fn => dispatch({ type: 'set', key: 'plays', value: fn(getState().plays || []) })
  const update = (id, patch) => save(ps => ps.map(p => p.id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p))
  return { plays, save, update }
}
const n = (k, w) => `${k} ${k === 1 ? w : w + 's'}`

export function Plays({ id }) {
  if (id === 'new') return <NewPlay />
  // Signal plays (Proposed, 18 Oct 2026, pages/SignalPlays.jsx): a second tab, /plays?tab=signal, its builder and 1 play's page.
  if (id === 'signal-new') return <NewSignalPlay />
  if (id && id.startsWith('spl_')) return <SignalPlayPage id={id} />
  if (id) return <PlayPage id={id} />
  return <PlayList />
}

// 2 tabs: the leader's shared plays, and signal plays (Proposed, 18 Oct 2026) that start from a buyer signal.
function PlayList() {
  const { go, route } = useStore()
  const { plays } = usePlays()
  const signal = route.query.tab === 'signal'
  return (
    <>
      <PageHead title="Plays" hero desc={signal ? 'Start from a buyer signal and run a chain of steps on each company.' : 'Turn a strategy into columns, filters and emails your reps can work.'}>
        <button className="btn primary" onClick={() => go(signal ? '/plays/signal-new' : '/plays/new')}><Icon name="plus" />{signal ? 'New signal play' : 'New play'}</button></PageHead>
      <div className="page-body">
        <Tabs className="plays-tabs" tabs={[{ id: 'shared', label: 'Shared plays' }, { id: 'signal', label: 'Signal plays' }]} value={signal ? 'signal' : 'shared'} onChange={t => go(t === 'signal' ? '/plays?tab=signal' : '/plays')} />
        {signal ? <SignalPlaysTab /> : !plays.length ? <Empty icon="flag" title="No plays yet"><button className="btn primary" onClick={() => go('/plays/new')}>New play</button></Empty> : <div className="stack16">
          <div className="plays-cards">{plays.map(p => <PlayCard key={p.id} p={p} />)}</div>
          <Summary plays={plays} />
        </div>}
      </div>
    </>
  )
}
function PlayCard({ p }) {
  const { go } = useStore()
  const f = funnel(p)
  return (
    <button className="plays-card" onClick={() => go('/plays/' + p.id)}>
      <span className="row gap8"><b className="truncate grow">{p.name}</b><Status p={p} /></span>
      <span className="muted small clamp2">{p.strategy}</span>
      <span className="faint small">{n(p.columns.length, 'column')} · {n(p.filters.length, 'filter')} · expires {fmtDate(p.expiresAt)}</span>
      <span className="plays-mini">{f.map(x => <span key={x.k}><b>{x.n}</b> {x.label.toLowerCase()}</span>)}</span>
    </button>
  )
}
const Status = ({ p }) => expired(p) ? <span className="chip">Expired</span> : p.sharedAt ? <span className="chip confidence"><Icon name="people" />Shared</span> : <span className="chip">Not shared</span>

/* Distribution summary (@ 3:42): 1 row per play and a total. */
function Summary({ plays }) {
  const rows = plays.map(p => ({ p, f: funnel(p) }))
  const tot = [0, 1, 2, 3].map(i => rows.reduce((s, r) => s + r.f[i].n, 0))
  return (
    <section className="card">
      <h2 className="h3">Distribution summary</h2>
      <div className="plays-scroll mt8" tabIndex={0} role="region" aria-label="Distribution summary table">
        <table className="plays-table"><thead><tr><th scope="col">Play</th><th scope="col">Shared with</th>{funnel(plays[0]).map(x => <th key={x.k} scope="col" className="num">{x.label}</th>)}</tr></thead>
          <tbody>{rows.map(({ p, f }) => <tr key={p.id}><td>{p.name}</td><td>{p.sharedAt ? p.teamIds.map(t => TEAMS.find(x => x.id === t)?.name).join(', ') : 'Not shared'}</td>{f.map(x => <td key={x.k} className="num">{x.n}</td>)}</tr>)}
            <tr className="plays-total"><td>Total</td><td />{tot.map((x, i) => <td key={i} className="num">{x}</td>)}</tr></tbody></table>
      </div>
    </section>
  )
}

/* ---------- New play: 7 steps ---------- */
const STEPS = ['Name', 'Strategy', 'Columns', 'Filters', 'Knowledge', 'Email templates', 'Expiry date']
const PLAN = ['Reading your strategy', 'Choosing what to research', 'Turning it into columns and filters']
function NewPlay() {
  const { state, go, notify } = useStore()
  const { save } = usePlays()
  const [step, setStep] = useState(0)
  const [name, setName] = useState(''), [strategy, setStrategy] = useState('')
  const [sug, setSug] = useState(null), [thinking, setThinking] = useState(0)
  const [docIds, setDocIds] = useState([KNOWLEDGE[0].id])
  const [expiresAt, setExpires] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 90); return d.toISOString().slice(0, 10) })
  // The plan checklist ticks 1 line at a time, then the suggestions land (prototype pace, about 1.2s).
  useEffect(() => {
    if (step !== 2 || sug) return
    if (thinking < PLAN.length) { const t = setTimeout(() => setThinking(x => x + 1), 400); return () => clearTimeout(t) }
    setSug({ ...suggest(strategy), strategy })
  }, [step, thinking, sug])
  const canNext = [name.trim(), strategy.trim().length > 10, sug?.columns.length, true, true, sug?.templates.every(t => t.subject.trim() && t.body.trim()), expiresAt][step]
  const next = () => {
    if (step === 1 && sug && sug.strategy !== strategy) { setSug(null); setThinking(0) }
    if (step < STEPS.length - 1) return setStep(step + 1)
    const id = newId('ply')
    save(ps => [{ id, name: name.trim(), strategy: strategy.trim(), columns: sug.columns, filters: sug.filters, templates: sug.templates, docIds, teamIds: [], expiresAt, createdAt: now(), ownerId: state.user.Id, opened: {}, drafts: [] }, ...ps])
    notify('Play created. Share it when it is ready.')
    go('/plays/' + id)
  }
  const setT = (i, k, v) => setSug(s => ({ ...s, templates: s.templates.map((t, j) => j === i ? { ...t, [k]: v } : t) }))
  return (
    <>
      <PageHead title="New play" back="/plays" />
      <div className="page-body narrow">
        <div className="card plays-wizard">
          <ol className="plays-steps" aria-label="Steps">{STEPS.map((s, i) => <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>{i < step ? <Icon name="check" /> : <span>{i + 1}</span>}<em>{s}</em></li>)}</ol>
          <p className="faint small">Step {step + 1} of {STEPS.length}</p>
          {step === 0 && <><h2 className="h3">Name your play</h2>
            <p className="muted small">A play is a view with columns and filters, plus knowledge and email templates. You share it with your teams.</p>
            <input className="input mt8" value={name} onChange={e => setName(e.target.value)} placeholder="For example: New CRO push" aria-label="Play name" autoFocus /></>}
          {step === 1 && <><h2 className="h3">Describe the strategy</h2>
            <p className="muted small">Write it the way you would say it to your team. Raya turns it into research columns and filters.</p>
            <textarea className="input mt8" rows={4} value={strategy} onChange={e => setStrategy(e.target.value)} aria-label="Strategy" placeholder="Who you go after this quarter, and why" />
            <button className="btn sm mt8" onClick={() => setStrategy(SAMPLE_STRATEGY)}>Use a sample strategy</button></>}
          {step === 2 && <><h2 className="h3">Columns</h2>
            {!sug ? <div className="plays-plan" role="status" aria-live="polite"><b>Raya is suggesting columns</b>{PLAN.map((x, i) => <span key={x} className={i < thinking ? 'done' : ''}><Icon name={i < thinking ? 'checkCircle' : 'hourglass'} />{x}</span>)}</div>
              : <><p className="muted small">Raya suggests these from your strategy. Remove any you do not want.</p>
                <ul className="plays-suggestions">{sug.columns.map(c => <li key={c.id}><div className="grow min-width-0"><b>{c.name}</b><small className="muted">{c.question}</small><small className="plays-why"><Icon name="lightbulb" />{c.reason}</small></div>
                  <button className="icon-button sm" aria-label={`Remove ${c.name}`} onClick={() => setSug(s => ({ ...s, columns: s.columns.filter(x => x.id !== c.id), filters: s.filters.filter(f => f.col !== c.id) }))}><Icon name="x" /></button></li>)}</ul></>}</>}
          {step === 3 && <><h2 className="h3">Filters</h2>
            <p className="muted small">All filters must match (AND). Each one says why.</p>
            {!sug.filters.length ? <p className="muted small mt8">No filters. The play shows every company.</p> : <ul className="plays-suggestions">{sug.filters.map((f, i) => { const c = sug.columns.find(x => x.id === f.col); return (
              <li key={f.col}><div className="grow min-width-0"><b>{c.name} <span className="muted">equals</span> {cellText(f.value)}</b><small className="plays-why"><Icon name="lightbulb" />{f.reason}</small>{i < sug.filters.length - 1 && <small className="faint">AND</small>}</div>
                <button className="icon-button sm" aria-label={`Remove filter ${c.name}`} onClick={() => setSug(s => ({ ...s, filters: s.filters.filter(x => x.col !== f.col) }))}><Icon name="x" /></button></li>) })}</ul>}</>}
          {step === 4 && <><h2 className="h3">Knowledge</h2>
            <p className="muted small">Docs that drafts for this play draw on. Reps get them with the play.</p>
            <div className="plays-docs">{knowledgeOf(state).map(d => <label key={d.id} className="plays-doc"><input type="checkbox" checked={docIds.includes(d.id)} onChange={() => setDocIds(x => x.includes(d.id) ? x.filter(y => y !== d.id) : [...x, d.id])} /><span className="grow min-width-0"><b className="truncate">{d.name}</b><small className="muted">{d.app} · {n(d.pages.length, 'page')}</small></span></label>)}</div></>}
          {step === 5 && <><h2 className="h3">Email templates</h2>
            <p className="muted small">Raya fills {'{{FirstName}}'} and {'{{Company}}'} for each contact. Reps approve every email before it sends.</p>
            {sug.templates.map((t, i) => <div key={t.id} className="plays-template"><small className="faint">Step {i + 1}</small>
              <input className="input" value={t.subject} onChange={e => setT(i, 'subject', e.target.value)} aria-label={`Template ${i + 1} subject`} />
              <textarea className="input" rows={5} value={t.body} onChange={e => setT(i, 'body', e.target.value)} aria-label={`Template ${i + 1} body`} /></div>)}</>}
          {step === 6 && <><h2 className="h3">Expiry date</h2>
            <p className="muted small">When the play expires, its view leaves every rep it was shared with.</p>
            <input type="date" className="input date mt8" value={expiresAt} min={new Date().toISOString().slice(0, 10)} onChange={e => setExpires(e.target.value)} aria-label="Expiry date" /></>}
          <div className="row gap8 plays-wizard-foot">
            {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Previous</button>}
            <span className="grow" />
            <button className="btn primary" disabled={!canNext} onClick={next}>{step === STEPS.length - 1 ? 'Create play' : 'Next step'}</button>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------- 1 play ---------- */
function PlayPage({ id }) {
  const { go } = useStore()
  const { plays } = usePlays()
  const p = plays.find(x => x.id === id)
  const [tab, setTab] = useState('leader'), [sharing, setSharing] = useState(false)
  if (!p) return <><PageHead back="/plays" title="Play not found" /><div className="page-body"><Empty icon="flag" title="This play is gone"><button className="btn" onClick={() => go('/plays')}>All plays</button></Empty></div></>
  return (
    <>
      <PageHead back="/plays" title={p.name}><button className="btn primary sm" onClick={() => setSharing(true)}><Icon name="people" />{p.sharedAt ? 'Sharing' : 'Share play'}</button></PageHead>
      <div className="page-body">
        <div className="stack16">
          <Funnel p={p} />
          {/* View as: a dropdown, not a 2nd tab row (18 Oct 2026). */}
          <div><Select prefix="View as" aria-label="View as" value={tab} onChange={e => setTab(e.target.value)}><option value="leader">You (play owner)</option><option value="rep">A rep</option></Select></div>
          {tab === 'leader' ? <LeaderView p={p} /> : <RepView p={p} />}
        </div>
      </div>
      {sharing && <ShareModal p={p} onClose={() => setSharing(false)} />}
    </>
  )
}
function Funnel({ p }) {
  const f = funnel(p), top = Math.max(1, f[0].n, f[2].n)
  return (
    <section className="card plays-funnel" aria-label="Play funnel">
      <div className="row gap8 wrap"><Status p={p} /><span className="muted small">{p.sharedAt ? `Shared with ${p.teamIds.map(t => TEAMS.find(x => x.id === t)?.name).join(', ')}` : 'Not shared yet'} · expires {fmtDate(p.expiresAt)}</span></div>
      <div className="plays-bars">{f.map(x => <div key={x.k} className="plays-bar"><b>{x.n}</b><span className="muted small">{x.label}</span><Meter value={x.n} max={top} tone="neutral" /></div>)}</div>
    </section>
  )
}

/* The play's table: every account through the filters. Cells read 'Analyzing' for a moment on first view, then resolve in place (@ 1:41). */
function LeaderView({ p }) {
  const [ready, setReady] = useState(false)
  useEffect(() => { const t = setTimeout(() => setReady(true), 700); return () => clearTimeout(t) }, [])
  const rows = accountsFor(p), hidden = ACCOUNTS.length - rows.length
  return (
    <>
      <section className="card">
        <h2 className="h3">Strategy</h2><p className="muted small mt8">{p.strategy}</p>
        <div className="row gap6 wrap mt8">{p.filters.map(f => { const c = p.columns.find(x => x.id === f.col); return <span key={f.col} className="chip" title={f.reason}><Icon name="filter" />{c.name} = {cellText(f.value)}</span> })}</div>
        {p.sharedAt && <p className="faint small mt8"><Icon name="lock" /> Shared: columns, filters and templates are locked.</p>}
      </section>
      <AccountTable p={p} rows={rows} ready={ready} />
      {hidden > 0 && <p className="faint small">{`${hidden} ${hidden === 1 ? 'company' : 'companies'}`} hidden by the play's filters. Sample data.</p>}
    </>
  )
}
function AccountTable({ p, rows, ready, pick, picked }) {
  if (!rows.length) return <Empty icon="filter" title="No companies match" />
  return (
    <div className="plays-scroll card plays-tcard" tabIndex={0} role="region" aria-label="Play companies">
      <table className="plays-table"><thead><tr>{pick && <th scope="col"><span className="sr-only">Pick</span></th>}<th scope="col">Company ({rows.length})</th>{p.columns.map(c => <th key={c.id} scope="col" title={c.question}>{c.name}</th>)}<th scope="col">Owner</th></tr></thead>
        <tbody>{rows.map(a => <tr key={a.Id}>
          {pick && <td><input type="checkbox" aria-label={`Pick ${a.Name}`} checked={picked.includes(a.Id)} onChange={() => pick(a.Id)} /></td>}
          <td><b>{a.Name}</b></td>
          {p.columns.map(c => { const v = cellOf(c, a); return <td key={c.id}>{!ready ? <span className="faint plays-analysis">Analyzing</span> : v === true ? <span className="chip confidence"><Icon name="checkCircle" />True</span> : v === false ? <span className="chip">False</span> : <span className={v === 'Unknown' ? 'faint' : ''}>{v}</span>}</td> })}
          <td className="muted">{userName(a.OwnerId)}</td></tr>)}</tbody></table>
    </div>
  )
}

/* Rep view (@ 2:33): the play on 1 rep's own accounts. Opening it as a rep counts as Opened (only once shared). Then draft and approve. */
function RepView({ p }) {
  const { notify } = useStore()
  const { update } = usePlays()
  const reps = receivers(p)
  const [rep, setRep] = useState(reps[0] || '')
  const [picked, setPicked] = useState([]), [ask, setAsk] = useState(false)
  useEffect(() => { if (p.sharedAt && rep && !p.opened?.[rep]) update(p.id, x => ({ opened: { ...(x.opened || {}), [rep]: now() } })) }, [rep, p.sharedAt])
  if (!p.sharedAt) return <Empty icon="people" title="Share the play to see it as a rep" />
  if (expired(p)) return <Empty icon="clock" title="This play has expired" />
  const rows = accountsFor(p, rep)
  const mine = (p.drafts || []).filter(d => d.repId === rep), waiting = mine.filter(d => d.status === 'draft')
  const draft = () => {
    const tpl = p.templates[0], made = []
    for (const id of picked) { const a = ACCOUNTS.find(x => x.Id === id); for (const c of contactsAt(id)) {
      if ((p.drafts || []).some(d => d.contactId === c.Id)) continue
      made.push({ id: newId('drf'), repId: rep, accountId: id, contactId: c.Id, to: c.Email, subject: fill(tpl.subject, a, c), body: fill(tpl.body, a, c), status: 'draft', createdAt: now() })
    } }
    update(p.id, x => ({ drafts: [...(x.drafts || []), ...made] }))
    setPicked([])
    notify(made.length ? `${n(made.length, 'email')} drafted. Nothing sends until you approve.` : 'No new people with an email at those companies.')
  }
  const send = () => { const at = now(); update(p.id, x => ({ drafts: x.drafts.map(d => d.repId === rep && d.status === 'draft' ? { ...d, status: 'sent', sentAt: at } : d) })); notify(`${n(waiting.length, 'email')} sent. Sending is simulated.`) }
  return (
    <>
      <div className="row gap8 wrap">
        <label className="row gap8 small"><span className="muted nowrap">Viewing as</span>
          <Select className="input plays-rep" value={rep} onChange={e => { setRep(e.target.value); setPicked([]) }} aria-label="Viewing as rep">{reps.map(id => <option key={id} value={id}>{userName(id)}</option>)}</Select></label>
        <span className="faint small">Prototype only: see what this rep sees.</span>
      </div>
      <AccountTable p={p} rows={rows} ready pick={id => setPicked(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id])} picked={picked} />
      {rows.length > 0 && <div className="row gap8 wrap"><button className="btn primary" disabled={!picked.length} onClick={draft}><Icon name="compose" />Draft emails{picked.length ? ` for ${`${picked.length} ${picked.length === 1 ? 'company' : 'companies'}`}` : ''}</button><span className="faint small">1 email per contact, from the play's first template.</span></div>}
      {mine.length > 0 && <section className="card">
        <div className="row gap8 wrap"><h2 className="h3 grow">Emails</h2>{waiting.length > 0 && <button className="btn primary sm" onClick={() => setAsk(true)}><Icon name="send" />Approve and send {waiting.length}</button>}</div>
        <ul className="plays-drafts">{mine.map(d => <li key={d.id}><div className="grow min-width-0"><b className="truncate">{d.subject}</b><small className="muted truncate">To {d.to}</small></div>
          <span className={'chip' + (d.status === 'sent' ? ' confidence' : ' warn')}>{d.status === 'sent' ? 'Sent' : 'Waiting for approval'}</span></li>)}</ul>
      </section>}
      {ask && <BlastConfirm title={`Send ${n(waiting.length, 'email')}?`} label={`Approve and send ${waiting.length}`} onClose={() => setAsk(false)} onConfirm={send}
        lines={[{ text: `${n(waiting.length, 'email')} to ${(k => `${k} ${k === 1 ? 'person' : 'people'}`)(new Set(waiting.map(d => d.contactId)).size)}`, sub: 'Each one as drafted from the template.' }, { text: 'Sending is simulated', sub: 'The prototype sends nothing.', tone: 'warn' }]} />}
    </>
  )
}

/* Share (@ 2:12): teams, the lock warning, the expiry date. After sharing only teams and expiry change. */
function ShareModal({ p, onClose }) {
  const { notify } = useStore()
  const { update } = usePlays()
  const [teams, setTeams] = useState(p.teamIds || []), [exp, setExp] = useState(p.expiresAt)
  const ok = teams.length && exp
  const done = () => { update(p.id, { teamIds: teams, expiresAt: exp, sharedAt: p.sharedAt || now() }); notify(p.sharedAt ? 'Sharing updated' : 'Play shared'); onClose() }
  return (
    <Modal title={p.sharedAt ? 'Sharing' : 'Share play'} onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!ok} onClick={done}>{p.sharedAt ? 'Save' : 'Share play'}</button></>}>
      <p className="muted small">Each rep gets a view of the play on their own companies, with its knowledge and templates.</p>
      <p className="plays-lock mt8" role="note"><Icon name="warn" />After you share, you can only change who it is shared with and the expiry date.</p>
      <fieldset className="plays-teams mt12"><legend className="small">Teams</legend>
        {TEAMS.map(t => <label key={t.id} className="plays-doc"><input type="checkbox" checked={teams.includes(t.id)} onChange={() => setTeams(x => x.includes(t.id) ? x.filter(y => y !== t.id) : [...x, t.id])} /><span className="grow"><b>{t.name}</b><small className="muted">{t.members.map(userName).join(', ')}</small></span></label>)}
      </fieldset>
      <label className="stack0 mt12 small"><span>Expiry date</span><input type="date" className="input date mt8" value={exp} onChange={e => setExp(e.target.value)} /></label>
      <p className="faint small mt8">Teams are sample data.</p>
    </Modal>
  )
}
