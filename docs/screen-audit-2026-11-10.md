# Screen audit

10 Nov 2026. Mothi: "test entire app screen by screen to make it most purposeful, minimal, functional, reusable", and "u have unlimited freedom to remove or trim with valid reasons".

Method: `tests/screen-audit.mjs` opens every route at 1440px and 390px and measures it. 100 routes, 200 screens. Run against a frozen build of the app as it stood at 16:30. Numbers below are from that run unless marked "after".

## Result in 1 table

| Quality | Check | Result |
|---|---|---|
| Functional | Crashes | 0 of 200 |
| Functional | Console errors | 0 of 200 |
| Functional | Sideways scroll | 0 of 200 |
| Functional | Empty page | 0 of 200 |
| Functional | Controls with no name | 0 |
| Functional | Buttons that clip their label | 0 |
| Purposeful | Exactly 1 page title (h1) | 73 of 73 live screens |
| Purposeful | More than 1 primary action | 0 of 73 |
| Purposeful | Routes that only redirect | 27 of 100 |
| Minimal | Median screen | 119 words, 14 controls |
| Minimal | Heaviest screen | Agents Library: 208 controls, 15 times the median |
| Reusable | Controls with a design-system class | 76.8% (1,632 of 2,124) |

So the app is sound on function and on hierarchy. The gaps are weight on a few screens and 492 hand-built controls.

## Purposeful

- Every live screen has 1 title and at most 1 primary action. The `principles` suite keeps this true.
- 27 of the 100 routes the suites visit are old addresses that redirect: `/sequences`, `/opportunities`, `/today`, `/contacts`, `/for-review`, `/chat`, `/skills` and others. They are kept on purpose so old links work. They cost nothing on screen.
- 3 IA moves today removed 2 duplicate homes and 1 thin page:
  - Connectors had 3 doors (Settings, Agents Library, a redirect). It has 1: the sidebar row.
  - "Build a journey" was a second door to the automation editor. Removed.
  - Signals was a sidebar row for a feed. It is a tab of Automations.

## Minimal

The 6 heaviest screens by controls:

| Screen | Controls | Words | Note |
|---|---|---|---|
| Agents Library (`/agents/explore`) | 208 | 309 | Trimmed today, see below |
| Settings, Memory | 68 | 268 | 1 row per fact, each with edit and delete |
| Companies | 62 | 194 | A table. Controls are cells |
| Deal page | 55 | 315 | Properties are editable in place |
| Connectors | 49 | 431 | 38 app cards |
| Automations | 48 | 497 | Your automations plus templates |

**Trimmed today: Agents Library, 208 controls to 38 (after).**
- Before: with no search and no goal picked, the page listed all 59 jobs in 9 groups. Each row had 3 buttons.
- After: it shows the agents, up to 4 recommended jobs and 9 goal buttons with counts. Picking a goal or typing a search shows that goal's jobs.
- Reason: the page's job is to pick an agent or a job. The filter already existed in the search field. Listing everything made people scan 59 rows to find 1.
- Nothing was deleted. Every job is 1 click further.

**Not trimmed, with reasons:**
- Companies, Deal page: the controls are table cells and editable properties. That is the work of those screens.
- Automations: 2 sections with 2 clear jobs. Splitting templates to their own tab is an option, not a defect.
- Connectors: 38 cards is the catalog. Search and the goal filter are already there.

## Functional

Every functional check passed on all 200 screens. The suites add:

| Suite | Result | When |
|---|---|---|
| principles | 14 of 14 | frozen build |
| automations-ux | 43 of 43 | live, after the journey change |
| agents-happy | 37 of 37 | frozen build |
| ia-home | 32 of 32 | live, after the nav change |
| icon-ontology | 4 of 4 | live |
| object-names | 3 of 3 | live |
| code-hygiene | 7 of 7 | live |
| component-reuse | 7 of 7 | live |
| system | 16 of 19 | frozen build |

Open on function:
- **system, 3 failures.** 2 were from today's work and are fixed, not yet re-run: the card title button was 20px tall, and a 12px sub line in the Jobs table was weight 500. The third, the Review column not being full width, is older and untouched.
- **e2e-automations, 9 failures.** Not triaged. At least 1 comes from the Home rebuild, which removed the "Full brief" link that test clicks.
- **a11y in light and dark: 17 of 19 on the frozen build.** 3 causes:
  - The primary button is white text on green-400 (#05A64D): 3.2:1, and 4.5:1 is the floor. 639 instances. Green-400 was Mothi's pick on 10 Nov, so this is his call. Green-500 would give 4.87:1.
  - Dark mode, the selected line tab: 4.11:1. Fixed after the run: it now uses the green text token.
  - The canvas library's credit link was 14px tall. Fixed after the run: 24px.
- **Agent faces.** In the test browser the agent photos show as broken images. They load from gravatar.com, which the test machine cannot reach. Not confirmed as a bug for real users. A fallback to the drawn face would remove the risk.

## Reusable

76.8% of controls on live screens carry a design-system class. The 492 that do not are concentrated:

| Screen | Hand-built controls | Classes |
|---|---|---|
| Agents Library | 76 of 208 before, 18 of 38 after | `explore-open`, `spec-card`, `explore-rec`, `mate-open` |
| Connectors | 38 of 49 | `plugin-catalog-card`, `plugin-catalog-who` |
| New team thread | 14 of 19 | `message-pick-row`, `mode-pill` |
| Deal page | 10 of 55 | `record-page-value`, `provenance-mark` |
| Data model settings | 9 of 48 | `crm-settings-definition` |
| Meeting page | 7 to 8 | `meeting-prep-src`, `meeting-stamp` |

Moved onto shared components today:
- Automations list and Templates: 1 `ActionCard` (new, `components/Cards.jsx`).
- Automation runs: the shared `DataTable`.
- 3 tab strips and 1 switch: the shared `Tabs` and `Toggle`.
- Home lists: `ListCard` (new, `components/List.jsx`).

The `component-reuse` suite holds the line: 0 hand-built tab strips, switches or select boxes, and ceilings on the rest that can only go down.

## Next, in order of value

1. **Connectors cards onto `ActionCard`.** Done later the same day: 37 cards, 38 hand-built controls down to 1. The catalog now matches Automations.
2. **Agent cards (`spec-card`, `mate-open`, `explore-rec`) onto `ActionCard` or `ListCard`.** 18 controls on the Library.
3. **Triage the 9 e2e-automations failures.**
4. **Face fallback** when the photo does not load.
5. **Record page values** (`record-page-value`): 1 shared editable-value component for deal, company and person pages.

## Not covered

- Screens behind a dialog or a multi-step flow, beyond what the flow suites click through.
- Whether each screen is the right screen to have. That needs real users, not a crawler.
