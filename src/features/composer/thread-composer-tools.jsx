/* Thread composer tools (9 Dec 2026, docs/chat-first-shell-plan.md): Claude's composer, not a mode switch. One input decides.
   Left: + opens Add files, Saved prompts, Skills, a Research toggle and each connected app as a per-thread toggle, then Manage
   connectors. Right: the effort picker (Auto, Fast, Deep), mic, send or stop. Side effects still wait for approval in every mode. */
import { useState } from 'react'
import { useStore } from '../../store'
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu'
import { ChevronDown, Paperclip, Plug, Plus, ScrollText, Settings2, Telescope, Zap } from '../../components/icons'
import { FillPrompt, SavedPrompts, Skills } from '../../components/ComposerPlus'
import { placeholdersOf } from '../../data/prompts'
import './thread-composer.css'

export const EFFORTS = [
  { id: 'auto', label: 'Auto', line: 'Raya picks how deep to go' },
  { id: 'fast', label: 'Fast', line: 'Quick answers from what Raya already knows' },
  { id: 'deep', label: 'Deep', line: 'Reads more sources and checks its work' },
]

const EFFORT_KEY = 'raya:composer-effort'
export function useEffort() {
  const [effort, setRaw] = useState(() => { try { return localStorage.getItem(EFFORT_KEY) || 'auto' } catch { return 'auto' } })
  const set = id => { setRaw(id); try { localStorage.setItem(EFFORT_KEY, id) } catch { /* this visit only */ } }
  return [effort, set]
}

export function ComposerAdd({ onUpload, full, onInsert, research, onResearch, off, onToggleApp, tabIndex }) {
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
        <DropdownMenuItem onSelect={() => setOpen('prompts')}><ScrollText aria-hidden="true" />Saved prompts</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setOpen('skills')}><Zap aria-hidden="true" />Skills</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked={research} onCheckedChange={onResearch} onSelect={event => event.preventDefault()}>
          <Telescope aria-hidden="true" />Research
        </DropdownMenuCheckboxItem>
        {apps.length > 0 && <>
          <DropdownMenuSeparator />
          <DropdownMenuLabel data-tc-label="">Connectors</DropdownMenuLabel>
          {apps.map(name => <DropdownMenuCheckboxItem key={name} checked={!off.includes(name)} onCheckedChange={() => onToggleApp(name)}
            onSelect={event => event.preventDefault()}><Plug aria-hidden="true" />{name}</DropdownMenuCheckboxItem>)}
        </>}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => go('/connectors')}><Settings2 aria-hidden="true" />Manage connectors</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    {open === 'prompts' && <SavedPrompts onUse={insert} onClose={close} />}
    {open === 'skills' && !fill && <Skills onUse={skill => placeholdersOf(skill.text).length ? setFill({ id: skill.id, title: skill.title, text: skill.text }) : insert(skill.text)} onClose={close} />}
    {open === 'skills' && fill && <FillPrompt p={fill} onUse={insert} onBack={() => setFill(null)} onClose={close} />}
  </>
}

export function EffortPicker({ effort, onEffort, tabIndex }) {
  const current = EFFORTS.find(item => item.id === effort) || EFFORTS[0]
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" data-tc-effort="" aria-label={`Effort: ${current.label}`} title={current.line} tabIndex={tabIndex}>
        {current.label}<ChevronDown aria-hidden="true" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" side="top" data-tc-menu="">
      <DropdownMenuRadioGroup value={effort} onValueChange={onEffort}>
        {EFFORTS.map(item => <DropdownMenuRadioItem key={item.id} value={item.id}>
          <span data-tc-option=""><b>{item.label}</b><small>{item.line}</small></span>
        </DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
}
