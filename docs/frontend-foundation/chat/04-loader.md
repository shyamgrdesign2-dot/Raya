# 04. The Tally: Raya's signature loader family

Owner: motion and interaction design. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: design spec plus a working prototype. Nothing under `src/`, `tests/` or config was changed.

Prototype: `prototypes/loader.html` (pure HTML, CSS and a little vanilla JS; Manrope and Geist Mono from Google Fonts; Light and Dark toggle; Motion toggle with System, Full, Reduced and Off; every variant labelled). Open it over any static server, for example `python3 -m http.server` inside `prototypes/`, then `/loader.html`.

Inputs: `01-inventory.md` (11 working visuals today, nothing streams, 400ms route hold), `02-research.md` (directions A Tally, B Rail, C Presence; principles C1 to C14; tokens §5.2), `../PLAN.md` §4.2 and §4.6, `../audit/06-interaction-motion.md` §4.3 to §4.5, `../audit/08-flows-state-ai.md` decision 7 and 9 (violet `--ai-*` confirmed; the AI working state is a violet step list, never a skeleton), `../audit/05-foundations-components.md` §4.2 to §4.3 (primitive values).

House rules for this file and every string it proposes: no em dashes, sentence case, digits for numbers.

---

## 0. Decisions in one screen

1. **Direction: A as the signature, B as the structure, merged into one object.** The Tally mark is the loader; the step rail is the Tally unrolled. Every stroke on the mark is a node on the rail. C (animated faces) is not used for loading; faces keep their static state expressions.
2. **One grammar: strokes count, the slash closes.** A stroke is drawn only when a real event lands. A slash is drawn only when the work really closes. Neither is ever drawn by a timer. This also fixes the "prison count" and "hashtag" risk in 02 §6 A: there is no 4 plus 1 grouping in a turn, and an open mark never has a slash.
3. **One heartbeat: 1200ms.** The breathing slot, the count wave and every working cell share one loop length and are phase locked to the document clock, so everything that breathes on a page breathes together.
4. **One loop per turn, per card, per row.** When the rail is open the running node breathes and the head slot holds still; when the rail is closed the head slot breathes. Tested in the prototype: a full multi-step run never exceeds 1 running infinite animation in the thread.
5. **Colour by state, never tweened.** Violet `--ai` while Raya works or proposes; green `--success` on close; amber `--state-needs-you` when it waits on you; red `--destructive` on failure; neutral when stopped or queued. A state tints the whole mark. Colour changes by instant swap at a state change, or by crossfading a second layer (the close), never by animating `color` or `background-color`.
6. **Compositor only.** Strokes are HTML spans written with `transform: scaleY()`, slashes and checks with `scaleX()`, everything else with `opacity`. No `stroke-dashoffset`, no `filter`, no `clip-path`, no layout properties. This replaces 02's SVG path-draw idea and removes its paint-cost risk at hero size.
7. **Nothing pops.** The turn head that appears in the first frame never leaves; it becomes the receipt. Placeholders crossfade into content in the same box. The rail leaves the flow and fades under the first words instead of collapsing above them.
8. **Spinner keeps its job.** PLAN's 14px `Spinner` stays for plain I/O a person does directly (Save, Upload, Delete). The micro Tally replaces it only for work Raya does on someone's behalf (draft, run, review, enrich, sync by an agent). That split is itself a signal: violet counting means a teammate is on it.

---

## 1. Direction pick and why

02 scored A Tally 39, B Rail 32, C Presence 29 and recommended A plus B. Building all three in sketch form confirmed it, with four refinements.

| Question | A Tally | B Rail | C Presence | Verdict |
|---|---|---|---|---|
| Is it Raya's own? | Sales runs on tallies: dials, meetings, follow-ups, quota. No one in the benchmark (02 §2) uses it | Every agent product has a stepper | Notion already owns agent faces | A carries identity |
| Does it explain multi-step work? | Partly, by count | Fully, by label and order | Barely | B carries evidence |
| Does it work for a 1.4s answer? | Yes: one stroke on first token, slash on done | No rail under 2 steps | Yes | A covers the short case B cannot |
| Does it stay quiet (PLAN P4)? | 2px strokes, one loop | One bead | Faces drift to cute, multiply in team threads | A and B |
| Reuse outside chat? | Same mark in Recents, agent rows, Activity, table headers, Ask Raya pill | Only in runs | Avatars only | A |

So the merge is literal: the mark in the turn head counts what the rail lists. When the rail closes up into "Show steps", the mark is the summary of it. When a step finishes, its check on the rail and its stroke on the mark are written in the same frame.

**Refinements over 02 §6 A:**

| 02 said | This spec | Why |
|---|---|---|
| 4 strokes then a diagonal that slashes the group (5th item) | The slash means closed, not "fifth" | Avoids the prison and hashtag reading; gives the slash one meaning across every size |
| Stroke draw by `stroke-dashoffset` | HTML spans scaled by `transform` | Compositor only; scales to 48px with no paint cost |
| "The current slot breathes as a faint outline" | Slot is the next stroke itself, breathing in scale and opacity, written top down | A 2px hollow outline is not drawable; the slot then commits from wherever the breath is, so there is no jump |
| Quick answers draw a stroke on first token | Kept, and the slash length and angle follow the number of strokes (-61deg for 1, -28deg for 4) | A short slash across one stroke reads as "closed", a full-width slash across empty space did not |

**Rejected on the way:** a stroke that flies from the rail node to the head mark on completion (two moving regions, theatre, breaks C4); a spinning or orbiting Tally (motion with no meaning); an animated spark or Raya logo (06 §4.5: the logo never animates; the spark is the most generic AI glyph there is).

---

## 2. Grammar

| Element | Means | Drawn when | Motion |
|---|---|---|---|
| Stroke | One unit of real work landed | A step completes; for a reply with no steps, the first words arrive; in a ledger, an item lands | Written top down, `scaleY` 0 to 1 in 150ms `--ease-enter`; commits from the slot's live value |
| Slot | The next unit is being worked on | Right after a stroke lands, if more work is expected (150ms later) | Breathes: `scaleY` .5 to 1 and opacity .35 to .9, 1200ms `--ease-breath`, phase locked |
| Slash | The group is closed | The job really ends; in a ledger, a group's 4th item lands | Drawn lower left to upper right, `scaleX` 0 to 1 in 150ms `--ease-standard` |
| Green layer | Done | With the job's slash | Crossfades over the violet layer, opacity 150ms `--ease-standard`, 50ms after the slash starts |
| Tint | The state of the whole job | needs, failed, stopped | Instant swap in the frame the state changes; the slot stops breathing |
| Count wave | Working, amount unknown (indeterminate) | Micro sizes only, after 300ms | Strokes write one after another, hold, run off the bottom |
| Check, x, pause, dash | Step states on the rail | Step resolves | Built from the same 2px stroke with round caps |

An open mark never has a slash. A failed or stopped mark keeps its strokes and has no slash: an unclosed ledger.

---

## 3. Geometry

All values are in em of the mark's `font-size`, so one definition renders every size (`--size` sets the font size).

| Part | Value | At 16px |
|---|---|---|
| Box | 1em x 1em | 16 x 16 |
| Stroke width `--sw` | .125em (micro to message), .11em (ledger 28px), .1em (hero 48px and up) | 2px |
| Stroke height | .75em, from .125em to .875em | 12px |
| Stroke pitch | .25em; stroke i left = .0625em + i x .25em | 4px |
| Corner | fully rounded (`border-radius: 99px`) | round caps |
| Slash start | (-.03em, .8em) | |
| Slash end | (right edge of last drawn stroke + .09em, .2em) | |
| Slash for n strokes | n=1: length .64em, -61.4deg; n=2: .79em, -45.3deg; n=3: .98em, -34.8deg; n=4: 1.19em, -28.0deg | |
| Check (16px node) | leg a from (3.6, 8.4) 4.6px at 45deg; leg b from (6.85, 11.65) 8.6px at -49.6deg; 2px, round caps | |
| x (16px node) | two 9.6px legs at 45deg and -45deg from (4.6, 4.6) and (4.6, 11.4) | |
| Pause | two 2 x 8px strokes at x 5 and 9 | |

Sizes in use:

| Size | Where | Stroke |
|---|---|---|
| 12px | Chips, table column headers, agent rows, Ask Raya pill | 1.5px |
| 14px | Buttons (`sm 28`, `md 32`), card heads | 1.75px |
| 16px | Turn head, step node box, Recents rows, receipts | 2px |
| 24 to 28px | Ledger groups in long-job cards | 3px |
| 48px | First-load hero | 4.8px |

---

## 4. Tokens

### 4.1 Colour

Loader tokens are aliases of PLAN §4.2 semantic tokens, so dark mode comes free.

| Token | Points to | Light | Dark | Use |
|---|---|---|---|---|
| `--loader-work` | `--ai` | `#6941C6` | `#B9A6FF` | Strokes, slot, wave, running node slot, working cell slot, provenance dot |
| `--loader-work-soft` | `--ai-soft` | `#F4F3FF` | `#1E1838` | Running node disc |
| `--loader-slot-idle` | `--control-line` (neutral 300) | `#D0D4DA` | `#343A44` | Queued node ring, future ledger strokes |
| `--loader-cell-queued` | `--ai-line` | `#D9D6FE` | `#352B66` | Queued cell slot (it is AI work, not yet started) |
| `--loader-done` | `--success` | `#0A7A45` | `#3DD68C` | Closed mark, check, connector fill (via `--success-line`) |
| `--loader-needs` | `--state-needs-you` | `#DC6803` | `#F5B547` | Needs-you tint and pause |
| `--loader-needs-soft` | `--warning-soft` | `#FFFAEB` | `#2B1D06` | Needs-you node disc |
| `--loader-failed` | `--destructive` | `#C9342C` | `#FF8A80` | Failed tint, x |
| `--loader-failed-soft` | `--destructive-soft` | `#FEF3F2` | `#2E0F0D` | Failed node disc |
| `--loader-stopped` | `--state-paused` | `#A2A8B1` | `#5E6672` | Stopped tint, dash |

**Brand green versus AI violet.**

- Violet is for Raya at work and Raya's proposals: the working mark, the slot, the wave, a filled-but-unaccepted value. It never appears on a primary button, never on confirmed data (08 decision 7).
- Green is the brand and means closed, done and primary action. The loader uses it only for the close: the green layer, the check, the connector fill, the finished ledger. A loader never turns green while work is still running.
- Inside a filled control (primary green button), the mark takes `currentColor` (white in light, near black in dark) for both layers, so there is no violet on a primary button and no green on green. The close is still visible as the slash.
- Inside chips and secondary buttons, the mark takes `--loader-work` while working and `--loader-done` on close.
- Contrast: violet 700 on white is 6.62:1, violet 400 on neutral 950 is above 6:1 (08 decision 7). Strokes are non-text UI and need 3:1; the slot's lowest opacity (.35) is decorative, the state is always carried by the label next to it.

### 4.2 Motion

Reused from PLAN §4.6: `--duration-fast 100ms`, `--duration-base 150ms`, `--duration-moderate 200ms`, `--duration-slow 300ms`, exits `100 / 150 / 200ms`, `--ease-standard cubic-bezier(0.2, 0, 0, 1)`, `--ease-enter cubic-bezier(0.16, 1, 0.3, 1)`, `--ease-exit cubic-bezier(0.4, 0, 1, 1)`.

Proposed additions (allow-listed loops only, open question 1):

| Token | Value | Use |
|---|---|---|
| `--duration-loop` | `1200ms` | Slot breath, count wave, working cell. The one Raya heartbeat. Replaces 06's 1.6s working dot inside AI surfaces |
| `--ease-breath` | `cubic-bezier(0.37, 0, 0.63, 1)` | Symmetric in and out for loops only. Never on a one-shot transition |
| `--loader-wave-stagger` | `100ms` | Offset between strokes in the count wave (keyframe offset, not a list stagger) |
| `--loader-show-delay` | `300ms` | Micro and hero never appear before this (06 §4.4) |
| `--loader-min-visible` | `300ms` micro, `400ms` hero | Once shown, never flash off |
| `--loader-beat-gap` | `100ms` | Minimum spacing between two commit beats in one turn |

Component aliases (single source stays PLAN §4.6): `--tally-write: var(--duration-base) var(--ease-enter)`, `--tally-close: var(--duration-base) var(--ease-standard)`, `--tally-green: var(--duration-base) var(--ease-standard) 50ms`, `--tally-roll-in: var(--duration-base) var(--ease-enter)`, `--tally-roll-out: var(--duration-exit-base) var(--ease-exit)`.

Why 1200ms and not 1600ms: at 1.6s a 16px mark reads as idle; at 800ms it reads as anxious. 1200ms with a symmetric curve sits at a calm breathing rate and lets a 150ms write land inside a single breath.

### 4.3 Phase lock

Every element that loops sets `animation-delay: var(--phase)` where `--phase = -(performance.now() % 1200)ms` at the moment its loop starts. All loops then share the document clock: two working cells, a header wave and a running node breathe as one. When a loop resumes after being paused off screen it is locked again.

When a loop ends because its state changed, the next state starts from the loop's live value, read with `element.getAnimations()` and `getComputedTiming().progress`, and passed to the commit keyframe as `--fs` (scale), `--fo` (opacity) and `--ft` (translate). That is how a breathing slot becomes a stroke, and a wave becomes a closed group, with no jump.

---

## 5. The variants

### a. Micro, 12 to 16px, buttons and chips

The indeterminate form, for a control whose work has no countable steps.

**Count wave (one 1200ms loop, linear at the container, eased per keyframe; stroke i starts i x 100ms later):**

| Window of the loop | Stroke does | Easing |
|---|---|---|
| 0 to 150ms (0 to 12.5%) | Writes top down, `scaleY` 0 to 1 | `--ease-enter` |
| 150 to 700ms | Holds full | |
| 700 to 850ms (58.3 to 70.8%) | Runs off the bottom: `translateY(.75em) scaleY(0)` | `--ease-exit` |
| 850 to 1200ms | Empty | |

So all four strokes are full together from 450 to 700ms (the count is complete for a beat), then they leave left to right while stroke 1 rewrites at 1200. It reads as a rep tapping out a count, not as an audio meter: heights never vary and strokes never bounce.

**Behaviour in a control:**

| Moment | What happens | Timing |
|---|---|---|
| Press | Pressed state only (`scale(.98)`, 100ms). Width, label and icon unchanged | 0ms |
| Work finishes under 300ms | Nothing ever shows. The result lands | |
| 300ms | Icon fades out, mark fades in, in the same 16px icon slot. `aria-busy="true"` | icon 100ms `--ease-exit`, mark 150ms `--ease-enter` |
| Working | Count wave | 1200ms loop |
| Success | The result lands elsewhere at once (toast, row, card). In the control: each stroke continues from its live value to full, then the slash, then green | fill 150ms; slash at +100ms for 150ms; green at +150ms for 150ms |
| Hand back | Hold the closed mark, then mark out and icon in, crossfaded | hold 450ms; out 150ms `--ease-exit`; icon 150ms `--ease-enter` |
| Failure | Strokes freeze and fade; an x is written in two strokes in `--loader-failed`; the reason is shown next to the control or in a toast | fade 100ms; legs 100ms each; hold 900ms; hand back |
| Min visible | Once shown, at least 300ms before resolving | |

Closure never delays the result: the user sees the outcome at resolve time; the slash is confirmation running in parallel.

**Where:** AI-initiated buttons (Draft, Run play, Regenerate, Enrich), AI chips ("Review 13 changes"), the Ask Raya pill while a background job runs (12px wave plus a Geist Mono count, for example `3`), agent rows in lists, table column headers during enrichment, card heads while Raya writes.

**Region budget:** at most 3 waves visible in one list or region. A list with more than 3 working rows shows a still violet slot on each row with the word "Working", and one wave in the section header with a count ("4 working").

### b. Step, 16px node on a step rail

The rail appears only for runs of 2 or more steps. Rows are 32px, labels 13px Manrope, counts 12px Geist Mono right aligned. Connectors are 1.5 x 10px between nodes with 3px clearance.

| State | Node | Label |
|---|---|---|
| Queued | 8px ring, 1.5px `--loader-slot-idle` | `--muted-foreground`, present tense ("Checking open deals") |
| Running | 16px disc `--loader-work-soft`, 2 x 10px slot `--loader-work` breathing | `--foreground` 500 |
| Done | Check in `--loader-done`, no disc | Past tense ("Found 1 open deal"), muted; result count fades in |
| Needs you | Disc `--loader-needs-soft`, two static amber strokes (pause) | `--foreground` 500 ("Waiting for your approval") |
| Failed | Disc `--loader-failed-soft`, red x | Label unchanged; row offers "Retry {tool}" |
| Stopped, skipped | 8 x 2px dash `--loader-stopped` | Muted |

**The commit beat (one step lands), t0 is the event:**

| t | What | Duration, easing |
|---|---|---|
| 0 | Label rolls to past tense: old line out up 70%, new line in from 70% below (clipped to the line) | out 100ms `--ease-exit`; in 150ms `--ease-enter` |
| 0 | Head mark writes the matching stroke | 150ms `--ease-enter` |
| 0 | Running slot and disc fade out | 100ms `--ease-exit` |
| 100 | Check leg a, then leg b | 50ms linear; 100ms `--ease-enter` at 150 |
| 100 | Connector below fills green from the top, `scaleY` | 200ms `--ease-standard` |
| 100 | Result count fades in | 150ms `--ease-enter` |
| 150 | Next node becomes running: disc and slot fade in, slot phase locked | 150ms at +100 inside the node |
| 300 | Settled | |

**Beat queue:** when events arrive closer than 100ms apart, each beat starts at `max(arrival, previous beat + 100ms)`. Progress is never held back more than 100ms per event, and four steps that finish together still read as four.

### c. Message, the turn head before and after first token

The turn head is one 24px row: Tally 16px, label 13px `--muted-foreground`, a "Show steps" link when relevant, and the elapsed clock right aligned in Geist Mono 12px.

**Timeline of a turn:**

| From Enter | The user sees | Motion |
|---|---|---|
| 0ms, same task as the key event | User line committed; composer cleared and still focused and editable; Send becomes Stop | icons crossfade 100ms |
| Same frame | Turn head: Tally with slot 1 breathing, label from local intent ("Reading your Northstar deals") | turn in 150ms `--ease-enter`, opacity plus 4px rise; slot in 150ms |
| Plan arrives (typically 150 to 400ms) | Label rolls to the run title ("Prep for the Northstar Bio call"); rail fades in with every step at final height; the loop moves to the running node and the head slot holds still at .7 scale, .45 opacity | rail 150ms `--ease-enter`; label roll |
| Each step | Commit beat (b) | 300ms envelope |
| 2s | Elapsed clock appears; ticks every second | 150ms fade in |
| 8s with no event | The running step's label rolls to "Still waiting on HubSpot" | roll |
| 10s | "Run in background" offered next to the clock (PLAN §9.1) | 150ms fade in |
| First token | If nothing is rendered below the rail yet, the rail leaves the flow and fades out while the first words fade in where the rail began; "Show steps" fades in; the loop moves back to the head slot | rail 100ms `--ease-exit`; words 100ms; link 150ms |
| First token, no steps | Stroke 1 is written; label rolls to "Writing"; slot 2 breathes | 150ms |
| Streaming | Each word fades in when it arrives, opacity only; writes batched to one per animation frame; spans unwrapped to plain text 300ms after the stream ends | 100ms linear |
| Done | Slash, then green; label rolls to the receipt ("4 steps in 4.3s", "Answered in 1.4s"); clock fades out; Copy and reply actions fade in; Stop becomes Send | slash 150ms; green 150ms at +50; clock 100ms out; actions 150ms in |

**"Thinking" is not a label.** The first label always comes from local intent with a verb and an object (C2, C3). If the intent classifier has nothing, the label is "Reading your question", and it rolls to the plan title as soon as one arrives. There is no state where the turn says only "Thinking", "Working" or "Loading".

**Other endings:**

| Ending | Mark | Label | Rest |
|---|---|---|---|
| Needs you | Whole mark tints amber, slot holds still at full, no loop | "Needs you: approve 3 emails" in `--foreground` 500 | Approval card enters below the rail (200ms `--ease-enter`, opacity plus 4px). Approve commits in the same frame ("Approved. Sending now."), the tint returns to violet and the slot breathes again |
| Failed | Whole mark tints red, slot holds still at full, no slash | "Gmail did not answer. 1 of 3 steps done." | Failed row gets "Retry Gmail"; composer returns to Send. Retry resumes the same turn and clock; a new message instead keeps the failure on record and drops Retry |
| Stopped (Esc or Stop) | Loop removed in the same frame, mark tints neutral, no slash | "Stopped at 3.0s. Nothing was sent." | Running and queued nodes become dashes; partial text stays with a "Stopped" tag; approval cards say "Not sent" |

**No pop, no shift:** the head row is reserved from frame 0 and never removed. The rail is the only thing that disappears, and it does so out of flow over empty space. The rail does not auto-hide if anything (a card, text) is already rendered below it; it then stays open until the next turn.

### d. Hero, 28 to 48px, long jobs and first load

**Long-job ledger** (outbound runs, enrichment of hundreds of rows, imports):

- The job's size is visible up front: one 28px Tally per group of 4 items, future groups drawn as idle strokes in `--loader-slot-idle`.
- Each landed item writes a stroke (150ms); the group's 4th item draws its slash (150ms, still violet: the group is closed, the job is not).
- The current slot breathes; it is the card's only loop.
- Count: Geist Mono 32px "23" plus "of 40" 14px, swaps on every item, no tween, tabular so nothing shifts.
- Label: "Drafting email 24 · Leo Brandt", rolls at most every 600ms however fast items land.
- Clock from 2s, right aligned.
- Above 48 items, each stroke counts `ceil(n / 48)` items so the ledger stays at 12 groups or fewer; the count stays exact.
- Job close: every group's green layer crossfades in together (150ms); the label rolls to "Drafted 40 emails in 6.1s. None sent yet."; the live controls (Run in background, Stop) crossfade to the result action (Review 40 drafts). The card does not collapse; it becomes its own receipt.
- Stop: loops removed, open groups tint neutral, label "Stopped at 23 of 40. Drafts so far are kept."

**First load** (cold app start, first open of a workspace):

| t | What |
|---|---|
| 0 | Real content area is empty; nothing shows |
| 300ms, still loading | 48px Tally fades in (150ms) centred, with slot 1 breathing and the first milestone label ("Signing you in") |
| Each milestone | One stroke written, label rolls to past tense, then to the next milestone ("Loaded 1,240 deals", "Syncing Gmail"). Milestones are real events, never a timer |
| Done | Wait until the hero has been visible 400ms; slash and green; label "Ready"; hold 250ms; hero out 150ms `--ease-exit` while the page fades in 150ms at its final position |
| Done before 300ms | The page simply appears. No loader, no fade (06 §4.3: nothing animates on first paint) |

### e. AI working state on cards, rows and cells

**Card that Raya is writing** (draft email, CRM change, brief):

- Renders at final size from the first frame, with known fields filled (To: Aisha Rahman) and neutral, static placeholder bars (`--muted`, 9px, radius 4) for the rest. No pulse: the card already has its one loop, the count wave in its head (14px) next to "Writing draft".
- "Raya drafted" provenance tag (violet on `--ai-soft`) from the first frame.
- Each line's placeholder fades out (100ms `--ease-exit`) when its first word arrives; words fade in 100ms. Lines are fixed height, so the card never grows while writing.
- Approve is disabled with the visible reason "Still writing" (tooltip and `aria-disabled`). C9.
- Done: the wave resolves (fill, slash, green), the label rolls to "Draft ready", Approve enables (opacity 100ms). The provenance tag stays until a person approves or edits.

**Agent row** (Agents list, Home "From your team"): face, name, a 12px wave, the current step in words ("Drafting 3 emails"), elapsed in Geist Mono. Region budget from (a) applies.

**Table column enrichment:**

| Element | Queued | Working | Filled | Not found |
|---|---|---|---|---|
| Column header | 12px wave + "0/6" in Geist Mono | Count updates per cell (roll) | Wave resolves; count rolls to "5 found" | |
| Cell | 2 x 12px slot in `--loader-cell-queued`, static | Slot in `--loader-work`, breathing, phase locked | Slot out 100ms; value in 150ms at +100; 6px violet dot; dotted violet underline | "Not found" in muted, no dot |

At most 3 cells are worked on at once, so at most 3 loops plus the header. Values never move into place; they only fade. The dot and underline stay until a person accepts (08 decision 7).

---

## 6. Reduced motion and Off, designed per variant (f)

`html[data-motion]` is `full`, `reduce` or `off` (PLAN §9.4). System resolves from `prefers-reduced-motion`. Reduced keeps every state, every label and the same order; travel and scale go, opacity stays (fades of 100 to 150ms). Off removes the fades too.

| Variant | Full | Reduced | Off |
|---|---|---|---|
| a. Micro wave | Strokes write, hold, run off | Still group at 30% with one stroke at full stepping across it every 300ms (`steps(1)`, opacity only, no movement) | Still group at 50%; the control's label and `aria-busy` carry the state |
| a. Micro resolve | Fill, slash drawn, green crossfade | Strokes and slash fade in 100 to 150ms, green crossfade kept | Closed green mark appears, then the icon returns |
| b. Running node | Slot breathes | Slot still at full opacity | Same as Reduced |
| b. Done node | Check written in 2 legs, connector fills | Check fades in 150ms, connector fills at once | Instant |
| c. Head slot | Breathes | Still at 40% | Still at 40% |
| c. Stroke | Written 150ms | Fades in 100ms | Appears |
| c. Label | Rolls up | Crossfades 100ms | Swaps |
| c. Streaming text | Per word, 100ms fade | Per sentence, no fade (still streaming, so the wait is not longer) | Per sentence |
| c. Elapsed clock | Ticks every second | Ticks at 2s, then every 5s | Same as Reduced |
| d. Ledger | Strokes written, slot breathes | Strokes fade in, slot still; count still updates every item | Instant per item |
| d. First load | 48px mark with written strokes | Same mark, strokes fade in, slot still | Static mark and label |
| e. Card | Wave in head, words fade | Stepped wave, lines fill per line without fade | Static mark, lines appear |
| e. Cell | Queued, breathing, filled with fade | Queued, solid slot, filled with fade | Queued, solid, filled |
| Turn and card entrance | Opacity plus 4px rise | Opacity only, 100ms | None |

The prototype's section f shows Full, Reduced and Off side by side for every variant, live. The global Motion toggle overrides the Full column.

---

## 7. Transitions into content (no pop)

| From | To | How |
|---|---|---|
| Empty turn slot | Turn head | Inserted in the same frame as Enter; 150ms fade and 4px rise |
| Intent label | Plan title, step label, receipt | Roll in the same line box; width changes only to the right, clock is pinned right |
| Head slot | Stroke | Commit keyframe starts at the slot's live scale and opacity |
| Rail | Answer text | Rail out of flow, fades 100ms over the first words; never collapses above content |
| Open mark | Receipt glyph | Slash plus green layer; the mark stays exactly where it was |
| Placeholder bar | Line of text | Same box; bar fades 100ms, words fade 100ms |
| Queued cell slot | Value | Slot fades out 100ms, value fades in 150ms at +100, in the same cell box |
| Micro wave | Closed group | Each stroke continues from its live wave position to full |
| Micro mark | Control icon | Crossfade in the same 16px slot, 150ms |
| Ledger controls | Result action | Stacked in one grid cell, crossfade 150ms |
| Hero | Page | Hero fades 150ms out while the page fades 150ms in at its final position |

---

## 8. Performance rules

1. Only `transform` and `opacity` animate. Colour changes are instant swaps or two-layer crossfades. Verified in the prototype CSS; enforce in `tests/motion-tokens.test.mjs` by rejecting `@keyframes` that touch any other property inside loader files.
2. One running infinite animation per turn, card and row; at most 3 per list region plus its header. Test: `el.getAnimations({ subtree: true })` filtered to `iterations === Infinity` and `playState === 'running'` is at most 1 per turn. The prototype shows the live count under the composer; a full multi-step run never exceeds 1.
3. Loops pause when off screen (`IntersectionObserver`, `animation-play-state: paused`) and the browser pauses them in hidden tabs.
4. The green layer never runs loops (`.ink.done .st { animation: none }`); hidden layers cost nothing.
5. No per-character nodes. Per-word spans only while streaming, merged back to text 300ms after the stream ends.
6. Stream writes are batched to one DOM write per `requestAnimationFrame`.
7. Layout is read once per transition at most: the rail's `offsetTop` before it leaves the flow. No reads inside loops.
8. `will-change` is not set by default; the elements are 16px. Set `will-change: transform` only on the 48px hero mark while it animates.
9. The mark is about 15 spans. A 200-row table never renders 200 marks: queued cells are a single span, and only working cells (at most 3) animate.

---

## 9. Accessibility

- The turn container has `aria-busy="true"` while working. One polite live region per thread announces the intent label, each step's past-tense label, needs-you, failure, stop and the receipt, once each. The mark itself is `aria-hidden`; every state is also in words.
- Controls showing the micro mark set `aria-busy="true"` and keep their accessible name; the result is announced by the toast or status line, not by the mark.
- Disabled Approve while writing uses `aria-disabled` with the reason "Still writing" in its tooltip and description.
- Stop is always one key away: Esc in the thread, Stop button in the composer, effective in one frame.
- Forced colours: strokes are backgrounds, so the loader sets `forced-color-adjust: none` and paints strokes in `CanvasText`, the closed layer in `Highlight` (in the prototype).
- The clock ticks every 5 seconds under Reduced to cut churn for magnifier and vestibular users.
- Nothing flashes more than 3 times a second: the fastest repeating change is the reduced stepped wave at 3.3 changes per second on a 1.5px stroke at low contrast change (30% to 100% opacity), well under the flash area threshold.

---

## 10. Copy for loader states

Verb plus object while working, past tense when done, the tool named when it fails. Numbers as digits, Geist Mono for counts and durations.

| State | Pattern | Example |
|---|---|---|
| Intent, first frame | {Verb}ing your {object} | "Reading your Northstar deals" |
| Run title | Imperative of the request | "Prep for the Northstar Bio call" |
| Step running | {Verb}ing {count} {object} | "Reading 18 replies from Northstar" |
| Step done | {Verb}ed {count} {object} | "Read 18 replies from Northstar" |
| Stall | Still waiting on {tool} | "Still waiting on HubSpot" |
| Needs you | Needs you: {action} | "Needs you: approve 3 emails" |
| Failed | {Tool} did not answer. {k} of {n} steps done. | "Gmail did not answer. 1 of 3 steps done." |
| Retry | Retry {tool} | "Retry Gmail" |
| Stopped | Stopped at {t}. Nothing was sent. | "Stopped at 3.0s. Nothing was sent." |
| Receipt, run | {n} steps in {t} | "4 steps in 4.3s" |
| Receipt, reply | Answered in {t} | "Answered in 1.4s" |
| Card writing | Writing draft | |
| Card done | Draft ready | |
| Ledger done | {Verb}ed {n} {objects} in {t}. None sent yet. | "Drafted 40 emails in 6.1s. None sent yet." |
| Disabled reason | Still writing | |

Durations under 10s show one decimal ("4.3s"), under a minute whole seconds ("42s"), then `m:ss` ("1:04").

---

## 11. Build map for the rebuild (shadcn, Tailwind v4)

| Piece | File (proposed) | API |
|---|---|---|
| `Tally` | `src/components/ai/tally.tsx` | `size: 12 \| 14 \| 16 \| 28 \| 48`, `mode: 'count' \| 'wave'`, `strokes: 0..4`, `slot: boolean`, `state: 'working' \| 'needs' \| 'failed' \| 'stopped' \| 'done'`, `tone?: 'ai' \| 'current'`. Renders 2 layers of 4 spans plus slash; `data-state`, `data-mode` drive CSS |
| `StepNode` | `src/components/ai/step-node.tsx` | `state: 'queued' \| 'running' \| 'done' \| 'needs' \| 'failed' \| 'stopped' \| 'skipped'` |
| `WorkRail` | `src/components/ai/work-rail.tsx` | `steps: { id, now, past, meta?, tool, state }[]`, `open`, `onToggle`; owns the beat queue |
| `TurnHead` | `src/features/chat/turn-head.tsx` | Reads `chatPhase(chat)` (01 §9) so badge, composer slot, Recents and the screen reader agree |
| `RollText` | `src/components/ai/roll-text.tsx` | Keyed children; old line out, new line in, both in one grid cell |
| `AiCell` | `src/components/data-table/ai-cell.tsx` | `state: 'queued' \| 'working' \| 'filled' \| 'empty'` |
| Hooks | `src/lib/motion/` | `usePhaseLock(ref)`, `useBeatQueue(gap = 100)`, `useDelayedFlag(300)`, `useMinVisible(ms)`, `useLoopBudget(regionRef, 3)` |
| Styles | `src/tokens/motion.css`, `src/components/ai/tally.css` | Keyframes `tally-write`, `tally-commit`, `tally-breath`, `tally-slash`, `tally-wave`, `tally-step`; reduced and off under `[data-motion]` |
| Tailwind | `@theme inline` | `--animate-tally-breath: tally-breath var(--duration-loop) var(--ease-breath) var(--phase, 0ms) infinite`; utilities only expose the tokens, never raw durations |

`Button` gets `loadingMark` for AI actions (renders `Tally mode="wave"` in the icon slot after 300ms); `loading` keeps the neutral `Spinner` for plain I/O.

---

## 12. Checks a reviewer or test can run

| Check | How |
|---|---|
| Turn head within one frame of Enter | Prototype readout "Turn on screen after send" (measured from the event timestamp to the next animation frame); in app, a Playwright trace asserts the node exists in the frame after keydown |
| No timer-drawn slash | Code search: `close(` is only called from a resolved promise or a store event, never from `setTimeout` without one |
| One loop per turn | `getAnimations` count, as in §8.2 |
| No loop outlives its state | No running animation on an element whose `data-state` is `done`, `failed`, `stopped` or `needs` |
| Only transform and opacity | Stylelint rule on loader keyframes |
| Reduced snapshot shows every state | Screenshot the prototype's section f, and each app surface, with `data-motion="reduce"` |
| No "Thinking" past 300ms | Copy lint on loader labels |
| No horizontal scroll at 390px | Prototype verified: `scrollWidth` 390 at 390 |

---

## 13. Open questions for the lead architect

1. Amend PLAN P4 and 06 §4.9 to allow-list the Tally loops (slot breath, count wave, working cell; 1200ms, phase locked, state driven) and per-word 100ms fades, and add `--duration-loop` and `--ease-breath` to `motion.css`. Without this the family cannot ship.
2. 05 §4.3 sets `--state-working` to blue (`#2E90FA` family). With the Tally, "working" is violet everywhere Raya works. Proposal: alias `--state-working` to `--ai` so the agent status dot and the loader agree, and blue stays for info only.
3. The 6px working dot in 06 §4.3 and §4.5: retire it in AI surfaces in favour of the 12px wave and the still slot, or keep it for the collapsed sidebar status card only?
4. Parallel steps: if two steps run at once, the rail shows two running nodes. Proposal: only the first breathes; the second shows a still slot. Confirm with the flows owner (02 open question 4).
5. Should the static closed Tally replace the check icon in Recents and the Activity log as the "finished job" glyph? The prototype header uses it that way; it is the strongest reuse of the mark outside chat.

---

## 14. What the prototype shows

| Section | Contents |
|---|---|
| 0. Anatomy | 96px construction view on a grid with Commit stroke, Close, Needs you, Failed, Stopped, Reset; size strip 12 to 48px |
| a. Micro | Waves at 12, 14, 16px in violet and currentColor; Draft follow-up (secondary), Run play (primary, currentColor), Review 13 changes (AI chip), a fast save that never shows a loader, and a failing Gmail sync |
| b. Step | Every node state; a live 4-step rail that loops |
| c. Message | A working chat: 5 scenarios (quick answer, multi-step run, 8s stall, needs you with approval card, tool error with Retry), Esc and Stop, live readouts for time to first frame and running loops |
| d. Hero | 40-item ledger with Stop and Replay; first-load hero with a slow and a fast load |
| e. Cards and cells | Draft card writing into fixed lines with a disabled Approve, an agent row, and a 6-row column enrichment |
| f. Side by side | Full, Reduced and Off for each variant |

Verified headless in Chrome at 1280 x 800 (light and dark) and 390 x 844: no script errors, no horizontal scroll, at most 1 running loop in the thread through every scenario.

Limits: timings of network events are simulated; the "Turn on screen" readout includes the browser's own input latency; Google Fonts load from the network (offline, the page falls back to system fonts with the same layout).
