import { useRef } from 'react'
import { Icon } from '@/components/icons'
import { CardShell } from '@/components/patterns/card-shell'
import { PageHeader } from '@/components/patterns/page-frames'
import { SectionToolbar } from '@/components/patterns/section-toolbar'
import { Button } from '@/components/ui/button'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { TabsContent } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { CollectionEmpty, CollectionTabs, CollectionTabSet } from '@/features/collections/collection-controls'
import { readableDoc } from '@/knowledge'
import { fmtSize } from '@/uploads'
import { rel } from '@/time'

const fileAccept = '.txt,.md,.csv,.tsv,.json,.pdf,.docx'
const SourceIcons = {
  crm: 'record', email: 'mail', calendar: 'calendar', calls: 'meet', chat: 'chat',
  prospects: 'people', social: 'globe', signals: 'signals', seamless: 'people',
}
/* Each selling fact has its own kind: an icon, a tone (field-kind colours: money green, stance amber, process blue, words teal) and
   what Raya uses it for, so an empty card still says why it matters. */
const FactKinds = {
  what: { icon: 'building', tone: 'primary', tag: 'Product', usedFor: 'Drafts, briefs and first replies' },
  competitors: { icon: 'people', tone: 'warning', tag: 'Positioning', usedFor: 'Objection replies and deal risk' },
  pricing: { icon: 'amount', tone: 'primary', tag: 'Commercials', usedFor: 'Quotes and pricing questions' },
  process: { icon: 'journey', tone: 'info', tag: 'Process', usedFor: 'Stages, next steps and forecasts' },
  samples: { icon: 'mail', tone: 'teal', tag: 'Voice', usedFor: 'The tone of every email Raya writes' },
}
const FileTones = { pdf: 'warning', docx: 'info', csv: 'primary', tsv: 'primary', json: 'teal', md: 'teal', txt: 'neutral' }
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`
const wordsIn = text => (text.trim().match(/\S+/g) || []).length

/* Small tags under a card's body: counts and kinds, never prose. */
function CardFacts({ items }) {
  const shown = items.filter(Boolean)
  if (!shown.length) return null
  return <ul data-knowledge-tags="">{shown.map(item => <li key={item.key}>
    {item.icon && <Icon name={item.icon} size="xs" />}{item.text}
  </li>)}</ul>
}

function KnowledgeFact({ definition, value, used, updatedAt, editing, draft, onEdit, onDraft, onSave, onCancel }) {
  const isFilled = !!value
  const kind = FactKinds[definition.id] || { icon: 'bookOpen', tone: 'neutral', tag: 'Fact', usedFor: '' }
  const lines = value ? value.split(/\n+/).filter(line => line.trim()).length : 0
  return <article data-knowledge-card="" data-tone={kind.tone} data-filled={isFilled || undefined}>
    <CardShell
      title={definition.label} titleElement="h2" icon={kind.icon}
      status={{ label: isFilled ? 'Added' : 'Missing', tone: isFilled ? 'success' : 'warning' }}
      facts={[{ key: 'kind', text: kind.tag }, { key: 'fresh', text: isFilled ? (updatedAt ? `Updated ${rel(updatedAt)}` : 'Saved') : 'Not added yet' }]}
      footerMeta={<span data-knowledge-usage="" data-active={used > 0 || undefined}>
        <Icon name="spark" size="xs" />{used > 0 ? `Used in ${plural(used, 'answer')} this week` : isFilled ? 'Not used this week' : 'Raya cannot use it yet'}
      </span>}
      secondaryAction={editing
        ? <Button type="button" variant="tonal" theme="neutral" size="sm" onClick={onCancel}>Cancel</Button>
        : <Button type="button" variant="tonal" theme={isFilled ? 'neutral' : 'primary'} size="sm" onClick={onEdit} aria-label={`${isFilled ? 'Edit' : 'Add'} ${definition.label}`}>
          <Icon name={isFilled ? 'edit' : 'add'} size="sm" />
          {isFilled ? 'Edit' : 'Add'}
        </Button>}
      primaryAction={editing && <Button type="button" variant="solid" size="sm" onClick={onSave}>Save</Button>}
    >
      {editing ? <Textarea aria-label={definition.label} value={draft} rows={4} onChange={event => onDraft(event.target.value)} placeholder={definition.hint} autoFocus />
        : <>
          <div data-knowledge-excerpt="" data-filled={isFilled || undefined}><p>{value || definition.hint}</p></div>
          <CardFacts items={isFilled
            ? [{ key: 'words', icon: 'bookOpen', text: plural(wordsIn(value), 'word') }, lines > 1 && { key: 'lines', text: plural(lines, 'line') }, { key: 'for', text: kind.usedFor }]
            : [{ key: 'for', text: `For ${kind.usedFor.charAt(0).toLowerCase()}${kind.usedFor.slice(1)}` }]} />
        </>}
    </CardShell>
  </article>
}

function KnowledgeFile({ file, onRemove, onRemoveTrigger }) {
  const readable = readableDoc(file)
  const ext = (file.ext || file.name.split('.').pop() || 'file').toLowerCase()
  const pages = file.pages || []
  const excerpt = (pages[0]?.text || '').trim()
  return <article data-knowledge-card="" data-tone={FileTones[ext] || 'neutral'}>
    <CardShell title={file.name} titleElement="h3" icon="file"
      status={{ label: readable ? 'Read' : "Can't read yet", tone: readable ? 'success' : 'warning' }}
      facts={[{ key: 'ext', text: ext.toUpperCase() }, { key: 'size', text: fmtSize(file.size || 0) }, { key: 'app', text: file.app || 'Uploaded' }]}
      footerMeta={<time dateTime={file.addedAt}>Added {rel(file.addedAt)}</time>}
      secondaryAction={<Button type="button" variant="tonal" theme="error" size="sm" aria-label={`Remove ${file.name}`}
        onClick={event => { onRemoveTrigger(event.currentTarget); onRemove(file.id) }}>
        <Icon name="trash" size="sm" />Remove
      </Button>}>
      <div data-knowledge-excerpt="" data-filled={!!excerpt || undefined}><p>{excerpt || file.note || 'Nothing to preview.'}</p></div>
      <CardFacts items={[
        readable && { key: 'pages', icon: 'file', text: plural(pages.length, 'part') },
        file.category && { key: 'category', text: file.category },
      ]} />
    </CardShell>
  </article>
}

function KnowledgeSource({ source, onConnect }) {
  const status = source.status
  const tone = status.tone === 'success' ? 'primary' : status.tone === 'warning' ? 'warning' : 'neutral'
  return <article data-knowledge-card="" data-tone={tone} data-compact="">
    <CardShell title={source.label} titleElement="h3" icon={SourceIcons[source.need]}
      status={{ label: status.label, tone: status.tone || 'neutral' }}
      facts={[{ key: 'description', text: source.what }]}
      footerMeta={<span data-knowledge-usage="" data-active={status.tone === 'success' || undefined}>
        <Icon name="refresh" size="xs" />{status.sync || (status.connect ? 'Raya cannot read it yet' : status.label === 'Coming soon' ? 'Not available yet' : 'Raya cannot read it yet')}
      </span>}
      secondaryAction={onConnect && <Button type="button" variant="tonal" theme={status.reconnect ? 'warning' : 'primary'} size="sm" onClick={onConnect}
        aria-label={`${status.reconnect ? 'Reconnect' : 'Connect'} ${source.label}`}>
        <Icon name="connector" size="sm" />{status.reconnect ? 'Reconnect' : 'Connect'}
      </Button>} />
  </article>
}

export function KnowledgeCollection({
  tab, onTab, facts, sources, docs, editing, draft, onEdit, onDraft, onSave, onCancel,
  fileRef, onUpload, removing, onRemove, onConfirmRemove, question, onQuestion, answers, onSearch, onConnect,
}) {
  const removeTrigger = useRef(null)
  const sectionRef = useRef(null)
  const removingFile = docs.find(file => file.id === removing)
  const tabs = [
    ...(facts ? [{ id: 'facts', text: 'Facts', icon: 'bookOpen', count: facts.filter(fact => !!fact.value).length }] : []),
    { id: 'files', text: 'Files', icon: 'file', count: docs.length },
    { id: 'sources', text: 'Sources', icon: 'connector', count: sources.filter(source => source.on).length },
  ]
  const showFiles = tab === 'files'
  const openUpload = () => fileRef.current?.click()

  return <section ref={sectionRef} data-collection="knowledge" aria-labelledby="knowledge-heading">
    <PageHeader title="Knowledge base" titleId="knowledge-heading" icon="knowledge" variant="section" primary={showFiles ? { id: 'upload', label: 'Add file', icon: 'upload', variant: 'solid', onSelect: openUpload } : undefined} more={[
      { id: 'made', label: 'Made by Raya', href: '#/knowledge?tab=made', icon: 'spark', theme: 'ai' },
    ]} moreLabel="More knowledge actions" />
    <input ref={fileRef} type="file" multiple hidden accept={fileAccept} onChange={event => { onUpload(event.target.files); event.target.value = '' }} />
    <CollectionTabSet value={tab} onValueChange={onTab} activationMode="manual">
      <CollectionTabs items={tabs} value={tab} label="Knowledge sections" />
      <div data-knowledge-search-zone="">
        <form data-knowledge-toolbar="" onSubmit={event => { event.preventDefault(); onSearch() }}>
          <SectionToolbar search={{ label: facts ? 'Search facts and files' : 'Search files', value: question, onChange: onQuestion }}
            actions={<Button type="submit" variant="tonal" theme="neutral" disabled={!question.trim()}><Icon name="search" size="sm" />Ask your knowledge</Button>} />
        </form>
        <div aria-live="polite">
          {answers && (answers.length ? <section data-knowledge-results="" aria-labelledby="knowledge-results-title">
            <h2 id="knowledge-results-title">Search results</h2>
            {answers.map((answer, index) => <article key={`${answer.id}-${index}`}>
              <h3><Icon name="file" size="sm" variant="bold" />{answer.from}</h3>
              <p>{answer.text}</p>
            </article>)}
          </section> : <p data-knowledge-no-results="">No matching {facts ? 'facts or files' : 'files'}.</p>)}
        </div>
      </div>
      {facts && <TabsContent value="facts" data-collection-body="">
        <div data-collection-grid="" data-knowledge-grid="" data-knowledge-facts="">
          {facts.map(({ definition, value, used, updatedAt }) => <KnowledgeFact key={definition.id} definition={definition} value={value} used={used} updatedAt={updatedAt}
            editing={editing === definition.id} draft={draft} onDraft={onDraft}
            onEdit={() => onEdit(definition.id, value)} onSave={() => onSave(definition.id)} onCancel={onCancel} />)}
        </div>
      </TabsContent>}
      <TabsContent value="files" data-collection-body="">
        {docs.length ? <div data-collection-grid="" data-knowledge-grid="">
          {docs.map(file => <KnowledgeFile key={file.id} file={file} onRemove={onRemove} onRemoveTrigger={element => { removeTrigger.current = element }} />)}
        </div> : <CollectionEmpty icon="file" title="No files added" detail="Upload pricing, playbooks, or other sales reference material." />}
      </TabsContent>
      <TabsContent value="sources" data-collection-body="">
        <div data-collection-grid="" data-knowledge-grid="" data-knowledge-sources="">
          {sources.map(source => <KnowledgeSource key={source.need} source={source}
            onConnect={source.status.connect ? event => onConnect(source, event.currentTarget) : undefined} />)}
        </div>
      </TabsContent>
    </CollectionTabSet>
    <AlertDialog open={!!removingFile} onOpenChange={open => { if (!open) onRemove(null) }}>
      <AlertDialogContent onCloseAutoFocus={event => {
        event.preventDefault()
        const target = removeTrigger.current?.isConnected ? removeTrigger.current : sectionRef.current?.querySelector('[data-page-frame="header-actions"] button[data-tone="primary"]')
        target?.focus()
      }}>
        <AlertDialogHeader>
          <AlertDialogMedia><Icon name="trash" size="md" variant="bold" /></AlertDialogMedia>
          <AlertDialogTitle>Remove file?</AlertDialogTitle>
        </AlertDialogHeader>
        <div data-slot="dialog-body" className="raya-overlay-body">
          <AlertDialogDescription>{removingFile?.name} will be removed from the knowledge base and the Autofill index.</AlertDialogDescription>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep file</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => onConfirmRemove(removingFile)}>Remove</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>
}
