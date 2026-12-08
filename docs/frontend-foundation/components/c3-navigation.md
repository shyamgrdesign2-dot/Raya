# C3. Navigation components

Owner: component workshop, cluster C3. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: spec plus live specimen; nothing under `src/`, `tests/` or `package.json` was changed.

Live specimen: `docs/frontend-foundation/components/specimens/c3-navigation.html` (theme `?theme=light|dark`, motion `?motion=reduce`, toggles in the header). Screenshots: `components/shots/c3-navigation-light.png`, `components/shots/c3-navigation-dark.png`.

Components: sidebar row (expanded and rail, badge, current, hover, nested, favorites, drag to reorder), group header, workspace switcher, user menu, sidebar status card, top bar, breadcrumbs, back affordances, page tabs, view tabs, command palette (rows, groups, states), dropdown menu, context menu, menu items (icons, keys, check, submenu, disabled, destructive, loading, success), kbd and tooltip, pagination and record pager.

This file is the source of truth for the shared primitives the chat v2 work adopts: menu and menu item, tooltip, kbd, the tab indicator, the count badge, and the two-glyph icon morph (pause to play, link to tick). Buttons and chips used here follow the button cluster; where this cluster needed one (tonal, ghost, xs), the values are listed in section 1.4 so they can be reconciled.

Inputs read: PLAN §2, §2.1, §4, §5, §6.1 to §6.10, §8.5, §8.6, §9; audit 05 and 06; `color/PALETTE.md` (palette v4.2.1); the user's images `1.png` to `18.png`; route shots in `shots/`; the running app at `localhost:5175` (palette, workspace menu and record captures taken for this spec); `src/components/Shell.jsx`, `ui.jsx`, `GlobalSearch.jsx`, `SectionTabs.jsx`, `ModuleTabs.jsx`, `src/pages/Settings.jsx`, and the `.nav-row` rules in `src/styles/*.css`; the Doctor Agent `CardShell.jsx`. The chat v2 files `chat/v2/02-card-shell-reference.md` and `03-spec.md` did not exist when this was written (the folder held only an empty `reference/`), so the sidebar status card applies the five card rules from the brief directly. Reconcile once those files land.

---

## 0. What makes these better than the benchmarks (summary)

1. **Current is a shape, not a colour.** The current row is a raised chip (card surface, hairline, 1px shadow) with a bulk icon and a 600 label. Linear and Notion mark current with a tint only; Raya's hover is the tint, so hover and current can never be confused (today they share one background, `theme.css:43-44`).
2. **The chip travels.** On navigation one chip glides to the new row (translateY, 200ms, ease-enter) while the old icon crossfades bulk to linear and the new one linear to bulk (150ms). Vercel's sliding hover highlight inspired it, but here the motion confirms where you went, not where the pointer is.
3. **No layout ever moves while text changes weight.** Rows and tabs reserve the 600 width with an invisible `::after` copy of the label, so selecting a tab or row never nudges its neighbours (Linear and Claude both shift by a pixel or two).
4. **The key hint confirms itself.** Pressing a real key sinks every matching key cap on screen for 100ms. Raycast teaches shortcuts by showing them; Raya also acknowledges them.
5. **One card grammar even in the sidebar.** The status card is the same shell as every Raya card: stroke (AI gradient while an agent works), header zone, one body block, footer zone with at most two non-solid actions. Pause morphs to play with a quarter turn, the stroke fades from gradient to neutral, the chip rolls from Working to Paused. Slack's call card and Linear's sync banners are one-offs; this is a system.
6. **The palette names what Enter will do.** The footer is an action bar (Raycast) and the active row shows the Enter key; records search has its own spinner after 300ms while pages and commands answer at once, so a slow index never blocks "Go to".
7. **Every state is a word for assistive tech and a shape for sighted users.** Error is a hollow ring in the rail and a triangle glyph in the row; a count is a filled dot; locked is a lock plus the plan word; unread is weight plus a dot.

---

## 1. Shared foundations used by this cluster

### 1.1 Colour tokens

Use [palette v4.2.1](../color/palette.css) and the [shared workshop aliases](specimens/shared/raya-system.css).

| Token | Use |
|---|---|
| `--sidebar`, `--sidebar-foreground`, `--side-active` | Sidebar canvas, row label and current row surface. |
| `--accent`, `--muted`, `--border-solid` | Hover, open and pressed row surfaces. |
| `--brand-soft`, `--brand-fg` | Unread counts. |
| `--kbd-bg`, `--kbd-line`, `--kbd-base` | Key cap face, edge and base. |
| `--toast`, `--toast-foreground`, `--inverse-muted` | Tooltip, toast and sequence chip. |
| `--skeleton`, `--shadow-md` | Loading placeholders and floating surfaces. |

Use the current palette contrast checks for the resolved pairs in both themes.

### 1.2 Type

Manrope for UI, Geist Mono for counts, positions, ranges, times and key caps. Row and tab labels `14/20 500` (`-0.006em`), selected `600`; menu items `13/20 500`; group labels and meta `12/16 600` and `500`; counts `12/16` mono 500 tabular; key caps `11/16` mono 500 (symbols such as ⌘ ⇧ ↵ render in the system face at 12 so they do not fall back to a thin glyph). Sentence case everywhere, no uppercase tabs.

### 1.3 Motion

Tokens from PLAN 4.6: `--d-fast 100`, `--d-base 150`, `--d-mod 200`, `--d-slow 300`, exits `100 / 150`; easings `--ease (0.2, 0, 0, 1)`, `--ease-in (0.16, 1, 0.3, 1)` for enters, `--ease-out (0.4, 0, 1, 1)` for exits, `--spring` (linear() curve) for drops and the star pop. Distances `--shift 4px`, `--scale-in .97`, `--press .98`, `--press-icon .94`, `--lift 1.02`.

Only `transform` and `opacity` animate. Two documented exceptions inherited from PLAN 4.6 and audit 06 §4.2: the sidebar's `width` (one element, 200ms) and colour fades on hover (not motion). Hover tints are drawn as `::before` layers whose opacity fades, so even those are opacity.

Reduced motion (`html[data-motion="reduce"]` or the OS setting): every travel and scale token goes to 0 (`--dm-*: 0ms`, `--shift: 0`, `--scale-in: 1`, `--press: 1`, `--lift: 1`) while fades of 100 to 150ms stay; spinners become a slow opacity pulse; skeletons stop pulsing and sit at 70% opacity; FLIP glides are skipped.

### 1.4 Small buttons used here (to reconcile with the buttons cluster)

| Variant | Height / radius / padding | Rest | Hover | Pressed |
|---|---|---|---|---|
| ghost `btn` | 32 / 8 / 0 12, gap 8, 13/20 500 | `--secondary-fg` text | `--accent` fill, fg text, 100ms | scale .98 |
| ghost `xs` (card footers) | 24 / 6 / 0 8, gap 4, 12/16 500 | same | same | same |
| tonal (green) | as size | `--brand-soft` fill, `--brand-fg` text | `--brand-soft-hover` | scale .98 |
| outline `xs` (card footers: Pause, Review) | 24 / 6 / 0 8 | `--bg` fill, 1px `--border-strong` + `--sh-xs`, `--fg` text | `--accent` | scale .98 |
| icon button | 32 / 8 (28 / 6 sm, 24 / 6 xs) | `--muted-fg` icon | `--accent` fill, fg icon | icon scale .94 |

---

## 2. Sidebar row (expanded)

### 2.1 Current Raya

- Rows are `<button>`s that call `go()` (`Shell.jsx:168`), so Cmd-click, middle-click and copy link do not work, and screen readers hear "button" for a place.
- Hover and current use the same fill (`theme.css:43-44`, `--side-bg-hover` for both), so the row under the pointer looks selected. The current icon turns brand green (`theme.css:47`, `images/2.png` Agents), putting the action colour in navigation.
- Four stylesheets fight over `.nav-row` (`devrev.css:13-16`, `system.css:296-299`, `theme.css:42-51`, `linear.css:56`); `transition: none` on rows (`system.css:296`); 12px radius on a 32px row (`linear.css:56`) looks bubbly; the focus ring is removed (`system.css:222`).
- A stage filter hides rows behind "Show N more" (`Shell.jsx:162-185`), so the sidebar changes shape as an account grows.
- The Inbox count is a solid green pill (`images/2.png` "15") that reads as a button.
- Row matching is spread over `ROW_OF`, `navOf`, `SECTION_OF` and `homeOf` (`Shell.jsx:150-161`).

### 2.2 Benchmarks

| Product | What it does especially well | Detail |
|---|---|---|
| Linear | Density and alignment. The 2024 redesign "adjusted the sidebar, tabs, headers, and panels to reduce visual noise" and aligned labels and icons on one axis; neutral icons got darker in light and lighter in dark for contrast; the sidebar is personalisable (reorder, hide, choose how unread shows). | Observed: about 28px rows, 16px icons, tint-only current state, instant hover. Sources: linear.app/now/how-we-redesigned-the-linear-ui, linear.app/changelog/2024-03-20-new-linear-ui, linear.app/changelog/2024-12-18-personalized-sidebar |
| Notion | Hover reveals row actions (More, Add) without reserving space; drag handle appears in the gutter. | Observed: about 30px rows, `⋯` and `+` fade in on hover, nested pages indent with a disclosure chevron. Source: notion.com help, "Navigate with the sidebar" |
| Claude.ai | Calm list of chats with a hover `⋯` menu (Star, Rename, Delete); Starred section above Recents; the new web look adds pins and custom sections and keeps Recents short. | Observed: label truncates with a fade, the `⋯` replaces trailing space on hover. Sources: guideflow "How to star a chat from the sidebar in Claude.ai"; testingcatalog "Anthropic rolling out a new look for Claude on the web" |
| ChatGPT | Chat rows show actions only on hover and keep the title full width otherwise; the current chat is a tinted pill. | Observed behaviour, no public write-up. |
| Attio | Favorites with folders and drag to reorder; the Lists section shows six then "Show all lists"; favorites are private to the member. | Sources: attio.com/help/reference/productivity-collaborating/navigating-your-workspace, attio.com/changelog/pin-favorites-in-your-sidebar |
| Arc | The selected tab is a raised, lighter surface on a tinted sidebar, so selection reads as an object, not a colour. Drag between pinned and unpinned regions. | Sources: resources.arc.net help centre; tidbits.com "Arc will change the way you work on the web" |

### 2.3 Raya target

**Anatomy.** Row 32 high (40 on coarse pointers), radius 8, padding 0 8, gap 8, full width of a 236 column (sidebar 256 minus 10 + 10 inset). Icon 20 in a 20 box (`Icon size="md"`); label `14/20 500`; trail cluster right aligned, gap 4. Rows are `<a href>` (`SidebarMenuButton asChild`). Label width reserves the 600 weight (`.label-w::after { content: attr(data-t); font-weight: 600; height: 0; visibility: hidden }`).

**States.**

| State | Visual | Icon (Iconsax, variant, size) | Motion | Reduced |
|---|---|---|---|---|
| Default | `--sidebar-fg` label, icon `--muted-fg` | semantic icon, linear, 20 | none | none |
| Hover | `::before` `--side-hover` tint, label and icon one step darker | linear, 20 | tint opacity 0 to 1, 100ms `--ease`; out 100ms | same (opacity) |
| Pressed | `::before` `--side-press` | linear, 20 | icon `scale(.94)`, 100ms | no scale |
| Focus visible | 2px `--ring` outline, offset -2 (inset, never clipped by the scroller) | as state | none (rings never animate) | none |
| Current | Raised chip: `--side-active`, `--sh-chip`; label 600 `--fg`; icon `--fg` | same icon, **bulk**, 20 | Chip glides from the previous row, translateY, 200ms `--ease-in`; icon crossfade linear out (opacity, scale 1 to 1.08) and bulk in (opacity, scale .82 to 1), 150ms | Chip jumps; icon crossfade 150ms stays |
| Current + hover | Chip holds, no extra tint | bulk | none | none |
| Attention count (Inbox) | `badge attn`: 20 high, radius 6, mono 12/16, `--attn-fg` on `--attn-bg`; aria-label "Inbox, 13 new" | none | Value rolls: old number translates up 70% and fades, new comes from below, 150ms | Swap |
| Needs you (Agents) | neutral badge (`--fg` 7% fill, `--secondary-fg`); aria "Agents, 2 need you" | none | roll | swap |
| Loading (syncing) | 14px spinner in `--muted-fg` in the trail, after 300ms; row `aria-busy` | linear | spinner rotate 700ms linear | opacity pulse 1.6s |
| Warning | `warning-2` linear 16 in `--warning-solid` in the trail; tooltip "1 expires soon" | `warning-2`, linear, 16 | glyph fades in 150ms | same |
| Error | `close-circle` linear 16 in `--danger-solid`; tooltip "Zoom stopped syncing"; aria "Connectors, 1 failed" (critic: was the `danger` triangle, which reads as a warning and disagreed with C2 and C4) | `close-circle`, linear, 16 | fade in 150ms | same |
| Locked (plan) | label and icon `--foreground-subtle`, `aria-disabled`, trail "Growth" meta + `lock` 16; click opens Plans | `lock`, linear, 16 | none | none |
| Truncated | 24px fade mask at the end instead of an ellipsis; tooltip only when cut | as state | none | none |
| Unread (threads) | label 600 `--fg` and a 6px `--brand-solid` dot before the time | `message-text`, linear | dot fades in 150ms | same |
| Hover actions (threads) | trailing time crossfades to a 24px `⋯` button | `more`, linear, 16 | opacity crossfade 100ms | same |
| Nested (folder child) | padding-left 36, icon 16 `--foreground-subtle`, aligned to the parent label | linear, 16 | none | none |
| AI | Not used. Nav rows never carry the AI hue (PLAN 8.5 rule 5); agent activity lives in the status card (section 6) | | | |

**Keyboard.** Rows stay in Tab order (links). Inside `<nav aria-label="Main">`, Up, Down, Home and End move between rows and foldable group headers; Enter follows; `.` opens the row's context menu; `[` and `⌘B` toggle the sidebar; G sequences jump (section 13). After navigation focus moves to the page H1 (`tabIndex=-1`, no visible ring).

**ARIA.** `aria-current="page"` on the current row; counts and states are spelled in `aria-label` ("Inbox, 13 new"); group wrappers `role="group" aria-labelledby` their label.

**Copy.** Labels are nouns: Home, Inbox, Deals, Companies, People, Events, Agents, Automations, Knowledge, Artifacts, Connectors, Settings. Counts cap at "99+".

## 3. Groups, favorites and reorder

### 3.1 Current Raya

No group labels (`Shell.jsx:137-147` removed them; the screen reader label stays), so 12 rows read as one list (`images/2.png`). Favorites exist (`FavViews`, `Shell.jsx:115-126`) but cannot be reordered, folded or removed from the sidebar. Threads (`RecentChats`) have no hover actions.

### 3.2 Benchmarks

Attio (drag to reorder favorites and folders, "Show all lists" after six), Linear (reorder and hide items, December 2024), Arc (drag between pinned and unpinned with a clear drop region), Notion (gutter drag handle, fold chevrons that appear on hover), Claude (Starred above Recents, a short Recents list with "Show all"). Sources as in 2.2.

### 3.3 Raya target

**Group header.** 28 high, padding 0 8, `12/16 600 --muted-fg`, sentence case ("Records", "Raya", "Favorites", "Threads"). 12px between groups, no hairlines (PLAN 6.2). Foldable groups (Favorites, Threads) are `<button aria-expanded aria-controls>`; the chevron (`arrow-down` linear 12, `--foreground-subtle`) sits right after the label, fades in on hover or focus (100ms) and stays visible while folded. Folding turns it to -90 degrees (transform, 150ms `--ease`). Threads shows a `+` icon button (24, `add` linear 16) on hover or focus.

**Fold motion.** Rows of the folded group fade (opacity 150ms); groups below glide into place with FLIP (measure, mutate, translateY from the delta to 0 over 200ms `--ease`). No `height` animates. Reduced: instant.

**Drag to reorder (Favorites).**

| State | Visual | Icon | Motion | Reduced |
|---|---|---|---|---|
| Handle | appears in the 10px gutter left of the row on hover | custom 6-dot drag glyph, 16, `--foreground-subtle` (Iconsax has no drag handle; PLAN 5.1 exception) | opacity 100ms | same |
| Lifted | row on `--raised` with `--sh-lift`, label `--fg`, cursor grabbing | as row | `scale(1.02)`, follows the pointer 1:1 (no transition), clamped to the list ±6px | no scale |
| Neighbours | shift 32px to open the slot | | translateY 150ms `--ease` | instant |
| Drop | | | settles into the slot, 200ms `--spring`, then the DOM reorders | instant |
| Drop indicator (between groups or into a folder) | 2px `--ring` line with an 8px hollow node at the start | | fade 100ms | same |
| Keyboard move | `M` on a focused favorite lifts it; Up and Down move; Enter drops; Esc cancels; live region "Picked up Champions", "2 of 3", "Dropped at 2 of 3" | | as drag | instant |

Drag starts after 4px of travel so a click still navigates. The native link drag is suppressed (`dragstart` prevented, `-webkit-user-drag: none`, `touch-action: none`). Context menu items "Move up" and "Move down" are the non-drag path and are disabled with a reason at the ends ("First", "Last").

## 4. Collapsed rail

### 4.1 Current Raya

The collapsed rail hides labels with `font-size: 0 !important` (`system.css:328`); in the user's captures it shows fragments ("⌘K", "15") and no icons (`images/3.png`, `4.png`, `9.png`, `12.png`). Tooltips are native `title` (`Shell.jsx:168`), with no key hint and an OS delay. The toggle sits inside the sidebar header (`Shell.jsx:178`) and moves when collapsed.

### 4.2 Benchmarks

Linear (icon rail, consistent icon x), Vercel (sidebar can be hidden and resized; the same links at team and project level; a floating bottom bar on mobile; vercel.com/changelog/new-dashboard-navigation-available), Claude.ai (collapsed rail with icon buttons and a hover-reveal), Arc (the sidebar can hide fully and peek on hover).

### 4.3 Raya target

- Width 56. Rows become 36 squares centred on the same x as in the expanded state (side padding 10 in both, row padding 8), so icons never jump during the 200ms width change.
- Collapse: labels, counts, chevrons and key caps fade out first (opacity 100ms), then the width animates 256 to 56 (200ms `--ease`, starting 60ms later, `--rail-lag`). Expand: width first, labels fade in 80ms later (`--rail-lag-in`). The current chip repositions after the width settles. Reduced: both lags 0, instant width, fades stay.
- Counts become 8px dots at the icon's top right with a 2px `--sidebar` ring: filled `--brand-solid` for attention, filled `--foreground-subtle` for needs you, **hollow** `--danger-solid` ring for a fault (shape differs from a count, not only colour).
- Group labels become a 16px centred hairline in `--border-strong` (fades in as the text fades out). Favorites hide; Threads collapses into one Threads icon. The status card becomes a 36 icon button (agent icon plus a pulsing `--ai-solid` dot while working, `--foreground-subtle` when paused).
- Tooltip on hover (300ms, then a 150ms skip window) and immediately on keyboard focus: right side, 8px offset, label plus keys and the count spelled out ("Inbox  13 new  G then I").
- The trigger lives only at the top bar's left edge (`sidebar-left` linear 20), tooltip "Toggle sidebar [", `aria-expanded` and `aria-controls="sidebar"`.

## 5. Workspace switcher

### 5.1 Current Raya

Shows "Raya" bold and the workspace name small (`Shell.jsx:221`), so the product name is louder than the workspace. The menu lists one workspace, settings and billing (`Shell.jsx:213-219`); Plans and billing also appears in the user menu (`Shell.jsx:45`), so one item lives in two menus. The menu covers the sidebar toggle (`ws.png` capture). No switching state.

### 5.2 Benchmarks

Linear (workspace name and avatar tile top left, menu with workspaces, settings, invite, log out per workspace), Vercel (team switcher as a breadcrumb-like control, search inside the switcher, "Projects as filters" to switch between team and project versions of a page in one click), Notion (workspace list with plan and member count, Cmd-click opens in new window), Slack (workspace tiles in a rail).

### 5.3 Raya target

- Trigger 40 high in the 56 header, radius 10, padding 0 8 0 6, gap 10. Tile 28, radius 8, brand fill with the Raya spark (bold) for the current workspace, other workspaces get a letter tile. Name `14/18 600 --fg`, plan line `12/16 500 --muted-fg` ("Growth plan, 6 seats"). Chevron `arrow-down` linear 16 `--foreground-subtle`.
- States: hover tint 100ms; pressed tint plus tile scale .94; focus-visible inset ring; open keeps the tint and turns the chevron 180 degrees (150ms); switching fades the tile's mark out (100ms) and a 14px spinner in, "Switching" as the plan line until the new workspace loads (no page loader), then the name swaps, the new tile's mark or letter scales in from .82 (150ms) and the live region says "Switched to Acme partners". The Raya spark is white on the brand tile (`--brand-ink`), matching `Logo` (`ui-identity.css:20`); other workspaces show their letter.
- Menu 260: label "Workspaces", one `menuitemradio` per workspace (tile 20, name, tick on current, a meta like "Test data"), separator, Workspace settings (`setting-2`), Invite people (`user-add`), Plans and billing (`wallet-2`, meta "1,240 credits"). Plans and billing leaves the user menu.
- Rail: the tile alone, tooltip with the workspace name.

## 6. Sidebar status card (Raya card shell, sidebar size)

### 6.1 Current Raya

Three unrelated foot widgets: `UpcomingMeeting` with a solid primary "Join meeting" button (`Shell.jsx:89-99`), `SideSync` as a plain button with a meter (`Shell.jsx:105-111`), and nothing for a working agent. Different shapes, a solid green button in chrome, no pause.

### 6.2 Benchmarks

Slack's huddle and call card in the sidebar foot (join in place), Linear's sync and update banners, Raycast's in-window toasts with a shortcut to expand, the Doctor Agent `CardShell` (gradient stroke, segregated header with icon tile, title, badge and collapse; body; actions row).

### 6.3 Raya target

One card at a time, priority: error > needs you > working > done (until reviewed or hidden) > meeting within 60 minutes > syncing. Width 236 (the column), radius 12. Rebuilt in the critic pass against `chat/v2/02-card-shell-reference.md` (K3, K4, K10, K11, R2, R5, R11).

| Zone | Spec |
|---|---|
| Shell | 1px stroke drawn as masked layers: `::before` neutral or state (`--border`, `--warning-line` for needs you, `--danger-line` for failed) and `::after` `--ai-gradient`, crossfading (opacity 200ms). Gradient only while an agent is working (AI activity in progress); it settles to neutral on pause, done and every plain card (chat v2 08 §4: the gradient means "made by Raya, not yet yours"). `--sh-xs`. |
| Header | Grid `24px 1fr auto`, rows 16 and 18, padding 8 6 8 10, hairline below. Lead tile 24: the agent's face for agent jobs (`AgentAvatar` 24, initials until faces land, with a 9px presence dot ringed in `--card`: working `--ai-solid` pulsing, paused hollow `--subtle`, needs you `--warning-solid`, done `--brand-solid`), a domain icon tile otherwise (radius 7, `--muted`, Iconsax linear 16 in `--secondary-fg`: `video` for meetings and Zoom, `refresh-2` for sync). Row 1: title `13/16 600`, More (24, `more` linear 16) and a collapse tile (22, radius 6, `--accent`, `arrow-down` 12 that turns 180 degrees while open). Row 2 spans under the tools: provenance `11/16 500 --muted-fg` ("Deal Manager", "Calendar", "Connector") then the status chip (18 high). AI band: while the stroke is the gradient, `--ai-bg-subtle` fades to transparent behind the header only (PLAN 8.5: AI area never larger than a header band). |
| Body | One block from the kit, padding 10 10 12, gap 8: progress metric ("Reading emails", `20 / 42` mono with a rolling count, 4px bar in `--ai-solid` working, `--subtle` paused, `--fg` neutral sync), key value rows ("Changes to review 3", "Emails read 42"), evidence quote (the agent's question on `--muted` with a 2px `--ai-border` left rule), or one key value line ("Call notes are 2h old"). |
| Footer | 40 high, hairline above, padding 0 6 0 10. Left: state or meta, numbers in mono and rolling ("11 min left", "Paused just now", "Waiting 4 min", "Finished just now", "Since 14:02"). Right: at most two xs actions, colour coded by job (chat v2 R5): tonal to commit (Resume, Answer, Join, Reconnect), outline to go or to act on running work (Pause, Review with a trailing chevron), ghost to defer (Later, Brief, Details). Never solid. |

**States** (all drawn in specimen section 06 and reachable in the scene).

| State | Stroke | Chip (icon, variant) | Body | Footer |
|---|---|---|---|---|
| Working | AI gradient + band | Working, 6px `--ai-solid` dot pulsing | progress, count rolls every tick | "11 min left" (rolls) · Pause (outline, `pause` bold 12) |
| Paused | neutral | Paused, `pause` bold 12 | same block, bar to `--subtle`, label "Paused on emails" | "Paused just now" · Resume (tonal, `play` bold 12) |
| Needs you | `--warning-line` | Needs you, `message-question` bulk 12 on `--warning-soft` | evidence quote with the question | "Waiting 4 min" · Later (ghost, collapses the card) + Answer (tonal) |
| Done | neutral | Done, `tick-circle` bulk 12 (springs .4 to 1) | key value rows | "Finished just now" · Review (outline) |
| Meeting soon | neutral | In 12 min (info soft) | key value ("4 people", `16:00`) | "Brief ready" · Brief (ghost) + Join (tonal) |
| Syncing | neutral | `64%` ready tone with a dot | progress, neutral bar | "About 3 min" · Details (ghost) |
| Failed | `--danger-line` | Failed, `close-circle` bold 12 | "Call notes are 2h old" | "Since 14:02" · Reconnect (tonal; spins "Reconnecting", then the card returns to Working) |
| Collapsed | as state | stays visible | hidden | hidden; header loses its hairline |
| Hidden | none | | | the card leaves (opacity, 4px drop, scale .98, 150ms) and a 40px receipt line takes its place: "Hidden until it changes" · Undo (ghost, `undo` 14) with a mono countdown that rolls 5 to 1, then the line fades out |

**Micro-interactions.**
- Pause: the button's glyph morphs `pause` bold to `play` bold (stacked glyphs, outgoing rotates 90 degrees and scales to .6 while fading, incoming from -90 degrees, 150ms `--ease-in`), label Pause to Resume, outline to tonal (fill 100ms); the chip rolls (old up 4px and out, new from 4px below, 150ms); the stroke crossfades gradient to neutral and the band fades (200ms); the bar recolours (150ms); the presence dot goes hollow; the rail dot follows. Resume reverses it.
- Live progress: the count and minutes roll on every tick (transform 150ms), the bar grows with `scaleX` (300ms `--ease`). At the end the card morphs to Done: stroke and band settle (200ms), chip rolls to Done with the tick springing in, body and footer crossfade in (opacity plus 4px rise, 150ms), the presence dot turns brand and pops.
- Collapse: body and footer fade and lift 4px (100ms exit), then display none; the card glides into its new position with FLIP (translateY from the delta to 0, 200ms `--ease`). Expand reverses it. No height animates.
- State changes from outside (needs you, failed) crossfade the changed zones only; a collapsed card expands first so the question is seen.
- Reduced motion: no rotation, travel, scale or FLIP; fades, colour and the dot pulse stay.

**Keyboard and ARIA.** The card is a `section` labelled by its title; the collapse tile has `aria-expanded` and `aria-controls` on the body; every state change is announced once through the polite live region ("Acme review paused", "Acme review needs you"); the chip itself is not a live region, so nothing is announced twice.

**AI rule note.** PLAN 8.5 says the gradient has one use (the Ask composer). The card rules in this brief extend it to AI-authored and AI-proposed card strokes, and chat v2 (01 open question 2, 08 §4) proposes the same. This card keeps the gradient static and 1px and only while work is in progress. The lead should record the ruling in PLAN 8.5.

## 7. Top bar

### 7.1 Current Raya

No shell top bar: each page draws its own header (`PageHead.jsx:10-21`); Settings shows the title three times and two back arrows (`shots/settings-1440.png`: sidebar "‹ Settings" plus a top-bar arrow, `Shell.jsx:131-135`, `Settings.jsx:78-89`). The Ask pill floats over content (`images/12.png` bottom centre).

### 7.2 Benchmarks

Linear (top bar with breadcrumb, view controls and history arrows designed to be removable in a browser), Vercel (breadcrumb switchers for team and project, a search field with a key hint), Notion (breadcrumb plus Share and More, condensed page title on scroll), Claude.ai (minimal: chat title, a single overflow).

### 7.3 Raya target

48 high, sticky, hairline below, padding 0 12 0 8, gap 4. Left to right: trigger (32 icon button, `sidebar-left` linear 20), a 1x16 separator, back (pages below an index), breadcrumbs, a flexible gap, condensed title plus the page primary once the page header scrolls out (fade and 4px rise, 150ms), record pager (records), Search trigger (ghost, `search-normal` 16, "Search", key caps ⌘ K; icon only under 1024), Ask (ghost, `magic-star` 16 in `--ai-fg`, "Ask", ⌘ J; `aria-pressed` turns the icon bulk and the button to the accent fill). On phones the H1 moves into the bar and the Inbox bell appears (PLAN 6.5).

## 8. Breadcrumbs

### 8.1 Current Raya

Settings crumbs carry an icon on every crumb, the root crumb is not a link, and the current page repeats the H1 below (`Settings.jsx:80`). Record pages show `Companies > Acme Corp` with a `>` glyph and a pager "1/11" in mono with stacked arrows (`record.png` capture).

### 8.2 Benchmarks

Vercel (the current crumb is a switcher with a chevron and search), Linear (team, project, issue; hover pill), Notion (middle crumbs collapse into `...` with a menu), GitHub (crumb truncation with full name in a tooltip).

### 8.3 Raya target

- Crumb 28 high, padding 0 6, radius 6, `14/20 500`. Ancestors are links in `--muted-fg`; current is `--fg` with `aria-current="page"`. Separator `arrow-right-3` linear 12 in `--border-strong` (dark `--inverse-muted`), 2px gaps. No icons in crumbs.
- States: hover `--fg` plus `--accent` pill (100ms); pressed text nudges down 0.5px; focus ring offset 2; current as a switcher (record and module pages): chevron `arrow-down` 16 subtle, opens a siblings menu ("Deals in this view", radio items), chevron turns 180 degrees while open; collapsed middle when deeper than 3 (`...` button, `more` 16, opens the hidden ancestors); truncated at 240 with a tooltip only when cut; loading: a 96px skeleton bar (after 300ms, pulse, static under reduced motion).
- Canonical, not historical (PLAN 6.10.3). Clicking the parent crumb runs `history.back()` when the previous entry is that parent, so scroll and selection restore.

## 9. Back affordances

### 9.1 Current Raya

Two back controls on Settings (`settings-1440.png`); the sidebar Settings header stores its return path in `sessionStorage` (`Shell.jsx:133`); record pages rely on the browser.

### 9.2 Benchmarks

Linear (history arrows that disappear in the browser build), iOS (a labelled back with the parent title), Arc (back in the sidebar header), Notion (back and forward arrows in the top bar).

### 9.3 Raya target

| Control | Spec | States and motion |
|---|---|---|
| Top bar back | 28 ghost icon button, `arrow-left` linear 16, `aria-label` and tooltip "Back to Deals" (the `from` page title) | hover: accent fill and the arrow nudges -2px x (100ms); pressed: arrow scale .94; focus: ring plus tooltip at once |
| Up (deep link, no history) | same control, label "Up to Deals"; goes to the parent crumb with `replace` | same |
| Settings exit | sidebar header row "Back to app", `arrow-left` 16; the settings nav replaces the app nav with an opacity and 8px x crossfade (200ms) | row states as in section 2 |
| Sheet back (phone) | the close X becomes `arrow-left` in a 44 hit area | same |

Esc never navigates; it closes the top layer only. Browser back equals in-app back.

## 10. Page tabs and view tabs

### 10.1 Current Raya

Tabs are 12px uppercase green with a green underline (`images/1.png` "AGENTS JOBS ACTIVITY LIBRARY"; record "EMAILS • 3"); every tab is its own Tab stop and there is no arrow roving (`ui.jsx:237-245`); two components draw the same thing (`SectionTabs.jsx:20`, `ModuleTabs.jsx:11`); route tabs use `role="tab"` without panels.

### 10.2 Benchmarks

Linear (sentence-case tabs aligned with sidebar labels, neutral indicator), Vercel (tabs with a hover highlight that slides between tabs and a 2px underline on the selected one), Attio (saved views as pills with counts), GitHub (count pills after every tab label, including 0).

### 10.3 Raya target

**Page tabs.** Row 40, padding-x `--space-page-x`, gap 20, hairline below. Tab `14/20 500 --muted-fg`; selected `600 --fg` with the width reserved; count pill after every label including 0 (18 high, radius 6, mono 12/16, `--fg` 6% fill, `--muted-fg`; 9% and `--secondary-fg` when selected). One 2px `--fg` indicator at the bottom, positioned with `translateX` and `scaleX` from the measured tab box (150ms `--ease`).

| State | Visual | Motion | Reduced |
|---|---|---|---|
| Default | muted | | |
| Hover | `--fg` text and a soft `--accent` pill at 70% behind the tab (inset 6 vertical, 8 horizontal) | pill opacity 100ms | same |
| Focus visible | inset 2px `--ring` on the pill box | none | none |
| Selected | 600, indicator under | indicator slides 150ms; content swaps instantly | indicator jumps |
| Disabled | `--foreground-subtle`, 75% opacity, `lock` 14 after the label, tooltip with the reason | | |
| Loading count | the pill becomes a 22px skeleton (pulse) | | static |

Route tabs: `<nav aria-label="Agents sections">` with links and `aria-current="page"`. In-page tabs: `role="tablist"` with Left, Right, Home, End roving and automatic activation. Overflow: a More tab with a menu at 768 and up, scroll with edge fades below.

**View tabs.** Pills 28 high, radius 8, padding 0 10, gap 4, `13/20 500`, count in mono 12 `--muted-fg`. Hover: `--accent` fill (100ms). Selected: a raised chip (`--card`, `--sh-chip`) that crossfades and scales from .96 (150ms) instead of a sliding thumb, so no width animates. Edited view: a 6px `--warning-solid` dot after the count, `aria-label="Edited"`, and a ghost "Save view" appears. Star a view: `star` linear 16 to bold in `--warning-solid`, a spring pop from .7 to 1 (200ms), tooltip "Add to favorites" or "Remove from favorites", and the view appears in the sidebar Favorites. `+` adds a view. Number keys 1 to 9 switch views.

## 11. Command palette

### 11.1 Current Raya

`GlobalSearch.jsx`: blurred backdrop (`backdrop-filter`, `palette-q.png`), no "On this page" commands, the Pages group changes with the onboarding stage (`GlobalSearch.jsx:57-60`), the Ask row uses the brand sparkle, the footer spells "to move", "to open", "to close", and there is no loading, no-results or error design.

### 11.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Raycast | The action panel: every item has actions on ⌘K; Enter runs the primary, ⌘Enter the secondary; the bottom bar shows the context on the left and actions with their shortcuts on the right so users learn them; larger leading icons for scanning. | manual.raycast.com/action-panel, manual.raycast.com/keyboard-shortcuts, raycast.com/blog/a-fresh-look-and-feel |
| Linear | Context-first commands (the current issue's actions on top), fuzzy search, nested pages for "Change status". | Observed |
| Vercel | Scoped search with a project switcher, recent items on empty query. | Observed |
| Arc | ⌘T command bar mixes tabs, history and commands; instant close on choice. | Observed |
| Notion | Recent pages on empty query, results grouped by workspace and teamspace. | Observed |

### 11.3 Raya target

**Anatomy.** 640 wide, 12vh from the top, radius 16, `--popover`, `--sh-lg` plus a 1px `--border` ring. Input row 52: `search-normal` 20 muted, the input `15/20 500` (placeholder 400 "Search or run a command"), a scope chip when nested, a 16 spinner when record search is slow, an `esc` key cap. List max 392 scroll, padding 4 8 8. Group headings `12/16 600 --muted-fg`, 12 above and 6 below. Rows 40, radius 8 (concentric with 16 and 8 inset), gap 12: a 24 lead tile (radius 6, `--muted` with a hairline; company logos as a dark tile with the initial; people as round avatars; Ask Raya as an `--ai-bg-subtle` tile with `magic-star` in `--ai-fg`), label `14/20 500` with the match in 700, meta or key caps right. Footer 40 on `--sunken`: left the selection's name with its icon, right its actions with keys.

**Groups.** Empty query: On this page (from the page header and toolbar registrations), Go to (every `nav.config` row with its G keys), Recent (5). With a query: records per object (5 each, "Show all N"), Commands, then "Ask Raya: {query}" last. `>` limits to commands, `@` to people, `#` to records (PLAN 9.7).

| State | Visual | Motion | Reduced |
|---|---|---|---|
| Open | scrim `--overlay` (no blur), panel at 12vh | panel opacity and scale .98 to 1, 150ms `--ease-in`; scrim fade 150ms | fade only |
| Active row | `--menu-hl`, the Enter cap fades in at the right, key hints on that row hide | instant highlight, cap opacity 100ms | same |
| Results | match in 700, meta muted, numbers mono | none (results never animate) | |
| Loading records | spinner in the input and next to the Records heading after 300ms; pages and commands show at once; `aria-busy` on the input | spinner | pulse |
| No results | 40 tile with `search-zoom-out`, "No matches for zebra", "Records, pages and commands checked."; Ask Raya stays as the active row | none | |
| Error | inline banner on `--danger-soft`, `danger` 16: "Record search is offline. Pages and commands still work." plus a ghost "Try again"; Go to still works | none | |
| Nested page | scope chip ("< Move to stage") in the input, placeholder "Filter stages", Backspace on empty or Esc goes back | list slides in 8px from the right with a fade, 150ms | fade |
| Close | | instant (the choice is made); focus returns to the opener; the query survives 30s | same |

**Keyboard.** ⌘K or Ctrl K toggles (also in inputs); Up and Down move (wrap); Enter opens; Shift Enter opens a record as a peek; ⌘Enter opens a new tab; Esc closes or pops a nested page. **ARIA:** `role="dialog" aria-modal`, input `role="combobox" aria-controls aria-activedescendant`, list `role="listbox"`, rows `role="option" aria-selected`, groups `role="group" aria-label`.

## 12. Dropdown menu, context menu, menu items

### 12.1 Current Raya

`Menu` in `ui.jsx:164-205`: no submenus (the user menu inlines the theme radio list, `Shell.jsx:47-48`), no exit animation because it renders conditionally (`ui.jsx:209`), the enter always drops from above even when the menu opens upward, placement runs a `requestAnimationFrame` loop for as long as the menu is open (`ui.jsx:173-183`), letter accelerators but no typeahead, Tab closes. The user menu has about 15 items including two "Prototype only" items (`Shell.jsx:39-61`). No context menus anywhere.

### 12.2 Benchmarks

Linear (dense 28 to 32 items, keys right, submenus on hover with intent delay), Raycast (actions with shortcuts, the first two are primary and secondary), macOS menus (safe triangle for submenus, typeahead), Notion (destructive items in red, separators between intent groups), Radix (focus on open, roving, `data-side` origin).

### 12.3 Raya target

**Surface.** Radius 12, padding 4, `--popover`, `--sh-md` plus a 1px `--border` ring, width 220 to 260. Items 32 high, radius 8, padding 0 8, gap 8. Icon 16 linear `--muted-fg` (foreground when highlighted). Label `13/20 500`. Right slot: key caps, a meta word, a reason, or `arrow-right-3` 16 for a submenu. Group label `12/16 600 --muted-fg` (28 high). Separator 1px `--border`, 4px above and below, edge to edge.

| State | Visual | Icon | Motion | Reduced |
|---|---|---|---|---|
| Default | `--fg` label | linear 16 muted | | |
| Highlighted (pointer or keys) | `--menu-hl` | icon to `--fg` (100ms) | highlight instant | same |
| Pressed | `--menu-press` | icon scale .94 (100ms) | | no scale |
| Focus | same as highlighted (roving focus is the highlight) | | | |
| Checked | `menuitemcheckbox` or `menuitemradio`, `aria-checked`; tick 16 in the icon column | tick (drawn from `tick-circle` without its circle; Iconsax has no bare check) | tick fades 100ms | same |
| Submenu parent | right chevron; `aria-haspopup aria-expanded`; holds the highlight while its child is open | `arrow-right-3` 16 | child opens after 100ms hover intent or on Right | |
| Disabled | `--foreground-subtle`, `aria-disabled`, stays focusable, reason on the right ("Admins only"); activating shows the reason as a toast | linear, muted | | |
| Destructive | `--danger-soft-fg` label and icon; highlight `--danger-soft` | `trash` linear 16 | | |
| Loading | after 300ms the icon becomes a 14 spinner and the label "Exporting"; `aria-busy`; menu stays until done | spinner | rotate | pulse |
| Success | icon morphs to a tick (crossfade with scale .6 to 1, 150ms), label "Copied" in `--brand-fg`, the menu closes 650ms later and focus returns | `link-2` to tick | 150ms | fade |

**Motion.** Open: opacity 0 to 1, scale .97 to 1 from the trigger side (`transform-origin` at the anchor corner), 4px travel away from the side the menu opens on (down for bottom, up for top, right for submenus), 150ms `--ease-in`. Close: opacity only, 100ms `--ease-out`, then unmount. Highlight never animates.

**Context menu.** Same surface at the pointer, origin top left; flips when it would overflow. Opens on right click, `Shift F10`, or `.` on a focused row. Sidebar row items: Open in new tab (⌘ ↵), Copy link, Move up, Move down (favorites), Remove from favorites or Hide from sidebar (disabled with "Always shown" for Home, Inbox, Settings), Customize sidebar.

**Keyboard and ARIA.** `role="menu"`; first item (or the checked radio) focused on open; Up and Down wrap; Home and End; Enter and Space activate; Right opens a submenu and focuses its first item; Left closes it and returns to the parent; Esc closes one level and returns focus to the opener; Tab closes all; printable keys typeahead. Pointer leaves toward a submenu are forgiven for 150ms (the safe-triangle behaviour).

**User menu content.** Header (avatar 32, name, email), Profile, Settings (G ,), Set up Raya (ring and "2 / 5", only while incomplete), Theme submenu (System, Light, Dark), Help submenu (Help center, What's new with a "New" meta, Report a problem), Keyboard shortcuts (?), Log out last and neutral. Prototype items move behind `?prototype=1`. Trigger: footer row 40 with a 24 avatar and an `arrow-up` 16 that turns while open.

## 13. Keys, tooltips and the sequence chip

### 13.1 Current Raya

508 native `title` tooltips (audit 06 §2.1), 8 `<kbd>` uses, G map pointing at pages that left the sidebar (`Shortcuts.jsx:9-13`).

### 13.2 Benchmarks

Raycast (shortcuts shown beside every action), Linear (tooltip shows the label and the key, sequence hints such as "G then I"), macOS (key glyphs ⌘ ⇧ ↵).

### 13.3 Raya target

- **Key cap:** 20 high, min width 20, padding 0 5, radius 4, Geist Mono 11/16 500 (symbols in the system face at 12), `--kbd-bg` with a 1px `--kbd-line` edge and a 1px `--kbd-base` base (`inset 0 -1px 0 1px`). Chords are separate caps with a 3px gap; sequences put a small "then" between caps in `--muted-fg` (critic: was `--subtle`, 3.82:1 on the menu highlight). On inverse surfaces the cap is a 14% light (or 10% dark) wash. **Pressed echo:** when the user presses a key, every visible cap with that key translates down 1px, loses its base and takes the accent fill for 140ms (`transform` 100ms). Reduced: no travel, the fill still flashes.
- **Tooltip:** `--inverse` surface, radius 6, padding 4 8, `12/16 500`, gap 8, `--sh-md`. Label (max 6 words), optional sub text in `--inverse-muted` ("13 new"), keys last. Delay 300ms on hover, 0 on keyboard focus, 150ms skip window between neighbours; enter opacity and scale .97 plus 4px from the side, 100ms; exit opacity 75ms. Never on touch. `role="tooltip"` with `aria-describedby`; the control keeps its own `aria-label`.
- **Sequence chip:** after `G`, a 32 inverse chip appears at the content's bottom left ("G then a page key"), opacity and 4px rise 150ms; it leaves on the second key, on an unknown key or after 1000ms.

## 14. Pagination and record pager

### 14.1 Current Raya

Record pager "1/11" with up and down arrows (`record.png`); no table pagination component (lists render everything).

### 14.2 Benchmarks

Linear (issue pager with J and K and "3 / 24"), GitHub (numbered pages with gaps), Stripe dashboard (range "1 to 20 of 312 results" with previous and next), Gmail (range and chevrons only).

### 14.3 Raya target

**Record pager** (top bar, records only): position `12/16` mono, current number in `--fg` ("3 of 24"), previous (`arrow-up-2` 16) and next (`arrow-down-2` 16) as 28 icon buttons with tooltips "Previous deal K" and "Next deal J". The current number rolls on change (150ms). At an end the button is `aria-disabled` and pressing announces "Last deal in this view". With no list context (deep link) the pager hides; it never falls back to all records.

**Table pager** (lists over 500 remote rows; local lists virtualise instead): 44 high footer with a hairline. Left: range in mono ("151–200 of 312", the range rolls on change). Right: previous (`arrow-left-2`), numbered pages (28, radius 6, mono 12) with `...` gaps, next (`arrow-right-3`). Current page is the same raised chip as the sidebar current row. Next shows a spinner inside the button after 300ms while the page loads; rows stay until the new rows arrive, then swap instantly (never animated). First and last pages disable previous and next. Live region "Rows 151 to 200 of 312".

---

## 15. Specimen

`components/specimens/c3-navigation.html` is self-contained (HTML, CSS and vanilla JS; Manrope and Geist Mono from self-hosted fonts). It renders:

- **Scene 00, Deals:** working sidebar (navigation with the travelling chip and icon morph, collapse to rail with `[`, rail tooltips, fold groups, drag and keyboard reorder of favorites, context menu on right click or `.`, hover actions on threads, workspace switching, user menu with Theme and Help submenus), status card (pause and resume morph, More menu with hide), top bar (search, Ask toggle), page header More menu (copy link success morph, export loading, density submenu, disabled with reason, destructive), view tabs with a starred favorite, the table pager with a loading next, the palette (⌘K: empty, typing with delayed records spinner, no results, "offline" error, nested "Move to stage" page), G sequences with the sequence chip. The agent card counts up live and finishes into Done; buttons under the scene simulate an Inbox count change, a needs-you question, a sync failure and a reset.
- **Scene 00b, record:** back, crumbs with the sibling switcher, record pager on J and K with the rolling number, in-page tabs with arrow roving and the sliding indicator.
- **Sections 01 to 12:** every state of every component as a labelled grid (name plus the motion spec in mono).

Verified headless in light and dark: no console errors; navigation, collapse, palette (including the delayed spinner), menus and submenus, context menu, pause, and drag reorder all exercised.

## 16. Open items for the lead

1. Record in PLAN 8.5 that AI-authored card strokes use `--ai-gradient` (card rules) in addition to the focused Ask composer.
2. Audit 06 §4.3 says counts swap without a tween. This spec rolls the value 4px with a fade (150ms, transform and opacity, no number tween); reduced motion swaps. Accept or revert.
3. Confirm the 6-dot drag glyph as the second custom icon beside the AI mark exception list.
4. Chat v2 has since published `02-card-shell-reference.md` (no `03-spec.md` yet). The critic pass aligned the status card to it (provenance on the subtitle line, collapse tile, header band, CTA jobs); reconcile the sidebar density (24 tile, 18 chip, xs CTAs) against chat's 28 tile and 32 CTAs once `03-spec.md` lands.

## Sources

- Linear, "How we redesigned the Linear UI": https://linear.app/now/how-we-redesigned-the-linear-ui
- Linear changelog, new UI (20 Mar 2024): https://linear.app/changelog/2024-03-20-new-linear-ui
- Linear changelog, personalized sidebar (18 Dec 2024): https://linear.app/changelog/2024-12-18-personalized-sidebar
- Vercel, new dashboard navigation: https://vercel.com/changelog/new-dashboard-navigation-available
- Vercel, navigation redesign rollout: https://vercel.com/changelog/dashboard-navigation-redesign-rollout
- Raycast manual, action panel: https://manual.raycast.com/action-panel
- Raycast manual, keyboard shortcuts: https://manual.raycast.com/keyboard-shortcuts
- Raycast, "A fresh look and feel": https://raycast.com/blog/a-fresh-look-and-feel
- Raycast API, action panel: https://developers.raycast.com/api-reference/user-interface/action-panel
- Attio, navigating your workspace: https://attio.com/help/reference/productivity-collaborating/navigating-your-workspace
- Attio changelog, pin favorites in your sidebar: https://attio.com/changelog/pin-favorites-in-your-sidebar
- Claude.ai starring guide: https://www.guideflow.com/tutorial/how-to-star-a-chat-from-the-sidebar-in-claudeai
- TestingCatalog, new look for Claude on the web: https://testingcatalog.com/anthropic-rolling-out-a-new-look-for-claude-on-the-web
- Notion help, navigate with the sidebar: https://www.notion.com/ja-jp/help/home-and-my-tasks
- Arc help centre: https://resources.arc.net/hc/en-us/articles/19231060187159
- TidBITS, "Arc will change the way you work on the web": https://tidbits.com/2023/05/01/arc-will-change-the-way-you-work-on-the-web/

Details marked "Observed" come from using the products, not from a published write-up.

---

## Critic (7 Dec 2026)

Reviewer: C3 critic pass. Method: read this spec, chat v2 `02-card-shell-reference.md` and `08-reference-library.md`, C1 (transport glyphs, outline buttons) and C2, C4, C6 (state glyphs); rendered the specimen headless in light, dark and reduced motion; drove every live control with a script (navigation, collapse, palette, context menu, workspace switch, every status card transition); sampled motion frame by frame; computed contrast for every pair the pass touched. Screenshots: `shots/c3-navigation-critic-light.png`, `shots/c3-navigation-critic-dark.png` (1440 x 2200, same pattern as the originals) and `shots/c3-navigation-critic-card-light.png`, `-dark.png` (section 06 at 2x). No console errors in either theme or motion mode.

Severity: S1 broken or unusable, S2 misses a user acceptance criterion (aesthetic, micro-interaction, multi-state, card rules) or a house rule, S3 polish.

### Verdict by component

| Component | Against the user's criteria | Against the benchmarks | Result |
|---|---|---|---|
| Sidebar row, groups, favorites | Every state drawn and live; chip glide measured (0 to 276px, half the travel in 20ms, settled at 204ms, transform only); icon linear to bulk; drag, keyboard move and FLIP work | Better than Linear and Notion on current-vs-hover (shape, not tint) and on reflow-free weight change | Pass |
| Collapsed rail | Labels and width animated together, so labels were clipped mid-fade | Linear-level once sequenced | Fixed (S3) |
| Workspace switcher | Switching state broken; brand mark black | Below Linear and Vercel until fixed | Fixed (S2) |
| User menu, dropdown, context menu | Complete state set (check, submenu, disabled with reason, destructive, loading, success morph); enter from the trigger side, exit opacity only | On par with Radix and macOS (safe triangle, typeahead) | Pass |
| Sidebar status card | Broke card rule 2 (no provenance, no collapse) and the multi-state bar (needs you only existed as CSS; no done, no Undo receipt); progress was frozen, so loading to loaded could not be seen | Below Slack's huddle card and Linear's sync banner (static, one-off) | Rebuilt (S2) |
| Top bar, crumbs, back | States complete, nudge and switcher work | On par with Vercel and Linear | Pass |
| Page and view tabs | Indicator slides, selection never reflows, star pops on the spring | On par with Vercel; better count handling than Linear | Pass |
| Command palette | All seven states, delayed records spinner, nested page, action bar footer | On par with Raycast's action panel | Pass, one contrast fix (S2) |
| Keys, tooltips, sequence chip | Pressed echo works; "then" text failed contrast | Better than Linear (the hint confirms itself) | Fixed (S2) |
| Pagination, record pager | Rolling numbers, end states announced | On par with Linear and Stripe | Pass |

### Findings and changes

| # | Sev | Finding | What changed (spec and specimen) |
|---|---|---|---|
| 1 | S2 | **Status card broke the card architecture.** Header had tile, title, chip and More but no provenance and no collapse (rule 2); the tile was a generic robot in AI tint (chat v2 R3: tile names the object or the agent, no AI tint on the glyph); 20px tile and single-line header crowded the title. | Header rebuilt as a 2-row grid: agent face 24 (initials until `AgentAvatar` faces land) with a presence dot, or a neutral domain tile; title on row 1 with More and a 22px collapse tile; provenance plus status chip on row 2, spanning under the tools so nothing truncates. AI band (`--ai-bg-subtle` fading over the header only) while the gradient stroke is on. §6.3 rewritten. |
| 2 | S2 | **Multi-state gaps on the card.** Needs you was a stroke rule with no specimen; no Done; no collapsed state; Hide had no Undo (rule 4's "Undo countdown"); Paused repeated "18 of 42" twice. | Added Needs you (warning stroke, evidence-quote body, Later ghost + Answer tonal), Done (stroke settles, tick springs in, key value body, Review outline), Collapsed (header only, chip stays), Hidden (40px receipt "Hidden until it changes" with Undo and a rolling 5 to 1 countdown). Paused label is now "Paused on emails". Nine cells in section 06; all reachable in the scene (new "Needs you" sim button). |
| 3 | S2 | **No loading to loaded transition.** The working card's progress never moved, so the only animated state change on the card was Pause. | The scene job ticks every 650ms: count and minutes roll, the bar grows with `scaleX`, and at 42 of 42 the card morphs to Done (stroke and band settle 200ms, chip rolls, body and footer crossfade with a 4px rise, presence dot pops). Answer returns Needs you to Working; Reconnect spins then returns Failed to Working. |
| 4 | S2 | **Transport glyphs disagreed with C1**, the source of truth for transport controls: C1 draws pause and play bold at 16 or smaller and makes the running job's Pause an outline button; C3 used linear 14 glyphs in a ghost button, which read hollow at this size. | Pause is an outline xs button with `pause` bold 12 morphing to `play` bold 12 (same quarter-turn swap); Resume is tonal. Outline xs added to §1.4. |
| 5 | S2 | **Error glyph read as a warning.** Errors used the `danger` triangle while warnings used `warning-2`; the triangle is the common warning shape, and in dark `--danger-solid` (#DC8A62) is orange, so an error looked like a warning in both shape and hue. C2 and C4 use `close-circle` for errors. | Errors now use `close-circle` everywhere in C3: nav row trail (linear 16), card chip (bold 12, word "Failed"), palette offline banner, the sync-error simulation. Warning keeps `warning-2`. §2.3 updated. |
| 6 | S2 | **Workspace switching state was broken and the brand mark was wrong.** The static Switching cell lacked the `switching` class, so the spinner sat on top of a visible mark; the spark rendered black because `svg()` output outside an `.ic` wrapper had no fill rule (the app draws it white, `ui-identity.css:20`); the cell showed "Acme partners" with the Raya spark, though other workspaces use letter tiles. | Generic `svg .solid { fill: currentColor }` rule, spark sized 16 in white (`--brand-ink`); switching fades the mark out (100ms) and the spinner in; on load the new letter or mark scales in from .82 (150ms). Static cell now shows the current workspace mid-switch. Letters A and S for the other workspaces. §5.3 updated. |
| 7 | S2 | **Contrast: "then" between key caps** used `--subtle`: 3.82:1 on the palette's highlighted row, 4.50:1 on white (borderline). It is meaningful text. | Now `--muted-fg`: 6.54:1 on white, 5.54:1 on the highlight, dark 6.68:1. §13.3 updated. |
| 8 | S3 | Rail collapse ran the label fade and the width at once, so long labels were clipped mid-fade. | `--rail-lag` 60ms (width waits for the fade) and `--rail-lag-in` 80ms (labels wait for the width on expand); both 0 under reduced motion. Measured: label opacity 0.05 before the width starts, width settles at 263ms. §4.3 updated. |
| 9 | S3 | Failed card copy: title "Zoom sync", body "Agents use data from 2h ago" with the mono value pushed to the right edge mid-sentence; chip "Error". | Title "Zoom", provenance "Connector", body "Call notes are 2h old", chip "Failed" (C6's word). |

### Contrast measured for this pass (WCAG 2.2)

| Pair | Light | Dark |
|---|---|---|
| Face initials on `--face-1` #2C686D | 6.35 | 6.35 (same token both modes) |
| Provenance `--muted-fg` on the AI band top | 5.97 | 8.01 |
| Chip Working, Needs you, Done, Failed | 6.39, 5.57, 5.82, 6.30 | 8.42, 9.92, 9.84, 8.79 |
| Presence dots on card (UI 3:1): working, needs, done, paused ring | 6.99, 3.75, 6.25, 4.50 | 7.46, 11.17, 9.79, 6.50 |
| `close-circle` on sidebar | 8.24 | 7.09 |
| Collapse tile glyph on `--accent` | 7.71 | 10.03 |
| Key "then" on white and on the highlight | 6.54, 5.54 | 6.68 |

### Noted, not changed

- **Gradient strength.** The full `--ai-gradient` stroke is the strongest mark in the sidebar. Chat v2 02 R1 proposes a softer vertical frame (`--card-stroke`, berry at the ends, neutral at the sides); this brief's rule 1 and chat v2 08 §4 ask for `--ai-gradient`. Kept, and limited to the working state so it means "Raya is doing this now". One token swap if the lead picks R1.
- The needs-you stroke `--warning-line` is 1.31:1 on the sidebar: decorative, the state is carried by the chip word, its glyph and the presence dot.
- Folding Favorites or Threads hides the rows at once (the spec says they fade); the groups below already glide with FLIP. Low value, left as is.
- Sidebar card density (tile 24, chip 18, xs 24 CTAs) is tighter than chat's card (tile 28, CTAs 32). Reconcile when chat v2 `03-spec.md` lands (open item 4).
- Face initials are 9.5px placeholders until `AgentAvatar` faces are decided (PLAN 13, question 8).


## Rules pass

Card anatomy follows the [workshop grammar](README.md) and the latest designer feedback. [Round 4](../HANDOFF/feedback-cards-round4/FEEDBACK.md) · [Round 5](../HANDOFF/feedback-round5/FEEDBACK.md)

- Navigation menu actions use the action tone and a leading icon, separated from options by a divider.
- The scene collapses to an icon rail on narrow screens. Long table content is reachable in the scene scroller.

The [component review](qa/REVIEW.md) records the current screenshot set and verification coverage.
