# C6. Loading, progress, empty and error

Owner: component workshop, cluster 6. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: design spec plus a working specimen. Nothing under `src/`, `tests/` or `package.json` was changed.

- Specimen: `specimens/c6-states.html` (self-contained; Manrope and Geist Mono from self-hosted fonts; Theme and Motion toggles; `?theme=light|dark`, `?motion=reduce`). Open the file directly in Chrome.
- Screenshots: `shots/c6-states-light.png`, `shots/c6-states-dark.png` (1440 x 2200, headless Chrome); after the critic pass `shots/c6-states-critic-light.png`, `shots/c6-states-critic-dark.png`. The Critic section at the end lists what changed and overrides any older line it contradicts.
- Components: skeletons per archetype, spinner, the working mark (working spark), progress bar, progress ring (including the Undo countdown), step list for AI work, empty states, error banners and retry, partial data.

House rules for this file and every string it proposes: no em dashes, sentence case, digits for numbers, no shimmer, terse copy, motion on `transform` and `opacity` only.

---

## 0. Decisions in one screen

1. **Two loaders, two meanings, never mixed.** The neutral spinner means "the thing you pressed is doing I/O" (save, sync, upload). The working spark means "a Raya teammate is working for you". Report measurable work in the adjacent progress label. A view never shows both for the same piece of work.
2. **Keep the brand spark at the centre.** The four-point spark stays recognisable while the comet moves through Raya’s working state.
3. **Every state has a glyph and a word.** Colour is the third signal, never the first. Running and done are no longer the same green (`OutboundRun` today), stopped no longer borrows the pause icon, failure is no longer reported as "Needs you".
4. **Paused, stopped and waiting on you are three different things** with three glyphs: paused is two neutral bars and is resumable; stopped is a neutral square and is final; waiting on you is a person in a haldi disc and is the only state that asks for a decision.
5. **Play and pause morph in place.** One button, one 16px slot, the outgoing glyph turns 90deg and shrinks while the incoming one springs in (150ms in, 100ms out). The label rolls ("Pause" to "Resume") in the same box, and the button changes from outline to tonal so the resumable state reads as the next step. Glyphs are Iconsax `pause` bold 12 and `play` bold 13 (C1 transport), never linear outlines.
6. **Progress moves by transform only.** The bar fill translates (so its leading edge stays round); the ring is two rotating halves plus two round caps, so it never animates `stroke-dashoffset`.
7. **The Undo countdown is a ring, not a spinner.** Screenshots 14 and 15 show an indeterminate spinner next to a check after a change applied, which reads as "still saving". The countdown now drains a 14px ring inside the Undo button with the seconds in Geist Mono, and it holds while the pointer or focus is in the card footer.
8. **Skeletons are archetype shaped and honest.** Real chrome, placeholder data, one opacity pulse per region, after 300ms and for at least 400ms. Never for AI output (the step list is the AI loading state), never for in-memory data, never an empty state's illustration.
9. **Empty states are a fact, a line and one way forward**, top left, typed by cause (first run, cleared, filtered, error, permission, offline). An error is never drawn as an empty state, and a filtered empty state always names the filters and offers Clear with `Esc`.
10. **Partial data is labelled where it sits.** The banner says what stopped and since when; stale values dim and carry "As of 09:42"; missing values say "Not synced". The card footer says "Showing 3 of 5" with one fix.

### 0.1 Inputs, and conflicts resolved

| Input | Ruling |
|---|---|
| Working mark | Follow the [loader decision](../loader/02-decision.md) for the spark, comet and 1.4s loop. Use the settled mark for the brand and an animated mark for active work. |
| Card architecture rules (the user's five rules) | Applied to every card in this cluster: the run card, the change card, the partial data cards, the error card. `chat/v2/02-card-shell-reference.md` and `chat/v2/03-spec.md` did **not exist** when this was written (`chat/v2/` held only `reference/`), so the five rules were applied directly from the brief and the source `CardShell.jsx` (`Pm-Doctor-Portal-copilot-only/src/components/dr-copilot/cards/CardShell.jsx`). If chat v2 lands different measurements, its shell wins and this cluster adopts it. |
| PLAN 4.2: `--ai-gradient` has exactly one use (the Ask composer) | The user's card rule 1 asks for a gradient stroke on AI-authored cards. Ruling: AI cards at rest get a **soft** gradient stroke (the two `--ai-gradient` stops mixed 40% into `--border`, strong at the corners and neutral along the sides, as `CardShell` does); the **full** `--ai-gradient` appears only while the card is actively working (the "answering" case PLAN already allows). Static, never animated; it crossfades in and out by opacity. |
| PLAN 8.5: Accept and Approve are primary green | Card rule 4: a card footer never holds a solid primary. Ruling: inside cards, Approve and Apply are **tonal** with a key hint (`A`). The page level primary (one per view) stays green. |
| Neutral loading and active work | Skeletons pulse for 1.6s. The working mark follows the separate 1.4s loader rhythm. |
| `--state-working` | Alias of `--ai-solid` (PLAN 4.2), so the agent row dot, the running node and the working spark agree. |

### 0.2 Tokens used by this cluster

Use [palette v4.2.1](../color/palette.css) and the [shared workshop aliases](specimens/shared/raya-system.css).

| Token | Use |
|---|---|
| `--foreground`, `--muted-foreground`, `--foreground-subtle` | Labels, elapsed values and supplementary details. |
| `--control-line`, `--skeleton`, `--skeleton-strong`, `--tile` | Progress tracks, placeholder loading and tiles. |
| `--ai-fg`, `--ai-solid`, `--ai-bg-subtle`, `--ai-gradient` | Spark, progress and the faded AI card stroke. |
| `--success-soft-foreground`, `--warning-soft-foreground`, `--destructive-soft-foreground`, `--info-soft-foreground` | Semantic state labels. |
| `--state-paused`, `--brand-soft`, `--brand-fg` | Resumable states and tonal card actions. |

Light `--destructive-solid` uses the text-safe `#A13439` here (red-700) rather than PALETTE's `#723838`, because these glyphs sit on `--destructive-soft` at 10 to 12px and must read as red, not brown. Both pass 3:1 on white and on the soft fill; the palette owner should confirm.

Motion (PLAN 4.6, plus the two loop tokens from `04-loader.md` §4.2):

| Token | Value | Here |
|---|---|---|
| `--d-fast` / `--d-base` / `--d-mod` / `--d-slow` | 100 / 150 / 200 / 300ms | Hover veil, glyph and label swaps, connector fill, bar and ring value changes |
| `--d-exit-fast` | 100ms | Every outgoing glyph and label |
| `--d-loop` | 1200ms | Step node pulse. The working mark uses its own 1.4s loop. |
| `--d-pulse` | 1600ms | Skeleton pulse, reduced-motion spinner |
| `--d-spin` (C1) | 800ms | Spinner rotation, linear |
| `--ease-standard`, `--ease-enter`, `--ease-exit`, `--ease-spring`, `--ease-breath` | PLAN 4.6, `04-loader.md` | Spring only for glyph entrances (check, x, play), breath only for loops |
| `--d-highlight` | 1200ms | Changed row fade, the one long one-shot |

Reduced motion (`html[data-motion="reduce"]`, set from the OS or the in-app setting): every travel and scale goes to zero, fades stay at 100 to 150ms, loops become still or step in opacity only. Each component below states its reduced version, and the specimen's Motion toggle shows it.

### 0.3 The card shell, as this cluster uses it

Every card here follows the same grammar (the five rules), adapted from `CardShell.jsx`:

| Zone | Spec |
|---|---|
| Shell | Radius 12 (`--r-xl`, Raya's card radius; `CardShell` uses 14), 1px stroke. Plain data card: `--border`. AI-authored or AI-proposed: soft gradient stroke (0.1), vertical (180deg) like `CardShell` and chat v2 R1: the `--ai-gradient` stops mixed 46% and 40% into `--border` at top and bottom, plain `--border` from 34% to 66%, so the header and footer feel held and the sides stay neutral. Working: full `--ai-gradient` stroke, crossfaded in by opacity over 150ms. Needs you: 1px `--warning-solid` plus a 3px `--warning-soft` halo. Failed: 1px `--destructive-solid` plus a 3px `--destructive-soft` halo. The state stroke is a pseudo-element, so it fades (opacity 150ms) and never shifts layout. No shadow at rest. |
| Header | Min height 48, padding 0 8 0 12, gap 8. AI cards get a header band: `--ai-bg-subtle` (85% over `--card`) fading to `--card` over the header height only (chat v2 R2). Domain tile 28 x 28, radius 8, `--tile` with a 1px inner hairline, 16px Iconsax **linear** glyph in `--secondary-foreground` on every card (house icon rule and chat v2 R3: the tile names the object, not the AI). Title 14/20 600, -0.01em, truncates. Provenance tag 20px, radius 6, `magic-star` 12px plus "By Sachin" (collapses to the glyph alone in cards under 440px, the words stay as the accessible name). Status chip 22px pill. Overflow `more` and collapse `arrow-up-2` as 28px icon buttons; collapse rotates 180deg in 150ms. |
| Body | 1px `--border` top divider, padding 12 16 (8 16 12 for the step list). Built only from body blocks: here the timeline (step list), field diff rows, record list, metric with delta, evidence quote and the empty or partial block. |
| Footer | Its own zone: 1px divider plus a quiet band (`--secondary` 38% over `--card`), min height 48, padding 0 8 0 16. Left: state glyph (12px) plus meta 12/16 500 in `--muted-foreground` with the clock or count in Geist Mono ("Step 3 of 6 0:12", "Applied 2 fields", "Showing 3 of 5"). Right: at most 2 CTAs, size sm 28, tonal, outline or ghost, never solid primary. CTA sets crossfade (opacity plus 4px rise, 150ms in, 100ms out) when the state changes; they are re-rendered only when the state changes, so hover and keyboard focus survive every step that lands. Commit CTAs (Approve, Apply, Resume) are C1 tonal brand; navigate (Open brief, Open record, Restart) is outline; dismiss (Not now, Reject, Stop, Skip step) is ghost. |
| Loop budget | One running loop per card. While a running step is visible, that node is the loop: the header chip shows a still 6px `--ai-solid` dot plus "Working" and the footer working spark holds its slot still at 28%. When the card is collapsed, the loop moves to the footer working spark's slot. |
| Agent text | Outside and above the card, 14/22, max width 600. The card is the data surface. |

---

## 1. Spinner and the working mark

A neutral spinner represents ordinary device or network activity such as saving and uploading. Raya's agent working state uses the four-point spark and comet specified in the [loader workshop](../loader/). At small sizes, the spark gets one sweeping glint. At 20px and above, a bright comet head and short gradient tail orbit the fixed spark. Progress lives in the step count, status label or determinate bar.

| State | Treatment |
|---|---|
| Working | AI spark and glint or comet. Use one moving mark per card. |
| Done | The spark settles, with a short scale pulse where motion is enabled. |
| Paused or stopped | The animation stops and the state name stays visible. |
| Error or needs you | The mark holds in the semantic tone, next to the state name and action. |
| Reduced motion | Hold the spark or pulse its opacity gently. |

Keep visible status text and its live region independent of decorative motion. Use the final loader module in the React implementation.

## 2. Progress bar

### 2.1 Current Raya

| Problem | Evidence |
|---|---|
| No determinate progress component. Long work shows a label only ("Working · 2 of 5") or a fake bar. | `AgentState.jsx:49` |
| The only bar is the route bar: 2px brand green, trickles to 80% on a timer for data already in memory, then fills and fades. It lies about progress (P3). | `page-guard.css:20-27`, `PageGuard.jsx:44-89` |
| Import and report waits are timers (900ms, 1500ms) with no count. | `Import.jsx:408`, `Report.jsx:36` |
| `Meter` is a value gauge, not progress, but gets used for both. | `ui.jsx:587` |

### 2.2 Benchmark

| Product | What it does | Take |
|---|---|---|
| GitHub Primer ProgressBar | Sizes small, medium, large; `ProgressBar.Item` segments with a legend; `aria-label` like "4 of 12 tasks completed"; visible text recommended next to the bar. | Segments for mixed outcomes; always visible words and an accessible label. |
| Vercel deployments | Build steps with a duration right aligned; the running step shows a spinner, others a still glyph; logs stream under it. | Duration in a mono column; one moving element. |
| Linear (imports) | A determinate bar with a count and the item being processed. | Count plus object, not a percentage alone. |
| macOS Finder copy | Determinate bar with "12 of 400", time left, and a stop button on the same row. | Transport on the row, not in a menu. |

### 2.3 Raya target

**Use only when the count is known** (import, export, bulk over 100 rows, upload, agent enrichment). Unknown amount means a spinner or the working spark, never an indeterminate bar.

**Anatomy.**

```
[16 icon]  Importing deals.csv                      212 of 400   [pause] [stop]
████████████████████████▌░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
About 8s left
```

- Head row 20px: state slot 16 (morph slot), title 13/20 500, count in Geist Mono 12 with the done number in `--foreground` and "of 400" muted, transport icon buttons 28 (`pause`/`play` morph, `stop`).
- Track 6px (job panels) or 4px (inline and in cards), radius full, `--skeleton`. Fill radius full, `transform: translateX((v - 1) * 100%)` in an `overflow: hidden` track, so the leading edge stays round at any value. 8px between head, track and foot.
- Foot 12/16 500: time left, the reason, or the result.

**States.**

| State | Fill | Head glyph | Title | Foot |
|---|---|---|---|---|
| Ready | none | `document-upload` linear 16 | "Ready to import deals.csv" | "400 rows, 6 columns mapped" |
| Running, plain I/O | `--foreground` | `document-upload` linear 16, still (the bar is the one moving indicator) | "Importing deals.csv" (static; the count moves) | "About 8s left" |
| Running, agent | `--ai-solid` | Working spark 12 beside the determinate progress count | "Enriching 24 contacts" | "Sachin is on it" |
| Paused | `--state-paused` with a static 45deg hatch (`--hatch`) | `pause` bold 12 in `--state-paused` | "Paused at 212 of 400" | "Nothing is lost. Resume to continue." |
| Needs you | `--warning-solid` | `user` linear 12 in foot | "Waiting on you" | "3 emails need approval" in `--warning-soft-foreground` |
| Failed | `--destructive-solid`, stays at the failure point | `danger` linear 16 | "Stopped at row 212" | the reason, "Rows before it are saved." |
| Stopped | `--state-paused`, solid (no hatch: not resumable) | `stop` bold 12 in `--state-paused` | "Stopped at 212 of 400" | "212 rows were imported and kept." |
| Done | `--success-solid` at 100% | `tick-circle` bulk 16 | "Imported 400 rows" | "All 400 deals are in Raya." |
| Done, mixed | segmented: done, failed, skipped (60% `--state-paused`), 2px gaps | `tick-circle` bulk | "Imported 384 of 400 rows" | legend with words and mono counts, "Download 11 failed rows" link |

**Micro-interactions.**

| Trigger | Property | Distance or scale | Duration, easing | Reduced |
|---|---|---|---|---|
| Value changes | fill `translateX` | to the new value | 300ms `--ease-standard` | instant |
| Pause | transport slot: pause out (rotate -90deg, scale .6, fade), play in (spring) | 90deg, .6 | 100ms out, 150ms in, spring 200ms | opacity 100ms |
| Pause | fill gains the static hatch, colour swaps to paused | | instant swap | same |
| State change | title rolls | 6px | 100ms out, 150ms in | crossfade 100ms |
| Done | head glyph spinner to check | scale .6 to 1 | 200ms spring | opacity 150ms |

**Keyboard.** The transport buttons are real buttons (`Tab`); `Space` on the focused pause button toggles; `Esc` inside the job panel stops. Pause and Stop carry `aria-keyshortcuts`.

**ARIA.** `role="progressbar"` with `aria-valuemin`, `aria-valuemax` (the item count, not 100), `aria-valuenow`, and `aria-label` naming the job. Visible count always. The state words go through one polite live region at most every 2s (never per row).

**Copy.** Verb plus object while running, past tense when done, the row and the reason when it fails, what was kept when it stops. Counts as digits.

**Better than the benchmarks.** Primer gives segments and labels but no transport; Finder gives transport but no state colour language. Raya's bar carries both, and its paused state is a different texture (hatch), not just a frozen bar, so paused and stalled never look alike.

---

## 3. Progress ring (setup, upload, Undo countdown)

### 3.1 Current Raya

| Problem | Evidence |
|---|---|
| Two ring implementations. | `Ring.jsx:4-12`, `Onboarding.jsx:102` |
| The ring jumps: `strokeDasharray` with no transition, and a 2px stroke at every size. | `Ring.jsx:8` |
| An incomplete setup ring is coloured as an error (`--danger-text`), then overridden by a later rule; two rules fight and the first says "you failed". | `guide.css:6`, `guide.css:43` |
| The ring is `aria-hidden` and its meaning lives in a separate meta string. | `Ring.jsx:7`, `Shell.jsx:78` |
| The Undo countdown is a spinner (see 1.1). | `images/14.png`, `images/15.png` |

### 3.2 Benchmark

| Product | What it does | Take |
|---|---|---|
| Apple Activity rings | Round caps, the end cap carries a small shadow so overlap reads; thick strokes scale with size. | Round caps at both ends; stroke scales with size. |
| Gmail "Undo send" | A text countdown window with Undo in the toast. | A visible deadline for an undoable action. |
| Linear (cycles) | Small determinate ring next to a count. | Ring plus number, never the ring alone. |
| GitHub Primer | ProgressBar guidance: pair the visual with "4 of 12" text and an `aria-label`. | Same for rings. |

### 3.3 Raya target

**Construction (transform only).** A ring mask (`radial-gradient`, static) over a track, with two half discs that rotate inside two half clips (right half 0 to 180deg, then left half), plus two round caps: a fixed one at 12 o'clock and one rotated to the end angle. When a value changes, the 300ms is split between the halves in proportion to the arc each covers, so the sweep never jumps a half. No `stroke-dashoffset`.

| Size | 14 | 16 | 20 | 24 | 32 | 48 |
|---|---|---|---|---|---|---|
| Stroke | 2 | 2 | 2 | 2.5 | 3 | 4 |
| Inner | none | none | glyph 12 on done or failed | glyph 10 to 12 | count, Geist Mono 12 | "5/7", Geist Mono 13 |

**States.**

| State | Arc colour | Inner glyph | Word beside it |
|---|---|---|---|
| Empty | track only, caps hidden | | "0 of 7" |
| In progress, plain | `--foreground` | count at 32+ | "3 of 7" |
| In progress, agent | `--ai-solid` | | "12 of 20" |
| Paused | `--state-paused` | `pause` bold 10 | "Paused" |
| Failed | `--destructive-solid` | `close` 10, 2px | "Upload failed at 63%. Try again." |
| Done | `--success-solid` | `tick` 12, 2px, springs in | "Uploaded" |
| Countdown | `--muted-foreground`, drains | seconds beside, Geist Mono | "Applied 2 fields  3s" |

An unfinished setup ring is never red. Done is green; in progress is ink.

**The Undo countdown (the change card footer, C1 §11 layout).** After Apply (click or `A`): the Apply button presses, the struck old values fade to 55%, each new value flashes a `--success-soft` wash (opacity, 1200ms), the header chip swaps to "Applied", the footer meta glyph morphs from `magic-star` to `tick-circle` bulk (spring) and the meta rolls to "Applied 2 fields" in 600. The countdown sits in the footer's **left** zone after the fact: a 14px ring in `--muted-foreground` and the seconds in Geist Mono ("8s"), sliding in 4px with a 150ms fade. The right zone crossfades to ghost "Undo ⌘ Z" and outline "Open record". The ring drains counter clockwise over **8s** (PLAN 9.6), linear; the seconds are read from the ring's own animation clock every 100ms, so they can never drift. Pointer or focus anywhere in the footer pauses both. A keyboard Apply moves focus to Undo (which holds the clock until focus leaves); a mouse Apply lets focus fall away so the clock runs once the pointer leaves. `Esc` or `⌘Z` undoes while it runs. At 0 the ring and seconds fade (100ms), Undo leaves, and the meta rolls to "Applied 2 fields at 16:21". Undo rolls the meta to "Undone. Nothing changed.", restores the decision footer and returns focus to Apply. Each outcome is announced once in a polite region.

**Micro-interactions.**

| Trigger | Property | Duration, easing | Reduced |
|---|---|---|---|
| Value change | half rotations and end cap rotation | 300ms split, linear per half (overall feels `--ease-standard`) | instant |
| Reach 100% | tone swaps to done, check springs in | 200ms spring | opacity 150ms |
| Fail | tone swaps to failed, x in | 150ms | opacity |
| Countdown | drain | 8s linear | the ring steps once per second (`steps()`), still exact |

**ARIA.** The ring is decorative (`aria-hidden`) only when a visible count sits next to it; otherwise `role="progressbar"` with the count. The Undo button's accessible name is "Undo, 3 seconds left", updated every second only when focused.

**Better than the benchmarks.** Gmail's undo window is invisible until it is gone; Raya's drains where your eye already is, pauses while you are deciding, and never pretends to be loading.

---

## 4. Step list for AI work (timeline body block)

### 4.1 Current Raya

| Problem | Evidence |
|---|---|
| Running and done are the same colour (`--primary-text` green), so a running step looks finished. | `styles.css:781`, `OutboundRun.jsx:139` |
| Stopped uses the `pause` icon, so a stopped run reads as resumable; failed uses `warn`, the same triangle as a warning; skipped has no glyph, only "Not run". | `OutboundRun.jsx:127` (`ENDED`) |
| No waiting-on-you state in tool rows; the chat header maps a failed run to "Needs you", which hides a failure behind a request. | `OutboundRun.jsx:139`, `AgentState.jsx:47` |
| Rows sit in a bordered box with a divider under every row; status sits at the far right, away from the label; there is no connector, so order and progress are not visible. | `styles.css:772-781` |
| Every row is a different component: `ToolRow`, `TopicChip`, `stage-step`, `outbound-plan-steps`. | `OutboundRun.jsx:128`, `AgentState.jsx:66`, `Outbound.jsx:368,382` |
| The chat v1 prototype improves this (screenshot 17: checks, a green connector, mono counts), but has no paused, stopped, skipped or failed rendering and no run controls. | `images/17.png` |

### 4.2 Benchmark

| Product | What it does | Take |
|---|---|---|
| GitHub Actions run view | A job and step list with a still glyph per state (check, x, slashed circle for skipped, stop for cancelled), only the running one moves; durations right aligned; "Re-run failed jobs". | Distinct glyph per terminal state; retry scoped to what failed. |
| Vercel deployment | Build, deploy, checks and domains as collapsible rows, running row spinning, durations on the right; status words with dots (Ready, Error, Building, Queued, Canceled). | Collapsible receipt; words with dots. |
| Perplexity | "Searching", then "Reading 8 sources" with favicons arriving, each step checking off before the answer streams. | Real counts in the step label while it runs. |
| Claude.ai | Tool calls as compact rows that collapse when done; thinking as a timed, collapsible summary. | Collapse to a one-line receipt. |
| Buildkite build header | Pairs each step state with its own small icon so status never relies on colour. | Icon per state, colour third. |
| CircleCI | A specific "Not run" glyph for jobs that never started. | Skipped is a state, not an absence. |

### 4.3 Raya target

**Anatomy.** Rows 32px: node 16, gap 12, label 13/20, meta in Geist Mono 12 right aligned. A 1px connector runs from 2px below each node to 2px above the next (top 26px, bottom -6px); it is `--border`, and fills top down with `--success-line` (scaleY 200ms) when its step is done. Sub-steps (tools) indent 28px, 24px rows, with a 16px tool tile (letter in Geist Mono 10, `--secondary`) and a 12px check. A note row (failure reason, needs-you reason) sits under its step at 12/16 with at most one inline action.

**Step states.**

| State | Node (16 box) | Icon | Label | Meta |
|---|---|---|---|---|
| Pending | 8px ring, 1px `--control-line` | none | present tense, `--muted-foreground` ("Write the forecast brief") | |
| Running | 14 disc `--ai-bg-subtle` with a 1px `--ai-solid` ring (6.99:1 light, 7.44:1 dark) and a 6px `--ai-solid` core breathing (scale .55 to 1, opacity .5 to 1, 1200ms `--ease-breath`); reduced: still core | live core | present tense with real numbers, `--foreground` 500 ("Comparing close dates with buyer replies") | elapsed, mono |
| Done | no disc | `tick` 14, 2px, `--success-solid` (the `tick-circle` glyph without its circle, so 16 rows stay light) | past tense, muted ("Read 7 open deals") | result count fades in ("7 deals") |
| Waiting on you | 16 disc `--warning-soft`, 1px `--warning-line` | `user` 10, `--warning-soft-foreground` | "Waiting on you: approve 3 date changes", 500 | note: the reason |
| Failed | 16 disc `--destructive-soft` | `close` 10, 2px, `--destructive-solid` | the step label, 500 | note: "HubSpot did not answer in 30s. Nothing was changed." plus "Retry HubSpot" |
| Paused | 14 disc `--secondary` | two 2 x 7 bars, `--state-paused` (3.82:1 light, 5.56:1 dark) | "Paused before writing the brief" | "paused" |
| Stopped | 14 disc `--secondary` | 6px rounded square, `--state-paused` | "Stopped at 0:12" | |
| Skipped | none | `minus` 14, 2px, `--foreground-subtle` | muted | "skipped" |

**The run card around it** (rule 1 to 5, specimen scene):

| Run state | Shell stroke | Header chip | Footer left | Footer right (max 2, never solid) |
|---|---|---|---|---|
| Working | full `--ai-gradient` | AI chip: still 6px dot + "Working" | working spark 12 counting, slot still while a running node shows + "Step 3 of 6" + clock | Stop (ghost, `stop` bold 12, `Esc`), Pause (outline, `pause` bold 12, `Space`) |
| Paused | soft AI stroke | neutral chip: `pause` bold 12 + "Paused" | `pause` 12 + "Paused at step 5 of 6" + clock (frozen) | Stop (ghost), Resume (tonal brand, `play` bold 13): same two slots, same order |
| Needs you | `--warning-solid` + halo | warning chip: `user` 12 + "Needs you" | `user` 12 + "3 date changes need you" | Not now (ghost), Approve 3 (tonal brand, `A`) |
| Failed | `--destructive-solid` + halo | error chip: `close-circle` bold 12 + "Failed" | `close-circle` 12 + "HubSpot did not answer. 4 of 6 done" | Skip step (ghost), Retry HubSpot (outline, `refresh`) |
| Done | soft AI stroke | success chip: `tick-circle` bold 12 + "Done" | closed working spark 12 + "6 steps in 0:41" | Open brief (outline, navigate) |
| Stopped | soft AI stroke | neutral chip: `stop` bold 12 + "Stopped" | `stop` bold 12 + "Stopped at 0:12. Nothing was changed after that." | Restart (outline, `refresh`, C1 naming) |

On Stop, the running step becomes Stopped and every later step becomes Skipped in the same frame. On Retry, the button's icon becomes a spinner after 300ms and the step returns to Running. Collapse (header chevron, 180deg in 150ms, turning the moment it is pressed) fades the body out (opacity, 100ms `--ease-exit`) and then removes it, leaving header and footer as the receipt; expand brings it back with a 4px rise and a 150ms fade. Reduced: opacity only.

**The commit beat** (one step lands, `04-loader.md` §5b, kept): label rolls to past tense (100ms out, 150ms in); running disc and slot fade out (100ms); the check springs in at +50ms (scale .6 to 1, 200ms `--ease-spring`); the connector fills (200ms `--ease-standard`); the result count fades in (150ms); the next node becomes Running (150ms). Beats are queued at least 100ms apart so four steps that land together still read as four.

**Pause and resume (the morph the user asked about).** One button. Click Pause: the 16px slot turns the pause glyph out (rotate -90deg, scale .6, opacity 0, 100ms `--ease-exit`) while the play glyph springs in (opacity 150ms `--ease-enter`, scale 200ms `--ease-spring`); the label rolls "Pause" to "Resume"; the button changes from outline to tonal brand (instant colour swap, the press scale masks it); the chip and footer meta swap to Paused; the running node's breathing core is replaced by the still paused bars in their disc (glyph crossfade); the clock freezes. Resume plays it backwards. Same button, same place, so the pointer never has to move. Reduced motion: opacity only, 100ms.

**Keyboard.** Focus stays on the button that was pressed across every state change (CTAs re-render only when the state changes, and focus moves to the first new CTA if it was inside). `Esc` in the card stops; `A` approves while waiting; `Space` on Pause toggles; the collapse button has `aria-expanded`.

**ARIA.** The step list is `role="list"`; each step `role="listitem"` with its label as text (the node is `aria-hidden`). The card has `aria-busy="true"` while working. One polite live region per run announces each past-tense label, needs you, failure, pause, stop and the receipt, once each.

**Copy.** Present tense with real numbers while running, past tense with the result when done, the tool and what was not changed when it fails ("HubSpot did not answer in 30s. Nothing was changed."), never "Thinking", never internal routing.

**Better than the benchmarks.** GitHub and Vercel have perfect terminal glyphs but no human-in-the-loop state; Perplexity has live counts but no controls. Raya's list has all eight states with distinct glyphs, a waiting-on-you state that is visibly a request (person glyph, haldi), transport that morphs in place, and the whole card becomes its own receipt.

---

## 5. Skeletons per archetype

### 5.1 Current Raya

| Problem | Evidence |
|---|---|
| One generic skeleton for every route (hero bar plus 3 avatar blocks), so a table page loads as a feed. | `PageGuard.jsx:81-86` |
| It is held on purpose for 400ms on every section change, for data already in the browser. | `PageGuard.jsx:44-49`, `App.jsx:287,393` |
| Bars are pill shaped (text bars should be 4px), the title bar is a darker grey, it fades in after 200ms (not 300), and there is no minimum display. | `page-guard.css:8,14-17` |
| `@keyframes sk-in` is defined twice with different meanings; the last file loaded wins. | `page-guard.css:18`, `skills.css:40` |
| The answer "scaffold" is blurred ghost bubbles with a shimmer: a skeleton of AI output, which PLAN forbids, and a shimmer, which H1 forbids. | `agent-state.css:52-53` |
| Empty states draw ghost rows that look like a skeleton, so empty and loading are confused. | `ui.jsx:394`, `styles.css:1610-1615` |

### 5.2 Benchmark

| Product | What it does | Take |
|---|---|---|
| Linear | Local data, so most views have no skeleton; where needed, rows at real height. | Skeleton only for real network waits. |
| Vercel Geist | Skeleton documented as the layout placeholder; spinner for icon-sized waits. | One job each. |
| YouTube, LinkedIn | Archetype-shaped cards with a shimmer sweep. | Shape yes, shimmer no. |
| Notion | Keeps the real page chrome (title, properties) and greys only the blocks. | Real chrome, placeholder data. |

### 5.3 Raya target

**Rules.** Only for first load of a known layout over 300ms (`useDelayedFlag(300)`), shown for at least 400ms (`useMinDuration(400)`). Real chrome: headers, column labels, stage names, KPI labels, settings labels, a record title the opener already knows. Bars: `--skeleton` (title bars `--skeleton-strong`), radius 4 for text bars, the element's own radius otherwise (chips full, tiles 8, avatars round). Never the AI hue. Widths are fixed per column or line index, never random per render.

**Pulse, not shimmer.** One opacity loop on the region (1 to .55 to 1, 1600ms `--ease-breath`), so all bars are in sync by construction. Reduced motion: still at 75%.

**Per archetype** (all in the specimen, each with a Load crossfade):

| Archetype | Real | Placeholder |
|---|---|---|
| List, table | Header row, column labels, row height (40 default, 32 compact), 8 rows | Text bars 10px at 48 to 70% per column; stage as an 18px pill bar; amount bar right aligned |
| Record header | Title if known, key strip labels | 40px tile, title bar 14px, meta bar, value bars in the key strip, 3 body lines (92, 84, 40%) |
| Collection, card grid | Grid at real card size | 28px tile, title bar, 2 lines, meta bar |
| Board column | Stage chip, count, total | Cards with a title bar and two key-value rows |
| Chat history | Turn frames | User bubble bar right, 3 answer lines, a card frame with header tile and 2 lines |
| Dashboard KPIs | Labels | 20px value bar (radius 6) and a meta bar |
| Settings | Row labels | Control-shaped bars (32px, radius 8) |
| Inline field | Field frame and label | 14px spinner plus "Loading owners" (layout unknown) |

**Loading to loaded.** Skeleton fades out 100ms `--ease-exit` while the content fades in 150ms `--ease-standard` in the same grid cell: no travel, no reflow, because the skeleton is at real size. Rows that changed since the last visit get the 1200ms highlight, nothing else animates. Reduced: crossfade 100ms.

**ARIA.** Region `aria-busy="true"`, bars `aria-hidden`, one polite "Loading deals" only after 1s; `aria-busy="false"` when content lands.

**Better than the benchmarks.** Shimmer skeletons look busy and imply work that may not be happening; Raya's skeleton is the layout itself breathing slowly, then the content arrives in the same pixels.

---

## 6. Empty states

### 6.1 Current Raya

| Problem | Evidence |
|---|---|
| The default empty icon is the brand `spark`, which PLAN reserves for the logo and AI rules N6 forbid in empty states. | `ui.jsx:391` |
| The explanation line is hidden unless the caller passes `show`, so most empty states are a title only. | `ui.jsx:279-280,395` |
| Two stylesheets fight: centred (`margin: auto`) and left aligned with the title in a secondary colour, so the title is quieter than the body. | `styles.css:1609`, `linear.css:101-103` |
| Ghost rows (a dashed box of fake rows) read as loading. | `ui.jsx:394` |
| The table empty state is centred, uses `!important`, and its icon is `--text-disabled`, under 3:1. | `controls.css:37-40` |
| No types: first run, cleared, filtered, error and permission all render the same. A 2-row table then a 380px void with nothing to say. | `shots/agents_jobs-1440.png` |

### 6.2 Benchmark

| Product | What it does | Take |
|---|---|---|
| GitHub Primer Blankslate | Types: not yet used, temporarily empty, error; anatomy: graphic, title, short secondary text, one primary action, optional secondary link; error states use the alert icon and avoid playful imagery. | The taxonomy and the one-action rule. |
| Linear | A small icon, one line, the create action with its key shown. | The key in the empty state. |
| Notion | Filtered views say "No results" with the active filters still visible above. | Filters stay on screen. |
| Slack | "You're all caught up" for a cleared inbox. | Calm cleared state (Raya drops the praise). |
| Stripe dashboard | Left aligned in the table body, under the real header, with the filter clear link. | Inside the container, header kept. |

### 6.3 Raya target

**Anatomy.** Left aligned with the first content column, 48px below the last band, max width 480. Tile 40 x 40, radius 12, `--tile`, one Iconsax linear 20px icon in `--muted-foreground` that names the object (never `spark` or `magic-star`). 16px gap. Title 16/24 600, -0.015em, a fact of at most 6 words, no full stop. Line 13/20 `--muted-foreground`, at most 80 characters, 4px below. Actions 16px below: at most one filled (and only if the page header does not already show it), plus at most one ghost or link. Enter: opacity plus 4px rise, 150ms `--ease-enter` (reduced: opacity 100ms).

**Types.**

| Type | Icon | Title | Line | Actions |
|---|---|---|---|---|
| First run (never had data) | `dollar-circle` (deals), the object's icon | "No deals yet" | "Connect your CRM and Raya brings in every open deal with its history." | Connect CRM (primary, `link` icon; spinner then "Connected" on success), Import a CSV (ghost) |
| Cleared (all handled) | `direct-inbox` | "Nothing waiting on you" | "13 decisions handled today. New ones land here." (count in mono) | See what was handled (link) |
| Filtered, no results | `filter` | "No deals match 2 filters" | Names the cause: "Ben has no lost deals this quarter." | Clear filters (outline) with `Esc`; active filter chips stay above with their own x |
| Error (not empty) | `danger` in a `--destructive-soft` tile | "Deals did not load" | "The rest of Raya still works. Nothing was lost." | Try again (outline, morphs), Copy error ID (ghost); "Error ID 7F3A-21" in Geist Mono 12 below |
| Permission | `lock` | "Only admins can see billing" | Names the person: "Priya Natarajan manages billing for Northwind Sales." | Request access (outline, `user`); after sending it becomes "Request sent" with a bulk check, `aria-disabled` with the reason "Priya was asked today" |
| Offline | `cloud-cross` | "You are offline" | "Deals you opened today still show. Changes save here and sync when you reconnect." | Status chip "Offline · 3 changes waiting"; on reconnect a success banner "Back online. 3 changes synced." replaces it and the content fades in |

**In smaller containers.**

| Container | Pattern |
|---|---|
| Card body | One line with a 16px icon and a link on the right ("No meetings today." Open calendar) |
| Table body | Header stays; one row with a 16px `search-normal`, a bold fact and a line with a link |
| Menu or combobox | No icon: "No owners match "zz"." then Clear search |
| Inside a list pane (scene) | 32px tile (radius 8, 16 icon), 14/20 title, one line, sm outline action ("Show all 7") |

**Micro-interactions.** Every action follows the morph-slot pattern (spinner after 300ms, check on success, label roll). Clear filters swaps the empty state for results with a 150ms fade. A repeat error failure nudges the block 3px left and right over 200ms and the line changes to "Still not loading" with the attempt count (reduced: no nudge, the text change carries it).

**Keyboard.** `Esc` clears filters when the filtered empty state has focus or the list is focused. The primary action is the first tab stop inside the empty state.

**ARIA.** The title is a heading at the region's level; the empty state replaces the region's content (no `role="status"`), except the error, which also fires one assertive announcement "Deals did not load".

**Better than the benchmarks.** Primer separates types but gives them the same look; Raya gives each cause its own icon and its own one action, keeps an error from ever looking empty, and names the person in permission states instead of "Contact your admin".

---

## 7. Error banners and retry

### 7.1 Current Raya

| Problem | Evidence |
|---|---|
| No banner component. Every page invents its own error or reconnect row. | `Workspace.jsx:302,371`, `Brief.jsx:61`, `Agents.jsx:437`, `ConnectSheet.jsx:213`, `CrmSettings.jsx:439` |
| "Try again" is sometimes a primary button next to another primary, sometimes an icon-only button with only a `title`. | `Outputs.jsx:108-109`, `ReplyBar.jsx:85` |
| Retry gives no progress, no result, no error ID, and the second failure looks identical to the first. | same |
| A sync that stopped is only a notification, not a state on the page that shows the stale data. | `Notifications.jsx:28`, `Settings.jsx:42` |
| The Deals banner holds a dark solid "Review" button: a second primary on the page (P2). | `images/11.png`, `images/12.png` |
| The crash page is centred in the viewport. | `page-guard.css:2` |

### 7.2 Benchmark

| Product | What it does | Take |
|---|---|---|
| GitHub | Flash banners by tone with a dismiss; Actions offers "Re-run failed jobs" scoped to what failed. | Scoped retry. |
| Vercel | Error states name the step that failed and link its log; Redeploy is one action. | Name the step. |
| Linear | Offline indicator, edits queue and sync. | Say what still works. |
| Primer empty and error guidance | Concise, specific, avoid obscure codes unless useful for diagnosis; offer a path forward. | Error ID only as a copyable diagnostic, not the message. |
| Google Docs | "Trying to connect" then "Back online" with a count of saved changes. | Close the loop with a success line. |

### 7.3 Raya target

**Anatomy.** Height 44 (single line), radius 12 inside content (full-bleed shell banners are 36 with no radius, PLAN 6.5.1), padding 6 6 6 14, gap 10. Tone fill, 1px inset tone line, 16px icon in the tone foreground, text 13/20 with the fact in 600 and the rest regular, actions right: at most one outline sm 28 (never solid) plus a 28px dismiss (`add` rotated 45deg, drawn as `close`) when dismissable.

| Tone | Fill / line / icon | Icon | Example |
|---|---|---|---|
| Error | `--destructive-soft` / `-line` / `-soft-foreground` | `danger` | "**Deals did not load.** The rest of Raya still works. `7F3A-21`" Try again |
| Partial, stale | `--warning-soft` / `-line` / `-soft-foreground` | `clock` | "**HubSpot stopped syncing at 09:42.** Deals show data from before then." Reconnect |
| Offline | `--muted` / `--border` / `--muted-foreground` | `cloud-cross` | "**You are offline.** Changes save here and sync when you reconnect." chip "3 waiting" |
| Sample data | `--info-soft` / `-line` / `-soft-foreground` | `info-circle` | "**Sample data.** These deals are examples until you connect a CRM." Connect CRM |
| View only | `--muted` / `--border` | `lock` | "**View only.** Ask Priya Natarajan to edit this pipeline." Request edit |
| Resolved | `--success-soft` / `-line` / `-soft-foreground` | `tick-circle` bulk | "Back online. 3 changes synced." auto-dismisses after 1200ms |

**Retry, state by state** (the morph slot inside the outline button):

| State | Button | Banner | Timing |
|---|---|---|---|
| Idle | `refresh` + "Try again" | fact + what still works + ID | |
| Pressed | scale .98 | | 100ms |
| Retrying, after 300ms | spinner replaces `refresh`; `aria-busy` | unchanged | icon out 100ms, spinner in 150ms |
| Retrying, after 1s | label rolls to "Retrying" | | roll 100/150ms |
| Success | bulk check springs in, label "Loaded" | tone swaps to resolved, text rolls to "Forecast loaded.", ID clears; exits after 1200ms (opacity 100ms) | check 200ms spring |
| Repeat failure | x springs in, label back to "Try again", then the icon returns after 900ms | 3px horizontal nudge (200ms), text rolls to "Still not loading. Your deals and inbox still work.", ID updates with "attempt 2" | nudge 200ms `--ease-standard` |
| Dismiss | | opacity out 100ms `--ease-exit`, then removed | |

Enter: opacity plus 4px drop, 200ms `--ease-enter`. Reduced: opacity only; no nudge.

**Keyboard.** Banners are not focus traps; Try again is a normal tab stop; dismiss has `aria-label="Dismiss"`. A page-level error banner receives focus once when it appears if the user's own action caused it.

**ARIA.** Error banners use `role="alert"` once on appear; stale, offline, sample and view-only use `role="status"`; resolved lines are announced politely. The icon is `aria-hidden`; the tone is always in the words.

**Copy.** Fact first (what did not happen), then what still works, then one action. No apology, no "Oops", no "Something went wrong". The error ID is copyable and mono, never the message.

**Better than the benchmarks.** Most products show the same error twice and leave the user guessing whether retry did anything; Raya's retry shows its own progress, closes the loop with a resolved state, and makes the second failure visibly different (attempt count, nudge, updated ID).

---

## 8. Partial data

### 8.1 Current Raya

| Problem | Evidence |
|---|---|
| An expired connector is a different button on five screens, and nowhere says since when the data is stale. | `Workspace.jsx:302,371`, `Brief.jsx:61`, `Agents.jsx:437`, `ConnectSheet.jsx:213` |
| Stale values look identical to fresh ones; missing values are blank. | `shots/artifacts-1440.png`, `shots/pipeline-1440.png` |
| An AI brief written from fewer sources than usual does not say so. | `Outputs.jsx:108` (fail only, no partial) |

### 8.2 Benchmark

| Product | What it does | Take |
|---|---|---|
| Stripe dashboard | Data freshness line ("Updated 5 min ago") under charts. | A time on every stale value. |
| Google Analytics | "Data in this report may be incomplete" with the affected range. | Name the scope. |
| Vercel | Shows which checks did not run, separately from failures. | Not run is not failed. |
| Perplexity | Lists the sources an answer used, so a missing source is visible. | Say which source is missing. |

### 8.3 Raya target

| Surface | Treatment |
|---|---|
| Page or pane | Partial banner (section 7) with the source, the time it stopped and Reconnect. Reconnect morphs (spinner, "Synced"), the missing values fill in with a 150ms fade, and the banner turns to resolved and exits |
| KPI tile | Stale value in `--muted-foreground` (still 4.5:1) with a haldi "As of 09:42" line (`clock` 12, time in mono). Missing: "Not synced" in 16/32 Manrope muted with one link ("Connect calendar"), never `0` or a dash |
| Table cell | `Not synced` chip: 20px, radius 6, 1px dashed `--border-strong`, 12px muted |
| Record list card (data card, neutral stroke) | Loaded rows as usual; one row "2 accounts did not load" with a dashed `minus` tile and the Not synced chip; header chip "Partial" (warning, `clock`); footer left "Showing 3 of 5. HubSpot stopped at 09:42", right Reconnect (outline) |
| AI card (soft AI stroke) | Body text as written; an inline warning block "Calls since Monday were not read. Gong did not answer, so 2 deal risks may be missing."; header chip "Partial" (`danger`); footer left "Written with 4 of 5 sources", right Use as is (ghost) and Retry Gong (tonal) |

**ARIA.** "Partial" chips have the full reason as their accessible description; stale values carry `aria-description="As of 09:42"`.

**Better than the benchmarks.** Raya ties the partial state to the exact values it affects (dimmed with a time, or Not synced) and to the source that caused it, so a forecast never quietly presents incomplete numbers as complete.

---

## 9. Scene (specimen section 00)

A pipeline review run, everything above in use: the user line, agent text outside the card, the run card (soft then full AI stroke, header chip, step list, footer with clock and transport), a warning banner with Reconnect, an agent enrichment bar with pause and resume, a deals table that loads from a skeleton, slipped close dates in haldi with a 1200ms AI edge highlight on changed rows, a `Not synced` amount, and a filtered empty state on "Lost". Toggle "Fail at HubSpot" to see the failed card state and scoped retry. Verified headless: no script errors; pause, resume, approve, import pause, countdown hold, retry twice and the filtered view all reach their states; no horizontal scroll at 390, 768, 1024 and 1440.

---

## 10. Build map

| Piece | File (proposed) | API |
|---|---|---|
| `Spinner` | `src/components/ui/spinner.tsx` | `size: 12 \| 14 \| 16 \| 20 \| 24 \| 32`, inherits `currentColor` |
| `WorkingMark` (working spark) | `src/components/ai/RayaLoader.tsx` | Use the loader decision and retain the queued state label. |
| `MorphSlot` | `src/components/ui/morph-slot.tsx` | `value: 'icon' \| 'busy' \| 'success' \| 'error' \| string`, children keyed; used by `Button loading`, transport, retry |
| `Button` additions | `ui/button.tsx` | `loading` (spinner after 300ms, min 300ms, width locked), `loadingLabel` (after 1s), `result: 'success' \| 'error'` (1400ms hold) |
| `Progress` | `ui/progress.tsx` | `value`, `max`, `tone: 'plain' \| 'ai' \| 'paused' \| 'needs' \| 'failed' \| 'done'`, `size: 4 \| 6`, `segments?` |
| `ProgressRing` | `ui/progress-ring.tsx` | `value`, `size`, `tone`, `children` (inner count or glyph), `countdown?: { seconds, holdWhileFocused }` |
| `StepList`, `StepNode` | `src/components/ai/step-list.tsx` | `steps: { id, now, past, meta?, tool?, state, note? }[]`, owns the beat queue |
| `RunCard` | `src/components/ai/run-card.tsx` | composes `CardShell` + `StepList`; `onPause`, `onResume`, `onStop`, `onApprove`, `onRetry`, `onSkip` |
| `Skeleton` presets | `src/components/patterns/skeletons.tsx` | `TableSkeleton rows`, `RecordSkeleton`, `CardGridSkeleton`, `BoardColumnSkeleton`, `ChatSkeleton`, `KpiSkeleton`, `SettingsSkeleton`; all pulse on the region |
| `EmptyState` | `src/components/patterns/empty-state.tsx` | `kind: 'first-run' \| 'cleared' \| 'filtered' \| 'error' \| 'permission' \| 'offline'`, `size: 'page' \| 'pane' \| 'card' \| 'table' \| 'menu'` |
| `StateBanner` | `src/components/patterns/state-banner.tsx` | `tone: 'error' \| 'partial' \| 'offline' \| 'sample' \| 'view-only' \| 'resolved'`, `onRetry` (owns the retry morph and attempt count), `errorId` |
| `NotSynced`, `StaleValue` | `src/components/patterns/partial.tsx` | `since: Date` |
| Hooks | `src/lib/motion/` | `useDelayedFlag(300)`, `useMinDuration(400)`, `usePhaseLock`, `useBeatQueue(100)`, `useCountdown(seconds, { holdRef })` |

Retire: `RayaMark` animation variants, `PendingReply` ghosts and typing dots, `PageSkeleton` and `RouteProgress` timers, the five spinner keyframes, both `Ring` copies, `Empty` ghost rows.

## 11. Checks a reviewer or test can run

| Check | How |
|---|---|
| Only transform and opacity animate | Stylelint on `@keyframes` and `transition` in these components |
| No shimmer, no brand mark animation | grep guard on `shimmer`, and on `animation` inside `BrandMark` |
| One running loop per card or row | `getAnimations({ subtree: true })` filtered to infinite and running, at most 1 per card |
| No loader under 300ms | Playwright: a 120ms action never renders `[aria-busy="true"]` |
| Every state has a word | axe 1.4.1 and a unit test that every `StepNode` state maps to a label |
| Contrast both themes | G1 contrast test over the token pairs in 0.2 |
| Focus survives state changes | Playwright: focus Pause, let 3 steps land, `document.activeElement` is still the button |
| Phone width | `scrollWidth <= clientWidth` at 390 (specimen verified) |

## 12. Open questions

2. Confirm the gradient ruling: soft AI stroke at rest, full `--ai-gradient` only while working (0.1). This extends PLAN 4.2's one-use rule.
3. Confirm tonal Approve inside cards (0.1), with the page primary staying green.
4. Light `--destructive-solid`: `#A13439` here versus PALETTE `#723838` (0.2).
5. Undo window length: 5s here (matches 06 §4.5 for sends). Field changes could use 8s, since nothing leaves the building.

## Sources

- GitHub Primer, ProgressBar: https://primer.style/product/components/progress-bar/
- GitHub Primer, Empty states (Blankslate): https://primer.style/product/ui-patterns/empty-states/
- Vercel Geist, Loading dots (and its guidance on spinner and skeleton): https://vercel.com/geist/loading-dots
- Linear, How we redesigned the Linear UI: https://linear.app/now/how-we-redesigned-the-linear-ui
- Anthropic, extended thinking on claude.ai: https://support.claude.com/en/articles/10574485 and https://docs.claude.com/en/docs/build-with-claude/extended-thinking
- Buildkite, build header redesign (an icon per step state): https://buildkite.com/blog/build-header-redesign
- CircleCI, status icons including Not run: https://support.circleci.com/hc/en-us/articles/48685218973467-What-do-the-status-icons-mean-in-CircleCI-pipelines
- GitLab Pajamas, iconography (status icons): https://design.gitlab.com/product-foundations/iconography
- Product behaviour for Claude.ai, ChatGPT, Codex CLI, Perplexity, Vercel deployments, GitHub Actions, Gmail, Google Docs, Notion, Slack and Stripe is described from use, not from published specs; exact pixel values for those products are not claimed.
- Internal: `../PLAN.md` §2, §4, §8.5, §8.6, §9; `../audit/05-foundations-components.md`; `../audit/06-interaction-motion.md` §2.4, §4.4, §4.5, §4.8; `../chat/04-loader.md`; `../color/PALETTE.md`; `CardShell.jsx` in `Pm-Doctor-Portal-copilot-only`.

---

## Critic

Pass date 7 Dec 2026. Read the spec, the specimen, the C1 actions spec (owner of buttons, transport, spinners, rings and countdowns), and `chat/v2/02-card-shell-reference.md`, which now exists (`chat/v2/03-spec.md` does not yet). Every page state was driven in headless Chrome (puppeteer) in full and reduced motion, light and dark, with 3x crops of the run card, the change card, the import row and the step list. New screenshots: `shots/c6-states-critic-light.png`, `shots/c6-states-critic-dark.png`.

Severity: S1 breaks a user acceptance criterion or the core interaction; S2 a visible quality or consistency defect, or a conflict with a shared primitive's owner; S3 polish.

### Findings and changes

| # | Sev | Finding | Change (specimen and spec) |
|---|---|---|---|
| 1 | S1 | **Pause, play and stop read wrong.** Drawn as linear outlines at 16px, `pause` rendered as two hollow boxes (it reads as a columns or book icon), `play` as a thin hollow triangle, `stop` as a hollow square. This is the exact complaint the user raised. | All transport glyphs are now Iconsax **bold** at C1's sizes: `pause` 12, `play` 13, `stop` 12, in the run card, card states, enrichment, import row, bar foot and footer meta. The rotate swap is unchanged, so the morph now turns two solid bars into a solid triangle. |
| 2 | S1 | **The Undo countdown never ran after a mouse Apply.** Apply moved focus to Undo, and focus in the footer holds the clock, so the ring sat at 5 forever. Also 5s against PLAN 9.6's 8s, and the seconds ran on their own `setInterval`, so after a hold the number and the ring drifted apart. | 8s. The seconds are read from the ring's own animation clock every 100ms, so they cannot drift and freeze together. Focus moves to Undo only on a keyboard Apply; a click lets focus fall away. Reduced motion steps the ring once per second with `steps()`. Verified: 8s, 7s, hold at 7s on hover, 6s after leave, "Applied 2 fields at 14:35" at 0, `Esc` undoes and returns focus to Apply. |
| 3 | S2 | Undo row layout disagreed with C1 §11 (the owner): ring and seconds sat inside the Undo button on the right, and there was no `⌘ Z` cap. | Countdown moved to the footer's left zone after the fact ("Applied 2 fields" 600, ring 14, "8s" mono) with a 4px slide in; right zone is ghost "Undo ⌘ Z" and outline "Open record". Apply now also presses, fades the struck values to 55% and flashes the new values with a `--success-soft` wash (opacity, 1200ms). |
| 4 | S2 | **Three loops on one card**, against this file's own budget ("one running loop per card"): the chip ran a working spark wave, the footer working spark's slot breathed, and the running node breathed. Busy, and the chip's wave at 12px often showed one bar (a signal-strength glyph) or none. | The running node is the card's one loop. The chip shows a still 6px `--ai-solid` dot plus "Working" (C1). The footer working spark holds its slot still at 28% while a running node is visible (`:has()` rule) and takes the loop back when the card is collapsed. |
| 5 | S2 | The running step node was a 2 x 8px bar in a pale disc, nearly invisible next to the checks (crop, light mode). | 14px `--ai-bg-subtle` disc with a 1px `--ai-solid` ring (6.99:1 light, 7.44:1 dark) and a 6px core breathing by scale and opacity. Paused and stopped nodes now sit in the same 14px disc (`--secondary`), so every live state has a framed node and every terminal state a bare glyph. |
| 6 | S2 | Tonal buttons were neutral grey (`--secondary`), not C1's tonal brand. Approve, Apply and Resume looked like disabled chips. | `.btn.tonal` is now `--brand-soft` / `--brand-fg` 600 with hover and press steps (5.82, 5.47, 5.08:1 light; 9.84, 8.71, 7.62:1 dark). The `A` cap is tinted to match. Ghost text moved to `--secondary-foreground` per C1. |
| 7 | S2 | Job controls changed order between states (working: Pause, Stop; paused: Stop, Resume) and disagreed with C1 (Pause ghost, Stop outline; "Run again"). | One order in every state: Stop (ghost) left, Pause (outline) right, morphing in place to Resume (tonal brand). Stopped shows outline "Restart"; Done's "Open brief" is outline (navigate), per chat v2 R5. |
| 8 | S2 | Card shell drifted from the shared grammar: header tiles used AI-tinted **bulk** glyphs (house icon rule: linear by default), the AI stroke ran diagonally, and header and footer were separated only by rules. | Tiles are `--tile` with a hairline and a linear glyph on every card. The AI stroke is vertical (strong at top and bottom, neutral sides) as in `CardShell` and chat v2 R1. AI cards get a header band (`--ai-bg-subtle` fading to `--card` within the header only); every footer gets a quiet band. All five card rules now hold on the run card, change card, card states and partial cards. |
| 9 | S2 | The import row paired a spinner in the head slot with a moving bar (two animated indicators for one job, which this file's own Geist reference forbids), and **Stopped borrowed the pause glyph**, contradicting decision 3. | While running, the head glyph stays the still `document-upload`; the bar is the indicator. Stopped now shows `stop` bold in `--state-paused` with a solid fill (paused keeps the hatch). Enrichment's working spark became a counting mark (one stroke per quarter landed) that holds still, since the bar moves. |
| 10 | S2 | Spinner disagreed with C1 (700ms, 18% track, 26% arc, 1.5 stroke at 14 and 16, pulsing in reduced motion). | 800ms, 22% track, quarter arc, 1.75 at 14 and 16, static arc in reduced motion. Spec table and size strip label updated. |
| 11 | S2 | Collapse had no motion: the body vanished with `display: none`; the chevron only turned after the fact. | Chevron turns on press; body fades out in 100ms before it is removed and rises 4px with a 150ms fade when it returns. Reduced: opacity only. |
| 12 | S3 | Skeleton table bars overflowed narrow cells (stage and amount bars ran past the column); the label said 8 rows while 6 render. | Bars capped at `max-width: 100%`; label says 6 rows. |
| 13 | S3 | Empty-state panels in one row had different heights. | Each column is a flex column; panels stretch to the row. |

### Checked and holding

- No script errors in either theme or motion mode; no horizontal scroll at 390, 768, 1024 and 1440.
- Every state reachable: run working, paused, resumed, needs you (`A` approves), done, failed and retry (Fail at HubSpot), stopped and restart, collapsed and expanded; import ready, running, paused, failed, stopped, done; change card ask, applied with countdown, hold, expiry, undo by button, `Esc` and `⌘Z`, reject; retry banner fail then succeed; filtered empty view and its exit.
- No em dashes in the spec or specimen; sentence case throughout; no shimmer (skeletons pulse one opacity loop per region).
- Motion is transform and opacity only, on the 100, 150, 200 and 300ms tokens, plus the named long ones (1200ms loop and highlight, 1600ms pulse, 8s countdown). Each has a reduced alternative in the specimen's Motion toggle.
- Contrast measured on the new surfaces: muted text on the footer band 6.13:1 light, 8.4:1 dark; title on the AI header band 11.7:1 and 13.18:1; paused glyph on its disc 3.82:1 and 5.56:1 (UI 3:1).

### Left for the owner

- The working spark stays the working mark (decision 2). At 12px its wave is legible only in motion; this pass keeps it out of chips and pairs it with a moving bar only when still. If the lead wants a different 12px working glyph, only `WorkingMark` changes.
- Chat v2 R5 asks for 32px CTAs in chat cards; this cluster keeps C1's sm 28 in dense footers. The chat spec should settle one height.


## Rules pass

Card anatomy follows the [workshop grammar](README.md) and the latest designer feedback. [Round 4](../HANDOFF/feedback-cards-round4/FEEDBACK.md) · [Round 5](../HANDOFF/feedback-round5/FEEDBACK.md)

- Working uses the Raya spark and comet. Reduced motion holds the mark or pulses opacity. Audio bars are reserved for recording and the data charts retain their actual marks.

The [component review](qa/REVIEW.md) records the current screenshot set and verification coverage.
