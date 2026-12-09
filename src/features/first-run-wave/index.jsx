import StippleGradient from '../../components/react-bits/stipple-gradient'
import { SilkWaves } from '../../components/silk-waves'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import { Ring } from '../../components/Ring'
import { RayaThemeScope } from '../../app/providers/raya-theme-provider'
import { BrandMark, Icon } from '../../components/icons'
import { CardShell } from '../../components/patterns/card-shell'
import { WorkspaceCharacter } from '../agent-characters/workspace-character'
import { CharacterLoader } from '../agent-characters/character-loader'
import { Button } from '../../components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog'
import { Logo } from '../../components/ui'
import { appFor, has } from '../../connect'
import { useStore } from '../../store'
import { accountEventProps, dealsReady, memberFirstRun, onboardingGuideOf, sessionEvents, shouldShowGettingStarted, workspaceLabel } from './model'

// First-run setup (8 Dec 2026, user: "handhold the section ... with the real assets"): each source says what it costs you in one line.
const sources = [
  ['Salesforce', 'Salesforce', 'link', 'Read only, 2 min'],
  ['HubSpot', 'HubSpot', 'link', 'Read only, 2 min'],
  ['other', 'Another CRM', 'connectors', 'Pipedrive, Zoho and more'],
  ['spreadsheet', 'A spreadsheet', 'sheet', 'CSV or Excel file'],
  ['build', 'Nowhere yet', 'dataModel', 'Build a pipeline here'],
]
// What happens after you pick: the 3 beats of the first run, so the user knows where this goes.
// Trust promises (8 Dec 2026, user: "not trustworthy enough"). Each one is a specific guarantee from the Trust PRD, not a step name.
const promises = [
  ['lock', 'Read only', 'Your current CRM is never changed'],
  ['shield', 'You approve', 'Nothing is written or sent without you'],
  ['undo', 'Undo anything', ''],
  ['auditLog', 'Fully logged', 'Each change shows its source and approver'],
]
const importPath = '/import?object=deal'

function useFirstRunEvents(name, props, active) {
  const { state, getState, track } = useStore()
  const seen = useRef(false)
  useEffect(() => {
    if (!active || seen.current || sessionEvents(getState()).some(e => e.name === name)) return
    seen.current = true
    track(name, { ...accountEventProps(state), ...props })
  }, [active, getState, name, props, state, track])
}

/* Sign-in boot (8 Dec 2026, user: "a beautiful loading screen with this icon, and then you land on the screen and get that welcome
   pop-up"). About 2 seconds: Raya thinking, 3 lines that tick, then it fades and the welcome dialog may open. 1 time per sign-in. */
let bootLive = false
const bootListeners = new Set()
const setBoot = value => { bootLive = value; bootListeners.forEach(fn => fn(value)) }
function useBooting() {
  /* A pending boot counts as live from the first render, so the welcome dialog never flashes over the loading screen. */
  const [live, setLive] = useState(() => {
    if (bootLive) return true
    try { return !!sessionStorage.getItem('raya_boot') } catch { return false }
  })
  useEffect(() => { bootListeners.add(setLive); setLive(bootLive); return () => { bootListeners.delete(setLive) } }, [])
  return live
}
export function SignInBoot() {
  const { state } = useStore()
  const [kind] = useState(() => { try { return sessionStorage.getItem('raya_boot') } catch { return null } })
  const [tick, setTick] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(!kind)
  useEffect(() => {
    if (!kind) return
    try { sessionStorage.removeItem('raya_boot') } catch {}
    setBoot(true)
    const fast = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const step = fast ? 200 : 950
    const timers = [1, 2, 3].map(n => window.setTimeout(() => setTick(n), step * n))
    timers.push(window.setTimeout(() => setLeaving(true), step * 3 + 260))
    timers.push(window.setTimeout(() => { setGone(true); setBoot(false) }, step * 3 + 700))
    return () => { timers.forEach(window.clearTimeout); setBoot(false) }
  }, [kind])
  if (gone) return null
  const first = state.user?.Name?.trim().split(/\s+/)[0]
  /* Boot loader (user, 8 Dec 2026): Raya turns and morphs through shapes (the same CharacterLoader as a pending reply), and
     one line of text below slides up through the steps like a carousel, with 3 bouncing dots. No checklist. */
  const lines = kind === 'new'
    ? [first ? `Setting things up for you, ${first}` : 'Setting things up for you', 'Opening your workspace', 'Waking up your agents']
    : [first ? `Welcome back, ${first}` : 'Welcome back', 'Opening your workspace', 'Catching up on your deals']
  const at = Math.min(tick, lines.length - 1)
  const pose = ['thinking', 'searching', 'writing'][at]
  // Portalled to the page root so the shell (sidebar, top bar) never shows through (8 Dec 2026, user: plain page).
  return createPortal(<RayaThemeScope><div className="raya-boot" data-leaving={leaving || undefined} role="status" aria-live="polite">
    <div className="raya-boot-center">
      <span className="raya-boot-character"><CharacterLoader size={88} step={pose} /></span>
      <div className="raya-boot-carousel" aria-label={lines[at]}>
        <ul style={{ '--at': at }} aria-hidden="true">{lines.map((line, i) => <li key={line} data-on={i === at || undefined}>{line}<span className="raya-boot-dots"><i /><i /><i /></span></li>)}</ul>
      </div>
    </div>
  </div></RayaThemeScope>, document.body)
}

/* App boot (9 Dec 2026, client): every fresh page load opens on Raya's own character turning and morphing (the CharacterLoader),
   with one line below sliding through what it is doing, like the sign-in boot. It takes over from the static first paint in
   index.html (same place, same first line), then fades. Skipped when the sign-in boot is about to play, and under reduced motion
   it is shorter. Holds the welcome dialog back while live (setBoot). */
// Set only once the boot has played (not in a state initializer: StrictMode calls those twice in dev and would skip it).
let appBootDone = false
export function AppBoot({ enabled = true }) {
  const [skip] = useState(() => { if (!enabled || appBootDone) return true; try { return !!sessionStorage.getItem('raya_boot') } catch { return false } })
  // The static first paint (index.html, outside #root) stays until this mounts, so there is never a blank frame between the two.
  useEffect(() => { document.getElementById('raya-preboot')?.remove() }, [])
  const [tick, setTick] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(skip)
  useEffect(() => {
    if (skip) return
    setBoot(true)
    const fast = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const step = fast ? 250 : 800
    const timers = [1, 2].map(n => window.setTimeout(() => setTick(n), step * n))
    timers.push(window.setTimeout(() => setLeaving(true), step * 3))
    timers.push(window.setTimeout(() => { appBootDone = true; setGone(true); setBoot(false) }, step * 3 + 420))
    return () => { timers.forEach(window.clearTimeout); setBoot(false) }
  }, [skip])
  if (gone) return null
  const lines = ['Opening your workspace', 'Checking your connections', 'Catching up on messages']
  const at = Math.min(tick, lines.length - 1)
  const pose = ['thinking', 'searching', 'writing'][at]
  return createPortal(<RayaThemeScope><div className="raya-boot" data-app-boot="" data-leaving={leaving || undefined} role="status" aria-live="polite">
    <div className="raya-boot-center">
      <span className="raya-boot-character"><CharacterLoader size={88} step={pose} /></span>
      <div className="raya-boot-carousel" aria-label={lines[at]}>
        <ul style={{ '--at': at }} aria-hidden="true">{lines.map((line, i) => <li key={line} data-on={i === at || undefined}>{line}<span className="raya-boot-dots"><i /><i /><i /></span></li>)}</ul>
      </div>
    </div>
  </div></RayaThemeScope>, document.body)
}

/* Confetti for the welcome dialog: 40 pieces in brand and agent colours, 1 burst, none with reduced motion. */
const CONFETTI_TONES = ['var(--primary)', 'var(--agent-1)', 'var(--agent-3)', 'var(--agent-glow-1)', 'var(--warning)', 'var(--info)']
const CONFETTI = Array.from({ length: 40 }, (_, i) => ({
  x: ((i * 37) % 100), drift: ((i * 53) % 60) - 30, spin: (i * 97) % 720, delay: (i % 10) * 45,
  dur: 1400 + (i * 71) % 900, tone: CONFETTI_TONES[i % CONFETTI_TONES.length], shape: i % 3,
}))
function Confetti() {
  return <span className="raya-confetti" aria-hidden="true">
    {CONFETTI.map((c, i) => <i key={i} data-shape={c.shape} style={{ '--x': c.x + '%', '--drift': c.drift + 'vw', '--spin': c.spin + 'deg',
      '--delay': c.delay + 'ms', '--dur': c.dur + 'ms', '--tone': c.tone }} />)}
  </span>
}
const STEP_SHORT = { connect: 'Deals', approve: 'Approve', agent: 'Agent job', team: 'Team', brief: 'Brief', email: 'Email' }
function SetupStepper({ steps, current }) {
  return <ol className="raya-stepper" aria-label="Setup steps" style={{ '--stepper-fill': `${steps.length > 1 ? (current / (steps.length - 1)) * 100 : 0}%` }}>
    {steps.map((step, index) => <li key={step.id} data-state={step.done ? 'done' : index === current ? 'now' : 'wait'} aria-current={index === current ? 'step' : undefined}>
      <span className="raya-stepper-dot">{step.done ? <Icon name="check" size="xs" /> : index + 1}</span>
      <span className="raya-stepper-label">{STEP_SHORT[step.id] || step.title}</span>
    </li>)}
  </ol>
}

/* Setup progress in the top bar (8 Dec 2026, user): a ring around the avatar and a small tag beside it replace the Getting started
   button that sat under the Home card. Both open the Setup drawer. Gone once every step is done or setup is hidden. */
export function useSetupProgress() {
  const { state } = useStore()
  const { done, total, next } = onboardingGuideOf(state)
  return { done, total, next, open: shouldShowGettingStarted(state, done === total) }
}

/* Setup strip (8 Dec 2026, user: "when the setup is incomplete, show a small strip"). On Home, once the welcome dialog is closed,
   1 line says where setup stands and what is next. Continue does the next step: the source picker for step 1, else the Setup
   drawer. The X tucks it away for this visit only; the Setup tag in the top bar stays until every step is done. */
export function SetupStrip() {
  const { state, getState, dispatch, go } = useStore()
  const { done, total, next } = onboardingGuideOf(state)
  const [, setTucked] = useState(false)
  // Read each render: closing the welcome dialog clears the tuck, so the strip shows straight after.
  const tucked = (() => { try { return sessionStorage.getItem('raya_setup_strip') === 'tucked' } catch { return false } })()
  const firstRun = state.firstRun || {}
  const dialogUp = state.stage === 'new' && !firstRun.skipped && !dealsReady(state) && !firstRun.source && !firstRun.sampleId
  if (tucked || dialogUp || !next || !shouldShowGettingStarted(state, done === total)) return null
  const resume = () => {
    if (next.id === 'connect') return dispatch({ type: 'set', key: 'firstRun', value: { ...getState().firstRun, skipped: false, source: null, sampleId: null } })
    go('/get-started')
  }
  return <div className="raya-setup-strip" role="status">
    <Ring n={done} total={total} size={20} />
    <span className="raya-setup-strip-text"><strong>Setup {done} of {total}</strong><span>Next: {next.title}</span></span>
    <Button type="button" size="sm" variant="tonal" onClick={resume}>Continue<Icon name="right" size="sm" /></Button>
    <Button type="button" variant="ghost" size="icon-sm" aria-label="Hide for this visit" title="Hide for this visit" onClick={() => {
      sessionStorage.setItem('raya_setup_strip', 'tucked'); setTucked(true)
    }}><Icon name="x" size="sm" /></Button>
  </div>
}

function MemberWelcome({ onDismiss }) {
  const { state, go, openConnect, runJob } = useStore()
  const email = appFor(state, 'email')
  const crm = appFor(state, 'crm')
  const inviter = state.invitedBy?.split(' ')[0]
  const title = inviter ? `${inviter} added you to ${workspaceLabel(state)}` : 'Welcome to your team'
  return <CardShell title={title} titleElement="h2" icon="people"
    facts={[{ key: 'role', text: 'You joined as a member' }]}
    headerActions={<Button variant="ghost" size="icon-sm" aria-label="Dismiss welcome" onClick={onDismiss}><Icon name="x" size="sm" /></Button>}>
    <div className="raya-setup-member">
      {crm && <div className="raya-setup-member-row">
        <Logo name={crm} size={24} />
        <span><strong>{crm}</strong><small>Connected by your admin</small></span>
      </div>}
      <div className="raya-setup-member-row">
        <span className="raya-setup-tile"><Icon name="mail" variant="bulk" size="sm" /></span>
        <span><strong>{email || 'Your email'}</strong><small>{email ? 'Connected to your account' : 'Connect yours so drafts send from you.'}</small></span>
        {!email && <Button variant="tonal" onClick={() => openConnect({ need: 'email', reason: 'Connect your email to send drafts from your address.', firstRun: true })}>Connect email</Button>}
      </div>
      <div className="raya-setup-member-actions">
        <Button variant="outline" onClick={() => crm ? runJob('pipeline_risk', { source: 'crm', mine: true }) : go('/pipeline')}>Check my deals</Button>
        <Button variant="outline" onClick={() => go('/meetings')}>Draft my follow-ups</Button>
        <Button variant="outline" onClick={() => go('/agents')}>Meet the agents</Button>
      </div>
    </div>
  </CardShell>
}

export function FirstRunCard() {
  const { state, getState, dispatch, go, openConnect, track, runJob, connectReq, notify } = useStore()
  const firstRun = state.firstRun || {}
  const member = memberFirstRun(state)
  const offer = state.stage === 'new' && !member && !!state.firstApprovalAt &&
    !firstRun.hireOfferAnswer && has(state, 'crm') &&
    !state.agents?.some(agent => agent.visibility !== 'shared' && agent.templateId === 'forecast')
  const active = state.stage === 'new' && !firstRun.skipped &&
    (member ? !firstRun.memberDismissed : !dealsReady(state))
  useFirstRunEvents('first_run_shown', { variant: member ? 'member' : 'owner' }, active)
  useFirstRunEvents('hire_offer_shown', { template: 'forecast' }, offer)
  const save = patch => dispatch({ type: 'set', key: 'firstRun', value: { ...getState().firstRun, ...patch } })
  const log = (name, props) => track(name, { ...accountEventProps(state), ...props })
  const connect = source => openConnect({
    need: 'crm', app: source === 'other' ? undefined : source,
    reason: 'Connect your CRM to check your deals.',
    ...(source === 'other' ? { title: 'Which CRM?' } : {}),
    doneLabel: 'Check my deals',
    onDone: () => runJob('pipeline_risk', { source: 'crm' }),
    fallback: { label: 'Try sample deals', onClick: sample },
    firstRun: true,
  })
  const openSource = source => {
    if (source === 'spreadsheet') return go(importPath)
    if (source === 'build') return go('/build')
    return connect(source)
  }
  const action = source => {
    save({ source })
    if (!sessionEvents(getState()).some(event => event.name === 'deals_source_picked')) log('deals_source_picked', { source })
    return openSource(source)
  }
  const sample = () => {
    const id = runJob('pipeline_risk', { source: 'sample' })
    if (!id) return
    save({ sampleId: id })
    if (!sessionEvents(getState()).some(event => event.name === 'sample_used')) log('sample_used', { object: 'deal', from: 'first_run' })
  }
  useEffect(() => {
    if (firstRun.sampleId && dealsReady(state)) save({ sampleId: null })
  }, [firstRun.sampleId, state])
  const booting = useBooting()
  const dialogOpen = active && !member && !offer && !firstRun.source && !firstRun.sampleId && !connectReq && !booting
  const [cheer, setCheer] = useState(false)
  useEffect(() => {
    if (!dialogOpen) return
    let seen = false
    try { seen = sessionStorage.getItem('raya_welcome_seen') === '1'; sessionStorage.setItem('raya_welcome_seen', '1') } catch {}
    if (seen) return
    setCheer(true)
    const timer = window.setTimeout(() => setCheer(false), 2600)
    return () => window.clearTimeout(timer)
  }, [dialogOpen])
  if (offer) {
    const answer = response => {
      save({ hireOfferAnswer: response })
      log('hire_offer_answered', { answer: response, template: 'forecast' })
      if (response === 'review') go('/agents/explore?a=forecast')
    }
    return <div className="raya-first-run-card">
      <CardShell title="Want Raya to check your deals?" titleElement="h2" icon="ai-mark" tone="ai"
        facts={[{ key: 'reason', text: 'Your first update was approved.' }]}
        footerMeta={<Button type="button" variant="ghost" onClick={() => answer('later')}>Not now</Button>}
        primaryAction={<Button type="button" onClick={() => answer('review')}>Review Forecast job</Button>}>
        <p className="raya-first-approval-copy">Review the job and choose when it runs.</p>
      </CardShell>
    </div>
  }
  if (!active) return null
  if (member) return <div className="raya-first-run-card"><MemberWelcome onDismiss={() => save({ memberDismissed: true })} /></div>

  const resume = firstRun.source && !connectReq && firstRun.source !== 'other'
  const guide = onboardingGuideOf(state)
  const stepNo = guide.steps.findIndex(step => step.id === 'connect') + 1
  const first = state.user?.Name?.trim().split(/\s+/)[0]
  const hide = () => {
    try { sessionStorage.removeItem('raya_setup_strip') } catch {}
    save({ skipped: true })
    log('first_run_skipped', {})
    notify('Setup waits in the top bar when you are ready')
  }
  /* Welcome dialog (8 Dec 2026, user: "a pop-up, like a dialog box", not a card inside Home). It opens on a new user's Home until a
     source is picked or a sample runs; it steps aside while the connect sheet is up. Closing it hides setup; the Setup tag in the
     top bar keeps the progress, and its "Choose a source" step opens this dialog again. */
  const sampleLink = firstRun.sampleId && state.chats?.some(chat => chat.id === firstRun.sampleId)
  return <>
    <Dialog open={dialogOpen} onOpenChange={open => { if (!open) hide() }}>
      <DialogContent className="raya-first-run-dialog" onOpenAutoFocus={event => event.preventDefault()} onKeyDown={event => {
        const index = Number(event.key) - 1
        if (!event.altKey && !event.ctrlKey && !event.metaKey && Number.isInteger(index) &&
          index >= 0 && index < sources.length && event.target.tagName !== 'INPUT') {
          event.preventDefault()
          action(sources[index][0])
        }
      }}>
        {cheer && <Confetti />}
        <DialogHeader className="raya-first-run-dialog-header" data-centered="">
          <span className="raya-first-run-dialog-mark" aria-hidden="true"><WorkspaceCharacter size={56} state={cheer ? 'burst' : 'idle'} /></span>
          <DialogTitle>{first ? `Welcome, ${first}. Let's bring in your deals.` : "Let's bring in your deals."}</DialogTitle>
          <DialogDescription>Raya reads first and changes nothing until you approve.</DialogDescription>
          <SetupStepper steps={guide.steps} current={Math.max(0, stepNo - 1)} />
        </DialogHeader>
        <DialogBody className="raya-first-run-dialog-body">
          <p className="raya-first-run-lead">Where do your deals live today?</p>
          <div className="raya-source-grid" role="group" aria-label="Deal sources">
            {sources.map(([id, label, icon, hint], index) => <button type="button" className="raya-source-tile"
              key={id} aria-keyshortcuts={String(index + 1)} onClick={() => action(id)}>
              <span className="raya-source-tile-mark">{index < 2 ? <Logo name={label} size={28} /> : <Icon name={icon} variant="bulk" size="md" />}</span>
              <span className="raya-source-tile-name">{label}</span>
              <span className="raya-source-tile-hint">{hint}</span>
              <kbd aria-hidden="true">{index + 1}</kbd>
            </button>)}
          </div>
        </DialogBody>
        <ul className="raya-first-run-trust" data-strip="" aria-label="Our promises">
          {promises.map(([icon, title]) => <li key={title}>
            <Icon name={icon} variant="bulk" size="sm" />{title}
          </li>)}
        </ul>
        <DialogFooter className="raya-first-run-dialog-footer">
          <Button type="button" variant="tonal" theme="warning" onClick={hide}>Do this later</Button>
          <Button type="button" variant="tonal" theme="neutral" className="raya-first-run-sample-hint" onClick={sample}>No CRM handy?</Button>
          <Button type="button" variant="tonal" theme="ai" onClick={sample}><WorkspaceCharacter size={18} />Try sample deals</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {(resume || sampleLink) && <div className="raya-first-run-card raya-first-run-strips">
      {resume && <div className="raya-setup-resume" role="status">
        <span>{firstRun.source === 'build' ? 'Finish setting up your CRM.' : firstRun.source === 'spreadsheet' ? 'Finish importing your deals.' : `Finish connecting ${firstRun.source}.`}</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => {
          log('resume_clicked', { what: firstRun.source })
          openSource(firstRun.source)
        }}>Continue<Icon name="right" size="sm" /></Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => save({ source: null })}>Pick another</Button>
      </div>}
      {sampleLink && <div className="raya-setup-resume" data-sample="" role="status">
        <span>Sample deals are separate from your pipeline.</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => go('/chat/' + firstRun.sampleId)}>Open sample</Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Dismiss sample link" onClick={() => save({ sampleId: null })}><Icon name="x" size="sm" /></Button>
      </div>}
    </div>}
  </>
}

export function SetupChecklist({ embedded = false, onClose } = {}) {
  const { state, dispatch, go: goTo, openConnect, track, setInviteOpen, runJob } = useStore()
  // In the Setup drawer (8 Dec 2026), any step that leaves for a page closes the drawer first.
  const go = embedded ? (...args) => { onClose?.(); return goTo(...args) } : goTo
  const { steps, done, total, next } = onboardingGuideOf(state)
  useFirstRunEvents('checklist_opened', { done, total }, true)
  useFirstRunEvents('checklist_completed', { done, total }, done === total)
  const action = step => {
    track('checklist_item_clicked', { ...accountEventProps(state), item: step.id, done, total })
    switch (step.id) {
      case 'email': return openConnect({ need: 'email', reason: 'Connect your email to send drafts from your address.', firstRun: true })
      case 'connect':
        dispatch({ type: 'set', key: 'firstRun', value: { ...state.firstRun, skipped: false, source: null, sampleId: null } })
        return go('/home')
      case 'approve':
        if (state.reviewItems?.some(item => item.status === 'pending') || state.crm?.suggestions?.some(item => item.status === 'pending')) return go('/inbox')
        return has(state, 'crm') ? runJob('pipeline_risk', { source: 'crm', mine: memberFirstRun(state) }) : go('/home?job=brief_email')
      case 'agent': return go('/agents/explore')
      case 'team': return setInviteOpen(true)
      case 'brief': return go(state.brief?.issuedAt ? '/brief' : '/settings/notifications')
    }
  }
  const hide = () => {
    dispatch({ type: 'set', key: 'gettingStartedHidden', value: true })
    track('getting_started_hidden', { ...accountEventProps(state), done, total })
    go('/home')
  }
  return <div className="raya-setup-focus" data-embedded={embedded || undefined}>
    {!embedded && <header className="raya-setup-focus-header">
      <div>
        <h1>Set up Raya</h1>
        <p>{done} of {total} done</p>
      </div>
      <Button variant="ghost" type="button" onClick={() => go('/settings/support?here=%2Fget-started')}><Icon name="help" size="sm" />Get help</Button>
    </header>}
    {embedded && <div className="raya-setup-summary">
      <p><strong data-emph="">{done} of {total} done</strong></p>
    </div>}
    <div className="raya-setup-progress">
      <div role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${100 * done / total}%` }} />
      </div>
    </div>
    <ol className="raya-setup-checklist" aria-label="Setup checklist">
      {steps.map((step, index) => <li key={step.id} data-state={step.done ? 'done' : step === next ? 'next' : step.blocked ? 'blocked' : 'open'}>
        <span className="raya-setup-tile">
          {step.done ? <Icon name="check" size="sm" /> : <span aria-label={`Step ${index + 1}`}>{index + 1}</span>}
        </span>
        {/* Setup drawer (8 Dec 2026, user: "too much text"): a title per step. Only the next step adds 1 line and its action;
            a locked step says what unlocks it. No time estimates: they were guesses, not measured. */}
        <div>
          <h2>{step.title}{step.blocked && <Icon name="lock" size="xs" />}</h2>
          {step === next && <p>{step.why}</p>}
          {step.done && <p>{step.detail}</p>}
          {step === next && <Button type="button" className="raya-setup-cta" onClick={() => action(step)}>{step.action}<Icon name="right" size="sm" /></Button>}
        </div>
      </li>)}
    </ol>
    {done === total && <Button type="button" onClick={() => go('/home')}>Go to Home<Icon name="right" size="sm" /></Button>}
    {done < total && <Button type="button" variant="ghost" onClick={hide}>Hide getting started</Button>}
  </div>
}

export function BuildFocus({ children, description, meta, onBack }) {
  return <div className="raya-setup-focus raya-build-focus">
    <header className="raya-setup-focus-header">
      <div>
        <h1>Build your CRM</h1>
        <p>{description}</p>
      </div>
      <Button variant="ghost" type="button" onClick={onBack}>Back to Home</Button>
    </header>
    {meta && <p className="raya-build-mobile-note" role="note">{meta}</p>}
    {children}
  </div>
}

/* Sign-in (8 Dec 2026, user: "solid animated background ... liquid glass ... our newer logo"). A slow animated wash of the brand
   green and the agent violets, the story half on wide screens (pixel wordmark, Raya, the promise, 3 proof lines, after the
   TatvaPractice and Juspay split screens), and the sign-in card as liquid glass on top. Phones get the card alone. */
// The page colours are read from the theme tokens at runtime, so the stipple follows Raya green (8 Dec 2026, user).
function useBrandGreens() {
  const [tones, setTones] = useState(null)
  useEffect(() => {
    // Resolve each token inside the Raya theme scope, then paint it to a 1px canvas so any colour syntax becomes plain rgb().
    const host = document.querySelector('.raya-entry') || document.body
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const read = name => {
      const probe = document.createElement('i'); probe.style.color = `var(${name})`; host.appendChild(probe)
      const c = getComputedStyle(probe).color; probe.remove()
      if (!ctx) return c
      ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1)
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
      return `rgb(${r}, ${g}, ${b})`
    }
    setTones({ a: read('--primary'), b: read('--success'), ground: read('--background') })
  }, [])
  return tones
}
// Sign-in background: the stipple by default (user, 8 Dec 2026); #/signin?bg=silk shows the silk waves instead.
const entryBackground = () => { try { return new URLSearchParams(window.location.hash.split('?')[1] || '').get('bg') || 'stipple' } catch { return 'stipple' } }
export function EntryFrame({ children, prototype }) {
  const tones = useBrandGreens()
  const bg = entryBackground()
  return <RayaThemeScope><main className="raya-entry" data-entry-v2="">
    {/* 8 Dec 2026 (user): no story text. One centred card with Raya inside, on a slow, blurred green aura across the whole page. */}
    <div className="raya-entry-aura" aria-hidden="true">{bg === 'silk' ? <SilkWaves className="raya-entry-silk" /> : tones && <StippleGradient className="raya-entry-aura-stipple" colors={[tones.a, tones.b]} backgroundColor={tones.ground} levels={4} spread={1.3} angle={200} pixelSize={2} />}<i /><i /><i /><i /></div>
    <div className="raya-entry-side">
      <div className="raya-entry-card">
        <div className="raya-entry-brand"><WorkspaceCharacter size={48} hero state="idle" /><span className="raya-entry-wordmark">Raya</span></div>
        {children}
      </div>
      {prototype}
    </div>
  </main></RayaThemeScope>
}
