import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { MoreActions, PageHeader } from '@/components/patterns/page-frames'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'
import { CharacterStack } from '@/features/agent-characters/character-stack'
import { threadShell } from '@/app/flags'

/* Thread bar (8 Dec 2026 chat review): 1 slim frosted row over the thread. Back, the title (truncated, full text on hover), a small
   status, and 1 ⋯ menu that holds every other action (Repeat included). Nothing floats above the conversation.
   Thread redesign (8 Dec 2026): back is a round tonal button, a started thread carries its answering character beside the title,
   and the status reads as a small tag after the heading.
   Quick actions (8 Dec 2026 design review): the most used actions (Repeat on a schedule, New conversation) sit in the bar as
   round tonal icon buttons with a tooltip; everything else stays in the ⋯ menu. */
const QUICK_ACTIONS = ['repeat', 'new']

function QuickAction({ action }) {
  return <Tooltip>
    <TooltipTrigger asChild>
      <button type="button" data-conversation-quick={action.id} aria-label={action.label} disabled={action.disabled} onClick={action.onSelect}>
        <Icon name={action.icon} size="sm" variant="bulk" />
      </button>
    </TooltipTrigger>
    <TooltipContent side="bottom">{action.label}</TooltipContent>
  </Tooltip>
}

export function ConversationBar({ title, back = '/threads', backLabel = 'All threads', status, character, cast, more = [], quick = QUICK_ACTIONS }) {
  /* Thread shell (9 Dec 2026, client): no top bar. Like Claude and Codex: a back arrow, the title as plain text, and one ⋯ that holds
     every action (Repeat and New conversation included). No character, no status pill, no quick buttons, no frosted strip. */
  if (threadShell) return <header data-conversation-bar="" data-tc-bar="">
    {/* No back arrow (client, fifth session): the sidebar lists every thread, and there is no All threads page in this shell. */}
    <h1 data-conversation-title="" title={title}>{title}</h1>
    <span data-conversation-bar-spacer="" />
    <MoreActions actions={more.map((action, index) => index === 0 ? { ...action, separate: false } : action)} label="More conversation actions" />
  </header>
  const quickActions = quick.map(id => more.find(action => action.id === id && !action.href)).filter(Boolean)
  const menuActions = more.filter(action => !quickActions.includes(action)).map((action, index) => index === 0 ? { ...action, separate: false } : action)
  return <header data-conversation-bar="">
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <a href={'#' + back} aria-label={backLabel} data-conversation-back=""><Icon name="prev" size="md" /></a>
        </TooltipTrigger>
        <TooltipContent side="bottom">{backLabel}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
    {/* Thirteenth review: back, a hairline divider, then the thread's character at reading size (the drawer header pattern of the
        HMS reference). */}
    <span data-conversation-divider="" aria-hidden="true" />
    {character && <span data-conversation-avatar="">
      <CharacterStack lead={character} state={character.state} cast={cast} />
    </span>}
    <h1 data-conversation-title="" title={title}>{title}</h1>
    {status}
    <span data-conversation-bar-spacer="" />
    {quickActions.length > 0 && <TooltipProvider delayDuration={300}>
      <span data-conversation-quick-actions="">{quickActions.map(action => <QuickAction key={action.id} action={action} />)}</span>
    </TooltipProvider>}
    <MoreActions actions={menuActions} label="More conversation actions" />
  </header>
}

export function ConversationHeader({ title, meta, icon = 'ai-mark', back = '/threads', backLabel = 'All threads', status, actions, more }) {
  return <div data-conversation-chrome="">
    <Button variant="ghost" size="sm" asChild data-conversation-back="">
      <a href={'#' + back}><Icon name="left" size="sm" />{backLabel}</a>
    </Button>
    <PageHeader title={title} meta={meta} icon={icon} status={status} actions={actions} more={more} moreLabel="More conversation actions" />
  </div>
}

const starters = [
  { label: 'Prep my next meeting', prompt: 'Help me prepare for my next meeting', icon: 'calendar', hint: 'A brief before the call' },
  { label: 'Deals at risk', prompt: 'Which of my deals are at risk?', icon: 'signal', hint: 'Quiet or slipping' },
  { label: 'Today\'s priorities', prompt: 'What should I prioritize today?', icon: 'checklist', hint: 'What needs you first' },
]

export function ConversationStart({ unavailable, onPrompt }) {
  return <div data-conversation-empty="">
    <span data-conversation-mark=""><WorkspaceCharacter id="raya" size={60} animated /></span>
    <h2>What would you like to work on?</h2>
    {unavailable && <p role="status">This conversation is unavailable. Start a new one below.</p>}
    {/* Thread shell (fifth session, "pills are really bad"): the same tiles as the home page, so both empty states match. */}
    {threadShell ? <ul data-thread-starters="" data-starters-3="" aria-label="Suggested prompts">
      {starters.map(item => <li key={item.label}>
        <button type="button" onClick={() => onPrompt(item.prompt)}>
          <span data-starter-icon="" aria-hidden="true"><Icon name={item.icon} size="sm" variant="bulk" /></span>
          <span data-starter-text=""><span data-starter-label="">{item.label}</span><span data-starter-hint="">{item.hint}</span></span>
          <span data-starter-go="" aria-hidden="true"><Icon name="arrowR" size="sm" /></span>
        </button>
      </li>)}
    </ul> : <ul aria-label="Suggested prompts">
      {starters.map(item => <li key={item.label}>
        <button type="button" data-conversation-starter="" onClick={() => onPrompt(item.prompt)}>
          <Icon name={item.icon} size="sm" />{item.label}
        </button>
      </li>)}
    </ul>}
  </div>
}
