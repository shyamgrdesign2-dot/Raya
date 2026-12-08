# Workspace

Source: "Raya Workspace PRD 2026-12-07". Scope: Plugins (was Connectors until 4 Dec), Slack, Telegram and iMessage, Library, Multiplayer, Setup in 1 chat, members, roles and invites, planned Raya MCP. Out: Apps, kill switch and API keys (Trust, Admin controls), credits, what agents do.

## Purpose

The shared space a sales team and its agents work in. It brings the team's tools in once (Plugins), sets up the CRM from one chat, lets reps work Raya from the chat app they already use, holds the files agents may answer from (Library) and shows who is working where (Multiplayer). Workspace never sends to buyers by itself.

## Users and jobs

| User | Jobs |
|---|---|
| Admin | Create and name the workspace, run setup, connect team plugins, invite and remove members, change roles, switch Multiplayer and public links, approve team memory |
| Manager, Member | Connect own mail and calendar, link a chat app, upload and mark Library files, work alongside agents on records |
| Outside AI tool (planned) | Read Raya and propose changes through Raya MCP; changes land in Approvals |

## Functional requirements

Plugins
1. One page lists every plugin, grouped by job: customers, meetings, prospecting, support, billing, workspace, email.
2. Each tile shows a state: live, waitlist or soon. Only live tiles can start a connect.
3. Team plugins are connected by Admins only; personal plugins (mail, calendar) by each person. Connect works from the page or from chat.
4. One live team connection per plugin; one personal connection per person per plugin.
5. Connection states: connecting, connected, syncing ("Synced 5 min ago"), needs reconnect (sync stops, audited), disconnected.
6. Disconnect keeps already synced data (target, untested).
7. Tiles with nothing behind them (Smartlead, Mailmodo, Gupshup, BusinessOnBot, WhatsApp) must be hidden or marked Soon (PRD next step).

Chat apps
8. Link Slack or Telegram with a 1-time code valid 10 minutes; iMessage the same, ignoring a phone after 5 wrong codes in an hour.
9. One live link per chat account and per person. Same memory and agents as the app.
10. Chat apps read and suggest; they never approve, send or undo. Exception: Telegram may approve when an Admin turns it on. iMessage never approves.
11. Nudges: iMessage capped at 6 an hour and stops after 100 unanswered. An unlinked number hears "link in Raya" at most once a day.

Library
12. Files are uploaded, synced (Notion today) or made by Raya (a pointer to the agent output, no copy).
13. Each save creates a version. Status: draft, approved, sent, archived. Access: private, team, admins. "Raya can use" on or off.
14. A file not marked usable is never used in an agent answer.
15. Share links expire after 7 days, 30 days, a set date or never; revocable; the link stays copyable by the owner.
16. A CSV becomes a list.
17. Library home: Folders (companies), Made by Raya, Uploaded, Synced, Apps; 3 newest each; filter chips; companies as folders above files.

Multiplayer
18. Show who is on a page or record; agents fill cells live, greyed until approved.
19. @mention teammates (team threads only today; any record is planned).
20. One Admin switch. Off means nothing about location is stored and the room is empty.
21. Presence never reveals a restricted company to a Member.

Setup in 1 chat
22. Required on a person's first entry, never shown again once done (even from a stale tab).
23. 4 target steps: connect Google, link a chat app, describe how the team sells, bring data in. Step completion is read from facts, not ticked by hand.
24. Raya proposes fields (and later pipeline and agents) with the words each came from. Nothing is built until an Admin keeps them and presses Build it.
25. Data in: CSV or old CRM export, showing rows in, rows skipped and why.
26. Undo of a build clears values but keeps field definitions; no role can delete a field definition.

Members, roles, invites
27. Invite by email with role (Admin, Manager, Member); secret link, hashed, single use, 7 days (proposed).
28. Accept through the link; expired or revoked links show "This invite is not valid".
29. Role change takes effect at once. The last Admin cannot be demoted.
30. Remove is soft: access stops on the next request or chat message; owned records stay; re-invite restores the same membership.
31. Every change is audited.

Raya MCP (planned)
32. Claude or ChatGPT read Raya and propose changes that land in Raya's approvals. Needs a security review first.

## States and variants

| Screen or component | States to design |
|---|---|
| Plugin tile | live not connected, waitlist, soon, connecting (provider window open), reading (first sync with counts), connected, synced N ago, needs reconnect, disconnected, error code in words, admin only (member sees "Ask an admin"), provider key missing for workspace (LinkedIn, iMessage) |
| Plugin page | empty workspace (nothing connected), partial (some connected), filtered by group, search no results |
| Chat link flow | code shown with countdown (10 min), code expired, wrong code, too many attempts (iMessage), linked (bot says hello), unlinked, link revoked because member removed |
| Library home | empty (first upload prompt), loading, per section empty (no synced, no Made by Raya), populated, filter chips active, company folder view |
| Library row or detail | draft, approved, sent, archived; private, team, admins; Raya can use on or off; version count; shared link active, expiring, expired, revoked; upload in progress, failed, unreadable file |
| Multiplayer | presence avatars (1, many, overflow), agent cursor filling a cell (greyed pending), Multiplayer off (no presence UI at all), restricted record (presence hidden) |
| Setup chat | step N of 4, step done from facts, skipped step, Google reading with progress, chat app linked, business answer with proposed fields (each with source words), Build it pending, built, undo build, import result (in, skipped, reasons), resumed after reload, never shown again |
| Members list | active, pending invite, expired invite, revoked, removed (former member), last Admin locked, role change confirm |
| Invite landing | valid, expired or revoked, already a member, signed in as another email (ours) |

## Navigation and entry points

- Sign in with Google (password exists) creates the person; workspace creation follows.
- Setup chat opens on first entry for every new person (Admins get the Build step; Members get connect and link only, ours to confirm).
- Plugins page; connect also from chat cards.
- Library home; also reached from agent outputs ("Made by Raya") and company folders.
- Settings: members, roles, Multiplayer switch, public links switch.
- Slack, Telegram, iMessage bots as alternate entry for asks and nudges.

## Edge cases

Explicit in PRD
- Removed member: chat links refuse them; whether their plugin connections and mailboxes stop syncing is unconfirmed.
- Token refresh fails: needs reconnect, nothing syncs until reconnected.
- Stale tab must not bring setup back.
- Unlinked iMessage number gets at most 1 reminder a day.
- Last Admin cannot be demoted.

Inferred (ours)
- Invite sent to an email that already belongs to a removed member: show "Restore access" rather than new invite.
- Admin disconnects a team plugin that agents depend on mid-run: runs should fail with a clear reason, not silently.
- Two Admins edit the setup Build proposal at once.
- Personal connection of a person who changes role from Admin to Member: team plugins they connected remain team owned.
- Library file marked usable then made private: agent answers already citing it need a visibility rule.
- Share link to a file whose company the viewer cannot open.

## Agent hand-offs

- Library feeds the Demo Engineer (RFP answers) and every agent that cites docs. Made-by-Raya items point at agent outputs.
- Setup proposes agents (demo only) that then get hired in Agents.
- Chat apps route asks to the Chief of Staff (Ask Raya).

## Data and events

Objects: Workspace (name, goal, AI paused by and when, credit cap, settings: multiplayer, public links for apps, onboarding progress, time zone, fiscal year, currency), Person, Member (role, team, removed at and by), Role (fixed list), Invite, API key, Plugin connection, Sync state (cursor, last run, last error code only), Mailbox connection, Workspace key, Chat link, Link code, Library item, Library version, Library share link, Presence (memory only: 20s beat, gone after 60s), Team thread and note, Setup progress, MCP access (planned).

Events to surface (ours, from lifecycle): invite sent, accepted, expired; role changed; member removed; plugin connected, needs reconnect, disconnected; chat linked, unlinked; Library item added, versioned, shared, link expired; setup step done; build applied or undone.

## Decisions recorded in the PRD

- Rename: Connectors became Plugins (4 Dec); Reports became Apps.
- Projects dropped (6 Dec); Library home built instead; Library looks like a drive (5 Dec).
- Setup happens in one chat, not a wizard (24 Nov). Setup proposes, people decide.
- Only the Raya app approves, sends or undoes.
- Most plugin tokens live in a self-hosted token service; mail, Slack and iMessage secrets encrypted with a per-workspace key.
- Team versus personal plugins.
- Soft remove for members.
- iMessage caps and number never stored in clear.
- Presence in memory only; one Admin switch.
- Agent cursors greyed until approved.
- Raya MCP planned; changes land in approvals.

## Open questions, gaps, contradictions

(PRD)
- Which 3 plugins go live next (warehouse, marketing, cold email)?
- Allow Slack approvals when an Admin turns it on, like Telegram?
- Comments on any record, or notes in team threads only?
- Invite lifetime 7 days?
- Build MCP before 2 design partners ask?
- Named Library folders or company folders only?
- New name of the band "built for a small team" (clashes with mid-market and enterprise pitch).

(ours)
- Setup chat has 10 steps in code versus the promised 4; the PRD gives no per-step copy, skip rules or error states. Design needs a step contract.
- What a Member's first-entry setup contains is not specified (Build it is Admin only).
- Telegram approval scope: Workspace says "Telegram can approve"; Chief of Staff and Deal Manager PRDs say only "record suggestions". Sends from Telegram need a clear yes or no.
- No time-to-first-value target, so no success state for onboarding.
- Presence "agents filling cells live" has no spec for conflicts when a person edits the same cell.
- Library has no owner or review date for stale docs (Demo Engineer PRD flags this).
- Prototype says Connectors and puts Library under Agents; PRD says Plugins and Library is a Workspace object.

## In the prototype today

| Area | Files | Notes |
|---|---|---|
| Plugins catalogue | `src/pages/Workspace.jsx` (Connectors), `src/features/connectors/connector-catalog.jsx`, `src/components/ConnectSheet.jsx`, `src/connect.js`, `src/data.js` (APPS, CONNECTOR_GROUPS) | Named Connectors; consent sheet and disconnect confirm exist; mock connection state |
| Chat apps | `src/channels.js`, `src/components/RailPanels.jsx`, `src/pages/Platform.jsx` | Slack and Telegram referenced; no iMessage anywhere in `src` |
| Library | `src/pages/Vault.jsx`, `src/features/knowledge/index.jsx`, `src/knowledge.js`, `src/features/agents-pilot/library-detail-sheet.tsx`, `src/components/KnowledgeDocs.jsx` | Split between Knowledge and Agents > Library; no share-link expiry UI found |
| Setup | `src/pages/Build.jsx`, `src/setup.js`, `src/pages/TeamSetup.jsx`, `src/features/first-run-wave/`, `src/pages/Guide.jsx` (Getting started) | Owner and member entry paths exist |
| Members and invites | `src/components/Invite.jsx`, `src/pages/Auth.jsx` (InviteLanding), `src/pages/Admin.jsx`, `src/admin.js`, `src/features/settings-wave/` | |
| Multiplayer | none | No presence or agent cursor code found |
| MCP | mention only in `src/channels.js` and `src/pages/Platform.jsx` comments | |

Missing: iMessage, presence and agent cursors, share link expiry and revoke, plugin "soon" and "waitlist" tile states (verify), setup step contract at 4 steps.

## Design-system prerequisites

- Collection card for plugins with the in-place state morph (Connect, Connecting, Connected) per USER-RULES §37; needs-reconnect warning tone.
- Code display with countdown ring (reuse `ProgressRing`) and copy-to-check micro-interaction.
- Presence avatar stack (avatar group) plus agent face at 16 to 20px; agent cursor marker on a table cell with greyed pending value (AI value marker, c8 §4).
- Library row with status tag, access tag and "Raya can use" switch; share link popover with expiry presets (date picker rules §7).
- Setup chat cards: step rail (c6 §4), proposed-field table (USER-RULES §39 change table with source column), Build it as the single solid CTA.
- Shell banner for "AI paused" and "needs reconnect" (USER-RULES §27).
- Character states: Raya `idle` and `writing` in setup; `notification` when a step completes.
