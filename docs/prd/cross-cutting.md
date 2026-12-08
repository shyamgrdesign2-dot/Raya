# Cross-cutting: state models, multi-agent model, notifications, component inventory, gaps

Synthesised from all 19 PRDs. Items marked "(ours)" are our proposals or findings, not PRD decisions.

## 1. Shared state models

Use these vocabularies everywhere so a status tag means the same thing on every screen.

### 1.1 Agent (team member)

| State | Meaning | Who changes it | UI |
|---|---|---|---|
| In catalogue | Not hired | | Meet the agents card, Add to team |
| Active | Hired, jobs may run | Admin or owner | Team card, character `idle` |
| Working (ours: derived) | At least 1 run in flight | Raya | Character `writing`, "Working on 3 deals" |
| Waiting for you (derived) | Has items in Approvals | Raya | Count badge, character `alert` |
| Paused | Jobs skipped before start, nothing lost | Admin or owner; pause all | Paused tag, character `sleeping` |
| At cap | Background work waits for reset or raise | Raya | Cap tag, told once a month |
| Autopilot on (per action type) | Earned and turned on | Person | Autopilot badge |
| Retired | Left the team; history kept | Admin | Gone from team list |

### 1.2 Job

`draft` then `on` (the backend calls it "running"; show On or Active to avoid clashing with run state, ours), `paused`, `deleted` (soft). Visibility: private or shared. Next run and last run times. Automations add versions: draft version, published (live) version, unpublished changes.

### 1.3 Run and run group

| Level | States |
|---|---|
| Trigger | Run now, schedule, signal, record event (who or what started it) |
| Pre-run | priced (estimate shown), reserved, refused (cap, AI paused, stale estimate, runs-per-day limit), waiting for slot (max 3 background jobs per workspace, proposed) |
| Run (1 per record) | running, succeeded, failed (short error code), stopped before start (ends failed) |
| Run group | running, succeeded, failed, partial |
| Post-run | settled (credits used), waiting for approval (N items), done (approved items applied or sent) |

### 1.4 Approval items (the gate)

| Kind | States |
|---|---|
| Field change suggestion | pending, conflict, needs Approve anyway, approved, edited and approved, rejected (restorable), superseded, expired, undone, undo refused |
| Record create or delete | pending, expired (duplicate or record gone); never in Approve all, never Auto |
| Email draft | waiting, held (reason), saved (Not now), approved, sending, held at send, sent, failed (retry), rejected, replied, meeting booked, bounced (planned) |
| LinkedIn draft | waiting, held, approved waiting for pacing slot, sent, maybe sent (Check LinkedIn), replied |
| Sequence enrollment | suggested, queued, adding, added, error, removing, removed, stopped on reply (planned) |
| Booking | proposed, approved, booking, booked, failed, rejected, cancelling, cancelled |
| Fact or team memory | pending, approved, rejected, superseded (planned) |
| Proposed lead (booth, event) | proposed, approved, rejected |
| RFP answer | needs review, approved, edited, routed to a person |
| Post or reply (planned) | drafted, approved, posted |

Hold reasons (one tag set): no email on file, unsubscribed, bounced, unverified address, Raya paused, no LinkedIn on file, frequency cap reached (planned), mailbox limit (planned).

### 1.5 Autonomy (two ladders, ours to unify)

| Ladder | Unit | Earned by | Locked |
|---|---|---|---|
| Field autonomy (Trust) | Field: Off, Suggest, Auto | 10 decisions, 90% approved unedited; Raya offers, a person turns it on | Creates, deletes, inferred over a person's value, Salesforce writes |
| Earned autopilot (Agents) | Agent and action type: asks every time, earning, offered, on, lost | Clean approvals to a bar (demo 5, real TBD); any edit, reject or undo resets | LinkedIn steps, stage moves, first emails to new people, deletes |

Design one "Autonomy" pattern (rungs, count, offer, lock, reset reason) used by both.

### 1.6 Threads and messages

| Object | States |
|---|---|
| Thread kinds | plain chat, agent thread (1 per person and agent), team thread (people and agents on 1 goal), loop (scheduled chat) |
| Thread mode | Agent (may propose), Ask only (read only) |
| Thread lifecycle | started, working, long (over 10 turns), compacted (marker planned), archived (server planned), deleted (5s Undo) |
| Message status | done, needs you, failed, replaced (Try again) |
| Turn phases (from `docs/frontend-foundation/chat/03-states.md`) | sending, queued, connecting, thinking, planning, running tools, waiting on connector or credits, streaming, rendering card, awaiting user, approved or rejected feedback, settled, partial, error, stopped, offline, resumed, handed to background |

### 1.7 Connections and sync

Plugin or mailbox: not connected, connecting, reading (first sync with counts), connected, synced N ago, needs reconnect, disconnected, revoked, provider key missing, switched off for workspace. Chat link: code issued (10 min), linked, unlinked, refused (removed member). Import job: uploaded, mapped, dry run, committing, committed, undone.

### 1.8 Records and signals

Signal: active, snoozed, cleared, possible (1 source). Record: live, restricted, trashed (30 days), restored, merged, purged. Lead: new, worked (contacted), qualified, disqualified (unqualified), converted. Health: Healthy, Watch, At risk. App: draft, published, published with changes, broken, deleted.

### 1.9 Workspace controls

Kill switch on or off (banner names who and when; work waits, resumes on release), Multiplayer on or off, public links on or off, Telegram approvals on or off, Let Raya remember (per person), credit cap with 80% warning (planned) and cap reached.

## 2. Multi-agent and nested-thread model

```
Person's words (app, team thread, Slack, Telegram, iMessage)
  -> Chief of Staff = Ask Raya (routes; labels each step with an agent name)
       -> lookup or skill (inline, in the thread)
       -> job start (only from the person's own words; never from email or web text)
            -> run group -> 1 run per record
                 -> child job (hand-off), 1 level deep; a child cannot start jobs
                 -> outputs: suggestions, drafts, bookings, facts, briefs (never writes)
                      -> Approvals (the gate) -> applied or sent -> results flow back via Capture
  -> answer in the same thread, with sources
```

Rules that shape the UI
1. A hand-off is a child job with a parent, never free agent-to-agent text, so every suggestion keeps 1 owner and every run can be replayed.
2. Hand-offs are shown in 1 thread (team thread) with both steps also visible on the record.
3. Agents read anything, propose anything; only the gate applies or sends; only the app approves (Telegram exception for record suggestions when an Admin allows).
4. Short bounded jobs only; no agent holds a goal across days (the goal loop per account is designed, its engine undecided).
5. Team threads are visible to participants only; notes can be people only.

Hand-off map (from agent PRDs)

| From | To | What |
|---|---|---|
| Content Scout | List Builder | People who fit, with thread |
| List Builder | Outbound Prospector, deal owner | Hot leads with score and reasons; unscored blocked |
| Inbound Responder | Meeting Coordinator | Booked call with form answers and score |
| Outbound Prospector | Meeting Coordinator | Booked meeting with research and thread |
| Meeting Coordinator | Deal Manager | Meeting with no deal |
| Forecast Analyst | Deal Manager | Slipped deals |
| Forecast Analyst | Chief of Staff | Rule changes |
| Deal Manager | Demo Engineer, deal owner | Technical questions; pricing and terms |
| Demo Engineer | deal owner | Unsourced RFP questions |
| Renewals Manager | account owner | Commercial call |
| LinkedIn Rep | owner | Interested replies |

Status: all hand-offs are planned or demo; none runs in production.

Contradiction to resolve (ours): the platform PRD lists hand-offs as "proposed, not approved"; every agent PRD states "agents pass work to each other without asking" as a 30 Nov rule. UI must show hand-offs as automatic but visible, and must not imply they run today.

Nested thread UI needs (ours)
- A step row per agent inside one answer ("Deal Manager reviewed 14 deals") that expands into the run group.
- A child-job row nested 1 level under its parent, with its own status and the agent face.
- Links from any approval item back to its run, its parent job, and the thread that started it.
- A team thread header listing participants (people and agents) and a per-goal cost cap (TBD).

## 3. Notifications, toasts and digests

| Event | Channel and rule (PRD) | Component |
|---|---|---|
| Run finished with items | Owner hears once: "N suggestions and M drafts waiting" or "run done" (2 notify toggles per agent) | Notification row, bell count |
| Approval item created | Bell count, Needs you section | Inbox approval row |
| Cap reached | Owner told once a month; banner | Shell banner, cap meter |
| 80% of cap | Warning (planned) | Inline banner, toast |
| Kill switch on | Banner naming who and when | Shell banner |
| Needs reconnect | Reconnect prompt and notification | Notification row, connection row |
| App broken | Owner told once, bell | Notification row |
| MQL ready | Max 20 per owner per day, then 1 summary | Signal row, summary row |
| Inbound lead waiting | After 1 working hour to the rep's manager (or owner: open) | Signal row, notification |
| Follow-up owed | 24 hours after external meeting | Signal row |
| Renewal due | 120, 90, 60 days | Signal row |
| Morning digest | Email at 8:00 local, only when non-empty; Slack digest and PDF missing; quiet hours and time zone | Email template, Home Your day |
| iMessage nudges | Max 6 an hour, stop after 100 unanswered | Chat app message |
| Unlinked number | "Link in Raya" at most once a day | Chat app message |
| First Slack post of a job | Waits for approval, then auto | Approval item (post) |
| Undo available | After approve, merge, convert, import, delete | Toast with Undo and countdown (Cmd or Ctrl Z) |
| Undo refused | Field changed since | Error toast with reason |
| Device errors | Mic blocked and similar | Toast with retry (USER-RULES §56) |

Gaps (ours): no global notification policy (priority, grouping, quiet hours for in-app), no aging indicator for unread approvals (pilot kill rule: 3+ days), no spec for Slack DMs versus digest (open question), no dedupe between Home "Your day", the bell and the email digest.

## 4. Consolidated design-system prerequisites

Components (existing spec where noted)

| Component | Used by | Spec |
|---|---|---|
| Inbox approval row with kind variants | Trust, all agents | c8 §2 |
| ChangeRow table (current, proposed, source) | Trust, Records, Capture | c8 §3, USER-RULES §39 |
| AI value marker and AI suggestion chip | Records, Multiplayer | c8 §4, §5 |
| Provenance pill (Updated, Generated, Suggested, Scored, Added by) with agent face | Records, Apps, Meetings | c8 §9 |
| Evidence and source card, inline citation marker, sources list | Memory, all agents | c8 §10, USER-RULES §45 |
| Batch approve bar | Trust | c8 §11 |
| Hold reason tags | Trust, Selling, agents | new |
| Cost card (estimate, free, stale, refused) | Agents, skills, research, Apps | new |
| Cap meter and 80% banner | Trust, Agents | new |
| Autonomy ladder (field and action type) | Trust, Agents | new |
| Job progress row, agent status, run group table | Agents | c8 §7, §8 |
| Hand-off row and child-job row | Chief of Staff, team threads | new |
| Rule card (confirm in app) | Chief of Staff | new |
| Signal row with why line, snooze, possible, summary | Selling, agents | new (c7 feed row base) |
| Score breakdown panel (signed lines) | List Builder | new |
| Health band tag and part meter | Renewals, Records | new |
| Range bar (forecast) | Forecast Analyst | new |
| Stage gate dialog and loss reason | Records, Forecast | c4 dialog |
| Merge preview sheet | Records, Forecast | c4 sheet |
| Import stepper and row results | Capture | new |
| Connection status row with live counters | Workspace, Capture | c7 collection card |
| Slot picker chips and booking card | Selling, Meeting Coordinator | new |
| RFP card and answers table with confidence | Demo Engineer | `src/components/RfpCard.jsx` base |
| Version list with notes and cost | Apps, Automations | new |
| Share panel (4 levels, public gated) | Apps, Library | `src/components/Share.jsx` base |
| Presence stack and agent cell cursor | Multiplayer | new |
| Shell banners (AI paused, reconnect, cap, view-as) | all | USER-RULES §27 |
| Summary marker in thread | Memory | new |
| Preview badge for unbuilt agents and jobs | Agents catalogue | new |

Animations
- Working mark comet (USER-RULES §34); turn head and step rail loaders (chat/03-states §2).
- In-place button morph (Connect, Connecting, Connected; Approve, Approving, Approved) (USER-RULES §37).
- Row slide-out on approve or done with Undo toast (USER-RULES §61).
- Live counters during first sync and run groups (reduced motion: static numbers).
- Stage move blocked shake or settle (ours; reduced motion: none).
- Countdown ring on Undo (c1 §11).

Character states (from `src/features/agent-characters/presets.ts`) mapped to product meaning (ours, proposal)

| Product state | Motion state | Expression |
|---|---|---|
| Idle, available | idle | neutral |
| Thinking, planning | thinking | curious |
| Working, writing, syncing | writing | focused |
| Needs you, approval waiting | alert or notification | attentive |
| Run done, reply received, booked | burst or play | happy or proud |
| Paused, kill switch, waiting for slot | sleeping | sleepy |
| Failed, broken, champion left | (still) | worried or sad |
| Not enough to go on, unreadable | orbit (look around) | confused |
| Run now start | comet (dash) | determined |
| Duplicate or suspicious data | alert | suspicious |

Tokens to add or confirm
- Status tones for run states (running, succeeded, failed, partial, paused, at cap) and approval states (pending, conflict, held, superseded).
- Health band tones, verdict tones (qualified, nurture, not a fit), confidence tones (High, Medium, Low).
- Hold-reason warning tone; Approve anyway caution tone.
- Number formats en-IN (lakh, crore), fiscal year April; relative time tokens ("Synced 5 min ago").
- Per-agent identity colour for all 11 agents (LinkedIn Rep missing).

## 5. Prioritized gaps and improvements

P0: blocks trust or demos
1. Sources hidden on live drafts and chat answers (6 agent PRDs, Chief of Staff, Memory). Show personal lines with sources and inline citations everywhere a draft or answer appears. This is the core pitch.
2. One approval surface and name. Trust says bell and drawer, agents say Notifications "Needs you", Outbound says Review, platform says Approvals, the prototype says Inbox. Pick one IA and copy.
3. Agent roster drift. Prototype characters and thread routing still include Deal Desk Analyst and Collections Manager (dropped 30 Nov); LinkedIn Rep (1 of the 11) has no character or teammate entry; Content Scout's role label reads "Call Coach"; USER-RULES §55 still routes pricing to Deal Desk Analyst. Also decide whether Ask Raya is the Raya star or the `vad` Chief of Staff face.
4. Honest status in the UI. Only 10 of 73 templates run; journeys, plays, loops, autopilot, pipeline review, RFP, apps generation are browser demos. Add a "Preview" state for agents and jobs that cannot run, so a buyer who hires one is not met with nothing.
5. Hand-off contradiction (proposed in platform PRD, decided in agent PRDs) and no hand-off UI spec. Write the child-job and team-thread spec before building more agent screens.

P1: product consistency
6. Two autonomy ladders (field Auto at 10 decisions and 90%; agent autopilot at a placeholder of 5) with no shared explanation. Unify the pattern and the reset rules.
7. Renewal steps disagree (Selling: 90 days, 6 months, a year; Renewals Manager: 120, 90, 60) and health parts disagree (4 backend, 5 demo).
8. Frequency cap wording differs (2 emails a week per contact versus no third email within 7 days per merchant) and its scope (per tool or across tools) is open.
9. Credits prompt rule is unclear: chat never asks (21 Nov), yet skills, research, Apps and Run now show a cost card, sometimes from inside chat. Define which actions show a card.
10. Inbound waiting alert goes to manager in code and owner in the sheet.
11. Telegram approval scope: Workspace implies broad, agent PRDs say record suggestions only.
12. Lead status words (contacted, unqualified versus worked, disqualified).
13. Job status "running" means enabled; rename in UI to On.

P2: missing specs designers will hit
14. Empty, error, offline and permission states are rarely specified in the PRDs; this reference adds them per screen, but each needs copy.
15. Notification policy: priority, grouping, digest versus bell versus Home dedupe, aging of unread approvals.
16. Held-items queue (Capture) has no screen.
17. Disagreeing sources picker and superseded facts have no UI.
18. Undo on Send (send delay) is missing though Undo is promised broadly.
19. Setup chat step contract (4 steps, copy, skip, errors, Member path).
20. Reject reasons for the learning loop: where people type them.
21. Multi-agent cost cap per goal (Chief of Staff) has no value or UI.
22. Metric definitions and quotas: prototype has a quota model (`src/revops/QuotaBook.js`) while PRDs say no quota screen; reconcile.

Improvement suggestions (ours)
- Add an "Agent at work" activity strip on Home showing running groups and waiting counts per agent, using character states; it fulfils the PRD Home rows "what is running" and "needs the team".
- Sort Approvals by risk then age, and show "oldest waiting" to counter approval fatigue.
- Show "why this is here" on every Your day row using the signal why line, so Home and Signals share one sentence.
- Make every refusal speak (cap, AI paused, stale estimate, missing criteria, undo refused) with one toast pattern and one next action.
- Publish one signal catalogue: rule, owner agent, why-line template, clear condition, default on or off.
