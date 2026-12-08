# Raya frontend rebuild: handoff to Codex

Start with the [current Raya rebuild handoff](RAYA-REBUILD-HANDOFF.md) for completed work, preview setup, and the open cutover gates. This file records the original implementation brief and workflow.

## 1. Project

- Repo: `~/Documents/work-tp/raya-app`, clone of `mothivenkatesh/raya-app` (main), local branch `Shyam_Design`. Repo-local git config uses the `shyamgrdesign2-dot` account (credential helper calls `gh auth token --user shyamgrdesign2-dot`). Never push without the user's explicit OK; the repo belongs to mothivenkatesh.
- App: React 18 + Vite 5 prototype of Raya, an AI sales app ("hire AI teammates for pipeline, renewals and the CRM"). All state is local (localStorage `raya_state_v1`), no backend. Run `npm run dev` (strict port 5175). Read `README.md`, `DATA_MODEL.md`.
- The user is a senior product designer. Their goal: make the UI premium, calm, non-sloppy, "non-AI looking", on a new scalable frontend foundation.

## 2. Settled decisions (do not re-open)

- Component base: **shadcn/ui** (Radix flavor, style new-york, CLI into `src/components/ui`), customized for Raya. Where shadcn has no component, port from the user's reference design system at `~/Documents/work-tp/tesseract-design-system/src/components` (rewrite in TS on Raya tokens, rename; the word "Tesseract" must never appear in Raya code, CSS, comments or copy). Mapping: USER-RULES §31 and §32.
- Use shadcn Blocks: sidebar-07 (icon rail shell), dashboard-01 (Home), login-02 / signup-05. Charts: shadcn Chart (Recharts v3). Typeset only for chat prose. USER-RULES §33.
- Stack (PLAN §3): React 19, TypeScript for new code, Tailwind v4 via `@tailwindcss/vite` alongside legacy CSS in `@layer legacy`, tokens in `src/tokens/*`, flags `src/app/flags.ts`, TanStack Router (hash first), TanStack Table, dnd-kit, cmdk, sonner, tinykeys, CSS-only motion.
- Fonts: Manrope (UI) + Geist Mono (numbers, code, kbd), self-hosted (OFL files already in `foundations/fonts/`; for the app use `@fontsource-variable/*` into `public/fonts`). Never fall back to serif.
- Icons: Iconsax Pro (user has a Pro licence; MCP `iconsax` was added at user scope in Claude Code, Codex needs its own config). Clickable icons linear; informative icons SOLID (bold) on a tonal tile with no stroke; selected/active solid. Close = `close-square` bold. Overflow = `more` bold (straight). Until Pro export works, use `iconsax-reactjs` behind `src/components/icons/manifest.ts` semantic names.
- Palette: **final** `color/palette.css` (v4.2.1) and `color/PALETTE.md`. Light: the reference system's slate neutrals (page #FAFAFB, cards white, text #171725/#454551/#545460/#717179). Dark: pure neutral black, zero chroma (#0A0A0A page, #171717 card, #262626 raised, borders white 10%, muted text #B7B7B7). Brand green primary (#097028 filled). Semantic colors from the reference system (red errors, amber warning, indigo info). AI: berry to violet to blue gradient (OKLCH), solids `--ai-fg` etc. Token names are fixed; only values may change.
- Strokes 0.5 to 1px only. Signature card stroke fades to transparent across the middle 60% of the left and right edges (§35, §38).
- Working/loading mark: magic comet around the Raya spark, never equalizer bars (§34); final loader comes from `loader/`.
- Shadcn MCP added to `raya-app/.mcp.json` (pinned `shadcn@4.24.1`, needs user approval in Claude; add separately for Codex if wanted).
- Skills installed for Claude (`~/.claude/skills/shadcn`, `~/.claude/skills/web-design-guidelines`); Codex: read `audit/09-skills-vetting-and-modern-web.md` for the vetted content and the lean-code rules.

## 3. Binding rules

`build/USER-RULES.md`, sections 1 to 38. Every design, build and critique step must comply. Highlights: CTA hierarchy (solid, tonal, outline, ghost, link x primary, neutral, error, success, warning, AI), AI gradient on every AI suggestion, tags tonal with same-hue hairline, tonal banners, notification rows, headers with at most 3 controls, focus ring 2px + 2px offset never colliding, glass dismiss discs, tooltips with arrows, dialog and drawer chrome, card footers with hugging tonal buttons, no congestion (layout lint), no em dashes, sentence case, no shimmer except loading labels, anti-sloppy audit (§17).

Decisions log: `build/decisions.md`.

## 4. What exists (file map)

| Path | What |
|---|---|
| `PLAN.md` | Master plan, 15 sections: diagnosis, principles, stack, foundations, icons, shell, archetypes, components, interaction, per-screen changes, build flow, roadmap, open questions (§13, 12 items with defaults), critic and merge passes |
| `audit/01..10` | Specialist audits: shell, pages (3), foundations+components, interaction/motion, navigation/IA (07), flows/state/AI/empty states (08), skills + modern web + chat base (09), onboarding (10) |
| `color/` | Palette v4.2.1 (`palette.css`, `PALETTE.md`), detector, boards and shots |
| `foundations/index.html` | Approved foundations page (rebuild: `node foundations/build/build.mjs`; shots: `bash foundations/build/cli-shots.sh`). The in-app `#/ds/foundations` must match it |
| `chat/` and `chat/v2/` | Chat v1 docs and prototype (superseded); v2 research (01 reference, 02 card shell, 06 composer, 08 reference library, 09 surfaces), spec 03, tonal matrix 05, composer 07, prototype `prototypes/chat-v2.html` (see status) |
| `components/` | Component workshop: 8 cluster specs and specimens `components/specimens/*.html` (see status) |
| `loader/` | Loader workshop: references, 3 explorations, decision, `raya-loader.html`, `src/*.tsx` (see status) |
| `onboarding/` | Onboarding screenshots and capture scripts |
| `build/qa/` | Test harness notes (`HARNESS.md`), baseline results and screenshots, `capture.mjs` |
| `HANDOFF/workflow-scripts/` | The exact multi-agent workflow scripts used so far (reference for orchestration) |

Preview server used in Claude: `python3 -m http.server 5190 --directory docs/frontend-foundation` then open `http://localhost:5190/foundations/`.

## 5. Status of each workstream at handoff

See `HANDOFF/STATUS.md` (updated at the end of the Claude session with final results of every running job).

## 6. What to do next (in order)

1. **Rules pass on components** (if not done): for each of the 8 clusters in `components/`, apply USER-RULES §1 to §38, palette v4.2.1, solid informative icons, 1px strokes, rebuild the date picker per §7 and the reference `DateRangePicker`, run a layout lint (overlap, overflow, raw markup, wrapping) at 1440/1280/1024/390 in light and dark, fix, re-screenshot.
2. **Chat v2**: finish or polish `chat/prototypes/chat-v2.html` against the second-round feedback list in the chat v2 workflow script (`FEEDBACK2`) and the USER-RULES; adopt the final loader from `loader/`.
3. **Phase 0 and 1 in code** (PLAN §12, gates §11.6): React 19, TS, Tailwind v4 with legacy CSS layered, flags; then `src/tokens/*` from `palette.css` verbatim (strip reference name), fonts self-hosted, theme provider (`createTheme`-style seed API, light/dark/system, density, reduced motion), icon registry, and in-app `#/ds/foundations` matching `foundations/index.html`. G0 = zero visual change before tokens; G1 = contrast tests green.
4. **Phase 2 primitives**: `shadcn init` (radix, new-york), add components per §32 with `--dry-run`/`--diff`, restyle to the component specs; port the gap components; `#/ds` component pages; layout lint as `tests/layout-lint.mjs`.
5. **Phase 3 shell** (sidebar-07 based, top bar, command palette, Inbox sheet, docked Ask), then **Phase 4 pilots** (Agents, Deals, deal record), **Phase 5 waves**, **Phase 6 cutover**, **Phase 7 polish**, per PLAN §12.
6. Present the 12 open questions in PLAN §13 to the user when relevant; defaults are being used meanwhile.

## 7. How to run the multi-agent flow in Codex

The Claude workflows were: fan out specialists in parallel, each writing one markdown file plus an HTML specimen, then a judge or lead merges, then a critic loop (screenshot, judge against USER-RULES and references, fix, repeat until two clean passes). Reuse the prompts in `HANDOFF/workflow-scripts/*.js` (each `agent(...)` call is one sub-agent prompt; `CTX` strings hold shared context). In Codex:

1. Run one Codex task (or sub-agent) per cluster or screen, giving it: this handoff, USER-RULES.md, PALETTE.md, the cluster's spec file, and an explicit write scope (only its own files).
2. Never let two agents write the same files. Ownership by path is in PLAN §11.1.
3. Every agent must self-verify with screenshots (headless Chrome: `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=$(mktemp -d) --window-size=1440,1000 --virtual-time-budget=4000 --screenshot=out.png "file:///abs/path.html?theme=light"`), in light and dark, and run the layout lint.
4. Run a separate critic task per cluster that reads the screenshots and USER-RULES and fixes S1/S2 issues; loop until clean.
5. For code phases, run `npm run build`, `npx tsc --noEmit`, `node tests/run.mjs` (see `build/qa/HARNESS.md` for PUPPETEER_CORE and CHROME env) and compare with `build/qa/baseline.md`.
6. Keep `build/decisions.md` updated; never commit or push without asking the user.

## 8. Working style the user expects

- Act, don't over-ask; use the plan's defaults and log decisions.
- Show visual proof (screenshots, light and dark) for every visual change.
- Treat every piece of feedback as a rule for all components, not a one-off fix.
- Copy: short, human, sentence case, no em dashes.
