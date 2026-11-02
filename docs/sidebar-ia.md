# Sidebar IA: first principles (24 Oct 2026)

Goal: revenue teams fall in love with Raya. Love here means: they open it first every morning, they trust what it did, and they
feel it makes them look good in front of their manager.

## 1. What a revenue person does in a day

Reduced to the jobs that repeat:

1. **Start:** see what needs me now. Approvals, meetings today, deals at risk, tasks due.
2. **Work the pipeline:** which deals move, which stall, what to do next on each.
3. **Prepare:** before a call, know the account, the people, the last conversation.
4. **Ask:** get an answer from my own data, fast, with the source.
5. **Delegate:** have agents do the busywork and show me the results.
6. **Keep it right:** what Raya knows about my business, and whether it is current.

Everything in the sidebar should map to one of these six. Anything that doesn't is settings, not navigation.

## 2. What the sidebar does today

Search, New, Today, Meetings, Companies, People, Deals, Automations, Skills, Knowledge base, plus Recents and Settings.

| Row | Job it serves | Problem |
|---|---|---|
| New | Ask | Fine, but the verb "New" does not say what it does |
| Today | Start | Good. The right home |
| Meetings | Prepare | Separate from the account and deal it belongs to |
| Companies | Prepare | Account view split from people and deals |
| People | Prepare | Same split |
| Deals | Work the pipeline | Named after the object, not the job |
| Automations | Delegate | Separate from the agents that run them |
| Skills | Delegate | Separate from the agents that use them |
| Knowledge base | Keep it right | Fine |

Eight rows and Recents. Four of them (Companies, People, Meetings, Deals) describe the same accounts from different angles.
Two (Automations, Skills) are parts of agent work. A new user has to learn the product's internal shape before they can use it.

## 3. Principles

- **Start with today.** The first row a revenue person sees is what needs them now. Everything else is reached from there.
- **Name the job, not the object.** "Pipeline" beats "Deals". "Accounts" beats "Companies and People". Object names stay in CRM setup.
- **Work from the account.** A deal, its people, its meetings and its agent runs all belong to an account. One place shows them together.
- **One place per kind of work.** Agents, their jobs, their runs and their skills are one thing.
- **Few rows.** Six rows plus Settings. A new user can name all six after one look.
- **Raya is visible.** The "Ask" row is the product's voice, first in the list, with Recents under it.

## 4. Proposed sidebar

Order is the order of the day.

| # | Row | Job | Contains | Replaces |
|---|---|---|---|---|
| 1 | **Ask Raya** | Ask | New chat, Recents, search entry | New, Recents |
| 2 | **Today** | Start | Needs you (approvals, drafts), Meetings today, Deals at risk, Tasks | Today, the meetings list |
| 3 | **Pipeline** | Work the pipeline | Deals as Board, Table and Forecast. Each deal carries Raya's read (ahead, stalled, at risk) | Deals |
| 4 | **Accounts** | Prepare | Companies, People and Meetings as three tabs. An account page shows its deals, people, meetings and agent runs | Companies, People, Meetings |
| 5 | **Agents** | Delegate | Agents (roster), Jobs (one list with trigger filter), Runs, Library (templates and skills) | Automations, Skills, the Agents page |
| 6 | **Knowledge** | Keep it right | Facts, sources, files, memory | Knowledge base |
| — | **Settings** | Setup | As redesigned on 23 Oct | Settings (bottom of the sidebar, with the profile) |

Six rows. Settings and the profile stay at the bottom, where people look for them.

## 5. Why this should make people fall in love

- **The first screen is useful.** Today tells a revenue person what to do in the next hour. Nothing else in a CRM does that well.
- **Raya's work is visible.** Agents and runs sit one click from Today. A person sees what Raya did for them, and can show their manager.
- **Accounts are one place.** Preparing for a call means opening one account, not three lists.
- **The language is theirs.** Pipeline, accounts, meetings, deals at risk. Revenue teams speak this way already.
- **Fewer choices, same power.** Each row still does everything the old rows did. The difference is where people find it.

## 6. Route map

| Today | Proposed |
|---|---|
| `#/home` (New) | `#/home` (Ask Raya) |
| `#/today` (Today) | unchanged, now the first row after Ask Raya |
| `#/meetings`, `#/meetings/<id>` | `#/accounts?tab=meetings`; `#/meetings/<id>` still opens the meeting |
| `#/crm/companies`, `#/crm/companies/<id>` | `#/accounts?tab=companies`, and the same record page |
| `#/crm/people` | `#/accounts?tab=people` |
| `#/crm/deals` | `#/pipeline` (table and board are views) |
| `#/automations`, `#/skills` | `#/agents/jobs`, `#/agents/library` (per the Agents IA document) |
| `#/agents`, `#/team`, `#/team-thread` | `#/agents` (unchanged) |
| `#/knowledge` | `#/knowledge` (unchanged, label "Knowledge") |

Every old route redirects. Nothing is deleted in the first release.

## 7. Decisions needed

1. **"Pipeline" or keep "Deals"?** Recommended: Pipeline. It names the job. The record stays a deal in CRM setup.
2. **Meetings under Accounts, or its own row?** Recommended: under Accounts, with meetings today also shown in Today.
3. **Put Ask Raya first, above Today?** Recommended: yes for new users. Test with five revenue people whether Today should be first.
4. **Accounts as one row, or Companies and People as two?** Recommended: one row with tabs. Two rows repeat the same accounts.

## 8. Build order

1. Add Pipeline and Accounts as views over the existing pages (no route changes). Check with flows tests.
2. Move Meetings into Accounts. Keep `#/meetings/<id>`.
3. Merge Automations and Skills into Agents (per the Agents IA document).
4. Rename New to Ask Raya, and reorder the sidebar to the six rows.
5. Remove the old rows. Keep the redirects for at least one release.

## 9. How to check it works

- Five revenue people, each given one task: "find the deal at risk", "prepare for the Acme call", "see what the agents did this week".
  Measure time to first click and whether they get there without help.
- Count how often Today is the first screen of the day, after the change.
- Ask the same five people, after a week, which row they used most. If it is not Today, the first row is wrong.
