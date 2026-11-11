# Artifacts

10 Nov 2026. Mothi: "add artifacts for reporting, scorecard which are shareable with limited access control for ex: only within org can see or access artifact". Capability reference: the Artifacts area of Lyzr Open Cowork (lyzr.ai/open-cowork, read 10 Nov 2026). Raya's own look and words.

Status: built in the prototype. Sharing is simulated: it is stored in this browser and nothing leaves it.

## What it is

An artifact is something Raya made that people keep and share. 3 kinds today:

| Kind | Made by | Holds |
|---|---|---|
| Scorecard | "New scorecard" on the Artifacts page | 6 pipeline numbers, fixed when it is made |
| Brief | Publish on the morning brief | A link to the brief as published |
| Report | Publish on a report | A link to the report as published |

Artifacts and published reports are 1 list: `state.published`. So the brief's Publish button and the Artifacts page never disagree.

## Where it lives

- Sidebar row: Artifacts, after Knowledge.
- `#/artifacts`: the artifacts you can open, in the shared data table.
- `#/artifacts/<id>`: 1 artifact, or the reason you cannot open it.

## Access: 3 levels, no public link

| Level | Who can open it |
|---|---|
| Only you | The owner |
| Named people | The owner and the people picked from the roster |
| Everyone in your org | Anyone signed in who is on this workspace's roster |

Rules, in `src/artifacts.js` `accessOf`:
1. Signed out: no.
2. Not on the workspace roster: no, at every level. This is the org wall.
3. The owner: yes.
4. Then the level decides.

A person with no access sees "You cannot open this" and 1 line saying why. They see no title, no owner and no number. The list shows only what the viewer can open. Only the owner can change sharing or delete. Delete has an Undo.

## The pipeline scorecard

6 rows, each with the rule it used and a link to check it:

| Row | Rule |
|---|---|
| Open pipeline | Open deals, amounts added up |
| Weighted pipeline | Each amount times its stage probability |
| Deals with an open risk | A risk Raya flagged that nobody resolved |
| Deals with a next step | Share of open deals whose next step is not blank |
| Close date in the past | Open deals whose close date has gone by |
| Largest open deal | The biggest amount, with the deal named |

The numbers are a snapshot. They are saved with the artifact and do not move after it is shared, so everyone who opens it sees the same thing. Nothing is estimated.

## Pages from a conversation

Added later the same day. Mothi: "think of it like html iframe which claude creates", and "think like systems thinker from conversation to connectors used to artifact to data refresh, shareability". Capability references: Aurasell's account intelligence and analytics (aurasell.ai/ai-crm-and-gtm), and deepseek-harness for the mechanics.

The chain, 1 link at a time:

| Link | What happens | Saved on the artifact |
|---|---|---|
| Conversation | You ask in chat. A line that matches a recipe gets a page back. Ask only never makes one | `source: { chatId, prompt }` |
| Connectors | Each recipe names what it must read. The apps it read are recorded | `connectors: [{ need, app }]` |
| Artifact | A page of HTML Raya wrote from the data, shown in a sandboxed frame | `html`, `data`, `recipe`, `args` |
| Refresh | The recipe runs again: when asked, daily or weekly. A missing connector blocks it and names the app | `refresh: { policy, lastAt, runs, byId }` |
| Sharing | The same 3 levels. A viewer cannot refresh, re-share or delete | `audience`, `people` |
| History | Who made, shared and refreshed it, and when | `log` (last 20) |

6 recipes today. The last 4 follow Aurasell's forecasting, deal risk, conversational intelligence and coaching. Each reads only what is in Raya's data; nothing is predicted.

| Recipe | Ask | Reads | Page holds |
|---|---|---|---|
| Pipeline health | "Show me pipeline health" | CRM | 3 tiles, deals by stage, open risks |
| Account brief | "Make an account brief for Acme Corp" | CRM, calendar | Open deals, risks, people, meetings |
| Forecast by confidence | "Build a forecast page" | CRM | Commit, Best case and Pipeline by stage probability |
| Deal risk review | "Write a deal risk review" | CRM | Each open risk, why, and the deal's next step |
| Promises from meetings | "List the promises we made in meetings" | Calendar | What we said we would do, by meeting |
| Rep scorecard | "Make a rep scorecard" | CRM | Per rep: open deals, pipeline, no next step, open risk |

The frame:
- `sandbox="allow-same-origin"` with no `allow-scripts`: nothing in the page can run.
- Every value from data is escaped before it goes into the HTML. A deal named with a script tag shows as text. Tested.
- It copies today's token values and the app's font faces, so it matches Raya in light and dark.
- It is as tall as its page.

Taken from deepseek-harness (read 10 Nov 2026, by file path):
- **1 integer format version.** `ARTIFACT_VERSION`. An artifact saved in a newer format is refused with a reason, never half-read. (`session-log-version-mechanism`)
- **Access checked on every open.** Not only when the link is made. (`docs/subsystems/liveshare.md`)
- **A named reason for every refusal.** Signed out, outside the org, private, not named, newer format, connector missing.
- **Attribution only in the history.** Who and when, never content. (`liveshare-share-viewer-principal`)
- **A script-free frame for HTML.** The repo keeps one too.

Not taken, and why: the repo avoids storing copies of source data. Raya stores the data snapshot on purpose, so a shared page shows everyone the same numbers. The cost: a viewer sees what the owner's access produced. The Sharing row says so.

## The list, the page and sharing (third pass, same day)

Mothi: "make artifacts card style like attached image", "design share component exactly like google drive", "easy to share and responsive ... inspire from claude and chatgpt artifacts".

- **List: preview cards.** Each card shows the artifact's own page at half size, then an icon, its name, "Type · who can open it" and when its data was read. The whole card is 1 button. A type filter appears once there are 2 types. "New artifact" lists the 6 pages and the scorecard. New design-system component: `PreviewCard` (`components/Cards.jsx`).
- **Page: 3 view controls**, after Claude's and ChatGPT's artifact panes: Desktop or Phone preview width, Full screen, and Download HTML (1 file, styles inside, no script).
- **Responsive page HTML.** Tiles stack and tables scroll inside the page under 520px. Tested at a 390px screen: no sideways scroll in the app or the frame.
- **Share: Google Drive's layout.** New design-system component: `ShareDialog` (`components/Share.jsx`). Add people, People with access (owner first, a role per person), General access (Restricted or the whole org, with a role), Copy link, Done. Every change applies at once.
- **Roles.** Viewer opens it. Editor also refreshes and downloads. Only the owner shares or deletes. There is no "Anyone with the link".
- **Format version 2.** People are stored with a role. Version 1 artifacts read as viewers.

## Interactive dashboards (fourth pass, same day)

Mothi: "find any modern chart library and make interactive dashboard like marketing effectiveness, inbound funnel, outbound funnel, pipeline velocity, sales team dashboard etc as each artifact".

| Dashboard | Ask | Reads | Filter |
|---|---|---|---|
| Marketing effectiveness | "Build a marketing effectiveness dashboard" | Open deals and closed deals by lead source | None |
| Inbound funnel | "Build an inbound funnel dashboard" | The inbound agent's counts; open deals from Web and Referral | None |
| Outbound funnel | "Build an outbound funnel dashboard" | The outbound agent's counts; open deals from Outbound | None |
| Pipeline velocity | "Build a pipeline velocity dashboard" | Open deals; win rate and cycle from closed deals | Lead source |
| Sales team | "Build a sales team dashboard" | Open deals by rep and stage | Rep |

- **Library: Recharts 3.10.1** (MIT). It lives in the Artifacts chunk only: 381KB, 110KB gzip, loaded when Artifacts opens. The main bundle does not carry it.
- **1 chart layer for the app:** `components/Charts.jsx`. Ranked horizontal bars on 1 baseline, 20px thick, the value at the bar's end, a legend only for 2 series.
- **Interactive:** a readout on hover and keyboard focus, 1 filter row that re-slices tiles and charts together, and a Charts or Table view.
- **Colour: Raya's own tokens, none made for charts** (Mothi: "use raya color tokens", "no custom ones", then "other colour scales"). Series take 3 scales in a fixed order: `--primary-solid` (green), `--info-solid` (blue), `--warning-solid` (amber). `--border-strong` (grey) is the quiet tone: a 4th category, the lost half, the rows not picked out.
- **Red is left out.** Beside amber or green it fails the colour-blind check: deutan difference 3.1 and 5.2, where 8 is the target (dataviz validator, 10 Nov 2026). Green, blue and amber pass across all pairs in light and dark.
- **Colour follows the thing.** A lead source keeps its colour in every chart and under every filter. Names take colours in A to Z order, so a change in the numbers does not repaint them.
- **A trade-off Mothi chose:** green and amber are also status colours. In a chart they mean a series, not good or warning.
- **A dashboard is live React, not the frame.** Its card preview and its download use a still page of the same numbers.
- **Nothing is invented.** Closed deals in the seed have no amounts, so win rate and cycle come from them and money comes from open deals. Velocity says "Not enough closed deals" when a source has none.

Libraries weighed, 10 Nov 2026 (npm registry):

| Library | Fit |
|---|---|
| Recharts 3.10.1 | Chosen. React components, themed by our tokens, tooltips and keyboard built in |
| visx 4.0.0 | Good second choice. Small D3 building blocks for React. More code per chart, full control of shape |
| D3 | The maths under both. Used directly it wants to own the page, which fights React |
| Plotly 4.2.0 | Not for this. Its smallest ready bundle is 1.2MB, and it brings its own look and toolbar |

## Every artifact is a dashboard (fifth pass, same day)

Mothi: "make it extremely high data viz", "for each artifact", "can we remove this too" (the Charts and Table switch), and the lineage card is "not required for each artifact".

- **All 11 recipes are interactive dashboards.** The 6 that were pages of tiles and tables now have charts too. Each has 3 or 4 tiles and 3 to 5 charts.
- **5 chart kinds**, picked by what the data has to do: ranked bars, upright columns, a scatter (1 dot per deal), a heat grid (2 categories), and detail rows for words no mark can carry.
- **The page shows the dashboard only.** No Charts or Table switch, no Desktop or Phone tabs, no lineage card.
- **1 menu holds the rest:** Refresh data, Copy link, Download as a page, Details, Delete. What it lists depends on the role.
- **Details** (from the menu) holds what the lineage card held: conversation, connectors, data and its refresh rule, sharing, history.
- **Card previews and downloads** are a still page of the same view: tiles, then each chart as bars (1 SVG rect per bar) or a table. No script.
- **Starters.** Artifacts live in each browser, so the first visit makes 1 of each recipe you lack, private, marked as a starter.

## Evidence

`tests/artifact-pages.test.mjs`, 20 of 20, `tests/artifacts.test.mjs`, 15 of 15, `tests/artifacts-dash.test.mjs`, 22 of 22, and `tests/artifacts-starters.test.mjs`, 8 of 8, on 10 Nov 2026. The second covers:
- A scorecard is made private, and its counts match the deals in state.
- Access matrix, each level tried as the owner, a named teammate, another teammate and a person outside the org.
- No access leaks nothing. The list hides what you cannot open.
- Named people cannot be saved with nobody picked. There is no public option.
- Delete, then Undo.

Built from design-system components: PageHead, DataTable, ListCard, Modal, Segmented, Select, MoreMenu, Empty. `styles/artifact.css` holds 3 rules: the frame's size, the breadcrumb title, and the chat row.

## Not built

- **Signed-out refusal in the browser.** The rule is in `accessOf`. The app sends a signed-out visitor to sign in before any page, so the test does not reach it.
- **A real server check.** In production the same 4 rules must run on the server. A browser check is not access control.
- **More recipes.** 6 exist. A free-form page written by a model needs a real model call; the prototype has none.
- **Refresh on a schedule.** A due page refreshes when its owner opens it. No server runs it overnight.
- **Approval before widening a share to the org,** and before a refresh that reads a new connector. deepseek-harness logs an ask and a decision for each.
- **PDF export.** HTML download exists.
- **A downloaded file has no access control.** It is a copy. The toast says so.
- **Add people by typing an email.** The dialog picks from the org's roster.
- **Publish from the brief with Named people.** The brief's Publish dialog still offers 2 levels. Its "Your workspace" reads as org here.
- **Export.** PDF export exists on reports, not yet on the artifact page.
- **Comments and version history.**
- **An audit line when sharing changes.**
