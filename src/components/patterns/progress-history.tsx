import type { ReactNode } from 'react'
import { Icon } from '@/components/icons'
import type { IconName } from '@/components/icons'

export type ProgressState = 'pending' | 'working' | 'done' | 'waiting' | 'failed' | 'paused' | 'stopped' | 'skipped'

export interface ProgressEntry {
  id: string
  label: string
  state: ProgressState
  detail?: ReactNode
  meta?: string
  dateTime?: string
}

const states: Record<ProgressState, { label: string; icon?: IconName }> = {
  pending: { label: 'Pending' },
  working: { label: 'Working' },
  done: { label: 'Done', icon: 'check' },
  waiting: { label: 'Needs you', icon: 'person' },
  failed: { label: 'Failed', icon: 'x' },
  paused: { label: 'Paused', icon: 'pause' },
  stopped: { label: 'Stopped', icon: 'stop' },
  skipped: { label: 'Skipped', icon: 'minus' },
}

interface ProgressListProps {
  entries: readonly ProgressEntry[]
  label: string
  layout: 'stepper' | 'timeline'
  current?: string
}

function ProgressList({ entries, label, layout, current }: ProgressListProps) {
  if (!entries.length) return <p data-progress-empty="">{layout === 'timeline' ? 'No activity yet' : 'No steps yet'}</p>
  return (
    <ol data-progress-history={layout} aria-label={label}>
      {entries.map(entry => {
        const state = states[entry.state]
        return (
          <li key={entry.id} data-progress-state={entry.state}
            aria-current={layout === 'stepper' && entry.id === current ? 'step' : undefined}>
            <span data-progress-node="" aria-hidden="true">
              {state.icon && <Icon name={state.icon} size="xs" variant="bold" />}
            </span>
            <div data-progress-description="">
              <div data-progress-heading=""><span>{entry.label}</span><span data-progress-label="">{state.label}</span></div>
              {entry.detail && <div data-progress-detail="">{entry.detail}</div>}
            </div>
            {entry.meta && (entry.dateTime
              ? <time data-progress-meta="" dateTime={entry.dateTime}>{entry.meta}</time>
              : <span data-progress-meta="">{entry.meta}</span>)}
          </li>
        )
      })}
    </ol>
  )
}

export interface StepperProps {
  steps: readonly ProgressEntry[]
  label?: string
  current?: string
}

export function Stepper({ steps, label = 'Steps', current }: StepperProps) {
  const currentStep = current ?? steps.find(step => step.state === 'working' || step.state === 'waiting')?.id
  return <ProgressList entries={steps} layout="stepper" label={label} current={currentStep} />
}

export interface TimelineProps {
  events: readonly ProgressEntry[]
  label?: string
}

export function Timeline({ events, label = 'Activity' }: TimelineProps) {
  return <ProgressList entries={events} layout="timeline" label={label} />
}
