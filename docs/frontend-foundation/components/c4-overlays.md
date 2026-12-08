# C4. Overlays and feedback

Status: proposal for review, 7 Dec 2026. Live specimen: `specimens/c4-overlays.html` (open with `?theme=light|dark`, `&motion=reduce`). Screenshots: `shots/c4-overlays-light.png`, `shots/c4-overlays-dark.png`.

Components: dialog (`DialogShell`), confirm dialog (`ConfirmDialog`, "Discard changes?"), side sheet and peek sheet, popover, tooltip with key caps, hover card (including `AiSourceCard`), toast, inline banner (`StateBanner`), shell banner (`ShellBanner`), notification row (Inbox Updates).

Shared primitives this cluster owns and the chat v2 work adopts: **Tooltip**, **Kbd / KbdSequence**, **Popover**, **Toast** (including the Undo countdown), **icon morph** (`.morph`, two glyphs in one cell), and the **layer rules** (Esc order, focus return, which things count as layers).

---

## 0. Ground rules for this cluster

### 0.1 Inputs used

- PLAN §2 (P1 to P10, H1 to H4), §4 foundations, §6.5.1 shell banner, §7.I overlays, §8.1 to §8.6, §9.1 to §9.6 (flows, guard copy, undo model).
- Audits 05 (§4.4 radius, §4.7 elevation, §4.8 z-index) and 06 (§4.3 motion per component, §4.6 keyboard).
- Colour uses [palette v4.2.1](../color/palette.css) and the [shared workshop aliases](specimens/shared/raya-system.css).
- User screenshots 1 to 18 (problems), route shots in `docs/frontend-foundation/shots/`, live app on `:5175`, source under `src/` (read only).
- **Card architecture.** At writing, `chat/v2/02-card-shell-reference.md` and `chat/v2/03-spec.md` did not exist. `02-card-shell-reference.md` has since landed (03 has not); the critic pass aligned this file's shell to its §9.2 R1 to R3, R7 (see Critic). The five card rules from the brief are applied directly, derived from the Doctor Agent `CardShell.jsx` (`Pm-Doctor-Portal-copilot-only/src/components/dr-copilot/cards/CardShell.jsx`). Where the chat spec lands later and differs on shell metrics, the chat spec wins for chat cards and this file is updated to match.

### 0.2 The card shell, as used here

Every card-like overlay (hover card, `AiSourceCard`, the proposal card inside the peek, notification rows as a feed) uses one grammar:

| Zone | Rule | Metrics |
|---|---|---|
| Shell | Use the plain card or popover surface with the 1px side-faded stroke. AI, attention and error use a very faint radial tint in the header corner. | Radius 12. Floating shells use the shared popover shadow. |
| Header | Use a solid domain glyph on a 32 to 36px borderless tonal tile. Place title and real status on line 1, with a quiet metadata line below and vertical solid overflow at the right. | Header and footer use the same divider. |
| Body | Only blocks from the body-block kit: field diff rows, key-value, record list, mini table, email draft, metric with delta, chart strip, timeline, checklist, evidence quote, empty or partial | Padding 12; diff rows 36 min, 88 label column |
| Footer | Place provenance or outcome at the left and up to two same-height compact actions at the right. Use a tonal commit, and a trailing arrow on an open-record action. | Min 48px, padding 8px or more. |
| Agent text | Sits outside and above the card. The card is the data surface | |

**Ruling (lead, this cluster), gradient use.** PLAN P4 allows `--ai-gradient` only on the focused Ask composer. The user's card rule adds a second use: the 1px stroke of AI-authored or AI-proposed cards, drawn as `--card-stroke-ai` (the gradient's two hues, vertical, low chroma at the sides, matching chat v2 02 R1). Both are static. The gradient never fills an area, never animates, and leaves the card the moment the proposal is decided: a neutral `--border` ring and the header band cross-fade (opacity, 200ms), because decided data is plain forever (PLAN 8.5 "Never" rule 3).

### 0.3 Layer rules (shared with every overlay in the app)

1. **Layers:** dialog, alert dialog, side sheet, peek sheet, popover, menu, palette. **Not layers:** tooltip, hover card, toast. A non-layer never swallows Esc: Esc hides the tooltip **and** still closes the top layer (Radix makes the tooltip consume the first Esc, so a dialog with a hovered button needs two presses; Raya fixes that). The hover card is the one exception that eats an Esc, because it may hold focus.
2. Esc closes the top layer only. Inside a peek at level 2, Esc goes back to level 1 first.
3. Focus enters on open (first field, or the safe button for confirms) and returns to the opener on close. Programmatic focus never shows a ring.
4. One sheet at a time, two levels deep, never a third (P9). A dialog may stack over a sheet; a confirm may stack over a dialog (the guard). Nothing else stacks.
5. z-order from PLAN 4.7: sheet 60, dialog 70 (guard 75), popover 80, toast 90, tooltip 100.

### 0.4 Motion contract

Only `transform` and `opacity`. Tokens: `--d-fast 100`, `--d-base 150`, `--d-mod 200`, `--d-slow 300`; exits 100, 150, 200; easing `--e-enter cubic-bezier(.16,1,.3,1)`, `--e-exit cubic-bezier(.4,0,1,1)`, `--e-std cubic-bezier(.2,0,0,1)`, `--e-spring` (the PLAN linear spring, used only for icon morphs and drops). Travel `--shift 4px`, start scale `--scale-in .97`, exit scale `.98`, press `.98` (icon `.94`).

**Reduced motion** (`html[data-motion="reduce"]`, defaulting to the OS setting): every travel token becomes 0 and every scale 1 through the same variables, so components need no second code path. Fades stay at 100 to 150ms. The toast hairline hides (the mono count remains). Spinners turn into a 1.6s opacity pulse.

Height never animates. Where something leaves a list (banner, notification row, shell banner), the element fades and the following content slides up with a FLIP `transform` (measured before and after, animated from the old offset to 0 in 200ms `--e-std`).

### 0.5 Icon morph primitive

One cell, two glyphs stacked in the same grid area. Outgoing: opacity to 0 in 100ms, scale to 0.6 in 150ms spring. Incoming: opacity 0 to 1 in 100ms, scale 0.6 to 1 in 150ms `--e-spring` (a 3% overshoot, so it lands, it does not pop). Reduced: crossfade only. Used for: `copy` to `copy-success`, spinner to `tick-circle` or `close-circle`, `warning-2` to `tick-circle`, the Undo count to `pause`, chevron flips (rotate 180, 150ms `--e-std`).

---

## 1. Tooltip and key cap

### 1.1 Current Raya

- **497 native `title=` attributes** in `src/**/*.jsx` (grep). OS delay (about 1s on macOS), no keyboard trigger, no key cap possible, and they double-announce with `aria-label` (for example `ReviewTable.jsx:74`, `aria-label` plus `title="Notifications"` on the bell).
- The only custom "tooltip" is a click toggle in `Billing.jsx:31` and a hover card mislabelled `role="tooltip"` in `RecentChats.jsx:114`.
- Shortcuts are invisible: 8 `<kbd>` uses in all of `src/`; the sidebar `⌘K` (screenshot 2) is the only hint a user sees (audit 06 §1).

### 1.2 Benchmarks

| Product | What it does well | Detail |
|---|---|---|
| Linear | Label plus key caps in every tooltip; caps light up as you hold the modifier | Dark chip in both themes, about 11 to 12px text, no arrow, short delay after the first (feedback observed in [Linear's visual key feedback](https://unsung.aresluna.org/linears-visual-key-feedback)) |
| Radix (shadcn default) | Correct a11y: opens on focus instantly, Esc and Enter close it | `delayDuration 700`, `skipDelayDuration 300` ([Radix tooltip](https://www.radix-ui.com/primitives/docs/components/tooltip)); 700 feels sluggish in a dense tool |
| macOS help tags | Calm, never steal focus | About 1s delay; no shortcut shown, so the menu bar carries shortcuts instead |
| Vercel Geist | Tight chip, small radius, crisp border in dark | No key cap convention |
| Raycast | Shortcut is always next to the action, in the action panel footer | Caps rendered as small rounded squares, mono |

### 1.3 Raya target

**Anatomy.** Chip 24 high (12/16 text plus 4 vertical padding), padding 4 8, radius 6, max width 240 (wraps to 2 lines, never 3). Surface `--inverse` (`#3B312C` light, `#3A312C` dark with a 1px `--inverse-line` ring so it separates from dark surfaces), text `--inverse-foreground`. Gap 8 between label and caps. Offset 6 from the trigger. No arrow (an arrow adds noise and a second shape to align).

**Key cap (`Kbd`).** 18 high, min width 18, padding 0 4, radius 4, Geist Mono 11/16 500, `--kbd-bg` with 1px `--kbd-line` and a 1px inset bottom edge `--kbd-edge` (a key, not a pill). Inside the inverse chip: 16 high, `rgb(255 255 255 / .10)` fill. Sequences render "G then D" with the word in 11/16 Manrope at 72% opacity.

| State | Look | Icon / glyph | Motion |
|---|---|---|---|
| Hidden | | | |
| Pending (hover, 400ms) | Nothing yet | | Timer only |
| Entering | | | opacity 0 to 1, translate 4px from the trigger side, scale .97 from the trigger's centre (`--origin`), 100ms `--e-enter` |
| Open | Label + caps | | |
| Skip window (within 300ms of the last close) | Opens instantly, moving between triggers without re-animating | | Position jumps, content swaps, no fade |
| Focus-visible | Opens at once | | Same enter |
| Modifier held | Matching cap inverts (`--inverse-foreground` fill) and drops 1px | | 100ms colour, translateY 1px |
| Disabled reason | The reason replaces the label: "Connect Gmail first" | | Trigger is a focusable wrapper around the disabled button |
| Truncation reveal | Full text, only when the text is actually cut (`TruncatedText`) | | |
| Exit | | | opacity to 0, 100ms `--e-exit`, no travel |

**Placement.** Default top; flips to bottom when under 8px of room (the top bar bell); sheet headers use bottom so the tooltip never covers the shell banner. Clamped 8px inside the viewport.

**Keyboard and ARIA.** `role="tooltip"`, trigger gets `aria-describedby` only while open; key info also in `aria-keyshortcuts` on the control (from `keymap.ts`). Esc hides it **and passes through** (0.3). Never on touch (`pointerType === "touch"`): touch users get the visible label or long-press menu.

**Copy.** At most 6 words plus keys, sentence case, no full stop: "Open full page ⌘ ↵", "Next deal J", "Go to deals G then D".

**Better than the benchmarks.** 400ms instead of Radix's 700 (dense tool, the skip window does the rest); Linear's held-modifier feedback, made systematic (`html[data-held]` drives every cap on the page, including the scene hint bar, so the hint row under a list also lights up); disabled controls explain themselves; Esc never costs an extra press.

---

## 2. Popover

### 2.1 Current Raya

- No popover primitive. `Menu` in `ui.jsx` (placement `placeMenu`, around line 120) is reused for everything, opens with `pop .12s` that always slides down from above even when it opens upward (`styles.css:374,380`), and has no exit (conditional render, audit 06 §2).
- Each popover-like surface invents its own close logic: `Menu` listens on `window` in capture (`ui.jsx:193`), `SidePanel.jsx:14` and `Modal` (`ui.jsx:86`) also listen on `window`, so one Esc closes stacked layers together (audit 06 §1).
- The trigger never shows that it is open (screenshot 9: "Save view", "Sales cycle" look identical open or closed).

### 2.2 Benchmarks

| Product | What it does well |
|---|---|
| Linear | Popovers grow from the trigger, small 4px travel, open state on the trigger (filled background); safe triangle for submenus ([Linear, invisible details](https://linear.app/blog/invisible-details)) |
| Radix / shadcn | `--radix-popover-content-transform-origin` gives origin-aware scale for free; focus management and dismiss layers |
| Stripe Dashboard | Filter popovers with an explicit Apply, inline validation, footer separated by a hairline |
| Vercel | 12px radius, border plus soft shadow so it reads in dark |
| macOS | Popovers carry a chevron; the trigger stays highlighted while open |

### 2.3 Raya target

**Anatomy.** Width 320 (forms) or content-sized for menus, radius 12, 1px `--border`, `--shadow-md`, surface `--popover`. Content padding 16; menu padding 4 with 8-radius rows (concentric). Title row `text-subheading` 14/20 600 with 12 below. Footer: key hint left ("↵ to save", 12/16 muted), actions right (ghost Cancel, one primary sm).

**Trigger states.** Rest (outline control), hover (`--accent`), pressed (`--accent-strong` and scale .98, 100ms), **open** (`--accent` fill, `--border-strong` edge, chevron `arrow-down-2` rotates 180 in 150ms `--e-std`), focus-visible (2px `--ring` outline, offset 2), disabled.

| State | Detail | Motion |
|---|---|---|
| Entering | From the trigger: `--origin` at the trigger centre | opacity, scale .97, 4px from the side, 150ms `--e-enter` |
| Open, field focused | Focus moves to the first field | |
| Saving | Primary keeps its width, spinner after 300ms | Spinner 800ms rotation |
| Error | Field gets `aria-invalid`, help line turns `--destructive-soft-foreground` with `close-circle` bulk 12: "A view named All exists"; validated on submit (H3) | Message swaps in place, no shake |
| Copied | `copy` (linear 14) morphs to `copy-success` (bulk 14), button goes outline to tonal, label "Copied" for 1600ms, `announce("Link copied")` | Icon morph 0.5 |
| Exit | | opacity, 100ms |

**Keyboard and ARIA.** Trigger `aria-haspopup="dialog"`, `aria-expanded`. Popover `role="dialog"` with a label. Enter submits, Esc closes and returns focus to the trigger, Tab cycles inside forms, outside pointerdown closes without stealing focus.

**Better than the benchmarks.** The open trigger is part of the component (most libraries leave it to the caller, which is why Raya's triggers never show state); success feedback stays in the popover (icon morph) instead of a second toast for the same event.

---

## 3. Hover card (and `AiSourceCard`)

### 3.1 Current Raya

- One hand-rolled hover card: the recent-chat preview, `RecentChats.jsx:101-114`, `role="tooltip"` on a multi-line card, `pointer-events: none` (`recents.css:35`), so nothing inside it is reachable. No delay, no grace period, no keyboard path.
- AI provenance has no surface at all: the source of a suggested value is a 12px line under each change in the Notifications drawer (screenshot 7), repeated for every field.

### 3.2 Benchmarks

| Product | What it does well |
|---|---|
| GitHub | User and repo hover cards: 500ms intent delay, actions inside the card (Follow) |
| Linear | Issue and user previews on hover over mentions; clean header with status |
| Radix HoverCard | `openDelay 700`, `closeDelay 300`; deliberately not keyboard accessible |
| Notion | Link previews prefetch on hover, so the card opens filled |
| Stripe | Customer preview cards with key facts in a 2-column key-value |

### 3.3 Raya target

Card shell (0.2), width 320, floating (`--popover`, `--shadow-md`).

| Kind | Stroke | Header | Body | Footer |
|---|---|---|---|---|
| Person | `--border` | Avatar 32, name, role and company, status chip ("Champion", neutral dot) | Key-value: Email, Last touch, Open deals | Meta "Synced 2m ago"; ghost "Ask" (`magic-star` in `--ai-fg`, A6) and outline "Open" (`⌘↵`) |
| Company | `--border` | `building` tile, name, domain and size, chip "Customer" (success) | Open deals (mono), Owner, Last activity | Meta "From Salesforce"; outline "Open" |
| AI source (`AiSourceCard`, 8.5 A9) | `--card-stroke-ai` + header band | Domain tile for the field (`calendar` for Close date), field name, provenance tag "Suggested by Sachin" on the subtitle line | Diff row (old struck, new 600), evidence quote with `--ai-border` left rule; citation ends with the confidence word ("Maya Reeves, email, Dec 3. High confidence") | Meta `sms` 14 "1 source"; ghost Reject (R), tonal Accept (A, 1px `--brand-line`) |
| Loading | `--border` | Skeleton circle and 2 bars | 3 bars | Bar and a button-shaped bar |
| Error | `--destructive-line` | `danger` tile, "Couldn't load Quarry Labs", "Salesforce did not answer" | none | Meta "Other fields still work"; outline "Try again" (`refresh` 14) |

**Timing.** Open after 500ms of hover or keyboard focus; **prefetch starts on pointer enter**, so most cards open filled. Skeleton only if data is still missing at open and the wait passed 300ms; once shown it stays at least 400ms (8.6). Close 300ms after leaving trigger and card (the gap is bridged, the card is hoverable). Content swap is a 100ms crossfade, height settles without animation.

**Motion.** Same as popover (150ms enter, origin at the trigger's left edge, 4px from the side).

**Keyboard and ARIA.** Unlike Radix, the card opens on keyboard focus and its footer is reachable with Tab; `role="dialog"` with a label; Esc closes it (the one non-layer that eats Esc, because focus may be inside). On touch, the trigger is a link and the card is not used.

**Better than the benchmarks.** Prefetch on intent (no empty card), the AI provenance card makes Accept and Reject possible in place without opening the Inbox, and the same shell grammar as every Raya card so a preview reads like the thing it previews.

---

## 4. Dialog (`DialogShell`)

### 4.1 Current Raya

- `Modal` (`ui.jsx:82-100`): hand-written focus trap (`useDialogFocus`, `ui.jsx:56-77`), Esc on `window` (`ui.jsx:86`), sizes 440/520/640 (off the PLAN scale).
- Scrim uses `backdrop-filter: blur(2px)` (`styles.css:381`), costly on big tables and banned by 9.2.
- Enter is `rise .18s` (`styles.css:383-384`), exit is a hard cut (conditional render).
- The discard guard replaces the footer inline (`ui.jsx:96`, `role="alert"`), so the question appears where the Save button was: easy to click Discard by muscle memory.
- 12px radius on a 520 panel (`styles.css:383`) is the same radius as a card; the dialog does not read as a separate tier.

### 4.2 Benchmarks

| Product | What it does well |
|---|---|
| Linear | Create issue modal: `⌘↵` to submit shown in the footer, draft kept when closed, small enter scale |
| Stripe | Clear footer zone, primary right, destructive kept apart, inline errors that keep entries |
| Claude.ai | Rename and settings dialogs: generous radius, title only, no description, two buttons |
| Vercel Geist | Modal with sticky footer and separate background tone for the footer |
| macOS sheets | Default button right, Esc maps to Cancel, Return to default ([Apple HIG, alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)) |

### 4.3 Raya target

**Anatomy.** Widths 400, 560 (default), 720. Fields follow the C2 field contract (bottom edge `--field-edge`, 3.25:1, so the box passes WCAG 1.4.11). Radius 16. Surface `--popover` (dark `#27201C`, one step above cards so it reads as raised), `--shadow-lg` plus a 1px `--border` ring. Header: padding 20 16 4 24, title `text-heading` 16/24 600, close `ibtn` 28 (`add` rotated 45, linear 16) at the right, tooltip "Close Esc". Body: padding 16 24 24, fields 16 apart, two-up rows with 12 gap, scrolls on its own. Footer: its own zone, min 60, padding 12 16 12 24, 1px `--border` top, tone `--muted` mixed 60% into the surface; **left** a key hint ("⌘ ↵ to create", 12/16 muted) or a save status; **right** ghost Cancel and the one primary. Scrim `--overlay`, no blur.

| State | Look | Icon | Motion |
|---|---|---|---|
| Opening | | | Scrim opacity 150ms; panel opacity, translateY 4px, scale .97 to 1, 200ms `--e-enter` |
| Default | First field focused (ring) | | |
| Dirty | Nothing visible changes; the close path is guarded | | |
| Submitting | Inputs read-only, Cancel and X disabled, primary keeps width; spinner after 300ms, label "Creating" only after 1s | Spinner 16, 800ms | |
| Field error | `aria-invalid`, `--destructive` border and ring, help with `close-circle` bulk 12; first error focused and announced (H3) | | Message appears, no shake |
| Server error | Inline banner at the top of the body (error tone, 1.0 of §8): "Couldn't create the deal. Salesforce timed out. Your entries are kept." Primary becomes "Try again" | `close-circle` bulk 16 | Banner fades in 150ms |
| Guarded close | Dialog recedes (scale .98, translateY -8, opacity .6, `inert`); confirm stacks on top at z 75 | | 200ms `--e-std` both ways |
| Success | Dialog closes, toast "Helix Data, Expansion created." with Open | | Exit: opacity and scale .98, 150ms `--e-exit` |

**Keyboard and ARIA.** `role="dialog"`, `aria-modal`, `aria-labelledby` the title. Focus trapped, first field focused, return to the opener. `⌘↵` submits from anywhere in the dialog. Esc, scrim click, X and Cancel all go through `useGuardedClose`. `N` on a list opens the create dialog.

**Copy.** Title is the object ("New deal"), never "Create a new deal". No description paragraph (P8). Primary names the action ("Create deal").

**Better than the benchmarks.** The guard is a real stacked question with the dialog visibly behind it (spatial: you are still in your dialog), not an inline footer swap; Cancel is guarded too (closing a dirty form by Cancel loses the same data); a server error keeps entries and turns the primary into Try again in place.

---

## 5. Confirm dialog ("Discard changes?", destructive confirms)

### 5.1 Current Raya

- `BlastConfirm` (`ui.jsx:105-112`) is a `Modal` with "Back" and the action; there is no `AlertDialog`, so focus lands on the first button by DOM order and Enter can trigger the destructive action.
- Discard lives in the modal footer (`ui.jsx:96`) with "Keep editing" left of "Discard" in the same cluster; the red action sits where Save used to be.
- No icon, no hierarchy between "Discard" and "Keep editing" (both `.btn`).

### 5.2 Benchmarks

| Product | What it does well |
|---|---|
| macOS | "Don't Save" isolated on the left, Cancel and Save on the right; `⌘⌫` triggers Don't Save; Return is Save, Esc is Cancel |
| Linear | Delete confirm: red primary, Cancel focused, plain one-line body |
| Stripe | Destructive confirms state consequences with numbers; typed confirmation for irreversible ones |
| Claude.ai | "Delete chat?" title as the question, short body, red Delete, neutral Cancel |
| GitHub | Typed name for repo deletion; consequences listed |

### 5.3 Raya target

**Anatomy.** 400 wide, radius 16, padding 24, 16 between blocks. Icon tile 40 (radius 12): warning tone (`warning-2` bulk 20 in `--warning-solid` on `--warning-soft`) for discard, destructive tone (`trash` linear 20) for delete. Title 16/24 600 is the question. Body 14/20 muted, at most 2 lines, with numbers. Footer: 8 above, buttons 32.

| Variant | Left | Right | Initial focus | Esc and scrim |
|---|---|---|---|---|
| Discard changes? (PLAN 9.6 copy) | Discard (destructive outline, tooltip "Discard ⌘⌫") | Keep editing (outline), Create deal or Save (primary, only when valid) | Keep editing | Keep editing |
| Discard, form invalid | Discard | Keep editing (primary) | Keep editing | Keep editing |
| Delete 32 deals? | | Cancel (outline), Delete 32 deals (destructive fill with `trash` 14) | Cancel | Cancel |
| Changes not saved (failed autosave) | Discard | Keep editing, Try again (primary) | Keep editing | Keep editing |

| State | Detail | Motion |
|---|---|---|
| Opening | Same as dialog, focus on the safe action in the same frame | 200ms |
| Discard hovered | `--destructive-soft` fill; focus stays on the safe action | 100ms |
| Confirming | Destructive button keeps width, spinner after 300ms, Cancel disabled, Esc ignored | |
| Error | Inline banner "Couldn't delete. Nothing changed." above the footer, button "Try again" focused | Banner 150ms fade |
| Done | Closes, then an Undo toast ("32 deals moved to Trash.") because Trash is reversible | 150ms exit |

**Keyboard and ARIA.** `role="alertdialog"`, `aria-describedby` the body. `⌘⌫` (Ctrl Backspace) picks Discard, mirroring macOS "Don't Save". Enter activates the focused button only. Irreversible actions ("Forget all from Gmail") add a typed confirmation field inside the same 400 dialog.

**Better than the benchmarks.** Discard is spatially isolated **and** never focused, hovered or not, so neither Enter nor muscle memory destroys work; every destructive confirm that can be undone still gets an Undo toast after (confirm and undo together for large reversible actions, PLAN 9.6).

---

## 6. Side sheet and peek sheet

### 6.1 Current Raya

- `SidePanel.jsx` sizes 440/560/640 (`sidepanel.css:10`), off the 480/560/720/960 scale. Only the scrim fades (`sidepanel.css:2`); the panel appears without a slide and leaves with a hard cut.
- The Notifications drawer (`ReviewTable.jsx:96-112`, screenshot 7 and `shots/extra-notifications_drawer-1440.png`) is a third implementation: a subtitle paragraph ("13 waiting for you. Nothing changes until you approve."), uppercase tabs, a solid green "Approve all 10 changes" floating in the body, and 26 equal-weight Reject and Approve buttons. In dark mode the close button shows a heavy green focus circle on open (`autoFocus`, line 100) though nobody pressed a key.
- No peek: opening a deal leaves the list (audit 07). No next or previous, no position.

### 6.2 Benchmarks

| Product | What it does well |
|---|---|
| Linear | Peek with Space from any list or board, hold Space for a momentary peek ([Linear peek](https://linear.app/docs/peek.md)); J and K step through issues; Esc returns to the list with the row still focused |
| Superhuman | J and K through threads with no animation lag; position always implied by the list |
| Attio | Record side panel over the table, header with open full page, prev and next |
| Claude.ai | Artifact side panel that keeps the conversation visible; panel header with a few icon actions |
| Stripe | Detail drawers with sticky footer actions, square attached edge |

### 6.3 Raya target

**Anatomy.** Widths 480 (Inbox, connector), 560 (`--sheet-peek`), 720 (documents), 960 (call sheet). Square on the attached edge, `--shadow-xl` plus a 1px `--border` left edge. Header 56: padding 0 12 0 20; title `text-heading` 16/24 600 (truncates) with the stage chip; then position "3 of 5" (Geist Mono 12, tabular, min width 44 so the buttons never shift), Previous `arrow-up-2` and Next `arrow-down-2` (linear 16 in 28 buttons), a 1x16 divider, Open full page `maximize-4`, More `more`, Close. Level 2 replaces the title block with a back chevron `arrow-left` and a two-line title (12/16 crumb of level 1, then 16/24 title). Body padding 20, sections 20 apart. Footer 60 (modal sheets): left a quiet link, right the one primary.

**Peek is non-modal** (no scrim, list stays interactive, `F6` moves focus between list and peek); Inbox and other task sheets are modal (scrim, focus trapped).

| State | Detail | Icon | Motion |
|---|---|---|---|
| Opening | List row gets `aria-current`, `--accent` and a 2px `--foreground` inset left edge | | translateX 100% to 0, 300ms `--e-enter`; reduced: opacity 150ms |
| Next (J) | Counter ticks, title swaps, row highlight follows | `arrow-down-2` | Out: opacity and 8px up, 100ms; in: from 8px below, 150ms `--e-enter` |
| Previous (K) | Mirror | `arrow-up-2` | Mirror direction |
| Held J (key repeat) | Animation skipped, content swaps every repeat | | None (speed beats choreography) |
| Edge (first or last) | Button at 45% opacity, `aria-disabled`, tooltip "Last deal"; J at the end shows that tooltip for 1.2s instead of doing nothing silently | | Tooltip enter |
| Loading next (remote) | Title known from the list renders at once; body shows the sheet skeleton after 300ms | | |
| Level 2 push ("Open email") | Back chevron appears, crumb shows level 1 | `arrow-left` | Body from +16px x, back chevron from -4px x, 150ms |
| Level 2 pop (back or Esc) | | | Body from -16px x |
| Proposal card inside | See 0.2: AI stroke and band, Approve (tonal) and Reject (ghost); Approve flips the status chip to "Applied" with `tick-circle`, footer meta to "Applied 2 fields · Undo 6s", stroke and band fade to neutral. The applied values propagate everywhere they show: header stage chip, key strip and the list row, each with a one-time just-changed tint (`--brand-soft` layer, opacity 0 to 1 to 0 over 1200ms) | `magic-star`, `tick-circle` | Actions fade 100ms, stroke 200ms, tint 1200ms |
| Leaving during an Undo window | The pending Undo moves into a toast with the remaining time, so stepping to the next deal never loses it | | Toast enter |
| Closing | Focus returns to the row | | translateX to 100%, 200ms `--e-exit` |

**Keyboard.** J and K (and arrows), A and R on the proposal, `⌘Z` undo, `⌘↵` open full page, Esc (level 2 first, then close), `F6` list and peek.

**ARIA.** Peek: `role="complementary"` with a label, position in a polite live region. Modal sheet: `role="dialog"`, `aria-modal`. Tabs inside are Radix tabs with real panels.

**Better than the benchmarks.** Direction-aware transitions (content leaves the way you travel), the visible position counter (Linear hides it), edge feedback instead of a dead key, and an Undo that survives navigation by turning into a toast.

---

## 7. Toast

### 7.1 Current Raya

- Single slot (`store.jsx:1466-1474`): a second `notify()` replaces the first, so bulk approvals lose messages (audit 06 §1, item 8).
- 2000ms plain, 5000ms with an action (`store.jsx:1472`): too short to read and act (WCAG 2.2.1).
- Bottom-centre pill (`styles.css:391`), `transition: .2s` on every property, text cleared in the same render that hides it (`App.jsx:303`), so the pill fades out empty.
- `⌘Z` only works while the toast is visible (`App.jsx:172-179`).
- Copy mixes outcome and instructions ("3 changes approved. See them in Activity.", `ReviewTable.jsx:94`).

### 7.2 Benchmarks

| Product | What it does well |
|---|---|
| Sonner (default) | Stack of 3, front full size, older ones scaled 0.05 per step and offset by the gap, expand on hover, pause on hover and hidden tab, swipe with velocity threshold about 0.11 ([Sonner API](https://sonner.emilkowal.ski/toaster), [building it](https://emilkowal.ski/ui/building-a-toast-component)). Defaults: 4000ms, `visibleToasts 3`, `gap 14`, `offset 32`, 400ms ease enter. What to improve: 400ms is slow for a tool, the stack shows no time left, the close button is opt-in |
| Raycast | One animated toast that turns into Success or Failure in place; actions with shortcuts ([Raycast Toast API](https://developers.raycast.com/api-reference/feedback/toast)) |
| Vercel Geist | Variant by how the user experienced it, past-tense message plus one Undo, polite live region, assertive only for blocking errors ([Geist toast](https://vercel.com/geist/toast)) |
| Linear | Undo on nearly every change and `⌘Z` after the toast is gone ([Linear undo](https://linear.app/changelog/undo-actions)); toasts name what moved |
| Gmail | "Undo send" window with a visible countdown concept; the one place users trust a delayed send |

### 7.3 Raya target

**Anatomy.** 360 wide (phones: viewport minus 32, bottom centre), min 48 high, padding 8 8 8 14, radius 12, `--inverse` surface with a 1px `--inverse-line` ring and a soft deep shadow. Lead icon 20 (bulk, tuned inverse tones: `--inverse-success` `#95E3A8`, `--inverse-danger`, `--inverse-warning`), text 13/20 500 one sentence (optional 12/16 sub line for errors), actions as 28-high text buttons 13/20 600 with `--inverse-hover` fill. Close is a 20 circle floating at the top-right corner (-8, -8), shown on hover, focus, touch and always on errors, so it costs no width. Undo adds a mono count (12, tabular) and a 2px hairline along the bottom, inset 14 from each side, `scaleX` 1 to 0 linear over the lifetime.

**Placement.** Bottom-right, 16 from the content card; left of a docked Ask panel; above the bulk bar on phones (PLAN 8.1 collision rules). Stack max 3: front full size; behind it translateY -10 and -20, scale .95 and .90, opacity .88 and .72. Hover or focus expands to a column with 8 gaps (200ms `--e-enter`).

| Variant | Icon | Duration | Role |
|---|---|---|---|
| Plain / action ("Pipeline review ready." Open) | none | 4s plain, 6s with an action | status |
| Success ("Close date updated on Northstar Bio.") | `tick-circle` bulk | 4s | status |
| Undo ("Acme Corp moved to Negotiation." Undo) | `tick-circle` bulk + count + hairline | 8s (10s for the send window) | status |
| Loading ("Sending 9 emails.") | spinner | until resolved | status |
| Loaded (same toast) | spinner morphs to `tick-circle` | 4 to 6s from resolve | status |
| Error ("Couldn't move Acme Corp." Retry) | `close-circle` bulk | until dismissed | alert |
| Warning ("2 emails held for review." Review) | `warning-2` bulk | 6s | status |
| Agent result ("Sachin drafted 3 emails." Review) | agent face 20 (not the AI mark, P4) | 6s | status |

| State | Detail | Motion |
|---|---|---|
| Enter | From below | translateY 100% to 0 and opacity, 200ms `--e-enter` (transitions, not keyframes, so a burst retargets smoothly) |
| Hover / focus | Whole stack pauses; every Undo count **morphs into a `pause` glyph** (bold 14, a tiny on-state) so "paused" is visible; hairline freezes | Morph 0.5 |
| Leave | Timers resume from where they paused | |
| Swipe | Follows the pointer right (left is resisted at 20%); dismiss past 48px or a flick over 0.11 px/ms | Exit continues the swipe direction |
| Morph to result | Text crossfades 100ms; icon morph; an action may fade in | 150ms |
| Exit | | opacity and 4px down, 150ms `--e-exit` |
| Overflow | A 4th toast pushes out the oldest non-Undo toast; an Undo toast is never pushed out | |

**Keyboard and ARIA.** `F8` focuses the newest toast (region label "Notifications (F8)"), Tab moves between its actions, Esc dismisses the focused one and focus moves to the next. `⌘Z` runs the newest Undo, even after the toast has gone (10 minutes, PLAN 9.6). Live region: polite for everything except errors (assertive); never double-announced through `announce()`. Timers also pause while the tab is hidden.

**Copy.** One sentence, at most 60 characters, past tense, names the object; never "Success". Undo result: "{Change} undone." or "Can't undo. Close date changed since."

**Better than the benchmarks.** Time left is visible (count plus hairline) and paused time is visible (count to pause morph), which Sonner does not show; one toast per job (Raycast's morph) instead of a loading toast followed by a second toast; Undo toasts are protected from being evicted by later noise; 200ms instead of Sonner's 400ms.

---

## 8. Inline banner (`StateBanner`, `Alert`)

### 8.1 Current Raya

- "Raya found 3 possible deals in email, after skipping 100 automated emails." (`FoundInEmail.jsx:33-36`, `qualify.css:32`, screenshots 8 to 11): full-bleed white box on a different left edge from the toolbar and chips, grey mail icon, and a near-black filled "Review" button that competes with "New deal" (two primaries, P2).
- Copy explains the machinery ("after skipping 100 automated emails").
- No tones: every banner is the same white box; nothing says AI, warning or error.

### 8.2 Benchmarks

| Product | What it does well |
|---|---|
| Stripe | Inline notices in tone with a short title, one link action; they never shout |
| GitHub Primer | Flash: info, success, warning, danger; full-width in containers, inset in pages; icon plus text |
| Vercel | Notes and banners with a bordered soft fill, one action, compact height |
| Linear | Rare banners, one line, ghost action, dismiss |
| Atlassian | Section messages for multi-line warnings with a title |

### 8.3 Raya target

**Anatomy.** 36 high on one line (padding 4 4 4 12), radius 8, soft tone fill, 1px tone line as an inset ring, icon 16 (bulk, tone solid), text 13/20, action ghost sm 28 in the tone's text colour, optional dismiss `ibtn` 28. Two-line form: padding 12 8 12 12, title 13/20 600 plus detail. Placed on the page edge (24) under the last header band, never full-bleed (P6), counted in the band budget (P1).

| Tone | Fill / line / icon | Icon (Iconsax) | Example |
|---|---|---|---|
| Info | `--info-soft` / `--info-line` / `--info-solid` | `info-circle` bulk | "Salesforce sync runs every 15 minutes." Sync now |
| Success | success set | `tick-circle` bulk | "Import finished. 400 rows added." View |
| Warning | warning set | `warning-2` bulk | "Gmail stopped syncing 2h ago." Reconnect |
| Error | destructive set | `close-circle` bulk | "2 emails bounced in the Northstar sequence." View |
| AI | `--ai-bg-subtle` / `--ai-border` / `--ai-fg`, text in `--foreground` | `magic-star` linear | "Raya found 3 possible deals in email." Review |
| Neutral | `--muted` / `--border` | `eye` linear | "View only. Ask an admin to edit this pipeline." Request access |

| State | Detail | Motion |
|---|---|---|
| Action hover / pressed / focus | 12% tone tint / scale .98 / 2px ring | 100ms |
| Working | Spinner after 300ms, label "Reconnecting" after 1s, width locked | |
| Resolved | Tone crossfades warning to success, `warning-2` morphs to `tick-circle`, text crossfades to "Gmail reconnected. 42 new emails.", action fades out; auto-leaves after 4s | Tone 200ms, morph 0.5 |
| Dismissed | Fades up 4px; content below slides up (FLIP) | 150ms out, 200ms follow |

**ARIA.** `role="status"`; error tone `role="alert"`. Dismiss has a label and a tooltip.

**Better than the benchmarks.** The banner resolves in place (the problem and its fix share one surface, no extra toast); the AI tone has its own quiet identity instead of borrowing info blue; one height, so the band budget is exact.

---

## 9. Shell banner (`ShellBanner`)

### 9.1 Current Raya

- `AdminBanner` (`Admin.jsx:355-367`) renders inside `<main>` above each page (`App.jsx:391`), so banners stack (up to three) and push every page down by an unknown amount.
- Sandbox uses the **green primary** soft tone (`styles.css:1365`), so "you are writing to a sandbox" looks like success.
- Different icons per banner but no rule for which one wins.

### 9.2 Benchmarks

| Product | What it does well |
|---|---|
| Stripe | "Test mode" band across the top, unmistakable, never dismissible while true |
| Vercel | Account-level notices as a slim top band with one link |
| GitHub | Site-wide notices as a single band, one at a time |
| Linear | Workspace-level states in a compact top strip with one action |

### 9.3 Raya target

**Anatomy.** 36 band at the top of the inset content card (above `TopBar`), square bottom with a 1px tone line, full width, text starts at `--space-page-x` (24). Icon 16, text 13/20 500 single line (truncates), action as a link button 13/20 600 underlined, then a "+N" chip (24 high, radius 6, `arrow-down-2` 12 that turns 180 when open) listing the others in a popover. Not dismissible.

| Priority | State | Tone | Icon |
|---|---|---|---|
| 1 | Writes to Salesforce are paused by your admin. Manage | Warning | `pause-circle` bulk |
| 2 | Viewing as Sales rep. Prototype only. Back to admin | Neutral | `eye` linear |
| 3 | Connected to a Salesforce sandbox. Approved writes go there. Org connection | Info (not green) | `box` linear |

**Motion.** When a state turns on, the band fades in from -36px and the page below moves down with it (FLIP, 200ms); when it clears, the reverse. A swap between states is a 150ms crossfade, no travel. Reduced: fades only.

**ARIA.** `role="status"`. The "+N" button `aria-label="2 more notices"`, `aria-expanded`.

**Better than the benchmarks.** One band with priority and an honest count, instead of a stack; tone by meaning (sandbox is information, not success).

---

## 10. Notification row (Inbox, Updates)

### 10.1 Current Raya

- `UpdatesList` (`Notifications.jsx:59-72`): every row has a visible `btn sm` (line 68), so a list of 10 updates shows 10 equal buttons.
- Unread is a grey background plus a **green** dot (`notifications.css:6-7`), and green is the brand and success colour; the dot has no text alternative.
- No keyboard path through the list (audit 06 §3, the screen where J, K and A, R pay off most).
- Agent updates use the face, system ones a 24 circle (`notifications.css:8`); sizes and shapes differ.

### 10.2 Benchmarks

| Product | What it does well |
|---|---|
| Linear Inbox | Dense rows, actor plus action, time right, unread dot, keyboard first (J, K, E to mark, Backspace to delete), undo |
| GitHub notifications | Hover reveals Done, Unsubscribe, Save in place of the time |
| Superhuman | Single-key triage with instant feedback and undo |
| Slack activity | Clear unread weight, grouped by day |

### 10.3 Raya target

**Anatomy.** Min 64, padding 12 12 12 20, columns 32 / 1fr / auto, gap 12. Lead 32: agent face (with a 14 done badge, `tick-circle`) or a tone tile (radius 8, linear 16: `danger` for connector errors on `--destructive-soft`, `document-text` for the brief, `repeat` for loops). Line 1 13/20 (actor 600), clamps to 2 lines; line 2 12/16 muted (source: "Forecast Analyst", "Connector"). Trail: time 12/16 tabular ("2m", "7:02", "Yesterday"), swapped on hover or focus for actions: Open (ghost sm), Mark read (`tick-circle` 14, "E"), Dismiss (`add` rotated, "⌫"). Unread: a 6px `--brand-solid` dot in the 8px gutter **plus** line weight 500 **plus** a hidden "Unread." Grouped by day with 12/16 600 muted headers.

| State | Detail | Motion |
|---|---|---|
| Rest | Time visible | |
| Hover | `--accent`; time fades out, actions fade in from 4px | 100ms opacity, 150ms transform |
| Needs action (connector stopped) | Action stays visible as outline ("Reconnect"); no time | |
| Keyboard active (J cursor) | `--accent` plus inset 2px `--ring`, actions shown, `aria-activedescendant` | |
| Pressed | `--accent-strong` | |
| Marking read | Dot scales to 0 and fades, weight drops | 150ms |
| Dismissing | Row fades and moves 8px right; rows below slide up (FLIP); Undo toast "Update dismissed." | 150ms out, 200ms follow |
| Loading | Skeleton row (tile, two bars, time bar) | Pulse 1.6s |

**Keyboard and ARIA.** List is a `listbox` with roving `aria-activedescendant`: J and K (and arrows) move, Enter opens and marks read, E toggles read, Backspace dismisses with Undo, focus stays in the list.

**Better than the benchmarks.** Unread is never colour alone (dot, weight, word); actions that need you stay visible while informational ones hide until intent; dismiss is always undoable.

---

## 11. Specimen map

| Specimen section | What it proves |
|---|---|
| Scene (top) | Shell banner with "+2", AI inline banner, peek over the deal list with "3 of 5", J and K transitions, the proposal card in the card shell with Approve, Reject and inline Undo, Undo carried into a toast on navigation, hover card on "Maya Reeves", tooltips with caps, toast stack, `⌘Z`, `N`, `F8`, Esc order |
| Tooltip and key cap | 8 tooltip states and 4 key cap states, live trigger row with skip window and focus |
| Popover | Trigger rest, hover, pressed, open; focused, error, copied morph; live Save view (validate on submit, "All" errors) and Share (copy morph) |
| Hover card | Loading, person, AI source, error; live with prefetch and grace |
| Dialog | Default, submitting, field error, server error, guarded close; live with "Fail the next create" |
| Confirm | Discard, discard hovered, destructive, confirming, error; live delete fails once then succeeds and leaves an Undo toast |
| Sheet and peek | Proposal waiting, applied, level 2, loading next, last deal, modal Inbox; live Inbox sheet with focus trap |
| Toast | 12 states including the paused morph, stack collapsed and expanded, swipe; live triggers including load to done and load to error |
| Inline banner | 6 tones, hover and focus, working and resolved, two lines; live Reconnect flow and dismiss with FLIP |
| Shell banner | 3 tones, focus with list open; live Next state and Clear all with FLIP |
| Notification row | 8 states; live listbox with J, K, E, Backspace and Undo |
| Motion map | Every motion row, with its reduced-motion behaviour |

## 12. Open items

1. Toast and tooltip surface in dark use a raised graphite (`#3A312C`) instead of PLAN's `--surface-inverse` (`#F0EAE6`): an off-white toast is the brightest object on a dark screen and pulls the eye from the data. Proposed as `--inverse` per mode; needs a palette row.
2. `⌘⌫` for Discard follows macOS "Don't Save"; on Windows it maps to `Ctrl Backspace`, which deletes a word in text fields. The binding is scoped to the confirm dialog, where no text field has focus.
3. The gradient stroke on AI cards extends P4 (0.2). Confirm with the chat v2 spec when it lands.

---

## Critic

Pass by the cluster critic, 7 Dec 2026. Method: read this spec, the brief and `chat/v2/02-card-shell-reference.md` (landed after the spec was written); screenshotted the specimen full page in both themes (puppeteer, 1440 wide, 2x) and cropped each section; drove every live interaction headlessly (tooltip delay and skip window, held modifier, popover open, validate, Esc and focus return, copy morph, hover card open and grace, dialog guard and Esc order, `⌘↵` create, toast Undo pause on hover, loading to done morph, peek click, J and K, A, Undo carried into a toast, Esc focus return, banner Reconnect to resolved, feed J, E, Backspace, reduced motion toggle), with no console errors before or after the fixes; measured text and UI contrast for the token pairs in both modes.

New screenshots: `shots/c4-overlays-critic-light.png`, `shots/c4-overlays-critic-dark.png` (1440x2200), and the hover card states at 2x `shots/c4-overlays-critic-cards-light.png`, `shots/c4-overlays-critic-cards-dark.png`.

Severity: S1 blocks use or breaks a rule outright; S2 visibly wrong, a state missing or indistinguishable, or a card rule broken; S3 polish or a cross-cluster note.

### Findings and changes

| # | Sev | Component | Finding | Change |
|---|---|---|---|---|
| 1 | S2 | Card shell (proposal card, `AiSourceCard`) | The AI stroke was `--ai-gradient` at full chroma at 135deg, so it read as a solid berry frame (a glowing pink box in dark), louder than any other edge on the page and easy to confuse with a selected or error stroke. It also diverged from the chat v2 card reference, which this file said would win on shell metrics: vertical stroke, strongest at header and footer, near-neutral sides, a header band, a neutral domain tile | New tokens per mode, `--card-stroke-ai` (the two `--ai-gradient` hues mixed toward `--ai-border`, vertical, `--border` at the middle) and `--card-band-ai` (header band). Settling to neutral is now two opacity fades (ring in, band out). Domain tile is neutral and names the object. Spec §0.2 and the ruling updated |
| 2 | S2 | `AiSourceCard` | Header used `magic-star` as the domain icon (AI as the object) and had no provenance tag (it was a grey subtitle), against card rule 2; "High confidence" was a second AI-tinted chip, so the card carried two AI accents | Domain tile is `calendar` for Close date; "Suggested by Sachin" is the provenance tag on the subtitle line (the 320 hover card cannot hold two chips beside the title without truncation, which the first fix attempt showed); confidence moved into the evidence citation as a word |
| 3 | S2 | Card footer CTA | Tonal Accept and Approve sat as a borderless green wash; on the AI band in dark it lost its edge | Footer tonal CTAs get a 1px `--brand-line` ring (chat v2 R5). Still never a solid primary |
| 4 | S2 | Peek, Approve (multi-state) | After Approve the card said "Applied" but the record contradicted it: the header stage chip still read "Evaluation", the key strip still "Dec 24, 2026", and the list row did not change. Undo carried into a toast also left the list stale | Applied values now flow to the header chip, the key strip and the list row, each with a one-time just-changed tint (opacity only, 1200ms); Undo, inline or from the toast, restores all three. New motion map row |
| 5 | S2 | Peek, static specimens | In the 520-high frames the key strip collapsed to a 1px sliver (flex children of the scrolling body were shrinking), which read as a broken bar above the proposal. The live peek did the same on short viewports | `.sh-b > * { flex: none }` |
| 6 | S2 | Tooltip | The scene's pinned demo tooltip ("Next deal J") is `position: fixed`, so it floated over unrelated sections while scrolling (it showed over the inline banner, notification rows and motion table) | A pinned tooltip follows its trigger and closes once the trigger leaves the viewport; unpinned ones close on any scroll, including inner scrollers |
| 7 | S2 | Popover, hover card | Both are fixed-position layers that stayed put while the page scrolled, detaching from their triggers | The popover re-anchors to its trigger on scroll (gap stays 6px, verified) and closes when the trigger leaves the viewport; the hover card closes on scroll |
| 8 | S2 | Popover trigger states | The state cell showed four unlabelled triggers; hover and pressed were pixel-identical and open differed only by a chevron | Each state is labelled; pressed uses `--accent-strong` plus scale; open keeps the strong edge and a `--foreground` chevron; a focus-visible row added. Spec §2.3 updated |
| 9 | S2 | Dialog and popover fields | `.input` used `--input` (`#D1C7C1`, 1.6:1 on white) on all four sides, failing WCAG 1.4.11 and diverging from the C2 field contract that owns inputs | Bottom edge `--field-edge` (`#9A8C84` light, `#6E645E` dark), as in C2. Spec §4.3 notes it |
| 10 | S3 | Toast status icons | Bulk glyphs on the inverse surface look washed: the 40% disc is 2.6:1 against `--inverse`, the tick 3.2:1 against its disc. The sentence carries the meaning, so this is polish, not a fail | Not changed. Option for the lead: on inverse surfaces raise the bulk layer to 55% |
| 11 | S3 | Scene peek | The non-modal peek covers the right of the list, cutting stage chips mid-word and the AI banner's Review. This is how Linear's peek behaves | Not changed. If the lead wants reflow, the list should drop to Deal and Stage while a peek is open |
| 12 | S3 | Motion contract | Hover and press transitions animate `background-color`, `color` and `box-shadow` at 100ms, and the dialog transitions `filter`. Colour on hover matches C1 (the owner of buttons), but `filter` is outside transform and opacity | Left for a cross-cluster ruling: either PLAN states "colour on hover is not motion" (C1 already assumes it) or every state fill moves to an opacity state layer |
| 13 | S3 | Scene copy | The shell banner says writes to Salesforce are paused, yet Approve applies at once | Not changed; under that banner the footer meta should read "Queued until writes resume" |

### What held up

- Layer rules work as written: Esc closes the guard before the dialog, the tooltip never eats an Esc, focus returns to the opener every time, and the guard focuses Keep editing.
- Toast Undo shows time left (count plus hairline) and pause (count morphs to `pause`), an Undo survives stepping to the next deal as a toast, and the loading toast morphs into its result instead of stacking a second toast. These are genuinely ahead of Sonner and Raycast.
- Peek direction-aware transitions, the edge tooltip on the last deal and the held-J skip feel right; the position counter never shifts the buttons.
- Text contrast passes in both modes for every pair checked (lowest: `--foreground-subtle` on card 4.50:1 light; warning solid on warning soft 3.47:1, used only for icons). No em dashes, sentence case throughout, no shimmer.


## Rules pass

Card anatomy follows the [workshop grammar](README.md) and the latest designer feedback. [Round 4](../HANDOFF/feedback-cards-round4/FEEDBACK.md) · [Round 5](../HANDOFF/feedback-round5/FEEDBACK.md)

- Confirmation has a fixed header, scroll body and plain pinned footer. Esc and the boxed close restore focus to the safe action or opener.
- The record header groups previous and next with the position readout. Dismiss discs remain visible and quick row controls have tonal fills.

The [component review](qa/REVIEW.md) records the current screenshot set and verification coverage.
