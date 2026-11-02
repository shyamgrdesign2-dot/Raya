# Teammate UI vNext, built on Mavis in production

**TL;DR.** Mavis in production is 1 assistant with 1 name, living in Telegram and Slack. Raya vNext is a web app with 12 named teammates. Most of the 9 UI improvements already have an engine underneath in Mavis. 2 things are missing: a web API for raya-app to read and act on, and a teammate identity on every task. Build those 2 first. Everything else is mostly surfacing what Mavis already does.

Source: `mothivenkatesh/comarketer`, branch `app/mavis-release`, head `07b581e` (13 Oct 2026). Read on 15 Oct 2026 from the repo, not from a running system.

## What production is today

- **1 persona.** `agents/persona.py` builds every reply from `settings.agent_name`: 1 name per deployment.
- **Specialists are internal.** `agents/specialists/` (calendar, inbox, knowledge, research) are workers the orchestrator fans out to. The user never sees them as people.
- **Channels:** Telegram and Slack (`channels/`). There is no web UI.
- **API surface:** `api/routes/` has connect, health, integrations, oauth, slack and telegram. There is no route a web app could use to list tasks, approvals or results.

## The 9 improvements, mapped

| # | UI improvement | Already in Mavis | Gap for vNext |
|---|---|---|---|
| 1 | Finished work in the card, with Approve, Edit and Reject | `policy/approvals.py`: buttons, text decisions, reminders, expiry, double-tap safe. `channels/progress_card.py`: 1 live card per task with Cancel | Web API for approvals and results. A web card that renders the artifact and uses the same approval states |
| 2 | First real result in the first session | `tools/integrations/first_sync.py`. Attention backfill: last 14 days, up to 40 emails, then 1 "first look" summary | Make the first look the teammate's first message. 1 first output per teammate role |
| 3 | Every task shows whose work it is | Nothing. 1 persona, specialists hidden | Add a teammate id to tasks, approvals, outbox messages and progress cards. **This is the biggest backend change** |
| 4 | The face is the status | `channels/presence.py` (seen reaction, typing), `agents/reactions.py` (mood reactions with frequency rules), progress card states | Map those states to the eyes: typing is working, pending approval is needs you, final card is done. Reuse the frequency rules so faces don't over-react |
| 5 | "Next up" line per teammate | `timers/`, `domain/wakeups.py`, `initiative/routines.py` (routines that reschedule themselves), `loops/` (open loops) | Expose the next wakeup per teammate through the web API |
| 6 | Show what the teammate learned | `attention/learning.py` (per-kind thresholds learned from button feedback), `memory/profile.py` (profile card), `memory/extractor.py` | Write a short "learned" event when either changes. Show it as a chip in chat |
| 7 | Morning stand-up in Slack | Adaptive morning check-in (routines), Slack channel with interactive buttons (`channels/slack_interactive.py`) | Split the 1 morning message into 1 line per teammate with a face, once #3 exists |
| 8 | Autonomy setting per teammate | `policy/risk.py`, `store/repo/policy_rules.py`, approval gate on every outward action. Money and security thresholds can only move a little (`SENSITIVE_MAX`) | Store policy rules per teammate. Keep the money, security and Salesforce caps fixed whatever the setting |
| 9 | Tidy the Teammates grid | n/a | Front end only, in raya-app |

## Build order

**Step 1. Front end only, in raya-app, on mock data.** Ideas 9, 4 and the visual half of 1. No backend change. This tells you if the design works before engineering commits.

**Step 2. The 2 backend foundations in Mavis.**
- A read and act API for the web: tasks, approvals (approve, edit, reject), results, next wakeups, teammates. Same auth and tenant checks as the existing routes.
- Teammate identity: 1 id on tasks, approvals, outbox and cards; persona built per teammate instead of per deployment. Specialists can keep running underneath. A teammate is the face and the job, not a new agent runtime.

**Step 3. Surface what Mavis already does.** Ideas 2, 5, 6, 7 and 8, each a thin layer on an existing module.

## Decisions to make

1. **Is a teammate a persona over shared specialists, or its own agent?** My recommendation: persona over shared specialists. It keeps 1 runtime, 1 memory graph and 1 approval gate.
2. **Where does approval happen first: web, Slack or Telegram?** All 3 should resolve the same approval record. The existing double-tap guard already makes that safe.
3. **Memory per teammate or per user?** Per user, with a teammate tag on what each one learned. Splitting the graph would weaken the per-seller memory bet.

## README fix needed

The status table in the production README is out of date. It marks these as Planned or not merged, yet the branch has code for them:

| README says | Code in the branch |
|---|---|
| Long-term memory "merging next" | `src/mavis/memory/` |
| Proactive engine, Planned (Phase 3) | `src/mavis/initiative/`, `src/mavis/timers/` |
| Gmail and Calendar, Planned | `src/mavis/attention/`, plus the README's own Attention layer section |
| Multi-agent orchestration with approve, edit and cancel, Planned | `agents/orchestrator.py`, `policy/approvals.py` |
| Slack and Notion, Planned | `channels/slack*.py`, `tools/integrations/native/slack.py` |
| Sandbox and documents, Planned | `src/mavis/machine/` |
| AWS deployment, Planned | `deploy/aws/`, plus the README's own Deploy section |

Code existing is not the same as built and working. Confirm each row against tests or a live run before marking it Built. The quick start also still clones `jai-krishna-0921/Mavis-AI`, not this repo.
