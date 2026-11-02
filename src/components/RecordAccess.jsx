import { useMemo, useState } from 'react'
import '../styles/access.css'
import Icon from '../icons'
import { useStore } from '../store'
import { Menu, Modal, Toggle, Select } from './ui'
import {
  LEVELS, NO_ACCESS_REPLY, ORG, PRIVACY_OBJECTS, TEAMS, VIA_LABEL, allRecords, levelText, personName, recordName, recordRules,
  reportsOf, ruleText, sharedBy, titleOf, trace,
} from '../access'
import { USERS } from '../data'
import { fmtDay } from '../time'

/* Record privacy and Access trace (Proposed, 18 Oct 2026). Copies Rox video SECfT2o7ixY:
   0:36 Org-wide defaults, 0:37 rules written as sentences with 1 dropdown, 0:54 Parent-child access cascade and the
   "Flow rule activated" toast, 0:59 to 1:01.4 Access provenance (pick a user, pick a record, see the path or "No records found"),
   1:00.6 "Show records shared by this user", 1:02 the chat answer that finds nothing instead of leaking.
   Rules: admins change them (admin.js 'admRecords'), every change is confirmed with a toast and logged in Admin activity.
   The org chart and teams are Demo (data/access.js). Nothing is written to the CRM. */

const OBJ_ICON = Object.fromEntries(PRIVACY_OBJECTS.map(o => [o.id, o.icon]))
const LEVEL_TAG = { edit: 'Full', view: 'View' }

export function RecordPrivacy() {
  const { state, dispatch, notify, go } = useStore()
  const R = recordRules(state)
  const [adding, setAdding] = useState(false)
  const save = (patch, text, toast) => { dispatch({ type: 'admRecords', patch, text }); notify(toast || text) }
  const setSharing = (list, text, toast) => save({ sharing: list }, text, toast)
  return (
    <>
      <section className="card record-access-card" aria-label="Who sees which records">
        <div className="row gap8 wrap"><h4 className="sub flush grow">Who sees which records</h4><span className="status">Sample data</span></div>
        <p className="small muted mt4">Records start private. Agents follow the asker's access.</p>
        <div className="record-access-rules mt8">{PRIVACY_OBJECTS.map(o => (
          <div key={o.id} className="record-access-rule record-access-selected row gap12">
            <Icon name={o.icon} className="faint" />
            <span className="grow min-width-0 record-access-sent">{levelText(o.id, R.objects[o.id])}</span>
            <Select className="pill-select" aria-label={`Who sees ${o.label}`} value={R.objects[o.id]} onChange={ev => { const l = LEVELS.find(x => x.id === ev.target.value); save({ objects: { [o.id]: l.id } }, `${o.label}: ${l.label}`, `${o.label} set to ${l.label}. Rule saved.`) }}>
              {LEVELS.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
            </Select>
          </div>
        ))}</div>
      </section>

      <section className="card record-access-card" aria-label="Sharing rules">
        <div className="row gap8 wrap"><h4 className="sub flush grow">Sharing rules</h4><button className="btn" onClick={() => setAdding(true)}><Icon name="plus" />Add sharing rule</button></div>
        <p className="small muted mt4">Open records to a team, or to managers through the org chart.</p>
        <div className="record-access-rules mt8">{R.sharing.length ? R.sharing.map(x => (
          <div key={x.id} className="record-access-rule row gap12">
            <Icon name={x.kind === 'org' ? 'people' : 'role'} className="faint" />
            <span className="grow min-width-0 record-access-sent">{ruleText(x)}</span>
            <Toggle on={!!x.on} label={ruleText(x)} onChange={() => setSharing(R.sharing.map(y => y.id === x.id ? { ...y, on: !y.on } : y), `${x.on ? 'Turned off' : 'Turned on'}: ${ruleText(x)}`, x.on ? 'Sharing rule turned off' : 'Sharing rule activated')} />
            <Menu align="right" width={200} items={[{ label: 'Remove rule', icon: 'trash', onClick: () => setSharing(R.sharing.filter(y => y.id !== x.id), `Removed: ${ruleText(x)}`, 'Sharing rule removed') }]}
              trigger={({ toggle, open }) => <button className="icon-button admin-tap" aria-label={`More for: ${ruleText(x)}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="dotsH" /></button>} />
          </div>
        )) : <p className="small muted">No sharing rules. Only the defaults above apply.</p>}</div>
        <OrgChart />
      </section>

      <section className="card record-access-card" aria-label="Inherit from the account">
        <h4 className="sub flush">Inherit from the account</h4>
        <p className="small muted mt4">Seeing an account opens its linked records.</p>
        <div className="record-access-rules mt8">{PRIVACY_OBJECTS.filter(o => o.id !== 'Account').map(o => { const on = !!R.cascade[o.id], t = `Anyone who can see an Account can also see its linked ${o.label}`; return (
          <label key={o.id} className="record-access-rule row gap12 admin-tap">
            <Icon name={o.icon} className="faint" />
            <span className="grow min-width-0 record-access-sent">{t}</span>
            <Toggle on={on} label={t} onChange={() => save({ cascade: { [o.id]: !on } }, `${o.label} inherit from the account: ${on ? 'off' : 'on'}`, on ? `Rule off. ${o.label} no longer inherit from the account.` : 'Flow rule activated')} />
          </label>
        ) })}</div>
        <div className="row gap8 mt12 wrap"><small className="muted grow">Check the effect on a real person and record.</small><button className="link-button admin-tap" onClick={() => go('/settings/trace')}>Why can this person see this?</button></div>
      </section>
      {adding && <AddRule onClose={() => setAdding(false)} onAdd={x => { setSharing([...R.sharing, x], `Added: ${ruleText(x)}`, 'Sharing rule added'); setAdding(false) }} />}
    </>
  )
}

function AddRule({ onClose, onAdd }) {
  const [kind, setKind] = useState('team'), [teamId, setTeam] = useState(TEAMS[0].id), [object, setObject] = useState('Opportunity')
  const x = { id: 'shr_' + Date.now().toString(36), kind, teamId: kind === 'team' ? teamId : undefined, object, on: true }
  return (
    <Modal title="Add sharing rule" onClose={onClose} size="small"
      foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => onAdd(x)}>Add rule</button></span></>}>
      <div className="seg sm" role="radiogroup" aria-label="Share by">{[['team', 'By team'], ['org', 'By org chart']].map(([k, l]) => <button key={k} role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{l}</button>)}</div>
      <div className="row gap8 wrap mt12">
        {kind === 'team' && <Select className="pill-select" aria-label="Team" value={teamId} onChange={e => setTeam(e.target.value)}>{TEAMS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>}
        <Select className="pill-select" aria-label="Records" value={object} onChange={e => setObject(e.target.value)}><option value="all">All records</option>{PRIVACY_OBJECTS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</Select>
      </div>
      <p className="mt12 record-access-sent">{ruleText(x)}.</p>
    </Modal>
  )
}

// The Demo org chart the rules read. Indented by level.
function OrgChart() {
  const { state } = useStore()
  const top = Object.keys(ORG).filter(id => !ORG[id].managerId)
  const rows = []
  const walk = (id, d) => { rows.push([id, d]); reportsOf(id).forEach(r => walk(r, d + 1)) }
  top.forEach(id => walk(id, 0))
  return (
    <details className="record-access-org mt12">
      <summary className="small admin-tap">Org chart and teams <span className="faint">(Demo)</span></summary>
      <div className="mt8">{rows.map(([id, d]) => (
        <div key={id} className={'record-access-org-row row gap8 org-depth-' + Math.min(d, 5)}>
          <span className="avatar">{personName(state, id)[0]}</span>
          <span className="grow min-width-0"><b className="truncate">{personName(state, id)}</b><small className="muted truncate">{titleOf(id)}{TEAMS.filter(t => t.members.includes(id)).map(t => ` · ${t.name}`).join('')}</small></span>
        </div>
      ))}</div>
    </details>
  )
}

/* ---------- Access trace: "Why can this person see this?" ---------- */
export function AccessTrace() {
  const { state, go } = useStore()
  const [userId, setUser] = useState('')
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  const [recId, setRec] = useState(null)
  const [shared, setShared] = useState(false)
  const people = USERS.map(u => ({ ...u, Name: personName(state, u.Id) }))
  const records = useMemo(() => allRecords(state), [state])
  const list = userId ? records.filter(r => (type === 'all' || r._type === type) && (!q.trim() || (recordName(r) + ' ' + r.Id).toLowerCase().includes(q.trim().toLowerCase()))).map(r => ({ r, t: trace(state, userId, r) })) : []
  const rec = recId ? records.find(r => r.Id === recId) : null
  const res = userId && rec ? trace(state, userId, rec) : null
  const out = userId && shared ? sharedBy(state, userId) : []
  const who = userId ? personName(state, userId) : ''
  return (
    <>
      <p className="muted">See why a person can open a record.</p>
      <section className="card record-access-card" aria-label="Access trace">
        <div className="record-access-pick">
          <label className="record-access-field"><small className="muted">Person</small>
            <Select className="pill-select" aria-label="Person" value={userId} onChange={e => { setUser(e.target.value); setRec(null) }}>
              <option value="">Select a person</option>{people.map(u => <option key={u.Id} value={u.Id}>{u.Name}{titleOf(u.Id) ? `, ${titleOf(u.Id)}` : ''}</option>)}
            </Select></label>
          <label className="record-access-field"><small className="muted">Record type</small>
            <Select className="pill-select" aria-label="Record type" value={type} disabled={!userId} title={!userId ? 'Select a person first' : undefined} onChange={e => setType(e.target.value)}><option value="all">All records</option>{PRIVACY_OBJECTS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</Select></label>
        </div>
        {!userId ? <div className="record-access-empty"><Icon name="search" className="faint" /><b>Select a person to see their access path</b><small className="muted">Then pick a record to trace the exact path.</small></div> : <>
          <label className="row gap12 mt12 admin-tap record-access-share">
            <span className="grow min-width-0"><b>Show records shared by this user</b><small className="muted">Records {who} owns that other people can see.</small></span>
            <Toggle on={shared} label="Show records shared by this user" onChange={() => setShared(!shared)} />
          </label>
          {shared ? <div className="record-access-list mt8" role="group" aria-label={`Records ${who} shares`}>{out.length ? out.map(x => (
            <button key={x.record.Id} className="tr record-access-item" onClick={() => setRec(x.record.Id)} aria-pressed={recId === x.record.Id}>
              <Icon name={OBJ_ICON[x.record._type]} className="faint" />
              <span className="grow min-width-0"><b className="truncate">{recordName(x.record)}</b><small className="muted truncate">Seen by {x.with.map(w => `${personName(state, w.user.Id)} (${VIA_LABEL[w.via]})`).join(', ')}</small></span>
              <span className="chip">{x.with.length}</span>
            </button>
          )) : <p className="small muted record-access-none">{who} owns no records that other people can see.</p>}</div> : <>
            <input className="input mt12" type="search" aria-label="Search records" placeholder="Search records" value={q} onChange={e => setQ(e.target.value)} />
            <div className="record-access-list mt8" role="group" aria-label="Records">{list.length ? list.map(({ r, t }) => (
              <button key={r.Id} className={'tr record-access-item' + (recId === r.Id ? ' on' : '')} onClick={() => setRec(r.Id)} aria-pressed={recId === r.Id}>
                <Icon name={OBJ_ICON[r._type]} className="faint" />
                <span className="grow min-width-0"><b className="truncate">{recordName(r)}</b><small className="muted truncate">{PRIVACY_OBJECTS.find(o => o.id === r._type)?.one} · {r.StartDateTime ? fmtDay(r.StartDateTime) : r.Id}</small></span>
                {t.ok ? <><span className="chip">{LEVEL_TAG[t.level]}</span><span className="status running">{VIA_LABEL[t.via]}</span></> : <span className="status">No access</span>}
              </button>
            )) : <p className="small muted record-access-none">No records found.</p>}</div>
          </>}
        </>}
      </section>
      {userId && <section className="card record-access-card" aria-label="Access path" aria-live="polite">
        {!res ? <div className="record-access-empty"><Icon name="chain" className="faint" /><b>Select a record to see the access path</b><small className="muted">Pick a record from the list above to trace how {who} can access it.</small></div> : <>
          <div className="row gap8 wrap"><h4 className="sub flush grow">{res.ok ? `${who} can ${res.level === 'edit' ? 'view and edit' : 'view'} this` : 'No access'}</h4><span className={'status ' + (res.ok ? 'running' : 'paused')}>{res.ok ? VIA_LABEL[res.via] : 'Blocked'}</span></div>
          <ol className="record-access-chain mt12" aria-label="Access path">{res.chain.map((c, i) => c.t === 'edge'
            ? <li key={i} className={'record-access-edge' + (res.ok ? '' : ' bad')}><Icon name="arrowR" /><span>{c.label}</span></li>
            : <li key={i} className={'record-access-node ' + c.kind}><b className="truncate">{c.label}</b>{c.sub && <small className="muted truncate">{c.sub}</small>}</li>)}</ol>
          {!res.ok && <>
            <ul className="record-access-why mt12">{res.why.map(w => <li key={w} className="small">{w}</li>)}</ul>
            <div className="record-access-reply mt12"><small className="muted">If {who} asks Raya about this record, Raya answers:</small><p className="mt4">{NO_ACCESS_REPLY}</p></div>
          </>}
          <div className="row gap8 mt12 wrap"><small className="muted grow">Change a rule in Access and this path updates. Sample data.</small><button className="link-button admin-tap" onClick={() => go('/settings/access')}>Open Access</button></div>
        </>}
      </section>}
    </>
  )
}
