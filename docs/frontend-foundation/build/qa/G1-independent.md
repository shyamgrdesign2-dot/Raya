# Independent Phase 1 review

Reviewed the isolated Phase 1 build and the G0 test log on 7 December 2026. This review did not edit source, change the test clock in the running gate, or stop any of the build processes.

## Foundations and iconography

- The in-app route uses the approved foundations HTML and the Phase 1 palette. All nine section IDs, the reading rail, controls, color ramps and type specimen reproduce the approved page. The Foundation report covers four widths and two themes, with no page overflow, stray generated markup or browser errors.
- Inspected overview, color, typography, iconography and components in both light and dark at 1440 and 390. Manrope and Geist Mono are available locally. The typography specimen shows a slashed zero, aligned numeric examples and the expected text weights. Explanation code is intentionally rendered in code specimens.
- The phone index and button matrix deliberately use contained horizontal scrolling. Their cut edges do not create page overflow.
- The standalone registry proof shows 164 semantic names, all three variants, the current boxed close and vertical solid overflow. The unavailable Pro catalog is documented in the build log. Existing legacy Home avatar failures also appear in the same-origin baseline and derive from the capture harness's empty responses to external image hosts.

## Findings on reviewed evidence

| Severity | Finding | Evidence |
|---|---|---|
| S2 | The approved-era static icon helper still produces a horizontal overflow mark inside the in-app foundations iframe, even though the Phase 1 registry and its contact sheet already use vertical dots. | `foundations/icons-1440-light.png` and the overflow button in `components-1440-light.png`. |
| S2 | The visible spec still says the icon strokes are 1.5 on a 24px grid. The in-app badge says Palette v4 although the current values are v4.2.1. The copied specimen should teach the current constraints. | `foundations/icons-1440-light.png` and `foundations/overview-1440-light.png`. |
| S2 | At 1440 dark the neutral swatch for “border strong solid” renders one line outside its rectangle. The approved-era counterpart fits at 1440 light. | `foundations/color-1440-dark.png`. |

## Font swap and route captures

The G1 light and dark manifests each record 48 captures from 12 routes at four widths, with zero browser console errors and zero page overflows. I inspected Home in both themes at 1440 and 390, the 390px dark Pipeline table and a 1440px light deal. All retain the baseline layout at the new font metrics. In the two sampled sizes, browser-computed styles and local font readiness confirm that Home's body and headings changed from Plus Jakarta Sans in G0 to Manrope in G1. The G1 foundations body and headings resolve to Manrope and its numeric font specimen resolves to Geist Mono. A legacy Home keyboard hint still specifies Plus Jakarta Sans explicitly.

## G0 verification

The first four suites match the baseline exactly: flows 61/61, sweep 2/2, migrate 8/8 and tiers 21/21, with zero console errors. The a11y stage evaluates 493 route/axe cases before writing the first phase of output. The a11y suite completed at 18/19 with zero console errors. The staged runner then began controls, which remained in progress at the time of this review.

The raw baseline log contains both current axe rule IDs. `scrollable-region-focusable(2)` is unchanged and cites the same 390px team table. The baseline summary omits this second rule. Legacy `color-contrast` records 305 nodes in the live gate compared with 207 in the baseline. The existing fallback green-button contrast remains 3.19:1. Dark contrast passes in both the baseline and the gate.

The difference of 98 aligns with the existing time-gated meeting card in the desktop rail across the 98 repeat-session routes. `src/components/Shell.jsx` renders a green `.upcoming-meeting-join` button when `nextMeeting` returns an event, and the baseline fixture derives the event's timestamp from local hour and `Date.now()`. The same-clock 52-shot comparison is pixel-identical. On the live G0 preview I froze the browser clock at 14:00 and 17:00 local time. At 14:00 the Acme security review card was absent on Home, Brief, Review, Accounts and Team. At 17:00 it was present on all five and the action had a computed background of `rgb(5, 166, 77)`. axe explicitly reported `.upcoming-meeting-join` on Brief and Accounts. This supplies direct evidence that the current count difference comes from time-dependent coverage of the existing contrast defect.

## Final recheck

The updated light and dark 1440 and 390 captures show vertical overflow dots, one-pixel specimen strokes, the v4.2.1 label and contained border swatch text. All eight viewport checks stayed clear of page overflow, browser errors and accidental markup. In the checkout, the build, strict TypeScript, style and TypeScript lint all passed, along with the 620 contrast pairs and 164 registry names in three variants.
