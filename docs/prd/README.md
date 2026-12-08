# Raya PRD reference (for frontend design and build)

Internal reference distilled from the 19 Raya PRD drafts (8 area docs and 11 agent docs, all "Draft, gathering feedback", last updated 7 Dec 2026). It restates each PRD in one consistent template, adds the screen states a designer or developer needs, maps each area to what exists in this prototype, and flags gaps. It is a paraphrase: when in doubt, the PRD wins.

Read alongside the design rules in [`../frontend-foundation/build/USER-RULES.md`](../frontend-foundation/build/USER-RULES.md) and the component workshop in [`../frontend-foundation/components/README.md`](../frontend-foundation/components/README.md).

## What Raya is

Raya is an AI CRM for mid-market and enterprise revenue teams. It is its own system of record (companies, people, deals, leads, events, meetings, tasks, custom objects such as Products) that fills itself from the work a team already does: mail, calendar, notetakers, LinkedIn, booth photos, website visits, forms, support and billing tools, and the old CRM. A team of named AI agents (a Chief of Staff plus 10 lane specialists) watches that data, finds the moment through deterministic rules, and writes the next step: a field change, an email, a LinkedIn note, a booking, a brief. Nothing leaves Raya or changes a record until a person approves it in the app, through one approval gate enforced in the database. Every AI claim points to a verified quote, every change has history and Undo, every run is priced before it starts, and autonomy is earned one field or one action type at a time. People reach Raya through one composer (Ask Raya) on every page and from Slack, Telegram and iMessage; leaders get Apps (dashboards, reports, decks) built from one prompt.

## Files

| File | Covers |
|---|---|
| [cross-cutting.md](cross-cutting.md) | Shared state models (runs, approvals, threads, drafts, connections), multi-agent and nested-thread model, notifications and toasts, the reusable component, animation and character-state inventory, prioritized gaps and improvements |
| [workspace.md](workspace.md) | Plugins, chat apps (Slack, Telegram, iMessage), Library, Multiplayer, Setup in 1 chat, members, roles, invites, Raya MCP |
| [agents-and-automations.md](agents-and-automations.md) | Hire, jobs, triggers, run groups, hand-offs, caps, Automations, Journeys, Plays, Earned autopilot, Loops |
| [trust.md](trust.md) | Approval gate, grounded drafts, safe sending, MEDDPICC from evidence, field autonomy, history and undo, admin controls, security, credits |
| [selling.md](selling.md) | Follow-ups, signals, lead scoring, health and renewals, warm intros, sequences, booking, morning brief, pipeline review, RFP |
| [apps.md](apps.md) | Apps (dashboards, reports, documents, decks, calculators) built from one request |
| [records.md](records.md) | Home, Deals, Companies, People, Leads, Events, Meetings, Tasks, data model, views, duplicates, merge, trash |
| [memory-and-ask-raya.md](memory-and-ask-raya.md) | Context engine, Ask Raya composer, long sessions, 8 skills, research |
| [capture.md](capture.md) | Mailbox, calendar, notetaker, LinkedIn, booth, website, forms, support and billing, import, old CRM sync |
| [agents/chief-of-staff.md](agents/chief-of-staff.md) | Team lead and router (is Ask Raya) |
| [agents/deal-manager.md](agents/deal-manager.md) | Keeps open deals moving |
| [agents/forecast-analyst.md](agents/forecast-analyst.md) | RevOps lead: forecast range, CRM hygiene, stage rules |
| [agents/inbound-responder.md](agents/inbound-responder.md) | Speed to lead on form and event leads |
| [agents/outbound-prospector.md](agents/outbound-prospector.md) | Signal-led first emails and sequence adds |
| [agents/linkedin-rep.md](agents/linkedin-rep.md) | Paced, approved LinkedIn outreach |
| [agents/list-builder.md](agents/list-builder.md) | Explainable lead scores and lists |
| [agents/meeting-coordinator.md](agents/meeting-coordinator.md) | Booking, prep briefs, recaps, follow-ups |
| [agents/demo-engineer.md](agents/demo-engineer.md) | Demo plans, objections, RFP answers |
| [agents/renewals-manager.md](agents/renewals-manager.md) | Account health and renewal outreach |
| [agents/content-scout.md](agents/content-scout.md) | Founder posts and social listening (target only) |

## How to use this reference

1. Designing a screen: open its area file, read Functional requirements and States and variants, then check cross-cutting.md for the shared state model and the component it should reuse.
2. Building an agent surface: open the agent file for its jobs, outputs and hand-offs. Every agent shares the lifecycle in [agents-and-automations.md](agents-and-automations.md) and the approval states in [trust.md](trust.md); agent files only list what differs.
3. Before promising a feature in a demo: check "Status" lines and "In the prototype today". Many capabilities are UI only or on an unmerged backend branch.
4. Open questions marked "(PRD)" are stakeholder questions copied from the PRD. Items marked "(ours)" are gaps or contradictions found while writing this reference.

## Conventions

- Status words follow the PRDs: Live (backend with tests and a screen), Partial, Built not shipped (code exists, not on the main line), UI only (prototype or demo data), Not built, Planned.
- "Gate" means the one approval service that applies changes and approves sends. "Send worker" is the only code that sends.
- "(planned)" marks data not in backend code. Numbers marked proposed in the PRD are placeholders, not tuned values.
- Prototype paths are relative to the repo root. Most modern screens are behind `?ui=shell,<page>` flags (see `src/app/flags.ts`); data is local mock state (`src/store.jsx`, `src/data.js`).
- Terminology drift to watch: the PRD says Plugins (prototype: Connectors), Apps (prototype: Artifacts), Approvals or Notifications "Needs you" (prototype: Inbox and the approvals drawer), Library (prototype: Knowledge plus Agents > Library).
