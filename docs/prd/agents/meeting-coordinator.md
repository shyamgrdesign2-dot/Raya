# Meeting Coordinator

Source: "Raya Meeting Coordinator". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md).

## Purpose

Owns every meeting from booked to followed up: books times from chat, writes a brief before every external meeting in the next 36 hours, then the recap, action items and follow-up draft, and flags a follow-up still owed. Not a notetaker or scheduling-link tool; never sends or books without approval. The agent closest to the requirements sheet.

## Users and jobs

AEs, SDRs, founders and account managers with external meetings. Needs a calendar, Gmail or Outlook, and a notetaker (Zoom, Granola, Circleback).

## Functional requirements

1. Book from chat at slots the buyer picks; booking states proposed, approved, booking, booked, failed, rejected, cancelled; stores the quote that asked; "Approve and send invites".
2. Prep: every external meeting in the next 36 hours gets a prep job due by 8:00 or 60 minutes before, whichever is first. Prep chip: Not yet or Ready.
3. Brief: attendees and last 3 touches by code; open questions, risks and background by the model, each on a quote. A section with no verified source says "Not enough to go on". Lines without a verified source are not shown.
4. Recap when notes or transcript arrive (read every 15 minutes, matched within 20 minutes of start): summary, decisions, action items, field changes as suggestions, then the follow-up draft.
5. Action items become tasks only when a person clicks "Make a task".
6. Follow-up owed: 24 hours after an external meeting with no email to attendees, flag and draft one if none exists.
7. Meeting with no deal: a booked external meeting in the next 30 days with no open deal raises a signal (hand-off to Deal Manager planned).
8. Internal meetings create nothing unless a person asks.
9. Event invites to past prospects near the venue (planned). Google Meet notes on the prospect record (Cashfree ask, not built).
10. Templates: Meeting Prep (weekdays 7:30), Meeting Notetaker recap (daily 18:00), Post-Meeting Follow-up (on signal) are runnable; Pipeline movement tracker, Executive Assistant, Event Prospector, 2 automations are not. 3 to 10 credits per meeting.

## States and variants

| Surface | States |
|---|---|
| Meetings list | upcoming with Prep chip (Not yet, Ready), past with recap, internal (no prep), no notetaker connected |
| Meeting page | before (attendees, last touches, open questions, risks, background), after (summary, decisions, action items), Not enough to go on per section, transcript missing, wrong match (ours: reassign), source chip per line (demo; live shows link only on web lines) |
| Action item | suggested, made into task, dismissed (ours) |
| Booking | proposed with quote, approved, booking, booked, failed, rejected, cancelled |
| Follow-up | drafted, owed (signal), sent, replied |

## Navigation and entry points

Meetings list and page, Home "Today", Notifications (follow-up, booking), Tasks, chat for booking.

## Edge cases

- Back-to-back calls: 20-minute match window may attach notes to the wrong meeting.
- Teams on Google Meet without a notetaker get no recap.
- Heavy calendars may hit the credit cap (up to 10 credits a meeting).
- (ours) Meeting rescheduled after the brief was ready: brief stale state.
- (ours) External attendee is a competitor or unknown domain.

## Agent hand-offs

Receives booked calls from Inbound Responder and Outbound Prospector; hands meetings with no deal to Deal Manager (planned); overlaps with Demo Engineer on prep (Demo Engineer keeps call prep as an on-request skill to avoid double prep).

## Data and events

Meeting (activity), Meeting brief (prep or recap, lines with sources), Meeting booking, Task (from action item by a person), Signals follow-up owed and meeting with no deal, shared Draft and Suggestion.

## Decisions recorded in the PRD

Brief ready by 8:00 or 60 minutes before; quote behind every line (stricter than Nevara's section chips); action items need a click; follow-up owed at 24 hours; internal meetings left alone; book from chat, approve in app; Google Meet notes requested. Not doing: own notetaker, auto-tasks, internal briefs; later: event invites, daily pipeline movement brief, Meet notes.

## Open questions, gaps, contradictions

(PRD) Update the sheet to say tasks on a click; 24 hours for enterprise; Meet notes or event invites first; suggest a deal on its own or only alert.

(ours) Sheet versus code on auto-tasks; quote chip per line only in demo; brief stale state undefined.

## In the prototype today

Character preset `neel`; `src/features/meetings/index.jsx`, `src/features/meetings/meeting-read-model.js`, `src/pages/Meetings.jsx`, `src/data/meetings.js`, `src/meet.js`, `src/calendar.js`, `src/components/WeekCalendar.jsx`, `src/features/tasks/`.

## Design-system prerequisites

Prep chip (Not yet, Ready, Stale); brief sections with per-line citation markers; action item row with "Make a task"; booking card with slot chips and invite approval; character states `writing` (prep in progress), `content` (Ready), `alert` (follow-up owed).
