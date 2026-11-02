# Agents: information architecture (23 Oct 2026)

Scope: everything a person does with agents (formerly "teammates"): who they are, what they are asked to do, what they did,
and where new ones come from. Settings and CRM are out of scope.

## 1. What exists today

Sidebar: no agents row. Reached through search (Cmd+K), Home, `#/agents`, and the top-bar menu on phones.

`#/agents` (page title "Agents") has four tabs:

| Tab | Route | Shows |
|---|---|---|
| Team | `#/agents` | The agents you have hired, each card with a status and its latest result |
| Explore | `#/agents/explore` | The library of job templates, grouped by what they do |
| Jobs | `#/agents/jobs` | Every job, with a kind filter (outbound, inbound, custom) |
| Runs | `#/agents/runs` | Run history across all jobs |

Other routes:
- Agent detail: `#/agents/a/<id>` (its chat), `#/agents/a/<id>/settings`
- Agent chat: `#/team/<id>` (one thread per agent, across its jobs)
- Team threads: `#/team-thread` (several agents on one goal)
- New job: `#/agents/new/outbound`, `#/agents/new/custom`, and "New job" on Explore

Next to it, in the sidebar: **Automations** (`#/automations`) and **Skills** (`#/skills`), both in the Automate section.

## 2. Problems

1. **Three lists of things that run.** Jobs (Agents), Automations (sidebar) and Team threads each show work that runs on its own.
   A person cannot tell which list to check.
2. **Two libraries.** Explore (job templates) and Skills (reusable instructions) both answer "what can an agent do?".
3. **Runs are split.** Run history sits under Agents, but the approval queue sits under Today and Notifications. A run that needs approval
   is in two places.
4. **Creating is spread out.** "Hire a teammate", "New job" on Explore, "New job" in the page menu, and Start Prospecting on Home
   all start the same thing with different labels.
5. **Four words for one thing.** Agent, teammate (old copy), job, automation.
6. **The sidebar hides the main feature.** Agents are the product, and the sidebar has no entry for them.

## 3. Principles

- **One noun per thing.** Agent = who does the work. Job = one assignment an agent carries out, once or on a trigger.
  Run = one execution of a job. Library = templates for starting a job. Skill = a capability an agent can use.
- **One list per kind of work.** Anything that runs on a trigger is a job, whether it was created by hand or from a template.
- **Create once.** One entry point: "New agent" or "New job", with a choice of how: from the library, describe it, or build it.
- **Show approvals where the work is.** A run that needs approval is shown on the run, and in the Today queue as a link to it.

## 4. Proposed structure

Sidebar: one row, **Agents**, in its own section (above Records). Its page has four tabs:

| Tab | Holds | Replaces |
|---|---|---|
| **Agents** | The roster. Each agent: status, what it owns, the chat, its settings (skills it may use, channels, limits) | Team tab, agent detail, teammate chat |
| **Jobs** | Every job, one list. Filter by trigger: "When I ask", "On a schedule", "When a deal changes", "When an email arrives" | Jobs tab, Automations (sidebar) |
| **Runs** | Every run, newest first. Filter by status: running, needs approval, done, failed | Runs tab; approval pieces of Today |
| **Library** | Job templates, and the skills agents can use, in two groups | Explore tab, Skills (sidebar) |

Team threads move into Runs, as a filter: "Conversations between agents".

Create: one button, "New", with three choices: "From the library", "Describe it" (Raya drafts the job), "Start from scratch".

Sidebar change: Automations and Skills rows are removed. Their routes stay and redirect to the matching tab.

## 5. Route map

| Today | Proposed |
|---|---|
| `#/agents` | `#/agents` (tab: Agents) |
| `#/agents/a/<id>` | `#/agents/a/<id>` (unchanged) |
| `#/agents/a/<id>/settings` | unchanged |
| `#/team/<id>` | unchanged (agent chat) |
| `#/team-thread`, `#/team-thread/<id>` | unchanged, linked from Runs |
| `#/agents/jobs` | `#/agents/jobs` (tab: Jobs) |
| `#/automations`, `#/automations/<id>` | redirect to `#/agents/jobs`, same id |
| `#/agents/runs` | `#/agents/runs` (tab: Runs) |
| `#/agents/explore` | `#/agents/library` (redirect from explore) |
| `#/skills`, `#/skills/<id>`, `#/skills/new` | `#/agents/library?tab=skills`, same id |
| `#/agents/new/outbound`, `#/agents/new/custom` | unchanged, reached from "New" |

## 6. What this changes for people

- A person with an agent question goes to one place: Agents.
- Automations and Skills stop being separate products. A job with a trigger is an automation, and a skill is something an agent uses.
- The approval queue stays in Today. Each item links to its run.

## 7. Decisions needed

1. **Merge Automations into Jobs?** Recommended: yes. One list, filtered by trigger.
2. **Skills in the Library, or their own tab?** Recommended: Library, grouped as "Job templates" and "Skills".
3. **Team threads under Runs, or under Agents?** Recommended: Runs, since a thread is a run that involves several agents.
4. **Sidebar: one row or keep Automations and Skills?** Recommended: one row, Agents.

## 8. Build order

1. Rename the page and tabs (Team, Explore → Library, Jobs, Runs). No route changes yet.
2. Merge the Automations list into Jobs, with the trigger filter. Redirect `#/automations`.
3. Move Skills into the Library. Redirect `#/skills`.
4. Remove Automations and Skills from the sidebar. Add the single Agents row.
5. One "New" menu with the three creation paths.

Each step ships on its own and is checked with the existing flows tests.
