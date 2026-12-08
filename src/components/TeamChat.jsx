import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { isAdmin } from '../admin'
import { COMMANDS } from '../revops/commands'
import { ENTITIES } from '../revops/schema'
import { STARTERS, nextFor, parseCommand } from '../revops/parse'
import { Composer, SettingsSection } from './ui'
import ApprovalCard from './ApprovalCard'
import { EntityForm, show, useRevOps } from './RevOps'
import { Reasoning } from './Reasoning'
import Face from './Face'
import { TEAMMATE } from '../teammates'
import { Icon as RayaIcon } from '@/components/icons'
import { Button } from '@/components/ui/button'

/* Settings by chat (11 Nov 2026, after DreamTeam's Admin Assistant, at Mothi's ask; made generic the same day). Admins only.
   Say what you need; the sentence becomes 1 command (revops/parse.js). Raya shows it as an approval card before anything is saved:
   every field, and where its value came from. Edit details opens the same fields as the form the settings pages use (EntityForm).
   Confirm runs the command (the 1 write path, logged). Then Raya offers the fields still empty as next steps.
   A value you did not give stays empty. The card's fields, labels and empty-state words all come from the schema, so this file
   names no team, quota or rule. scope: which starters to offer ('team' | 'territories' | 'quotas' | 'routing').
   The thread lives on this page only. */
const TITLE = { team: 'Or set up your team by asking', territories: 'Or set up territories by asking', quotas: 'Or set quotas by asking', routing: 'Or set up routing by asking' }

function CommandCard({ m, onChange, onConfirm, onCancel }) {
  const { model, plan } = useRevOps(), c = m.cmd, C = COMMANDS[c.name], [edit, setEdit] = useState(false)
  const fields = C.fields.filter(f => f.key in c.fields && f.type !== 'hidden'), p = m.done ? { problems: [], creates: [] } : plan(c)
  const detail = edit && C.kind ? <EntityForm kind={C.kind} value={c.fields} model={model} only={fields.map(f => f.key)} lock={c.fields.id ? ['name'] : []} onChange={(v, k) => onChange({ ...c, fields: v, from: { ...c.from, [k]: 'from your edit' } })} />
    : <dl className="key-value key-value-box">{fields.map(f => { const v = show(model, f, c.fields[f.key]), from = c.from?.[f.key]
      return [<dt key={f.key + 't'}>{f.label}</dt>, <dd key={f.key}>{v || <span className="muted">{f.none || 'Not set'}</span>}{v && from && <small className="muted"> · {from}</small>}</dd>] })}</dl>
  const warn = p.problems[0] || p.creates.map(x => `${x.name} is a new ${ENTITIES[x.kind].label.toLowerCase()}. Confirm creates it.`)[0] || null
  return <ApprovalCard lead={<Icon name={C.icon} />} title={C.title(c.fields)} sub={fields.slice(0, 2).map(f => show(model, f, c.fields[f.key])).filter((x, i, all) => x && !(i && all[0].includes(x))).join(' · ')} meta="Waits for you"
    warn={m.done ? null : warn} detailLabel={edit ? 'Editing the details' : 'What will be saved'} detail={detail} open forceOpen={edit}
    decided={!!m.done} badge={m.done === 'cancel' ? 'Cancelled' : m.done} tone={m.done === 'cancel' ? 'later' : 'done'}
    approveLabel={p.created ? 'Confirm and create' : 'Confirm'} approveIcon="check" disabled={p.problems.length > 0} disabledWhy={p.problems[0]} onApprove={() => { setEdit(false); onConfirm() }}
    laterLabel="Cancel" onLater={onCancel} links={C.kind && <button className="link-button" onClick={() => setEdit(!edit)}><Icon name="edit" />{edit ? 'Done editing' : 'Edit details'}</button>} />
}

export function TeamChat({ scope = 'team' }) {
  const { state } = useStore(), { model, ctx, plan, run } = useRevOps()
  const [msgs, setMsgs] = useState([]), [draft, setDraft] = useState(''), mate = TEAMMATE.vad, starters = STARTERS.filter(s => s.scope === scope)
  if (!isAdmin(state)) return null
  const say = text => { const t = String(text || '').trim(); if (!t) return
    const r = parseCommand(t, model, ctx)
    setMsgs(m => [...m, { id: m.length, me: t }, r.help ? { id: m.length + 1, help: r.help, example: r.example } : r.answer ? { id: m.length + 1, answer: r.answer } : { id: m.length + 1, cmd: r }]); setDraft('') }
  const patch = (id, p) => setMsgs(m => m.map(x => x.id === id ? { ...x, ...p } : x))
  const confirm = m => { const C = COMMANDS[m.cmd.name], done = plan(m.cmd).created ? `${ENTITIES[C.kind].label} added` : C.done
    if (run(m.cmd, true)) patch(m.id, { done, next: nextFor(m.cmd, model) }) }
  return <SettingsSection id={`set-${scope}-chat`} title={TITLE[scope]} why="Say what you need. Raya shows what it will save before it saves anything.">
    <div className="stack16">
      {/* Starters (user, 8 Dec 2026): design-system outline buttons on their own row, under who answers, not beside them. */}
      <div data-teamchat-who=""><Face teammate={mate} size={24} /><b>{mate.name}</b><span>answers here</span></div>
      {!msgs.length && <div data-teamchat-starters="">{starters.map(s => <Button key={s.label} type="button" variant="outline" size="sm" onClick={() => say(s.ask)}>
        <RayaIcon name="spark" size="sm" variant="bulk" />{s.label}</Button>)}</div>}
      {msgs.map(m => m.me ? <p key={m.id} className="quote">{m.me}</p>
        : m.help ? <p key={m.id}>{m.help} <button className="link-button" onClick={() => setDraft(m.example)}>"{m.example}"</button></p>
        : m.answer ? <Reasoning key={m.id} r={m.answer} title="Who gets this lead" lead={<Icon name="flow" />} open />
        : <div key={m.id} className="stack16">
            <CommandCard m={m} onChange={cmd => patch(m.id, { cmd })} onConfirm={() => confirm(m)} onCancel={() => patch(m.id, { done: 'cancel' })} />
            {m.done && m.done !== 'cancel' && m.next?.length > 0 && <div className="stack8"><p className="small muted">What's next for {m.cmd.fields.name}?</p>
              <div className="starters">{m.next.map(t => <button key={t} className="starter" onClick={() => /[ $]$/.test(t) ? setDraft(t) : say(t)}><Icon name="arrowR" /><span className="truncate">{t.replace(/ to \$?$/, '').replace(/^Add a member to/, 'Add another to')}</span></button>)}</div></div>}
          </div>)}
      <Composer key={draft} initial={draft} onSend={say} placeholder={starters.find(s => s.example)?.example || 'Ask Raya'} />
    </div>
  </SettingsSection>
}
