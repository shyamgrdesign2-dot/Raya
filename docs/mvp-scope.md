# Raya MVP scope: an AI-native CRM

Written 21 Oct 2026, revised the same day. Status: Proposed. Draft by Claude, approval is Mothi's.
Decided by Mothi, 21 Oct 2026: "we're building ai-native crm not revenue agents". Raya is the system of record. Salesforce and HubSpot are migration sources, not the owner. This supersedes the layer framing in earlier docs (spec D1, the 17 Oct CRM-agnostic website line).
Primary references (Mothi, 21 Oct 2026): Lightfield and Dreamteam. Evidence: 11 teardowns and `synthesis.md` in `research/ai-native-crm/`, fetched 21 Oct 2026. Priority order: `mvp-prioritization.md`. Backend: `mvp-backend-design.md`. Data in: `mvp-data-onboarding.md`.

## TL;DR

- MVP = a complete CRM a revenue team can move into, plus the AI that keeps it current, plus Raya's 7 edges.
- Same model as Lightfield and Dreamteam: capture every interaction, derive the records, let AI fill and update them with evidence.
- Base CRM features are all in, whatever they score. A team will not move off HubSpot or Salesforce to a CRM missing a basic.
- The prototype has most screens on demo data. Missing: custom objects and fields editor, multiple pipelines, merge, API, real migration, real capture.

Legend: Prototype = built in raya-app on demo data, clicked through. Partial = some of it. Not built = no UI yet.

## 1. Base CRM features (keep all)

| # | Feature | Primary reference | Raya status |
|---|---|---|---|
| B1 | Objects: companies, people, deals, plus leads before conversion | LF 9 standard objects, DT 6 | Prototype (Salesforce-shaped, DATA_MODEL.md) |
| B2 | Custom fields and custom objects, many-to-many relationships | LF custom objects (changelog Apr 24 2026), DT associations | Partial: AI columns on Accounts. No field or object editor |
| B3 | Field definitions in plain language, "unknown" allowed | LF field prompts | Not built |
| B4 | Pipelines: more than 1, stages with probability, forecast category, entry criteria | DT stage entry_criteria, win_probability (1 pipeline "today") | Partial: 1 pipeline with Path and key fields |
| B5 | Board and table views, saved views, filters, sort, columns | LF, DT, all 11 | Prototype |
| B6 | Record page: fields, timeline, tasks, roles, related records | All 11 | Prototype |
| B7 | Inline edit, field history, restore | LF history, Coffee restore | Prototype |
| B8 | Activity timeline: email, meetings, calls, notes | All 11 | Prototype |
| B9 | Tasks and notes | All 11 | Prototype |
| B10 | Global search and Cmd+K | LF Cmd+K, all 11 | Prototype |
| B11 | Email and calendar capture: Google and Microsoft, backsync window, record-creation rules, do-not-track domains | LF capture settings, DT auto-capture | Partial: connect flow, capture simulated |
| B12 | Send email from the CRM, threads on the record | LF, DT, Breakcold | Partial: drafts and approvals, sending simulated |
| B13 | Import and migration from Salesforce, HubSpot, Pipedrive, CSV, with mapping and dedupe | LF agentic import, DT HubSpot migration | Partial: CSV contact import, field mapping console |
| B14 | Merge duplicates, with undo | Coffee, Breakcold, LF dedupe on import | Not built |
| B15 | Enrichment: company and person | LF, DT (Clay, Apollo) | Partial: fields in seed, no provider |
| B16 | Reports and dashboards: pipeline, weighted, forecast, activity | All 11 | Partial: KPIs and Report card |
| B17 | Users, teams, roles, record access | DT 3 roles, LF members | Prototype (Admin, Access, Access trace) |
| B18 | Audit log of every change | LF snapshots, Attio agent log | Prototype |
| B19 | API, webhooks, MCP | LF REST, SDKs, CLI, MCP; DT REST API | Not built (removed from beta scope 19 Oct) |
| B20 | Slack notifications and ask in Slack | LF, Attio, Day AI | Partial |
| B21 | Works on a phone browser | Attio, Breakcold | Prototype (tested at 390 and 375) |
| B22 | Meeting notes into the record | LF recorder, DT via Recall, Fathom, Clari | Partial: reads Gong and inbox (see M4) |

## 2. AI that runs the CRM (keep all)

| # | Feature | Primary reference | Raya status |
|---|---|---|---|
| A1 | Home that says whose move is next, each item "created by" a teammate | DT My Day, LF Up next | Prototype |
| A2 | Ask chat over the CRM, with citations | LF chat, DT ask bar | Prototype |
| A3 | Meeting prep brief | LF prep email, DT Rachel | Prototype. Backend job on fakes |
| A4 | Follow-up drafts that wait in Review | LF For review, DT Sally | Prototype |
| A5 | Records created and fields filled from conversations, each with the quote | LF suggested updates, DT ai_* fields | Prototype (update cards) |
| A6 | Deal risk and pipeline review | DT Raj, LF at-risk automation | Prototype |
| A7 | Named teammates on 1 shared memory | DT 5 named agents | Prototype (12 teammates) |
| A8 | Skills a team can edit | LF Skills Bank, SKILL.md | Partial: teammate jobs, no skill editor |
| A9 | Admin by chat: preview, edit, apply | DT Alex | Partial: Arjun rules, no chat setup |
| A10 | Run log per teammate | Attio agent log | Prototype |

## 3. Raya's edges (keep all)

| # | Edge | vs Lightfield and Dreamteam | Raya status |
|---|---|---|---|
| E1 | Every AI write to a record goes through 1 gate: rules per field, approval, audit, undo | LF For review covers drafts only, record changes "planned". DT contradicts itself | Prototype |
| E2 | Current vs suggested on every AI change, no overwrite of a known value with weaker evidence | Neither shows it | Prototype |
| E3 | Per-field autonomy dial earned by track record | LF dial, no track record. DT none | Prototype |
| E4 | Qualification from evidence, rep vs conversation conflicts | Neither | Prototype |
| E5 | Deals found in email, bots and mailing lists skipped first | LF creates on reply rules, no bot filter. DT none | Prototype |
| E6 | Renewals end to end: health, recap, quote handoff | Neither ships renewals | Prototype |
| E7 | Cost ceiling, hard run cap, dry run | Neither shows a cap | Prototype |

## 4. Not in the MVP

| Cut | Why | Who ships it |
|---|---|---|
| Visual workflow canvas | Journeys are agentic (decided 19 Oct) | LF workflows, Attio |
| Prospect database and TAM builder | Data business, not the CRM | Monaco, Aurasell, Clarify |
| High-volume outbound and gifting | Follow-ups and journeys only | Monaco, LF sequences |
| CPQ and quotes | Pricing is a person (Raya limit) | Aurasell |
| Code sandbox and SQL engine | Backend scale work | LF, Attio |
| LinkedIn inbox, WhatsApp | Unofficial APIs, ban risk. Revisit WhatsApp for India after MVP | Breakcold, LF |
| Native mobile app | Phone browser works | Attio, LF |
| Voice | "Leave voice" (19 Oct) | Dreamhub (Soon) |

## 5. What it takes to ship

1. Raya's own database as system of record (B1, B2, B4), with field history built in.
2. Capture: real Google and Microsoft mail and calendar, with LF-style creation rules (B11).
3. Migration importer for the first source CRM, plus an optional run-alongside sync during the switch (B13).
4. Agent runtime for A1 to A6 and E4 to E6 on real data.
5. Public API and webhooks (B19). A CRM without them fails procurement.

## 6. Decisions for Mothi

| # | Decision | Default here |
|---|---|---|
| M1 | Raya is the system of record | Decided 21 Oct (Mothi) |
| M2 | First migration source: Salesforce or HubSpot | `<TBD: Mothi>` |
| M3 | Renewals (E6) in MVP | In |
| M4 | Record calls in Raya, or keep reading Gong and the inbox (19 Oct decision was made for a layer) | `<TBD: Mothi>`. LF records, DT ingests from call tools |
| M5 | Website copy says "works with Salesforce, HubSpot". Rewrite as a CRM | `<TBD: Mothi>` |
| M6 | First design partners | `<TBD: names>` |

## 7. Honesty ledger

- "Prototype" means UI on demo data, clicked through and covered by the test suite. Not a working product.
- Rival features come from their sites and docs. Only Attio was tested hands-on.
