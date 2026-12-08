# Forecast Analyst (RevOps lead)

Source: "Raya Forecast Analyst (RevOps lead)". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md).

## Purpose

Keeps the forecast honest and the CRM clean: tests each commit against emails and meetings, gives the forecast as a range, finds duplicates and stale records, and holds stages to entry rules. Persona: the analyst who tells you the number before it happens; speaks in order: the number, the change, the reason. Never changes a record without approval, never merges on its own. Sets the rules every agent follows.

## Users and jobs

RevOps leads and sales leaders running the forecast call; Admins owning CRM hygiene; teams with deals in Raya or a CRM running beside it.

## Functional requirements

1. Pipeline review page "as of" a date: the call for the week and the rule behind it, things to watch, actions this week, deals grouped by risk, commit and gap. Charts open in Apps. Computed in the browser today; linked only from the demo Today page.
2. On-track call requires a quota; with none, the page says so (no quota screen yet).
3. Forecast as a range (low to high) with each commit tested against evidence; what moved and slipped with reasons (target).
4. Duplicates: companies with same domain or same name ignoring Inc or Ltd; people with same name at same company; checked when a record is suggested and again at approval (live).
5. Merge preview: what moves (deals, people, deal contacts, activities, tasks), empty survivor fields filled from the duplicate; merge only in the app; Undo splits back and reports fields skipped because a person edited them. Dismiss as not a duplicate (planned).
6. Stage entry rules on every move: text check, required field, or required contact role; block with "needs more first" (live).
7. CRM change approval with Approve, Keep mine, Approve all, Undo (live).
8. Jobs: Weekly Forecast (Mon 9:00, feature branch, proposes next steps only, no roll-up; 2 credits per record). Not runnable: Forecast Manager range (Thu 16:00), CRM Admin (Fri 18:00), HubSpot, Salesforce, Attio, Pipedrive Admin (Mon 7:00), Sales Cycle Coach (Mon 9:00), Outreach Results Analyst (Fri 16:00).

## States and variants

| Surface | States |
|---|---|
| Pipeline review | as of date, no quota (explains), computed numbers, empty quarter, partial data, charts link to Apps |
| Forecast range (planned) | low and high, moved, slipped with quote, week on week |
| Duplicates list | pairs with match reason, empty, dismissed (planned) |
| Merge | preview, merging, merged, undo with skipped fields |
| Stage move | allowed, blocked with missing items, filled then moved |
| Hygiene view (planned) | missing, unverified, junk values by owner |

## Navigation and entry points

Pipeline review page, Notifications (CRM changes), Duplicates list, board stage moves, job page, Apps for charts.

## Edge cases

- Two viewers see two numbers (browser arithmetic over what each may see).
- (ours) Forecast categories (Pipeline, Best case, Commit, Closed) changed by the rep after the snapshot.
- (ours) Merge where both records have different owners.
- (ours) Outside CRM admin fix requires write access that the read-only sync does not have.

## Agent hand-offs

Slipped deals to Deal Manager (planned as a job); rule changes to Chief of Staff; charts to Apps.

## Data and events

Deal (forecast category), Pipeline stage (defaults 10, 20, 40, 70, 100, 0), Entry rule, Field history, Merge, Suggestion, Field definition (Auto offered after 10 decisions at 90%), Forecast snapshot (planned), Quota (planned), Hygiene issue (planned).

## Decisions recorded in the PRD

A range not one number (3 Dec, against Rox's weighted figure); stages move on evidence; every fix a proposal with Undo; companies and people merge, deals do not; no call without a quota (11 Nov); words here, charts in Apps (11 Nov); works beside the old CRM. Not doing: model-guessed forecasts, auto-merge, deal merges, dashboards in this agent, outside CRM writes without approval.

## Open questions, gaps, contradictions

(PRD) How the range is built; who sets quotas and where; dismissed duplicate permanence; which outside CRM admin first; which Cashfree ask first (funnel, hygiene view, send log).

(ours) The agent name oversells: Weekly Forecast proposes next steps, not a forecast. 1 of 9 templates runs. The 30-day purge was not found in code. Pipeline review is unreachable from the main nav.

## In the prototype today

Character preset `arjun` (badge "RevOps lead" in `src/teammates.js`); `src/pages/PipelineReview.jsx`, `src/pages/Cycle.jsx`, `src/cycle.js`, `src/components/RevOps.jsx`, `src/revops/` (includes `QuotaBook.js` and `TerritoryMap.js`: a prototype quota model exists although the PRD says quotas have no screen; reconcile), `src/components/Suggestion.jsx` (StageGateHost), merge in `src/store.jsx` and `src/admin.js`.

## Design-system prerequisites

Range bar (low, likely, high) with moved and slipped markers; quota-missing empty state; duplicate pair row with match reason; merge preview sheet; stage gate dialog; character states `focused` (reviewing), `proud` (forecast out), `suspicious` (duplicate found).
