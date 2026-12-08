# Trust

Source: "Raya Trust: Product Requirements and Decisions". Scope: Approvals, Grounded drafts, Safe sending, Qualification from evidence, Field autonomy, History undo and audit, Admin controls, Security, Credits and limits. Out: when agent work runs and per-agent autopilot (Agents and Automations), plans and checkout copy (Billing), records and fields (Records).

Seam: agents propose; the approval gate here is the only code that applies a change or sends.

## Purpose

Let a sales leader switch AI on without trusting the model: every change and send waits for a yes, every draft is grounded in a real source, every change can be undone, every run has a known price. Raya claims no SOC 2, ISO 27001 or GDPR certification.

## Users and jobs

| User | Jobs |
|---|---|
| Rep (Member) | Approve own items daily, edit drafts, undo AI changes |
| Manager | Approve for their team |
| Admin | Roles, field autonomy, caps, kill switch, Telegram toggle, API keys, audit export, approve anything |
| Security reviewer (buyer side) | Read the controls |

## Functional requirements

Approvals
1. Every draft, send and field change waits in one place: the bell opens the approvals drawer. No separate review page; Activity is the record of decisions.
2. Approve, edit and approve, reject. Approve all for a record. Keep mine on a conflict. Undo after approve.
3. Field change card shows current value, suggested value, the buyer's quote with speaker and time, who proposed and when.
4. One pending change per field; a newer proposal supersedes the older one.
5. Conflict: if a person edited the field after the agent read it, show "You changed this to X"; newer person edit wins.
6. An inferred value over a person's value needs "Approve anyway" and never runs on Auto.
7. Record creates and deletes are never auto-applied and never part of Approve all.
8. A delete must cite the person's own chat message, never an email or web page.
9. Rejected items can be brought back from Activity.
10. Approvals only in the app; Slack, API and MCP get a link; Telegram only if an Admin turns it on.
11. Keyboard: A approves, R rejects in the live drawer (missing).

Grounded drafts
12. Every quote must exist in the stored source text; lines without a source are cut; an unknown link or address drops the draft.

Safe sending
13. Hold drafts to unsubscribed, bounced or unverified addresses, or with no email on file, or while Raya is paused. Holds checked at draft time and again at send.
14. Each email sends exactly once (send key; a stuck send is checked against Sent mail before retry). Failed sends can be retried.
15. Logged as "sent by you, drafted by Raya".
16. LinkedIn pacing: 20 seconds apart, at most 20 new chats and 80 messages a day per account.
17. No open or click tracking in v1. Mailbox limits, warm-up and a 7-day send limit are planned.

Qualification from evidence
18. Fill each MEDDPICC row from emails and calls with the buyer's quote. Row states: Backed, Needs you, Disagrees, Not heard yet. When sources disagree, show both; Raya never picks a side.

Field autonomy
19. Each field Off, Suggest or Auto (default Suggest; Raya's own health score and band start at Auto).
20. Auto unlocks after 10 decisions with 90% approved unedited; Raya offers, a person turns it on. Only people's decisions count.
21. Auto applies to Raya-owned fields; Salesforce writes still need approval.
22. A new field is filled from 90 days of mail and meetings as suggestions (planned). Drop back from Auto to Suggest after edits or undos (planned).

History, undo, audit
23. Every field keeps from, to, when, source quote, actor (person, AI on Auto, AI approved, import, undo). Restore in one click.
24. Undo is refused if the field changed after the AI change, with a reason. Undo writes a new row; nothing is deleted. Undo of a create sends the record to Trash; undo of a delete brings it back.
25. People's own edits use Restore from history, not Undo.
26. History and audit are append-only; audit exports as CSV.

Admin controls and security
27. Roles Admin, Manager, Member. Members approve own records, Managers their team, Admins all.
28. Kill switch: one Admin switch pauses all AI writes and sends; paused work waits and resumes; banner names who pulled it; checked at dispatch, apply and send.
29. API keys read and suggest, never approve.
30. Row-level walls per workspace; per-workspace encryption; emails hidden in logs.

Credits and limits
31. Every run shows its cost first. Credits reserved before a run, settled after, unused released. 1 credit is proposed at 1 US cent of model cost.
32. Monthly cap stops spend; warning at 80% (missing); a run that would pass the cap does not start; "Cap reached, resets on the 1st".
33. Top-ups grant credits once per payment event (no payment provider connected yet).

## States and variants

| Screen or component | States |
|---|---|
| Bell | no items, N waiting, new arrival pulse, AI paused indicator (ours) |
| Approvals drawer | empty ("all caught up"), loading, grouped by record, filtered by kind, partial load error, keyboard focus row (J/K, A, R) |
| Field change item | pending, conflict ("You changed this to X"), inferred over person value (Approve anyway), superseded (hidden), expired (record deleted or duplicate), approved (Generated by label), edited and approved (marked edited), rejected (restorable), undone, undo refused (reason) |
| Create or delete item | pending, duplicate found at approval (expired), cannot be in Approve all |
| Email draft item | waiting, held (reason: no email, unsubscribed, unverified, bounced, Raya paused; planned: frequency cap), saved (Not now), approved and sending, held at send, sent, failed (retry), rejected, replied, meeting booked |
| LinkedIn draft item | waiting, held (no LinkedIn on file), approved waiting for its pacing slot, sent, maybe sent ("Check LinkedIn"), replied |
| MEDDPICC row | Backed, Needs you, Disagrees (both sources shown), Not heard yet |
| Field autonomy setting | Off, Suggest, Auto, Auto offered (count shown), locked (creates, deletes, inferred overrides), dropped back (planned) |
| Field history panel | list, restore, undo line, import batch line, AI label, empty |
| Kill switch | off, on (banner with who and when), resuming |
| Credits | estimate card, reserved, settled, cap at 80% warning, cap reached, no payment method, top-up success |
| Audit log | list, filters, export CSV in progress, done |

## Navigation and entry points

Bell in the top bar opens the drawer; record pages show pending suggestions inline; Activity shows decisions; Settings: roles, field autonomy, kill switch, API keys, Telegram toggle, credits and caps, audit export; links from Slack and Telegram deep-link into the drawer item.

## Edge cases

Explicit: unsubscribe arrives between draft and send; send crash and retry; field edited after agent read; record deleted with pending suggestions; duplicate appears before create approval; agents may only retire their own older pending change (database refuses others).

Inferred (ours)
- Approver loses access to the record (removed, restricted) while an item is open.
- Approve all over a mix of fields where one becomes a conflict mid-batch: partial success state.
- Kill switch pulled while a send is in flight: show which sends completed.
- Undo of a change that triggered a downstream run (for example a stage move that fired a job).
- Cap reached mid run group: some records done, rest waiting.
- Approval fatigue: queue of hundreds; needs batching, sorting by risk and an "oldest waiting" indicator.

## Agent hand-offs

All agents write into this gate. Draft and suggestion items must name the proposing agent (provenance pill) and the run. Chat apps receive links, not approve buttons (Telegram exception).

## Data and events

Objects: Approval request (record, field, current and suggested value, version read, quote, direct or inferred, confidence, reason, origin: capture, skill, automation, chat, API; run; kind: field change, create, delete; needs Approve anyway; status; decided by), Source quote, Draft (state machine in the database, send key, result), Send guard (suppression list, address checks, pacing), Field definition and autonomy, Autonomy stats (derived), Field history, Audit event (actor, action, target, channel), Roles and permissions, Workspace controls, Credit ledger (reserve, settle, release, grant, adjust), Encryption key, Qualification row status (planned). Live reservations counted in Redis; ledger in Postgres.

## Decisions recorded in the PRD

One gate enforced by the database; approve in the app; newer edit wins; weaker guesses need Approve anyway; deletes cite the person's own message; no review page, a bell and drawer (22 Oct); verify quotes against stored text; hold twice; exactly once; LinkedIn pacing; no tracking pixels; autonomy earned per field; Auto only on Raya fields; append-only history; kill switch; API keys read and suggest; reserve then settle credits. Not doing: approvals-off switch, approving from Slack, API or another AI tool, Auto for first emails, LinkedIn or deletes, editing history, claiming certifications, tracking.

## Open questions, gaps, contradictions

(PRD) Rejects or undos that drop Auto back to Suggest; daily send cap per mailbox; kill switch stop latency; SOC 2 timing; a judge model to pre-clear low-risk Raya-field changes; payment provider.

(ours)
- Naming of the approval surface differs across PRDs: bell and drawer (Trust), Notifications "Needs you" (agent PRDs), Review cards (Outbound), Approvals (platform), Inbox (prototype). One name and one IA is needed.
- Draft sources are stored but not shown on live drafts (flagged in 6 agent PRDs). This is the largest trust gap on screen.
- No Undo on Send (no send delay window) though agents promise "Undo" broadly.
- Learning loop (reject reasons, edits) has no UI spec: where a person types a reject reason.
- Approval fatigue has a pilot kill rule (approvals unread 3+ days, Chief of Staff PRD) but no UI for aging items.
- Credits: chat never asks about credits (21 Nov) while skills, research and Apps show a cost card. Define the rule per surface.

## In the prototype today

| Area | Files |
|---|---|
| Drawer, bell, Activity | `src/components/ReviewTable.jsx` (ApprovalsDrawer, NotificationsBell, ActivityPage, Approve all), `src/pages/Review.jsx` (Inbox), `src/features/activity/decision-activity.jsx` |
| Approval items | `src/components/ApprovalCard.jsx`, `src/components/Suggestion.jsx` (StageGateHost, Keep mine), `src/approvals.js`, `src/suggest.js`, `src/components/Outputs.jsx` |
| Grounding and why | `src/components/Grounding.jsx`, `src/components/DraftWhy.jsx`, `src/components/Reasoning.jsx`, `src/reason.js` |
| Safe sending | `src/mailguard.js`, `src/deliverability.js`, `src/safety.js`, `src/components/EmailCheck.jsx`, `src/components/Sending.jsx` |
| MEDDPICC | `src/qualify.js`, `src/data/qualify.js`, `src/components/Qualify.jsx` |
| Field autonomy and history | `src/components/CrmField.jsx`, `src/attribution.js`, `src/pages/CrmSettings.jsx` |
| Admin, kill switch, access | `src/pages/Admin.jsx` (AdminBanner), `src/admin.js`, `src/access.js`, `src/components/RecordAccess.jsx` |
| Credits and billing | `src/billing.js`, `src/pages/Billing.jsx` |
| Specs | `docs/frontend-foundation/components/c8-agentic.md` (ApprovalItem, ChangeRow, AiValue, batch bar) |

Missing: A and R keys in the drawer (verify), 80% warning, Disagrees row state with both sources, Auto drop-back, superseded indicator.

## Design-system prerequisites

- Inbox approval row (c8 §2) with kind variants: field change, create, delete, email, LinkedIn, sequence add, booking, post (planned).
- ChangeRow table with current, proposed, source columns (USER-RULES §39); conflict variant; "Approve anyway" warning tone.
- Hold reason tag set (one tag per reason, warning tone) and a held banner on draft detail.
- Inline citation marker and hover card (USER-RULES §45); source chip with quote, speaker, time.
- Provenance pill: Updated by, Generated by, Suggested by, Scored by, Added by, with agent face.
- Undo button with countdown ring (c1 §11); toast with Undo (c4 §7); "Undo refused" toast with reason.
- Batch approve bar (c8 §11) excluding creates and deletes.
- Autonomy dial (Off, Suggest, Auto) with the offer state in AI tone and a count to unlock.
- Kill switch shell banner (USER-RULES §27) naming who and when.
- Cost card and cap meter (80% warning, cap reached).
- Character states: `alert` for a pending approval, `happy` on approve, `content` after "all caught up", `sleeping` while the kill switch is on.
