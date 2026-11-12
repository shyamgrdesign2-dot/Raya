# Agents and automations: 2 things, 2 homes

10 Nov 2026. Status: approved by Mothi ("Yes, start step 1"). Steps 1 and 2 built 10 Nov. Audit and evidence: `agents-audit-2026-11-10.md`.

Mothi: "I need you to separate between agents & automations. Start from first principles thinking and right IA structure."

## 1. First principles

Strip the names. Everything in the module answers 3 questions:

1. **Who starts it?** A person asks, a clock, or an event.
2. **Who decides the next step?** A person, in advance, or the AI, at run time.
3. **What do you hold it to?** Did it run, or did it get the outcome.

Question 2 is the cut. It splits the module cleanly:

| | Automation | Agent |
|---|---|---|
| The next step is decided | By you, before it runs. You drew the steps | By the agent, at run time, from what it sees |
| You give it | A trigger and steps | A goal, a scope and limits |
| Same input, same output | Yes | No. It adapts |
| You judge it by | Did it run, and did each step work | Did it get the outcome |
| When it goes wrong, you | Fix a step | Coach it: a rule, an example, a tighter limit |
| Has a name and memory | No | Yes |
| Real-world twin | A rule in a spreadsheet or in Zapier | A hire on your team |

The test for any item: **"If it went wrong, would I fix a step or coach someone?"** Fix a step: automation. Coach: agent.

An AI step does not make an automation an agent. "Write a short note for each company" is 1 model call inside steps you drew, like a formula in a cell. The AI fills a blank. It does not pick the next step.

## 2. The nouns

5 nouns. Each has 1 meaning everywhere.

| Noun | Means | Not |
|---|---|---|
| **Agent** | A named AI teammate that owns outcomes and decides how to get them | A job record (today's `state.agents`) |
| **Job** | 1 outcome an agent owns: a goal, who is in, limits | A rule, a template, a chat idea |
| **Automation** | When this happens, do these steps. No name, no memory | A custom job |
| **Skill** | 1 thing Raya can do when called: call prep, deal review | A job, a chat idea |
| **App** | A tool Raya connects to | A connector |

2 shared parts, used by both agents and automations:

- **Run.** 1 execution of a job, an automation or a skill. Every run lands in 1 log: `#/activity`.
- **Approvals.** The fence. Anything that leaves Raya or writes to the CRM waits in the 1 Approvals drawer, from either side.

How they relate, 1 way only:

- An agent works its jobs and calls skills.
- An automation runs steps. A step can call a skill, or hand a record to an agent ("Assign to agent").
- An agent never edits an automation. An automation never plans.

## 3. Where every item goes

| Today | Becomes | Why |
|---|---|---|
| 12 teammates | Agents | Named, owns outcomes |
| Outbound and inbound jobs | Agent jobs | Goal: book meetings, answer inbound. The agent picks the moves |
| Journeys you draw | Automations, on the canvas | Mothi, 10 Nov: "Automations canvas". You draw the path, so you fix a step. See `automations-ux-2026-11-10.md` |
| Journeys an agent plans (`#/journeys`) | Agent jobs | The 19 Oct ADR: goal plus guardrails, planned by the teammate. A drawn journey hands off with "Assign to agent" |
| Step-built jobs: Deal Update, Update Org Chart, RSVP Form Intake, Upsell report | Automations | Fixed trigger, fixed steps |
| Jobs hired from the Library, like Weekly Forecast | Agent jobs | A template a teammate owns. No steps you drew |
| Automations a1 to a4 | Automations | Same |
| Builder at `#/agents/new/custom` | The 1 automation builder | It is a workflow canvas |
| Signal plays | Automation templates ("When a signal fires, enrich, qualify, assign to agent") | Fixed chain |
| Sequences | Material an agent job uses, not a separate noun | ADR: no rhythm days for the user |
| Morning brief, meeting prep, meeting follow-up, event follow-ups | Built-in automations, listed with a Built-in badge | The 9 Nov discovery found 15 things that run on their own, in 6 places |
| Chat Loop ("Repeat") | An agent job, owned by Chief of Staff | You wrote a prompt, not steps |
| Chat `JOBS` (first-run ideas) | Skills | Single shot, a person asks |
| Autofill | A skill, reached from Knowledge | Single shot |
| Shared plays | Stay with Companies and Deals | People work them. Not automation, not agent |

## 4. The map

Sidebar: Agents and Automations become 2 rows, side by side.

**Agents** (`#/agents`)

| Tab | Route | Holds |
|---|---|---|
| Team | `/agents` | Your agents. Needs-you first |
| Jobs | `/agents/jobs` | Agent jobs only: outbound, inbound, journeys, repeats |
| Skills | `/agents/skills` | What Raya and agents can do when asked |
| Hire | `/agents/hire` | Agent templates. Today: Library > Agents |

Agent page: `/agents/<id>`, with tabs Chat, Jobs, Rules, Runs. Today it is `#/team/<id>`, which stays as a redirect.

**Automations** (`#/automations`)

| Tab | Route | Holds |
|---|---|---|
| All | `/automations` | Every automation, built-in ones too. Live, Paused, Draft |
| Runs | `/automations/runs` | What ran, with the step that failed |
| Templates | `/automations/templates` | Today: Library > Job ideas, plus signal plays |

Automation page: `/automations/<id>`, with tabs Steps, Runs, Versions, Limits.

**Apps** move to Settings > Apps, their 1 home. Agents and automations link there when they need one.

## 5. The builder, split

The 17 parts of `#/agents/new/custom?build=1` go to 2 places:

| Part | Goes to | As |
|---|---|---|
| Trigger card, steps, For each, AI step, Human approval, Add step | Automation builder | Same |
| Test Run, Live toggle, Revert, Discard, Save | Automation builder | Same |
| Build with Raya | Automation builder | Same |
| Instructions | AI step | The prompt for that step only |
| Tools | AI step | Tools that step may use |
| Runs for (me, team, everyone) | Automation settings | "Runs on": whose records |
| Show on Home | A step | "Post to Home", next to Notify and Slack |
| Describe, Questions stepper | Both builders | Describe in words first, then check |

The **agent job builder** has no canvas. It asks 4 things: the goal, who is in, the limits, and which agent. Then it shows the agent's first plan, in plain lines, for approval.

1 builder per noun. Merge `WorkflowBuilder` and the Automations editor into 1. Keep 1 trigger list and 1 step list (today `workflow.js:16` and `data/automations.js:20` differ).

## 6. Entry points

| Entry | Goes to |
|---|---|
| "New" on Agents | Hire an agent, or give an agent a new job |
| "New" on Automations | Describe it, start from a template, or build by hand |
| Chat: "every Monday, send me..." | Raya asks 1 question: "Fixed steps, or should an agent handle it?" Default: automation if it is the same steps each time |
| An agent's Jobs tab | New job for this agent |
| An automation step "Assign to agent" | Pick an agent and a job |
| Search | Agents, jobs, automations and skills, by name |

## 7. Routes

Route ids stay where they can. Old links redirect.

| Old | New |
|---|---|
| `#/agents/new/custom` | `#/automations/new` |
| `#/agents/jobs?kind=custom` | `#/automations` |
| `#/automations` (now redirects to Jobs) | Stops redirecting. It is the list |
| `#/journeys`, `#/journeys/<id>` | `#/agents/jobs`, `#/agents/jobs/<id>` |
| `#/team/<id>` | `#/agents/<id>` |
| `#/agents/marketplace?sec=automations` | `#/automations/templates` |
| `#/agents/connectors` | `#/settings/connectors` |

## 8. Decisions for Mothi

1. **Reverse the 9 Nov line "automations are jobs".** This proposal restores the 19 Oct ADR split. Recommended: yes.
2. **Sidebar: 2 rows, or 1 row with 2 tabs.** Recommended: 2 rows. "Who works for me" and "what runs on its own" are 2 questions.
3. **Do the 4 seeded custom jobs lose their agent owner?** Decided in step 2: yes. They run as their user, and the agent stops listing them.
4. **Chat Loop.** An agent job (recommended) or an automation with 1 AI step.
5. **Skills under Agents, or a shared Library.** Recommended: under Agents, and the automation builder's "Run a skill" step picks from the same list.

## 9. Build order, once approved

1. **Built 10 Nov.** Labels and routes only: Automations as its own sidebar row and list. Custom jobs filed under it. Details below.
2. **Built 10 Nov.** 1 builder: merge the 2 editors, 1 trigger list, 1 step list.
3. Agent job builder: goal, scope, limits, agent. No canvas.
4. Built-in automations listed. Agent-planned journeys (`#/journeys`) moved to Agents > Jobs. Drawn journeys live on the Automations canvas.
5. Tests: a test that fails if a job row has steps, or an automation row has an agent owner.

## 10. Risks

- A data move. `state.agents` with `kind: 'custom'` moves to the automations store. Needs a migration and a backup.
- Users who learned "job" for everything. The 9 Nov map is 1 day old, so the cost is low now and grows later.
- Cost. Agent jobs call a model on every event; automations do not. Showing the split also shows the price. `<TBD: run cost per kind>`.

## 11. As built (10 Nov 2026)

**Step 1.** Automations is its own sidebar row (icon `webhook`; bolt is Signals) and list. Agents > Jobs lists agent jobs, filter All, Outbound, Inbound. Library has 3 sections: Agents, Skills, Apps. Pause all lives on Automations. `#/agents/custom`, `#/agents/jobs?kind=custom` and `#/agents/marketplace?sec=automations` go to `#/automations`; `#/journeys` to `#/agents/jobs`.

**Step 2: 1 builder, 1 model.** Mothi chose "Full move".

- **The test** (`isStepJob`, `src/data/automations.js`): a job built with steps, or with no Library template, is an automation. A job hired from the Library stays an agent job and shows as Library on Jobs. So Weekly Forecast moves back to Agents.
- **Moved**, same ids: Update Org Chart, CRO Summit RSVP Form Intake, Deal Update, Upsell Deal Demo Report. Each has its steps written in the 1 step list.
- **Migration.** On load, step jobs in a saved workspace move to the automations store once. Each is kept raw first under `raya.backup.stepJobs.v1`. Their job runs leave with them.
- **1 list each.** Triggers gain Transcript ready and Form submitted. Old steps map on: Stop if false to If / else, If / Else to Split, For each lifts its body (a run is per record already). Human approval drops: drafts and changes always wait in Approvals.
- **Removed**: the step builder (`Workflow.jsx`, `workflow.js`, `workflow.css`), its calendar trigger in the store, and the Steps tab on a Library job.
- **Links.** `#/agents/new/custom?p=` opens New automation with the words kept. `#/agents/a/<id>` of a moved job opens `#/automations/<id>`. Chat's "Set up this automation" and Agents' suggestions open New automation. The Specialists button reads Find an agent and opens the Library.
- **Seed roster.** Deal Manager and Renewals Manager had jobs only through moved step jobs. They now show as not hired. Hired in the seed: Outbound Prospector, Inbound Responder, Forecast Analyst.

Not done: step 3, the agent job builder. Home still shows no automation output, as before. The seeded Deal Update and Upsell outputs are gone; their Runs tab shows simulated runs per record.

<!-- TESTS -->

## 12. Principle: rules route, AI writes, goals end

Mothi, 10 Nov: "ultimate goal is to make everything deterministic ai and goal driven". Status: proposed in `.pipeline/adr/ADR-002.md`.

1. **Rules route.** Every choice of next step is a rule over CRM records. Same record, same path. Each choice shows its evidence.
2. **AI writes.** A model fills content inside a step: a draft, a summary, a field suggestion. It never picks the next step.
3. **Goals end.** Every journey and agent job has a goal and exit rules from CRM records. A record leaves the moment it meets one.
4. **Agents, under the rule.** An agent picks from a fixed list of moves, inside limits, toward its goal. It does not write its own steps. This narrows section 1, where agents decide the next step at run time.
5. **People approve.** Anything that leaves Raya or writes to the CRM waits in Approvals, as today.

Built so far: the journey canvas reads emails, meetings, website visits, Signals, deals and ICP fit (`src/data/journeyFacts.js`). Not built: agents picking from a fixed list of moves.
