# Phase 0 regression comparison

Chrome completed all 14 suites from `node tests/run.mjs` on the isolated pre-token Phase 0 build. Compare the [full run](test-suite.log) with the [untouched baseline](../baseline.md). The same six suites reported pre-existing failures. All failing check names were present in the baseline. The controls suite, which completed in its isolated baseline retry, also completed in the full Phase 0 run.

| Suite | Phase 0 |
|---|---:|
| Flows | 61/61 |
| Sweep | 2/2 |
| Migrate | 8/8 |
| Tiers | 21/21 |
| Accessibility | 18/19 |
| Controls | 7/7 |
| System | 14/19 |
| Record flows | 100/111 |
| Work flows | 76/81 |
| Data flows | 68/72 |
| Footer flows | 68/70 |
| Tabs | Passed |
| Agent flows | 37/37 |
| Focus rings | 3/3 |

The accessibility failure reports the two existing axe rule IDs. The meeting link accounts for the larger number of nodes covered by the contrast failure, as recorded in the [independent review](../G1-independent.md). The [matched visual comparison](visual-verification.md) held clock and seed constant and matched all 52 screenshots.
