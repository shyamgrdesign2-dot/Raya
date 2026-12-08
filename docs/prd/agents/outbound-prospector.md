# Outbound Prospector

Source: "Raya Outbound Prospector". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md).

## Purpose

An SDR agent that does the homework before the first hello: finds companies with a fresh signal, finds the right people, writes 1 email per person built on that signal, and waits for approval. Sends from the team's mailbox or adds to the team's sequence tool. Not a bulk sender or sequence engine.

## Users and jobs

SDRs and AEs who prospect; sales leads who set targets. Needs Gmail or Outlook, a calendar; Apollo, Outreach or lemlist optional.

## Functional requirements

1. Signals that start outreach: funding, hiring, new leader, website revisit, closed-lost worth another try (60 days, timing and budget).
2. Account watcher reads news on the top 20 accounts daily and the rest weekly. Champion left needs 2 sources; 1 source shows Possible and starts nothing. By default only champion left drafts; others opt in per workspace.
3. Find people who fit and enrich via Apollo through the person's own connection; contact details go in as suggestions.
4. Write 1 email per person; every personal line marked as written from a signal with source and date.
5. Review card (demo): To, From, Subject, email; signals used with source and date; "Why this email" with confidence and next step; "How Raya got here" steps and facts; Approve, Edit, Skip.
6. Sequence add queued on the requester's own connection; any approver can approve; Undo queues removal.
7. Holds: no email, unsubscribed, not verified, AI paused; frequency cap planned (no third email to the same merchant within 7 days; "cap reached").
8. Watch the thread until reply or meeting booked; mark goal on the person and deal; hand off to Meeting Coordinator.
9. Templates (none runnable): Find, qualify and book; Outbound SDR; Revenue Recovery (Tue 9:00); Right-Time Scout (daily 8:00); Multichannel Follow-up (weekdays 10:00); automations funding to meeting, pricing page visitors, champion changed jobs. 5 credits per record; automations 9 to 13.

## States and variants

| Surface | States |
|---|---|
| Review card | signal confirmed, signal possible (no card), draft ready, edited, approved, skipped, held (reason), sent, in sequence, removed (Undo), replied, meeting booked, saved (Not now) |
| Sequence add | queued, adding, added, removing, removed, failed (tool not connected), error with retry |
| Live draft (Notifications) | To, subject, time only (today); personal lines and sources (target) |

## Navigation and entry points

Review cards (demo) and Notifications, Outbound page, chat ("find heads of revenue at funded fintechs"), job page.

## Edge cases

- Wrong funding or leader fact in a first email harms the brand: source and date on every line.
- (ours) Person already in another rep's sequence.
- (ours) Requester's tool disconnected after approval but before the add.
- (ours) Rep away: who approves (open question).

## Agent hand-offs

From List Builder (hot leads; unscored leads blocked); to Meeting Coordinator (booked meeting with research and thread). Shared follow-up drafter also writes Deal Manager nudges.

## Data and events

Outside event, Signal, Apollo sequence add (queued, adding, added, removing, removed, failed), Sequence enrollment (Outreach, lemlist), Address check and suppression, shared Draft, Suggestion, Agent run.

## Decisions recorded in the PRD

1 email per person built on a signal; research beside the draft; sequence adds on the requester's connection; approve in the app only; champion left needs 2 sources; count meetings not emails; frequency cap (Cashfree ask, not built). Not doing: autopilot sends (unlike Rox), own sequence engine, drafts on every outside signal by default; later: WhatsApp and call steps, Smartlead, campaign monitor.

## Open questions, gaps, contradictions

(PRD) Funding, hiring and new-leader signals draft by default or opt-in; the 7-day, 2-email cap per merchant; which sequence tool first; who approves for an away rep.

(ours) Inconsistent cap wording: "no third email within 7 days" here versus "2 emails a week per contact" in Selling. No joined run exists (signal in, draft out); buyers will expect it. Send has no Undo. 0 of 8 templates run.

## In the prototype today

Character preset `sachin`; `src/pages/Outbound.jsx` (NewOutbound), `src/outbound.js`, `src/outboundPlan.js`, `src/components/OutboundRun.jsx`, `src/pages/Sequences.jsx`, `src/prospectSearch.js`, `src/pages/Demo.jsx` (OutboundDemo at `#/demo`).

## Design-system prerequisites

Signal-sourced line highlight in a draft (AI value marker per line with source hover); "Why this email" and "How Raya got here" collapsible sections; sequence add card with Undo; hold tags including cap reached; character states `determined` (dash) on run start, `curious` while researching, `burst` on reply.
