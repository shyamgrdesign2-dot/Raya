import { useState } from 'react'
import { RayaThemeScope, useTheme } from '@/app/providers/raya-theme-provider'
import { BrandMark } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { AgentReply } from './agent-blocks'
import { AGENT_BLOCK_EXAMPLES } from './examples'

/* #/ds/agent-blocks (client, 9 Dec 2026): the agent blocks on their own page, for the team to read without the full design system.
   How it works in ASCII, then every block: what it is for, a live render, and the exact JSON an agent emits. */

const ARCH = `  AGENT (LLM + tools)                    RAYA UI (React)
  ───────────────────                    ───────────────
  reads CRM, email, calendar
  decides what to say and ask
            │
            │ emits a reply: a list of items (JSON)
            ▼
  [ { type: "text", text: "..." },       ──►  AgentReply
    { type: "card", title, icon,               │  one turn: Raya's avatar + items in order
      blocks: [ { type: "rows" },              │
                { type: "fields" },            ├── text      → a plain paragraph
                { type: "actions" } ] } ]      └── card      → AgentCard (title, status, footer)
                                                     │
                                                     └── blocks[] → BLOCKS[type] renders each one
                                                           rows · fields · diff · question · choices
                                                           plan · progress · live · found · about
                                                           stats · trend · bars · donut · funnel · table
                                                           connect · upload · import · teammate · phone
            ▲                                          │
            │ the user clicks a control                │
            └──── onAction(name, context) ◄────────────┘
                  e.g. { name: "approve", context: { id: "d0" } }
                  the agent continues; nothing sends or changes without it

  Rules: data only (no HTML from the agent) · design tokens only · every write asks first · Undo after every decision`

// What each example is for, in one or two lines.
const DOC = {
  'email-approval': 'Drafts waiting for a yes. Each card shows the email; Approve sends it, Edit opens it, and nothing goes out without a click.',
  variants: 'Raya offers versions of one thing (subject lines, openers). One is marked Recommended; the user picks one.',
  held: 'A send Raya held back, with the reason per person (no email, opted out) and a fix for each row.',
  'record-change': 'A CRM edit as before and after. Approve writes it; Undo appears right after.',
  question: 'Raya needs one answer to go on. Single choice, with an optional free reply.',
  multi: 'Pick several (which accounts, which fields). The confirm button counts the picks.',
  plan: 'What Raya will do, step by step, before doing it. The user approves the plan, not each step.',
  rfp: 'A long job in progress: steps done, the current one, and what is left. Stop is always there.',
  forecast: 'A number with a range and the reasons behind it, so the user can judge it, not just read it.',
  evidence: 'A signal (deal at risk, buyer gone quiet) with the emails or notes that prove it, each one openable.',
  merge: 'Two records that look the same. Pick which value wins per field, then merge.',
  rule: 'Raya learned a rule from what the user did. Confirm to keep doing it, or turn it down.',
  failed: 'A run that failed: what broke in plain words, and the one action that fixes it.',
  resolved: 'After a decision the card collapses to one line with what happened and Undo.',
  delete: 'Destructive actions: what will be removed, that it cannot be undone, and a red confirm.',
  connect: 'Connect an app, showing what Raya can read, what it asks before, and what it never does.',
  'connect-states': 'The same connect card while connecting, connected, needing an admin, or failed.',
  upload: 'Add files for a task. Shows type and size limits, and the files already added.',
  import: 'Import a spreadsheet: columns matched, problems flagged, duplicates handled. Nothing saves until Import.',
  teammate: 'Create a background teammate: its job, when it runs, its tools, and what it always asks about.',
  analytics: 'An analytics answer: the takeaway in one line, the key numbers, one chart, and the source.',
  charts: 'Other chart blocks: grouped bars, donut, funnel and a table with "N more".',
  'first-look': 'Onboarding: Raya works through steps live (spinner, then a tick and what it found) and sums up in the footer.',
  about: 'Onboarding: Raya guesses role, company, size and industry. Looks right confirms; Change edits with pills.',
  phone: 'Use Raya from Slack or Telegram: a QR code per app.',
}

export default function AgentBlocksPage() {
  const { resolvedScheme, setScheme } = useTheme()
  const [last, setLast] = useState('')
  return <RayaThemeScope data-raya-ds="">
    <header data-ds-top="">
      <a href="#/ds/agent-blocks"><BrandMark /><span>Raya agent blocks</span></a>
      <nav aria-label="Agent blocks">
        <a href="#/home">Open the prototype</a>
        <Button variant="outline" onClick={() => setScheme(resolvedScheme === 'dark' ? 'light' : 'dark')}>{resolvedScheme === 'dark' ? 'Light' : 'Dark'}</Button>
      </nav>
    </header>
    <main data-ds-content="" data-blocks-doc="">
      <h1>Agent blocks</h1>
      <p>Raya never sends HTML. The agent answers with a short list of items in JSON, and the app draws each one with a fixed component.
        So every answer looks the same everywhere (web, Slack, Telegram), and every action comes back to the agent as a named event.</p>
      <section aria-labelledby="blocks-arch">
        <h2 id="blocks-arch">How it works</h2>
        <pre data-blocks-arch="">{ARCH}</pre>
      </section>
      <nav aria-label="Blocks" data-blocks-toc="">{AGENT_BLOCK_EXAMPLES.map(x => <a key={x.id} href={'#/ds/agent-blocks'} onClick={e => { e.preventDefault(); document.getElementById('b-' + x.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>{x.label}</a>)}</nav>
      <p role="status" data-blocks-last="">{last ? `Action sent: ${last}` : 'Click any control to see the action it sends to the agent.'}</p>
      {AGENT_BLOCK_EXAMPLES.map(x => <section key={x.id} id={'b-' + x.id} aria-labelledby={'h-' + x.id} data-blocks-item="">
        <h2 id={'h-' + x.id}>{x.label}</h2>
        {DOC[x.id] && <p>{DOC[x.id]}</p>}
        <div data-blocks-pair="">
          <div data-blocks-live=""><AgentReply items={x.items} onAction={(name, context) => setLast(`${name} ${JSON.stringify(context)}`)} /></div>
          <pre aria-label="What the agent emits">{JSON.stringify(x.items, null, 2)}</pre>
        </div>
      </section>)}
    </main>
  </RayaThemeScope>
}
