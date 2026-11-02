/* Knowledge base > Docs (19 Oct 2026). Add docs (upload, drag and drop, or paste text), find them (search, category), open one to read
   its pages, and choose whether Raya answers from it. Your docs can be renamed, re-filed and removed. Sample docs can be switched off
   and re-filed, not removed. Files are read in this browser only (uploads.js); nothing is sent anywhere. Rules in knowledge.js. */
import { useRef, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Empty, Menu, Modal, Select, Toggle } from './ui'
import DataTable from './DataTable'
import { CATEGORIES, categoryOf, docFromText, docFromUpload, docOf, isMine, knowledgeOf, readableDoc, userDocs } from '../knowledge'
import { autofillOf, isIndexed } from '../data/autofill'
import { MAX_BYTES, MAX_FILES, fmtSize, readUpload } from '../uploads'
import { rel } from '../time'
import '../styles/knowledge.css'

const plural = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`
const statusOf = (state, d) => !readableDoc(d) ? ["Can't read yet", 'paused'] : isIndexed(state, d.id) ? ['Raya answers from it', 'running'] : ['Off', '']

export default function KnowledgeDocs() {
  const { state, dispatch, notify } = useStore()
  const [q, setQ] = useState(''), [cat, setCat] = useState('')
  const [open, setOpen] = useState(null), [pasting, setPasting] = useState(false), [over, setOver] = useState(false)
  const fileRef = useRef()
  // Your docs first, newest first, then the sample docs.
  const all = [...userDocs(state)].sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || '')).concat(knowledgeOf(state).filter(d => !isMine(state, d.id)))
  const t = q.trim().toLowerCase()
  const rows = all.filter(d => (!cat || categoryOf(state, d) === cat) && (!t || (d.name + ' ' + (d.pages || []).map(p => p.title + ' ' + p.text).join(' ')).toLowerCase().includes(t)))
  const add = async files => {
    const list = [...files].slice(0, MAX_FILES)
    if (!list.length) return
    const read = await Promise.all(list.map(readUpload))
    const docs = read.map(f => docFromUpload(state, f, cat || 'Other'))
    dispatch({ type: 'kbAdd', docs })
    const ok = docs.filter(readableDoc).length, bad = docs.length - ok
    notify([ok && `${plural(ok, 'doc')} added. Raya answers from ${ok === 1 ? 'it' : 'them'}.`, bad && `${plural(bad, 'file')} can't be read yet.`, files.length > MAX_FILES && `Only the first ${MAX_FILES} were added.`].filter(Boolean).join(' '))
  }
  const flip = d => { if (!readableDoc(d)) return; const on = !isIndexed(state, d.id); const af = autofillOf(state); dispatch({ type: 'set', key: 'autofill', value: { ...af, index: { ...af.index, [d.id]: on } } }); notify(on ? `Raya answers from ${d.name}.` : `Raya no longer answers from ${d.name}.`) }
  const drop = e => { e.preventDefault(); setOver(false); if (e.dataTransfer?.files?.length) add(e.dataTransfer.files) }
  return (
    <section className={'card knowledge-docs' + (over ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false) }} onDrop={drop}>
      <input ref={fileRef} type="file" multiple hidden onChange={e => { add(e.target.files); e.target.value = '' }} />
      <div className="row gap8 wrap knowledge-docs-bar">
        <label className="search row gap6 grow"><Icon name="search" /><input value={q} placeholder="Search docs" aria-label="Search docs" onChange={e => setQ(e.target.value)} /></label>
        <Select className="pill-select" aria-label="Category" value={cat} onChange={e => setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</Select>
        <Menu align="right" width={240} items={[
          { label: 'Upload files', icon: 'up', sub: `Up to ${MAX_FILES} at a time, ${fmtSize(MAX_BYTES)} each`, onClick: () => fileRef.current?.click() },
          { label: 'Paste text', icon: 'edit', sub: 'Write or paste a doc', onClick: () => setPasting(true) },
        ]} trigger={({ toggle, open: o }) => <button className="btn primary" aria-haspopup="menu" aria-expanded={o} onClick={toggle}><Icon name="plus" />Add doc</button>} />
      </div>
      {over && <div className="knowledge-docs-drop" aria-hidden="true"><Icon name="up" />Drop files to add them</div>}
      {rows.length ? <DataTable id="kb-docs" rows={rows} rowKey={d => d.id} onRow={d => setOpen(d.id)} exportName="knowledge-docs"
        first={{ k: 'name', label: 'Doc', icon: 'file', w: 280, sort: d => d.name.toLowerCase(), cell: d => <span className="dstack min-width-0"><b className="truncate">{d.name}</b><small className="muted truncate">{d.app} · {readableDoc(d) ? plural(d.pages.length, 'page') : d.ext ? d.ext.toUpperCase() : 'File'}</small></span> }}
        columns={[
          { k: 'cat', label: 'Category', icon: 'flag', w: 150, sort: d => categoryOf(state, d), cell: d => <span className="chip">{categoryOf(state, d)}</span> },
          { k: 'status', label: 'Status', icon: 'checkCircle', w: 190, sort: d => statusOf(state, d)[0], cell: d => { const [l, c] = statusOf(state, d); return <span className={'status ' + c}>{l}</span> } },
          { k: 'added', label: 'Added', icon: 'clock', w: 120, sort: d => d.addedAt || '', cell: d => <span className="muted small">{d.addedAt ? rel(d.addedAt) : 'Sample'}</span> },
        ]} defaultCols={['cat', 'status', 'added']}
        actions={d => <Toggle on={readableDoc(d) && isIndexed(state, d.id)} label={`Raya answers from ${d.name}`} onChange={() => flip(d)} />} />
        : all.length && (t || cat) ? <p className="muted small mt12">No doc matches. <button className="link-button" onClick={() => { setQ(''); setCat('') }}>Clear filters</button></p>
        : <Empty icon="file" title="No docs yet" body="Add product docs, security answers and playbooks. Raya answers from them and cites the page."><button className="btn primary" onClick={() => fileRef.current?.click()}><Icon name="up" />Upload files</button></Empty>}
      {open && docOf(state, open) && <DocPanel d={docOf(state, open)} onClose={() => setOpen(null)} onFlip={flip} />}
      {pasting && <PasteDoc cat={cat} onClose={() => setPasting(false)} />}
    </section>
  )
}

function DocPanel({ d, onClose, onFlip }) {
  const { state, dispatch, go, notify } = useStore()
  const mine = isMine(state, d.id), [name, setName] = useState(d.name), [sure, setSure] = useState(false)
  const ask = () => { try { sessionStorage.setItem("raya_hero_prompt", `What does the ${d.name} doc say about `) } catch {} onClose(); go('/home') }
  const rename = () => { if (name.trim() && name.trim() !== d.name) { dispatch({ type: 'kbUpdate', id: d.id, patch: { name: name.trim() } }); notify('Renamed') } }
  return (
    <Modal title={d.name} onClose={onClose} size="large" foot={<>
      {mine && (sure ? <><span className="small admin-warn">Remove {d.name}? Raya stops answering from it.</span><button className="btn danger fill sm" onClick={() => { dispatch({ type: 'kbRemove', id: d.id }); notify(`${d.name} removed`); onClose() }}>Remove</button><button className="btn sm" onClick={() => setSure(false)}>Keep</button></>
        : <button className="btn sm" onClick={() => setSure(true)}><Icon name="trash" />Remove</button>)}
      <span className="grow" />
      <button className="btn primary" disabled={!readableDoc(d) || !isIndexed(state, d.id)} title={!readableDoc(d) ? "Raya can't read this file yet" : !isIndexed(state, d.id) ? 'Turn on answers first' : undefined} onClick={ask}><Icon name="chat" />Ask about this doc</button></>}>
      <div className="stack16">
        {mine && <label className="stack8"><b className="small">Name</b><input className="input" value={name} aria-label="Doc name" onChange={e => setName(e.target.value)} onBlur={rename} /></label>}
        <div className="row gap12 wrap">
          <label className="row gap8 small"><span className="muted">Category</span>
            <Select className="pill-select" aria-label="Doc category" value={categoryOf(state, d)} onChange={e => { dispatch({ type: 'kbUpdate', id: d.id, patch: { category: e.target.value } }); notify('Category saved') }}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</Select></label>
          <span className="grow" />
          {readableDoc(d) && <span className="row gap8 small"><Toggle on={isIndexed(state, d.id)} label={`Raya answers from ${d.name}`} onChange={() => onFlip(d)} />Raya answers from it</span>}
        </div>
        <p className="small muted">{d.app}{d.size ? ` · ${fmtSize(d.size)}` : ''}{d.addedAt ? ` · added ${rel(d.addedAt)}` : ' · sample doc'}</p>
        {d.note && <p className="small admin-warn row top gap6"><Icon name="warn" />{d.note}</p>}
        {readableDoc(d) && <ol className="knowledge-docs-pages">{d.pages.map(p => <li key={p.n}><b className="small">Page {p.n}. {p.title}</b><p className="small mt4">{p.text.length > 600 ? p.text.slice(0, 600) + '…' : p.text}</p></li>)}</ol>}
      </div>
    </Modal>
  )
}

function PasteDoc({ cat, onClose }) {
  const { state, dispatch, notify } = useStore()
  const [name, setName] = useState(''), [text, setText] = useState(''), [category, setCategory] = useState(cat || 'Other')
  const save = () => { const d = docFromText(state, name, text, category); dispatch({ type: 'kbAdd', docs: [d] }); notify(`${d.name} added. Raya answers from it.`); onClose() }
  return (
    <Modal title="Paste text" onClose={onClose} size="large" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!text.trim()} onClick={save}>Add doc</button></>}>
      <div className="stack16">
        <div className="row gap12 wrap"><label className="stack8 grow"><b className="small">Name</b><input className="input" value={name} placeholder="Pricing FAQ" aria-label="Doc name" onChange={e => setName(e.target.value)} /></label>
          <label className="stack8"><b className="small">Category</b><Select aria-label="Doc category" value={category} onChange={e => setCategory(e.target.value)}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</Select></label></div>
        <label className="stack8"><b className="small">Text</b><textarea className="input" rows={10} value={text} placeholder={'# Heading\nEach heading starts a new page Raya can cite.'} aria-label="Doc text" onChange={e => setText(e.target.value)} /></label>
      </div>
    </Modal>
  )
}
