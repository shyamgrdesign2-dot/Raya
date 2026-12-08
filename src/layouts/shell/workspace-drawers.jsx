import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetBody, SheetContent, SheetNavHeader } from '@/components/ui/sheet'
import { useStore } from '@/store'
import { groupsFor, pathOf, settingDetails, TITLE } from '@/components/SettingsNav'
import LegacyIcon from '@/icons'
import { Connectors } from '@/pages/Workspace'
import { Settings } from '@/pages/Settings'
import { SettingsDirectory } from '@/features/settings-wave/settings'
import { modernSettings } from '@/features/settings-wave/settings-controls'
import { SetupChecklist } from '@/features/first-run-wave'
import { onboardingGuideOf } from '@/features/first-run-wave/model'

function SettingsDrawer({ onGuard, selected, onSelect }) {
  const { state, route, go } = useStore()
  const [search, setSearch] = useState('')
  const searchInput = useRef(null)
  const detail = useRef(null)
  useEffect(() => {
    const target = selected ? detail.current : searchInput.current
    target?.focus({ preventScroll: true })
  }, [selected])
  const needle = search.trim().toLowerCase()
  const groups = groupsFor(state).map(group => ({
    ...group,
    items: group.items.filter(([, , label, terms]) => `${label} ${terms}`.toLowerCase().includes(needle)),
  })).filter(group => group.items.length)
  const pick = id => {
    if (route.parts[0] === 'settings') {
      go(pathOf(id))
      return
    }
    onGuard(() => onSelect(id))
  }

  if (modernSettings) return selected ? <div data-drawer-settings-detail="">
    <div data-settings-drawer-actions="">
      <Button type="button" size="sm" variant="ghost" onClick={() => onGuard(() => onSelect(null))}>
        <Icon name="left" size="sm" />All settings
      </Button>
    </div>
    <div ref={detail} tabIndex={-1} role="group" data-settings-drawer-focus="" aria-label={settingDetails(selected).label}>
      <Settings key={selected} section={selected} embedded />
    </div>
  </div> : <div data-settings-drawer-index="">
    <SettingsDirectory embedded inputRef={searchInput} search={search} onSearch={setSearch} onSelect={pick} />
  </div>

  if (selected) return <div data-drawer-settings-detail="">
    <Button type="button" size="sm" variant="ghost" onClick={() => onGuard(() => onSelect(null))}>
      <Icon name="left" size="sm" />All settings
    </Button>
    <div ref={detail} tabIndex={-1} role="group" aria-label={TITLE[selected]}>
      <Settings key={selected} section={selected} embedded onSectionChange={pick} />
    </div>
  </div>

  return <>
    <div data-drawer-search="">
      <Icon name="search" size="sm" />
      <Input ref={searchInput} type="search" aria-label="Search settings" placeholder="Search settings" value={search} onChange={event => setSearch(event.target.value)} />
    </div>
    {groups.length ? groups.map(group => <section key={group.group} data-drawer-settings-group="" aria-label={group.group}>
      <h3>{group.group}</h3>
      <ul>
        {group.items.map(([id, icon, label]) => <li key={id}>
          <button type="button" onClick={() => pick(id)}>
            <span data-drawer-setting-icon=""><LegacyIcon name={icon} /></span>
            <span>{label}</span><Icon name="right" size="sm" />
          </button>
        </li>)}
      </ul>
    </section>) : <p data-drawer-empty="">No matching settings.</p>}
  </>
}

/* Settings section, stacked on the Settings drawer (8 Dec 2026, HMS reference drawers): same header pattern, back returns to the
   index underneath. */
function SettingsSectionDrawer({ id, onBack, direct = false }) {
  const details = settingDetails(id)
  const body = useRef(null)
  return <Sheet open onOpenChange={open => { if (!open) onBack() }}>
    <SheetContent data-settings-layer={direct ? 'direct' : 'detail'} showCloseButton={false}
      onOpenAutoFocus={event => { event.preventDefault(); body.current?.focus({ preventScroll: true }) }}>
      <SheetNavHeader onBack={onBack} backLabel={direct ? 'Close' : 'Back to all settings'} icon={details.icon} title={details.label}
        description={details.description || undefined} />
      <SheetBody>
        <div ref={body} tabIndex={-1} role="group" data-settings-drawer-focus="" aria-label={details.label}>
          <Settings key={id} section={id} embedded />
        </div>
      </SheetBody>
    </SheetContent>
  </Sheet>
}

/* Set up Raya (8 Dec 2026, user): a drawer over the current page, with the same back-chevron header, never a page with no way back. */
function SetupDrawer({ onClose }) {
  const { state, go } = useStore()
  const { done, total } = onboardingGuideOf(state)
  return <Sheet open onOpenChange={open => { if (!open) onClose() }}>
    <SheetContent data-workspace-drawer="setup" showCloseButton={false}>
      <SheetNavHeader onBack={onClose} backLabel="Close setup" title="Set up Raya" description={`${done} of ${total} done`}
        actions={<Button variant="ghost" type="button" onClick={() => { onClose(); go('/settings/support?here=%2Fhome') }}><Icon name="help" size="sm" />Get help</Button>} />
      <SheetBody><SetupChecklist embedded onClose={onClose} /></SheetBody>
    </SheetContent>
  </Sheet>
}

export default function WorkspaceDrawers(props) {
  return props.kind === 'setup' ? <SetupDrawer onClose={props.onClose} /> : <UtilityDrawers {...props} />
}

function UtilityDrawers({ kind, triggerRef, onClose, onGuard, connectOpen, section = null, onSection }) {
  const [ownSection, setOwnSection] = useState(null)
  const selected = onSection ? section : ownSection
  const setSelected = onSection || setOwnSection
  const lastFocus = useRef(null)
  const focusedControl = useRef(null)
  const wasConnecting = useRef(connectOpen)
  const connectors = kind === 'connectors'
  const stacked = !connectors && modernSettings
  // Opened straight at a section (a link such as Plans and billing in the profile menu, 8 Dec 2026): show only that section's
  // drawer; back closes it, with no Settings index underneath.
  const direct = useRef(stacked && Boolean(section)).current
  useEffect(() => {
    if (connectors && wasConnecting.current && !connectOpen) {
      const control = focusedControl.current
      requestAnimationFrame(() => {
        const opener = control?.isConnected ? control : document.querySelector('[data-workspace-drawer="connectors"] input[aria-label="Search tools"]')
        opener?.focus({ preventScroll: true })
      })
    }
    wasConnecting.current = connectOpen
  }, [connectOpen, connectors])
  if (direct) return <SettingsSectionDrawer id={section} direct onBack={onClose} />
  return <>
    <Sheet open onOpenChange={open => { if (!open) onClose() }}>
      <SheetContent id="workspace-utility-drawer" data-workspace-drawer={kind} showCloseButton={false}
        data-covered={stacked && selected ? '' : undefined}
        onInteractOutside={event => {
          // Only a click on the scrim closes the drawer; clicks inside nested dialogs (connect flow) never do.
          event.preventDefault()
          if (event.target instanceof Element && event.target.closest('[data-slot="sheet-overlay"]') && !selected) onClose()
        }}
        onFocusCapture={event => {
          if (event.currentTarget.contains(event.target)) focusedControl.current = event.target
        }}
        onEscapeKeyDown={event => {
          if (document.querySelector('.overlay [role="dialog"], [role="alertdialog"]')) event.preventDefault()
        }}
        onOpenAutoFocus={() => { lastFocus.current = triggerRef.current }}
        onCloseAutoFocus={event => {
          event.preventDefault()
          const trigger = lastFocus.current
          if (trigger?.isConnected && document.activeElement === document.body) trigger.focus({ preventScroll: true })
        }}>
        <SheetNavHeader onBack={onClose} backLabel={connectors ? 'Close connectors' : 'Close settings'}
          icon={connectors ? 'connector' : 'gear'} title={connectors ? 'Connectors' : 'Settings'}
          description={connectors ? 'Find and manage connected apps. Raya reads them and you approve every change.' : 'Manage your workspace and account.'} />
        <SheetBody>
          {connectors ? <Connectors embedded />
            : stacked ? <SettingsIndex onSelect={id => onGuard(() => setSelected(id))} />
            : <SettingsDrawer onGuard={onGuard} selected={selected} onSelect={setSelected} />}
        </SheetBody>
      </SheetContent>
    </Sheet>
    {stacked && selected && <SettingsSectionDrawer key={selected} id={selected} onBack={() => onGuard(() => setSelected(null))} />}
  </>
}

function SettingsIndex({ onSelect }) {
  const [search, setSearch] = useState('')
  const searchInput = useRef(null)
  return <div data-settings-drawer-index="">
    <SettingsDirectory embedded inputRef={searchInput} search={search} onSearch={setSearch} onSelect={onSelect} />
  </div>
}
