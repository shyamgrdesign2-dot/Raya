/* Knowledge base (23 Oct 2026, the CRM version). What Raya sells with and writes records from, in 1 column:
   - Your selling facts: what you sell, competitors, pricing, sales process and 3 sample emails (Lightfield's setup asks for these).
   - Sources: what Raya can read (CRM, email, calendar, call transcripts, Slack) and external data (Apollo, LinkedIn, signals).
     Anything not connected says so, with a Connect link. Nothing is shown as working when it is not.
   - Uploaded files, with Add file.
   - Ask: answers only from the items above, and names the item it used. Word matching, no model call.
   Notebook layout (sources list, chat, Studio tiles) is gone. */
import { useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { appFor, holdsNeed } from '../connect'
import { roleOf } from '../admin'
import { readableDoc, userDocs, docFromUpload } from '../knowledge'
import { MAX_FILES, fmtSize, readUpload } from '../uploads'
import { rel } from '../time'
import { KnowledgeCollection } from '../features/knowledge'
import { useUnsavedChanges } from '../lib/unsaved'

// Your selling facts. hint says what to write; Raya reads them when it writes a draft or a record.
const FACTS = [
  { id: 'what', label: 'What you sell', hint: 'What do you sell, and who is it for?' },
  { id: 'competitors', label: 'Competitors', hint: 'Who do you compete with, and how do you win?' },
  { id: 'pricing', label: 'Pricing', hint: 'What does it cost? Plans, prices, discounts.' },
  { id: 'process', label: 'Sales process', hint: 'How does a deal move from first call to signed?' },
  { id: 'samples', label: '3 sample emails', hint: 'What do good emails look like? Raya copies the tone.' },
]
// Sources Raya reads. need is the connector need (data.js NEEDS); a need with no connected app shows as not connected.
const SOURCES = [
  { need: 'crm', label: 'CRM', what: 'Companies, deals and people' },
  { need: 'email', label: 'Gmail or Outlook', what: 'Email threads' },
  { need: 'calendar', label: 'Calendar', what: 'Meetings and invites' },
  { need: 'calls', label: 'Call transcripts', what: 'From Gong, Fathom, Meet, Zoom and similar' },
  { need: 'chat', label: 'Slack', what: 'Team messages' },
]
const EXTERNAL = [
  { need: 'prospects', label: 'Apollo', what: 'Prospect lists and company data' },
  { need: 'social', label: 'LinkedIn', what: 'Company and person activity' },
  { need: 'signals', label: 'PredictLeads, Crunchbase and G2', what: 'Hiring, leadership, funding and review signals' },
]
const WEEK = 7 * 24 * 3600 * 1000
// A source older than this shows as stale. Decided 23 Oct 2026.
const STALE_MS = 3 * 24 * 3600 * 1000
const plural = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`

export default function KnowledgeBase({ modern = false, section }) {
  const { state, dispatch, getState, notify, go, openConnect, connectReq } = useStore()
  const facts = state.crmFacts || {}
  const docs = userDocs(state)
  const [editing, setEditing] = useState(null), [draft, setDraft] = useState('')
  const [question, setQuestion] = useState(''), [answers, setAnswers] = useState(null), [removing, setRemoving] = useState(null)
  const fileRef = useRef()
  const connectionOpener = useRef(null)
  const factOpener = useRef(null)
  const editorFocusFrame = useRef(0)

  const saveFact = id => {
    dispatch({ type: 'set', key: 'crmFacts', value: { ...facts, [id]: draft.trim() } })
    dispatch({ type: 'set', key: 'crmFactsAt', value: { ...(state.crmFactsAt || {}), [id]: new Date().toISOString() } })
    setEditing(null)
    if (modern) restoreFactFocus()
    notify(draft.trim() ? 'Saved. Raya uses it from now on.' : 'Cleared.')
  }
  const addFiles = async files => {
    const list = [...files].slice(0, MAX_FILES)
    if (!list.length) return
    const read = await Promise.all(list.map(readUpload))
    const added = read.map(f => docFromUpload(state, f))
    dispatch({ type: 'kbAdd', docs: added })
    const ok = added.filter(readableDoc).length
    notify([ok && `${plural(ok, 'file')} added. Raya answers from ${ok === 1 ? 'it' : 'them'}.`, ok < added.length && `${plural(added.length - ok, 'file')} can't be read yet.`].filter(Boolean).join(' '))
  }
  // Word matching over the facts and the readable files. Each answer names the item it came from.
  const ask = () => {
    const words = question.toLowerCase().split(/\W+/).filter(w => w.length > 2)
    const items = [...(canSeeFacts ? FACTS.map(f => ({ id: f.id, from: f.label, text: facts[f.id] || '' })) : []), ...docs.filter(readableDoc).flatMap(d => (d.pages || []).map(p => ({ id: d.id, from: d.name, text: p.text || '' })))]
    const hits = items.filter(it => it.text).map(it => ({ ...it, score: words.filter(w => (it.text + ' ' + it.from).toLowerCase().includes(w)).length })).filter(it => it.score).sort((a, b) => b.score - a.score)
    setAnswers(hits.slice(0, 3))
    const used = hits.slice(0, 3).map(h => ({ id: h.id, at: new Date().toISOString(), where: 'ask' }))
    if (used.length) dispatch({ type: 'set', key: 'kbUsage', value: [...used, ...usage].slice(0, 500) })
  }
  const sourceOn = need => holdsNeed(state, need)
  // Connected first, then the rest, keeping each group's own order.
  const sourceRows = [...SOURCES, ...EXTERNAL].map(s => ({ ...s, on: sourceOn(s.need) })).sort((a, b) => Number(b.on) - Number(a.on))
  // Org facts are visible to editors only: managers and admins (the roles that approve writes). Members never see them.
  const canSeeFacts = roleOf(state) !== 'member'
  // Last sync of a connected source, read from its connection (store.jsx lastSyncAt).
  const syncOf = need => { const c = holdsNeed(state, need) ? state.conn?.[appFor(state, need)] : null; return c ? { at: c.lastSyncAt || null } : null }
  // Usage: each answer logs the fact it used, so the count shows real use. Only this page logs use so far.
  const usage = state.kbUsage || []
  const usedThisWeek = id => usage.filter(u => u.id === id && Date.now() - Date.parse(u.at) < WEEK).length
  const tab = section === 'files' || section === 'sources' ? section : canSeeFacts ? 'facts' : 'files'

  useEffect(() => {
    if (!connectReq && connectionOpener.current) {
      const opener = connectionOpener.current
      connectionOpener.current = null
      const frame = requestAnimationFrame(() => {
        if (opener.isConnected) opener.focus()
        else document.querySelector('[data-collection="knowledge"] [aria-selected="true"]')?.focus()
      })
      return () => cancelAnimationFrame(frame)
    }
  }, [connectReq])

  useEffect(() => () => cancelAnimationFrame(editorFocusFrame.current), [])

  function restoreFactFocus() {
    editorFocusFrame.current = requestAnimationFrame(() => {
      const label = factOpener.current
      document.querySelector(`[data-knowledge-facts] [aria-label="Edit ${label}"], [data-knowledge-facts] [aria-label="Add ${label}"]`)?.focus()
    })
  }

  function closeEditor() {
    setEditing(null)
    restoreFactFocus()
  }

  useUnsavedChanges('knowledge-fact', modern && canSeeFacts && editing ? {
    label: 'business fact',
    scope: 'page',
    dirty: () => draft !== (facts[editing] || ''),
    discard: () => setEditing(null),
    save: () => { saveFact(editing); return true },
  } : null)

  function confirmRemove(file) {
    if (!file) return
    const current = getState()
    const index = current.autofill?.index || {}
    const currentDocs = userDocs(current)
    const at = currentDocs.findIndex(doc => doc.id === file.id)
    if (at < 0) return
    dispatch({ type: 'kbRemove', id: file.id })
    setRemoving(null)
    notify(`${file.name} removed`, { label: 'Undo', onClick: () => dispatch({
      type: 'kbRestore', doc: currentDocs[at], offset: at, after: currentDocs[at - 1]?.id, before: currentDocs[at + 1]?.id,
      indexed: Object.hasOwn(index, file.id), indexValue: index[file.id],
    }) })
  }

  if (modern) {
    const sources = [...sourceRows.map(source => ({ ...source, status: sourceState(source.on, syncOf(source.need), state.conn?.[appFor(state, source.need)]) })),
      { label: 'Seamless', need: 'seamless', what: 'Contact data', status: { label: 'Coming soon' } }]
    return <KnowledgeCollection
      tab={tab} onTab={id => go('/knowledge?tab=' + id)}
      facts={canSeeFacts ? FACTS.map(definition => ({ definition, value: facts[definition.id] || '', used: usedThisWeek(definition.id), updatedAt: state.crmFactsAt?.[definition.id] })) : null}
      sources={sources} docs={docs} editing={editing} draft={draft} onDraft={setDraft}
      onEdit={(id, value) => { factOpener.current = FACTS.find(fact => fact.id === id)?.label; setEditing(id); setDraft(value) }}
      onSave={saveFact} onCancel={closeEditor} fileRef={fileRef} onUpload={addFiles}
      removing={removing} onRemove={setRemoving} onConfirmRemove={confirmRemove}
      question={question} onQuestion={value => { setQuestion(value); setAnswers(null) }}
      answers={answers?.filter(answer => canSeeFacts || docs.some(doc => doc.id === answer.id)) ?? null} onSearch={() => { if (question.trim()) ask() }}
      onConnect={(source, opener) => {
        connectionOpener.current = opener
        const app = source.status.reconnect ? appFor(state, source.need) : undefined
        openConnect({ need: source.need, app, reason: source.what, mode: app ? 'reconnect' : undefined })
      }}
    />
  }

  return (
    <>
      <div className="page-hero row gap8"><h1 className="grow">Knowledge base</h1></div>
      <div className="page-body kb-page">
        <p className="kb-lead muted">Raya learns from these. It answers only from them.</p>

        <section className="kb-sec kb-facts" aria-labelledby="kb-facts">
          <h2 id="kb-facts" className="kb-head">About your business</h2>
          {!canSeeFacts && <div className="kb-card"><p className="kb-value">Only managers and admins can see these facts.</p></div>}
          {canSeeFacts && FACTS.map(f => {
            const value = facts[f.id] || ''
            const isOn = editing === f.id
            return <div key={f.id} className={'kb-card' + (f.id === 'samples' ? ' kb-card-wide' : '')}>
              <div className="kb-card-head row gap8">
                <b className="grow">{f.label}</b>
                <span className={'kb-status ' + (value ? 'ok' : 'missing')}>{value ? 'Added' : 'Missing'}</span>
                {!isOn && <button className="btn sm" aria-label={`${value ? 'Edit' : 'Add'} ${f.label}`} onClick={() => { setEditing(f.id); setDraft(value) }}>{value ? 'Edit' : 'Add'}</button>}
              </div>
              {!isOn && <p className="kb-value">{value || f.hint}</p>}
              {isOn && <div className="kb-edit">
                <textarea className="input" rows={4} aria-label={f.label} value={draft} onChange={e => setDraft(e.target.value)} placeholder={f.hint} />
                <div className="row gap8"><button className="btn primary sm" onClick={() => saveFact(f.id)}>Save</button><button className="btn sm" onClick={() => setEditing(null)}>Cancel</button></div>
              </div>}
              {usedThisWeek(f.id) > 0 && <p className="kb-used muted">{`Used in ${plural(usedThisWeek(f.id), 'answer')} this week`}</p>}
            </div>
          })}
        </section>

        {/* One list (Nov 2026, was 2 blocks plus a dead row): connected sources first, then the ones to connect, same row layout. */}
        <section className="kb-sec" aria-labelledby="kb-sources">
          <h2 id="kb-sources" className="kb-head">Sources</h2>
          <p className="kb-sub muted">What Raya reads. Connected sources show when they last synced.</p>
          {sourceRows.map(s => <SourceRow key={s.need} label={s.label} what={s.what} on={s.on} sync={syncOf(s.need)} onConnect={() => go('/agents/connectors')} />)}
          <SourceRow label="Seamless" what="Contact data" on={false} soon />
        </section>

        <section className="kb-sec" aria-labelledby="kb-files">
          <div className="row gap8 kb-head-row">
            <h2 id="kb-files" className="kb-head grow">Your files</h2>
            <button className="btn sm" onClick={() => fileRef.current?.click()}><Icon name="upload" />Add file</button>
            <input ref={fileRef} type="file" multiple hidden accept=".txt,.md,.csv,.pdf,.docx" onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
          </div>
          {!docs.length && <p className="muted kb-sub">Price sheets, decks, event lists. Raya reads them here.</p>}
          {docs.map(d => <div key={d.id} className="kb-row row gap8">
            <Icon name="file" /><span className="grow"><b>{d.name}</b><span className="muted"> · {fmtSize(d.size || 0)} · added {rel(d.addedAt)}</span></span>
            <span className={'kb-status ' + (readableDoc(d) ? 'ok' : 'missing')}>{readableDoc(d) ? 'Read' : "Can't read yet"}</span>
            {/* Remove a file (8 Nov 2026): 2 clicks, as in KnowledgeDocs.jsx. kbRemove existed with no button here. */}
            {removing === d.id
              ? <><button className="btn danger fill sm" onClick={() => { dispatch({ type: 'kbRemove', id: d.id }); setRemoving(null); notify(`${d.name} removed`) }}>Remove</button><button className="btn sm" onClick={() => setRemoving(null)}>Keep</button></>
              : <button className="icon-button" aria-label={`Remove ${d.name}`} title="Remove" onClick={() => setRemoving(d.id)}><Icon name="x" /></button>}
          </div>)}
        </section>

        {/* Test an answer (Nov 2026, was "Ask"): only this knowledge, so it is not the global Ask bar. */}
        <section className="kb-sec" aria-labelledby="kb-ask">
          <h2 id="kb-ask" className="kb-head">Search your knowledge</h2>
          <p className="kb-sub muted">Word search over the facts and files above. No model call, so an answer is only what you wrote.</p>
          <div className="row gap8">
            <input className="input grow" aria-label="Search your knowledge" aria-describedby="kb-ask-hint" value={question} placeholder="Search your facts and files" onChange={e => { setQuestion(e.target.value); if (!e.target.value.trim()) setAnswers(null) }} onKeyDown={e => { if (e.key === 'Enter' && question.trim()) ask() }} />
            <button className="btn primary" disabled={!question.trim()} onClick={ask}>Search</button>
          </div>
          {!question.trim() && <p id="kb-ask-hint" className="kb-sub muted">Type a word to search.</p>}
          <div aria-live="polite">
            {answers && !answers.length && <p className="kb-sub muted">No match. Add it above.</p>}
          </div>
          {answers?.map((a, i) => <div key={i} className="kb-card">
            <p className="kb-value">{a.text}</p>
            <p className="kb-used muted">Source: {a.from}</p>
          </div>)}
        </section>
      </div>
    </>
  )
}

function SourceRow({ label, what, on, sync, onConnect, soon }) {
  // Connected sources show when they last synced. Older than 3 days is stale, and a source that never synced says so.
  // soon: a source with no connector yet, shown as coming with no Connect action.
  const at = sync?.at ? Date.parse(sync.at) : 0
  const stale = on && (!at || Date.now() - at > STALE_MS)
  const state = soon ? ['Coming soon', 'missing'] : !on ? ['Not connected', 'missing'] : !at ? ['Not synced yet', 'warn'] : stale ? [`Stale: synced ${rel(sync.at)}`, 'warn'] : [`Synced ${rel(sync.at)}`, 'ok']
  return <div className="kb-row row gap8">
    <Icon name={on ? 'checkCircle' : 'info'} />
    <span className="grow"><b>{label}</b><span className="muted"> · {what}</span></span>
    <span className={'kb-status ' + state[1]}>{state[0]}</span>
    {!on && !soon && <button className="btn sm" onClick={onConnect}>Connect</button>}
  </div>
}


function sourceState(on, sync, connection) {
  const at = sync?.at ? Date.parse(sync.at) : 0
  const lastSync = at ? `Synced ${rel(sync.at)}` : undefined
  if (connection?.status === 'expired') return { label: 'Needs you', tone: 'warning', sync: lastSync, connect: true, reconnect: true }
  if (connection?.status === 'admin') return { label: 'Waiting on admin', tone: 'warning' }
  if (!on) return { label: 'Not connected', connect: true }
  if (!at) return { label: 'Not synced yet', tone: 'warning' }
  if (Date.now() - at > STALE_MS) return { label: 'Sync overdue', tone: 'warning', sync: lastSync }
  return { label: 'Connected', tone: 'success', sync: lastSync }
}
