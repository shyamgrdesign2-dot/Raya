import Icon from '../icons'
import { knowledgeOf } from '../knowledge'
import { useStore } from '../store'
import { Logo, Modal } from './ui'
import { TEAMMATE, jobsOf } from '../teammates'
import { BUCKETS, inboxThreads } from '../inbox'
import { docById, slotWords } from '../assist'
import { maskedLine } from '../safety'
import { accountName, personById, whoName } from '../model'
import { has } from '../connect'
import { dayMonth, fmtClock, fmtShortDay } from '../time'
import { fmtSize } from '../uploads'

/* Chat cards for the assistant jobs (Proposed, after the earlier live app): inbox triage, free times, a booked meeting, a document
   answer, and the Masked note on a line the user typed. Rendered by Shell.jsx Thread. Nothing here sends on its own: Send on a draft,
   or 'send' in the chat, is the approval. */


// A line the user typed, with the Masked note when Raya hid something before saving it (safety.js).
// Files sent with the message (uploads.js), as chips above the bubble.
const SentFiles = ({ files }) => <div className="bubble-files">{files.map(f => <span key={f.id} className="composer-plus-file" title={f.readable ? 'Read by Raya' : 'Name and size only'}><Icon name="file" /><span className="truncate">{f.name}</span>{typeof f.size === 'number' && <small className="faint">{fmtSize(f.size)}</small>}</span>)}</div>
export function UserLine({ m }) {
  // The record that went with the ask (SideChat.jsx), as a chip above the line.
  if (m.context) return <div className="bubble-wrap"><span className="side-chat-context"><Icon name={m.context.icon} />{m.context.label}</span><div className="bubble">{m.text}</div></div>
  if (m.files?.length) return <div className="bubble-wrap"><SentFiles files={m.files} /><div className="bubble">{m.text}</div>{m.masked && <span className="masked-note" title={maskedLine(m.masked)}><Icon name="lock" />Masked</span>}</div>
  if (!m.masked) return <div className="bubble">{m.text}</div>
  return (
    <div className="bubble-wrap">
      <div className="bubble">{m.text}</div>
      <span className="masked-note" title={maskedLine(m.masked)} aria-label={'Masked. ' + maskedLine(m.masked)}><Icon name="lock" />Masked</span>
    </div>
  )
}

/* Inbox triage: N threads read, in 3 groups. Drafted threads show the reply with Send and Skip. A sent reply reads Sent. */
export function TriageCard({ chat, m }) {
  const { state, dispatch, go, notify, sendDrafts, openConnect } = useStore()
  const ids = new Set(m.threadIds || []), threads = inboxThreads().filter(t => ids.has(t.id))
  const drafts = (state.drafts || []).filter(d => (m.draftIds || []).includes(d.id)), draftOf = t => drafts.find(d => d.threadId === t.id)
  const waiting = drafts.filter(d => d.status === 'pending').length
  const pendingReview = whatId => (state.reviewItems || []).some(u => u.status === 'pending' && u.whatId === whatId)
  return (
    <section className="card triage-card" aria-label="Inbox triage">
      <div className="row gap8 wrap"><Icon name="inbox" /><b className="grow">Read {threads.length} threads</b></div>
      {BUCKETS.map(([b, label]) => {
        const list = threads.filter(t => t.bucket === b)
        if (!list.length) return null
        return (
          <div key={b} className="triage-group mt16">
            <h4 className="sub row gap8">{b === 'needs' && <span className="need-dot" aria-hidden="true" />}{label}<span className="faint">{list.length}</span></h4>
            {list.map(t => { const d = b === 'draft' ? draftOf(t) : null; return (
              <div key={t.id} className="triage-row">
                <div className="row gap8 wrap"><b>{t.from === 'You' ? `You to ${whoName(t.whoId)}` : t.from}</b><span className="muted">{accountName(t.accountId)}</span><span className="grow" />{t.at && <small className="faint">{dayMonth(t.at)}</small>}</div>
                {t.incoming ? <p className="quote">“{t.snippet}”</p> : <p>{t.snippet}</p>}
                <small className="muted">{t.why}</small>
                {/* What the user can do now: approve the update Raya found, open the deal, or connect the CRM that holds it. */}
                {b === 'needs' && <div className="row gap8 mt8 wrap">{pendingReview(t.whatId) ? <><small className="muted grow">The close date update waits in Review.</small><button className="btn sm" onClick={() => go('/review')}>Open Review<Icon name="arrowR" /></button></>
                  : (state.opps || []).some(o => o.Id === t.whatId) ? <button className="btn sm" onClick={() => go('/opportunities?o=' + t.whatId)}>Open deal</button>
                  : <button className="btn sm" onClick={() => openConnect({ need: 'crm', reason: 'Connect your CRM so Raya can update this deal.' })}>Connect CRM</button>}</div>}
                {d && <div className="triage-draft mt8">
                  <p><span className="muted">To: </span>{d.toAddress}</p>
                  <p><span className="muted">Subject: </span><b>{d.subject}</b></p>
                  <div className="email draft-body mt8">{d.body}</div>
                  {d.status === 'pending' ? <div className="row gap8 mt8 wrap">
                    <button className="btn sm primary" disabled={!has(state, 'email')} onClick={() => sendDrafts(chat.id, [d.id])}><Icon name="send" />Send</button>
                    <button className="btn sm" onClick={() => { dispatch({ type: 'draftSkip', id: d.id }); notify('Skipped. Nothing was sent.') }}>Skip</button>
                  </div> : d.status === 'sent' ? <p className="row gap6 ok mt8"><Icon name="checkCircle" />Sent {d.sentAt ? `at ${fmtClock(d.sentAt)}` : ''}. Sending is simulated.</p>
                    : <p className="muted mt8">Skipped. Nothing was sent.</p>}
                </div>}
              </div>
            ) })}
          </div>
        )
      })}
      {waiting > 0 && <p className="mt16">Drafted. Say "send" and {waiting === 1 ? 'it goes' : waiting === 2 ? 'both go' : `all ${waiting} go`}. Nothing sends before that.</p>}
    </section>
  )
}

/* 3 free times. Each chip sends 'book <day> <time>' in this chat, so the chip and typing work the same way. */
export function SlotsCard({ chat, m }) {
  const { state, send } = useStore()
  const p = personById(m.whoId), booked = m.bookedEventId && (state.bookings || []).find(e => e.Id === m.bookedEventId)
  return (
    <div className="chat-chips">
      {(m.slots || []).map(at => (
        <button key={at} className="btn" disabled={!!booked || chat.pending} onClick={() => send(`book ${slotWords(at)}`, chat.id)}><Icon name="calendar" />{fmtShortDay(at)}, {fmtClock(at)}</button>
      ))}
      {booked && <span className="row gap6 ok small"><Icon name="checkCircle" />Booked {fmtShortDay(booked.StartDateTime)}, {fmtClock(booked.StartDateTime)}{p ? ` with ${p.FirstName}` : ''}</span>}
    </div>
  )
}

/* After a booking: remind me before it starts, as a chip. */
export function BookedChips({ chat, m }) {
  const { state, send } = useStore()
  const set = (state.reminders || []).some(r => r.chatId === chat.id && r.status === 'open' && /starts at/.test(r.text))
  return (
    <div className="chat-chips">
      {!set && <button className="btn" disabled={chat.pending} onClick={() => send('remind me before it starts', chat.id)}><Icon name="alarm" />Remind me before it starts</button>}
    </div>
  )
}

/* An answer from a document, with where it came from. */
export function DocAnswer({ m }) {
  const { state } = useStore()
  const doc = docById(m.docId, knowledgeOf(state)), page = doc?.pages.find(x => x.n === m.page)
  if (!doc || !page) return null
  return (
    <div className="doc-answer">
      <p className="quote">“{page.text}”</p>
      <p className="row gap6 small muted mt8"><Logo name={doc.app} size={16} />From {doc.name}, page {page.n}: {page.title}.</p>
    </div>
  )
}

/* /clear confirm (Proposed). A Home chat loses its lines and keeps its title. A teammate chat loses the typed lines and replies;
   run results stay, since they are the jobs' records (Settings > Monitor). Nothing clears without this confirm. */
export function ClearConfirm({ ask, onClose }) {
  const { state, dispatch, notify } = useStore()
  const chat = ask.chatId ? state.chats.find(c => c.id === ask.chatId) : null, t = ask.teammateId ? TEAMMATE[ask.teammateId] : null
  if (!chat && !t) return null
  const clear = () => {
    if (chat) dispatch({ type: 'chatClear', id: chat.id })
    else dispatch({ type: 'teamClear', id: t.id, jobIds: jobsOf(state, t.id).map(a => a.id) })
    onClose(); notify('Chat cleared')
  }
  return (
    <Modal title={chat ? 'Clear this chat?' : `Clear your chat with ${t.name}?`} onClose={onClose} size="small"
      foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={onClose}>Cancel</button><button className="btn danger fill" onClick={clear}>Clear chat</button></span></>}>
      <p>{chat ? `Every line in "${chat.title}" goes.` : `Your messages and ${t.name}'s replies go.`} Drafts, bookings and reminders it made stay{chat ? '' : ', and so do run results'}.</p>
    </Modal>
  )
}
