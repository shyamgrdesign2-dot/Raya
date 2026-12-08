import type { ComponentType, ReactNode } from 'react'
import { fieldOf, getPath, historyOf, recordOf } from '@/crm'
import { updatesOf } from '@/components/Suggestion'
import { EMAIL_MESSAGES } from '@/data'
import { emailsOf, filesOf as recordFiles, localRecord, meetingsOf } from '@/data/crmViews'
import { fileText, libraryOf, typeOf } from '@/data/files'
import type { RayaNavigation } from '@/app/router/hash-router'

export type PilotState = Record<string, unknown> & {
  user?: { Id?: string; Name?: string; Email?: string }
}

export interface DealRecord {
  Id: string
  Name: string
  AccountId?: string | null
  StageName?: string
  OwnerId?: string | null
  Amount?: number | null
  CloseDate?: string | null
  NextStep?: string
  contactRoles?: Array<{ ContactId: string }>
  activity?: Array<{ Id: string; TaskSubtype?: string; IsClosed?: boolean }>
}

export type EditField = (field: NonNullable<ReturnType<typeof fieldOf>>, value: string | number | null) => boolean | void
export interface EmbeddedHeaderActions {
  editField: EditField
  trashed: boolean
  trashOne: () => void
  restore: () => void
}

export interface EmbeddedDealRecord {
  tab: string
  rail: 'activity' | 'details' | 'none'
  renderHeader: (actions: EmbeddedHeaderActions) => ReactNode
  renderTab?: () => ReactNode
  onOpenPerson: (id: string) => void
  onOpenRelated: (object: string, id: string) => void
  onOpenMeeting: (id: string) => void
}

export interface DealRecordPilotProps {
  id: string
  tab?: string
  navigation?: Pick<RayaNavigation, 'replace' | 'back'>
  legacy: ComponentType<{ slug: 'deals'; id: string; embedded: EmbeddedDealRecord }>
}

export interface DealMail {
  id: string
  subject: string
  from: string
  email: string
  to: string
  snippet: string
  body: string
  at: string
  system?: boolean
  people: readonly string[]
}

export interface DealFile {
  id: string
  name: string
  at: string
  by: string
  kind?: string
  size?: number
  text?: string
}

export interface DealPerson {
  Id: string
  Name: string
  Email?: string
  AccountId?: string | null
}

export type DealMeeting = NonNullable<ReturnType<typeof meetingsOf>[number]>
type ExistingRecordFile = { id: string; name: string; at: string; by: string; size: number }

export function lookupDeal(state: PilotState, id: string): DealRecord | null {
  return localRecord('deal', id) || recordOf(state, 'deal', id)
}

export function dealEmails(deal: DealRecord): DealMail[] {
  return emailsOf('deal', deal).map(email => {
    const original = EMAIL_MESSAGES.find(candidate => candidate.RelatedToId === deal.Id
      && candidate.FromAddress === email.email && candidate.TextBody.includes(email.snippet))
    return {
      ...email,
      body: original?.TextBody ?? email.snippet,
      to: original?.ToAddress ?? email.to,
      at: original?.MessageDate ?? email.at,
    }
  })
}

export function dealFiles(state: PilotState, deal: DealRecord, local: Parameters<typeof recordFiles>[2]): DealFile[] {
  const existing = (recordFiles('deal', deal, local) as ExistingRecordFile[]).map(file => ({ ...file, kind: 'Attachment' }))
  const linked = libraryOf(state).filter(file => file.whatId === deal.Id || (deal.AccountId && file.whatId === deal.AccountId))
    .map(file => ({ id: file.id, name: file.title, at: file.createdAt, by: file.by, kind: typeOf(file.type).label, text: fileText(file) }))
  return [...existing, ...linked]
}

export function fieldEvidence(state: PilotState, deal: DealRecord, field: string) {
  const scope = { object: 'deal', recordId: deal.Id }
  const pending = updatesOf(state, { ...scope, status: 'pending' }).find(entry => entry.f?.key === field)
  const history = historyOf(state, 'deal', deal.Id).find((entry: { field: string; at: string }) => entry.field === field)
  const current = getPath(deal, field)
  const applied = updatesOf(state, { ...scope, status: 'done' }).find(entry =>
    entry.status === 'applied' && entry.f?.key === field && (entry.appliedValue ?? entry.value) === current,
  )
  return { pending, history, applied }
}

export type DealPeek =
  | { kind: 'compose' }
  | { kind: 'email'; id: string; reply: boolean }
  | { kind: 'file' | 'person' | 'company' | 'meeting'; id: string }

export function parseDealPeek(value?: string): DealPeek | null {
  if (value === 'compose') return { kind: 'compose' }
  const match = /^(email|file|person|company|meeting):([\w.-]+)(~reply)?$/.exec(value ?? '')
  if (!match) return null
  const [, kind, id, reply] = match
  if (kind === 'email') return { kind, id, reply: Boolean(reply) }
  if (reply) return null
  if (kind === 'file' || kind === 'person' || kind === 'company' || kind === 'meeting') return { kind, id }
  return null
}
