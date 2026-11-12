# Get started: UX and gamification test, 10 Nov 2026

Route: `#/get-started` (Mothi's link `/joioin#/get-started` resolves to the same hash route).
Code: `src/guide.js` (`guideOf`), `src/pages/Guide.jsx`, `src/styles/guide.css`. Ring: profile menu item `Set up Raya` in `src/components/Shell.jsx`.
Method: puppeteer, fresh seed, 2 users (repeat seed via `fresh`, new user via `newUser`), 1440x900 and 390x844.
Screenshots: `tests/.artifacts/get-started-*.png` and `tests/.artifacts/gs-*.png`.
Suite: `tests/get-started.test.mjs` (new). Existing coverage: `tests/flows-footer.test.mjs` section 5.

## What works

- Progress is honest. Ring, bar, "N steps left" and section counts all read `guideOf`. Steps tick from what the user did, never from a click on the row.
- Endowed progress. A new user starts at 1 of 10 ("Create your workspace").
- 1 primary action. The Up next card has 1 primary button. Other rows have a quiet Start.
- Exits. Every open row opens a page or the connect sheet. Browser Back and Escape return to `#/get-started` (test 6, both widths).
- Finish card. At 10 of 10 the page says "Raya is set up" with Go to Home, and `Set up Raya` leaves the profile menu (test 9).
- Mobile. No sideways scroll at 390. Up next button is above the fold. No button under 32px.

## Findings, with evidence

### F1. Dead ends after the inbox-first path (fixed)
New user, Google connected, `#/setup` finished with "Review deals". State: `guideOf` 4/10 `workspace,email,calendar,crm`.
Up next was "Approve a suggested change". Start opened the Approvals drawer: "Nothing waiting. You are all caught up."
Cause: review items are only added when a CRM is connected and deals exist (`findReviewItems` in `src/store.jsx`).
`setup.doneAt` ticks "Bring your deals" without a CRM, so approve, decide and brief could never tick.
Same for "Read your morning brief": `#/brief` showed "Connect your CRM", `brief.issuedAt` stayed null.
Screenshot: `gs-new-1440-13-approvals.png`, `gs-new-1440-15-brief.png`.

### F2. Brief step can not complete with a CRM either, until an agent result is kept (fixed: says so)
New user with HubSpot connected and 7 deals: `brief.issuedAt` null after approving and rejecting. `briefUnlocked` needs a `first_win`, which only a kept agent result gives.
The step sat before "Hire an AI agent" with no hint. Now it reads "Your first brief comes after you keep a first result from an agent." and Start opens `#/agents/explore`.

### F3. Skip for now did not last (fixed)
Repeat seed: Skip moved Up next from "Approve a suggested change" to "Edit or skip a suggestion". Leave to `#/home`, come back: Up next was "Approve a suggested change" again. Skip lived in React state only.

### F4. Skip for now became a dead button (fixed)
After skipping every open step, Up next fell back to the first open step and Skip for now stayed. Clicking it did nothing. Evidence: explore log `SKIP ALL ["Start","Skip for now"] Approve a suggested change`.

### F5. No feedback when a step completes (fixed)
Connecting Google Workspace ticked 2 steps at once (email and calendar). The page only moved the bar. Nothing named what got done. Screenshot before: `gs-new-1440-04-after-email.png`.

### F6. "Today" label on the Up next card (fixed)
The card key read "Today". Nothing about the step is date-bound. Now "Up next", as the code comments and tests already call it.

## Fixes shipped (not committed)

| File | Change |
|---|---|
| `src/guide.js` | Open steps that cannot be done yet get `blocked` (the reason) and an unlock action: Connect CRM, or Agents for the brief. No CRM: approve, decide, brief say "Unlocks when your CRM is connected". CRM but nothing pending: "Nothing waiting yet", no button. |
| `src/pages/Guide.jsx` | Up next picks the first ready step, skipping blocked ones. Skip for now lasts the browser session (`sessionStorage raya_setup_skipped`). Skip shows only when another ready step exists. Steps done since the last visit are named once in the card ("Connect your email and Connect your calendar are done.") and tinted in the list. Card key "Up next". Blocked rows show their reason; a row with nothing to do shows "Waiting". |
| `src/styles/guide.css` | `.setup-guide-just` line and `.setup-guide-step.just` tint (green-50). |
| `tests/get-started.test.mjs` | New suite, 33 checks, both widths. |

After the fix, inbox-first user: Up next goes Connect email, Bring your deals, Edit a field yourself. Approve, decide and brief show Connect CRM.
Screenshots after: `get-started-1440-3.png`, `get-started-390-3.png`, `get-started-1440-5.png`, `get-started-1440-7.png`, `get-started-1440-9-finish.png`.

## Test results

```
BASE=http://localhost:5175/ node tests/get-started.test.mjs
get-started: 33/33 passed, console errors 0
```
`tests/flows-footer.test.mjs`: 69/70. Section 5 (setup ring) all pass. The 1 fail is section 8: `.btn.primary` white on green is 3.20:1, on Confirm upgrade, Start fresh and Start alike. That is the shared button style, not this change.

## Open, not fixed (outside the Get started files, or a product call)

1. "Bring your deals" says "Connect your old CRM or import a spreadsheet." Start opens `#/setup`, an inbox-first wizard with no CRM option. Copy and destination disagree.
2. `#/setup` exits to Home. PageHead back is `/home`; the last step goes to Home or Deals. A user who came from Get started never lands back on it.
3. Deals list for a new user with 0 deals reads "No deals match. Remove a filter or clear the search." There is no filter. "Edit a field yourself" lands here first.
4. 2 checklists for a new user: the Home "Getting started" pill (5 items, `src/components/Onboarding.jsx`) and this page (10 items). Different counts, names and order. A user can be "3 of 5" and "4 of 10" at once.
5. Names drift: menu "Set up Raya", page h1 "Set up Raya", tab title "Raya set up", route `get-started`, Home pill "Getting started".
6. On 390 the sync toast covers the page title and the "steps left" line for about 3s after a connect (`get-started-390-3.png`).
7. Empty bar segments are very faint on white (gray-200). The 10-segment goal reads weak.
8. The approve and decide steps share 1 action: approving in the drawer and then rejecting the next item ticks both. Fine, but "Edit or skip" right after "Approve" feels like a repeat.

## Bigger gamification ideas for Mothi to decide

1. 1 checklist, not 2. Merge the Home pill and this page into 1 list with 1 count. Pick 5 or 10.
2. Reorder by unlock. Put "Hire an AI agent" before "Read your morning brief", since the brief needs a kept agent result.
3. Make the payoff visible per step. After each step, show what Raya now does ("Raya read 6 emails, found 3 possible deals"), using real counts from state. No invented numbers.
4. A finish moment worth having. Today the finish card is text. Options: unlock something real (first brief scheduled, a credits bonus), or a team share ("Ben finished setup").
5. Time to value line. "About 5 minutes left" per step needs measured times: `<TBD: source>`. Do not ship a guess.
6. Return nudges. If setup stalls, the brief or a Home card could name the 1 next step. Needs a rule for when it stops showing.
7. Inbox-first path without a CRM. Decide whether suggestions should come from email alone. Today the prototype needs a CRM for them, so 3 of 10 steps depend on it.
