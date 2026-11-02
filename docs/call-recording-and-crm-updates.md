# Call recording, analysis and CRM updates with approval

> **Removed 19 Oct 2026 (Mothi).** The Recordings page (`#/calls`), call analysis and `src/recordings.js` are gone. Old links land on Home. Kept for the record of decisions. Call-recording connectors and the jobs that read recordings stay.

Date: 19 Oct 2026. Status: Proposed. Prototype only: sample recordings, rule-based analysis, no model calls, nothing written to a CRM.

Why now: Fathom and Google Meet recording connectors exist outside this prototype (Mothi, 19 Oct 2026). Salesforce and HubSpot too. So "call in, analysis out, CRM update approved" is buildable end to end.

## Files

- `src/recordings.js`: 4 sample recordings and `analyzeCall`.
- `src/pages/Calls.jsx`: `#/calls` (list) and `#/calls/<id>` (analysis). In the sidebar after Customers.
- `store.jsx` action `reviewAdd`: puts 1 CRM update from a call into `state.reviewItems`.
- `model.js` `reviewSource`: a call update names its speaker and "{call}, {recorder} at {mm:ss}".
- `data.js`: Google Meet added to the Call recording connectors, after Fathom.
- `pages/Workspace.jsx`: a recorded meeting uses its own transcript, and its Review tab opens the call analysis.

## Recordings (Demo seed)

| Call | Recorder | Deal | CRM update it supports |
|---|---|---|---|
| Acme Corp, Pricing call | Fathom | Platform expansion | Close date plus 14 days. Priya: legal adds about 2 weeks |
| Northstar Bio, Discovery recap | Fathom | Pilot | Maya as Economic Buyer. "The budget is mine, so I sign." |
| Brightline Health, QBR | Google Meet | Renewal + upsell | Stage to Negotiation. Ines asks for the paperwork with 20 seats |
| Corvid Health, Check-in | Google Meet | None open | None. Shows the churn risk: champion leaving, competitor cheaper |

Transcripts agree with the seed's call notes, deals and meetings. Each shows "Sample" until its recorder is connected.

## Analysis (rules, no model)

- Talk share by words per speaker.
- Your questions: lines you said that end in a question mark.
- Longest stretch: longest run of 1 speaker, in words, shown as seconds at 150 words a minute (`<TBD: source>` for the rate).
- Next step agreed: yes when any line is tagged next.
- Moments by tag: pains, asks, objections, competitors, budget and authority, timeline, risks, next steps, buying signals. Each with speaker and timestamp.
- CRM updates: only for lines that support a stage, close date or contact role change on an open deal, and only when the deal does not already have that value.

No targets or benchmarks are shown for talk share or questions. None are sourced.

## CRM updates with approval

1. On a call, each update shows the change, the current value and the quote with its timestamp.
2. "Send to Review" (or "Send all to Review") adds it to Review's CRM updates. 1 per call line, so it is never added twice.
3. In Review it is a normal update card: High confidence (a quote), source "{call}, {recorder} at {mm:ss}", Edit, Skip, Approve.
4. Approve runs the existing gates: stage requirements, stage approval phases, admin Access and Write rules, kill switch, write-back setting.
5. The deal changes and logs the change with its source.

Checked in the browser, 19 Oct: Acme close date sent to Review, approved, deal moved from 5 Nov to 19 Nov, activity reads "Source: meeting Acme Corp, Pricing call, Fathom at 04:10". The admin rule kept it in Raya: "Not written to Salesforce: your admin keeps Opportunity read-only."

## Limits

- Only stage, close date and contact role. Next step, amount and custom fields need new field types across Review, admin rules and sync. Not done.
- The live call tab for unrecorded meetings still uses the demo script.
- Speaker names come from the transcript. A live build maps them to contacts by email from the calendar invite.

## What a live build needs

| Piece | Needs |
|---|---|
| Import | Fathom API (recordings, transcripts, summaries). Google Meet recordings and transcripts from Drive, via the Workspace connection |
| Matching | Call to meeting by calendar event, to account by attendee email domain, to deal by open deal on that account |
| Analysis | A model for moments and proposed updates, with the quote and timestamp kept as evidence. Rules here are the contract for the output shape |
| Write | The same Review queue and admin gates, then Salesforce or HubSpot write as the integration user |

Backend work belongs to the backend engineer. This doc is the UI contract.
