import { useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'
import { useStore } from '@/store'
import { OBJECTS, OBJECT_OF, titleOf } from '@/crm'
import { useDictation } from '@/components/ui'
import { MAX_FILES, fileMeta, readUpload } from '@/uploads'
import './ask-dock.css'

/* Ask Raya dock (user, 8 Dec 2026: "keep Raya as a chat input box", after the original prototype's ask pill, instead of a top-bar
   button). A short liquid-glass pill at the bottom of every page that has no ask box of its own. The mic dictates; once there is text
   it turns into Send. The hint fits the page, so the box suggests what Raya can do here. Sending opens the Ask Raya panel with the ask
   and the record on screen as its context. Focus widens the pill. Hidden while the panel is open. */

const HINTS = {
  pipeline: 'Ask about your deals, like which are at risk',
  accounts: { companies: 'Ask about your companies, like who looks like a win', people: 'Ask about your contacts, like who went quiet', leads: 'Ask about your leads, like which to call first' },
  events: 'Ask about an event, like who to follow up',
  agents: 'Ask an agent to do a job',
  automations: 'Describe an automation, like when a meeting ends, draft the recap',
  knowledge: 'Ask what your files say',
  artifacts: 'Ask Raya to build a report or dashboard',
  apps: 'Ask Raya to build a report or dashboard',
  projects: 'Ask Raya to start a project for a goal or an account',
  events: 'Ask who to meet at your next event',
  inbox: 'Ask what needs you first',
  connectors: 'Ask what to connect next',
  threads: 'Start a new question',
  chats: 'Start a new question',
  meetings: 'Ask Raya to prep your next meeting',
}

function recordContext(state, route) {
  const [p0, p1, p2] = route.parts
  const rec = (object, id) => { const label = titleOf(state, object, id); return label ? { label, icon: OBJECTS[object].icon, path: route.path } : null }
  if (p0 === 'crm' && OBJECT_OF[p1] && p2) return rec(OBJECT_OF[p1], p2)
  if (p0 === 'accounts' && p1) return rec('company', p1)
  return null
}

function hintFor(route, ctx) {
  if (ctx) return `Ask about ${ctx.label}`
  const hint = HINTS[route.parts[0]]
  if (hint && typeof hint === 'object') return hint[route.query?.tab] || hint.companies
  return hint || 'Ask Raya anything'
}

export function AskDock() {
  const { state, route, send, dispatch } = useStore()
  const [value, setValue] = useState('')
  const [files, setFiles] = useState([])
  const box = useRef(null)
  const fileIn = useRef(null)
  const { mic, dictate } = useDictation(value, setValue, () => box.current?.focus())
  if (state.sideChat) return null
  const ctx = recordContext(state, route)
  const ready = files.filter(f => !f.error)
  const hasText = value.trim().length > 0 || ready.length > 0
  const listening = mic === 'on'
  // Attach (user, 8 Dec 2026, after the live build's ask bar): + picks files from the computer, read in the browser like the home
  // composer (uploads.js, at most MAX_FILES). They ride along with the ask; a file alone sends "Look at <file>".
  const addFiles = async list => {
    const picked = [...(list || [])]
    if (!picked.length) return
    const read = await Promise.all(picked.slice(0, Math.max(0, MAX_FILES - files.length)).map(readUpload))
    setFiles(current => [...current, ...read].slice(0, MAX_FILES))
    box.current?.focus()
  }
  const submit = event => {
    event.preventDefault()
    const typed = value.trim()
    if (!typed && !ready.length) { dispatch({ type: 'set', key: 'sideChat', value: 'new' }); return }
    const text = typed || (ready.length === 1 ? `Look at ${ready[0].name}` : `Look at these ${ready.length} files`)
    setValue('')
    setFiles([])
    dispatch({ type: 'set', key: 'sideChat', value: send(text, undefined, undefined, { context: ctx || undefined, ...(ready.length ? { files: ready.map(fileMeta) } : {}) }) })
  }
  return <form data-ask-dock="" data-has-text={hasText || undefined} data-listening={listening || undefined} onSubmit={submit} role="search" aria-label="Ask Raya">
    <span data-ask-dock-face="" aria-hidden="true"><WorkspaceCharacter size={20} state={listening ? 'wide' : 'idle'} animated /></span>
    <input ref={fileIn} type="file" multiple hidden onChange={event => { addFiles(event.target.files); event.target.value = '' }} />
    {files.length > 0 && <span data-ask-dock-files="">
      {files.map(f => <span key={f.id} data-ask-dock-file="" data-error={f.error ? '' : undefined} title={f.error || f.name}>
        <Icon name="file" size="xs" /><span>{f.name}</span>
        <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(current => current.filter(x => x.id !== f.id))}><Icon name="x" size="xs" /></button>
      </span>)}
    </span>}
    <input ref={box} value={value} onChange={event => setValue(event.target.value)} placeholder={listening ? 'Listening' : hintFor(route, ctx)}
      aria-label={ctx ? `Ask Raya about ${ctx.label}` : 'Ask Raya'} />
    <button type="button" data-ask-dock-action="attach" aria-label="Attach files" title="Attach files"
      disabled={files.length >= MAX_FILES} onClick={() => fileIn.current?.click()}><Icon name="plus" size="sm" /></button>
    {hasText
      ? <button type="submit" data-ask-dock-action="send" aria-label="Send"><Icon name="up" size="sm" /></button>
      : <button type="button" data-ask-dock-action="mic" aria-label={listening ? 'Stop dictation' : 'Dictate'} aria-pressed={listening} onClick={dictate}>
        <Icon name="mic" size="sm" variant="bulk" />
      </button>}
  </form>
}
