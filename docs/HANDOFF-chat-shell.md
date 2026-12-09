# START HERE (updated 9 Dec 2026, end of account 1 session)

Branch `raya-chat-shell`, never pushed. Dev server: launch name `raya-app` (localhost:5175), new shell is default; `?shell=legacy` for the old one.
Test as a new user: profile menu → Start as new user → Start fresh (resets local prototype state).

Latest commits (newest first): 82cf4e0 paced onboarding · c01fbfc radius scale fix · d8291f8 explanatory starter tiles · de4bd12 Projects rows · 212c4ea Artifacts quiet page · aad96c2 whitish dark buttons / bare thread header / avatar-only rail / composer alignment · 0b93763 onboarding thread.

Do next, in this order (details in the round 4, 5 and 6 sections below):
0. Round 6 A to D first: agent-style opening, fallback paths for No CRM / Later / admin / failure, app logos in connect rows, Records cluster with Table default.
1. Onboarding as a real chat thread (chats entry + sidebar row; inline connect card, no popup; import card in chat; nudges until connect/sync/import is done).
2. Artifact canvas on the right with tabs; New artifact / Use template starts a thread and opens the canvas; artifact kinds (Doc, Slides, Sheet, Design, Data, Whiteboard) with clear icons and previews.
3. Telegram / Slack QR strip for first-time users (sidebar bottom when expanded, or under the empty chat).
4. Inbox as a tray beside the sidebar; Plugins page rework (connectors, skills, teammates as lists); teammates visible in the sidebar (Perplexity style).
5. Records cluster (Deals, Companies, People, Leads, Meetings, Events, custom), Table default.
6. No gradients on loaders (thinking/Writing shimmer, character auras); violet 'Run: …' suggestion chip under the composer → neutral.
7. Card spec doc: every agent-block type by scenario, streaming-JSON renderable; add connector, import, teammate, chart cards.

Standing rules: commit locally with explicit paths only (never `-a`, never push); never commit docs/raya-explained.md or docs/session-record-2026-12-08.md; Co-Authored-By line on every commit; tokens only (stylelint); no em dashes or 'Tesseract' in UI copy; log decisions in docs/frontend-foundation/build/USER-RULES.md; complete every flow end to end with edge cases; write this handoff before the 5-hour limit reaches 95%.

---

# Handoff: chat-first thread shell (updated 9 Dec 2026)

Read this first if you are continuing this work in a new Claude session or account.

## Where things are

- Repo: `~/Documents/work-tp/raya-app`, branch **`raya-chat-shell`** (cut from `raya-new-ui` at `82557af`). Nothing is pushed. Never push.
- Dev server: `npm run dev` → http://localhost:5175 (launch name `raya-app` in `.claude/launch.json`).
- The plan, with all decisions: `docs/chat-first-shell-plan.md`. Read it fully.
- The older full record of the previous UI work: `docs/session-record-2026-12-08.md` (local only, not committed) and `docs/HANDOFF-codex.md`.
- Decision log: `docs/frontend-foundation/build/USER-RULES.md` (append a dated line for every decision).

## What the client asked for (review call, 9 Dec 2026)

- Scrap the current UI shell. Keep the chat interaction, chat cards (agent blocks), chat animation and the agent characters.
- The app should work like Claude and Codex: an agentic thread app. Threads are the centre. Sidebar with Projects, Artifacts and Plugins like Claude / Codex. The agent asks its questions inside the thread (option cards, recommended first, "Other").
- Copy Claude's UX closely: Connectors (settings list, Browse dialog, per-tool permissions), Artifacts (side panel + gallery), the chat turn (thinking timer folding to "Thought for Ns", tool steps, streaming, Stop, Copy / Retry).
- zero.inc is the style and layout reference: object on the left, chat docked on the right, minimal and serious.
- Perplexity / Grok / Meta: "Create your first teammate" as a guided agentic flow.
- Minimal, realistic, serious UI. Not playful. Crack the UX first; aesthetics second.
- Answers given: Lucide icons; new branch with a legacy flag; the product stays Raya's CRM data under a Claude / Codex interaction model.

## Standing rules

- Commit locally with explicit paths, never `git commit -a`, never push. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Do not commit `docs/raya-explained.md` or `docs/session-record-2026-12-08.md`.
- No "Tesseract" in UI copy. No em dashes in copy. Wordmark "Raya".
- Tokens only. Stylelint bans raw colour, radius, z-index, font-size, gap, margin, padding, multi-value box-shadow and `!important`. Defined spacing tokens: `--space-2xs` 2, `--space-inline-xs` 4, `--space-1-5` 6, `--space-inline-sm` 8, `--space-2-5` 10, `--space-inline-md` 12, `--space-3-5` 14, `--space-card` 16, `--space-5` 20, `--space-stack-xl` 24, `--space-8` 32, `--space-10` 40. (`--space-1`, `--space-2` do NOT exist.)
- Icons: new shell uses Lucide via `src/components/icons/line.ts` only (eslint bans `lucide-react` elsewhere). Add icons there first.
- When the 5-hour usage limit reaches 90%, stop and bring this file up to date.

## Done so far on `raya-chat-shell`

1. Plan committed (`docs/chat-first-shell-plan.md`).
2. Step 1 of the build order, the new shell:
   - `src/layouts/thread-shell/thread-shell.tsx` + `.css`: sidebar (New thread → `/home`, Search → command palette, Inbox with count → approvals drawer, Projects, Artifacts → `/apps`, Plugins → `/connectors`, Records → `/pipeline`), Running group (chats with `pending`), threads by day with Rename / Delete (store actions `chatPatch`, `chatDelete`), collapse to rail (⌘.), new thread ⌘⇧O, phone drawer with scrim, inert when closed.
   - `src/layouts/thread-shell/projects-page.tsx` + `.css`: `/projects`, stored in `state.projects` via the generic `set` action. Cards link to `/projects/<id>` (no detail page yet).
   - `src/app/flags.ts`: `threadShell` (default true; `?shell=legacy` / `?shell=thread`, stored in localStorage `raya_shell`).
   - `src/App.jsx`: renders `ThreadShell` instead of `AppShell` when `threadShell`; the glass AskDock is not rendered in the new shell; route `projects`; title "Projects".
   - Verified in the browser: desktop, collapsed rail, phone drawer, Running → Today on a real chat turn, project create, legacy flag. No console errors.

3. Composer and colours (commit after `5e50c10`):
   - `src/features/composer/thread-composer-tools.jsx` + `.css`: Claude-style `+` menu (Add files, Saved prompts, Skills, Research toggle, each connected app as a per-thread toggle, Manage connectors) (the effort picker was added then removed the same day: Raya decides depth). `Composer` in `src/components/ui.jsx` uses them when `threadShell` is on (`quiet`): no Agent / Ask switch, no FrameBorder gradient; sends `{ research, appsOff }` with the message (the store does not act on them yet).
   - `ComposerPlus.jsx` now exports `SavedPrompts`, `Skills`, `FillPrompt`.
   - Neutral warm-grey palette (Claude-like) declared on `[data-ts-sidebar]` and `[data-ts-body]` in `thread-shell.css` (the theme scope sets variables inline on the root, so overrides go one level down). Home ambient canvas, hero aura and fade hidden; `--workspace-canvas` and `--home-canvas` set to `--background`.
   - Sidebar wordmark uses the Raya spark mark (`BrandMark`), per USER-RULES ("the Raya mark").
   - Client requirements distilled from the 1-hour review call: **`docs/review-call-2026-12-09.md`. Read it first.**

4. Home (commit after `bb70238`): in the thread shell the home is greeting, composer and starter chips only. `threadStarters()` / `ThreadStarters` in `src/pages/Workspace.jsx`: nothing connected → Connect your CRM, Connect email and calendar, Import a contact list, "What can you do for my sales team?"; CRM only → day actions + "Connect email to log activity"; CRM + email → `dayChips` (next meeting, changes to review, overdue, deals at risk). Neutral outline pills (`[data-thread-starters]`). "Your day" and its divider are not rendered in the thread shell (they belong in Inbox). Verified with the seeded workspace (all connected); the not-connected chip sets are not yet checked in the browser.

## Standing direction from the user (9 Dec 2026, after the review call)

- **Completeness of the loop.** Every flow we touch must be complete end to end, even as a prototype: every step, every edge case (skip, later, failure, retry, empty, partial, already connected, disconnect), never half done.
- **Wow factor in the chat.** Onboarding must feel unique to an agentic flow, not a SaaS wizard.
- **Records cluster.** The sidebar's Records is one entry that opens a cluster: Deals, Companies, People, Leads, Meetings, Events, plus custom objects (like the old sidebar's Records group). Show them as an expandable group in the sidebar or as tabs at the top of one Records page. **Default view is Table, not Board.** Minimal and well sorted; 90% of the action happens in chat, records are mostly for viewing.
- **More agent-block card types** (`src/features/agent-blocks`), all in the same fixed anatomy: header (icon, title, optional status tag, optional subtext), body (variant), footer (actions; approve green, reject red, skip yellow). Write that architecture down as a spec (like the TatvaPractice AI agent cards). New body variants needed:
  - Connector card: connect an app from chat (what it reads, what it can do, Connect / Not now; then connected / failed / needs admin states), per-tool permissions (Always allow, Needs approval, Never).
  - Plugin / skill card: install or run a skill, what it needs, result.
  - Analytics cards: KPI tiles, trend line, bar comparison, funnel / pipeline by stage, table summary. Neutral, readable, with source line.
  - Import card: file picked, columns mapped, preview, duplicates found, Import / Fix.
  - Teammate card: "Create your first teammate" result (name, job, trigger, tools, ask-first rules) with Create / Edit.

## Onboarding thread (built, commit after 5ddbcd7)

Built in `src/features/onboarding-thread/index.jsx` (+ `.css`), mounted in `src/pages/Workspace.jsx` when `threadShell && onboardingThreadOpen(state)` (stage new and `state.onboardingThread.closedAt` unset); starter chips are hidden while it is open. State lives in `state.onboardingThread` `{ step, crm, email, imported, teammate, teammateId, closedAt }`. Connect uses the real ConnectSheet (Allow / Admin approval needed / Cancelled all handled by a `useEffect` on `state.conn`). Undo is real: disconnects the app or deletes the teammate (`agentDelete`) and reopens later steps. "Create teammate" dispatches a real `agentCreate` (kind custom, `fromOnboarding: true`). New agent block `stats` (analytics tiles) in `agent-blocks.jsx/.css`. Verified end to end in the browser as a new user (Salesforce Allow → email Later → found stats → teammate create/undo/recreate → Start using Raya → home starters for CRM-only).
Gaps: no streaming/typing animation between steps yet (the wow pass); "Meetings this week" counts bookings even with no calendar; the Import card path (CRM none/later) is untested in the browser.

Original plan:

Plan: when the workspace is new, the home becomes a guided thread instead of forms. Raya greets, states the 4 trust promises once (read only until you approve, you approve every change, undo anything, everything logged), then asks one thing at a time with agent-block cards:
1. Connect CRM (Salesforce, HubSpot, Zoho, Pipedrive, Attio, "No CRM, start fresh", "Later").
2. Connect email and calendar (Google Workspace, Outlook, "Later").
3. Live sync card: what Raya found (companies, people, open deals, meetings this week) as analytics tiles: the wow moment, real numbers from their data.
4. Import (CSV or a list) offered separately if no CRM.
5. "Create your first teammate": pick a starting job (follow-ups, meeting prep, pipeline hygiene, event prospecting) → teammate card → Create.
6. Ends on the normal home with connection-aware starters.
Every step has Skip / Later; progress lives on the sidebar Setup tag; reopening resumes where it stopped. Existing pieces to reuse: `src/features/first-run-wave` (index.jsx, model.js), `src/pages/Build.jsx`, `src/components/Onboarding.jsx`, `ConnectSheet` (connect flow), `onboardingGuideOf` / `checklistIsDismissed`.

## Gotcha: radius tokens
`--radius-xs..2xl` and `--radius-full` were empty at runtime (only `--radius-pill` and `--raya-radius-*` exist, the latter only on the theme scope element). Fixed by defining them on `:root:has([data-thread-shell])` at the top of `thread-shell.css`. Check computed border-radius when adding new rules.

## Client feedback round 4 (9 Dec 2026) — THE NEXT BIG PIECE, not done unless marked

1. PARTLY DONE (`PacedReply` in onboarding-thread/index.jsx: lines and cards arrive one by one with flat typing dots; promises are one muted line; Raya lead-in lines before each card; a 'steps' block shows Raya reading the user's tools before the found stats). STILL TO DO: run it as a real chat thread (state.chats entry, sidebar row, composer replies answer it), inline connect card instead of the ConnectSheet popup, import card. **Onboarding must be a real chat, not a stack of panels.** Today `OnboardingThread` renders all cards at once on the home. Wanted: it is a chat thread where Raya speaks; messages arrive one by one (typing dots, then a short line), and each card appears as the result of an action ("Let me check where your deals live" → connect card; after connecting, "Reading Salesforce…" steps → found stats card). Use the existing chat turn machinery (thinking → steps → card) and our agent-block card anatomy (header / body / footer), as minimal as possible. The 4 trust promises should be one compact line or a small collapsible, not 4 big rows. Connecting should not feel like a popup: prefer an inline connect card with Allow / Needs admin / Cancel states (ConnectSheet can stay as the OAuth step).
2. DONE (2x2 tiles with a hint line, `STARTER_HINT` + `threadStarters` in Workspace.jsx; 'Finish setup (n of m)' first while setup is pending, reopens the onboarding thread). **Starter chips:** explanatory, not bare labels, and state-aware. First-time user: chips suggest setup steps automatically; if setup is pending, one chip is always "Finish setup (2 of 5)" which reopens the onboarding thread. Better chip styling (optional small icon + one-line why on hover/second line).
3. **Import card inside chat:** a UI card that does the import in the thread: pick file / paste / from a connected app → column mapping → preview + duplicates → Import / Fix. And Raya nudges for import when there is no CRM or the CRM is thin.
4. **Telegram / Slack strip:** for first-time users only, a beautiful 2-part strip (sidebar bottom when expanded, or under the empty chat): "Chat with Raya on Telegram" with a QR that opens the bot on mobile, and the same for Slack. Hide once the user has used it or dismissed it. Everything Raya does in chat also works in Slack and Telegram.
5. **No gradients on loaders** (thinking dots, "Writing…" shimmer, character auras): flat neutral colours.
6. **Card system:** define and document every card type by scenario, renderable from streaming JSON (A2UI / AG-UI style JSON renderer). Agent blocks already have a JSON schema in `src/features/agent-blocks/agent-blocks.jsx` header comment; extend it (connector, import, teammate, analytics charts, plugin/skill) and write it into a spec doc.
8. **Artifacts page & New artifact (client, 9 Dec):** template cards are not understandable: better icons per kind and a visual preview (thumbnail of what it makes), not a generic card with "Use template". Offer artifact kinds like Claude: Doc, Slides, Sheet, Design, Data/dashboard, Whiteboard. "New artifact" (and Use template) should not open a form: it starts a thread with the prompt prefilled/sent, and the result opens in the right-side artifact canvas (item 7). Rename "New app" → "New artifact" in the thread shell.
7. **Artifact canvas:** when a chat creates an artifact (e.g. "make a plan"), it opens as a canvas on the right; the chat narrows to the left (Claude pattern). The canvas has tabs (several artifacts open at once), controls (refresh, download, share, close), like Claude's browser/artifact panel.

## Client feedback round 6 (9 Dec 2026, last before handoff) — PLAN, nothing built yet

**A. Onboarding opening should feel like an agent talking, not static text.**
- Replace the first three plain lines with a real Raya turn: the Raya character (small, top-left of the turn, like a chat avatar), typing dots, then the greeting streams in word by word. Rewrite the copy so it is warm and short, e.g. "Hi Ben, I'm Raya. I keep your CRM current from your email, calls and meetings, so you never update it by hand." then a second muted line "Nothing changes without your OK, and you can undo anything." then "Let's start with where your deals live."
- Each later step also opens with a short streamed Raya line before its card (already partly there in `PacedReply`; make it stream per word and show the avatar once per run of messages).

**B. Fallback paths must keep the user moving (completeness).** In `src/features/onboarding-thread/index.jsx`:
- "No CRM, start fresh": Raya replies "No problem. I can build your pipeline from your email and calendar, or from a list." → card with 3 options: Connect email (recommended), Import a file (CSV/XLSX, opens the in-chat import card), Add deals by chat ("Tell me about one deal" → Raya creates it from the reply). Do not just skip ahead.
- "Later" on CRM: Raya says "Sure. Without a CRM I can still help from your inbox." and moves to email; if email is also Later, the found step becomes "Two ways to see value today" with Import a list and Try with sample data (sample workspace, clearly labelled, removable).
- "Needs admin": Raya offers "Send the request to your admin" (prefilled message, copy link) and continues with email.
- Connect failure / cancelled: the card stays open with "Try again" and "Pick another".
- Every skipped step comes back as a nudge: a starter tile ("Connect your CRM to see your deals"), and Raya mentions it once in the first real chat reply that needed the data.

**C. App logos next to names.** The CRM and email rows (Salesforce, HubSpot, Zoho CRM, Pipedrive, Attio, Google Workspace, Outlook) need their brand logos on the left of each row. Check what the Connectors page uses for logos (`src/pages/Connectors*` / `ConnectSheet`) and reuse it via the rows block's `icon`/`lead` (extend the `rows` agent block to accept a `lead` node or `logo` key).

**D. Records cluster (still missing).** The sidebar has one "Records" row that opens Deals only (`/pipeline`). Build:
- Sidebar: "Records" becomes a collapsible group with Deals, Companies, People, Leads, Meetings, Events, plus custom objects (collapsed by default, remembers state). Or one Records page with a tab strip at the top; pick the sidebar group (matches Claude's minimal list feel) unless the client prefers tabs.
- Routes: check the existing ones (`/pipeline`, `/accounts` or `/companies`, `/contacts` or `/people`, `/leads`, `/meetings`, `/events`) in `src/App.jsx` and reuse the existing pages; do not lose any feature they have.
- Default view **Table**, not Board (`/pipeline?layout=board` is the current default; flip to table in the thread shell and keep Board in ⋯).
- Minimal: title row, search, ⋯ for view/sort/filters, hairline rows, curved corners, less text per row.

## Client feedback round 5 (9 Dec 2026, latest)

- Study how Codex, Claude, Perplexity, Grok guide a user from the first chat. Perplexity shows teammates (agents) in its sidebar; Grok onboards minimally. Do the same: teammates visible in the sidebar, a minimal first-run.
- Starter chips sit under the input; make them more prominent (not quirky). Current 2x2 tiles are a step; push further.
- **Core value problem:** the CRM is useless until the user connects, syncs and imports data. Every first-run surface must drive connect → sync → import, and show value immediately from their data (the found stats are the start). Think about nudges across home, chips, sidebar, empty pages and chat replies when data is missing.

## Client feedback round 3 (9 Dec 2026, with screenshots) — not done yet, in this order

1. DONE (whitish primary/tonal in `thread-shell.css`; agent-card solid Approve stays green; portaled dialogs still green). **Dark-mode buttons:** tonal buttons in dark mode should be whitish tonal, not green tonal (clickability). Solid primary stays. Applies to Connect, New project, New app, chat header actions.
2. DONE (`Shell.jsx` UserMenu: setup tag hidden in thread shell, 'Set up Raya' menu item reopens the onboarding thread via `openSetup`). **Collapsed rail footer:** show only the user avatar; the Setup ring goes inside the avatar / profile menu. Setup itself should be driven from chat (the onboarding thread), the profile menu item reopens it.
3. DONE (`conversation.jsx` ConversationBar thread-shell branch + `[data-tc-bar]` CSS). **Chat header:** no top bar. Like Claude/Codex: back arrow + title text only, extra options in a ⋯; remove the character avatar, Done pill and the two green buttons from the bar (move into ⋯). Refer to Claude, Codex, Microsoft Teams threads.
4. **Inbox:** clicking Inbox opens a tray/panel next to the sidebar (like a drawer), not a page.
5. DONE `de4bd12` (rows, sort in ⋯, unboxed empty; project detail route `#/projects/:id` still not built). **Projects page:** not good. Minimal like Claude projects but not a copy: plain list rows, no boxed card, no sort select in view (put in ⋯), New project as quiet button.
6. DONE `212c4ea` (thread-shell branch in `src/features/artifacts/index.jsx`: title row, ⋯ with Show/Sort/Layout radios, template gallery as empty state, neutral template tiles). **Apps (Artifacts) page:** drop the All/Created/Shared/Templates tabs row and the Grid/List segmented toggle from view; put layout + sort in a ⋯ menu. Empty state = just the template gallery (cards to start from), not a box with buttons.
7. **Plugins page:** rework (connectors, skills, teammates as minimal sorted lists).
8. **Records:** cluster (Deals, Companies, People, Leads, Meetings, Events, custom), default Table view, minimal.
9. DONE (textarea padding 16/20 matches the tip; toolbar 12px inset). Old orange setup strip no longer renders in thread shell (SignInBoot kept). Still violet: the 'Run: …' job suggestion chip under the composer while typing. **Composer alignment:** placeholder "Ask Raya" and the + icon are misaligned; tidy the composer row alignment.
10. **Chat experience is the most important thing:** handle everything inside threads; more agent-block card variants (connector, plugin/skill, analytics charts, import, teammate) with the fixed header/body/footer anatomy; never lose existing features.

## Next, in order (re-prioritised after the review call)

1. ~~Thread home~~ done (see Done 4). Remaining: the Raya character above the greeting is still violet; decide with the client whether it stays.
   Old note: greeting + composer + starter chips only. Starter chips must be dynamic from what is connected (no CRM → "Connect your CRM"; CRM + email → deal and follow-up starters). Move "Your day" off the home (it belongs in Inbox). Starter chips currently use violet AI tint: make them neutral outline. The "Pick up where you left off" band is orange: make it neutral. The mascot stays (characters are kept) but small.
1b. **Onboarding (top client priority)**: chat-led, no forms, Perplexity "Create your first teammate" style. Then a separate Import step (chat + Settings entry points). See `docs/review-call-2026-12-09.md`.
2. **Chat turn like Claude**: live "Thinking" timer folding to "Thought for Ns" (`src/components/Reasoning.jsx`, `src/features/conversations/work-log.jsx`), compact tool-step list, Stop, Copy / Retry / thumbs under replies. Keep the existing cards and characters.
3. **Questions in the thread**: a question card (2 to 4 options, recommended first, multi-select, Other, stepper for several). The run shows "Waiting on you" in the sidebar Running group.
4. **Connectors like Claude**: settings list with status and ⋯, Browse connectors dialog with search and categories, detail view, per-tool permissions (Always allow, Needs approval, Never). Existing code: `src/features/connectors/connector-catalog.jsx`, `Connectors` in `src/pages/Workspace.jsx`.
5. **Artifacts**: rename visible "Apps" to "Artifacts" in the new shell's page, Claude-like gallery, artifact side panel from a thread (Preview, Data, Copy, Download, Publish). Existing: `src/features/artifacts`, `src/pages/Artifacts.jsx`.
6. **Records with chat** — CHANGED after the review call: the layout is sidebar, then chat, then the object or artifact on the right (Claude pattern), not Zero's object-left. Records, meetings and events as simple lists with much less text.
7. **Plugins page**: one place for Connectors, Skills and Teammates (Claude "Customize" style); "Create your first teammate" guided chat.
8. **Project detail page** (`/projects/<id>`): instructions, files, threads, and "Move to project" on thread rows.
9. Remove the legacy shell and dead pages once covered.

## Known gaps

- No read access to github.com/rayatech01/raya-app (the client's latest `main`): the local `gh` account `devops-tatvacare` gets "repository not found". Ask the user for access or the branch, then diff its flows against this build.
- Dropdown menus portal to `<body>`, outside the neutral palette scope, so they still use the old theme colours.
- Connectors and Artifacts pages are still the old boxy versions; the client wants minimal sorted lists with collapsible sections (Claude Settings › Connectors style).

- A chat's `pending` flag clears before a job run finishes ("Working 2 of 3"), so a thread can leave Running early. Running should also include chats with an active job run.
- Settings is reached through the profile menu only (the old top-bar gear is gone in the new shell).
- Mobile shows both the shell top bar and the chat header; merge them later.
