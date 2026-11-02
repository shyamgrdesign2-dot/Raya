# Raya app tests

Browser tests with puppeteer-core and the local Chrome. No test framework.

## Run

```
npm test                      # build, vite preview on :4175, all 5 suites, stop
node tests/run.mjs a11y       # 1 suite (also: flows, sweep, migrate, tiers)
BASE=http://localhost:5175/ node tests/flows.test.mjs   # against the dev server
npm run density               # word counts + 1440 and 390 screenshots
```

Paths can be overridden: `PUPPETEER_CORE` (puppeteer-core ESM entry), `CHROME` (browser binary), `PORT` (preview port).

## Suites

| File | Checks |
|---|---|
| `flows.test.mjs` | At 1440 and 375: Start free with Google, Slack and Telegram link flows, with and without `next`; outside `next` lands on Home; signed-out deep link survives sign-in; invite joins as Member; landing prompt in the hash prefills Home once, unsent; Getting started order; Home chips; Ask Raya opens a chat with a reply; hire from Explore; approve a CRM update on Home; first approval shows the invite prompt once; team thread hands off; write rules page; kill switch pause and resume; plans price and no horizontal scroll; add credits; Vault confirm; connectors Manage; settings search |
| `sweep.test.mjs` | 56 hash routes, repeat and new user, at 1440 and 390: 0 console errors, no horizontal scroll at 390, no banned words (agent, OK, em dash, !, reference product names) in text, tooltips, labels or placeholders |
| `migrate.test.mjs` | Seed 5 blob: pending close-date sample moves to Northstar Bio, Pilot; approved one stays on Acme; seed 6 after load; null amount and null org size render |
| `tiers.test.mjs` | Lead teammates Vad and Arjun first with badges; 10 specialists; grid 3 columns at 1440, 1 at 390; Request a teammate opens the custom job; Arjun links to Write rules; leads first on Team and sidebar; "Vad sent this to Sachin" only on a routed ask; Switch hands the ask over |
| `controls.test.mjs` | Every route, repeat and new user at 1440, repeat at 390: sortable headers sort both ways, Select all and Clear, Fields hides and shows a column, search narrows and clearing restores, every dropdown opens in view and shows the pick (or a toast says why not), filter chips mark the pick, more menus open and close with Escape |
| `a11y.test.mjs` | WCAG 2.2 AA: axe-core (wcag2a to wcag22aa) on every route, both users, 1440 and 390, plus signed-out screens; skip link, 1 h1, landmarks, unique titles, route announcer, focus ring walk, Esc and focus return, dialog trap, reflow at 320 and 200%, text spacing, reduced motion, profile form autocomplete and errors, Help placement, face names, toast live region, non-drag board move. Violations go to `.artifacts/axe.json`. See docs/accessibility.md |
| `focus-rings.test.mjs` | 1 focus ring per field on every route at 1440: no field draws its own ring inside a box that rings too, no ring hidden under its field, every table cell editor shows a ring (deals, companies, people). Box list: styles/focus.css |

Each suite prints PASS or FAIL per check and exits 1 on any failure or console error.

## Files

- `lib.mjs`: launch, page, go, state helpers, `suite()` reporter.
- `run.mjs`: build, preview, run, stop.
- `density.mjs` and `density-before.json`: the text density audit (docs/text-density-audit.md).
- `.artifacts/`: screenshots and density output. Gitignored.
