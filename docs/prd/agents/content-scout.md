# Content Scout

Source: "Raya Content Scout". Shared lifecycle and approval rules: [../agents-and-automations.md](../agents-and-automations.md), [../trust.md](../trust.md). Status: a persona and a demo chat only; no backend code on any branch.

## Purpose

Finds buyers where they already talk. Learns the founder's voice, drafts posts from the best moments in customer calls, watches Reddit and X for people asking for help on approved topics, drafts replies, and saves people who fit to a list with the thread. Every post and reply waits for approval. Not a scheduler, social inbox or auto-poster.

## Users and jobs

Founders, marketing leads, DevRel. Needs a LinkedIn, X or Reddit connection, approved topics and subreddits, call transcripts.

## Functional requirements

1. Learn the founder's voice from past posts (reuse the email voice profile).
2. Pull call moments from transcripts; check each for consent and confidential details before drafting; drop with reason if it fails.
3. Draft posts citing the past posts it learned from and the call moment.
4. Scan approved subreddits and X topics daily; draft helpful replies to threads worth answering.
5. Approve each post or reply; post from the person's own account (send path not built).
6. Save people who fit the ICP to a list with the thread; hand to List Builder.
7. Templates (none runnable): Founder Brand Manager (Mon 9:00), Content Marketer (Fri 14:00), Reddit Buyer Scout (daily 9:00), X Buyer Scout (daily 9:00). 5 credits per record.

## States and variants

| Surface | States |
|---|---|
| Content Scout chat | headline, posts worth answering, people saved; preview label (must say preview) |
| Post draft | found moment, consent check passed or dropped (reason), drafted, approved, posted with link, rejected |
| Thread find | quote and author, reply drafted, approved, posted, person saved |
| Topics setup | empty, approved list |

## Navigation and entry points

Agent chat, Notifications (post and reply approvals), Lists.

## Edge cases

- Reddit and X limit automated reading and replies (terms check needed).
- A wrong public post in the founder's voice cannot be taken back.
- (ours) Call moment from a customer whose deal is lost or confidential.

## Agent hand-offs

People who fit to List Builder, then Outbound Prospector or LinkedIn Rep.

## Data and events

Voice profile (reuse), Meeting note and transcript, Post draft (planned), Thread find (planned), Topic and subreddit list (planned), shared Agent, Job, Run, Draft (new channel through the same gate), Suggestion.

## Decisions recorded in the PRD

Every post waits for approval; posts come from real calls; consent first; find buyers not reach. Not doing: auto-posting, scraping without a connection, quoting customers without a check; later: content calendar, comment replies, other networks.

## Open questions, gaps, contradictions

(PRD) Build in v1 or after sales agents; LinkedIn posts or Reddit and X first; who approves posts; record customer consent before using a call moment.

(ours) No rival evidence and no design partner demand; Draft object has no post channel yet; overlaps LinkedIn Rep on LinkedIn.

## In the prototype today

Character preset `rohan` (role in `src/teammates.js` reads "Call Coach", job "Content and social listening": role label mismatch); no scout screens.

## Design-system prerequisites

Post draft card (platform icon, text, cited call moment, consent check tag); thread find row; "Preview" badge for unbuilt agents; character states `curious` (listening), `writing` (drafting).
