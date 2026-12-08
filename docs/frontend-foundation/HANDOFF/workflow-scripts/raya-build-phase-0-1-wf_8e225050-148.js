export const meta = {
  name: 'raya-build-phase-0-1',
  description: 'Build Raya Phase 0 (plumbing, zero visual change) and Phase 1 (tokens, fonts, icon registry) per docs/frontend-foundation/PLAN.md, with QA gates',
  phases: [
    { title: 'Baseline', detail: 'test harness + baseline snapshots and test results' },
    { title: 'Plumbing', detail: 'Phase 0: React 19, TS, Tailwind v4, CSS layers, flags, deps' },
    { title: 'Gate G0', detail: 'zero visual diff + suites vs baseline, fix loop' },
    { title: 'Foundations', detail: 'Phase 1: Tesseract-level tokens, fonts, grid, theme provider + icon registry (parallel)' },
    { title: 'Foundations docs', detail: 'in-app foundations pages like Tesseract: colors, type, spacing and grid, shadow and radius, icons, theming' },
    { title: 'Gate G1', detail: 'contrast, lint, font-swap review, fix' },
  ],
}

const R = '/Users/shyamsundar/Documents/work-tp/raya-app'
const F = R + '/docs/frontend-foundation'
const CTX = `
You are a build agent on the Raya frontend rebuild. Repo: ${R} (branch Shyam_Design, React 18 + Vite 5 + plain CSS today). The approved master plan is ${F}/PLAN.md (read the sections named in your task in full; it is the source of truth) with specialist detail in ${F}/audit/*.md (05-foundations-components.md has full token tables, versions in its §4.14, and the icon mapping in §4.13; 06-interaction-motion.md has motion tokens).
Rules:
- Work directly in ${R} (no worktree). Do NOT git commit, push, or change branches. Do not touch git config.
- A dev server is already running on port 5175 for the user; do not stop it or start another dev server. For visual checks build and use "npx vite preview --port <4176-4180> --strictPort" in the background and kill it when done (record the PID).
- Tests: tests/lib.mjs loads puppeteer-core from PUPPETEER_CORE (default points to another user's path) and Chrome from /Applications/Google Chrome.app. Use the harness set up in the Baseline step (see ${F}/build/qa/HARNESS.md once it exists) instead of editing tests/lib.mjs defaults.
- Pin exact versions on install (no ^). npm needs no special flags unless install fails; if peer conflicts appear, prefer correct versions over --legacy-peer-deps and log why.
- Decisions the user has not answered: take the plan's recommended default (PLAN.md §13) and log it in ${F}/build/decisions.md (create if missing; append, one line each, with the PLAN section).
- Never use em dashes in code comments, docs or copy.
- At the end, write a short log of what you changed (files, commands, results) to the build log file named in your task, and return a concise summary.`

const RESULT = { type: 'object', properties: {
  ok: { type: 'boolean', description: 'true only if your task definition of done is fully met' },
  summary: { type: 'string' },
  changed_files: { type: 'array', items: { type: 'string' } },
  failures: { type: 'array', items: { type: 'string' }, description: 'unmet checks, failing tests, visual diffs, with detail' },
}, required: ['ok', 'summary', 'changed_files', 'failures'] }

phase('Baseline')
const base = await agent(`${CTX}

TASK (QA agent, baseline). Before anyone changes code, establish the safety net from PLAN.md §11.4, §11.6 (gate G0) and §12 Phase 0.
1. Make the browser test harness runnable on this machine without editing test defaults: install puppeteer-core as an exact-pinned devDependency (or locate an existing copy), and document the env needed (PUPPETEER_CORE path to its lib/esm/puppeteer/puppeteer-core.js, CHROME) in ${F}/build/qa/HARNESS.md with copy-paste commands. Check how tests/run.mjs starts its server (it likely runs vite preview on a port) and make sure it will not collide with port 5175.
2. Run the full suite (npm test / tests/run.mjs) and every other tests/*.test.mjs file individually on the untouched code. Record PASS/FAIL per file with the failure reason in ${F}/build/qa/baseline.md. Pre-existing failures are fine; they just must be recorded.
3. Capture baseline visual state: run tests/colour-snapshot.mjs and tests/layout-snapshot.mjs (read them first to see their outputs) and copy their outputs to ${F}/build/qa/baseline/. Also capture screenshots of the key routes (#/home, #/pipeline, #/pipeline?layout=table, #/accounts, #/agents, #/automations, #/knowledge, #/artifacts, #/connectors, #/settings, a deal record #/crm/deals/006RAYA00000001YDA, a company #/accounts/001RAYA00000001YDA) at 1440x900 and 390x844, light mode (emulate prefers-color-scheme light), into ${F}/build/qa/baseline/shots/, using a small capture script you write at ${F}/build/qa/capture.mjs that takes a base URL and an output dir (so later gates can rerun it against a different port and diff). Also record npm run density output.
Build log: ${F}/build/log-00-baseline.md.`, { label: 'QA baseline', phase: 'Baseline', schema: RESULT })
if (!base) return { stopped: 'baseline agent failed' }

phase('Plumbing')
const p0 = await agent(`${CTX}

TASK (Foundations agent, Phase 0 plumbing). Read PLAN.md §3 (stack and folder structure), §12 Phase 0, §12.1 (R1 to R6), §11.5 (flags) and audit/05 §4.12 and §4.14. Baseline results are in ${F}/build/qa/baseline.md and HARNESS.md. Definition of done is gate G0: zero visual change and no new test failures versus baseline.
Do, in this order, verifying the build after each step (npm run build):
1. React 18.3.1 to 19.2.x (react, react-dom, plus @vitejs/plugin-react compatible version). Check @xyflow/react and recharts still work. (R6)
2. TypeScript: add typescript (5.9.x), tsconfig.json (allowJs true, checkJs false, strict true, jsx react-jsx, moduleResolution bundler, paths @/* to src/*), @types/react and @types/react-dom for 19, and the Vite alias @ to src. tsc --noEmit must be clean.
3. Tailwind CSS v4 with @tailwindcss/vite. Create src/app/styles/index.css as the single CSS entry: declare layer order (per PLAN §3/§4, e.g. reset, vendor, legacy, tokens, base, components, utilities; follow the plan's exact order), import Tailwind theme and utilities WITHOUT preflight, move every CSS import from src/main.jsx and src/pageStyles.js into src/app/styles/legacy.css as @import ... layer(legacy) in today's exact order, and @xyflow/react/dist/style.css into layer(vendor). main.jsx imports only app/styles/index.css. Make sure nothing is lost: diff the set of imported files before and after. Watch R1: layered legacy CSS loses to any unlayered CSS; ensure no unlayered CSS remains that changes the cascade versus today.
4. src/app/flags.ts per §11.5 (localStorage raya_ui plus ?ui= query), unused for now.
5. Install, exact-pinned, the dependencies Phases 1 and 2 need so later agents do not touch package.json concurrently: class-variance-authority, clsx, tailwind-merge, tw-animate-css, radix-ui, cmdk, sonner, vaul, tinykeys, @fontsource-variable/manrope, @fontsource-variable/geist-mono, iconsax-reactjs, and dev: @capsizecss/metrics, vitest. Do NOT install TanStack, dnd-kit or date libs yet. Do not run the shadcn CLI.
6. Selector helpers in tests/lib.mjs only if PLAN Phase 0 requires them and they are additive (sel.dialog, sel.menu, sel.toast, sel.pageHeader); do not change existing behavior.
Then self-check: npm run build, tsc --noEmit, rerun ${F}/build/qa/capture.mjs against a vite preview of your build and compare to baseline shots (pixel diff if you can, e.g. a tiny script using pngjs if present or ImageMagick 'compare' if installed; else careful visual review), rerun the suites. Fix anything that differs. Build log: ${F}/build/log-01-phase0.md.`, { label: 'Phase 0 plumbing', phase: 'Plumbing', schema: RESULT, effort: 'high' })

phase('Gate G0')
let g0 = null
for (let i = 0; i < 3; i++) {
  g0 = await agent(`${CTX}

TASK (QA agent, gate G0, round ${i + 1}). Phase 0 plumbing was just applied (see ${F}/build/log-01-phase0.md${i > 0 ? ' and the latest fix log ' + F + '/build/log-01-phase0-fix-' + i + '.md' : ''}). Independently verify G0 from PLAN.md §11.6: npm run build succeeds; tsc --noEmit clean; full suite and every tests/*.test.mjs file rerun and compared to ${F}/build/qa/baseline.md (any test that passed at baseline and now fails is a FAIL); colour and layout snapshots rerun and diffed against ${F}/build/qa/baseline/; screenshots recaptured with ${F}/build/qa/capture.mjs and compared to baseline/shots (look at them; a font, color, spacing or layout change is a FAIL). Write ${F}/build/qa/G0-round-${i + 1}.md. Do not fix code yourself. ok=true only if everything matches.`, { label: 'G0 check ' + (i + 1), phase: 'Gate G0', schema: RESULT })
  if (!g0 || g0.ok) break
  if (i === 2) break
  await agent(`${CTX}

TASK (Foundations agent, fix G0 round ${i + 1}). The G0 gate failed. Report: ${F}/build/qa/G0-round-${i + 1}.md. Failures:\n- ${g0.failures.join('\n- ')}\nFix the root causes in the Phase 0 changes (do not edit tests to pass; do not revert the whole phase unless a step is impossible, in which case revert only that step and log why in ${F}/build/decisions.md). Log to ${F}/build/log-01-phase0-fix-${i + 1}.md.`, { label: 'G0 fix ' + (i + 1), phase: 'Gate G0', schema: RESULT, effort: 'high' })
}
if (!g0 || !g0.ok) {
  log('G0 not green after fixes; stopping before Phase 1 so foundations do not land on a broken base')
  return { base, p0, g0, stopped: 'G0 not green' }
}

phase('Foundations')
const [tokens, icons] = await parallel([
  () => agent(`${CTX}

TASK (Foundations agent, Phase 1 tokens and fonts).
USER DIRECTIVE (overrides any thinner reading of the plan): Raya's foundations must be as complete as Tesseract's. Study Tesseract first: /Users/shyamsundar/Documents/work-tp/tesseract-design-system/src/tesseract-tokens.css, tesseract-typography.css, tesseract-base.css, src/foundations/*.stories.jsx (Colors, Typography, SpacingGrid, ShadowRadius, Icons, Theming, surfaceGradients.js), src/theme/ (createTheme.js, defaultTheme.js, TesseractThemeProvider.jsx, context.js) and src/design-system/qa-rubric.md. Match its coverage, not its values or look: Raya is a different product. The ONLY fixed input is Raya's primary brand color (the existing green #05A64D family): keep that hue as the brand, build a full 50 to 950 ramp from it, and use a darker step of the same ramp for filled controls with white text where contrast requires (PLAN proposes #0A7A45; verify it sits on the ramp). Everything else is ours to design deliberately and coherently with that green: neutrals (pick a tinted neutral that suits the green), secondary/accent, the AI accent (violet family per PLAN), success, warning, error, info, full ramps for each, a categorical chart palette (8+ hues, colorblind-checked), status colors for agent states, surface and elevation tints for light and dark. Required coverage:
- Colors: primitive ramps for every hue, semantic tokens, component tokens, light and dark.
- Typography: Manrope + Geist Mono, the full type scale with roles (display, title levels, body, label, caption, overline, numeric/tabular, code, kbd), weights, line heights, letter spacing, responsive adjustments.
- Spacing and grids: 4px base scale, named section/stack/inline gaps, page gutters per breakpoint, container widths, and a layout grid (12-column with gutter and margin tokens per breakpoint) like Tesseract's SpacingGrid.
- Shadows and radii: radius scale with usage rules, elevation levels with light and dark shadow values, focus ring.
- Motion, z-index, breakpoints, density, opacity, border widths, icon sizes.
- Theme providers: src/app/providers/ with a RayaThemeProvider modeled on Tesseract's createTheme/ThemeProvider (theme light/dark/system persisted to localStorage, density default/compact, reduced-motion preference, and a createTheme(overrides) API that can override the primary ramp at runtime via CSS variables), plus a useTheme hook, written in TypeScript. Mount it in src/main.jsx in a way that changes nothing visually today (legacy keeps its current light/dark behavior; read src/theme.js and src/styles/theme.css to integrate, not fight, the existing theme switch).
Read PLAN.md §4 in full (4.1 to 4.8 including 4.4.1), §12 Phase 1, §12.1 R5, and audit/05 §4 (token tables) and audit/06 motion tokens. You own src/tokens/**, src/app/styles/**, public/fonts/**, scripts/build-font-fallbacks.mjs, lint config. Do not touch src/components/icons/** or package.json (deps are installed; if one is truly missing, log it in decisions.md and work around it).
Build: src/tokens/primitives.css (the only hex), semantic.css (shadcn contract + Raya extensions incl. AI accent, success/warning/info, sidebar tokens; light and dark via the attribute/class the plan specifies), components.css, typography.css (@font-face for self-hosted Manrope and Geist Mono variable woff2 copied into public/fonts from the installed @fontsource-variable packages, metric-matched fallback faces computed with @capsizecss/metrics via scripts/build-font-fallbacks.mjs, type roles), layout.css (spacing roles, widths, radius, elevation, z-index, density, breakpoints), motion.css (durations, easings, reduced motion), theme.css (Tailwind v4 @theme inline bridge, every default namespace reset to initial so only Raya tokens exist as utilities), tokens/index.ts (JS mirror), tokens/README.md (tier rules). Wire them into src/app/styles/index.css in the right layers. Re-point the legacy font variables (--font, --font-mono and any others the legacy CSS uses) to the new Manrope / Geist Mono stacks so legacy pages adopt the new type now (this is the one intended visual change of Phase 1, R5). Do NOT re-point legacy colors yet unless PLAN §12 Phase 1 says so.
Add lint guards per §3.1 Lint row if feasible without breaking the build: stylelint with stylelint-declaration-strict-value scoped to src/tokens excluded and new code only, ESLint flat config with no-restricted-imports for new code; if installing these needs package.json changes, write the config and list the exact install command in decisions.md for the lead instead.
Add a contrast test for every tier-2 pair listed in gate G1 (§11.6) as tests/contrast.test.mjs (pure node, parse the token CSS, compute WCAG ratios). It must pass.
Build log: ${F}/build/log-02-tokens.md.`, { label: 'Tokens and fonts', phase: 'Foundations', schema: RESULT, effort: 'high' }),
  () => agent(`${CTX}

TASK (Icons agent, Phase 1 icon registry). Read PLAN.md §5 in full, §12.1 R7, audit/05 §4.13 (Fluent to Iconsax mapping), and the house rule: linear by default, bulk when active/selected, bold only for small on-states. The Iconsax Pro MCP is NOT connected yet, so build against the installed free package iconsax-reactjs (read node_modules/iconsax-reactjs to learn its export names and variant prop), behind the manifest, so the Pro export later only swaps files. You own src/components/icons/**, assets/iconsax/**, and a NEW script scripts/build-iconsax.mjs (do not break the existing scripts/build-icons.mjs or src/icons.jsx; legacy pages keep Fluent until rebuilt, per R7).
Build: src/components/icons/manifest.ts (every semantic name used today in src/icons.jsx / src/icons.generated.js and src/ontology.js, plus the sidebar names in PLAN §6.2.1, each mapped to an Iconsax name; record in the manifest any name with no good match and the closest choice), scripts/build-iconsax.mjs that renders each manifest entry in linear, bulk and bold to normalized SVG (24 viewBox, currentColor, keep bulk's opacity layer) into assets/iconsax/<variant>/<name>.svg and emits src/components/icons/icons.generated.ts (three maps + IconName union; missing name or variant fails the script), src/components/icons/icon.tsx implementing the §5.2 API exactly (single svg, data-icon and data-variant attributes, sizes xs/sm/md/lg = 14/16/20/24, active -> bulk, label -> role img + aria-label else aria-hidden), brand-mark.tsx for the Raya spark, and index.ts. Prefer rendering to static SVG strings at build time over importing the React package at runtime, to keep the bundle lean. Add a pure-node test tests/iconsax.test.mjs that checks every manifest name has all three variants and the generated union matches the manifest. Write an icon contact sheet HTML at ${F}/build/icons-contact-sheet.html (all icons, three variants, light and dark) and screenshot it to ${F}/build/icons-contact-sheet.png for review. Build log: ${F}/build/log-03-icons.md.`, { label: 'Icon registry', phase: 'Foundations', schema: RESULT, effort: 'high' }),
])

phase('Foundations docs')
const docs = await agent(`${CTX}

TASK (Foundations docs agent). Tokens, fonts, theme provider and the icon registry just landed (logs: ${F}/build/log-02-tokens.md, ${F}/build/log-03-icons.md). Build Raya's in-app foundations documentation, the equivalent of Tesseract's foundation stories (/Users/shyamsundar/Documents/work-tp/tesseract-design-system/src/foundations/*.stories.jsx and IconFinder.jsx; read them for coverage, not look). Raya has no Storybook, so build it as in-app pages under src/features/ds/ (TypeScript, Tailwind utilities from the new tokens only, inside a root with data-ui="v2" and the scoped preflight if it exists), reachable at #/ds/foundations with sub-pages or anchored sections: Colors (every ramp with step, hex and contrast vs white/black, semantic tokens shown in light and dark side by side, AI accent, status and chart palettes), Typography (every role rendered with its size/line-height/weight/tracking and usage note; Manrope vs Geist Mono), Spacing and grid (scale bars, named gaps, gutters, container widths, a live 12-column grid overlay at the current breakpoint), Shadow and radius (every elevation and radius with usage), Motion (durations and easings with a replay button, reduced-motion note), Icons (searchable icon finder over the manifest: semantic name, Iconsax name, linear/bulk/bold, sizes, click to copy the JSX), Theming (live toggles for light/dark/system, density, reduced motion, and a primary-color override demo via createTheme). Copy is terse; no em dashes. Register the route with the smallest possible additive change to the legacy router in src/App.jsx (a lazy import, no shell changes), and make sure every existing route is unaffected. Make the page keyboard-accessible and screenshot every section at 1440x900 light and dark into ${F}/build/qa/foundations/ using ${F}/build/qa/capture.mjs or a small variant. Build log: ${F}/build/log-04-foundations-docs.md.`, { label: 'Foundations docs pages', phase: 'Foundations docs', schema: RESULT, effort: 'high' })

phase('Gate G1')
const g1 = await agent(`${CTX}

TASK (QA + design critic, gate G1). Phase 1 just landed (logs: ${F}/build/log-02-tokens.md, ${F}/build/log-03-icons.md). Verify gate G1 from PLAN.md §11.6 and Phase 1 definition of done in §12: npm run build, tsc --noEmit, contrast test green, any lint configured passes, the full suite and all tests/*.test.mjs compared to ${F}/build/qa/baseline.md (new failures caused by the intended font swap must be judged: fix if the test checks something real like truncation hiding data, otherwise note in decisions.md with the PLAN section), icon test green. Recapture screenshots with ${F}/build/qa/capture.mjs (also at 1366x768 and 1024x768) into ${F}/build/qa/G1/shots/ and review the font swap against baseline as a design critic: truncation, clipped text, wrapping that breaks layout, vertical rhythm, numerals in Geist Mono where intended. Review the icon contact sheet ${F}/build/icons-contact-sheet.png for wrong or weak glyph choices against the semantic names. Review the foundations pages (${F}/build/qa/foundations/ screenshots and #/ds/foundations on your preview build) against Tesseract's foundations coverage (colors, typography, spacing and grid, shadow and radius, motion, icons, theming): every category present, values match src/tokens, the palette is coherent with the brand green, AI violet is clearly distinct from primary, dark mode is balanced, and the theme provider toggles work. You MAY fix problems directly (you own fixes in src/tokens/**, src/app/styles/**, src/components/icons/** for this gate), then re-verify. Write ${F}/build/qa/G1.md with findings (S1/S2/S3), what you fixed, and what remains. ok=true only if G1 passes.`, { label: 'G1 gate and critic', phase: 'Gate G1', schema: RESULT, effort: 'high' })

return { base: base && base.summary, p0: p0 && p0.summary, g0: g0 && { ok: g0.ok, summary: g0.summary, failures: g0.failures }, tokens: tokens && { ok: tokens.ok, summary: tokens.summary, failures: tokens.failures }, icons: icons && { ok: icons.ok, summary: icons.summary, failures: icons.failures }, docs: docs && { ok: docs.ok, summary: docs.summary, failures: docs.failures }, g1 }
