# 07. Chat v2 composer

[Current chat architecture](10-card-architecture.md) governs the generated card chrome, five-column field tables, composer controls, welcome and gallery.

Owner: chat v2. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: decisive spec for the composer, companion to `03-spec.md` (§10 summary) and `05-tonal-matrix.md` (rows K1 to K14 hold every colour, state and contrast). Nothing under `src/`, `tests/` or config was touched.

Inputs: `06-composer-reference.md` (the user's Dr Copilot and Dr Agent `ChatInput`, the VoiceRx recorder, best-in-class composers, capability list), feedback point 8 and the second round (segmented mode, separate teammate picker, paperclip-led attach, full voice flow, the composer while Raya works), `08-reference-library.md` §7 and §8, `09-surfaces.md`, `../03-states.md` C0 to C5 and §6, `build/USER-RULES.md`. References are cited as in `03-spec.md`: "ref 8.1" is entry 8.1 of `08-reference-library.md`, "06 §5.4" a section of `06-composer-reference.md`, "rule 18" a USER-RULE.

Wireframe glyphs are placeholders for Iconsax icons, written as words in brackets so nothing reads as emoji: `(clip)` paperclip, `(mic)`, `(^)` send arrow, `(■)` stop, `(x)` close, `(||)` pause, `(✓)` done, `(▣)` BrandMark, `(◕)` a teammate face, `(✦)` ai-mark.

---

## 0. Decisions

1. **One card, three rows.** Context row (only when something is armed), text, tools row. The left of the tools row says what the message is (attach, mode, teammate); the right says how it leaves (voice, send). Nothing on the tools row moves when another control changes state (06 §4).
2. **Attach is the paperclip.** A 32px round tonal button with a linear paperclip opens a sectioned menu whose first row is Upload files (⌘U); mentions, saved prompts, skills, links and sources live in the same menu. Drop and paste attach too (ref 7.4 Raycast: one entry, three ways in).
3. **Mode is a segmented control**, two options with icons: **Agent** (AI wash thumb) and **Ask only** (neutral thumb). Not a dropdown (feedback round 2).
4. **The teammate is a separate picker**: face, name, and in its menu the role and one line of what each does (09 §8.2).
5. **The mic has its own interaction.** Tap: Dictate starts at once and the tools row becomes a **recording bar** with Cancel, a live dot, a real waveform, timer, Pause and Resume, a Dictate or Talk switch and Done. Interim words stream into the text area in muted ink and turn to full ink when final. **Talk** is a hands-free voice turn (ref 8.5 Claude: two voice paths, named differently).
6. **The waveform is real.** Web Audio `AnalyserNode` on the live stream, with the user's own VoiceRx values; a simulated fallback exists only where no analyser can run and is never shown when the mic is blocked (ref 8.1, ref 12.3, 06 §1.1 "an honest blocked").
7. **The composer never locks.** While Raya works: empty box shows Stop in the Send slot; with text, Enter steers during planning and running and queues during streaming ("Sends next"), with a small Stop beside Send (03 §6).
8. **Colour by meaning** (`05-tonal-matrix.md` K rows): AI gradient on the focused Agent border, the Agent thumb, skills and Raya's voice in Talk; ink for the person's own voice; brand green only on Send and Done; action blue on scope; error only on the recording dot and failures.

---

## 1. Anatomy

### 1.1 At rest

Side panel, 400 wide (composer inner width about 348):

```
 ╭────────────────────────────────────────────────────────────────╮
 │ Ask about Northstar Bio                                        │  text: 1 line at rest, placeholder muted
 │                                                                │
 │ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  (^)    │  tools row 40, controls 32
 ╰────────────────────────────────────────────────────────────────╯
```

Thread page, 720 column:

```
 ╭──────────────────────────────────────────────────────────────────────────────╮
 │ Message Raya                                                                 │
 │                                                                              │
 │ (clip)  [↯ Agent | ? Ask only]  [(▣) Raya v]                  [(mic)|v]  (^)  │
 ╰──────────────────────────────────────────────────────────────────────────────╯
   Goes to Raya                                                              (i)   hint line, 12/16 muted
```

| Part | Spec |
|---|---|
| Card | radius 16 (Home hero 20), padding 12 top, 14 sides, 8 bottom; `--chat-card` (#FFFFFF / #20202B); 1px `--input` (#D0D5DD / #40404B); `--shadow-sm` in light. The border is quiet on purpose; the visible attach button, mode control and Send identify the field (06 §5.1) |
| Text area | Manrope 15/24 on the page, 14/22 in the panel, `--foreground`; placeholder `--muted-foreground` (7.46:1 / 9.69:1); `field-sizing: content`, 1 to 8 lines (56 to 200px), then scrolls; height changes are instant, never animated (06 §5.1) |
| Context row | above the text, only when something is armed: scope chip, attachments, mention-free context (skills, saved prompt, a quoted selection). Chips 28 tall, gap 6, wraps to 2 lines on desktop, scrolls horizontally on phones |
| Tools row | 40 tall, controls 32, gap 8 between controls and 12 between the left and right groups (rule 8) |
| Hint line | under the card, 12/16 muted, one at a time: route ("Goes to Sachin, Outbound"), live-run hint ("Enter adds to this run"), counter, offline; the (i) opens the info popover with "Raya can make mistakes. Changes wait for your approval." (PLAN 9.5) |
| Placeholder by surface | Home "Ask Raya"; panel on a record "Ask about Northstar Bio"; agent page "Message Sachin"; team thread "Message the team"; live run "Add to this run" (planning, running) or "Message Raya. Sends next." (streaming); offline "Offline. Sends when you're back" |

### 1.2 The controls, left to right

| Control | Size | Rest look | Why |
|---|---|---|---|
| Attach | 32 round | `--tone-neutral-soft` fill, 18px linear paperclip in `--foreground` (8.39:1 / 10.3:1) | a tonal, round button reads as an entry point, distinct from ghost icons; a bare plus read as decoration in v1 (feedback 8, 06 §5.3) |
| Mode | 28 tall track, 2 segments | track `--tone-neutral-soft`; Agent thumb: `--ai-gradient-fill` with a 1px `--ai-gradient` edge, bulk flash icon and label in `--ai-fg` (6.89:1 / 8.78:1); Ask only thumb: `--card` with a `--control-line` edge, bulk message-question icon and label in ink | a segmented control shows both options at once, so the choice is never hidden behind a menu (feedback round 2) |
| Teammate | 32 tall chip | `--tone-neutral-soft`, `--tone-neutral-line` stroke, 20px face (BrandMark for Raya), name 13/600 (hidden under 440), chevron | who handles the message is a different question from what Raya may do, so it is its own control (09 §8.2) |
| Mic | 32 + 20 split | `--tone-neutral-soft`, linear mic in ink; chevron segment opens the voice menu | the mic is a real button with its own look; it never resembles a live meter at rest (06 §1.1 "an idle voice entry must not look live") |
| Send | 32 round | empty: `--tone-neutral-soft` with the arrow in `--foreground-subtle` and `aria-disabled`; ready: `--tone-brand-fill` with an on-fill bold arrow (6.25:1 / 4.70:1; fill 6.25:1 / 3.43:1 on the card) | the one solid control on the composer (rule 1) |

---

## 2. States, with wireframes

Every state below has its colours, borders and contrast in `05-tonal-matrix.md` K1 to K14.

### C0 Idle

See §1.1. Nothing moves at rest: no rolling placeholder, no gradient flow, no idle wave (03 C0, 06 §6.1).

### C1 Focused, Agent

```
 ╔════════════════════════════════════════════════════════════════╗  1px static --ai-gradient border
 ║ Ask about Northstar Bio▌                                       ║  + blurred all-sides bloom, opacity 0 to 1, 150ms
 ║                                                                ║
 ║ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  (^)    ║
 ╚════════════════════════════════════════════════════════════════╝
```

The gradient border means "Raya may act" (PALETTE gradient use; ref 12.1, rebuilt static, no `background-position` animation). Worst stop 4.92:1 / 7.37:1 on the canvas. The bloom is three blurred layers at low alpha, never a zero-blur spread (06 §1.1). Keyboard focus on an inner control adds the 2px `--ring` (rule 18). If a recovery draft exists it is already in the box (§9).

### C1 Focused, Ask only

```
 ┌────────────────────────────────────────────────────────────────┐  1px --control-line border, no gradient, no bloom
 │ Ask about Northstar Bio▌                                       │
 │                                                                │
 │ (clip) [↯ | ? Ask only] [(▣)v]               [(mic)|v]  (^)    │
 └────────────────────────────────────────────────────────────────┘
   Ask only. Changes nothing.                                            hint line
```

### C2 Typing, one line

```
 ╔════════════════════════════════════════════════════════════════╗
 ║ Move Northstar to January seventh▌                             ║
 ║                                                                ║
 ║ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  [(^)]  ║  Send fills brand green, 100ms; arrow settles (spring)
 ╚════════════════════════════════════════════════════════════════╝
   Goes to Sachin, Outbound                                              after 400ms idle (03 C2)
```

Draft autosaves after 800ms idle (§9). Enter sends, Shift Enter breaks the line, ⌘Enter sends from anywhere in the composer; IME-safe (`isComposing`).

### C2 Multi-line (up to 8 lines, then scroll)

```
 ╔════════════════════════════════════════════════════════════════╗
 ║ Move Northstar to January seventh. Maya said procurement needs ║
 ║ until then. Also ask Dev for a security review date and draft  ║
 ║ a short note to Maya confirming the new timeline.               ║
 ║ Keep the amount as is until the order form lands.▌             ║
 ║                                                                ║
 ║ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  [(^)]  ║
 ╚════════════════════════════════════════════════════════════════╝
```

Over 8 lines the text scrolls inside the box with a 12px fade at the top edge (opacity mask, no layout change); the tools row never moves.

### C2f With attachments and context chips (armed)

```
 ╔════════════════════════════════════════════════════════════════╗
 ║ [▦ Asking about Northstar Bio v] [▤ Q3-pipeline.csv 2.4 MB (x)] ║  scope chip (action blue), file chip (neutral tonal)
 ║ [(✦) Skill: Meeting brief (x)] [“Procurement needs…” (x)]      ║  skill chip (AI tint), quoted selection (neutral)
 ║ Prep me for Thursday▌                                          ║
 ║                                                                ║
 ║ (clip) [↯ Agent | ?] [(◕) Sachin v]          [(mic)|v]  [(^)]  ║
 ╚════════════════════════════════════════════════════════════════╝
```

Armed-state rule: every file, skill, filled prompt, non-default source and the scope is a visible, removable chip before send (06 §5.3, the gap every teardown found). Backspace in an empty box removes the last chip; each chip's remove is a frosted 20px disc (rule 19) labelled "Remove Q3-pipeline.csv". Chips enter with opacity and `scale(0.9)` to 1, 150ms `--ease-spring`; removal reverses in 100ms and siblings FLIP 150ms (ref 7 chip motion).

### C2a Mention menu (@)

```
 ╭────────────────────────────────────────────╮  opens toward available space; anchored to the caret
 │ Records                                    │  group header 12/600 muted
 │ [▦] Northstar Bio      Company · Priya S.  │  row: bulk icon on a 24px tonal tile, name, meta
 │▌[◆] Northstar Bio, Pilot  Deal · ₹18,00,000│  active row: --tone-neutral-soft fill (aria-activedescendant)
 │ People                                     │
 │ [(◕)] Maya Reeves      Northstar Bio       │
 │ Teammates                                  │
 │ [(◕)] Sachin           Outbound prospector │  teammate rows in the AI tint
 │ ────────────────────────────────────────── │
 │ (✦) Ask Raya to find "north"               │  AI row when nothing fits well
 ╰────────────────────────────────────────────╯
 ║ Update @north▌                                                 ║
```

Groups: Records (companies, deals), People, Teammates, Files; at most 5 each; local results first, remote results append without moving the highlight (03 C2a). Up and Down move, Enter or Tab pick, Esc closes the menu only. A pick becomes an atomic token tinted by type (record in the brand tint, person in neutral, teammate in the AI tint) that Backspace deletes whole, and prefetches its context (ref 7.6 Rox, ref 7.3 Dia). Empty: `No match for "acm"` with the AI find row.

### C2b Slash menu (/)

```
 ╭────────────────────────────────────────────╮
 │ Commands                                   │
 │▌/brief      Prep me for a meeting      ⌘B  │
 │ /draft      Draft an email                 │
 │ /repeat     Run the last job again         │
 │ Skills                                     │
 │ (✦) Meeting brief   Agenda, risks, asks    │  skills carry the ai-mark and ai-fg name
 │ (✦) Renewal check   Usage, champion, risk  │
 │ Saved prompts                              │
 │ [≡] Weekly pipeline review                 │
 │ ────────────────────────────────────────── │
 │ Manage prompts and skills                  │  action row in action blue (rule 4)
 ╰────────────────────────────────────────────╯
 ║ /▌                                                             ║
```

Only at the start of the message. Each row: name, purpose in up to 6 words, kbd where one exists (03 C2b, ref 7.3 Dia skills). Picking inserts a command token; argument commands wait for the argument; a saved prompt with `[placeholders]` fills them before it reaches the box.

### C2c Attach menu (paperclip)

```
 ╭──────────────────────────────────────────────╮  280 wide, opens upward in the dock, downward on Home
 │ Attach                                        │
 │▌[↑] Upload files                         ⌘U   │  first row, highlighted on open: Enter uploads
 │     or drop, or paste                         │
 │ [▤] From your library                     ›   │  flyout with search
 │ [⊶] Paste a link                              │  turns into an inline URL field
 │ Add context                                   │
 │ [@] Mention a record or person            @   │  inserts @ and opens the mention menu
 │ [▦] This page: Northstar Bio          [on]    │  scope switch (same as the scope chip)
 │ Use                                           │
 │ [(✦)] Skills                               ›  │  flyout, AI tint
 │ [≡] Saved prompts                       /  ›  │  flyout; "Save current prompt" at its bottom
 │ Sources                                       │
 │ [✉︎] Email            priya@raya.in     [on]   │  switches show the connected account
 │ [◷] Calendar         Google            [on]   │
 │ [▦] CRM              HubSpot           [on]   │
 │ [◎] Web research                       [off]  │
 ╰──────────────────────────────────────────────╯
```

The paperclip swaps to its bulk form while the menu is open (rule 2); the button holds its pressed tone. Rows carry informative bulk icons on 24px tonal tiles (rule 12). Menus open with opacity, `scale(0.96)` to 1 and translateY 4px from the button, 150ms `--ease-enter`; close in 100ms (ref 7 composer table). Keyboard: ⌘U uploads directly without the menu; arrows and Enter inside; Right opens a flyout, Left closes it; Esc closes.

### C2d Mode toggle

```
 [↯ Agent | ? Ask only]    ──click Ask only──▶    [↯ Agent | ? Ask only]
   ▲ AI wash thumb                                          ▲ neutral card thumb
```

The thumb slides with `translateX`, 150ms `--ease-standard`, and crossfades its fill (Agent wash to Ask only card); icons switch linear to bulk on the selected side (rule 2). ⌘. toggles from anywhere in the composer. Tooltips hold the contract: Agent "Raya can make changes. Each one waits for your approval."; Ask only "Answers only. Changes nothing." The box border follows at once (gradient for Agent focus, neutral for Ask only). An Ask only message shows a neutral "Ask only" tag under its bubble. Reduced motion: the thumb jumps.

### C2e Teammate picker

```
 ╭──────────────────────────────────────────────────╮
 │ Who handles this                                  │
 │▌(▣) Raya                Routes to the right       │  check on the current row, in --tone-brand-solid
 │                         teammate              ✓   │
 │ (◕) Sachin             Outbound prospector        │  face 24, name 13/600, role 12 muted
 │                         Finds and works new leads │  one line of what they do
 │ (◕) Forecast Analyst    Forecasting               │
 │                         Calls, risk, commit       │
 │ ────────────────────────────────────────────────  │
 │ Manage teammates                                  │  action row
 ╰──────────────────────────────────────────────────╯
```

⌘⇧. opens it (keymap owner to confirm); typing filters; Enter picks. The chip's face and name crossfade on change (150ms, 09 T13). On an agent page the chip is locked (no chevron, tooltip "Messages go to Sachin"). The route hint follows the pick.

### C3 Attaching (upload in progress)

```
 ║ [▤ Q3-pipeline.csv  ◔ 2.4 MB (x)] [▤ notes.pdf 380 KB (x)]      ║  ring in --tone-brand-solid, determinate, after 300ms
 ║ Summarise these▌                                               ║
 ║ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  [(^)]  ║  Send works now; the turn waits on the file
```

Under 300ms no ring (the chip appears done); 300ms to 10s the ring follows real progress; over 10s a mono "38%" joins it (03 C3). Sending while uploading tags the bubble "Sends when 1 file finishes" and the turn's first step is "Reading Q3-pipeline.csv".

### C3a Attach error and limits

```
 ║ [▤ deck.key  Can't read .key files (x)]  [▤ video.mov  Too big. Max 25 MB (x)] ║  error tonal chips with the reason
 ║ 5 files at most                                                                ║  warning hint when a 6th is dropped
```

### Drag over

```
 ┏╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍┓  1px dashed --tone-brand-edge
 ╏                     (↑) Drop to attach                         ╏  --tone-brand-subtle fill, --tone-brand-fg text
 ┗╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍╍┛
```

The composer is the drop target, not the whole page (03 C3); overlay opacity 100ms (ref 7 drop target).

### C10 Prefilled by Raya

```
 ╔════════════════════════════════════════════════════════════════╗  gradient border without focus
 ║ [(✦) Suggested by Raya (x)]                                    ║  provenance tag in the context row
 ║ Draft a short note to Maya confirming 7 Jan▌                   ║
 ║ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  [(^)]  ║
 ╚════════════════════════════════════════════════════════════════╝
```

From a follow-up chip that writes, "Edit request", or a saved prompt. The tag stays through edits until send; its (x) clears the tag, not the text (06 §5.5).

### C8 Live run, empty box (Raya is working)

```
 ╔════════════════════════════════════════════════════════════════╗  gradient border holds while Raya answers
 ║ Add to this run                                                ║  placeholder changes; box stays enabled
 ║ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  (■)    ║  Send becomes Stop: ink disc, rounded square
 ╚════════════════════════════════════════════════════════════════╝
   Esc stops · Enter adds to this run
```

Send to Stop: icon crossfade with a 90deg turn, 150ms `--ease-standard` (ref 7 send to stop; reduced: crossfade). Esc stops when no menu or recording is open.

### C8s Live run, typing (steer or queue)

Planning or running (steer):

```
 ║ Also check Helix Labs▌                                         ║
 ║ (clip) [↯ Agent | ?] [(▣)v]              [(mic)|v]  (■) [(^)]  ║  28px Stop beside Send
   Enter adds to this run · ⌥Enter sends next
```

Streaming (queue):

```
 ║ Then draft the follow-up▌                                      ║
 ║ (clip) [↯ Agent | ?] [(▣)v]              [(mic)|v]  (■) [(^)◷] ║  clock badge on Send
   Enter sends next · Send now stops this reply
```

### C9 Queued

```
                                     ┌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┐
                                     ╎ Then draft the follow-up      ╎   dashed --tone-neutral-edge, no fill
                                     └╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┘
                                      ◷ Sends next   Send now · Edit · Remove
 ╭────────────────────────────────────────────────────────────────╮
 │ [1 queued ↑]                                                   │  pill only when the bubble is off screen
```

Queued messages render in the thread after the live turn, numbered when several ("Sends 2nd"); ↑ in an empty composer edits the last one; Remove has an 8s Undo (03 T1, ref 2.6 Cursor).

### C12 Offline

```
   ┌──────────────────────────────────────────────────────────────┐
   │ (⦸) You're offline. Runs already started keep going.         │  neutral strip above the composer
   └──────────────────────────────────────────────────────────────┘
 ╭────────────────────────────────────────────────────────────────╮
 │ Offline. Sends when you're back▌                               │  fully usable; sends queue
 │ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  [(^)]  │
```

### C13 Send failed

```
 ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓  1px --tone-error-edge
 ┃ [▤ Q3-pipeline.csv (x)]                                        ┃  text and chips restored exactly
 ┃ Summarise these                                                ┃
 ┃ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  [(^)]  ┃
 ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
   Not sent. Raya couldn't be reached. Try again                         error-fg, "Try again" link
```

### Counter near and over the limit

```
   Goes to Raya                                          7,412 / 8,000   warning-fg, Geist Mono, from 7,000
   412 over. Shorten it or attach as a file.             8,412 / 8,000   error-fg; Send aria-disabled with the reason
```

### Restored draft

```
   ┌──────────────────────────────────────────────────────────────┐
   │ Restored your draft                                  Discard │  neutral strip, 6s, Discard underlined (rule 1)
   └──────────────────────────────────────────────────────────────┘
```

### C14 Read-only (demos)

Same visuals on `--tone-neutral-subtle` with a `--tone-neutral-line` border; nothing focusable (`tabIndex=-1`); no recording bar.

### Home hero

```
            Good morning, Priya
   ╔══════════════════════════════════════════════════════════════════╗   radius 20, lg controls (40)
   ║ Ask Raya                                                         ║   2 lines tall at rest, autofocus
   ║                                                                  ║
   ║ (clip)  [↯ Agent | ? Ask only]  [(▣) Raya v]        [(mic)|v]  (^) ║
   ╚══════════════════════════════════════════════════════════════════╝
   [(✦) Prep me for the Northstar call] [(✦) What changed this week?] [(✦) Draft follow-ups]
```

Mention and slash menus open downward here. Send glides the composer to the dock of the new thread page (translate only, 300ms, 09 §9.6).

---

## 3. Attach menu, in detail

| Row | Does | Shortcut | Icon (bulk, on a 24px neutral tile) |
|---|---|---|---|
| Upload files | OS picker; multiple; up to 5 per message, 25 MB each | ⌘U | arrow up in a tray |
| From your library | flyout listing recent files with search; no upload | | document stack |
| Paste a link | inline URL field; on Enter, a link chip with the page title once fetched | | link |
| Mention a record or person | inserts `@` at the caret and opens the mention menu | `@` | at sign |
| This page | the scope switch (same state as the scope chip) | | the record's icon |
| Skills | flyout: name, purpose, "Needs Gmail" when unavailable; picking arms a skill chip | `/` | ai-mark on an AI tile |
| Saved prompts | flyout with search; "Save current prompt" when text exists; "Manage prompts" opens the library | `/` | lines |
| Sources | switches for Email, Calendar, CRM, Web research, with the connected account; disconnected shows "Connect" in action blue | | per source |

Rules: flyouts keep the parent open (Claude pattern, 06 §5.3); anything switched away from its default becomes a chip; Esc closes one level at a time; the menu becomes a bottom sheet with a drag handle under 640 (§11).

---

## 4. Mode control, in detail

| | Agent | Ask only |
|---|---|---|
| Contract | Raya can act: drafts, CRM changes, runs. Every change waits for your approval | Answers only. Changes nothing |
| Thumb | `--ai-gradient-fill` with a 1px `--ai-gradient` edge (worst stop 4.92:1 / 6.82:1) | `--card` with a 1px `--control-line` edge (4.84:1 / 6.51:1) |
| Icon and label | bulk flash, "Agent", `--ai-fg` | bulk message-question, "Ask only", ink |
| Unselected side | linear icon and label in `--muted-foreground`; hover `--tone-neutral-soft` | same |
| Composer focus | AI gradient border and bloom | neutral border, no bloom |
| Bubble stamp | none | "Ask only" neutral tag |
| Compact (under 440) | the selected side shows icon and label, the other side icon only (tooltip carries the name) | same |

Keyboard: the control is a radio group (`role="radiogroup"`), arrows move, Space selects, ⌘. toggles from the text area. Disabled while recording (tooltip "Finish dictating first").

---

## 5. Context chips and tokens

| Chip | Tint | Content | Interaction |
|---|---|---|---|
| Scope | action blue (`--tone-action-subtle`, `-line`, `-fg`; 7.37:1 / 8.86:1) | record icon (bulk), short name (max 132px, full in the tooltip), chevron | switch (recent records plus search), pin (scope stops following the page), remove (chat becomes workspace-wide); locked on record-only pages: "Scope follows this page" (06 §5.2, 09 §6) |
| File | neutral tonal | type icon, middle-truncated name, mono size, progress ring | remove; click previews |
| Link | neutral tonal | favicon-free globe glyph, page title | remove; click opens |
| Skill | AI tint | ai-mark, "Skill: Meeting brief" | remove; click shows what the skill does |
| Saved prompt | neutral tonal | lines glyph, prompt name | remove; click shows the text |
| Quoted selection | neutral tonal | quote glyph, first words | remove |
| Provenance | AI (gradient stroke) | "Suggested by Raya" | (x) clears the tag only |
| Mention token (inline) | by type: record brand, person neutral, teammate AI | icon or face, name | atomic; Backspace deletes it whole |

---

## 6. Mentions and slash

Specified with wireframes in C2a and C2b. Shared rules: one menu component (Radix popover with `listbox`, `aria-activedescendant` driven from the textarea so focus stays in the box, 06 §6.5); opens toward available space and flips instead of clipping (fixes v1 P20); filter per keystroke under 16ms; remote results within 300ms or not at all; menu enter 150ms, exit 100ms (ref 7).

---

## 7. The voice system

### 7.1 Modes

| Mode | Contract | Entry | Ends | Sends? |
|---|---|---|---|---|
| **Dictate** (default) | your words go into the box live, appended at the caret, editable | tap the mic; ⌘⇧M; hold the mic (touch) or Space with the mic focused for push to talk | Done (✓, Enter, tap the mic, release on hold) keeps the text; Cancel (x, Esc) restores the box exactly | never; you review and send (⌘Enter = done and send) |
| **Talk** | a hands-free voice turn: you speak, a pause sends it, Raya works in the thread and speaks a short reply, then listens again | voice menu; or the Dictate or Talk switch inside the recording bar (keeps what was heard) | End Talk (x, Esc) | yes, each spoken turn, after an end-of-speech pause |

Two named paths, one mic glyph, never two look-alike icons (ref 8.5 Claude voice vs dictation; 06 §0.2). The voice menu (mic chevron) lists Dictate and Talk with their one-line contracts and shortcuts, then "Microphone: MacBook Pro mic ›" (device list, remembered per browser, 06 §5.4.3).

### 7.2 Audio pipeline (Web Audio, with an honest fallback)

```js
// useVoiceLevel: one analyser, two consumers (waveform bars, level ring). Values from the user's VoiceRx work (ref 12.3).
const stream = await navigator.mediaDevices.getUserMedia({
  audio: { deviceId, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
const ctx = new AudioContext()
const analyser = Object.assign(ctx.createAnalyser(), {
  fftSize: 1024, smoothingTimeConstant: 0.65, minDecibels: -75, maxDecibels: -10 })
ctx.createMediaStreamSource(stream).connect(analyser)
const buf = new Float32Array(analyser.fftSize)
let level = 0                                    // smoothed 0..1 envelope
const ATTACK = 0.55, RELEASE = 0.22, GAIN = 3, FLOOR = 0.12

function sample() {                              // every 50ms (20 bars per second), paused while paused
  analyser.getFloatTimeDomainData(buf)
  let sum = 0; for (const v of buf) sum += v * v
  const rms = Math.sqrt(sum / buf.length)
  const target = Math.min(1, Math.tanh(rms * GAIN * 4))
  level += (target - level) * (target > level ? ATTACK : RELEASE)
  pushBar(Math.max(FLOOR, level))                // new bar at the right; the track shifts left by one bar
}
```

- **Words** come from a separate half: browser `SpeechRecognition` (continuous, interim results, language from the workspace locale, auto-restart when the engine ends a session after a pause) behind one `useSpeech` hook, so a server engine can replace it later without touching the UI (06 §8, `useDictation` two-halves rule).
- **Simulated fallback**, used only when the analyser cannot run but words can (no Web Audio, or an embedded view without audio processing) and in demos and tests (`?voiceMock=1`): the envelope is driven by recognition events (each interim result bumps the target to 0.6 to 0.9 with a seeded jitter, decaying with the same RELEASE), so bars still move only when speech is actually recognised. **Never** shown when the mic is blocked or absent: then the bar does not open and the honest message shows (C4b).
- **Pause is real**: `track.enabled = false`, recognition stops, the sampler stops, the timer stops (VoiceRx derived pause, 06 §1.3).
- Earcons (the user's `audio.js` tones): off for Dictate, on for Talk; one setting mutes both.

### 7.3 The waveform

- 32 bars on desktop (the bar flexes on phones), each 2.5px wide with a 3px gap, radius 1.25, colour `--foreground` (8.39:1 / 10.3:1 on the bar surface): it is your voice, so it is ink, not AI and not brand (06 §0.3).
- Each bar is a fixed-height element scaled with `transform: scaleY(level)` from its centre; the track moves with `translateX` one bar per sample. GPU only, no `height` animation (fixes the Dr Agent `.waveBar` height loop, ref 12.1).
- Silence eases every bar to the 12% floor (a flat line, honestly), 200ms `--ease-standard` (ref 8 silence).
- Paused: bars freeze, then ease flat and dim to `--foreground-subtle`, 200ms.
- Reduced motion: no bars; one 8px dot whose opacity follows the level in 3 steps (quiet, speaking, loud) plus the word "Listening"; the timer still ticks (it is information) (03 C4, ref 8 voice table).

### 7.4 The recording bar (Dictate)

The tools row morphs into the bar; the context row and text area stay, so scope and words are never hidden (06 §1.1: "the scope has not changed just because you started talking").

```
 ╔════════════════════════════════════════════════════════════════════════╗
 ║ Move Northstar to January seventh and ask Dev for a review date        ║  final words: ink
 ║ so the team has room▌                                                  ║  interim words: muted, flip to ink when final
 ║ ┌────────────────────────────────────────────────────────────────────┐ ║
 ║ │ (x)  ● ▁▂▄▆█▆▄▂▁▁▂▃▅▇▅▃▂▁▂▄▆▄▂▁▁▁   0:07   (||)  [Dictate|Talk]  [(✓) Done] │ ║  bar on --tone-neutral-soft
 ║ └────────────────────────────────────────────────────────────────────┘ ║
 ╚════════════════════════════════════════════════════════════════════════╝
   Listening · Enter to keep · Esc to discard
```

| Part | Spec |
|---|---|
| Bar | 40 tall, radius 10, `--tone-neutral-soft`, no outline (06 "box in a box" rule) |
| Cancel | 28px tonal neutral icon button with a plain cross (rule 20); Esc |
| Live dot | 6px `--tone-error-solid` (4.17:1 / 5.54:1 on the bar) with a ring pulsing out (`scale(1)` to 1.6, opacity 0.5 to 0, 1800ms, only while recording, ref 12.4 VoiceRx ring); always beside the word "Listening" in the hint line. Static under reduced motion |
| Waveform | §7.3 |
| Timer | Geist Mono 12, tabular, ink; stops while paused; at 4:50 the hint reads "10s left" (5 minute take cap) |
| Pause and Resume | 28px tonal neutral icon button. Pause (two bars) morphs to Resume (mic) and back: outgoing icon opacity 1 to 0, `scale(1)` to 0.6 and `rotate(-90deg)`; incoming opacity 0 to 1, `scale(0.6)` to 1 from `rotate(90deg)`; 150ms `--ease-standard`, crossfaded on one 16px slot (rule 9). Reduced: instant swap. ⌘⇧M toggles pause while recording |
| Dictate or Talk | a mini segmented control (24 tall), neutral thumb; switching to Talk keeps what was heard as the first spoken turn. Under 440 it hides behind a chevron next to the timer |
| Done | 32px solid brand button with a bold check and "Done" (hidden label under 440); Enter. Keeps the text, closes the bar, focuses the end of the text, Send becomes ready. It never sends (⌘Enter does, explicitly) |
| Open motion | the bar unfolds from the mic: `scaleX(0.2)` to 1 from the right edge plus opacity, 200ms `--ease-enter`; children fade in after 80ms; the left tools crossfade out 100ms (ref 8 mic tap to recording, ref 8.2 ElevenLabs voice button morph). Reduced: crossfade |
| Close motion | reverse into the mic, 150ms `--ease-exit` (ref 8 done) |
| Words | interim words in `--muted-foreground`, final words in `--foreground`; a word that turns final swaps class instantly (a colour change, not an animation); each new word enters with opacity 0 to 1 and translateY 4px to 0, 200ms, 24ms stagger capped at 160ms (06 §6.3, ref 8.8 Granola). The text area scrolls to keep the caret in view |
| Cancel result | the box returns to exactly what it held before the take (the `baseTextRef` rule, 06 §1.1); a hint "Dictation discarded. Undo" for 5s |
| Live region | "Listening" on start; "Dictation added" or "Dictation discarded" on end; interim words are never announced word by word |

### 7.5 Voice states with wireframes

**C4p Mic permission (first use):**

```
 ║ (clip) [↯ Agent | ?] [(▣)v]                  [(mic)|v]  (^)        ║  mic shows its pressed tone
   Allow the mic to dictate                                              hint line while the browser prompt is open
```

**C4 Dictating:** §7.4.

**C4 Paused:**

```
 ║ │ (x)  ○ ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁   0:07   (mic) [Dictate|Talk]  [(✓) Done] │ ║  bars flat and dim, dot hollow
   Paused · ⌘⇧M to resume
```

**C4s No speech (8s):**

```
 ║ │ (x)  ● ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁   0:09   (||)  [Dictate|Talk]  [(✓) Done] │ ║
   Didn't catch that. Still listening.
```

**C4b Mic blocked or unavailable (the bar never opens):**

```
 ║ (clip) [↯ Agent | ?] [(▣)v]                  [(mic⦸)|v]  (^)       ║  mic with a slash, muted
   Mic is blocked. Allow it in site settings.  How to allow                error-fg sentence, action-blue link
```

Other honest messages in the same slot: "No microphone found.", "Dictation needs Chrome, Edge or Safari. Type instead.", "Mic disconnected. Your words so far are kept." with Resume. No retry loop, no fake wave (06 §1.1, 06 C4b).

**C5 Transcribing (server pass, when the engine needs one):**

```
 ║ [◌ Transcribing 0:12]                                              ║  chip in the context row; text area stays editable
 ║ Move Northstar to January seventh▌                                 ║
```

Under 300ms no chip; over 5s "Still transcribing" with Cancel; landed text gets a `--tone-neutral-soft` highlight fading over 1200ms (03 C5).

### 7.6 Talk mode

```
 Listening to you                                     Raya is speaking
 ╔══════════════════════════════════════════════╗     ╔══════════════════════════════════════════════╗
 ║ ┌──────────────────────────────────────────┐ ║     ║ ┌──────────────────────────────────────────┐ ║
 ║ │ (x) ● ▁▂▄▆▄▂▁▂▅▇▅▂▁  0:04  (||)  [Dictate|Talk] │ ║     ║ │ (x) (▣) ▂▄▆▇▆▄▂▄▆▄▂  Raya   (||) [Dictate|Talk] │ ║  AI gradient bars on --tone-ai-subtle
 ║ └──────────────────────────────────────────┘ ║     ║ └──────────────────────────────────────────┘ ║
 ╚══════════════════════════════════════════════╝     ╚══════════════════════════════════════════════╝
   Talk · pause to send · Esc to end                    Speak to interrupt
```

| Phase | What shows | Rules |
|---|---|---|
| Listening | ink waveform, timer, live words in the text area as in Dictate | end of speech = 1.2s of silence after words (voice activity), or tap Send now |
| Sending | bars collapse into a line that hands off to the turn's working mark (opacity and scaleX, 150ms) | the spoken text becomes a normal user bubble with a "Spoken" tag |
| Raya working | the bar shows the BrandMark at 16 and the turn's live status ("Reading the Northstar deal") | the thread shows the full turn as usual |
| Raya speaking | bars switch to `--ai-gradient` on `--tone-ai-subtle` and follow the reply audio level; the reply's first 2 sentences are spoken, then "The details are in the thread." | your voice is ink, Raya's voice is AI (ref 1.2 Gemini, ref 8.6 ChatGPT voice in the chat); barge-in: speaking stops playback and starts listening |
| Waiting on you | bar on `--tone-warning-subtle`: "Approve on screen to continue." | Talk never approves, sends email or applies a change by voice; approvals need a click or the A key |
| Error | "Couldn't play the reply. It's in the thread." | the turn itself is unaffected |
| End | Esc or (x) | returns to the normal tools row; nothing pending is lost |

Talk transcripts are the record (ref 8.6); every spoken turn is a normal message in the thread.

---

## 8. Send, queue, steer, stop

| Turn phase (03 §8) | Box empty | Box has text: Enter | ⌥Enter | Stop |
|---|---|---|---|---|
| no live turn | Send aria-disabled ("Type a message") | sends | sends | n/a |
| connecting, thinking, planning | Stop | **steer**: bubble tagged "Added to this run"; Raya replans | queue | stops |
| running, waiting | Stop | **steer**: inserted at the next step boundary | queue | stops |
| awaiting (a card waits) | Send | steers the card ("make it shorter" rewrites it in place) | queue | stops other running steps |
| streaming, rendering | Stop | **queue**: "Sends next", with Send now | queue | stops |
| offline | Send | queue: "Sends when online" | queue | n/a |
| background job | Send | new turn (jobs never block the composer) | new turn | from the job card |

Send to Stop and back: crossfade with a 90deg turn, 150ms (ref 7). Press feedback: `scale(0.94)`, 100ms. A double-send guard allows one send per frame. Nothing typed is ever lost: a failed send, Stop, navigation and surface switches keep the text and chips (06 §8).

---

## 9. Limits, paste and drafts

| Item | Rule |
|---|---|
| Message length | 8,000 characters. Counter appears at 7,000 in warning-fg mono; over the limit in error-fg with "Shorten it or attach as a file." and Send aria-disabled |
| Long paste | over 4,000 characters becomes a "Pasted text · 6,210 chars" chip that expands on click (Claude pattern, 06 §8) |
| Files | 5 per message, 25 MB each; a message can be files only |
| Tokens | not shown to sellers; credits for costly jobs appear on the plan card, not the composer (03-spec §3.7) |
| Drafts | autosave per thread after 800ms idle to `raya:composer:v1:<user>:<thread>`: text, chips, mode, teammate, scope. On return or after refresh the draft is back with "Restored your draft" and Discard (03 C1, T16). Cleared on send. Two tabs on one thread sync through `BroadcastChannel('raya-drafts')`, last write wins (09 §9.7) |
| Dictation across refresh | an unfinished take is not restored (audio is not stored); the text already in the box is, as a draft |
| Surface switch | panel to page and back carries draft, caret, chips, mode, teammate, scope and a running take (09 §9.1) |

---

## 10. Keyboard

| Key | Action |
|---|---|
| Enter / Shift Enter / ⌘Enter | send (or steer, or queue, §8) / new line / send from anywhere in the composer |
| ⌥Enter | always queue while a turn is live |
| Esc | in order: close a menu, cancel the voice take, stop the live run, blur (06 §8) |
| ↑ in an empty box | edit the last queued message, or recall the last sent text |
| Backspace in an empty box | remove the last chip or token |
| @ / / | mention menu / slash menu (slash only at the start) |
| ⌘U | upload files |
| ⌘. | toggle Agent and Ask only |
| ⌘⇧. | open the teammate picker |
| ⌘⇧M | start dictation; while recording, pause and resume |
| Space held on the focused mic | push to talk |
| While recording: Enter / Esc / ⌘Enter | done / cancel / done and send |
| ⌘J | open or focus Ask from anywhere (09 §3.2) |

Every shortcut appears as a Kbd chip in its tooltip and menu row. ⌘U, ⌘., ⌘⇧. and ⌘⇧M go to the keymap owner (PLAN 9).

---

## 11. Surfaces and mobile

| Surface | Composer |
|---|---|
| Side panel (400, compact) | teammate picker shows the face only; the mode control shows the label on the selected side only; the recording bar hides the Dictate or Talk switch behind a chevron; scope chip lives in the context row (09 §4.4) |
| Thread page (720) | full controls, docked at the column bottom, publishes `--foot-h` so the log never hides under it |
| Agent page | teammate chip locked to the agent; placeholder "Message Sachin" |
| Home hero | lg (40px controls), radius 20, 2 lines tall, autofocus, menus open downward, send glides to the dock (09 §9.6) |
| Phone (under 640) | 44px targets; one tools row (the mode control becomes an icon-only toggle if the row overflows); attach, teammate and voice menus become bottom sheets with a drag handle and snap points (ref 9.7 Vaul, the user's VoiceRx bottom sheet); the composer rides above the keyboard (`interactive-widget=resizes-content` plus a `visualViewport` fallback) with safe-area padding; file chips scroll in one row; hold the mic to talk, slide left to cancel; the recording bar takes the whole tools row and the attach, mode and teammate controls return on Done |

```
 Phone, recording                      Phone, rest
 ┌────────────────────────────────┐    ┌────────────────────────────────┐
 │ Move Northstar to January▌     │    │ Ask about Northstar Bio        │
 │ ┌────────────────────────────┐ │    │                                │
 │ │(x) ● ▁▃▆▇▅▂▁▂▅▃ 0:05 (||)(✓)│ │    │ (clip) [↯|?] (▣)   (mic)  (^)  │  44px targets
 │ └────────────────────────────┘ │    └────────────────────────────────┘
 └────────────────────────────────┘       + env(safe-area-inset-bottom)
```

---

## 12. Motion inventory (all transform or opacity)

| Element | Motion | Timing | Reduced | Reference |
|---|---|---|---|---|
| Focus border and bloom | border switches instantly; bloom opacity 0 to 1 | 150ms in, 100ms out | instant | ref 7 focus, ref 12.1 |
| Menus and flyouts | opacity, `scale(0.96)` to 1, translateY 4px from the origin | 150ms `--ease-enter`; close 100ms | opacity only | ref 7 |
| Paperclip open | linear to bulk crossfade | 100ms | swap | rule 2 |
| Mode thumb | translateX plus fill crossfade | 150ms `--ease-standard` | jump | ref 7 mode change |
| Teammate change | face and name crossfade | 150ms | instant | 09 T13 |
| Chip add / remove | opacity and `scale(0.9)` to 1 / reverse, siblings FLIP | 150ms spring / 100ms + 150ms | opacity / instant | ref 7 chips |
| Send ready | fill 100ms; arrow settles with a 2px spring | 100ms + `--duration-slow` spring | fill only | 03 C2 |
| Send to Stop | crossfade with a 90deg turn | 150ms | crossfade | ref 7 |
| Press (any control) | `scale(0.94)` | 100ms | none | ref 5 press |
| Recording bar open / close | `scaleX` from the mic plus opacity / reverse | 200ms enter / 150ms exit | crossfade | ref 8 |
| Waveform bars | `scaleY` per sample, track `translateX` | 20 samples per second | level dot in 3 steps | ref 8.1, ref 12.3 |
| Live dot ring | `scale(1)` to 1.6, opacity 0.5 to 0 | 1800ms loop, only while recording | static dot | ref 12.4 |
| Pause and Resume morph | rotate and scale crossfade | 150ms | swap | rule 9 |
| Dictated words | opacity and translateY 4px | 200ms, 24ms stagger, 160ms cap | appear | 06 §6.3 |
| Talk voice handoff | bars collapse (scaleX) into the mark; Raya bars fade in | 150ms | instant | ref 1.2 |
| Drop target | overlay opacity | 100ms | same | ref 7 |
| Queued pill | translateY 8px to 0 and opacity | 150ms | opacity | ref 7 queued |
| Landed transcript highlight | `--tone-neutral-soft` layer opacity 1 to 0 | 1200ms after 800ms | static 2s | 03 C5 |

Nothing moves at rest.

---

## 13. Accessibility

- Text area `aria-label` follows the placeholder; the hint line is its `aria-describedby`.
- Attach: `aria-haspopup="menu"`, `aria-expanded`. Mode: `role="radiogroup"` with two `radio`s named "Agent" and "Ask only" and descriptions holding the contracts. Teammate: "Handled by Sachin, Outbound prospector".
- Mic: `aria-pressed` while recording; names "Dictate" and "Stop dictating"; chevron "Voice options". The recording bar is a `group` named "Dictation" (or "Talk"); Pause has `aria-pressed`.
- One polite live region for composer status (listening, added, discarded, paused, queued, offline, restored); errors that block sending are assertive once.
- Targets: 32px controls with 24px minimum visual and 32px hit areas on desktop (WCAG 2.5.8 needs 24), 44px on touch.
- Every colour pair is in `05-tonal-matrix.md` K1 to K14 (0 failures, both modes). Focus is the one 2px `--ring` at 2px offset, never clipped by the card (4px inner padding, rule 18).
- Reduced motion has a designed variant for every row in §12.

---

## 14. Coverage of the composer states

| State (03 and 06 §7) | Section |
|---|---|
| C0 Idle | §1.1 |
| C1 Focused (Agent, Ask only) | §2 |
| C2 Typing, multi-line | §2 |
| C2a Mention, C2b Slash | §2, §6 |
| C2c Attach menu | §2, §3 |
| C2d Mode, C2e Teammate | §2, §4 |
| C2f Armed | §2, §5 |
| C3 Attaching, C3a errors, drag over | §2 |
| C4p Permission, C4 Dictating, paused, C4s No speech, C4b Blocked | §7.4, §7.5 |
| C5 Transcribing | §7.5 |
| Talk (listening, speaking, waiting on you, error) | §7.6 |
| C8 Live run, steer and queue | §2, §8 |
| C9 Queued | §2 |
| C10 Prefilled by Raya | §2 |
| C11 Scoped or locked | §5 |
| C12 Offline | §2 |
| C13 Send failed | §2 |
| C14 Read-only | §2 |
| Limits, restored draft | §2, §9 |
| Mobile | §11 |

## Round-five prototype decisions

The neutral hairline at rest becomes a 1px focus stroke and outer shadow on the full composer while focus is within it. The textarea has no separate outline. Pressing blank composer padding focuses the textarea while buttons, menus and other controls keep their native actions.

The footer has one 32px toolbar row. Attach, mode and teammate sit on the left. The mic split control and send sit on the right. The Agent segment uses the Raya spark. Ask only uses a question bubble. The selected segment shows its name. The unselected segment exposes its name via tooltip and accessible text. A keyboard-operable teammate menu presents each face, name and role. Hover or focus reveals the scope remove control, and the mode helper appears temporarily when switching or while the mode control is in use.

Recording owns the whole footer until it finishes, including while paused. The input retains its neutral surface during every mode and recording state.
