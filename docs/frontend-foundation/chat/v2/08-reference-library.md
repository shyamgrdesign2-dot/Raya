# 08. Chat v2 reference library: motion and visual references

Owner: chat v2, motion and interaction design. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: research. Nothing under `src/`, `tests/` or config was touched.

Board: [`refs/index.html`](refs/index.html) (thumbnails, links, live motion samples of every pattern below). Stills: `refs/<category>/<slug>.png`, 87 headless Chrome captures of public pages at 1280 x 800, for internal study only. Logged-in product UIs (Claude.ai, ChatGPT, Gemini, Copilot, Notion, Linear, Attio, Rox) were not captured: no login was used or bypassed. Those rows say so and are listed in section 14 as screen recordings to take on a real account.

House rules for this file and every string it proposes: no em dashes, sentence case, terse copy, numbers in Geist Mono in the UI, GPU-only motion (transform, opacity), and a reduced motion alternative for every animation.

## How to read this

- **Tags.** **D** documented in the linked source. **O** observed in the product from working knowledge up to mid 2026; verify on a live account before quoting it as fact. **I** in-house code the user already built (Pm-Doctor-Portal worktrees), with file paths.
- **Each reference** gives: what is good (the motion property, timing, easing or visual detail), what Raya borrows, and the still.
- **Each category** ends with **Patterns to adopt**: a spec table (element, property, distance, duration, easing, reduced motion) that uses the PLAN §4.6 motion tokens: `--duration-fast` 100ms, `--duration-base` 150ms, `--duration-moderate` 200ms, `--duration-slow` 300ms, exits 100/150/200ms, `--duration-highlight` 1200ms, `--ease-standard` `cubic-bezier(0.2,0,0,1)`, `--ease-enter` `cubic-bezier(0.16,1,0.3,1)`, `--ease-exit` `cubic-bezier(0.4,0,1,1)`, `--ease-spring` (the `linear()` curve in PLAN). Loops longer than 300ms are named explicitly and are only allowed while a turn is live (the PLAN P3 allow list needs the 3 loops in §1 added; open question Q1).
- **Feedback map.** Section 13 maps every point of the user's v1 feedback to the references that answer it.

| # | Category | Refs | Still folder |
|---|---|---|---|
| 0 | Galleries to keep hunting in | 10 | `refs/00-galleries/` |
| 1 | Working and thinking indicators, brand marks in motion | 8 | `refs/01-thinking/` |
| 2 | Step and tool progress | 7 | `refs/02-steps/` |
| 3 | Streaming text reveal and turn completion | 6 | `refs/03-streaming/` |
| 4 | Generated cards: entrance, update, collapse | 7 | `refs/04-cards/` |
| 5 | Approvals and accept or reject feedback | 6 | `refs/05-approvals/` |
| 6 | Citations and source hover cards | 7 | `refs/06-citations/` |
| 7 | Composer: focus, mode switch, plus menu, attachments | 6 | `refs/07-composer/` |
| 8 | Voice: recording, live waveform, transcription, pause | 8 | `refs/08-voice/` |
| 9 | Chat panel: open, dock, expand to full page and back | 8 | `refs/09-panel/` |
| 10 | Empty and first-run chat, suggestions | 8 | `refs/10-empty/` |
| 11 | Error, retry and stopped states | 7 | `refs/11-errors/` |
| 12 | In-house references (Doctor Agent, VoiceRx) | 4 | none (code) |

---

## 0. Galleries to keep hunting in

These are sources, not patterns. Each line says what to search for there. Most motion on these sites is video or Lottie, so the still is the landing page only.

| Gallery | URL | What to pull from it | Still |
|---|---|---|---|
| Mobbin, web AI chat UI | https://mobbin.com/explore/web/screens/ai-chat-ui | Real screens of ChatGPT, Claude, Perplexity, Notion AI. Use the flow view for "send to answer" and "voice" flows. Full flows need a paid seat (D, Banani). | `refs/00-galleries/mobbin-ai-chat.png` |
| Page Flows | https://pageflows.com/ | Recorded user flows with video, best for open, expand and voice transitions frame by frame. | `refs/00-galleries/pageflows.png` |
| Refero | https://refero.design/ | Searchable screens and flows; search "AI agent", "approval", "citation". | `refs/00-galleries/refero.png` |
| AI UX Playground | https://aiuxplayground.com/ | Product teardowns of AI patterns (Perplexity citations, ChatGPT agent). The most useful gallery for this brief. | `refs/00-galleries/aiuxplayground.png` |
| SaaSFrame, AI chat | https://www.saasframe.io/patterns/ai-chat | AI chat states on marketing and product pages, with prompt text. | `refs/00-galleries/saasframe-ai-chat.png` |
| Dribbble, "ai agent chat" | https://dribbble.com/search/ai-agent-chat | Motion shots: spark loaders, card entrances, voice orbs. Treat as mood, not spec; most shots are not shipped products. | none (headless capture returned a blank bot-check page) |
| Behance, "ai chat interface" | https://www.behance.net/search/projects/ai%20chat%20interface | Case studies with full state sheets. | `refs/00-galleries/behance-ai-chat.png` |
| Godly | https://godly.website/ | Live web motion, filter by "AI". Good for gradient stroke and hero motion, too loud for in-product chat. | `refs/00-galleries/godly.png` |
| Rive marketplace | https://rive.app/marketplace/ | State-machine loaders and orbs (idle, listening, thinking, speaking inputs). Check each file's licence. | `refs/00-galleries/rive-marketplace.png` |
| LottieFiles, "ai load" | https://lottiefiles.com/free-animations/ai-load | Free AI loaders under the Lottie Simple License (D). Most are orbiting sparkles, the cliché to avoid; useful as a "what not to do" set. | `refs/00-galleries/lottiefiles-ai.png` |
| UI8 | https://ui8.net/ | Paid kits. Blocked for headless capture (returned an error page), so no still. | none |

---

## 1. Working and thinking indicators, brand marks in motion

The question this answers: what moves while Raya works, and how does it say what it is doing. Feedback point 2 (remove the tally mark, use the Raya spark) and point 7 (clearer, better-looking thinking) live here.

**1.1 Claude.ai and Claude desktop: the brand mark is the loader** (O)
- URL: https://claude.com/blog/research (public launch page; product UI needs login).
- Good: while a reply is generating, Claude's own starburst mark animates under the turn; when the reply lands, the mark rests. There is no separate spinner, no shimmer bar. Extended thinking is a collapsed row ("Thought for 12s") the user can open. Research shows a progress card with running source count, then a final summary. The brand itself carries "I am working" because the mark is distinctive.
- Borrow: the Raya spark (`src/icons.jsx` "spark", the green logo box in `Shell.jsx`) becomes the working mark in a turn. It rests the frame the work resolves. Thinking collapses into one past-tense line.
- Still: `refs/01-thinking/claude-research.png`

**1.2 Google Gemini: gradient energy with a direction** (D)
- URL: https://design.google/library/gemini-ai-visual-design
- Good: gradients have a sharp leading edge and a diffuse tail, so motion always points somewhere. Each animation has a defined start and end that mirrors the user's action; speed gives anticipation then release. Radial ripples stand for voice. Inner motion shows "thinking, analysis, synthesis". Loading shapes come from Material 3 Expressive.
- Borrow: direction. Raya's working mark moves in one direction (clockwise, toward the text it is about to write), never a symmetric throb. The AI gradient (`--ai-gradient`) has a leading edge in the card stroke sweep (§4).
- Still: `refs/01-thinking/gemini-visual-design.png`

**1.3 Microsoft 365 Copilot redesign: different animation per phase** (D, secondary)
- URL: https://www.microsoft.com/en-us/microsoft-365/blog/2026/05/28/introducing-a-new-design-for-microsoft-365-copilot/ and the icon write-up https://www.neowin.net/news/microsoft-explains-why-it-took-months-to-redesign-the-copilot-icon/
- Good: the Copilot mark animates differently for Thinking, Planning and Retrieval (reported by Neowin and Windows Report). The same gestures carry across Windows, Word and PowerPoint. The prompt line grows into a task-aware workspace; capabilities appear progressively.
- Borrow: 3 named spark states driven by real activity type (think, read, act), not 1 generic loop. This is the single strongest argument that a state-driven brand mark is legible.
- Still: `refs/01-thinking/m365-copilot-redesign.png`

**1.4 Apple Intelligence: Siri edge glow** (D, secondary)
- URL: https://www.apple.com/apple-intelligence/
- Good: the assistant's presence is a glow on the edge of the screen, so the content stays usable underneath; the glow follows the voice level. Presence without occupying space.
- Borrow: for voice (§8) and for a running background job, presence lives on the edge of the composer or panel (a 2px leading-edge line), not as a floating orb over content.
- Still: `refs/01-thinking/apple-intelligence.png`

**1.5 ElevenLabs UI, Orb** (D)
- URL: https://ui.elevenlabs.io/docs/components/orb
- Good: one component with explicit agent states (idle, listening, thinking, talking) driven by props, not timers. The state API is the lesson; the 3D orb itself is the cliché.
- Borrow: the state API shape for the spark: `state = idle | thinking | reading | acting | waiting | done | error`.
- Still: `refs/01-thinking/elevenlabs-orb.png`

**1.6 Rive state machine for an assistant orb** (D, tutorial)
- URL: https://dev.to/uianimation/building-a-smart-orb-animation-for-ai-assistants-in-rive-3off
- Good: inputs `isListening`, `isThinking`, `isSpeaking`, `audioLevel`; the app owns every transition, the animation never decides state. Blend between states instead of hard cuts.
- Borrow: if the spark ever moves to Rive, keep this contract. For v2, CSS keyframes on 2 SVG paths are enough.
- Still: `refs/01-thinking/rive-orb-guide.png`

**1.7 LottieFiles, "Simple loading and AI thinking"** (D, anti-reference)
- URL: https://lottiefiles.com/free-animation/simple-loading-ai-thinking-O283a21B9W
- Good: tiny (1.3 KB dotLottie). Bad: it is the generic dot loader every AI wrapper uses, the reason v1 felt generic.
- Borrow: nothing visual. Use it to calibrate "generic" in reviews.
- Still: `refs/01-thinking/lottie-ai-thinking.png`

**1.8 Linear agents: plain presence, strict acknowledgement** (D)
- URL: https://linear.app/agents
- Good: the agent's avatar is the presence; activity text is plain. An agent must acknowledge within 10 seconds or Linear marks it unresponsive.
- Borrow: the first visible response (spark starts, first status line) inside 300ms of send, a real activity inside 10s, or the turn says so (§11).
- Still: `refs/01-thinking/linear-agents.png`

### Patterns to adopt: working mark and thinking line

The spark has 2 stars (big at about 8,8 and small at about 14,15 in the 20 x 20 viewBox). Split the filled glyph into 2 paths so each can move on its own. The spark only moves inside a live turn; everywhere else it is static.

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Spark, thinking | big star `rotate`, `scale`; small star `scale`, `opacity` | big 0 to 45deg and 1 to 0.88 to 1; small 0.7 to 1.15, opacity 0.5 to 1, half a period out of phase | 1600ms loop (allow list) | `cubic-bezier(0.45,0,0.55,1)` | Static spark at opacity 0.7, status text carries the state |
| Spark, reading or using a tool | small star orbits the big star (`rotate` on a group around the big star's centre) | 360deg | 1200ms loop, clockwise | linear | Static spark, status text |
| Spark, step changed | big star one-shot `rotate` | +90deg | 300ms `--duration-slow` | `--ease-spring` | none |
| Spark, waiting on you | stops; 6px amber dot appears at top right, `scale` | 0.6 to 1 | 200ms | `--ease-spring` | dot appears without scale |
| Spark, done | one settle `scale`, then static | 1.12 to 1 | 200ms | `--ease-spring` | none |
| Status line text swap | out: `opacity`, `translateY`; in: same | out 0 to -4px; in 4px to 0 | out 100ms, in 150ms | out `--ease-exit`, in `--ease-enter` | crossfade only |
| Status line hold | minimum time a status stays | n/a | 600ms | n/a | same |
| Elapsed counter | appears after 3s (Geist Mono, tabular) | `opacity` 0 to 1 | 150ms | `--ease-enter` | same |
| Thinking receipt | 1 line when done: `Thought 0.9s · Updated Northstar Bio · 5.7s` | crossfade from status line | 150ms | `--ease-standard` | instant swap |

No shimmer text (PLAN §2.1). No orb. Never a timer-only loop: every loop has a state that starts and ends it.

---

## 2. Step and tool progress

**2.1 Vercel AI Elements, Chain of Thought** (D)
- URL: https://elements.ai-sdk.dev/components/chain-of-thought
- Good: discrete labelled steps (search, tool call, thought) with search-result chips and images inside a step; collapsible header. Clean decomposition: header, step, step content.
- Borrow: the anatomy for Raya's `Steps` in `genui/Surface.jsx`: one header line, rows with an icon, a verb, an object and a result count.
- Still: `refs/02-steps/ai-elements-chain-of-thought.png`

**2.2 Vercel AI Elements, Tool** (D)
- URL: https://elements.ai-sdk.dev/components/tool
- Good: each tool call has 4 visible states (pending, running, completed, error) as a badge, with inputs and outputs on expand. Status is a word plus colour, not colour alone.
- Borrow: the 4 states for every tool row, status word in the row, inputs and outputs one click away.
- Still: `refs/02-steps/ai-elements-tool.png`

**2.3 Vercel AI Elements, Task** (D)
- URL: https://elements.ai-sdk.dev/components/task
- Good: a task list where items can carry file chips; collapsed by default once done.
- Borrow: a plan checklist for multi-step jobs (Outbound Prospector runs).
- Still: `refs/02-steps/ai-elements-task.png`

**2.4 Linear agent interaction: typed activities and plans** (D)
- URL: https://linear.app/developers/agent-interaction
- Good: activities are typed (thought, action, elicitation, response, error). An action is posted once without a result ("Searching") and again with one ("Searched"): the label changes tense. Thoughts and actions can be ephemeral and are replaced by the next activity. Plans have steps with `pending`, `inProgress`, `completed`, `canceled`, and the whole plan is replaced on each update.
- Borrow: tense change as the completion signal ("Reading 4 deals" to "Read 4 deals"). Ephemeral thinking rows. Whole-plan replacement (no partial patches that drift).
- Still: `refs/02-steps/linear-agent-interaction.png`

**2.5 OpenAI Codex app: working time, queue, diff pane** (D, forum and docs)
- URL: https://developers.openai.com/codex/app/features
- Good: a live progress panel with "Working for 2m 11s", the current activity and commands run (forum report). The diff pane lets you comment inline, stage or revert chunks. July 2026 changelog: better progress for subagents and tasks.
- Borrow: elapsed time phrased as "Working for 2m 11s" in Geist Mono; per-item revert on record changes.
- Still: `refs/02-steps/codex-app-features.png`

**2.6 Cursor agent (docs now served as Grok Build at docs.grok.com)** (D)
- URL: https://cursor.com/docs/agent/overview (redirects to https://docs.grok.com/build/agents-window/agent/overview)
- Good: messages typed while the agent works go into a queue under the task and can be reordered; "Send now" delivers at the next tool call so work is not cut off. The well documented failure from 2025: a generic "Planning next moves" spinner with no last tool and no clock, which users read as frozen.
- Borrow: the queue and "send now" for the composer during a run (§7); never a status without an object and a clock.
- Still: `refs/02-steps/cursor-agent.png`

**2.7 Perplexity Deep Research** (D)
- URL: https://www.perplexity.ai/hub/blog/introducing-perplexity-deep-research
- Good: dozens of searches shown as named phases, sources counted live, a final report in minutes; steps stay available as a tab after the answer.
- Borrow: running counts ("Read 12 of 30 accounts") and steps kept, not deleted, after the answer.
- Still: `refs/02-steps/perplexity-deep-research.png`

### Patterns to adopt: steps

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| New step row | `opacity`, `translateY` | 4px to 0 | 150ms | `--ease-enter` | opacity only |
| Step icon running to done | spinner out `opacity`; check in `scale`, `opacity` | check 0.6 to 1 | out 100ms, in 200ms | in `--ease-spring` | crossfade |
| Step label tense change | text crossfade | none | 150ms | `--ease-standard` | instant |
| Result count tick | number swap, Geist Mono tabular | `translateY` 3px to 0 on the new digit | 100ms | `--ease-enter` | instant |
| Steps collapse when turn ends | content `opacity` out, then height snaps, following content slides by FLIP `translateY` | old offset to 0 | out 100ms, FLIP 200ms | `--ease-standard` | instant collapse |
| Only the live step is expanded | rule | n/a | n/a | n/a | same |
| More than 5 steps | earlier steps fold into "4 earlier steps" row | n/a | same as collapse | n/a | same |

---

## 3. Streaming text reveal and turn completion

**3.1 Streamdown, animation** (D)
- URL: https://streamdown.ai/docs/animation
- Good: per-word spans fade in as they mount: default `fadeIn`, 150ms, `ease`; variants `blurIn` and `slideUp` (4px). No stagger: each word animates when it arrives. Under reduced motion every variant falls back to the fade, so words still reveal. CSS variables `--sd-animation`, `--sd-duration`, `--sd-easing`. Static messages skip the plugin.
- Borrow: per-word opacity fade, 150ms, no stagger, no blur (blur is paint, not GPU-only). Turn the plugin off for history.
- Still: `refs/03-streaming/streamdown-animation.png`

**3.2 Attio, Ask Attio engineering post** (D)
- URL: https://attio.com/engineering/blog/ask-attio-a-technical-look-at-our-new-agent
- Good: chunks arrive irregularly but are re-paced to a steady display rate. Markdown renders only once its syntax is valid (no half bold, no broken links). Components arrive as fenced JSON and render progressively from a streaming parser; one Zod schema per component validates, parses and renders.
- Borrow: the display buffer, the valid-syntax rule, and one schema per card type (§4).
- Still: `refs/03-streaming/attio-ask-engineering.png`

**3.3 FlowToken** (D)
- URL: https://github.com/Ephibbs/flowtoken
- Good: a library of token animations (fade, blur-in, drop-in, typewriter) with a demo that makes the differences obvious side by side. Useful for review sessions.
- Borrow: nothing to ship; use the demo to show why fade beats typewriter.
- Still: `refs/03-streaming/flowtoken.png`

**3.4 Ant Design X, streaming render** (D)
- URL: https://x.ant.design/x-markdowns/streaming
- Good: streaming markdown with a fade-in option (default 200ms, ease-in-out) and handling of incomplete syntax, tables and code while streaming.
- Borrow: tables and code blocks reserve their final frame on first token so the turn does not jump.
- Still: `refs/03-streaming/antd-x-streaming.png`

**3.5 Vercel AI Elements, Reasoning** (D)
- URL: https://elements.ai-sdk.dev/components/reasoning
- Good: opens automatically while reasoning streams, closes itself when done, and keeps a duration in the trigger ("Thought for N seconds").
- Borrow: auto-open while live, auto-close on completion, duration kept. Merge with the result into one receipt line (feedback 5).
- Still: `refs/03-streaming/ai-elements-reasoning.png`

**3.6 LibreChat, smooth streaming** (D)
- URL: https://www.librechat.ai/docs/features/smooth_streaming
- Good: smooths bursty network chunks into a steady cadence, user can turn it off. Proof the buffer is a known, simple technique.
- Borrow: a user preference only if people complain; default on.
- Still: `refs/03-streaming/librechat-smooth.png`

Claude and ChatGPT (O): Claude streams in small chunks with a soft fade and no caret; ChatGPT ends the live line with a filled dot cursor. Both hide the actions row until the turn completes, then fade it in.

### Patterns to adopt: streaming and completion

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Each streamed word | `opacity` | 0 to 1 | 150ms | `ease` | same fade (it is not movement) |
| Display buffer | re-pace chunks to a steady rate; drain faster when more than 600ms behind | n/a | n/a | n/a | same |
| Incomplete markdown | hold until valid | n/a | n/a | n/a | same |
| Card or table placeholder | reserve final size on first token; skeleton bars pulse opacity 1 to 0.55 | none | 1600ms loop (PLAN skeleton rule) | ease-in-out | static at 0.7 |
| Turn complete: spark | settle (see §1) | | | | |
| Turn complete: actions row (copy, retry, feedback) | `opacity` | 0 to 1 | 150ms after a 120ms hold | `--ease-enter` | instant |
| Turn complete: follow-up suggestions | `opacity`, `translateY`, stagger 30ms, cap 3 | 4px to 0 | 150ms | `--ease-enter` | opacity only, no stagger |
| Scroll follow | keep the live line in view only if the user has not scrolled up; show a "Jump to latest" pill otherwise | pill `translateY` 8px to 0 | 150ms | `--ease-enter` | instant |

---

## 4. Generated cards: entrance, update and collapse

Feedback 1 (cards look generic) and 4 (Doctor Agent structure: gradient outer stroke, segregated header and footer, dynamic middle) live here, and so does the "system, not one-offs" ask from feedback 7.

**4.1 Google A2UI** (D)
- URL: https://developers.googleblog.com/introducing-a2ui-an-open-project-for-agent-driven-interfaces/ and https://github.com/google/A2UI
- Good: the agent sends a declarative JSON description; the client renders only components from its own approved catalog with its own styling. The UI is a flat list of components with id references, so it can stream incrementally and render progressively.
- Borrow: the system. Raya's card catalog is a fixed set of typed shells (record, email draft, CRM change, list, chart, job) the agent fills, never free HTML.
- Still: `refs/04-cards/a2ui-blog.png`, `refs/04-cards/a2ui-github.png`

**4.2 OpenAI Apps SDK, UI guidelines** (D)
- URL: https://developers.openai.com/apps-sdk/concepts/ui-guidelines
- Good: strict inline card rules: at most 2 actions (1 primary, 1 secondary) at the bottom, no nested scroll, no tabs or drill-in, title for document-like cards, "Expand" to open fullscreen, "Show more" for lists. Carousels of 3 to 8. Brand colour only on accents and the primary button. Headline, supporting text, then CTA.
- Borrow: the footer rule (max 2 actions plus an overflow), no nested scroll, Expand to full page, Show more.
- Still: `refs/04-cards/openai-apps-ui-guidelines.png`

**4.3 Vercel AI SDK, generative user interfaces** (D)
- URL: https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces
- Good: tool results map to React components by tool name and state (`input-streaming`, `input-available`, `output-available`, `output-error`), so every card has the same 4 lifecycle states.
- Borrow: the 4 lifecycle states for every card type: composing, ready, done, failed.
- Still: `refs/04-cards/ai-sdk-generative-ui.png`

**4.4 IBM Carbon for AI** (D)
- URL: https://carbondesignsystem.com/guidelines/carbon-for-ai/ (style tokens: https://carbondesignsystem.com/components/ai-label/style/)
- Good: AI-made containers get a distinct "AI presence" style (gradient border, subtle edge glow, a gradient background wash) plus an AI label that opens an explanation. When a person edits AI content, the component drops to the default style and offers "Revert to AI".
- Borrow: the gradient outer stroke means "made by Raya, not yet yours". After approval or edit the card settles to the neutral border. That keeps the gradient meaningful instead of decorative.
- Still: `refs/04-cards/carbon-for-ai.png`

**4.5 Google Research, generative UI (Gemini dynamic view)** (D)
- URL: https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/
- Good: free-form generated interfaces scored just under expert-built pages and far above markdown in user preference, but take a minute or more and are occasionally wrong; consistency comes from system instructions and post-processing.
- Borrow: the evidence that rich cards beat text, and the caution: Raya should generate data into fixed shells, not generate layout.
- Still: `refs/04-cards/google-generative-ui.png`

**4.6 Motion, App Store card expand** (D)
- URL: https://motion.dev/examples/react-app-store
- Good: a card morphs into a full view with a shared-element layout animation (`layoutId`), border radius and shadow corrected during the move. The canonical "card to full page" motion.
- Borrow: card Expand to the full record or full-page view (§9).
- Still: `refs/04-cards/motion-app-store.png`

**4.7 Attio record cards in Ask Attio** (D)
- URL: https://attio.com/engineering/blog/ask-attio-a-technical-look-at-our-new-agent
- Good: record cards, follow-up chips and call snippets with an inline audio player stream in from partial JSON and update in place.
- Borrow: cards render at final size from partial data and fill field by field. Same still as 3.2.

Codex, Claude artifacts and v0 (O): generated output is a card in the thread with a title row, a type label, a short preview, and an Open or Expand action; the full thing lives in a side panel.

### Patterns to adopt: the card system

Anatomy for every card type (this is the "system"): **stroke** (1px, `--ai-gradient` while AI-proposed, neutral `--border` once settled) / **header** (type icon, title, agent face and name, status chip, overflow) / **body** (dynamic per type: record diff, email draft, list, chart, job steps) / **footer** (left: provenance and citations count in Geist Mono; right: max 1 primary and 1 secondary action plus overflow; the footer has its own tinted surface `--ai-bg-subtle` while pending).

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Card enter | `opacity`, `translateY`, `scale` | 8px to 0; 0.985 to 1 | 200ms | `--ease-enter` | opacity only |
| Header, body, footer order | header at 0, body skeleton at 0, footer when the card is complete | n/a | footer `opacity` 150ms | `--ease-enter` | instant |
| Field fills while streaming | `opacity` per field | 0 to 1 | 100ms | `--ease-standard` | same |
| Gradient stroke sweep while composing | a 200% gradient layer inside the 1px masked ring, `rotate` (GPU) | 0 to 360deg | 2400ms loop, stops on ready | linear | static gradient stroke |
| Settle after approve or edit | gradient stroke `opacity` out over the neutral border | 1 to 0 | 200ms | `--ease-standard` | instant |
| Field updated later | "just changed" tint, `opacity` of a tint layer | 1 to 0 | 1200ms `--duration-highlight` after an 800ms hold | `--ease-standard` | static tint for 2s |
| Collapse to receipt row | body `opacity` out, height snaps, siblings FLIP `translateY` | to 0 | 100ms + 200ms | `--ease-exit`, then `--ease-standard` | instant |
| Expand to full page | shared element FLIP: `translate`, `scale` from card rect to page rect; inner content fades out 100ms, in 150ms | rect to rect | 300ms | `--ease-enter` | crossfade 150ms |
| Card hover | border colour and footer button tint only | none | 100ms | `--ease-standard` | same |

Do not reuse the in-house `aiGradientBorderFlow` (animates `background-position`) or the `@property --angle` conic sweep (`ShineBorder`) as is: both repaint every frame. Rebuild them as a rotated layer under a mask (transform only).

---

## 5. Approvals and accept or reject feedback

Feedback 3 (Undo and Open record barely visible) is answered here and in §7.

**5.1 Raycast, AI extensions tool approval** (D)
- URL: https://manual.raycast.com/ai/ai-extensions
- Good: the chat pauses on a card describing the action; Allow (Return), Always allow (Cmd Return), Deny (Esc); "Show command" reveals the exact command; with several pending, Allow all and Deny all. The docs warn the description is model written.
- Borrow: approval as a pause inside the stream, the 3 keys, the "show exact change" disclosure, and "Approve all 3".
- Still: `refs/05-approvals/raycast-ai-extensions.png`

**5.2 Vercel AI Elements, Confirmation** (D)
- URL: https://elements.ai-sdk.dev/components/confirmation
- Good: one component with states: approval requested (request plus Approve and Reject), then accepted or rejected content replaces the actions in place, with an icon and a short message.
- Borrow: the in-place swap from actions to a receipt.
- Still: `refs/05-approvals/ai-elements-confirmation.png`

**5.3 Sonner (Emil Kowalski)** (D)
- URL: https://sonner.emilkowal.ski/
- Good: toasts stack and expand on hover, swipe to dismiss, an action button, and promise toasts that go loading to success or error in place. Motion is slightly slower and uses `ease` for an elegant feel (D, Emil's article).
- Borrow: the Undo window after an approved CRM change: a receipt row with an Undo chip for 8s, mirrored by a toast only when the card is off screen.
- Still: `refs/05-approvals/sonner.png`

**5.4 Cursor review, Keep and Undo (Grok Build docs)** (D)
- URL: https://cursor.com/docs/agent/review (redirects to https://docs.grok.com/build/agents-window/learn/reviewing-testing)
- Good, and a warning: per-file Keep and Undo after the agent edits; when global Keep all and Undo all were removed, the forum filled with complaints. Changes applied before confirmation made Keep and Undo an after-the-fact decision people did not trust.
- Borrow: Raya never applies before approval (product promise); per-field accept inside a multi-field CRM change; a visible Undo for the whole change.
- Still: `refs/05-approvals/cursor-agent-review.png`

**5.5 Linear, agent best practices and elicitation** (D)
- URL: https://linear.app/developers/agent-best-practices
- Good: an elicitation asks for input with optional select options; the user can ignore them and reply in free text, which dismisses the elicitation.
- Borrow: when an agent needs a choice, the composer stays usable and a typed answer resolves the question.
- Still: `refs/05-approvals/linear-agent-best-practices.png`

**5.6 Rox, human and agent interaction** (D)
- URL: https://docs.rox.com/development/engineering/docs/agent-swarm-tm-layer/human-agent-interaction
- Good: the swarm queues critical actions for human review; agents collaborate, they do not decide. Closest competitor framing to Raya.
- Borrow: the language: Raya "suggests" and you "approve"; every write is queued.
- Still: `refs/05-approvals/rox-human-agent.png`

### Patterns to adopt: approvals

Affordance rule for feedback 3: actions are buttons, never grey text. Primary: filled green (accessible darker step, white text at least 4.5:1). Secondary: tonal (`--ai-bg-subtle` fill, `--ai-fg` text, 1px `--ai-border`, at least 3:1 boundary against the card). Undo: tonal neutral chip with an undo icon. Open record: link-style button with an arrow icon and underline on hover. "Suggested by Sachin": a tag with the agent face, tinted fill, never plain grey.

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Button press | `scale` | 1 to 0.97 | 100ms | `--ease-standard` | none |
| Approve success: footer swaps to receipt | actions `opacity` out; receipt `opacity`, `translateY` in | receipt 4px to 0 | out 100ms, in 150ms | `--ease-exit`, `--ease-enter` | crossfade |
| Approve success: check icon | `scale` | 0.6 to 1 | 200ms | `--ease-spring` | none |
| Gradient stroke settles | `opacity` | 1 to 0 | 200ms | `--ease-standard` | instant |
| Reject | card body `opacity` to 0.6, receipt "Skipped" with Undo | none | 150ms | `--ease-standard` | instant |
| Undo window | Undo chip visible, countdown as a 2px bar `scaleX` | 1 to 0 | 8000ms | linear | no bar, chip stays 8s |
| Undo pressed | receipt `opacity` out, card restores (reverse of collapse) | | 200ms | `--ease-enter` | instant |
| Keys | Return approve, Esc skip, Cmd Return approve all | | | | |

---

## 6. Citations and source hover cards

Feedback 6 (citations need their own coding, not plain grey numbers).

**6.1 Perplexity citations teardown** (D, third-party)
- URL: https://aiuxplayground.com/teardowns/perplexity/citations
- Good: depth in layers: inline domain chips on the claim, a sources row, chip popovers with 1/N paging, a sources sidebar, a Links tab. Citations arrive with the sentence they support.
- Borrow: the layered depth and chips that arrive with their sentence.
- Still: `refs/06-citations/perplexity-citations.png`

**6.2 Vercel AI Elements, Inline citation** (D)
- URL: https://elements.ai-sdk.dev/components/inline-citation
- Good: a hover card on the inline chip with a carousel of sources (title, URL, quote) and N/M paging.
- Borrow: the hover card anatomy.
- Still: `refs/06-citations/ai-elements-inline-citation.png`

**6.3 Vercel AI Elements, Sources** (D)
- URL: https://elements.ai-sdk.dev/components/sources
- Good: a collapsed "Used N sources" trigger above or below the answer that expands to the list.
- Borrow: "4 sources" summary in the card footer.
- Still: `refs/06-citations/ai-elements-sources.png`

**6.4 Intercom Fin AI Copilot** (D)
- URL: https://www.intercom.com/help/en/articles/9121374-fin-ai-copilot-explained
- Good: sources sit under the answer; hover shows a short summary, click opens a full preview in the same sidebar; the exact passage used is highlighted.
- Borrow: click opens the source (record, email, call) in the panel with the used passage highlighted, instead of leaving chat.
- Still: `refs/06-citations/intercom-fin-copilot.png`

**6.5 IBM Carbon, AI label and explainability popover** (D)
- URL: https://carbondesignsystem.com/components/ai-label/usage/
- Good: a small AI label on any AI component opens a popover explaining what the AI did and with what data; toggletip behaviour (Esc or tab away closes).
- Borrow: the "Why" popover on a card: sources, confidence, what changed.
- Still: `refs/06-citations/carbon-ai-label.png`

**6.6 Citation presentation study (arXiv 2512.12207)** (D)
- URL: https://arxiv.org/html/2512.12207v1
- Good: 394 participants: hover cards, collapsible lists, footers and aligned sidebars change how people explore and integrate evidence. Format is not neutral.
- Borrow: hover card for quick checks plus panel for deep checks; do not rely on a footer list alone.
- Still: `refs/06-citations/arxiv-citation-study.png`

**6.7 shadcn.io inline citation** (D)
- URL: https://www.shadcn.io/ai/inline-citation
- Good: a shadcn-native chip with source favicon and count, the build path for Raya.
- Still: `refs/06-citations/shadcn-io-inline-citation.png`

### Patterns to adopt: citations

Coding: a citation is a chip, not a superscript number. Chip = source-type glyph + short label or index in Geist Mono, tinted by source type with a visible boundary: CRM record (brand green tint), email (blue tint), call or meeting (amber tint), web (neutral tint), file (slate tint). Each tint has light and dark pairs at 4.5:1 for the label and 3:1 for the chip edge. The type glyph carries meaning, colour only reinforces it.

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Chip arrives with its sentence | `opacity`, `scale` | 0.9 to 1 | 150ms | `--ease-spring` | opacity only |
| Hover card open (after 150ms hover delay, instant on focus) | `opacity`, `scale`, `translateY`, origin at chip | 0.96 to 1; 4px to 0 | 150ms | `--ease-enter` | opacity only |
| Hover card close | `opacity` | 1 to 0 | 100ms | `--ease-exit` | same |
| Paging 1/N inside card | content `translateX` and `opacity` | 8px | 150ms | `--ease-standard` | crossfade |
| Sources stack in footer (overlapping glyphs, -6px) | on hover fan out `translateX` | 0 to 6px each | 150ms | `--ease-enter` | none |
| Click opens source in panel with highlight | highlight tint `opacity` | 1 to 0 | 1200ms after 800ms hold | `--ease-standard` | static 2s |

---

## 7. Composer: focus, mode switch, plus menu, attachments

Feedback 8 (the composer needs a lot of work) and feedback 3 (affordance).

**7.1 Vercel AI Elements, Prompt input** (D)
- URL: https://elements.ai-sdk.dev/components/prompt-input
- Good: a full composer anatomy: header (attachments), textarea that auto-grows between min and max height, footer tools (action menu with Add files and Screenshot, model select, speech button), submit whose icon changes for submitted, streaming and error. Enter sends, Shift Enter breaks a line; page-wide drop is opt-in.
- Borrow: the anatomy and the submit button's 4 states (send, sending, stop, retry).
- Still: `refs/07-composer/ai-elements-prompt-input.png`

**7.2 Vercel AI Elements, Model selector** (D)
- URL: https://elements.ai-sdk.dev/components/model-selector
- Good: a searchable command palette for choosing among many options, with groups and keyboard support.
- Borrow: the mode chip's dropdown (Agent, Ask, Draft, per-teammate) as a small command list with descriptions.
- Still: `refs/07-composer/ai-elements-model-selector.png`

**7.3 Dia browser** (D)
- URL: https://www.diabrowser.com/ and the design essay https://browsercompany.substack.com/p/the-strategy-behind-dias-design
- Good: a "novelty budget" spent only on chat. @ mentions tabs, history and bookmarks; references also from a menu at the bottom left; mentioned tabs form an animated pile at the start of the chat that fans on hover; Skills via slash; Skill responses get distinct styling. Chat opens with the brand animation and uses the current page as context by default.
- Borrow: spend Raya's motion budget in chat only. @ for records, / for saved prompts and skills, the attached-context pile, current page as default context chip.
- Still: `refs/07-composer/dia-browser.png`, `refs/09-panel/dia-design-strategy.png`

**7.4 Raycast AI** (D)
- URL: https://www.raycast.com/core-features/ai
- Good: attach via the plus button, drag or paste; @ mentions AI extensions; several mentions in one prompt.
- Borrow: one plus menu with 3 ways in (button, drag, paste) for the same attachment chip.
- Still: `refs/07-composer/raycast-core-ai.png`

**7.5 Superhuman, Write with AI and Ask AI** (D)
- URL: https://help.superhuman.com/hc/en-us/articles/38456855116307-Write-with-AI and https://blog.superhuman.com/new-in-superhuman-ai-agentic-writing-ask-ai-android/
- Good: Cmd J opens AI in the draft; preset suggestions plus a "describe how to edit" field; hands off to Ask AI when the task is not drafting. Built around never adding latency.
- Borrow: a keyboard entry (Cmd J) for chat from anywhere and inline refine presets under an email draft card.
- Still: `refs/07-composer/superhuman-write-ai.png` (cookie banner visible)

**7.6 Rox chat** (D)
- URL: https://docs.rox.com/development/product/chat
- Good: @ to reference accounts, emails and documents so answers are grounded in the right account.
- Borrow: the @ record mention as a first-class chip in the input, shown with the record's type glyph.
- Still: `refs/07-composer/rox-chat.png`

Claude and ChatGPT composers (O): the plus opens a menu (files, connectors, tools); a tonal "Tools" or mode chip sits next to it; while a reply streams, send becomes a stop square; dictation replaces the textarea with a live waveform and a confirm tick and cancel.

### Patterns to adopt: composer

Anatomy: [context chips row: page context, attachments, @ records] / [textarea, auto-grow 1 to 8 lines] / [left: plus button (tonal circle, distinct from icon buttons), mode chip (tonal filled, label plus chevron) / right: mic, send].

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Focus | border colour; focus ring is a pseudo-element `opacity` | 0 to 1 | 150ms | `--ease-standard` | same |
| Plus menu and mode menu open (upward, origin bottom-left) | `opacity`, `scale`, `translateY` | 0.96 to 1; 4px to 0 | 150ms | `--ease-enter` | opacity only |
| Menus close | `opacity` | 1 to 0 | 100ms | `--ease-exit` | same |
| Plus icon while menu open | `rotate` | 0 to 45deg | 150ms | `--ease-standard` | none |
| Mode chip value change | label crossfade, chip tint swap | none | 150ms | `--ease-standard` | instant |
| Attachment or @ chip added | `opacity`, `scale` | 0.9 to 1 | 150ms | `--ease-spring` | opacity only |
| Chip removed | `opacity`, `scale` out, siblings FLIP | 1 to 0.9 | 100ms, FLIP 150ms | `--ease-exit`, `--ease-standard` | instant |
| Send to stop | icon crossfade with `rotate` | 90deg | 150ms | `--ease-standard` | crossfade |
| Drop target over chat | overlay `opacity` | 0 to 1 | 100ms | `--ease-standard` | same |
| Queued message during a run | chip above composer, `translateY` | 8px to 0 | 150ms | `--ease-enter` | opacity |
| Mentions popup (@ and /) | as menus | | | | |

---

## 8. Voice: recording, live waveform, transcription, pause and resume

**8.1 ElevenLabs UI, Live waveform** (D)
- URL: https://ui.elevenlabs.io/docs/components/live-waveform
- Good: canvas visualiser fed by the microphone, with listening and processing modes; bars react to real input, not a loop.
- Borrow: real level data via Web Audio `AnalyserNode` (Raya already has this pattern in-house, §12).
- Still: `refs/08-voice/elevenlabs-live-waveform.png`

**8.2 ElevenLabs UI, Voice button** (D)
- URL: https://ui.elevenlabs.io/docs/components/voice-button
- Good: one button that carries idle, recording (with waveform inside), processing and success or error feedback.
- Borrow: the mic morphs in place into the recording control; no modal.
- Still: `refs/08-voice/elevenlabs-voice-button.png`

**8.3 ElevenLabs UI, Conversation bar** (D)
- URL: https://ui.elevenlabs.io/docs/components/conversation-bar
- Good: mic, text input and waveform in one bar, so voice and typing share a surface.
- Borrow: recording happens inside the composer, text stays editable.
- Still: `refs/08-voice/elevenlabs-conversation-bar.png`

**8.4 Wispr Flow** (D, secondary)
- URL: https://wisprflow.ai/
- Good: a small dark capsule with white bars that move with voice level; clean text lands in one paste on release. The pill is the whole UI.
- Borrow: the compact recording pill and push-to-talk (hold the mic, or hold a key).
- Still: `refs/08-voice/wispr-flow.png`

**8.5 Claude, voice mode versus dictation** (D)
- URL: https://claude.com/resources/tutorials/how-to-choose-between-voice-mode-and-dictation
- Good: two clearly separated entries: dictation (speech to text you then send) from the mic, and voice mode (a spoken conversation) from a separate sound-wave button. Push-to-talk for noisy rooms.
- Borrow: Raya's voice modes as explicit choices on a long press or a small menu on the mic: Dictate (fills the input), Voice note (sends audio with transcript), Talk (later).
- Still: `refs/08-voice/claude-voice-dictation.png`

**8.6 ChatGPT voice inside the chat** (D)
- URL: https://www.engadget.com/ai/now-you-can-use-chatgpt-voice-without-leaving-your-chat-195000538.html
- Good: voice moved into the conversation with a live transcript and visuals in the thread; the old separate orb screen is an opt-in "separate mode".
- Borrow: voice never leaves the thread; the transcript is the record.
- Still: `refs/08-voice/chatgpt-voice-in-chat.png`

**8.7 Gemini Live visualiser** (D, reported)
- URL: https://www.androidauthority.com/gemini-live-neural-expressive-audio-visualizer-redesign-3728666/
- Good: Google tested replacing the pill visualiser with a circular control ringed by moving dots on a glow; earlier tweaks made edges sharper and dots more visible. Shows the space is still unsettled, and that sharpness reads better than blur.
- Borrow: crisp bars, no blur.
- Still: `refs/08-voice/gemini-live-visualizer.png`

**8.8 Granola transcription** (D)
- URL: https://docs.granola.ai/help-center/taking-notes/transcription
- Good: live transcript is tucked behind a toggle next to the chat bar; bubbles are colour coded by source (you versus others); AI text is grey until the person edits it, then it turns black.
- Borrow: interim dictation text in a muted colour that turns default when final; your words are always visually yours.
- Still: `refs/08-voice/granola-transcription.png`

### Patterns to adopt: voice

States: idle, arming (permission), recording, paused, finishing (transcribing), done, error (no mic, denied, no speech). Modes: Dictate (default, live-fills the textarea), Voice note, Talk (later).

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Mic tap to recording | mic button morphs: the composer's right tools crossfade to [cancel, waveform, timer, pause, done]; waveform `scaleX` from the mic | 0.2 to 1 | 200ms | `--ease-enter` | crossfade |
| Waveform bars (24 to 32, 2.5px wide, 3px gap) | `scaleY` per bar from mic level, origin centre | 0.08 to 1 | per frame, attack 0.55, release 0.22 smoothing | n/a (driven) | bars hidden; a level dot whose `opacity` follows volume in 4 steps per second |
| Silence | bars ease to flat | to 0.08 | 200ms | `--ease-standard` | same |
| Recording dot | `opacity` | 1 to 0.4 | 1200ms loop while recording | ease-in-out | static dot |
| Timer | Geist Mono tabular, `0:07` | none | ticks | n/a | same |
| Live dictation text | interim words `opacity` 0 to 1 in muted colour; final words switch to default colour | none | 100ms | `--ease-standard` | same |
| Pause | bars freeze and ease flat; label "Paused" | to 0.08 | 200ms | `--ease-standard` | instant |
| Done | waveform `scaleX` into the mic, tools crossfade back | 1 to 0.2 | 150ms | `--ease-exit` | crossfade |
| Cancel | same as done, text discarded with an Undo chip for 5s | | 150ms | `--ease-exit` | crossfade |
| Mode switch (long press mic or chevron) | small menu as composer menus | | 150ms | `--ease-enter` | opacity |

---

## 9. Chat panel: open, dock, expand to full page and back

**9.1 OpenAI Apps SDK, display modes and design guidelines** (D)
- URL: https://developers.openai.com/apps-sdk/concepts/design-guidelines (and the UI guidelines in 4.2)
- Good: 3 modes with rules for moving between them: inline (default), fullscreen (the composer stays overlaid so you keep chatting), picture-in-picture (pinned while a live session runs, returns inline when it ends). Start small, ask for more space only when needed.
- Borrow: Raya's 3 surfaces map 1:1: inline card in thread, docked side panel, full page. The composer and draft survive every switch.
- Still: `refs/09-panel/openai-design-guidelines.png`

**9.2 Dia chat sidebar** (D)
- URL: https://browsercompany.substack.com/p/the-strategy-behind-dias-design
- Good: one click or shortcut opens chat beside the page; the brand animation plays on open; the page in view is context by default.
- Borrow: opening the panel plays the spark's one-shot settle once, and the current record appears as a removable context chip.
- Still: `refs/09-panel/dia-design-strategy.png`

**9.3 Notion sidebar and Notion AI** (D)
- URL: https://www.notion.com/help/sidebar
- Good: AI chats listed in the sidebar by recency; an inline AI answer can move into the sidebar chat ("Open in chat") for a longer conversation (third-party report).
- Borrow: "Continue in panel" from an inline ask, and panel chats listed as threads.
- Still: `refs/09-panel/notion-sidebar.png`

**9.4 ChatGPT canvas** (D)
- URL: https://openai.com/index/introducing-canvas/
- Good: the conversation becomes a left column and the work surface opens on the right; opens automatically when useful. Later folded back into the thread, and people asked for the split back.
- Borrow: a full-page chat with a right-side work surface for big cards (email draft, list) is wanted; do not remove a layout people learned.
- Still: `refs/09-panel/chatgpt-canvas.png`

**9.5 Claude artifacts** (D)
- URL: https://support.claude.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them
- Good: substantial output opens in a dedicated window beside the chat, with versions; the thread keeps a compact card that reopens it.
- Borrow: the compact card plus side surface pairing for large generated objects.
- Still: `refs/09-panel/claude-artifacts.png`

**9.6 Motion, layout animations** (D)
- URL: https://motion.dev/docs/react-layout-animations
- Good: `layout` and `layoutId` animate size and position changes with transforms only, correcting border radius and shadow distortion. This is how a panel grows into a page without animating width.
- Borrow: the expand and collapse implementation.
- Still: `refs/09-panel/motion-layout-animations.png`

**9.7 Vaul drawer (Emil Kowalski)** (D)
- URL: https://vaul.emilkowal.ski/
- Good: a drawer that tracks the finger, snaps with velocity, scales the background slightly; the mobile reference for a chat sheet.
- Borrow: on phone widths the panel is a bottom sheet with snap points (half, full), drag to dismiss.
- Still: `refs/09-panel/vaul-drawer.png`

**9.8 Superhuman Ask AI in the left sidebar** (D)
- URL: https://blog.superhuman.com/new-in-superhuman-ai-agentic-writing-ask-ai-android/
- Good: Ask AI sits in a sidebar reached with one key; search and Ask AI share a field; Write with AI hands off to Ask AI when it needs more.
- Borrow: global search can hand a question to chat ("Ask Raya: ..." already exists in `GlobalSearch.jsx`).
- Still: `refs/09-panel/superhuman-ask-ai.png` (cookie banner visible)

Intercom Fin Copilot (D, 6.4): the sidebar width is user adjustable and sources open inside the sidebar, so the agent never leaves the conversation.

### Patterns to adopt: panel modes

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Dock open (400px, right) | panel `translateX`; scrim none on desktop | 100% to 0 | 300ms | `--ease-enter` | opacity 150ms |
| Dock close | `translateX` | 0 to 100% | 200ms | `--ease-exit` | opacity 100ms |
| Main content at 1280 and wider | pushed (PLAN sidebar rule); content FLIP `translateX` so text does not reflow mid-motion | | 200ms | `--ease-standard` | instant |
| Expand to full page | panel FLIP `translate` and `scale` from dock rect to page rect; inner thread fades out 100ms and back in 150ms after layout | rect to rect | 300ms | `--ease-enter` | crossfade 150ms |
| Back to dock | reverse | | 200ms | `--ease-exit` | crossfade |
| What survives a mode switch | scroll position anchored to the last read turn, composer draft, attachments, live run | | | | |
| Phone | bottom sheet with snap points 50% and 100%, drag to dismiss | `translateY` | 300ms, velocity-aware | `--ease-enter` | instant snap |
| Open shortcut | Cmd J toggles dock; Cmd Shift J full page; Esc returns to dock from full page | | | | |

---

## 10. Empty and first-run chat, suggestions

**10.1 Shape of AI, Wayfinders** (D)
- URL: https://shapeof.ai/pattern-types/wayfinders
- Good: the family of first-run aids: example gallery, suggestions, templates, follow-ups, nudges.
- Still: `refs/10-empty/shapeofai-wayfinders.png`

**10.2 Shape of AI, Suggestions** (D)
- URL: https://www.shapeof.ai/patterns/suggestions
- Good: static, contextual and adaptive suggestions; keep 3 to 6, ranked; actionable (fill or run); show at moments of need; preview before costly or sensitive actions. Pitfall: suggestions with no context.
- Borrow: 3 contextual suggestions from the current page and the user's queue; ones that write anything fill the composer, never run.
- Still: `refs/10-empty/shapeofai-suggestions.png`

**10.3 Shape of AI, Example gallery** (D)
- URL: https://www.shapeof.ai/patterns/gallery
- Good: show finished outcomes to teach what is possible.
- Borrow: first-run only, 3 worked examples from the user's own data ("Prep me for the Northstar call").
- Still: `refs/10-empty/shapeofai-gallery.png`

**10.4 Shape of AI, Nudges** (D)
- URL: https://www.shapeof.ai/patterns/nudges
- Good: a nudge depends on intent and content state ("summarise" is useless on an empty page).
- Borrow: suggestions change with the page.
- Still: `refs/10-empty/shapeofai-nudges.png`

**10.5 NN/g, Prompt suggestions** (D)
- URL: https://www.nngroup.com/articles/prompt-suggestions/
- Good: suggestions should be specific, contextual and personalised; generic ones get ignored.
- Still: `refs/10-empty/nngroup-prompt-suggestions.png`

**10.6 NN/g, Designing use-case prompt suggestions** (D)
- URL: https://www.nngroup.com/articles/designing-use-case-prompt-suggestions/
- Good: use-case suggestions teach capability and should model good prompts; overdesigned or badly timed static examples frustrate.
- Still: `refs/10-empty/nngroup-use-case-suggestions.png`

**10.7 UX Collective, "The death of the empty state in AI products"** (D)
- URL: https://uxdesign.cc/the-death-of-the-empty-state-in-ai-products-2026-e11439fbb688
- Good: argues a good AI empty state shows a worked example, offers a starting verb and states the model's limits, not just a prompt box.
- Borrow: empty chat = greeting, the agent faces available, 3 verbs, and one line on what Raya can and cannot touch.
- Still: `refs/10-empty/uxcollective-empty-state.png`

**10.8 Raycast AI chat** (D)
- URL: https://manual.raycast.com/ai/ai-chat
- Good: presets (saved instructions plus model) start a chat in the right mode.
- Borrow: saved prompts and skills as starting points in the plus menu and the empty state.
- Still: `refs/10-empty/raycast-ai-chat.png`

### Patterns to adopt: empty and first run

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Greeting and spark | spark one-shot settle `scale`; greeting `opacity` | 1.12 to 1 | 200ms | `--ease-spring` | none |
| Suggestion chips (3, max 4) | `opacity`, `translateY`, stagger 30ms, cap 4 | 4px to 0 | 150ms | `--ease-enter` | opacity, no stagger |
| Suggestion hover | tint `opacity` | | 100ms | `--ease-standard` | same |
| Suggestion click | fills composer (text `opacity` in), focus moves to composer end | | 100ms | `--ease-standard` | instant |
| Page context change while chat is empty | suggestions crossfade | | 150ms | `--ease-standard` | instant |
| Returning user | no first-run gallery; last 3 threads plus suggestions | | | | |

---

## 11. Error, retry and stopped states

**11.1 Trigger.dev, AI chat error handling** (D)
- URL: https://trigger.dev/docs/ai-chat/error-handling
- Good: every turn ends as ok, stopped or errored; partial responses are saved; recovery is either rollback to the last good response or resend the last user message for transient errors.
- Borrow: 3 terminal outcomes per turn, partial output always kept.
- Still: `refs/11-errors/trigger-error-handling.png`

**11.2 SAP Fiori, AI error state** (D)
- URL: https://www.sap.com/design-system/btp/patterns/generative-ai/ai-error-state/usage
- Good: a design system's documented AI error pattern: say what failed, keep the user's input, give the next action.
- Still: `refs/11-errors/sap-ai-error-state.png` (cookie dialog visible)

**11.3 MUI X Chat, error handling** (D)
- URL: https://mui.com/x/react-chat/behavior/error-handling/
- Good: errors carry a retryable flag; the retry button only appears when retry can work.
- Borrow: never show Retry for a permanent error (no access, deleted record); show the fix instead.
- Still: `refs/11-errors/mui-chat-errors.png`

**11.4 "Streaming chat needs cancel and retry states, not just a spinner"** (D)
- URL: https://dev.to/babycat/streaming-chat-needs-cancel-and-retry-states-not-just-a-spinner-3d87
- Good: the silent stall (stream stops without an error) is the worst state; announce transitions for screen readers ("Response stopped. Partial answer kept. Retry available.") and move focus to Retry on error.
- Borrow: stall detection and the live-region copy pattern.
- Still: `refs/11-errors/devto-cancel-retry.png`

**11.5 "Error messages when the model fails"** (D)
- URL: https://dev.to/multigrid/error-messages-when-the-model-fails-389a
- Good: say what was observed (the reply stopped early), offer the plausible next actions, do not guess a cause.
- Still: `refs/11-errors/devto-model-fails.png`

**11.6 Linear agent signals: stop** (D)
- URL: https://linear.app/developers/agent-signals
- Good: on stop the agent halts every action immediately and posts a final activity confirming it stopped and its current state.
- Borrow: Stop ends with a receipt: "Stopped. 3 of 6 steps done. Nothing was changed." or what was changed, with Undo.
- Still: `refs/11-errors/linear-agent-signals.png`

**11.7 Shape of AI, Follow up** (D)
- URL: https://www.shapeof.ai/patterns/follow-up
- Good: after a partial or failed result, offer specific next prompts.
- Borrow: "Continue", "Retry with fewer accounts" as follow-ups after a stopped or failed run.
- Still: `refs/11-errors/shapeofai-follow-up.png`

### Patterns to adopt: error, retry, stopped

| Element | Property | Distance | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Stall, no new activity for 8s | status line adds "Still working. Last: Reading Acme deal" plus clock | crossfade | 150ms | `--ease-standard` | instant |
| Stall at 30s | "Taking longer than usual" with Stop and Retry buttons | `opacity`, `translateY` 4px | 150ms | `--ease-enter` | opacity |
| Stopped | spark rests; receipt row with counts; Continue and Retry | crossfade | 150ms | `--ease-standard` | instant |
| Error row | warning icon swaps in (`scale` 0.8 to 1), no shake; focus moves to Retry | | 200ms | `--ease-spring` | instant |
| Retry pressed | error row `opacity` out; spark resumes thinking | | 100ms | `--ease-exit` | instant |
| Card failed mid-stream | card keeps partial fields, header status chip "Failed", footer shows Retry this card | | 150ms | `--ease-standard` | instant |
| Offline | composer keeps draft, send shows "Waiting for connection", sends on reconnect | | | | |
| Live region copy | "Reply stopped. Partial answer kept." / "Raya could not reach HubSpot. Retry?" | | | | |

---

## 12. In-house references (the user's own work)

**12.1 Doctor Agent chat input, prefilled AI gradient border** (I)
- Code: `/Users/shyamsundar/Documents/work-tp/Pm-Doctor-Portal-combined-demo/src/components/dr-agent/rxpad/dr-agent/chat/ChatInput.module.scss` (`.inputContainerPrefilled`, `@keyframes aiGradientBorderFlow`, `.waveBar`).
- Good: the composer switches to a gradient border when Raya prefilled it, so AI-written input is marked until the doctor edits it (the same idea as Carbon's AI presence, 4.4). Focus is a 2px ring at 14% alpha, 200ms.
- Fix before reuse: it animates `background-position` for 3s forever (paint); the dictation bars animate `height` (layout). Rebuild as transform-only.

**12.2 Doctor Agent ShineBorder** (I)
- Code: `/Users/shyamsundar/Documents/work-tp/Pm-Doctor-Portal-voicerx/src/components/dr-agent/voicerx/ShineBorder.module.scss`
- Good: a 1.5px masked conic gradient ring that sweeps slowly (14s) around a card. This is the "gradient outer stroke" the user asked for in feedback 4.
- Fix before reuse: `@property --angle` animation repaints; use a rotated gradient layer under the mask, and sweep only while composing (§4).

**12.3 VoiceRx Siri-style live waveform** (I)
- Code: `/Users/shyamsundar/Documents/work-tp/Pm-Doctor-Portal-voicerx/src/components/dr-agent/voicerx/VoiceRxSiriWaveform.jsx`
- Good: real Web Audio analysis (`AnalyserNode`, `fftSize` 256, `smoothingTimeConstant` 0.65, `minDecibels` -75), 3 overlapping channels, a level envelope with attack 0.55 and release 0.22, a flat idle line on silence, pause support, DPR capped at 2.
- Borrow: the analysis and envelope values for Raya's waveform; draw bars with transforms (or keep canvas, which is GPU composited and exempt from the transform rule as a single layer).

**12.4 VoiceRx recorder ring** (I)
- Code: `/Users/shyamsundar/Documents/work-tp/Pm-Doctor-Portal-voicerx/src/components/dr-agent/voicerx/VoiceRxModuleRecorder.module.scss` (`vrxRecRing` 1.8s ease-out loop).
- Good: a ring that pulses out from the mic while recording, a clear "it is listening" cue.
- Borrow: as `scale` 1 to 1.6 plus `opacity` 0.5 to 0 on a pseudo-element, 1800ms, only while recording; static ring under reduced motion.

---

## 13. Feedback to reference map

| v1 feedback | What answers it | Section |
|---|---|---|
| 1. Cards look generic | A2UI catalog of typed shells; Apps SDK card rules; Carbon AI presence; Doctor Agent ShineBorder | 4, 12 |
| 2. Tally mark meaningless, use the Raya spark | Claude mark as loader; Copilot per-phase mark states; ElevenLabs and Rive state API | 1 |
| 3. Undo, Open record, "Suggested by Sachin" barely visible | Approval button roles; tag with agent face; Raycast keys; Sonner undo | 5, 7 |
| 4. Doctor Agent card structure | Stroke / header / body / footer anatomy, gradient only while AI-proposed | 4, 12 |
| 5. "Thought for 0.9s" and "Updated in 5.7s" on 2 lines | One receipt line; AI Elements Reasoning duration; Linear tense change | 1, 3 |
| 6. Citations as plain grey numbers | Source-typed chips, hover card, panel preview with highlight | 6 |
| 7. Output looks bad, thinking unclear | Spark states, status line with object and clock, steps with tense, streaming buffer | 1, 2, 3, 11 |
| 8. Composer | AI Elements anatomy, tonal mode chip, plus menu, @ and /, voice modes with live waveform | 7, 8 |
| Panel, dock, full page (user request) | Apps SDK display modes, Dia, canvas, artifacts, Motion layout | 9 |

---

## 14. Still to capture (needs a real account, user to record)

Headless capture cannot see logged-in product UI, and these are the frames the design most depends on. Record 10 to 20 second screen captures (or ask the user to) and drop them into the same folders:

1. Claude.ai: send, the animated mark, a thinking block opening and collapsing, a tool row, an artifact opening in the side panel, Stop.
2. ChatGPT: dictation waveform in the composer, voice in chat, "Thought for Ns", a stopped reply and Retry, an app card going fullscreen.
3. Gemini: "Show thinking", a dynamic view loading, Gemini Live opening.
4. Microsoft 365 Copilot: the mark's Thinking, Planning and Retrieval animations.
5. Perplexity: steps and sources arriving before the answer, a citation hover card.
6. Linear: an agent session with a plan, an elicitation, Stop.
7. Attio Ask: a record card streaming in.
8. Notion AI: inline answer to "Open in chat".
9. Dia: opening chat (brand animation), @ tab pile.

## 15. Open questions

- Q1. PLAN P3 and P4 say the logo never animates and caps durations at 300ms. The user has now asked for the spark as the loader. Proposed: allow-list 3 loops, all only while a turn or recording is live: spark working (1600ms and 1200ms), card stroke sweep while composing (2400ms), recording dot and ring (1200ms and 1800ms). Needs the lead's sign-off.
- Q2. AI accent values come from `color/PALETTE.md` (Jamun, berry); the gradient stroke uses `--ai-gradient` and swaps in one place if Q1 of the colour pass changes.
- Q3. Voice "Talk" mode (spoken conversation) is out of scope for v2; Dictate and Voice note ship first.
