/* Reply actions and file cards in chat (22 Oct 2026, after Claude's chat; Mothi: "make the chat experience something like this").
   ReplyBar: under every Raya reply. Copy, Read aloud, Good, Bad, Try again, and when it was sent. Quiet until you hover the reply;
   the last reply always shows it. Good and Bad are saved on the message (fb) and logged as reply_feedback.
   FileCard: a reply that holds rows (a list, signals, risks) also comes as a spreadsheet you can take away: a card with a thumbnail,
   its name, "Spreadsheet · CSV", and Download with a menu (Download CSV, Copy as table). Built in the browser; nothing is uploaded. */
import { useEffect, useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import { Icon as RayaIcon } from '@/components/icons'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { flags, threadShell } from '@/app/flags'
import { openCanvas } from '@/layouts/thread-shell/canvas'
import { Menu } from './ui'
import { fmtAgo } from '../time'
import { accountById } from '../model'

const plain = v => v == null ? '' : typeof v === 'object' ? '' : String(v)
// Rows of a run result as plain records: the company name first, then every simple field except ids.
export function rowsOf(r) {
  if (!Array.isArray(r?.rows) || !r.rows.length) return null
  return r.rows.map(x => {
    const out = { Company: accountById(x.whatId)?.Name || '' }
    for (const [k, v] of Object.entries(x)) {
      const key = k[0].toUpperCase() + k.slice(1)
      if (/id$/i.test(k)) continue
      if (plain(v)) out[key] = plain(v)
      // A list inside a row (risks, signals): its titles, why and evidence lines, joined, so the reason travels with the row.
      else if (Array.isArray(v) && v.length && typeof v[0] === 'object') {
        const titles = v.map(i => i.title || i.text).filter(Boolean), whys = v.map(i => i.why).filter(Boolean), ev = v.flatMap(i => (i.evidence || []).map(e => e.text)).filter(Boolean)
        if (titles.length) out[key] = titles.join('; ')
        if (whys.length) out['Why'] = whys.join('; ')
        if (ev.length) out['Evidence'] = ev.join('; ')
      }
    }
    return out
  })
}
const csvOf = rows => { const cols = [...new Set(rows.flatMap(Object.keys))], q = v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  return [cols.join(','), ...rows.map(r => cols.map(c => q(r[c] || '')).join(','))].join('\n') }
const tsvOf = rows => { const cols = [...new Set(rows.flatMap(Object.keys))]; return [cols.join('\t'), ...rows.map(r => cols.map(c => r[c] || '').join('\t'))].join('\n') }
const slug = s => String(s || 'raya-export').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function FileCard({ name, rows }) {
  const { notify, track } = useStore()
  const download = () => {
    const url = URL.createObjectURL(new Blob([csvOf(rows)], { type: 'text/csv' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: slug(name) + '.csv' }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
    track('reply_file_downloaded', { rows: rows.length })
  }
  const copy = () => { try { navigator.clipboard?.writeText(tsvOf(rows)) } catch {} notify('Copied. Paste it into a sheet.') }
  const view = () => openCanvas({ kind: 'table', title: name, meta: `Spreadsheet · CSV · ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`, rows, onDownload: download })
  /* Thread shell (client, 9 Dec 2026: the split View | Download | ⌄ overlapped and did not follow the card system): the same card
     as the artifact card. Icon tile (bulk), name and kind, one tonal View, a quiet Download icon, ⋮ for the rest. */
  if (threadShell) return (
    <div data-reply-artifact="" data-reply-file="" role="group" aria-label={name}>
      <span data-reply-artifact-icon="" aria-hidden="true"><RayaIcon name="sheet" size="sm" variant="bulk" /></span>
      <button type="button" data-reply-artifact-text="" data-reply-file-open="" onClick={view}>
        <b>{name}</b><small>Spreadsheet · CSV · {rows.length} {rows.length === 1 ? 'row' : 'rows'} · Click to view</small>
      </button>
      {/* Client (9 Dec 2026): View is the last thing on the card, with its arrow, like the artifact card's open arrow. */}
      <span data-reply-file-actions="">
        <Act label="Download CSV"><button type="button" data-reply-file-icon="" aria-label="Download CSV" onClick={download}><RayaIcon name="download" size="sm" /></button></Act>
        <Menu align="right" width={200} items={[
          { label: 'Download CSV', icon: 'download', onClick: download },
          { label: 'Copy as table', icon: 'copy', onClick: copy },
        ]} trigger={({ toggle, open }) => <button type="button" data-reply-file-icon="" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label="More file actions"><RayaIcon name="more" size="sm" /></button>} />
        <button type="button" data-reply-file-view="" onClick={view}>View<RayaIcon name="arrowR" size="xs" /></button>
      </span>
    </div>
  )
  return (
    <div className="file-card">
      <span className="file-card-thumb" aria-hidden="true"><i /><i><Icon name="sheet" /><svg viewBox="0 0 32 10"><polyline points="1,9 9,5 15,7 23,2 31,4" /></svg></i></span>
      <span className="file-card-text"><b className="truncate">{name}</b><small>Spreadsheet · CSV · {rows.length} {rows.length === 1 ? 'row' : 'rows'}</small></span>
      <span className="file-card-split">
        {/* Thread shell: View opens the rows as a canvas beside the thread (9 Dec 2026, client). */}
        {threadShell && <button className="file-card-view" onClick={() => openCanvas({ kind: 'table', title: name, meta: `Spreadsheet · CSV · ${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`, rows, onDownload: download })}>View</button>}
        <button className="file-card-main" onClick={download}>Download</button>
        <Menu align="right" width={200} items={[
          { label: 'Download CSV', icon: 'download', onClick: download },
          { label: 'Copy as table', icon: 'copy', onClick: copy },
        ]} trigger={({ toggle, open }) => <button className="file-card-more" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label="More download options"><Icon name="chev" /></button>} />
      </span>
    </div>
  )
}

// The words of a reply, for Copy and Read aloud.
const textOf = (m, extra) => [m.text, ...(m.lines || []), extra].filter(Boolean).join('\n')

/* Shell reply actions (8 Dec 2026 chat review): the app's icon family, 32px targets with 16px icons, a tooltip on hover and focus,
   linear by default and bulk when pressed. Legacy keeps its glyphs and native titles. */
const Glyph = ({ name, on }) => flags.shell ? <RayaIcon name={name} size="sm" variant={on ? 'bulk' : 'linear'} /> : <Icon name={name} fill={on} />
function Act({ label, children }) {
  if (!flags.shell) return children
  return <Tooltip><TooltipTrigger asChild>{children}</TooltipTrigger><TooltipContent side="bottom">{label}</TooltipContent></Tooltip>
}

export function ReplyBar({ chat, m, last, extra }) {
  const { dispatch, notify, track, send } = useStore()
  const [speaking, setSpeaking] = useState(false)
  useEffect(() => () => { if (speaking) window.speechSynthesis?.cancel() }, [speaking])
  const words = textOf(m, extra)
  const ask = (() => { const i = chat.messages.indexOf(m); for (let k = i - 1; k >= 0; k--) if (chat.messages[k].role === 'user') return chat.messages[k].text; return null })()
  const copy = () => { try { navigator.clipboard?.writeText(words) } catch {} notify('Copied') }
  const speak = () => {
    const ss = window.speechSynthesis; if (!ss) return notify('Read aloud is not available in this browser.')
    if (speaking) { ss.cancel(); return setSpeaking(false) }
    const u = new SpeechSynthesisUtterance(words); u.onend = () => setSpeaking(false); ss.cancel(); ss.speak(u); setSpeaking(true)
  }
  const rate = fb => { const v = m.fb === fb ? null : fb; dispatch({ type: 'chatMessageUpdate', chatId: chat.id, id: m.id, patch: { fb: v } }); if (v) { track('reply_feedback', { fb: v, kind: m.kind || 'text' }); notify(v === 'up' ? 'Thanks. Raya will do more like this.' : 'Thanks. Raya will learn from this.') } }
  const tip = label => flags.shell ? undefined : label
  const bar = (
    <div className={'reply-bar' + (last ? ' last' : '')} role="toolbar" aria-label="Reply actions">
      <Act label="Copy"><button className="reply-bar-button" onClick={copy} aria-label="Copy" title={tip('Copy')} disabled={!words}><Glyph name="copy" /></button></Act>
      <Act label={speaking ? 'Stop reading' : 'Read aloud'}><button className={'reply-bar-button' + (speaking ? ' on' : '')} onClick={speak} aria-label={speaking ? 'Stop reading' : 'Read aloud'} title={tip(speaking ? 'Stop reading' : 'Read aloud')} aria-pressed={speaking} disabled={!words}><Glyph name={speaking ? 'stop' : 'speaker'} on={speaking} /></button></Act>
      <Act label="Good reply"><button className={'reply-bar-button' + (m.fb === 'up' ? ' on' : '')} onClick={() => rate('up')} aria-label="Good reply" title={tip('Good reply')} aria-pressed={m.fb === 'up'}><Glyph name="thumbUp" on={m.fb === 'up'} /></button></Act>
      <Act label="Bad reply"><button className={'reply-bar-button' + (m.fb === 'down' ? ' on' : '')} onClick={() => rate('down')} aria-label="Bad reply" title={tip('Bad reply')} aria-pressed={m.fb === 'down'}><Glyph name="thumbDown" on={m.fb === 'down'} /></button></Act>
      {ask && <Act label="Try again"><button className="reply-bar-button" onClick={() => send(ask, chat.id)} disabled={chat.pending} aria-label="Try again" title={tip('Try again')}><Glyph name="refresh" /></button></Act>}
      {m.createdAt && <span className="reply-bar-when" title={new Date(m.createdAt).toLocaleString('en-GB')}>{fmtAgo(m.createdAt)}</span>}
    </div>
  )
  return flags.shell ? <TooltipProvider delayDuration={300}>{bar}</TooltipProvider> : bar
}
