# Raya vs AI-native CRMs: what we build to win

Written 21 Oct 2026. Status: Proposed. Draft by Claude, approval is Mothi's.
Update 21 Oct 2026 (Mothi): Raya is an AI-native CRM, the system of record, not a layer. Rows below that say "runs on the existing CRM" describe the old framing. Current plan: `mvp-scope.md`, `mvp-backend-design.md`, `mvp-data-onboarding.md`, `mvp-prioritization.md`.
Evidence: `../../research/ai-native-crm/synthesis.md` and the 4 teardowns beside it (Attio, Lightfield, Dreamhub, Dreamteam), fetched 21 Oct 2026.

## TL;DR

The 4 rivals all promise a CRM that fills itself. None of them says, in 1 rule, what its AI may change without a person. 3 of 4 stop at new business.
Raya wins on 3 things they do not have together:

1. Proof on every field. Each value Raya fills shows the sentence it came from, who said it, and when.
2. 1 dial per field. Off, Suggest or Auto, with the track record that earns Auto shown next to it.
3. Pipeline and renewals on the CRM a team already runs. No migration on day 1.

## 1. Where Raya already stands (built in raya-app)

| Capability | Raya today | Best rival |
|---|---|---|
| Approval before any CRM write | Built. Write gate, write rules per field, Team queue, kill switch, audit log (`admin.js`) | Attio: chat only. Workflows skip approval |
| Stage approvals with phases | Built (`approvals.js`) | None of the 4 |
| Raya's read of a deal vs the CRM stage | Built. Ahead, stalled, at risk, not ready, with the quote (`Opportunities.jsx rayaRead`) | Dreamhub "Mismatch" badge |
| Risk flags with evidence | Built. Each risk lists its sources | Dreamteam "Sally's Analysis" |
| Key fields to leave a stage | Built. Path blocks the move and says what is missing | Dreamhub process enforcer |
| Named workers | Built. 12 teammates with jobs | Dreamteam: 4, all pre-sale |
| Renewals worker | Built. Isha owns Renewals and Churn | Dreamhub alerts only |
| Works beside Salesforce or HubSpot | Built. CRM-agnostic, 2-way sync settings | Dreamhub 30-day trial only |

## 2. What was missing (gap found 21 Oct 2026)

| Gap | Who has it | Why it matters to the CRO and the admin |
|---|---|---|
| Qualification filled from conversations | Dreamhub (MEDDPICC), Lightfield (field prompts) | The forecast call is about qualification. Reps leave it blank |
| Per-field autonomy dial | Lightfield (Off, Suggest, Auto) | Admins want to grant trust 1 field at a time |
| Field history with sources | Lightfield claims a "temporal context graph" | "Who changed the close date, and why" is the first question in every deal review |
| Stage rules that read qualification | Dreamteam stores entry criteria, Dreamhub blocks | Key fields prove data exists, not that the deal is real |

## 3. What this release builds

### 3.1 Qualification tab on every deal

- 8 MEDDPICC elements: Metrics, Economic buyer, Decision criteria, Decision process, Paper process, Pain, Champion, Competition.
- Each element shows 1 of 4 states:
  - Backed: a value and the sentence it came from, the speaker, the source (email, meeting, note) and the date.
  - Suggested: Raya found it, waiting for the rep. Accept or Dismiss.
  - Disagrees: the rep's entry and the conversation say different things. Keep the rep's, or use Raya's.
  - Not heard: nothing in any source yet. The row gives the question to ask, and 1 click adds it as a task.
- Top line answers "whose move": how many elements are backed, how many need the rep.
- Raya never invents a value. No source, no value.

### 3.2 Autonomy dial (Settings, Write rules)

- 1 row per Raya-owned field. The qualification elements are the first 8.
- 3 levels:
  - Off: Raya does not fill it.
  - Suggest: Raya fills it as a suggestion. A person accepts. Default.
  - Auto: Raya fills it and logs it. Anyone can undo it on the deal.
- Next to each row: the track record, for example "Accepted 18 of 20 in the last 30 days".
- Auto unlocks only after 10 or more decisions at 90% or more accepted. Below that, the row says what is left.
- Salesforce and HubSpot fields keep the rule decided on 15 Oct 2026: every write needs approval. The dial does not touch them.

### 3.3 Field history

- Each field on the deal gets a History button.
- It lists every change: old value, new value, who made it (rep, teammate after approval, CRM sync) and when.
- Built from the OpportunityFieldHistory rows the deal already holds. No new store.

### 3.4 Stage rules read qualification

- Evaluation needs Decision criteria backed to move on.
- Proposal needs Metrics backed.
- Negotiation needs Paper process backed.
- The Path names the missing element and links to the Qualification tab.

### 3.5 Deals found in email, system mail skipped first

- From the hands-on Attio test (research/ai-native-crm/attio-teardown.md 7b): Attio never creates deals from email, and it rated 4 of 5 "Very strong" companies on tool notifications.
- Raya skips automated senders first (no-reply, automation rules, mailing lists, calendar). Each shows the rule that caught it and can be counted as a person.
- Then it suggests a deal only where a person at an account with no open deal asked for something. The card quotes the email. An amount is filled only when the email states 1.
- Create deal opens the normal form, prefilled, so the CRM write gate still applies. The quote becomes the deal's first timeline line.
- Built: Opportunities page line, components/FoundInEmail.jsx, data/inboxDeals.js (demo seed).

### 3.6 Cost before a run, with a hard cap

- Every journey Turn on now shows "What it costs": at most accounts x 12 runs x 1 credit, next to the balance.
- The cap is enforced in the engine (journey.js tick): at 12 teammate runs an account waits with a task. Done allows 12 more, Skip parks it.
- It never interrupts a draft waiting in Review.

### 3.7 Current vs suggested on every CRM update card

- Each update card in Review and the morning brief shows the field, then 2 boxes: "In Salesforce now" and "Raya suggests". An edit shows live as "Your edit".
- Guard, after Clarify's rule "never overwrite a known value with a weaker guess": when a value exists and the evidence is not a direct quote, the card says "Champion stays unless you approve" and the button reads "Approve anyway".
- Approval, the write gate, the Team queue and stage approval phases are unchanged.

### 3.8 Dry run before a journey goes live

- Turn on has a Dry run button. It lists each account's first move: who the teammate writes to, what waits in Review, and which accounts would stop and wait for a contact.
- It totals how many would start now and the credits those first moves use. Nothing is sent, written or charged.

## 4. Raya vs the 4, after this release

| | Attio | Lightfield | Dreamhub | Dreamteam | Raya |
|---|---|---|---|---|---|
| Source quote on AI fields | No | Yes | Badge only | Citations claimed | Yes, plus speaker and date |
| Rep vs evidence conflict shown | No | No | "Mismatch" | No | Yes, with both values side by side |
| Per-field dial | No | Yes | No | No | Yes, with the track record that earns Auto |
| 1 approval rule, chat and background | No | No | No | Contradicts itself | Yes, write gate for every CRM write |
| Undo per AI write | No | No | No | No | Yes on Auto fields. Audit log for CRM writes |
| Stage rules on qualification | No | No | Yes | Text only | Yes |
| Renewals worker | Prompt only | No | Alerts | No | Yes (Isha) |
| Runs on existing CRM | No | No | 30-day trial | No | Yes |
| Deals suggested from email, with the quote | No (tested) | `<TBD: not tested>` | Not shown | Not shown | Yes |
| Automated senders kept out of signals | No (tested: 4 of 5 top "Very strong" were bots) | `<TBD>` | `<TBD>` | `<TBD>` | Yes, with the rule shown and an override |
| Cost shown before a background run | No (tested) | No | No | No | Yes, a ceiling with a hard cap |

Round 2 check (7 more products, 21 Oct 2026, research/ai-native-crm/synthesis.md section 9) changes 4 rows:
- Renewals worker: Coffee ships one (Renewal Reaper, NRR and GRR reports). Raya is no longer alone. The edge is finishing the renewal on the team's own CRM with approvals.
- Field history: Coffee ships source per change plus restore. Raya now matches it: Restore built 21 Oct on Amount, Close date, Next step, Description and Owner, logged like any edit. Stage stays out of restore, it goes through approvals.
- Cost before a run: Coffee and Clarify show credits before a run. Raya's hard 12-runs-per-account cap is still unique, the preview is not.
- Runs on existing CRM: Day AI, Coffee, Aurasell and Reevo also claim it. Raya stays alone on approving each write into it, field by field.
- vs Coffee and Clarify after 3.7 and 3.8 (21 Oct): Clarify shows a current-vs-suggested diff but its agents go live unapproved with "no undo". Coffee has no per-write approval and bars agents from synced CRM fields. Raya now shows the same diff on every CRM write, guards known values against weaker evidence, approves field by field, and previews first moves before a journey runs. Coffee and Clarify both ship dry runs too, so the dry run alone is parity.

## 5. Not in this release

- Schema changes by chat (Dreamteam's Alex, Lightfield's automations). Arjun already turns rules into rules. Next.
- Cost before a run (Attio's credit pain). Needs credit numbers per job. `<TBD: pricing owner>`.
- Python sandbox in chat (Lightfield). Backend work, owned by the backend engineer.
- Call recording. Raya reads calls from Gong or the inbox (decided 19 Oct 2026). Quotes come from email, meeting notes and logged calls only.

## 6. Decisions for Mothi

| # | Decision | Default in the build |
|---|---|---|
| D1 | Raya is the system of record, an AI-native CRM. Salesforce and HubSpot are migration sources (Mothi, 21 Oct 2026, supersedes "layer on the existing CRM") | Decided |
| D2 | Auto level exists for Raya fields only. Reopens nothing from 15 Oct | Yes, gated at 10 decisions and 90% |
| D3 | MEDDPICC is the default framework. SPICED and BANT later | MEDDPICC |
| D4 | Stage rules from 3.4 are on by default for new workspaces | On, admin can turn off |

## 7. Honesty ledger

- All qualification quotes and track records in the app are demo seed, marked so in code.
- The 90% and 10-decision bar is a product choice, not a measured threshold. Test with the first 3 design partners.
- Rival capabilities come from their own sites and docs. None was used hands-on.
- "Better than all 4" holds on trust, cost control, deal capture and renewals. Rivals stay ahead on: Attio's scale, ecosystem and SQL trace, its 1-sentence workflow builder; Lightfield's chat-built automations and code sandbox; Dreamhub's B2B benchmark forecasting.
- Raya is a frontend prototype on demo seed. Every Raya "Yes" above is built and clicked through in the browser on 21 Oct 2026, not proven with customers. Lightfield and Dreamhub were not tested hands-on.
- Test status: see section 8.

## 8. Verification, 21 Oct 2026

- Each new flow was clicked through in the browser: Accept, Use the email, Auto with Undo, field history, Create deal from email, Not a deal, Count as person, the cost line on Turn on.
- Test suite: the first full run failed every suite on 1 console error, `/mailguard/health` 500 when the email-check service is off. That predates this release. Fixed in vite.config.js (health answers 200 "off", like /raya). Also fixed: a keyboard-unreachable command block on Settings > Sending (a11y), and 2 false failures in the controls test (it clicked dropdowns hidden inside closed sections, and missed filter picks shown as a count). The harness now names any failing URL and retries 1 slow load.
- Final full run on the current code, 21 Oct 2026: flows 59/59, sweep 2/2, migrate 7/7, tiers 21/21, a11y 18/18 (0 WCAG 2.2 AA violations on 64 routes), controls 7/7. 114 of 114 checks, 0 console errors.
