# 05. Chat micro-interactions: component by component

Owner: motion and interaction design. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: specification only. Nothing under `src/`, `tests/` or config was changed.

House rules for this file and every string in it: no em dashes, sentence case, no emoji, numbers as digits, past tense in receipts and toasts.

Builds on:

- `01-inventory.md`: today's 8 surfaces, 20 loading indicators, 43 states and 26 problems. Problem numbers below (P1 to P26) point there.
- `02-research.md`: principles C1 to C14, the motion thesis, and the recommended direction **A Tally (signature) plus B Rail (structure), faces static**. This file specifies that direction down to the pixel and millisecond. If the lead architect picks differently (02 open question 2), sections 3 and 6 change; every other section stands.
- `../PLAN.md` 4.6 (motion tokens), 9.1 to 9.4 (loading, motion, keyboard, focus), 7.E (conversation archetype: column 720, composer 56 to 200).
- `../audit/06-interaction-motion.md` 4.2 to 4.9 (tokens, per-component table, never-animate list, guardrails).
- `../audit/08-flows-state-ai.md` decisions 5, 7 and 9 (undo over confirm, 8s Undo toast, 10s delayed send, violet `--ai-*` for AI, AI working state is a violet step list, never a skeleton).
- Code read for exact current behaviour: `src/components/ui.jsx:400-545` (Composer, dictation, modes, Enter handling, 220px auto-grow, `TIP_MS` 4000), `src/uploads.js` (`MAX_FILES` 5, `MAX_BYTES` 10 MB), `src/genui/Surface.jsx` (catalog), `src/components/Face.jsx` (expressions and presence dot).
- Screenshot `images/13.png`: Home hero with "Ask Raya" composer (+, Agent pill, mic, grey send), the "Raya can make mistakes" line, 2 suggestion chips (one with a sparkle), "From your team" rows.

---

## 0. Decisions in one screen

1. **One loop per live turn, and it is the Tally mark's next stroke.** Every other moving thing in a turn is a finite transition of 100 to 300ms that ends the frame its state ends.
2. **Violet means Raya is doing it, green means it is done or it is yours to press.** Work mark, current step bead and pending AI values are `--ai`. Send, Approve and the finished mark are `--primary`. Done steps are neutral ink, so a 6 step run does not end in 6 green checks.
3. **Streamed text: chunk fade, not word fade, not nothing.** Each animation frame's worth of new words lands in one span that fades from opacity 0 to 1 in 100ms linear. Justified in section 5.4. If 02 open question 1 is refused, the same code ships with the fade class removed.
4. **The composer never locks and never rotates.** You can type and queue the next message while Raya works. The placeholder is static and changes only with context or mode.
5. **Send is a flight, not a teleport.** The user bubble leaves from where the text was typed (up to 96px of travel), the thread lifts under it as one layer, and the turn slot follows 40ms later with a true label. Everything visible inside 100ms (C1, C2).
6. **Decisions land with a beat, then get out of the way.** Approve, reject and edit each answer in 1 frame, show a 1 line decided state, and offer Undo (8s toast, `⌘Z`), with the 10s send window from 08 §5.4 drawn as a countdown ring.
7. **Reduced motion is a second design, not a switch-off.** Every component below has a column for it. Same states, same order, same words; travel and scale replaced by opacity and instant swaps; loops replaced by static marks plus text counts.

---

## 1. Tokens used in this file

Only these values appear below. Anything else is a bug.

### 1.1 From PLAN 4.6 (unchanged)

| Token | Value | Typical chat use |
|---|---|---|
| `--duration-fast` | 100ms | press, icon swap, chunk fade, toolbar reveal, Send/Stop swap |
| `--duration-base` | 150ms | label tense flip, check draw, chip enter, hover card, halo grow, mode crossfade |
| `--duration-moderate` | 200ms | bubble flight, thread lift, card enter, rail collapse, decided collapse, toast enter |
| `--duration-slow` | 300ms | composer glide on Home send, bead travel, spring settle on done |
| `--duration-exit-base` / `-moderate` / `-slow` | 100 / 150 / 200ms | every exit, always one step shorter than its enter |
| `--duration-highlight` | 1200ms | "just changed" fade on CRM values and edited fields |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | in-place state changes: bead, collapse, colour, chip reflow |
| `--ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | arrivals: bubble, slot, card, chip, toast, popover |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | leaving: skeleton, old label, chips out, toasts |
| `--ease-spring` | `linear(...)` per PLAN, 2.8% overshoot, settles in 300ms | only: send ready pop, done mark settle, feedback icon, unread dot |
| `--motion-shift` | 4px | arrival rise for every in-thread element |
| `--motion-scale-in` | 0.97 | popovers, hover cards, tool chips |
| `--motion-press` / `--motion-press-icon` | 0.98 / 0.94 | buttons / icon buttons and chips |

### 1.2 Chat additions (proposed, to add to `tokens/motion.css`)

| Token | Value | Why it exists |
|---|---|---|
| `--chat-stagger` | 40ms | the only delay between siblings; applies to at most 3 items, so any stagger finishes inside 80ms. Also the offset between the user bubble and the turn slot |
| `--chat-flight-max` | 96px | cap on the user bubble's travel from the composer |
| `--ease-breathe` | `cubic-bezier(0.45, 0, 0.55, 1)` | the one loop (sine-like, no snap at the ends) |
| `--duration-breathe` | 1200ms | one full breath of the Tally next stroke or the rail bead (02 §5.2) |
| `--duration-send-window` | 10000ms | the delayed-send countdown ring (08 §5.4) |
| aliases | `--chat-word-in: var(--duration-fast) linear`; `--chat-step-flip: var(--duration-base) var(--ease-standard)`; `--chat-card-in: var(--duration-moderate) var(--ease-enter)`; `--chat-bead: var(--duration-slow) var(--ease-standard)` | components read in intent; values stay single-source |

Allow-list additions for `motion-tokens.test.mjs` (06 §4.9): `--duration-breathe` (infinite, chat turns only), `--duration-send-window` (finite, one ring), the chunk fade (C6). Nothing else over 300ms.

### 1.3 Colour roles in chat

| Role | Light | Dark | Used for |
|---|---|---|---|
| `--ai` | `#6941C6` | `#B9A6FF` | Tally strokes while working, rail bead, current node ring, pending AI value underline, "Raya" provenance mark |
| `--ai-soft` | `#F4F3FF` | `#1E1838` | hover tint of the source a citation points at, new-message dot halo |
| `--primary` | `#0A7A45` | `#3DD68C` | Send (ready), Approve, finished Tally mark, "Sent" check |
| `--warning` | `#B54708` text, `#DC6803` mark | per 05 | Needs you: node ring, Tally slot, presence dot |
| `--destructive` | `#C9342C` | per 05 | failed node, failed Tally cross, error banner icon |
| neutral ink | `--foreground` at 70% | same | done step checks, stopped mark |

Face presence dot (`Face.jsx:9`, "blue pulsing working now") becomes `--ai` and stops pulsing inside chat; the turn already has the one loop (C4). Elsewhere it stays the 6px working dot of 06 §4.3, recoloured to `--ai`.

---

## 2. Phases a turn moves through (names used below)

`composing` > `sending` > `acknowledged` > `working` (steps) > `streaming` (answer text, cards) > one of `done`, `needs_you`, `stopped`, `failed`. Side states: `queued` (sent while another turn runs), `offline`, `background` (moved off screen after 10s or by leaving).

If the state spec names these differently, rename here; the values do not change.

### 2.1 Master timeline of one turn (full motion)

| t from keydown | What changes | Motion |
|---|---|---|
| 0ms (same frame) | composer text cleared, height snaps to 1 line, user bubble in DOM at its final place, thread lifts | bubble flight 200ms `--ease-enter`; thread lift 200ms `--ease-enter`; Send to Stop swap 100ms |
| 40ms | turn slot (mark + first label) inserted | opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter` |
| by 100ms | label readable: intent label or "On it" | none further |
| 190ms | first Tally stroke slot starts breathing | the one loop, 1200ms `--ease-breathe` |
| first activity event | label flips to the real activity ("Reading 18 replies from Northstar") | label swap, 100ms out, 150ms in |
| second step event | rail opens with both steps | rows 0fr to 1fr 200ms `--ease-standard`; loop moves from Tally slot to rail bead |
| each step done | stroke draws on the Tally, check draws on the node, label flips tense, bead travels | 150ms, 150ms, 150ms, 300ms |
| 2s | elapsed clock appears | opacity 150ms |
| first answer token | rail collapses to its summary line; text starts | 200ms collapse; chunk fade 100ms per frame |
| card data starts | card frame enters at final size | 200ms `--ease-enter` |
| last token | Tally slashes, turns green, settles; label becomes the receipt; toolbar and suggestions appear | 150ms draw, 150ms colour, 300ms spring, 150ms label, 100ms toolbar, chips 150ms with 40ms stagger |
| done + 0ms | Stop swaps back to Send | 100ms |

No step in this table waits on a timer. Every row after 40ms is driven by an event.

---

## 3. The Tally mark (signature) and the turn header

### 3.1 Geometry

16 x 16 SVG, `viewBox="0 0 16 16"`, strokes `stroke-width: 1.75`, `stroke-linecap: round`, no fill.

| Stroke | Path | Length (precomputed, never measured at runtime) |
|---|---|---|
| 1 to 4 | `M{x} 3 V13` with x = 3.5, 6.5, 9.5, 12.5 | 10 |
| slash | `M1.5 11.5 L14.5 4.5` | 14.76 |

Each stroke has `stroke-dasharray: L; stroke-dashoffset: L` until drawn. Drawing is `stroke-dashoffset: L to 0`. This is paint, not compositor; at 16px it costs under 0.1ms a frame and is accepted (02 §6 A risks). The mark is never scaled above 16px for hero use.

Jobs with 5 to 8 steps start a second group 4px to the right (mark width 36px). From 9 steps the mark freezes at 2 slashed groups and a Geist Mono count takes over in the label ("9 of 14").

### 3.2 States

| State | What it shows | Motion (full) | Reduced motion |
|---|---|---|---|
| acknowledged | 4 ghost strokes at opacity 0.15, stroke 1 slot at 0.3 | slot breathes 0.3 to 0.7 opacity, 1200ms `--ease-breathe`, infinite, `alternate` | slot static at 0.45; label carries "On it" |
| step done | stroke n draws in `--ai` | dashoffset 150ms `--ease-standard`; next slot takes over the breath at the same phase (no restart flash) | stroke appears at once; label shows "2 of 4" in mono |
| quick answer (0 steps) | stroke 1 draws on first token | 150ms | at once |
| done | slash draws, all strokes `--ai` to `--primary`, whole mark settles | slash 150ms `--ease-standard`; `stroke` colour 150ms `--ease-standard` starting with the slash; `transform: scale(0.9) to 1` 300ms `--ease-spring` from the slash's end. Loop removed in the same frame | slash and colour appear at once; no scale |
| needs_you | next slot turns `--warning`, static at full opacity | colour 150ms; loop removed | colour at once |
| stopped | next slot becomes a short horizontal stroke `M{x-2} 8 H{x+2}` in neutral ink | draw 100ms; loop removed | at once |
| failed | next slot becomes a 6px cross in `--destructive` | 2 strokes draw 100ms each, 40ms apart | at once |

Rules:

- The loop is a CSS animation on one element with class `.is-live`. Moving the loop means moving the class, so there is never a second running animation in the turn (`el.getAnimations({ subtree: true }).filter(a => a.effect.getTiming().iterations === Infinity).length <= 1` per turn, a test).
- The loop pauses when the turn is off screen (`IntersectionObserver`, `animation-play-state: paused`) and when the tab is hidden (`visibilitychange`).
- After done the mark is static forever and becomes the receipt's leading glyph, and the same static mark appears on the Recents row, the agent job row and the Activity log.

### 3.3 Turn header

```
[Tally 16] 8px [Label, Manrope 14/20 500, 1 line, ellipsis]            [0:12  Geist Mono 12, tabular]
```

| Element | Trigger | What moves | Values | Reduced motion |
|---|---|---|---|---|
| Header enter | `acknowledged` | whole header | opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter`, starts 40ms after keydown | opacity 0 to 1, 100ms |
| Label swap | new activity | old label out, new label in, inside a 20px tall clip box (no layout shift) | out: opacity 1 to 0, translateY 0 to -4px, 100ms `--ease-exit`. In: opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter`, starts 50ms into the out | crossfade 100ms, no travel |
| Tense flip | step done ("Reading" to "Read") | same as label swap | same | same |
| Elapsed clock | 2s after keydown | clock | opacity 0 to 1, 150ms; digits never animate; ticks every 1s | ticks every 5s (02 §5.3) |
| Stall | 8s with no new event | label changes to name what it waits on ("Still waiting on Gmail") | label swap | label swap |
| Background offer | 10s | "Run in background" text button appears right of the label | opacity 150ms | at once |
| Receipt | done | label becomes "4 steps, 3 sources. 12s", clock merges into it | label swap; clock opacity 1 to 0 100ms | crossfade 100ms |

Label copy rules (C3): never "Thinking", "Working" or "Loading" past 300ms. First label from local intent within 100ms ("Looking at Acme Corp" when a record chip is attached, "Reading your pipeline" for pipeline words); if no intent matches, "On it". The first server event replaces it.

---

## 4. Composer

Applies to Home hero (big), chat page (docked, 7.E), side panel, agent chat, team thread. The floating Ask pill has its own row in 4.12.

### 4.1 Focus halo ("focus ring growth")

The focus indicator itself (border colour) never animates, per PLAN 9.4 and 06 §4.3. A decorative halo grows outward behind it.

| Part | Trigger | What moves | Values | Reduced motion |
|---|---|---|---|---|
| Border | `:focus-within` | `border-color` `--border` to `--ring` | instant (0ms) | same |
| Halo | `:focus-within` | `::after` at `inset: -4px`, radius `calc(var(--radius-xl) + 4px)`, background `color-mix(in oklab, var(--ring) 14%, transparent)`, `z-index: -1` behind the box | from `opacity: 0; transform: scale(var(--halo-sx), var(--halo-sy))` to `opacity: 1; transform: none`, 150ms `--ease-enter`. `--halo-sx = w / (w + 8)`, `--halo-sy = h / (h + 8)` are written by one `ResizeObserver`, so the halo starts exactly on the border and grows a uniform 4px band. Compositor only | opacity 0 to 1, 100ms, no scale |
| Halo out | blur | halo | opacity 1 to 0, 100ms `--ease-exit`, no scale | same |
| Keyboard arrival | Tab into the composer | the 2px outline at 2px offset (PLAN 9.4) is suppressed on the textarea because the border and halo already meet 3:1 (`--ring` 5.41:1) | instant | same |

In Ask only mode the halo colour switches to `color-mix(in oklab, var(--foreground) 10%, transparent)` (see 4.7).

### 4.2 Auto-resize

| Rule | Value |
|---|---|
| Min height | docked 56px (1 line + bar on one row on the chat page), Home big 104px (2 lines + bar) |
| Max height | 200px (PLAN 7.E; today 220 at `ui.jsx:457`), then the textarea scrolls inside |
| Line step | 22px (14/22 text) |
| Timing | **no animation.** Height is measured and set in `useLayoutEffect` (today `useEffect`, which paints one frame at the old height) so the caret line never jumps |
| Thread compensation | the thread's bottom padding equals the composer height; when the user is pinned to the bottom, `scrollTop` is adjusted in the same frame so the last message stays where it was |
| Past max | a 1px `--border` hairline appears at the textarea's top edge while it is scrolled (instant) |
| On send | snaps to min height in the send frame; the bubble flight (5.1) hides the snap |

Why no animation: height is layout, the caret must stay under the finger, and an animated grow lags fast typists by a line. Reduced motion: identical.

### 4.3 Placeholder: no rotation

Decision: **remove rotating tips** (`TIP_MS` 4000, `ui.jsx:431,448`).

Reasons: it is ambient motion on the one surface people stare at (06 intensity 3: nothing ambient); it moves text while the user may be reading it; screen readers never hear the rotation; the 2 suggestion chips already teach what to ask.

Instead the placeholder is static and changes only when context changes:

| Context | Placeholder |
|---|---|
| Home, chat page, side panel | Ask Raya |
| Side panel on a record | Ask about Acme Corp |
| Agent chat | Message Sachin |
| Team thread | Message the team |
| Ask only mode | Ask a question. Raya changes nothing. |
| Waiting on an answer to a question in the thread | Answer above, or type your own |
| Dictating | Listening |

Swap: crossfade 150ms `--ease-standard` on a `::placeholder` proxy span (the real `::placeholder` cannot transition), only while the box is empty. Reduced motion: instant swap.

### 4.4 Send button: enable morph, press, Send and Stop

Sizes: 32px circle docked, 36px on Home. Icon 16px Iconsax `arrow-up` linear.

| State | Look | Transition into it | Reduced motion |
|---|---|---|---|
| empty | `--muted` fill, `--muted-foreground` arrow, `aria-disabled` with tooltip "Type a message" | from ready: background 100ms `--ease-standard`, no scale | colour at once |
| ready (text or a ready file) | `--primary` fill, white arrow | background 100ms `--ease-standard`; arrow `scale(0.9) to 1` 300ms `--ease-spring`. Fires on the empty to ready edge only, never per keystroke | colour 100ms, no scale |
| pressed (`:active`, or keyboard send) | | `scale(var(--motion-press-icon))` 100ms; release 150ms `--ease-standard`. `⌘Enter` and `Enter` set `data-pressed` for 100ms so keyboard sends look identical to clicks | no scale; background darkens to `--primary` hover for 100ms |
| running, box empty | Stop: `--foreground` fill, 10px rounded square `--background` | arrow `opacity 1 to 0, scale 1 to 0.8`, square `opacity 0 to 1, scale 0.8 to 1`, both 100ms `--ease-standard`, crossfaded in place; fill colour 100ms | crossfade 100ms, no scale |
| running, box has text | Stop slides left one slot and Send (ready) appears in the slot | Stop `translateX(0 to -36px)` 150ms `--ease-standard`; Send `opacity 0 to 1, scale 0.9 to 1` 150ms `--ease-enter`. Enter now queues (5.6) | Stop and Send appear in place at once |
| done | Stop back to Send | reverse of the crossfade, 100ms | at once |

The Stop square is the only control in chat that never has a delayed spinner: it acts in 1 frame (C10).

### 4.5 Enter, Shift Enter, Cmd Enter

| Keys | In the composer | In a card edit field (draft body, CRM value) |
|---|---|---|
| `Enter` | send (or queue when running) | new line |
| `Shift Enter` | new line | new line |
| `⌘Enter` / `Ctrl Enter` | send, always, even inside an open code fence | save the edit |
| `Enter` during IME composition (`e.isComposing`) | ignored (commits the IME) | same |
| `Enter` inside an open ``` fence | new line; the bar shows "⌘Enter to send" (opacity 150ms) until the fence closes | n/a |
| `Enter` with a slash or mention list open | picks the highlighted row (today's behaviour, kept) | n/a |

### 4.6 Attachment chips in and out

Chip: 28px tall, radius 8, file icon 14px, name truncated at 160px, size in Geist Mono 12, remove `x` 20px icon button. Strip sits above the textarea, gap 6px, wraps.

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| First chip arrives | strip row opens | `grid-template-rows: 0fr to 1fr` 150ms `--ease-standard` (allowed layout exception, 06 §4.2) | at once |
| Chip in | chip | opacity 0 to 1, `scale(0.96) to 1`, origin left center, 150ms `--ease-enter`; up to 3 chips from one drop stagger 40ms, the rest arrive with the third | opacity 100ms |
| Reading a file over 300ms | 2px bar on the chip's bottom edge | `transform: scaleX(progress)`, origin left, updated per read callback, no transition; bar fades out 100ms when done | bar hidden; chip label reads "Reading" then the size |
| Error (too big, unreadable, over 5) | chip border `--destructive`, icon `warning-2`, tooltip names the problem ("Over 10 MB") | border colour 100ms | at once |
| Remove (x or Backspace on a focused chip) | chip out, then siblings close the gap | chip opacity 1 to 0 and `scale(0.96)` 100ms `--ease-exit`; siblings FLIP `translateX` to their new place 150ms `--ease-standard`; focus moves to the next chip, or the textarea if none | chip removed at once, focus still moves |
| Last chip removed | strip closes | `grid-template-rows: 1fr to 0fr` 150ms `--ease-standard` after the chip exit | at once |
| Send | chips travel with the text into the bubble (5.1) | part of the bubble flight | part of the bubble fade |

### 4.7 Drag-and-drop target

Two levels so the target is findable before the pointer is on it.

| Level | Trigger | Look | Motion | Reduced motion |
|---|---|---|---|---|
| Window armed | `dragenter` on `document` with `Files` in `dataTransfer.types` | composer border becomes 1.5px dashed `--ring`; nothing else on the page changes | border style instant; a `--accent` tint layer inside the box opacity 0 to 0.5, 150ms `--ease-enter` | tint at once |
| Over the composer | `dragover` on the composer | tint to full; centred row "Drop to attach" (Iconsax `document-upload`, 16px) + "Up to 5 files, 10 MB each" in `--muted-foreground` | tint opacity to 1, 100ms; icon `translateY(-2px)` 100ms `--ease-standard` | tint at once, no icon travel |
| Too many | `dataTransfer.items.length + attached > 5` | tint becomes `--destructive-soft`, text "Only 5 files at a time" | colour 100ms | at once |
| Drop | `drop` | overlay out, chips in (4.6) | overlay opacity 100ms `--ease-exit` | at once |
| Leave or cancel | `dragleave` past the window, `dragend`, `Esc` | back to idle | 100ms `--ease-exit` | at once |

Size and type errors are only knowable after the drop; they show on the chip (4.6).

### 4.8 Mode switch: Agent and Ask only

The pill gets a fixed width equal to the wider label ("Ask only" + icon), so switching never animates width.

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Menu open | popover per 06 §4.3: opacity 0 to 1, `scale(0.97) to 1` from `--radix-dropdown-menu-content-transform-origin`, 4px travel from `data-side` | 150ms `--ease-enter`. On Home it opens **downward** (`side="bottom"`, collision padding 8) because the box sits high (fixes P20, P21) | opacity 150ms |
| Menu close | opacity | 100ms `--ease-exit` | same |
| Switch to Ask only | pill label crossfade; pill gains Iconsax `eye` (bulk, it is a selected state, icon house rule); placeholder crossfade (4.3); halo colour becomes neutral (4.1); note "Ask only. Raya answers and changes nothing." enters under the box | label 150ms crossfade; icon `opacity 0 to 1, scale 0.8 to 1` 150ms `--ease-enter`; note opacity 0 to 1 + translateY 4px to 0, 150ms `--ease-enter` | all crossfades 100ms, no scale or travel |
| Switch to Agent | reverse | 100ms exits | at once |
| Keyboard | `/ask` and `/agent` slash commands switch modes; the pill is in Tab order; menu arrows plus Enter | | |

Mode is sticky per chat and remembered for new chats in the session (today it resets on every mount, `ui.jsx:488`).

### 4.9 Mic: listening waveform

Dictation only, never auto-send (02 open question 5).

```
[+]  "and ask Maya about the pilot dates"  (interim text in --muted-foreground)
                                   |||.||.|||   0:07   [Agent v] [mic, active] [send]
                                   5 bars, 2px wide, 3px gap, 16px tall
```

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Press mic | mic button fills `--foreground`, icon `--background`; placeholder becomes "Listening"; bars and timer appear left of the mode pill (the pill slides left by the bars' width as a FLIP `translateX`) | fill 100ms; bars opacity 0 to 1 150ms `--ease-enter`; pill FLIP 150ms `--ease-standard` | fill at once; instead of bars, one 16 x 4px level bar with 3 opacity steps (0.3, 0.6, 1) |
| Listening | each bar `transform: scaleY(s)`, origin center, `s = 0.15 + 0.85 x level`, level from an `AnalyserNode` RMS per band, smoothed `level = level + (target - level) x 0.35` per rAF; written straight to `style.transform`, no CSS transition | 60fps, compositor only; rAF stops when the tab is hidden | level bar steps opacity at most 4 times a second |
| Interim words | interim text in `--muted-foreground`, final text in `--foreground` | final words change colour in 100ms; no per-word motion | colour at once |
| Timer | Geist Mono 12 "0:07" | ticks per second, no animation | ticks per second (it is the user's own recording) |
| Silence 8s | caption "Still listening. Speak, or press the mic to stop." | opacity 150ms | at once |
| Stop (mic, `Esc`, or Send) | bars `scaleY(0.15)` 150ms `--ease-standard`, then opacity 0 100ms; mic fill back 100ms; interim text commits to `--foreground` | | at once |
| Error (blocked, no device) | mic icon becomes `microphone-slash`, caption names the fix ("Allow the microphone in Chrome settings") | icon swap 100ms | at once |

If the analyser is not available (no `getUserMedia` alongside speech recognition), the reduced-motion level bar is used for everyone. No orb, no full-screen voice mode (02 §7).

### 4.10 Slash and mention popovers

Same popover spec as the mode menu, plus: they open on the side with room (bottom on Home, top when docked; fixes the clipping in P20). Highlight moves instantly with arrows (06: palette highlight is a background swap). Pick: the inserted `@Name` gets a 1200ms `--duration-highlight` background fade in `--accent` so the user sees what was inserted. Reduced motion: no highlight, insertion only.

### 4.11 The "Raya can make mistakes" line

Removed from under the composer (PLAN 9.5, 02 §7). It lives in an info popover on a 16px `info-circle` icon at the right end of the composer bar's left side, and in the first-run tour.

### 4.12 Ask pill (floating)

| State | Look | Motion | Reduced motion |
|---|---|---|---|
| idle | "Ask Raya" pill, mic | none | none |
| focus | grows to 480px wide over the page centre line | `transform: scaleX` is not used (text distortion); instead the pill is 480px wide at all times and its idle look is clipped by `clip-path: inset(0 calc(50% - 110px) round 999px)`, animated to `inset(0 0 round 999px)` in 200ms `--ease-enter` | width at once |
| turn running in a closed side panel | a 12px static Tally mark appears at the pill's left with the live label in 12px text | mark opacity 150ms; no loop here (the loop belongs to the turn, which is not visible) | at once |
| finished while closed | mark slashes and turns green (3.2), a 6px `--primary` unread dot appears | 150ms + dot `scale(0) to 1` 300ms `--ease-spring` | at once |

---

## 5. Thread: sending and receiving

### 5.1 User bubble send (optimistic flight from the composer)

Bubble: right aligned, max width 80% of the 720 column, radius 16 (bottom right 6), `--muted` fill, 14/22 text.

Sequence, all in the keydown frame:

1. Read `from` = the textarea's first text line rect (padding box top-left), before clearing.
2. Clear the composer, snap its height (4.2), insert the bubble at its final place, insert the turn slot.
3. If the user was within 60px of the bottom, add the inserted height to `scrollTop` (keeps pinned); measure `to` = the bubble's final rect.
4. Apply the inverse transforms below, then release them on the next frame.

| Element | From | To | Duration / easing | Reduced motion |
|---|---|---|---|---|
| User bubble | `translateY(clamp(0, from.top - to.top, 96px)) scale(0.98)`, origin bottom right, `opacity: 0.4` | `none`, `opacity: 1` | transform 200ms `--ease-enter`; opacity 100ms linear | opacity 0.4 to 1, 100ms, no travel |
| Thread content wrapper (everything above the new bubble, one layer) | `translateY(+inserted height)` | `none` | 200ms `--ease-enter` | at once |
| File chips inside the bubble | travel with the bubble | | | |

No horizontal travel: the bubble is right aligned and the text was left aligned, so a sideways flight would cross the whole column and read as theatre.

Not used: the View Transitions API. It rasterises the composer for the duration, so characters typed in the next 300ms would not show (it would block input, 06 §4.2).

Failure to send (offline or server reject): the bubble stays, its text dims to `--muted-foreground` (100ms), a caption under it reads "Not sent. Retry" with a text button. The composer stays empty because the text is safe in the bubble. Retry sends the same bubble, never a second copy (fixes P15).

### 5.2 Home send: hero to thread handoff

Route content never animates (PLAN P3, 06 §4.3). The composer is the one shared element.

| Element | Motion | Values | Reduced motion |
|---|---|---|---|
| Route | `#/home` to `#/chat/:id` in the keydown frame, no `PageGuard` hold (fixes P1, P3) | instant | instant |
| Greeting, suggestion chips, "From your team" | gone with the route | instant | instant |
| Composer | FLIP from its hero rect to its docked rect: `translateY(heroTop - dockTop)` to `none`. Width is the same 720 column, so no scale. Height already snapped to 1 line | 300ms `--ease-enter` (lands visually near 120ms, PLAN 4.6 note). Measured with one `getBoundingClientRect` before navigation, handed over in a module ref. The textarea stays live and focused through the glide | at once |
| User bubble | rises from the hero text position, capped at 96px travel (5.1) | 200ms `--ease-enter` | opacity 100ms |
| Turn slot | 5.3 | | |

### 5.3 Agent message entrance (the turn slot)

```
[24px face or Raya tile]  Sachin                                            2:41 pm
[Tally]  Reading 18 replies from Northstar                                   0:04
  |  o  Read 18 replies                       18          (rail, 2+ steps only)
  |  *  Matching contacts                                  (* bead, the one loop)
  |  o  Draft follow-ups
```

| Element | Trigger | Values | Reduced motion |
|---|---|---|---|
| Name row (agent chat, team thread) | slot insert | opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter`, 40ms after the bubble | opacity 100ms |
| Face expression | phase change: working, waiting (needs you), done | crossfade between expression groups, 100ms opacity, no movement of eyes or head (02: faces static, never cute) | at once |
| Turn header | slot insert | 3.3 | 3.3 |
| Whole answer arriving at once (cached, or a non-streamed reply) | body | opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter`. Never fake a stream for text that already exists (C6, fixes P2 and P6) | opacity 100ms |
| Actions under an answer | buttons such as "Open brief" | appear with or after the sentence that explains them, never before (P6): they are part of the final block and render on `done` | same |

The topic chip that repeats the user's question under the bubble is removed (P10). The bubble is the anchor.

### 5.4 Streaming text reveal: decision

Options weighed:

| Option | For | Against |
|---|---|---|
| No animation (append text per frame) | cheapest; 06 §4.3 "text never animates" | words pop in mid-line in 1 to 6 word bursts as network chunks land; reads as jittery, and the eye cannot tell new from old on a long line |
| Per-word fade (span per word, 100ms) | smoothest; 02's original proposal | 150 to 400 spans per answer, 1 animation per word; dozens of concurrent animations per second; heavier GC; screen readers can stutter on split nodes |
| **Chunk fade (span per animation frame, 100ms)** | the smoothness of a word fade at one animation per frame (at most 60 a second, usually 10 to 20); nodes merged back into plain text when the turn settles | slightly coarser than per word when the network delivers a big burst; solved by the pacing rule below |

**Pick: chunk fade.**

Mechanics:

1. Network deltas go into a buffer, never to React state directly.
2. One `requestAnimationFrame` loop per streaming turn drains `max(1, ceil(bufferedWords / 6))` words per frame. A burst of 60 words drains in about 6 frames (100ms); a trickle shows each word the frame it arrives. Display never trails arrival by more than about 100ms and never runs ahead of it (no fake pacing).
3. Each drained batch is appended as one `<span class="sw">` with `animation: sw-in var(--chat-word-in)`; `@keyframes sw-in { from { opacity: 0 } }`. Opacity only: no blur, no translate, no colour.
4. Markdown is parsed incrementally with unfinished syntax suppressed (no half bold, no half link, Streamdown or Attio rule): a `**` waits in the buffer until its pair arrives or the line ends. Tables and code blocks buffer to a complete row or block, then land as one chunk with the same 100ms fade (C8).
5. Citations `[1]` are part of the stream and fade with their sentence (5.7).
6. On `done`, spans are merged into the parent text node in one idle callback, so a finished answer is plain DOM.
7. No caret, no cursor block, no trailing dot. The live Tally loop already says "still going".

| | Full motion | Reduced motion | `data-motion="off"` |
|---|---|---|---|
| Granularity | per frame | per clause: flush at `.`, `,`, `;`, `:`, a line break, or every 300ms, whichever comes first | per frame |
| Fade | 100ms linear opacity | none | none |
| Pacing | rule 2 | rule 2 at clause grain | rule 2 |

If 02 open question 1 (amend the 06 "text never animates" rule) is refused, ship the full-motion row with the fade class removed. The buffer and pacing stay; they are what makes streaming look steady.

### 5.5 Auto-scroll, scroll-to-bottom button, new-message indicator

Pinned rule (C7): the thread follows new content only while the user is within 60px of the bottom. Any upward scroll (wheel, touch, keyboard, scrollbar) unpins in that frame. Implemented with `overflow-anchor: none` on the thread and explicit `scrollTop` writes in the same frame as content growth, so text above the reading point never moves.

| Element | Trigger | Look | Motion | Reduced motion |
|---|---|---|---|---|
| Jump button | unpinned and more than 200px from the bottom | 32px circle, `--background` fill, `--border`, `--shadow-sm`, Iconsax `arrow-down` 16px; centred above the composer, 12px gap | in: opacity 0 to 1, `translateY(8px) scale(0.94)` to none, 150ms `--ease-enter`. Out: opacity 0, `translateY(4px)`, 100ms `--ease-exit` | opacity only |
| New-message pill | content arrives while unpinned | the circle is replaced by a pill: 6px `--ai` dot + label + arrow: "Sachin replied", "Draft ready", "Needs you" (dot `--warning`), "2 new replies" | circle out (opacity 100ms, `scale 0.9`); pill in (opacity 0 to 1, `scale(0.96) to 1`, 150ms `--ease-enter`), same anchor point, crossfaded | crossfade 100ms |
| Pill update | another message while shown | label swap only (3.3 label swap) | 100ms out, 150ms in | crossfade |
| Click or `⌘↓` | scroll to latest | custom rAF scroll, 300ms `--ease-standard`, when the distance is under 2 viewport heights; above that, jump to 1 viewport above the bottom and ease the last viewport (never a 3s browser smooth scroll) | instant jump |
| Arrive at latest | pinned again | button out (above); the first unseen message gets a 1200ms `--accent` background highlight fade | no highlight; a "New" text tag on the first unseen message for 5s |
| Unread divider | returning to a chat with unseen messages | a 1px `--ai` line with "New" label above the first unseen message | static; removed when the chat is left | same |

### 5.6 Queued messages

Sending while a turn runs queues the next message (4.4).

| Moment | Look | Motion | Reduced motion |
|---|---|---|---|
| Queued | bubble as normal plus caption "Queued. Sends when Raya is done." and a text button "Send now" (stops the current turn first) | bubble flight as 5.1; caption opacity 150ms | opacity |
| Released | caption out; the new turn slot inserts under it | caption opacity 0 100ms `--ease-exit`; slot as 5.3 | at once |
| Removed before release | `x` on hover or `Backspace` when focused | bubble opacity 0 100ms, then height collapse 200ms `--ease-standard` | at once |

---

## 6. Step rail and tool calls (the structure)

### 6.1 Rail geometry

Rail: 1px `--border` line at x = 8px (centred under the 16px Tally), from the first node's centre to the last node's centre. Row: 28px min height, label 13/20, a right-aligned result count in Geist Mono 12. Node: 10px circle.

| Node state | Look |
|---|---|
| pending | 1.5px `--border` ring, hollow |
| running | 1.5px `--ai` ring; the 4px `--ai` bead sits centred on it |
| done | `--muted` fill, 8px check in neutral ink |
| needs_you | 1.5px `--warning` ring + 4px `--warning` dot, static |
| failed | 1.5px `--destructive` ring + 6px cross |
| skipped (stopped before it ran) | 1.5px dashed `--border` ring, label in `--muted-foreground` |

The rail renders only for 2 or more steps (02 §6 B risk). A single step lives in the header label.

### 6.2 Step motion

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Rail opens (second step event) | rail container | `grid-template-rows: 0fr to 1fr` 200ms `--ease-standard`; the first step appears already done; the loop moves from the Tally slot to the bead | at once |
| Step appears | new row | row height 0fr to 1fr 150ms `--ease-standard`, then content opacity 0 to 1 + translateY 4px to 0, 150ms `--ease-enter`. Rows never stagger: they appear when their event arrives | row at once; content opacity 100ms |
| Step running | bead on its node | the loop: bead opacity 0.5 to 1 and `scale(0.8) to 1`, 1200ms `--ease-breathe`, alternate. This is the turn's only infinite animation while the rail is expanded | bead static, full size; the label carries the count ("Matching contacts, 2 of 4") |
| Step done | check, label, bead | check path `stroke-dashoffset` draw 150ms `--ease-standard`; node fill 100ms; label tense flip 150ms (3.3); result count appears (opacity 150ms); bead `translateY` to the next node's precomputed centre (a `ResizeObserver` keeps offsets), 300ms `--ease-standard`; the Tally draws the matching stroke in the same frame | check, fill, label and bead position all change at once |
| Next step unknown yet | bead parks on the done node, static, label keeps the last real activity; the clock keeps ticking; 8s stall rule applies (3.3) | loop removed while parked so nothing pretends to work | same |
| Needs you | bead stops on the node, becomes the amber dot; label "Needs you: approve 3 emails"; the card it needs is directly below (7.4) | colour 150ms; loop removed | at once |
| Failed | node cross draws (2 strokes 100ms, 40ms apart); label "Gmail did not answer"; error banner (8.1) | | at once |

### 6.3 Collapse to summary

| Trigger | What happens | Values | Reduced motion |
|---|---|---|---|
| First answer token, or `done` with no text | rail rows collapse into the header; header label becomes the live summary while streaming ("4 steps. Writing the answer") and the receipt on done ("4 steps, 3 sources. 12s") with a `chevron-down` | rows opacity 1 to 0, 100ms `--ease-exit`, then `grid-template-rows: 1fr to 0fr` 200ms `--ease-standard`. Text streaming starts in the same frame below; the first words ride up with the collapse, which is fine because nothing has been read yet | at once |
| Late step during streaming | does not insert a row above the text (C7); the summary count updates ("5 steps") | label swap | same |
| Expand (click the summary, `Enter` on it) | rail reopens with every row and every tool chip | `grid-template-rows` 200ms `--ease-standard`; chevron `rotate(180deg)` 150ms; rows opacity 150ms `--ease-enter`, no stagger | at once |
| Collapse again | reverse | 100ms opacity, 200ms height | at once |

Collapse never hides outputs (02 §7): cards, sources and the answer stay outside the collapsed area.

### 6.4 Tool-call chips

A tool call is a chip on its step's row: app logo 14px + verb + object, for example "Salesforce, read 12 opportunities". 24px tall, radius 6, `--muted` fill.

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Chip in | chip | opacity 0 to 1, `scale(0.97) to 1`, origin left, 150ms `--ease-enter`; tools starting in the same event stagger 40ms, at most 3; a 4th and more fold into "+2 tools" | opacity 100ms |
| Running | present tense label ("reading"), a count in Geist Mono that updates per event with no tween | no own animation (C4: the bead is the loop) | same |
| Done | label to past tense ("read 12 opportunities"); logo stays | label crossfade 150ms | at once |
| Failed | chip text `--destructive`, logo replaced by `warning-2` | 100ms | at once |
| Hover | background `--muted` to `--accent`, 100ms; tooltip "Show input and result" after 400ms | | |
| Open (click, `Enter`) | the row expands a detail box under the chip: input (query, filter), result summary, "Open in Salesforce" link | `grid-template-rows` 200ms `--ease-standard`; content opacity 150ms | at once |

### 6.5 Sources found while working (evidence first)

Source chips land on the step that read them, before the answer text (Perplexity's move, 02 §2.3). Record icon or favicon 14px, short name ("Maya Reeves, email, Dec 3").

| Moment | Values | Reduced motion |
|---|---|---|
| Chip in | opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter`, at most 3 staggered 40ms; then a "+12" overflow chip whose number updates with no tween | opacity 100ms |
| Count in the header receipt | "3 sources" in the receipt | label swap |

---

## 7. Cards in the thread

### 7.1 Generative UI cards (Surface catalog: Profile, Files, Facts, Checklist, Choice, Approval, plus run outputs)

Cards render from partial data at final size (Attio, 02 §2.1). The field slots are the card's own layout, neutral and static, which keeps 08 decision 9 (no AI skeleton; skeletons only for known layouts).

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Card frame enters | card at its final width; height from the schema's declared slot count | opacity 0 to 1, translateY 4px to 0, 200ms `--ease-enter`. Card border and `--shadow-sm` do not animate | opacity 100ms |
| Slots before data | each slot a `--muted` block at the expected line count (title 1 line at 60%, body 3 lines at 100/100/70%), radius 4, **static** (no pulse: the turn's loop already says it is working) | none | none |
| Field fills | slot to content crossfade in the same box | slot opacity 1 to 0, 100ms `--ease-exit`; content opacity 0 to 1, 150ms `--ease-enter`, starting 50ms into the slot exit. If the content is taller than the slot, the card grows with no animation (it is the last thing in the turn; nothing below it moves) | at once |
| Fields arriving together | fill together, **no stagger** (a stagger on data that already exists is fake latency, 06 §4.8) | | |
| Fields arriving one by one | each fills on its own event | | |
| Streaming text inside a field (email body) | chunk fade, 5.4 | | 5.4 |
| Meter (Profile "4 of 7 known") | bar `transform: scaleX(value / max)`, origin left, 300ms `--ease-standard` per change; the mono count swaps with no tween | | bar and count at once |
| Actions while incomplete | primary disabled, reason "Still writing" visible on hover and focus, `aria-disabled` | | |
| Actions become ready | button fill `--muted` to `--primary`, 150ms `--ease-standard`; the disabled reason disappears. No pulse to attract attention | | at once |

### 7.2 Shared decision vocabulary (fixes P26)

| Card | Yes | Edit | No | Later |
|---|---|---|---|---|
| Draft email | Approve and send | Edit | Reject | Save for later (menu) |
| CRM change | Approve | Edit | Reject | Save for later (menu) |
| Batch | Approve all | Review each | Reject all | |

Decided-state words: "Sending", "Sent 2:41 pm", "Approved", "Updated 3 fields", "Rejected", "Saved for later". Toasts follow 08 §5.2: "{Object} {past verb}." at most 60 characters.

### 7.3 Press feedback (all card buttons)

| Button | Press | Release | Reduced motion |
|---|---|---|---|
| Primary (Approve) | `scale(0.98)` 100ms `--ease-standard`, fill to hover shade | 150ms `--ease-standard` | fill change only |
| Secondary, ghost | same scale, background `--accent` | same | background only |
| Keyboard (`A`, `R`, `E`) | the matching button gets `data-pressed` for 100ms, same look as a click | | |
| Repeat keys | `A` and `R` ignore `e.repeat` (06 §4.5) | | |

### 7.4 Draft email card

```
[AI mark 12] Draft email to Maya Patel, Northstar Bio                [... ]
Subject  Pilot dates for January
Body     Hi Maya, thanks for the note about procurement...          (3 lines, "Read the email")
Grounded in: Maya's email Dec 3, Pilot deal                          (source chips)
                                   [Reject  R]  [Edit  E]  [Approve and send  A]
```

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Read the email | body expands to full | `grid-template-rows` 200ms `--ease-standard`; chevron 150ms | at once |
| Edit | read view crossfades to editable fields in the same box; focus to the body at the end of the text | crossfade 150ms `--ease-standard`; if the editor is taller, height snaps (no animation; the caret is the focus) | at once |
| Edited text | AI dotted violet underline removed from edited spans (08 decision 7); "Edited by you" tag appears in the header | underline opacity 150ms; tag opacity 150ms | at once |
| Save edit (`⌘Enter`, "Done editing") | back to read view with a 1200ms `--accent` highlight on changed lines | crossfade 150ms; highlight 1200ms | no highlight; tag stays |
| Cancel edit (`Esc`) | if dirty, the 08 §3.3 "Discard changes?" dialog; else back to read | 150ms | at once |
| **Approve and send** (frame 0) | card body collapses to a 1 line decided row: countdown ring 14px + "Sending to Maya Patel" + Geist Mono "9s" + Undo | body opacity 1 to 0 100ms `--ease-exit`, then `grid-template-rows: 1fr to 0fr` 200ms `--ease-standard`; decided row opacity 0 to 1 + translateY 4px to 0, 150ms `--ease-enter`, starting when the opacity exit ends | body removed at once; decided row opacity 100ms |
| Countdown | ring `stroke-dashoffset` from full to 0 over `--duration-send-window` (10s) linear; seconds count down in mono with no tween; pauses while the Undo toast is hovered or focused (08 §5.2) | finite, allow-listed | ring hidden; the seconds count alone |
| Sent | ring swaps to a `--primary` check; row reads "Sent 2:41 pm" | ring opacity 0 100ms; check draws 150ms then `scale(0.9) to 1` 300ms `--ease-spring` | check at once |
| Undo (row button, toast, `⌘Z`) | row re-expands to the pending card with edits intact; focus to Approve; toast "Send to Maya Patel undone." | `grid-template-rows: 0fr to 1fr` 200ms `--ease-standard`; content opacity 150ms | at once |
| Reject | collapses to "Rejected. Nothing was sent." in `--muted-foreground`; Undo 8s | same collapse as approve; no ring | at once |
| After reject | a quiet text button "Tell Sachin why" (opens 4 reason chips: Wrong person, Wrong facts, Wrong tone, Other) | chips 150ms, 40ms stagger, max 3 visible plus Other | opacity |

Toast for approve: "Sending to Maya Patel." with Undo and the same countdown ring, sonner, bottom right, lifted above the composer. Enter `translateY(100%) to 0` + opacity 200ms `--ease-enter`; exit opacity + `translateY(4px)` 150ms `--ease-exit`. One toast per batch ("Sending 9 emails.").

### 7.5 CRM change proposal card

```
[AI mark 12] Update 3 fields on Northstar Bio, Pilot                 [... ]
[x] Close date   Dec 24, 2026  ->  Jan 7, 2027      "Procurement needs until 7 Jan." Maya, email, 14h
[x] Stage        Proposal      ->  Negotiation
[ ] Amount       $120,000      ->  $140,000         (unticked: will not change)
                                   [Reject  R]  [Edit  E]  [Approve 2  A]
```

Old value: `--muted-foreground`, strikethrough. New value: `--foreground` with the dotted `--ai` underline (pending AI value, 08 decision 7). Amounts and dates in Geist Mono, tabular.

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Untick a row | row text to `--muted-foreground`, arrow and new value strike; the Approve label count swaps ("Approve 2") | colour 100ms; count swaps with no tween | at once |
| Edit a value | the new value becomes an inline input with the same box (no layout jump); `Enter` commits, `Esc` reverts | crossfade 100ms | at once |
| **Approve** | in place, per approved row: violet underline fades; the old value and arrow fade out; the new value gets the "just changed" fill. Then the card collapses to "Updated 2 fields on Northstar Bio" with Undo and "Open record" | underline opacity 150ms; old value + arrow opacity 0 100ms `--ease-exit`; `--accent` background fade 1200ms (`--duration-highlight`); collapse starts 600ms after the press (06 §4.5 "600ms hold" so the user sees what changed), opacity 100ms then `grid-template-rows` 200ms | underline and old value removed at once; no highlight; collapse at once after the same 600ms hold |
| Success mark | 14px `--primary` check before the decided text | draw 150ms then `scale(0.9) to 1` 300ms `--ease-spring` | at once |
| Toast | "Northstar Bio updated." with Undo, 8s, `⌘Z` (08 §5.2) | toast spec | toast at once |
| Undo | card re-expands to pending with the same ticks; values restored on the record; if the record changed since, toast "Can't undo. Close date changed since." | 200ms | at once |
| Reject | "Kept current values." muted, Undo 8s | collapse as above, no highlight | at once |
| Failure on write | row flashes `--destructive-soft` 1200ms, card stays pending, toast "Could not update Northstar Bio. Retry" (PLAN 9.1) | highlight 1200ms | no flash; inline error text on the row |

### 7.6 Choices (questions in the thread)

Lettered options (`ui.jsx:566`) keep today's keys (A to E pick, Enter submits). Motion: options appear with the turn's final block, no stagger. Pick: the chosen row fills `--accent` 100ms, the rest dim to opacity 0.6 (150ms); on submit the question collapses to a 1 line answer row ("You chose: Northstar Bio") 200ms, and the next turn slot inserts as 5.3. Reduced motion: at once.

---

## 8. Per-turn tools and states

### 8.1 Error banner with retry

Lives inside the turn, under the header, replacing nothing that already succeeded (C11).

```
[!] Gmail did not answer. 3 of 4 steps done, nothing was sent.     [Retry Gmail]  [Reconnect]
```

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Enter | banner (`--destructive-soft` fill, `warning-2` icon in `--destructive`, `role="alert"`) | opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter`. No shake, no red flash (generic and alarming) | opacity 100ms |
| Tally and rail | failed state (3.2, 6.2) | | |
| Retry press | button pressed state; spinner inside the button only after 300ms (`useDelayedFlag(300)`, PLAN 9.1) | | spinner is a static ring + "Retrying" for screen readers |
| Retry works | banner out; the rail resumes from the failed node (its cross becomes the running bead) | opacity 0 100ms, then height 200ms `--ease-standard` | at once |
| Retry fails again | banner text swaps ("Gmail still did not answer. Reconnect Gmail to continue.") | label swap 150ms | crossfade |
| Offline | a single strip above the composer: "You are offline. Messages send when you reconnect." Sent bubbles become `queued` (5.6) | strip `grid-template-rows` 200ms + opacity 150ms | at once |

### 8.2 Stop

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Press Stop or `Esc` | within 1 frame the run halts and late events are dropped; Stop swaps to Send (4.4) | 100ms | at once |
| Tally | stopped state (3.2) | 100ms draw | at once |
| Rail | current node becomes "skipped"; later nodes too | ring style at once, label colour 100ms | at once |
| Partial text | stays; a caption after the last line: `stop-circle` 12px + "Stopped. Nothing was sent or saved." | opacity 150ms | at once |
| Header receipt | "Stopped after 2 of 4 steps. 6s" + text button "Run again" | label swap | crossfade |
| Run again | starts a fresh turn under this one (does not repost the user's bubble, fixes P15) | 5.3 | 5.3 |

### 8.3 Copy, regenerate, feedback toolbar

Sits under the answer, left aligned with the text, 28px icon buttons, 4px gap: Copy, Try again (with a chevron for "Shorter", "More detail"), Good, Bad, timestamp in `--muted-foreground` ("Just now" under 60s; fixes the "1 min ago" bug, P11). Never shown while the turn is working or streaming (P11).

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Latest done turn | always visible | opacity 0 to 1, 100ms, on `done` | at once |
| Older turns | revealed on hover or `:focus-within` of the turn | opacity 0 to 1 100ms; hide waits 150ms (so moving to the toolbar never flickers) then 100ms out. Under `(hover: none)` always visible | at once |
| Copy | icon swaps to `tick-circle` | out: opacity 0, `scale(0.8)`, 100ms; in: opacity 1, `scale(0.8) to 1`, 100ms; reverts after 1500ms; `announce("Copied")`; no toast (inline is enough) | icon swap at once |
| Good / Bad | icon linear to bulk (selected) | `scale(var(--motion-press-icon))` on press, then `scale(0.94) to 1` 300ms `--ease-spring`; fill swap at once | fill only |
| Bad follow-up | 4 reason chips under the toolbar: Wrong record, Wrong numbers, Too long, Other | chips opacity + translateY 4px, 150ms `--ease-enter`, 40ms stagger, max 3 then Other with the third | opacity |
| After a reason | chips replaced by "Thanks. Sachin will use this." | crossfade 150ms; line fades after 4s (opacity 150ms) | at once |
| Try again | regenerates **in place**: the old answer dims to opacity 0.5 (150ms) and the turn returns to `acknowledged` (5.3) under the same user bubble; when the new answer streams the old one is replaced; a mono "2 of 2" switcher with `<` and `>` appears in the toolbar | dim 150ms; replace with no motion; switcher opacity 150ms | dim at once |

### 8.4 Citations and source hover cards

Inline citation: Geist Mono 11px number in a 16px tall pill, `--muted` fill, baseline aligned, after the sentence it supports. It arrives inside the stream with its chunk (5.4).

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Hover (pointer) | Radix HoverCard opens after 300ms; closes 150ms after leave | in: opacity 0 to 1, `scale(0.97) to 1` from the Radix origin, 4px travel from `data-side`, 150ms `--ease-enter`. Out: opacity 100ms `--ease-exit` | opacity only |
| Focus (keyboard) | opens with 0 delay; `Esc` closes; `Enter` opens the source | same | same |
| Touch | tap opens as a popover; tap outside closes | same | same |
| Linked chip | the matching source chip in the step's sources gets `--ai-soft` background while the card is open | instant (a highlight that follows the pointer must not lag) | same |
| Card content | source title, type and date ("Email from Maya Reeves, Dec 3"), the quoted span with the supporting words in `--foreground` and the rest in `--muted-foreground`, "Open" link | static | static |
| Skipping between citations | moving to the next citation within 300ms swaps content in the open card instead of closing and reopening | content crossfade 100ms; card position moves with `transform` 150ms `--ease-standard` | content swap at once, card jumps |

### 8.5 Suggestion chips

Home: under the composer. In a thread: after the last answer, never during streaming.

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Arrive (Home first paint) | **no animation** (06: nothing animates on first paint) | | |
| Arrive (after a turn is done) | opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter`, 40ms stagger, max 3 chips | | opacity 100ms, no stagger |
| Hover | border `--border` to `--border-strong`, background to `--muted`, 100ms; no lift (06 §4.3) | | same |
| Press | `scale(var(--motion-press-icon))` 100ms | | none |
| Click: fill | chip text fills the composer and does **not** send; caret at the end; a `{slot}` in the template is selected so typing replaces it. A clone of the chip label flies to the composer's text origin: `translate(dx, dy)` 200ms `--ease-enter` while fading 1 to 0 over the last 100ms; the real text fades in 0 to 1 at 100ms for 100ms. Halo grows (4.1). Chips exit opacity 100ms because the box is no longer empty | | text appears at once; no clone |
| `Shift` click or `⌘Enter` on a focused chip | sends at once (5.1) | | |
| Icons | Iconsax linear; the sparkle on "Review 13 changes" becomes `task-square` (02 §7, PLAN 9.5) | | |

### 8.6 Typing presence of teammates (team threads)

Not bouncing dots (02 §7). A presence row sits under the last message, above the composer.

```
[face 20][face 20, -6px overlap]  Sachin is drafting the follow-up. Isha is reading the call notes.
```

| Moment | What moves | Values | Reduced motion |
|---|---|---|---|
| Appears | only after 300ms of activity, and once shown stays at least 400ms (no flicker, 08 decision 9 timing) | row opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter` | opacity 100ms |
| Face joins | face `scale(0.9) to 1` + opacity, 150ms `--ease-enter`; existing faces shift by FLIP `translateX` 150ms `--ease-standard` | | at once |
| Live signal | one 6px `--ai` dot at the row's start, opacity 0.4 to 1, 1200ms `--ease-breathe`, alternate: one loop for the whole row no matter how many teammates | | static dot |
| Label | names the object ("drafting the follow-up"), never "typing"; humans in the thread do say "Priya is typing" | label swap 3.3 | crossfade |
| More than 3 | "Sachin, Isha and 2 others are working" with 3 faces and a "+2" chip | | |
| Teammate posts | presence row out and message in at the same anchor | row opacity 0 100ms; message as 5.3 | at once |
| Handoff line ("Sachin handed this to Isha") | 2 faces with an arrow; arrow draws left to right 150ms `--ease-standard`; Isha's face `translateX(-8px) to 0` + opacity 200ms `--ease-enter` | | static line |

### 8.7 Background job finished: notification

A turn moves to `background` when the user leaves the chat while it runs, or presses "Run in background" (offered at 10s, 3.3).

| Where the user is when it finishes | What they get | Motion | Reduced motion |
|---|---|---|---|
| In that chat, pinned | nothing extra: the turn completes in place (3.2) | 3.2 | 3.2 |
| In that chat, scrolled up | new-message pill "Draft ready" (5.5) | 5.5 | 5.5 |
| Elsewhere in the app | sonner toast with the teammate face: "Sachin drafted 3 emails." [Open]. Needs-you result: "Sachin needs you: approve 3 emails." [Review], 8s, then it waits in Inbox. Failure: "Sachin stopped: Gmail did not answer." [Retry] | toast 200ms `--ease-enter` from below; exit 150ms | opacity |
| Sidebar Recents row | the row's static Tally completes (slash, green) or turns amber; a 6px unread dot appears | Tally per 3.2; dot `scale(0) to 1` 300ms `--ease-spring` | at once |
| Inbox count | number swaps (06: count badges never tween) | instant | instant |
| Ask pill | 4.12 | | |
| Tab hidden | `document.title` gains "(1) " prefix; favicon gets a 4px dot; no sound by default | | |
| Screen reader | one polite announcement: "Sachin drafted 3 emails. Open from Inbox." Not repeated by the toast region | | |

Never: a modal, a confetti burst, a bouncing badge, an animated count-up of the Inbox number.

---

## 9. Keyboard map for chat

Scopes follow PLAN 9.3 (`overlay > review > list > page > global`). Chat adds `composer`, `thread` and `turn`. Bare keys never fire in text fields, during IME composition, or on key repeat for writes. Every key below has a visible control and lands in `keymap.ts` and the `?` sheet.

### 9.1 Composer (focus in the textarea)

| Keys | Action |
|---|---|
| `Enter` | Send, or queue while a turn runs |
| `Shift Enter` | New line |
| `⌘Enter` / `Ctrl Enter` | Send, always (also inside a code fence) |
| `↑` in an empty composer | Edit your last message (reopens it in the composer; sending replaces it and reruns the turn) |
| `/` at the start | Slash commands (`/ask`, `/agent`, `/help`, `/clear`, ...) |
| `@` | Mention a company, person, teammate or file |
| `↑` `↓` in a list | Move the highlight |
| `Enter` or `Tab` in a list | Pick |
| `Backspace` on an empty line after a chip | Focus the last attachment chip; again removes it |
| `Esc` | Ladder, one step per press: close the open list or menu, stop dictation, stop the running turn. Never clears the text |

### 9.2 Thread (focus on the thread, not in a field)

| Keys | Action |
|---|---|
| `/` | Focus the composer (the chat page has no page search, so `/` goes to its primary input, matching PLAN 9.3) |
| `J` / `K` | Next / previous turn (focus ring on the turn, `data-ring="inset"`) |
| `Home` / `End` | First / latest turn |
| `⌘↓` / `Ctrl End` | Jump to latest (5.5) |
| `Esc` | Close the top layer only (hover card, menu); with nothing open, return focus to the composer |

### 9.3 Turn (a turn is focused)

| Keys | Action |
|---|---|
| `Enter` | Expand or collapse its steps |
| `C` | Copy the answer |
| `.` | Turn actions menu (Try again, Shorter, More detail, Good, Bad, Copy link) |
| `Tab` | Into its citations, chips and buttons, in reading order |
| `Enter` on a citation | Open the source; focus alone shows the hover card |

### 9.4 Decision card (`review` scope while a draft or CRM card has focus within)

| Keys | Action |
|---|---|
| `A` | Approve (Approve and send for drafts) |
| `R` | Reject |
| `E` | Edit |
| `X` on a CRM row | Tick or untick that change |
| `⌘Enter` in an edit field | Save the edit |
| `Esc` in an edit field | Cancel the edit (dirty guard per 08 §3.3) |
| `⌘Z` | Undo the last decision (global, up to 10 minutes, 08 §5.3) |

### 9.5 Global keys that touch chat

| Keys | Action |
|---|---|
| `⌘J` / `Ctrl J` | Toggle Ask Raya side panel (Windows fallback `Ctrl Shift Space`, PLAN 9.3 risk) |
| `⌘K` | Command palette; "Ask Raya: {query}" starts a chat |
| `?` | Shortcut sheet |

Not bound: a mic shortcut (every candidate collides with Chrome or types a character on macOS; open question 3), any `⌘⇧` letter (browser-owned).

---

## 10. Reduced motion, designed

Summary of the second design. `prefers-reduced-motion: reduce` and `html[data-motion="reduce"]` behave the same. `data-motion="off"` additionally zeroes the 100ms fades but keeps every state swap and label.

| Moment | Full motion | Reduced motion | What still tells the user |
|---|---|---|---|
| Send | 200ms flight + lift | 100ms opacity in place | bubble present at frame 0 |
| Working | Tally slot breathes, bead breathes and travels | static ghost stroke; static bead jumps | label + mono count "2 of 4" + clock every 5s |
| Step done | check draws, label flips | icon and label swap | tense change in words |
| Streaming | per-frame chunk fade | per-clause flush, no fade | text still streams |
| Cards | rise + crossfade | 100ms opacity | slots show where content will go |
| Decisions | collapse + spring check + ring | instant swap, mono seconds | decided text + Undo |
| Voice | 5 live bars | 1 level bar, 3 opacity steps | "Listening" + timer |
| Presence | breathing dot | static dot | "Sachin is drafting the follow-up" |
| Notifications | toast slide, dot spring | opacity | the same words |

---

## 11. Performance contract

| Rule | How it is held |
|---|---|
| Animate only `transform` and `opacity` | Exceptions, each named: `grid-template-rows` (row open and collapse), `stroke-dashoffset` (16px Tally and check paths), `color`, `background-color`, `border-color`. No `filter`, no `backdrop-filter`, no `box-shadow` transitions, no `width` or `height` |
| One layer per moving group | the thread lift moves one wrapper, not every message; `will-change: transform` is set at animation start and removed on `transitionend` / `animationend` |
| One infinite animation per live turn | the `.is-live` class (3.2); one more for the presence row; paused off screen and in hidden tabs |
| Stream writes once per frame | the rAF drain (5.4); no React state per token; spans merged on done |
| No layout reads after writes in the same frame | FLIP reads happen before the commit (`from` rects), writes after; `ResizeObserver` keeps node offsets and halo scale so nothing is measured mid-animation |
| Long threads | turns more than 3 viewports above use `content-visibility: auto` with `contain-intrinsic-size: auto 240px`; scroll pinning is explicit (5.5), so this does not fight anchoring |
| Budgets (CI with a 4x CPU throttle trace) | user bubble in the DOM within 16ms of keydown; turn label visible by 100ms; no long task over 50ms during streaming; zero layout shift inside the turn above the streaming line (CLS contribution under 0.01) |

---

## 12. Tests that keep this honest (to add under `tests/` when building)

| Test | Asserts |
|---|---|
| `chat-motion-tokens` | every `transition` and `animation` in chat CSS references a `--duration-*` or the 3 allow-listed chat tokens; no value over 300ms outside the allow list |
| `chat-one-loop` | during a scripted run, each turn has at most 1 animation with infinite iterations; none on an element whose `data-state` is `done`, `stopped`, `failed` or `needs_you` |
| `chat-latency` | bubble node present within 16ms of `Enter`; header label text present by 100ms; label never equals "Thinking", "Working" or "Loading" after 300ms |
| `chat-pinned-scroll` | scrolled up by 300px during streaming, `scrollTop` is unchanged after 2s and the new-message pill shows |
| `chat-not-approvable` | Approve is `aria-disabled` with "Still writing" while the card streams |
| `chat-stop` | `Esc` during streaming stops within 1 frame; no write events after stop; partial text kept |
| `chat-reduced-motion` | snapshot per phase under `prefers-reduced-motion`: every state present, zero transforms in computed styles of animating elements |
| `chat-keymap` | every row of section 9 resolves in its scope; `A` and `R` do nothing outside a focused decision card |

---

## 13. Open questions

1. **Inherited from 02:** amend PLAN P4 and 06 §4.9 to allow the Tally loop and the chunk fade (02 open question 1), and confirm Tally plus Rail (02 open question 2). This file assumes yes to both.
2. **Done step colour.** This file makes done steps neutral ink and keeps green for the finished mark only, departing from 02 §6 B ("node fills green"). Reason: 6 green checks per run make green mean "noise". Confirm.
3. **Mic shortcut.** None proposed; candidates clash with Chrome or type characters on macOS. Accept no shortcut, or pick one to verify across browsers?
4. **Queue versus interrupt.** Sending during a run queues by default with "Send now" to interrupt. Some products interrupt by default. Confirm queue.
5. **Approve during the 10s window.** The ring sits on the card and on the toast. If both feel like too much in a batch of 9, keep the ring on the toast only and show mono seconds on the card rows.
6. **`↑` to edit the last message** reruns the turn and replaces its answer (the old one stays reachable through the "2 of 2" switcher). Confirm that edit is allowed after approvals in that turn were already decided; this file assumes edit is blocked once any card in the turn was approved, with the tooltip "Already acted on. Send a new message."
