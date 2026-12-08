import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogBody, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { AgentCharacter } from './character'
import { normalizeCharacterLook, saveCharacterLook, useCharacterLook, useCharacterScope } from './appearance'
import type { CharacterLook } from './appearance'
import { accessoryChoices, characterExpressions, characterEyeColor, characterFor, characterPresets, characterStates } from './presets'
import type { CharacterAccessories, CharacterStateId } from './presets'
import './studio.css'

const colorTargets = [
  { id: 'color', name: 'Body', label: 'Character color' },
  { id: 'eyeColor', name: 'Eyes', label: 'Eye color' },
] as const

type ColorTarget = typeof colorTargets[number]['id']
type Look = CharacterLook & { accessories: CharacterAccessories }
type SavedLook = Look & { name: string }
type Looks = Record<string, SavedLook[]>

function normalizeColor(value: unknown) {
  return typeof value === 'string' && /^#?[0-9a-f]{6}$/i.test(value.trim())
    ? '#' + value.trim().replace(/^#/, '').toLowerCase()
    : undefined
}

const motionGroups = [
  { label: 'Presence', states: ['idle', 'thinking', 'writing', 'sleeping'] },
  { label: 'Reactions', states: ['wink', 'wide', 'alert', 'notification', 'exclaim'] },
  { label: 'Transforms', states: ['egg', 'hexagon', 'play', 'orbit', 'burst', 'comet'] },
] as const satisfies readonly { label: string; states: readonly CharacterStateId[] }[]

function readLooks(key: string): Looks {
  try {
    const source = JSON.parse(localStorage.getItem(key) ?? '{}')
    return Object.fromEntries(Object.entries(source).flatMap(([id, candidates]) => {
      if (!Array.isArray(candidates)) return []
      const accepted = candidates.flatMap(candidate => {
        if (typeof candidate?.name !== 'string' || !candidate.name.trim() ||
          candidate.name.length > 36 || !candidate.accessories || typeof candidate.accessories !== 'object') return []
        const look = normalizeCharacterLook(candidate)
        return [{ ...look, name: candidate.name, accessories: look.accessories ?? {} }]
      })
      return [[id, accepted]]
    }))
  } catch {
    return {}
  }
}

function Studio({ initialId, scope }: { initialId: string; scope: string }) {
  const key = `raya:character-looks:v1:${scope}`
  const [id, setId] = useState(initialId)
  const [motion, setMotion] = useState<CharacterStateId>('idle')
  const [playing, setPlaying] = useState(true)
  const [drafts, setDrafts] = useState<Record<string, Look>>({})
  const [colorTarget, setColorTarget] = useState<ColorTarget>('color')
  const [colorInput, setColorInput] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [looks, setLooks] = useState(() => readLooks(key))
  const [lookName, setLookName] = useState('')
  const [lookError, setLookError] = useState('')
  const [lookDialogOpen, setLookDialogOpen] = useState(false)
  const studioId = useId()
  const preset = characterFor(id)
  const saved = useCharacterLook(id)
  const original = { accessories: preset.accessories }
  const applied = { ...saved, accessories: { ...original.accessories, ...saved?.accessories } }
  const draft = drafts[id] ?? applied
  const sampleColors = { color: draft.color, eyeColor: draft.eyeColor }
  const colorField = colorTargets.find(target => target.id === colorTarget) ?? colorTargets[0]
  const defaultColors = { color: preset.color, eyeColor: preset.eye ?? characterEyeColor }
  const activeColor = draft[colorTarget] ?? defaultColors[colorTarget]
  const invalidColor = colorInput !== null && !normalizeColor(colorInput)
  const matchesDraft = (look: Look) =>
    draft.expression === look.expression &&
    colorTargets.every(({ id }) => draft[id] === look[id]) &&
    accessoryChoices.every(({ id }) => (draft.accessories[id] ?? 'none') === (look.accessories[id] ?? 'none'))
  const isDirty = !matchesDraft(applied)
  const isOriginal = matchesDraft(original)
  const activeMotion = characterStates.find(state => state.id === motion)
  const agentLooks = looks[id] ?? []
  const currentLook = agentLooks.find(look => matchesDraft(look))
  const selectableAgents = characterPresets.some(item => item.id === initialId)
    ? characterPresets : [...characterPresets, characterFor(initialId)]
  const motionSelected = (value: string) => {
    const state = characterStates.find(state => state.id === value)
    if (state) setMotion(state.id)
  }

  function updateDraft(look: Look) {
    setDrafts(current => ({ ...current, [id]: look }))
    setNotice('')
  }

  function updateColorInput(value: string) {
    setColorInput(value)
    const color = normalizeColor(value)
    if (color) updateDraft({ ...draft, [colorTarget]: color })
  }

  function commitAppearance() {
    if (!saveCharacterLook(scope, id, draft)) {
      setNotice('Couldn’t save the appearance on this device.')
      return
    }
    setDrafts(current => {
      const next = { ...current }
      delete next[id]
      return next
    })
    setNotice('Appearance saved.')
  }

  function saveLook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = lookName.trim()
    if (!name) return
    const latest = readLooks(key)
    const existing = latest[id] ?? []
    const duplicate = existing.some(look => look.name.toLowerCase() === name.toLowerCase())
    if (duplicate) {
      setLookError('Choose a different name for this look.')
      return
    }
    const next = { ...latest, [id]: [...existing, { ...draft, name }] }
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setLooks(next)
      setLookDialogOpen(false)
      setNotice(`Saved look “${name}.”`)
    } catch {
      setLookError('Couldn’t save this look on this device.')
    }
  }

  return <section data-character-studio="" aria-labelledby={studioId + '-name'}>
    <header data-character-studio-header="">
      <div data-character-studio-identity="">
        <h2 id={studioId + '-name'}>{preset.name}</h2>
        <p>{preset.role}</p>
      </div>
      <div data-character-studio-picker="">
        <Label id={studioId + '-agent'}>Preview as</Label>
        <Select value={id} onValueChange={value => { setId(value); setColorInput(null); setNotice('') }}>
          <SelectTrigger data-character-studio-agent="" aria-labelledby={studioId + '-agent'}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end" collisionPadding={12} data-character-studio-select-menu="">
            {selectableAgents.map(character => <SelectItem value={character.id} key={character.id}>
              <AgentCharacter preset={character} size={22} />
              <span>{character.name}</span>
            </SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </header>

    <div data-character-studio-layout="">
      <div data-character-stage="" data-motion={motion}>
        <div data-character-stage-art="">
          <AgentCharacter preset={preset} accessories={draft.accessories} expression={draft.expression}
            {...sampleColors} state={motion} size={264} animated={playing} />
        </div>
        <div data-character-stage-note="" aria-live="polite">
          <p>{activeMotion?.label}</p>
          <p>{activeMotion?.detail}</p>
        </div>
      </div>

      <section data-character-motion-panel="" aria-labelledby={studioId + '-motion'}>
        <header>
          <h2 id={studioId + '-motion'}>Motion</h2>
          <Button variant="tonal" theme="neutral" size="sm" type="button"
            aria-label={playing ? 'Pause motion' : 'Play motion'} onClick={() => setPlaying(current => !current)}>
            <Icon name={playing ? 'pause' : 'play'} size="sm" />
            {playing ? 'Pause motion' : 'Play motion'}
          </Button>
        </header>
        <ToggleGroup type="single" value={motion} onValueChange={motionSelected} aria-label="Animation state"
          size="sm" spacing={2} data-character-motions="">
          {motionGroups.map(group => <div key={group.label} data-character-motion-group="">
            <p>{group.label}</p>
            <div>
              {group.states.map(id => {
                const state = characterStates.find(item => item.id === id)
                return state && <ToggleGroupItem key={id} value={id} data-character-motion={id}>{state.label}</ToggleGroupItem>
              })}
            </div>
          </div>)}
        </ToggleGroup>
      </section>

      <section data-character-wardrobe="" aria-labelledby={studioId + '-wardrobe'}>
        <div data-character-wardrobe-header="">
          <h2 id={studioId + '-wardrobe'}>Appearance</h2>
          <Button variant="ghost" size="sm" type="button" disabled={isOriginal && !invalidColor} onClick={() => {
            setColorInput(null)
            updateDraft(original)
          }}>Reset to original</Button>
        </div>
        <div data-character-accessories="">
          <div data-character-accessory-field="expression">
            <Label id={studioId + '-expression'}>Expression</Label>
            <Select value={draft.expression ?? 'auto'} onValueChange={value => {
              updateDraft({ ...draft, expression: characterExpressions.find(item => item.id === value)?.id })
            }}>
              <SelectTrigger aria-labelledby={studioId + '-expression'} data-character-expression="">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="end" collisionPadding={12} data-character-studio-select-menu="">
                <SelectItem value="auto">Follow motion</SelectItem>
                {characterExpressions.map(item => <SelectItem value={item.id} key={item.id}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div data-character-accessory-field="color-target">
            <Label id={studioId + '-color-target'}>Color target</Label>
            <Select value={colorTarget} onValueChange={value => {
              const target = colorTargets.find(candidate => candidate.id === value)
              if (target) { setColorTarget(target.id); setColorInput(null) }
            }}>
              <SelectTrigger aria-labelledby={studioId + '-color-target'} data-character-color-target="">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="end" collisionPadding={12} data-character-studio-select-menu="">
                {colorTargets.map(target => <SelectItem key={target.id} value={target.id}>{target.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div data-character-accessory-field="color-editor">
            <Label htmlFor={studioId + '-color'}>{colorField.label}</Label>
            <div data-character-color-fields="">
              <Input type="color" id={studioId + '-color'} data-character-color="" value={activeColor}
                onChange={event => { setColorInput(null); updateDraft({ ...draft, [colorTarget]: event.target.value }) }} />
              <Input type="text" value={colorInput ?? activeColor.toUpperCase()} maxLength={7} data-character-color-hex=""
                aria-label={colorField.label + ' hex'} aria-invalid={invalidColor}
                aria-describedby={invalidColor ? studioId + '-color-error' : undefined}
                onChange={event => updateColorInput(event.target.value)}
                onBlur={() => { if (!invalidColor) setColorInput(null) }} />
              <Button variant="ghost" size="icon-sm" type="button" disabled={!draft[colorTarget] && !invalidColor}
                aria-label="Restore default color" title="Restore default color"
                onClick={() => { setColorInput(null); updateDraft({ ...draft, [colorTarget]: undefined }) }}>
                <Icon name="undo" size="sm" />
              </Button>
            </div>
            {invalidColor && <p data-character-color-error="" id={studioId + '-color-error'}>Enter a six-digit hex color.</p>}
          </div>
        </div>
        {agentLooks.length > 0 && <div data-character-accessory-field="looks">
          <Label id={studioId + '-looks'}>Saved looks</Label>
          <Select value={currentLook?.name ?? ''} onValueChange={value => {
            const look = agentLooks.find(item => item.name === value)
            if (look) {
              setColorInput(null)
                updateDraft({ ...look, accessories: { ...original.accessories, ...look.accessories } })
            }
          }}>
            <SelectTrigger aria-labelledby={studioId + '-looks'} data-character-saved-looks="">
              <SelectValue placeholder="Choose a look" />
            </SelectTrigger>
            <SelectContent position="popper" align="end" collisionPadding={12} data-character-studio-select-menu="">
              {agentLooks.map(look => <SelectItem value={look.name} key={look.name}>{look.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>}
        <footer data-character-wardrobe-footer="">
          <p data-character-studio-notice="" aria-live="polite">{notice || (isDirty ? 'Unsaved changes' : '')}</p>
          <div data-character-wardrobe-actions="">
            <Dialog open={lookDialogOpen} onOpenChange={open => {
              setLookDialogOpen(open)
              if (open) { setLookName(''); setLookError('') }
            }}>
              <DialogTrigger asChild>
                <Button variant="outline" type="button" disabled={invalidColor}>Save a look</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Save a look</DialogTitle>
                  <DialogDescription>Keep this combination for {preset.name}.</DialogDescription>
                </DialogHeader>
                <form onSubmit={saveLook}>
                  <DialogBody>
                    <Label htmlFor={studioId + '-look-name'}>Look name</Label>
                    <Input id={studioId + '-look-name'} maxLength={36} value={lookName}
                      onChange={event => { setLookName(event.target.value); setLookError('') }}
                      aria-invalid={Boolean(lookError)} aria-describedby={lookError ? studioId + '-look-error' : undefined} />
                    {lookError && <p id={studioId + '-look-error'} role="alert">{lookError}</p>}
                  </DialogBody>
                  <DialogFooter>
                    <DialogClose asChild><Button variant="tonal" theme="neutral" type="button">Cancel</Button></DialogClose>
                    <Button variant="solid" type="submit" disabled={!lookName.trim()}>Save look</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            <Button type="button" variant="solid" disabled={!isDirty || invalidColor} onClick={commitAppearance}>Save appearance</Button>
          </div>
        </footer>
      </section>
    </div>

  </section>
}

export default function AgentCharacterStudio({ initialId = 'raya' }: { initialId?: string }) {
  const scope = useCharacterScope()
  const id = characterFor(initialId).id
  return <Studio key={`${scope}/${id}`} initialId={id} scope={scope} />
}
