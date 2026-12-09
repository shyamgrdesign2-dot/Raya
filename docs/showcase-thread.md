# Showcase: every answer

One place to demo every card and answer Raya can give, drawn by the real renderers (AgentReply, the work log, FileCard, the
artifact card). Code: `src/features/showcase-thread/index.jsx`. Thread shell only.

## Two ways in

| User | What they get |
|---|---|
| **New user** (Start as new user) | One pinned thread, **Showcase: every answer**. It opens with the intro tiles and the first use case only. Under the last answer, 3 suggestion pills offer what to try next, picked from what was just shown (`NEXT`), plus **Show all N**. The intro tiles add their part on demand. When every part is open: "That is every answer." |
| **Repeat user** (Switch to repeat user) | No pin. The use cases live in 8 ordinary threads in the Threads list, dated across the last 2 weeks (`THREADS`), so the product looks lived in. |

Both are re-seeded when `SHOWCASE_V` changes. Start as new user and Switch to repeat user reset state, so each starts fresh.
Buttons are live but safe: decisions fold to their resolved line with Undo, rich blocks move to their next state, nothing
touches real records or sends anything.

## Repeat-user threads

| Thread | Turns |
|---|---|
| Northstar update from Maya's email (today) | timeline, decided |
| Pipeline review (today) | analytics, file, artifact |
| Follow up with quiet deals (yesterday) | drafts, variants, held |
| Outbound plan, NY AI CTOs (yesterday) | question, running |
| Northstar security questionnaire (3 days) | upload, progress |
| Q1 forecast (4 days) | forecast, evidence, failed |
| Clean up companies (9 days) | merge, destructive, rule |
| Tools and teammates (12 days) | connect, import, teammate |

## The turns

Tour order for a new user is the order below (after intro). Agent: whose animated face answers (the reply names it with
`message.agent`); blank means Raya.

| id | Ask | Agent | What it shows | How to demo |
|---|---|---|---|---|
| intro | What can you show me here? | | `highlights` tiles: Approvals, Questions, Charts, Setup, Failures, Files | Click a tile: it adds that part (tour) or scrolls to it |
| timeline | Update Northstar from Maya's email | | Done work log (verb icons) + record-change card with Why this | Approve 2 → folds with Undo; Reject |
| drafts | Follow up with my quiet deals | Meeting Coordinator | Work log waiting on you + email carousel | Approve one, or Approve all 3; Skip is warning tonal |
| running | Run the outbound plan | Outbound Prospector | Live work log (spinner, tool row) + plan card | **Stop** → card Stopped, note "what was done is kept", Start again; log says "Stopped by you" |
| question | Find me prospects in New York | | Single and multi choice | Pick → "You picked … I will use that." |
| analytics | How is my pipeline trending? | Forecast Analyst | Metrics, 2-series trend, stacked bars, donut, funnel, table | Hover lines, bars, slices and legend for detail |
| file | Export my open deals | Forecast Analyst | File card: name, "Click to view", Download icon, ⋮, View → last | View opens the canvas beside the thread |
| artifact | Make me a pipeline dashboard | Forecast Analyst | Artifact card with open arrow | Opens the dashboard beside the chat; × closes. A user with no deals gets sample deals |
| progress | How far along is the RFP? | Deal Desk Analyst | Progress meters + sources | **Pause** → Paused (amber), note, Stop + Resume; Resume restores |
| upload | Here are the RFP files | | Multi-file upload: drop zone, file list with remove | Drop or browse files, remove one, Send N files or Save to Knowledge, Undo |
| forecast | What will we close this quarter? | Forecast Analyst | Forecast range + slipped deals | Read only |
| connect | Connect HubSpot | | Connect card + its states (connecting, admin, failed) | Connect → connected; Not now → "Ask me again any time" |
| import | Import a list of deals | | Import: upload, paste, Google; map columns; duplicates | Paste rows or pick a source, map, Import, Undo |
| teammate | Make me a teammate for meeting prep | | Teammate draft | Edit, Create teammate → created, Undo |
| variants | Write three versions of the opener | | Option cards with Recommended | Pick one |
| held | Send to everyone you found | | Held items with reasons | Send anyway / Skip |
| evidence | Why do you think Helix is at risk? | | Evidence with sources | Read only |
| merge | Are there duplicates in my companies? | | Merge proposal | Merge / Keep them |
| rule | Tell me every Monday which deals went quiet | | Standing rule card | Turn on |
| failed | Run the weekly forecast | Forecast Analyst | Failed work log + error card | Retry → "It finished this time" |
| decided | What did I decide earlier? | | Resolved cards | Undo brings the card back |
| destructive | Delete my stale leads | | Destructive action | Delete asks Confirm first, then folds |

## Run states (Stop, Pause)

A running card never folds away. It changes state and says what happened:

| From | Click | Status | Note | Footer |
|---|---|---|---|---|
| Running | Pause | Paused (amber) | Where it paused; nothing is lost | Stop, Resume |
| Running or Paused | Stop | Stopped (grey) | What was done is kept, nothing was sent, nothing else will run | Open the run, Start again |
| Paused / Stopped | Resume / Start again | back to Running | | original |

The work log above the card follows: "Paused · waiting for you" or "Stopped by you · 2 of 4 steps done".

## Adding a variant

1. Add the example to `AGENT_BLOCK_EXAMPLES` (`src/features/agent-blocks/examples.js`) and the block to `docs/agent-card-spec.md` §2.
2. Add a turn to `SHOWCASE_TURNS` with a natural ask, a place in `TOUR_ORDER`, its `NEXT` steps, an icon in `TURN_ICON`, and a
   thread in `THREADS`.
3. If its buttons need a next state, handle them in `ShowcaseReply` `onAction`.
4. Bump `SHOWCASE_V`.
