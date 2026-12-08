# 07. Navigation and information architecture

Slice owner: navigation and IA. Scope: which surface every object and action opens in (page, side sheet, dialog, popover, inline, command palette), the URL schema, Back, Esc and browser back, breadcrumbs, list-state restore, record paging, the sidebar's active state, and the target route tree.
Out of scope (owned elsewhere): sidebar visuals and the top bar (01), page visuals (02 to 04), tokens and component APIs (05), motion (06), unsaved-changes guards, drafts, undo and the search model (08). Where Back or Esc must ask before discarding work, this report says "the unsaved-changes guard (see 08)" and stops there.
Status: planning only. Nothing under `src/` was changed.

Sources read: `src/App.jsx`, `src/ia.js`, `src/store.jsx:1460-1462, 2271-2277`, `src/components/Shell.jsx`, `PageHead.jsx`, `SidePanel.jsx`, `ui.jsx:82-108`, `ReviewTable.jsx`, `RecordViews.jsx`, `RecordHero.jsx`, `DealWork.jsx`, `DealSignals.jsx`, `Suggestion.jsx`, `SectionTabs.jsx`, `ModuleTabs.jsx`, `pages/Crm.jsx`, `AccountsHub.jsx`, `Meetings.jsx`, `Agents.jsx`, `AgentChat.jsx`, `Automations.jsx`, `Journeys.jsx`, `Review.jsx`, `Today.jsx`, `Workspace.jsx`, `Files.jsx`, `Events.jsx`; peer reports 01 to 06; `docs/sidebar-ia.md`, `docs/ia-*.md`; screenshots in `shots/` and the user's `1.png` to `11.png`; HIMS UI godbook (`architecture.md` section 3, `forms-and-drawers.md` sections 1 and 2, `page-anatomy.md`, `interaction-accessibility.md`).

---

## 0. The answer in one screen

The user asked: in Deals a card opens a subpage, many actions branch from it, and it is not clear where each one goes or how to get back. The fix is one rule set, applied everywhere:

1. **Records peek, workspaces open.** Clicking a CRM record (deal, company, person, lead, meeting, task) in a list or board opens a **right side sheet** over the list. The list stays put. "Open full page" (⌘↵) goes to the record page. Workspace objects (events, agents, automations, artifacts, threads, jobs) open as **full pages**, because you work inside them.
2. **One sheet at a time, two levels deep.** Anything you open from inside a sheet **replaces the sheet's content** with a back chevron (level 2). A third level is never a sheet: it **promotes to a full page**. No drawer ever sits on a drawer.
3. **Related objects on a full page open as a sheet, not a new page.** The company on a deal, the person in Roles, a meeting in the Meetings tab: each opens a sheet over the deal page, so you never leave Deals by accident. ⌘-click still opens the full page in a new tab.
4. **Dialogs only for short, blocking tasks.** Create (up to 6 fields), confirm, rename. A dialog never shows an object and never links away.
5. **Every sheet is a URL.** `?peek=deal:006X`, `?peek=deal:006X~compose`, `?inbox=needs`. Refresh, share and browser back all work. Browser back and the in-app back do the same thing.
6. **Back returns you to exactly where you were.** The list's view, search, filters, sort, layout and scroll live in the URL or are restored from history. The row you opened is focused and highlighted.
7. **One approval surface.** The Inbox sheet (today "Notifications") is the only place things wait for you. The `#/review` page, `#/for-review`, the agent card's Approve, the Deals "N suggestions" button and the "Found in email" banner all open it, scoped. `/inbox` is its full-page form.
8. **Clean paths, one redirect table.** Move from the hand-rolled hash router to TanStack Router: hash history first (no hosting change), browser history second. The ~40 legacy redirects become one tested table where every old link reaches its final page in one `replace` hop.

---

## 1. Current navigation map

### 1.1 How navigation works today

| Mechanism | Where | Behavior that matters |
|---|---|---|
| Router | `store.jsx:2271-2277` `parseHash`, `:1461` `hashchange` listener | Hash only. `route = { path, parts, query }`. No route table, no params, no loaders |
| Navigate | `store.jsx:1462` `go = path => window.location.hash = path` | Always a push. There is no `replace` and no `back` in the API, so every in-app Back, breadcrumb, tab switch, record pager step and view change adds a history entry |
| Route to page | `App.jsx:313-361` | One long if/else chain on `p0`, `p1`, `p2` |
| Titles | `App.jsx:88-134` `viewTitle` | Separate from the route chain; must be kept in sync by hand |
| Known routes | `App.jsx:138-142` | 42 first segments, 13 of them legacy-only |
| Redirects | `App.jsx:189-283`, plus `Settings.jsx:61-64`, `AgentChat.jsx:52`, `model.js:346` `remapRoute` | ~40 rules in ~22 effects. Most use `window.location.replace`; 3 use `go` (push), which creates Back traps (1.6) |
| Module home | `ia.js:13-21` `MODULES`, `:23-32` `homeOf` | Correct idea: one home per object, used by breadcrumbs, sidebar and Back. Only records use it |
| Sidebar active row | `Shell.jsx:185-186` `ROW_OF`, `navOf`; `:196` `homeOf`; `SectionTabs.jsx:15` `SECTION_OF` | Three lookup tables plus two special cases |
| Page header Back | `PageHead.jsx:18` `back` prop | `go(back)`: a push to a hard-coded path, not a history back |
| Overlays | 9 different implementations (1.4) | Only 2 are URL-driven (`Agents.jsx:242,316` `?a=`; `Files.jsx:36,71` `?f=`) |

### 1.2 Every route

Depth = clicks from the sidebar. "Reached from" lists the main entry points; the full call list (261 `go(` calls) is summarized in 1.5.

| Route | Renders (`App.jsx`) | Reached from | Depth | Sidebar lights | Notes |
|---|---|---|---|---|---|
| `#/home` | `Home` (Workspace) `:317` | Sidebar, logo, 18 `go('/home')` calls | 1 | Home | Home's "Meetings" button goes to `/meetings`, which redirects into Companies (`Today.jsx:72`) |
| `#/welcome` | `Home` + `Welcome` overlay `:317, :399` | First run | 1 | Home | Overlay, not a route of its own |
| `#/brief` | `Brief` `:318` | Sidebar foot, Shell chat `:418-419` | 2 | none | Unlit: not in `ROW_OF` |
| `#/review?tab=` | `Review` page `:319` | 18 `go('/review')` calls: Home "Review all" (`Today.jsx:46,48`), agent job page (`Agents.jsx:701,706`), drawer link (`ReviewTable.jsx:130`), `AgentChat.jsx:157`, `Brief.jsx:259`, more | 2 | none | Orphan page: not in the sidebar, duplicates the Notifications drawer (1.7) |
| `#/chat/:id` | `Chat` `:320` | Recents, `#/chats`, Home, skills, runs | 2 | none | |
| `#/chats` | `Chats` `:357` | Recents "All", Agents | 2 | none | Title "Threads" (`App.jsx:131`) but path is `chats`; tabs local, not in URL (`Chats.jsx:41`) |
| `#/team/:id` | `TeammateChat` `:328` | Agent card, Jobs, Activity | 2 | Agents | `?job=` focuses a job, `?approve=1` opens an approval |
| `#/team/new` | `NewChat` `:327` | Agents | 2 | Agents | |
| `#/team-thread/:id`, `/new` | `TeamThread(s)` `:326` | Home composer, Agents | 2 | Agents | Bare `/team-thread` redirects to `/chats` |
| `#/agents` and `/agents/:tab` | `Agents` `:330` | Sidebar | 1 | Agents | Tabs: `team`, `jobs`, `runs` (labelled Activity), `marketplace` (labelled Library), aliases `explore`, `skills` (`Agents.jsx:51-56`) |
| `#/agents/explore?a=` | `Agents` + `TemplateModal` (`explore-panel`) | Library cards | 2 | Agents | URL-driven sheet. Close pushes a new entry (`Agents.jsx:316`) |
| `#/agents/new?kind=` | `NewOutbound` `:322` | New job menu (`Agents.jsx:38-39`) | 2 | Agents | Full-page builder; Back goes to `/agents/jobs?kind=` (`Outbound.jsx:344,367`) |
| `#/agents/a/:id/settings` | `AgentDetail` `:325` | Jobs row (`Agents.jsx:175`) | 3 | Agents | Back to `jobPath(a)` (`Agents.jsx:679`) |
| `#/agents/a/:id` | `AgentChat`, which redirects to `/team/:mate?job=` (`AgentChat.jsx:52`) | Old links | 2 | Agents | Redirect inside a page |
| `#/accounts?tab=` | `AccountsHub` `:331` | Sidebar | 1 | Companies | Tabs: companies, people, leads, meetings, homed custom objects (`ia.js:37`) |
| `#/accounts/:id` | Redirect to `/crm/companies/:id` (`:207`), also rendered at `:331` | 5 live callers (`Events.jsx:332,448`, `Journeys.jsx:312`, `Signals.jsx:84`, `SignalPlays.jsx:174`) | 2 | Companies | Live code still links to a legacy path |
| `#/customers` | `Customers` `:349` | Not in sidebar, not in the hub's tabs | 2 | Companies | Its own `SectionTabs` ("All companies", "Customers", `SectionTabs.jsx:9`) disagrees with the hub tabs |
| `#/pipeline?tab=&view=&layout=` | `RecordIndex` (deals, board) `:333-335` | Sidebar | 1 | Deals | Only `view` and `layout` are read from the URL; search, filters, sort and selection are local state (`Crm.jsx:86-98`) |
| `#/crm/:slug/:id?tab=&hist=&thread=` | `RecordPage` `:346` | Board, table, search, inbox, Home, chat, related lists | 2 | `homeOf` module | The record page for deals, companies, people, leads, custom objects |
| `#/crm/:slug` | `RecordIndex` only for sidebar custom objects, else redirect (`:215-218`) | Sidebar custom rows | 1 | that row | |
| `#/events?tab=` | `Events` `:340` | Sidebar | 1 | Events | Tabs events, attendance |
| `#/events/:id?tab=` | `Events` detail | Event card | 2 | Events | Back `/events` (`Events.jsx:179`); tabs in URL (`Events.jsx:45`) |
| `#/meetings/:id` | `Meetings` detail `:355` | Home "Prep", Meetings tab, deal Meetings tab (`RecordViews.jsx:387`), provenance (`:558`), sidebar meeting card (`Shell.jsx:133`) | 2 to 4 | Companies | Breadcrumb Companies › Meetings › meeting (`Meetings.jsx:129,194`) |
| `#/tasks` | `Tasks` `:336` | Home "Tasks" | 2 | none | Unlit |
| `#/pipeline-review` | `PipelineReview` `:337` | Home Forecast Analyst row (`Today.jsx:50`) | 2 | none | Unlit; belongs to Deals |
| `#/cycle` | `Cycle` `:358` | Deals header (`Crm.jsx:150`) | 2 | none | Breadcrumb says Deals › Sales cycle (`Cycle.jsx:23`) but the sidebar does not light Deals |
| `#/signals` | `Signals` `:341` | Automations tab | 2 | Automations | `SectionTabs` |
| `#/automations?templates=` | `Automations` `:353` | Sidebar | 1 | Automations | |
| `#/automations/new?p=` | `Automations` new | Menu (`Automations.jsx:86`), Agents (`Agents.jsx:252,275`) | 2 | Automations | Full page for a one-textarea task (02, line 113) |
| `#/automations/:id` | `Automations` detail | Row | 2 | Automations | Tabs local state, not in URL (`Automations.jsx:369`); run detail is a private `Drawer` (`:771, :784`) |
| `#/journeys/:id?tab=`, `#/journeys/r/:id` | `PlayPage`, `RunPage` `:351` | Jobs, runs | 3 | none | Bare `/journeys` redirects to `/agents/jobs`, yet 2 Backs point at it (`Journeys.jsx:154,164,304`) |
| `#/plays/:id` | `Plays` (Growth plan) `:352` | Journeys | 3 | none | Back `/plays` redirects twice (1.6) |
| `#/skills/:id`, `/skills/new` | `Skills` `:354` | Library | 3 | Agents | Breadcrumb root "Skills" goes to `/skills`, which redirects (`Skills.jsx:284,445`) |
| `#/knowledge?tab=&f=` | `Vault` `:348` | Sidebar | 1 | Knowledge | `?f=` opens `FileView` sheet (`Files.jsx:71`) |
| `#/autofill/:id` | `Autofill` `:353` | Knowledge | 2 | Knowledge | Comments open a `SidePanel` (`Autofill.jsx:136`) |
| `#/artifacts`, `/artifacts/:id` | `Artifacts` `:347` | Sidebar, chat chips (`Shell.jsx:281`) | 1, 2 | Artifacts | |
| `#/connectors?cat=` | `Connectors` `:345` | Sidebar | 1 | Connectors | App detail is a `Modal`, Manage is `AppDrawer`, which is also a `Modal` (`ConnectSheet.jsx:192-216`) |
| `#/import?object=` | `Import` `:356` | Deals header, settings | 2 | none | |
| `#/get-started`, `#/build`, `#/setup` | `Guide`, `Build` | User menu, sync | 2 | none | `setup` renders `Build` (`:350`) |
| `#/activity?f=` | `ActivityPage` `:342` | Drawer footer "Activity log" | 2 | none | Second page called Activity (the Agents tab is also "Activity") |
| `#/settings/:section` | `Settings` `:360` | User menu, many deep links | 1 | Settings mode | Sidebar swaps to settings nav; back row returns to `raya_settings_back` (`Shell.jsx:166-170`, `App.jsx:259`) |
| `#/demo`, `#/tokens`, `#/signin`, `#/invite/:code` | outside the shell | | | | |

### 1.3 Every overlay and in-place expansion

| Surface | Implementation | Opened by | URL? | Esc | Notes |
|---|---|---|---|---|---|
| Notifications (approvals) drawer, 640px | `ApprovalsDrawer`, own CSS (`ReviewTable.jsx:80-137`) | Sidebar row, phone bell, `openApprovals()` from 9 files, `#/for-review` | No (event bus `raya:approvals`, `App.jsx:160`) | Only while focus is inside (`onKeyDown` on the overlay, `:96`) | No focus trap (02 P17). Record links close it and navigate (`:110`) |
| Side panel, 440/560/640 | `SidePanel.jsx:11` | File viewer (`Files.jsx:142`), questionnaire comments (`Autofill.jsx:136`) | File: `?f=`; comments: no | Yes | The only shared sheet |
| Template detail | `explore-panel` (`Agents.jsx:446-482`) | Library card | `?a=` | Yes | Closing pushes (`:316`) |
| Automation run | private `Drawer` (`Automations.jsx:784`) | Runs table row | No | Yes | Third drawer CSS (`automation-drawer`) |
| Agent settings panel | local `SidePanel` component (`AgentChat.jsx:359`) | Gear in chat | No | | Same name as the shared one, different thing: an in-page docked panel with its own back chevron (`:365`) |
| Ask Raya | `SideChat` docked right (`App.jsx:393`) | Ask pill, Cmd J | No | | Persistent across pages (shell slice) |
| Modals | `Modal` (`ui.jsx:82`), 72 call sites | Create, edit, filters, merge, connect, share, message | Only `?new=1` on journeys via redirect | Yes, with discard ask | `FilterSheet` and `ConnectSheet` and `AppDrawer` are all `Modal`s despite their names |
| Popovers and menus | `Menu` (`ui.jsx` menu), `record-view-popover` (`RecordViews.jsx:24-36`), `HistoryButton` (`:467`), `ProvMark` (`:537-585`) | Row kebabs, view options, field history, provenance | No | Yes | Provenance popover navigates on pick (`:558`) |
| Inline expansions | Home meeting row (participants + Record toggle, `6.png`), "How Raya got here" (deal Overview), Properties "See N more" (`Crm.jsx:357`), done tasks (`RecordViews.jsx:446`), email thread highlight (`?thread=`, `RecordViews.jsx:369`) | Click | `?thread=` only | n/a | |
| Command palette | `GlobalSearch.jsx` | Cmd K, sidebar Search | No | Yes | Results navigate with `go` |
| Shortcut sheet | `ShortcutSheet` (`Shortcuts.jsx:43`) | `?` | No | Yes | |

Count: **5 drawer implementations** (ApprovalsDrawer, SidePanel, explore-panel, automation Drawer, AgentChat panel) and **2 things called sheets that are modals**. Same job, five looks, five Esc behaviors.

### 1.4 Nested flows, with depth

Depth counts surfaces stacked or pages pushed from the sidebar entry. "Lost" means the user ends somewhere they did not choose.

| # | Flow (today) | Depth | What goes wrong |
|---|---|---|---|
| F1 | Deals board › deal page › Meetings tab › meeting page › "Send agenda" › toast "Open" › `go('/for-review')` › **Home** + drawer | 5 | Opening the meeting jumps to the Companies module (sidebar and breadcrumb switch, `Meetings.jsx:194`). "Open approvals" then redirects to Home (`App.jsx:240`, callers `Meetings.jsx:100,184,189,236,348`). Closing the drawer leaves you on Home, two modules away from the deal |
| F2 | Deals board › deal page › company link › company page › "Message company" (modal) › toast "Open" › drawer | 5 | Module switch to Companies (`Crm.jsx:456`); this time "Open" opens the drawer in place (`RecordHero.jsx:91`), unlike F1 |
| F3 | Deals board › deal page › Emails tab › an email | 3 | Dead end. Emails are not clickable, cannot be replied to, and the deal page has no "Email" action at all (`RecordViews.jsx:367-381`). Company and person pages do (`RecordHero.jsx:136`) |
| F4 | Deals board › deal page › Roles › a person | 3 | Dead end. Names are plain text (`DealSignals.jsx:48`) |
| F5 | Deals board › deal page › Files tab › a file | 3 | Dead end. No preview, although Knowledge has a file viewer sheet (`Files.jsx:142`) |
| F6 | Deals board › deal page › provenance mark › popover › "Open" | 3 to 4 | Goes to `?tab=emails&thread=` (inline highlight, same page) or to `/meetings/:id` (module switch) depending on the source (`RecordViews.jsx:558`) |
| F7 | Deals › "6 suggestions" › drawer (whole inbox, not just deals) › group header › deal page | 3 | The drawer is not scoped to Deals; picking a record closes it and pushes a page (`ReviewTable.jsx:110`) |
| F8 | Deals › "Found in email: Review" banner › dialog › "Create deal" › deal page | 3 | A third review container (`FoundInEmail.jsx:38`) |
| F9 | Home › From your team › "Outbound Prospector" row › `/review` page | 2 | Same kind of item as the "Record changes" row next to it, which opens the drawer (`Today.jsx:39` vs `:48`) |
| F10 | Agents › card "Approve" › teammate chat `?approve=1` | 2 | A fourth place to approve the same drafts (`Agents.jsx:170`) |
| F11 | Home › "Meetings" › `/meetings` › redirect › Companies › Meetings tab | 2 | A Home button lands in the Companies module (`Today.jsx:72`, `App.jsx:238`) |
| F12 | Agents › Jobs › job › job settings › Back | 3 | Back goes to `jobPath(a)` (the chat), not to Jobs (`Agents.jsx:679`) |
| F13 | Agents › Jobs › journey › run page › Back › journey › Back › `/journeys` › redirect › `/agents/jobs` | 4 | Works by accident through a redirect (`Journeys.jsx:154,164,310`) |
| F14 | Deals › deal page › next › next › next › browser Back ×3 | n | Each pager step pushes (`Crm.jsx:446-447`); Back walks every record. The pager order is the whole object list (`recordsOf`, `Crm.jsx:406`), not the filtered, sorted view you came from |
| F15 | Deals (filtered, searched, scrolled) › deal › breadcrumb "Deals" | 2 | Search, filters, sort and scroll are lost (local state, `Crm.jsx:86-97`; scroll reset on hub tabs, `AccountsHub.jsx:16`). Browser Back then returns to the deal, not the list (the crumb pushed) |

### 1.5 Findings

**Dead ends**
- D1. Deal Emails tab: no open, no reply, no compose (`RecordViews.jsx:367-381`). The deal is the object reps email about most.
- D2. Deal Roles: people are not links (`DealSignals.jsx:48`).
- D3. Record Files tab: no preview (`RecordViews.jsx:458`).
- D4. `PageGuard.jsx:22` "Back to Today" points at `#/today`, which redirects to Home.
- D5. Event leads and signals link to `/accounts/:id` (legacy) instead of the person or lead they are about (`Events.jsx:332,448`, `Signals.jsx:84`).

**Back is inconsistent**
- B1. In-app Back is a push to a fixed path (`PageHead.jsx:18`), so it never equals browser back. After in-app Back, browser Back returns to the page you just left.
- B2. Back targets that redirect: `/journeys` (3 places), `/plays` (2), `/team-thread` (2), `/journeys?tab=signal` (2, lands on Jobs and drops the tab), `/skills` (5 breadcrumb and back links).
- B3. Two redirects push instead of replace (`App.jsx:189` bare `#/`, `#/chat`; `:267` `/agents/templates`; `Settings.jsx:64` `usage`). Browser Back from Home after landing on `#/` loops back to Home.
- B4. Overlays that are URL-driven close with a push (`Agents.jsx:316`, `Files.jsx:71`), so browser Back reopens the sheet you just closed.
- B5. Settings has its own back model (`sessionStorage` `raya_settings_back`), unrelated to history.
- B6. Job settings Back goes to the chat, not the list you came from (F12).

**The same object opens differently from different places**

| Object | Ways it opens today |
|---|---|
| Pending approvals (drafts, record changes) | Notifications drawer; `/review` page; agent chat `?approve=1`; record page Suggestions section; deal Approvals tab; Home rows (drawer or page); "Found in email" dialog |
| Meeting | Full page from 5 entry points, always switching to Companies; inline expansion on Home (`6.png`) |
| Company | Full page via `/crm/companies/:id` or `/accounts/:id` (redirect); link styles differ |
| Approvals entry | `openApprovals()` in place (9 callers) vs `go('/for-review')` that leaves the page (6 callers) |
| Run of a job | Teammate chat `?run=` (`Agents.jsx:360`), `/journeys/r/:id` page, automation run drawer, `/chat/:runChatId` (`Agents.jsx:638`) |
| A file | Knowledge sheet with preview; record Files tab with nothing |
| Tabs | URL tabs (deal record, events, journeys, hubs) vs local tabs (automation detail, skill detail, chats, drawer) |

**Redirects that signal IA churn** (all in `App.jsx` unless noted). 40 rules over 4 weeks; 5 are chains of 2 or 3 hops.

| Old | Lands on | Line | Chain |
|---|---|---|---|
| `#/`, `#/onboarding`, `#/chat` | `/home` (push) | 189 | |
| `#/apps`, `/agents/connectors`, `/agents/marketplace?sec=connectors` | `/connectors` | 192 | |
| `#/plays/signal-new`, `#/plays?tab=signal` | `/automations?templates=signals` | 194 | |
| `#/preferences` | `/settings/profile` | 196 | |
| `#/people` | `/contacts` then `/accounts?tab=people` | 198, 208 | 2 hops |
| `#/calls` | `/meetings` then `/accounts?tab=meetings` | 200, 238 | 2 hops |
| `#/accounts/:id` | `/crm/companies/:id` | 207 | |
| `#/contacts` | `/accounts?tab=people` | 208 | |
| `#/opportunities[/:id or ?o=]` | `/crm/deals/:id` or `/pipeline` | 209 | still linked from 4 places (`Outputs.jsx:375,459`, `Brief.jsx:70`, `Assist.jsx:58`) |
| `#/crm` | `/pipeline` | 212 | |
| `#/crm/events/:id` | `/events/:id` | 214 | |
| `#/crm/:slug` (list) | the module tab, with `layout=table` for deals | 215-218 | |
| `#/journeys` | `/agents/jobs` | 221 | |
| `#/agents/jobs?kind=custom`, `/agents/marketplace?sec=automations` | `/automations` | 222-223 | |
| `#/agents/new/custom` | `/automations/new` | 225 | |
| `#/agents/a/:id` (automation) | `/automations/:id` | 227 | |
| `#/agents/a/:id` (job) | `/team/:mate?job=` | `AgentChat.jsx:52` | inside a page |
| `#/skills` | `/agents/skills` | 228 | |
| `#/reports`, `#/dashboards` | `/home` | 230 | |
| `#/team-thread` | `/chats` | 237 | |
| `#/meetings` | `/accounts?tab=meetings` | 238 | |
| `#/upnext`, `#/today` | `/home` or `/tasks` | 239 | |
| `#/for-review` | `/home` + drawer, or `/activity` | 240 | leaves the page |
| `#/sequences[/:id or /new]` | `/journeys/:id?tab=` or `/journeys` then `/agents/jobs` | 247-251 | 2 hops |
| `#/plays/:id` (journey), `/plays/r/:id` | `/journeys/...` | 256 | |
| `#/plays/:id` off Growth plan | `/journeys` then `/agents/jobs` | 257 | 2 hops |
| `#/files`, `#/vault`, `#/knowledge?tab=memory`, `#/autofill` | Knowledge tabs or `/settings/memory` | 262-266 | |
| `#/agents/templates` | `/agents/explore` (push) | 267 | |
| `#/agents/outbound|inbound|custom` | `/agents/jobs?kind=` or `/automations` | 269 | |
| `#/settings`, `/settings/usage`, `/settings/connectors` | `/settings/workspace`, billing, `/connectors` | `Settings.jsx:61-64` | |
| old record ids | new ids | 283, `model.js:346` | |

Live code still links into 9 of these (`/accounts/:id`, `/opportunities`, `/for-review`, `/agents/marketplace`, `/agents/explore`, `/agents/connectors`, `/contacts`, `/skills`, `/sequences`, `/plays`, `/journeys`, `/setup`, `/meetings`): 61 `go(` calls in total. Rule for the rebuild: **no live link may target a redirect** (lint plus a test, 5.5).

---

## 2. Surface decision framework

### 2.1 The five surfaces (plus the palette)

| Surface | shadcn | Use when | Width and placement |
|---|---|---|---|
| **Full page** | route + `Breadcrumb` + `Tabs` | The object is a workspace you stay in, or the task is long | Main column |
| **Side sheet** | `Sheet side="right"` | Preview or quick work on one object while the list behind it still matters | 560px record peek; 480px queues (Inbox); 720px document preview (files, knowledge items, email threads). Full screen under 768px |
| **Dialog** | `Dialog`, `AlertDialog` | Short blocking task: create, confirm, rename, pick | 440 / 560 / 720 (05 `DialogShell` sizes) |
| **Popover or menu** | `Popover`, `DropdownMenu`, `Command` in `Popover` | One value, chosen in place | Anchored |
| **Inline expansion** | `Collapsible` | More of what already belongs to the row | In flow |
| **Command palette** | `CommandDialog` | Go somewhere or start a verb from anywhere | Centered (01 4.11; search model in 08) |

Sheet widths reconcile 02 (480 queue, 560 peek), 03 (480 peek) and 05 (`SideSheet` 400/560/720/960): record peek is **560**, because it carries a header, key fields and a section list; queue sheets are 480; preview sheets 720. 03's 480 peek is superseded.

### 2.2 Inputs to the decision

| Input | Measure |
|---|---|
| T: task length | 1 value / up to 6 fields, one step / more than 6 fields or more than 3 steps or a table, canvas or long reading |
| L: list context matters | The user came from a list, board or queue and is likely to open the next item, compare, or return within a minute |
| U: needs its own URL | Users share, bookmark or come back to this object; notifications and emails deep-link to it |
| D: depth | How many surfaces are already open |
| W: workspace object | The user does ongoing work inside it (chat, builder, campaign, document) |

### 2.3 Rules (each one testable)

**Choosing the surface**

| Rule | Statement | Test |
|---|---|---|
| S1 | Open a **full page** when W is true, or T is long (more than 6 fields, more than 3 steps, a canvas, a data table, or a document), or the user explicitly asked for it ("Open full page", ⌘↵, ⌘-click, a palette "Go to" result) | Registry: every object kind declares `defaultSurface`; e2e opens each kind from its list and asserts the URL path changed or `peek=` was added, matching the registry |
| S2 | Open a **side sheet** when the object is a CRM record (deal, company, person, lead, meeting, task, custom object, attendance) clicked from a list, board, queue, feed, related list, or a related link on another full page | e2e: click a board card; assert `?peek=deal:<id>`, the board is still in the DOM and clickable (peek over a list is non-modal, 6.1), focus is in the sheet |
| S3 | Use a **dialog** only for: create with up to 6 fields, confirm, rename, a single picker with search, or a short consent step. A dialog never renders a read view of an existing object and contains no links that navigate | Lint: `Dialog` content may not import `RecordHeader`, `PropertyList` or `Link`; e2e: no `[role=dialog] a[href]` |
| S4 | Use a **popover or menu** for one value: stage, owner, due date, role, a view name, a filter. It commits on pick or Enter | Component API: `InlineEdit` only accepts one field |
| S5 | Use **inline expansion** for content of the same row (reasoning, participants, done items, "See N more"). It never edits more than one field and never changes the URL | e2e: toggling does not change `location.href` |
| S6 | The **command palette** navigates and starts verbs; it never hosts work. Every palette action resolves to one of S1 to S5. Enter on a result opens the full page; Shift Enter opens it as a peek over the current page | Unit: every palette action has a `surface` field |
| S7 | The same object kind opens on the same surface from every list-like entry point (rule S2), and as a full page from every explicit "open" | Registry-driven: one `openObject(kind, id, { intent })` used everywhere; lint bans `go(recordPath(` |

**Nesting caps**

| Rule | Statement | Test |
|---|---|---|
| N1 | **One sheet at a time.** Opening a sheet while one is open replaces it (Inbox replaces a peek and vice versa) | e2e: at most one `[data-slot=sheet-content]` |
| N2 | **Two levels inside a sheet.** Opening an object or action from inside a sheet replaces the sheet body with level 2 and shows a back chevron with the level-1 title ("‹ Acme Corp, Platform expansion"). Level 1 stays mounted (state and scroll kept), like the godbook's stacked child (`forms-and-drawers.md` section 2), but always with the back chevron, at every width | e2e: open level 2, press the chevron, assert level 1 scroll position unchanged |
| N3 | **No level 3.** Any link from level 2 that would open another object promotes to a full page: it navigates to that object's page and closes the sheet | e2e: from `deal~meeting`, click the meeting's company: path becomes `/companies/:id`, no `peek=` |
| N4 | **Dialog over sheet is allowed, dialog over dialog is not** (only the 08 discard `AlertDialog`) | e2e: no `[role=dialog] [role=dialog]` except `alertdialog` |
| N5 | **Popovers can open in any layer**; Esc closes the popover first | Radix default |
| N6 | **Page depth at most 3 crumbs**: module › list or tab › record. Sub-objects of a record (its meetings, emails, files, people) are never nested pages under the record; they open as a sheet over it | Route table: no route has more than 3 crumb ancestors |
| N7 | **Related links on a full page open a sheet** (S2), so following a relation never switches module by accident. ⌘-click and middle-click open the full page in a new tab, because every opener is a real `<a href>` | e2e on deal page: click company, assert path still `/deals/:id` and `peek=company:` |

### 2.4 Decision table

| T | L | U | W | Surface |
|---|---|---|---|---|
| any | any | any | yes | Page |
| long | any | any | no | Page |
| short or medium | yes | yes | no | Sheet (record peek) |
| short | no | no (new object) | no | Dialog (create) |
| one value | any | no | no | Popover |
| reading more of the same row | yes | no | no | Inline |
| medium (compose, reply) | yes, the record matters | the draft does, via its parent | no | Sheet (level 1 on a page, level 2 inside a peek) |

Compose is the one judgment call: a message has a long body, which the godbook would put in a drawer (`forms-and-drawers.md` line 14: a dialog with more than one input becomes a drawer), and the user wants to see the deal while writing. So compose is a sheet, never a modal. `MessageModal` (`RecordHero.jsx:77`) moves to it.

---

## 3. Applying the framework to every object and action

### 3.1 URL grammar for overlays

| Param | Meaning | Examples |
|---|---|---|
| `peek=<node>[~<node>]` | The open sheet and its optional level 2. `node` = `<kind>:<id>` (an object) or `<verb>` (an action on the node before it, or on the page's record when it is the first node) | `/deals?peek=deal:006X` · `/deals?peek=deal:006X~compose` · `/deals?peek=deal:006X~meeting:m12` · `/deals/006X?peek=email:t9~reply` · `/deals/006X?peek=compose` |
| `inbox=<tab>[~<node>]` | The Inbox sheet, optionally scoped and with a level 2 | `?inbox=needs` · `?inbox=needs&scope=deal` · `?inbox=needs~batch:agt5` · `?inbox=needs~deal:006X` |
| `new=<kind>` | A create dialog, openable from anywhere (palette, toasts, empty states) | `?new=deal` · `?new=automation&p=...` |
| `connect=<app>` | The multi-step connect dialog (a task, linked from emails such as "Reconnect Gmail") | `?connect=gmail` |

Rules: `peek` and `inbox` never appear together (N1). Only one `new`. Other dialogs (confirm, rename, merge, share, stage gate) have no URL: they are blocking, and a refresh should land on the safe page underneath. Sheet params survive tab switches on the page beneath. Kinds: `deal company person lead meeting task event attendance email file item run job template app question` plus custom object ids.

### 3.2 History rules

| Change | History | Why |
|---|---|---|
| Open a page | push | |
| Open a sheet (level 1) | push | Browser back closes it |
| Open level 2 in a sheet | push | Browser back returns to level 1 |
| Close a sheet or level 2 | history back if this session pushed it, else replace without the param (deep link) | Back and close are the same action |
| J/K inside a sheet, record pager on a page | replace | Back leaves the record, it does not replay every record visited |
| Record tab, hub tab, view, layout, search, filter, sort | replace | The URL is the state; history stays meaningful |
| Promote (Open full page) | replace the sheet entry with the page | Back from the page returns to the list without the sheet |
| Redirect | replace, always | No Back traps |

Close logic: when a sheet is pushed, the router stores `{ overlay: '<param value>' }` in `history.state`. Close checks it: present means `history.back()`, absent means `navigate({ search: without, replace: true })`. Esc, the X, the scrim and browser back all end in the same state. Dirty content asks first through the unsaved-changes guard (see 08).

### 3.3 Deals (the user's main case)

Entry: sidebar Deals → `/deals` (board by default).

| Object or action | Entry points | Surface | URL | Back / Esc / browser back |
|---|---|---|---|---|
| Deal (click card or row) | Board, table, list, Home rows, Inbox group header, search (Shift Enter), related lists | Sheet 560 | `/deals?peek=deal:<id>` | All three close the sheet; focus returns to the card |
| Deal (open full page) | Sheet header "Open full page" ⌘↵, name ⌘-click (new tab), palette Enter, notifications | Page | `/deals/<id>` (tab: `/deals/<id>/<tab>`) | In-app back and browser back both return to the board with the view, scroll and focus restored; Esc does nothing on a page |
| Next / previous deal | Sheet J/K and chevrons; page J/K and pager | Same surface, content swaps | replace | Back leaves to the list, not the previous deal |
| Change stage | Sheet header stage chip, page header stage chip, board drag, card kebab "Move to" | Popover (menu); stage gate → Dialog over the sheet or page | none | Esc closes the menu or dialog; drag cancel snaps back |
| Edit a property | Sheet key fields, page Properties | Popover inline edit | none | Esc cancels |
| Field history | Clock icon (`HistoryButton`), provenance "History" | Popover with the last 3 changes; "See all" → level 2 `~history:<field>` in a sheet, or the page's Properties scrolled to `?hist=<field>` (kept) | `~history:CloseDate` | Chevron / Back to level 1 |
| Provenance source | Provenance mark popover "Open source" | Email: level 2 `~email:<thread>` (in a sheet) or a 720 sheet `?peek=email:<thread>` (on a page). Meeting: same with `meeting:` | as left | Back to where you were; no module switch (fixes F6) |
| Approve, edit, skip a suggested update | Sheet "Suggested" section, page Overview, Inbox | Inline (edit is a popover) | none | Undo per 08 |
| "N suggestions" (header) | Deals header | Inbox sheet scoped to deals | `?inbox=needs&scope=deal` | Closes back to the board (fixes F7) |
| Found in email | Deals header "Review" | Inbox sheet scoped to deals, "Found in email" group (replaces the banner and dialog, as 03 4.10 proposes) | `?inbox=needs&scope=deal` | |
| Qualification, Approvals tabs | Page tabs; sheet shows a one-line summary with counts | Page tab | `/deals/<id>/qualification`, `/approvals` | Tab switches replace |
| Emails tab: open a thread | Page Emails tab; sheet "Recent emails" (last 3) | Sheet 720 on the page; level 2 inside a peek | `/deals/<id>/emails?peek=email:<t>`; `?peek=deal:<id>~email:<t>` | Back closes the thread; fixes D1 |
| Reply to a thread | Thread sheet "Reply" | Level 2 of the thread sheet | `?peek=email:<t>~reply` | Chevron to the thread; dirty draft asks (08) |
| Email (compose new) | Page header "Email" (new, primary on deals), sheet footer "Email", Roles row "Email" | Sheet 560 on a page; level 2 in a peek | `/deals/<id>?peek=compose`, `/deals?peek=deal:<id>~compose` | Save puts the draft in the Inbox and returns to level 1 with a toast "Waiting in Inbox. Open" that opens `?inbox=needs~draft:<id>` (replaces the peek, N1) |
| Meetings tab: open a meeting | Page tab, sheet "Next meeting" line | Sheet (page), level 2 (peek) | `?peek=meeting:<m>`; `~meeting:<m>` | Stays in Deals (fixes F1). "Open full page" goes to `/meetings/<m>` |
| Company link | Page subtitle, sheet header | Sheet over the page; level 2 in a peek | `/deals/<id>?peek=company:<c>`; `~company:<c>` | Stays in Deals (fixes F2's module switch) |
| Role person | Roles section | Sheet / level 2 | `?peek=person:<p>`; `~person:<p>` | Fixes D2 |
| Set role, make primary, remove | Roles row | Popover, inline, inline + Undo | none | |
| Add person to roles | Roles "Add" | Popover with search (`Command`) | none | |
| Risks | Overview section | Inline | none | |
| Notes | Page Notes tab, sheet "Add note" | Inline composer | none | |
| Tasks | Page Tasks tab, sheet "Next task" | Inline add; due and owner popovers; open a task → sheet `?peek=task:<t>` | | |
| Files: preview | Page Files tab | Sheet 720 | `?peek=file:<f>` | Fixes D3 |
| Files: upload | Files tab | Native picker, inline | none | |
| Log activity | Overview Activity | Inline composer | none | |
| Trash | Kebab | Inline action with Undo (no dialog) | after trash: history back to the list if you came from it, else replace to `/deals` | |
| Toggle properties panel | Page header | Inline (page layout), kept per browser | none | |
| New deal | Header, palette, empty column "+ New deal", Found in email | Dialog 560 | `?new=deal` | On create: the dialog closes and the new deal opens as a peek (`?peek=deal:<new>`, replace) |
| Save view, rename view | View tabs kebab | Popover (one input), replacing `NameModal` | none | |
| Filter, sort, display | Toolbar | Popover (03 FilterPopover); sheet under 768 | Filters in URL (5.4) | |
| AI column | Toolbar More | Dialog | none | |
| Merge two deals | Bulk bar | Dialog 720 | none | |
| Bulk update | Bulk bar | Popover per field; Dialog for multi-field | none | |
| Import | Header More | Page (wizard, table mapping) | `/deals/import` | Back to `/deals`. 03's `ImportSheet` is superseded for the wizard |
| Sales cycle | Header More | Page | `/deals/cycle` | Crumbs Deals › Sales cycle; sidebar lights Deals |
| Pipeline review | Header More, Home Forecast Analyst row | Page | `/deals/review` | Lights Deals |
| Ask about this deal | Sheet and page header "Ask" | Ask panel (shell, 01) with the deal as context | shell-owned | |

Deal flow depth after the change: board (1) › peek (2) › level 2 compose or meeting (3) › "Open full page" when you need more. You never stack more than one sheet, and you never leave Deals unless you ask to.

### 3.4 Every other object

| Object or action | Entry points | Surface | URL | Back / Esc / browser back |
|---|---|---|---|---|
| **Company** | Companies list, deal links, search, events, signals | Sheet 560 from lists and links; Page for open | `?peek=company:<id>`; `/companies/<id>[/<tab>]` | As deals |
| Message company or person | Record header primary | Sheet compose (replaces `MessageModal`) | `?peek=compose` or `~compose` | As deal compose |
| **Person** | People tab, roles, company People section, attendees | Sheet; Page | `?peek=person:<id>`; `/people/<id>` | As deals |
| **Lead** | Leads tab, event attendance, inbound | Sheet; Page | `?peek=lead:<id>`; `/leads/<id>` | |
| Convert lead | Lead header | Dialog 560 | none | On convert: the lead sheet is replaced by the new deal's peek (or the page navigates to `/deals/<new>` with replace if you were on the lead page) |
| **Meeting** | Meetings tab, record Meetings tabs, Home "Prioritized", provenance, sidebar "upcoming meeting" | Sheet 560 from lists and links; Page for prep ("Open brief") | `?peek=meeting:<id>`; `/meetings/<id>` | Page Back returns to where you were; crumbs stay Companies › Meetings › title (canonical, 4.1) |
| Meeting: send agenda or note | Meeting page or sheet | Sheet compose (level 2 in a sheet) | `~compose` | Toast "Open" opens the Inbox sheet in place, never `/for-review` |
| Meeting: record toggle, participants | Home row | Inline (kept) | none | |
| **Task** | Home, Tasks page, record Tasks tab | Inline row (checkbox, chips); Sheet for details | `?peek=task:<id>` | |
| **Event** | Events list | Page (workspace: outreach, follow-ups) | `/events/<id>[/<tab>]` | Back to `/events` with scroll |
| New or edit event | Header, event kebab | Dialog | `?new=event`; edit has no URL | |
| Import attendees | Event | Dialog (file + map, up to 3 steps) | none | |
| Event lead, attendee | Event tabs | Sheet (lead, person or attendance) | `?peek=lead:<id>` | Fixes D5 |
| **Attendance** record | Events › Attendance tab | Sheet; Page | `?peek=attendance:<id>`; `/events/attendance/<id>` | |
| **Custom object** record | Its list | Sheet; Page | `?peek=<object>:<id>`; `/o/<object>/<id>` | |
| **Agent** (teammate) | Agents grid, sidebar, Home | Page (conversation) | `/agents/<agentId>` | Back to `/agents` |
| Agent card "Approve" | Agents grid | Inbox sheet scoped to that agent's batch | `?inbox=needs~batch:<agentId>` | Stays on Agents (fixes F10) |
| Agent settings | Conversation gear | Docked panel inside the page (kept, not an overlay); its own back chevron stays | `/agents/<id>?panel=settings` | |
| **Job** | Jobs tab, agent page | Sheet (status, schedule, last runs, pause) ; Page for settings | `?peek=job:<id>`; `/agents/<agentId>/jobs/<jobId>` | Settings Back returns to where you opened it (fixes F12) |
| New job (outbound, inbound) | New job menu | Page (builder) | `/agents/new?kind=` | Back to the previous page |
| **Run** (job run, automation run, journey run) | Activity tab, job sheet, automation Runs tab, journey board | Sheet 560 (one `RunSheet` replaces the automation `Drawer` and the run page) ; Page for long runs | `?peek=run:<id>`; `/agents/runs/<id>` | Unifies 4 ways (1.5) |
| Run "Open chat" | Run sheet | Page | `/threads/<chatId>` | |
| **Template** (library agent, skill, automation template) | Library, Templates | Sheet 560 (kept from `explore-panel`) | `?peek=template:<id>` | Close now goes back, not push (fixes B4) |
| Use template | Template sheet | Page (job builder) or Dialog (automation describe) | `/agents/new?template=` or `?new=automation&template=` | |
| **Skill** | Library › Skills | Page (how it works, activity) | `/agents/library/skills/<id>` | Crumbs Agents › Library › skill |
| **Automation** | Automations list | Page (builder, tabs in the path) | `/automations/<id>/<tab>` | Back to list with scroll |
| New automation | Header, Agents prompts | Dialog 720 ("Describe it", 02) then Page | `?new=automation&p=` | |
| Automation template | Templates tab | Sheet | `?peek=template:<id>` | |
| Signal | Automations › Signals | Sheet of the company or person it is about | `?peek=company:<id>` | |
| **Journey** (agent job with a board) | Jobs | Page | `/agents/jobs/<id>[/<tab>]` | |
| Start journey | Journey | Dialog | none | |
| **Knowledge item** (source, doc, made by Raya) | Knowledge tabs | Sheet 720 (preview) | `?peek=item:<id>` | |
| Add source | Knowledge header | Dialog | `?new=source` | |
| Questionnaire | Knowledge | Page (review table) | `/knowledge/questionnaires/<id>` | |
| Question comments | Questionnaire row | Sheet 440 | `?peek=question:<n>` | |
| **Artifact** | Artifacts grid, chat chips | Page (a shareable document) | `/artifacts/<id>` | |
| Share, publish | Artifact header | Dialog | none | |
| **Connector** (app) | Connectors grid, Connected list | Sheet 480 (merges `AppDetail` modal and `AppDrawer`, per 04) | `?peek=app:<name>` | |
| Connect, reconnect | App sheet, `ConnectSheet` entry points, emails | Dialog (steps) over the sheet (N4) | `?connect=<app>` | Esc asks if mid-OAuth (08) |
| Disconnect | App sheet More | AlertDialog | none | |
| **Approvals and notifications** | Sidebar Inbox, phone bell, every "Open" toast, scoped buttons on Deals, Agents, Events, Meetings | Sheet 480 | `?inbox=needs|updates` (+ `scope=`) | Esc and browser back close it; the page under it never changes |
| Inbox: open a record | Group header | Level 2 inside the Inbox | `?inbox=needs~deal:<id>` | Chevron returns to the queue at the same scroll |
| Inbox: agent batch (replaces `/review`) | Inbox group "From agents", agent Approve | Level 2 batch list | `?inbox=needs~batch:<agentId>` | |
| Inbox full page | Inbox sheet header "Open full page" | Page with tabs Needs you, Updates, Decided | `/inbox`, `/inbox/updates`, `/inbox/decided` | Replaces `/review`, `/activity`, `/for-review` |
| **Thread** (Raya chat, team thread) | Sidebar Threads, `/threads`, Home composer | Page | `/threads/<id>` | |
| Ask panel thread | Ask panel | Docked panel (shell); "Open as page" | `/threads/<id>` | |
| Repeat (loop) | Thread header | Dialog | none | |
| **Settings** | User menu, deep links | Page per section; sidebar swaps (01) | `/settings/<section>` | The back row keeps "last non-settings page", now read from history (4.1) |
| Data model object | Settings › Data model | Page | `/settings/data-model/<object>` | |
| Destructive settings | Sections | AlertDialog | none | |
| Search result | Palette | Page (Enter), Sheet (Shift Enter) | as the object | |
| Keyboard shortcuts | `?` | Dialog | none | |

---

## 4. Back and wayfinding model

### 4.1 Breadcrumbs (where the object lives) vs Back (where you came from)

- **Breadcrumbs are canonical**: module › tab (only when the tab is not the module's first) › record. They never show the path you took. A meeting opened from a deal still reads Companies › Meetings › Acme security review. Source: `homeOf` (`ia.js:23`) extended to every kind, feeding 01's route registry (01 4.4) and `TopBar` crumbs (01 4.9).
- Examples: `Deals › Acme Corp, Platform expansion` · `Companies › People › Priya Natarajan` · `Events › Attendance › Kai at Austin` · `Agents › Library › Meeting prep` · `Deals › Sales cycle` · `Inbox › Decided`.
- Record tabs are not crumbs: they are in-page tabs (`/deals/<id>/emails` is still `Deals › Acme...`).
- Crumbs are `<a href>` links (push). Clicking the parent crumb when the previous history entry **is** that parent does `history.back()` instead, so state restores and browser back stays in step.

**Back** (the top bar chevron on mobile and on full-page records; 01 shows it under 768px only, this report adds it on record pages at every width, left of the crumbs):

```
back():
  if history.state.from exists and history can go back -> history.back()
  else -> navigate(parentCrumb.href, { replace: true })    // deep link: go up, do not leave the app
```

`history.state.from` is written on every in-app push (router `navigate({ state: { from: currentHref } })`). Tooltip: "Back to <from title>". The unsaved-changes guard (see 08) runs before either branch.

Settings keeps its back row (01), but it now uses this same `back()` with `from` set at the first settings entry, replacing `sessionStorage` `raya_settings_back` (`App.jsx:259`).

### 4.2 Browser back equals in-app back

Guaranteed by 3.2: every surface that the user perceives as "a place" (page, sheet, sheet level 2) is one history entry; everything that is "a setting of the place" (tab, view, filter, record pager) replaces. Tests (Playwright):
- Board → peek → level 2 → browser back ×2 lands on the board with no params.
- Board → page → in-app back → browser forward returns to the page (in-app back used `history.back()`).
- Page → J ×5 → browser back lands on the list.
- Deep link `/deals?peek=deal:X` in a fresh tab → Esc → URL `/deals`, and browser back leaves the app (no fake entry).

### 4.3 Restoring the list on return

| State | Where it lives | Restored by |
|---|---|---|
| View, layout, search `q`, filters, sort, group, hub tab | URL search params, written with replace (`/deals?view=open&layout=table&q=acme&f=stage.in.Proposal,Negotiation&s=-amount`) | The URL itself; also makes views shareable and lets Favorites store a plain link |
| Scroll (main column, board columns, table) | TanStack Router scroll restoration, keyed by history entry; element ids `main`, `board-col-<stage>`, `table-<id>` | Router on back/forward; fresh navigation starts at the top |
| Selection | `sessionStorage` keyed by list URL path + view, kept 30 minutes | List mount reads it only on back/forward (`location.state` restore flag) |
| Last opened row | `history.state.openedId` written when the peek or page opens | On return: scroll into view, focus, highlight for 2s (godbook `rowOpenId`, `interaction-accessibility.md` line 84) |
| Filter encoding format and unsaved view edits | 03 owns the filter model; 08 owns persistence | |

### 4.4 Open full page, and next/previous

- Sheet header, left to right: (level 2 only) back chevron + level-1 title; object icon and title; then on the right: previous and next (J/K, `aria-keyshortcuts`), "Open full page" (expand icon, ⌘↵), More, Close (Esc). Max 2 visible actions in the footer (godbook `maxVisibleActions`).
- Open full page = replace the sheet entry with the page (3.2), so Back returns to the list.
- J/K walk the **list the user opened from**, in its current filter and sort. The list registers its ordered ids in a `ListContext` (in memory, plus `sessionStorage` for reloads) keyed by the list URL; the sheet and the record page read `?from=<list key>` when present. Without a list (deep link, related link), the pager hides; it never falls back to "all records" (fixes F14).
- At the ends: J on the last row does nothing and announces "Last deal in this view".
- On the full page, J/K and the `1 / 7` pager behave the same and replace.

### 4.5 Recently viewed

- `raya:recent:v1` (named in 01 4.11): push on every page view and every level-1 peek of a record; dedupe by kind+id; keep 20; store title, kind, href.
- Shown in the palette's Recent group (5 items, 01) and as a "Recent" list in the empty state of each module's search. No new sidebar group (01 already has Favorites and Threads).
- Opening a recent item from the palette uses S6 (Enter page, Shift Enter peek).

### 4.6 Sidebar active state

- The active row follows the **page**, never the overlay. A peek of a company over Deals keeps Deals lit.
- Record pages light `homeOf(kind).nav`; tool pages light their parent (`/deals/cycle`, `/deals/review` light Deals; `/tasks`, `/brief` light Home; `/inbox` lights Inbox). One `match` list per row (01 4.3 `resolveActiveNav`) replaces `ROW_OF`, `navOf`, `SECTION_OF`.
- Inbox lights while its sheet is open (01), and the page row underneath dims to its "parent" style rather than losing the highlight, so the user still sees where the sheet is sitting.
- Because related links open sheets (N7), the sidebar only changes when the user chose to change module.

---

## 5. Target IA

### 5.1 Sidebar

Adopt 01 4.2 as is (Home, Inbox; Records: Deals, Companies, Events, custom objects; Raya: Agents, Automations, Knowledge, Artifacts; Favorites; Threads; footer Connectors, Settings). Two navigation-level notes:
- **Inbox** is a sheet trigger (`?inbox=`), with `/inbox` as its full page. It is the only approval surface.
- **Threads** in the sidebar link to `/threads/<id>`; "All threads" to `/threads`.

### 5.2 Hubs and tabs per module

Route tabs are path segments, not `?tab=`, so each tab is a clean, shareable address and the sidebar can match by prefix.

| Module (sidebar) | Index | Tabs (path) | Record pages | Tools |
|---|---|---|---|---|
| Home | `/home` | none | | `/tasks`, `/brief`, `/meetings`? (see Q3) |
| Inbox | sheet; `/inbox` | Needs you `/inbox`, Updates `/inbox/updates`, Decided `/inbox/decided` | | |
| Deals | `/deals` | Deals; homed custom objects `/deals/o/<object>` | `/deals/<id>[/<tab>]` | `/deals/cycle`, `/deals/review`, `/deals/import` |
| Companies | `/companies` | Companies `/companies`, People `/people`, Leads `/leads`, Meetings `/meetings`, Customers (a saved view of Companies, not a route: `/companies?view=customers`), homed custom objects | `/companies/<id>`, `/people/<id>`, `/leads/<id>`, `/meetings/<id>` | `/companies/import` |
| Events | `/events` | Events, Attendance `/events/attendance` | `/events/<id>[/<tab>]`, `/events/attendance/<id>` | |
| Custom object in sidebar | `/o/<object>` | | `/o/<object>/<id>` | |
| Agents | `/agents` | Agents, Jobs `/agents/jobs`, Activity `/agents/activity` (was `runs`), Library `/agents/library` (sections `/agents/library/skills`) | `/agents/<agentId>`, `/agents/<agentId>/jobs/<jobId>`, `/agents/jobs/<journeyId>`, `/agents/runs/<runId>`, `/agents/library/skills/<id>` | `/agents/new` |
| Automations | `/automations` | Automations, Signals `/automations/signals`, Templates `/automations/templates` | `/automations/<id>[/<tab>]` | |
| Knowledge | `/knowledge` | its tabs as paths (`/knowledge/made`, `/knowledge/docs`) | `/knowledge/questionnaires/<id>` | |
| Artifacts | `/artifacts` | none | `/artifacts/<id>` | |
| Threads | `/threads` | Active, Loops `/threads/loops`, Archived `/threads/archived` | `/threads/<id>` (Raya chats and team threads, one route) | |
| Connectors | `/connectors` | categories as `?cat=` (a filter, not a place) | sheet only | |
| Settings | `/settings/workspace` | sections | `/settings/<section>[/<sub>]` | |

Reserved words (`new`, `import`, `cycle`, `review`, `jobs`, `activity`, `library`, `runs`, `attendance`, `o`) win over ids by route ranking; ids are generated (`006RAYA...`, `agt_...`) so they never collide; agent ids are validated against the reserved list at hire.

### 5.3 Router decision

**Move to TanStack Router, in two steps.**

Why TanStack over React Router: the target model puts a lot of state in search params (`peek`, `inbox`, `new`, `view`, `q`, filters, `from`). TanStack validates and types search params per route (`validateSearch`), merges them without string surgery, and restores scroll on custom containers (`#main`, board columns) out of the box. React Router would need hand-written equivalents for both. Code-based route tree (no file routing), lazy route components, which keeps today's per-page chunks (`App.jsx:52-86`).

| Step | What | Result |
|---|---|---|
| 1 | TanStack Router with `createHashHistory()`. Route tree mirrors today's paths. The store's `route` and `go` become thin adapters over the router (`useRouterState`, `navigate`), so legacy pages keep working untouched. `replace` and `back` become available | Same URLs, same hosting. Redirect table, history rules (3.2), overlays in the URL |
| 2 | Switch to `createBrowserHistory()` with the clean paths in 5.2. A boot shim: if `location.hash` starts with `#/`, convert it to a path, run it through the redirect table, and `history.replace` | Clean paths; every old `#/` link keeps working forever. Needs an SPA rewrite on the host (Q2) |

This replaces 05's "hash route table" plan (`05 4.15`, `routes.ts`): the same single table, as TanStack route definitions, still in `src/app/routes.ts`.

### 5.4 Legacy redirects

- One file, `src/app/redirects.ts`: an ordered list of `{ id, from: (path, query) => match, to: (match, state) => href, since: '2026-11-10', why }`. The 40 rules from 1.5 move into it verbatim, then are **flattened**: each `to` points at the final target, never at another legacy path.
- Run in the root route's `beforeLoad` (throws `redirect({ to, replace: true })`), so the old page never renders a frame.
- Tests: (1) every legacy path in a fixture resolves to a route that renders; (2) no chain longer than one hop; (3) every redirect is a replace; (4) a lint rule plus test: no `navigate`, `Link` or `href` in `src/` targets a `from` pattern (fixes the 61 live links into redirects); (5) the step-2 shim maps every old `#/` fixture to the same final page as step 1.
- New rules need an `id`, a date and a reason. A path that has been renamed may not be renamed again without a design review: the table is the churn log.

Mapping from current to target (step 2), in addition to the legacy table:

| Current | Target |
|---|---|
| `#/pipeline?tab=&view=&layout=` | `/deals?view=&layout=` (tab → `/deals/o/<obj>`) |
| `#/crm/deals/:id?tab=` | `/deals/:id/:tab` |
| `#/crm/companies/:id`, `#/accounts/:id` | `/companies/:id` |
| `#/crm/people/:id`, `#/crm/leads/:id` | `/people/:id`, `/leads/:id` |
| `#/accounts?tab=people|leads|meetings` | `/people`, `/leads`, `/meetings` |
| `#/customers` | `/companies?view=customers` |
| `#/crm/:custom/:id` | `/o/:custom/:id` |
| `#/events/:id?tab=` | `/events/:id/:tab` |
| `#/cycle`, `#/pipeline-review`, `#/import?object=deal` | `/deals/cycle`, `/deals/review`, `/deals/import` |
| `#/team/:id`, `#/team/new` | `/agents/:id`, `/agents/new-chat` |
| `#/agents/runs`, `/agents/marketplace`, `/agents/explore?a=`, `/agents/skills` | `/agents/activity`, `/agents/library`, `/agents/library?peek=template:`, `/agents/library/skills` |
| `#/agents/a/:id/settings` | `/agents/:agentId/jobs/:id` |
| `#/journeys/:id`, `#/journeys/r/:id`, `#/plays/:id` | `/agents/jobs/:id`, `/agents/runs/:id`, `/agents/jobs/:id` (shared plays keep a `shared` flag) |
| `#/skills/:id` | `/agents/library/skills/:id` |
| `#/signals` | `/automations/signals` |
| `#/automations?templates=` | `/automations/templates` |
| `#/automations/new?p=` | `/automations?new=automation&p=` |
| `#/chats`, `#/chat/:id`, `#/team-thread/:id` | `/threads`, `/threads/:id`, `/threads/:id` |
| `#/review?tab=`, `#/for-review`, `#/activity` | `/inbox`, `?inbox=needs` on Home, `/inbox/decided` |
| `#/knowledge?tab=&f=`, `#/autofill/:id` | `/knowledge/:tab?peek=item:`, `/knowledge/questionnaires/:id` |
| `#/connectors?cat=` | `/connectors?cat=` |

---

## 6. Wireframes

### 6.1 List with a peek sheet (desktop 1440)

```
+----------+-------------------------------------------------------------------------------------------+
| SIDEBAR  | ☰ | Deals                                             Import   [+ New deal]  | ✦ Ask ⌘J      |
|          +-------------------------------------------------------------------------------------------+
| Home     | All  Open deals  Closing in 30 days  Renewals  ☆         Filter  Sort  Display   Review 6  |
| Inbox 13 +------------------------------------------------------+------------------------------------+
| Records  | Discovery 2    Evaluation 1   Proposal 2    Negot.. | ‹ ›  Acme Corp, Platform exp.  ⤢ ⋯ ✕ |
| >Deals   | +----------+   +----------+   +----------+   +------+ | Acme Corp · Negotiation ▾ · $420K   |
| Companies| | Helix    |   | Northstar|   | Limon    |   |▌Acme | | Close Dec 24 · Alex Morgan          |
| Events   | | $260K    |   | $180K    |   | $1.2M    |   |▌$420K| +------------------------------------+
| Raya     | +----------+   +----------+   +----------+   +------+ | Raya's read  At risk                 |
| Agents   | | Quarry   |                  | Brightln |   ^ open  | Close date can't survive approvals   |
| ...      | | $45K     |                  | $640K    |   row is  |                                      |
|          | +----------+                  +----------+   marked  | Suggested (1)                        |
|          |                                                      |  Close date Dec 24 -> Jan 7  [Approve]|
|          |  board stays interactive behind a light scrim;       | Next meeting                         |
|          |  click another card = the sheet swaps (replace)      |  Security review prep, today 16:00 > |
|          |                                                      | Roles  Ron B. (Champion)  Priya N. > |
|          |                                                      | Recent emails (3)                  > |
|          |                                                      +------------------------------------+
|          |                                                      | [Email]                 [Open page ⌘↵]|
+----------+------------------------------------------------------+------------------------------------+
URL: /deals?view=open&peek=deal:006RAYA00000001YDA
J/K: next/previous card in this view (replace). Esc / ✕ / browser back: close, focus returns to the Acme card.
```

Peek sheets over a list are non-modal (`Sheet modal={false}`): no scrim, the sidebar and board stay usable. Clicking another card swaps the peek (replace); clicking empty board space or pressing Esc closes it. Focus moves into the sheet on open and returns to the card on close; F6 moves focus between the list and the sheet. Sheets opened over full pages (compose, related records) and the Inbox are modal, with a scrim, focus trap and scroll lock.

### 6.2 Record full page with breadcrumb and tabs

```
+----------+-------------------------------------------------------------------------------------------+
| SIDEBAR  | ☰ | ‹  Deals  ›  Acme Corp, Platform expansion         1/7  ↑ ↓   [Email] [Stage ▾]  ⋯ | Ask |
|          +-------------------------------------------------------------------------------------------+
| >Deals   | Acme Corp, Platform expansion                                   |  Properties             |
|          | ▣ Acme Corp (opens sheet)  · Negotiation · $420,000             |  Company    Acme Corp   |
|          | Overview  Qualification 2  Approvals  Emails 3  Meetings 1      |  Stage      Negotiation |
|          | Notes 2  Tasks 1  Files 1                                       |  Amount     $420,000    |
|          +-----------------------------------------------------------------+  Close date Dec 24 ◷   |
|          | Raya's read: At risk ...                                        |  Next step  ...         |
|          | Suggested updates (1)                                           |  Owner      Alex Morgan |
|          | Roles: Ron Blankfield (Champion) >   Priya Natarajan >          |                         |
|          | Activity                                                         |                         |
+----------+-----------------------------------------------------------------+-------------------------+
URL: /deals/006RAYA00000001YDA (Emails tab: /deals/006RAYA00000001YDA/emails)
‹ = back(): history back to the board with view, scroll and focus restored; tooltip "Back to Deals: Open deals".
Crumb "Deals" = link; same as ‹ when the previous entry is the board.
↑ ↓ and J/K = the list you came from (replace). Company, people, meetings, emails, files open as sheets over this page.
```

### 6.3 Nested action inside a sheet: drafting an email from a deal

```
Level 1 (peek)                                   Level 2 (replaces the body, same sheet, same width)
+------------------------------------+           +------------------------------------+
| ‹ ›  Acme Corp, Platform exp. ⤢ ⋯ ✕|           | ‹ Acme Corp, Platform expansion   ✕|
| Acme Corp · Negotiation · $420K    |           | New email                          |
| ...                                |  [Email]  | To   Ron Blankfield ▾ (Command)    |
| Roles  Ron B.  Priya N.            | --------> | Subj Security pack                 |
| Recent emails (3)                  |  push     | +--------------------------------+ |
+------------------------------------+           | | Hi Ron, ...                    | |
| [Email]              [Open page ⌘↵]|           | +--------------------------------+ |
+------------------------------------+           | ✦ Draft with Raya   Grounding (3) |
                                                 +------------------------------------+
URL: /deals?peek=deal:006X                       | Nothing is sent until you approve. |
                                                 |              [Discard] [Save draft]|
                                                 +------------------------------------+
                                                 URL: /deals?peek=deal:006X~compose
‹ or browser back: back to level 1 (draft kept or asked about by the unsaved-changes guard, see 08).
Save draft: back to level 1; toast "Waiting in Inbox. Open" -> ?inbox=needs~draft:<id> (the Inbox replaces the peek: one sheet).
Any link inside level 2 (e.g. a quoted meeting) promotes to a full page (N3); never a level 3.
On the deal full page the same compose is a level-1 sheet: /deals/006X?peek=compose.
```

### 6.4 Mobile (390): the sheet becomes a full-screen page with a back button

```
List                         Peek (full screen)           Level 2 (full screen)        Full page
+-------------------------+  +-------------------------+  +-------------------------+  +-------------------------+
| ☰  Deals          🔍  + |  | ‹ Deals          ⤢  ⋯   |  | ‹ Acme Corp, Platf...   |  | ‹ Deals                 |
+-------------------------+  +-------------------------+  +-------------------------+  +-------------------------+
| Open deals ▾   Filter   |  | Acme Corp, Platform exp.|  | New email               |  | Acme Corp, Platform exp.|
+-------------------------+  | Negotiation ▾ · $420K   |  | To  Ron Blankfield ▾    |  | Overview Emails Meet... |
| Acme Corp, Platform ex. |  +-------------------------+  | Subj                    |  +-------------------------+
| Acme Corp · Negotiation |  | Raya's read  At risk    |  | +---------------------+ |  | ...                     |
|            $420K Dec 24 |  | Suggested (1) [Approve] |  | |                     | |  |                         |
+-------------------------+  | Next meeting          > |  | +---------------------+ |  |                         |
| Limon Industries, New.. |  | Roles                 > |  |                         |  |                         |
| ...                     |  +-------------------------+  +-------------------------+  +-------------------------+
|                         |  | [Email]   [Open page]   |  |       [Save draft]      |  | [Email]      [Stage ▾]  |
+-------------------------+  +-------------------------+  +-------------------------+  +-------------------------+
                             slides in from the right,     same container, content       ‹ = back(); crumbs collapse
                             ‹ = close (history back);     swaps; ‹ = level 1            to the parent label (01 4.9)
                             swipe from the left edge
                             = back
```

Under 768px every sheet is full screen with the back chevron where the close X was (godbook: below 1024 a child shows "Back to <parent>", `forms-and-drawers.md` line 26). Esc and the hardware or gesture back do the same. Dialogs become bottom sheets (05 breakpoint table).

---

## 7. Open questions (for the user)

1. **Card click opens a peek, not the deal page.** Click on a deal card or row opens the side sheet; ⌘↵ or "Open full page" opens the page. This changes today's behavior and overrides 03's "click opens the record, Space peeks" (Space stays as a peek toggle). Agree, or should click keep opening the full page with the peek on Space only?
2. **Hosting for clean URLs.** Step 2 (`/deals/006X` instead of `#/crm/deals/006X`) needs an SPA rewrite on the host (all paths serve `index.html`). Is that available where the prototype is deployed, or do we stay on hash URLs (step 1) for now?
3. **Where Meetings and Tasks live.** They are a rep's day (Home shows them together), but Meetings sits under Companies since 9 Nov and Tasks is an unlit page. Move both under Home (`/meetings`, `/tasks` lit as Home, a Home tab bar), or keep Meetings under Companies?
4. **Retire the Review page.** The Inbox sheet (with agent batches as level 2) and `/inbox` replace `#/review`, `#/for-review` and `#/activity`; the agent card's Approve opens the Inbox scoped to that agent instead of the chat. OK to remove the Review page?
5. **One last rename of paths to match labels** (`/pipeline` → `/deals`, `/accounts` → `/companies`, `/chats` → `/threads`, `/agents/runs` → `/agents/activity`, `/agents/marketplace` → `/agents/library`). Every old link keeps working through the redirect table, and after this, a path rename needs a design review. Go ahead?
