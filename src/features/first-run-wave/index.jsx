import { useEffect, useRef } from 'react'
import { RayaThemeScope } from '../../app/providers/raya-theme-provider'
import { BrandMark, Icon } from '../../components/icons'
import { CardShell } from '../../components/patterns/card-shell'
import { Button } from '../../components/ui/button'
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
const path = [
  ['link', 'You connect', 'Read only'],
  ['search', 'Raya checks every deal', 'Risks and next steps'],
  ['checkCircle', 'You approve', 'Only then Raya writes'],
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

/* Setup progress in the top bar (8 Dec 2026, user): a ring around the avatar and a small tag beside it replace the Getting started
   button that sat under the Home card. Both open the Setup drawer. Gone once every step is done or setup is hidden. */
export function useSetupProgress() {
  const { state } = useStore()
  const { done, total, next } = onboardingGuideOf(state)
  return { done, total, next, open: shouldShowGettingStarted(state, done === total) }
}

export function GettingStartedSummary() {
  const { state, go } = useStore()
  const { done, total } = onboardingGuideOf(state)
  if (!shouldShowGettingStarted(state, done === total)) return null
  return <div className="raya-setup-summary">
    <Button variant="outline" onClick={() => go('/get-started')} type="button">
      <Icon name="checklist" size="sm" />
      Getting started
      <span className="raya-setup-count">{done} of {total} done</span>
      <Icon name="arrowR" size="sm" />
    </Button>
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
  const hide = () => {
    save({ skipped: true })
    log('first_run_skipped', {})
    notify('Setup waits in the top bar when you are ready')
  }
  return <div className="raya-first-run-card" onKeyDown={event => {
    const index = Number(event.key) - 1
    if (!event.altKey && !event.ctrlKey && !event.metaKey && Number.isInteger(index) &&
      index >= 0 && index < sources.length) {
      event.preventDefault()
      action(sources[index][0])
    }
  }}>
    <CardShell title="Bring in your deals" titleElement="h2" icon="connector"
      facts={[{ key: 'step', text: `Step ${stepNo} of ${guide.total}` }, { key: 'trust', text: 'Raya reads first and changes nothing' }]}
      headerActions={<Button type="button" variant="ghost" size="icon-sm" aria-label="Hide setup for now" title="Hide for now" onClick={hide}><Icon name="x" size="sm" /></Button>}
      footerMeta={<span className="raya-first-run-sample-hint">No CRM handy? Explore with sample deals first.</span>}
      secondaryAction={<Button type="button" variant="outline" onClick={sample}>Try sample deals</Button>}>
      <p className="raya-first-run-lead">Where do your deals live today? Pick one to start.</p>
      <div className="raya-source-grid" role="group" aria-label="Deal sources">
        {sources.map(([id, label, icon, hint], index) => <button type="button" className="raya-source-tile"
          key={id} aria-keyshortcuts={String(index + 1)} data-picked={firstRun.source === id || undefined} onClick={() => action(id)}>
          <span className="raya-source-tile-mark">{index < 2 ? <Logo name={label} size={28} /> : <Icon name={icon} variant="bulk" size="md" />}</span>
          <span className="raya-source-tile-name">{label}</span>
          <span className="raya-source-tile-hint">{hint}</span>
          <kbd aria-hidden="true">{index + 1}</kbd>
        </button>)}
      </div>
      <ol className="raya-first-run-path" aria-label="What happens next">
        {path.map(([icon, title, detail]) => <li key={title}>
          <span className="raya-first-run-path-icon"><Icon name={icon} size="sm" /></span>
          <span><strong>{title}</strong><small>{detail}</small></span>
        </li>)}
      </ol>
      {resume && <div className="raya-setup-resume" role="status">
        <span>{firstRun.source === 'build' ? 'Finish setting up your CRM.' : firstRun.source === 'spreadsheet' ? 'Finish importing your deals.' : `Finish connecting ${firstRun.source}.`}</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => {
          log('resume_clicked', { what: firstRun.source })
          openSource(firstRun.source)
        }}>Continue</Button>
      </div>}
      {firstRun.sampleId && state.chats?.some(chat => chat.id === firstRun.sampleId) &&
        <div className="raya-setup-resume" data-sample="" role="status">
          <span>Sample deals are separate from your pipeline.</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => go('/chat/' + firstRun.sampleId)}>Open sample</Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Dismiss sample link" onClick={() => save({ sampleId: null })}><Icon name="x" size="sm" /></Button>
        </div>}
    </CardShell>
  </div>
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
        dispatch({ type: 'set', key: 'firstRun', value: { ...state.firstRun, skipped: false } })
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
      <p><strong data-emph="">{done} of {total} steps done.</strong> {next ? `Next: ${next.title}.` : 'You are all set.'}</p>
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
        <div>
          <h2>{step.title}</h2>
          {(step.done || step === next || step.blocked) && <p>{step.detail}</p>}
        </div>
        {step === next && <Button type="button" variant="outline" onClick={() => action(step)}>{step.action}<Icon name="arrowR" size="sm" /></Button>}
      </li>)}
    </ol>
    {done === total && <Button type="button" onClick={() => go('/home')}>Go to Home<Icon name="arrowR" size="sm" /></Button>}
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

export function EntryFrame({ children }) {
  return <RayaThemeScope><main className="raya-entry">
    <div className="raya-entry-card">
      <div className="raya-entry-brand"><BrandMark size="md" /><span>Raya</span></div>
      {children}
    </div>
    <p className="raya-entry-trust"><Icon name="shield" variant="bulk" size="sm" />Nothing sends or writes without your approval.</p>
  </main></RayaThemeScope>
}
