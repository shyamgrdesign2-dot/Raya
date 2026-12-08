# Chat v2 first visual review

The handoff had no v2 prototype or visual critique. The first browser build established the scene runner, the shared loader, responsive surfaces, 14 card families and reusable composer. The review found these blocking presentation defects before the later rounds:

| Finding | Correction |
|---|---|
| An incorrectly composed mask painted across the card body. | The border mask now intersects a separate vertical fade so the card content stays visible. |
| Narrow threads opened scrolled partway into the turn. | Walking a named scene starts at the thread's top. Live playback follows only when the viewer is near the end. |
| The gallery state selector crowded its label, and email title, status and controls competed on mobile. | The gallery selector uses the locally themed field. Titles and status have distinct space, and plain facts occupy their own line. |
| The empty Home left a large gap above the composer. | The welcome and composer now form one group, with 28px separation at desktop and 24px on phones. The active conversation and dock retain their bottom-pinned composer. |
| On narrow screens the Include header crowded the Field header and the state-board selector widened the page. | The table keeps Include in the accessibility tree while hiding its phone label. The gallery and matrix use shrinkable columns. |

The first browser pass evaluated 336 scene and viewport combinations. The independent review confirmed the card hierarchy and recording takeover, then requested the Home spacing and Include fix. Later feedback replaced the early card header, footer, composer and citations. The latest evidence and numbered review are in [the second review](04-critique-2.md).
