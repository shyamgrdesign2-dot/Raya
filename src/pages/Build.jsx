import { Fragment, useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Composer, Segmented, useMedia } from '../components/ui'
import { PageHead } from '../components/PageHead'
import { Surface } from '../genui/Surface'
import { ROLES, answerFrom, answersOf, pending, questionsFor, read, suggestFor } from '../blueprint/questions'
import { domainOf, pageOf, research, researchText } from '../blueprint/research'
import { blueprint } from '../blueprint/generate'
import { readSheet } from '../blueprint/ingest'
import { filesSurface, planSurface, profileSurface, proposalSurface, questionSurface, researchSurface } from '../blueprint/surfaces'
import { applyItem, blockOf, knownFields, snapshot, stateOf, undoBuild } from '../blueprintApply'
import { parseCsv } from '../contactImport'
import { fmtSize } from '../uploads'
import { useCs } from '../data/crmSettings'
import { useAutos } from '../data/automations'
import { isAdmin } from '../admin'
import { BrandMark, Icon as RayaIcon } from '../components/icons'
import { Button } from '../components/ui/button'
import { BuildFocus } from '../features/first-run-wave'

/* Build your CRM: the onboarding, as a conversation (11 Nov 2026). The history of the asks, all Mothi's, same day:
     "to make it liquid saas"                                    say how the business runs, Raya proposes the setup
     "make it clean & purposeful progressing onboarding"          after first.new: 1 line and 1 box to start
     "too cliche saas onboarding not like chatgpt"                the 4-step wizard went; this took its place
     "think conversational first", "show followup nudges like this [Attio's chat] and wisely utilize the steps for truly agentic ui"
   Then "use this [CopilotKit/generative-ui, A2UI] for more generative agentic ui to show interactive experience instead of plain
   text": every reply of Raya's is now a surface, data that genui/Surface.jsx draws and that sends actions back (blueprint/surfaces.js).
   So it is a Raya chat, built from the same parts as every other chat in the app (pages/AgentChat.jsx): the thread, your bubbles,
   Raya's answers, the work steps, the suggestions above the composer, and 1 approval card.
     Research   the sign-up email's domain is looked up first, and Raya shows what it found and asks if it is right.
     Start      with no company site to read: 1 line, 1 prompt box.
     Thread     your words; Raya's plan as steps that tick as it goes; what it took from your words, each with what it will add.
     Questions  only what you did not say, 1 at a time, as a card: each option says what picking it does. Pick, or type.
     Proposal   the setup as a list you untick from, then 1 card: Build it, Not now. Nothing is added before that.
     Building   the steps tick 1 by 1 as each thing is made.
     After      nudges for the next move: open what was made, bring your data, go to Home. Paste a sheet into the box to bring data.
   Raya never picks for you: a reply it cannot read is said so, and the question stays.
   3 seats (blueprint/questions.js ROLES): admin, account manager, SDR. The start has the demo's seat switch.
   The proposal is rule-based (src/blueprint), the stand-in for a model, and the footer says nothing is added until you say so.
   state.build = { as, src, noResearch, first, text, docs: [{ name, text }], picked, turns, reask, off, later, wantSheet, sheet: { name, text }, done, before, closed }.
   home: shown as a new workspace's Home (pages/Workspace.jsx): it can be skipped, and it ends by going to Home. No new CSS. */
const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const isSheet = t => { const lines = t.trim().split('\n').filter(Boolean); return lines.length > 1 && lines.every(l => /[,\t]/.test(l)) }
const STOP = /^(no|nope|nothing( else)?|none( of these)?|that is all|that's all|thats all|done|no more)\.?$/i

export function Build({ home, modern = false }) {
  const { state, dispatch, go, notify } = useStore()
  useCs(); useAutos()
  const still = useMedia('(prefers-reduced-motion: reduce)'), end = useRef()
  const b = state.build || {}, put = patch => dispatch({ type: 'set', key: 'build', value: { ...b, ...patch } })
  const text = b.text || '', picked = b.picked || {}, turns = b.turns || [], done = b.done || {}
  const role = !modern && ROLES[b.as] ? b.as : 'admin', R = ROLES[role], QS = questionsFor(role)
  const [busy, setBusy] = useState(null)
  const close = () => { put({ closed: true }); go('/home') }
  /* Files dropped, attached or pasted into the box (the composer reads them in the browser, uploads.js). 3 kinds:
       a sheet (CSV, TSV)       its columns and rows join the setup, as a pasted sheet does;
       text Raya can read        it is read like something you said, and what Raya takes from it names the file;
       anything else             a PDF, a Word file, an image: this build cannot read them. Raya keeps the name and says so.
     Returns what to store and the cards to show. */
  const KIND = f => f.error ? ['no', f.error] : f.readable && ['csv', 'tsv'].includes(f.ext) ? ['sheet', 'Read as a sheet. Its columns and rows are in your setup below.']
    : f.readable ? ['text', 'Read. What I took from it is in your business card, with this file named.']
    : [ 'no', /^(png|jpe?g|gif|webp|heic|svg)$/.test(f.ext) ? 'An image. This prototype cannot read images, so I kept only its name.' : `A ${f.ext ? f.ext.toUpperCase() : 'file'} I cannot read in this prototype. Paste its text, or tell me what it says.`]
  const takeFiles = files => { const cards = files.map(f => ({ name: f.name, size: fmtSize(f.size), how: KIND(f)[0], note: KIND(f)[1] }))
    const sheetFile = files.find(f => KIND(f)[0] === 'sheet'), docs = files.filter(f => KIND(f)[0] === 'text').map(f => ({ name: f.name, text: f.text }))
    return { cards, docs, sheet: sheetFile ? { name: sheetFile.name.replace(/\.(csv|tsv)$/i, ''), text: sheetFile.text } : null } }
  const start = (t, o) => { const got = takeFiles(o?.files || []), said = o?.files?.length && /^Look at /.test(t) ? '' : t.trim()
    put({ first: t.trim(), text: [said, ...got.docs.map(d => d.text)].join(' ').trim() || t.trim(), src: null, picked: {}, turns: got.cards.length ? [{ files: got.cards }] : [], reask: [], off: {}, later: false, wantSheet: false, sheet: got.sheet, docs: got.docs }) }
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [turns.length, busy?.k, Object.keys(done).length, text])

  /* Before anything is asked: the sign-up email gives the company's domain, and Raya shows what a research agent found there
     (blueprint/research.js; a sample in this prototype, and marked so). 1 card asks if it is right. Yes: the facts become what
     Raya works from, each still tied to its page. Not quite: the 1-line start below. Only the admin seat, who sets up the business. */
  const email = state.user?.Email || '', found = role === 'admin' ? research(domainOf(email)) : null, src = b.src && found?.domain === b.src ? found : null
  const mobileNote = 'Easier on a computer. Your place is saved.'
  const backHome = () => go('/home')
  if (modern && !isAdmin(state)) return <BuildFocus description="Workspace admins can set up the CRM." meta="" onBack={backHome}>
    <p className="raya-build-mobile-note">Ask your admin about your workspace setup.</p>
  </BuildFocus>
  if (modern && !text && (!found || !b.showResearch || b.noResearch)) return (
    <BuildFocus description="Describe how you sell. Raya proposes a setup you can review." meta={mobileNote} onBack={backHome}>
      <section className="raya-build-start" aria-labelledby="raya-build-prompt">
        <div className="raya-build-start-identity">
          <span className="raya-build-tile"><BrandMark size="md" /></span>
          <div><h2 id="raya-build-prompt">How does your business work?</h2><p>Tell Raya what you sell and how your team tracks deals.</p></div>
        </div>
        <Composer plain onSend={start} placeholder="Describe how your business runs" />
        <div className="raya-build-examples" aria-label="Example descriptions">{R.examples.map(([label, example]) =>
          <Button key={label} type="button" variant="outline" onClick={() => start(example)}><RayaIcon name="spark" size="sm" />{label}</Button>)}</div>
        {found && !b.noResearch && <div><Button type="button" variant="ghost" onClick={() => put({ showResearch: true })}>Review sample research</Button></div>}
        <p className="raya-build-trust"><RayaIcon name="shield" variant="bulk" size="sm" />Nothing is added until you approve it.</p>
      </section>
    </BuildFocus>
  )
  const ThreadFrame = modern ? 'div' : Fragment
  const frameProps = modern ? { className: 'raya-build-thread' } : {}
  const seats = <Segmented size="sm" label="See it as" value={role} onChange={v => put({ as: v })} opts={Object.entries(ROLES).map(([id, r]) => ({ id, label: r.label }))} />
  if (!text && found && !b.noResearch) return (
    <ThreadFrame {...frameProps}>
      <PageHead title="Build your CRM" back={home ? undefined : '/home'}>{!modern && seats}{home && <button className="btn ghost sm" onClick={close}>Skip for now</button>}</PageHead>
      {modern && <p className="raya-build-mobile-note">{mobileNote}</p>}
      <div className="chat grok">
        <div className="thread">
          <div className="thread-col agent-chat-thread" role="log" aria-live="polite" aria-label="You and Raya">
            <Surface spec={planSurface({ domain: found.domain, confirming: true })} />
            <div className="answer"><Surface spec={researchSurface({ email, r: found })} onAction={name => name === 'confirmResearch'
              ? put({ first: `Yes, that is us: ${found.domain}`, text: researchText(found), src: found.domain, picked: {}, turns: [], reask: [], off: {}, later: false, wantSheet: false, sheet: null })
              : put({ noResearch: true })} /></div>
          </div>
        </div>
        <div className="chat-foot agent-chat-foot">
          <Composer plain onSend={start} placeholder="Or say how your business runs: type, use the mic, or drop a file" />
          <p className="fallible">Nothing is added until you say Build it. Every build has Undo.</p>
        </div>
      </div>
    </ThreadFrame>
  )

  // The start has no page bar, like Home: the line is the page's 1 heading.
  if (!text) return (
    <div className="scroll grok">
      <div className="hero home-hero">
        <h1>{R.line}</h1>
        <div className="home-compose"><Composer key={role} plain big autoFocus onSend={start} placeholder={R.placeholder} />
          <p className="home-fall">Type it, say it with the mic, or drop a file. Nothing is added until you say so.</p></div>
        <div className="starters home-chips">{R.examples.map(([label, t]) => <button key={label} className="starter" title={t} onClick={() => start(t)}><Icon name="spark" /><span className="truncate">{label}</span></button>)}</div>
        {/* The demo's seat switch: the same flow as each of the 3 people who meet it. */}
        <div className="row gap8 wrap center"><span className="small muted">See it as</span>{seats}</div>
        {found && b.noResearch && <button className="btn ghost sm" onClick={() => put({ noResearch: false })}>Use what Raya found on {found.domain}</button>}
        {home && <button className="btn ghost sm" onClick={close}>Skip for now</button>}
      </div>
    </div>
  )

  const heard = read(text, role).heard, todo = pending(text, picked, role), ask = todo[0] || null, ans = answersOf(text, picked, role), off = b.off || {}
  const opt = (q, v) => q.options.find(o => o[0] === v) || [v, v, '', v]
  const sheet = b.sheet ? readSheet(b.sheet.name, parseCsv(b.sheet.text.replace(/\t/g, ',')), knownFields()) : null
  const naming = !!sheet && !sheet.problem && sheet.isNew && !b.sheet.name
  const link = it => it.cmd.name === 'addAutomation' ? '/automations/' + done[it.id]?.autoId : it.cmd.name === 'addField' ? '/settings/data-model' : '/crm/' + (it.cmd.object?.id || it.cmd.id || it.cmd.object)
  // Where a phrase was read: a page of the company's site, or a file you dropped. '' when the words are your own.
  const where = ph => { const page = pageOf(src, ph), doc = (b.docs || []).find(d => d.text.toLowerCase().includes(String(ph).toLowerCase())); return page ? ` on the ${page}` : doc ? ` in ${doc.name}` : '' }
  // The setup, each item with its state, so the agent's surfaces (blueprint/surfaces.js) are built from plain data.
  const items = [...blueprint(ans, role), ...(role === 'admin' && sheet && !sheet.problem && !naming ? sheet.items : [])].filter((x, i, all) => all.findIndex(y => y.id === x.id) === i)
    .map(it => { const st = stateOf(it, done); return { ...it, state: st, block: st === 'blocked' ? blockOf(it) : '', link: st === 'added' && it.cmd ? link(it) : null } })
  const can = items.filter(it => it.cmd && it.state === 'open'), open = can.filter(it => !off[it.id]), added = items.filter(it => it.state === 'added'), settled = !todo.length

  /* Build it. Each change is made 1 at a time, a beat apart, so the plan's last step ticks as the work is done (at once, with reduced
     motion). Every tick writes the whole build state, so a reload mid-build keeps what was made and Undo still takes all of it back. */
  const build = async list => { const before = b.before || snapshot(), next = { ...done }; let k = 0
    for (const it of list) { if (stateOf(it, next) !== 'open') continue
      setBusy({ k, of: list.length, title: it.title }); if (!still) await new Promise(r => setTimeout(r, 180))
      next[it.id] = applyItem(it); k++; dispatch({ type: 'set', key: 'build', value: { ...b, done: { ...next }, before, later: false } }) }
    setBusy(null); notify(`${n(k, 'change')} made.`) }

  // 1 answer joins the thread as your message, and Raya says what it adds.
  const answer = (q, vals) => put({ picked: { ...picked, [q.id]: q.multi ? vals : vals[0] }, turns: [...turns.filter(t => t.q !== q.id), { q: q.id, v: vals }], later: false })
  /* What a control on a surface sends back (genui/Surface.jsx). The agent names the action; only these do anything. */
  const act = (name, c = {}) => { const q = c.q && QS.find(x => x.id === c.q)
    if (name === 'answer' && q) return answer(q, c.values || [])
    if (name === 'set' && q) return put({ picked: { ...picked, [q.id]: c.value }, later: false })
    if (name === 'reask' && q) return put({ picked: Object.fromEntries(Object.entries(picked).filter(([k]) => k !== q.id)), turns: turns.filter(t => t.q !== q.id), reask: [...(b.reask || []), q.id] })
    if (name === 'toggle') return put({ off: { ...off, [c.id]: !c.on } })
    if (name === 'build') return build(open)
    if (name === 'later') return put({ later: true })
    if (name === 'resume') return put({ later: false })
    if (name === 'undo') { undoBuild(b); put({ done: {}, before: null }); return notify('Build undone.') }
    if (name === 'go' && c.to) return go(c.to) }
  /* Something typed in the box. In order: a sheet's rows; a name for a new list; an answer to the question on screen; more about the
     business, read again. If none of these, Raya says so and the question stays. It never picks for you. */
  const reply = (typed, o) => { const t = typed.trim(); if (!t || busy) return
    if (o?.files?.length) { const got = takeFiles(o.files), said = /^Look at /.test(t) ? '' : t
      return put({ text: [text, said, ...got.docs.map(d => d.text)].filter(Boolean).join(' '), docs: [...(b.docs || []), ...got.docs], ...(role === 'admin' && got.sheet ? { sheet: got.sheet, wantSheet: false } : {}), turns: [...turns, { me: t, files: got.cards }], later: false }) }
    if (role === 'admin' && isSheet(t)) return put({ sheet: { name: '', text: t }, wantSheet: false, turns: [...turns, { me: `${t.split('\n')[0]} … ${n(t.trim().split('\n').length - 1, 'row')}`, sheet: true }], later: false })
    if (naming) return put({ sheet: { ...b.sheet, name: t }, turns: [...turns, { me: t, named: true }] })
    if (ask?.multi && STOP.test(t)) return answer(ask, [])
    const got = ask ? answerFrom(ask, t) : []
    if (got.length) return answer(ask, got)
    const more = `${text} ${t}`, news = pending(more, picked, role).length < todo.length || blueprint(answersOf(more, picked, role), role).length > items.filter(it => !it.id.startsWith('import') ).length
    put({ ...(news ? { text: more } : {}), turns: [...turns, { me: t, miss: !news }], later: false }) }

  const firstList = added.find(it => it.cmd.name === 'addObject'), firstJob = added.find(it => it.cmd.name === 'addAutomation')
  // The nudges above the box: always the next useful moves.
  const nudges = busy || naming || ask ? [] : [can.length > 0 && b.later && { label: 'Build it now', icon: 'check', run: () => build(open) },
      firstList && { label: `Open ${firstList.title}`, icon: 'record', run: () => go(firstList.link) },
      firstJob && { label: 'Open the follow-up job', icon: 'flow', run: () => go(firstJob.link) },
      role === 'admin' && !b.sheet && !b.wantSheet && { label: 'Bring my data', icon: 'upload', run: () => put({ wantSheet: true, turns: [...turns, { me: 'Bring my data', want: true }] }) },
      home && (!open.length || b.later) && { label: 'Go to Home', icon: 'arrowR', run: close }].filter(Boolean)
  // A question you asked to change comes back as a question.
  const reask = (b.reask || []).map(id => QS.find(q => q.id === id)).find(q => q && picked[q.id] == null), asking = ask || reask || null

  return (
    <ThreadFrame {...frameProps}>
      <PageHead title={role === 'admin' ? 'Build your CRM' : 'Set up Raya'} back={home ? undefined : '/home'}>
        <button className="btn ghost sm" onClick={() => start('')}>Start again</button>{home && <button className="btn ghost sm" onClick={close}>Skip for now</button>}
      </PageHead>
      {modern && <p className="raya-build-mobile-note">{mobileNote}</p>}
      <div className="chat grok">
        <div className="thread">
          <div className="thread-col agent-chat-thread" role="log" aria-live="polite" aria-label="You and Raya">
            <p className="bubble">{b.first || text}</p>
            <Surface spec={planSurface({ domain: src?.domain, questionsLeft: asking ? Math.max(todo.length, 1) : 0, changes: items.filter(it => it.cmd).length, open: open.length, added: added.length, busy })} />
            <div className="answer"><Surface onAction={act} spec={profileSurface({ seat: R.one, questions: QS, picked, heard: Object.fromEntries(Object.entries(heard).filter(([id]) => !(b.reask || []).includes(id) || picked[id] != null)), values: ans.values, where })} /></div>

            {turns.map((t, i) => { const q = t.q && QS.find(x => x.id === t.q)
              if (q) return [<div key={i + 'q'} className="answer"><p>{q.ask}</p></div>,
                <div key={i + 'a'} className="bubble-wrap"><p className="bubble">{t.v.length ? t.v.map(v => opt(q, v)[1]).join(', ') : 'None of these'}</p><button className="link-button" aria-label={`Change: ${q.ask}`} onClick={() => act('reask', { q: q.id })}>Change</button></div>,
                t.v.length > 0 && <div key={i + 'r'} className="answer"><p>{t.v.map(v => opt(q, v)[2]).join(' ')}</p></div>]
              if (t.files) return [t.me && <p key={i + 'm'} className="bubble">{t.me}</p>, <div key={i + 'f'} className="answer"><Surface spec={filesSurface(t.files)} />
                {t.files.some(f => f.how === 'sheet') && sheet && !sheet.problem && <p>{n(sheet.count, 'row')}, {n(sheet.columns.length, 'column')}. {sheet.because}</p>}</div>]
              return [<p key={i + 'm'} className="bubble">{t.me}</p>,
                <div key={i + 'r'} className="answer"><p>{t.want ? 'Paste the rows into the box below, with the header row. I read them in this browser.'
                  : t.sheet ? (sheet?.problem || (sheet ? `${n(sheet.count, 'row')}, ${n(sheet.columns.length, 'column')}. ${sheet.because}${naming ? ' What should I call this list?' : ''}` : 'That sheet was removed.'))
                  : t.named ? `${t.me} it is. I added it to your setup below.` : t.miss ? 'I did not catch that. Pick an answer above, or say it another way.' : 'Noted. I added that to your setup.'}</p></div>] })}

            {asking && <div className="answer"><Surface key={asking.id} onAction={act} spec={questionSurface(asking, Math.max(todo.length, 1), suggestFor(asking, ans.values))} /></div>}
            {settled && !reask && <div className="answer"><Surface onAction={act} spec={proposalSurface({ items, off, words: R, busy, later: b.later })} /></div>}
            <div ref={end} />
          </div>
        </div>
        <div className="chat-foot agent-chat-foot">
          {nudges.length > 0 && <div className="starters agent-chat-chips" aria-label="Suggested next moves">{nudges.map(x => <button key={x.label} className="starter" onClick={x.run}><Icon name={x.icon || 'reply'} /><span className="truncate">{x.label}</span></button>)}</div>}
          <Composer key={turns.length} plain onSend={reply} disabled={!!busy} placeholder={naming ? 'Name this list' : b.wantSheet ? 'Paste your rows here, or drop the file' : asking ? 'Or say it: type, use the mic, or drop a file' : 'Tell Raya more, or drop a sheet, a doc or an image'} />
          <p className="fallible">Nothing is added until you say Build it. Every build has Undo.</p>
        </div>
      </div>
    </ThreadFrame>
  )
}
