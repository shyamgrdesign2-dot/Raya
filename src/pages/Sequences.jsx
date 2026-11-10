// Multi-step sequences and replies (Proposed, 19 Oct 2026): cadence.js, components/Cadence.jsx.
import { isMine, knowledgeOf } from '../knowledge'
import '../styles/cadence.css'
import { verifyOf } from '../mailguard'
import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { COLUMN_QUESTIONS } from '../data'
import { whoName } from '../model'
import { leadPeople, n } from '../outbound'
import { Menu, Modal, Toggle, Select } from '../components/ui'
import { WarmPill, capText, groupBoxes, groupRotation, groupsOf, mailboxCapText, mailboxList, sendCap, sendCheck, seqGroup, seqMailbox } from '../components/Sending'
import '../styles/mailboxes.css'
import '../styles/sequence-goal.css'

// Starter rules (Rox's "Campaign-Level Instructions" chips, 26.7s and 28.4s). A chip adds its rules to the box; the user edits them.
const RULES = [
  ['Challenges and outcomes', '- Length: under 100 words.\n- Tone: plain and friendly. Lead with outcomes, not features.\n- Name 1 business challenge the person likely has, and the result teams see once it is solved.\n- Personalise by role and company. Keep it high level.\n\nChallenges you can use:\n1. [Replace: a challenge your buyers name]'],
  ['Themed rhythm', '- Every email in this journey shares 1 theme: [Replace: your theme].\n- Each step adds 1 new idea on that theme. Never repeat the last email.\n- Under 90 words per email.'],
  ['Scenario with research', '- Open with 1 fact from the company research below.\n- Describe 1 short scenario where that fact creates work for their team.\n- In step 1, end with a question, not a meeting ask.'],
]
const LANGS = ['English', 'Hindi', 'Tamil', 'Spanish', 'French', 'German']
const LINKS = ['Google Meet', 'Zoom', 'Microsoft Teams']
const tuningOf = q => ({ rules: '', columns: [], docs: [], language: 'English', ...(q.tuning || {}),
  replies: { draft: false, autoSend: false, gapMin: 0, instructions: '', askBeforeMeeting: true, scheduling: '', attachLink: false, linkSource: 'Google Meet', ...(q.tuning?.replies || {}) } })

/* Settings (Proposed, 18 Oct 2026, after Rox's sequence Settings tab, bBZ1bg7xifw @ 0:25 to 0:26.3): the name, the mailbox this sequence
   sends from, with 'Manage mailboxes' as the last item of the picker, and that mailbox's sent today vs its cap. The approval card's From
   reads the same pick (Sending.jsx draftMailbox). */
/* Mailbox groups in the picker (Proposed, 18 Oct 2026, after the Unify reference): a group sends round robin from its warmed
   mailboxes within each cap (Sending.jsx groupRotation). The card under it names the rotation, the skipped mailboxes and why, and the
   people held at send time (Sending.jsx sendCheck: unverified or missing email). sequence.mailboxGroup holds the pick. */
export function SeqSettings({ q }) {
  const { state, go, dispatch, notify } = useStore()
  const [name, setName] = useState(q.name)
  const list = mailboxList(state), group = seqGroup(state, q), cur = seqMailbox(state, q), box = group ? null : list.find(m => m.address === cur)
  const pick = a => { dispatch({ type: 'seqUpdate', id: q.id, patch: { mailbox: a, mailboxGroup: null } }); notify(`${q.name} sends from ${a}.`) }
  const pickGroup = g => { dispatch({ type: 'seqUpdate', id: q.id, patch: { mailboxGroup: g.id, mailbox: null } }); notify(`${q.name} sends from ${g.name}.`) }
  const groups = groupsOf(state), rot = group ? groupRotation(state, q) : null
  const pending = (state.drafts || []).filter(d => d.sequenceId === q.id && d.status === 'pending')
  const held = rot ? rot.held : pending.map(d => ({ draftId: d.id, whoId: d.whoId, reason: sendCheck(state, d) })).filter(x => x.reason)
  const nameOf = id => whoName(id) || leadPeople(state).find(l => l.whoId === id)?.name || 'Someone'
  return (
    <div className="stack16">
      <section className="card set-card">
        <h4 className="sub">General</h4>
        <label className="set-line"><span className="grow min-width-0"><b>Sequence name</b></span>
          <input className="input set-pick" value={name} onChange={e => setName(e.target.value)} aria-label="Sequence name" /></label>
        <div className="set-line"><span className="grow min-width-0"><b>Mailbox</b><small className="muted">Where this sequence sends from.</small></span>
          <Menu align="right" width={300} items={[...(groups.length ? [{ heading: 'Mailbox groups' }, ...groups.map(g => { const bx = groupBoxes(state, g), w = bx.filter(m => m.ready).length
              return { label: g.name, icon: group?.id === g.id ? 'check' : 'people', sub: `${w} warmed · ${bx.length - w} skipped until warmed`, onClick: () => pickGroup(g) } }), { heading: 'Mailboxes' }] : []),
            ...list.map(m => ({ label: m.address, icon: !group && m.address === cur ? 'check' : 'mail', sub: [m.primary && 'Primary', m.kind === 'inbox' ? 'Your inbox' : m.warmup, mailboxCapText(state, m)].filter(Boolean).join(' · '), onClick: () => pick(m.address) })),
            { label: 'Manage mailboxes', icon: 'edit', onClick: () => go('/settings/sending') }]}
            trigger={({ toggle, open }) => <button className="input select-like mailbox-pick set-pick" aria-haspopup="menu" aria-expanded={open} aria-label="Mailbox for this sequence" onClick={toggle}><span className="truncate">{group ? group.name : cur}</span>{box?.primary && <span className="mailbox-primary">Primary</span>}<Icon name="chev" /></button>} />
        </div>
        <div className="row"><span className="grow" /><button className="btn primary" disabled={!name.trim() || name.trim() === q.name} onClick={() => { dispatch({ type: 'seqUpdate', id: q.id, patch: { name: name.trim() } }); notify('Sequence updated') }}>Save changes</button></div>
      </section>
      {group && <section className="card set-card" aria-label="Group rotation">
        <h4 className="sub">Sends from {group.name}</h4>
        {rot.warmed.length ? <p className="small">Rotates across {rot.warmed.length} warmed {rot.warmed.length === 1 ? 'mailbox' : 'mailboxes'}. Each stays under its own daily limit.</p>
          : <p className="small admin-warn row top gap6"><Icon name="warn" />No mailbox in this group is warmed yet, so emails send from {cur}.</p>}
        <ul className="mailbox-rotation">{rot.warmed.map(m => <li key={m.address}><Icon name="mail" /><span className="truncate small">{m.address}</span><WarmPill w={m.warmup} /><small className="muted">{mailboxCapText(state, m)}</small></li>)}</ul>
        {rot.skipped.length > 0 && <><p className="small muted mt8">Skipped until warmed: {rot.skipped.length === 1 ? '1 mailbox' : rot.skipped.length + ' mailboxes'}.</p>
          <ul className="mailbox-rotation">{rot.skipped.map(m => <li key={m.address}><Icon name="hourglass" className="faint" /><span className="truncate small muted">{m.address}</span><WarmPill w={m.warmup} /></li>)}</ul></>}
        {rot.full.length > 0 && <p className="small admin-warn row top gap6"><Icon name="warn" />{n(rot.full.length, 'email')} {rot.full.length === 1 ? 'waits' : 'wait'} for tomorrow. Every warmed mailbox reached its daily limit.</p>}
      </section>}
      <section className="card set-card" aria-label="Checked at send time">
        <h4 className="sub">Checked at send time</h4>
        <p className="small muted">{verifyOf(state).status === 'on' ? 'mailguard checks each recipient first. Bad addresses and likely typos are held.' : 'Raya checks the verified flag on file. Unverified emails are held.'} <button className="link-button" onClick={() => go('/settings/sending')}>Email validation</button></p>
        {held.length ? <ul className="mailbox-rotation">{held.map(x => <li key={x.draftId}><Icon name="lock" className="faint" /><span className="truncate small"><b>{nameOf(x.whoId)}</b> <span className="muted">held. {x.reason}</span></span></li>)}</ul>
          : <p className="small row gap6"><Icon name="checkCircle" className="ok" />{pending.length ? `All ${n(pending.length, 'waiting email')} pass.` : 'Nothing waiting to send.'}</p>}
      </section>
      <section className="card set-card">
        <h4 className="sub">Emails sent today</h4>
        <p>{box ? mailboxCapText(state, box) : capText(sendCap(state))}<span className="muted small"> from {group ? group.name : cur}</span></p>
        <button className="link-button small" onClick={() => go('/settings/sending')}>Manage mailboxes and daily limits</button>
        <small className="muted">Sending is simulated.</small>
      </section>
    </div>
  )
}

/* A searchable picker with removable chips (Rox Clever Columns, 33.8s, and Documents, 37.3s): search, "+ Create new", "Show only mine". */
function ChipPicker({ label, sub, icon, options, value, onChange, createLabel, onCreate, mineLabel }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [mine, setMine] = useState(false)
  const list = options.filter(o => (!mine || o.mine) && o.label.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="tune-block">
      <p className="row gap6"><Icon name={icon} /><b>{label}</b></p><p className="small muted">{sub}</p>
      <button className="input select-like mt8" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? 'Close' : `Add ${label.toLowerCase()}`}<Icon name="chev" className={open ? 'flip' : ''} /></button>
      {open && <div className="picker mt8">
        <div className="search row gap6"><Icon name="search" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label={'Search ' + label} autoFocus /></div>
        <ul>{list.map(o => { const on = value.includes(o.id); return <li key={o.id}><button className={'picker-row row gap8' + (on ? ' on' : '')} onClick={() => onChange(on ? value.filter(x => x !== o.id) : [...value, o.id])}><span className="grow min-width-0 truncate">{o.label}</span>{on && <Icon name="check" className="ok" />}</button></li> })}
          {!list.length && <li className="small muted padding-8">Nothing matches.</li>}</ul>
        <div className="row gap8 picker-foot"><button className="link-button small" onClick={onCreate}><Icon name="plus" />{createLabel}</button><span className="grow" /><Toggle on={mine} label={mineLabel} onChange={() => setMine(m => !m)} /><span className="small muted">{mineLabel}</span></div>
      </div>}
      {value.length > 0 && <div className="row gap6 wrap mt8">{value.map(v => { const o = options.find(x => x.id === v); return o && <span key={v} className="chip row gap4">{o.label}<button className="icon-button sm" aria-label={'Remove ' + o.label} onClick={() => onChange(value.filter(x => x !== v))}><Icon name="x" /></button></span> })}</div>}
    </div>
  )
}

/* Tuning (Rox "Agent Tuning", 26.7s to 51.2s): rules with starter chips and permission to leave them empty, account research, documents,
   language, then replies (optional) and meeting invites. Saved with 1 button, confirmed by a toast. */
export function Tuning({ q }) {
  const { state, go, dispatch, notify } = useStore()
  const [t, setT] = useState(() => tuningOf(q))
  const set = patch => setT(x => ({ ...x, ...patch })), rep = patch => setT(x => ({ ...x, replies: { ...x.replies, ...patch } }))
  const me = state.user.Id
  const cols = [...COLUMN_QUESTIONS.map((x, i) => ({ id: 'q' + i, label: x, mine: false })), ...(state.columns || []).map(c => ({ id: c.id, label: c.name || c.prompt, mine: c.ownerId === me }))]
  const docs = knowledgeOf(state).map(d => ({ id: d.id, label: d.name, mine: isMine(state, d.id) }))
  const r = t.replies
  const save = () => { dispatch({ type: 'seqUpdate', id: q.id, patch: { tuning: t } }); notify('Writing saved') }
  return (
    <div className="stack16 tune">
      <div className="tune-block">
        <p className="row gap6"><Icon name="spark" /><b>Instructions</b></p>
        <p className="small muted">Raya uses everything here to write this journey's emails.</p>
        <div className="row gap6 wrap mt8">{RULES.map(([label, text]) => <button key={label} className="chip btnchip" onClick={() => set({ rules: t.rules ? t.rules + '\n\n' + text : text })}>{label}</button>)}</div>
        <textarea className="input mt8" rows={7} value={t.rules} onChange={e => set({ rules: e.target.value })} placeholder="Brief Raya on these emails, as you would a teammate. Optional." aria-label="Instructions" />
      </div>
      <ChipPicker label="Company research" sub="Answers Raya found for each company (Companies > Add column)." icon="column" options={cols} value={t.columns} onChange={v => set({ columns: v })}
        createLabel="Create new" onCreate={() => go('/accounts?ask=')} mineLabel="Show only mine" />
      <ChipPicker label="Documents" sub="Your own documents about your company or product." icon="file" options={docs} value={t.docs} onChange={v => set({ docs: v })}
        createLabel="Connect documents" onCreate={() => go('/connectors?cat=docs')} mineLabel="Show only mine" />
      <label className="tune-block"><p className="row gap6"><Icon name="globe" /><b>Language</b></p>
        <Select className="input select mt8" value={t.language} onChange={e => set({ language: e.target.value })}>{LANGS.map(l => <option key={l}>{l}</option>)}</Select></label>
      <div className="tune-block">
        <p className="row gap6"><Icon name="reply" /><b>Replies</b><span className="small muted">(optional)</span></p>
        <div className="set-line"><span className="grow">Let Raya draft and send replies to prospects</span><Toggle on={r.draft} label="Let Raya draft and send replies" onChange={() => rep({ draft: !r.draft, ...(r.draft ? { autoSend: false } : {}) })} /></div>
        {r.draft && <>
          <div className="set-line"><span className="grow">Skip the draft and send replies on their own</span><Toggle on={r.autoSend} label="Send replies on their own" onChange={() => rep({ autoSend: !r.autoSend })} /></div>
          {r.autoSend ? <p className="small admin-warn row top gap6"><Icon name="warn" />Replies in this journey send without your approval. Sending is simulated.</p>
            : <p className="small muted">Each reply waits in Review for your approval.</p>}
          <label className="set-line"><span className="grow min-width-0">Time between replies<small className="muted">Raya waits at least this long before it replies.</small></span>
            <input type="number" min={0} className="input num-input" value={r.gapMin} onChange={e => rep({ gapMin: Math.max(0, Number(e.target.value) || 0) })} aria-label="Minutes between replies" /><span className="small muted">minutes</span></label>
          <label className="draft-field"><span className="small muted">Reply instructions</span><textarea className="input" rows={3} value={r.instructions} onChange={e => rep({ instructions: e.target.value })} placeholder="How Raya should handle replies" /></label>
          <div className="set-line"><span className="grow">Ask before booking meetings</span><Toggle on={r.askBeforeMeeting} label="Ask before booking meetings" onChange={() => rep({ askBeforeMeeting: !r.askBeforeMeeting })} /></div>
          <label className="draft-field"><span className="small muted">Booking instructions</span><textarea className="input" rows={3} value={r.scheduling} onChange={e => rep({ scheduling: e.target.value })} placeholder="How Raya should offer times and book meetings" /></label>
        </>}
      </div>
      <div className="tune-block">
        <p className="row gap6"><Icon name="calendar" /><b>Meeting invites</b><span className="small muted">(optional)</span></p>
        <div className="set-line"><span className="grow">Attach a meeting link to invites</span><Toggle on={r.attachLink} label="Attach a meeting link" onChange={() => rep({ attachLink: !r.attachLink })} /></div>
        {r.attachLink && <label className="set-line"><span className="grow">Meeting link from</span><Select className="input select set-pick" value={r.linkSource} onChange={e => rep({ linkSource: e.target.value })}>{LINKS.map(l => <option key={l}>{l}</option>)}</Select></label>}
      </div>
      <div className="row"><span className="grow" /><button className="btn primary" onClick={save}>Save changes</button></div>
    </div>
  )
}

/* Run (Rox "Activate All Steps", 58.7s to 61.4s): what starts in plain words, an option to pick steps one by one, then Confirm turns into
   Updating. Manual steps never send on their own. */
export function RunConfirm({ q, autos, onClose }) {
  const { state, dispatch, notify } = useStore()
  const autoSteps = q.steps.filter(s => s.mode === 'auto')
  const [each, setEach] = useState(true)
  const [on, setOn] = useState(() => Object.fromEntries(autoSteps.map(s => [s.id, true])))
  const [busy, setBusy] = useState(false)
  const k = each ? autoSteps.filter(s => on[s.id]).length : autoSteps.length
  const go = () => {
    setBusy(true)
    setTimeout(() => {
      const stepOn = each ? Object.fromEntries(autoSteps.filter(s => !on[s.id]).map(s => [s.id, false])) : {}
      dispatch({ type: 'seqUpdate', id: q.id, patch: { autoOn: true, active: true, stepOn } })
      notify(k ? `${n(k, 'automatic step')} on. Sending is simulated.` : 'Sequence running. Every email waits for your approval.')
      onClose()
    }, 700)
  }
  return (
    <Modal title={autos ? 'Turn on automatic steps' : 'Run this sequence'} onClose={onClose} size="medium"
      foot={<><span className="grow" /><button className="btn" onClick={onClose} disabled={busy}>Cancel</button><button className="btn primary" disabled={busy} onClick={go}>{busy ? <><span className="pulse" />Updating</> : 'Confirm'}</button></>}>
      <p className="muted">{autos ? 'Automatic steps run on their own. Manual steps wait in Review.' : 'No step sends on its own. Every email waits for your approval.'}</p>
      {autos > 0 && <>
        <div className="set-line mt12"><span className="grow">Choose steps one by one</span><Toggle on={each} label="Choose steps one by one" onChange={() => setEach(x => !x)} /></div>
        {each && <div className="stack8">{autoSteps.map(s => <label key={s.id} className="row gap8 small"><input type="checkbox" checked={!!on[s.id]} onChange={() => setOn(x => ({ ...x, [s.id]: !x[s.id] }))} />Step {q.steps.indexOf(s) + 1}: {s.subject}</label>)}</div>}
        <p className={'small mt12 row top gap6 ' + (k ? 'ok-callout' : 'muted')}><Icon name={k ? 'checkCircle' : 'info'} />{k ? `${n(k, 'step')} ${k === 1 ? 'turns' : 'turn'} on. Sending starts now, up to your daily limit (${capText(sendCap(state))}).` : 'No step picked. Nothing sends on its own.'}</p>
      </>}
    </Modal>
  )
}
