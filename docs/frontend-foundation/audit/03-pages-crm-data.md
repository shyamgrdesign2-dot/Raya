# 03. Pages: CRM data screens (Deals, Companies, Events, records)

Slice owner: data screens. Scope: Deals (`#/pipeline`, `?layout=table`), the Companies hub (Companies, People, Leads, Meetings, Renewals tabs at `#/accounts`), the company and deal record pages, Events, Tasks, Import.
Planning only. Nothing under `src/` was changed. Extra captures taken for this audit: `shots/extra-import.png`, `shots/extra-pipeline-open.png`.

Skills applied: HIMS UI godbook (`tables.md`, `page-anatomy.md`, `interaction-accessibility.md`, `forms-and-drawers.md`), UI/UX Pro Max guidelines (loading states, table overflow), Tesseract `DataTable` density model (`tesseract-design-system/src/components/molecules/DataTable/DataTable.module.scss:134-139`).

---

## 1. Summary

The data screens work, and the interaction model under them is good (keyboard grid editing, saved views, stage gates, undo on every write, provenance on every AI change). What makes them feel sloppy is the frame, not the features:

1. **Too many unstructured bands before the first row.** Deals stacks page hero, view tabs, toolbar and an AI banner; Companies stacks hero, module tabs, view tabs and toolbar. Row 1 starts at y=205 to 237 of a 900px viewport, and search sits in three different places depending on the page.
2. **Two different tables and three different page headers** for the same job. Deals and Companies use the Airtable-style `RecordTable`; Events uses the Carbon-style `DataTable`; Tasks uses a bespoke centred list. Headers come from `.page-hero`, `PageHead hero` and `PageHead` topbar mode.
3. **A spreadsheet skin, not a CRM.** Gridlines on every cell, 32px rows, a type icon on every column header, row numbers, and provenance icons (lock, upload arrow, dots) inside cells. Result: cramped cells and truncated dates (`Dec 24, 20...`).
4. **Structural bugs that read as polish problems:** the sticky header never sticks on page scroll, the toolbar and table left edges do not line up, the AI banner is cut by the sidebar edge, "Save view" shows on first load of Deals, and every header band overflows or wraps at 390px.
5. **Records have two layouts.** Company and person pages use a profile layout with a left details column; deal pages put properties in a right panel. Activity is buried at the bottom of Overview.

Target: one **List page template** (header band, toolbar band, optional applied-filter band, then a full-height data region where only rows scroll), one **DataTable** on TanStack Table with three densities, one **Board** on dnd-kit with keyboard drag, one **Record layout** (record header, key-field strip, tabs, right rail with Activity and Details), and one **Review strip** for everything Raya wants the user to check. Detailed specs, values and wireframes are in section 4.

---

## 2. Current state (with evidence)

### 2.1 Route and component map

| Route | Renders | Table / view | Header pattern |
|---|---|---|---|
| `#/pipeline` | `RecordIndex slug="deals" defaultLayout="board"` (`src/App.jsx:335`) | `Board` (`src/components/RecordViews.jsx:328-354`) | `.page-hero` (`src/pages/Crm.jsx:145-154`) |
| `#/pipeline?layout=table` | same | `RecordTable` (`src/components/RecordTable.jsx:33-195`) | same |
| `#/accounts?tab=*` | `AccountsHub` -> `RecordIndex` with `ModuleTabs` as `head` (`src/pages/AccountsHub.jsx:12-26`) | `RecordTable` | `.page-hero` + `.crm-bar` module tabs |
| `#/accounts?tab=meetings` | `Meetings inHub` (`src/pages/AccountsHub.jsx:19-23`) | own list | `.page-hero` |
| `#/accounts/:id`, `#/crm/deals/:id` | `RecordPage` (`src/pages/Crm.jsx:380-505`) | n/a | `.page-hero` with breadcrumb |
| `#/events` | `EventList` (`src/pages/Events.jsx:81-110`) | two `DataTable`s (`src/components/DataTable.jsx`) | `PageHead hero desc` |
| `#/events/:id` | `EventPage` (`src/pages/Events.jsx:156-220`) | own tabs | `PageHead` topbar mode |
| `#/tasks` | `Tasks` (`src/pages/Today.jsx:101-123`) | bespoke rows | `.page-hero` |
| `#/import` | `Import` (`src/pages/Import.jsx:258-353`) | wizard | `.page-hero` + object `Tabs` + stepper |

### 2.2 Deals list (board and table)

Evidence: user shots `images/9.png`, `10.png`, `11.png` (light); `shots/pipeline-1440.png`, `pipeline_layout_table-1440.png`, `pipeline-390.png`, `pipeline_layout_table-390.png` (dark).

- **Header band** (`Crm.jsx:145-154`): h1, then search (only when `head === null`, line 149), "Sales cycle" (line 150, navigates away to `/cycle`), "N suggestions" (line 151), "Import" (line 152), "New deal" (line 153). Five controls; two of them (Sales cycle, Import) are rare actions given equal weight.
- **View tabs** (`RecordViews.jsx:55-73`): pill tabs plus a star (pin to sidebar), a "Save view" ghost button when dirty (line 61) and a dotsH menu. Tabs wrap (`crm.css:126 .record-view-tabs { flex-wrap: wrap }`).
- **"Save view" shows on first load** in `images/9.png`. Cause: `Crm.jsx:96` sets the live view to `{ ...saved, layout: defaultLayout }` (board) while the saved "All" view is `layout: 'table'` (`src/data/crmViews.js:61`), so `pickView(view) !== pickView(saved)` at `Crm.jsx:117` is true before the user does anything.
- **Views change layout under the user**: seed "Open deals" is `layout: 'board'`, "Renewals in 120 days" is `layout: 'table'` (`crmViews.js:70-72`), so clicking tabs flips board and table.
- **Toolbar** (`ViewControls`, `RecordViews.jsx:168-200`): Filter (opens a modal, below), Sort (popover with Asc/Desc buttons, lines 177-183), Columns (table only), "Group None" select (table only), filter and sort chips inline, then the Table/Board/Form segmented switch (`LayoutSwitch`, lines 75-79). Wraps (`crm.css:129`).
- **Filter is a modal** ("Filter by", `FilterSheet`, `RecordViews.jsx:122-142`): checkbox groups for select fields plus an "Other conditions" form; nothing applies until "Apply filters". The model is flat: one list and one `conj` for the whole view (`crmViews.js:50-51`). No groups, so "Stage is Proposal AND (Owner is me OR Amount > 100K)" cannot be expressed. Chips are a single concatenated string (`chipText`, lines 112-117), so a chip can be removed but not edited.
- **Bulk bar replaces the toolbar** when rows are selected (`Crm.jsx:166-168`), so active filters disappear from view while you act on a filtered selection.
- **AI banner** (`FoundInEmail`, `src/components/FoundInEmail.jsx:33-37`, styled `qualify.css:32`): rendered inside `.crm-body`, which has `padding: 0` (`crm.css:4`), so the bordered, rounded card sits flush against the sidebar and its left border is cut (`images/11.png` at x=60; `pipeline_layout_table-1440.png` at x=240). Its "Review" button is a dark solid button that out-shouts "New deal".
- **Board** (`RecordViews.jsx:328-354`, CSS `crm.css:160-170`): 272px columns (`--s-68`) that hug their content (ragged bottoms, short drop targets), cards that render the first three fields as label/value pairs (`Company / Amount / Close date`), which repeats the company already in the deal name ("Vantage Freight, Lead" / Company "Vantage Freight"). Closed Won and Closed Lost are off-screen to the right at 1440 (`images/11.png`, sixth column clipped). Drag is HTML5 DnD only, no keyboard path except the per-card "Move to" menu. Empty column shows dashed "Drop here".
- **390px** (`pipeline-390.png`): header actions overflow off-screen ("New deal" clipped), the view tabs wrap to three lines, the toolbar wraps to two lines with "Group" clipped, the banner wraps to two lines; roughly 460px of chrome before the first card.

### 2.3 Record table (`RecordTable.jsx`, `grid.css`)

Evidence: `pipeline_layout_table-1440.png`, `accounts-1440.png`, `accounts_tab_people-1440.png`.

- Airtable grid by decision (`RecordTable.jsx:26-29`): `grid.css:7` gives every cell a right and bottom border at `height: var(--s-8)` (32px). Every header carries a type icon (`RecordTable.jsx:118`, `.rt-type`). A row number column turns into the checkbox on hover (line 142).
- Provenance marks inside cells (`ProvMark`, lines 161-162) plus the pending-suggestion dot (line 163) produce lock icons, upload arrows and dots inside values. In `pipeline_layout_table-1440.png` the Close date column truncates to `Dec 24, 20...` because a lock icon and a dot share a 140px cell.
- **Sticky header does not stick on page scroll.** `crm.css:37 .record-table-wrap { overflow: auto }` makes the wrapper the scroll container for both axes, but it has no height, so it never scrolls vertically; `th { position: sticky; top: 0 }` (`crm.css:39`, `grid.css:15`) sticks to a box that does not move. The godbook names this exact failure: "a horizontally scrolling frame must also be the vertical scroller or its sticky header never sticks" (`page-anatomy.md` section 2).
- **Left edges misaligned.** View and toolbar bands are padded `var(--ds-margin)` = 40px (`crm.css:125,129`, `system.css:66`), the table wrapper is flush at 0 with a full border (`grid.css:4`). Filter button at x=280, table at x=240.
- **Hard-coded record link**: `RecordTable.jsx:154` builds `#/crm/companies|people|deals/<id>`; a lead, event or custom-object row gets a `deals` href (wrong on middle-click or copy link).
- Footer (`RecordTable.jsx:179-191`): "N records" plus a "Calculate" menu under every numeric column (`accounts-1440.png` shows two idle "Calculate" buttons).
- Raw colour in a rule: `crm.css:45 lch(48% 59 288 / .7)` for the active cell.
- No loading state: there is a page skeleton (`page-guard.css:7-13`) but no table skeleton.
- Two date formats on one screen: `crm.js:186` formats table dates `en-US` ("Dec 24, 2026"), `time.js:31` formats everything else `en-GB` ("2 Dec 2026"); Events shows "Fri, 25 Dec 2026"; the company record shows "7 Dec 2026 16:00".

### 2.4 Companies hub

Evidence: `accounts-1440.png`, `accounts_tab_people-1440.png`, `accounts-390.png`.

- h1 is always "Companies" (`AccountsHub.jsx:20,25`) even on the People tab, where the primary button says "New person".
- Module tabs are uppercase 12px semibold (`styles.css:48 --tab-line-case: uppercase`, `controls.css:20`), then a second tab row of sentence-case pills for views. Two tab grammars stacked.
- Search sits at the right of the module tab row (`Crm.jsx:155-159`), not in the header as on Deals.
- Layout switch offers Board and Form for People (Board by Stance; Form is a record-creation form builder, `RecordViews.jsx:294-326`), which are not ways of looking at a people list.
- 390px: hero icons squeezed with `font-size: 0` hacks (`content-area.css:13-20`), module tabs clipped, search clipped.

### 2.5 Record pages

Evidence: `accounts_001RAYA00000001YDA-1440.png` (company), `crm_deals_006RAYA00000001YDA-1440.png` and `-390.png` (deal).

- Two layouts in one component: `profile = object === 'company' || 'person'` (`Crm.jsx:434`) renders `RecordHero` plus a 4-number strip plus a **left** `ProfileSide` details column (lines 339-377); deals render an h1 plus a **right** "Properties" aside (lines 495-499). Same data, opposite sides.
- Deal properties: every property shows its autonomy line ("Raya suggests", "You only") under the value (`Crm.jsx:220`) plus a history icon (line 214). Eight properties produce eight "Raya suggests" captions and eight clock icons.
- Record tabs uppercase with dot counts ("EMAILS • 3"), 8 tabs on a deal (`RecordViews.jsx:357-365`, `Crm.jsx:415`), which scroll off-screen at 390 with no affordance.
- Activity is the last section of Overview (`Crm.jsx:488-492`), below Raya's read, suggestions, roles, risks and related lists.
- Main column `max-width: var(--s-215)` (860px) centred (`crm.css:85`), properties `--s-75` (300px) (`crm.css:91`).
- 390px: the page overflows horizontally; the "Raya's read" card and suggestion card are clipped on the right (`crm_deals_...-390.png`).

### 2.6 Events, Tasks, Import

- **Events** (`events-1440.png`, `Events.jsx:91-105`): `PageHead` with a description line, uppercase module tabs, then two separate `DataTable`s (Upcoming, Done) with different column sets, each under a section label with a full-width rule and a dotsH menu. No search, filter or view tabs. Record names and "Pick who to invite" are underlined links. Each table has a "Total" footer row.
- **Tasks** (`tasks-1440.png`, `Today.jsx:101-123`): a reading column capped at `--ds-read` 880px (`system.css:77`) and centred, so at 1440 there is ~200px of void on each side; no owner, filter, sort or view; only deal tasks.
- **Import** (`extra-import.png`, `Import.jsx:330-337`): a full page with the object chosen through uppercase line tabs (Companies, People, Deals...) above a 4-step stepper; content centred in 880px with most of the viewport empty.

### 2.7 Keyboard today

`Shortcuts.jsx:10-12` has `G` chords for navigation and `?` for the sheet; the table supports arrows, Space (select), Enter/F2 (edit), Esc (`Shortcuts.jsx:45`, `RecordTable.jsx:78-88`). There is no `/` for list search, no `C` for create, no `F` for filter, no peek.

---

## 3. Problems (ranked)

| # | Problem | Why it hurts | Evidence |
|---|---|---|---|
| P1 | Chrome stack of 4 to 5 bands, each with its own padding and wrap rules; search in three places | Rows start at 23 to 26% down the viewport; the eye has no fixed place for "find", "filter", "change view"; reads as assembled, not designed | `Crm.jsx:145-172`, `AccountsHub.jsx:17-25`, `accounts-1440.png` |
| P2 | Two table components and three header patterns for one job | Every list looks and behaves differently (density, footer, links, selection); fixes land in one and not the other | `RecordTable.jsx`, `DataTable.jsx`, `PageHead.jsx:7-21`, `Events.jsx:91` |
| P3 | Spreadsheet skin: cell gridlines, 32px rows, type icons, row numbers, provenance icons in cells | Visual noise outweighs data; dates truncate; "premium" CRMs (Attio, Linear, Folk) use row dividers, 40px rows and quiet headers | `grid.css:7`, `RecordTable.jsx:118,142,161-163` |
| P4 | Sticky header broken; misaligned left edges; banner cut by the sidebar | These are the "sloppy" signals the eye catches first | `crm.css:37,39,125,129`, `grid.css:4`, `images/11.png` |
| P5 | Mobile overflow: header actions off-screen, tabs and toolbar wrap to 4 to 5 lines, record page overflows sideways | Phones cannot reach "New deal"; 50% of the screen is chrome | `pipeline-390.png`, `accounts-390.png`, `crm_deals_...-390.png` |
| P6 | Filter is a modal, flat (one and/or), chips not editable; Columns, Group and Form are separate top-level controls | Slow to refine a list; no multi-level logic; toolbar crowded with low-frequency controls | `RecordViews.jsx:122-200`, `crmViews.js:50` |
| P7 | View tabs: dirty on load, layout jumps per view, star and dotsH as loose icons, no counts | Users think they changed something; tabs feel unstable | `Crm.jsx:96,117`, `crmViews.js:70-72`, `images/9.png` |
| P8 | Board: label/value cards, duplicated company, ragged short columns, closed stages hidden off-screen, mouse-only drag | Cards are hard to scan; drag targets small; keyboard users cannot move deals by drag | `RecordViews.jsx:328-354`, `crm.css:160-170` |
| P9 | Two record layouts; per-property "Raya suggests" captions and history icons; activity buried | Records do not feel like one product; the deal properties panel is the noisiest surface in the app | `Crm.jsx:434-499`, `crm_deals_...-1440.png` |
| P10 | AI asks scattered across header button, banner, view note and cell dots | Over-explains, competes with the primary action; the "non-AI, snappy" brief is violated by a dark "Review" button on every Deals load | `Crm.jsx:151,170,172`, `FoundInEmail.jsx:33-37` |
| P11 | Events, Tasks and Import each invent their own page | No transferable muscle memory; Tasks and Import leave large voids | `Events.jsx:91-105`, `Today.jsx:101-123`, `Import.jsx:330-337` |
| P12 | Mixed date formats (en-US in tables, en-GB elsewhere, weekday forms) | Same date reads three ways across one flow | `crm.js:186`, `time.js:31,36` |
| P13 | Uppercase 12px semibold line tabs next to sentence-case pills | Two tab grammars; uppercase at 12px is harder to read | `styles.css:48`, `controls.css:20` |
| P14 | No table skeleton, plain "Drop here" empty board, generic empties | Loading and empty moments look unfinished | `RecordViews.jsx:350`, `Crm.jsx:173` |
| P15 | Wrong record href for non-company/person/deal objects | Broken middle-click and copied links | `RecordTable.jsx:154` |

---

## 4. Target spec

All values reference foundation tokens from the tokens slice; where that slice has not fixed a name yet, the names below are proposals for it (prefixed `--raya-*` in Tailwind config, shown here without prefix).

### 4.1 Rules for every data screen

1. **One template.** Every list (Deals, Companies, People, Leads, Renewals, Events, Attendance, Tasks, Meetings list) renders through `ListPage`. Every record renders through `RecordLayout`.
2. **Fixed bands, scrolling rows.** Header, toolbar, applied-filter bar stay put; only the data region scrolls, in both axes, so the sticky header and pinned column work (godbook `page-anatomy.md` 2). Fallback to normal page scroll when the data region would be under 240px tall or the viewport is under 640px.
3. **One left edge.** Page title, view tabs, search, filter chips and the first table cell's text share `x = gutter` (24px at >= 1024, 16px below). The table scroller itself is full-bleed, the first cell is padded to the gutter.
4. **Single-line bands.** No band wraps. Under pressure, controls degrade in a fixed order: label -> icon only -> into the ⋯ menu. Tabs scroll horizontally with edge fades.
5. **Quiet AI.** Raya's asks collapse into one Review button with a count (header) and one cell dot. No banners on load, no captions under values.
6. **Max 2 visible header CTAs** plus ⋯ (godbook `page-anatomy.md` 3). Exactly one solid primary.

### 4.2 List page template

Band heights (desktop): header 56, module tabs 40 (only when a module has >1 object and the sidebar slice does not absorb them), toolbar 48, applied-filter bar 40 (only when chips exist), table header 36.
First data row at 1440x900 with no module tabs and no chips: 48 (shell top bar, if the shell slice keeps one) + 56 + 48 + 36 = **188px**, versus 205 to 237 today; without a separate shell top bar on list pages: **140px**.

```
1440 x 900, sidebar expanded (248)
+--------------------------------------------------------------------------------------------+
| Deals  12                                       [✦ Review 9]  [+ New deal  C]  [⋯]         |  header 56
+--------------------------------------------------------------------------------------------+
| (All 12) (Open 9) (Closing in 30 days 3) (Renewals 2)  [+]      [⌕] [Filter] [Sort] [Display] [▦ ▤] | toolbar 48
+--------------------------------------------------------------------------------------------+
| Stage is Proposal, Negotiation ×   Owner is me ×   + Filter        Clear   Reset  [Save view] |  chips 40 (only if any)
+====+===========================+===============+============+===========+=============+=====+
| [] | Deal                      | Company       | Stage      |    Amount | Close date  | Own |  head 36, sticky
+----+---------------------------+---------------+------------+-----------+-------------+-----+
| [] | Acme Corp, Platform exp.  | ▣ Acme Corp   | Negotiat.  |  $420,000 | Dec 24      | (A) |  row 40
| [] | Limon Industries, New ... | ▣ Limon       | Proposal   |$1,200,000 | Jan 9, 2027 | (A) |
| ...                                                                                        |
| +  New deal                                                                                 |
+--------------------------------------------------------------------------------------------+
|                                               Sum $9,145,000                                |  footer 36, only if a calc is on
```

```
390 x 844
+----------------------------------+
| ≡  Deals 12          [+] [⋯]     |  header 56 (shell menu + title + primary icon)
+----------------------------------+
| [All ▾]       [⌕] [⚲2] [⇅] [☰]   |  toolbar 48: view dropdown + icon buttons
+----------------------------------+
| Stage: 2 ×  Owner: me ×  →       |  chips 40, horizontal scroll
+----------------------------------+
| Acme Corp, Platform expansion    |  list row 64 (2 lines)
| ▣ Acme Corp | Negotiation $420K |
+----------------------------------+
```

Header band (`ListHeader`):
- Left: h1 (title-md: Manrope 20/28 600), then the count in Geist Mono 13/20 `text-muted` (count of the current view's rows, updates live).
- Right, in order: `Review N` (tonal, spark icon, only when N > 0), primary `New <object>` (solid, plus icon, kbd hint `C` in tooltip), `⋯` menu: Import, Export CSV, Sales cycle (Deals), Intake form (replaces the Form layout), Object settings.
- 1024 to 1279: Review becomes icon + count. Under 640: primary becomes an icon button, Review moves into ⋯ with its count.
- h1 is the object of the current tab ("People" on the People tab), not the module name. Fixes `AccountsHub.jsx:20,25`.

Module tabs (Companies hub, Events hub) when they stay: line tabs, sentence case, Manrope 14/20 500, 40px, 2px underline in `primary`, a count after each label in Geist Mono 12 `text-muted`, icons off (the sidebar already carries the icon). Decision requested from the sidebar slice: move Companies, People, Leads, Renewals into sidebar children under "Companies" so list pages never carry two tab rows (open question Q1).

### 4.3 View tabs

- Live in the toolbar's left half. Pill tabs: height 28, padding-x 10, radius 8 (`radius-md`), Manrope 13/20 500, count Geist Mono 12 `text-muted` after the label. Active: `bg-selected` + `text-default`; hover: `bg-hover`. Gap 2.
- `+` (icon button 28): "New view from current" with an inline name field in a popover; Enter saves.
- Clicking the active tab again (or right-click, or `⋯` revealed on hover of the active tab) opens the view menu: Rename, Duplicate, Pin to sidebar (replaces the loose star), Copy link, Export CSV, Add AI column, Delete view (danger, last, Undo toast).
- Dirty state: a 6px `primary` dot after the active tab label; the chips band shows `Reset` (ghost) and `Save view` (secondary). Never in the tab row.
- Overflow: tabs that do not fit collapse into `More ▾` (last tab slot). Under 640px the whole tab set becomes a `View: All ▾` dropdown.
- A view stores filters, sorts, group, columns, density and layout. **Fix:** a route default layout (`defaultLayout` / `?layout=`) is applied to the saved view on load, not to a draft, so it is never dirty on arrival (`Crm.jsx:96`). Seed views for one object share one layout unless the view exists to show a different one; "Open deals" and "Renewals" stay on the layout the user is in (drop `layout` from seeds at `crmViews.js:70-72` or mark it `layout: null` = inherit).

### 4.4 Toolbar (right half)

Order: `[⌕ Search] [Filter] [Sort] [Display] [Table|Board]`. All 32px controls, gap 4, secondary-ghost style (no border at rest, `bg-hover` on hover, border only when active/open), icon 16 linear, label Manrope 13/20 500.

| Control | Behaviour | Shortcut |
|---|---|---|
| Search | Icon button that expands to a 240px input (ease-out 120ms) and stays expanded while it has text. Client filter over the view's rows, 120ms debounce, matches all visible fields. Esc clears then blurs. A non-empty search shows as the first chip ("Search: acme ×"). | `/` |
| Filter | Popover 320px, anchored. See 4.5. Count badge when filters exist. | `F` |
| Sort | Popover 320px: list of sort rules, each `[field ▾] [Asc/Desc toggle] [×]`, drag handle to reorder, `+ Add sort`. Header click still does single-column sort (asc, desc, off). | `S` opens |
| Display | Popover 320px (replaces Columns button and Group select): Layout segmented (Table, Board, List); Group by (select, None default); Order within group; Density (Compact, Default, Comfortable); Columns (checklist with drag reorder, name pinned first, "Reset"); toggles: Show empty groups, Show row numbers (off), Show totals row. Board-only: Columns by (select field), Card fields (checklist, max 3), Hide closed stages (on). | `D` |
| Layout switch | Segmented, icon-only with tooltips: Table, Board (List added under 768px and in Display). **Form is removed** from layouts; it becomes "Intake form" in the header ⋯. | `⇧T`, `⇧B` |

Under 1024px Filter/Sort/Display drop labels (icons + count badges). Under 640px the layout switch moves into Display.

### 4.5 Filters: chips and multi-level builder

Quick path (90% of use), Linear style, applies live, no Apply button:
1. `F` or Filter opens a `Command` list of fields (searchable, grouped: Common, Raya fields, Dates, Custom; type icon shown here, not in table headers).
2. Picking a field opens its value step in the same popover: multi-select checklist for select/owner/relation (with search, avatars for owners, stage tone dots); date presets (Today, Next 7 days, Next 30 days, This quarter, Overdue, Custom range via Calendar, Is empty); number operator + value; text "contains".
3. A chip appears in the chips band immediately.

Chip anatomy (height 28, radius 8, `bg-subtle`, border `border-subtle`, Manrope 13/20): three click targets `[Stage] [is any of] [Proposal, Negotiation +1]` and `[×]`. Field segment re-picks the field, operator segment is a dropdown, value segment reopens the value step. Long value lists truncate to 2 names + "+N". Removing a chip moves focus to the next chip, else to the Filter button (godbook `interaction-accessibility.md` 2).

Advanced path (multi-level): Filter popover footer has `Advanced filter`. It opens a 560px builder popover:

```
Match [all ▾] of the following
  Where  [Stage ▾]   [is any of ▾]  [Proposal, Negotiation]        [⋯]
  and    [Close date ▾] [is in next ▾] [30 days]                    [⋯]
  and    ┌ Match [any ▾] of ───────────────────────────────────┐   [⋯]
         │ Where [Owner ▾] [is ▾] [Me]                          │
         │ or    [Amount ▾] [is greater than ▾] [$100,000]      │
         │ + Add condition                                      │
         └──────────────────────────────────────────────────────┘
  + Add condition   + Add group
```

- Depth: root plus one level of groups. No deeper nesting (keeps it explainable).
- When any group exists, the chips band shows one chip `Advanced filter: 5 conditions ▾` that reopens the builder; simple top-level conditions still render as normal chips if there are no groups.
- `⌘↵` closes the builder; changes are live like the quick path.

Data model (replaces `view.filters` + `view.conj` in `src/data/crmViews.js:48-58`):

```ts
type Condition = { id: string; key: string; op: OpId; value: unknown }
type Group = { id: string; conj: 'and' | 'or'; items: Condition[] }
type FilterTree = { conj: 'and' | 'or'; items: Array<Condition | Group> }
// migration: { filters, conj } -> { conj, items: filters }
```

`applyView` evaluates the tree recursively; `opsOf` (`crmViews.js:39`) is reused unchanged.

### 4.6 Data table

Built once as `DataTable` on `@tanstack/react-table@8` (column sizing, pinning, selection, grouping, sorting models) rendered with shadcn `Table` primitives, plus `@tanstack/react-virtual` when rows > 100. It replaces both `RecordTable.jsx` and `DataTable.jsx`.

Geometry:

| Token | Compact | Default | Comfortable |
|---|---|---|---|
| `table-row-h` | 32 | 40 | 52 |
| cell padding-y | 6 | 10 | 14 |
| cell text | Manrope 13/20 | Manrope 14/20 | Manrope 14/20, up to 2 lines |
| numbers | Geist Mono 12/20 | Geist Mono 13/20 | Geist Mono 13/20 |
| avatar / logo | 16 | 20 | 24 |

- Header row 36 at every density, Manrope 12/16 500 `text-muted`, sentence case, one line, truncate with tooltip. No type icons. Sort arrow (12px) only on the sorted column; numeric headers right-aligned.
- Cell padding-x 12; the first data column padding-left = page gutter (24/16) so text aligns with the title.
- Lines: 1px `border-subtle` row dividers only. No vertical gridlines. Pinned-column edge gets a 8px shadow fade only while scrolled horizontally (keep the `.scrolled-x` class idea from `RecordTable.jsx:100-102`).
- Default density: Default (40). Coarse pointer: min Default, never Compact. Density persists per view.
- Hover: `bg-hover` instant (no transition). Selected: `bg-selected`. Active cell (keyboard): 2px inset `ring` token, never a raw `lch()`.

Sticky and pinning:
- The table region is the single scroller for x and y and fills the remaining height (`ListPage` data region `flex: 1; min-height: 0`).
- Header sticky top 0 (z `sticky-header`), group rows sticky below it with push-up behaviour, footer totals sticky bottom.
- Left pinned: select column 40px + primary column (default 280, min 200, max 480). Users can pin more from the column menu. Optional right pinned row-actions column 44px (`⋯`, appears on row hover and focus).

Selection and bulk actions:
- Checkbox column: hidden checkbox at rest (shows on row hover, on focus, or whenever any row is selected), header checkbox tri-state. Click, Shift+click range, `X` on the focused row, `⌘A` within the table selects all filtered rows. Row numbers off by default (Display toggle).
- **Bulk action bar floats** bottom-centre above content (z `popover`), height 44, radius 12, `shadow-lg`, surface `bg-inverse` in light mode for contrast or `bg-elevated` in dark: `[3 selected] [×]  |  Update field  Assign owner  Move stage  Export  Merge  |  Delete`. Merge enabled only at exactly 2 (disabled reason tooltip). Esc clears. It does **not** replace the toolbar, so active filters stay visible (fixes `Crm.jsx:166-168`). Enter 160ms translateY(8) + fade.

Column menu (chevron revealed on header hover/focus, or right-click header): Sort ascending, Sort descending, Filter by this field, Group by this field (groupable types), Calculate (numbers: Sum, Average, Min, Max, Count empty; any: Count empty, Count filled), Pin left / Unpin, Hide column, Autofit width. Resize: 6px handle on the header's right edge, `col-resize` cursor, double-click autofits; widths persist per view (not per browser as today at `RecordTable.jsx:31-41`).

Cells (one shared cell kit, matches godbook "use the kit cell, never ad hoc spans"):

| Field type | Cell |
|---|---|
| Primary (deal, company, person name) | Logo or avatar + name Manrope 500 `text-default`, truncate 1 line (2 at Comfortable); on hover an `Open` arrow button (24) at the cell end; Enter opens; link href from `recordPath(object, id)` (fixes `RecordTable.jsx:154`) |
| Relation (Company on a deal) | Logo 16 + name, `text-default` regular, opens a peek sheet on click; no underline |
| Select / Stage / Stance / Tier | `StatusBadge` soft tonal pill, height 20, radius full, Manrope 12/16 500, tone from option colour; never outline |
| Owner | Avatar 20 + first name |
| Currency | Geist Mono, right-aligned, full value in tables ($420,000), compact on boards and in group sums ($420K) |
| Number | Geist Mono, right-aligned, thousands separators |
| Date | One formatter for the app. Table: `Dec 24` in the current year, `Jan 9, 2027` otherwise; within ±7 days relative words ("Today", "In 3 days", "2 days ago") with the date in a tooltip; overdue close dates in `danger-text` |
| Email / URL | Muted text, copy button on hover |
| Empty | Nothing rendered. No "Empty", no "-" |

AI in cells:
- Pending suggestion: one 6px `primary` dot at the cell's top-right (keep `RecordTable.jsx:163` semantics); tooltip "Raya suggests $380,000. Review" and the cell's popover offers Approve / Skip inline.
- Provenance (Set by Raya, Pinned, Imported): shown only on cell hover or focus as a 14px icon in the cell's right gutter, never persistent. This removes the lock and upload icons that truncate values today.

Footer: totals row only when a calculation is set (Display > Show totals row, or a column menu Calculate). The row count moves to the header count. "+ New deal" ghost row stays at the end of the table (40px, `text-muted`, plus icon), hidden while a filter is active that the new record would not match.

Inline edit: keep the existing grid keyboard model (`RecordTable.jsx:78-88`: arrows move, Enter/F2 edit, Esc cancel, Enter on primary opens). Edit controls are the shared field editors (Popover + Command for selects, Calendar for dates, Input for text and numbers). Saving shows the saved row flash (`justChangedId` idea from the godbook) for 600ms, not a toast per field; keep toasts for writes with Undo.

### 4.7 Board

Built on `@dnd-kit/core` + `@dnd-kit/sortable` with pointer and keyboard sensors.

- Columns: width 288 (`board-col-w`), 264 under 1280, 85vw with scroll-snap under 640. Gap 12. Column background `bg-subtle`, radius 12, padding 8. Columns stretch to the full height of the board region so the whole column is a drop target.
- Column header (sticky inside the column, 40px): stage tone dot 8 + stage name Manrope 13/20 600 + count Geist Mono 12 muted + compact sum right-aligned Geist Mono 12 muted + `⋯` (Collapse, Hide stage, Sort cards by, New deal here).
- Closed Won and Closed Lost start **collapsed** (Display > Hide closed stages on): 44px wide vertical strips with the rotated name and count; click to expand. At 1440 with the sidebar expanded, the open stages (Lead Staging to Negotiation) fit without horizontal scroll: 5 x 288 + 4 x 12 + 2 x 44 + gutters = 1,624; with collapsed closed columns and a 248 sidebar this needs 1,600+ so plan for 264 columns at <= 1600 viewport. Horizontal overflow shows edge fades.
- Card (padding 12, radius 10, border 1 `border-subtle`, `bg-surface`, no shadow at rest, `shadow-sm` on hover and while dragging):
  - Line 1: deal name, Manrope 14/20 500, max 2 lines. When the deal name starts with the company name and a comma, the company part is dropped on the card (shown on line 2 instead).
  - Line 2: company logo 16 + company, Manrope 13/20 `text-secondary`.
  - Line 3: amount (Geist Mono 13, `text-default`), a 1x12 divider, close date (13, tone if overdue or within 7 days), owner avatar 20 pushed right. A pending-suggestion count chip (spark + number) when > 0.
  - No label/value rows. Card fields are configurable in Display (max 3 meta items).
- Drag: lift 150ms (scale 1.02, `shadow-md`), placeholder = 2px dashed `border-focus` slot of the card's height; auto-scroll near board edges at 12px/frame. Keyboard: focus card, Space to pick up, arrows move across columns and positions, Space drops, Esc cancels; announcements via the live region ("Picked up Acme Corp. Over Proposal, position 2."). Stage gates still run on drop (`useStageGate`, `Crm.jsx:54-76`); a held move snaps back with the gate dialog.
- Empty column: no "Drop here" text. Hover shows a ghost `+ New deal` at the column foot.
- Click card opens the record; Space peeks (see 4.9).

### 4.8 List layout (phones and narrow panes)

Under 768px the default layout is List (the user can still pick Table in Display). Row 64: line 1 primary name Manrope 14/20 500; line 2 relation + status as text Manrope 13/20 muted; right column top amount (Geist Mono 13), bottom date or owner avatar. Selection via long-press then checkboxes. Swipe actions are out of scope.

### 4.9 Peek sheet

`Space` on a focused row or card, or the Open-arrow with `⇧`, opens a right `Sheet` 480px (100vw under 640) with the record header, key fields and the Activity rail content; `↑`/`↓` move the peek to the previous/next row; `Enter` opens the full record; Esc closes and restores focus to the row. This gives fast triage without losing list context.

### 4.10 Review strip (AI consolidation)

- Remove the always-on `FoundInEmail` banner (`Crm.jsx:172`) and the "N suggestions" button (`Crm.jsx:151`). Replace both with `Review N` in the header (N = field suggestions for this object + possible new records found in email).
- `Review N` opens a right `Sheet` 560px with two tabs: `Updates` (the existing `SuggestionCard` list, approve/edit/skip, bulk approve with one Undo) and `Found in email` (the existing `FoundInEmail` dialog body: Create deal / Not a deal, skipped senders disclosure).
- A view `note` (`Crm.jsx:170`, e.g. "Ranked by ICP fit...") becomes the view tab's tooltip, not a line above the table.
- In-table: only the 6px dot (4.6). In records: the Suggested updates section (4.11).

### 4.11 Record layout

One layout for company, person, lead, deal, event, attendance and custom objects.

```
1440 x 900
+------------------------------------------------------------------------------------------+
| Deals › Acme Corp, Platform expansion        3 of 7  [↑][↓]   [✦ Review 1] [Message] [⋯] |  record top bar 48
+------------------------------------------------------------------------------------------+
|                                                         |  [Activity] [Details]     [⟩]  |  rail header 48
|  ▣  Acme Corp, Platform expansion                       |--------------------------------|
|     Acme Corp | Owner (A) Alex Morgan                   |  [Log call] [Note] [Task]      |  composer row
|                                                         |                                |
|  Stage        Amount      Close date    Next step       |  Today                         |
|  Negotiation  $420,000    Dec 24        Send security…  |  ● Raya changed Close date…    |
|  (key-field strip: 4 to 6 inline-editable fields)      |  ✉ Ron Blankfield replied…     |
|                                                         |  Yesterday                     |
|  Overview  Qualification 2  Approvals  Emails 3  ...    |  ☎ Call with Priya, 24 min     |
|  ───────────────────────────────────────────────────    |  ...                           |
|  Raya's read             At risk, high confidence       |                                |
|  Suggested updates 1                                    |                                |
|  Roles 2, Risks 1, Related                            |                                |
|  main column max 880, gutter 32                         |  rail 380 (320 to 480)         |
+------------------------------------------------------------------------------------------+
```

- **Record top bar** (48): breadcrumb (module › list when named › record, existing logic at `Crm.jsx:440-441`), position "3 of 7" in Geist Mono 12, previous/next icon buttons (`K`/`J`), then max 2 CTAs and ⋯ (Move to trash last, danger). Rail toggle lives on the rail edge, not in the bar.
- **Record header** (padding-top 24, gap 16): 40px logo/avatar (company logo, person avatar, deal uses the company logo), title Manrope 24/32 600 (inline rename on click), one meta line Manrope 14/20 `text-secondary` with relation links and owner, separated by a 1px x 12px vertical divider (no middle dots, godbook `tables.md` 3).
- **Key-field strip**: 4 to 6 fields per object, defined in the object schema (`keyFields`), laid out as a grid `repeat(auto-fit, minmax(140px, 1fr))`, label Manrope 12/16 500 muted above value Manrope 14/20 (numbers Geist Mono 14). Inline edit on click with the same editors as the table. Defaults: Deal: Stage, Amount, Close date, Next step, Owner. Company: Open pipeline, People, Last touch, Health, Tier, ICP fit. Person: Company, Title, Stance, Last contacted. Event: Date, City, Cost, Invited, Booth leads. This replaces the company 4-number strip (`RecordHero`) and the deal's h1-only header.
- **Tabs**: line tabs, sentence case, Manrope 14/20 500, height 40, count in Geist Mono 12 muted after the label (no bullet). Overview first, then object-specific tabs (Qualification, Approvals), then Emails, Meetings, Notes, Tasks, Files. Overflow into `More ▾`. Tab in the URL (`?tab=`), as today.
- **Overview content order**: Raya's read (deals), Suggested updates (only when > 0; the empty-state sentence at `Crm.jsx:474-477` is removed), Roles, Risks, Renewal, Related lists. Activity leaves Overview.
- **Right rail** (380 default, resizable 320 to 480, collapsible with `]`, state per user): segmented `Activity | Details`.
  - Activity (default): composer row (Log call, Note, Task as tonal buttons, existing `LogActivity`), filter select (existing `ACT_FILTERS`, `Crm.jsx:225`), timeline grouped by day with sticky day labels, items Manrope 13/20, icon 16 in a 24 circle, time Geist Mono 12 muted right.
  - Details: every non-key property as a two-column list (label 12/16 muted 128px, value 14/20), inline edit. Autonomy shown once as a legend at the bottom and as a 12px mark beside the label (the compact mode that already exists, `Crm.jsx:199-202`), never as a caption under each value. Field history behind a hover-revealed clock on the row, not a permanent icon.
- Responsive: 1024 to 1279: rail 340, overlay on demand when the side chat is open (replaces the `shell-chat-open` column stack at `crm.css:251-253`). Under 1024: rail becomes a `Sheet` opened from the top bar ("Activity" button). Under 640: Activity and Details become tabs after Overview; key-field strip is a 2-column grid; no horizontal page overflow (all cards `min-width: 0`, long text wraps, quotes wrap).

### 4.12 Events, Tasks, Import

- **Events**: `ListPage` for events with view tabs `Upcoming`, `Past`, `All` (one table, consistent columns): Event, Date (relative + date), City, Cost, Invited, Booth leads, Followed up, Pipeline, Next step. Next step renders as a text button ("Pick invitees") in the row-actions column, not an underlined link. Toolbar identical to Deals (search, filter, sort, display). Totals via the totals row. Event record uses `RecordLayout` (its custom tabs Invite, Outreach, Booth, Follow-ups, Results become record tabs). Attendance stays a module tab or moves to the sidebar per Q1.
- **Tasks**: `ListPage` full width with view tabs `My open`, `Overdue`, `This week`, `Done`; default grouped by due bucket (sticky group rows Overdue, Today, Later, No date); columns: Done checkbox, Task, Related (deal or company with logo), Owner, Due (tone for overdue). Quick add ghost row "+ New task". Removes the 880px reading column void.
- **Import**: a right `Sheet` 720px (100vw under 768) opened from the list header ⋯ > Import with the object preselected; object is a select in the sheet header (not line tabs); the 4-step stepper sits in the sheet header (Source, Map, Dry run, Import), sticky footer `Back` / `Next` with `⌘↵`. `#/import?object=` keeps working and opens the same sheet over the object's list. Source cards: 3-column grid at >= 768, 1 column below, each 96px tall.

### 4.13 States

| State | Table | Board | Record |
|---|---|---|---|
| First load | 8 skeleton rows at current density, real header, widths from column config; bars `bg-subtle` pulsing 1.6s; no spinner | 3 skeleton cards per column | header and key-field skeleton, rail skeleton list |
| Refetch | keep rows, 2px top progress line in the data region only after 300ms | same | same |
| Empty (no records) | centred in the data region top third, max-width 360: 32px linear icon, title Manrope 14/20 600 ("No deals yet"), one line body, primary CTA "New deal" and secondary "Import" | same block across the board | n/a |
| Filtered empty | "No deals match" + `Clear filters` + `Clear search` (only the ones active) | same | n/a |
| Error | "Could not load deals" + `Retry`, inline, never toast only | same | inline in the section that failed |

Result counts are announced once per search, filter or view change through one polite live region.

### 4.14 Keyboard map (slice)

All added to the `?` sheet (`Shortcuts.jsx:44-50`). No bare key runs a write (godbook rule).

| Keys | Scope | Does |
|---|---|---|
| `/` | list | Focus search |
| `C` | list, record | New record of the current object |
| `F` | list | Open filter |
| `S` | list | Open sort |
| `D` | list | Open display options |
| `⇧T` / `⇧B` | list | Table / Board |
| `1`..`9` | list | Switch to view N (when focus is not in a field) |
| `↑ ↓ ← →` | table | Move active cell (existing) |
| `J` / `K` | list, board | Next / previous row or card; on record pages next / previous record |
| `X` | list, board | Toggle selection of the focused row or card |
| `⌘A` | table focused | Select all filtered rows |
| `Space` | list, board | Peek (sheet) |
| `Enter` | list, board | Open record; in a cell, edit (existing) |
| `F2` | table | Edit cell (existing) |
| `Esc` | any | Close top layer, else clear selection, else blur search |
| `]` | record | Toggle right rail |
| `⌘↵` | filter builder, import sheet | Apply / next |

Change from today: Space moves from "select row" to "peek", `X` takes selection (Linear convention). Flag in release notes.

### 4.15 Motion (slice)

Popover and menu: 120ms ease-out, opacity 0 -> 1 and scale .98 -> 1 from the trigger origin; exit 80ms. Sheet: 200ms ease-out translateX, exit 160ms. Bulk bar: 160ms. Row hover: none. Drag lift: 150ms. Search expand: 120ms width. Tab switch: underline slides 160ms. Saved-row flash: `bg-success-subtle` 600ms fade. `prefers-reduced-motion`: all become 0ms opacity fades.

### 4.16 Slice tokens (proposals for the tokens slice)

```css
--gutter-page: 24px;           /* 16px under 1024 */
--band-header-h: 56px;
--band-tabs-h: 40px;
--band-toolbar-h: 48px;
--band-chips-h: 40px;
--control-h-sm: 28px;          /* view tabs, chips */
--control-h: 32px;             /* toolbar buttons; 40px on coarse pointers */
--table-head-h: 36px;
--table-row-h-compact: 32px;
--table-row-h: 40px;
--table-row-h-comfortable: 52px;
--table-cell-px: 12px;
--table-col-select-w: 40px;
--table-col-primary-w: 280px;
--table-col-min-w: 80px;
--table-col-max-w: 480px;
--board-col-w: 288px;          /* 264px at <= 1600 viewport */
--board-col-collapsed-w: 44px;
--board-col-gap: 12px;
--board-card-gap: 8px;
--board-card-p: 12px;
--rail-w: 380px;               /* 320 to 480 */
--record-main-max: 880px;
--sheet-w-sm: 480px; --sheet-w-md: 560px; --sheet-w-lg: 720px;
--bulkbar-h: 44px;
--z-sticky-col: 2; --z-sticky-header: 3; --z-bulkbar: 40; --z-popover: 50; --z-sheet: 60;
```

### 4.17 Responsive breakpoints (slice behaviour)

| Width | Header | Toolbar | Data |
|---|---|---|---|
| >= 1280 | full labels | view tabs + labelled controls | table, rail 380 on records |
| 1024 to 1279 | Review icon + count | labelled controls; tabs overflow to More | rail 340 |
| 768 to 1023 | primary keeps label | icon-only Filter/Sort/Display with counts | record rail becomes a Sheet |
| < 768 | primary icon, Review into ⋯ | view dropdown + 4 icon buttons, layout in Display | List layout default; record tabs include Activity, Details |

No band wraps at any width; verify with a test that asserts `scrollWidth <= clientWidth` on `<main>` at 390, 768, 1024, 1280, 1440 for every route in this slice.

---

## 5. Component needs

### 5.1 Shared components this slice requires

shadcn/ui primitives (owned in `src/components/ui/`): `Button`, `Badge`, `Checkbox`, `Input`, `Popover`, `DropdownMenu`, `ContextMenu`, `Command`, `Select`, `Tabs`, `ToggleGroup`, `Tooltip`, `Sheet`, `Dialog`, `AlertDialog`, `Calendar`, `Separator`, `ScrollArea`, `Skeleton`, `Table` (presentational), `Toast` (Sonner), `Kbd` (custom).

Composite components (proposed `src/components/data/` and `src/components/record/`):

| Component | Purpose |
|---|---|
| `ListPage` | Bands + full-height data region, pane-fill fallback |
| `ListHeader` | Title, count, Review, primary, ⋯ with degrade rules |
| `ViewTabs` | Pills, counts, dirty dot, overflow, view menu |
| `DataToolbar` | Search, Filter, Sort, Display, LayoutSwitch |
| `SearchToggle` | Expanding search with `/` |
| `FilterMenu` | Field Command + value steps |
| `FilterChip`, `ActiveFilterBar` | Segmented editable chips, Clear, Reset, Save view |
| `FilterBuilder` | Advanced, groups, one nesting level |
| `SortMenu` | Multi-sort with reorder |
| `DisplayMenu` | Layout, group, density, columns, toggles |
| `DataTable` | TanStack table, sticky, pinning, resize, virtual |
| `ColumnHeaderMenu` | Per-column actions |
| `BulkActionBar` | Floating selection actions |
| `cells/*` | `NameCell`, `RelationCell`, `StatusBadge`, `OwnerCell`, `MoneyCell`, `NumberCell`, `DateCell`, `TextCell`, `SuggestionDot`, `ProvenanceHint` |
| `TableSkeleton`, `EmptyState` (kinds empty, filtered, error) | States |
| `Board`, `BoardColumn`, `BoardCard` | dnd-kit board with keyboard drag |
| `RecordList` | Phone list layout |
| `PeekSheet` | Space preview |
| `ReviewSheet` | Updates + Found in email |
| `RecordLayout`, `RecordTopBar`, `RecordHeader`, `KeyFieldStrip`, `RecordTabs`, `RecordRail`, `PropertyList`, `ActivityTimeline`, `ActivityComposer` | Record pages |
| `FieldEditor` | One editor per field type (shared by table, key fields, properties, filters) |
| `ImportSheet`, `Stepper` | Import |
| `Divider` (inline 1x12 vertical) | Meta lines |

Libraries: `@tanstack/react-table@8`, `@tanstack/react-virtual@3`, `@dnd-kit/core@6`, `@dnd-kit/sortable@8`, `cmdk` (via shadcn Command), `react-day-picker` (via shadcn Calendar), `sonner`. Exact versions pinned by the architecture slice.

### 5.2 Old to new mapping

| Old | File:line | New |
|---|---|---|
| `.page-hero` block in `RecordIndex` | `Crm.jsx:145-154` | `ListHeader` |
| `.crm-bar` with `ModuleTabs` and search | `Crm.jsx:155-160`, `ModuleTabs.jsx` | `ListPage` tabs band (or sidebar, Q1); search into `DataToolbar` |
| `ViewTabs` | `RecordViews.jsx:55-73` | `ViewTabs` (new) |
| `ViewControls`, `Pop`, `FilterForm`, `FilterSheet`, `ColumnPicker`, Group `Select` | `RecordViews.jsx:23-39,93-200` | `DataToolbar`, `FilterMenu`, `FilterBuilder`, `SortMenu`, `DisplayMenu`, `ActiveFilterBar` |
| `LayoutSwitch` incl. Form | `RecordViews.jsx:75-79` | `ToggleGroup` Table/Board; Form -> header ⋯ "Intake form" |
| `FormView` | `RecordViews.jsx:294-326` | `IntakeFormPage` (unchanged logic, own route) |
| `BulkBar`, `UpdateModal`, `MergeModal` | `RecordViews.jsx:209-272` | `BulkActionBar` + `Dialog`s |
| `RecordTable` | `RecordTable.jsx` | `DataTable` + cells |
| `DataTable` (Carbon) | `DataTable.jsx` | `DataTable` (same new component) |
| `TableEmpty` | `ui.jsx:383` | `EmptyState` |
| `Board` | `RecordViews.jsx:328-354` | `Board` (dnd-kit) |
| `FoundInEmail` banner + "N suggestions" button | `FoundInEmail.jsx`, `Crm.jsx:151,172` | `ReviewSheet` behind `Review N` |
| `RecordPage` page-hero + breadcrumb + nav | `Crm.jsx:438-450` | `RecordTopBar` |
| `RecordHero` + profile numbers, deal h1 + subtitle | `Crm.jsx:452-456`, `RecordHero.jsx` | `RecordHeader` + `KeyFieldStrip` |
| `RecordTabs` | `RecordViews.jsx:357-365` | `RecordTabs` (sentence case, counts) |
| `ProfileSide`, Properties aside, `Property` | `Crm.jsx:204-223,339-377,495-499` | `RecordRail` > Details > `PropertyList` |
| `Timeline` in Overview | `Crm.jsx:227-282,488-492` | `RecordRail` > Activity > `ActivityTimeline` |
| `EventList` two DataTables | `Events.jsx:81-110` | `ListPage` with Upcoming/Past/All views |
| `EventPage` | `Events.jsx:156-220` | `RecordLayout` with event tabs |
| `Tasks` | `Today.jsx:101-123` | `ListPage` grouped by due |
| `Import` page | `Import.jsx:258-353` | `ImportSheet` |
| `fmtDate` + `display` date | `time.js:31`, `crm.js:186` | one `formatDate(value, { context })` in `src/lib/format.ts` |
| CSS: `crm.css:3-170`, `grid.css`, `content-area.css:13-20`, `system.css:160-199` record/list rules | | deleted once routes move; tokens + component classes only |

### 5.3 Build order for this slice

1. `formatDate` / `formatMoney` and cells (no visual dependency on the rest).
2. `DataTable` with sticky, pinning, densities, selection, bulk bar; migrate Companies first (simplest object), then Deals table, Events, Tasks.
3. `ListPage`, `ListHeader`, `ViewTabs`, `DataToolbar`, `FilterMenu`, `ActiveFilterBar`, `SortMenu`, `DisplayMenu`; filter-tree migration in `crmViews.js`.
4. `Board` on dnd-kit; Deals board.
5. `RecordLayout`; deal record, then company, person, lead, event.
6. `ReviewSheet`, `PeekSheet`, `ImportSheet`, `FilterBuilder` (advanced).
7. Delete old CSS and components; overflow test at 5 widths; axe pass.

---

## 6. Open questions

- **Q1.** Do Companies, People, Leads and Renewals become sidebar children (one list per sidebar row, no module tab row), or stay as module tabs under Companies? This decides whether list pages ever carry two tab rows. Same for Events and Attendance.
- **Q2.** Does the shell keep a global top bar above list pages, or do list pages use their header band as the top bar (Linear style)? Affects first-row position (188px vs 140px at 1440x900).
- **Q3.** Date format for the whole app: US (`Dec 24, 2026`, matches the USD amounts and US cities in demo data) or day-first (`24 Dec 2026`, matches `time.js` today and the India ICP in `docs/icp-india-revenue-leaders.md`)? This spec assumes US month-first.
- **Q4.** Is Space-to-peek and X-to-select acceptable, given the current shortcut sheet documents Space as select?
- **Q5.** Should Form views (intake forms) survive at all in the prototype, or be dropped until there is a real intake story?
- **Q6.** Board on phones: keep it (85vw columns with snap) or always fall back to List under 640px?
- **Q7.** Should the right rail default to Activity for every object, or to Details for companies and people (profile-style) and Activity for deals?
