# Agents module: what exists today

10 Nov 2026. Mothi: "do deep research on agents module, especially all components in `#/agents/new/custom?build=1`, see the difference between agents, jobs, skills, etc."

Method: every agents route walked in the app at 1440 wide (seed workspace), plus a read of the code. Every claim cites a file. Paths are under `src/`.

This doc is the audit. The proposal is in `ia-agents-automations-2026-11-10.md`.

## 1. The builder at `#/agents/new/custom?build=1`

Page title: "New custom job". Component: `NewCustom`, `pages/Agents.jsx:675`. `build=1` skips straight to stage 3 of 3.

| # | Component | What it does | File |
|---|---|---|---|
| 1 | Page head + back | "New custom job". Back goes to Jobs, Custom filter | `Agents.jsx:698` |
| 2 | Stepper | Describe, Questions, Test | `Agents.jsx:701` |
| 3 | Live toggle | "Not live". Disabled until saved | `components/Workflow.jsx:205` |
| 4 | Revert, Discard, Save | Draft controls. "5 new changes. Save or revert." | `Workflow.jsx` |
| 5 | Trigger card | On demand by default. 7 kinds: manual, schedule, meeting, transcript, deal, webhook, column | `workflow.js:16` |
| 6 | Step 1, Action | "Get my companies" (fetch) | `workflow.js:141` |
| 7 | Step 2, For each | Loops over the companies | `workflow.js:45` |
| 8 | Step 2.1, AI step | "Write a short note for item.name" | `workflow.js:45` |
| 9 | Step 2.2, Human approval | Approve or reject with feedback | `workflow.js:45` |
| 10 | Step 3, Action | "Send me a summary" (notify) | `workflow.js:55` |
| 11 | Add step | 7 step kinds, 8 actions | `workflow.js:45-62` |
| 12 | Test Run card | "Save and start" | `Workflow.jsx:279` |
| 13 | Build with Raya | Chat that edits the draft, 4 starters | `Workflow.jsx:279-336` |
| 14 | Instructions | Free text prompt for the whole job | `Agents.jsx:658` |
| 15 | Show on Home | Puts the result on Home | `Agents.jsx:662` |
| 16 | Runs for | Just me, My team, Everyone | `Agents.jsx:664` |
| 17 | Tools | Raya Query, Catalog, Insights, HTML report | `Agents.jsx:667`, `data.js:797` |

**Finding.** Items 3 to 13 are a workflow builder: a trigger, then fixed steps a person drew. Items 14 to 17 are agent settings: a prompt, a scope and tools. The page mixes 2 kinds of thing. Its name, "custom job", hides both.

## 2. Every concept, from the code

All runs are simulated on seed data. No model is called anywhere today.

| Concept | UI name | Who starts it | Who decides the next step | Identity and memory | File |
|---|---|---|---|---|---|
| Teammate | Agent | Owns jobs; no trigger of its own | Keyword replies in chat | Yes: name, role, alias, thread | `teammates.js:16` (12 personas) |
| Job, outbound or inbound | Job | Run now, or chat | A fixed sequence | Via its teammate | `Outbound.jsx:354` |
| Job, custom | Job | Run now; meeting trigger only | Steps a person drew | Via its teammate | `Agents.jsx:690` |
| Automation | Job idea, Automation | Run now only; no scheduler | Steps a person drew | None. Runs as a user | `data/automations.js:9` |
| Skill | Skill | A person asks | Single shot | None | `data/skills.js:8` (23 on the page) |
| Chat job | (none) | A person types a matching line | Fixed output | None | `data.js:889`, `jobs.js:231` |
| Journey | Journey | Signals and events, via tick | Rules only, by code comment | Each stage names a teammate | `journey.js:6` |
| Sequence | Rhythm | Clock tick | Fixed steps | None | `cadence.js` |
| Signal play | Starts when | A Run button | Fixed chain | None | `signalPlays.js:6` |
| Shared play | Play | Nobody; people work it | People | None | `data/plays.js:7` |
| Loop | Repeat | Schedule | Re-asks a chat prompt | The chat | `loop.js:5` |
| Approvals | Approvals | A stage move or a draft | A person | None | `approvals.js:45` |

## 3. The same thing under 2 names

1. **Job and Automation are 1 idea in 2 models.** The code comment says "automations are jobs" (`Agents.jsx:51`). They still have 2 stores, 2 trigger lists (7 kinds vs 6), 2 step lists (`ai` vs `agent`), 2 builders (`WorkflowBuilder` vs the Automations editor) and 2 "Pause all" paths.
2. **"Agent" means 2 things.** In the code it is the job record (`state.agents`). On screen it is the teammate. The Library section with id `jobs` is labelled "Agents" (`Agents.jsx:57`).
3. **"Job" means 3 things.** The agent record, the chat `JOBS` list (`data.js:889`) and the outputs in `jobs.js`.
4. **"Play" means 3 things.** Journeys render as plays (`App.jsx:59`), plus shared plays and signal plays.
5. **"Approval" means 5 things.** Stage approvals, the Approvals drawer, the workflow approval step, the automation field review, and the "Needs your approval" job state.
6. **Recurring work has 3 homes.** A job schedule, an automation schedule and a chat Loop. Only the Loop fires (`store.jsx:1524`).
7. **"Activity" is 2 pages.** The Agents Activity tab and the global `#/activity` log.

## 4. What the Jobs table mixes

Seen at `#/agents/jobs`, 9 rows:

| Row | Type shown | What it really is |
|---|---|---|
| NY AI Startup CTOs | Outbound | Goal-driven work for the Outbound Prospector |
| Deal Update | Custom | A daily digest, fixed steps |
| CRO Summit RSVP Form Intake | Custom | A form-to-CRM rule |
| Update Org Chart | Custom | A weekly fixed task |
| Weekly Forecast | Custom | A weekly report |
| Follow-up draft after external meetings | Automation | A meeting-ends rule with an AI step |
| At-risk flag | Automation | A schedule rule |
| Weekly pipeline hygiene | Automation | A schedule rule |
| Trial signups to the CRM | Automation | A webhook rule |

1 row is agent work. 8 rows are automations. 4 of those 8 are filed under an agent's name.

## 5. Routes that lose people

- `#/automations` redirects to `#/agents/jobs` (`App.jsx:204`). The automations list, its templates and Pause all never show.
- `#/journeys` redirects to `#/automations`, then on to `#/agents/jobs` (`App.jsx:203`). The journeys list cannot be reached.
- `#/sequences/new` ends at `#/agents/jobs` and drops `new=1` (`App.jsx:222-229`).
- `#/automations/new` still works and is a second builder: "What should happen on its own?"
- `#/team/<id>` is the agent page; `#/agents/a/<id>/settings` is the job page. 2 roots for 1 module.

## 6. Already decided, and in tension

- **19 Oct ADR, accepted** (`adr-agentic-journeys.md`): "Workflows for mechanical work, agents for judgement." Journeys are goal plus guardrails, planned by the teammate. Custom jobs keep the builder.
- **9 Nov IA** (`ia-agents-2026-11-09.md`): "Job = what an agent does on its own (automations are jobs)." This filed mechanical work under agents.

The 9 Nov map undoes the 19 Oct split on screen. Section 3, item 1 is the cost.

## 7. Evidence still missing

- Whether users read "custom job" as agent work or as a rule. `<TBD: 5 user sessions>`.
- Run cost per agent job vs per automation. `<TBD: measure, per ADR>`.
- How many seed jobs real users create of each kind. `<TBD: usage data>`.
