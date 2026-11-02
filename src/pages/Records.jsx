import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { hasRhythm } from '../journey'
import Icon from '../icons'
import { newId } from '../model'
import DataTable from '../components/DataTable'
import { useStore } from '../store'
import { Avatar, Empty, Logo, Menu, Modal, MoreMenu } from '../components/ui'
import { PageHead } from '../components/PageHead'
import { n, personStatus } from '../outbound'
import { contactRows, matchSegment, readSegment, segmentsOf } from '../segments'
import { NewJourney } from '../components/JourneySequence'
import ImportContacts from '../components/ImportContacts'

/* Contacts (was People, 19 Oct 2026). Everyone Raya can reach. 1 toolbar, read left to right:
   - Segment picker: where segments live. All contacts, the starter ones, yours, and New segment at the bottom (not a primary button).
   - Search, then 1 Filters menu (Seniority, Status, Fit, Email, Source, Account). Filters that are on show as chips below,
     each 1 click to remove, with Clear all.
   - Save as segment (secondary) appears once you filter or search: it turns the filters into a description you can edit, so a
     segment is always words Raya re-reads (segments.js), never a frozen list.
   - A picked segment shows what Raya read, and Start a journey for them.
   Route: #/contacts (old #/people links redirect, App.jsx). ?seg=<id> picks a segment, ?q= prefills search (global search). */
const SENIOR = /\b(chief|ceo|cfo|cro|cto|coo|cmo|vp|vice president|head|director|founder|president|owner)\b/i
const FILTERS = [
  { k: 'level', label: 'Seniority', opts: [['senior', 'Senior (VP, Head, C-level)', p => SENIOR.test(p.title), 'decision makers'], ['other', 'Not senior', p => !SENIOR.test(p.title), 'not senior']] },
  { k: 'status', label: 'Status', opts: [['new', 'Not contacted yet', p => p.status === 'Not enrolled', 'not contacted yet'], ['active', 'In a journey', p => p.status !== 'Not enrolled', 'in a journey']] },
  { k: 'fit', label: 'Fit', opts: [['good', 'Good fit', p => p.fit === 'Good Fit', 'good fit'], ['bad', 'Not a fit', p => p.fit !== 'Good Fit', 'not a fit']] },
  { k: 'email', label: 'Email', opts: [['ok', 'Verified', p => p.verified, 'verified email'], ['no', 'Not verified', p => !p.verified, 'not verified']] },
  { k: 'source', label: 'Source', opts: [['CRM', 'From your CRM', p => p.source === 'CRM', ''], ['Imported', 'Imported', p => p.source === 'Imported', ''], ['Outbound', 'Found by Raya', p => p.source === 'Outbound', '']] },
]
export function People() {
  const { state, route, go, dispatch, notify, openConnect } = useStore()
  const [q, setQ] = useState(route.query.q || '')
  const [f, setF] = useState({}), [making, setMaking] = useState(null), [journey, setJourney] = useState(null), [importing, setImporting] = useState(false)
  // Search stays responsive at thousands of rows: typing updates the box at once, the list follows (useDeferredValue).
  const dq = useDeferredValue(q)
  useEffect(() => { if (route.query.q != null) setQ(route.query.q) }, [route.query.q])
  const all = contactRows(state)
  const segs = segmentsOf(state), seg = segs.find(x => x.id === route.query.seg) || null
  const inSeg = seg ? matchSegment(seg.query, all) : all
  const accounts = [...new Map(all.filter(p => p.accountId).map(p => [p.accountId, p.company])).entries()].sort((a, b) => a[1].localeCompare(b[1]))
  const tests = [...FILTERS.map(x => f[x.k] && x.opts.find(o => o[0] === f[x.k])?.[2]), f.acct && (p => p.accountId === f.acct)].filter(Boolean)
  // Search matches what global search matches: name, title, company and email.
  // Every word must appear somewhere (name, title, company, email, location): 'vp acme' finds Acme's VPs.
  const words = dq.toLowerCase().split(/\s+/).filter(Boolean)
  const rows = useMemo(() => inSeg.filter(p => tests.every(t => t(p)) && (!words.length || (h => words.every(w => h.includes(w)))([p.name, p.title, p.company, p.email, p.place].join(' ').toLowerCase()))), [inSeg, dq, JSON.stringify(f)])
  const active = tests.length > 0 || q.trim()
  // The filters as words, so the segment reads the same way a typed one does: 'decision makers not contacted yet at Acme Corp'.
  const asWords = [seg?.query, ...FILTERS.map(x => f[x.k] && x.opts.find(o => o[0] === f[x.k])?.[3]).filter(Boolean), f.acct && 'at ' + accounts.find(a => a[0] === f.acct)?.[1], q.trim()].filter(Boolean).join(' ')
  const pick = id => { setF({}); go('/contacts' + (id ? '?seg=' + id : '')) }
  const remove = x => { const before = state.segments || []; dispatch({ type: 'set', key: 'segments', value: before.filter(y => y.id !== x.id) }); pick(null); notify(`Deleted ${x.name}.`, { label: 'Undo', onClick: () => dispatch({ type: 'set', key: 'segments', value: before }) }) }
  const count = x => matchSegment(x.query, all).length
  if (!all.length) return (
    <>
      <PageHead title="Contacts" hero></PageHead>
      <Empty icon="people" title="No contacts yet">
        <button className="btn primary" onClick={() => openConnect({ need: 'crm', reason: 'Connect your CRM to import your contacts.' })}>Connect CRM</button>
        <button className="btn" onClick={() => setImporting(true)}><Icon name="upload" />Import a CSV</button>
      </Empty>
      {importing && <ImportContacts onClose={() => setImporting(false)} />}
    </>
  )
  const mine = segs.filter(x => !x.seeded)
  // 1 Filters menu holds every filter (Proposed, 21 Oct 2026: 6 pills in a row read clumsy and wrapped). Each filter is a group;
  // picking an option sets it, picking it again clears it. What is on shows below as chips, each 1 click to remove.
  const ALL = [...FILTERS, { k: 'acct', label: 'Account', opts: accounts.map(([id, nm]) => [id, nm]) }]
  const on = ALL.filter(x => f[x.k]).map(x => ({ k: x.k, label: x.label, val: x.opts.find(o => o[0] === f[x.k])?.[1] }))
  const filterItems = ALL.flatMap(x => [{ heading: x.label }, ...x.opts.map(o => ({ label: o[1], check: f[x.k] === o[0], onClick: () => setF(v => ({ ...v, [x.k]: v[x.k] === o[0] ? undefined : o[0] })) }))])
  return (
    <>
      <PageHead title="Contacts" hero><button className="btn" onClick={() => setImporting(true)}><Icon name="upload" />Import contacts</button></PageHead>
      <div className="toolbar contact-toolbar-bar">
        <Menu width={300} items={[
          { label: 'All contacts', check: !seg, meta: all.length, onClick: () => pick(null) },
          { heading: 'Starter segments' }, ...segs.filter(x => x.seeded).map(x => ({ label: x.name, check: seg?.id === x.id, meta: count(x), onClick: () => pick(x.id) })),
          { heading: 'Your segments' }, ...(mine.length ? mine.map(x => ({ label: x.name, check: seg?.id === x.id, meta: count(x), onClick: () => pick(x.id) })) : [{ label: 'None yet. Filter, then Save as segment.', check: false, onClick: () => {} }]),
          '-', { label: 'New segment', icon: 'plus', sub: 'Describe who, in your words', onClick: () => setMaking('') }]}
          trigger={({ open, toggle }) => <button type="button" className="select-button contact-toolbar-segment" aria-haspopup="menu" aria-expanded={open} aria-label={`Segment: ${seg?.name || 'All contacts'}`} onClick={toggle}>
            <Icon name="people" /><span className="select-preformatted">Segment</span><span className="select-value">{seg?.name || 'All contacts'}</span><span className="seg-count">{inSeg.length}</span><Icon name="chev" /></button>} />
        <label className="search row gap6 contact-toolbar-search"><Icon name="search" /><input type="search" placeholder="Search name, title, company or email" value={q} onChange={e => setQ(e.target.value)} aria-label="Search contacts" /></label>
        <Menu width={280} items={filterItems}
          trigger={({ open, toggle }) => <button type="button" className={'select-button contact-toolbar-filter' + (on.length ? ' on' : '')} aria-haspopup="menu" aria-expanded={open} aria-label={on.length ? `Filters, ${on.length} on` : 'Filters'} onClick={toggle}>
            <Icon name="filter" /><span className="select-value">Filters</span>{on.length > 0 && <span className="seg-count">{on.length}</span>}<Icon name="chev" /></button>} />
        <span className="grow" />
        {active && <button className="btn sm" onClick={() => setMaking(asWords)}><Icon name="plus" />Save as segment</button>}
      </div>
      {on.length > 0 && <div className="contact-toolbar-on row gap6 wrap" role="group" aria-label="Filters on">
        {on.map(x => <button key={x.k} type="button" className="chip contact-toolbar-chip" aria-label={`Remove filter ${x.label}: ${x.val}`} onClick={() => setF(v => ({ ...v, [x.k]: undefined }))}>
          <span className="muted">{x.label}:</span> {x.val}<Icon name="x" /></button>)}
        <button type="button" className="link-button small" onClick={() => setF({})}>Clear all</button>
      </div>}
      {seg && <div className="seg-head row gap8 wrap">
        <span className="grow min-width-0 small"><span className="muted">Raya reads "{seg.query}" as: </span>{readSegment(seg.query).map(r => <span key={r.label} className="chip seg-rule">{r.label}</span>)}</span>
        <button className="btn sm" disabled={!inSeg.length} onClick={() => setJourney(seg)}><Icon name="journey" />Start a journey for them</button>
        {!seg.seeded && <MoreMenu label={`${seg.name}: more actions`} size="sm" items={[{ label: 'Delete segment', icon: 'trash', danger: true, onClick: () => remove(seg) }]} />}
      </div>}
      <div className="page-body"><PeopleTable rows={rows} /></div>
      {making != null && <NewSegment rows={all} initial={making} onClose={() => setMaking(null)} onSave={x => { dispatch({ type: 'set', key: 'segments', value: [...(state.segments || []), x] }); setMaking(null); pick(x.id); setQ(''); notify(`${x.name} saved. It updates as your contacts change.`) }} />}
      {journey && <NewJourney segmentId={journey.id} onClose={() => setJourney(null)} />}
      {importing && <ImportContacts onClose={() => setImporting(false)} onDone={() => { go('/contacts'); setQ(''); setF({ source: 'Imported' }) }} />}
    </>
  )
}

/* New segment: 1 box to describe who. As you type, Raya shows what it read (chips) and who matches (count and 5 names). The name
   defaults to the description. Save keeps the description, not the list, so the segment stays current. */
function NewSegment({ rows, initial = '', onClose, onSave }) {
  const [query, setQuery] = useState(initial), [name, setName] = useState('')
  const rules = readSegment(query), hits = matchSegment(query, rows)
  const examples = ['Decision makers at fintech companies', 'CROs not contacted yet', 'Verified email, good fit, in Bengaluru']
  const save = () => onSave({ id: newId('seg'), name: (name.trim() || query.trim()).replace(/^./, c => c.toUpperCase()), query: query.trim() })
  return (
    <Modal title="New segment" onClose={onClose} size="medium"
      foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!rules.length} onClick={save}>Save segment</button></>}>
      <div className="stack16">
        <label className="stack8"><b className="small">Describe who</b>
          <textarea className="input" rows={2} autoFocus value={query} placeholder="For example: decision makers at fintech companies" aria-label="Describe who" onChange={e => setQuery(e.target.value)} /></label>
        {!query.trim() && <div className="row gap6 wrap">{examples.map(x => <button key={x} type="button" className="chip" onClick={() => setQuery(x)}>{x}</button>)}</div>}
        {rules.length > 0 && <div className="small"><span className="muted">Raya reads this as: </span>{rules.map(r => <span key={r.label} className="chip seg-rule">{r.label}</span>)}</div>}
        {rules.length > 0 && <div className="card seg-preview">
          <b className="small">{hits.length === 1 ? '1 contact matches' : `${hits.length} contacts match`}</b>
          {hits.length ? <ul className="small mt8">{hits.slice(0, 5).map(p => <li key={p.id}>{p.name} <span className="muted">· {p.title}, {p.company}</span></li>)}{hits.length > 5 && <li className="muted">and {hits.length - 5} more</li>}</ul>
            : <p className="small muted mt4">Nobody matches yet. Try fewer words, or a title like VP or Head.</p>}
        </div>}
        <label className="stack8"><b className="small">Name</b><input className="input" value={name} placeholder={query.trim() || 'Segment name'} aria-label="Segment name" onChange={e => setName(e.target.value)} /></label>
      </div>
    </Modal>
  )
}

/* People rows (model.js personView, plus outbound.js leadPeople for run leads): { id (the whoId), whoId, name, title, company,
   accountId, place, fit, email, verified, stance, why }, and on a run lead fromRun, runId, chatId, inCrm and its own status.
   A lead written to the CRM shows 'In {crm}' after the name, so the run's 'N leads added to {crm}' chip can be checked row by row.
   The write is simulated, and the chip says so on hover. Column keys (k) are the saved Fields picks: they never change. */
const PEOPLE_FIRST = { k: 'name', label: 'Contact', icon: 'user', w: 300, sort: p => p.name, cell: p => <span className="row gap8 min-width-0"><Avatar name={p.name} /><b className="truncate">{p.name}</b><span className="linkedin">in</span>{p.inCrm && <span className="chip in-crm" title={`Writing to ${p.inCrm} is simulated.`}><Logo name={p.inCrm} size={16} />In {p.inCrm}</span>}</span> }
// A Contact's account name, a Lead's company.
const coOf = p => p.company || ''
const PEOPLE_COLS = [
  { k: 'account', label: 'Account', icon: 'accounts', w: 170, sort: coOf, cell: p => <span className="row gap6 min-width-0"><span className="favicon">{coOf(p)[0]}</span><span className="truncate">{coOf(p)}</span></span> },
  { k: 'title', label: 'Title', icon: 'role', w: 190, sort: p => p.title, cell: p => <span className="truncate">{p.title}</span> },
  { k: 'loc', label: 'Location', icon: 'globe', w: 180, sort: p => p.place, cell: p => <span className="truncate muted">{p.place}</span> },
  { k: 'fit', label: 'Fit', icon: 'thumbUp', w: 120, sort: p => p.fit, cell: p => p.fit == null ? <span className="faint small">Not scored</span> : p.fit === 'Good Fit' ? <Icon name="thumbUp" fill className="ok" title="Good fit" /> : <Icon name="thumbDown" fill className="bad" title="Not a fit" /> },
  { k: 'email', label: 'Email', icon: 'mail', w: 220, sort: p => p.email, cell: p => <span className="row gap6 min-width-0"><span className="truncate">{p.email}</span>{p.verified && <Icon name="checkCircle" className="ok" />}</span> },
  { k: 'stance', label: 'Stance', icon: 'flag', w: 130, sort: p => p.stance, cell: p => <span className={'stance ' + p.stance.replace(' ', '-').toLowerCase()}>{p.stance}</span> },
  { k: 'status', label: 'Journey status', icon: 'send', w: 170, sort: p => p.status, cell: p => <span className="row gap6 min-width-0"><span className={'truncate' + (p.status === 'Not enrolled' ? ' faint' : '')}>{p.status === 'Not enrolled' ? 'Not contacted yet' : p.status}</span>{p.seqs > 1 && <span className="chip seq-count" title={`In ${p.seqs} journeys`}>{p.seqs}</span>}</span> },
  { k: 'why', label: 'Reasoning', icon: 'lightbulb', w: 260, sort: p => p.why, cell: p => <span className="truncate muted">{p.why}</span> },
]

/* People and an account's Contacts. Sequence status comes from outbound.js personStatus: seeded enrollments for the repeat user,
   a lead's own run, and 'Waiting for approval' or 'Step 1 of {n}' from an enroll batch or an agent's step-1 email.
   Enroll in sequence (Proposed): Raya plans the batch, says in place who it left out and why, and puts 1 step-1 email per person in
   Review as 1 batch. Nothing sends until the user approves it there. The line stays until the next pick or until the page is left. */
function PeopleTable({ rows, id = 'people' }) {
  const { state, go } = useStore()
  const [said, setSaid] = useState(null)
  // How many sequences a person is in (Proposed, 18 Oct 2026, after Rox's "In 9 sequences" tooltip, 6qDqpVk16uQ @ 0:21.5):
  // their Enrollments plus sequences with a step 1 email to them that waits or was sent.
  const seqsOf = p => new Set([...(state.enrollments || []).filter(e => e.whoId === p.whoId && e.status !== 'removed').map(e => e.sequenceId),
    ...(state.drafts || []).filter(d => d.whoId === p.whoId && d.sequenceId && ['pending', 'sent'].includes(d.status)).map(d => d.sequenceId)]).size
  const list = rows.map(p => ({ ...p, status: personStatus(state, p), seqs: seqsOf(p) }))
  // A contact opens its account. A lead from a run opens its run's chat, only while that chat exists.
  return <>
    {said && <div className="draft-bar info row gap8 wrap mb16" role="status"><Icon name="info" /><span className="grow min-width-0">{said.text}</span>
      {said.n > 0 && <button className="btn sm" onClick={() => go('/review')}>Open Review</button>}</div>}
    <DataTable id={id} rows={list} first={PEOPLE_FIRST} columns={PEOPLE_COLS} defaultCols={['account', 'title', 'fit', 'email', 'status', 'why']}
      onRow={p => p.fromRun ? p.chatId && go('/chat/' + p.chatId) : p.accountId && go('/accounts/' + p.accountId)} exportName="people" empty="No people found."
      bulk={(rs, done) => <EnrollMenu rows={rs} onSaid={r => { setSaid(r); if (r.n) done() }} />} />
  </>
}

/* Add to journey (19 Oct 2026, journeys refactor): the journeys that reach out (New logo, Simple outreach), each with its step count, or New journey.
   onSaid gets Raya's line ({ text, n }). The selection clears only when something started, so a pick that left everyone out can change. */
function EnrollMenu({ rows, onSaid }) {
  const { state, go, addToPlay } = useStore()
  const plays = (state.journeys || []).filter(hasRhythm)
  const stepsOf = j => (state.sequences || []).find(q => q.id === j.sequenceId)?.steps.length || 0
  const items = [...plays.map(j => ({ label: j.name, icon: 'journey', sub: `${n(stepsOf(j), 'step')}${j.status === 'live' ? '' : ' · Paused'}`, onClick: () => { const r = addToPlay(j.id, rows.map(p => p.whoId)); if (r) onSaid(r) } })),
    '-', { label: 'New journey', icon: 'plus', onClick: () => go('/journeys?new=1') }]
  const head = <span className="grow min-width-0">{`Add ${n(rows.length, 'person', 'people')} to`}</span>
  return <Menu align="left" width={280} head={head} items={items}
    trigger={({ open, toggle }) => <button className="btn sm" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="journey" />Add to journey<Icon name="chev" /></button>} />
}
