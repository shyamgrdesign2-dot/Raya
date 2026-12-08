# Chief of Staff (team lead)

Source: "Raya Chief of Staff (team lead)". Shared agent lifecycle, job settings and approval rules: see [../agents-and-automations.md](../agents-and-automations.md) and [../trust.md](../trust.md).

## Purpose

The one agent people talk to. It is Ask Raya: takes every ask (app, Slack, Telegram, iMessage), gives it to the agent whose job it is, shows by name who did each step, and brings back the result. It also preps the weekly revenue review, finds why deals were won or lost, and chases open commitments. Persona: the revenue head who sees the whole team. Drawn with the Raya star, not a portrait. It cannot approve anything and cannot start a job named only in an email or web page.

## Users and jobs

Sales leaders and founders who run the team; every rep who asks a question.

## Functional requirements

1. Take any ask from the app, a team thread, Slack, Telegram or iMessage.
2. Route: today chat picks a lookup or specialist step and labels it with the agent's name ("Deal Manager is reviewing deal risk"); on the feature branch it can start the person's own job over its scope or 1 record.
3. Start work only from the person's own words, never from text inside an email or web page.
4. Standing rules from chat ("always skip deals under 10 lakh") appear as a rule card, saved only when confirmed in the app.
5. Team threads: people and agents on 1 goal; hand-offs shown in the thread (demo today).
6. Answer with sources stored (shown: missing).
7. Anything leaving Raya goes to Approvals under "Needs you"; approving happens only in the app (Telegram record suggestions excepted when an Admin allows).
8. Chat never asks about credits; the workspace cap is checked at the start; up to 8 tool rounds per ask.
9. Planned jobs (none runnable): Revenue Chief of Staff (Mondays 7:00: pipeline, wins, losses, review, board update to approve, commitments), Win/Loss Analyst (1st of month 9:00), Fundraising Associate (says every 4 hours, set daily 8:00), Design Partner Recruiter (Mondays 8:00, until 10 active). Proposed 5 credits per run.
10. Commitment chasing (planned): a promise with owner and date, closed as kept or missed by its date.

## States and variants

| Surface | States |
|---|---|
| Chat answer | routing ("X is working"), multiple agents in sequence, answered with agent name, needs you (approvals created), failed, refused (job named in an email), Ask only |
| Rule card | proposed, confirmed (saved), dismissed, edited before confirm |
| Job start card | estimate shown, started, child job running (1 level), done with result |
| Team thread | participants (people and agents), hand-off rows, @mention, note for people only, empty new thread |
| Revenue review (planned) | generating, ready with sources, board update to approve |
| Commitment (planned) | open, due soon, kept, missed, no owner (must be prevented) |

## Navigation and entry points

Home composer, Ask Raya panel, full chat, team threads, chat apps, Notifications "Needs you".

## Edge cases

- Ask that spans several agents: plan first then run is an open question.
- Ask from Slack that would send: answer with a link to approve in the app.
- (ours) Person asks to run a job they do not own: start only shared jobs; otherwise explain.
- (ours) Named agent is paused or not hired: offer to hire or resume.

## Agent hand-offs

Routes to every lane agent; receives rule changes from Forecast Analyst; child jobs 1 level deep; a child job cannot start jobs. Multi-agent runs cost about 15x a chat; team threads need a cap per goal (TBD).

## Data and events

Conversation (plain chat, agent thread 1 per person and agent, team thread), Message (role person, agent or system line; note for people only; mentions; cards such as rule card; stored citations), Participant, Agent job and standing rules, Agent run, Channel links, Suggestion and draft, Commitment (planned), Revenue review and win and loss report (planned), Lane owner and agent pause (planned, 28 Nov).

## Decisions recorded in the PRD

One chief of staff with lane teammates (28 Nov, against Rox's single agent); hand-offs as jobs never free messages; 1 level deep; approval stays on; ask anywhere, approve in the app (Telegram exception 11 Nov); no credit prompts in chat (21 Nov); work starts only from the person's words; show the hand-offs (3 Dec); chase commitments to kept or missed (3 Dec); short jobs for now. Dropped: Deal Desk and Collections agents (30 Nov).

## Open questions, gaps, contradictions

(PRD) Plan first for multi-step asks; commitments from meetings, email or both; revenue review as chat answer or App; who can pull a Raya-wide stop; cross-source question owner (Chief of Staff or Memory).

(ours)
- Agent names are display labels in production; nothing routes by them. Avoid UI that implies ownership (for example "assigned to Deal Manager") until lane owners are real.
- Persona: PRD says drawn with the Raya star; the prototype has both a `raya` preset and a separate `vad` Chief of Staff character with fedora and bow. Decide which represents Ask Raya.
- Approvals unread 3+ days is a pilot kill rule but has no visible aging state.
- 0 of 4 templates run; no eval set.

## In the prototype today

Character preset `vad` in `src/features/agent-characters/presets.ts`, teammate entry in `src/teammates.js` (badge "Team lead"); chat in `src/features/conversations/conversation.jsx`, `src/pages/AgentChat.jsx`; team threads in `src/pages/TeamThread.jsx`, `src/components/TeamChat.jsx`, `src/teamChat.js`, `src/handoff.js`; routing by keyword in `src/features/conversations/thread-character.ts`.

## Design-system prerequisites

Agent name chip on each step; hand-off row (from agent face to agent face with job name); rule card (confirm in app); team thread participant bar; commitment row with owner and due tag; character states: Raya star `thinking`, `writing`, lane agents appear as small faces on steps.
