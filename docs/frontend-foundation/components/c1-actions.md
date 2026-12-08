# C1. Actions and transport controls

Status: proposal for review, 7 Dec 2026. Cluster C1 of the component workshop.
Live specimen: `specimens/c1-actions.html` (light and dark, `?theme=light|dark`, `?motion=reduce`, `?demo=states` starts a recording and applies the card). Screenshots: `shots/c1-actions-light.png`, `shots/c1-actions-dark.png` (1440x2200), full page `shots/c1-actions-light-full.png`, `shots/c1-actions-dark-full.png`, and the applied-and-recording scene `shots/c1-actions-states-dark.png`. Interactions were driven in real time with puppeteer (record, pause, resume, `A` to apply, countdown pause on hover, Undo, job pause, play and buffering, `⌘J`, dictation, send to stop, segmented, split menu with `Esc`, copy, theme, reduced motion): every transition fired, no console errors.

This file is the source of truth for every shared action primitive: buttons, icon buttons, key hints, split buttons, groups, toggles, segmented controls, the Ask entry, copy, transport (record, dictate, play, send and stop, job controls), spinners, progress rings and countdowns. The chat v2 workflow adopts these as is; it does not redefine them.

Inputs read: PLAN §2, §2.1, §4, §8, §8.5, §8.6, §9; audit 05 and 06; `color/PALETTE.md` (palette v4.2.1); `chat/05-micro-interactions.md` (so the chat's copy, mic and countdown specs line up); user screenshots 1 to 18; route shots; `src/components/ui.jsx`, `src/styles/components.css`, `controls.css`, `theme.css`, `linear.css`, `Loop.jsx`, `Automations.jsx`, `Ring.jsx`; the CardShell source in `Pm-Doctor-Portal-copilot-only/.../CardShell.jsx`.

Card rules note (updated by the critic pass): `chat/v2/02-card-shell-reference.md` now exists and the cards here follow it (neutral linear domain tile, header-only collapse, tonal commit, 2 CTA footer); `chat/v2/03-spec.md` still does not. When this was first written neither existed and only `chat/v2/reference/02-dr-agent-card-replica.html` did. The scene cards in the specimen apply the five card rules from the brief (shell stroke, segregated header, body from the block kit, structured footer with at most 2 non-solid CTAs, agent text outside and above) and match the replica's rhythm (radius 12, 28px icon tile, chevron tile, 2-CTA footer).

---

## 0. What is wrong today, in one list

| # | Problem | Where |
|---|---|---|
| 1 | No `Button` component. About 679 hand-typed `.btn` strings; `sm` and `lg` "change nothing" (every button is 32) | `src/styles/components.css:1-14` |
| 2 | One 12px radius on 32px buttons, so controls look bubbly and nothing nests | `components.css:17` (`--radius-12`) |
| 3 | Primary green fill fails AA with white 14px text (3.20:1) | audit 06 §2, image 9 ("New deal") |
| 4 | A second "primary": `.btn.secondary` is a near-black slab, so two filled buttons compete (Approve on agent card, Review on the deals banner) | `components.css:31-34`; images 1, 5, 8, 11 |
| 5 | Pressed state only swaps a colour and drops the shadow. No scale, no transition token (`.12s` hard coded) | `components.css:22-24` |
| 6 | Focus: `.btn:focus-visible { box-shadow: none }` plus a modality hack; ring depends on a global rule | `components.css:25`, `main.jsx:35-37` |
| 7 | Disabled uses the native `disabled` attribute, so the reason can never be read (no tooltip, not focusable) | `components.css:46-49`, `ui.jsx:314` (`SectionSave`) |
| 8 | Loading is ad hoc: 5 spinner keyframes; Automations swaps the label to "Running" and changes width | `styles.css:1269`, `Automations.jsx:667` |
| 9 | Split button does not exist: "New job" is one button with a chevron glued on, so the click target is ambiguous | image 3, 4 |
| 10 | Segmented and tabs share one style; no thumb, no motion, no arrow-key roving; "Board" selected looks like a hovered ghost | `theme.css:72-75`, `ui.jsx:331-341`, image 8 |
| 11 | Toggle (`role=switch`) is used for a Record action on a meeting row. A recording is not a setting | image 6 ("Record" switch) |
| 12 | Pause and Resume are two different buttons rendered conditionally; the icon pops, the width jumps, nothing morphs | `Loop.jsx:93-94`, `Automations.jsx:361, 871` |
| 13 | Mic: icon button with `.on`, then a separate `send.stop` slab in `--text-default`; dark mode shows a white disc next to a green disc, two loud circles side by side | `ui.jsx:519-522`, `controls.css:212`, image 18 |
| 14 | Undo countdown in the chat card: a spinner glyph that looks like loading, then "6s Undo" in different weights; the ring does not count, it spins | images 14, 15 |
| 15 | Copy has no confirmation besides a toast; native `title="Copy"` | `ui.jsx:317-325` |
| 16 | "6 suggestions" uses the sparkle on a neutral button and "Review 13 changes" too; AI glyph used as decoration | images 6, 8, 13 |
| 17 | Kbd hints exist only as `⌘K` in the sidebar; no button shows its key, no `aria-keyshortcuts` | image 2 |
| 18 | `.btn.on` selected state uses `--text-disabled` as its border: selected looks disabled | `components.css:42-45` |

---

## 1. Shared rules for the whole cluster

**Geometry.** 4px grid. Heights 24 (xs icon only), 28 (sm), 32 (md, default), 36 (lg), 40 (transport lg, touch). Radius: sm 6, md and lg 8, round controls `full`. Coarse pointer: every control grows to 40 and gets a 44px hit area via `::after`.

**Type.** Button labels Manrope 600, 13/20, tracking -0.003em (lg 14/20). 600 reads crisp at 13px on Manrope's wide x-height; 500 looked thin next to icons in the specimen. Numbers, timers, speeds and keys use Geist Mono 500 with `tabular-nums slashed-zero`.

**Icons.** Iconsax at 16 (lg 18, transport skip 20). Linear by default, bulk for on, selected or done, bold only for transport glyphs at 16 or smaller (play, pause, stop, record) and the starred state. Bold transport glyphs are a deliberate extension of the house rule: a 1px outline triangle inside a 32px disc reads as a hollow outline, not a command; Apple, Material, Loom and every media player fill these glyphs.

**Optical rules.** Leading icon: left padding minus 2px (Iconsax glyphs carry 2px side bearing, so the visual inset matches the right). Trailing chevron or arrow: right padding minus 4px. Kbd cap at the end: right padding 6px (a cap is a box, it needs less air). Play glyph shifts 1px right inside round buttons (the triangle's visual centre sits left of its box). Icon to label gap 6 (sm 4, lg 8): with Iconsax bearing this renders as an optical 8, PLAN's `--space-inline-sm`.

**State swap mechanism (the reason nothing shifts).** Every label and icon that changes is a stack: all states sit in one grid cell, the widest sets the width, only one is visible. Leaving content fades out with a small exit transform, entering content fades in 40ms later with an enter transform. This gives no layout shift, no width jump, and a real morph feel using transform and opacity only.

| Swap kind | Out | In | Use |
|---|---|---|---|
| Label | opacity 0, `translateY(-5px)`, 100ms `--ease-exit` | from `translateY(5px)`, 150ms opacity + 200ms transform `--ease-enter`, 40ms delay | Save to Saving to Saved; Pause to Resume |
| Icon (slot) | opacity 0, `scale(.6)`, 100ms | from `scale(.6)`, 150 / 200ms `--ease-enter`; success uses 300ms `--ease-spring` (2.8% overshoot) | idle icon to spinner to tick |
| Transport | opacity 0, `rotate(90deg) scale(.4)` | from `rotate(-90deg) scale(.4)` | play to pause, arrow to stop, mic to wave |
| Copy | opacity 0, `scale(.6)` | from `scale(.6)`, spring | copy to copy-success |

**Motion tokens used.** `--duration-fast 100` (hover colour, press in, exits), `--duration-base 150` (swaps, menus, segment colour), `--duration-moderate 200` (enter transforms, collapse), `--duration-slow 300` (spring settles: thumb, tick, star). Easing `--ease-standard`, `--ease-enter`, `--ease-exit`, `--ease-spring`. Press scale 0.98 (labelled), 0.94 (icon and round). The release uses `--ease-spring` 150ms so the control settles back with a 2.8% overshoot instead of snapping; the press in uses 100ms `--ease-standard`.

**Reduced motion** (`prefers-reduced-motion` or `html[data-motion=reduce]`): every transform token becomes `none`, press scale 1, spring becomes standard, durations cap at 150ms. Opacity crossfades stay (they carry meaning). Spinners render a static three-quarter arc; pulses stop (static dot plus the word); countdown rings step once per second instead of sweeping; the error shake is removed (colour, icon and label change still say "failed").

**Focus.** 2px solid `--ring` outline, 2px offset, never animated, never AI coloured. Inset (offset 0) inside segmented and toggle groups, where the thumb would clip it.

**Edges.** Outline borders (`--border-strong`, 1.7:1 on white) are decorative: the label identifies the control, so WCAG 1.4.11 does not require 3:1 there. Every focus ring (5.3:1 or more), state dot, record dot and icon-only glyph clears 3:1 in both modes; every label clears 4.5:1 in every state except disabled (exempt).

**Disabled.** Never the native attribute on an action. `aria-disabled="true"` keeps it in the tab order, `disabledReason` renders in the tooltip ("Connect Gmail first"). Fill `--muted`, text `--foreground-subtle`, border `--border`, no shadow, `cursor: not-allowed`. H3 still holds: a form submit is never disabled.

**Loading timing** (PLAN 8.6): under 300ms the pressed state holds and nothing new appears; at 300ms the slot swaps to the spinner; the spinner stays at least 400ms; the label changes to the busy word only after 1s for actions with no icon slot. Success holds 1500ms then returns to idle. Error stays until the next press (Retry), and focus never moves.

**Tooltip.** Inverse surface (`--surface-inverse`), radius 6, 4 by 8 padding, Manrope 500 12/16, kbd caps inside. Opens 400ms after hover, at once on keyboard focus; enter 150ms opacity + `translateY(2px)` + `scale(.97)` from the anchor side; exit 100ms opacity, no delay. One provider, skip delay 300ms. Tooltips are `aria-hidden`; the control's accessible name and `aria-keyshortcuts` carry the same facts.

---

## 2. Button

### 2.1 Current Raya
`.btn` in `components.css:16-49`: one height (`--btn-h` 32, sizes are no-ops), radius 12, two filled variants (green `primary` and near-black `secondary`), disabled via `disabled`, pressed is a colour swap, `.on` borrows `--text-disabled`. Images 1, 5, 7, 8 and 11 show it: a black "Approve" on an agent card next to a green "New job", "Review" black slab on a banner, outlined Reject and Approve at equal weight under every change (image 7).

### 2.2 Benchmark

| Product | What it does well | Detail worth taking |
|---|---|---|
| Vercel Geist | Strict variant set (default, secondary, tertiary, error, warning), prefix and suffix slots, `loading` keeps the button focusable and announces busy, disabled must pair with a tooltip | Disabled only when the action is impossible right now, with a reason ([Geist button](https://vercel.com/geist/button)) |
| Linear | 28 and 32px controls, radius 6, weight 500, subtle 1px inner highlight on the filled button, shortcut shown in tooltips, never on every button | Restraint: one accent fill per view, everything else neutral |
| Apple HIG | Four emphasis levels: filled, tinted, gray, plain; roles destructive and cancel; activity indicator replaces content inside the button; 44pt targets ([HIG buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)) | "Tinted" is the missing middle tier Raya needs for cards |
| Material 3 | State layers at fixed opacities (hover 8%, focus and press 10%) on top of any container colour, so every variant gets consistent feedback | One state recipe for all variants |
| Claude.ai | Very quiet chrome: almost every button is ghost or outline; the only filled control is Send; the copy button swaps its icon to a check in place | The confidence of having almost no filled buttons |
| Raycast | Primary action always shown with its key (`↵`) in the footer; secondary actions behind `⌘K` | Key hint as part of the primary, not a tooltip |

### 2.3 Raya target

**Anatomy (md).** Height 32, radius 8, padding x 12 (10 with leading icon, 8 with trailing chevron, 6 with trailing kbd), gap 6, icon 16, label 13/20 600. Leading slot is a 16x16 swap stack (idle icon, spinner 14, tick-circle bulk 16, warning-2 16). Label is a swap stack. Optional trailing icon or kbd group.

**Sizes.** sm 28 (r6, px10, gap 4), md 32 (r8, px12, gap 6), lg 36 (r8, px14, gap 8, label 14/20, icon 18). Coarse pointer 40.

**Variants and tokens.**

| Variant or theme | Use | Rest | Hover and press |
|---|---|---|---|
| Solid | Page and modal commit | `--primary`, `--primary-foreground` | `--primary-hover`, `--primary-press` |
| Tonal | Card commits and inline actions | `--brand-soft`, `--brand-fg` | `--brand-soft-hover`, `--brand-soft-press` |
| Outline | Supporting action | `--card`, `--foreground`, hairline edge | `--muted`, `--accent` |
| Ghost | Toolbar or compact action | Transparent, `--secondary-foreground` | `--accent`, `--accent-press` |
| Link | Inline action | `--foreground`, hairline underline | Visible underline and a quiet pressed opacity |
| Destructive | Confirm a destructive action | `--destructive`, `--destructive-foreground` | `--destructive-hover`, `--destructive-press` |
| Destructive quiet | Decline, reject or remove | `--destructive-soft-foreground` | `--destructive-soft`, `--destructive-soft-hover` |
| AI | Ask about an item or start a draft | Outline with an `--ai-fg` glyph | Outline state with the AI glyph |

AI action is neutral by rule (PLAN 8.5 A6 and N1, PALETTE §6: "no AI-coloured buttons"). The AI shows in the glyph, the decision stays human. Tonal replaces the old near-black secondary as the "strong but not page-primary" tier, which fixes problem 4 and gives cards their CTA without breaking P2 or the card rule "never a solid primary in a footer".

**States** (all in the specimen grid, 8 variants x 8 states):

| State | Visual | Icon | Motion | Reduced |
|---|---|---|---|---|
| Default | as above | idle icon, linear | | |
| Hover (`@media (hover:hover)` only) | hover fill or border | directional icons (arrow-right, chevron in "Open deal") nudge `translateX(4px)`; AI mark rotates 18° | colour 100ms `--ease-standard`; transform 150ms | colour only |
| Pressed | pressed fill | | `scale(.98)` 100ms in; release 150ms `--ease-spring` | no scale |
| Focus-visible | 2px `--ring` outline, offset 2 | | none (rings never animate) | same |
| Disabled | flat muted, subtle text, no shadow | same icon, subtle | none | same |
| Loading | fill unchanged | slot: icon out (`scale .6`, 100ms), spinner 14 in (150ms, after 300ms delay) | spinner rotates 800ms linear | static arc |
| Success | fill unchanged | tick-circle bulk, in `--brand-fg` on light variants, `currentColor` on solid | spring pop 300ms; label crossfades "Save view" to "Saved" | crossfade only |
| Error | fill unchanged; label "Retry" | warning-2 linear in `--destructive-soft-fg` (on solid: currentColor) | 300ms shake: `translateX` -3, 3, -2, 1, 0 | no shake |

Label-only async buttons (no icon) cannot grow a slot without shifting. They overlay a centred 14px spinner and fade the label to 0 (label keeps the width); success and error show only the new word.

**Keyboard and ARIA.** Native `<button type="button">`. `aria-busy="true"` while loading; `aria-disabled` plus reason; `aria-keyshortcuts` when a key exists. Result announced once through the polite region ("Saved", "Failed. Retry is ready.").

**Copy.** At most 3 words, verb first, sentence case, the object named when ambiguous ("Delete 3 deals", "Apply 2"). Busy words are present participles ("Sending"), done words past ("Sent"), failure is always "Retry".

**Better than the benchmarks.** Geist and Linear swap to a spinner; Raya's slot carries all four states as one width-locked stack, so success and error are first-class and nothing jumps. Apple's tinted tier exists here as Tonal, which is also the card CTA. The keyboard press is mirrored on the button (2.4), which none of the six do.

---

## 3. Icon button, toggle, copy

### 3.1 Current Raya
`.icon-button` has four separate hover and active rule sets (`system.css:21-25, 306`, `theme.css:64`, `linear.css:39-40, 67-68`), `title=` tooltips (508 native titles), `aria-pressed` styled as `.on` with the same grey as hover. `CopyField` copies with a toast only (`ui.jsx:317-325`). Chat toolbar (image 14) shows copy, retry, thumbs at 16px with no hover pad.

### 3.2 Benchmark
- **Material 3 icon buttons**: standard, filled, tonal, outlined; toggle icon buttons switch outlined glyph to filled glyph when selected ([M3 icon buttons](https://m3.material.io/components/icon-buttons)).
- **Claude.ai**: copy swaps to a check for about 2s, no toast; thumbs fill when chosen (observed).
- **ChatGPT**: copy, read aloud, thumbs; the selected thumb stays filled; tooltips appear quickly with a short delay (observed).
- **Linear**: 28px icon buttons, radius 6, tooltip with the shortcut, hover pad `--accent` (observed).
- **Apple HIG**: SF Symbols switch to `.fill` for the on state of a toggle.

### 3.3 Raya target
**Sizes.** xs 24 (r6, icon 14; inline in rows), sm 28 (r6, icon 16), md 32 (r8, icon 16), lg 36 (r8, icon 20). Round variant for transport only.
**Variants.** Ghost (default: `--muted-foreground`, hover `--accent` pad and `--foreground` icon), Outline (card fill, `--border-strong`, `--shadow-xs`).
**Toggle icon button** (`aria-pressed`). Off: linear, `--muted-foreground`. On: bulk glyph, `--foreground`, `--accent` pad. The glyph swap is the icon swap (scale .6 out, spring in, 300ms). Star is the exception: on is `star` bold 16 in `--warning-solid #BB732B` (dark `#F1CB8D`), no pad; the shape change carries the state, colour is extra.
**Copy button.** `copy` linear to `copy-success` (Iconsax) in `--brand-fg`, spring in, tooltip text changes to "Copied" and is forced visible, `announce("Copied")`, reverts after 1500ms with a 150ms crossfade. Error (clipboard blocked): `warning-2` in `--destructive-soft-fg`, tooltip "Couldn't copy" and the value is selected so `⌘C` works. Labelled copy ("Copy link") uses the button stack: `link-2` to tick-circle bulk, "Copy link" to "Copied". No toast: the confirmation sits where the eye is.
**Press.** `scale(.94)` 100ms; release spring 150ms.
**ARIA.** Required `aria-label`; toggles `aria-pressed`; tooltip text equals the label plus key.
**Better.** M3 and Apple swap glyphs instantly; Raya morphs them with a spring and uses bulk (two-tone) instead of a solid fill, which keeps the on state calm at 16px. Copy confirms in place with the exact Iconsax glyph that means "copied", not a generic check.

---

## 4. Button with key hint

### 4.1 Current Raya
Only `⌘K` in the sidebar search row (image 2). Shortcuts are listed in a sheet (`Shortcuts.jsx`) but no control shows its key.

### 4.2 Benchmark
Raycast shows `↵` on the primary and `⌘K Actions` in every footer. Linear puts keys in tooltips and menus, never on every button. Superhuman and Linear both teach keys at the moment of use. Vercel's command menu right-aligns key caps in rows.

### 4.3 Raya target
**Kbd cap.** 18 high, min width 18, padding 0 4, radius 4, Geist Mono 500 11/16. Light: `--card` fill, 1px `--border`, base `inset 0 -1px 0 --border-strong` (a key has a bottom edge). Dark: `#2E2722` fill, `#473F3A` edge, `#160F0B` base. Multi-key: one cap per key, 2px apart (`⌘` `↵`). On solid: `rgb(255 255 255/.16)` fill, white text; on tonal: white 55% fill, `--brand-fg` text and edge.
**When a button shows its key.** Only the view's primary action and at most one card or footer action that owns a bare key (Apply `A`). Everything else shows the key in its tooltip (P5).
**Micro-interaction: the key press is mirrored.** When the user presses the key, the button goes to its pressed state and the cap sinks 1px (`translateY(1px)`, base shadow removed) for 120ms, then the action fires. The user sees which control their key hit. Reduced motion: the cap still loses its base shadow, no travel.
**ARIA.** `aria-keyshortcuts="A"` or `"Meta+Enter"`; caps are presentational.
**Better.** Raycast shows the key, Linear hides it; Raya shows it only where it pays and makes the keyboard visible on the control itself.

---

## 5. Split button

### 5.1 Current Raya
"New job ▾" (images 3 to 5) is one button: the whole pill opens a menu or runs the default, the user cannot tell which.

### 5.2 Benchmark
Material 3 split button (2025) separates the leading action and a trailing menu segment with a 2px gap and rotates the chevron when open. GitHub's "Merge pull request ▾" and Gmail's "Send ▾" (schedule send) separate the trailing segment with a divider. Apple's pull-down button keeps the menu on the trailing segment.

### 5.3 Raya target
**Anatomy.** Main segment (normal button) + trigger segment 28 wide (sm 24), same height, shared radius on the outer corners only. Divider: outline uses the shared 1px `--border-strong` edge; solid uses `inset 1px 0 0 rgb(0 0 0/.22)` on the trigger (reads as a cut, not a line). Chevron `arrow-down-2` 16.
**States.** Hover lights only the hovered segment. Open: trigger holds its pressed fill, chevron rotates 180° (150ms `--ease-standard`). Menu: popover radius 12, 4px inset, items 32 high radius 8 (concentric), `--shadow-md`; enters opacity + `scale(.97)` + 4px travel from the trigger corner, 150ms `--ease-enter`; exits opacity 100ms. Disabled: both segments flat with the reason on hover. Loading: main segment's slot spins; trigger stays usable.
**Keyboard.** Two tab stops. Trigger: `Enter`, `Space` or `↓` opens and focuses the first item; arrows and typeahead move; `Esc` closes and returns focus to the trigger.
**ARIA.** `role="group"` with a label; trigger `aria-haspopup="menu"`, `aria-expanded`, label "More ways to send recap".
**Copy.** Main is the default verb ("Send recap"); menu items are variants ("Schedule send", "Edit recap first", "Copy as text"), with their keys right aligned.

---

## 6. Button group

**Current.** Ad hoc rows; the deals view mixes `Filter`, `Sort` and view pills at different heights (image 8).
**Benchmark.** Geist groups attach with shared edges; Linear's pager ("2 of 14" with up and down) is a compact attached group; M3 connected button groups.
**Target.** Attached group: outline buttons or icon buttons share 1px edges (`margin-left: -1px`), radius only on the outer corners, one `--shadow-xs` on the group, hovered or focused child raised (`z-index`) so its edge and ring are never clipped. Counts inside a group are mono 12/16 in `--muted-foreground` ("2 of 14"). Spaced group: gap 8 for related actions (Cancel, Save changes), 16 between clusters (PLAN 4.4.1 rule 4). A group never mixes solid and outline when attached.

---

## 7. Toggle and toggle group

**Current.** `Toggle` is a switch only (`ui.jsx:247`), also used for actions (image 6, Record). `Segmented mode="pressed"` doubles as a toggle group.
**Benchmark.** Apple: switches are for settings, not actions. M3: toggle buttons fill when selected. Linear's display options use pressed chips with a check.
**Target.**
- **Toggle** (single pressed button): see icon toggle in 3.3; a labelled toggle uses the same pad and glyph rule.
- **Toggle group** (multi): track 32 high, `--secondary` fill (dark `--surface-sunken` with a `--border` inset), radius 8, 2px inset, items 28 high radius 6, gap 2. Each item owns its own pad (card fill, `--shadow-xs`, 1px hairline) that scales in from `.92` with the spring (300ms) and fades in 100ms; the icon swaps linear to bulk. Unpressed text `--muted-foreground`, pressed `--foreground`.
- **Why it differs from segmented:** segmented has one thumb that travels (one choice); a toggle group has a pad per item that pops in place (many choices). The motion itself tells the user which kind of control it is.
**ARIA.** `role="group"` with a label, each item `aria-pressed`. Tab enters the group, arrows move between items (roving), Space toggles.

---

## 8. Segmented control

### 8.1 Current Raya
`Segmented` (`ui.jsx:331-341`) renders a row of buttons; selected uses `--bg-selected`, the same treatment as a hovered tab (`theme.css:72-75`); every item is a tab stop (audit 06 §2: breaks the radiogroup pattern); no thumb. Image 8: "Table, Board, Form" reads as three ghost buttons with one slightly grey.

### 8.2 Benchmark
Apple: equal-width segments, a raised thumb that slides with a spring. M3 segmented button: 40dp, full radius, the selected segment gains a check icon in place of its icon ([M3 segmented](https://m3.material.io/components/segmented-buttons)). Linear view switcher: compact 28px track, thumb with a 1px border. Vercel Geist "Switch" control: tabs-like thumb on a muted track.

### 8.3 Raya target
**Anatomy.** Track 32 (sm 28), radius 8, 2px inset, fill `--secondary #F2EBE6` with an inset `--border-soft` hairline (dark: `--surface-sunken #160F0B` with a `--border` inset, so the track sinks below the card). Items equal width (`grid-auto-columns: 1fr`), 28 high, radius 6 (concentric), padding x 12, label 13/20 600, optional icon 16, gap 6. Thumb: `--card` (dark `--surface-raised #2E2722`) with `0 0 0 1px rgb(40 32 27/.07)` and `--shadow-xs` (dark: inset 1px `--border-strong`).
**Selection motion.** Thumb `translateX(index x 100%)`, 300ms `--ease-spring` (it lands with a 2.8% overshoot, the one place a spring belongs, per audit 06). Label colour 100ms. Icon swaps linear to bulk. Equal widths are what make a transform-only thumb possible; variable widths would need width animation, which the house rule forbids.
**States.** Hover on an unselected item: text to `--foreground` (no pad, the thumb is the only surface). Focus: inset ring on the item. Disabled option: `--foreground-subtle`, tooltip with the reason, skipped by arrows. Icon-only: 10px x padding, label in tooltip and `aria-label`.
**Keyboard and ARIA.** `role="radiogroup"` with a label; items `role="radio"`, `aria-checked`, roving tabindex; `←` `→` move and select (skipping disabled), `Home` `End`. When it switches panels it becomes `tablist` semantics (same visuals).
**Reduced motion.** Thumb jumps; colours crossfade 100ms.
**Better.** Apple's thumb, M3's semantics, Linear's density, and the bulk icon on the selected segment, which M3's added check cannot do without changing width.

---

## 9. Ask entry (the floating way into Raya)

### 9.1 Current Raya
Image 5 and 12: a 360px white pill "Ask Raya" with a mic icon floating over content at the bottom centre, no shortcut shown, no AI mark, no states. The Velora house rule says "no FAB"; this is the one sanctioned floating entry, shaped as a pill with a label, not a round FAB.

### 9.2 Benchmark
ChatGPT and Claude: the composer is the entry, the focused state is a stronger border. Gemini: the new voice input replaces the field with a waveform and offers Stop or Send ([9to5Google](https://9to5google.com/2026/03/19/gemini-voice-input-redesign/)). Notion AI and Linear "Ask": an inline pill with a shortcut. Raycast: a bar with the key always visible.

### 9.3 Raya target
**Anatomy.** A `div` pill 44 high, 360 wide, radius full, `--popover` fill, 1px `--border`, `--shadow-md`. Inside: an `ask-main` button (mark `magic-star` linear 16 in `--ai-fg`, label "Ask Raya" 14/20 500 `--muted-foreground`) and a tail (kbd `⌘ J`, or a Stop icon button while working). The tail is a sibling, never nested in the button.
**States.**

| State | Look | Motion |
|---|---|---|
| Idle | as above | |
| Hover | border `--border-strong`, `--shadow-lg`; mark turns 18° | 150ms shadow, 200ms mark `--ease-enter` |
| Pressed | `scale(.98)` | 100ms, spring release |
| Focus | ring on the pill (`:has(:focus-visible)`) | none |
| Open | pill fades and scales to .97; the composer (560, radius 16) rises from the pill's origin: opacity + `translateY(8px)` + `scale(.97)` to rest, 200ms `--ease-enter`; exit 150ms. The composer's 1px border is `--ai-gradient`, the one sanctioned gradient use | |
| Working | label crossfades to "Drafting a recap" with the 6px `--ai-solid` working dot (opacity pulse 1.6s, the one allowed perpetual motion); tail becomes Stop (`stop` bold 12, `Esc`) | label swap |
| Ready | dot stops (static `--ai-solid`), label "Recap ready", tail back to `⌘ J`; clicking opens the answer | swap |
| Error | `warning-2` replaces the mark, label "Couldn't draft the recap" in `--destructive-soft-fg`, ghost Retry in the tail | swap |

**Keyboard.** `⌘J` toggles (Windows fallback per PLAN 9.3 risk), `Esc` closes and returns focus to the pill, `Enter` sends, `Shift Enter` new line. ARIA: `aria-haspopup="dialog"`, `aria-expanded`, `aria-keyshortcuts="Meta+J"`; working and ready announced politely once.
**Better.** It carries the background job's state (working, ready, error) in the same object the user used to ask, so nobody hunts for the answer; ChatGPT and Claude lose the thread once you scroll away.

---

## 10. Transport controls

Shape rule: round means time-based media or capture (record, play, dictate, send and stop). Rectangular means a decision or a job control. This is what separates "Pause the recording" from "Pause the job" at a glance.

### 10.1 Current Raya
- Recording a meeting is a settings switch (image 6). No timer, no pause, no saved state.
- Dictation: mic icon button turns `.on`; the stop slot is a separate white disc in dark mode (image 18); the timer `0:16` and dots sit loose to the left.
- Job and loop controls: `Run now`, `Pause`, `Resume` are three conditionally rendered buttons (`Loop.jsx:92-94`); icons pop, widths jump, `Resume` confirms in one place and not another (`Journeys.jsx:165`).
- Undo countdown in chat cards: a spinning glyph plus "6s" (images 14, 15).

### 10.2 Benchmark

| Product | Detail |
|---|---|
| Loom | Recording bar: red record, pause (bars), restart, delete (trash), and a "finish" check; a 3, 2, 1 countdown before capture; timer always visible in mono-like digits (observed) |
| Otter | Record button pulses; Pause and Stop beside a live timer; transcript streams below while recording (observed) |
| ChatGPT dictation | Mic turns into a waveform with cancel (X) and confirm (check) controls; the waveform can toggle the live transcript ([aiuxplayground](https://aiuxplayground.com/gallery/chatgpt-dictation-mode), [TechCrunch](https://techcrunch.com/2025/11/25/chatgpts-voice-mode-is-no-longer-a-separate-interface/)) |
| Gemini | Voice input as a waveform; Stop returns you to the box with the text; a pulsing Send submits ([9to5Google](https://9to5google.com/2026/03/19/gemini-voice-input-redesign/)) |
| Claude.ai | Send (arrow up) becomes a filled square Stop while the reply streams; same slot, same size (observed) |
| Apple HIG and Material 3 | Filled play and pause glyphs; play is optically offset; skip 15 uses an arc with the number inside |

### 10.3 Raya target

**Record (capsule, 32; lg 36).** Idle: outline capsule, a 16px ring (1px `--muted-foreground`) holding an 8px `--rec` dot (light `#C2362F`, 5.4:1 on white, 5.0:1 on the recording fill; dark `#F0806A`, 6.5:1 on the card), label "Record". Hover: dot scales 1.25 with the spring. Starting (permission prompt, under 1s): spinner 14, "Starting". Recording: capsule turns `--destructive-soft` with `--destructive-line` edge and `--destructive-soft-fg` text; the ring disappears, the dot pulses (opacity 1 to .3, 1.6s; P4 allowlist addition: a live recording must be visible to everyone in the call); label is the mono timer `00:12`. Paused: neutral `--secondary` capsule, `pause` bold 12, frozen timer. Saving: spinner, "Saving". Saved: `--brand-soft` capsule, tick-circle bulk, "Saved". Blocked: `microphone-slash` in `--destructive-soft-fg`, "Mic blocked", clicking opens the fix. The capsule is the one control that changes width: its state change already reflows the bar (the recorder controls enter at the same moment), so it sizes to the current label at once and only the content crossfades. Every other control in this file is width locked. Beside it, once recording: a 5-bar live level meter (2px bars, 2px gap, `scaleY` from the input level every 90ms; reduced motion: static bars at mid height).

**Recorder controls.** Transport stays in the card body; decisions live in the card footer (card rule 4). Body: the capsule, the live level meter and Pause and Resume (round 32 outline, `pause` bold 12 morphs to `play` bold 14 with the rotate swap, key `P`; enters with opacity + `translateX(-4px)`, 150ms). Footer left: a crossfading meta stack (Notes, tasks and CRM changes land when you finish / Capturing / Paused / Saving / 12 lines and 1 task sent to Acme Corp `16:31` / Recording discarded with the 8s ring). Footer right: ghost Discard (`Esc`) and tonal Done (`⌘ ↵`) while live; ghost Undo (`⌘ Z`) for 8s after a discard, which restores the take paused; outline Open notes once saved. Hidden CTA groups leave the tab order (`visibility`), not just the eye. Header status chip mirrors it: Ready, Recording, Paused, Saved.

**One owner per key.** While a capture is live, `⌘ ↵` belongs to Done, not the page primary: Send recap's key caps fade out (150ms opacity) for as long as the key is taken, and come back when the take ends. A key hint on screen must always be true.

**Dictation mic (round 32, ghost).** Idle: `microphone-2` linear `--muted-foreground`. Hover: `--accent` pad. Listening: the disc takes a calm `--accent` pad with a 1px `--border-strong` edge (hover `--accent-press`), the glyph morphs (rotate swap) into a 4-bar live waveform in `--foreground` (10.7:1 light, 13.5:1 dark). It never fills with ink: Send is the composer's only filled disc, so two loud circles can never sit side by side (problem 13); a mono timer fades in to its left (`translateX(-4px)` to 0, 150ms). Hover while listening (on pointer move, so the click that started listening does not instantly show Stop): the waveform fades and a `stop` bold 12 square scales in, tooltip "Stop  Esc": the button always previews what a click will do. Transcribing: `--accent` disc with a spinner 14 (under 1s typically). Error: `microphone-slash` on `--destructive-soft`, caption names the fix. Stop by click, `Esc` or Send; text lands in the box and nothing sends by itself (Gemini's lesson).

**Play and pause (round 40 ink in players, 32 elsewhere).** `--foreground` disc, glyph `--background`. Play bold 16 shifted 1px right; pause bold 14. Morph: rotate swap (out `rotate(90deg) scale(.4)`, in from `rotate(-90deg) scale(.4)`, 200ms `--ease-enter`). Buffering: glyph shows pause, a spinner ring sits 6px outside the disc. Ended: `refresh` linear (replay). Disabled: muted disc. Keys: `Space` play and pause, `←` `→` 5s on the scrubber, skip buttons 15s. Skip 15 icons (`backward-15-seconds`, `forward-15-seconds`, 20px) twist ∓24° on press and spring back 300ms. Speed is a ghost text button cycling `1x`, `1.5x`, `2x` in mono with a label swap. Scrubber: 4px track `--track`, fill `--foreground` drawn with `scaleX` (transform only), knob appears on hover.

**Send and stop (round 32, the composer's last slot).** Empty: `--secondary` disc, `arrow-up` in `--foreground-subtle`, no hover. Ready: `--primary` disc with solid edge. Working: the same slot becomes a `--foreground` ink disc with `stop` bold 12 (rotate swap), label "Stop", key `Esc`. Error: `--destructive-soft` disc with `refresh`, "Retry". One slot, one size, three meanings: the colour, the glyph and the label all change.

**Job controls (rectangular, sm 28).** Running: outline "Pause" (`pause` bold 12) plus ghost "Stop" (`stop` bold 12). Paused: the same button morphs to "Resume" (`play` bold 13); Pause is safe, so it acts at once with Undo; Resume of a job that sends confirms who continues (keep `TurnOn` rule). Skip step: xs icon button `next` beside the current step, nudges 3px right on press. Stopping: Stop's slot spins. Stopped: Pause button becomes "Restart" (`refresh`), Stop leaves. Done: chip "Done" with tick-circle bulk, ring morphs to the tick. Working chip uses the 6px `--ai-solid` dot and the job's determinate ring is drawn in `--state-working` (it is AI work in progress); paused turns the ring `--state-paused`; done morphs it into tick-circle bulk in `--brand-fg` (only Working maps to AI, PLAN 8.5 N4).

**Cancel and done** in any capture flow: Cancel is a ghost `close` icon with `Esc`; Done is tonal with tick-circle and `⌘ ↵`. Never a solid primary inside a recorder card.

**ARIA.** Toggle-like transport uses `aria-pressed` (mic) or a changing `aria-label` (play/pause: "Play", "Pause"); recording capsule is `aria-label="Recording, 00:12"` with the timer not announced every second; state changes announced once ("Recording", "Paused", "Recording saved"). Scrubber is `role="slider"` with value text.

**Better.** Loom and Otter have the controls; Raya adds the hover-to-stop preview on the mic, a single morphing slot for send and stop, a capsule that is the timer, and one shape language (round for media, rectangle for jobs) so pause means one thing per shape.

---

## 11. Spinners, progress rings and countdowns

**Spinner.** 14 (in buttons), 16, 20. SVG circle track at 22% of `currentColor`, quarter arc at 100%, stroke 1.75, round caps; `rotate` 800ms linear. Reduced motion: static. One component; the 5 legacy keyframes go.

**Determinate ring (transform only).** A disc in `--track` masked to a 2px ring (2.5 for the 20px "thick" size); two half-discs rotate inside two clipped halves (right half for 0 to 50%, left for 50 to 100%). Progress moves with a 300ms `--ease-standard` transition on `transform`. No `stroke-dashoffset`, so it obeys the transform-and-opacity rule and runs on the compositor. At 100% the ring crossfades to tick-circle bulk in `--brand-fg` with the spring. Count known: always paired with words in mono ("Importing 120 of 400 rows"). In a button, the ring takes the icon slot ("Upload deck" to "Uploading" with the ring to "Uploaded").

**Undo countdown (8s, PLAN 9.6).** Inline in the card footer's left zone or a toast: ring 14 in `--muted-foreground`, past-tense fact in 600 ("Applied 2 fields"), mono seconds (`8s`, no tween), ghost "Undo" with `⌘ Z` caps. The ring depletes through the same two half-discs, rotated from one 100ms clock (transform transition 100ms linear), so ring and seconds can never drift apart. Hover or focus anywhere in the row pauses that clock, which freezes both. At 0: Undo and the ring fade (150ms), the meta becomes the fact plus the clock time ("Applied 2 fields  16:21"). Undo restores the card to pending with focus on its primary and announces "Undone. Nothing changed." `⌘Z` still works for 10 minutes after the window (PLAN 9.6).

**Send window (10s).** Same row, ring first ("Sending to Maya Patel", `3s`, Undo): the ring is the state, so it leads; on the undo row the tick leads because the change already happened.

Reduced motion: the countdown ring updates once per second, without a transition, still accurate.

**Better.** Today's chat card spins a loader that never ends; this ring counts down exactly, pauses while you decide, and leaves a timestamp, which none of the benchmarks do for undo.

---

## 12. The scene in the specimen (how they combine)

`Acme security review prep` page: header with a star toggle, an AI action "Ask about this" and the page's only solid button, a split "Send recap | ▾" with `⌘ ↵`. Main column: a recorder card (neutral stroke; capsule, live levels, pause and resume morph, Done, Discard; segmented "Notes, Transcript, Actions"; a toggle group "Raya captures"; transcript lines with hover copy). Below it, agent text outside and above an AI-proposed card (gradient stroke, header with domain tile, title, "Suggested by Sachin" provenance tag, "Needs you" chip, overflow and collapse; body of field diff rows and an evidence quote; footer with "2 fields from this call" left, ghost Dismiss and tonal "Apply 2  A" right). Press `A`: the button visibly presses, the spinner joins the slot at 300ms and holds 400ms, then old values fade, new values flash the just-changed fill (1200ms), the chip morphs to Applied and the footer swaps (old out 100ms, new in 200ms with 4px lift) to the 8s Undo countdown. Dismiss folds the card to its header with a "Not applied" chip and a ghost Bring back that never expires (nothing changed, so there is nothing to time out). The recorder card now has a real footer (meta left, Discard and Done right). Rail: an agent job card (working dot chip, determinate ring, step list with skip, Pause and Stop that morph to Resume and Restart) and a playback card (skip 15, ink play and pause, scrubber, speed, Copy link to Copied). Bottom: the Ask pill; `⌘J` opens the gradient composer with dictation and the send and stop slot; sending turns the pill into "Drafting a recap" and then "Recap ready".

---

## 12.1 Card footer states and collapse

The footer is where this cluster's primitives meet the card rules. Specimen section "Card footer states" renders all six, live:

| State | Stroke | Footer left | Footer right |
|---|---|---|---|
| Pending | AI (`--ai-stroke`) | "1 field from the call" | ghost Dismiss, tonal Apply 1 |
| Applying | AI | spinner 14 + "Writing to Salesforce" | Dismiss `aria-disabled` with reason, tonal busy |
| Undo window | AI | ring 14 + "Applied 1 field" + mono seconds | ghost Undo `⌘ Z`, outline Open deal |
| Receipt | AI | tick-circle bulk + fact + mono clock time | outline Open deal |
| Error | error (`--destructive-line`, header band `--destructive-soft`) | warning-2 + "Nothing changed"; body banner says what failed | ghost Open in Salesforce, outline Retry |
| Needs you, from a person | needs-you (`--warning-line`, header band `--warning-soft`) | "Asked" + mono time | ghost Decline, tonal Approve |

Stroke precedence: error, then AI, then needs you. An AI proposal that needs a decision keeps the AI stroke and says "Needs you" in its chip; the state stroke is for cards no agent wrote.

**Footer swap motion.** Any footer change (meta or CTAs) is a swap: old content opacity to 0 with `translateY(-4px)`, 100ms `--ease-exit`; new content from `translateY(4px)`, 200ms `--ease-enter`. If keyboard focus was in the footer it moves to the first enabled CTA of the new set. The receipt tick enters with the spring pop (scale .6 to 1, 300ms). Reduced motion: opacity only, 150ms.

**Collapse.** Collapsed means header only: body and footer fade and lift 4px (100ms exit), then the height snaps. Expand reverses it (200ms enter). No height or `grid-template-rows` animation (house rule). The chevron turns -90° in 150ms. The header keeps its chip, so a folded card still states its outcome.

## 13. Token additions this cluster needs (one block per mode)

| Token | Use |
|---|---|
| `--primary-press`, `--destructive-press` | Solid press states. |
| `--brand-soft-hover`, `--brand-soft-press` | Tonal hover and press. |
| `--accent-press`, `--border`, `--track` | Ghost press, card dividers and progress tracks. |
| `--rec` | Recording indicator. |
| `--kbd-bg`, `--kbd-fg`, `--kbd-line`, `--kbd-base` | Key cap face, text, edge and base. |
| `--ai-gradient` | AI card stroke with the same side fade as other cards. |

Conflict to rule on: PALETTE §6 and PLAN P4 allow `--ai-gradient` only on the Ask composer; the card rules in this brief give AI-authored cards a gradient stroke. The specimen uses the softened `--ai-stroke` for cards and the true `--ai-gradient` only on the composer, so both rules can stand if the owner accepts `--ai-stroke` as a second, static token.

---

## 14. Open questions

1. Accept bold transport glyphs (play, pause, stop, record) at 16 and under as an extension of the icon house rule?
2. Accept the record dot pulse as a fourth allowed perpetual motion (P4)?
3. Accept `--ai-stroke` (section 13) as the AI card stroke, keeping `--ai-gradient` for the composer only?
4. Dark-mode solid hover goes darker, because a lighter green fails 4.5:1 with off-white text. Accept, or move dark primary text to near-black on a lighter green?
5. Mic shortcut: still none (chat 05 Q3). The specimen uses `Esc` to stop only.

## 15. Sources
- Vercel Geist, Button: https://vercel.com/geist/button
- Apple Human Interface Guidelines, Buttons: https://developer.apple.com/design/human-interface-guidelines/buttons
- Material 3, Segmented buttons: https://m3.material.io/components/segmented-buttons ; Icon buttons: https://m3.material.io/components/icon-buttons
- ChatGPT dictation teardown: https://aiuxplayground.com/gallery/chatgpt-dictation-mode
- TechCrunch, ChatGPT voice in chat (Nov 2025): https://techcrunch.com/2025/11/25/chatgpts-voice-mode-is-no-longer-a-separate-interface/
- 9to5Google, Gemini voice input redesign (Mar 2026): https://9to5google.com/2026/03/19/gemini-voice-input-redesign/
- Claude.ai, Linear, Raycast, Loom, Otter: observed product behaviour, not fetched pages; sizes marked as observed are approximate.

---

## Critic

Critic pass, 7 Dec 2026. Method: read this spec, the specimen source and `chat/v2/02-card-shell-reference.md`; re-shot light and dark at 1.5x to 3x on the scene, button grid, transport grid, Ask and the new footer section; drove every flow in real time with puppeteer in light, dark and `?motion=reduce` (record, `P`, `A`, `⌘ ↵`, `Esc`, `⌘ Z`, collapse, Dismiss, Bring back, `⌘J`, dictation with text in the box). No console errors after the fixes. Contrast measured on 52 text and UI pairs in both modes (script in the critic's scratchpad); every label is 4.5:1 or better, every glyph, ring, dot and focus ring 3:1 or better. No em dashes, no shimmer, sentence case throughout.

New shots: `shots/c1-actions-critic-light.png`, `shots/c1-actions-critic-dark.png` (1440x2200, same Chrome command), full page `c1-actions-critic-light-full.png` and `-dark-full.png`, the live scene with a paused take and an applied card in its Undo window `c1-actions-critic-scene-light.png` and `-dark.png`, and the new footer states `c1-actions-critic-footers-light.png` and `-dark.png`.

Overall verdict. The primitives are strong: the button state matrix, width-locked swap stacks, rotate-morph transport, the transform-only countdown ring and the key-mirroring press are better than the cited benchmarks and look crafted in both modes. The weak spots were all where primitives meet a card or a second control: the card rules, a few state changes that snapped, and one repeat of the exact dark-mode problem the user flagged.

### Findings

| # | Sev | Finding | What changed |
|---|---|---|---|
| 1 | S2 | Card rule 4 broken on the recorder card: no footer zone, and the Done and Discard CTAs lived in the body next to the transport | Recorder card now has a real footer: crossfading meta on the left (Notes land when you finish, Capturing, Paused, Saving, 12 lines and 1 task sent to Acme Corp, Recording discarded), ghost Discard and tonal Done on the right; Open notes once saved. Transport (capsule, levels, Pause and Resume) stays in the body like the player card |
| 2 | S2 | `⌘ ↵` was shown on two controls at once (Done and Send recap) and the key went to Send recap, so the on-screen hint on Done lied | One owner per key: while a take is live `⌘ ↵` presses Done (mirrored press) and Send recap's caps fade out; they return when the take ends. Rule added to §10.3 |
| 3 | S2 | Dictation listening filled the mic with ink. In dark mode with text in the box this put a white disc next to the green Send disc, the exact "two loud circles" problem 13 | Listening is now a calm `--accent` pad with a `--border-strong` edge and a `--foreground` waveform. Send stays the only filled disc. §10.3 updated |
| 4 | S2 | Collapse animated `grid-template-rows` (layout, breaks the transform and opacity rule) and kept the footer visible, so a "collapsed" card was not header only | Collapse is now header only: body and footer fade and lift 4px (100ms exit), height snaps; expand is the reverse at 200ms. Chevron turns -90°. Folded header drops its bottom rule and rounds its corners. §12.1 |
| 5 | S2 | Footer state changes snapped: Apply to Undo window, window expiry to receipt, Undo back to pending, job label and meta, Ask tail, ring to tick all swapped `innerHTML` with no motion | One `swap` helper everywhere: old out 100ms (opacity, -4px), new in 200ms (opacity, +4px to 0), keyboard focus kept in the zone. Ring to tick and import tick now spring-pop (300ms). Reduced motion: opacity only |
| 6 | S2 | Apply had no loading state: a CRM write jumped straight to Applied | Apply follows PLAN 8.6: pressed state holds, spinner joins the slot at 300ms, holds 400ms, then the applied swap. Dismiss is `aria-disabled` while it writes |
| 7 | S2 | Buffering ring rendered as a heavy 4.8px smudge, off centre by 1px (a 16px spinner scaled to 44px inside the padding box) | Dedicated thin buffer ring (2px stroke, 16% track) sized to the disc with a 5px gap. Verified at 3x in both modes |
| 8 | S2 | Card rule 1 only half demonstrated: needs-you and error strokes were defined in CSS but never rendered, and no precedence was stated | New specimen section "Card footer states": pending, applying, Undo window, receipt, error (error stroke and tinted header band, banner, Retry is live) and a human needs-you card (state stroke). Precedence stated: error, then AI, then needs you. §12.1 |
| 9 | S2 | Discard on a live take was a one-way door (spec promised an 8s Undo, specimen did not have one) | Discard (click or `Esc`) puts the footer into "Recording discarded" with the 8s countdown ring and ghost Undo `⌘ Z`, which restores the take paused with its timer |
| 10 | S2 | Dismiss ran an 8s countdown for an action that changed nothing, then left an empty footer | Dismiss folds the card to its header with a "Not applied" chip and a ghost Bring back that never expires (matches chat v2 §9.4 Declined) |
| 11 | S3 | AI card's domain tile was AI tinted, a fourth AI signal beside stroke, header band and provenance tag; chat v2 R3 and c7 keep tiles neutral | Tile is neutral; domain glyphs are linear at rest (house icon rule) |
| 12 | S3 | Agent face tile used a hard-coded colour | `--face-bg` and `--face-fg` added to both mode blocks (§13) |
| 13 | S3 | Hidden recorder controls kept their tab stops (opacity only) and `P` could fire on a hidden button | Hidden groups use `visibility` after their fade; key routing checks a control is actually live |
| 14 | S3 | Spec grid headers with no text sat shorter, so the header rule stepped in the Skip row | Header cells stretch |
| 15 | S3 | Job Stop vanished with `visibility` (snap) | Fades out with the shared `gone` class |

### Left as is, with reasons
- S3. Skip 15 glyph numerals are tiny at 20px. That is how Iconsax draws them; production should use the real glyph and check it at 20 and 24.
- S3. Ask "Recap ready" differs from "Working" by pulse, tail and label, not by the dot. Acceptable (never colour alone), but the chat v2 workflow may want an Open affordance in the tail.
- S3. Solid and tonal Error keep their fill (Geist does the same). The label says Retry and the glyph changes, so state is not colour alone.
- Open question for the lead, unchanged: `--ai-stroke` naming differs across clusters (`--ai-stroke` here and in c7, `--card-stroke-ai` in c4). Pick one name before build.

### Benchmarks, after the pass
- Claude.ai send and stop: matched (one slot, one size); Raya adds the error state and a hover preview on the mic.
- ChatGPT and Gemini dictation: Raya's calm listening pad plus hover-to-stop is quieter than ChatGPT's inverted bar and keeps Send the only loud control.
- Loom and Otter recorders: Raya now beats them on recoverability (8s Undo on discard, paused restore) and on decisions living in one predictable footer.
- Geist and Linear buttons: still ahead on state completeness (success and error first class, width locked) and on key truthfulness (one owner per key).


## Rules pass

Card anatomy follows the [workshop grammar](README.md) and the latest designer feedback. [Round 4](../HANDOFF/feedback-cards-round4/FEEDBACK.md) · [Round 5](../HANDOFF/feedback-round5/FEEDBACK.md)

- The tone matrix shows solid, tonal, outline, ghost and link for primary, neutral, error, success, warning and AI.
- The state matrix can scroll inside its panel at smaller widths. Press and focus treatments use the same sizing across tones.

The [component review](qa/REVIEW.md) records the current screenshot set and verification coverage.
