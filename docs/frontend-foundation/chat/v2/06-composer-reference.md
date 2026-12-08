# 06 Composer reference (chat v2)

Status: research, 7 Dec 2026. Answers feedback point 8 on chat v1 ("the composer needs a lot of work"). Feeds the v2 composer spec and prototype.

Inputs read in full for this note:

- The user's own composers: `Pm-Doctor-Portal-copilot-only/src/components/dr-copilot/chat/ChatInput.jsx` (Dr Copilot, the newest), its hook `dr-copilot/shared/useDictation.js`, `RollingPlaceholder.jsx`, and `dr-agent/voicerx/VoiceRxSiriWaveform.jsx`; `Pm-Doctor-Portal-combined-demo/src/components/dr-agent/rxpad/dr-agent/chat/ChatInput.jsx` and `ChatInput.module.scss` (Dr Agent, the older one).
- The VoiceRx recorder: `Pm-Doctor-Portal-voicerx/src/components/dr-agent/voicerx/VoiceRecorderCore.jsx` (2,456 lines; the component that renders through `VoiceRxModuleRecorder.module.scss`), `VoiceRxBottomSheet.jsx` (mode chooser), `audio.js` (earcons), and the `tp-voice-blob` and `vrxWordReveal` rules in `dr-agent-globals.css`.
- Raya today: `src/components/ui.jsx` (`Composer`, `useDictation`, lines 400 to 542), `src/components/ComposerPlus.jsx`, `src/styles/composer-plus.css`, `src/mentions.js`, `src/assist.js` (`COMMANDS`), `src/pages/Workspace.jsx` (`ChatHero`, `Chat`), composer rules in `src/styles.css` and `src/styles/controls.css`, and `src/voice.js`.
- Chat v1: `prototypes/chat.html` section 10 and script section 6, `03-states.md` §4.2 and C0 to C5, screenshot `images/18.png`.
- `color/PALETTE.md` (Jamun recommendation) for every colour named here, and `PLAN.md` §2.1, §4.2, §9.
- External: Claude, ChatGPT, Gemini, Perplexity, Raycast, Linear and Notion (sources in §9). Tags: **(S)** read from a source this session, **(K)** from product knowledge up to mid 2026, not re-verified; treat K as a lead to check, not a fact.

Naming collision found on the way: `src/voice.js` is **writing voice** (learning the user's email tone from edits), not speech. Speech lives in `useDictation` inside `ui.jsx`. The v2 code should name speech things `speech*` or `dictation*` so the two never get confused.

---

## 0. The short version

1. **The composer is one object with faces, not a box with icons.** The user's own Copilot composer already works this way: dictation replaces only the right half of the bar, VoiceRx flips the whole card over (260ms `rotateX`, transform and opacity). Raya v2 adopts the same rule: a voice take changes the bar, a voice note changes the face.
2. **Two kinds of voice, named differently and entered differently.** *Dictate* types into the box and never sends (ChatGPT, Claude, the user's Copilot all agree). *Debrief* is Raya's own long-form capture (the VoiceRx equivalent for sales: talk through a call, Raya turns it into CRM changes waiting for approval). The mic button is a split button: tap dictates, the chevron opens the voice menu. Every reference that hid two voice modes behind two look-alike icons (Claude, Perplexity, ChatGPT) got criticised for it (S).
3. **The waveform is the user's voice, drawn from real amplitude.** Web Audio `AnalyserNode` on the live stream, bars scaled with `transform: scaleY`, flat when silent, never a loop. In `--foreground`, not the AI accent: it is the user speaking, not Raya working (v1 rule, kept).
4. **Text fills the box live.** Interim words in `--muted-foreground` (6.54:1 light, 8.88:1 dark), final words in `--foreground`, each new word revealed with opacity plus a 4px rise. Dictation appends to what was typed; Discard restores the box exactly as it was (the user's `baseTextRef` rule).
5. **Mode is a tonal chip, not grey text.** *Agent* in the AI family (`--ai-bg-subtle` fill, `--ai-fg` label and chevron, 6.39:1 light, 8.42:1 dark); *Ask only* in neutral `--secondary` (7.71:1, 10.95:1). The chip carries an icon, a label and a chevron, so it reads as a control with no hover.
6. **The plus is an entry point with sections, not a bare icon.** A tonal round button that turns 45 degrees into a close mark when open, and a sectioned menu: Add (upload, library file, record), Use (skills, saved prompts), Sources (email, CRM, calendar, web toggles). Everything armed shows as a chip above the text before send (the gap every reference critique names).
7. **Context is visible.** A scope chip names the record the chat is about ("Northstar Bio"), like the user's `PatientChip`: short name, full name on hover, locked with a reason on pages where scope cannot change.
8. **The composer never locks** (v1 rule 5): Enter steers during planning, queues during streaming; Send and Stop share the slot; Esc stops.
9. **One static gradient, owned by the composer.** PALETTE §6 gives `--ai-gradient` exactly one use: the 1.5px border of the focused Ask composer and while Raya answers in it. Static. The user's flowing gradient border (`aiGradientBorderFlow`) animates `background-position` and is replaced by the static border.
10. **Found a contrast gap:** in dark mode the filled Send (`--primary` `#0D762F`) is 2.98:1 against `--card` `#211A16`, under the 3:1 UI minimum, so the empty-to-ready state change is not perceivable by fill alone. Fix options in §6.4. Raised to the colour pass.

---

## 1. The user's agentic composers

### 1.1 Dr Copilot `ChatInput.jsx` (copilot-only worktree, the reference to follow)

**Layout.** A rounded card (radius 12, or 16 when `tall`) with two rows. Row 1 is an auto-growing textarea (max 120px, then scroll; `autoResize` sets height from `scrollHeight`). Row 2 is a 32px bar: the **patient chip** on the left; on the right the attach button, then mic or send in one slot, then the **VoiceRx** CTA. Under the card, a centred trust line ("Data stays private · AI-assisted, you decide", 11px, `SecuritySafe` bulk icon) that the panel can hoist to its own bottom edge (`hideTrust`). An optional **symptom strip** above the input announces news ("Symptoms collected from the patient", "Tap to view") and dismisses itself once opened: the comment says news is not a tool, so it is a strip, not a button in the bar.

**Tall empty state.** Before the first message the field is taller (15.5px type, 22px line height, padding 15/18), takes focus on arrival, and floats on the panel wash with a wide, soft, all-sides glow (three blurred shadow layers in the brand violet). The comments are explicit that a zero-blur spread reads as a second stroke and a downward drop pools under the field; every glow layer is blurred and centred.

**Focus.** Stroke only: border goes `--tp-blue-500`. No ring shadow ("a zero-blur spread reads as a second border").

**Placeholder.** `RollingPlaceholder`: a fixed lead ("Ask Dr. Velor about") with a rolling tail (medications, last prescription, recent lab results, allergies, BP readings, last visit notes) every 3s, drawn over the field so it can animate, `aria-hidden`, pointer-transparent, and frozen under reduced motion. The name is dropped from the lead inside the panel because the chip already says it.

**Context selector (`PatientChip`).** 32px tonal chip (slate-100 fill, radius 8), context icon (patient or clinic), **first name only** (max width 132px; full name in `title`), muted "(M | 76y)" meta, chevron when switchable. **Locked** mode (on the Rx pad) drops the chevron and shows a 2.5s tooltip on click: "Context switching is not available on this page". This is exactly Raya's record-scoped side panel.

**Plus and attachments.** A 32px round slate button, `paperclip-2` linear icon, title "Add files and more"; hidden when `onAttach` is absent (V0 mode). No menu yet: the action is the host's.

**Mentions, slash.** None in either Dr composer.

**Voice: two capture kinds, deliberately different.** The comment block is the design rationale worth copying:

- `"dictate"`: the plain mic. It fills the textarea live; only the right side of the bar changes. The patient chip stays, "because the scope has not changed just because the doctor started talking".
- `"voicerx"`: the product's consultation capture. It has no use for a text field, so it takes the composer over completely and hands back a result as a message. "Copilot is the chat; VoiceRx is a mode of it."

**Dictation flow.**

1. Mic tap stores the current text in `baseTextRef`, sets `capture = "dictate"`, calls `dictation.start()`.
2. `useDictation` runs two independent halves: words from `react-speech-recognition` (continuous, `en-IN`, auto-restart when Chrome ends a session after a pause) and a parallel `getUserMedia` stream only for drawing. A refused mic still leaves recognition a chance; no recognition still draws a live wave. A refused mic sets `micError` so the UI can say "blocked" instead of showing a flat wave while the doctor talks ("worse than an honest blocked").
3. The live transcript is written into the box on every change: `base + " " + transcript`. Live, "which is what tells the doctor it is hearing them".
4. The bar's right side becomes the **live strip**: one 32px pill, tinted ground (primary at 7 percent, not an outline, "a box in a box" avoided), **Discard** (24px, red tint, ×) on the left, the **wave and clock together in the centre** (the Siri waveform on the real stream, 104 x 24, or 8 CSS bars as fallback), **Keep** (24px, green tint, check) on the right. Reads left to right: throw away, what I am hearing, keep.
5. Keep: the text is already in the box, so it just ends the gesture. It never sends.
6. Discard: restores `baseTextRef` exactly ("the half of a sentence that was heard before the doctor changed their mind is not something to leave behind").
7. No pause in dictation ("a dictation that can be paused is a recording session, and this is a sentence"). No red dot ("a moving wave and a running clock already say it is live, and the discard control carries the red").
8. Nothing heard means nothing is sent: "inventing a consultation here would put words in the chart".
9. `autoDictateTrigger`: pressing the mic in the page's search bar opens the panel already dictating, skipping the first render so other ways of opening do not switch the mic on.

**Send.** Gradient arrow (32px) only when there is text; otherwise the mic occupies the slot. Enter sends, Shift Enter is a newline. Title "Enter to send · Shift+Enter for new line".

**VoiceRx CTA.** A named, gradient, 32px pill ("VoiceRx" with the authored Lottie sound-wave glyph, white via `brightness(0) invert(1)`): named because it does something different from every grey glyph beside it. The comment on the glyph: hand-timed bars "read as a level meter with something already recording", the authored animation "reads as an invitation". Raya lesson: an idle voice entry must not look live.

**Prefilled.** When Raya puts text in the box, the border becomes an animated AI gradient (`aiGradientBorderFlow`, 3s, `background-position`). Raya keeps the signal, drops the motion (§6.5).

**Flip.** Switching to the VoiceRx face uses `copilotFlip`: `perspective(700px) rotateX(-38deg)` and opacity to rest in 260ms, `cubic-bezier(.2,.8,.2,1)`, none under reduced motion. The styles block lives outside every state ("a component's styles cannot be a child of one of its states") after a bug where the VoiceRx face lost all composer CSS.

**Two production lessons in comments, both worth inheriting:** a multi-line comment straight after `return` compiled to `return;` in the production build and shipped an empty composer; and `onChange` identity is unstable in hosts, so the live-fill effect depends on the transcript only.

### 1.2 Dr Agent `ChatInput.jsx` and `.module.scss` (combined-demo, the older one)

Same two-row card (radius 12, padding 6/10, 1px slate-200 border; focus blue-400 plus a 2px 14 percent blue ring) with a 32px white-to-transparent fade above it so the thread does not cut hard into the composer. Differences that matter:

- **Recording replaces the whole card** with a 36px bar: pulsing red 6px dot (opacity loop), 8 gradient bars animating `height` (layout, not GPU), "Paused" label when paused, `mm:ss` timer that stops when paused, a **pause and resume** button, then **check** (submit for transcription) and **×** (discard) outside the bar.
- The check sends a **mock transcript** in. Demo only.
- `voiceRxFooterLayout` moves attach to the left and swaps the patient chip out; `voiceRxCta` swaps the mic slot for a 36px gradient "VoiceRx" button with a shadow.
- Trust line, patient chip and locked tooltip as in 1.1, smaller (24px chip, 10px type).

What 1.1 fixed relative to 1.2 is the useful history: whole-card replacement became bar-only replacement for dictation; the fake level loop became a real-stream wave; the red dot was removed; pause was removed from dictation; Keep stopped re-sending text that was already live in the box.

### 1.3 VoiceRx recorder (`VoiceRecorderCore.jsx`, `VoiceRxBottomSheet.jsx`)

The long-form capture the user built for consultations. Two layouts: `fullscreen` (the back face of the panel) and `overlay` (a quick-edit strip inside a canvas or side nav). Everything below is in the file.

**Mode chooser (bottom sheet).** Title "Consultation mode" with an info tooltip that lists each mode with its shortcut: *Conversation* (captures the live discussion, `Alt C`), *Dictation* (only the doctor's narration, `Alt D`), *Quick Dictate* (non-AI, free text to any field, `Shift Shift`). Each option is a selectable card: 28px gradient icon tile, name, kbd badge, radio. Conversation adds an inline **consent pill** ("Patient consents to this session being recorded.") that gates the CTA. A dismissible one-time **note** ("Keep each session under 10 min for more accurate and faster results"; the limit is a feature flag). CTA label follows the choice: "Start conversation" or "Start dictation".

**Mic pipeline.** `useMicStream` with a preferred device remembered in localStorage, permission state tracked through the Permissions API (unknown, granted, denied, revoked), retry key; `useBlobRecorder` (MediaRecorder, pause and resume follow the derived `paused`); `useAudioChunkRecorder` uploads audio in chunks during the take; `useMicVAD` (Silero v5 via `@ricky0123/vad-react`) decides whether a **human voice** is present, with on and off hysteresis for the waveform (160ms on, 450ms off) and a minimum speech coverage ratio before submit; a silence detector plays a reminder tone after a configurable silence threshold (default 60s).

**Derived pause.** `paused = manualMute || offline || awaitingResponse || submitting`. Muting disables the audio tracks (`track.enabled = !paused`), so pause is real, not cosmetic.

**Status pill.** A glass pill above the controls, `aria-live="polite"`: a rose dot with an expanding ring (`vrxRecRing` 1.8s) for *Listening*, two amber bars for *Paused*, a red alert icon for errors; text from `statusLabel`: "Waiting for connection", "Paused", "Listening".

**Controls.** A row of three: **Cancel** (red ×, 42px, opens a discard confirm dialog), a **segmented mic** (mute toggle with `aria-pressed`, a divider, and a chevron that opens a "Microphone" device popover listing inputs with a check on the active one), and **Submit** (gradient, check icon, sheen sweep only once submittable). Submit is disabled until there is a transcript or 2s of audio. While processing, Submit becomes a "Processing" spinner pill.

**Critical blocks.** Offline ("You're offline", "Recording is paused until you're back online. Your transcript is safe."), mic blocked ("Enable microphone access from your browser site settings, then try again." with "How to enable microphone"), mic unavailable, permission revoked mid-take. An error earcon plays once per distinct block.

**Live visuals.** `VoiceRxSiriWaveform`: an `AnalyserNode` (`fftSize` 256, smoothing 0.65, `minDecibels` -75) drives three overlapping bezier ribbons on a canvas (violet, indigo, magenta, 30 percent fill, `lighter` blend, 40px glow); silence draws a 1px gradient idle line; it also writes a smoothed `levelRef` (attack 0.55, release 0.22, gain 3). The overlay layout publishes `--vrx-blob-level` on every frame and a radial-gradient **blob** under the controls scales with it (`scale: 1 + level * 0.4`, opacity and drop-shadow also follow). Fullscreen publishes `--vrx-live-level` to the root (tanh-shaped, capped at 0.4) so ambient chrome breathes with the voice.

**Transcript.** `AnimatedTranscript` splits into words; new words get `vrxWordReveal` (opacity, 4px rise, blur and colour from slate to ink in 420 to 600ms, 26 to 30ms stagger capped at 220 to 280ms) and a blinking caret while live. Note: the keyframe animates `color` and `filter`, which breaks Raya's GPU-only rule (§6.3 gives the replacement).

**Processing handoff.** On submit: a submit earcon, then a processing card with the transcript inside a rotating `ShineBorder`, a caption carousel and a progress track; fullscreen moves from `submitting` to `processing` after 5s and docks a bottom loader.

**Keyboard.** Fullscreen while live: Enter submits (when allowed), Esc opens the discard dialog.

**Sounds.** `audio.js` synthesises short Web Audio tones: start (rising), submit (523 to 784 Hz in 120ms), error (220 to 110 Hz).

### 1.4 What Raya takes, adapts, and leaves

| From the user's work | Raya v2 |
|---|---|
| Two capture kinds with different contracts (dictate fills, VoiceRx takes over) | **Dictate** and **Debrief**, same contracts (§5.4) |
| Live strip inside the bar: discard, wave plus clock, keep | Kept, with token colours and a 24px minimum target (WCAG 2.5.8) |
| `baseTextRef`: dictation appends, discard restores | Kept as a rule |
| No pause, no red dot in dictation | Kept. Pause exists only in Debrief |
| Real-stream wave, honest "blocked" state, two independent halves (words, stream) | Kept. Raya's `useDictation` today has no stream at all |
| Context chip with first name, locked tooltip | **Scope chip** for record-scoped chats (§5.2) |
| Tall, focused empty state with blurred all-sides glow | Home hero composer; glow from `--ai-*` tokens at low alpha, never a spread ring |
| Mode sheet: modes with shortcut, consent, one-time note | The voice menu (§5.4) in a popover on desktop, a sheet on mobile |
| Mic device picker in a split mic control | Kept for Debrief; one entry in the voice menu for Dictate |
| VAD, silence reminder, min speech before submit | Debrief only; Dictate uses the engine's own end of speech |
| Card flip to a second face | Debrief takes the composer face with the same 260ms flip |
| Rolling placeholder | **Not by default**: v1 C0 removed ambient motion at rest. Open question 1 |
| Animated gradient border on prefilled | Static `--ai-gradient` border (PALETTE: one use, static) |
| `vrxWordReveal` colour and blur keyframe | Opacity plus translate only (§6.3) |
| CSS `height` bar loops | `scaleY` from real amplitude only |
| Gradient filled CTAs (send, VoiceRx) | Not allowed: audit 08 N1, no AI-coloured buttons. Send is `--primary` green |

---

## 2. Best-in-class composers

### 2.1 Claude (claude.ai)

- **Layout (S):** a calm card, **+** on the left; model selector and effort on the right rail, visible before typing; starter pills under the card on an empty chat.
- **+ menu (S):** Attach files, Screenshot, Project, Skills (flyout: skill-creator, Manage skills, Add skill; the parent stays open), Connectors, Plugins, Web search toggle (on by default, no chip), Style. A shortcut exists for Attach.
- **Model and effort (S):** models with an outcome label each (everyday, complex, quick); "More models" overflow loses the labels; Effort Low, Medium, High, Max with a plain tradeoff note; a Thinking toggle beside it.
- **Attachments (S):** images preview inline in the card above the prompt. (K) Long pastes become a pasted-text attachment chip instead of flooding the box; drop anywhere on the window.
- **Voice (S):** *dictation* shows a waveform and live transcription fills the card, with confirm (check) and cancel (×) on the right; nothing auto-sends on silence. *Conversation mode* is a separate glow plus "Listening" plus Stop. (S) Entry is a sound-wave icon at the lower right.
- **Send and stop (K):** the send arrow becomes a stop square while Claude answers; Enter sends, Shift Enter newline.
- **Critique worth absorbing (S, teardown):** density on the empty card; a long + menu with equal weight for unequal things; skills and style give **no armed-state feedback before send**; two overlapping "how hard" levers; **mic and voice icons look identical until tapped**, with three exits across two screens.

### 2.2 ChatGPT

- **Default (S):** no chips or tool vocabulary on the empty bar; starter pills only. "Approachable surface, hidden depth."
- **+ menu (S):** attach, Create image, Thinking, Deep research, Web search on the first screen; More and Projects hold the rest.
- **Modes as chips (S):** picking a mode adds a **removable chip** that shows scope before send; the strong ones also change the placeholder and the starters (Deep research: "Get a detailed report", report starters, Apps and Sites filters; Image: aspect ratio inline only while Image is active).
- **Dictation (S):** the mic replaces the text field with a waveform, **cancel** and **confirm**. Since **Live Dictation (19 Nov 2026)** words appear on screen as you speak, tapping the waveform shows or hides the live transcript, and the 10-minute limit is gone. Dictation produces editable text; nothing sends until you send. A user complaint thread shows the cost of getting this wrong: when an update stopped showing transcribed text before sending, users called it a major regression.
- **Voice mode (S):** a separate full-screen conversation ("Start talking", End); the bar mic does not reveal it exists. (K) The send slot shows the voice-mode button when the box is empty and turns into Send once there is text: the primary slot always holds the most likely next action.
- **Critique (S):** two discovery paths that do not meet; slow modes look as cheap as fast ones; chips, ratio and previews crowd the bar; dictation and voice entry points are not clearly told apart.

### 2.3 Gemini

- **History (S):** tools moved from always-visible chips (Deep Research, Canvas, early 2025), to a Tools button with two pinned shortcuts and an overflow (mid 2025), to a Tools redesign (Sept 2025), to a single **+** menu that absorbs Tools on the web (March 2026, testing). The lesson is the churn itself: pinned tool chips do not scale past three.
- **Voice (S):** a hollow microphone at the right that becomes an upload-style **send** once text is entered; a separate **Live** button for conversation; a floating pill for Live being tested in the overlay.
- **(K)** Gemini's generated UI cards are covered in the cards reference, not here.

### 2.4 Perplexity

- **Ask bar (S):** placeholder "Ask anything" that changes with what is open ("Type @" for connectors, "Type /" for modes); **Search** and **Computer** chips inside the bar as peer mode switches; model picker on the right (relabelled **Orchestrator** in Computer mode); mic and waveform on the right; starter pills below; **+** on the left for Upload files, a Connectors flyout (Web checkbox, Academic toggle, cloud files) and Spaces.
- **Attachments (S):** a file card in the bar with thumbnail, name and size, its own dismiss; mode chips stay put on upload.
- **Voice (S):** in-bar listening with a label, stop and confirm (mode chips stay visible); a separate full-screen orb session.
- **Critique (S):** five controls in one row; mic versus waveform ambiguity again; **armed connectors are not shown as chips, so users forget what is connected**; Computer costs more and takes longer but looks like a peer of Search; locked model rows without outcome labels.

### 2.5 Raycast AI

- **(S)** `@` opens AI Extensions and MCP servers by frecency; the attach button or `@` adds files and screenshots as context; `/` opens the model picker (searchable by provider, recent models first, an Auto model that picks per request); Enter sends, Shift Enter newline; **Quick AI to AI Chat with `⌘J`** carries history, model and attachments into the full chat.
- The `⌘J` handoff is the direct precedent for Raya's side panel to full page move: the conversation, mode, scope and draft all travel.

### 2.6 Linear agent

- **(S)** invoked by shortcut or by `@Linear` in comments, documents and descriptions; each mention starts a session tied to that issue or thread; the `@` menu reaches shared views and milestones. Agent edits are highlighted separately and any checkpoint can be restored from version history.
- Raya lesson: an `@` on a record **is** context, and anything an agent changes is reviewable and reversible (Raya already holds this through approvals).

### 2.7 Notion AI

- **(S)** inline AI opens with Space on an empty line or `/AI`; Q&A merged into one AI and Agent panel; the model picker defaults to **Auto**, now leads with a shortlist and per-model comparison; admins choose available models.
- Raya lesson: when the choice is technical (models), default to Auto and keep the picker out of the bar. Raya has no model picker; its "mode" is a permission (does Raya change things or not), which is a far better thing to put on the bar.

### 2.8 Patterns across all of them

| Pattern | Who | Raya |
|---|---|---|
| **+** on the left holds attach and tools | Claude, ChatGPT, Gemini (2026), Perplexity | Yes, sectioned (§5.3) |
| Armed things show as removable chips before send | ChatGPT modes; missing in Claude and Perplexity (criticised) | Yes, for everything armed |
| Mode or scope visible on the bar | Perplexity chips, Claude model rail | One mode chip and one scope chip, nothing else |
| Dictation fills editable text, never auto-sends | Claude, ChatGPT, the user's Copilot | Yes |
| Live words while speaking | ChatGPT Live Dictation, Claude, the user's Copilot | Yes |
| Cancel and confirm inside the listening bar | Claude, ChatGPT, Perplexity, the user's Copilot | Yes, discard left, keep right |
| Separate conversation or long-form voice surface | Claude, ChatGPT, Gemini Live, Perplexity orb, VoiceRx | Debrief (long-form), Talk later |
| Look-alike mic and waveform icons | Claude, Perplexity (criticised) | Never: one mic, a split chevron, named modes |
| Primary slot morphs to the likely next action | ChatGPT, Gemini (mic to send), Copilot (mic to send) | Send stays Send (Raya's mic is always visible; Send is never replaced) |
| Send becomes Stop | Claude, ChatGPT | Yes; Send and Stop together when text is typed during a live run |
| Context travels from quick surface to full chat | Raycast `⌘J` | Side panel to full page keeps the draft, mode, scope, files |
| Model picker with Auto | Notion, Raycast, Perplexity | Not needed |

Why Raya keeps Send visible instead of morphing it into the mic: Raya's mic must be findable at all times (dictating a correction mid-run is common), and morphing slots hides one of the two. Two fixed slots, mic then Send, never swap.

---

## 3. Raya today

### 3.1 Production `Composer` (`src/components/ui.jsx:438`)

- **Layout:** textarea on top (auto-grows to 220px through `--textarea-height`); bar below: **+** (a 32px `--primary-solid` filled circle with white plus, `styles.css:1802`; its hover sets `--bg-surface` with white text, which looks like a bug: white on surface), `grow`, **mode pill** (`Agent` or `Ask only`, `--text-muted`, no fill, chevron), **mic** icon button, round **Send** (grey empty, `--primary-solid` ready) or **Stop** (`--text-default` fill) when `running && onStop`.
- **Modes:** `Agent` ("Does the work. Changes wait for your approval.") and `Ask only` ("Answers questions. Changes nothing."), sent with the message; Ask only adds a caption under the box.
- **Plus (`ComposerPlus.jsx`):** a `Menu` of Upload from computer (5 files max; "Or drop or paste files here"), Sample files, Saved prompts, Skills, and Save current prompt when text exists. Prompts, skills and files open **modals** (Saved prompts is a large modal with search, cards, hover edit and delete, `[placeholder]` filling). Real uploads are read in the browser (text, CSV, Markdown, JSON readable; others name and size only).
- **Files:** chips above the text (`composer-plus-file`, pill, size, error state with warning border), a note line, drop target (`composer-drop` overlay "Drop files to attach"), paste to attach. A message may be files only ("Look at these 3 files").
- **Mentions:** `@` after a space opens a picker of hired teammates, accounts, people and library files (`mentions.js`), 6 results, inserted as plain `@Name ` text (not a token).
- **Slash:** `/` as the first character lists `/help`, `/clear`, `/disconnect <app>`, `/delete_me`; picking an argument command fills it and waits.
- **Dictation (`useDictation`, `ui.jsx:408`):** Chrome `SpeechRecognition`, `en-IN`, interim results written straight into the box (`base + transcript`); the mic tints when on; captions only ("Listening. Click the mic again to stop.", "Dictation needs Chrome. Type instead.", "Microphone blocked. Allow it in the address bar to dictate."). No stream, no level, no timer, no discard (stopping keeps everything), no interim styling.
- **Placeholder:** a list of tips rotating every 4s (frozen under reduced motion).
- **Keyboard:** Enter sends, Shift Enter newline, arrows, Enter or Tab pick in menus, Esc closes.
- **Surfaces using it:** Home `ChatHero` (big, autofocus, prefilled from the website hero prompt, job suggestions under it while typing), chat page dock (`ChatFoot` publishes `--foot-h`), side chat panel (`SideChat.jsx:66`), agent chat, team thread, threads page, onboarding `plain` variant (one attach button, no mode, no menu), and the demo's read-only typed variant.
- **Locks:** the chat page, agent chat and team thread disable the box while Raya works (`01-inventory` P5); team thread "asking" disables it with "Answer the question above first".

### 3.2 Chat v1 prototype composer (`prototypes/chat.html`)

What v1 fixed on paper: never locks; Send and Stop slot (`data-s` empty, ready, stop, both); steer versus queue; queued bubbles with Send now and Remove; mention and slash popovers with groups and atomic tokens; file chip with a determinate ring; Ask only tag and a quieter focus; route hint after 400ms ("Goes to Sachin, Outbound"); Home to dock FLIP; offline placeholder.

What feedback point 8 says is wrong, confirmed in `images/18.png` (dark): during dictation the only signs are **five 2px bars at the right edge** (a "tiny static dotted meter" at that size) and a mono `0:16`; the mic becomes a white disc; the **mode** is plain grey "Agent" with a chevron, indistinguishable from a label; the **+** is a bare 16px glyph with no container; interim words are muted grey in the line, which is correct but is the only voice affordance in the box. There is no discard, no keep, no mode switch, no way to tell dictation from anything else, and nothing in the box changes shape when it starts listening.

### 3.3 Gaps, mapped to feedback point 8

| Feedback | Today (prod and v1) | v2 answer |
|---|---|---|
| Live moving voice waves | No stream (prod); simulated 5-bar meter (v1) | Real `AnalyserNode` wave in a live strip (§5.4.2) |
| Clear recording state | Mic tint plus caption | The bar's right side becomes the live strip; label "Listening", timer, discard, keep; composer border holds the gradient |
| Switch dictation versus other voice modes | One mode only | Split mic: Dictate on tap; chevron: Dictate, Debrief a call, Microphone; a Dictate or Debrief switch inside the strip |
| Mode as a tonal filled chip with dropdown | Grey text pill | Tonal chip, AI family for Agent, neutral for Ask only (§5.2) |
| Plus as a richer entry | Filled green circle (prod), bare glyph (v1) | Tonal round button, rotates into ×, sectioned menu with flyouts (§5.3) |
| Mic tap has its own interaction | Toggle tint | Press scale, a level-driven ring around the mic, the strip unfolding from the mic's edge (§5.4.3) |
| "Many more capabilities handled with care" | Scattered | The capability list (§8) |

---

## 4. Raya composer anatomy (proposal)

```
 ┌───────────────────────────────────────────────────────────────────────────┐
 │ [Northstar Bio ▾] [Q3-pipeline.csv 2.4 MB ×] [Skill: Meeting brief ×]     │  context row (only when something is armed)
 │                                                                           │
 │ Move Northstar to January seventh and ask Dev for a review date▌          │  text (1 to 8 lines, 56 to 200px)
 │                                                                           │
 │ (+)  [◆ Agent ▾]                                        [🎙 ▾]  (↑)        │  bar
 └───────────────────────────────────────────────────────────────────────────┘
   Goes to Sachin, Outbound                                      ⓘ           hint line (one at a time) and info popover
```

While dictating, only the right side of the bar changes (the left keeps + and mode, so scope is never lost):

```
 │ (+)  [◆ Agent ▾]   [ × │ ▁▃▅▇▅▃▁▂▄▆▄▂  Listening 0:07 │ Dictate ▾ │ ✓ ]      │
```

While a Debrief runs, the composer flips to its second face:

```
 ┌───────────────────────────────────────────────────────────────────────────┐
 │ Debrief · Northstar Bio                                  ● Listening 3:12 │
 │  …talked to Maya, they want to push the pilot to January seventh, Dev     │  live transcript, last 3 lines
 │  owns security review…▌                                                   │
 │  ▁▂▃▅▇█▇▅▃▂▁▂▃▅▆▅▃▂▁▂▃▄▅▄▃▂▁                                              │  wave
 │ [× Discard]        [⏸ Pause │ ▾ MacBook mic]          [✓ Done, make updates] │
 └───────────────────────────────────────────────────────────────────────────┘
```

Order rules: the left of the bar is **what the message is** (inputs and mode); the right is **how it leaves** (voice, send). Nothing on the bar moves when another control changes state; the strip replaces the mic only.

---

## 5. Raya composer design notes

### 5.1 Box and focus

- Card radius 16 (Home hero 20), padding 12 / 12 / 8 / 16, `--card` ground, 1px `--input` border. `--input` is 1.66:1 on card (both modes), so the composer's identity cannot rest on the border: the placeholder (6.54:1, 8.88:1), the visible **+**, mode chip and Send carry it, and the rest state gets the soft shadow from the token set.
- **Focus within:** the 1.5px static `--ai-gradient` border (PALETTE §6: `linear-gradient(var(--card), var(--card)) padding-box, var(--ai-gradient) border-box`). The gradient start clears 6.99:1 and the end 4.22:1 on card (light), 7.44 and 6.50 (dark), so the focused boundary passes 3:1 everywhere along it. The border switch is instant; a low-alpha bloom behind (opacity only, 150ms in, 100ms out) follows the user's all-sides blurred glow, never a zero-blur spread.
- **Ask only** focus uses `--border-strong` plus `--ring` outline on keyboard focus, no gradient: the gradient means Raya may act.
- Keyboard focus on any inner control: 2px `--ring` outline, 2px offset (6.25:1 light, 8.75:1 dark).
- Auto-grow with `field-sizing: content` and `max-block-size` (PLAN L11), 56 to 200px; height changes are instant, never transitioned.

### 5.2 Mode chip and scope chip

**Mode chip** (32px, radius 8, icon 16 + label + chevron 12):

| Mode | Fill | Label and icons | Ratio light / dark | Meaning |
|---|---|---|---|---|
| Agent | `--ai-bg-subtle` (hover `--ai-bg-subtle-hover`) | `--ai-fg` | 6.39 / 8.42 | Raya does the work; changes wait for approval |
| Ask only | `--secondary` | `--secondary-foreground` | 7.71 / 10.95 | Answers only, changes nothing |

- The fill alone is 1.09:1 (Agent) and 1.18:1 (Ask only) against the card, so it is decoration; the chip reads as a control through the icon, label and chevron at text contrast, which is what WCAG 1.4.11 needs, and through its rest-state fill, which is what the user asked for (affordance without hover).
- Icon: an Iconsax linear glyph per mode (Agent: `flash` or the teammate's avatar at 16px in agent chat; Ask only: `message-question`). Not the spark: PLAN says the spark renders only in `BrandMark`.
- Menu: two rows, each with icon, name, one-line contract (the existing copy), a check on the current one, and a `Kbd` (`⌘.` to toggle, owner to confirm). Opens upward when docked, downward on Home.
- In an agent chat the chip names the teammate ("Sachin ▾") and its menu lists who the message goes to; mode moves into that menu as a second section. One chip, never two.

**Scope chip** (record-scoped chats only: side panel on a record, record page chat). Lifted from `PatientChip`:

- Tonal `--info-soft` fill, `--info-soft-foreground` text (5.90 / 9.03), record icon (company, person, deal), short name (max 132px, full name in the tooltip and `aria-label`), chevron when switchable.
- **Switchable:** menu of recent records plus search (the `@` index). **Locked:** no chevron; activating it shows "Scope follows this page" for 2.5s.
- Lives in the context row, so it never fights the mode chip for bar space on a 400px panel.
- Removing scope (× on the chip, Backspace in an empty box when it is the last chip) makes the chat workspace-wide; the placeholder updates ("Ask about Northstar Bio" to "Ask Raya").

### 5.3 Plus

**Button:** 32px round, `--accent` fill, `--foreground` glyph (10.71 / 12.32), the plus drawn at 16px with a 1.75 stroke. Open: rotates 45 degrees into a × (`transform: rotate`, 150ms `--ease-enter`; reduced motion: instant swap). `aria-haspopup="menu"`, `aria-expanded`. Replaces today's filled green circle (green fill means "primary action" in PALETTE §6, and the plus is not the primary action).

**Menu** (popover, 280px, sections with sentence-case headers):

| Section | Rows | Shortcut |
|---|---|---|
| Add | Upload files ("or drop, or paste"); From your library (opens the files list in place); A company, person or deal (inserts `@` and opens the mention list) | `⌘U` (owner to confirm) |
| Use | Skills ›(flyout, search, each with one-line purpose); Saved prompts › (flyout with search; Save current prompt at the bottom when text exists) | `/` opens the same list inline |
| Sources | Email, Calendar, CRM, Web research: each a switch with the connected account name; disconnected ones show "Connect" | none |

- Flyouts instead of modals for Skills and Saved prompts (Claude keeps the parent open while the flyout is used); the large Saved prompts library and the prompt editor stay as modals behind "Manage prompts".
- **Armed-state rule:** a picked skill, a filled prompt template, a source switched off from its default, and every file become chips in the context row before send. Chips are removable with × and Backspace. This closes the gap every teardown found in Claude and Perplexity.
- Sample files stay for demos only.

### 5.4 Voice

#### 5.4.1 Modes

| Mode | Contract | Entry | Ends | Output |
|---|---|---|---|---|
| **Dictate** (default) | Words go into the box live, editable, appended to what was typed. Never sends. No pause. | Mic tap; `⌘⇧M` (v1 proposal, owner to confirm); press and hold the mic on touch (push to talk) | Keep (✓, Enter, mic again, release on hold); Discard (×, Esc) restores the box | Text in the box |
| **Debrief** | A long take about a call or a deal (up to 10 min). Raya structures it into updates, a follow-up draft and tasks, all waiting for approval. Has pause, mic choice, silence reminder. | Voice menu; or switch inside the live strip (keeps what was heard) | Done (✓), Discard (× with confirm once over 10s) | A user message holding the transcript, then Raya's turn with proposal cards |
| **Talk** (later, not v2) | Spoken back and forth with spoken replies | Voice menu, marked "Soon" or hidden | End | A normal thread with transcripts |

Debrief is the VoiceRx idea moved to sales: VoiceRx turns a consultation into a structured prescription; Debrief turns a call into CRM changes. Recording a prospect live is not Debrief's job (that is the meeting recorder with its own consent flow); Debrief is the rep's own voice after the call, so it needs no third-party consent pill. If a "record the call" mode is ever added, it inherits VoiceRx's consent pill as a gate.

#### 5.4.2 Dictate: the live strip

- **Placement:** replaces the mic and Send on the right of the bar, unfolding leftward from the mic (`transform: scaleX` from the right edge plus opacity, 200ms `--ease-enter`; children fade in after 80ms). Send returns on Keep. The + and mode chip stay.
- **Contents, left to right:** Discard (24px round, `--destructive-soft` fill, `--destructive-soft-foreground` ×, 6.30 / 8.79), the **wave** (120 x 24 on desktop, flexible on mobile), "Listening" in `--muted-foreground` plus the mono timer `0:07`, the **mode switch** ("Dictate ▾": Dictate, Debrief, Microphone…), Keep (24px round, `--success-soft` fill, `--success-soft-foreground` check, 5.82 / 9.84). Targets are 24px visually inside 32px hit areas (WCAG 2.5.8 minimum 24; 44px on touch, §5.8).
- **Strip ground:** `--muted` (no outline: the user's "box in a box" rule).
- **Wave:** a scrolling amplitude history. Every 50ms one new bar takes the current RMS from `getFloatTimeDomainData` (`fftSize` 1024, smoothing 0.65), the strip shifts one bar left by `transform: translateX` on the bar track (GPU), each bar is a 2px rounded rect scaled with `scaleY` from a 12 percent floor. Colour `--foreground` (12.64 / 14.39): it is the user's voice. Silence is a flat floor line, honestly. ChatGPT and Claude both use this scrolling-bar form for in-box dictation; the user's Siri ribbon is kept for Debrief, where there is room for it.
- **Text:** interim words in `--muted-foreground`, final words in `--foreground`; a word that turns final swaps colour instantly (a colour change, not an animation); each new word enters with opacity 0 to 1 and `translateY(4px)` to 0 over 200ms, staggered 24ms, capped at 160ms. The caret stays at the end; the box scrolls to keep it in view.
- **Level ring on the mic:** while the strip opens, a ring behind the strip's leading edge scales `1 + level * 0.25` with opacity `0.2 + level * 0.5`. Transform and opacity only, updated per frame from the same `levelRef` (attack 0.55, release 0.22, as in the user's waveform).
- **Copy:** "Listening" (status), "Allow the mic to dictate" while the browser prompt is open, "Mic is blocked. Allow it in site settings." (no retry loop, no fake wave), "Dictation needs Chrome or Edge. Type instead." (strip never opens), "Didn't catch that." after 8s of silence with no words, "10s left" near any engine limit.
- **Live region:** "Listening" on start, "Dictation added" or "Dictation discarded" on end, polite. Interim words are not announced word by word.

#### 5.4.3 The mic control itself

- A split button: 32px mic (`--accent` fill like the +, `--foreground` glyph) plus a 20px chevron segment separated by a 1px divider, the user's VoiceRx `micSegment` shape.
- **Press:** `scale(0.94)` 100ms; on start an earcon is **off by default** for Dictate (short takes, eyes on the box) and **on** for Debrief (long takes, eyes elsewhere), reusing the user's `audio.js` tones; a setting can mute both.
- **Hold (touch, and Space held while the mic has focus):** push to talk. Release keeps. Slide left past the discard mark cancels (the iOS voice-note gesture, K).
- **Chevron:** the voice menu, one row per mode with name, one-line contract and shortcut, then "Microphone: MacBook Pro mic ›" (device list with a check, remembered like `VOICE_RX_MIC_STORAGE_KEY`).

#### 5.4.4 Debrief: the second face

- The composer flips (`rotateX(-38deg)` and opacity to rest, 260ms, the user's curve; reduced motion: 100ms crossfade). Header: "Debrief" plus the scope chip if any, and the status pill on the right ("Listening" with a 6px `--destructive-solid` dot and the word; "Paused" with a pause glyph; "Waiting for connection").
- Body: the last three lines of live transcript (same word reveal), the **Siri ribbon** wave from the user's `VoiceRxSiriWaveform`, recoloured to the voice tokens (`--foreground` at 30 percent fill, not violet; a canvas, redrawn per frame, which is not a CSS animation).
- Footer: Discard (secondary, destructive text; confirm "Discard this debrief? 3:12 of audio will be lost." over 10s), Pause and mic device (split), **Done, make updates** (`--primary`, enabled after 2s of audio or any words, as VoiceRx).
- Silence: a reminder tone and "Still there? Paused after 60s of quiet." then auto pause (VAD, as VoiceRx).
- Offline: pauses, "You're offline. Your debrief is safe and resumes when you're back."
- After Done: the face flips back; the user message shows a "Debrief · 3:12" chip with the transcript collapsed; Raya's turn runs with a rail step "Reading your debrief", then proposal cards. Chunked upload during the take (VoiceRx `useAudioChunkRecorder`) means Done does not wait on a big upload.

### 5.5 Prefilled by Raya

When Raya puts text in the box (a suggestion chip, "Edit request", a saved prompt), the box shows the static gradient border without focus and a tag in the context row: "Suggested by Raya" (`--ai-bg-subtle`, `--ai-fg`, the AI mark glyph from PLAN §8.5, ×). Editing the text keeps the tag until send; × clears the tag, not the text. Replaces the flowing gradient.

### 5.6 Send, queue, stop

- **Send:** 32px round. Empty: `--muted` fill, `--foreground-subtle` arrow, `aria-disabled` (not `disabled`, so the tooltip "Type a message" still works). Ready: `--primary` fill, `--primary-foreground` arrow (6.25:1 light, 4.83:1 dark), with the v1 settle spring on the arrow (transform). Pressed `scale(0.94)`.
- **Live run:** v1 slot rules stand: Stop alone when the box is empty; Send plus a smaller Stop when text is typed. Enter steers while planning or running ("Added to this run"), queues while the answer streams ("Sends next", with Send now and Remove). `⌥Enter` always queues.
- **Stop:** `--foreground` fill square. Esc stops when no menu, strip or dialog is open. Stopped turns offer Resume and Edit request (v1 T-states).
- **Files uploading at send:** the bubble tag says "Sends when 1 file finishes"; the composer is free.
- **Failure:** text and chips come back into the box with "Not sent. Try again." and the error reason; nothing typed is ever lost.

### 5.7 Mentions and slash

- `@` opens the mention list (People, Companies, Deals, Teammates, Files; 5 each; faces and logos 20px; local first, remote appended without moving the highlight). A pick becomes an **atomic token** (`--secondary` fill, `--secondary-foreground` text, icon), deleted whole by Backspace. Today's plain `@Name ` text cannot be resolved reliably and should move to tokens. Picking prefetches context (v1 C2a).
- `/` at the start lists commands and skills together (`/brief`, `/draft`, `/repeat`, skills by name, then `/help`, `/clear`, `/disconnect`), each with a purpose in up to 6 words and a `Kbd` where one exists. Picking inserts a command token and keeps typing; argument commands wait for the argument.
- Both popovers open toward available space (Radix collision flip), fixing v1 P20.

### 5.8 Surfaces: Home, side panel, full page

| Surface | Width | Composer |
|---|---|---|
| Home hero | up to 720 | `big`: 20px radius, 2 lines tall at rest, autofocus, bloom glow; mention list opens downward; Send glides the composer into the dock (v1 FLIP, 300ms transform) |
| Full page chat | thread column 720 | docked at the bottom, `--foot-h` published; all controls |
| Side panel (Ask, record) | 400 | scope chip in the context row; mode chip collapses to icon plus chevron under 360px container width (container query); Debrief face fits 400 (stack layout like VoiceRx `variant="stack"`); "Open full page" carries draft, mode, scope, files and a running take, like Raycast `⌘J` |
| Agent chat | thread column | mode chip names the teammate |
| Team thread, answering | thread column | never disabled; placeholder "Answer above, or type a reply" |
| Onboarding (`plain`) | any | +, mic, Send only |
| Demo (read-only) | any | same visuals, `tabIndex=-1`, no live strip |

**Mobile (under 640):** 44px targets for +, mode, mic and Send; the bar keeps one row (mode chip becomes icon plus chevron if the row overflows); the + menu, mode menu and voice menu open as bottom sheets with a drag handle (the user's `VoiceRxBottomSheet`); the composer sits above the keyboard with `env(safe-area-inset-bottom)` padding; file chips scroll horizontally in one row; press and hold the mic for push to talk; the live strip takes the full bar width (the + and mode chip hide while it is open and come back on Keep); Debrief opens full height.

---

## 6. Motion, colour and accessibility notes

### 6.1 Motion inventory (all transform or opacity)

| Element | Motion | Duration and ease | Reduced motion |
|---|---|---|---|
| Focus bloom | opacity 0 to 1 | 150ms enter, 100ms exit | instant |
| + to × | rotate 45deg | 150ms `--ease-enter` | glyph swap |
| Menus and popovers | opacity plus `scale(.97)` from origin plus 4px | 150ms enter, 100ms exit | opacity 100ms |
| Live strip open | `scaleX` from the right edge plus opacity | 200ms | crossfade 100ms |
| Wave bars | `scaleY` per frame from amplitude; track `translateX` | per frame (30fps cap) | one bar, 3 opacity steps (quiet, speaking, loud) plus "Listening"; timer still ticks |
| Mic level ring | `scale` and opacity from level | per frame | none |
| New dictated words | opacity plus `translateY(4px)` | 200ms, 24ms stagger, 160ms cap | none (words appear) |
| Debrief flip | `rotateX(-38deg)` plus opacity | 260ms `cubic-bezier(.2,.8,.2,1)` | 100ms crossfade |
| Send ready | arrow settle spring | v1 `--duration-slow` `--ease-spring` | none |
| Press | `scale(.94)` | 100ms | none |
| Chip enter | opacity plus `scale(.97)` | 150ms | none |

Nothing moves at rest (v1 C0): no rolling placeholder by default, no gradient flow, no idle wave.

### 6.2 Colour roles (Jamun values; PALETTE is the source)

- Voice is the user's: `--foreground` wave, neutral strip. Not AI berry, not brand green.
- AI berry appears on the bar only as the Agent chip and the focused gradient border, and as the "Suggested by Raya" tag. Never on a button fill (N1).
- Green fill appears only on Send and Debrief's Done (primary actions).
- Destructive appears only on Discard and the recording dot (dot always paired with "Listening").
- Scope uses the info family so it never reads as AI or as an action.

### 6.3 Word reveal without colour or blur animation

`vrxWordReveal` animates `color` and `filter: blur`. Replacement: render each new word at final colour, animate only opacity and `translateY`. Interim words are a separate span class in `--muted-foreground`; when the engine marks them final the class flips (instant colour change, no tween).

### 6.4 Contrast check (computed for this note, WCAG 2.x)

| Pair | Light | Dark | Need | Result |
|---|---|---|---|---|
| Agent chip label `--ai-fg` on `--ai-bg-subtle` | 6.39 | 8.42 | 4.5 | pass |
| Ask only chip `--secondary-foreground` on `--secondary` | 7.71 | 10.95 | 4.5 | pass |
| + glyph `--foreground` on `--accent` | 10.71 | 12.32 | 3 | pass |
| Placeholder and interim words `--muted-foreground` on `--card` | 6.54 | 8.88 | 4.5 | pass |
| Menu sub-line `--muted-foreground` on `--accent` (hovered row) | 5.54 | 7.60 | 4.5 | pass |
| Send arrow `--primary-foreground` on `--primary` | 6.25 | 4.83 | 3 (glyph) | pass |
| **Send fill `--primary` vs `--card`** | 6.25 | **2.98** | 3 (state) | **dark fails by 0.02** |
| Wave `--foreground` on `--card` | 12.64 | 14.39 | 3 | pass |
| Discard `--destructive-soft-foreground` on `--destructive-soft` | 6.30 | 8.79 | 3 | pass |
| Keep `--success-soft-foreground` on `--success-soft` | 5.82 | 9.84 | 3 | pass |
| Scope chip `--info-soft-foreground` on `--info-soft` | 5.90 | 9.03 | 4.5 | pass |
| Gradient border start / end vs `--card` | 6.99 / 4.22 | 7.44 / 6.50 | 3 | pass |
| Focus ring `--ring` vs `--card` | 6.25 | 8.75 | 3 | pass |
| Disabled `--foreground-subtle` on `--card` | 4.50 | 6.50 | exempt | fine |
| Tonal chip fills vs card (`--ai-bg-subtle`, `--secondary`, `--accent`) | 1.09 to 1.18 | 1.07 to 1.17 | none (text identifies) | decoration only |
| Composer border `--input` vs card | 1.66 | 1.67 | none if the placeholder and controls identify the field | keep placeholder and + always visible |

**Send in dark mode:** the empty state is `--muted` (= `--card` in dark) and the ready state `--primary` at 2.98:1, so ready versus empty by fill is just under 3:1. Options for the colour pass: (a) a dark `--primary` one step lighter (about L 0.52) that keeps the off-white glyph above 4.5:1, or (b) a dedicated `--send-ready` token in dark, or (c) keep the fill and also change the glyph (muted arrow to full-contrast arrow), which already differs at 4.83:1 versus `--foreground-subtle`. (c) is enough on its own for WCAG; (a) is better.

### 6.5 Screen readers and semantics

- Textarea `aria-label` follows the placeholder ("Message Sachin", "Ask about Northstar Bio").
- Mode chip: `aria-haspopup="menu"`, label "Mode: Agent". Scope chip: "Scope: Northstar Bio" (plus "locked" when locked).
- Mic: `aria-pressed` while listening, label "Dictate" or "Stop dictating"; chevron "Voice options".
- Live strip is a `group` labelled "Dictation"; status via one polite live region shared with the composer hint line.
- Chips: each has a remove button labelled "Remove Q3-pipeline.csv".
- Popovers: `listbox` with `aria-activedescendant` driven from the textarea (focus stays in the box).

---

## 7. Composer states (v1 list extended)

v1 C0 to C5 stay. New or split states for v2, all to be added to the v2 states doc:

| ID | State | Enter | Sees |
|---|---|---|---|
| C0 | Idle | load, blur empty | static placeholder by surface; +, mode chip, mic, muted Send |
| C1 | Focused | focus | gradient border (Agent), bloom; recovery draft restored |
| C2 | Typing | first character | Send ready; route hint after 400ms; autosave after 800ms |
| C2a | Mention list | `@` | grouped list, tokens on pick |
| C2b | Slash list | `/` first | commands and skills |
| **C2c** | **Plus menu** | + | sectioned menu; + rotated to × |
| **C2d** | **Mode menu** | mode chip | two modes with contracts |
| **C2e** | **Voice menu** | mic chevron | Dictate, Debrief, Microphone |
| **C2f** | **Armed** | skill, prompt, source change, scope | chips in the context row |
| C3 | Attaching | upload, drop, paste | chips with determinate ring |
| **C3a** | **Attach error** | too big, unreadable, over 5 | chip in warning or error style with reason |
| **C4p** | **Mic permission** | first mic use | "Allow the mic to dictate" while the prompt is open |
| C4 | Dictating | mic tap, shortcut, hold | live strip, wave, live words |
| **C4b** | **Mic blocked or no engine** | denied, unsupported | message, no strip or a strip that closes at once |
| **C4s** | **No speech** | 8s silence, no words | "Didn't catch that." strip stays |
| C5 | Transcribing | engine needs a final pass | chip "Transcribing 0:12", landed text highlighted 1200ms |
| **C6** | **Debrief live** | voice menu or switch | second face, ribbon, transcript, pause, device |
| **C6p** | **Debrief paused** | pause, silence, offline | paused pill, reason |
| **C6x** | **Debrief discard confirm** | × over 10s | confirm dialog |
| **C7** | **Debrief submitting** | Done | face flips back; message with "Debrief" chip; turn starts |
| **C8** | **Live run** | send | Stop, or Send plus Stop; placeholder "Add to this run" |
| **C9** | **Queued** | Enter while streaming, `⌥Enter` | queued bubble with Send now, Remove |
| **C10** | **Prefilled by Raya** | suggestion, edit request | static gradient, "Suggested by Raya" tag |
| **C11** | **Scoped or locked** | record surface | scope chip, locked note |
| **C12** | **Offline** | link down | placeholder "Offline. Sends when you're back", sends queue |
| **C13** | **Send failed** | error | text and chips restored, reason |
| **C14** | **Read-only** | demo | same visuals, nothing focusable |

---

## 8. Raya composer capability list

Priority: **M** must for v2, **S** should, **L** later. Source in brackets: **U** user's own work, **C** Claude, **G** ChatGPT, **Ge** Gemini, **P** Perplexity, **R** Raycast, **Li** Linear, **N** Notion, **V1** chat v1, **Prod** Raya today.

### Input

- M. Multi-line text, Enter sends, Shift Enter newline, IME-safe (`isComposing`). [Prod, V1]
- M. Auto-grow 56 to 200px with `field-sizing: content`, instant height, then scroll. [PLAN L11, U]
- M. Static placeholder per surface and scope; updates with mode, scope, live run, offline. [V1]
- M. Draft autosave per thread after 800ms idle, restored on return, cleared on send. [PLAN 08]
- M. Paste: text as text; files and images as chips; a very long paste (over 4,000 characters) becomes a "Pasted text" chip that expands on click. [C]
- M. Nothing typed is ever lost: failed send, stop, navigation and surface switch keep the text. [V1]
- S. `↑` in an empty box edits the last queued message or recalls the last sent text. [V1]
- S. Undo after Raya replaces the draft (prompt insert, edit request) restores the old draft. [Prod notify pattern]
- L. Rich tokens for numbers, dates and money recognised as you type. [none]

### Context

- M. Scope chip for record-scoped chats: short name, full on hover, switchable or locked with a reason. [U PatientChip]
- M. `@` mentions of people, companies, deals, teammates and files as atomic tokens; picking prefetches context. [Prod, V1, R, Li]
- M. Every armed item (files, skill, filled prompt, non-default sources, scope) visible as a removable chip before send. [G; gap in C and P]
- S. Sources section: email, calendar, CRM, web research switches with account names. [C connectors, P]
- S. Route hint under the box: who the message goes to ("Goes to Sachin, Outbound"). [V1]
- S. Side panel to full page carries draft, mode, scope, chips and a live take. [R `⌘J`]
- L. Page context: "Use what's on screen" when opened from a list or report. [C screenshot]

### Modes

- M. Mode chip, tonal and filled: Agent (AI family) and Ask only (neutral), each with a one-line contract in the menu. [feedback, U]
- M. Mode sent with the message and shown on the user's bubble when it is Ask only. [Prod]
- M. Ask only focus has no gradient (the gradient means Raya may act). [PALETTE]
- S. In agent chat the chip names the teammate and holds mode as a second section. [V1]
- S. Mode toggle shortcut (`⌘.`, owner to confirm). [none]
- L. Effort or depth choice ("Quick" versus "Thorough research") only if a real cost difference appears, shown with time and credit cost before send. [C, G critique]

### Voice

- M. Dictate on mic tap: live words into the box, appended, editable, never sends. [U, C, G]
- M. Live strip: discard, real-amplitude wave, "Listening", timer, keep. Discard restores the box exactly. [U]
- M. Interim words muted, final words full ink; word reveal by opacity and translate. [V1, U]
- M. Honest failures: permission prompt note, blocked, unsupported browser, no speech. No fake wave. [U, V1]
- M. Split mic with a voice menu (Dictate, Debrief, Microphone). One mic glyph, never two look-alike icons. [U, critique of C, P, G]
- M. Reduced-motion wave: one bar, three opacity steps, word "Listening". [V1]
- S. Debrief: long-form capture on the composer's second face with pause, device choice, VAD silence reminder, offline pause, chunked upload, discard confirm, Done makes updates for approval. [U VoiceRx]
- S. Switch Dictate to Debrief inside the strip without losing what was heard. [feedback]
- S. Push to talk: hold the mic on touch, hold Space with the mic focused; slide to cancel. [K]
- S. Earcons: off for Dictate, on for Debrief, user can mute. [U audio.js]
- S. Mic device remembered per browser. [U]
- S. Engine choice behind one hook (`useSpeech`): browser recognition now, server transcription later (C5 Transcribing); two independent halves (words, stream). [U useDictation]
- S. Language follows the workspace locale (today hardcoded `en-IN`). [Prod]
- L. Talk: spoken conversation with spoken replies. [C, G, Ge]

### Attachments

- M. Upload, drop on the composer, paste; up to 5 per message; chips with type icon, middle-truncated name, mono size. [Prod, V1]
- M. Determinate progress ring only when an upload exceeds 300ms; mono percent after 10s. [V1]
- M. Errors on the chip: "Too big. Max 25 MB", "Can't read .exe files", "5 files at most". [V1, Prod]
- M. A message can be files only. [Prod]
- M. Send while uploading; the turn waits on the file as its first rail step. [V1]
- S. From your library (no upload) in the + menu. [Prod mentions]
- S. Image thumbnails for images, name chips for everything else (thumbnails do not scan when several files are attached). [C critique]
- L. Drag a record row from a list into the composer to attach it as context. [none]

### Commands

- M. `/` at the start: commands and skills in one list, purpose in up to 6 words, `Kbd` hints. [V1, R]
- M. Argument commands wait for their argument; others run on pick. [Prod]
- M. Saved prompts with `[placeholders]` filled before they reach the box. [Prod]
- S. Skills and saved prompts as flyouts from +, with "Manage" opening the full library. [C]
- S. Save current prompt from the + menu. [Prod]
- L. User-defined commands from saved prompts (`/weekly-review`). [R]

### Send, queue, stop

- M. Send muted when empty (with tooltip), primary when ready; pressed scale. [V1]
- M. Never lock: Enter steers while planning or running, queues while streaming; `⌥Enter` always queues. [V1]
- M. Stop replaces Send while running with an empty box; Send plus Stop when text is typed. [V1, C, G]
- M. Esc stops a live run when nothing else is open. [V1]
- M. Queued bubbles: Send now, Remove (with Undo). [V1]
- M. Double-send guard (one send per frame). [Prod]
- M. Offline: sends queue with "Sends when you're back". [V1]
- S. Failed send restores text and chips with a reason and Retry. [new]

### Keyboard

- M. Enter send; Shift Enter newline; `⌘Enter` send from anywhere in the composer (PLAN §9). [PLAN]
- M. Esc order: close menu, then discard the voice take, then stop the run, then blur. [V1]
- M. `↑` `↓` move in lists, Enter or Tab pick, Esc close the list only. [V1]
- M. Backspace in an empty box removes the last chip or token. [V1]
- S. `/` on Home focuses the composer; `⌘J` opens Ask from anywhere. [PLAN]
- S. Mic `⌘⇧M`; mode `⌘.`; upload `⌘U` (keymap owner to confirm all three). [V1]
- S. While dictating: Enter or mic keeps; Esc discards; `⌘Enter` keeps and sends (explicit, never automatic). [U, new]
- S. Every shortcut shown as a `Kbd` in its tooltip and menu row. [U bottom sheet]

### States

- M. Every state in §7 designed, in light and dark, with reduced-motion variants.
- M. Contrast as §6.4, with the dark Send gap fixed before build.
- M. No ambient motion at rest. [V1 C0]
- M. One polite live region for composer status (listening, added, discarded, queued, offline). [V1]
- S. Prefilled by Raya state with a static gradient and a "Suggested by Raya" tag. [U, PALETTE]

### Mobile

- M. 44px targets for +, mode, mic, Send, chip removes. [WCAG 2.5.8 minimum 24, platform 44]
- M. Menus as bottom sheets with a drag handle; the voice menu as the VoiceRx-style sheet. [U]
- M. Composer above the keyboard with safe-area padding; thread padding follows `--foot-h`. [Prod]
- M. The live strip takes the whole bar while dictating; + and mode return on keep. [new]
- S. Hold to talk on the mic, slide to cancel. [K]
- S. File chips in one horizontally scrolling row. [new]
- S. Debrief full height with large Done and Pause controls. [U]

### Surfaces

- M. One `Composer` with variants: hero, dock, panel, agent, thread, plain, read-only. [Prod]
- M. Side panel at 400: scope chip in the context row; mode chip compacts by container query under 360. [U, new]
- M. Home hero to dock FLIP on send (transform only). [V1]
- S. Full page and side panel share draft, mode, scope and chips through the store, not component state. [R]

---

## 9. Open questions

1. **Rolling placeholder.** The user built `RollingPlaceholder` deliberately (it teaches what can be asked, freezes under reduced motion); v1 C0 removed rotating tips to keep rest still. Proposal: static by default, rolling allowed on the Home hero only. Lead to rule.
2. **Gradient border scope.** PALETTE reserves `--ai-gradient` for the focused Ask composer. Feedback point 4 asks for gradient outer strokes on cards. Both cannot be "one use"; the cards workflow and this one need one ruling.
3. **Debrief in v2 or later.** It is the strongest idea from the user's VoiceRx work and the most build. Proposal: design it in v2, build Dictate first.
4. **Shortcuts.** `⌘⇧M` (mic), `⌘.` (mode), `⌘U` (upload) need the keymap owner (PLAN §9). VoiceRx used `Alt C`, `Alt D` and `Shift Shift`; double Shift collides with typing in some layouts.
5. **Transcription engine.** Browser recognition is Chrome and Edge only, and sends audio to the browser vendor. A server engine would add C5 Transcribing to every take and needs a privacy line in the mic's first-use note.
6. **Dark Send fill** (§6.4): which fix the colour pass prefers.

---

## 10. Sources

External (read this session):

- Claude composer teardown: [aiuxplayground.com/teardowns/claude/composer](https://aiuxplayground.com/teardowns/claude/composer)
- ChatGPT composer teardown: [aiuxplayground.com/teardowns/chatgpt/composer](https://aiuxplayground.com/teardowns/chatgpt/composer)
- ChatGPT dictation mode: [aiuxplayground.com/gallery/chatgpt-dictation-mode](https://aiuxplayground.com/gallery/chatgpt-dictation-mode)
- ChatGPT Live Dictation (19 Nov 2026): [digitaltrends.com](https://digitaltrends.com/computing/chatgpt-now-supports-live-dictation-openai-removes-the-10-minute-recording-limit), [techradar.com](https://techradar.com/ai-platforms-assistants/chatgpt-just-upgraded-its-voice-dictation-so-i-stopped-typing-to-it-for-a-day-and-discovered-whether-talking-to-ai-really-is-better-than-typing)
- Dictation versus voice mode: [getvoibe.com](https://www.getvoibe.com/resources/dictate-in-chatgpt/), [OpenAI Academy, using voice](https://academy.openai.com/public/clubs/work-users-ynjqu/resources/using-voice)
- Dictation regression complaint: [community.openai.com](https://community.openai.com/t/voice-dictation-no-longer-shows-transcribed-text-before-sending-major-usability-regression/1177339)
- Claude + menu, connectors, research, voice: [popsci.com](https://www.popsci.com/diy/claude-ai-tips-tricks/), [support.claude.com, managing memory](https://support.claude.com/en/articles/12138966-managing-memory)
- Perplexity composer teardown: [aiuxplayground.com/teardowns/perplexity/composer](https://aiuxplayground.com/teardowns/perplexity/composer); modes and models: [perplexity.ai help center](https://perplexity.ai/help-center/en/articles/10354919-what-advanced-ai-models-are-included-in-my-subscription)
- Gemini prompt bar history: [9to5google 2025-03](https://9to5google.com/2025/03/20/gemini-app-plus-menu-redesign/), [9to5google 2025-05](https://9to5google.com/2025/05/16/gemini-prompt-bar-redesign-android/), [Android Authority tools button](https://www.androidauthority.com/gemini-compose-box-tools-button-apk-3566099/), [9to5google 2025-09](https://9to5google.com/2025/09/15/gemini-tools-redesign-android-ios/), [9to5google 2026-03](https://9to5google.com/2026/03/24/gemini-plus-menu-redesign-early-2026/)
- Raycast AI Chat: [manual.raycast.com/ai/chat](https://manual.raycast.com/ai/chat), [raycast changelog](https://raycast.com/changelog)
- Linear agent: [linear.app/docs/linear-agent](https://linear.app/docs/linear-agent), [agent-assisted editing](https://linear.app/changelog/2026-07-23-agent-assisted-editing)
- Notion AI: [notion.com/help/auto](https://www.notion.com/help/auto), [slite.com, how to use Notion AI](https://slite.com/learn/how-to-use-notion-ai)

Local (read in full): the files listed at the top of this note. Contrast ratios in §6.4 were computed for this note from PALETTE.md hex values with the WCAG 2.x relative luminance formula.
