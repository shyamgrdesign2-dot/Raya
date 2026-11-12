import { Fragment, useEffect, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Empty, Logo, Menu, Modal, Toggle, Select, Meter, SettingsSection, Segmented } from '../components/ui'
import DataTable from '../components/DataTable'
import { TEAMMATE } from '../teammates'
import { AccessTrace, RecordPrivacy } from '../components/RecordAccess'
import { fmtDay, rel } from '../time'
import { peerOf } from '../connect'
import { QUALIFY } from '../data/qualify'
import { MODES, MODE_HELP, autoReady, modeOf, trackOf } from '../qualify'
import '../styles/qualify.css'
import {
  APPROVERS, DEMO_ORG, NEEDS_TEXT, RAYA_STAGES, ROLES, ROLE_LABEL, SF_OBJECTS, adminNames, adminOf, apiUsed, envOf, fieldLabel,
  inSandbox, isAdmin, objectLabel, paused, realRole, roleOf, roster, sfOn, undoable, userName,
} from '../admin'

/* Salesforce Admin console (Proposed, docs/salesforce-admin-review.md). Settings > Admin: Org connection, Access, Field mapping,
   Write rules, Kill switch, Audit log. Admins only; everyone else sees a quiet note. Also here: the app-wide banners, the role picker
   (Settings > Team members), the prototype role switch and the read-only Salesforce view for members. State: state.admin (admin.js). */

export const ADMIN_NAV = [
  ['org', 'connectors', 'Org connection', 'Salesforce, sandbox or production, API use'],
  ['access', 'lock', 'Access', 'What Raya can read and write, who sees which records'],
  // Proposed 18 Oct 2026, Rox SECfT2o7ixY 0:59 (Access provenance): components/RecordAccess.jsx.
  ['trace', 'search', 'Access trace', 'Why can this person see this?'],
  ['mapping', 'tune', 'Field mapping', 'Stages, owners, record types, required fields'],
  ['rules', 'checklist', 'Write rules', 'Who approves each write'],
  ['pause', 'pause', 'Kill switch', 'Pause all writes to Salesforce'],
  ['audit', 'history', 'Audit log', 'Every write Raya made'],
]
export const ADMIN_IDS = ADMIN_NAV.map(x => x[0])
const TRUST = 'Raya reads only what you allow. Every write needs approval and is logged.'
const val = v => v == null || v === '' ? 'empty' : String(v)
const tmName = id => TEAMMATE[id]?.name || 'You'

export function AdminSection({ id }) {
  const { state } = useStore()
  if (!isAdmin(state)) return <AskAdminNote />
  return id === 'org' ? <OrgSection /> : id === 'access' ? <AccessSection /> : id === 'trace' ? <AccessTrace /> : id === 'mapping' ? <MappingSection /> : id === 'rules' ? <RulesSection /> : id === 'pause' ? <PauseSection /> : <AuditSection />
}

export function AskAdminNote() {
  const { state } = useStore()
  const names = adminNames(state)
  return (
    <section className="card admin-note row top gap12">
      <span className="vault-icon"><Icon name="lock" /></span>
      <span className="grow min-width-0"><b>Ask your admin</b><small className="muted">Only admins manage Salesforce.{names.length ? ` Your admin: ${names.join(', ')}.` : ''} You are a {ROLE_LABEL[roleOf(state)]}.</small></span>
    </section>
  )
}

/* ---------- Onboarding checklist (an admin's first visit, until the org moves to production) ---------- */
function Checklist() {
  const { state, dispatch, go, notify } = useStore()
  const A = adminOf(state), t = A.setup.test
  const steps = [
    { k: 'sandbox', title: 'Connect a sandbox', sub: 'Test against a copy of your org first.', done: !!A.org && (envOf(state) === 'sandbox' || !!t),
      act: !sfOn(state) ? ['Connect a sandbox', () => { dispatch({ type: 'admConnect', env: 'sandbox' }); notify('Sandbox connected. Connecting is simulated.') }] : ['Switch to the sandbox', () => dispatch({ type: 'admEnv', env: 'sandbox' })] },
    { k: 'access', title: 'Set access', sub: 'Pick the objects and fields Raya can read and write.', done: !!A.accessAt, act: ['Open Access', () => go('/settings/access')] },
    { k: 'map', title: 'Map stages and owners', sub: 'Match your stage picklist and users to Raya.', done: !!A.mapping.confirmedAt, act: ['Open Field mapping', () => go('/settings/mapping')] },
    { k: 'test', title: 'Run a test', sub: t ? `${t.wrote} of 3 sample writes went to the sandbox.${t.skipped.length ? ` Skipped ${t.skipped.map(x => tmName(x.teammateId)).join(' and ')}'s: ${[...new Set(t.skipped.map(x => x.why))].join(' ')}` : ''}` : '3 teammates write to sample records. Then read the audit log.',
      done: !!t && t.wrote > 0 && !!A.setup.auditSeenAt && Date.parse(A.setup.auditSeenAt) >= Date.parse(t.at),
      act: !t || !t.wrote || !inSandbox(state) ? [t && !t.wrote ? 'Run test again' : 'Run test', () => { if (!inSandbox(state)) return notify('Connect a sandbox first.'); dispatch({ type: 'admTest' }); notify('Test run done. Read the audit log.') }] : ['Read the audit log', () => go('/settings/audit')] },
  ]
  const done = steps.filter(x => x.done).length, all = done === steps.length
  const next = steps.find(x => !x.done)
  return (
    <section className="card admin-check" aria-label="Set up Raya for your org">
      <div className="row gap8 wrap"><h4 className="sub flush grow">Set up Raya for your org</h4><span className="small muted">{done} of {steps.length} done</span></div>
      <ol className="admin-steps">{steps.map((x, i) => (
        <li key={x.k} className="row top gap12">
          <span className={'admin-number' + (x.done ? ' on' : '')} aria-hidden="true">{x.done ? <Icon name="check" /> : i + 1}</span>
          <span className="grow min-width-0" title={x.sub}><b>{x.title}</b>{x.k === 'test' && x.done && <small className="muted">{x.sub}</small>}</span>
          {!x.done && <button className={'btn' + (x === next ? ' primary' : '')} onClick={x.act[1]}>{x.act[0]}</button>}
          {x.done && x.k === 'test' && <button className="link-button admin-tap" onClick={() => go('/settings/audit')}>Audit log</button>}
        </li>
      ))}</ol>
      <div className="row gap8 mt12 wrap"><small className="muted grow">{all ? 'Your sandbox test is done.' : 'Move to production once all 4 are done.'}</small>
        {all && <button className="btn primary" onClick={() => { dispatch({ type: 'admEnv', env: 'production' }); notify('Moved to production. Approved writes now go to your org.') }}>Move to production</button>}</div>
    </section>
  )
}

/* ---------- Org connection ---------- */
function OrgSection() {
  const { state, dispatch, notify } = useStore()
  const A = adminOf(state), c = state.conn?.Salesforce, on = sfOn(state), env = envOf(state)
  const [ask, setAsk] = useState(null)
  const open = A.requests.filter(r => r.status === 'open')
  const used = apiUsed(state), pct = Math.min(100, Math.round(used / DEMO_ORG.apiDailyLimit * 100))
  const otherCrm = peerOf(state, 'Salesforce')
  const connect = e => { dispatch({ type: 'admConnect', env: e }); notify(`Salesforce ${e} connected. Connecting is simulated.`) }
  return (
    <>
      {!A.setup.doneAt && <Checklist />}
      <section className="card">
        <div className="row gap12">
          <Logo name="Salesforce" size={36} />
          <span className="grow min-width-0"><b>Salesforce</b><small className="muted truncate">{on ? `Connected to ${env === 'sandbox' ? 'a sandbox' : 'production'}` : c?.status === 'expired' ? 'Needs reconnecting' : 'Not connected'}</small></span>
          {on && <span className={'status ' + (env === 'sandbox' ? 'paused' : 'running')}>{env === 'sandbox' ? 'Sandbox' : 'Production'}</span>}
        </div>
        {!on ? <>
          <p className="mt12">1 connection for the team. Reps never connect.</p>
          {otherCrm && <p className="small muted mt8">Raya uses 1 CRM at a time. Connecting Salesforce replaces {otherCrm}.</p>}
          <div className="row gap8 mt16 wrap"><button className={'btn ' + (A.setup.doneAt ? 'primary' : 'secondary')} onClick={() => connect('sandbox')}>Connect a sandbox</button>{/* the checklist above holds the blue 1 while it shows */}
            <Menu align="left" width={220} items={[{ label: 'Connect production', icon: 'connectors', onClick: () => connect('production') }]}
              trigger={({ toggle, open: o }) => <button className="icon-button admin-tap" aria-label="More ways to connect" aria-haspopup="menu" aria-expanded={o} onClick={toggle}><Icon name="dotsH" /></button>} /></div>
        </> : <>
          <dl className="key-value key-value-box">
            <dt>Environment</dt><dd><Segmented size="sm" label="Environment" value={env} onChange={setAsk} opts={[{ id: 'sandbox', label: 'Sandbox' }, { id: 'production', label: 'Production' }]} /></dd>
            <dt>Runs as</dt><dd className="truncate">{A.org?.user || DEMO_ORG.integrationUser}</dd>
            <dt>Org</dt><dd className="truncate">{DEMO_ORG.instance[env]}</dd>
            <dt>Connected</dt><dd>{A.org?.connectedAt ? `${fmtDay(A.org.connectedAt)} by ${userName(state, A.org.connectedBy)}` : 'Yes'}</dd>
            <dt>Last sync</dt><dd>{c?.lastSyncAt ? rel(c.lastSyncAt) : 'Not yet'} <button className="link-button admin-tap" onClick={() => { dispatch({ type: 'syncNow', name: 'Salesforce' }); notify('Salesforce synced') }}>Sync now</button></dd>
            <dt>API calls today</dt><dd><Meter value={pct} className="admin-meter" />{used.toLocaleString('en-US')} of {DEMO_ORG.apiDailyLimit.toLocaleString('en-US')} <small className="faint">Demo values.</small></dd>
          </dl>
          <label className="row gap12 mt16 admin-line">
            <span className="grow min-width-0"><b>Write-back: {c.writeBack ? 'On' : 'Off'}</b><small className="muted">{c.writeBack ? 'Raya can write the fields you allow in Access, after approval.' : 'Raya only reads Salesforce.'}</small></span>
            <Toggle on={!!c.writeBack} label="Write-back to Salesforce" onChange={() => { dispatch({ type: 'writeBack', name: 'Salesforce', on: !c.writeBack }); notify(`Write-back ${c.writeBack ? 'off' : 'on'} for Salesforce.`) }} />
          </label>
        </>}
        <p className="small muted mt16 row top gap6"><Icon name="info" />{TRUST}</p>
      </section>
      {open.length > 0 && <section className="card">
        <h4 className="sub">Requests to connect</h4>
        {open.map(r => <div key={r.id} className="tr row gap12"><span className="avatar">{userName(state, r.userId)[0]}</span><span className="grow min-width-0"><b className="truncate">{userName(state, r.userId)}</b><small className="muted">Asked for {r.app} {rel(r.createdAt)}</small></span></div>)}
        {!on && <small className="muted mt8 block">Connecting Salesforce answers every request.</small>}
      </section>}
      {A.events.length > 0 && <section className="card">
        <h4 className="sub">Admin activity</h4>
        {A.events.slice(0, 5).map(e => <div key={e.id} className="tr row gap12"><Icon name="history" className="faint" /><span className="grow min-width-0 truncate">{e.text}</span><small className="faint nowrap">{rel(e.createdAt)}</small></div>)}
      </section>}
      {ask && <Modal title={ask === 'production' ? 'Move to production?' : 'Switch to a sandbox?'} onClose={() => setAsk(null)} size="small"
        foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={() => setAsk(null)}>Cancel</button><button className="btn primary" onClick={() => { dispatch({ type: 'admEnv', env: ask }); setAsk(null); notify(ask === 'production' ? 'Moved to production.' : 'Switched to the sandbox.') }}>{ask === 'production' ? 'Move to production' : 'Switch to sandbox'}</button></span></>}>
        <p>{ask === 'production' ? `Approved writes go to ${DEMO_ORG.instance.production}, your live org. Settings stay as they are.` : `Approved writes go to ${DEMO_ORG.instance.sandbox}. Everyone sees a sandbox banner.`}</p>
        {ask === 'production' && !A.setup.doneAt && <p className="small muted mt8">The setup checklist is not finished.</p>}
      </Modal>}
    </>
  )
}

/* ---------- Access ---------- */
function AccessSection() {
  const { state, dispatch } = useStore()
  const A = adminOf(state)
  const [open, setOpen] = useState(null)
  const set = (object, patch, field) => dispatch({ type: 'admAccess', object, field, patch })
  return (
    <>
      <p className="muted">Read-only by default. Raya follows the integration user's permissions.</p>
      {sfOn(state) && !state.conn.Salesforce.writeBack && <p className="small admin-warn row top gap6"><Icon name="info" />Write-back is off in Org connection.</p>}
      {!A.accessAt && <div className="row gap8 wrap"><small className="muted grow">Nothing changed yet.</small><button className="btn" onClick={() => dispatch({ type: 'admAccessDone' })}>Keep read-only</button></div>}
      <section className="card admin-objs">{SF_OBJECTS.map(o => {
        const x = A.access[o.id], wn = o.fields.filter(f => x.fields[f]?.write).length, rn = o.fields.filter(f => x.fields[f]?.read).length, isOpen = open === o.id
        return (
          <div key={o.id} className="admin-objection">
            <div className="row gap12 wrap admin-objection-head">
              <button className="row gap8 grow min-width-0 admin-tap admin-expand" aria-label={`${objectLabel(o.id)} fields`} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : o.id)}>
                <Icon name={isOpen ? 'chevUp' : 'chev'} className="faint" /><span className="grow min-width-0"><b className="truncate">{objectLabel(o.id)}</b><small className="muted truncate">{x.read ? `${rn}/${o.fields.length} read` : 'Not read'}{x.write ? ` · ${wn} write` : ' · read-only'}</small></span>
              </button>
              <label className="row gap8 admin-tap"><span className="small">Read</span><Toggle on={!!x.read} label={`Read ${objectLabel(o.id)}`} onChange={() => set(o.id, { read: !x.read })} /></label>
              <label className="row gap8 admin-tap"><span className="small">Write</span><Toggle on={!!x.write} label={`Write ${objectLabel(o.id)}`} onChange={() => x.read && set(o.id, { write: !x.write })} /></label>
            </div>
            {isOpen && <div className="admin-fields" role="table" aria-label={`${objectLabel(o.id)} fields`}>
              <div className="admin-field-row head" role="row"><span role="columnheader">Field</span><span role="columnheader">Read</span><span role="columnheader">Write</span></div>
              {o.fields.map(f => { const y = x.fields[f] || {}; return (
                <div key={f} className="admin-field-row" role="row">
                  <span role="cell" className="min-width-0"><b className="truncate">{fieldLabel(f)}</b><small className="faint truncate">{f}</small></span>
                  <label role="cell" className="admin-tap"><input type="checkbox" aria-label={`Read ${fieldLabel(f)}`} checked={!!y.read} disabled={!x.read} onChange={() => set(o.id, { read: !y.read }, f)} /></label>
                  <label role="cell" className="admin-tap"><input type="checkbox" aria-label={`Write ${fieldLabel(f)}`} checked={!!y.write} disabled={!x.write} onChange={() => set(o.id, { write: !y.write }, f)} /></label>
                </div>
              ) })}
              {!x.write && <small className="muted block mt8">Turn on Write to pick fields.</small>}
            </div>}
          </div>
        )
      })}</section>
      {/* Record privacy (Proposed, 18 Oct 2026, Rox SECfT2o7ixY 0:36 to 0:58): who sees which Accounts, deals and events. */}
      <RecordPrivacy />
    </>
  )
}

/* ---------- Field mapping ---------- */
function MappingSection() {
  const { state, dispatch, notify } = useStore()
  const A = adminOf(state), m = A.mapping, team = roster(state)
  const set = (kind, key, value) => dispatch({ type: 'admMap', kind, key, value })
  return (
    <>
      {!m.confirmedAt && <div className="row gap8 wrap"><small className="muted grow">Raya guessed. Check once.</small><button className="btn primary" onClick={() => { dispatch({ type: 'admMapDone' }); notify('Mapping saved') }}>Mapping looks right</button></div>}
      <section className="card">
        <h4 className="sub">Stages</h4>
        {DEMO_ORG.sfStages.map(st => <div key={st} className="tr row gap12 wrap admin-map">
          <span className="grow min-width-0 truncate">{st}</span><Icon name="arrowR" className="faint" />
          <Select className="pill-select" aria-label={`Raya stage for ${st}`} value={m.stages[st] || ''} onChange={e => set('stages', st, e.target.value)}><option value="">Not mapped</option>{RAYA_STAGES.map(r => <option key={r}>{r}</option>)}</Select>
        </div>)}
      </section>
      <section className="card">
        <h4 className="sub" title="Matched by email">Owners</h4>
        {DEMO_ORG.sfUsers.map(su => { const x = m.owners[su.Id] || {}; return (
          <div key={su.Id} className="tr row gap12 wrap admin-map">
            <span className="grow min-width-0"><b className="truncate">{su.Name}</b><small className="muted truncate">{su.Email}{x.by === 'name' ? ' · matched by name, check it' : ''}</small></span>
            <Select className="pill-select" aria-label={`Raya user for ${su.Name}`} value={x.userId || ''} onChange={e => set('owners', su.Id, e.target.value)}><option value="">Not mapped</option>{team.map(u => <option key={u.Id} value={u.Id}>{u.Name}</option>)}</Select>
          </div>
        ) })}
      </section>
      <section className="card">
        <h4 className="sub">Record types</h4>
        <div className="check-group" role="group" aria-label="Record types">{DEMO_ORG.recordTypes.map(r => <label key={r} className="check-option"><input type="checkbox" checked={!!m.recordTypes[r]} onChange={() => set('recordTypes', r, !m.recordTypes[r])} /><span>{r}</span></label>)}</div>
      </section>
      <section className="card">
        <h4 className="sub">Required fields</h4>
        <small className="muted block mb16">Raya fills these, or skips the write.</small>
        {DEMO_ORG.required.map(([o, f]) => { const k = o + '.' + f; return (
          <div key={k} className="tr row gap12 wrap admin-map">
            <span className="grow min-width-0"><b className="truncate">{fieldLabel(f)}</b><small className="muted">{objectLabel(o)}</small></span>
            <Select className="pill-select" aria-label={`When ${fieldLabel(f)} is missing`} value={m.required[k] || 'skip'} onChange={e => set('required', k, e.target.value)}><option value="fill">Raya fills it</option><option value="skip">Skip the write</option></Select>
          </div>
        ) })}
      </section>
      <small className="faint">Demo values.</small>
    </>
  )
}

/* ---------- Write rules ---------- */
function RulesSection() {
  const { state, dispatch, go } = useStore()
  const A = adminOf(state)
  const writable = SF_OBJECTS.flatMap(o => A.access[o.id].write ? o.fields.filter(f => A.access[o.id].fields[f]?.write).map(f => [o.id, f]) : [])
  return (
    <>
      <p className="muted">Every write needs an approval.</p>
      <section className="card">
        {!writable.length ? <div className="row gap12 wrap"><span className="grow min-width-0">Raya cannot write any field yet.</span><button className="btn" onClick={() => go('/settings/access')}>Open Access</button></div>
          : writable.map(([o, f]) => { const k = o + '.' + f; return (
            <div key={k} className="tr row gap12 wrap admin-map">
              <span className="grow min-width-0"><b className="truncate">{fieldLabel(f)}</b><small className="muted">{objectLabel(o)}</small></span>
              <label className="row gap8"><span className="small muted">Approved by</span>
                <Select className="pill-select" aria-label={`Who approves ${fieldLabel(f)} on ${objectLabel(o)}`} value={A.rules[k] || 'rep'} onChange={e => dispatch({ type: 'admRule', key: k, approver: e.target.value })}>{APPROVERS.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></label>
            </div>
          ) })}
      </section>
      <small className="faint">Manager or admin approvals go to Review &gt; Team.</small>
      <RayaFieldsDial />
    </>
  )
}

/* Autonomy dial (Proposed, 21 Oct 2026, docs/agentic-crm-vnext.md 3.2, after Lightfield's Off, Suggest, Auto per field). Raya-owned fields only:
   the CRM fields above keep the 15 Oct 2026 rule, every write needs approval. Auto unlocks after AUTO_MIN decisions at AUTO_RATE accepted.
   The track record is demo seed (data/qualify.js QUALIFY_TRACK). State: state.qualifyModes. */
function RayaFieldsDial() {
  const { state, dispatch, notify } = useStore()
  const modes = state.qualifyModes || {}
  const set = (key, label, m) => {
    const prev = modeOf(modes, key)
    dispatch({ type: 'set', key: 'qualifyModes', value: { ...modes, [key]: m } })
    notify(`${label}: ${MODES.find(x => x[0] === m)[1]}`, { label: 'Undo', onClick: () => dispatch({ type: 'set', key: 'qualifyModes', value: { ...modes, [key]: prev } }) })
  }
  return (
    <>
      <h3 className="sub mt16">Qualification fields</h3>
      <p className="muted">These live in Raya, not in Salesforce. Choose how much Raya fills on its own.</p>
      <section className="card">
        {QUALIFY.map(q => { const m = modeOf(modes, q.key), t = trackOf(q.key), r = autoReady(q.key); return (
          <div key={q.key} className="tr row gap12 admin-map dial-row">
            <span className="grow min-width-0"><b className="truncate">{q.label}</b><small className={'dial-track' + (r.ok ? ' ready' : '')}>Accepted {t.accepted} of {t.total} in 30 days. {r.why}.</small></span>
            <label className="row gap8"><span className="small muted">Raya may</span>
              <Select className="pill-select" aria-label={`What Raya may do with ${q.label}`} title={MODE_HELP[m]} value={m} onChange={e => set(q.key, q.label, e.target.value)}>
                {MODES.map(([v, l]) => <option key={v} value={v} disabled={v === 'auto' && !r.ok && m !== 'auto'}>{l}</option>)}
              </Select></label>
          </div>
        ) })}
      </section>
      <small className="faint">Off: Raya does not fill it. Suggest: a person accepts. Auto: Raya fills it and logs it, anyone can undo.</small>
    </>
  )
}

/* ---------- Kill switch ---------- */
function PauseSection() {
  const { state, dispatch, notify } = useStore()
  const A = adminOf(state), on = paused(state)
  const [ask, setAsk] = useState(false)
  const log = A.events.filter(e => e.kind === 'paused' || e.kind === 'resumed')
  const flip = () => { dispatch({ type: 'admPause', on: !on }); setAsk(false); notify(on ? 'Writes to Salesforce resumed' : 'All writes to Salesforce paused') }
  return (
    <>
      <section className={'card admin-kill' + (on ? ' on' : '')}>
        <div className="row gap12 wrap">
          <span className="vault-icon"><Icon name="pause" /></span>
          <span className="grow min-width-0"><b>{on ? 'Writes to Salesforce are paused' : 'Pause all writes to Salesforce'}</b>
            <small className="muted">{on ? `Since ${rel(A.paused.at)}, by ${userName(state, A.paused.by)}. Raya still reads.` : 'Stops every write at once. Raya keeps reading. Everyone sees a banner.'}</small></span>
          <button className={on ? 'btn primary' : 'btn danger'} onClick={() => setAsk(true)}>{on ? 'Resume writes' : 'Pause all writes'}</button>
        </div>
      </section>
      {log.length > 0 && <section className="card"><h4 className="sub">History</h4>
        {log.map(e => <div key={e.id} className="tr row gap12"><Icon name={e.kind === 'paused' ? 'pause' : 'play'} className="faint" /><span className="grow min-width-0 truncate">{e.text}, by {userName(state, e.by)}</span><small className="faint nowrap">{rel(e.createdAt)}</small></div>)}
      </section>}
      {ask && <Modal title={on ? 'Resume writes to Salesforce?' : 'Pause all writes to Salesforce?'} onClose={() => setAsk(false)} size="small"
        foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={() => setAsk(false)}>Cancel</button><button className={on ? 'btn primary' : 'btn danger fill'} onClick={flip}>{on ? 'Resume writes' : 'Pause all writes'}</button></span></>}>
        <p>{on ? 'Approved updates write to Salesforce again. Waiting updates still need approval.' : 'Nothing writes to Salesforce until you resume. Updates wait in Review.'}</p>
      </Modal>}
    </>
  )
}

/* ---------- Audit log ---------- */
function AuditSection() {
  const { state, dispatch, notify } = useStore()
  const A = adminOf(state)
  const [f, setF] = useState({ tm: '', user: '', obj: '' })
  const [undo, setUndo] = useState(null)
  useEffect(() => { dispatch({ type: 'admSeen' }) }, [])
  const rows = A.audit.filter(e => (!f.tm || (e.teammateId || 'you') === f.tm) && (!f.user || e.approvedBy === f.user) && (!f.obj || e.object === f.obj))
  const tms = [...new Set(A.audit.map(e => e.teammateId || 'you'))], users = [...new Set(A.audit.map(e => e.approvedBy))], objs = [...new Set(A.audit.map(e => e.object))]
  const sel = (k, label, opts) => <Select className="pill-select" aria-label={label} value={f[k]} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))}><option value="">{label}</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
  const toolbar = <span className="row gap8 wrap admin-filters">
    {sel('tm', 'Any agent', tms.map(t => [t, t === 'you' ? 'No agent' : tmName(t)]))}
    {sel('user', 'Anyone', users.map(u => [u, userName(state, u)]))}
    {sel('obj', 'Any object', objs.map(o => [o, objectLabel(o)]))}
  </span>
  const u = undo && A.audit.find(e => e.id === undo)
  return (
    <>
      <p className="muted">Every write Raya made. Simulated.</p>
      {!A.audit.length ? <Empty icon="history" title="No writes yet" /> : <DataTable id="admin-audit" rows={rows} rowKey={r => r.id} first={FIRST} columns={state && COLS(state)} initialSort={{ k: 'when', dir: -1 }} exportName="raya-audit-log" toolbar={toolbar}
        empty={A.audit.length ? 'No writes match these filters.' : 'No writes yet. Approved Salesforce writes show here.'}
        actions={r => { const can = undoable(state, r); return <Menu align="right" width={260} items={[can.ok ? { label: 'Undo', icon: 'undo', sub: 'Writes the old value back after you approve', onClick: () => setUndo(r.id) } : { label: 'Undo not available', icon: 'undo', sub: can.why, onClick: () => notify(can.why) }]}
          trigger={({ toggle, open }) => <button className="icon-button sm" aria-label={'Options for ' + r.recordName} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="dots" /></button>} /> }}/>}
      {u && <Modal title="Undo this write?" onClose={() => setUndo(null)} size="small"
        foot={<><span className="grow" /><span className="modal-actions"><button className="btn" onClick={() => setUndo(null)}>Cancel</button><button className="btn primary" onClick={() => { dispatch({ type: 'admUndo', id: u.id }); setUndo(null); notify('Undone. The reversing write is in the log.') }}>Approve undo</button></span></>}>
        <p>Raya writes {fieldLabel(u.field)} on {u.recordName} back from {val(u.newValue)} to {val(u.oldValue)}.</p>
        <p className="small muted mt8">A new write{u.env === 'sandbox' ? ' to the sandbox' : ''}, logged with you as approver.</p>
      </Modal>}
    </>
  )
}
const FIRST = { k: 'record', label: 'Record', icon: 'record', w: 220, sort: r => r.recordName, csv: r => r.recordName, cell: r => <span className="min-width-0"><b className="truncate">{r.recordName}</b><small className="faint truncate">{objectLabel(r.object)}{r.undoOf ? ' · undo' : ''}{r.undoneBy ? ' · undone' : ''}</small></span> }
const COLS = state => [
  { k: 'when', label: 'Time', icon: 'clock', w: 130, sort: r => r.createdAt, csv: r => r.createdAt, cell: r => <span className="muted">{rel(r.createdAt)}</span> },
  { k: 'field', label: 'Field', icon: 'column', w: 120, sort: r => r.field, csv: r => `${r.object}.${r.field}`, cell: r => <span className="truncate">{fieldLabel(r.field)}</span> },
  { k: 'change', label: 'Old to new', icon: 'sync', w: 240, sort: r => String(r.newValue), csv: r => `${val(r.oldValue)} -> ${val(r.newValue)}`, cell: r => <span className="truncate">{r.op === 'create' ? `New: ${val(r.newValue)}` : `${val(r.oldValue)} → ${val(r.newValue)}`}</span> },
  { k: 'tm', label: 'Agent', icon: 'agents', w: 110, sort: r => tmName(r.teammateId), csv: r => tmName(r.teammateId), cell: r => <span className="truncate">{r.teammateId ? tmName(r.teammateId) : 'None'}</span> },
  { k: 'asked', label: 'Asked by', icon: 'user', w: 130, sort: r => userName(state, r.requestedBy), csv: r => userName(state, r.requestedBy), cell: r => <span className="truncate">{userName(state, r.requestedBy)}</span> },
  { k: 'by', label: 'Approved by', icon: 'user', w: 130, sort: r => userName(state, r.approvedBy), csv: r => userName(state, r.approvedBy), cell: r => <span className="truncate">{userName(state, r.approvedBy)}</span> },
  { k: 'result', label: 'Result', icon: 'checkCircle', w: 130, sort: r => r.result, csv: r => `${r.result} (${r.env})`, cell: r => <span className={'status ' + (r.result === 'success' ? 'running' : 'paused')}>{r.result === 'success' ? 'Written' : 'Failed'}{r.env === 'sandbox' ? ', sandbox' : ''}</span> },
]

/* ---------- App-wide banners: kill switch, sandbox, and the prototype role view ---------- */
export function AdminBanner() {
  const { state, dispatch, go } = useStore()
  if (!state.session) return null
  const A = adminOf(state), admin = isAdmin(state)
  return (
    <>
      {paused(state) && <div className="admin-banner warn" role="status"><Icon name="pause" /><span className="grow min-width-0">Writes to Salesforce are paused by your admin.</span>{admin && <button className="link-button admin-tap" onClick={() => go('/settings/pause')}>Manage</button>}</div>}
      {inSandbox(state) && <div className="admin-banner sandbox" role="status"><Icon name="info" /><span className="grow min-width-0">Connected to a sandbox. Approved writes go there.</span>{admin && <button className="link-button admin-tap" onClick={() => go('/settings/org')}>Org connection</button>}</div>}
      {A.viewAs && <div className="admin-banner view" role="status"><Icon name="role" /><span className="grow min-width-0">Prototype only: viewing as {ROLE_LABEL[A.viewAs]}.</span><button className="link-button admin-tap" onClick={() => dispatch({ type: 'admViewAs', role: null })}>Back to {ROLE_LABEL[realRole(state)]}</button></div>}
    </>
  )
}

/* ---------- Settings > Team members: roles (Admins edit) ---------- */
export function TeamRoles() {
  const { state, dispatch, notify } = useStore()
  const A = adminOf(state), admin = isAdmin(state), admins = Object.values(A.roles).filter(r => r === 'admin').length
  const set = (u, role) => { if (A.roles[u.Id] === 'admin' && role !== 'admin' && admins <= 1) return notify('Add another admin first. A workspace needs 1.'); dispatch({ type: 'admRole', userId: u.Id, role }); notify(`${u.Name} is now ${ROLE_LABEL[role]}`) }
  return (
    <SettingsSection id="set-members" title="Members" why={admin ? 'Change a role from its menu. A workspace keeps at least 1 admin.' : 'Only admins change roles.'}>
      {roster(state).map(u => { const r = A.roles[u.Id] || 'member', me = u.Id === state.user.Id; return (
        <div key={u.Id} className="tr row gap12 wrap">
          <span className="avatar">{u.Name[0]}</span>
          <span className="grow min-width-0"><b className="truncate">{u.Name}{me ? ' (you)' : ''}</b><small className="muted truncate">{u.Email || 'No email yet'}</small></span>
          {admin ? <Select className="pill-select" aria-label={`Role for ${u.Name}`} value={r} onChange={e => set(u, e.target.value)}>{ROLES.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</Select>
            : <span className="status">{ROLE_LABEL[r]}</span>}
        </div>
      ) })}
      <dl className="key-value key-value-box">{ROLES.map(x => <Fragment key={x.id}><dt>{x.label}</dt><dd>{x.desc}</dd></Fragment>)}</dl>
    </SettingsSection>
  )
}

/* ---------- Connectors > Salesforce for members and managers: read-only ---------- */
export const byAdmin = (state, name) => name === 'Salesforce' && !isAdmin(state) && state.conn?.Salesforce?.status === 'connected'
export function SalesforceReadOnly({ onClose }) {
  const { state } = useStore()
  const A = adminOf(state), env = envOf(state), names = adminNames(state)
  const reads = SF_OBJECTS.filter(o => A.access[o.id].read).map(o => objectLabel(o.id))
  const writes = SF_OBJECTS.flatMap(o => A.access[o.id].write ? o.fields.filter(f => A.access[o.id].fields[f]?.write).map(f => `${fieldLabel(f)} (${objectLabel(o.id)}): ${NEEDS_TEXT[A.rules[o.id + '.' + f] || 'rep'].replace('Needs ', '').replace(/'s approval$/, '')}`) : [])
  return (
    <Modal onClose={onClose} size="medium" title={<div className="row gap12 min-width-0"><Logo name="Salesforce" size={36} /><h3 className="truncate">Salesforce</h3></div>} label="Salesforce"
      foot={<><span className="grow" /><span className="modal-actions"><button className="btn primary" onClick={onClose}>Done</button></span></>}>
      <p className="muted">Connected by your admin{A.org?.connectedBy ? ` (${userName(state, A.org.connectedBy)})` : ''}, {env === 'sandbox' ? 'to a sandbox' : 'to production'}. You do not need to sign in.</p>
      <dl className="key-value key-value-box">
        <dt>Runs as</dt><dd className="truncate">{A.org?.user || DEMO_ORG.integrationUser}</dd>
        <dt>Raya reads</dt><dd>{reads.length ? reads.join(', ') : 'Nothing'}</dd>
        <dt>Raya writes</dt><dd>{writes.length ? <ul>{writes.map(w => <li key={w}>{w}</li>)}</ul> : 'Nothing. Raya only reads.'}</dd>
        <dt>Writes</dt><dd>{paused(state) ? 'Paused by your admin' : 'Each one needs an approval, and is logged'}</dd>
      </dl>
      <p className="small muted mt12">Only admins change this.{names.length ? ` Your admin: ${names.join(', ')}.` : ''}</p>
    </Modal>
  )
}

// The Team queue's count for Review's tab, for managers and admins.
export const teamCount = state => ['manager', 'admin'].includes(roleOf(state)) ? adminOf(state).queue.filter(q => q.status === 'pending').length : null
