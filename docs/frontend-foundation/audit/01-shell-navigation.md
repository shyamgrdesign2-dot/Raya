# 01. Shell and navigation

Slice owner: shell and navigation. Scope: sidebar, top bar, page header slot, page tabs, Ask Raya entry, command palette (Cmd K), notifications entry, workspace and user menus, mobile nav, keyboard map for navigation.
Status: planning only. Nothing under `src/` was changed. New screenshots captured for this slice live in `docs/frontend-foundation/shots/extra-shell-*.png`.

---

## 1. Summary

The shell works, but it was grown in layers, and it shows. There is no shell-owned top bar: each page draws its own header in one of four ways, so titles, actions and back paths land in different places on every screen. The sidebar is a flat list with hand-kept route matching spread over three lookup tables. Its CSS is split across 10+ stylesheets that override each other with `!important`. The collapsed state hides labels with `font-size: 0`. Tablet gets no rail, and mobile gets a dropdown menu with its own, different IA.

The target, in one paragraph: one `AppShell` built on shadcn's Sidebar primitives (the sidebar-07 "collapses to icons" block, `variant="inset"`), driven by one `nav.config` that also feeds the command palette, the G-key shortcuts, the shortcut sheet, breadcrumbs and document titles. Sidebar 256px expanded, 56px rail collapsed, Cmd B to toggle, persisted per browser. Rail by default on tablet (768 to 1279px) with an overlay peek, a sheet on mobile (under 768px). A 48px top bar on every page carries the sidebar trigger, breadcrumbs (the current crumb is the page title), the page's actions and the Ask Raya button (Cmd J). The floating Ask pill goes away. The page header stops being a separate block with a description line: the top bar is the page header row, and tabs sit right under it.

Decisions in this report are final unless listed in section 6 (Open questions).

---

## 2. Current state (with evidence)

### 2.1 Files that make the shell today

| Concern | Where | Notes |
|---|---|---|
| Layout root | `src/App.jsx:366-406` | `.app-col` > `header.margin-top` (phone top bar) > `.app` > `Sidebar` + `.shell` > `main` + `SideChat` |
| Router, redirects, titles | `src/App.jsx:88-134` (`viewTitle`), `:138-142` (`KNOWN_ROUTES`), `:189-283` (about 20 redirect effects), `:312-364` (if/else route chain) | Router, titles and IA all in one 407-line file |
| Sidebar | `src/components/Shell.jsx:163-239` | Plus `WorkspaceMenu` `:244-260`, `UserMenu` `:62-105`, `UpcomingMeeting` `:113-136`, `SideSync` `:140-146`, `FavViews` `:151-161`, `SettingsBack` `:166-170` |
| Chat thread renderer | `src/components/Shell.jsx:276-433` (`Thread`, `RouteChip`, `PickReply`, `JobsReply`, `ConnectReply`) | Not shell code. `SideChat.jsx:9` imports `Thread` from Shell |
| Nav items | `src/data.js:81-101` (`NAV`) | Flat array: Home, Deals, Events, Companies, Agents, Automations, Knowledge, Artifacts, Connectors, Settings |
| Active-row matching | `Shell.jsx:185-186` (`ROW_OF`, `navOf`), `:196` (`homeOf` from `src/ia.js:21-31`), `SectionTabs.jsx:15` (`SECTION_OF`) | 3 lookup tables plus 2 special cases (`agents/new/custom`, `agents/jobs?kind=custom`) |
| Notifications entry | `ReviewTable.jsx:67-75` (`NotificationsRow`, `NotificationsBell`), drawer `:80-` (`ApprovalsDrawer`) | Row injected after Home by a special case, `Shell.jsx:218` |
| Recents | `src/components/RecentChats.jsx:25-48` | Fold state in `localStorage` key `raya_recents_folded` |
| Page header | `src/components/PageHead.jsx:7-22` | Two modes: `hero` list header, or 64px `topbar` with back |
| Tabs | `src/components/ui.jsx:237-245` (`Tabs`), `SectionTabs.jsx:17-22`, `ModuleTabs.jsx:8-11` | 3 wrappers, 3 class sets (`page-tabs`, `crm-tabs scroll-tabs`, `approvals-drawer-tabs`) |
| Search palette | `src/components/GlobalSearch.jsx` (196 lines), key handling `App.jsx:163-167` | Custom listbox, `cmdk-*` classes |
| Shortcuts | `src/components/Shortcuts.jsx:9-13` (`GO_KEYS`), `:43-54` (sheet) | G then letter, `?` sheet |
| Ask Raya | `src/components/SideChat.jsx:33-70` (panel), `:74-89` (`AskPill`, hidden by `NO_PILL` list) | |
| Collapse state | `App.jsx:147-148` | `localStorage` key `raya_side_mini` |
| Mobile nav | `App.jsx:373-384` | A `Menu` dropdown, not a sheet; shown at 900px and below (`styles.css:595-596`) |

### 2.2 Sidebar CSS is spread over many files

Rules that target `.side`, `.nav-row`, `.side-head`, `.side-foot`, `.workspace-switcher-button` or `.user-button`, counted per file:

| File | Rules | Load order (`src/main.jsx:8-28`) |
|---|---|---|
| `src/styles/system.css` | 40 (16 `!important` in the file, the rail block at `:377-400`) | 6th |
| `src/styles.css` | 39 (`:312-349`, `:1747-1814`) | 1st |
| `src/styles/theme.css` | 23 | 12th |
| `src/styles/linear.css` | 22 | 2nd |
| `src/styles/devrev.css` | 12 (width at `:7`, rows at `:13-17`, section hairlines at `:21-23`) | 3rd |
| `src/styles/light.css` | 5 (dark sidebar by re-pointing tokens, `:4-25`) | 4th |
| `src/styles/palette.css`, `guide.css`, `components.css`, `focus.css`, `recents.css`, `controls.css` | 1 to 3 each | |

The file comments say it themselves: "1 spec for the rail, after 5 older layers each sized it their own way" (`system.css:374-376`). The collapsed rail hides labels with `font-size: 0` (`styles.css:1774`, `system.css:328` with `!important`). The sidebar is dark inside a light app by re-pointing theme tokens inside `.side-dark` (`light.css:21-25`, `palette.css:8-12`), so every menu portalled out of it needs counter-rules (`system.css:146-148`).

### 2.3 What the screenshots show

User screenshots (light mode, `images/1.png` to `11.png`) and captures in `docs/frontend-foundation/shots/`:

- **Sidebar looks thin and undifferentiated** (`2.png`, `7.png`, `agents-1440.png`): 9 rows at the same weight, 13 to 14px grey text, 16px icons, no group labels; sections are split by hairlines (`devrev.css:21-23`) that read as noise rather than structure. The Notifications count is a loud solid-green pill (`theme.css:98`) that beats the active row for attention.
- **Header row differs per page type**: Agents uses the `hero` header with title top-left and a green CTA at a different baseline (`5.png`, title at y 18, button centre at y 21; `agents-1440.png`). Company record uses a top bar with a breadcrumb plus a separate identity block (`accounts_001RAYA00000001YDA-1440.png`). Settings uses a third bar, `set-top`, with a back arrow, a crumb trail and then repeats the section name as an H1 ("Settings > Workspace", then "Workspace", `settings-1440.png`). Deals puts search, 3 secondary buttons and the primary CTA in the header row (`11.png`).
- **Header actions wrap at tablet and phone**: at 1024px the "New deal" button drops to a second line under the title row (`extra-shell-expanded-light-1024.png`). At 390px the Deals header becomes 3 rows of buttons before any content (`extra-shell-mobile-light-390.png`, `pipeline-390.png`).
- **Tabs shout**: uppercase, 12px semibold, green active text ("AGENTS JOBS ACTIVITY LIBRARY", `1.png`, `3.png`; `--tab-line-case: uppercase` at `styles.css:48`). On the company record the counts are joined with bullets ("EMAILS • 3").
- **Tablet keeps the full 240px sidebar**: at 1024px the content gets 784px and the board shows 2.5 columns (`extra-shell-expanded-light-1024.png`). There is no rail breakpoint: the sidebar goes from 240px straight to hidden at 900px (`styles.css:595`).
- **Collapsed rail**: works (`extra-shell-collapsed-light-1440.png`), but the toggle moves from the right of the header (expanded) to a second row under the logo (collapsed, `styles.css:1772`), hover labels are native `title` tooltips (`Shell.jsx:203`), and Threads and Favorites disappear with no rail entry.
- **Ask pill covers content**: it floats bottom-centre over the board (`11.png`), over the company page's Notes field (`accounts_001RAYA00000001YDA-1440.png`), and over cards on Agents (`5.png`). Nothing reserves space for it.
- **Notifications drawer** (`7.png`): opens over Home with its own header and uppercase tabs; the sidebar row stays un-highlighted while the drawer is open.
- **Mobile** (`extra-shell-mobile-light-390.png`): hamburger opens a dropdown list (not a sheet) with a different set of entries (teammates and Threads added, Favorites and Settings missing; `App.jsx:374-377`).

---

## 3. Problems (ranked)

1. **No shell-owned top bar or page header contract.** Four header systems: `PageHead hero` (`PageHead.jsx:10-15`), `PageHead` top bar (`:16-21`), Settings `set-top` + `set-crumbs` (`styles.css:1782-1783`), and ad-hoc breadcrumbs in `Crm.jsx:147` and `:440`. 74 `PageHead` call sites in 18 page files, plus 30 raw `topbar` / `page-hero` / `set-top` class uses. *Why it hurts:* the eye has to find the title, the back path and the primary action in a new place on every screen, which is most of what "sloppy" means here. Actions wrap at 1024 and stack at 390 because no component owns overflow.
2. **The sidebar is not config-driven, so it cannot scale.** `NAV` is flat (`data.js:81-101`). Sections were removed and left as empty scaffolding (`NAV_SECTIONS = []` at `Shell.jsx:174`, `WORK_NAV = []` at `:50-51`). Notifications is spliced in by id (`:218`), custom objects by splicing after `accounts` (`:194`, `:199`). The beginner "Show N more" logic (`:197-202`) is dead because every row has `core: true`. *Why it hurts:* every new object, plan gate or module means editing render code. Custom objects, the one feature that grows the list, have nowhere to go but the bottom of an unlabeled stack.
3. **Active-route matching is scattered and hand-kept.** `ROW_OF` + `navOf` special cases (`Shell.jsx:185-186`), `SECTION_OF` (`SectionTabs.jsx:15`), `homeOf` (`ia.js:21-31`), plus `viewTitle` (`App.jsx:88-134`) and `KNOWN_ROUTES` (`App.jsx:138-142`) repeat the same route knowledge. *Why it hurts:* a new route must be added in 4 to 5 places, and a miss lights the wrong row or titles the tab "Raya".
4. **Sidebar CSS fights itself.** 10+ files, `!important` overrides, `font-size: 0` label hiding, token re-pointing for the dark tone (section 2.2). *Why it hurts:* any visual change to the sidebar is a hunt through load order, and new Tailwind/shadcn styles cannot coexist with it. It has to be replaced, not patched.
5. **Collapse behaviour is incomplete.** No keyboard toggle; the toggle moves between states; native `title` tooltips (no delay control, no shortcut hint, no badge text); no tablet rail; the rail hides Threads and Favorites with no fallback. *Why it hurts:* collapse is the main way to buy back width on laptops and iPads, and today it is a mouse-only, half-supported mode.
6. **Nav rows are buttons, not links.** `Shell.jsx:203`, `:158`, `RecentChats.jsx`, mobile menu items. *Why it hurts:* no Cmd-click to open in a new tab, no copy link, no middle click, no link semantics for screen readers. For a CRM where people keep 5 records open, that is a daily cost.
7. **Mobile nav is a different product.** A dropdown `Menu` (`App.jsx:374-378`) with teammates and Threads but no Favorites or Settings; the bell and avatar are crammed into the bar; the breakpoint (900px) matches nothing else in the CSS (640, 760, 1120, 1180 are also used). *Why it hurts:* two IAs to maintain and test, and a phone user cannot reach the same places.
8. **Navigation knowledge is duplicated across consumers.** `GO_KEYS` (`Shortcuts.jsx:9-13`) has Tasks, Signals and Meetings (not sidebar rows) and lacks Automations, Artifacts and Connectors. The palette's Pages group reads `NAV` and then splices in Review and Morning brief (`GlobalSearch.jsx:58-60`). The mobile menu reads `navFor`. *Why it hurts:* the keyboard map, the palette and the sidebar disagree about what the top-level places are.
9. **The floating Ask pill overlaps content and duplicates entry points.** `SideChat.jsx:74-89`, hidden by an allowlist of 10 routes (`NO_PILL`). *Why it hurts:* it covers the last row of every board and form, adds a third composer next to Home's and the side panel's, and the allowlist must be edited for each new full-height page.
10. **Menus are overloaded and overlap.** The user menu has about 20 entries including setup, theme radios, help items and prototype tools (`Shell.jsx:74-95`). The workspace menu repeats Settings and Plans and billing (`:248-254`). *Why it hurts:* a long menu reads as "we did not decide", and two menus with the same items make neither one trustworthy.
11. **Tabs are styled and wired wrong.** Uppercase 12px semibold green (`styles.css:48`, `controls.css:20-24`), and route navigation uses `role="tablist"` with no arrow-key support and no `tabpanel` (`ui.jsx:237-245`). *Why it hurts:* uppercase tabs are the loudest thing under the header; a screen reader announces "tab" for what is really a link to another URL.
12. **No shell layer model.** 18 unordered z-index tokens (`styles.css:237-253`: 0, 1, 2, 3, 4, 5, 10, 20, 30, 40, 45, 50, 60, 70, 80, 90, 1000). *Why it hurts:* the sidebar peek, sheets, popovers, the palette and toasts need a fixed stacking order, or overlays will keep landing under each other.
13. **Shell.jsx mixes concerns.** About 160 of its 433 lines render chat messages (`:262-433`). *Why it hurts:* the side chat imports the shell to render a thread, so the shell cannot be replaced cleanly without moving that code first.

---

## 4. Target spec

### 4.1 What we take from the HMS (radt) sidebar

Studied: `radt-frontend/src/layouts/Dashboard/Sidebar.jsx`, `SidebarSection.jsx`, `sidebarMenuConfig.js`, `sidebarRouteUtils.js`, `sidebarFeatureFilter.js`, `sidebarIcons.js`, `Sidebar.module.css`, `Dashboard.jsx`, and `src/hooks/useWorkspaceAutoCollapse.js`.

| HMS idea | Where | What Raya takes |
|---|---|---|
| One static menu config is the single source; other consumers (the shell's module search) read it | `sidebarMenuConfig.js:5`, comment in `sidebarIcons.js:4-8` | `src/app/shell/nav.config.js` is the only list of places. Sidebar, palette, G-keys, shortcut sheet, mobile sheet, breadcrumbs roots and titles read it |
| Pure route utilities with tests: `menuPathMatches`, `findModuleForPath`, `findActiveMenuSelection`, `getDefaultRouteForModule` | `sidebarRouteUtils.js:70-138`, `sidebarRouteUtils.test.js` | `resolveActiveNav(route, groups)`: pure, longest match wins, unit-tested against every route |
| Permission filtering as a pure function over the config, returning a new tree | `sidebarFeatureFilter.js:16-111` | `buildNav(ctx)`: filters items by `requires` (plan, role, flag, stage) and merges dynamic rows (custom objects) |
| Icons mapped outside the config, every name verified against the icon registry by a test, no icon repeated within a menu | `sidebarIcons.js:15-27`, `:66-117`, `sidebarNav.test.jsx` | Same rule for Iconsax: `nav.test.js` fails on an unknown icon name or a repeated icon |
| Collapsed state is the library Sidebar in `collapsed` mode, not CSS hacks; labels kept accessible | `Sidebar.jsx:157-168` | shadcn `collapsible="icon"`: labels hidden by the primitive, `sr-only` names kept, tooltips from `SidebarMenuButton tooltip` |
| Pin is remembered per module in `localStorage` with a namespaced key; private mode still works | `useWorkspaceAutoCollapse.js:47-71` | `raya:sidebar:v1` key, try/catch reads and writes |
| Peek as an overlay, never a push, so the workspace does not reflow under the cursor | `useWorkspaceAutoCollapse.js:25-30` | Tablet peek is an overlay; only the deliberate desktop toggle changes content width |
| Small screens get a different tree (drawer), chosen in JS, with focus restore, scroll lock and Escape | `Dashboard.jsx:28-40`, `:62-119` | shadcn's mobile Sheet does exactly this; we keep its focus restore and add close-on-navigate |
| Breakpoints by tier, not percentages | `Dashboard.jsx:34-40` | 768 / 1280 tiers below |

What we do not take: the two-level rail plus section panel (Raya has about 12 places, not 11 modules with 80 screens), hover-to-peek on desktop (distracting for a single-level nav), and the auto-collapse on first workspace click (Raya pages are not long data-entry forms).

### 4.2 Information architecture of the sidebar

Order is the order of a rep's day. Group labels come back: they are what lets the list grow (custom objects, favorites, threads) without turning into a stack of equal rows.

```
[Workspace switcher]                      header
[Search                         ⌘K]       quick action

Home                              G H
Inbox                        [13] G I     opens the notifications sheet

RECORDS  (label, sentence case: "Records")
Deals                             G D
Companies                         G C
Events                            G E
<custom objects with inSidebar>           dynamic, after built-ins

RAYA  ("Raya")
Agents                       [2]  G A     neutral badge: agents waiting on you
Automations                       G U
Knowledge                         G K
Artifacts                         G R

FAVORITES  (collapsible, hidden when empty)
<starred views and records, max 7, then "Show all">

THREADS  (collapsible, + action)
<pinned threads>
<recent threads, max 8>
All threads

---------------- footer ----------------
[Status slot: meeting now / sync progress]   one at a time
Connectors                        G O
Settings                          G ,  (also ⌘,)
[User row]
```

Rules:
- Group labels are 12px sentence case, not uppercase (the skeleton above uses caps only to show where labels sit).
- **Inbox** replaces the "Notifications" label (shorter, matches the "Needs you" content). It is a `button` with `aria-haspopup="dialog"` and `aria-expanded`, and it shows the active style while its sheet is open.
- **Settings mode** stays: on `#/settings/*` the sidebar content swaps to the Settings nav (`SettingsNav.jsx:14-60` groups), and the header becomes a "Settings" back row to the last non-settings page (keep `raya_settings_back`, `App.jsx:259`). Same primitives, second config (`settings.nav.config.js`).
- Dead code goes: `WORK_NAV`, `NAV_SECTIONS`, `NavSection`, the beginner "Show more" row, `navFor`'s unused argument (`Shell.jsx:46-52`, `:174-182`, `:197-202`, `:220`).
- Badges: count badges only on Inbox (attention tone) and Agents (neutral). Everything else uses a dot (Threads unread) or nothing. Max "99+". Counts in Geist Mono with tabular figures.

### 4.3 The nav config (single source)

`src/app/shell/nav.config.js` (extension per the architecture slice; shapes below are what matters):

```js
// One row per place. Everything that names a top-level place reads this.
export const NAV = [
  { id: 'main', items: [
    { id: 'home',  label: 'Home',  icon: 'home-2',       href: '#/home',  match: ['/home', '/welcome', '/brief', '/tasks'], keys: 'g h' },
    { id: 'inbox', label: 'Inbox', icon: 'notification', action: 'openInbox', badge: 'inbox', badgeTone: 'attention', keys: 'g i' },
  ] },
  { id: 'records', label: 'Records', dynamic: 'customObjects', items: [
    { id: 'deals',     label: 'Deals',     icon: 'dollar-square', href: '#/pipeline', match: ['/pipeline', '/crm/deals', '/opportunities', '/pipeline-review', '/cycle'], keys: 'g d' },
    { id: 'companies', label: 'Companies', icon: 'building-4',    href: '#/accounts', match: ['/accounts', '/customers', '/meetings', '/contacts', '/crm/companies', '/crm/people', '/crm/leads'], keys: 'g c' },
    { id: 'events',    label: 'Events',    icon: 'calendar-2',    href: '#/events',   match: ['/events', '/crm/attendance'], keys: 'g e' },
  ] },
  { id: 'raya', label: 'Raya', items: [
    { id: 'agents',      label: 'Agents',      icon: 'cpu-charge',      href: '#/agents',      match: ['/agents', '/team', '/team-thread', '/skills'], badge: 'agentsWaiting', keys: 'g a' },
    { id: 'automations', label: 'Automations', icon: 'flash-1',         href: '#/automations', match: ['/automations', '/signals', '/journeys', '/plays'], keys: 'g u' },
    { id: 'knowledge',   label: 'Knowledge',   icon: 'book-1',          href: '#/knowledge',   match: ['/knowledge', '/autofill'], keys: 'g k' },
    { id: 'artifacts',   label: 'Artifacts',   icon: 'document-text-1', href: '#/artifacts',   match: ['/artifacts'], keys: 'g r' },
  ] },
  { id: 'favorites', label: 'Favorites', collapsible: true, dynamic: 'favorites' },
  { id: 'threads',   label: 'Threads',   collapsible: true, dynamic: 'threads', action: { icon: 'add', label: 'New thread', run: 'newThread' },
    rail: { id: 'threads', label: 'Threads', icon: 'messages-2', href: '#/chats' } },
]
export const NAV_FOOTER = [
  { id: 'connectors', label: 'Connectors', icon: 'link-21',   href: '#/connectors', match: ['/connectors', '/import'], keys: 'g o' },
  { id: 'settings',   label: 'Settings',   icon: 'setting-2', href: '#/settings',   match: ['/settings'], keys: 'g ,', alt: 'mod+,' },
]
```

Item fields: `id`, `label`, `icon` (Iconsax name, linear by default, bulk when active), `href` (a real link), `match` (path prefixes; a record path resolves through `ia.js homeOf` first), `keys` (G sequence), `badge` (a selector name resolved in `nav.badges.js`), `badgeTone` (`neutral` default, `attention`), `requires` (`{ plan, role, flag, stage }`), `action` (for Inbox, which opens a sheet instead of navigating).

Functions, all pure and unit-tested in `nav.test.js`:
- `buildNav(ctx)`: applies `requires`, merges custom objects (`customObjectsList().filter(o => o.inSidebar)`, today `Shell.jsx:194`) after the built-in Records rows, merges favorites and threads.
- `resolveActiveNav(route, nav)`: record routes (`/crm/<object>/<id>`) go through `homeOf(object).nav` (`ia.js:21`); everything else picks the longest `match` prefix. Replaces `ROW_OF`, `navOf` and `SECTION_OF`.
- Tests: every path in today's `KNOWN_ROUTES` lights exactly one row or is listed as intentionally unlit (sign-in, demo); every icon name exists in the Iconsax registry; no icon repeats across the sidebar; every `keys` value is unique and appears in the shortcut sheet.

Icon names above are proposals from the Iconsax set and must be verified once the Iconsax MCP is connected (the icon slice owns the registry). Rule: linear at rest, bulk on the active row, never bold in the nav.

### 4.4 Route registry (feeds titles and breadcrumbs)

The shell needs one place that knows, per route: its page title, its crumbs and its nav match. Today that knowledge is in `viewTitle` (`App.jsx:88-134`), `KNOWN_ROUTES` (`:138-142`), `ROW_OF` and ad-hoc breadcrumbs. Decision: `src/app/routes.js` exports a table:

```js
{ id: 'company', path: '/crm/companies/:id', parent: 'companies',
  title: (p, s) => titleOf(s, 'company', p.id) || 'Company',
  page: () => import('../pages/Crm').then(m => m.RecordPage) }
```

- Breadcrumbs = walk `parent` to the root; the root's label and href come from `nav.config`.
- `document.title` = the last crumb + " · Raya" (today's rule, `App.jsx:183`), announced politely on change (keep `#route-announcer`, `App.jsx:184`).
- The 20 redirect effects (`App.jsx:189-283`) become a `REDIRECTS` table of `{ from, to }` functions run once per route change. That is the architecture slice's to finish; the shell only needs `routes.js` to exist.

### 4.5 Layout and dimensions

Shell tokens (add to the foundation token file; names follow shadcn's `--sidebar-*` convention so the owned `sidebar.jsx` reads them directly):

| Token | Value | Use |
|---|---|---|
| `--sidebar-width` | `16rem` (256px) | Expanded sidebar |
| `--sidebar-width-icon` | `3.5rem` (56px) | Collapsed rail |
| `--sidebar-width-mobile` | `min(85vw, 18.75rem)` (300px max) | Mobile sheet |
| `--shell-inset` | `0.5rem` (8px) | Gap around the inset content card at 1024px and up; 0 below |
| `--topbar-h` | `3rem` (48px) | Top bar, all widths from 768px |
| `--topbar-h-mobile` | `3.5rem` (56px) | Mobile top bar (fits 44px targets with 6px padding) |
| `--tabsbar-h` | `2.5rem` (40px) | Page tabs row |
| `--nav-row-h` | `2rem` (32px); `2.5rem` (40px) under `(pointer: coarse)` | Sidebar rows |
| `--nav-row-gap` | `1px` | Between rows |
| `--nav-group-gap` | `0.75rem` (12px) | Between groups; no hairlines |
| `--nav-icon` | `1.25rem` (20px) | Sidebar icons |
| `--rail-button` | `2.25rem` (36px) square, radius 8px | Rail items |
| `--ask-panel-width` | `25rem` (400px) | Ask Raya panel |
| `--inbox-sheet-width` | `27.5rem` (440px) | Notifications sheet |

Typography in the shell (Manrope for text, Geist Mono for counts and keys):

| Element | Font | Size / line | Weight | Colour token |
|---|---|---|---|---|
| Nav row | Manrope | 14 / 20 | 500; 600 when active | `--sidebar-foreground` at 80% (rest), 100% (active) |
| Group label | Manrope | 12 / 16 | 600 | `--sidebar-foreground` at 55% |
| Workspace name | Manrope | 14 / 20 | 700 | `--sidebar-foreground` |
| Plan line under it | Manrope | 12 / 16 | 500 | muted |
| Kbd hints, badge counts | Geist Mono | 11 / 16 | 500, `tabular-nums` | muted; badge per tone |
| Top bar current crumb (page title) | Manrope | 16 / 24 | 600, tracking -0.01em | `--foreground` |
| Top bar ancestor crumbs | Manrope | 14 / 20 | 500 | `--muted-foreground` |
| Page tabs | Manrope | 14 / 20 | 500; 600 selected | muted; `--foreground` selected |

Sidebar internal spacing: horizontal padding 8px; row padding 0 8px; icon to label gap 8px; header 56px (top bar 48 + inset 8, so the workspace row centres on the top bar line); search row 32px with 4px below; footer padding 8px, user row 40px.

Colour roles (values are owned by the colour slice; roles here are fixed):
- Light theme: `--sidebar` is the app canvas (`neutral-50`), content sits on a white inset card with a 1px `--border` and 12px radius. Dark theme: `--sidebar` is `neutral-950`, card `neutral-900`.
- Active row: `--sidebar-accent` background (`neutral-200` light / `neutral-800` dark), `--sidebar-accent-foreground` text, icon bulk in `--sidebar-primary` (brand green, AA on the accent background). No left indicator bar.
- Hover: `--sidebar-accent` at 60%. Focus: 2px `--sidebar-ring`, inset, on `:focus-visible` only.
- Attention badge: brand green soft fill (`--primary` at 14%) with `--primary` text, not a solid pill. Neutral badge: `--sidebar-accent` fill, muted text.
- The sidebar stops being force-dark in light mode (see Open questions). If the owner wants it dark, it becomes one token switch, `data-sidebar-tone="inverted"` on the sidebar root, which re-points the `--sidebar-*` tokens only. No more re-pointing of the global theme tokens.

### 4.6 Wireframes

Expanded, desktop 1440 (sidebar 256, inset card, Ask panel closed):

```
+--------------------------+-----------------------------------------------------------------------------------+
| [R] Ben's workspace    v |  +-----------------------------------------------------------------------------+  |
|     Growth plan          |  | [||] | Deals                              [Import] [+ New deal]  |  [* Ask ⌘J] |  | <- top bar 48
|                          |  |-----------------------------------------------------------------------------|  |
| [o] Search          ⌘K   |  | Deals    Leads?                                                             |  | <- tabs 40 (only if module has tabs)
|                          |  |-----------------------------------------------------------------------------|  |
| [h] Home                 |  | [All] [Open] [Closing 30d] [+ View]      [Search]  [Filter] [Sort] [Board v]|  | <- toolbar (toolbar slice)
| [b] Inbox           13   |  |                                                                             |  |
|                          |  |  page content (the only scroll container)                                   |  |
| Records                  |  |                                                                             |  |
| [$] Deals    (active)    |  |                                                                             |  |
| [#] Companies            |  |                                                                             |  |
| [c] Events               |  |                                                                             |  |
| [*] Renewals   (custom)  |  |                                                                             |  |
|                          |  |                                                                             |  |
| Raya                     |  |                                                                             |  |
| [a] Agents           2   |  |                                                                             |  |
| [f] Automations          |  |                                                                             |  |
| [k] Knowledge            |  |                                                                             |  |
| [d] Artifacts            |  |                                                                             |  |
|                          |  |                                                                             |  |
| Favorites             v  |  |                                                                             |  |
| [$] Closing this month   |  |                                                                             |  |
|                          |  |                                                                             |  |
| Threads           +   v  |  |                                                                             |  |
|  Prep Acme review     .  |  |                                                                             |  |
|  Q4 forecast             |  |                                                                             |  |
|  All threads             |  |                                                                             |  |
|--------------------------|  |                                                                             |  |
| [Acme review · in 12 min]|  |                                                                             |  |
| [l] Connectors           |  |                                                                             |  |
| [g] Settings             |  |                                                                             |  |
| (B) Ben Morgan        ^  |  +-----------------------------------------------------------------------------+  |
+--------------------------+-----------------------------------------------------------------------------------+
  256px                     8px inset gap all round the card
```

Collapsed rail, desktop (56px; tooltips on hover and focus):

```
+------+------------------------------------------------------------------------------------------------------+
| [R]  |  +------------------------------------------------------------------------------------------------+  |
|      |  | [||] | Companies › Acme Corp                         1/11 [^][v]  [Message] [...] | [* Ask ⌘J] |  |
| [o]  |  |------------------------------------------------------------------------------------------------|  |
|      |  |  record header and record body (record slice)                                                  |  |
| [h]  |  |                                                                                                |  |
| [b]• |  |                                                                                                |  |
| ---  |  |       tooltip on hover:  +---------------------+                                               |  |
| [$]  |  |                          | Deals          G D  |                                               |  |
| [#]  |  |                          +---------------------+                                               |  |
| [c]  |  |                                                                                                |  |
| [*]  |  |                                                                                                |  |
| ---  |  |                                                                                                |  |
| [a]• |  |                                                                                                |  |
| [f]  |  |                                                                                                |  |
| [k]  |  |                                                                                                |  |
| [d]  |  |                                                                                                |  |
| ---  |  |                                                                                                |  |
| [m]  |  |   (Threads: one rail icon to #/chats; Favorites hidden)                                        |  |
|      |  |                                                                                                |  |
| [i]  |  |   (status slot: an icon with a live dot; tooltip "Acme review in 12 min")                      |  |
| [l]  |  |                                                                                                |  |
| [g]  |  |                                                                                                |  |
| (B)  |  +------------------------------------------------------------------------------------------------+  |
+------+------------------------------------------------------------------------------------------------------+
 56px    "---" is a 12px gap with a 16px hairline centred (group boundary in the rail only)
```

Tablet 1024, rail by default, toggle opens a peek overlay (content does not move):

```
+------+=========================+---------------------------------------------------------------------+
| rail | sidebar 256 (peek)      |  content keeps its width; no scrim; shadow-lg on the peek edge      |
|      | closes on: Esc, outside |                                                                     |
|      | click, navigation, ⌘B   |                                                                     |
+------+=========================+---------------------------------------------------------------------+
```

Mobile 390, sheet from the left with the same sidebar content:

```
+----------------------------------+      +--------------------------+-------+
| [=]  Deals          [o] [*] [b]13|      | [R] Ben's workspace    v |       |
|----------------------------------|      | [o] Search               | scrim |
| tabs (scroll horizontally)       |      | Home                     |       |
| toolbar (one row, overflow menu) |      | Inbox               13   |       |
| content                          |      | Records ...              |       |
|                                  |      | ...                      |       |
|                                  |      | (B) Ben Morgan        ^  |       |
+----------------------------------+      +--------------------------+-------+
 56px bar: menu, title (last crumb,        300px sheet, focus trapped, closes on navigate
 back chevron on detail pages), search,
 Ask, inbox bell with count
```

### 4.7 Collapse, persistence and responsive behaviour

| Width | Default | Toggle (button or ⌘B) | Persisted |
|---|---|---|---|
| 1280px and up | Expanded (first visit) | Expanded <-> rail, pushes content, 200ms width transition | Yes, `raya:sidebar:v1` = `{"open": true}` |
| 768 to 1279px | Rail | Opens a peek overlay (256px, `position: fixed`, `--z-sidebar-peek`), content does not reflow | No; always starts as rail |
| Under 768px | Hidden | Opens the Sheet (left, 300px) | No |

- Ask Raya panel interaction: at 1280 to 1439px, opening the Ask panel collapses the sidebar to the rail for as long as the panel is open and restores the saved state on close (not written to storage). At 1440px and up both stay docked. Under 1280px the Ask panel is an overlay sheet from the right.
- Migration: on first load read the old keys once (`raya_side_mini` from `App.jsx:147`, `raya_recents_folded` from `RecentChats.jsx:21`), write the new keys, remove the old ones.
- Group fold state: `raya:sidebar:groups:v1` = `{"favorites": true, "threads": true}`.
- All storage reads and writes in try/catch with in-memory fallback (HMS `readPinned`, `useWorkspaceAutoCollapse.js:54-71`).
- The toggle lives in one place in both states: the top bar's left edge (`SidebarTrigger`, icon `sidebar-left`), as in sidebar-07. Plus shadcn's `SidebarRail` (the 4px hit strip on the sidebar edge) for click-to-toggle. The sidebar header no longer carries a toggle.
- Motion: width `200ms cubic-bezier(0.2, 0, 0, 1)`; labels fade out in 120ms before the width shrinks; peek and sheet slide in 220ms, out 160ms; `prefers-reduced-motion` makes all of them instant (opacity only for the sheet).

### 4.8 Mapping to shadcn's Sidebar (sidebar-07)

Install the block and own it: `npx shadcn@latest add sidebar-07` gives `components/ui/sidebar` plus the block's `app-sidebar`, `nav-main`, `nav-projects`, `nav-user`, `team-switcher`. We keep the primitives and rewrite the block files as Raya components.

| shadcn piece | Raya use |
|---|---|
| `SidebarProvider` | In `AppShell`. Controlled `open` / `onOpenChange` wired to `useShellLayout()` (localStorage, tablet and Ask-panel rules). Replace the block's cookie write with our storage |
| `Sidebar collapsible="icon" variant="inset"` | `AppSidebar`. Inset gives the content card on the sidebar canvas |
| `SidebarHeader` | `WorkspaceSwitcher` (team-switcher rewritten) + the Search row |
| `SidebarContent` > `SidebarGroup` > `SidebarGroupLabel` / `SidebarGroupAction` / `SidebarGroupContent` | One `NavGroup` per config group. `SidebarGroupAction` is the Threads "+" |
| `SidebarMenu` / `SidebarMenuItem` / `SidebarMenuButton asChild isActive tooltip` | Every row; `asChild` wraps an `<a href>` so rows are real links. `tooltip` gets `{ children: <>{label}<Kbd>{keys}</Kbd></> }` |
| `SidebarMenuBadge` | Inbox and Agents counts |
| `SidebarMenuAction showOnHover` | The ⋯ on thread and favorite rows (Pin, Rename, Mark unread, Archive, Delete, from `RecentChats.jsx:50-60`) |
| `Collapsible` around a `SidebarGroup` | Favorites and Threads folding |
| `SidebarMenuSkeleton` | Threads and Favorites while store hydrates |
| `SidebarFooter` | Status slot, Connectors, Settings, `UserMenu` (nav-user rewritten) |
| `SidebarRail` | Edge toggle |
| `SidebarInset` | Wraps `TopBar` + `<main id="main">` |
| `SidebarTrigger` | First item in `TopBar` |
| `useSidebar()` | `{ state, open, setOpen, openMobile, setOpenMobile, isMobile, toggleSidebar }` for the trigger, the Ask-panel rule and the palette's "Toggle sidebar" action |

Edits to the owned `components/ui/sidebar`:
1. Constants: `SIDEBAR_WIDTH = "16rem"`, `SIDEBAR_WIDTH_ICON = "3.5rem"`, `SIDEBAR_WIDTH_MOBILE = "18.75rem"`; read from the tokens above, not hard-coded in two places.
2. Remove the cookie write in `setOpen`; persistence is the caller's job through `onOpenChange`.
3. Keyboard: keep `SIDEBAR_KEYBOARD_SHORTCUT = "b"` with Cmd or Ctrl, but skip it when focus is in a `contenteditable` or an element with `data-rich-text` (bold belongs to the editor there).
4. Tablet peek: add an `isTablet` value to the context (768 to 1279px via `matchMedia`); when tablet and open, set `data-peek="true"` on the sidebar container so it renders `position: fixed` over content while the gap element stays at the icon width. Close on route change, Escape and pointerdown outside.
5. `SidebarMenuButton` tooltip: `TooltipProvider delayDuration={300} skipDelayDuration={150}`, side right, 8px offset; shown only in rail and peek-closed states (shadcn default behaviour), never on mobile.
6. Coarse pointer: row height 40px, rail button 44px hit area via a pseudo-element (no layout shift).

### 4.9 Top bar (every page)

One shell-owned component, `TopBar`, sticky at the top of the inset card. Pages never draw their own header row again; they declare it.

Anatomy, left to right:
1. `SidebarTrigger` (36px ghost icon button, tooltip "Toggle sidebar ⌘B").
2. 1px vertical separator, 16px tall.
3. `Breadcrumbs`: ancestors as links (14/20, muted), separator `arrow-right-3` 14px, current crumb as the page `h1` (16/24, 600). On index pages the trail is just the module, so the module name is the title.
4. Flexible gap.
5. Page actions slot: up to 2 visible buttons (primary last, rightmost), then a "More" (`more` icon) menu that is always last. On record pages the record pager (`1/11`, previous and next) comes before the actions.
6. 1px separator.
7. `AskButton`: ghost button, `magic-star` icon, label "Ask", `Kbd` "⌘J"; icon-only under 1024px. Pressed state while the panel is open (`aria-pressed`).

API (the page header contract):

```jsx
// In a page. Renders nothing in place; fills the shell's top bar through context.
<PageHeader
  crumbs={[{ label: 'Companies', href: '#/accounts' }]}   // optional; default comes from routes.js
  title="Acme Corp"                                         // optional; default from routes.js
  actions={[{ id: 'new', label: 'New deal', icon: 'add', variant: 'primary', keys: 'n', onSelect }]}
  pager={{ index: 0, total: 11, prev, next }}               // record pages only
/>
```

- Overflow is the component's job, measured on the top bar width: at 1024px and up, 2 visible actions; 768 to 1023px, the secondary turns icon-only with a tooltip; under 768px, every action except the primary goes into More, and the primary becomes icon-only if the title would truncate below 12 characters. This kills the wrapping seen in `extra-shell-expanded-light-1024.png` and the 3-row stack in `extra-shell-mobile-light-390.png`.
- Search inputs, view switchers and filters are not header actions. They move to the toolbar row (toolbar slice). Deals today puts search and 4 buttons in the header (`11.png`); after this, the header holds Import and New deal only.
- No description line. The current `desc` props ("Every show, from who to invite to what it returned.", `Events.jsx:91`) are removed; what they said belongs in empty states. This is the "does not over-explain" rule applied to chrome.
- Home is the one exception for content: its greeting stays in the page body; its top bar shows "Home" and the Ask button is hidden (Home has its own composer).

Top bar per page:

| Route | Crumbs (current crumb = h1) | Actions (max 2 + More) | Tabs row |
|---|---|---|---|
| `#/home` | Home | none | none |
| `#/pipeline` | Deals | Import, New deal; More: Sales cycle, Pipeline review | Only when custom objects are homed to Deals (`hubTabs('pipeline')`) |
| `#/accounts` | Companies | New company (per active tab: New person, New lead) | Companies, People, Leads, Meetings, homed custom objects |
| `#/events` | Events | New event | Events, Attendance |
| `#/events/:id` | Events › {event} | event actions | event tabs (in-page) |
| `#/agents/*` | Agents | New job (menu) | Agents, Jobs, Activity, Library |
| `#/team/:id` | Agents › {teammate} | teammate actions | none |
| `#/agents/a/:id/settings` | Agents › {teammate} › Job settings | Save | job tabs (in-page) |
| `#/automations`, `#/signals` | Automations | New automation | Automations, Signals |
| `#/automations/:id` | Automations › {name} | Run, More | in-page |
| `#/knowledge` | Knowledge | Add source | Knowledge tabs |
| `#/artifacts` | Artifacts | New artifact | none |
| `#/artifacts/:id` | Artifacts › {title} | Share, More | none |
| `#/connectors` | Connectors | none | categories if any |
| `#/crm/:object/:id` | {module from `homeOf`} › {record} | pager; record actions (record slice) | record tabs (in-page) |
| `#/meetings/:id` | Companies › Meetings › {meeting} | Join or Brief | none |
| `#/chats` | Threads | New thread | Active, Archived |
| `#/chat/:id` | Threads › {title} | Open in panel, More | none |
| `#/settings/:section` | Settings › {section} | Save (sections with forms) | none; and the duplicate in-page H1 is removed |
| `#/get-started`, `#/import`, `#/build`, `#/brief`, `#/tasks`, `#/cycle`, `#/pipeline-review` | parent module › page (from `routes.js`) | page actions | as today |

Breadcrumb rules: at most 3 levels visible; deeper trails collapse the middle into a `BreadcrumbEllipsis` dropdown; the current crumb truncates at 40ch with the full name in a tooltip; under 768px only the current crumb shows, with a back chevron to the parent crumb when there is one. Crumbs are links, so Cmd-click works.

### 4.10 Page tabs

`PageTabs` replaces `SectionTabs`, `ModuleTabs` and route use of `Tabs`:
- Route tabs (each tab is a URL) render as `<nav aria-label="{Module} views">` with links and `aria-current="page"`, not `role="tablist"`. In-page tabs (record sections, drawer tabs) use Radix `Tabs` (shadcn `tabs`) with real `tabpanel`s and arrow keys.
- Look: sentence case, 14/20 Manrope 500 (600 selected), muted to foreground, 2px underline in `--foreground` (not green), 40px row, 20px gap between tabs, 16px page gutter. Counts as a neutral 11px Geist Mono badge after the label, shown on every tab including 0 (godbook tab rule), no bullets.
- Overflow: horizontal scroll with edge fades under 768px; at 768px and up, tabs that do not fit go into a trailing "More" dropdown.
- Sticky under the top bar.

### 4.11 Command palette (Cmd K)

`CommandPalette` on shadcn `Command` (cmdk) inside `CommandDialog`, 640px wide, top 15vh. Replaces `GlobalSearch.jsx` while keeping its ranking (`hit` and `score`, `GlobalSearch.jsx:37-51`) as cmdk's `filter`.

Groups and order (empty query):
1. Recent: last 5 visited records and pages (new, kept in `raya:recent:v1`).
2. Go to: every `nav.config` item (no extra pages spliced in), each with its `G x` hint.
3. Actions: New deal, New company, New automation, New thread, Ask Raya (⌘J), Toggle sidebar (⌘B), Theme: Light / Dark / System, Keyboard shortcuts (?).

With a query, add: Companies, People, Deals, Events, custom objects, Agents (your team), Explore jobs, Threads; 5 per group with "Show all N" opening the list page with `?q=` (today's `all(q)` behaviour, `GlobalSearch.jsx:72-80`).

Rules: Enter opens, Cmd Enter opens in a new tab, Escape closes and returns focus to the opener (today's `searchFrom`, `App.jsx:150-162`), the input keeps the query for 30 seconds after close so reopening resumes. Entries: Cmd K or Ctrl K globally (even while typing, as today), the sidebar Search row, the mobile top bar search icon.

### 4.12 Keyboard map (single source)

`src/app/shell/keymap.js`, rendered by `ShortcutSheet` and used for every tooltip `Kbd` (HMS rule: "a shortcut that is not a KEYMAP row does not exist for the user").

| Keys | Scope | Does |
|---|---|---|
| ⌘K / Ctrl K | global, also while typing | Command palette |
| ⌘B / Ctrl B | global, not in rich text | Toggle sidebar (rail, peek or sheet by width) |
| ⌘J / Ctrl J | global | Toggle Ask Raya panel, focus its composer |
| ⌘, / Ctrl , | global | Settings |
| G then H, I, D, C, E, A, U, K, R, O, `,` | global, not typing, within 1.2s (keep today's window, `Shortcuts.jsx:28-29`) | Go to Home, Inbox, Deals, Companies, Events, Agents, Automations, Knowledge, Artifacts, Connectors, Settings |
| ? | global, not typing | Shortcut sheet |
| / | list pages | Focus the page search |
| N | list pages | The page's primary New action |
| J / K | record pages | Next / previous record (the top bar pager) |
| Esc | overlay | Close the top layer only |
| ⌘Z / Ctrl Z | global, not typing | Undo the toast action (keep, `App.jsx:174-179`) |

Never bind: Cmd or Ctrl + N, T, W, L, R, P, F, D, H, Q, M, U (browser owned; godbook reserved list). No bare key runs a write action. `ShortcutHint` adds the key cap to a tooltip and sets `aria-keyshortcuts` on its child.

### 4.13 Workspace switcher and user menu

Workspace switcher (sidebar header; in the rail, the 24px logo tile alone opens the same menu):
- Trigger: 24px brand tile, workspace name (14/20, 700), plan line (12/16, 500, muted), `arrow-down-1` chevron. Height 40px.
- Menu (`DropdownMenu`, 260px): label "Workspaces"; the current workspace with a check; separator; Workspace settings; Invite people; Plans and billing (credits as meta in Geist Mono). One workspace in the prototype, but the list renders from an array so a second workspace is data, not code.

User menu (sidebar footer; mobile: sheet footer):
- Trigger: 24px avatar, full name, `arrow-up-2` chevron. Unseen "What's new" shows as a 6px dot on the avatar (today `Shell.jsx:97`).
- Menu, 240px, grouped and short:
  1. Header: name and email (not a link).
  2. Profile (`#/settings/profile`); Settings (⌘,); Set up Raya with the progress ring and "2 / 3" meta, only while incomplete (today `Shell.jsx:78`).
  3. Theme submenu: Light, Dark, System (radio).
  4. Help submenu: Help center, Keyboard shortcuts (?), What's new, Report a problem.
  5. Prototype submenu (only in prototype builds): Start as new user, Switch to repeat user, Show getting started.
  6. Log out (danger).
- Plans and billing leaves the user menu (it is a workspace thing). Workspace settings leaves the user menu for the same reason. No item appears in both menus.

### 4.14 Notifications (Inbox) entry

- Sidebar Inbox row (desktop and tablet), bell with count in the mobile top bar. G I and the palette open it. Old `#/for-review` links keep opening it (`App.jsx:240`).
- The drawer becomes a shadcn `Sheet` on the right, `--inbox-sheet-width` 440px, full width under 768px. Its tabs ("Needs you", "Updates") follow the in-page tab spec in 4.10 (sentence case, neutral counts), not the uppercase green style in `7.png`.
- Count = pending approvals + unread updates (keep `useBellCount`, `ReviewTable.jsx:64`). Badge tone is attention only while something waits on the user; unread updates alone show neutral.

### 4.15 Ask Raya entry

- The floating `AskPill` (`SideChat.jsx:74-89`) and its `NO_PILL` allowlist are removed.
- Entry points: the top bar Ask button, ⌘J, the palette action, and the "Ask Raya about {record}" item in record More menus.
- The panel (`SideChat`) docks as a second inset card on the right at 1280px and up (`--ask-panel-width` 400px, 8px gap), and is a right sheet below 1280px. Its composer keeps the dictation button the pill had (`SideChat.jsx:86`) and the record context chip (`:65`).
- Focus: opening focuses the composer; Escape or ⌘J closes and returns focus to the element that had it (keep `SideChat.jsx:38-43`).

### 4.16 Sidebar status slot

- One card at a time in the footer, priority: meeting live or starting within 60 minutes (`UpcomingMeeting`, `Shell.jsx:113-136`), then sync in progress (`SideSync`, `:140-146`).
- Card: 12px radius, `--sidebar-accent` fill, 8px padding, title 13/18 600 truncated, meta 12/16 in Geist Mono for times and percentages, one primary small button (Join or Brief) or a 4px progress bar. Dismiss is a 24px ghost icon.
- Rail: a 36px icon button (`video` for a meeting, `refresh-2` for sync) with an 8px live dot, tooltip carries the title and time; click does what the card's button does.

### 4.17 Layers (z-index)

Shell-owned stacking order (replaces the 18 ad-hoc values for shell surfaces; the foundation slice can fold these into its scale):

| Token | Value | Surface |
|---|---|---|
| `--z-sticky` | 10 | Top bar, tabs row, table headers inside the card |
| `--z-sidebar` | 20 | Docked sidebar |
| `--z-sidebar-peek` | 30 | Tablet peek |
| `--z-panel` | 40 | Ask panel and Inbox sheet below 1280px |
| `--z-sheet` | 50 | Mobile nav sheet, drawers |
| `--z-popover` | 60 | Menus, tooltips, popovers |
| `--z-command` | 70 | Command palette, shortcut sheet |
| `--z-toast` | 80 | Toasts |

### 4.18 Accessibility checklist for the shell

- Skip link stays first (`App.jsx:369`), targets `<main id="main" tabIndex={-1}>`.
- Landmarks: sidebar `<nav aria-label="Main">`, settings nav `aria-label="Settings"`, top bar is a `header` inside `main`'s region, breadcrumbs `<nav aria-label="Breadcrumb">` with `aria-current="page"` on the last crumb.
- Rail: every item keeps an accessible name (shadcn renders the label `sr-only` in icon mode); badges have text alternatives in the accessible name ("Inbox, 13 waiting"), and the visual badge is `aria-hidden`.
- Sheet and peek: focus trapped in the sheet, returned to the trigger on close; the peek is not modal (no trap) but closes on Escape and returns focus to the trigger.
- Hit targets: 44px under `(pointer: coarse)`; 8px between rail items.
- Route change announced politely (keep `#route-announcer`).
- Contrast: rest-state row text at least 4.5:1 on `--sidebar`; group labels at least 4.5:1 (they carry meaning now); active icon green at least 3:1 against the active fill.

### 4.19 Folder structure for the shell

```
src/
  app/
    AppShell.jsx            SidebarProvider + AppSidebar + SidebarInset(TopBar, main) + AskPanel + overlays
    routes.js               route table: path, parent, title, page loader, nav match
    redirects.js            the REDIRECTS table (moved out of App.jsx)
    shell/
      nav.config.js         NAV, NAV_FOOTER (4.3)
      settings.nav.config.js
      nav.badges.js         badge selectors (inbox, agentsWaiting)
      buildNav.js           requires filter + dynamic rows
      resolveActiveNav.js
      keymap.js             single shortcut source (4.12)
      useShellLayout.js     breakpoints, persistence, Ask-panel rule
      useHotkeys.js
      AppSidebar.jsx        groups, rows, rail fallbacks
      NavGroup.jsx
      WorkspaceSwitcher.jsx
      UserMenu.jsx
      SidebarStatus.jsx     meeting / sync card
      FavoritesGroup.jsx
      ThreadsGroup.jsx      (from RecentChats.jsx)
      TopBar.jsx
      Breadcrumbs.jsx
      PageHeader.jsx        context API that fills TopBar
      PageTabs.jsx
      RecordPager.jsx
      AskButton.jsx
      CommandPalette.jsx
      ShortcutSheet.jsx
      InboxSheet.jsx        (from ApprovalsDrawer)
      __tests__/nav.test.js, resolveActiveNav.test.js, keymap.test.js
  components/ui/            shadcn-owned primitives (sidebar, sheet, tooltip, ...)
  features/chat/Thread.jsx  moved out of Shell.jsx:276-433
```

### 4.20 Old to new mapping (this slice)

| Old | New |
|---|---|
| `App.jsx:366-406` layout, `.app-col`, `.app`, `.shell` | `app/AppShell.jsx` |
| `App.jsx:373-384` `header.margin-top` + nav `Menu` | Mobile `TopBar` variant + shadcn mobile `Sheet` with `AppSidebar` |
| `App.jsx:88-134` `viewTitle`, `:138-142` `KNOWN_ROUTES` | `app/routes.js` |
| `App.jsx:147-148` collapse state | `useShellLayout()` + `SidebarProvider` |
| `App.jsx:150-167` search open state and key | `CommandPalette` + `keymap.js` |
| `Shell.jsx:187-239` `Sidebar` | `AppSidebar` + `NavGroup` |
| `Shell.jsx:185-186` `ROW_OF`, `navOf`; `SectionTabs.jsx:15` `SECTION_OF` | `resolveActiveNav.js` |
| `data.js:81-101` `NAV` | `shell/nav.config.js` (data.js keeps domain data only) |
| `Shell.jsx:244-260` `WorkspaceMenu` | `WorkspaceSwitcher` |
| `Shell.jsx:62-105` `UserMenu` | `UserMenu` (shortened, submenus) |
| `Shell.jsx:113-146` `UpcomingMeeting`, `SideSync` | `SidebarStatus` |
| `Shell.jsx:151-161` `FavViews` | `FavoritesGroup` |
| `Shell.jsx:166-170` `SettingsBack`, `SettingsNav.jsx:100-` | `AppSidebar` settings mode + `settings.nav.config.js` |
| `Shell.jsx:276-433` `Thread` and reply parts | `features/chat/Thread.jsx` (no visual change in this slice) |
| `RecentChats.jsx` | `ThreadsGroup` (row actions kept) |
| `ReviewTable.jsx:67-75` `NotificationsRow`, `NotificationsBell` | Inbox row in `nav.config` + mobile bell in `TopBar` |
| `ReviewTable.jsx:80-` `ApprovalsDrawer` shell parts | `InboxSheet` (body content unchanged) |
| `PageHead.jsx` (both modes), `set-top`, `crm-breadcrumb` | `PageHeader` (context) rendered by `TopBar` + `Breadcrumbs` |
| `ui.jsx:237-245` `Tabs`, `SectionTabs.jsx`, `ModuleTabs.jsx` | `PageTabs` (route) and shadcn `Tabs` (in-page) |
| `GlobalSearch.jsx` | `CommandPalette` (ranking functions kept) |
| `Shortcuts.jsx` | `keymap.js` + `ShortcutSheet` + `useHotkeys` |
| `SideChat.jsx:74-89` `AskPill` | Removed; `AskButton` in `TopBar` |
| `SideChat.jsx:33-70` `SideChat` | `AskPanel` (docked inset card or sheet) |
| Sidebar CSS in `styles.css`, `system.css`, `devrev.css`, `linear.css`, `light.css`, `palette.css`, `theme.css` | Deleted for the shell; Tailwind classes in owned components + shell tokens |
| `Shell.jsx:54-56` `Logo` (name clashes with `ui.jsx:262` `Logo`) | `BrandMark` |

### 4.21 Build order for the engineer

1. Move `Thread` out of `Shell.jsx` (no visual change, unblocks everything).
2. Add `routes.js` and `nav.config.js` with their tests, reading the current pages. Make the old `Sidebar` read `nav.config` first, so the config is proven before the UI changes.
3. Add the shadcn primitives (sidebar, sheet, tooltip, dropdown-menu, collapsible, breadcrumb, command, dialog, separator, badge, kbd, avatar, skeleton, tabs, scroll-area) and the shell tokens.
4. Build `AppShell` + `AppSidebar` + `TopBar` + `PageHeader` behind a `?shell=v2` flag; port pages to `PageHeader` one module at a time (Deals and Companies first; they have the most header variants).
5. `CommandPalette`, `keymap.js`, `ShortcutSheet`.
6. Remove the Ask pill, dock the Ask panel, `InboxSheet`.
7. Delete the old shell CSS and the flag.

Definition of done for the slice: every route in `routes.js` renders inside the new shell at 1440, 1280, 1024, 768 and 390; the nav tests pass; axe has no shell violations; screenshots of each width saved to `docs/frontend-foundation/shots/after-*`.

---

## 5. Component needs

shadcn primitives (owned in `components/ui/`): `sidebar`, `sheet`, `tooltip`, `dropdown-menu` (with `DropdownMenuSub` and `DropdownMenuRadioGroup`), `collapsible`, `breadcrumb`, `command` + `dialog`, `separator`, `badge`, `kbd`, `avatar`, `button`, `skeleton`, `tabs`, `scroll-area`, `hover-card` (thread preview on hover, replaces the custom 500ms card in `RecentChats.jsx:7`).

Raya shell components (section 4.19): `AppShell`, `AppSidebar`, `NavGroup`, `WorkspaceSwitcher`, `UserMenu`, `SidebarStatus`, `FavoritesGroup`, `ThreadsGroup`, `TopBar`, `Breadcrumbs`, `PageHeader`, `PageTabs`, `RecordPager`, `AskButton`, `AskPanel`, `InboxSheet`, `CommandPalette`, `ShortcutSheet`, `ShortcutHint`.

From other slices:
- Icon slice: an `Icon` adapter over Iconsax (`name`, `variant` linear or bulk, `size`), a generated name registry the nav test can check, and verified names for the 16 shell icons proposed in 4.3 and 4.9 (`home-2`, `notification`, `search-normal-1`, `dollar-square`, `building-4`, `calendar-2`, `cpu-charge`, `flash-1`, `book-1`, `document-text-1`, `link-21`, `setting-2`, `messages-2`, `star-1`, `sidebar-left`, `magic-star`, plus chevrons `arrow-down-1`, `arrow-up-2`, `arrow-right-3`, and `more`, `add`).
- Token slice: the colour values behind the `--sidebar-*` roles, the spacing and motion scales, the z-index scale (4.17), Manrope and Geist Mono loaded with tabular figures.
- Page architecture slice: agreement that the top bar is the page header row (no separate hero block), the toolbar row below tabs, and the single scroll container in `main`.
- Record slice: record actions and identity header below the top bar; the pager API.

---

## 6. Open questions

1. **Sidebar tone in light mode.** It is dark today by an earlier owner decision ("Sidebar alone stays dark", `light.css:21`). This plan makes it light (canvas tone, content on a white inset card) and keeps dark as a one-attribute token switch. Keep it dark instead?
2. **"Inbox" instead of "Notifications"**, and staying a sheet rather than becoming a page. OK?
3. **Group labels "Records" and "Raya".** Earlier labels ("Records", "Automate") were removed on 22 Oct 2026. They come back here because custom objects, favorites and threads need structure to scale. Are these the names you want?
4. **Connectors and Settings in the footer**, Settings back as a row (today only in menus). OK?
5. **Removing the floating Ask pill** in favour of the top bar Ask button and ⌘J (dictation moves into the panel composer). OK on every page, including record pages?
6. **No description line in page headers.** Index pages lose their one-line descriptions (they move to empty states). OK?
7. **Mobile bottom tab bar** (Home, Inbox, Deals, Companies, More) as a phase 2 instead of hamburger-only. Want it?
8. **Tablet default**: rail with an overlay peek at 768 to 1279px, so iPad landscape and 1280 laptops differ. Or should 1024 to 1279 dock expanded like desktop?
9. **Multiple workspaces**: the switcher is built for a list. Is a second workspace in the prototype's future, or should the switcher be a static workspace header?
