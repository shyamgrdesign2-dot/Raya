import { flags, threadShell } from '../app/flags'
import { ComposerAdd, EffortPicker, useEffort } from '@/features/composer/thread-composer-tools'
import { ArrowUp, Mic, Square } from './icons/line'
import { Icon as RayaIcon } from './icons/index'
import { OverlayCloseIcon } from './ui/glyphs'
import { HoverCard, HoverCardContent, HoverCardTrigger } from './ui/hover-card'
import { FrameBorder } from './ui/frame-border'
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'
import { ChoiceBlock } from '@/features/agent-blocks/agent-blocks'
import { VoiceBar } from './ComposerVoice'
import { useStore } from '../store'
import { Children, isValidElement, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../icons'
import { LOGOS } from '../logos.generated'
import { COMMANDS } from '../assist'
// The composer's + menu (Proposed, 18 Oct 2026, QcB8AyMTFzg @ 12.75s): Add files, Saved prompts, Skills.
import { FileChips, PlusMenu } from './ComposerPlus'
import { MAX_FILES, fileMeta, readUpload } from '../uploads'
import { fmtMoneyShort } from '../locale'

function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }

// A media query's live value. The listener goes on unmount. Used by #/demo and the chat calendar card.
/* A chat's composer area (.chat-foot) publishes its height as --foot-h on <html> while it is on screen, with .has-foot.
   The thread pads its end by it (the last line is never under the composer) and toasts sit above it. onResize(oldH, newH). */
export function useFootSpace(ref, onResize) {
  const cb = useRef(onResize); cb.current = onResize
  useEffect(() => {
    const el = ref.current, root = document.documentElement
    if (!el) return
    let h = 0
    // --foot-top: from the bottom of the window to the composer area's top edge, for toasts (the app shell may inset the chat).
    const set = () => {
      // Rounded up to the 4px grid: space laid out from it (the thread's bottom padding) stays on the grid.
      const b = el.getBoundingClientRect(), k = Math.ceil(b.height / 4) * 4
      root.style.setProperty('--foot-top', Math.ceil(window.innerHeight - b.top) + 'px')
      if (k === h) return
      const old = h; h = k; root.style.setProperty('--foot-h', k + 'px'); cb.current?.(old, k)
    }
    root.classList.add('has-foot'); set()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null
    ro?.observe(el); window.addEventListener('resize', set)
    return () => { ro?.disconnect(); window.removeEventListener('resize', set); root.classList.remove('has-foot'); root.style.removeProperty('--foot-h'); root.style.removeProperty('--foot-top') }
  }, [ref])
}

export function useMedia(query) {
  const read = () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches
  const [on, setOn] = useState(read)
  useEffect(() => {
    const m = window.matchMedia?.(query)
    if (!m) return
    const f = () => setOn(m.matches)
    f()
    if (m.addEventListener) { m.addEventListener('change', f); return () => m.removeEventListener('change', f) }
    m.addListener(f)
    return () => m.removeListener(f)
  }, [query])
  return on
}

// label: the dialog's name when title is not plain text (a title built from Dots and a name).
/* Dialog focus (WCAG 2.1.2, 2.4.3): on open, focus moves into the dialog (its first field or button, else the dialog); Tab and
   Shift+Tab wrap inside it; on close, focus goes back to what opened it, when that is still on the page. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
export function useDialogFocus(ref, active = true) {
  // The opener survives StrictMode's second effect run, which starts with focus already inside the dialog.
  const opener = useRef(null)
  if (opener.current == null && active && typeof document !== 'undefined') opener.current = document.activeElement
  useEffect(() => {
    if (!active) return
    const from = opener.current, box = ref.current
    if (!box) return
    const items = () => [...box.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null || el === document.activeElement)
    if (!box.contains(document.activeElement)) { const list = items(), pick = list.find(el => !el.matches('[aria-label="Close"]')) || list[0]; (pick || box).focus({ preventScroll: true }) }
    const trap = e => {
      if (e.key !== 'Tab' || !box.isConnected) return
      const list = items(); if (!list.length) { e.preventDefault(); return }
      const first = list[0], last = list[list.length - 1]
      if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (document.activeElement === last || !box.contains(document.activeElement))) { e.preventDefault(); first.focus() }
    }
    box.addEventListener('keydown', trap)
    return () => { box.removeEventListener('keydown', trap); // Restore only once the dialog is really gone (StrictMode re-runs effects on a live dialog), and only if focus is lost or still inside.
      if (from && from !== document.body) requestAnimationFrame(() => { if (!box.isConnected && from.isConnected && (document.activeElement === document.body || !document.activeElement)) from.focus?.({ preventScroll: true }) }) }
  }, [active])
}

/* size: small (440px), medium (520px, the default) or large (640px). On a phone every size is the screen less a 16px margin.
   Discard guard (10 Nov 2026, Apple HIG modality: warn before a dismiss loses input). Once the person types or picks inside the
   modal, Escape, a click outside and the X first ask "Discard your changes?". Cancel and Save in the foot are explicit, so they close. */
export function Modal({ title, label, onClose, children, size = 'medium', foot }) {
  const dirty = useRef(false)
  const [asking, setAsking] = useState(false)
  const leave = () => { if (dirty.current) setAsking(true); else onClose() }
  useEffect(() => { const k = e => { if (e.key !== 'Escape') return; if (asking) setAsking(false); else leave() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose, asking])
  const box = useRef()
  useDialogFocus(box)
  const typed = e => { if (e.isTrusted && e.target.matches?.('input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable="true"]')) dirty.current = true }
  // A portal to <body>: a modal opened inside a side panel (the deal record's Close) sits above the panel, not under its stacking context.
  return createPortal(
    <div className="overlay" onMouseDown={e => e.target === e.currentTarget && leave()}>
      <div className={'modal modal-size-' + size} ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label || (typeof title === 'string' ? title : undefined)} onInput={typed} onChange={typed}>
        <div className="modal-head">{typeof title === 'string' ? <h3>{title}</h3> : title}<button className="icon-button" aria-label="Close" onClick={leave}>{flags.shell ? <OverlayCloseIcon size="sm" /> : <Icon name="x" />}</button></div>
        <div className="modal-body">{children}</div>
        {asking ? <div className="modal-foot modal-discard" role="alert"><span className="grow">Discard your changes?</span><button className="btn" autoFocus onClick={() => setAsking(false)}>Keep editing</button><button className="btn danger" onClick={onClose}>Discard</button></div>
          : foot && <div className="modal-foot">{foot}</div>}
      </div>
    </div>, document.body)
}

/* Blast radius (Proposed, 18 Oct 2026, after Rox's 'This will add 18204 accounts', mKk4glxynss @ 1:28). Before a bulk action that acts
   at once, 1 dialog states what happens in numbers, then Back or the action. lines: [{ text, sub?, tone? ('skip' | 'warn') }].
   danger: the action button is red (delete). Nothing happens until the action is clicked. */
export function BlastConfirm({ title, lines, label, danger, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} size="medium" foot={<><span className="grow" /><button className="btn" onClick={onClose}>Back</button>
      <button className={'btn ' + (danger ? 'danger fill' : 'primary')} onClick={() => { onConfirm(); onClose() }}>{label}</button></>}>
      <ul className="blast">{lines.filter(Boolean).map((l, i) => <li key={i} className={l.tone ? 'blast-' + l.tone : ''}><b>{l.text}</b>{l.sub && <small className="muted">{l.sub}</small>}</li>)}</ul>
    </Modal>
  )
}

/* Popover menu. items: [{label, icon, lead, sub, danger, disabled, onClick}] or '-'. lead: a node in place of the icon (a teammate's face). head: an optional line above the items that is not a button.
   Placement (fixed 15 Oct 2026): the menu renders in a portal on <body> at position: fixed, measured from the trigger every frame while
   open. So no scrolling or rounded container clips it, it follows the trigger on scroll and while the rail widens, it opens upward when
   there is no room below, and it shifts sideways to stay 8px inside the viewport. align: 'left' or 'right' (which trigger edge it lines
   up with); add ' up' to prefer opening upward. The wrap gets .open while open: CSS that reacts to an open menu uses .menu-wrap.open.
   Keyboard, as a menu button: opening focuses the ticked item (else the first), Up, Down, Home and End move, Tab closes,
   Esc and a pick put focus back on the trigger (the wrap's first child) when it was inside the menu. */
const GAP = 6, EDGE = 8
function placeMenu(trigger, menu, align, width, fit) {
  const r = trigger.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight
  // fit: a dropdown list is at least as wide as the field it opens from (Select).
  const w = Math.min(fit ? Math.max(width, r.width) : width, vw - EDGE * 2), h = menu ? menu.scrollHeight : 0
  const left = Math.max(EDGE, Math.min(align.includes('right') ? r.right - w : r.left, vw - w - EDGE))
  const below = vh - r.bottom - GAP - EDGE, above = r.top - GAP - EDGE
  const up = align.includes('up') ? above >= Math.min(h, 160) || above > below : h > below && above > below
  const room = Math.max(120, Math.min(520, up ? above : below)) // 520 (was 360): long menus fit without squeezing rows
  // Runtime geometry only, as variables that .menu reads (styles/system.css). No CSS property is set inline.
  return { '--menu-left': left + 'px', '--menu-width': w + 'px', '--menu-max-height': room + 'px',
    '--menu-top': up ? 'auto' : r.bottom + GAP + 'px', '--menu-bottom': up ? vh - r.top + GAP + 'px' : 'auto' }
}
/* Select (18 Oct 2026): the 1 dropdown. A drop-in for <select>: same <option> children, same value, same onChange(e) with
   e.target.value, so every call site keeps its handler. It opens the app's own Menu (placed, keyboard, Escape, a tick on the
   pick) instead of the browser's list, so every dropdown looks and behaves the same. className styles the trigger as before
   ('input select', 'pill-select', 'files-sort'). prefix: a muted word before the value ('Show', 'From'). */
const textOf = n => n == null || n === false ? '' : typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(textOf).join('') : isValidElement(n) ? textOf(n.props.children) : ''
const optionsOf = children => {
  const out = []
  const walk = c => Children.forEach(c, ch => { if (!isValidElement(ch)) return; if (ch.type === 'option') { const label = textOf(ch.props.children); out.push({ value: String(ch.props.value ?? label), label, disabled: !!ch.props.disabled }) } else walk(ch.props.children) })
  walk(children)
  return out
}
// placeholder (7 Nov 2026): with no value the trigger shows it in the placeholder colour, and it is not a pickable row in the menu.
export function Select({ value, onChange, children, className = '', disabled, title, prefix, align = 'left', id, placeholder, defaultOpen, onClose, ...rest }) {
  const opts = optionsOf(children)
  const cur = opts.find(o => o.value === String(value ?? '')) || (placeholder ? null : opts[0])
  const label = rest['aria-label']
  const width = Math.min(320, Math.max(180, ...opts.map(o => o.label.length * 8 + 56)))
  const pick = v => { if (v === cur?.value) return; onChange?.({ target: { value: v }, currentTarget: { value: v } }) }
  return (
    <Menu align={align} width={width} fit defaultOpen={defaultOpen} onClose={onClose} items={opts.map(o => ({ label: o.label, check: o.value === cur?.value, disabled: o.disabled, onClick: () => pick(o.value) }))}
      trigger={({ open, toggle }) => (
        <button type="button" id={id} className={'select-button ' + className.replace(/\bselect\b/, '')} aria-haspopup="menu" aria-expanded={open} aria-label={label ? `${label}: ${cur?.label || placeholder || ''}` : undefined}
          title={title} disabled={disabled} onClick={toggle} onKeyDown={e => { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) { e.preventDefault(); toggle() } }}>
          {prefix && <span className="select-preformatted">{prefix}</span>}<span className={'select-value' + (cur && cur.value !== '' ? '' : ' is-placeholder')}>{cur?.label || placeholder || 'Select'}</span><Icon name="chev" />
        </button>
      )} />
  )
}

// defaultOpen: open on mount (a cell editor). onClose: called each time the menu closes, after any pick (8 Nov 2026, CrmField).
export function Menu({ trigger, items, align = 'left', width = 220, head, fit, defaultOpen, onClose }) {
  const [open, setOpen] = useState(!!defaultOpen)
  const wasOpen = useRef(open)
  useEffect(() => { if (wasOpen.current && !open) onClose?.(); wasOpen.current = open }, [open])
  const [pos, setPos] = useState(null)
  const ref = useRef(), box = useRef()
  const opts = () => [...(box.current?.querySelectorAll('.menu-item') || [])]
  const close = () => { const inside = box.current?.contains(document.activeElement); setOpen(false); if (inside) ref.current?.firstElementChild?.focus?.() }
  // Follow the trigger while open: scrolling, resizing and the rail's width transition all move it. Only a real change re-renders.
  useEffect(() => {
    if (!open) { setPos(null); return }
    let raf, last = ''
    const tick = () => {
      const t = ref.current?.firstElementChild
      if (t) { const p = placeMenu(t, box.current, align, width, fit), k = JSON.stringify(p); if (k !== last) { last = k; setPos(p) } }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [open, align, width, fit])
  // Focus once the menu is placed (focusing it off-screen would scroll the page).
  useEffect(() => {
    if (!open || !pos || box.current?.contains(document.activeElement)) return
    const its = opts(); (its.find(b => b.classList.contains('on')) || its[0])?.focus({ preventScroll: true })
  }, [open, !!pos])
  useEffect(() => {
    if (!open) return
    const off = e => { if (!ref.current?.contains(e.target) && !box.current?.contains(e.target)) setOpen(false) }
    const k = e => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
    document.addEventListener('mousedown', off); document.addEventListener('touchstart', off, { passive: true }); window.addEventListener('keydown', k, true)
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('touchstart', off); window.removeEventListener('keydown', k, true) }
  }, [open])
  const onKey = e => {
    const its = opts(), n = its.length, i = its.indexOf(document.activeElement), down = e.key === 'ArrowDown'
    if (e.key === 'Tab') { setOpen(false); return }
    // key: a letter that runs the item while the menu is open (shown as meta, as in Claude's chat menu).
    const hit = !e.metaKey && !e.ctrlKey && !e.altKey && items.find(it => it?.key && it.key === e.key.toLowerCase())
    if (hit) { e.preventDefault(); close(); hit.onClick(); return }
    if (!n) return
    if (down || e.key === 'ArrowUp') { e.preventDefault(); its[i < 0 ? (down ? 0 : n - 1) : (i + (down ? 1 : n - 1)) % n].focus() }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); its[e.key === 'Home' ? 0 : n - 1].focus() }
  }
  return (
    <span className={'menu-wrap' + (open ? ' open' : '')} ref={ref}>
      {trigger({ open, toggle: () => setOpen(o => !o) })}
      {open && createPortal(
        <div className={'menu' + (pos ? '' : ' menu-measuring')} role="menu" data-ui={flags.shell ? 'v2' : undefined} data-theme={flags.shell ? menuScheme() : undefined} ref={cssVars(pos || { '--menu-width': Math.min(width, window.innerWidth - EDGE * 2) + 'px' }, box)} onKeyDown={onKey}>
          {head && <div className="menu-head row gap8">{head}</div>}
          {/* { heading }: a small group label, not a button (the keyboard skips it). */}
          {items.map((it, i) => it === '-' ? <div key={i} className="menu-sep" /> : it.custom ? <div key={i} className="menu-custom" role="presentation">{it.custom}</div> : it.heading ? <div key={i} className="menu-label" role="presentation">{it.heading}</div> : (
            // check (true/false): a pick-1 list, the tick column is kept so labels line up. meta: a muted count on the right.
            <button key={i} role={it.check === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={it.check === undefined ? undefined : !!it.check} className={'menu-item' + (it.danger ? ' danger' : '') + (it.check ? ' on' : '') + (it.className ? ' ' + it.className : '')} aria-label={it.aria} aria-disabled={it.disabled || undefined} title={it.disabled && typeof it.disabled === 'string' ? it.disabled : undefined} onClick={() => { if (it.disabled) return; close(); it.onClick?.() }}>
              {it.check !== undefined ? <span className="menu-check">{it.check && <Icon name="check" />}</span> : it.lead || (it.icon && <Icon name={it.icon} />)}
              <span className="grow">{it.label}{it.sub && <small>{it.sub}</small>}</span>
              {it.meta != null && <span className="menu-meta">{it.meta}</span>}
            </button>
          ))}
        </div>, document.body)}
    </span>
  )
}

/* The more menu (Proposed, 15 Oct 2026): every row, card and header shows at most 1 visible action; the rest sit here, behind ⋯.
   ☰ is only the mobile nav. label names what the menu is for ('Outbound Prospector: more actions'). A keyboard-accessible Menu. */
/* Menus render in a portal on <body>, outside the shell's theme scope, so they name the resolved scheme themselves. */
const menuScheme = () => document.documentElement.dataset.theme || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

export function MoreMenu({ items, label = 'More actions', align = 'right', width = 220, size, onOpen }) {
  return <Menu align={align} width={width} items={items} trigger={({ open, toggle }) => (
    <button className={'icon-button act-more' + (size === 'sm' ? ' sm' : '')} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open}
      onClick={e => { e.stopPropagation(); onOpen?.(); toggle() }} onKeyDown={e => e.stopPropagation()}>{flags.shell ? <RayaIcon name="more" /> : <Icon name="dotsH" />}</button>)} />
}

/* Section tabs (8 Nov 2026, Mothi: the record tabs' look everywhere): 'line' by default, capitals on a rule with a green underline
   when selected. 'pill' only for a small switch inside a section (a code sample's language). Filters are not tabs: they are a
   segmented control or views. count 0 shows no count. */
export function Tabs({ tabs, value, onChange, className = '', variant = 'line', label, tabClass = '' }) {
  const moveFocus = event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    const triggers = Array.from(event.currentTarget.querySelectorAll('button[role="tab"]:not([disabled])'))
    const current = triggers.indexOf(document.activeElement)
    if (current < 0) return
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? triggers.length - 1
      : (current + (event.key === 'ArrowLeft' ? -1 : 1) + triggers.length) % triggers.length
    event.preventDefault()
    triggers[next]?.focus()
  }
  return (
    <div className={'tabs ' + (variant === 'line' ? 'tabs-line ' : '') + className} role="tablist" aria-label={label}
      onKeyDown={flags.shell ? moveFocus : undefined}>
      {tabs.map(t => { const id = t.id ?? t, label = t.label ?? t; return (
        <button key={id} role="tab" aria-selected={value === id} tabIndex={flags.shell ? (value === id ? 0 : -1) : undefined} className={'tab' + (tabClass ? ' ' + tabClass : '') + (value === id ? ' on' : '')} onClick={() => onChange(id)}>{t.icon && <Icon name={t.icon} />}{label}{t.count != null && (variant !== 'line' || t.count > 0) && <span className="tab-count">{t.count}</span>}</button>
      ) })}
    </div>
  )
}

export function Toggle({ on, onChange, label }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={'toggle' + (on ? ' on' : '')} onClick={onChange}><i /></button>
}

/* 1 letter, the first name's first letter (19 Oct 2026): 2 letters spilled out of small circles.
   The tone is 1 of 6 badge pairs from the palette (styles/ui-identity.css), picked by the name, so a person keeps their colour
   and every pair passes AA by construction (23 Oct 2026, was 6 hex colours outside the palette). */
export function Avatar({ name }) {
  const ini = (String(name || '').trim()[0] || '?').toUpperCase()
  return <span className={'avatar avatar-tone-' + (hash(String(name || '')) % 6 + 1)}>{ini}</span>
}

/* Real brand mark from logos.generated.js (npm run logos). size picks a class (styles/ui-identity.css) that sets the tile and its
   corner radius together: 14, 16, 20, 24, 32, 36, 40 (default) or 56. With no mark, a neutral letter tile. */
const LOGO_SIZES = [14, 16, 20, 24, 32, 36, 40, 56]
export function Logo({ name, size = 40 }) {
  const tile = 'logo-tile logo-size-' + (LOGO_SIZES.includes(size) ? size : 40)
  // Meeting bot is Raya's own recorder, so it wears Raya's mark (22 Oct 2026, official logos only).
  if (name === 'Meeting bot') return <span className={tile + ' logo-raya'} title={name}><Icon name="spark" fill /></span>
  const logo = LOGOS[name]
  // A tile logo fills its square; a mark sits in a white tile at 58%, or bare and full size at 24px and under.
  if (logo) return <span className={tile + (logo.kind === 'tile' ? ' logo-full-bleed' : ' logo-img' + (size <= 24 ? ' bare' : ''))} title={name}><img src={logo.src} alt="" /></span>
  return <span className={tile + ' logo-letter'} title={name}>{name[0]}</span>
}

/* Bold (**x**) and numbered lines. */
export function Rich({ text }) {
  return <div className="rich">{text.split('\n').map((line, i) => (
    <p key={i}>{line.split(/(\*\*[^*]+\*\*)/).map((s, j) => s.startsWith('**') ? <b key={j}>{s.slice(2, -2)}</b> : s)}</p>
  ))}</div>
}

/* Empty state (18 Oct 2026, design talks): a ghosted preview of what will appear, 1 line, then the action. body is kept for callers
   but not shown: the preview and the button carry it. Pass body only when it is state the user must read (show: true). */
/* Runtime numbers for CSS (8 Nov 2026, Mothi: "zero inline style"). A few values only exist at run time: a menu's position, a
   calendar event's minutes, a table's column widths. Components never write style props; they pass those numbers here, and this
   callback ref sets them as CSS variables on the element. Every look (colour, size, spacing) stays in the stylesheets. With a
   second ref, both are set. Usage: <div ref={cssVars({ '--menu-top': 120 + 'px' })} /> */
export function cssVars(vars, also) {
  return el => {
    if (also) { if (typeof also === 'function') also(el); else also.current = el }
    if (!el) return
    // Clear what the last call set and this one does not (a popover that flips from --popover-top to --popover-bottom).
    for (const k of el.__cssVarKeys || []) if (!vars || !(k in vars)) el.style.removeProperty(k)
    el.__cssVarKeys = vars ? Object.keys(vars) : []
    for (const k in vars || {}) el.style.setProperty(k, String(vars[k]))
  }
}

/* Settings section (8 Nov 2026, UX from AutoSend's project settings; Raya's own type and colours). A header with the section's name,
   1 line on why it matters or what it does, and its own action on the right; the body below holds its fields. The header sits on the
   subtle fill and the body on the surface, so a change of fill marks the edge, not a line. tone="danger": the last section on a page,
   for actions that cannot be undone. A section with no children is 1 action (Download my data). */
export function SettingsSection({ id, title, why, action, tone, children }) {
  return (
    <section className={'set-block' + (tone === 'danger' ? ' danger' : '') + (children ? '' : ' head-only')} aria-labelledby={id}>
      <header className="set-block-head">
        <div className="set-block-text"><h2 id={id} className="set-block-title">{title}</h2>{why && <p className="set-block-why">{why}</p>}</div>
        {action && <div className="set-block-action">{action}</div>}
      </header>
      {children && <div className="set-block-body">{children}</div>}
    </section>
  )
}
/* Save for 1 section: a plain button until the section has unsaved changes, then the green primary (1 primary per view stays true
   at rest). Discard appears beside it while there is something to discard. */
export function SectionSave({ dirty, ok = true, onSave, onDiscard, label = 'Save' }) {
  return <span className="row gap8">{dirty && onDiscard && <button className="btn sm" onClick={onDiscard}>Discard</button>}<button className={'btn sm' + (dirty ? ' primary' : '')} disabled={!dirty || !ok} onClick={onSave}>{label}</button></span>
}
/* A read-only value people paste elsewhere (an ID), with a Copy button. The field looks disabled because it cannot be edited. */
export function CopyField({ label, hint, value, notify }) {
  const copy = () => { try { navigator.clipboard?.writeText(value)?.catch?.(() => {}) } catch { /* clipboard blocked: the value stays selectable */ } notify?.(`${label} copied`) }
  return (
    <div className="set-field copy-field">
      <b>{label}</b>{hint && <small className="muted">{hint}</small>}
      <span className="set-input copy-field-box"><span className="copy-field-value" aria-label={label}>{value}</span><button className="icon-button" aria-label={`Copy ${label}`} title="Copy" onClick={copy}><Icon name="copy" /></button></span>
    </div>
  )
}

/* Segmented control (8 Nov 2026): the 1 component for 2 to 5 options that switch a view, filter or setting (External only or All,
   Table or Board, Monthly or Yearly). Not for page sections: those are Tabs. Every hand-written .seg moved here.
   opts: [{ id, label, icon?, count?, off? }] (off: why it cannot be picked, shown as its tooltip).
   mode: 'radio' (default; a choice), 'pressed' (toggle buttons), 'tabs' (it switches panels, as on sign in). size: 'sm' for tight rows. */
export function Segmented({ value, onChange, opts, label, labelledBy, id, mode = 'radio', size, className = '' }) {
  const group = mode === 'tabs' ? 'tablist' : mode === 'pressed' ? 'group' : 'radiogroup'
  const on = o => value === o.id
  const aria = o => mode === 'tabs' ? { role: 'tab', 'aria-selected': on(o) } : mode === 'pressed' ? { 'aria-pressed': on(o) } : { role: 'radio', 'aria-checked': on(o) }
  return (
    <div id={id} className={'seg' + (size ? ' ' + size : '') + (className ? ' ' + className : '')} role={group} aria-label={label} aria-labelledby={labelledBy}>
      {opts.map(o => <button key={String(o.id)} type="button" {...aria(o)} disabled={!!o.off} title={o.off || undefined}
        className={on(o) ? 'on' : ''} onClick={() => !on(o) && onChange(o.id)}>{o.icon && <Icon name={o.icon} />}{o.label}{o.count != null && <span className="tab-count">{o.count}</span>}</button>)}
    </div>
  )
}

/* Section label (8 Nov 2026, UX from AutoSend's dashboard; Raya's own type and colours): an icon, the section's name and its count,
   then a hairline to the right edge, so the label reads as the start of a section without a box around it. as: the heading level. */
/* Pills (9 Nov 2026, styles/pill.css, after Peerlist's skills picker). A picked value with an x, a suggestion with a green +, and the
   picker: picked pills plus a box to type a new one (Enter or a comma adds it), the limit on the right. logo: a brand mark, 20px.
   Used for a region's places (Settings > Workspace). */
function Pill({ label, logo, onRemove, onAdd }) {
  if (onAdd) return <button type="button" className="pill add" aria-label={`Add ${label}`} onClick={onAdd}>{logo && <img className="pill-logo" src={logo} alt="" />}<span className="truncate">{label}</span><span className="pill-plus" aria-hidden="true"><Icon name="plus" /></span></button>
  return <span className="pill">{logo && <img className="pill-logo" src={logo} alt="" />}<span className="truncate">{label}</span>{onRemove && <button type="button" className="pill-x" aria-label={`Remove ${label}`} onClick={onRemove}><Icon name="x" /></button>}</span>
}
export function PillPicker({ label, values, onChange, limit, placeholder, suggest = [], disabled }) {
  const [text, setText] = useState(''), [active, setActive] = useState(false)
  const full = limit && values.length >= limit
  const add = v => { const t = String(v).trim(); if (!t || full || values.some(x => x.toLowerCase() === t.toLowerCase())) return; onChange([...values, t]); setText('') }
  const left = suggest.filter(s => !values.some(x => x.toLowerCase() === s.toLowerCase())).slice(0, 8)
  return (
    // Suggestions show while you work in this picker, so a page of pickers does not repeat them under each one.
    <div className="pill-field" onFocus={() => setActive(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setActive(false) }}>
      {label && <div className="pill-field-head"><label>{label}</label>{limit && <span className="pill-field-limit">Up to {limit}</span>}</div>}
      <div className="pill-picker">
        {values.map(v => <Pill key={v} label={v} onRemove={disabled ? undefined : () => onChange(values.filter(x => x !== v))} />)}
        {!disabled && !full && <input aria-label={label ? `Add to ${label}` : 'Add'} placeholder={values.length ? '' : placeholder} value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(text) } else if (e.key === 'Backspace' && !text && values.length) onChange(values.slice(0, -1)) }} onBlur={() => add(text)} />}
      </div>
      {!disabled && active && left.length > 0 && <div className="pill-suggest"><span>Suggested</span><div className="pill-row">{left.map(s => <Pill key={s} label={s} onAdd={() => add(s)} />)}</div></div>}
    </div>
  )
}

export function SectionLabel({ icon, title, count, id, as: H = 'h2', action }) {
  return (
    <div className="section-label">
      <H id={id} className="section-label-title">{icon && <Icon name={icon} />}{title}{count != null && <span className="section-label-count">{count}</span>}</H>
      <span className="section-label-rule" aria-hidden="true" />
      {action}
    </div>
  )
}

/* Empty table body (8 Nov 2026, UX from AutoSend's Suppressions): the header row stays, so you still see what the table holds, and
   the body says why it is empty and what will appear. 1 row spanning every column. */
export function TableEmpty({ cols, icon = 'search', title, body, children }) {
  return (
    <tr className="table-empty-row"><td colSpan={cols}>
      <div className="table-empty"><span className="table-empty-icon"><Icon name={icon} /></span><p className="table-empty-title">{title}</p>{body && <p className="table-empty-body">{body}</p>}{children && <div className="row gap8 center">{children}</div>}</div>
    </td></tr>
  )
}

export function Empty({ icon = 'spark', title, body, show, children }) {
  return (
    <div className="empty">
      <div className="empty-ghost" aria-hidden="true">{[0, 1, 2].map(i => <span key={i} className="example-row"><span className="example-dot">{i === 0 && <Icon name={icon} />}</span><span className="example-bars"><i /><i /></span></span>)}</div>
      <h3>{title}</h3>{body && show && <p className="muted">{body}</p>}{children && <div className="row gap8 center mt8">{children}</div>}
    </div>
  )
}

/* Composer, Indus style: + left, mode pill, mic, round send (grey when empty, black when ready).
   onText(v) reports the draft as it changes, so Home can suggest jobs while the user types.
   value + readOnly (#/demo): shows value as typed by the demo clock, send turns ready when it is non-empty, nothing edits or sends.
   tabIndex goes on every control, so the demo stage has nothing to tab to.
   onCommand (Proposed, after the earlier live app): a line that starts with '/' goes to onCommand instead of onSend (store.jsx command).
   While the first word is typed, a popover lists the commands that match: Up and Down move, Enter or Tab picks, Esc closes. */
/* Dictation (shared by the composer and the Ask pill, 10 Nov 2026): the browser's own speech recognition (Chrome). Words land in the
   box; nothing sends until Send. text, setText: the box. onEnd: runs when listening stops (focus the box). */
export function useDictation(text, setText, onEnd, language = 'en-IN') {
  const [mic, setMic] = useState('off'), [micNote, setMicNote] = useState(''), rec = useRef(), before = useRef('')
  useEffect(() => () => rec.current?.abort?.(), [])
  // Cancel (8 Dec 2026 voice bar): stop listening and put back the text from before the mic opened.
  const cancel = () => { const r = rec.current; rec.current = null; r?.abort?.(); setMic('off'); setText(before.current) }
  const dictate = () => {
    if (mic === 'on') { rec.current?.stop(); return }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { setMicNote('Dictation needs Chrome. Type instead.'); return }
    const r = new SR(), base = text ? text.replace(/\s*$/, ' ') : ''
    before.current = text
    r.interimResults = true; r.lang = language
    r.onresult = e => { if (rec.current === r) setText(base + [...e.results].map(x => x[0].transcript).join('')) }
    r.onerror = e => setMicNote(e.error === 'not-allowed' ? 'Microphone blocked. Allow it in the address bar to dictate.' : 'Dictation stopped: ' + e.error + '.')
    r.onend = () => { if (rec.current === r) rec.current = null; setMic('off'); onEnd?.() }
    try { r.start(); rec.current = r; setMic('on'); setMicNote('Listening. Click the mic again to stop.') } catch { setMicNote('Dictation could not start.') }
  }
  useEffect(() => { if (mic === 'off' && micNote.startsWith('Listening')) setMicNote('') }, [mic])
  return { mic, micNote, dictate, cancel }
}

/* The composer. placeholder: 1 string, or a list of tips that rotate every TIP_MS while the box is empty (Grok-style, Proposed
   16 Oct 2026). Reduced motion: the first tip stays. mentions: [{ id, label, kind, sub }]. Typing @ opens a picker of accounts,
   people, teammates and files (mentions.js); a pick inserts '@Name ' as text. Slash commands (assist.js COMMANDS) work as before.
   + (Proposed, 18 Oct 2026): Add files (simulated chips), Saved prompts and Skills (ComposerPlus.jsx). A prompt or skill replaces the
   draft and waits for Send. Files clear on send. The demo's read-only composer keeps a plain +. */
const TIP_MS = 4000
/* Mode hover cards (8 Dec 2026, fourth review): what each mode does and what it never does, in the user's words. */
const MODE_CARDS = {
  agent: { icon: 'ai-mark', title: 'Agent', line: 'Raya does the work for you.', points: [
    ['agents', 'Picks the right agent for each ask. Type @ to choose one yourself'],
    ['edit', 'Drafts emails, updates records and runs multi-step tasks'],
    ['inbox', 'Every change waits in Inbox until you approve it'],
  ] },
  ask: { icon: 'chat', title: 'Ask', line: 'Raya answers. Nothing changes.', points: [
    ['search', 'Answers from your deals, emails, meetings and notes'],
    ['lock', 'Read only: nothing is edited, created or sent'],
  ] },
}
function ModeCard({ card, who, picker }) {
  /* Eleventh review (8 Dec 2026): the mode explanation is a tooltip in the HMS reference style: inverse surface, no stroke, an
     arrow that points at the mode, a title line and 2 or 3 short points. Raya picks the agent, so there is no agent dropdown. */
  return <HoverCardContent side="top" align="center" sideOffset={10} data-composer-mode-card="">
    <span data-mode-card-head=""><span data-mode-card-icon=""><RayaIcon name={card.icon} size="sm" variant="bulk" /></span><b>{card.title}</b><small>{card.line}</small></span>
    <ul>{card.points.map(([icon, text]) => <li key={text}><RayaIcon name={icon} size="xs" />{text}</li>)}</ul>
    {picker && <small data-mode-card-foot="">Working as <b>{who ?? 'Raya'}</b>{who ? '' : ', who picks the right agent'}. Hover the arrow to choose.</small>}
  </HoverCardContent>
}
// A tip's / and @ render as small keys, so the shortcut stands out from the sentence.
const tipKeys = text => String(text).split(/(^|\s)([/@])(?=\s)/).map((part, i) => part === '/' || part === '@' ? <kbd key={i} data-tip-key="">{part}</kbd> : part)
const COMPOSER_MODES = [
  { id: 'teammate', label: 'Agent', sub: 'Does the work. Changes wait for your approval.' },
  { id: 'ask', label: 'Ask only', sub: 'Answers questions. Changes nothing.' },
]
// plain (11 Nov 2026, the onboarding): the text, 1 button to attach a file (drop and paste work too), the mic and Send. No menu of
// sample files and no mode.
export function Composer({ onSend, onCommand, placeholder = 'Ask Raya', autoFocus, initial = '', big, onTyping, onText, disabled, value, readOnly, tabIndex, mentions, inputRef, running, onStop, plain, teammates = [] }) {
  const [own, setV] = useState(initial)
  const [files, setFiles] = useState([])
  const put = t => { setV(t); requestAnimationFrame(() => { const el = ref.current; if (!el) return; el.focus(); el.setSelectionRange(t.length, t.length); setCaret(t.length) }) }
  const v = value ?? own
  const ref = useRef(), host = useRef()
  const modern = flags.shell && !plain && !readOnly
  const [selectedTeammate, setSelectedTeammate] = useState('')
  const teammate = teammates.find(item => item.id === selectedTeammate)
  const language = 'en-IN'
  const { mic, micNote, dictate, cancel: cancelDictation } = useDictation(v, setV, () => ref.current?.focus(), language)
  // Mic problems (blocked, unsupported) are a toast with a retry, not a line inside the box (8 Dec 2026 review). Legacy keeps its line.
  const store = useStore()
  const micError = modern && micNote && !micNote.startsWith('Listening') ? micNote : ''
  useEffect(() => { if (micError) store?.notify?.(micError, { label: 'Try again', onClick: dictate }) }, [micError])
  const recording = modern && mic === 'on'
  const [hi, setHi] = useState(0), [shut, setShut] = useState(false), [caret, setCaret] = useState(0)
  const tips = Array.isArray(placeholder) ? placeholder : null
  const still = useMedia('(prefers-reduced-motion: reduce)')
  const [tip, setTip] = useState(0)
  useEffect(() => { if (!tips || still || v) return; const id = setInterval(() => setTip(i => (i + 1) % tips.length), TIP_MS); return () => clearInterval(id) }, [tips?.length, still, !v])
  const shownTip = tips ? tips[still ? 0 : tip % tips.length] : placeholder
  useEffect(() => { if (inputRef) inputRef.current = ref.current })
  // Never take focus from an open dialog or drawer (9 Nov 2026): Home's ask box re-mounted after an approval and pulled focus out of the
  // Approvals drawer, so Escape no longer closed it. It focuses only when focus is on the page itself, or already inside the composer's region.
  useEffect(() => { if (!autoFocus) return; const a = document.activeElement
    const box = a && a !== document.body && a.closest?.('[role="dialog"], .approvals-drawer, .modal, aside.side-chat')
    if (box && !box.contains(ref.current)) return // focus sits in another region: leave it there
    ref.current?.focus() }, [autoFocus])
  // The composer grows with its text up to 220px: measured at auto, then set as --textarea-height (styles.css .composer textarea).
  useEffect(() => { const el = ref.current; if (!el) return; el.style.setProperty('--textarea-height', 'auto'); el.style.setProperty('--textarea-height', Math.min(el.scrollHeight, 220) + 'px'); onTyping?.(!!v); onText?.(v) }, [v])
  const word = onCommand && !readOnly && !recording && /^\/\S*$/.test(v) ? v.toLowerCase() : null
  const cmds = word != null && !shut ? COMMANDS.filter(c => c[0].startsWith(word)) : []
  // An @ right before the caret, at the start or after a space: the word after it filters the picker.
  const at = mentions?.length && !readOnly && !recording && !cmds.length ? /(?:^|\s)@([\w'-]*)$/.exec(v.slice(0, caret)) : null
  const q = at ? at[1].toLowerCase() : ''
  const picks = at && !shut ? mentions.filter(m => !q || m.label.toLowerCase().split(/[\s,]+/).some(w => w.startsWith(q)) || m.label.toLowerCase().startsWith(q)).slice(0, 6) : []
  useEffect(() => { setHi(0); setShut(false) }, [word, at?.[0]])
  // Files go with the message (18 Oct 2026): a message can be only files. Sample files (the picker) carry no text, as before.
  const ready = files.filter(f => !f.error)
  // 1 send per typed message: 2 clicks in the same tick read the same value before it clears.
  const sending = useRef(false)
  const submit = () => {
    const t = v.trim(); if ((!t && !ready.length) || disabled || readOnly || sending.current || recording) return
    sending.current = true; requestAnimationFrame(() => { sending.current = false })
    if (onCommand && t.startsWith('/') && !ready.length) { setV(''); onCommand(t); return }
    onSend(t || (ready.length === 1 ? `Look at ${ready[0].name}` : `Look at these ${ready.length} files`), { mode, ...(quiet ? { effort: research ? 'deep' : effort, research, appsOff } : {}), ...(modern && mode === 'teammate' && teammate && !ready.length ? { teammateId: teammate.id } : {}), ...(ready.length ? { files: ready.map(fileMeta) } : {}) }); setV(''); setFiles([])
  }
  // Upload from the computer, drop on the composer, or paste. Read in the browser (uploads.js); at most MAX_FILES per message.
  const fileIn = useRef(), [drag, setDrag] = useState(false)
  const addFiles = async list => {
    const picked = [...(list || [])]; if (!picked.length || readOnly || recording) return
    const read = await Promise.all(picked.slice(0, Math.max(0, MAX_FILES - files.length)).map(readUpload))
    setFiles(f => [...f, ...read].slice(0, MAX_FILES)); ref.current?.focus()
  }
  const dropProps = readOnly ? {} : {
    onDragOver: e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); setDrag(true) } },
    onDragLeave: e => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false) },
    onDrop: e => { if (e.dataTransfer?.files?.length) { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) } },
  }
  const [mode, setMode] = useState('teammate'), modeLabel = COMPOSER_MODES.find(m => m.id === mode).label
  // Thread shell (9 Dec 2026): no Agent / Ask switch. One input; the effort picker, Research and per-thread connectors go with it.
  const quiet = modern && threadShell
  const [effort, setEffort] = useEffort()
  const [research, setResearch] = useState(false)
  const [appsOff, setAppsOff] = useState([])
  // A command with an argument (/disconnect) fills in and waits for it. The rest run at once.
  const pick = c => { if (c[2]) { setV(c[0] + ' '); ref.current?.focus() } else { setV(''); onCommand(c[0]) } }
  const mention = m => {
    const start = caret - at[1].length - 1, next = v.slice(0, start) + '@' + m.label + ' ' + v.slice(caret)
    setV(next); const c = start + m.label.length + 2
    requestAnimationFrame(() => { ref.current?.focus(); ref.current?.setSelectionRange(c, c); setCaret(c) })
  }
  const list = cmds.length ? cmds : picks
  const onKey = e => {
    // The 'no match' note under an @ closes on Escape too, like the list.
    if (e.key === 'Escape' && at && !shut && !list.length) { e.preventDefault(); setShut(true); return }
    if (list.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setHi(i => (i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length); return }
      if (e.key === 'Escape') { e.preventDefault(); setShut(true); return }
      if (cmds.length && ((e.key === 'Enter' && !e.shiftKey && v.trim() !== cmds[hi][0]) || e.key === 'Tab')) { e.preventDefault(); pick(cmds[hi]); return }
      if (picks.length && ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab')) { e.preventDefault(); mention(picks[hi]); return }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() }
  }
  const track = e => setCaret(e.target.selectionStart ?? e.target.value.length)
  const [focused, setFocused] = useState(false)
  return (
    <div ref={host} className={'composer' + (big ? ' big' : '') + (drag ? ' drop' : '')}
      data-raya-composer={modern ? '' : undefined} data-tc-quiet={quiet ? '' : undefined}
      data-composer-state={modern ? (recording ? 'listening' : running ? 'thinking' : 'idle') : undefined}
      onFocus={modern ? () => setFocused(true) : undefined}
      onBlur={modern ? event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) } : undefined}
      onClick={modern ? event => {
        if (mic !== 'on' && !event.target.closest('textarea, button, input, a, [role="menu"], [role="listbox"]')) ref.current?.focus()
      } : undefined} {...dropProps}>
      {/* Seventh review (8 Dec 2026): the edge is the FrameBorder light (#5227FF into #FF9FFC), kept subtle: a fine line, a
          narrow inner glow, 2 slow idle swells. At rest it is only the line; the inner glow
          comes in while the box is focused or Raya works. A click on the box sends a pulse round it; while Raya works it flows faster. */}
      {/* Tenth review (8 Dec 2026): at rest the light is calmer (fainter line, softer and fewer swells) so it reads as an edge, not
          smoke; focus and work bring it back to full. */}
      {modern && !quiet && <FrameBorder radius={22} lineWidth={1} glow={focused || running ? 0.35 : 0} glowWidth={44} noise={focused || running ? 0.5 : 0.25}
        flowSpeed={running ? 3 : 0.8} idlePulses={running ? 5 : focused ? 2 : 1} idleStrength={running ? 1.4 : focused ? 0.9 : 0.45}
        intensity={focused || running ? 0.9 : 0.55} opacity={focused || running ? 1 : 0.75} />}
      {drag && <div className="composer-drop" aria-hidden="true"><Icon name="up" />Drop files to attach</div>}
      <input ref={fileIn} type="file" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
      {cmds.length > 0 && <div className="cmd-popover" role="listbox" aria-label="Commands">
        {cmds.map((c, i) => <button key={c[0]} type="button" role="option" aria-selected={i === hi} className={'cmd-item' + (i === hi ? ' on' : '')} onMouseDown={e => e.preventDefault()} onClick={() => pick(c)}><b>{c[0]}{c[2] ? ' <app>' : ''}</b><span className="muted">{c[1]}</span></button>)}
        <small className="faint cmd-foot">Works in any chat. Nothing goes without a confirm.</small>
      </div>}
      {picks.length > 0 && <div className="cmd-popover at-popover" role="listbox" aria-label="Companies, people and agents">
        {picks.map((m, i) => <button key={m.kind + m.id} type="button" role="option" aria-selected={i === hi} className={'cmd-item at-item' + (i === hi ? ' on' : '')} onMouseDown={e => e.preventDefault()} onClick={() => mention(m)}>
          {m.face || <span className="at-icon"><Icon name={m.kind === 'account' ? 'accounts' : m.kind === 'file' ? 'file' : 'user'} /></span>}<b className="truncate">{m.label}</b><span className="muted truncate">{m.sub}</span></button>)}
        <small className="faint cmd-foot">Up and down to move, Enter to add.</small>
      </div>}
      {at && !shut && !picks.length && <div className="cmd-popover at-popover" role="status"><small className="faint cmd-foot">No company, person or agent starts with “{at[1]}”.</small></div>}
      {!readOnly && (!modern || mic !== 'on') && <FileChips files={files} onRemove={id => setFiles(f => f.filter(x => x.id !== id))} />}
      {modern && tips && !v && !recording && <span data-composer-tip="" aria-hidden="true">{tip > 0 && !still && <span key={'out' + tip} data-tip-out="">{tipKeys(tips[(tip - 1) % tips.length])}</span>}<span key={tip}>{tipKeys(shownTip)}</span></span>}
      <textarea ref={ref} rows={1} value={v} placeholder={modern && tips ? '' : shownTip} aria-placeholder={modern && tips ? tips[0] : undefined} aria-label="Message" readOnly={readOnly || recording} tabIndex={tabIndex} onChange={e => { setV(e.target.value); track(e) }} onPaste={e => { if (e.clipboardData?.files?.length) { e.preventDefault(); addFiles(e.clipboardData.files) } }} onKeyDown={onKey} onKeyUp={track} onClick={track} />
      {quiet ? <div data-raya-composer-toolbar="" data-tc-toolbar="">
        {recording ? <VoiceBar hostRef={host} onDone={dictate} onCancel={cancelDictation} /> : <>
          <ComposerAdd onUpload={() => fileIn.current?.click()} full={files.length >= MAX_FILES} onInsert={put} tabIndex={tabIndex}
            research={research} onResearch={setResearch} off={appsOff} onToggleApp={name => setAppsOff(list => list.includes(name) ? list.filter(item => item !== name) : [...list, name])} />
          {research && <button type="button" data-tc-chip="" onClick={() => setResearch(false)} aria-label="Turn off Research" tabIndex={tabIndex}>Research</button>}
          <span data-composer-spacer="" />
          <EffortPicker effort={effort} onEffort={setEffort} tabIndex={tabIndex} />
          <button type="button" data-tc-button="" aria-label="Dictate" title="Dictate" tabIndex={tabIndex} onClick={dictate}><Mic aria-hidden="true" /></button>
          {running && onStop
            ? <button type="button" data-tc-send="" data-stop="" aria-label="Stop Raya" title="Stop" tabIndex={tabIndex} onClick={onStop}><Square aria-hidden="true" /></button>
            : <button type="button" data-tc-send="" aria-label="Send" title="Send" tabIndex={tabIndex} disabled={(!v.trim() && !ready.length) || disabled} onClick={submit}><ArrowUp aria-hidden="true" /></button>}
        </>}
      </div> : modern ? <div data-raya-composer-toolbar="">
        {recording ? <VoiceBar hostRef={host} onDone={dictate} onCancel={cancelDictation} /> : <>
          {/* Second review (8 Dec 2026): 1 inset tray of tactile controls, after the "Describe your task" reference. Add, the mode as a
              segmented control (Agent or Ask, each explained in its tooltip) and, when there are teammates, 1 small button to pick who
              answers. Mic and Send sit apart on the right. */}
          {/* Third review (8 Dec 2026): Attach stands alone (a clip, not part of the mode). The mode is a segmented control (after the
              HMS reference): Agent or Ask. Agent carries its own small menu to choose which agent answers (Raya routes by default). */}
          {/* Fourth review (8 Dec 2026): each mode explains itself in a hover card (what it does, what it never does). The agent
              picker opens on hover or click of the arrow and says who each agent is and what they are best at. */}
          <div data-composer-seg="" role="radiogroup" aria-label="Raya mode" style={{ '--seg-index': COMPOSER_MODES.findIndex(m => m.id === mode) }}>
            <span data-composer-seg-thumb="" aria-hidden="true" />
            {COMPOSER_MODES.map(m => m.id === 'ask'
              ? <HoverCard key={m.id} openDelay={350} closeDelay={80}>
                  <HoverCardTrigger asChild>
                    <button type="button" role="radio" aria-checked={mode === m.id} aria-description={MODE_CARDS.ask.line} tabIndex={tabIndex} onClick={() => setMode(m.id)}>
                      <RayaIcon name="chat" size="sm" variant={mode === m.id ? 'bulk' : 'linear'} />Ask</button>
                  </HoverCardTrigger>
                  <ModeCard card={MODE_CARDS.ask} />
                </HoverCard>
              : <span key={m.id} data-composer-seg-agent="">
                  <HoverCard openDelay={350} closeDelay={80}>
                    <HoverCardTrigger asChild>
                      <button type="button" role="radio" aria-checked={mode === m.id} aria-description={MODE_CARDS.agent.line} tabIndex={tabIndex} onClick={() => setMode(m.id)}>
                        <RayaIcon name="ai-mark" size="sm" variant={mode === m.id ? 'bulk' : 'linear'} /><span data-composer-who-name="">{teammate ? teammate.label.split(' ')[0] : 'Agent'}</span></button>
                    </HoverCardTrigger>
                    <ModeCard card={MODE_CARDS.agent} />
                  </HoverCard>
                </span>)}
          </div>
          <span data-composer-spacer="" />
          <div data-composer-output="">
            {/* Seventh review (8 Dec 2026): the left holds only the mode (Agent or Ask). Attach sits with the other inputs, beside the mic. */}
            <PlusMenu bare text={v} onInsert={put} files={files} onFiles={setFiles} onUpload={() => fileIn.current?.click()} full={files.length >= MAX_FILES} tabIndex={tabIndex} />
            <button type="button" data-composer-mic="" aria-label="Dictate" title="Dictate" tabIndex={tabIndex} onClick={dictate}><RayaIcon name="mic" size="sm" variant="bulk" /></button>
            {running && onStop
              ? <button type="button" data-composer-send="" data-stop="" aria-label="Stop Raya" title="Stop Raya" tabIndex={tabIndex} onClick={onStop}><RayaIcon name="stop" variant="bold" size="sm" /></button>
              : <button type="button" data-composer-send="" aria-label="Send" title="Send" tabIndex={tabIndex} disabled={(!v.trim() && !ready.length) || disabled} onClick={submit}><RayaIcon name="send" size="sm" variant="bold" /></button>}
          </div>
        </>}
      </div> : <div className="row composer-bar">
        {plain ? <button type="button" className="icon-button" aria-label="Attach a file" title="Attach a file, or drop it here" tabIndex={tabIndex} disabled={files.length >= MAX_FILES} onClick={() => fileIn.current?.click()}><Icon name="plus" /></button>
          : readOnly ? <button className="icon-button" aria-label="Add context" tabIndex={tabIndex}><Icon name="plus" /></button>
          : <PlusMenu text={v} onInsert={put} files={files} onFiles={setFiles} onUpload={() => fileIn.current?.click()} full={files.length >= MAX_FILES} tabIndex={tabIndex} />}
        <span className="grow" />
        {/* Mode (18 Oct 2026): Teammate does the work and queues changes for approval; Ask only answers and changes nothing. Sent with the message. */}
        {!plain && <Menu align="right up" width={260} items={COMPOSER_MODES.map(m => ({ label: m.label, sub: m.sub, check: mode === m.id, onClick: () => setMode(m.id) }))}
          trigger={({ toggle, open }) => <button className="mode-pill" aria-label={'Mode: ' + modeLabel} aria-haspopup="menu" aria-expanded={open} disabled={readOnly} tabIndex={tabIndex} onClick={toggle}>{modeLabel}<Icon name="chev" /></button>} />}
        <button className={'icon-button' + (mic === 'on' ? ' on' : '')} aria-label={mic === 'on' ? 'Stop dictation' : 'Dictate'} aria-pressed={mic === 'on'} disabled={readOnly} tabIndex={tabIndex} onClick={dictate}><Icon name="mic" /></button>
        {/* running + onStop: Raya is working, so the same slot stops her. It goes back to Send when she is done. */}
        {running && onStop ? <button type="button" className="send stop" aria-label="Stop Raya" title="Stop" tabIndex={tabIndex} onClick={onStop}><Icon name="stop" fill /></button>
          : <button className={'send' + (v.trim() || ready.length ? ' ready' : '')} aria-label="Send" disabled={(!v.trim() && !ready.length) || disabled || readOnly} tabIndex={tabIndex} onClick={submit}><Icon name="up" /></button>}
      </div>}
      {micNote && !modern && <small className="muted composer-note" role="status">{micNote}</small>}
      {!modern && mode === 'ask' && !micNote && <small className="muted composer-note">Ask only: Raya answers and changes nothing.</small>}
    </div>
  )
}

/* Lettered choices (Proposed, 16 Oct 2026, after Grok's in-chat questions): the standard for any question asked in a chat.
   options: [{ value, label, sub? }]. A, B, C… on the left; tap or press the letter to pick, Enter or Submit to answer. Once answered
   (picked) the card stays as a record: the answer is marked and nothing can be picked again. onDismiss adds a close button. */
const LETTERS = 'ABCDEFGHIJ'
export function Choices({ question, note, options, picked, onSubmit, onDismiss, autoFocus, label, submitLabel = 'Submit', initial, multi, emptyLabel = 'None of these' }) {
  // In the shell, every question is the agent-blocks choice: radio rows on tonal wells, no strokes (Dec 2026 review).
  if (flags.shell) return <ChoiceBlock onDismiss={onDismiss} send={(_action, { value }) => onSubmit(value)}
    b={{ question, note, label, options, multi, value: initial, done: picked ?? undefined, autoFocus, emptyLabel, submit: { label: submitLabel } }} />
  // multi (11 Nov 2026, the onboarding): any number of options. A letter or a tap toggles one; Enter or the button answers with the
  // list, which may be empty (the button then says emptyLabel). The answer is an array.
  const [sel, setSel] = useState(initial ?? (multi ? [] : null))
  const box = useRef()
  const done = picked != null
  useEffect(() => { if (autoFocus && !done) box.current?.focus({ preventScroll: true }) }, [autoFocus, done])
  const has = v => multi ? sel.includes(v) : sel === v
  const tap = v => setSel(multi ? (sel.includes(v) ? sel.filter(x => x !== v) : [...sel, v]) : v)
  const go = () => { if (!done && (multi || sel != null)) onSubmit(sel) }
  const onKey = e => {
    if (done || e.metaKey || e.ctrlKey || e.altKey) return
    const i = LETTERS.indexOf(e.key.toUpperCase())
    if (e.key.length === 1 && i >= 0 && i < options.length) { e.preventDefault(); tap(options[i].value); return }
    if (e.key === 'Enter' && (multi || sel != null)) { e.preventDefault(); go() }
  }
  return (
    <div className={'choices' + (done ? ' done' : '')} ref={box} tabIndex={done ? -1 : 0} onKeyDown={onKey} role="group" aria-label={label || question || 'Choose 1'}>
      {(question || onDismiss) && <div className="choices-head">{question && <b className="grow">{question}</b>}{onDismiss && !done && <button className="icon-button sm" aria-label="Dismiss" onClick={onDismiss}><Icon name="x" /></button>}</div>}
      {note && <small className="muted choices-note">{note}</small>}
      <div className="choices-list" role={multi ? 'group' : 'radiogroup'} aria-label={label || question || 'Options'}>
        {options.map((o, i) => { const on = done ? picked === o.value : has(o.value); return (
          <button key={String(o.value)} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} disabled={done && !on} className={'choice' + (on ? ' on' : '')} onClick={() => { if (!done) tap(o.value) }} onDoubleClick={() => { if (!done && !multi) onSubmit(o.value) }}>
            <span className="choice-key" aria-hidden="true">{LETTERS[i]}</span><span className="grow min-width-0">{o.label}{o.sub && <small className="muted block">{o.sub}</small>}</span>{on && <Icon name="check" />}
          </button>
        ) })}
      </div>
      {!done && <div className="choices-foot"><small className="faint grow choices-hint">{multi ? 'Letters, then Enter' : 'Letter, then Enter'}</small><button type="button" className="btn sm secondary" disabled={!multi && sel == null} onClick={go}>{multi && !sel.length ? emptyLabel : submitLabel}</button></div>}
    </div>
  )
}

// Workspace currency (locale.js, 9 Nov 2026): $45K, ₹45K, €1.2M.
export const money = fmtMoneyShort

/* Meter (23 Oct 2026): the 1 bar for an amount of a whole (styles/meter.css). A native <progress>, so no inline style.
   label names it for screen readers; a meter whose number is printed beside it passes no label and is hidden from them.
   size: small, medium, large. tone: brand, success, warning, danger, neutral, faint. layer and marker are for MeterStack. */
export function Meter({ value = 0, max = 100, size = 'medium', tone = 'brand', label, layer, marker, className = '' }) {
  const top = max > 0 ? max : 1
  return <progress className={`meter meter-size-${size} meter-tone-${tone}${layer ? ' meter-layer' : ''}${marker ? ' meter-marker' : ''}${className ? ' ' + className : ''}`}
    value={Math.max(0, Math.min(value, top))} max={top} aria-label={label} aria-hidden={label ? undefined : true} />
}
/* MeterStack: a base meter with layers over it (stacked parts, or a marker line). Children are Meters with layer or marker set. */
export const MeterStack = ({ className = '', children }) => <span className={'meter-stack' + (className ? ' ' + className : '')}>{children}</span>
