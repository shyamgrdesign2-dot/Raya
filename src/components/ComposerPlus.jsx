import { useMemo, useState } from 'react'
import { threadShell } from '@/app/flags'
import Icon from '../icons'
import { Icon as RayaIcon } from './icons/index'
import { useStore } from '../store'
import { Menu, Modal } from './ui'
import { fmtSize } from '../uploads'
import { SAMPLE_FILES, SEED_PROMPTS, SKILLS, fillPrompt, placeholdersOf, titleOf } from '../data/prompts'

/* The composer's "+" (Proposed, 18 Oct 2026, after Rox's composer: "+" opens Add file(s), Saved prompts and Skills, QcB8AyMTFzg @ 12.75s).
   - Add files: a simulated picker of sample files. Picked files show as chips on the composer. Raya does not read them yet, and says so.
   - Saved prompts (@ 13.00s, hover tools @ 13.50s): a library with search, New prompt, and edit and delete on hover. A prompt with
     [placeholders] asks for each part first, then lands in the composer. Nothing sends until the user presses Send.
     Save current prompt keeps what is typed. The library lives in state.savedPrompts (seeded from data/prompts.js SEED_PROMPTS).
   - Skills: what Raya can do now, each putting its prompt in the composer.
   Slash commands and @mentions are untouched: they live in the Composer itself (ui.jsx). */

const promptsOf = s => Array.isArray(s.savedPrompts) ? s.savedPrompts : SEED_PROMPTS

export function PlusMenu({ text, onInsert, files, onFiles, onUpload, full, tabIndex, bare }) {
  const [open, setOpen] = useState(null) // 'files' | 'prompts' | 'skills' | 'save'
  const [fill, setFill] = useState(null) // a skill with [parts] to fill first
  const items = [
    // Upload (18 Oct 2026): real files from the computer, read in the browser. Sample files stay for demos.
    ...(onUpload ? [{ label: full ? 'Upload (5 files max)' : 'Upload from computer', icon: 'up', sub: 'Or drop or paste files here', onClick: () => { if (!full) onUpload() } }] : []),
    { label: 'Sample files', icon: 'file', onClick: () => setOpen('files') },
    { label: 'Saved prompts', icon: 'spark', onClick: () => setOpen('prompts') },
    { label: 'Skills', icon: 'lightbulb', onClick: () => setOpen('skills') },
    ...(text.trim() ? ['-', { label: 'Save current prompt', icon: 'plus', onClick: () => setOpen('save') }] : []),
  ]
  const close = () => setOpen(null)
  const insert = t => { close(); onInsert(t) }
  return (
    <>
      <Menu align="right up" width={220} items={items}
        trigger={({ open: on, toggle }) => <button type="button" className={bare ? undefined : 'icon-button composer-plus-plus'} data-composer-plus={bare ? '' : undefined} aria-label="Add context" title={bare ? 'Attach files, saved prompts or skills' : 'Add files, saved prompts or skills'} aria-haspopup="menu" aria-expanded={on} tabIndex={tabIndex} onClick={toggle}><RayaIcon name="composerPlus" size="sm" /></button>} />
      {open === 'files' && <FilePicker have={files} onAdd={f => { onFiles([...files, ...f.filter(x => !files.some(y => y.id === x.id))]); close() }} onClose={close} />}
      {open === 'prompts' && <SavedPrompts onUse={insert} onClose={close} />}
      {open === 'skills' && !fill && <Skills onUse={k => placeholdersOf(k.text).length ? setFill({ id: k.id, title: k.title, text: k.text }) : insert(k.text)} onClose={close} />}
      {open === 'skills' && fill && <FillPrompt p={fill} onUse={t => { setFill(null); insert(t) }} onBack={() => setFill(null)} onClose={() => { setFill(null); close() }} />}
      {open === 'save' && <PromptEdit init={{ title: titleOf(text), text }} onClose={close} />}
    </>
  )
}

/* Chips for the picked files, above the composer's text. */
export function FileChips({ files, onRemove }) {
  if (!files.length) return null
  /* Thread shell (fifth session, client: "like Claude, a horizontal scroll"): a strip of small file tiles that scrolls sideways.
     Each tile: the type as a badge, the name on up to 2 lines, the size, and × on hover or focus. No "Raya reads…" note; only a
     real problem shows, as one line under the strip. */
  if (threadShell) {
    const bad = files.find(f => f.error)
    return <div data-tc-files="">
      <ul data-tc-files-strip="" aria-label={`${files.length} attached ${files.length === 1 ? 'file' : 'files'}`}>
        {files.map(f => <li key={f.id} data-tc-file="" data-bad={f.error ? '' : undefined} title={f.error || f.name}>
          <span data-tc-file-name="">{f.name.replace(/\.[^.]+$/, '')}</span>
          <span data-tc-file-meta=""><b data-tc-file-ext="">{(f.name.match(/\.([^.]+)$/)?.[1] || 'file').slice(0, 4).toUpperCase()}</b>
            {typeof f.size === 'number' && <small>{fmtSize(f.size)}</small>}</span>
          <button type="button" data-tc-file-remove="" aria-label={'Remove ' + f.name} onClick={() => onRemove(f.id)}><Icon name="x" /></button>
        </li>)}
      </ul>
      {bad && <small data-tc-files-error="" role="alert">{bad.error}</small>}
    </div>
  }
  return (
    <div className="composer-plus-files">
      {files.map(f => <span key={f.id} className={'composer-plus-file' + (f.error ? ' bad' : '')} title={f.error || (f.readable ? 'Raya reads this file' : 'Name and size only')}><Icon name={f.error ? 'warn' : 'file'} /><span className="truncate">{f.name}</span>{typeof f.size === 'number' && <small className="faint">{fmtSize(f.size)}</small>}<button type="button" className="icon-button sm" aria-label={'Remove ' + f.name} onClick={() => onRemove(f.id)}><Icon name="x" /></button></span>)}
      <small className="faint composer-plus-note">{files.some(f => f.error) ? files.find(f => f.error).error : 'Read in your browser. Raya reads text, CSV, Markdown and JSON. Other files: name and size only.'}</small>
    </div>
  )
}

function FilePicker({ have, onAdd, onClose }) {
  const [sel, setSel] = useState([])
  const flip = id => setSel(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id])
  return (
    <Modal title="Add files" onClose={onClose} size="small"
      foot={<><span className="faint small grow">Sample files. Uploading is simulated.</span><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!sel.length} onClick={() => onAdd(SAMPLE_FILES.filter(f => sel.includes(f.id)))}>Add{sel.length ? ' ' + sel.length : ''}</button></>}>
      <div className="composer-plus-list">
        {SAMPLE_FILES.map(f => { const on = sel.includes(f.id), had = have.some(x => x.id === f.id); return (
          <label key={f.id} className={'composer-plus-row' + (had ? ' off' : '')}>
            <input type="checkbox" checked={on || had} disabled={had} onChange={() => flip(f.id)} />
            <Icon name="file" className="muted" />
            <span className="grow min-width-0"><b className="truncate">{f.name}</b><small className="muted">{f.from} · {f.size}{had ? ' · Added' : ''}</small></span>
          </label>
        ) })}
      </div>
    </Modal>
  )
}

/* The library. A card: title and a 3-line preview. Hover or focus shows edit and delete. A click uses it. */
export function SavedPrompts({ onUse, onClose }) {
  const { state, dispatch, notify } = useStore()
  const list = promptsOf(state)
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState(null) // a prompt, or {} for a new one
  const [fill, setFill] = useState(null)
  const ql = q.trim().toLowerCase()
  const shown = list.filter(p => !ql || (p.title + ' ' + p.text).toLowerCase().includes(ql))
  const use = p => placeholdersOf(p.text).length ? setFill(p) : onUse(p.text)
  const remove = p => {
    const before = list
    dispatch({ type: 'set', key: 'savedPrompts', value: list.filter(x => x.id !== p.id) })
    notify(`Deleted ${p.title}`, { label: 'Undo', onClick: () => dispatch({ type: 'set', key: 'savedPrompts', value: before }) })
  }
  if (edit) return <PromptEdit init={edit} onClose={() => setEdit(null)} />
  if (fill) return <FillPrompt p={fill} onUse={onUse} onBack={() => setFill(null)} onClose={onClose} />
  return (
    <Modal title={<h3 className="row gap8"><Icon name="spark" />Saved prompts</h3>} label="Saved prompts" onClose={onClose} size="large">
      <div className="row gap8 composer-plus-tools">
        <label className="search grow"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search prompts" aria-label="Search prompts" /></label>
        <button className="btn" onClick={() => setEdit({})}><Icon name="plus" />New prompt</button>
      </div>
      {shown.length ? <div className="composer-plus-grid">{shown.map(p => (
        <div key={p.id} className="composer-plus-card">
          <button type="button" className="composer-plus-use" onClick={() => use(p)} title={p.text}>
            <span className="row top gap6"><Icon name="spark" className="muted" /><b>{p.title}</b></span>
            <span className="composer-plus-preview">{p.text}</span>
          </button>
          <span className="composer-plus-hover">
            <button type="button" className="icon-button sm" aria-label={'Edit ' + p.title} title="Edit" onClick={() => setEdit(p)}><Icon name="edit" /></button>
            <button type="button" className="icon-button sm composer-plus-delete" aria-label={'Delete ' + p.title} title="Delete" onClick={() => remove(p)}><Icon name="trash" /></button>
          </span>
        </div>
      ))}</div> : <p className="muted mt12">{list.length ? `No prompts match “${q.trim()}”.` : 'No saved prompts yet.'}</p>}
      <small className="faint mt12 block">Put [square brackets] around the parts you change each time. Raya asks for them before the prompt goes in the composer.</small>
    </Modal>
  )
}

/* Fill each [part], see the prompt, then put it in the composer. */
export function FillPrompt({ p, onUse, onBack, onClose }) {
  const keys = placeholdersOf(p.text)
  const [vals, setVals] = useState({})
  const ready = keys.every(k => (vals[k] || '').trim())
  const out = fillPrompt(p.text, vals)
  return (
    <Modal title={p.title} onClose={onClose} size="medium"
      foot={<><button className="btn" onClick={onBack}>Back</button><span className="grow" /><button className="btn primary" disabled={!ready} onClick={() => onUse(out)}>Use prompt</button></>}>
      <div className="stack16">
        {keys.map((k, i) => (
          <label key={k} className="draft-field"><span className="small muted">{k}</span>
            <input className="input" autoFocus={i === 0} value={vals[k] || ''} onChange={e => setVals(v => ({ ...v, [k]: e.target.value }))} onKeyDown={e => { if (e.key === 'Enter' && ready) onUse(out) }} /></label>
        ))}
        <div className="quote"><small className="muted block">Goes in the composer as</small><p className="mt8">{out}</p></div>
      </div>
    </Modal>
  )
}

/* New or edited prompt. Saving replaces the seed library with the user's own copy. */
function PromptEdit({ init, onClose }) {
  const { state, dispatch, notify, newId } = useStore()
  const [title, setTitle] = useState(init.title || '')
  const [text, setText] = useState(init.text || '')
  const ok = title.trim() && text.trim()
  const save = () => {
    const list = promptsOf(state), p = { id: init.id || newId('spr'), title: title.trim(), text: text.trim() }
    dispatch({ type: 'set', key: 'savedPrompts', value: init.id && list.some(x => x.id === init.id) ? list.map(x => x.id === init.id ? p : x) : [p, ...list] })
    notify(init.id ? 'Prompt saved' : `Saved ${p.title}`)
    onClose()
  }
  const parts = useMemo(() => placeholdersOf(text), [text])
  return (
    <Modal title={init.id ? 'Edit prompt' : 'New prompt'} onClose={onClose} size="medium"
      foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!ok} onClick={save}>Save</button></>}>
      <div className="stack16">
        <label className="draft-field"><span className="small muted">Name</span><input className="input" value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label className="draft-field"><span className="small muted">Prompt</span><textarea className="input draft-edit" rows={5} value={text} onChange={e => setText(e.target.value)} /></label>
        <small className="muted">{parts.length ? `You fill in: ${parts.join(', ')}.` : 'Tip: put [square brackets] around the parts you change each time.'}</small>
      </div>
    </Modal>
  )
}

export function Skills({ onUse, onClose }) {
  return (
    <Modal title={<h3 className="row gap8"><Icon name="lightbulb" />Skills</h3>} label="Skills" onClose={onClose} size="medium">
      <p className="muted small">What Raya can do now. Pick one and its prompt goes in the composer.</p>
      <div className="composer-plus-list mt8">{SKILLS.map(k => (
        <button key={k.id} type="button" className="composer-plus-row cp-skill" onClick={() => onUse(k)}>
          <span className="home-setup-icon"><Icon name={k.icon} /></span>
          <span className="grow min-width-0"><b className="truncate">{k.title}</b><small className="muted">{k.line}</small></span>
          <Icon name="right" className="faint" />
        </button>
      ))}</div>
    </Modal>
  )
}
