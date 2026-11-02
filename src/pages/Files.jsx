import { useMemo, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Empty, Modal, MoreMenu, Select } from '../components/ui'
import { SidePanel } from '../components/SidePanel'
import { PageHead } from '../components/PageHead'
import { LIBRARY_TYPES, SHARE, fileExt, fileSearchText, fileText, filesOf, libraryOf, nativeOf, shareOf, typeOf } from '../data/files'
import { accountName } from '../model'
import { rel } from '../time'
import '../styles/files.css'

/* Files (Proposed, 18 Oct 2026, after Rox Files, cdA0ywcHCrA). Since 19 Oct 2026 it lists only what you keep and share: decks,
   pages, docs and sheets (data/files.js libraryOf). Emails stay in Review, sequences and the account; run reports stay on the run.
   - Grouped by type, not folders (@ 0:26): type chips, search (@ 0:27), most recent first, grid or list.
   - Large previews on each card. A card's menu: Open, Use in chat, Share, Download (@ 0:32). Rox's Delete is left out: a file is
     where its draft or run lives, so it goes when that does.
   - Open shows the file in a side view (@ 0:28). Use in chat starts a chat about it with the store's send() (@ 0:33).
   - Share has 3 levels, only you by default (@ 0:43). Sharing is recorded here only: nothing is published.
   - Download writes a real file in the browser: CSV for a sheet, a text outline for the rest. The native format (PPTX, DOCX) is not
     built, and the side view says so. No versions are kept, so none are shown. */

export function downloadText(name, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const fileName = f => f.title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.' + fileExt(f)

// embedded: Knowledge base's Made by Raya tab (18 Oct 2026), so no page head of its own.
export function Files({ query = {}, embedded }) {
  const { state, go } = useStore()
  const all = useMemo(() => libraryOf(state), [state.drafts, state.runs, state.autofill, state.plays, state.stage, state.agents])
  const [type, setType] = useState('all'), [q, setQ] = useState(''), [view, setView] = useState('grid'), [sort, setSort] = useState('recent')
  const [sharing, setSharing] = useState(null)
  // A link to an older copy (RfpCard links each run) still opens it, though the list shows only the newest.
  const open = query.f && (all.find(f => f.id === query.f) || filesOf(state).find(f => f.id === query.f))
  const t = q.trim().toLowerCase()
  const list = all.filter(f => (type === 'all' || f.type === type) && (!t || fileSearchText(f).includes(t)))
    .sort((a, b) => sort === 'name' ? a.title.localeCompare(b.title) : 0)
  const groups = type === 'all' && view === 'grid' && sort === 'recent' ? LIBRARY_TYPES.map(ty => ({ ty, files: list.filter(f => f.type === ty.id) })).filter(g => g.files.length) : [{ ty: null, files: list }]
  const openFile = f => go('/knowledge?tab=made&f=' + encodeURIComponent(f.id))
  return (
    <>
      {!embedded && <PageHead title="Files" hero desc={state.stage === 'new' ? 'What your teammates make lands here.' : 'What your teammates make lands here. Sample data.'} />}
      <div className={embedded ? '' : 'page-body'}>
        <div className="files-tools">
          {/* Type is a dropdown (18 Oct 2026): 6 chips wrapped to 2 rows on a laptop. */}
          <Select prefix="Type" aria-label="Type" value={type} onChange={e => setType(e.target.value)}>
            {[{ id: 'all', label: 'All' }, ...LIBRARY_TYPES].map(ty => <option key={ty.id} value={ty.id}>{`${ty.label} (${ty.id === 'all' ? all.length : all.filter(f => f.type === ty.id).length})`}</option>)}
          </Select>
          <div className="row gap8 files-right">
            <label className="search files-search"><Icon name="search" /><input value={q} placeholder="Search files" aria-label="Search files" onChange={e => setQ(e.target.value)} /></label>
            <Select prefix="Sort" aria-label="Sort files" value={sort} onChange={e => setSort(e.target.value)}><option value="recent">Most recent</option><option value="name">Name</option></Select>
            <div className="seg sm" role="group" aria-label="View">
              <button className={view === 'grid' ? 'on' : ''} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Grid</button>
              <button className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
            </div>
          </div>
        </div>
        {!all.length ? <Empty icon="file" title="Nothing to share yet" body="Decks, pages, docs and sheets your teammates make land here." show>
            <button className="btn primary" onClick={() => go('/home')}>Ask Raya</button></Empty>
          : !list.length ? <Empty icon="search" title="No match" />
          : view === 'list' ? (
            <div className="card files-list" role="list">
              {list.map(f => <FileRow key={f.id} f={f} onOpen={() => openFile(f)} onShare={() => setSharing(f)} />)}
            </div>
          ) : groups.map(g => (
            <section key={g.ty?.id || 'all'} className="files-group" aria-label={g.ty?.label || 'Files'}>
              {g.ty && <h2 className="files-heading"><Icon name={g.ty.icon} />{g.ty.label}<span className="faint">{g.files.length}</span></h2>}
              <div className="files-grid">{g.files.map(f => <FileCard key={f.id} f={f} onOpen={() => openFile(f)} onShare={() => setSharing(f)} />)}</div>
            </section>
          ))}
      </div>
      {open && <FileView f={open} onClose={() => go('/knowledge?tab=made')} onShare={() => setSharing(open)} />}
      {sharing && <ShareModal f={sharing} onClose={() => setSharing(null)} />}
    </>
  )
}

// Use in chat (@ 0:33): a new chat that names the file, so the reply is about it.
function chatAbout(send, go, f) {
  const id = send(`About the file "${f.title}": what should I do next with it?`)
  go('/chat/' + id)
}
function fileMenu({ f, state, send, go, onOpen, onShare }) {
  return [
    { label: 'Open', icon: 'link', onClick: onOpen },
    { label: 'Use in chat', icon: 'chat', onClick: () => chatAbout(send, go, f) },
    { label: 'Share', icon: SHARE.find(s => s.id === shareOf(state, f.id)).icon, sub: SHARE.find(s => s.id === shareOf(state, f.id)).label, onClick: onShare },
    { label: 'Download', icon: 'down', sub: fileExt(f).toUpperCase(), onClick: () => downloadText(fileName(f), fileText(f), f.type === 'sheet' ? 'text/csv' : 'text/plain') },
  ]
}
const Access = ({ state, f }) => { const s = SHARE.find(x => x.id === shareOf(state, f.id)); return <Icon name={s.icon} title={s.label} className="files-access" /> }
const Meta = ({ f }) => <small className="muted truncate">{[f.by, rel(f.createdAt), f.whatId && accountName(f.whatId), f.state, f.times > 1 && `Made ${f.times} times`].filter(Boolean).join(' · ')}</small>

function FileCard({ f, onOpen, onShare }) {
  const { state, send, go } = useStore()
  const ty = typeOf(f.type)
  return (
    <article className="files-card">
      <button className="files-preview-button" onClick={onOpen} aria-label={`Open ${f.title}`}><Preview f={f} small /></button>
      <div className="files-caption">
        <span className={'files-icon tone-' + ty.tone}><Icon name={ty.icon} /></span>
        <div className="grow min-width-0"><b className="truncate files-title">{f.title}</b><Meta f={f} /></div>
        <Access state={state} f={f} />
        <MoreMenu label={`${f.title}: more actions`} size="sm" items={fileMenu({ f, state, send, go, onOpen, onShare })} />
      </div>
    </article>
  )
}
function FileRow({ f, onOpen, onShare }) {
  const { state, send, go } = useStore()
  const ty = typeOf(f.type)
  return (
    <div className="files-row" role="listitem">
      <span className={'files-icon tone-' + ty.tone}><Icon name={ty.icon} /></span>
      <button className="link-button grow min-width-0 files-row-text" onClick={onOpen}><b className="truncate">{f.title}</b><Meta f={f} /></button>
      <span className={'files-pill tone-' + ty.tone}>{ty.label}</span>
      <Access state={state} f={f} />
      <MoreMenu label={`${f.title}: more actions`} size="sm" items={fileMenu({ f, state, send, go, onOpen, onShare })} />
    </div>
  )
}

/* The preview, by type. small: the card's thumbnail (first slide, first rows). */
function Preview({ f, small }) {
  const p = f.preview
  if (f.type === 'deck') return <div className={'files-deck' + (small ? ' sm' : '')}>{(small ? p.slides.slice(0, 1) : p.slides).map((s, i) => (
    <div key={i} className="files-slide"><small>{s.eyebrow}</small><b>{s.title}</b><span>{s.sub}</span>{!small && <i className="files-slide-count">{i + 1}</i>}</div>
  ))}</div>
  if (f.type === 'sheet') return <div className={'files-sheet' + (small ? ' sm' : '')}><table><thead><tr>{p.head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{(small ? p.rows.slice(0, 4) : p.rows).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
  if (f.type === 'email') return <div className={'files-email' + (small ? ' sm' : '')}><small className="muted truncate">To: {p.to}</small><b className="truncate">{p.subject}</b><p>{p.body}</p></div>
  if (f.type === 'site') return <div className={'files-site' + (small ? ' sm' : '')}><div className="files-site-bar"><i /><i /><i /></div><b>{p.hero}</b>{p.sections.map(s => <span key={s}>{s}</span>)}</div>
  // The card caption already names the file, so the small preview starts at the body (19 Oct 2026).
  return <div className={'files-doc' + (small ? ' sm' : '')}>{!small && <b>{f.title}</b>}{p.sections
    ? p.sections.map(x => <p key={x.h}><b className="files-doc-heading">{x.h}</b>{x.p}</p>)
    : p.paras.map((x, i) => <p key={i}>{x}</p>)}</div>
}

function FileView({ f, onClose, onShare }) {
  const { state, send, go } = useStore()
  const ty = typeOf(f.type), ext = fileExt(f)
  return (
    <SidePanel title={f.title} onClose={onClose} size="large"
      head={onShare && <button className="btn sm" onClick={onShare}><Icon name={SHARE.find(s => s.id === shareOf(state, f.id)).icon} />Share</button>}
      foot={f.type === 'email' ? <>
        {/* An email is decided, not downloaded (19 Oct 2026): a pending draft's next step is Review. */}
        {f.status === 'pending' && <button className="btn primary" onClick={() => go('/review')}><Icon name="checklist" />Open Review</button>}
        <button className="btn" onClick={() => chatAbout(send, go, f)}><Icon name="chat" />Use in chat</button>
      </> : <>
        <button className="btn primary" onClick={() => downloadText(fileName(f), fileText(f), f.type === 'sheet' ? 'text/csv' : 'text/plain')}><Icon name="down" />Download {ext.toUpperCase()}</button>
        {f.to && <button className="btn" onClick={() => go(f.to)}><Icon name="checklist" />Open review</button>}
        <button className="btn" onClick={() => chatAbout(send, go, f)}><Icon name="chat" />Use in chat</button>
        {nativeOf[f.type] !== ext.toUpperCase() && <small className="muted files-note">{nativeOf[f.type]} export is not built. This downloads a {ext.toUpperCase()} outline.</small>}
      </>}>
      <div className="row gap8 wrap files-view-meta"><span className={'files-pill tone-' + ty.tone}>{ty.label}</span><Meta f={f} /></div>
      <Preview f={f} />
    </SidePanel>
  )
}

/* Share (@ 0:43): 1 choice of 3, Copy link, Done. The pick saves at once (state.fileShare). Nothing is published from the prototype. */
function ShareModal({ f, onClose }) {
  const { state, dispatch, notify } = useStore()
  const cur = shareOf(state, f.id)
  const pick = id => dispatch({ type: 'set', key: 'fileShare', value: { ...(state.fileShare || {}), [f.id]: id } })
  const copy = () => { try { navigator.clipboard?.writeText(window.location.origin + window.location.pathname + '#/knowledge?tab=made&f=' + encodeURIComponent(f.id)) } catch {} notify(cur === 'private' ? 'Link copied. Only you can open it.' : 'Link copied.') }
  return (
    <Modal title={`Share "${f.title}"`} onClose={onClose} size="small" foot={<><button className="btn" onClick={copy}><Icon name="chain" />Copy link</button><span className="grow" /><button className="btn primary" onClick={onClose}>Done</button></>}>
      <p className="muted small">Choose who can open this file. The prototype records the choice and publishes nothing.</p>
      <div className="files-share" role="radiogroup" aria-label="Access">
        {SHARE.map(s => (
          <button key={s.id} role="radio" aria-checked={cur === s.id} className={'files-share-row' + (cur === s.id ? ' on' : '')} onClick={() => pick(s.id)}>
            <Icon name={s.icon} /><span className="grow"><b>{s.label}</b><small className="muted">{s.sub}</small></span>{cur === s.id && <Icon name="check" />}
          </button>
        ))}
      </div>
    </Modal>
  )
}
