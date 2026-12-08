import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { newId } from '@/data/crmViews'
import { fmtDate } from '@/time'
import { useUnsavedChanges } from '@/lib/unsaved'
import { Icon } from '@/components/icons'
import { ConfirmDialog } from '@/components/patterns/page-frames'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetNavHeader } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import type { DealFile, DealMail, DealMeeting, DealPerson } from './model'

interface OverlayProps {
  title: string
  description: ReactNode
  onClose: () => void
  onRestore?: () => void
  onBack?: () => void
  children: ReactNode
  footer?: ReactNode
  narrow?: boolean
}

export function DealOverlay({ title, description, onClose, onRestore, onBack, children, footer, narrow }: OverlayProps) {
  return <Sheet open onOpenChange={open => { if (!open) onClose() }}>
    <SheetContent data-deal-overlay="" data-deal-overlay-narrow={narrow || undefined} showCloseButton={false}
      onCloseAutoFocus={event => {
        if (onRestore) { event.preventDefault(); onRestore() }
      }}>
      <SheetNavHeader onBack={onBack || onClose} backLabel={onBack ? 'Back to email' : 'Close'} title={title} description={description} />
      <SheetBody>{children}</SheetBody>
      {footer && <SheetFooter>{footer}</SheetFooter>}
    </SheetContent>
  </Sheet>
}

export function EmailThread({ thread, onReply, onClose, onRestore, canReply }: {
  thread: DealMail
  onReply: () => void
  onClose: () => void
  onRestore: () => void
  canReply: boolean
}) {
  return <DealOverlay title={thread.subject} description={fmtDate(thread.at.slice(0, 10))}
    onClose={onClose} onRestore={onRestore} footer={canReply && <Button type="button" variant="tonal" onClick={onReply}>
      <Icon name="reply" size="sm" />Reply
    </Button>}>
    <article data-deal-part="email-message">
      <dl data-deal-part="sheet-details">
        <dt>From</dt><dd>{thread.from} <span data-deal-part="subtle">{thread.email}</span></dd>
        <dt>To</dt><dd>{thread.to}</dd>
      </dl>
      <p data-deal-part="message-body">{thread.body}</p>
      {thread.system && <p data-deal-part="subtle">Automated email</p>}
    </article>
  </DealOverlay>
}

export interface DealDraft {
  id: string
  person: DealPerson
  subject: string
  body: string
}

export function DealCompose({ people, personId, reply, onSave, onClose, onRestore }: {
  people: readonly DealPerson[]
  personId?: string
  reply?: DealMail
  onSave: (draft: DealDraft) => void
  onClose: () => void
  onRestore: () => void
}) {
  const formId = useId()
  const [to, setTo] = useState(personId ?? people[0]?.Id ?? '')
  const initialSubject = reply ? 'Re: ' + reply.subject.replace(/^re:\s*/i, '') : ''
  const [subject, setSubject] = useState(initialSubject)
  const [body, setBody] = useState('')
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const saved = useRef(false)
  const subjectInput = useRef<HTMLInputElement>(null)
  const messageInput = useRef<HTMLTextAreaElement>(null)
  const person = people.find(recipient => recipient.Id === to)
  const valid = Boolean(person && subject.trim() && body.trim())

  function save() {
    if (!person || !valid || saved.current) return false
    saved.current = true
    onSave({ id: newId('drf'), person, subject: subject.trim(), body: body.trim() })
    return true
  }

  const dirty = () => !saved.current && (subject !== initialSubject || body.length > 0)
  const discard = () => { saved.current = true; setSubject(initialSubject); setBody('') }
  const requestClose = () => {
    if (dirty()) setConfirmDiscard(true)
    else onClose()
  }
  useUnsavedChanges(formId, {
    scope: 'overlay:deal-email',
    label: 'Email draft',
    dirty,
    discard,
    invalidFields: valid ? 0 : 1,
    save,
  })

  useEffect(() => {
    const frame = requestAnimationFrame(() => (reply ? messageInput.current : subjectInput.current)?.focus())
    return () => cancelAnimationFrame(frame)
  }, [reply])

  return <><DealOverlay title={reply ? 'Reply to email' : 'New email'} description="Saved drafts wait in Inbox."
    onClose={requestClose} onRestore={onRestore} onBack={reply ? requestClose : undefined} narrow
    footer={<>
      <Button type="button" variant="tonal" theme="neutral" onClick={requestClose}>Cancel</Button>
      <Button type="submit" form={formId} variant="tonal" disabled={!valid}>Save draft</Button>
    </>}>
    {people.length > 0 ? <form id={formId} data-deal-part="email-form" onSubmit={event => {
      event.preventDefault()
      if (save()) onClose()
    }}>
      <div data-deal-part="email-field">
        <label htmlFor={formId + '-to'}>To</label>
        {reply && person ? <p id={formId + '-to'}>{person.Name} <span data-deal-part="subtle">{person.Email}</span></p>
          : <Select value={to} onValueChange={setTo}>
            <SelectTrigger id={formId + '-to'}><SelectValue placeholder="Select a recipient" /></SelectTrigger>
            <SelectContent>{people.map(recipient => <SelectItem key={recipient.Id} value={recipient.Id}>
              {recipient.Name} · {recipient.Email}
            </SelectItem>)}</SelectContent>
          </Select>}
      </div>
      <div data-deal-part="email-field">
        <label htmlFor={formId + '-subject'}>Subject</label>
        <Input id={formId + '-subject'} ref={subjectInput} value={subject} onChange={event => setSubject(event.target.value)} required />
      </div>
      <div data-deal-part="email-field">
        <label htmlFor={formId + '-message'}>Message</label>
        <Textarea id={formId + '-message'} ref={messageInput} value={body} onChange={event => setBody(event.target.value)} required rows={7} />
      </div>
    </form> : <p>No contacts have an email address on this deal.</p>}
  </DealOverlay>
    <ConfirmDialog open={confirmDiscard} onOpenChange={setConfirmDiscard} title="Discard the draft?"
      description="Your unsaved email changes will be lost." tone="error"
      primary={{ label: 'Discard draft', onSelect: () => { discard(); onClose() } }}
      secondary={{ label: 'Keep editing' }} returnFocusRef={messageInput} />
  </>
}

export function FilePreview({ file, local, onClose, onRestore }: {
  file: DealFile
  local?: File
  onClose: () => void
  onRestore: () => void
}) {
  const [previewUrl, setPreviewUrl] = useState('')
  const [localText, setLocalText] = useState<string | null>(null)
  useEffect(() => {
    let current = true
    const blob = local ?? (file.text != null ? new Blob([file.text], { type: 'text/plain' }) : null)
    const url = blob ? URL.createObjectURL(blob) : ''
    setPreviewUrl(url)
    setLocalText(null)
    if (local?.type.startsWith('text/')) {
      void local.slice(0, 96_000).text().then(value => { if (current) setLocalText(value) }).catch(() => {})
    }
    return () => { current = false; if (url) URL.revokeObjectURL(url) }
  }, [file.text, local])

  const preview = file.text?.startsWith(file.name + '\n') ? file.text.slice(file.name.length).trimStart() : file.text ?? localText
  const image = Boolean(local && /^(image\/(?:png|jpeg|webp|gif|avif))$/.test(local.type))
  return <DealOverlay title={file.name} description={[file.kind, file.by, fmtDate(file.at.slice(0, 10))].filter(Boolean).join(' · ')}
    onClose={onClose} onRestore={onRestore}
    footer={previewUrl && <Button asChild variant="tonal">
      <a href={previewUrl} download={local ? file.name : file.name + '.txt'}><Icon name="download" size="sm" />
        {local ? 'Download file' : 'Download text'}
      </a>
    </Button>}>
    {image && previewUrl ? <img src={previewUrl} alt={file.name} data-deal-part="file-image" />
      : preview != null ? <pre data-deal-part="file-text">{preview}</pre>
      : <div data-deal-part="file-metadata">
        <Icon name="file" variant="bold" />
        <p>{local ? 'Preview is unavailable for this file type.' : 'This record has the file details. No preview is available.'}</p>
        {file.size != null && <span data-deal-part="subtle">{formatSize(file.size)}</span>}
      </div>}
  </DealOverlay>
}

export function MeetingPreview({ meeting, onClose, onRestore }: {
  meeting: DealMeeting
  onClose: () => void
  onRestore: () => void
}) {
  return <DealOverlay title={meeting.title} description={fmtDate(meeting.at.slice(0, 10))}
    onClose={onClose} onRestore={onRestore} footer={<Button variant="tonal" asChild>
      <a href={'#/meetings/' + meeting.id}>Open full page<Icon name="arrowR" size="sm" /></a>
    </Button>}>
    <dl data-deal-part="sheet-details">
      <dt>When</dt><dd><time dateTime={meeting.at}>{new Intl.DateTimeFormat('en-IN', { timeStyle: 'short' }).format(new Date(meeting.at))}</time></dd>
      <dt>Duration</dt><dd>{meeting.min} minutes</dd>
    </dl>
  </DealOverlay>
}

export function formatSize(bytes: number) {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1_000))} KB`
}
