# Raya design system

22 Oct 2026. Source of truth for controls, states, tables, forms and type. Code: `src/styles/system.css` (loaded last in `main.jsx`), tokens in `src/styles/linear.css` and `src/styles/palette.css`.
Checked by `tests/system.test.mjs` on all 90 routes. Rival evidence: `research/ai-native-crm/design-patterns.md`.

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
- Icon buttons: 32 by 32, an `aria-label`, 8px radius.
- Inline text links inside sentences keep their text size; their hit area grows to 32px with padding and negative margin.
- Tabs and segmented controls: 32px, 14px/500. Selected = Neutral 200 fill, Neutral 900 text.

## 4. Inputs
- 32px tall, 1px Neutral 300 border, Neutral 50 fill, 8px radius, 14px text, 10px side padding.
- Hover: Neutral 400 border. Focus: Green 700 border plus a 3px Green 100 ring.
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
- Spacing: multiples of 4px only.
- Margin (content edge): 40px, 16px at 900px and below (`--ds-margin`, system.css). Page titles, tab rows, toolbars, card grids and the first table column start on it.
- Gutter (between columns, cards and tiles): 16px, horizontal and vertical.
- Content grid: 12 columns (`.grid-12`). Skill cards span 4 (6 under 1100px, 12 under 700px). Dashboard tiles span 4, wide tiles 8, dense flow so no holes.
- A narrower window shrinks the columns, never the margin or gutter.
- List pages (Companies, People, Deals, Automations, Knowledge, Jobs): only the table runs edge to edge; its first and last cells carry the margin. Toolbars, row counts and hints around it stay on the margin. No card frame around a list.
- Reading pages (Up next, For review, a meeting, a skill): 1 centred column, 880px max.
- Settings: 1 column, 672px wide in the settings shell. Labels above inputs, helper text below in 13px. Inputs fill the column. Changes save on change with an Undo toast; dialogs save on their primary button.

## 7. Data tables
- Header 36px, sticky, Neutral 50 fill, 13px/500 Neutral 600 text, 1px Neutral 200 line under it.
- Rows 40px (2-line rows 56px), 13px text, 1px Neutral 100 line between rows.
- Hover Neutral 100. Selected Green 50 plus a checked box. Keyboard cell focus: 2px inset Green 700.
- Numbers right-aligned. Empty cells stay empty: never "null" or a dash.
- Footer totals sit on a 40px row.
- AI-filled values carry 1 AI mark that opens the quote, source, date and reason. Values a person set are pinned: Raya may suggest, never overwrite.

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

## Focus (24 Oct 2026)

One ring per control, always. Lives in `src/styles/focus.css`, loaded last.
- Keyboard focus on a control: 2px Green 700 outline, 2px offset.
- A field inside a box (search, filter, table cell): the box shows the ring. The field shows none.
- A boxed field on click: Green 700 border and a 3px Green 100 ring on the box.
- A table cell on keyboard focus: 2px inset Green 700.
- A table cell being edited: the cell keeps that ring and the field inside draws none. A bad value turns the cell's ring pink.
- Switches: the 22px pill is the control, its hit area 38px. Keyboard focus rings the pill, nothing else.
- No indigo focus rings. Older page rules that draw a second ring are overridden by `focus.css`.

## Geometry (30 Oct 2026)

Container corners, insets and hit areas follow 1 variable set in `src/styles/geometry.css`, loaded last.
Spec sheets with every value: `docs/drawings/`. Containers 12px corner, 16px inset (12 compact), inset boxes R1 − B − S6.
