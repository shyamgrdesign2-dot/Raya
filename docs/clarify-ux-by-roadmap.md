# Clarify UX, mapped to the Raya roadmap

25 Oct 2026. Draft. Source roadmap: "Raya competitive research" sheet, Roadmap tab (41 features).
Clarify evidence: `sales-enablement/6-code-and-prototypes/clarify-clone/capture/notes.md` (35 live screens, 25 Oct) and the 4 clarify.ai posters.

Rule for every module: copy Clarify's layout and interaction. Keep Raya's design system (DM Sans, palette tokens, 32px controls, no inline CSS) and Raya's approval model. Clarify agents go live without approval. Raya never copies that.

## Modules, in build order

| # | Module | Roadmap rows | Clarify screen to copy | Raya today | Change |
|---|---|---|---|---|---|
| M1 | Ask Raya beside every page | 16 | Chat panel between sidebar and page (`30-new-chat`, Remember poster) | Chat is full page only (`Workspace.jsx` Home, Chat). Open record is not sent as context | Chat opens as a 400px panel next to any page. The open record shows as a chip in the composer and goes with the ask. Result cards open the object on the right and read "Viewing" |
| M2 | Your day | 13, 22 | Home `12-home`, Lead Finder poster | Today is sectioned rows plus a Tasks tab. Brief is not in nav | Today becomes: date, "Your day", 1-line greeting with counts, composer, then Meetings (Record switch per meeting), Tasks (priority, due date red when late, "See all N overdue"), Closing this month. Add task from the card |
| M3 | Core CRM records | 17, 18, 20, 21 | Lists `22`, `27`, record `23-24`, Add Deal `26`, list pill and favorites in sidebar | Strong already. Views are lost on reload and not in the sidebar | Saved views persist, star a view to pin it under Favorites in the sidebar with its emoji. List header shows a view pill with its count. Activity shows Raya's own actions ("Raya enriched Acme") next to field changes |
| M4 | Event follow-up, Find to Reach | 1, 2, 7, 8, 11 | Find and Reach posters, Lead Finder `19`, campaign editor `35` | Templates and a generic skill table. No event record, no shortlist | Event becomes a record. Ask "find people we met near Dubai and invite them" in chat: chat on the left, ranked shortlist on the right (score chips High, Medium, Low), then a 3-step invite with Edit and Preview per recipient. Every send waits for approval |
| M5 | Day-1 setup as a chat | 27 | Onboarding `02-10` | Welcome is a 3-step form over the blurred app | Rep asks 1 question at a time with numbered options. Proposes a workspace ("4 objects, 3 lists") with Approve, Request changes, Use a starter template, and a side panel of fields. Agents are offered switched off |
| M6 | Signals, capture, connectors | 3, 24, 31 | Signals `21`, sync card in sidebar, Connectors `17` | No signal page. Sync card only on Home. Connectors live in Agents marketplace | Signals page with 1 card per signal type and example rows. Sync progress card in the sidebar foot while capture runs. Connectors page split Team and Personal, with Connected and Waitlist badges |

Done before this plan: Notifications row with count in the sidebar (25 Oct), after Clarify's sidebar.

## Status

| Module | State | Where |
|---|---|---|
| M1 | Built 25 Oct | `components/SideChat.jsx`, `styles/side-chat.css`. Context sent via `send(..., { context })` in `store.jsx` |
| M2 | Built 25 Oct | `pages/Today.jsx` (replaced `UpNext` in `pages/Crm.jsx`), `styles/your-day.css`. Closing card uses 30 days, not Clarify's calendar month, so the old Deals at risk list stays in view |
| M3 | Built 25 Oct | Views persist in `state.crmViews` and open by `?view=` (`pages/Crm.jsx` RecordIndex). Star pins a view: `state.favViews`, sidebar `FavViews` in `components/Shell.jsx`. Activity already showed Raya's own changes, so no change there |
| M4 | Full lifecycle 25 Oct | `data/events.js`, `pages/Events.jsx`, `styles/events.css`. Tabs: Overview (3 stages, next step), Who to invite, Invites, Booth leads (import, columns saved per scanner in `state.scannerMaps`, match to person or account), Follow-ups (ranked shortlist, drafts from the booth note, call queue 2 days after no reply, log call), Results (funnel, pipeline at matched accounts, cost per meeting). New, edit and delete event (`state.events`). Chat answers invite and follow-up asks. Badge-scanned follow-ups pass the send check (`deliverability.js` `verifiedBy: 'badge'`); typed CSV rows stay held until verified. Demo: Austin booth leads |
| M5 | Built 25 Oct | `pages/Welcome.jsx` rewritten as a chat, same answers and finish. Teammates offered off. `styles/welcome.css` rewritten |
| M6 | Built 25 Oct | `pages/Signals.jsx` (#/signals, seed signals by kind), `SideSync` in the sidebar foot, Connected split Team and Personal in `pages/Workspace.jsx` Connectors |

Test changes made with this plan, so a reviewer can check them: `tests/system.test.mjs` allows the `.nav-count` badge in the collapsed sidebar, skips floating (absolute or fixed) elements in the full-width check, and exempts Today from it like Home. `tests/flows*.test.mjs` open approvals from `.nav-notify` as well as the bell.

## Not copied

- Agents switched on by default in onboarding, and agents that act without approval.
- Silent inbox import at sign-up. Raya asks first and says what it reads.
- Phone number in sign-up.
- Section labels in the sidebar (Tools, Objects). Removed from Raya on 22 Oct.

## Rows with no Clarify counterpart

4 Warm Intros, 5 Event Import, 6 Match and Merge, 9 Call Queue, 10 Channel by Region, 12 Event ROI, 14 Renewal Alerts, 15 Right-Time Revive, 19 Custom Objects, 23 Roles, 25 Approval Inbox (Raya leads), 26 Change History (Raya leads), 28 One-Click Switch, 29 Cycle Time, 30 Enrichment, 32-41 LeadSquared rows. These keep their own design.

## Honesty ledger

- Clarify screens were captured on an empty trial workspace. A filled deal board, a real recording, the agent builder after "Use template" and campaign settings were not seen. Where a module needs them, the build follows the posters and is tagged Proposed.
- Everything stays prototype on demo data. Nothing syncs or sends.

## Events: roadmap rows checked in the browser (26 Oct)

| Row | Feature | What was clicked | Seen |
|---|---|---|---|
| 1 | Event Records | New event "Founders Night New York", then Delete | Region set to Northeast from the city; 3 people near it; deleted with Undo toast |
| 2 | Event Invite List | Chicago, Who to invite, Pick all High, Draft 3, Send | 6 ranked, 3 High; 3 drafts in Approvals; approving 1 marked it Sent |
| 5 | Event Import | Chicago, Booth leads, sample Popl export | Columns mapped (Badge ID skipped); "Columns for Popl are saved from last time" on the next import |
| 6 | Match and Merge | Same import, Match step | Priya and Elena "In Raya", 3 New; a repeat email is skipped |
| 7 | Booth Shortlist | Austin, Follow-ups | 7 leads ranked; Kai High with "Open deal: Quarry Labs, Starter" |
| 8 | Follow-up Drafts | Pick the best 2, Draft, Preview, Send, approve | Draft built from the booth note; Popl-scanned email sent on approval |
| 9 | Call Queue | Austin call queue | "Call now" 2 days after no reply; Log call, Replied moved Rachel on |
| 11 | Outreach Tracking | State column, Events list | Not contacted, Waiting for approval, Follow-up sent, Replied, Meeting booked |
| 12 | Event ROI | Austin, Results | $45,000 pipeline (Quarry Labs), 2 meetings, $4,500 per meeting |

| 4 | Warm Intros | Chicago, Who to invite | "Who knows them": a past or upcoming meeting, email history, or the deal owner ("Alex Morgan owns Acme Corp, Platform expansion") |
| 10 | Channel by Region | Chicago follow-ups with Marco (US) and Omar (Dubai) | Marco: Email at 9:00 CT; Omar: WhatsApp expected, not connected, so he went to the call queue |
| 12 | Event ROI, window | Austin Results; Quarry deal set Closed Won for the check, then restored | Window 13 Oct 2026 to 11 Jan 2027; Won tile showed $45,000 (1) and pipeline dropped to $0 |
| 15 | Right-Time Revive | Signals, Acme Corp, Draft revive | Draft to Ron Blankfield in Approvals; row shows Revive waiting |

| 3 | Signal Feed | Signals, Connect PredictLeads (recommended, docs/signal-provider-comparison.md) and Crunchbase, both simulated | Header "Live from Crunchbase, last checked 1 min ago"; 2 Crunchbase signals joined the cards, each marked with its source; G2 adds a Buyer intent card |

Decision left for Mothi: which provider to buy for row 3 (cost unknown), and whether it covers DevOps hires and leader moves. The connection is simulated like every connector in the prototype. WhatsApp sending is roadmap row 40 (Later); until then WhatsApp leads go to the call queue.
