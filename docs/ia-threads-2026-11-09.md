# Threads: 1 list for chats and team threads

9 Nov 2026. Mothi: "why still team threads & recents are separate".

## Problem

The sidebar had 2 lists for the same kind of thing:

- **Team threads** (16 Oct 2026): several agents on 1 goal, handing work to each other.
- **Recents** (22 Oct 2026): chats with Raya.

A pattern in `handoff.js` (`isTeamGoal`) decides where a message from Home lands. You never see that rule. So the same question could end up in either list, and you had to check both.

## Decision

**1 list, called Threads.** It holds every chat and every team thread.

- Same order for both: pinned first, then last activity.
- A team thread has its agents' faces in front of its title. That is the only difference you see.
- Same marks on the right: a spinner while work runs, a yellow dot when it waits on you, a blue dot for an unread reply.
- The All threads page (`/chats`) lists both, with 1 search box.

## Entry points

| Entry | Before | After |
|---|---|---|
| Sidebar | "Team threads" and "Recents", 2 sections | "Threads", 1 section |
| ↗ in the sidebar header | All chats | All threads (`/chats`) |
| `/team-thread` (the old list) | Team threads page | Opens `/chats` |
| `/team-thread/new` | New team thread | New team thread (same page) |
| `/chats` page button | New chat | New thread, to Home. Home picks a team when the goal needs one. |
| Agents ⋯ menu | Team threads, New team thread | Threads, New team thread |
| Mobile nav menu | Team threads | Threads |

## Exits

| From | To | Back returns to |
|---|---|---|
| A chat row | `/chat/<id>` | Where you were |
| A team row | `/team-thread/<id>` | Where you were |
| Delete a team thread | `/chats` | – |

## What stays the same

- The data. Chats live in `state.chats`, team threads in `state.threads`. `chatLife.js threadsOf` merges them for display.
- The 2 thread pages. A team thread still needs its hand-off view and approval card.
- 1 way to start. You never choose "chat" or "team" up front. "Loop in agents" adds agents to a chat later.
- How Home routes a message. `isTeamGoal` still picks a team thread for goals like "save the Acme renewal".

## Not built yet

- 1 address for both (`/chat/<id>` for team threads too). The routes still differ, which nobody sees in the list.
- Pin, rename and archive for team threads. Today only chats have the ⋮ menu.
- Turning a chat into a team thread in place, instead of starting a new one.
