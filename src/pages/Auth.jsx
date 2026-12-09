import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { RayaThemeScope } from '@/app/providers/raya-theme-provider'
import { threadShell } from '@/app/flags'
import Icon from '../icons'
import { TRUST, USERS, SHARED_OWNER_ID } from '../data'
import { useStore } from '../store'
import { Logo, Segmented } from '../components/ui'
import { Logo as RayaMark } from '../components/Shell'
import { Icon as RayaIcon } from '../components/icons'
import { Button } from '../components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { EntryFrame } from '../features/first-run-wave'
import { accountEventProps, workspaceLabel } from '../features/first-run-wave/model'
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
    return { ok: true, code: c, inviter: state.user.Name, workspace: mine.workspace || workspaceLabel(state) }
  }
  if (c === DEMO_INVITE) return { ok: true, code: c, inviter: USERS.find(u => u.Id === SHARED_OWNER_ID).Name, workspace: 'Acme', demo: true }
  return { ok: false, why: 'Ask your teammate for a new link.' }
}

/* Google sign-in mock (simulated): the account picker, then the consent screen with read-only Gmail, Calendar and Contacts. */
const GOOGLE_SCOPES = [
  ['mail', 'Read your email', 'Gmail, read only. Raya never sends without you.'],
  ['calendar', 'See your calendar', 'Meetings to prep for and log.'],
  ['people', 'See your contacts', 'To match people to companies.'],
]
function GoogleMock({ step, onPick, onAllow, onCancel }) {
  // A pop-up window over the whole page (seventh session, client): portalled to the body so no card or frame clips it, with the
  // window bar and Google's address, the way a real OAuth pop-up opens.
  return createPortal(<RayaThemeScope className="raya-overlay-theme" data-google-scope=""><div data-google-mock="" role="dialog" aria-modal="true" aria-label="Sign in with Google">
    <div data-google-card="">
      <div data-google-window="" aria-hidden="true"><span data-google-dots=""><i /><i /><i /></span><span data-google-url=""><RayaIcon name="lock" size="xs" />accounts.google.com</span></div>
      <p data-google-brand=""><Logo name="Google Workspace" size={20} />Sign in with Google</p>
      {step === 'pick' ? <>
        <h2>Choose an account</h2><p data-google-sub="">to continue to <b>Raya</b></p>
        <button type="button" data-google-account="" onClick={onPick}><span data-google-avatar="">B</span><span><b>Ben Carter</b><small>ben@northwind.io</small></span></button>
        <button type="button" data-google-account="" onClick={onPick}><span data-google-avatar="" data-other="">+</span><span><b>Use another account</b></span></button>
        <footer><button type="button" onClick={onCancel}>Cancel</button></footer>
      </> : <>
        <h2>Raya wants to access your Google Account</h2><p data-google-sub="">ben@northwind.io</p>
        <ul>{GOOGLE_SCOPES.map(([icon, title, sub]) => <li key={title}><RayaIcon name={icon} size="sm" variant="bulk" /><span><b>{title}</b><small>{sub}</small></span></li>)}</ul>
        <p data-google-note="">Simulated. Nothing leaves this browser. You can remove access any time in Connectors.</p>
        <footer><button type="button" onClick={onCancel}>Cancel</button><button type="button" data-primary="" onClick={onAllow}>Allow</button></footer>
      </>}
    </div>
  </div></RayaThemeScope>, document.body)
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

export function InviteLanding({ code, modern }) {
  return modern ? <ModernInviteLanding code={code} /> : <LegacyInviteLanding code={code} />
}

function LegacyInviteLanding({ code }) {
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
      <p className="muted">Hire AI agents for pipeline, renewals and the CRM.</p>
      <p className="small muted mt8">You join as a Member.</p>
      {state.session && <p className="auth-note mt16">Signed in as {state.user.Name}. Accepting starts a new account.</p>}
      <div className="auth-actions"><button className="btn primary auth-button" onClick={accept}>Accept invite</button></div>
    </AuthShell>
  )
}

const MODES = [{ id: 'start', label: 'Start free' }, { id: 'signin', label: 'Sign in' }]

export function SignIn({ modern, ...props }) {
  return modern ? <ModernSignIn {...props} /> : <LegacySignIn {...props} />
}

function LegacySignIn({ invite, mode, next: rawNext }) {
  const { state, dispatch, reset, go, notify, signIn, track } = useStore()
  const inv = invite ? inviteOf(state, invite) : null
  const next = safeNext(rawNext)
  // Start free unless the link asks for Sign in, or this browser signed out of an account (returnTo).
  const [tab, setTab] = useState(MODES.some(m => m.id === mode) ? mode : state.returnTo ? 'signin' : 'start')
  const login = state.login
  const joining = !!inv?.ok, fresh = !joining && tab === 'start'
  const [google, setGoogle] = useState(null)
  const googleIn = () => { setGoogle(null); signIn('google', { fresh, next, invite: joining ? inv.code : null, inviter: joining ? inv.inviter : null }) }
  const pick = method => {
    if (fresh || joining) track('signup_started', { method, next: next || undefined, invite: joining || undefined })
    // Thread shell (fifth session): a new account plays Google's own steps first, account then consent, so the first look
    // in Getting started has a believable reason to read Gmail and Calendar.
    if (method === 'google' && threadShell && fresh) return setGoogle('pick')
    if (method === 'google') return googleIn()
    dispatch({ type: 'loginStart', via: method, invite: joining ? inv.code : null, mode: fresh ? 'start' : 'signin', next })
  }
  const demo = kind => { reset(kind); go(next || (kind === 'new' ? '/welcome' : '/home')); notify(kind === 'new' ? 'New user started' : 'Repeat user loaded') }
  if (login) return <LinkSent login={login} inviter={joining ? inv.inviter : null} />
  const had = state.stage === 'repeat' || state.agents.length > 0
  return (
    <AuthShell>
      {google && <GoogleMock step={google} onPick={() => setGoogle('consent')} onAllow={googleIn} onCancel={() => setGoogle(null)} />}
      {!joining && <Segmented mode="tabs" className="auth-tabs" label="Start free or sign in" value={tab} onChange={setTab} opts={MODES.map(m => ({ id: m.id, label: m.label }))} />}
      {joining ? <>
        <h1 className="auth-heading">Join {inv.inviter} on Raya</h1>
        <p className="muted">Join as a Member. No password.</p>
      </> : fresh ? <>
        <h1 className="auth-heading">Close more deals with AI agents</h1>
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

function EntryHeading({ title, description }) {
  return <div className="raya-entry-heading">
    <h1>{title}</h1>
    {description && <p>{description}</p>}
  </div>
}

function useEntryMethods({ mode, next, joining, inv }) {
  const { state, dispatch, signIn, track } = useStore()
  const visited = useRef(new Set())
  const fresh = !joining && mode === 'start'
  useEffect(() => {
    const view = joining ? 'invite' : mode
    if (visited.current.has(view)) return
    visited.current.add(view)
    track('signin_viewed', { ...accountEventProps(state), mode: view, has_next: !!next, invite: joining })
  }, [joining, mode, next, state, track])

  return method => {
    if (fresh || joining) track('signup_started', {
      ...accountEventProps(state), method, next: next || undefined, invite: joining || undefined,
    })
    if (method === 'google') return signIn('google', {
      fresh, next, invite: joining ? inv.code : null, inviter: inv?.inviter, workspace: inv?.workspace,
    })
    dispatch({ type: 'loginStart', via: method, invite: joining ? inv.code : null, mode: fresh ? 'start' : 'signin', next })
  }
}

function EntryMethods({ onPick }) {
  return <div className="raya-entry-actions">
    {SIGNIN_METHODS.map((method, index) => <Button
      key={method.id} type="button" variant={index === 0 ? 'solid' : 'outline'} size="lg" onClick={() => onPick(method.id)}>
      <span className="raya-entry-logo"><Logo name={method.logo} size={16} /></span>Continue with {method.label}
    </Button>)}
  </div>
}

function ModernInviteLanding({ code }) {
  const { state, signIn, go } = useStore()
  const inv = inviteOf(state, code)
  if (!inv.ok) return <EntryFrame>
    <EntryHeading title="This invite does not work" description={inv.why} />
    <div className="raya-entry-actions">
      <Button type="button" size="lg" onClick={() => go(state.session ? '/home' : '/signin?mode=start')}>{state.session ? 'Back to Raya' : 'Start free'}</Button>
    </div>
  </EntryFrame>
  if (!state.session || state.login) return <ModernSignIn mode="signin" invite={code} />
  const firstName = state.user.Name?.split(' ')[0] || 'this account'
  return <EntryFrame>
    <EntryHeading title={inv.inviter + ' invited you'} description={`Join ${inv.workspace} on Raya as a member.`} />
    <p className="raya-entry-note">You’re signed in as {state.user.Name} ({workspaceLabel(state)}).</p>
    <div className="raya-entry-actions">
      <Button type="button" size="lg" onClick={() => signIn(state.session.via || 'google', {
        invite: inv.code, inviter: inv.inviter, workspace: inv.workspace, useCurrentAccount: true,
      })}>Join as {firstName}</Button>
      <Button type="button" size="lg" variant="outline" onClick={() => go('/signin?mode=signin&invite=' + encodeURIComponent(inv.code))}>Use another account</Button>
    </div>
  </EntryFrame>
}

function ModernSignIn({ invite, mode, next: rawNext }) {
  const { state, reset, signIn } = useStore()
  const inv = invite ? inviteOf(state, invite) : null
  const next = safeNext(rawNext)
  const joining = !!inv?.ok
  const savedAccount = !!(state.returnTo || state.session ||
    state.analytics?.some(event => ['signup_completed', 'signed_in', 'signed_out'].includes(event.name)))
  const startMode = MODES.some(item => item.id === mode) ? mode : savedAccount ? 'signin' : 'start'
  const [tab, setTab] = useState(startMode)
  useEffect(() => { setTab(startMode) }, [startMode])
  const signInWith = useEntryMethods({ mode: tab, next, joining, inv })
  // A new Google account plays Google's own steps first (seventh session: the mock lived only in the legacy sign-in): the account
  // picker, then the read-only consent the first look relies on. Signing back in skips them, as Google does.
  const [google, setGoogle] = useState(null)
  const pick = method => method === 'google' && threadShell && (tab === 'start' || joining) ? setGoogle('pick') : signInWith(method)
  const mock = google && <GoogleMock step={google} onPick={() => setGoogle('consent')} onAllow={() => { setGoogle(null); signInWith('google') }} onCancel={() => setGoogle(null)} />
  if (state.login) return <ModernLinkSent login={state.login} inv={joining ? inv : null} />
  if (joining) return <EntryFrame>
    <EntryHeading title={inv.inviter + ' invited you'} description={`Join ${inv.workspace} on Raya as a member.`} />
    <EntryMethods onPick={pick} />{mock}
  </EntryFrame>

  // Prototype only (8 Dec 2026, user): 1 click in as a new user or a repeat user, so demos skip the account steps.
  const prototype = <div className="raya-entry-prototype" role="group" aria-label="Prototype sign-in">
    <span className="raya-entry-prototype-label">Prototype: sign in as</span>
    <div className="raya-entry-prototype-actions">
      <Button type="button" variant="tonal" theme="neutral" onClick={() => { reset('new'); signIn('google', { fresh: true }) }}><RayaIcon name="personAdd" variant="bulk" size="sm" />New user</Button>
      <Button type="button" variant="tonal" theme="neutral" onClick={() => { reset('repeat'); signIn('google') }}><RayaIcon name="history" variant="bulk" size="sm" />Repeat user</Button>
    </div>
  </div>
  return <EntryFrame prototype={prototype}>{mock}
    <Tabs value={tab} onValueChange={setTab} className="raya-entry-tabs">
      <TabsList className="raya-entry-segment w-full" aria-label="Start free or sign in">
        {MODES.map(item => <TabsTrigger value={item.id} key={item.id}>{item.label}</TabsTrigger>)}
      </TabsList>
      <TabsContent value="start">
        <EntryHeading title="Meet your revenue team" description="Free to start. Your agents get to work in minutes." />
        <EntryMethods onPick={pick} />
        {/* Prototype (client, 9 Dec): Start free always starts a new setup, even in a browser that signed out of an account. */}
        <p className="raya-entry-note">This is a prototype. Start free always begins a new setup.</p>
      </TabsContent>
      <TabsContent value="signin">
        <EntryHeading title="Welcome back" description="Pick up where your agents left off." />
        <EntryMethods onPick={pick} />
      </TabsContent>
    </Tabs>
    {inv && !inv.ok && <p className="raya-entry-note" role="status">{inv.why}</p>}
  </EntryFrame>
}

function ModernLinkSent({ login, inv }) {
  const { dispatch, signIn } = useStore()
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => tick(value => value + 1), 1000)
    return () => clearInterval(timer)
  }, [])
  const left = linkLeft(login)
  const channel = channelLabel(login.via)
  const fresh = login.mode === 'start' && !login.invite
  const confirm = () => signIn(login.via, {
    fresh, invite: login.invite, inviter: inv?.inviter, workspace: inv?.workspace, next: login.next,
  })
  const cancel = () => dispatch({ type: 'loginCancel' })
  const resend = () => dispatch({ type: 'loginStart', via: login.via, invite: login.invite, mode: login.mode, next: login.next })
  return <EntryFrame>
    {left > 0 ? <>
      <EntryHeading title={'Check ' + channel} description="Your preview link works once, for 10 minutes." />
      <div className="raya-entry-preview">
        <span className="raya-entry-preview-title"><Logo name={CHANNELS.find(item => item.id === login.via)?.logo} size={20} />Preview sign-in link</span>
        <p>Use the link below to continue in this preview.</p>
        <Button type="button" onClick={confirm}>{fresh ? 'Create my account' : 'Sign in to Raya'}</Button>
      </div>
      <p className="raya-entry-note" role="timer"><RayaIcon name="clock" size="sm" />Expires in {mmss(left)}</p>
      <div className="raya-entry-actions"><Button type="button" variant="ghost" onClick={cancel}>Use another way</Button></div>
    </> : <>
      <EntryHeading title="This link expired" description={`Links last 10 minutes. Get a new one in ${channel}.`} />
      <div className="raya-entry-actions">
        <Button type="button" onClick={resend}>Send new link</Button>
        <Button type="button" variant="outline" onClick={cancel}>Use another way</Button>
      </div>
    </>}
  </EntryFrame>
}
