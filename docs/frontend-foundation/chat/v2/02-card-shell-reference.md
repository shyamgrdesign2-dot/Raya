# 02. Card shell reference: the Doctor Agent card system

Status: reference extraction for chat v2, 7 Dec 2026. Read-only study of code the user built for TatvaPractice; nothing here is copied into Raya as-is. Its job is to give Raya's generated cards the same **structure** (shell, slots, footer rules, response pattern, collapse), not its clinical content, its blue and violet palette, or its icons.

Rendered replica, rebuilt from the source values below (TatvaPractice colours shown as they are in code, on purpose):

![Doctor Agent card shells](reference/02-dr-agent-cards.png)

Replica source: `reference/02-dr-agent-card-replica.html` (static, no build).

## 0. Sources read

| What | Path |
|---|---|
| Card shell, copilot line (Tailwind) | `Pm-Doctor-Portal-copilot-only/src/components/dr-copilot/cards/CardShell.jsx` |
| Card router (62-card catalog, switch on `output.kind`) | same folder, `CardRenderer.jsx` |
| Shell primitives | same folder: `FooterCTA.jsx`, `SidebarLink.jsx`, `ActionRow.jsx`, `SectionSummaryBar.jsx`, `SectionTag.jsx`, `InlineDataRow.jsx`, `DataRow.jsx`, `CheckboxRow.jsx`, `InsightBox.jsx` |
| Cards studied | `data/LabPanelCard.jsx`, `action/DDXCard.jsx`, `homepage/BulkActionCard.jsx`, `utility/DrugInteractionCard.jsx`, text kinds inline in `CardRenderer.jsx` |
| Response layout (agent line, card, pills, feedback) | `dr-copilot/chat/ChatBubble.jsx` lines 705 to 1010 |
| Card shell, combined-demo line (SCSS module) | `Pm-Doctor-Portal-combined-demo/src/components/dr-agent/rxpad/dr-agent/cards/CardShell.jsx` + `CardShell.module.scss`, `../constants.js` (`CARD`, `AI_*`, font size contract) |
| IPD liquid-glass shell (Tesseract) | `Pm-Doctor-Portal` branch `ipd-doctor-agent-v2`: `src/pages/ipd/doctorAgent/cards/AgentCardShell.jsx`, `styles/doctorAgent.css` lines 393 to 488, `constants.js` `ALERT_TIER` |
| Design brief (canonical UX rules) | `Pm-Doctor-Portal/src/pages/ipd/doctorAgent/DESIGN_BRIEF.md` §2, §3, §5.5, §7, §8 |
| Memory notes | `ipd-doctor-agent-design-brief.md`, `dr-agent-card-catalog-reference.md` |

There are three generations of the same shell. They agree on anatomy and differ in finish:

| | Copilot `CardShell` | Combined-demo `CardShell` | IPD `AgentCardShell` |
|---|---|---|---|
| Radius | 14 | 14 | 10 |
| Stroke | 1px, 5-stop vertical gradient, alpha 0.18 at ends | same | 1px, same shape, alpha 0.22 at ends |
| Sheen | header band tint only | header band tint only | `::before` radial highlight + top tint |
| Header padding | 11 / 12 | 12 / 12 | 9 / 10 |
| Title | 13px 600 | 14px 600 | 12.5px 600 |
| Icon tile | 26px, radius 8, flat blue tint, 15px bulk icon in blue | same | 28px, radius 9, AI 3-stop tint + inset highlight, 16px bulk icon painted with the AI gradient |
| Content model | `children` (each card hand-builds its body) | `children` | config-driven `content: Block[]` with 10 block types |
| Footer | `actions` (pill row) + `sidebarLink` band | same | 0 to 2 Tesseract buttons inside the collapse zone |

The IPD shell is the most systemised (config in, card out) and is the one Raya should copy structurally. The copilot shell has the best footer band and response choreography.

## 1. The gradient outer stroke

**How it is built.** No `border-image` (it breaks `border-radius`), no mask, no pseudo element for the stroke itself. It is the two-layer background trick:

```css
.card {
  border: 1px solid transparent;
  border-radius: 14px;              /* IPD: 10px */
  background:
    linear-gradient(#fff, #fff) padding-box,      /* the fill, clipped inside the border */
    linear-gradient(180deg,
      rgba(75,74,213,.18) 0%,      /* IPD .22 */
      rgba(75,74,213,.04) 25%,     /* IPD .05 */
      rgba(23,23,37,.02) 50%,      /* IPD .03, a near-neutral midpoint */
      rgba(75,74,213,.04) 75%,
      rgba(75,74,213,.18) 100%) border-box;       /* the stroke, visible only in the 1px border */
  overflow: hidden;
}
```

Copilot writes the same thing as `backgroundImage` + `background-origin: border-box` + `background-clip: padding-box, border-box`.

**What the gradient does.** Angle 180deg (vertical). The stroke is strongest at the top and bottom edges (where the header and footer sit) and fades to almost nothing along the middle of the sides. The card therefore reads as "framed top and bottom, open at the sides": the header and footer feel held, the body breathes. Width is always 1px. Colour is a single brand hue (TP blue `#4B4AD5`) at low alpha, with a neutral ink midpoint so the sides never tint.

**Glass (IPD only).** A `::before` covering `inset: 0`, `pointer-events: none`, `z-index: 0`:

```css
background:
  radial-gradient(130% 70% at 0% 0%, rgba(255,255,255,.55), transparent 55%),  /* top-left highlight */
  linear-gradient(180deg, rgba(75,74,213,.06), transparent 34%);              /* faint tint, top third */
```

plus `box-shadow: 0 1px 2px rgba(16,24,40,.05)`. Content sits on `z-index: 1` with transparent bands so the sheen shows through. There is no `backdrop-filter` on the card (blur is used only on user bubbles and tooltips).

**Header band (copilot).** `linear-gradient(180deg, rgba(75,74,213,.05) 0%, #fff 100%)` with a 1px `slate-50` hairline under it. The footer band mirrors it upside down: `linear-gradient(180deg, #fff 0%, rgba(75,74,213,.04) 100%)` with a 0.5px hairline on top. Header and footer are therefore segregated by tone, not by heavy rules.

## 2. Header

One row, `display: flex`, `gap: 7px` (IPD 8px). `align-items: center` when there is no subtitle, `flex-start` when a date line exists (so the icon aligns with the title, not the pair).

Order, left to right:

1. **Domain icon tile.** Copilot: 26 x 26, radius 8, fill `blue-50`, glyph 15px bulk in `blue-500`. IPD: 28 x 28, radius 9, fill `linear-gradient(135deg, rgba(213,101,234,.16), rgba(103,58,172,.13) 50%, rgba(26,25,148,.11))`, `inset 0 1px 0 rgba(255,255,255,.65)`, glyph 16px Tesseract bulk with its mask repainted by `linear-gradient(135deg, #d565ea, #673aac, #1a1994)`. The icon names the **domain** (vitals, labs, meds), never the agent.
2. **Title + subtitle stack.** Title 13 to 14px, weight 600, line-height 1.4, `max-width: 200px`, single line with ellipsis and an instant hover tooltip carrying the full title. Subtitle (date, "Ranked by clinical probability") 11 to 12px, `slate-400`, 1px top gap. Title is the domain ("Lab results"), never "Dr. Agent" (brief §3.1).
3. **Copy all** (optional). 14px Iconsax `Copy`, linear at rest, bulk on hover, sits right after the title cluster, not at the far right. Wrapped in an `ActionableTooltip` that names the destination ("Fill selected diagnoses to RxPad").
4. **Spacer** (`flex: 1`).
5. **Tag badge** (optional). Radius 4, padding 3 x 6, 12px 600, `max-width: 100px` with ellipsis and tooltip. Colour per card from a status tone (critical red, warning amber, info, success, neutral). Sentence case only, never CSS uppercase (`constants.js` casing rule). IPD moves the badge **inline onto the subtitle line** ("03:15 AM today · Warning"), owner rule: never its own line.
6. **Header extra** (optional, `margin-left: 4px`): a data-completeness donut on cards with an expected data set only.
7. **Collapse chevron.** 22 x 22 tile, radius 6, fill `slate-100` (hover `slate-200`), glyph 12px `ArrowUp2` / `ArrowDown2` linear in `slate-600`. A tile, never a bare glyph. IPD uses Tesseract `SectionCard collapsible` with a chevron-down at the right.

Source provenance was deliberately **moved out of the header** into the feedback row under the card (comment in `CardShell.jsx`).

## 3. Body: slots and blocks

Body padding 10 x 12 (IPD 0 x 10 x 10 under the header, blocks stacked with `gap: 8`). Body text 14px (copilot) or 12px (IPD dense panel). The body is the only part that changes per card type; everything above and below is fixed.

**Body primitives** (the vocabulary every card is built from):

| Primitive | Spec | Used for |
|---|---|---|
| `SectionSummaryBar` | full width, 30px, radius 4, fill `slate-100/70`, 18px bulk icon + 14px 600 label in `slate-500`, `margin-bottom: 4` | grouping a card's body into sections |
| `SectionTag` | the same bar as an inline chip, copy on hover | tag + values on one line |
| `InlineDataRow` | key in `slate-400`, value with a 3-level hierarchy: primary text dark, parenthetical detail `slate-400`, separators (`|`, `·`) `slate-200`; each value hover-copies with a tooltip naming the destination | dense facts ("BP: 152/96 \| Pulse: 82") |
| `DataRow` | label left, value right, 0.5px `slate-50` divider, flagged values red with an arrow glyph | key/value lists |
| Mini table | 3 or 4 col grid, radius 8 frame, header row 12px 500 on `slate-100`, rows 6 x 8, zebra `slate-50` | lab panel, comparisons |
| Tier box | left rule 3px in tier colour, 1px tinted frame, 4% tint fill, 12px tier label | ranked options (DDX) |
| `CheckboxRow` | 18px custom checkbox, label, 0.5px divider | selectable options |
| Quote / preview | `slate-50`, radius 8, padding 8, small label above, italic body | message preview, narrative |
| `InsightBox` / banner | soft tone fill, radius 6 to 10, bold lead word or icon | one sentence that matters |
| Metric grid (IPD) | 3 columns, gap 6, chips with 9.5px key over 12px 600 value, tap to copy | vitals |
| Note stack (IPD) | nested collapsible mini cards, newest open | multiple notes |

**Threshold colour** (brief §7.4): normal values stay quiet in default ink; only abnormal values get colour (warning amber, critical red). Colour is never the only signal: flagged values carry an arrow glyph.

**Anti-dump rules** (brief §8): show only what is actionable (flagged labs, not normal ones), hide the long history behind a footer link ("View full lab report (+6 normal)"), no pills inside the card, no AI-written summaries presented as data.

## 4. Card families

The catalog has 62 kinds in 7 families, routed by `output.kind` in one `switch`:

| Family | Count | Examples | Body pattern |
|---|---|---|---|
| A. Summary | 7 | patient summary (SBAR), last visit, specialty summaries | narrative quote + `SectionSummaryBar` sections of `InlineDataRow`s |
| B. Data | 10 | lab panel, vital trends (graph or text toggle), lab comparison, med history | table, chart with a view toggle, data rows |
| C. Action | 7 | DDX, protocol meds, investigations, follow-up, advice | selectable rows (checkbox / tier boxes); footer commits the selection |
| D. Analysis | 2 | OCR pathology, full extraction | extracted fields with source evidence |
| E. Utility / safety | 7 | drug interaction, allergy conflict, completeness, translation, guardrail | left-ruled alert block with labelled fields (Severity, Risk, Recommended action) |
| F. Text | 7 | `text_fact`, `text_alert`, `text_list`, quote, comparison | **no shell**: a tinted block or plain list inside the reply |
| G. Operational | 19 | patient list, revenue bar, donut, bulk action, analytics table | lists with row actions, charts, a confirm footer |

Two rules that make it a system, not 62 one-offs:

1. **Text answers do not get a card.** A fact, alert or list renders as a light block in the reply flow. The shell is reserved for structured, actionable data.
2. **Every card goes through one shell and one router.** IPD takes this further: a card is a config object (`{ kind, header: { icon, title, date, badge: { label, tone }, collapsible, defaultCollapsed }, content: Block[], footer: { primary, secondary }, sources }`) and the shell renders it. Adding a card type means writing data, not a component.

## 5. Footer

Two zones in the copilot shell, one in IPD:

- **Actions row** (copilot, being retired): `padding: 2px 12px 10px`, `gap: 4px`, single line, horizontal scroll. Held AI gradient pills ("Generate cascade (2)"). The later brief removes pills from cards entirely.
- **Footer band** (`sidebarLink` slot): `padding: 8px 12px`, 0.5px top hairline, bottom-up tint. Holds either a `SidebarLink` (text link + chevron that nudges 2px on hover) or `FooterCTA`s.

**FooterCTA spec** (`FooterCTA.jsx`): height 36, radius 10, padding x 12, 14px 500, icon gap 4.

| Tone | Look | Meaning |
|---|---|---|
| primary (tertiary) | transparent, blue text, `blue-50/60` hover | navigate ("View full report") |
| secondary | 1px `blue-200` border, white fill, blue text | do something |
| success | 1px green-200 border, green text | confirm ("Confirm & send") |
| danger | 1px red-200 border, red text | cancel or destructive |
| neutral | transparent, grey, disabled | done state ("Sent to 14 recipients" with a check) |

**Rules:**

- 0, 1 or 2 CTAs. Never 3.
- Never a solid primary (brief §3.3, §7.3). Only outline, ghost (tertiary) or tonal. Reason given: too aggressive for a companion panel.
- One CTA: left-aligned, `min-width: 200px`, hugs its label. Two CTAs: `flex: 1` each, filling the width; bordered pairs get a 24px gap, tertiary pairs get a 1px vertical gradient divider (`transparent, #CBD5E1, transparent`, 20px tall).
- After commit the footer swaps to a single disabled neutral CTA with a check icon stating the outcome, and the body swaps to a confirmation block. The card stays in the thread as the receipt.
- IPD: the footer lives inside the collapse zone, so a collapsed card shows only its header.

**Code drift to avoid repeating:** IPD `AgentCardShell.buildFooter` ships `variant="solid" theme="primary"` for the second CTA, which its own brief forbids (replica column C). Copilot `FooterCTA` is 36px tall while `constants.js` `CARD.ctaHeight` says 30; title size is 13 in one shell, 14 in another and 16 in the font contract. Raya should hold one set of numbers in tokens.

## 6. The response pattern: agent text outside, card below

Brief §2: the agent and the card are two layers. The agent speaks (1 to 2 lines, with its mark) **outside** the card; the card below is a self-contained data surface with its own domain header and no agent branding.

Measured layout (`ChatBubble.jsx`):

```
[spark 22px] 6px gap  Agent line, 14/18, slate-700, typewriter ~60 chars/s
             |<- 30px indent (22 icon + 6 gap + 2 optical) ->|
             6px
             [ card, width calc(100% - 30px) ]
             8px
             [ follow-up suggestion pills, same indent ]
             2px
             [ thumbs up / down | completeness donut | Source v ]  same indent
```

- Spark is vertically centred on a one-line reply and top-aligned (1px nudge) once the text wraps; a `ResizeObserver` decides.
- **Phased reveal:** the card waits for the text to finish streaming, then appears after 150ms (80ms when there is no agent text): 400ms ease-out, opacity 0 to 1, translateY 8px to 0, scale 0.98 to 1.
- Agent text is optional: auto-loaded cards (on opening a patient) appear without it; anything the user asked for gets a line of context first.
- Suggestion pills and provenance live **under** the card at the same indent, never inside it.

## 7. Collapse and expand

- Toggle is the 22px chevron tile in the header (copilot) or the whole Tesseract SectionCard header (IPD).
- Collapsed = header only. Body, actions row and footer are unmounted (copilot renders them conditionally; no height animation). Subtitle and badge stay visible, so a collapsed card still tells you its state ("2 flagged").
- Defaults are per card and per acuity (brief §7.5): the lead card is always open and not collapsible; core cards open; conditional cards collapsed unless they trip a threshold; anything the user explicitly asked for opens.
- **Promotion** (brief §5.5): a conditional card that trips a critical or warning threshold auto-expands and moves up to second place, right after the lead card.
- Nested collapse (IPD note stack): newest item open, older ones closed.

## 8. Spacing and size values (one place)

| Token | Copilot | IPD |
|---|---|---|
| Card radius | 14 | 10 |
| Stroke | 1px gradient | 1px gradient |
| Header padding y / x | 11 / 12 | 9 / 10 |
| Header gap | 7 | 8 |
| Icon tile / radius / glyph | 26 / 8 / 15 | 28 / 9 / 16 |
| Title / subtitle | 13 to 14 / 11 to 12 | 12.5 / 10.5 |
| Badge | radius 4, 3 x 6, 12px 600 | radius 6, xs soft |
| Chevron tile | 22, radius 6 | Tesseract default |
| Body padding y / x | 10 / 12 | 0 / 10, bottom 10 |
| Block gap | per card (8 to 10) | 8 |
| Section bar | 30 tall, radius 4 | 10.5px label, radius 5 |
| Footer band padding | 8 / 12 | inside body, margin-top 2 |
| CTA height / radius / text | 36 / 10 / 14px 500 | sm / 10 / 12px 600 |
| Two-CTA gap | 24 (bordered) or divider (tertiary) | 6, space-between |
| Agent indent / icon / gap | 30 / 22 / 6 | n/a |
| Reveal | 150ms delay, 400ms, 8px, 0.98 | n/a |

---

## 9. What Raya keeps, what Raya changes

Raya inputs: Manrope (UI), Geist Mono (numbers, code, kbd), brand green family (primary fill `--primary` `#097028` light / `#0D762F` dark), AI accent from `color/PALETTE.md` direction Jamun (berry). AI values used below, light / dark: `--ai-fg` `#903778` / `#D7B6C9`, `--ai-solid` `#903778` / `#EF88D0`, `--ai-bg-subtle` `#FFF1F8` / `#341D2B`, `--ai-border` `#E7CAD1` / `#633653`. They live in one variable block, so a palette change is a value swap.

### 9.1 Keep (structure)

| # | Keep | Why |
|---|---|---|
| K1 | One shell, three fixed zones: header, body, footer. The body is the only per-type part | The user's ask (feedback 4); kills the "generic card" look by giving every card the same confident frame |
| K2 | Gradient outer stroke via `padding-box` / `border-box` backgrounds, 1px, vertical, strong at top and bottom, near-neutral midpoint | Works with radius, no extra DOM, no animation, one paint |
| K3 | Header order: domain icon tile, title + subtitle, copy, spacer, tag, chevron tile. Title names the object, never the agent | Scannable; agent identity belongs to the line above |
| K4 | Tag inline on the subtitle line when there is a subtitle | Keeps the header one height |
| K5 | Header and footer segregated by tone bands and hairlines, not heavy borders | Calm; frames the body |
| K6 | Config-driven card: `{ kind, header, body: Block[], footer, provenance }` rendered by one shell and one block library | Raya gets a system for generated cards (feedback 7), like the IPD shell |
| K7 | Text answers get no shell | A sentence in a box reads as noise |
| K8 | Agent line outside, card below at a fixed indent; pills and provenance under the card at the same indent | Separates who is speaking from what was produced |
| K9 | Phased reveal: card after text, short delay, opacity + translate + slight scale | Already GPU-only (transform, opacity) |
| K10 | Footer: 0 to 2 CTAs, left-aligned single, equal split pair, decided state collapses to an outcome line | Predictable; the card becomes its own receipt |
| K11 | Collapse = header only; defaults per type; promotion of urgent cards | Long threads stay scannable |
| K12 | Quiet values, coloured exceptions with a glyph; anti-dump (show what needs action, link to the rest) | Same discipline Raya needs for pipeline data |

### 9.2 Change (to fit Raya)

| # | Change | Raya rule |
|---|---|---|
| R1 | **Stroke colour** | Not blue, not the AI gradient. New token `--card-stroke`: vertical gradient from `--ai-border` at the ends to `--border` in the middle, both mode-tuned (light `#E7CAD1` to `#E3DAD5`, dark `#633653` to `#38302C`). Decorative frame, so WCAG 1.4.11 does not require 3:1; the card's interactive parts carry their own contrast. Only cards produced by an agent get it; human-made cards use plain `--border` |
| R2 | **Glass** | No radial sheen, no shadow stack. One `--shadow-xs` at most, and a header band of `--ai-bg-subtle` fading to `--card` over the header height only (PLAN §8.5: AI area never larger than a card header band) |
| R3 | **Icon tile** | 28px, radius 8, fill `--muted`, glyph 16px Iconsax **linear** in `--foreground` (bulk only when selected, house icon rule). No gradient-painted glyphs. The domain icon names the object (deal, person, email, calendar), not AI |
| R4 | **Agent line mark** | No spark-in-gradient and no tally. The line leads with the speaking agent's face (Sachin, Outbound Prospector) at 20px; when Raya herself speaks, `BrandMark` (the green spark logo box) at 20px. That is the only place the spark renders, per PLAN |
| R5 | **Footer CTAs, colour coded by job** (feedback 3) | Commit (Apply, Send, Approve all): **tonal brand**: fill `--brand-soft`, 1px `--brand-line`, text `--brand-fg`, bold 600 (5.82:1 light, 9.84:1 dark). Navigate (Open record, View all 12): **outline neutral**: 1px `--control-line` (4.50:1 light, 6.50:1 dark), text `--foreground`, trailing chevron. Dismiss (Not now, Reject): **ghost**, `--muted-foreground` text (6.54:1 / 8.88:1) with a hover fill. Undo after commit: ghost with an undo glyph, always visible for its window, never a grey afterthought. All CTAs 32px tall, radius 8, Manrope 13/600, min target 32 with a 44px hit area on touch |
| R6 | **Solid primary** | Still never inside a chat card (brief rule kept). PLAN §8.5 says Approve stays `--primary`: satisfied by the tonal brand step, which is primary-family and not AI-coloured. Flag for the lead: PLAN wording should say "primary family (filled or tonal)" |
| R7 | **AI suggestion tags** ("Suggested by Sachin") | Tag = `--ai-bg-subtle` fill, 1px `--ai-border`, `ai-mark` glyph + text in `--ai-fg` (6.39:1 / 8.42:1). Status tags use the `--{tone}-soft` / `-soft-foreground` pairs (all 5.5:1 or better in both modes) with a glyph. A tag is never clickable; anything clickable is a CTA or a link, so the two never look alike |
| R8 | **No pills inside cards, no gradient text** | Follow-up suggestions render under the card as neutral chips with the `ai-mark` (no gradient-clipped text: it fails contrast at its light end) |
| R9 | **Numbers** | Every count, amount, date and percentage in a card body uses Geist Mono, tabular figures |
| R10 | **Copy all** | Becomes a header icon button only on cards with copyable text (email draft, research result, table answer); tooltip names the result ("Copy as table") |
| R11 | **Collapse motion** | Keep header-only collapse, but animate it: body height via a `grid-template-rows: 0fr to 1fr` wrapper is layout, so instead fade and translate the body (opacity, 4px translate, 160ms) and let the height snap; reduced motion: instant |
| R12 | **Provenance** | Citations get their own coding (feedback 6): numbered chips in `--ai-bg-subtle` / `--ai-fg`, Geist Mono, radius 4, that open `AiSourceCard`. They sit inline in agent text and in the card's provenance row, never as grey superscripts |
| R13 | **One set of numbers** | Card radius 12 (PLAN `xl`), header padding 10 / 12, gap 8, body padding 12, block gap 8, footer padding 10 / 12, agent indent = avatar 20 + gap 8 = 28. All from tokens, no per-card overrides (fixes the drift in §5) |
| R14 | **Copy** | Sentence case titles ("Lab results", not "Lab Results"), no em dashes, terse. Tags are one or two words |

### 9.3 Raya card families mapped onto the shell

Every family uses the same header and footer; only the body blocks differ.

| Raya card | Doctor family it borrows from | Header (icon, title, subtitle, tag) | Body blocks | Footer (max 2) | Default |
|---|---|---|---|---|---|
| Field-change proposal | C. Action | edit glyph, record name, "3 fields", tag "Suggested by Sachin" (AI) | diff rows: field label, old value struck in `--muted-foreground`, new value in `--foreground`, source quote with an `--ai-border` left rule | Apply (tonal brand) · Not now (ghost); after: "Updated 3 fields" + Undo | open |
| Email draft | C. Action | sms glyph, subject line, "To Priya at Northstar", tag "Draft" (AI) | email frame: To, subject, body plain text; editable in place | Send (tonal brand) · Edit (outline) | open |
| Approval batch | G. Operational (bulk action) | task glyph, "9 changes to review", tag count | grouped rows with per-row accept / reject icon buttons, select all | Approve all 9 (tonal brand) · Review one by one (outline) | open |
| Record summary | A. Summary | building or user glyph, record name, owner and stage | section bars (Deal, People, Last touch, Risks) with inline data rows | Open record (outline) | open on ask, collapsed when auto |
| Meeting prep brief | A. Summary | calendar glyph, meeting title, time in Geist Mono | sections: Who, Context, Open questions, Talking points; attendees as avatar row | Open meeting (outline) · Copy (ghost) | open |
| List of accounts or people | G. Operational / B. Data | list glyph, "12 accounts", filter in subtitle | rows: avatar or logo, name, one key metric right-aligned in mono, row link; show 5, "+7 more" | View all 12 (outline) · Add to list (ghost) | open |
| Pipeline metric | G. Operational (charts) | chart glyph, metric name, period | big number in mono + delta with arrow glyph and word, sparkline or bar; no AI colour in the chart | Open report (outline) | open |
| Job progress | (new; IPD task list is closest) | agent face as icon, job name, "Step 2 of 4", tag "Working" (state-working) | step list: done steps past tense with check, current step present tense with the working dot, next steps hollow, elapsed time after 10s | Stop (ghost) while running; Open results (outline) when done | open; collapses to one line when done |
| Research result | D. Analysis | search glyph, question asked, "7 sources" | answer paragraphs with citation chips, then a source list (favicon, title, domain) | Save to record (tonal brand) · Copy (ghost) | open |
| Table answer | B. Data | table glyph, question, row count | compact table, mono numbers, header row on `--muted`, 8 rows then "Show all" | Open as list (outline) · Copy as table (ghost) | open |
| Fact, alert, list (text) | F. Text | no shell | inline block in the reply | none | n/a |

### 9.4 Card states the shell must handle

Mapped to the v1 state catalogue (`../03-states.md`), which stays the coverage checklist:

| Card state | v1 state | Shell behaviour |
|---|---|---|
| Arriving | T8 | Header renders first with real title and icon (known from `card.open`); body blocks fill as data lands; no fake skeleton for an unknown type |
| Ready | T11 | Full card |
| Awaiting decision | T9 | Footer commit CTA enabled; card is announced politely; tag "Needs you" |
| Committed | T10 | Body swaps to the outcome, footer to an outcome line with Undo for its window; card stays as the receipt |
| Declined | T10 | Collapses to header with tag "Not applied" and "Bring back" ghost |
| Partial | T12 | Banner block at the top of the body naming what failed; the rest stays usable |
| Error | T13 | Body is a banner with Try again (outline); never an empty card |
| Stopped | T14 | Whatever arrived stays, tag "Stopped" |
| Collapsed | any | Header only, tag still visible |
| Stale | T16 | Subtitle gains "As of 10:42"; Refresh as ghost in the footer |

### 9.5 Open decisions for the lead

1. **Gradient rule.** PLAN §8.5 rule 7 and `PALETTE.md` §6 allow exactly one gradient (the focused composer border). The user explicitly asked for a gradient outer stroke on cards. R1 proposes a second, static, low-chroma use (`--card-stroke`) limited to agent-made cards. Needs a PLAN amendment before build.
2. **Tonal commit vs filled primary.** R5 and R6 keep the brief's "no solid primary in cards" and satisfy PLAN with a tonal brand step. If the lead wants filled green for Send and Approve, it should be limited to the one awaiting-decision card at the bottom of the thread.
3. **Copilot vs IPD radius** (14 vs 10): R13 picks PLAN's 12.
