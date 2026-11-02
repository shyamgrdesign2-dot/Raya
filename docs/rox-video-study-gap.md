# Raya vs the Rox video study: what is missing

Date: 18 Oct 2026. Compares the Raya prototype (localhost:5175, this repo) against the 12 patterns in `../rox-research/video-study/rox-product-design-lessons.md`. That study read 36 Rox videos at 24fps.
Method: I read the code for each pattern and checked Home, Teammates, Review and Accounts in the running app (repeat user seed).
Scope: Raya is frontend only by decision (16 Oct 2026). "Not built" below means the screen or flow does not exist. It does not mean the backend.

Evidence format: Raya `file:line`, Rox `video-id @ time`.

## 1. Already at or above Rox

| Pattern | Raya evidence | Note |
|---|---|---|
| Approval before anything leaves | Review queue, batch Approve and Skip (`pages/Review.jsx`). Home trust line "Nothing sends or writes without your approval." | Matches Rox |
| Per-step autonomy that starts manual | Every step defaults to `mode: 'manual'` (`pages/Outbound.jsx:205`). Auto-send stays locked until 5 approvals with no edits (`pages/Outbound.jsx:95`, `:119`) | Stricter than Rox. Rox lets a user flip it on day 1 (vkhdyzBliWk @ 24.1s) |
| CRM edits shown as a diff | Old value struck through, new value bold, the quote that caused it (`pages/Review.jsx:308`, `components/Outputs.jsx:258`) | Matches OMPhKYQD3lw @ 6:56 |
| Source chips on insights | `components/Insights.jsx:13`, each chip opens the deal, email, meeting or signal | Matches UMiPGZ15ALg @ 0:56 |
| Visible work trace | Thinking, Spawning, Scaffolding, Working, then "Show work" collapsed (`pages/AgentChat.jsx:543`, `:566`) | Paced, not real reasoning |
| Stage gate names missing fields | `missing(o)` (`pages/Opportunities.jsx:34`) blocks forward moves | Matches 896ksTtIX20 @ 5:57 |
| Test run before go-live | Test Run card plus Save and start (`pages/Agents.jsx:629`) | Matches yRh52t8_a0E @ 0:51 |
| Governance at org level | Admin: Access per object and field, write rules by role, kill switch, audit log with Undo (`src/admin.js`) | Deeper than anything Rox showed |
| Honest labels | "not following the prompt", "Seed reply.", "Booking is simulated." | Rox does this less |
| Teammate roster with live state | Faces with status dot, worst state wins (`pages/Agents.jsx`) | Rox uses segment names and dots (bBZ1bg7xifw @ 0:46) |

## 2. Trust layer: built 18 Oct 2026 (Proposed)

| # | What shipped | Where | Limits |
|---|---|---|---|
| 1 | Confidence on every CRM update: High (a quote), Medium (inferred from a meeting note), Low (nothing backs it), with the reason. Review lists low first | `jobs.js confidenceOf`, `components/Outputs.jsx Confidence`, `pages/Review.jsx` | A level from evidence, not a model score. Drafts carry no confidence yet |
| 2 | Review header: "Prepared by teammates" and "Approved by you" bars, today | `pages/Review.jsx TodayBars` | 1 unit = 1 email or 1 CRM update. This browser only |
| 3 | Blast-radius confirm before Move stage, Assign owner, bulk job Delete and sequence Activate: counts, skips with reasons, where the write goes | `components/ui.jsx BlastConfirm`, `pages/Opportunities.jsx`, `pages/Agents.jsx`, `pages/Workspace.jsx` | Pause and Resume stay 1 click: they are reversible |
| 4 | "N / limit sent today" on every approval card and the Sequences header. Approve is blocked when a batch is over what is left. New inbox daily limit in Settings > Sending | `components/Sending.jsx sendCap`, `components/OutboundRun.jsx ApprovalCard` | No limit set: the count shows with no cap. Repeat seed caps the inbox at 50 (Demo) |
| 5 | "Worked for N s" on Show work | `pages/AgentChat.jsx ShowWork` | The prototype's pace, not a model's time |
| 6 | "Raya can make mistakes. Check the sources before you approve." under every chat composer | `data.js FALLIBLE` | Not on Home, which keeps its trust line |

The original gap list follows for the record.

1. **No confidence score anywhere.** 0 matches for "confidence" in `src/`.
   Rox: per-answer "Confidence: 95%" beside the Approved toggle (82KLSJ1IlEQ @ 2:14).
   Add to: Review CRM updates and draft cards. Sort low confidence first.
2. **No "done by AI" vs "approved" split in progress.** Review shows a count to approve, not 2 bars.
   Rox: "18/18 Answered" and "0/18 Approved" (82KLSJ1IlEQ @ 2:14).
   Add to: the Review header and run cards.
3. **No blast-radius line before bulk actions.** 0 matches for "This will add/send/update".
   The bulk stage move only reports skips afterwards (`pages/Opportunities.jsx:422`, `:426`).
   Rox: "This will add 18204 accounts to the filter" with Back and Confirm (mKk4glxynss @ 1:28).
4. **The send cap is buried in Settings.** The daily limit per mailbox lives in Settings > Sending only (`components/Sending.jsx:29`).
   Rox: "0 / 250 sent today" on the sequences home and next to Run (vkhdyzBliWk @ 10.2s, 6qDqpVk16uQ @ 0:20).
   Add to: the sequence header, the Review batch card and the teammate card.
5. **No elapsed time on finished work.** "Show work" lists stages but not duration.
   Rox: "Thought for 36s" (UMiPGZ15ALg @ 0:56).
6. **No fallibility line.** The trust line covers approvals, not accuracy.
   Rox: "Rox Command can make mistakes" in the composer footer (UMiPGZ15ALg @ 0:36).

## 3. Missing: research grid (Add column)

Add column exists (`pages/Records.jsx:115`), with a question box and starter chips. It stops there.

7. **No typed output.** Every answer is free text. Rox offers Number, True/False/Inconclusive, Text, Tag (8TYKB1Qw76o @ 2:43).
   Without a type, filtering on "Yes" lets a disguised no through (8TYKB1Qw76o @ 4:44).
8. **No preview on 5 rows.** The column fills every row at once. Rox: "Generate Preview", Regenerate, Save Column (8TYKB1Qw76o @ 2:54).
9. **No per-cell work state.** `components/DataTable.jsx` has no cell state. Rox: Queuing, Browsing, Analyzing per cell (8TYKB1Qw76o @ 3:19).
10. **No source per cell.** Rox: every AI cell has a chip that opens the cited report section (8TYKB1Qw76o @ 3:48).
11. **No "View prompt" on the column header.** Rox: View Prompt and Track Changes in the column menu (ygHKdlfqsdg @ 2:17).

## 4. Missing: deal review

12. **No AI verdict next to the CRM stage.** 0 matches for "Real position".
    Rox: a "Stage" column beside an AI "Real Position" column, and a chart of engagement against CRM stage (QcB8AyMTFzg @ 18.2s, 20.4s).
    This is the clearest "why Raya" screen for a revenue leader. The data already exists: `raya.risks` on each deal.
13. **Risks are not triage items.** The board shows the first risk title (`pages/Opportunities.jsx:135`).
    Rox: editable severity, Open, delete, Show Resolved, and hover from the list (896ksTtIX20 @ 6:36, 6:38).
14. **No approval phases with named reviewers.** Write rules gate by role (`src/admin.js`). There is no multi-step deal approval.
    Rox: phases, required count, named approvers, approval log (OMPhKYQD3lw @ 3:18, 4:59).
15. **The buying committee is a list, not a chart.** Raya has a list with stance (`pages/Records.jsx`, Buying committee card).
    Rox: a tree coloured green for engaged and grey for never spoken, with a provenance line per node (mUIc275qbC4 @ 9.0s, 24.0s).
    What it shows: a single-threaded deal at a glance.

## 5. Missing: closing the loop

16. **Next actions were generic.** Correction (18 Oct 2026): insight answers already ended in follow-up chips (`components/Insights.jsx Follow`). They were the same questions every time; now the first is a draft for the answer's top deal (section 9).
    Rox: 2 to 3 "Suggested actions" after every answer. A click sends the next prompt (UMiPGZ15ALg @ 1:00, q0NCMsJlOo4 @ 3:31).
17. **The brief does not deep-link into a scoped chat.** Slack and email delivery is a setting only, and the send is simulated (`pages/Brief.jsx:57`).
    Rox: each digest line opens an account-scoped chat with the question filled in (q0NCMsJlOo4 @ 2:58, 3:09).
18. **There is no calendar trigger that actually fires, and no stop gate.** Triggers are stored, never fired (`docs/rox-platform-tour-gap.md` row 9). There is no "stop if" step.
    Rox: "Before/after a meeting" then "Stop if false" (lzdEAqML-u8 @ 0:06).
19. **There is no failed-run view.** No failed state in `pages/Agents.jsx`.
    Rox: the failed step in red, later steps dimmed, Autofix in the header (7-J8iw8O0wE @ 0:46).
20. **AI changes to a job are not staged.** No New/Modified badges, no Revert.
    Rox: badges, change count, Discard, Revert, Save (yRh52t8_a0E @ 1:47).

## 6. Missing: whole surfaces

| # | Surface | Rox evidence | Raya today |
|---|---|---|---|
| 21 | Files: 1 home for generated decks and docs, reusable as @mentions | cdA0ywcHCrA @ 26.0s, 32.4s | Vault holds memory. @mentions insert text only (README Known gaps) |
| 22 | Export and publish: PDF, PPTX, a shareable report | QcB8AyMTFzg @ 16.3s, cdA0ywcHCrA @ 30.1s | Not found |
| 23 | Plays: shared by a leader, edit lock, expiry, adoption funnel | GefvL2XtDEI @ 2:12, 3:42 | Explore templates only |
| 24 | RFP and security questionnaire autofill | 82KLSJ1IlEQ | Teammate copy only, no flow |
| 25 | Record-level privacy: private by default, "why can this person see this" | SECfT2o7ixY @ 0:37, 0:59 | Object and field access only |
| 26 | Mobile: 5 bottom tabs, 4-fact rows, accordions | _rO6_8N9gQ8 @ 0:35 | 900px breakpoint, no bottom tabs |
| 27 | Voice rundown from the calendar | OMx3hSFOSyU @ 0:03 | Not built |
| 28 | Signal tuning by topic chips, with cadence per signal | qDAnsbXKNvI @ 3:21, OMPhKYQD3lw @ 2:20 | Not found |

## 7. Suggested order

1. Trust layer, items 1 to 6. These are copy and small components on Review, run cards and the composer.
2. Research grid, items 7 to 11. Add column is the most Rox-like surface Raya already has.
3. AI verdict vs CRM stage, item 12. It is the leader-facing proof screen.
4. Next actions and deep links, items 16 and 17. They turn the brief into a daily habit.
5. Then the whole surfaces, in order of the ICP: Files and Export first, Mobile and Voice last.

Open question for Mothi: Raya's earned autopilot (5 clean approvals) is stricter than Rox's. Keep it as a differentiator, or let a user flip a step to auto on day 1 with a confirm?

## 8. Sequences, from vkhdyzBliWk: built 18 Oct 2026 (Proposed)

Source: Rox sequence setup video, re-cut at 104 distinct frames and read in full in the main session. Corrections in `../rox-research/video-study/notes/vkhdyzBliWk.md` section 7.
Code: `pages/Sequences.jsx` (routes `#/sequences`, `#/sequences/new`, `#/sequences/<id>?tab=overview|tuning|people`), store actions `seqUpdate` and `enrollUpdate`.

| Rox (time) | Raya |
|---|---|
| Campaigns overview: totals, "Meetings on autopilot", "0 / 250 sent today", All / Personal / Shared (10.2s) | Totals row, "Replies on autopilot" card, sent today vs your limit, All / Mine / Shared with me |
| Get started: contact search, account search, CSV (16.1s) | Add people: search people, pick accounts, CSV labelled [coming soon] |
| Pick an option: build, clone, one-click quickstart, add first step (20.7s) | Build your own, Copy a sequence, One-click quickstart, Or add your first step |
| Generating (11 of 25 done) while you tune (24.1s) | "Writing drafts (k of n done)", paced at 300 ms a draft. Step 1 drafts land in Review as 1 batch |
| "25, 2 need attention" in Total (22.3s) | "N need you" inside the Enrolled tile |
| Step cards, Manual / Automatic Send, Paused, "3 days" steppers (22.3s) | Same, with Auto-send toggle per step and day steppers |
| Agent Tuning: rule chips that fill a template, research columns, documents, language (26.7s to 39.8s) | Tuning: 3 starter chips, account research picker (Add column questions), documents picker (Docs), language |
| Handle replies, skip draft step, time between replies, scheduling, meeting link source (29.9s to 49.6s) | Replies (optional): draft and send, send on their own (Mothi: "Match Rox"), wait time, instructions, ask before booking, meeting link |
| Contact drawer: Content / Contact / Account, suggested status, Confirmed (41.1s to 45.0s) | People tab drawer: Email / Person / Account, seed reply, "Suggested status: Interested" with Confirm |
| Activate All Steps: activate individual steps, Updating (58.7s to 61.4s) | Run: "Turn on automatic steps", Choose steps one by one, Updating, then Pause automatic steps |

Not built: the 500-contact select cap (Raya's lists are small), contact search across a provider (no search provider), Tasks / Outbox / Reports tabs, a real calendar booking from a reply.
Open item for Mothi: Home says "Nothing sends or writes without your approval." A sequence with replies set to send on their own, or with automatic steps running, breaks that line for its owner. The copy is unchanged until you decide.

## 9. Built 18 Oct 2026, round 2 (Proposed)

| Item | What shipped | Where | Source video | Limits |
|---|---|---|---|---|
| 12 | "Raya's read" next to the CRM stage: Should be (a stage move a buyer stated), Stalled (14 days quiet), At risk, Not ready to move, Matches CRM. Column, "Raya disagrees" filter, line on the deal record with its evidence | `pages/Opportunities.jsx rayaRead` | QcB8AyMTFzg @ 21.8s ("S1 in CRM, should be S2") | Rule-based from Raya's own evidence. No model, no engagement score |
| new | Check who joins before enrolling: ready, already in a sequence, no email, unverified with "Include them anyway" | `pages/Sequences.jsx AddPeople`, `outbound.js planEnroll opts` | LkZVpDM0QhQ @ 0:26.8 | Raya cannot find missing emails (no enrichment provider) |
| new | Settings > Sending: wait between emails, unsubscribe footer with {unsubscribe}, shown on approval cards | `components/Sending.jsx` | LkZVpDM0QhQ @ 1:31 | Sending is simulated |
| 16 | Suggested next: a draft for the answer's top account first, then follow-ups | `components/Insights.jsx Follow` | UMiPGZ15ALg @ 1:00 | Insight answers only |
| 7 to 11 | Research columns: answer type per question (Text, Yes/No/Unsure, Number, Tag), "Try on 5 rows" preview, Researching and Queued per cell, a source on every answer, the question as the header tooltip | `pages/Records.jsx` | 8TYKB1Qw76o @ 2:43 to 3:48, ygHKdlfqsdg @ 1:42 to 2:17 | Answers come from sample data. Yes/No answers with no source say "Inferred from ICP fit score" |

## 10. Built 18 Oct 2026, round 3 (Proposed)

| Item | What shipped | Where | Source video |
|---|---|---|---|
| 13 | Board cards: hover or focus the risk line for "Risks (N)", each with its reason and source count. No severity: Raya's risks carry none | `pages/Opportunities.jsx RiskPeek` | OMPhKYQD3lw @ 5:55 |
| 7 | Accounts: filter on a research column's typed answer (value for Yes/No and Tag, at least N for Number, contains for Text) | `pages/Records.jsx` | 8TYKB1Qw76o @ 5:17 |
| new | Approval cards: "Send test to me" (simulated) | `components/OutboundRun.jsx` | LkZVpDM0QhQ @ 1:13 |
| 17 | Morning brief: every deal has Ask, which opens a chat scoped to its account | `pages/Brief.jsx DealLink` | q0NCMsJlOo4 @ 3:09 |
| new | People: a count chip when a person is in 2 or more sequences | `pages/Records.jsx PeopleTable` | 6qDqpVk16uQ @ 0:21.5 |
| 5 | Home chat answers: "Worked for 1 s" (the prototype's fixed pace) | `components/Shell.jsx Thread` | UMiPGZ15ALg @ 0:56 |

Still open: 14 (approval phases), 15 (org chart tree), 18 (calendar trigger that fires), 19 to 20 (failed run view, staged AI diff in the builder), 21 to 28 (Files, export, Plays, RFP, record privacy, mobile, voice, signal tuning).

## 11. Built 18 Oct 2026, rounds 4 and 5 (Proposed)

Closes most of "Still open" above. Per-video status: `docs/rox-video-coverage.md` (25 Covered, 7 Partial).

| Item | What shipped | Where |
|---|---|---|
| 14 | Approval phases per stage, Approvals tab and log; a Review stage move goes to its approvers | `approvals.js`, `components/Outputs.jsx` |
| 15 | Org chart tree, engaged colour, single-threaded warning | `components/OrgChart.jsx` |
| 18 | Before-meeting trigger fires on the seed calendar; upsell brief | `components/Workflow.jsx`, `components/UpsellBrief.jsx` |
| 19 to 20 | Workflow builder: failed run, Autofix, staged New and Modified changes | `components/Workflow.jsx` |
| 21 to 27 | Files, Publish and PDF, Plays and Signal plays, RFP autofill, record privacy and access trace, voice rundown | `pages/Files.jsx`, `Plays.jsx`, `SignalPlays.jsx`, `Autofill.jsx`, `access.js`, `Rundown.jsx` |
| new | Hand off to another assistant, live call screen, mailbox groups, send-time hold for unverified email | `AssistantHandoff.jsx`, `CallScreen.jsx`, `Sending.jsx`, `deliverability.js` |
| new | Composer: Teammate or Ask only mode (Ask only declines anything that drafts, sends or runs), dictation through the browser | `components/ui.jsx Composer` |

Still open: privacy filter on Meetings, a settings screen for approval rules, 28 (mobile), signal tuning. Workflow engine: backend team (Conductor).

## 12. Simplified 18 Oct 2026 (Mothi's call)

- RFP autofill is no longer a page. Ask Raya in chat ("answer this security questionnaire"). The reply card shows progress, the confidence mix and Review answers. The review table is unchanged at `/autofill/<id>`: per-answer confidence, sources, approval. Store: `assist` in `store.jsx`; card: `components/RfpCard.jsx`.
- Files, Knowledge and Memory are 1 page: Knowledge base (`#/knowledge`, was Vault), tabs Docs, Memory, Made by Raya. Memory's kinds are chips, not a 2nd tab row. Profile lives only in Settings. `#/vault`, `#/files` and `#/autofill` redirect. Same header, width and lead slot on every tab, so the tab bar does not move. A questionnaire is a file from the moment Raya starts it.
- Sidebar: 11 work items down to 9.
- Dropdowns: 1 shared `Select` (`components/ui.jsx`) replaces all 52 native selects. It opens the app's own menu with a tick on the pick. Filter chip rows became dropdowns: Memory Show and From, Made by Raya Type and Sort, Plays View as. Section tabs (account, sequence, person) stay tabs.
- 1 dark sidebar (the icon rail is gone). Top: workspace menu. Nav starts with "+ New". Foot: Settings, What's new, Help, a 1-line plan and credits row, profile. Invite your team lives in Settings only. Memory lives in Settings > Memory only; Knowledge base keeps Docs and Made by Raya.
- Plays vs Sequences (Mothi's call, 19 Oct 2026): Sequences are the 1 outreach object. Signal plays became a sequence's Start when tab (same trigger, conditions, qualify and sample run, Enroll fixed to that sequence; `components/SeqTrigger.jsx`). Describe the goal now also suggests who to target (`data/plays.js suggest`). Plays show only on the Team plan; elsewhere `#/plays` opens Sequences.
