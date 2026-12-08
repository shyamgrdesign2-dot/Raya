# Raya Phase 6 pre-cutover checks

8 December 2026. Candidate built from the working tree on `Shyam_Design` at `c0782c6`. **Hold cutover.** The current Home bundle, chart chunk, cold first render and full compatibility gate exceed the Phase 6 acceptance criteria. The live review remains at [4192](http://127.0.0.1:4192/?ui=shell,home,inbox,agents,deals,companies,people,leads,events,records,tasks,meetings,connectors,artifacts,knowledge,activity,automations,threads,settings,chat,onboarding,auth,import,journeys,job-settings,custom-records#/home).

## Compatibility

The 14 registered suites ran against the same compiled preview in parallel groups. The flag-off comparison used a separate browser fixture. The standard runner also rebuilt and passed a focused account and migration repeat.

- Production build, TypeScript and lint passed. [Build log](logs/build.log) · [TypeScript log](logs/types.log) · [Lint log](logs/lint.log)
- The all-flags workspace passed **496/496 route and layout cases**, with zero axe WCAG A or AA findings. Chrome checked desktop at 1440 × 900 and mobile at 390 × 844 in light and dark. [Route matrix](route-matrix.json)
- The focused suites passed **30/30** workspace and entry interactions, **76/76** record checks, **86/86** work flows and **69/69** account and footer checks. State persistence passed lifecycle flush, cross-tab conflict, quota recovery and private form recovery. [Workspace actions](logs/raya-cutover-actions.log) · [Records](logs/raya-record-cutover.log) · [Work](logs/flows-work.log) · [Account](logs/recheck-flows-footer.log) · [Persistence](logs/raya-persist.log)
- Flag-off core flows passed **61/61**. This was a compatibility comparison on the candidate build. The original [baseline](../baseline.md) and [Phase 0 regression comparison](../G0/regression-comparison.md) document older suite failures.

| Original suite | Current result before removal |
| --- | --- |
| Core flows | All flags improved from 16/61 to 35/61 after binding current auth actions. All 15 start-free provider and destination cases passed. The flag-off run passed 61/61. The older sign-in return, invite, onboarding, approval, hire and settings assertions still need reconciliation with their modern counterparts. |
| Record flows | All-flags runner stops at the old Home approval drawer selector. Flag-off reached 100/111, with the same saved-view and edit checks seen in the historical baseline. The current record suite passed 76/76. |
| Data flows | 64/72 after updating the import history key and toast selector. Import write, reload and Undo pass in the modern record suite. Inline creation of a custom field during mapping is currently legacy-only. Stage configuration and the old API link expectation still need parity review. |
| Work flows | 86/86 |
| Account and footer | 69/69 after restoring the tracked adapter's missing test module. |
| System | 5/19 after updating the sidebar assertion. The new collapsed rail check passed. The old suite's type, radius, spacing and divider rules still assume older design contracts. Its contrast heuristic parses modern CSS colors as RGB and ignores compositing. |
| Migrate, tiers, agents, focus, sweep | Completed with passing results. |
| Tabs | Process passed. Some old geometry selectors returned undefined, so these assertions need current bindings. |
| Legacy accessibility | Axe had zero violations across the 98-route light and dark sweeps. Scripted checks reported a duplicate Settings title on the Developers alias, then aborted at the retired Agents menu selector. |
| Controls | The unmodified runner timed out in Settings. Six shards using rendered-page readiness let the suite report coverage and errors. Navigation still timed out after Settings, and some shards found legacy selectors with no matching modern controls. The controls gate remains open. |

The seven original suites with a zero exit status before rechecks were `sweep`, `migrate`, `tiers`, `flows-work`, `tabs-jump`, `agents-happy` and `focus-rings`. The account repair added a further passing suite. The standard runner passed the focused `flows-footer migrate` rerun. The full runner remains red. [Run logs](logs/)

## Performance

Five cold Home loads per build and five trusted browser interactions per operation. Headless Chrome 158.0.8127.108 at 1440 × 900 with 4× CPU throttling, HTTP cache disabled and local fixture storage. Browser paint timings include background QA load on the machine. The preserved Phase 0 artifact is the pre-token G0 build from `dist-g0-fixed`. FCP and LCP had the same values in these captures.

| Gate | Measured | Result |
| --- | --- | --- |
| Home JavaScript ≤ 200 kB gzip | 688.81 kB loaded, including a 641.55 kB entry. Phase 0 loaded 484.23 kB. | Fail |
| Route chunks ≤ 80 kB gzip | `CartesianChart` is the only emitted non-entry JS chunk above budget at 99.14 kB. | Fail |
| First render compared with Phase 0 | Median FCP 1,708 ms all flags, 868 ms with flags off on the same build, and 544 ms in Phase 0. | Fail |
| Approve < 200 ms | 56 to 80 ms, median 72 ms. | Pass in lab |
| Stage move < 200 ms | 104 to 144 ms, median 136 ms. | Pass in lab |
| Cell edit < 200 ms | 136 to 176 ms, median 144 ms. | Pass in lab |
| State blob < 2 MB | 46,688 bytes for the seed Home fixture. | Pass for fixture |

The interaction measurements use Chrome Event Timing from trusted clicks or keystrokes. Each action confirmed its expected write in local storage. These are local operation samples. Field INP and larger workspaces need their own measurements. [Candidate measurements](performance/performance-recheck.json) · [Phase 0 measurements](performance/performance-phase0.json)

## Palette audit

- **Pass.** The v4.2.1 declaration comparison and all 620 WCAG and APCA pairs passed under the documented exception policy. The six dark placeholder and tertiary text pairs retain the existing APCA exceptions and still meet their WCAG threshold. [Token check](logs/contrast.log)
- **Pass in tested states.** The 496 routed cases and 20 open or hovered states had zero axe contrast findings. The open-state matrix covers sidebar selection, profile menu, workspace search, notifications and the Settings drawer in all four theme and size combinations. [Open-state color values and violations](palette/open-states.json)
- **Surface exception.** The dark Profile menu uses the legacy blue-black `#06080D` on desktop and mobile. It passes contrast, but the fill departs from the neutral dark palette. The search, notifications and Settings drawer resolve to the intended neutral `#171717`. [Dark Profile capture](screenshots/profile-menu-1440-dark.png)
- Computed Home values use `#FAFAFB` for the light workspace and white for light chrome. Dark workspace is neutral `#0A0A0A` and dark chrome is neutral `#171717`. The primary green tokens resolve to `#097028` in light and `#0D762F` in dark. Ask Raya uses the approved gradient fills in both themes. [Computed values](performance/performance-recheck.json)
- The Phase 6 route snapshot includes 34,078 elements across 98 routes. The pre-rebuild snapshot uses positional DOM keys. Only 93 keys matched after the structural rebuild and all 93 values were unchanged. The earlier nine hover and menu states use retired sidebar selectors and were replaced by direct current-state captures. Positional diff coverage is too small for a pixel-equivalence claim. [Baseline comparison](palette/comparison.json) · [Compressed current snapshot](palette/phase6-candidate.json.gz)

### Screenshots

| State | Desktop light | Desktop dark | Mobile light | Mobile dark |
| --- | --- | --- | --- | --- |
| Home | [1440](screenshots/home-1440-light.png) | [1440](screenshots/home-1440-dark.png) | [390](screenshots/home-390-light.png) | [390](screenshots/home-390-dark.png) |
| Deals table | [1440](screenshots/deals-table-1440-light.png) | [1440](screenshots/deals-table-1440-dark.png) | [390](screenshots/deals-table-390-light.png) | [390](screenshots/deals-table-390-dark.png) |
| Profile menu | [1440](screenshots/profile-menu-1440-light.png) | [1440](screenshots/profile-menu-1440-dark.png) | [390](screenshots/profile-menu-390-light.png) | [390](screenshots/profile-menu-390-dark.png) |

## Reproduce

Start a compiled preview on a dedicated port. From the project root, set `BASE`, `CHROME`, `PUPPETEER_CORE` and the flags using the [harness instructions](../HARNESS.md). The following probes write to `tests/.artifacts/` by default.

```sh
node tests/raya-contrast.test.mjs
node docs/frontend-foundation/build/qa/phase6-closeout/audit-open-states.mjs
PERF_DIST=/path/to/candidate/dist node docs/frontend-foundation/build/qa/phase6-closeout/measure-performance.mjs
```

Point `BASE` and `PERF_DIST` to the preserved G0 preview to repeat the baseline. Set `PERF_BASELINE=1` and use a separate `PERF_OUT` filename. For additional screenshots and checks, use the modern route matrix in the harness. Set `RAYA_CONTROLS_SHARD` to one of `0:0`, `0:1`, `1:0`, `1:1`, `2:0` and `2:1` to reproduce controls in separate workers. Each browser configuration covers both route halves, and each shard prints counts as well as its assertions.

## Before legacy removal

1. Complete modern workflow coverage for the remaining failures in the compatibility runner. Preserve independent flag-off checks while both paths ship.
2. Bring cold Home JavaScript and the chart chunk within budget. Recheck cold first render against the same Phase 0 artifact and repeat the trusted input pass after bundling changes.
3. Bring the dark Profile menu onto the neutral surface token during the next authorized UI pass, and repeat the open-state audit.
4. Bring the resulting gate report back for review before changing defaults, deleting any legacy UI or enabling preflight. Keep the hash-link compatibility plan in [PLAN](../../../PLAN.md#12-phased-roadmap).

## Later working-tree snapshot

Home, composer and top-bar changes appeared in the Raya checkout after the original candidate was staged. A separate local build rechecked the snapshot taken at 10:55 IST. Further style edits appeared during that run, so the later results apply to the captured snapshot. The review server on port 4192 and the full historical runner results above still refer to the earlier candidate. All edits from this QA pass were limited to tests and documentation.

- Build and TypeScript passed. Stylelint reported **89 errors** in the newly edited composer, top-bar and Home styles, including hardcoded palette values. [Build](later-snapshot/build.log) · [Stylelint](later-snapshot/lint.log)
- Route and layout checks passed **496/496**. Axe flagged **0** cases. [Latest matrix](later-snapshot/route-matrix.json)
- 16/16 production layout cases passed for Home and Chat at the four layout-lint widths in light and dark. The small-screen visual review still shows the widened wordmark close to the search icon. [Layout lint](later-snapshot/layout-lint.log)
- The workspace interaction recheck reported **30/30 passed, console errors 0**. [Interaction log](later-snapshot/cutover-actions.log)
- Latest Home JavaScript totals **688.83 kB gzip** with a **641.32 kB** entry. Median first contentful paint was **2,276 ms** across 5 loads at 4× CPU throttling. [Performance measurements](later-snapshot/performance.json)
- The latest interaction maxima were approve 144 ms (5 samples), stage move 208 ms (5 samples), cell edit 240 ms (5 samples). The gate is below 200 ms. [Event Timing](later-snapshot/performance.json)
- Quiet repeat at 4× CPU, after the other checks completed: approve 40, 80, 40 ms | stage move 72, 128, 144 ms | cell edit 104, 88, 128 ms. [Quiet repeat](later-snapshot/performance-quiet.json)
- The quiet median FCP is **1,132 ms** for the 10:55 candidate and **704 ms** for Phase 0, with 3 and 3 samples respectively. [Phase 0 quiet repeat](later-snapshot/performance-phase0-quiet.json)
- **20/20** open state checks completed without a contrast finding. Dark Profile background still resolves to `rgb(6, 8, 13)`. [Open-state values](later-snapshot/open-states.json)
- The latest color snapshot covers **98 routes** and **34,044 elements**. [Snapshot comparison](later-snapshot/colour-comparison.json)
- [Latest Home desktop light](later-snapshot/home-1440-light.png) · [Latest Home mobile dark](later-snapshot/home-390-dark.png)
