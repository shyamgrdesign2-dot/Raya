# All-flags regression review

8 December 2026. The compiled Raya workspace is open on the [live preview](http://127.0.0.1:4192/?ui=shell,home,inbox,agents,deals,companies,people,leads,events,records,tasks,meetings,connectors,artifacts,knowledge,activity,automations,threads,settings,chat,onboarding,auth,import,journeys,job-settings,custom-records#/home). The preview uses the verified build and all page flags. The legacy routes and styles remain in the checkout.

## Route and accessibility checks

The final headless Chrome pass visited 123 routes, including historical aliases and the current workspace pages, across 1440 × 900 and 390 × 844 in light and dark. All 492 cases passed. Each case checked the main heading, title, active navigation, overflow and browser errors. Axe found zero violations in the checked WCAG A and AA rules. The final pass captured 188 images of 47 states and checked for unexpected persistence warnings after loading its fixture.

| Mode | Result | Full machine report |
| --- | --- | --- |
| Desktop light | 123/123 | [Results](routes/1440-light/results.json) |
| Desktop dark | 123/123 | [Results](routes/1440-dark/results.json) |
| Mobile light | 123/123 | [Results](routes/390-light/results.json) |
| Mobile dark | 123/123 | [Results](routes/390-dark/results.json) |

The pre-fix build passed 470/492 layout cases and had axe findings on 138 cases. The initial layout count included intentionally scrolling table regions. The final check treats a control as overflowing only if the document or the control's containing region actually extends outside the viewport. The sidebar contrast failure affected many pages. The final design uses the approved quiet foreground and checks dark text on Knowledge, Journeys and Privacy.

## Interaction checks

- The compiled build passed 30/30 cross-workspace interactions. They cover sign-in return links, invitation, private job visibility, notification focus, scoped Inbox and historical Automation links, and the editor's zoom controls. [Run log](actions/run.log)
- Records passed 56/56 layouts and 20/20 interactions. The route now restores the Deals saved view and returns keyboard focus after closing a peek. Mobile role controls fit the record. [Records review and screenshots](records/REVIEW.md)
- Tasks, Meetings, Agents, Activity, Automations, Threads and Journeys passed the focused workflow checks. The current shared workflow suite passed 86/86 checks and Agent tiers passed 21/21 with the flags on and off. Private jobs stay out of shared work, Activity uses the billed run ID, and New thread opens the modern composer. [Workflow review and screenshots](workflows/REVIEW.md)
- Account, Settings, first run and collections passed their focused checks. Theme controls agree, Getting started restores, team actions stay reachable and drawers return focus. Provider and account workflows use local fixtures. [Account and collections review and screenshots](entry/REVIEW.md)
- Production build, TypeScript, lint and 11 navigation and run-reversion unit checks passed. Production layout lint passed 96/96. The original runner passed its migration, tiers, focus and tab checks on the compiled candidate. [Build sizes](logs/build-release-v3.log) · [Layout lint](logs/release-layout-lint.log) · [Runner](logs/runner-smoke.log)

## Review screenshots

| Page | Desktop light | Desktop dark | Mobile light | Mobile dark |
| --- | --- | --- | --- | --- |
| Home | [Light](routes/1440-light/home-1440-light.png) | [Dark](routes/1440-dark/home-1440-dark.png) | [Light](routes/390-light/home-390-light.png) | [Dark](routes/390-dark/home-390-dark.png) |
| Deals table | [Light](routes/1440-light/deals-table-1440-light.png) | [Dark](routes/1440-dark/deals-table-1440-dark.png) | [Light](routes/390-light/deals-table-390-light.png) | [Dark](routes/390-dark/deals-table-390-dark.png) |
| Agents | [Light](routes/1440-light/agents-1440-light.png) | [Dark](routes/1440-dark/agents-1440-dark.png) | [Light](routes/390-light/agents-390-light.png) | [Dark](routes/390-dark/agents-390-dark.png) |
| Automation editor | [Light](routes/1440-light/automation-editor-1440-light.png) | [Dark](routes/1440-dark/automation-editor-1440-dark.png) | [Light](routes/390-light/automation-editor-390-light.png) | [Dark](routes/390-dark/automation-editor-390-dark.png) |
| Threads | [Light](routes/1440-light/threads-1440-light.png) | [Dark](routes/1440-dark/threads-1440-dark.png) | [Light](routes/390-light/threads-390-light.png) | [Dark](routes/390-dark/threads-390-dark.png) |
| Settings | [Light](routes/1440-light/settings-1440-light.png) | [Dark](routes/1440-dark/settings-1440-dark.png) | [Light](routes/390-light/settings-390-light.png) | [Dark](routes/390-dark/settings-390-dark.png) |

The build and screenshots had two rounds of implementation and visual review. The checks covered card status hierarchy, toolbars, collapsed navigation, table boundaries, control fit, dark surfaces and modal placement. The targeted fixes were rechecked after compilation.

## Cutover criteria still open

The [original QA baseline](../baseline.md) records existing failures in six suites. On all flags, older checks in `flows`, `flows-records`, `flows-data` and `system` still target superseded auth, approval, import and page markup. The original `controls` run timed out. The final matrix and scoped accessibility checks cover the contrast failures reproduced by the older runner. Updated account, agent, work and tier checks exercise the modern routes. The original runner has yet to pass end to end with all flags. [Pre-fix runner results](reference/suite-results.tsv)

The compiled entry JavaScript is 631.64 kB gzip. The plan sets a 200 kB gzip budget for Home. First-render and interaction performance budgets still need a gate run. Preview review, suite migration and performance are the next cutover steps before removing the legacy UI.
