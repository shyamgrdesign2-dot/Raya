# List Builder

Source: "Raya List Builder". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md).

## Purpose

Decides who the team works first. Keeps 1 ranked list: every lead scored 0 to 100 on fit and engagement, with the reason for every point and an owner; tells the owner when a lead is ready; picks 5 focus accounts every Monday. Never sends and never marks MQL on its own. The only agent whose core job needs no approval (its output stays inside Raya).

## Users and jobs

SDRs and AEs work the list; sales and RevOps leads set the ICP and scoring rules.

## Functional requirements

1. Score in code: fit 0 to 50 (ICP: industries, countries, size, each a third, unknown counts half; seniority keywords), engagement 0 to 50 (email replies, meetings, forms, page views, pricing views) with caps per event type and a 14-day half-life; 30 days inactive costs 5 points; nightly decay.
2. Reason lines carry signed points and sum exactly to the score.
3. First score is a baseline and never alerts. Page views rescore at most once a minute.
4. MQL line 60: alert once per crossing, at most 20 a day per owner then a summary line; re-arm only after dropping 10 below and not within 14 days.
5. Mark as MQL is a person's normal edit with Undo; the alert clears.
6. Rules changes bump a version; the sweep recomputes every older score.
7. Leads list Score column sorted best first with time computed and rules version; "Why this score" panel per person (live).
8. Look-alike lists from won deals, 5 focus accounts each Monday, net-new and ICP lists from public sources or a file (templates only).
9. Hand-off of hot leads to Outbound Prospector or the deal owner with score and reasons; unscored leads blocked from Outbound Prospector (demo).
10. Bought lists import enriched fields as unverified until a call confirms (Cashfree ask, not built). Exporting a list or writing to another CRM needs approval.
11. Templates: Weekly Company Prioritization (Mon 8:00), Top Net-New Companies (Mon 8:30), Lookalike Companies (Run now), ICP List Builder (Run now), lead scoring per inbound lead (signal). 5 credits per record. None runnable as jobs.

## States and variants

| Surface | States |
|---|---|
| Score column | scored, unscored, recomputing (rules changed), thin ICP (fit at half) |
| Why this score | fit and engagement lines with points, decay line, MQL ready badge, marked MQL with Undo |
| MQL alert | single, summary ("20 more"), cleared |
| Focus accounts (planned) | 5 picks with the won deals they resemble, open, hand off |
| ICP setup | empty (prompt to set), partial, complete, preview before save |

## Navigation and entry points

Leads list, person page, Signals (MQL ready, back on website), Settings scoring rules and ICP, job page.

## Edge cases

- No ICP: every lead looks average.
- (ours) Lead with no owner crosses MQL (open question: who owns it).
- (ours) Rules version change while a rep reads the panel: show "updated" refresh.

## Agent hand-offs

Receives people who fit from Content Scout; hands hot leads to Outbound Prospector or deal owner; separate from Inbound Responder qualification.

## Data and events

Lead score (1 row per person, derived, no history), Scoring rules (versioned, proposed defaults), Ideal customer profile, Signal MQL ready, Look-alike list and focus accounts (planned), shared Agent, Job, Run.

## Decisions recorded in the PRD

Score in code, no model; show every point (against Rox's Good or Bad Fit); caps per event; MQL is a person's call; alert noise limits; bought lists unverified. Not doing: model scores, auto-MQL, a data steward approving tiers (Nevara); later: multiple enrichment vendors, company scores apart from people, merchant lists by line of business, MCC and GMV band.

## Open questions, gaps, contradictions

(PRD) Is 60 right or tuned per workspace in onboarding; look-alike source (records or paid data); merchant lists in v1; owner of an ownerless MQL.

(ours) Prototype has a company-level ICP fit field (`raya.fitScore`) but no person-level score panel; MQL alert caps exist in Selling and here with the same numbers (good) but no shared spec of the summary row. 0 of 5 templates run; points untested against won deals.

## In the prototype today

Character preset `naina`; `src/crm.js` (`raya.fitScore`), `src/data/crmViews.js` (Tier 1 and Lookalikes views), `src/segments.js`, `src/components/SegmentCard.jsx`.

## Design-system prerequisites

Score cell (number plus tiny bar), Why this score panel (signed lines, sum check), MQL ready badge, rules version tag, focus account card; character states `focused` (scoring), `notification` (MQL crossed).
