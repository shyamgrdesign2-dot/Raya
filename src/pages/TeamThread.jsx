import { useEffect, useRef } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { flags } from '../app/flags'
import { canAccessThreadChat } from '../features/threads/thread-access'
import { CUSTOMERS } from '../data'
import { JOURNEY_IDS, isOpen, journeyById, runsAt, stageOf } from '../journey'
import { Choices, Composer, Empty, MoreMenu, useFootSpace, useMedia } from '../components/ui'
import Face, { FaceStack } from '../components/Face'
import { DraftCard, UpdateCard } from '../components/Outputs'
import { UserLine } from '../components/Assist'
import { PageHead } from '../components/PageHead'
import { mentionList } from '../mentions'
import { recipientOf } from '../model'
import { rel } from '../time'
import { TEAMMATE, nameOf } from '../teammates'
import { EXPLAIN, PLAYBOOKS, TAG, fill, hiredAll, threadMateOf as mateOf, playbookById, threadById, threadLine, threadMates, threadsOf } from '../handoff'

/* Team threads (Proposed, 16 Oct 2026, after x.ai/bot "Connect the Bots"). #/team-thread lists them, #/team-thread/new starts one,
   #/team-thread/<id> is 1 thread. Teammates hand work to each other on their own (handoff.js, played by the store's tick); the 1 thing
   that leaves Raya (a draft email, a CRM update) waits for your approval on the same cards as Review, under the admin write rules. */

const names = (s, ids) => { const xs = ids.map(id => nameOf(s, TEAMMATE[id])); return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1) }

// A playbook's sub line: who leads, and who is not on your team yet (they are offered inline when it starts).
function playSub(s, p) {
  const hired = new Set(hiredAll(s))
  // Names only, the lead first; '+Demo Engineer' marks someone you would hire when it starts.
  return p.members.map(id => (hired.has(id) ? '' : '+') + nameOf(s, TEAMMATE[id])).join(', ')
}

export function TeamThreads({ isNew }) {
  const { state, go, startThread, setInviteOpen, track } = useStore()
  const scopedThreads = flags.shell && flags.pages.threads
  const list = threadsOf(state).filter(thread => !scopedThreads || canAccessThreadChat(thread, state.user?.Id))
  const start = (goal, from) => go('/team-thread/' + startThread(goal, { from }))
  const starters = (
    <div className="team-thread-start stack16">
      <Choices question={list.length ? 'Start from a playbook' : undefined} label="Playbooks" submitLabel="Start" autoFocus={!list.length || isNew}
        options={PLAYBOOKS.map(p => ({ value: p.id, label: p.title, sub: playSub(state, p) }))} picked={null} onSubmit={id => start(playbookById(id).title, 'playbook')} />
      <div className="team-thread-own"><Composer onSend={g => start(g, 'threads_page')} placeholder="Or describe a goal" mentions={mentionList(state)} /></div>
    </div>
  )
  return (
    <>
      <PageHead title="New team thread" hero>{list.length > 0 && !isNew && <button className="btn" onClick={() => go('/team-thread/new')}><Icon name="plus" />New team thread</button>}</PageHead>
      <div className="page-body narrow">
        {!list.length ? (
          <div className="team-thread-empty">
            <span className="team-thread-empty-faces" aria-hidden="true"><FaceStack mates={['isha', 'gagan', 'sachin'].map(id => ({ t: mateOf(state, id) }))} size={48} dot={false} /></span>
            <h3 title={EXPLAIN}>Put agents on 1 goal</h3>
            {starters}
          </div>
        ) : (
          <div className="stack16">
            {isNew && <section className="card">{starters}</section>}
            <div className="explore-list" role="list">{list.map(t => (
              <button key={t.id} role="listitem" className="explore-row team-thread-row" onClick={() => go('/team-thread/' + t.id)}>
                <FaceStack mates={threadMates(state, t)} size={24} label={names(state, t.memberIds)} />
                <span className="min-width-0 grow explore-text"><b className="truncate">{t.title}</b><small className={'truncate ' + (t.status === 'working' ? 'team-thread-live-text' : 'muted')}>{threadLine(state, t)}</small></span>
                <small className="faint nowrap">{rel(t.createdAt)}</small>
              </button>
            ))}</div>
          </div>
        )}
        {/* Growth loop (Proposed): teammates work as a team here, so this is where people bring theirs. */}
        <p className={'muted small row gap8 wrap mt24' + (list.length ? '' : ' team-thread-invite')}><button className="link-button" onClick={() => { track('invite_prompt_clicked', { from: 'team_threads' }); setInviteOpen(true) }}>Invite a teammate</button></p>
      </div>
    </>
  )
}

export function TeamThread({ id }) {
  const { state, go, dispatch, notify, answerThread, resumeThread } = useStore()
  const phone = useMedia('(max-width: 640px)')
  const end = useRef(), foot = useRef()
  const scopedThreads = flags.shell && flags.pages.threads
  const entry = threadById(state, id)
  const t = !scopedThreads || canAccessThreadChat(entry, state.user?.Id) ? entry : null
  const count = t?.messages.length || 0
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [count, t?.status])
  useFootSpace(foot)
  if (!t) return <><PageHead back="/team-thread" title="Thread not found" /><Empty title="This thread was deleted" body="Drafts it made are still in Review." /></>
  const mates = threadMates(state, t)
  const add = hiredAll(state).filter(x => !t.memberIds.includes(x))
  // Journeys (Proposed, 19 Oct 2026): a thread on an account opens that account's open run, or starts one (renewal for a customer).
  const jRun = t.accountId && runsAt(state, t.accountId).find(isOpen), jKind = CUSTOMERS.includes(t.accountId) ? 'renewal' : 'newlogo'
  const journeyItem = t.accountId ? [jRun ? { label: 'Open journey run', icon: 'journey', sub: stageOf(journeyById(state, jRun.journeyId), jRun.stageId)?.name, onClick: () => go('/journeys/r/' + jRun.id) }
    : { label: 'Track as a journey', icon: 'journey', sub: jKind === 'renewal' ? 'Renewal' : 'New logo', onClick: () => { dispatch({ type: 'journeyStart', journeyId: JOURNEY_IDS[jKind], accountIds: [t.accountId], from: 'Team thread' }); notify('Journey run started for this company.') } }, '-'] : []
  const more = [
    ...journeyItem,
    { heading: 'Add agent' },
    ...(add.length ? add.map(x => ({ label: nameOf(state, TEAMMATE[x]), sub: TEAMMATE[x].role, lead: <Face teammate={mateOf(state, x)} size={24} dot={false} />, onClick: () => { dispatch({ type: 'threadAddMate', id: t.id, tid: x }); notify(s => `${nameOf(s, TEAMMATE[x])} joined this thread`) } }))
      : [{ label: 'New job', icon: 'botAdd', sub: 'Everyone on your team is here', onClick: () => go('/agents/marketplace') }]),
    '-',
    { label: 'Delete thread', icon: 'trash', danger: true, sub: 'Drafts in Review stay there', onClick: () => { dispatch({ type: 'threadDelete', id: t.id }); go('/chats'); notify('Thread deleted. Drafts in Review stay there.') } },
  ]
  // A status line is live while its teammate works and has not posted their piece yet.
  const rows = t.messages.map((m, i) => {
    if (m.role === 'user') return <UserLine key={m.id} m={m} />
    if (m.role === 'system') return <p key={m.id} className="team-thread-system">{fill(state, m.text)}</p>
    if (m.role === 'status') {
      const w = m.to || m.from
      const live = t.status === 'working' && (t.working || []).includes(w) && !t.messages.slice(i + 1).some(x => x.from === w && (x.k === 'piece' || x.k === 'outcome' || x.k === 'learn'))
      return <Status key={m.id} m={m} live={live} />
    }
    return <MateMsg key={m.id} t={t} m={m} onAnswer={v => answerThread(t.id, m.id, v)} onResume={() => resumeThread(t.id)} />
  })
  // While a teammate writes their piece (no live status line), their face and 3 dots show at the end.
  const next = t.status === 'working' ? t.script[t.step] : null
  const writing = next && next.k !== 'status' && next.from && !(t.working || []).length
  const ph = t.status === 'asking' ? 'Answer the question above first' : t.status === 'working' ? 'Agents are handing off' : t.status === 'stopped' ? 'Stopped. Add credits to go on' : 'Give the team a next step'
  return (
    <div className="message">
      <div className="message-main">
        <PageHead className="agent-chat-top team-thread-top" back={phone ? '/team-thread' : undefined} title={<span className="row gap8 min-width-0 agent-chat-title">
          <FaceStack mates={mates} size={24} label={names(state, t.memberIds)} /><b className="truncate agent-chat-name" title={t.goal}>{t.title}</b></span>}>
          <MoreMenu items={more} width={260} label="Thread: more actions" />
        </PageHead>
        <div className="chat grok">
          <div className="thread">
            <div className="thread-col agent-chat-thread team-thread-thread" role="log" aria-live="polite">
              <p className="team-thread-system">{names(state, t.memberIds) || 'Your agents'} · {TAG}</p>
              {rows}
              {writing && <div className="team-thread-writing" aria-label={`${nameOf(state, TEAMMATE[next.from])} is writing`}><Face teammate={mateOf(state, next.from)} size={24} state="working" /><span className="team-thread-dots" aria-hidden="true"><i /><i /><i /></span></div>}
              <div ref={end} />
            </div>
          </div>
          <div className="chat-foot agent-chat-foot" ref={foot}>
            <Composer onSend={text => dispatch({ type: 'threadSay', id: t.id, text })} placeholder={ph} disabled={t.status !== 'done'} mentions={mentionList(state)} />
          </div>
        </div>
      </div>
    </div>
  )
}

// 'Deal Manager is asking Renewals Manager for Brightline's usage…' with the 2 faces. Live: a pulsing blue dot. Done: a quiet check.
function Status({ m, live }) {
  const { state } = useStore()
  const from = mateOf(state, m.from), to = m.to && m.to !== m.from ? mateOf(state, m.to) : null
  return (
    <div className={'team-thread-status' + (live ? ' live' : '')}>
      <span className="team-thread-status-faces" aria-hidden="true"><Face teammate={from} size={24} dot={false} />{to && <><Icon name="arrowR" className="faint" /><Face teammate={to} size={24} dot={false} /></>}</span>
      <span className="grow min-width-0">{fill(state, m.text)}</span>
      {live ? <i className="state-dot working" role="img" aria-label="working now" title="Working now" /> : <Icon name="check" className="faint" />}
    </div>
  )
}

// A teammate's line: who, what they found, and for an ask, lettered choices. A learn line carries the quiet memory chip.
function MateMsg({ t, m, onAnswer, onResume }) {
  const { state, go } = useStore()
  const who = m.from ? mateOf(state, m.from) : null
  const ask = m.k === 'hire' || m.k === 'who'
  return (
    <div className={'answer team-thread-message' + (ask ? ' meet-question' : '')}>
      <div className="row gap8 team-thread-who">
        {who ? <Face teammate={who} size={24} dot={false} /> : <span className="team-thread-raya" aria-hidden="true"><Icon name="spark" /></span>}
        <b>{who ? who.name : 'Raya'}</b>{who && <small className="muted truncate">{who.role}</small>}
      </div>
      <p>{fill(state, m.text)}</p>
      {m.lines && <ul className="team-thread-lines">{m.lines.map((l, i) => <li key={i}>{fill(state, l)}</li>)}</ul>}
      {ask && <Choices label={fill(state, m.text)} options={m.options.map(o => ({ ...o, label: fill(state, o.label), sub: o.sub && fill(state, o.sub) }))} picked={m.picked ?? null} onSubmit={onAnswer} autoFocus={m.picked == null} />}
      {m.outcome && <Outcome m={m} />}
      {m.memory && <button className="chip team-thread-memory" onClick={() => go('/settings/memory')} title="See it in Settings > Memory"><Icon name="notes" />Updated memory for {nameOf(state, TEAMMATE[m.memory])}</button>}
      {m.k === 'stop' && !m.resumedAt && <div className="row gap8 wrap">
        <button className="btn secondary" onClick={() => go('/settings/billing?from=out_of_credits&back=' + encodeURIComponent('/team-thread/' + t.id))}><Icon name="wallet" />Add credits</button>
        <button className="btn" onClick={onResume}><Icon name="play" />Resume</button>
      </div>}
    </div>
  )
}

/* The 1 thing that leaves Raya: the same Review cards, so approving here or in Review is 1 action. A draft sends only on Approve and
   send; a CRM update follows the admin's Access, Write rules and kill switch (UpdateCard, admin.js updateGate). */
function Outcome({ m }) {
  const { state, go } = useStore()
  const rec = m.outcome.kind === 'draft' ? (state.drafts || []).find(d => d.id === m.outcome.id) : (state.reviewItems || []).find(u => u.id === m.outcome.id)
  if (!rec) return <p className="small muted">This {m.outcome.kind === 'draft' ? 'draft' : 'update'} was removed.</p>
  if (m.outcome.kind === 'update') return <div className="team-thread-out"><UpdateCard u={rec} origin="thread" primary />{rec.status === 'pending' && <ReviewLink go={go} />}</div>
  if (rec.status === 'pending') return <div className="team-thread-out"><DraftCard draft={rec} mode="review" /><ReviewLink go={go} /></div>
  return <p className={'row gap6 small ' + (rec.status === 'sent' ? 'ok' : 'muted')}><Icon name={rec.status === 'sent' ? 'checkCircle' : 'x'} />{rec.status === 'sent' ? `Approved. Sent to ${recipientOf(rec).name}. Sending is simulated.` : 'Skipped. Nothing was sent.'}</p>
}
const ReviewLink = ({ go }) => <small className="muted">Also waits in <button className="link-button" onClick={() => go('/review')}>Review</button>.</small>
