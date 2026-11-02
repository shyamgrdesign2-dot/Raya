# Sequences, CRM sync, Reports, API and SSO

Date: 19 Oct 2026. Status: Proposed. Prototype only: no backend, no mailbox, no CRM, no API server, no identity provider.

Built to close gaps from `../research/unify-capability-gap.md`: multi-step sequences with reply detection, two-way CRM sync, pipeline attribution, rep analytics, and the public API, MCP server and SSO.

## 1. Multi-step sequences and replies

Files: `src/cadence.js` (rules), `src/components/Cadence.jsx` (UI), hooks in `store.jsx` (`cadenceTick`, `cadenceClock`, `cadenceTask`, `draftApprove`, `draftSkip`, `outboundApprove`).

- Approving an enroll batch now creates 1 Enrollment per person sent step 1. Before, it only raised a count.
- Each later step is due on enrolment day plus (step day minus 1).
- Automatic email with automatic steps on: sends (simulated) unless the send check holds it.
- Manual email: a draft waits in Review (origin `step`). Approve or Skip moves the person on.
- Call and LinkedIn: a task under Due now on the sequence. Done or Skip moves the person on. Raya does not send on LinkedIn.
- Replies: read on every tick. Text is classified by keyword rules into Interested, Not now, Out of office, Referral, Unsubscribe or Needs a read.
- A reply stops the sequence for that person and withdraws a waiting step draft. Out of office pauses until the date in the reply, then resumes.
- Unsubscribe adds the address to `state.cadence.suppress`. The send check refuses it from then on.
- Seed replies come from a fixed list keyed by person. About half of people reply.
- Prototype only: "Move the clock 1 day" on a sequence. It moves the Raya clock (`state.cadence.offset`) so later steps show.
- Ticks run on load and every 60 seconds while signed in.
- Seeded enrolments from before this build have no log. They show but are not walked.

Checked in the browser, 19 Oct: Ines Duarte enrolled in New CRO welcome. Step 1 approved, then out of office detected, paused to 25 Oct. Resumed, LinkedIn task done, step 3 sent automatically, status Finished.

## 2. Two-way CRM sync

Files: `src/crmSync.js`, Settings > Workspace settings > CRM sync (`pages/Platform.jsx`).

- Works for the CRM in use. Salesforce and HubSpot get their own object names. HubSpot shows its default deal stages mapped to Raya stages.
- Into Raya: Sync now pulls the next round of changes "made in the CRM". They are Demo data built from the open deals in state.
- Each change lands on the deal with an activity line. It is not a Raya edit, so it never goes back out.
- Out of Raya: the Salesforce admin audit log, or approved CRM updates for other CRMs while write-back is on.
- Conflicts: a CRM change to a field with a pending Raya update. Rule: Ask me (default), CRM wins, or Raya's update waits. Admins set it.
- Matching: accounts by website domain, people by email. Raya never merges. It lists likely duplicates.
- Polling interval shown as 15 minutes: Proposed, `<TBD: source>`.

Checked in the browser, 19 Oct: 1st sync applied 2 changes and raised 1 conflict on Northstar Bio's close date. "Keep Salesforce's value" set the date, withdrew Raya's update and wrote nothing to the audit log.

## 3. Attribution and rep activity

Files: `src/attribution.js`, `pages/Reports.jsx` (`#/reports`, in the sidebar), "Started by" on every deal.

- Credit rule, first touch on the account: signal play email, then sequence email, then buyer signal, then the CRM's LeadSource.
- "Before the deal opened" applies only when the deal has an opened date. Seed deals have none, so the deal says the earliest touch was used.
- "Started by Raya" counts only signal play and sequence emails. A buyer signal alone is counted apart as "Signal before the deal".
- Rep table: emails, replies, meetings, calls from records in this browser. Deals and pipeline from the CRM.
- Other reps show 0 activity because the prototype only logs this user. The page says so.

## 4 and 5. API, MCP and SSO: removed

Built on 19 Oct 2026, then removed the same day by Mothi for the beta scope. Nothing in the app reads or shows them now. Rebuild from scratch when the API server exists.

## 6. Email validation with mailguard

Files: `src/mailguard.js`, `src/deliverability.js`, `src/components/EmailCheck.jsx` (Settings > Sending), proxy in `vite.config.js`.

- mailguard (github.com/mothivenkatesh/mailguard, v0.3.0 at commit ae4ab9b) runs locally from `../mailguard-service/.venv` on port 8017. Raya reaches it at `/mailguard`.
- Install note: the PyPI package named `mailguard` is a different project. Install from GitHub: `uv pip install "mailguard[api] @ git+https://github.com/mothivenkatesh/mailguard@main"`.
- Raya checks every address on a pending draft or an active sequence in 1 bulk call, without the SMTP probe or catch-all check. Results are kept 24 hours.
- Send check order: no address, unsubscribed, then mailguard's verdict, then the verified flag on file.
- Undeliverable is held. Risky with a typo suggestion is held. Other risky addresses send. Unknown falls back to the flag.
- mailguard not running: Settings says so, shows the start command, and the old flag check applies. Nothing breaks.

Checked in the browser, 19 Oct: 4 seed addresses came back deliverable, 85. Test drafts to `jane@gmial.com` (typo), `test@mailinator.com` (disposable, 15) and an invalid address (0) were held. Approve on the disposable one kept it pending with the reason in a toast.

## What a live build needs

| Piece | Needs |
|---|---|
| Sequences | A scheduler (the Temporal engine), Gmail and Outlook send, an inbox watcher for replies, a model or classifier for reply labels |
| CRM sync | Salesforce and HubSpot APIs, change data capture or polling, field-level conflict store |
| Attribution | Opportunity CreatedDate and OpportunityHistory, touch log on the server |
| Email validation | mailguard as a service next to the API, SMTP probe only from a warmed IP if ever turned on |

Backend work belongs to the backend engineer. This doc is the UI contract.
