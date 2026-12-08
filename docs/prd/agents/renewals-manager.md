# Renewals Manager

Source: "Raya Renewals Manager". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md).

## Purpose

Sees churn coming. Scores the health of every account daily with a reason and source for each part, finds open issues in recent email, flags a champion who went quiet or left, and drafts renewal outreach at 120, 90 and 60 days. Persona: the account lead who notices drift before the customer says a word. Never sends, never changes a contract. Collections dropped (30 Nov).

## Users and jobs

CSMs and account managers who own renewals; CS leaders reviewing risk; teams with annual contracts.

## Functional requirements

1. Daily health for every company with a renewal date, an ARR, or a touch in 180 days. 4 parts in code, each up to 25: recency of last touch, meeting cadence, open issues, champion (no champion on record 5; champion never replied 0). Bands (proposed): Healthy 70+, Watch 40 to 69, At risk under 40.
2. The model only finds open issues in the last 30 days of email, each on a verified quote.
3. Health score and band are Auto by default: applied, logged, undoable; Admin may set Suggest. Every compute kept for trend.
4. Champion silence 30 days drops the champion part, citing the last email; champion left via outside event.
5. Renewal signal at 120 days (rescore), 90 (check-in draft to champion), 60 (renewal note draft); 1 day to catch up. Approve, edit, reject.
6. Renewal risk skill on request: risk level, reasons, save plan.
7. Save plan for every at-risk account (on request today); QBR pack (demo); onboarding and expansion jobs later.
8. Hand the commercial call to the account owner with health, open issues and quotes in one place.
9. Jobs: daily health and renewal signal live; Churn Risk Monitor (8:00, up to 50, 1 credit) on feature branch; others not runnable (Renewals Manager Mon 8:00, Churn Prevention, QBR Manager, Onboarding, Expansion, 2 automations). 5 credits otherwise.

## States and variants

| Surface | States |
|---|---|
| Customers view | at-risk count, renewing soon count, account rows with band, score and parts; empty (no renewal dates) |
| Health field | Healthy, Watch, At risk; part breakdown (points of 25, fact, source); history trend; undone; Suggest mode pending |
| Renewal signal | 120 (rescored), 90 (check-in drafted), 60 (renewal note drafted), snoozed |
| Drafts | waiting, held, sent, rejected |
| Save plan | requested, ready, approved to share |
| Renewal outcome (planned) | renewed, lost, changed |

## Navigation and entry points

Customers page, company Health field, Signals, Notifications, chat ("renewal risk on Acme").

## Edge cases

- 60-day draft created on day 60; approval delay misses the done-when line.
- No renewal date means no signal.
- (ours) Champion role empty on a large ARR account: health penalised to 5 by default; explain.
- (ours) Health Auto write overwrites a CSM's manual band: newer person edit wins.

## Agent hand-offs

Commercial call to account owner; deal risk on new business is Deal Manager's; billing and support signals from Capture.

## Data and events

Company (ARR, renewal date, health score and band), Health score (4 parts, run), Signal renewal due, Outside event, Draft, Renewal risk output, Activity and quote, Support and billing activity, Renewal outcome (planned), QBR pack (planned).

## Decisions recorded in the PRD

Health computed in code so it can be Auto; email and meetings first, no warehouse (3 Dec); 3 steps, 3 moves; renewals before expansion (unlike Rox); drafts only; no collections. Not doing: collections, auto-send, pricing at renewal, expansion first.

## Open questions, gaps, contradictions

(PRD) 4 parts or the demo's 5; draft before day 60; save plan owner (CSM or AE); record renewal outcome; first support or billing app.

(ours) Prototype demo scores 5 parts (seats in use, usage trend, champion, support, onboarding) while backend scores 4; Selling PRD lists renewal steps at 90 days, 6 months and a year. Live health panel exists but is unreachable.

## In the prototype today

Character preset `isha`; `src/pages/Customers.jsx`, `src/health.js`, `src/data/crmViews.js` (demo renewal health with 3 reasons), `src/components/UpsellBrief.jsx`.

## Design-system prerequisites

Health band tag and part meter (4 bars of 25); renewal countdown tag (120, 90, 60); save plan card; trend sparkline; character states `worried` (At risk), `content` (Healthy), `notification` (renewal due).
