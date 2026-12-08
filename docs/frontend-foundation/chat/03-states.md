# 03. Chat states and loading choreography

Owner: motion and interaction design. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: planning only. Nothing under `src/`, `tests/` or config was changed.

House rules for this file and every string it specifies: no em dashes, sentence case, no emoji, digits for numbers, no exclamation marks, buttons at most 3 words, toasts one sentence at most 60 characters (PLAN §9.5).

Inputs: `01-inventory.md` (43 states and 20 indicators as they are today, problems P1 to P26), `02-research.md` (principles C1 to C14, Tally plus Rail recommendation, tokens §5.2, reduced motion §5.3), `../PLAN.md` §4.2 colour, §4.6 motion, §7.E conversation, §9.1 loading, `../audit/06-interaction-motion.md` §4.5 and §4.8, `../audit/08-flows-state-ai.md` §0 (AI colour, composer recovery, 10s send window, undo model), `src/chatLife.js`, `src/genui/Surface.jsx`, `src/rayaLive.js`, `docs/product-principles.md`, `docs/messaging-and-lifecycle.md`, screenshot `images/13.png`.

Assumption carried from 02 (open question 2 there): **Tally is the signature, Rail is the structure.** If the lead architect picks another direction, sections 2.2 and 2.5 change their glyph; every state, timing and copy line in this file stays.

Colour, confirmed now that 08 exists (08 §0.7): **violet `--ai`** (`#6941C6` light, `#B9A6FF` dark, `--ai-soft` `#F4F3FF` / `#1E1838`) marks what Raya is doing or proposes. **Green `--primary`** (`#0A7A45` light, `#3DD68C` dark) is primary action and success only. **Amber `--warning`** (`#B54708` text, `#DC6803` mark) is "needs you". **Red `--destructive`** (`#C9342C`) is failure. Grey `--muted-foreground` is stopped, queued and future.

---

## 0. Decisions in one screen

1. **One turn, one phase.** Every surface (Home, `#/chat/:id`, side panel, agent chat, team thread) runs the same turn machine and reads one derived value, `turnPhase`. The header badge, composer slot, Recents row, tab title and screen reader all read it, so they can never disagree again (fixes 01 P7).
2. **Commit in one frame, label in 100ms.** Enter puts the user's bubble, an empty turn and the Stop control on screen in the same frame. Within 100ms the turn shows the Tally mark and a real label from local intent ("Looking at Northstar Bio"). Home no longer leaves the page through a route hold: the composer drops into the dock and the thread grows above it (fixes P1, P3).
3. **One breath per turn.** There is exactly one looping animation in a live turn, the **breath** (opacity 1200ms). It lives wherever the work is right now: the Tally's next slot, the running rail node, the end of streaming text, the field a card is filling. It never runs in two places, and it dies the frame its state resolves.
4. **Four loader variants, no fifth.** V1 inline caret (the **nib**), V2 step rail, V3 card skeleton, V4 signature loader (the **turn head**: Tally mark, label, clock, Stop). Typing dots, ghost bubbles, shimmer, blur, spinning marks and the 4-phase "Thinking, Spawning, Scaffolding, Working" trace are deleted (P8, P9, P17, P18).
5. **The composer never locks.** While Raya works you can type. Enter **steers** the run while it is still deciding or working (planning, running tools); Enter **queues** the next turn while the final answer streams or while offline. `Alt Enter` always queues. Stop sits beside Send when both apply (fixes P5, P14).
6. **Time is honest and visible.** A Geist Mono clock appears at 2s. At 8s with no new event the label names what it waits on. At 10s the turn offers "Run in background". A job known to be long goes to the background at plan time without asking.
7. **Nothing approvable while incomplete.** A card's Approve is disabled with the reason "Still writing" until the card's last field lands (C9).
8. **Approvals pause only what depends on them.** Independent steps keep running while a draft waits (answers 02 open question 4). The turn reads "Waiting on you" only when everything left is blocked on the person.
9. **Collapse what is out of view, never what is in view.** Nothing above the reading line moves while the user reads. The rail compacts to a receipt only when it is off screen or the next turn starts; decided cards keep their height through the 10s Undo window.
10. **Reduced motion is a designed variant.** Same states, same order, same words. Travel and loops become state swaps, the breath becomes a static hollow slot plus a text count, the clock ticks every 5s (§9).

---

## 1. The model

### 1.1 Three machines in parallel

| Machine | Scope | States | Owner of |
|---|---|---|---|
| **Composer** | one per composer instance | idle, focused, typing, menu (mention, slash, plus, mode), attaching, listening, transcribing | input, drafts, send intent |
| **Turn** | one per assistant turn | sending, queued, connecting, thinking, planning, running, waiting, streaming, rendering, awaiting, decided, settled, partial, failed, stopped, background | everything Raya shows in reply |
| **Link** | one per tab | online, offline, reconnecting, resumed | network, hydration after refresh |

The composer and the link machine run concurrently with any number of turns. At most one turn per conversation is **live** (in `connecting` to `rendering`); others are `queued` behind it, `background`, or finished.

### 1.2 Events that drive the turn

The prototype replaces every `setTimeout` reply (01 §6) with a scripted event stream with these types. The real backend emits the same types. Naming follows Linear's activity taxonomy (02 §2.1).

| Event | Payload (sketch) | Moves the turn to |
|---|---|---|
| `commit` | client id, text, attachments, mentions | sending, then connecting |
| `ack` | server turn id | connecting (clears the 8s and 15s timers) |
| `thought` | one line, `visible: bool` | thinking |
| `plan` | steps `[{ id, label, kind, dependsOn }]`, `estimateMs` | planning |
| `step.start` / `step.done` / `step.fail` | step id, label tense, counts | running |
| `tool.start` / `tool.progress` / `tool.done` / `tool.fail` | tool, step id, count, unit | running (child rows) |
| `wait` | reason `auth | rate | external | credits`, `retryAt` | waiting |
| `text.delta` | text chunk, citation ids | streaming |
| `card.open` / `card.patch` / `card.close` | card type, field values | rendering |
| `elicit` | approval or question, card id, blocking step ids | awaiting |
| `final` | totals, failures | settled or partial |
| `error` | scope `turn | step | tool`, retryable | failed (or a failed child row) |
| `background` | job id | background |

Client-only events: `stop`, `steer`, `queue`, `retry`, `approve`, `reject`, `offline`, `online`, `hydrate`.

### 1.3 Phase precedence (what the badge and composer read)

A turn can be in several things at once (a draft waits while another step runs). `turnPhase` picks the highest:

`failed` > `awaiting` > `waiting` > `streaming` > `rendering` > `running` > `planning` > `thinking` > `connecting` > `queued` > `background` > `partial` > `stopped` > `settled`

`chatPhase(chat)` is the highest phase across the chat's turns, with `background` and `awaiting` surviving after the user leaves the chat.

---

## 2. Loader vocabulary

### 2.1 Variant chooser

| Variant | Name | Use when | Never when |
|---|---|---|---|
| V0 | none (pressed state only) | a local action finishes under 300ms | |
| V1 | **Inline caret (nib)** | text is streaming into a reply or card body | before the first word; after `final` |
| V2 | **Step rail** | a plan has 2 or more steps | a 1-step or no-step answer (the turn head alone is enough) |
| V3 | **Card skeleton** | `card.open` arrived and fields are still empty | a card whose type is unknown (fall back to V4 label) |
| V4 | **Signature loader (turn head)** | every live turn, from 100ms after send until `final` | after `final` (it becomes the receipt) |

### 2.2 The Tally mark (inside V4)

A 16px SVG, `viewBox 0 0 16 16`, round caps, stroke 1.75.

```
 working, 2 of 3 done          done                     failed at step 3        stopped after 2
  |  |  :                      |  |  |                  |  |  ,                 |  |
  |  |  :      (violet)       /|--|--|/  (green)        |  |  ,   (red tick)    |  |    (grey)
  |  |  :                      |  |  |                  |  |                    |  |
  ^  ^  ^ next slot breathes   slash drawn on final     short red stroke         no slash
```

- **Uprights** at x = 3, 6.5, 10, 13.5, from y 3 to 13. One upright per step done (`step.done`). A no-step answer draws 1 upright on its first token.
- **Next slot**: a faint upright (opacity 0.25 to 0.6) where the next stroke will go. It carries the breath while nothing more specific is happening.
- **Slash**: from (1.5, 11.5) to (14.5, 4.5), drawn on `final`. It means "this turn is complete", not "5".
- **More than 4 steps**: the mark keeps 4 uprights and the turn head shows a mono count ("5 of 9"). Width never changes, so nothing shifts.
- **Colour**: violet while live, green after the slash, the failed stroke red, all strokes grey when stopped, amber hold-stroke while awaiting the person.
- **Draw**: `stroke-dasharray` equal to the measured length, `stroke-dashoffset` length to 0 in 150ms `--ease-standard`. Paint cost is fine at 16px. Never scale the mark above 20px.
- **Backlog rule**: strokes draw at most one per 150ms. If 3 or more are pending (a burst of fast steps, or a reconnect), the rest appear in one 150ms draw together. Display never trails arrival by more than 300ms.
- The static mark is reused as the receipt glyph in the turn, on Recents rows, on agent job rows and in Activity, so the loader and the record of work are the same object.
- The Raya logo (spark) never animates and never appears as a loader.

### 2.3 The breath

`--breath-duration: 1200ms; --ease-breath: cubic-bezier(0.37, 0, 0.63, 1);` Opacity 0.35 to 1 to 0.35 on the host element only. Allow-listed in 06 §4.9 next to the skeleton pulse and highlight. Rules:

- Exactly one element per turn has `data-breath` at a time. A single `useBreath(turnId)` owner moves the attribute; CSS does the rest.
- It is paused by `IntersectionObserver` when off screen and by `visibilitychange` when the tab is hidden.
- When it moves, it does not restart from 0: the new host inherits the phase through a shared `animation-delay` computed from `performance.now() % 1200`, so the eye sees one pulse travelling, not a new one starting.

Breath host by phase: connecting and thinking: Tally next slot. Running: the running rail node (parent node when tools run in parallel). Streaming: nothing breathes while words arrive; the nib takes the breath after 1000ms of silence. Rendering: the card field being filled. Waiting on a service: nothing (a countdown or a named wait replaces it). Awaiting the person: nothing (waiting on a human never pulses).

### 2.4 The nib (V1)

A 2px by 0.9em bar in `--ai`, inline after the last streamed word, border radius 1px. It does not blink: blinking is typewriter theatre. It moves only because the text moves. After 1000ms with no `text.delta` it takes the breath (stall cue); the next delta returns it to solid. On `final` it fades out in 100ms `--ease-exit`. Inside a card body it is the same nib.

### 2.5 The step rail (V2)

```
 [T] Checking email and meetings          4s     Stop
  |
  o  Read the Northstar deal                      done    (green check, past tense)
  |
  *  Checking email and meetings                  running (violet node, breath)
  |    - Gmail      18 threads   done
  |    - Calendar    3 events    ...
  |
  .  Draft a nudge                                future  (hollow grey node, muted label)
```

- A 2px rail in `--border`, nodes 8px. Future: hollow grey ring, label muted, imperative ("Draft a nudge"). Running: violet filled node with the breath, label present progressive with its object ("Checking email and meetings"). Done: green check node, label flips to past tense ("Read the Northstar deal"). Failed: red node with a cross. Awaiting: amber node, label "Waiting on you". Stopped: grey square node.
- A bead does not travel between nodes. The node states change in place (100ms colour, 150ms check draw), which keeps everything on `opacity` and `transform`. The tense flip is a 150ms crossfade of two stacked labels.
- Parallel tools are child rows under their step: tool icon (14px app logo), name, a mono count that ticks as results arrive ("18 threads"), and a static status glyph (hollow ring running, check done, cross failed). Children never breathe; their parent does.
- Each step row expands (click, or Enter when focused) to its durable detail: query, sources, counts. Steps are collapsed, never deleted.
- Plan changes: an inserted step appears with opacity 0 to 1 in 200ms `--ease-enter` and the rows below it jump instantly (no height animation). A dropped step fades to 0.4 and gains "Skipped".
- On `final` the rail stays fully rendered in its past-tense state. It compacts to a single receipt line ("3 steps. 5.5s. Show work") only when it is off screen or the next turn starts, using `overflow-anchor` so nothing in view moves.

### 2.6 The card skeleton (V3)

The skeleton is the card itself at final size, with real labels and empty value slots. The layout per card type is known from `card.open.type`, so it never guesses:

| Card type | Skeleton at final size |
|---|---|
| Draft email | To (chip slot), Subject (1 bar), body (4 bars, last at 60%), footer actions disabled |
| CRM change | record name, field label, "from" value (known), "to" slot (1 bar) |
| Lead or contact list | header with mono count, N rows of fixed height (N from payload, max 5 shown) |
| Meeting slots | 3 time pills |
| Brief or doc | title bar, 3 section headings, 2 bars each |
| Chart or metric | frame with axis and the final height; values draw once complete (no partial charts) |

Value slots are neutral `--muted` bars with no pulse. The slot being filled right now carries the breath. A value replaces its bar with a 100ms opacity crossfade at the same size; long text grows the card downward only, never above the reading line.

### 2.7 The turn head (V4, the signature loader)

```
 [Tally]  Looking at Northstar Bio                         2s    [Stop]
 16px     label: verb + object, 14/20 Manrope 500, --ai    mono  ghost button, only when the composer is not showing Stop
```

- Label rules: verb plus object, at most 40 characters, present progressive while working, no "Thinking", "Working" or "Loading" visible past 300ms (C3). The label changes at most once per 250ms; faster changes are coalesced, though every step still lands on the rail.
- Clock: appears at 2000ms, Geist Mono `tabular-nums`, `--muted-foreground`, format "2s", "59s", "1m 04s". Counts from the user's send, including time spent before a refresh.
- After `final` the turn head becomes the receipt line: static Tally (green, slashed), "3 steps. 5.5s", "Show work". A no-step answer has a receipt only on hover ("Answered in 1.4s") so short replies stay clean.

---

## 3. Latency bands and the escalation ladder

Measured from `keydown` of Enter (`performance.mark('raya:send')`).

| Band | Must show | May show | Must not show |
|---|---|---|---|
| **0 to 100ms** | Pressed send (scale 0.98, 100ms). User bubble committed (by 16ms). Composer cleared, Send becomes Stop. Turn slot entered. By 100ms: Tally with breathing slot and a local-intent label | Home composer starting its drop to the dock | Any spinner, skeleton, route change or progress bar |
| **100 to 1000ms** | The label holds or is replaced by the first real event (thought, plan, first word) | Plan rail, first step running, first words | "Thinking" after 300ms; a second loop; content above the reading line moving |
| **1 to 10s** | Live rail and counts, streaming text, card fill. Clock at 2s. Stall copy at 8s if no event | Citations, card skeletons, waiting states with a countdown | A status with no object; an Approve that works on a half-written card |
| **Over 10s** | "Run in background" in the turn head from 10s. If the user leaves the chat, the turn becomes `background` silently | A mono progress count ("12 of 40 leads") | Anything that blocks the composer or the rest of the app |

Fixed timers (all from send or from the last event, never from mount; fixes P3):

| At | If | Then |
|---|---|---|
| 100ms | always | turn head visible with local-intent label |
| 2s | turn still live | clock appears |
| 3s | no `ack` | label "Still connecting" |
| 8s | no `ack` | "Raya is slow to respond." with Keep waiting and Try again |
| 8s | `ack` received but no event for 8s | label "Still waiting on {last tool or step object}" |
| 10s | turn still live | "Run in background" appears (button, 3 words max) |
| 15s | no `ack` | `failed` with "Couldn't reach Raya. Your message is saved." |
| plan time | `plan.estimateMs` over 20s | background at once, with an in-thread job card (no offer) |

Anti-flicker: a phase that would last under 150ms is not drawn (the label simply skips it). A card skeleton that has been shown stays at least 300ms before its first value crossfades in, so a fast card does not flash grey.

---

## 4. Diagrams

### 4.1 Turn machine

```mermaid
stateDiagram-v2
    direction TB
    [*] --> Sending: Enter or Send
    Sending --> Queued: a turn is live, or offline
    Queued --> Sending: live turn ends, or back online
    Queued --> [*]: cancel
    Sending --> Live: commit within 16ms

    state Live {
        [*] --> Connecting
        Connecting --> Thinking: ack or thought
        Connecting --> Planning: plan
        Connecting --> Streaming: first text
        Thinking --> Planning: plan
        Thinking --> Streaming: first text
        Planning --> Running: step.start
        Running --> Waiting: wait (auth, rate, external)
        Waiting --> Running: resolved or retried
        Running --> Rendering: card.open
        Running --> Streaming: text.delta
        Streaming --> Rendering: card.open
        Rendering --> Streaming: card.close, more text
        Rendering --> Running: card.close, more steps
        Streaming --> Running: step.start
        Running --> Awaiting: elicit (blocking)
        Rendering --> Awaiting: card.close needs approval
        Awaiting --> Decided: approve or reject
        Decided --> Running: dependent steps resume
    }

    Live --> Settled: final, no failures
    Live --> Partial: final, some failed
    Live --> Failed: blocking error
    Live --> Stopped: Stop or Esc
    Live --> Background: 10s offer taken, user left, or long plan
    Failed --> Live: Retry (same turn, no duplicate bubble)
    Partial --> Live: Retry failed part
    Stopped --> Live: Resume
    Background --> Settled: job done, notify
    Background --> Awaiting: needs you, notify
    Settled --> [*]
```

Steer is not a state: a `steer` event during `Planning`, `Running`, `Waiting` or `Awaiting` attaches the user's message to the live turn and inserts a rail node at the next step boundary. During `Streaming` or `Rendering`, Enter queues instead (§5, T1 and T7).

### 4.2 Composer machine

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Idle
    Idle --> Focused: focus
    Focused --> Idle: blur and empty
    Focused --> Typing: first character
    Typing --> Focused: cleared
    Typing --> MentionMenu: at sign
    MentionMenu --> Typing: pick, Esc, or no match and space
    Typing --> SlashMenu: slash as first character
    SlashMenu --> Typing: pick or Esc
    Focused --> Attaching: plus, drop or paste file
    Typing --> Attaching: plus, drop or paste file
    Attaching --> Typing: uploads done or removed
    Focused --> Listening: mic
    Typing --> Listening: mic
    Listening --> Transcribing: mic again or Enter
    Listening --> Typing: Esc, take discarded
    Transcribing --> Typing: text lands
    Typing --> Idle: send (text cleared, focus kept)
```

### 4.3 Link machine

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Hydrating: page load
    Hydrating --> Online: state restored, live turns resubscribed
    Online --> Offline: offline event or 2 failed pings
    Offline --> Reconnecting: online event
    Reconnecting --> Online: resubscribed, events replayed
    Reconnecting --> Offline: still failing
```

### 4.4 A typical 6 second agentic turn

Scenario on Home: the user types "Northstar Bio went quiet. Who should I nudge? Draft it." The plan has 3 steps, step 2 runs 2 tools in parallel, a short answer streams with 2 citations, then a draft email card fills and waits for approval.

```mermaid
gantt
    title One agentic turn, 0 to 6.0s
    dateFormat x
    axisFormat %S.%L
    section Composer
    Send press and commit           :milestone, 0, 0
    Home composer drops to dock     :c1, 0, 300
    Send becomes Stop               :c2, 0, 100
    Stop becomes Send               :c3, 5500, 5600
    section Turn head
    Tally plus intent label         :h1, 16, 380
    Thought line                    :h2, 380, 600
    Clock visible                   :h3, 2000, 5500
    Slash, green, receipt           :h4, 5500, 5700
    section Rail
    Plan of 3 steps renders         :r0, 420, 620
    Step 1 read the deal            :r1, 600, 1100
    Step 2 Gmail 18 threads         :r2, 1100, 2900
    Step 2 Calendar 3 events        :r3, 1100, 2300
    Step 3 draft a nudge            :r4, 3000, 5400
    section Stream
    Answer text with nib            :s1, 3000, 4400
    Citation chips                  :s2, 3600, 4150
    section Card
    Draft skeleton at final size    :k1, 4400, 4700
    Fields fill, body streams       :k2, 4450, 5400
    Approve enabled                 :milestone, 5400, 5400
    section Breath host
    Tally slot                      :b1, 16, 600
    Rail node 1                     :b2, 600, 1100
    Rail node 2 parent              :b3, 1100, 2900
    Rail node 3                     :b4, 3000, 4400
    Card field being filled         :b5, 4400, 5400
```

Frame by frame:

| t (ms) | Event | What changes on screen | Motion |
|---|---|---|---|
| 0 | keydown Enter | Send button pressed | `scale(0.98)` 100ms `--ease-standard` |
| 0 to 16 | `commit` | User bubble at the top of the column. Greeting, chips and "From your team" fade out. Composer text cleared, focus kept. URL becomes `#/chat/:id` by `history.replaceState` in the same component, no unmount | bubble opacity 0 to 1, 150ms `--ease-enter`; Home blocks opacity 1 to 0, 100ms `--ease-exit` |
| 0 to 300 | | Composer travels from the hero position to the bottom dock (FLIP: measure, then `translateY` from old to new) | `transform` 300ms `--ease-standard` |
| 0 to 100 | | Send slot becomes Stop (square icon) | crossfade 100ms, icon `scale(0.94)` to 1 |
| 16 | local intent: entity "Northstar Bio" | Turn slot enters under the bubble: Tally with breathing next slot, label "Looking at Northstar Bio" | opacity plus `translateY(4px)` to 0, 200ms `--ease-enter` |
| 380 | `ack`, `thought` (visible) | Label crossfades to the thought: "Checking who replied last" | 150ms crossfade |
| 420 | `plan` (3 steps) | Rail renders all 3 rows at once, all future | rail opacity 0 to 1, 200ms `--ease-enter`, no stagger |
| 600 | `step.start` 1 | Node 1 violet, label "Reading the Northstar deal"; breath moves to node 1; turn head label follows | node colour 100ms |
| 1100 | `step.done` 1, `step.start` 2, `tool.start` x2 | Node 1 green check, label "Read the Northstar deal". Tally stroke 1 draws. Node 2 runs with 2 child rows: Gmail, Calendar. Breath on node 2 | check draw 150ms; stroke draw 150ms; label flip 150ms |
| 1100 to 2900 | `tool.progress` | Mono counts tick: "4 threads", "11 threads", "18 threads" | none (text change only, tabular nums) |
| 2000 | timer | Clock "2s" appears in the turn head | opacity 100ms |
| 2300 | `tool.done` Calendar | Calendar row: check, "3 events" | glyph swap 100ms |
| 2900 | `tool.done` Gmail, `step.done` 2 | Node 2 check, past tense. Stroke 2 draws | 150ms |
| 3000 | `step.start` 3, `text.delta` | Node 3 runs, "Drafting a nudge to Maya Patel". Answer text begins under the rail: "Maya Patel went quiet after the 14 Nov pricing call." Nib after the last word | words opacity 0 to 1, 100ms linear, per rAF batch |
| 3600, 4100 | citation ids in deltas | Source chips "Email, 14 Nov" and "Call notes, 14 Nov" attach to the end of their sentences | opacity plus `translateY(4px)`, 150ms `--ease-enter` |
| 4400 | `card.open` draft email | Nib fades. Draft card enters at final size: To, Subject, 4 body bars; Approve disabled "Still writing". Breath on the To slot | card opacity plus 4px rise, 200ms `--ease-enter`; nib out 100ms |
| 4450 to 5400 | `card.patch` | To: "Maya Patel" chip. Subject lands. Body streams with its own nib. Breath follows the filling field | value crossfade 100ms |
| 5400 | `card.close`, `step.done` 3, `elicit` approval | Approve enabled. Node 3 check. Stroke 3 draws. Card gains "Waiting on you" in amber | 100ms; 150ms |
| 5500 | `final` | Slash draws, Tally violet to green with a spring settle. Turn head becomes receipt "3 steps. 5.5s. Show work". Stop becomes Send. ReplyBar fades in under the answer text | slash 150ms; colour 150ms; `--ease-spring` on `scale(0.96 to 1)` of the mark only; ReplyBar opacity 100ms |
| 6000 | | Settled. Badge "Needs you". Recents row shows static amber dot plus slashed Tally. Screen reader: "Raya drafted a nudge to Maya Patel. Waiting for your approval." | none |

Animations running at any moment: at most 3 short transitions plus 1 breath. Nothing animates `height`, `top`, `width`, `filter` or `box-shadow` during the turn.

---

## 5. State catalogue

Each state lists: how it is entered and left, what the user sees, the loader variant, what happens per latency band, motion with tokens, the reduced-motion variant, copy, and what the user can do. "Today" points to the 01 inventory row it replaces.

### Composer states

#### C0 Idle

| | |
|---|---|
| Enter | page load, blur with empty text, after send on Home before the dock move completes |
| Sees | Composer at rest. Placeholder by surface: Home "Ask Raya", side panel on a record "Ask about Northstar Bio", agent chat "Message Sachin", team thread "Message the team". Plus, mode pill ("Agent"), mic, Send in muted state. The "Raya can make mistakes" line moves into the composer's info popover (PLAN §9.5) |
| Loader | V0 |
| Motion | None. The rotating tips (01 L18) are removed: no ambient motion at rest |
| Reduced | Same |
| User can | focus (click, `/` on Home, `⌘K` then "Ask Raya"), attach, dictate, switch mode |
| Exit | focus to C1 |
| Today | 01 rows 1 to 3 |

#### C1 Focused

| | |
|---|---|
| Enter | focus |
| Sees | Border `--border` to `--border-strong`. Keyboard focus adds the 2px `--ring` outline (PLAN §4.2). If a recovery copy exists, the text is already there (08 §3.5) and the thread row says "Draft" |
| Loader | V0 |
| Speed lever | on focus with a non-empty draft or after the first character, prewarm the turn connection (open the event stream, fetch the session token) so `ack` arrives sooner |
| Motion | border colour 100ms `--ease-standard` |
| User can | type, `↑` in an empty composer edits the last queued message (or recalls the last sent text as a new draft) |
| Exit | first character to C2; blur with empty text to C0 |

#### C2 Typing

| | |
|---|---|
| Enter | text length over 0 |
| Sees | Send turns `--primary` (100ms). The box grows with content up to 200px, instantly (no height transition). Draft autosaves after 800ms idle to `raya:composer:v1:<user>:<thread>` (08 §2.2). After 400ms of no typing, an optional **route hint** fades in under the box: "Goes to Sachin, Outbound" (open question 3) |
| Loader | V0 |
| Motion | Send fill 100ms; route hint opacity 150ms, never re-animates while it stays the same |
| Copy | Ask only mode shows a quiet tag inside the box: "Ask only. Changes nothing." |
| User can | Enter send, `Shift Enter` newline, `@` mention, `/` command, paste or drop files, mic |
| While a turn is live | the slot shows Send and a smaller Stop beside it. Enter steers or queues (see T1). Placeholder while live: "Add to this run" during planning and running, "Message Raya" during streaming |
| Exit | send to C0 (focus kept) and starts T0; cleared to C1 |
| Today | 01 row 4; fixes the composer lock (P5) |

#### C2a Mention menu

| | |
|---|---|
| Enter | `@` after a space or at start |
| Sees | Popover anchored to the caret. Groups: People, Companies, Deals, Teammates, Files, max 5 each, faces and logos at 20px. Opens **downward on Home** (composer sits high) and upward in the docked composer; Radix collision handling flips it rather than clipping (fixes P20) |
| Loader | V0. Results come from the local index; if a remote search is needed, the list shows local matches at once and appends remote ones without moving the highlighted row |
| Timing | open in 1 frame; filter per keystroke under 16ms; remote append within 300ms or not at all |
| Motion | enter opacity plus `scale(0.97)` from the caret origin and 4px travel, 150ms `--ease-enter`; exit opacity 100ms |
| Copy | empty: `No match for "acm"` |
| User can | `↑` `↓` move, Enter or Tab pick, Esc closes the menu only (keeps text). A pick becomes an atomic token chip; Backspace deletes the whole token. Picking a record prefetches its context so the first step is faster |
| Exit | pick, Esc, space after no match |
| Today | 01 row 6 |

#### C2b Slash menu

| | |
|---|---|
| Enter | `/` as the first character |
| Sees | Commands and skills in one list: `/brief`, `/draft`, `/repeat`, skills by name, then `/help`, `/clear`. Each row: name, one-line purpose (max 6 words), `Kbd` hint where one exists |
| Motion, timing, keys | as C2a |
| Copy | empty: "No command" |
| Exit | pick inserts the command chip and keeps typing; Esc closes |
| Today | 01 row 5 |

#### C3 Attaching files

| | |
|---|---|
| Enter | plus menu Upload, drop, paste |
| Sees | **Drag over**: the composer border becomes 2px dashed `--border-strong` and the text area shows "Drop to attach" (no full-page overlay). **On drop**: a chip per file appears at once above the text: type icon, name (truncated middle), size in mono, and a 14px determinate progress ring. **Done**: ring swaps to the type icon. **Failed**: chip border `--destructive`, reason inline |
| Loader | progress ring (determinate only; driven by upload progress, not a loop) |
| Bands | under 300ms: no ring, chip appears done. 300ms to 10s: ring. Over 10s: chip adds mono "38%" |
| Motion | chip enter opacity plus `scale(0.97)`, 150ms; ring `stroke-dashoffset` follows real progress; icon swap 100ms crossfade |
| Copy | "Too big. Max 25 MB", "Can't read .exe files", while sending with an upload pending the bubble tag reads "Sends when 1 file finishes" |
| User can | keep typing; send while uploading (the turn waits on the upload as its first step, it does not block the composer); remove a chip (×, or Backspace on an empty composer removes the last chip) |
| After send | parsing is a real rail step: "Reading Q3-pipeline.csv" with "1,204 rows" as the mono count |
| Today | 01 rows 8, 9 |

#### C4 Voice listening

| | |
|---|---|
| Enter | mic button, or `⌘ Shift M` (keymap owner to confirm) |
| Permission | first use shows "Allow the mic to dictate" under the box while the browser prompt is open; denied: "Mic is blocked. Allow it in site settings." with no retry loop |
| Sees | Existing text stays. The mic becomes a filled stop control. A 5-bar level meter sits left of the mic, in `--foreground` (it is the user's voice, not AI). A mono timer "0:07". Interim words appear at the caret in `--muted-foreground`; finalised words turn `--foreground` |
| Loader | the level meter (driven by real amplitude, not a loop; silence is flat bars) |
| Motion | bars `scaleY` from amplitude at up to 30fps, `transform-origin: bottom`; interim to final colour 100ms |
| Reduced | one bar with 3 opacity steps (quiet, speaking, loud) plus the word "Listening"; timer ticks every second (it is information, not motion) |
| Copy | "Listening"; at 50s: "10s left"; silence for 8s: "Didn't catch that." |
| User can | mic again or Enter: stop and keep the text (never sends); Esc: discard this take only; keep typing is not possible while listening (keys go to the stop shortcuts) |
| Exit | to C5 when the engine needs a final pass; straight to C2 when interim results were already final |
| Today | 01 row 11, P23 |

#### C5 Transcribing

| | |
|---|---|
| Enter | stop of a take that still needs a server pass |
| Sees | A chip in the box: "Transcribing 0:12" with the breath on the chip. Text area stays editable |
| Bands | under 300ms: no chip, text lands. 300ms to 5s: chip. Over 5s: "Still transcribing" with Cancel |
| Motion | when the text lands it is inserted at the caret and selected-looking for 1200ms (`--duration-highlight`, `--accent` background fade), so the user sees exactly what was added |
| User can | keep typing around it; Cancel |
| Exit | text lands to C2; failure: "Couldn't transcribe. Try again." and the take is kept for 1 retry |

### Turn states

#### T0 Sending (optimistic user bubble)

| | |
|---|---|
| Enter | Enter or Send with text or files |
| Sees | The user's bubble, with mention tokens, record chip and file chips, at the end of the thread in the same frame. Composer cleared, focus kept. Send becomes Stop. Thread scrolls so the bubble's top sits about 72px below the header (the answer will grow under it, not push it away) |
| Loader | none yet; T2 starts in the same frame |
| Timing | bubble in DOM by 16ms (`raya:commit` mark). No network wait before it. The chat id is created on the client |
| Motion | bubble opacity 0 to 1 plus `translateY(4px)` to 0, 150ms `--ease-enter` |
| Home specifics | greeting, chips and team rows fade out 100ms; the composer drops to the dock (§4.4); no `PageGuard` hold on chat routes |
| Reduced | bubble appears with a 100ms fade; the Home composer jumps to the dock with a 100ms crossfade |
| User can | Stop at once (the bubble stays, marked "Not sent" if the server never got it) |
| Exit | to T2 in the same frame, or to T1 |
| Today | 01 rows 12, 13; fixes P1 |

#### T1 Queued

Two causes, one look.

| | |
|---|---|
| Enter | (a) send while a turn is streaming, or `Alt Enter` at any time while live; (b) send while offline; (c) server says the agent is busy with another job |
| Sees | The bubble renders after the live turn with a 1px dashed `--border-strong` outline and a small mono tag with a clock icon: "Sends next" (a), "Sends when online" (b), or, under the bubble, "Sachin is finishing another job. Yours is next." (c). Multiple queued messages stack in order, numbered "Sends 2nd" |
| Loader | none (queued work is not running; nothing breathes) |
| Bands | (c) over 10s shows the position and an estimate if the server gives one: "2nd in line" |
| Motion | enter as T0; when it starts sending, the dashed outline crossfades to solid (150ms) and the tag fades out (100ms) |
| Reduced | same without travel |
| User can | Send now (stops the live turn, keeps its partial output, sends this), Edit (`↑` from an empty composer), Remove (×, 8s Undo) |
| Exit | to T0 when its turn comes; removed |
| Today | not present; composer was disabled instead (P5) |

#### T2 Connecting

| | |
|---|---|
| Enter | commit |
| Sees | Turn head under the user bubble: Tally with the breathing next slot and a **local-intent label** computed on the client from mentions, record context and keywords: "Looking at Northstar Bio", "Reading your pipeline", "Checking your calendar", "Opening Q3-pipeline.csv". No match: "On it" |
| Loader | V4 |
| 0 to 100ms | turn head visible |
| 100 to 1000ms | label holds; a typical `ack` arrives here |
| 1 to 10s | 2s clock; 3s "Still connecting"; 8s "Raya is slow to respond." with Keep waiting and Try again |
| Over 10s | 15s: to T13 Failed with "Couldn't reach Raya. Your message is saved." |
| Motion | turn slot enter 200ms `--ease-enter`; breath on the Tally slot |
| Reduced | Tally static with a hollow dashed next slot; label as text |
| User can | Stop, steer (adds to the request before work starts), queue |
| Exit | first `thought`, `plan` or `text.delta` |
| Today | 01 row 14 "Thinking" with dots |

#### T3 Thinking

Two variants, same slot.

| | |
|---|---|
| Enter | `thought` event |
| Without visible reasoning | The turn head label switches from the intent label to the thought's summary only if the server sends one (`visible: false` thoughts change nothing on screen). The Tally slot keeps breathing |
| With visible reasoning | One ephemeral **thought line** under the turn head in `--muted-foreground` 13/20, max 60 characters, the newest replacing the previous with a 150ms crossfade. Only 1 line is ever visible. A "Show reasoning" toggle opens the full list (static, durable). On exit it collapses to a receipt chip "Thought for 4s" that reopens the list |
| Loader | V4 |
| Bands | under 150ms: skipped entirely (no flash). 1 to 10s: thought lines update at most once per 250ms. Over 10s: "Run in background" offer applies |
| Copy | thought lines are short model-written summaries in Raya's voice: "Checking who replied last", "Comparing 3 renewals by close date". Never "Let me think", "Hmm", "Analysing" |
| Motion | crossfade 150ms `--ease-standard`; nothing else moves |
| Reduced | lines swap with no fade |
| User can | Stop, steer, queue, open reasoning |
| Exit | `plan`, `step.start` or `text.delta` |
| Today | replaces "Thinking", "Shaping the answer", WorkTrace phases (01 rows 14, 15, 32; P4) |

#### T4 Planning steps

| | |
|---|---|
| Enter | `plan` with 2 or more steps (1 step: no rail, the turn head label becomes the step) |
| Sees | The rail (V2) with every step as a future row, all at once. Turn head: "Planned 3 steps" for at most 250ms, then the first step's label |
| Loader | V2 plus V4 |
| Bands | usually under 300ms before the first `step.start`; if `plan.estimateMs` is over 20s the turn goes straight to T17 Background with the plan as the job card |
| Motion | rail opacity 0 to 1, 200ms `--ease-enter`, no stagger (06 §4.8) |
| Reduced | rail appears at once |
| Copy | step labels are imperative while future, 2 to 6 words, each with an object: "Read the Northstar deal", "Check email and meetings", "Draft a nudge" |
| User can | Stop, steer (a steer before step 1 replans: the rail rows crossfade to the new plan in 150ms) |
| Exit | `step.start` |

#### T5 Running tools (one or many, parallel)

| | |
|---|---|
| Enter | `step.start`, `tool.start` |
| Sees | One tool: the running rail node with its label "Reading 18 email threads" and a mono count. Many in parallel: the parent node with child rows (app icon, tool name, mono count, status glyph). Turn head label mirrors the running step; with 2 or more steps running at once it reads "Running 2 steps" |
| Loader | V2 plus V4 |
| 0 to 100ms per step | node turns violet; label present tense |
| 100 to 1000ms | counts tick as `tool.progress` arrives |
| 1 to 10s | clock; at 8s with no `tool.progress`: "Still waiting on Gmail" on that child row and the turn head |
| Over 10s | "Run in background"; counts carry the sense of progress ("212 of 400 contacts") |
| Step done | node check draws (150ms), label flips to past (150ms), a Tally stroke draws (150ms), breath moves to the next running node |
| Motion | colour 100ms, check `stroke-dashoffset` 150ms, label crossfade 150ms. Counts never animate (no count-up), they just change in tabular nums |
| Reduced | node states swap instantly; the turn head adds a text count "2 of 3" |
| Copy | step present / past pairs: "Reading" / "Read", "Checking" / "Checked", "Drafting" / "Drafted", "Updating" / "Updated", "Finding" / "Found". Tool child rows: "{App} {count} {unit}": "Gmail 18 threads", "Salesforce 1 deal", "Web 6 pages" |
| User can | Stop (halts every running tool), steer, queue, expand any step to see the query and results |
| Exit | all steps done; `wait`; `elicit`; `card.open`; `text.delta`; `error` |
| Today | 01 rows 19, 24, 32, 34; fixes "badge says Done while tools run" (P7) |

#### T6 Waiting on a connector, rate limit or credits

| | |
|---|---|
| Enter | `wait` event on a step |
| Variants | **auth**: a connector needs sign-in. **rate**: a service is throttling. **external**: waiting on a long remote job (enrichment provider, CRM bulk API). **credits**: the workspace is out of credits |
| Sees | The affected rail node turns amber (auth, credits: needs the person) or stays neutral grey with a mono countdown (rate, external: needs time). Independent steps keep running; the turn head shows the wait only when nothing else is running |
| Loader | V2 plus V4. No breath on a wait: a countdown or a button replaces the pulse |
| Bands | rate: countdown from `retryAt`, then auto-retry; if `retryAt` is over 60s away, offer background. external: elapsed clock on the row; over 10s offer background |
| Copy | auth: "Gmail needs you to sign in again." button "Reconnect". rate: "HubSpot is busy. Retrying in 12s" link "Skip HubSpot". external: "Waiting on Apollo enrichment 34s". credits: "Out of credits. 2 of 4 steps done." button "Add credits" |
| Motion | node colour 100ms; countdown digits change in tabular nums |
| Reduced | same (no motion in this state) |
| User can | Reconnect (opens the connect sheet; on return the step resumes with no re-send), Skip (marks the step skipped, turn continues, final becomes partial), Stop, background |
| Exit | resolved to T5; skipped; stopped |
| Today | 01 rows 30, 37 (P25 copy) |

#### T7 Streaming text

| | |
|---|---|
| Enter | first `text.delta` |
| Sees | Prose in the reply column under the rail (or directly under the turn head with no rail). The nib follows the last word. Citation chips attach to the sentence they support as it completes. Markdown is structure-aware: bold, links and inline code render only once closed; list items land whole; tables land row by row; code blocks land whole at the closing fence with a fixed-height placeholder while open |
| Loader | V1 plus V4 (turn head label fades to just the Tally and clock: the words are the progress) |
| Pacing | network chunks buffer and flush once per animation frame. Words fade in at 100ms opacity, linear, each when it arrives. If arrival exceeds 60 words per frame batch, fades are skipped for that batch (display never trails arrival) |
| Scroll | auto-follow only while the user is within 60px of the bottom. A scroll up stops following and shows a "Jump to latest" pill above the composer with a mono count of new lines. Content above the nib never moves (C7) |
| Bands | 1s of silence: the nib breathes. 8s of silence: turn head "Still writing" |
| Reduced | text appears per sentence without fades; nib static; still streams |
| Copy | none added by the UI |
| User can | Stop (keeps every word so far), queue (Enter during streaming queues; the queued bubble offers "Send now"), copy a finished paragraph, read citations |
| Exit | `card.open`, `step.start`, `final`, `error` |
| Today | replaces bubble stagger and blur (P2, P6, P18) |

#### T8 Rendering a generative UI card

| | |
|---|---|
| Enter | `card.open` with a known type |
| Sees | The card at final size with real labels and empty value slots (V3), its header naming provenance: Tally glyph in violet plus "Drafted by Raya" or "Suggested by Sachin". Footer actions visible and disabled; hovering or focusing Approve shows "Still writing". Values crossfade in as `card.patch` arrives; long bodies stream with their own nib |
| Loader | V3 plus V4 |
| Bands | under 300ms to fully filled: the card appears filled (no skeleton flash). 300ms to 10s: skeleton then fill. Over 10s: unusual for one card; turn head "Still writing the draft" |
| Motion | card enter opacity plus `translateY(4px)`, 200ms `--ease-enter`; value crossfade 100ms; breath on the slot being filled |
| Reduced | card appears at once with fields empty; values swap in without fades |
| Rules | a partial card is never approvable, copyable as final or sendable. Charts render whole once complete. Lists show the mono total in the header from `card.open` so the skeleton row count is right |
| User can | Stop (the card keeps its partial fields and a "Stopped. Not saved." footer), scroll, read |
| Exit | `card.close` to T9 if it needs a decision, else back to T5 or T7 |
| Today | genui is Build only (01 S8); this brings it into every chat |

#### T9 Awaiting the user (approval or question)

| | |
|---|---|
| Enter | `elicit` (approval for a draft, CRM change or send; or a question with choices; or a connector ask) |
| Sees | **Approval**: the complete card with an amber "Waiting on you" tag; Approve is green primary, plus Edit, Reject and Later (menu). **Question**: lettered choices as buttons under one line of question. Turn head: if other steps still run, it keeps their label and the rail node for this card is amber; when everything left depends on the person, the turn head reads "Waiting on you" and the Tally shows a static amber hold-stroke in the next slot. A "1 waiting" pill appears above the composer when the card is out of view |
| Loader | none (waiting on a person never pulses) |
| Bands | n/a; no timers. After 24h the card stays; nothing expires silently |
| Motion | amber tag opacity 150ms; the pill enters 150ms |
| Reduced | same without travel |
| Keys | focus never jumps to the card. Clicking the pill or `⌘ J` (keymap owner to confirm) focuses the card. On a focused card: `A` approve, `E` edit, `R` reject (06 §4.5; ignores key repeat) |
| Copy | Approve labels: "Approve and send" (email), "Approve" (CRM change), "Book it" (meeting). Reject is always "Reject". Defer is "Later" (one word for "not now" across the app; fixes P26) |
| User can | approve, edit in place, reject, defer, keep chatting (the composer stays live; typing a correction steers the draft: "make it shorter" rewrites the card in place, see T7 and T8) |
| Exit | decision to T10 |
| Today | 01 rows 26, 27, 29, 35 |

#### T10 Approved or rejected feedback

| | |
|---|---|
| Enter | approve, reject, later |
| Sees | **Approve and send**: the card keeps its height (no layout shift). The footer becomes a status strip: green check, "Sending to Maya Patel", Undo, and a 10s countdown ring (08 §5.4). The body dims to 60% so the user can still spot a wrong name. At 10s the strip reads "Sent 12:41" and the card compacts to one line only when it is off screen or the next turn starts. **Approve (CRM)**: strip "Updated close date on Northstar Bio", Undo 8s. **Reject**: strip in `--muted-foreground` "Rejected. Nothing was sent.", Undo 8s, body dims to 40%. **Later**: strip "Moved to Review", link "Open Review" |
| Loader | the send-window countdown ring (allow-listed, 10s linear, `stroke-dashoffset`) |
| Timing | button press feedback in 1 frame; strip within 100ms; toast mirrors the strip only when the card is off screen (no double feedback) |
| Motion | button `scale(0.98)` 100ms; check draws 150ms with `--ease-spring` settle on the icon only; strip content crossfade 100ms; body dim opacity 150ms |
| Reduced | check appears; ring replaced by a mono countdown "Sending in 9s" |
| Screen reader | assertive for send ("Sending to Maya Patel. Undo available for 10 seconds."), polite for others ("Approved. 2 waiting.") |
| User can | Undo (returns to T9 with edits intact), `⌘Z` |
| Exit | window ends; if dependent steps were blocked, the turn resumes (T5) and the rail node turns green |
| Today | 01 row 28; fixes the snap (P13) and the 5s / 15s mismatch (08 G13) |

#### T11 Settled (complete)

| | |
|---|---|
| Enter | `final` with no failures |
| Sees | Tally slash draws, mark turns green with a spring settle, then stops forever. Turn head becomes the receipt "3 steps. 5.5s. Show work". Nib fades. ReplyBar appears under the final text only now (Copy, Read aloud, Good, Bad, Retry, and "just now"; fixes P11). Suggested next steps, at most 2, as chips |
| Loader | none |
| Motion | slash 150ms `--ease-standard`; colour 150ms; `--ease-spring` on the mark's `scale(0.96)` to 1 over 300ms; ReplyBar opacity 100ms; chips opacity 150ms, no stagger |
| Reduced | slash and colour swap instantly; ReplyBar appears |
| Screen reader | one polite summary of the outcome, not the steps: "Raya answered. 3 steps." or the card's outcome sentence |
| User can | Retry (regenerates in place, no duplicate user bubble; the old answer stays as "Version 1 of 2" with arrows), edit the question (`↑` on the bubble: edit and resend replaces this turn, with an 8s Undo that brings the old one back), copy, rate, open "Show work" |
| Exit | next turn |
| Today | 01 rows 16, 17, 20 |

#### T12 Partial success

| | |
|---|---|
| Enter | `final` where 1 or more steps or tools failed or were skipped, and something useful was produced |
| Sees | Slash draws in green over the good strokes; failed strokes stay red. Receipt: "3 of 4 done. Calendar didn't answer." with "Retry Calendar". The answer text says what it could not use ("I couldn't check meetings, so this misses anything booked after 1 Dec.") |
| Loader | none |
| Motion | as T11; the red stroke does not animate |
| Reduced | as T11 |
| Copy | always "{done} of {total} done." plus the blamed service and what it means; never "Something went wrong" (C11) |
| User can | Retry the failed part only (it re-runs that step and patches the answer in place, marked "Updated"), accept as is, Stop has no meaning here |
| Today | not present |

#### T13 Error with retry

| | |
|---|---|
| Enter | `error` with scope `turn`, or a blocking step failure, or T2 15s timeout |
| Sees | Turn head: red tick in the Tally's current slot (static), label replaced by the reason. Completed steps stay green and their results stay usable. Partial text stays with a "Stopped here" tag. Buttons: "Try again" and, where it applies, the fix ("Reconnect", "Skip Gmail") |
| Loader | none; the pressed retry button shows its own spinner only after 300ms (`useDelayedFlag`) |
| Copy | network mid-turn: hands over to N1 Offline instead of an error. Tool: "Gmail didn't answer. Nothing was sent." Model or server: "Raya hit an error. Your message is saved." Timeout: "Couldn't reach Raya. Your message is saved." Permission: "You don't have access to Northstar Bio." Every error copy: what happened plus what to do, max 2 short sentences, no apology (06 §4.8) |
| Motion | red tick appears with 100ms opacity; label crossfade 150ms; nothing shakes |
| Reduced | same |
| Screen reader | assertive once: the error sentence |
| User can | Try again (resumes from the failed step, never re-sends the user bubble; fixes P15), Skip the step, Edit request, Stop is gone |
| Today | 01 row 21 |

#### T14 Stopped by user

| | |
|---|---|
| Enter | Stop button, Esc (when no menu or popover is open and a turn is live), Send now on a queued message |
| Sees | In 1 frame: the breath stops, every running node turns a grey square, the Tally strokes turn grey and no slash is drawn. Partial text and partially filled cards stay, each with a small "Stopped" tag; partial cards get "Not saved" and lose their actions. Turn head: "Stopped after 2 of 3 steps." and the honest outcome: "Nothing was sent or saved." or, if a write already happened in this turn, "1 change was already saved." with Undo |
| Loader | none |
| Timing | visual stop within 16ms of the press, server cancel sent in the same tick; any event arriving after stop is ignored for this turn |
| Motion | colour 100ms; Stop button `scale(0.94)` press then becomes Send 100ms |
| Reduced | same |
| Screen reader | polite: "Stopped. Nothing was sent." |
| User can | Resume (continues from the next step), Edit request (puts the original text back in the composer with the caret at the end), Undo the saved change |
| Today | 01 rows 22, 23 |

### Link and lifecycle states

#### T15 Offline

| | |
|---|---|
| Enter | `offline` event or 2 failed health pings 5s apart |
| Sees | A one-line strip above the composer (shell banner slot on other pages, PLAN §6.5.1): "You're offline. Raya keeps working on runs already started." The live turn's Tally freezes: breath stops, the next slot becomes dashed, the clock keeps counting with a "last update 14s ago" note. The composer stays usable; sends become T1 "Sends when online" |
| Loader | none (nothing local is progressing) |
| Motion | strip enters 200ms `--ease-enter` from below; leaves 150ms |
| Reduced | strip appears and leaves without travel |
| User can | type, queue, read everything already loaded, approve (approvals queue and apply on reconnect, marked "Approving when online"; sends never fire offline) |
| Exit | `online` to reconnecting: strip reads "Reconnecting" for as long as it takes, then "Back online" for 2s. Missed events replay: rail nodes and strokes update at once (backlog rule §2.2), missed text appears whole with no word fades, queued messages send in order |
| Today | not present |

#### T16 Resumed after refresh

| | |
|---|---|
| Enter | page load with a turn that was live, or with unsent composer text |
| Sees | The thread renders from the store as it was, with no replay animation: done steps green, done strokes drawn, text as far as it got. A live turn resubscribes from its last event id and continues in its real phase; its clock counts from the original send ("Still working, 1m 12s"). Composer text is back from its recovery copy with the 08 "Restored" strip. Queued messages are back with their tags |
| Loader | whatever the real phase needs; nothing for finished work |
| Timing | thread painted from local state in the first frame (no skeleton); resubscription within 300ms; if the server says the turn ended while away, it renders settled with a "Finished while you were away" receipt note |
| Motion | none on hydrate; first live change after hydrate animates normally |
| Reduced | same |
| User can | everything they could before refresh |
| Today | 01 note under §6 and P24: chats were saved with `pending: false` |

#### T17 Long-running job handed to background

| | |
|---|---|
| Enter | "Run in background" (offered from 10s), leaving the chat while a turn is live, or `plan.estimateMs` over 20s |
| Sees | In the thread, the live turn compacts into a **job card**: Tally (still live, with its breath), title ("Find 40 fintech CFOs"), mono progress "12 of 40", clock, Open and Stop. The composer is free for a new turn (not queued behind the job). Elsewhere: the Recents row shows a static violet Tally with the count; the agent's face shows its working expression (static); the header badge reads "Working". If the tab is hidden, the title gets a count prefix on completion: "(1) Northstar · Raya" |
| Loader | V4 on the job card; Recents shows a static mark (no spinners in lists; fixes 01 L12) |
| Completion | in the chat on screen: the job card flips to the receipt in place, no toast. Elsewhere in the app: toast "Sachin finished the Northstar list." with Open. Needs a decision: toast "Sachin needs your approval." with Review, Recents amber dot, Inbox item. Failed: toast "Sachin's run stopped at step 3." with Open. Browser notification only if the user turned it on in Settings |
| Motion | compaction: the rail and text fade out 150ms, the job card fades in 200ms in the same position (no height animation; instant height change below the reading line) |
| Reduced | instant swap |
| User can | Open (jumps to the turn), Stop, keep chatting, leave the page |
| Today | PLAN §9.1 "over 10s moves to the background"; not built |

---

## 6. Steer and queue, precisely

| Phase of the live turn | Enter with text | `Alt Enter` | Stop |
|---|---|---|---|
| connecting, thinking, planning | **steer**: bubble tagged "Added to this run"; Raya replans; rail rows crossfade to the new plan | queue | stops |
| running, waiting | **steer**: bubble tagged "Added to this run"; a rail node "Applying your change" is inserted at the next step boundary; if an earlier step is affected, the rail adds "Redoing step 2" | queue | stops |
| awaiting (card waiting) | **steer the card**: "make it shorter" rewrites the card in place (card goes back to T8, Approve disabled until done) | queue | stops other running steps; the card stays awaiting |
| streaming, rendering | **queue**: "Sends next", with Send now | queue | stops |
| offline | queue: "Sends when online" | queue | n/a |
| background | new turn (jobs never block the composer) | new turn | stops the job only from its card |

A steer never discards finished work. If Raya cannot apply a steer mid-step (an external send already left), it says so in the rail: "Too late for step 2. Applied from step 3."

---

## 7. Micro-interactions

| Trigger | Feedback | Duration and easing | Reduced |
|---|---|---|---|
| Send press | button `scale(0.98)`, fill holds | 100ms `--ease-standard` | colour only |
| Send to Stop | icon crossfade, `scale(0.94)` to 1 | 100ms | crossfade |
| Stop press | `scale(0.94)`, everything halts | 100ms | instant |
| Mention pick | token chip replaces typed text | 100ms opacity | instant |
| File drop | chip enters | 150ms `--ease-enter`, `scale(0.97)` to 1 | 100ms fade |
| Step done | check stroke draws, tense flips, Tally stroke | 150ms each, in parallel | instant swaps |
| Citation hover | source preview card | 150ms enter, 100ms exit, 300ms hover delay | fade only |
| Copy (ReplyBar) | icon becomes check for 1200ms, `announce("Copied")` | 100ms swap | same |
| Good / Bad | icon fills, the other dims | 100ms | same |
| Retry | the old answer gets "Version 1 of 2"; the new turn head starts under the same question | turn slot 200ms | fade |
| Show work | rail expands in place, height instant, rows fade | 150ms opacity | instant |
| Jump to latest | pill enters from below; click scrolls with `behavior: smooth` (instant under reduced) | 150ms | instant |
| Approve | check with spring settle, strip crossfade | 150ms, `--ease-spring` on icon | instant |
| Undo | strip reverts, card body back to full opacity | 150ms | instant |
| Queue tag to sending | dashed to solid outline | 150ms | instant |
| Route hint change | text crossfade | 150ms | instant |

Nothing here uses `transition: all`, `filter`, `backdrop-filter` or animates layout properties.

---

## 8. One source of truth: what each consumer shows per phase

| `turnPhase` | Header badge | Composer slot | Recents row | Tab title | Live region |
|---|---|---|---|---|---|
| queued | Working | Send plus Stop | static violet Tally | unchanged | none |
| connecting, thinking, planning, running, rendering, streaming | Working | Stop (plus Send when text typed) | static violet Tally plus mono count if steps | unchanged | polite, at most 1 per step and at most every 2s: "Read the Northstar deal" |
| waiting (rate, external) | Working | Stop | static violet Tally | unchanged | polite: "Waiting on HubSpot" |
| waiting (auth, credits), awaiting | Needs you (amber dot plus words) | Send | amber dot | "(1)" prefix when hidden | polite: "Waiting for your approval" |
| failed | Failed | Send | red dot | "(1)" when hidden | assertive: the error sentence |
| partial | Done, with "1 failed" | Send | red dot | unchanged | polite |
| stopped | Stopped | Send | none | unchanged | polite |
| background | Working | Send (free) | static violet Tally plus count | prefix on completion | polite on completion |
| settled | Done | Send | unread dot if not open | unchanged | polite summary once |

Status words beat icons (06 §4.8): every dot has its word.

---

## 9. Reduced motion and motion off

`prefers-reduced-motion: reduce` or `html[data-motion="reduce"]`:

| Element | Full | Reduced (same information) |
|---|---|---|
| Breath | opacity loop 1200ms | static hollow dashed slot plus a text count "2 of 3" in the turn head |
| Tally strokes, slash | 150ms draw | appear complete |
| Rail node change | colour 100ms, check draw | instant swap, current node gets a 2px ring |
| Label tense flip | 150ms crossfade | instant |
| Streamed words | 100ms per word fade | per sentence, no fade |
| Nib | breath on stall | static; stall shown by "Still writing" at 8s only |
| Card enter | opacity plus 4px rise | 100ms fade |
| Home composer to dock | 300ms `translateY` | 100ms crossfade |
| Voice meter | 5 bars scaling | 1 bar, 3 opacity steps, plus "Listening" |
| Send window ring | 10s ring | mono "Sending in 9s" |
| Clock | ticks every 1s | ticks every 5s |
| Spring settle | `--ease-spring` | none |

`html[data-motion="off"]` removes the remaining 100ms fades too. Every state, label, count and tag stays. A reduced-motion snapshot test captures each state in §5 and must show the same words as the full-motion one.

---

## 10. Performance contract

- Animated properties: `opacity`, `transform`, and `stroke-dashoffset` on SVG under 20px only. No `filter`, no `backdrop-filter`, no `box-shadow` or `height` animation in a turn.
- `will-change: opacity` only on the current breath host and the nib, removed on resolve.
- Streaming writes are batched per `requestAnimationFrame`: one text node append per frame per turn, words wrapped in spans only for the newest batch (older spans are merged back to plain text on the next idle callback so a long answer does not keep thousands of nodes).
- Threads use `overflow-anchor` with a bottom sentinel; old turns get `content-visibility: auto` with a measured `contain-intrinsic-size`.
- The breath, nib and countdown pause off screen (`IntersectionObserver`) and in hidden tabs.
- Animation budget per turn, asserted in tests with `document.getAnimations()`: at most 1 infinite animation, at most 4 finite ones at once.
- Performance marks, asserted in the prototype's smoke test:

| Mark | Budget from `raya:send` |
|---|---|
| `raya:commit` (bubble in DOM) | 16ms |
| `raya:turn-visible` (Tally plus label) | 100ms |
| `raya:first-event` | 1000ms typical (scripted), alert over 3000ms |
| `raya:first-token` | shown within 1 frame of arrival |
| `raya:settled` | n/a, measured |
| Long tasks during a turn | none over 50ms |

Speed levers that cost no motion: client-side chat ids, prewarm on focus (C1), local-intent label (T2), record prefetch on mention pick (C2a), no route hold on chat routes, scripted events instead of fixed delays in the prototype.

---

## 11. Copy deck

All strings in one place. Owner of copy review: the critic (PLAN §9.5).

| Where | String |
|---|---|
| Placeholder | "Ask Raya" / "Ask about {record}" / "Message {agent}" / "Message the team" / "Add to this run" / "Offline. Sends when you're back" |
| Ask only tag | "Ask only. Changes nothing." |
| Intent labels | "Looking at {record}", "Reading your pipeline", "Checking your calendar", "Opening {file}", "On it" |
| Connecting | "Still connecting", "Raya is slow to respond.", buttons "Keep waiting", "Try again" |
| Receipts | "Thought for 4s", "Planned 3 steps", "3 steps. 5.5s", "Answered in 1.4s", "Finished while you were away" |
| Step pairs | "Reading / Read", "Checking / Checked", "Finding / Found", "Drafting / Drafted", "Updating / Updated", "Booking / Booked", "Comparing / Compared" |
| Stall | "Still waiting on {tool}", "Still writing", "Still writing the draft" |
| Waits | "Gmail needs you to sign in again." "Reconnect"; "HubSpot is busy. Retrying in 12s" "Skip HubSpot"; "Waiting on {service} 34s"; "Out of credits. 2 of 4 steps done." "Add credits" |
| Queue | "Sends next", "Sends 2nd", "Sends when online", "{agent} is finishing another job. Yours is next.", "Send now" |
| Steer | "Added to this run", "Applying your change", "Redoing step 2", "Too late for step 2. Applied from step 3." |
| Card | "Drafted by Raya", "Suggested by {agent}", disabled reason "Still writing", "Waiting on you", "1 waiting" |
| Decisions | "Approve and send", "Approve", "Book it", "Edit", "Reject", "Later"; strips "Sending to {name}", "Sent 12:41", "Updated {field} on {record}", "Rejected. Nothing was sent.", "Moved to Review" |
| Partial | "{done} of {total} done. {Service} didn't answer.", "Retry {service}" |
| Errors | "{Service} didn't answer. Nothing was sent.", "Raya hit an error. Your message is saved.", "Couldn't reach Raya. Your message is saved.", "You don't have access to {record}." |
| Stop | "Stopped after 2 of 3 steps.", "Nothing was sent or saved.", "1 change was already saved.", "Resume", "Edit request" |
| Offline | "You're offline. Raya keeps working on runs already started.", "Reconnecting", "Back online", "Approving when online" |
| Background | "Run in background", "Running in background", toasts "{agent} finished the {object}.", "{agent} needs your approval.", "{agent}'s run stopped at step 3." |
| Voice | "Allow the mic to dictate", "Mic is blocked. Allow it in site settings.", "Listening", "10s left", "Didn't catch that.", "Transcribing 0:12", "Couldn't transcribe. Try again." |
| Files | "Drop to attach", "Too big. Max 25 MB", "Can't read .{ext} files", "Sends when 1 file finishes" |
| Menus | `No match for "{q}"`, "No command" |

Banned in chat: "Thinking" after 300ms, "Working on it", "Loading", "Please wait", "Something went wrong", "Oops", "Hang tight", "Magic", any exclamation mark, any sparkle glyph.

---

## 12. Mapping from today

| Today (01) | Becomes |
|---|---|
| L1 route skeleton and bar on Home send | removed; T0 Home dock move |
| L2, L13 typing dots | T2 turn head |
| L3 ghost bubbles, L8 bubble blur stagger | T7 streaming with nib |
| L4 to L7 Raya mark breathe, shimmer, spin, orbit; topic chip spinner | Tally mark; logo static |
| L9 WorkTrace 4 phases | T3 thought line and T4 rail with real steps |
| L10 run card rows, L16 outbound rise, L17 personalizing line | T5 rail with tool child rows |
| L11 header badge with `useTick` | §8 badge from `turnPhase`; clock only in the turn head |
| L12 Recents spinner | static Tally plus count |
| L14 face ping, L15 run button spinner | static face expression; job card T17 |
| L18 rotating tips | removed |
| L20 genui Steps pulse and meter | V2 rail and V3 card skeleton |
| Agent chat 2.6s and 4.2s fixed waits | scripted events (§1.2) |

---

## 13. Open questions

1. **Route hint before send** (C2): show "Goes to Sachin, Outbound" under the composer after 400ms of no typing? It makes routing predictable (01 P25) but adds one more line to Home.
2. **Esc stops a live turn** from the composer and thread when no layer is open. Conflicts with nothing in 06's keymap today; confirm with the keyboard owner. `⌘ J` (jump to waiting card) and `⌘ Shift M` (dictate) also need a keymap check.
3. **Steer as the Enter default** during planning and running, versus queue as the default. This file picks steer because a correction ("US only") is the common case mid-run; it is the riskiest decision here and worth a quick test with 3 users.
4. **Background threshold**: offer at 10s (PLAN §9.1) and auto-background at plan time over 20s. Confirm 20s.
5. **Version history on Retry** ("Version 1 of 2"): keep, or replace the old answer outright?
6. **Browser notifications** for background completion: off by default, opt-in in Settings > Notifications. Confirm.
7. The breath at 1200ms and the 10s send-window ring need adding to the 06 §4.9 allow list (with the 02 §8 question 1 amendment).
