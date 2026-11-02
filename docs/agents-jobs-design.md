# Agents and Jobs: design (24 Oct 2026)

Scope: how a rep and the GTM lead see and act on work that Raya runs. Settles the open questions in docs/agents-ia.md and docs/sidebar-ia.md.
Status: design, not built. The app still has Automations as its own row.

## 1. Who uses it

- **Sales rep (daily):** asks what Raya did, and what needs approval. Pauses or approves. Rarely builds.
- **GTM lead (most use):** asks what is running, what to build next, and whether it works. Builds, tests, publishes, manages skills.

Design for the GTM lead's build path. Keep the rep's view to reading, approving and pausing.

## 2. Nouns

| Noun | Meaning | Shown as |
|---|---|---|
| Agent | Who does the work | Agents |
| Job | One piece of work that runs, once or on a trigger. A simple assignment or a multi-step flow. | Jobs |
| Run | One execution of a job | Runs, and on the job |
| Skill | A capability an agent may use | Skills, in agent settings |

Retired as separate nouns: Automation, Team thread (becomes a Run with several agents), Library (becomes "New job" > From a template).

Rule: a job is a job whether it was made from a template, described, or built step by step.

## 3. Screens

**Sidebar:** one row, Agents. Automations row removed. Old routes redirect.

**Agents, tabs:** Agents | Jobs | Runs. Skills and Connectors sit under the GTM lead's settings (Agents > Settings), with a link from Agents.

**Jobs (the one list):**
- Columns: Job, Trigger, Last run, Status, Next step.
- Trigger in plain words: "When I ask", "Every day at 08:00", "When a deal changes", "When an email arrives".
- Status: Needs you, Running, Paused, Draft.
- Filters: Needs me (default for reps), Running, Paused, Drafts, All.
- Row click opens the job. The job page has Run history, Edit, Test, Publish, Pause.

**Job page:**
- Header: name, trigger, status, one primary action (Publish if draft, Pause if running).
- Tabs: Overview (what it does, last result), Steps (the builder), Runs, Settings (agent, skills, channels, limits).
- Test sits next to Publish. A draft cannot be published until it has been tested.

**New job (one button, one menu):**
1. From a template
2. Describe it (Raya drafts the job)
3. Build step by step (opens the Steps tab)

**Runs:** every run, newest first. Filter: Needs approval, Running, Done, Failed. A run that needs approval has the approve action on the row.

## 4. Approvals

- Approval happens on the run.
- Today shows one line per approval, linking to the run. No separate approval list.

## 5. Who sees what

| Role | Sees | Does |
|---|---|---|
| Rep | Agents, Jobs (Needs me), Runs | Approve, pause |
| GTM lead | Everything above | Build, test, publish, manage skills and connectors |
| Admin | Settings, connectors | Connect apps, set limits |

## 6. Route map

| Today | Proposed |
|---|---|
| `#/automations` | redirect to `#/agents/jobs` |
| `#/automations/<id>` | `#/agents/jobs/<id>` |
| `#/agents/jobs` | `#/agents/jobs` (now includes automations) |
| `#/agents/runs` | unchanged |
| `#/agents/explore` | `#/agents/new` (From a template) |
| `#/skills` | `#/agents/settings/skills` |

## 7. Build order

1. Put automations into the Jobs list with the trigger column. Redirect `#/automations`.
2. Add the Needs me filter and the Needs you status.
3. Move the job page into the tabs above. Test sits beside Publish.
4. One "New job" menu with the three paths.
5. Move skills and connectors under Settings. Remove the Automations row.

Each step ships alone and is checked with the flows tests.

## 8. How to check it

- Five reps and the GTM lead, each given the same three tasks: find what ran this week, pause one job, create a new job. Time each task. Count the clicks. Note every word they hesitate on.
- Pass: reps finish without help. The GTM lead publishes a tested job in under five minutes.
- Fail: any task needs the docs, or a rep opens the wrong list first.

## Status, 24 Oct 2026

- Step 1 built: automations sit in the Jobs list with a trigger column, the template library at its foot, Pause all in its menu. `#/automations` redirects.
- Step 5 part built: the Automations sidebar row is gone. `#/skills` opens Agents > Skills; skill pages keep `#/skills/<id>`. Connections left Settings; apps connect in Agents > Connectors only. Help no longer repeats sidebar rows.
- Marketplace (Mothi, 24 Oct 2026): the hub's 4th tab, 4 sections: job templates, automation templates, Skills, Connectors. The 2 libraries are 1 place now. Old explore, skills and connectors routes open their section.
- Steps 2 to 4 built (24 Oct 2026): the Jobs status filter (Needs me, Running, Paused, Drafts, All; members start on Needs me), the job page tabs Overview, Steps, Runs, Settings with Test beside Save and Live gated on a passed test, and 1 New job menu (From the Marketplace, Describe it, Build step by step).

## 9. Open decisions

1. Trigger column wording. Recommended: plain phrases, as above.
2. Skills in Settings or Agents. Recommended: Settings, since reps never browse them.
3. Whether a Team thread is a job or a run. Recommended: a run.
