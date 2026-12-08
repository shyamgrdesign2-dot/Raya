/* Profile header for a company or person record (9 Nov 2026, Mothi: "make people and company detail page ux like this [Intercom],
   to make it easy to scan, visual hierarchy etc. but try to maintain same design system, same tokens, variables").
   3 reads, top to bottom, each smaller than the last:
     1. Who: a logo tile or avatar, the name, and its 1 status chip (tier for a company, stance for a person).
     2. Facts: 1 line of icon and value pairs (domain, industry, size, owner; or title, company, city, email). Empty ones are left out.
     3. Numbers: 4 stats, label over value, so the page answers "how is this going" before any scrolling.
   Every value comes from the record or from what Raya already holds (deals, emails, meetings). Nothing is made up: no data says so. */
import { useEffect, useRef, useState } from 'react'
import { display, fieldOf, getPath, recordOf, recordsOf, titleOf } from '../crm'
import { emailsOf, meetingsOf } from '../data/crmViews'
import { isOpenOpp, roleOf, userName } from '../model'
import { rel } from '../time'
import { useStore } from '../store'
import Icon from '../icons'
import { Avatar, Modal, Select, money } from './ui'
import { openApprovals } from './ReviewTable'
import { newId } from '../data/crmViews'
import { recordPath } from './Suggestion'
import '../styles/record-hero.css'
import { flags } from '../app/flags'
import { HeaderStatusTag } from './patterns/card-shell'

const host = url => String(url || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '')
// Local time (Intercom shows it by the name): the time zone of the person's state or city. Only places Raya knows are mapped; any other
// place shows no time rather than a guessed one.
const TZ = { Illinois: 'America/Chicago', Texas: 'America/Chicago', Michigan: 'America/Detroit', Massachusetts: 'America/New_York', 'New York': 'America/New_York',
  California: 'America/Los_Angeles', 'San Francisco Bay Area': 'America/Los_Angeles', Washington: 'America/Los_Angeles', Colorado: 'America/Denver' }
const localTime = row => { const tz = TZ[row.MailingState] || TZ[row.MailingCity]; if (!tz) return null
  try { return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }) } catch { return null } }
const latest = xs => xs.map(x => x.at).filter(Boolean).sort().pop() || null

function heroOf(state, object, row) {
  const v = key => { const f = fieldOf(object, key), x = getPath(row, key); return x == null || x === '' ? '' : f ? display(f, x) : String(x) }
  const touch = latest([...emailsOf(object, row), ...meetingsOf(object, row)])
  if (object === 'company') {
    const deals = (state.opps || []).filter(o => o.AccountId === row.Id), open = deals.filter(isOpenOpp)
    const people = recordsOf(state, 'person').filter(p => p.AccountId === row.Id).length
    return {
      chip: v('raya.tier'),
      facts: [
        row.Website && { icon: 'globe', text: host(row.Website), href: /^https?:/.test(row.Website) ? row.Website : 'https://' + host(row.Website) },
        v('Industry') && { icon: 'brief', text: v('Industry') },
        row.NumberOfEmployees && { icon: 'people', text: `${Number(row.NumberOfEmployees).toLocaleString('en-US')} employees` },
        row.OwnerId && { icon: 'user', text: userName(row.OwnerId) || v('OwnerId'), label: 'Owner' },
      ].filter(Boolean),
      stats: [
        { label: 'Open pipeline', value: open.length ? money(open.reduce((a, o) => a + (o.Amount || 0), 0)) : 'None', sub: `${open.length} open ${open.length === 1 ? 'deal' : 'deals'}` },
        { label: 'People', value: String(people), sub: people ? null : 'None added yet' },
        { label: 'Last touch', value: touch ? rel(touch) : 'None yet', sub: null },
        { label: 'Health', value: v('raya.health') || 'Not set', tone: { Healthy: 'good', Watch: 'warn', 'At risk': 'bad' }[v('raya.health')] },
      ],
    }
  }
  // person
  const roles = (state.opps || []).flatMap(o => (o.contactRoles || []).filter(r => r.ContactId === row.Id).map(r => ({ o, role: roleOf(r) })))
  const open = roles.filter(r => isOpenOpp(r.o)), meets = meetingsOf(object, row)
  return {
    chip: v('raya.stance'),
    company: row.AccountId ? { id: row.AccountId, name: titleOf(state, 'company', row.AccountId) } : null,
    facts: [
      v('Title') && { icon: 'brief', text: v('Title') },
      v('MailingCity') && { icon: 'pin', text: v('MailingCity') },
      localTime(row) && { icon: 'clock', text: `${localTime(row)} local time`, label: 'Their local time' },
      row.Email && { icon: 'mail', text: row.Email, href: 'mailto:' + row.Email },
      // A person has no owner of their own: the company's owner is who looks after them, said as such.
      row.AccountId && recordOf(state, 'company', row.AccountId)?.OwnerId && { icon: 'user', text: `${userName(recordOf(state, 'company', row.AccountId).OwnerId)}, owner`, label: 'Owner of their company' },
    ].filter(Boolean),
    stats: [
      { label: 'Open deals', value: String(open.length), sub: open[0] ? `${open[0].role || 'Contact'} on ${open[0].o.Name}` : 'Not on a deal yet' },
      { label: 'Stance', value: v('raya.stance') || 'Not set', tone: { Champion: 'good', Supporter: 'good', Blocker: 'bad', 'Changed role': 'warn' }[v('raya.stance')] },
      { label: 'Last touch', value: touch ? rel(touch) : 'None yet', sub: null },
      { label: 'Meetings', value: String(meets.length), sub: meets.length ? `Last ${rel(latest(meets))}` : 'None yet' },
    ],
  }
}

export function saveRecordDraft(dispatch, object, row, { id, person, subject, body }) {
  dispatch({ type: 'draftCreate', draft: { id, origin: 'record', status: 'pending', whoId: person.Id,
    whatId: person.AccountId || null, toAddress: person.Email, subject, body } })
  const text = `drafted an email “${subject}” to ${person.Name}. It waits in Approvals.`
  const source = { kind: 'draft', from: 'You', at: new Date().toISOString() }
  dispatch({ type: 'crmLog', object, id: row.Id, text, icon: 'mail', source })
  if (object === 'company') dispatch({ type: 'crmLog', object: 'person', id: person.Id, text, icon: 'mail', source })
}

/* Message (Intercom: "Message company", "Send a message"). Raya never sends on its own: the email is saved as a draft that waits in
   Approvals, like every other email. A company picks 1 of its people with an email; a person is the recipient. */
function MessageModal({ object, row, title, onClose }) {
  const { state, dispatch, notify } = useStore()
  const people = object === 'company' ? recordsOf(state, 'person').filter(p => p.AccountId === row.Id && p.Email) : [row].filter(p => p.Email)
  const [to, setTo] = useState(people[0]?.Id || ''), [subject, setSubject] = useState(''), [body, setBody] = useState('')
  const who = people.find(p => p.Id === to)
  const first = String(who?.FirstName || who?.Name || '').split(' ')[0]
  useEffect(() => { if (first && !body) setBody(`Hi ${first},\n\n\n\n${state.user?.Name?.split(' ')[0] || 'Ben'}`) }, [to])
  const save = () => {
    saveRecordDraft(dispatch, object, row, { id: newId('drf'), person: who, subject: subject.trim(), body })
    onClose(); notify(`Draft to ${who.Name} waits in Approvals.`, { label: 'Open', onClick: openApprovals })
  }
  return (
    <Modal title={object === 'company' ? `Message ${title}` : `Message ${first || title}`} onClose={onClose} size="medium"
      foot={<><span className="crm-meta grow">Waits in Approvals. Nothing is sent until you approve it.</span><button className="btn lg" onClick={onClose}>Cancel</button><button className="btn primary lg" disabled={!who || !subject.trim() || !body.trim()} onClick={save}>Save draft</button></>}>
      {!people.length ? <p className="crm-none">{object === 'company' ? 'No one at this company has an email yet.' : 'This person has no email yet.'} Add one in Details first.</p>
        : <div className="record-view-form">
          {object === 'company' && <label className="record-view-field"><span>To</span><Select aria-label="To" value={to} onChange={e => setTo(e.target.value)}>{people.map(p => <option key={p.Id} value={p.Id}>{`${p.Name}, ${p.Title || p.Email}`}</option>)}</Select></label>}
          {object === 'person' && <p className="crm-meta">To {who.Name}, {who.Email}</p>}
          <label className="record-view-field"><span>Subject</span><input className="input" autoFocus value={subject} onChange={e => setSubject(e.target.value)} /></label>
          <label className="record-view-field"><span>Message</span><textarea className="input record-view-textarea" rows={8} value={body} onChange={e => setBody(e.target.value)} /></label>
        </div>}
    </Modal>
  )
}

// The name, with a pencil to rename it in place (Intercom). Enter saves, Escape cancels; the change is logged like any field edit.
function Name({ title, onRename }) {
  const [edit, setEdit] = useState(false), [v, setV] = useState(title), box = useRef(null)
  useEffect(() => { if (edit) box.current?.select() }, [edit])
  if (edit) {
    const done = ok => { setEdit(false); if (ok && v.trim() && v.trim() !== title) onRename(v.trim()); else setV(title) }
    return <input ref={box} className="input record-hero-rename" autoComplete="off" aria-label="Name" value={v} onChange={e => setV(e.target.value)} onBlur={() => done(true)}
      onKeyDown={e => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false) }} />
  }
  return <><h1 className="record-page-title">{title}</h1>{onRename && <button className="icon-button sm record-hero-pencil" aria-label="Edit name" title="Edit name" onClick={() => { setV(title); setEdit(true) }}><Icon name="edit" /></button>}</>
}

export default function RecordHero({ object, row, title, one, actions, onRename }) {
  const { state, go } = useStore()
  const [messaging, setMessaging] = useState(false)
  const h = heroOf(state, object, row)
  return (
    <header className="record-hero">
      <div className="record-hero-top">
        {object === 'company' ? <span className="record-hero-logo" aria-hidden="true">{String(title || '?').trim()[0]?.toUpperCase()}</span>
          : <span className="record-hero-avatar" aria-hidden="true"><Avatar name={title} /></span>}
        <div className="record-hero-who">
          <div className="record-hero-name">
            <Name title={title} onRename={onRename} />
            {!flags.shell && <span className="chip record-hero-kind">{one}</span>}
            {h.chip && (flags.shell ? <HeaderStatusTag label={h.chip} /> : <span className="chip record-hero-chip">{h.chip}</span>)}
          </div>
          <ul className="record-hero-facts" aria-label="Key facts">
            {flags.shell && one && <li><span>{one}</span></li>}
            {h.company && <li><button className="record-page-subtitle link-button" onClick={() => go(recordPath('company', h.company.id))}>{!flags.shell && <Icon name="building" />}{h.company.name}</button></li>}
            {h.facts.map(f => <li key={f.icon + f.text} title={f.label}>{f.href ? <a className="record-hero-link" href={f.href} target={f.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{!flags.shell && <Icon name={f.icon} />}{f.text}</a> : <>{!flags.shell && <Icon name={f.icon} />}<span>{f.text}</span></>}</li>)}
          </ul>
        </div>
        <div className="record-hero-actions">{actions}
          <button className="btn primary lg" onClick={() => setMessaging(true)}><Icon name="send" />{object === 'company' ? 'Message company' : 'Send a message'}</button></div>
      </div>
      <dl className="record-hero-stats">
        {h.stats.map(s => <div key={s.label} className="record-hero-stat"><dt>{s.label}</dt><dd className={s.tone ? 'tone-' + s.tone : /^(Not set|None|None yet|0)$/.test(s.value) ? 'tone-empty' : undefined}>{s.value}</dd>{s.sub && <dd className="record-hero-sub">{s.sub}</dd>}</div>)}
      </dl>
      {messaging && <MessageModal object={object} row={row} title={title} onClose={() => setMessaging(false)} />}
    </header>
  )
}
