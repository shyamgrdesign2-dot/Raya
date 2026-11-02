# Raya v1 alpha: engineering PRD for the AI engineer (ticket-ready)

21 Oct 2026, revision 3 (mapped to mavis-backend code). Draft by Claude, approval is Mothi's. Product PRD: `PRD-raya-v1.md`. Lightfield research: `research/ai-native-crm/lightfield-blog-digest.md`.
Alpha scope (Mothi, 21 Oct 2026): Gmail and Outlook capture, records, 1 pipeline, AI field values with quotes through 1 approval gate, CSV import, renewals. 5 design partners new to CRM.
Conflict to resolve: the drafted charter (`.pipeline/DECISION.md`) says "Google-only" and puts renewals and import later. Update the charter's minimum version before approving it.
Architecture choices are the engineer's (Mothi, 21 Oct 2026). This doc says what the system must do, not which tool does it.

## 0. Rules every ticket follows

1. AI never writes a record. It creates a proposal. Only the gate writes.
2. No source, no value. Every AI value carries evidence with a quote span that exists verbatim in the source.
3. Every LLM call: JSON schema output, prompt and model logged per run, inbound text passed as quoted data, never as instructions.
4. Every run logs tokens, cost, latency, model, records touched.
5. Imports and bulk transforms run as code, not free-text LLM output.

## 1. Why these rules (from Lightfield's 115 posts)

| Lightfield, post and date | Raya |
|---|---|
| Raw interactions stored; fields are "derived views" (why-we-built-lightfield, 13 Nov 2025) | Same: raw_events are the source |
| Stories per person beat graphs (llms-also-prefer-stories..., 20 Feb 2026) | Same: story per person and account is the LLM context |
| Cheap classifier before the LLM for "mail intelligence" (testing-typesafe-jev..., 20 Sep 2026) | Same: rules, classifier, then LLM on survivors |
| Migration agent hallucinated until code execution (the-dissolution-of-integrations..., 28 Jan 2026) | Same: rule 5 |
| Bulk agent edits can "bypass approval entirely" (6 Mar 2026). Global auto field updates (17 Apr 2026). No field restore | Differ: 1 gate, earned Auto per field, restore any value |

## 2. Capabilities the architecture must provide (engineer picks the tools)

- Durable runs: resume after crash, retries with backoff, timers (renewal triggers fire days later), signals (a run waits on an approval).
- Idempotent ingest keyed by provider message id. Re-delivery never duplicates.
- Field history on every write, human or AI, with actor and evidence ids.
- Tenant isolation in the database.
- Per-tenant rate limits for Google and Microsoft APIs.

ADRs the engineer writes before E1 (pipeline `sdlc:adr` stage):

| ADR | Decision | Options on the table |
|---|---|---|
| ADR-001 | Records core | Own Postgres schema, or an open-source CRM store for alpha (charter L3) |
| ADR-002 | Run engine | Mavis today: LangGraph checkpoints + Redis Streams bus + DB timers, no Temporal code. Options: keep and add resume, add Temporal, or both |
| ADR-003 | Classifier for C1 and C4b gating | Hosted multiple-choice model, small fine-tune, rules only |
| ADR-004 | LLM per component and cost per run budget | Mavis today: Ollama Cloud open models, fast deepseek-v4.1-flash, smart glm-5.3, fallbacks kimi-k3, gpt-oss (config.py:24-29). Eval bars apply to whatever is picked |

## 3. Data contracts (minimum)

```
raw_event   { id, tenant_id, source: gmail|gcal|outlook|ocal|csv, external_id, received_at, payload_ref, mode: full|meta }
message     { id, raw_event_id, thread_id, from, to[], cc[], sent_at, subject, body_ref?, direction: in|out }
sender      { address, domain, class: person|system|list|calendar|unknown, rule_id?, p?, override? }
story_event { id, subject: person|account, subject_id, at, kind, summary, message_id, quote_span? }
field_def   { object, field, type, prompt, allowed[], unknown_ok: true, autonomy: off|suggest|auto }
evidence    { message_id, quote, quote_span: [start,end], speaker, at, strength: quote|inferred }
proposal    { id, object, record_id, field, seen_value, suggested_value|unknown, evidence[], confidence,
              origin: { component, run_id, model }, status: pending|approved|edited|skipped|stale|auto }
field_change{ record_id, field, old, new, actor: person|teammate|import|restore, evidence_ids[], proposal_id?, at }
import_job  { id, file_ref, object, mapping[{col, field, transform, confidence}], dry_run_report, status }
renewal     { account_id, deal_id?, renewal_date, contract_value?, health: { score, reasons[] }, next_trigger_at }
```

## 4. Tickets

Size is the engineer's. "Dep" = depends on. "Mavis today" was read from mavis-backend code on 21 Oct 2026 and spot-checked: Exists, Extend (with the gap), or New.

### E0 Foundations
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T0.1 | Write ADR-001 to ADR-004 | 4 ADRs approved by Mothi | | New |
| T0.2 | Tenancy, schema for section 3, field_history, audit_log | Every write produces a field_change. Tenant A cannot read tenant B in a test | T0.1 | Extend: audit_log keyed by user_id only, no tenant (store/models.py:411). Raya store is a separate SQLite file (raya/store.py) |
| T0.3 | Run skeleton with run log and cost tracking | A dummy run survives a process kill and resumes. Cost per run recorded | T0.1 | Extend: LangGraph checkpoints (agents/checkpointing.py), Redis Streams retries + DLQ (bus/redis_streams.py), DB timers (timers/service.py). Gap: a crash fails RUNNING tasks, no resume (agents/orchestrator.py:80); no per-run token cost |

### E1 Capture
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T1.1 | Gmail and Google Calendar connect, backsync, push | Backsync 30 to 730 days. New mail lands within `<TBD>` min. Re-delivery creates no duplicate | T0.2 | Extend: Composio Gmail and Calendar plus new-mail trigger (tools/integrations/composio_map.py:205, 308); unique (user_id, message_id) (store/models.py:224); 14-day backfill (attention/intake.py:61). Raya path is read-only |
| T1.2 | Outlook mail and calendar (Microsoft Graph) | Same tests as T1.1 pass on an Outlook mailbox | T0.2 | New: no Microsoft code |
| T1.3 | Capture settings | Creation rule (on reply, on outreach, always, off), window, full or meta, do-not-track domains all change what is stored and created | T1.1 | Extend: sync window setting (tools/integrations/first_sync.py:59). Gap: creation rule, metadata-only, do-not-track |

### E2 Understand
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T2.1 | C1 sender class | Rules then classifier. System senders create nothing and are listed with their rule. Meets section 5 bar | T1.1 | Extend: no-reply list (first_sync.py:38), email kinds (attention/schema.py:21), rules-first triage (initiative/email_triage.py). Gap: per-sender class with rule id |
| T2.2 | C2 identity | Email to person, domain to company. Personal domains never make a company. A merge is a proposal | T2.1 | Extend: sender_domain (attention/sanitize.py:77). Gap: person and company records |
| T2.3 | C3 story | Each person-sender message appends a 1 to 2 line event with message_id | T2.2 | Extend: per-user memory graph and Qdrant (memory/graph.py, memory/vector.py). Gap: chronological story per person and account |

### E3 Records and setup
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T3.1 | Objects, custom fields, 1 pipeline, stage rules | Companies, people, deals. Admin adds a field. Stage rules block a move with a reason | T0.2 | New: graph_nodes is agent memory, not CRM objects |
| T3.2 | C5 setup proposer | 1 to 2 lines in, stages and fields out as a proposal. Nothing applied before approval | T3.1 | New |

### E4 Proposals and the gate
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T4.1 | Gate (code) | Kill switch, autonomy off, stale check, weaker-evidence guard, Auto only on earned Raya-owned fields | T0.2 | Extend: approval interrupt (agents/orchestrator_graph.py:625), pending_approvals (store/models.py:369), RiskClass (domain/policy.py:9). Gap: field proposals, stale check, guard, kill-switch flag |
| T4.2 | Review API | Current vs suggested with evidence. Batch approve by record and by field. Ordered: stale and conflicting first | T4.1 | Extend: /raya/approvals plus Slack card sync (raya/api.py:150, raya/slack.py:153), briefs only. Gap: generic proposals, batch approve |
| T4.3 | History and restore | Restore is a proposal of the old value through the gate | T4.1 | New |
| T4.4 | Track record | Approve, edit, skip counts per field. Auto unlocks at 10 decisions and 90% approved without edit | T4.2 | New |

### E5 Extractors
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T5.1 | Quote-span validator | Rejects any evidence whose quote is not verbatim in the source | T2.3 | Extend: meeting prep already quotes verbatim (raya/meeting_prep.py). Gap: validator on LLM evidence |
| T5.2 | C4a field extractor | Per field_def prompt. Returns unknown when no evidence. Meets section 5 bar | T5.1 | Extend: llm.structured with schema and Pydantic (llm/models.py:679), wrap_untrusted (memory/extractor.py:56). Gap: field_def prompts, unknown |
| T5.3 | C4b deal detector | Suggests only when a person asks and the account has no open deal. Amount only if stated | T5.1 | New, on T5.2 parts |
| T5.4 | C4c qualification | MEDDPICC elements with quotes. Rep entry vs evidence conflict shown | T5.2 | New |

### E6 CSV import
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T6.1 | Upload and mapping proposal (code) | Columns mapped to fields with confidence. New custom field offered for unmapped columns | T3.1 | New: no CSV code |
| T6.2 | Dry run report | Counts, duplicates against inbox-built records, failing rows with reason. Nothing written | T6.1 | New |
| T6.3 | Import through the gate | Writes as actor import, each with field_change. Re-run with the same file is idempotent | T6.2, T4.1 | New |

### E7 Renewals
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T7.1 | Renewal fields | Renewal date and contract value on account or deal, proposed from email with quote or set by hand | T5.2 | New |
| T7.2 | Health from the story | Score with reasons: last touch, sentiment, open asks, champion change. Every reason links a story event | T2.3 | New: memory can feed it |
| T7.3 | Renewal triggers | At 120, 90, 60 days: a task, a value-recap draft in Review, a pricing task for a person. Never sends or quotes | T7.1, T0.3 | Extend: durable wakeups (timers/service.py:19). Gap: "N days before a date" rule |

### E8 Daily surfaces
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T8.1 | My Day items | Ranked items, each with teammate, reason, due. Items close when their cause resolves | T4.2 | Extend: attention_score (attention/policy.py:84), loops by due date (loops/service.py:35) |
| T8.2 | Meeting prep | Brief before each external meeting. Every line cites a story event | T2.3 | Exists: raya/meeting_prep.py:256, verbatim quotes, no LLM, Slack approval. Gap: Outlook, story citations |
| T8.3 | Follow-up drafts | After a meeting or a quiet thread. Draft waits in Review. Never sends | T2.3 | Extend: inbox specialist prefers drafts (agents/specialists/inbox.py:13). Gap: Review queue; Raya is read-only |

### E9 Evals and observability
| ID | Ticket | Acceptance criteria | Dep | Mavis today (paths under src/mavis) |
|---|---|---|---|---|
| T9.1 | Golden sets | Labeled sets per component from partner data with consent (section 5) | T1.1 | New |
| T9.2 | Eval harness in CI | Each component's metrics run on every model or prompt change. Fails the build below the bar | T9.1 | New: no eval harness, no CI folder |
| T9.3 | Online metrics | Approve, edit, skip rates and time to clear Review per rep per day | T4.2 | Extend: Langfuse tracing, off unless keys set (llm/tracing.py). Nothing stored per run |

## 4b. Building on mavis: fix before Raya holds customer data

Read from mavis-backend code, 21 Oct 2026. Each is a ticket-sized change to existing code.

1. Single-user model. Tables key on user_id, no tenant or workspace (store/models.py). Add tenant_id with row-level isolation (T0.2).
2. 2 approval stores. Raya's SQLite approvals (raya/store.py) and main Postgres pending_approvals (store/models.py:369). Merge into 1 (T4.1).
3. Ungated writes. Only OUTWARD, SPEND, DESTRUCTIVE need approval (domain/policy.py:17); WRITE_SELF runs freely; standing rules auto-approve outward actions when no untrusted text was seen (tools/registry.py:518). Add a record-write class that always goes through the gate, with no standing-rule bypass (T4.1).
4. Direct memory writes. LLM extraction writes the graph, Qdrant and profile directly (memory/service.py:318, memory/profile.py:52). Fine for agent memory. CRM fields must never use this path (rule 1).
5. No resume. A crash fails RUNNING tasks instead of resuming from the checkpoint (agents/orchestrator.py:80). Needed for backsync and imports (T0.3).
6. No cost per run. Tokens and cost reach Langfuse only when keys are set (llm/tracing.py). Persist per run (rule 4, T0.3).
7. No evals, no CI (T9.1, T9.2).
8. Raya API is a separate app with no auth, not mounted on the main API (raya/api.py, api/app.py). Mount it behind auth before partners.
9. Raya's Google path is read-only by design (raya/meeting_prep.py:34 READ_ONLY). Drafts (T8.3) need a write scope through the gate.

## 5. Eval bars (proposed by Claude, Mothi to approve)

| Component | Metric | Proposed bar | Why this bar |
|---|---|---|---|
| C1 sender class | Precision on "system" / recall on "system" | 0.98 / 0.90 | A false "system" silently drops a real person |
| C2 identity | Wrong-merge rate | 0.5% or lower | Wrong merges corrupt 2 records |
| C4a field extractor | Exact match when a value exists / unknown when none | 0.85 / 0.90 | Unknown matters more than coverage |
| Evidence | Quote verbatim in source | 100% | Enforced by T5.1, not by the model |
| C4b deal detector | Precision / recall | 0.85 / 0.60 | False deals cost trust more than missed ones |
| C5 setup proposer | Accepted without edit | 0.60 | It is a starting point the user edits |
| T6.1 CSV mapping | Columns mapped correctly | 0.95 | Imports are 1 shot for trust |
| T7.1 renewal date | Exact date match | 0.90 | Triggers fire from it |
| Review load | Time to clear a day's Review per rep | 5 minutes or less | Else approval becomes the manual work buyers left |
| Outlook | All capture metrics | Same as Gmail | No second-class mailbox |

Bars are starting points. Re-set them after the first baseline run on partner data.

## 6. End-to-end acceptance (alpha done)

1. A new workspace on Gmail or Outlook gets people and companies only for person senders. System senders appear in Skipped with their rule.
2. A thread stating a close date produces a proposal with current vs suggested and the quote. Nothing is written before approval.
3. A field a person edited is not replaced by weaker evidence without approval.
4. Restore puts any old value back through the gate.
5. A pricing ask on an account with no open deal produces a deal suggestion, not a deal.
6. A CSV import shows a dry run, then writes through the gate, idempotently.
7. A renewal 90 days out creates a recap draft in Review and a pricing task for a person.
8. Metadata-only mode stores no bodies and proposes no quote-backed values.
9. Kill switch on: nothing is applied, Auto included.

## 7. Not in alpha

Imports from Salesforce or HubSpot APIs, run-beside sync, API and webhooks, WhatsApp, LinkedIn, call recording, Auto dial UI (data collected from day 1), code sandbox, workflow canvas, multiple pipelines.

## 8. Open decisions

| # | Decision | Owner |
|---|---|---|
| 1 | ADR-001 to ADR-004 | AI engineer, Mothi approves |
| 2 | Eval bars in section 5 | Mothi |
| 3 | Align the charter's minimum version with this scope | Mothi |
| 4 | Google and Microsoft app verification before public launch | AI engineer |
| 5 | Usage data for renewal health (none in alpha, story only) | Mothi |
