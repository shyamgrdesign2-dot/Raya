# Raya component workshop

The specimen pages are interactive and run locally. Use the theme and motion controls at the top of each page. For a stable link, add `?theme=light` or `?theme=dark`. Open the relevant scene to see components together before using the state galleries to inspect an individual control.

| Cluster | Specification | Specimen | Coverage |
|---|---|---|---|
| Actions and transport | [C1](c1-actions.md) | [Open](specimens/c1-actions.html) | Buttons, icon buttons, split actions, groups, key hints, transport, countdown and copy |
| Inputs and forms | [C2](c2-inputs.md) | [Open](specimens/c2-inputs.html) | Text and numeric fields, menus, date and range, search, toggles, choices, inline edit and save |
| Navigation | [C3](c3-navigation.md) | [Open](specimens/c3-navigation.html) | Sidebar, workspace switcher, header, breadcrumbs, tabs, palette, menus and pagination |
| Overlays and feedback | [C4](c4-overlays.md) | [Open](specimens/c4-overlays.html) | Tooltip, popover, hover card, dialogs, sheets, toasts, banners and notifications |
| Data display | [C5](c5-data.md) | [Open](specimens/c5-data.html) | Tables, board, record details, stages, tags, avatars, counts and chart summaries |
| Loading and empty states | [C6](c6-states.md) | [Open](specimens/c6-states.html) | Working marks, progress, step rail, skeletons, empty states, retries and partial results |
| Cards and lists | [C7](c7-cards.md) | [Open](specimens/c7-cards.html) | Agent, connector, artifact, automation and knowledge cards, feed, task and meeting rows |
| Agentic and approval components | [C8](c8-agentic.md) | [Open](specimens/c8-agentic.html) | Approval, proposed values, evidence, decisions, job progress and batch review |

## Component inventory

The inventory maps each pattern to its specification and specimen.

| Component | Owner file | Specimen | Status |
|---|---|---|---|
| Button (5 variants x 6 themes x 3 sizes, slot swap stack, loading, success, error) | [c1 §2](c1-actions.md) | [c1](specimens/c1-actions.html) | Unified |
| Icon button, toggle icon button, copy | c1 §3 | c1 | Unified |
| Button with key hint (kbd inside a button) | c1 §4 | c1 | Unified |
| Split button | c1 §5 | c1 | Unified |
| Button group (attached, spaced) | c1 §6 | c1 | Unified |
| Toggle and toggle group | c1 §7 | c1 | Unified |
| Segmented control | c1 §8 | c1 | Unified |
| Ask entry (the one floating entry) | c1 §9 | c1 | Unified |
| Transport: record capsule, recorder controls, dictation mic, play and pause, send and stop, job controls | c1 §10 | [c1 scene](specimens/c1-actions.html#scene) | Unified |
| Undo button with countdown ring | c1 §11 (ring drawn by `ProgressRing`, c6 §3) | [c1 footer states](specimens/c1-actions.html#footstates) | Unified |
| Text field and the state slot | [c2 §2.4, §3](c2-inputs.md) | [c2](specimens/c2-inputs.html) | Unified |
| Textarea, search, select, combobox, multi-select | c2 §4 to §8 | c2 | Unified |
| Date and date range picker | c2 §9 | c2 | Unified |
| Number and currency, checkbox, radio and radio cards, switch, slider, inline edit cell | c2 §10 to §15 | c2 | Unified |
| Field label, help, messages, form rows, unsaved state | c2 §16, §17 | c2 | Unified |
| Sidebar row, groups, favorites, rail, workspace switcher | [c3 §2 to §5](c3-navigation.md) | [c3 scene](specimens/c3-navigation.html#scene) | Unified |
| Sidebar status card (card shell, sidebar size) | c3 §6 | c3 | Unified |
| Top bar, breadcrumbs, back, page and view tabs | c3 §7 to §10 | [c3 scene 2](specimens/c3-navigation.html#scene2) | Unified |
| Command palette | c3 §11 | c3 | Unified |
| Menu, context menu, menu items | c3 §12 | c3 | Unified |
| Sequence chip ("G then D") | c3 §13 | c3 | Unified |
| Pagination and record pager | c3 §14 | c3 | Unified |
| Tooltip (with arrow) and `Kbd` | [c4 §1](c4-overlays.md) | [c4](specimens/c4-overlays.html#s-tooltip) | Unified |
| Popover | c4 §2 | [c4](specimens/c4-overlays.html#s-popover) | Unified |
| Hover card | c4 §3 | [c4](specimens/c4-overlays.html#s-hovercard) | Unified |
| Dialog, confirm dialog | c4 §4, §5 | [c4](specimens/c4-overlays.html#s-dialog) | Unified |
| Side sheet and peek sheet | c4 §6 | [c4](specimens/c4-overlays.html#s-sheet) | Unified |
| Toast (Undo mirror) | c4 §7 | [c4](specimens/c4-overlays.html#s-toast) | Unified |
| Inline banner, shell banner | c4 §8, §9 | [c4](specimens/c4-overlays.html#s-banner) | Unified |
| Notification row | c4 §10 | [c4](specimens/c4-overlays.html#s-notif) | Unified |
| Data table (sort, column menu, cell states, AI cell, bulk bar) | [c5 §2](c5-data.md) | [c5](specimens/c5-data.html#s-table) | Unified |
| Board column and card | c5 §3 | [c5](specimens/c5-data.html#s-board) | Unified |
| Record header and key strip, key-value list | c5 §4, §5 | c5 | Unified |
| `StatusBadge`, `Badge`, `OptionBadge`, `CountBadge` | c5 §6 | [c5](specimens/c5-data.html#s-status) | Unified |
| Tags and chips (tag, toggle chip, source chip, overflow) | c5 §7 | [c5](specimens/c5-data.html#s-chips) | Unified |
| Avatar and agent face | c5 §8 | [c5](specimens/c5-data.html#s-faces) | Unified |
| Counts, deltas, money and dates, sparkline | c5 §9 to §11 | c5 | Unified |
| Spinner | [c6 §1](c6-states.md) | [c6](specimens/c6-states.html#marks) | Unified |
| Working mark (Raya spark and comet) | c6 §1 + this page §4 | [c6](specimens/c6-states.html#marks) | Unified |
| Progress bar, `ProgressRing` | c6 §2, §3 | [c6](specimens/c6-states.html#bars) | Unified |
| Step list (timeline body block) | c6 §4 | [c6](specimens/c6-states.html#steps) | Unified |
| Skeletons, empty states, error banners and retry, partial data | c6 §5 to §8 | c6 | Unified |
| Collection card (shell for agent, connector, artifact, knowledge, automation) | [c7 §3 to §8](c7-cards.md) | [c7](specimens/c7-cards.html) | Unified |
| Add tile | c7 §9 | c7 | Unified |
| Home feed row, task row, meeting row, list item | c7 §10 to §13 | c7 | Unified |
| Inbox approval row | [c8 §2](c8-agentic.md) | [c8 scene](specimens/c8-agentic.html#scene) | Unified |
| `ChangeRow` (field diff body block) | c8 §3 | c8 | Unified |
| AI value marker, AI suggestion chip | c8 §4, §5 | c8 | Unified |
| Decision card (fix first) | c8 §6 | c8 | Unified |
| Job progress row, agent status | c8 §7, §8 | c8 | Unified |
| Provenance tag | c8 §9 | c8 | Unified |
| Evidence and source card | c8 §10 | c8 | Unified |
| Batch approve bar (also the table bulk bar shell) | c8 §11 | c8 | Unified |
| CardShell anatomy, card schema, body block kit | `chat/v2/03-spec.md` §3 | chat v2 | Owned by chat v2; stroke, chips, footer CTAs and icons follow this page |

**One owner per primitive.** Several clusters drew the same thing. From now on: Tooltip and `Kbd` are c4's (c1 §2 "Tooltip" and c3 §13.3 point here); kbd inside a button is c1's; `Spinner` and `ProgressRing` are c6's (c1 §11 uses them); the Undo button is c1's; `StatusBadge` shape is c5's and the agent state vocabulary is c8's; the provenance tag is c8's (c5's `ptag` is the same component); `Popover` is c4's and `Menu` is c3's; the floating action bar (batch approve, table bulk bar) is c8's.

---

## Component grammar

Use the [v4.2.1 palette](../color/palette.css) and the [designer rules](../build/USER-RULES.md) for implementation. The workshop styles in [raya-system.css](specimens/shared/raya-system.css) apply the same values across the specimens. Manrope and Geist Mono load locally.

- Buttons use five variants, six themes and heights of 28, 32 or 40px. Content defines width. A card footer gives its primary action a tonal fill and puts at most one supporting action beside it. A form or modal puts its solid commit action last. Loading and success reuse the action's existing slot.
- Use 16, 18 and 20px button glyphs at the three sizes. Informative glyphs are solid on borderless tonal tiles. A control uses a linear glyph at rest and a solid glyph when selected, with the boxed close and straight overflow dots as fixed exceptions. Voice levels appear only during recording. Pause, resume, play and stop use their own glyphs in the same slot.
- Cards use a header, body and footer. Use a 32 to 36px borderless tonal tile and an 18 to 20px informative glyph in card headers. Place the title and state on the first line, with quiet owner, source or time details on the second line. Keep timestamps trailing where space allows. Use vertical solid dots for overflow. Place provenance once in the footer. The 0.5 to 1px outer stroke shows along top and bottom and becomes fully transparent across the middle 60% of each side. A tonal selection wash and a check distinguish selected cards. The card body and footer use the plain card surface. A faint radial tint enters from the top near the identity tile, peaks at 6% and fades within 40px. Header and footer dividers share one token. The AI gradient remains on the stroke. A real table keeps field changes horizontally aligned. Use one row per field and give source controls their own column.
- Tags have a tonal fill, a same-hue hairline and a 6px radius. Stage names stay visible beside their sequential tones. Named people use stable initials and a deterministic tint. A profile photo can replace initials after decode. Follow-up suggestions use a fully rounded AI pill. Inline citations use borderless 17px tonal numbers in Geist Mono, with hover and focus previews and a numbered sources list. The user glyph is reserved for an unknown name.
- Tooltips point at their trigger and use a raised dark surface. Dialog header and footer stay pinned as the body scrolls. The footer uses the body surface. A destructive confirmation initially focuses its safe action. Use the shared focus treatment. The composer highlights the full shell when its input or toolbar has focus.
- The layout reserves space for row actions and keeps headings, metadata and controls in separate zones. On narrow screens, inline groups wrap between controls and long data tables scroll in labelled regions.

## Phase 2 implementation

Start from shadcn's Radix primitives and apply the Raya tokens and interaction states. Compose the date-range behavior on shadcn Calendar. Keep the month and year views, selectable bounds, local date formatting and explicit Apply for ranges. Build Raya-specific section cards, approval rows, avatars and evidence patterns on the shared primitives. Use the final loader module for assistant work states.

The [specimen index](specimens/index.html) links to the eight pages. The [review notes](qa/REVIEW.md) record verification coverage and remaining issues.
