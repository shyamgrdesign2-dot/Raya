# Build log 00: QA baseline (7 Dec 2026)

Agent: QA, baseline. Scope: PLAN 11.4, 11.6 (G0), 12 Phase 0 safety net. No source code changed. No commit, no push, no branch change.

## Changed files

- `package.json`, `package-lock.json`: `puppeteer-core` `25.16.0` as an exact devDependency (`npm install --save-dev --save-exact puppeteer-core@25.16.0`). No peer conflicts, no `--legacy-peer-deps`. npm 11 warned that esbuild and fsevents install scripts are not in `allowScripts`; both were already installed, builds work.
- New under `docs/frontend-foundation/build/`:
  - `qa/HARNESS.md`: env (`PUPPETEER_CORE`, `CHROME`), ports, copy-paste commands for every suite, snapshot, capture and density.
  - `qa/run-each.mjs`: runs any set of `tests/*.test.mjs` one at a time against a BASE, writes a log per suite and `results.json`.
  - `qa/capture.mjs`: `node capture.mjs <baseUrl> <outDir> [--widths WxH,...] [--theme light|dark]`, 12 key routes, seeded repeat user, waits for fonts plus 2 frames, writes PNGs and `manifest.json`.
  - `qa/baseline.md`: PASS/FAIL per file for all 48 suites with failure reasons, flakes, and the other G0 items.
  - `qa/baseline/`: `colours-baseline.json`, `layout-baseline.json`, `density-baseline.json`, `shots/` (24 PNGs + manifest), `runs/` (every log).
  - `decisions.md`: created; 3 lines (harness choice, G0 read as "no new failure", the 7 dev-server-only suites).
- `tests/lib.mjs` and every test file untouched. `tests/.artifacts/` (gitignored) holds the working copies of the snapshots.

## Commands and results

- Harness: Chrome 158.0.8127.108 launches through `node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js` (25.x has no `lib/esm/` path).
- `PORT=4176 node tests/run.mjs`: 1 h 55 min. PASS flows, sweep, migrate, tiers, tabs-jump, agents-happy, focus-rings. FAIL a11y (18/19, contrast on `#05a64d`), system (13/19), flows-records (99/111), flows-work (76/81), flows-data (67/72), flows-footer (66/70), controls (detached frame flake; 7/7 when re-run alone, 54 min).
- `run-each.mjs` on `vite preview --port 4179` for the 34 others, then the 7 `/src` importers and the 2 "dev server only" flows suites on 5175 (read only): 28 of 34 PASS; FAIL artifacts-dash, e2e-ai-happy (same 59/67 twice), e2e-automations, model-map (108/125 on dev), scroll, ui-integrity.
- Overall: 36 of 48 PASS, 12 FAIL, all pre-existing.
- `tests/colour-snapshot.mjs baseline`: 98 routes, 32,460 elements. `tests/layout-snapshot.mjs baseline`: 98 routes. Both on 4179.
- `capture.mjs` on 4179: 24 shots, no sideways scroll recorded in the manifest.
- `BASE=http://localhost:4179/ npm run density`: 51 routes, 6006 words (8347 on 18 Oct), avg 118 per screen.
- `tsc --noEmit`: not applicable, no TypeScript yet.
- Ports: 4176 (run.mjs, stopped by it), 4179 (my preview, PID 26385, killed). 5175 dev server left running and untouched. 4177, 4178, 4181, 4182 belong to other processes.

## Notes for later gates

- `npm test` is not green on the baseline, so G0 compares against `qa/baseline.md` (decisions.md).
- 7 suites need the dev server (`/src` imports in page). R10 allows only preview in worktrees; the Lead decides (decisions.md).
- Run gate suites one at a time; three Chrome instances at once caused the controls crash and 300ms timing flips.
- `.mcp.json` appeared untracked in the repo root during this run; not created by this agent, left alone.
