# Raya character studio review

The [live character studio](http://127.0.0.1:4192/?ui=shell,home,inbox,agents,deals,companies,people,leads,events,records,tasks,meetings,connectors,artifacts,knowledge,activity,automations,threads,settings,chat,onboarding,auth,import,journeys,job-settings,custom-records#/agents?tab=characters) uses three original flat SVG silhouettes. Raya is a hexagon, Inbound Responder is a clover, and Outbound Prospector is a flower. All 13 identities share two readable eyes and a consistent scale at avatar size. The role-specific names, colors and accessories carry the character as it moves from studio to roster, teammate picker and conversation.

The studio includes 15 motion states, 25 eye expressions and six accessory categories. Choose colors independently for body, eyes and accessories. Save appearance applies a look across Raya. Save a look stores a named preset for the current workspace account. The Eye expression menu calls the flat, skeptical expression “Unimpressed.”

The design draws on separation of pose and motion in Bloub and independent appearance controls in Avatar Studio. Raya's artwork uses its own SVG geometry. [Bloub expression source](https://github.com/jeremy-prt/bloub/blob/main/src/bot/expressions.ts) · [Avatar Studio configuration](https://github.com/ai-calypse/avatar-studio#configuration-controls)

## Verification

- All 496 all-flags route and layout checks passed. Axe reported zero violations in the checked WCAG A and AA rules. [Desktop light](matrix/1440-light.json) · [Desktop dark](matrix/1440-dark.json) · [Mobile light](matrix/390-light.json) · [Mobile dark](matrix/390-dark.json)
- Every one of the 25 expressions rendered distinctly at 1440 and 390 in both themes. The focused checks also covered black and white body colors, contrast for custom eye colors, 19px header icons, 40px roster avatars, motion playback and reduced motion. [Visual measurements](logs/final-art.log) · [Integrated avatar measurements](logs/integrated-final.log)
- The focused browser checks passed 116/116 after the same-build picker replay. All 13 presets were selected by keyboard in each configuration. The agent-card overflow opened the studio with the right agent selected. The longer expression menu stayed inside the mobile viewport and allowed selection of both first and last entries. [Picker replay](critique/picker-replay/run-390-dark.log) · [Roster entry](critique/roster-entry.log) · [Mobile expression menu check](logs/studio-expression-menu.log)
- Saving a named look restored the selected expression, all three colors and multiple accessories. Saving the active appearance kept it after reload. The contextual Ask Raya panel opened and returned keyboard focus on Home, Deals, Settings and Threads in both themes and at both sizes. [Saved looks](logs/studio-looks-final.log) · [Desktop interactions](critique/run-1440-light.log) · [Mobile interactions](critique/run-390-dark.log)
- Production build, TypeScript and lint passed. The all-flags workflow suite passed 30/30 on the preceding compiled candidate. [Build](logs/build-verified.log) · [Workspace interactions](logs/workspace-actions.log)

The initial mobile menu clipped its first options. The final build constrains the menu to the available space and scrolls its options. A pointer automation attempt to select offscreen presets was replaced with a Radix keyboard replay, which passed in all four configurations.

## Screenshots

| View | Desktop light | Desktop dark | Mobile light | Mobile dark |
| --- | --- | --- | --- | --- |
| Character studio | [Light](screens/character-studio-1440-light.png) | [Dark](screens/character-studio-1440-dark.png) | [Light](screens/character-studio-390-light.png) | [Dark](screens/character-studio-390-dark.png) |
| Shapes, color and expressions | [Light](expressions/flat-1440-light.png) | [Dark](expressions/flat-1440-dark.png) | [Light](expressions/flat-390-light.png) | [Dark](expressions/flat-390-dark.png) |
| Agents roster | [Light](screens/agents-1440-light.png) | [Dark](screens/agents-1440-dark.png) | [Light](screens/agents-390-light.png) | [Dark](screens/agents-390-dark.png) |
| Contextual Ask | [Light](critique/1440-light/ask-drawer.png) | [Dark](critique/1440-dark/ask-drawer.png) | [Light](critique/390-light/ask-drawer.png) | [Dark](critique/390-dark/ask-drawer.png) |

The legacy UI remains available. The current compiled entry JavaScript is 635.90 kB gzip, above the planned 200 kB Home budget. The original compatibility runner and performance criteria remain part of cutover. [All-flags regression and cutover review](../phase6-regression/REVIEW.md)
