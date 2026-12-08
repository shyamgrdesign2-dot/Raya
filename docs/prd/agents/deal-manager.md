# Deal Manager

Source: "Raya Deal Manager". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md).

## Purpose

Keeps open deals moving. Watches every open deal, flags the ones slipping with evidence, finds the warmest way in, and drafts the nudge. Persona: the account manager who never lets a deal go quiet; short and specific. Never sends, never moves a stage, never closes a deal.

## Users and jobs

AEs and account managers who own deals; sales managers who review risk; RevOps who set risk rules.

## Functional requirements

1. Signals on the 15-minute sweep, plus a re-check within minutes on a reply:
   - Gone quiet (deal at risk): closes within 30 days, no email or meeting in 14.
   - Champion left: outside event confirmed by more than 1 source; with 1 source shows Possible, no draft.
   - Meeting with no deal: upcoming meeting with a company with no open deal; shows Create deal, no draft.
   - Worth reviving: lost 60 days ago on timing or budget (7 days to catch up).
   - Hanging on 1 contact: target, not built (definition open).
   - Warm path found: strength threshold TBD.
2. Each signal has a Why line naming the last touch; snooze 1 day or 1 week.
3. Nudge draft written from the last thing the buyer said; Send, Edit or Reject in Notifications.
4. On reply: draft marked replied, signal clears, next step proposed as a CRM change with quote, approved with Undo.
5. Warm intros tab on each company: paths with who knows whom and a strength score; intro ask drafted for approval (target).
6. Deal page read with an At risk chip and evidence (demo).
7. Jobs: Pipeline Risk Report (Fri 16:00, up to 50 deals: summary, risks, MEDDPICC from evidence, next step; 8 credits per deal), Daily Industry News Brief (7:30, 3 credits), Company Intelligence Analyst (8:00, up to 20 companies, 25 credits), Warm Intro Finder (Mon 9:00, 5 credits) run on the feature branch. Not runnable: Pipeline Manager (quiet deals), Deal Risk Analyst (1 contact), Deal Strategist (buying committee), Company Planner, 3 automations.

## States and variants

| Surface | States |
|---|---|
| Signal row | at risk, champion left confirmed, champion left possible (no draft), meeting with no deal (Create deal), worth reviving, warm path found, snoozed, cleared |
| Nudge draft | waiting, held (reason), sent, rejected, replied, sources hidden (today) versus shown (target) |
| Next-step suggestion | pending with quote, approved with Undo, conflict |
| Warm intros tab | paths ranked, none, teammate opted out, ask drafted |
| Deal read | At risk chip, evidence list, Not enough to go on |
| Buying committee (planned) | roles covered, uncovered roles, stance per person with evidence |

## Navigation and entry points

Signals page, Up next on Home, company Warm intros tab, deal page, Notifications (CRM changes, drafts), job page.

## Edge cases

- 1-source champion departure must never draft.
- (ours) Deal reassigned to a new owner while a nudge waits: who approves.
- (ours) Close date moved by the rep clears "at risk": show "cleared because close date changed".
- (ours) Weekly report at 50 deals costs up to 400 credits; default-on needs a cost warning.

## Agent hand-offs

Receives meetings with no deal from Meeting Coordinator and slipped deals from Forecast Analyst. Hands pricing and terms to the deal owner, technical questions to Demo Engineer (demo only). The nudge is written by the shared follow-up drafter, which chat labels as Outbound Prospector work: attribution risk.

## Data and events

Deal, Deal contact (6 roles), Activity (machine mail never starts a signal), Quote, Signal, Outside event (confirmed, possible, dismissed), Warm intro result, Draft, Suggestion, Deal review (skill output, needs at least 1 activity), Agent run, Buying committee map (planned).

## Decisions recorded in the PRD

Watch daily not weekly (3 Dec bar versus Rox's Sunday run); evidence on every flag; draft never send; no draft on thin evidence; meeting with no deal shows Create deal only; warm intros live here, no separate intro agent (3 Dec draft); committee map from email (target); agents hand off on their own, only what leaves Raya waits (30 Nov); approve in app; short jobs. Not doing: auto-send nudges, move stages, pricing (Deal Desk dropped 30 Nov), LinkedIn network import now, weekly-only stalled list.

## Open questions, gaps, contradictions

(PRD) Definition of hanging on 1 contact; risk report to Slack by default; which outside events draft beyond confirmed champion departure; who gets technical questions with no Demo Engineer job; whether the 1-line call log belongs here or to Meeting Coordinator.

(ours) Headline risk (single-threaded) is pitched but not built; drafts hide sources; nudge attribution shows the wrong agent; 4 of 12 templates run; no eval set.

## In the prototype today

Character preset `gagan` (`src/features/agent-characters/presets.ts`), teammate in `src/teammates.js`; `src/components/DealSignals.jsx`, `src/components/DealWork.jsx`, `src/pages/Signals.jsx`, `src/signals.js`, `src/features/deal-record-pilot/`; warm intro data in `src/data.js`, `src/jobs.js`.

## Design-system prerequisites

At Risk chip with evidence popover; signal row with Why line; warm path card with strength meter; buying committee map (role grid with coverage gaps); character states `alert` (at risk), `worried` (champion left), `happy` (replied).
