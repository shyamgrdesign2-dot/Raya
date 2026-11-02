import { useEffect, useState } from 'react'
import Icon from '../icons'
import { TRUST, USERS, SHARED_OWNER_ID } from '../data'
import { useStore } from '../store'
import { Logo } from '../components/ui'
import { Logo as RayaMark } from '../components/Shell'
import { CHANNELS, DEMO_INVITE, INVITE_USES, SIGNIN_METHODS, channelLabel, linkLeft, mmss, safeNext } from '../account'

/* Entry (Proposed, PLG 16 Oct 2026). #/signin has 2 tabs: Start free (a new account, no invite needed) and Sign in (returning).
   Methods: Google (signs in at once, simulated consent), Slack and Telegram (a sign-in link that lasts 10 minutes). ?next= from the
   website lands the user on that app route after (account.js safeNext). Invite links (#/invite/<code>) still join the inviter's
   workspace as a Member. Outside the rail and shell. Everything is simulated: no message leaves this browser. Copy: docs/messaging-and-lifecycle.md. */

// Who an invite code is from, or why it does not work. The demo code is Taylor Reed's (Demo seed).
function inviteOf(state, code) {
  const c = String(code || '').toUpperCase()
  const mine = (state.invites || []).find(i => i.code === c)
  if (mine) {
    if (mine.revokedAt) return { ok: false, why: `This link was turned off. Ask ${state.user.Name} for a new one.` }
    if ((mine.uses || 0) >= (mine.maxUses || INVITE_USES)) return { ok: false, why: 'This link has been used up. Ask for a new one.' }
    return { ok: true, code: c, inviter: state.user.Name }
  }
  if (c === DEMO_INVITE) return { ok: true, code: c, inviter: USERS.find(u => u.Id === SHARED_OWNER_ID).Name, demo: true }
  return { ok: false, why: 'This invite link does not work. Ask your teammate for a new one.' }
}

function AuthShell({ children }) {
  return (
    <div className="auth">
      <div className="auth-card">
        <div className="row gap8 auth-brand"><RayaMark /><b>Raya</b></div>
        {children}
      </div>
      <p className="auth-foot">{TRUST}</p>
    </div>
  )
}

export function InviteLanding({ code }) {
  const { state, dispatch, go } = useStore()
  const inv = inviteOf(state, code)
  const accept = () => { if (state.session) dispatch({ type: 'signOut' }); go('/signin?invite=' + inv.code) }
  if (!inv.ok) return (
    <AuthShell>
      <h1 className="auth-heading">This invite does not work</h1>
      <p className="muted">{inv.why}</p>
      <div className="auth-actions stack">
        <button className="btn primary auth-button" onClick={() => go(state.session ? '/home' : '/signin?mode=start')}>{state.session ? 'Back to Raya' : 'Start free'}</button>
      </div>
      {!state.session && <p className="small muted mt12">No invite needed.</p>}
    </AuthShell>
  )
  return (
    <AuthShell>
      <h1 className="auth-heading">{inv.inviter} invited you to Raya</h1>
      <p className="muted">Hire AI teammates for pipeline, renewals and the CRM.</p>
      <p className="small muted mt8">You join as a Member.</p>
      {state.session && <p className="auth-note mt16">Signed in as {state.user.Name}. Accepting starts a new account.</p>}
      <div className="auth-actions"><button className="btn primary auth-button" onClick={accept}>Accept invite</button></div>
    </AuthShell>
  )
}

const MODES = [{ id: 'start', label: 'Start free' }, { id: 'signin', label: 'Sign in' }]

export function SignIn({ invite, mode, next: rawNext }) {
  const { state, dispatch, reset, go, notify, signIn, track } = useStore()
  const inv = invite ? inviteOf(state, invite) : null
  const next = safeNext(rawNext)
  // Start free unless the link asks for Sign in, or this browser signed out of an account (returnTo).
  const [tab, setTab] = useState(MODES.some(m => m.id === mode) ? mode : state.returnTo ? 'signin' : 'start')
  const login = state.login
  const joining = !!inv?.ok, fresh = !joining && tab === 'start'
  const pick = method => {
    if (fresh || joining) track('signup_started', { method, next: next || undefined, invite: joining || undefined })
    if (method === 'google') return signIn('google', { fresh, next, invite: joining ? inv.code : null, inviter: joining ? inv.inviter : null })
    dispatch({ type: 'loginStart', via: method, invite: joining ? inv.code : null, mode: fresh ? 'start' : 'signin', next })
  }
  const demo = kind => { reset(kind); go(next || (kind === 'new' ? '/welcome' : '/home')); notify(kind === 'new' ? 'New user started' : 'Repeat user loaded') }
  if (login) return <LinkSent login={login} inviter={joining ? inv.inviter : null} />
  const had = state.stage === 'repeat' || state.agents.length > 0
  return (
    <AuthShell>
      {!joining && <div className="seg auth-tabs" role="tablist" aria-label="Start free or sign in">{MODES.map(m => (
        <button key={m.id} type="button" role="tab" aria-selected={tab === m.id} className={tab === m.id ? 'on' : ''} onClick={() => setTab(m.id)}>{m.label}</button>
      ))}</div>}
      {joining ? <>
        <h1 className="auth-heading">Join {inv.inviter} on Raya</h1>
        <p className="muted">Join as a Member. No password.</p>
      </> : fresh ? <>
        <h1 className="auth-heading">Close more deals with AI teammates</h1>
        <ul className="auth-ticks"><li><Icon name="check" />Pipeline, renewals and CRM upkeep, done for you</li><li><Icon name="check" />Nothing sends or changes without your approval</li></ul>
        <p className="auth-free">14-day free trial. No credit card.</p>
      </> : <>
        <h1 className="auth-heading">Sign in to Raya</h1>
        <p className="muted">Use the way you signed up. No password.</p>
      </>}
      <div className="auth-actions stack">
        {SIGNIN_METHODS.map((m, i) => (
          <button key={m.id} className={'btn auth-button' + (i === 0 ? ' primary' : '')} onClick={() => pick(m.id)}><Logo name={m.logo} size={20} />Continue with {m.label}</button>
        ))}
      </div>
      {fresh && <p className="small muted mt12">Set up in about 2 minutes. No invite needed.</p>}
      {fresh && had && <p className="auth-note mt12">This browser has an account. Sign in to get it back.</p>}
      {inv && !inv.ok && <p className="auth-note mt16">{inv.why}</p>}
      <div className="row gap8 wrap auth-demo">
        <button className="link-button" onClick={() => demo('new')}>Start as new user</button>
        <button className="link-button" onClick={() => demo('repeat')}>Switch to repeat user</button>
      </div>
    </AuthShell>
  )
}

/* The link Raya sent to Slack or Telegram. It counts down from 10 minutes. Expired: the live app's copy, and a new link. */
function LinkSent({ login, inviter }) {
  const { dispatch, signIn } = useStore()
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t) }, [])
  const left = linkLeft(login), ch = channelLabel(login.via), app = CHANNELS.find(c => c.id === login.via)?.logo
  const fresh = login.mode === 'start' && !login.invite
  const again = () => dispatch({ type: 'loginStart', via: login.via, invite: login.invite, mode: login.mode, next: login.next })
  if (left <= 0) return (
    <AuthShell>
      <span className="auth-icon off"><Icon name="clock" /></span>
      <h1 className="auth-heading">This link expired</h1>
      <p className="muted">Links last 10 minutes. Get a new one in {ch}.</p>
      <div className="auth-actions stack">
        <button className="btn primary auth-button" onClick={again}>Send a new link</button>
        <button className="btn auth-button" onClick={() => dispatch({ type: 'loginCancel' })}>Use another way</button>
      </div>
    </AuthShell>
  )
  const what = fresh ? 'create your Raya account' : `sign in to Raya${inviter ? ` and join ${inviter}` : ''}`
  return (
    <AuthShell>
      <h1 className="auth-heading">Check {ch}</h1>
      <p className="muted">Link sent. Valid 10 minutes.</p>
      <div className="auth-message mt16" aria-label={`Message from Raya in ${ch}`}>
        <div className="row gap8"><Logo name={app} size={20} /><b className="grow">Raya</b></div>
        <p className="mt8">Tap to {what}. The link works once.</p>
        <button className="btn primary mt12 auth-button" onClick={() => signIn(login.via, { fresh, invite: login.invite, inviter, next: login.next })}>{fresh ? 'Create my account' : 'Sign in to Raya'}</button>
      </div>
      <p className="small muted mt12" role="timer">Link expires in {mmss(left)}</p>
      <div className="row gap8 wrap auth-demo">
        <button className="link-button" onClick={() => dispatch({ type: 'loginCancel' })}>Use another way</button>
        <button className="link-button" onClick={() => dispatch({ type: 'loginExpire' })}>Skip 10 minutes</button>
      </div>
    </AuthShell>
  )
}
