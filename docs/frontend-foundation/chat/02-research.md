# 02. Chat motion and loading: research, principles, 3 directions

Owner: motion and interaction design. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: research and planning only. Nothing under `src/`, `tests/` or config was changed.

House rules for this file and every string it proposes: no em dashes, sentence case, no emoji, numbers as digits.

Inputs read:

- Product: `README.md`, `docs/product-principles.md` ("Agents as people", "Fast and plain", "never cute"), `docs/messaging-and-lifecycle.md`, `docs/reasoning-2026-11-11.md` ("a read in Raya is a chain a person can check, not a paragraph").
- Foundation: `docs/frontend-foundation/PLAN.md` (P3 Instant by default, P4 Quiet intelligence, section 4.2 colour, 4.6 motion tokens, 9.1 to 9.2 loading and motion), `audit/06-interaction-motion.md` (2.4 inventory, 4.5 agent working state, 4.8 snappy non-AI rules). `audit/08-flows-state-ai.md` does not exist yet at the time of writing, so the AI hue below follows PLAN 4.2 (`--ai` violet). If 08 lands with a different decision, 08 wins and section 6 of this file is re-tinted, not redesigned.
- Code: `src/components/AgentState.jsx` and `src/styles/agent-state.css` (today's thinking, scaffolding and working states), `src/components/Face.jsx` (teammate faces with working, waiting, done, paused expressions), `src/genui/Surface.jsx` (declarative generative UI with a `Steps` component), `src/chatLife.js` (chat lifecycle: new, working, answered, needs you).
- Screenshot `images/13.png`: Home hero, "Good afternoon, Ben.", the Ask Raya composer (plus, Agent picker, mic, send), the permanent "Raya can make mistakes" line, two suggestion chips, "From your team" rows with a teammate face.
- Local skills: `hyperframes-animation` (rules, easing doctrine, agent-progress-theater blueprint, svg-path-draw), `react-bits-pro` (AI and Agents block families, reduced motion counts, stagger caps), `high-end-visual-design`, `frontend-design`, impeccable `reference/animate.md`, `hims-ui-godbook/references/interaction-accessibility.md`.
- Web: Linear agent docs, Vercel AI Elements, Attio engineering blog, Smashing Magazine (streaming stability and AI transparency, May 2026), Streamdown, Cursor forum, Raycast manual, Claude Research coverage. Links in section 9.

Confidence tags used in the benchmark: **D** documented in a linked source; **O** observed in the product from working knowledge up to mid 2026, verify on a live account before quoting it as fact.

---

## 1. The tension to settle first

The brief asks for "an animated loading that matches the branding" and "looks unique to Raya". The foundation plan currently says the opposite in two places:

| Rule in force | Where | What it blocks |
|---|---|---|
| "The Raya mark is a logo; it never animates." | 06 §4.5, PLAN 9.2 | Any loader built by animating the spark logo |
| "No gradient, shimmer, blur or perpetual animation except the 6px working dot, skeleton pulse and spinner." | PLAN P4 | A signature loader of any kind, shimmer text |
| "No stagger reveals, no count-ups on load, no typewriter text." | 06 §4.8 | Per-word fade, stepped reveals |
| Every duration at most 300ms, allow list: spinner, skeleton, working dot, highlight | PLAN P3, 06 §4.9 | A loader loop longer than 300ms unless allow-listed |

Both sides are right about something. The plan is right that Raya today over-performs (ghost bubbles with blur and shimmer, a breathing logo, an orbiting ring, bubbles landing 320ms apart so a 4-bubble answer takes 1.4s to appear after it is ready, `agent-state.css:7-53`). The brief is right that the chat is the heart of the product and a generic spinner plus three dots makes Raya look like every other wrapper.

**Proposed resolution (needs the lead architect's sign-off, open question 1):** keep P4's spirit and amend its letter.

1. The logo still never animates. The spark is also the most generic AI glyph on the market, so animating it would fail the "non-AI-cliche" constraint anyway.
2. Add exactly one allow-listed signature element, the **work mark**, which replaces the 6px working dot inside chat turns only. It is driven by real state (steps, sources, results), never by a timer alone, and it stops the frame the work resolves.
3. Streamed text may fade in per word at `--duration-fast` (100ms), opacity only. This is not typewriter text (no caret theatre, no artificial pacing slower than arrival) and it is not a stagger (each word's fade starts when its word arrives). Add it to the 06 §4.9 allow list.
4. Everything else in P3, P4 and 06 §4.8 stays: no shimmer text, no blur, no gradients, no sparkle on actions, no ambient motion outside a live turn.

---

## 2. Benchmark: how 10 products handle the chat turn

### 2.1 Product profiles

**Claude.ai.** Send commits the user message instantly; the composer's send arrow becomes a stop square (O). An animated Claude mark sits under the turn while the model works, so the brand itself is the loader (O). Extended thinking shows as a collapsible "Thinking" block that becomes a past-tense summary when done (O). Tool use renders as compact rows ("Searched the web", a result count) that expand to the queries and sources (O). Research shows a progress card with a running source count and elapsed time, then flips to "Research complete" with final totals (D, third-party review). Text streams in small chunks with a soft fade, no visible caret (O). Artifacts open in a side panel so the chat stays readable (O). Interrupted replies keep the partial text with a Retry (O).
Steal: the brand as loader, but only because Claude's mark is distinctive; the progress card with count and time. Avoid: nothing structural, but a generic spark would not carry the same idea for Raya.

**ChatGPT.** Before the first token a single pulsing dot holds the reply slot (O). Reasoning models show a shimmering "Thinking" label with a rotating summary line, collapsing to "Thought for N seconds" (O; pattern reproduced widely, D for the component libraries). Web search shows favicon chips as sources are read (O). Streaming ends each line with a filled dot cursor (O). Image generation resolves from blurred to sharp, top to bottom (O). Stop is a square; regenerate and edit-and-resend live on hover actions (O). Voice: dictation turns the composer into a live waveform with a confirm tick; Voice mode is a full-screen orb (O). The shimmer text is now so common it reads as "an AI is here", which is exactly what Raya should avoid; it also renders blocky in Firefox (D, add-on exists to fix it).
Steal: one placeholder before first token, then the placeholder dies; "Thought for N seconds" as a durable receipt. Avoid: shimmer text; the orb.

**Perplexity.** The question becomes the page heading the moment you send (O). Work shows as named phases with an expandable step list (D, LangChain case study), sources appear as a row of favicon cards before the answer text, so the user sees evidence first (O, and D for persistent sources panel). The answer streams with inline numbered citations, hover previews the source (D, eWeek). "Sources" and "Steps" tabs keep the evidence one click away after the fact (D, Built In). Follow-up suggestions arrive at the end (O).
Steal: evidence before prose; citations that arrive with the sentence they support; steps kept as a tab, not deleted. Avoid: nothing major; the favicon wall gets noisy past 6.

**Linear (Agents, Asks).** Agent work is a typed stream of activities: thought, action (tool, parameter, result), elicitation (needs input), response, error (D). Thoughts can be ephemeral, replaced by the next activity, which is exactly right for "thinking" (D). An agent must acknowledge within 10 seconds or it is marked unresponsive, and the recommended first move is an immediate thought activity (D). Linear's general motion is short, mostly 100 to 200ms, with optimistic local-first updates so nothing waits on the network (O).
Steal: the activity taxonomy (it maps 1:1 onto Raya's needs), ephemeral thinking, a hard acknowledgement budget. Avoid: Linear's agent UI is deliberately plain; Raya needs more identity than that.

**Vercel v0 and AI Elements.** v0 shows "Thought for Ns", then a list of files being written with per-file progress, while the preview builds (O). AI Elements (now moving into shadcn) ships `Reasoning` (opens while streaming, closes when done, shows a duration), `Chain of Thought` (discrete labelled steps with search results), `Tool` (name, inputs, output, state) and `Shimmer` (gradient text sweep) (D). The newer shadcn guidance replaces Shimmer with a Trace component with status running (D).
Steal: the component split (reasoning, steps, tool, message) is the right decomposition for the rebuild, and it is shadcn-native. Avoid: the default Shimmer; installing the blocks unharmonized.

**Cursor.** Tool calls render as one-line rows ("Read file", "Edited file" with +12 -3 diff counters) grouped under "Explored N files" (O, D for the grouping). A todo checklist tracks the plan (D). The best documented failure in the set: a generic "Planning next moves" spinner with no last tool and no elapsed time, which users read as frozen, and which sometimes is (D, forum threads and a feature request asking for last tool plus elapsed seconds). Grouping later hid UI people needed (D).
Steal: diff counters as tabular numbers; checklist as plan. Avoid: a status with no object and no clock; collapsing so hard that results disappear.

**Notion AI.** Notion 3.0 rebuilt AI around agents (D). Agents have a face avatar that changes expression while working (O). Steps are reported hidden by default (D, headline only). Notion's design lead frames the goal as quality over distinctiveness (D, Fortune).
Steal: a face as presence is proof that Raya's existing `Face.jsx` is a real asset. Avoid: hiding steps entirely; Raya's trust story needs them one click away.

**Rox.** An agent per account ("agent swarm") on top of CRM, email and calendar (D, OpenAI and Contrary). A prioritized action feed with one-click execution and an agent activity log (D, pricing page). Dictation was added to chat on iOS (D, App Store notes). Little public detail on chat motion.
Steal: the action feed as the thing chat hands off to; the activity log as the durable trace. Avoid: claiming parity on motion we have not seen.

**Attio (Ask Attio).** The model emits fenced JSON blocks naming UI components; a streaming JSON parser renders components before their block finishes, so cards fill in progressively (D). A streaming-aware Markdown parser suppresses unfinished syntax (no half bold, no broken link) (D). Network chunks are re-paced to a steady display rate (D). Components include record cards, follow-ups and call snippets with an inline player (D).
Steal: the whole approach, which matches Raya's `genui/Surface.jsx` model; render cards from partial data at final size. Avoid: nothing; this is the reference for generative UI streaming.

**Raycast.** Speed is the product: keyboard first, the AI picks tools itself and shows each call as it happens (D). When a tool needs approval, the chat pauses on a card that describes the action, and the docs warn the description is model written (D). Quick AI hands off to full chat in one keystroke (D).
Steal: approval as a pause inside the stream, not the end of the turn; one-keystroke escalation. Avoid: Auto approval as default (Raya's promise is the opposite).

### 2.2 Cross matrix: the best move per moment

| Moment | Best in class | The move | Raya takes |
|---|---|---|---|
| Send transition | Perplexity, Claude | Message commits in the same frame; question becomes the turn's anchor; send becomes Stop | Yes, plus the composer keeps focus and a draft is never lost on error |
| Thinking indicator | Linear (ephemeral thought), ChatGPT ("Thought for Ns") | Placeholder that is replaced, then a past-tense receipt | Yes, with real verbs ("Reading 18 replies"), never "Thinking" past 300ms |
| Multi-step progress | Perplexity steps, Cursor todos, Claude Research card | Named steps, current one marked, count and clock | Yes, as a rail (section 6 B) |
| Streaming reveal | Attio, Streamdown, Claude | Decouple arrival from display, word granularity, short opacity fade | Yes, 100ms per word, opacity only, frame-batched |
| Generative UI entrance | Attio | Component renders from partial data, at final size | Yes, plus actions disabled until complete |
| Citations | Perplexity | Evidence before prose; inline chips arrive with the sentence | Yes, with Raya's record-and-date rule (reasoning doc) |
| Stop and retry | Claude, ChatGPT | Stop keeps partial output; retry keeps the original | Yes, with "Stopped" marker and nothing sent or written |
| Error recovery | Smashing patterns, Linear error activity | Name the failing tool, itemize partial success, offer the fix | Yes; "Gmail did not answer. 3 of 4 steps done. Retry Gmail." |
| Voice input | ChatGPT dictation, Rox | Waveform in the composer, transcript lands as editable text | Yes; never auto-send |
| Staying fast | Linear, Raycast | Optimistic local state, keyboard, no fake latency | Yes, already PLAN P3 |

### 2.3 What the leaders share

1. They separate **ephemeral** state (thinking, current step) from **durable** record (actions taken, sources, results). The ephemeral thing animates; the durable thing does not.
2. They name the object of the work. The worst documented case in this set (Cursor's "Planning next moves") is the one without an object or a clock.
3. Evidence comes early. Sources before prose (Perplexity), source counts while working (Claude Research).
4. Collapse, never delete. Every finished process leaves a one-line receipt that opens back up.
5. The fastest products do not have faster animations; they have fewer waits. Optimistic commit, streaming, and the absence of artificial delay do more than any easing curve.

---

## 3. Principles for Raya's chat motion

Each has a check a reviewer or test can run.

| # | Principle | Check |
|---|---|---|
| C1 | **Commit in one frame.** The user's message, the cleared composer and an empty turn slot appear in the same frame as Enter. | Measured: message node in DOM within 16ms of keydown; no `setTimeout` before it |
| C2 | **Something true within 100ms.** The turn slot shows the work mark plus the first real label ("Reading your deals") within 100ms, from local knowledge of the intent, before the network answers. | Turn label present at 100ms in the trace |
| C3 | **Words, not spinners.** Any wait over 300ms shows a verb and an object. "Thinking" is allowed only for the first 300ms. | Copy lint: no "Thinking", "Working", "Loading" label visible past 300ms |
| C4 | **Ephemeral moves, durable rests.** Only the current step animates. Done steps, sources and cards are still. | At most 1 running animation per turn (tests can count `getAnimations()`) |
| C5 | **Kill the pulse on resolve.** The frame a step resolves, its loop stops and its icon swaps. No loop outlives its state. | No running animation on an element whose `data-state` is done |
| C6 | **Stream early, pace steady.** Arrival is buffered and flushed once per animation frame; words fade in at 100ms, opacity only. Display never runs slower than arrival plus 1 frame. | rAF-batched writes; no per-character DOM nodes |
| C7 | **Never shift what the reader is reading.** Content above the streaming line never moves. Auto-scroll only within 60px of the bottom; a scroll up pauses it and shows "Jump to latest". | Overflow test: `scrollTop` unchanged when user is scrolled up |
| C8 | **Structure lands whole or at final size.** Partial Markdown is suppressed; tables and code buffer to a complete row or block; cards render as skeletons at final size and fill in. | No CLS inside the turn above 0.01 |
| C9 | **Nothing approvable while incomplete.** A card's Approve or Send is disabled with the reason "Still writing" until its data is complete. | Disabled reason present while `streaming` |
| C10 | **Stop is always one key away and keeps work.** Esc (in the turn) or the Stop button halts within one frame; partial text stays with a "Stopped" marker; nothing sends or writes. | Esc during stream stops; no write events after stop |
| C11 | **Blame the tool, keep the progress.** Errors name the failing service, list what succeeded, and offer Retry for the failed part only. | Error copy lint against the 06 §4.8 cap |
| C12 | **Time is honest.** Elapsed time appears at 2s in Geist Mono tabular numbers; at 10s the turn offers "Run in background" (PLAN 9.1). Stall over 8s with no new activity changes the label to "Still waiting on Gmail" rather than looping silently. | Clock visible at 2s; stall copy at 8s |
| C13 | **Reduced motion is designed, not deleted.** Same states, same order, same information; movement replaced by state swaps and opacity (section 5). | Reduced-motion snapshot shows every state |
| C14 | **One AI hue, used for provenance only.** Violet marks what Raya proposes or is doing; green means primary action and success. The work mark is violet while working and green when done. | Colour audit: violet never on a primary button |

---

## 4. Motion craft rules applied from the local skills

| Source | Rule | How it lands in Raya chat |
|---|---|---|
| hyperframes-animation, easing doctrine | Smooth beats bouncy. Critically damped is the house default; overshoot is a rare playful register. Vary energy within smooth families. | `--ease-enter` (fast launch, long settle) for arrivals, `--ease-standard` for state changes, `--ease-exit` for leaving. `--ease-spring` only on the done check, at most 2% overshoot, transform only, never opacity |
| hyperframes, agent-progress-theater blueprint | "The pulse dies the instant the result lands." Loops are diegetic, finite and killed at resolve. Badge flip from outline to solid check; tense flip ("Reading" to "Read") | C5. Step labels flip tense on completion. The check draws in 150ms |
| hyperframes, svg-path-draw | Measure path length, never guess; stroke-dasharray plus dashoffset | Work mark strokes (section 6 A). Paint cost is fine at 16px; precompute lengths once |
| hyperframes, critical constraints | Pre-calculated layout, spatial motion through transforms only | Rail bead moves by `translateY` to precomputed step offsets, never `top` |
| impeccable animate | Write a motion thesis: focal moment, continuity, feedback, budget. Exit faster than enter. Loops stop when offscreen. Reduced motion keeps meaningful opacity and colour | Thesis below. Loops pause via `IntersectionObserver` and `visibilitychange` |
| impeccable animate | "A generic fade-and-rise ... is not a thesis" | The signature must come from Raya's own world: the deal ledger, the pipeline, the teammate |
| high-end-visual-design | Custom cubic-beziers, GPU-safe properties, no blur on scrolling content, `will-change` only while animating | Adopt. Reject its 800ms blur-up entrances: wrong register for an operate-and-read surface |
| frontend-design | Pick one memorable thing and execute it precisely | The work mark is the one thing. Everything around it stays quiet |
| react-bits-pro | AI blocks (`ai-chat`, `agent-activity`, `tool-calls`, `agent-plan`, `prompt-input`) are starting points that must be harmonized; zero animated elements without a reduced-motion fallback; stagger capped near 500ms total | Use as structural reference only (licence and tier permitting); no list stagger above 3 items x 40ms, and only for source chips |
| hims-ui-godbook, interaction | Only the control the user pressed spins; one `announce()`; Esc closes the top layer only; disabled controls say why; skeletons at real size | Stop is the only spinning control; turn progress is announced once per step, politely; "Still writing" disabled reason |

**Motion thesis for the chat (impeccable format).**

- Focal moment: the work mark at the head of a live turn, building as real steps complete, then settling into the turn's receipt.
- Continuity: question to turn anchor; steps to receipt; card skeleton to filled card; voice waveform to editable text.
- Feedback: send press, stop, approve and reject, copy, retry. Each answers in one frame with the smallest visible change.
- Budget: one running loop per visible turn, one per page outside chat (the agent working dot). No filter animation, no backdrop blur, no shimmer.

---

## 5. Timing, tokens and reduced motion (research findings to carry forward)

### 5.1 Response budget for a chat turn

| From send | What the user sees | Source of the number |
|---|---|---|
| 0 to 16ms | Message committed, composer cleared, send becomes Stop | C1, Linear and Raycast practice |
| up to 100ms | Turn slot with work mark and first label from local intent ("Reading your deals") | C2, Nielsen's 0.1s limit |
| 300ms | If still no server activity: label holds, nothing new appears (PLAN 9.1: indicators only after 300ms applies to controls; the turn already has its label) | PLAN P3 |
| first token | Placeholder label is replaced by the first real step or by text; never both animating | Linear ephemeral thought |
| 2s | Elapsed clock appears, Geist Mono | PLAN 9.1 |
| 8s no activity | Stall copy names what it waits on | Cursor anti-pattern |
| 10s | "Run in background" offered; the turn keeps working if the user leaves | PLAN 9.1 |
| done | Steps collapse to a receipt: "Read 18 replies, matched 3 contacts. 12s" | ChatGPT, Claude, v0 |

### 5.2 Tokens (from PLAN 4.6, with chat roles)

| Token | Value | Chat use |
|---|---|---|
| `--duration-fast` | 100ms | Per-word fade, icon swap on step done, press, Stop swap |
| `--duration-base` | 150ms | Step label tense flip, check stroke draw, citation chip enter, hover preview |
| `--duration-moderate` | 200ms | Card skeleton enter, receipt collapse, new turn slot enter |
| `--duration-slow` | 300ms | Rail bead travel between steps, card expand to detail |
| exits | 100 / 150 / 200ms | Always one step shorter than the matching enter |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | State changes, bead travel |
| `--ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | Arrivals: turn slot, card, chip |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Leaving: placeholder, skeleton |
| `--ease-spring` | `linear(...)` per PLAN | Done check only |
| Work mark loop | 1200ms per breath, allow-listed | Replaces the 1.6s working dot inside turns; faster cadence reads as alive, not anxious |

Proposed chat-only aliases, so the components read in intent and the tokens stay single-source: `--chat-word-in: var(--duration-fast) linear`, `--chat-step-flip: var(--duration-base) var(--ease-standard)`, `--chat-card-in: var(--duration-moderate) var(--ease-enter)`, `--chat-bead: var(--duration-slow) var(--ease-standard)`.

### 5.3 Reduced motion, designed

| Element | Full motion | Reduced motion (same information) |
|---|---|---|
| Streamed text | Per-word 100ms opacity fade | Appears per sentence, no fade; still streams, so the wait is not longer |
| Work mark | Strokes draw, current slot breathes | Static mark showing completed strokes; the current slot is a hollow outline; the count updates as text ("2 of 4") |
| Rail bead | Travels 300ms | Jumps; current node gets a 2px ring |
| Step done | Check draws, label flips tense | Icon swaps instantly, label flips |
| Card entrance | Fade plus 4px rise | Fade 100ms, no travel |
| Voice waveform | Bars scale with amplitude | One level bar changing opacity in 3 steps, plus "Listening" text |
| Elapsed clock | Ticks every second | Ticks every 5 seconds (less churn for vestibular and screen magnifier users) |

`html[data-motion="off"]` (PLAN 9.4) removes the fades too, but keeps every state swap and label.

---

## 6. Three brand-motion directions for the signature loader and chat language

All three share sections 3 to 5. They differ in the one memorable thing.

### A. Tally: the work mark is a ledger count

**Mood words:** crafted, countable, quietly satisfying, ledger, earned.

**Sketch in words.** A 16px mark built from short strokes, the way a rep tallies calls on paper: up to 4 upright strokes, then a diagonal that slashes the group. Each real step that completes draws one stroke (150ms path draw, `--ease-standard`). The slot for the next stroke breathes as a faint outline (opacity 0.3 to 0.7, 1200ms) while that step runs; that breath is the only loop on the turn. When the job completes, the diagonal slashes through in 150ms and the mark turns from violet to green with a 2% spring on scale, then stops for good and becomes the receipt's leading glyph ("4 steps. 12s"). Jobs with more than 4 steps start a second group, capped at 2 groups, after which a Geist Mono count takes over ("9 of 14"). Quick answers with no steps draw a single stroke on first token and slash on done, so even a 1.5s reply has a beginning and an end. The same mark, static, sits on rows in Recents, on agent job rows and in the Activity log, so the loader is also the receipt everywhere.

**Why it fits.** Sales runs on tallies: dials, meetings booked, follow-ups, quota. The mark literally counts work done, which is Raya's promise ("teammates do the busywork, you approve"). It is evidence-shaped, matching the reasoning doc's "a chain a person can check": every stroke is a step you can open. It avoids every AI cliche (no spark, no orb, no shimmer). It is tiny, SVG, and cheap.

**Risks.** Tally marks can read as a prison wall count or a hashtag at a glance; the diagonal angle and stroke weight must be tuned to read as "counted" at 16px. Stroke draw animates `stroke-dashoffset`, which is paint, not compositor; fine at 16px but never scale the mark up for hero use without testing. The 4-plus-slash grammar breaks for long jobs, hence the cap and mono count. Needs real step events; a turn with no steps must not fake strokes on a timer.

### B. Rail: a pulse that travels the pipeline

**Mood words:** procedural, precise, calm, auditable, in motion.

**Sketch in words.** A 2px vertical rail runs down the left edge of a live turn, like a pipeline's stage line. Each step is a node on it with a plain label ("Reading 18 replies from Northstar"). A 6px violet bead sits on the current node and breathes (the one loop). When a step completes, the node fills green with a check (150ms), the label flips tense ("Read 18 replies"), and the bead travels to the next node in 300ms on `--ease-standard` by `translateY` to a precomputed offset. Sources found by a step land as chips on its row, the count ticking in mono. A generative card (draft email, CRM change) grows out of the node that produced it, at final size, so the user can see which step made it. On done, the rail collapses into a one-line receipt (200ms) that reopens to the full rail. Approvals are a node too: the bead stops on it and turns amber "Needs you", so a pause in the work is visible on the same line as the work.

**Why it fits.** Raya's world is stages: pipeline stages, sequence steps, journey steps, the reasoning chain (facts, steps, next). A rail makes every agent run legible as a pipeline the user already understands, and it is the natural container for approvals inside the stream (Raycast's best idea). It is also the most direct expression of Linear's activity taxonomy (thought, action, elicitation, response, error each get a node style).

**Risks.** Closest to the generic stepper and chain-of-thought components (Vercel, Perplexity), so on its own it is not distinctive enough to be the "unique to Raya" moment. Adds vertical height on short answers; must not render for a reply with fewer than 2 steps. Rail plus streaming text plus cards is three moving regions; C4 (one loop per turn) has to be enforced.

### C. Presence: the teammate is the loader

**Mood words:** human, attentive, warm, colleague, present.

**Sketch in words.** Raya already draws each agent's face (`Face.jsx`) with expressions for working (eyes down to the right), waiting (eyebrows up, leaning in), done (happy) and paused (eyes closed). In this direction the face at the head of the turn is the loader. On send, the face's eyes move to the user's message (a 150ms transform on the iris group only), acknowledging it. While working, the eyes shift between the step label and the "page" every 1200ms, reading. Waiting on approval, the eyebrows lift and the presence dot turns amber. Done, the face settles to the happy expression in 150ms and stops. For Raya itself (not a named agent), a faceless variant uses the same eye-group motion on a neutral tile. Steps and text follow section 3 plainly; the face is the only signature.

**Why it fits.** "Agents as people" is principle 4 in `product-principles.md` and the pitch is "Hire AI teammates". A face that looks at your message and then at its work is the most literal way to say a teammate took your request. Notion's agent faces prove the category accepts it, and Raya already owns the asset.

**Risks.** The founder's voice rule is "never cute"; animated faces drift toward cute fast, especially in approvals and admin flows where copy must be plain and exact. At 24px the eye motion is barely legible; at 40px it competes with the content. Faces are inline SVG built from many shapes; animating sub-groups is fine, re-rendering the markup per frame is not. Team threads show several faces at once, which multiplies motion and breaks C4. The logo-morph alternative (the spark contracting and unfolding) was considered for this slot and rejected: it violates "the logo never animates" and the spark is the most cliche AI glyph available.

### 6.4 Scorecard

Scored 1 to 5 against the brief and the foundation rules.

| Criterion | A Tally | B Rail | C Presence |
|---|---|---|---|
| Unique to Raya | 5 | 2 | 4 |
| Non-AI-cliche | 5 | 4 | 3 |
| Explains multi-step work | 4 | 5 | 2 |
| Works for a 1.5s answer | 4 | 2 | 4 |
| Fits "Quiet intelligence" P4 | 4 | 4 | 2 |
| Fits "Agents as people" | 2 | 2 | 5 |
| Performance at 60fps | 5 | 5 | 3 |
| Reduced-motion alternative | 5 | 5 | 3 |
| Reuse outside chat (Recents, jobs, Activity) | 5 | 3 | 3 |
| **Total** | **39** | **32** | **29** |

**Recommendation for the next stage (open question 2):** A as the signature, B as the structure, C left at today's static expressions. Concretely: the Tally mark sits at the head of the turn and at the top of the rail; the rail appears only for runs of 2 or more steps; each stroke on the mark corresponds to a node on the rail, so the identity and the evidence are the same thing. Faces keep their state expressions on avatars without animating, which keeps "agents as people" without making the loader cute.

---

## 7. Anti-patterns to ban in the rebuild

| Anti-pattern | Seen where | Why it fails Raya |
|---|---|---|
| Shimmer or gradient-sweep text on "Thinking" | ChatGPT, AI Elements `Shimmer`, today's `raya-mark-scaffolding` | The signature of generic AI; P4 |
| Bouncing three dots as the main state | Today's `agent-state-typing` | Says nothing; allowed only as nothing at all (removed) |
| A status with no object and no clock | Cursor "Planning next moves" | Reads as frozen; C3, C12 |
| Ghost bubbles with blur and shimmer | `agent-state.css:52-53` | Fake structure, filter cost, motion on content |
| Answer bubbles landing on a timer (320ms apart) | `agent-state.css:29-32` | Artificial latency after the answer is ready; C6 |
| Animating the logo | `raya-mark-*` breathe, spin, orbit | Logo is identity, not status; 06 §4.5 |
| Typewriter pacing slower than arrival | Common demo pattern | Pretends to work; P3 |
| Auto-scroll that fights the reader | Most chat clones | C7 |
| Half-rendered Markdown, tables appearing cell by cell | Naive streaming | C8 |
| Approve enabled on a half-streamed card | Not observed, but easy to ship | Could approve a partial email; C9 |
| "Something went wrong" banners | Generic | No tool named, no partial success; C11 |
| Persistent disclaimer under the composer | `images/13.png` "Raya can make mistakes" | Noise in the main flow; 06 open question 3 |
| Sparkle icon on actions | `images/13.png` "Review 13 changes" | 06 §4.8; the spark is the logo only |
| Orb or full-screen voice mode | ChatGPT Voice | Theatre; Raya's voice job is dictation into a draft |
| Collapsing that hides results | Cursor "Explored N tools" hiding app UIs | Collapse steps, never outputs |

---

## 8. Open questions for the lead architect

1. Amend PLAN P4 and 06 §4.9 to allow one signature work mark (chat turns only, state-driven, killed on resolve) and per-word 100ms opacity fades on streamed text? Without this, sections 6 A and C cannot ship.
2. Confirm the direction pick (A signature plus B structure) before the state spec and prototype are written.
3. `audit/08-flows-state-ai.md` is not written yet. If it moves the AI hue off violet `--ai` (`#6941C6` light, `#B9A6FF` dark), the work mark's working colour follows it; done stays green `--primary`.
4. Approval inside the stream: should the turn keep working on independent steps while one step waits for approval (parallel), or stop at the first approval (serial)? Changes how the rail and mark show "Needs you".
5. Voice: dictation only (transcript into the composer, never auto-send), or also a spoken reply? This file assumes dictation only.

---

## 9. Sources

Documented sources used above (read 7 Dec 2026):

- Linear, agent interaction and best practices: https://linear.app/developers/agent-interaction, https://linear.app/developers/agent-best-practices, changelog https://linear.app/changelog/2025-07-30-agent-interaction-guidelines-and-sdk
- Vercel AI Elements: Reasoning https://elements.ai-sdk.dev/components/reasoning, Chain of Thought https://elements.ai-sdk.dev/components/chain-of-thought, launch https://vercel.com/blog/introducing-ai-elements, shadcn migration https://ui.shadcn.com/docs/ai-elements
- Attio, Ask Attio technical write-up: https://attio.com/engineering/blog/ask-attio-a-technical-look-at-our-new-agent
- Smashing Magazine, Designing stable interfaces for streaming content (May 2026): https://smashingmagazine.com/2026/05/designing-stable-interfaces-streaming-content/
- Smashing Magazine, Practical interface patterns for AI transparency, part 2 (May 2026): https://smashingmagazine.com/2026/05/practical-interface-patterns-ai-transparency/
- Streamdown animation docs: https://streamdown.ai/docs/animation
- Upstash, smooth streaming: https://upstash.com/blog/smooth-streaming; LibreChat smooth streaming: https://www.librechat.ai/docs/features/smooth_streaming
- Cursor forum: status spinner request https://forum.cursor.com/t/make-agent-status-spinner-informative-last-tool-elapsed-time/156023, stuck state https://forum.cursor.com/t/cloud-agent-stuck-in-planning-next-moves/175441, hidden tool details https://forum.cursor.com/t/new-version-hides-agent-tool-call-details-in-defiance-of-setting/165292
- Raycast manual, AI extensions: https://manual.raycast.com/ai/ai-extensions; changelog 2.3 https://raycast.com//changelog/macos/2-3
- Perplexity: LangChain case study https://langchain.com/breakoutagents/perplexity; Built In https://builtin.com/artificial-intelligence/what-is-perplexity-ai; eWeek cheat sheet https://www.eweek.com/fr/news/perplexity-ai-cheat-sheet/
- Claude Research: Anthropic https://www.anthropic.com/news/research; progress card review (via Harvard tagteam mirror of a news report) https://tagteam.harvard.edu/hub_feeds/3382/feed_items/13720721/content
- Rox: OpenAI customer story https://openai.com/index/rox; Contrary Research https://research.contrary.com/reports/rox; pricing https://rox.com/pricing; iOS app https://apps.apple.com/mx/app/rox-ai/id6740219278
- Notion: design thinking https://www.notion.com/blog/the-design-thinking-behind-notion-ai; Fortune interview https://fortune.com/2026/06/12/it-isnt-our-goal-for-design-to-be-distinctive-says-notion-design-head-randy-hunt-on-prioritizing-quality-over-novelty-when-building-ai-apps/; steps hidden by default (headline only) https://createwith.com/tool/notion/updates/notion-agent-hides-steps-by-default
- ChatGPT shimmer rendering issue in Firefox: https://addons.mozilla.org/en-CA/firefox/addon/chatgpt-shimmer-fix

Everything tagged **O** in section 2 comes from working knowledge of the products up to mid 2026 and should be checked on a live account before it is quoted outside this team.
