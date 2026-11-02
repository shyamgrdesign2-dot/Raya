# ADR: Journeys are agentic, in the UX and the engine

Date: 19 Oct 2026. Decided by: Mothi ("both", in the build session of 19 Oct). Status: accepted.
Supersedes, in part: `adr-conductor-format.md` (builder JSON as the workflow), the engine section of `../../mavis/15-workflow-and-decision-plan.md` (Temporal running builder JSON), and its step rule "rules, then decision model, then LLM, then human" for journey work.

## Context
Raya's journeys were built as workflows: a template, stages, a fixed 4-step rhythm on set days, and rules that move accounts ("Interested reply → Meet"). The 19 Oct study of Perfios Journey Builder and Adobe Journey Optimizer B2B (`../../research/journey-builders/journey-builder-lessons.md`) showed where that leads: canvases, node configs and field codes a seller will not use.
Raya's users are sales reps, AMs and heads of sales who are not technical. Mothi's direction: do not design Raya as a deterministic workflow tool, in the UX or underneath it.

## Options considered
1. Agentic UX over a deterministic engine. Cheap to run, but the screen promises judgement the engine does not have.
2. Agentic UX and engine, with a fixed fence of guardrails. **Chosen.**
3. Keep workflows and polish them. Rejected: it is the Perfios and Adobe shape.

## Decision
- **The unit is a goal plus guardrails, not a flow.** A journey is: what done means, who is in, and the limits. No stages, rhythm days or branch rules to set up.
- **The teammate plans each account.** It reads what happened (replies, meetings, signals, CRM), picks the next move for that account, and says why in 1 line. The plan can change after every event.
- **What stays deterministic is the fence, and only the fence.** Approval before anything leaves Raya, send caps per mailbox, a touch limit per person, the do-not-contact list, pricing and contract terms always a person, CRM writes wait for approval, and Pause. These are code and checked before every action. The model cannot change them.
- **Milestones, not stages.** Progress shows as outcomes reached (replied, meeting held, won, renewed), with dates. Not as steps in a flow.
- **Engine.** The backend runs 1 agent loop per account run: observe, plan, propose or act inside the fence, wait. Durable execution (Temporal or similar) still holds long waits, timers and approval signals. It does not hold a user-drawn graph. The builder JSON and the node-to-task mapping are retired for journeys.
- **Custom jobs keep the builder** for mechanical automation (cron, research, email a digest). Workflows for mechanical work, agents for judgement: the Rox split.

## Consequences
- **Cost goes up.** The 4 Oct plan put 75% of steps in rules to save tokens. An agent loop calls a model on every event. Mitigations to test: a fast model for routine reads, the thinking model only for plan changes, and no model call when nothing new happened. Budget per run: `<TBD: measure>`.
- **Evals become the safety net.** Every plan change is logged with its reason, so a run can be replayed and graded (trajectory and outcome, see `../../mavis/20-system-architecture.md` section 10).
- **The UI changes now, on sample data.** The plan lines on screen are written from seed data and the template's actions. No model runs in the prototype. Screens say Proposed.
- **Backend work for the engineer:** the agent loop per run, the fence as a policy layer, plan-change logging, and approvals as signals.
- Reopening this needs Mothi's call.
