# Raya rebuild handoff

8 December 2026. The Raya checkout is `/Users/shyamsundar/Documents/work-tp/raya-app` on `Shyam_Design`. This work is local and uncommitted. Use explicit Raya paths. The Codex thread may still show the sibling Doctor Portal workspace in its Changes panel. The task uses Raya assets and preview data.

## Start here

- Open the [live all-flags Character studio](http://127.0.0.1:4192/?ui=shell,home,inbox,agents,deals,companies,people,leads,events,records,tasks,meetings,connectors,artifacts,knowledge,activity,automations,threads,settings,chat,onboarding,auth,import,journeys,job-settings,custom-records#/agents?tab=characters). From Agents, select Characters. An agent card's Edit appearance menu opens that agent in the studio.
- Read [current status](STATUS.md), [binding design rules](../build/USER-RULES.md), particularly rule 52, and [decisions](../build/decisions.md). For the broader rebuild and preview setup, begin with the [full rebuild handoff](RAYA-REBUILD-HANDOFF.md) and the [master plan](../PLAN.md).
- Review the [character and motion evidence](../build/qa/avatar-studio-refinement/REVIEW.md) and the [all-flags cutover report](../build/qa/phase6-regression/REVIEW.md).

## Designer decisions to carry forward

- Use one solid rounded hexagon for every character on the roster, in the workspace bar, in chat, in loaders, and in the studio. The fill has a subtle matte tone for depth and a stroke-free perimeter. Role color, outfit and expression supply identity.
- Keep 25 eye expressions independent of 15 motion states. Stretch and Settle deform the same rounded hexagon. Honor reduced motion. Character status remains available as text where it affects a decision.
- Comet uses a compact diagonal sequence of solid angular shapes in the character color. The latest designer feedback rejected both a long curved ribbon and literal fire. The current treatment is ready for review. Pause further iteration until there is new feedback.
- The six accessory categories use the SVG catalog from Avatar Studio. Keep its MIT license and attribution. Body, eye and accessory colors can be set separately. Save appearance applies the active look throughout Raya, and Save a look stores a named preset in this browser for the current workspace account.
- Keep the existing contextual Ask Raya action in the top bar. It should retain the underlying record and return focus when closed. Dedicated conversation pages use their own composer.

## File map

| Area | Path |
| --- | --- |
| Renderer and matte fill | [character.tsx](../../../src/features/agent-characters/character.tsx), [character.css](../../../src/features/agent-characters/character.css) |
| Expressions and role defaults | [expressions.css](../../../src/features/agent-characters/expressions.css), [presets.ts](../../../src/features/agent-characters/presets.ts) |
| Motion and contour interpolation | [motion.ts](../../../src/features/agent-characters/motion.ts), [motion-layer.tsx](../../../src/features/agent-characters/motion-layer.tsx), [motion.css](../../../src/features/agent-characters/motion.css) |
| Studio and saved looks | [studio.tsx](../../../src/features/agent-characters/studio.tsx), [studio.css](../../../src/features/agent-characters/studio.css), [appearance.ts](../../../src/features/agent-characters/appearance.ts) |
| Shared avatar in the workspace | [workspace-character.tsx](../../../src/features/agent-characters/workspace-character.tsx), [Face.jsx](../../../src/components/Face.jsx), [SideChat.jsx](../../../src/components/SideChat.jsx) |
| Upstream artwork and attribution | [source and license notes](../../../src/features/agent-characters/upstream/README.md), [served MIT notice](../../../public/licenses/avatar-studio.txt) |

The upstream accessory module is pinned to Avatar Studio GitHub revision `231533990744a22f329d8a0a4ac9d86bfeca55ed`. The adapter gives the reviewed module bounded points and allowlisted accessory IDs so the artwork follows the live silhouette. It migrates older accessory names to their closest upstream counterpart. The studio ignores previously stored shape choices so each role returns to the shared shape. Named looks and active outfit, expression, and color settings remain usable.

## Build and verification

From the Raya checkout:

```sh
npm run build
npx --no-install tsc --noEmit
npm run lint
export PUPPETEER_CORE="$PWD/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js"
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
export BASE=http://127.0.0.1:4192/ RAYA_TEST_UI=all
node tests/raya-cutover.test.mjs --inventory --audit --in-session
node tests/raya-cutover-actions.test.mjs
```

The [harness](../build/qa/HARNESS.md) records the fixture and preview conventions. To create a separate preview, use a free local port and add the same `ui` query as the review link before navigating to `#/agents?tab=characters`. Keep the live review URL running while people review it.

## Resume point

The modern UI is in a preview and the legacy UI stays in the checkout. The next broader step is the pre-cutover gate. Migrate the older runner assertions that still address superseded markup, then measure the Home JavaScript and interaction performance against the budgets in PLAN section 12. Provider connections in this preview use local fixtures. Use the cutover report to distinguish confirmed regressions from obsolete assertions. Follow the user's existing limits on Git operations.
