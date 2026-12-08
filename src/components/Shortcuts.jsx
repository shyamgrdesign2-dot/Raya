import { flags } from '../app/flags'
import { goShortcuts, matchGoShortcut } from '../app/nav/keymap'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { Modal } from './ui'
import { searchHint } from './GlobalSearch'

/* Keyboard shortcuts (8 Nov 2026, "20 UX patterns" pass). ? opens this sheet. G then a letter goes to a page, like Linear and GitHub.
   Keys are ignored while typing (inputs, text areas, editable text), with a modifier held, or while a dialog is open. */
const GO_KEYS = [
  ['h', 'Home', '/home'], ['t', 'Tasks', '/tasks'], ['p', 'Deals', '/pipeline'], ['a', 'Companies', '/accounts'],
  ['e', 'Events', '/events'], ['s', 'Signals', '/signals'], ['m', 'Meetings', '/accounts?tab=meetings'], ['k', 'Knowledge', '/knowledge'],
  ['j', 'Agents', '/agents'], [',', 'Settings', '/settings'],
]
const activeShortcuts = flags.shell ? goShortcuts.map(({ key, label, href }) => [key, label, href]) : GO_KEYS
const mod = searchHint.includes('Cmd') ? 'Cmd' : 'Ctrl'
const typing = el => !!el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')

export function useShortcuts() {
  const { go } = useStore()
  const [open, setOpen] = useState(false)
  const pendingG = useRef(0)
  useEffect(() => {
    const k = e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || typing(e.target)) return
      if (document.querySelector('[role="dialog"], [role="menu"]') && !open) return
      if (e.key === '?') { e.preventDefault(); setOpen(o => !o); return }
      const key = (e.key || '').toLowerCase()
      if (key === 'g' && !e.shiftKey) { pendingG.current = Date.now(); return }
      // The 2nd key counts within 1.2 seconds of G.
      if (pendingG.current && Date.now() - pendingG.current < 1200) {
        const hit = flags.shell ? matchGoShortcut(key, Date.now() - pendingG.current) : GO_KEYS.find(([c]) => c === key)
        pendingG.current = 0
        if (hit) { e.preventDefault(); setOpen(false); go(flags.shell ? hit.href : hit[2]) }
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  return { open, close: () => setOpen(false), show: () => setOpen(true) }
}

const Keys = ({ k }) => <dd>{k.map((x, i) => <kbd key={i}>{x}</kbd>)}</dd>

export function ShortcutSheet({ onClose }) {
  const general = [['Search everything', [mod, 'K']], ['Search this page', ['/']], ['Show these shortcuts', ['?']], ['Close a dialog, menu or panel', ['Esc']], ['Undo the last change', [mod, 'Z']], ...(flags.shell ? [['Ask Raya', mod === 'Cmd' ? [mod, 'J'] : [mod, 'Shift', 'Space']]] : [])]
  const table = [['Move between cells', ['↑', '↓', '←', '→']], ['Select a row', ['Space']], ['Edit a cell', ['Enter']], ['Cancel an edit', ['Esc']]]
  const group = (title, rows) => <section className="shortcut-group" aria-label={title}><h3>{title}</h3><dl className="shortcut-list">{rows.map(([label, k]) => <div key={label} className="shortcut-pair"><dt>{label}</dt><Keys k={k} /></div>)}</dl></section>
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose} size="medium">
      {group('General', general)}
      {group('Go to', activeShortcuts.map(([c, label]) => [label, ['G', c === ',' ? ',' : c.toUpperCase()]]))}
      {group('Tables', table)}
    </Modal>
  )
}
