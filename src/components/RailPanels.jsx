import { createPortal } from 'react-dom'
import Icon from '../icons'
import { useStore } from '../store'
import { Modal } from './ui'
import { searchKeys } from './GlobalSearch'
import { PROMISE, TRUST } from '../data'

/* What's new and Help (Proposed), opened from the rail. What's new lists what shipped in this prototype, newest first, and the
   rail shows a dot until it has been opened once (saved per browser). Help points at the paths a founder needs first. */
const NEWS = [
  { id: 'n8', date: '16 Oct 2026', title: 'Start free', body: 'Anyone can start free with Google, Slack or Telegram. No invite needed. Your first agent is ready in minutes, on the Starter plan.' },
  { id: 'n7', date: '16 Oct 2026', title: 'Team threads', body: 'Put a few agents on 1 goal, like saving a renewal. They hand work to each other. You approve what goes out.' },
  { id: 'n6', date: '14 Oct 2026', title: 'Raya handles your inbox and calendar', body: 'Say "triage my inbox", "find a time with Priya" or ask about a shared document. Raya drafts, you say send.' },
  { id: 'n5', date: '14 Oct 2026', title: 'Google Workspace', body: 'Mail, Calendar, Drive, Docs, Sheets, Tasks, Meet and Contacts in 1 connection.' },
  { id: 'n4', date: '13 Oct 2026', title: 'Meet your AI teammates', body: '12 teammates with faces and names. Hire one for a job, then chat with them.' },
  { id: 'n3', date: '13 Oct 2026', title: 'Vault and Settings', body: 'See what Raya knows, correct it or make it forget. Set quiet hours and where Raya reaches you in Settings.' },
  { id: 'n2', date: '13 Oct 2026', title: 'Raya on Slack and Telegram', body: 'Get nudges and approve drafts where you already chat.' },
  { id: 'n1', date: '13 Oct 2026', title: 'Search everything', body: `Press ${'{keys}'} to find any account, person, deal, agent or chat.` },
]
const SEEN = 'raya_news_seen'
export const newsUnseen = () => { try { return localStorage.getItem(SEEN) !== NEWS[0].id } catch { return false } }
export const markNewsSeen = () => { try { localStorage.setItem(SEEN, NEWS[0].id) } catch {} }

export function WhatsNew({ onClose }) {
  return createPortal(
    <Modal title="What's new" onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Done</button></>}>
      <ol className="news">{NEWS.map(n => (
        <li key={n.id}><small className="muted">{n.date}</small><b>{n.title}</b><p className="muted">{n.body.replace('{keys}', searchKeys)}</p></li>
      ))}</ol>
    </Modal>, document.body)
}

export function Help({ onClose, onSearch }) {
  const { go, setInviteOpen } = useStore()
  const to = path => () => { onClose(); go(path) }
  const rows = [
    { icon: 'personAdd', title: 'Invite your team', sub: 'Raya works better with your team.', on: () => { onClose(); setInviteOpen(true) } },
    { icon: 'lock', title: 'How Raya handles your data', sub: 'Masking, approvals and what Raya keeps.', on: to('/settings/privacy') },
    { icon: 'mail', title: 'Contact support', sub: "Tell us what you need. We reply on Slack or Telegram.", on: to((window.location.hash.slice(1).startsWith('/settings/support') ? window.location.hash.slice(1) : '/settings/support?here=' + encodeURIComponent(window.location.hash.slice(1)))) },
    { icon: 'search', title: 'Search', sub: `Press ${searchKeys} from anywhere.`, on: () => { onClose(); onSearch?.() } },
  ]
  return createPortal(
    <Modal title="Help" onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Done</button></>}>
      <p className="muted help-intro">{PROMISE} {TRUST}</p>
      <div className="help-list">{rows.map(r => (
        <button key={r.title} className="help-row" onClick={r.on}><span className="help-icon"><Icon name={r.icon} /></span><span className="grow min-width-0"><b>{r.title}</b><small className="muted">{r.sub}</small></span><Icon name="right" className="faint" /></button>
      ))}</div>
      <h4 className="sub mt16">In any chat</h4>
      <p className="muted">Type <b>/help</b> to see commands: <b>/clear</b>, <b>/disconnect</b>, <b>/delete_me</b>.</p>
    </Modal>, document.body)
}
