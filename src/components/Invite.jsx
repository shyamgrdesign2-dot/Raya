import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Modal } from './ui'
import { INVITE_LIMIT, INVITE_USES, inviteCode, inviteUrl, invitesLeft, liveInvites } from '../account'
import { newId } from '../model'
import { now, rel } from '../time'

/* Invite your team (Proposed, after the earlier live app's invite dialog). Anyone can start free (#/signin); an invite link joins your
   workspace as a Member. Each person makes up to INVITE_LIMIT links, each good for INVITE_USES sign-ups. A link opens #/invite/<code>. */
export function InviteModal({ onClose }) {
  return (
    <Modal title="Invite your team" onClose={onClose} size="medium"
      foot={<><span className="grow" /><span className="modal-actions"><button className="btn primary" onClick={onClose}>Done</button></span></>}>
      <InviteLinks />
    </Modal>
  )
}

/* Make, copy and revoke invite links. Used by the dialog and Settings > Team members and invites. */
// bare: inside a settings section, whose header already says what a link does and how many are left.
export function InviteLinks({ bare }) {
  const { state, dispatch, notify } = useStore()
  const [name, setName] = useState('')
  const [fresh, setFresh] = useState(null)
  const left = invitesLeft(state), links = liveInvites(state)
  const copy = code => { try { navigator.clipboard?.writeText(inviteUrl(code))?.catch?.(() => {}) } catch {} notify('Link copied') }
  const create = () => {
    if (!left) return
    const invite = { id: newId('ivt'), createdAt: now(), ownerId: state.user.Id, name: name.trim() || null, code: inviteCode(), uses: 0, maxUses: INVITE_USES, revokedAt: null }
    dispatch({ type: 'inviteCreate', invite })
    setFresh(invite.id); setName('')
    copy(invite.code)
  }
  const revoke = i => { dispatch({ type: 'inviteRevoke', id: i.id }); notify('Link revoked') }
  return (
    <>
      {!bare && <p>Each link adds 1 person as a Member.</p>}
      {!bare && <p className="muted small mt8">{left ? `${left} left` : `All ${INVITE_LIMIT} used. Revoke 1 to add.`}</p>}
      <div className={'row gap8 invite-make' + (bare ? '' : ' mt16')}>
        <input className="input grow" aria-label="Name (optional)" placeholder="Name (optional)" value={name} maxLength={60} disabled={!left}
          onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && create()} />
        <button className={'btn' + (bare ? '' : ' primary')} disabled={!left} onClick={create}><Icon name="chain" />Create link</button>
      </div>
      {links.length > 0 && <h4 className={'sub ' + (bare ? 'mt8' : 'mt24')}>Your links</h4>}
      {!links.length ? null : <div className="invite-list">{links.map(i => (
        <div key={i.id} className="invite-row row gap12">
          <span className="grow min-width-0">
            <b className="truncate">{i.name || 'Unnamed link'}</b>
            <small className="muted">…{i.code.slice(-4)} · {i.uses || 0}/{i.maxUses || INVITE_USES} used · {rel(i.createdAt)}</small>
            {fresh === i.id && <small className="ok">Copied. Send it in Slack or email.</small>}
          </span>
          <button className="btn sm" onClick={() => copy(i.code)}><Icon name="copy" />Copy</button>
          <button className="btn sm danger" onClick={() => revoke(i)}>Revoke</button>
        </div>
      ))}</div>}
    </>
  )
}
