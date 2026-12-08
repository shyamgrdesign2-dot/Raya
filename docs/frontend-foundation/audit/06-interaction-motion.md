# 06. Interaction, motion, accessibility

Slice owner: interaction, motion, keyboard and accessibility for the Raya frontend foundation (shadcn/ui + Radix + Tailwind).
Branch: `Shyam_Design`. Planning only: nothing under `src/` was changed.
Evidence date: 7 Dec 2026. Line numbers are from the files as they are today.

---

## 1. Summary

Raya already has more interaction plumbing than it looks: a focus trap, a Cmd K search, `?` and G-sequences, a toast with Undo and Cmd Z, a route announcer, reduced-motion blocks. The problem is that none of it is a system. There are no motion tokens (27 hand-picked durations from `.12s` to `1.6s`), the same idea is animated five different ways, overlays have no exit motion at all, the app pretends to load (a 400ms fake skeleton hold on every section change, a progress bar for data that is already in memory), and the agent "working" state uses six competing animations (breathe, shimmer, spin, orbit, dots, blurred ghost bubbles). That last group is exactly what makes the product read as "AI demo" rather than a fast tool.

Decisions in this slice:

1. **CSS-first motion, no Framer Motion.** Radix keeps content mounted for CSS exit animations through `data-state`, `sonner` owns toast physics, `@dnd-kit` owns drag transforms. Together they cover every case on the list. `motion` (Framer) is an approved escape hatch only for shared-layout reorder, loaded with `LazyMotion`, and is not installed on day one.
2. **Four durations, four curves, one shift and one scale.** `100 / 150 / 200 / 300ms`; `standard`, `enter`, `exit`, `spring`. Exit is about 2/3 of enter. Nothing interactive runs longer than 300ms.
3. **One keymap file drives everything**: the global listener, the `?` sheet, tooltip hints, menu shortcut columns, command palette rows and `aria-keyshortcuts`. A shortcut that is not a keymap row does not exist.
4. **Kill fake latency in the chrome.** Routes render in the same frame. Indicators appear only after 300ms. Optimistic updates for every local mutation, with Undo.
5. **One focus ring that passes 3:1 everywhere**: 2px solid outline, 2px offset, `--ring` = green-500 in light, an inverse ring on the dark sidebar. Today's ring fails 3:1 on selected rows (2.94:1).
6. **"Snappy, non-AI" is enforced with numbers**: copy length caps, no paragraph under page titles, no sparkle glyph for actions, no gradient or shimmer for AI states, no stagger reveals.

---

## 2. Current state (evidence)

### 2.1 Keyboard

| Behavior | Where | Notes |
|---|---|---|
| Cmd K / Ctrl K opens global search, works while typing | `src/App.jsx:162-167`, `src/components/GlobalSearch.jsx:28` (`isSearchKey`) | Capture-phase listener. Palette is search plus 3 quick actions (`GlobalSearch.jsx` `ACTIONS`), no context commands, no shortcut hints on rows. |
| `?` toggles shortcut sheet | `src/components/Shortcuts.jsx:21-37` | Ignored while typing, with a modifier, or when any `[role=dialog]`/`[role=menu]` is open. |
| G then a letter | `Shortcuts.jsx:9-13`, 1200ms window (`:29`) | Map: H Home, T Tasks, P Deals, A Companies, E Events, S Signals, M Meetings, K Knowledge, J Agents, `,` Settings. Several targets (Tasks, Signals, Meetings) are not in the sidebar any more (see `images/2.png`). No pending-sequence feedback. |
| `raya:shortcuts` window event opens the sheet | `App.jsx:171`, fired from the user menu `Shell.jsx:86` | Shortcut sheet is reachable only via `?` or the profile menu. |
| Cmd Z runs the toast's Undo | `App.jsx:174-179` | Good pattern, keep. |
| Esc closes overlays | `ui.jsx:86` (Modal), `SidePanel.jsx:14`, `Outbound.jsx:23`, `Agents.jsx:455`, `Automations.jsx:786`, `ui.jsx:192` (Menu, capture + stopPropagation) | 6 independent window listeners. No layer stack: with a SidePanel open and a Modal on top, one Esc closes both (both listen on `window`, neither stops propagation). |
| Menu keyboard | `ui.jsx:196-205` | Up/Down/Home/End, letter accelerators (`it.key`), Tab closes. No typeahead. |
| Table cell grid nav | `src/components/RecordTable.jsx:83-84` | Arrows across cells. Only grid navigation in the app. |
| Cmd Enter submits | `Automations.jsx:166`, `Skills.jsx:236`, `Skills.jsx:454` | Ad hoc per field. |
| List navigation (J/K, arrows across rows), `/` to search, `[` sidebar, `N` new, approve keys | none | Not implemented. |
| Tabs and segmented controls | `ui.jsx:237-245` (`Tabs`), `ui.jsx:331-341` (`Segmented`) | `role=tab`/`radio` set, but no arrow-key roving: every tab is its own Tab stop, which breaks the ARIA tabs and radiogroup patterns. |
| `aria-keyshortcuts` | 0 uses in `src/` | Shortcuts are invisible to assistive tech. |
| Shortcut hints | 8 `<kbd>` uses in `src/`; sidebar search shows `⌘K` (`Shell.jsx:217`); user menu shows `?` as meta | Tooltips are native `title=` (508 occurrences): no kbd chip possible, no keyboard trigger, OS-defined delay. |

### 2.2 Focus

- `src/styles/focus.css` (56 lines) is loaded last (`main.jsx:30`) to win a specificity war against older rules; it needs `!important` in 7 places and a test (`tests/focus-rings.test.mjs`) to catch boxes that are missing from a hand-kept selector list (`focus.css:11-13`, `:14-15`).
- Ring: `:focus-visible { outline: 2px solid var(--border-focus); outline-offset: 2px }` (`focus.css:7`). `--border-focus` is `--green-400` `#05A64D` (`tokens.generated.css:26`). `docs/design-system.md:73` says "Green 700": doc and code disagree.
- Input modality hack: `main.jsx:35-37` sets `html[data-input=mouse|keyboard]`, `focus.css:31-34` hides rings after a pointer press and `focus.css:44-52` adds a second field ring only for keyboard. Radix plus native `:focus-visible` makes this unnecessary.
- Dialog focus: hand-written trap and restore in `useDialogFocus` (`ui.jsx:56-77`), used by `Modal` and `SidePanel`. Works, but duplicated by Radix `FocusScope` once we migrate.
- Skip link exists (`App.jsx:369`). Route changes do not move focus; they are announced only.

### 2.3 Hover and pressed states

- 209 `:hover` rules, 5 `(hover: hover)` / `(pointer: coarse)` guards. On touch, hover styles stick after tap.
- Buttons: `components.css:25-26` hover changes bg, border, ink and shadow; `:active` swaps to `--btn-bg-press` and drops shadow. No scale, no transition token.
- Icon buttons: 4 separate hover/active rule sets (`system.css:21-22`, `:25`, `:306-307`), different per container.
- Cards: hover adds `--shadow-2` (`system.css:319-320`, `:512`), with an `.12s` transition on some (`system.css:318`) and none on others.
- Sidebar rows: `transition: none` (`system.css:296`), hover bg swap.

### 2.4 Motion inventory

- **No motion tokens.** `src/tokens.js` defines colour, z-index and shadow only. 134 `transition`/`animation` declarations. Distinct durations in use: `.12s` (most), `120ms`, `.15s`, `.16s`, `.18s`, `.2s`, `.24s`, `.25s`, `.3s`, `.42s`, `.7s`, `.8s`, `1s`, `1.2s`, `1.3s`, `1.4s`, `1.6s`, `2s`, `2.4s`. One `transition: .2s` animates every property (`styles.css:391`, the toast).
- **29 `@keyframes`**, several duplicates: 5 spinners (`btn-spin` `styles.css:1270`, `rm-spin` `agent-state.css:17`, `rc-spin` `recents.css:28`, `sync-spin` `journey-sequence.css:61`, `sk-spin` `skills.css:37`), 3 rise/slide-ins (`rise`, `orun-rise`, `obp-rise`, `sk-in`, `tt-in`).
- **Name collision bug:** `@keyframes sk-in` is defined twice with different meanings: `page-guard.css:18` (`to { opacity: 1 }`, used by the page skeleton fade at `page-guard.css:8`) and `skills.css:40` (`from { opacity: 0; translateY }`). Keyframes are global, so whichever file loads last silently redefines the other.
- **Enter only, never exit.** Overlays render conditionally (`{open && createPortal(...)}` in `ui.jsx:209`, `Modal`, `SidePanel`), so close is a hard cut. Menu enter: `pop .12s` always translates down from above (`styles.css:374,380`), even when the menu opens upward (`placeMenu` up branch, `ui.jsx:128`). Modal: `rise .18s` (`styles.css:383`). SidePanel: only the scrim fades (`sidepanel.css:2`); the panel itself appears with no slide. Explore panel: `xp-in` slide (`styles.css:1345-1346`): drawers are inconsistent with each other.
- **Toast:** single slot (`store.jsx:1466-1474`), 2000ms plain, 5000ms with action, bottom-centre pill (`styles.css:391-394`). The text is cleared in the same render that removes `.show` (`App.jsx:303` renders `toast?.text`, which becomes `undefined`), so the pill fades out empty. A second `notify()` replaces the first with no stacking.
- **Sidebar collapse:** `width .16s ease` (`styles.css:1771`). Collapsed rules hide labels with `font-size: 0 !important` (`system.css:328`). In the user's light-mode captures the collapsed rail shows no nav icons, only the right-edge fragments of the expanded rows (`⌘K`, the `15` badge, the selected-row pill): `images/1.png`, `3.png`, `6.png`, `9.png`, `11.png`. Expanded state for comparison: `images/2.png`.
- **Fake loading:** `PageGuard.jsx:44-89`. Every hand-triggered move to another section holds a skeleton for `HOLD_MS = 400` (`:49`) and runs a 2px progress bar (`page-guard.css:24-27`), even though all data is in the browser (the comment at `:44-48` says this copies Peerlist's "fake loader, fake skeleton").
- **Simulated work in synchronous UI:** `Automations.jsx:149` (1400ms before a draft appears), `Skills.jsx:168` (1500ms), `Plays.jsx:103` (400ms "thinking" ticks), `Plays.jsx:197` (700ms), `Welcome.jsx:86,98` (450ms, 1200ms), `Import.jsx:408` (900ms), `Report.jsx:36` (1500ms), store chat replies after 1100ms (`store.jsx:1476`), outbound beats up to 4.6s (`outbound.js:406` `POST_BEATS`).
- **Agent states** (`src/styles/agent-state.css`): `raya-mark-thinking` breathe 1.4s (`:7`), `raya-mark-scaffolding` gradient shimmer (`:8`), `raya-mark-working` 2.4s icon spin (`:9`), `raya-mark-orbit` 1s ring spin (`:10`), typing dots (`:45-48`), ghost bubbles with `filter: blur(1px)` plus shimmer (`:52-53`), and bubbles that land one by one at `.32s` intervals with a blur-in (`:29-32`), so a 4-bubble answer takes 1.4s to finish appearing after it is ready.
- **Highlights:** `run-flash` 1.6s (`styles.css:1551`), `cx-flash` (`:1196`), `Workspace.jsx:255` flash 1600ms. Same idea, three implementations.

### 2.5 Reduced motion

- A global kill switch exists (`styles.css:1668`: every animation and transition at `.001s`), plus 15 local `prefers-reduced-motion` blocks that repeat it. JS checks in `ui.jsx:446`, `PageGuard.jsx:52`, `OutboundRun.jsx:483`, `Build.jsx:46`, `Demo.jsx:79`.
- The global rule also kills opacity fades, which are the safe, orienting part of motion. There is no in-app "Reduce motion" setting.

### 2.6 Screen reader support already present (keep)

- Route announcer: `App.jsx:180-184` (`#route-announcer`, polite, atomic, first load not announced) plus `document.title` per view (`App.jsx:86`).
- Live regions: toast `role=status` (`App.jsx:303`), `Sync.jsx:38`, `AgentState.jsx:69,92`, `SideChat.jsx:57` (`role=log`), `AgentChat.jsx:210,567`, `Build.jsx:77,171`, `TeamThread.jsx:117`, `Import.jsx:538`, `KnowledgeBase.jsx:147`, and others. About 20 regions, each local; no shared `announce()`.
- Modal discard guard (`ui.jsx:82-100`, `role=alert` on "Discard your changes?"). Keep the behavior.
- axe is a dev dependency and `tests/a11y.test.mjs` exists.

### 2.7 Contrast (computed from `tokens.generated.css`)

| Pair | Ratio | Verdict |
|---|---|---|
| Focus ring green-400 `#05A64D` on white | 3.20 | passes 3:1 by a hair |
| Focus ring green-400 on gray-50 `#F7FAFE` | 3.05 | marginal |
| Focus ring green-400 on gray-100 `#F0F6FE` (selected row, `--bg-selected`) | **2.94** | **fails 1.4.11** |
| White label on primary green-400 button ("New deal", `images/9.png`) | **3.20** | **fails 1.4.3 for 14px text** (needs 4.5) |
| `--text-muted` gray-500 on white | 4.89 | pass |
| `--text-muted` gray-500 on gray-100 | 4.50 | pass at the limit |
| `--text-disabled` gray-400 on white | 3.16 | exempt, but used for "quiet icons" too (`tokens.js:34`) |
| `--side-icon` gray-400 on `--side-bg-hover` gray-800 | 4.63 | pass |
| `--side-text-muted` gray-300 on gray-800 | 9.34 | pass |
| Proposed ring green-500 `#02833B` on white / gray-50 / gray-100 | 4.87 / 4.65 / 4.48 | pass |
| Proposed inverse ring green-300 `#95DFA5` on sidebar gray-900 | 12.15 | pass |
| Dark theme: green-500(dark) `#05A64D` on `#0D1014` / `#1F2938` | 5.96 / 4.58 | pass |

### 2.8 Z-index drift (affects overlay motion stacking)

Tokens say menus 50, sheets 60, modals 70, toasts 80, tooltips 90 (`tokens.js:57-61`). Code: `.menu` uses `--z-70` (`styles.css:374`), `.approvals-drawer-overlay` `--z-80` (`crm.css:302`), `.toast` `--z-90` (`styles.css:391`). A toast can sit above a tooltip; a menu sits at modal level.

### 2.9 What the screenshots show for this slice

- `images/7.png` (Notifications drawer): 13 items, each with its own Reject/Approve pair, no keyboard path through the queue, no visual of what happens on approve. This is the screen where `J/K` + `A/R` pays off most.
- `images/11.png`, `pipeline-1440.png` (Deals board): cards are draggable (`RecordViews.jsx:342`) but there is no lifted state, no drop placeholder, and only a "Drop here" text in empty columns; keyboard users have the `⋯ > Move to` menu only.
- `images/6.png` (Home): "Raya can make mistakes. Check the sources before you approve." sits permanently under the composer; sparkle glyph on "Review 13 changes"; the same sparkle on "6 suggestions" in `images/9.png`. The `spark` glyph appears 69 times in `src/`.
- `agents-390.png`: cards overflow the right edge at 390px, the top-bar search icon is clipped; touch targets are fine but layout is not (handed to the layout slice).

---

## 3. Problems (ranked)

1. **Fake latency in the chrome** (`PageGuard.jsx:49` 400ms hold, route bar, 400 to 1500ms timers in `Automations.jsx:149`, `Skills.jsx:168`, `Plays.jsx:103`, `Import.jsx:408`). Why it hurts: the single biggest cause of "not snappy". Users read waiting as slowness, and local data that appears after a skeleton reads as a fake.
2. **AI-flavoured motion and ornament** (six agent animations in `agent-state.css`, blur-in bubble stagger, gradient shimmer mark, sparkle on actions, permanent disclaimer line). Why it hurts: this is the "AI app" look the user wants gone. It also costs time: a ready answer takes up to 1.4s to finish appearing.
3. **No motion system** (no tokens, 19 durations, 29 keyframes, 5 spinners, a keyframe name collision). Why it hurts: every surface feels slightly different, which reads as sloppy; nothing can be tuned globally; the collision causes silent bugs.
4. **Overlays snap shut and stack badly** (no exit motion, wrong menu origin, one Esc closes two layers, z-index drift). Why it hurts: closing is the most frequent overlay action; a hard cut plus a wrong origin is what "cheap" feels like.
5. **Focus ring fails on selected surfaces and primary button text fails AA** (2.94:1 and 3.20:1). Why it hurts: keyboard users lose their place on the exact rows they are working on; the main CTA on every page is below AA.
6. **Keyboard model is partial and invisible** (no list navigation, no `/`, no `[`, no approve keys, G map points at pages that left the sidebar, 0 `aria-keyshortcuts`, hints only in a modal). Why it hurts: the review queue and boards are high-repetition work, and power users cannot discover what exists.
7. **Tabs and segmented controls break ARIA patterns** (no roving arrows in `ui.jsx:237`, `:331`). Why it hurts: screen-reader and keyboard users hit 4 to 6 Tab stops per tab row on every page.
8. **Toast is a single slot that drops messages and fades out empty**, 2s is too short for a sentence (WCAG 2.2.1 risk). Why it hurts: bulk actions (`ReviewTable.jsx:94`) fire several notifies; the user sees only the last.
9. **Collapsed sidebar is broken** (no icons in `images/1.png` and friends; labels hidden via `font-size: 0`). Why it hurts: it is the first thing the user called "not scalable"; the motion slice owns its transition and tooltip behavior.
10. **Native `title=` tooltips everywhere** (508). Why it hurts: no keyboard access, no shortcut chip, inconsistent delay, and they double-announce with `aria-label`.
11. **Hover without `(hover: hover)` guards** (209 rules, 5 guards). Why it hurts: sticky hover on iPad and phones.
12. **Reduced-motion kill switch removes fades too and there is no in-app switch.** Why it hurts: reduced motion should keep orientation (fades), and not every user knows the OS setting.

---

## 4. Target spec

### 4.1 Library decision: CSS-first, no Framer Motion

| Need | Owner | Why not Framer |
|---|---|---|
| Popover, menu, select, tooltip, dialog, sheet enter and exit | Radix `data-state="open|closed"` + CSS keyframes (shadcn already ships them via `tw-animate-css`) | Radix `Presence` waits for the CSS exit animation before unmount. No JS animation runtime needed. |
| Popover origin | Radix sets `--radix-popover-content-transform-origin` (and the menu, select, tooltip equivalents) | Origin-aware for free. |
| Toast stack, swipe, pause on hover | `sonner` (shadcn `Sonner`) | Built in. |
| Board drag, drop animation, keyboard drag, announcements | `@dnd-kit/core` + `@dnd-kit/sortable` | Drag needs transforms per pointer frame; dnd-kit does it outside React state. |
| Accordion and collapsible height | Radix `--radix-collapsible-content-height` | CSS. |
| List item insert/remove | CSS `grid-template-rows: 0fr -> 1fr` plus `@starting-style` | Two rules. Supported in Chrome 117+, Safari 17.5+, Firefox 129+. |
| Number count | 25-line `useCountTo` hook on `requestAnimationFrame` | Smaller than any library. |
| Tab indicator slide | CSS transform on a single indicator element, positions from a `ResizeObserver` | CSS. |

Escape hatch: if a later screen needs shared-layout reorder (for example re-sorting the Jobs list live), add `motion` with `LazyMotion` + `domAnimation` inside that one component. It is not installed with the foundation. Reason: every case above is covered, Framer adds 30 to 60 KB and a second motion vocabulary, and the design-taste skill's default of `MOTION_INTENSITY: 6` with perpetual micro-animations (`design-taste-frontend-v1/SKILL.md:10,70`) is the wrong register for a data-dense sales tool. **Raya runs at motion intensity 3**: state changes only, never ambient.

New dependencies for this slice (pin exact versions at install, per house rule):
`sonner`, `cmdk` (shadcn `Command`), `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `tinykeys` (sequence and `$mod` support, under 1 KB), `tw-animate-css` (installed by the shadcn CLI).

### 4.2 Motion tokens

File: `src/foundation/tokens/motion.css` (imported by the Tailwind entry CSS). Names mirror the Tesseract pattern (role-named, one meaning each) and the HMS kit precedent (`tesseract-kit/kit.css:14-24`: 80/120/150/180/240ms, standard/enter/exit curves).

```css
:root {
  /* Durations: the only four. Exit is ~2/3 of enter. */
  --duration-fast: 100ms;      /* hover colour, press, check, icon swap, tooltip */
  --duration-base: 150ms;      /* menus, popovers, select, tab indicator, segmented thumb */
  --duration-moderate: 200ms;  /* dialog, toast, sidebar collapse, accordion, row collapse, drop */
  --duration-slow: 300ms;      /* sheet/drawer enter, number count */
  --duration-exit-base: 100ms;
  --duration-exit-moderate: 150ms;
  --duration-exit-slow: 200ms;
  --duration-highlight: 1200ms; /* "just changed" background fade, the one long timing */

  /* Curves */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);   /* state changes in place: indicator, collapse, colour */
  --ease-enter: cubic-bezier(0.16, 1, 0.3, 1);   /* things arriving: popovers, sheets, toasts */
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);       /* things leaving: always shorter */
  --ease-spring: linear(0, 0.058, 0.191, 0.353, 0.514, 0.658, 0.776, 0.867, 0.933, 0.978, 1.006, 1.021, 1.027, 1.028, 1.026, 1.021, 1);
  /* spring: k 400, c 30, m 1 (zeta 0.75), 2.8% overshoot, settles in 300ms. Toggle thumb, checkbox tick, drop only. */

  /* Distances */
  --motion-shift: 4px;         /* popover and toast travel */
  --motion-shift-panel: 100%;  /* sheet travel */
  --motion-scale-in: 0.97;     /* popover and dialog start scale */
  --motion-press: 0.98;        /* button :active */
  --motion-press-icon: 0.94;   /* icon button :active */
  --motion-lift: 1.02;         /* dragged card */
}

@supports not (transition-timing-function: linear(0, 1)) {
  :root { --ease-spring: cubic-bezier(0.34, 1.3, 0.64, 1) }
}

/* Reduced motion: keep fades (they orient), drop travel and scale. */
@media (prefers-reduced-motion: reduce) { :root { --motion-shift: 0px; --motion-shift-panel: 0px; --motion-scale-in: 1; --motion-press: 1; --motion-press-icon: 1; --motion-lift: 1; --duration-slow: 150ms; --duration-highlight: 0ms } }
:root[data-motion="reduce"] { /* same values as above, set from Settings > Appearance > Reduce motion */ }
:root[data-motion="off"] *, :root[data-motion="off"] *::before, :root[data-motion="off"] *::after { transition-duration: 0ms !important; animation-duration: 0ms !important; animation-iteration-count: 1 !important }
```

Tailwind v4 mapping (in the entry CSS):

```css
@theme inline {
  --animate-duration-fast: var(--duration-fast);
  --ease-standard: var(--ease-standard);
  --ease-enter: var(--ease-enter);
  --ease-exit: var(--ease-exit);
  --ease-spring: var(--ease-spring);
}
```

Utilities used by components: `duration-[var(--duration-base)]` is banned in JSX; components use named classes from `motion.css` (`.motion-popover`, `.motion-sheet`, `.motion-press`) or Tailwind `ease-enter`/`ease-exit` with `duration-100|150|200|300`. A lint test (see 4.9) fails any `transition` or `animation` in CSS that does not reference a `--duration-*` token.

Rules:
- Animate `transform` and `opacity` only. Allowed exceptions: sidebar `width` (one element, 200ms), `grid-template-rows` for collapse, `background-color`/`border-color`/`color` for state.
- Never `transition: all`.
- Every animation is interruptible: a second click reverses from the current value (CSS transitions do this; keyframe animations must not be used for toggles).
- Never block input during motion. No `pointer-events: none` on content while it animates in.

### 4.3 Per-component behavior

| Component | Trigger | What moves | Duration / curve | Reduced motion |
|---|---|---|---|---|
| Button | hover | bg, border colour | fast / standard | same |
| Button | `:active` | `scale(var(--motion-press))` | fast / standard in, base out | no scale |
| Button (loading) | action over 300ms | leading icon becomes `Spinner` 14px; label stays; width locked with `min-width` from first render | spinner appears after 300ms delay | spinner static ring with text "Saving" for SR |
| IconButton | `:active` | `scale(var(--motion-press-icon))` | fast | no scale |
| Clickable card | hover | border to `--border-strong`, shadow-1 to shadow-2 | fast / standard | same |
| Clickable card | `:active` | shadow back to shadow-1 | fast | same |
| Table / list row | hover, active row | bg swap, **no transition** (0ms) | instant | same |
| Row actions (hover reveal) | row hover or `:focus-within` | opacity 0 to 1 | instant; always visible under `(hover: none)` | same |
| Tabs (line) | selection | one 2px indicator: `translateX` + `scaleX` from measured tab box | moderate / standard | no slide, instant |
| Tabs content | selection | no animation, no fade; scroll position kept per tab | instant | same |
| Segmented / ToggleGroup | selection | thumb `translateX` | base / standard | instant |
| Toggle (switch) | change | thumb `translateX`, track colour | base / spring (thumb), fast (track) | no spring, instant |
| Checkbox | check | tick icon `scale(.8 -> 1)` + opacity | fast / spring | opacity only |
| Chevron (disclosure, select) | open | `rotate(180deg)` | base / standard | instant |
| Accordion / Collapsible | open, close | height via `--radix-collapsible-content-height` | moderate / standard, exit-moderate / exit | instant |
| Tooltip | hover 400ms, focus immediate; 300ms skip window | opacity + `scale(.97)` from Radix origin + 4px from `data-side` | fast / enter in, 75ms out | opacity only |
| Popover, DropdownMenu, Select, ContextMenu, HoverCard | open | opacity 0 to 1, `scale(var(--motion-scale-in))` to 1, origin `var(--radix-*-content-transform-origin)`, travel `--motion-shift` away from `data-side` | base / enter | opacity only, base |
| Same | close | opacity to 0, no travel | exit-base / exit | opacity |
| Dialog | open | scrim opacity (base), content opacity + `scale(.97 -> 1)` centred | moderate / enter | opacity only |
| Dialog | close | content opacity + `scale(1 -> .98)` | exit-moderate / exit | opacity |
| AlertDialog (confirm) | open | same as Dialog, focus on the safe action | moderate / enter | opacity |
| Sheet (right drawer) | open | `translateX(100%) -> 0`, scrim fade (moderate) | slow / enter | opacity only, base |
| Sheet | close | `translateX(0 -> 100%)` | exit-slow / exit | opacity, exit-base |
| Sheet on phone (<640px) | open | bottom sheet `translateY(100%) -> 0` (shadcn `Drawer`), drag to dismiss | slow / enter | opacity |
| Nested detail inside a sheet | navigate | content cross-fade, back button appears; **no second sheet on top** | base / standard | instant |
| Command palette | open | opacity + `scale(.98 -> 1)`, at 12vh from top | base / enter | opacity |
| Command palette | close | **instant** (0ms): the user has already chosen | 0 | 0 |
| Palette result highlight | arrow keys | bg swap | instant | same |
| Toast (sonner) | enter | from `translateY(100%)` + opacity | moderate / enter | opacity |
| Toast | exit | opacity + `translateY(var(--motion-shift))` | exit-moderate / exit | opacity |
| Toast stack | 2+ toasts | collapsed stack, front toast full, max 3 visible, expand on hover/focus | moderate / enter; override sonner's built-in 400ms through its CSS so it matches the token | no expansion motion |
| Sidebar | `[` or toggle | `width` 240 to 56px; labels opacity out first (exit-base), then width (moderate / standard); on expand width first, labels fade in with 50ms delay | moderate / standard | instant |
| Sidebar collapsed | hover or focus on a rail item | Tooltip `side="right"`, label + kbd, delay 0 after first (skip window) | tooltip spec | same |
| Route change | navigate | **nothing animates**; content swaps in the same frame; scroll restored per route; focus to `h1` (see 4.6) | 0 | 0 |
| List item insert (new deal, new approval) | add | row height `grid-template-rows 0fr -> 1fr` (moderate / standard) + "just changed" bg | moderate, highlight 1200ms / exit | height instant, highlight none, row gets a "New" text tag for 5s |
| List item remove (approve, reject, delete) | remove | opacity 1 to 0 (exit-base), then height collapse (moderate / standard); focus moves to next row | 100 + 200ms | instant removal, focus still moves |
| Inline edit saved / value changed by agent | commit | "just changed": `--bg-highlight` (primary-bg-subtle) fades to transparent | highlight / exit | none |
| Copy | click | icon swaps to check for 1500ms, `announce("Copied")` | fast | same |
| Number change (column totals, KPI, tab counts) | value changes in-session | `useCountTo` tween, Geist Mono `tabular-nums`, no width jump | slow / standard | instant |
| Count badge (sidebar `15`) | change | no tween; value swaps | instant | same |
| Skeleton | loading | opacity pulse 1 to .6, 1.6s ease-in-out, infinite | 1.6s | static |
| Spinner | busy over 300ms | 14px ring rotate 800ms linear | 800ms | static ring, SR text |
| Agent working dot | agent running | 6px dot opacity .4 to 1, 1.6s ease-in-out | 1.6s | static dot + "Working" label |

What must **never** animate:

- Route and tab content swaps, table sort, filter results, search results.
- Text content and labels (no typewriter, no word-by-word reveal, no blur-in).
- Focus rings (outline appears at once; remove `transition` on `outline`/`box-shadow` for focus).
- Layout on hover: no `translateY` lift on cards, no size change on buttons.
- Page backgrounds, gradients, glows, borders that "breathe".
- Anything on first paint of a view: no load-in stagger, no counting up from 0, no skeleton for data already in memory.
- The scrim: solid `--scrim`, no `backdrop-filter: blur` (`styles.css:381` uses `blur(2px)`; drop it, it costs frames on large tables).
- Infinite animations other than the spinner, skeleton pulse and agent working dot. Max one infinite animation per row and per card.

### 4.4 Loading and feedback rules

| Expected wait | Show |
|---|---|
| under 100ms | nothing; the state change is the feedback |
| 100 to 300ms | nothing new (indicator would flash); the pressed state holds |
| over 300ms | inline `Spinner` in the control that caused it (`useDelayedFlag(300)`); other controls in that row disabled |
| over 300ms, first load of a region whose layout is known | `Skeleton` in the real layout (table rows at real height, cards at real size); never a generic block |
| over 2s | label the step ("Reading 42 emails"), keep the spinner |
| over 10s | move to background: the agent row shows "Working", the user can leave; completion lands in Notifications and a toast |
| refetch of data already on screen | keep the data, no skeleton; only the Refresh control spins if the user pressed it |

Optimistic UI is the default for every local mutation: stage change, approve, reject, toggle, rename, reorder, star, assign. The UI changes in the same frame, a toast offers Undo, `Cmd Z` runs it. On failure: restore the value, flash the row with `--danger-bg-subtle` (highlight timing), toast "Could not move Acme Corp. Try again" with a Retry action, focus stays put.

Prototype simulation: keep simulated delays only where the prototype demonstrates a real backend agent run (`POST_BEATS`, chat replies), and replace generic "thinking" with real step labels. Remove simulated delays from synchronous UI (`PageGuard` hold and bar, `Automations.jsx:149`, `Skills.jsx:168`, `Plays.jsx:103,197`, `Import.jsx:408`, `Report.jsx:36`, `Welcome.jsx:86,98`) unless the user confirms they are demo storytelling (open question 1).

### 4.5 Signature interactions

**Approval accept/reject** (Notifications drawer `images/7.png`, Review, agent cards `images/1.png`):

```
Before (active row: bg-selected, ring when keyboard)
┌───────────────────────────────────────────────────────────────┐
│ Northstar Bio, Pilot                                          │
│ Close date   Dec 24, 2026  →  Jan 7, 2027                     │
│ "Procurement needs until 7 Jan."  Maya Reeves, email, 14h     │
│                                   [Reject  R] [Approve  A]    │
└───────────────────────────────────────────────────────────────┘
Press A (or click Approve), 0ms:
│ ✓ Approved                                   Undo   ⌘Z        │   one line, check icon, primary-text
after 600ms hold: row fades (100ms) and collapses (200ms); next row becomes active and focused
toast: "Close date updated on Northstar Bio"  [Undo]
SR: "Approved. 9 waiting."
```

- Reject is the same with "Rejected" in `--text-muted`, toast "Rejected. Nothing was sent."
- Approve all: confirm only when the batch includes sends or more than 10 changes (existing `BlastConfirm`, `ui.jsx:105`), then all rows collapse together (no stagger), one toast "10 changes approved" with Undo.
- An approved email draft does not send in the same frame: it enters a 5s "Sending in 5s, Undo" window, because a send cannot be undone (open question 2).
- Keys never repeat-fire: `A` ignores `e.repeat`.

**Board drag** (`RecordViews.jsx:328-356` -> `BoardDnd`):

```
Lifted card                      Origin slot                 Target column
┌─────────────────────┐          ┌ ─ ─ ─ ─ ─ ─ ─ ─ ┐         ┌─ Negotiation 1 ── $420K ─┐   column bg: --bg-subtle-hover
│ Helix Data, Enterpr │ shadow-3 │                 │ dashed  │ Acme Corp, Platform …    │
│ $260,000            │ scale    └ ─ ─ ─ ─ ─ ─ ─ ─ ┘ 1px     │ ┌ ─ insertion line 2px ┐ │
└─────────────────────┘ 1.02                                  └──────────────────────────┘
Drop: card animates to its slot (moderate / spring), column totals count (slow), "just changed" on the card.
```

- Pointer: 4px activation distance; cursor `grabbing`; auto-scroll at 48px from the board edge.
- Keyboard (dnd-kit `KeyboardSensor`): focus card, `Space` lift, arrows move between cards and columns, `Space` drop, `Esc` cancel. Announcements: "Picked up Helix Data. In Discovery, position 1 of 2." / "Moved to Negotiation." / "Dropped in Negotiation, position 2 of 2."
- The `⋯ > Move to` menu stays as the non-drag path; it uses the same optimistic move and toast.
- No card rotation, no tilt.

**Agent "working" state** (replaces `RayaMark` variants and ghost bubbles in `agent-state.css:7-12,24-53`):

```
● Working · Drafting 3 emails                          0:42
  ✓ Read 18 replies
  ✓ Matched 3 contacts
  ◌ Drafting emails           (14px spinner on the current step only)
```

- One dot (6px, `--primary-solid`, opacity pulse 1.6s), one plain label, elapsed time in Geist Mono. Steps check off with a fast icon swap.
- Streaming text appends as it arrives; no per-bubble delay, no blur. Typing dots only before the first token, one instance per view.
- States and colours: Working (primary), Needs you (warning dot, no pulse), Paused (gray, no pulse), Done (check, no pulse), Failed (danger, no pulse). Only Working moves.
- The Raya mark is a logo; it never animates.

**Sequence pending chip** (after `G`):

```
                                       bottom-left, 8px from the sidebar edge
                                       ┌──────────────┐
                                       │ G  then …    │   Kbd chips, fades in fast, gone at 1000ms or on next key
                                       └──────────────┘
```

### 4.6 Keyboard and command model

**Single source:** `src/foundation/keyboard/keymap.js`

```js
// { id, keys, scope, group, label, when? }  keys use tinykeys syntax: '$mod+k', 'g d', 'Shift+?'
export const KEYMAP = [
  { id: 'palette', keys: '$mod+k', scope: 'global', group: 'General', label: 'Command menu', allowInInput: true },
  ...
]
```

`KeyboardProvider` (mounted in `App.jsx` beside the route announcer) owns one `tinykeys` listener and a scope stack: `overlay > list > page > global`. Components register with `useHotkey(id, handler, { scope, enabled })`. `ShortcutSheet`, `TooltipHint`, `DropdownMenuShortcut` and command palette rows read labels and keys from `KEYMAP` by `id`. `aria-keyshortcuts` is set from the same row.

**Global map**

| Keys | Scope | Action | Notes |
|---|---|---|---|
| `⌘K` / `Ctrl K` | global, works in inputs | Command menu | toggles |
| `/` | global | Focus the page search (`data-shortcut="search"`) | falls back to the palette when the page has none |
| `?` | global | Keyboard shortcuts sheet | |
| `[` | global | Collapse or expand the sidebar | persists per browser (today's `raya_side_mini`, `App.jsx:146-148`) |
| `G` then `H` | global | Home | |
| `G` then `N` | global | Notifications drawer | |
| `G` then `D` | global | Deals | was `G P` |
| `G` then `E` | global | Events | |
| `G` then `C` | global | Companies | was `G A` |
| `G` then `A` | global | Agents | was `G J` |
| `G` then `U` | global | Automations | |
| `G` then `K` | global | Knowledge | |
| `G` then `R` | global | Artifacts | |
| `G` then `I` | global | Connectors (integrations) | |
| `G` then `,` | global | Settings | |
| `N` | page | Primary create on the page (New deal, New job) | clicks the element with `data-shortcut="new"` |
| `F` | page | Open Filter | |
| `⌘Z` / `Ctrl Z` | global | Undo the last toast action | browser undo wins in text fields (keep `App.jsx:174-179`) |
| `J` / `↓` | list | Next row (or card in a board column) | roving active row, one Tab stop per list |
| `K` / `↑` | list | Previous row | |
| `Home` / `End` | list | First / last row | |
| `Enter` or `O` | list | Open the active row (sheet or page) | never runs the row's next step |
| `E` | list | Edit the active record (inline or edit sheet) | |
| `X` | list | Select the active row; `Shift J/K` extends | |
| `.` | list | Row actions menu | HMS precedent |
| `A` | review | Approve the active item | the one bare-key write, see conflict rule 5 |
| `R` | review | Reject the active item | |
| `⌘Enter` | form, composer | Submit / send | replaces the ad hoc handlers in `Automations.jsx:166`, `Skills.jsx:236,454` |
| `⌘S` | sheet, form | Save in the topmost layer | |
| `Esc` | overlay | Close the top layer only; in a list, clear selection, then blur | |
| `←` `→` | tablist, toggle group | Move between tabs (Radix roving) | automatic activation for light tabs, manual for heavy ones |
| `Space` | board card | Lift / drop | dnd-kit |

**Conflict rules**

1. Bare keys never fire when the target is `input`, `textarea`, `select`, `[contenteditable]`, `[role=textbox]`, `[role=combobox]`, or during IME composition (`e.isComposing`). Only rows marked `allowInInput` (`⌘K`, `⌘Enter`, `⌘S`, `Esc`) run there.
2. When an overlay is open, only the overlay scope, `Esc` and `⌘K` are live. Esc closes one layer per press (Radix `DismissableLayer` handles this; the six `window` Esc listeners listed in 2.1 are deleted).
3. Never bind: `⌘` + `N T W L R P F D H Q M B U`, `⌘⇧` + `I J C`, `F5`, `F12`, `Alt ←/→`, bare `Space` outside boards (page scroll), `⌘1..9` (browser tabs).
4. Sequences: `G` waits 1000ms; any non-matching second key cancels silently. `G` then a key is never also a single-key binding on the same scope.
5. Write actions on bare keys exist only in the review scope (`A`, `R`), only with a visible active item, never on `e.repeat`, always with Undo. Everywhere else, bare keys navigate, open or focus; they never write.
6. Every shortcut has a visible control. No shortcut-only feature.
7. Letters match `e.key` (layout aware); punctuation (`[`, `/`, `.`) matches `e.code` fallback so AZERTY users still get them (tinykeys handles both).
8. Hardware keyboards on iPad get the same map; on `(pointer: coarse)` without a keyboard nothing changes.

**Hints**

- `Kbd` (shadcn `kbd`): Geist Mono 11px / 16px line, min-height 18px, padding `0 4px`, radius 4px, 1px `--border-default`, bg `--bg-subtle`, text `--text-muted`. Mac glyphs `⌘ ⇧ ⌥ ⌃ ↵`; elsewhere `Ctrl`, `Shift`, `Alt`, `Enter`. A sequence renders `G` `then` `D` with "then" in 11px Manrope muted.
- Tooltip with hint (every icon button and every primary CTA that has a key):

```
┌────────────────────────┐
│ New deal   N           │   12px Manrope label, 6px gap, Kbd chip(s)
└────────────────────────┘
```

- Menu rows: shortcut column right-aligned via `DropdownMenuShortcut` wrapping `Kbd`.
- Inline chips only in three places: the sidebar Search row (`⌘K`), page search fields (`/` inside the field's trailing slot until focused), and the composer (`⌘↵` next to Send). Nowhere else inline: hints live in tooltips, menus, the palette and the sheet.

**Command palette** (shadcn `Command` on `cmdk`, replaces `GlobalSearch.jsx`; keep its scoring `hit`/`score` at `GlobalSearch.jsx:37-52` and per-object groups):

```
┌──────────────────────────────────────────────────────────┐
│ [search] Search or run a command…                    esc │
├──────────────────────────────────────────────────────────┤
│ ON THIS PAGE                                             │
│   New deal                                           N   │
│   Switch to Table                                        │
│ GO TO                                                    │
│   Home                                             G H   │
│   Deals                                            G D   │
│ RECENT                                                   │
│   Acme Corp, Platform expansion              Deal        │
│ ─────────────────────────────────────────────────────── │
│   Ask Raya: "acme renewal"                           ↵   │
└──────────────────────────────────────────────────────────┘
```

Empty query: page actions, Go to, Recent (5). Query: matched records per group (max 5, "Show all N"), then commands, then "Ask Raya" last. Close is instant. Focus returns to the opener (keep `App.jsx:157-158` behavior; Radix Dialog does it).

**Shortcut sheet**: Dialog, size medium, a filter field at top, groups General, Go to, Lists, Review, Board, Forms, two columns at 720px and up. Opened by `?`, from the palette ("Keyboard shortcuts"), and the user menu (keep `raya:shortcuts` event as a bridge until `Shell.jsx` is migrated).

### 4.7 Accessibility spec

**Focus ring tokens** (`src/foundation/tokens/color.css`, owned jointly with the colour slice):

```css
:root {
  --ring: var(--green-500);          /* #02833B: 4.87 white, 4.48 gray-100 */
  --ring-inverse: var(--green-300);  /* #95DFA5 on the dark sidebar: 12.15 */
  --ring-danger: var(--danger-solid);
  --ring-width: 2px;
  --ring-offset: 2px;
}
.dark { --ring: #05A64D; }           /* dark green-500: 5.96 on #0D1014, 4.58 on #1F2938 */

*:focus-visible { outline: var(--ring-width) solid var(--ring); outline-offset: var(--ring-offset) }
.sidebar *:focus-visible { outline-color: var(--ring-inverse) }
[data-ring="inset"]:focus-visible { outline-offset: calc(var(--ring-offset) * -1 - 1px) } /* tabs, table cells, anything inside overflow clip */
```

- Outline, not `box-shadow`, so the ring survives Windows forced-colors mode. Override shadcn's default `focus-visible:ring-[3px] ring-ring/50` (50% alpha fails 3:1) in every generated component: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`.
- Fields: border turns `--ring` on focus (1px) plus the 2px outline only on `:focus-visible` from keyboard. One ring per control, the existing rule from `focus.css:1-5` survives as a principle, not as 56 lines of overrides.
- Delete `main.jsx:32-37` modality and `focus.css:31-34,44-52` once Radix components are in.
- Primary button text: either darken `--primary-solid` to green-500 (white text 4.87:1) or keep green-400 with green-800 text. Recommend green-500 fill (colour slice decides, flagged here because it is an AA failure).

**Target sizes** (`--control-h`, owned with the density slice):

| Element | Pointer fine | Pointer coarse |
|---|---|---|
| Button, input, select | 32px | 40px |
| Icon button | 32px box, icon 16px | 40px box |
| Table row | 40px | 48px |
| Sidebar row | 32px | 40px |
| Checkbox / switch hit area | 24px min (WCAG 2.5.8) | 40px |
| Kbd chip, badge | not interactive | not interactive |

Hover styles only under `@media (hover: hover)`; touch gets `:active` feedback instead. Row actions always visible under `(hover: none)`.

**ARIA through Radix (replace hand-rolled)**

| Today | New | Gains |
|---|---|---|
| `Tabs` `ui.jsx:237` | Radix Tabs | roving arrows, `aria-controls`, one Tab stop |
| `Segmented` `ui.jsx:331` | Radix ToggleGroup (`type="single"`) | radiogroup semantics, arrows |
| `Menu`/`MoreMenu`/`Select` `ui.jsx:146-232` | DropdownMenu, Select, ContextMenu | typeahead, submenus, collision handling, focus return, origin var |
| `Modal` `ui.jsx:82`, `useDialogFocus` `ui.jsx:56` | Dialog, AlertDialog | focus scope, `aria-modal`, required title (`VisuallyHidden` when not shown), layered Esc |
| `SidePanel.jsx`, approvals drawer | Sheet | same, plus slide |
| `title=` (508) | Tooltip (opens on focus too, `TooltipProvider delayDuration={400} skipDelayDuration={300}`) | keyboard access, Kbd chip |
| Sidebar sections | Collapsible | `aria-expanded` |
| `GlobalSearch.jsx` listbox | cmdk Command | combobox + listbox, `aria-activedescendant` |

Keep the Modal discard guard (`ui.jsx:82-100`) as a `Dialog` prop `confirmDiscard`.

**Announcements**

- Keep the route announcer (`App.jsx:180-184`) and `document.title`.
- Add one `announce(message, { politeness = 'polite' })` util with a single polite and a single assertive region (`src/foundation/a11y/announce.js`), mounted once. Use it for: filter result counts ("12 deals"), approve/reject ("Approved. 9 waiting."), drag results, copy, bulk results, save errors (assertive). Local `aria-live` regions stay only for streaming logs (`role=log` in chat).
- Toasts use sonner's own live region; do not also call `announce` for the same message.
- After in-app navigation from the sidebar, palette or a `G` sequence, move focus to the page `h1` (`tabIndex={-1}`, no visible ring on programmatic focus via `:focus:not(:focus-visible)`). Mouse navigation does the same; it costs nothing visually and keyboard users land at the content.

**Reduced motion**

- Token-level (4.2): travel and scale go to zero, fades remain at 100 to 150ms, infinite animations stop and show a static state with a text label.
- In-app switch: Settings > Appearance > Motion: System (default), Reduced, Off. Sets `html[data-motion]`. Stored with the theme choice (`theme.js`).
- Delete the global `.001s` kill switch (`styles.css:1668`) and the 15 local blocks once components use tokens.

### 4.8 "Snappy, non-AI" rules

Response budget:
- Pressed state within one frame. Optimistic result within 100ms. Navigation in the same frame. Indicator only after 300ms.

Copy and density caps (house rule: no em dashes anywhere in UI):

| Element | Cap |
|---|---|
| Page title | 1 to 3 words, no subtitle paragraph. `PageHead desc` is removed (`Plays.jsx:48`, `Events.jsx:91`, `Artifacts.jsx:68`); allowed instead: a state line in caption size, max 60 characters ("13 waiting") |
| Section header | label + count, no subtitle |
| Button | max 3 words, verb first ("New deal", "Approve all") |
| Tooltip | max 6 words + Kbd |
| Menu item | max 4 words |
| Toast | one sentence, max 60 characters, past tense, names the object ("Deal moved to Negotiation"), max 1 action |
| Empty state | title max 6 words, one line max 80 characters, one CTA |
| Error | what happened + what to do, max 2 short sentences, no apology |
| Confirm dialog | title is the question, body max 2 lines with numbers (keep `BlastConfirm` pattern), buttons name the action ("Delete 3 deals", not "OK") |

Visual rules:
- No sparkle or magic glyph on actions. "6 suggestions" and "Review 13 changes" get a verb icon (Iconsax linear `lamp-on`, `task-square`). The `spark` glyph is the Raya logo only.
- No gradients, glows, shimmers or blur on AI states. AI work looks like any other job: a status, steps, a result.
- No persistent disclaimers in the main flow (the "Raya can make mistakes" line in `images/6.png`); move it into the composer's info popover and the first-run tour (open question 3).
- No stagger reveals, no count-ups on load, no typewriter text.
- Progressive disclosure: one visible primary action per row and card (existing rule in `ui.jsx:226`), the rest in `⋯`; filters behind "Filter" with chips for active ones; evidence and reasoning behind an expand, not inline.
- Numbers (amounts, counts, dates in tables, elapsed time) in Geist Mono `tabular-nums` so changing values never shift layout.
- Status words beat icons: "Working", "Needs you", "Paused" with a dot, never a dot alone.

### 4.9 Guardrails (tests, alongside `tests/`)

- `motion-tokens.test.mjs`: fail on any `transition`/`animation` in `src/**/*.css` that does not use `var(--duration-*)`, on `transition: all`, on duplicate `@keyframes` names, and on durations over 300ms outside the allow list (spinner, skeleton, working dot, highlight).
- `keymap.test.mjs`: every `KEYMAP` row renders in the sheet; no reserved combo (rule 3); no single key that is also a `G` sequence second key in the same scope; every `data-shortcut` in the DOM maps to a row.
- Extend `tests/a11y.test.mjs` (axe) to run each route with the sidebar collapsed, a sheet open, and the palette open; add a contrast check for `--ring` against `--bg-surface`, `--bg-subtle`, `--bg-selected`, `--side-bg`, `--side-bg-hover` (3:1 minimum).
- Playwright smoke: Tab through Deals, focus never lost, Esc closes exactly one layer, `G D` lands on Deals with focus on the `h1`, `[` toggles the sidebar, `A` on Notifications approves the active item and focus moves to the next.

---

## 5. Component needs (this slice)

| New component / util | Path (proposed) | Replaces | Notes |
|---|---|---|---|
| Motion tokens + utility classes | `src/foundation/tokens/motion.css` | 134 ad hoc rules, 29 keyframes | 4.2 |
| `KeyboardProvider`, `useHotkey`, `KEYMAP` | `src/foundation/keyboard/` | `Shortcuts.jsx` `useShortcuts`, `App.jsx:162-179` listeners | tinykeys |
| `Kbd`, `KbdSequence` | `src/components/ui/kbd.jsx` (shadcn) | 8 raw `<kbd>` | Geist Mono |
| `Tooltip` + `TooltipHint` | `src/components/ui/tooltip.jsx` | 508 `title=` | label + Kbd + `aria-keyshortcuts` |
| `ShortcutSheet` | `src/components/app/shortcut-sheet.jsx` | `Shortcuts.jsx:43-54` | from KEYMAP |
| `CommandPalette` | `src/components/app/command-palette.jsx` | `GlobalSearch.jsx` | cmdk, keep scoring |
| `SequenceChip` | `src/components/app/sequence-chip.jsx` | none | `G then…` |
| `Toaster` + `toast()` helpers (`toast.undo(text, onUndo)`) | `src/components/ui/sonner.jsx`, `src/foundation/feedback/toast.js` | `store.jsx:1464-1474`, `App.jsx:303` | keep Cmd Z bridge |
| `announce()` + `LiveRegions` | `src/foundation/a11y/announce.js` | scattered regions | one polite, one assertive |
| `RouteFocus` | `src/foundation/a11y/route-focus.jsx` | none | focus `h1` after nav |
| `Dialog`, `AlertDialog` (with `confirmDiscard`) | shadcn | `ui.jsx` `Modal`, `BlastConfirm`, `useDialogFocus` | |
| `Sheet` (right), `Drawer` (phone bottom) | shadcn | `SidePanel.jsx`, approvals drawer, explore panel | one sheet at a time, in-sheet back nav |
| `DropdownMenu`, `Select`, `ContextMenu`, `Popover`, `HoverCard` | shadcn | `ui.jsx` `Menu`, `MoreMenu`, `Select` | origin-aware motion |
| `Tabs` with sliding indicator | `src/components/ui/tabs.jsx` | `ui.jsx:237` | Radix + indicator |
| `ToggleGroup` (segmented) | shadcn | `ui.jsx:331` `Segmented` | |
| `Button` (press scale, `loading` prop with delayed spinner) | shadcn, extended | `.btn` family | |
| `IconButton` (required `label`, tooltip built in) | `src/components/ui/icon-button.jsx` | `.icon-button` | |
| `Spinner` + `useDelayedFlag(ms)` | shadcn `spinner` + `src/foundation/hooks/` | 5 spinner keyframes | |
| `Skeleton` + `TableSkeleton`, `CardGridSkeleton`, `BoardSkeleton` | shadcn + app | `PageSkeleton` | used in Suspense fallback only, after 300ms |
| `useRovingList` (J/K, arrows, Home/End, Enter, X, `.`) | `src/foundation/keyboard/use-roving-list.js` | none | lists, review queue, board columns |
| `CollapseItem` (insert/remove) | `src/components/ui/collapse-item.jsx` | none | grid-rows + starting-style |
| `useJustChanged` / `.just-changed` | `src/foundation/feedback/` | `run-flash`, `cx-flash`, `Workspace.jsx:255` | 1200ms |
| `AnimatedNumber` / `useCountTo` | `src/components/ui/animated-number.jsx` | none | Geist Mono tabular |
| `BoardDnd` | `src/components/records/board-dnd.jsx` | `RecordViews.jsx:328-356` | dnd-kit, keyboard sensor, announcements |
| `ApprovalItem` (pending, decided, removing) | `src/components/review/approval-item.jsx` | `ApprovalCard.jsx`, `ReviewTable.jsx` rows | A/R keys, 600ms decided hold |
| `AgentStatus`, `StepList` | `src/components/agents/agent-status.jsx` | `AgentState.jsx` `RayaMark` variants, ghosts | one dot, one pulse |
| `MotionPreference` | `src/foundation/a11y/motion-preference.js` | `styles.css:1668`, 15 local blocks | `data-motion` |

Old to new deletions: `PageGuard.jsx` `useRouteLoad`, `RouteProgress`, `RouteHold` (keep `PageError` and `NotFound`), `page-guard.css:18-28`, `main.jsx:32-37`, `focus.css` (replaced by 10 lines of ring tokens), `agent-state.css:5-17,24-53`.

---

## 6. Open questions

1. Are the simulated delays in `Automations.jsx:149`, `Skills.jsx:168`, `Plays.jsx:103,197`, `Import.jsx:408`, `Report.jsx:36` and `Welcome.jsx` deliberate demo storytelling, or can they go? Agent run beats (`POST_BEATS`) stay either way.
2. Should approving an email draft hold a 5 second "Sending in 5s, Undo" window before it sends, given a send cannot be reversed?
3. Can the "Raya can make mistakes. Check the sources before you approve." line leave Home (`images/6.png`) and live in the composer's info popover, or is it a legal requirement to keep it visible?
4. The new `G` map changes three existing letters (`G P` to `G D`, `G A` to `G C`, `G J` to `G A`) and drops Tasks, Signals and Meetings, which are no longer in the sidebar. OK to break the old map, or keep the old letters as hidden aliases for one release?
5. `A` / `R` as bare keys in the review queue goes against the HMS godbook's "no bare key runs a write action" (`interaction-accessibility.md` section 1). Accept the scoped exception for Raya (active item, no repeat, Undo), or require `Shift A`?
6. Primary green: move the button fill to green-500 so white text passes AA (4.87:1), or keep the brighter green-400 and change label colour? (Shared with the colour slice.)
7. Toast placement: bottom-right on desktop (keeps the bottom-centre "Ask Raya" pill in `pipeline-1440.png` clear), bottom-centre above the composer on phones. Confirm.
8. Do you want an in-app Motion setting (System, Reduced, Off) in Settings > Appearance, or only follow the OS?
