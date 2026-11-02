# Meeting prep brief and customer health

> **Partly removed 19 Oct 2026 (Mothi).** The meeting pages (and their Brief, Live and Review tabs) are gone. Customer health stays, as the Customers tab of Accounts.

Date: 19 Oct 2026. Status: Proposed. Prototype only: sample records, no model calls, nothing sends.

Built to close build-order items 3 and 5 in `../../research/competitor-capability-gaps.md`. Items 4 (sequences) and 7 (MCP) are in `sequences-sync-reports-platform.md`. Salesforce, HubSpot and Fathom exist outside this prototype (Mothi, 19 Oct 2026). SOC 2 is out of scope.

## 1. Meeting prep brief

Files: `src/prep.js` (rules), `src/components/MeetingPrep.jsx` (the Brief tab on `#/meetings/<id>`). Both removed 19 Oct 2026 as unused code: `#/meetings` already redirected to Home. Recover them from ../backups/raya-app-before-prune-2026-10-19.tgz if this comes back.

Before: every meeting showed the same Acme text. Now each brief is built from that meeting's own records:

| Section | Comes from |
|---|---|
| Attendees | Contact title, deal contact role, stance |
| Deal | The account's open opportunity: stage, amount, close date. Customers add renewal date, seats active, escalations |
| Your ask | The deal's next step, else the first open question |
| Last conversation | Newest email, call or meeting on the deal before this meeting, else the latest recorded call |
| What they said | Quotes from recorded calls on the account |
| Objections and risks | Call objections, competitors named on calls, open deal risks with their evidence |
| Questions to settle | Record gaps: no Economic Buyer or Decision Maker role, blank next step, close date inside 30 days at an early stage, an attendee who changed roles, a customer champion who moved |
| Still open | Open tasks on the deal, and action items from earlier meetings on the account |
| Buyer signals | Signals on the account |

Every line shows its source chip: the CRM's name, the call recorder's name (or "Sample call" when none is connected), the meeting or the signal. A section with nothing on record is left out, never filled in.

Checked in the browser, 19 Oct: Acme, Limon, Helix and Brightline each show a different brief. Acme lists Ron and Priya with roles, the security pack task as overdue, and the SSO objection from the pricing call. Brightline shows 41 of 60 seats, down from 52, and asks who owns the renewal budget now.

Still a gap: the Live and Review tabs use 1 demo transcript for every meeting. A live build reads Fathom transcripts there.

## 2. Customers: Isha's health and renewal plays

Files: `src/health.js` (score and play), `src/pages/Customers.jsx` (`#/customers`, in the sidebar after Opportunities), `src/styles/health.css`.

Score out of 100 from 5 parts. Weights are Proposed, `<TBD: source>`:

| Part | Points | Rule |
|---|---|---|
| Seats in use | 40 | Active seats this month over seats bought |
| Usage trend | 20 | This month over last month, capped at 1 |
| Champion | 20 | In place 20. Changed roles 10. Left or none 0 |
| Support | 10 | 10 minus 5 per open escalation |
| Onboarding | 10 | Milestones done over 5 |

Bands, Proposed: Healthy 75 and up, Watch 50 to 74, At risk under 50.

Play: a champion who left means "find the new champion" and no email. A healthy customer renewing inside 120 days gets a renewal email. A healthy customer outside that window gets no play. Otherwise the part that lost the most points picks the play: budget owner, usage review, escalations or onboarding.

"Send for approval" puts Isha's email in Review as a pending draft (origin `health`). Review labels it "Email, from customer health". Approving it runs the normal send check. The row then reads In Review or Sent.

Sample scores on 19 Oct: Corvid 45 at risk (champion left, 2 escalations), Brightline 68 watch (usage down 52 to 41, champion changed roles), Sable 78 healthy, Ridgeview 99 healthy.

Usage reads from the connected product-data app's name when 1 is connected. The prototype still reads sample usage either way.

## What a live build needs

| Piece | Needs |
|---|---|
| Brief | CRM read (deals, roles, tasks), Fathom transcripts and summaries per account, a morning job that builds briefs 24 hours ahead |
| Health | Product usage from the warehouse or analytics app, support cases from the helpdesk, contracts from the CRM, a daily scoring job |
| Plays | Send from the user's mailbox after approval, through the same Review queue |

Backend work belongs to the backend engineer. This doc is the UI contract.
