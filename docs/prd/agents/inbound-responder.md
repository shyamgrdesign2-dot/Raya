# Inbound Responder

Source: "Raya Inbound Responder". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md).

## Purpose

Makes sure no lead waits. Scores each form lead on fit and intent, routes it to the right owner, drafts a reply with 3 open slots, alerts when a lead waits 1 working hour, and after an event matches leads to booth notes and drafts the follow-up. Never replies without approval. The most complete agent on production code.

## Users and jobs

Inbound SDRs and the reps who receive leads; sales and marketing leads who own speed to lead. Needs a website form by webhook, Gmail or Outlook, a calendar.

## Functional requirements

1. Receive form posts on the workspace's signed webhook; replays older than 5 minutes refused.
2. Match person, company and any open deal; flag existing accounts.
3. Qualify: fit in code from the ICP, intent by the model. Qualified when fit 60+ with intent not low, or high intent with fit 40+. Not a fit when fit under 30 with low intent. Else nurture. Qualified once; not re-run.
4. Route: existing owner first, then rules by priority (country, industry), then round robin among reps not in quiet hours, fewest recent leads first. Show the owner and the rule that chose them.
5. Draft a reply offering 3 free slots in the next 5 days within 9:00 to 17:00 (proposed); no draft for not a fit or no email.
6. Waiting alert: qualified lead with no reply after 1 working hour; the assigned rep's manager is told (sheet says owner: open). Clears when the reply is sent.
7. A booked meeting closes the lead; hand-off of the booked call to Meeting Coordinator with form answers and score (demo).
8. Event leads from card or badge photos, created only on approval; event follow-up matched to booth notes (not built).
9. Every MQL logged as a lead including Salesforce contact-sales forms (Cashfree ask; unproven).
10. Templates: Enterprise SDR (on form submit, the only runnable), Lead Magnet Manager, Waitlist Manager, Event Lead Follow-up. 3 credits per lead.

## States and variants

| Surface | States |
|---|---|
| Inbound lead | received, matched (existing account flag), qualified, nurture, not a fit, routed (owner and rule), drafted, waiting alert, answered, closed (meeting booked), bad signature (admin log) |
| Reply draft | 3 slots shown, no slots available (ours), held, sent, slot picked by buyer |
| Signals | Inbound lead waiting, Back on the website; snoozed |
| Event lead | photo beside fields, unsure fields flagged, approve to add, rejected |

## Navigation and entry points

Signals and Up next in the Brief, Notifications "Needs you", Events page, Settings for routing rules and quiet hours.

## Edge cases

- Thin ICP: fit sits at half, few leads qualify on fit.
- (ours) Owner on leave or in quiet hours for an existing account: does round robin override existing owner?
- (ours) Duplicate form submissions within minutes.
- (ours) Calendar not connected: reply without slots or held.
- (ours) Lead arrives on a holiday or outside working hours: alert clock starts next working hour.

## Agent hand-offs

To Meeting Coordinator (booked call); from List Builder scoring is separate (lead scoring over time); event leads come via Capture booth flow.

## Data and events

Inbound lead (source, form answers, existing account flag, fit score, verdict, reasons, owner, reply draft, status, times), Routing rule, Alert settings per rep (quiet hours, time zone), Signal inbound lead waiting, Event lead, shared Draft, Suggestion, Agent run.

## Decisions recorded in the PRD

Fit in code, intent by model; existing owner first; 3 times in the first reply (against Rox leaving times for later); alert counted in working hours; every MQL logged as a lead; signed webhook with replay window. Not doing: auto-reply to every form, model choosing owner, replies to not-a-fit leads; later: Slack alerts, speed-to-lead report, lead magnet and waitlist runs.

## Open questions, gaps, contradictions

(PRD) Alert to owner, manager or both; send without approval for existing customers; working hours across time zones; reply to nurture leads or only list.

(ours) Speed to lead now depends on approval latency; the PRD suggests reporting minutes from form to reply per lead but specifies no UI for it. Drafts show no sources. Sheet and code disagree on who gets the alert.

## In the prototype today

Character preset `tara`; `src/teammates.js`; `src/qualify.js`, `src/components/Qualify.jsx`, `src/pages/Signals.jsx`, `src/pages/Events.jsx`, `src/handoff.js`.

## Design-system prerequisites

Lead verdict tags (Qualified, Nurture, Not a fit) with score and reasons; routing explanation line ("Routed to Kavya: existing owner"); slot chips in a draft; working-hour timer badge with warning at 1 hour; character states `notification` (lead arrived), `alert` (waiting), `happy` (booked).
