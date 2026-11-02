# Raya vs Lightfield: UI built, backend to build

22 Oct 2026 · Status: UI on demo data, no backend · Owner of the UI: Mothi · Backend: the engineer.
Job of this doc: tell the backend engineer what each screen expects, so the real build matches the UI.
Inputs: `research/ai-native-crm/lightfield-teardown.md` (21 Oct), `research/twenty/capability-map.md` (22 Oct), `docs/PRD-raya-v1-engineering.md` rev 3.

## 1. The rules every screen already follows
1. AI never writes a record. Every AI change is a suggestion with the verbatim quote, speaker and date. It waits in For review (`#/for-review`) unless that field is on Auto.
2. Auto is earned per field: 10 decisions, 90% approved without edit. No bulk path skips approval. Lightfield lets bulk agent edits skip approval (its blog, 6 Mar 2026).
3. Any old field value can be restored. A restore is a suggestion too.
4. Anything that runs on its own (automation, skill, import, backfill) shows a dry run and a credit cost first, and has Pause.
5. System senders (no-reply, newsletters, tools) never become people. Skipped senders are listed with the rule that caught them.
6. Renewals are first class: renewal date, contract value, health with sourced reasons.

## 2. Screen map
| Lightfield capability | Raya route | Files | What the backend must provide |
|---|---|---|---|
| Up next home | `#/upnext` | pages/Crm.jsx | Ranked items: meetings today, suggestions waiting, deals at risk (close in 30 days, no touch in 14), open tasks |
| Suggested record updates | `#/for-review` | pages/Crm.jsx, components/Suggestion.jsx | `suggestion` rows with quote span, source, why, origin; approve, edit, skip, restore |
| Record tables | `#/crm/companies`, `/people`, `/deals` | pages/Crm.jsx, components/RecordViews.jsx, RecordTable.jsx, data/crmViews.js | Query API: filter (and/or, operators per type), sort, group, aggregates (sum, avg, count empty), cursor paging |
| Saved views, board | same, view tabs and Table / Board | RecordViews.jsx | `view` rows: fields, filters, sorts, group, layout, owner. Board moves = user edits |
| Bulk actions, merge, trash | same, bulk bar | RecordViews.jsx | Bulk update, merge with per-field pick, soft delete with 30-day restore, CSV export job |
| Record page | `#/crm/<objects>/<id>?tab=` | pages/Crm.jsx, RecordViews.jsx | Tabs Overview, Emails, Meetings, Notes, Tasks, Files. Emails and meetings linked by target junctions |
| Field history and restore | history icon on each property | RecordViews.jsx | `field_change` per write: old, new, actor (person, raya, import, restore), evidence ids. Restore = new suggestion |
| Renewals | renewal block on deal, view "Renewals in 120 days" | RecordViews.jsx, data/crmViews.js | Renewal date, contract value, health score with 3 reasons, each linked to a story event |
| Meeting recorder, prep, summary | `#/meetings`, `#/meetings/<id>` | pages/Meetings.jsx, data/meetings.js | Calendar sync, recorder (external only by default), transcript with timestamps, summary bullets citing timestamps, action items, prep brief citing sources |
| Follow-up drafts | Follow-up email on a past meeting | pages/Meetings.jsx | Draft goes to `state.drafts` (store `draftCreate`), shown in For review. Never sends on its own |
| Skills bank | `#/skills`, `#/skills/<id>`, `#/skills/new` | pages/Skills.jsx, data/skills.js | Skill = SKILL.md plus files plus knowledge. Run on a record with cost preview, run history, permissions (Everyone, Admins) |
| Automations, workflows | `#/automations`, `/new`, `/<id>` | pages/Automations.jsx, data/automations.js | Versioned workflow (live version immutable, draft, publish), 6 triggers, 9 step types, run as, runs with per-step input and output, guardrails, kill switch |
| Automate by chat | `#/automations/new` Describe it | pages/Automations.jsx | Plain language to proposed trigger and steps. Publish blocked until a dry run passes on the current draft |
| Dashboards | `#/dashboards`, `#/dashboards/<id>` | pages/Dashboards.jsx, data/dashboards.js | Aggregate queries per tile, date range, drill-down to records, tile from plain language |
| Agentic import | `#/import?object=` | pages/Import.jsx (exports `importEngine`) | CSV and XLSX parse, mapping with confidence and reason, stage mapping, dry run (new, updated, unchanged, failing, duplicates), idempotent re-run, undo for 24 hours |
| Custom objects and fields | `#/settings/data-model` | pages/CrmSettings.jsx, data/crmSettings.js | Metadata rows: object, field (14 types first), natural-language definition, autonomy, track record, stage rules, backfill job |
| Capture settings | `#/settings/capture` | pages/CrmSettings.jsx | Per mailbox: creation rule, history 30 to 730 days, full or details only, do-not-track domains, recording default, skipped senders with override |
| REST, SDK, MCP, webhooks | `#/settings/developers` | pages/CrmSettings.jsx | API keys with role and expiry, signed webhooks with delivery log and retry, MCP server. MCP writes go to For review |
| Duplicates | `#/settings/trash` | pages/CrmSettings.jsx | Duplicate pairs (person by email, company by domain), merge, not a duplicate, trash with restore |
| Chat (Ask) | `#/home`, `#/chat/<id>` | pages/Workspace.jsx (built before) | Workspace Q and A with citations. Bulk changes from chat become suggestions |

## 3. Store actions the UI uses (src/store.jsx)
| Action | Does | Backend equivalent |
|---|---|---|
| `crmEdit` | A person's own edit; logs a Change | `PATCH /records/:object/:id` with actor person |
| `crmSuggest` (new, 22 Oct) | Queues a pending suggestion; replaces a pending one on the same field. Used by skills, automations (Run now only), meetings, restore | `POST /suggestions` |
| `crmApprove`, `crmSkip`, `crmRestore` | Decide a suggestion | `POST /suggestions/:id/decision` through the gate |
| `draftCreate` | Adds an email draft to For review | `POST /drafts` |

## 4. Known gaps in the UI (session-only or local)
These work on screen but do not reach the shared store yet. Each needs a store action now, and an API later.
- New records, trash, notes, tasks and files live in `data/crmViews.js` for the session only. Needs `crmCreate`, `crmTrash`, `crmNote`, `crmTask`, `crmFile`.
- Records created by an import live in the import log only. Needs `crmCreate`.
- New custom fields and stage edits stay in `data/crmSettings.js`. They do not reach `OBJECTS` in `crm.js`, so tables and record pages do not show them. Needs metadata in state.
- Backfill progress is static and creates no suggestions.
- Dashboard "View records" opens a list in place. `#/crm` tables take no filter from the URL yet.
- Automations: If / else is a stop gate, not 2 branches. Guardrails are not versioned.
- Skills, automations, dashboards and meetings each keep their own small store (useSyncExternalStore or localStorage). Merging them into `store.jsx` is a cleanup task.

## 5. Demo values to replace with real sources
Every number below is demo data and marked in code. None is a measured result.
- Credit costs per skill, step, import row and backfill: `<TBD: pricing>`.
- Health scores and contract values for renewals.
- Track records on fields (e.g. "18 decisions, 94% approved unedited").
- Win rate falls back to past deals, because no seeded deal closed in the last 90 days.

## 6. Where Raya is ahead of Lightfield, by screen
| Screen | Lightfield (source) | Raya UI |
|---|---|---|
| For review | Email and LinkedIn drafts only; record changes "planned" (LF docs) | Every record change and every draft |
| Field history | A view; restore covers deleted items, not values (LF changelog 10 Jul, 26 Sep 2026) | Restore any old value, as a suggestion |
| Auto | "About 2 weeks" of accuracy (LF support) | Unlocks at 10 decisions and 90% unedited, shown per field |
| Automations | Run fully; emails go to review | Dry run and credit cost before publish, kill switch, guardrails |
| Renewals | Not documented | Renewal block, view, dashboard, triggers |
| Capture | Creation rule, backsync, metadata only, do-not-track | Same, plus skipped senders with the rule and an override |

## 7. Not built in this pass
- Sequences, target lists, signals and enrichment as Lightfield sells them. Raya is a CRM first; `#/journeys` covers outreach.
- Slack and Teams agent beyond the existing Connections page.
- Calendar view of records. Code sandbox for custom code steps (the Code step exists in the builder, it does not run code).

## 8. How to check it
- `npm test` runs 6 suites (flows, sweep, migrate, tiers, controls, a11y) on every route, including the 26 routes added on 22 Oct.
- Dev server: `npm run dev`, port 5175.
