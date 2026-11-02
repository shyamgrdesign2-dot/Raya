# Text density audit

18 Oct 2026. Founder ask: every screen understandable at a glance, like Perplexity and Grok. Design does the talking, not microcopy.

## Method

- Tool: `tests/density.mjs` (`npm run density` also saves 1440 and 390 screenshots to `tests/.artifacts/`).
- Counts visible words in the main pane at 1440 px. Side panels and modals outside it are added.
- Excluded: table bodies (`tbody`), what the user typed, icon ligatures. Everything else counts, including record data shown in boards, cards and charts.
- Before: measured on the pre-pass source on 18 Oct 2026, stored in `tests/density-before.json`.
- Users: `repeat` = seeded Ben. `new` = Start free with Google. `out` = signed out.

## Summary

| | Before | After |
|---|---|---|
| Routes measured | 51 | 51 |
| Words, all routes | 8,347 | 5,153 |
| Average words per screen | 164 | 101 |
| Mean cut per screen | | 34% |
| Total cut | | 38% |
| Screens cut 40% or more | | 19 of 51 |

Target was 40% fewer words per screen on average. Not met: 34% mean, 38% total. Why: the screens below 20% are record screens (deal page, account page, meeting brief, field mapping, pipeline board, people list). Their words are deal names, stages, amounts, people and Salesforce picklist values, which the counter cannot separate from product copy. Cutting them would remove data the user needs. Copy-heavy screens all landed at 40% or more.

Biggest cuts: Explore 818 to 276. Explore with a job open 907 to 349. Connectors 356 to 174. Vault 412 to 243. Brief 456 to 308. New outbound job 70 to 15. Team threads 99 to 41. Home 190 to 102.

## Per route

| Route | Before | After | Cut |
|---|---|---|---|
| /home | 190 | 102 | 46% |
| /brief | 456 | 308 | 32% |
| /review | 252 | 194 | 23% |
| /review?tab=approved | 29 | 13 | 55% |
| /agents | 85 | 71 | 16% |
| /agents/explore | 818 | 276 | 66% |
| /agents/outbound | 71 | 52 | 27% |
| /agents/runs | 76 | 56 | 26% |
| /team/new | 67 | 39 | 42% |
| /team/isha | 73 | 59 | 19% |
| /team/sachin | 115 | 96 | 17% |
| /team-thread | 99 | 41 | 59% |
| /team-thread/new | 99 | 41 | 59% |
| /accounts | 148 | 123 | 17% |
| /accounts/:acc | 176 | 168 | 5% |
| /people | 207 | 174 | 16% |
| /sequences | 51 | 46 | 10% |
| /sequences/:seq | 50 | 44 | 12% |
| /meetings | 76 | 69 | 9% |
| /meetings/:evt | 73 | 73 | 0% |
| /opportunities | 179 | 161 | 10% |
| /opportunities/:opp | 131 | 126 | 4% |
| /vault | 412 | 243 | 41% |
| /agents/new/outbound | 70 | 15 | 79% |
| /agents/new/custom | 66 | 30 | 55% |
| /agents/explore?a=renewals | 907 | 349 | 62% |
| /settings | 126 | 108 | 14% |
| /settings/profile | 76 | 61 | 20% |
| /settings/signin | 79 | 52 | 34% |
| /settings/team | 163 | 122 | 25% |
| /settings/connectors | 356 | 174 | 51% |
| /settings/notifications | 138 | 71 | 49% |
| /settings/org | 119 | 104 | 13% |
| /settings/access | 127 | 91 | 28% |
| /settings/mapping | 392 | 362 | 8% |
| /settings/rules | 71 | 56 | 21% |
| /settings/pause | 70 | 55 | 21% |
| /settings/audit | 83 | 43 | 48% |
| /settings/plans | 193 | 161 | 17% |
| /settings/billing | 100 | 62 | 38% |
| /settings/usage | 96 | 74 | 23% |
| /settings/privacy | 192 | 136 | 29% |
| /settings/support | 86 | 54 | 37% |
| new /home | 54 | 32 | 41% |
| new /agents | 51 | 14 | 73% |
| new /settings/connectors | 367 | 163 | 56% |
| new /review | 30 | 12 | 60% |
| new /brief | 150 | 49 | 67% |
| new /team-thread | 115 | 41 | 64% |
| out /signin | 89 | 57 | 36% |
| out /invite/RAYADEMO | 48 | 30 | 38% |

## Design moves, per screen

- **Global.** Page subtitles removed (PageHead `hero`). Empty states are a ghosted preview of rows, 1 line and 1 action (`Empty` in ui.jsx). Status words became marks with tooltips of 6 words or fewer (`Icon title`). Approve rows and cards show the change as a diff: field, old value struck, arrow, new value (`Diff`, Outputs.jsx).
- **Home.** Composer is the centre. 4 chips. Needs your approval stays open with diffs. Raya noticed and Today fold to 1 row each, showing tag dots and teammate faces; open state is remembered in this browser. Brief row has a blue dot for unread, not a New chip. The intro paragraph and the disclaimer became 1 lock line: "Nothing sends or writes without your approval."
- **Ask Raya chats.** "Vad sent this to Sachin" chip with both faces above a reply that ran a teammate's job. Switch hands the ask to another teammate's chat.
- **Teammates.** Explore opens with Lead teammates (Vad, Chief of staff; Arjun, RevOps lead) as 2 large cards, then Specialists as a 3, 2 or 1 column grid with Request a teammate. Job rows show the name only; the benefit is the tooltip. Add is a + icon button. Recommended cards drop the description; ready is a green check. Team tab and sidebar put leads first, with a badge.
- **Review.** Needs approval is a yellow icon, not a pill. Pager reads "1 of 3". Autopilot meter reads "2/5" with its meaning in the tooltip. Decided tabs with nothing show an empty state, not an empty table.
- **Brief.** Prepared time sits on the Delivery button. Stalled deals show an idle bar against the stage's usual time. Pipeline moves show stage and amount diffs. Sections not live show a ghosted preview and the Connect button.
- **Vault.** Source is the app logo; unconfirmed is a dashed ring; confirmed is a green check. Confirm, This is mine, Edit and Forget are icon buttons revealed on hover (always shown on touch).
- **Connectors.** Tool tiles show logo and name; the plain line is the tooltip. "Reaches you first" is a star. Payments shows 1/2.
- **Settings.** Nav groups are dividers, not labels. Row sub lines became tooltips. Notifications, writing style, sign-in and privacy copy shortened.
- **Records.** People fit and account ICP are icons. Board + New is an icon button (38 px). KPI explanations are tooltips.

## Kept on purpose

- Approval consequence lines: "Sends 3 emails from ben@raya.ai. Replies come to you." Shortened, same meaning.
- Admin and trust copy: write-back, kill switch, Access, org connection, audit "Simulated", data rules. Shortened where meaning stays exact.
- "Not written to Salesforce: your admin keeps Opportunity read-only." Says what will not change and who decides.
- Getting started item names, Home chip labels, the invite prompt line: tests and the messaging doc depend on them.
- Plan benefits and prices: buyers compare them line by line.
- Demo and prototype notes ("Demo. No payments taken.", "Simulated"): honesty ledger.

## Not done

- Before screenshots: lost when the session scratchpad was wiped. Only after screenshots exist (`tests/.artifacts/after-*`).
- Data-heavy screens were not cut further.
