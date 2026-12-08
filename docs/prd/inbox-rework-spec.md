# Inbox rework build spec (src/pages/Review.jsx, route #/inbox)

Scope: modern path only (`overview`, Review.jsx:87-126). The legacy path (127-137) and `Review()` (48-76) stay frozen behind flags. Nothing was edited.

---

## Step 0. Prerequisites: tokens and extraction

1. **Make Home's variables global.** Copy `--home-edge`, `--home-surface` and `--home-head-wash` out of the Home-only scope (home.css:4-27). Copy the tint and tile colours too (home.css:834-836). Put them in `src/tokens/components.css` as card tokens:
   - `--section-card-edge`, `--section-card-surface`
   - `--section-card-head-wash` (= `--day-head-wash`)
   - `--section-card-tile-bg` (= `--day-head-tile`), `--section-card-tile-ink` (= `--day-head-ink`)
   - Add dark values next to L251-304.
   - Home then reads these new tokens. Its look must not change.
2. **Move `HomeCluster` and `HomeRow` out of Today.jsx.** They are at Today.jsx:38-69 and are not exported today.
   - New files: `src/components/patterns/section-card.tsx` and `src/app/styles/section-card.css`.
   - Move the rules from home.css:236-299, 497-521 and 834-868.
   - Today.jsx imports them back. This is a pure move: Home must look exactly the same.
3. **Turn the composer's segmented look into a shared control.** Source: composer.css:165-224, ui.jsx:606-624, tokens `--seg-*` at components.css:81-89 and 256-258.
   - New files: `src/components/patterns/segmented-control.tsx` and `src/app/styles/segmented-control.css`.

---

## Step 1. Toolbar container: `SectionToolbar`

**Files:** `src/components/patterns/section-toolbar.tsx` and `src/app/styles/section-toolbar.css`. Build it by lifting `ActivityToolbar` (activity-filters.jsx:75-88) and giving it a surface of its own.

```ts
SectionToolbar({
  search: { label: string; placeholder: string; value: string; onChange(v: string): void },
  segments?: { label: string; value: string; options: SegOption[]; onChange(v: string): void },
  dates?: { label: string; value: {start: Date; end: Date} | null; onChange(r|null): void; placeholder?: string },
  scope?: { label: string; onClear(): void },   // replaces the scope banner at Review.jsx:115-118
  count?: string,                                // muted line, e.g. "4 need you"
  actions?: ReactNode,                           // icon buttons only (refresh, export)
  status?: { tone: 'error'; text: string; onRetry(): void }  // partial-load banner row
})
SegOption = { value: string; label: string; count?: number; disabled?: boolean }
```

**Anatomy.** `div[data-section-toolbar]`, laid out as a flex row with wrap.
- **Left:** `CollectionSearch` (collection-controls.jsx:31-47). It has a clear button. Add a "/" shortcut with `aria-keyshortcuts="/"`. Use `flex: 1 100 12.5rem; min-inline-size: 10rem; max-inline-size: 22rem`.
- **After the search:** the `scope` chip (outline, with an x button), then the `count` line. The count is `--type-meta-size`, `--muted-foreground`, one line, ellipsised.
- **Right** (`margin-inline-start: auto`): `segments`, then `dates`, then `actions`. Gap is `--space-inline-sm`.
- **Status row:** if `status` is set, a second row below at full width. Error-soft background, `role="alert"`, with a "Retry" ghost button.

**Surface tokens** (copy CardShell's numbers, not HMS slate):
- Border: `--stroke-1 solid var(--section-card-edge)`
- Radius: `--raya-radius-xl`
- Background: `--surface-glass-strong`
- Padding: `--space-stack-sm` top and bottom, `--space-inline-md` on the sides
- `overflow: visible`, so the date popover is not clipped
- `container: section-toolbar / inline-size`
- Controls are `--button-md` tall (36px), or 40px under `@media (pointer: coarse)`.

**Segmented control** (`SegmentedControl`). Keep the `Segmented` API (ui.jsx:346-359) and add N-option support.
- **Track:** `--seg-track-bg` (tonal, no border), padding `--space-tray`, gap 2px, pill radius, 36px tall.
- **Thumb:** absolutely positioned. Width and x are measured from the active button with `getBoundingClientRect` and updated by a `ResizeObserver`. Background `--seg-thumb-bg`, shadow `--seg-thumb-shadow`. It slides over 200ms ease, has no transition under reduced motion, and is not rendered until the first measure.
- **Item:** `flex: 1 1 0`, padding `0 var(--space-inline-md)`, `--type-meta-size`, medium weight, colour `--muted-foreground`.
  - Active: `--foreground`, semibold. Do not use the agent ink here: filters are neutral.
  - Optional count chip: mono, `--tonal-bg`.
- **Accessibility:** `role="radiogroup"` on the group. Each item is `button[role=radio][aria-checked]` with `data-state`. Arrow keys move, Space and Enter select.
- **Overflow:** with more than 5 options, or when the container is under 32rem, render a `Select` instead.
- Remove the inline `h-[26px]...` classes at decision-activity.jsx:155-159 and the duplicate rules at activity.css:84-93.

**Date filter.** Reuse `DateRangePicker` (date-range-picker.tsx) as it is, with `mode="range"`.
- Hide the label using the sr-only pattern from activity.css:67-73.
- Trigger label format: "12 Nov to 18 Nov". Shown presets: Today, Past 7 days, Past 30 days, This month, plus a custom pick.
- Drop the fixed `inline-size: 16.75rem` from activity.css. Use `min(100%, 17rem)`.

**URL state.** `useActivityFilters` (activity-filters.jsx:20-54) writes `q`, `from`, `to` and `range`. Add `seg` (Needs you and Updates) next to the existing `f` (Decided). Filter on every keystroke and debounce only the URL write, at 250ms.

**Responsive** (`@container section-toolbar`):
- **Under 48rem:** the search becomes `flex-basis: 100%` with no max width. The right cluster becomes `flex: 1 1 100%; justify-content: flex-start`.
- **Under 32rem:** the segments stretch to full width (or switch to `Select`), and the date picker goes full width. This fixes the gap at activity.css:268-274, where `ToggleGroup` was left out.

**Placement.** `[data-overview-part="toolbar"]` becomes a direct child of the canvas, between `nav[data-workspace-tabs]` (Review.jsx:105-112) and `[data-overview-part="inbox-content"]`. There is one toolbar per tab, and it stays visible in the empty, filtered and error states.

---

## Step 2. Card anatomy: `SectionCard`

`SectionCard` keeps CardShell's typed API (card-shell.tsx:54-97) and takes the Today card's look.

```ts
SectionCard({
  as?: 'section'|'article', titleElement?: 'h2'|'h3',
  icon?: IconName, lead?: ReactNode /* Face or Logo instead of the tile */,
  title: ReactNode, facts?: {key; text}[], status?: {label; tone},
  tone?: 'neutral'|'ai'|'info'|'success'|'warning'|'error',
  age?: {at: number; warnAfterDays?: number},
  headerActions?: ReactNode,            // 1 link max, e.g. "Open the run"
  footerMeta?: ReactNode,               // tags: hold reasons, conflict, permission, provenance
  secondaryAction?: CardAction[], primaryAction?: CardAction,
  collapsible?: {defaultOpen: boolean}, // batches only
  busy?: boolean,                       // skeleton
  children
})
```

**Zones** (`data-card-zone`):

1. **Header** (`header.section-card-head`)
   - Top tint: `linear-gradient(to bottom, color-mix(var(--card-intent) 9%), transparent)`. The tone sets `--card-intent`: ai is `--ai-*`, info `--info`, success `--success`, warning `--warning`, neutral `--primary` at 6%.
   - Bottom separator: the fading hairline `::after` from home.css:260-267.
   - **Content, in order:**
     - 32px icon tile (`--section-card-tile-*`, tinted by tone), or `lead`
     - `title`, weight 600, `--type-body-size`
     - `facts`, using `HeadingFacts`, one line, ellipsised
     - `status`, using `HeaderStatusTag`
     - `age` tag, mono, at the far right. It shows "2 days" and turns warning tone at 3 or more days ("Waiting 3 days").
     - `headerActions`
2. **Body.** Padding `--space-card`. Exactly one of these variants:
   - **`SectionCardProse`:** a paragraph and an optional `blockquote` source quote (`--ai-border`, `--ai-bg-subtle`). Clamp to 4 lines, with "Read more".
   - **`SectionCardRows`:** a `ul` of `SectionRow`, which is the extracted `HomeRow`.
     - The stretched `button` opens the item. `tag` and `action` sit above it.
     - Dividers are inset hairlines at 0.6 opacity.
     - Height is `calc(var(--space-10) + var(--space-5))`. Row CTAs have a fixed minimum width, so they line up as one column (home.css:868).
   - **`SectionCardFields`:** a `dl` key-value grid, `minmax(7rem, auto) 1fr`. Labels are meta and muted. This replaces `dl.key-value.key-value-box`, which drew a box inside a box.
   - **`SectionCardChange`:** current value, an arrow, the proposed value, then a source quote. Under 26rem it stacks.
   - **`SectionCardBatch`:** the item pager inside the body.
     - Top row: "‹ i of k ›" plus Remove.
     - Then `SectionCardFields` for To, From and Subject, a clamped email preview, `GroundingBar` and `DraftWhy`.
     - The header row becomes a `CollapsibleTrigger`. **`defaultOpen` is true for the first batch** and false for the rest.
3. **Footer** (`footer`)
   - Dashed top border, as in home.css:842-857.
   - **Left:** `footerMeta`. One tag per hold reason (warning), the conflict line, the permission `why`, the connect-needed prompt, and provenance ("Deal Manager, from Forecast Analyst").
   - **Right:** buttons in this order: reject or skip (ghost), secondary (outline), primary (solid). All use the Raya `Button` at size md. No `.btn` and no full-width stacked buttons.
   - Under 26rem the footer wraps, and the actions take full width with the primary last.

**Surface.** Use the glass override from home.css:503-521: `--glass-surface`, `--glass-edge`, `--glass-shadow`, plus the `::before` sheen at `inset-inline: 12%`.
- Radius: `--raya-radius-soft` with `corner-shape: squircle`.
- `overflow: clip`, and `container: section-card / inline-size`.

**Status and tint rules**

| Item state | `tone` | `status.label` | Footer |
|---|---|---|---|
| Agent draft or batch waiting | ai | "Needs approval" | Skip · Edit · Approve |
| Field change waiting | info | "Needs approval" | Reject · Edit · Approve |
| Conflict | warning | "You changed this" | Approve anyway · **Keep mine** |
| Held | warning | "Held" | one reason tag each |
| Blocked: permission, kill switch, cap | neutral | "Waiting" | disabled primary + `why` |
| Autopilot offer | success | "Offer" | Not now · Save |
| Approved, sending, sent (folded) | success | "Sent" / "Approved" | Undo or Open the run, body collapsed to 1 line |
| Rejected | neutral | "Rejected" | Bring back |
| Update (notice) | info, or warning for connectors | none | 1 action |

**Rules:**
- No card has a `max-width`.
- There are no nested bordered boxes.
- One primary action per card.
- Every card that needs a decision carries provenance: agent `Face` as `lead`, the job as a fact, and "Open the run" as `headerActions`.

---

## Step 3. Per tab

### Needs you (Review.jsx:115-120, `ToReview` 142-191)

| Today | Becomes | Change |
|---|---|---|
| `TodayBars` :254-266 | `SectionCard tone="neutral" icon="chart" title="Today"`, full width above the grid | Remove the "Prepared by agents" `Meter 1/1` (:261). Keep the Approved `MeterStack`. Footer: "4 wait for you. 2 rejected." Delete the trailing "Today." Do not render it when the list is empty (:167) |
| `UnlockCard` :431-455 | `SectionCard tone="success" lead={<Face 32/>} title="Let {agent} send on its own?"`. The body holds `AutopilotProgress` and `ui/radio-group` over `SEND_MODES`. The footer holds "Not now" and Save | Remove `section.card.unlock-card`, `mt8`/`mt12` and the native radios (styles.css:712-714) |
| `QueueBatch` :193-207 + `RunBatch` :271-301 | `SectionCard tone="ai" collapsible` with `lead={Face}`, title = agent or sequence, facts = [job, `n(count, noun)`], status "Needs approval", `headerActions` "Open the run". Body: `SectionCardBatch`. Footer: Skip · Edit · Approve. The `needs` connect rows and the cap link go into `footerMeta` | Remove the mail tile (info-blue), the lone "Open the run" link above the card (:290), and the hardcoded `'email'` noun (:202): the noun is "email" for a run or agent batch and "person" for an enroll batch. Folded state: the same card with the body collapsed to one line, "Sent 12 emails. Replies and bookings land in the run." |
| `EnrollBatch` :311-350 | Same as the run batch. `headerActions` is "Open play" as a link-variant `Button`. `AutopilotProgress` moves into `footerMeta`. The `block` note goes into `footerMeta` as a warning tag | Remove the ghost-vs-link mix |
| `AgentBatch` :354-389 | Same as the run batch. `headerActions` is "Open job". Skip opens a confirm: "Skip 8 emails? You can bring them back from Decided." | Remove the folded line rendered inside the section (unify with the early return) |
| Outbound `ApprovalCard` (OutboundRun.jsx:206-285) | Becomes the body content only (`SectionCardBatch`). Its actions move into the card footer | Remove `.outbound-approval*` and `.spill` (styles.css:803-832, 1644-1708), the `h4` and the forced `.btn.primary` (workspace-overview.css:42-50). Rename the component to `OutboundBatchBody` to end the name clash with components/ApprovalCard.jsx |
| `RecordUpdates` :218-243 + `SuggestionCard` (Suggestion.jsx:67) **and** "CRM updates" `UpdateCard` (Outputs.jsx:333-407) :172-187 | **One** list: one `SectionCard tone="info"` per record. Title = `titleOf(...)` as a link, facts = [object, "3 changes"], `lead` = CRM `Logo`. Body = a `SectionCardChange` per field, each row with its own Reject · Edit · Approve as `sm` row actions. Footer = "Approve all 3" (primary; creates and deletes are excluded) and "Open record" | Merge the `kind==='crm'` updates and `state.reviewItems` into a single `updatesOf` source, so each field appears once (Suggestion.jsx:33). Sort by confidence, low first. Remove the "Record changes" and "CRM updates" headings, `.review-head`, and the 4 `.suggestion` rule sets (crm.css:62, devrev.css:48, geometry.css:17, workspace-overview.css:152-181). Stop using generic `ApprovalCard` here and drop its 560px cap (approval-card.css:2) |
| `DraftGroup` :393-416 + `ReviewDraft` (Outputs.jsx:274-311) | One `SectionCard tone="ai"` per group. `lead={Face}`, title = job, team thread or journey (as a link), facts = [source], `AutopilotProgress` in `footerMeta`. Body: `SectionCardRows` with one row per draft. Title "Email to {name}", meta "{company}", tag "Edited" or "Held". Row action "Review" expands an inline `SectionCardFields` and `SectionCardProse` with sources. Footer: "Approve and send 3" | Remove the `.review-head` + `QueueHeading` h2 and `className="draft-card"`. "Not now" becomes a secondary action that toasts: "Saved. Find it under Decided." |
| Scope banner :115-118 | `SectionToolbar scope={{label: "Batch: {job}", onClear}}` | Remove `[data-overview-part="scope"]` (workspace-overview.css:55-74) |
| `stack16` wrapper :142 | The grid from Step 4 | Remove |

- **Sort:** risk first (conflict, then held, then low confidence), then oldest. This replaces the type order at :140. The autopilot offer is always last.
- **Toolbar:**
  - search over title, recipient, record and agent: "Search requests, people or records"
  - segments: All · Changes · Emails · Other, each with a count. Bookings and LinkedIn are added when those item types exist.
  - date range by created time, default all dates
  - count: "{n} need you"

### Updates (Review.jsx:121, `UpdatesList` Notifications.jsx:55-73)

- **Card:** one `SectionCard tone="neutral" icon="notification" title="Updates"` per day group (Today, Yesterday, "Mon, 7 Dec", using `groupActivityByDay`). Facts: "{n} new".
- **Body:** `SectionCardRows`. Map each `feedOf` item (`{key, at, text, mate?, icon?, tone?, to, act}`) to `SectionRow`:
  - `lead` is `Face` from `mate`, or an icon tile from `icon` in warning tone for `conn:` expired
  - title is `text`, with "{mate.name}: " in bold
  - meta is `rel(at)` in mono
  - `action` is a tonal `Button` labelled `act`
  - `flag` is the unread dot when `at > seenAtOpen`
- **Remove:** `li.notification-row`, the legacy `Icon`/`Face`, `.btn sm`, the legacy `.empty`, notifications.css when used in Inbox, and the overrides at workspace-overview.css:88 and 182-207.
- **Toolbar:**
  - search over `text`, `mate.name` and `act`
  - segments: All · Unread · Jobs (`run:`, `loop:`, `thr:`) · Connectors (`conn:`) · Brief (`brief:`)
  - date range over `at`, default all dates
- No data changes are needed.

### Decided (Review.jsx:122, `DecisionActivity` decision-activity.jsx:122-168)

- **Remove the embedded toolbar** (:154-160) when `embedded`. Inbox renders `SectionToolbar` instead, with:
  - search "Search decisions"
  - segments All · Approved · Rejected, still written to `f`
  - dates using `defaultDays: 30`
- **Card:** one `SectionCard tone="neutral" icon="calendar" title={day.label}` per day group. Facts: `n(rows, 'decision')`.
- **Body:** a `ul` of `DecisionRow` (:93-120). Keep it as a three-column row inside the body. Swap `ul[data-activity-frame]` for the card body, and keep the evidence `Collapsible`.
- **Remove:** `section > h2[data-activity-decision-day]` and the `[data-activity-frame]` borders (activity.css:182-190) when inside Inbox.
- **Vocabulary:** keep "Rejected" and "Bring back". Use them in the Needs you toasts too, and replace "Back in To review" at Review.jsx:537 and 553.
- **Add:**
  - an "Export CSV" icon button in the toolbar's `actions`
  - a "Sent by you, drafted by Raya" fact on sent drafts

---

## Step 4. Width and responsiveness

- **workspace-overview.css:37-41:** delete `max-inline-size: var(--width-record-main)`. Content fills the canvas inside the existing gutter (`--space-page-x`, 14-19). Add `--width-section-max: 90rem` to `src/tokens/layout.css` and apply `max-inline-size: var(--width-section-max); margin-inline: auto` on the canvas only. The masthead, tabs, toolbar and content then share one edge.
- **Content grid:** `[data-overview-part="inbox-content"] { display: grid; gap: var(--space-stack-md); grid-template-columns: repeat(auto-fill, minmax(min(100%, 26rem), 1fr)); align-items: start }`. This is the same pattern as `.action-card-grid` (card-shell.css:37).
- **Full-row spans** (`grid-column: 1 / -1`): the Today summary, batch cards (wide body), day-group cards on Updates and Decided, the empty state and the error state.
- **Single items** that flow 1 to 3 per row: record-change cards, the autopilot offer, draft groups of 3 or fewer.
- **Inside cards**, all breakpoints are container queries on `section-card`:
  - under 40rem the row actions drop under the text
  - under 26rem the footer wraps and the change row stacks
- **No fixed widths** in rem or px except control heights and tile sizes. Remove `.approval-card { max-width: var(--s-140) }` and `--s-*` label widths (`.today-bars-row`, styles.css:1675).

---

## Step 5. States and copy

Shared rules:
- The toolbar stays visible in every state.
- Empty states use `ActivityEmpty` (activity-filters.jsx:90-102), renamed to `SectionEmpty` in patterns. It spans the full row.
- Loading shows 3 `SectionCard busy` skeletons with all three zones as shimmer. Never use a spinner or "Loading" text.
- Errors use the toolbar `status` row with `role="alert"`.

| State | Needs you | Updates | Decided |
|---|---|---|---|
| Empty | Title "All caught up". Body "Nothing waits for you. New requests from your agents show up here." Action "Open Decided" | Title "No updates yet". Body "Finished jobs, sync problems, and your morning brief show up here." No action | Title "No decisions yet". Body "Approved changes, rejected drafts, and sent emails show up here." Action "Open Needs you" |
| Filtered empty | Title "No matching requests". Body "Try another search, filter, or date range." Action "Clear filters" ("Clear search" when only the search is set) | Same, with "No matching updates" | Same, with "No matching decisions" |
| Scoped empty | Title "Nothing waits in this view". Action "Show all" | n/a | Title "No decisions in this view". Action "Show all" |
| Loading | 3 skeleton cards, the first full width | 1 skeleton day card with 4 rows | 1 skeleton day card with 4 rows |
| Load error | Toolbar row: "Some requests did not load." + Retry | "Some updates did not load." + Retry | "Some decisions did not load." + Retry |
| Partial batch | Card footer: "3 of 5 approved. 2 changed since Raya read them." | n/a | n/a |
| Expired | Card status "Expired". Body "This record was deleted. Nothing to approve." Action Dismiss | n/a | n/a |
| Aging | Header age tag "Waiting 3 days" (warning) | n/a | n/a |
| Kill switch | Primary disabled. Footer: "Raya is paused by {name} at {time}. Work waits." | n/a | Undo disabled, with the same line |
| No access | Footer: "You no longer have access to this record." Primary hidden | n/a | Undo hidden |
| Role | Footer: "Needs an admin. You are a manager." | n/a | n/a |
| Connector needed | Footer: "Connect {app} to send." + Connect | Row action Reconnect (already present) | n/a |
| Destructive confirm | Skip a batch: "Skip 8 emails? You can bring them back from Decided." Buttons "Skip emails" and "Keep" | n/a | n/a |

---

## Step 6. PRD gaps and suggested improvements

**Gaps**

1. trust.md:23 and :114 say "no separate review page, bell and drawer". The prototype ships an Inbox page. The agent PRDs say "Notifications: Needs you". The open P0 gap is in cross-cutting.md:226.
2. There is no per-kind card anatomy. cross-cutting.md:162 wants one approval row with kind variants, but no fields are defined.
3. No sort order is written down: risk vs type vs age. cross-cutting.md:254 and trust.md:102 only hint at one.
4. No aging rule appears in the UI, although "unread 3+ days" is a pilot kill rule (chief-of-staff.md:67).
5. The page cannot show these kinds: LinkedIn, booking, create, delete, fact, proposed lead, RFP, post, held capture items. Held capture has no screen at all (capture.md:100). There is also no placement for the Team/Manager queue or for Saved (Not now).
6. The Updates notification policy is missing: priority, grouping, read model, and dedupe against Home "Your day", the bell and the digest.
7. Copy is missing for the empty, filtered, loading, partial-load, expired, no-access and kill-switch states.
8. The vocabulary is split: Reject vs Skip, Not now vs Saved, To review vs Needs you.
9. Date-filter semantics are not defined per tab.
10. Undo on Send has no send-delay window.
11. Two autonomy ladders exist (`AUTOPILOT_AFTER` = 5 vs 10 decisions at 90%).
12. Sources on drafts are P0 gap #1, but they are not an acceptance criterion at card level.

**Suggested PRD changes**

1. Record the IA decision in trust.md: "Inbox is the full-page view of the bell drawer: same items, same keys, tabs Needs you, Updates, Decided". Use that one name in the agent PRDs.
2. Add an "Inbox spec" section to trust.md. It should include the `InboxItem` shape and a table of header, body and footer fields per kind. Use Step 2 of this spec as the template.
3. Sort order: risk (conflict, held, low confidence), then age. Show an age tag from day 2, and warning tone from day 3.
4. Filter semantics by tab:

   | Tab | Date filters | Default range | Segments |
   |---|---|---|---|
   | Needs you | created | All | All, Changes, Emails, Other |
   | Updates | event time | All | All, Unread, Jobs, Connectors, Brief |
   | Decided | decided time | 30 days | All, Approved, Rejected |

5. Add a states table with the copy from Step 5 as acceptance criteria.
6. Fold in the placements for:
   - Team queue: a segment visible to Managers and Admins
   - Saved: a Decided segment "Saved"
   - held capture: a Needs you kind
   - the autopilot offer: a Needs you kind
7. Notification policy:
   - per-user read state stored on the server
   - a group summary past N per type per day ("MQL ready: 20 today")
   - dedupe with Home and the digest
8. Fix the vocabulary to one set: Approve, Reject, Bring back, Not now. Apply it to toasts.
9. Send-delay Undo: a 10 second window after Approve, with the action "Undo send".
10. One autonomy pattern: one progress bar, one threshold rule, one reset rule.
11. Card acceptance criteria:
    - the agent face and run link on every decision card
    - "from {parent}" on hand-offs
    - sources on every draft body
    - a confirm on every bulk skip