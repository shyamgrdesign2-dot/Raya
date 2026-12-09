# Raya: chat-first shell restructure (plan, 9 Dec 2026)

Direction from the review: scrap the current shell, keep the chat. Raya should work like Claude, Codex or Perplexity: one input, agents doing work in threads, and a minimal, serious UI. Get the UX right; spend little time on aesthetics.

## References and what we take from each

| Reference | What we take |
|---|---|
| Claude (claude.ai and desktop) | Sidebar anatomy, the chat turn (thinking, tool steps, reply), artifacts opening in a side panel, the Connectors settings and browse flow, the + menu in the composer, per-tool permissions |
| Codex / Claude Code desktop | Several agent runs going at once, shown in the sidebar with live status; a task list under the running turn; review before apply |
| zero.inc (AI-native CRM) | The object on the left (table, record), the chat docked on the right; "Thought for 7s" folded; step list; one action card with a single next CTA; a quiet "Add a follow up" composer with an Auto picker |
| Perplexity, Grok, Meta | "Create your first teammate": an agent is made through a short guided chat, not a form |

We copy the patterns, not anyone's name, logo or brand marks.

## Kept as is (moved into the new shell)

- Chat interaction and turn logic (`src/features/conversations`, `src/pages/AgentChat.jsx`, `work-log`)
- Agent blocks and chat cards (`src/features/agent-blocks`), with approve, reject and skip
- Chat animation and the agent characters (`src/features/agent-characters`)
- Data and logic modules (`src/crm.js`, `leadScore.js`, `store.jsx`, and the rest)

## Scrapped

- `src/layouts/shell/app-shell.tsx` sidebar and top bar, the glass Ask dock, the Setup tag, the HMS-style drawers
- The Ask / Agent switch, the moving gradient around the composer
- Records, Automations, Knowledge and Inbox as top-level dashboard pages. The data stays; it opens on the left of a chat or as an artifact.

## New information architecture

The product is an agentic thread app. The thread is the core; everything else is a place a thread reads from or writes to.

```
Sidebar (collapsible, Claude / Codex-like)
  New thread               (primary, top, ⌘N)
  Search                   (⌘K: threads, records, artifacts)
  Projects                 (a folder of threads with shared instructions and files, e.g. "Q1 enterprise push")
  Artifacts                (what Raya made: lists, dashboards, reports, drafts)
  Plugins                  (connectors, skills and teammates, Claude "Customize" style)
  Records                  (Deals, Companies, People, Leads, Meetings as tabs; opens object + thread)
  ─ Running                (threads where an agent is working now, live dot, Codex-style)
  ─ Threads                (recents grouped by day; pin, rename, move to project, delete on hover)
  Profile menu             (Settings, theme, sign out)
```

### Questions inside the thread

When the agent needs a decision it asks in the thread, Codex / Claude Code style: a question card with 2 to 4 options, a recommended first option, multi-select when it fits, and "Other" for free text. Several questions show as a stepper in one card. The run pauses with a "Waiting on you" status in the sidebar until answered.

### Three layouts

1. **Chat only:** a centred thread at reading width, composer at the bottom. This is the home: greeting, composer, 3 or 4 starter suggestions. No dashboard on home.
2. **Object + chat (Zero pattern):** opening a record, list or app puts the object on the left and docks the chat on the right (resizable, can be closed). The chat knows what is open.
3. **Chat + artifact (Claude pattern):** when Raya makes something in a chat (a list, a deal summary, a dashboard), it opens in a right panel with Preview, Code/Data, Copy, Download and Publish to Apps.

### The chat turn (Claude-exact behaviour)

1. The message is sent; the composer locks into Stop.
2. "Thinking" shows with a live timer, then folds to "Thought for Ns" (click to expand).
3. Tool steps stream in as a compact list (Searched 3 sources, Read 12 deals, Scored 48 leads), with the character as the activity mark.
4. The reply streams in. Cards (approval, records, drafts) appear inline.
5. Actions under the reply: Copy, Retry, thumbs, and Open in panel for artifacts.
6. Side effects always wait for approval unless the teammate is set to auto for that tool.

### Composer

- One input. No mode switch. Placeholder changes with context.
- `+` menu: Add files, Add from a record, Connectors (toggle each per chat), Research (deeper run).
- Right side: the Auto picker (Auto, Fast, Deep), mic, send / stop.
- `@` mentions records and teammates; `/` lists skills.

### Connectors (Claude-exact)

- Settings › Connectors: connected list with a status for each and a ⋯ menu (Disconnect, Tool permissions).
- "Browse connectors" dialog: search, categories, cards; a detail view with what it can read and do, then Connect.
- Tool permissions per connector: Always allow, Needs approval, Never.
- The same list is reachable from the composer `+` menu, with per-chat toggles.

### Apps (Claude artifacts)

- The Apps page is a grid of what Raya made, filtered by All, Mine, Shared.
- Opening one shows it full width, with "Continue in chat" docked on the right.

### Teammates (Perplexity flow)

- An empty state with "Create your first teammate".
- Creation is a guided chat: what should it do → when (trigger) → which tools → when to ask first. The result is a teammate card you approve.
- Each teammate page: what it does, its runs (threads), its permissions.

## Visual rules (minimal, serious)

- Neutral surfaces, a single accent, hairline borders, no gradients except a tiny AI mark.
- Rounded containers, no sharp edges; less text, fewer tags.
- Icon set: Lucide, 1.75 stroke, 16px in lists and 18px in the composer.

## Build order (fast)

1. New shell: sidebar, the 3 layouts, routes. Old shell behind `?shell=legacy` until removed.
2. Chat turn: thinking, steps, streaming, stop, actions, using the kept cards and characters.
3. Composer: `+` menu, Auto picker, mentions.
4. Connectors: settings page, browse dialog, permissions.
5. Apps: grid plus the artifact side panel.
6. Records in the object + chat layout.
7. Teammates: guided creation.
8. Remove the legacy shell and dead pages.

## Decisions (9 Dec 2026)

- Product: an agentic thread app (Claude / Codex interaction model) over Raya's CRM data.
- Icons: Lucide line set for the new shell.
- Branch: `raya-chat-shell` off `raya-new-ui`; the old shell stays behind `?shell=legacy` until the new one covers it.
