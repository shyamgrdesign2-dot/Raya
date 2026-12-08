# Selling

Source: "Raya Selling: Product Requirements and Decisions". Scope: follow-up drafts, signals, lead scoring, account health and renewals, warm intros, outbound and sequences, booking, morning brief, pipeline review and sales cycle, RFP answers; planned call queue, channel by region, event ROI. Out: approval drawer and send safety (Trust), agents and autopilot (Agents and Automations), record objects (Records), capture (Capture), skills and memory (Memory and Ask Raya).

## Purpose

Watchers and drafters on top of the CRM. Rules decide that a moment happened (deal quiet, meeting ended with no follow-up, renewal 90 days out, lead crossed MQL); an agent writes the next step with its source; the owner approves. Not an auto-sender, bulk tool or dialer; Raya enrols people in the rep's existing sequence tool.

## Users and jobs

| User | Jobs |
|---|---|
| AE, SDR | Act on drafts and signals, book meetings, enrol in sequences |
| Account manager | Own health and renewals |
| Sales leader | Read pipeline review, tune signal thresholds |
| RevOps | Set scoring rules and ICP |

## Functional requirements

Follow-up drafts
1. Draft the next email in the seller's voice from the last 6 messages of the thread and meeting notes. Lines quoting nothing real are cut.
2. Voice learned from about 50 sent emails (proposed); voice notes visible and editable. Sellers under 50 sent emails get a note (missing).
3. Each sent draft records replied or meeting booked; show both on the draft and the deal (missing on screen). Bounced shown on the draft (planned). Edited flag (planned).

Signals
4. 10 rules swept every 15 minutes, plus record changes: deal at risk, follow-up owed, renewal coming, warm path, MQL ready, meeting with no deal, worth reviving, outside moment, inbound lead waiting, back on website (set per agent PRDs).
5. One signal per record, rule and window; fires once; clears when the cause ends; snooze 1 day or 1 week.
6. Each signal shows record, why line and when. Ranking and a "what it means" line are missing.
7. MQL alerts capped at 20 per owner per day; the rest roll into one summary item.
8. A signal never moves a stage or sends; it points and asks an agent to draft.

Lead scoring
9. 0 to 100: fit up to 50, engagement up to 50 with a 14-day half-life. MQL at 60 with a 10-point re-arm buffer. No model. Signed reason lines. No automatic stage move.

Account health and renewals
10. Daily score from recency, meetings, open issues and champion. Score and band written automatically (Auto), logged and undoable; Admins may switch to Suggest.
11. Renewal steps at 90 days, 6 months, a year, with ARR (Renewals Manager uses 120, 90, 60; see contradiction).
12. Champion left needs 2 sources; 1 source shows as Possible.

Warm intros
13. Rank teammates' email and meeting paths into a company, keep 3, draft the ask. Each teammate may opt out of relationship sharing (on by default, proposed). No LinkedIn network yet.

Outbound and sequences
14. Enrol approved people in Apollo, Outreach or lemlist with Undo. Refused if the rep's tool is not connected.
15. Target: 1-prompt run, 4-step cadence (email, LinkedIn, call, email), stop on reply, frequency cap 2 emails a week per contact then a 7-day hold with reason (not built).

Booking
16. Propose open times from the calendar; book on Google or Outlook only after the seller confirms. States: proposed, approved, booking, booked, failed, rejected, cancelling, cancelled. No public booking link.

Morning brief
17. Up next: tasks, drafts, conflicts, signals, meetings. Opt-in email digest at 8:00 local, sent only when there is something in it. Slack digest and PDF missing. Quiet hours and time zone per person.

Pipeline review and sales cycle
18. Weekly read with 3 actions; days to close, per stage, deals behind pace. Computed in the browser today (must move to backend). No quotas screen.

RFP answers
19. Answers from the Library with confidence and source, approved, then exported (UI only; see Demo Engineer).

Planned
20. Call queue: a call task when a follow-up gets no reply, with draft and phone number (UI only).
21. Channel by region: email, WhatsApp or call per lead with the reason (not built).
22. Event ROI: replies, meetings and pipeline within 90 days of an event (partial).

## States and variants

| Screen or component | States |
|---|---|
| Signal row | active, snoozed (until date), cleared, with draft beside it, possible (1 source, no draft), summary row ("12 more MQL leads"), empty ("No signals"), ranked (planned) |
| Follow-up draft | waiting, held (reason), parked (Not now), edited, approved and sending, sent, failed (approve again), rejected, replied, meeting booked, bounced (planned), new seller note (under 50 emails) |
| Voice profile | not learned yet, learning, learned from N emails, edited by seller |
| Lead score panel | baseline (no alert), moved, decayed, crossed MQL, marked MQL with Undo, re-armed, rules version changed, thin ICP (fit at half) |
| Health | Healthy, Watch, At risk, Auto applied, Suggest mode pending, history trend, undone |
| Warm intro path | ranked paths (strength, evidence), none found, teammate opted out (hidden), intro ask drafted |
| Sequence enrollment | suggested card, queued, adding, added, error (tool not connected), removing, removed, stopped on reply (planned), frequency cap hold (planned) |
| Booking | slots proposed, slot picked, approved, booking, booked on both calendars, failed, cancelled |
| Morning brief and digest | items present, nothing today (no digest sent), digest opt-in settings, quiet hours |
| Pipeline review | as of date, call with rule, things to watch, actions, deals by risk, commit, gap; no quota (says so) |
| Call queue | task with draft and phone, done, skipped |

## Navigation and entry points

Signals page and Up next on Home; record pages (deal, company, person) for signal chips, health, warm intros tab; approval drawer for drafts; chat for booking ("find a slot"); Settings for signal thresholds, scoring rules (preview before save) and digest preferences; Pipeline review page (linked only from the demo Today page per Forecast Analyst PRD).

## Edge cases

Explicit: big import must not bury owners (MQL cap); signal that never clears gets ignored; booking fails; rep enrols same contact in 2 tools (needs cap); pipeline numbers differ per viewer in the browser.

Inferred (ours)
- Signal clears while the owner is reviewing its draft: draft stays, signal row says "cleared".
- Draft replied to from a different thread (buyer starts a new email).
- Booking slot taken between proposal and confirm.
- Teammate opts out after a warm intro ask was drafted naming them.
- Health Auto write conflicts with a person who set the band by hand.
- Mixed currencies in pipeline review (no rule yet).

## Agent hand-offs

Signals hand work to agents: deal at risk and reviving to Deal Manager; follow-up owed to Meeting Coordinator; MQL to List Builder then Outbound Prospector; inbound lead waiting to Inbound Responder; renewal to Renewals Manager; outside moment to Outbound Prospector or Deal Manager. Sent drafts get results back from Capture.

## Data and events

Objects: Draft (origin: signal, meeting, skill, chat, automation; channel email or LinkedIn; personal lines each with source; prompt version), Voice profile, Signal, Outside event (confirmed, possible, dismissed), Lead score (no history), Workspace settings (per signal on, off, thresholds; scoring rules), Health score (one row per daily run), Warm intro result, Sequence enrollment, Sequence and steps (planned), Booking, Notification and preferences (kind, created, Slack sent, digested, read; email digest, Slack DM, quiet hours, time zone), Event report, Pipeline review, RFP, call task, channel pick (planned).

## Decisions recorded in the PRD

Rules find, AI writes (10 Nov); fire once, clear on its own; cap MQL alerts; lead score with no model; no automatic stage move; nothing sends without a yes, one drawer (22 Oct); seller's voice; every quote has a source; measure replies and meetings, not volume; use the rep's sequence tool; frequency cap target (30 Nov call); health computed and Auto; 2 sources for champion left; teammates can opt out; no LinkedIn import yet (3 Dec draft). Not doing: model scores, auto-send here, bulk sender, volume goals, automatic stage moves, public booking link, dialer, forecast roll-up (Forecast Analyst).

## Open questions, gaps, contradictions

(PRD) Is 50 sent emails the right voice sample; own 4-step cadence or rep's tool only, and which tool first; frequency cap across tools or per tool; relationship sharing default; network tool or LinkedIn import; who sets quotas and what is on track; call queue after 1 or 2 follow-ups and how many days; Slack brief as digest, per item, or both.

(ours)
- Renewal steps disagree: Selling says 90 days, 6 months, a year; Renewals Manager says 120, 90, 60. Pick one.
- Signal count: "10 signals" but agent PRDs name more than 10 kinds across agents. Publish one signal catalogue with owner agent, why-line copy and clear rule.
- Morning brief exists as an email digest and as Home "Your day" in the prototype; the PRD does not say how they relate.
- No ranking means no default sort; design needs an interim sort (time) and a ranked state later.
- Pipeline review "3 actions" has no format spec (are they drafts, tasks or chat prompts).

## In the prototype today

| Area | Files |
|---|---|
| Signals | `src/signals.js`, `src/pages/Signals.jsx`, `src/components/DealSignals.jsx` |
| Follow-ups and voice | `src/components/VoiceProfile.jsx`, `src/voice.js`, `src/components/DraftWhy.jsx`, `src/components/Outputs.jsx` |
| Health and renewals | `src/health.js`, `src/pages/Customers.jsx`, `src/data/crmViews.js` (demo renewal health) |
| Outbound and sequences | `src/outbound.js`, `src/outboundPlan.js`, `src/pages/Outbound.jsx`, `src/components/OutboundRun.jsx`, `src/pages/Sequences.jsx`, `src/components/Cadence.jsx`, `src/cadence.js`, `src/components/SeqTrigger.jsx` |
| Booking and calendar | `src/calendar.js`, `src/meet.js`, `src/components/WeekCalendar.jsx` |
| Morning brief | `src/brief.js`, `src/pages/Brief.jsx`, `src/features/workspace-overview/` (Home Your day) |
| Pipeline review and cycle | `src/pages/PipelineReview.jsx`, `src/pages/Cycle.jsx`, `src/cycle.js` |
| RFP and call queue | `src/components/RfpCard.jsx`, `src/components/CallScreen.jsx`, `src/callScript.js` |
| Event report | `src/pages/Events.jsx`, `src/data/events.js` |

Missing: person-level lead score with "Why this score" panel and Mark as MQL (prototype has company ICP fit `raya.fitScore` in `src/crm.js` only); warm intro paths UI on company (verify `src/data.js`, `src/jobs.js` only); replied and meeting-booked results on drafts.

## Design-system prerequisites

- Signal row with why line, snooze menu (1 day, 1 week), possible state, summary row.
- Score breakdown panel: signed reason lines that sum exactly, rules version, time computed.
- Health band tag (Healthy, Watch, At risk) with part breakdown (points of max, fact, source).
- Warm intro path card: teammate, connector, target, strength meter, evidence.
- Draft result tags: Replied, Meeting booked, Bounced, Held.
- Slot picker card (proposed times as selectable chips) and booking status tags.
- Pipeline review sections (call, watch, actions) as card shells; quota-missing empty state.
- Character states: `notification` for a new signal, `alert` for at risk, `burst` on Replied or Meeting booked.
