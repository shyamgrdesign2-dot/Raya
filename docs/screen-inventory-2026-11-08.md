# Screen inventory (8 Nov 2026)

TL;DR: 76 product screens. 72 signed in, 4 signed out, plus 1 internal page (/tokens). With tabs, 103 screen states. A crawl visited 276 paths at 1440 as the repeat user: 0 console errors, 0 blank pages, 44 old links redirect to the right page.

## How it was counted

- Seeds: the 97 routes in tests/lib.mjs, every route string in src/, every record id in the seeded data (7 deals, 6 meetings, 7 agents, 4 journeys, 4 automations, 12 teammates), every tab.
- Then a crawl followed every in-app link it found. Script: scratchpad crawl.mjs (not in the repo). Output: 271 paths.
- 5 more checked by hand in the preview: /chat/:id, /demo, /journeys/r/:id, /tokens, /plays/new (redirects).
- A screen is 1 page layout. Record ids and tabs on the same layout count once (tabs are listed in the state count).

## Result per path

| Result | Paths |
|---|---|
| Loaded, 1 h1, 0 console errors | 258 |
| Old link, redirected to its new page | 44 (included in the 258) |
| "Page not found" | 13, none of them in-app links: website paths (/pricing, /security, /help), slash commands (/clear, /disconnect), skill ids (/deal-review) |
| Blank page | 0 |
| More than 1 h1 | 1: /welcome (the setup card over Home) |

## Signed in: 72 screens

**Home and chat (6):** Home, Welcome, Chat, Chats, Morning brief, Demo
**Today (3):** Today, Tasks, Activity
**Review (1):** Review (5 tabs: to review, saved, approved, skipped, team)
**CRM (11):** Accounts hub (Companies, People, Meetings tabs), Companies list, People list, Deals list, Pipeline (table, board), Company record, Person record, Deal record (each 6 tabs), Customers, Sales cycle, Import
**Setup (2):** Set up your CRM, Getting started
**Meetings, events, signals (5):** Meetings, Meeting, Events, Event (overview, invites, draft, leads, follow-ups), Signals
**Agents (14):** Agents, Jobs, Runs, Marketplace, Job templates, Skills library, Connectors, New outbound job, New custom job, Job settings, Skill, New skill, Automation (steps, test, runs, settings, history), New automation
**Teammates (5):** Teammate chat, New message, Team threads, New team thread, Team thread
**Journeys and plays (3):** Journey (accounts, contacts, instructions), Journey run, New signal play
**Knowledge (2):** Knowledge base (Docs, Made by Raya), Questionnaire
**Settings (20):** Workspace, Profile (with Security tab), Team, Access, Org, Sending, Writing, Rules, Mapping, Data model, Capture, Memory, Notifications, Pause, Plans, Billing, Audit, Trace, Sync, Privacy, Support, Trash and duplicates (counted as 20 with Workspace and Profile as the 2 shells)

## Signed out: 4 screens

Sign in (Start free and Sign in tabs), Link sent, Link expired, Invite (valid and not valid).

## Internal: 1

/tokens (design tokens).

## Also count for testing

- Modals and drawers: 7 checked in the UX audit (docs/ux-audit-2026-11-07.md), plus the approvals drawer, global search, the Ask Raya panel and the shortcut sheet.
- Each screen at 3 widths (1440, 1280 with the chat open, 390) and 2 users (repeat, new) is 6 runs per screen. The module suites in tests/modules/ do this.

## Open

- /welcome has 2 h1s (the card and Home under it). Decide if the card title should be an h2.
- Seed data has no company, person or event ids in the state keys the crawler read. Those pages were reached through links instead (12 company, 8 person, 4 event paths).
