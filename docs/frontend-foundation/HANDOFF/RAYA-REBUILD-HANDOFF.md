# Raya rebuild handoff

Updated 8 December 2026. Resume in `/Users/shyamsundar/Documents/work-tp/raya-app` on `Shyam_Design`. The branch was at `c0782c6` when this handoff was written. The rebuild is in the current working tree and is uncommitted. Keep that working tree when reopening the project. The desktop Changes view may show the sibling Doctor Portal project, so target Raya with explicit paths.

**Resume at the Phase 6 pre-cutover gate.** The modern workspace is available with all UI flags enabled. The [8 December gate report](../build/qa/phase6-closeout/REVIEW.md) has the current compatibility, performance and palette results. Keep both UI paths available until the remaining gates and user review are complete.

## Open or restart the preview

Open the [live all-flags workspace](http://127.0.0.1:4192/?ui=shell,home,inbox,agents,deals,companies,people,leads,events,records,tasks,meetings,connectors,artifacts,knowledge,activity,automations,threads,settings,chat,onboarding,auth,import,journeys,job-settings,custom-records#/home) on this machine. For the same build at a different screen, keep the query before the hash and change the hash to `#/inbox`, `#/pipeline?layout=table`, `#/accounts?tab=people`, `#/agents`, `#/meetings`, `#/automations`, `#/threads`, `#/settings`, or `#/agents?tab=characters`. The source of truth for flags is [flags.ts](../../../src/app/flags.ts).

If the preview process has stopped, build and serve a fresh copy from the same checkout. Port `4192` can be reused if it is free. If a process is already listening, keep it running and use another free port such as `4194`. Change the port in the review URL accordingly.

```sh
cd /Users/shyamsundar/Documents/work-tp/raya-app
lsof -nP -iTCP:4192 -sTCP:LISTEN
raya_preview_dir="$(mktemp -d /tmp/raya-preview.XXXXXX)"
npm run build -- --outDir "$raya_preview_dir"
./node_modules/.bin/vite preview --host 127.0.0.1 --port 4192 --strictPort --outDir "$raya_preview_dir"
```

The separate build directory lets the existing test runner rebuild `dist` without replacing the review build. For development, `npm run dev` uses strict port `5175`. Keep existing review and development processes running. Raya is a local prototype using browser storage, including `raya_state_v1`. Retaining the exact host and port retains that browser's fixture data and local preferences. Using a different host or port starts a separate origin. Provider and account flows use local fixtures.

## Completed and available for review

| Area | Delivered | Where to review |
| --- | --- | --- |
| Foundations and component workshop | React 19, TypeScript, Tailwind v4, the legacy cascade layer, palette v4.2.1, self-hosted Manrope and Geist Mono, a theme provider, and a semantic icon registry. Eight component clusters have specs and specimens. shadcn New York Radix primitives and shared page frames are present in the app. | [Foundation evidence](../build/qa/G1-independent.md) · [Component workshop](../components/README.md) · [Primitive review](../build/qa/G2/gallery/REVIEW.md) |
| Chat and loader | Chat v2 card architecture, composer, citations, card gallery, and working prototype. The loader workshop documents the approved activity treatment. The app uses a contextual Ask panel and dedicated thread and agent conversations. | [Chat architecture](../chat/v2/10-card-architecture.md) · [Chat prototype](../chat/prototypes/chat-v2.html) · [Loader review](../loader/03-critique.md) |
| Workspace shell and interaction | Sticky header, sidebar and collapsed rail, command palette, underline tabs, contextual drawers, and hash routing with historical aliases. The shared infrastructure covers draft guards, persistence recovery, Undo, and focus return. | [Workspace review](../build/qa/workspace-architecture/REVIEW.md) · [Shell QA](../build/qa/G3/independent.md) |
| Home, Inbox, Agents, and records | Home and Inbox including Decided. Agents, jobs, library, and scoped activity. Deals, Companies, People, Leads, Renewals, and Events with shared list tools, table and board layouts, create sheets, record details, and scoped approval flows. | [Workspace pages](../build/qa/workspace-pages/REVIEW.md) · [Pilot review](../build/qa/G4/REVIEW.md) · [Records regression](../build/qa/phase6-regression/records/REVIEW.md) |
| Workflows and collections | Tasks, Meetings, Activity, Automations, Threads, Connectors, Knowledge, and Artifacts. Focused flows include Import, Journeys, event Attendance, custom records, job settings, and run reversion. | [Work lists](../build/qa/phase5/work-lists/REVIEW.md) · [Collections](../build/qa/phase5/collections/REVIEW.md) · [Workflow regression](../build/qa/phase6-regression/workflows/REVIEW.md) |
| Settings and entry | Settings navigation and drawers, owner and member first run, Getting started, Build, sign-in and invitation, with draft guards and focus checks. | [Settings review](../build/qa/phase5-settings/REVIEW.md) · [First run](../build/qa/phase5-settings/first-run/REVIEW.md) |
| Character studio | One solid stroke-free rounded hexagon across the workspace. Licensed SVG accessories use paginated previews. Eye expressions, motion states, three color controls, and saved looks remain available. Comet uses angular tonal pieces. | [Character continuation](AVATAR-STUDIO-HANDOFF.md) · [Final avatar review](../build/qa/avatar-studio-refinement/REVIEW.md) |

The [detailed status ledger](STATUS.md) records per-workstream evidence. The [design rules](../build/USER-RULES.md), [decisions](../build/decisions.md), and [final palette](../color/PALETTE.md) carry the designer decisions forward. Use [PLAN sections 11 and 12](../PLAN.md#11-multi-agent-execution-flow-build-phase) for the test gates and phased roadmap.

## Verification already recorded

- Phase 0 G0 matched 52 of 52 screenshot pairs and preserved the six known baseline suite failures. Later checks covered foundations contrast, primitives, shell behavior, and the individual page waves. [G0 comparison](../build/qa/G0/regression-comparison.md) · [Original baseline](../build/qa/baseline.md)
- The all-flags pre-cutover workspace pass covered 492 route and layout cases, with zero axe findings in the tested A and AA rules, 30 cross-workspace interactions, and 96 production layout-lint cases. It also includes separate records, account, and workflow checks. [Regression report](../build/qa/phase6-regression/REVIEW.md)
- The character studio addition expanded the inventory to 496 checks. The latest shared-shape and geometric-comet build passed 216 affected route and layout cases, with zero axe findings, plus 24 avatar interaction and layout checks. Each browser matrix uses 1440 × 900 and 390 × 844 in light and dark. The latest build, TypeScript, and lint passed. [Character inventory](../build/qa/agent-characters/REVIEW.md) · [Final scoped verification](../build/qa/avatar-studio-refinement/REVIEW.md)

## Pending before cutover

1. Use the [current gate report](../build/qa/phase6-closeout/REVIEW.md) for the remaining compatibility work. The account and footer adapter is restored. Current scoped routes and interactions passed. The old full runner still needs complete modern workflow coverage and baseline reconciliation, including the import and stage configuration gaps.
2. Reduce cold Home JavaScript from 688.81 kB to 200 kB gzip at most, and the 99.14 kB chart chunk to 80 kB at most. Remeasure first render against Phase 0 after bundling changes. Five checked samples per operation met the approve, stage move and cell edit targets at 4× CPU throttling. The fixture state blob was 46,688 bytes.
3. Carry forward the v4.2.1 token check, four-way matrix, open-state audit and route color snapshot. Resolve the dark Profile menu surface and reconcile Stylelint errors seen in the later working-tree snapshot. Rerun the gates on a stable candidate.
4. Review results with the user before deleting legacy styles, old UI code or flag wiring or enabling Tailwind preflight. Keep hash routing until the host is confirmed to serve `index.html` for direct paths. [Cutover plan](../PLAN.md#12-phased-roadmap)

## QA commands for the next session

For Chrome checks, open a second terminal after starting a compiled preview. Use a dedicated preview port for automation when someone is actively reviewing. Keep `BASE` on that same port.

```sh
cd /Users/shyamsundar/Documents/work-tp/raya-app
export PUPPETEER_CORE="$PWD/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js"
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
export BASE=http://127.0.0.1:4192/ RAYA_TEST_UI=all
npm run build
./node_modules/.bin/tsc --noEmit
npm run lint
RAYA_QA_SHOTS=/tmp/raya-cutover-routes node tests/raya-cutover.test.mjs --inventory --audit --in-session
RAYA_QA_SHOTS=/tmp/raya-cutover-actions node tests/raya-cutover-actions.test.mjs
RAYA_RECORD_PROOF=/tmp/raya-cutover-records node tests/raya-record-cutover.test.mjs
PORT=4176 RAYA_TEST_UI=all node tests/run.mjs
```

Choose a free `PORT` for `tests/run.mjs`. It builds its own `dist`, sets its own `BASE`, and stops its own server at the end. Use an explicit empty `?ui=` for a manual flag-off check if the browser has stored earlier flags. [QA harness and artifacts](../build/qa/HARNESS.md)

## Source and working constraints

The app entry and routing adapters live in [App.jsx](../../../src/App.jsx), [app/router](../../../src/app/router/), and [layouts/shell](../../../src/layouts/shell/). Shared design code is in [tokens](../../../src/tokens/), [components/ui](../../../src/components/ui/), and [components/patterns](../../../src/components/patterns/). Screen implementations are in [features](../../../src/features/) and [pages](../../../src/pages/). The original prompts and orchestration notes remain in [workflow scripts](workflow-scripts/) and the [original implementation handoff](CODEX-HANDOFF.md).

Use the current checkout and preserve the user's existing changes. Obtain explicit user direction before committing, pushing, switching branches, editing Git config, or removing the legacy UI. The Phase 6 pass touched QA and documentation files. The original preview and the separately captured later working-tree snapshot have distinct results in the gate report.
