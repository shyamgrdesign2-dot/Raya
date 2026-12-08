# Raya character refinement review

Every Raya agent uses one solid rounded hexagon, with matte tonal depth and a stroke-free perimeter. The body outline matches across the roster, Character studio, conversations and the contextual Ask Raya launcher. The studio preserves 25 expressions, 15 motion states and three color controls. Role attire uses Avatar Studio's detailed SVG accessory library, with six paginated categories. [Upstream attribution and license](../../../../../src/features/agent-characters/upstream/README.md)

Comet uses two compact angular pieces and a small solid hexagon. The pieces trail the main character and move at staggered intervals. Stretch and Settle deform the shared silhouette continuously. The same SVG geometry remains visible with reduced motion enabled.

## Checks

- All 24 avatar integration checks passed in the final compiled build across 1440 × 900 and 390 × 844 in both themes. They cover one shared idle path, body fill without stroke, distinguishable outfits, saved appearance, transient deformation, geometric comet and reduced motion. [Run log](logs/wrap-avatar.log)
- All 216 route and layout cases for the affected workspace areas passed with every flag enabled. Axe reported zero violations for the checked WCAG A and AA rules. [Desktop light](routes/1440-light.json) · [Desktop dark](routes/1440-dark.json) · [Mobile light](routes/390-light.json) · [Mobile dark](routes/390-dark.json)
- The independent Comet check captured 23 distinct motion frames over 350 ms at both desktop dark and mobile light and verified three contained tonal shapes with reduced motion. [Comet measurements](logs/geometric-results.json)
- Studio paging, matte shapes, 15 motion controls, expression changes and named-look persistence were checked in light and dark at desktop and mobile sizes. The named-look run uses the shared-shape candidate preceding the final comet-only change. [Studio checks](logs/studio-single-compiled.log)
- Production build, TypeScript and lint passed. The current compiled entry JavaScript is 641.55 kB gzip. [Build log](logs/build-wrap.log)

## Review images

| View | Desktop light | Desktop dark | Mobile light | Mobile dark |
| --- | --- | --- | --- | --- |
| Character studio | [Light](screens/1440-light-studio.png) | [Dark](screens/1440-dark-studio.png) | [Light](screens/390-light-studio.png) | [Dark](screens/390-dark-studio.png) |
| Geometric Comet | [Light](screens/1440-light-comet.png) | [Dark](screens/geometric-1440-dark.png) | [Light](screens/geometric-390-light.png) | [Dark](screens/390-dark-comet.png) |
| Agent roster | [Light](screens/agents-1440-light.png) | [Dark](screens/agents-1440-dark.png) | [Light](screens/agents-390-light.png) | [Dark](screens/agents-390-dark.png) |

The [handoff](../../../HANDOFF/AVATAR-STUDIO-HANDOFF.md) records the current decisions, file map and resume point. Legacy removal and the broader cutover gate are still open.
