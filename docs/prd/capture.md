# Capture

Source: "Raya Capture: Product Requirements and Decisions". Scope: connecting mailboxes, calendars and tools; first and ongoing read; filtering; matching to companies, people and deals; holding what cannot be matched; suggestions from captured text; file import; read-only sync from the old CRM; disconnect. Out: record pages (Records), approvals drawer (Trust), scoring and drafting after capture (agents), Plugins catalogue (Workspace), Events as an object.

## Purpose

One pipeline that reads every place a buyer shows up, drops what Raya must not keep, matches the rest to the right company, person and deal, and puts it on the timeline. Field changes it spots come back as suggestions. Capture reads; it never sends and never changes a field without approval.

## Users and jobs

| User | Jobs |
|---|---|
| Reps | Connect own mailbox, calendar, notetaker, LinkedIn; snap booth cards; approve suggestions |
| Admins | Connect team tools (Zoom, support, billing, docs, old CRM), install website tag, sign form webhook, run imports |

## Functional requirements

Connect and sync
1. Connect Gmail and Google Calendar in one sign-in; Outlook; any IMAP mailbox; notetakers (Zoom, Granola, Circleback); LinkedIn (via provider, key per workspace); website tag; signed form webhook; support, billing, docs (Notion, Linear, Stripe); old CRM (HubSpot, Salesforce, Clarify).
2. First read: mail 90 days newest first with live counts (read, skipped, companies, people, deals); LinkedIn 30 days; old CRM full read staged as import batches; website rebuilds an identified visitor's last 30 days.
3. Ongoing: Gmail push or every 5 min; Outlook and IMAP 5; LinkedIn 10; notetakers, support, old CRM 15; Notion and Linear 30. Cursor moves only after success. Show "Synced N min ago" and the last error in words.
4. Gmail and Google Calendar share one sign-in and stop together; same for Outlook. Another mailbox keeps reading.
5. Mailbox visibility can be metadata only (teammates see subject, people, time, not body).

Filter and match
6. Do-not-track domains (workspace or personal list): dropped whole, not stored, counted or logged. Machine mail skipped by rules then a small classifier; only message id and rule kept.
7. Company by email domain; free mail never creates a company. Person by the mailbox rule (default: only people who wrote back; also on outreach, always, off). Deal only when the company has exactly 1 open deal; otherwise link what exists and hold for a person.
8. Meeting notes are matched to the calendar meeting (20-minute window) and never create records; new records only from approved suggestions.

Review
9. Field changes found in text become suggestions with the quote. Booth leads wait as proposed. Form leads wait as new.

Channels
10. Booth: a card or badge photo in chat or Telegram becomes a proposed lead with the photo beside it; unsure fields flagged, never guessed; confirm in 1 tap. Card photo states: uploaded, read, unreadable, proposed, expired.
11. LinkedIn: chats onto the right timeline; group chats skipped; accepted-invite lines not stored; never create a person from a bare name.
12. Website: consent required by default; Global Privacy Control and Do Not Track honoured; no IP stored; identify only with a signed token from the team's server; daily visit summary per known person; pricing, demo or contact visits raise a signal; page views deleted after 395 days.
13. Forms: signed post only (bad signatures rejected and logged); becomes a lead scored on fit and intent and routed. Form lead states: new, qualified, accepted, dismissed.
14. Support, billing, docs: on the company timeline; internal support notes left out.

Import and old CRM
15. Import CSV, TSV, Excel (JSON, vCard, pasted rows on a branch) up to 50 MB, 100,000 rows, 500 columns. Map columns from a 20-row sample, stage mapping, duplicates update or skip, defaults; dry run first; same code for dry run and commit; undo as one batch. Job states: uploaded, mapped, dry run, committing, committed, undone (an undone job cannot be committed again). Admin only.
16. Old CRM sync every 15 minutes, read only, never writes back; a person's newer edit wins; "Undo last sync". Old CRM ids matched before domain, email or name so a rename keeps the link.

Lifecycle end
17. Needs reconnect: reading stops for that sign-in only; records stay; Reconnect prompt and notification.
18. Disconnect: stop at once, revoke token, keep what was read ("Disconnected. What Raya already read stays."). Backend can wipe to stubs; the app does not offer delete yet.
19. Deleted records sit in Trash 30 days.

Not built: WhatsApp capture with consent, offline field quick capture (photo plus 3 questions), call logging from telephony, typed activities (Demo Done, Pricing Sent), voice notes at the booth.

## States and variants

| Screen or component | States |
|---|---|
| Mailbox or tool connection | not connected, connecting, reading (first sync with live counts), connected, synced N ago, needs reconnect, disconnected, error in words, provider key missing (LinkedIn), switched off for workspace |
| First sync progress | counts ticking, paused (rate limit, ours), done summary, nothing found |
| Timeline item | email, meeting, call (planned), note, visit summary, LinkedIn, support, billing, knowledge page, AI change; metadata only (body hidden); held (unmatched) |
| Held items queue | empty, items waiting with suggested match, linked, dismissed |
| Booth capture | photo sent, reading, read with flagged fields, unreadable (retake), proposed lead, approved, rejected, expired photo |
| Form lead | new, qualified, accepted, dismissed, bad signature (admin log) |
| Website tag setup | not installed, installed waiting for first hit, receiving, consent mode required or implied, identify secret rotated |
| Import | upload, unsupported type, too big, mapping (20-row sample, suggested mapping), stage mapping, duplicates rule, dry run running, dry run result (created, updated, unchanged, failed, skipped with reasons), committing progress, committed, undo, undone |
| Old CRM sync | connected, syncing, last synced, conflict kept person's edit, undo last sync |
| Disconnect dialog | keep (only option today), keep or delete (planned), teammate who left (open question) |

## Navigation and entry points

Plugins page (Connectors in the prototype); setup chat steps; Import page; Events page for booth leads; chat or Telegram for card photos; Settings for do-not-track, create-person rule, visibility, website tag, form webhook; record timelines; approvals drawer for suggestions and proposed leads.

## Edge cases

Explicit: lookalike domains and subsidiaries mis-match; late notes miss the 20-minute window; back-to-back calls; disconnect promise (keep only); connectors not on by default in a demo; unreviewed piles make the CRM look empty; photo retention period unset.

Inferred (ours)
- A contact moves company (new domain): two people or one?
- Same import file run twice: dry run should show "unchanged".
- Old CRM deletes a record Raya already enriched.
- Website visitor identified later: backfill 30 days, show on timeline with the original dates.
- Mailbox owner removed from workspace: metadata-only items they owned.

## Agent hand-offs

Capture feeds every agent: meeting notes to Meeting Coordinator; form leads to Inbound Responder; booth leads to Inbound Responder event follow-up; visits to List Builder and Outbound Prospector signals; replies mark draft goals met for all drafting agents; billing and support to Renewals Manager health.

## Data and events

Connections: Mailbox connection, Tool connection (connector service id only), Sync state (error codes only), LinkedIn account and identity, IMAP settings, Site key, Do-not-track domain. Raw and matching: Activity (stored once per workspace, kind and provider id), Activity link, Source quote, Suggestion, Skipped message (id and rule only), Card photo, Booth lead, Web visitor and page view, Form lead, Knowledge page and customer request. Import: Import job, Import row result, Old CRM link, Field history. Redis holds live progress counts and the event queue.

## Decisions recorded in the PRD

Raya is the record (21 Oct); old CRM read only; person's newer edit wins; AI writes are suggestions (22 Oct); cheap filters first; default person rule "wrote back"; free mail never makes a company; deal link only with exactly 1 open deal; notes never create records; read notetakers, no call recording (30 Nov); booth via chat or Telegram, no separate app (21 Nov); website consent and no IP; metadata-only visibility; import dry run and batch undo; disconnect keeps data. Not doing: record calls, booth app, write back, group LinkedIn chats, name anonymous visitors, full multichannel inbox; later: voice notes, 3 booth questions.

## Open questions, gaps, contradictions

(PRD) Offer delete on disconnect and who decides for a teammate who left; next channel (WhatsApp, calls, offline booth form); "wrote back" default for enterprise; 90-day first read; metadata only default for enterprise; card photo retention; should old CRM sync ever write back.

(ours)
- Capture's own catalogue calls it the Connectors page while Workspace renamed it Plugins on 4 Dec.
- Time to first suggestion target "within 1 hour" has no UI (a first-sync completion state that sets expectations).
- Held items: the PRD says "held for a person" but names no screen. Needs a review queue design.
- Call logging is UI only (simulated call screen) and may be mistaken for real telephony in demos.

## In the prototype today

| Area | Files |
|---|---|
| Connect | `src/connect.js`, `src/components/ConnectSheet.jsx`, `src/pages/Workspace.jsx` (Connectors) |
| Sync | `src/sync.js`, `src/components/Sync.jsx` (SyncDriver, SyncToast), `src/crmSync.js` |
| Found in email | `src/components/FoundInEmail.jsx`, `src/inbox.js` |
| Import | `src/pages/Import.jsx`, `src/contactImport.js`, `src/uploads.js`, `src/features/focused-wave/import-draft.js` |
| Booth and events | `src/pages/Events.jsx`, `src/data/events.js` (sourced suggestions) |
| Do not track, visibility | `src/setup.js`, `src/pages/CrmSettings.jsx`, `src/data/crmSettings.js` |
| Calls | `src/components/CallScreen.jsx` (simulated) |

Missing: website tag setup screens, held-items review, card photo flagged-field UI (verify in Events), disconnect delete option.

## Design-system prerequisites

- Connection status row with live counters (animated numbers, reduced-motion plain), "Synced N ago" relative time, error-in-words line.
- Import stepper (upload, map, dry run, commit) with a mapping table and a row-result table; batch Undo.
- Photo capture card: image beside fields, per-field confidence and flagged state.
- Timeline item variants per activity kind with metadata-only redaction treatment.
- Disconnect confirm dialog (USER-RULES §11, §22).
- Character states: `writing` during first sync, `notification` when a new item lands, `confused` on an unreadable photo.
