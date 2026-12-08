# C5. Data display

Cluster owner: component workshop, Data display. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: spec and live specimen; nothing under `src/`, `tests/` or `package.json` changed.

Specimen: `components/specimens/c5-data.html` (open with `?theme=light|dark`, `&motion=reduce`). Screenshots: `components/shots/c5-data-light.png`, `c5-data-dark.png` (1440x2200, the scene and the start of the table section), plus `c5-data-light-full.png` and `c5-data-dark-full.png` (every state grid).

Components: data table (header, sort, column menu, row hover, selected, focused, inline edit, AI-suggested cell, bulk bar), board column and card, record header and key strip, key-value list, status badge family, tags and chips, avatar and agent face, counts and deltas, money and date formatting, sparkline.

Inputs read: `PLAN.md` §2, §2.1, §4, §8 (8.1, 8.2, 8.5, 8.6), §9; `audit/05-foundations-components.md`; `audit/06-interaction-motion.md` §4.3 to §4.5; `color/PALETTE.md` and `color/palette.css` (palette v4.2.1); the user's screenshots `images/1.png` to `18.png`; route captures in `shots/`; source under `src/`; Doctor Agent `CardShell.jsx` (`Pm-Doctor-Portal-copilot-only/src/components/dr-copilot/cards/CardShell.jsx`).

**Chat v2 note.** `chat/v2/02-card-shell-reference.md` and `chat/v2/03-spec.md` did not exist when this was written (`chat/v2/` held only an empty `reference/` folder). The five card rules from the brief are applied directly (section 1.4). When the chat v2 shell reference lands, the only expected change is naming; geometry here already follows the CardShell source (header zone, body, separate footer zone, gradient stroke for AI). Update from the critic pass: `02-card-shell-reference.md` has since landed (03 has not); the shell in §1.4 now follows its §9.2 R1 to R5, R11 and R13 and shares the C4 stroke tokens.

**Shared primitives this cluster owns** (the chat adopts these, it does not redefine them): `StatusBadge`, `Badge`, `OptionBadge`, `CountBadge`, `Chip` (tag, toggle, AI provenance, source), `Avatar`, `AgentFace`, `Delta`, `Num`, `Money`, `DateText`, `Sparkline`, the card body blocks "field diff row", "key-value", "metric with delta", "chart strip" and "evidence quote" as rendered here.

---

## 1. Foundations used by this cluster

### 1.1 Colour tokens

Use [palette v4.2.1](../color/palette.css) and the [shared workshop aliases](specimens/shared/raya-system.css).

| Token | Use |
|---|---|
| `--row-hover`, `--row-selected`, `--row-selected-hover` | Table and board row states. |
| `--chip-hover`, `--tonal-bg`, `--tonal-bg-hover`, `--tonal-fg` | Tag states and tonal actions. |
| `--warning-border`, `--destructive-border`, `--ai-gradient` | Faded card strokes. |
| `--ai-solid` | Subtle radial wash constrained to the header. |
| `--just-changed`, `--skeleton` | Changed data and loading placeholders. |
| `--card`, `--foreground`, `--border` | Board and record surfaces. |

Use the current palette contrast checks for the resolved pairs in both themes.

**Resolved (C5), gradient use.** PLAN 4.2 and 8.5 allow exactly one gradient (`--ai-gradient`, the focused Ask composer). The user's card rules add a gradient stroke on AI-authored and AI-proposed cards. Both hold: `--ai-gradient` stays reserved for the composer; AI cards use a separate, quieter `--card-stroke-ai` (same hue family, vertical, neutral at the middle so the stroke reads as a frame, not a glow; critic pass replaced the 135deg `--ai-stroke`). Static, 1px, never animated, never a fill. Reason: the user's card architecture is a newer and more specific instruction; a separate token keeps the composer the only bright gradient.

### 1.2 Type, numbers, spacing, radius

- Manrope for UI; Geist Mono (`tabular-nums slashed-zero`, tracking -0.01em) for money, counts, percentages, IDs, durations, key caps. Dates with words stay in Manrope with tabular figures (PLAN 4.3).
- Roles used: `text-title-lg` 24/32 record title, `text-heading` 16/24 section titles, `text-subheading` 14/20 600 card titles, `text-body` 14/20 cells and values, `text-ui` 13/20 500 headers and buttons, `text-meta` 12/16 500 badges and card meta, `text-kpi` 24/32 mono.
- One sub-12 exception besides `kbd`: the 20px avatar monogram is 10px. It is `aria-hidden` inside a labelled `role="img"`, so it is a glyph, not text.
- 4px grid throughout. Radius: 4 checkbox, cell ring, remove button; 6 badges, chips, sm buttons, icon buttons; 8 board cards (12 column minus 4 inset), cell editor, menu items; 12 cards, popovers, columns, bulk bar; full for status pills and person avatars; 30% squircle for agent faces.

### 1.3 Motion tokens used

`--d-fast 100`, `--d-base 150`, `--d-mod 200`, `--d-slow 300`, exits `100 / 150 / 200`, highlight `1200`; easings `--ease` (standard), `--ease-in` (enter), `--ease-out` (exit), `--spring` (PLAN 4.6 linear() spring); distances `--shift 4px`, `--press .98`, `--press-icon .94`, `--lift 1.02`, `--pop .6` (icon morph start scale), `--roll .7em` (number roll travel).

Reduced motion (`html[data-motion="reduce"]` or the OS setting): every distance and scale token collapses to identity, so the same transitions become pure opacity fades; transform transitions are disabled globally; the working-dot pulse, skeleton pulse and spinner stop (static at 0.6 to 0.7 opacity with the word still present). Drag and FLIP code paths check the mode and commit instantly. Only `transform` and `opacity` animate, plus colour and border-colour transitions on hover (PLAN 9.2 allows those).

Never animated (PLAN 9.2, kept): sort, filter and search results, route and tab content, text content, focus rings, anything on first paint (no count-up, no sparkline draw-in, no staggered rows).

### 1.4 Card architecture as applied to this cluster

The Raya card system, derived from the Doctor Agent `CardShell` (`CardShell.jsx:44-193`: a 1px gradient stroke via `background-clip: padding-box, border-box`, a header row with a 26px icon tile, title, badge and collapse, a body, and an actions row as its own zone):

1. **Shell and stroke.** Neutral 1px `--border` for data; `--card-stroke-ai` plus the `--card-band-ai` header band for AI-authored or AI-proposed; `--stroke-needs` for needs you; `--stroke-error` for error. Implemented with a `::before` mask layer, so the stroke can cross-fade between kinds (200ms opacity) when an AI proposal is accepted and becomes plain data. Radius 12 (8 when inset in a board column).
2. **Header zone.** 28px domain icon tile (radius 8, `--muted` with a 1px inner border, glyph 16 linear in `--foreground`; neutral on AI cards too, and it names the object, for example `calendar` for Close date, never `magic-star`), title `text-subheading` over a subtitle line (record name, then the provenance tag "Suggested by Sachin": 18h, radius 4, `--ai-bg-subtle`, 1px `--ai-border`, `--ai-fg`), status chip (`StatusBadge` Needs you while pending, `Badge` Applied or Not applied after), then overflow (`more`) and the collapse tile (24, radius 6, `--secondary`, `arrow-up-2` rotating 180 when collapsed, 150ms). Min height 52, padding 10 10 10 12. Confidence is a word in the evidence citation ("High confidence"), not a second chip.
3. **Body** built only from the block kit. C5 renders: field diff row, evidence quote, key-value, metric with delta, chart strip (sparkline), record list (board column), empty and partial. Padding 0 12 12, gap 12.
4. **Footer zone.** Its own band: 1px top `--border`, min height 44, padding 6 6 6 12. Left: state or meta (12/16 500 `--muted-foreground`, 14px icon), for example "From Maya Reeves's email", "Applied 1 field" plus the Undo countdown. Right: at most 2 actions, tonal or ghost or outline, never solid primary. Tonal commit CTAs carry an inset 1px `--brand-line` and weight 600 (chat v2 R5).

**Card states (critic pass).** One AI card component, rendered live in the record panel and statically under §4 in the specimen:

| State | Frame and header | Body | Footer | Motion |
|---|---|---|---|---|
| Pending | `--card-stroke-ai` + band; chip `StatusBadge` Needs you | Diff row, evidence quote with confidence word | Meta source; Reject (ghost, `R`), Accept (tonal, `A`) | |
| Applied, Undo window | Frame and band cross-fade to neutral; chip swaps to `Badge` success "Applied" | Diff row stays, new value gets the just-changed wash | `tick-circle` "Applied 1 field"; ghost Undo (`undo` glyph) with a mono countdown 8 to 0 that rolls down each second; `⌘Z` works while it shows; focus moves to Undo | frame and band 200ms opacity; chip and footer `swap-in` (opacity, scale .94 to 1, 150ms); countdown roll 300ms |
| Applied, settled | Neutral, chip Applied | Collapsed after 700ms | "Applied by you, just now" | Undo exits (opacity, scale .94, 100ms); collapse: body and footer fade and rise 4px (100ms), height snaps |
| Declined | Neutral, chip `Badge` "Not applied" | None | `close-circle` "Not applied. Nothing changed."; ghost Bring back (`undo` glyph) | chip and footer `swap-in` |
| Collapsed (any) | Header only, chip still states the outcome | Hidden | Hidden | Expand: body fades and drops 4px in, 150ms |
| Undo or Bring back | Frame and band fade back in to AI; focus returns to Accept | Restored | Restored | 200ms opacity |

The table popover decision (`A`/`R` in the popover) drives the same state and also raises a toast with Undo, because the panel may be out of view; a decision made on the card itself raises no toast, since the card is the receipt.
5. **Agent text outside.** The sentence that explains the card ("Sachin read Maya's email from Dec 3...") sits above the card with the agent's face; the card holds data only.

**Resolved (C5), Accept inside cards.** PLAN 8.5 makes Accept the primary (green filled). Card rule 4 forbids a solid primary in a footer. Final: inside any card, Accept is **tonal** (`--tonal-bg`, check icon) and Reject is ghost; the page's single filled primary (P2) is untouched; dense rows keep icon buttons ("Accept (A)", "Reject (R)"). The decision still reads as the human's because it is the only coloured action in the footer.

Non-chat cards in this cluster (board card, AI source card, record panel sections) use the same radius, stroke logic, header rhythm and footer band.

### 1.5 Icons

Iconsax, drawn as inline SVG in the specimen on the 24 grid, 1.5 stroke, round caps and joins. Linear by default, bulk (a 40% fill layer under the strokes) when selected or on, bold only for 8px badge glyphs.

| Icon (Iconsax) | Where | States and transitions |
|---|---|---|
| `arrow-up` | Sort indicator, 12px, stroke 2 | Hidden at rest; 45% opacity on header hover (100ms); full when sorted; descending is the same glyph rotated 180 (150ms `--ease`). Never swaps glyphs, so asc to desc reads as one object turning |
| `arrow-down-2` | Column menu trigger 12px; disclosure; record pager | Rotates 180 when open (150ms) |
| `arrow-up-2` | Record pager previous | Static |
| `more` | Row, card, card header overflow | Fades in on hover or focus-within (100ms) |
| `magic-star` | AI column header, AI value mark (12), AI card tile, provenance chip, "Add AI column" | Linear always; bulk only inside a selected AI menu item |
| `add` | Add, empty field, toggle chip off | Rotated 45 it becomes the remove x; rotates on to 135 on hover (150ms); in the toggle chip it cross-fades to `tick` with rotate 45 and scale .6 to 1 on the spring |
| `tick` path of `tick-circle` | Checkbox, saved cell, copied, Accept | Pops scale .6 to 1 on `--spring` (150ms) |
| `tick-circle`, `close-circle`, `warning-2`, `info-circle`, `clock` | Outcome badges, toast, overdue (warning-2), due soon (clock) | Static glyphs; they swap with the state word |
| `edit-2` | Key-value row edit affordance | Opacity 0 to 1 on row hover (100ms) |
| `copy` to `tick` | Copyable values | Cross-fade plus scale .6 to 1, holds 1500ms, returns |
| `lock` | Value set by a person, Raya may not overwrite | Static, 12px `--muted-foreground` |
| `notification` | Follow record | Linear when off, bulk when following, spring pop .6 to 1 (300ms) |
| `pause` / `play` | Agent run toggle | Outgoing rotates -90 and scales to .6 while fading (150ms); incoming rotates from 90 and springs to 1 |
| `trend-up` / `trend-down` / `minus` | Delta | Swap with the sign; tone from meaning |
| `filter`, `eye-slash`, `arrow-down` | Column menu | Static; checked item shows a trailing `tick` |
| `edit-2`, `profile-2user`, `export`, `more` | Bulk bar | Ghost buttons |
| `building`, `briefcase`, `profile`, `sms`, `calendar`, `global`, `tag`, `refresh`, `setting-4` | Domain icons, source, tags, refresh, display menu | Static |
| Bold `tick`, `pause`, `!`, `x` (8px) | Agent face state badge | Scale .6 and rotate -30 to rest on `--spring`, 150ms |

---

## 2. Data table

### 2.1 Current Raya

- **Two tables.** `RecordTable.jsx` (CRM grid) and `DataTable.jsx` (everything else) differ in row height (32 vs 44, `DataTable.jsx:26`), selection, footer and bulk behaviour.
- **Spreadsheet look.** `styles/grid.css:7` draws 1px lines on every cell at 32px rows; `:9` grey header fill; `RecordTable.jsx:118` and `grid.css:13` put a type icon before every column name; `RecordTable.jsx:142` shows row numbers. Visible in `shots/pipeline_layout_table-1440.png`.
- **Noise inside values.** `RecordTable.jsx:161-162` renders a `ProvMark` (spark, lock or upload glyph, `RecordViews.jsx:534`) inside most cells; the capture shows lock and upload arrows next to `$1,200,000` and `$6,400,000`.
- **Truncation.** Dates truncate to "Dec 24, 20..." in the same capture; the footer shows "Sum $9,145,000 .." with a stray ellipsis from the aggregate menu trigger (`RecordTable.jsx:185-186`).
- **AI suggestion is green.** `crm.css:57` draws the pending suggestion dot in `--primary-solid`, so "Raya proposes" and "primary action" share a colour; the explanation lives in a native `title` (`RecordTable.jsx:163`).
- **No column menu.** The whole header is one sort button (`RecordTable.jsx:117`); hide, filter and AI column live elsewhere; the AI column uses the brand `spark` and a literal "?" glyph (`:126`).
- **Edit feedback is a toast per cell.** `RecordTable.jsx:76` fires "Amount saved." for every edit; there is no in-cell saving, saved or error state.
- **Bulk replaces the toolbar.** `DataTable.jsx:84-90` turns the toolbar blue with the count (Carbon pattern); `RecordViews.jsx:209-224` `BulkBar` is a row of large outline buttons including "Move to trash" at equal weight.
- **Dark mode.** Stage pills render white on dark (05 §2.3, `pipeline_layout_table-1440.png`).

### 2.2 Benchmarks

| Product | What it does well | Detail worth taking |
|---|---|---|
| Linear (list and table views) | Calm density, no gridlines, hover reveals controls, keyboard owns the list | Rows separated by a single hairline; selection checkbox appears only on hover or once anything is selected; floating selection bar at the bottom; J/K and X are first-class. The redesign write-up describes reworking every view so density and hierarchy hold across list, board and split ([Linear, how we redesigned the Linear UI](https://linear.app/blog/how-we-redesigned-the-linear-ui); [UI refresh, Mar 2026](https://linear.app/changelog/2026-03-12-ui-refresh)) |
| Attio | Attribute columns that edit in place, edit history per cell | Click a cell to edit, right-click a cell for "View edit history" (who or what changed it), record preview beside the table ([Attio, table views](https://attio.com/help/reference/managing-your-data/views/create-and-manage-table-views.md)). Editors open as a slightly larger floating cell |
| Airtable | Row heights as a view setting, a full keyboard grid | Short, Medium, Tall, Extra tall per view, lockable; Space expands the active record, Shift Space expands the active cell, Esc returns ([Airtable, row height](https://support.airtable.com/docs/row-height); [keyboard shortcuts](https://support.airtable.com/docs/airtable-keyboard-shortcuts)) |
| Twenty | Open-source CRM table with "+" for fields at the column end and a "+" row | Same record table for every object ([Twenty, table views](https://twenty.com/user-guide/section/objects/table-views)) |
| Notion databases | Property headers with a menu per column | Header click opens a menu (sort, filter, hide, type), not a sort toggle; sort is explicit |
| Salesforce Lightning (avoid) | Documented keyboard grid semantics | Tab enters the grid on the first data cell, a second Tab leaves it ([SLDS inline edit source](https://cdn.jsdelivr.net/npm/@salesforce-ux/design-system@2.29.2/scss/components/data-tables/inline-edit/_index.scss)). Avoid its heavy pencil icon in every editable cell and its gridlines |
| HubSpot (avoid) | | Click-a-property-to-edit in a busy table with coloured links everywhere ([HubSpot, update a property](https://knowledge.hubspot.com/records/update-a-property-value-for-a-record)) |

### 2.3 Raya target

**Anatomy (default density).**

```
 40   208 name              112 stage   112 amount  124 close     164 next step      140 AI column
┌────┬─────────────────────┬──────────┬──────────┬────────────┬──────────────────┬──────────────┐
│ ☐  │ Name                │ Stage    │  ↓ Amount│ Close date │ Next step        │ ✦ Has budget?│ 36 header
├────┼─────────────────────┼──────────┼──────────┼────────────┼──────────────────┼──────────────┤ 1px --border
│    │ [A] Acme Corp, Pla… │ Negotia… │ $420,000 │ Dec 24    •│ Send the securi… │ Yes          │ 40 row
│    │ [L] Limon Industri… │ Proposal │$1,200,000│ Jan 9, 2027│ Re-engage Lena ✦ │ Pending      │
└────┴─────────────────────┴──────────┴──────────┴────────────┴──────────────────┴──────────────┘
  7 deals                                                    Sum $2,809,000   Avg $401K   36 footer
```

- Header 36, cells 13/20 500 `--muted-foreground`, sentence case, no type icons (the AI column alone carries `magic-star` in `--ai-fg`). Header button is a 28px pill inside the cell (radius 6, padding 0 4 0 6) so hover reads as a control, not a cell flood.
- Rows 40 (compact 32, relaxed 52 per view), cell padding x 12, one 1px `--border` between rows, no vertical lines, no row numbers. Numbers right aligned in Geist Mono 14. Name cell: 20px logo tile (radius 5) + 8 + name 14/20 500.
- Checkbox column 40: hidden at rest, visible on row hover, focus-within, once any row is selected, and on the header always.
- Sticky header (`--z-sticky`) and pinned name column on horizontal scroll with a 1px shadow edge.
- Footer 36: count left; mono aggregates right (`Sum`, `Avg` labels in Manrope 12 500, values Geist Mono). Choosing an aggregate opens a menu; no ellipsis glyph.

**States.**

| State | Treatment | Motion |
|---|---|---|
| Header rest | Muted label; sort arrow and menu trigger hidden | |
| Header hover | Pill fills `--accent`, label to `--foreground`, ghost sort arrow at 45%, menu chevron appears (overlays the label end with an `--accent` fade so the column never re-flows) | colour 100ms; opacity 100ms |
| Header pressed | Pill keeps `--accent`; arrow appears full | none (sort results never animate) |
| Sorted asc / desc | Label `--foreground`, `arrow-up` full; desc rotates it 180 | rotate 150ms `--ease` |
| Header focus visible | 2px `--ring` outline inset (`data-ring="inset"`) | none (rings never animate) |
| Column menu open | Pill `--accent`, chevron rotated 180, popover 220 below | popover 150ms enter (opacity, scale .97, 4px from the side), 100ms exit opacity |
| Row rest / hover | `--card` / `--row-hover`, checkbox appears | bg instant (PLAN 9.2); checkbox opacity 100ms |
| Row selected | `--row-selected`, checkbox filled primary with `tick` popping .6 to 1 | tick 150ms spring |
| Row focused (J, K, arrows) | 2px `--ring` bar on the row's inside left edge + `--row-hover` | instant |
| Active cell | 2px `--ring` outline inset, radius 4 | instant |
| Editing | Floating editor: the cell grows 4px on every side, `--popover`, radius 8, 2px `--ring` + `--shadow-md`, input at the cell's own metrics, `Enter` key cap at the right | opacity + scale .98 to 1, 100ms |
| Saving (> 300ms) | Value already shows the new number (optimistic); a 12px spinner at the cell's right edge, delayed 300ms | spinner fades in after 300ms |
| Saved | Cell washes `--just-changed` and fades over 1200ms; `tick` 14 in `--success-solid` pops at the right edge, fades at 1200ms; polite announcement "Amount saved". No toast for a single cell | pop 150ms spring, highlight 1200ms |
| Error | Value reverts; 2px `--destructive-solid` inset ring, `warning-2` 14 at the right with the reason as tooltip, row flashes `--destructive-soft` 1200ms; one toast "Could not save amount. Enter an amount in dollars." with Retry; `aria-invalid` | flash 1200ms |
| AI suggested (S1) | 6px `--ai-solid` dot set on the value, after its last glyph at cap height (3px gap), ringed by the cell colour; grows to 8 on hover or focus (critic pass moved it off the cell corner: at 124 wide the corner dot sat beside the next column's text); hover 300ms or `Enter` opens the AI source card | dot scale 100ms; on decision scales to 0 in 150ms |
| AI applied, unreviewed (S2) | Value in `--foreground`, 1px dotted `--ai-solid` underline (offset 4), 12px `magic-star` after it | none |
| AI column working | 6px pulsing dot + "Reading emails" 12/16 500 `--ai-fg` (real step label, never "thinking") | pulse 1.6s, the one perpetual animation |
| AI column answered | Answer chip 20h radius 6: `--ai-bg-subtle` for a value, `--secondary` for No, plain muted "Not found" | opacity + scale .94 to 1, 150ms |
| Date state | Overdue: `warning-2` + "Overdue 5d" `--destructive-soft-foreground` 500; due within 3 days: `clock` + "In 3 days" `--warning-soft-foreground`; otherwise absolute | none |
| Read only | Value `--muted-foreground`, `lock` 12 | |
| Loading | Real header, 8 rows of fixed-width bars (`--skeleton`, radius 4) at the real row height; `aria-busy` | pulse 1.6s, static under reduced motion |
| Empty and no results | `EmptyState` table-body size under the real header (PLAN 8.6) | |

**AI source card (A9).** Popover 360, built as a card shell with `data-tone="ai"`: header (magic-star tile, "Close date", chip "Suggested by Sachin", confidence word "High"), body (field diff row "Dec 24 → Jan 7, 2027" with the old value struck in `--muted-foreground`; evidence quote with a 2px `--ai-border` left rule and source line "Maya Reeves, email, Dec 3"), footer (left `sms` + "From Maya Reeves's email", right Reject ghost and Accept tonal with `tick`). Keys: `A` accept, `R` reject, `E` edit, `Esc` close and return focus to the cell. Accept: the dot scales out (150ms), the value swaps in the same frame, the cell washes `--just-changed`, toast "Close date updated on Acme Corp." with Undo (8s, countdown in mono).

**Column menu.** 220 wide, radius 12, inset 4, items 32 radius 8: Sort ascending (`arrow-up`), Sort descending (`arrow-down`), separator, Filter by {field} (`filter`, key cap F), Hide field (`eye-slash`; disabled on the name column), separator, Add AI column (`magic-star` in `--ai-fg`). Checked sort shows a trailing `tick`. Arrow keys rove, Home and End jump, Esc and Tab close and return focus to the trigger.

**Bulk bar.** Floats 16 above the table's bottom edge, centred, 44 high, radius 12, `--popover`, 1px `--border`, `--shadow-lg`; never replaces the toolbar. Content: a mixed-state checkbox (clears the selection), mono count that rolls on change, "selected"; divider; ghost sm buttons Update field (`edit-2`), Assign (`profile-2user`), Export (`export`), `more` (Delete lives here, red, with confirm); divider; "Clear" with an `Esc` key cap. Enter: opacity + translateY 8 to 0, 200ms `--ease-in`; exit 150ms `--ease-out`. Count roll 300ms, direction aware. No solid primary (the page primary stays the page's).

**Keyboard** (PLAN 9.3, scope "list"): arrows move the active cell; `J`/`K` rows; `Home`/`End` first and last column; `Enter` on the name opens the peek, on an editable cell edits, on an S1 cell opens the source card; `F2` or `E` edits; `X` selects (`Shift J/K` extends); `Space` or `O` toggles the peek; `⌘Enter` opens the full record; `.` row menu; `Esc` closes the editor, then clears selection, then blurs. In the editor `Enter` commits, `Esc` cancels, blur commits.

**ARIA.** `role="grid"`, `aria-rowcount`, `aria-multiselectable`; `aria-sort` on the `th` (not its button); header has two buttons ("Amount, sort" and "Amount column menu" with `aria-haspopup="menu"` and `aria-expanded`); rows carry `aria-selected`; one roving `tabindex="0"` cell; S1 cells get an `aria-label` that includes the suggestion ("Raya suggests Jan 7, 2027. Press Enter to review."); S2 cells say "Filled by Raya, not reviewed yet"; editor inputs are labelled "Edit Amount"; errors set `aria-invalid` and announce once. Polite live region for sort, selection counts, saves and moves.

**Copy.** "7 deals", "Sum", "Avg", "Has budget?", "Reading emails", "Not found", "Could not save amount. Enter an amount in dollars.", "Close date updated on Acme Corp.", "Hid owner." with Undo.

**Better than the benchmarks.** Linear's calm, Attio's in-place editor and Airtable's keyboard grid in one table, plus three things none of them do: in-cell save states (spinner after 300ms, saved tick, inline error with reason) instead of global toasts; AI proposals as a distinct hue with a source card that shows the quote and decides in one key; and a sort arrow that turns rather than swaps, so direction changes read as motion of one object. The column menu chevron overlays rather than reflows, so the header never jumps on hover.

---

## 3. Board column and card

### 3.1 Current Raya

- `RecordViews.jsx:328-354`: HTML5 `draggable` with `dataTransfer`; no keyboard move, no announcements, no drop animation; the browser's ghost image is the only drag feedback.
- Cards are mini forms: up to 3 label and value pairs justified left and right (`:345`), visible in `images/11.png` (Company / Amount / Close date on every card); title and the `⋯` menu compete on the first line.
- Column totals in proportional type ("$6,400,000", `images/11.png`, 05 §2.3), so totals do not align across columns; stage pills with a 0.5px border (`crm.css:28`).
- Empty column says "Drop here" at all times (`:349`).
- The Ask Raya pill floats over the board (`images/11.png`).

### 3.2 Benchmarks

| Product | What it does well | Detail |
|---|---|---|
| Linear board | Dense cards, no field labels, metadata as icons and avatars in one footer line | Cards lift slightly with shadow while dragging; other cards slide out of the way |
| Twenty kanban | Columns are stages, drag between them, fields on cards can be hidden ([Twenty, kanban views](https://twenty.com/user-guide/section/views/kanban-views)) | One record per card |
| Folk pipeline | Group by any field; moving a card updates the field on the profile and in the table; quick actions on cards ([folk, custom pipeline views](https://intercom.help/folk-app/en/articles/6044821-create-custom-pipeline-views)) | Board and table are one dataset |
| Attio kanban | Stage totals in the column header, avatars on cards | |
| Notion board | Group by status with three fixed groups (To-do, In progress, Complete) ([Notion, status property](https://www.notion.com/help/guides/status-property-gives-clarity-on-tasks)) | Simple column chrome |
| Salesforce and HubSpot (avoid) | | Field label stacks on every card, coloured column bars, totals in body text |

### 3.3 Raya target

**Column.** 1fr of the board (216 at the scene width, min 240 in product), `--surface-sunken`, radius 12, inset 4 (cards at radius 8). Header 40: `OptionBadge` stage, mono count `--muted-foreground`, spacer, compact mono total (`$1.8M`, tooltip full), ghost `add` icon button (20) that appears on column hover. Gap between cards 4.

**Card** (card shell grammar):

```
┌────────────────────────────────┐  radius 8, 1px stroke (kind)
│ [L] Limon Industries, New  ··· │  header: 20 logo, title 13/18 500 (2 lines), more 24
│     logo                       │
│ $1,200,000                     │  body: amount mono 13/20 500
│ Re-engage Lena with the fore…  │       one meta line 12/16 500 muted
├────────────────────────────────┤  footer band 36
│ (P) Jan 9, 2027      [✦] / chip│  left: owner 20 + date; right: status or ≤2 actions
└────────────────────────────────┘
```

| State | Treatment | Motion |
|---|---|---|
| Rest | `--border` stroke, `more` hidden | |
| Hover | `--border-strong` + `--shadow-sm`; `more` fades in; no lift (PLAN 4.5) | 100ms |
| Pressed | Holds hover; drag starts after 4px | |
| Focus visible | 2px `--ring` outline, offset 2 | instant |
| Selected (`X`) | `--primary` 1px stroke + 1px inset (2px total), `--row-selected` fill | 100ms |
| Lifted (pointer or `M`) | scale 1.02, `--shadow-lg`, `--border-strong`, cursor grabbing; follows the pointer | 100ms in |
| Origin and target slot | Dashed 1px `--border-strong` placeholder at the card's height; other cards slide into place (FLIP, transform only) | 150ms `--ease` |
| Column drop target | Column fill `--accent` | 100ms |
| Drop | Card settles into the slot | 200ms `--spring` |
| Just moved | `--just-changed` wash fades | 1200ms |
| Totals | Count and total roll to the new value, direction aware | 300ms |
| Needs you | `--stroke-needs`, footer right `StatusBadge` "Needs you" | |
| AI suggestion pending | Footer right `CountBadge tone="ai"` with `magic-star` | |
| AI proposed record | `--card-stroke-ai`; body line "Found by Sachin in email" in `--ai-fg`; footer left `sms` + "Dec 5", right Dismiss (ghost) and Add deal (tonal). Not draggable until added. Add cross-fades the stroke to neutral (200ms); Dismiss fades and scales to .97 (150ms) then the column closes the gap (FLIP) | as listed |
| Move failed | `--stroke-error`, footer becomes `warning-2` "Could not move" + Retry; the card is already back in its origin (optimistic rollback) | |
| Loading | Card-shaped skeleton (logo, title, amount, footer) | pulse |
| Empty column | "No deals" in a dashed 64px slot; during a drag it reads as the target | |

**Keyboard.** Roving focus: `↑`/`↓` (or `J`/`K`) within a column, `←`/`→` across columns at the same index; `Enter`/`Space` opens the record; `X` selects; `.` card menu (includes "Move to" as the non-drag path). `M` lifts: arrows move the card (each move is a FLIP on the spring), `Enter` drops, `Esc` cancels. Announcements: "Picked up Helix Data. In Discovery, position 1 of 3. Arrows move, Enter drops, Escape cancels.", "Proposal, position 2 of 3.", "Dropped in Proposal, position 2 of 3."; toast "Moved Helix Data to Proposal." with Undo.

**ARIA.** Board `role="application"` with an instruction label; columns are `section`s labelled "Proposal, 2 deals, $1,840,000"; cards are `role="button"` with `aria-roledescription="draggable card"` and a full label (name, amount, close date, "proposed by Raya").

**Better than the benchmarks.** One shell grammar for every card in the product, so a board card, an AI proposal and a chat card are recognisably the same object; the stroke tells the kind before reading. Keyboard move with spoken positions (none of Linear, Attio or Folk document this). A proposed record lives on the board as a gradient-stroked card with two footer actions, instead of a separate review queue. Totals roll, never jump.

---

## 4. Record header and key strip

### 4.1 Current Raya

- `shots/crm_deals_006RAYA00000001YDA-1440.png`: 20px title, a lone company link under it, then 12px uppercase green tabs ("OVERVIEW QUALIFICATION • 2", `styles.css:48`) louder than the title; a "1 suggestion" sparkle button and a pager in the top bar.
- No in-place rename; no follow; no key strip, so amount, stage and close date are only in the right rail list.
- `RecordHero.jsx:77` opens a `MessageModal` from the hero; actions are scattered.

### 4.2 Benchmarks

| Product | Detail |
|---|---|
| Attio record page | Big name, favicon, "highlights" strip of key attributes above tabs; name editable in place |
| Linear issue | Title is the editor (click and type, no edit mode chrome); properties in a side panel |
| Notion page | Title edits in place at the same metrics; hover shows nothing until the caret |
| Stripe customer or payment page | Amount first in large type, status badge beside it, key facts in a horizontal summary row |
| Salesforce (avoid) | Highlights panel with up to 7 fields and a button group of equal weight |

### 4.3 Raya target

Anatomy: 40 logo tile (company radius 10; deal uses `briefcase` in a `--muted` tile; person uses the circular avatar) + 12 + text column: title `text-title-lg` 24/32 600 -0.02em; meta line 13/20 `--muted-foreground` with 3px dot separators: company link (`building` 14, 500 `--foreground`), owner avatar 20 + name, "Updated 2h ago" (tooltip absolute). Actions right: `notification` follow toggle, `more`. Padding 20 16 16. Key strip below, 1px borders top and bottom, three or four cells: Amount (`text-kpi` mono, delta, 96x24 sparkline), Close date (`DateText` + relative under it), Stage (`OptionBadge` + "60% likely").

| State | Treatment | Motion |
|---|---|---|
| Title hover | `--accent` surface behind the title (padding 0 6, radius 6, offset so the text does not move) | 100ms |
| Title editing | Same box gets a 2px `--ring`; content editable at the same size and weight; `Enter` saves, `Esc` reverts, blur saves | instant |
| Saved | Header washes `--just-changed`; toast "Renamed deal." with Undo | 1200ms |
| Following | `notification` bulk in `--brand-fg`, tooltip "Following" | spring pop 300ms |
| AI updated key field | Label gets `magic-star` 12, value dotted underline, meta "Updated by Sachin" in `--ai-fg` | |
| Loading | Known title rendered (the opener knows it), skeleton meta and strip | pulse |

Keyboard: the title is focusable (`role="textbox"`, "Deal name, press Enter to edit"); `]` toggles the rail, `J`/`K` next and previous record from the list context.

Better: the title, not a pencil, is the editor, and the hover surface is pre-sized so entering edit mode moves nothing. Amount, date and stage get a strip with trend and delta, so the record opens on the answer to "how is this deal doing", not on a form.

---

## 5. Key-value list

### 5.1 Current Raya

- Same capture: "Raya suggests" caption under six of eight properties and "You only" under the others, so every row is two lines and the signal is lost; a history clock icon on every row (`HistoryButton`, `RecordViews.jsx:467`); label column wraps ("Sourced by event").
- `ProvMark` (`RecordViews.jsx:534-585`) uses `spark`, `lock` and `upload` glyphs in brand green (`crm.css:215-217`) with a 32px hit area that offsets the value.

### 5.2 Benchmarks

| Product | Detail |
|---|---|
| Linear properties panel | Label left in muted text, value right, the whole row is the control; empty values say what to add |
| Attio record attributes | Hover reveals the editor affordance; per-attribute history on demand, not inline |
| Stripe details lists | Label column fixed width, values in tabular figures, copy buttons on IDs that flip to a check |
| Notion properties | Empty property shows "Empty" in muted text, click edits in place |
| HubSpot (avoid) | Labels above values in a long vertical form, pencil on every row |

### 5.3 Raya target

Rows: grid `112px 1fr` (72 in the 320 rail), min height 36, padding 2 8, radius 8, label 13/18 `--muted-foreground`, value 14/20.

| State | Treatment | Motion |
|---|---|---|
| Rest | Plain value | |
| Hover | Row `--row-hover`; `edit-2` 12 fades in at the right | 100ms |
| Focus visible | 2px `--ring` inset | |
| Editing | Value becomes a 32px input, radius 6, 2px `--ring`; `Enter` saves, `Esc` cancels | 100ms scale .98 to 1 |
| Saved | Row washes `--just-changed` | 1200ms |
| Error | Input ring `--destructive-solid`; under it `warning-2` + "Enter a date like Jan 7, 2027" 12/16 500 `--destructive-soft-foreground`; focus stays | |
| Empty | `add` 14 + "Add next step" muted | |
| Locked by you | Value muted, `lock` 12, "Set by you" | |
| AI proposed (S1) | Current value stays; under it a chip row (`--ai-bg-subtle`, radius 8): `magic-star`, "Suggested **Jan 7, 2027**", Reject (`add` at 45) and Accept (`tick`) 24px icon buttons (WCAG 2.2 target size; two adjacent 20px targets failed 2.5.8) with tooltips "Reject R" and "Accept A" | decision: chip fades 150ms, row washes |
| AI applied, unreviewed (S2) | Dotted underline + mark; on hover "Looks right" ghost button clears it | |
| AI confirmed (S3) | Plain forever; provenance in History and the source card | |
| Copyable | `copy` on hover; click flips to `tick` for 1500ms and announces "Copied" | cross-fade + spring |
| Read only | Muted, no hover fill | |

Keyboard: rows are a roving list (`↑`/`↓`), `Enter` edits, `⌘C` copies a copyable value, `A`/`R` decide an S1 row. ARIA: rows are focusable with the label and value in their accessible name; inputs labelled by the key; errors linked with `aria-describedby`.

Better: one provenance treatment per value state instead of a caption on every row, so the eye lands only on values that need a decision; history moves to the source card and History tab.

---

## 6. Status badge family

### 6.1 Current Raya

- `StateDot` (`Face.jsx:163-166`) is a dot whose meaning is only in a tooltip and `aria-label`; on Agents (`shots/agents-1440.png`) state is a coloured dot on a 96px avatar with no word.
- `FieldValue` assigns tones by regex on the label text (`CrmField.jsx:15`: "won|champion|tier 1" green), so meaning depends on spelling.
- Pills with a 0.5px border (`crm.css:28-29`) render white on dark (05 §2.3).
- Working dot uses brand green (`theme.css:174`), so Working and Ready look alike.
- At least eight ad-hoc chip classes (PLAN 8.2 row "StatusBadge": `CHIP_OF`, `read-chip`, `approval-feed-status`, `kb-status`, `plugin-catalog-state`, `.crm-field-pill.tone-*`).

### 6.2 Benchmarks

| Product | Detail |
|---|---|
| Stripe | Badge types neutral, info, positive, negative, warning, urgent, used consistently across payments ([Stripe Apps, Badge](https://edge-docs.stripe.com/stripe-apps/components/badge)); soft fill, short words ("Succeeded", "Refunded") |
| Linear | Status is an icon shape that fills as work progresses (empty circle, half, check), plus the word in menus; no colour-only meaning |
| Notion | Status groups fixed to To-do, In progress, Complete; options inside each group ([Notion, status property](https://www.notion.com/help/guides/status-property-gives-clarity-on-tasks)) |
| GitHub Primer | Label vs state label: state is a pill with an icon and word, labels are free-coloured tags |
| Salesforce and HubSpot (avoid) | Saturated filled pills for every picklist value |

### 6.3 Raya target

Four shapes, four meanings, never mixed:

| Component | Shape | Use | States |
|---|---|---|---|
| `StatusBadge` | 20h pill, radius full, 1px `--border`, padding 0 8 0 7, a 10px mark + 12/16 500 word. The mark is a 6px dot while the thing is live (Ready, Working) and a 10px glyph disc once it is blocked or terminal (Needs you `!`, Done tick, Paused bars, Failed x, the same bold glyphs as the agent face badge), so Ready and Done never differ by hue alone. On change the dot shrinks to .4 and fades while the disc pops from scale .6 and rotate -30 on the spring (150ms) | Live state of an agent, job, run, connector | Ready (`--state-ready`), Working (`--state-working`, dot pulses 1.6s), Needs you (`--warning-soft` fill, `--warning-line` border, `--warning-soft-foreground` word), Done, Paused (`--state-paused`), Failed (`--destructive-soft` fill) |
| `Badge` | 20h, radius 6, glyph 12 + word | Outcome of a thing | success `tick-circle` "Sent", warning `warning-2` "Held", error `close-circle` "Bounced", info `info-circle` "Draft", ai `magic-star` "Made by Raya", neutral `clock` "Scheduled" |
| `OptionBadge` | 20h, radius 6, soft hue fill (`--chart-n` at `--opt-mix` over the card), `--foreground` text, no dot | A field value (stage, source, tier) | One hue per option from the chart set, chosen in Settings, never by regex; Won uses success soft with `tick`, Lost uses secondary with the `add`-as-x glyph |
| `CountBadge` | 18h, min 18, radius 6, Geist Mono 12 500 | A number | neutral, attention (warning soft), ai (ai soft), solid (primary, nav only), bare |
| `StatusDot` | 6px dot + visible word | Dense lists only | same state tokens |

Motion: a state change cross-fades the dot colour (150ms) and rolls the word (300ms, `--roll`); only Working moves at rest. Reduced motion: fades only, no pulse.

ARIA: the word is the label; a dot alone is never shipped without visible text (P7). `StatusBadge` in a live context sits in a polite region.

Better: Stripe's discipline (few types, short words) plus Linear's "shape carries meaning" applied to four shapes so a stage can never be mistaken for a state. Colours come from the palette by role, so the dark theme is tuned rather than inverted.

---

## 7. Tags and chips

### 7.1 Current Raya

- `Pill` and `PillPicker` (`ui.jsx:348-370`) and `AiChip` (`RecordViews.jsx:587-590`: Yes green, No grey) are separate shapes; provenance is an icon button, not a chip.
- The chat prototype shows "Suggested by Sachin" in a violet chip (`images/15.png`, `17.png`), an Untitled UI purple (PALETTE §2).
- Filter chips on Deals do not exist as chips; filters live in a sheet (`RecordViews.jsx:122`).

### 7.2 Benchmarks

| Product | Detail |
|---|---|
| Linear | Filter chips are segmented (field, operator, value, remove) and each part opens its own menu |
| Attio | Tags as soft rectangles with a remove x on hover; multi-select chips stay one line with "+N" |
| Notion | Multi-select tags with random colours (help: colours are randomly assigned) ([Notion, database properties](https://notion.com/help/database-properties)) |
| Material 3 | Filter chip shows a leading check when selected; input chip has a trailing remove |
| Folk | Source of each enriched fact shown as a small source mark |

### 7.3 Raya target

Base: 24h (28 on touch), radius 6, padding 0 8, gap 4, 12/16 500, icon 14.

| Variant | Look | States and motion |
|---|---|---|
| Tag (removable) | `--secondary` fill, `--secondary-foreground`; remove is an 18px target with `add` rotated 45 | Hover fill `--chip-hover` (100ms); remove hover rotates the x to 135 and tints its 18px square (150ms); pressed scale .98; focus 2px ring; disabled `--muted` with `--foreground-subtle`; remove: opacity 0 + scale .92 (100ms) then siblings close the gap by FLIP (150ms); add: scale .92 to 1 + fade (150ms) |
| Toggle chip | Outline (`--card`, `--border-strong`); on: `--brand-soft`, `--brand-line`, `--brand-fg` | Leading `add` turns into `tick`: outgoing rotates 45 and scales to .6, incoming springs from -45 (150ms); `aria-pressed` |
| AI provenance | `--ai-bg-subtle`, `--ai-fg`, `magic-star` 12; never removable | Hover `--ai-bg-subtle-hover`; click or `Enter` opens the AI source card |
| Source | Outline, 16 logo tile + "Email · Dec 3" muted | Hover border `--border-strong`, text `--foreground`; opens the source as level 2 |
| Overflow | "+3" neutral chip, tooltip lists the rest | |

Keyboard (in `TagInput` and the active filter bar): `←`/`→` move between chips, `Backspace`/`Delete` remove the focused chip and focus the next, `Backspace` in an empty input removes the last; `Enter` adds. Remove buttons are labelled "Remove Enterprise"; the live region says "Removed Enterprise".

Better: the remove x is the add glyph turned, so add and remove are one object; toggle chips morph their own icon instead of inserting a check that shifts the label; AI and source chips are the same shape as tags, so provenance reads as data, not decoration.

---

## 8. Avatar and agent face

### 8.1 Current Raya

- `Avatar` (`ui.jsx:254-257`): one initial, six tones by hash.
- `Face.jsx`: illustrated faces in 11 sizes (`teammate-faces.css:15-25`) with a presence dot whose colour is the only state signal; `shots/agents-1440.png` shows 96px quilt patterns with a green, amber or empty dot and no word.
- Faces and people are both circles, so a stack of AI teammates and humans (`FaceStack`, `Face.jsx:175`) reads as one kind.

### 8.2 Benchmarks

| Product | Detail |
|---|---|
| Linear | Agents and integrations use a distinct square app icon, people are circles |
| Slack | Presence dot with a cut-out ring; away is hollow, not just a colour |
| GitHub | Bots get a "bot" label and square-ish avatars |
| Attio | Avatars stacked with a ring of the surface colour, "+N" count |
| Claude and ChatGPT | The assistant mark is static; activity is shown as text and steps, not an animated face |

### 8.3 Raya target

- **People:** circle, sizes 20, 24, 32, 40, 48; one initial below 32, two from 32; tone from six chart hues at `--av-mix`, ink mixed 55% toward `--foreground` (4.95:1 or more in both themes). Image fades in over the initials (150ms) once decoded.
- **Agents:** squircle (radius 30%), tinted tile at `--face-mix`, a geometric face (two eyes, one mouth line) in `--face-ink`. Same sizes.
- **State badge:** 12px (10 at 20 and 24, 14 at 48) at the bottom right, 2px cut-out ring in the surface colour, plus the face's expression:

| State | Badge | Glyph (bold, 8px) | Expression |
|---|---|---|---|
| Ready | 8px `--state-ready` dot | none | neutral smile |
| Working | `--card` disc with a pulsing 6px `--state-working` dot | none | eyes shift right (looking at its work), mouth flat |
| Needs you | `--state-needs-you` | `!` | neutral |
| Done | `--state-done` | `tick` | eyes closed in arcs, wider smile |
| Paused | `--state-paused`; tile drops to 55% opacity | `pause` | eyes closed as lines |
| Failed | `--state-failed` | `x` | small frown |

State changes cross-fade the expression (150ms) and pop the glyph from scale .6 and rotate -30 on the spring (150ms). Only Working pulses. The tooltip and accessible name always carry the word ("Sachin, working"). **Run toggle (critic pass):** a 28px button with icon and word beside the face, four states. Running: outline, `pause` + "Pause". Pausing: the icon morphs into a 14px spinner, word rolls to "Pausing", `aria-busy`, clicks ignored, the face keeps working, the badge word reads "Pausing" (the agent finishes its current step first; specimen holds it 900ms). Paused: tonal brand fill with `--brand-line`, `play` in `--brand-fg` + "Resume", face and badge Paused. Resuming mirrors Pausing. Icon morph: outgoing rotates -90 and scales to .6 while fading (100ms exit), incoming rotates in from 90 on the spring (150ms); spinner scales .6 to 1. Word rolls 300ms (down when pausing, up when resuming). Reduced motion: opacity only, static spinner. Live region: "Pausing Sachin after the current step", then "Sachin paused".

- **Stack:** overlap 6, 2px surface ring, max 4 then "+N" mono chip; the first item sits on top (z-order descending), so each face's state badge at its bottom right stays visible over its neighbour; hover or focus spreads overlap to 2 (150ms) so each face becomes hoverable.

Better: shape separates human from AI at a glance (Linear does this for integrations, not for teammates); state is triple-encoded (glyph, expression, word) so it survives colour blindness and small sizes; motion is reserved for the one state that is actually doing something.

---

## 9. Counts and deltas

### 9.1 Current Raya

- `tabular-nums` in only 21 rules (05 §2.2); counts in proportional type; no delta component; `.kpis` and record hero numbers vary per page (PLAN 8.2 `KpiStrip`); the sidebar count is a solid green pill (`images/1.png`, "15").

### 9.2 Benchmarks

| Product | Detail |
|---|---|
| Stripe dashboard | Big tabular numbers, small delta with an arrow and percentage, period comparison text ("vs last month") |
| Linear insights | Counts in mono-like tabular digits, deltas muted unless notable |
| Robinhood and Apple Stocks | Digit rolls on value change, direction-aware |
| Vercel analytics | Delta tone tied to meaning (latency down is good) |

### 9.3 Raya target

- `Num` / `Money`: Geist Mono, tabular, slashed zero, -0.01em.
- `Delta`: 20h, radius 6, padding 0 6 0 4, mono 12 500, icon 12 at stroke 2: `trend-up`, `trend-down` or `minus`, sign as "+" or the true minus. Tone by meaning via `goodWhen="up|down"`: good `--success-soft` / `-foreground`, bad `--destructive-soft` / `-foreground`, flat `--secondary`. `plain` variant (no fill) inside tables. Accessible name "Up 18 percent, last 8 weeks".
- `CountBadge` as in section 6.
- `KpiTile`: label 12 meta, value `text-kpi` 24/32 mono, a row with delta, comparison ("vs Nov") and an 88x24 sparkline. Max 4 per strip, dividers between.
- **Roll:** in-session changes only. Old value moves out and fades (translate `--roll`), new value enters from the direction of change, 300ms `--ease`. Reduced motion: 150ms fade. Never on first paint.

Better: the tone follows meaning, not direction (Stripe and Vercel do this for some metrics, Raya does it as a prop on every delta), and rolls are reserved for real changes so numbers never perform.

---

## 10. Money and date formatting

### 10.1 Current Raya

- Two date formats: `crm.js:186` uses en-US ("Dec 24, 2026"), `time.js:31` en-GB ("24 Dec 2026"); both appear on the deal page.
- `locale.js:28-31` `fmtMoneyShort` and `ui.jsx:582` alias `money`; board totals show full precision in proportional type (`images/11.png` "$6,400,000").
- Table dates truncate ("Dec 24, 20...", `pipeline_layout_table-1440.png`).

### 10.2 Benchmarks

Stripe (full precision with currency in tables, compact in charts, every amount tabular); Linear (relative dates for recency, absolute in tooltips); Attio (dates without year in the current year); Notion (date formats as a property setting).

### 10.3 Raya target (one `lib/format.ts`)

| Case | Output | Rule |
|---|---|---|
| Money in a table or field | `$420,000` | Full precision, mono, right aligned |
| Money compact | `$1.8M`, `$305K`, `$401.3K` | Board totals, KPI, chips; tooltip has the full value; one decimal under 100 of the unit |
| Under 1K | `$640` | Never compacted |
| Cents | `$49.50` | Unit prices and invoices only |
| Negative | `−$3,400` | True minus U+2212; colour stays `--foreground` unless the meaning is a loss |
| Range | `$120K to $140K` | The word "to" |
| Other currency | `€12,000 EUR` | Code only when a view mixes currencies |
| Unknown | blank in a table, "Add" in a field | Never `$0` for unknown |
| Date this year | `Dec 24` | Year dropped |
| Date other year | `Jan 9, 2027` | |
| Due within 3 days | `clock` + "In 3 days" (warning tone) | Relative, word carries state |
| Overdue | `warning-2` + "Overdue 5d" (destructive tone) | |
| Relative past | "2h ago", "Yesterday" | Tooltip "Wed, Dec 24, 2026, 4:00 PM" |
| Clock, duration | `4:00 PM`, `5m 42s` | Mono |

Date columns are 124 wide and never truncate because the formatter is short by design. The specimen has a live playground for both formatters.

---

## 11. Sparkline

### 11.1 Current Raya

None. `ReplyBar.jsx:50` draws a decorative polyline in a file thumbnail; `Charts.jsx` has full charts only.

### 11.2 Benchmarks

Stripe (inline trend in KPI cards, end point emphasised), Linear insights (no axes in small multiples), Apple Stocks (scrub to read a point), Tufte's original sparkline (word-sized, end value marked).

### 11.3 Raya target

- Sizes: 64x20 in table cells, 96x24 in the key strip, 120x32 in KPI tiles. Line 1.5 `--chart-1` (series colour; `neutral` variant `--foreground-subtle` for non-money series), area under at 12%, end dot r 2.5 with a 2px surface ring. No axes, no labels.
- States: rising, falling, flat (midline, no area), partial (dashed bridge across missing points in `--foreground-subtle`), loading (dashed baseline pulsing), empty (dashed baseline + "No data yet").
- Interaction: hover or focus shows a 1px `--border-strong` hairline and a hollow point, with a tooltip in the inverse surface ("Week 5 $19K", label in Manrope, value in mono). Focused, `←`/`→` step points, `Home`/`End` jump. Data refresh cross-fades the new path (200ms). No draw-in on load.
- ARIA: `role="img"` with a summary ("Amount, last 8 weeks, up 91 percent"); the exact numbers are in the record's data, not only in the picture.
- Sentiment never colours the line (a red line for a falling cost would lie); the `Delta` beside it carries tone.

Better: scrubbable and keyboard-readable at word size, honest gaps instead of interpolated lines, and one colour rule.

---

## 12. Scene in the specimen

The scene is a Deals workspace: page header with one primary ("New deal"), view pills with counts, removable filter chips, the data table, a 4-column pipeline board, and a record panel (record header, key strip with sparkline and delta, properties list, and "Raya suggests" with the agent's sentence above an AI card). Table, board and record share one dataset: editing an amount in the table updates the board total (roll) and the record; dragging a card changes the stage badge in the table; accepting Raya's suggestion in the table popover or the record card updates all three with Undo.

Verified by script in headless Chrome (light and dark): sort cycles with the arrow rotating; selecting two rows brings up the bulk bar with the count; hovering the S1 cell opens the AI source card after 300ms; the column menu opens with the chevron turned; an invalid amount shows the inline error, red flash and a Retry toast; a pointer drag lifts the card, shows the dashed slot, settles on the spring, rolls the Discovery and Proposal totals and raises "Moved Helix Data to Proposal." with Undo; no console errors.

---

## 13. Hand-off rules for the build

1. `StatusBadge`, `Badge`, `OptionBadge`, `CountBadge`, `Chip`, `Avatar`, `AgentFace`, `Delta`, `Sparkline` live in `components/patterns/` (PLAN 8.2) and read only tier 2 and 3 tokens; the specimen's component tokens move to `tokens/components.css`.
2. `DataTable` keeps the inline-edit model of `RecordTable.jsx:78-88` but replaces the per-cell toast with the in-cell save states above; the floating `BulkActionBar` replaces `DataTable.jsx:84-90` and `RecordViews.jsx:209-224`.
3. `Board` moves to dnd-kit with `M` bound to the keyboard sensor (PLAN 9.3); the FLIP and settle timings above are the acceptance criteria.
4. Option colours come from the field definition (Settings > Data model), never from `CrmField.jsx:15`'s regex.
5. One formatter module (`lib/format.ts`) replaces `crm.js:179-187`, `time.js:28-112` date helpers and `locale.js:28-31`; the date column width is fixed at 124.
6. Tests to add: contrast of every component token pair in both themes (G1), "no colour-only state" (every `StatusDot` has a sibling word), reduced-motion snapshot (no transform transitions), keyboard script for table and board (arrow, J/K, X, Enter, M move, Esc).

---

## 14. Sources

- Linear, How we redesigned the Linear UI: https://linear.app/blog/how-we-redesigned-the-linear-ui
- Linear changelog, UI refresh (Mar 2026): https://linear.app/changelog/2026-03-12-ui-refresh
- Attio, Create and manage table views: https://attio.com/help/reference/managing-your-data/views/create-and-manage-table-views.md
- Airtable, Row height: https://support.airtable.com/docs/row-height
- Airtable, Keyboard shortcuts: https://support.airtable.com/docs/airtable-keyboard-shortcuts
- Twenty, Table views: https://twenty.com/user-guide/section/objects/table-views
- Twenty, Kanban views: https://twenty.com/user-guide/section/views/kanban-views
- folk, Create custom pipeline views: https://intercom.help/folk-app/en/articles/6044821-create-custom-pipeline-views
- Notion, The status property: https://www.notion.com/help/guides/status-property-gives-clarity-on-tasks
- Notion, Database properties: https://notion.com/help/database-properties
- Stripe Apps, Badge and Table components: https://edge-docs.stripe.com/stripe-apps/components/badge, https://edge-docs.stripe.com/stripe-apps/components/table
- Salesforce Lightning Design System, inline edit data table source (keyboard notes): https://cdn.jsdelivr.net/npm/@salesforce-ux/design-system@2.29.2/scss/components/data-tables/inline-edit/_index.scss
- HubSpot, Update a property value for a record: https://knowledge.hubspot.com/records/update-a-property-value-for-a-record

Product details not covered by a linked document (Linear hover-revealed checkboxes and floating selection bar, Attio's floating cell editor, Stripe's delta styling, Slack's cut-out presence ring, digit rolls in Robinhood and Apple Stocks) are from direct use of those products and should be re-checked against the live apps before being quoted externally.

---

## 15. Critic

Pass by the cluster critic, 7 Dec 2026. Method: read this spec, the brief, `chat/v2/02-card-shell-reference.md` (it landed after the first pass) and the C4 critic's shell ruling; captured every section at 1440 in both themes and 2x crops of the cards, faces, badges and scene; drove the live interactions headlessly with puppeteer-core and the system Chrome (script kept outside the repo): record card Accept, 8 second countdown, settle and auto-collapse, re-expand, `⌘Z` Undo, `R` reject, Bring back, table hover popover, run toggle through Pausing to Paused, live StatusBadge stepping. Run in light, dark and `?motion=reduce`; zero console errors or warnings before and after the fixes. Contrast computed with the WCAG formula from the token values.

New screenshots: `shots/c5-data-critic-light.png`, `shots/c5-data-critic-dark.png` (1440x2200, same command pattern as the first pass), and 2x crops `shots/c5-data-critic-aicard-{light,dark}.png` (every AI card state), `c5-data-critic-faces-{light,dark}.png` (run toggle states, stack), `c5-data-critic-status-{light,dark}.png` (StatusBadge marks).

Severity: S1 breaks a brief rule outright or blocks use; S2 visibly below the bar, a state missing or indistinguishable, or a card rule broken; S3 polish.

### Findings and changes

| # | Sev | Component | Finding | Change |
|---|---|---|---|---|
| 1 | S1 | AI card, committed state (card rule 4) | Accept and Reject faded the whole card out and replaced it with nothing; the only Undo was a toast. The brief's footer rule ("Applied 2 fields" with the Undo countdown, left) and chat v2 §9.4 (the card stays as its own receipt) had no implementation, and there was no declined state | The card now has pending, applied (Undo window with an 8s mono countdown that rolls down, `⌘Z`, focus moves to Undo), applied and settled (Undo exits, card collapses to its header with the Applied chip), declined (header + "Not applied. Nothing changed." + Bring back) and collapsed. Undo and Bring back restore the AI frame and return focus to Accept. Static state grid added under §3 of the specimen; spec §1.4 has the state table |
| 2 | S2 | Card shell, AI stroke | `--ai-stroke` was a 135deg full-perimeter gradient: a pink box all round, louder than any other edge (a glowing frame in dark), and it diverged from chat v2 R1/R2 and from C4, which already moved to the vertical frame | Replaced by `--card-stroke-ai` and `--card-band-ai`, the same values C4 ships, so the two clusters render one shell. Accepting cross-fades frame and band to neutral (200ms opacity), Undo fades them back |
| 3 | S2 | Card shell, header (card rule 2) | Domain tile was `magic-star` in AI colours (AI as the object, against R3); provenance and confidence were two separate tinted chips beside the title; there was no collapse control at all | Neutral 28px tile with `calendar`; title over a subtitle line holding the record name and the provenance tag (K4); one status chip (Needs you, Applied, Not applied); confidence moved to the evidence citation as a word; collapse tile with `arrow-up-2` rotating 180, body fading 4px on collapse and expand (R11) |
| 4 | S2 | Card footer CTAs | Tonal Accept and Add deal were a borderless wash that lost its edge on the AI band and in dark | Inset 1px `--brand-line`, weight 600 (R5). Still never a solid primary |
| 5 | S2 | Table, S1 AI mark | The dot sat at the cell's top right corner; with a short date in a 124 column it floated about 60px from "Dec 24", next to the following column's text, so ownership was ambiguous in the live scene | The dot is placed on the value, after its last glyph at cap height; hover growth and the scale-out on decision unchanged |
| 6 | S2 | StatusBadge | Ready and Done were the same green dot; Ready, Done and Paused differed only by hue. The user asked for icon state representation; the agent face already had glyphs, the badge did not | A 10px mark: dot while live (Ready, Working pulse), glyph disc once blocked or terminal (`!`, tick, bars, x, the face badge's glyphs). Transition: dot shrinks and fades, disc pops from .6 and -30deg on the spring (150ms); the live badge demonstrates it |
| 7 | S2 | Run toggle (pause and play) | An icon-only 32px outlined square; Iconsax `pause` in a box read as a two-column layout icon, the action had no word, and pausing was instant although an agent finishes its current step first, so there was no pending state | Icon + word button with four states: Pause (outline), Pausing (spinner, `aria-busy`, ignores clicks), Resume (tonal brand, `play` in brand), Resuming. Icon morph on the spring, word roll, face and badge follow; all four plus hover rendered statically |
| 8 | S2 | Agent and avatar stack | Later items sat on top, so each face's state badge (bottom right) was hidden under its neighbour; state disappeared in the one place several agents show together | First item on top (descending z-order); badges stay visible; spread on hover unchanged |
| 9 | S2 | Key-value, S1 decision buttons | Reject and Accept were adjacent 20px targets, failing WCAG 2.2 2.5.8 (the 24px circles overlap); they also lacked accessible names | 24px icon buttons with `aria-label` |
| 10 | S2 | Scene layout (found after fix 3) | The richer header widened the record column's min-content and pushed the panel past the scene edge | Grid track `minmax(0,1fr)`; the record name in the subtitle truncates, the provenance tag never does |
| 11 | S3 | KPI tile | "vs Nov" floated alone in the middle of the row (space-between across three items) | Delta and comparison grouped; sparkline stays right |
| 12 | S3 | Sparkline refresh | The Refresh button gave no feedback beyond the path crossfade | `refresh` turns once (300ms, transform only; none under reduced motion) |
| 13 | S3 | Faces at 20px | At 20 the 10px badge covers most of the mouth, so expression adds little there; the word and badge still carry state | Not changed. Option: drop expression below 24 and keep badge only |
| 14 | S3 | Header cell state grid | Long state labels ("Sorted descending", "AI column working, then answered") wrap or truncate, so demos sit at uneven heights | Not changed; specimen chrome only |
| 15 | S3 | Motion contract | Hover fills animate `background-color` and `border-color` at 100ms. Same open question C4 raised: PLAN should state colour on hover is not motion, or every fill moves to an opacity state layer | Left for the cross-cluster ruling |

### What held up

- Table: sort arrow turning instead of swapping, the chevron that overlays rather than reflows, in-cell saving, saved and error states, and the floating bulk bar with a rolling count all work as specified and read better than Linear or Attio's equivalents.
- Board: pointer and `M` keyboard moves with FLIP, spring settle, rolling totals and spoken positions; the AI-proposed record with Dismiss and Add deal in its footer follows the shell grammar.
- Contrast passes in both modes for every pair checked. Lowest text pairs: `--foreground-subtle` on card 4.50 (light), `--warning-soft-foreground` on `--warning-soft` 5.57; UI: `--stroke-error` 3.37 (dark), `--state-needs-you` glyph disc 3.75 (light). `--brand-line` on the tonal CTA is decorative (1.24 / 1.85); the button is identified by its 5.82 / 9.84 label.
- No em dashes, sentence case throughout, no shimmer; the only perpetual motion is the Working pulse and spinners, all static under reduced motion.


## Rules pass

Card anatomy follows the [workshop grammar](README.md) and the latest designer feedback. [Round 4](../HANDOFF/feedback-cards-round4/FEEDBACK.md) · [Round 5](../HANDOFF/feedback-round5/FEEDBACK.md)

- Open stages follow five green steps. Closed won, closed lost and on hold use the success, muted error and neutral tones. The label accompanies the tone.
- People avatars use eight tints based on normalized name; named examples render initials at 16, 20, 24, 32 and 40px. The unknown-person case uses a user glyph.

The [component review](qa/REVIEW.md) records the current screenshot set and verification coverage.
