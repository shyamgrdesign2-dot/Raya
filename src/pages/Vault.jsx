import { useRef, useState } from 'react'
import Icon from '../icons'

import { useStore } from '../store'
import { Empty, Logo, Modal, Select } from '../components/ui'
import { SettingsSection, modernSettings } from '@/features/settings-wave/settings-controls'
import { Icon as RayaIcon } from '@/components/icons'
import { ConfirmDialog } from '@/components/patterns/page-frames'
import { HeaderStatusTag } from '@/components/patterns/card-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Files } from './Files'
import KnowledgeBase from '../components/KnowledgeBase'
import KnowledgeDocs from '../components/KnowledgeDocs'
import { SOURCES, VAULT_TABS, chipOf, keptOf, memoryItems, sourceCount, sourceName, sourceOn } from '../memory'
import { appFor, holdsNeed } from '../connect'
import { maskedLine } from '../safety'
import { STATUS } from '../components/ConnectSheet'
import { dayMonth, fmtDay, now } from '../time'

/* Vault (Proposed, after the earlier live app's Vault, 13 Oct 2026): everything Raya knows, to correct or forget.
   Items come from memory.js: derived from seed data and state, only from connected sources. Forgetting is undoable here (Demo):
   the live app deletes an item and its search vectors. */

const SRC_ICON = { email: 'mail', calendar: 'calendar', calls: 'meet', you: 'user', thread: 'people' }
const NEED = { crm: 'crm', email: 'email', calendar: 'calendar', calls: 'calls' }
function SourceMark({ state, src, size = 20 }) {
  if (src === 'you' || src === 'thread') return <span className="vault-icon"><Icon name={SRC_ICON[src]} /></span>
  const app = sourceName(state, src) === 'Calendar' || sourceName(state, src) === 'Calls' ? appFor(state, NEED[src]) : sourceName(state, src)
  return app ? <Logo name={app} size={size} /> : <span className="vault-icon"><Icon name={SRC_ICON[src]} /></span>
}

/* Knowledge base (was Vault, 18 Oct 2026). 1 page for what Raya answers from and what it made, 2 tabs (Memory moved to Settings > Memory):
   - Docs: the docs Raya may answer from (the RFP job quotes the indexed ones).
   - Made by Raya: decks, pages, docs and sheets teammates made (19 Oct 2026: emails and run reports left, see data/files.js).
   The header, width and lead slot are the same on every tab, so switching tabs never moves the tab bar. Profile moved out: it is in
   Settings > Profile. ?tab= picks a tab (Docs first), ?f= opens a file. Old #/vault, #/files and #/autofill links land here (App.jsx). */
const KB_TABS = [
  { id: 'docs', label: 'Docs', lead: 'Raya answers from these docs and cites the page: in chat, RFPs and sequences.' },
  { id: 'made', label: 'Made by Raya', lead: 'Decks, pages, docs and sheets to share or use in chat. Emails live in Review and on each company.' },
]
export function Vault({ query = {}, modern = false }) {
  const { go } = useStore()
  const tab = KB_TABS.find(t => t.id === query.tab) || (query.f ? KB_TABS[1] : KB_TABS[0])
  // Docs is a notebook now (22 Oct 2026, after NotebookLM): Sources, Chat, Studio. Made by Raya keeps its page, 1 link back.
  if (tab.id === 'docs') return <KnowledgeBase modern={modern} section={query.tab} />
  return (
    <>
      <div className="page-hero row gap8"><nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/knowledge')}>Knowledge base</button><Icon name="right" /><h1 aria-current="page">Made by Raya</h1></nav></div>
      <div className="page-body knowledge-base-body" data-knowledge-generated={modern || undefined}>
        {tab.id === 'made' ? <Files query={query} embedded /> : tab.id === 'docs' ? <KnowledgeDocs /> : <Memory />}
      </div>
    </>
  )
}

/* Memory: 1 card, 1 toolbar. What kind (People, Accounts, Deals, Facts, Preferences) and which app are 2 dropdowns, not chip rows. */
/* Memory lives in Settings > Memory only (18 Oct 2026). */
export function Memory() {
  const { state } = useStore()
  const [kind, setKind] = useState('people')
  const [q, setQ] = useState('')
  const [from, setFrom] = useState('all')
  const all = memoryItems(state)
  const srcs = SOURCES.filter(x => sourceOn(state, x))
  const bySrc = all.filter(x => from === 'all' || x.source === from)
  const t = q.trim().toLowerCase()
  const list = bySrc.filter(x => x.tab === kind && (!t || x.text.toLowerCase().includes(t)))
  return (
    <div className={modernSettings ? undefined : "stack16"} data-settings-memory={modernSettings || undefined}>
      <SettingsSection id="set-mem" title="What Raya remembers" why="Learned from your email, calendar, CRM and chats. Confirm what is right, fix or forget the rest.">
        <div className="knowledge-base-tools" data-settings-memory-tools={modernSettings || undefined}>
          <Select prefix="Show" aria-label="Show" value={kind} onChange={e => setKind(e.target.value)}>
            {VAULT_TABS.map(([id, label]) => <option key={id} value={id}>{`${label} (${bySrc.filter(x => x.tab === id).length})`}</option>)}
          </Select>
          {srcs.length > 1 && <Select prefix="From" aria-label="From" value={from} onChange={e => setFrom(e.target.value)}>
            <option value="all">All apps</option>{srcs.map(x => <option key={x} value={x}>{sourceName(state, x)}</option>)}
          </Select>}
          {modernSettings ? <label data-settings-search="">
            <RayaIcon name="search" size="sm" /><Input type="search" value={q} placeholder="Search memory" aria-label="Search memory" onChange={e => setQ(e.target.value)} />
          </label> : <label className="search knowledge-base-search"><Icon name="search" /><input value={q} placeholder="Search memory" aria-label="Search memory" onChange={e => setQ(e.target.value)} /></label>}
        </div>
        <div className="vault-list mt12" data-settings-memory-list={modernSettings || undefined}>
          {list.length ? list.map(x => <MemoryRow key={x.key} item={x} />)
            : t ? <Empty icon="search" title="No match" />
            : <Empty icon="bookOpen" title="Nothing here yet" />}
        </div>
      </SettingsSection>
      <Sources />
    </div>
  )
}

/* 1 memory: its text, where it came from, whether the user confirmed it. Confirm, This is mine, Edit (inline) and Forget (with Undo).
   This is mine (Proposed, after the earlier live app's Vault): the user owns the fact, so its chip reads 'You told Raya' and it is confirmed. */
function MemoryRow({ item }) {
  const { state, dispatch, go, notify } = useStore()
  const [buf, setBuf] = useState(null)
  const set = patch => dispatch({ type: 'memSet', key: item.key, patch })
  const pref = item.tab === 'prefs' && item.key !== 'you:pitch'
  const save = () => {
    const v = buf.trim()
    if (!v) return
    if (item.key === 'you:pitch') dispatch({ type: 'set', key: 'pitch', value: v.replace(/^Pitches with:\s*/, '') })
    else set({ text: v, corrected: true, status: 'confirmed' })
    setBuf(null); notify('Saved your correction')
  }
  const [sure, setSure] = useState(false)
  const overflow = useRef(null)
  const [menu, setMenu] = useState(false)
  // Raya stops using the memory and drops its text. The email, call or CRM record it came from stays where it is.
  const forget = () => {
    set({ forgottenAt: now(), text: null, corrected: false })
    setSure(false)
    notify('Forgotten. Raya stops using it. The original record stays in its tool.', modernSettings ? {
      label: 'Undo', onClick: () => set({ forgottenAt: null, text: item.corrected ? item.text : null, corrected: item.corrected }),
    } : undefined)
  }
  if (modernSettings && buf == null) return <article data-settings-memory-row="" onKeyDown={event => {
    if (event.key === '.' && event.target === overflow.current) {
      event.preventDefault()
      setMenu(true)
    }
  }}>
    <div>
      <p>{item.text}</p>
      <div data-settings-memory-meta="">
        <span><SourceMark state={state} src={item.source} size={16} />{chipOf(state, item)}</span>
        <HeaderStatusTag label={item.status === 'confirmed' ? 'Confirmed' : 'Not confirmed'} tone={item.status === 'confirmed' ? 'success' : undefined} />
        {item.masked && <span><RayaIcon name="lock" size="sm" />{maskedLine(item.masked)}</span>}
        {item.at && <time dateTime={item.at}>{dayMonth(item.at)}</time>}
      </div>
    </div>
    <DropdownMenu open={menu} onOpenChange={setMenu}>
      <DropdownMenuTrigger asChild>
        <Button type="button" ref={overflow} variant="ghost" size="icon-sm" aria-label={`Memory actions for ${item.text}`}>
          <RayaIcon name="more" size="sm" variant="bold" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {item.status !== 'confirmed' && <DropdownMenuItem onSelect={() => {
          set({ status: 'confirmed' })
          notify('Confirmed', { label: 'Undo', onClick: () => set({ status: item.status }) })
        }}><RayaIcon name="checkCircle" variant="bulk" size="sm" />Confirm</DropdownMenuItem>}
        {!item.mine && !item.corrected && item.source !== 'you' && <DropdownMenuItem onSelect={() => {
          const was = item.status
          set({ mine: true, status: 'confirmed' })
          notify('Marked as yours', { label: 'Undo', onClick: () => set({ mine: false, status: was }) })
        }}><RayaIcon name="user" variant="bulk" size="sm" />This is mine</DropdownMenuItem>}
        <DropdownMenuItem onSelect={() => pref ? go('/settings/profile') : setBuf(item.text)}>
          <RayaIcon name="edit" variant="bulk" size="sm" />{pref ? 'Change in profile' : 'Edit'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setSure(true)}>
          <RayaIcon name="trash" variant="bulk" size="sm" />Forget
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <ConfirmDialog title="Forget this memory?" description="Raya stops using it. The original record stays in its source."
      tone="error" open={sure} onOpenChange={setSure} primary={{ label: 'Forget', onSelect: forget, variant: 'destructive' }} returnFocusRef={overflow} />
  </article>
  return (
    <div className="vault-row">
      {buf != null ? <div className="stack16">
        <textarea className="input" rows={3} aria-label="Correct this memory" autoFocus value={buf} onChange={e => setBuf(e.target.value)} />
        <div className="row gap8"><span className="grow" /><button className="btn" onClick={() => setBuf(null)}>Cancel</button><button className="btn primary" disabled={!buf.trim()} onClick={save}>Save</button></div>
      </div> : <>
        <p>{item.text}</p>
        <div className="row gap8 mt4 vault-row-meta">
          {/* Where it came from and whether it is confirmed, as marks; the words are tooltips. */}
          <span className="vault-row-src" title={chipOf(state, item)}><SourceMark state={state} src={item.source} size={16} /></span>
          {item.status === 'confirmed' ? <Icon name="checkCircle" className="ok" title="Confirmed" /> : <span className="vault-row-unconfirmed" role="img" aria-label="Not confirmed" title="Not confirmed" />}
          {item.masked && <Icon name="lock" className="muted" title={maskedLine(item.masked)} />}
          {item.at && <small className="faint">{dayMonth(item.at)}</small>}
          <span className="grow" />
          <span className="row gap2 hover-action">
            {item.status !== 'confirmed' && <button className="icon-button" aria-label={'Confirm: ' + item.text} title="Confirm" onClick={() => { set({ status: 'confirmed' }); notify('Confirmed') }}><Icon name="check" /></button>}
            {!item.mine && !item.corrected && item.source !== 'you' && <button className="icon-button" aria-label={'This is mine: ' + item.text} title="This is mine" onClick={() => { const was = item.status; set({ mine: true, status: 'confirmed' }); notify('Marked as yours', { label: 'Undo', onClick: () => set({ mine: false, status: was }) }) }}><Icon name="user" /></button>}
            {pref ? <button className="icon-button" aria-label={'Change: ' + item.text} title="Change" onClick={() => go('/settings/profile')}><Icon name="tune" /></button>
              : <button className="icon-button" aria-label={'Edit: ' + item.text} title="Edit" onClick={() => setBuf(item.text)}><Icon name="edit" /></button>}
            <button className="icon-button danger-icon" aria-label={'Forget: ' + item.text} title={sure ? 'Click again to forget for good' : 'Forget'} onClick={() => (sure ? forget() : setSure(true))} onBlur={() => setSure(false)}><Icon name={sure ? 'warn' : 'trash'} /></button>
          </span>
        </div>
      </>}
    </div>
  )
}

/* Where memories come from: item count, last sync, and Forget everything from it (confirm first). Learn again brings it back (Demo). */
function Sources() {
  const { state, dispatch, notify } = useStore()
  const [ask, setAsk] = useState(null)
  const gone = state.memory?.sources || {}
  const live = memoryItems(state)
  const list = SOURCES.filter(x => sourceOn(state, x) || gone[x])
  const line = x => {
    if (gone[x]) return `Forgotten on ${fmtDay(gone[x])}`
    const k = x !== 'you' && x !== 'thread' && !holdsNeed(state, NEED[x]) && keptOf(state, x)
    if (k) { const n = live.filter(i => i.source === x).length; return `${n} ${n === 1 ? 'item' : 'items'}, kept after ${k.app} disconnected ${fmtDay(k.at)}` }
    const n = live.filter(i => i.source === x).length, c = x === 'you' || x === 'thread' ? null : state.conn?.[appFor(state, NEED[x])]
    const st = c && c.status !== 'connected' ? ' · ' + (STATUS[c.status]?.[1] || '') : ''
    return `${n} ${n === 1 ? 'item' : 'items'}${c?.lastSyncAt ? `, last sync ${dayMonth(c.lastSyncAt)}` : x === 'you' ? ', from what you told Raya' : x === 'thread' ? ', learned in team threads' : ''}${st}`
  }
  const forget = () => { const x = ask; setAsk(null); dispatch({ type: 'memSource', source: x, forget: true }); notify(`Raya forgot everything from ${sourceName(state, x)}`) }
  return (
    <SettingsSection id="set-mem-src" title="Sources" why="Where Raya learned these. Forget everything from 1 source at once; the app stays connected.">
      {list.map(x => (
        <div key={x} className="tr vault-src row gap12 wrap">
          <SourceMark state={state} src={x} />
          <span className="grow min-width-0"><b>{sourceName(state, x)}</b><small className="muted">{line(x)}</small></span>
          {gone[x] ? <button className="btn sm" onClick={() => { dispatch({ type: 'memSource', source: x, forget: false }); notify(`Learning from ${sourceName(state, x)} again`) }}>Learn again</button>
            : <button className="btn sm danger" aria-label={`Forget all from ${sourceName(state, x)}`} onClick={() => setAsk(x)}>Forget all</button>}
        </div>
      ))}
      {ask && <Modal title={`Forget everything from ${sourceName(state, ask)}?`} onClose={() => setAsk(null)} size="small"
        foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={() => setAsk(null)}>Cancel</button><button className="btn danger fill" onClick={forget}>Forget everything</button></span></>}>
        <p>Deletes {sourceCount(state, ask)} {sourceCount(state, ask) === 1 ? 'item' : 'items'} Raya learned from {sourceName(state, ask)}.</p>
        <p className="muted mt8">{ask === 'you' ? 'Your settings stay. Raya stops listing them here.' : `${sourceName(state, ask)} stays connected. Disconnect it in Connections to stop reading.`}</p>
      </Modal>}
    </SettingsSection>
  )
}
