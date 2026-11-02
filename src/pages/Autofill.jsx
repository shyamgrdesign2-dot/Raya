import { useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Empty, Toggle, Meter } from '../components/ui'
import { SidePanel } from '../components/SidePanel'
import { PageHead } from '../components/PageHead'
import { downloadText } from './Files'
import { CONF_LABEL, MENTIONABLE, ANSWER_MS, answeredCount, autofillOf, confWhy, pageOf, statusOf } from '../data/autofill'
import { newId } from '../model'
import { now, rel } from '../time'
import '../styles/autofill.css'

/* RFP autofill (Proposed, 18 Oct 2026, after Rox Autofill, 82KLSJ1IlEQ).
   - Board (@ 0:28): Processing (AI), Reviewing (Human), Completed. Who holds the work is in the column name.
   - Knowledge (@ 0:37, 0:57): the docs Raya can answer from, each Indexed or not, with the 'Index for autofill' opt-in.
   - New questionnaire (@ 1:24, 1:31): a built-in sample stands in for the upload (no file is read), then the column mapping step:
     skip the instructions sheet, map Question and Answer.
   - Review (@ 2:14): 2 bars, 'N/N answered' and 'N/N approved'. Per answer: confidence from the evidence (data/autofill.js answerQuestion:
     High, Medium or Low, never a percentage), numbered source chips, the Approved toggle (@ 2:47), inline edit (@ 2:55), and
     comments with @mention (@ 2:28). Mentions notify nobody in the prototype.
   - Mark as complete once every answer is approved, then Export (simulated as a CSV download; the .xlsx is not rewritten). */

const useAutofill = () => {
  const { state, dispatch, getState } = useStore()
  const af = autofillOf(state)
  const save = fn => dispatch({ type: 'set', key: 'autofill', value: fn(autofillOf(getState())) })
  const updateDoc = (id, fn) => save(a => ({ ...a, docs: a.docs.map(d => d.id === id ? fn(d) : d) }))
  return { af, save, updateDoc }
}
// Re-render while any questionnaire is still being answered.
const useTick = on => { const [, set] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => set(x => x + 1), ANSWER_MS); return () => clearInterval(t) }, [on]) }

/* 18 Oct 2026: RFP is a job Raya does from chat (store.jsx rfpStart), not a page. The board is gone. What stays: the review table
   at /autofill/<id>, opened from the chat card or the file in Knowledge base, and Knowledge, which is its Docs tab. */
export function Autofill({ id }) {
  return <Review id={id} />
}

/* ---------- Review workspace (@ 2:14) ---------- */
function Review({ id }) {
  const { state, go, notify } = useStore()
  const { af, updateDoc } = useAutofill()
  const d = af.docs.find(x => x.id === id)
  useTick(d && statusOf(d) === 'processing')
  const [q, setQ] = useState(''), [commentsOn, setCommentsOn] = useState(null)
  if (!d) return <><PageHead back="/knowledge" title="Questionnaire not found" /><div className="page-body"><Empty icon="checklist" title="This questionnaire is gone"><button className="btn" onClick={() => go('/knowledge')}>Open Knowledge base</button></Empty></div></>
  const st = statusOf(d), answered = answeredCount(d), total = d.questions.length, approved = d.questions.filter(x => x.approved).length
  const t = q.trim().toLowerCase()
  const shown = d.questions.map((x, i) => ({ x, i })).filter(({ x }) => !t || (x.q + ' ' + x.answer).toLowerCase().includes(t))
  const setQn = (qid, patch, msg) => { updateDoc(d.id, doc => ({ ...doc, status: doc.status === 'completed' ? 'reviewing' : doc.status, questions: doc.questions.map(x => x.id === qid ? { ...x, ...patch } : x) })); if (msg) notify(msg) }
  const complete = () => { updateDoc(d.id, doc => ({ ...doc, status: 'completed', completedAt: now() })); notify('Marked as complete. It is in Knowledge base under Made by Raya.') }
  const exportIt = () => {
    const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'
    downloadText(d.name.replace(/\.xlsx$/, '') + ' answers.csv', [['Question', 'Answer', 'Confidence', 'Approved'], ...d.questions.map(x => [x.q, x.answer, CONF_LABEL[x.conf], x.approved ? 'Yes' : 'No'])].map(r => r.map(esc).join(',')).join('\n'), 'text/csv')
    notify('Exported as CSV. Writing into the original .xlsx is not built.')
  }
  const cq = d.questions.find(x => x.id === commentsOn)
  return (
    <>
      <PageHead back="/knowledge" title={d.name}>
        <button className="btn sm" onClick={exportIt}><Icon name="down" />Export</button>
        {st !== 'completed' && <button className="btn primary sm" disabled={approved < total || st === 'processing'} title={approved < total ? 'Approve every answer first' : undefined} onClick={complete}><Icon name="check" />Mark as complete</button>}
      </PageHead>
      <div className="page-body">
        <div className="autofill-head">
          <Progress label="answered" n={answered} total={total} tone="run" />
          <Progress label="approved" n={approved} total={total} tone="ok" />
          <label className="search autofill-search"><Icon name="search" /><input value={q} placeholder="Search questions and answers" aria-label="Search questions and answers" onChange={e => setQ(e.target.value)} /></label>
        </div>
        <p className="faint small mb12">Confidence comes from the knowledge pages: High when a page answers word for word, Medium when it answers in part, Low when none does. Sample data.</p>
        <div className="autofill-questions">
          {shown.map(({ x, i }) => i >= answered ? <article key={x.id} className="autofill-question pending" aria-busy="true"><b>{i + 1}. {x.q}</b><span className="faint small plays-analysis">Answering</span></article>
            : <Question key={x.id} x={x} i={i} onSet={(patch, msg) => setQn(x.id, patch, msg)} onComments={() => setCommentsOn(x.id)} owner={state.user.Name} />)}
          {!shown.length && <Empty icon="search" title="No match" />}
        </div>
      </div>
      {cq && <Comments d={d} x={cq} onClose={() => setCommentsOn(null)} />}
    </>
  )
}
function Progress({ label, n: k, total, tone }) {
  return <div className="autofill-prog"><span className="small"><b>{k}/{total}</b> {label}</span><Meter value={k} max={total} label={label} tone={tone === 'ok' ? 'success' : 'brand'} /></div>
}

function Question({ x, i, onSet, onComments, owner }) {
  const { state } = useStore()
  const [editing, setEditing] = useState(false), [text, setText] = useState(x.answer), [src, setSrc] = useState(null)
  const saveEdit = () => { setEditing(false); if (text.trim() !== x.answer) onSet({ answer: text.trim(), conf: text.trim() ? 'human' : 'low', edited: true }, 'Answer saved') }
  const open = src != null ? pageOf(x.sources[src].docId, x.sources[src].n, state) : null
  return (
    <article className={'autofill-question' + (x.approved ? ' approved' : '')}>
      <div className="row top gap12">
        <b className="grow autofill-question-text">{i + 1}. {x.q}</b>
        <label className="row gap8 small autofill-approval"><span>Approved</span><Toggle on={!!x.approved} label={`Approve answer ${i + 1}`} onChange={() => onSet({ approved: !x.approved }, x.approved ? 'Approval removed' : 'Answer approved')} /></label>
      </div>
      <div className="row gap8 wrap">
        <span className={'chip autofill-conf ' + x.conf}>Confidence: {CONF_LABEL[x.conf]}</span>
        <small className="muted">{confWhy(x)}</small>
      </div>
      {x.sources.length > 0 && <div className="row gap6 wrap" role="group" aria-label="Sources">
        {x.sources.map((s, k) => { const p = pageOf(s.docId, s.n, state); return <button key={k} className={'autofill-src' + (src === k ? ' on' : '')} aria-expanded={src === k} title={`${p?.doc.name}, page ${s.n}`} onClick={() => setSrc(src === k ? null : k)}>{k + 1}</button> })}
        {open && <span className="small muted truncate">{open.doc.name}, page {open.page.n}: {open.page.title}</span>}
      </div>}
      {open && <blockquote className="autofill-quote small">{open.page.text}</blockquote>}
      <div className="autofill-response">
        <small className="faint">Response</small>
        {editing ? <><textarea className="input" rows={3} value={text} onChange={e => setText(e.target.value)} aria-label={`Answer ${i + 1}`} autoFocus />
          <div className="row gap8"><button className="btn primary sm" onClick={saveEdit}>Save</button><button className="btn sm" onClick={() => { setText(x.answer); setEditing(false) }}>Cancel</button></div></>
          : <p className={x.answer ? '' : 'faint'}>{x.answer || 'No answer yet. Write one, or ask an expert in the comments.'}</p>}
      </div>
      <div className="row gap8 wrap autofill-question-foot">
        <small className="faint grow">Owner: {owner}</small>
        {!editing && <button className="btn sm" onClick={() => { setText(x.answer); setEditing(true) }}><Icon name="edit" />{x.answer ? 'Edit' : 'Write answer'}</button>}
        <button className="btn sm" onClick={onComments}><Icon name="reply" />Comments{x.comments.length ? ` (${x.comments.length})` : ''}</button>
      </div>
    </article>
  )
}

/* Comments (@ 2:28): type @ to mention someone. The picker lists the workspace's people. */
function Comments({ d, x, onClose }) {
  const { state, notify } = useStore()
  const { updateDoc } = useAutofill()
  const [text, setText] = useState(''), ref = useRef()
  const at = text.match(/(?:^|\s)@([\w]*)$/)
  const opts = at ? MENTIONABLE.filter(u => u.Name.toLowerCase().startsWith(at[1].toLowerCase())) : []
  const mention = u => { setText(text.replace(/@([\w]*)$/, '@' + u.Name + ' ')); ref.current?.focus() }
  const post = () => {
    const t = text.trim(); if (!t) return
    const mentions = MENTIONABLE.filter(u => t.includes('@' + u.Name)).map(u => u.Id)
    updateDoc(d.id, doc => ({ ...doc, questions: doc.questions.map(q => q.id === x.id ? { ...q, comments: [...q.comments, { id: newId('afc'), by: state.user.Name, text: t, at: now(), mentions }] } : q) }))
    setText(''); notify(mentions.length ? 'Comment added. Mentions notify nobody in the prototype.' : 'Comment added')
  }
  const i = d.questions.findIndex(q => q.id === x.id)
  return (
    <SidePanel title={`Comments on question ${i + 1}`} onClose={onClose} size="small"
      foot={<div className="autofill-comment-box">
        {opts.length > 0 && <div className="autofill-mention" role="listbox" aria-label="Mention someone">{opts.map(u => <button key={u.Id} role="option" aria-selected="false" onClick={() => mention(u)}>{u.Name}</button>)}</div>}
        <textarea ref={ref} className="input" rows={2} value={text} onChange={e => setText(e.target.value)} placeholder="Leave a comment. Type @ to mention someone" aria-label="Comment"
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !opts.length) { e.preventDefault(); post() } }} />
        <button className="btn primary sm" disabled={!text.trim()} onClick={post}>Add comment</button>
      </div>}>
      <p className="small"><b>{x.q}</b></p>
      {!x.comments.length ? <p className="muted small mt12">No comments yet. Mention an expert to ask for help.</p>
        : <ul className="autofill-comments">{x.comments.map(c => <li key={c.id}><small className="faint">{c.by} · {rel(c.at)}</small><p>{c.text.split(/(@[A-Z][a-z]+ [A-Z][a-z]+)/).map((s, k) => s.startsWith('@') && MENTIONABLE.some(u => '@' + u.Name === s) ? <b key={k} className="autofill-at">{s}</b> : s)}</p></li>)}</ul>}
    </SidePanel>
  )
}
