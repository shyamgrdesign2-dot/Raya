# Raya chat-first shell: full handoff

Updated 9 Dec 2026, fifth session (see START HERE: sixth session) (A to D done, E mostly, L first cut; **next: the 7 client items in "Resume here"**).
First written at the end of the first account's session. Read this whole file before touching code. It is a compact version of
the entire conversation: what Raya is, what the client asked for (in order), what was built, what is broken or missing, and an exact
build plan with acceptance checks. Older step-by-step notes are in `docs/HANDOFF-chat-shell-log.md` (same content, more raw).

---

## START HERE FIRST: seventh session (written 9 Dec 2026 at 95% of the 5-hour limit, last commit: see `git log -1`)

Branch `raya-chat-shell`, local commits only, never push. Preview: `preview_start {url: "http://localhost:5175"}`. Rules further
down still hold (thread shell only, tokens only, no em dashes, verify as new and repeat user, commit with explicit paths, update this
file and copy it to ~/Desktop/HANDOFF-chat-shell.md after each stage, stop at ~90% usage).

### Done since the last plan (all committed)
- No back arrow in the conversation bar. Empty conversation uses the home starter tiles (one line, equal height).
- No CRM / Later post the user's own message and Raya carries on; row buttons all 5.5rem wide.
- Google sign-in mock (Auth.jsx `GoogleMock`): account picker, consent, sign-in. **Not yet seen in the browser** (needs a manual
  sign-out: profile menu, sign out, Start free, Continue with Google).
- Follow-up chips after the first look (`FOLLOW_UPS` in onboarding-thread/index.jsx), sticky right above the composer.
  Chat-thread follow-ups capped at 3 with a hover arrow (Shell.jsx `SuggestionList`), **not yet seen in a normal chat**.
- Connectors header: a visible close × (`onClose` prop on `PageHeader` in page-frames.tsx), never in the ⋯ menu.

### Client feedback, latest round (NOT done yet; do these first, in this order)
1. **Reply bar closer to its card.** The copy / thumbs / time row sits too far below the card in Getting started. Pull it up
   (`[data-onboarding-thread] .reply-bar` margin, and the `replyBar` item spacing in agent-blocks.css).
2. **PARTLY DONE** (static buttons dropped when the first look ran; chips still need the richer style) **One set of suggestions, not two.** Getting started ends with "You're set up. Ask me anything, or try one of these." plus tonal
   action buttons (an `actions` block in the `done` step of buildItems), AND the sticky follow-up chips below. Remove the static
   `actions` buttons; keep only the follow-up chips, styled better (icon, label, hover arrow; same family as the starter tiles). Rule
   for every thread: at the end of each Raya message, show 2-3 contextual suggestions, one set only.
3. **PARTLY DONE** (the onboarding CRM trust line is gone; search the rest of the repo) **Remove the trust lines.** "Read only until you approve. Undo anything; every step is logged.", "Your data with us", "Undo it
   anytime" and similar shield notes read as filler. Remove them everywhere in the thread shell (highlights `note` with
   `[data-trust-mark]` in onboarding buildItems `trust` items; search the repo for "Undo anything", "Your data", "logged").
4. **Pin icon = the client's own icon.** Use these exact SVGs (TatvaPractice icon set, "pin-2"):
   linear (not pinned): https://pmdoctorportal.tatvacare.in/tp-icons/rounded/linear/essential/pin-2.svg
   bold (pinned): https://pmdoctorportal.tatvacare.in/tp-icons/rounded/bold/essential/pin-2.svg
   Fetch them, add as a custom icon (e.g. `pinTP`) in the icon set, use it for the row pin button (linear / bold) in
   thread-shell.tsx `ThreadRow`. Today 'pin' maps to iconsax Bookmark2, which the client rejected.
5. **Sidebar section headings (Pinned, Threads).** Icons must be the normal linear icons, the same as the nav items above (not bulk,
   not grey tiles). Then give the headings a better place: e.g. a quiet caption row with more top spacing and a hairline above, so they
   read as group labels, not rows. Designer's call; keep it calm.
6. **Onboarding: the big piece. Spend real time here.** Goals in the client's words: beautify it, make it delightful, make it
   seamless so the user understands at a glance "rather than giving it too much explanation". Concretely:
   - Cut copy everywhere: one short line per Raya turn, no paragraphs, no subtitles that repeat the title.
   - Fewer visible controls per card; the obvious next action is primary, the rest quiet.
   - Motion: the first-look timeline and the found card should feel alive (stagger, count-up numbers), with reduced motion respected.
   - Check every path end to end as a new user: Take a look / Not now; CRM connect / Later / No CRM; email; import; teammate; done.
   - Reference: Claude, Perplexity, Grok onboarding and follow-ups; docs/onboarding-scenarios.md for sign-in variants.
7. Then the old plan below from item 5 on: sidebar "Raya on your phone" tile with Telegram/Slack QR; Telegram and Slack sign-in
   scenarios; infer UAT's 3 sign-up questions from the first look; import as its own step; Meetings and Events as simple lists.

### Still unverified
- Google sign-in mock (needs manual sign-out). Follow-up chips in a normal chat. Undo on the first look's "Not now".

---

## START HERE: sixth session (written 9 Dec 2026, updated at ~50% of the 5-hour limit, last code commit `bf01585`)

Branch `raya-chat-shell`, local commits only, never push. Preview: another chat owns the launch, so use
`preview_start {url: "http://localhost:5175"}`. Never commit `docs/session-record-2026-12-08.md`, `docs/raya-explained.md` or `.impeccable/`.

### Done in the fifth session (verified in the browser, committed, tsc clean)
- **Showcase** (`src/features/showcase-thread/index.jsx`, doc `docs/showcase-thread.md`). Every card and answer variant, live
  but safe. **New user:** one pinned "Showcase: every answer" thread that starts with the intro tiles and the first use case;
  next-step pills under the last answer come from what was just shown (`NEXT`), plus Show all; tiles add a part. **Repeat
  user:** no pin; the use cases are 8 ordinary dated threads (`THREADS`). Bump `SHOWCASE_V` when turns change.
- **Run states:** Pause → Paused (amber) + note + Stop/Resume; Stop → Stopped + "what was done is kept" + Start again; the
  work log follows. A running card never folds away.
- **Agent faces:** a reply can name its agent (`message.agent`, thread-character.ts `threadCast`), so the animated avatar and
  hand-off line follow who did the work (Meeting Coordinator, Outbound Prospector, Deal Desk, Forecast Analyst).
- **Side-panel headers** (`docs/side-panel-headers.md`): kind icon, title, tonal status tag, at most 2 **tonal icon** actions,
  one tonal labelled action (Share), ⋮, solid × beside a thread; chat column uses Hide chat. Record peek not aligned yet.
- **Cards:** `highlights` block (outcome tiles) for exciting intros (onboarding first message, Showcase intro); skip CTAs
  (Later, Not now, Keep them) are **warning tonal**; card header and row icons bulk, but upload/paste/copy stay **linear**;
  import cards use deal/people/building icons; multi-file **upload** block (drop zone, list with remove, Send N / Save to
  Knowledge, Undo); import card **More sources** (Drive, Sheets, CRMs with real logos).
- **File card** = artifact card shape: bulk sheet tile, name, "· Click to view", Download icon, ⋮, **View → last**. Artifact
  card has a trailing arrow.
- **Charts:** validated categorical palette `--viz-1..5` + `--viz-other` (blue, orange, aqua, yellow, magenta; no violet; the
  theme's own `--chart-*` tokens clash, never reuse that name). Multi-series trend, stacked bars, **donut**, legends with hover
  dimming, screen-reader tables. Progress meters: "31 of 48" on one line, info tone = blue.
- **Work log** (thread shell): Codex-like, neutral: plain spinner, verb icon per step, done steps muted, waiting amber, failed
  red, no shimmer. The plan card no longer repeats the timeline's steps.
- **Composer +** (`thread-composer-tools.jsx`): Add files, **Import a list ▸ Deals / Companies / People** (sends at once;
  Raya answers with the import card), Saved prompts, Skills, Research, connectors as rows with **real logos and a switch on
  the right** (more than 3 fold into a **Connectors ▸** submenu with "N on"), Manage connectors / Connect an app.
- **What Import is (UAT, `src/pages/Import.jsx` on main):** deals, companies or people, Source → Map → Dry run → Import; sources
  are upload CSV/XLSX, paste a table, or another CRM (Salesforce, HubSpot, Pipedrive, Zoho; read only, sample in the demo).
  The chat import card mirrors exactly that (Google Drive/Sheets were invented and removed). During setup an import ask
  opens setup's own import card (was a dead end).
- **Tool permissions:** a tonal accordion (chevron right, turns), and one segmented-control recipe: padded track
  (`--segment-pad`), raised selected pill (white in light, lifted surface in dark).
- **Sidebar:** Getting started only in the footer strip while setup is open (never twice); "Pinned" heading; no divider.

### Client feedback still open (in this order)
**PLAN FOR THE NEXT SESSION (updated at 86% usage, last commit `92a640b`; items 1-2 done, item 3 built but not verified in the browser; start by verifying it, then item 5; item 4 done). Do these in order; verify each as a new user.**
Read `docs/onboarding-scenarios.md` and `docs/client-feedback-review.md` first.
1. **DONE (`see git log`)** No CRM / Later now post the user's choice as their message and Raya answers; row buttons all 5.5rem. Was: clicking it should post the user's choice as a prompt ("I don't use a CRM")
   and Raya should start from it. Today the CRM card folds into a dummy-looking one-line card with an arrow; make the fold
   read as a clear outcome, not a placeholder.
2. **DONE** "How should I start your pipeline?" card (after No CRM): the row actions (Import, Start) must be the same width and
   style as the tonal Connect buttons, so every row's action lines up.
3. **BUILT, NOT YET SEEN IN THE BROWSER** (Auth.jsx `GoogleMock`, styles at the end of src/styles.css): on Start free → Google in the thread shell, an account picker then a consent screen (Gmail, Calendar, Contacts, read only) before sign-in. Verify by signing out from the profile menu, Start free, Continue with Google. Was: account picker + consent (Gmail, Calendar, Contacts, read) before Getting started.
4. **DONE (chips verified in Getting started; chat-thread cap of 3 + hover arrow not yet seen)** **Follow-up chips above the composer**, everywhere: after any Raya turn that waits on nothing, show 3 next prompts that
   fit what just happened (in onboarding: "Brief me for Helix", "Show the 3 quiet deals", "Draft follow-ups"). Make the chip
   style richer (icon, hover), same family as the home starter tiles.
5. **Sidebar phone entry** (Slack and Telegram with a QR), see scenarios doc section 5.
6. **Telegram and Slack sign-in scenarios**, scenarios doc sections 2 and 3.
7. Infer UAT's 3 questions from the first look, one confirm card (scenarios doc section 4).
8. Then the client's month order: import as its own step after setup, Meetings and Events as simple lists.

A. **Onboarding, client's latest ask (do first).**
   - **UAT asks 3 steps before setup** (`src/pages/Welcome.jsx` on main, after Pipedrive): About you (role, where customers
     live), Your company (name, size, industry, seats, how you win), Your goals. The thread shell skips them:
     `App.jsx:550` sends `/welcome` to `/home`. Ask these **in the Getting started chat** as the first questions (choice
     cards), save to `state.onboarding` like Welcome does, then the CRM step.
   - **Google sign-in mock:** clicking Google (or any connect) must play a believable mock: account picker, consent screen
     listing Gmail, Calendar and Drive scopes, then back in the thread with what was read (e.g. "Found 14 meetings this week").
   - **Define every branch:** Later on the CRM step and "No CRM, start fresh" must each say what happens next and show the
     next card (email and calendar, import, or sample data). Free text during setup that is not a step answer still says
     "I can help with that once setup is done"; give it a real answer or a next action instead.
   - Done this session: 👋 + bold opener, compact full-width tiles, trust line last with a shield pill, user bubbles with a
     sharp corner, Copy/👍/👎 under onboarding answers, import asks open setup's import card.
   - Done: every answer shows Copy, 👍, 👎 and its time (always visible, earlier ones quieter); each onboarding step's
     turn ends with the same bar.
   - **Read `docs/client-feedback-review.md` first**: the client call, item by item, with status and next order.
   - Done after that (a stepper bar was tried and removed: the client asked if it was needed), shorter intro, timeline list, "What I found" highlight card.
   - **New first step `scan` (done):** Raya introduces herself in one line, then ONE card offers to "take a first
     look" at Google calendar and 90 days of email (the Google sign-in covers it). A live list checks off what it reads, the card
     ends as "Your week, at a glance" with the next call, then one sentence of findings, then the CRM step with HubSpot first
     ("Spotted in your email"). Typing yes or "take a look" also starts it; "not now" skips. Numbers are prototype constants
     (SCAN_STEPS in onboarding-thread). Client said: no tiles, no stat boxes, one card. Not yet checked by hand: the Not now path.
   - Still open from the client: UAT's 3 sign-up questions. Idea: infer them from the Google look ("You look like an AE at a
     50-person SaaS company. Right?") instead of asking, with Change opening the choices.
   - Sidebar: pin or unpin on hover (iconsax pin: linear when not pinned, bulk when pinned); Pinned and Threads headings with
     icons; no All threads page in the thread shell (#/chats goes home).
B. **Composer files:** attached files are a sideways strip of tiles (done). Check sent messages show the same tiles.
0. **Projects are NOT in UAT (`main`).** Added on this branch 9 Dec (`663546c`), copied from Claude's Projects when the
   review call asked for a Claude/Codex sidebar. Only the list and the create dialog exist; **there is no project page**, so
   `#/projects/<id>` shows the list (the e2e test stops at step 2). Ask the client whether Projects stays; if yes, build the
   page (its threads, files, instructions, and a composer that starts a thread inside it).
1. **End-to-end test, blocked at "open the project":** onboarding → create a project → agent inside the project → artifact → canvas beside chat →
   close → Artifacts page. Record the result in `docs/showcase-thread.md` and fix breaks.
2. **Analytics, componentized and dynamic:** the client will re-share last week's conversation about analytical tables and
   graphs. Read it, then make chart/table blocks data-driven end to end (agent JSON → block), sorting, filters, more forms.
3. Apply the segmented-control recipe everywhere a segmented control appears (search `role="radiogroup"`, toggle-group).
4. Align the record peek header with `docs/side-panel-headers.md`.
5. The old fifth-session queue items 2 to 8 below (composer audit is partly done by the + menu rebuild).

## START HERE: fifth session (written at 81% of the 5-hour limit, 9 Dec 2026, last code commit `5522e18`)

Branch `raya-chat-shell`, local commits only, never push. Run the app with preview launch `raya-app` (http://localhost:5175).
Everything below "Resume here (fourth session)" is still true; this block is the newest state and the queue to work through.

### Done this session (all verified in the browser, all committed)
- Navigation like Claude: sidebar links open pages full width and close the chat column. The chat column appears only when
  something is opened from a card inside a chat (artifact card, file View) or via Ask on a page.
- Inbox opens as a page (`/inbox`), not a sheet. Sections Needs you / Updates / Decided are underline tabs (CSS on
  `[data-workspace-tabs][aria-label='Inbox sections']`; still the old `<a>` nav in `src/pages/Review.jsx`; ideally swap to the
  real Tabs component).
- Suggestion cards (Inbox + chat): the change row (field, old struck, new bold) sits in a quoted panel with a left rule; "Why
  this change" is muted; Skip keeps its original orange tonal; Edit and Approve unchanged. Client: keep older button colours,
  do not flatten everything to grey.
- Connectors: plain list (headings over one bordered list, rows). Section counts are visible tags. Manage popup (legacy
  `.overlay > .modal`, portaled, scoped with `:root:has([data-thread-shell])`) neutral, padded, divided footer.
- Every overlay close in the thread shell is a plain X, 18px, stroke 1.75, 32px quiet hit area (`OverlayCloseIcon` in
  `src/components/ui/glyphs.tsx` checks `threadShell`).
- Artifacts page full width, one left edge, ⋮ after the CTA. Sidebar 14.5rem. Sidebar Inbox count tonal (not solid white).
- Ask dock: subtle light band turning round its edge; page-aware placeholders.
- Project dialog fields inside `DialogBody` (rule: every dialog needs body padding; audit all).
- Segmented control has inner padding; calendar icon neutral; search "/" key evenly inset.
- Sidebar now shows user-pinned threads (`thread.pinned`) in the Pinned section. **Not verified:** the sidebar thread row ⋮ may
  not offer Pin; check `ThreadRow`'s menu and add Pin/Unpin (RecentChats.jsx `chatActions` has it).

### Latest (after the fifth-session block was written; last code commit is the one after `59db3a8`)
- Records opened from inside a thread (company/deal/person links, e.g. `data-risk-deal-name` in Outputs.jsx) now keep the
  thread as the left column (effect in App.jsx using `prevPath` + `sidebarNav` refs). Sidebar links still open full width.
  Verified: chat → /opportunities shows `.side-chat`; sidebar → Projects closes it.
- Inbox tabs share the title's left edge and stick to the top with the toolbar (toolbar `top: 43px` under the tabs).
  Client said "open the sidebar, many things are breaking": recheck the Inbox with the chat column open and the sidebar open.
- "Why this change" is a green tinted pill; its evidence opens in a green gradient panel with a left rule (client: visible, not
  faded). CRM updates (`.update-card`) now match the record-change cards. **Not visually verified** (screenshot was cut short).
- **Showcase thread NOT started.** Client asked (top priority): one pinned thread per user with every card and answer variant
  (see block types in `docs/agent-card-spec.md` §2: text, banner, fields, message, choice, rows, change, why, steps, actions,
  progress, range, quote, sources, compare, rule, stats, trend, bars, funnel, table, plus artifact and file cards). Seed it like
  the Getting started thread (`dispatch({ type: 'chatCreate', ..., kind: 'onboarding' })` in
  `src/features/onboarding-thread/index.jsx:63`); pin it (sidebar now honours `pinned`). Also write `docs/showcase-thread.md`
  listing each variant, what it demos and how to show it. Then the end-to-end test: onboarding → project → agent in project →
  artifact → canvas → close.

- **Repeat-user home is missing the diary/agenda section** (client: today's meetings and due items under the suggestion
  chips). Check whether it exists in Workspace.jsx Home and was hidden by the thread shell; restore it in the new style.
- Unclear client note, ask before acting: "Find the address node. It should have a right and left side. That should have the
  same data as the assumption query."

### Client feedback queue, NOT done (in this order)
1. **(DONE, fifth session; e2e test still open) Showcase thread + end-to-end test (client, top priority).** For every user (new and repeat), keep ONE pinned thread
   that shows every UI card type and every answer variant the agent can give, so the client can demo them one by one:
   activity timeline, plain answer, table, record card, diff/approve card, email draft, file card with View, artifact card,
   connect card, import card, teammate card, loop/schedule card, error, clarifying question with chips, inline approvals.
   Seed it in the store (like the Getting started thread, `kind: 'showcase'`, pinned). Then test end to end and write down the
   result: onboarding → create a project → add threads/files to it → ask the agent inside the project → produce an artifact →
   open it (canvas beside chat) → close → Artifacts page. Fix every break found.
2. **Composer + menu audit.** The full composer + (ComposerPlus.jsx) offers Upload, Sample files, Saved prompts, Skills, Save
   current prompt. The Ask dock + only opens the file picker. Decide parity, and check in chat that each option is handled
   (attached file chips show in the sent message, a skill or prompt inserts correctly, limits of 5 files, unreadable files).
3. **Search and pin behaviour:** review the search dialog (⌘K) and pinning against Claude; make them better (recent threads,
   records, actions in search; pin/unpin from the row; pinned order).
4. **Icons:** one size and weight everywhere like Claude (headers, rows, buttons). The × was the worst; check the rest.
5. **Connector Manage popup body:** turn "Used by:", "Morning brief:" bold lines and the "Simulate expired token" demo link
   into one clean key-value list. Then plan N rest: Browse dialog, per-tool permissions.
6. **Meetings:** plain icons without circles, overlapping avatars in different colours, no tonal fills, remove the tab-row
   bottom stroke.
7. **Threads page `/threads`:** cramped Active / Loops / Archived tab row; remove the violet spark tiles.
8. **Plan G reply structure** (read `docs/agent-card-spec.md`; reuse `work-log.jsx`), **plan I** minimal notifications,
   **plan H** Telegram/Slack strip, **plan L leftovers** (context chip, selected record as context, diff and undo in chat),
   **E2 leftovers**, then K, M, F, J.

### Gotchas learned
- `.impeccable/config.json` (untracked) ignores gradient-text for thread-shell.css only (client-approved green wordmark).
- `npx tsc --noEmit` takes over 3 minutes; run it in the background.
- The client clicks in the preview tab while you work; re-check state before acting.

## Resume here (fourth session, 9 Dec 2026, read this first)

**State:** branch `raya-chat-shell`, last code commit `1ba54d0`, nothing pushed. Untracked `docs/session-record-2026-12-08.md`
(never commit). Footer v2 checked. E2 partly done, **L done in its first cut**, many client fixes this session (below).

**Done this session (commits, oldest first):**
- `586848c` Setup ring in warning orange (`--ts-setup-ink`: `--warning-500` dark, `--warning-600` light), defined on
  `[data-thread-shell] :is([data-ts-sidebar],[data-ts-body])` because the theme scope sets `--warning-*` inline there, not on `:root`.
- `72d1358` **Thread header in flow** (bug: the conversation bar was `position:absolute` over the scroller `.thread`, so your first
  message hid behind it). Now `[data-conversation-page] > [data-tc-bar] { position: relative }` and `.chat { flex: 1; min-block-size: 0 }`.
  E2 neutral tones: AI banners, AI notices, stage pills (`[data-deal-stage]` except `.g/.r`), score bar, saved-view pill borderless,
  Leads / People page titles.
- `fdab9d9` **Opening loader** (client: keep Raya's character morphing, with a text carousel below; NOT a rotating blob, NOT a work log):
  `AppBoot` in `src/features/first-run-wave/index.jsx` (CharacterLoader + `.raya-boot-carousel`, lines "Opening your workspace",
  "Checking your connections", "Catching up on messages"), mounted at the root in `src/main.jsx`. `index.html` holds a static first
  paint (`#raya-preboot`, outside `#root`: resting character + "Opening your workspace") that AppBoot removes on mount, so no gap.
  Skips sign-in, `/ds`, `/demo`, the legacy shell, and when the sign-in boot (`sessionStorage.raya_boot`) is about to play.
- `388d523` **Regression fix, remember this:** any import in `main.jsx` that pulls feature CSS must come AFTER
  `import './app/styles/index.css'`, or the `@layer` order changes (legacy ends up above components) and layouts break everywhere
  (composer off-centre, rail icons gone, wrong backgrounds).
- `9d1e7a0` **Light mode neutral** (client: no yellow/warm tint): sidebar and top bar white, page `oklch(0.975 0.001 264)`, muted
  `oklch(0.95 0.002 264)`. Wordmark = brand "Raya" in Press Start 2P, no spark icon. Threads title in ink, day labels small and quiet.
- `9645271` Messages: your bubble `--ts-bubble` (light `oklch(0.915 0.003 264)`, dark `--muted`), Raya's reply plain text (no tinted
  bubble), follow-up chips neutral outline pills without violet shadow.
- `667765b` **Plan L first cut:** `ThreadShell` props `onAsk`, `askOpen`, `canvas`. The SideChat column renders FIRST in
  `[data-ts-main]` (left of the page) at `--ts-ask-w` (420 default, 360 min, 720 max, `localStorage.raya_ask_width`), a
  `[data-ts-splitter]` (drag or arrow keys) between it and the page, full screen on phones. **Artifacts from a thread open as a canvas:**
  `ArtifactLink` in `src/components/Shell.jsx` goes to `/artifacts/:id` and sets `sideChat` to the current chat id, so the same
  thread stays on the left and the artifact shows on the right (like Claude). Green gradient wordmark. Avatar aligned with line 1.
- `cedd4c6` Split chrome: hairline divider (`--border`), 52px chat header with a line under it, neutral starter cards; the Ask button
  is a labelled pill "Ask Raya ⌘J" top right (client called the bare icon "a random chat icon"); page headers pad 136px for it.
  Projects: solid primary "New project" (not tonal), dashed empty panel, header button hidden while empty. Sidebar "Plugins" is now
  "Connectors" (client: the page says Connectors, the sidebar said Plugins).

- `75a4604` Sticky section toolbars at top 0 in the thread shell; closing the chat column and pressing Ask again restores the
  same thread (`lastAsk` ref in App.jsx).
- `747056f` **Ask Raya is the glass dock at the bottom** (client: "like the scraped-order version, plain, no grey/tinted gradient"):
  `AskDock` (`src/features/ask-dock`) rendered inside `ThreadShell` children when `askHere && !sideChat`, positioned absolute in
  `[data-ts-main]` (centred on the page area), neutral glass, no turning agent edge. The top-right pill is gone (it overlapped
  "New thread" on /threads). **Artifact card** in replies (`ArtifactLink`, Shell.jsx, thread shell only): one clickable card (icon
  tile, title, kind) that opens the artifact beside the chat. **File cards get View** (`ReplyBar.jsx` FileCard) → `openCanvas()` from
  `src/layouts/thread-shell/canvas.tsx` (tiny external store, not persisted; `CanvasPanel` rendered by ThreadShell, closes on route
  change and Esc): table canvas on the right of the thread with Download and ×. Not yet browser-checked: click View on a run's CSV card.

- `c4f1db4` Chat column ⋮ = full thread menu (`MoreMenu` + `chatActions` + `NameModal` + `LoopSheet` in SideChat.jsx). Artifact
  detail in the thread shell has × (`CloseArtifact`, artifacts/index.jsx): opened from a thread → back to that thread full width.
  Reply artifact card attribute is `data-reply-artifact` (NOT `data-artifact-card`, which the Artifacts page cards use).
  Impeccable flags the wordmark gradient text: it is a client-requested exception, keep it.
  Icons in buttons are 1.6px stroke in the thread shell (client: actions were invisible at 1px); artifact × is at the far right.

- `be1dc01` **Navigation rule (client, firm):** the chat column appears ONLY when you open something from a card inside a
  chat (artifact card, file View) or press Ask on a page; any sidebar navigation opens the page full width and closes the column
  (`onNavigate` wrapper in App.jsx). The thread page itself never shrinks into the column. Ask dock: subtle light band turning
  round its edge (6s), page-aware placeholders (added apps, projects, events, inbox). Artifacts page full width, one left edge
  (`[data-collection-body]` inline padding removed), ⋮ after the CTA. x icon scaled 1.3 to match other icons' optical size.
  Client also asked: follow Claude for icon sizes and close-button weight everywhere (check each header).
  Sidebar width `--ts-width` is 14.5rem (client: too wide); thread names truncate with an ellipsis.

- `6952b1b` Inbox in the sidebar opens `/inbox` as a page (client: "like Projects, not a sheet"). Project dialog fields wrapped in
  `DialogBody`. **Rule (client): every popup/dialog must have proper padding; audit all dialogs** (fields directly inside a form
  under `DialogContent` touch the edges; wrap them in `DialogBody`). `.impeccable/config.json` (untracked) ignores gradient-text for
  thread-shell.css only (the client-requested green wordmark).

- `f5a1569`, `1ba54d0` **Plan N first pass done (CSS only):** Connectors sections are plain headings over one bordered list, each
  connector a row (logo+name, description, status, action). Still to do for N: Browse dialog, per-tool permissions. Inbox
  sections (Needs you / Updates / Decided) styled as the segmented tab; client wants our real Tabs component used there (swap
  the `<nav data-workspace-tabs>` in Review.jsx). Suggestion cards: the change (new value) leads in bold, "Why this change" is a
  quiet muted line, Skip is a ghost button (client: "highlight the action, not the why"). Legacy `.overlay > .modal` (portaled
  outside the shell; scoped with `:root:has([data-thread-shell])`) gets a neutral surface and 20px padding. Remaining modal work:
  the Manage body still mixes bold "Used by:" lines and a demo link; restructure into one key-value list.

**New client feedback this session, NOT done yet (do these first, in this order):**
1. **Split view like Claude, end to end** (dark and light): the chat column must be collapsible (a control to hide the left chat and
   bring it back, not only ×), the divider draggable (done) and visible (done). Chat header and page header should read as one row.
   Record selected on the page while the chat is open → added as context; context chip "About: Deals" (plan L leftovers).
2. **File cards in threads need View** (`FileCard`, `src/components/ReplyBar.jsx:51`, rendered from `Outputs.jsx:154`): add a "View"
   beside Download that opens the CSV/table as a canvas on the right of the thread (use the `canvas` prop of `ThreadShell`: render a
   `[data-ts-canvas]` panel with a header (title, Download, ×) and the rows as a table). Same for any output card that is a document.
3. **Artifacts page alignment** (`src/features/artifacts/index.jsx`, `[data-artifacts-quiet]`): header, search and grid do not share
   one left edge; the card header has a green wash; make it a plain grid like Claude's artifacts.
4. **Sticky toolbars:** on scroll, the filter/search toolbar of Records, Artifacts and Connectors must stick to the very top
   (`[data-section-toolbar]` uses `--section-toolbar-top: 52px`; in the thread shell it should be 0, since there is no top bar).
5. **Connectors page = plan N now** (client: "not as per Claude / Codex / Copilot connectors"): drop the tinted section boxes (yellow
   Needs attention, violet Recommended, green Connected); one plain list with small headings, a Browse dialog for not-connected apps.
6. Meetings: remove the icon circle backgrounds on "1 to answer" / "2 to handle" (plain icons), avatars of several people overlap with
   different colours, no tonal fills that blend into the page, remove the stray bottom stroke under the tab row.
7. Telegram / Slack strip for first-time users = plan H (client reminded: "you missed it, pick it").
8. **Interactive buttons and reply structure** (client, with screenshots of the side chat): buttons inside replies look weak; study
   how Claude / Codex structure an agent reply (lead sentence, then the result card, then follow-ups) and restructure (plan G).
9. **Threads page** (`/threads`): the Active / Loops / Archived tab row is cramped and misaligned, rows carry violet spark tiles;
   make it a plain list like the sidebar (no tiles) with a quiet filter.
10. **Notifications / Inbox must be more minimal** than before (client: "think how to make it minimal and better"): plan I tray,
    plain rows, no coloured tiles, one line per item with time on the right.
11. **Open question for Shyam:** "Clicking on it, why are you taking me into a sidebar rather than opening it in a window, like
    Deals?" It is unclear which click (likely a thread or an item opened in the left chat column instead of the main area). Ask
    which element; default: anything that is a page (artifact, record, thread from /threads) opens in the main area, the left
    column is only the chat.

**Next, in order (after the 7 above):** E2 leftovers (Events toolbar, board check, default columns, chat record links via
`showPeek`), K (onboarding v2), M (sidebar sections), F, G (activity timeline first, section 17), I, J.
Usage: check `get_usage` after each commit; write this file up again before the 5-hour limit hits ~85%.

**Open questions for Shyam (ask once, then proceed with the default in brackets):**
- Events has 2 tabs (Events, Attendance). Keep both? [keep; Attendance is a real list]
- Deals saved views: pill dropdown (built) or a tab row like Events? [pill; client dislikes tab rows]
- "Sales cycle" button on Deals: keep as a tonal button, or move into ⋮? [keep tonal for now]

## 0. Start here in 5 minutes

- Repo: `~/Documents/work-tp/raya-app`, branch **`raya-chat-shell`** (cut from `main`). Never pushed. Commit locally only.
- Run: start the dev server with the preview tool, launch name **`raya-app`** (Vite, http://localhost:5175). Never start servers from Bash.
- The new shell is the default. `?shell=legacy` brings back the old shell, `?shell=thread` the new one (stored in localStorage `raya_shell`).
- Test as a brand-new user: profile menu (avatar, bottom-left) → **Start as new user** → **Start fresh**. Back to the seeded demo:
  profile menu → **Switch to repeat user**. Both reset local prototype state (localStorage `raya_state_v1`).
- Source of truth for client asks: `docs/review-call-2026-12-09.md` (the 1-hour review call, distilled) plus sections 2 and 6 below.
- Then do the plan in section 7, in order. Mark items done in this file as you go and commit the file.

---

## 1. What Raya is

Raya is an AI sales CRM for B2B teams. It keeps the CRM current from email, calls and meetings, drafts follow-ups, preps meetings, and
flags risky deals. Humans stay in the loop: Raya is read-only until the user approves, every change waits for approval, anything can be
undone, everything is logged (the "4 promises"). "Teammates" (agents, each with a character) do recurring jobs. Connectors: Salesforce,
HubSpot, Zoho CRM, Pipedrive, Attio, Google Workspace, Outlook, Slack, Telegram and more. It is a React prototype with a simulated
backend (all state in the browser).

The client (Mothi, Praveen; Shyam is the designer and our user) wants it rebuilt as a **chat-first, agentic thread app**: like Claude
and Codex, with Perplexity / Grok / Meta-style agent flows, and zero.inc as the reference for minimalism. 90% of the work happens in
the chat; everything else (records, artifacts, settings) is quiet and secondary.

---

## 2. The conversation so far (compact, in order)

1. **Kick-off.** Shyam shared `docs/session-record-2026-12-08.md` (previous session; local only, never commit) and asked to scrap the
   old UI shell but keep: the chat interaction, the chat UI cards (agent blocks), the chat animation and the agent characters. Copy
   Claude's UX closely: sidebar with Projects, Artifacts, Plugins; connectors exactly like Claude's (settings list, Browse dialog,
   per-tool permissions); artifacts as a side panel plus a gallery; the chat turn (thinking timer folding to "Thought for Ns", tool
   steps, streaming, Stop, Copy / Retry); questions asked inside the thread as option cards. Minimal, serious, functional, scalable;
   crack the UX, not the aesthetics.
2. **Decisions taken with Shyam:** reverse-engineer Claude and Codex down to micro-interactions; it is an agentic thread app; Lucide
   line icons; old shell kept behind a legacy flag on a new branch.
3. **Standing rule from Shyam:** before the 5-hour usage limit reaches 95% (start at ~90%), stop and finish this handoff so another
   Claude account can continue.
4. **Round 1 feedback (screenshots):** no top bar; neutral Claude-like colours (no violet, no gradients); no boxy containers, minimal
   sorted lists with collapsible sections; working collapse; remove the intro animation and gradient on a new chat; remove Agent / Ask
   completely; chat cards slightly more compact with the new icons; use the Raya logo (spark mark + wordmark); research Zero, Attio,
   Lightfield, Clarify, Day.ai and Grok / Gemini / Meta / Perplexity first-run UX; dynamic starter chips from connected apps, with the
   chat guiding setup. Also: check the latest `main` of github.com/rayatech01/raya-app so no existing flow breaks (**blocked: the
   `gh` account `devops-tatvacare` gets "repository not found"; ask Shyam for access**).
5. **Review call (client):** layout is sidebar → chat → object/artifact on the right (Claude pattern), not object-left. Priorities
   this month: (1) onboarding, chat-led, no forms, "Create your first teammate" style; (2) import as a separate step after
   onboarding, reachable from chat and Settings; (3) records and meetings with much less text.
6. **Inputs:** the chat composer keeps a soft ~22px curve; every other input (search, text, select) is a full pill.
7. **Remove the Auto / Fast / Deep effort picker** (Raya decides depth; Research in the + menu is the only "go deeper" switch).
8. **Completeness rule:** every flow must be complete end to end, even as a prototype: every step and edge case (skip, later,
   failure, retry, empty, partial, already connected, disconnect, undo). Never half done. The onboarding must have a "wow" unique to
   an agentic flow.
9. **Records:** one Records entry that opens a cluster: Deals, Companies, People, Leads, Meetings, Events, custom objects. Default
   **Table**, not Board. Minimal and sorted.
10. **More agent-block card types**, all in the fixed header / body / footer anatomy (like the TatvaPractice AI agent cards): connector
    card, plugin / skill card, analytics cards (KPI tiles, trend, bars, funnel, table summary), import card, teammate card. Define the
    card architecture as a spec.
11. **Round 3 feedback:** Inbox opens as a tray beside the sidebar, not a page; Projects and Artifacts pages "not looking good", be
    minimal, understand Claude's approach rather than copy; Artifacts: no tabs row, no Grid/List toggle in view (rarely used, put in
    ⋯), empty state should be templates only; Plugins page needs rework; Records missing things; dark-mode buttons whitish not green
    (clickability); composer "Ask Raya" text and + misaligned; collapsed sidebar shows only the avatar with the setup ring inside the
    profile; chat header: no top bar, just back + title + options (Claude / Codex / Microsoft Teams threads); never lose an existing
    feature.
12. **Round 4:** onboarding must be a real chat where the agent speaks, messages arrive in turn, and each card is generated by an
    action (not a pop-up, not a static stack); starter chips explanatory and state-aware ("Finish setup" when pending); an import card
    inside the chat; nudges for import; a Telegram / Slack strip with QR codes for first-time users (everything Raya does in chat also
    works in Slack and Telegram); no gradients on loaders; cards renderable from streaming JSON (A2UI / AG-UI style); artifacts open as
    a canvas on the right with the chat narrowing, with tabs for several artifacts and controls, like Claude.
13. **Artifacts follow-up:** template cards are not understandable; better icons and previews; artifact kinds like Claude (Doc,
    Slides, Sheet, Design, Data, Whiteboard); "New artifact" should prompt in chat and open the artifact canvas, like Codex / Grok /
    Claude.
14. **No sharp corners anywhere.** Always curved, like Claude and Codex.
15. **Round 5:** study how Codex, Claude, Perplexity and Grok guide users from the first chat (Perplexity shows teammates in its
    sidebar; Grok onboards minimally); starter chips more prominent under the input; **core value problem: the CRM is useless until
    the user connects, syncs and imports data**, so everything in first-run must drive that and show value from their own data.
16. **Round 6:** the opening lines should feel like an agent talking (avatar, typing, streamed, better-written copy); fallback paths
    for "No CRM" and "Later" so the user still tries something; app logos next to Salesforce, HubSpot, Zoho, etc.; Records cluster is
    still missing.
17. **This message:** make this handoff a full compact conversation plus a complete, exact plan of everything left.
18. **Round 7 (third session):** Raya's reply text must start on the avatar's line (fixed). Records: Table is the best view; hide
    options; only search (left), Filter and one **vertical** ⋮ at the far right; ⋮ holds Customize, Filter and a Table / Board
    segmented switch with distinct icons; no "/" hint; no stray ⋯ beside search; nested Records sub-rows need their own icons;
    page headings without icons (plain, like Artifacts); profile footer like Claude (name, status, chevron); fewer options, only
    the ones worth it. Study Claude, Codex, Grok, Perplexity (agents, loading, chat, generated UI cards) and zero.inc; reverse
    engineer and curate; put the reference into a context doc (`docs/context.md`, section 15 here).
19. **Round 8:** onboarding first line also beside the character; **suggestion chips always present** under the latest Raya
    message (or above the composer) when the user has not acted; **no pre-made "Getting started" thread or header**: the user
    chats first, the thread is created on the first action; sidebar sections separated (dividers / spacing) with a **"Threads"**
    title, like Claude / Copilot. Write a better onboarding script: what a CRM agent needs to work, how it gets there, where the
    setup steps live, chats that start other chats, smooth import (see `docs/onboarding-script.md`).
20. **Round 9:** saved-view dropdown belongs next to Filter, not left; search alone on the left; Sales cycle stays tonal; align
    sections; subtle hairline under record headers (like Events' tab line); Renewals showed a broken module-tab row (hidden).
21. **Round 10:** footer: name visible on one line, bigger avatar with bigger initials (green is fine), one down chevron; a setup
    strip attached on top of the footer ("Getting started" with a progress bar and a yellow tag); collapsed rail shows only the
    progress ring above the avatar.
22. **Round 11:** from **any page** (records, artifacts, connectors, settings) the user must reach the agent instantly: opening a
    chat slides the page to the right and the chat opens **between the sidebar and the page** (chat left, object right, the
    Claude layout from the review call), narrowing the page. Connectors page must be as minimal as Claude's / Codex's. Artifacts
    page still says "New app" and uses boxy template cards (plan F).
23. **Round 12:** stop building; make this file 100% context so another agent or account can continue without this chat.
24. **Standing:** never lose a feature; thread-shell only (`threadShell` flag); legacy shell untouched.


---

## 3. Standing rules (do not break)

- Commit locally with explicit paths (`git add <paths>`), never `git commit -a`, **never push**.
- Never commit `docs/raya-explained.md` or `docs/session-record-2026-12-08.md`.
- Every commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- UI copy: no em dashes, never the word "Tesseract".
- Tokens only. Stylelint (`stylelint.config.mjs`, paths `src/{app,components,features,layouts}/**/*.css`) bans raw colours in
  properties, `!important`, raw radius / z-index / font-size / gap / margin / padding, multi-value box-shadow. Raw values inside custom
  property declarations are allowed (used for the neutral palette and the radius scale).
- Spacing tokens that exist: `--space-2xs` 2, `--space-inline-xs` 4, `--space-1-5` 6, `--space-inline-sm` 8, `--space-2-5` 10,
  `--space-inline-md` 12, `--space-3-5` 14, `--space-card` 16, `--space-5` 20, `--space-stack-xl` 24, `--space-8` 32, `--space-10` 40,
  `--space-12` 48, `--space-stack-md`, `--space-page-*`. **`--space-1` and `--space-2` do not exist.**
- Radius: `--radius-xs..2xl` and `--radius-full` were empty at runtime (cause of sharp corners). They are now defined on
  `:root:has([data-thread-shell])` at the top of `src/layouts/thread-shell/thread-shell.css` (6/8/10/12/16/20/9999). `--radius-pill`
  always works. `--raya-radius-*` exist only on the theme-scope element. Check computed `border-radius` after any new rule.
- Icons: `lucide-react` (pinned 0.460.0) may only be imported in `src/components/icons/line.ts`; add new icons there and import from
  `@/components/icons`. ESLint bans direct `lucide-react` / `iconsax-reactjs` imports elsewhere. The older Raya icon set is
  `<Icon name=… />` / `RayaIcon` (names like `connector`, `mail`, `spark`, `lock`, `checkCircle`, `undo`, `history`, `agent`, `up`).
- Theme: `RayaThemeScope` sets theme variables inline on its root, so overrides go on child elements
  (`[data-ts-sidebar]`, `[data-ts-body]`). Radix menus and dialogs portal to `<body>`, outside that scope.
- Log every decision in `docs/frontend-foundation/build/USER-RULES.md` (dated lines at the bottom).
- Completeness rule (section 2, item 8) applies to every flow.
- Usage: check `get_usage` after each commit; write this file up before the 5-hour limit hits ~85% (Shyam, 9 Dec 2026).
- Verify every UI change in the preview browser (screenshot, computed styles, console) before committing.

---

## 4. Architecture map (where things are)

| Area | Files |
|---|---|
| Shell switch | `src/app/flags.ts` (`threadShell`, `resolveThreadShell`, `readThreadShell`); `src/App.jsx` renders `ThreadShell` or legacy `AppShell` |
| New shell | `src/layouts/thread-shell/thread-shell.tsx` + `.css` (sidebar, rail, mobile drawer, neutral palette, radius scale, most thread-shell overrides) |
| Projects | `src/layouts/thread-shell/projects-page.tsx` + `.css`; state `state.projects` |
| Composer | `src/components/ui.jsx` (`Composer`, ~line 487, `quiet` = thread shell); `src/features/composer/thread-composer-tools.jsx` (`ComposerAdd` + menu); `thread-composer.css` |
| Home | `src/pages/Workspace.jsx`: `ChatHero`, `threadStarters` / `ThreadStarters` / `STARTER_HINT`, `dayChips`, `homeChips`; mounts `OnboardingThread` |
| Onboarding | `src/features/onboarding-thread/index.jsx` (`OnboardingThread`, `PacedReply`, `onboardingThreadOpen`) + `onboarding-thread.css`; state `state.onboardingThread` `{step, crm, email, imported, teammate, teammateId, closedAt}` |
| Old first-run | `src/features/first-run-wave/` (`SignInBoot` kept; `FirstRunCard`, `SetupStrip` legacy only; `model.js` `onboardingGuideOf` = setup progress) |
| Agent cards | `src/features/agent-blocks/agent-blocks.jsx` (JSON schema in the header comment; `AgentReply`, `AgentCard`, `AgentBlock`, blocks: text, banner, fields, message, choice, rows, change, why, steps, actions, progress, range, quote, sources, compare, rule, **stats** (new), carousel) + `agent-blocks.css`; examples in `examples.js` |
| Chat page | `src/features/conversations/conversation.jsx` (`ConversationBar`: thread-shell branch is back + title + ⋯) ; chat rendering in `src/pages/Workspace.jsx` (`Chat`) and `src/components/Shell.jsx` |
| Profile menu | `src/components/Shell.jsx` `UserMenu` (setup item `openSetup` reopens onboarding in thread shell; prototype tools; theme) |
| Artifacts | `src/features/artifacts/index.jsx` (thread-shell branch `data-artifacts-quiet`; legacy tabs version below it); route `/apps` |
| Connect flow | store `openConnect({need, app, origin})` → `ConnectSheet` (Allow / Admin approval needed / Cancelled) → `connectResult`; `disconnect` action; helpers `has`, `appFor`, `NEEDS` in `src/connect.js` |
| Store | `src/store.jsx` `useStore()` → `state, dispatch, go, notify, openConnect, newId, reset, …`; actions `set {key,value}`, `chatCreate`, `chatPatch`, `chatDelete`, `agentCreate`, `agentDelete`, `disconnect`, … |
| Routes | `src/App.jsx` `p0 === '…'`: accounts, activity, agents, apps, artifacts, automations, brief, build, calls, chat, chats, connectors, contacts, crm, customers, cycle, dashboards, events, files, for-review, get-started, home, import, inbox, invite, journeys, knowledge, meetings, onboarding, opportunities, people, pipeline, pipeline-review, plays, preferences, projects, reports, review, settings, setup, signals, skills, tasks, team, team-thread, threads, vault, welcome |
| Docs | `docs/chat-first-shell-plan.md` (IA plan), `docs/review-call-2026-12-09.md` (client asks), `docs/frontend-foundation/build/USER-RULES.md` (decisions) |

---

## 5. What is built (branch commits, oldest first)

| Commit | What |
|---|---|
| 22e5e5b | IA plan doc |
| 663546c | Thread shell: Claude/Codex sidebar (New thread ⌘⇧O, Search ⌘K, Inbox badge, Projects, Artifacts, Plugins, Records; Running section; threads grouped by day with Rename / Delete), collapsible rail (⌘.), mobile drawer, Projects page, Lucide registry, legacy flag |
| 5e50c10 | Collapse without width animation |
| 2dffcef | Composer: + menu (files, saved prompts, skills, Research, per-thread connector toggles, Manage connectors), no Agent/Ask, no gradient; neutral palette; Raya spark mark + wordmark; review-call notes |
| bb70238 | Pill inputs, 22px composer, effort picker removed, home recent band hidden |
| 9288bf2 | Connection-aware starter chips; "Your day" off the home |
| 0b93763 | Onboarding thread (CRM → email → what Raya found → import if no CRM → first teammate → done), real ConnectSheet, real `agentCreate`, real Undo (disconnect / delete), `stats` block |
| aad96c2 | Whitish dark-mode buttons (agent-card Approve stays green); bare thread header; avatar-only rail, setup in profile menu; composer text / placeholder / + aligned; old setup strip off in thread shell |
| 212c4ea | Artifacts quiet page: title row, ⋯ (Show / Sort / Layout), template gallery as empty state |
| de4bd12 | Projects: hairline rows, sort in ⋯, unboxed empty state |
| d8291f8 | Starter tiles 2×2 with hint line; "Finish setup (n of m)" first while setup is pending |
| c01fbfc | Radius scale defined at runtime (no sharp corners) |
| 82cf4e0 | Onboarding paced reveal (typing dots, one item at a time), one-line promises, Raya lead-ins, "reading" steps before stats |
| 4fb7c7b, 5ddbcd7, adac8af, 3d68efa | Handoff updates |
| 12a137d | **Plan A**: onboarding as a real "Getting started" chat, pinned with a setup ring, streamed Raya lines, composer answers each step |
| b855e78 | **Plan B**: no-CRM paths, typed deal with Undo, sample data, admin request, failed connect, skipped-step nudges, app logos |
| 9eae8e2 | **Plan C**: connect, import and teammate agent blocks with all states; in-thread import and teammate in onboarding |
| 9abb804 | **Plan C leftovers**: inline connect card in onboarding, import from chat / + menu / home tile, real CSV and paste parsing |
| 0a59b2b | **Plan D**: `docs/agent-card-spec.md` |
| 1f9eb24 | **Plan D**: chart blocks (trend, bars, funnel, table) with hover, source line, screen-reader tables; gallery examples |
| 9f53c45 | Reply text beside the avatar in the thread shell |
| f377c43 | **Plan E**: Records sidebar group + rail flyout, Table default everywhere |
| dc35412 | **Plan E round 2**: quiet toolbar with one ⋮, plain headings, Threads title, Records icons, onboarding first line inline |
| df7112c | Footer v2 (setup strip, named profile row), `docs/onboarding-script.md` |

Verified in the browser: desktop, rail, mobile drawer; a real chat turn (Running → Today); project create; legacy flag; + menu;
neutral colours; onboarding end to end as a new user (Salesforce Allow → email Later → stats → teammate create / undo / recreate →
Start using Raya → CRM-only starters); pill inputs; thread header; artifacts empty state; radius values.

---

## 6. Known gaps and bugs (fix as part of the plan)

1. ~~FIXED (plan A)~~ Onboarding is rendered on the home, not as a real chat thread (no `state.chats` entry, no sidebar row, composer replies do not
   answer it). Opening copy is plain text, not streamed; no Raya avatar on the turn.
2. ~~FIXED (plan B)~~ "No CRM" / "Later" paths just skip ahead; no real fallback that gets the user to try something (see plan B).
3. ~~FIXED (plan C)~~ Connect is a pop-up (`ConnectSheet`), not an inline card in the chat. (The sheet still opens for the sign-in step.)
4. ~~FIXED (plan C)~~ Import card path (CRM none / later) not tested in the browser; `/import` is the legacy page (still used by the legacy shell).
5. ~~FIXED~~ "Meetings this week" in the found stats counts bookings even without a calendar.
6. ~~FIXED (plan B)~~ Connect rows have no app logos.
7. ~~FIXED (plan E)~~ Records: sidebar "Records" opens Deals only (`/pipeline`, Board default). No cluster.
8. Inbox is a page, not a tray. Plugins (`/connectors`) is the legacy boxy page. Connectors list not Claude-like yet.
9. Portaled menus / dialogs sit outside the neutral palette scope (some still use old colours, green buttons).
10. Violet / gradient leftovers: the "Run: …" job suggestion under the composer while typing; thinking "Writing…" shimmer; character
    auras; Raya character on the home greeting is violet (characters are on the keep list; ask the client before changing).
11. A chat's `pending` flag clears before its job run finishes (sidebar "Running" can drop early).
12. The mobile top bar duplicates the chat header.
13. Project detail route `#/projects/:id` is not built (row links go nowhere useful). No "Move to project" on threads.
14. Settings is reachable only from the profile menu.
15. Artifact template cards: generic icons, no previews; "New app" naming (should be "New artifact"); creating does not go through chat.
16. No artifact canvas / side panel from a thread.
17. Thinking UI does not fold to "Thought for Ns"; no Copy / Retry on turns (check what exists in the chat turn first).
18. Questions in-thread as option cards with "Waiting on you" in the sidebar: not built.
19. rayatech01/raya-app `main` never checked (no access).

---

## 7. Build plan (exact, in order)

Each item lists what to build, where, and the acceptance checks. Keep every existing feature; when replacing a page in the thread
shell, branch on `threadShell` so the legacy shell is untouched.

### A. Onboarding as a real agent conversation (client priority 1) — DONE (second account, 9 Dec 2026)

Built: `chat.kind = 'onboarding'` "Getting started" chat created on a new user's first landing (`ensureOnboardingChat`, idempotent),
pinned at the top of the sidebar with ring + "n of 4"; `OnboardingChat` renders Raya's avatar, typing dots, word-streamed lines,
cards after their lead-in; composer answers the open step (app names open connect, "skip/later", "no CRM", "continue", job names,
"what is Raya?"), exchanges kept in `ob.notes`; reaching done writes `closedAt` and offers 3 starter pills that ask in the same
thread; refresh resumes at the end; profile menu and "Finish setup" tile reopen it (`openOnboarding`). Meetings stat only with a
calendar/email connection. Not yet: Raya's avatar only leads the first turn (not each reply after a user line).


Build:
- On first sign-in of a new workspace (`state.stage === 'new'` and no `state.onboardingThread`), create a real chat via `chatCreate`
  titled "Getting started", mark it as onboarding (`chat.kind = 'onboarding'`), open it at `/chat/:id`, and show it pinned at the top of
  the sidebar thread list with a small progress ring ("Setup 2 of 5").
- Move the onboarding items from `OnboardingThread` into that chat's messages (Raya messages whose body is an agent-reply JSON). Reuse
  `PacedReply` pacing, but per message: Raya avatar (small character) at the start of a run, typing dots, then text streamed word by
  word (~25 ms/word; instant with reduced motion).
- Opening copy (rewrite, short and warm, no em dashes):
  "Hi Ben, I'm Raya. I keep your CRM current from your email, calls and meetings, so you never update it by hand."
  muted: "Nothing changes without your OK. You can undo anything, and every step is logged."
  "Let's start with where your deals live."
- Each card appears only after Raya's line that introduces it ("Let me see where your deals live" → CRM card).
- The composer under the onboarding chat works: free text answers the current step (e.g. "we use HubSpot" → opens HubSpot connect;
  "skip" → Later; "what is Raya?" → short answer, then re-asks the step).
- Home: while onboarding is unfinished, the home shows the greeting, composer and starter tiles with "Finish setup (n of m)" first; it
  no longer renders the onboarding inline.
- Finishing writes `closedAt`, Raya posts "You're set up. Ask me anything, or try one of these." with 3 starter buttons.
Accept: new user lands in the Getting started thread; messages arrive one by one; refresh resumes exactly where it stopped; the thread
stays in the sidebar afterwards; profile menu → Set up Raya and the "Finish setup" tile both open it.

### B. Onboarding fallbacks (completeness) — DONE (second account, 9 Dec 2026)

Built and browser-tested: No CRM → "How should I start your pipeline?" (Google Workspace tagged Recommended, Outlook, Import a
file, Tell me about a deal; a typed "Acme, $40k, Proposal" creates a real deal via `oppCreate`, shows its fields, Undo removes it
via new `oppRemove`); Later on CRM → "Sure. I can still help from your inbox."; nothing connected → "Two ways to see value today"
(Import a list, Try with sample data: new `sampleLoad` / `sampleRemove`, deals marked `sample`, a "Sample" strip in the shell
banner with Remove, Remove also in the profile menu and the found card); Admin approval → drafted request card (Copy, Send to admin,
"Waiting for admin", prototype "Simulate approval"), thread continues to email, Raya posts a nudge when it connects; Cancelled /
failed connect (new "Fails" simulate option with a reason) → banner in the step's card with Try again and Pick another app;
already connected apps show a Connected tag; app logos on connect rows (`rows` items take `logo`). Skipped steps come back: ring
counts only real outcomes (profile menu keeps "Set up Raya n of 4"), starter tile "Connect your CRM to see your deals", one-time
"I don't have your CRM yet" line under the first answer in a later chat (`SetupMention`). Undo drops the notes of reopened steps.
Deviation: "Remove sample data" lives in the profile menu, not Settings (no Settings page in the thread shell yet). Not checked:
light mode and mobile for these cards.


- **No CRM, start fresh:** Raya: "No problem. I can build your pipeline from your email and calendar, or from a list." Card with 3
  options: Connect email (recommended tag) · Import a file · Tell me about a deal. "Tell me about a deal" → Raya asks for company,
  amount, stage in one line; the reply creates a deal (existing deal create action) and shows a record card with Undo.
- **Later on CRM:** "Sure. I can still help from your inbox." → email step.
- **Later on email too:** found step becomes "Two ways to see value today": Import a list · Try with sample data (loads the seeded
  demo, clearly labelled "Sample", with "Remove sample data" in Settings and in the chat).
- **Admin approval needed:** Raya: "I've drafted a request for your admin." Card: message preview, Copy link, Send (simulated), then
  continue to email; status "Waiting for admin" on the CRM step, and a nudge when it connects.
- **Cancelled / failed connect:** the card stays open with "Try again" and "Pick another app"; failure shows a one-line reason.
- **Already connected** apps show "Connected" with a check and skip their step automatically.
- **Skipped steps come back:** starter tile ("Connect your CRM to see your deals"), a one-time mention in the first chat answer that
  needed the data, and the setup ring in the profile menu.
Accept: every branch (Allow, Admin, Cancel, Later, None, already connected, undo at each step) ends with the user having done or been
offered a concrete next action; nothing dead-ends.

### C. Inline connect, import and teammate cards (new agent-block types) — DONE (second account, 9 Dec 2026; only Settings → Import open)

Built: `src/features/agent-blocks/rich-blocks.jsx` with `connect` (idle / connecting / connected / admin / failed, read / can /
never lines, per-tool Always allow / Needs approval / Never), `import` (Upload / Paste / From a connected app, detected column
mapping with pill selects, first-5-rows preview, duplicates Merge / Skip, result with Undo) and `teammate` (draft with inline Edit,
created with character, schedule, tools with logos, asks-before). Registered in `BLOCKS`, documented in the schema comment, 5 new
gallery examples (#/ds, dark and light checked). App logos on `rows` (done in B). Onboarding uses the import card in-thread (No
CRM, Two ways, import step) creating real deals with Undo, and the created teammate renders as a teammate block.
Leftovers finished (same day): picking an app in onboarding's CRM / email card (or typing its name) shows the inline `connect`
card (idle → connecting while the sheet is open → failed / admin / connected, "Other apps" goes back to the list);
"import my contacts / deals / companies" in any chat, the + menu's "Import a list" and the home's "Import a contact list" tile
answer with an import card (`import-reply.jsx`, `m.kind === 'import'`): deals become real deals, people and companies are kept as
`state.importLists` (no people store yet), result kept on `chat.imports`, Undo removes them. CSV upload and pasted rows (comma or
tab) are parsed in the browser; XLSX still falls back to the sample file. Duplicates are counted against existing deal names.
Agent cards inside chat answers now take full width. Still open: Settings → Import (no thread-shell Settings page yet).


Add to `agent-blocks.jsx` (and document in its schema comment):
- `connect` block: app logo + name, "What I read" / "What I can do" / "What I never do" (3 short lines), permission per tool (Always
  allow / Needs approval / Never; like Claude), buttons Connect / Not now. States: idle, connecting (spinner), connected (check, account
  email, Disconnect), needs admin, failed (reason, Try again). The OAuth step can still use `ConnectSheet` underneath, but the card
  shows the result inline.
- `import` block: source picker (Upload CSV/XLSX, Paste, From a connected app), column mapping table (detected → field, editable),
  preview of first 5 rows, duplicates found (merge / skip), Import button, result summary with Undo. Reachable from onboarding, from
  chat ("import my contacts"), from the + menu, and from Settings → Import.
- `teammate` block: name, job, trigger / schedule, tools it uses, "asks before" rules, Create / Edit; created state shows the
  character and "Runs weekdays at 8:00".
- Logos: add an app-logo lead to `rows` items (`logo: 'Salesforce'`). Reuse the logos the Connectors page / `ConnectSheet` already
  render (search `src` for the Salesforce logo asset or component); if none exist, add small monochrome SVGs to the icon registry.
Accept: each block renders from JSON alone (add an example to `examples.js` and the agent-blocks gallery), every state is reachable,
dark and light both look right, corners curved, buttons whitish in dark.

### D. Card system spec (streaming JSON) — DONE 9 Dec 2026

Done: `docs/agent-card-spec.md` (anatomy, action kinds, all 24 blocks, 10 scenarios, streaming rules). Chart blocks in
`src/features/agent-blocks/chart-blocks.jsx`: `trend` (stretched line, HTML dot/labels, crosshair + tip on hover), `bars` (sorted),
`funnel` (stage order, "62% kept"), `table` (5 rows, "N more not shown"); neutral ink, tabular numbers, source line, screen-reader
table. Gallery: "Analytics answer", "Bars, funnel, table". Not yet: skeleton rendering for partial streamed blocks (spec only),
and no real chat route that answers with charts.


Write `docs/agent-card-spec.md`: anatomy (header: icon or logo, title, optional status tag, optional subtext, optional pager / ⋯;
body: one or more blocks; footer: actions ordered skip → neutral → primary, or a resolved line with Undo), action kinds and colours,
every block type with its JSON and when to use it, by scenario (approve a change, send a draft, choose an option, connect, import,
create teammate, show analytics, explain why, show sources, run steps). Note that messages stream as JSON chunks (A2UI / AG-UI style)
and how partial blocks render (skeleton per block). Add chart blocks: `trend` (line), `bars`, `funnel`, `table` summary; neutral
colours, source line; follow the dataviz skill.

### E. Records cluster (client asked twice) — MOSTLY DONE (third session; finish in E2)

- Sidebar: "Records" becomes a collapsible group (chevron, remembers open state) with Deals (`/pipeline`), Companies (`/accounts`),
  People (`/people` or `/contacts`, check which is current), Leads, Meetings (`/meetings`), Events (`/events`), plus custom objects if
  the store has them. Collapsed rail: a single Records icon opening a small flyout with the same list.
- Each record page in the thread shell: title row, pill search, ⋯ menu for view (Table / Board), sort, filters, columns; **Table is the
  default** (Board stays available in ⋯); hairline rows, less text per row (name, 2 to 3 key facts, owner, updated); curved corners.
- Opening a record from chat or the list shows it on the right of the chat where a thread is open (sidebar → chat → object).
Accept: all six types reachable in two clicks; no legacy feature lost (bulk select, drag on board, filters, saved views, new record).

### E2. Records finish (do first)

- Saved-view pill: remove its remaining border / fill so it reads as quiet text with a chevron (computed border is still
  `rgba(255,255,255,.15)` from the shadcn `border-input` class; override on `[data-record-table-toolbar][data-quiet]`).
- Board layout in the thread shell: check the quiet toolbar and ⋮ on Board for all six types (only Deals was checked).
- Meetings page (`src/features/meetings`): apply the same header rules (no icon tile, hairline, quiet toolbar if it has one; it
  is its own list with an upcoming / past split, not `RecordToolbar`).
- Events: its own toolbar (`Events.jsx`) still shows the All / Upcoming / Past segmented control and a ⋮ with only Table / Board;
  align with the quiet toolbar (timing into the ⋮ or a pill like the saved views).
- Record detail opened from a list or chat: show on the right of the chat where a thread is open (the global peek
  `?peek=object:id` in `App.jsx` already renders `RecordPeek` on any route; make chat record links use `showPeek`).
- Column count: tables show 8+ columns; default to name + 2 to 3 key facts + owner + updated (`defaultColumns` per object in
  `src/data/crmViews.js` or the table's column config), the rest stays in Customize → Columns.
- The violet "AI" chips and score bars inside rows (Leads score bar is pink) → neutral ink.
Accept: six types in two clicks, Table default, no feature lost (bulk select, board drag, filters, saved views, new record, export).

### K. Onboarding v2 (client priority 1, see `docs/onboarding-script.md`)

- Opening turn streams **on the home** (no thread, no header, no sidebar row). The thread is created on the first action
  (chip, Connect, or typed text) and titled from that action. Change `ensureOnboardingChat` callers in
  `src/features/onboarding-thread/index.jsx` and `ChatHero` in `src/pages/Workspace.jsx`.
- Suggestion chips always present under the latest Raya message until the user acts; then above the composer. First chip = next
  setup step while setup is open.
- Resume chip above the composer in any thread while setup is open ("Continue setup: connect email").
- Setup tray (Inbox-tray pattern) opened from the footer setup strip: 4 steps, state, one action each.
- First finding from the user's own data turns into an approval card (draft follow-up), the "wow".
- Team-member path (workspace already connected): skip CRM, ask only for their inbox.
Accept: every branch in the script's section 5 works; refresh resumes; no dead ends.

### L. The agent beside every page (round 11)

- On any non-thread page (Records, Artifacts, Plugins, Projects, Settings) add a quiet "Ask Raya" entry (top-right icon button and
  ⌘J). Opening it inserts a chat column **between the sidebar and the page** (chat left ~420px min 360, page shifts right and
  narrows; resizable splitter), the same layout as a thread with an artifact open (plan F canvas, mirrored).
- The chat is a real thread scoped to the page ("About: Deals, Open deals view" chip in the composer); a row in the sidebar.
- Selecting a record in the page while the chat is open adds it as context.
- Close (Esc / ×) restores the full page. Mobile: chat opens full screen with a back to the page.
- Today `SideChat` is passed as `askPanel` on the right (`App.jsx` → `ThreadShell askPanel`); replace its placement, keep its logic.
Accept: from every page one click opens chat on the left of the page; the page stays usable; closing restores it.

### M. Sidebar sections (round 8 / 10)

- Done: Threads title, hairline above threads, Records icons, footer v2.
- Left: order and spacing like Claude: [New thread, Search, Inbox] · [Projects, Artifacts, Plugins, Records] · Pinned · Threads
  (Running, Today, Yesterday…) · Teammates (plan I) · footer (setup strip + profile). Equal gaps, one hairline between groups.
- Pinned "Getting started" row goes away with plan K (setup lives in the footer strip and tray).

### N. Plugins / Connectors minimal (round 11, merges with plan I)

- `/connectors` in the thread shell: one plain sorted list like Claude Settings → Connectors: logo, name, status text, ⋮;
  connected first. "Browse connectors" dialog for adding (search + categories). Per-tool permissions (Always allow / Needs
  approval / Never) in a row detail. No boxed "Recommended" cards, no hero.

### F. Artifact canvas and artifacts page

- When a chat produces an artifact (e.g. "make a plan", "build a pipeline dashboard"), open a right-side canvas: the chat narrows to
  the left (min 360px), the canvas takes the rest, resizable splitter. Canvas header: tabs (one per open artifact, close ×, overflow
  menu when many), then Refresh, Download, Share, Open full, Close. Remembers open tabs per thread.
- Artifacts page: title row, kind filter in ⋯; "New artifact" opens a small menu of kinds (Doc, Slides, Sheet, Dashboard / Data,
  Design, Whiteboard), each with a clear icon; picking one starts a new thread with a prefilled prompt ("Make a [kind] about…") and the
  canvas opens with a skeleton until Raya fills it. Template cards: icon by kind, a small visual preview (thumbnail), one-line purpose,
  whole card clickable (no "Use template" button); clicking starts the thread the same way.
- Rename "Apps" / "New app" to "Artifacts" / "New artifact" in the thread shell.
Accept: create from page, from template and from chat all end in the canvas; several artifacts open as tabs; closing the canvas restores
the full chat.

### G. Chat turn polish (Claude / Codex parity)

- **Activity timeline on every turn (Shyam, 9 Dec 2026, Codex-style; do this first in G).** The user must always see what the
  agent thought and is doing now. Each Raya turn gets a timeline of actions in plain words, in order, each with a small icon and a
  live state, for example: "Read 3 emails from Acme", "Searched deals: Acme", "Updated Acme renewal: stage to Proposal (waiting on
  you)", "Drafted message to Dana Whitfield", "Sent message to Dana Whitfield", "Ran pipeline check", "Compacted the
  conversation", "Read file pipeline.csv". Collapsed by default to one line ("Worked for 12s · 5 steps", live shimmer-free
  status while running, e.g. "Reading your inbox…"); expands to the full list; steps that need the user show "Waiting on you"
  and also mark the sidebar row. Long outputs (file contents, queries) fold inside their step.
  - Reuse, don't rebuild: `src/features/conversations/work-log.jsx` (+ `work-log.css`) already has this shape (one-line log in the
    answer head, steps on a rail, states run / you / done / failed / stopped / wait / skipped) but only job runs (`RunCard` in
    `Outputs.jsx`) and the outbound run (`OutboundRun.jsx`) use it. Wire it into ordinary chat answers (`send` in
    `src/store.jsx` → message `steps`), onboarding (the "reading" steps), import (parse, map, dedupe, write) and connect flows.
  - Neutral styling only (its `ShimmerStatus` must not use a gradient shimmer; use a plain pulsing dot or spinner).
  - Add `steps` to the streaming JSON spec in `docs/agent-card-spec.md` (each step: id, verb, object, state, startedAt, detail).
  Accept: every turn that does work shows the timeline; running, waiting, failed and stopped states are all reachable; the
  collapsed line reads as one sentence.

- Thinking: a timer that folds to "Thought for Ns" (collapsible), tool steps listed under it, flat neutral (no gradient shimmer).
- Streaming text, Stop (already), Copy and Retry on each Raya turn, Edit on the user's last message.
- Questions as in-thread option cards; while one waits, the sidebar row shows "Waiting on you".
- Make the sidebar "Running" state last until the job run finishes (fix item 11).
- Remove the violet "Run: …" suggestion; if kept, neutral style.

### H. Telegram / Slack strip (first-time users)

- Under the empty chat (home, below the starter tiles) and at the bottom of the expanded sidebar: one quiet 2-part strip. Left:
  Telegram logo, "Chat with Raya on Telegram", QR code (generated from the bot link) and "Open on this device". Right: the same for
  Slack. Hover or click enlarges the QR.
- Hide after the user connects either, or dismisses (×, remembered), or after 7 days of use.
Accept: strip shows only for first-time users; QR encodes the right link; dismiss persists.

### I. Inbox tray, Plugins, teammates in sidebar

- Inbox: clicking opens a tray (panel ~380px) beside the sidebar over the chat, with the approval queue as compact rows (approve /
  reject inline, open item in chat). Esc and click-outside close it. Badge stays on the sidebar row.
- Plugins page (`/connectors` in thread shell): three sorted, collapsible lists: Connectors (connected first, then available; each row
  logo, name, status, ⋯; Browse dialog to add; per-tool permissions in a row detail), Skills, Teammates. No boxed cards.
- Teammates in the sidebar (Perplexity style): a small "Teammates" section listing the user's agents (character avatar, name, status
  dot); click opens that teammate's thread.

### J. Leftovers

- Neutral palette for portaled menus and dialogs (apply the thread-shell variables on `:root:has([data-thread-shell])` for the
  palette too, then re-check legacy).
- Project detail page `#/projects/:id` (threads in the project, instructions, files, "New thread in project") and "Move to project" in
  the thread ⋯ menu.
- Settings entry in the sidebar footer menu is fine; add Settings → Import.
- Mobile: drop the duplicated top bar on chat pages.
- Found-stats "Meetings this week" only from a connected calendar.
- Competitor research notes (Zero, Attio, Lightfield, Clarify, Day.ai, Grok, Perplexity, Gemini, Meta): first-run and micro-
  interaction patterns into `docs/competitor-notes.md`, then apply.
- Ask Shyam for access to rayatech01/raya-app and diff its `main` against ours for flows we must keep.

---

## 8. How to test (every change)

1. Preview `raya-app`, reload, check `read_console_messages` (ignore stale "(from an earlier page load)" 500s).
2. New user path: profile menu → Start as new user → Start fresh. Repeat user path: Switch to repeat user.
3. Dark and light (profile menu → Appearance), desktop and mobile width (`resize_window` mobile; reset to desktop after).
4. `npx stylelint` on changed CSS; `npx eslint` on changed ts/tsx; `npx tsc --noEmit -p .` for ts.
5. Screenshot proof, then commit with explicit paths, update this file, check usage.

---

## 9. Never do (client has rejected these)

- No top bar on any page or chat (back + title + ⋯ only on threads). No frosted strips.
- No Agent / Ask switch, no effort picker (Auto / Fast / Deep), no moving gradient on the composer.
- No violet, no AI gradients, no gradient loaders or shimmers. Neutral Claude-like greys; primary buttons whitish in dark mode.
- No boxy containers, no card grids where a list works, no tab rows or Grid/List toggles in view (put rarely used controls in ⋯).
- No sharp corners anywhere. Composer ~22px; other inputs full pill; rows 10px; tiles/cards 12 to 16px.
- No forms in onboarding; no pop-ups where an inline chat card can do the job.
- No half-done flows (completeness rule). No dead ends after Skip / Later / Cancel.
- Do not remove existing features when restyling; branch on `threadShell` and leave the legacy shell working.
- Do not show "Your day" or the "Pick up where you left off" band on the thread-shell home.

## 10. Card house rules (agent blocks)

Header / body / footer anatomy. Tonal wells inside a card, never inner strokes. One solid primary per card. Action kinds: primary
(the decision, solid, last on the right, green inside agent cards), tonal, neutral, ghost, skip (warning ink, far left), danger,
destructive (arms on first click). Linear icons at rest, bulk when chosen. A decided card folds to one resolved line with Undo.
Compact: the client wants cards slightly more compact than the legacy ones. Copy: short, plain, no em dashes.

## 11. Open questions to ask Shyam / the client

1. Access to github.com/rayatech01/raya-app (to diff their `main`).
2. Records: collapsible sidebar group (our default) or tabs on one Records page?
3. The violet Raya character above the home greeting: keep (characters are on the keep list) or neutralise?
4. Real Telegram bot and Slack app links for the QR strip.
5. Is "Try with sample data" acceptable as a fallback for users with nothing to connect?
6. Artifact kinds to support first (Doc, Slides, Sheet, Dashboard, Design, Whiteboard: all, or a subset?).

## 12. Working with Shyam (how feedback arrives)

- Shyam reviews in the preview browser and sends screenshots plus "selected element" blocks (React component name and source file
  line). Use the source path to jump straight to the code.
- Messages are often long voice-typed notes mixing several asks; split them into items, log them in this file, then build.
- Shyam expects proactive judgement ("think on it"), completeness, and proof in the browser; ask only when a choice really is theirs.
- Shyam may click around the preview while you work; take a fresh screenshot before clicking by coordinates.
- Keep the next-step box short; Shyam replies "Continue" or with the next round of feedback.

## 13. Reference patterns (what "like Claude / Codex / Zero" means here)

- **zero.inc:** chat with "Thought for 7s", a short list of steps, then one action card; the follow-up composer reads "Add a follow
  up". Minimal, lots of air.
- **Claude:** sidebar (New chat, Search, Projects, Artifacts, recents by day); + menu in the composer with connector toggles;
  Settings → Connectors list with Browse dialog and per-tool permissions (Always allow / Needs approval / Never); artifacts open in a
  right panel and the chat narrows; Projects list is plain rows with instructions and files inside.
- **Codex:** thread list with running state, a bare thread header, diffs/artifacts beside the thread.
- **Perplexity:** "Create your first teammate" onboarding; teammates listed in the sidebar.
- **Grok / Gemini / Meta:** minimal first-run, greeting + composer + a few suggestions; rotating composer tips.

## 14. Misc gotchas and keys

- localStorage: `raya_state_v1` (all app state), `raya_shell` (shell flag), `raya:thread-shell:v1` (sidebar collapsed),
  `raya:composer-effort` (obsolete, effort picker removed). sessionStorage `raya_boot` drives the sign-in boot screen.
- Shortcuts: ⌘⇧O new thread, ⌘. toggle sidebar, ⌘K search.
- In the thread shell, `AskDock` is not rendered; `SideChat` is passed as `askPanel`.
- The `impeccable` design hook scans every written file; it is advisory.
- Console "500" / "[hmr] Failed to reload ui.jsx" lines marked "(from an earlier page load)" are stale from mid-edit loads; reload.
- `useStore()` in TS files needs `as unknown as {...}` casts. Unknown ESLint rule names in disable comments break lint.
- Legacy onboarding pieces still in the repo (keep for legacy shell): `src/features/first-run-wave/`, `src/pages/Build.jsx`,
  `src/components/Onboarding.jsx`, routes `/get-started`, `/welcome`, `/onboarding`, `/setup`, `/import`.
- Agent characters live in `src/features/agent-characters/` (`WorkspaceCharacter`, `CharacterStack`); keep them.
- Previous Telegram idea and product explainer: `docs/raya-explained.md` (local only, do not commit) and `docs/session-record-2026-12-08.md`
  (local only). Read them for context on the Telegram / Slack strip and the product story.
- Memory for Claude in this project: `~/.claude/projects/-Users-shyamsundar-Documents-work-tp-raya-app/memory/` (handoff-before-95% rule).

## 15. Agentic UX reference (what to copy, why)

Curated from the client's examples (Claude, Codex, Grok, Perplexity, zero.inc) and the review call. Verify against the live
products when building; these are the principles, not pixel specs.

**Core principles**
1. The thread is the product. Pages (records, artifacts, settings) are places the agent reads from and writes to; they open beside
   the chat, never instead of it (plans F, L).
2. Show work, then one decision. A turn = short thinking line ("Thought for 6s", foldable) → a few tool steps with live status →
   the answer → at most one action card with one primary button. (zero.inc, Codex.)
3. The agent speaks first and briefly. Character avatar, typing dots, words streamed; the first line starts beside the avatar.
4. Always a next step. 2 to 3 explanatory chips under the latest answer; never an empty end state (Grok, Perplexity follow-ups).
5. Minimal surfaces: no top bars, no tab rows, rarely used controls in one ⋮ at the far right, pill inputs, curved corners,
   neutral greys, whitish primary in dark. One primary per card.
6. Safe by default: read-only until approved, every change is an approval card, Undo on every resolved card, everything logged.
7. Value from the user's own data in the first session: connect → read (visible progress) → one real finding → one approval.

**Per product**
- **Claude:** sidebar New chat / Search / Projects / Artifacts / recents by day; + menu with connector toggles; artifacts in a right
  canvas, chat narrows, tabs for several; Connectors as a plain list + Browse dialog + per-tool permissions; profile footer with name
  and a chevron menu; Copy / Retry under each turn; Edit on the last user message.
- **Codex:** task list with a running state per thread; bare thread header (back, title, ⋯); diffs and artifacts beside the thread;
  "Waiting on you" when a question is open.
- **Grok:** minimal first run: greeting, composer, a few suggestion chips; streamed answer with a thinking fold; follow-up chips.
- **Perplexity:** agents (teammates) listed in the sidebar; "Create your first …" onboarding; answers with sources row and
  follow-ups; long tasks show a step list with live progress and can run in the background.
- **zero.inc:** "Thought for 7s", a short list of steps, then one action card; composer reads "Add a follow up"; lots of air.

**Generated UI cards** (spec: `docs/agent-card-spec.md`): header / body / footer anatomy, JSON blocks rendered as they stream
(A2UI / AG-UI style), skeleton per partial block, a decided card folds to one line with Undo.

## 16. Files touched this session (for orientation)

`src/layouts/thread-shell/thread-shell.tsx` + `.css` (RecordsGroup, RECORDS, recordActive, setup strip, Threads title),
`src/features/records-list/record-toolbar.tsx` (ViewMenu, CustomizeContent, quietBar, SavedViewPicker `quiet`),
`src/features/records-list/records-list.tsx` + `.css` (Table default, quiet toolbar CSS), `src/pages/Events.jsx` (Table default,
view menu), `src/components/Shell.jsx` (`UserMenu` `named`), `src/App.jsx` (`customRecords`, `setup` props, `newId`),
`src/features/onboarding-thread/index.jsx` (inline first line), `src/features/conversations/conversation.css` (reply grid scope),
`src/components/icons/line.ts` (Box, Building2, CalendarDays, ChevronDown, ChevronRight, ChevronsUpDown, Handshake, SquareKanban,
Table2, Ticket, UserPlus, Users), `docs/onboarding-script.md`.

## 17. Codex chat, reverse engineered for Raya (Shyam, 9 Dec 2026)

How a Codex turn reads, and the Raya equivalent. Build plan G's activity timeline from this table.

| Codex shows | What it tells the user | Raya equivalent (verb + object, plain words) |
|---|---|---|
| "Thought for 8s" (folded reasoning) | It considered before acting | "Thought for 4s": why these deals, which signal mattered |
| "Read file src/x.ts" / "Read 4 files" | What it looked at | "Read 3 emails from Acme", "Read Acme Corp's deal and 2 contacts", "Read your calendar for this week" |
| "Searched for 'foo'" | How it found things | "Searched deals for 'renewal'", "Looked up Helix Data on the web" |
| "Ran command `npm test`" + output fold | It executed something, result inside | "Ran pipeline check: 3 deals with no next step" (result folds inside the step) |
| "Edited file" + diff | What changed, reviewable | "Updated Acme renewal: Stage Negotiation → Proposal" with a before / after diff row and Undo |
| Approval prompt ("Allow command?") | It is waiting on you | "Send email to Dana Whitfield?" approval card; step state "Waiting on you"; sidebar row shows it |
| "Compacting context" | Housekeeping it did | "Summarised this thread so far" (quiet, muted step) |
| Plan / todo list updating live | What is left | Multi-step jobs show their steps up front (wait → run → done), like the import and onboarding "reading" steps |
| Final summary + changed files | What came out | Short answer + "Changed: 2 deals, 1 contact · Drafted: 1 email" line with links that open records beside the chat |
| Stop button, then "Stopped" | Control | Stop keeps finished steps, marks the current one "Stopped", nothing half-written is saved |

Rules taken from it: one line per action, verb first, past tense when done and present while running; the current step is the only
animated thing; reads and searches are quiet (muted), writes and sends are prominent and always reviewable; anything that changes
data shows a diff and Undo; the whole timeline folds to one line when the turn ends.

Use-case scripts to build against (each must render as a timeline + one card):
1. "Update Acme from my last call" → Read call notes → Found 3 changes → Updated stage, amount, next step (diff, Undo) → Done.
2. "Follow up with quiet deals" → Searched deals (no reply 10+ days) → Read last thread for 4 deals → Drafted 4 emails → Waiting
   on you (approve card with pager).
3. "Prep my 2pm" → Read calendar → Read Helix Data deal, contacts, last 5 emails → Looked up news → Brief (artifact, opens beside
   the chat).
4. "Import this sheet" → Read file → Matched 6 columns → Found 12 duplicates → Waiting on you (merge / skip) → Imported 240 (Undo).
5. Teammate run (scheduled) → same timeline in the teammate's thread; sidebar "Running" until the last step ends.

## Seventh session, round 2 (9 Dec 2026, commit d747deb)

Done and checked in the browser as a new user and a repeat user:
- **Setup strip.** Setup is no longer a starter tile. A thin strip sits on the home composer. It is warning-toned while setup is unfinished and shows the ring, "Next: <step>", "N of 5" and a chevron. It opens Getting started where you left off. Code: `SetupBar` in Workspace.jsx; `onboardingProgress().next`.
- **First look.** It starts on its own about 1.6 s after the greeting. While it runs there is a Stop button; "Take a look" shows only if it was stopped first.
- **CRM card.** Once a CRM is connected, the card turns green with the app's logo, title "<App> connected" and a Connected tag. There is no Undo.
- **Phone card.** The QR codes have the channel logo in the middle. There is no caption and no Open button; clicking a code stands in for a scan. WhatsApp shows as a dashed "Coming soon" row with its logo, from `public/logos/whatsapp.svg`; see SOURCES.md.
- **Sidebar.**
  - The client's pin glyph (`tp-pin`) is used everywhere: linear when unpinned, bold when pinned.
  - The Pinned and Threads headings match the nav row style.
  - The divider above each heading fades out at both ends.
- **Follow-up chips.** In the thread shell every chip shows, wrapping onto more lines. The hover arrow takes no space until hover.

Open items:
- **Import block** (import-block.jsx) is committed but not tested end to end. Still to check: multiple files, paste, error cases, the "Review all rows" sheet, run, undo, and the skipped-rows CSV.
- **Success dialog.** Connecting a CRM still shows a "Connect HubSpot / Done" dialog after Allow access. This is one click too many in onboarding; consider closing it automatically there.
- **Earlier items.** These remain: the Google sign-in mock, follow-up chips in a normal chat, the 3 sign-up questions, the Telegram/Slack sign-in scenarios, and Meetings and Events as lists.

## Seventh session, round 3 (commit 6b5be0c)

Done and checked in the browser:
- Import review opens in the canvas beside the thread (new `kind: 'slot'` in src/layouts/thread-shell/canvas.tsx; the card portals into it with `useCanvasSlot`). The chat card shows files, counts, what needs a look, and Start over / Review details / Import. Esc or × hides the canvas.
- "Try Raya now" is now one card, "Bring in your deals", holding the import itself; "Try sample data" is a footer button. Importing from it moves setup on.
- Import result plus Undo on one tinted line; the repeated "Imported N deals" footer is gone. The pipeline card keeps the result with Undo.
- Google sign-in: no "Take a first look?" ask, it starts at once with Stop; stopping still keeps Google Workspace connected, so no email ask later (verified: About → CRM Later → straight to import).
- "Start fresh" keeps the session's sign-in method (store.jsx reset), so each path can be tried from the profile menu.
- Phone card: "Raya on your phone", "Scan with your phone to use Raya in Slack or Telegram. Everything you do here works there."
- Less space above Pinned in the sidebar; review table shows money, no mid-word wraps; "Recommended for an account executive".

Open:
- Review table inside the canvas: check at narrow widths; skipped-rows CSV download not clicked yet.
- Google pop-up look after redesign: re-check with real clicks.
- Meetings and Events as simple lists; follow-up chips in a normal chat.

- Round 4 (see git log): all-set reply in the answer gutter with 🎉 and 5 asks; phone card hint above the QR codes; sidebar phone line bold key words.
- Round 5: reply bar (Copy, Good, Bad, time) only after content replies (first look, stats cards, typed answers); setup cards have none.

### Still open after round 5
- Not tested live: skipped-rows CSV button after an import; the import canvas at narrow widths (around 1024px and below); the redesigned Google sign-in pop-up with real clicks.
- Older open items: Meetings and Events as simple lists; follow-up chips in an ordinary chat thread.
- Round 6: all-set suggestions use the sticky follow-up row (pinned above the composer on scroll); spacing restored after setup cards that lost their reply bar.
- Round 7: thread column = composer width with the avatar in the margin (all thread-shell chats); all-set shows 4 short asks in one sticky row.

## Round 8: tests run, and where to pick up (stopped at 83% of the 5-hour limit)

Tested:
- Skipped-rows CSV: works. After an import with a blank row, "Skipped rows" downloads `Company,Deal name,Amount,Stage,Owner,Why it was skipped` with the reason "No deal or company name".
- Import panel at 1024px: the panel works (its table scrolls sideways, Import stays visible at the bottom). The chat beside it was squeezed to 308px and the first-look list broke words letter by letter. Fixed: those rows now put the result under the step when the column is narrow (container query in agent-blocks.css). Also changed the panel's `flex` basis to `clamp(340px, min(58%, 100% - 460px), 960px)` in thread-shell.css, but the measured width stayed at 397px. CHECK whether that rule is applying; a likely cause is that the dev server had not reloaded the CSS.
- Not tested: the redesigned Google sign-in pop-up with real clicks (log out, Start free, Continue with Google).

New client asks, not started:
1. CRM card after connecting (index.jsx, the `crm` card in buildItems). Today it collapses to "{CRM} connected". The client wants the card to stay as it was: the same list of CRMs, the connected one marked Connected (green, logo), and the others still listed, either connectable as well or shown as disabled. Proposal: keep the rows block after linking; the linked row shows a Connected tag and Manage; the other rows stay connectable with "Add another"; the card footer says "{CRM} connected". The same for the email/calendar card.
2. Import panel UI/UX, "more minimal, easier to understand". Proposal: three plain steps in the panel:
   - Files: the file list plus an Add link.
   - Check: one line of counts. Show only the columns that are not matched, each with its field picker; the matched columns fold into a "7 columns matched · Edit" row.
   - Rows: a simple table, with tabs only when some rows need a look.
   - Drop the separate Needs-a-look list (the table already shows every reason) and duplicate controls unless duplicates exist.
   - One sticky footer: the count and Import.
- Round 9: inset panels in cards use 8px corners (import rows, phone tiles); phone card tiles are one row with a 72px code (card ~205px tall, was ~290px).
- Round 10: phone card is the hint on the left with two small tiles (code over the app name) on the right; stacks centred when the column is under 460px.
- Round 11: the client disliked both shorter phone cards (rounds 9 and 10). Reverted to the earlier layout: a centred hint above two tiles, each with the app name over a 104px code. Kept the 8px tile corners. Do not shrink this card again without a new direction; if it changes, make it "beautiful" (the client's word), e.g. Raya's character, "Raya on your phone", one line, then the two codes.

## Pick up here (session stopped at 87% of the 5-hour limit)
In order:
1. Check the phone card revert in the browser. The user was mid-setup in the preview, so it was not re-checked after the revert.
2. CRM card after connecting: keep the list. The connected CRM is green with a Connected tag; the others stay connectable or disabled. The same for email and calendar. See Round 8 above.
3. Import panel, more minimal: Files, then Check (unmatched columns only, matched ones folded), then Rows, with one sticky footer. See Round 8 above.
4. Import panel width at 1024px: the clamp() rule did not visibly apply (still 397px). Confirm after a reload.
5. Google sign-in pop-up: test with real clicks.
6. Older items: Meetings and Events as simple lists; follow-up chips in ordinary threads.

## Round 12 asks (client, after a fresh run). Only item 1 is done; build the rest next, in this order
1. DONE: no Copy, Good or Bad bar anywhere in the setup thread. Answers to typed questions keep theirs.
2. Raya's avatar for each new turn. The thread has one avatar at the top, but later turns ("From your email, here is what I think you do…", "Reading your tools now.") read as new replies without one. Give each Raya turn that follows a user line or a finished step its own gutter avatar, the same way the all-set reply does it (`data-allset-avatar`, hung in the margin, onboarding-thread.css).
3. About card in Change mode (about-block.jsx and the about CSS in agent-blocks.css):
   - Make the option pills taller.
   - The selected pill gets a solid background plus a check icon (icon set, `check`), not just an outline.
   - Make the Company input larger, the same height as the pills or a little more.
   - Polish the section overall: spacing between the groups, clearer labels.
4. After "Looks right" or Save, don't collapse to the one-line header "Account executive at Northwind / 11 to 50 people…". Keep the details readable in the resolved card: the 2-column Role / Company / Team size / Industry layout, read-only, with "Saved. Change it any time in Settings" in the footer. Nobody should have to scroll back to see what was saved.
5. "Reading your tools now." step list (the `steps` block after connecting a CRM): once done, fold it into a disclosure like the agent-thinking pattern in normal threads ("Worked through 3 steps ›", see Shell.jsx Answer's worked-for row) instead of showing the 3 checked lines up front.

Then the earlier pick-up list (Round 11): CRM card keeps its list after connecting, the simpler import panel, the import panel width at 1024px, the Google pop-up test, plus Meetings and Events lists and follow-up chips in ordinary threads.

## Round 13: alignment of the chat after setup (commit above). VERIFY FIRST in the next session
The bug: after setup, asking something (e.g. the "Draft follow-ups" chip) renders Shell.jsx's Thread inside the onboarding thread. Its `.thread-col` is nested (margin 0 16px) and its answer has a name row ("Meeting Coordinator is on this"), so the avatar sat inside the column and the text started further right than the setup replies and the composer.
The fix (thread-shell.css, end of file):
- A nested `.thread-col` drops its margins and padding.
- Every `[data-thread-answer]` is one column, and the avatar of answers that aren't inline is absolutely placed in the margin (`inset-inline-end: calc(100% + gap)`).
NOT checked in the browser: the user was on the sign-in page. To check, finish setup, tap a suggestion, then measure:
- the composer, every `[data-answer-body]` and the setup cards should share left and right edges (450 and 1154 at the earlier window width);
- every `[data-answer-avatar]` and `[data-allset-avatar]` should sit at the same x (410);
- the name row ("Meeting Coordinator is on this · Switch") should start at the text edge.
Also check a normal thread ("Showcase: every answer") for answers with a "Worked for…" head.

## Round 14 asks (client), not started. Design direction, with my recommendation
1. Intro animation. After sign-in, the start should feel beautiful and alive. Start on the empty home-style page: Raya's character appears in the middle, says "Hi Ben 👋 I'm Raya" with a streaming effect, then moves into the thread's avatar position as the chat begins (a FLIP-style move from the centre to the gutter). Keep it short (about 1.2s), and show the line at once under reduced motion. The client said "like a carousel", so try it as a short sequence of 2 or 3 intro beats before the thread forms.
2. Merge the first look into one card. Today there are two cards: "Your week at a glance" (4 checked steps plus "Done in 5 seconds") and "What I found". Recommendation: one card. While it runs, show the steps. When done, the header reads "Your week at a glance · 5s", the steps fold into a "4 steps ›" disclosure (the same pattern as Round 12 item 5), and the body is the findings ($412k across 7 deals, 3 gone quiet, the Helix Health line). Remove the separate "Done in 5 seconds" footer.
3. Turns read as conversation. After the first look, "From your email, here is what I think you do…" starts Raya's second turn: give it its own gutter avatar and a little space, so it reads as Raya speaking again, not one long block (ties to Round 12 item 2).
The client was unsure ("I might be wrong also, it's up to you"), so treat this as a direction to shape, not a spec.

## Round 15 (8th session, 9 Dec 2026)
- Task 1 DONE: alignment fix b7e58b2 verified in the browser at 1440px. New user (Google path), setup finished, "Draft follow-ups" tapped: composer, every setup card and `[data-answer-body]` share 484 to 1188; every `[data-answer-avatar]` and `[data-allset-avatar]` sits at 444; the "Meeting Coordinator is on this" row starts at 484. Repeat user, "Pipeline review" thread: same edges. No code change needed.
- Task 2 DONE (8e43429): intro, merged first look, turns.
  - Intro: `OnboardingIntro` in onboarding-thread/index.jsx. Hero character centred, "Hi Ben 👋 I'm Raya" streams word by word (display size), then the character glides (WAAPI FLIP) to the head avatar; the thread mounts after. Only when `!ob.played && !ob.scan`; skipped under reduced motion. Test: set `onboardingThread = { step: 'scan', chatId }` in localStorage and reload.
  - First look: one card. `live` block takes `fold: true` and becomes `WorkLogBlock` ("4 steps", same as normal threads) once done; `found` block takes `bare: true`; card `titleMeta` gives "· 5s". "Done in 5 seconds" footer removed.
  - Turns: `PacedReply` starts a new group when a text follows a card or a user line; it renders with `[data-turn-avatar]` at the margin (x 444 at 1440px, same as the others).
- Task 3 DONE: About card. `AboutBlock` takes `readOnly` (saved: just the 2-column facts); the saved card is titled "About you" with the facts and the "Saved. Change it any time in Settings" footer. Change mode: pills `min-block-size: var(--space-8)`, picked = foreground fill + `check` icon, `[data-about-input]` 40px, groups `gap: var(--space-stack-md)`.
- Task 4 DONE: `steps` block takes `fold: true`; when all done it renders `WorkLogBlock` "Worked through N steps" (collapsed). Used by the `reading` item after a CRM connects.
- Task 5 DONE: CRM and email cards keep their list (`keptRows` in buildItems). Connected row first, `tone: 'success'` (green well) with the Connected tag; others `disabled` (dimmed, no button). Rows block now passes `data-tone` / `data-disabled` on each li. Team invite keeps its sub line. Email card verified by forcing `emailAuto: false`.
- Client, mid-session (9 Dec): reverted task 5 (abd3bc0). A connected CRM card is the green "HubSpot connected" header again, no dimmed list. First look keeps the 4-step timeline open (no fold) and drops the Helix Health line (809056e). Client asked about connecting several CRMs; my call: one CRM in setup (one system of record), more from Connectors.
- Task 6 DONE: import side panel simplified (`data-simple` in import-block.jsx): Files (Add link), Check (summary, unmatched pickers, "N columns matched · Edit"), Rows (tabs only with issues; Note column only with issues), sticky footer "N deals to import" + Import. Canvas width fix: `[data-ts-main] > [data-ts-canvas]` rule; at 1024px chat 452, panel 340. Tested: pdf rejected, empty file flagged, blank row skipped, odd stage fixed, 3 imported.
- Pushed (client asked, 9 Dec): remote `raya` = git@github.com:shyamgrdesign2-dot/Raya.git, branch `raya-chat-shell` pushed to both `main` and `raya-chat-shell`. `origin` untouched.
- Vercel: linked a NEW project `raya-onboarding-prototype` in team `team-design3` (CLI login tatvacare-design-team). Deploy BLOCKED: "commit author doesn't have access to this team" (TEAM_ACCESS_REQUIRED). An earlier attempt also reported `vite build exited with 1` remotely (local build passes; check the log in the Vercel inspector once unblocked). Needs the user: invite the commit email to the team, or import the GitHub repo in their own Vercel account. `vercel link` added `.env.local` (OIDC token, gitignored) and an `.env.local` line to `.gitignore` (left uncommitted).
- NOT done: task 7 (Google pop-up real-click test), task 8 (Meetings and Events lists, follow-up chips in ordinary threads), hosted end-to-end check of happy flows and import combinations.
- Known small bug seen: with "No CRM", the Start your pipeline card shows Google Workspace as "Recommended" even when it is already connected.
- Deploy: the user will connect the GitHub repo to Vercel themselves. Clean clone of `main` builds. Local Vercel link removed; the empty project `raya-onboarding-prototype` in team-design3 still exists (delete it only if the user asks).
- First visit signed out (store.jsx load): no saved state → `{ ...freshState('repeat'), session: null }`. Verified: fresh browser lands on Start free; Continue with Google pop-up (account picker, consent, Allow) → setup starts (task 7 covered); reload stays signed in; Repeat user → demo home.
- Vercel: `.vercelignore` now keeps `docs/frontend-foundation/` (foundations.tsx imports it raw). The user's redeploy of 0012f5e failed because it rebuilt the old commit; deploy `main` (latest).
- First look findings moved into the card footer (`footer.meta` with `[data-first-look-summary]`), under the open step timeline.
- First-time user: no Showcase thread (ensureShowcaseChat seeds only repeat users); Getting started is pinned at the top while setup is open (thread-shell.tsx isPinned); the sidebar footer "Getting started N of 5" button is removed (it showed setup twice). Existing new-user states seeded before this keep their showcase until Start fresh.
- Sign-in: Telegram logo exempt from the white logo filter (first-run.css), it was a blank white dot.
- Sign-in Start free tab: 'This browser has your account' note replaced by 'This is a prototype. Start free always begins a new setup.' (Auth.jsx ModernSignIn).
- Getting started no longer pinned (thread-shell.tsx isPinned): listed under Threads, no Pinned heading for a new user.
- PhoneStrip: linked users get the same folded "Raya on your phone" strip (folded by default when linked); "Open Raya in" quick links removed.
- Side chat beside an artifact: `.side-chat-thread .thread-col` gets inline-start padding for the margin avatar (it was clipped).
- Agent blocks page: #/ds/agent-blocks (also #/agent-blocks), agent-blocks-page.jsx. ASCII architecture + 25 blocks with notes, live render and JSON. Branch renamed raya-chat-shell → design; pushed to origin (mothivenkatesh/raya-app) design, raya (personal) design + main, rayatech01/raya-app design.
