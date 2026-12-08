# Agents and Automations (platform)

Source: "Raya Agents and Automations: Product Requirements and Decisions". Scope: agents as a platform (hire, jobs, triggers, runs, run groups, hand-offs, pause), Automations, Journeys, Plays, Earned autopilot, Loops. Out: what each agent does (agent files), approvals, send guards, field autonomy, credits ledger and kill switch (Trust), the chat box (Memory and Ask Raya).

Seam: this module decides when work runs and what it may try. Trust decides what may leave Raya or change a record.

## Purpose

Let a team hand its known playbook to named agents, see every run, pay a known price for it, and approve whatever leaves Raya. Five ways to run work:

| Way | Meaning | Example |
|---|---|---|
| Agent job | An agent does 1 job from its library, on demand or on schedule | Deal Manager reviews every open deal each Monday |
| Automation | Trigger plus steps, described in words or built by hand | When a meeting ends, draft the recap and follow-up |
| Journey | Goal and guardrails per account; Raya picks the next allowed move and says why | Book a demo with every account that raised funding this month |
| Play | A leader's strategy pushed to every rep, with end date and funnel | Q1 cross-sell to accounts on the old plan |
| Loop | Any chat repeated on a schedule | Every Monday 8:00: which deals slipped last week |

## Users and jobs

| User | Jobs |
|---|---|
| RevOps and sales leaders | Hire agents, give jobs, build automations and plays, set caps |
| Reps | Approve what agents draft, run their own jobs, watch run history |
| Admins | Set caps, pause any agent, pause all, open any job to fix it |

## Functional requirements

Agents and jobs
1. Catalogue "Meet the agents": each agent has a name, role, face and a job template library (11 agents; catalogue in code holds 13 personas and 73 templates).
2. Hire: add to team with optional alias, persona notes, monthly credit cap, 2 notify toggles (run done, waiting for you).
3. Give a job from a template, a custom job or an automation. Jobs are private to their owner until shared; Admins can open any job.
4. Job settings: trigger (manual, schedule: day, weekday, week, month, time; signal; record event: created, stage changed, field changed), scope (mine or all, record type, 1 to 50 records per run, or named records), standing instructions (up to 2,000 characters each, saved only after a rule card is confirmed), guardrails (fields it may propose, confidence bar for auto-apply, most runs per day, whose access the run uses), monthly cap, Slack (off, first post waits for approval, auto summary), alerts, visibility.
5. A value that does not parse fails closed: nothing runs. Unknown signal refused on save. At most 30 steps per job.
6. Price first: before Run now, show record count and credits; Run now must carry the signed estimate or is refused.
7. Run group fans out to 1 run per record; group ends succeeded, failed or partial.
8. Job page: trigger, scope, instructions, tools, caps, next run, run history with outputs; actions Run now, pause, edit, share.
9. Pause a job, pause an agent, pause all, resume all. Paused work is skipped before it starts; nothing queued is lost.
10. At a cap (workspace, agent or job), background work waits until reset or the cap is raised; owner told once a month.
11. Retire: agent leaves the team, jobs stop, history stays.
12. One notice per finished run: "N suggestions and M drafts waiting".

Automations
13. Describe in words and Raya writes the steps, or build by hand.
14. Target: 9 triggers and 16 step types including if/else, A/B split, HTTP and code. Built: 4 trigger kinds, versions, publish, dry run, run limits.
15. Starts as a draft; runs only after a published version, after a dry run on sample data that shows cost.
16. Every version saved; one live version; restore.

Journeys
17. Goal, stages, limits, starting signals, live or paused. Per account status: active, waiting, parked, done, ended; next time; log with the rule that fired.
18. Stops and asks after 12 runs on one account.
19. Journeys list opens inside Agents; each journey keeps its own page.

Plays
20. Leader turns a strategy into a play: trigger (site visit, usage change, job change, CRM event), conditions, steps (enrich, find people, qualify, add to journey, Slack alert), end date.
21. Reps approve in batches; enrolling always lands in review; a funnel counts results.
22. Signal plays became agent job triggers; shared plays stay a page.

Earned autopilot
23. Every action type starts at "asks every time". Clean approvals (approved with no edit) are counted per agent and action type.
24. At the bar, Raya offers the next rung on the Monitor tab: review everything, follow-ups only, all steps. A person turns it on.
25. Autopilot runs still pass every check, are logged as "Raya on autopilot", and can be undone. Badge visible.
26. One edit, reject or undo resets the count to 0. Kill switch stops it at once.
27. Never on autopilot: LinkedIn steps, stage moves, first emails to new people, deletes. Approval as a whole can never be turned off.
28. A job's first Slack post waits for approval, then posts on schedule.

Loops
29. Any chat repeats hourly on weekdays, daily or weekly, until a date; notify on change or every run; on, paused, done; pauses at the credit cap.

Hand-offs
30. A hand-off is a child job with a parent, 1 level deep; never free text between agents. A child job cannot start jobs. Show both steps on the record and in the team thread.

## States and variants

| Screen or component | States |
|---|---|
| Agent card (catalogue) | not hired, hired, hired by someone else (ours), coming soon or no runnable job (ours: most templates do not run) |
| Agent card (team) | active, paused, at cap, working now (character `writing`), waiting for you (count), autopilot badge, retired |
| Job card and page | draft, on and waiting (next run time), running (live run with agent name), paused, at cap, failed last run, partial last run, deleted, private, shared, owned by someone else (read only) |
| Run now | estimate loading, estimate shown (records and credits), estimate stale (re-estimate), refused at cap, refused AI paused, started |
| Run group | queued (waiting for slot, max 3 background jobs per workspace proposed), running with per-record rows (running, done, failed), succeeded, failed, partial, settled credits |
| Automation editor | empty (describe in words), generating steps, draft, dry run running, dry run result with cost, publish, published live version, unpublished changes, version list, restore, discard |
| Journey page | live, paused, per-account status chips (active, waiting, parked, done, ended), 12-run cap reached (asks), log entries with rule |
| Play page | draft, live, ended (end date), batch review queue, funnel |
| Autopilot ladder | asks every time, earning (count), offered, on, lost (reset), locked (never-autopilot action types) |
| Loop | on, paused, paused at cap, done, run history, changed since last run |

## Navigation and entry points

Agents (tabs: Agents or team, Jobs, Activity, Skills, Library in the prototype), job page, automation editor, Activity runs list, Approvals (Trust), Journeys inside Agents, shared Play page, Loops in Threads. Start a job from chat ("run my risk report now").

## Edge cases

Explicit: paused job never starts; a run stopped before it began ends failed so the group can finish; runs past runs-per-day do nothing; kill switch queues work and resumes on release; retried queue job finds its run (run id equals queue job id).

Inferred (ours)
- Estimate changes between estimate and Run now (records added): must re-estimate.
- Owner leaves the workspace: their private jobs keep running or pause? Not specified.
- Agent retired while a run group is mid-flight.
- Two triggers fire the same job on the same record in one window.
- Journey on an account that is merged or trashed.
- Loop created in Ask only mode (read only) versus agent mode.
- Autopilot count when a different person edits (does any teammate's edit reset it).

## Agent hand-offs and multi-agent

- Child job model (planned, not built; scripted in demo). Team threads with people and agents exist on the feature branch.
- CONTRADICTION (ours): this PRD marks hand-offs "Proposed, not approved"; every agent PRD lists "Agents pass work to each other without asking" as a 30 Nov rule. UI must not imply live hand-offs until built.

## Data and events

Objects: Agent (team member), Job, Job version, Trigger, Job scope and guardrails, Run (job type, status, input, estimated and used credits, tokens, items accepted, items dropped with reasons, error, run group), Step (part of job definition; per-run step log planned), Hand-off (planned), Approval request, Signal, Journey (planned), Play (planned), Autopilot level (planned), Loop (planned). Events flow through an outbox on Redis streams. Journeys, plays, loops and autopilot counts live only in the browser today.

## Decisions recorded in the PRD

- Agents read anything and propose anything; only the gate writes or sends (database permissions, not prompts).
- Rules route, AI writes, goals end (10 Nov): deterministic next step, model fills content.
- Hand-off is a child job, 1 level deep (proposed).
- Conductor for long-running automations and journeys, with no model calls of its own (proposed).
- Hire by job: 11 named agents, each with a job library.
- 1 run per record. Price first. Caps at 3 levels. Publish gate. 12-run cap per account. Private by default.
- Earned autopilot per agent and action type (14 Nov), earned from a record, not an admin opt-in.
- Signal plays became job triggers; journeys list inside Agents (3 Dec). Loops on any chat (22 Oct).
- Not doing: peer swarm, model picks the next step, approval-off switch, model calls inside the workflow engine, agent canvas, voice calls in journeys.

## Open questions, gaps, contradictions

(PRD) Clean approvals to earn autopilot and rejects to drop it; approve Conductor; first moves per agent; who can pull a Raya-wide stop; can a reply in a person-started thread run on autopilot; plays on Growth plan only.

(ours)
- Two autonomy ladders exist: per agent and action type (this PRD, demo bar 5) and per field (Trust: 10 decisions at 90%). The UI needs one explanation of both, or a merge.
- Job status word "running" means "enabled" while runs also have "running". Rename job status to On or Active in the UI.
- "Pause for 1 agent" is planned in Chief of Staff PRD but "pause" on an agent is described as built here.
- Concurrency limit (3 background jobs) appears only in agent PRDs, not here.
- Only 10 of 73 templates run: the catalogue needs an honest "preview" state per job.
- No spec for the per-run step log the UI shows (planned) versus what the user sees during a run.

## In the prototype today

| Area | Files |
|---|---|
| Agents page and tabs | `src/pages/Agents.jsx`, `src/features/agents-pilot/index.tsx` (tabs Agents, Jobs, Activity, Skills, Library, Characters), `src/teammates.js` |
| Job settings and runs | `src/features/job-settings/job-settings.jsx`, `src/features/job-settings/run-model.js`, `src/jobs.js`, `src/features/activity/agent-activity.jsx`, `src/pages/Review.jsx` (ToReview batch) |
| Automations | `src/pages/Automations.jsx`, `src/features/automations/catalog.jsx`, `src/features/automations/new-automation.jsx`, `src/components/AutomationMap.jsx`, `src/data/automations.js` |
| Journeys and plays | `src/pages/Journeys.jsx`, `src/journey.js`, `src/components/JourneySequence.jsx`, `src/pages/Plays.jsx`, `src/pages/SignalPlays.jsx`, `src/signalPlays.js` |
| Loops | `src/loop.js`, `src/components/Loop.jsx`, Threads loops route (`#/threads/loops`) |
| Autopilot | references in `src/components/Outputs.jsx`, `src/pages/AgentChat.jsx`, `src/pages/Review.jsx`, `src/store.jsx` |
| Pause all | `src/admin.js`, `src/store.jsx` |
| Turn on and estimate | `src/components/TurnOn.jsx` |

Missing or divergent: no LinkedIn Rep in the roster; Deal Desk Analyst and Collections Manager still present (dropped 30 Nov); hand-off visualisation is scripted; run group per-record progress view to verify.

## Design-system prerequisites

- Job progress row and agent status (c8 §7, §8); run group table with per-record status tags.
- Cost card (estimate with records x credits, stale state, refusal reasons) reused by Run now, skills, research, Apps builds.
- Autopilot ladder component: rungs, count to bar, offer banner (AI tone), lock icon for never-autopilot types, reset explanation.
- Trigger builder inputs: schedule picker (day, weekday, week, month, time), signal picker, record event picker.
- Automation step list with version timeline and dry run result card.
- Journey account status chips and rule log rows.
- Character states: `writing` (working), `sleeping` (paused), `alert` (needs you), `burst` (run done), `worried` or `sad` (failed), `determined` (`comet` dash for Run now start).
- Tokens: status tones for succeeded, failed, partial, paused, at cap, draft.
