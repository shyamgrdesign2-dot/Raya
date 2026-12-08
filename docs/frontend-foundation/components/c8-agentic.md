# C8. Agentic and approval components

Status: proposal for review, 7 Dec 2026. Cluster C8 of the component workshop.
Live specimen: `specimens/c8-agentic.html` (`?theme=light|dark`, `?motion=reduce`, theme and motion toggles in the page). Screenshots: `shots/c8-agentic-light.png`, `shots/c8-agentic-dark.png`; after the critic pass `shots/c8-agentic-critic-light.png`, `shots/c8-agentic-critic-dark.png`. The Critic section at the end lists what changed and overrides any older line it contradicts.

This file is the source of truth for the ten components that make Raya an agent product rather than a CRM with a chat box: the Inbox approval row, the change row, the AI value marker, the AI suggestion chip, the decision card, the agent job progress row, agent status, the "Suggested by" provenance tag, the evidence and source card, and the batch approve bar. The chat v2 workflow (`chat/v2/`) adopts the provenance tag, status chip, suggestion chips, change row and evidence card from here; it owns the thread, the turn and the composer.

Inputs read: PLAN §2, §2.1, §4, §8 (8.2, 8.5, 8.6), §9; audit 05, 06 (§4.5 signature interactions), 08 (§5 undo, §7 AI visual language); `color/PALETTE.md` (palette v4.2.1, used for every value here); `chat/v2/02-card-shell-reference.md` (exists) and `chat/v2/08-reference-library.md` §4 and §5; `chat/v2/03-spec.md` does **not** exist yet, so the five card rules from the brief plus `02-card-shell-reference.md` §9 are applied; the source `CardShell.jsx` through that reference; sibling clusters `c1-actions.md` (buttons, transport, countdown ring) and `c6-states.md` (working spark working mark, step list, card shell as C6 uses it); the user's screenshots 1 to 18; route shots (`agents_jobs-1440`, `extra-notifications_drawer-1440`); and `src/` (read only).

---

## 0. Decisions in one screen

1. **One approval grammar, three densities.** The same decision (old value, new value, the buyer's words, A / E / R) renders as an Inbox row (dense, keyboard queue), a change row inside a card (body block), and an evidence popover (one value, anywhere). Today it is four unrelated designs (`ReviewTable.jsx`, `Suggestion.jsx`, `ApprovalCard.jsx`, the chat card in images 14 to 17).
2. **Emphasis follows the cursor.** At rest, every row's Approve is a quiet outline button. The row under the keyboard cursor or the pointer turns its Approve tonal green. The queue reads calm, and the next action is always the one that is lit. Linear triage does this with a highlight; Raya does it on the control itself.
3. **Decided rows become receipts, then leave.** Approve fades the row content up 4px and lifts a one-line receipt in its place ("Close date set to Jan 7, 2027", Undo) for 600ms, then the row collapses and focus lands on the next row. The batch bar takes over the Undo window (8s countdown ring, pauses on hover).
4. **AI-ness is a frame, never a fill.** AI-proposed cards get the soft `--ai-stroke` and a header band of `--ai-gradient-fill` that fades out by the bottom of the header. New values sit in a quiet `--ai-bg-subtle` pill. Once a person decides, the stroke and band crossfade to neutral (opacity 200ms) and the provenance tag settles to "Approved by you". Gradient means "made by Raya, not yet yours".
5. **Fix first.** When nothing can run (Gmail not connected), the decision card's stroke becomes the Needs you state stroke, a banner names what is missing, and the commit slot morphs into the fix ("Connect Gmail"). The user never meets a disabled Approve with a grey hint under it.
6. **State is a glyph plus a word, and only Working is the AI hue.** Working uses C1's 6px `--ai-solid` dot (critic: the 12px working spark read as a pause glyph); Paused two bars; Needs you an info disc; Failed a close disc; Done a tick disc; Queued a clock. Needs you and Failed are the only tinted chips.
7. **Inside a card, never a solid primary.** Commit is tonal brand green, navigate is outline, dismiss is ghost. The Inbox's batch bar is the view's one solid primary (P2), because it is not a card.
8. **Keys everywhere, visible everywhere.** `J` `K` `A` `E` `R` `X` `⌘↵` `⌘Z` `Esc` in the review scope, shown in a key strip under the Inbox tabs, in every tooltip and in `aria-keyshortcuts`.

---

## 1. Shared rules for the cluster

### 1.1 Tokens

Use [palette v4.2.1](../color/palette.css) and the [shared workshop aliases](specimens/shared/raya-system.css).

| Token | Use |
|---|---|
| `--ai-fg`, `--ai-solid`, `--ai-bg-subtle` | Agent state, generated values, references and evidence. |
| `--ai-ring`, `--ai-gradient` | AI focus and faded AI card stroke. |
| `--card`, `--border`, `--warning-border`, `--destructive-border` | Plain card surfaces, dividers and semantic strokes. |
| `--brand-soft`, `--brand-fg` | Compact tonal commit. |
| `--state-working`, `--state-needs-you`, `--state-done`, `--state-paused`, `--state-failed` | Status glyphs and progress. |
| `--accent`, `--muted`, `--changed`, `--track` | Row states, changed data and progress track. |

### 1.2 Geometry (4px grid)

| Part | Value |
|---|---|
| Card | radius 12, 1px stroke, no shadow at rest; header min 52 (padding 10 8 10 12, gap 8), body padding 12 (flush for row lists), footer min 48 (padding 0 8 0 12) |
| Domain tile | 28, radius 8, `--secondary` with a `--border-soft` inset, Iconsax linear 16 in `--foreground` (neutral on AI cards too; see open question 2) |
| Rows | approval row min 64, padding 12, columns 16 / 1fr / auto, gap 12; change row min 40, columns 16 / 104 / 1fr / auto; job row min 60, columns 32 / 1fr / 112 / 96 / 92 / 24 |
| Pills and tags | status chip 22 pill; provenance tag 20, radius 6; new-value pill 24, radius 6; value chip 28, radius 8; prompt chip 32 pill; cite chip 16, radius 4 |
| Buttons | sm 28 in cards and rows (radius 8, Manrope 13/600, 14px icons); md 32 in the batch bar; icon buttons 24 in rows, 22 inside chips |
| Popovers | evidence card 320, agent card 280, radius 12, `--shadow-md`, footer zone 44 |

### 1.3 Motion

Only `transform` and `opacity` move. Colour changes on hover and state (100 to 150ms) are not motion. Tokens from PLAN 4.6 and C6.

| Event | Property | Distance / scale | Duration | Easing | Reduced motion |
|---|---|---|---|---|---|
| Any label or glyph swap (the C1 stack: all states share one grid cell, so nothing shifts) | out: opacity, Y -5 or scale .6; in: opacity, from Y +5 or scale .6 | 5px / .6 | out 100, in 150 opacity + 200 transform, 40ms stagger | exit, enter | opacity only, 150 |
| Tick, check, play, Accept glyph arrival | scale | .6 to 1 | 300 | spring (2.8% overshoot) | fade 150 |
| Button press | scale | .98 (icon .94) | 100 in, 150 spring release | standard, spring | none |
| Keyboard cursor bar (row) | scaleY | 0 to 1 | 150 | enter | instant |
| Decided row: content out | opacity, Y | 0, -4px | 100, 150 | exit | opacity |
| Decided row: receipt in | opacity, Y | +4px to 0 | 150, 200, delay 60 | enter | opacity |
| Decided row leaves the queue (after 600ms hold) | `grid-template-rows` 1fr to 0fr (PLAN 9.2 allows it for list insert and remove) | | 200 | standard | instant |
| Card stroke and header band settle | opacity of the AI layer | 1 to 0 | 200 | standard | instant |
| State stroke in (needs, error) | opacity of the state layer | 0 to 1 | 200 | standard | instant |
| Banner reveal | `grid-template-rows` 0fr to 1fr + content opacity | | 200 (+60 delay on opacity) | standard | instant |
| Old value strike retract (field excluded) | scaleX | 1 to 0, origin right | 200 | standard | instant |
| Just changed | opacity of a `--changed` layer | 1 hold 800, fade to 0 | 2000 total | standard | same (opacity) |
| Popover open / close | opacity, scale, Y | .97, 4px from the anchor side | 150 in, 100 out | enter, exit | opacity |
| Progress fill | scaleX | to value | 300 | standard | instant |
| Countdown ring | rotate two half discs | to remaining | 100 per tick, linear | linear | steps once per second |
| Working | 6px dot opacity pulse (C1); running step node core scale .6 to 1 + opacity (C6); one loop per row: the chip dot holds still while the step list is open | | 1600 / 1200 loop | ease-in-out / breath | still |
| Prompt chip mark twinkle (hover) | rotate, scale | 18deg, 1.12 | 300 | spring | none |
| Count change in the batch bar | Y roll | 8px | 150 | enter | instant |

Infinite motion budget: the working spark slot (one per row or card) and the spinner. Nothing else loops. No shimmer anywhere (H1).

### 1.4 Card grammar (applied to every card here)

1. **Shell.** 1px outer stroke: `--ai-stroke` for AI-authored or AI-proposed, `--border` for plain data, `--stroke-needs` or `--stroke-error` plus a 3px halo for needs-you or error. Each stroke is its own pseudo layer, so state changes crossfade and never shift layout.
2. **Header zone.** A 32 to 36px solid-glyph tonal tile, title (14/20 600) with one quiet subtitle (12/16 500, numbers in Geist Mono), then on the right: the status chip, overflow (`more`), collapse tile (`arrow-up-2`, rotates 180deg in 150ms). AI cards get the gradient band, masked to fade by the header's bottom edge.
3. **Body** from the block kit only: change rows (field diff), key-value, record list, email draft, mini table, evidence quote, banner (empty or partial), step list.
4. **Footer zone.** `--footer` surface, 1px `--border-soft` top. Left: state or meta ("3 emails · from ben@raya.ai", "Applied 2 fields", countdown). Right: at most 2 CTAs, tonal, outline or ghost.
5. **Agent text outside and above.** 20px face plus one or two lines at 14/22; the card sits at a 28px indent; prompt chips under it at the same indent.

Non-chat cards (the Inbox group card, the jobs list, the record details card) use the same radius, header and footer rhythm.

---

## 2. Inbox approval row (`ApprovalItem`)

### 2.1 Current Raya

| Problem | Where |
|---|---|
| Reject and Approve are identical outlined buttons under every change, so 13 rows show 26 equal buttons and the eye has nowhere to land | `ReviewTable.jsx:45-46`, image 7, audit 05 table row for `7.png` |
| "Approve all 10 changes" is a solid green slab at the top and "Approve all 3" an outline in the group header: two competing primaries in one sheet | `ReviewTable.jsx:108`, `:114`, image 7 |
| No keyboard path through the queue: no J/K, no A/R, no active row | audit 06 §2 item 6; image 7 |
| Decision has no visible outcome in the row: it disappears and a toast says "Close date updated." 60 characters away | `Suggestion.jsx:54` (`notify`), `ReviewTable.jsx:20` |
| The edit pencil is a 32px native-titled icon after the value, on every row, at full weight | `ReviewTable.jsx:32` |
| The quote is a button with `title="Show all"`; source line is plain 12px text with no way into the email | `ReviewTable.jsx:36-37` |
| Conflict state is a warning paragraph plus two full-width labelled buttons with different copy than the chat card ("Approve over my edit" vs "Keep mine") | `ReviewTable.jsx:41-43`, `Suggestion.jsx:91-93` |
| `ApprovalCard` stacks Approve and Not now full width, a second, different approval pattern | `ApprovalCard.jsx:30-35` |
| Dark mode: the old "Approve" renders as a white slab | audit 05 §1 item 3 |

### 2.2 Benchmark

| Product | What it does well | Detail worth taking | Source |
|---|---|---|---|
| Linear triage | One key per verdict, no confirm | Accept `1`, Decline `2`, Duplicate `3`, Snooze `H`; Decline sets Canceled and offers an optional comment; snoozed items leave the queue until a time or new activity | [Linear docs, Triage](https://linear.app/docs/triage) |
| GitHub suggested changes | The suggestion is a diff you commit as is, or batch | "Commit suggestion" per suggestion, "Add suggestion to batch" then one commit; every suggester becomes a co-author, so provenance survives the decision | [GitHub docs, incorporating feedback](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request) |
| Google Docs suggestion mode | Inline diff in a colour, deletions struck; Accept and Reject live in the comment card | Tools > Review suggested edits previews the document with or without changes before Accept all | [Google Docs help](https://support.google.com/docs/answer/6033474) |
| Raycast AI extensions | Approval as a pause with three keys | Allow `↵`, Always allow `⌘↵`, Deny `Esc`; "Show command" reveals the exact change | [Raycast manual](https://manual.raycast.com/ai/ai-extensions) |
| Attio suggestions | Current and proposed value per attribute, deselect what you do not want | A suggestion can say "This suggestion was updated" (See changes) or "This suggestion was withdrawn" | [Attio help, review suggestions](https://attio.com/help/reference/attio-ai/suggestions/review-and-act-on-suggestions.md) |
| Vercel AI Elements Confirmation | Request and receipt are one component | Approve and Reject are replaced in place by the outcome with an icon and a short message | [AI Elements, Confirmation](https://elements.ai-sdk.dev/components/confirmation) |

### 2.3 Raya target

**Anatomy** (row min 64, padding 12, columns 16 / 1fr / auto, gap 12):

```
[ ] Close date                                            x   pencil   [ v Approve ]
    Dec 24, 2026 -> [Jan 7, 2027]
    | "Procurement needs until 7 Jan."
    | (MR) Maya Reeves · Email · 14h
```

- Checkbox 16, hidden until hover, keyboard cursor, focus or selection mode (fade 100ms); always visible under `hover: none`. Aligned to the diff line (top 22).
- Field label 12/16 500 `--muted-foreground`.
- Diff line 24 tall: old value 13/20 `--muted-foreground` struck with a 1px pseudo line at 54% (so it can animate); `arrow-right` linear 14 `--foreground-subtle`; new value in a 24px pill, radius 6, `--ai-bg-subtle` fill, 1px inset `--ai-border`, 13/20 600 `--foreground`. Money and counts in Geist Mono.
- Evidence: 2px `--ai-border` left rule, 10px inset; the quote is a button (13/18 `--secondary-foreground`, one line, ellipsis) that opens the evidence card; meta 12/16: face 14, name, kind, age in mono.
- Actions, top-aligned to the diff line (margin 14): Reject (`close` linear 14, icon button 24), Edit (`edit-2` linear 14), Approve (sm 28 with `tick` linear 14). Secondary icons rest in `--foreground-subtle` and lift to `--muted-foreground` on row hover.

**States** (all rendered in specimen section 01; the scene runs them):

| State | Look | Icon | Transition in |
|---|---|---|---|
| Default | Plain row; Approve is outline (`--card`, `--border-strong`) | `tick` linear 14 | |
| Hover | `--row-hover`; checkbox fades in; Approve turns tonal | same | instant fill (rows never animate hover, PLAN 9.2); Approve colour 100ms |
| Active (keyboard cursor, J/K) | `--row-active`, 2px `--foreground` bar at the left edge, Approve tonal | same | bar scaleY 0 to 1, 150ms enter |
| Focus-visible | 2px inset `--ring` around the row | | none (focus rings never animate) |
| Selected (X) | checkbox checked (`tick` bold 12 springs in), `--row-active` | | 300ms spring on the tick |
| Pressed Approve | tonal press fill, scale .98 | | 100ms |
| Applying (over 300ms only) | spinner 14 takes the icon slot, label stays, width locked | `tick` to spinner | scale swap, 150 / 200ms |
| Approved (600ms hold) | content fades up 4px, receipt rises: `tick-circle` bulk 16 in `--success-solid` + "Close date set to **Jan 7, 2027**" + ghost Undo `⌘Z` | `tick-circle` bulk | receipt 150 / 200ms enter, tick 300ms spring; then the row collapses 200ms and focus moves to the next row |
| Rejected | receipt: `close-circle` linear 16 `--foreground-subtle` + "Kept **Dec 24, 2026**" + Bring back | `close-circle` | same |
| Editing (E) | new value becomes an input (28, radius 8, 2px `--ai-ring` outline: the one AI-owned focus); hint line `↵` save, `Esc` back to Raya's value; actions swap to Cancel and Save | `edit-2` | input pops from scale .97, 150ms |
| Conflict | warning note "You changed this to **Jan 2, 2027** 2h ago, after Raya read it."; actions Keep mine (outline), Use Raya's (tonal); excluded from Approve all | `danger` linear 14 | note shows at once |
| Apply failed | row tinted `--destructive-soft` (live: 2000ms flash), note "Couldn't update. Salesforce did not answer.", Retry (outline, `refresh`) | `danger`, `refresh` | tint layer opacity |
| View only | Approve disabled with `lock` icon and reason tooltip "View only. Ask Ben to approve."; still focusable (`aria-disabled`) | `lock` linear 14 | |
| No source | evidence replaced by "No source. Raya inferred this from the last meeting date." with `info` linear 14 | `info` | |
| Withdrawn | diff and quote at 55%, pill loses its tint, note "Raya withdrew this. Maya corrected the date in a later email.", Dismiss | `info` | |

**Keyboard** (review scope; never in text fields, never on key repeat): `J` / `K` or arrows move the cursor (roving `tabindex`, focus follows); `A` approve (the button visibly presses for 110ms so the key has a visible effect); `E` edit (`↵` save, `Esc` back to the proposal, not to the old value); `R` reject; `X` select; `Enter` on a row opens the evidence card; `⌘↵` approves the selection or all; `⌘Z` undoes the last decision within the Undo window, then the global stack (PLAN 9.6); `Esc` closes the popover, then clears the selection.

**ARIA.** The list is `role="list"`, rows `role="listitem"` with `aria-label="Close date: Dec 24, 2026 to Jan 7, 2027"`; action buttons carry `aria-keyshortcuts`; decisions announce once through the polite region ("Close date approved. 4 waiting."). Hidden states in every stack are `aria-hidden`.

**Copy.** Field label as the row title; receipt is a past-tense fact naming the value; no "Success". Buttons: Approve, Reject (tooltip), Edit (tooltip), Keep mine, Use Raya's, Retry, Bring back, Dismiss.

**Better than the benchmarks.** Linear's keys plus Attio's current-vs-proposed plus AI Elements' in-place receipt, in one 64px row. The emphasis-follows-cursor rule (only the active row's Approve is green) is something none of them do, and it is what makes a 13-item queue read calm instead of a wall of buttons.

---

## 3. Change row (`ChangeRow`, body block)

### 3.1 Current Raya

| Problem | Where |
|---|---|
| Chat card diff (images 14, 15, 17): checkboxes are grey squares that look disabled, values in Geist Mono even for dates and stage names, the old amount shown struck next to a struck new amount (`$120,000 ▸ $140,000` both struck in image 17) so it reads as "neither" | chat prototype, images 14, 15, 17 |
| The `Suggestion` card uses the brand `spark` as its icon, so AI reads as Raya's logo | `Suggestion.jsx:75` |
| Three buttons Skip, Edit, Approve with Approve solid primary inside a card | `Suggestion.jsx:95-97` |
| Quote is a `<blockquote>` with no citation link; source line "Meeting from Maya · 2d" is grey text | `Suggestion.jsx:87-89`, `:64` |

### 3.2 Benchmark

| Product | Detail | Source |
|---|---|---|
| GitHub suggested changes | Red and green diff lines inside a review comment; per-suggestion commit or batch | [GitHub docs](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request) |
| Cursor agent review | Per-file and per-hunk Keep and Undo; when global Keep all was removed, users complained they could not trust changes applied before confirmation | [Cursor review docs](https://docs.grok.com/build/agents-window/learn/reviewing-testing), `chat/v2/08-reference-library.md` 5.4 |
| Attio record update suggestions | Each attribute shows current and proposed; deselect attributes you do not want; edit the proposed value | [Attio help](https://attio.com/help/reference/attio-ai/suggestions/review-and-act-on-suggestions.md) |
| Google Docs | Deletions struck, insertions in colour; accept per change | [Google Docs help](https://support.google.com/docs/answer/6033474) |
| Perplexity, AI Elements inline citation | Numbered citation chips that open the source | `chat/v2/refs/06-citations/` |

### 3.3 Raya target

**Anatomy** (min 40, padding 6 12, columns 16 / 104 / 1fr / auto, gap 10): include checkbox (custom 16, 1px `--control-line` at 4.50 / 6.50, checked `--primary` with `tick` bold); field label 13/20 500 `--muted-foreground`; diff (same parts as 2.3); trailing citation chip (`1`, Geist Mono 11/16, 16 tall, radius 4, `--ai-bg-subtle`, `--ai-fg`) and an `edit-2` icon button 22 that fades in on row hover or focus. The evidence quote sits once under the rows (left rule `--ai-border`, quote 13/18, citation chip, meta with face 14), not per row, because one email usually backs several fields.

| State | Look | Icon and motion |
|---|---|---|
| Proposed | checked, old struck, new in the AI pill | |
| Hover | `--row-hover`, edit icon fades in (100ms) | `edit-2` linear 14 |
| Excluded (unchecked) | strike retracts so the old value reads as kept (scaleX 1 to 0 from the right, 200ms), old value returns to `--foreground`, new pill drops its tint to 45%, a "Keep" word appears | the strike is the icon here |
| Applied | checkbox becomes `tick-circle` bold 14 `--success-solid` (spring), old value and arrow fade and slide 4px left, the pill loses its tint, `--changed` layer holds 800ms then fades 1200ms | spring 300ms |
| Empty to value | old shows "Empty" in `--foreground-subtle`, no strike | |
| No source | "No source. Raya inferred this from {field}." in place of the quote | `info` linear 14 |

Footer of the card that hosts change rows: left "**2** fields" (mono count, updates as fields are toggled: "1 of 2 fields"); right one tonal "Apply 2" whose count tracks the checkboxes (disabled at 0). After apply: left `tick-circle` bulk + "Applied 2 fields" + countdown ring 14 + mono seconds (8s, holds on hover or keyboard focus), right ghost Undo `⌘Z`; at 0 the left reads "Applied 2 fields 14:35" and the right becomes outline Open record. The stroke settles to neutral, the chip rolls Needs you to Applied, the tag settles to Approved by you, excluded rows lock at 45%.

**Keyboard.** Rows are in the card's roving group: `↑` `↓`, `Space` toggles include, `E` edits, `Enter` on the citation opens the evidence card.

**Better.** GitHub and Cursor show what changes; Raya also shows what stays (the strike retracts) and why (one shared quote with numbered citations), and the Apply count is always the true number of fields.

---

## 4. AI value marker (`AiValue`)

### 4.1 Current Raya

| Problem | Where |
|---|---|
| Provenance mark uses the brand `spark` for "Set by Raya" and "Raya answer", and a `lock` for "Pinned": the same glyph means Raya's logo, AI value and AI answer | `RecordViews.jsx:534` (`MARK`) |
| The mark is a 32px button in every provenance cell, so a table of Raya-set values is a column of sparkles | `grid.css:75-77`, `RecordTable.jsx:161` |
| There is no "proposed" state on a field: a pending suggestion is only visible in the drawer | `Suggestion.jsx` (no field state), PLAN 8.5 A1 missing |
| "Set by Raya, approved by you" is the only state; auto-applied unreviewed values look like confirmed ones | `RecordViews.jsx:535` (`TIP`) |

### 4.2 Benchmark

| Product | Detail | Source |
|---|---|---|
| IBM Carbon for AI | AI-made content carries an AI label that opens an explanation; when a person edits it, the component drops to the default style and offers "Revert to AI" | [Carbon for AI](https://carbondesignsystem.com/guidelines/carbon-for-ai/) |
| Grammarly | Category is told by underline colour; hover opens a card; accepting removes the underline | [Grammarly blog, grouped suggestions](https://www.grammarly.com/blog/product/grouped-writing-suggestions/) |
| Attio | A sparkle with the open-suggestion count sits next to the record name in tables | [Attio help](https://attio.com/help/reference/attio-ai/suggestions/review-and-act-on-suggestions.md) |
| Google Docs | Suggested text is coloured until accepted; accepted text is plain | [Google Docs help](https://support.google.com/docs/answer/6033474) |

### 4.3 Raya target

Four value states (PLAN 8.5, audit 08 §7.4), told apart by **shape and word**, never by hue alone:

| State | Field (property list) | Table cell | Icon | Leaves the state by |
|---|---|---|---|---|
| S0 human | plain 13/20 | plain | none | |
| S1 pending | current value plain, value chip under it (section 5) | 6px `--ai-solid` dot top right with a 2px card knockout; `aria-label` "Suggestion waiting" | `magic-star` in the chip | Accept, Edit, Reject (chip or evidence card) |
| S2 auto-applied, unreviewed | value + 1px dotted underline in `--ai-solid` (radial dots, 4px pitch, 2px below the baseline) + `magic-star` linear 12 in `--ai-fg`; "Applied by Raya" tag beside it on records | same underline in the cell | `magic-star` linear 12 | "Looks right" (to S3) or Undo (to the old value) from the evidence card; editing the field |
| S3 accepted | plain; hover or focus after 300ms: tooltip "Raya suggested. You approved Dec 3." | plain | none at rest | |
| S3 edited | plain; tooltip "You edited Raya's suggestion Dec 4." | plain | none at rest | |

Transitions: S1 to S3 (accept): the chip leaves (opacity to 0, 4px up, scale .97, 150ms), the value rolls to the new value (label swap Y 5px, 200ms enter), `--changed` holds 800ms then fades. S2 to S3: the underline layer and the mark fade (opacity 200ms; mark scale .6, 300ms spring), then the changed tint. S2 to undo: the value rolls back to the old value, tint. The cell dot leaves with opacity and scale .4, 150ms.

Hover on S1 or S2 opens the evidence card after 300ms; `Enter` on a focused cell or value opens it at once; touch taps the mark.

**ARIA.** S2 and S3 values are focusable (`tabindex=0`) with the provenance in the accessible description; the dot has an accessible name on its cell.

**Better.** Carbon marks the container; Grammarly marks with colour only. Raya marks the value itself with a shape (dot, dotted line, nothing) plus a word on hover, so a table stays readable and colour-blind users lose nothing.

---

## 5. AI suggestion chip (`AiSuggestion`)

### 5.1 Current Raya

| Problem | Where |
|---|---|
| "6 suggestions" and "Review 13 changes" put the sparkle on neutral buttons as decoration | images 6, 8, 9, 13; audit 06 §3 |
| Chat follow-ups ("Draft a note to Maya", "Show the deal") are plain grey pills with no AI cue and no pressed state | image 14 |
| A1 (suggested value under a field) does not exist | PLAN 8.5 A1 |

### 5.2 Benchmark

| Product | Detail | Source |
|---|---|---|
| Notion AI suggested edits | Nothing changes until accepted; edits are reviewed one by one in order | [Notion developers, comments and suggestions](https://developers.notion.com/guides/mcp/tools-comments), [Notion 2.43](https://www.notion.com/releases/2024-07-29) |
| Grammarly | One card per suggestion: the replacement in bold, accept on click, dismiss with the trash glyph; accepting several at once | [Grammarly engineering, accepting multiple suggestions](https://www.grammarly.com/blog/engineering/accepting-multiple-suggestions) |
| Linear Triage Intelligence | Suggested assignee and labels next to the property they would fill | [Linear docs, Triage](https://linear.app/docs/triage) |
| ChatGPT and Claude follow-up chips | Prompt chips under the answer; a click sends the words as the next turn | observed |

### 5.3 Raya target

**Value chip** (28, radius 8, padding 0 3 0 8, gap 6): `--ai-gradient-fill` with 1px inset `--ai-border`; `magic-star` linear 14 in `--ai-solid`; "Suggested" 12/16 600 `--ai-fg`; value 13/20 600 `--foreground` (mono for money); a 1px divider; Accept icon button 22 (`tick`, `--brand-fg`, hover `--brand-soft-hover`) and Reject 22 (`close`, `--ai-fg`, hover an `--ai-solid` 13% wash). The decision buttons stay green and neutral; only the label is AI.

| State | Look | Motion |
|---|---|---|
| Default | as above | |
| Accept hover | Accept pad `--brand-soft-hover` | 100ms colour |
| Pressed | icon button scale .94 | 100ms |
| Focus-visible | 2px `--ring` on the focused icon button | |
| Low confidence | adds "Low" in `--warning-soft-fg` 600; never auto-applies | |
| Preparing | 6px `--ai-solid` working dot + "Checking 12 emails"; no buttons | dot pulse 1600ms |
| Disabled | whole chip 50% with `aria-disabled` on the chip and its buttons, reason tooltip "View only. Ask Ben to approve." | |
| Leaving (after Accept or Reject) | opacity to 0, 4px up, scale .97 | 150ms exit; the field value swaps underneath (section 4) |

**Prompt chip** (32 pill, padding 0 12 0 10): `--card` fill, 1px `--border-strong`, label 13/20 600 `--foreground`, `magic-star` 14 `--ai-solid`. Hover: fill `--ai-bg-subtle`, edge `--ai-border`, the mark twinkles (rotate 18deg, scale 1.12, 300ms spring). Press: scale .98. Asked: mark morphs to a spinner (scale swap) while Raya starts, then to `tick` for 1.4s, then back; the chip holds `aria-pressed="true"`; sibling chips dim to 40% so the choice is clear. Disabled while Raya is still working (tooltip "Raya is still working").

**Keyboard.** `A` and `R` act on the chip under focus; `Tab` moves between chips; chips are a toolbar with arrow keys inside a row of prompts.

**Copy.** "Suggested" + value; prompt chips are the user's next words, verb first, at most 4 words.

**Better.** Grammarly's card floats over the text; Raya's chip sits in the field's own slot, keeps the current value visible above it, and leaves without moving the layout.

---

## 6. Decision card with fix-first primary (`InlineDecisionCard`)

### 6.1 Current Raya

| Problem | Where |
|---|---|
| Solid primary "Approve" inside a card; when sending is blocked it is simply disabled and a small grey hint sits under it ("Connect email and calendar to approve") | `OutboundRun.jsx:274`, `:278` |
| The held reason is a `dt`/`dd` row in the middle of the email ("Held: ...") | `OutboundRun.jsx:247` |
| The state is an icon-only "spill" with a native `title` | `OutboundRun.jsx:237` |
| The Agents grid card shows a black "Approve" pill on the agent card (two primaries on the page) | image 1, image 5 |
| After approve the card says "Approved" on a disabled solid button; there is no send window, so a send cannot be stopped | `OutboundRun.jsx:274-276`; audit 08 §5.4 |

### 6.2 Benchmark

| Product | Detail | Source |
|---|---|---|
| Claude tool approval and Claude Code permissions | The request names the exact action; choices are Allow once, Always allow, Deny; Claude Code numbers them 1, 2, 3 | observed |
| Raycast AI extensions | Pause in the stream, Allow `↵`, Always allow `⌘↵`, Deny `Esc`, "Show command" | [Raycast manual](https://manual.raycast.com/ai/ai-extensions) |
| Attio email draft suggestion | Edit before acting; Discard, Save draft, Send email; if a rule needs more attributes the suggestion asks for them first | [Attio help](https://attio.com/help/reference/attio-ai/suggestions/review-and-act-on-suggestions.md) |
| Gmail Undo send | A short window after Send with Undo | observed |
| Rox | Agents queue critical actions for human review; they collaborate, they do not decide | [Rox docs](https://docs.rox.com/development/engineering/docs/agent-swarm-tm-layer/human-agent-interaction) |
| Vercel AI Elements Confirmation | Approval requested, then accepted or rejected content replaces the actions in place | [AI Elements](https://elements.ai-sdk.dev/components/confirmation) |

### 6.3 Raya target

**Anatomy (card, 480 max).** Agent line above: Sachin's face 20 and "I drafted 3 first emails for NY AI Startup CTOs. Each opens with something they did this month." Header: tile `sms`, title "Send 3 emails", subtitle "NY AI Startup CTOs"; right: provenance tag (face + "Sachin"), status chip, `more`, collapse. Body: (banner when needed), email draft block (key-value To and Subject, 3-line body with the personalised sentence underlined in `--ai-border`), pager `‹ 1 of 3 ›` and "3 signals used". Footer: left meta, right at most 2 CTAs. Prompt chips under the card.

| State | Stroke | Chip | Banner | Footer left | Footer right |
|---|---|---|---|---|---|
| Awaiting decision | `--ai-stroke` + band | Needs you | none | "**3** emails · from ben@raya.ai" | Edit (outline, `edit-2`), **Approve 3** (tonal, `tick`) |
| Fix first (nothing can send) | `--stroke-needs` + halo | Needs you | warn: "Gmail is not connected. Nothing can send." / "Connect it and all 3 go out from ben@raya.ai." | "**0 of 3** can send" | Edit, **Connect Gmail** (tonal, `link-21`) |
| Fixing | needs | Needs you | warn | same | both disabled; "Connecting" with spinner in the icon slot |
| Partly held | needs | Needs you | warn: "1 of 3 held. No verified email for Leo Brandt." | "**2 of 3** send" | Review held (outline), **Approve 2** (tonal) |
| Sending window (10s) | settles to `--border`; tag settles to Approved by you | Sending (`timer` linear 12, still: the ring is the one moving indicator) | none | countdown ring 14 + "**Sending 3 emails**" + `10s` mono | Undo (ghost, `undo`, `⌘Z`) |
| Sent (receipt) | neutral; card stays open (never auto-collapses, it is the receipt) | Sent (`tick-circle` bold) | draft rows out (0fr), record list in: one row per recipient (initials 20, name, company, `tick` 12 + mono time) | `tick-circle` bulk + "**Sent 3 emails** 16:21" | Open thread (outline) |
| Send failed | `--stroke-error` + halo | Failed | err: "Gmail rejected 1 email. Priya's mailbox is full." / "2 of 3 sent at 16:21." | "**2** sent, **1** failed" | Edit, **Retry 1** (tonal, `refresh`) |
| Declined | neutral, collapsed to header | Not sent (`stop`) | | "Declined. Nothing was sent." | Bring back (ghost) |

**The fix-first morph** (try the Scenario toggle in the scene): the AI stroke crossfades to the needs stroke (200ms), the banner reveals (rows 0fr to 1fr 200ms, content fades in after 60ms), the left meta and the commit CTA swap through the label stack ("Approve 3" up and out, "Connect Gmail" up and in, icons scale-swap `tick` to `link-21`). The commit slot never moves; it changes job. Connected: the same path in reverse, and the announcement "Gmail connected. All 3 can send."

**Send window.** Approve starts a 10s window (audit 08 §5.4): the ring depletes through two rotating half discs (transform only), seconds tick in mono, hovering or focusing the card pauses both, Undo returns the card to its previous state with edits intact. Reduced motion steps the ring once per second.

**Keyboard.** `A` commit (the tonal CTA), `E` edit, `←` `→` page emails, `⌘Z` undo send, `Esc` collapse when focus is in the card.

**ARIA.** Card is a `section` named by its title; the chip is `role="status"`; the banner text is part of the card description so a screen reader hears the fix before the button.

**Better.** Every benchmark shows a disabled Approve or an error after the fact. Raya turns the blocked decision into the fix itself, in the same slot, and gives a real undo window for the one irreversible action.

---

## 7. Agent job progress row (`JobRow`)

### 7.1 Current Raya

| Problem | Where |
|---|---|
| The State column is a dot with no word (P7 violation): a filled amber dot and a hollow ring | `Agents.jsx:508` (`StateDot`), `Face.jsx:163-165`, route shot `agents_jobs-1440` |
| "Run now", "Pause", "Resume" are three conditionally rendered buttons; widths jump and icons pop | `Loop.jsx:92-94` (C1 §10.1) |
| Home's "From your team" rows show a count on the right with no state or control | image 6 |
| Working is a spinning Raya mark plus an orbit ring | `agent-state.css:10-11`, `AgentState.jsx:53-62` |

### 7.2 Benchmark

| Product | Detail | Source |
|---|---|---|
| Linear agent sessions | Lifecycle states pending, active, awaitingInput, error, complete, stale, tracked from the last activity; an agent must acknowledge within 10s or it is marked unresponsive | [Linear developers, agent interaction](https://linear.app/developers/agent-interaction) |
| Codex app and Cursor agents | Task rows with a live timer, plan checklist, "ready for review", failed with logs | `chat/v2/01-reference.md` |
| GitHub Actions | Row per run: status glyph, name, step, duration; re-run on failure | observed |
| Perplexity deep research | Steps listed with counts as they land | `chat/v2/refs/02-steps/` |

### 7.3 Raya target

**Anatomy** (min 60, columns 32 / 1fr / 112 / 96 / 92 / 24, gap 12): agent face 32 with a 14px state badge (card-coloured knockout) at bottom right; name 14/20 600 as a button that expands the step list (chevron `arrow-down` linear 12, rotates); line 2 12/16: role · current step in present tense (state-coloured) · elapsed in mono; progress: 4px bar on `--track` with `scaleX` fill + mono count "17/40"; status chip; control slot (fixed 92, right-aligned); `more` 24.

| State | Badge and chip glyph | Step line | Bar fill | Control slot |
|---|---|---|---|---|
| Working | 6px `--ai-solid` dot (still in the badge; the chip dot pulses) | `--ai-fg`, "Reading their recent posts" | `--state-working` | Pause (outline sm 28, `pause` bold 12 + "Pause") |
| Paused | `pause` bold 10 | "Paused at drafting" | `--state-paused` | the same button: Resume (tonal, `play` bold 12 + "Resume") |
| Needs you | `info-circle` bold 12 | `--warning-soft-fg`, "3 drafts wait for you" | `--state-needs-you` | Review 3 (tonal) |
| Failed | `close-circle` bold 12 | `--destructive-soft-fg`, "Gmail did not answer at step 2" | `--state-failed` | Retry (outline, `refresh`) |
| Done | `tick-circle` bold 12 | result: "4 deals at risk, $2.3M" · `4.3s` | `--state-done`, full | Open (ghost) |
| Queued | `clock` linear 12 | "Starts at 09:00" | none | Cancel (ghost) |

Transitions: the step label rolls (Y swap) when a step lands; the bar moves by `scaleX` 300ms; the chip and badge glyphs scale-swap; Pause and Resume are **one button** (C1 transport): the glyph rotates pause to play (out rotate 90deg + scale .4, 100ms; in from -90deg, 150 / 200ms enter), the label rolls Pause to Resume 5px in the same box (sized to the wider word, so nothing moves), and the button turns outline to tonal so Resume reads as the next step; focus never moves. `P` presses it with a visible 110ms press. Other states crossfade the slot. Every avatar badge glyph wears its state colour. Expanding shows the C6 step list (done steps past tense with `tick-circle` bold and mono duration beside the label, the current step as the 14px running node in `--ai-fg`, next steps as hollow rings).

**Keyboard.** Rows are a roving list: `Enter` open, `P` pause or resume, `→` / `←` show or hide steps, `.` actions.

**Better.** Linear has the right states but shows them in an activity feed; GitHub has the row but not the human hand-off. Raya's row pairs each state with the one control that state needs, in a slot that never moves.

---

## 8. Agent status (`AgentStatus`)

### 8.1 Current Raya

| Problem | Where |
|---|---|
| Dot-only state in tables; the needs-you dot on faces | `Face.jsx:163-170`, image 2 (Forecast Analyst hollow ring), image 1 (amber dot on Outbound Prospector) |
| "Thinking" as a label and a shimmering scaffold | `AgentState.jsx:45`, `agent-state.css:9`, `:51-52` (violates H1) |
| Badge animations: breathe, shimmer, orbit, spin | `agent-state.css:8-11` |
| "Done" chip in the chat header uses a green dot plus grey word (image 15) and the topic chip spins until done | image 15, `AgentState.jsx:80` |

### 8.2 Benchmark

| Product | Detail | Source |
|---|---|---|
| Linear agent session states | Six named states, derived automatically | [Linear developers](https://linear.app/developers/agent-interaction) |
| Vercel AI Elements Tool | Badges: Pending, Running, Awaiting Approval, Responded, Completed, Error, Denied | [AI Elements](https://elements.ai-sdk.dev/components/confirmation), `chat/v2/01-reference.md` |
| GitHub checks | Glyph shapes differ per state (ring, tick, cross), not only colour | observed |
| Slack presence | A small badge on the avatar with a knockout ring | observed |

### 8.3 Raya target

**Chip** (22 pill, padding 0 9 0 7, gap 6, 12/16 600): glyph 12 + word. Neutral chips (`--secondary`) for Working, Paused, Done, Queued, Ready; tinted only for Needs you (`--warning-soft`, `--warning-line` inset, `--warning-soft-fg`) and Failed (`--destructive-soft`, `--destructive-line`). Only Working uses the AI hue (PLAN 8.5 N4).

| State | Glyph | Word |
|---|---|---|
| Working | 6px `--ai-solid` dot, opacity pulse 1600ms (C1) | Working |
| Paused | `pause` bold 10, `--state-paused` | Paused |
| Needs you | `info-circle` bold 12, `--state-needs-you` | Needs you |
| Failed | `close-circle` bold 12, `--state-failed` | Failed |
| Done | `tick-circle` bold 12, `--state-done` | Done (Sent on send cards) |
| Queued | `clock` linear 12 | Queued |
| Ready | 8px hollow ring in `--success-solid` | Ready |

Bold at 12 and under is the house exception for tiny on-states. The chip sizes to its current word (the label swaps with a 5px roll; the inactive words are absolutely positioned and `aria-hidden`), and in table columns it sits left-aligned in a fixed column so neighbours never move.

**Avatar badge.** 14px disc in `--card` at the face's bottom right (-3px), glyph 10 in its `--state-*` colour (Working: the 6px dot, still). **Header badge** (chat): 32 pill, face 20, name 13/600, the chip, then the step "Drafting 3 emails" in 12/16 muted.

**ARIA.** `role="status"`, polite; announcements fire on transitions only ("Sachin needs you. 3 drafts wait."), never per tick.

**Better.** One glyph per state with a distinct silhouette (strokes, bars, disc with mark, disc with cross, disc with tick, clock), so the set survives greyscale, colour blindness and 12px.

---

## 9. "Suggested by" provenance tag (`Provenance`)

### 9.1 Current Raya

| Problem | Where |
|---|---|
| "Suggested by Sachin" is purple text on a faint tint at the far right of the chat card header, barely visible | images 14, 15, 17; chat v2 feedback 3 |
| Agent identity on approvals is only implied by the record group; no face | `ReviewTable.jsx:109-116` |
| No settled state: nothing records who decided | `ApprovalCard.jsx:22` badge only |

### 9.2 Benchmark

| Product | Detail | Source |
|---|---|---|
| GitHub | Every suggester becomes a co-author of the commit | [GitHub docs](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request) |
| IBM Carbon AI label | An AI label that opens the explanation | [Carbon for AI](https://carbondesignsystem.com/guidelines/carbon-for-ai/) |
| Google Docs | Suggester's name and avatar on the suggestion card | [Google Docs help](https://support.google.com/docs/answer/6033474) |
| Notion | Agent edits are attributed in page history | [Notion releases](https://www.notion.com/releases/2024-07-29) |

### 9.3 Raya target

**Tag** (20 tall, radius 6, padding 0 7 0 3, gap 5, 12/16 600): a 14px face (agent) or `magic-star` 12 (Raya) + words. Radius 6 keeps it visibly different from 22px status pills. Two stacked surface layers (AI and neutral) crossfade, so settling is an opacity change.

| Kind | Surface | Lead | Words |
|---|---|---|---|
| Suggested | `--ai-bg-subtle`, `--ai-border`, `--ai-fg` | agent face 14 | "Suggested by Sachin" |
| Applied (auto) | same | `magic-star` 12 | "Applied by Raya" |
| Approved | `--secondary`, `--border`, `--muted-foreground` | your avatar 14 | "Approved by you" |
| Edited | neutral | `edit-2` 12 | "Edited by you" |
| Compact | AI surface | face only, 20 square | accessible name keeps the words |
| Made by Raya (artifacts) | AI surface | `magic-star` 12 | label in `--ai-gradient-text` (12/600, allowed size) |

**Hover or focus** (300ms delay; `Enter` from focus): agent card popover 280: face 32, name, role, "Suggested Dec 3, 14:02", "From: Email from Maya Reeves", "Autonomy: Asks before changing deals", footer link "Open Sachin". The tag itself is not a button (`tabindex=0`, `aria-expanded` on its popover), matching chat v2 R7: tags never look clickable.

**Settle on approve:** the AI layer fades out and the neutral layer in (200ms), the face scale-swaps to your avatar, the words roll from "Suggested by Sachin" to "Approved by you".

**Better.** GitHub keeps attribution in the commit; Raya keeps it on the object and shows the hand-off from agent to person in place.

---

## 10. Evidence and source card (`AiSourceCard`)

### 10.1 Current Raya

| Problem | Where |
|---|---|
| Provenance popover is a quote plus caption only; no confidence, no change line, no actions | `grid.css:62` comment, `RecordViews.jsx:537-` |
| Grounding colours "Raya blue (--run)" for personalised sentences, a third AI colour | `Grounding.jsx:11` |
| Chat citations are grey numbers inside text | images 16, 17 (`1`, `2`) |
| Quote buttons in Approvals expand in place with `title="Show all"` | `ReviewTable.jsx:36` |

### 10.2 Benchmark

| Product | Detail | Source |
|---|---|---|
| Perplexity | Numbered citations, hover preview with source title and domain | `chat/v2/refs/06-citations/perplexity-citations.png` |
| Intercom Fin Copilot | Answer with the source passages it used | `chat/v2/refs/06-citations/intercom-fin-copilot.png` |
| Attio | Suggestions say "what and why"; "This suggestion was updated" with See changes | [Attio help](https://attio.com/help/reference/attio-ai/suggestions/review-and-act-on-suggestions.md) |
| Grammarly | Hover card with the explanation and one-click accept | [Grammarly blog](https://www.grammarly.com/blog/engineering/accepting-multiple-suggestions) |

### 10.3 Raya target

**Anatomy** (popover 320, radius 12, `--shadow-md`): header 40: `magic-star` 14 + "Why Sachin suggests this" (or "Raya applied this") + confidence chip (3-bar meter glyph + High, Medium, Low; Low in warning tint). Body 12, gap 12: quote with a 2px `--ai-border` rule and the deciding phrase marked (`--ai-bg-subtle` with a 1px underline in `--ai-border`); source row: tile 24 (`sms` or `calendar`), "Email from Maya Reeves", mono time and subject, "Open" link (`export-3` 12, nudges 1px up-right on hover); change line on `--canvas`: field, old struck, arrow, new. Footer 44 (`--footer`): pager when there are several sources, then Reject (ghost) and Accept (tonal): two CTAs, card rule 4; Edit is an `edit-2` icon button 22 at the end of the change line, where the value is. Shell: `--ai-stroke` and the header band while undecided, neutral once decided.

| State | Body | Footer |
|---|---|---|
| Suggestion, several sources | quote pages with a 4px X crossfade; "1 of 2" in mono | pager + Reject, Accept (Edit on the change line) |
| Auto-applied | header "Raya applied this" | Undo (ghost), Looks right (tonal) |
| Low confidence | confidence chip in warning tint; Low never auto-applies | same as suggestion |
| No source | "No source. Raya inferred this from Stage and the last meeting date. Check before you approve." | same |
| Source gone | "Source no longer available. The email was deleted in Gmail on Dec 5." | same |
| Decided | as suggestion | `tick-circle` bulk + "Approved by you 09:41" |

**Open and close.** 300ms hover delay (first), stays open while the pointer is on it, closes 150ms after leaving; `Enter` opens from a focused value, quote, cell or citation; `Esc` closes and returns focus. Enter: opacity + scale .97 + 4px from the anchor side, 150ms; exit opacity 100ms.

**Better.** Perplexity shows sources; Attio shows the proposal; neither puts the buyer's exact phrase, the source, the change and the decision in one 320px surface.

---

## 11. Batch approve bar (`BatchBar`)

### 11.1 Current Raya

| Problem | Where |
|---|---|
| "Approve all 10 changes" is a solid button at the top of the drawer, far from the rows, with no selection model | `ReviewTable.jsx:108`, image 7 |
| No breakdown: the user approves 10 changes without seeing what kinds | `ReviewTable.jsx:94` |
| Bulk Undo exists only in a toast | `ReviewTable.jsx:94` |

### 11.2 Benchmark

| Product | Detail | Source |
|---|---|---|
| GitHub | Add suggestion to batch, then one commit | [GitHub docs](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request) |
| Google Docs | Review suggested edits: preview with or without, Accept all, Reject all | [Google Docs help](https://support.google.com/docs/answer/6033474) |
| Grammarly | Accept multiple suggestions of one kind at once | [Grammarly engineering](https://www.grammarly.com/blog/engineering/accepting-multiple-suggestions) |
| Raycast | Allow all and Deny all when several requests are pending | [Raycast manual](https://manual.raycast.com/ai/ai-extensions) |
| Linear and Gmail bulk bars | Floating selection bar with count and actions | observed |

### 11.3 Raya target

**Anatomy** (52 tall, radius 12, `--popover`, 1px `--border`, `--shadow-lg`, sticky 12px above the sheet bottom, 12px side insets): left a count block (13/20 600 count with a mono number + 12/16 muted breakdown), right Reject N (ghost) and the view's one solid primary.

| State | Left | Right |
|---|---|---|
| Idle | "**5** waiting" / "1 conflict needs you first" | Approve all **4** (solid, `tick`, `⌘↵` cap); conflicts are excluded and named |
| Selection | tri-state checkbox + "**3** selected" / "2 close dates, 1 stage" | Reject 3 (ghost), Approve 3 (solid) |
| Pressed | | solid press, scale .98 |
| Approving | same | "Approving 3" with a determinate ring in the icon slot; Reject disabled |
| Approved (Undo window) | `tick-circle` bulk 20 `--success-solid` + "3 changes approved" / which records | countdown ring 14 + `8s` + Undo (`⌘Z`); hover pauses |
| Partly failed | `danger` 20 + "2 approved. 1 failed." / why | Retry 1 (outline) |
| Over 25: confirm | "Approve 32 changes?" / "18 close dates, 14 stages on 21 deals" | Cancel (ghost), Approve 32 (solid) |
| Blocked | "2 conflicts need you first" / why | Show (ghost), Approve all disabled with `lock` and reason |

Layout layers (idle, selection, busy, done...) are stacked and crossfade (opacity + 4px rise, 150 / 200ms), so the bar never changes size. The count rolls (old number 8px up and out, new one 8px up and in). Entering: opacity + 8px rise 200ms; leaving: 150ms. Single approvals also land here as receipts ("Close date approved", Undo), so there is one Undo place in the Inbox.

**Keyboard.** `X` select, `⌘↵` approve selected (or all when nothing is selected), `⌘Z` undo the batch, `Esc` clear the selection.

**ARIA.** `role="region"` named "Batch actions"; counts announced politely ("3 changes approved.").

**Better.** Google Docs makes you preview the whole document to trust Accept all; Raya states the mix of fields in the bar itself, excludes conflicts by name, and keeps the batch undoable in the same spot.

---

## 12. The scene (specimen, top of the page)

"Monday review" at 1440: left column, a "From your team" card with three job rows (Sachin working through steps on a real 2.4s clock and ending in Needs you; Theo failed with Retry; Mira done), the Northstar Bio details card with all four value states (Close date pending with its chip, Amount auto-applied with its underline, Stage and Next step confirmed), a pipeline mini table with pending cell dots and an underlined auto-applied amount, and the chat with Sachin (agent line, the decision card, prompt chips, a Gmail scenario toggle that flips the card to fix-first). Right column, the Inbox sheet (480): tabs, the key strip, three group cards on the shell (one with a conflict), and the floating batch bar.

What works: `J` `K` `A` `E` `R` `X` `⌘↵` `⌘Z` `Esc` in the Inbox; group collapse; Approve all per record; selection with live breakdown; the 8s Undo window; Approve 3 into a 10s send window and the sent receipt; Connect Gmail; pager; job pause and resume, retry and step list; suggestion chip accept or reject; hover any underlined value, quote or dot for the evidence card and Looks right or Undo; theme and reduced motion toggles; Reset scene.

---

## 13. Build map

| Component | Path | Replaces |
|---|---|---|
| `ApprovalItem`, `ApprovalGroup` | `src/components/patterns/approval-item.tsx` | `ReviewTable.jsx` `Change` (19-54), approvals drawer groups (109-118) |
| `ChangeRow` | `src/components/patterns/ai/change-row.tsx` | `Suggestion.jsx` `SuggestionCard` (67-103), chat card diff |
| `AiValue`, cell dot | `src/components/patterns/ai/ai-value.tsx` | `ProvMark` (`RecordViews.jsx:534-`), `RecordTable.jsx:161` |
| `AiSuggestion` (value chip, prompt chip) | `src/components/patterns/ai/ai-suggestion.tsx` | `QuickReplies` (`AgentState.jsx:123-131`), A1 (new) |
| `InlineDecisionCard` | `src/components/patterns/inline-decision-card.tsx` | `OutboundApproval` (`OutboundRun.jsx:236-283`), `ApprovalCard.jsx` |
| `JobRow` | `src/features/agents/components/job-row.tsx` | `Agents.jsx:508` State column, Home "From your team" rows |
| `AgentStatus`, avatar badge | `src/components/patterns/agent-status.tsx` | `StateDot` (`Face.jsx:163`), `AgentBadge` and `RayaMark` (`AgentState.jsx:53-74`) |
| `Provenance` | `src/components/patterns/ai/provenance.tsx` | chat card "Suggested by" text |
| `AiSourceCard` | `src/components/patterns/ai/ai-source-card.tsx` | provenance popover (`RecordViews.jsx`), `GroundingBar` list |
| `BatchBar` | `src/components/patterns/batch-bar.tsx` | `ReviewTable.jsx:108`, `:114`, the bulk toast |

Shared primitives come from C1 (Button, IconButton, Kbd, countdown ring) and C6 (working spark, step list, banner). The label and glyph swap stack is one utility (`lib/motion/swap.ts`), used by every component here.

---

## 14. Open questions

1. **`--ai-stroke`.** PLAN P4 and PALETTE allow one gradient use (the Ask composer border; PALETTE v2 also lists "AI card" and "AI action button" strokes). This cluster uses a softened, static `--ai-stroke` derived from `--ai-gradient` for AI-proposed cards and settles it to neutral on decision. Accept it as a second named token (same request as C1 §13 and chat v2 §9.5)?
2. **Tile on AI cards.** C6 tints the header tile on AI cards (`--ai-bg-subtle` and a bulk icon); chat v2 R3 and this cluster keep it neutral with a linear icon, because the stroke, band and tag already say AI three times. Pick one for all clusters.
3. **Approve colour.** PLAN 8.5 says Accept is the green primary. Inside cards the user's rule forbids solid primaries, so commit is tonal brand green; in Inbox rows Approve is outline at rest and tonal on the active row. The batch bar keeps the one solid primary. Confirm, and amend PLAN 8.5 to "primary family (filled or tonal)".
4. **Working glyph.** PLAN names a 6px pulsing dot; C6 replaced it with the working spark for agent work. This cluster uses the working spark for Working and keeps the 6px dot only for a pending suggestion in a table cell (static). Confirm.
5. **Bold glyphs at 12 and under** for state (pause, info, close, tick) as a house-rule extension, matching C1's transport exception?
6. **A and R as bare keys** (PLAN open question 6): kept, scoped to the review list, no repeat, always with Undo.
7. **Send window 10s** (audit 08 §5.4) versus PLAN open question 7's 5s.
8. **Palette source.** All eight clusters use palette v4.2.1.

## 15. Sources

- Linear, Triage: https://linear.app/docs/triage
- Linear, agent interaction: https://linear.app/developers/agent-interaction
- GitHub, incorporating feedback in your pull request: https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/incorporating-feedback-in-your-pull-request
- Google Docs, suggest edits: https://support.google.com/docs/answer/6033474
- Notion, comments and suggestions (MCP tools): https://developers.notion.com/guides/mcp/tools-comments
- Notion 2.43 release (suggested edits): https://www.notion.com/releases/2024-07-29
- Grammarly, accepting multiple suggestions: https://www.grammarly.com/blog/engineering/accepting-multiple-suggestions
- Grammarly, grouped writing suggestions: https://www.grammarly.com/blog/product/grouped-writing-suggestions/
- Attio, review and act on suggestions: https://attio.com/help/reference/attio-ai/suggestions/review-and-act-on-suggestions.md
- Attio, AI attributes: https://attio.com/help/reference/attio-ai/ai-attributes
- Cursor review (now on docs.grok.com): https://docs.grok.com/build/agents-window/learn/reviewing-testing
- Raycast, AI extensions: https://manual.raycast.com/ai/ai-extensions
- Vercel AI Elements, Confirmation: https://elements.ai-sdk.dev/components/confirmation
- IBM Carbon for AI: https://carbondesignsystem.com/guidelines/carbon-for-ai/
- Rox, human and agent interaction: https://docs.rox.com/development/engineering/docs/agent-swarm-tm-layer/human-agent-interaction
- Claude tool approvals, Claude Code permission prompts, Gmail Undo send, GitHub checks, Slack presence: observed in the products.
- Local: `chat/v2/02-card-shell-reference.md`, `chat/v2/08-reference-library.md` §4 to §6, `chat/v2/refs/05-approvals/`, `chat/v2/refs/06-citations/`.

---

## Critic

Pass date 7 Dec 2026. Read this spec, the specimen, `chat/v2/02-card-shell-reference.md` (present; `chat/v2/03-spec.md` still absent, so the five card rules from the brief apply), and the C1 and C6 critic rulings, which own transport controls, the working mark and the countdown ring. Method: headless Chrome (puppeteer-core, script kept outside the repo) at 1440, full page and every section in light and dark, 3x crops of the avatar badges, status chips, job rows, conflict group and scene; a scripted run in light full motion and dark reduced motion that pauses and resumes a job by click and by `P`, expands steps, flips Gmail missing, connects, approves into the 10s send window, waits for the sent receipt, moves with `J`, selects with `X`, approves with `A`, undoes with `⌘Z`, opens the evidence card with `Enter`, toggles and applies the live change card and lets its countdown expire, and accepts the value chip. Zero console errors before and after. New screenshots: `shots/c8-agentic-critic-light.png`, `shots/c8-agentic-critic-dark.png`.

Severity: S1 breaks a user acceptance criterion or the core interaction; S2 a visible quality or consistency defect, a card rule break, or a conflict with a shared primitive's owner; S3 polish.

### Findings and changes

| # | Sev | Finding | Change (specimen and spec) |
|---|---|---|---|
| 1 | S1 | **Working looked like Paused.** At 12px the working spark (C6) rendered as two or three thin bars with a short breathing slot: in the Working chip, the Preparing chip and the current step it read as a pause glyph, right next to Paused's two bars. This is the user's exact complaint about play, pause and state icons. It also contradicted C1, the owner, which already ruled the Working chip uses the 6px dot. | Working is now the 6px `--ai-solid` dot with C1's 1.6s opacity pulse in every chip, the Preparing value chip and the avatar badge (still there). The current step in the step list is C6's running node (14px `--ai-bg-subtle` disc, 1px `--ai-solid` ring, 6px core breathing by scale and opacity). One loop per row: the chip dot holds still while the step list is open. Decision 6, §1.3, §5.3, §7.3, §8.3 updated. |
| 2 | S1 | **Avatar badges had no state colour.** Every badge glyph inherited ink, so Needs you, Failed and Done were three identical dark discs with a 10px mark (3x crop). State was carried by nothing at list scale. | Badge glyphs take their `--state-*` colour from the stack item (`[data-s]`), so the rule holds in job rows, the status section and the live cycler. Contrast on `--card`: needs 5.0 / 9.0, failed 4.7 / 6.1, done 3.77 / 9.7, paused 4.4 / 6.0, working 6.09 / 7.45 (light / dark, UI 3:1). |
| 3 | S2 | **Pause and Resume were two different controls.** A 24px icon-only Pause rotated its glyph, then the whole slot crossfaded to a labelled outline Resume: a double morph, a width change and a focus jump, against C1's single transport button. | One button: outline "Pause" with `pause` bold 12 morphs in place to tonal "Resume" with `play` bold 12 (glyph rotate swap, label 5px roll, box sized to the wider word, focus stays). `P` presses it with a visible 110ms press when focus is in the row. Stop stays in the row's overflow (the 92px slot holds one control). |
| 4 | S2 | **Card rule 4 broken on the evidence card**: three footer CTAs (Reject, Edit, Accept). It also wore a neutral stroke while being the most AI-authored surface in the cluster (rule 1). | Footer is pager, ghost Reject, tonal Accept. Edit is an `edit-2` icon button 22 at the end of the change line. The popover gets `--ai-stroke` and the masked header band while undecided, neutral once decided. |
| 5 | S2 | **Card rules 2 and 4 broken on the live change card**: no header zone at all, and after Apply the footer showed a bare ghost Undo with no countdown, though the user's rule names "Applied 2 fields" with the Undo countdown. | The live card now has the full shell: tile, "Update Northstar Bio", subtitle, "Suggested by Sachin" tag, status chip, overflow, collapse. Apply presses, flashes the applied rows, rolls the chip to Applied, settles the tag to Approved by you and the stroke to neutral, and the footer fades in `tick-circle` bulk + "Applied 1 field" + ring 14 + mono seconds (8s, holds on hover or keyboard focus); at 0 it becomes "Applied 1 field 14:35" with outline Open record. Excluded rows lock at 45%; Apply disables at 0 fields. The static state cells are labelled as the bare body block, not drawn as headerless AI cards. |
| 6 | S2 | **Sent receipt vanished.** In the scene the card auto-collapsed on Sent, hiding the receipt footer and Open thread; the static Sent body was a one-line "sentline" (not a body block) that repeated the footer's tick. | The card stays open. Draft rows leave (rows 1fr to 0fr, 200ms) and a record list enters: one row per recipient with initials, company and `tick` + mono time. One `tick-circle` remains, in the footer. The "Sachin" tag settles to "Approved by you" when the send window starts. |
| 7 | S2 | **Two moving indicators and a false word in the send window**: the chip spun "Sending" while the footer ring counted down, and nothing had been sent yet. | Chip glyph is the still `timer` linear 12; the footer ring is the only moving indicator. |
| 8 | S2 | **Broken spacing rhythm from browser defaults**: `dl` kept its 13px block margins, adding about 26px around To and Subject in every email draft and inside the agent card. | `dl, dd {margin:0}`. The draft block now sits on the 12px body padding and 10px block gap. |
| 9 | S2 | Static "Fixing" decision card wore the AI stroke while showing the Gmail banner; spec and live scene say Needs you stroke. | Tone map includes `connecting`. |
| 10 | S2 | Disabled value chip looked identical to the default (only its buttons had `aria-disabled`). | Whole chip at 50% with `aria-disabled` and the reason tooltip. |
| 11 | S2 | A settled provenance label sized the tag to its widest hidden word, so the live decision card's header pushed past its column in the scene and clipped the collapse tile. | The tag sizes to its current words (inactive words leave layout), as the status chip already did. |
| 12 | S3 | Conflict note squeezed into the text column and split "Jan 2, / 2027" across lines. | The note spans under the actions (`grid-column: 2 / -1`); values never wrap. |
| 13 | S3 | Step durations sat 1,000px away at the far edge of the row. | Duration follows the label (max-content columns). |

### Checked and holding

- Benchmarks: the Inbox row (Linear keys plus Attio current versus proposed plus AI Elements' in-place receipt) and the fix-first card remain ahead of what they cite; the evidence card is now a proper two-CTA card, closer to Grammarly's single decision than before.
- Every state in sections 01 to 10 renders and is labelled; the scene reaches pause, resume, needs you, retry to done, fix first, connecting, send window, sent, approve, reject, edit, conflict, selection, batch approve, Undo, evidence card, Looks right and Undo on an auto-applied value, chip accept and reject.
- Card rules: AI-proposed cards (Inbox groups, decision card, change card, evidence card) wear `--ai-stroke` and the header band, needs and error swap to state strokes with halos, decided cards settle to neutral; headers carry tile, title, tag, chip, overflow, collapse; footers hold meta left and at most two non-solid CTAs right; agent text sits above the decision card at a 28px indent. The batch bar is the view's one solid primary and is not a card.
- Motion is transform and opacity only on 100, 150, 200, 300ms plus the named loops (1.6s dot, 1.2s node) and countdowns; `?motion=reduce` replaces every move with opacity or stillness and steps rings once per second. No shimmer. No em dashes in the spec or specimen. Sentence case throughout.

### Left for the owner

- The working spark is no longer used anywhere in C8. If C6 keeps it as the large working mark (24 to 48px), that is consistent; at 12px it should not ship.
- Stop for a running job lives in the row overflow here, while C1's job card shows Stop beside Pause. Confirm the row exception.


## Inline citations

In a sentence, a citation is a borderless tonal number on the text baseline. Use 17px height, fully rounded ends and 11px Geist Mono. Hover or keyboard focus shows the source subject, type, excerpt and date in a small anchored preview. Pressing the citation opens the source detail and closing the detail returns focus to the citation. The source list repeats the same numbers and maps each one to a subject and timestamp. Record links and source metadata remain separate from inline citations.

Implement the preview on shadcn Hover Card for pointer entry with a focusable trigger, and compose the open source action with the record detail surface. The live specimen uses a native dialog to exercise that transition.

## Rules pass

Card anatomy follows the [workshop grammar](README.md) and the latest designer feedback. [Round 4](../HANDOFF/feedback-cards-round4/FEEDBACK.md) · [Round 5](../HANDOFF/feedback-round5/FEEDBACK.md)

- The AI gradient belongs on the faded card stroke. Proposal marks, suggestion chips and references use AI tonal surfaces. The action footer gives its primary commit a tonal fill.
- Evidence quotes can wrap within their row, keeping the full quote available in narrow scenes.

The [component review](qa/REVIEW.md) records the current screenshot set and verification coverage.
