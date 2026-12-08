/* Skills (Proposed, 22 Oct 2026). #/skills (library), #/skills/<id> (skill page with a Run panel), #/skills/new (create by chat or form).
   Matches Lightfield's Skills Bank and Knowledge: pre-built skills (Deal review, Call prep, Close plan, Account health score, Proposal,
   Case study), a skill is a folder (SKILL.md plus framework files), and skills read your knowledge docs.
   Better than Lightfield on trust and cost: each skill shows what it reads, its output type, who can run it and the credits per run.
   Before a run you see the cost and exactly what it will read. Every line of a result cites an email or meeting. Field changes a skill
   finds are suggestions for Approvals with the verbatim quote, never written to the record. Built-in skills are read-only: duplicate to edit.
   All results and numbers here are Demo data, built from the same seed quotes as crm.js. */
import { ENTITY_ICON } from '../ontology'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import { Select, Toggle, Tabs, MoreMenu, Menu, Modal, BlastConfirm, Segmented } from '../components/ui'
import { recordsOf, titleOf, display } from '../crm'
import { rel } from '../time'
import { GROUPS, OUTPUTS, READS, ON, useSkills, allSkills, matchSkill, descOf, readMd, frontOf, applyChange, skillOf, runsOf, addSkill, saveSkill, removeSkill, addRun, slugOf, evidenceOf, accountName } from '../data/skills'
import { buildResult } from '../skillRun'
import { flags } from '../app/flags'
import { Icon as RayaIcon } from '@/components/icons'
import { CardShell } from '@/components/patterns/card-shell'
import { FilterBar } from '@/components/patterns/filter-bar'
import { RecordChip } from '@/components/patterns/record-controls'
import { SectionToolbar, SegmentMenu } from '@/components/patterns/section-toolbar'
import { Button } from '@/components/ui/button'

const credits = n => `${n} ${n === 1 ? 'credit' : 'credits'}`
const srcLine = e => `${e.kind === 'email' ? 'Email' : 'Meeting'} from ${e.from}${e.title ? ', ' + e.title : ''} · ${rel(e.at)}`


/* ---------- Library ---------- */
/* ---------- Library (22 Oct 2026, after Indus Cowork's Skills; words for sales teams, not engineers) ----------
   The lifecycle: find a skill (All, Mine, From Raya; a Topic and Made by filter; search) -> open it (plain sections, the file on request)
   -> make a copy to change one from Raya -> make your own (describe it and Raya writes it, or upload a skill file) -> change it in
   plain words -> download it. Each card says who made it and how often Raya used it this week. */
const WEEK = 7 * 864e5
const usedThisWeek = (store, id) => runsOf(store, id).filter(r => Date.now() - Date.parse(r.at) < WEEK).length
const madeBy = sk => sk.builtIn ? 'Raya' : sk.author === 'You' || !sk.author ? 'You' : sk.author
const isMine = sk => !sk.builtIn && (sk.author === 'You' || !sk.author)
const download = sk => {
  const url = URL.createObjectURL(new Blob([sk.md], { type: 'text/markdown' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${sk.id}.SKILL.md` }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function copySkill(store, sk, { notify, go }) {
  const nid = slugOf(sk.name + ' copy', allSkills(store))
  addSkill({ ...sk, id: nid, name: sk.name + ' (copy)', builtIn: false, author: 'You', md: sk.md.replace(/name: .*/, `name: ${sk.name} (copy)`) })
  notify('Copy made. It is yours to change.'); go('/skills/' + nid)
}

function NewSkillMenu({ onUpload, quiet }) {
  const { go } = useStore()
  return <Menu align="right" width={280} items={[
    { label: 'Describe it', sub: 'Say what it should do. Raya writes it.', icon: 'spark', onClick: () => go('/skills/new') },
    { label: 'Upload a skill file', sub: 'A SKILL.md file, or a .zip with one inside', icon: 'upload', onClick: onUpload },
  ]} trigger={({ open, toggle }) => <button className={quiet ? 'btn' : 'btn primary'} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="plus" />New skill<Icon name="chev" /></button>} />
}

// Upload: a SKILL.md is read for its name and description; a .zip is named after the file (the demo cannot unpack it).
function UploadSkill({ onClose, keyboardBrowse = false }) {
  const { go, notify } = useStore()
  const store = useSkills()
  const [file, setFile] = useState(null)
  const [over, setOver] = useState(false)
  const fileInput = useRef(null)
  const take = async f => {
    if (!f) return
    const md = /\.md$/i.test(f.name) ? await f.text() : `---\nname: ${f.name.replace(/\.(zip|md)$/i, '')}\ndescription: \n---\n`
    const fm = frontOf(md)
    setFile({ name: f.name, md, title: fm.name || f.name.replace(/\.(zip|md)$/i, '').replace(/[-_]/g, ' '), description: fm.description, zip: /\.zip$/i.test(f.name) })
  }
  const create = () => {
    const id = slugOf(file.title, allSkills(store)), r = readMd(file.md)
    addSkill({ id, name: file.title.replace(/^\w/, c => c.toUpperCase()), group: 'deals', line: (file.description || 'Uploaded skill.').split(/(?<=\.)\s/)[0], description: file.description, builtIn: false, who: 'Everyone', author: 'You',
      reads: ['deals', 'emails', 'meetings'], output: 'doc', credits: 4, on: ['deal'], suggests: false, files: [], knowledge: [], md: file.md || `# ${file.title}\n\n## Steps\n${r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}` })
    notify('Skill added. Raya can use it now.'); onClose(); go('/skills/' + id)
  }
  const dropTarget = {
    className: 'skill-drop' + (over ? ' over' : ''),
    onDragOver: event => { event.preventDefault(); setOver(true) },
    onDragLeave: () => setOver(false),
    onDrop: event => { event.preventDefault(); setOver(false); take(event.dataTransfer.files[0]) },
  }
  const browse = <><Icon name="upload" /><b>Drop the file here</b><span>or <u>browse</u>. A .md file, or a .zip with a SKILL.md inside.</span></>
  const chooser = <input ref={fileInput} type="file" accept=".md,.zip,text/markdown" hidden onChange={event => take(event.target.files[0])} />
  const dropArea = keyboardBrowse ? <>
    <button type="button" aria-label="Browse for a skill file" {...dropTarget} onClick={() => fileInput.current?.click()}>{browse}</button>
    {chooser}
  </> : <label {...dropTarget}>{browse}{chooser}</label>
  return (
    <Modal title="Upload a skill" label="Upload a skill" onClose={onClose} size="medium"
      foot={<><span className="grow" /><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!file} onClick={create}>Add skill</button></>}>
      <p className="skill-hint skill-up-lede">A skill file is a page of instructions, usually called SKILL.md. Got one from a teammate or another tool? Add it here.</p>
      {!file ? dropArea : (
        <div className="skill-up-file">
          <Icon name="file" />
          <div className="grow min-width-0"><b>{file.title}</b><span>{file.description || (file.zip ? 'Raya reads the SKILL.md inside when it runs.' : 'This file has no description. Add one after, so Raya knows when to use it.')}</span></div>
          <button className="btn ghost sm" onClick={() => setFile(null)}>Change</button>
        </div>
      )}
    </Modal>
  )
}

/* Skills inside Agents (8 Dec 2026 pass): the shared card shell. Header: a group tile, the name as the card's link, where it comes
   from; body: what it does; footer: how often it ran this week, then its 2 or 3 actions as tonal buttons (no ⋯ for so few). */
const ENTRY_GROUP_ICON = { deals: 'deal', meetings: 'meet', accounts: 'company', writing: 'compose', prospecting: 'event' }
const BY_OPTIONS = [['anyone', 'Anyone'], ['raya', 'Raya'], ['me', 'Me'], ['team', 'My team']]
function SkillEntryCard({ s, used, store, notify, go }) {
  const group = GROUPS.find(g => g.id === s.group)
  const open = event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    go('/skills/' + s.id)
  }
  return <li data-skill-entry-card="">
    <CardShell titleElement="h3" icon={ENTRY_GROUP_ICON[s.group] || 'bolt'}
      title={<a href={'#/skills/' + s.id} onClick={open} data-skill-entry-link="">{s.name}</a>}
      facts={[...(group ? [{ key: 'group', text: group.label }] : []), { key: 'by', text: s.builtIn ? 'From Raya' : `By ${madeBy(s)}` }]}
      footerMeta={<span>{used ? `${used} ${used === 1 ? 'run' : 'runs'} this week` : 'No runs this week'}</span>}
      secondaryAction={<>
        <Button type="button" size="sm" variant="tonal" theme="neutral" aria-label={`Make a copy of ${s.name}`} onClick={() => copySkill(store, s, { notify, go })}>
          <RayaIcon name="dup" size="sm" />Copy
        </Button>
        <Button type="button" size="icon-sm" variant="tonal" theme="neutral" aria-label={`Download ${s.name}`} title="Download" onClick={() => download(s)}>
          <RayaIcon name="download" size="sm" />
        </Button>
        {isMine(s) && <Button type="button" size="icon-sm" variant="tonal" theme="error" aria-label={`Delete ${s.name}`} title="Delete"
          onClick={() => { removeSkill(s.id); notify('Skill deleted.') }}><RayaIcon name="trash" size="sm" /></Button>}
      </>}>
      <p data-skill-entry-line="">{descOf(s)}</p>
    </CardShell>
  </li>
}

function Library({ query, embedded = false, entry }) {
  const { go, notify } = useStore()
  const store = useSkills()
  const [q, setQ] = useState(query.q || '')
  // All, Mine and From Raya were tabs that repeated the filter's "Made by" (8 Nov 2026, declutter). Old ?tab= links set Made by instead.
  const tab = 'all'
  const [topic, setTopic] = useState(GROUPS.some(g => g.id === query.group) ? query.group : 'all')
  const [by, setBy] = useState(query.tab === 'mine' ? 'me' : query.tab === 'raya' ? 'raya' : 'anyone')
  const [upload, setUpload] = useState(false)
  const all = allSkills(store)
  const inTab = s => tab === 'all' || (tab === 'mine' ? isMine(s) : s.builtIn)
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return all.filter(s => inTab(s) && (topic === 'all' || s.group === topic) && (by === 'anyone' || (by === 'raya' ? s.builtIn : by === 'me' ? isMine(s) : !s.builtIn && !isMine(s)))
      && (!t || (s.name + ' ' + descOf(s)).toLowerCase().includes(t)))
  }, [store, q, tab, topic, by])
  const filtered = topic !== 'all' || by !== 'anyone'
  const search = <label className="crm-search"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search skills" aria-label="Search skills" /></label>
  const filter = <Menu align="right" width={240} items={[
    { heading: 'Topic' }, { label: 'Any topic', check: topic === 'all', onClick: () => setTopic('all') }, ...GROUPS.map(g => ({ label: g.label, check: topic === g.id, onClick: () => setTopic(g.id) })),
    '-', { heading: 'Made by' }, ...[['anyone', 'Anyone'], ['raya', 'Raya'], ['me', 'Me'], ['team', 'My team']].map(([k, l]) => ({ label: l, check: by === k, onClick: () => setBy(k) })),
  ]} trigger={({ open, toggle }) => <button className={'icon-button skill-filter' + (filtered ? ' on' : '')} aria-label="Filter skills" title="Filter" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="filter" fill={filtered} /></button>} />
  return (
    <>
      {/* Inside Agents > Marketplace the tab already says Skills (8 Nov 2026, declutter): no repeated heading, New skill sits in the bar. */}
      {!embedded && <div className="page-hero row gap8"><h1 className="grow">Skills</h1><NewSkillMenu onUpload={() => setUpload(true)} /></div>}
      <div className="skill-lib">
        <p className="skill-lede">Skills are jobs Raya knows how to do, like prepping a call or reviewing a deal. Ask in chat and Raya picks the right one. You can also run one yourself.</p>
        {entry ? <>
          {/* Inbox frame: search left, topic and maker right, no count (the tab shows it). Picks show as chips in the filter bar. */}
          <SectionToolbar search={{ label: 'Search skills', value: q, onChange: setQ }}>
            <SegmentMenu label="Topic" value={topic} onChange={setTopic}
              options={[{ value: 'all', label: 'Any topic' }, ...GROUPS.map(g => ({ value: g.id, label: g.label, icon: ENTRY_GROUP_ICON[g.id] }))]} />
            <SegmentMenu label="Made by" value={by} onChange={setBy}
              options={BY_OPTIONS.map(([k, l]) => ({ value: k, label: k === 'anyone' ? 'Made by anyone' : l }))} />
          </SectionToolbar>
          {filtered && <FilterBar label="Active skill filters" onClearAll={() => { setTopic('all'); setBy('anyone') }}>
            {topic !== 'all' && <RecordChip tone="info" label={`Topic: ${GROUPS.find(g => g.id === topic)?.label}`} onRemove={() => setTopic('all')} />}
            {by !== 'anyone' && <RecordChip tone="info" label={`Made by: ${BY_OPTIONS.find(([k]) => k === by)?.[1]}`} onRemove={() => setBy('anyone')} />}
          </FilterBar>}
          <span className="sr-only" aria-live="polite">{list.length} {list.length === 1 ? 'skill' : 'skills'}{filtered ? ' match' : ''}</span>
        </> : <div className="skill-lib-bar">
          <span className="skill-count muted small">{list.length} {list.length === 1 ? 'skill' : 'skills'}{filtered ? ' match' : ''}</span>
          <span className="grow" />{filter}{search}
          {embedded && <NewSkillMenu quiet onUpload={() => setUpload(true)} />}
        </div>}
        {list.length && entry ? <ul data-skill-entry-grid="">
          {list.map(s => <SkillEntryCard key={s.id} s={s} used={usedThisWeek(store, s.id)} store={store} notify={notify} go={go} />)}
        </ul> : list.length ? <ul className="skill-cards">
          {list.map(s => { const n = usedThisWeek(store, s.id)
            return (
              <li key={s.id}><div className="skill-card" role="link" tabIndex={0} aria-label={s.name} onClick={() => go('/skills/' + s.id)} onKeyDown={e => e.key === 'Enter' && go('/skills/' + s.id)}>
                <div className="skill-card-top"><b>{s.name}</b>
                  <span onClick={e => e.stopPropagation()}><MoreMenu label={`${s.name}: more`} size="sm" items={[
                    { label: 'Make a copy', icon: 'dup', onClick: () => copySkill(store, s, { notify, go }) },
                    { label: 'Download', icon: 'down', onClick: () => download(s) },
                    ...(isMine(s) ? ['-', { label: 'Delete', icon: 'trash', danger: true, onClick: () => { removeSkill(s.id); notify('Skill deleted.') } }] : []),
                  ]} /></span></div>
                <span className="skill-line">{descOf(s)}</span>
                <span className="skill-card-foot"><span>{s.builtIn ? 'From Raya' : `By ${madeBy(s)}`}</span><span>{n ? `Used ${n} ${n === 1 ? 'time' : 'times'} this week` : 'Not used this week'}</span></span>
              </div></li>
            ) })}
        </ul> : tab === 'mine' && !q && !filtered ? (
          <div className="empty"><Icon name="lightbulb" /><h3>You have not made a skill yet</h3><p>Describe a job you repeat and Raya writes the skill. Or add a skill file someone shared.</p>
            {!entry && <div className="row gap8"><button className="btn" onClick={() => setUpload(true)}><Icon name="upload" />Upload a file</button><button className="btn primary" onClick={() => go('/skills/new')}><Icon name="spark" />Describe it</button></div>}</div>
        ) : <p className="crm-none">No skill matches. Try another word, or clear the filter.</p>}
      </div>
      {(entry?.uploadOpen ?? upload) && <UploadSkill keyboardBrowse={Boolean(entry)} onClose={entry?.onUploadClose ?? (() => setUpload(false))} />}
    </>
  )
}

/* ---------- Run panel ---------- */
// history: false when the page shows run history in its own Activity tab.
function RunPanel({ sk, history = true }) {
  const { state, notify, dispatch, go } = useStore()
  const store = useSkills()
  const options = sk.on.filter(o => o !== 'person').flatMap(o => recordsOf(state, o).map(r => ({ v: o + ':' + r.Id, label: `${titleOf(state, o, r.Id)}`, o })))
  const [pick, setPick] = useState(options[0]?.v || '')
  const [phase, setPhase] = useState('idle') // idle | reading | done
  const [shown, setShown] = useState(0)
  const [result, setResult] = useState(null)
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const [object, id] = pick.split(':')
  const acct = object === 'company' ? id : recordsOf(state, object || 'deal').find(r => r.Id === id)?.AccountId
  const ev = evidenceOf(acct)
  const emails = ev.filter(e => e.kind === 'email').length, meets = ev.length - emails
  const run = () => {
    timers.current.forEach(clearTimeout)
    const r = buildResult(state, sk, object, id)
    setResult(r); setShown(0); setPhase('reading')
    // At the end of a run, each field change is queued in Approvals (store.jsx crmSuggest). Nothing is written to the record.
    const send = () => r.sugs.forEach(u => dispatch({ type: 'crmSuggest', object, recordId: id, field: u.f.key, value: u.value, quote: u.e.quote, source: { kind: u.e.kind, from: u.e.from, at: u.e.at, ...(u.e.title ? { title: u.e.title } : {}) }, why: u.why, origin: 'skill:' + sk.id }))
    timers.current = [setTimeout(() => { setPhase('done'); send() }, 1500), ...r.blocks.map((_, i) => setTimeout(() => setShown(i + 1), 1500 + i * 350))]
    addRun({ id: 'r' + Date.now(), skill: sk.id, by: 'You', object, recordId: id, at: new Date().toISOString(), credits: ev.length ? sk.credits : 1 })
  }
  const runs = runsOf(store, sk.id)
  return (
    <aside className="skill-run" aria-label="Run this skill">
      <h2 className="skill-sec-heading">Try it</h2>
      {options.length ? <>
        <label className="skill-label" htmlFor="sk-rec">Run on</label>
        <Select id="sk-rec" aria-label="Run on" className="input skill-selected" value={pick} onChange={e => { setPick(e.target.value); setPhase('idle'); setResult(null) }}>
          {options.map(o => <option key={o.v} value={o.v}>{o.label}{sk.on.length > 1 ? ` (${ON[o.o]})` : ''}</option>)}
        </Select>
        <div className="skill-preview">
          <div className="skill-cost"><Icon name="bolt" />About {credits(ev.length ? sk.credits : 1)}</div>
          <p>I will read {ev.length ? <>{emails} {emails === 1 ? 'email' : 'emails'} and {meets} {meets === 1 ? 'meeting' : 'meetings'}</> : 'the record fields only'}{sk.reads.includes('knowledge') ? ', plus the knowledge docs listed' : ''}.</p>
          <p>{sk.suggests ? 'Field changes go to Approvals. Nothing is written.' : 'This skill changes no fields.'}</p>
        </div>
        <button className="btn primary lg skill-go" onClick={run} disabled={phase === 'reading'}><Icon name="play" />{phase === 'reading' ? 'Reading' : 'Run'}</button>
      </> : <p className="crm-none">No records to run on yet.</p>}

      {result && <div className="skill-result" aria-live="polite">
        {phase === 'reading' && <p className="skill-reading"><Icon name="sync" />Reading {ev.length || 'the record'}{ev.length ? ' sources' : ''}</p>}
        {result.blocks.slice(0, shown).map((b, i) => (
          <section key={i} className={'skill-block' + (b.table ? ' tbl' : '')}>
            {b.score != null ? <div className="skill-score"><b>{b.score}</b><span>of 100</span></div> : null}
            <h3>{b.h}</h3>
            {b.items.map((it, j) => (
              <div key={j} className="skill-item">
                <p className={b.email ? 'skill-mail' : ''}>{it.t}{it.sub && <span className="crm-meta"> · {it.sub}</span>}</p>
                {it.e && <p className="skill-cite"><Icon name={it.e.kind === 'email' ? 'mail' : 'meet'} />{srcLine(it.e)}</p>}
              </div>
            ))}
          </section>
        ))}
        {phase === 'done' && shown >= result.blocks.length && result.sugs.map((u, i) => (
          <article key={i} className="suggestion compact" aria-label={`Suggestion: ${u.f.label}`}>
            <div className="suggestion-head"><span className="suggestion-icon" aria-hidden="true"><Icon name="spark" /></span><span className="suggestion-field">{u.f.label}</span><button className="link-button suggestion-state" onClick={() => go('/for-review')}>In Approvals</button></div>
            <div className="suggestion-change">{u.current != null && u.current !== '' && <span className="suggestion-from">{display(u.f, u.current)}</span>}<span className="suggestion-to">{display(u.f, u.value)}</span></div>
            <blockquote className="suggestion-quote">{u.e.quote}</blockquote>
            <div className="suggestion-foot"><span className="suggestion-src">{srcLine(u.e)} · {u.why}</span></div>
          </article>
        ))}
        {phase === 'done' && shown >= result.blocks.length && <button className="btn ghost" onClick={() => { const txt = result.blocks.map(b => b.h + '\n' + b.items.map(i => i.t).join('\n')).join('\n\n'); try { navigator.clipboard.writeText(txt).then(() => notify('Copied.'), () => notify('Copy is blocked in this browser.')) } catch { notify('Copy is blocked in this browser.') } }}><Icon name="copy" />Copy</button>}
      </div>}

      {history && <><h2 className="skill-heading spaced-top">Run history</h2>
      {runs.length ? <ul className="skill-runs">{runs.slice(0, 8).map(r => (
        <li key={r.id}><b>{r.by}</b> on {titleOf(state, r.object, r.recordId) || 'a removed record'}<span className="crm-meta">{rel(r.at)} · {credits(r.credits)}</span></li>
      ))}</ul> : <p className="crm-none">No runs yet.</p>}</>}
    </aside>
  )
}

/* ---------- Skill page ---------- */
function ChangeIt({ sk }) {
  const { notify } = useStore()
  const [ask, setAsk] = useState('')
  const [last, setLast] = useState(null)
  const apply = () => {
    if (!ask.trim()) return
    const before = { md: sk.md, description: sk.description }, r = applyChange(sk, ask)
    saveSkill(sk.id, r.patch); setLast({ said: r.said, before }); setAsk(''); notify('Skill changed.')
  }
  return (
    <section className="skill-side-card" aria-labelledby="sk-chg">
      <h2 id="sk-chg" className="skill-sec-heading">Change it</h2>
      <p className="skill-hint">Say what to change, in your words. For example: “Add a step to check the contract end date”, “Never mention discounts”, or “Also use it before a QBR”.</p>
      <textarea className="input" rows={3} value={ask} onChange={e => setAsk(e.target.value)} aria-label="What should change" placeholder="Add a step to…"
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); apply() } }} />
      <div className="row gap8"><span className="grow" /><button className="btn" disabled={!ask.trim()} onClick={apply}><Icon name="spark" />Change it</button></div>
      {last && <p className="skill-changed"><Icon name="checkCircle" /><span className="grow">{last.said}</span><button className="link-button" onClick={() => { saveSkill(sk.id, last.before); setLast(null); notify('Change undone.') }}>Undo</button></p>}
    </section>
  )
}

/* ---------- Skill page (22 Oct 2026; sleek pass, plain words for sales teams) ----------
   UX rules it follows: 1 idea per block, the most asked question first; show, don't tell (an example result from a real record);
   recognition over recall (phrases to ask for it in chat, 1 click away); progressive disclosure (How it works, Activity and the file
   are tabs, the side holds only the 1 thing to do: Try it); safety in 1 place (what it reads, what it never does, what it costs).
   Hero: icon, name, 1 line, then facts as plain text. Side: Try it, then Change it (your skills) or Make a copy (skills from Raya). */
const GROUP_ICON = { deals: ENTITY_ICON.deal, meetings: ENTITY_ICON.meeting, accounts: ENTITY_ICON.company, writing: 'compose' }
const READ_ICON = { emails: ENTITY_ICON.email, meetings: ENTITY_ICON.meeting, knowledge: ENTITY_ICON.knowledge, people: ENTITY_ICON.person, companies: ENTITY_ICON.company, deals: ENTITY_ICON.deal }
const byWords = by => /^Raya in chat$/.test(by) ? 'Raya, from a chat' : by

// Phrases a seller might type that pick this skill: its name on a real record, and its own 'Use it ...' moment.
function askPhrases(state, sk) {
  const on = sk.on.includes('deal') ? 'deal' : 'company'
  const recs = recordsOf(state, on).slice(0, 2).map(r => on === 'deal' ? accountName(r.AccountId) || titleOf(state, on, r.Id) : titleOf(state, on, r.Id)).filter(Boolean)
  return [...new Set(recs.map(n => `${sk.name} for ${n}`))].slice(0, 2)
}

function SkillPage({ id }) {
  const { state, go, notify, send } = useStore()
  const store = useSkills()
  const sk = skillOf(store, id)
  const [tab, setTab] = useState('how'), [del, setDel] = useState(false)
  const [draft, setDraft] = useState(sk?.md || '')
  useEffect(() => { setDraft(sk?.md || '') }, [sk?.md])
  const example = useMemo(() => {
    if (!sk) return null
    const on = sk.on.includes('deal') ? 'deal' : 'company'
    const rec = recordsOf(state, on).find(r => evidenceOf(on === 'company' ? r.Id : r.AccountId).length)
    return rec ? { title: titleOf(state, on, rec.Id), ...buildResult(state, sk, on, rec.Id) } : null
  }, [sk?.id, sk?.md])
  if (!sk) return <><div className="page-hero row"><h1>Skill</h1></div><div className="skill-body"><p className="crm-none">This skill no longer exists.</p><button className="btn" onClick={() => go('/skills')}>All skills</button></div></>
  const md = readMd(sk.md), desc = descOf(sk), mine = isMine(sk), runs = runsOf(store, sk.id), week = usedThisWeek(store, sk.id)
  // The hero already says what it does (line): the strip says when, the rest of the description. Said once each.
  const when = desc.startsWith(sk.line) ? desc.slice(sk.line.length).trim() || desc : desc
  const output = md.output && md.output !== sk.line ? md.output : ''
  const auto = runs.filter(r => r.by !== 'You' && !/^(Alex|Taylor|Jordan|Ben)\b/.test(r.by)).length
  const dirty = !sk.builtIn && draft !== sk.md
  const copy = () => copySkill(store, sk, { notify, go })
  const ask = p => go('/chat/' + send(p))
  return (
    <>
      <div className="page-hero row gap8">
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/skills')}>Skills</button><Icon name="right" /><span aria-current="page">{sk.name}</span></nav>
        <MoreMenu label="More" items={[
          { label: 'Make a copy', icon: 'dup', onClick: copy },
          { label: 'Download', icon: 'down', onClick: () => download(sk) },
          ...(!sk.builtIn ? ['-', { label: 'Delete skill', icon: 'trash', danger: true, onClick: () => setDel(true) }] : []),
        ]} />
      </div>
      <div className="skill-page2">
        <div className="skill-main">
          <header className="skill-detail-hero">
            <span className="skill-detail-tile" aria-hidden="true"><Icon name={GROUP_ICON[sk.group] || 'lightbulb'} /></span>
            <div className="grow min-width-0">
              <h1 className="skill-detail-title">{sk.name}</h1>
              <p className="skill-detail-line">{sk.line}</p>
              <p className="skill-detail-facts skill-subtitle">
                <span>{sk.builtIn ? 'From Raya' : mine ? 'Made by you' : `Made by ${sk.author}`}</span>
                <span>Runs on {sk.on.map(o => ON[o].toLowerCase()).join(' and ')}</span>
                <span>About {credits(sk.credits)} a run</span>
                <span>{week ? `Used ${week} ${week === 1 ? 'time' : 'times'} this week` : 'Not used this week'}</span>
                {sk.who === 'Admins' && <span><Icon name="lock" />Admins only</span>}
              </p>
            </div>
          </header>

          <section className="skill-detail-ask" aria-labelledby="sd-ask-h">
            <h2 id="sd-ask-h"><Icon name="spark" fill />Raya uses it on its own</h2>
            <p>{when || 'Add a description so Raya knows when to use this skill.'}</p>
            {desc && <div className="skill-detail-asks"><span className="skill-detail-asks-label">Try asking</span>{askPhrases(state, sk).map(p => <button key={p} className="skill-detail-ask-button" onClick={() => ask(p)} title="Ask Raya in a new chat">“{p}”<Icon name="arrowR" /></button>)}</div>}
          </section>

          <Tabs className="skill-detail-tabs" value={tab} onChange={setTab} tabs={[{ id: 'how', label: 'How it works' }, { id: 'activity', label: 'Activity', count: runs.length || null }, { id: 'file', label: 'File' }]} />

          {tab === 'how' && <div className="skill-detail-panel">
            {md.steps.length > 0 && <section aria-labelledby="sd-steps-h"><h3 id="sd-steps-h" className="skill-detail-heading">Steps it follows</h3>
              <ol className="skill-detail-steps">{md.steps.map((s, i) => <li key={i}><span className="skill-detail-dot" aria-hidden="true">{i + 1}</span><span>{s}</span></li>)}</ol></section>}

            <section aria-labelledby="sd-get-h"><h3 id="sd-get-h" className="skill-detail-heading">What you get back <span className="skill-detail-tag">{OUTPUTS[sk.output]}</span></h3>
              {output && <p className="skill-detail-paragraph">{output}</p>}
              {example && <figure className="skill-detail-example">
                <figcaption><Icon name="file" />Example, from {example.title}</figcaption>
                {example.blocks.slice(0, 2).map((b, i) => <div key={i} className="skill-detail-example-block"><b>{b.h}</b>{b.items.slice(0, 2).map((it, j) => <p key={j}>{it.t}{it.e && <span className="skill-detail-cite"> · {it.e.kind === 'email' ? 'Email' : 'Meeting'} from {it.e.from}</span>}</p>)}</div>)}
                <span className="skill-detail-example-fade">Run it to see the full result</span>
              </figure>}
            </section>

            <div className="skill-detail-two-columns">
              <section aria-labelledby="sd-reads-h"><h3 id="sd-reads-h" className="skill-detail-heading">What it reads</h3>
                <ul className="skill-detail-list">{sk.reads.map(r => <li key={r}><Icon name={READ_ICON[r] || 'record'} />{READS[r]}</li>)}
                  {sk.knowledge.map(k => <li key={k}><Icon name="file" /><button className="link-button" onClick={() => go('/knowledge')}>{k}</button></li>)}</ul></section>
              <section aria-labelledby="sd-never-h"><h3 id="sd-never-h" className="skill-detail-heading">What it always does</h3>
                <ul className="skill-detail-list">{(md.rules.length ? md.rules : ['Cite the email or meeting behind every claim.', 'Never write to a record. Field changes go to Approvals.']).map((r, i) => <li key={i}><Icon name="shield" />{r}</li>)}</ul></section>
            </div>
            {sk.suggests && <p className="skill-detail-note"><Icon name="info" />If it finds a field to update, the change waits in Approvals with the quote it came from. Nothing is written for you.</p>}
          </div>}

          {tab === 'activity' && <div className="skill-detail-panel">
            {runs.length ? <>
              <p className="skill-detail-paragraph">{runs.length} {runs.length === 1 ? 'run' : 'runs'}{auto ? `, ${auto} of them picked by Raya or an agent on their own` : ''}.</p>
              <ul className="skill-runs skill-detail-runs">{runs.slice(0, 20).map(r => (
                <li key={r.id}><span className="skill-detail-who"><Icon name={/Raya|Manager|Prospector|Responder|Analyst|Engineer|Coordinator|Scout|Builder|Agent|Staff/.test(r.by) ? 'spark' : 'user'} /></span>
                  <span className="grow min-width-0"><b>{byWords(r.by)}</b> on {titleOf(state, r.object, r.recordId) || 'a removed record'}</span>
                  <span className="crm-meta">{rel(r.at)} · {credits(r.credits)}</span></li>))}</ul>
            </> : <div className="empty"><Icon name="history" /><h3>No runs yet</h3><p>Runs show here, whether you start them, Raya picks this skill in chat, or an agent uses it.</p></div>}
          </div>}

          {tab === 'file' && <div className="skill-detail-panel skill-file-body">
            <ul className="skill-tree" aria-label="Files">
              <li className="on"><Icon name="file" />SKILL.md</li>
              {sk.files.map(f => <li key={f.name}><Icon name="file" />{f.name}<span className="crm-meta">{f.size}</span></li>)}
            </ul>
            <div className="grow min-width-0">
              <p className="skill-detail-paragraph">The instructions as Raya reads them.{sk.builtIn ? ' Read-only: make a copy to change it.' : ''}</p>
              {sk.builtIn ? <pre className="skill-markdown" tabIndex={0} aria-label="SKILL.md, read only">{sk.md}</pre> : <>
                <textarea className="input skill-markdown edit" value={draft} onChange={e => setDraft(e.target.value)} aria-label="SKILL.md" rows={16} />
                <div className="row gap8 skill-save">{dirty && <><button className="btn primary" onClick={() => { saveSkill(sk.id, { md: draft }); notify('Skill saved.') }}>Save</button><button className="btn ghost" onClick={() => setDraft(sk.md)}>Discard</button></>}</div>
              </>}
            </div>
          </div>}
        </div>
        <div className="skill-side">
          <RunPanel key={sk.id} sk={sk} history={false} />
          {sk.builtIn ? (
            <section className="skill-side-card skill-copy-card"><Icon name="info" /><div className="grow"><b>Want to change it?</b><p className="skill-hint">Skills from Raya stay as they are. Your copy is yours to change.</p></div><button className="btn sm" onClick={copy}>Make a copy</button></section>
          ) : <ChangeIt sk={sk} />}
        </div>
      </div>
      {/* Delete asks first (8 Nov 2026, tests/modules/agents-team.test.mjs), as automations do. */}
      {del && <BlastConfirm title={`Delete ${sk.name}`} danger label="Delete skill" onClose={() => setDel(false)}
        lines={[{ text: 'Agents stop using this skill.', sub: 'Past runs stay in Activity. This cannot be undone.', tone: 'warn' }]}
        onConfirm={() => { removeSkill(sk.id); notify('Skill deleted.'); go('/skills') }} />}
    </>
  )
}

/* ---------- New skill (22 Oct 2026: UX pass, then model-invoked skills) ----------
   2 steps on 1 page. Describe: 1 box with examples, Cmd or Ctrl + Enter drafts; fewer than 4 words asks for more. Review: a white card at
   reading width with Basics (name, description), Steps (1 line each, numbered, with the 2 rules every skill keeps) and More options;
   beside it the card as it shows in Skills and 'Try a request', which says whether Raya would pick this skill for a line or another one
   (data/skills.js matchSkill, the same matcher chat and teammates use). The description is what Raya matches on, as in Claude Code.
   Save sits in a bar that stays on screen and says what is missing. Nothing is saved from the description box alone. */
const EXAMPLES = [
  'Before a renewal call, list every seat count the customer mentioned and rank expansion options in a table.',
  'After a discovery call, draft a follow-up email with the pain points and the next step.',
  'Every week, find deals with no reply in 14 days and suggest a next step for each.',
  'Before a pricing call, summarise what the buyer said about budget and who signs.',
]
const RULES = ['Cite the email or meeting behind every claim.', 'Never write to a record. Field changes go to Approvals.']
const cap = s => s.replace(/^\w/, c => c.toUpperCase())
function draftFrom(text) {
  const t = text.trim().replace(/\s+/g, ' '), low = t.toLowerCase()
  const output = /email|reply|follow-up|follow up/.test(low) ? 'email' : /table|list|rank/.test(low) ? 'table' : /update|field|fill/.test(low) ? 'fields' : 'doc'
  const on = [/compan|account|renewal/.test(low) && 'company', /deal|opportunit|pipeline/.test(low) && 'deal'].filter(Boolean)
  const lead = t.match(/^((?:before|after|when|every|each|once)\b[^,.]*),\s*(.*)$/i)
  const when = lead ? lead[1] : ''
  const body = (lead ? lead[2] : t).replace(/\.$/, '')
  const name = cap(body.split(/[.,;\n]| and /)[0].split(' ').slice(0, 4).join(' '))
  const steps = body.split(/\.\s+|,? and (?=[a-z]+ )/i).map(s => cap(s.trim().replace(/\.$/, '')) + '.').filter(s => s.length > 2)
  const description = `${cap(body)}.${when ? ` Use it ${when.replace(/^\w/, c => c.toLowerCase())}.` : ''}`
  const group = /renewal|account|compan|churn|expansion/.test(low) ? 'accounts' : /call|meeting|discovery/.test(low) ? 'meetings' : output === 'email' ? 'writing' : 'deals'
  return { name, description, steps, group, output, on: on.length ? on : ['deal'] }
}
const EMPTY_SKILL = { name: '', description: '', steps: [''], output: 'doc', on: ['deal'], suggests: true, who: 'Everyone', group: 'deals', files: [] }
const creditsOf = output => output === 'doc' ? 4 : output === 'table' ? 3 : 2
const mdOf = f => `---\nname: ${f.name.trim()}\ndescription: ${f.description.trim()}\n---\n\n# ${f.name.trim()}\n\n## Steps\n${f.steps.filter(s => s.trim()).map((s, i) => `${i + 1}. ${s.trim()}`).join('\n')}\n\n## Rules\n${RULES.map(r => '- ' + r).join('\n')}`
const wordCount = s => s.trim().split(/\s+/).filter(Boolean).length

function NewSkill() {
  const { go, notify } = useStore()
  const store = useSkills()
  const [step, setStep] = useState('describe')
  const [ask, setAsk] = useState('')
  const [short, setShort] = useState(false)
  const [drafted, setDrafted] = useState(false)
  const [f, setF] = useState(EMPTY_SKILL)
  const [mdMode, setMdMode] = useState(false)
  const [md, setMd] = useState('')
  const [tryText, setTryText] = useState('')
  const up = patch => setF(x => ({ ...x, ...patch }))
  const steps = f.steps.filter(s => s.trim())
  const missing = [!f.name.trim() && 'a name', !f.description.trim() && 'a description', !(mdMode ? md.trim() : steps.length) && 'at least 1 step', !f.on.length && 'what it runs on'].filter(Boolean)
  const ok = !missing.length
  const draft = () => {
    if (!ask.trim()) return
    if (wordCount(ask) < 4) { setShort(true); return }
    setF({ ...EMPTY_SKILL, ...draftFrom(ask) }); setDrafted(true); setMdMode(false); setStep('review')
  }
  const setStepAt = (i, v) => up({ steps: f.steps.map((s, j) => j === i ? v : s) })
  const save = () => {
    const id = slugOf(f.name, allSkills(store))
    const reads = [...new Set([...f.on.map(o => o === 'company' ? 'companies' : 'deals'), 'emails', 'meetings'])]
    addSkill({ id, name: f.name.trim(), group: f.group, line: f.description.trim().split(/(?<=\.)\s/)[0], description: f.description.trim(), builtIn: false, who: f.who, author: 'You',
      reads, output: f.output, credits: creditsOf(f.output), on: f.on, suggests: f.suggests, files: f.files, knowledge: [], md: mdMode ? md : mdOf(f) })
    notify('Skill saved. Raya can use it in chat now.'); go('/skills/' + id)
  }
  const reads = [...new Set([...f.on.map(o => o === 'company' ? 'companies' : 'deals'), 'emails', 'meetings'])]
  // Try a request: the same matcher as chat, over every skill plus this draft.
  const draftSkill = { id: '__draft', name: f.name.trim() || 'This skill', description: f.description }
  const hit = tryText.trim() ? matchSkill([...allSkills(store), draftSkill], tryText) : null
  return (
    <>
      <div className="page-hero row gap8">
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/skills')}>Skills</button><Icon name="right" /><span aria-current="page">New skill</span></nav>
      </div>
      {step === 'describe' ? (
        <div className="skill-body skill-new">
          <h1 className="record-page-title">New skill</h1>
          <p className="skill-lede">A skill is a job Raya can repeat on any deal or company, like renewal prep or a close plan. Raya picks it on its own when a request matches. Say what it should do and when.</p>
          <div className={'skill-ask' + (short ? ' warn' : '')}>
            <label className="sr-only" htmlFor="skill-ask">What should the skill do, and when?</label>
            <textarea id="skill-ask" rows={4} autoFocus value={ask} onChange={e => { setAsk(e.target.value); setShort(false) }} placeholder="Before a renewal call, list every seat count the customer mentioned…"
              aria-describedby="sk-ask-help" onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); draft() } }} />
            <div className="skill-ask-foot" data-skill-draft-actions={flags.shell && flags.pages.agents ? "" : undefined}>
              <span id="sk-ask-help" className={'crm-meta' + (short ? ' skill-warn' : '')}>{short ? 'Say a bit more: what it does, and when to use it.' : 'I draft it. You check it before anything is saved.'}</span>
              <span className="grow" />
              <kbd className="skill-kbd" aria-hidden="true">⌘ Enter</kbd>
              <button className="btn primary" disabled={!ask.trim()} onClick={draft}><Icon name="spark" />Draft skill</button>
            </div>
          </div>
          <h2 className="skill-group-heading skill-example-heading">Start from an example</h2>
          <ul className="skill-example">
            {EXAMPLES.map(x => <li key={x}><button className="skill-example-button" onClick={() => { setAsk(x); setShort(false) }}><Icon name="lightbulb" /><span>{x}</span></button></li>)}
          </ul>
          <p className="skill-alt">Know exactly what you want? <button className="link-button" onClick={() => { setDrafted(false); setF(EMPTY_SKILL); setStep('review') }}>Write it yourself</button></p>
        </div>
      ) : (
        <div className="skill-body skill-review">
          <div className="skill-review-main">
            <h1 className="record-page-title">{drafted ? 'Check the draft' : 'New skill'}</h1>
            {drafted && <div className="skill-from">
              <Icon name="spark" />
              <p className="grow min-width-0"><span className="skill-from-label">Drafted from your words</span>{ask}</p>
              <button className="btn ghost sm" onClick={() => setStep('describe')}>Edit</button>
            </div>}

            <div className="skill-card-form">
              <section className="skill-sec" aria-labelledby="sk-s1">
                <h2 id="sk-s1" className="skill-sec-heading">Basics</h2>
                <label className="skill-label" htmlFor="sk-n">Name</label>
                <input id="sk-n" className="input" value={f.name} onChange={e => up({ name: e.target.value })} placeholder="Seat count finder" />
                <label className="skill-label" htmlFor="sk-w">Description</label>
                <textarea id="sk-w" className="input" rows={3} value={f.description} onChange={e => up({ description: e.target.value })} placeholder="Lists every seat count the customer mentioned and ranks expansion options. Use it before a renewal call." />
                <p className="skill-hint">Raya reads this to decide when to use the skill, in chat and in agents. Say what it does, then when to use it, in the words your team uses.</p>
              </section>

              <section className="skill-sec" aria-labelledby="sk-s2">
                <div className="row gap8"><h2 id="sk-s2" className="skill-sec-heading grow">Steps</h2>
                  <button className="btn ghost sm" aria-pressed={mdMode} onClick={() => { if (!mdMode) setMd(mdOf(f)); setMdMode(!mdMode) }}><Icon name="code" />{mdMode ? 'Back to steps' : 'Markdown'}</button></div>
                {mdMode ? <>
                  <label className="sr-only" htmlFor="sk-i">SKILL.md</label>
                  <textarea id="sk-i" className="input skill-markdown edit" rows={12} value={md} onChange={e => setMd(e.target.value)} />
                  <p className="skill-hint">The full SKILL.md. Edits here are saved as written.</p>
                </> : <>
                  <ol className="skill-steps" id="skill-steps">
                    {f.steps.map((s, i) => (
                      <li key={i} className="skill-step">
                        <span className="skill-step-count" aria-hidden="true">{i + 1}</span>
                        <input className="input" aria-label={`Step ${i + 1}`} value={s} placeholder={i ? 'Then…' : 'Read the last 90 days of email.'} onChange={e => setStepAt(i, e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); up({ steps: [...f.steps.slice(0, i + 1), '', ...f.steps.slice(i + 1)] }) } }} />
                        {f.steps.length > 1 && <button className="icon-button sm" aria-label={`Remove step ${i + 1}`} onClick={() => up({ steps: f.steps.filter((_, j) => j !== i) })}><Icon name="x" /></button>}
                      </li>
                    ))}
                  </ol>
                  <button className="btn ghost sm skill-add" onClick={() => up({ steps: [...f.steps, ''] })}><Icon name="plus" />Add step</button>
                  <div className="skill-rules"><span className="skill-label">Every skill keeps these rules</span>
                    <ul>{RULES.map(r => <li key={r}><Icon name="lock" />{r}</li>)}</ul></div>
                </>}
                <span className="skill-label" id="sk-o-l">What it hands back</span>
                <Segmented className="skill-segment" id="sk-o" labelledBy="sk-o-l" value={f.output} onChange={k => up({ output: k })} opts={Object.entries(OUTPUTS).map(([k, v]) => ({ id: k, label: v }))} />
                <span className="skill-label" id="sk-on-l">Runs on</span>
                <div className="row gap8 wrap" role="group" aria-labelledby="sk-on-l">
                  {['deal', 'company'].map(o => <label key={o} className={'skill-check' + (f.on.includes(o) ? ' on' : '')}><input type="checkbox" checked={f.on.includes(o)} onChange={e => up({ on: e.target.checked ? [...f.on, o] : f.on.filter(x => x !== o) })} />{ON[o]}</label>)}
                </div>
              </section>

              <details className="skill-more">
                <summary><Icon name="chev" />More options<span className="crm-meta">Group, who can run it, reference files, field changes</span></summary>
                <div className="skill-two-columns">
                  <div><label className="skill-label" htmlFor="sk-g">Group in Skills</label><Select id="sk-g" aria-label="Group" className="input skill-selected" value={f.group} onChange={e => up({ group: e.target.value })}>{GROUPS.map(g => <option key={g.id} value={g.id}>{g.label}</option>)}</Select></div>
                  <div><label className="skill-label" htmlFor="sk-p">Who can run it</label><Select id="sk-p" aria-label="Who can run it" className="input skill-selected" value={f.who} onChange={e => up({ who: e.target.value })}><option value="Everyone">Everyone</option><option value="Admins">Admins</option></Select></div>
                </div>
                <span className="skill-label">Reference files</span>
                <p className="skill-hint">A playbook, a pricing sheet or a template the skill should follow.</p>
                <div className="row gap8 wrap">
                  <label className="btn"><Icon name="upload" />Attach files<input type="file" multiple hidden onChange={e => up({ files: [...f.files, ...[...e.target.files].map(x => ({ name: x.name, size: Math.max(1, Math.round(x.size / 1024)) + ' KB' }))] })} /></label>
                  {f.files.map(x => <span key={x.name} className="crm-field-pill">{x.name}<button className="icon-button sm" aria-label={'Remove ' + x.name} onClick={() => up({ files: f.files.filter(y => y.name !== x.name) })}><Icon name="x" /></button></span>)}
                </div>
                <div className="skill-toggle"><Toggle on={f.suggests} onChange={() => up({ suggests: !f.suggests })} label="Can suggest field changes" /><span><b>Can suggest field changes</b><br /><span className="crm-meta">Always through Approvals, with the quote. Never written directly.</span></span></div>
              </details>
            </div>
          </div>

          <aside className="skill-review-side" aria-label="Preview">
            <h2 className="skill-sec-heading">How it shows in Skills</h2>
            <div className="skill-card skill-preview-card">
              <span className="skill-card-top"><b>{f.name.trim() || 'Untitled skill'}</b><span className="crm-field-pill tone-info">Custom</span></span>
              <span className="skill-line">{f.description.trim().split(/(?<=\.)\s/)[0] || 'Add a description.'}</span>
              <span className="skill-facts">
                <span><Icon name="source" />{reads.map(r => READS[r]).join(', ')}</span>
                <span><Icon name="file" />{OUTPUTS[f.output]}</span>
                <span><Icon name="bolt" />About {credits(creditsOf(f.output))}</span>
                {f.who === 'Admins' && <span><Icon name="lock" />Admins</span>}
              </span>
            </div>
            <h2 className="skill-sec-heading skill-try-heading">Try a request</h2>
            <label className="sr-only" htmlFor="skill-try">A request someone might type in chat</label>
            <input id="skill-try" className="input" value={tryText} onChange={e => setTryText(e.target.value)} placeholder="Prep me for the Brightline renewal" />
            {tryText.trim() && (hit?.sk.id === '__draft'
              ? <p className="skill-try ok"><Icon name="checkCircle" />Raya would use this skill. Matched {hit.terms.slice(0, 3).map(w => `“${w}”`).join(', ') || 'its name'}.</p>
              : hit ? <p className="skill-try other"><Icon name="info" />Raya would use {hit.sk.name} instead. Add the words people use for this job to the description.</p>
              : <p className="skill-try none"><Icon name="info" />No skill matches. Add the words people use for this job to the description.</p>)}
          </aside>

          <div className="skill-savebar">
            <span className="crm-meta grow">{ok ? 'Ready. Once saved, Raya can use it in chat and in agents.' : `Add ${missing.join(', ').replace(/, ([^,]*)$/, ' and $1')} to save.`}</span>
            <button className="btn ghost" onClick={() => go('/skills')}>Cancel</button>
            <button className="btn primary" disabled={!ok} onClick={save}>Save skill</button>
          </div>
        </div>
      )}
    </>
  )
}

/* Skills inside Agents (24 Oct 2026): the library without its own page header. */
export const SkillsSection = ({ entry } = {}) => <Library query={{}} embedded entry={entry} />

export function Skills({ id, query = {} }) {
  if (id === 'new') return <NewSkill />
  if (id) return <SkillPage id={id} />
  return <Library query={query} />
}
