# Demo Engineer

Source: "Raya Demo Engineer". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md).

## Purpose

Wins the technical side of a deal: plans each demo, tracks competitors and objections in calls, turns them into counters from past wins, and answers RFP and security questions from the team's own docs with a source on every answer. Persona: the engineer who gives plain answers and links the proof. Mostly a design on demo data today. Not a live call assistant, deck builder, or source of unsourced answers.

## Users and jobs

Sales engineers, AEs who run their own demos, product marketing (battlecards), teams answering RFPs and security questionnaires.

## Functional requirements

1. RFP from chat: "answer this questionnaire for the Acme deal"; the file is saved to the Library and linked to the deal.
2. RFP card states: Answering (progress), Needs your review (counts answered and approved), Completed, Sent.
3. Answers page: every question and answer, High, Medium or Low confidence, numbered source chips with doc and page; mark each Approved (or edit first).
4. Questions with no source are left blank and routed to a named person (default deal owner; open).
5. Answers only from Library items marked usable by Raya, never the open web, never a doc the asker cannot open.
6. File goes to the buyer only as an approved draft; finished file stays in the Library with versions.
7. Call prep (skill, live): attendees, last touches, open questions, risks from meeting, deal, contacts and 90 days of history.
8. Demo plan before every demo with no one asking: story, workflow order, questions, proof, objection handling, fallback (target).
9. Competitor and objection finding from call notes with call and time; counters from past wins; battlecards updated by proposal (target).
10. Weekly customer themes with counts and quotes; customer researcher after meetings (target).
11. Templates (0 of 5 runnable): Solutions Engineer (before demos, mapped weekdays 7:30), Competitor Mention and Objections (Fri 17:00), Competitive Intel Analyst (Fri 16:00), Weekly Customer Themes (Fri 15:00), Customer Researcher (daily 18:00). 5 credits per run.

## States and variants

| Surface | States |
|---|---|
| RFP card | uploading, answering (progress), needs your review (answered, approved counts, confidence mix), completed, sent, parse failed (ours), unsupported format (ours) |
| Answer row | High, Medium, Low; sources chips; approved; edited; blank and routed (named person); restricted source hidden |
| Demo plan (planned) | not yet, ready before demo, stale (meeting moved) |
| Battlecard (planned) | competitor, objection with call and time, counter, proposed update |

## Navigation and entry points

Chat (RFP card is the reply), Answers page, meeting page prep section, Library, deal page.

## Edge cases

- First RFPs will have many blanks while the Library fills.
- Stale docs: answers need a Library owner and review date (rule TBD).
- (ours) Routed question owner never answers: due date and reminder.
- (ours) Same question across RFPs: reuse approved answers (open).

## Agent hand-offs

Receives technical questions from Deal Manager; unsourced questions to the deal owner; decks go to Apps; prep overlap with Meeting Coordinator.

## Data and events

Deal and contacts, Activity, Quote, Meeting brief, Library item and version, RFP (planned: questions, answers, confidence, sources, approver), Battlecard, Demo plan, Customer theme (planned).

## Decisions recorded in the PRD

Source on every answer or a person; RFP as a chat job (18 Oct); confidence per answer; call prep is a skill not a job; objections with call and time and counters (3 Dec); no live call help; no decks here. Not doing: live coaching, open-web answers, auto-send, decks, guessing.

## Open questions, gaps, contradictions

(PRD) First RFP formats (spreadsheet, Word, portal); default named person; reuse approved answers; battlecards in Library or own page; first notetakers.

(ours) RFP screens look finished on seed data while nothing runs; Selling lists RFP answers under its scope too, so ownership is split; no export spec.

## In the prototype today

Character preset `meera`; `src/components/RfpCard.jsx`, `src/knowledge.js`, `src/handoff.js`, `src/chatLife.js`, `src/features/knowledge/index.jsx`.

## Design-system prerequisites

RFP card with progress and counts; answer table with confidence tags and numbered source chips; routed-to-person tag with avatar; battlecard layout; character states `focused` (answering), `confused` (no source), `proud` (completed).
