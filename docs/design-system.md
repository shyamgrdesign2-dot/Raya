# Raya design system

22 Oct 2026. Source of truth for controls, states, tables, forms and type. Code: `src/styles/system.css` (loaded last in `main.jsx`), tokens in `src/styles/linear.css` and `src/styles/palette.css`.
Checked by `tests/system.test.mjs` on all 90 routes. Rival evidence: `research/ai-native-crm/design-patterns.md`.

Visual reference: `docs/design-system.html` (every token, component, overlay, the shell and the sidebar, built from the real tokens and CSS by `scripts/build-design-reference.py`).

## 1. Colour
- Only colours from the palette sheet (primitives V2.4, `palette.css`). No pure white: Neutral 50 is the lightest surface.
- Primary action: Green 800 `#005C31` with Neutral 50 text, 7.6:1. Hover Green 900, pressed Green 950.
- Bright green (Green 600) is for small accents only: dots, the logo, chart bars. Never behind text.
- Quiet text is Neutral 500 `#6D6969` (4.7:1 on Neutral 100). Never fade text with opacity.
- Danger: Pink 800 with Neutral 50 text.
- No coloured side stripes on cards or quotes. Use a quiet fill or a full border.
- Popups opened from the dark sidebar (profile, workspace, What's new, Help) are light surfaces with the light ink, never the sidebar's near-white text.

## 2. Type
Revised 22 Oct 2026 (Mothi): 14 is the base, then 16 and 20; 12 only for tiny descriptions. Weights: regular, medium, semibold.
| Size | Line height | Weights | Use |
|---|---|---|---|
| 12px | 16px | 400, 500 | tiny descriptions only: timestamps, helper lines, sub lines, counts, chips |
| 14px base | 20px | 400, 500, 600 | body, rows, labels, buttons, inputs, nav, sidebar |
| 16px | 24px | 400, 600 | lead, section and card titles |
| 20px | 28px | 600 | page titles, big numbers |
- Font: Geist (variable, 100 to 900, public/fonts), set 4 Nov 2026 at Mothi's ask. Change it only when Mothi asks.
- Every rule that sets a size sets its line height and `--fw-b` (bold at that size: 500 at 12px, 600 above). `b` and `strong` read `--fw-b`.
- Exceptions: initials inside avatars and brand marks (logo tiles, the LinkedIn badge).
- Weight hierarchy: page titles and headings semibold. Card and tile titles, the name in a list row, form labels, the active nav row and the selected tab medium. Body, descriptions and property values regular.
- No instruction text on screen ("Click a cell, then press Enter..."): the UI shows how it works.

## 3. Controls
- Every control is 32px tall. Large is 40px (dialog footers, the 1 hero action). Nothing a user clicks is under 32px.
- Buttons: primary (green fill), default (1px Neutral 300 border on Neutral 50), ghost (no border), danger. 1 primary per view or card.
- Icon buttons: 32 by 32, an `aria-label`, 12px radius.
- Inline text links inside sentences keep their text size; their hit area grows to 32px with padding and negative margin.
- Tabs and segmented controls: 32px, 14px/500. Selected = Neutral 200 fill, Neutral 900 text.

## 4. Inputs
- 32px tall, 1px Neutral 300 border, Neutral 50 fill, 12px radius, 14px text, 12px side padding.
- Hover: Neutral 400 border. Focus (click or Tab): `--field-focus-border`, a darker neutral. No green, no halo (8 Nov 2026).
- A search box or composer with an icon is 1 styled box; its inner input is bare and the box takes the focus ring (`:focus-within`).
- Error: Pink 800 border plus a Pink 100 ring and a 13px message under the field that says the fix.
- Disabled and read-only: Neutral 100 fill, Neutral 500 text, `not-allowed` cursor.
- Placeholder: Neutral 500, a real example, never a format mask.
- Checkboxes and radios: 16px, Green 800 when on. Toggles: Neutral 300 track off, Green 800 on, 38px hit area.

## 5. States (every interactive element has all 5)
Checked by `tests/states.audit.mjs`: it hovers every control on every route and flags a control type whose hover changes nothing or whose instances look different.
| State | Look |
|---|---|
| Rest | as above |
| Hover | Neutral 100 fill (rows, ghost buttons, menu items); darker border on bordered controls |
| Focus (keyboard) | 2px Green 700 outline, 2px offset, `:focus-visible` only. 1 rule wins over every older rule |
| Selected or pressed | Neutral 200 fill (tabs, segments), Green 50 fill (table rows), checked box |
| Disabled | Neutral 100 fill, Neutral 500 text, no hover |

## 6. Page layout and grid
Method: suwardhan.com/18531115 (4px spacing scale, fixed sidebar, 12-column content grid, constant margin and gutter).
- Spacing: multiples of 4px only (enforced 8 Nov 2026: `system.test.mjs` "every padding, margin and gap on the 4px grid"). Steps: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
  - 4 and 8 inside a component (icon to label 8, chip padding 4 by 8); 12 and 16 between related items; 24 to 40 between sections; 40 is the page margin.
  - Heights on 8: 24 chips, 32 controls, 40 large buttons, 48 rows and bars, 56 page headers. A divider line sits outside: a header is 56 plus its 1px border (`--bar-h: 57px`).
  - Icons: 3 sizes, set by what holds them (enforced: `system.test.mjs`). 16 inside every 32px control and beside text; 20 in the sidebar's navigation and controls, and as the lead icon of a list row or card; 24 for empty states and feature tiles. No 12 (it blurs Fluent's 16px drawings). Logos keep their own size. Avatars 20, 24 or 32.
  - Allowed off the grid: 1 and 2px hairlines (borders, focus rings, underlines, the inner padding of a segmented control), 3px accent borders, corner radii, font sizes.
  - When a value falls between 2 steps: vertical padding goes down (controls keep their height), horizontal padding, gaps and margins go up.
- Margin (content edge): 40px, 16px at 900px and below (`--ds-margin`, system.css). Page titles, tab rows, toolbars, card grids and the first table column start on it.
- Gutter (between columns, cards and tiles): 16px, horizontal and vertical.
- Content grid: 12 columns (`.grid-12`). Skill cards span 4 (6 under 1100px, 12 under 700px). Dashboard tiles span 4, wide tiles 8, dense flow so no holes.
- A narrower window shrinks the columns, never the margin or gutter.
- List pages (Companies, People, Deals, Automations, Knowledge, Jobs): only the table runs edge to edge; its first and last cells carry the margin. Toolbars, row counts and hints around it stay on the margin. No card frame around a list.
- Reading pages (Up next, For review, a meeting, a skill): 1 centred column, 880px max.
- Settings: 1 column, 672px wide in the settings shell. Labels above inputs, helper text below in 13px. Inputs fill the column. Changes save on change with an Undo toast; dialogs save on their primary button.

### Divider lines (8 Nov 2026)
Space separates, lines are rare. A line stays only where it does structural work: the page header line (it aligns the sidebar, page and chat panel), the object tabs line (it carries the underline), and row lines in data tables wide enough that the eye needs help along a row. Sections are split by 32px and their heading; list rows by their padding; cards by their edge, with no rules inside. Enforced: `system.test.mjs`, at most 3 lines per screen outside data tables. Was 272 lines on 30 screens; now 36, most screens 1.

### Tokens (8 Nov 2026)
1 place: the Tokens block at the top of `styles.css` holds all 537 root tokens (colour, type, weight, radius, spacing, shadow, z-index, sizes). Change a token there, never a value in a rule. Other files only re-point tokens in a scope (`.side-dark`) or in `@media`.
Rules use tokens for every colour, font size, line height, weight, radius, spacing and size; only 0, 1px, 2px, %, var() fallbacks, media queries and runtime variables are literal. JS names tokens, never hex. Colours use semantic names: `--text-*`, `--bg-*`, `--border-*`, `--primary-*`, `--warning-*`, `--danger-*`, `--info-*`, `--side-*`, plus `--scrim`, `--glass`, `--tint-<agent>` and `--brand-*`. Spacing and sizes `--s-N` = 4N px; radius only `--radius-12` and `--radius-pill` (checkbox 4px, the 1 exception); faces `--face-*`; widths `--w-read` (720) and `--w-wide` (1120).
Enforced by `system.test.mjs` (raw values in rules, 1 root block, zero inline styles: runtime numbers go through `cssVars()` in `ui.jsx`). How it got here: 200 raw colours and 4,952 other values swapped to tokens, 114 dead fallbacks dropped, 150 live colours mapped to semantic tokens, 282 scattered root definitions merged into 1 block. 68 screenshots compared pixel by pixel after each step: no static screen changed. Interactive states did, on purpose: focus rings are 1 green (10 were an old indigo), overlays share 1 scrim (were 6 opacities), status tints use the semantic tokens.

### Colour tokens (9 Nov 2026)
Mothi: too many colour tokens. 474 colour token names became 303; 108 distinct colours became 83.
- Source: `src/tokens.js`, built by `scripts/build-tokens.mjs`. 5 scales (gray, green, red, amber, blue; 50 to 900) and 44 semantic tokens, down from 122.
- Neutral: 4 backgrounds (`surface`, `subtle`, `selected`, `inverse`), 6 text, 4 border. `--icon-*` folded into text and border (same values).
- Status families (primary, danger, warning, info): 6 roles each: `solid`, `text`, `text-strong`, `bg-subtle`, `bg`, `border`. `-text` is also the hover fill, `-text-strong` the pressed fill and badge text. Text on any fill is `--text-inverse`.
- Success is Primary (same green). Secondary buttons use the Neutral tokens.
- 199 old names (`--p-*`, `--c-*`, `--ds-*`, `--g-*`, `--grey-*`, `--action-*`, `--ok`, `--bad` and more) were rewritten to their keeper. A keeper that the dark sidebar re-points (such as `--text-default`) was swapped for the same-colour scale step, so the old fixed colour stays fixed.
- Snapped to the palette (ΔE under 2, OKLab): Vad's and Naina's tints, the default avatar's dark stop, and 6 groups of face shades (`--face-ink`, `--face-hair-brown`, `--face-skin-tan`, `--face-skin-light`, `--face-skin-deep`, `--face-grey`).
- Checked by `tests/colour-snapshot.mjs`: every element's resolved colours on 97 routes, before and after. Only the snapped colours changed (317 values).
- Not done yet: 132 old names stay as variables because the dark sidebar re-points them across 5 files (`linear.css`, `light.css`, `palette.css`, `devrev.css`, `theme.css`). Collapsing those into 1 sidebar block on the semantic tokens removes most of them.

## 7. Data tables
Record grid (9 Nov 2026, after Airtable; `RecordTable.jsx`, `styles/grid.css`). It replaces the 40px rows above for the CRM lists.
- Rows and header 32px (`--s-8`), 14/20 text (`--fs-body`, `--lh-body`), 1px `--border-default` on every cell. Header on `--bg-subtle`, with the field type's icon (`schema.js TYPES`).
- Number column: the 16px table inset (`--ds-table-x`) plus a 32px slot. The row number turns into the checkbox on hover or when picked. Expand and Edit sit in the Name cell on hover.
- Name is frozen; its line is the standard `--border-default`, and a shadow marks it once the grid scrolls sideways. The active cell is a 1px `--info-solid` box. Hover `--bg-subtle`, picked `--bg-selected`.
- Columns resize from the header edge, 80 to 640px, saved per object. Double-click the edge to reset.
- "+ New ..." row in the footer, then totals per number, currency or numeric formula column (Sum, Average, Count empty).
- Shared DataTable (Events, Review): the same column lines; its row heights stay (Row height menu).
- Numbers right-aligned. Empty cells stay empty: never "null" or a dash.
- AI-filled values carry 1 AI mark that opens the quote, source, date and reason. Values a person set are pinned: Raya may suggest, never overwrite.

### Line weight (9 Nov 2026)
Mothi: no 2px borders. Every border, rule, underline, ring and outline is 1px (`--line-1`), the line tab underline too. 2 exceptions:
- Keyboard focus rings stay 2px (`--border-focus`): the only sign of where a keyboard user is, and WCAG asks for at least 2px.
- Loading spinners keep their 2px stroke: it is a drawing, not an edge.

### Components added 9 Nov 2026
- Pills (`styles/pill.css`): picked (x), suggested (green +), picker box with "Up to N". 32px, `--radius-pill`. On the design system page.
- Credits card (`PlanCard.jsx`, `styles/credits-card.css`): 1 card in the sidebar foot, 1px `--side-bg-hover` edge, 8px inside. "N credits" over the plan name; Upgrade on Starter.
- Form view (`RecordViews.jsx FormView`): a centred card up to `--w-read`, fields from the view, Submit bottom right. The field list sits beside it.
- Formula field editor (Settings > Data model > New field > Formula): formula box, field chips, result format, live check on 3 records. Errors in `--danger-text`. See `docs/schema.md`.
- Currency and regions (Settings > Workspace): 1 row per region, name then places.

## 8. How to check a change
```
BASE=http://localhost:5175/ node tests/system.test.mjs
```
It fails on: contrast under 4.5:1 on any control, any page text or any text in an open menu or popup; a control under 32px; an input with no focus ring on click; a Tab stop with no visible ring; text off the type scale; a list table off the 24px margin.
`node tests/grid-shots.mjs` saves 1440px screenshots of 22 screens to `tests/.artifacts/grid/`.
`node tests/states-shots.mjs` saves screenshots of focus, hover, selected and disabled states to `tests/.artifacts/states/`.

## 9. Open
- Row height: rivals publish none. 40px chosen for readability (Raya users 30 to 55); Lightfield-like density would be 36px.
- Dark sidebar keeps its own ink; only control size and shape come from this system.

## Focus (24 Oct 2026, fields 8 Nov 2026)

One ring per control, always. Field focus lives in `src/styles/controls.css`, loaded last; the rest in `src/styles/focus.css`.
- Keyboard focus on a button, link or tab: 2px Green 700 outline, 2px offset.
- A field inside a box (search, filter, table cell): the box shows the ring. The field shows none.
- A field on click or Tab, or an open dropdown: `--field-focus-border` (darker neutral) and `--field-focus-ring` (none) on the box. Never green.
- A table cell on keyboard focus: 2px inset Green 700.
- A table cell being edited: the cell's ring turns `--field-focus-border` and the field inside draws none. A bad value turns it pink.
- Switches: the 22px pill is the control, its hit area 38px. Keyboard focus rings the pill, nothing else.
- No indigo focus rings. Older page rules that draw a second ring are overridden by `focus.css`.

## Geometry (30 Oct 2026)

Container corners, insets and hit areas follow 1 variable set in `src/styles/geometry.css`, loaded last.
Spec sheets with every value: `docs/drawings/`. Containers 12px corner, 16px inset (12 compact), inset boxes R1 − B − S6.
