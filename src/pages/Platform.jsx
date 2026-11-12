/* Settings > CRM sync (Proposed, 19 Oct 2026). Rules live in crmSync.js. API, MCP and SSO were removed the same day (beta scope).
   Everything here is simulated: the prototype has no CRM, no API server and no identity provider. Each card says so once. */
import Icon from '../icons'
import { useStore } from '../store'
import { Select } from '../components/ui'
import { HUBSPOT_STAGES, SYNC_EVERY, conflicts, crmName, crmOn, duplicates, matchCounts, objectMap, outbound, syncOf, writeBackOn } from '../crmSync'
import { adminNames, fieldLabel, isAdmin } from '../admin'
import { fmtDate, fmtTime } from '../time'
import '../styles/platform.css'

const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`
const val = (f, v) => v == null || v === '' ? 'Empty' : /Date$/.test(f) && /^\d{4}-\d\d-\d\d$/.test(v) ? fmtDate(v) : String(v)
function AdminOnly({ what }) {
  const { state } = useStore(), who = adminNames(state)
  return <p className="small muted row gap6"><Icon name="lock" />Only admins change {what}.{who.length ? ` Ask ${who.join(' or ')}.` : ''}</p>
}

/* ---------- CRM sync ---------- */
const STATUS = { applied: ['Applied', 'running'], conflict: ['Needs you', 'paused'], 'kept-crm': ['CRM value kept', ''], 'kept-raya': ["Raya's update kept", ''] }
export function CrmSync() {
  const { state, dispatch, notify, go } = useStore()
  const app = crmName(state), on = crmOn(state), S = syncOf(state), admin = isAdmin(state)
  if (!on) return (
    <section className="card set-card">
      <h4 className="sub">No CRM connected</h4>
      <p className="small muted">Connect Salesforce or HubSpot. Raya reads it every {SYNC_EVERY} minutes and writes back only what you approve.</p>
      <div className="row mt12"><button className="btn primary" onClick={() => go('/agents/connectors?cat=crm')}><Icon name="connectors" />Connect a CRM</button></div>
    </section>
  )
  const wb = writeBackOn(state), cf = conflicts(state), outs = outbound(state), dup = duplicates(), m = matchCounts()
  const ins = S.log.filter(x => x.status !== 'conflict')
  const sync = () => { dispatch({ type: 'crmSyncNow' }); notify(`Synced with ${app}. Changes from ${app} are simulated.`) }
  return (
    <div className="stack16">
      <section className="card set-card" aria-label="Sync status">
        <div className="row gap8 wrap"><Icon name="sync" /><b className="grow min-width-0">{app} · {wb ? 'Two-way' : 'Read only'}</b>
          <button className="btn sm" onClick={sync}><Icon name="refresh" />Sync now</button></div>
        <p className="small muted mt8">{S.lastAt ? `Synced ${fmtTime(S.lastAt)}` : 'Not synced yet'} · every {SYNC_EVERY} minutes · {wb ? 'writes back after approval' : 'write-back off'}</p>
        {!wb && <button className="link-button small" onClick={() => go('/agents/connectors?cat=connected')}>Turn on write-back</button>}
      </section>

      {cf.length > 0 && <section className="card set-card plat-conflicts" aria-label="Conflicts">
        <h4 className="sub row gap6"><Icon name="warn" />{n(cf.length, 'conflict')} {cf.length === 1 ? 'needs' : 'need'} you</h4>
        <p className="small muted">Changed in {app} and in Raya. Pick the value to keep.</p>
        {cf.map(c => { const u = (state.reviewItems || []).find(x => x.id === c.reviewItemId)
          return <div key={c.id} className="platform-custom-field">
            <b className="small">{c.recordName} · {fieldLabel(c.field)}</b>
            <div className="platform-custom-field-grid small">
              <span className="muted">In {app}</span><span>{val(c.field, c.to)} <span className="faint">by {c.by}</span></span>
              <span className="muted">Raya's update</span><span>{val(c.field, u?.value)} <span className="faint">waiting for approval</span></span>
            </div>
            <div className="row gap8 wrap mt8"><span className="grow" />
              <button className="btn sm" onClick={() => { dispatch({ type: 'crmConflict', id: c.id, side: 'raya' }); notify("Raya's update stays in Review.") }}>Keep Raya's update</button>
              <button className="btn primary sm" onClick={() => { dispatch({ type: 'crmConflict', id: c.id, side: 'crm' }); notify(`${app}'s value kept. Raya's update was withdrawn.`) }}>Keep {app}'s value</button></div>
          </div> })}
      </section>}

      <section className="card set-card" aria-label="When both change a field">
        <h4 className="sub">When both change the same field</h4>
        <div className="set-line"><span className="grow min-width-0"><b>Rule</b></span>
          {admin ? <Select aria-label="Conflict rule" value={S.rule} onChange={e => { dispatch({ type: 'crmRule', rule: e.target.value }); notify('Rule saved') }}>
            <option value="ask">Ask me</option><option value="crm">{app} wins</option><option value="raya">Raya's update waits for approval</option></Select>
            : <span className="small">{S.rule === 'ask' ? 'Ask me' : S.rule === 'crm' ? `${app} wins` : "Raya's update waits"}</span>}
        </div>
        {!admin && <AdminOnly what="sync rules" />}
      </section>

      <section className="card set-card" aria-label="What syncs">
        <h4 className="sub">What syncs</h4>
        <div className="platform-table" role="table" aria-label="Objects">
          <div role="row" className="platform-row platform-header-cell"><span role="columnheader">In Raya</span><span role="columnheader">In {app}</span><span role="columnheader">Direction</span></div>
          {objectMap(state).map(o => <div role="row" key={o.raya} className="platform-row"><span role="cell">{o.raya}</span><span role="cell">{o.crm}</span><span role="cell">{o.dir === 'both' ? 'Both ways, after approval' : `From ${app}`}</span></div>)}
        </div>
        {app === 'HubSpot' && <><h4 className="sub mt12">Deal stages</h4>
          <div className="platform-table" role="table" aria-label="Deal stages">
            <div role="row" className="platform-row platform-header-cell two"><span role="columnheader">HubSpot stage</span><span role="columnheader">Raya stage</span></div>
            {HUBSPOT_STAGES.map(([h, r]) => <div role="row" key={h} className="platform-row two"><span role="cell">{h}</span><span role="cell">{r}</span></div>)}
          </div></>}
        {app === 'Salesforce' && <p className="small muted mt8">Stages and owners: <button className="link-button" onClick={() => go('/settings/mapping')}>Field mapping</button>.</p>}
      </section>

      <section className="card set-card" aria-label="Matching">
        <h4 className="sub">Matching and duplicates</h4>
        <p className="small">Companies match by domain ({m.accounts} of {m.accountsAll}). People match by email ({m.people} of {m.peopleAll}). Raya never merges records.</p>
        {dup.length ? <ul className="platform-list">{dup.map(d => <li key={d.kind + d.key} className="small"><b>{d.kind}</b> <span className="muted">{d.key}: {d.names.join(' and ')}</span></li>)}</ul>
          : <p className="small row gap6 mt8"><Icon name="checkCircle" className="ok" />No duplicates found.</p>}
      </section>

      <section className="card set-card" aria-label="Sync activity">
        <h4 className="sub">Into Raya <span className="muted">{ins.length}</span></h4>
        {ins.length ? <ul className="platform-list">{ins.slice(0, 12).map(x => <li key={x.id} className="row gap8 wrap small">
          <span className="grow min-width-0"><b>{x.recordName}</b> <span className="muted">{fieldLabel(x.field)}: {val(x.field, x.from)} to {val(x.field, x.to)}, by {x.by}</span></span>
          <span className={'status ' + (STATUS[x.status]?.[1] || '')}>{STATUS[x.status]?.[0]}</span><small className="faint">{fmtTime(x.at)}</small></li>)}</ul>
          : <p className="small muted">Nothing yet.</p>}
        <h4 className="sub mt12">Out of Raya <span className="muted">{outs.length}</span></h4>
        {outs.length ? <ul className="platform-list">{outs.slice(0, 12).map(x => <li key={x.id} className="row gap8 wrap small">
          <span className="grow min-width-0"><b>{x.recordName}</b> <span className="muted">{fieldLabel(x.field)} set to {val(x.field, x.to)}</span></span>{x.env === 'sandbox' && <span className="status">Sandbox</span>}<small className="faint">{fmtTime(x.at)}</small></li>)}</ul>
          : <p className="small muted">No approved writes yet.</p>}
        <p className="small faint mt8">Sample changes. Writes are simulated.</p>
      </section>
    </div>
  )
}
