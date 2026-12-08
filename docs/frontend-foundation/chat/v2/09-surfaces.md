# 09. Chat surfaces: panel, full page, Home and every move between them

Status: v2 spec for review, 7 Dec 2026. Owner: chat v2 team. Writes only inside `docs/frontend-foundation/chat/`.

Inputs read: `../../PLAN.md` §2 (P3, P4, P9, P10), §2.1 (H1 no shimmer, H2 sentence case), §4.2 colour rule, §4.4 widths (`--width-ask: 400`, `--width-read: 720`), §4.6 motion tokens, §4.7 z-index, §4.8 breakpoints, §6.3 and §6.5 (top bar, `AskButton`), §6.8 (Ask Raya and Inbox), §6.10 (surfaces, URL schema, history rules, back model), §7.E (conversation archetype), §7.I (sheets), §8.5 (AI visual language), §8.6 (loading), §9.3 (keymap and browser-owned combos), §9.4 (focus); `../../audit/07-navigation-ia.md` §1 to §6 (rows "Ask about this deal", "Ask panel thread", `/threads/<id>`, wireframes 6.1 and 6.2); `../01-inventory.md` §2 (8 surfaces, 4 renderers); `../03-states.md` (state list C0 to C5 and T0 to T17, used as the coverage checklist in §15); `../05-micro-interactions.md`; `../../color/PALETTE.md` and `palette.css` (Jamun, the recommended palette; AI values used below); today's code `src/components/SideChat.jsx` (the `SideChat` panel, `contextOf`, `asksFor`, the `AskPill` and its `NO_PILL` list), `src/App.jsx:398`, `src/components/Shell.jsx:55` (the green logo box with the `spark`).

User feedback this doc answers directly: "this chat opens as a sidebar, it opens a whole page view, all these things. See how we could handle all those."; feedback 2 (no tally mark: Raya's own spark logo in its green box is Raya's face and loader); feedback 3 (chips and CTAs need their own visible affordance in both modes); feedback 7 (one card system that works at every width and in every state).

House rules applied throughout: no em dashes; sentence case; terse copy; GPU-only animation (`transform`, `opacity`); a reduced-motion alternative for every animation; Iconsax-style linear icons; every colour pair checked in light and dark (§14).

---

## 0. Decisions in one screen

1. **One thread, many views.** A thread is one object in one store with one turn machine (03 §1). The panel, the full page, the agent page and the phone screen are views of it. Expanding or collapsing never copies, reloads or restarts anything: draft, caret, attachments, dictation, scope, scroll anchor and the live stream all carry over.
2. **Four surfaces, not seven.** S1 Ask panel (docked at >= 1280, overlay below), S2 thread page (`/threads/<id>`), S3 agent page (`/agents/<agentId>`, chat is its main tab), S4 Home hero composer (start only). The phone has no panel: Ask is the thread page, full screen. Everything else (record "Ask", bulk "Ask about 3 deals", selection "Ask about this", palette "Ask Raya", a suggestion's "Ask why") is an **entry point** into S1, not a surface.
3. **No floating launcher, no detached window, no bottom bar.** Intercom's bubble and the deleted `AskPill` float over content (P10); Gemini's Docs bottom bar duplicates the panel; detachable windows are a desktop-app idea. Rejected with reasons in §2.4.
4. **`⌘J` cycles:** closed, open and focused; open and unfocused, focus the composer; focused, close. `⌘⇧Enter` moves the thread between panel and page. The panel's form (docked, overlay, full screen) is chosen by width, never by the user.
5. **The panel is a column, not a sheet.** Docked, it pushes the page (no scrim, no focus trap, `F6` moves between page and panel) and survives navigation like Slack's split view. Peek sheets open **to the left of it**, so a record and the chat are visible together.
6. **Scope is per message, shown as a chip.** "Asking about Northstar Bio" follows the page you are on until you pin it or remove it. Each sent message keeps its own scope stamp, and a quiet divider marks a change of subject ("Now about Helix Labs"). The thread never silently carries an old record into a new question.
7. **Expand is a shared-element morph, 300ms, GPU-only.** The panel's surface plate scales to the page column, the anchor message and the composer translate to their new places and cross-fade, the rest of the page cross-fades. Collapse is the same, reversed, 200ms. Reduced motion: a 150ms cross-fade. URL changes from `?ask=<id>` to `/threads/<id>` (push); collapse goes back.
8. **Raya's face is the BrandMark.** The 24px green logo box with the spark is Raya's avatar in the panel header, the Raya row of the agent menu, and the working mark when the panel is closed. No tally mark anywhere. Teammates keep their `Face` avatars.
9. **Cards respond to their own width.** Every card is a `container-type: inline-size` box with three tiers (compact < 440, regular 440 to 639, wide >= 640). The same card JSON renders in a 368px panel and a 720px page; heavy outputs show a summary plus "Open" in compact.
10. **Background work is visible from anywhere.** When the panel is closed or showing another thread, a running turn shows as a 6px `--ai-solid` working dot on the top bar Ask button; completion is a toast; decisions land in the Inbox (the only approval surface, PLAN 6.8).

---

## 1. Benchmark: how others move AI chat between surfaces

Confidence: **D** documented by the vendor (help centre, changelog, developer docs), **O** observed in shipped product or widely reported first-hand reviews, **I** inferred from the above. Links at the end (§18).

| Product | Surfaces | Entry and keyboard | Moves between surfaces | Context in | History and multiple threads | Take | Avoid |
|---|---|---|---|---|---|---|---|
| **Notion AI** | Floating window from the corner AI button; right sidebar; full-page "Notion AI" chat from the left sidebar (O). Notion 3.0 put AI chats in the sidebar's own tab (D) | `⌘⇧J` global shortcut, even outside Notion (D); `⌘J` inside the editor for inline AI (O) | Header menu switches floating, sidebar and full page; inline AI prompts can continue in the sidebar (D, third party) | @-mention pages and people (D); the current page rides along as a removable chip (O) | Past chats list in the panel header (O) | Inline ask continues in the panel; one chat object shown in three sizes | Three user-chosen layouts for one job: a choice every user has to make |
| **Gemini in Workspace** | Right side panel in Gmail, Docs, Drive, Sheets; in Docs also a bottom bar (D) | "Ask Gemini" icon top right (D) | "Switch to side panel" and "Switch to bottom bar" (D) | The open email or document is the context; suggested prompts are built from it; @ to add Drive files (D) | Gems in the side panel (D) | Starter prompts written from the open object (Raya already does this in `asksFor`) | Two docked forms of the same panel |
| **Microsoft Copilot** (Edge, Office) | Edge sidebar pane; Copilot Chat pane in Word, Excel, PowerPoint, Outlook (D) | `Alt C` focuses the Copilot button, and if the pane is open, the chat box (D) | Office: summary card in the canvas opens the chat pane (D) | Open document; Edge page context (D) | Chat history beyond 5 recents; pinned chats (D) | Focus-or-open on one key (our `⌘J` cycle); pin important threads | License-dependent entry points that appear and vanish |
| **ChatGPT Atlas** (deprecated) | "Ask ChatGPT" sidebar beside the page; agent mode (D) | Button top right of the browser (D) | Sidebar to agent mode for multi-step actions (D) | The current page, gated by a per-site visibility toggle in the address bar (D) | ChatGPT history | A visible, per-page "can it see this" control: our removable scope chip | A product line that was retired: a sidebar alone was not a reason to switch |
| **Claude desktop and claude.ai** | Full-page chat; artifacts open in a side panel so the chat stays readable (O); quick-entry floating prompt on desktop (O) | Desktop quick entry hotkey (O) | Artifact panel opens beside the chat and can go full width (O) | Attachments, projects | Sidebar of chats, starred chats (O) | Heavy output in a side panel next to a narrow chat: our "Open" on compact cards | Quick-entry floating window (OS-level, not a web app pattern) |
| **Claude in Chrome** | Chrome side panel next to the page; now runs as a Cowork session on paid plans (D) | Toolbar icon (D) | Panel works across a tab group; drag tabs in to add them (D) | The tab you are on, no setup (D) | Session in the panel | Context = what you are looking at, no setup | Context that silently changes with every tab switch, mid-task |
| **Intercom Messenger** | Launcher bubble, then a panel (about 400 wide), then an expanded view for Help and News; full screen on phones (O, D for expand limits) | Launcher; custom launchers (D) | Expand is hidden in a three-dot menu, which users ask to surface (D, community) | The page the visitor is on | Conversation list as the Messenger home (O) | Panel to expanded with the same conversation; the user ask: make Expand a visible button | A launcher bubble that floats over content |
| **Linear Agent** ("Ask Linear") | Agent chat in the desktop and mobile apps; opens in a maximized overlay per one changelog entry; split view chats (D) | `⌘J` opens a chat or returns to recent ones; `@Linear` in comments (D) | Split view; Agent button on a diff opens that session (D) | Related chats surface for what you are viewing; start a new chat when the subject changes (D) | Several chats open as toolbar tabs, with unread and working markers; "Chat history" grouped Today, Last week, Older (D) | `⌘J`; history grouped by recency; "related to this" first; working and unread markers per thread | Tabs in a narrow panel (we use the history list instead, §7) |
| **Slack AI split view** | Agent pane beside a channel; Messages tab (D) | Top bar entry point (D) | Split view stays open while you move around Slack (D); December 2025 desktop split view pins channels, threads or agents side by side (D) | Developers set suggested prompts and loading states (D) | App threads (D) | The panel survives navigation; the app owns its loading states | Nothing significant |
| **Dia** (The Browser Company) | Right chat panel beside the page (O) | `⌘E` (O, reviews) | Arc's sidebar mode returning (D, interview) | The open tab is attached as context with no selection needed; type @ to add other tabs (O) | Chats per window (O) | Page attached by default, more pages with @ | Nothing significant |
| **Superhuman Ask AI** | Left sidebar on desktop; icon above the inbox on mobile (D) | `?` key (D) | "Write with AI" hands off to Ask AI when it needs clarification (D) | Indexed mail, calendar, web (D) | Past chats retrievable (D) | Hand-off from an inline AI action into the panel with the context kept | A single-letter global key for chat (Raya's `?` is the shortcut sheet) |

**What the benchmark says, in five lines.**
1. Everyone with a side panel lets it **survive navigation** (Slack D, Chrome D, Notion O). Raya's panel already does (`SideChat.jsx` header comment, 8 Nov 2026); keep it.
2. The products users praise attach **the thing on screen as visible, removable context** (Dia, Atlas visibility toggle, Gemini, Notion chip). Hidden context is the complaint.
3. **Expand is a first-class button** where it exists, and users ask for it where it hides (Intercom community D). Raya's current "Open full page" uses the `link` icon; it becomes an expand icon with a tooltip and a key.
4. **`⌘J`** is the de facto chat key in work tools (Linear D, Notion `⌘⇧J` D), and Raya's keymap already reserves it (PLAN 9.3).
5. **Multiple threads** live in a recency-grouped history with working and unread markers (Linear D, Copilot pins D), not in tabs inside a 400px panel.

---

## 2. The surface model

### 2.1 Surfaces

| # | Surface | Route or param | When it is used | Size | Composer | Renders |
|---|---|---|---|---|---|---|
| S1 | **Ask panel** | `?ask=<threadId>` or `?ask=new` on any route | Quick questions and actions while the page behind still matters: a record, a list, the Inbox. Default for every "Ask" entry point | Docked 400 (360 to 560) at >= 1280; overlay 400 at 768 to 1279; never on phones (S2 instead) | Panel composer, scope chip on | One thread |
| S2 | **Thread page** | `/threads/<id>` (today `#/chat/<id>`) | Long work: reading a long answer, a table card, a multi-step job, a document; or the user asked (expand, `⌘⇧Enter`, `⌘`-click a thread row, palette `⌘Enter`) | Main column, thread `--width-read` 720 centred, optional context rail 360 at >= 1280 (7.E) | Docked at the column bottom, 56 to 200 | One thread |
| S3 | **Agent page** | `/agents/<agentId>` (today `#/team/<id>`); a specific thread `?thread=<id>` | Working with one teammate: their jobs, their settings and their chat (7.E) | As S2, with the agent's header and tabs | As S2, placeholder "Message Sachin" | The agent's current thread |
| S4 | **Home hero composer** | `/home` | Starting something new from the front door. It never shows a thread: sending moves to S2 (§9.6) | Hero composer 640 wide in the Home column | Hero composer (large), scope "Whole workspace" | Nothing; starters only |
| S2p | **Phone thread** | `/threads/<id>`, `/threads/new` | Every Ask on phones (< 768). There is no panel form on a phone: a full-screen panel and a full-screen page are the same thing, so there is one | Full screen | Bottom docked, above the keyboard | One thread |

Entry points that are **not** surfaces (each resolves to S1, or S2 on phones; full table §3.1): top bar Ask button, `⌘J`, record header "Ask", record More "Ask Raya about Northstar Bio", list bulk bar "Ask about 3 deals", text selection "Ask about this" (in emails, notes, artifacts), palette row "Ask Raya: <query>", `AiSourceCard` "Ask why", a toast's "Open" for a finished turn, a thread row in `/threads` (opens S2), the Threads group in the sidebar (opens S2).

### 2.2 Rules (testable)

| Rule | Statement | Check |
|---|---|---|
| SF1 | One thread is visible in at most one surface per tab. Opening thread X as a page while the panel shows X hides the panel (no animation: the expand morph is the transition); leaving the page restores the panel on X | e2e: expand, assert one `[data-thread-id=X]` in the DOM |
| SF2 | Every surface reads the same `turnPhase` and the same draft for a thread (03 §1). No surface owns chat state | unit: two mounted views of one thread render identical phase |
| SF3 | The panel form is a function of viewport width only (§10). There is no user setting for docked vs floating | unit on `askForm(width)` |
| SF4 | The panel is never shown on: S2 or S3 (the page has its own composer; 7.E hides the Ask button), Focus pages (Sign in, Get started, Build, Welcome, Import, 7.H), and while a full-screen dialog is open on phones. On those pages `⌘J` focuses the page composer if there is one, else does nothing and announces "Ask is not available here" | e2e per archetype |
| SF5 | Home keeps the panel if it was open when you arrived (you were mid-thread). The hero placeholder then reads "Start a new chat" so the two composers say what each does | e2e |
| SF6 | Every entry point names its scope before the user sends (§6). No entry point sends on its own except a starter chip the user clicked | unit per entry |
| SF7 | A peek sheet opened while the panel is docked anchors to the panel's left edge (§9.3). Sheets never cover the docked panel | e2e at 1440, 1280 |
| SF8 | The panel is a column, not an overlay layer, when docked: no scrim, no focus trap, `Esc` never closes it (§3.3) | e2e |

### 2.3 Choosing the surface

```
User intent                                    Surface
-------------------------------------------    ---------------------------------------
"Quick question about what I am looking at"  -> S1 panel, scope = the page
"Start something new" (from Home)            -> S4, then S2 after send
"Keep going on a long thread"                -> S2 (expand from S1, or open from Threads)
"Work with Sachin"                           -> S3 agent page
Any of the above on a phone                  -> S2p
A finished background job                    -> toast Open: S1 on that thread (S2 on phones)
An approval produced by any thread           -> Inbox sheet (never a chat surface)
```

### 2.4 Rejected surfaces

| Candidate | Seen in | Why not for Raya |
|---|---|---|
| Floating launcher bubble or pill | Intercom, today's `AskPill` | Floats over content (P10: nothing floats over content); PLAN 6.8 deleted the pill and its `NO_PILL` allowlist. The top bar Ask button and `⌘J` replace it |
| Floating, draggable chat window | Notion AI floating mode | Covers data the user is asking about; a third layout to choose between |
| Bottom bar | Gemini in Docs | A second docked form of the same panel; eats the vertical band budget (PLAN 4.4.1) |
| Detached window | Cursor requests, desktop apps | A web app in one tab; the thread page in a new tab (`⌘`-click) covers it |
| Tabs inside the panel | Linear toolbar tabs | At 400px, three tabs of truncated titles is noise; the history list with working and unread markers does the same job (§7) |
| A separate "compact popup" for Ask about this record | Inline AI popovers | An entry point opening a mini chat creates a fifth renderer (01 counts 4 already). It opens the panel with the scope set instead |

---

## 3. Entry points and keyboard

### 3.1 Entry points

| Entry | Where | Opens | Scope chip | Prefill | Sends? |
|---|---|---|---|---|---|
| Ask button, top bar | Every page with a top bar except Home, S2, S3 (6.5 item 6) | S1 on the last panel thread (or New chat if none in 24h) | The page (auto) | none | no |
| `⌘J` / `Ctrl J` | global, also in inputs | §3.2 cycle | The page (auto) | none | no |
| Record header "Ask" (ghost button, `ai-mark` icon, A6) | Record page, record peek footer More | S1, **new chat** | Pinned to the record | none | no |
| Record More "Ask Raya about Northstar Bio" | Record More menu, card `.` menu | S1, new chat | Pinned to the record | none | no |
| Bulk bar "Ask about 3 deals" | List or board with a selection | S1, new chat | "3 deals" (pinned, ids frozen at click) | none | no |
| Selection "Ask about this" (popover on text selection, 300ms after mouseup) | Email thread, note, artifact, knowledge item | S1 on the current panel thread | The page, plus a quote attachment of the selection | The quote, caret after it | no |
| Palette "Ask Raya: <query>" (last row, 6.7) | `⌘K` | `Enter`: S1 and **sends**. `⌘Enter`: S2 and sends | The page behind the palette | The query | yes (the user typed and chose it) |
| `AiSourceCard` "Ask why" | Hover card on an AI value (8.5 A9) | S1, new chat | Pinned to the record | "Why did you suggest Dec 24 for close date?" | no |
| Starter chip in the empty panel | S1 empty state | stays in S1 | as shown | The chip text | yes (the user clicked a question) |
| Toast "Open" on a finished turn | Toast (T17) | S1 on that thread, scrolled to the receipt | Thread's last scope | none | no |
| Threads sidebar group, `/threads` rows | Sidebar, Threads page | S2 | n/a | n/a | n/a |
| Deep link `?ask=new&about=deal:006X` | Email notification "Ask about this deal" | S1 (S2p on phones) | Pinned to that record | none | no |

Copy rules: entry labels at most 3 words plus the object ("Ask about 3 deals"), sentence case. The entry icon is `ai-mark` in `--ai-fg` on a neutral ghost button (8.5 A6); Raya's BrandMark is reserved for Raya's own face (§4.2).

### 3.2 `⌘J`, one key, three states

```
              ⌘J                         ⌘J                          ⌘J
 [closed] ---------> [open, focus in composer] ---------> [closed, focus back to the opener]
                            ^      |
                 ⌘J or F6   |      | click or Tab into the page
                            |      v
                     [open, focus in page]
```

- Closed: open the panel in its width-chosen form, restore the last thread and its draft, focus the composer with the caret at the end of the draft.
- Open, focus outside the panel: focus the composer (do not close). This is Copilot's `Alt C` behaviour (D) and stops `⌘J` from closing a panel the user only wanted to type into.
- Open, focus inside the panel: close, focus returns to the element focused before the panel took focus (today's `back` ref in `SideChat.jsx` keeps this).
- On S2 and S3: `⌘J` focuses the page composer. On Focus pages: nothing, announce "Ask is not available here".
- Windows: `Ctrl J` is Chrome and Edge Downloads; the provider calls `preventDefault`; if QA finds the browser wins, the Windows binding is `Ctrl Shift Space` (PLAN 9.3 risk, unchanged).

### 3.3 Keymap rows (to add to `keymap.ts`, scope `ask`)

| Keys | Scope | Action | Notes |
|---|---|---|---|
| `⌘J` / `Ctrl J` | global, in inputs | The cycle above | exists in PLAN 9.3 |
| `⌘⇧Enter` | ask (panel or S2), in inputs | Open as page / Back to panel | Pairs with `⌘Enter` = "open full page" in lists (PLAN 9.3); `Shift Enter` stays newline, `⌘Enter` stays send. Not browser-owned |
| `⌘⌥N` / `Ctrl Alt N` | ask | New chat | `⌘N` and `⌘⇧N` are browser-owned; QA confirms `Ctrl Alt N` is free on Windows Chrome and Edge in Phase 3. Also `/new` in the composer |
| `F6` | global while the panel is docked or a non-modal overlay | Move focus between the page and the panel | Same key the peek uses (PLAN 12.1 R13); with a peek and the panel open it cycles page, peek, panel |
| `Esc` | ask | Closes the top layer inside the panel (menu, popover, history level 2). With nothing open: docked form moves focus to the page and keeps the panel; overlay and modal forms close | Esc never closes a docked column (it is not a layer, SF8), and **never stops a run** (stopping is a write; Stop has its own control, 03 T14) |
| `⌘K` from inside the panel | ask | Palette, with the Threads group first | No separate history key: the palette is the history search |
| `/new`, `/history`, `/page` | composer slash menu | New chat, History, Open as page | Slash menu exists (03 C2b) |
| `↑` in an empty composer | composer | Edit the last user message | 05 owns the details |

Every row shows in the `?` sheet and in its control's tooltip ("Open as page ⌘⇧↵"), with `aria-keyshortcuts` (P5).

---

## 4. Panel anatomy

### 4.1 Wireframe (docked, 400 wide, light)

```
 x=0                                                                      x=400
+--------------------------------------------------------------------------+
| [≡]  (R) Northstar renewal risk                  [+] [⤢] [⋯] [x]          |  header 56
|          Raya v  ·  Working                                               |
+--------------------------------------------------------------------------+
|                                                                          |
|                         About Northstar Bio                              |  scope divider (first)
|                                                                          |
|                           +-------------------------------------------+  |
|                           | Is the Northstar renewal at risk?          |  |  user message
|                           +-------------------------------------------+  |
|                                                                          |
|  (R) Raya                                                                |
|  Yes, medium risk. Their champion left on Nov 28 [1] and usage is        |
|  down 22% since October [2].                                             |
|                                                                          |
|  +--- card (gradient stroke, see 10-cards) --------------------------+   |
|  | [deal] Northstar Bio, Renewal           At risk                   |   |  card header
|  |-------------------------------------------------------------------|   |
|  |  ARR         $180,000                                             |   |  card body (compact tier)
|  |  Close date  Dec 24                                               |   |
|  |  Champion    Ron B. (left Nov 28)                                 |   |
|  |-------------------------------------------------------------------|   |
|  |  2 sources                              [Open record]             |   |  card footer
|  +-------------------------------------------------------------------+   |
|                                                                          |
|  Thought and searched for 4s                       (collapsed trace)     |
|                                                                          |
+--------------------------------------------------------------------------+
|  +--------------------------------------------------------------------+  |
|  | [deal] Asking about Northstar Bio  v                     [pin] [x] |  |  scope chip row 32
|  | Ask about Northstar Bio                                            |  |  composer 56 to 200
|  | [+]  [Agent v]                                      [mic]  [send]  |  |
|  +--------------------------------------------------------------------+  |
+--------------------------------------------------------------------------+
  padding x 16 | message gap 16 | composer inset 12 | bottom 12 (+ safe area)
```

Card internals, citation chips, the trace line ("Thought and searched for 4s": one line, user feedback 5) and the composer's own controls belong to the sibling v2 docs (cards, thinking and loading, composer). This doc fixes only where they sit and how they change with width (§12).

### 4.2 Header (56, sticky, `--card` surface, bottom hairline `--border`)

| Slot | Control | Spec |
|---|---|---|
| 1 | History `[≡]` | 28px ghost icon button, Iconsax `clock` linear 20, tooltip "History". Opens history as level 2 (§7). `aria-expanded` |
| 2 | Avatar | 24px. Raya: the **BrandMark** (green logo box with the spark, PLAN P4: the only place the spark renders). A teammate: their `Face` at 24 with the presence dot off |
| 3 | Title and meta (two lines) | Title: thread title, 14/20 600 Manrope, `--foreground`, one line, ellipsis, full title in a tooltip after 600ms. New chat: "New chat". Meta: 12/16, `--muted-foreground`: the **agent chip** "Raya v" (a button, §8) then a dot then the phase word from 03 §8 ("Working", "Needs you", "Done 2m ago") or nothing at rest. Title is generated after the first reply (03); it cross-fades when it changes (T13 in §13) |
| 4 | New chat `[+]` | Iconsax `edit-2` linear, tooltip "New chat ⌘⌥N". Disabled with reason "This chat is empty" on an empty new chat (H3: disabled only when it cannot run) |
| 5 | Expand `[⤢]` | Iconsax `maximize-4` linear, tooltip "Open as page ⌘⇧↵". On an empty new chat it still works: it creates the thread id client side (03 C0, client ids) and opens `/threads/<id>` with the draft |
| 6 | More `[⋯]` | Menu: Rename, Pin, Copy link, Move to agent (only with a teammate), Delete chat (confirm 400, "Delete this chat?"). Width settings are not here (drag the edge) |
| 7 | Close `[x]` | Iconsax `close` linear, tooltip "Close ⌘J". Overlay forms: also the scrim (modal) and swipe right on touch |

Header rules: at most 4 icon buttons right of the title (P2 analogue for icon rows); under 380 panel width the New chat button moves into More. No AI hue in the header (8.5 never #5): the BrandMark carries the identity, the green is brand.

### 4.3 Body

- Scroll region `role="log" aria-live="polite" aria-relevant="additions"` (kept from today). It reserves the composer's height (7.E) so the last message is never under it.
- Padding x 16, message gap 16 (same as S2, so the morph only changes width).
- Stick-to-bottom while the user is within 48px of the end; scrolling up releases it and shows a "Jump to latest" button (05 owns the motion).
- Empty state (S1 new chat), top-aligned, 48 below the header, left-aligned at the 16 inset:

```
+--------------------------------------------------------------+
|  (R)  How can I help with Northstar Bio?                     |   16/24 600; "How can I help?" with no scope
|                                                              |
|  [chat] Summarise Northstar Bio                              |   starter chips: secondary fill,
|  [chat] What should I do next here?                          |   1px --control-line border, 32 tall,
|  [chat] Draft a follow-up to Ron                             |   full width, left aligned
|                                                              |
|  Recent about Northstar Bio                                  |   12/16 600 muted, only if any
|  Renewal risk check            2d                            |   up to 3 thread rows (opens in panel)
|  Pricing questions             Nov 30                        |
+--------------------------------------------------------------+
```

Starters come from `asksFor(scope)` (today's function, rewritten per scope kind: record, list with selection, Inbox, workspace). At most 3 (Clarify and Gemini both show 3; more is a menu). The "Recent about" group is Linear's "related chats" (D) and answers "did I already ask this".

### 4.4 Composer region

- The composer sits in a 12px inset at the panel bottom, full panel width minus 24. Its controls (mode chip, plus menu, voice, send) are specified in the composer doc; at panel width it uses its compact layout (mode chip shows the icon and a short label, the plus menu is one button).
- **Scope chip row** (32) inside the composer, above the text: §6.
- Focus: on open, on thread switch, after expand and collapse. Placeholder by scope: "Ask about Northstar Bio", "Ask about 3 deals", "Ask Raya" (workspace), "Message Sachin" (teammate thread).
- The `--ai-gradient` border shows only while the composer is focused or Raya is answering (PLAN P4, 8.5): the panel is the main place users see it.

### 4.5 Panel shell tokens (component tier, `tokens/components.css`)

```css
:root {
  --ask-w: 400px;            /* = --width-ask (PLAN 4.4); the user's resized width overrides per user */
  --ask-w-min: 360px;
  --ask-w-max: 560px;
  --ask-main-min: 640px;     /* the page beside a docked panel never gets narrower */
  --ask-head-h: 56px;        /* = SideSheet header, one rhythm with sheets */
  --ask-pad-x: 16px;
  --ask-gap: 8px;            /* the inset gap between shell cards (PLAN 6.8) */
  --ask-radius: 12px;
  --ask-shadow-overlay: var(--shadow-lg);  /* overlay forms only; docked has no shadow */
  --ask-z-docked: var(--z-sidebar);        /* 30 */
  --ask-z-overlay: var(--z-sheet);         /* 60, the overlay form behaves like a sheet layer */
}
```

Colours are semantic tokens only (§14): surface `--card`, header hairline `--border`, resize line `--control-line`.

---

## 5. Widths and resize

### 5.1 Width by viewport (inset shell: sidebar, 8px gaps, white cards)

| Viewport | Sidebar | Panel form | Panel width | Main card width with panel open | Notes |
|---|---|---|---|---|---|
| >= 1920 | as persisted | Docked | 400 default, user 360 to 560 | 1920 - 256 - 24 - 400 = 1240 | Plenty: no change |
| 1440 to 1919 | as persisted | Docked | 400 default; max = min(560, vw - sidebar - 24 - 640) | 1440 expanded: 760; rail: 960 | At 1440 expanded the max is 520 |
| 1280 to 1439 | collapses to rail **while open** (not persisted, PLAN 6.8) | Docked | 400 default, max 560 | 1280: 800; 1439: 959 | Closing the panel restores the sidebar's persisted state |
| 1024 to 1279 | rail by default | **Overlay, non-modal** (no scrim, page stays usable, `F6`) | 400 fixed | page keeps its full width under it | Like the non-modal peek (6.10.1) |
| 768 to 1023 | rail, peek overlay | **Overlay, modal** (scrim `--overlay`, focus trap, tap scrim to close) | 400 fixed | full width under the scrim | Swipe right to close on touch |
| < 768 | left sheet | **No panel**: Ask opens S2p, full screen | 100vw | n/a | §10.5 |

`askForm(vw)` returns `docked | overlay | modal | page`. If a user resize or a sidebar expand would make the main card narrower than `--ask-main-min` (640), first the sidebar goes to rail (transient), then the panel clamps; the docked form never squeezes the page below 640.

### 5.2 Resize (docked only)

```
   page card                gap   panel
 ...............|          | 8 |<-- handle: 8px hit area centred on the gap
                |          |   |    visible line 2px x 32px, --control-line,
                |          | ‖ |    shown on hover, focus and drag only
                |          |   |
```

- Handle: `role="separator" aria-orientation="vertical" aria-label="Resize Ask panel" aria-valuemin=360 aria-valuemax=<max> aria-valuenow=<w>`, focusable, tooltip "Drag to resize. Double-click to reset."
- Pointer: live width while dragging (direct manipulation, no animation; the one sanctioned layout change in this doc because the user's hand drives it). Cursor `col-resize`. Snap to 400 and 480 within 12px.
- Keyboard: `←` / `→` ±16; `Home` min; `End` max; `Enter` or double-click resets to 400. Changes announce "Panel width 480" (polite, debounced 500ms).
- Persisted per user and device in `localStorage` `raya:ask:width:v1` (try/catch; a convenience, never required).
- Overlay and modal forms are not resizable (400 fixed); the phone form is full width.

---

## 6. Page context and scope

### 6.1 What scope is

Scope is "what this message is about": zero or more record references the message is sent with. It is **per message**, not per thread. It is never a dump of the page: the client sends ids (`{ kind: 'deal', id, label }`, list filter key and selected ids, or a quote), and the server reads what it needs with the user's permissions.

### 6.2 The scope chip

```
Auto (follows the page):        [deal] Asking about Northstar Bio  v                 [pin] [x]
Pinned (stays on navigation):   [deal] Asking about Northstar Bio  v                 [pinned] [x]
Selection (frozen at click):    [deal] Asking about 3 deals  v                              [x]
Quote attached:                 ["] "Can we move the renewal to Q1?" from Ron's email       [x]
Workspace (no record):          [globe] Whole workspace  v
Removed by the user:            [+ Add context]      (ghost, muted, opens the same menu)
```

- Chip: 24 tall inside the 32 row, radius 6, fill `--secondary`, text `--secondary-foreground` 12/16 500, **1px `--control-line` border** so it reads as a control in both modes (user feedback 3: chips were invisible). Object icon 16 linear in `--muted-foreground`. The chevron opens the scope menu.
- Not AI-coloured: scope is the user's context, not Raya's output (8.5 never #5).
- Pin: a 20px icon button `--muted-foreground`, filled pin when pinned, tooltip "Keep this context" / "Context kept". Remove: `x`, tooltip "Don't send this context".
- Scope menu (popover 280): "This page: Northstar Bio" (auto), records mentioned in this thread (up to 5), "Selected: 3 deals" (when a selection exists), "Whole workspace", "Search records..." (the @-mention picker). Picking pins.

### 6.3 How the chip follows navigation

| Thread state | Chip mode | User navigates to Helix Labs | Result |
|---|---|---|---|
| Empty (new chat) | auto | chip becomes "Asking about Helix Labs" | 150ms cross-fade of the label (T11); starters and placeholder update |
| Has messages, chip auto | auto | chip becomes "Asking about Helix Labs" with a 1.2s `--duration-highlight` fade of `--accent` behind it | The next message is about Helix; on send, a divider "Now about Helix Labs" is inserted before it |
| Has messages, chip pinned | pinned | chip stays "Northstar Bio" | Nothing changes. A one-line hint under the chip for 4s: "On Helix Labs. Use it instead?" with "Switch" (ghost) |
| Chip removed | none | stays removed | Removal sticks for the thread until the user adds context |
| Page with no single record (a list, Inbox) | auto | "Asking about Deals: Open deals" (list scope with its filter) or "Whole workspace" | List scope sends the view key and filter, never every row |

Dividers inside the thread (12/16 500 `--muted-foreground`, centred, no lines): "About Northstar Bio" before the first scoped message, "Now about Helix Labs" on change, "Now about the whole workspace" when removed. Each user message also carries its scope in its hover meta ("About Northstar Bio, 14:02"). This is how one long panel thread survives a day of page hopping without mixing subjects silently (Linear's advice to start a new chat on a subject change is good advice; the divider makes it unnecessary for small hops).

### 6.4 Privacy and permission

- A record the user cannot see never appears as scope (the chip resolves labels through the same permission check as the page).
- Removing the chip is respected by the server (no implicit page context), like Atlas's per-site visibility toggle (D).
- Shared thread links (`Copy link`) open for teammates only if they can see the scoped records; otherwise the scoped cards show "You don't have access to this deal".

---

## 7. Thread history and switching

### 7.1 History as level 2 inside the panel

`[≡]` replaces the panel body with history (PLAN N2 pattern: same container, back chevron, level 1 stays mounted with its scroll and draft). Not a URL change (it is a picker, not a place).

```
+--------------------------------------------------------------+
| [<] History                                         [x]      |  header 56: back chevron returns to the thread
+--------------------------------------------------------------+
| [search] Search chats                                        |  input 32, focused on open
| (All) (This record) (Working 2) (Needs you 1)                |  filter chips, single select, 28 tall
+--------------------------------------------------------------+
| About Northstar Bio                                          |  group: related to the page first (Linear D)
|  (R) Renewal risk check                 Working   •   now    |
|  (S) Northstar contacts             Needs you   •  12:40     |
| Today                                                        |
|  (R) Pipeline at risk this week                      09:12   |
| Yesterday                                                    |
|  (O) Fintech CFO list, 40              Done      •   Fri     |
| Last 7 days                                                  |
|  ...                                                         |
+--------------------------------------------------------------+
| [All chats]                                                  |  opens /threads (page), closes the panel
+--------------------------------------------------------------+
```

- Row (48): 20px avatar (BrandMark for Raya, `Face` for teammates), title 14/20 one line, right: status word with a dot (Working: `--ai-solid` 6px dot, the allowed pulse; Needs you: `--warning` dot plus the word; Done: none) and the time in Geist Mono 12/16 `--muted-foreground`. Status is always a word (P7).
- Groups: "About <page record>" (only on a record page), Today, Yesterday, Last 7 days, Older (Linear D grouping). Pinned threads first in their own group "Pinned" when any exist (Copilot D).
- Keyboard: `↓` from search into the list, `J`/`K` or arrows, `Enter` opens in the panel, `⌘Enter` opens as page, `Esc` back to the thread.
- Picking a thread: level 2 slides out, the picked thread renders with its own draft and scroll (T9). The previous thread's draft stays saved.

### 7.2 Quick switch without history

- `⌘K` from inside the panel puts the palette's Threads group first; `Enter` opens the thread in the panel, `⌘Enter` as a page.
- A running thread you left keeps running; its status shows in history and on the Ask button (§11).

### 7.3 The Threads page

`/threads` (today `#/chats`) lists every thread for the full-page job: filters, archive, bulk delete. Rows open S2. It is the "All chats" link target. Its spec stays with 07 §3.3; this doc only fixes that the panel's history and this page read the same thread index.

---

## 8. Multiple agents

### 8.1 Model

- A thread has **one lead**: Raya or a teammate (Sachin, Outbound Prospector). The lead's avatar is in the header; the composer placeholder names them ("Message Sachin").
- Others can **join** a thread when the user @-mentions them or the lead hands over work the user should know about. Each message shows its author avatar and name. Internal model routing never shows (PLAN 8.6: "internal routing never shows"); a teammate taking ownership of a job does ("Sachin joined to build the list").
- Raya (the default lead) answers directly or brings in a teammate; the user never has to pick an agent to ask a question.

### 8.2 The agent chip (header meta "Raya v")

```
+--------------------------------------+
| Lead for this chat                   |
|  (R) Raya              ✓             |   BrandMark avatar
|  (S) Sachin            Working       |
|  (O) Outbound Prospector             |
|--------------------------------------|
|  Hire a teammate                     |   ghost row, opens /agents/new
+--------------------------------------+
```

| Thread state | Pick a different agent | Result |
|---|---|---|
| Empty | Sachin | The lead switches; avatar and placeholder cross-fade (T13); starters change to Sachin's |
| Has messages | Sachin | Two choices in the menu row: "New chat with Sachin" (default, `Enter`) and "Bring Sachin in" (adds him as a participant, posts "Sachin joined" in the thread) |

### 8.3 Agent pages and the panel

- S3 `/agents/sachin` shows Sachin's current thread in the page; the panel hides there (SF4).
- A panel thread led by Sachin offers "Open Sachin's page" in More. Expanding a teammate-led panel thread goes to `/threads/<id>` (the thread), not the agent page; the thread page header links to the agent.
- Several agents running at once: each thread shows its own status in history; the Ask button shows one working dot no matter how many run (a count lives in history's "Working 2" chip, not in chrome).

---

## 9. Expand to full page and collapse back

### 9.1 What is preserved

| Thing | Where it lives | On expand | On collapse |
|---|---|---|---|
| Draft text, caret and selection | `drafts[threadId]` in the chat store (not component state); composer `key={threadId}` on every surface | Restored, caret at the same offset | Same |
| Attachments, pending uploads | `drafts[threadId].files` with upload promises in the upload service | Chips re-render; uploads keep their progress | Same |
| Scope chip (auto, pinned, removed) | `drafts[threadId].scope` | Kept. On S2 an auto scope freezes to its last value (the page beside it is gone) and is shown pinned | Becomes auto again if it was auto before expand |
| Mode chip (Ask, Agent) and voice mode | `drafts[threadId]` | Kept | Kept |
| Live dictation | Voice service, outside React | Keeps listening; the voice UI remounts in the S2 composer at the same level reading | Same |
| Live turn (stream, steps, tool calls) | Turn machine (03) | Keeps streaming into the new view | Same |
| Scroll position | Anchor = first message whose bottom is below the thread's top edge, with its offset; or "stuck to bottom" | Re-applied after layout so the anchor message sits at the same y | Same |
| Open menus and popovers | Component state | Closed before the morph | Closed |
| Focus | | Composer if it had focus, else the thread log | Composer if it had focus, else the expand button's twin ("Back to panel") |
| Expanded traces and cards | `ui[threadId][messageId]` in the store | Kept open | Kept |

### 9.2 URL and history

| Action | From | To | History | `history.state` |
|---|---|---|---|---|
| Open panel (docked) | `/deals/006X` | `/deals/006X?ask=th_42` | **replace** (a docked column is not a place; Back should not close it) | `askOpen` |
| Open panel (overlay, modal) | same | same | **push** (a layer: Back closes it, like sheets 6.10.2) | `overlay: 'ask'` |
| Expand | `/deals/006X?ask=th_42` | `/threads/th_42` | **push** | `fromPanel: '/deals/006X?ask=th_42'`, `anchor` |
| Collapse ("Back to panel") | `/threads/th_42` | if `history.state.fromPanel`: `history.back()`; else `/home?ask=th_42` (replace) | back, or replace | |
| Browser Back on S2 after an expand | | the record with the panel open on the thread, anchor restored | back | |
| Navigate with the panel open | `/deals/006X?ask=th_42` | `/companies/0012?ask=th_42` | as the navigation (push) | `ask` param carried |

Carrying `ask`: the router keeps `ask` on in-app navigation with TanStack Router's search middleware (`retainSearchParams(['ask'])` on the root route), so every `Link` and `navigate` keeps the panel without each caller knowing about it. Links that must close it (Sign in, Focus pages) drop it through SF4. `ask` and `peek` coexist (the panel is not a sheet, so N1 does not apply); `ask` and `inbox` coexist on desktop; below 1280 opening the Inbox sheet closes the overlay panel (one layer at a time).

Step 1 (hash routes, Phase 3): `#/pipeline/006X?ask=th_42` and `#/chat/th_42`; same rules.

### 9.3 Peeks and the docked panel (SF7)

```
1440, sidebar rail, panel docked 400
+------+--------------------------------------------+-----------------------+
| RAIL | Deals                                       | (R) Northstar renew.. |
|      | +-------+ +-------+  +------------------+   |                       |
|      | |Helix  | |North..|  | < Deals  [^][v] X|   | ...card [Open record] |
|      | +-------+ +-------+  | Northstar Bio    |   |      clicked ^        |
|      |                      | Renewal ...      |   |                       |
|      |                      | (peek 560, right |   |                       |
|      |                      |  edge = panel's  |   | [composer]            |
|      |                      |  left gap)       |   |                       |
+------+----------------------+------------------+---+-----------------------+
```

`--sheet-right-inset: calc(var(--ask-w) + 2 * var(--ask-gap))` while docked, 0 otherwise. "Open record" in a panel card opens the **peek** (a related link, 6.10.1 S rules), `⌘`-click the record page in a new tab, `Shift` click the record page in place.

### 9.4 The morph (expand), 300ms

Elements (each gets a `view-transition-name`):

| Name | Old (panel) | New (page) | Animation |
|---|---|---|---|
| `ask-plate` | The panel card surface (a plain `--card` rectangle, radius 12, no text) | The page's main card surface | **Scale and translate only**: the new plate starts at the panel's rect (`translate(dx,dy) scale(sx,sy)`, `transform-origin: 0 0`) and goes to identity. A plain plate scales with no visible distortion; its 12px radius drifts for 300ms, which is below notice |
| `ask-title` | Header title | S2 header title | Translate from old to new position; old fades out 0 to 100ms, new fades in 100 to 250ms. No scale (text never scales) |
| `ask-anchor` | The anchor message | The same message in the 720 column | Translate only (dx, and dy = 0 by construction, §9.1); cross-fade old out 0 to 120ms, new in 80 to 260ms. Wrapping differs between widths; the cross-fade hides the rewrap |
| `ask-composer` | Panel composer | S2 composer | Translate from old to new; cross-fade 0 to 120ms out, 100 to 260ms in. The draft text is identical in both, so the cross-fade reads as one box moving and widening |
| root | The old page (record, list) | The S2 page | Old root: opacity 1 to 0, 0 to 150ms, `--ease-exit`. New root: opacity 0 to 1, 100 to 300ms. Sidebar and top bar are outside the change (same pixels) |

Timeline (ms, `--ease-enter` for movement, `--ease-standard` for fades):

```
           0        50       100      150      200      250      300
plate      |=================== scale + translate ==================|
old page   |======== fade out ========|
new page            |================= fade in ======================|
title      |== out ==|        |======= in =======|  (translate 0..300)
anchor     |=== out ===|   |========== in ==========|  (translate 0..300)
composer   |=== out ===|  |========== in ===========|  (translate 0..300)
focus                                                       ^ composer
announce                                                    ^ "Opened as page"
```

Implementation sketch (prototype and app; GPU-only because every animated property is `transform` or `opacity`; the default view-transition group animation of `width` and `height` is switched off):

```js
// expandThread(threadId): panel -> /threads/:id
async function expandThread(id) {
  const anchor = captureAnchor(panelLog)            // { msgId, top } or { stuck: true }
  const from = rectsOf(['ask-plate', 'ask-title', 'ask-anchor', 'ask-composer'])
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    || document.documentElement.dataset.motion !== 'system'
  const commit = () => flushSync(() => {
    navigate({ to: '/threads/$id', params: { id }, state: { fromPanel: currentHref(), anchor } })
  })
  if (!document.startViewTransition || reduce) {      // fallback and reduced motion
    commit(); restoreAnchor(pageLog, anchor)
    return fade(pageMain, { from: 0, to: 1, ms: 150 })
  }
  const vt = document.startViewTransition(() => { commit(); restoreAnchor(pageLog, anchor) })
  await vt.ready
  const to = rectsOf(['ask-plate', 'ask-title', 'ask-anchor', 'ask-composer'])
  const de = document.documentElement
  // plate: scale + translate from the panel rect to the page rect
  de.animate({ transform: [flip(from.plate, to.plate), 'none'] },
    { duration: 300, easing: 'var(--ease-enter)', pseudoElement: '::view-transition-new(ask-plate)' })
  // text-bearing parts: translate only, cross-fade handled in CSS below
  for (const n of ['title', 'anchor', 'composer']) {
    const t = translateOnly(from[n], to[n])
    de.animate({ transform: [t, 'none'] }, { duration: 300, easing: 'var(--ease-enter)',
      pseudoElement: `::view-transition-new(ask-${n})` })
    de.animate({ transform: ['none', invert(t)] }, { duration: 300, easing: 'var(--ease-enter)',
      pseudoElement: `::view-transition-old(ask-${n})` })
  }
}
```

```css
::view-transition-group(*) { animation: none; }        /* no width/height animation, ever */
::view-transition-old(ask-title), ::view-transition-old(ask-anchor), ::view-transition-old(ask-composer) {
  animation: vt-out 120ms var(--ease-standard) both; }
::view-transition-new(ask-title), ::view-transition-new(ask-anchor), ::view-transition-new(ask-composer) {
  animation: vt-in 160ms var(--ease-standard) 100ms both; }
::view-transition-old(root) { animation: vt-out 150ms var(--ease-exit) both; }
::view-transition-new(root) { animation: vt-in 200ms var(--ease-standard) 100ms both; }
@keyframes vt-out { to { opacity: 0 } }
@keyframes vt-in  { from { opacity: 0 } }
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}
```

Notes:
- `view-transition-name` is set on the four elements only while a transition runs (a class on `<html>`), so names never collide with other transitions (peek, sheet).
- Same-document view transitions are in every current evergreen engine; where `startViewTransition` is missing, the fallback is a 150ms fade of the new page (no broken frames).
- Anchor restore runs inside the update callback, before the new snapshot, so the new page's anchor rect is final when animation starts and `dy` is near 0.
- Long threads: the S2 log virtualises (03 performance contract); the anchor message is always rendered.

### 9.5 Collapse (S2 to panel), 200ms

Reverse of 9.4, shorter because the S2 page is the thing leaving (exits are shorter, PLAN 4.6): the plate scales from the page rect to the panel rect in 200ms with `--ease-enter`, because the panel is the thing arriving. Title, anchor and composer translate; old out 0 to 80ms, new in 60 to 200ms. Old root fades 0 to 100ms; the restored page fades in 60 to 200ms, with its own scroll restored by the router (6.10.3). Reduced: 150ms cross-fade.

If the viewport is below 1280 on collapse, the target is the overlay form: the plate goes to the overlay's rect at the right edge (same animation), and the scrim fades in 0 to 200ms (modal form).

### 9.6 Home hero to thread page (S4 to S2), 300ms

```
Before (Home)                                   After (/threads/th_43)
+-----------------------------------------+      +-----------------------------------------+
|  Good morning, Ben                      |      | < Threads   Pipeline at risk     [⋯]    |
|                                         |      |                                         |
|  +-----------------------------------+  |      |          +---------------------------+  |
|  | Which deals are at risk this week?|  | ---> |          | Which deals are at risk   |  |  user message
|  | [+] [Agent v]        [mic] [send] |  |      |          | this week?                |  |
|  +-----------------------------------+  |      |          +---------------------------+  |
|  [Prep my next meeting] [Inbox 13]      |      |  (R)  [working: spark loader, steps]    |
|  Today ...                              |      |                                         |
|                                         |      |  +-----------------------------------+  |
|                                         |      |  | [+] [Agent v]        [mic] [send] |  |  composer docked
+-----------------------------------------+      +-----------------------------------------+
```

- Send commits the user message and the working marker in the same frame (03 T0, 01 "no route hold"); the route change happens in that frame.
- `ask-composer` translates from the hero position down to the docked position (translate only), cross-fading as in 9.4. The sent text leaves the composer and appears as the user message: the message fades in with `translateY(var(--motion-shift))` to 0, 150ms `--ease-enter`, starting at 50ms.
- Home's greeting, chips and sections: opacity 1 to 0, 100ms, `--ease-exit` (root old). New root fades in 100 to 300ms.
- Back from the new thread returns to Home (push), with the hero composer empty.
- Reduced: instant route, the user message and loader appear with a 150ms fade.

### 9.7 Edge cases

| Case | Behaviour |
|---|---|
| Expand while streaming | Allowed. Stream continues; the anchor is "stuck to bottom", so the page opens at the bottom, still streaming |
| Expand while dictating | Allowed. Recording continues, level meter remounts in place, transcript keeps filling the draft |
| Expand while an approval card waits (T9) | Allowed. The card keeps its pending state; its focus target moves with it |
| Expand an empty new chat | Creates the thread client side, page shows the empty state at 720 with the same starters, draft kept |
| Collapse from a deep-linked `/threads/<id>` (no `fromPanel`) | `navigate('/home?ask=<id>', { replace: true })`: panel opens on Home (SF5) |
| Collapse on a phone | Not offered (no panel on phones). The S2p header has Back instead |
| Thread deleted in another tab while open in the panel | Panel shows "This chat was deleted." with New chat; no auto-close (today's auto-close loses context) |
| Two tabs, same thread | Both live. Turn state syncs from the server; drafts sync through `BroadcastChannel('raya-drafts')` with last-write-wins per thread |

---

## 10. Navigation with the panel open, and responsive forms

### 10.1 Navigation rules

| Event | Docked (>= 1280) | Overlay non-modal (1024 to 1279) | Modal (768 to 1023) |
|---|---|---|---|
| Sidebar or palette navigation | Panel stays; thread untouched; scope chip follows (6.3) | Panel stays | Panel closes (layer), Ask button shows the working dot if running; `⌘J` reopens on the same thread |
| A link inside the panel (record, list) | Opens a peek to the left of the panel (record) or navigates the page (list); panel stays | Opens the peek or page **under** the panel; the panel slides out (closes) for a peek so they don't stack; reopen with `⌘J` | Closes the panel, then opens |
| Navigate to S2 of the same thread | Panel hides (SF1) | Same | Same |
| Navigate to S2 or S3 of another thread | Panel hides while there; restored when leaving | Same | Same |
| Navigate to Home | Panel stays (SF5) | Panel stays | Closes |
| Navigate to a Focus page | Panel hides; restored after | Same | Same |
| Inbox sheet opens | Sheet anchors left of the panel (SF7) | Panel closes (one layer) | Panel closes |
| A dialog opens | Over everything, panel included (`--z-dialog`) | Same | Same |
| Sign out, workspace switch | Panel closes and forgets the thread id | Same | Same |

### 10.2 Desktop 1440, docked over a record

```
+----------+----------------------------------------------------+---------------------------+
| SIDEBAR  | [|] ‹ Deals › Northstar Bio, Renewal  [Ask ⌘J on]  | (R) Northstar renewal risk|
| 256      |----------------------------------------------------| Raya v · Working  [+][⤢][⋯][x]
|          | Northstar Bio, Renewal                  [Email][⋯] |---------------------------|
| Home     | Northstar Bio · Negotiation · $180,000             |  About Northstar Bio      |
| Inbox 13 | Overview  Emails 3  Meetings 1  Notes 2            |  [Is the renewal at risk?]|
| >Deals   |----------------------------------------------------|  (R) Yes, medium risk...  |
| ...      | Raya's read   At risk                              |  [card: Northstar Bio]    |
|          | Suggested (1)                                      |                           |
|          | ...                                                |  [scope: Northstar Bio]   |
|          |                                                    |  [composer]               |
+----------+----------------------------------------------------+---------------------------+
             main card 760 (>= 640, holds the 720 read column)    panel 400, gap 8
URL: /deals/006X?ask=th_42
```

### 10.3 1280 to 1439, docked with the sidebar on rail

```
+------+-----------------------------------------------------------+---------------------------+
| RAIL | page (main 800 at 1280)                                    | panel 400                 |
| 56   |                                                            |                           |
+------+-----------------------------------------------------------+---------------------------+
Opening the panel collapses the sidebar to rail (transient). Closing it restores the persisted state.
Sidebar change: instant (one frame), panel enters with T1. No width animation.
```

### 10.4 Tablet: 1180 (non-modal overlay) and 820 (modal)

```
1180 x 820, overlay non-modal                       820 x 1180, modal
+------+-------------------------+--------------+   +---------------+------------------+
| RAIL | page stays usable        | panel 400    |   | page under a  | panel 400        |
|      | (no scrim)               | shadow-lg    |   | scrim (tap to | shadow-lg        |
|      | F6 moves focus           | over the     |   | close; thread | swipe right to   |
|      |                          | page edge    |   | is kept)      | close            |
+------+-------------------------+--------------+   +---------------+------------------+
Expand: same morph to S2 full width. Resize: not available.
```

### 10.5 Phone (< 768): the thread page

```
390 x 844
+--------------------------------------+
| [<]  (R) Northstar renewal risk  [⋯] |  top bar 56 (PLAN 6.3 phone), Back = history back
|      Raya v · Working                |
+--------------------------------------+
|  About Northstar Bio                 |
|          [Is the renewal at risk?]   |
|  (R) Yes, medium risk...             |
|  [card, compact tier]                |
|                                      |
+--------------------------------------+
| [deal] Asking about Northstar Bio  x |
| Ask about Northstar Bio              |
| [+] [Agent v]          [mic] [send]  |
+--------------------------------------+  + env(safe-area-inset-bottom)
```

- Entry: the top bar Ask icon, a record's "Ask", the palette. All push `/threads/<id>` (or `/threads/new?about=deal:006X`). Back returns to the record.
- The composer stays above the on-screen keyboard: `<meta name="viewport" content="..., interactive-widget=resizes-content">` plus a `visualViewport` resize fallback for Safari. The log keeps its anchor when the keyboard opens.
- More holds New chat, History (full-screen list), Rename, Copy link.
- "Open as page" and "Back to panel" do not exist on phones.
- Push transition (T5): the thread page enters with `translateX(100%)` to 0, 300ms `--ease-enter`; Back reverses at 200ms. Swipe back is the browser's own gesture.

---

## 11. Background work and coming back

| Situation | What shows | Where |
|---|---|---|
| Turn running, panel closed or on another thread | 6px `--ai-solid` working dot at the top-right of the Ask button's icon (the one allowed pulse, 1.6s opacity 1 to 0.55; static under reduced motion). Ask button label: "Ask, Raya is working" for screen readers | Top bar |
| Turn finished, panel closed | Toast (one sentence, past tense, names the object): "Northstar Bio updated." with Open (opens S1 on the thread, scrolled to the receipt). Dot disappears | Toast region |
| Turn needs the user (T9) | Toast "Sachin needs your approval." with Review (opens the Inbox scoped to that thread, `?inbox=needs~thread:th_42`); the Ask button dot becomes a `--warning` dot | Toast, Inbox |
| Turn failed | Toast "Raya's run stopped at step 3." with Open | Toast |
| Tab hidden | Title prefix on completion: "(1) Northstar Bio · Raya" (03 T17) | Document title |
| Panel open on thread A, thread B finishes | History button gets a 6px `--foreground` unread dot; toast as above | Panel header |

The Ask button's working mark: the BrandMark at 16 in its green box is Raya's face (feedback 2), and the 6px dot is the status. No spinner, no tally, no animated logo in chrome (P4: nothing ambient).

---

## 12. Cards at panel width and full width

### 12.1 Container tiers

Every chat card root is `container: card / inline-size`. Thread logs are also containers (`container: thread / inline-size`) for message-level layout.

| Tier | Card inline size | Where it happens |
|---|---|---|
| compact | < 440 | Panel at 360 to 472 (content 328 to 440), phones (390 minus 32 = 358) |
| regular | 440 to 639 | Panel widened to 480 to 560 (content 448 to 528), tablet S2 |
| wide | >= 640 | S2 and S3 (720 column), Home previews |

```css
.chat-card { container: card / inline-size; }
@container card (width < 440px)  { .chat-card { --card-cols: 1; --card-actions-visible: 1; } }
@container card (440px <= width < 640px) { .chat-card { --card-cols: 2; --card-actions-visible: 2; } }
@container card (width >= 640px) { .chat-card { --card-cols: 3; --card-actions-visible: 3; } }
```

Cards never read the viewport (`@media` is banned inside `features/chat/cards/**`, lint rule), so a card in a 400 panel on a 1920 screen behaves like a card on a phone.

### 12.2 Behaviour per tier

| Part or card type | compact (panel, phone) | regular | wide (page) |
|---|---|---|---|
| Card header | Icon, title one line with ellipsis, status badge; meta moves to the body's first line | Title and meta on one line | Title, meta and a secondary action on one line |
| Footer actions | Primary visible, rest in a `⋯` menu (1 visible) | 2 visible + `⋯` | Up to 3 visible + `⋯` |
| Key and value facts | One column, label above value | Two columns, label left | Three columns |
| Record change (`ChangeRow`, A5) | Old value struck on one line, new value below | Old, arrow, new on one line | Same as regular, with the quote beside it |
| Email draft (A4) | Subject and 3 lines, "Show all" expands in place | 6 lines | Full body |
| Table output | First 3 rows as stacked cards; "View all 40" opens the 720 document sheet (left of the panel when docked) | 5 rows, 3 columns, horizontal scroll inside the card | 8 rows, all columns, "View all 40" opens the artifact page |
| Chart | Headline number and a sparkline; "Open chart" | Small chart, legend below | Full chart, legend right, direct labels |
| Record list (people, companies) | 3 rows then "Show 7 more" | 5 rows | 5 rows, extra column (owner, stage) |
| Citations | Numbered chips inline; tap opens the source popover; no sources row | A "2 sources" footer row expands to a list | Sources row expanded by default |
| Attachments and images | 2-column grid | 3-column grid | 4-column grid |
| Job card (T17) | Title, mono progress "12 of 40", Stop and Open | Same with the step label | Same with the elapsed clock |

**Heavy output rule:** a card whose content exceeds its compact budget (table over 3 rows, chart with more than one series, document over 120 words) shows a summary plus "Open" in compact. Open goes to the existing container for that object (document sheet 720, artifact page), never a bigger card. This keeps the panel readable, the way Claude puts artifacts beside a narrow chat (O).

**During the morph** (9.4), cards cross the compact-to-wide boundary. The anchor cross-fade hides the reflow; cards do not animate their own layout.

Tests: render every card fixture at 328, 368, 448, 528 and 720 inline size in `#/ds`; assert no horizontal overflow, the primary action visible at every tier, `--card-actions-visible` respected.

---

## 13. Motion specs, every transition

All durations and easings are PLAN 4.6 tokens. Every row animates `transform` and `opacity` only. "Reduced" applies to `prefers-reduced-motion: reduce` and `html[data-motion="reduce"]`; `data-motion="off"` makes every row instant.

| # | Transition | Trigger | Elements and properties | Duration, easing | Reduced |
|---|---|---|---|---|---|
| T1 | Panel opens (docked) | `⌘J`, Ask button, any entry | Frame 0: main card snaps to its new width (sidebar to rail if needed). Panel: `opacity 0 to 1`, `translateX(16px) to 0` | 200ms `--ease-enter` | opacity 150ms |
| T2 | Panel closes (docked) | `⌘J`, close, sign out | Panel: `opacity 1 to 0`, `translateX(0 to 16px)`; main card snaps wide at the end | 150ms `--ease-exit` | opacity 100ms |
| T3 | Overlay opens (1024 to 1279) | as T1 | Panel `translateX(100%) to 0`, `--shadow-lg` static | 300ms `--ease-enter` | opacity 150ms |
| T3x | Overlay closes | close, link, `Esc` | `translateX(0 to 100%)` | 200ms `--ease-exit` | opacity 100ms |
| T4 | Modal opens (768 to 1023) | as T1 | T3 plus scrim `opacity 0 to 1` | 300ms panel, 200ms scrim `--ease-standard` | opacity 150ms, scrim instant |
| T4x | Modal closes | scrim tap, swipe, `Esc`, close | T3x plus scrim out | 200ms, scrim 150ms | opacity 100ms |
| T4s | Swipe to dismiss (touch) | horizontal drag | Panel follows the finger (`translateX`), scrim opacity tracks progress; release past 40% or velocity > 0.5px/ms closes with T4x from the current position, else springs back | `--ease-spring` 300ms back | no drag-follow; tap close only |
| T5 | Phone push to thread | any phone entry | Page `translateX(100%) to 0`; previous page `translateX(0 to -24px)`, opacity 1 to 0.9 | 300ms `--ease-enter`; back 200ms `--ease-exit` | opacity 150ms |
| T6 | Expand panel to page | expand, `⌘⇧Enter`, `/page` | §9.4: plate scale and translate; title, anchor, composer translate and cross-fade; roots cross-fade | 300ms `--ease-enter` and `--ease-standard` | cross-fade 150ms |
| T7 | Collapse page to panel | "Back to panel", `⌘⇧Enter`, Back after an expand | §9.5 | 200ms `--ease-enter` | cross-fade 150ms |
| T8 | Home send to thread page | send in the hero | §9.6 | 300ms | user message and loader fade 150ms |
| T9 | History opens (level 2) | `[≡]`, `/history` | History body `opacity 0 to 1`, `translateX(16px) to 0`; thread body `opacity 1 to 0` (stays mounted) | 200ms `--ease-enter`; back 150ms `--ease-exit` | opacity 150ms / 100ms |
| T9b | Thread switch from history | pick a row | New thread body `opacity 0 to 1`, `translateY(4px) to 0`; composer swaps draft in place, no movement | 150ms `--ease-enter` | opacity 100ms |
| T10 | New chat | `[+]`, `⌘⌥N`, `/new` | Thread `opacity 1 to 0` 100ms, then empty state `opacity 0 to 1`, `translateY(4px) to 0` 150ms. Composer does not move, focus stays | 100ms + 150ms | opacity only |
| T11 | Scope chip changes on navigation | page change | Label cross-fade (two spans, opacity), `--accent` highlight behind the chip fades out over `--duration-highlight` when the thread has messages | 150ms `--ease-standard`; highlight 1200ms | label swap instant; highlight static 1s then removed |
| T11b | Scope divider inserted | send after a scope change | Divider `opacity 0 to 1` with the user message | 150ms `--ease-enter` | instant |
| T12 | Resize | drag, arrows | Live width (direct manipulation, not an animation); handle line `opacity 0 to 1` on hover and focus | handle 100ms `--ease-standard` | handle instant |
| T13 | Agent switch, title rename | agent menu, generated title | Avatar and title cross-fade (old and new stacked, opacity) | 150ms `--ease-standard` | instant |
| T14 | Panel hides because S2 shows the same thread | navigation | None; T6 or the route change is the transition | | |
| T15 | Working dot on the Ask button | turn running while not visible | Dot `opacity 0 to 1`, `scale(0.6) to 1` on appear; then the 1.6s pulse (opacity 1 to 0.55, the allowed working dot); on finish `opacity 1 to 0` | 150ms `--ease-enter`; out 100ms | static dot, no pulse |
| T16 | Peek opens beside the docked panel | "Open record" in a card | Peek `translateX(16px) to 0`, `opacity 0 to 1` (a short travel because it starts inside the page, not at the screen edge) | 300ms `--ease-enter` | opacity 150ms |
| T17 | Starter chip sends | click a starter | Chip press `scale(var(--motion-press))` 100ms; empty state `opacity 1 to 0` 100ms; message enters as 03 T0 | 100ms + 03 | no press scale |
| T18 | "Jump to latest" appears | user scrolls up during a stream | Button `opacity 0 to 1`, `translateY(4px) to 0` | 150ms `--ease-enter` | opacity 100ms |

---

## 14. Colour and contrast for the new surface elements

Values from `color/PALETTE.md` (Jamun, recommended) and `palette.css`; all pairs computed with the WCAG 2.x formula. Component code uses token names only, so a palette change is a value swap.

| Element | Token pair | Light | Ratio | Dark | Ratio | Need |
|---|---|---|---|---|---|---|
| Panel title | `--foreground` on `--card` | `#3B312C` on `#FFFFFF` | 12.64 | `#F0EAE6` on `#211A16` | 14.39 | 4.5 |
| Panel meta, history times | `--muted-foreground` on `--card` | `#685B54` on `#FFFFFF` | 6.54 | `#C1B9B4` on `#211A16` | 8.88 | 4.5 |
| Scope chip label | `--secondary-foreground` on `--secondary` | `#524640` on `#F2EBE6` | 7.71 | `#DBD4D0` on `#27201C` | 10.95 | 4.5 |
| Scope chip and starter chip border | `--control-line` on `--card` | `#82746C` on `#FFFFFF` | 4.50 | `#A99D96` on `#211A16` | 6.50 | 3.0 (UI) |
| Resize handle line | `--control-line` on `--background` gap | `#82746C` on `#FFFFFF` | 4.50 | `#A99D96` on `#1B1410` | 6.89 | 3.0 |
| Working dot on the Ask button | `--ai-solid` on `--background` | `#903778` on `#FFFFFF` | 6.99 | `#EF88D0` on `#1B1410` | 7.89 | 3.0 (non-text) |
| AI labels inside cards (A4 band) | `--ai-fg` on `--ai-bg-subtle` | `#903778` on `#FFF1F8` | 6.39 | `#D7B6C9` on `#341D2B` | 8.42 | 4.5 |
| Focus ring | `--ring` on `--card` | `#097028` on `#FFFFFF` | 6.25 | `#7BCA93` on `#211A16` | 8.75 | 3.0 |
| Primary in card footers | `--primary-foreground` on `--primary` | `#FFFFFF` on `#097028` | 6.25 | `#F0EAE6` on `#0D762F` | 4.83 | 4.5 |

Decorative only (never the sole signal): `--border` hairlines, the docked panel has no shadow, the overlay's `--shadow-lg`, the scrim `--overlay` (light `rgb(40 32 27 / 0.4)`, dark `rgb(22 15 11 / 0.64)`). The working dot always sits with a word somewhere visible ("Working" in history, the Ask button's accessible name) (P7, WCAG 1.4.1).

---

## 15. Coverage: every chat state on every surface

The state list from `../03-states.md` §5 is the checklist. Cells say only what differs by surface; "same" means the S2 rendering of 03 applies unchanged, at the surface's card tier (§12).

| State | Panel docked | Panel overlay or modal | Thread page S2, agent page S3 | Home hero S4 | Phone S2p | Panel closed (background) |
|---|---|---|---|---|---|---|
| C0 Idle | Placeholder by scope; starters if empty | same | Placeholder "Reply" or "Message Sachin" | "Ask Raya" or "Start a new chat" (SF5) | same as S2 | n/a |
| C1 Focused | `--ai-gradient` border | same | same | same, hero size | same | n/a |
| C2 Typing | Draft saved per thread on every change (debounced 300ms) | same | same | Draft saved as `drafts.home` | same | Draft survives close |
| C2a Mention menu | Popover opens upward, max height = log height minus 48 | same | same | opens downward | Full-width sheet above the keyboard | n/a |
| C2b Slash menu | Adds `/new`, `/history`, `/page` | same | `/panel` instead of `/page` | no `/history` | no `/page` | n/a |
| C3 Attaching files | Drop target = the whole panel; page drops do not go to the panel | same | Drop target = the page column | Drop target = the hero | Picker only | n/a |
| C4 Voice listening | Composer voice UI at compact width; keeps running through expand and collapse (9.1) | Closing the overlay stops and keeps the text (a closed layer must not listen) | same | same | Keeps listening with the keyboard down | Panel close stops dictation and keeps the text; announce "Dictation stopped" |
| C5 Transcribing | same | same | same | same | same | Finishes into the saved draft |
| T0 Sending | same frame as send | same | same | Route change to S2 in the same frame (9.6) | same | n/a |
| T1 Queued | same | same | same | n/a (S2) | same | Dot on Ask button |
| T2 Connecting | same | same | same | n/a | same | Dot |
| T3 Thinking | Raya's BrandMark loader at compact size (thinking doc) | same | same | n/a | same | Dot |
| T4 Planning steps | Steps collapse to one line after 3 visible in compact | same | All steps visible | n/a | as compact | Dot |
| T5 Running tools | Tool rows one line, expand in place | same | same | n/a | same | Dot |
| T6 Waiting on a connector, rate limit or credits | Inline notice in the thread; "Reconnect" opens `ConnectDialog` over everything | same | same | n/a | Dialog becomes a bottom sheet | Toast "Raya is waiting for Gmail." with Reconnect |
| T7 Streaming text | Stick-to-bottom, "Jump to latest" | same | same | n/a | same | Dot |
| T8 Rendering a card | Compact tier (§12) | compact | wide | n/a | compact | Dot |
| T9 Awaiting the user | Card in the thread; also in the Inbox | same | same | n/a | same | Toast with Review; warning dot |
| T10 Approved or rejected | In place, Undo | same | same | n/a | same | Toast from the Inbox |
| T11 Settled | Title generated (T13 cross-fade) | same | same | n/a | same | Toast with Open; dot clears |
| T12 Partial success | same | same | same | n/a | same | Toast "Updated 3 of 4 deals." with Open |
| T13 Error with retry | Retry in the thread | same | same | n/a | same | Toast with Open |
| T14 Stopped by user | Stop is in the composer on every surface | same | same | n/a | same | Stop from history row `⋯` |
| T15 Offline | Composer keeps the draft, "Offline. Your message sends when you're back." | same | same | same | same | Shell offline banner (8.6) |
| T16 Resumed after refresh | `?ask=<id>` reopens the panel on the thread and its anchor | Overlay reopens only if the URL has `ask` (push entry) | same | Draft restored | same | Dot if still running |
| T17 Long job in background | Job card compact; composer free | same | Job card wide | n/a | compact | Toasts as §11 |

---

## 16. State, persistence and accessibility

### 16.1 Store shape (additions to the one chat store, 7.E)

```ts
type AskPanel = {
  threadId: string | 'new' | null      // mirrors ?ask=
  form: 'docked' | 'overlay' | 'modal' | 'page'   // derived from width, not stored
  view: 'thread' | 'history'           // level 2, not in the URL
  width: number                        // persisted per device, docked only
}
type Draft = {
  text: string; selection: [number, number]
  files: UploadRef[]; quote?: Quote
  scope: { mode: 'auto' | 'pinned' | 'none'; refs: ScopeRef[] }
  mode: 'ask' | 'agent'; voice?: VoiceMode
}
drafts: Record<threadId | 'home', Draft>     // localStorage 'raya:drafts:v1', try/catch, 7 days
threadUi: Record<threadId, { anchor?: Anchor; open: Record<messageId, true> }>  // sessionStorage
```

`SideChat.jsx` today keeps `state.sideChat` (null, 'new' or an id). It maps 1:1 to `threadId`; `contextOf` and `asksFor` move into `scopeOf(route)` and `startersFor(scope)`.

### 16.2 Accessibility

- Docked and overlay non-modal: `<aside aria-label="Ask Raya">` (complementary landmark). Modal: `role="dialog" aria-modal="true" aria-labelledby=<title id>` with a focus trap; focus returns to the opener on close.
- `F6` cycles landmarks: page main, peek (if open), panel.
- One live log per visible thread; when the panel hides because S2 shows the same thread (SF1), the panel's log unmounts so replies are never announced twice.
- Announcements (polite): "Opened as page", "Back in panel", "New chat", "Context: Northstar Bio" (on scope change while the composer has focus), "Panel width 480".
- The Ask button: `aria-pressed` while the panel is open, `aria-keyshortcuts="Meta+J"`, accessible name includes the working state.
- Hit areas 44px on coarse pointers (PLAN 4.8); the resize handle is 8 wide visually but 16 with `::after` insets on coarse pointers (docked only exists >= 1280, where coarse is rare but possible on touch laptops).

---

## 17. Acceptance checks and open questions

### 17.1 Checks

1. e2e: open the panel on a deal, type a draft, attach a file, start dictation, expand: same text, caret, file, dictation running, anchor message within 4px of its old y. Collapse: same.
2. e2e: navigate across 5 pages with the panel open: `ask` stays in the URL, thread stays, scope chip follows (auto) or stays (pinned); a scope divider appears on the next send.
3. e2e at 1440 and 1280: open a peek from a panel card: peek's right edge equals the panel's left gap; neither covers the other.
4. e2e at 1180, 820, 390: forms are overlay, modal, page respectively; resize handle absent below 1280.
5. Keymap test: `⌘J` cycle, `⌘⇧Enter` both ways, `⌘⌥N`, `F6`, `Esc` never closes the docked panel and never stops a run.
6. Motion test: every transition in §13 uses tokens; computed animations on panel elements touch only `transform` and `opacity`; `::view-transition-group(*)` has `animation: none`.
7. Container test: card fixtures at 328, 368, 448, 528, 720 (§12).
8. Contrast test: §14 pairs in both themes (G1).
9. Copy: no em dashes, sentence case, the strings in this doc's tables.

### 17.2 Open questions for the user

1. **Hero on Home with the panel open** (SF5): keep both composers with "Start a new chat" on the hero, or hide the panel on Home? This doc keeps both.
2. **Default thread when opening with `⌘J`**: last panel thread if used in the last 24h, else New chat. Is 24h right for sales days, or should it be "today"?
3. **Context rail on S2**: should the 360 context rail (7.E) open by default when the thread has a record scope? This doc says yes at >= 1280.
4. **`⌘⌥N` for new chat** on Windows (`Ctrl Alt N`): acceptable, or slash command only?

---

## 18. Sources

- Notion: help, new sidebar with AI chats tab https://www.notion.com/help/sidebar; Notion AI FAQ, `⌘⇧J` shortcut and @-mentions https://www.notion.com/help/notion-ai-faqs; inline AI continued in the sidebar (third party) https://matthiasfrank.de/en/notion-updates/inline-ai-sidebar-chat-integration/
- Gemini in Workspace: side panel and bottom bar, @ files https://support.google.com/a/users/answer/15146419; Gems in the side panel https://workspaceupdates.googleblog.com/2025/07/gems-in-the-side-panel-of-google-workspace-apps.html; Gmail side panel https://workspaceupdates.googleblog.com/2024/06/gemini-in-side-panel-of-gmail.html
- Microsoft Copilot: Copilot Chat in the Microsoft 365 apps https://techcommunity.microsoft.com/blog/microsoft365copilotblog/copilot-chat-comes-to-the-microsoft-365-apps/4453349; release notes (history, pinned chats, Word summary to pane) https://learn.microsoft.com/copilot/microsoft-365/release-notes
- ChatGPT Atlas: help, Ask ChatGPT sidebar and visibility toggle https://help.openai.com/en/articles/12628199-chatgpt-atlas; launch post (now marked deprecated) https://openai.com/index/introducing-chatgpt-atlas/
- Claude in Chrome: get started https://support.claude.com/en/articles/12012173-get-started-with-claude-in-chrome; side panel is now Cowork https://claude.com/blog/cowork-chrome-side-panel
- Intercom: expand only in News and Help, request to surface Expand https://community.intercom.com/ideas/allow-custom-messenger-apps-to-trigger-a-larger-messenger-view-expand-14251, https://community.intercom.com/ideas/show-expand-window-directly-instead-of-hiding-it-in-the-three-dot-menu-14650; width floor request https://community.intercom.com/ideas/ability-to-downscale-intercom-messenger-ui-width-to-below-342-px-7695
- Linear Agent: docs (`⌘J`, chat tabs, history groups, related chats) https://linear.app/docs/linear-agent; launch https://linear.app/changelog/2026-03-24-introducing-linear-agent
- Slack: split view https://docs.slack.dev/surfaces/split-view; AI apps help https://slack.com/intl/en-au/help/articles/33076000248851-Understand-AI-apps-in-Slack; December 2025 feature drop https://slack.com/intl/en-in/blog/news/feature-drop-dec25
- Dia: review with `⌘E` and @ tabs https://lemonaut.substack.com/p/dia-and-the-future-of-agentic-browsing; Arc features returning https://techcrunch.com/2025/11/03/dias-ai-browser-starts-adding-arcs-greatest-hits-to-its-feature-set
- Superhuman: Ask AI help https://help.superhuman.com/hc/en-us/articles/38458628979091-Ask-AI; Ask AI upgrade https://blog.superhuman.com/ask-ai-is-getting-an-upgrade/
