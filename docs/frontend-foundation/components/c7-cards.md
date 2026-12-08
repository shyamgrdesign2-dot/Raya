# C7. Cards and list items

Owner: component workshop, cluster 7. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: design spec plus a working specimen. Nothing under `src/`, `tests/` or `package.json` was changed.

- Specimen: `specimens/c7-cards.html` (self-contained HTML, CSS and vanilla JS; Manrope and Geist Mono from self-hosted fonts; Theme and Motion toggles; `?theme=light|dark`, `?motion=reduce`). Open the file in Chrome.
- Screenshots: `shots/c7-cards-light.png`, `shots/c7-cards-dark.png` (1440 x 2200, the scene and the shell grid), plus `shots/c7-cards-light-full.png` and `shots/c7-cards-dark-full.png` (1440 x 5880, every section).
- Components: the collection card shell and its variants (agent, connector, artifact, knowledge item, automation), the add tile, the Home feed row ("From your team"), the task row, the meeting row, the generic list item, and the card and row states (hover, focus, pressed, selected, disabled, loading, success, warning, error, AI).

House rules for this file and every string it proposes: no em dashes, sentence case, digits for numbers, no shimmer, terse copy, motion on `transform` and `opacity` only (the two layout exceptions PLAN 06 allows, `grid-template-rows` for row collapse and colour or border colour for state, are named where used), keyboard first.

---

## 0. Decisions in one screen

1. **One card shell for every collection.** Agents, connectors, artifacts, knowledge, automations and templates all render through one `CollectionCard`: radius 12, 1px stroke, a header zone (identity tile, title, subtitle, chip, overflow), a body built from the block kit, and a footer zone (meta left, at most 2 non-solid CTAs right). Today there are 7 hand-made card styles (`mate-card`, `action-card`, `preview-card`, `kb-card`, `plugin-catalog-*`, `tpl-card`, `files-card`).
2. **The stroke says who made it and whether it needs you; the chip says it in words.** Neutral `--border` for plain data; the soft AI gradient (`--ai-stroke`) for anything Raya authored or proposed and for live agent work; a warning stroke plus a 3px halo for "Needs you"; an error stroke plus halo for "Failed". Colour is never the only signal: every non-neutral stroke comes with a chip that has a glyph and a word.
3. **Chips are exceptions, not decoration.** A card that is fine shows no chip; its quiet state lives in the footer meta ("Synced 2m ago", "Next run Mon 08:00"). Only Working, Needs you, Paused, Failed, Draft, Missing, Added and provenance get a header chip. A grid of 12 healthy connectors is therefore calm, and the one that broke is the only thing with colour.
4. **Hover reveals, it never moves the card.** The stroke darkens and `--shadow-sm` arrives in 100ms (PLAN 4.5), the identity glyph crossfades from linear to bulk, the chip slides 32px left to make room for the overflow button, and a trailing arrow slides in 4px. The card frame itself never lifts. Inside artifact cards the poster peeks up 4px, so the content lifts and the frame stays put.
5. **The whole card is one link; secondary controls sit above it.** Title link with a stretched `::after`; the CTA, overflow and selection check are `z-index: 2`. One Tab stop per grid (roving), arrows move, `Enter` opens, `.` opens the menu, `X` selects, `P` pauses or resumes.
6. **Every state change morphs in place.** Labels roll (5px, 150 in, 100 out), icons scale-crossfade, play and pause swap in one width-locked button, chips spring in, strokes fade through a pseudo-element. Nothing reflows: every swapping label is a stack sized to its widest state.
7. **Rows are dense, instant and honest.** 56px two-line rows, background swap with no transition (PLAN 9.2, Linear-fast), trailing actions fade in on hover or focus over a fixed cell so nothing shifts. Approve from Home lands as a receipt row with an 8s Undo ring that pauses while you are on it, then the row collapses and the count rolls down.
8. **A task's checkbox is the verb.** Click or `X`: the tick springs in, a strike line draws left to right, the row leaves after 700ms and a toast offers Undo. Selection on task rows is Shift-click or Shift plus arrows, so the checkbox never means two things.
9. **Recording is a transport toggle, not a setting switch.** The meeting row's `Record` is a pressed-state button (C1 transport) that morphs to "Will record" and, during the meeting, "Recording" in the record red. The switch in today's Home row (screenshot 6) is gone.
10. **Artifacts show data, not an iframe.** The artifact card draws a poster from the artifact's own numbers (title, KPI in Geist Mono, delta with an arrow glyph, a quiet bar or line strip where only the current period is at full strength), so it is crisp at any size, themable and cheap.

### 0.1 Inputs, and conflicts resolved

| Input | How it was used or ruled |
|---|---|
| `PLAN.md` §2, §2.1, §4, §7.B, §8.2, §8.5, §8.6, §9 | Card radius 12, grid gap 16, `CollectionCard` with fixed heights per variant, `ListCard`/`ListRow`, `AddTile`, roving focus, motion tokens 100/150/200/300 and the 1200ms highlight, skeleton pulse, AI rules N1 to N8 |
| [palette v4.2.1](../color/palette.css) | The shared token source for all eight clusters. |
| `chat/v2/02-card-shell-reference.md` | Read. The five card rules come from it and the brief: shell stroke, segregated header, body from the block kit, structured footer with at most 2 non-solid CTAs, agent text outside and above. `chat/v2/03-spec.md` did not exist when this was written, so C7 applies the five rules as stated and matches C6 §0.3's numbers where they overlap |
| `CardShell.jsx` (Doctor Agent, copilot line) | Two-layer stroke idea, header order, footer as its own band, decided state collapses to an outcome line |
| PLAN 4.5 "no movement on hover" vs the user's ask for micro-interactions | Both kept. The frame never moves; the content inside it does (glyph crossfade, chip slide, arrow slide, poster peek, press scale .99). Press is a response to a click, not a hover, so it does not break the rule |
| PLAN P4 "one gradient, on the composer only" vs PALETTE v2 and the card rules (AI cards get a gradient stroke) | Follows PALETTE v2 and the brief, which are newer: AI-authored cards and live agent work use `--ai-stroke`, a softened vertical derivative of `--ai-gradient` (strong top and bottom, near-neutral middle, as in `CardShell`). Same open question C1 §14 Q3 raised; ruling needed once for all clusters |
| C1 actions (buttons, transport, countdown ring) | Reused as is: tonal, outline and ghost buttons at 28px, the swap stack, the record toggle, the transform-only Undo ring |
| C6 states (working spark, step list, skeletons, card shell numbers) | Reused: the working spark working mark at 12px in chips and meta, skeleton pulse 1.6s, the "Needs you" and "Failed" halos |

---

## 1. Current Raya, what is wrong

| # | Problem | Where |
|---|---|---|
| 1 | Seven card styles with different paddings, fills and hover rules; there is no shared card component beyond two thin wrappers | `src/components/Cards.jsx:11-42`, `styles/cards.css:1-31`, `styles.css:1122-1127, 1307-1315` (`mate-card`), `KnowledgeBase.jsx:97` (`kb-card`), `Workspace.jsx:274, 335, 361` (`ConnectedRow`, `ActionCard`) |
| 2 | Agent card: a 96px face dominates a 205px card, half the canvas is empty, the state is a coloured dot on the face, and the only action is a near-black "Approve" slab that competes with the page primary | `pages/Agents.jsx:162-170`, screenshots 1, 4, 5 |
| 3 | Agent card has no hover beyond a shadow (`styles.css:1123`) that `system.css:511-514` then overrides to "border only"; two rules fight | `styles.css:1123`, `styles/system.css:511-514` |
| 4 | Automation cards: every card carries a filled status chip ("Running" green on 6 of 9 cards), so the grid is loud when everything is fine; "Needs you" looks like a tag, not a request | `pages/Automations.jsx:18, 105-106`, route shot `automations-1440.png` |
| 5 | Pause and Resume are separate buttons rendered conditionally; the icon pops and the width jumps | `pages/Automations.jsx:76, 361, 870-871` |
| 6 | Connector cards: two card styles on one page (Recommended uses `ActionCard`, Connected uses `ConnectedRow`), a status dot on the logo is the only "connected" signal, the expired state is a warning banner far from the card | `Workspace.jsx:274-336`, route shot `connectors-1440.png` |
| 7 | Artifact cards render a live iframe scaled to 50%: tiny unreadable text, heavy, slow, and its contrast is whatever the artifact's own page has | `components/Cards.jsx:30-42`, `pages/Artifacts.jsx:74-75`, `styles/cards.css:22-24`, route shot `artifacts-1440.png` |
| 8 | Knowledge items: "Missing" is a faint grey label, the Add button is a full outline button on every card, editing swaps to a form with a solid primary inside a card | `KnowledgeBase.jsx:97-108`, route shot `knowledge-1440.png` |
| 9 | Home feed rows: 40px rows with the title as an underlined button, a bare count on the right with no meaning, no hover action, no way to approve from Home | `components/List.jsx:27-41`, `pages/Today.jsx:46-53`, screenshots 6, 13 |
| 10 | Task rows: checkbox completes instantly with only a toast; the row vanishes with no animation; three-line meta with `<br/>`; priority chip is a coloured dot plus word in its own style (`read-chip`) | `pages/Today.jsx:84-89`, screenshot 6 |
| 11 | Meeting row: a settings switch for "Record" (wrong control), participants always expanded on the next meeting, time buried in the meta line | `pages/Today.jsx:89-93`, screenshot 6 |
| 12 | Row and card hover use `.12s` hard-coded; some rows have no hover; focus ring fails 3:1 on selected rows (2.94:1) | `styles/list.css:6`, `styles/cards.css:3`, audit 06 §3 |
| 13 | Titles as underlined buttons inside cards (`button.action-card-title:hover { text-decoration: underline }`) make cards look like documents, not objects | `styles/cards.css:11`, `styles/list.css:6` |
| 14 | Keyboard: every card is its own Tab stop (or several); no arrow movement in grids or lists, no shortcuts | audit 06 §1 table ("List navigation: none") |
| 15 | Empty and loading are generic: `Empty` ghost card, centred, and `PageSkeleton` bars that do not match the card | `ui.jsx:391`, `PageGuard.jsx:76-85` |

---

## 2. Shared rules for the whole cluster

### 2.1 Tokens (component tier; one block per mode, values from palette v4.2.1)

| Token | Use |
|---|---|
| `--card`, `--border`, `--border-strong` | Card surface, section dividers and stroke. |
| `--ai-gradient`, `--warning-border`, `--destructive-border` | Faded strokes for AI, attention and error. |
| `--ai-solid`, `--warning-solid`, `--destructive-solid` | Extremely subtle radial washes confined to the header. |
| `--tile`, `--brand-soft`, `--brand-fg` | Borderless identity tiles and tonal selection. |
| `--accent`, `--muted`, `--skeleton` | Hover, pressed and loading surfaces. |
| `--just-changed`, `--poster-shadow` | Changed data and artifact poster elevation. |

Use the current palette contrast checks for the resolved pairs in both themes.

### 2.2 Geometry (4px grid)

| Part | Value |
|---|---|
| Card | radius 12, 1px stroke, fixed height per variant (agent, connector, automation 180; knowledge 200; artifact 232), so rows of a grid align (Critic: +4 for the header hairline) |
| Grid | owned sets: fixed columns by container (1, 2, 3, 4) plus `AddTile`; catalogs: `repeat(auto-fill, minmax(280px, 1fr))`; artifacts 300px min; gap 24 vertical, 16 horizontal in the specimen (PLAN: 16; 24 vertical is a proposal so labels breathe in dense galleries, adopt 16 if the grid has no group labels) |
| Header | its own zone: padding 16 10 12 16, gap 12, 1px `--border-soft` hairline under it (AI cards: the band sits above the same hairline); identity tile 32 (radius 8, or round for faces); title 14/20 600 -0.01em, one line; subtitle 12/16 500 |
| Chip | 22 high, radius full, padding 0 8 0 6, glyph 12, label 12/16 600 |
| Overflow | 28 icon button, radius 6, `more` 16 |
| Body | padding 12 16 0, 13/20 400 in `--secondary-foreground`, 2 lines, clamped |
| Footer | own zone: 1px `--border-soft` top, height 48, padding 0 10 0 16; meta 12/16 500 `--muted-foreground` with a 14 glyph; CTAs 28 high (C1 `sm`) |
| Row | 56 two-line (44 one-line), padding 10 10 10 16, gap 12; leading 32 (24 for one-line), title 14/20 600, meta 13/20 400 |
| Row in a list card | 1px `--border-soft` between rows, list card radius 12, first and last rows round 11 |

Optical rules: the chip sits 2px lower than the title baseline would suggest because its box is 22 against a 36 text stack (centre aligned, not baseline). The trailing arrow sits in a 28 box so it lines up with an icon button in the next card. Mono numbers drop to 12px inside 13px text so their x-height matches Manrope.

### 2.3 Motion (tokens from PLAN 4.6)

| Change | Property | Distance or scale | Duration, easing | Reduced motion |
|---|---|---|---|---|
| Card hover | border colour, box-shadow | none | 100ms `--ease-standard` | same (colour only) |
| Glyph linear to bulk on hover | opacity crossfade; bulk scales .85 to 1 | .85 | 150ms opacity, 200ms `--ease-enter` | opacity only |
| Chip slides for overflow | transform | 32px | 200ms `--ease-enter` | none, menu always visible on focus |
| Overflow appears | opacity | | 100ms | same |
| Trailing arrow | opacity + transform | 4px | 150 / 200ms `--ease-enter` | opacity only |
| Card press | transform | .99 | 100ms in `--ease-standard`, 150ms release `--ease-spring` | none |
| Artifact poster peek | transform | -4px | 200ms `--ease-enter` | none |
| Selection check | opacity, scale | .85 to 1, tick .5 to 1 | 100ms, 300ms `--ease-spring` | opacity only |
| Chip change | scale crossfade | .6 to 1 | out 100ms `--ease-exit`, in 150ms + 300ms `--ease-spring` | crossfade 150ms |
| Label change | translateY crossfade | 5px | out 100ms, in 150 / 200ms after 40ms | crossfade |
| Stroke change | opacity of `::before` (AI) or border colour (state) | | 150ms | same |
| Row hover | background | | instant (PLAN 9.2) | same |
| Row actions reveal | opacity + transform | 4px | 100ms / 150ms `--ease-enter` | opacity |
| Row leaves | opacity, then `grid-template-rows` 1fr to 0fr | | 100ms exit, then 200ms `--ease-standard` | instant, focus still moves |
| Row arrives or comes back | background `--just-changed` fade | | 1200ms | none, a "New" tag for 5s instead |
| Disclosure | chevron rotate 180, panel rows 0fr to 1fr, content fade + 4px | 4px | 200ms; content 150ms after 60ms | instant |
| Menu | opacity + scale + 4px from the button | .97 | 150ms in `--ease-enter`, 100ms out opacity | opacity |
| Add tile | plus rotates 90deg, border to solid | 90deg | 200ms `--ease-enter` | none |
| Countdown ring | two half-discs rotate | | 100ms linear steps from one clock | 1s steps |
| Loading to loaded (Critic) | skeleton opacity out; real card opacity in + translateY 4px to 0, same grid cell | 4px | out 100ms `--ease-exit`; in 150ms opacity, 200ms `--ease-enter`, 40ms late | opacity only |
| Transport glyph (pause, play, stop; Critic) | rotate swap, C1 | out rotate 90deg scale .4; in from rotate -90deg scale .4 | out 100ms, in 200ms `--ease-enter` | crossfade |
| Retry or refresh lands (Critic) | spinner after 300ms; state stroke fades (150ms), chip scales out, body line flashes `--just-changed`, CTA morphs to tick then fades | | 300 + 900ms I/O, tick 1200ms, fade 100ms | no scale, flash off |
| Commit in a card (Critic) | footer meta rolls to the receipt (tick, fact, ring, seconds), actions roll to Undo; body flashes `--just-changed` | 5px roll | 150 / 200ms; ring 100ms steps; 8s window | ring in 1s steps |

No stagger, no motion on first paint, no perpetual motion except the working spark (agent working) and the skeleton pulse. Never animated: card size, grid reflow, sort and filter results, text.

### 2.4 Keyboard and ARIA (all collections and lists)

- A grid of cards is a composite widget with one Tab stop (roving `tabindex` on the title links). `←` `→` `↑` `↓` move by visual position, `Home` and `End` jump. `Enter` opens (native link). `.` opens the card menu (`aria-haspopup="menu"`, `aria-expanded`). `X` toggles selection in selectable grids (`aria-pressed` on the check). `P` pauses or resumes when the card has that control. `A` triggers a card's approve CTA when it has one.
- A list is a composite with one Tab stop: `↑` `↓` or `J` `K`, `Home`, `End`, `Enter` opens, `A` approves a feed row, `X` completes a task, `E` expands a meeting, `⌘Z` undoes the last action while the window is open.
- Custom key handling lives only on these composite containers (house rule H4). Buttons and links keep native semantics.
- Every card title link carries a visually hidden state ("Sachin, needs you"); the chip glyphs are `aria-hidden`. Swap stacks mark inactive states `aria-hidden`, so a button reads "Pause", never "Pause Resume".
- Loading regions set `aria-busy`. Results announce once in a polite live region ("Apollo connected", "Sent 3 emails. Undo for 8 seconds.", "2 selected").
- Disabled cards and CTAs use `aria-disabled`, stay focusable, and say why (footer meta and tooltip).
- Touch (`hover: none`): overflow and row actions are always visible, the chip sits in its shifted position, hit areas grow to 40.

---

## 3. Collection card (the shell)

### 3.1 Current Raya
Problems 1, 3, 12, 13, 14, 15 above. Screens 1, 4, 5 (agents), `automations-1440.png`, `connectors-1440.png`, `knowledge-1440.png`, `artifacts-1440.png`.

### 3.2 Benchmark

| Product | What it does well | Detail worth taking |
|---|---|---|
| Linear (2026 refresh) | Structure "felt, not seen": softer separators, warmer greys, icons smaller, chrome dimmer than content ([Linear, behind the latest design refresh](https://linear.app/now/behind-the-latest-design-refresh); [how we redesigned the Linear UI](https://linear.app/blog/how-we-redesigned-the-linear-ui)) | Restraint: a healthy object is grey, colour is earned by state. Raya's "chips are exceptions" comes from this |
| Vercel templates and dashboard | Cards with a 1px border, radius 12, a real preview image at the top, a quiet footer with framework icon and name; hover darkens the border, no lift ([vercel.com/templates](https://vercel.com/templates), [Geist](https://vercel.com/geist/introduction)) | Preview on top, identity in the foot; border-only hover |
| Raycast store and Grid | Items have icon, title, subtitle and right-side accessories (text, date, tag, icon, each with a tooltip); Grid items carry no accessories, so metadata stays in the title area; every item's primary action is `↵`, secondary `⌘↵`, the rest behind `⌘K` ([List](https://developers.raycast.com/api-reference/user-interface/list), [Grid](https://developers.raycast.com/api-reference/user-interface/grid)) | One primary keyed action per item; the action panel as the overflow |
| Claude projects and artifacts | Project cards are text only: title, one line, "Updated 2 days ago"; the artifact gallery uses a rendered preview with the title under it; nothing coloured unless starred ([projects](https://support.anthropic.com/en/articles/9517075-what-are-projects), [artifacts](https://support.anthropic.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them); observed) | The calm of a card that is mostly type |
| Notion gallery | Card preview (cover, page content or none), properties listed under the title, card size small, medium or large; hover reveals a "..." menu at the top right ([galleries](https://www.notion.com/help/galleries)) | Hover-revealed overflow in a fixed corner |
| Apple App Store | Cards press to about .97 with a spring and expand into the detail; the "Get" pill is the one action, tinted not filled ([HIG motion](https://developer.apple.com/design/human-interface-guidelines/motion), [collections](https://developer.apple.com/design/human-interface-guidelines/collections); press scale observed) | A press that feels physical; one tinted action |
| Zapier and Make app tiles | Logo tile at the left, app name, a category line; connected apps show a small check; hover darkens the border ([zapier.com/apps](https://zapier.com/apps), [make.com/integrations](https://www.make.com/en/integrations); observed) | Logo in a neutral tile, so every brand colour sits on the same plate |

### 3.3 Raya target

**Anatomy.**

```
+------------------------------------------------------------------+  radius 12, 1px stroke (neutral | AI | warn | danger)
| [tile 32]  Title 14/600                        [chip 22] [... 28] |  header: 16 10 12 16, gap 12
|            Subtitle 12/500                                        |  chip slides 32px left on hover to reveal ...
|-------------------------------------------------------------------|  1px --border-soft (header is its own zone)
| Body 13/20, two lines, from the block kit                         |  body: 12 16 0
|-------------------------------------------------------------------|  1px --border-soft
| [glyph 14] Meta 12/500, mono numbers           [ghost] [tonal]  > |  footer 48: 0 10 0 16
+------------------------------------------------------------------+
```

The body is always one block from the kit: a sentence (`text`), an evidence quote (`quote`, 2px `--ai-border` left rule), a key-value pair, a metric with delta, a chart strip (artifact poster), a checklist or an inline editor. A card never invents its own body markup.

**Stroke and chip by state.**

| State | Stroke | Header chip (glyph, word) | Footer meta | Footer CTAs (max 2, never solid) |
|---|---|---|---|---|
| Plain, healthy | `--card-stroke` | none | quiet state ("Synced 2m ago", "Last ran 09:12") with a 14px glyph | 0 or 1 outline or ghost; often only the hover arrow |
| AI-authored or proposed | `--ai-stroke`, header band `--ai-gradient-fill` fading to `--card` over the header | provenance tag: `magic-star` 12 + "Draft by Raya" in `--ai-gradient-text` 12/700 | source count ("From 8 sources") | Discard (ghost), Use draft (tonal) |
| Working (agent work) | `--ai-stroke` | `t-ai`: working spark 12 + "Working" | working spark counting + "Step 3 of 4" + clock in mono | Pause (ghost, morphs), or Stop (ghost, `Esc`) |
| Needs you | `--cc-stroke-warn` + 3px `--cc-halo-warn` | `t-warn`: `user` bold 12 + "Needs you" | "Waiting since 09:12" | Review 3 (tonal, `A`) |
| Paused | `--card-stroke` | `t-neutral`: `pause` bold 12 + "Paused" | `pause` 14 + "Since 10:42" | Resume (tonal, `play`, morphs) |
| Failed | `--cc-stroke-danger` + 3px halo | `t-danger`: `close-circle` bold 12 + "Failed" | "Failed 07:00", cause in the body, what is safe ("Nothing was changed") | Details or Skip run (ghost), Retry (outline, `refresh-2`) |
| Draft (never run) | `--card-stroke` | `t-neutral`: `edit-2` 12 + "Draft" | "2 of 4 steps set" | Finish setup (outline) |
| Missing (knowledge) | `--card-stroke` | dashed outline chip: `add` 12 + "Missing" | consequence ("Not used yet") | Add (tonal, `add`) |
| Added, success | `--card-stroke` | `t-success`: `tick-circle` bold 12 + "Added" (springs in) | "Used in 6 answers this week" | Edit (ghost) |
| Locked (disabled) | `--card-stroke` | none | `lock` 14 + reason ("On the Growth plan") | one ghost way out ("See plans", "Ask for access") |

**Interaction states** (specimen 7.1, every one rendered):

| State | Visual | Icon | Motion |
|---|---|---|---|
| Default | as above | identity glyph linear 18, `--muted-foreground` | |
| Hover | stroke to `--card-stroke-hover`, `--shadow-sm`; chip slides left; overflow fades in; trailing arrow slides in | identity glyph crossfades to bulk, `--foreground` | 100ms colour, 150 to 200ms transforms |
| Pressed | scale .99, shadow drops | | 100ms in, spring release 150ms |
| Focus-visible | 2px `--ring` outline, offset 2, radius follows the card | | none (rings never animate) |
| Selected | `--sel` edge (1px stroke plus 1px inset shadow, 2px total, no layout shift); identity tile becomes a filled check | `tick` 14, 2.25 stroke, on `--sel` | check springs (300ms) |
| Disabled (locked) | title `--muted-foreground`, tile 55% grayscale, no hover shadow, `aria-disabled` | `lock` 14 in the footer | none |
| Loading | real shell and footer divider, tile and 4 bars in `--skeleton`, pulse 1.6s in sync | none | pulse; static .7 when reduced |
| Success | chip springs in, meta rolls to the outcome | `tick-circle` bold | 300ms spring |
| Warning, error | state stroke and halo fade in; chip springs | `user` bold, `close-circle` bold | 150ms |
| AI | soft gradient stroke via `::before` mask, opacity crossfade when it comes and goes | `magic-star` linear 12 in `--ai-solid` | 150ms |

**Selection.** Grids that support bulk actions (agents in a library, artifacts, templates) carry a `data-selectable` flag. Hovering a card turns its identity tile into a 20px check box (the face or logo fades out under it, 100ms). Once one card is selected, every card in the grid shows its box, so the grid visibly enters selection mode. `X` toggles, Shift-click selects a range, `Esc` clears. Selected edge plus filled check; a bulk bar (C3 owns it) floats at the bottom.

**Menu.** `more` opens a 208px popover anchored to the button: Open `↵`, Pause or resume `P` (only when the card has it), Copy link `⌘C`, Pin to sidebar, divider, Remove `⌫` in `--danger-fg`. Arrow keys move, `Esc` closes and returns focus to the button.

**Copy.** Title is the object's own name. Subtitle is one fact (role, category, trigger), never a sentence. Body is at most 2 lines, present tense, real numbers. Meta is a time or a count, mono for numbers and clock times, Manrope for dated words ("5 Dec"). CTAs are verb first, at most 2 words plus a number ("Review 3").

**Better than the benchmarks.** Vercel and Notion make every card equally quiet; Raya's cards are quiet until something needs you, and then the stroke, halo, chip and tonal CTA all agree. App Store presses; Raya presses and also tells you what will happen (the arrow slides in, the CTA carries its key). Raycast's keyed actions exist here on a pointer-first surface: one Tab stop, arrows, `.` for the menu, `A`, `P`, `X`.

---

## 4. Agent card

### 4.1 Current Raya
`pages/Agents.jsx:162-170`, `styles.css:1122-1127, 1307-1315`. Screens 1, 4, 5. A 96px face, the state as a small dot on that face (warning brown, green, hollow), an unexplained "RevOps lead" pill, "Weekly Forecast" in Title Case, one black "Approve" slab, `...` always visible, half the page empty.

### 4.2 Benchmark
Linear's team and agent rows show an avatar, a name and a muted role, with status only when an issue is assigned; Claude projects show a name and "Updated" line and nothing else; the App Store's developer cards lead with the icon at a modest size and let the title carry the weight. Raycast's AI extensions list the agent with a tag accessory for its state. None of them shows an agent's live state as a step count with a clock.

### 4.3 Raya target
- **Identity:** face at 32 (round, the teammate's geometric mark in their hue, `--fx` per mode). The face is identity, not status: no presence dot on it (PLAN 8.2 `AgentAvatar`).
- **Title and subtitle:** "Sachin" and "Outbound prospector" (sentence case).
- **States:**

| State | Chip | Body | Meta | CTA |
|---|---|---|---|---|
| Idle | none | what it does, one line | `clock` + "Next run Mon 08:00" | hover arrow only |
| Working | `t-ai` working spark + "Working"; `--ai-stroke` | present tense with real numbers ("Researching 24 accounts from the RevOps Summit list.") | working spark counting + "Step 3 of 4" + mono clock | Pause (ghost) morphs to Resume (tonal) |
| Needs you | `t-warn` "Needs you"; warn stroke | "Drafted 3 first emails to NY AI startup CTOs. One approval sends them." | "Waiting since 09:12" | Review 3 (tonal, `A`) |
| Paused | `t-neutral` "Paused" | "Paused by you. Demo requests wait in the Inbox until you resume." | `pause` + "Since 10:42" | Resume (tonal, `play`) |
| Failed | `t-danger` "Failed"; danger stroke | cause and what is safe ("Gmail stopped answering at 09:40. 2 of 5 invites sent.") | "Failed 09:40" | Details (ghost), Retry (outline) |
| Not on your team | none | what it does | "12 skills" | Add to team (outline, `add`) morphs to "On your team" (`tick-circle`, `--brand-fg`) |
| Locked | none, muted | | `lock` + "On the Growth plan" | See plans (ghost) |
| Selecting | tile becomes the check | | | |

- **Pause and resume morph:** one button. Pause: the slot turns the `pause` bold 12 glyph out with C1's transport rotate swap (out rotate 90deg scale .4, 100ms; in from rotate -90deg scale .4, 200ms `--ease-enter`) and brings `play` bold 13 in, nudged 1px right (Critic), the label rolls "Pause" to "Resume", the variant goes ghost to tonal (colour 100ms), the chip swaps Working to Paused, the AI stroke fades out (150ms), the meta rolls to "Paused at step 3 of 4", the clock freezes. Resume plays it back. From the Paused card, Resume first shows a spinner for its I/O ("Resuming", only after 300ms), then lands in Working with a fresh body line.
- **Better:** today the state is a 10px dot on a picture. Now it is a word, a glyph, a stroke, a step count and a clock, and the only button is the one thing to do next.

---

## 5. Connector card

### 5.1 Current Raya
`Workspace.jsx:274, 302, 311, 332-336, 359-367`; `connectors-1440.png`. Two card styles, state as a dot on the logo, the expired state shown in a page banner far from Zoom's card, "Connect" and "Manage" as identical outline buttons.

### 5.2 Benchmark
Zapier and Make put the logo on a neutral tile and keep the tile quiet; connected apps get a small check. Vercel's integrations list shows "Installed" in the footer, not as a badge. Linear's integrations page shows "Enabled" as quiet text and the settings link. Raycast's store uses one keyed action ("Install") and swaps it to "Open" once installed, in place.

### 5.3 Raya target

| State | Stroke, chip | Meta | CTA | Transition |
|---|---|---|---|---|
| Not connected | neutral, none | "Used by 2 agents" (why it matters) | Connect (tonal, `link-2`) | |
| Connecting | neutral | "Waiting for Apollo" | spinner in the slot after 300ms, label "Connecting" | label rolls, icon scale-crossfades |
| Connected (just now) | neutral | `tick-circle` bold + "Synced just now" | `tick-circle` springs in, "Connected" for 1200ms, then rolls to Manage (outline) | spring 300ms, variant tonal to outline |
| Connected | neutral, none | `tick-circle` bold 14 `--success-solid` + "Synced 2m ago" | Manage (outline) | |
| Syncing (count known) | neutral | spinner 14 + "Reading 1,240 of 3,800" | Manage | numbers roll, no bar (C6: words carry the count in a card) |
| Needs reconnect | warn stroke + halo, `t-warn` "Reconnect" | "Stopped 5 Dec" | Reconnect (tonal, `refresh-2`) | |
| Reconnect failed | stroke fades warn to danger, chip to "Failed" | `--danger-fg` "Zoom refused the sign in" | button shakes 300ms (3px), label "Try again", `warning-2` icon | reduced: no shake |
| Reconnected | strokes fade to neutral, chip scales out | "Synced just now"; body "Back in sync. Notes for 3 calls since 5 Dec are on their way." | tick, then Manage | |
| Admin only | neutral | `lock` + "Your admin connects this" | Connect, `aria-disabled`, tooltip "Ask Riley, your admin" | |

Logos sit on the `--tile` plate (32, radius 8), so a yellow, a red and a blue logo look like one set; in dark mode each logo uses its light tint (`--ld`) so it keeps 3:1 on the tile. The specimen draws monograms in place of real logos.

**Better:** the state lives on the card that has it, the fix is on the same card, and the success path ends on the next useful action (Manage) instead of a toast. Zapier shows connected; Raya shows when it last synced and what broke.

---

## 6. Artifact card

### 6.1 Current Raya
`Cards.jsx:30-42`, `Artifacts.jsx:74-75`, `cards.css:17-31`. A live iframe scaled to 50% (unreadable 6px text), an inverse black icon tile, "just now" in the top right, no pin, no refresh, no AI mark on Raya-made artifacts.

### 6.2 Benchmark
Claude's artifact gallery and Vercel templates both show a rendered preview above a title; Notion's gallery lets the preview be the page's own content; the App Store's cards use art direction rather than screenshots. Vercel and Claude previews are images, which go stale and are illegible at thumbnail size.

### 6.3 Raya target
- **Shell (Critic).** The artifact card now uses the same three zones as every card: header (type tile 32, title, subtitle "Dashboard · Team", provenance tag "Made by Raya" in the chip slot, overflow), body = the poster stage, footer (meta left: freshness or sharing; right: Refresh or Retry, Pin). The old 76px foot that mixed title, meta and actions is gone.
- **Stage** fills the body (about 116 tall) on `--surface-sunken`, padding 12 16 0. The **poster** (`ArtifactPoster`, PLAN 8.2) is drawn from the artifact's data (no title: the header carries it): the KPI in Geist Mono 20/24, the delta with an `arrow-up` or `arrow-down` glyph in `--success-fg` or `--danger-fg` (never colour alone), a 10/12 label, and a 44px strip: bars where past periods are `--chart-1` at 28% and the current period at full strength (so the eye lands on now), or a 2px line. `--poster-shadow`, radius 8, cut off by the stage edge.
- **AI provenance:** "Made by Raya" provenance tag (`magic-star` 12, `--ai-gradient-text` 12/700 on `--ai-bg-subtle`) in the footer provenance slot (round 3). Artifacts are not AI-stroked: they are documents the user keeps (the same reason an accepted knowledge draft turns plain, PLAN 8.5 S3).
- **States:** default; hover (poster peeks -4px in 200ms, pin appears); pinned (`star` bold, stays visible, spring on toggle, tooltip flips Pin and Unpin); shared (`people` 12 + "Shared with team"); refreshing (refresh glyph becomes a spinner, poster dims to 45%, meta "Refreshing", then the numbers change, the poster returns, a tick shows for 1200ms, meta "Updated just now"); stale (`clock` + "Data from 5 Dec", Refresh ghost); refresh failed (last good poster stays, `warning-2` + "Refresh failed" in `--danger-fg`, Retry ghost); selected; loading (stage and foot hold their size).
- **Better:** a readable, themable, instant poster beats a scaled iframe and a stale screenshot, and the card says how fresh the numbers are, which neither Vercel nor Claude do.

---

## 7. Knowledge item

### 7.1 Current Raya
`KnowledgeBase.jsx:90-108`; `knowledge-1440.png`. "Missing" is a faint grey label, every card has a full outline Add, editing swaps in a form with a solid primary Save, and AI-drafted facts do not exist as a state.

### 7.2 Benchmark
Notion's empty properties show a muted "Empty" placeholder you click into; Linear's empty project descriptions invite in place ("Add description..."); Claude's project knowledge shows files with a quiet "Add content" tile. None of them proposes the content for you.

### 7.3 Raya target

| State | Stroke, chip | Body | Footer |
|---|---|---|---|
| Missing | neutral; dashed chip `add` + "Missing" | what it is and the consequence ("Raya cannot answer pricing questions until this is here.") | "Not used yet"; Add (tonal, `add`) |
| Editing | neutral | inline textarea, focus ring `--ring` plus 3px 18% halo | word count in mono; Cancel (ghost, `Esc`), Save (tonal, `⌘↵`) |
| Saving | neutral | textarea stays | Save label rolls to "Saving" |
| Added | chip springs "Missing" to "Added" (`tick-circle` bold) | the text, plain | "Raya answers from this now"; Edit (ghost) |
| Draft by Raya | `--ai-stroke`, header band, provenance tag "Draft by Raya" | evidence quote with the `--ai-border` rule, source line "From 6 emails and 2 calls" | "From 8 sources"; Discard (ghost), Use draft (tonal) |
| Accepted | AI stroke and band fade out (150ms), chip becomes "Added" | the text, plain (PLAN 8.5 S3: confirmed data is plain forever) | "Yours now. Raya answers from this" |
| Out of date | neutral | | `clock` + "Checked 92 days ago"; Review (outline) |
| View only | locked | "Only managers and admins can see these facts." | `lock` + "Managers only"; Ask for access (ghost) |

**Better:** the empty state does the work (Raya drafts it from evidence), and accepting it visibly removes the AI frame, which teaches the four value states without a tooltip.

---

## 8. Automation card

### 8.1 Current Raya
`Automations.jsx:18, 69, 76, 96, 105-106, 344, 361, 870-871`; `automations-1440.png`. A green "Running" chip on most cards, Review and Open as identical buttons, Resume rendered only when paused, the trigger as an eyebrow icon at 14px.

### 8.2 Benchmark
Zapier's Zap list shows an on/off toggle and the app icons in sequence; Make's scenario tiles show app bubbles, a schedule, and a play control; Linear's automations (triage rules) are plain rows. They all treat running as a setting (toggle). Raya treats it as a transport state: pause is reversible, visible and immediate.

### 8.3 Raya target

| State | Stroke, chip | Body | Meta | CTA |
|---|---|---|---|---|
| Running | neutral, none | what it does | "Ran 2h ago" | Pause (ghost, `pause`, `P`) |
| Running now | `--ai-stroke`, `t-ai` Working | present tense ("Comparing 12 close dates with buyer replies.") | working spark + "Step 2 of 4" + clock | Stop (ghost, `stop` bold, `Esc`) |
| Needs you | warn | "The last run found 4 changes to review on 3 deals." | "Ran 08:00" | Review 4 (tonal, `A`) |
| Paused | neutral, `t-neutral` Paused | | `pause` + "Paused since 4 Dec" | Resume (tonal, `play`) |
| Draft | neutral, `t-neutral` Draft | | "2 of 4 steps set" | Finish setup (outline) |
| Failed | danger | cause and safety | "Failed 07:00" | Skip run (ghost), Retry (outline) |
| Template | neutral | what it does | "3 steps · about 6 credits a run" (mono) | Use template (outline) |

The identity tile shows the trigger (`video` for meeting ends, `clock` for schedule, `flash` for signals and webhooks). Pause morph exactly as the agent card (4.3); after a pause, a toast says "Follow-up draft paused. Nothing runs until you resume." with Undo. Resume clears the chip (scales out) and rolls the meta to a tick + "Running. Next on trigger".

**Better:** no toggle to misread, no green wall; the one control morphs in place and the card tells you what pausing means.

---

## 9. Add tile

Dashed 1px `--border-strong`, radius 12, same height as its siblings, centred 32 plus tile and a 13/600 label with its key ("Add an agent `N`"). Hover: border turns solid `--control-line`, fill `--muted`, the plus rotates 90deg (200ms `--ease-enter`). Press .99. Only in owned sets (agents, automations), never in catalogs (PLAN 7.B).

---

## 10. Home feed row ("From your team")

### 10.1 Current Raya
`Today.jsx:36-53`, `List.jsx:27-41`; screenshots 6, 13. 40px rows, the agent face with a state dot that has no word, the title as an underlined button, a bare count on the right, one sentence in the agent's voice clipped to one line, no action from Home, no motion when an item leaves.

### 10.2 Benchmark
Linear's Inbox rows: avatar, title, one-line snippet, time on the right, instant hover, `J` `K`, and actions on keys (`E` to mark done); Superhuman and Gmail reveal row actions on hover over the timestamp's place; Raycast rows carry a right-side accessory and the keyed primary action. Claude's recents list is quiet text rows. None of them lets you complete an approval from the row with a visible undo window.

### 10.3 Raya target
- **Anatomy (56):** face 32 with a 12px state badge (`--warning-solid` needs you, `--ai-solid` working, `--success-solid` done, `--danger-solid` failed; 2px knock ring), title "Sachin · NY AI startup CTOs" (name 600, job 500 muted), one line in the agent's voice, trailing pair, chevron.
- **Trailing pair:** at rest an AI count badge (`--ai-bg-subtle`, `--ai-fg`, mono, PLAN 8.5 A7); on hover or focus it crossfades to the row's verb ("Approve 3" tonal with `A`, or "Review" outline). Both live in one grid cell, so nothing shifts. The chevron nudges 2px.
- **States:** needs you; hover and focus (action revealed); working (working spark + "Working" in `--ai-fg`, present tense, mono clock); AI proposals (CRM logo tile, count, Review); new (row fades from `--just-changed` over 1200ms, "New" tag for 5s); failed (`warning-2` + "Gmail stopped" in `--danger-fg`, what is safe, Retry ghost); receipt (after approve, below); cleared (the list card is replaced by "Nothing waits for you", top aligned, no praise).
- **Approve flow:** click or `A`: the button presses (scale .98), after 300ms a spinner replaces the label (width locked); on success the row content crossfades to the receipt: `tick-circle` bold, "Sent 3 emails", "to Aisha, Leo and Nora", a 14px countdown ring, mono seconds, Undo (ghost, `⌘Z`). The section count rolls 13 to 10. The ring pauses while the pointer or focus is on the row. At 0 the row fades (100ms) and collapses (200ms), focus moves to the next row. Undo restores the row with the 1200ms highlight and focus on its title.
- **Better:** the decision, the receipt and the undo window all happen in the row you were reading, keyboard included; Linear has the keys, Gmail has the hover actions, neither has the honest countdown.

---

## 11. Task row

### 11.1 Current Raya
`Today.jsx:58-95`, `tasks-1440.png`; screenshot 6. Native checkbox, completion is instant and silent apart from a toast, three-line meta with a `<br/>`, the due date in red with no glyph, priority as `read-chip` with a coloured dot.

### 11.2 Benchmark
Things and Todoist (observed): the check fills, a tick draws, the row lingers briefly, then leaves, with Undo; Linear's issue rows: status icon as the leading control, priority as an icon, due date turns red with an icon; Apple Reminders: the circle fills, the row stays until you leave the list.

### 11.3 Raya target
- **Anatomy (56):** checkbox (18 box in a 32 hit area, radius 5, 1px `--control-line`), title 14/600, meta "Acme Corp · Platform expansion · Today 17:00" (mono for clock times), trailing: hover actions (Snooze `timer`, `S`), priority chip.
- **Priority:** Urgent `t-danger` with `flag` bold 12; High `t-warn` with `arrow-up` 12; normal shows nothing.
- **Due:** overdue in `--danger-fg` with `clock` 14 and words ("2 Dec, 6 days late").
- **States:** default; hover (Snooze appears, chevron nudges); overdue; done (box fills `--primary`, tick springs .5 to 1 in 300ms, strike line scales 0 to 1 from the left in 200ms after 60ms, text to muted); leaving (after 700ms: fade 100ms, collapse 200ms, count rolls, focus to next, toast "Task done." with Undo); snoozed (`timer` + "Back tomorrow 09:00"); suggested by an agent (AI tile with `magic-star`, "Suggested by Sachin" in `--ai-fg`, Dismiss icon `R` and Add task tonal; no checkbox until it is yours); focus-visible (2px inset ring); selected (Shift-click, `--selected` fill); read only (`aria-disabled` checkbox, `lock` + "Only Taylor can close this").
- **Better:** the tick, the strike and the exit are one 1 second gesture with a real undo, and AI-suggested tasks cannot be ticked before they are accepted.

---

## 12. Meeting row

### 12.1 Current Raya
`Today.jsx:84-93`; screenshot 6. Time buried in the meta, a blue "next" dot, the next meeting always expanded, a settings switch for Record.

### 12.2 Benchmark
Google Calendar and Cron (Notion Calendar) lead with the time; Cron shows "In 8 min" and a Join button that becomes primary near start; Linear's cycle rows keep the date column fixed; Zoom and Otter use a red record dot only while recording.

### 12.3 Raya target
- **Anatomy (56):** a 44px time column (start in Geist Mono 13/600, duration 12 muted), title, meta (company, stage, amount in mono), trailing: attendee stack (24px initials, 5px overlap, knock ring, "+1" in mono), Record toggle, Join, expand.
- **States:** upcoming (Record ghost); starting soon (chip "In 8 min", Join outline with `video`); live (3px `--brand-solid` bar at the left edge, "Now" brand chip with a static dot, "22 min left", Join tonal, Record shows "Recording" in `--danger-soft`); expanded (chevron rotates 180, participants panel opens with rows 0fr to 1fr and a 4px fade); past with notes ("Notes by Raya" in `--ai-fg` with the mark, "3 next steps, 1 date change", Open notes ghost); cancelled (strike, muted, who cancelled and when).
- **Record toggle (C1 transport):** `aria-pressed`. Off: `record-circle` linear + "Record". On, before the meeting: `record-circle` bold in `--rec` + "Will record" on `--secondary`. On, during: "Recording" on `--danger-soft`. Icon scale-crossfades with a spring; label rolls.
- **Better:** time first, Join when it matters, recording as a visible commitment rather than a hidden setting.

---

## 13. List item (generic `ListRow`)

- **Anatomy (44 one-line):** leading 24 (tile radius 6 with a 14 glyph, avatar, or checkbox), title 14/500, meta 13 muted on the same line, trailing actions (Copy link `⌘C`, More `.`) revealed on hover or focus, trailing value in mono 12.
- **States** (specimen 7.7): default; hover (`--row-hover`, instant; actions fade in 100ms); pressed (`--row-press`); focus-visible (2px inset `--ring`, passes 3:1 on every fill); selected (`--selected`, leading tile turns to a `tick` on `--brand-soft`); disabled (`aria-disabled`, muted title, tile at 60%, no actions); loading (tile and two bars, fixed widths per column).
- **Keyboard:** one Tab stop per list, arrows or `J` `K`, `Enter`, `X` select (in non-task lists), Shift plus arrows extends, `Esc` clears.
- **Two-line variant (56)** is what feed, task and meeting rows extend. One leading slot, one title line, one meta line, one trailing cell: anything more opens a sheet.

---

## 14. Icons used (Iconsax, drawn on the 24 grid with a 1px stroke in the specimen)

| Use | Iconsax | Style, size |
|---|---|---|
| Overflow | `more` | linear 16 |
| Card arrow, row chevron | `arrow-right`, `arrow-right-3` | linear 16 |
| Collapse, expand | `arrow-down-1` | linear 16, rotates 180 |
| Agent identity | teammate face (not an icon) | 32 |
| Trigger: meeting, schedule, signal | `video`, `clock`, `flash` | linear 18, bulk on hover |
| Knowledge | `book-1` | linear 18, bulk on hover |
| Artifact type | `chart-2`, `document-text` | linear 16, bulk on hover |
| Needs you | `user` | bold 12 in chips |
| Paused | `pause` | bold 12 in chips, in meta (`--state-paused`) and in buttons (C1 transport; the linear outline read as two empty boxes, Critic) |
| Resume, play | `play` | bold 13 in buttons, 1px right optical nudge (C1 transport) |
| Stop | `stop` | bold 12 in buttons, chip and meta (C1 transport) |
| Failed | `close-circle` | bold 12 |
| Done, added, synced | `tick-circle` | bold 12 and 14; linear 16 in buttons |
| Draft, edit | `edit-2` | linear 12 and 16 |
| Missing, add | `add` | linear 12, 16, 18 |
| AI provenance | `magic-star` | linear 12 to 14, `--ai-solid` |
| Locked | `lock` | linear 14 |
| Retry, refresh | `refresh-2` | linear 16, spinner while busy |
| Pin | `star-1` | linear 16, bold when pinned |
| Shared | `people` | linear 12 |
| Snooze | `timer-1` | linear 16 |
| Priority | `flag`, `arrow-up` | bold 12, linear 12 |
| Record | `record-circle` | linear 16, bold when on |
| Join | `video` | linear 16 |
| Copy link | `copy` | linear 16 |
| Error inline | `warning-2` | linear 12 to 14 |
| Undo | `undo` | linear 16 |

Bold appears only for 12 to 16px on-states inside chips and transport glyphs, matching C1's ruling.

---

## 15. Component API sketch (for the build)

```ts
<CollectionCard
  href="/agents/sachin" title="Sachin" subtitle="Outbound prospector"
  identity={<AgentAvatar id="sachin" size={32} />}           // or <Logo/>, or <Icon name="clock" swapToBulk/>
  tone="neutral" | "ai" | "warning" | "danger"               // stroke
  chip={<StatusChip state="needs-you" />}                    // optional; or <AiProvenance by="Raya" kind="draft"/>
  body={<Block.Text>Drafted 3 first emails...</Block.Text>}  // one block from the kit
  meta={<Meta icon="clock">Waiting since <Num>09:12</Num></Meta>}
  actions={[<Button variant="tonal" shortcut="A">Review 3</Button>]}  // max 2, never solid (lint)
  menu={items} selectable selected onSelect busy disabledReason
/>
<CollectionGrid layout="owned" | "catalog" | "preview" selectable label="Agents">...</CollectionGrid>
<ArtifactCard poster={<ArtifactPoster data={...} />} ... />
<ListCard label="From your team" roving>
  <FeedRow agent="sachin" state="needs-you" line="..." count={3} onApprove={...} />
  <TaskRow ... /> <MeetingRow ... /> <ListRow ... />
</ListCard>
```

Tests: `tests/component-reuse.test.mjs` fails on a card outside `CollectionCard`; a lint fails on `variant="default"` inside a card footer; `tests/keymap.test.mjs` gains rows for `A`, `X`, `P`, `E`, `.` in grids and lists.

---

## 16. Open questions

1. Accept `--ai-stroke` (soft vertical derivative of `--ai-gradient`) on AI-authored cards and live agent work, as C1 Q3 and the chat v2 reference also propose? One ruling for all clusters.
2. Grid vertical gap 24 in labelled galleries, or keep PLAN's 16 everywhere?
3. The feed row's approve verb: "Approve 3" directly from Home (specimen), or "Review" that opens the chat at the approval (today's behaviour)? The specimen shows both: Sachin approves in place, Record changes reviews.
4. Task selection by Shift-click only (so `X` stays "done"), as specified, or a separate selection mode?
5. All specimens share palette v4.2.1 and the workshop component aliases.

## 17. Sources

- Linear, Behind the latest design refresh: https://linear.app/now/behind-the-latest-design-refresh
- Linear, How we redesigned the Linear UI: https://linear.app/blog/how-we-redesigned-the-linear-ui
- Raycast API, List and Grid: https://developers.raycast.com/api-reference/user-interface/list , https://developers.raycast.com/api-reference/user-interface/grid
- Vercel templates and Geist: https://vercel.com/templates , https://vercel.com/geist/introduction
- Notion, Galleries: https://www.notion.com/help/galleries
- Apple HIG, Motion and Collections: https://developer.apple.com/design/human-interface-guidelines/motion , https://developer.apple.com/design/human-interface-guidelines/collections
- Anthropic, Projects and Artifacts: https://support.anthropic.com/en/articles/9517075-what-are-projects , https://support.anthropic.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them
- Zapier apps and Make integrations directories: https://zapier.com/apps , https://www.make.com/en/integrations
- React Aria GridList (roving rows, typeahead): https://react-spectrum.adobe.com/react-aria/useGridList.html
- Claude.ai, App Store, Things, Todoist, Cron, Superhuman, Zapier and Make tile hover: observed product behaviour, not fetched pages; values marked observed are approximate.

---

## Critic

Critic pass, 7 Dec 2026. Method: read the spec and `chat/v2/02-card-shell-reference.md` (`chat/v2/03-spec.md` still does not exist, so the five card rules are applied as stated in the brief plus §9 of the shell reference), read `c1-actions.md` (source of truth for transport, job controls and the Undo countdown), opened the specimen in headless Chrome at 1440 in light and dark, drove every stateful control with puppeteer (Pause, Resume, Stop, Restart, Retry on all 5 failed surfaces, Use draft, Discard, Add, Save, Undo by click and `⌘Z`, Load, Refresh, Approve, the `P`, `R`, `Esc`, `A` keys on focused cards), and ran a computed contrast audit over every rendered text node in both modes. Zero console errors before and after.

Screenshots after fixes: `shots/c7-cards-critic-light.png`, `shots/c7-cards-critic-dark.png` (1440 x 2200), plus `shots/c7-cards-critic-light-full.png` and `shots/c7-cards-critic-dark-full.png` (1440 x 5940, every section). The original `c7-cards-*` shots show the pre-critic state.

Severity: S1 blocks the user's acceptance criteria; S2 a clear defect against them or against a house rule; S3 polish or a decision to record.

### Findings and changes

| # | Sev | Finding | What changed |
|---|---|---|---|
| 1 | S1 | **Commit inside a card had no footer receipt, and Undo reloaded the whole page.** "Use draft" fired a toast whose Undo called `location.reload()`, wiping every other state in the specimen. Rule 4 says the footer's left zone carries the outcome with the Undo countdown; C1 specifies that countdown | New `undoWindow()`: on Use draft, Discard and Save, the footer meta rolls to tick + fact ("Added to knowledge", "Draft discarded") + 14px ring + mono seconds, the actions roll to ghost Undo with `⌘Z`. One 100ms clock drives ring and seconds; pointer on the card or keyboard focus (`:focus-visible`) inside it pauses it (a mouse click that lands focus on Undo does not freeze it). Undo restores the exact prior card (stroke, band, chip, quote, buttons) with the 1200ms just-changed flash and focus back on the trigger. At 0 the footer settles ("Yours now. Raya answers from this", Edit ghost). The 7.1 AI-authored card is now live with the same handlers |
| 2 | S1 | **Dead state-changing CTAs.** Retry (shell, agent, automation, feed row, artifact), Stop (with an `Esc` cap that did nothing), Skip run and the artifact Refresh had no handler, so error to recovered and running to stopped were not reachable | Retry: aria-busy at once, spinner after 300ms ("Retrying"), then the danger stroke fades, the chip scales out, the body states the outcome ("Sent the last 3 invites. All 5 are out.") with the just-changed flash, meta rolls to tick + "Ran just now", the CTA morphs to tick "Ran again" for 1200ms and fades; siblings fade. Feed row: badge morphs to the done glyph, the line crossfades to "Back on". Stop: spinner "Stopping", AI stroke fades, chip "Stopped" (`stop` bold), body "Stopped by you. Step 1 is kept, nothing else changed.", button morphs to outline "Restart" with key `R` (key caps are now a swap stack too). Restart runs "Starting" back into Working with a fresh clock. `Esc` and `R` work on the focused card. Stale and refresh-failed artifacts refresh through the same flow ("Updated just now"). Navigation CTAs (Review, Manage, Details, Join) now confirm where they go |
| 3 | S1 | **Pause and play icon representation.** Buttons used linear `pause` and `play` at 16 with a plain scale swap: the hollow pause read as two empty boxes, and it contradicted C1 (bold transport glyphs at 16 and under, rotate swap). The meta used the same hollow glyph | All pause, resume and stop controls (agent, automation, scene) use C1 transport: `pause` bold 12, `play` bold 13 nudged 1px right, `stop` bold 12, rotate swap (out rotate 90deg scale .4 in 100ms, in from -90deg in 200ms `--ease-enter`). Paused and stopped meta glyphs are bold 12 in `--state-paused` (4.50:1 light, 6.50:1 dark). `P` now visibly presses the button before it morphs |
| 4 | S2 | **Header not a segregated zone (rule 2).** Header and body ran together; only the footer had a rule, and only AI cards had a band | Every card header is its own zone: 12px bottom padding and a 1px `--border-soft` hairline (AI cards keep the band above it). Heights +4: 180 / 200 / 232. The grid now reads header, body, footer at a glance, as the CardShell and chat v2 K5 do |
| 5 | S2 | **Artifact card broke the shell grammar.** Poster on top, then a 76px foot mixing title, meta and actions; no header zone, no footer zone, no provenance tag in the header. Its meta could not even update (the refresh handler targeted `.cc-foot` which the artifact did not have) | Rebuilt as header (type tile 32, title, subtitle, "Made by Raya" provenance tag, overflow) / body (poster stage; poster title dropped as the header carries it) / footer (freshness or sharing left, Refresh or Retry and Pin right). Refresh now rolls the footer meta. Loading skeleton matches all three zones |
| 6 | S2 | **Feed row state by colour alone (WCAG 1.4.1).** The 12px badge on a face was amber, green or red with no glyph and no text equivalent | Badges carry an 8px glyph (needs you `!`, done tick, failed cross; working keeps the word "Working" in the line) in `--badge-ink` (white light, `#1B1410` dark; 3.77:1 to 10.29:1). Each row link gets a visually hidden state (", needs you"). These micro glyphs are drawn, not Iconsax (Iconsax has no 8px set) |
| 7 | S2 | **Loading to loaded was not designed or reachable.** Only a static skeleton existed | 7.1 Loading cell has Load and Replay. Skeleton and real card share one grid cell: skeleton fades out (100ms `--ease-exit`), the card fades in and rises 4px (150 / 200ms, 40ms late), no reflow; the hidden layer is `inert`; reduced motion is opacity only. Added to §2.3 |
| 8 | S2 | **Working clocks were frozen,** so a "live" card looked dead and "the clock freezes on pause" was not visible | Clocks tick each second on cards with the AI stroke and on working feed rows; pause or stop freezes them (the stroke leaves) |
| 9 | S2 | **Locked cards dropped out of keyboard order,** contradicting §2.4 ("stay focusable and say why") | Roving now includes `aria-disabled` cards; `Enter` explains the lock |
| 10 | S2 | **`A` on a focused card did nothing** although Review 3 and Use draft show an `A` cap | Grid `A` presses then fires the card's `A` CTA |
| 11 | S3 | Middle-dot separators measured 1.5 to 1.7:1 | Decorative; now `aria-hidden`. Every remaining text pair passes 4.5:1 in both modes (computed over all rendered text nodes) |
| 12 | S3 | Footer receipt repeated the chip ("Added" twice) | Fact is specific: "Added to knowledge" |
| 13 | S3 | Long titles truncate early in 4 columns ("Funding signal to mee...") because the resting chip sits in the overflow's reserved slot | Not changed (any fix reflows the header on hover). Recommendation: at 4 columns use the short object name as the title ("Funding signal") and keep the trigger in the subtitle |
| 14 | S3 | **Collapse (rule 2)** is absent on collection cards | Recorded adaptation: grid cards are fixed-height objects, so they carry no collapse; collapse belongs to cards that stack in a column (chat, the Home rail). When a rail card collapses it uses the chat shell's chevron tile and header-only rule |
| 15 | S3 | **Refresh failed artifact has no state stroke** (rule 1 says error gets one) | Kept quiet on purpose: the last good data is still valid and nothing needs the user; the footer carries "Refresh failed 08:00" with a glyph and Retry. Revisit if refresh failures need action |
| 16 | S3 | Chat v2 §9.2 R5 sets card CTAs at 32px; C7 footers use C1 `sm` 28 | Open for the lead: one height for every card footer. C7 keeps 28 in dense grids; chat cards may use 32 |
| 17 | S3 | Stop button keeps the width of its widest label, leaving air after the `R` cap in Restart | Accepted (C1 width lock rule: nothing jumps) |

### Contrast measured after fixes (WCAG 2.2)

- Text: computed audit over every visible text node, both modes: 0 pairs under 4.5:1 (large text 3:1).
- New non-text pairs: feed badge glyph on fill and fill on card, light 3.77 (success) to 6.09:1, dark 6.21 to 10.29:1. Paused and stopped glyph 4.50:1 light, 6.50:1 dark. Receipt tick 3.77:1 light, 9.70:1 dark. Ring track is decorative; the mono seconds carry the time.
- Provenance gradient text endpoints on `--ai-bg-subtle` stay above 7:1 light and dark (excluded from the automated pass, checked by hand).

### House rules

No em dashes in the spec or the specimen (grep: 0). Sentence case throughout. No shimmer: the only perpetual motion is the working spark and the skeleton pulse; tick flashes are one-shot. Every new motion uses `transform` and `opacity`, with the colour and `grid-template-rows` exceptions already named in §2.3; every one has a reduced-motion path through the shared tokens.

### Benchmarks, re-judged

- Versus Linear and Vercel: the calm is now equal (neutral cards carry no chip, the header hairline is `--border-soft`) and the state system is richer (stroke, halo, chip, glyph, CTA agree).
- Versus Claude and Vercel artifact galleries: the poster card now shares the shell, so a gallery and a collection grid line up; neither benchmark shows freshness or a quiet refresh failure.
- Versus Things and Linear for commit and undo: Raya's in-card receipt with a pausable ring is the stronger pattern; Things has undo, Linear has keys, neither shows the window inside the object.



## Rules pass

Card anatomy follows the [workshop grammar](README.md) and the latest designer feedback. [Round 4](../HANDOFF/feedback-cards-round4/FEEDBACK.md) · [Round 5](../HANDOFF/feedback-round5/FEEDBACK.md)

- Card headers, bodies and footers share the same width and rhythm. Footers use content-width buttons and selection is a tonal fill with a corner check.
- Narrow specimens stack cards and let long list metadata wrap while keeping the action controls together.

The [component review](qa/REVIEW.md) records the current screenshot set and verification coverage.
