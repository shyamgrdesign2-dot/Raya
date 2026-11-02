# Raya MVP: feature prioritization (SPICED + RICE)

Written 21 Oct 2026, revised the same day for Raya as a CRM (Mothi: "we're building ai-native crm not revenue agents"). Status: Proposed. Draft by Claude, approval is Mothi's.
Scores the features in `mvp-scope.md` (B1 to B22, A1 to A10, E1 to E7). Primary references: Lightfield (LF) and Dreamteam (DT). Buyer evidence: `research/cro-problems.md` and `docs/icp-india-revenue-leaders.md` (17 Oct 2026).

## TL;DR

- Base CRM features stay in the MVP whatever they score (Mothi, 21 Oct). RICE sets the build order, not the cut.
- Build first on the foundations: current vs suggested (E2), My Day (A1), meeting prep (A3), field history (B7), records from conversations (A5).
- As a CRM, 4 low scorers are hard prerequisites: records and metadata (B1, B2), capture (B11) and import (B13). Nobody switches without them.
- Every number is a proposed rating with its basis, not data. Replace Impact with design-partner survey scores.

## 1. Method

- SPICED (Winning by Design) is a sales discovery framework. Here it scores customer value per problem: Situation, Pain, Impact, Critical event, Decision. Per the prioritization skill: problems first, then features.
- Impact tier: Pain, Impact and Critical event rated 0 to 3 each. Sum 7 to 9 = 3, 5 to 6 = 2, 3 to 4 = 1, 0 to 2 = 0.5.
- RICE = Reach x Impact x Confidence / Effort.
  - Reach: 3 = every rep daily, 2 = most users weekly, 1 = admins, leaders or AMs.
  - Confidence: 100% = 8+ of 11 rivals ship it, LF and DT included. 80% = 3 to 7 rivals, or LF or DT ships it. 50% = Raya-only or a hypothesis.
  - Effort points (from `mvp-backend-design.md`): 1 = UI on an existing data path, 2 = new logic or extractor, 4 = new pipeline, connector or core store. Backend engineer to replace with weeks.

## 2. Problems, scored with SPICED

| # | Problem | Situation | Pain | Impact | Critical event | Decision | Tier |
|---|---|---|---|---|---|---|---|
| O1 | The forecast can't be trusted because CRM data is stale | Growth-stage B2B CRO, CRM nobody trusts after founder-led sales | 3 | 3: "Only 7% reach 90%+ forecast accuracy" [2nd] | 3: weekly forecast, quarterly board | CRO buys, RevOps runs | 3 |
| O2 | Reps spend most of the week not selling | AEs and AMs logging and following up | 3 | 2: "about 40% of the week spent selling" [2nd] | 1 | CRO, rep pull | 2 |
| O3 | AI is bought but not trusted | Leader wants AI, ops fears bad data | 2 | 2: "60%+ use GenAI, 1/3 see gains" [P, Gartner 2026] | 3: rollout review | RevOps can veto | 3 |
| O4 | Retention is eroding | Head of Business owns renewals with no system | 3 | 3: "GRR fell 88% to 84% in CY2025" [2nd] | 3: renewal date | CRO, Head of CS | 3 |
| O5 | Deals live in inboxes, never in the CRM | India buyers on email, WhatsApp, calls (hypothesis) | 2 | 2: Attio test, 0 deals from months of email | 1 | Rep, manager | 2 |
| O6 | Base CRM jobs: hold, find, move records | Every user | 1 | 1 | 0 | RevOps | 1 (Kano must-be) |
| O7 | Switching CRM is slow and risky | Team on HubSpot, Salesforce, Pipedrive or sheets | 2 | 1: no buyer stat. Rivals compete on it: DT "1-2 weeks to live", LF "under 1 hour" imports [M] | 3: old CRM contract renewal | CRO signs, RevOps migrates | 2 |

## 3. Features, scored with RICE

| ID | Feature | Problem | R | I | C | E | RICE | Confidence basis |
|---|---|---|---|---|---|---|---|---|
| E2 | Current vs suggested, weaker-guess guard | O1 | 3 | 3 | 80% | 1 | 7.2 | Clarify diff. Built 21 Oct |
| A1 | My Day: whose move, created by a teammate | O2 | 3 | 2 | 100% | 1 | 6.0 | DT My Day, LF Up next |
| A3 | Meeting prep brief | O2 | 3 | 2 | 100% | 1 | 6.0 | LF, DT, 5+. Backend job exists |
| B7 | Inline edit, field history, restore | O1 | 2 | 3 | 80% | 1 | 4.8 | LF history, Coffee restore |
| A5 | Records and fields from conversations, with the quote | O1 | 3 | 3 | 80% | 2 | 3.6 | LF suggested updates, DT ai_* fields |
| B5 | Views, filters, columns | O6 | 3 | 1 | 100% | 1 | 3.0 | All 11 |
| B6 | Record page | O6 | 3 | 1 | 100% | 1 | 3.0 | All 11 |
| B8 | Activity timeline | O2 | 3 | 2 | 100% | 2 | 3.0 | All 11 |
| B9 | Tasks and notes | O6 | 3 | 1 | 100% | 1 | 3.0 | All 11 |
| B10 | Search and Cmd+K | O6 | 3 | 1 | 100% | 1 | 3.0 | LF Cmd+K, all 11 |
| A4 | Follow-up drafts in Review | O2 | 3 | 2 | 100% | 2 | 3.0 | LF For review, DT Sally |
| A6 | Deal risk and pipeline review | O1 | 2 | 3 | 80% | 2 | 2.4 | DT Raj, LF at-risk |
| A7 | Named teammates, 1 memory | O2 | 3 | 1 | 80% | 1 | 2.4 | DT 5 agents |
| A10 | Run log | O3 | 1 | 3 | 80% | 1 | 2.4 | Attio agent log |
| B14 | Merge duplicates with undo | O1 | 2 | 3 | 80% | 2 | 2.4 | Coffee, Breakcold, LF dedupe |
| B18 | Audit log | O3 | 1 | 3 | 80% | 1 | 2.4 | LF snapshots, Attio |
| E4 | Qualification from evidence | O1 | 2 | 3 | 80% | 2 | 2.4 | Dreamhub, Aurasell, Coffee |
| E7 | Cost cap and dry run | O3 | 1 | 3 | 80% | 1 | 2.4 | Coffee, Clarify (no cap) |
| B11 | Mail and calendar capture with rules | O1 | 3 | 3 | 100% | 4 | 2.25 | LF capture settings, all 11 |
| E1 | 1 gate for every AI write to a record | O3 | 3 | 3 | 50% | 2 | 2.25 | Raya-only. LF review is drafts only |
| A2 | Ask with citations | O2 | 2 | 2 | 100% | 2 | 2.0 | LF chat, DT ask bar |
| B20 | Slack | O2 | 2 | 2 | 80% | 2 | 1.6 | LF, Attio |
| B21 | Phone browser | O6 | 2 | 1 | 80% | 1 | 1.6 | Attio, Breakcold |
| B22 | Meeting notes into the record | O2 | 2 | 2 | 80% | 2 | 1.6 | LF recorder, DT call tools |
| B12 | Send email from the CRM | O2 | 3 | 2 | 100% | 4 | 1.5 | LF, DT, Breakcold |
| B16 | Reports and dashboards | O1 | 1 | 3 | 100% | 2 | 1.5 | All 11 |
| B3 | Field definitions in plain language | O1 | 1 | 3 | 80% | 2 | 1.2 | LF field prompts |
| B17 | Users, teams, roles, access | O3 | 1 | 3 | 80% | 2 | 1.2 | DT 3 roles |
| E3 | Autonomy dial with track record | O3 | 1 | 3 | 80% | 2 | 1.2 | LF Off, Suggest, Auto |
| B15 | Enrichment | O6 | 2 | 1 | 100% | 2 | 1.0 | 10 of 11 |
| E5 | Deals in email, bots skipped | O5 | 2 | 2 | 50% | 2 | 1.0 | Nobody skips bots |
| B4 | More than 1 pipeline | O6 | 2 | 1 | 80% | 2 | 0.8 | Attio. DT has 1 "today" |
| A8 | Skills a team can edit | O2 | 1 | 2 | 80% | 2 | 0.8 | LF Skills Bank |
| A9 | Admin by chat | O7 | 1 | 2 | 80% | 2 | 0.8 | DT Alex |
| B1 | Objects: companies, people, deals, leads | O6 | 3 | 1 | 100% | 4 | 0.75 | All 11 |
| B2 | Custom fields and objects | O7 | 1 | 2 | 100% | 4 | 0.5 | LF, DT, Attio |
| B13 | Import and migration with dedupe | O7 | 1 | 2 | 100% | 4 | 0.5 | LF agentic import, DT migration |
| B19 | API, webhooks, MCP | O7 | 1 | 2 | 80% | 4 | 0.4 | LF REST, SDKs, MCP. DT REST |
| E6 | Renewals end to end | O4 | 1 | 3 | 50% | 4 | 0.38 | Neither LF nor DT. Coffee only |

## 4. Build order (dependencies first, then RICE)

1. Foundations, any score: B1 objects, B2 metadata, B7 history, B18 audit, B17 roles, B11 capture, B13 import.
2. Top RICE on that base: E2, A1, A3, A5, then B5, B6, B8, B9, B10, A4.
3. Trust layer: E1 gate (before any AI write ships), A10, E7, B14, E4, A6.
4. Rest of base: B12, B16, B3, B15, B4, B20, B21, B22, A2, A7, A8, A9, B19.
5. E3 dial once decisions exist to earn it. E5, then E6.

## 5. Where the score misleads

- B1, B2, B11, B13 score low on Effort 4, yet nothing works without them. A CRM is judged on these first.
- B19 API scores 0.4. Procurement asks for it in a CRM evaluation. Ship before the first paid contract.
- E1 scores 2.25 on 50% confidence. It is the guarantee that AI never corrupts the system of record. Ship it with the first AI write.
- E6 scores 0.38 but answers the strongest problem (O4) and neither LF nor DT ships it. Keep it in, last.

## 6. Replace these ratings with data

- Impact: Dan Olsen's Opportunity Score with 5 to 10 design partners, Importance x (1 - Satisfaction) per problem O1 to O7.
- Reach: users per role in each design-partner workspace. Effort: backend engineer's weeks.
- Confidence: raise E1 and E5 after 3+ partners ask for them (`research/discovery-call-script.md`).

## 7. Honesty ledger

- All R, I, C, E values are Claude's proposed ratings with the basis shown. None is measured.
- [2nd] stats are secondary attributions in `cro-problems.md`. O7 has no buyer stat.
- Rival features come from their sites and docs. Only Attio was tested hands-on.
