/* Settings > Sending > Email validation (19 Oct 2026). Whether mailguard is running, what it found for each address Raya will send to,
   and which drafts the send check holds. Check again re-asks mailguard for every address on a pending draft. */
import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { VERDICT, check, health, verifyOf } from '../mailguard'
import { sendCheck } from '../deliverability'
import { displayName, personByEmail } from '../model'
import { fmtTime } from '../time'

export default function EmailCheck() {
  const { state, dispatch, notify } = useStore()
  const V = verifyOf(state), rows = Object.entries(V.results).sort((a, b) => (a[1].score ?? 0) - (b[1].score ?? 0))
  const [busy, setBusy] = useState(false)
  const pending = (state.drafts || []).filter(d => d.status === 'pending' && d.toAddress)
  const held = pending.map(d => ({ d, why: sendCheck(state, d) })).filter(x => x.why)
  const tally = rows.reduce((t, [, r]) => ({ ...t, [r.verdict]: (t[r.verdict] || 0) + 1 }), {})
  const again = async () => {
    setBusy(true)
    const h = await health()
    if (!h) { dispatch({ type: 'verifySet', status: 'off' }); setBusy(false); return notify('mailguard is not running. Raya uses the verified flag on file.') }
    const list = [...new Set([...pending.map(d => d.toAddress.toLowerCase()), ...Object.keys(V.results)])]
    const r = await check(list)
    dispatch(r ? { type: 'verifySet', status: 'on', version: h.version, results: r } : { type: 'verifySet', status: 'off' })
    setBusy(false); notify(r ? `${list.length} ${list.length === 1 ? 'address' : 'addresses'} checked` : 'mailguard did not answer.')
  }
  return (
    <section className="card set-card" aria-label="Email validation">
      <div className="row gap8 wrap"><Icon name="verified" /><b className="grow min-width-0">Email validation</b>
        <span className={'status ' + (V.status === 'on' ? 'running' : '')}>{V.status === 'on' ? `mailguard ${V.version || ''}`.trim() : V.status === 'off' ? 'Not running' : 'Checking'}</span>
        <button className="btn sm" disabled={busy} onClick={again}>{busy ? <><span className="pulse" />Checking</> : <><Icon name="refresh" />Check again</>}</button></div>
      <p className="small muted mt8">{V.status === 'on'
        ? 'mailguard checks every address before it sends. Bad ones are held.'
        : 'mailguard is off. Raya uses the verified flag on file.'}</p>
      {V.status !== 'on' && <pre className="platform-preformatted mt8" tabIndex={0} aria-label="Command to start the email check service">../mailguard-service/.venv/bin/uvicorn mailguard.api:app --port 8017</pre>}
      {rows.length > 0 && <p className="small mt8">{['deliverable', 'risky', 'undeliverable', 'unknown'].filter(k => tally[k]).map(k => `${tally[k]} ${VERDICT[k][0].toLowerCase()}`).join(' · ')}{V.at ? ` · last checked ${fmtTime(V.at)}` : ''}</p>}
      {held.length > 0 && <><h4 className="sub mt12">Held at send time <span className="muted">{held.length}</span></h4>
        <ul className="platform-list">{held.map(({ d, why }) => <li key={d.id} className="small"><b>{displayName(personByEmail(d.toAddress)) || d.toAddress}</b> <span className="muted">{d.toAddress}. {why}</span></li>)}</ul></>}
      {rows.length > 0 && <><h4 className="sub mt12">Checked addresses</h4>
        <ul className="platform-list">{rows.slice(0, 30).map(([email, r]) => <li key={email} className="row gap8 wrap small">
          <span className="grow min-width-0 truncate"><b>{email}</b> <span className="muted">{r.reason === 'ok' ? 'Passed every check' : String(r.reason || '').replace(/→/g, 'to')}</span></span>
          <span className={'status ' + (VERDICT[r.verdict]?.[1] || '')}>{VERDICT[r.verdict]?.[0] || r.verdict}</span><span className="faint">{r.score}</span></li>)}</ul></>}
    </section>
  )
}
