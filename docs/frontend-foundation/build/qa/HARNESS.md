# Browser test harness (this machine)

`tests/lib.mjs` loads puppeteer-core from `PUPPETEER_CORE` (its default is another user's npx cache path) and Chrome from `CHROME`.
Do not edit those defaults. Set the two variables instead.

## Setup (done once, 7 Dec 2026)

- `puppeteer-core` is a devDependency pinned at exactly `25.16.0` (`npm install --save-dev --save-exact puppeteer-core@25.16.0`).
  25.16.0 is the newest copy already used on this machine (npx cache) and is weeks old. Chrome here is 158.0.8127.108.
- From puppeteer-core 25 the ESM entry is `lib/puppeteer/puppeteer-core.js`. The old `lib/esm/puppeteer/puppeteer-core.js`
  path (named in older notes and in the `lib.mjs` default) does not exist in 25.x. Use the path below.

## Environment (paste into the shell before any test command)

```sh
cd /Users/shyamsundar/Documents/work-tp/raya-app
export PUPPETEER_CORE="$PWD/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js"
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```

Smoke check (prints the Chrome version):

```sh
node --input-type=module -e "const {default:p}=await import(process.env.PUPPETEER_CORE); const b=await p.launch({executablePath:process.env.CHROME,headless:'new'}); console.log(await b.version()); await b.close()"
```

## Ports

- `5175` is the user's dev server (`npm run dev`). Never stop it, never run suites against it unless a suite cannot run on a preview build.
- `tests/run.mjs` runs `vite build`, then `vite preview --port $PORT --strictPort` (default `PORT=4175`), runs its 14 suites with
  `BASE=http://localhost:$PORT/`, then kills the preview. It never touches 5175. Always pass a free port from 4176 to 4180.
- 4177, 4178, 4181 and 4182 were already taken by other local processes on 7 Dec 2026 (`lsof -iTCP -sTCP:LISTEN -P | grep 41`).
  Check before picking one. `--strictPort` makes a collision fail fast instead of moving to another port.

## Commands

Full suite (the 14 in `tests/run.mjs`), on its own preview:

```sh
PORT=4176 node tests/run.mjs                 # or: PORT=4176 npm test
PORT=4176 node tests/run.mjs a11y flows      # only these
```

Every other suite needs a running preview of the same build:

```sh
npx vite build
npx vite preview --port 4179 --strictPort &  # note the PID, kill it when done
node docs/frontend-foundation/build/qa/run-each.mjs http://localhost:4179/ <outDir> --skip-runmjs   # the 34 others, one at a time
node docs/frontend-foundation/build/qa/run-each.mjs http://localhost:4179/ <outDir> --only lines,tokens
BASE=http://localhost:4179/ node tests/lines.test.mjs                                               # a single file by hand
```

`run-each.mjs` writes `<outDir>/<suite>.log` and `<outDir>/results.json` (status, exit code, seconds, summary line, first FAIL lines).

Snapshots (write to `tests/.artifacts/colours/<name>.json` and `tests/.artifacts/layout/<name>.json`, gitignored):

```sh
BASE=http://localhost:4179/ node tests/colour-snapshot.mjs <name>
BASE=http://localhost:4179/ node tests/layout-snapshot.mjs <name>
node tests/colour-snapshot.mjs --diff baseline <name>
node tests/layout-snapshot.mjs --diff baseline <name>
```

The baseline copies live in `docs/frontend-foundation/build/qa/baseline/`. To diff a later run against them, copy them back first:
`cp docs/frontend-foundation/build/qa/baseline/colours-baseline.json tests/.artifacts/colours/baseline.json` (and the layout one
to `tests/.artifacts/layout/baseline.json`).

Screenshots of the 12 key routes at 1440x900 and 390x844, light mode, seeded repeat user:

```sh
node docs/frontend-foundation/build/qa/capture.mjs http://localhost:4179/ <outDir>
node docs/frontend-foundation/build/qa/capture.mjs http://localhost:4179/ <outDir> --widths 1366x768,1024x768 --theme dark
```

Density (word counts, writes `tests/.artifacts/density-after.json` and screenshots; no BASE default other than 5175, so set it):

```sh
BASE=http://localhost:4179/ npm run density
```

## Notes

- `lib.mjs` emulates `prefers-color-scheme: light` on every page and answers requests to other hosts with an empty body, so Google
  Fonts never load in tests (Plus Jakarta Sans falls back to the system sans). Screenshots therefore show the fallback face.
- Suites are long (a11y, controls, sweep visit 100+ routes at 2 widths). Run one capture or suite set at a time per preview port when
  timing matters; parallel Chrome instances make the slow-navigation retry in `go()` fire more often.

## All-flags regression

Run against a compiled local preview. `RAYA_TEST_UI=all` derives the flag list from the app. Without this variable, the original runner still tests the flag-off defaults. The route matrix includes the full route inventory, alias navigation, visible viewport checks and axe WCAG A/AA checks. Default captures are 1440 × 900 and 390 × 844 in light and dark.

```sh
export BASE=http://127.0.0.1:4179/ RAYA_TEST_UI=all
RAYA_QA_SHOTS=/tmp/raya-cutover-routes node tests/raya-cutover.test.mjs --inventory --audit --in-session
RAYA_QA_SHOTS=/tmp/raya-cutover-actions node tests/raya-cutover-actions.test.mjs
RAYA_RECORD_PROOF=/tmp/raya-cutover-records node tests/raya-record-cutover.test.mjs
```

Use `RAYA_QA_WIDTHS` and `RAYA_QA_THEMES` to split the route matrix. Give each process a separate screenshot directory. The browser workflow suites use local demo data and simulated provider round trips. The review index records the coverage, old runner results and open cutover criteria.
