# C2. Inputs and forms

Owner: component workshop, cluster C2. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: spec plus live specimen. Nothing under `src/`, `tests/` or `package.json` changed.

Live specimen: `specimens/c2-inputs.html` (open it, `?theme=light|dark`, `?motion=reduce`). Screenshots: `shots/c2-inputs-light.png`, `shots/c2-inputs-dark.png` (first pass), `shots/c2-inputs-critic-light.png`, `shots/c2-inputs-critic-dark.png` (after the critic pass, full page). The critic's findings and changes are in §22.

This file is the source of truth for every field primitive (text, textarea, search, select, combobox, multi-select, date, number, checkbox, radio, switch, slider, inline edit cell) and for the field chrome around them (label, markers, help, messages, form rows, sections, the unsaved state). The chat v2 workflow adopts these for any field it renders: the composer's own input stays theirs, but its chips, select ("Agent"), and any inline editor inside a card come from here.

## 0. What changed and why it is better

The user's verdict on the current controls was "mediocre". The five root causes, and the one move that answers each:

| Root cause in today's Raya | Evidence | The move |
|---|---|---|
| Every field is a 12px-radius grey pill that looks like a button | `src/styles/system.css:35-37` (`border-radius: var(--radius-12)`, `background: var(--bg-subtle)`), `system.css:472`; `images/9.png` search box reads as a disabled chip next to outline buttons | 8px radius, field background is the surface itself (white in light, sunken espresso in dark), a hairline box whose **bottom edge** carries the 3:1 contrast. It reads as a place to type, never as a button |
| Focus is a 15-selector `!important` list, and it is a different colour on every surface | `src/styles/controls.css:118-129`, `system.css:43-44`, `system.css:363` | One rule: the ring hugs the box (1px border plus 1px shadow, 2px total at 3:1), with a decorative 3px halo. Never animated, never a second outline |
| State lives in colour only, and icons are scattered | Error is a red border plus a red 3px glow (`system.css:48`); success has no treatment; AI-filled values look like typed values | One 16px trailing **state slot** per control. Busy, ok, warn, bad and AI share it, so the field width never changes and every state has a glyph and a word |
| Native widgets leak in | `type="date"` in `Outputs.jsx:367`, `Crm.jsx:303`, `DealWork.jsx:39`, `DealWork.jsx:130`, `Loop.jsx:69`; `type="number"` in `Sending.jsx:235`, `Sequences.jsx:135`, `Loop.jsx:68`, `CrmSettings.jsx:305`; `type="time"` in `Preferences.jsx:73`; radio via `accent-color` (`system.css:53`) | Every control is drawn on tokens and behaves the same in both themes and on every OS |
| Motion is ad hoc: `.12s`, `.15s`, `left` transitions | `controls.css:12` (switch thumb animates `left`), `system.css:365` (chevron `.12s`), `controls.css:96` (`.12s` checkbox) | Only `transform` and `opacity`, only the four duration tokens, a spring for things that land, a reduced-motion twin for each |

What makes it better than the benchmarks, not equal to them (each component section repeats its own version of this):

1. **One state slot.** Radix, shadcn and Geist put icons where the author places them; Raya reserves exactly one 16px trailing slot and crossfades inside it. Loading to success is a morph in place, not a layout change.
2. **Contrast without weight.** Linear and Vercel fields use sub-3:1 hairlines (they fail WCAG 1.4.11 if the border is the only cue). Raya's bottom edge is 3.25:1 light and 3.29:1 dark while the other three sides stay a calm hairline, so the field passes and still looks light.
3. **AI provenance at field level.** No benchmark marks a value that a model typed. Raya has three: the dotted berry underline plus 14px `magic-star` in the slot (S2, applied, unreviewed), the suggestion chip under the field with Accept and Reject (S1), and the AI-owned input ring for inputs that talk to Raya.
4. **Undoable by default.** Discrete controls save on change with an Undo toast (`⌘Z`), text collects into the card footer save bar. Nothing is disabled at rest (house rule H3).
5. **Words first for dates and money.** "next fri", "jan 7", "1.2m" are first-class input, with the parsed value shown before commit.

## 1. Inputs used

- `docs/frontend-foundation/PLAN.md` §2, §2.1 (H1 to H4), §4.2 to §4.6, §8.1, §8.5, §8.6, §9.1 to §9.5, §7.G.
- `audit/05-foundations-components.md` §4.6 radius, §4.10 density, §4.11 component tokens; `audit/06-interaction-motion.md` §4.3 per-component motion, §4.4 loading rules, §4.8 snappy rules.
- Use [palette v4.2.1](../color/palette.css) and the [shared workshop aliases](specimens/shared/raya-system.css).
- User screenshots `images/1.png` to `18.png`, route captures `shots/*.png` (notably `settings_profile-1440.png`, `extra-settings_notifications-1440.png`, `crm_deals_006RAYA00000001YDA-1440.png`).
- Source CardShell: `Pm-Doctor-Portal-copilot-only/src/components/dr-copilot/cards/CardShell.jsx`.
- `chat/v2/02-card-shell-reference.md` (landed after the first pass; the critic pass aligned the scene cards to its §9 Raya rules R1 to R13). `chat/v2/03-spec.md` still does not exist; re-check §17 when it lands.

## 2. Shared foundations for this cluster

### 2.1 Tokens (component tier, on top of PALETTE semantic tokens)

| Token | Use |
|---|---|
| `--field-bg`, `--field-line`, `--field-edge` | Field surface, hairline and visible bottom edge. |
| `--field-line-hover`, `--field-disabled`, `--control-line` | Hover, disabled and choice controls. |
| `--ring`, `--ai-ring`, `--destructive-border` | Focus, AI focus and error. |
| `--destructive-soft-foreground`, `--warning-soft-foreground`, `--success-soft-foreground` | Semantic messages. |
| `--switch-off`, `--thumb`, `--slider-track`, `--slider-fill` | Switch and slider surfaces. |
| `--toast-destructive-icon` | Error glyph on an inverse tooltip. |
| `--icon-tile`, `--ai-gradient` | Borderless identity tile and faded AI stroke. |

Placeholder text is `--muted-foreground` (6.54:1 light, 9.81:1 dark on the field), never `--foreground-subtle` (that is for disabled only).

### 2.2 Geometry (4px grid)

| Thing | Value |
|---|---|
| Control height | 32 (md, default), 28 (sm, dense rows and toolbars at compact), 36 (lg, focus pages). Touch: visible size unchanged, hit area to 44 via `::after` |
| Radius | 8 on fields, selects, editors; 6 on chips and day cells' inner rings; 4 on checkbox and kbd; 10 on radio cards; 12 on popovers and cards; full on switch and slider track |
| Inline padding | 12 text start; 10 when a 16px leading icon sits at 10 (icon to text 8); 6 on search's trailing side so the 20px kbd and clear button sit 6 from the edge |
| Label to control | 8. Control to message | 4 (row gap 8 with the message pulled up 4) |
| Field to field | 16 stacked; 12 between columns of a two-up row; 24 between groups |
| State slot | 16 x 16, trailing, 8 from the text |
| Popover | 4 inset, items 32 high radius 8 (concentric with 12), 6 below the trigger |

Typography: input text `text-body` 14/20 400; label `text-ui` 13/20 500; help and messages `text-small` 13/18; markers and counts `text-meta` 12/16 500; numbers, money, counts and kbd in Geist Mono with `tabular-nums slashed-zero`.

### 2.3 Motion tokens and rules used here

`--d1` 100ms (hover, press, check, icon swaps), `--d2` 150ms (popovers, chevron, message drop, chip enter), `--d3` 200ms (switch thumb, toast), `--d4` 300ms (only the AI card stroke and header band settling to neutral), `--d-hl` 1200ms (the "just saved" wash only). Curves: `--ease` standard, `--ease-in` enter, `--ease-out` exit, `--spring` (the PLAN `linear()` spring) for anything that lands: tick, radio dot, switch thumb, state-slot icons, chips, selected day.

Properties animated: `transform` and `opacity` only (plus `fill-opacity` for the linear to bulk icon morph, which is an opacity). Colour changes that matter are done by fading a pre-coloured layer (`::before`, `::after`) rather than transitioning `color` or `border-color`. Focus rings never animate. Nothing animates on first paint.

Reduced motion (`html[data-motion="reduce"]` or the OS setting): `--shift` 0, `--scale-in` 1, `--press` 1, `--press-icon` 1, `--pop` 1, `--chip-in` 1, spring becomes `--ease`. What remains is 100 to 150ms opacity. Spinners become a static arc with the word next to them ("Saving", "Checking the domain").

### 2.4 The state slot (the shared trailing icon)

One `<span class="slot">` per control holds five stacked icons; one is `.on`. Switching state crossfades the old one out (100ms `--ease-out`, scale to 0.6) and pops the new one in (150ms, scale 0.6 to 1 on `--spring`).

| State | Icon (Iconsax) | Variant, size | Colour | Paired word (message row) |
|---|---|---|---|---|
| Busy (after 300ms) | spinner ring | 16, 700ms rotation | `--muted-foreground` | "Checking the domain" |
| Success (async only) | `tick-circle` | bold 16 | `--success-solid` | "Domain verified" |
| Warning | `warning-2` | bold 16 | `--warning-solid` | "This address bounced on Nov 12." |
| Error | `close-circle` | bold 16 | `--danger-solid` | "Add the domain, like maya@northstarbio.com." |
| AI applied, unreviewed | `magic-star` | linear 14 | `--ai-fg` | "Filled by Raya. Edit to confirm." |

Bold is used because these are tiny on-state glyphs where bulk's two tones are illegible (house icon rule). Linear stays the default everywhere else.

## 3. Text field

### 3.1 Current Raya

- `system.css:35-37`: radius 12, `--bg-subtle` fill and `--border-default` line; the field looks like a pressed chip, and in dark (`shots/settings_profile-1440.png`, Name and Email) it is a navy pill indistinguishable from the "Upload picture" button beside it.
- `system.css:43-44` and `controls.css:118-124`: focus defined twice, the later with `!important` over 15 selectors; the comment at `controls.css:118` says "never green" while PLAN §4.2 says ring is primary.
- `system.css:47`: disabled and read-only share one style, so a copyable ID looks broken (`CopyField`, `ui.jsx:317-326` says "The field looks disabled because it cannot be edited").
- `system.css:48`: error is a red border plus a red glow, no glyph, no message slot.
- No loading, success or warning state exists. AI-filled values are not marked in fields at all (PLAN §8.5 A3 is unbuilt).
- `Settings.jsx:98`: a red asterisk marks required; most settings fields are required, so the page is covered in red stars (`settings_profile-1440.png`).

### 3.2 Benchmarks

| Product | What it does especially well | Detail worth taking |
|---|---|---|
| Radix Themes TextField | Slots as a first-class concept (`TextField.Slot side="left|right"`), three sizes, three variants (surface, classic, soft) | The slot is part of the root, so icons align optically with the text baseline. Warns against size 1 holding buttons |
| shadcn/ui Input + Field | `Field` composes label, description and error and styles invalid and disabled from `data-invalid` / `data-disabled` on the wrapper | State lives on the wrapper, so label, control and message change together |
| Vercel Geist Input | Prefix and suffix as strings or elements ("https://", ".com"), `error` prop renders the message, advice to validate on blur not keystroke | Prefix with its own divider is the clearest way to show a fixed part of a value |
| Stripe Apps TextField | Clear split between `disabled` (not submitted) and `readOnly` (submitted, not editable); `invalid` is display only and never blocks submit; "don't mix sizes in one form" | Read only is its own look, not a dimmed disabled |
| Linear (observed) | Inputs are quiet until focus; the label is above, never floating | Restraint: no fill change on hover, only the edge |
| Claude settings (observed) | Plain label, one line of help, generous 16px stack; errors are a sentence | Copy is the design: short labels, one sentence of help |

### 3.3 Raya target

**Anatomy:** label row (label 13/20 500, optional or required marker 12/16 500 muted, optional right-aligned aside such as a count, the unsaved dot) · 8 · control (32 high, radius 8, padding 12, optional 16px leading icon at 10 with 8 to text, optional prefix with a 1px divider inset 6 top and bottom, input, optional suffix, state slot) · message row (13/18, replaces help in place).

**States** (all rendered in the specimen, §Text field):

| State | Box | Text and icon | Slot | Motion | Reduced motion |
|---|---|---|---|---|---|
| Default | `--field-bg`, 1px `--field-line`, bottom `--field-edge`, `--shadow-xs` | Placeholder `--muted-foreground`; leading icon `--muted-foreground` | empty | none | none |
| Hover | Hover layer fades in: sides `--field-line-hover`, bottom `--control-line` | unchanged | | layer opacity 0 to 1, `--d1` `--ease` | same (opacity) |
| Focus (pointer or keyboard) | Border `--ring` plus `0 0 0 1px --ring` (2px solid ring) plus `0 0 0 4px --halo` | Leading icon goes to `--foreground` | | instant (rings never animate) | same |
| Filled | as default | Value `--foreground` | | | |
| Loading (async check, after 300ms) | as current | Message "Checking the domain" | spinner | spinner pops in (slot rule) | static arc |
| Success (async only, never for plain typing) | as default | Message with `tick-circle` bold 14, `--success-fg` | `tick-circle` bold 16 | slot crossfade; message drops 4px and fades in, `--d2` `--ease-in` | opacity only |
| Warning (valid but risky) | border `--warning-solid` | `warning-2` bold 14 message, `--warning-fg` | `warning-2` bold 16 | same | same |
| Error (after blur or submit, `:user-invalid`) | border `--danger-edge`; focused: ring and halo in danger | `close-circle` bold 14 message, `--danger-fg`; `aria-invalid="true"`, `aria-describedby` to the message | `close-circle` bold 16 | same; when fixed, the slot morphs bad to ok and the message swaps to "Looks right" | same |
| Disabled | `--field-disabled`, `--border` line, no shadow, no hover | text and placeholder `--foreground-subtle`; trailing `lock` 14 with `disabledReason` tooltip | lock replaces the slot | none | none |
| Read only | no box at all, value flush with the label, `Copy` icon button 24 | `copy` 14 morphs to the tick glyph for 1500ms, `announce("Record ID copied")` | | icon swap `--d1` | same |
| AI applied, unreviewed (S2) | as default | value with 1px dotted `--ai-solid` underline, offset 4 | `magic-star` 14 `--ai-fg`, tooltip "Filled by Raya from Maya's email. Edit to confirm." | on first keystroke the mark fades and shrinks out, underline drops, help swaps to "Edited by you" | opacity only |
| AI suggestion (S1) | as default, current value stays | 32px chip under the field: `--ai-bg-subtle`, 1px `--ai-border`, `magic-star` 14, "Suggested" in `--ai-fg`, the value in `--foreground` (truncates), Accept (tick glyph) and Reject (`add` rotated 45°) as 24px icon buttons, tooltips "Accept (A)", "Reject (R)" | | chip drops 4px in, `--d2`; on Accept the value is written, the chip fades out `--d1`, toast "Changed to Chief Financial Officer." with Undo | opacity only |
| AI-owned input (Ask Raya to fill, a suggestion's inline editor) | focus uses `--ai-ring` and `--halo-ai` | | | instant | |

**Keyboard:** native input semantics. `Esc` inside a field that has a pending AI suggestion rejects nothing; it only blurs. `A` and `R` act on the suggestion only when its chip has focus (review scope, PLAN §9.3). `⌘Enter` submits the form scope.

**ARIA:** `<label for>` always visible (no placeholder-as-label). Marker words are part of the label text ("Website Optional") so screen readers hear them; `aria-required="true"` on required fields. Message container is `aria-live="polite"` and referenced by `aria-describedby`. The state slot is `aria-hidden`; the message carries the meaning.

**Copy:** labels are nouns ("Work email"), help is one sentence without a full stop when it is a fragment, errors say what to do with an example ("Add the domain, like maya@northstarbio.com."), never "Invalid input".

**Better than the benchmarks:** Geist and Stripe stop at an error string; Raya adds a matching glyph in a fixed slot, a success morph for async checks, and AI provenance (S1, S2) that none of them have. The bottom-edge contrast passes 1.4.11 where Linear and Vercel's hairlines do not.

## 4. Textarea

### 4.1 Current Raya

- `system.css:39`: `textarea.input` min height 80, `resize: vertical`, 4px top padding (text touches the top edge), radius 12.
- No counter anywhere except ad hoc copy; message limits are enforced after the fact.
- AI drafts in plain textareas are not marked; `AiFrame` (PLAN §8.5 A4) is unbuilt.

### 4.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Claude (composer and settings "personal preferences") | Auto-grows, no handle, the submit hint is near the text | Height follows content; nothing to drag |
| Linear (issue description, comments) | Grows from one line; `⌘Enter` to submit shown in the button tooltip | Keyboard hint is discoverable without clutter |
| Notion | No visible box at rest; the content is the field | Calm, but the field is invisible to newcomers |
| shadcn Textarea | `field-sizing: content` auto-grow in v4 | Pure CSS growth, no JS measuring |
| X / Twitter compose (observed) | Counter appears only near the limit and turns colour as you pass it | The counter is a warning, not decoration |

### 4.3 Raya target

**Anatomy:** box padding 8/12, textarea 14/20 growing from 3 lines (60) to 8 lines (160) with `field-sizing: content` then scrolling; a 20px foot inside the box: left the hint (`⌘` `Enter` to save) or the AI marker, right the counter in Geist Mono 12.

| State | Treatment | Motion |
|---|---|---|
| Default, hover, focus, disabled, error | Same as text field | Same |
| Focus | Hint fades in in the foot ("⌘ Enter to save") | opacity `--d2` |
| Counter hidden | below 80% of the limit | |
| Counter shown | at 80%, `--muted-foreground` | opacity plus 2px rise, `--d2` |
| Near | at 90%, `--warning-fg` | colour swap only |
| Over | past 100%, `--danger-fg`, box in error, message "Trim 23 characters to send." | message drop |
| AI draft | AI-owned focus ring; foot shows `magic-star` 12 plus "Draft by Raya" in `--ai-fg`. The text itself stays plain (PLAN §8.5 never-rule 8) | |

**Keyboard:** `Enter` is a newline; `⌘Enter` submits the form scope. **ARIA:** the counter is referenced by `aria-describedby` and announced politely only when it crosses 90% and 100%. **Better:** the counter is silent until it matters and the limit message tells you exactly how much to cut.

## 5. Search field

### 5.1 Current Raya

- `Crm.jsx:149`, `Chats.jsx:43`, `Meetings.jsx:275`: `label.crm-search` with an icon and an input. No `/` shortcut (PLAN §9.3 binds it, nothing implements it), no clear button, no Esc behaviour, no loading state.
- `images/9.png`, `images/12.png`: "Search deals" sits as a grey-filled 12px-radius pill beside white outline buttons, so it reads as disabled.

### 5.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Vercel Geist SearchInput | `⌘K` hint that **changes to Esc once the field has a value**; Esc clears | The hint slot is reused for the next useful key |
| Linear (observed) | `/` focuses filter; Esc clears then leaves | Two-step Esc: clear first, blur second |
| Attio (observed) | Search in the toolbar is 32 high with the same edge as filter buttons | Toolbar controls share one height and edge |
| GitHub (observed) | `/` hint drawn as a kbd inside the input | The hint teaches the key |
| shadcn InputGroup | Icon addon at start, button addon at end, one ring around both | One box, one focus ring |

### 5.3 Raya target

**Anatomy:** 32 high, padding 10 start, 6 end. Leading slot 16 (glass or spinner). Input. Trailing 22x20 slot shared by the `/` kbd and the clear button.

| State | Leading | Trailing | Motion |
|---|---|---|---|
| Rest | `search-normal` linear 16 muted | `/` kbd | |
| Hover | | | hover layer `--d1` |
| Focus, empty | glass goes `--foreground` | `/` stays (it still works as a hint) | ring instant |
| Has value | | kbd shrinks to 0.6 and fades (`--d1`), `close-circle` **bulk** 16 springs in (0.6 to 1, `--d2` `--spring`) | |
| Loading (results over 300ms) | glass crossfades to spinner (scale 0.6 to 1) | | `--d1`/`--d2`; reduced: static arc |
| Disabled | `--field-disabled` | kbd muted | |
| Collapsed under 768 | 32x32 icon button, `aria-label="Search (/)"`, expands to the field on click | | |

**Keyboard:** `/` from anywhere outside a text field focuses the page search (PLAN §9.3). `Esc` clears when there is a value, blurs when empty. The clear button is `tabindex="-1"` (Esc is its keyboard path) and has `aria-label="Clear search"`. **ARIA:** `role="search"` wrapper, `type="search"`, `aria-keyshortcuts="/"`; result counts announced politely ("12 deals") after the debounce. **Copy:** "Search deals", "Search companies", always naming the object. **Better:** Geist swaps the hint; Raya swaps the hint for the action that replaces it, in the same slot, with a spring, and the glass becomes the progress indicator so no third element appears.

## 6. Select

### 6.1 Current Raya

- `ui.jsx:146-162`: built on `Menu` with `aria-haspopup="menu"` and `role="menu"` items, so screen readers hear a menu of commands, not a listbox of values. Width guessed from string length (`o.label.length * 8 + 56`, `ui.jsx:150`).
- `system.css:288-292` and `system.css:360-365`: two different trigger looks (toolbar vs form), both radius 12; chevron rotates in `.12s` (off token).
- `shots/extra-settings_notifications-1440.png`: "8:00" time select is a pill with a chevron that does not align with the field edge of neighbours.

### 6.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Radix Select | True listbox, typeahead, item-aligned positioning (the selected item sits over the trigger) | Keyboard model done right |
| Linear (property menus) | Every option row shows its icon and a shortcut number; filter-as-you-type in the same menu | Selects are fast pickers, not forms |
| Attio (select attribute) | Coloured option dots with the word; the same pill in table, record and filter | One display per option across the app |
| Stripe Dashboard (observed) | Toolbar selects show the property name as a muted prefix ("Status: Succeeded") | Prefix makes a compact trigger self-describing |
| shadcn Select | Check mark on the selected item, `ItemIndicator` in its own column | Labels never shift |

### 6.3 Raya target

**Trigger:** a `<button>` styled as the field (form) or as a compact 32 toolbar control with a muted prefix ("Stage Negotiation"). Value truncates; optional 6px option dot before it; chevron `arrow-down-2` linear 16 at the end.
**List:** popover radius 12, inset 4, `--shadow-md`, min width = trigger, rows 32 radius 8 13/20 500: 16px check column (the tick glyph), optional dot, label, optional meta (12 muted). Optional 12/16 group header.

| State | Treatment | Motion |
|---|---|---|
| Placeholder | "Choose a stage" in `--muted-foreground` | |
| Hover / focus | as text field; focus ring on the button | |
| Open | ring stays on, chevron rotated 180°, list below at 6 | chevron `rotate` `--d2` `--ease`; list opacity 0 to 1 plus `scale(0.97)` plus `translateY(-4px)` to rest, origin top-left, `--d2` `--ease-in`; close is opacity and scale only, `--d1` `--ease-out` |
| Active row (pointer or arrows) | `--accent` fill | instant (06 §4.3: highlight never animates) |
| Selected row | tick pops in (0.6 to 1, `--spring` `--d2`) | |
| Disabled option | `--foreground-subtle`, tooltip with the reason ("Needs a loss reason first") | |
| Loading options | three skeleton rows in the real geometry, pulse 1.6s, `aria-busy` | static under reduced motion |
| Error | danger border plus message "Pick a stage to save the deal." | |
| Disabled | field disabled look, help explains ("Closed deals are locked.") | |

**Keyboard:** `Space`, `Enter`, `ArrowDown`, `ArrowUp` open; arrows move (skipping disabled), `Home`, `End`, typeahead with a 500ms buffer, `Enter` or `Space` picks and returns focus to the trigger, `Esc` closes without change, `Tab` closes and moves on. **ARIA:** `aria-haspopup="listbox"`, `aria-expanded`, `aria-activedescendant` on the trigger; `role="listbox"` and `role="option"` with `aria-selected` and `aria-disabled`. **Better:** Radix-grade semantics with Attio's dot-plus-word options and Stripe's prefix, and the check column means the label never jumps when selection moves.

## 7. Combobox with type-ahead

### 7.1 Current Raya

No combobox exists. Relations (company, owner) use the plain `Select` (`CrmField.jsx:30-34`), which cannot search; long lists are scrolled. `GlobalSearch.jsx` is the only filter-as-you-type list.

### 7.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Attio (relation picker) | Logos in rows, "Create new" at the bottom, recent records before typing | Creation is part of the pick |
| Linear (assignee, labels) | Type to filter in the same popover, `Enter` takes the first match | Zero-click flow |
| shadcn Combobox (Popover + Command) | cmdk filtering and keyboard model | Robust base |
| macOS Spotlight / browser URL bar (observed) | Inline completion: the rest of the best match appears selected after the caret | `Tab` or `→` accepts; typing on ignores it |
| WAI-ARIA APG combobox | `aria-autocomplete="both"` pattern for list plus inline completion | The correct semantics exist; few apps use them |

### 7.3 Raya target

**Anatomy:** a field with the `building` icon (replaced by the 16px company logo once picked), the input, the state slot (spinner while fetching), the chevron. List min width 300, rows 32 with logo, label (match underlined, weight 600, never a colour highlight), meta (domain).

| State | Treatment | Motion |
|---|---|---|
| Empty focus | list shows "Recent" header and 5 recent companies | list enter as select |
| Typing | best prefix match completes in `--muted-foreground` after the caret, with a small `Tab` kbd | ghost text appears and updates with no animation (text never animates) |
| Accept completion | `Tab` or `→` at the end fills it | |
| No match | "No company named "Northwind"" plus the create row active | |
| Create row | `add` 16 plus "Create "Northwind"" plus `↵` kbd; always last | |
| Loading (fetch over 300ms) | spinner in the slot; old rows stay at 55% opacity so the list never empties | opacity `--d2` |
| Picked | logo replaces the `building` icon (icon to logo crossfade) | |

**Keyboard:** arrows move the active row, `Enter` picks (or creates), `Tab` accepts the inline completion if present, otherwise moves focus, `Esc` closes then clears. **ARIA:** `role="combobox"`, `aria-autocomplete="both"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`; result count announced ("3 companies"). **Better:** none of the benchmarks combine inline completion, a never-empty loading list and a create row in one control.

## 8. Multi-select with chips

### 8.1 Current Raya

`PillPicker` (`ui.jsx:352-370`, `styles/pill.css`): Enter or comma adds, **Backspace on an empty input deletes the last pill immediately** (`ui.jsx:366`), suggestions render in a separate block under the field (`ui.jsx:368`) instead of a listbox, no keyboard path through suggestions, no limit feedback beyond a static "Up to N".

### 8.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Linear (labels) | Checkbox-style multi pick in the menu; the menu stays open | Pick many without reopening |
| Notion (multi-select property) | Coloured chips, type to create, chips wrap | Fast inline creation |
| Gmail recipients (observed) | First Backspace selects the last chip, second deletes | Prevents accidental deletes |
| Attio (multi-select attribute) | Overflow collapses to "+3" in tables | Density in cells |
| Radix / shadcn (Command-based) | Accessible list with `aria-multiselectable` | |

### 8.3 Raya target

**Anatomy:** field min height 32, padding 3/4, chips 24 high radius 6 (`--secondary` with an inset 1px `--border`), 16px avatar, label 13/20 500, 20px remove button (`add` rotated 45°, 12). Input flexes to fill (min 24). Optional count aside in the label row ("2 of 5", Geist Mono).

| State | Treatment | Motion |
|---|---|---|
| Empty | placeholder "Add people" | |
| Chip enter | | opacity 0 and `scale(0.9)` to 1, `--d2` `--spring` |
| Chip remove | | opacity to 0 and `scale(0.9)`, `--d1` `--ease-out`, then removed |
| Backspace armed | last chip gets a 2px `--ring` edge and `--brand-soft` fill; second Backspace removes; any other key disarms | instant |
| Open list | rows with the check column (stays open after each pick), avatar, name, role meta | |
| Overflow (tables, dense) | "+3" chip in Geist Mono with the hidden names as tooltip | |
| Limit reached | count shows "3 of 3"; extra picks show a warning message "Three approvers at most. Remove one to add." | message drop |
| Disabled | chips muted, no remove buttons | |

**Keyboard:** arrows in the list, `Enter` toggles, `Backspace` twice to remove, `Esc` closes. **ARIA:** `role="combobox"` input controlling a `listbox` with `aria-multiselectable="true"`; each remove button "Remove Maya Reeves"; additions and removals announced. **Better:** Gmail's safe delete plus Linear's stay-open list plus a visible limit, and chips land and leave on a spring instead of popping.

## 9. Date and date-range picker

### 9.1 Current Raya

Native `<input type="date">` in five places (§0). The OS picker differs per platform, ignores the theme, cannot show "today", ranges or presets, and its empty state needed a CSS hack (`system.css:177`). `images/14.png` shows dates rendered in Geist Mono with a stray space ("Jan 7, 2027" letter-spaced), against the mono rule (dates with words use Manrope tabular).

### 9.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Linear | Due date with `Shift D`; reminders accept "4pm" or "next Tuesday" | Words are a valid date input |
| Notion | One picker with "End date" and "Include time" toggles; week start follows region | Range is a mode of the same control |
| Things 3 (observed) | Type "fri" or "in 3 days" and see the parsed date before commit | Parsed preview builds trust |
| shadcn Calendar (react-day-picker v9) | Accessible grid, range mode, `modifiers` | Solid base we install (PLAN §8.1) |
| Stripe Dashboard date range (observed) | Presets column ("Last 7 days", "This quarter") beside the calendar | Presets cover 80% of picks |

### 9.3 Raya target

The field accepts a date in en-IN format, for example 7 Jan 2027 or 07/01/2027. The 28px calendar button opens its own named dialog. The field remains editable with the calendar closed, and an applied assistant value has the AI mark until the person edits it.

| Mode | Calendar and commit |
|---|---|
| Single date | One month. Picking an available day commits and returns focus to the trigger. |
| Date range | Quick presets on the left and two months on the right. At narrow widths, presets move above the calendars and the second month stays reachable in the local scroll region. Apply commits the draft range. |
| Month | The month grid opens first. Choose a year, then a month to commit. |

The header offers month and year drill-down. Arrow buttons page through the current view. Range selection uses a brand-solid start and end, a soft green band between them, and a second click before Apply. The footer announces the selected range. Min, max and excluded dates are disabled, and the invalid date cannot be committed from the trigger. A today dot and `aria-current="date"` identify the current date.

From the input, press Down to open the calendar. Calendar dates use arrow keys, Home and End within the week and Page Up and Page Down across months. Esc closes the calendar and restores focus. A range typed into the trigger uses two full dates joined by `to`. The calendar begins with the date grid or month grid and contains only date controls, presets and commit actions.

Implement on shadcn Calendar and Popover. Reuse the orientation, range commit model and drill-down of the reference picker.

## 10. Number and currency input

### 10.1 Current Raya

- Native `type="number"` (spinners appear on hover in Chrome, scroll-wheel changes values by accident, no formatting), listed in §0.
- `CrmField.jsx:17`, `:36`: currency is a `type="text"` with `inputMode="decimal"` and parses only on commit; error is a red class with no message (`CrmField.jsx:23`, `.bad`).
- Money in tables is correct Geist Mono, but inputs show Manrope digits, so the value changes face when you edit it.

### 10.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Stripe Dashboard (amounts) | Currency symbol as prefix, ISO code as suffix, format on blur | Unit is always visible |
| Attio (number and currency attributes) | Thousands separators, currency set per attribute | Consistent display and edit |
| Linear (estimates) | Steppers only where values are small | Steppers are not a default |
| Figma number fields (observed) | Arrow keys step, `Shift` steps by 10, scrubbing | Keyboard stepping that pros expect |
| Google Sheets (observed) | "1.2m" style shorthand in some locales; numbers right-aligned | |

### 10.3 Raya target

**Number:** Geist Mono 13 tabular in the field, unit suffix ("runs", "days", "%") 12 500 muted, stepper with `minus` and `add` linear 14 in 24px icon buttons (`tabindex="-1"`, arrows are the keyboard path). `ArrowUp`/`ArrowDown` ±1, `Shift` ±10, clamped to min and max. On step, the value nudges 3px in the direction of change and fades from 0.3 (`--d1` `--ease-in`); reduced motion: fade only. `role="spinbutton"` with `aria-valuemin|max|now`.
**Currency:** `$` prefix in Geist Mono muted, value, "USD" suffix. Accepts "250k", "1.2m", "$140,000"; while you type a shorthand, the help line shows the expansion "= $1,200,000" in mono; on blur it formats with separators. Errors on blur: "Use a number, like 250k." and "Amount can't be below $0.".
States: default, hover, focus, error, disabled (help says why, "Set by stage."), read only as text field.
**Better:** one face (mono) for display and edit, shorthand with a visible expansion, Figma-grade keyboard stepping, and no native spinner or wheel accidents.

## 11. Checkbox

### 11.1 Current Raya

`controls.css:93-117` is a good base (one 16px drawn box on `--check-*` tokens, indeterminate dash, focus outline), but: transitions are `.12s` colour only, no press feedback, no tick motion, and `[role="checkbox"]` rows duplicate the drawing (`controls.css:110-117`). Disabled fails to read as checked or not in dark.

### 11.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Radix Themes Checkbox | Three variants, indeterminate as a first-class state | |
| Linear (list selection) | Box appears on row hover; checked rows keep it | Quiet until needed |
| Apple HIG / macOS (observed) | Tick draws with a short spring | Feels physical |
| shadcn Checkbox | `data-state` driven, Indicator scales in | |
| GOV.UK Design System | Large hit area, label is the target, error message above the options | Error placement for groups |

### 11.3 Raya target

16x16, radius 4, 1px inset edge `--control-line` (3:1 plus), field fill. Hit area is the whole label (min 32 tall rows). Description 13/18 muted under the label.

| State | Treatment | Motion | Reduced |
|---|---|---|---|
| Unchecked | edge `--control-line` | | |
| Hover | edge `--foreground` | instant | |
| Pressed | box `scale(0.9)` | `--d1` | none |
| Checked | `--primary` fill grows from 0.7, tick glyph (14, stroke 2.25, `--primary-foreground`) pops 0.6 to 1 | fill `--d2` spring, tick `--d2` spring | opacity only |
| Indeterminate | fill plus dash; switching checked and mixed crossfades tick and dash | `--d1` | |
| Focus-visible | 2px `--ring` outline, offset 2 | instant | |
| Disabled (off and on) | edge `--border-strong`, fill `--field-disabled`; checked fill `--border-strong` with a light tick; label `--foreground-subtle` | | |
| Error | edge `--danger-edge`, message under the group ("Confirm before sending.") | message drop | |
| AI suggested | box unchanged; a 20px "Suggested" pill (`magic-star` 12, `--ai-bg-subtle`, `--ai-fg`) after the label | | |

**Keyboard and ARIA:** native `<input type="checkbox">` (visually hidden, focusable) inside the `<label>`; `Space` toggles; `indeterminate` property for mixed. **Better:** the same tick motion as native platforms, a press that feels like a press, and disabled states that still say on or off.

## 12. Radio and radio cards

### 12.1 Current Raya

`system.css:53`: native radio tinted with `accent-color`, so it is a different shape, size and focus treatment from the drawn checkbox, and it changes per OS. `Segmented` (`ui.jsx:331-349`) is used for some choices but has no arrow-key roving (06 §2.1).

### 12.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Radix RadioGroup | Roving tabindex, arrows move and select | Correct group model |
| Stripe Dashboard (payout schedule, plan picker, observed) | Radio cards: title, one line, a radio top right; selected card gets a 2px accent edge | Choices with consequences get room |
| Vercel (project settings, observed) | Cards with icons; selected uses a stronger border, not a fill | Restraint |
| Linear (settings) | Small radios for minor options, cards for theme choice with a preview | Size follows importance |

### 12.3 Raya target

**Radio:** 16 circle, same edge as checkbox; checked = `--primary` fill plus a 6px `--primary-foreground` dot that springs from 0 to 1 (`--d2`). Group in `role="radiogroup"`; one Tab stop; arrows move and select (native).
**Radio card:** radius 10, 1px `--border-strong`, padding 10/12, 20px domain icon (Iconsax linear), title 13/20 600, description 12/16 muted, radio at top right. Hover edge `--control-line`. Pressed `scale(0.98)`. Selected: a 2px `--ring` edge fades in (layer opacity `--d1`) and the domain icon morphs **linear to bulk** (fill fades in, `--d2`): `message` (Slack), `sms` (Email), `notification` (Both). Focus-visible 2px outline offset 2. Disabled: `--field-disabled`, subtle text, reason in the description ("Paid plan").
**Better:** the icon carries selection as well as the edge (house rule: bulk for selected), and the card never fills with brand colour, so a page of cards stays calm.

## 13. Switch

### 13.1 Current Raya

`ui.jsx:247-249` (`Toggle`), `controls.css:6-14`: 36x24 track, thumb animates `left` (layout, not transform), off track `--gray-200` (under 3:1, so the control disappears in light), and in dark the off switch is a dark navy blob (`shots/extra-settings_notifications-1440.png`, "Quiet at night"). No saving or failure state although settings save on change.

### 13.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Radix Themes Switch | Sizes 1 to 3, variants classic, surface, soft; label aligns to the first text line | |
| Claude settings (observed) | Label and one line of description left, switch right, saves instantly | The row is the control |
| iOS (observed) | Thumb stretches while pressed and springs on release | The signature micro-interaction |
| Material 3 | Off thumb is small and dark inside an outlined track, on thumb is large and light; optional icons | **State by shape and position, not colour alone** |
| Linear (settings) | Saves on change with a toast; no Save button for toggles | |

### 13.3 Raya target

**Geometry:** track 32x20 radius full; thumb box 16 at inset 2; off thumb scaled to 0.625 (10px visible) and filled `--control-line`; on thumb scale 1, `--thumb`, at `translateX(12px)`. Small: 28x16 with a 12 thumb.
**Off track:** `--switch-off` with a 1px inset `--control-line` edge (4.5:1). **On track:** `--primary` layer fades in, edge gone.

| State | Treatment | Motion | Reduced |
|---|---|---|---|
| Off / on | as above: position, size and fill all change | thumb `translateX` plus `scale` on `--spring` `--d3`; track layer opacity `--d1` | `--d1` ease, no spring |
| Hover | off thumb grows to 0.75; on track to `--primary-hover` | `--d3` spring | |
| Pressed | thumb stretches: off `scale(0.7, 0.625)`, on `scale(1.18, 1)` shifted 2px toward centre | | none |
| Focus-visible | 2px `--ring` outline offset 2 | instant | |
| Saving (server over 300ms) | thumb at full size shows a 12px spinner in `--primary` | spinner | static arc |
| Failed | thumb springs back to the old side, edge `--danger-edge`, message "Couldn't save. Try again." under the description | spring back | instant |
| Disabled off / on | `--field-disabled`, edge `--border-strong`; on state keeps position | | |

**Keyboard and ARIA:** `<button role="switch" aria-checked>`; `Space` and `Enter` toggle; name from the row title. Saving is optimistic with Undo (06 §4.4); the failure path is the one above. **Copy:** the row title is the setting ("Quiet at night"), the description is the effect ("Nudges wait until 8 am."). **Better:** Material's accessible shape change plus iOS's press stretch plus an honest saving and failure state, which neither Claude nor Linear show.

## 14. Slider

### 14.1 Current Raya

None exists (`type="range"` has 0 uses). Limits and percentages are typed into number fields (`Automations.jsx:555` "Share" 0 to 100, `CrmSettings.jsx:305` probability), so relative values have no visual scale.

### 14.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Radix Slider | Range with two thumbs, keyboard `PageUp`/`PageDown`, `Home`/`End` | Complete keyboard model |
| Figma (observed) | Value is always visible beside the slider and editable | The number is the truth |
| Apple Control Center / macOS (observed) | Thumb grows while dragged | Direct-manipulation feedback |
| Stripe Radar rules (observed) | Threshold slider with a recommended marker | Recommendation on the scale |
| WAI-ARIA APG slider | `aria-valuetext` for human values ("$400k") | |

### 14.3 Raya target

Header row: label 13 500, optional "Suggested 40" AI button (`magic-star` 12, `--ai-fg`), value right in Geist Mono 13 plus unit ("60 a day"). Track 4 high radius full `--slider-track`; fill `--slider-fill`; thumb 16 `--thumb` with a 1px `--slider-fill` edge and `--shadow-sm`. Optional 2x4 ticks under the track for stepped sliders (on ticks in `--slider-fill` at 60%). The suggestion button's toast carries a working Undo that puts the thumb back. AI suggestion: a 6px `--ai-solid` dot above the track at the suggested value; the button moves the thumb there and toasts with Undo. Optional foot with min and max in mono.

| State | Treatment | Motion | Reduced |
|---|---|---|---|
| Default | as above | | |
| Hover | thumb `scale(1.12)` | `--d1` | none |
| Dragging | thumb `scale(1.25)`; value bubble (inverse surface, mono 12) rises 4px above the thumb | `--d1` | bubble fades only |
| Focus-visible | 2px `--ring` outline offset 2 on the thumb; bubble shows | instant | |
| Range | two thumbs, fill between; thumbs cannot cross | | |
| Disabled | track `--border`, fill and thumb edge `--border-strong` | | |

**Keyboard:** arrows step, `Shift` ×10, `PageUp`/`PageDown` a tenth of the range, `Home`/`End`. **ARIA:** `role="slider"` per thumb, `aria-valuemin|max|now`, `aria-valuetext` with the unit ("$400k"), range thumbs named "Deal size minimum" and "Deal size maximum". **Better:** the value is always printed (Figma), the thumb responds to touch (Apple), and Raya's recommendation sits on the scale itself with one click to adopt it.

## 15. Inline edit cell

### 15.1 Current Raya

`CrmField.jsx:18-38`: commit on Enter or blur, Esc cancels (good), but an invalid value only gets a `.bad` class (red ring, `controls.css:132`) with no message, blur on an invalid value silently keeps the editor in a broken state, there is no saving or saved feedback, and selects open a menu (`defaultOpen`) the moment the cell is entered. `RecordTable.jsx:83-84` handles arrows. `shots/crm_deals_006RAYA00000001YDA-1440.png` shows AI-suggested values marked with a green `spark` in the properties rail, against PLAN §8.5 (AI hue, `magic-star`).

### 15.2 Benchmarks

| Product | Strength | Detail |
|---|---|---|
| Attio (table views) | Spreadsheet model: arrows across cells, `Enter` saves, arrows scroll select options; right-click shows the attribute's edit history; multi-cell copy and paste | Provenance one click away |
| Airtable (observed) | Select a cell, type to replace, `Enter` to edit in place, `Esc` reverts | Typing replaces |
| Linear (list properties) | Properties edit through compact menus anchored to the cell | Same size, no layout shift |
| Notion (database) | Click opens an editor overlay sized to the cell | |
| ServiceNow / Affinity | Double click vs single click edit models | Choose one and teach it |

### 15.3 Raya target

**Rest:** 32 high inside a 40 row, radius 6, padding 8. **Hover:** `--accent` layer fades in (`--d1`) and `edit-2` linear 14 slides in from 2px left. **Selected** (click or arrow): 2px inset `--ring`. **Editing** (`Enter`, `F2`, double click, or just type to replace): an editor of the same size opens over the cell (radius 8, `--field-bg`, 2px `--ring`, `--shadow-md`), entering with opacity and `scale(0.98)` to 1 in `--d1`; the row never moves. **Saving** (over 300ms): 14px spinner in the cell. **Saved:** a `--brand-soft` wash fades out over `--d-hl` 1200ms (the one long timing). **Error:** editor stays open with a `--danger-edge` ring, a `close-circle` bold 14 in the editor, and an inverse tooltip ("Use a number, like 120k", glyph in `--danger-on-inverse`), `role="alert"`. The tip sits on the inline-start side of right-aligned numeric cells (enters with a 4px slide, `--d2`) and under text cells, so in a table it never covers the next row's value; blur never commits an invalid value. **AI proposed (S1):** 6px `--ai-solid` dot top right; hover or `Enter` opens the source card (PLAN §8.5 A9). **AI applied (S2):** dotted berry underline plus `magic-star` 12 until someone edits or confirms. **Read only:** `lock` 14 on hover, tooltip "Synced from Salesforce. Edit it there.", no editor.

**Keyboard:** arrows move between cells, `Enter`/`F2` edit, typing replaces, `Enter` saves and stays, `Tab` saves and moves right, `Esc` cancels to the previous value. **ARIA:** `role="grid"` and `gridcell`, `aria-readonly` on locked cells, the editor input named by its column, error as `role="alert"`. **Better:** Attio's spreadsheet model plus visible save feedback, an error that explains itself, and AI provenance per cell.

## 16. Field label, markers, help, messages

### 16.1 Current Raya

`Settings.jsx:98` uses a red `*` (`controls.css:76`, `--danger-text`) on most fields, so red, the error colour, appears on a page with no errors (`settings_profile-1440.png`). Help is `small.muted` under the label (`Settings.jsx:98`), placed between label and field, so the error and the help sit in different places. `Automations.jsx:493` has its own `Field` with its own label and hint classes.

### 16.2 Benchmarks

GOV.UK Design System (mark optional fields with "(optional)", never asterisks; errors above the field with a summary at the top); Stripe (labels with "Optional"); shadcn Field (`FieldLabel`, `FieldDescription`, `FieldError` on one wrapper); Geist (validate on blur); Claude settings (one-line help).

### 16.3 Raya target

| Element | Spec |
|---|---|
| Label | 13/20 500 `--foreground`, sentence case, a noun, 8 above the control |
| Optional marker (default) | the word "Optional", 12/16 500 `--muted-foreground`, 6 after the label. Raya forms are mostly required, so the minority gets the mark |
| Required marker (only when required is the minority) | the word "Required" in the same style, plus `aria-required`. Never a red asterisk |
| Aside | right-aligned 12/16 (a count "2 of 3" in mono, a link) |
| Unsaved dot | 6px `--foreground` dot after the label, springs in from 0 (`--d2`); tooltip "Changed" |
| Help | 13/18 `--muted-foreground`, under the control, one sentence |
| Error / warning / success | replaces help in the same line; bold 14 glyph (`close-circle`, `warning-2`, `tick-circle`) plus text in `--danger-fg`, `--warning-fg`, `--success-fg`; drops 4px and fades in, `--d2` `--ease-in` |
| Info | `info-circle` linear 14 plus muted text |
| Error summary on submit | at the top of the form: "2 fields need a fix. Go to the first", focus moves to it, link focuses the first invalid field (H3) |

## 17. Form rows, sections and the unsaved indicator (with the card rules)

### 17.1 Current Raya

`SettingsSection` (`ui.jsx:300-311`) draws the heading and description inside a box header; `SectionSave` (`ui.jsx:313-315`) shows a **disabled Save** at rest (`settings_profile-1440.png`, "Save" greyed in the card header), which PLAN §7.G forbids ("No disabled Save buttons at rest"). Descriptions run two lines ("Light, dark, or the same as your computer. Only you see this, in this browser.").

### 17.2 Benchmarks

Linear and Vercel settings (label left, control right, hairline-separated rows); Claude settings (instant save for toggles, explicit Save for text); Stripe (section cards with a footer save bar); Notion (no save, everything instant).

### 17.3 Raya target, following the Raya card architecture

Every form section is a **card** in the Raya card grammar: the five rules from the brief, with the numbers and finishes from `chat/v2/02-card-shell-reference.md` §9 (R1 to R13), which landed after the first pass and is now the reference. `03-spec.md` is still pending.

1. **Shell (R1, R13):** radius 12, 1px outer stroke. Neutral `--border` for plain data (Guardrails, Deal details). AI-proposed content ("Update Northstar Bio") gets `--card-stroke-ai`: the `--ai-gradient` pair tamed 50% into `--border`, drawn vertical so it is strongest where the header and footer sit and neutral along the sides (the source CardShell's shape). It is drawn on its own masked layer over the neutral border, so when the Undo window closes it settles to neutral with a 300ms opacity fade (`--d4`), never a snap. `--warning-solid` stroke is reserved for needs-you cards that are not AI-authored, `--danger-edge` for error.
2. **Header zone (48, R2, R3, R7):** 28px domain tile (radius 8, `--icon-tile` fill, 1px `--border` inset, glyph 16 Iconsax linear in `--foreground`: `dollar-circle`, `building`, `setting-4`), title 14/20 600 (truncates with a `title`), provenance tag (AI only: `magic-star` 12 plus "Suggested by Sachin", `--ai-bg-subtle` with a 1px `--ai-border`), status tag, `more` and the collapse chevron as 24px icon buttons. AI cards add a header band, `--ai-bg-subtle` fading to `--card` over the header height only, which fades out with the stroke on settle. Status tags are tone-soft pills with a glyph and a word: "Needs you" (`--warning-soft`, dot), "Applied" (`--success-soft`, `tick-circle` 12), "Not applied" (`--secondary`, dot), "Active" (`--success-soft`, dot). Several tags stack in one grid cell and swap like the field state slot: the old one scales to 0.6 and fades (`--d1`), the new one pops on `--spring` (`--d2`).
3. **Body (R11, R13):** padding 4/12/12 for diff bodies, 12 for forms. AI proposals use only body-kit blocks: field diff rows (include column, field name, old value struck in `--muted-foreground`, `arrow-right` 14, new value as an **inline edit cell**) and the evidence quote (2px `--ai-border` left rule, quote, source meta). The include column holds the checkbox and a hidden `tick-circle` bold 16 in one cell: on Apply the checkbox scales out and the tick pops in, staggered 0, 40, 80ms down the rows, unchecked rows stay at 50%, and the cells lock (the card is now its own receipt, 02 §9.4 "Committed"). Forms add two proposed blocks, **settings rows** (label column 220 plus control, hairline-separated, label with the unsaved dot) and **field rows** (stacked fields on the 16/12 grid), flagged for the chat v2 owner to adopt or reject.
4. **Footer zone (min 52, padding 10/12, R5):** own surface (`--muted` mixed 60% into the card), hairline above. Left: state or meta ("3 of 3 fields selected", "1 unsaved change" with the 6px dot, "Saving 2 changes", "Saved just now" with `tick-circle`, "Applied 2 fields"). Right: **at most two CTAs, never a solid primary**, all 32 high, 13/600: commit is **tonal brand** (`--brand-soft` fill, 1px `--brand-line`, `--brand-fg` text, hover layer `--brand-soft-hover`), navigate is **outline** with a trailing `arrow-right-2` 16 that nudges 2px on hover ("Open deal"), dismiss and discard are **ghost**, Undo is ghost with the countdown ring. Buttons enter with the 4px drop (`--d2`) and leave with a 4px lift and fade (`--d1`). Commit buttons are **never disabled**: Apply with nothing selected writes "Pick at least one field to apply." into the footer left with a `warning-2` bold 14 instead of acting (H3). Save while saving keeps its width: the `⌘S` kbd and a 14px spinner share one slot and crossfade, so only one spinner shows.
5. **Agent text outside and above the card:** "Maya wrote on Dec 3 that procurement needs until Jan 7. I prepared 3 changes..." sits above the AI card with the agent's avatar and name; the card holds only data.

**Collapse (R11):** the header chevron (`arrow-up-2`, rotates 180° in `--d2`) toggles header only. Body and footer fade and lift 4px out in `--d1`, then the height snaps; expanding drops them back in over `--d2`. `aria-expanded` and the label ("Collapse", "Expand") follow. Reduced motion: opacity only.

**Rows:** settings row = label column 220 (14/20 500 plus 13/18 description, one line) + 24 gap + control column; inline rows (switch) right-align the control; a row can stack (radio cards). Stacked rows (dialogs, sheets) put the label above with 16 between fields and 12 between columns.

**Unsaved model:** discrete controls (switch, radio, select, slider) save on change with an Undo toast; in a section with text fields every change collects into the card footer: dot on each changed row, "N unsaved changes" in the footer, Discard and Save `⌘S`. Save shows a spinner after 300ms, then "Saved just now" with the tick; failure shows "Couldn't save" with "Try again" and the edits kept. Leaving with unsaved changes asks "Discard changes?" (PLAN §7.G). Nothing is disabled at rest; the save actions simply do not exist until there is something to save.

**AI card footer flow (in the specimen):** Apply (or `⌘Enter` inside the card) → status tag swaps "Needs you" to "Applied" → include column swaps checkboxes for ticks and cells lock → footer left "Applied 2 fields" → right "Undo" with a 5s countdown ring (stroke drains linearly; reduced motion: steps once per second; focus moves to Undo) and "Open deal" outline → at 0 the stroke and header band settle to neutral (300ms fade), Undo lifts out and focus moves to "Open deal". Undo or `⌘Z` restores everything and toasts "Changes undone".

**Declined flow (02 §9.4):** Dismiss → status tag "Not applied", the stroke settles, the card collapses to its header, and a ghost "Bring back" takes the collapse button's place (focus moves to it). The toast carries Undo; Bring back and Undo both restore the proposal open. The card is never dimmed to a lower opacity.

**Discard:** restores the card exactly as it was loaded (snapshot taken before any wiring), the body re-enters with the 4px drop, the toast "Changes discarded" carries Undo, which puts the edited card back with its unsaved count.

## 18. Keyboard summary for this cluster

| Key | Where | Action |
|---|---|---|
| `/` | page | Focus the page search |
| `Esc` | search | Clear, then blur |
| `Esc` | popover, editor | Close the top layer only, restore focus |
| `↑` `↓` `Home` `End` typeahead | select, combobox, multi list | Move the active row |
| `Enter` / `Space` | select | Pick and close |
| `Tab` or `→` at end | combobox | Accept inline completion |
| `Backspace` ×2 | multi-select | Arm then remove the last chip |
| `←` `→` `↑` `↓` `PageUp` `PageDown` `T` | date grid | Day, week, month, today |
| `Enter` | date type line | Commit the parsed date |
| `↑` `↓`, `Shift` | number | Step 1, step 10 |
| arrows, `Shift`, `PageUp`, `PageDown`, `Home`, `End` | slider | Step, ×10, tenth, min, max |
| `Enter` `F2` or typing | cell | Edit; `Enter` save, `Tab` save and move, `Esc` cancel |
| `A` / `R` | focused AI suggestion | Accept / reject |
| `⌘S` | form card | Save |
| `⌘Enter` | AI proposal card | Apply the selected fields |
| `⌘Z` | page, outside text fields | Undo the open card window, else the toast's Undo |
| `⌘Enter` | form, textarea | Submit |

All bare keys follow PLAN §9.3 conflict rules (never in text fields, never during IME composition).

## 19. Icon map (Iconsax names used in the specimen, drawn at 24 grid, 1.5 stroke, round joins)

| Use | Iconsax | Variant and size |
|---|---|---|
| Search | `search-normal` | linear 16 |
| Clear | `close-circle` | bulk 16 |
| Chevron, collapse | `arrow-down-2`, `arrow-up-2` | linear 16, rotates 180° on open |
| Month nav | `arrow-left-2`, `arrow-right-2` | linear 16 |
| Diff arrow | `arrow-right` | linear 14 |
| Date | `calendar-1` | linear 16, bulk while open |
| Success, error, warning | `tick-circle`, `close-circle`, `warning-2` | bold 14 to 16 (tiny on-states) |
| Info | `info-circle` | linear 14 |
| Check in lists and boxes | the tick glyph from `tick-square` | 14 to 16, stroke 2.25 in boxes |
| AI mark | `magic-star` | linear 12 to 14, `--ai-fg` |
| Locked | `lock` | linear 14 |
| Edit hint | `edit-2` | linear 14 |
| Step, create | `minus`, `add` | linear 14 to 16 |
| Remove chip | `add` rotated 45° | linear 12 |
| Company, owner, deal | `building`, `user`, `dollar-circle` | linear 16, bulk when selected |
| Channels | `message`, `sms`, `notification` | linear 20, bulk when selected |
| Section, overflow | `setting-4`, `more` | linear 16 |
| Copy | `copy` | linear 14, morphs to the tick for 1500ms |

## 20. Build notes

- Primitives: shadcn `input`, `input-group`, `textarea`, `label`, `field`, `select`, `command`, `popover`, `checkbox`, `radio-group`, `switch`, `slider`, `calendar` (react-day-picker 9), restyled to these tokens; `lucide-react` replaced by `<Icon>`.
- Patterns: `Combobox` (popover + command + inline completion), `MultiSelect` (combobox + chips), `DateField` (popover + type line + calendar), `MoneyField`, `NumberField`, `FieldValue`/`FieldInput` cell editors replacing `CrmField.jsx`, `AiSuggestion`, `AiValue` (PLAN §8.5), `FormCard` (card shell plus settings rows plus footer save bar) replacing `SettingsSection` and `SectionSave`.
- Tests to add: G1 contrast on `--field-edge` both modes; `tests/motion-tokens.test.mjs` covers every duration here; a unit test that no Save is disabled at rest; keyboard tests for combobox completion, double Backspace, date type line, and cell `Tab` commit.
- Open question for the owner: is "Optional" as the default marker right for every Raya form, or should onboarding (mostly optional fields) flip to "Required"? The spec supports both; the rule is "mark the minority".

## 21. Sources

- Radix Themes Text Field: https://www.radix-ui.com/themes/docs/components/text-field
- Radix Themes Switch: https://www.radix-ui.com/themes/docs/components/switch
- shadcn/ui Input and Field: https://ui.shadcn.com/docs/components/input , https://ui.shadcn.com/docs/components/field
- Vercel Geist Input and SearchInput: https://vercel.com/geist/input
- Stripe Apps TextField (disabled vs read only, invalid is display only, do not mix sizes): https://docs.stripe.com/stripe-apps/components/textfield
- Attio table views keyboard model and edit history: https://attio.com/help/reference/managing-your-data/views/create-and-manage-table-views , https://attio.com/changelog/2023/multi-cell-copy-and-paste
- Linear due dates and natural-language reminders: https://linear.app/docs/due-dates , https://linear.app/changelog/2023-01-31-issue-reminders
- Notion reminders and date options: https://www.notion.com/help/reminders
- WAI-ARIA APG combobox, slider, switch, grid: https://www.w3.org/WAI/ARIA/apg/patterns/
- WCAG 2.2 non-text contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- GOV.UK question pages (mark optional, not required): https://design-system.service.gov.uk/patterns/question-pages/
- Observed in product (no public doc; details from use): Claude settings, Linear settings and property menus, Attio pickers, Stripe Dashboard toolbar and radio cards, iOS switch, Material 3 switch, Figma number fields, Things 3 date parsing, Gmail recipient chips.

## 22. Critic

Critic pass, 7 Dec 2026. Method: read this spec, PLAN §2, §4, §8, §9 and `chat/v2/02-card-shell-reference.md` (it landed after the first pass); full-page headless screenshots at 1440 in both themes plus 2x crops of every scene card; a scripted browser run (puppeteer-core with the system Chrome, script kept outside the repo) that clicks through the AI card (select none, Apply, Undo, `⌘Z`, countdown settle, Dismiss, Bring back), collapse on every card, Guardrails (switch slow save, slider suggestion and its Undo, Save, Discard and its Undo, rewired controls after Discard), the suggestion chip (Accept, Undo, `R`), and combobox completion, in light, dark and `?motion=reduce`. Zero console errors or warnings in all three runs. Contrast computed with the WCAG formula from the token values. Severity: S1 blocks use or breaks a rule outright, S2 visibly below the bar or a broken state, S3 polish.

Verdict before fixes: the field primitives (state slot, bottom-edge contrast, inline completion, date type line, double Backspace, switch shape change) were already better than the cited benchmarks. The cards were not: the AI card's full-saturation berry ring read loud in both themes, collapse did nothing, Dismiss just dimmed the card, Apply went disabled, Discard reloaded the page, and two Undo buttons did nothing. No S1 found.

### 22.1 Findings and changes

| # | Sev | Component | Finding | Change |
|---|---|---|---|---|
| 1 | S2 | Card shell | Scene cards predated `02-card-shell-reference.md`: no domain tile, 14px side padding, AI stroke was the full `--ai-gradient` at 135° all round (a loud berry ring in both modes), no AI header band, tonal CTA without its line, status pills neutral outline | Aligned to R1, R2, R3, R5, R7, R13: `--card-stroke-ai` vertical and tamed, header band, 28px `--icon-tile`, 12px rhythm, tonal with `--brand-line` at 600, outline navigate with a nudging chevron, tone-soft status tags (§17.3) |
| 2 | S2 | Card shell | Settling to neutral swapped a background gradient, so it snapped | Stroke moved to a masked `::before` layer; settle is a 300ms opacity fade of stroke and band |
| 3 | S2 | Card collapse | Every card's collapse chevron was inert, although collapse is a required card state | Wired on all cards: body and footer fade and lift 4px, height snaps, chevron rotates, `aria-expanded` and label update. A `display:grid` inline style on the Deal body beat the collapse rule; fixed with `!important` on the collapsed state |
| 4 | S2 | AI card, Dismiss | Dismiss set the card to 40% opacity: an undesigned state, unreadable, still interactive | Declined state per 02 §9.4: "Not applied" tag, stroke settles, collapses to header, ghost "Bring back" in the header, toast Undo |
| 5 | S2 | AI card, Apply | Apply was `disabled` at half opacity with nothing selected (H3) | Never disabled; with nothing selected it writes "Pick at least one field to apply." with a `warning-2` glyph in the footer left |
| 6 | S2 | AI card, committed | After Apply the diff stayed fully editable and checkable, so the card was not a receipt | Include checkboxes swap to `tick-circle` bold ticks (staggered spring), cells lock, unchecked rows stay faded; Undo restores. Focus moves to Undo, then to "Open deal" when the window closes |
| 7 | S2 | Form cards, Discard | Discard called `location.reload()`: page jumped to top and every other card lost its state | Real revert from a load-time snapshot, controls rewired, body re-enters, toast Undo puts the edited card back. Wiring refactored into `wireSelect`, `wireCombo`, `wireMulti`, `wireNum`, `wireSlider` |
| 8 | S2 | Toast Undo | "Accept" on the AI suggestion chip and "Suggested 40" on the slider toasted an Undo that did nothing; `⌘Z` was printed in the toast but not bound | Both Undo actions restore the previous value (the chip comes back); Reject also toasts Undo; `⌘Z` bound outside text fields (card window first, then toast) |
| 9 | S2 | Inline edit cell | Light mode error glyph on the inverse tooltip was `--danger-solid` on `--surface-inverse`, **1.41:1** (invisible); dark used a hard-coded hex outside the token block | New token `--danger-on-inverse`: **4.73:1** light, **5.75:1** dark |
| 10 | S2 | Inline edit cell | The error row's tooltip covered the "AI proposed" row's value, so that state could not be seen | Tip moves to the inline-start side of right-aligned numeric cells (slides 4px in), error row moved last |
| 11 | S2 | Text field and all fields | Dark `--field-edge` `#6E645E` measured 3.29:1 only against the field fill; against the card it sits on it is **2.98:1** | `#776C66`: 3.72:1 field, 3.37:1 card, 3.15:1 popover |
| 12 | S2 | Slider | Unfilled track `--border-strong` was **1.66:1** in both modes; dark fill and thumb edge `--primary` were **2.98:1** | `--slider-track` (3.25:1 / 3.37:1) and `--slider-fill` (6.25:1 / 9.79:1, bright green in dark) |
| 13 | S2 | Form footer, saving | Saving showed two spinners (footer left and inside Save) | One spinner: `⌘S` and the spinner share a slot in the button and crossfade, width stays; left says "Saving 2 changes" |
| 14 | S2 | Multi-select | "Overflow" wrapped the `+3` chip to a second row, defeating overflow; "With chips" and "Backspace armed" showed an empty second row because the input's 24px minimum plus padding forced a wrap | Overflow shows one chip plus `+4` on one row; input minimum 16px, padding 4px, so the caret shares the chip row until it truly runs out of room |
| 15 | S3 | Date picker | Single-date presets wrapped "End of month" onto a second row inside the 284px popover | Presets are Tomorrow, Next week, End of month (Today is `T` and the dot); one row |
| 16 | S3 | Combobox | Focusing a picked company and typing appended to the value ("Northstar Bioacm") | A picked value is selected on focus and the list opens on Recent, so typing replaces |
| 17 | S3 | AI suggestion chip | `A` and `R` were documented and shown in tooltips but not implemented; the chip could not take focus | Chip is a focusable review scope (`role="group"`, AI focus ring); `A` accepts, `R` rejects only while focus is inside it |
| 18 | S3 | AI card | No keyboard commit | `⌘Enter` inside the card applies |
| 19 | S3 | Header icon buttons | `more` and collapse had no visible tooltip | `title` added (a real tooltip primitive is C4's) |

### 22.2 Checked and left as is

- **Micro-interactions present and reduced-motion twins work:** state slot pop and crossfade, message drop, chip spring in and out, Backspace arming, select chevron and list scale, date month slide and selection pop, number nudge, checkbox fill and tick spring, radio dot, radio card linear to bulk, switch travel and press stretch, slider grow and bubble, cell editor enter and saved wash, search kbd to clear morph, undo ring. Only `transform` and `opacity` (plus `fill-opacity` for the bulk morph and the ring's `stroke-dashoffset`, which is a progress indicator, not layout).
- **Text contrast (light / dark):** muted text 6.54 / 8.88, AI tag 6.39 / 8.42, tonal CTA 5.82 / 9.84, Needs you 5.57 / 9.92, Applied 5.82 / 9.84, danger message 6.85 / 9.79, primary fill text 6.25 / 4.83. UI: focus ring 6.25 / 9.79, control line 4.50 / 6.50, switch off edge 3.82 / 5.56, warning edge 3.75 / 11.17.
- **House rules:** no em dashes in the spec or specimen, sentence case throughout, no shimmer text (skeleton rows pulse opacity only and stop under reduced motion).

### 22.3 Open (S3, for the owner)

- Dark `--primary` `#0D762F` fills (checked checkbox, switch on track, selected day) sit at **2.98:1** against the dark card. Each state is still carried by a 4.83:1 glyph or by thumb position and size, so it passes on the indicator, but a palette-level step to about `#11823A` would clear 3:1 on the fill too. This is `PALETTE.md`'s call, not this cluster's.
- Stage dot colours and company logo colours are data values set in the specimen's JS, not in the token block; the build should map stages to tokens per mode.
- The text field "Hover" demo is only slightly different from "Default" (edge `#B9ADA6` vs `#D1C7C1`). That restraint is deliberate, following Linear; raise it if testing shows people miss it.
- Header tooltips use `title`; swap in the C4 tooltip primitive when it is final.
- `chat/v2/03-spec.md` still does not exist. When it lands, re-check §17.3 against it, especially the footer layout: 02 K10 describes an equal-split CTA pair, while the brief (and this spec) puts state on the left and at most two CTAs on the right.


## Rules pass

Card anatomy follows the [workshop grammar](README.md) and the latest designer feedback. [Round 4](../HANDOFF/feedback-cards-round4/FEEDBACK.md) · [Round 5](../HANDOFF/feedback-round5/FEEDBACK.md)

- Date, range and month share one editable trigger and calendar view. The range footer applies the staged dates. See §9.3 for the interaction model.
- The menu create row uses the action tone and the inline editing table has a separate scroll region.

The [component review](qa/REVIEW.md) records the current screenshot set and verification coverage.
