# LinkedIn Rep

Source: "Raya LinkedIn Rep". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md).

## Purpose

Runs LinkedIn outreach like a careful rep: reaches only people who fit and says why, drafts a short note, sends at a person's pace from each person's own account after approval, sorts every reply, and keeps every thread on the buyer's record. LinkedIn steps never run on autopilot.

## Users and jobs

SDRs, AEs and founders who sell on LinkedIn. Needs a LinkedIn connection per person (via Unipile), a target persona (titles, company size, signal) and a weekly invite cap.

## Functional requirements

1. Find people matching the persona (planned job).
2. Draft an invite note of 200 characters or less naming the fit (300 in an intern prototype; unsettled).
3. Each send approved in the app, up to the team's weekly cap.
4. Pacing under an account lock: at least 20 seconds since the last send, at most 80 messages and 20 new chats in 24 hours; over a limit it waits, never drops.
5. Sent once from the owner's account; the chat becomes the thread; a LinkedIn activity lands on the timeline.
6. Maybe sent: on a timeout Raya looks for the message later; still not found, it asks the person to "Check LinkedIn"; approving again sends once.
7. After an accept, draft 1 follow-up for approval.
8. Sort replies: interested, not now, not a fit; interested goes to the owner with thread and fit reason (planned).
9. Today drafts come only from Ask Raya: the person's own words are stored as the source; text inside an inbound message can never ask for outreach.
10. Connection invites are not in the send code yet (messages and new chats only).
11. Templates (none runnable): Persona Outreach, Follow-ups, Reply Handler, Social Seller, Lead Researcher, Visitor SDR. 5 credits per record.

## States and variants

| Surface | States |
|---|---|
| LinkedIn draft | waiting, held (no LinkedIn on file and no chat, AI paused), approved waiting for slot (shows next slot time, ours), sent, maybe sent (Check LinkedIn), replied, rejected; fit reason (target, not shown today) |
| Account | connected, needs reconnect, revoked, daily limit reached (ours: show counts), restricted by LinkedIn (ours) |
| Reply | interested, not now, not a fit, unsorted |
| Agent profile | LinkedIn limits and the team's weekly cap |

## Navigation and entry points

Notifications "Needs you", person timeline, agent profile, chat.

## Edge cases

- LinkedIn may restrict an account even under Raya limits.
- Vendor outage stops the channel.
- (ours) Two teammates target the same person.
- (ours) Weekly cap reached mid-batch: remaining approved items wait with a visible reason.

## Agent hand-offs

From Content Scout and List Builder (people who fit); interested replies to the owner; email follow-up belongs to Outbound Prospector.

## Data and events

LinkedIn account (status, create-person rule on reply, visibility, last sync, last send), LinkedIn identity, Send log (message or new chat, outcome: sent, unknown, refused, checked), LinkedIn activity (accepted-invite lines not stored), Persona and weekly cap (planned), shared Draft, Suggestion.

## Decisions recorded in the PRD

Unipile through each person's own account, no browser extension (3 Dec review); pace like a person; never autopilot; never send twice; only the person can ask for outreach; 200-character note. Not doing: extension, autopilot, storing accept events; later: InMail, profile visits, page-visitor outreach, weekly cap screen.

## Open questions, gaps, contradictions

(PRD) Must invites carry a note; default weekly invite cap; move the intern prototype onto the Unipile path; first persona signal (hiring, funding, new role).

(ours)
- LinkedIn Rep has no character preset or teammate entry in the prototype (`src/features/agent-characters/presets.ts`, `src/teammates.js`) though it is 1 of the 11 agents.
- Journey starts with an invite that the send code cannot do.
- 0 of 6 templates run; only the send path is built.

## In the prototype today

No dedicated agent. LinkedIn appears in capture and channels data (`src/data.js`, `src/channels.js`), `src/components/Cadence.jsx`, `src/components/JourneySequence.jsx`, `src/pages/Outbound.jsx`.

## Design-system prerequisites

New character preset and teammate entry (colour, expression set, role "LinkedIn outreach"); pacing slot indicator ("Sends at 10:42"); daily and weekly cap meters; Check LinkedIn warning state; reply sort tags; character states `writing`, `sleeping` (waiting for slot), `alert` (maybe sent).
