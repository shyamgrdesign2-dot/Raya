import { useCallback, useEffect, useRef, useState } from 'react'
import { settingDetails, settingsGroupsFor } from '@/components/SettingsNav'
import { Icon } from '@/components/icons'
import { PageHeader } from '@/components/patterns/page-frames'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useStore } from '@/store'
import { DraftContext } from './settings-controls'

function SettingsSaveBar({ forms, root }) {
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const save = async () => {
    if (savingRef.current) return
    if (forms.some(form => !form.current.ok)) {
      root.current?.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    savingRef.current = true
    setSaving(true)
    try {
      for (const form of forms) {
        if (await form.current.save() === false) break
      }
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }
  useEffect(() => {
    const shortcut = event => {
      if ((!event.metaKey && !event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 's') return
      if (!root.current?.contains(document.activeElement)) return
      event.preventDefault()
      void save()
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  })
  return <aside data-settings-save="" aria-label="Save changes">
    <span><Icon name="edit" size="sm" variant="bulk" />Unsaved changes</span>
    <div>
      <Button type="button" variant="ghost" size="sm" onClick={() => forms.forEach(form => form.current.discard())}>Discard</Button>
      <Button type="button" size="sm" disabled={saving} onClick={save}>Save</Button>
    </div>
  </aside>
}

export function SettingsDirectory({ onSelect, embedded = false, inputRef, search, onSearch }) {
  const { state, go } = useStore()
  const [localSearch, setLocalSearch] = useState('')
  const query = search ?? localSearch
  const setQuery = onSearch || setLocalSearch
  const Heading = embedded ? 'h3' : 'h2'
  const needle = query.trim().toLowerCase()
  const groups = settingsGroupsFor(state)
    .map(group => ({ ...group, items: group.items.filter(item =>
      `${group.label} ${item.label} ${item.description} ${item.terms}`.toLowerCase().includes(needle)) }))
    .filter(group => group.items.length)
  return <div data-settings-directory="">
    <label data-settings-search="">
      <Icon name="search" size="sm" />
      <Input ref={inputRef} aria-label="Search settings" type="search" placeholder="Search settings" value={query} onChange={event => setQuery(event.target.value)} />
    </label>
    {groups.map(group => <section key={group.label} aria-label={group.label} data-settings-group="">
      <Heading>{group.label}</Heading>
      <ul>
        {group.items.map(item => <li key={item.id}>
          <a href={'#' + item.href} onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            if (onSelect) onSelect(item.id)
            else go(item.href)
          }}>
            <span data-settings-tile=""><Icon name={item.icon} size="sm" variant="bulk" /></span>
            <span data-settings-directory-label="">
              <strong>{item.label}</strong>
              <span>{embedded ? item.value || item.description : item.description}</span>
            </span>
            {item.attention && <span data-settings-attention="" role="img" aria-label="Needs attention" />}
            {item.value && !embedded && <span data-settings-current-value="">{item.value}</span>}
            <Icon name="right" size="sm" />
          </a>
        </li>)}
      </ul>
    </section>)}
    {!groups.length && <p data-settings-empty="" role="status">No settings match your search.</p>}
  </div>
}

export function SettingsFrame({ section, embedded, children, primary, actions }) {
  const { go } = useStore()
  const root = useRef(null)
  const [forms, setForms] = useState(() => new Map())
  const register = useCallback((id, ref) => {
    setForms(previous => new Map(previous).set(id, ref))
    return () => setForms(previous => {
      if (previous.get(id) !== ref) return previous
      const next = new Map(previous)
      next.delete(id)
      return next
    })
  }, [])
  const info = section ? settingDetails(section) : null
  return <div ref={root} data-settings-page="" data-settings-route={section || 'index'} data-settings-embedded={embedded || undefined}>
    {!embedded && info && <div data-settings-index-link="">
      <Button asChild variant="ghost" size="sm"><a href="#/settings" onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        go('/settings')
      }}><Icon name="left" size="sm" />All settings</a></Button>
    </div>}
    <PageHeader title={info?.label || 'Settings'} titleElement={embedded ? 'h3' : 'h1'} icon={embedded ? undefined : 'gear'} variant={embedded ? 'page' : 'section'}
      meta={info?.description || 'Manage your workspace and account.'} primary={primary} actions={actions} />
    <DraftContext.Provider value={{ register, embedded }}>
      <div data-settings-content="">
        {info ? children : <SettingsDirectory />}
      </div>
      {!!forms.size && <SettingsSaveBar forms={Array.from(forms.values())} root={root} />}
    </DraftContext.Provider>
  </div>
}
