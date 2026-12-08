import type { ReactNode } from 'react'

/* Page-shaped loading states (Dec 2026 review: "loading states and lazy loaders should be as per the page structure only").
   Each skeleton copies the real page's anatomy, so nothing jumps when the content lands:
   InboxSkeleton  = section tag + decision cards (header, 1-line body, Why row, footer)
   BoardSkeleton  = toolbar + stage lanes of deal cards
   TableSkeleton  = toolbar + header row + rows
   Screen readers hear 1 "Loading" per skeleton; the bars themselves are hidden. */

function Bar({ w, strong, h }: { w?: string; strong?: boolean; h?: 'tile' | 'button' | 'chip' | 'line' }) {
  return <span data-sk-bar={h ?? 'line'} data-sk-strong={strong || undefined} style={w ? { inlineSize: w } : undefined} />
}

export function InboxCardSkeleton() {
  return <div data-sk-card="" aria-hidden="true">
    <div data-sk-row="head"><Bar h="tile" /><Bar w="32%" strong /><Bar h="chip" /><span data-sk-grow="" /><Bar w="3.5rem" /></div>
    <div data-sk-row="body"><Bar h="tile" /><Bar w="12%" /><Bar w="18%" /><Bar w="22%" /></div>
    <div data-sk-row="why"><Bar w="14%" /><Bar w="26%" /><span data-sk-grow="" /><Bar h="chip" /></div>
    <div data-sk-row="foot"><Bar h="button" w="4.5rem" /><span data-sk-grow="" /><Bar h="button" w="4rem" /><Bar h="button" w="5.5rem" /></div>
  </div>
}

export function SectionTagSkeleton() {
  return <div data-sk-row="tag" aria-hidden="true"><Bar h="chip" w="9rem" /><span data-sk-rule="" /></div>
}

export function Loading({ label = 'Loading', children, ...rest }: { label?: string; children: ReactNode; [key: `data-${string}`]: string | undefined }) {
  return <div role="status" aria-live="polite" aria-busy="true" data-sk-root="" {...rest}>
    <span className="sr-only">{label}</span>{children}
  </div>
}

export function InboxSkeleton({ cards = 3, toolbar = true }: { cards?: number; toolbar?: boolean }) {
  return <Loading label="Loading your inbox" data-sk-page="inbox">
    {toolbar && <div data-sk-row="toolbar" aria-hidden="true"><Bar h="button" w="22rem" /><span data-sk-grow="" /><Bar h="button" w="18rem" /><Bar h="button" w="8rem" /></div>}
    <SectionTagSkeleton />
    {Array.from({ length: cards }, (_, i) => <InboxCardSkeleton key={i} />)}
  </Loading>
}

export function DealCardSkeleton() {
  return <div data-sk-deal="" aria-hidden="true">
    <div data-sk-row="head"><Bar w="58%" strong /><span data-sk-grow="" /></div>
    <div data-sk-row="body"><Bar h="tile" /><Bar w="46%" /></div>
    <div data-sk-row="foot"><Bar w="38%" strong /><Bar h="chip" /><span data-sk-grow="" /><Bar h="tile" /></div>
  </div>
}

export function BoardSkeleton({ lanes = 5 }: { lanes?: number }) {
  return <Loading label="Loading the board" data-sk-page="board">
    <div data-sk-lanes="" aria-hidden="true">
      {Array.from({ length: lanes }, (_, lane) => <div key={lane} data-sk-lane="">
        <div data-sk-row="head"><Bar w="45%" strong /><span data-sk-grow="" /><Bar w="22%" /></div>
        {Array.from({ length: 3 - (lane % 2) }, (_, i) => <DealCardSkeleton key={i} />)}
      </div>)}
    </div>
  </Loading>
}

export function TableSkeleton({ rows = 8, columns = 5 }: { rows?: number; columns?: number }) {
  const cells = Array.from({ length: columns }, (_, i) => i)
  return <Loading label="Loading the table" data-sk-page="table">
    <div data-sk-table="" aria-hidden="true">
      <div data-sk-tr="head">{cells.map(i => <Bar key={i} w={i ? '50%' : '70%'} strong />)}</div>
      {Array.from({ length: rows }, (_, r) => <div key={r} data-sk-tr="">{cells.map(i => <Bar key={i} w={`${40 + ((r * 7 + i * 13) % 45)}%`} />)}</div>)}
    </div>
  </Loading>
}

/* The route fallback: picks the skeleton that matches the page being opened, from the hash. Anything without a shape of its own
   gets the generic page outline it had before. */
export type PageShape = 'inbox' | 'board' | 'table' | 'page'
export function routeShape(hash: string): PageShape | null {
  const path = hash.replace(/^#/, '')
  if (path === '' || path === '/' || /^\/(home|chat|c)\b/.test(path)) return null // Home and chats have no page header
  if (/^\/(inbox|review)\b/.test(path)) return 'inbox'
  if (/layout=board/.test(path)) return 'board'
  if (/^\/pipeline\b/.test(path)) return /layout=table/.test(path) ? 'table' : 'board'
  if (/^\/(companies|people|leads|records|accounts|contacts|events|crm|meetings|deals)\b/.test(path)) return 'table'
  return 'page'
}

/* 8 Dec 2026 (user): the shimmer covers the page header too. The masthead matches the compact header (icon tile, title, count,
   actions), then the section tabs, then the toolbar (search left, controls right), so nothing moves when the page lands. */
export function PageShapeSkeleton({ shape }: { shape: PageShape }) {
  const list = shape === 'board' || shape === 'table'
  return <div data-sk-shell="">
    <div data-sk-head="" aria-hidden="true">
      <div data-sk-row="masthead"><Bar h="tile" /><Bar w="7rem" strong /><Bar h="chip" w="1.5rem" /><span data-sk-grow="" /><Bar h="button" w="6.5rem" /><Bar h="button" w="7.5rem" /></div>
      {list && <div data-sk-row="tabs"><Bar w="4.5rem" /><Bar w="5.5rem" /></div>}
    </div>
    <div data-sk-body="">
      {list && <div data-sk-row="toolbar" aria-hidden="true"><Bar h="button" w="18rem" /><span data-sk-grow="" /><Bar h="button" w="5rem" /><Bar h="button" w="9rem" /></div>}
      {shape === 'inbox' ? <InboxSkeleton /> : shape === 'board' ? <BoardSkeleton lanes={4} /> : shape === 'table' ? <TableSkeleton /> : <Loading label="Loading the page">
        {[1, 2, 3].map(i => <div key={i} data-sk-row="block" aria-hidden="true"><Bar h="tile" /><Bar w={`${30 + i * 12}%`} strong /><span data-sk-grow="" /><Bar w="12%" /></div>)}
      </Loading>}
    </div>
  </div>
}
