import { useEffect, useSyncExternalStore } from 'react'
import { Download, X } from '@/components/icons'

/* Canvas beside a thread (9 Dec 2026, client: "clicking a card should open it like Claude's canvas, beside the chat"). A file or table
   a reply produced opens in a panel to the right of the thread; the thread narrows and stays usable. It lives outside the store, so
   it is never saved, and it closes when the page changes or on Escape. */
export type CanvasContent = { kind: 'table'; title: string; meta?: string; rows: Record<string, string>[]; onDownload?: () => void }
  // A live slot (seventh session): a card in the thread portals its working view in here (the import review), keeping its own state.
  | { kind: 'slot'; id: string; title: string; meta?: string; foot?: boolean }

let current: CanvasContent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(fn => fn())
export const openCanvas = (content: CanvasContent) => { current = content; emit() }
export const closeCanvas = () => { if (current) { current = null; emit() } }
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
// The slot's DOM node, for createPortal from the card that owns it.
let slot: HTMLElement | null = null
const setSlot = (el: HTMLElement | null) => { if (el !== slot) { slot = el; emit() } }
export const useCanvasSlot = () => useSyncExternalStore(subscribe, () => slot)
export const useCanvas = () => useSyncExternalStore(subscribe, () => current)

export function CanvasPanel({ path }: { path: string }) {
  const canvas = useCanvas()
  useEffect(() => { closeCanvas() }, [path])
  useEffect(() => {
    if (!canvas) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="dialog"], [role="menu"]')) closeCanvas() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canvas])
  if (!canvas) return null
  if (canvas.kind === 'slot') return <section data-ts-canvas="" data-canvas-slot-of={canvas.id} aria-label={canvas.title}>
    <header data-ts-canvas-head="">
      <span data-ts-canvas-title=""><strong>{canvas.title}</strong>{canvas.meta && <small>{canvas.meta}</small>}</span>
      <button type="button" data-ts-canvas-close="" aria-label="Close" title="Close (Esc)" onClick={closeCanvas}><X aria-hidden="true" /></button>
    </header>
    <div data-ts-canvas-slot="" ref={setSlot} />
  </section>
  const cols = [...new Set(canvas.rows.flatMap(row => Object.keys(row)))]
  return <section data-ts-canvas="" aria-label={canvas.title}>
    <header data-ts-canvas-head="">
      <span data-ts-canvas-title=""><strong>{canvas.title}</strong>{canvas.meta && <small>{canvas.meta}</small>}</span>
      {canvas.onDownload && <button type="button" data-ts-canvas-action="" onClick={canvas.onDownload}><Download aria-hidden="true" />Download</button>}
      <button type="button" data-ts-canvas-close="" aria-label="Close" title="Close (Esc)" onClick={closeCanvas}><X aria-hidden="true" /></button>
    </header>
    <div data-ts-canvas-body="" tabIndex={0}>
      <table data-ts-canvas-table="">
        <thead><tr>{cols.map(col => <th key={col} scope="col">{col}</th>)}</tr></thead>
        <tbody>{canvas.rows.map((row, i) => <tr key={i}>{cols.map(col => <td key={col}>{row[col] || ''}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </section>
}
