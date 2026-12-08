# 02. Pages audit: Home, Agents, Automations

Slice: Home (`#/home`), the Notifications drawer, Agents with its tabs Agents / Jobs / Activity / Library (and Skills inside Library), the agent conversation (`#/team/sachin`), job settings (`#/agents/a/<id>/settings`), Automations (list, new, editor) and the Journeys pages that still open.
Status: planning only. Nothing under `src/` was changed. Extra captures made for this audit are in `docs/frontend-foundation/shots/extra-*.png`.
Copy rule applies to this document and every string it proposes: no em dashes.

---

## 1. Summary

The screens in this slice are not broken, they are under-designed. Each one was tuned in isolation (the source is full of dated "Mothi asked" comments), so the result is a set of locally reasonable pages that share no frame. Seven root causes explain almost everything the user reacted to:

1. **No page frame.** Home has no header at all, list pages use `PageHead hero` with a 16px regular title (`src/styles/devrev.css:31`), detail pages use a different 57px `topbar`, Automations hand-rolls its own `page-hero` (`src/pages/Automations.jsx:81`). There is no app top bar, so "where am I" and global actions live in a different place on every page.
2. **Tabs that shout.** Every tab row is 12px, semibold, UPPERCASE, green when selected (`src/styles.css:47-48`, `--tab-line-case: uppercase`, `--tab-line-text-on: var(--primary-text)`). It is the loudest type on the page, louder than the page title, which is why "AGENTS JOBS ACTIVITY LIBRARY" reads cheap.
3. **Grids that do not know how many items they hold.** `.team-grid` and `.action-card-grid` use `repeat(auto-fill, minmax(260px, 1fr))` (`src/styles.css:1121`, `src/styles/cards.css:2`). With 3 agents at 1440 the grid creates 4 tracks, fills 3, and the cards sit top-left with a 280px empty track to the right and ~500px of nothing below (`agents-1440.png`, user shot `5.png`).
4. **Nested navigation inside tabs.** Agents > Jobs adds a segmented row (All / Outbound / Inbound), then a second row of fchips plus another segmented control (`src/pages/Agents.jsx:109`, `:535-537`). Agents > Library adds a segmented Agents / Skills row (`:103`). That is three stacked selector rows before the first data row, each in a different visual style.
5. **No status language.** Agent state is a coloured dot on an avatar only (`src/components/Face.jsx` presence dot, `StateDot` in the Jobs "State" column, `src/pages/Agents.jsx:508`). The meaning lives in a tooltip. Automations use a different chip system (`CHIP_OF`, `src/pages/Automations.jsx:18`), the drawer uses another (`approval-feed-status`), Home uses a fourth (`read-chip`, `src/pages/Today.jsx:88`).
6. **Button weight is decided per card, not per page.** Agents' card Approve is a dark solid pill (user shot `1.png`), Automations has outline Review / Finish setup / ghost Open / Resume in one grid, the drawer has 21 equal-weight Reject / Approve buttons plus a lone green "Approve all 10 changes" floating on its own row (user shot `7.png`).
7. **A global floating "Ask Raya" pill** (`src/components/SideChat.jsx:75`, mounted in `src/App.jsx:394`) sits over content on every list page and covers card actions (`automations-1440.png`: it covers the second template's "Open"; `extra-automations_a1-1440.png`: it covers the canvas zoom controls).

The target: seven page archetypes on one frame (app top bar 48px, page header, one tab row, one toolbar row, content), sentence-case tabs in neutral ink, one status badge component (dot plus word), one primary button per view, cards only where a card is the object (agents, templates), tables for anything operational (jobs, automations, runs), and the Ask surface docked into the top bar instead of floating over content.

---

## 2. Current state (evidence)

### 2.0 Shared frame, as built

| Region | Where it is built | Values today | Evidence |
|---|---|---|---|
| App top bar | does not exist on desktop | phone only: hamburger, "Raya", search | `home-390.png` |
| Page header (list pages) | `PageHead hero` `src/components/PageHead.jsx:10-15` -> `.page-hero` | title `--fs-lead` 16px / regular / `--text-default` (`src/styles/devrev.css:31`), padding 12px 16px plus 1px bottom rule (`devrev.css:30`), overridden again in `src/styles/linear.css:59-62` and `src/styles.css:1530` | `agents-1440.png` header is 56px with a 16px title |
| Page header (detail pages) | `PageHead` without `hero` -> `.topbar` | `--bar-h: 57px` (`src/styles.css:57`) | `team_sachin-1440.png`, `extra-agent_settings-1440.png` |
| Tabs | `Tabs variant="line"` `src/components/ui.jsx:237` | 40px tall, 12px / 600 / uppercase, 24px gap, green text and 1px green underline when on | `agents-1440.png`, user shots `1.png` `3.png` |
| Second-level selector | `Segmented` `src/components/ui.jsx:331`, `.fchip` `src/styles.css:465,1413` | pill buttons 32px (40px on phone) | `agents_jobs-1440.png` |
| Body | `.page-body` | padding 16px 40px 24px (`src/styles/content-area.css:3`, `--ds-margin: 40px`), again `src/styles/linear.css:64` | |
| Floating ask | `AskPill` | 384px pill, fixed bottom centre, over content | every list capture |
| CSS cascade | `src/main.jsx:8-46` | `styles.css`, then `linear.css`, `devrev.css`, `light.css`, `palette.css`, `system.css`, `components.css`, ... `controls.css`, `borders.css`, `geometry.css`, `grid.css`: 14 global layers that re-set the same selectors (`.page-hero` is set in 5 files) | |
| Font | `--font: 'Plus Jakarta Sans'` (`src/styles.css`, `src/styles/light.css`) | body 14/20, caption 12/16, h1 20/28 | `index.html:7` preloads Plus Jakarta |

Capture caveat: the `*-390.png` captures look clipped on the right (`home-390.png`, `agents_jobs-390.png`, `extra-notifications_drawer-390.png`). Headless Chrome on macOS lays out at its minimum window width (around 500px) even when asked for 390, so the clipping is likely a capture artefact, not proof of overflow. Re-check phone layouts with device emulation before treating them as bugs. The 390 captures are still valid evidence for stacking order and density.

### 2.1 Home `#/home`

- Source: `Home` `src/pages/Workspace.jsx:138-163`, hero `ChatHero` `:107-133`, day chips `dayChips` `:88-96`, the day itself `YourDay` `src/pages/Today.jsx:23-98`.
- Purpose: the one daily page (decision in `docs/ia-home-2026-11-09.md:15-27`): ask, see what needs you, see today.
- Primary task: clear what waits on me (approvals and drafts), then act on today's top items.
- Anatomy today (user shot `6.png`, `home-1440.png`):
  1. Centred greeting "Good morning, Ben." `.home-hero h1` 20/28 (`src/styles.css:1277`), `padding-top: max(64px, 20vh)` (`src/styles.css:1835`): 180px of empty space above it at 900px tall.
  2. Big composer (`Composer big`), 110px tall, then the disclaimer line `home-fall`, then 2 starter pills ("Prep for next meeting", "Review 13 changes").
  3. "From your team 13" section: `SectionLabel` with a hairline rule and a ghost "Review all" that reads as plain text (`Today.jsx:46`). 3 list rows, each with a 24px agent face, title, 12px sentence in the agent's voice, and a bare number on the right with no label ("3", "10", "4").
  4. "Prioritized for you 3" with a `+`, and two ghost text buttons "Meetings" "Tasks" (`Today.jsx:70-73`). Rows carry 3 lines of 12px meta (`Today.jsx:87`), a priority chip, a checkbox for tasks or a blue dot for meetings, and the next meeting expands in place with participants and a Record switch (`Today.jsx:89-93`).
- Column: `.home-stack` max-width 760px (`src/styles.css:1287`), centred. At 1440 with the 240px sidebar this leaves about 244px empty on each side.

### 2.2 Notifications drawer (opened by the sidebar row or `#/for-review`)

- Source: `ApprovalsDrawer` `src/components/ReviewTable.jsx:80-137`, row `Change` `:19-54`, styles `src/styles/crm.css:302-311`.
- Purpose: decide on every change and email Raya proposed. Primary task: approve or reject fast, with evidence.
- Anatomy today (user shot `7.png`, `extra-notifications_drawer-390.png`): 640px drawer (`width: min(var(--s-160), 100vw)`), header with title 20/28 and a sentence ("13 waiting for you. Nothing changes until you approve."), ALL-CAPS tabs "NEEDS YOU • 13 / UPDATES • 2", then a right-aligned green "Approve all 10 changes" alone on a row (`:108`), then one bordered card per record with its own "Approve all 3" (`:114`), then per change: field label, old value, arrow, new value pill, pencil, quote, source line, and two equal outline buttons Reject / Approve (`:45-46`). Footer "Activity log" ghost.
- Measured: each change is about 120px tall; 10 changes plus 3 emails is about 1,700px of scroll for 13 decisions.
- Hard-coded light colours: `--gray-50`, `--white`, `--gray-200` (`crm.css:303-309`), not semantic tokens, so this drawer does not theme with the rest.
- Focus: `role="dialog" aria-modal` with `autoFocus` on Close, Esc handled by `onKeyDown` on the overlay (`:96`). No focus trap, no focus restore to the trigger.

### 2.3 Agents `#/agents` (tab Agents)

- Source: `Agents` `src/pages/Agents.jsx:79-129`, `Team` `:135-191`, card CSS `src/styles.css:1121-1127, 1307-1315`.
- Purpose: see the AI teammates you have, their state, and what each needs from you. Primary task: spot the agent that needs you and act (Approve, Connect), or open its chat.
- Anatomy today (user shots `1.png` `5.png`, `agents-1440.png`): header "Agents" 16px regular plus green "New job" split-looking button plus `⋯`; ALL-CAPS tabs; a grid of `mate-card`: 96px face (`:163`) with a presence dot, name 14/600, role or a "RevOps lead" badge, one clamped line, footer with at most one action and `⋯`.
- Problems visible: 96px avatars dominate a 267px card; 3 cards in a 4-track grid; the presence dot is the only state signal (white hollow, amber, green); the Approve button is a dark solid pill unlike every other button on the page; the "Ask Raya" pill floats in the empty area.

### 2.4 Agents > Jobs `#/agents/jobs`

- Source: `AgentTable` `src/pages/Agents.jsx:518-563`, columns `:503-512`.
- Anatomy (`agents_jobs-1440.png`): segmented All / Outbound / Inbound (`:109`), then search plus "My jobs" / "Shared" fchips plus a second segmented Needs me / Running / Paused / Drafts / All (`:535-537`), then a "2 rows" caption with a `⋯` on its own line, then the `DataTable`. The State column is a dot only (`:508`). The table stops at 1344px leaving a ragged right edge, and a rule line floats 80px below the last row.
- Three selector styles (segmented pill, fchip outline pill, segmented again) for what is one filter model: kind, scope, status.

### 2.5 Agents > Activity `#/agents/runs`

- Source: `Runs` `src/pages/Agents.jsx:325-372`.
- Route bug: the tab label is "Activity" but the route id is `runs` (`:51`). `#/agents/activity` silently renders the Agents tab (`agents_activity-1440.png` shows the Agents grid, not Activity). The capture set therefore has no real Activity shot; `extra-agents_runs-1440.png` is the real one.
- Concept clash: `docs/ia-agents-automations-2026-11-10.md` section 2 says every run lands in `#/activity`, but `#/activity` is the approvals decision log (`ActivityPage`, `src/components/ReviewTable.jsx:140`) and runs live here. The drawer footer "Activity log" goes to the other one. Two pages are called Activity.
- Data clash: Activity shows "No runs yet" while Home says Outbound Prospector drafted 3 emails and Forecast Analyst flagged 4 deals. The empty state (`Empty`, `src/components/ui.jsx:391`) draws a dashed ghost card, which reads like a loading skeleton.

### 2.6 Agents > Library `#/agents/marketplace` (Agents and Skills)

- Source: `Explore` `src/pages/Agents.jsx:241-321`, `Roster` `:387-414`, skills `Library` in `src/pages/Skills.jsx:89-147`. `#/skills` redirects here (`extra-skills-1440.png`).
- Anatomy (`extra-agents_library-1440.png`): segmented Agents / Skills; full-width "Describe a job" field with an "All jobs" scope; 64px gap; "Lead agents" (2 wide cards) ; rule; "Specialists" with a "Find an agent" button that links to the page it is on; 10 specialist tiles in 3 columns; "From how you work" suggestions; "Recommended for you"; "Browse jobs by goal".
- Skills (`agents_skills-1440.png`): an explanatory sentence ("Skills are jobs Raya knows how to do, like ..."), "23 skills" caption, a filter icon, search, a second creation CTA "New skill" beside the header's "New job", then 3 equal columns of text cards, each repeating "From Raya" and a usage line.

### 2.7 Agent conversation `#/team/sachin`

- Source: `TeammateChat` / `Thread` `src/pages/AgentChat.jsx:57-330`, approval card `OutboundApproval` markup `src/components/OutboundRun.jsx:236-283`.
- Purpose: talk to one agent and decide on its work. Primary task: review the batch it prepared, then approve or fix.
- Anatomy (`team_sachin-1440.png`): topbar with back, 28px face, name, "Settings" outline button, "3 waiting" text, a monitor icon (side panel), `⋯`. Thread column 720px. Approval card: title, key/value box (To, From, Subject, Held, Email), "Why this email" with a "Low confidence" chip, "Next: Fix first ..." line, a collapsible "How Raya got here", a pager row (prev, next, "1 of 3", "0 / 50 sent today" underlined, "Send test to me" underlined, "Remove" underlined), an action row (Skip outline, Edit outline, Approve green), then two warning lines.
- Contradiction: the card says "approving sends nothing" and "3 of 3 held" yet Approve is the enabled green primary (`OutboundRun.jsx:274`, `blocked` is false for send-check holds). The real next step, "Add Aisha's email", is not a button.
- Eight actions on one card (prev, next, sent-today link, send test, remove, skip, edit, approve).

### 2.8 Job settings `#/agents/a/<id>/settings`

- Source: `AgentDetail` `src/pages/Agents.jsx:652-741`. Tabs Overview / Steps / Runs / Settings with `kpis`, several `card` blocks and `h4.sub` headings. A missing id renders "Job not found" with the same ghost card (`extra-agent_settings-1440.png`).

### 2.9 Automations `#/automations`

- Source: `AutomationList` `src/pages/Automations.jsx:56-125`, `ActionCard` `src/components/Cards.jsx:15-24`, `AutoStart` `src/components/AutoStart.jsx:33-38`, section tabs `src/components/SectionTabs.jsx:12`.
- Purpose: see every automation's health and fix what needs you. Primary task: find the ones that "Need you" and finish or review them.
- Anatomy (`automations-1440.png`): header "Automations" with a summary line "6 running · 2 drafts · 4 changes to review" (the only list page with a subtitle), green "New automation" menu, `⋯` holding Pause all; ALL-CAPS tabs AUTOMATIONS / SIGNALS; "Your automations 9" section of `ActionCard`s in 4 columns; then "Templates" with a second ALL-CAPS tab row "ALL • 10 / AFTER MEETINGS • 2 / DEAL RISK • 2 ..." right-aligned on the same line as the heading; template cards.
- 9 automations as cards: each repeats trigger icon, trigger type, last run, name (up to 2 lines), trigger sentence, a state chip, an action button and `⋯`. Card heights differ (2-line names), so footers misalign across a row. Action buttons vary per card: "Review", "Finish setup", "Open" (ghost), "Resume" (with icon).

### 2.10 Automation editor `#/automations/a1` and New `#/automations/new`

- Source: `Editor` `src/pages/Automations.jsx:319-404`, `NewAutomation` `:142-221`.
- Editor (`extra-automations_a1-1440.png`): breadcrumb header with a green "Live v3, draft" chip, a version select, green "Test draft", `⋯`; ALL-CAPS tabs STEPS / TEST / RUNS • 8 / SETTINGS / VERSIONS with a truncated cost sentence on the same row ("About 9 credits a run. When a meeting ends with an exter..."); React Flow canvas in a bordered box with its first node 240px below the top edge; right inspector 340px.
- New: a full page with breadcrumb, H1 "What should happen on its own?", textarea, idea cards in groups, and a right "How it works" aside. It is one textarea and a preview: a page-sized container for a dialog-sized task.

### 2.11 Journeys

- `#/journeys` redirects to Automations (`src/App.jsx:204`). `JourneyList` `src/pages/Journeys.jsx:77-146` still renders KPI tiles, journey cards and a run table with a Tabs row whose labels carry counts in parentheses ("Open (3)"). `PlayPage` tabs Companies / People / Instructions (`:184`). Out of the main path, but it must land on the same archetypes.

---

## 3. Problems, ranked

Severity: S1 the user named it or it blocks the task, S2 makes the product feel cheap or slow, S3 polish and consistency.

| # | Sev | Problem | Why it hurts | Evidence |
|---|---|---|---|---|
| P1 | S1 | No shared page frame: Home has no header, list and detail headers differ, no app top bar | Every page re-teaches the layout; global actions (search, notifications, ask) move around; the page title (16px regular) is weaker than its own tabs | `PageHead.jsx:10-21`, `devrev.css:31`, `Workspace.jsx:149`, `Automations.jsx:81` |
| P2 | S1 | Agents grid floats in empty space | 3 cards in a 4-track `auto-fill` grid, ~65% of the viewport empty; reads unfinished | `styles.css:1121`, `agents-1440.png`, shot `5.png` |
| P3 | S1 | ALL-CAPS green tabs | Caps at 12px are slow to read and louder than the title; green text competes with green primary buttons; counts rendered as "• 13" look like list bullets | `styles.css:47-48`, `controls.css:19-24`, shots `1.png` `7.png` |
| P4 | S1 | Stacked selector rows inside tabs (Jobs: 3 rows; Library: segmented above content) | Three control styles for one filter model; the first data row starts 220px below the tabs | `Agents.jsx:103,109,535-537`, `agents_jobs-1440.png` |
| P5 | S1 | State is colour only | A hollow, amber or green dot with meaning in a tooltip fails WCAG 1.4.1 and forces hover to learn state; four different chip systems in one slice | `Agents.jsx:163,508`, `Automations.jsx:18`, `Today.jsx:88`, `ReviewTable.jsx:48` |
| P6 | S1 | Notifications drawer is long and flat | 21 equal buttons, ~120px per decision, a lone primary on its own row; no keyboard flow for a task done dozens of times a day | `ReviewTable.jsx:45-46,108,114`, shot `7.png` |
| P7 | S2 | Floating Ask pill covers content and controls | Blocks card actions and canvas controls; duplicates the composer on Home and Chat | `SideChat.jsx:75`, `App.jsx:394`, `automations-1440.png`, `extra-automations_a1-1440.png` |
| P8 | S2 | Home wastes the first screen | 180px top padding, a 110px composer, disclaimer, chips: the first decision row starts at y=380 at 1440x900; 244px voids left and right | `styles.css:1835,1287`, `home-1440.png` |
| P9 | S2 | Button weights decided per card | Dark pill Approve on Agents, outline Review vs ghost Open on Automations, green Approve all on the drawer: no single rule for primary | shots `1.png` `7.png`, `Automations.jsx:75-77` |
| P10 | S2 | Automations as 9 cards | Operational objects (state, trigger, last run, runs, owner) shown as cards: no sort, no scan, misaligned footers, 4 different action labels | `Automations.jsx:102-108`, `automations-1440.png` |
| P11 | S2 | Approval card contradicts itself | Approve is the enabled primary while the card says approving sends nothing; the real fix is not a button | `OutboundRun.jsx:274`, `team_sachin-1440.png` |
| P12 | S2 | Two pages called Activity, and the Activity tab route is `runs` | `#/agents/activity` silently shows the Agents tab; the drawer's "Activity log" opens a different page | `Agents.jsx:51`, `ReviewTable.jsx:133,140`, `agents_activity-1440.png` |
| P13 | S2 | Over-explaining copy | "Skills are jobs Raya knows how to do ...", "Raya can make mistakes ...", "Turn on makes a draft ...", "What your agents and connected tools did. Nothing to decide here." The user asked for UX that does not over-explain | `agents_skills-1440.png`, `AutoStart.jsx:36`, `ReviewTable.jsx:99` |
| P14 | S3 | Empty states look like skeletons | The dashed ghost card in `Empty` reads as loading; "No runs yet" offers "Explore jobs" which goes to the Library | `ui.jsx:391-397`, `extra-agents_runs-1440.png` |
| P15 | S3 | Library internal voids and self-links | 64px gap under the search, "Find an agent" links to the page it is on, 4 different card styles (lead, specialist tile, suggestion, rec) on one tab | `Agents.jsx:259-321,387-414`, `extra-agents_library-1440.png` |
| P16 | S3 | Editor canvas starts low and summary truncates | First node 240px from the top; cost sentence cut on the tab row | `extra-automations_a1-1440.png`, `Automations.jsx:372` |
| P17 | S3 | Drawer is not themed and has no focus trap | Raw `--gray-*` and `--white`; focus can tab behind the overlay; no restore | `crm.css:303-309`, `ReviewTable.jsx:96-101` |
| P18 | S3 | Avatars too large and too varied | 96px on Agents cards, 56px lead cards, 40px specialist tiles, 32px rows, 28px chat, 24px Home: six sizes in one slice | `Agents.jsx:163,397,410`, `AgentChat.jsx` header |

---

## 4. Page archetypes

Seven archetypes plus two overlays cover every screen in this slice (and, by design, the rest of the app). Each archetype fixes the regions, their heights, who scrolls, and what is allowed in each region. Values assume a 4px grid; where the foundations doc (01) names a different token, the token wins and the pixel value here is the intent.

### 4.0 The frame every archetype sits in

```
+---------+----------------------------------------------------------------+
| SIDEBAR | APP TOP BAR  48px  sticky                                       |
| 240 /   | [breadcrumb: Agents / Jobs]      [Search  ⌘K] [Ask ⌘J] [Bell 15]|
| 56      +----------------------------------------------------------------+
|         | PAGE HEADER  pt 20  pb 12                                       |
|         | Title 20/28 600   [secondary] [Primary  N]  [⋯]                 |
|         | Subtitle 13/20 muted, optional, a fact never an instruction     |
|         +----------------------------------------------------------------+
|         | TABS  40px  sentence case, 1px rule under the row               |
|         +----------------------------------------------------------------+
|         | TOOLBAR  48px  [Search /] [Filter chips] ....... [View] [Sort]  |
|         | APPLIED FILTERS  32px, only when a filter is set                |
|         +----------------------------------------------------------------+
|         | CONTENT  gutter 24 (16 under 768), section gap 32, max per type |
+---------+----------------------------------------------------------------+
```

Decisions for the frame:

- **App top bar, 48px, on every page including Home.** Left: breadcrumb (14/20, 500 for the current crumb, muted for parents; one crumb on top-level pages). Right: Search trigger (`⌘K`, existing `GlobalSearch`), Ask trigger (`⌘J`, opens the existing `SideChat` as a right sheet), Notifications bell with count (opens the drawer). The bell moves here from the sidebar row (`NotificationsRow`, `ReviewTable.jsx:67`) so it is reachable with the sidebar collapsed; the sidebar keeps a row only if the sidebar slice decides so.
- **The floating `AskPill` is removed.** Ask lives in the top bar on every page, and as the composer on Home and in conversations.
- **Page header:** title 20/28 semibold Manrope, never 16 regular. Max 2 visible buttons plus `⋯` (godbook page-anatomy section 3). Exactly one `default` (primary) button per view; it carries the `N` shortcut. Subtitle only when it is a live fact ("6 running, 2 drafts").
- **Tabs:** one row, directly under the header, never nested. Sentence case, 14/20, weight 500, `--muted-foreground` at rest, `--foreground` when selected with a 2px `--foreground` underline (not green). Count as a neutral badge in Geist Mono 12/16 (`tabular-nums`), shown on every tab including 0 (godbook section 4).
- **Toolbar:** one row. Search on the left (max 320px, `/` focuses it), then filter chips (shadcn `ToggleGroup` for 2 to 5 options of one field, a `Filters` popover once there are 2 or more fields), view switch and sort on the right. No helper sentences.
- **Scroll owner:** the content region scrolls; top bar, header, tabs and toolbar stay put (sticky inside the main column). A table's header row is sticky. Pages never scroll as a whole under 640px tall or wide: then the whole column scrolls.
- **Gutter and rhythm:** 24px side gutter at 1024 and up, 20px at 768 to 1023, 16px below 768. Section gap 32px. Gap between a section header and its content 12px. Card padding 16px. Grid gap 12px. These replace `--ds-margin: 40px` (`styles.css`) which is what makes list pages feel airy and the cards feel small.

### 4.1 Archetype A: Dashboard (Home)

Fixed: top bar, page header. Scroll: content. Two columns at 1280 and up: main `minmax(0, 1fr)` capped at 760px plus a 320px rail, gap 32px, the pair centred in the column. Below 1280 the rail drops under the main column. Sections are labelled lists (`SectionHeader` + `ListCard`), never KPI tiles unless a tile changes a decision.

### 4.2 Archetype B: Collection grid (agents, templates, library)

For objects that have a face or a preview, where the user picks one. Fixed: frame through toolbar. Grid: `grid-template-columns: repeat(auto-fill, minmax(300px, 1fr))` only when the collection is open-ended (library, templates). For a small owned collection (hired agents, 1 to 12) use a fixed column count by container width: 1 column under 640, 2 at 640 to 1199, 3 at 1200 and up, and finish the grid with an "Add" ghost tile so the last row is never ragged. Cards share one anatomy (4.10) and pin their footer to the bottom.

### 4.3 Archetype C: Collection table (jobs, automations, runs, activity)

For operational objects with state. Frame plus toolbar plus applied-filter bar, then a full-bleed table inside the content gutter, sticky header, row height 44px (comfortable) or 36px (compact density), first column = object name with its icon or avatar, a `StatusBadge` column, mono numerals right-aligned. Row click opens the record (page or drawer); row actions in a trailing `⋯`. Bulk bar replaces the toolbar while rows are selected. Phone: rows render as 2-line list rows (name and status on line 1, secondary facts on line 2).

### 4.4 Archetype D: Record detail (job settings, journey, automation runs/settings tabs)

Top bar with breadcrumb back to the collection (keeps its tab and filters), header with avatar or icon, name, `StatusBadge`, primary and `⋯`; tabs; content as titled sections in a 760px reading column, or a 2-column `1fr 320px` with a facts rail at 1280 and up.

### 4.5 Archetype E: Conversation (agent chat, team thread, `#/chat/<id>`)

Top bar, a compact header (back, 28px avatar, name 15/22 600, status badge; right: "3 waiting" as a tonal badge-button, side-panel toggle, `⋯`). Thread column max 720px centred, messages 14/22, cards inside the thread use the Inline decision card (4.11). Composer docked at the bottom of the column, 56px collapsed, grows to 200px. Optional right side panel 360px (existing `SidePanel`), pushes the thread instead of covering it at 1280 and up, overlays below.

### 4.6 Archetype F: Builder (automation editor)

Top bar with breadcrumb, header (name editable inline, status badge, version select, primary), tabs row with the cost fact as a right-aligned mono badge ("9 cr / run"), then a 3-pane body: canvas `1fr`, inspector 360px, both full height, no outer border box. Canvas fits its nodes on open (`fitView` with 48px padding).

### 4.7 Archetype G: Settings / form page

Out of this slice except the job Settings tab: titled form sections in a 640px column, label left 200px at 1024 and up, sticky save bar when dirty.

### 4.8 Overlay: Drawer (Notifications, template detail, run detail)

shadcn `Sheet` from the right. Widths: 480px (decision queues), 560px (record peek), 100vw under 640. Header 56px (title 16/24 600, count badge, close), optional tabs, scrollable body, sticky footer for the drawer's one primary. Focus trap, Esc closes the top layer only, focus returns to the trigger.

### 4.9 Overlay: Dialog (New automation, confirm, rename)

shadcn `Dialog`, 560px default, 720px for "Describe it". Body scrolls, footer sticky.

### Assignment

| Screen | Route | Archetype |
|---|---|---|
| Home | `#/home` | A Dashboard |
| Notifications | bell, `#/for-review` | Drawer 480 |
| Agents | `#/agents` | B Collection grid (owned, fixed columns) |
| Jobs | `#/agents/jobs` | C Collection table |
| Activity (runs) | `#/agents/activity` (new id, `runs` kept as alias) | C Collection table, grouped by day |
| Library | `#/agents/library` (alias `marketplace`) | B Collection grid (open-ended) |
| Skills | `#/agents/skills` | B Collection grid, or C when the user picks table view |
| Skill page | `#/skills/<id>` | D Record detail |
| Agent conversation | `#/team/<id>` | E Conversation |
| Job settings | `#/agents/a/<id>/settings` | D Record detail |
| Automations | `#/automations` | C Collection table |
| Templates | `#/automations/templates` | B Collection grid |
| New automation | `#/automations/new` | Dialog 720 over the Automations table |
| Automation editor | `#/automations/<id>` | F Builder |
| Journey | `#/journeys/<id>` | D Record detail |
| Decision log | `#/activity` | C Collection table, renamed "Decisions" |

---

## 5. Target spec, screen by screen

Shared values used below (intent, to be mapped onto the foundation tokens):

| Thing | Value |
|---|---|
| UI font | Manrope, 400 / 500 / 600 / 700, `font-feature-settings: "cv11"` off, `tabular-nums` only on numeric cells |
| Mono | Geist Mono 400 / 500 for counts, money, dates in tables, credits, keyboard hints |
| Type in this slice | page title 20/28 600; section header 14/20 600; card title 14/20 600; body 14/20 400; meta 13/18 400 muted; caption 12/16 500 |
| Buttons | sm 28px, md 32px (default), lg 36px (composer send, drawer footer). Radius 8px. `default` (primary) once per view; `outline` for secondary; `ghost` for tertiary and toolbar; `link` never used for actions in a row |
| Status badge | 22px tall, radius 6px, 12/16 500, 6px dot plus word. Tones: `attention` amber, `running` green, `working` blue with 1.6s pulse, `paused` neutral hollow dot, `draft` neutral dashed border, `error` red |
| Avatars | 3 sizes only: 24 (rows), 32 (cards, chat header), 48 (record header). The 96px face goes |
| Card | radius 12px, 1px `--border`, `--card` background, padding 16px, hover border `--border-strong` and translateY(-1px) 120ms, no shadow at rest |
| Motion | 120ms hover and press, 180ms drawer and sheet enter (ease-out), 140ms exit, row removal 160ms height collapse; `prefers-reduced-motion` turns movement into opacity |

### 5.1 Home

Primary task: clear what waits on me, then act on today.

Decisions:

1. Home gets the frame: top bar (crumb "Home"), page header with greeting as the title, "Good morning, Ben" (no full stop), and the date as subtitle in mono-free text, "Monday, 7 December". No centred hero, no 20vh top padding.
2. The composer becomes a single-line `AskBar` (48px, grows on focus to 120px) at the top of the main column, placeholder "Ask Raya or type / for a command", mode select and mic inside. The disclaimer line moves into the composer's focus state as 12px muted text, not always visible.
3. The 2 starter pills go. "Review 13 changes" is redundant with the Needs you section; "Prep for next meeting" moves to the Next meeting rail card as its primary.
4. Main column, in this order:
   - **Needs you** (`SectionHeader` with count badge, right action `Review all` as `ghost` sm with `R` hint). Rows: 24px avatar or app logo, title 14/20 500 ("Outbound Prospector: 3 emails to approve"), meta 13/18 one line ("NY AI Startup CTOs. 1 has no email on file."), trailing `StatusBadge attention` with the count ("3 to approve"), then a chevron. The bare numbers go.
   - **Today** (meetings and tasks merged as now, `workItems`). Rows 2 lines max: title, then "Limon Industries, New logo. Due 2 Dec" with the late date in `--destructive`. Priority as a 3-level badge (Urgent red, High amber, Normal not shown). Task checkbox leading; meetings lead with a 24px time block in mono ("16:00"). Max 8 rows then "Show all 12".
   - The Record switch and participants leave the list row.
5. Rail (320px, 1280 and up):
   - **Next meeting** card: time in mono, title, company, 2 to 3 participant avatars with names, a `Switch` "Record", primary button "Prep brief" (this is the page's primary when a meeting is within 2 hours; otherwise the page has no primary, which is correct for a dashboard).
   - **Agents at work**: up to 5 rows (24px avatar, name, `StatusBadge`), "All agents" link-row to `#/agents`.
6. New workspace (`state.stage === 'new'`): keep `Build` / `GettingStarted` as today, but inside the same frame.

Wireframe, 1440:

```
TOP BAR  Home                                   [Search ⌘K] [Ask ⌘J] [Bell 15]
HEADER   Good morning, Ben                        
         Monday, 7 December
CONTENT  +--------------------------------------------+  +-------------------------+
         | (o) Ask Raya or type / for a command   [Agent v][mic] | | NEXT MEETING  16:00  |
         +--------------------------------------------+  | Acme security review    |
                                                          | Acme Corp, Negotiation  |
         Needs you  [13]                 [Review all R]   | (R)(P) Ron, Priya       |
         +--------------------------------------------+   | Record  [on]            |
         | (av) Outbound Prospector: 3 emails   [3 to approve] > | [  Prep brief  ]  |
         |      NY AI Startup CTOs. 1 has no email.   |   +-------------------------+
         | (sf) Record changes                [10 to review] >  | AGENTS AT WORK        |
         |      1 has no quote behind it.             |   | (av) Forecast  [Running]|
         | (av) Forecast Analyst          [4 at risk] >  | (av) Outbound  [Needs you]|
         |      4 deals at risk, $2.3M                |   | (av) Inbound   [Paused] |
         +--------------------------------------------+   | All agents >            |
                                                          +-------------------------+
         Today  [3]                      [+ Task] [Tasks] [Meetings]
         +--------------------------------------------+
         | [ ] Call Lena about the cancelled review  [Urgent] |
         |     Limon Industries. Due 2 Dec (red)      |
         | [ ] Send security pack                    [High]   |
         | 16:00 Acme security review prep           [High]   |
         +--------------------------------------------+
```

Spacing: header to AskBar 16px, AskBar to first section 32px, section to section 32px, row padding 12px 16px, row gap 0 with 1px dividers inside one `ListCard`.

Phone: AskBar full width, Needs you, Next meeting card, Today, Agents at work. No horizontal chips.

Keyboard: `/` focuses AskBar, `J`/`K` move through Needs you and Today rows, `Enter` opens, `X` toggles a task done (with Undo toast 6s), `R` opens the drawer on Needs you.

### 5.2 Notifications drawer

Primary task: decide each proposed change with evidence, fast, many times a day.

Decisions:

1. `Sheet` 480px (was 640), semantic tokens only. Header 56px: "Notifications" 16/24 600 plus close. The sentence under the title goes.
2. Tabs: "Needs you 13" and "Updates 2", sentence case, neutral underline (shared `PageTabs` in drawer size: 36px).
3. Body groups by record, as today, but each group is a borderless section with a 32px header row: record icon and name (link, 14/20 600), right side "Approve 3" as `ghost` sm. No card box around each group; groups are separated by 16px and a 1px divider.
4. One change = one `ApprovalRow`, about 64px:
   - Line 1: field label 13/18 muted, then old value (muted, strikethrough off), arrow icon 14px, new value in a 22px neutral pill 13/18 500. Pencil appears on row hover or focus.
   - Line 2: the quote, 13/18, clamped to 1 line, then source "Maya Reeves, email, 14h" in 12/16 muted mono for the time. Click expands the quote.
   - Trailing actions, vertically centred: icon buttons 28px, Reject (ghost, `X` icon) and Approve (`outline` with check icon, turns to the brand tone on hover). Tooltips "Reject  R" and "Approve  A".
5. Footer sticky 64px: left "Activity" ghost link (renamed target, see P12), right primary "Approve all 10". The lone top-of-list "Approve all 10 changes" row goes.
6. Approving animates the row out (160ms collapse) and shows a toast "Approved Close date for Northstar Bio. Undo" for 6s. Rejecting does the same.
7. Emails group ("Emails to send") uses the same row: line 1 "To aisha@... " plus subject; line 2 held reason in `--warning-foreground` if held; Approve disabled with the reason as tooltip when held.
8. Keyboard: `J`/`K` move the focused row (roving tabindex), `A` approve, `R` reject, `E` edit value, `Enter` expand quote, `⌘Enter` approve all (confirm dialog with the count), `Esc` close. Focus trapped, restored to the bell.

Wireframe:

```
+------------------------------------------------+
| Notifications                               [x] |
| Needs you 13    Updates 2                       |
|------------------------------------------------|
| [doc] Limon Industries                          |
|  Next step  Re-engage Lena -> [Board decision..]|  [x] [v]
|  "The board meets on the 4th..." Lena M, 8h     |
|------------------------------------------------|
| [deal] Northstar Bio, Pilot          Approve 3  |
|  Next step  Agree pilot... -> [Send pricing..]  |  [x] [v]
|  "Please send pricing for the full rollout." 14h|
|  Close date  Dec 24, 2026 -> [Jan 7, 2027]      |  [x] [v]
|  "Procurement needs until 7 Jan."  14h          |
|  Stage  Evaluation -> [Proposal]                |  [x] [v]
|------------------------------------------------|
| Activity                    [ Approve all 10  ] |
+------------------------------------------------+
```

Estimated length: 13 decisions in about 900px instead of 1,700px.

### 5.3 Agents (tab Agents)

Primary task: see which agent needs me and act; open an agent.

Decisions:

1. Header: "Agents", primary "New job" (`N`), `⋯` (New team thread, Threads). The split-looking chevron stays as a `DropdownMenu` trigger but the button reads as one control.
2. Tabs: Agents 3 · Jobs 2 · Activity 12 · Skills 23 · Library. Library and Skills become sibling tabs; the nested Agents / Skills segmented row (`Agents.jsx:103`) goes.
3. No toolbar on this tab while the team is 8 or fewer agents. Above 8, a search and a state filter (All, Needs you, Working, Paused).
4. Content at 1280 and up: 2 columns, main `1fr` plus 320px rail "Recent activity" (last 6 runs across agents from `Runs`, each a 2-line row, "All activity" to the Activity tab). This is real information that fills the void, not decoration. Below 1280 the rail moves under the grid.
5. Grid in the main column: fixed columns by container width (1 under 640, 2 from 640, 3 from 1200 of the main column), gap 12px, with a final dashed "Add an agent" tile (opens Library) so the row is complete.
6. `AgentCard` (replaces `mate-card`):
   - Row 1: 32px avatar (the Face art, no presence dot), name 14/20 600, role 13/18 muted, `⋯` top right.
   - Row 2: `StatusBadge` ("Needs you", "Working", "Idle", "Paused") plus a lead badge if any ("RevOps lead", neutral outline).
   - Row 3: the latest line, 13/20, clamp 2, `--muted-foreground`. Min-height 40px so cards align.
   - Footer pinned to the bottom, 32px: the one action as `outline` sm ("Approve 3", "Connect Gmail"); when there is no action, the footer shows "Last run 2h ago" in 12/16 muted with the time in mono. Whole card is the link to the chat (`Enter`), the action stops propagation.
   - Card height about 168px (was 268px).

Wireframe, 1440 (main column about 830px, so 2 card columns of about 409px):

```
HEADER  Agents                                         [ New job v ] [⋯]
TABS    Agents 3   Jobs 2   Activity 12   Skills 23   Library
CONTENT
 +-------------------------------+ +-------------------------------+   RECENT ACTIVITY
 | (av) Outbound Prospector   ⋯  | | (av) Forecast Analyst      ⋯  |   (av) Weekly Forecast
 |      SDR                       | |      RevOps                    |        4 deals at risk  2h
 | [* Needs you]                  | | [* Idle] [RevOps lead]         |   (av) NY AI Startup CTOs
 | Needs your approval on 3       | | Weekly Forecast, every Monday  |        3 drafts ready   3h
 | drafts.                        | |                                |   ...
 | [ Approve 3 ]                  | | Last run Mon 09:00             |   All activity >
 +-------------------------------+ +-------------------------------+
 +-------------------------------+ +- - - - - - - - - - - - - - - -+
 | (av) Inbound Responder     ⋯  | |  +  Add an agent               |
 |      Inbound SDR               | |     From the library           |
 | [* Working]                    | |                                |
 | Demo request responder         | |                                |
 | Last run 14:05                 | |                                |
 +-------------------------------+ +- - - - - - - - - - - - - - - -+
```

Phone: 1 column, cards 148px tall, rail below.

### 5.4 Agents > Jobs

Primary task: find a job and change its state (pause, resume, open settings).

Decisions:

1. One toolbar row: search (`/`), `ToggleGroup` status chips "Needs me 1 · Running 1 · Paused 1 · Drafts 0 · All" (single select, default per role as today, `Agents.jsx:525`), then a `Filters` popover holding Kind (All, Outbound, Inbound, Library) and Owner (Me, Shared, Anyone). The kind segmented row and the My jobs / Shared fchips go. Applied filters show as removable chips on the 32px applied bar ("Kind: Outbound", "Owner: Shared").
2. The "2 rows" caption and its separate `⋯` go; the row count shows in the tab badge, column settings and export move to a toolbar icon button "Table settings".
3. Columns: Job (avatar 24 + job name 14/20 500 + agent 12/16 muted), State (`StatusBadge` with word), Trigger (13/18), Owner (avatar + name), Runs (mono, right), Created (mono date "7 Nov 2026"), `⋯`. Table fills the content width; no ragged right edge.
4. Bulk: the toolbar turns into "2 selected  [Pause] [Resume] [Delete]  [Clear]".
5. The outbound `DemoEntry` card above the table (`Agents.jsx:65-77`) goes: "Run it in chat" lives in the New job menu.

### 5.5 Agents > Activity

Primary task: check what agents did, open a run.

Decisions:

1. Route id becomes `activity`; `runs` is kept as an alias in the router so old links work. `#/activity` (the decision log) is renamed "Decisions" in its title and in the drawer footer, so only one page is called Activity.
2. Toolbar: search, Agent filter (`Select` with counts, as today's menu), date range (Today, 7 days, 30 days, All; default 7 days).
3. Table grouped by day with sticky day headers ("Today", "Yesterday", "Mon 30 Nov"): time (mono 13), agent avatar plus job, result headline (clamp 1), credits (mono, right, "1 cr"), chevron. Hand-offs show "From Chief of Staff to Renewals Manager" in the job cell.
4. Empty: plain `EmptyState` (icon 20px, title "No runs in the last 7 days", one action "Show all time"), no ghost skeleton card. If Home reports agent work, the seed must give those agents runs, otherwise this page contradicts Home (raise with data owner).

### 5.6 Agents > Skills and Library

Skills (primary task: find a skill and run it, or create one):

1. Toolbar: search, Source filter (All, From Raya, Yours), Used this week toggle, view switch Grid / Table. "New skill" becomes a toolbar `outline` button, the header keeps "New job" as the page primary. When Skills is the active tab, the header primary switches to "New skill" instead (one primary per view).
2. Explanatory sentence goes. A first-visit `HoverCard` on the tab label can explain "Skills" once.
3. Skill card: title 14/20 600, description 13/20 clamp 2, footer "Used 2 this week" in 12/16 mono-number on the left only when used, `Run` ghost sm on hover and focus. "From Raya" goes (it is true of 22 of 23); a user-made skill shows a neutral "Yours" badge.
4. Grid `repeat(auto-fill, minmax(300px, 1fr))`, gap 12.

Library (primary task: add an agent or a job):

1. One search field with the goal scope inside (as today) at the toolbar position; no 64px gap under it.
2. Sections in this order, each with a `SectionHeader`: Recommended for you (4 cards), Lead agents (2 cards), Specialists (tiles), Browse by goal (chips with counts). "Find an agent" that links to the same page goes. "From how you work" merges into Recommended.
3. One card anatomy for all agent and job items (`AgentCard` in catalogue mode: avatar 32, name, role, 1-line benefit, "Add" `outline` sm or "On your team" badge). Lead cards are the same card with the lead badge, not a wider variant.
4. Template detail stays a right drawer (`TemplateModal` becomes `Sheet` 560).

### 5.7 Agent conversation

Primary task: review what the agent prepared and decide.

Decisions:

1. Header (Conversation archetype): back, 28px avatar, name 15/22 600, `StatusBadge`; right: "3 waiting" as a tonal `attention` badge-button that scrolls to and focuses the card (`toApproval`, `AgentChat.jsx:153-158`), side panel toggle (icon, tooltip "Jobs and settings"), `⋯`. The separate "Settings" outline button goes into the side panel and `⋯`.
2. `InlineDecisionCard` for the email batch:
   - Header row: "Send 3 emails" 14/20 600, pager inline "‹ 1 of 3 ›" (mono numbers), and a confidence `StatusBadge` ("Low confidence", amber) on the right.
   - Body: `KeyValue` grid with 72px label column, 13/20 values; the email body clamped to 4 lines with "Show all".
   - "Why this email" collapsed by default into one line with the confidence reason; "How Raya got here" stays collapsible inside it.
   - Footer: left `ghost` Skip and a `⋯` holding "Send test to me", "Remove from batch", "Daily limit 0 of 50"; right `outline` Edit and the primary.
   - When every email is held, the primary becomes the fix ("Add email for Aisha" opens the contact field inline), and Approve becomes `outline` and disabled with the reason as its tooltip. Approve never sits enabled next to "approving sends nothing".
   - The two warning lines under the buttons become one `Alert` row above the footer, amber, 13/20: "3 of 3 held: email missing or not verified."
3. Composer docked; chips above it limited to 3, as `outline` sm, sentence case.
4. Keyboard: `A` approve, `E` edit, `S` skip, `←`/`→` move between emails when the card has focus; `⌘Enter` sends the composer.

### 5.8 Job settings

Record detail archetype: breadcrumb "Agents / Outbound Prospector / NY AI Startup CTOs", header with 48px avatar, job name, `StatusBadge`, primary "Run now" (or none for sequence jobs), `⋯` (Pause, Show on Home, Delete). Tabs Overview / Steps / Runs / Settings with counts on Runs. Overview: a KPI strip of at most 4 mono numbers (Prospects, Sent, Replies, Meetings) in one bordered row with 1px dividers, not 4 boxes; then sections. Missing-id state uses `EmptyState` with "Back to Jobs".

### 5.9 Automations list

Primary task: see which automations need me and fix them.

Decisions:

1. Header: "Automations", subtitle as live fact "6 running, 2 drafts, 4 changes to review" (commas, no middots), primary "New automation" (`N`) as a `DropdownMenu` (Describe it, Start blank, From a template), `⋯` with "Pause all".
2. Tabs: Automations 9 · Templates 10 · Signals. Templates leave the bottom of the list page and become a tab (the second ALL-CAPS tab row inside the page goes; template groups become a `ToggleGroup` filter on that tab's toolbar).
3. Toolbar: search, status chips "Needs you 4 · Running 4 · Paused 1 · Drafts 2 · All", Trigger filter (Schedule, Meeting ends, Record change, Webhook, Signal, Form).
4. Table columns: Name (trigger icon 16 in a 28px muted tile + name 14/20 500), Trigger (13/18 "Every weekday at 8:00"), State (`StatusBadge`), Last run (mono, relative "2h ago", absolute in tooltip), Runs 30d (mono, right), Credits 30d (mono, right), Owner (avatar), `⋯`. Row action on hover only for the state's one action ("Review", "Finish setup", "Resume") as `outline` sm in a trailing column; otherwise row click opens the editor.
5. Pause-all banner stays as an `Alert` under the toolbar with "Resume all" as its action.
6. Phone: list rows "Follow-up draft after external meetings / Meeting ends, ran 2h ago" with the badge right.

Wireframe:

```
HEADER  Automations                                  [ New automation v ] [⋯]
        6 running, 2 drafts, 4 changes to review
TABS    Automations 9   Templates 10   Signals
TOOLBAR [Search /]  (Needs you 4)(Running 4)(Paused 1)(Drafts 2)(All)   [Trigger v]
TABLE   Name                               Trigger                State         Last run  Runs  Cr   Owner
        [cam] Follow-up draft after ext... Meeting ends, ext...   [* Needs you] 2h ago     31   279  (B)  [Review]
        [clk] At-risk flag                 Every weekday 8:00     [* Needs you] 5h ago     22    44  (B)  [Review]
        [hk ] Trial signups to the CRM     Webhook received       [- Draft]     Never       0     0  (B)  [Finish setup]
        [clk] Deal Update                  Every day 7:00         [* Running]   3h ago     30    60  (B)
        [clk] Weekly pipeline hygiene      Every Friday 16:00     [o Paused]    4d ago      4     8  (T)  [Resume]
```

### 5.10 Automation templates (tab)

Collection grid, open-ended: `repeat(auto-fill, minmax(300px, 1fr))`. Template card: eyebrow trigger (icon 16 plus 12/16 muted), title 14/20 600 (clamp 2, min-height 40px), body 13/20 clamp 2, footer pinned: "4 steps, about 7 cr a run" 12/16 with mono numbers, action "Use" (`outline` sm) or "In use" badge with "Open". The "Turn on makes a draft..." sentence becomes the confirm step's copy, not page copy.

### 5.11 New automation

Dialog 720px over the Automations table (route `#/automations/new` opens it; closing returns to the list with its filters).

- Title "New automation". Textarea 3 rows, placeholder from today. Under it a live line "Starts: When a deal moves to Proposal" with the trigger icon, then `⌘Enter` hint as a `Kbd`.
- No plan: idea chips (6 max, one line each, grouped by a 12/16 muted label).
- Plan drafted: the step list replaces the ideas inside the dialog; footer "About 9 cr a run" left, `outline` "Start over", primary "Open draft".
- "Start blank" is a `ghost` button in the dialog footer's left.
- The "How it works" aside goes; its three points become the empty state of the Steps tab for a brand-new draft.

### 5.12 Automation editor

Builder archetype:

1. Header: breadcrumb in the top bar ("Automations / Follow-up draft after external meetings"); page header shows the name (inline rename on click, 20/28 600), `StatusBadge` "Live v3" plus a neutral "Draft v4" badge when a draft exists, version `Select` (sm), primary per state ("Test draft", then "Publish v4"; "Run now" when live with no draft), `⋯`.
2. Tabs: Steps · Test · Runs 8 · Settings · Versions 3, sentence case. Right end of the tab row: a mono badge "9 cr / run" with the trigger sentence in its tooltip (fixes the truncation).
3. Body: canvas and inspector run edge to edge below the tabs, no bordered box, canvas background dot grid at 16px with `--muted` dots; `fitView({ padding: 48 })` on open and on step add. Node card: 280px, radius 12, title 14/20 600, body 13/20 clamp 2, approval tag as `StatusBadge` neutral "Needs approval". The "Add a goal" node becomes a dashed ghost node attached under the last step, not floating beside the trigger in amber.
4. Inspector 360px: section headers 13/18 600 muted, fields 32px, helper text 12/16.
5. Read-only banner for a live version: one `Alert` row under the tabs, "v3 is live and read-only." with action "Edit as draft".
6. React Flow attribution stays (licence) but moves to the canvas bottom-left at 10px muted, which `proOptions` allows only on a paid plan; confirm licence before hiding it.

### 5.13 Journeys

`JourneyList` is unreachable (redirect) and should be deleted with the migration. `PlayPage` maps to Record detail: header with status badge, tabs Companies / People / Instructions with counts as badges (not "(3)" in the label), KPI strip as in 5.8.

---

## 6. Component needs

### 6.1 shadcn/ui primitives this slice uses

`button`, `badge`, `tabs`, `toggle-group`, `dropdown-menu`, `popover`, `command` (search and New job menu filtering), `sheet`, `dialog`, `alert-dialog` (bulk delete, pause all, approve all), `tooltip`, `hover-card`, `avatar`, `card`, `table` (with TanStack Table for sort, selection, column visibility), `checkbox`, `switch`, `input`, `textarea`, `select`, `separator`, `scroll-area`, `skeleton`, `collapsible`, `alert`, `sonner` (toasts with Undo), `resizable` (Builder canvas / inspector, Conversation side panel), `kbd` (add as a local primitive if the installed shadcn version lacks it).

### 6.2 Raya composites (owned in `src/components/raya/` or the folder the architecture doc picks)

| Component | Used by | Notes |
|---|---|---|
| `AppTopBar` | all | breadcrumb, Search, Ask, Bell |
| `PageHeader` | all | title, subtitle fact, actions (max 2 plus More), primary gets `data-shortcut="new"` |
| `PageTabs` | all | wraps `Tabs`, route-bound, count badges, sizes `md` 40px and `sm` 36px (drawer) |
| `Toolbar` + `FilterChips` + `FiltersPopover` + `AppliedFilters` | Jobs, Activity, Skills, Automations | one filter model per page, URL-synced |
| `StatusBadge` | everywhere | single source of state tones and words; replaces `StateDot`, `CHIP_OF` chips, `read-chip`, `automation-status`, `approval-feed-status`, `lead-badge` (as tone `neutral`) |
| `CountBadge` | tabs, section headers | Geist Mono 12, neutral |
| `SectionHeader` | Home, Library | replaces `SectionLabel` (drop the hairline rule) |
| `ListCard` + `ListRow` | Home, rails | existing `src/components/List.jsx` re-skinned: 2-line max, trailing badge, chevron |
| `AgentAvatar` | everywhere | wraps `Face` art at 24/32/48 only, no presence dot (state is the badge) |
| `AgentCard` | Agents, Library | owned and catalogue modes |
| `ActionCard` | Templates, Skills | existing `src/components/Cards.jsx` re-skinned, footer pinned |
| `AddTile` | Agents grid | dashed tile that completes a grid row |
| `DataTable` | Jobs, Activity, Automations, Decisions | existing `src/components/DataTable.jsx` rebuilt on TanStack + shadcn `table`, density prop |
| `ApprovalRow` + `ApprovalGroup` | drawer, `#/review` | keyboard model in 5.2 |
| `InlineDecisionCard` | Conversation | the email batch card in 5.7 |
| `KeyValue` | decision card, record detail | 72px or 120px label column |
| `KpiStrip` | Job settings, Journey | 1 row, dividers, mono numbers |
| `AskBar` | Home, Conversation | compact composer; full `Composer` logic from `src/components/ui.jsx:438` |
| `EmptyState` | all | kinds empty / filtered / error, no ghost skeleton |
| `ShortcutHint` | buttons, tooltips | renders `Kbd`, sets `aria-keyshortcuts` |
| `InspectorPanel` | Builder | section headers and field stack |

### 6.3 Old to new mapping (this slice)

| Old | File:line | New |
|---|---|---|
| `PageHead hero` / `.page-hero` / hand-rolled `page-hero` | `PageHead.jsx:10`, `Automations.jsx:81,155,347`, `Skills.jsx:109` | `PageHeader` |
| `PageHead` topbar mode | `PageHead.jsx:16` | `AppTopBar` breadcrumb + `PageHeader` (Conversation uses compact header) |
| `Tabs variant="line"` + `--tab-line-*` | `ui.jsx:237`, `styles.css:47-50`, `controls.css:19-26` | `PageTabs` |
| `SectionTabs`, `ModuleTabs` | `SectionTabs.jsx`, `ModuleTabs.jsx` | `PageTabs` with a route map |
| `Segmented` used as filters, `.fchip` | `Agents.jsx:103,109,535-537` | `FilterChips` (`toggle-group`) or `FiltersPopover` |
| `Segmented` used as a real 2 to 5 choice | `ui.jsx:331` | `toggle-group` |
| `mate-card`, `team-grid` | `Agents.jsx:153-188`, `styles.css:1121-1127,1307-1315` | `AgentCard` + fixed-column grid + `AddTile` |
| `lead-card`, `spec-card`, `explore-rec`, `explore-suggestion`, `explore-row` | `Agents.jsx:285,398,409,423` | `AgentCard` catalogue mode, `ListRow` |
| `StateDot`, presence dot in `Face` | `Face.jsx`, `Agents.jsx:508` | `StatusBadge` + `AgentAvatar` |
| `read-chip` priority | `Today.jsx:88`, `styles.css:1704` | `StatusBadge` (priority tones) |
| `chip warn/new` automation state | `Automations.jsx:18,104` | `StatusBadge` |
| `ActionCard` for owned automations | `Automations.jsx:102-108` | `DataTable` rows |
| `ActionCard` for templates | `AutoStart.jsx` | `ActionCard` (re-skinned) in the Templates tab |
| `ApprovalsDrawer` overlay + `approval-feed-*` | `ReviewTable.jsx:80-137`, `crm.css:302-311` | `Sheet` + `ApprovalGroup` + `ApprovalRow` |
| `NotificationsRow` in sidebar | `ReviewTable.jsx:67` | Bell in `AppTopBar` (sidebar row is the sidebar slice's call) |
| `AskPill` | `SideChat.jsx:75`, `App.jsx:394` | removed; Ask button in `AppTopBar` opens `SideChat` as `Sheet` |
| `ChatHero` + `Composer big` + `home-chips` | `Workspace.jsx:107-133` | `PageHeader` greeting + `AskBar` |
| `YourDay` `TeamDay` / `PriorityDay` | `Today.jsx:34-98` | `SectionHeader` + `ListCard` + `ListRow`, Next meeting moves to rail card |
| `OutboundApproval` card | `OutboundRun.jsx:236-283` | `InlineDecisionCard` |
| `Empty` with `empty-ghost` | `ui.jsx:391-397` | `EmptyState` |
| `TemplateModal` (custom scrim + aside) | `Agents.jsx:458-497` | `Sheet` 560 |
| `NewAutomation` page | `Automations.jsx:142-221` | `Dialog` 720 |
| `Editor` header + `crm-bar` tabs | `Automations.jsx:345-374` | `PageHeader` + `PageTabs` + cost badge |
| `kpis` tiles | `Agents.jsx:688`, `Journeys.jsx:91` | `KpiStrip` |
| `BlastConfirm` | `ui.jsx` | `alert-dialog` with the same line list content |

---

## 7. Keyboard and micro-interactions for this slice

Extends the existing `GO_KEYS` (`src/components/Shortcuts.jsx:9-13`), which today misses Automations, Notifications and Activity.

| Keys | Scope | Does |
|---|---|---|
| `G` then `U` | global | Automations (new) |
| `G` then `N` | global | Open Notifications (new) |
| `⌘K` | global | Search (exists) |
| `⌘J` | global | Ask Raya sheet (new, replaces the pill) |
| `N` | list pages | Page primary (New job, New automation, New skill) |
| `/` | list pages and Home | Focus search or AskBar |
| `J` / `K`, `Enter` | lists, Home sections, drawer | Move and open |
| `A` / `R` / `E` | drawer row, decision card | Approve, reject, edit |
| `⌘Enter` | drawer | Approve all (with confirm) |
| `?` | global | Shortcut sheet (exists; add the new rows, generated from one keymap) |

No bare key performs a write outside a focused decision row. `A` and `R` only work when a row has focus, so typing in a field never approves.

Micro-interactions: approve and reject collapse the row (160ms) and show a toast with Undo (6s); tab switches do not animate content (instant, the underline slides 120ms); cards lift 1px on hover; `working` status pulses its dot only (1.6s, stops under reduced motion); the bell count ticks with a 120ms scale on change; skeleton rows only for first load over 300ms, never for in-memory data.

---

## 8. Open questions

1. Primary colour: should the one primary button be brand green (today's `--primary-solid`) or ink (neutral 900 / 50) with green reserved for success states? This report assumes the foundations doc decides; green tabs go either way.
2. Should the Notifications row stay in the sidebar as well as the bell in the top bar, or only the bell? (Sidebar slice owns the final call.)
3. Agents tab: is the "Recent activity" rail acceptable, or does the user prefer the grid alone with only the "Add an agent" tile filling the row?
4. Skills as an Agents tab or its own sidebar item? This report keeps it as an Agents tab; IA doc section 2 treats Skill as its own noun.
5. The agent art: keep the generated geometric faces (as rendered in every capture) at 24/32/48, or move to initials-on-tint avatars for a quieter, less "AI" look?
6. Is renaming `#/activity` to "Decisions" acceptable, freeing "Activity" for agent runs?
7. New automation as a dialog: acceptable to lose the full-page "What should happen on its own?" layout?
8. Should the seed data give agents real runs so Agents > Activity agrees with Home, or is the empty Activity intentional for the demo?
9. React Flow attribution: is there a Pro licence that allows hiding it?
