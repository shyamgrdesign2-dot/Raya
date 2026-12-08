# v2 / 01. Reference study: how the best AI chats show work, cards and sources

Owner: chat v2. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: research only. Nothing under `src/`, `tests/` or config was touched.

House rules for this file and every string it proposes: no em dashes, sentence case, terse copy, digits for numbers.

This file answers the v1 feedback (cards look generic, the tally means nothing, CTAs and tags vanish, two receipt lines confuse, citations are grey numbers, the composer is thin, the whole output looks bad) by studying how Claude, Codex and ChatGPT, Gemini, Perplexity, Linear and Notion solve the same moments. It does not repeat the 10 product profiles in `../02-research.md`; it goes one level deeper on the 4 products the user named and ends with a v2 direction.

**Confidence tags.** **D** = documented in a linked source (official docs or a dated third-party teardown, named). **O** = observed in the product from working knowledge up to mid 2026; verify on a live account before quoting as fact. Where official docs and observation disagree, both are written down.

**Coverage checklist.** Every pattern below is mapped to the v1 state IDs in `../03-states.md`: composer C0 to C5, turn T0 to T14, link and lifecycle T15 to T17. The cross matrix in section 7 is the proof that nothing on that list is left without a reference.

---

## 0. What the study found, in one screen

1. **The best products show one quiet line, not a log.** Claude, ChatGPT, Codex and Perplexity all fold the whole process (thinking, tool calls, searches) into a single collapsible line above the answer once the turn settles. The line names the outcome or the duration, never both on two lines. Raya v1 printed "Thought for 0.9s" and "Updated Northstar Bio in 5.7s" as 2 lines; nobody else does that.
2. **The loader is the brand or the status, never an abstract glyph.** Claude animates its own mark. ChatGPT and Codex use a live status word plus an elapsed timer. Gemini spins its own sparkle. No product invents a separate meaningless mark (the tally). Use the Raya spark.
3. **Generated cards come from a catalog, not from free-form output.** Google's own research shows free-form generated UI (Gemini dynamic view) can take "a minute or more" and has "occasional inaccuracies" (D). Google's production answer for agents is A2UI: a flat JSON list of components from a pre-approved catalog, rendered by the host's own components (D). Attio, Vercel AI Elements and Linear agree. Raya's `genui/Surface.jsx` is already this shape; v2 formalises the catalog and one card shell.
4. **Every serious product gives tool work a typed state, not a spinner.** AI SDK Elements: `input-streaming`, `input-available`, `approval-requested`, `approval-responded`, `output-available`, `output-error`, `output-denied` (D). Linear: `pending`, `active`, `awaitingInput`, `error`, `complete`, `stale` (D). Raya's card shell must render each of these.
5. **Citations are objects, not numbers.** Perplexity has moved from bare numbers to domain chips with "+3" counts, a click popover with 1/N paging, a "10 sources" favicon stack and a sources sidebar (D, teardown). Raya's sources are mostly its own records (emails, calls, CRM fields), so the chip should carry the object type icon and name.
6. **Change proposals are reviewed as a diff, then receipted with undo.** Codex review pane: stage, unstage or revert per diff, file or hunk (D). Notion: "Always ask", "Review for me", "Skip all approvals"; suggestions reviewed "top to bottom" (D). Raya's CRM change card is a field diff with Accept, Edit, Reject, then a receipt with Undo.
7. **Chat lives in more than one size.** Claude splits to an artifact pane, ChatGPT to Canvas, Codex to a review pane, Notion moves inline AI to a sidebar chat (D), Intercom added "Expand window" (D). Raya needs 3 sizes (dock, expanded, full page) with one set of turn components that change density by container, not 3 designs.

---

## 1. Claude.ai and Claude desktop

Claude is the high reference for calm. Its trick is subtraction: the assistant message has no bubble, no avatar row, no card chrome around prose; process is one line; chrome appears on hover. Most of what follows is **O** because Anthropic documents features, not pixels.

### 1.1 Send transition (Raya T0)

- The user message commits in the same frame as Enter, right aligned in a soft neutral bubble; the assistant column stays bubble-free (O).
- The composer clears and keeps focus; the send arrow becomes a stop square in place, same size, same position (O).
- The new user message scrolls toward the top of the viewport, leaving empty space below for the reply to grow into, so the reader's eye does not chase a bottom-anchored stream (O, behaviour introduced 2025).
- Edit on a past user message turns it into an inline text area with Cancel and Save; saving forks the conversation and older versions stay behind "1/2" arrows under the message (D, third-party guides at nodea.ai and claudetopdf; O for the exact controls).

**Borrow:** same-frame commit, send becomes stop in place, scroll the question up and grow the answer downward. **Avoid:** nothing.

### 1.2 Pre-first-token (Raya T1, T2)

- Before any text, the only thing in the assistant slot is the Claude mark, animating (O). No skeleton lines, no "typing" dots, no text placeholder.
- If extended thinking or a tool fires first, the first visible element becomes that step's row, and the mark stays at the bottom of the turn (O).

**Borrow:** the brand is the pre-token state. One element, in the exact place the answer will start, so nothing shifts when text arrives. **Avoid:** skeleton lines before you know the answer's shape (v1 used them; they promise prose that may turn out to be a card).

### 1.3 The animated mark while working (Raya T3 to T8)

- The mark sits at the trailing edge of the turn while the model works and keeps moving through thinking, tools and streaming; it stops and stays as a small static mark when the turn ends (O).
- Its motion is a shape-level change of the mark itself (petals rotate and morph), slow and continuous, not a spinner orbiting the mark (O).
- Claude Code uses a sibling idea in the terminal: a cycling glyph plus a rotating, playful gerund ("Pondering", "Noodling") and an elapsed timer and token count (O; a DEV Community write-up notes the glyph, D-weak).

**Borrow:** the brand mark is the loader, it lives at the growing edge of the turn, it stops exactly when work stops. **Avoid:** the playful verbs. Raya's product principles say "never cute"; status copy must say what is being done to which record.

### 1.4 Extended thinking block (Raya T3)

- While thinking, a compact row shows a live, summarised line of what the model is considering, which updates as thinking proceeds; a chevron expands it (O).
- Expanded, the thinking renders in smaller, muted text in an indented region with a hairline left rule (O).
- Collapsed after completion, the row reads as a short headline summarising the thinking, with a duration (O; Claude Code shows "Thought for 3417s" style labels per a GitHub issue, D for Code, O for claude.ai).
- The text shown is a summary, not raw chain of thought: the API's `display: "summarized"` returns "a summary of Claude's full thinking process" (D, platform docs). Help Center: click the "Thinking" section "to view Claude's thought process summary" (D).
- Claude Code: collapsed by default, summaries stay readable for at least 3s, render as markdown and cap at 10 lines (D, changelog cited in a docs issue).

**Borrow:** summary not transcript; collapsed by default after completion; a minimum dwell (about 3s) so a fast thought does not flash. **Avoid:** making thinking its own line separate from the work receipt. In Raya, thinking is step 0 of the process line, not a second headline.

### 1.5 Tool use and web search blocks (Raya T4, T5, T6)

- Each tool call is a single row: a small icon by kind (globe for search, terminal, document), a past or present tense label ("Searched the web", "Fetched page") and a muted detail (the query, a result count) (O).
- Expanding a search row shows the query and the list of results as favicon, title and domain rows (O).
- Consecutive steps (thinking, searches, fetches, code runs) are grouped into one process group drawn as a vertical timeline: icons on a thin connecting rule, one row per step (O, 2025 to 2026 UI).
- When the turn completes, the whole group collapses into one line above the answer that summarises it; the answer prose is the first thing at full contrast (O).
- Research mode is the long-run variant: a progress card in the thread with a running source count and elapsed time, then a completed state with totals; the panel lists discrete steps (plan, gather sources) and top domains (D, third-party hands-on review cited in search; one test read "235 sources and counting... 4m 14s"). A commentary warns that a quiet progress display may still be working (D), which is the argument for always showing a live timer.

**Borrow:** one row per step, icon by kind, present tense while live and past tense when done, group into one timeline, collapse to one line at the end, live count plus timer for long work. **Avoid:** auto-collapsing results the user needs in order to act (Cursor's documented failure in `../02-research.md`). In Raya, a step that produced an object (a record, a draft) surfaces that object as a card below; the step row only keeps the trace.

### 1.6 Streaming text (Raya T7)

- Text streams in small chunks with a soft opacity fade, no visible caret, no typewriter pacing (O).
- Markdown renders as it streams without flashing raw syntax (O). Streamdown (Vercel) and Attio document the same streaming-safe markdown approach (D, see `../02-research.md` section 9).
- Line length is held to a reading column of roughly 65 to 75 characters; long code and tables scroll inside their own block (O).

**Borrow:** fade per chunk at about 100ms opacity only, no caret, no re-pacing slower than arrival. **Avoid:** nothing.

### 1.7 Citations (Raya T7, T11)

- With web search on, Claude attaches citations to the sentences they support and lists source links (D, third-party guides; launch on all plans reported 27 May 2025).
- Observed form in the 2025 to 2026 UI: a small rounded inline pill after the claim showing the source's short name, hover reveals a card with favicon, page title and a snippet; the process row above holds the full result list (O).
- The Citations API returns exact cited spans (`cited_text`) per sentence, which is what makes sentence-level chips possible (D, Anthropic blog "Introducing Citations").

**Borrow:** citation as a named pill bound to the sentence, hover or tap for a preview card, full list one click away. **Avoid:** grey superscript numbers (v1), which say "a source exists" but not which.

### 1.8 Artifacts cards (Raya T8, card system)

- Claude makes an artifact when content is "significant and self-contained, typically over 15 lines", likely to be edited or reused, understandable without the chat, and likely referred back to (D, Help Center).
- It "opens in its own window beside your conversation" (D). In the thread it is an inline card with a type icon, a title and a type and version caption; clicking opens the side panel (O).
- Panel header: title, a version control, copy, download, publish or share (D for copy, download, export, publish; version UI has moved over time: older guides show a version dropdown, Claude Science docs describe a version stepper and "Diff vs previous version", and an open bug report says version history disappeared from the viewer menu, all D).
- Errors in an artifact show "Try fixing with Claude" (D).
- Editing an earlier message creates a different version of the chat with its own artifacts (D).

**Borrow:** the threshold rule (make a card only when it is self-contained and actionable outside the chat), inline card as a pointer to a richer surface, version stepper with a diff against the previous version, a one-click fix on error. **Avoid:** hiding version history in a menu (the bug report shows how easily it gets lost).

### 1.9 Stop, retry, edit and branch (Raya T13, T14)

- Stop: the stop square ends generation; partial text stays in the thread, no error styling (O).
- Retry: "Try again" creates an alternate answer, a "1/N" control with a "Previous version" tooltip moves between them; the teardown flags the control as small and easy to miss under long answers (D, aiuxplayground Claude teardown).
- Action bar under each assistant reply: copy, read aloud, thumbs up, thumbs down, Try again; Edit lives on the user's message (D, same teardown).
- Selection reply: highlighting text shows a Reply tooltip; the quote becomes a removable chip above the composer and ships with the next message (D, same teardown).

**Borrow:** stopped equals partial, not failed; retry as a version, not a replacement; quote-to-composer chip. **Avoid:** the tiny version control. Raya puts the "2/2" stepper in the turn footer at full size.

### 1.10 Error states (Raya T13, T15, T16)

- Interrupted responses keep partial text and show an inline note with a Retry (O). Capacity or rate limits appear as an inline notice in the turn rather than a toast (O).
- Network loss: a notice tied to the turn plus Retry; the composer draft survives (O).

**Borrow:** errors belong to the turn that failed, styled as a quiet inline row with one action, the draft is never lost. **Avoid:** toasts for turn errors.

### 1.11 How the final turn collapses into one quiet line (Raya T11)

Settled anatomy, top to bottom (O):

1. One collapsed process line (thinking plus steps), muted, with a chevron.
2. The answer prose at full contrast, with citation pills.
3. Any artifact card.
4. An action row (copy, feedback, retry), visible on hover for older turns and persistent on the latest.
5. The static Claude mark at the trailing edge of the latest turn.

There is no "done" banner and no second receipt line. Completion is communicated by the mark stopping and the process line switching to past tense.

### 1.12 Typographic and spacing rhythm (why it feels calm)

- Assistant prose has no container: no bubble, no border, no avatar row per message. Only the user's message has a soft fill (O).
- A serif-leaning reading face for responses and a sans for UI chrome, body around 16 to 17px with generous line height near 1.6 to 1.7 (O).
- One reading column, centred, about 700 to 760px; nothing competes in the margins (O).
- Warm, low-chroma neutrals; borders are rare and hairline; the brand colour appears almost only in the mark (O).
- Vertical rhythm: large gap between turns, medium gap between blocks in a turn, small gap inside a block; process rows are smaller and muted so the eye drops straight to the answer (O).
- Chrome on demand: per-message actions appear on hover except on the latest turn (O).

**Borrow for Raya:** prose without containers, cards only for objects, one column, muted process at one size step down, brand colour reserved for the mark and the single primary action. Manrope stays the UI and body face (PLAN); the calm comes from spacing and contrast steps, not a serif.

### 1.13 Claude state list

Composer: idle, focused, typing, attachments, (voice dictation in apps, O), sending. Turn: committed, waiting (mark animating), thinking (live summary), tool running (row per step), searching (results streaming in), awaiting permission (tool approval in connectors and Claude Code, O), streaming, artifact building, artifact open, complete (collapsed process line plus static mark), stopped (partial kept), retried (1/N), edited (branch 1/N), error with retry, offline.

---

## 2. OpenAI Codex (cloud, app, CLI) and ChatGPT

### 2.1 Codex CLI and IDE

- Live status line: "Working (12s • esc to interrupt)" style, the word animated, elapsed time formatted compactly as "1m15s" and later "1h02m03s" (D, Codex TUI commits cited in search).
- Plan tool: the agent publishes a checklist ("Updated plan") whose items tick as it works (O).
- Tool calls are terse bullet rows: "Ran", "Read", "Edited" with file names and diff counters; exploratory reads group under one "Explored" row (O).
- A separator line is drawn above the final agent message (D, TUI PR "separator above final agent message"). The summary "Worked for 58s" appears as the duration receipt (D, community feature request quoting it). Users ask for a completion timestamp beside the duration (D, same thread), which says the duration alone is not enough for long or background runs.

### 2.2 Codex app and cloud

- Threads per project, worktrees per agent, automations whose results land in a "review queue" (D, OpenAI launch post).
- Review pane with scopes **Unstaged**, **Staged**, **Commit**, **Branch**, **Last turn**; header actions **Stage all** and **Revert all**; per file sections that expand or collapse; stage, unstage or revert per diff, file or hunk; hover a line and press **+** to comment, then send so Codex acts on it (D, Codex code review docs).
- Cloud: a task list with live status, a diff view once done, a "Create PR" button whose dropdown includes "Copy git apply" (D, community thread). Users lament a newer UI that dropped one-click Create PR (D), proof that the primary action must stay one click.
- Approvals: edits are sandboxed by default; commands that need elevated permission (network) require approval; rules can auto-allow commands (D).
- A task sidebar shows plan, sources, artifacts and task summary while working (D-weak, third-party blog).

### 2.3 ChatGPT

- Reasoning: a "Thinking" label with a pulsing or shimmering indicator while reasoning, collapsing to "Thought for 5s"; clicking opens an Activity panel beside the chat whose header reads "Activity · 5s" and shows planning bullets (D, aiuxplayground ChatGPT teardown, June 2026; CopilotKit and TanStack reproduce the pattern).
- Action bar: copy, thumbs, share, regenerate, more; overflow holds "Branch in new chat", "View sources", "Read aloud"; regenerate creates versions with a "4/4" stepper (D, same teardown).
- Users pushed back when reasoning became a summary and asked for full chain of thought (D, TechRadar on o3-mini). Lesson: say plainly that it is a summary.
- Pre-first-token single pulsing dot, web search favicon chips, Canvas split view, dictation waveform in the composer (O, detailed in `../02-research.md`).

### 2.4 Codex and ChatGPT state list

Task: queued, working (live timer), plan updated (checklist item states pending, in progress, done), running command, awaiting approval, editing files (diff counters), ready for review, PR created, failed (with logs), interrupted, background (review queue). Chat: thinking, thought for N, searching (sources), streaming, complete (action bar), regenerated (N/N), branched, error.

### 2.5 Borrow vs avoid

**Borrow:** the "Worked for Xm" one-line receipt above the final message, plus an absolute time on hover; the plan checklist with 4 step states; diff counters in tabular numbers; review at 3 grains (all, item, part), which maps to Raya's "accept all changes", "accept this record", "accept this field"; comment on a line to instruct the agent; a review queue for background jobs. **Avoid:** shimmer text on the status word (PLAN 2.1 bans it, and it renders blocky in some browsers); dropping a one-click primary action in a redesign; a duration with no timestamp for background work.

---

## 3. Google Gemini

### 3.1 Generative UI: dynamic view and visual layout

- Announced 18 Nov 2025 as two Gemini app experiments; users "may initially see only one of them" (D, Google Research blog).
- **Dynamic view:** Gemini "uses agentic coding to design and code a custom interactive response for each prompt", output is HTML, CSS and JS, built on Gemini 3 Pro with tool access (image generation, web search), detailed system instructions and a set of post-processors for common errors (D). Products "can be configured for a consistent visual style" (D).
- **Visual layout:** a magazine-style view with photos and interactive modules, images pulled from approved web sources (D-weak, Google help page summary in search; the fetched page now describes "rich cards").
- **Rich cards** in chat: "workout plans, itineraries, or to-do lists" with action buttons such as add to calendar; you update a card by chatting (D, Gemini help).
- Evaluation: human-expert sites still rank first, generative UI close behind, a substantial gap over markdown; speed was excluded from the comparison; generation "can sometimes take a minute or more" and has "occasional inaccuracies" (D).

### 3.2 A2UI, Google's answer for agent cards in someone else's product

- The agent sends a declarative JSON description; the client renders it with its own native components (D, Google Developers blog and repo).
- "A flat list of components with ID references", easy for a model to generate incrementally, updatable in place as the conversation changes (D).
- Structure is separate from data (component tree plus data model) (D).
- Each interface is bound to a **catalog** of pre-approved components ("Card, Button, TextField", plus custom components the client advertises); the agent can only request what the catalog offers, so it is "data, not code" and cannot inject UI (D).
- Status: public preview, v0.9.1 production, v1.0 spec release candidate (D, repo README).

### 3.3 Deep Research plan card and thinking

- Before browsing, Gemini shows a research plan card listing steps (research websites, analyse results, create report) with **Edit plan** and **Start research** (D, Gemini help and an AI Engineer talk). The API calls this collaborative planning: it "returns a proposed research plan instead of executing immediately" (D).
- After approval, progress shows the sites being browsed live (D).
- Thinking models expose a "Show thinking" disclosure (O, not confirmed in sources).
- Loader: Gemini's own four-point sparkle, animated with its gradient (O). Same lesson as Claude: brand as loader.

### 3.4 How Gemini composes cards (O, consistent across rich cards, Workspace side panel and AI Mode)

Header (title, optional icon or image), body from Material 3 parts (list, table, chips, image grid, map), actions as tonal or text buttons at the bottom, sources as a chip row or a "Sources" button opening a list. Edits happen by chatting, the card updates in place.

### 3.5 Gemini state list

Plan proposed, plan edited, research running (live sources), thinking (show thinking), generating view (can exceed 60s), card rendered, card updated in place, action taken (added to calendar), error or inaccuracy.

### 3.6 Borrow vs avoid

**Borrow:** the A2UI contract wholesale: a catalog of Raya components, a flat ID-referenced list that can stream and update in place, data separate from structure, the host owns the styling. The plan card with Edit plan and Start research for long or costly jobs. Update a card in place instead of re-posting it. **Avoid:** free-form generated HTML (slow, inaccurate, off-brand, unsafe in a CRM); magazine-style layouts in a work tool; anything that takes a minute without a live count and timer.

---

## 4. Perplexity, Linear, Notion, and the component kit

### 4.1 Perplexity (citations)

- Inline marker is a rounded chip with the publisher domain and a count for multi-source claims, "northjersey +3", at the end of the claim (D, aiuxplayground teardown).
- Click opens a popover anchored to the chip: favicon, domain, headline, excerpt; multi-source claims page "1/2" (D). Touch needs click, not hover; hover cards fail on touch in common JS implementations (D, shadcn inline citation notes).
- Answer action bar carries a favicon stack with a count, "10 sources"; it opens a right sidebar of source cards while the answer stays visible (D).
- Steps collapse to "Completed 2 steps" and expand to plain-language steps (D).
- Selecting text offers "Check sources" for that span, beside "Add to follow-up" (D).
- Thumbs-down offers "Wrong sources" separately from "Inaccurate" and "Out of date" (D).

**Borrow:** named chip plus count, click popover with paging, sources stack in the footer, sidebar that keeps the answer visible, "Check sources" on selection, "Wrong source" as feedback. **Avoid:** favicon walls; Raya's sources are internal objects and deserve type icons, not favicons.

### 4.2 Linear agents

- Session states `pending`, `active`, `error`, `awaitingInput`, `complete`, `stale`, set automatically from the last activity (D).
- 5 agent activity types: `thought`, `elicitation`, `action` (with `action`, `parameter`, optional `result`; "Searching" becomes "Searched"), `response`, `error`; only `thought` and `action` may be ephemeral and are replaced by the next activity (D).
- Agent plans: a session checklist with steps `pending`, `inProgress`, `completed`, `canceled`, always replaced as a whole array (D).
- Acknowledge within 10s or the session is marked unresponsive; best practice is an immediate thought (D).

**Borrow:** the activity taxonomy as Raya's event schema; tense flip from present to past as the completion signal; `canceled` as a first-class step state; an acknowledgement budget. **Avoid:** Linear's near-zero identity; Raya needs faces and its mark.

### 4.3 Notion AI

- Approval modes: **Always ask**, **Review for me** (default, pauses only on potentially unsafe actions), **Skip all approvals**, set from the top of the agent chat; changing the mode does not undo past actions (D).
- Suggested edits: agents propose rather than apply; the user reviews "top to bottom" (D, release notes Aug 2026); suggestions do not change a page until accepted (D, developer docs).
- Undo: ask the agent, or restore page history; actions in connected apps (a sent email) must be fixed in that app (D). That last point matters for Raya: email sends cannot be undone, so they need approval, not undo.
- Inline AI conversation can move to the sidebar chat with "Open in chat" (D-weak, third-party blog); the sidebar has a "Chats with Notion AI" tab with an unread dot (D).

**Borrow:** a visible, per-chat approval mode chip; proposals that change nothing until accepted; reversible actions get Undo, irreversible ones get approval. **Avoid:** making the user re-ask to undo; Raya's receipt carries the Undo button.

### 4.4 The component kit reference: AI SDK Elements

`Tool` anatomy is `Tool` (collapsible root), `ToolHeader` (name plus status badge), `ToolContent`, `ToolInput` (parameters), `ToolOutput` (result or `errorText`). Badges: Pending, Running, Awaiting Approval, Responded, Completed, Error, Denied (D). This is the cleanest public statement of the per-step states Raya's step rows and card shell must cover.

### 4.5 Surfaces: sidebar, expanded, full page

| Product | Small surface | Large surface | How they move between | Source |
|---|---|---|---|---|
| Claude | chat column | split with artifact pane | click the artifact card | D |
| ChatGPT | chat | Canvas split, Activity side panel | card or "Thought for" click | D, O |
| Codex app | thread | thread plus review pane | `/review` or pane toggle | D |
| Notion | inline AI on the page | sidebar chat tab | "Open in chat" | D-weak |
| Intercom Fin | messenger | wider "Expand window" (no true full screen yet; users ask for it, and ask that it not hide in a ⋯ menu) | menu item | D |
| Drupal AI block | sidebar | "Expand mode" pushes the page; "Full screen" is a modal for focus | two explicit controls | D |

**Lesson:** two growth moves exist. Push (the chat widens and the page shrinks, context stays visible) and promote (the chat becomes the page, for focus). Users want both and want the control visible, not in an overflow menu. The thread, scroll position and draft must survive both moves.

---

## 5. Composer and voice references (feedback 8)

- **Claude:** a "+" opens a menu for files, connectors and tools, plus toggles such as research and extended thinking; mode and model are chips in the composer footer; dictation on desktop and mobile (O).
- **ChatGPT:** "+" menu (files, apps, deep research, agent mode, image); dictation turns the composer into a live waveform that moves with input level, with stop and confirm, and the transcript lands in the input for editing; a separate voice mode button opens full voice conversation (O).
- **Gemini:** "+" for files and Drive, a Tools chip that opens a menu (Deep Research, Canvas, image), a mic for dictation and a separate Live button for conversation (O).
- **Codex app:** slash commands for actions, `/review`, `/personality`; skills chosen explicitly or automatically (D).
- **Perplexity:** a focus or source chip in the composer (web, academic, social), model chip, attach, mic (O).
- **The user's own work:** Dr Copilot and Dr Agent `ChatInput` and the VoiceRx recorder (Web Audio level-driven blob and waveform). These are the in-house references the composer spec must start from; they are read in the composer workstream, not here.

**Pattern across all:** two distinct voice affordances (dictate into the box vs talk to the agent), a "+" that is a menu not an upload button, the mode as a filled chip with a caret, live input-driven waves (not a static meter), and the transcript editable before send.

---

## 6. Patterns worth stealing, ranked

| # | Pattern | From | Fixes v1 feedback |
|---|---|---|---|
| 1 | Brand mark as the only loader, at the growing edge, stops on settle | Claude, Gemini | 2 |
| 2 | One collapsed process line, present tense live, past tense done, one duration | Claude, Codex, ChatGPT, Perplexity | 5, 7 |
| 3 | Catalog-bound generated cards, flat ID list, updated in place | A2UI, Attio, Elements | 1, 4, 7 |
| 4 | Typed step and tool states incl. approval and denied | Elements, Linear | 7 |
| 5 | Named source chip plus count, click popover with paging, sources stack | Perplexity, Claude | 6 |
| 6 | Diff review at 3 grains, comment to instruct, receipt with undo | Codex, Notion | 1, 3 |
| 7 | Plan card with Edit plan and Start for long jobs | Gemini Deep Research, Codex plan | 7 |
| 8 | Retry and edit as versions with a visible N/N stepper | Claude, ChatGPT | 7 |
| 9 | Push and promote surfaces with state carried over | Claude, ChatGPT, Notion, Intercom | user request |
| 10 | Composer: "+" menu, mode chip, two voice paths, live waves | ChatGPT, Gemini, Claude | 8 |

---

## 7. Cross matrix: every v1 state has a reference

| v1 state | Best reference | The move Raya takes |
|---|---|---|
| C0 Idle, C1 Focused | Claude | Composer calm, mode chip and "+" visible, gradient ring on focus only (PALETTE) |
| C2 Typing, C2a Mention, C2b Slash | Codex, Claude | `@` records and teammates, `/` saved prompts and skills, same menu component |
| C3 Attaching | ChatGPT, Claude | Attachment chips above the input with progress and remove |
| C4 Voice listening | ChatGPT dictation, VoiceRx | Live level-driven waves, clear recording state, timer in Geist Mono |
| C5 Transcribing | ChatGPT | Text lands in the box, editable, cursor at end |
| T0 Sending | Claude | Same-frame commit, send becomes stop, question scrolls up |
| T1 Queued, T2 Connecting | Claude, Linear 10s rule | Raya spark animating in the answer slot within 100ms |
| T3 Thinking | Claude, ChatGPT | Step 0 of the process line, live summary, 3s minimum dwell, collapsed after |
| T4 Planning | Codex plan, Linear plans, Gemini plan card | Checklist with pending, in progress, done, canceled |
| T5 Running tools | Claude, Elements | One row per step, icon by kind, tense flip |
| T6 Waiting on connector | Elements "Pending", Linear `stale` | Row says what it waits for and since when |
| T7 Streaming | Claude, Attio | Opacity fade per chunk, citation chips arrive with their sentence |
| T8 Generative card | A2UI, Attio | Shell at final size, slots fill progressively |
| T9 Awaiting user | Elements "Awaiting Approval", Notion modes | Card footer becomes the decision bar, turn stays open |
| T10 Approved or rejected | Elements "Responded", "Denied" | Card state chip plus receipt with Undo |
| T11 Settled | Claude, Codex | One process line, static spark, footer actions |
| T12 Partial success | Codex per-file review | Per item states inside the card, summary counts in the header |
| T13 Error with retry | Claude | Inline row on the failed step, Retry, draft kept |
| T14 Stopped | Claude | Partial kept, process line reads "Stopped after 4s" |
| T15 Offline | Claude | Turn-level notice, queued send, auto resume |
| T16 Resumed after refresh | Linear stale recovery | Rehydrate from activities, timer continues from server start |
| T17 Background job | Codex review queue, Claude Research card | Job card with live count and timer, then a receipt with a timestamp |

---

## 8. Raya v2 direction: 10 principles

1. **One turn anatomy, everywhere.** Agent line (face, name, mode) > process line > body (prose, then cards) > turn footer (sources stack, versions N/N, copy, feedback). Prose never sits in a container; only objects get cards. Same anatomy in dock, expanded and full page.

2. **One receipt line, not two.** The process line merges thinking, steps and time into a single sentence led by the outcome: "Updated Northstar Bio · 3 steps · 5.7s". Thinking time is inside the total, visible only when expanded. Live it reads in present tense with the object ("Reading 12 emails from Northstar") and a Geist Mono timer from 3s. Stopped reads "Stopped after 4s". Background jobs add a time: "Ran for 2m 10s · finished 14:32".

3. **The Raya spark is the loader. The tally is gone.** The spark appears in the answer slot within 100ms of send, sits at the growing edge of the turn while work runs, and stops and stays static the frame the turn settles. Motion is transform and opacity only (petal rotation and a slow scale breath). Reduced motion: static spark plus the live status text. **Decision needed:** PLAN P4 and 9.2 say the Raya mark "never animates" and `BrandMark` is the spark's only home. v2 asks to amend this to one allow-listed variant, `BrandMark state="working"`, used only inside a live turn. This replaces the 6px working dot in chat.

4. **Thinking is a step, collapsed by default, honest about being a summary.** Sales users want results, not reasoning. Show a live one-line summary while thinking, hold it at least 3s, then fold it into the process line. Expanded thinking is labelled "Summary of Raya's reasoning", smaller and muted with a hairline left rule.

5. **Generated cards come from a catalog, inside one shell.** Model output is a flat, ID-referenced list of catalog components (A2UI shape) with data separate from structure, streamed and updated in place. The shell is fixed: a 1px outer stroke (`--ai-gradient` for AI-proposed content, neutral border for plain records), a segregated header (type icon, title, meta in Geist Mono, attribution tag, status chip), a typed middle slot (record diff, email draft, list, table, metric, timeline, plan, approval), and a structured footer (sources left, actions right). The shell renders at final size before data arrives; slots fill as their parts stream. Free-form HTML is never rendered.

6. **One card, one primary action, and a visible CTA ladder.** Per card at most one filled primary in the accessible dark step of brand green. Secondary is tonal (tinted fill plus 1px border at 3:1). Tertiary is a link-button with an icon ("Open record" with an arrow) in a coloured, non-grey text that meets 4.5:1, underlined on hover and focus. "Undo" is secondary tonal with an undo icon and a countdown in Geist Mono. No AI-coloured buttons (PALETTE N1). Every CTA has hover, pressed, focus-visible and disabled specs in light and dark.

7. **Tags have families, and only clickable tags look clickable.** Attribution ("Suggested by Sachin"): teammate face plus `--ai-bg-subtle` fill, `--ai-border` stroke and `--ai-fg` text, so it reads as AI provenance. Status (Draft, Needs you, Done, Failed): semantic fills with icon. Object tags (Account, Deal, Contact): neutral with the object icon. A tag that opens something gets a hover fill and a trailing chevron; a static tag never changes on hover.

8. **Citations are named objects with their own coding.** Inline chip after the claim: source type icon (email, call, note, CRM field, web) plus a short name, "+N" when several sources back one claim, outlined in `--ai-border` with `--ai-fg` text. Click or tap opens a popover with the snippet, date and "Open"; multi-source pages 1/N. The turn footer shows a "Sources · 6" stack that opens a side list without hiding the answer. "Wrong source" is a feedback option. Selection offers "Check sources".

9. **Changes are proposed as diffs and receipted with undo.** CRM updates render as field rows: old value struck in muted text, new value at full contrast, per-row accept or reject, plus Accept all in the footer (3 grains: all, record, field). The chat shows the approval mode as a chip ("Ask first", "Review for me"). Accepted changes become a receipt with Undo for reversible actions; irreversible actions (send email) always need explicit approval and never offer a fake undo. Long or costly jobs open with a plan card: Edit plan, Start.

10. **Every state, every surface, with calm rhythm.** The cross matrix in section 7 is the definition of done: each card kind and each T and C state is specified in dock (about 420px), expanded (push, about 720px) and full page, using container queries for density rather than separate designs. Expand and full page are visible header controls, not overflow items, and carry thread, scroll and draft across. Rhythm: one reading column of about 720px in full page, large gaps between turns, medium inside a turn, small inside a block, process and meta one type step down and muted. Every animation is transform or opacity with a reduced-motion alternative; nothing moves when nothing is working.

---

## 9. Open questions for the lead

1. Approve the PLAN amendment in principle 3 (animated `BrandMark` in live turns only)?
2. Does the `--ai-gradient` card stroke conflict with PALETTE's "Gradient: one use" rule (composer border only)? v2 proposes a second sanctioned use (AI-proposed card stroke) or, if refused, a solid `--ai-border` stroke with the gradient kept for the composer.
3. Default approval mode for new workspaces: "Ask first" or "Review for me"?
4. Should expanded thinking be available to all roles, or admins only?

---

## 10. Sources

Anthropic and Claude
- [Extended thinking, Claude platform docs](https://platform.claude.com/docs/en/build-with-claude/extended-thinking)
- [Claude Help Center, extended thinking](https://support.claude.com/en/articles/10574485)
- [Claude Code issue: thinking blocks show only "Thought for Ns"](https://github.com/anthropics/claude-code/issues/36006)
- [Docs issue: collapsed summary rendering (3s dwell, 10 lines)](https://claudeissues.com/issue/62672-docs-extended-thinking-docs-omit-collapsed-summary-rendering-behavior)
- [What are artifacts and how do I use them](https://support.claude.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them)
- [Claude Science artifacts (version stepper, diff vs previous)](https://claude.com/docs/claude-science/artifacts)
- [Bug report: artifact version history removed from viewer menu](https://claudeissues.com/issue/96718-bug-artifact-version-history-removed-from-viewer-menu-across-claude-code-cowork)
- [Introducing Citations on the Anthropic API](https://claude.com/blog/introducing-citations-api)
- [Claude web search guide (inline citations)](https://www.clauder-navi.com/en/claude-web-search/)
- [Use research on Claude](https://support.claude.com/en/articles/11088861-using-the-research-feature)
- [Anthropic: Research announcement](https://www.anthropic.com/news/research)
- [aiuxplayground: Claude output teardown](https://aiuxplayground.com/teardowns/claude/output)
- [Branching a chat in Claude](https://www.nodea.ai/blog/branching-ai-chat-guide)

OpenAI
- [Introducing the Codex app](https://openai.com/index/introducing-the-codex-app/)
- [Codex app code review pane](https://learn.chatgpt.com/docs/code-review.md?surface=app)
- [Community: "Worked for 58s" and completion timestamps](https://community.openai.com/t/feature-request-show-completion-timestamps-for-every-codex-run/1393414)
- [Codex TUI source notes (elapsed format, separator)](https://forge.lthn.ai/core/core-agent-ide/src/commit/c577e94b675da3aae23e9466e44cffec7cd19f21/codex-rs/tui)
- [Codex cloud "Create PR" dropdown, Copy git apply](https://community.openai.com/t/codex-cloud-always-fails-to-create-or-update-pr/1376686)
- [aiuxplayground: ChatGPT output teardown](https://aiuxplayground.com/teardowns/chatgpt/output)
- [TechRadar: o3-mini reasoning summaries backlash](https://www.techradar.com/computing/artificial-intelligence/openai-changes-chatgpt-o3-mini-to-work-more-like-deepseek-r1-but-faces-backlash-from-users)

Google
- [Generative UI, Google Research blog](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/)
- [Gemini help: visual layout, dynamic view, rich cards](https://support.google.com/gemini/answer/16741341)
- [Introducing A2UI](https://developers.googleblog.com/introducing-a2ui-an-open-project-for-agent-driven-interfaces/)
- [A2UI repository](https://github.com/google/A2UI)
- [Use Deep Research in Gemini Apps](https://support.google.com/gemini/answer/15719111)
- [Gemini API Deep Research, collaborative planning](https://ai.google.dev/gemini-api/docs/deep-research)

Perplexity, Linear, Notion, kits, surfaces
- [aiuxplayground: Perplexity citations teardown](https://aiuxplayground.com/teardowns/perplexity/citations)
- [shadcn inline citation (touch caveat)](https://www.shadcn.io/ai/inline-citation)
- [Linear: developing the agent interaction](https://linear.app/developers/agent-interaction)
- [Linear: agent best practices](https://linear.app/developers/agent-best-practices)
- [Notion: choose how Notion Agent asks for approval](https://www.notion.com/help/choose-how-notion-agent-asks-for-your-approval)
- [Notion releases, 28 Aug 2026 (suggested edits)](https://www.notion.com/releases/2026-08-28)
- [Notion developer docs, comments and suggested edits](https://developers.notion.com/guides/mcp/tools-comments)
- [Notion sidebar help](https://www.notion.com/help/sidebar)
- [AI SDK Elements: Tool](https://elements.ai-sdk.dev/components/tool)
- [Intercom: expandable Messenger](https://www.intercom.com/changes/en/80878-new-ui-for-fin-answers-and-handover-to-teammates-in-the-messenger)
- [Intercom community: show "Expand window" directly](https://community.intercom.com/ideas/show-expand-window-directly-instead-of-hiding-it-in-the-three-dot-menu-14650)
- [Drupal AI chatbot: expand vs full screen](https://www.drupal.org/node/3518356)
