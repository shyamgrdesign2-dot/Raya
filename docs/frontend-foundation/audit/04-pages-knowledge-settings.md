# 04. Pages audit: Knowledge, Artifacts, Connectors, Settings (plus Get started, Threads, Sign in)

Slice owner: pages agent 04. Planning only: nothing under `src/` was changed. Evidence is `file:line` in
`/Users/shyamsundar/Documents/work-tp/raya-app` (branch `Shyam_Design`) and screenshots in
`docs/frontend-foundation/shots/`. Extra captures made for this report: `extra-settings_plans-1440.png`,
`extra-settings_notifications-1440.png`, `extra-settings_memory-1440.png`, `extra-signin-1440.png`,
`extra-settings_profile-1024.png`.

Archetype names used below (shared with the other slices): **AppShell** (sidebar + TopBar), **PageHeader**,
**PageTabs**, **Toolbar**, **FilterBar**, **Sheet** (right drawer), **Dialog**, **EmptyState**. This report
defines two archetypes the rest of the app also needs: **Settings** and **Collection**. It also uses
**Detail** (one record), **List** (rows) and **Auth** (signed-out card).

---

## 1. Summary

The seven surfaces in this slice are built from four different layout systems that never agreed with each other:
`PageHead hero` (Artifacts, Connectors), a hand-rolled `.page-hero` (Knowledge, Get started, Threads), the
Settings `set-page` shell with its own top bar, and the `AuthShell`. Each invented its own card (`kb-card`,
`ActionCard`, `PreviewCard`, `ConnectedRow`, `files-card`, `set-block`, `section.card.set-card`), its own search
field shape and its own save behaviour. That is why these pages read as "sloppy": the same idea (a titled group,
a card, a status, a save) looks and behaves differently on every page.

Decisions in this report:

1. **Settings becomes a flat, 2-level nav in the sidebar** (group label + page), no in-page section tabs, one
   centred 960px content column, **label-left form rows**, and **one save model**: discrete controls save on
   change with Undo, text fields collect into one page-level Save bar (Cmd+S). The title is said once.
2. **One Collection archetype** for Connectors, Artifacts and Knowledge files: PageHeader, PageTabs with counts,
   one Toolbar (search, 1 to 2 facets, sort, grid/list), grouped grid with sticky group headers, one Card base
   with three variants (Entity, Preview, File), and a Sheet for detail.
3. **IA fix: inputs vs outputs.** Knowledge = what Raya reads (facts, files, sources). Artifacts = everything Raya
   makes (dashboards, scorecards, decks, docs, sheets). "Made by Raya" (`pages/Files.jsx`) merges into Artifacts.
4. **The floating Ask Raya pill leaves content pages.** It covers rows and buttons on every page in this slice.
   Ask moves to the TopBar (Cmd+J). Shell owner confirms.
5. **Setup lives in one place** (Get started). Settings > Workspace stops repeating the setup checklist.

---

## 2. Current state (with evidence)

### 2.1 Knowledge (`#/knowledge`)

- **Purpose:** what Raya may answer from: 5 business facts, the sources it reads, uploaded files, a test search.
- **Routing:** `App.jsx:346` renders `Vault`; `pages/Vault.jsx:40` returns `components/KnowledgeBase.jsx` for the
  default tab. `?tab=made` renders `Files` embedded (`Vault.jsx:41-48`).
- **Anatomy today** (`KnowledgeBase.jsx:85-157`, `knowledge-1440.png`):
  1. `.page-hero` with a bare `h1` "Knowledge base" (`:87`), no description, no actions.
  2. A muted lead line "Raya learns from these. It answers only from them." (`:89`), outside the header.
  3. "About your business": 5 `kb-card`s in `repeat(auto-fit, minmax(340px, 1fr))` (`styles/knowledge.css:13`);
     the 5th is forced full width (`kb-card-wide`, `:18`). At 1440 this renders 3 + 1 orphan + 1 wide.
     Each card has a "Missing" pill and an outlined Add button competing in the head row.
  4. "Sources": 9 rows (`:117-118`) with a check icon even for not-connected rows (`:167`, `info` icon), status
     pills of 3 tones, Connect buttons that go to `/agents/connectors` (a redirect hop, `App.jsx:192`).
  5. "Your files": rows with an "x" remove that turns into Remove/Keep (`:132-134`).
  6. "Search your knowledge": an input + Search button at the very bottom (`:139-154`).
- **Dead code:** `Vault.jsx:45` still branches to `<KnowledgeDocs />` and `<Memory />`, but `:40` already returned
  for `docs`, and Memory moved to Settings. `components/KnowledgeDocs.jsx` (106 lines) and the first block of
  `styles/knowledge.css:1-9` are unreachable.
- **Orphan:** "Made by Raya" has no entry point on the page. It is reachable only from deep links
  (`components/RfpCard.jsx:32`, `pages/Files.jsx:41`, redirects at `App.jsx:262-264`).
- **Mobile** (`knowledge-390.png`): status pills push the Add buttons off the card edge.

### 2.2 Artifacts (`#/artifacts`, `#/artifacts/<id>`)

- **Purpose:** outputs people keep and share: dashboards from chat, scorecards, published briefs.
- **List** (`pages/Artifacts.jsx:35-71`, `artifacts-1440.png`): `PageHead hero` with title, desc "Made by you and
  your coworkers.", a Type `Select` that only appears when there are 2+ types (`:62`), and a green split
  "New artifact" menu. Grid of `PreviewCard` (`components/Cards.jsx:30-42`), 320px min columns
  (`styles/cards.css:18`).
- **Thumbnails are live iframes:** every card mounts `ArtifactThumb` (`Artifacts.jsx:72-76`), which builds a full
  HTML document per card with `getComputedStyle` and a scan of every stylesheet's `cssRules`
  (`pageDoc`, `:79-84`). 11 starter artifacts means 11 iframes and 11 full stylesheet scans on load. Inside the
  240px stage the text renders at about 6px (`artifacts-1440.png`): unreadable noise, not a preview.
- **Card meta carries no signal:** every card reads "Dashboard · Only you · just now".
- **No search, no sort, no grid/list,** no way to tell mine from shared.
- **Detail** (`Artifacts.jsx:85-175`): `.page-hero` holding a breadcrumb whose last item is the `h1` at body size
  (`styles/artifact.css:3`), an access pill, Share (primary), and a More menu. Body `page-body narrow`
  (max 760px, `styles.css:352`) with the dashboard. Details open in a `Modal` (`:153`) holding 6 list rows
  including a "Replay" engineering control. Old capture: `docs/artifact-page-2026-11-10.png`.

### 2.3 Connectors (`#/connectors`)

- **Purpose:** connect, monitor and manage the ~35 apps (`src/data.js:586`) in 11 groups (`src/data.js:661`).
- **Anatomy** (`pages/Workspace.jsx:236-327`, `connectors-1440.png`):
  1. `PageHead title="Connectors" hero` (`:280`), then a second hero card "Connect your apps" with its own h2,
     a pill search, an "All goals" select and a "Connected 5" button (`:283-300`). Two titles for one page.
  2. Warning strip "Zoom stopped syncing 5 Dec." with Reconnect (`:301-302`).
  3. "Recommended for you": up to 4 `ActionCard`s (`:311`); with 2 cards the row is two-thirds empty.
  4. "Connected": Team and Personal sub-groups with `ConnectedRow` (`:361-376`), a different component from
     the catalog card, in a 3-up grid.
  5. "All apps": 11 groups, each a `CardGrid` of `ActionCard` (`:313-318`).
  6. Clicking a card opens `AppDetail` in a `Modal` (`:341-357`); Manage opens `AppDrawer` (a drawer). Same
     object, two containers.
- The "goal" select (`:293-296`) is really a category filter; "Connected" is really a tab.

### 2.4 Settings (`#/settings/<page>`)

- **Purpose:** workspace, team, CRM, plan and personal preferences. 30 page ids (`components/SettingsNav.jsx:16-61`).
- **Shell** (`pages/Settings.jsx:58-92`): while in Settings the app sidebar swaps to `SettingsNav`
  (`components/Shell.jsx:215`) with 6 sections (`SettingsNav.jsx:47-55`). Each section's pages render as
  line tabs inside the page (`Settings.jsx:72-73`). Top bar `set-top` has its own back arrow and a breadcrumb
  (`:78-80`), while the sidebar head also shows "< Settings" (back again).
- **Title said three times** (`settings-1440.png`): crumb "Settings > Workspace", `h1.set-h1` "Workspace"
  (`:89`), then the first `SettingsSection` titled "Workspace" (`:142`).
- **Tabs:** uppercase and green (`--tab-line-case: uppercase`, `styles.css:48`). CRM setup has 7 tabs in one row
  (`settings_data-model-1440.png`), Your data has 3, Account has 3, Plan has 2.
- **Width jumps:** 8 page ids are narrow (`SET_NARROW`, `Settings.jsx:57`; `max-width: 760px`,
  `styles/settings-layout.css:4`); the rest are full width (`:15`). Profile (narrow) and Memory (wide) sit one
  click apart. At 1440 the narrow pages leave a ~440px empty band on the right (`settings-1440.png`,
  `extra-settings_notifications-1440.png`).
- **Three section containers:** `SettingsSection` (`.set-block`, `components/ui.jsx:300-310`) with a tinted header
  band; `section.card.set-card` (`Preferences.jsx:52`, `CrmSettings.jsx:88`, `Platform.jsx:24`); and plain
  `section.card` / `.card.prefs` (`Settings.jsx:295`, `Billing.jsx:96`, `Admin.jsx:98`).
- **Three save models:**
  - per-section explicit Save via `SectionSave` (`ui.jsx:313-315`; Workspace `Settings.jsx:143`, Profile `:233`,
    Regions `:180`), shown disabled and grey at rest in every card head;
  - save on change with an Undo toast (`useAutosave`, `Preferences.jsx:22-30`; Notifications, Writing style);
  - inline Save/Cancel per item (Knowledge facts `KnowledgeBase.jsx:104-107`, Memory rows `Vault.jsx:105-107`).
- **Form fields stack label above input in a 2-column grid** (`set-block-grid`, `styles/controls.css:64`), with a
  leading icon inside every input (`Settings.jsx:97-99`).
- **Workspace page repeats onboarding**: `SetupSteps` (`Settings.jsx:118-129`) duplicates `#/get-started`, and the
  "Needs you" strip (`:141`) duplicates the Connectors warning.
- **Data model** (`CrmSettings.jsx:78-105`, `settings_data-model-1440.png`): a lead sentence above a card whose
  header holds "Objects" + 2 buttons; rows are buttons with a value and chevron. Good bones, but row height,
  value alignment and the empty "Change log" block below have no shared spec.
- **Plans** (`extra-settings_plans-1440.png`, `Billing.jsx:55-125`): 4 equal plan cards and a compare table. Each
  feature has an info icon (12 icons per card): noise.
- **Memory** (`extra-settings_memory-1440.png`, `Vault.jsx:53-128`): each memory is a 2-line row; meta shows a
  Salesforce logo and a dashed "not confirmed" circle with no label; actions are hover-only (`hover-action`).
- **CSS spread:** `.set-*` selectors live in 12 files (`styles/system.css`, `theme.css`, `focus.css`,
  `geometry.css`, `controls.css`, `plans.css`, `devrev.css`, `content-area.css`, `settings-layout.css`,
  `crm-settings.css`, `mailboxes.css`, `styles.css`). `settings-layout.css:1-2` says it is "loaded last, so it wins
  over the older files": the layout depends on import order.

### 2.5 Get started (`#/get-started`)

- **Purpose:** 10-step setup checklist in 3 groups (`pages/Guide.jsx:20-91`, `get-started-1440.png`).
- Progress is said three times: header "5 steps left · 5 of 10 done", a 10-segment full-width bar (`:49-51`), and
  per-group "4 of 4". The "Up next" card (`:53-63`) repeats the same step that appears again in the list with a
  "Next" tag (`:81`). "Get help" sits in the header as a ghost button.
- Good: one primary action, blocked steps say why, skip lasts the session (`docs/get-started-ux-2026-11-10.md`).

### 2.6 Threads (`#/chats`)

- **Purpose:** every chat and team thread, with Active, Loops, Archived (`pages/Chats.jsx:21-72`, `chats-1440.png`).
- Uppercase tabs and the search share one row (`crm-bar`, `:40-44`); line tabs hide a count of 0
  (`ui.jsx:241`), so "Loops" and "Archived" show no number. The empty state floats in the middle of an
  empty viewport. The archive hint uses the glyph "⋮" in copy (`:68`).

### 2.7 Sign in (`#/signin`)

- **Purpose:** start free or sign in (Google, Slack, Telegram); invite landing; link-sent state
  (`pages/Auth.jsx:27-148`, `extra-signin-1440.png`).
- A clean centred card. Problems are small: prototype controls ("Start as new user", "Switch to repeat user",
  "Skip 10 minutes") sit inside the product card (`:104-107`, `:142-145`); the brand row is 32px logo + bold word
  with no hierarchy against the H1.

### 2.8 Cross-cutting

- **Ask Raya pill overlaps content:** `.ask-pill` is absolutely positioned at the bottom centre of `main`
  (`styles/side-chat.css:29`, mounted at `App.jsx:394`). It covers the last Source row and its Connect button
  (`knowledge-1440.png`), Personal connector cards (`connectors-1440.png`), artifact cards
  (`artifacts-1440.png`) and the "Make it yours" group (`get-started-1440.png`). Knowledge pads 96px to compensate
  (`styles/knowledge.css:20`); the other pages do not.
- **Search fields come in 4 shapes:** pill `.search` (`styles.css:367`, radius pill), `.set-input` (radius 12),
  `.crm-search`, `.plugin-catalog-hero-search`.
- **390px captures** show the right edge clipped on Settings, Connectors, Knowledge and Artifacts. This is most
  likely a capture artifact (desktop Chrome enforces a minimum window width wider than 390), so it is not ranked
  as a bug. Verify with device emulation before fixing.

---

## 3. Problems (ranked)

| # | Problem | Evidence | Why it hurts |
|---|---|---|---|
| P1 | **Settings says its title three times and has two back arrows.** Crumb, H1 and first section title all read "Workspace". Back appears in the sidebar head and the top bar. | `Settings.jsx:78-89, :142`; `settings-1440.png` | About 150px of chrome before the first field. Reads as unfinished. Two backs make people unsure which one leaves Settings. |
| P2 | **Three save models and three container styles in Settings.** Disabled grey Save in every card head at rest. | `ui.jsx:313`, `Preferences.jsx:22`, `KnowledgeBase.jsx:104`; `settings_profile-1440.png` | People cannot predict whether a change stuck. A page full of disabled buttons looks broken. Three card styles make sibling pages look like different apps. |
| P3 | **Settings nav does not scale:** 6 sections in the sidebar, then uppercase tabs inside (7 in CRM setup). Admin pages hide as extra tabs. | `SettingsNav.jsx:47-55`; `Settings.jsx:72-73`; `settings_data-model-1440.png`; `styles.css:48` | Two clicks and two scan patterns to find a page. A 7-tab row overflows at 1024 and on phones. Uppercase green tabs differ from every other tab in the app. |
| P4 | **Settings width jumps and leaves a dead band.** Narrow pages stop at 760px, left-aligned; their siblings go full width. | `Settings.jsx:57`; `settings-layout.css:4, :15`; `settings-1440.png` | A 440px void on the right at 1440 is the "big empty void" the user called out. Width changing between sibling tabs makes the page jump. |
| P5 | **Ask Raya pill covers content** on every page in this slice. | `side-chat.css:29`; `knowledge-1440.png`, `connectors-1440.png` | Hides the last row and its action. A floating control over data is the "AI app" look the user wants gone. |
| P6 | **Knowledge is 4 unrelated blocks in one scroll** with an orphan card grid, a sources list that duplicates Connectors, a test search at the bottom, and a hidden "Made by Raya" tab. | `KnowledgeBase.jsx:85-157`; `Vault.jsx:40-48`; `knowledge-1440.png` | No clear job per screen. The orphan "Sales process" card and full-width "3 sample emails" look accidental. Dead code (`KnowledgeDocs.jsx`) invites edits to nothing. |
| P7 | **Two homes for things Raya made:** Artifacts and Knowledge > Made by Raya, with different cards, viewers and share dialogs. | `Artifacts.jsx`; `Files.jsx:12-72` | People cannot predict where an output lives. Two share models for the same kind of object. |
| P8 | **Connectors header is doubled and its filters are mislabelled.** "Connectors" plus "Connect your apps"; a "Connected" button acting as a tab; a "goal" select that is a category; catalog card, connected row and detail use three components and two containers. | `Workspace.jsx:280-324`; `connectors-1440.png` | Extra reading before the catalog. The same app looks different in each section. A modal for details and a drawer for manage breaks "same task, same container". |
| P9 | **Artifact cards are heavy and say nothing.** A live iframe per card with a stylesheet scan; 6px text; identical meta on every card; no search or sort. | `Artifacts.jsx:72-84`; `artifacts-1440.png` | Slow first paint as the list grows. The previews cannot be read, so they cannot help anyone pick a card. |
| P10 | **Setup and alerts duplicated in Settings.** Workspace page shows "Set up Raya 2 of 3" and a "Needs you" strip already shown on Get started and Connectors. | `Settings.jsx:118-141` | Settings should hold settings. Repeating the checklist makes Workspace the longest settings page for the least-used content. |
| P11 | **Get started says progress three times and the next step twice.** | `Guide.jsx:44-81`; `get-started-1440.png` | About 200px of repetition above the list. Makes a short task feel long. |
| P12 | **Threads empty state floats in a void; counts of 0 vanish; uppercase tabs.** | `Chats.jsx:41, :68`; `ui.jsx:241`; `chats-1440.png` | The page looks empty rather than "nothing yet". Missing counts hide that Archived exists. |
| P13 | **Settings CSS depends on import order** across 12 files; 51 `!important` app-wide. | `settings-layout.css:1-2`; section 2.4 | Every fix needs a later override. This is how drift starts and why fixes do not stick. |
| P14 | **Sign in mixes prototype controls into the product card.** | `Auth.jsx:104-107, :142-145` | Demo switches read as product features to anyone who sees the prototype. |
| P15 | **Mobile settings uses a Select as the nav** and stacks setup rows badly (icon on its own line). | `Settings.jsx:82`; `settings-390.png` | A dropdown hides the structure; phones need an index and a back. |

---

## 4. Target spec

Values assume the foundation tokens proposed in the tokens slice: 4px grid, Manrope UI, Geist Mono for numbers
and key hints, shadcn CSS variables (`--background`, `--card`, `--muted`, `--muted-foreground`, `--border`,
`--primary`, `--ring`, `--destructive`). Where this report needs a layout value that only these archetypes use,
it is named below and should land in `src/styles/tokens/layout.css`.

### 4.1 Shared rules for every page in this slice

- **AppShell TopBar** (48px) on every page, including Settings. Left: breadcrumb (`Settings / Notifications`,
  `Artifacts / Pipeline health`). Right: Ask Raya button (`Cmd+J`), search (`Cmd+K`), notifications.
  No page renders its own top bar (`set-top` and the Artifact breadcrumb hero go away).
- **PageHeader**: H1 20/28 semibold, optional description 14/20 `--muted-foreground` (one line, 3 to 6 words,
  never a count, never instructions), actions on the right (max 1 primary + 1 secondary + More). Padding
  24px top, 16px bottom. The title is said once per page.
- **PageTabs**: line tabs, sentence case (set `--tab-case: none`), count badge on every tab including 0
  (Geist Mono 12px, `tabular-nums`), 40px tall, its own row under the header. Never shares a row with search.
- **Toolbar**: one 36px row under the tabs. Search left (max 320px, `/` focuses it), facets next, sort and
  view toggle right. One search shape app-wide: shadcn `Input` with leading search icon, radius 8.
- **Floating Ask pill removed** from these pages (P5). Ask opens from the TopBar. If the shell owner keeps a
  bottom composer anywhere, it must reserve its height (`padding-bottom` on the scroll region) instead of floating.
- **Empty states** sit at the top of the content region, left-aligned with the content, never centred in the
  viewport: 32px linear icon, title 16/24 semibold, one line body, one primary action.
- **Copy:** sentence case, no em dashes, no glyph names in copy ("Archive a chat from its menu", not "its ⋮ menu").

### 4.2 Settings archetype

**Decision: flat sidebar nav, no in-page section tabs, one centred column, label-left rows, one save model.**

Why the sidebar and not an in-page left nav: the app sidebar already swaps to Settings (`Shell.jsx:215`), the HMS
sidebar pattern (`radt-frontend/src/layouts/Dashboard/SidebarSection.jsx`) gives labelled groups for free, and
an in-page nav beside the app sidebar would stack two navs at 1440 and squeeze the form. Linear, Vercel and Clay
work this way.

#### Nav (sidebar while in Settings)

Sidebar head: `< Back to app` (returns to `raya_settings_back`, `App.jsx:259`; shortcut `Esc` when no layer is open).
Then groups with a 11/16 uppercase-free label in `--muted-foreground` and 32px rows. Admin-only rows show for
admins; members see a single locked row "Salesforce admin, managed by <name>" (keeps `groupsFor`, `SettingsNav.jsx:97`).

| Group | Pages (route id) |
|---|---|
| Workspace | General (`workspace`), Members (`team`), Territories (`territories`), Quotas (`quotas`), Lead routing (`routing`) |
| Approvals and safety (admin) | Write rules (`rules`), Pause writes (`pause`), Audit log (`audit`) |
| CRM | Mail and calendar (`capture`), Data model (`data-model`), Field mapping (`mapping`), Salesforce org (`org`), Access (`access`), Access trace (`trace`), Trash and duplicates (`trash`) |
| Billing | Plan (`plans`), Credits and usage (`billing`) |
| Your account | Profile (`profile`), Notifications (`notifications`), Writing style (`writing`), Memory (`memory`), Data and privacy (`privacy`) |

- Every route id stays, so old links work. `SECTIONS` in `SettingsNav.jsx:47-55` and the `Tabs` in
  `Settings.jsx:72-73` are deleted; the nav reads one config file (`settingsNav.config.js`, same shape as HMS
  `sidebarMenuConfig.js`).
- A row that needs attention shows a 6px `--warning` dot plus an `aria-label` ("Needs a look"), as today.
- Sign out moves to the user menu at the sidebar foot (it is not a setting).
- Tabs survive only **inside one object** (Data model > Companies: Fields, Stages, Change log).

#### Page frame

```
TopBar 48     | Settings / Notifications                         [Ask Cmd+J] [Search] [Bell]
--------------+-------------------------------------------------------------------------------
Sidebar 248   |            <-- centred column, max 960 -->
< Back to app |  Notifications                                        (H1 20/28)
WORKSPACE     |  How Raya reaches you                                 (desc 14/20 muted)
  General     |                                                       24
  Members     |  Where Raya reaches you                     [Link app] (section h2 16/24)
...           |  +-----------------------------------------------------------------+
YOUR ACCOUNT  |  | Reach me first on        | (Slack)(Telegram)(Both)             | row
  Profile     |  | Nudges and drafts land.. |                                      |
> Notifications  |--------------------------+--------------------------------------|
  ...         |  | Morning check-in         |                          [ 8:00 v ]  |
              |  +-----------------------------------------------------------------+
              |                                                       40
              |  Quiet hours
              |  +-----------------------------------------------------------------+
```

| Token | Value | Use |
|---|---|---|
| `--settings-w` | 960px | Content column max width, centred in the main area, every settings page (no narrow/wide split) |
| `--settings-pad-x` | 40px (24px under 1024, 16px under 640) | Column side padding |
| `--settings-label-w` | 280px | Left column of a form row |
| `--settings-section-gap` | 40px | Between sections |
| `--settings-heading-gap` | 12px | Section heading to its card |
| `--settings-row-pad` | 16px 20px | Row padding inside a section card |

Wide content (Plans, Quotas, Audit log, Data model tables) uses the same 960 column. Plans fit 4 cards at
~228px; tables scroll horizontally inside the card rather than widening the page. One width means no jump.

#### Section anatomy (`SettingsSection`)

- Heading **outside** the card: h2 16/24 semibold, optional one-line description 14/20 muted under it, optional
  section action on the right (secondary or ghost button: "Add region", "Invite"). No tinted header band
  (removes the `.set-block-head` fill, `controls.css:56`).
- Card: `--card` background, 1px `--border`, radius 12, no shadow. Rows separated by 1px `--border` hairlines.
- Danger section: same shape, title in `--destructive`, last on the page, its action is a destructive outline
  button that opens an `AlertDialog`.

#### Form row anatomy (`SettingsRow`)

```
| Label 14/20 medium                 | control                                   |
| Description 13/18 muted, max 2 ln  |                                           |
|<------- 280px ------->|<-- 24 -->|<------------ 1fr (max 480 for inputs) ------>|
```

Two row kinds, one grid:

- **Inline row** (switch, select, segmented, single button, read-only value with Copy): control right-aligned,
  vertically centred on the label block. Switch 20x36. Select min 200px.
- **Field row** (text input, email, textarea, pill picker, picture upload): control fills the right column, max
  480px, top-aligned with the label. Input 36px tall, no leading icon (drop the icons in `Field`,
  `Settings.jsx:97-99`: the label already says what it is). Required shows as "Required" helper text only when
  empty after a save attempt; no red asterisks.
- Under 768px: the row stacks (label, description, control full width), 12px between.
- Errors: 13/18 `--destructive` under the control, `aria-describedby`, first error focused on save.

#### Save model

**Decision: autosave discrete controls, one page-level Save bar for text.**

| Control | Saves | Feedback |
|---|---|---|
| Switch, Select, Segmented, Radio cards, Pill add/remove | Immediately on change | Toast "Notifications: Low on credits off" with Undo (5s); `Cmd+Z` triggers Undo while the toast shows |
| Text, email, textarea, region names | Collected per page | `SaveBar` slides up from the bottom of the content column (180ms): "Unsaved changes" + Discard + Save (`Cmd+S`). Hidden when pristine. |
| Picture upload, Invite, Create key, Add object | Their own action (Dialog or Sheet) | Toast on success |
| Delete account, Forget all, Pause writes | `AlertDialog` with the consequence in one sentence | Toast with Undo when the store supports it |

- Leaving a dirty page (nav click, back) opens "Discard changes?" (Keep editing / Discard). A pristine page never asks.
- No disabled Save buttons at rest anywhere (removes `SectionSave`, `ui.jsx:313-315`).

#### Per page target (current to new)

| Page | Today | Target |
|---|---|---|
| General (`workspace`) | SetupSteps + Needs you + Workspace card + Currency and regions (`Settings.jsx:130-196`) | Sections: Workspace (picture row, Name, Billing email, User ID inline row with Copy), Currency and regions (Currency inline select; Regions field row with a compact table: name, places pill picker, remove). SetupSteps removed (Get started owns it). Needs you becomes an `Alert` at the top of the page it concerns (Connectors, Credits). |
| Members (`team`) | 5 stacked blocks (`Settings.jsx:247-261`) | PageHeader action "Invite" (primary, `N`). Sections: Members table (name, email, role select, last active, row menu), Pending invites, Invite links. Team chat block moves out of Settings (it is not a setting). |
| Profile | Your details card, Appearance, Sign in, footer link (`:212-218`) | Sections: Profile (picture, Name, Email, Timezone select), Appearance (inline segmented System/Light/Dark), Sign-in methods (one row per method: logo 20, name, account, Connected badge or Link button). Delete account link stays as a one-line footer link to Data and privacy. |
| Notifications | 3 `notif-sec` cards (`Preferences.jsx:52-85`) | Same 3 sections on the row anatomy; channels as inline rows (logo, handle, Open/Link, More). Already autosave: keep. |
| Writing style | radio cards (`Preferences.jsx:93-109`) | Radio-card group (2 cards side by side, 72px) + Voice profile section. |
| Memory | Toolbar + list + Sources (`Vault.jsx:53-163`) | List archetype inside the column: Toolbar (search, Kind select with counts, From select), rows 56px: text (14/20), meta line (source logo 16 + "From Salesforce" text, Confirmed badge or "Not confirmed" badge, date in Geist Mono 12). Row actions visible on focus and hover, and always in a row menu (`.` opens it) for touch. Sources section unchanged in content. |
| Data and privacy | 5 SettingsSections (`Preferences.jsx:137-160`) | Same 5, Delete account last as the danger section. Remove the duplicate "What Raya remembers" pointer (Memory is one nav row away). |
| Data model | lead + Objects card + Change log (`CrmSettings.jsx:78-105`) | PageHeader actions: "New object" (primary), "Build from a description" (secondary). Objects as a table: icon, name, records (Geist Mono), fields, on Auto, chevron. Change log is a section with an EmptyState line when empty. Object page: tabs Fields, Stages, Change log. |
| Plan | 4 cards + compare + FAQ (`Billing.jsx:55-125`) | 4 plan cards in the 960 column (current plan badge, price in Geist Mono 20/28, 1 CTA). Feature list without per-line info icons; explanations live in the Compare table rows (tooltip on the row label only). |
| Credits and usage | Billing + Usage + Payment history | 3 stat tiles (Credits left, Used this month, Auto top-up), usage by job table, payment history table. "Add credits" as PageHeader primary. |
| Admin pages (`Admin.jsx`) | `section.card` blocks | Same section and row anatomy; tables via the shared DataTable. Pause writes: one danger section with a switch that opens an AlertDialog. |
| Support (hidden route) | `.card.prefs` form (`Settings.jsx:276-316`) | Moves to a Help Sheet opened from the sidebar Help item (the form is 2 fields). Route kept as a redirect that opens the Sheet. |

#### Responsive

- 1440: sidebar 248 + column 960 centred in the remaining 1192px.
- 1024 to 1280: sidebar can collapse to 64px icon rail (shell rule); the column keeps 960 max with 24px padding.
- Under 768: Settings index page (`#/settings` with no page) lists the groups and rows as a full-width list;
  tapping a row pushes the page with a back arrow in the TopBar. Replaces the Select picker (`Settings.jsx:82`).

### 4.3 Collection archetype (Connectors, Artifacts, Knowledge > Files)

```
TopBar 48     | Artifacts                                          [Ask Cmd+J] [Search] [Bell]
--------------+-------------------------------------------------------------------------------
              |  Artifacts                                     [New artifact v]   (PageHeader)
              |  Dashboards and docs Raya made
              |  All 14   Created by me 9   Shared with me 5                      (PageTabs)
              |  [/ Search artifacts      ] [Type v] [Sort: Recent v]   [grid|list] (Toolbar)
              |  Type: Dashboard  x   Clear all                                   (FilterBar, only when set)
              |  DASHBOARDS 8 ------------------------------------------------- (sticky group header)
              |  +-------------+ +-------------+ +-------------+ +-------------+
              |  |  poster     | |             | |             | |             |
              |  |-------------| |             | |             | |             |
              |  | Title       | |             | |             | |             |
              |  | meta     ...| |             | |             | |             |
              |  +-------------+ +-------------+ +-------------+ +-------------+
```

| Token | Value | Use |
|---|---|---|
| `--page-max` | 1280px | Collection content max width, centred, 40px side padding (24 under 1024, 16 under 640) |
| `--grid-gap` | 16px | Card grid gap (both axes) |
| `--card-min-entity` | 280px | Entity card min column (Connectors): 4 columns at 1440, 3 at 1024, 1 at 390 |
| `--card-min-preview` | 300px | Preview card min column (Artifacts, Files): 3 to 4 columns at 1440 |
| `--group-gap` | 32px | Between groups |
| `--group-header-h` | 32px | Sticky group header (label 12/16 semibold muted + count in Geist Mono), sticks under the toolbar |

**Toolbar rules:** search left (`/`), at most 2 facets visible (Select or segmented), more facets go into one
"Filters" popover with a count (godbook: a Filters button only for 2+ filters); sort right; grid/list toggle
right (segmented, icons only with tooltips). Facet selections show in the FilterBar as removable chips with
"Clear all"; tabs never become chips.

**Grouping:** default grouping by the collection's natural category with sticky headers; grouping turns off
when searching or sorting by name, and the list becomes flat. Result count announced politely
("8 artifacts").

#### Card base (`CollectionCard`) and variants

All variants share: radius 12, 1px `--border`, `--card` fill, padding 16, hover `--border-strong` + `shadow-xs`
(120ms, no lift, no scale), focus ring 2px `--ring` offset 2. The whole card is one link/button (opens the detail
Sheet or page); secondary actions are real buttons layered above it (z-index) and a More menu that appears on
hover and focus and is always reachable by `.`. Fixed heights so rows align.

| Variant | Used by | Anatomy (top to bottom) | Height |
|---|---|---|---|
| **EntityCard** | Connectors | Logo tile 40 (radius 10) + status badge top-right; name 14/20 semibold; category 12/16 muted; description 13/20 secondary, 2-line clamp; footer: meta left (account email or "Team"), one action right (Connect / Manage / Reconnect) | 176px |
| **PreviewCard** | Artifacts | Poster 16:10 (static, see 4.5); body: type icon 16 + title 14/20 semibold 1 line; meta 12/16 muted: "Dashboard · Shared with 3 · 2h ago"; More menu top-right of the body | auto (poster sets it) |
| **FileCard / FileRow** | Knowledge > Files | Icon tile 32 by file type; name 14/20 semibold 1 line; meta 12/16: "PDF · 2.4 MB · Added 3 Dec"; status badge (Read / Can't read yet) | 72px row in list view (default for files) |

**Status badges** (one component, shadcn `Badge` + tone): Connected = success, Needs you = warning,
Waiting on admin = neutral, Included = neutral outline, Not connected = no badge (the action says it).

**Detail:** a right `Sheet` 480px (full width under 640) for Connectors and Files; a full page for Artifacts
(it is a workspace). One container per object everywhere it appears.

**Empty states (copy fixed):**

| Where | Title | Body | Action |
|---|---|---|---|
| Connectors > Connected, none | Nothing connected yet | Connect your email first. Raya builds your CRM from it. | Connect email |
| Artifacts, none | No artifacts yet | Ask Raya for a dashboard, or make a scorecard. | New artifact |
| Artifacts > Shared with me, none | Nothing shared with you | When a teammate shares an artifact, it shows here. | none |
| Knowledge > Files, none | No files yet | Price sheets, decks and event lists. Raya reads them here. | Upload files |
| Any search, no hit | No matches for "zoom" | Check the spelling or clear the filters. | Clear filters |

**Loading:** skeleton cards at the final size (no spinners), 6 on first load. **Error:** inline Alert with Retry
above the grid; tabs and toolbar stay usable.

### 4.4 Connectors target

- **PageHeader:** "Connectors" / "Apps Raya reads from". No primary button (connect happens per card).
- **Alert** (only when needed) under the header: "Zoom stopped syncing on 5 Dec." + Reconnect. One Alert lists
  all expired apps; it replaces the strip at `Workspace.jsx:301` and the Settings "Needs you" item.
- **PageTabs:** All apps (35), Connected (5), Needs you (1, hidden when 0). Replaces the "Connected 5" button.
- **Toolbar:** search ("Search apps"), Category select (the 11 `CONNECTOR_GROUPS`, replaces "All goals"),
  on the Connected tab a segmented Team / Personal / All instead.
- **All apps tab:** "Recommended" group first (max 4, only when nothing is searched, hidden when all are
  connected), then the 11 categories with sticky headers. A group that allows one app at a time shows the
  caption "Raya uses 1 at a time" in the header.
- **Connected tab:** EntityCards grouped Team then Personal. The same EntityCard as the catalog with a different
  footer, so `ConnectedRow` is deleted.
- **Detail Sheet** (merges `AppDetail` modal and `AppDrawer`): header logo 40 + name + status badge + More
  (Disconnect last, red, AlertDialog). Body sections: About (1 line), Reads, Writes, Never (the existing consent
  copy), and when connected: Account, Last sync (Geist Mono), Scopes, Sync now. Footer: one primary (Connect,
  Reconnect or Done). Salesforce read-only variant (`SalesforceReadOnly`) renders in the same Sheet.

### 4.5 Artifacts target

- **IA:** Artifacts absorbs "Made by Raya" (`Files.jsx`): types Dashboard, Scorecard, Page, Deck, Doc, Sheet.
  `#/knowledge?tab=made&f=<id>` redirects to `#/artifacts/<id>`. One share model (the 3-level `ShareDialog`,
  `components/Share.jsx`) for all types.
- **List:** PageHeader "Artifacts" / "Dashboards and docs Raya made", primary "New artifact" (`N`) as a menu
  of the recipes plus "Pipeline scorecard" (keeps `Artifacts.jsx:56-58`). Tabs: All, Created by me,
  Shared with me (counts). Toolbar: search, Type select, Sort (Recent, Name), grid/list.
  List view: table with Name, Type, Access, Owner, Updated (Geist Mono), row menu.
- **Poster, not iframe:** `ArtifactPoster` renders from data, not HTML: the artifact's first 3 KPI tiles at
  readable size (label 11/14, value Geist Mono 18/24) on `--muted`, or a type illustration for decks, docs and
  sheets. No iframe, no stylesheet scan, no `getComputedStyle` per card. The download keeps `pageDoc`.
- **Detail page (Detail archetype):** TopBar crumb "Artifacts / Pipeline health". PageHeader: title (H1, real
  size), meta line "Dashboard · Only you · Updated 2h ago", actions: Share (primary), Refresh (icon button with
  tooltip, spins only when pressed), More (Copy link, Download, Details, Delete last). Body max 1200px
  (dashboards need the width; today 760, `styles.css:352`). Details open a right Sheet (reference info, not a
  decision), not a Modal; the "Replay" record row moves under a "Technical" disclosure at the bottom of that
  Sheet. No access: EmptyState with lock icon, "You cannot open this", reason, "Back to Artifacts".

### 4.6 Knowledge target

- **PageHeader:** "Knowledge" / "What Raya answers from". Action: "Upload files" (secondary) on the Files tab.
- **PageTabs:** Facts (5 of 5 done shown as "3 of 5" count), Files (n), Sources (n connected).
- **Toolbar search on every tab** ("Search facts and files", `/`): replaces the "Search your knowledge" section
  (`KnowledgeBase.jsx:139-154`). Results list the matching text with its source as a chip; same word matching.
- **Facts tab:** one bordered list of 5 rows (not a card grid): row = label 14/20 semibold + status badge
  (Added / Missing) + 2-line preview or the hint in muted italic-free text + "Edit" ghost button. Editing
  expands the row in place into a textarea (min 4 rows, sample emails 10 rows) with Save (`Cmd+Enter`) and
  Cancel (`Esc`). Usage line "Used in 3 answers this week" under the preview. Members see one row: "Only
  managers and admins can see these facts."
- **Files tab:** Collection in list view by default (FileRow), grid toggle available. Drop zone covers the
  list on drag (keeps the `knowledge-docs.over` idea), "Upload files" opens the picker. Remove from the row menu
  with Undo toast instead of the inline Remove/Keep pair.
- **Sources tab:** a read-only status table: Source, What Raya reads, Status badge (Synced 2h ago / Stale /
  Not synced yet / Not connected / Coming soon), action "Manage" or "Connect" that opens the Connectors detail
  Sheet for that app directly (no hop through `/agents/connectors`). This tab shows freshness; Connectors owns
  connecting.
- **Delete:** `components/KnowledgeDocs.jsx`, the unreachable branches in `Vault.jsx:45`, and
  `styles/knowledge.css:1-9`.

### 4.7 Get started target

- Column 760px centred (a checklist is read top to bottom; it is the one page here that should be narrow).
- PageHeader: "Set up Raya" / "5 of 10 done", Get help as a ghost button. A thin 4px progress bar under the
  header (one bar, not 10 segments).
- The **Up next card merges into the list**: the next step's row expands (highlighted with `--accent` fill,
  description visible, primary button "Start" with `Enter`, "Skip for now" ghost). Other open rows show a quiet
  "Start". Done rows collapse to one line with a check. Saves ~170px and removes the duplicate.
- Group headers: label + "4 of 4" in Geist Mono. Finished state keeps the peak-end card.

### 4.8 Threads target (List archetype)

- PageHeader "Threads" / no description needed, primary "New thread" (`N`).
- PageTabs: Active, Loops, Archived, each with a count including 0 (fix `ui.jsx:241`).
- Toolbar: search left ("Search threads", `/`).
- Rows 56px in one bordered list: title 14/20 medium (pin icon bulk when pinned), status badge or output chip,
  time right in Geist Mono 12. Up/Down moves, Enter opens, `.` opens the row menu (Rename, Pin, Archive).
- EmptyState at the top of the list area.

### 4.9 Sign in target (Auth archetype)

- Centred card 400px, padding 32, radius 16, on `--background`; logo mark 32 above the H1 (24/32 semibold),
  brand word removed from the card (the mark is enough).
- Segmented "Start free / Sign in" stays (it switches panels). Buttons 40px, full width; Google primary.
- Trust line under the card 12/16 muted.
- Prototype controls ("Start as new user", "Switch to repeat user", "Skip 10 minutes") move to a dev-only
  "Prototype" menu fixed bottom-left of the viewport, rendered only when `import.meta.env.DEV` or a
  `?prototype=1` flag is set.
- Light and dark both checked; the card must not rely on a border alone in dark (use `--card` against
  `--background`).

### 4.10 Keyboard and micro-interactions (this slice)

| Keys | Where | Does |
|---|---|---|
| `/` | Collections, Threads, Memory, Knowledge | Focus the toolbar search |
| `N` | Artifacts, Threads, Members, Data model | Open the page's New action (never a write by itself) |
| Arrows, Home, End | Card grid and lists | Roving focus between cards or rows (one tab stop per grid) |
| `Enter` | Card or row | Open it |
| `.` | Card or row | Open its More menu |
| `Cmd+,` | Global | Open Settings |
| `Cmd+S` | Settings, Knowledge fact editor | Save |
| `Cmd+Enter` | Fact editor, Filters popover | Save or apply |
| `Cmd+Z` | While an Undo toast is visible | Undo |
| `Esc` | Top layer only; on a Settings page with no layer, back to app | Close |

Motion (foundation tokens): hover 120ms, toast and SaveBar 180ms enter, Sheet 240ms enter and 180ms exit,
reduced motion swaps slides for fades. Switch state changes are instant visually with the toast as the
confirmation. Copy buttons swap to a check for 1.2s and announce "Copied".

### 4.11 Icons (Iconsax, linear by default, bulk only when selected)

Sidebar: Knowledge `book`, Artifacts `document-text`, Connectors `link-2`, Settings `setting-2`. Settings nav:
General `buildings-2`, Members `people`, Territories `global`, Quotas `chart-square`, Lead routing `routing-2`,
Write rules `shield-tick`, Pause writes `pause-circle`, Audit log `clipboard-text`, Mail and calendar `sms`,
Data model `data`, Field mapping `arrange-square`, Salesforce org `cloud-connection`, Access `lock`,
Access trace `search-status`, Trash `trash`, Plan `crown`, Credits `wallet-2`, Profile `user`,
Notifications `notification`, Writing style `edit-2`, Memory `cpu`, Data and privacy `security-safe`.
Every name must be checked against the Iconsax Pro set once the Iconsax MCP is connected; replace any miss
with the closest linear glyph and record it in `icons/map.ts`.

---

## 5. Component needs

### 5.1 Shared components this slice requires (shadcn base, owned in `src/components/ui/`)

`Button`, `Input`, `Textarea`, `Select`, `Switch`, `ToggleGroup` (segmented), `RadioGroup`, `Tabs`, `Badge`,
`Card`, `Sheet`, `Dialog`, `AlertDialog`, `DropdownMenu`, `Popover`, `Command` (filters with search),
`Tooltip`, `Separator`, `Skeleton`, `Sonner` toasts (with action), `Table`, `Alert`, `Avatar`, `Progress`,
`Label`, `ScrollArea`.

### 5.2 Patterns (owned in `src/components/patterns/`)

| Pattern | Replaces | Notes |
|---|---|---|
| `PageHeader` | `PageHead` (`components/PageHead.jsx`), `.page-hero` hand-rolls in Knowledge, Get started, Threads, Artifact detail | title, description, actions slots; max 1 primary |
| `PageTabs` | `Tabs` with `page-tabs` / `settings-tabs` / `crm-bar` | counts always shown, sentence case |
| `Toolbar`, `SearchInput`, `FacetSelect`, `ViewToggle`, `FilterBar` | `files-tools`, `knowledge-base-tools`, `plugin-catalog-hero-row`, `crm-search` | one search shape |
| `CollectionGrid` + `GroupHeader` | `CardGrid` (`components/Cards.jsx:11`), `files-grid`, `plugin-catalog-grid` | grouping, sticky headers, roving focus |
| `CollectionCard` (Entity, Preview, File variants) | `ActionCard`, `PreviewCard`, `ConnectedRow`, `FileCard`, `kb-card` | one base, three slots |
| `ArtifactPoster` | `ArtifactThumb` iframe | data-driven, no iframe |
| `EmptyState` | `Empty` (`ui.jsx:391`), `.empty` in Chats | top-aligned |
| `SettingsLayout`, `SettingsNav` (config driven) | `set-page`, `set-top`, `SettingsNav.jsx` SECTIONS + tabs | flat groups |
| `SettingsSection`, `SettingsRow` (inline, field) | `SettingsSection` (`ui.jsx:300`), `set-card`, `notif-sec`, `Row` (`Preferences.jsx:88`), `Field` (`Settings.jsx:97`) | label-left grid |
| `SaveBar` + `useDirtyForm` + `useUnsavedGuard` | `SectionSave`, per-card Save buttons | Cmd+S, discard prompt |
| `useAutosaveSetting` | `useAutosave` (`Preferences.jsx:22`) | toast with Undo, Cmd+Z |
| `CopyField` | `CopyField` (`ui.jsx:317`) | as inline row |
| `PictureField` | `PictureRow` (`Settings.jsx:102`) | field row |
| `StatusBadge` + `toneFor()` | `kb-status`, `chip new/warn`, `plugin-catalog-state`, `status running` | one tone map |
| `DetailSheet` | `AppDetail` modal, `AppDrawer`, `FileView` side panel, artifact Details modal | one container per object |
| `ChecklistRow` | `setup-guide-step`, `SetupSteps` `set-line` | Get started only |
| `AuthCard` | `AuthShell` | plus dev-only `PrototypeMenu` |

### 5.3 Folder mapping (old to new)

```
src/features/
  knowledge/   KnowledgePage.jsx, FactsTab.jsx, FilesTab.jsx, SourcesTab.jsx, useKnowledgeSearch.js
               <- components/KnowledgeBase.jsx, pages/Vault.jsx (Knowledge parts); delete KnowledgeDocs.jsx
  artifacts/   ArtifactsPage.jsx, ArtifactPage.jsx, ArtifactPoster.jsx, ArtifactDetailsSheet.jsx
               <- pages/Artifacts.jsx, pages/Files.jsx (merged), components/Share.jsx (kept)
  connectors/  ConnectorsPage.jsx, ConnectorCard.jsx, ConnectorSheet.jsx
               <- pages/Workspace.jsx:224-404 (Connectors, AppCard, AppDetail, ConnectedRow), AppDrawer
  settings/    SettingsLayout.jsx, settingsNav.config.js, pages/<id>.jsx (one file per route id)
               <- pages/Settings.jsx, components/SettingsNav.jsx, pages/Preferences.jsx, Billing.jsx,
                  CrmSettings.jsx, Admin.jsx, TeamSetup.jsx, Platform.jsx; Memory from pages/Vault.jsx:53-163
  onboarding/  GetStartedPage.jsx <- pages/Guide.jsx
  threads/     ThreadsPage.jsx <- pages/Chats.jsx
  auth/        SignInPage.jsx, InvitePage.jsx, LinkSent.jsx <- pages/Auth.jsx
```

CSS to retire when each page moves: `styles/knowledge.css`, `files.css`, `artifact.css`, `cards.css`,
`guide.css`, `connections.css` (plugin-catalog parts), `settings-layout.css`, `crm-settings.css`, `plans.css`,
and every `.set-*`, `.kb-*`, `.plugin-catalog*`, `.files-*` rule in `system.css`, `theme.css`, `focus.css`,
`geometry.css`, `controls.css`, `content-area.css`, `devrev.css`, `styles.css`. Data and store logic
(`src/artifacts.js`, `src/knowledge.js`, `src/connect.js`, `src/memory.js`, `src/billing.js`, `src/admin.js`)
moves verbatim; only views change.

### 5.4 Acceptance checks for this slice

- Every route listed in section 2 renders with TopBar, PageHeader and (where relevant) PageTabs and Toolbar.
- No settings page shows a Save button while pristine; every text change shows the SaveBar; every discrete
  change shows an Undo toast.
- Settings content column is 960px max at 1440 on every page; no width change when moving between pages.
- No floating element covers content at 1440, 1280, 1024 and 390.
- Connectors, Artifacts and Knowledge Files use the same `CollectionCard` base; cards in a row share a height.
- Artifacts list renders zero iframes.
- Keyboard: `/`, `N`, arrows, `Enter`, `.`, `Cmd+S`, `Esc` work as in 4.10; every icon-only control has a tooltip.
- Light and dark checked for each page; no em dashes in any string.

---

## 6. Open questions (owner decides)

1. **Merge "Made by Raya" into Artifacts?** Recommended yes (section 4.5). It changes where RFP outputs open
   (`RfpCard.jsx:32`).
2. **Remove the floating Ask Raya pill from content pages** and open Ask from the TopBar (`Cmd+J`)? Recommended
   yes; this is a shell decision shared with the shell slice.
3. **Settings content: centred 960 column with label-left rows** (recommended) or left-aligned narrow column as
   today?
4. **Save model:** autosave for discrete controls plus one page-level Save bar for text (recommended), or explicit
   Save everywhere?
5. **Team chat on the Members page** (`Settings.jsx:255`): move it to Threads or Agents? It is not a setting.
6. **Support form**: keep a Settings route or move to a Help Sheet from the sidebar (recommended)?
7. **Knowledge Sources tab**: keep as a read-only freshness view (recommended), or drop it and rely on Connectors?
8. **Prototype controls on sign in**: dev-only menu (recommended), or keep them visible for demos with a
   `?prototype=1` flag on by default in the demo build?
9. **Memory placement:** stays under Your account (current, per `docs/settings-first-principles.md` section 7), or
   moves to Knowledge as a personal tab? This report keeps it in Settings.
