# Raya MVP: data onboarding, new to CRM or switching

Written 21 Oct 2026. Status: Proposed. Draft by Claude, approval is Mothi's.
Raya is the system of record (Mothi, 21 Oct 2026). How data gets in decides whether a team can start at all. Pairs with `mvp-scope.md` (B11, B13, B14) and `mvp-backend-design.md` (Capture, Records core, Write gate).
Evidence: teardowns in `research/ai-native-crm/`, fetched 21 Oct 2026. Primary references: Lightfield (LF) and Dreamteam (DT).

## TL;DR

- 3 starting states, 3 paths. New to CRM: build the CRM from the inbox. Light CRM: import and switch in a day. Heavy CRM: map, run beside it, then cut over.
- Every path ends the same way: records exist, history is attached, and Raya's first job is cleaning what came in.
- The mapping, the dedupe merges and the cleanup are proposals through the same write gate. Nothing lands unseen.
- Raya's angle vs rivals: "migrate and clean". Rivals move the mess across. Raya shows what it fixed, with evidence.

## 1. The 3 starting states

| State | Who | What they have | What blocks them | Path |
|---|---|---|---|---|
| S1 New to CRM | Founder-led sales, first sales hire | Gmail or Outlook, calendar, a sheet, maybe Notion | No time to set up or type data | Build from the inbox (section 2) |
| S2 Light CRM | Small team on Pipedrive, Zoho, Freshsales, HubSpot free or starter | Few custom fields, 1 or 2 pipelines, little automation | Fear of losing history, a week of setup | Import and switch in a day (section 3) |
| S3 Heavy CRM | Team on Salesforce or HubSpot Pro and up, with an admin | Custom objects, record types, workflows, reports, integrations | Admin risk, contract dates, downstream tools | Map, run beside, cut over (section 4) |

Zoho and Freshsales as common in India is a hypothesis to check in interviews `<TBD: source>`.
Detecting the state at sign-up: ask "What do you use today?" with S1 to S3 choices. Optional check after mail connects: notification mail from a CRM domain hints at the tool in use (an idea, not built).

## 2. S1: new to CRM, build from the inbox

Reference: LF capture (shipped): creation rule per mailbox (off, on reply, on outreach, always), backsync 30 days default up to 24 months, full or metadata-only, do-not-track domains. Clarify and Breakcold: setup starts as a chat or a spoken description.

1. Describe the business in 1 chat (what you sell, to whom, stages). Raya proposes pipeline, stages and fields. Person confirms. A preview card, like DT Alex.
2. Connect mail and calendar. Choose creation rule (default: when they reply), backsync window (default 90 days `<TBD: Mothi>`), visibility, do-not-track domains.
3. Backsync runs. Sender class skips bots, lists and system mail first (E5). People and companies are created from real 2-way threads.
4. Deals are suggested, not created (E5): only where a person asked for something a deal is made of. Attio created 0 deals from months of email in the hands-on test. LF creates opportunities only by user or automation.
5. Drop a sheet into chat: Raya proposes the mapping, dedupes against what the inbox built, imports on confirm (LF agentic import pattern).
6. Day 1 output: My Day with real follow-ups, a pipeline of confirmed deals, a short list of "found in email, not a deal yet".

Risks: personal mail in a work inbox (do-not-track, metadata-only), shared inboxes, bad matches on gmail.com addresses (generic domains never create a company).

Built 21 Oct 2026 in raya-app (prototype, sample inbox): Home asks "What do you use today?". No CRM yet opens #/setup with the 4 steps (describe, preview and approve the pipeline, capture settings and Connect Google, first read with skipped senders, ready with counts). Possible deals wait on Opportunities. Files: pages/Setup.jsx, setup.js, styles/setup.css. The pipeline proposal is keyword rules, a stand-in for the model call. The approved stages are saved but the board still uses the seed pipeline `<TBD: wire pipelines>`.

## 3. S2: light CRM, import and switch in a day

Reference: LF imports accounts, then contacts, then opportunities, "most imports finish in under 1 hour" [M]. DT includes HubSpot migration [M]. Breakcold: CSV only, unique-identifier dedupe [S].

1. Connect the old CRM by OAuth where an API exists. Else CSV export per object.
2. Schema discovery: objects, fields, picklists, pipelines, stages, owners.
3. Mapping proposal by Raya, shown as a table: source field, Raya field, sample values, confidence. Unmapped fields offered as new custom fields. Person approves.
4. Dry run: counts per object, duplicates found, rows that fail and why, credits if enrichment runs. Nothing is written (same idea as journey dry run).
5. Import in order: users and owners, companies, people, deals, activities and notes, field history where the source exposes it. Keep the source id on every record.
6. Connect mail and calendar with backsync. Emails already logged in the old CRM are matched, not duplicated.
7. Cleanup proposals land in Review (section 5). Switch the team over the same day.

## 4. S3: heavy CRM, map, run beside, cut over

Reference: Dreamhub runs a 30-day trial beside Salesforce, "AI agents keep everything synced", mapping approved by the customer [S process]. Coffee: 5-step wizard, 1-way or 2-way, "up to several hours", and agents never overwrite synced fields [S]. Clarify: 2-way sync during the switch [M]. Day AI: "as your CRM, or on top of Salesforce or HubSpot".

1. Admin connects a sandbox first, then production (Raya's Admin console pattern, decided 15 Oct: 1 integration user, admin approves).
2. Discovery adds what S2 skips: record types, validation rules, workflows and flows, reports, integrations writing into the CRM.
3. Mapping proposal plus a "what does not move" list: automations, reports, integrations. Each automation gets a proposed Raya equivalent (a rule or a journey), shown before cutover.
4. Full import as in S2, keyed by source id.
5. Run beside, default 30 days (Dreamhub's window) `<TBD: Mothi>`:
   - Phase A, 1-way: old CRM to Raya. Old CRM stays the owner. Raya proves the data and the AI on real deals.
   - Phase B, 2-way: per object, ownership moves to Raya. Writes back to the old CRM go through the gate and the admin's write rules.
6. Cutover checklist: counts match, open deals match, owners active, integrations repointed, old CRM read-only, final delta sync.
7. Exit stays open: export everything with history, any time.

Conflicts while running beside: per-field ownership by phase. A change on both sides inside 1 sync window goes to Review with both values, never last write wins.

## 5. Migrate and clean: Raya's first job on imported data

Rivals copy data across as it is. Raya runs its hygiene teammates on the import, all as proposals with evidence:

| Check | Example | Evidence shown |
|---|---|---|
| Duplicates | 2 companies, 1 domain | Both records, match reason. Merge with undo (B14) |
| Stale stages | Deal in Proposal, no touch in 60 days | Last activity, last email |
| Wrong owner or inactive user | Owner left the company | User status |
| Bot contacts | "notifications@..." imported as a person | Sender class rule (E5) |
| Missing qualification | No economic buyer on a Negotiation deal | Qualification row, ask (E4) |
| Close dates in the past | 23 open deals overdue | Dates, last activity |

## 6. Backend pieces this needs

Adds to `mvp-backend-design.md` section 5:

| Table or job | Holds or does |
|---|---|
| sources | Source system, connection, phase (import, 1-way, 2-way, cut over) |
| schema_snapshots | Discovered objects, fields, picklists, per source, versioned |
| mappings | Source field to Raya field, transform, confidence, approved by |
| id_map | Source id to Raya id per object. The key for every re-run |
| import_jobs, import_errors | Dry run or real, counts, failures with reason, retryable |
| sync_cursors | Per source object: last modstamp or change token |
| ownership | Per object and field: who owns it in the current phase |
| sync_conflicts | Both values, time, routed to Review |
| backsync_jobs | Mail and calendar history pull per mailbox and window |

Rules: imports are idempotent by id_map. Large imports run as resumable workflows with progress. Rate limits per source org.

## 7. What to build first

1. S1 path end to end on Google: chat setup, capture rules, backsync, bot skip, deal suggestions, CSV in chat. It needs no other vendor's API and shows Raya's AI on day 1.
2. S2 importer for 1 source: `<TBD: Mothi, HubSpot or Pipedrive or Zoho>`, with dry run and cleanup proposals.
3. S3 run-beside for Salesforce or HubSpot after the first paying S1 and S2 teams. It is the most work and the most risk.

## 8. Decisions for Mothi

| # | Decision | Default here |
|---|---|---|
| D1 | Default backsync window for S1 | 90 days, up to 24 months (LF max) |
| D2 | First importer | `<TBD>` |
| D3 | Run-beside window for S3 | 30 days |
| D4 | Lead with S1 (new to CRM) for the first design partners | Yes |

## 9. Honesty ledger

- Rival times (LF "under 1 hour", DT "1-2 weeks", Coffee "several hours") are their claims, mostly marketing.
- No Raya import or capture runs on real data yet. Every step here is design.
