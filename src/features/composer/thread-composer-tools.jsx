/* Thread composer tools (9 Dec 2026, docs/chat-first-shell-plan.md): Claude's composer, not a mode switch. One input decides.
   Left: + opens Add files, Saved prompts, Skills, a Research toggle and each connected app as a per-thread toggle, then Manage
   connectors. Right: mic, send or stop. No mode or effort picker: one input, Raya decides how deep to go (9 Dec 2026). */
import { useState } from 'react'
import { useStore } from '../../store'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu'
import { Switch } from '../../components/ui/switch'
import { Logo } from '../../components/ui'
import { Icon as RayaIcon } from '../../components/icons'
import { FileUp, Paperclip, Plus, ScrollText, Settings2, Telescope, Zap } from '../../components/icons'
import { FillPrompt, SavedPrompts, Skills } from '../../components/ComposerPlus'
import { placeholdersOf } from '../../data/prompts'
import './thread-composer.css'

const IMPORT_WHAT = [['deals', 'deal'], ['companies', 'building'], ['people', 'people']]
function ToggleRow({ icon, label, checked, onToggle }) {
  return <DropdownMenuItem data-tc-toggle="" role="menuitemcheckbox" aria-checked={checked} onSelect={event => { event.preventDefault(); onToggle() }}>
    {icon}<span data-tc-toggle-label="">{label}</span>
    <Switch size="sm" checked={checked} tabIndex={-1} aria-hidden="true" data-tc-switch="" />
  </DropdownMenuItem>
}

export function ComposerAdd({ onUpload, full, onInsert, onSendNow, research, onResearch, off, onToggleApp, tabIndex }) {
  const { state, go } = useStore()
  const [open, setOpen] = useState(null)
  const [fill, setFill] = useState(null)
  const apps = Object.keys(state.conn || {}).filter(name => state.conn[name]).sort()
  const close = () => { setOpen(null); setFill(null) }
  const insert = text => { close(); onInsert(text) }
  return <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-tc-button="" aria-label="Add files, prompts and connectors" title="Add files, prompts and connectors" tabIndex={tabIndex}>
          <Plus aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" data-tc-menu="">
        <DropdownMenuItem disabled={full} onSelect={onUpload}><Paperclip aria-hidden="true" />{full ? 'Add files (5 max)' : 'Add files'}</DropdownMenuItem>
        {/* Import a list = the app's Import (#/import): deals, companies or people, from a CSV/XLSX file, pasted rows or another CRM
            (read only). The submenu picks WHAT to import and sends it at once; Raya answers with the import card, which holds the
            sources (upload, paste, CRM), the column mapping and Undo. Fifth session, client: send, don't just fill the box. */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger><FileUp aria-hidden="true" />Import a list</DropdownMenuSubTrigger>
          <DropdownMenuSubContent data-tc-menu="">
            {IMPORT_WHAT.map(([what, icon]) => <DropdownMenuItem key={what} onSelect={() => (onSendNow || onInsert)?.(`Import a list of ${what}`)}>
              <RayaIcon name={icon} size="sm" />{what[0].toUpperCase() + what.slice(1)}</DropdownMenuItem>)}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onSelect={() => setOpen('prompts')}><ScrollText aria-hidden="true" />Saved prompts</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setOpen('skills')}><Zap aria-hidden="true" />Skills</DropdownMenuItem>
        <DropdownMenuSeparator />
        {/* Toggles read like Claude's and Codex's plugin lists: icon or real logo, name, a switch on the right. The menu stays open. */}
        <ToggleRow icon={<Telescope aria-hidden="true" />} label="Research" checked={!!research} onToggle={() => onResearch(!research)} />
        {/* Up to 3 connectors list inline; more fold into a Connectors submenu (count, then the same switch rows), like Claude. */}
        {apps.length > 0 && apps.length <= 3 && <>
          <DropdownMenuSeparator />
          <DropdownMenuLabel data-tc-label="">Connectors in this thread</DropdownMenuLabel>
          {apps.map(name => <ToggleRow key={name} icon={<Logo name={name} size={16} />} label={name} checked={!off.includes(name)} onToggle={() => onToggleApp(name)} />)}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => go('/connectors')}><Settings2 aria-hidden="true" />Manage connectors</DropdownMenuItem>
        </>}
        {apps.length > 3 && <DropdownMenuSub>
          <DropdownMenuSubTrigger><Settings2 aria-hidden="true" /><span data-tc-toggle-label="">Connectors</span>
            <small data-tc-count="">{apps.length - apps.filter(a => off.includes(a)).length} on</small></DropdownMenuSubTrigger>
          <DropdownMenuSubContent data-tc-menu="">
            {apps.map(name => <ToggleRow key={name} icon={<Logo name={name} size={16} />} label={name} checked={!off.includes(name)} onToggle={() => onToggleApp(name)} />)}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => go('/connectors')}><Settings2 aria-hidden="true" />Manage connectors</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>}
        {!apps.length && <><DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => go('/connectors')}><Settings2 aria-hidden="true" />Connect an app</DropdownMenuItem></>}
      </DropdownMenuContent>
    </DropdownMenu>
    {open === 'prompts' && <SavedPrompts onUse={insert} onClose={close} />}
    {open === 'skills' && !fill && <Skills onUse={skill => placeholdersOf(skill.text).length ? setFill({ id: skill.id, title: skill.title, text: skill.text }) : insert(skill.text)} onClose={close} />}
    {open === 'skills' && fill && <FillPrompt p={fill} onUse={insert} onBack={() => setFill(null)} onClose={close} />}
  </>
}
