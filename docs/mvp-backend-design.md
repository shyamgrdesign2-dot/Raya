# Raya MVP: backend system design for an AI-native CRM

Written 21 Oct 2026, revised the same day. Status: Proposed. Draft by Claude for Mothi and the backend engineer, who owns the engine.
Raya is the system of record (Mothi, 21 Oct 2026). Pairs with `mvp-scope.md`, `mvp-prioritization.md` and `mvp-data-onboarding.md` (new to CRM vs switching). Builds on `mavis-backend` as it stands on 21 Oct 2026.
Primary references: Lightfield (LF) and Dreamteam (DT), from `research/ai-native-crm/lightfield-teardown.md` and `dreamteam-teardown.md`.

## TL;DR

- Raya owns the data. Like LF, raw interactions are stored lossless and records are derived from them. Like DT, AI output is typed fields on the record.
- 1 rule shapes everything: AI never edits a record directly. It creates proposals. 1 write gate decides, writes, logs. People edit directly, and every edit is logged too.
- 6 parts on 1 Postgres: capture, understand, records core, agent runtime, write gate, API. Durable workflows run the agents.
- Salesforce and HubSpot are import sources, with an optional run-alongside sync while a team switches.

## 1. Principles

1. Raya is the source of truth. Every value has a history: who or what changed it, when, and from which evidence.
2. AI proposes, the gate writes. No agent, tool or prompt writes a record table.
3. Evidence first. Every AI value stores the message, meeting or note ids behind it. No source, no value.
4. Raw events are kept. Records can be re-derived when a field definition changes (LF re-reads history on request).
5. Inbound text is data, never an instruction.
6. Tenant isolation in the database, not only in code.

## 2. What we take from Lightfield and Dreamteam

| Pattern | Source | Raya backend piece |
|---|---|---|
| Raw interactions stored lossless, records derived | LF: "raw, lossless form", records are derived views | raw_events is the replay source. Records core re-derives AI fields on demand |
| Standard plus custom objects, many-to-many links | LF 9 objects plus custom (Apr 24 2026). DT associations | Metadata-driven schema: objects, fields, relationships as rows |
| Field defined by a plain-language prompt, "unknown" allowed | LF field prompts | field_definitions. Extractors read the prompt |
| Off, Suggest, Auto per field | LF field autonomy | autonomy plus track_record. Raya adds the earned bar (10 decisions, 90%) |
| Capture rules per mailbox, backsync window, do-not-track domains | LF capture settings | capture_settings. Capture obeys them before anything else runs |
| Every change snapshotted | LF field value history | field_history on every write, human or AI. Restore is a proposal |
| AI output as typed cards and scalars, read-only, filled async | DT ai_* cards, risk, confidence, engagement, icp | ai_cards and ai_scalars with evidence ids, queryable like fields |
| Stage entry criteria in plain text | DT entry_criteria, win_probability | stage_rules per pipeline stage |
| Named agents on 1 shared memory | DT 5 agents | Teammate = role, triggers, tool allowlist, skills. 1 memory |
| Skills as files | LF SKILL.md | skills table, versioned |
| My Day and Up next | DT, LF | home_items, ranked server side, auto-resolving |
| Admin by chat with preview | DT Alex | Schema and setting changes are proposals too |
| 1 SDK the agent uses | LF Python SDK | Internal SDK: read records, read evidence, create proposal. Nothing else |

Where Raya goes past both: LF's For review covers drafts only (record changes "planned"). DT contradicts itself on autonomy. Raya routes every AI change to a record, every schema change and every Restore through 1 gate.

## 3. Shape

```
 Gmail / Outlook / Calendar / Gong / Slack       Salesforce / HubSpot / CSV
            | push + backsync                        | import (+ optional run-alongside sync)
            v                                        v
   [1 Capture] -> raw_events (append-only)     [1 Capture: importer]
            v
   [2 Understand] sender class -> identity -> extraction (cites evidence)
            v
   [3 Records core] objects, fields, pipelines, history   <- people edit here directly
            ^                     |
            | writes              v reads
   [5 Write gate] <- proposals <- [4 Agent runtime] jobs, journeys, triggers
            |
   [6 API] REST, webhooks, MCP, realtime for raya-app, Slack
```

## 4. Parts

| # | Part | Does | Reuse from mavis-backend |
|---|---|---|---|
| 1 | Capture | Mail and calendar by push (Gmail watch, Microsoft Graph subscriptions) plus backsync. Gong pull. Importer for Salesforce, HubSpot, Pipedrive, CSV with mapping and dedupe. Optional run-alongside sync during a switch | Composio connectors (read-only today), `channels/` |
| 2 | Understand | Sender class first (E5). Match people and companies, dedupe. Extract per field_definitions: field values, qualification, deal suggestions, risks. Every output cites evidence | `llm/`, `tools/`, `memory/` (fastembed, Qdrant) |
| 3 | Records core | Metadata-driven objects, fields, relationships, pipelines and stages. Every write versioned into field_history. Merge with undo. Search index | `store/`, new |
| 4 | Agent runtime | Durable workflows: scheduled jobs (brief, prep), event triggers (email in, meeting ended, field changed), journeys (1 loop per account, run cap, dry run) | `raya/meeting_prep.py`, `loops/`, `timers/`, `worker/` |
| 5 | Write gate | Turns proposals into record writes. Checks autonomy, rules per field, role, weaker-evidence guard, stage rules and approval phases. Auto, Review or Team queue. Optimistic check: value seen vs value now | `policy/`, `raya/store.py` approvals |
| 6 | API | REST and webhooks (B19), MCP, server-sent events for live Review, Slack cards | `api/`, `raya/api.py`, `raya/slack.py` |

## 5. Data model (Postgres, row-level security on tenant_id)

Field names keep the Salesforce shape in `DATA_MODEL.md` so imports map with little translation.

| Table | Holds |
|---|---|
| tenants, users, teams, roles | Workspace, people, access |
| objects, fields, relationships | Metadata: standard and custom objects, field types, links |
| field_definitions | Plain-language prompt per field, allowed values, unknown allowed |
| records | Object, id, jsonb values, created and updated by, version |
| record_links | Many-to-many relationships between records |
| field_history | Record, field, old, new, actor (person, teammate, import), evidence ids |
| pipelines, stages, stage_rules | Probability, forecast category, text criteria, approval phases |
| connections, capture_settings | Encrypted tokens (cloud KMS), creation rules, backsync, do-not-track |
| raw_events | Every inbound payload. Append-only |
| messages, meetings, evidence | Normalised mail and meetings, quote spans |
| sender_class | Address or domain, class, rule, override |
| ai_cards, ai_scalars, qualification | AI output with evidence ids |
| proposals, decisions | 1 row per field change: seen value, suggested value, evidence, confidence. Verdicts |
| autonomy, track_record | Mode per field, accepted and total per window |
| teammates, skills, runs, run_steps, journeys | Agents, versions, run log, cap counter |
| home_items, deal_suggestions | My Day items, deals found in email |
| imports, sync_links | Source ids per record, import jobs, run-alongside state |
| audit_log, ledger | Every write and setting change. Credits per run |

## 6. Key flows

1. Email in to record. Capture stores it. Understand classifies the sender, stops on a system sender. Else it matches or proposes a person, company and deal per capture_settings, then proposes field values with evidence. The gate auto-applies fields on Auto, queues the rest in Review.
2. Person edits a field. Direct write, versioned, logged. It also counts as a correction against any pending AI proposal on that field.
3. Approve in Review. The gate re-reads the record. If it changed since the proposal, the card refreshes. Else it writes, versions and logs.
4. Field definition changes. A re-derive job re-reads history for that field and proposes new values (LF behaviour, on request).
5. Switching from HubSpot or Salesforce. Import maps objects and fields, dedupes, keeps source ids. Optional run-alongside: changes flow both ways during the trial, then the old CRM is switched off.
6. Journey run and dry run. As before: proposals and drafts out, decisions back as durable signals, cap enforced in the runtime.

## 7. Safety

- Least scopes for mail and calendar. Write scopes on a source CRM only while run-alongside is on.
- Rules per field, kill switch and roles are checked inside the gate, so no path skips them.
- Prompt injection: retrieved text is quoted data with source tags. Tools allowlisted per teammate. Agents hold no write path.
- PII masking server side (today in the browser, `safety.js`). Delete and export per record and per person for privacy requests.
- Region: ap-south-1 for India tenants. DPDP review `<TBD: legal>`.
- Google restricted mail scopes need app verification and a security assessment before public launch (general knowledge, verify).
- Backups and point-in-time restore: a system of record needs them from day 1. Target `<TBD: RPO, RTO>`.

## 8. Observability and quality

- Langfuse traces per run (in mavis-backend). Evals per extractor with design-partner golden sets `<TBD>`.
- Decision metrics per field: acceptance, edits, time to approve. They feed the autonomy bar.
- Alerts: capture lag, import failures, gate errors, cap hits, token expiry.

## 9. Decisions before building

| # | Decision | Proposal |
|---|---|---|
| S1 | Temporal or LangGraph for durable runs (18 Oct says Temporal, code runs LangGraph) | Temporal for workflows, LangGraph inside a step. Backend engineer decides |
| S2 | Postgres for records, metadata and history | Yes. Qdrant for embeddings. Neo4j not in MVP |
| S3 | Mail and calendar through Composio or direct APIs | Composio for design partners, direct before GA |
| S4 | First import source and run-alongside target | `<TBD: Mothi>` (mvp-scope M2) |
| S5 | LLM vendor and cost per run | `<TBD: cost per run>` |

## 10. Build order

1. Tenancy, metadata schema, records core, field history, audit log, backups.
2. Records UI on real data: objects, pipelines, views, record page, search (B1 to B10).
3. Capture for Google mail and calendar, sender class, matching (B11, E5).
4. Proposals and the write gate on 3 fields: stage, close date, next step (E1, E2).
5. Extraction: field values, qualification, deal suggestions (A5, E4, E5).
6. Importer for the first source CRM, CSV, merge (B13, B14).
7. Agent runtime on real data: My Day, prep, follow-ups, risk (A1, A3, A4, A6).
8. API and webhooks (B19), then journeys with cap and dry run (E7), renewals (E6), dial (E3).

## 11. Honesty ledger

- No volumes, latencies or costs here are measured. `<TBD>` until design-partner data.
- LF's sandbox and evals are marketing claims (teardown [M]). LF's SDK and history are shipped.
- The part split is a proposal. Parts 1, 2 and 4 can run as 1 worker for the MVP. The write gate and records core stay separate.
