# PRD: Raya v1, the AI-native CRM for teams new to CRM

Written 21 Oct 2026. Status: Draft for approval. Draft by Claude, approval is Mothi's.
Sources: `mvp-scope.md`, `mvp-prioritization.md` (full SPICED + RICE table), `mvp-backend-design.md`, `mvp-data-onboarding.md`, `research/ai-native-crm/synthesis.md` (11 rivals, fetched 21 Oct 2026), `research/cro-problems.md`, `docs/icp-india-revenue-leaders.md`. Prototype: https://raya-app.vercel.app (demo data).

## 1. Summary

Raya v1 is a CRM that builds itself from a team's email and calendar, then keeps itself current with AI teammates. Every AI change shows its source and waits for approval until the AI has earned the right to act alone. v1 serves teams that have no CRM yet.

## 2. Contacts

| Name | Role | Comment |
|---|---|---|
| Mothi Venkatesh | Founder, product | Approves scope, targets, pricing, decisions in section 9 |
| `<TBD: name>` | Backend and AI engineer | Owns the engine (Temporal decision, 18 Oct), capture, write gate |
| Design partners | 5 to 10 teams new to CRM | `<TBD: names>`. Source of the survey data that replaces the ratings in section 8 |

## 3. Background

- Raya is a CRM, not a layer of agents on another CRM (Mothi, 21 Oct 2026). Raya owns the records.
- The category moved in 2026. Lightfield launched in Nov 2025 and raised a $47M Series A in Sep 2026 (its own blog). Dreamteam is pre-launch with a waitlist. Attio now headlines "agentic revenue". All of them sell a CRM that fills itself.
- What changed: models can now read a thread and fill a field with a quote. The hard part moved from "can AI fill it" to "can a team trust what it filled".
- The gap we found across 11 rivals (synthesis.md):
    - None states 1 rule for what AI may change without a person.
    - Lightfield's review queue covers drafts only. Record changes are "planned" (its docs).
    - Dreamteam's site contradicts itself on autonomy.
    - In a hands-on test, Attio created 0 deals from months of email and rated tool notifications as "Very strong" relationships (attio-teardown 7b).

## 4. Objective

Give a team with no CRM a trustworthy CRM on day 1, with no data entry, so the founder or first sales leader can run pipeline and forecast from it within the first week.

Why it matters: the first sales leader inherits a CRM nobody trusts (ICP doc, hypothesis). Forecast trust is the CRO's career risk: "Only 7% reach 90%+ forecast accuracy" [2nd, Gartner via bondingAI, cro-problems.md].

Key results (proposed targets, Mothi to set):

| KR | Measure | Proposed target |
|---|---|---|
| KR1 Time to a working CRM | Minutes from sign-up to step 4 "Your CRM is ready" | `<TBD>`, measured on 5 design partners |
| KR2 Trust in AI changes | Share of AI field changes approved without edit, per field, per week | `<TBD>`. Feeds the Auto bar (90% over 10 decisions) |
| KR3 Data stays clean | Share of open deals with a next step and a close date in the future | `<TBD>` at week 4 vs week 1 |
| KR4 Weekly use | Weekly active users per workspace / seats | `<TBD>` |
| KR5 Partners stay | Design partners still active at day 30 | `<TBD>` |

## 5. Market segment

- Who: B2B teams moving from founder-led sales to a first sales team, with no CRM, working from Gmail or Outlook, a calendar and a spreadsheet (S1 in mvp-data-onboarding.md).
- Jobs: know whose move it is today, keep every deal's next step current, see a pipeline the board will believe, never lose a renewal.
- Buyer: founder, CRO or Head of Business. Daily users: AEs and AMs.
- First market: India-HQ growth-stage B2B (ICP doc, 17 Oct). India pains are hypotheses, "no solid 2025 data".
- Constraints: Google first. Outlook second. WhatsApp and LinkedIn inboxes are out of v1 (unofficial APIs).
- Not v1: teams switching from Salesforce or HubSpot Pro (S3). Light CRMs (S2) get CSV import only.

## 6. Value propositions

| Job | Pain today | Gain with Raya | vs Lightfield and Dreamteam |
|---|---|---|---|
| Start a CRM | A week of setup, then empty fields | Describe the business, approve a pipeline, connect Google, done | Same promise. Raya shows every stage before you approve (DT's preview hides stages) |
| Keep data current | Reps forget to log | Fields filled from email with the quote | LF suggests per field. Raya adds current vs suggested and refuses to replace a known value with a weaker guess |
| Trust AI changes | One bad write and nobody trusts the CRM | 1 gate for every AI change, undo, history, Auto earned by track record | LF dial has no track record. DT none |
| Catch deals | Deals live in inboxes | Deals suggested from email, bots skipped first | LF creates by rule, no bot filter. DT none |
| Know whose move | Lists and memory | My Day, each item "created by" a teammate | DT My Day, LF Up next. Parity |
| Keep customers | Renewals found late | Renewal journey: health, recap, quote handoff | Neither ships renewals |

## 7. Solution

### 7.1 UX

- First run asks "What do you use today?" No CRM yet opens a 4-step setup: describe, approve pipeline and fields, capture settings plus Connect Google, first read. Live on the prototype.
- Daily loop: Home (My Day), Review (AI changes and drafts), Opportunities (board, table, record page), Accounts, Contacts.
- Patterns: 1 primary button per screen, source quote under every AI value, current vs suggested on every change, Undo everywhere.

### 7.2 Key features (v1, P0 and P1 from section 8)

- Records: companies, people, deals, leads. Custom fields. 1 pipeline from setup, with stage rules.
- Capture: Google mail and calendar, creation rules, backsync window, metadata-only option, do-not-track domains, bot skip.
- AI: field values and qualification with quotes, deals found in email, follow-up drafts, meeting prep, deal risk, My Day.
- Trust: 1 write gate, current vs suggested, weaker-guess guard, field history with restore, audit log, roles.
- Cost: credits per run, hard cap per account, dry run before a journey.

### 7.3 Technology

Postgres system of record with field history. Capture, understand, records core, agent runtime, write gate, API (mvp-backend-design.md). Agents create proposals, never writes. Built on mavis-backend.

### 7.4 Assumptions to validate

| # | Assumption | How we test it |
|---|---|---|
| A1 | Teams new to CRM will connect a work Gmail on day 1 | Setup funnel on design partners |
| A2 | Approval per AI change feels safe, not slow | KR2 plus interviews. If approvals pile up, move fields to Auto sooner |
| A3 | A quote under each value is enough to trust it | Edit rate per field |
| A4 | Rule-based bot skip catches most system mail | Precision on partner inboxes `<TBD>` |
| A5 | Renewals matter to S1 teams in their first year | Interviews. May move to v1.1 |
| A6 | India buyers move deals on WhatsApp, so email-only misses deals | Interviews (ICP doc hypothesis) |

## 8. Feature prioritization for v1

Method: SPICED scores each buyer problem, RICE ranks features (full table and basis in `mvp-prioritization.md`). Ratings are proposals until design-partner surveys replace them (Importance x (1 - Satisfaction)). Re-cut for S1: import of an old CRM drops, capture and setup rise.

| Tier | Features (ID, RICE) | Why |
|---|---|---|
| P0 foundation | B1 records (0.75), B2 custom fields (0.5), B11 capture (2.25), B7 history and restore (4.8), B18 audit (2.4), B17 roles (1.2), S1 setup flow | Nothing works without them. Low RICE from Effort, not value |
| P0 top value | E2 current vs suggested (7.2), A1 My Day (6.0), A3 meeting prep (6.0), A5 fields from email with quote (3.6), E1 write gate (2.25) | Highest RICE, or the precondition for any AI write |
| P0 base CRM | B5 views, B6 record page, B8 timeline, B9 tasks and notes, B10 search (3.0 each), B4 stage rules, B16 reports (1.5) | Kano must-be. A CRM without them is not a CRM |
| P1 v1 | A4 follow-up drafts (3.0), E4 qualification (2.4), A6 deal risk (2.4), B14 merge (2.4), E7 cost cap and dry run (2.4), E5 deals in email (1.0), B12 send email (1.5), A2 ask (2.0), B20 Slack (1.6), B21 phone web (1.6), B13 CSV import only | Raises daily value and trust in the first month |
| v1.1 | E3 Auto dial (1.2), E6 renewals (0.38), B3 field prompts (1.2), B15 enrichment (1.0), B19 API (0.4), A8 skills editor, A9 admin by chat | Needs decision data first (E3), or serves S2 and S3 |
| Later | Importer and run-beside for Salesforce and HubSpot, multiple pipelines, WhatsApp, call recording (decision M4), mobile app, workflow canvas | Out of scope for S1 |

Where the score misleads: E6 renewals scores lowest but answers the strongest problem (GRR "fell 88% to 84% in CY2025" [2nd, Benchmarkit]) and neither LF nor DT ships it. It is first in v1.1 and in every partner pitch.

## 9. Release

| Phase | What ships | Exit test |
|---|---|---|
| Alpha, internal | P0 foundation and top value on Google, 1 workspace | Founders run their own pipeline on it for 2 weeks |
| Design partners | All P0, then P1 in order | KR1 to KR3 measured on 5 partners |
| v1 | P0 plus P1, pricing live | KR targets met, `<TBD>` |
| v1.1 | Auto dial, renewals, API, enrichment, field prompts | First S2 teams |

Timeframes are relative. Effort is `<TBD: backend engineer estimate>`.

Decisions needed before Alpha:

1. Temporal or LangGraph for agent runs (code runs LangGraph, 18 Oct decision says Temporal).
2. Default backsync window: 90 days proposed.
3. Call recording in v1 or not (M4).
4. Website copy rewrite: it still says "works with Salesforce, HubSpot" (M5).
5. Pricing per run: Pro $100/month with 10,000 runs was set on 18 Oct for the agent product. Confirm it holds for the CRM.

## 10. Honesty ledger

- The prototype runs on demo data. No v1 feature runs on a real inbox yet.
- All RICE ratings and KR targets are proposals. [2nd] stats are secondary attributions.
- Rival features come from their sites and docs. Only Attio was tested hands-on.
