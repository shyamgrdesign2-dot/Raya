# ADR: Journeys as the top-level object for multi-step revenue work

Date: 19 Oct 2026. Status: Proposed, built in the prototype the same day (see Build). Decided by: open (Mothi). Prototype only: no backend, no model calls, no mailbox. Voice: designed below, not built (Mothi, 19 Oct 2026).

## Context

Raya's lead jobs run for weeks: pipeline follow-ups, demos, renewals. Today that work is split across 4 objects that do not know about each other:

| Object | File | What it does | Where it stops |
|---|---|---|---|
| Signal play | `src/signalPlays.js` | 1 buyer signal, conditions, then Enrich, Find people, Qualify, Enroll, Slack | Hands people to a sequence, then forgets them |
| Sequence + Enrollment | `src/cadence.js` | Fixed steps by day; replies classified by keyword | Any reply stops the sequence for that person |
| TeamThread | `src/handoff.js` | Goal, playbook, several teammates pass work | Scripted steps, 1 thread, not tied to a run per account |
| Workflow (custom job) | `src/workflow.js` | 1 trigger, numbered steps, If/Else, For each, approval | Runs once per trigger, holds no memory between runs |

The gap: the work that matters starts after the reply (book, prep, follow up, update the CRM, chase a stalled deal). No object owns that.

References, read 19 Oct 2026:
- Osvi Journey (osvi.ai/journey): goal, operating context (SOP, knowledge, systems), numbered stages ("AOPs"), attached agents, human decision limits, 1 memory across channels and days, Activity timeline, outcome record. Example J-2048: chat, sold-out room, voice, payment link; booking done in 2 days 22 hours. The page does not describe triggers, branches, waits or exits.
- Takeoff (hiretakeoff.com, text pasted by Mothi): loop of Signal, Decision, Task, Interaction. Decisions are deterministic. Tasks are scheduled minutes to days out. Each interaction becomes the next signal. Memory per lead.
- Neither claim set is verified by us. We take the shape, not the numbers.

## Options considered

1. Keep 4 objects, add a "next sequence on reply" rule. Cheap. Keeps the split; the account still has no single record.
2. Extend Sequence with branches and goals. Overloads a word RevOps already knows from Salesforce Sales Engagement cadences.
3. **New top-level object, Journey. Sequences become the Reach stage inside it. Chosen (proposed).**

## Decision

A Journey is a goal plus bounded rules. Raya runs 1 Journey run per account (or per deal), keeps 1 record, and picks the next allowed action whenever a signal lands.

### 1. Goal

- 1 measurable outcome, written in plain words. Examples: "Book a demo with every new CRO who replies Interested." "Renew Acme by 31 Dec."
- Each goal has a done test the prototype can check on state: meeting booked, deal stage reached, renewal date confirmed.
- Each goal has a deadline or a give-up rule (for example, 30 days with no reply). Without one, a run never ends.

### 2. Stages

Ordered stages, Osvi's AOPs in Raya's words. Default template "Outbound to meeting":

| Stage | Allowed actions | Exit when |
|---|---|---|
| Reach | Sequence steps (email, voice call, call task, LinkedIn task) | Reply or call outcome classified, or sequence finished |
| Engage | Answer reply, call back, send material, ask a referral | Interested, or Not now (park), or Unsubscribe (end) |
| Meet | Propose times, book by email or call, confirm the day before by call, send prep brief | Meeting booked |
| Commit | Post-meeting follow-up, check-in call, log next step, update deal | Deal stage reached, or goal deadline |

Channels: email, voice and Slack leave Raya; call and LinkedIn tasks go to the rep. Voice is a channel any stage can allow, not a stage of its own. Every call is logged with its transcript and outcome, so it becomes the next signal like a reply does.

- A stage lists actions it allows. Raya never takes an action outside the current stage's list.
- Runs can move back (a Meet no-show returns to Engage). Moves are logged.
- Renewal template (Isha) uses: Health check, Value recap, Commercials, Signed. Stage contents `<TBD: Mothi>`.

### 3. Teammates

- Each stage names 1 owning teammate. Default: Reach Sachin, Engage Tara or Sachin, Meet Neel, Commit Gagan. Renewals: Isha.
- Voice calls are made by the stage owner, in that teammate's name. Neel makes booking and confirmation calls by default. Rohan (Call Coach) reviews call transcripts and flags calls for a person.
- Vad (lead teammate) owns the Journey as a whole and routes. Arjun's rules apply to every stage.
- Hand-offs between stages reuse the TeamThread rule: inside Raya they happen on their own; anything that leaves Raya waits for approval.
- UI copy says "teammate". Never "agent", never "Super Agent".

### 4. Decision limits

Written per Journey, shown on its page, enforced on every action:

- Every CRM write needs approval (Salesforce admin rule, `docs/salesforce-admin-review.md`). Unchanged.
- Every email that leaves Raya follows the sequence's send mode: automatic steps only if the user turned them on, otherwise Review.
- Discounts, pricing, contract terms: always a person. Threshold field exists, value `<TBD: Mothi>`.
- Max touches per person per week and quiet hours. Values `<TBD: source>`.
- Voice: the caller says it is an AI teammate calling for the user's company at the start of every call. Calling hours, consent and recording notice per country `<TBD: verify, India TRAI and DND rules, US TCPA>`. First call to a new contact needs approval until the user turns automatic calls on. Pricing, discounts or commitments asked on a call: the teammate says a person will follow up, and files a Review item.
- Suppression list (`state.cadence.suppress`) wins over every rule, for calls as well as email.

The decision step is rule-based: same signal plus same state gives the same next action. The model only writes the content (email body, brief). This keeps runs explainable to a CRO and auditable for an admin.

### 5. Signals

A signal is anything that can move a run. Each one is logged on the run, then the decision step runs.

| Signal | Source today |
|---|---|
| Reply, with class (Interested, Not now, Out of office, Referral, Unsubscribe, Needs a read) | `cadence.js` classifyReply |
| Call outcome (Connected, No answer, Voicemail, Callback at a time, Interested, Not now, Do not call), with transcript | Not built: needs a voice provider |
| Step due (timer) | `cadence.js` nextAt |
| Meeting booked, held, no-show | `calendar.js` meetingRows (no-show not built) |
| Deal created, stage change, no reply for 2 weeks | `workflow.js` DEAL_EVENTS, `crmSync.js` |
| Website visit, usage change, job change | `signalPlays.js` TRIGGERS |
| Approval decided (approved, skipped, edited) | `store.jsx` draftApprove, draftSkip |
| Transcript processed | `workflow.js` TRIGGERS transcript |

Start signals open a run. Every other signal routes to the open run for that account. No open run: log it, do nothing.

### 6. 1 run per account

- JourneyRun replaces Enrollment as the unit of work. Key: (journeyId, accountId), optional dealId. 1 open run per pair.
- People on the account join the run as contacts. A reply from any of them is a signal to the same run.
- 1 record per run: promises made, actions done, open decisions, waiting tasks, outcome. Shown as the Activity timeline on the run and on the account page.
- Backend note for the engine owner: 1 Temporal workflow per run; signals map to Temporal signals, waits to durable timers. Frontend does not build this (decided 18 Oct 2026, see the Update in `adr-conductor-format.md`).

### 7. Execution model: a loop that reacts to events, shown as stages

Options: (a) a fixed series of steps, run top to bottom; (b) a loop: every signal wakes the run, the rules pick the next allowed action, the action's result is the next signal. **Proposed: (b), authored and shown as (a).**

Why (b) for Raya's ICP (CRO and Head of Business at growth-stage India B2B, `docs/icp-india-revenue-leaders.md`):
- Deals have several stakeholders. A reply from the CFO while the CRO's sequence is on step 3 must change the run, not wait for step 4.
- Events arrive out of order: a callback asked on a call, an out-of-office, a reschedule, a stage change in the CRM. A fixed list handles these only by stopping, which is today's gap.
- Voice makes this worse for (a): 1 call can return 7 outcomes, each with a different next action.

Why it is shown as (a) anyway: the second reader is RevOps and the CRM admin, who approve. They need to read the plan as an ordered list and predict it. So the editor shows stages and their default steps in order; the loop only moves between them by written rules, and the run log shows which rule fired.

Fixed steps stay where they fit: inside the Reach stage, the sequence runs in order until the first reply or call outcome.

### 8. Win/loss: what moved a deal

Every log line is typed (signal, decision, action, stage, outcome) and every decision names the rule that fired. So the record answers "what moved this deal" without a model:
- **Factors:** a rule that fired ("Interested reply → Meet"), a tag ("Started from a buying signal", "Loss reason: Price" from the CRM close), or a fact read from the record (first reply within 7 days or after 3 weeks, more than 1 contact, moved back a stage).
- **Stage time:** days in each stage, from the stage changes in the log.
- **Compare:** for closed runs, each factor's count in won vs lost runs, marked "Only won" or "Only lost", and average days per stage. Headline: the stage with the biggest won vs lost gap.
- **Act:** open runs off the won pattern are listed: slower in their stage than every won run, or showing a factor seen only in lost runs. Each run page shows "What moved it" (forward and back moves with the rule) and the same checks.
- Counts only. Under 10 closed runs the page says the sample is too small to call a pattern.

## Data model (proposed, frontend)

| Object | Prefix | Fields | Links |
|---|---|---|---|
| Journey | `jny_` | name, goal { text, doneTest, deadlineDays, giveUp }, stages [{ id, name, teammateId, actions[], exits[] }], limits { approvals[], discountMax, touchesPerWeek, quietHours }, starts[] (signal types), status (draft, live, paused) | ownerId, sequenceIds[] (Reach) |
| JourneyRun | `jrn_` | status (active, waiting, parked, done, ended), stageId, nextAt, startedAt, endedAt, due { kind, text, draftId? }, meetingAt, outcome { kind, line }, log [{ at or day, kind, stageId, by, text, rule?, tag? }] | journeyId, accountId, dealId?, whoIds[], enrollmentIds[], sequenceId |

Ids follow `DATA_MODEL.md`: prefix + `_` + ULID from `newId`. Seed runs use the RAYASEED format.

## Mapping from today's objects

| Today | Becomes | Migration |
|---|---|---|
| Sequence | Stays. Used as the Reach stage's step list. Still editable on the Sequences page | None. `sequenceId` referenced from Journey |
| Enrollment | Lives on inside a run (`enrollmentIds`). Its reply ends Reach, not the Journey | Wrap each active enrollment in a run of a default Journey |
| Signal play | Becomes a Journey start signal plus a filter. Enrich, Find people, Qualify stay as start steps | Keep the page; "Enroll in a sequence" step becomes "Start a Journey" |
| TeamThread | Its goal, playbook and members become a Journey; a thread becomes the chat view of 1 run | Keep threads readable; new goals create Journeys |
| Workflow builder | The editor for a Journey's stages, actions and exits. Custom jobs stay for one-shot work | Builder gets a Journey mode; no change to existing jobs |
| Agent with `sequenceId` | Its teammate becomes the Reach owner | Read-only link kept |

## Build (prototype, 19 Oct 2026)

Files: `src/journey.js` (templates, seed runs, rules, tick, win/loss), `src/pages/Journeys.jsx`, `src/styles/journeys.css`. Hooks: `store.jsx` (journeyStart, journeyTask, journeyEnd, journeyToggle; tick after every change), Review (journey drafts under their teammate), account page card, signal play "Also start a New logo journey", team thread menu "Track as a journey" or "Open journey run". Routes: `#/journeys` (Open pipeline, Won, Lost, Win/loss), `#/journeys/<id>`, `#/journeys/r/<runId>`.

- Templates: New logo (Reach, Engage, Meet, Commit; done at Closed Won) and Renewal (Health check, Value recap, Commercials, Signed). The ADR's "Outbound to meeting" became New logo so won and lost can be read.
- Seed: 10 runs. Open: Acme, Limon (moved back to Engage), Northstar, Helix. Won: Ridgeview, Sable. Lost: Pellam, Tidewater (no close dates in the seed, shown as Day N). Renewals: Corvid (at risk), Brightline.
- Checked in the browser, 19 Oct: Northstar's task Done booked the meeting; the clock moved it to Commit with a follow-up in Review; approving it set "Waiting for the deal"; closing the deal won in the CRM ended the run Closed Won and Win/loss counted 3 won, 2 lost. No console errors.
- Not built: voice, a booking on the calendar from a journey (logged only), live renewals start from contract dates, journey editor in the workflow builder.

## Consequences

- One place answers "where is this account and what happens next". The CRO view and admin audit read from the run log.
- Sequences keep their meaning for RevOps buyers. No rename of a known word.
- More state per account. Run log size and retention `<TBD: source>`.
- Rule-based decisions mean templates must cover common paths. "Needs a read" replies always go to a person.
- Risk: building 4 migrations at once. Mitigation: rollout order above, 1 per build.

## Open questions for Mothi

1. Run per account or per deal as the default key? Proposed: account for outbound, deal for Commit and renewals.
2. Name in the UI: "Journey" or "Play"? "Plays" is already a Team-plan route (`App.jsx`). Proposed: Journey.
3. Plan gating: Journeys on all plans, or Team only like Plays?
4. Discount threshold and touch limits.
5. Renewal stage list.
6. Voice provider and languages for India (English, Hindi, others). `<TBD: Mothi>`.

Reopening this ADR after approval needs Mothi's call, not a session's.

## Update: sequencing inside journeys (19 Oct 2026, later)

Built after Mothi asked why journeys had no visible sequencing and why Journeys and Sequences were separate sidebar items.
- Sidebar: 1 item, Journeys, with 2 tabs (Journeys, Sequences). `#/sequences` still works and lights Journeys.
- Journey page: a Sequence card for the Reach stage. Steps edit in place (channel, day, subject, auto or Review, add, remove). Shows how many open runs sit on each step. Pick another sequence or make a new one. Renewal shows its stage emails instead.
- New journey: from the New logo or Renewal template, with a new 4-step sequence or an existing one (`journey.js newJourney`, `journeyCreate` in store).
- Run page: each person's steps (`components/JourneySequence.jsx RunPeople`), with Done or Skip on a due Call or LinkedIn task. Next reads "Step 2 due for <name>: LinkedIn task".
- Fix: a start that enrols nobody (everyone already in a sequence, or no verified email) now says so and waits for a person. Before, it logged "Step 1 drafts wait in Review" with no drafts.
- Checked 19 Oct: Northstar run, step 1 approved, LinkedIn task done, step 3 sent, "Not now" reply moved the run to Engage and parked it 30 days.

## Refactor: journeys own their rhythm (19 Oct 2026, latest)

Mothi asked to rebuild the module from first principles. A journey is the only thing you start. A sequence is now its **Rhythm**: the steps inside Reach.
- Sidebar: Journeys, no tabs. `#/sequences/<id>` opens its journey's Rhythm tab. `#/plays/<id>` from the same day lands on Journeys. Shared plays (Team plan) keep `#/plays/<id>`.
- New template, **Simple outreach**: Reach only, a reply ends the run as Replied. Every sequence with no journey becomes one (`journey.js ensurePlays`, run on every change), with 1 run per account it had people at.
- Journey page tabs: **Board** (open stages, needs-you cards first, closed as 1 line, Board or List), **Rhythm** (steps with labelled columns, due now, replies), **Writing** (Tuning), **People** (everyone in the runs), **Settings** (goal, starts when, stages, limits, sending).
- 1 entry point: **Add to journey** on People (`store addToPlay`), signal plays start runs in the journey that owns the rhythm.
- **Describe it in chat**: "Start a journey: ..." returns a card with the accounts that fit, why, who is ready at each, the rhythm and the limits. Start is off when nobody is ready.
- Not built: adapting the rhythm per account (Guided mode), Inbox merging Review and due tasks, People and Opportunities folded into Accounts.
