# Independent Phase 2 gallery review

Chrome tested the production gallery at `http://127.0.0.1:4179/#/ds`, using the `design-system-C-vbrKOr.js` bundle. Eight cases covered light and dark, default and compact, at 1440 and 390. The interaction and accessibility report contains 40 axe scans, 38 matrix screenshots, and the corresponding geometry. The separate mobile probe includes two additional screenshots and a full measurement record.

## Verified in the first production bundle

- There were zero browser console warnings or errors, uncaught page errors, or failing local HTTP responses.
- All eight resting galleries and open range popovers passed axe. Neither the whole page nor the gallery scrolled horizontally. Range overlays, source previews and source cards fit the viewport. The range picker applied two days, the single and month pickers focused their first date or month and returned focus on Escape, and the action menu entered its item and returned focus on Escape. Card Apply exposed an Undo with a countdown and Undo restored the pending card.
- The second month is present at 390. A 330px scroll in the calendar body revealed it while Apply stayed visible.
- Northstar's header uses the 6% top-corner wash. The neutral source card uses 2.5% in both themes and its title stays readable at 390 in both densities.

## First-bundle findings for recheck

| Severity | Finding | Evidence |
|---|---|---|
| Serious axe finding | The open More actions menu hides the whole app from assistive technology while focusable elements remain under `#root`. Axe reports `aria-hidden-focus` in all eight cases. The open state also raises `landmark-one-main`, `page-has-heading-one` and `region` best-practice alerts. | `report.json`, `light-default-390-menu.png`. |
| S2 | The selected range's input content scroll width was 185px and the trigger had only 156px of visible input width at 390 and 1440. The end year visibly clipped. The range mode now has a responsive 17rem preferred width in the staged code. | `mobile-details.json`, `light-default-390-menu.png`. |
| S2 | Enter adds the source card to the page, but the original citation keeps focus and its preview remains open. At 390 the new source starts at y=988 in an 844px viewport, so it cannot be seen without scrolling. | `light-default-390-source-activation.png`, `mobile-details.json`. |
| S2 | At 390 the Source column is 48px wide and its heading text ends 3.36px beyond the right edge of the cell. | `mobile-details.json`. |
| Moderate best practice | The portaled citation hover detail raises axe `region` while open, including after navigation in this bundle. | `report.json`. |

## Range width recheck

The staged component shows the full selected range at 320, 390 and 1440. Chrome measured 218px for the input's client and scroll widths in all three, with zero page overflow. TypeScript, ESLint and Stylelint passed for the owned files. The fixture measurements and captures are in `width-fix.json` and `width-fix-*.png`.

## Second production bundle

The recheck ran against `design-system-C4t0dMUv.js`. It repeated all eight combinations and 40 axe scans. There were zero serious axe findings, browser console warnings or errors, uncaught browser errors, failing local requests, or horizontal page overflows. The open menu no longer hides the app. Only moderate `region` alerts remain for portaled menu and citation previews.

The selected range fits all eight cases in the production gallery. The Source table heading fits at default density and remains entirely visible at compact 390, where the measured text extends 0.69px into the spare cell edge. Activating a citation closes its preview and reveals the whole selected source inside the 390 viewport.

The new focused source section inherits a square, 2px bright green outline around the entire card. This is a visual S2 under rule 26. The focus ring should hug the source title while keeping the new scroll and focus behavior. [Dark compact 390 evidence](final/dark-compact-390-source-card.png) · [Second bundle report](final/report.json).

## Verified release bundle

The review passed across all eight configurations on `design-system-INswJDUd.js`. The selected ranges fit in both densities. The Source heading is fully readable, with a 0.69px cell overhang at compact 390. Activating a citation closes the preview, reveals the selected source and moves focus to its title. A 1px focus ring hugs that title and the enclosing section draws no outline. The focused captures show this in light and dark on the compact 390 layout.

The gallery produced zero serious or critical axe findings across 40 scans, zero browser console warnings or errors, zero uncaught page errors, and zero failing local responses. The open menu and citation previews can still report the moderate `region` best-practice alert because they render in a portal. No showstopper remains in the reviewed gallery. [Verified summary](verified/summary.json) · [Light source focus](verified/light-compact-390-source-focus.png) · [Dark source focus](verified/dark-compact-390-source-focus.png).

Escape restored focus in all 24 calendar and dropdown checks after their close handlers completed. The first timing probe could sample the active element before those handlers ran. [Focus return checks](verified/control-focus.json).

## Frozen release with the live state gallery

The `index-B4FLVkTX.js` pass covered light and dark at 390 and 1440, including both densities. The citation trigger links to a named tooltip, and opens the source with the 1px ring on its title. The six empty states, recovery actions, four static skeleton layouts, six loader states, reconnect action, Review changes dialog and Sync history sheet worked in all four cases. Overlays fit the viewport. All four cases logged zero browser console warnings or errors, uncaught errors, and failing local responses.

Axe reports serious light-mode color contrast on inactive tabs in the new gallery. Their composited foreground `#8a8a93` against `#f1f1f5` measures **3.03:1** at 13px, below **4.5:1**. The dark cases have no serious axe findings. The inactive light text currently applies 60% foreground opacity. [Frozen gallery report](frozen/gallery.json) · [Tab measurement](frozen/light-inactive-tab-contrast.json) · [Light gallery capture](frozen/light-default-1440-states.png).

## Final release recheck

The tab contrast correction passed on `index-Cg219eDI.js`. The recheck repeated all four live gallery configurations and 16 axe scans. There were zero serious or critical violations, console warnings or errors, uncaught page errors, and local HTTP failures. The named citation tooltip still raises axe's moderate landmark best-practice alert while open. The Source title received the 1px keyboard focus ring in every case. The corrected active and inactive tabs were distinct and readable in both inspected light-width captures. [Final release summary](final-release/summary.json) · [Light desktop](final-release/light-default-1440-states.png) · [Compact phone](final-release/light-compact-390-recovered-states.png).
