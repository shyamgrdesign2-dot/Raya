# Automations: UX, IA and text spacing

10 Nov 2026. Routes: `#/automations`, `#/automations/new`, `#/automations/a1`. Seeded demo workspace.
Read first: `ia-agents-automations-2026-11-10.md` (the IA), `automations-discovery-2026-11-09.md` (discovery).
Check: `tests/automations-ux.test.mjs`. Screenshots: `tests/.artifacts/automations-ux/` (re-shoot: `node tests/.artifacts/automations-ux/shots.mjs after`).

## Screenshots

| View | Before | After |
|---|---|---|
| List, 1440 | `before-list-1440.png` | `after-list-1440.png` |
| List, 390 | `before-list-390.png` | `after-list-390.png` |
| New, 1440 | `before-new-1440.png` | `after-new-1440.png` |
| New, 390 | `before-new-390.png` | `after-new-390.png` |
| a1 editor, 1440 | `before-a1-1440.png` | `after-a1-1440.png` |
| a1 editor, 390 | `before-a1-390.png` | `after-a1-390.png` |

## Root cause on the list

`src/styles/automations-list.css` styled the row cells with `.automation-rows > .automation-row-main`. The cells sit 1 level deeper, inside the `li`. So 4 of its rules never applied:

- The name and the trigger line ran together on 1 line: "Follow-up draft after external meetingsMeeting ends · ...".
- The 32px icon sat in a 24px column.
- The action column had no flex, so "Open" and its menu misaligned.
- The list rule targeted `.automation-rows > .automation-rows`, a list inside itself. It matched nothing.

## Findings and fixes

| # | View | Before | Fix |
|---|---|---|---|
| 1 | List | Name and trigger glued on 1 line, no gap | Name over trigger, 4px apart (`--s-1`). Name drops its 32px control height |
| 2 | List | 3 green primary buttons (Review, Review, Finish setup) beside New automation | Row actions are secondary. New automation is the 1 primary |
| 3 | List | Status was a pill inside a pill, with a dot | 1 pill. Outer cell is a plain slot |
| 4 | List | Icon overflowed its column | Column is `--s-8`, the icon's size |
| 5 | List | Step-built jobs all showed a clock, and no trigger label | "Schedule · Every Monday at 8:00", same as the other rows. Clock only on a schedule. Form intake gets the record icon |
| 6 | List, 390 | Action dropped to its own line under each row. Trigger cut off sideways. Status hidden | Icon, name block, action on 1 grid. Status sits under the trigger. Long names wrap to 2 lines |
| 7 | List, 390 | Summary squeezed to 4 lines beside the New button | Summary takes the full width under the title: 1 line |
| 8 | New, 390 | "⌘ Enter" broke over 3 lines. The hint was cut off | Shortcut hidden on a phone. Hint wraps |
| 9 | a1 editor | The bar cut off the cost: "When a meeting ends with an external guest. About ..." | Cost first: "About 9 credits a run. When a meeting ends ...". Full text in the tooltip |

Rhythm, after: rows 56px min (`--s-14`), 4px between rows (`--s-1`), 12px between cells (`--s-3`). Name at body size, trigger and last run at caption size, both on their own line-height tokens. No inline CSS. Tokens only.

## Canvas and journeys (React Flow)

Mothi, 10 Nov, in order: "can we use React Flow for automations?", "add it", "think of it like CleverTap, MoEngage, Netcore which can give complex GTM journeys", "Automations canvas", "replace steps with canvas".

**What it is now**
- The canvas is the Steps tab on a wide screen. No Steps or Canvas switch. React Flow `@xyflow/react` 12.12.0, MIT, pinned exact, published 24 Sep 2026.
- A journey is an automation whose steps branch. Same Def, versions, Test and Publish. Model: `src/data/journey.js`.
- Layout is computed, not dragged: top to bottom, paths side by side, each path named on its first line.
- A click on a node opens it in the side panel. In a draft, a "+" ends every open path and opens the add list in the panel.
- Opens at 100% on the trigger, the goal and the first step. Pan, or use the fit button, for the rest.
- Under 640px the canvas never loads. The step cards show, with Add step, and a branch lists its paths in words.

**Journey parts**
- Trigger: a new "Signal fires" trigger (funding, job change, hiring, pricing page visit), plus "Can a record enter again?".
- Wait until: reply, meeting booked, pricing page visit or new signal, up to N days. 2 paths: it happened, or it timed out.
- Split: a rule per path (activity in the last N days, or a field on the record), then Everyone else. Up to 5 paths.
- A/B split: a share per path. The panel warns until shares add to 100%.
- Actions: draft email (waits for approval), call task, LinkedIn task (Raya never posts or sends there), create task, assign to agent, AI step, update record.
- Goal and exits: the goal (meeting booked, deal created, replied) and exits (deal is closed, ICP fit below the ICP minimum) sit beside the trigger.
- Dry run: reads the CRM at every branch and says which path it took and why, with the evidence.
- Credits: a journey counts every step on every path, the most a run could cost.

**Seed:** a5 "Funding signal to meeting", a draft. AI step, first email, wait for a reply up to 3 days. Replied: assign to the SDR agent. No reply: split on pricing visit (call task) or everyone else (A/B: email or LinkedIn). Existing workspaces get it once on load.

**Bound to the CRM** (Mothi, 10 Nov: "Yes, bind them"). Sources: `src/data/journeyFacts.js`.

| Name | Reads |
|---|---|
| Reply | Emails on the record, from someone outside your team |
| Meeting booked | Meetings on the record |
| Pricing page visit | Website visits, from Signals |
| New signal | Signals on the company |
| Deal created | Open deals at the company |
| Deal is closed | Closed deals at the company |
| ICP fit below the minimum | The company's ICP fit field |

Dropped, no CRM source: Email opened (no open tracking), Form filled (no per-company form log), Unsubscribes (no opt-out field), Owner takes over (no takeover flag), Demo held.
A dry run cannot wait, so Wait until looks back the same number of days and says so. A/B uses a fixed draw per record and step.

Dry run of a5 on the seed (`tests/.artifacts/automations-ux/probe.mjs`):
- Acme Corp: would not enter. Already meets the goal: "Acme security review prep", upcoming.
- Northstar Bio: Happened. "Maya Reeves replied 1 day ago: Pricing".
- HarborGrid: no reply, then Visited pricing. "2 visits to /pricing, last 3 days ago".
- Valeo Systems: no reply, Everyone else, then A or B.
- Vantage Freight: would not enter. Exit rule: ICP fit is 71.

**Connectors and the data model** (Mothi, 10 Nov: "this canvas should able to call all connectors, data models"). `src/data/journeyApps.js`.
- New step: App action. It offers all 35 connectors that have an action, connected ones first, each with its status.
- What an app may do follows its consent (`data.js` CONSENT). Apps whose consent writes "Nothing." get read actions only: Apollo, Gong, Stripe, Zendesk and more.
- Writes that leave Raya (LinkedIn, X, Reddit, email reply, calendar times, CRM write-back) wait in Approvals. Slack posts go to your team only.
- An app that is not connected, or a CRM with write-back off, is blocked. The canvas node says so, and the panel links to Connectors.
- Connector data feeds Wait until and Split: job change (signal sources), usage drop and growth (Snowflake, Mixpanel, PostHog), deal stage change (CRM).
- Runs on: any object, custom ones too. Field steps, split rules and Create record list every object and every field, custom fields too.
- Seed a5 gained a Slack post on the Replied path.

Not bound, no seed data: payments (Razorpay, Stripe), support tickets (Zendesk), campaign replies (Outreach, Instantly, Smartlead). They offer read actions, but no Wait until or Split event yet.

**Engine: Conductor OSS** (Mothi, 10 Nov: "use conductor-oss.org for workflow engine & agent creation"). Proposed in `.pipeline/adr/ADR-003.md`.
- `engine/conductor.js` maps any automation or journey to a Conductor WorkflowDef, and builds agent workflows (a loop that picks from fixed moves).
- Branch: SWITCH on a worker's rule check. Wait until: WAIT, then a SWITCH. A/B: INLINE hash. App action: CALL_MCP_TOOL. Approval: HUMAN. Assign to agent: SUB_WORKFLOW.
- `tests/conductor-export.test.mjs`: 38 of 38. JSON in `tests/.artifacts/conductor/`. Not registered on a server: this Mac has no Docker or Java.

**Not built yet**
- Counts per node (entered, waiting, dropped). Real counts need real runs. Seed counts would be invented.
- Inserting a step mid-path, moving steps on the canvas, and paths that join again.
- The 2 old builders merged on 10 Nov (IA step 2): this editor is the only one. Step-built jobs moved in. Agent journeys at `#/journeys` (`src/journey.js`) are a different thing and are not moved.

Screenshots: `journey-a5-1440.png`, `journey-a5-fit-1440.png`, `journey-add-1440.png`, `after-a1-map-1440.png`.
Note: the dev server re-bundled its dependencies the first time the canvas opened, and that 1 load failed with 2 copies of React. Every later load works.

## Files changed

- `src/styles/automations-list.css`: selectors fixed, phone grid, New page footer on phones.
- `src/pages/Automations.jsx`: row action class, step-built job meta, editor bar order. Steps tab is the canvas; journey panels; dry run on branches; New > Build a journey.
- `src/data/journey.js` (new) and `src/data/automations.js`: the tree model, signal trigger, 6 journey step types, seed a5.
- `src/components/AutomationMap.jsx`, `src/styles/automation-map.css`: new, the canvas.
- `package.json`, `package-lock.json`: `@xyflow/react` 12.12.0.
- `src/data/journeyFacts.js`, `src/data/journeyApps.js`: new, CRM facts and connector actions.
- `tests/automations-ux.test.mjs`: new, 40 checks at 1440 and 390.

## Seen, not fixed

Left for the owner of each area. None needs a decision from Mothi unless noted.

- **Competitor name in a template.** The "Suggest a deal" template reads "Lightfield creates the deal." Users see it. It lives in `AutoStart`, not this page. Recommend: drop the name.
- **Wrong trigger on an idea.** "When a deal is closed lost, ask the owner why" shows Schedule. `draftFromText` in `src/data/automations.js` does not match "closed lost" to a stage change.
- **Template tabs in caps.** "ALL • 5", "AFTER MEETINGS • 2" use the global `tabs-line` style, which the editor tabs share. A system call, not a page call.
- **Ask Raya bar covers template cards** at 1440 and 390. Global floating bar, all pages.
- **Editor header on a phone.** The More menu wraps to its own line, and the status pill ("Live v3, draft") repeats the version picker ("Draft · v4"). Recommend: hide the pill under 640px.
- **2 builders still exist** (IA doc step 2). Step-built job rows open `#/agents/a/<id>/settings`, the others open `#/automations/<id>`. Same list, 2 destinations.

## Test results

Run on 10 Nov 2026 against :5175.

- `automations-ux`: 21 of 21 passed, 0 console errors.
- `e2e-automations`: 83 of 99 passed, 0 console errors (9 Nov baseline: 78 of 99). The 16 fails are all off this page: Home, the morning brief, Meetings, Signals, Events, check-in, and the step-built job page. None checks the list, New or the a1 editor. They stand as open product findings from `automations-discovery-2026-11-09.md`.
