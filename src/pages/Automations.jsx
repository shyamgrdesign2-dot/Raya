/* Automations (Proposed, 22 Oct 2026). Routes: #/automations (list, suggested, kill switch), #/automations/new (describe it or
   build by hand), #/automations/<id> (editor: steps, test, runs, guardrails, versions). Demo data only.
   Matches Lightfield's Automations and Workflows: plain-language steps; triggers schedule, record change, stage change, webhook,
   manual; steps update record, draft email, if/else, wait, AI agent, HTTP request, code; run-as user; Run now; Pause; emails go to
   review. Matches Twenty's versioned workflows: the live version is read-only, edits go to a draft, Publish makes a new version, run
   history with each step's input and output.
   Better: Publish needs a passing dry run (step by step, nothing written, credit cost shown); every record change is a suggestion in
   Approvals unless that field is Auto; guardrails per automation (runs per day, credits per month, fields it may touch, email
   approval locked on); a workspace kill switch that pauses everything at once. */
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../store'
import Icon from '../icons'
import { Modal, BlastConfirm, Menu, MoreMenu, SectionLabel, Select, Tabs, Toggle } from '../components/ui'
import { ActionCard, CardGrid } from '../components/Cards'
import DataTable from '../components/DataTable'
import SectionTabs from '../components/SectionTabs'
// A row's state as a design-system chip tone: needs you (amber), running (green), paused (plain).
const CHIP_OF = { attention: 'warn', live: 'new', paused: '' }
const HEADER_TONE_OF = { attention: 'warning', live: 'success', paused: 'neutral' }
import { AutoStart, TEMPLATE_GROUPS, templateGroupOf } from '../components/AutoStart'
import { Signals } from './Signals'
import { AutomationFrame, AutomationGuide, AutomationLifecycle, AutomationPauseNotice, AutomationTable, AutomationTemplates, AutomationMenu, SectionLink } from '@/features/automations/catalog'
import { NewAutomationDialog } from '@/features/automations/new-automation'
import { locationWith } from '@/app/router/surfaces'
import { Icon as RayaIcon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmDialog, PageHeader, StateBanner } from '@/components/patterns/page-frames'
import { Tabs as StyledTabs } from 'radix-ui'
import { Select as StyledSelect, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { OBJECTS, customObjectsList, display, fieldOf, fieldsAllOf, getPath, recordsOf, titleOf } from '../crm'
import { CONTACTS, USERS } from '../data'
import { rel, fmtDate, daysUntil } from '../time'
import {
  TEMPLATES, TRIGGERS, STEPS, STEP_ORDER, JOURNEY_ORDER, OPS, RUNS_PER_MONTH, creditsPerRun, triggerSummary,
  useAutos, patch, setPausedAll, addAuto, removeAuto, addRun, updateRun, liveDef, defKey, draftFromText,
} from '../data/automations'
import '../styles/automation-map.css'
import { appendStep, findStep, flatten, isBranching, newPath, newPaths, removeStep, updateStep, walk, ENTRY } from '../data/journey'
import { EVENTS, EVENT_SOURCES, GOALS, GOAL_SOURCES, EXITS, EXIT_SOURCES, SPLIT_OPS, choosePath, leaves, ruleText } from '../data/journeyFacts'
import { TEAM } from '../teammates'
import { ListCard, ListRow } from '../components/List'
import { LEVELS, capture, decisionId, hashOf, levelWord, writeMode } from '../record'
import { JOURNEY_APPS, actionsOf, actionOf, consentOf, appStatus, appDryRun } from '../data/journeyApps'
// React Flow loads only when someone opens Map (10 Nov 2026).
const AutomationMap = lazy(() => import('../components/AutomationMap'))

const userName = id => USERS.find(u => u.Id === id)?.Name || 'Unassigned'
const STATUS = { live: 'Live', paused: 'Paused', draft: 'Draft' }
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }

export function Automations({ id, query, modern, navigation, section }) {
  if (modern && (!id || ['new', 'signals', 'templates'].includes(id))) {
    return <AutomationModule id={id} query={query ?? {}} navigation={navigation} />
  }
  if (id === 'new') return <NewAutomation query={query || {}} />
  if (id) return <Editor id={id} modern={modern} query={query} navigation={navigation} section={section} />
  return <AutomationList />
}


// Every object in the data model can start an automation (9 Nov 2026): the built-in ones, meetings, then each custom object by name.
const TRIGGER_OBJECTS = () => [...['deal', 'company', 'person', 'lead', 'event', 'attendance'].map(x => [x, OBJECTS[x]?.one?.toLowerCase() || x]), ['meeting', 'meeting'],
  ...customObjectsList().map(o => [o.id, (o.one || o.label).toLowerCase()])]
/* ---------- List ---------- */

function AutomationList() {
  const { go, notify } = useStore()
  // Step-built jobs are automations in this store since 10 Nov 2026 (IA step 2, data/automations.js importJobs). 1 list, 1 model.
  const [del, setDel] = useState(null)
  const { autos, pausedAll } = useAutos()
  const [confirm, setConfirm] = useState(false)
  const live = autos.filter(a => a.status === 'live')
  const waiting = autos.reduce((n, a) => n + a.waiting, 0)
  const turnOn = tp => { const nid = addAuto({ name: tp.name, object: tp.object, def: tp.def() }); go('/automations/' + nid) }
  const inUse = name => autos.find(a => a.name === name)
  const off = a => a.status === 'paused' || (pausedAll && a.status === 'live')
  const drafts = autos.filter(a => a.status === 'draft')
  // One status per automation, in the order that needs attention first: needs you, running, paused.
  const STATE = { attention: { id: 'attention', label: 'Needs you', rank: 0 }, live: { id: 'live', label: 'Running', rank: 1 }, paused: { id: 'paused', label: 'Paused', rank: 2 } }
  // A draft needs you. Under Pause all, nothing runs, so a live automation reads Paused, even with changes waiting.
  const stateOf = a => a.status === 'draft' ? STATE.attention : off(a) ? STATE.paused : a.waiting > 0 ? STATE.attention : STATE.live
  const rows = autos.map(a => ({ a, state: stateOf(a) })).sort((x, y) => x.state.rank - y.state.rank)
  const total = autos.length
  // 1 primary per view (10 Nov 2026): New automation is the page's primary. Row actions are secondary, so 3 green buttons no longer compete.
  const act = (a, st) => st.id === 'attention' ? <button className="btn sm" onClick={e => { e.stopPropagation(); go('/automations/' + a.id) }}>{a.status === 'draft' ? 'Finish setup' : 'Review'}</button>
    : st.id === 'paused' && !pausedAll ? <button className="btn sm" onClick={e => { e.stopPropagation(); patch(a.id, () => ({ status: 'live' })); notify(`${a.name} resumed.`) }}><Icon name="play" />Resume</button>
    : <button className="btn ghost sm" onClick={e => { e.stopPropagation(); go('/automations/' + a.id) }}>Open</button>
  const summary = [live.length && `${live.length} running`, drafts.length && plural(drafts.length, 'draft'), waiting && `${plural(waiting, 'change')} to review`].filter(Boolean).join(' · ')
  return (
    <div className="automation automation-scroll">
      <div className="page-hero row gap8">
        <div className="grow min-width-0"><h1>Automations</h1>{summary && <p className="automation-summary-line">{summary}</p>}</div>
        {/* 3 ways to start, 1 thing to build (10 Nov 2026, Mothi: "why do we have both"). "Build a journey" is gone: a journey is an
           automation with a goal. Any automation can take a goal, on the trigger or the canvas, and the journey shape is a template. */}
        <Menu align="right" width={280} items={[
          { label: 'Describe it', sub: 'Say what should happen. Raya writes the steps.', icon: 'spark', onClick: () => go('/automations/new') },
          { label: 'Start blank', sub: 'An empty canvas. Pick a trigger, add steps, set a goal if it needs one.', icon: 'edit', onClick: () => go('/automations/' + addAuto({ name: 'Untitled automation', object: 'deal', def: { trigger: { kind: 'manual' }, steps: [] } })) },
          { label: 'Start from a template', sub: 'Ready-made, tested before it goes live.', icon: 'lightbulb', onClick: () => document.querySelector('.auto-start')?.scrollIntoView({ behavior: 'smooth' }) },
        ]} trigger={({ open, toggle }) => <button className="btn primary" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="plus" />New automation<Icon name="chev" /></button>} />
        {/* Pause all is the stop switch for every automation (Mothi, 22 Oct 2026: out of the header, into this menu). It still confirms first.
           While paused, Resume all sits in the banner, so the way back is never hidden. */}
        {autos.length > 0 && !pausedAll && <MoreMenu label="More automation actions" items={[{ label: 'Pause all automations', icon: 'pause', onClick: () => setConfirm(true) }]} />}
      </div>
      <SectionTabs at="automations" />
      <div className="automation-body">
        {pausedAll && <div className="automation-banner warn" role="status"><Icon name="warn" /><span className="grow">All automations are paused. Nothing runs until you resume.</span><button className="btn sm" onClick={() => setConfirm(true)}><Icon name="play" />Resume all</button></div>}
        {total > 0 && <section aria-labelledby="au-yours">
          <SectionLabel id="au-yours" title="Your automations" count={total} />
          {/* One list (24 Oct 2026, "don't make users think"). Sorted by what needs you first, then running, then paused. Each row
             says its state in one word and has the one action that state needs. No groups to read through.
             10 Nov 2026 (Mothi: "design like this section", the templates): the design system's ActionCard, the same card as Templates. */}
          <CardGrid labelledBy="au-yours">
            {rows.map(({ a, state: st }) => {
              const def = a.draft || liveDef(a), trig = TRIGGERS[def.trigger.kind]; return (
              <ActionCard key={a.id} icon={trig?.icon || 'bolt'} eyebrow={`${trig?.label || 'Trigger'} · ${a.lastRunAt ? 'Ran ' + rel(a.lastRunAt) : 'Never run'}`} title={a.name} onOpen={() => go('/automations/' + a.id)} body={triggerSummary(def.trigger)}
                status={{ label: st.label, tone: HEADER_TONE_OF[st.id] }} meta={<span className={'chip ' + CHIP_OF[st.id]}>{st.label}</span>}
                action={<>{act(a, st)}<MoreMenu size="sm" label={a.name + ' options'} items={[{ label: 'Delete', icon: 'trash', danger: true, onClick: () => setDel(a) }]} /></>} />) })}
          </CardGrid>
        </section>}

        <AutoStart onTurnOn={turnOn} inUse={inUse} onOpen={a => go('/automations/' + a.id)} first={autos.length === 0} />
      </div>
      {del && <BlastConfirm title={`Delete ${del.name}?`} label="Delete automation" danger onClose={() => setDel(null)}
        onConfirm={() => { removeAuto(del.id); notify(`Deleted ${del.name}`); setDel(null) }}
        lines={[{ text: del.status === 'live' ? 'It stops at once' : 'It will not run again', tone: del.status === 'live' ? 'warn' : undefined },
          { text: 'Drafts already in Approvals stay there.', tone: 'skip' }, { text: 'This cannot be undone.', tone: 'warn' }]} />}
      {confirm && (pausedAll
        ? <BlastConfirm title="Resume all automations" label="Resume all" onClose={() => setConfirm(false)} onConfirm={() => { setPausedAll(false); notify('Automations resumed.') }}
            lines={[{ text: `${plural(live.length, 'live automation')} start running again` }, { text: 'Runs missed while paused do not catch up', sub: 'Schedules pick up at their next time.' }]} />
        : <BlastConfirm title="Pause all automations" label="Pause all" danger onClose={() => setConfirm(false)} onConfirm={() => { setPausedAll(true); notify('All automations paused.') }}
            lines={[{ text: `${plural(live.length, 'live automation')} stop now`, tone: 'warn' }, { text: 'A run in progress stops after its current step' },
              { text: `${plural(waiting, 'change')} in Approvals stay there`, sub: 'Nothing waiting is lost or sent.' }]} />)}
    </div>
  )
}

const modulePath = { list: '/automations', templates: '/automations/templates', signals: '/automations/signals' }
const templateOptions = [{ id: 'all', label: 'All' }, ...TEMPLATE_GROUPS]
const templateDescriptions = {
  createdeal: 'When an external meeting is booked for a company with no open deal, review a proposed deal.',
  renewal: 'Collect the latest account context and get a suggested next step and check-in draft.',
  signaljourney: 'Use a funding signal to draft an email, then wait for a reply or a booked meeting.',
}
const templateEntries = TEMPLATES.map(template => {
  const group = templateGroupOf(template)
  return { ...template, why: templateDescriptions[template.key] ?? template.why, group, groupLabel: templateOptions.find(option => option.id === group).label }
})
const rowStates = {
  attention: { id: 'attention', label: 'Needs you', rank: 0 },
  live: { id: 'live', label: 'On', rank: 1 },
  paused: { id: 'paused', label: 'Paused', rank: 2 },
}

function trackedRunTotals(autos, runs, state) {
  const threshold = Date.now() - 30 * 24 * 60 * 60 * 1000
  return Object.fromEntries(autos.map(auto => {
    const recorded = (runs[auto.id] || []).filter(run => !run.seeded && Date.parse(run.at) >= threshold)
    let credits = 0
    for (const run of recorded) {
      if (run.status === 'running') continue
      const definition = auto.versions.find(version => version.v === run.v)?.def
      const matchedInput = run.input && recordsOf(run.input, auto.object).some(record => record.Id === run.recordId)
      if (!matchedInput || !run.auto || !definition || run.record?.rule?.def !== hashOf(definition)) {
        credits = null
        break
      }
      const saved = runView(state, auto, run)
      credits += saved.sim.credits
    }
    return [auto.id, { count: recorded.length, credits }]
  }))
}

function AutomationModule({ id, query, navigation }) {
  const { go, notify, state } = useStore()
  const { autos, pausedAll, runs } = useAutos()
  const [confirm, setConfirm] = useState(null)
  const newAnchor = useRef(null), alternateAnchor = useRef(null), menuAnchor = useRef(null), returnFocus = useRef(null)
  const newEntry = useRef(null)
  const isNew = id === 'new'
  const implicit = query.templates ? 'templates' : query.tab
  const section = id === 'templates' || id === 'signals' ? id : isNew ? (modulePath[query.from] ? query.from : 'list')
    : modulePath[implicit] ? implicit : 'list'
  const currentPath = isNew ? modulePath[section] : locationWith(navigation.route.path, query, {})
  const search = isNew ? newEntry.current?.search || '' : query.q || ''
  const filter = isNew ? newEntry.current?.filter ?? {} : query
  const group = templateOptions.some(option => option.id === (filter.group || filter.templates)) ? filter.group || filter.templates : 'all'
  const statusId = Object.hasOwn(rowStates, filter.status || '') ? filter.status : 'all'
  const triggerId = Object.hasOwn(TRIGGERS, filter.trigger || '') ? filter.trigger : 'all'
  const live = autos.filter(auto => auto.status === 'live').length
  const draftCount = autos.filter(auto => auto.status === 'draft').length
  const waiting = autos.reduce((sum, auto) => sum + (auto.waiting || 0), 0)
  const facts = [
    { key: 'running', text: `${pausedAll ? 0 : live} on` },
    { key: 'drafts', text: plural(draftCount, 'draft') },
    { key: 'waiting', text: `${plural(waiting, 'change')} to review` },
  ]
  const allRows = autos.map(automation => ({ automation,
    state: automation.status === 'draft' ? rowStates.attention : automation.status === 'paused' || pausedAll ? rowStates.paused
      : automation.waiting > 0 ? rowStates.attention : rowStates.live,
  })).sort((a, b) => a.state.rank - b.state.rank || a.automation.name.localeCompare(b.automation.name))
  const matched = allRows.filter(({ automation, state: status }) => {
    const trigger = (automation.draft || liveDef(automation))?.trigger
    const queryText = search.trim().toLowerCase()
    return (statusId === 'all' || status.id === statusId) && (triggerId === 'all' || trigger?.kind === triggerId)
      && (!queryText || [automation.name, userName(automation.runAs), TRIGGERS[trigger?.kind]?.label, trigger && triggerSummary(trigger)]
        .some(value => value?.toLowerCase().includes(queryText)))
  })
  const metrics = useMemo(() => trackedRunTotals(autos, runs, state), [autos, runs, state])
  const update = patch => {
    const path = navigation.route.path
    const existingTab = path === modulePath.list && section !== 'list' ? section : null
    navigation.replace(locationWith(path, query, {
      tab: existingTab, templates: null, ...(section === 'templates' && group !== 'all' ? { group } : {}), ...patch,
    }))
  }
  const navigate = path => go(path)
  const closeNew = () => {
    const origin = newEntry.current
    if (origin) navigation.back(origin.path)
    else navigation.replace(modulePath[section])
  }
  useEffect(() => {
    if (isNew || !newEntry.current) return
    const { anchor } = newEntry.current
    newEntry.current = null
    requestAnimationFrame(() => { if (anchor?.isConnected) anchor.focus({ preventScroll: true }) })
  }, [isNew])
  const openNew = event => {
    const focused = event?.currentTarget
    newEntry.current = { path: currentPath, anchor: focused instanceof HTMLButtonElement ? focused : alternateAnchor.current || newAnchor.current, search, filter }
    go(locationWith('/automations/new', {}, { from: section === 'list' ? null : section }))
  }
  const create = (plan, fromNew = false) => {
    const destination = '/automations/' + addAuto(plan)
    if (fromNew) navigation.replace(destination)
    else go(destination)
  }
  const startBlank = (fromNew = false) => create({ name: 'Untitled automation', object: 'deal', def: { trigger: { kind: 'manual' }, steps: [] } }, fromNew)
  const resume = auto => {
    if (pausedAll) return
    patch(auto.id, () => ({ status: 'live' }))
    notify(`${auto.name} resumed.`)
  }
  const openConfirm = (type, automation) => {
    returnFocus.current = document.activeElement
    setConfirm({ type, automation })
  }
  const dismissConfirm = () => {
    setConfirm(null)
    requestAnimationFrame(() => {
      const anchor = returnFocus.current
      if (anchor?.isConnected && anchor instanceof HTMLElement) anchor.focus({ preventScroll: true })
      else (menuAnchor.current || newAnchor.current)?.focus({ preventScroll: true })
    })
  }
  const destructive = confirm?.type === 'delete' || (confirm?.type === 'pause' && !pausedAll)
  const confirmTitle = confirm?.type === 'delete' ? `Delete ${confirm.automation.name}?` : pausedAll ? 'Resume all automations?' : 'Pause all automations?'
  const confirmAction = confirm?.type === 'delete' ? 'Delete automation' : pausedAll ? 'Resume all' : 'Pause all'
  const confirmDescription = confirm?.type === 'delete' ? 'Drafts already in Inbox stay there. Deleting removes the automation permanently.'
    : pausedAll ? `${plural(live, 'live automation')} will resume at the next scheduled time.`
      : `${plural(live, 'live automation')} will pause. Changes already waiting for review stay in Inbox.`
  function applyConfirm() {
    if (confirm.type === 'delete') {
      removeAuto(confirm.automation.id)
      notify(`Deleted ${confirm.automation.name}.`)
    } else {
      setPausedAll(!pausedAll)
      notify(pausedAll ? 'Automations resumed.' : 'All automations paused.')
    }
  }
  return <AutomationFrame section={section} counts={{ list: autos.length, templates: templateEntries.length }} facts={facts}
    newAnchor={newAnchor} alternateAnchor={alternateAnchor} menuAnchor={menuAnchor}
    canPause={autos.length > 0} pausedAll={pausedAll} onPause={() => openConfirm('pause')} onNew={openNew} onBlank={() => startBlank()}
    onTemplates={() => go(modulePath.templates)} onSection={next => go(modulePath[next])}>
    <StyledTabs.Content value="list" data-auto-content="">
      {pausedAll && <AutomationPauseNotice onResume={() => openConfirm('pause')} />}
      <AutomationGuide onDescribe={openNew} onTemplates={() => go(modulePath.templates)} />
      <AutomationTable rows={matched} statuses={allRows} statusId={statusId} triggerId={triggerId}
        setStatus={next => update({ status: next === 'all' ? null : next })}
        setTrigger={next => update({ trigger: next === 'all' ? null : next })}
        search={search} setSearch={value => update({ q: value || null })}
        reset={() => update({ q: null, status: null, trigger: null })}
        path={currentPath} allPaused={pausedAll} owners={userName} metrics={metrics}
        layout={query.layout === 'table' ? 'table' : 'cards'} setLayout={next => update({ layout: next === 'cards' ? null : next })}
        onResume={resume} onNavigate={navigate} onDelete={auto => openConfirm('delete', auto)} />
    </StyledTabs.Content>
    <StyledTabs.Content value="templates" data-auto-content="">
      {pausedAll && <AutomationPauseNotice onResume={() => openConfirm('pause')} />}
      <AutomationTemplates templates={templateEntries} options={templateOptions} group={group} setGroup={next => update({ group: next === 'all' ? null : next })}
        onUse={template => create({ name: template.name, object: template.object, def: template.def() })}
        inUse={name => autos.find(auto => auto.name === name)} path={currentPath} search={search} setSearch={value => update({ q: value || null })} />
    </StyledTabs.Content>
    <StyledTabs.Content value="signals" data-auto-content="">
      <Signals modern query={filter} onFilter={update} />
    </StyledTabs.Content>
    {isNew && <NewAutomationDialog key={query.p || 'new-automation'} prompt={query.p} ideas={IDEAS.flatMap(group => group.items)}
      onClose={closeNew} onCreate={plan => create(plan, true)} onBlank={() => startBlank(true)} />}
    {confirm && <ConfirmDialog open title={confirmTitle} description={confirmDescription} onOpenChange={open => { if (!open) dismissConfirm() }}
      tone={destructive ? 'error' : 'warning'} icon={confirm.type === 'delete' ? 'trash' : pausedAll ? 'play' : 'pause'}
      primary={{ label: confirmAction, onSelect: applyConfirm, ...(destructive ? { variant: 'destructive' } : {}) }} />}
  </AutomationFrame>
}

function StatusPill({ a, pausedAll }) {
  const off = pausedAll && a.status === 'live'
  return <span className={'crm-field-pill automation-status ' + (off ? 'paused' : a.status)}>{off ? 'Paused' : STATUS[a.status]}{a.status !== 'draft' && a.liveV ? ` v${a.liveV}` : ''}{a.draft && a.liveV ? ', draft' : ''}</span>
}

/* ---------- New: describe it or build by hand ---------- */
/* New automation (redesigned 22 Oct 2026; Mothi: "this is bland"). Left: 1 composer card. You describe it, Raya shows what starts it as you
   type, and Draft it writes the steps right under it. Below: ideas grouped by what starts them, each a card with its trigger. Right: how it
   works in 3 steps and what never happens on its own. Start blank stays in the header. */
const IDEAS = [
  { group: 'After meetings', items: ['After an external meeting, draft a follow-up with the next step', 'When a meeting is booked with a company that has no open deal, suggest one'] },
  { group: 'Deal risk', items: ['Every morning, flag deals closing this month that went quiet', 'When a deal is closed lost, ask the owner why and log the reason'] },
  { group: 'Renewals and stages', items: ['Remind me 120, 90 and 60 days before each renewal', 'When a deal moves to Proposal, draft a recap for the champion'] },
]
// ?p= carries words typed elsewhere (Agents search, chat, the old step builder's links), so nothing typed is lost (10 Nov 2026).
function NewAutomation({ query = {} }) {
  const { go } = useStore()
  const [text, setText] = useState(query.p || '')
  const [busy, setBusy] = useState(false)
  const [plan, setPlan] = useState(null)
  const timer = useRef(), box = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const draft = () => { if (!text.trim()) return; setBusy(true); setPlan(null); timer.current = setTimeout(() => { setPlan(draftFromText(text)); setBusy(false) }, 1400) }
  const open = p => go('/automations/' + addAuto(p))
  const pickIdea = x => { setText(x); setPlan(null); box.current?.focus() }
  const guess = text.trim().length > 8 ? draftFromText(text).def.trigger : null
  return (
    <div className="automation automation-scroll">
      <div className="page-hero row gap8">
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/automations')}>Automations</button><Icon name="right" /><span aria-current="page">New</span></nav>
        <button className="btn" onClick={() => open({ name: 'Untitled automation', object: 'deal', def: { trigger: { kind: 'manual' }, steps: [] } })}><Icon name="edit" />Start blank</button>
      </div>
      <div className="automation-body automation-new">
        <div className="au-new-main">
          <h1 className="automation-new-heading">What should happen on its own?</h1>
          <p className="automation-new-subtitle">Describe it in plain words. Raya writes the steps. You check them, test them, then turn it on.</p>
          <div className={'automation-compose' + (busy ? ' busy' : '')}>
            <label className="sr-only" htmlFor="automation-desc">Describe the automation</label>
            <textarea id="automation-desc" ref={box} rows={3} value={text} onChange={e => { setText(e.target.value); setPlan(null) }} placeholder="When a deal moves to Proposal, draft a recap for the champion"
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) draft() }} />
            <div className="automation-compose-foot">
              {guess ? <span className="automation-guess"><Icon name={TRIGGERS[guess.kind]?.icon} />Starts: {triggerSummary(guess)}</span> : <span className="automation-guess muted">Say when it should start and what it should do.</span>}
              <span className="grow" />
              <kbd className="automation-kbd">⌘ Enter</kbd>
              <button className={'btn' + (plan ? '' : ' primary')} disabled={!text.trim() || busy} onClick={draft}><Icon name="spark" />{plan ? 'Draft again' : 'Draft it'}</button>
            </div>
          </div>
          {busy && <p className="automation-writing" role="status"><span className="automation-pulse" aria-hidden="true" />Writing the steps</p>}
          {plan && (
            <section className="automation-plan" aria-labelledby="automation-plan-heading">
              <span className="automation-plan-key">Draft</span>
              <h2 id="automation-plan-heading" className="automation-plan-heading">{plan.name}</h2>
              <ol className="automation-flow read-only">
                <li className="automation-node trig"><Icon name={TRIGGERS[plan.def.trigger.kind].icon} /><div><b>Trigger</b><span>{triggerSummary(plan.def.trigger)}</span></div></li>
                {plan.def.steps.map((s, i) => <li key={s.id} className="automation-node"><Icon name={STEPS[s.type].icon} /><div><b>{i + 1}. {STEPS[s.type].label}</b><span>{s.text}</span></div></li>)}
              </ol>
              <div className="automation-plan-foot"><span className="automation-hint grow">About {creditsPerRun(plan.def)} credits a run. It starts as a draft.</span><button className="btn" onClick={() => setPlan(null)}>Start over</button><button className="btn primary" onClick={() => open(plan)}>Open in editor</button></div>
            </section>
          )}
          {!plan && !busy && <section className="automation-ideas" aria-labelledby="automation-ideas-heading">
            <h2 id="automation-ideas-heading" className="automation-ideas-heading">Or start from an idea</h2>
            {IDEAS.map(g => (
              <div key={g.group} className="automation-idea-group">
                <h3>{g.group}</h3>
                <div className="automation-idea-grid">{g.items.map(x => { const tr = draftFromText(x).def.trigger; return (
                  <button key={x} className={'automation-idea' + (text === x ? ' on' : '')} onClick={() => pickIdea(x)}>
                    <span className="automation-icon" aria-hidden="true"><Icon name={TRIGGERS[tr.kind]?.icon} /></span>
                    <span className="automation-idea-text"><small>{TRIGGERS[tr.kind]?.label}</small>{x}</span>
                  </button>) })}</div>
              </div>))}
          </section>}
        </div>
        <aside className="automation-new-side" aria-label="How it works">
          <h2>How it works</h2>
          <ol className="automation-how">
            <li><b>Describe it</b><span>When it starts and what it does, in your words.</span></li>
            <li><b>Check the steps</b><span>Raya writes each step. Change any of them.</span></li>
            <li><b>Test, then turn on</b><span>A dry run on a real record first. Nothing runs until you publish.</span></li>
          </ol>
          <h2>Never on its own</h2>
          <ul className="automation-safe">
            <li><Icon name="lock" />Emails wait for your approval</li>
            <li><Icon name="checkCircle" />Record changes go to Approvals</li>
            <li><Icon name="wallet" />Capped at a credit limit you set</li>
          </ul>
        </aside>
      </div>
    </div>
  )
}

/* ---------- Simulation: what a run would do on 1 record ---------- */
const FINDINGS = {
  NextStep: ['Send the forecasting case study by Friday, then book 30 minutes on the rollout plan', 'Share pilot success criteria with the champion by Thursday', 'Confirm the new budget owner before the proposal review'],
  'raya.nextStep': ['Book the renewal call with the champion in the next 2 weeks', 'Send the usage summary before the renewal call'],
}
function ctxOf(state, object, r) {
  const accId = object === 'company' ? r.Id : r.AccountId
  const h = hash(r.Id)
  return {
    name: titleOf(state, object, r.Id), company: accId ? titleOf(state, 'company', accId) : '', owner: userName(r.OwnerId),
    contact: CONTACTS.find(c => c.AccountId === accId)?.Name || 'the main contact',
    openDeals: recordsOf(state, 'deal').filter(d => d.AccountId === accId && !d.IsClosed).length,
    lastContact: 3 + (h % 23), renewalDate: 40 + (h % 100), closedAt: 20 + (h % 90), replied: 'no',
  }
}
function valueFor(state, object, r, key) {
  const c = ctxOf(state, object, r)
  return key in c ? c[key] : getPath(r, key)
}
function check(state, object, r, s) {
  const v = valueFor(state, object, r, s.field), n = Number(s.value)
  if (s.op === 'is empty') return v == null || v === '' || v === 0
  if (s.op === 'is within days') { const d = s.field === 'renewalDate' ? v : state.clock && v ? Math.round((new Date(v).setHours(0, 0, 0, 0) - new Date(state.clock).setHours(0, 0, 0, 0)) / 864e5) : daysUntil(v); return d != null && d >= 0 && d <= n }
  if (s.op === 'was more than days ago') return v != null && Number(v) >= n
  if (s.op === 'is not') return String(v ?? '') !== String(s.value)
  return String(v ?? '') === String(s.value)
}
const condText = (object, s) => `${fieldOf(object, s.field)?.label || s.field} ${s.op}${s.op === 'is empty' ? '' : ' ' + s.value}`

/* Confidence of an AI step (10 Nov 2026, record.js). A level from the evidence the step found, the same 3 levels as Review
   (jobs.js confidenceOf): never a model score, never a percentage. Demo data: the level is fixed per record and step. */
const EVIDENCE = [
  { level: 'high', why: 'The contact said it in an email.' },
  { level: 'medium', why: 'Inferred from meeting notes. Nobody said it.' },
  { level: 'low', why: 'No quote or note backs it.' },
]
function simulate(state, a, def, r) {
  const object = a.object, c = ctxOf(state, object, r), out = [], min = a.guardrails.minConfidence || 'high'
  let stopped = false, credits = 0, found = null
  // A journey's dry run reads the CRM at every branch (10 Nov 2026, data/journeyFacts.js) and says why it took that path.
  const picks = new Map(), pick = s => { if (!picks.has(s.id)) picks.set(s.id, choosePath(state, object, r, s, hash(r.Id + s.id))); return picks.get(s.id) }
  const gone = leaves(state, object, r, def)
  if (gone) return { rows: [{ s: { id: 'leave', type: 'goal' }, status: 'stop', title: 'Would not enter', credits: 0, input: { goal: def.goal || 'None' }, text: gone }], credits: 0 }
  for (const s of walk(def.steps, x => pick(x).path)) {
    const meta = STEPS[s.type]
    if (stopped) { out.push({ s, status: 'skip', title: meta.label, text: 'Skipped. An earlier condition was not met.', input: {}, credits: 0 }); continue }
    let row = { s, status: 'ok', title: meta.label, credits: meta.credits, input: {}, text: '' }
    if (s.type === 'agent') {
      row.input = { record: c.name, reads: (s.inputs || []).join(', ') || 'emails, meetings' }
      found = row.confidence = EVIDENCE[hash(r.Id + s.id) % 3]
      row.text = `Read ${plural(2 + hash(r.Id) % 5, 'email')} and ${plural(1 + hash(r.Id) % 3, 'meeting')} for ${c.name}. ${c.contact[0].toUpperCase() + c.contact.slice(1)} last replied ${c.lastContact} days ago. ${FINDINGS.NextStep[hash(r.Id) % 3]}.`
    } else if (s.type === 'update') {
      const f = fieldOf(object, s.field), cur = getPath(r, s.field)
      const to = s.field === 'CloseDate' ? new Date((state.clock ?? Date.now()) + 21 * 864e5).toISOString().slice(0, 10) : s.field === 'Amount' ? Math.round((Number(cur) || 100000) * 1.1)
        : (FINDINGS[s.field] || ['From the AI step'])[hash(r.Id) % (FINDINGS[s.field]?.length || 1)]
      const allowed = a.guardrails.fields.includes(s.field)
      // The threshold: a value from the AI step is written on its own only when the field is Auto and the step's confidence clears
      // this automation's level. Below it, the change goes to a person with the words it came from. A fixed value needs no confidence.
      const fromAi = (s.from || 'agent') === 'agent', { mode, doubt } = writeMode({ allowed, autonomy: f?.autonomy, fromAi, level: found?.level, min })
      row = { ...row, status: allowed ? 'ok' : 'blocked', credits: allowed ? meta.credits : 0, input: { field: f?.label || s.field, current: display(f || {}, cur) || 'Empty' },
        write: { field: f?.label || s.field, from: display(f || {}, cur) || 'Empty', to: display(f || {}, to), mode, key: s.field, raw: to },
        ...(fromAi && found ? { confidence: found } : {}),
        text: doubt ? `${f.label} is set to Auto, but ${min === 'never' ? 'this automation always asks a person' : `${levelWord(found?.level).toLowerCase()} confidence is below this automation’s level`}. It goes to a person.` : !allowed ? `Blocked. ${f?.label || s.field} is not in the fields this automation may change.` : mode === 'auto' ? `${f.label} is set to Auto, so this would be written and logged.` : 'Would wait in Approvals with the words it came from.' }
    } else if (s.type === 'email') {
      row.input = { to: s.to || 'Main contact', subject: s.subject || '' }
      row.email = { to: c.contact, subject: s.subject || 'Following up', body: `Hi ${c.contact === 'the main contact' ? 'there' : c.contact.split(' ')[0]},\n\nThanks for the time on ${c.company || c.name}. ${FINDINGS.NextStep[hash(r.Id) % 3]}.\n\nDoes that still work on your side?\n\n${userName(a.runAs).split(' ')[0]}` }
      row.text = 'Would draft this email. It waits for your approval. Nothing is sent on its own.'
    } else if (s.type === 'branch') {
      const ok = check(state, object, r, s)
      row = { ...row, status: ok ? 'ok' : 'stop', input: { rule: condText(object, s), value: String(valueFor(state, object, r, s.field) ?? 'Empty') }, text: ok ? 'Condition met. Continues.' : 'Condition not met. The run stops here.' }
      if (!ok) stopped = true
    } else if (s.type === 'wait') {
      row.input = { wait: `${s.amount || 1} ${s.unit || 'days'}` }; row.text = `Would wait ${s.amount || 1} ${s.unit || 'days'}. A dry run skips the wait.`
    } else if (s.type === 'create') {
      const name = (s.name || '{Company}, New deal').replace('{Company}', c.company || c.name).replace('{domain}', (c.company || c.name).toLowerCase().replace(/\W+/g, '') + '.com')
      row.input = { type: s.target || 'deal' }; row.write = { field: `New ${s.target || 'deal'}`, from: 'None', to: name, mode: 'review' }; row.text = 'Would wait in Approvals as a new record.'
    } else if (s.type === 'task') {
      row.input = { owner: c.owner, due: `in ${s.due ?? 1} days` }; row.text = `Would add "${s.title || 'Follow up'}" to ${c.owner}’s Tasks, due ${s.due ? 'in ' + plural(s.due, 'day') : 'today'}.`
    } else if (s.type === 'http') {
      row.input = { method: s.method || 'POST', url: s.url || '' }; row.text = `Would call ${s.method || 'POST'} ${s.url || 'the URL'}. Not sent in a dry run.`
    } else if (isBranching(s)) {
      row.input = { paths: s.paths.map(p => p.label).join(', ') }
      const { path, why } = pick(s)
      row.text = `Takes "${path.label}". ${why}`
    } else if (s.type === 'app') {
      const d = appDryRun(state, s, c.name); row.input = { app: s.app, action: actionOf(s.app, s.action)?.label || '' }; row.status = d.status; row.text = d.text; if (d.status === 'blocked') row.credits = 0
    } else if (s.type === 'assign') {
      row.input = { agent: TEAM.find(t => t.id === s.agent)?.name || 'An agent' }; row.text = `Would hand ${c.name} to ${row.input.agent}, who works it toward the goal. Its emails wait for approval.`
    } else if (s.type === 'call' || s.type === 'linkedin') {
      row.input = { owner: c.owner }; row.text = `Would add a ${s.type === 'call' ? 'call' : 'LinkedIn step'} to ${c.owner}’s Tasks, due ${s.due ? 'in ' + plural(s.due, 'day') : 'today'}. Nothing is sent.`
    } else if (s.type === 'code') {
      row.input = { language: 'Python', record: c.name }; row.text = `Returns { "domain": "${(c.company || c.name).toLowerCase().replace(/\W+/g, '')}.com", "plan": "trial" }`
    }
    credits += row.credits
    out.push(row)
  }
  return { rows: out, credits }
}

/* ---------- Editor ---------- */
const TABS = [{ id: 'steps', label: 'Steps', icon: 'flow' }, { id: 'test', label: 'Test', icon: 'play' }, { id: 'runs', label: 'Runs', icon: 'history' },
  { id: 'guard', label: 'Settings', icon: 'settings' }, { id: 'versions', label: 'Versions', icon: 'record' }]
function Editor({ id, modern, query = {}, navigation, section }) {
  const { state, go, notify } = useStore()
  const { autos, pausedAll, runs } = useAutos()
  const a = autos.find(x => x.id === id)
  const [legacyTab, setLegacyTab] = useState('steps')
  const wanted = query.tab || (section === 'settings' ? 'guard' : section)
  const tab = modern ? (TABS.some(item => item.id === wanted) ? wanted : 'steps') : legacyTab
  const tabPath = value => locationWith('/automations/' + id, query, { tab: value === 'steps' ? null : value })
  const setTab = next => { if (modern) navigation.go(tabPath(next)); else setLegacyTab(next) }
  const [view, setView] = useState(a?.draft ? 'draft' : a?.liveV)
  const [sel, setSel] = useState('trigger')
  const [confirm, setConfirm] = useState(null)
  const [runNow, setRunNow] = useState(false)
  const [rename, setRename] = useState(null)
  const focusingName = useRef(null), editorTabs = useRef(null)
  const renaming = useRef(false)
  function revealEditorTab(strip, link) {
    if (!strip || !link) return
    const outer = strip.getBoundingClientRect()
    const inner = link.getBoundingClientRect()
    if (inner.right > outer.right) strip.scrollLeft += inner.right - outer.right
    if (inner.left < outer.left) strip.scrollLeft += inner.left - outer.left
  }
  useEffect(() => {
    const strip = editorTabs.current
    revealEditorTab(strip, strip?.querySelector('[aria-current="page"]'))
  }, [tab])
  if (!a && modern) return <section data-automation-editor="" data-auto-missing="">
    <PageHeader title="Automation not found" />
    <Button asChild variant="outline"><SectionLink href={modulePath.list}><RayaIcon name="left" size="sm" />Back to Automations</SectionLink></Button>
  </section>
  if (!a) return <><div className="page-hero"><h1>Automation not found</h1></div><div className="automation-body"><button className="btn" onClick={() => go('/automations')}>Back to Automations</button></div></>

  const editing = view === 'draft' && !!a.draft
  const def = editing ? a.draft : a.versions.find(v => v.v === view)?.def || liveDef(a) || a.draft
  const nextV = (a.versions.at(-1)?.v || 0) + 1
  const tested = !!a.draft && a.testedKey === defKey(a.draft)
  const setDraft = fn => patch(a.id, x => ({ draft: fn(x.draft), testedKey: x.testedKey }))
  const startDraft = (from = liveDef(a)) => { patch(a.id, () => ({ draft: JSON.parse(JSON.stringify(from)) })); setView('draft'); notify(`Draft v${nextV} started. v${a.liveV} keeps running.`) }
  const publish = () => {
    const v = nextV
    patch(a.id, x => ({ versions: [...x.versions, { v, at: new Date().toISOString(), by: USERS[0].Id, note: v === 1 ? 'First version' : 'Published from draft', def: x.draft }], liveV: v, draft: null, testedKey: null, status: x.status === 'draft' ? 'live' : x.status }))
    setView(v); notify(`v${v} is live.`)
  }
  const perMonth = RUNS_PER_MONTH[def.trigger.kind] || 10, perRun = creditsPerRun(def)
  const canRun = a.status === 'live' && !pausedAll
  const togglePause = () => { patch(a.id, x => ({ status: x.status === 'paused' ? 'live' : 'paused' })); notify(a.status === 'paused' ? 'Resumed.' : 'Paused. Nothing runs until you resume.') }
  const runCount = (runs[a.id]?.length || 0) + seedRuns(a).length
  const statusLabel = a.status === 'draft' ? 'Draft' : a.status === 'paused' || pausedAll ? 'Paused' : 'Live'
  const statusTone = statusLabel === 'Draft' ? 'info' : statusLabel === 'Live' ? 'success' : 'neutral'
  const changeVersion = value => setView(value === 'draft' ? 'draft' : Number(value))
  const pointMenus = [
    ...(a.liveV && a.draft ? [{ label: 'Run live version now', icon: 'play', disabled: modern && !canRun, onSelect: () => setRunNow(true) }] : []),
    ...(a.liveV ? [{ label: a.status === 'paused' ? 'Resume' : 'Pause', icon: a.status === 'paused' ? 'play' : 'pause', onSelect: togglePause }] : []),
    { label: 'Rename', icon: 'edit', onSelect: () => setRename(a.name) },
    { label: 'Settings', icon: 'settings', onSelect: () => setTab('guard') },
    ...(a.draft && a.liveV ? [{ label: 'Discard draft', icon: 'undo', onSelect: () => { patch(a.id, () => ({ draft: null, testedKey: null })); setView(a.liveV) } }] : []),
    '-', { label: 'Delete automation', icon: 'trash', onSelect: () => setConfirm('delete') },
  ]
  const primary = a.draft
    ? { text: tested ? `Publish v${nextV}` : 'Test draft', icon: tested ? 'check' : 'play', run: () => tested ? setConfirm('publish') : setTab('test') }
    : a.liveV ? { text: 'Run now', icon: 'play', disabled: !canRun, run: () => setRunNow(true) } : null
  const renameDone = shouldSave => {
    if (renaming.current) return
    renaming.current = true
    if (shouldSave && rename?.trim() && rename.trim() !== a.name) patch(a.id, () => ({ name: rename.trim() }))
    setRename(null)
    requestAnimationFrame(() => focusingName.current?.focus({ preventScroll: true }))
  }
  const readOnlyCopy = a.draft ? 'Open the draft to edit the steps.' : 'Edits go to a new draft. The live version keeps running.'
  return (
    <div className="automation automation-editor" data-automation-editor={modern ? '' : undefined}>
      {modern ? <>
        <div data-auto-editor-header="">
          <nav aria-label="Breadcrumb"><Button asChild variant="ghost" size="sm"><SectionLink href={modulePath.list}><RayaIcon name="left" size="sm" />Automations</SectionLink></Button></nav>
          <div data-auto-editor-heading="">
            <PageHeader title={rename == null ? <span data-auto-editor-title="">{a.name}<Button ref={focusingName} type="button" variant="ghost" size="icon-sm" aria-label="Edit automation name"
              onClick={() => { renaming.current = false; setRename(a.name) }}><RayaIcon name="edit" size="sm" /></Button></span>
              : <span data-auto-editor-title=""><span className="sr-only">{a.name}</span><Input aria-label="Automation name" value={rename} autoFocus
                onFocus={event => event.currentTarget.select()} onChange={event => setRename(event.target.value)}
                onBlur={() => renameDone(true)} onKeyDown={event => {
                  if (event.key === 'Escape' || event.key === 'Enter') {
                    event.preventDefault()
                    renameDone(event.key === 'Enter')
                  }
                }} /></span>}
              facts={[{ key: 'trigger', text: triggerSummary(def.trigger) }, { key: 'owner', text: userName(a.runAs) }]}
              status={{ label: statusLabel, tone: statusTone }} icon={TRIGGERS[def.trigger.kind]?.icon || 'flow'} />
            <div data-auto-actions="">
              <StyledSelect value={String(view)} onValueChange={changeVersion}>
                <SelectTrigger aria-label="Version"><SelectValue /></SelectTrigger>
                <SelectContent>{a.draft && <SelectItem value="draft">Draft · v{nextV}</SelectItem>}
                  {[...a.versions].reverse().map(version => <SelectItem key={version.v} value={String(version.v)}>v{version.v}{version.v === a.liveV ? ' · live' : ''}</SelectItem>)}
                </SelectContent>
              </StyledSelect>
              {primary && <Button type="button" onClick={primary.run} disabled={primary.disabled} title={primary.disabled && pausedAll ? 'All automations are paused' : undefined}>
                <RayaIcon name={primary.icon} size="sm" />{primary.text}
              </Button>}
              <AutomationMenu label="Automation actions" items={pointMenus.map(item => item.label === 'Rename' ? {
                ...item, onSelect: () => { renaming.current = false; setRename(a.name) },
              } : item)} />
            </div>
          </div>
        </div>
        <div data-auto-editor-tabs="">
          <nav ref={editorTabs} data-workspace-tabs="" aria-label="Automation workspace sections" onFocusCapture={event => {
            if (event.target instanceof HTMLAnchorElement) revealEditorTab(event.currentTarget, event.target)
          }}>
            {TABS.map(item => <SectionLink key={item.id} href={tabPath(item.id)} aria-current={tab === item.id ? 'page' : undefined}>
              <RayaIcon name={item.icon} size="sm" variant={tab === item.id ? 'bulk' : 'linear'} />{item.label}
              {item.id === 'runs' && <span data-auto-count="">{runCount}</span>}
            </SectionLink>)}
          </nav>
          <span data-auto-cost="" title="Estimated credits per run">About {perRun} cr per run</span>
        </div>
        <AutomationLifecycle hasSteps={!!(a.draft || def)?.steps?.length} isDraft={!!a.draft} tested={tested} live={!!a.liveV}
          paused={a.status === 'paused' || pausedAll} onOpen={setTab} />
      </> : <><div className="page-hero row gap8">
        <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/automations')}>Automations</button><Icon name="right" /><h1 className="automation-breadcrumb-h1" aria-current="page">{a.name}</h1></nav>
        <StatusPill a={a} pausedAll={pausedAll} />
        <Select aria-label="Version" value={String(view)} onChange={e => setView(e.target.value === 'draft' ? 'draft' : Number(e.target.value))}>
          {a.draft && <option value="draft">{`Draft · v${nextV}`}</option>}
          {[...a.versions].reverse().map(v => <option key={v.v} value={String(v.v)}>{`v${v.v}${v.v === a.liveV ? ' · live' : ''}`}</option>)}
        </Select>
        {/* One primary action per state (24 Oct 2026): a draft is tested, then published; a live automation is run on demand. */}
        {a.liveV && !a.draft && <button className="btn" disabled={!canRun} title={pausedAll ? 'All automations are paused' : undefined} onClick={() => setRunNow(true)}><Icon name="play" />Run now</button>}
        {a.draft && (tested
          ? <button className="btn primary" onClick={() => setConfirm('publish')}>{`Publish v${nextV}`}</button>
          : <button className="btn primary" onClick={() => setTab('test')}><Icon name="play" />Test draft</button>)}
        <MoreMenu label="Automation actions" items={[
          ...(a.liveV && a.draft ? [{ label: 'Run live version now', icon: 'play', onClick: () => setRunNow(true) }] : []),
          ...(a.liveV ? [{ label: a.status === 'paused' ? 'Resume' : 'Pause', icon: a.status === 'paused' ? 'play' : 'pause', onClick: togglePause }] : []),
          { label: 'Rename', icon: 'edit', onClick: () => setRename(a.name) },
          { label: 'Settings', icon: 'gear', onClick: () => setTab('guard') },
          ...(a.draft && a.liveV ? [{ label: 'Discard draft', icon: 'undo', onClick: () => { patch(a.id, () => ({ draft: null, testedKey: null })); setView(a.liveV) } }] : []),
          '-', { label: 'Delete automation', icon: 'trash', danger: true, onClick: () => setConfirm('delete') },
        ]} />
      </div>
      <div className="crm-bar row gap8">
        <Tabs label="Automation" value={tab} onChange={setTab} tabs={TABS.map(t => ({ ...t, count: t.id === 'runs' ? (runs[a.id]?.length || 0) + seedRuns(a).length : undefined }))} />
        <span className="grow" />
        {/* Cost first (10 Nov 2026): the trigger is already the first card below, and the line cut off the cost at 1440. */}
        <span className="automation-dim automation-summary" title={`About ${perRun} credits a run. ${triggerSummary(def.trigger)}.`}>About {perRun} credits a run. {triggerSummary(def.trigger)}.</span>
      </div></>}
      {modern && !editing && tab === 'steps' && <div data-auto-editor-notice="">
        <StateBanner tone="view-only" icon="lock" title={`Version ${view} is read-only`} description={readOnlyCopy}
          action={{ id: 'open-draft', label: a.draft ? 'Open draft' : 'Edit as draft', variant: 'outline', onSelect: () => a.draft ? setView('draft') : startDraft(def) }} />
      </div>}
      {!modern && !editing && tab === 'steps' && (
        <div className="automation-banner read-only" role="status"><Icon name="lock" /><span className="grow">{`v${view}`} is read-only{view === a.liveV ? ' because it is live' : ''}. {a.draft ? 'Edit the draft instead.' : 'Edits go to a new draft. This version keeps running.'}</span>
          {a.draft ? <button className="btn" onClick={() => setView('draft')}>Open draft</button> : <button className="btn" onClick={() => startDraft(def)}>Edit as draft</button>}</div>)}
      {tab === 'steps' && <StepsTab a={a} def={def} editing={editing} sel={sel} setSel={setSel} setDraft={setDraft} />}
      {tab !== 'steps' && <div className="automation-tabbody">
        {tab === 'test' && <TestTab a={a} def={def} editing={editing} state={state} />}
        {tab === 'runs' && <RunsTab a={a} state={state} />}
        {tab === 'guard' && <GuardTab a={a} perMonth={perMonth} perRun={perRun} pausedAll={pausedAll} onPause={togglePause} onRename={() => { renaming.current = false; setRename(a.name) }} onDelete={() => setConfirm('delete')} />}
        {tab === 'versions' && <VersionsTab a={a} nextV={nextV} onView={v => { setView(v); setTab('steps') }} onRestore={v => startDraft(a.versions.find(x => x.v === v).def)} />}
      </div>}

      {confirm === 'publish' && <BlastConfirm title={`Publish v${nextV}`} label="Publish" onClose={() => setConfirm(null)} onConfirm={publish} lines={[
        { text: a.liveV ? `v${nextV} replaces v${a.liveV} for new runs` : `v${nextV} goes live`, sub: a.liveV ? `v${a.liveV} stays in Versions, read-only.` : 'It runs on its trigger from now on.' },
        { text: `About ${perMonth * creditsPerRun(a.draft)} credits a month`, sub: `${perMonth} runs at ${creditsPerRun(a.draft)} credits each. Capped at ${a.guardrails.maxCredits}.`, tone: perMonth * creditsPerRun(a.draft) > a.guardrails.maxCredits ? 'warn' : undefined },
        { text: 'Record changes wait in Approvals', sub: 'Unless the field is set to Auto.' },
        { text: 'Emails always wait for your approval' },
        pausedAll && { text: 'All automations are paused', sub: 'It will not run until you resume them.', tone: 'warn' },
      ]} />}
      {confirm === 'delete' && <BlastConfirm title="Delete automation" label="Delete" danger onClose={() => setConfirm(null)} onConfirm={() => { removeAuto(a.id); go('/automations'); notify('Automation deleted.') }}
        lines={[{ text: `${a.name} stops and is removed`, tone: 'warn' }, { text: `${plural(a.waiting, 'change')} in Approvals stay there` }]} />}
      {runNow && <RunNow a={a} state={state} onClose={() => setRunNow(false)} />}
      {!modern && rename != null && <Modal title="Rename automation" onClose={() => setRename(null)} size="small" foot={<><span className="grow" /><button className="btn" onClick={() => setRename(null)}>Cancel</button><button className="btn primary" disabled={!rename.trim()} onClick={() => { patch(a.id, () => ({ name: rename.trim() })); setRename(null) }}>Save</button></>}>
        <label className="automation-label" htmlFor="au-rn">Name</label><input id="au-rn" className="input automation-input" value={rename} onChange={e => setRename(e.target.value)} autoFocus />
      </Modal>}
    </div>
  )
}

/* ---------- Steps tab ---------- */
/* Canvas only (10 Nov 2026, Mothi: "replace steps with canvas"). The canvas (React Flow, components/AutomationMap.jsx) is the 1 way
   to read and build steps on a wide screen; its "+" adds a step at the end of any path. On a phone (under 640px) the canvas hides and
   the step cards show instead, with Add step, and a branch lists its paths in words. */
const ALL_TYPES = [...STEP_ORDER, ...JOURNEY_ORDER.filter(t => !STEP_ORDER.includes(t))]
function newStep(a, type) {
  const s = { id: 's' + Date.now().toString(36), type, text: '', ...(type === 'update' ? { field: a.guardrails.fields[0] || 'NextStep', from: 'agent' } : type === 'branch' ? { field: 'CloseDate', op: 'is within days', value: '30' } : type === 'wait' ? { amount: 2, unit: 'days' } : type === 'email' ? { to: 'Main contact', subject: '' } : type === 'http' ? { method: 'POST', url: '' } : type === 'waitFor' ? { event: 'Reply', days: 3 } : type === 'assign' ? { agent: TEAM[0]?.id } : type === 'app' ? { app: 'Slack', action: 'post', channel: '#sales' } : type === 'call' || type === 'linkedin' ? { due: 1 } : {}) }
  return isBranching(s) ? { ...s, paths: newPaths(type, s) } : s
}
// Wide enough for the canvas. Below 641px React Flow never loads.
function useWide() {
  const q = '(min-width: 641px)'
  const [on, setOn] = useState(() => window.matchMedia(q).matches)
  useEffect(() => { const m = window.matchMedia(q), f = () => setOn(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return on
}
function StepsTab({ a, def, editing, sel, setSel, setDraft }) {
  const wide = useWide()
  const { state } = useStore()
  const blocked = useMemo(() => s => { const st = appStatus(state, s); return st.ok ? null : st.text.split('.')[0] }, [state.conn])
  const steps = def.steps, all = flatten(steps)
  const cur = findStep(def, sel)
  const endsInBranch = isBranching(steps.at(-1))
  const add = (type, at = { parent: null, path: null }) => { const s = newStep(a, type); setDraft(d => appendStep(d, at, s)); setSel(s.id) }
  const move = (i, by) => setDraft(d => { const x = [...d.steps], [s] = x.splice(i, 1); x.splice(i + by, 0, s); return { ...d, steps: x } })
  const del = sid => { setDraft(d => removeStep(d, sid)); setSel('trigger') }
  const upd = (sid, p) => setDraft(d => updateStep(d, sid, p))
  const updTrig = p => setDraft(d => ({ ...d, trigger: { ...d.trigger, ...p } }))
  const updDef = p => setDraft(d => ({ ...d, ...p }))
  // No goal: the goal, its exits and the entry rule that only a goal needs all go. A goal on: entry defaults to once.
  const setGoal = g => setDraft(d => { if (g) return { ...d, goal: g, entry: d.entry || ENTRY[0] }; const rest = { ...d }; delete rest.goal; delete rest.exits; if (d.trigger.kind !== 'signal') delete rest.entry; return rest })
  const addAt = sel.startsWith('add:') ? (([, parent, path]) => ({ parent: parent === 'root' ? null : parent, path: path === 'root' ? null : path }))(sel.split(':')) : null
  return (
    <div className="automation-split">
      <div className="automation-canvas map">
        {wide && <Suspense fallback={<p className="automation-note">Loading the canvas</p>}><AutomationMap def={def} sel={sel} onSelect={setSel} editing={editing} blocked={blocked} /></Suspense>}
        <ol className="automation-flow">
          <li><button className={'automation-node trig' + (sel === 'trigger' ? ' on' : '')} onClick={() => setSel('trigger')}><Icon name={TRIGGERS[def.trigger.kind]?.icon} /><div><b>Trigger</b><span>{triggerSummary(def.trigger)}</span></div></button></li>
          {steps.map((s, i) => (
            <li key={s.id} className="automation-step">
              <button className={'automation-node' + (sel === s.id ? ' on' : '')} onClick={() => setSel(s.id)}>
                <Icon name={STEPS[s.type].icon} /><div><b>{i + 1}. {STEPS[s.type].label}</b><span>{s.text || 'Say what this step should do.'}</span>
                  {isBranching(s) && <span className="automation-paths">{plural(s.paths.length, 'path')}: {s.paths.map(p => p.label).join(', ')}. {plural(flatten(s.paths.flatMap(p => p.steps)).length, 'step')} inside. The canvas shows them.</span>}</div>
                {(s.type === 'email' || s.type === 'update' || s.type === 'create') && <span className="automation-tag">{s.type === 'email' ? 'Waits for approval' : 'Approval'}</span>}
              </button>
              {editing && <MoreMenu label={`Step ${i + 1} actions`} items={[
                { label: 'Move up', icon: 'up', onClick: () => i > 0 && move(i, -1) }, { label: 'Move down', icon: 'down', onClick: () => i < steps.length - 1 && !isBranching(steps[i + 1]) && move(i, 1) },
                '-', { label: isBranching(s) ? 'Delete step and its paths' : 'Delete step', icon: 'trash', danger: true, onClick: () => del(s.id) }]} />}
            </li>))}
          {!steps.length && <li className="crm-none">No steps yet. Add the first one.</li>}
        </ol>
        {editing && !endsInBranch && <Menu width={300} items={ALL_TYPES.map(t => ({ label: STEPS[t].label, sub: STEPS[t].blurb, icon: STEPS[t].icon, onClick: () => add(t) }))}
          trigger={({ open, toggle }) => <button className="btn automation-add" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="plus" />Add step</button>} />}
        {editing && endsInBranch && <p className="automation-note automation-phone-note">This list ends in a branch. Add steps to each path on the canvas.</p>}
      </div>
      <aside className="automation-panel" aria-label="Edit step">
        {addAt ? <AddPanel ro={!editing} onAdd={t => add(t, addAt)} />
          : sel === 'goal' ? <GoalPanel def={def} ro={!editing} onChange={updDef} onGoal={setGoal} />
          : cur ? <StepPanel a={a} s={cur} n={all.indexOf(cur) + 1} ro={!editing} onChange={p => upd(cur.id, p)} onDelete={editing ? () => del(cur.id) : null} />
          : <TriggerPanel t={def.trigger} ro={!editing} onChange={updTrig} entry={def.entry} onEntry={v => updDef({ entry: v })} goal={def.goal} onGoal={setGoal} object={a.object} onObject={o => patch(a.id, () => ({ object: o }))} />}
      </aside>
    </div>
  )
}

/* Journey panels (10 Nov 2026): what a "+" adds, and the goal and exit rules. */
function AddPanel({ ro, onAdd }) {
  return (
    <>
      <h2 className="automation-panel-heading"><Icon name="plus" />Add a step</h2>
      <p className="automation-note">It goes at the end of this path.</p>
      <div className="automation-add-list">{JOURNEY_ORDER.map(t => (
        <button key={t} className="automation-add-item" disabled={ro} onClick={() => onAdd(t)}><Icon name={STEPS[t].icon} /><span><b>{STEPS[t].label}</b><span>{STEPS[t].blurb}</span></span></button>))}</div>
    </>
  )
}
function GoalPanel({ def, ro, onChange, onGoal }) {
  const exits = def.exits || []
  return (
    <>
      <h2 className="automation-panel-heading"><Icon name="flag" />Goal and exits</h2>
      <p className="automation-note">A record leaves the moment it meets the goal or an exit rule. Nothing after that runs for it.</p>
      <Field label="Goal" hint={`Reads: ${GOAL_SOURCES[def.goal]?.from || 'nothing yet. Pick a goal.'}`}><Select aria-label="Goal" disabled={ro} value={GOALS.includes(def.goal) ? def.goal : ''} onChange={e => onGoal(e.target.value)}><option value="">No goal</option>{GOALS.map(g => <option key={g}>{g}</option>)}</Select></Field>
      <Field label="Also leaves when">
        <div className="automation-checks">{EXITS.map(x => { const on = exits.includes(x); return <label key={x} className="automation-check"><input type="checkbox" disabled={ro} checked={on} onChange={() => onChange({ exits: on ? exits.filter(y => y !== x) : [...exits, x] })} /><span>{x}<span className="automation-hint">Reads: {EXIT_SOURCES[x].from}</span></span></label> })}</div>
      </Field>
      {exits.some(x => !EXIT_SOURCES[x]) && <p className="automation-note">Not checked, no CRM source: {exits.filter(x => !EXIT_SOURCES[x]).join(', ')}. Untick to remove.</p>}
    </>
  )
}

function Field({ label, children, hint }) { return <div className="automation-field"><span className="automation-label">{label}</span>{children}{hint && <span className="automation-hint">{hint}</span>}</div> }
const Text = ({ value, onChange, ro, label, ...p }) => <input className="input automation-input" aria-label={label} value={value ?? ''} disabled={ro} onChange={e => onChange(e.target.value)} {...p} />

function TriggerPanel({ t, ro, onChange, entry, onEntry, object, onObject, goal, onGoal }) {
  return (
    <>
      <h2 className="automation-panel-heading"><Icon name={TRIGGERS[t.kind]?.icon} />Trigger</h2>
      <Field label="Starts when">
        <Select aria-label="Trigger" disabled={ro} value={t.kind} onChange={e => onChange({ kind: e.target.value })}>{Object.entries(TRIGGERS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
      </Field>
      {t.kind === 'schedule' && <>
        <Field label="How often"><Select aria-label="How often" disabled={ro} value={t.every || 'Every day'} onChange={e => onChange({ every: e.target.value })}>{['Every day', 'Every weekday', 'Every Monday', 'Every Friday', 'Every month'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Time"><Text label="Time" ro={ro} value={t.at || '8:00'} onChange={v => onChange({ at: v })} /></Field>
      </>}
      {t.kind === 'record' && <>
        <Field label="Record"><Select aria-label="Record" disabled={ro} value={t.object || 'deal'} onChange={e => onChange({ object: e.target.value })}>{TRIGGER_OBJECTS().map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Change"><Select aria-label="Change" disabled={ro} value={t.change || 'is updated'} onChange={e => onChange({ change: e.target.value })}>{['is created', 'is updated', 'is booked', 'field changes'].map(x => <option key={x}>{x}</option>)}</Select></Field>
      </>}
      {t.kind === 'stage' && <Field label="Moves to"><Select aria-label="Moves to" disabled={ro} value={t.to || 'any stage'} onChange={e => onChange({ to: e.target.value })}>{['any stage', ...OBJECTS.deal.fields.find(f => f.key === 'StageName').options.map(o => o.label)].map(x => <option key={x}>{x}</option>)}</Select></Field>}
      {t.kind === 'meeting' && <div className="automation-field row gap8"><Toggle on={!!t.external} label="Only meetings with an external guest" onChange={() => !ro && onChange({ external: !t.external })} /><span className="automation-label">Only meetings with an external guest</span></div>}
      {t.kind === 'webhook' && <Field label="Send events to" hint="Requests need the signing key from Settings. Raya rejects unsigned calls."><code className="automation-code">https://hooks.raya.ai/in/acme-7f3k</code></Field>}
      {t.kind === 'manual' && <p className="automation-note">Runs only when someone clicks Run now on a record.</p>}
      {t.kind === 'signal' && <Field label="Signal"><Select aria-label="Signal" disabled={ro} value={t.signal || 'Funding'} onChange={e => onChange({ signal: e.target.value })}>{['Funding', 'Job change', 'Hiring', 'Pricing page visit', 'Product usage change', 'Any signal'].map(x => <option key={x}>{x}</option>)}</Select></Field>}
      {/* Any object in the data model, custom ones too (10 Nov 2026). Splits, field steps and the dry run read this object's records. */}
      {onObject && <Field label="Runs on" hint="Each run is 1 record of this object. Splits and field steps read its fields."><Select aria-label="Runs on" disabled={ro} value={object} onChange={e => onObject(e.target.value)}>{Object.entries(OBJECTS).map(([k, o]) => <option key={k} value={k}>{o.label}</option>)}</Select></Field>}
      {/* A goal is optional on any automation (10 Nov 2026). Picking one adds the goal to the canvas, where its exit rules live. */}
      {onGoal && <Field label="Stops when" hint="Optional. A record leaves once it gets there, and no later step runs for it."><Select aria-label="Stops when" disabled={ro} value={GOALS.includes(goal) ? goal : ''} onChange={e => onGoal(e.target.value)}><option value="">No goal</option>{GOALS.map(g => <option key={g}>{g}</option>)}</Select></Field>}
      {(entry || t.kind === 'signal') && <Field label="Can a record enter again?" hint="Stops the same record going through twice in a row."><Select aria-label="Entry" disabled={ro} value={entry || ENTRY[0]} onChange={e => onEntry(e.target.value)}>{ENTRY.map(x => <option key={x}>{x}</option>)}</Select></Field>}
    </>
  )
}

// Wait until: the timed-out path's name follows the event and the days.
const waitPatch = (s, p) => { const x = { ...s, ...p }; return { ...p, paths: s.paths.map(q => q.timeout ? { ...q, label: `No ${x.event.toLowerCase()} in ${x.days} days` } : q) } }
// 1 split rule: activity in the last N days, or a field on the record (the same fields and rules as If / else).
function RuleField({ object, fields, rule, ro, onChange }) {
  const key = rule?.kind === 'field' ? 'field:' + rule.field : 'event:' + (rule?.event || 'Reply')
  const pickKey = k => { const [kind, v] = k.split(/:(.*)/); onChange(kind === 'event' ? { kind, event: v, days: rule?.days || 7 } : { kind, field: v, op: 'is', value: '' }) }
  return (
    <div className="automation-rule" title={ruleText(object, rule)}>
      <Select aria-label="Rule" disabled={ro} value={key} onChange={e => pickKey(e.target.value)}>
        <optgroup label="Activity">{EVENTS.map(x => <option key={x} value={'event:' + x}>{'Activity: ' + x}</option>)}</optgroup>
        <optgroup label="Field">{fields.map(f => <option key={f.key} value={'field:' + f.key}>{'Field: ' + f.label}</option>)}</optgroup>
      </Select>
      {rule?.kind === 'field' ? <>
        <Select aria-label="Rule operator" disabled={ro} value={rule.op} onChange={e => onChange({ ...rule, op: e.target.value })}>{SPLIT_OPS.map(o => <option key={o}>{o}</option>)}</Select>
        {rule.op !== 'is empty' && <Text label="Rule value" ro={ro} value={rule.value} onChange={v => onChange({ ...rule, value: v })} />}
      </> : <Text label="In the last days" type="number" min="1" ro={ro} value={rule?.days ?? 7} onChange={v => onChange({ ...rule, kind: 'event', event: rule?.event || 'Reply', days: Number(v) })} />}
    </div>
  )
}
// Paths of a Split (a rule each, then Everyone else) or an A/B split (a share each, adding to 100).
function PathsField({ s, ro, onChange, rule, share, object, fields = [] }) {
  const set = (id, p) => onChange({ paths: s.paths.map(q => q.id === id ? { ...q, ...p } : q) })
  const total = s.paths.reduce((n, p) => n + (Number(p.share) || 0), 0)
  const addPath = () => { const i = s.paths.findIndex(p => p.other); const x = [...s.paths]; x.splice(i < 0 ? x.length : i, 0, share ? { ...newPath(x.length + 1), label: String.fromCharCode(65 + x.length), share: 0 } : newPath(x.length)); onChange({ paths: x }) }
  return (
    <Field label="Paths" hint={share ? (total === 100 ? 'Shares add up to 100%.' : `Shares add up to ${total}%. Make them 100%.`) : 'A record takes the first path whose rule it meets.'}>
      <ol className="automation-path-list">{s.paths.map(p => (
        <li key={p.id} className="automation-path-row">
          <Text label="Path name" ro={ro} value={p.label} onChange={v => set(p.id, { label: v })} />
          {rule && !p.other && <RuleField object={object} fields={fields} rule={p.rule} ro={ro} onChange={x => set(p.id, { rule: x })} />}
          {share && <Text label="Share" type="number" min="0" max="100" ro={ro} value={p.share} onChange={v => set(p.id, { share: Number(v) })} />}
          {!ro && !p.other && s.paths.length > 2 && <button className="btn ghost sm" aria-label={`Remove ${p.label}`} onClick={() => onChange({ paths: s.paths.filter(q => q.id !== p.id) })}><Icon name="x" /></button>}
        </li>))}</ol>
      {!ro && s.paths.length < 5 && <button className="btn sm" onClick={addPath}><Icon name="plus" />Add path</button>}
    </Field>
  )
}

// App action (10 Nov 2026): any connector, any action its consent allows, with the connection's state in words.
function AppFields({ s, ro, onChange }) {
  const { state } = useStore()
  const st = appStatus(state, s), cons = consentOf(s.app), act = actionOf(s.app, s.action)
  const tag = n => ({ connected: 'connected', expired: 'sign-in expired', admin: 'waiting on admin' })[state.conn?.[n]?.status] || 'not connected'
  return (
    <>
      <Field label="App"><Select aria-label="App" disabled={ro} value={s.app} onChange={e => onChange({ app: e.target.value, action: actionsOf(e.target.value)[0]?.id })}>
        {[...JOURNEY_APPS].sort((x, y) => (tag(x) === 'connected' ? 0 : 1) - (tag(y) === 'connected' ? 0 : 1)).map(n => <option key={n} value={n}>{`${n} (${tag(n)})`}</option>)}</Select></Field>
      <Field label="Does"><Select aria-label="Action" disabled={ro} value={act?.id} onChange={e => onChange({ action: e.target.value })}>{actionsOf(s.app).map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></Field>
      {act?.field === 'channel' && <Field label="Channel"><Text label="Channel" ro={ro} value={s.channel} placeholder="#sales" onChange={v => onChange({ channel: v })} /></Field>}
      <p className={'automation-note' + (st.ok ? '' : ' automation-warn')}><Icon name={st.ok ? (act?.write ? 'lock' : 'checkCircle') : 'warn'} />{st.text}</p>
      {cons && <p className="automation-hint">{`${s.app} never: ${cons.never.replace(/\.$/, '').toLowerCase()}.`}</p>}
      {!st.ok && <a className="btn sm" href="#/settings/connectors">Open Connectors</a>}
    </>
  )
}

function StepPanel({ a, s, n, ro, onChange, onDelete }) {
  // Every field on the object, custom fields too (10 Nov 2026: journeys reach the whole data model).
  const meta = STEPS[s.type], fields = fieldsAllOf(a.object).filter(f => !f.primary)
  return (
    <>
      <h2 className="automation-panel-heading"><Icon name={meta.icon} />{n}. {meta.label}</h2>
      <p className="automation-note">{meta.blurb}</p>
      <Field label="What should this step do" hint="Plain words. Raya follows this, within the fields below.">
        <textarea className="input automation-input" rows={3} aria-label="Instruction" disabled={ro} value={s.text} onChange={e => onChange({ text: e.target.value })} />
      </Field>
      {s.type === 'update' && <>
        <Field label="Field" hint={a.guardrails.fields.includes(s.field) ? `${fieldOf(a.object, s.field)?.autonomy === 'auto' ? 'Auto: written and logged.' : 'Goes to Approvals.'}` : 'Not allowed in Guardrails. This step will be blocked.'}>
          <Select aria-label="Field" disabled={ro} value={s.field} onChange={e => onChange({ field: e.target.value })}>{fields.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}</Select></Field>
        <Field label="Value"><Select aria-label="Value" disabled={ro} value={s.from || 'agent'} onChange={e => onChange({ from: e.target.value })}><option value="agent">From the AI step</option><option value="fixed">A fixed value</option></Select></Field>
        {s.from === 'fixed' && <Field label="Fixed value"><Text label="Fixed value" ro={ro} value={s.value} onChange={v => onChange({ value: v })} /></Field>}
      </>}
      {s.type === 'email' && <>
        <Field label="To"><Select aria-label="To" disabled={ro} value={s.to || 'Main contact'} onChange={e => onChange({ to: e.target.value })}>{['Main contact', 'Champion', 'Everyone on the deal', 'Deal owner'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Subject"><Text label="Subject" ro={ro} value={s.subject} onChange={v => onChange({ subject: v })} /></Field>
        <Field label="Tone"><Select aria-label="Tone" disabled={ro} value={s.tone || 'Plain and short'} onChange={e => onChange({ tone: e.target.value })}>{['Plain and short', 'Warm and brief', 'Formal'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <div className="automation-lock"><Icon name="lock" />Waits for your approval. This cannot be turned off.</div>
      </>}
      {s.type === 'branch' && <>
        <Field label="Field"><Select aria-label="Condition field" disabled={ro} value={s.field} onChange={e => onChange({ field: e.target.value })}>
          {[...fields.map(f => [f.key, f.label]), ['lastContact', 'Days since last contact'], ['renewalDate', 'Renewal date'], ['openDeals', 'Open deals'], ['closedAt', 'Days since closed'], ['replied', 'Replied']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <Field label="Rule"><Select aria-label="Rule" disabled={ro} value={s.op} onChange={e => onChange({ op: e.target.value })}>{OPS.map(o => <option key={o}>{o}</option>)}</Select></Field>
        {s.op !== 'is empty' && <Field label="Value"><Text label="Condition value" ro={ro} value={s.value} onChange={v => onChange({ value: v })} /></Field>}
        <p className="automation-note">If it does not hold, the run stops. Nothing after this step happens.</p>
      </>}
      {s.type === 'wait' && <div className="row gap8">
        <Field label="Wait"><Text label="Wait amount" type="number" min="1" ro={ro} value={s.amount} onChange={v => onChange({ amount: Number(v) })} /></Field>
        <Field label="Unit"><Select aria-label="Unit" disabled={ro} value={s.unit || 'days'} onChange={e => onChange({ unit: e.target.value })}>{['hours', 'days', 'business days'].map(x => <option key={x}>{x}</option>)}</Select></Field>
      </div>}
      {s.type === 'agent' && <Field label="Reads">
        <div className="automation-checks">{['emails', 'meetings', 'notes', 'web'].map(k => { const on = (s.inputs || []).includes(k); return <label key={k} className="automation-check"><input type="checkbox" disabled={ro} checked={on} onChange={() => onChange({ inputs: on ? s.inputs.filter(x => x !== k) : [...(s.inputs || []), k] })} />{k[0].toUpperCase() + k.slice(1)}</label> })}</div></Field>}
      {s.type === 'create' && <>
        <Field label="Record"><Select aria-label="Record type" disabled={ro} value={s.target || 'deal'} onChange={e => onChange({ target: e.target.value })}>{Object.entries(OBJECTS).map(([k, o]) => <option key={k} value={k}>{o.one}</option>)}</Select></Field>
        <Field label="Name" hint="{Company} fills in the company name."><Text label="Record name" ro={ro} value={s.name} onChange={v => onChange({ name: v })} /></Field>
      </>}
      {s.type === 'task' && <>
        <Field label="Task"><Text label="Task title" ro={ro} value={s.title} onChange={v => onChange({ title: v })} /></Field>
        <Field label="Due in days"><Text label="Due in days" type="number" min="0" ro={ro} value={s.due ?? 1} onChange={v => onChange({ due: Number(v) })} /></Field>
      </>}
      {s.type === 'http' && <>
        <Field label="Method"><Select aria-label="Method" disabled={ro} value={s.method || 'POST'} onChange={e => onChange({ method: e.target.value })}>{['GET', 'POST', 'PUT', 'PATCH'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="URL"><Text label="URL" ro={ro} value={s.url} onChange={v => onChange({ url: v })} placeholder="https://" /></Field>
        <Field label="Body"><textarea className="input automation-input mono" rows={3} aria-label="Body" disabled={ro} value={s.body || ''} onChange={e => onChange({ body: e.target.value })} /></Field>
      </>}
      {s.type === 'code' && <Field label="Python" hint="Runs in a sandbox. No network. 10 second limit.">
        <textarea className="input automation-input mono" rows={6} aria-label="Code" disabled={ro} value={s.code || ''} onChange={e => onChange({ code: e.target.value })} /></Field>}
      {s.type === 'waitFor' && <div className="row gap8">
        <Field label="Waits for"><Select aria-label="Waits for" disabled={ro} value={s.event || 'Reply'} onChange={e => onChange(waitPatch(s, { event: e.target.value }))}>{EVENTS.map(x => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Up to days"><Text label="Up to days" type="number" min="1" ro={ro} value={s.days ?? 3} onChange={v => onChange(waitPatch(s, { days: Number(v) }))} /></Field>
      </div>}
      {s.type === 'waitFor' && <p className="automation-note">Reads: {EVENT_SOURCES[s.event || 'Reply']?.from || 'nothing. Pick an event.'}</p>}
      {s.type === 'split' && <PathsField s={s} ro={ro} onChange={onChange} rule object={a.object} fields={fields} />}
      {s.type === 'abtest' && <PathsField s={s} ro={ro} onChange={onChange} share />}
      {s.type === 'assign' && <Field label="Agent" hint="The agent works the record toward the journey's goal. Its emails still wait for approval.">
        <Select aria-label="Agent" disabled={ro} value={s.agent || TEAM[0]?.id} onChange={e => onChange({ agent: e.target.value })}>{TEAM.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>}
      {(s.type === 'call' || s.type === 'linkedin') && <Field label="Due in days"><Text label="Due in days" type="number" min="0" ro={ro} value={s.due ?? 1} onChange={v => onChange({ due: Number(v) })} /></Field>}
      {s.type === 'app' && <AppFields s={s} ro={ro} onChange={onChange} />}
      <p className="automation-dim automation-cost">{meta.credits ? `${plural(meta.credits, 'credit')} each run` : 'No credits'}</p>
      {onDelete && <button className="btn automation-delete" onClick={onDelete}><Icon name="trash" />{isBranching(s) ? 'Delete step and its paths' : 'Delete step'}</button>}
    </>
  )
}

/* ---------- Test tab: dry run ---------- */
function TestTab({ a, def, editing, state }) {
  const records = recordsOf(state, a.object)
  const [rid, setRid] = useState(records[0]?.Id)
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState(null)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const r = records.find(x => x.Id === rid)
  const run = () => { setBusy(true); setRes(null); timer.current = setTimeout(() => { const out = simulate(state, a, def, r); setRes(out); setBusy(false); if (editing) patch(a.id, () => ({ testedKey: defKey(def) })) }, 900) }
  const perMonth = RUNS_PER_MONTH[def.trigger.kind] || 10
  const writes = res?.rows.filter(x => x.write) || [], emails = res?.rows.filter(x => x.email) || []
  return (
    <div className="automation-body narrow">
      <div className="automation-banner"><Icon name="shield" /><span className="grow">A dry run shows what would happen. Nothing is written, sent or called.</span></div>
      <div className="row gap8 automation-testbar">
        <span className="automation-label">Record</span>
        <Select aria-label={`Test ${OBJECTS[a.object].one.toLowerCase()}`} value={rid} onChange={e => { setRid(e.target.value); setRes(null) }}>{records.map(x => <option key={x.Id} value={x.Id}>{titleOf(state, a.object, x.Id)}</option>)}</Select>
        <span className="grow" />
        <button className={'btn' + (a.draft && a.testedKey === defKey(a.draft) ? '' : ' primary')} disabled={busy || !r || !def.steps.length} onClick={run}><Icon name="play" />{busy ? 'Running' : 'Dry run'}</button>
      </div>
      {busy && <p className="automation-note" role="status">Running each step on {titleOf(state, a.object, rid)}.</p>}
      {res && (
        <div aria-live="polite">
          <div className="automation-stats">
            <div><b>{res.credits}</b><span>credits a live run would use. This test used none.</span></div>
            <div><b>{perMonth * res.credits}</b><span>credits a month at about {perMonth} runs</span></div>
            <div><b>{writes.filter(w => w.write.mode !== 'blocked').length}</b><span>changes for review</span></div>
            <div><b>{emails.length}</b><span>{emails.length === 1 ? 'email' : 'emails'} drafted</span></div>
          </div>
          {perMonth * res.credits > a.guardrails.maxCredits && <div className="automation-banner warn"><Icon name="warn" /><span className="grow">This would pass the {a.guardrails.maxCredits} credit cap. Runs stop at the cap.</span></div>}
          <StepResults rows={res.rows} />
          {editing && <p className="automation-note">Dry run passed for this draft. You can publish it now. Any edit needs a new dry run.</p>}
        </div>
      )}
    </div>
  )
}
const ST = { ok: ['check', 'Done'], blocked: ['lock', 'Blocked'], stop: ['x', 'Stopped'], skip: ['minus', 'Skipped'], error: ['warn', 'Failed'] }
function StepResults({ rows, io }) {
  return (
    <ol className="automation-result">
      {rows.map((x, i) => (
        <li key={x.s.id + i} className={'automation-r ' + x.status}>
          <span className="automation-r-icon" title={ST[x.status][1]}><Icon name={ST[x.status][0]} /></span>
          <div className="automation-r-main">
            <div className="row gap8"><b>{i + 1}. {x.title}</b><span className="automation-dim">{ST[x.status][1]}</span><span className="grow" /><span className="automation-dim">{x.credits ? plural(x.credits, 'credit') : ''}</span></div>
            {io && Object.keys(x.input).length > 0 && <dl className="automation-input-output"><dt>Input</dt><dd>{Object.entries(x.input).map(([k, v]) => <span key={k}>{k}: {String(v)}</span>)}</dd></dl>}
            <p>{io && <span className="automation-input-output-key">Output </span>}{x.text}</p>
            {x.confidence && x.s.type === 'agent' && <p className="automation-dim">{levelWord(x.confidence.level)} confidence. {x.confidence.why}</p>}
            {x.write && <div className={'automation-write ' + x.write.mode}><span className="automation-dim">{x.write.field}</span><s>{x.write.from}</s><Icon name="arrowR" /><b>{x.write.to}</b><span className="automation-tag">{x.write.mode === 'auto' ? 'Auto' : x.write.mode === 'blocked' ? 'Blocked' : 'Approval'}</span></div>}
            {x.email && <div className="automation-mail"><div className="automation-dim">To {x.email.to}. Subject: {x.email.subject}</div><pre>{x.email.body}</pre><span className="automation-tag">Waits for approval</span></div>}
          </div>
        </li>))}
    </ol>
  )
}

/* ---------- Runs tab ---------- */
// Demo run history for published automations, built from the same simulation so the detail matches the steps.
function seedRuns(a) {
  if (!a.liveV) return []
  const n = Math.min(8, a.runsWeek + 2), out = []
  for (let i = 0; i < n; i++) {
    const h = hash(a.id + i)
    out.push({ id: `${a.id}-r${i}`, at: new Date(Date.now() - (2 + i * 19 + (h % 7)) * 3600e3).toISOString(), recordIndex: h % 5, v: i < 3 ? a.liveV : Math.max(1, a.liveV - 1),
      fail: i === 4 && a.id === 'a1', duration: 4 + (h % 40), seeded: true })
  }
  return out
}
function runView(state, a, run) {
  // A run made here shows what it did then: its saved input and settings, not today's data. A sample run has no saved input.
  const st = run.input || state, auto = run.auto ? { ...a, ...run.auto } : a
  const records = recordsOf(st, a.object), r = records.find(x => x.Id === run.recordId) || records[run.recordIndex % records.length]
  const def = a.versions.find(v => v.v === run.v)?.def || liveDef(a)
  const sim = simulate(st, auto, def, r)
  if (run.fail) { const i = sim.rows.findIndex(x => x.s.type === 'email'); if (i >= 0) { sim.rows[i] = { ...sim.rows[i], status: 'error', email: null, text: 'The mailbox connection timed out. Nothing was drafted. Raya retries once, then stops.' }; sim.rows.slice(i + 1).forEach((x, k) => { sim.rows[i + 1 + k] = { ...x, status: 'skip', text: 'Skipped after the failure.', write: null, email: null, credits: 0 } }) } sim.credits = sim.rows.reduce((t, x) => t + (x.status === 'skip' ? 0 : x.credits), 0) }
  const status = run.status === 'running' ? 'Running' : run.fail ? 'Failed' : sim.rows.some(x => x.status === 'stop') ? 'Stopped' : sim.rows.some(x => x.status === 'blocked') ? 'Blocked' : 'Succeeded'
  const asks = sim.rows.filter(x => x.write?.mode === 'review' || x.email).length
  const record = run.record || { id: decisionId(run.at, run.id), rule: { v: run.v, def: hashOf(def) }, min: auto.guardrails.minConfidence || 'high', output: hashOf(outcomeOf(sim)) }
  return { ...run, r, title: titleOf(st, a.object, r.Id), sim, status, record, asks }
}
/* The decision record of 1 run (10 Nov 2026, record.js; deterministic AI: input, decision and confidence, the threshold, the rule and
   its version, the action, who reviewed). outcomeOf is what the run decided and did, step by step: the part a replay must reproduce. */
const outcomeOf = sim => sim.rows.map(x => ({ id: x.s.id, type: x.s.type, status: x.status, text: x.text, confidence: x.confidence?.level || null, write: x.write || null, email: x.email || null }))
const settingsOf = a => ({ guardrails: a.guardrails, runAs: a.runAs })
// Run the live version on 1 record and keep the input it read. Returns the run's saved parts and the simulation.
function recordRun(state, a, rid, runId, at) {
  const def = liveDef(a), auto = settingsOf(a)
  const { input, out: sim } = capture({ ...state, clock: Date.parse(at) }, st => simulate(st, a, def, recordsOf(st, a.object).find(x => x.Id === rid)))
  return { sim, input, auto, record: { id: decisionId(at, runId), at, rule: { v: a.liveV, def: hashOf(def) }, min: a.guardrails.minConfidence || 'high', input: hashOf({ input, auto, rid }), output: hashOf(outcomeOf(sim)) } }
}
// Replay: the version that ran, on the saved input and settings. same: every step decided and did the same thing.
function replayRun(a, run) {
  if (!run.input) return { ok: false, why: 'A sample run. It has no saved input to replay. Runs you start here do.' }
  const v = a.versions.find(x => x.v === run.v)
  if (!v || hashOf(v.def) !== run.record.rule.def) return { ok: false, why: `Version ${run.v} is not the version this run used.` }
  const sim = simulate(run.input, { ...a, ...run.auto }, v.def, recordsOf(run.input, a.object).find(x => x.Id === run.recordId)), output = hashOf(outcomeOf(sim))
  return { ok: true, same: output === run.record.output && hashOf({ input: run.input, auto: run.auto, rid: run.recordId }) === run.record.input, output, want: run.record.output }
}
// Runs table columns (DataTable). Status tones are the design system's .status: green done, red failed, amber stopped or blocked.
const RUN_TONE = { Succeeded: 'running', Running: 'active', Failed: 'risk', Stopped: 'paused', Blocked: 'paused' }
const RUN_FIRST = open => ({ k: 'record', label: 'Record', w: 280, sort: x => x.title, csv: x => x.title,
  cell: x => <button className="link-button truncate" onClick={e => { e.stopPropagation(); open(x.id) }} aria-label={`${x.status}, ${x.title}. Open run`}>{x.title}</button> })
const RUN_COLS = [
  { k: 'status', label: 'Status', icon: 'checkCircle', w: 140, sort: x => x.status, csv: x => x.status, cell: x => <span className={'status ' + RUN_TONE[x.status]}>{x.status}</span> },
  { k: 'version', label: 'Version', icon: 'history', w: 110, sort: x => x.v, csv: x => 'v' + x.v, cell: x => <span className="muted">v{x.v}</span> },
  { k: 'started', label: 'Started', icon: 'clock', w: 150, sort: x => x.at, csv: x => x.at, cell: x => <span className="muted">{rel(x.at)}</span> },
  { k: 'duration', label: 'Duration', icon: 'clock', w: 120, num: true, sort: x => x.duration, csv: x => x.duration, cell: x => x.status === 'Running' ? '...' : x.duration + 's' },
  { k: 'credits', label: 'Credits', icon: 'wallet', w: 110, num: true, sort: x => x.sim.credits, csv: x => x.sim.credits, cell: x => x.sim.credits, foot: rows => rows.reduce((n, x) => n + x.sim.credits, 0) },
]
function RunsTab({ a, state }) {
  const { runs } = useAutos()
  const [open, setOpen] = useState(null), [replayed, setReplayed] = useState(null)
  const list = useMemo(() => [...(runs[a.id] || []), ...seedRuns(a)].map(x => runView(state, a, x)), [runs, a, state])
  const cur = list.find(x => x.id === open)
  if (!list.length) return <div className="automation-body narrow"><p className="crm-none">No runs yet. Runs show here once a version is live. Dry runs are never listed.</p></div>
  return (
    <div className="automation-body">
      {/* 10 Nov 2026 (Mothi: "fix data table ux same as design system components"): the app's DataTable, not a table built for this
         tab. Sort on every column, the Fields picker, row height, CSV export and the pager come with it. A row opens the run. */}
      <DataTable id={'automation-runs-' + a.id} rows={list} first={RUN_FIRST(setOpen)} columns={RUN_COLS} initialSort={{ k: 'started', dir: -1 }}
        onRow={x => setOpen(x.id)} activeKey={open} exportName={'runs-' + a.id} empty="No runs match." />
      {cur && <Drawer title={`${cur.status}: ${cur.title}`} onClose={() => setOpen(null)}>
        <p className="automation-dim">v{cur.v}. Started {rel(cur.at)}. Ran as {userName(cur.auto?.runAs || a.runAs)}. {cur.sim.credits} credits.</p>
        <ListCard label="Decision record">
          <ListRow title={cur.record.id} sub={`Rule: ${a.name}, version ${cur.record.rule.v} (${cur.record.rule.def}).${cur.record.input ? ` Input ${cur.record.input}.` : ''} Result ${cur.record.output}.`} />
          <ListRow title="When Raya is not sure" sub={`Writes on its own at: ${LEVELS.find(x => x[0] === cur.record.min)[1].toLowerCase().replace(/\.$/, '')}. ${cur.asks ? `${plural(cur.asks, 'item')} went to a person in Approvals.` : 'Nothing needed a person.'}`} />
          <ListRow title="Replay" sub={replayed?.id === cur.id ? (replayed.ok ? (replayed.same ? `Same result: ${replayed.output}.` : `Different result: ${replayed.output}, expected ${replayed.want}.`) : replayed.why) : 'Runs this version again on the saved input. Nothing is written.'}
            trail={<button className="btn sm" onClick={() => setReplayed({ id: cur.id, ...replayRun(a, cur) })}><Icon name="history" />Replay</button>} />
        </ListCard>
        <StepResults rows={cur.sim.rows} io />
      </Drawer>}
    </div>
  )
}
function Drawer({ title, onClose, children }) {
  const ref = useRef()
  useEffect(() => { ref.current?.focus(); const k = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className="automation-drawer-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <aside className="automation-drawer" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="row gap8 automation-drawer-heading"><h2 className="grow">{title}</h2><button className="icon-button" aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>
        <div className="automation-drawer-b">{children}</div>
      </aside>
    </div>
  )
}

function RunNow({ a, state, onClose }) {
  const { notify, dispatch } = useStore()
  const records = recordsOf(state, a.object)
  const [rid, setRid] = useState(records[0]?.Id)
  const def = liveDef(a)
  const go = () => {
    // The run decides once, here, on the data as it is now, and keeps that input with its record. What lands in Approvals is that result.
    const runId = 'run' + Date.now(), at = new Date().toISOString(), { sim, input, auto, record } = recordRun(state, a, rid, runId, at)
    addRun(a.id, { id: runId, at, recordId: rid, v: a.liveV, duration: 6, status: 'running', input, auto, record })
    onClose()
    setTimeout(() => {
      const n = sim.rows.filter(x => (x.write && x.write.mode === 'review') || x.email).length
      // A real run queues each record change as a pending suggestion (crmSuggest writes nothing). Dry runs never reach this.
      const quote = sim.rows.find(x => x.s.type === 'agent')?.text || ''
      sim.rows.filter(x => x.write?.mode === 'review' && x.write.key).forEach(x => dispatch({ type: 'crmSuggest', object: a.object, recordId: rid, field: x.write.key, value: x.write.raw, quote,
        source: def.trigger.kind === 'meeting' ? { kind: 'meeting', from: userName(a.runAs), at: new Date().toISOString() } : { kind: 'automation', from: a.name, at: new Date().toISOString() }, why: `From the automation ${a.name}.`, origin: 'automation', decisionId: record.id }))
      updateRun(a.id, runId, () => ({ status: 'done' }))
      patch(a.id, x => ({ lastRunAt: new Date().toISOString(), runsWeek: x.runsWeek + 1, waiting: x.waiting + n }))
      notify(n ? `Done. ${plural(n, 'item')} ${n === 1 ? 'waits' : 'wait'} in Approvals.` : 'Done. Nothing to review.')
    }, 1600)
  }
  return (
    <Modal title="Run now" onClose={onClose} size="small" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={go}>Run</button></>}>
      <Field label={OBJECTS[a.object].one}><Select aria-label="Record to run on" value={rid} onChange={e => setRid(e.target.value)}>{records.map(x => <option key={x.Id} value={x.Id}>{titleOf(state, a.object, x.Id)}</option>)}</Select></Field>
      <p className="automation-note">Runs v{a.liveV} once, about {creditsPerRun(def)} credits. Changes and drafts wait in Approvals.</p>
    </Modal>
  )
}

/* ---------- Settings (was Guardrails; Mothi, 22 Oct 2026: "detail page very well optimized for settings") ----------
   1 column of sections, each a white card with a title, a 1 line why, and its controls: General (name, run as), Limits, Fields it may
   change, Approvals (locked), and Pause or delete. Every change saves as you make it and applies to every version. */
function Sec({ title, why, children, danger }) {
  return <section className={'automation-sec' + (danger ? ' danger' : '')}><header><h2>{title}</h2>{why && <p>{why}</p>}</header><div className="automation-sec-body">{children}</div></section>
}
function GuardTab({ a, perMonth, perRun, pausedAll, onPause, onRename, onDelete }) {
  const g = a.guardrails, set = p => patch(a.id, x => ({ guardrails: { ...x.guardrails, ...p } }))
  const fields = OBJECTS[a.object].fields.filter(f => !f.primary)
  return (
    <div className="automation-body narrow automation-settings">
      <Sec title="General" why="Saved as you change it. Applies to every version.">
        <div className="automation-row"><span className="automation-row-key">Name</span><span className="automation-row-value truncate">{a.name}</span><button className="btn sm" onClick={onRename}>Rename</button></div>
        <div className="automation-row"><span className="automation-row-key">Run as</span>
          <Select aria-label="Run as" value={a.runAs} onChange={e => patch(a.id, () => ({ runAs: e.target.value }))}>{USERS.map(u => <option key={u.Id} value={u.Id}>{u.Name}</option>)}</Select>
          <span className="automation-hint grow">Raya uses this person’s access. Approved emails go from their mailbox.</span></div>
      </Sec>
      <Sec title="Limits" why="When a limit is hit, runs stop and you get a note on Home.">
        <div className="automation-grid2">
          <Field label="Most runs a day"><Text label="Most runs a day" type="number" min="1" value={g.maxPerDay} onChange={v => set({ maxPerDay: Math.max(1, Number(v) || 1) })} /></Field>
          <Field label="Most credits a month" hint={`Expected about ${perMonth * perRun} at today’s steps.`}><Text label="Most credits a month" type="number" min="0" value={g.maxCredits} onChange={v => set({ maxCredits: Math.max(0, Number(v) || 0) })} /></Field>
        </div>
      </Sec>
      <Sec title="Fields it may change" why={<><strong data-emph="">{g.fields.length} of {fields.length} allowed</strong>. A step that writes any other field is blocked.</>}>
        <ul className="automation-fields">
          {fields.map(f => { const on = g.fields.includes(f.key); return (
            <li key={f.key}><label className="automation-check"><input type="checkbox" checked={on} onChange={() => set({ fields: on ? g.fields.filter(k => k !== f.key) : [...g.fields, f.key] })} />{f.label}</label>
              <span className="automation-dim">{f.autonomy === 'auto' ? 'Auto: written and logged' : f.autonomy === 'off' ? 'You only: always goes to review' : 'Goes to Approvals'}</span></li>) })}
        </ul>
      </Sec>
      <Sec title="When Raya is not sure" why="An AI step says how sure it is: High when someone said it, Medium when it is inferred, Low with no evidence. Below the level you pick, the change goes to a person.">
        <div className="automation-row"><span className="automation-row-key">Write on its own at</span>
          <Select aria-label="Write on its own at" value={g.minConfidence || 'high'} onChange={e => set({ minConfidence: e.target.value })}>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          <span className="automation-hint grow">Only for fields set to Auto. Every other field goes to Approvals at any level.</span></div>
      </Sec>
      <Sec title="Always a person" why="These never run on their own, at any confidence.">
        <div className="automation-field row gap8 automation-locked">
          <Toggle on label="Emails wait for approval" onChange={() => {}} /><span className="grow">Emails always wait for your approval</span><Icon name="lock" title="Locked on" />
        </div>
        <div className="automation-field row gap8 automation-locked">
          <Toggle on label="New records wait for approval" onChange={() => {}} /><span className="grow">New records always wait for your approval</span><Icon name="lock" title="Locked on" />
        </div>
      </Sec>
      <Sec title="Pause or delete" danger>
        {a.liveV && <div className="automation-row"><span className="grow"><b>{a.status === 'paused' ? 'Resume this automation' : 'Pause this automation'}</b><span className="automation-hint">{a.status === 'paused' ? 'It runs on its trigger again.' : 'Nothing runs until you resume. Changes in Approvals stay there.'}{pausedAll ? ' All automations are paused right now.' : ''}</span></span>
          <button className="btn" onClick={onPause}><Icon name={a.status === 'paused' ? 'play' : 'pause'} />{a.status === 'paused' ? 'Resume' : 'Pause'}</button></div>}
        <div className="automation-row"><span className="grow"><b>Delete this automation</b><span className="automation-hint">It stops and is removed. Its versions go with it.</span></span>
          <button className="btn danger" onClick={onDelete}><Icon name="trash" />Delete</button></div>
      </Sec>
    </div>
  )
}

/* ---------- Versions ---------- */
function VersionsTab({ a, nextV, onView, onRestore }) {
  return (
    <div className="automation-body narrow">
      <p className="automation-note">A published version never changes. To change one, restore it as a draft, test it, then publish.</p>
      <ul className="crm-list automation-vers">
        {a.draft && <li className="crm-row static"><span className="crm-field-pill tone-info">v{nextV}</span><span className="grow">Draft{a.testedKey === defKey(a.draft) ? ', dry run passed' : ', not tested yet'}</span><button className="btn" onClick={() => onView('draft')}>Open</button></li>}
        {[...a.versions].reverse().map(v => (
          <li key={v.v} className="crm-row static">
            <span className={'crm-field-pill' + (v.v === a.liveV ? ' tone-good' : '')}>v{v.v}{v.v === a.liveV ? ' live' : ''}</span>
            <span className="grow truncate">{v.note}<span className="automation-dim">. {userName(v.by)}, {fmtDate(v.at.slice(0, 10))}. {plural(v.def.steps.length, 'step')}.</span></span>
            <button className="btn" onClick={() => onView(v.v)}>View</button>
            <MoreMenu label={`v${v.v} actions`} items={[{ label: 'Restore as draft', icon: 'undo', onClick: () => onRestore(v.v) }]} />
          </li>))}
        {!a.versions.length && <li className="crm-none">Nothing published yet.</li>}
      </ul>
    </div>
  )
}

