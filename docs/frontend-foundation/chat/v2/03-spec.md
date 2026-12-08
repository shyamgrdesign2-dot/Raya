# 03. Chat v2 design spec

[Current chat architecture](10-card-architecture.md) governs the generated card chrome, five-column field tables, composer controls, welcome and gallery.

Owner: chat v2. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: decisive spec for the chat v2 build and critique. Nothing under `src/`, `tests/` or config was touched.

Companion files, all in this folder:

- `05-tonal-matrix.md`: every chat component in every state, with tokens, light and dark values, contrast and rationale (52 components, 430 states, 0 failures). Section 9 here summarises its rules.
- `07-composer.md`: the composer in depth, with a wireframe for every state. Section 10 here summarises it.
- Inputs: `01-reference.md`, `02-card-shell-reference.md`, `06-composer-reference.md`, `08-reference-library.md`, `09-surfaces.md`, `../03-states.md` (its state list is the coverage checklist, section 13), `build/USER-RULES.md` (27 binding rules), `color/PALETTE.md` and `color/palette.css` (used verbatim as they stand at 14:52 on 7 Dec: Raya v3, which keeps the approved Jamun v2 green, AI gradient and semantic ramps and moves neutrals to cool slate; every value in this spec resolves through token names, so a palette change is a value swap and the contrast script re-checks it), the v1 screenshots 14 to 18.

How references are cited: **ref 1.1** is entry 1.1 of `08-reference-library.md` (here: "Claude.ai: the brand mark is the loader"). **01 §1.11** is a section of `01-reference.md`. **03 T9** is a state in `../03-states.md`. **rule 18** is `build/USER-RULES.md`. Every motion and visual decision below names at least one; section 11 lists them all.

House rules applied to every string: no em dashes, sentence case, terse copy, digits for numbers, numbers and kbd in Geist Mono, UI in Manrope, GPU-only motion (transform, opacity), a reduced-motion alternative for every animation, Iconsax-style linear icons (solid when selected or informative on a tile, rule 2 and 12).

---

## 0. Decisions in one screen

1. **The tally is gone.** Chat adopts the signature Raya loader. The orbit plays during work, holds during waiting and settles once when complete.
2. **One line per turn header.** Live: mark, a present-tense status with its object, a mono clock. Done: mark, a past-tense outcome, the duration, and a quiet tonal chevron chip: "Updated Northstar Bio · 5.7s". Thinking time lives inside the expanded detail as step 0, never on its own line (feedback 5; ref 3.5, 01 §1.11).
3. **Work detail is a step rail with six designed node states** (pending, running, done, failed, skipped, waiting on you) plus waiting on time and stopped, tonal discs not bare ticks, connectors that fill as steps finish. Visible while live, folded into the header line on completion (ref 2.1, 2.2, 2.4).
4. **Cards are a system.** One CardShell (stroke, header, body, footer) renders a typed JSON card made from 14 body blocks. The agent sends data, never layout (ref 4.1 A2UI, ref 4.3, 01 §3.2). Stroke by variant: AI gradient while Raya proposes, neutral once yours, warning or error framing for attention and failure (ref 4.4 Carbon).
5. **CTAs have one ladder** (rule 1): solid brand for the single primary of a region (Send), tonal brand for commit inside a card (Apply, Approve), outline neutral for secondary, action-blue link for navigation, tonal error for Reject, AI gradient for AI actions. Every one has an edge or fill at 3:1 and a label at 4.5:1, in both modes.
6. **Undo is a real button** with a draining ring, a mono countdown, Cmd Z, and a countdown that pauses on hover or focus (feedback 3; ref 5.3 Sonner).
7. **Tags and chips are colour coded by family**: provenance in the quiet card footer with its own source disclosure, status in semantic soft tones with a glyph, scope in action blue, citations by source type. Static tags never react; clickable chips always carry an edge (01 principle 7).
8. **Citations are source objects**: a tonal number in the reply with a hover excerpt, a source document view and a per-turn numbered list (feedback 6; ref 6.1, 6.2, 6.4).
9. **Message actions have real feedback** (rule 9): like and dislike fill to solid with a pop and are exclusive; copy morphs to a check with "Copied"; retry shows in progress and done, then a full-size version stepper.
10. **The composer never locks.** While Raya works it stays enabled: Send becomes Stop when the box is empty; with text, Enter steers during planning and running and queues during streaming ("Sends next"). Mode is a segmented control (Agent | Ask only); the teammate is a separate picker with face, name and role; attach is a paperclip-led menu; voice is a full recording bar with live waveform, pause, cancel, done and a Dictate | Talk switch (`07-composer.md`).
11. **A disciplined tonal system** (`05-tonal-matrix.md`): 7 hues with one meaning each, 8 to 12 roles per hue tuned separately for light and dark, all pointing at `palette.css`. Tone identifies state and intent.
12. **Same components at every width.** Cards and turns respond to their container (compact, regular, wide), not the viewport, across the side panel, the thread page, the agent page and the Home hero (09 §12).

---

## 1. Turn anatomy

### 1.1 Layout and rhythm

```
 thread column: 720 max on a page, panel width minus 32 in the side panel

                                          ┌──────────────────────────────────┐
                                          │ Maya says Northstar needs until  │   user message
                                          │ January. Update the deal.        │   (right, max 80%)
                                          └──────────────────────────────────┘
                                                                  Edit  Copy      on hover only
  32
  [▣] Updated Northstar Bio · 5.7s (⌄)                                           turn header, ONE line
  12
  Maya Reeves wrote on Dec 3 that procurement needs until Jan 7 [✉︎ Maya, Dec 3]  prose, no container
  and the Dec 5 review moved the deal to negotiation [◷ Pilot review].           citations inline
  12
  ╭─ card ───────────────────────────────────────────────────────────────╮       card at the 28px indent
  │ ...                                                                    │
  ╰────────────────────────────────────────────────────────────────────────╯
  8
  [✉︎ ◷ ▦  3 sources]   ⧉  ♡  ♡̸  ↻          just now                          turn footer: sources stack, actions
  8
  [✦ Draft a note to Maya]  [✦ Show the deal]  [✦ What else changed?]            follow-ups (latest turn only)
```

(The glyphs in these wireframes are placeholders for Iconsax icons; no emoji ships.)

| Token | Value | Why |
|---|---|---|
| Turn gap (between a user message and the next) | 32 | Large gap between turns, medium inside, small inside a block (01 §1.12) |
| Block gap inside a turn | 12 | Header to prose, prose to card |
| Footer and follow-up gap | 8 | |
| Agent indent | 28 (mark 20 + gap 8) | Prose and cards align with the header text, not the mark (02 §6, R13) |
| Reading width | 720 page, container width in the panel | 65 to 75 characters (01 §1.6) |
| Prose | Manrope 15/24 page, 14/22 panel, `--foreground` | |
| Process and meta | 13/20, `--muted-foreground` | One step down so the eye drops to the answer (01 §1.12) |
| Numbers, durations, counts, kbd | Geist Mono, tabular | |

### 1.2 User message

| Part | Spec |
|---|---|
| Bubble | Right aligned, max 80% of the column (compact tier: 88%), padding 10 / 14, radius 16 with a 6px corner at bottom right, fill `--tone-neutral-soft` (#F1F1F5 / var(--muted)), no border, text 14/22 or 15/24 `--foreground` (8.39:1 / 10.3:1) |
| Above the bubble | Attachment chips (K9) and a scope stamp when the scope changed ("About Northstar Bio", 12/16 muted, 09 §0.6) |
| Inside | Mention tokens tinted by type (record in the brand tint, teammate in the AI tint, 07 §6); a quoted selection as a neutral quote chip |
| Below, on hover or focus | Time (mono, muted), Edit, Copy as 28px ghost icon buttons (rule 15) |
| Tags under the bubble | "Sends next" (queued, 03 T1), "Added to this run" (steer, AI status chip), "Ask only" (neutral), "Not sent. Retry" (error-fg link) |
| Queued look | No fill, 1px dashed `--tone-neutral-edge`; turns solid and filled when it starts sending (150ms crossfade, 03 §7) |
| Edit | Up arrow on an empty composer, or Edit: the bubble becomes an input on `--card` with a control-line border, Cancel (link) and Save (tonal brand). Saving forks: the old turn stays as "Version 1 of 2" (01 §1.9) |
| Motion | Enters with opacity 0 to 1 and translateY 4px to 0, 150ms `--ease-enter`, same frame as Enter (03 T0, 01 §1.1). Reduced: 100ms fade |

### 1.3 The agent turn header: one line

```
 LIVE      [▣◌] Reading the Northstar deal                              4s
            │    └ status: present tense verb + object (13/20 500 ink)   └ clock, mono, muted, from 2s
            └ BrandMark 20 with the AI ring; the spark moves

 TEAMMATE  [◕·] Sachin · Reading 18 email threads                       6s
            └ face 20 with a 10px BrandMark badge whose spark moves

 DONE      [▣] Updated Northstar Bio · 5.7s (⌄)
            │   └ outcome: past tense verb + object   │      └ 20px tonal chevron chip
            └ static mark, ring faded                └ duration, mono
```

Grammar:

- **Live status** = present-tense verb + object, 2 to 6 words: "Reading the Northstar deal", "Checking 3 renewals", "Drafting a note to Maya", "Updating 2 fields". Never a bare gerund ("Thinking", "Analysing") after 300ms (03 §3), never playful (01 §1.3).
- **Outcome** = past-tense verb + object, taken from `final.summary` (5 words or fewer) or derived: a write ("Updated Northstar Bio"), a draft ("Drafted a note to Maya"), an answer with no action ("Answered"), several outcomes ("Updated Northstar Bio and 1 more").
- **Duration** = total wall time of the turn, thinking included: "0.9s", "5.7s" under 10s, "42s", "1m 12s", "2h 03m". Hover or focus on the duration shows a tooltip with the absolute time and the split: "12:41 · Thought 0.9s · 3 steps" (01 §2.5 Codex wants a timestamp for long runs).
- **One line, always.** On a narrow panel the outcome truncates with an ellipsis before the duration; the duration and chip never wrap.

The whole line is one button (`aria-expanded`, `aria-controls` the detail). The visible affordance is the chevron chip: 20px, radius 6, `--tone-neutral-soft` fill, 12px linear chevron in `--muted-foreground` (6.62:1 / 8.52:1), rotating 180deg on expand (transform, 150ms `--ease-standard`; reduced: instant). It replaces v1's "Show work" link (feedback round 2). Hover tints the line `--tone-neutral-subtle` and darkens the chip one step (05 M2, M4).

### 1.4 What the header shows in each state (03 coverage)

| 03 state | Mark | Line text (example) | Right side | Detail | Live region |
|---|---|---|---|---|---|
| T0 Sending | appears in the same frame, ring on, `thinking` | local intent: "Looking at Northstar Bio" (03 T2) | none | none | none |
| T1 Queued | none (no turn yet) | under the bubble: "Sends next" | | | none |
| T2 Connecting | `thinking` | local intent; 3s "Still connecting"; 8s "Raya is slow to respond." with Keep waiting and Try again | clock from 2s | none | none |
| T3 Thinking | `thinking` | the thought summary if the server sends one ("Checking who replied last"), else the intent label | clock | live step 0 row "Thinking" with one summary line, 3s minimum dwell (01 §1.4) | polite, max 1 per 2s |
| T4 Planning | one-shot `step` rotate | "Planned 3 steps" for 250ms, then the first step | clock | rail appears, all rows pending | |
| T5 Running | `reading` for read and search tools, `writing` for write tools; `step` rotate on each step change | the running step; 2 or more in parallel: "Running 2 steps" | clock, mono count "12 of 30" when known | rail live | "Read the Northstar deal" per step |
| T6 Waiting (rate, external) | spark paused at rest, ring stays | "HubSpot is busy. Retrying in 12s" | countdown, mono | node waiting on time | "Waiting on HubSpot" |
| T6 Waiting (auth, credits) | amber dot | "Gmail needs you to sign in again." in warning-fg | Reconnect (tonal brand, sm) | node waiting on you | "Waiting for you" |
| T7 Streaming | `writing` | status steps back to muted: "Writing" + clock only; the words are the progress (01 §1.3) | clock | rail compacts to the last 2 rows | none per word |
| T8 Rendering card | `writing` | "Drafting a note to Maya" | clock | the card's own step running | |
| T9 Awaiting you | amber dot; spark stops only if nothing else runs | "Waiting on you" in warning-fg, or the running step if other work continues (03 decision 8) | "1 waiting" pill above the composer if off screen | node waiting on you | "Waiting for your approval" |
| T10 Decided | unchanged; resumes if blocked steps continue | resumes the live status | | node done | "Approved. 2 waiting." |
| T11 Settled | `done` settle, ring fades | "Updated Northstar Bio · 5.7s" | chevron chip | folds into the line, collapsed | "Raya answered. 3 steps." |
| T12 Partial | `done` with amber dot | "Updated Northstar Bio · 3 of 4 done · 6.1s" | chevron chip | failed node stays red; partial notice in the body | polite |
| T13 Error | error dot, ring fades | the reason: "Gmail didn't answer. Nothing was sent." in error-fg | Try again (outline sm) | failed node | assertive, once |
| T14 Stopped | stops in 1 frame, ring to neutral | "Stopped after 2 of 3 steps" in muted | Resume (link) | running node becomes stopped | "Stopped. Nothing was sent." |
| T15 Offline | frozen, ring to neutral | "Paused while offline" plus "last update 14s ago" | clock keeps counting | unchanged | polite |
| T16 Resumed | whatever the real phase needs, no replay | as live; or "Finished while you were away · 1m 12s" | | painted from the store | none on hydrate |
| T17 Background | the turn compacts into a job card (section 3.8) whose header holds the live mark | "Find 40 fintech CFOs · 12 of 40" | Open, Stop | job card steps | polite on completion |

Anti-flicker (03 §3): a phase under 150ms is never drawn; a status holds at least 600ms before the next swap; the clock appears at 2s.

### 1.5 Body order inside a turn

1. Turn header (one line).
2. Work detail: live rows while working; collapsed into the header after settle.
3. Prose with inline citations (if any). Text answers never get a card (02 K7).
4. Cards (0 to n), each preceded by at most one line of prose that says why it exists (02 §6).
5. Turn footer contains message actions. Generated cards own their source disclosure. Text-only turns can show a sources action.
6. Follow-up suggestions (latest settled turn only).

---

## 2. Working and thinking

### 2.1 The mark

Use the signature loader from [the loader workshop](../../loader/02-decision.md). The conversation header uses the 20px orbital mark, working steps use its 16px glint and loading buttons use the 12px variant. The application brand lockup stays static. On-fill marks inherit the control's foreground.

### 2.2 Mark states and keyframes

The live turn uses the 1.4s gather, orbit, land and settle loop. Connecting, thinking, reading, planning, streaming and composing keep the same working mark while the status line names the current action. Successful completion shows the final settle. Waiting, error, paused and stopped keep a static spark and a visible label. The shared stylesheet handles the reduced motion form. Chat never draws its own animated ring or uses audio levels to indicate work.

The browser prototype uses `window.RayaLoader.createRayaLoader({ state, size })`. The app uses the matching React component after the chat build enters the app. See [loader usage](../../loader/README.md) for the state contract.

### 2.3 The status line

- **Text**: 13/20, weight 500, `--foreground` while live (9.45:1 / 12.7:1); steps back to `--muted-foreground` while streaming (01 §1.3: the words are the progress). No shimmer, no gradient text, no ellipsis animation (PLAN 2.1).
- **Rolling**: a new status replaces the old with out opacity 1 to 0 and translateY 0 to -4px (100ms `--ease-exit`), then in opacity 0 to 1 and translateY 4px to 0 (150ms `--ease-enter`). Minimum hold 600ms; statuses arriving faster queue and the newest wins (ref 1 status line hold). Reduced motion: crossfade only.
- **Tense flip** at step completion: "Reading 4 deals" to "Read 4 deals" by the same crossfade (ref 2.4 Linear).
- **Counts** in Geist Mono tabular, swapping digits without counting up (ref 2 result count): "Read 12 of 30 accounts" (ref 2.7 Perplexity).
- **Clock**: Geist Mono 12/16 muted, right of the status, from 2s (03 §3). Format "4s", "1m 12s".
- **Stall ladder** (ref 11 stall, ref 2.6 Cursor's frozen spinner): 8s without an event, the line names the last object: "Still waiting on Gmail · last: Reading Acme deal"; 30s, a neutral notice adds Keep waiting and Stop; 10s at any time, "Run in background" (link, 03 §3).
- **Live region**: one polite region per turn, at most one announcement per step and per 2s, never per word (03 §8).

### 2.4 The work detail (steps)

While live, the rail shows under the header with at most 3 visible rows: the last finished step, the running step, the next step; earlier ones fold into a row "2 earlier steps" (ref 2 "more than 5 steps"). On settle, the rail folds into the header line and stays one click away (ref 3.5 AI Elements Reasoning auto-close; ref 2.7 Perplexity keeps steps after the answer). If the person opened it while live, it stays open after settle (never collapse what they asked to see, 03 decision 9).

Expanded, the detail holds, in order:

1. **Step 0, thinking**: "Thought for 0.9s" as a row, and under it the summary in 13/20 muted with a hairline left rule, labelled "Summary of Raya's reasoning" (01 §1.4, 01 principle 4). Collapsed by default inside the detail when longer than 3 lines.
2. **Steps**: one row per step, icon by kind on the node, label (past tense when done), source chips, per-step duration in mono at the right.
3. **Tool sub-rows** under a parallel step: app glyph, "Gmail · 18 threads", status glyph (03 T5).
4. **Expanding a row** (when it has inputs or outputs) shows the query and the results list in a nested well on `--tone-neutral-subtle` (ref 2.2 AI Elements Tool, inputs and outputs one click away).

### 2.5 The step indicator system

Rail geometry: node slot 20 wide, 2px connector centred in it, rows 28 tall (label 13/20), 8px between node and label, sub-rows indented to the label.

| Node state | Shape | Fill / ring / glyph (tokens) | Label | Words |
|---|---|---|---|---|
| Pending | 8px hollow circle | 1px `--tone-neutral-edge` ring (4.84:1 / 7.03:1) | imperative, muted: "Draft a nudge" | |
| Running | 16px disc | `--tone-ai-subtle` fill, 1px `--tone-ai-solid` ring (5.49:1 / 6.50:1 on the fill), 6px `--tone-ai-solid` core. Static: the one loop is the mark | present tense, ink 500, mono count | |
| Done | 16px disc | `--tone-success-soft`, 9px bold tick in `--tone-success-fg` (4.84:1 / 8.69:1) | past tense, muted | duration in mono |
| Failed | 16px disc | `--tone-error-soft`, 8px bold cross in `--tone-error-fg` (4.90:1 / 7.60:1) | ink, reason after it in error-fg | "Retry this step" link |
| Skipped | 16px circle | dashed 1px `--tone-neutral-edge`, 8px skip arrow in muted | muted | "Skipped" |
| Waiting on you | 16px disc | `--tone-warning-soft`, 10px solid user glyph in `--tone-warning-fg` (6.37:1 / 8.50:1) | ink | "Needs you" in warning-fg, plus Reconnect or Review |
| Waiting on time | 16px disc | `--tone-neutral-soft`, 10px clock in muted | muted | mono countdown "12s" |
| Stopped | 16px disc | `--tone-neutral-soft`, 6px rounded square in `--tone-neutral-solid` | muted | "Stopped" |

Connectors: future segments `--tone-neutral-line`; the segment into the running node `--tone-ai-line`; segments above finished nodes `--tone-success-line`. All decorative: state is always the node shape, glyph and word (rule 8 in 05).

Transitions (ref 2 steps table, transform and opacity only):

| Change | Motion | Reduced |
|---|---|---|
| New row | opacity 0 to 1, translateY 4px to 0, 150ms `--ease-enter`, no stagger | opacity only |
| Pending to running | ring grows: node `scale(0.5)` to 1 with the fill fading in, 150ms `--ease-spring`; connector into it crossfades to ai-line 150ms | instant swap |
| Running to done | core and ring fade out 100ms; success disc fades in; tick `scale(0.6)` to 1, 200ms `--ease-spring`; label tense crossfade 150ms; the connector below fills success-line by `scaleY(0)` to 1 from the top, 200ms `--ease-standard` | crossfade |
| Running to failed | cross `scale(0.8)` to 1, 200ms `--ease-spring`, no shake | instant |
| Any to waiting on you | disc crossfade 150ms; glyph `scale(0.6)` to 1, 200ms spring | instant |
| Running to stopped | 1 frame swap (03 T14: halts within 16ms) | same |
| Count tick | new digit translateY 3px to 0, 100ms `--ease-enter` | instant |
| Rail folds at settle | rows opacity out 100ms, height snaps, content below FLIPs translateY 200ms `--ease-standard` | instant |

Source chips inside a step are the citation chips of section 6 at their small size (20 tall), so a source looks the same in the trace, in prose and in the sources footer.

### 2.6 Streaming text

- Network chunks buffer and flush once per frame at a steady pace; when more than 600ms behind, the buffer drains faster (ref 3.2 Attio, ref 3.6 LibreChat).
- Each word fades in at final colour: opacity 0 to 1, 150ms, no stagger, no blur, no caret (ref 3.1 Streamdown, 01 §1.6). Reduced motion keeps the fade (it is not movement) at 100ms per sentence.
- Markdown renders only once valid: bold, links and code only when closed; list items whole; tables row by row; code blocks reserve their final frame on the first token (ref 3.4 Ant Design X).
- Citation chips arrive with the sentence they support: opacity and `scale(0.9)` to 1, 150ms `--ease-spring` (ref 6 patterns).
- Scroll follows only within 60px of the bottom; scrolling up shows "Jump to latest" with a mono count of new lines (ref 3 scroll follow, 05 M33).
- Nothing above the reading line moves while the person reads (03 decision 9).

### 2.7 Stop

- Send becomes Stop in place the frame a turn goes live: an ink disc (`--tone-neutral-fill`, glyph 17.0:1 light, 16.6:1 dark) with a rounded square (01 §1.1, 05 K7). Esc stops when no menu, recording or dialog is open.
- On stop, in 1 frame: loops halt, the running node becomes stopped, the ring goes neutral. Partial text and partial cards stay, with "Stopped here" and "Not saved" tags (03 T14).
- The header becomes "Stopped after 2 of 3 steps", and a neutral notice says the honest outcome: "Nothing was sent or saved." or "1 change was already saved." with Undo (ref 11.6 Linear stop). Resume (tonal brand) and Edit request (link).

### 2.8 Completion choreography (T11)

```
 ms        0        100       200       300       400
 rows      |== out ==|                                       rail rows fade, height snaps at 100
 below           |====== FLIP translateY ======|             content under the rail slides up (200ms)
 status    |out|=== receipt in ===|                          "Reading..." to "Updated Northstar Bio · 5.7s"
 mark      |=== settle 1.12 to 1 ===|                         spark-settle 200ms spring
 ring      |=== opacity 1 to 0 ====|
 chip                |== chevron chip in ==|                  opacity 150ms
 actions                       |hold 120|== in 150 ==|       copy, like, dislike, retry
 follow-ups                              |== in, 30ms stagger, max 3 ==|
```

Reduced motion: every swap instant, the actions row and follow-ups appear together. Sources: ref 3 streaming and completion table, ref 1 thinking receipt, 01 §1.11.

### 2.9 Wireframes

**Working turn** (T5, panel width, light):

```
  [▣◌] Checking the Northstar deal in HubSpot                     4s
   │
   ●  Read 2 emails from Maya Reeves   [✉︎ Maya, Dec 3] [✉︎ Maya, Dec 5]   1.2s
   │
   ◉  Checking the Northstar deal      [▦ HubSpot]           1 of 1
   ┆
   ○  Prepare field changes

  legend: ▣◌ BrandMark with the AI ring, spark orbiting (reading)
          ● done disc (emerald tonal, tick)   ◉ running disc (AI tonal, static core)
          ○ pending ring   │ success-line   ┆ neutral-line
```

**Completed turn, collapsed** (T11):

```
  [▣] Updated Northstar Bio · 5.7s (⌄)

  Maya Reeves wrote on Dec 3 that procurement needs until Jan 7 [✉︎ Maya, Dec 3]. The
  Dec 5 review moved the deal into negotiation [◷ Pilot review]. I prepared 2 changes;
  the amount stays until the order form lands.

  ╭ field-change card (section 3.10) ╮
  ...
  [✉︎◷▦ 3 sources]  ⧉  ♡  ♡̸  ↻                                       just now
  [✦ Draft a note to Maya]  [✦ Show the deal]
```

**Completed turn, expanded** (chip rotated, detail open):

```
  [▣] Updated Northstar Bio · 5.7s (⌃)
   ┊  Thought for 0.9s
   ┊  │ Summary of Raya's reasoning: Maya's email sets the date, the review
   ┊  │ moved the stage, the amount waits for the order form.
   ●  Read 2 emails from Maya Reeves   [✉︎ Maya, Dec 3] [✉︎ Maya, Dec 5]   1.2s
   │
   ●  Checked the Northstar deal       [▦ HubSpot · Northstar Bio]        0.8s
   │
   ●  Prepared 2 field changes                                          0.4s
   │
   ◍  Waiting on you · Review the changes                        Review ›   (only while T9)

  Maya Reeves wrote on Dec 3 ...
```


---

## 3. The generated card system

### 3.1 Principles

1. **Catalog, not layout.** An agent emits a typed card: a header, a list of body blocks from a fixed kit, a footer, and its sources. The client renders it with Raya's own components. No HTML, no styles, no free layout from the model (ref 4.1 A2UI, ref 4.5 Google generative UI caution, 01 §3.6).
2. **One shell, three zones.** Header, body, footer, always in that order, always the same chrome. Only the body differs per card (02 K1, ref 4 card system).
3. **Final size first.** A card renders at its final size on `card.open` with real labels and empty value slots, then fills field by field (ref 4.7 Attio, 03 T8). The footer appears when the card is complete; a partial card is never approvable (03 decision 7).
4. **Stroke means authorship.** The AI gradient stroke means "Raya made this and it is not yours yet". Approve or edit, and it settles to the neutral stroke (ref 4.4 Carbon AI presence).
5. **Text answers get no card** (02 K7). A card exists only for an object you can act on or open: a record, a draft, a list, a change, a job (01 §1.8 threshold rule).
6. **Update in place.** Steering ("make it shorter") patches the same card, never re-posts it (ref 4.1, 01 §3.4).

### 3.2 Shell, blocks and lifecycle

The complete contract is in [Chat card architecture](10-card-architecture.md). One renderer supplies the fixed header and footer. It accepts an approved library of blocks and source IDs from the turn. Thread and gallery use the same renderer.

```
╭─────────────────────────────────────────────────────────────────╮
│ [tile] Northstar Bio pilot [Review]                     [⋮] [⌃] │
│        Deal │ HubSpot                                           │
├─────────────────────────────────────────────────────────────────┤
│ Include   Field         Current       Proposed          Source  │
│ [x]       Close date    24 Dec 2026   7 Jan 2027        [Mail]   │
│ [x]       Stage         Proposal      Negotiation      [Call]   │
│ [ ]       Amount        $120k         $140k            [Deal]    │
├─────────────────────────────────────────────────────────────────┤
│ 2 of 3 fields                                        [Not now] │
│ Sachin suggested this, from 3 sources                 [Apply [2]]│
╰─────────────────────────────────────────────────────────────────╯
```

A shared neutral 1px edge fades at the side midpoints. Use a plain card surface with a faint corner wash within the header, a 36px unstroked tonal tile with a solid 20px icon, and 32px tonal controls. Put the categorical state tag immediately after the title. Secondary facts occupy a quiet line with thin rules. The footer uses a hairline divider. The compact layout moves footer actions below the meta when needed and abbreviates values and source icons in the same five table columns.

| State | Body | Footer |
|---|---|---|
| Composing | Hold the structure while values arrive. Use the shared micro loader for an active field. | Show progress copy. |
| Pending | Render the proposed fields on one horizontal row per field. Old strike and AI tint distinguish the change. | Selected count and one provenance/source entry, then up to two actions. The primary can carry a nested count tag. |
| Applying | Keep accepted rows and their alignment. | Swap the primary mark for the shared loading state. |
| Applied | Stable content and the neutral wash. | Applied status, Undo with a nested countdown and its own glyph, plus a secondary record action with a trailing arrow where applicable. |
| Edited | Hold the current value and edited proposal. | Edited by you and the next action. |
| Partial or failed | Keep readable information and show a short semantic message. | Explain what needs attention and offer a scoped retry. |

### 3.3 Family map

| Family | Main blocks | Typical primary |
|---|---|---|
| Field change | Five-column field table | Apply selected |
| Email draft | Recipient and draft text | Approve and send |
| Approval batch | Field table by record | Approve changes |
| Record summary | Key numbers, risk flags, compact timeline | Open record |
| Meeting prep | Key-value, evidence, checklist | Open meeting |
| Record list | Record rows | View all |
| Table answer | Comparable rows and plain rules | Open as list |
| Pipeline metric | Header number, simple trend line, endpoints | Open report |
| Research result | Key-value and evidence quote | Save to record |
| Plan | Steps and cost banner | Start search |
| Job progress | Progress steps | Open results |
| Question | Choices | Select a response |
| Connector needed | Reconnection banner | Reconnect |
| Failed result | Empty or partial content | Retry this card |

### 3.4 Card payload

```json
{
  "id": "card_7f2",
  "family": "field_change",
  "variant": "ai",
  "state": "awaiting",
  "authorId": "sachin",
  "recordId": "northstar-pilot",
  "blocks": [
    {"kind": "diff", "rows": [
      {"field": "closeDate", "current": "2026-12-24", "proposed": "2027-01-07", "sourceId": "maya-email", "selected": true}
    ]}
  ],
  "sources": ["maya-email", "pilot-review", "northstar-crm"]
}
```

Apply by the stable card ID and selected fields. Unknown block kinds use the fallback block and a retry where available. The client formats source labels, dates, currency and permissions. Authors and source counts appear in the same footer item. An email's revision chips sit outside its shell.

## 4. CTA colour system

### 4.1 The ladder

One Button with 5 variants x 6 themes x 3 sizes (rule 1). In chat, only these combinations are used:

| Level | Variant and theme | Where in chat | Light (rest) | Dark (rest) | Label | Boundary or fill |
|---|---|---|---|---|---|---|
| Solid primary | solid, primary | Send, the recording bar's Done, dialog confirms. One per region | fill `--primary` #097028, text #FFFFFF | fill `--green-600` #098630, text #FFFFFF | 6.25 / 4.70 | fill 6.25 / 3.43 |
| Tonal primary | tonal, primary | card commits: Apply, Approve, Approve and send, Resume, Reconnect | fill `--brand-soft` #E7FCED, 1px `--brand-solid` #098630, text `--brand-fg` #097028, solid icon | fill #142C1A, 1px #458450, text #95E3A8 | 5.82 / 9.84 | edge 4.70 / 3.58 |
| Secondary | outline, neutral | Edit, Open record (as a button), Retry this card, Try again | transparent, 1px `--control-line` #717179, text `--foreground` #454551 | transparent, 1px #A3A4AE, text var(--foreground) | 9.45 / 11.8 | edge 4.84 / 6.51 |
| Tertiary | link, action | Open record ›, View all 12 ›, Discard (always underlined), Not now | text `--info-soft-foreground` #3C3BB5, underline 1px at 3px offset (always for destructive-adjacent, on hover otherwise) | #BBC3F8 | 8.45 / 10.0 | n/a (text link) |
| Destructive | tonal, error (cards); solid, error (confirm dialogs only) | Reject, Remove, Delete chat | tonal: `--destructive-soft` #FFF1F2, 1px #E11D48, text #C8102E. Solid: #C8102E, text #FFFFFF | tonal: #3F191C, 1px #E11D48, text #FCABAF. Solid: #AF283D + 1px #E11D48 edge, text var(--primary-foreground) | 5.36 / 8.47; solid 5.88 / 5.77 | edge 4.70 / 3.43 |
| AI action | tonal, ai | Draft with Raya, Ask why, Retry with fewer, refine chips | fill `--ai-gradient-fill`, 1px `--ai-gradient`, text `--ai-fg` #823182, ai-mark | fill dark gradient fill, 1px dark gradient, text #EEB7E8 | 6.89 / 8.78 (worst stop) | edge 4.92 / 6.82 (worst stop) |
| AI solid | solid, ai | AI-scoped confirm only: "Apply 3 suggestions" | fill `--ai-fill` #992594, 1px gradient, text #FFFFFF | #85398C, 1px gradient, text var(--primary-foreground) | 6.89 / 6.23 | edge 4.92 / 6.82 |
| Ghost icon | ghost, neutral | message actions, card header controls, row actions | icon `--muted-foreground` #545460, hover fill `--tone-neutral-soft` #F1F1F5 | icon #C8C8D0, hover var(--muted) | icon 7.46 / 10.5 | hover fill decorative; icon carries it |

Why tonal, not solid, inside cards: the card is already framed and tinted; a solid green inside it shouts and competes with Send (rule 1 "a primary inside a card where solid would shout", 02 R6). Tonal primary still reads as the primary because it is the only green control in the footer, has the solid icon and the kbd chip.

### 4.2 Sizes

| Size | Height | Radius | Padding x | Icon | Label | Kbd chip | Used for |
|---|---|---|---|---|---|---|---|
| sm | 28 | 6 | 10 | 14 | 12/600 | 16 tall, mono 10 | inline row actions, notice actions |
| md | 32 | 8 | 12 | 16 | 13/600 | 18 tall, mono 11 | card footers, Undo, composer controls |
| lg | 40 | 8 | 16 | 18 | 14/600 | 20 tall, mono 12 | Home hero, Talk mode, mobile footers (44 hit area on touch) |

Kbd chip inside a button: Geist Mono in the button's own label colour inside a 1px rounded outline in the button's edge token (on solid fills, the on-fill colour), so it carries the label's contrast; shown at md and lg only, hidden under 440 container width.

### 4.3 States (every level)

| State | Change | Motion (ref) | Reduced |
|---|---|---|---|
| Hover | one tonal step: tonal fill subtle to soft; outline gains `--tone-neutral-subtle`; solid to fill-hover; link underline 2px; ghost gains `--accent` | 100ms `--ease-standard` | same |
| Pressed | same as hover plus `scale(0.97)` (icon buttons 0.94) | 100ms (ref 5 button press) | colour only |
| Focus-visible | 2px `--ring` at 2px offset following the radius, on every level including AI (rule 18) | none | same |
| Disabled | `--tone-neutral-subtle` fill, `--tone-neutral-line` edge, `--foreground-subtle` label; `aria-disabled` so the reason tooltip still works ("Still writing") | none | same |
| Loading | width locked; label to present tense; spinner (14px ring in the label colour) only after 300ms (`useDelayedFlag`) | ring rotation 800ms linear, only while pending | static ring, label carries it |
| Done | the solid or tonal primary morphs its icon to a check for 1200ms, then the footer receipt takes over | icon crossfade + `scale(0.6)` to 1, 200ms `--ease-spring` (ref 5 approve check) | instant |

### 4.4 Undo

A real md button, never grey text (feedback 3):

```
  [◔ Undo  6]        rest: neutral tonal (fill --tone-neutral-subtle, 1px --control-line, ink label)
   │  │     └ seconds left, Geist Mono 11, muted
   │  └ label 13/600 --foreground (9.06:1 / 11.4:1)
   └ 16px ring: track --border, arc --tone-neutral-solid (4.84:1 / 8.34:1) draining clockwise
```

- **Windows**: 8s for CRM writes and rejects, 10s for sends (03 T10, PLAN 8.1).
- **Ring**: two half-ring layers rotated with `transform: rotate()` over the window (linear), the second half revealed at 50%: GPU only, no `stroke-dashoffset`. Reduced motion: no ring motion; the mono number ticks once a second.
- **Pauses** while the pointer is over it or it has focus, and while the tab is hidden; resumes on leave. It never expires under the hand.
- **Keyboard**: Cmd Z (Ctrl Z) undoes the most recent undoable action in the thread while its window is open, from anywhere in the chat; the tooltip says "Undo ⌘Z".
- **Press**: `scale(0.97)`; the receipt crossfades out, the card restores to awaiting with edits intact, gradient stroke returns (reverse of the settle), and the receipt reads "Restored" for 2s (05 M26). Screen reader: assertive "Change undone."
- **Irreversible actions never show a fake Undo**: after the send window, the receipt says "Sent 12:41" and offers Open in Gmail (01 §4.3 Notion: sent email must be fixed in the mail app).
- **Off-screen**: when the card is scrolled away, a toast mirrors the same Undo (one source of truth: pressing either cancels both) (ref 5.3 Sonner, 03 T10).

---

## 5. Tags and chips

One tag shape (rule 13): tonal fill plus a stroke one step from the fill (darker in light, lighter in dark), radius 6, 20 or 24 tall, 12/500 (12/600 for status), a leading 6px dot or 12px solid icon. Static tags never react to hover; chips that do something carry an edge at 3:1 and every interactive state (01 principle 7, 05 rule 4).

| Family | Example | Tokens (light / dark) | Contrast (label) | Interactive | When it appears |
|---|---|---|---|---|---|
| Provenance | "Suggested by Sachin", "Drafted by Raya" | face 16 + ai-mark in `--ai-solid`; fill `--ai-gradient-fill`; 1px `--ai-gradient` edge; label `--ai-gradient-text` 12/700 with `--ai-fg` fallback | 6.36 / 8.30 (worst stop) | yes: opens the Why popover (sources, what changed, confidence) (ref 6.5 Carbon AI label) | line 2 of every AI card header, on AI-proposed values' tooltips; replaced by "Edited by you" after a human edit |
| Status: working | "Working" | `--tone-ai-soft` fill, `--tone-ai-line` stroke, `--tone-ai-fg` label, 6px `--ai-solid` dot | 6.51 / 7.95 | no | job cards while running |
| Status: needs you | "Waiting on you" | `--tone-warning-soft`, `--tone-warning-line`, `--tone-warning-fg`, solid user glyph | 6.37 / 8.50 | no | card awaiting a decision; job blocked on you |
| Status: applied | "Applied", "Sent" | `--tone-success-soft`, `--tone-success-line`, `--tone-success-fg`, bold tick | 4.84 / 8.69 | no | after commit |
| Status: edited | "Edited by you" | `--tone-neutral-soft`, `--tone-neutral-line`, `--foreground`, user glyph | 8.39 / 10.3 | no | after the first human edit of AI content (rule 3) |
| Status: draft | "Draft" | AI soft tones | 6.51 / 7.95 | no | unsent email drafts |
| Status: failed | "Failed" | `--tone-error-soft`, `--tone-error-line`, `--tone-error-fg`, cross | 4.90 / 7.60 | no | failed cards |
| Status: neutral | "Stopped", "Skipped", "Rejected", "Sends next", "Sends when online", "As of 10:42" | neutral soft tones, muted label, glyph per meaning | 6.62 / 8.52 | no | stopped, skipped, rejected, queued, offline, stale |
| Scope | "Asking about Northstar Bio" | `--tone-action-subtle` #EEEEFF / #202344, `--tone-action-line`, `--tone-action-fg`, solid record icon | 7.37 / 8.86 | yes: switch, pin, remove | composer context row (07 §5) |
| Object | "Deal", "Company" | neutral soft with the object icon | 6.62 / 8.52 | no | card line 2 |
| AI value marker | ⟨• Negotiation⟩ | `--tone-ai-subtle` fill, `--tone-ai-line`, ink value, 6px `--ai-solid` dot | 8.52 / 10.9 (ink) | the row is (accept, reject) | AI-proposed values until a person edits them (rule 3) |
| Source chip | see section 6 | by source type | 5.67 to 7.37 | yes | inline, in steps, in the sources stack |

---

## 6. Citations

Use a borderless 17px tonal number with 11px Geist Mono at the text baseline. Each turn assigns numbers by first reference. Repeated references reuse the number. Email uses the action tone, meetings the teal chart tone, CRM the brand tone, and files a subtle clay tint. Source names remain in accessible labels.

Hover or focus presents a card with type icon, name, excerpt and date. Its pointer stays aligned when the card is shifted to fit the viewport. Click, tap, Enter and Space open the prototype source document. Escape closes the popup or source view and returns focus to the citation. The source view contains the local seeded email, meeting, CRM or document content. It remains usable without a network request.

A disclosure at the end of the turn maps its displayed numbers to names and source views. Generated cards use their footer provenance link to enumerate card-specific sources once. Source labels in a field table are a different control, rendered as compact icons at narrow widths.

The interaction follows Doctor Agent's Chart Search evidence jump and evidence viewer: one citation gesture opens the record behind the claim, and the follow-up list preserves the relationship.

## 7. After the answer: follow-ups, message actions, errors, approvals

### 7.1 Follow-up suggestions

- Up to 3 chips under the latest settled turn only, in the AI style: `--ai-gradient-fill`, 1px `--ai-gradient` edge (4.92:1 / 7.37:1), ai-mark, label 13/500 `--ai-fg` (6.89:1 / 8.78:1) (rule 3; ref 10.2 Shape of AI suggestions; ref 10.5 NN/g: specific and contextual).
- Copy names the object and the verb: "Draft a note to Maya", "Show the deal", "What else changed?". Never generic ("Tell me more").
- Click: read-only questions send at once; anything that would write fills the composer and focuses it (ref 10.2: suggestions that write fill, never run).
- States (05 M29): hover flattens to `--tone-ai-soft`; pressed `scale(0.97)`; focus ring; disabled flat neutral while a new run is live; older turns drop their chips.
- Motion: opacity and translateY 4px to 0, 150ms `--ease-enter`, 30ms stagger, max 3 (ref 3 completion). Reduced: opacity, no stagger.

### 7.2 Message actions

Row under the latest turn (always visible) and under older turns (on hover or focus), 28px ghost icon buttons with 16px icons, 4px apart, each with a tooltip and kbd hint (01 §1.9 Claude action bar; rule 9).

| Action | Rest | Interaction | Feedback and timing | Reduced |
|---|---|---|---|---|
| Copy | linear `copy` in `--muted-foreground` | click or `C` when the turn is focused | icon morphs to a bold check in `--tone-success-fg` (5.48:1 / 11.5:1) and "Copied" slides in 4px from the left (opacity, translateX, 150ms); holds 1500ms; morphs back (crossfade + `scale(0.6)` to 1, 200ms `--ease-spring`). Live region "Copied" | crossfade only |
| Like | linear `like` | click; click again clears | fills to solid in `--tone-brand-solid` on a `--tone-brand-subtle` disc with a pop: `scale(1)` to 1.2 to 1, 200ms `--ease-spring`. Clears dislike (mutually exclusive) | fill swap |
| Dislike | linear `dislike` | click; click again clears | fills to solid in ink (`--foreground`) on `--tone-neutral-soft`, same pop; clears like; opens a small reason popover: [Wrong source] [Inaccurate] [Out of date] [Other] + optional note, Send (tonal), all optional (01 §4.1 Perplexity "Wrong sources") | fill swap |
| Retry | linear `refresh` | click | in progress: the icon turns once per 800ms and the label "Retrying" shows; a new turn header starts under the same question (03 T11). Done: a full-size version stepper appears: ‹ 2 / 2 › in mono (01 §1.9: avoid the tiny control) | static icon + label |
| More | `more` bold (rule 24) | click | Read aloud, Copy as markdown, Branch from here | |

Like is brand green because it is a positive choice the person makes; dislike is ink, not red, because feedback is not an error (05 M30).

### 7.3 Error, partial, stopped, offline

All live in the turn, never as a toast for the turn itself (01 §1.10). Anatomy (rule 14): tonal band, solid icon on a stronger tile, one sentence title, one line of consequence, actions right (tonal for the fix, outline for retry), dismiss only where it makes sense.

| Case | Tone | Copy (what happened + what to do, no apology) | Actions | Focus |
|---|---|---|---|---|
| Tool failed (retryable) | error | "Gmail didn't answer. Nothing was sent." | Try again (outline) · Skip Gmail (link) | moves to Try again (ref 11.4) |
| Permanent | error | "You don't have access to Northstar Bio." | Request access (tonal) | stays; no Retry, because it cannot work (ref 11.3 MUI retryable flag) |
| Timeout before ack | error | "Couldn't reach Raya. Your message is saved." | Try again | Try again |
| Partial | warning | "3 of 4 done. Calendar didn't answer, so meetings after Dec 1 may be missing." | Retry Calendar (tonal) | none |
| Stopped | neutral | "Stopped. Nothing was sent or saved." or "1 change was already saved." | Resume (tonal) · Edit request (link) · Undo (if a write happened) | none |
| Stall at 30s | neutral | "Taking longer than usual." | Keep waiting · Stop | none |
| Offline | neutral strip above the composer | "You're offline. Runs already started keep going." | none; sends queue | none |
| Back online | success strip, 2s | "Back online" | none | none |

Motion: notice enters opacity and translateY 4px, 150ms `--ease-enter`; the error icon `scale(0.8)` to 1, 200ms spring, no shake (ref 11 error table). Live region: assertive once for errors, polite for the rest (ref 11.4).

### 7.4 Approvals inside cards

- The card footer is the decision bar (ref 5.1 Raycast pause; ref 5.2 in-place swap). Approve is tonal brand with the "A" kbd chip; Reject is tonal error or a link "Not now" (choice by family); Edit is outline or in overflow.
- **Keys**, active when the card has focus (Tab, J/K between cards, or the "1 waiting" pill): `A` approve, `E` edit (focuses the first editable value), `R` reject, `Shift A` approve all in a batch, `J`/`K` move between diff rows, `Space` toggles the row, `Cmd Z` undo. Key repeat is ignored (03 T9, 06 §4.5). Focus never jumps to a card on its own.
- **Three grains** (01 §2.5 Codex, 01 principle 9): all (footer "Approve all 9"), record (group header toggle), field (row toggle, or the row's accept and reject tonal icon buttons, rule 20: plain tick and cross, no circles).
- **Nothing applies before approval** (ref 5.4 Cursor's warning). Irreversible actions (send) get the 10s window, never a fake undo.
- **Typing steers the card**: "make it shorter" rewrites it in place; the card returns to composing and Approve disables with "Still writing" until done (03 T9).
- Screen reader: polite "Northstar Bio card waiting for your approval. Press A to approve." once, when the card becomes ready.

---

## 8. Light and dark token table

[The v4.2.1 palette](../../color/palette.css) supplies every color. [The generated tonal matrix](05-tonal-matrix.md) resolves the light and dark values and verifies contrast against the actual backdrop in each state.

| Role | Palette source |
|---|---|
| Canvas and raised content | `--background`, `--card`, `--surface-raised`, `--popover` |
| Text and boundaries | `--heading`, `--foreground`, `--muted-foreground`, `--border`, `--control-line`, `--ring` |
| Primary and status colors | `--primary`, `--brand-soft`, `--success-soft`, `--warning-soft`, `--destructive-soft` and their matching foregrounds |
| Authored and proposed content | `--ai-fg`, `--ai-gradient`, `--ai-gradient-fill`, `--ai-gradient-text` |
| Source coding | CRM uses brand, email uses info, meetings use `--chart-4`, files use `--chart-5` and web uses neutral. |

## 9. The tonal colour system, summarised

The full component-by-state matrix (52 components, 430 states, background, border, text, icon, both contrast ratios and a rationale for each) is `05-tonal-matrix.md`. Its rules, which every chat element follows:

1. **Seven hues, one meaning each.** Neutral is structure and the person's own content; brand green is the primary action and selection; AI (berry to orchid to jamun) is anything Raya made, proposes or is doing; success is done; warning is "needs you"; error is failed or destructive; action blue is links, scope and email. Two derived citation tints (teal meetings, clay files) complete the source coding.
2. **Same roles in every hue**, tuned separately for light and dark: `subtle` wash, `soft` chip fill, `soft-hover`, `line` (tag stroke, decorative), `edge` (interactive boundary, 3:1), `solid` (dots, glyphs, 3:1), `fg` (text in hue, 4.5:1), `fill` / `fill-hover` / `on-fill` (solid controls). AI adds `wash` and `fg-grad`.
3. **Tone identifies state and intent.** Hue changes only when meaning changes; hover and press move one tonal step, plus a scale on press.
4. **Data stays ink.** Values, names and prose are `--foreground` on every tint; only labels that are the state take the hue.
5. **Clickable equals an edge or a fill at 3:1.** Static tags never react; chips that act always have an edge (01 principle 7).
6. **AI treatment leaves when a person takes over** (approve or edit), so the gradient always means "Raya's, not yet yours" (ref 4.4 Carbon).
7. **One focus ring** (`--ring`, 2px at 2px offset) on every hue (rule 18).
8. **Success is a badge; green fill is a button** (PALETTE usage rule).
9. **Never colour alone**: every state has a word, a glyph or a shape.
10. **Elevation by one surface step per layer** plus hairline or shadow: canvas, card (one step up in dark), overlay (hairline mandatory in dark), tooltip (inverse). At most one AI-tinted surface larger than a chip and one status banner per turn.

---

## 10. The composer, summarised

Full spec with a wireframe for every state: `07-composer.md`. The decisions:

| Area | Decision | Reference |
|---|---|---|
| Shape | One card: context row (only when something is armed), text area (1 to 8 lines, 56 to 200px), tools row. Left of the tools row is "what the message is" (attach, mode, teammate); right is "how it leaves" (mic, send) | 06 §4, ref 7.1 AI Elements prompt input |
| Rest and focus | 1px `--input`, `--shadow-sm`; focus in Agent mode turns the border into the 1px static AI gradient plus a blurred bloom; Ask only focus stays neutral | PALETTE gradient use, ref 12.1 Doctor Agent (rebuilt static) |
| Attach | A 32px round tonal paperclip button opens a sectioned menu: Upload files (first, ⌘U), From your library, Mention a record or person (@), Saved prompts and skills (/), Paste a link; drop and paste attach too | feedback round 2, ref 7.4 Raycast, ref 7.3 Dia |
| Mode | A segmented control, two options with icons: Agent (AI wash thumb, flash icon: "Raya can make changes. Each one waits for your approval.") and Ask only (neutral thumb, message-question icon: "Answers only. Changes nothing."). ⌘. toggles | feedback round 2, 06 §5.2 |
| Teammate | A separate picker: 20px face (BrandMark for Raya), name; the menu lists each teammate with face, name, role and one line of what they do, plus "Raya decides" | feedback round 2, 09 §8.2 |
| Mentions and slash | @ for records, people, teammates and files as atomic tokens tinted by type; / for commands, saved prompts and skills | 06 §5.7, ref 7.6 Rox |
| Voice | Tap the mic: Dictate starts at once; the tools row becomes a recording bar: Cancel, live dot, real waveform (Web Audio analyser, simulated fallback), timer, Pause and Resume with icon morphs, a Dictate or Talk switch, Done. Interim words stream into the box in muted ink and turn to full ink when final. Talk is a hands-free voice turn: speak, pause to send, hear the reply, keep talking; approvals still need a click | feedback 8 and round 2, ref 8.1 to 8.8, ref 12.3, 12.4 |
| While Raya works | The composer stays enabled. Empty box: Send becomes Stop. With text: Enter steers during planning and running ("Added to this run"), queues during streaming ("Sends next"); a small Stop sits beside Send | 03 §6, 06 §5.6, ref 2.6 Cursor queue |
| Limits and drafts | 8,000 characters (counter from 7,000; over 4,000 pasted becomes a "Pasted text" chip); 5 files, 25 MB each; drafts autosave per thread after 800ms and return after refresh with "Restored your draft" | 06 §8 |
| Mobile | 44px targets, menus as bottom sheets, the recording bar takes the whole tools row, push to talk by holding the mic | 06 §5.8, ref 9.7 Vaul |

---

## 11. Reference index (what each decision rests on)

| Reference (08 entry or doc section) | Governs here |
|---|---|
| 1.1 Claude.ai: the brand mark is the loader | BrandMark as working mark; rests the frame work ends (§2.1, §2.2) |
| 1.2 Gemini: gradient energy with a direction | clockwise orbit toward the text; Raya's voice in Talk drawn in the AI gradient (§2.2, 07) |
| 1.3 Microsoft 365 Copilot: animation per phase | three spark states driven by activity type (§2.2) |
| 1.4 Apple Intelligence edge glow | presence on the composer edge while Raya answers, not an orb (07 K1) |
| 1.5 ElevenLabs Orb state API; 1.6 Rive state machine | event-driven mark states, never timers (§2.2) |
| 1.7 LottieFiles "AI thinking" (anti-reference) | no generic dots, no orbiting sparkles (§2.2) |
| 1.8 Linear agents | first response within 300ms, plain activity text (§1.4) |
| 2.1 to 2.3 AI Elements Chain of thought, Tool, Task | step rail anatomy and typed node states (§2.4, §2.5) |
| 2.4 Linear agent interaction | tense flip as completion, whole-plan replacement (§2.3, §2.5) |
| 2.5 Codex app | "Working for" clock, receipt with timestamp on hover (§1.3) |
| 2.6 Cursor agent | queue while working; no status without object and clock (§2.3, §10) |
| 2.7 Perplexity Deep Research | running counts; steps kept after the answer (§2.3, §2.4) |
| 3.1 Streamdown; 3.2 Attio; 3.4 Ant Design X; 3.5 AI Elements Reasoning; 3.6 LibreChat | word fade, display buffer, valid-markdown rule, reserved frames, auto-close with duration (§2.6, §2.8) |
| 4.1 A2UI; 4.3 AI SDK generative UI; 4.5 Google generative UI | catalog-bound cards, lifecycle states, data not layout (§3.1, §3.6) |
| 4.2 OpenAI Apps SDK UI guidelines | max 2 CTAs, no nested scroll, Expand (§3.2, §3.5) |
| 4.4 IBM Carbon for AI | gradient stroke means AI-made, settles on edit or approve, Revert (§3.3, §9) |
| 4.6 Motion App Store expand; 9.6 Motion layout | card and panel expand by shared-element FLIP (§3.3, §12) |
| 4.7 Attio record cards | final size first, fill field by field (§3.1) |
| 5.1 Raycast approvals; 5.2 AI Elements Confirmation; 5.3 Sonner; 5.4 Cursor review; 5.5 Linear elicitation; 5.6 Rox | approval keys, in-place receipt, Undo window, never apply before approval, typed answers resolve questions (§4.4, §7.4) |
| 6.1 Perplexity; 6.2 AI Elements inline citation; 6.3 Sources; 6.4 Intercom Fin; 6.5 Carbon AI label; 6.6 citation study | chips with names and counts, hover card with paging, sources stack, open in panel with highlight, Why popover (§5, §6) |
| 7.1 AI Elements prompt input; 7.2 model selector; 7.3 Dia; 7.4 Raycast; 7.5 Superhuman; 7.6 Rox | composer anatomy, menus, @ and /, refine presets (§10, 07) |
| 8.1 to 8.8 ElevenLabs, Wispr Flow, Claude voice, ChatGPT voice, Gemini Live, Granola | live waveform from real audio, recording control, Dictate vs Talk, interim words muted until final (§10, 07) |
| 9.1 to 9.8 Apps SDK modes, Dia, Notion, Canvas, Artifacts, Motion, Vaul, Superhuman | surfaces and their transitions (§12) |
| 10.1 to 10.8 Shape of AI, NN/g, UX Collective, Raycast presets | follow-ups and empty states (§7.1, §12) |
| 11.1 to 11.7 Trigger.dev, SAP, MUI, dev.to, Linear stop, Shape of AI | error, partial, stopped, stall copy and focus (§7.3) |
| 12.1 to 12.4 in-house Doctor Agent and VoiceRx | composer gradient (rebuilt static), card stroke, analyser values, recording ring (§3.2, 07) |
| 01 §1.1 to §1.13 Claude study | rhythm, one-line receipt, action bar, stop, edit and versions |
| 02 Card shell reference | stroke construction, header order, footer rules, response pattern |

---

## 12. Surfaces

Adopts `09-surfaces.md` without change: S1 Ask panel (docked at 1280 and up, overlay below), S2 thread page, S3 agent page, S4 Home hero, S2p phone. The turn, cards and composer are one set of components that change density by **container width**, never by viewport (09 §12; `@media` banned inside chat cards).

### 12.1 How each element adapts

| Element | Compact (under 440: panel, phone) | Regular (440 to 639: wide panel, tablet) | Wide (640 and up: thread page, agent page) |
|---|---|---|---|
| Turn header | one line, outcome truncates before the duration; clock hidden under 360 | one line | one line; duration tooltip adds the timestamp |
| Live rail | last 2 rows | last 3 rows | last 3 rows plus per-step durations |
| Prose | 14/22 | 14/22 | 15/24, 720 column |
| Citations | chips with index only after the first mention; tap opens the hover card as a bottom sheet on touch | chip with short label | chip with short label; sources list open by default |
| User bubble | max 88% | max 80% | max 80% |
| Card header | title with a category tag and quiet context line; the footer owns provenance | title and context on separate lines | title and context with separate tonal controls |
| Card body | blocks in one column; the field table retains all five columns, with compact values and source targets | 2 columns | 3 columns, full table and chart |
| Card footer | metadata above up to two right-aligned actions | primary plus secondary | primary plus secondary, kbd chips visible |
| Follow-ups | stacked full width, max 2 | one row, max 3 | one row, max 3 |
| Message actions | always visible on the latest turn, 32px targets on touch | same | older turns on hover |
| Composer | teammate picker shows the face only; the mode control shows the label on the selected side only; recording bar hides the Dictate or Talk switch behind a chevron | full controls | full controls; Home hero is lg (40px controls, 2 lines tall at rest) |

### 12.2 Transitions

All from 09 §13 and ref 9 patterns; every one is transform and opacity only, with the reduced-motion form in brackets.

| Move | Motion | Reference |
|---|---|---|
| Open docked panel (⌘J) | panel opacity 0 to 1 and translateX 16px to 0, 200ms `--ease-enter`; the main card snaps to its new width in frame 0; the BrandMark in the panel header plays its one-shot settle (opacity 150ms) | 09 T1, ref 9.2 Dia (brand animation on open) |
| Close docked panel | opacity and translateX 0 to 16px, 150ms `--ease-exit` (opacity 100ms) | 09 T2 |
| Overlay (1024 to 1279) | translateX 100% to 0, 300ms, shadow static; scrim on the modal form (opacity 150ms) | 09 T3, T4 |
| Dock | at 1280 and up the panel is a column that pushes content; peeks open to its left | 09 §0.5, SF7 |
| Expand to full page (⌘⇧Enter) | shared-element morph, 300ms: the panel plate scales and translates to the page column; title, anchor message and composer translate and crossfade; roots crossfade. Draft, caret, attachments, dictation, scope, scroll anchor and the live stream carry over (crossfade 150ms) | 09 §9.4, ref 9.1 Apps SDK, ref 9.6 Motion |
| Collapse to panel | reverse, 200ms (crossfade 150ms) | 09 §9.5 |
| Home hero to thread | send commits the bubble and the working mark in the same frame; the composer translates from the hero to the dock, 300ms; Home fades out 100ms (150ms fades) | 09 §9.6, 03 T0 |
| Phone push | page translateX 100% to 0, 300ms; back 200ms (opacity 150ms) | 09 T5, ref 9.7 Vaul for sheets |
| Card expand to full page | FLIP from the card rect to the page or document sheet, 300ms (crossfade 150ms) | ref 4.6 |
| Background work while the panel is closed | 6px `--ai-solid` dot on the top bar Ask button (opacity pulse 1.6s, static when reduced); completion toast | 09 §11 |

### 12.3 Home hero and empty chat

- Home hero (S4): greeting 16/24 600, the lg composer (2 lines tall, autofocus, AI gradient border while focused), up to 3 contextual starter chips in the AI suggestion style (section 7.1), one line on what Raya can and cannot touch (ref 10.7). The BrandMark plays its settle once on load (ref 10 greeting and spark).
- Empty panel (S1 new chat): "How can I help with Northstar Bio?" with the BrandMark at 20, 3 starters from the scope, and "Recent about Northstar Bio" threads (09 §4.3, ref 10.2, 10.5).
- Starters that would write fill the composer; read-only ones send (ref 10.2).

---

## 13. Coverage against the 03 state list

| 03 state | Where it is specified |
|---|---|
| C0 Idle, C1 Focused, C2 Typing, C2a Mention, C2b Slash | 07 §2 (wireframes C0 to C2b), §6; 05 K1, K2, K14 |
| C3 Attaching | 07 §2 (C3, C3a, drag over), §3; 05 K3, K9 |
| C4 Voice listening, C5 Transcribing | 07 §2 (C4 to C6), §7; 05 K6, K11, K12 |
| T0 Sending | §1.2, §1.4; 05 M1 |
| T1 Queued | §1.2, §1.4; 07 §8; 05 M1, M28 |
| T2 Connecting | §1.4, §2.2 (thinking), §2.3 (stall ladder) |
| T3 Thinking | §1.4, §2.2, §2.4 step 0 |
| T4 Planning | §1.4, §2.4, §2.5 |
| T5 Running tools | §1.4, §2.2 (reading, step change), §2.5, wireframe §2.9 |
| T6 Waiting (rate, external, auth, credits) | §1.4, §2.5 (waiting on time, waiting on you), §3.7 connector card |
| T7 Streaming | §2.6; 05 M8 |
| T8 Rendering a card | §3.3 composing and filling, §3.6 streaming protocol |
| T9 Awaiting the user | §1.4, §3.8 pending wireframe, §7.4 |
| T10 Approved or rejected | §3.3, §3.5, §4.4, §3.8 applied wireframe |
| T11 Settled | §1.3, §2.8, wireframes §2.9 |
| T12 Partial | §1.4, §3.3, §7.3 |
| T13 Error | §1.4, §3.8 error card, §7.3 |
| T14 Stopped | §1.4, §2.7, §7.3 |
| T15 Offline | §1.4, §7.3; 07 §2 offline |
| T16 Resumed after refresh | §1.4; 07 §9 drafts |
| T17 Background | §1.4, §3.7 job progress, §12.2 |

---

## 14. Open questions for the lead

1. **Loop allow-list.** PLAN P3 and P4 say the logo never animates and cap loops. Chat follows the loader decision for its work loop. Recording animation represents live audio and ends with recording.
2. **Second and third gradient uses.** PALETTE now lists AI cards, chips, actions and provenance as gradient uses (PALETTE "Where the AI colour shows"), but PLAN P4 still says "one gradient, composer only". This spec follows PALETTE and the user's round 2 feedback; PLAN P4 needs the amendment.
3. **Palette version.** The v4.2.1 token names and values are fixed. Regenerate the tonal matrix when its role mapping changes.
4. **Talk in v2.** Talk is designed here (07 §7.6) because the user asked for it; build Dictate first, Talk second.
5. **Like colour.** Like fills brand green, dislike fills ink. If the lead prefers both in ink, it is one token swap (`--tone-brand-solid` to `--foreground`).
