# Raya frontend foundation: master plan

Owner: lead architect. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: planning only, nothing under `src/`, `tests/`, `package.json` or config was changed.

Inputs: the ten specialist audits in `docs/frontend-foundation/audit/` (01 shell, 02 Home/Agents/Automations, 03 CRM data, 04 Knowledge/Settings, 05 foundations, 06 interaction, 07 navigation and IA, 08 flows, state and AI, 09 skills vetting and modern web, 10 onboarding), the user's light-mode screenshots `images/1.png` to `11.png`, the route captures in `docs/frontend-foundation/shots/`, the HIMS UI godbook, the Tesseract token layout and `qa-rubric.md`, the HMS sidebar (`radt-frontend/src/layouts/Dashboard/`).

How to read this: every section states a decision. Where two specialists disagreed, the resolution is called out in a **Resolved** line with the reason. Full tables (all 125 icon names, every contrast pair, every settings page) stay in the specialist files and are linked, not copied.

House rules that apply to this document and to every string the build produces: no em dashes, sentence case, no emoji.

Contents: 1 Diagnosis · 2 Principles (2.1 house rules over agent skills) · 3 Stack and folders (3.3 lean code rules) · 4 Foundations · 5 Icons · 6 App shell (6.10 navigation, surfaces and URLs) · 7 Page archetypes · 8 Component library (8.5 AI visual language, 8.6 empty, loading and error states) · 9 Interaction, motion and keyboard (9.6 flows, state and persistence, 9.7 search) · 10 Per-screen change list (10.7 onboarding and first run) · 11 Build flow · 12 Roadmap (12.2 SaaS completeness backlog) · 13 Open questions · 14 Critic pass · 15 Merge pass.

---

## 1. Diagnosis: the 10 things that make Raya feel unpremium

Ranked by how much of the "sloppy" feeling each one causes. Screenshots in `images/` are the user's own (light); `shots/` are route captures (dark, 1440 and 390).

| # | Problem | Evidence | Root cause |
|---|---|---|---|
| 1 | **No page frame.** Four header systems (`PageHead` hero, `PageHead` topbar, Settings `set-top`, ad-hoc breadcrumbs), no shell top bar, Home with no header at all. Title, back path and primary action land in a different place on every screen. | `images/5.png` (title y 18, CTA centre y 21), `shots/settings-1440.png` (title said 3 times, 2 back arrows), `shots/accounts_001RAYA00000001YDA-1440.png` | `PageHead.jsx:10-21`, `Settings.jsx:78-89,142`, `Crm.jsx:147,440`, `Workspace.jsx:149`; 74 `PageHead` call sites (01 §3.1) |
| 2 | **A cascade nobody can reason about.** 79 stylesheets, 6,868 lines, 84 `!important`, 75 `html`-prefixed specificity hacks; ten files say "loaded last, so it wins". Polish never sticks. | Collapsed rail renders fragments, no icons: `images/1.png`, `3.png`, `9.png`, `11.png` | `main.jsx:5-46`, `pageStyles.js`, `system.css:328` `font-size:0 !important` (05 §3.1) |
| 3 | **Flat type, shouting tabs.** Four sizes with collapsed aliases (h1 = display = 20, h2 = h3 = lead = 16), 12px used in 293+ rules, tabs 12px UPPERCASE green, louder than the 16px regular page title. | `images/1.png` "AGENTS JOBS ACTIVITY LIBRARY", `shots/accounts_001RAYA00000001YDA-1440.png` "EMAILS • 3" | `styles.css:47-48,96-105`, `devrev.css:31` (05 §2.2) |
| 4 | **Voids and clusters.** No spacing roles (71 px aliases, `--s-190: 760px`), a 40px margin applied per component. Agents leaves about 65% of the viewport empty; Home starts at y=380; Settings leaves a 440px band; Deals has three left edges. | `images/5.png`, `shots/agents-1440.png`, `shots/home-1440.png`, `shots/settings-1440.png`, `images/11.png` (banner x=60, toolbar x=90, board x=70) | `styles.css:1121,1835,1287`, `settings-layout.css:4`, `crm.css:4,125,129` |
| 5 | **Tables that look like spreadsheets and do not behave.** Gridlines on every cell, 32px rows, type icon on every header, row numbers, lock and upload icons inside values, truncated dates, a sticky header that never sticks, two different table components. | `shots/pipeline_layout_table-1440.png` (`Dec 24, 20...`), `shots/events-1440.png` | `grid.css:7`, `RecordTable.jsx:118,142,161-163`, `crm.css:37,39`, `DataTable.jsx` (03 §2.3) |
| 6 | **A sidebar that cannot grow.** Flat 9-row list, no groups, 240px fixed, collapse by `font-size:0`, hidden below 900px, rows are buttons not links, route matching spread over 5 tables. | `images/2.png`, `3.png`, `4.png`; `shots/extra-shell-expanded-light-1024.png` | `data.js:81-101`, `Shell.jsx:174,185-186,194,218`, `devrev.css:7` (01 §2) |
| 7 | **Something always floats over the work.** The Ask Raya pill sits bottom-centre on every list page and covers the board, the Notes field, card actions and canvas zoom. | `images/11.png` (bottom centre), `shots/automations-1440.png`, `shots/knowledge-1440.png`, `shots/extra-automations_a1-1440.png` | `SideChat.jsx:74-89`, `App.jsx:394`, `side-chat.css:29` |
| 8 | **It looks and waits like an AI demo.** A 400ms fake skeleton and progress bar on every section change for in-memory data; 400 to 1500ms timers on synchronous actions; six agent animations (breathe, shimmer, spin, orbit, dots, blurred ghost bubbles); sparkle glyphs on actions; a permanent disclaimer. | `images/6.png` (sparkle on "Review 13 changes", disclaimer), `images/11.png` ("6 suggestions" sparkle) | `PageGuard.jsx:49`, `Automations.jsx:149`, `Skills.jsx:168`, `agent-state.css:7-53` (06 §2.4) |
| 9 | **No action hierarchy, and the primary fails contrast.** Five header controls of equal weight on Deals, 21 equal Reject/Approve buttons in the drawer, a dark Approve pill on one card, a white slab in dark mode; white on `#05A64D` is 3.20:1. State is a coloured dot with meaning only in a tooltip. | `images/11.png`, `images/7.png`, `images/1.png`, `shots/extra-agents-1200-light.png` | `Crm.jsx:145-154`, `ReviewTable.jsx:45-46,108`, `theme.css:59`, `Agents.jsx:508` |
| 10 | **Responsive is unplanned.** 20 ad-hoc breakpoints; header actions wrap at 1024 and stack into 3 rows at 390; Deals toolbar wraps to 5 rows; mobile nav is a different product with a different item list. | `shots/extra-shell-expanded-light-1024.png`, `shots/extra-shell-mobile-light-390.png`, `shots/pipeline-390.png` | `styles.css:595`, `App.jsx:373-384`, `crm.css:126,129` |

Capture caveat (02 §2.0, 04 §2.8): headless Chrome on macOS lays out at about 500px when asked for 390, so right-edge clipping in `*-390.png` is partly an artefact. Phone verification in this plan always uses puppeteer `setViewport` (as `tests/lib.mjs:16` does), never `--window-size`.

---

## 2. Principles

Ten product principles. Each has a rule a test or a reviewer can check. The Design critic agent (section 11) scores every screen against them.

| # | Principle | Testable rule |
|---|---|---|
| P1 | **Data gets the space.** Chrome is a fixed, small budget; content owns the rest. | At 1440x900, measured from the viewport top (so the 8px inset gap counts): list page without page tabs, first data row y <= 196 (8 + 48 top bar + 56 header + 48 toolbar + 36 table head); with active filter chips <= 236; list page under `PageTabs` (Agents > Jobs) <= 236, with chips <= 276. Never more than 5 bands above content (top bar, page header, page tabs, toolbar, chips), and chips only render when something is applied. Budget table in section 4.4.1. Measured in `tests/frame.test.mjs`. |
| P2 | **One page, one primary.** Exactly one filled action per view; everything else is outline, ghost or in More. | At most one visible `[data-slot=button][data-variant=default]` per view (overlays count as their own view). Header shows at most 2 actions plus More. |
| P3 | **Instant by default.** The app never pretends to work. | Routes render in the same frame (no `useRouteLoad`). No `setTimeout` before showing a synchronous result (grep guard on `src/features/**`). Indicators only after 300ms. Every duration comes from a motion token and is at most 300ms (`tests/motion-tokens.test.mjs`). |
| P4 | **Quiet intelligence.** AI work looks like any other job: a status, steps, a result. | The `spark` icon renders only inside `BrandMark`; the `ai-mark` glyph renders only inside the AI components of 8.5 (`AiValue`, `AiBadge`, `AiSourceCard`, `AiFrame`, `AiSuggestion`, `ChangeRow`, `AiWorking`) and AI entry-point icons (`tests/icon-ontology.test.mjs` allowlist). No shimmer, blur or perpetual animation except the 6px working dot, skeleton pulse and spinner. One gradient exists: `--ai-gradient`, static, on the focused or answering Ask composer border only. AI provenance uses the `--ai-*` tokens (8.5). |
| P5 | **Keyboard first, never keyboard only.** Every frequent action has a key; every key has a visible control. | Every shortcut is a row in `src/lib/keyboard/keymap.ts`, shows in the `?` sheet, in its control's tooltip and in `aria-keyshortcuts` (`tests/keymap.test.mjs`). Every page action is in the command palette. |
| P6 | **One left edge, one rhythm.** Spacing is a role, not a number. | Page title, tabs, toolbar, chips and first table cell text share the same x (within 1px) at every width (`tests/frame.test.mjs`). Stylelint rejects raw px in `gap`, `padding`, `margin` outside `src/tokens/`. |
| P7 | **State in words.** Colour supports a word, never replaces it. | Every `StatusBadge` and `StatusDot` has visible text or an accessible name; axe 1.4.1 clean; no dot-only table column. |
| P8 | **Say it once.** No description paragraphs, no repeated titles, short copy. | No `PageHeader` subtitle longer than 60 characters and never an instruction. The page title appears at most twice (breadcrumb, H1). Buttons at most 3 words, tooltips at most 6 words plus a key, toasts one sentence at most 60 characters. No em dash in `src/` strings (grep guard). |
| P9 | **Same task, same container.** A side task opens a sheet over its list; a confirm or a short create (up to 6 fields) opens a dialog; a workspace is a page. Full rules in 6.10. | One component per object detail (`ConnectorSheet`, `PeekSheet`, `InboxSheet`): `tests/component-reuse.test.mjs` fails on a second detail container for the same object. Sheets come only in 480, 560 (`--sheet-peek`), 720, 960. One sheet at a time, two levels deep, never a third. |
| P10 | **Every width is designed.** Desktop first, then tablet, then phone, and nothing floats over content. | `scrollWidth <= clientWidth` on `<main>` at 390, 768, 1024, 1180, 1280, 1366, 1440 for every route; no header band wraps (each band's height is constant across widths); no fixed element intersects the content scroller's last row (`tests/overflow.test.mjs`). |

### 2.1 House rules over agent skills (merge pass)

Agent skills used during the build (the vetted `web-design-guidelines` and the hardened official `shadcn` skill, 09 Part A) disagree with each other and with Raya in four places. These house rules win, and they are copied into Raya's `AGENTS.md` so every build agent reads them.

| # | House rule | Overrides | Check |
|---|---|---|---|
| H1 | **No shimmer text, ever.** Loading text, "thinking" labels, attachments and skeletons never shimmer. Skeletons pulse (8.6); AI work shows steps (8.5 A8) | shadcn skill `rules/styling.md` ("apply the `shimmer` utility"); AI Elements patterns copied in (7.E) | Grep guard on `shimmer` in `src/`; critic S1 |
| H2 | **Sentence case for every heading, button, tab, menu item and label.** Never Title Case | Vercel guidelines "Title Case for headings and buttons" | Copy audit (9.5); test on `PageHeader` and `Button` children in `#/ds` |
| H3 | **Submit stays enabled.** Forms validate on submit, focus and announce the first error, and style errors with `:user-invalid` (only after interaction) with `aria-invalid` and `aria-describedby` in sync. A control that cannot run at all (a held email, a missing permission) is disabled with `disabledReason`, which is not a form submit | RoleModel and asgard skills "disable submit until valid" | Unit test on `Field` and `SaveBar`; critic |
| H4 | **Keyboard handlers follow native and Radix semantics.** No `onKeyDown` or `onKeyUp` on native `<button>` or `<a>`; Radix supplies arrows, typeahead and Esc for its widgets; custom key handling exists only on custom composite widgets (board, data grid, roving lists in `lib/keyboard`) and in `keymap.ts` | Vercel "interactive elements need keyboard handlers" (read as custom widgets only) | ESLint rule against key handlers on `button` and `a`; `tests/keymap.test.mjs` |

**Resolved (lead), skills conflicts:** 09 B.3 listed these four clashes. Rulings: Raya bans shimmer (P4), sentence case beats Title Case (house rule), Chrome and Vercel beat "disable submit until valid", Chrome's native-first rule beats the literal Vercel wording. Reason: each house rule is already a tested principle in this plan; a skill is a review aid, never a source of product rules.

---

## 3. Stack and folder structure (final)

### 3.1 Stack

| Piece | Decision | Why |
|---|---|---|
| React | Upgrade 18.3.1 to 19.2.x in Phase 0 | Current shadcn components use ref-as-prop with no `forwardRef`; on 18, `asChild` triggers (Tooltip on Button) silently lose refs. `@xyflow/react` 12 and `recharts` 3 support 19. |
| Language | TypeScript 5.9 for all new files, `allowJs: true`, `strict: true`, `checkJs: false` | cva variants, the `IconName` union, token names and nav config become compile-checked; legacy `.jsx` keeps running. |
| Build | Keep Vite 5.4.11, add `@tailwindcss/vite` | Tailwind 4's Vite plugin supports Vite 5.2+. No Vite upgrade in this project. |
| Styling | Tailwind CSS 4.x, CSS-first, `@theme inline` bridge, every default namespace reset to `initial` | Only Raya tokens exist as classes. |
| Components | shadcn CLI, style `new-york`, `cssVariables: true`, `tsx: true`, `iconLibrary: none`; components owned in `src/components/ui` | User's choice; components are ours to restyle. |
| Primitives | `radix-ui` (unified package), `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css` | shadcn defaults. |
| Overlays and inputs | `cmdk`, `sonner`, `vaul`, `react-day-picker` 9 + `date-fns` 4 | shadcn's own dependencies. |
| Data | `@tanstack/react-table` 8.21, `@tanstack/react-virtual` 3 (over 100 rows), `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities` | One DataTable, one Board with keyboard drag. |
| Router | `@tanstack/react-router` (code-based route tree, no file routing), hash history first, browser history later (6.10.4) | Typed and validated search params (`peek`, `inbox`, `new`, `view`, `q`, filters, `from`), `replace` and `back`, scroll restoration on custom containers, `useBlocker` for the unsaved-changes guard (9.6). Moves in Phase 3 |
| Chat | shadcn chat components (`message-scroller`, `message`, `bubble`, `attachment`, `marker` from `new-york-v4`; `trace`, `code-block` from `radix-nova`, restyled) plus `@shadcn/react`; AI Elements patterns copied in as references, no AI SDK, no assistant-ui (7.E) | Owned code, no second state system. Makes React 19 required (`@shadcn/react` peer `>=19`) |
| Keyboard | `tinykeys` behind `src/lib/keyboard/` | Sequences (`g d`), `$mod`, layout-aware, under 1 KB. |
| Motion | CSS only (Radix `data-state`, `tw-animate-css`, `@starting-style`). No Framer Motion | Covers every case in 06 §4.1. `motion` with `LazyMotion` is a later escape hatch for shared-layout reorder only. |
| Fonts | `@fontsource-variable/manrope`, `@fontsource-variable/geist-mono` woff2 files copied to `public/fonts/` (self-hosted); `@capsizecss/metrics` (dev) for the metric-matched fallback | Tests are hermetic (`tests/lib.mjs:21-27` blocks other hosts), so Google Fonts would never load in tests. |
| Unit tests | `vitest` for pure modules (nav, keymap, format, filter tree) | The browser suites under `tests/` stay as they are. |
| Lint | ESLint 9 flat config + `eslint-plugin-better-tailwindcss` + `no-restricted-imports`; Stylelint + `stylelint-declaration-strict-value` | Blocks raw hex, raw px, lucide, legacy imports from new code (05 §4.12). |

Exact versions are pinned at install (no `^`), using the targets in 05 §4.14. Nothing is installed during planning.

**Resolved (React 19, TypeScript):** 05 recommends both; no other specialist objects. Accepted, because staying on 18 forces us to fork every shadcn component back to `forwardRef`, which defeats "components owned in-repo, updated from upstream".

**Resolved (lead), React 19 is required:** the chat base (09 Part C, ruling 5) depends on `@shadcn/react`, whose peer is React 19. React 19 is no longer an open question; it stays in Phase 0 as planned.

**Resolved (lead), `trace` and `code-block` from `radix-nova`:** 09 C.5 asked whether to take these two from the `radix-nova` registry style into a `new-york` project. Yes: same Radix base, and every `ui/` file is restyled to Raya tokens on install anyway (8.1). The project style stays `new-york`.

### 3.2 Folder structure

One tree, merging the proposals of 01 (`src/app/shell`), 05 (`src/layouts`) and 06 (`src/foundation`). Rule: domain-agnostic code never lives in `features/`; feature code never lives in `components/`.

```
src/
  app/
    App.tsx                     providers + route outlet (replaces App.jsx when the last page moves)
    main.tsx                    entry; imports app/styles/index.css only
    flags.ts                    ui flags: localStorage raya_ui + ?ui= (shell, pages.<id>)
    providers/                  theme-provider, density-provider, tooltip-provider, toaster, keyboard-provider, motion-preference
    router/
      routes.ts                 TanStack route tree: id, path, parent, title(), validateSearch, page loader, legacy loader, flag
      redirects.ts              REDIRECTS table (from App.jsx:189-283), flattened to one hop, run in root beforeLoad
      surfaces.ts               object-kind registry: defaultSurface, openObject(kind, id, { intent }) (6.10.1)
      overlay-params.ts         peek / inbox / new / connect search params, push and close logic (6.10.2)
      back.ts                   back() from history.state.from, else parent crumb with replace (6.10.3)
      list-context.tsx          ordered ids of the list the user opened from (pager, J/K)
      router-blocker.tsx        useBlocker wiring for the unsaved-changes registry (9.6)
      route-focus.tsx           focus the page h1 after in-app navigation
    nav/
      nav.config.ts             NAV groups + NAV_FOOTER (single list of places)
      settings-nav.config.ts    Settings groups and pages
      nav.badges.ts             badge selectors (inbox, agentsWaiting)
      build-nav.ts              requires filter + dynamic rows (custom objects, favorites, threads)
      resolve-active-nav.ts     longest match + ia.js homeOf for records
      __tests__/                nav.test.ts, resolve-active-nav.test.ts
    styles/
      index.css                 the one CSS entry: layer order, tailwind, tokens, legacy
      legacy.css                every old stylesheet as @import ... layer(legacy), today's order
  tokens/
    primitives.css              tier 1, the only file with hex
    semantic.css                tier 2, shadcn contract + Raya extensions, light and dark
    components.css              tier 3, per-component tokens
    typography.css              @font-face, stacks, type roles
    layout.css                  spacing roles, widths, radius, elevation, z-index, density, breakpoints
    motion.css                  durations, easings, distances, reduced motion, data-motion
    theme.css                   Tailwind v4 @theme inline bridge
    index.ts                    generated JS mirror for Recharts, React Flow, tests
    README.md                   who may reference which tier
  components/
    ui/                         shadcn primitives, owned (button.tsx, sheet.tsx, sidebar.tsx, ...)
    icons/                      icon.tsx, manifest.ts, icons.generated.ts, brand-mark.tsx, brand-logo.tsx
    patterns/                   Raya composites built only from ui/ + icons/ (section 8.2); patterns/ai/ holds the AI components (8.5)
    *.jsx, ui.jsx               LEGACY, untouched until replaced, then deleted
  layouts/
    shell/                      app-shell, app-sidebar, nav-group, workspace-switcher, user-menu, sidebar-status,
                                favorites-group, threads-group, top-bar, breadcrumbs, ask-button, ask-panel-slot
    archetypes/                 dashboard-page, collection-page, list-page, record-layout, conversation-layout,
                                workspace-layout, settings-layout, focus-layout (section 7)
    overlays/                   command-palette, shortcut-sheet, sequence-chip
  features/
    home/ inbox/ agents/ automations/ deals/ companies/ people/ events/ meetings/ tasks/ records/
    knowledge/ artifacts/ connectors/ settings/ chat/ onboarding/ auth/ import/ ds/ demo/
      <feature>/pages/  components/  hooks/  index.ts   (index.ts is the only cross-feature import surface)
  lib/
    utils.ts (cn), format.ts (money, number, date, relative), storage.ts (try/catch localStorage)
    keyboard/                   keymap.ts, keyboard-provider.tsx, use-hotkey.ts, use-roving-list.ts
    a11y/                       announce.ts, live-regions.tsx
    feedback/                   toast.ts (toast.undo), undo-stack.ts, use-just-changed.ts, use-delayed-flag.ts, use-min-duration.ts
    unsaved/                    registry.ts, use-unsaved-changes.ts, use-baseline.ts, use-guarded-close.ts, guard-dialog.tsx (9.6)
    persist/                    keys.ts (raya:<area>:v<n>:<user>), recover.ts, store-writer.ts (debounce, BroadcastChannel), migrate.ts
    search/                     palette index, ranking, prefixes and scopes (9.7)
  hooks/                        use-media-query.ts, use-container-width.ts, use-unsaved-guard.ts
  pages/, styles/, styles.css   LEGACY until Phase 6
  *.js domain modules           crm.js, store.jsx, ia.js ...: untouched; logic is reused, never forked
```

Aliases (Vite `resolve.alias` and `tsconfig.json` `paths`): `@/*` to `src/*`. shadcn `components.json`: `ui: @/components/ui`, `utils: @/lib/utils`, `hooks: @/hooks`, `tailwind.css: src/app/styles/index.css`, `baseColor: neutral`, `iconLibrary: none`.

No mass `git mv` (godbook architecture rule): a legacy file moves only in the PR that rewrites it. `src/components/ui/` (folder) and `src/components/ui.jsx` (legacy) coexist; ESLint stops new code importing `ui.jsx`, `pages/*` or `components/*.jsx`.

**Resolved (folder names):** 01 put nav and keymap under `src/app/shell`, 06 under `src/foundation`. Final: nav config lives in `app/nav` (it is routing knowledge), keyboard and a11y utilities in `lib/` (they are domain-agnostic), shell components in `layouts/shell`. One home per concern.

### 3.3 Lean code rules (from 09 Part B)

Engineering rules for every new file, taken from Chrome's Modern Web Guidance and settled against Radix and this plan. Full 30-rule table with sources and Baseline status: `audit/09-skills-vetting-and-modern-web.md` §B.2. Reviewers cite these by number (L1 to L14).

**Browser support policy (goes into `AGENTS.md`):** Baseline Widely available is free to use. Baseline Newly available is allowed when it degrades gracefully or is feature-detected, with a fallback of 20 lines or fewer and no new dependency. Limited-availability features (anchor positioning, interest invokers, `focusgroup`, customizable select, `closedby`) are not used in product code yet. Tailwind 4 already sets the floor at Safari 16.4, Chrome 111, Firefox 128.

| # | Rule | Raya stance |
|---|---|---|
| L1 | One overlay system: Radix portals everywhere; never mix native `<dialog>` or `popover` with Radix overlays (09 B.2 rule 2) | Keep Radix for Dialog, AlertDialog, Sheet, Popover, HoverCard, Tooltip, DropdownMenu, ContextMenu, Tabs, Select. Accept Radix's body scroll lock and add `scrollbar-gutter: stable` on the scroller so nothing shifts. Revisit native `<dialog>` when `closedby` and overscroll containment reach Baseline |
| L2 | Native first: no redundant roles, no positive `tabindex`, no key handlers on `<button>` or `<a>`, never `outline: none` without the 4.2 ring | House rule H4 (2.1) |
| L3 | Style from state with Radix `data-state` and `:has()` (`has-[...]`, `group-has-*`); delete React state that exists only for styling | Matches 8.3.2 rule 4 |
| L4 | Components respond to their container (`@container`, `cqi`), pages to the 4.8 tiers | Already the 4.8 rule; now sourced |
| L5 | Custom CSS lives in declared layers; no new `!important`, no `*` resets, no element selectors in feature code | Same as 12.1 R1 guard |
| L6 | `.dark { color-scheme: dark }` (and `light` on `:root`) so scrollbars, inputs and native selects follow the theme; keep shadcn's `.dark` token contract, `light-dark()` optional | Foundations adds it in Phase 1 |
| L7 | Text in `rem`; never a fixed height on a text box; `text-wrap: balance` on headings, `pretty` on body | Type roles in 4.3 |
| L8 | Reserve media space (`width`/`height` or `aspect-ratio`); full-height shells use `dvh`/`svh`, never `vh` | Shell and Sign in card |
| L9 | Animate only `transform` and `opacity`; overlays enter and exit in CSS (`@starting-style`, Radix `data-[state=closed]`); motion opts in under `prefers-reduced-motion: no-preference`; no global kill switch | 4.6 and 9.4 unchanged. View transitions for routes are **not** adopted (9.2: route content never animates) |
| L10 | Forms: native constraints and hints (`required`, `type`, `autocomplete`, `inputmode`, `enterkeyhint`), visible labels, `:user-invalid` styling, submit enabled | House rule H3 (2.1) |
| L11 | The composer auto-grows with `field-sizing: content` and `max-block-size` (56 to 200), with a feature-detected fallback under 20 lines | Replaces any autosize library |
| L12 | Code-split every route and heavy library (`@xyflow/react`, `recharts`, markdown renderer, highlighter) with `React.lazy`; Vite manual vendor chunks | Budgets in 12.2 row 23 |
| L13 | Long non-table content (chat threads, board columns, activity feeds, timelines) uses `content-visibility: auto` with `contain-intrinsic-size: auto <estimate>`, never above the fold. `DataTable` keeps TanStack Virtual above 100 rows | See the resolution below |
| L14 | Break any task over 50ms with `scheduler.yield()` (fallback `setTimeout(0)`); move work over 250ms (parsing, big filters, import mapping) to a Worker; batch DOM reads before writes | INP under 200ms is a Phase 6 gate (12.2 row 23) |

Also from 09 and adopted: one polite live region for async status (already 9.4); self-hosted woff2 with 1 or 2 preloads and no CSS `@import` for fonts (already 4.3); when React types lack a new HTML attribute, spread it with a cast instead of dropping the feature. Process note from 09 A.5: an interactive surface is reviewed on its rendered default state by an agent that did not build it (already the critic's role, 11.1).

**Resolved (lead), virtualisation threshold:** PLAN and 08 virtualise lists above 100 rows; 09 says use `content-visibility` first and virtualise only at thousands. Final: `DataTable` virtualises above 100 rows (sticky header, pinned columns and roving cell focus need a windowed model to hold the INP budget), and every other long surface uses `content-visibility` and does not virtualise. Reason: tables are where Raya grows to thousands of rows; threads and boards are not.

**Resolved (lead), Button `loading`:** the shadcn skill says its Button has no `isLoading`. Raya's owned `Button` keeps a `loading` prop (8.1: spinner after 300ms, width locked) because the 300ms rule must live in one place. The skill rule is overridden in `AGENTS.md`.

---

## 4. Foundations

Full tables: colour pairs and contrast ratios in `audit/05-foundations-components.md` §4.2 to §4.3; motion in `audit/06-interaction-motion.md` §4.2 to §4.3; shell dimensions in `audit/01-shell-navigation.md` §4.5; table and board geometry in `audit/03-pages-crm-data.md` §4.6, §4.7, §4.16; settings geometry in `audit/04-pages-knowledge-settings.md` §4.2.

### 4.1 Token architecture

Three tiers, laid out like Tesseract (`tesseract-tokens.css` primitives, semantic aliases in a separate layer, component tokens on top) but named for Raya:

1. **Primitives** (`tokens/primitives.css`): raw scales. Only file allowed to hold hex. Never referenced by components.
2. **Semantic** (`tokens/semantic.css`): the shadcn contract (`--background`, `--foreground`, `--primary`, `--muted`, `--accent`, `--border`, `--input`, `--ring`, `--sidebar-*`, `--chart-*`) plus Raya extensions (feedback, brand, AI, agent state, surfaces). Dark mode redefines this tier only. Scales never invert.
3. **Component** (`tokens/components.css`): `--button-*`, `--input-*`, `--table-*`, `--tab-*`, `--badge-*`, `--card-*`, `--dialog-*`, `--sheet-*`, `--sidebar-width*`, `--topbar-h`, `--kbd-*`.

Tailwind sees tier 2 and 3 through `@theme inline`; `--color-*`, `--radius-*`, `--shadow-*`, `--font-*`, `--text-*`, `--breakpoint-*` are reset to `initial` first, so `bg-red-500` or `rounded-3xl` simply do not exist.

Theme switching keeps `src/theme.js` (system, light, dark) but sets `class="dark"` and `data-theme` on `<html>`; `@custom-variant dark (&:where(.dark, .dark *))`.

### 4.2 Colour (starter values)

**Colour rule (user ruling, 7 Dec 2026).** Every value in this section is provisional. Final neutral, brand, status, AI and chart values come from the colour identity pass in `docs/frontend-foundation/color/` (`PALETTE.md` and `palette.css`, in progress); swapping them in is a value change only, because component code references token names, never hex. Generic agent-default palettes (Tailwind, Untitled UI, shadcn defaults) are rejected as final values. Every colour token ships a separately tuned light value and dark value (dark is never an inversion or an alpha of light), and every text and UI pair passes both WCAG 2.2 (text 4.5:1, large text and UI 3:1, focus 3:1) and APCA (starting thresholds: body text Lc 75, other UI text Lc 60, large text and icons Lc 45; `color/PALETTE.md` sets the final table), checked by the G1 contrast test in both themes. The brand green family of `#05A64D` is the one fixed input; the pass picks its steps, and a fill under white text must still pass, so `#05A64D` itself never carries white text.

Neutral is a cool graphite (hue about 260, chroma under 0.02); green is the brand. The Peerlist fill `#05A64D` is retired as a text-bearing fill (see the colour rule).

Primitives (excerpt; full list 05 §4.2): neutral `0 #FFFFFF`, `25 #FBFBFC`, `50 #F6F7F9`, `100 #EEF0F3`, `200 #E3E6EA`, `300 #D0D4DA`, `400 #A2A8B1`, `450 #868D99`, `500 #747B86`, `600 #575E69`, `700 #3F454F`, `800 #2A2F37`, `850 #1F232A`, `900 #16191F`, `950 #0E1014`. Green `450 #3DD68C`, `500 #12A660` (brand mark), `600 #0A7A45` (primary fill), `700 #086A3C` (hover). Red `600 #C9342C`, `700 #B42318`. Amber `500 #DC6803`, `700 #B54708`. Blue `500 #2E90FA`, `700 #175CD3`. Violet `400 #B9A6FF`, `700 #6941C6`.

| Semantic token | Light | Dark | Check |
|---|---|---|---|
| `--background` | `#FFFFFF` | `#0E1014` | |
| `--foreground` | `#16191F` | `#E6E8EB` | 17.6:1 / 15.5:1 |
| `--card` / `--popover` | `#FFFFFF` | `#16191F` / `#1F232A` | |
| `--primary` / `-foreground` | `#0A7A45` / `#FFFFFF` | `#3DD68C` / `#0E1014` | 5.41:1 / 10.15:1 |
| `--secondary` / `-foreground` | `#EEF0F3` / `#3F454F` | `#1F232A` / `#E6E8EB` | 8.45:1 |
| `--muted` / `-foreground` | `#F6F7F9` / `#575E69` | `#1F232A` / `#9BA1AB` | 6.10:1 / 6.07:1 |
| `--accent` (hover, selected row) | `#EEF0F3` | `#2A2F37` | |
| `--destructive` | `#C9342C` | `#FF8A80` | 5.24:1 white |
| `--border` | `#E3E6EA` | `#2A2F37` | decorative |
| `--border-strong` | `#D0D4DA` | `#3F454F` | card hover, active toolbar control, chip border (critic: referenced in 4.5 but never defined) |
| `--input` | `#D0D4DA` | `#343A44` | |
| `--ring` | `#0A7A45` | `#3DD68C` | 5.41:1 on white, 4.9:1 on `--accent` |
| `--sidebar` | `#F6F7F9` | `#0E1014` | |
| `--sidebar-foreground` | `#3F454F` | `#C4CAD3` | 9.01:1 |
| `--sidebar-accent` | `#E3E6EA` | `#1F232A` | |
| `--ai-fg`, `--ai-solid`, `--ai-bg-subtle`, `--ai-border`, `--ai-ring`, `--ai-gradient` | names final, values from `color/` (8.5) | names final, values from `color/` | aliases `--ai` = `--ai-fg`, `--ai-soft` = `--ai-bg-subtle` |
| `--control-line` | `#868D99` | `#767E8B` | 3.34:1 (WCAG 1.4.11) |

Raya extensions: `--success|warning|info|destructive` each with `-foreground`, `-soft`, `-soft-foreground`, `-line`; `--brand` (green-500, never under text); agent state `--state-ready|working|needs-you|done|paused|failed`; `--surface-inverse` (toasts, tooltips), `--overlay` (scrim `rgb(14 16 20 / .40)`), `--foreground-subtle` (placeholder and disabled only). Values in 05 §4.3 (provisional, replaced by `color/`). `--state-working` is an alias of `--ai-solid`. Names avoid the legacy `-bg`, `-text`, `-border` suffixes so both generations coexist until Phase 6.

**Resolved (focus ring):** 06 proposed green-500 `#02833B` from the old scale; 05's new scale makes the primary `#0A7A45`. Final: `--ring` = `--primary` in both themes, drawn as a 2px solid **outline** with 2px offset (06's method, survives forced-colors), overriding shadcn's `ring-[3px] ring-ring/50` everywhere (50% alpha fails 3:1).

**Resolved (sidebar tone):** 01 and 05 both recommend a light sidebar (canvas `--sidebar` with content on a white inset card); the 22 Oct owner decision was dark. Final default: light, with `data-sidebar-tone="inverted"` on the sidebar root re-pointing only the `--sidebar-*` tokens if the owner wants dark back (open question 1). No more re-pointing of global tokens.

**Resolved (AI colour):** a separate AI hue for "Raya suggests" and "Raya filled this" marks, including the 6px suggestion dot in cells (03 proposed primary green for that dot). Green then means primary and success only.

**Resolved (lead), AI tokens:** the token **names** in 08 §7.2 are final: `--ai-fg`, `--ai-solid`, `--ai-bg-subtle`, `--ai-border`, `--ai-ring`, `--ai-gradient`, with `--state-working` aliased to `--ai-solid`. The **values** (08's violets are Untitled UI defaults) are provisional and are replaced by the colour identity pass under the colour rule above. The gradient rule stays: exactly one use (the Ask composer border while focused or answering), static, interpolated in OKLCH (`linear-gradient(135deg in oklch, <stop 1>, <stop 2>)`) with an sRGB fallback declared first. Reason: the user rejected agent-default palettes and requires tuned, accessible light and dark pairs; names let Phase 1 ship now and the palette land later as a value swap. Supersedes the hex values in `build/decisions.md` line 4.

### 4.3 Typography

Families (self-hosted, `font-display: swap`):

```css
--font-sans: "Manrope Variable", "Manrope Fallback", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
--font-mono: "Geist Mono Variable", ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
```

- Manrope latin `wght` woff2 preloaded in `index.html`; latin-ext with its own `unicode-range`; Geist Mono loads on first use. Delete Plus Jakarta Sans and Work Sans files.
- `Manrope Fallback` is generated by `scripts/build-font-fallbacks.mjs` from `@capsizecss/metrics` (`size-adjust`, `ascent-override`, `descent-override`, `line-gap-override` on `local("Arial")`), so the swap does not shift layout.
- Body: `-webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility`. No alternative font argued: Manrope's large x-height reads well at 13px and it has true tabular figures. Cost: it is wider than Plus Jakarta, so the truncation sweep (`tests/sweep.test.mjs`) re-runs after the swap.

Type roles (Tailwind `--text-*` with line-height, weight and tracking sub-keys). Weights 400, 500, 600 only. Nothing under 12px except `kbd`.

| Role | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `text-display` | 28 / 36 | 600 | -0.025em | Home greeting only |
| `text-title-lg` | 24 / 32 | 600 | -0.02em | Record header name |
| `text-title` | 20 / 28 | 600 | -0.02em | Page title (H1 in `PageHeader`) |
| `text-heading` | 16 / 24 | 600 | -0.015em | Section titles, sheet and dialog titles |
| `text-subheading` | 14 / 20 | 600 | -0.01em | Card titles, group headers, board column titles |
| `text-body` | 14 / 20 | 400 (500 for nav rows and row names) | -0.006em | Default UI text, inputs |
| `text-ui` | 13 / 20 | 500 | -0.003em | Buttons, tabs in toolbars, menu items, table cells at compact |
| `text-small` | 13 / 18 | 400 | 0 | Secondary lines, helper text |
| `text-meta` | 12 / 16 | 500 | 0.005em | Timestamps, sidebar group labels, badges. Never a sentence |
| `text-kpi` | 24 / 32 mono | 500 | -0.02em | KPI values, record amounts |
| `num` utility | inherits | 500 | -0.01em | Geist Mono, `tabular-nums slashed-zero` |
| `kbd` | 11 / 16 mono | 500 | 0 | Key caps (the one sub-12 exception) |

Geist Mono rule: money, numbers, counts, percentages, durations, clock times (`16:00`), IDs, code, key caps. Not dates with words ("Dec 24, 2026" uses Manrope with `tabular-nums`), not prose numbers, not status words.

Tabs: page tabs are `text-body` 500 (600 selected); view pills are `text-ui`. Sentence case everywhere.

### 4.4 Spacing, widths, radius

4px base (`--spacing: 4px`). Allowed steps: 0, 2 (icon nudge only), 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80.

| Role token | Value | Use |
|---|---|---|
| `--space-inline-xs` | 4 | Icon to text in badges and meta |
| `--space-inline-sm` | 8 | Icon to label in buttons; buttons in a group |
| `--space-inline-md` | 12 | Between toolbar controls |
| `--space-inline-lg` | 16 | Between toolbar clusters |
| `--space-stack-xs` | 4 | Title to meta line; label to helper |
| `--space-stack-sm` | 8 | Label to control; rows in a compact list |
| `--space-stack-md` | 12 | Section heading to its content; blocks in a card |
| `--space-stack-lg` | 16 | Form fields; card grid gap |
| `--space-stack-xl` | 24 | Field groups |
| `--space-section` | 32 | Between page sections (dashboard, settings, record overview) |
| `--space-page-x` | 24 (>= 1024), 20 (768 to 1023), 16 (< 768) | The one left edge: every band, banner, grid and first table cell |
| `--space-page-top` | 20 | Top bar to page title |
| `--space-card` | 16 (compact 12) | Card inset |

**Resolved (gutter and section gap):** 02 and 05 said 24/20/16 and 32; 04 wanted 40px settings and collection padding and a 40px settings section gap. Final: 24/20/16 and 32 everywhere, because one rhythm across siblings is the point; a 40px exception on Settings would make it the only page with a different edge.

#### 4.4.1 Vertical rhythm, band budget and void rules (critic addition)

The audits gave band heights in four places; this is the one table. Bands are fixed heights so nothing wraps (P10). "Gap after" is the space between this band's box and the next one; bands that share a hairline have gap 0.

| Band | Height | Inner padding | Gap after | Divider |
|---|---|---|---|---|
| Inset gap (shell) | 8 | | 0 | none |
| Shell banner (`ShellBanner`, only when an admin state is on, section 6.5.1) | 36 | x `--space-page-x` | 0 | 1px `--border` bottom |
| `TopBar` | 48 | x 12 (trigger) / `--space-page-x` (content) | 0 | 1px `--border` bottom |
| `PageHeader` (all archetypes except Dashboard) | 56 | top 20, bottom 8, x `--space-page-x` | 0 | none |
| `PageHeader` Dashboard (greeting + date) | 94 | top 20, title 36 + 4 + meta 18 (`text-small`), bottom 16 | 0 | none |
| `PageTabs` | 40 | x `--space-page-x`, tab gap 20 | 0 | 1px `--border` bottom (the 2px indicator sits on it) |
| `Toolbar` | 48 | y 8 (32 controls), x `--space-page-x` | 0 | none |
| Chips band (`ActiveFilterBar`) | 40 | y 6 (28 chips), x `--space-page-x` | 0 | 1px `--border` bottom |
| Table head | 36 (32 compact) | x 12 | | 1px `--border` bottom |
| Record header block | auto (title-lg 32 + meta 20 + actions) | top 20, bottom 16 | 0 | none |
| Record key strip | 60 (label 16 + 4 + value 20, y 10) | x `--space-page-x` | 0 | 1px `--border` top and bottom |

Content rhythm inside the scroller:

| Between | Value | Token |
|---|---|---|
| Last header band and first content block (non-table pages) | 16 | `--space-stack-lg` |
| Section and section (dashboard, record overview, settings) | 32 | `--space-section` |
| Section heading and its card or list | 12 | `--space-stack-md` |
| Cards in a grid | 16 | `--space-stack-lg` |
| Rows inside a `ListCard` | 0 (1px divider), row padding 12 x 16 | |
| Last content block and scroller end | 48 | `--spacing` x 12 (Tailwind `pb-12`) |

Void and cluster rules (critic checks them on every screenshot; `tests/frame.test.mjs` asserts 1 to 3):
1. No empty vertical run over 64px inside the content region above the last content block (catches the 20vh Home pad and the 440px Settings band).
2. Content never sits vertically centred in a tall region. Empty states are top-aligned, 48px below the last band.
3. A content column narrower than its region by more than 400px must be a declared width token (`--width-read`, `--width-dashboard`, `--width-settings`, `--width-collection`), centred; otherwise it stretches. No other `max-width` in feature code.
4. Unrelated clusters are at least 16px apart; related controls inside a cluster 4 to 12px (inline roles). A cluster of more than 5 equal-weight controls is a defect: fold into a menu (P2).
5. Every horizontal band starts its first text at `--space-page-x` (P6).

Layout widths (own tokens, never spacing): `--width-read: 720`, `--width-dashboard: 1112` (760 main + 32 + 320 rail), `--width-settings: 960`, `--width-collection: 1280`, `--width-record-main: 880`, `--width-rail: 380` (320 to 480), `--width-ask: 400`, `--sheet-sm: 480`, `--sheet-md: 560`, `--sheet-lg: 720`, `--sheet-xl: 960`, `--sheet-peek` (560 at >= 1280; `calc(100vw - 48px)` from 768 to 1279; below 768 the peek renders as a full-screen page with a back chevron), `--dialog-sm: 400`, `--dialog-md: 560`, `--dialog-lg: 720`, `--palette-w: 640`.

**Resolved (sheet sizes):** 01 wanted a 440 inbox, 02 480, 05 a 400/560/720/960 scale. Final: 480/560/720/960, Inbox at 480.

**Resolved (lead), peek width:** 03 proposed a 480 peek; 07 a 560 peek. Final: 07, as the `--sheet-peek` token above, because a record peek carries a header, key fields, Raya's read and related sections. Queue sheets (Inbox) stay 480; document previews (email thread, file, knowledge item) 720; 07's 440 question-comments sheet becomes 480 (no off-scale size). Below 768 every side sheet is full screen with the back chevron where the close X was (07 §6.4), and dialogs become `vaul` bottom sheets; this replaces 7.I's old 640 cut-off so the phone tier of 4.8 has one rule.

Radius (shadcn `--radius: 8px`): `sm 4` (checkbox, kbd), `md 6` (count badge, tooltip, sm buttons), `lg 8` (buttons md/lg, inputs, selects, menu items, board cards), `xl 12` (cards, popovers, menus, toasts, board columns, inset content card), `2xl 16` (dialogs, palette, composer), `full` (status badges, avatars, switches). Concentric rule: inner = outer minus inset (popover 12 with 4px inset gives 8px items). Sheets are square on the attached edge.

### 4.5 Elevation

Cards at rest: 1px `--border`, no shadow. Floating layers: border plus shadow, so they read in both themes.

| Token | Light | Use |
|---|---|---|
| `--shadow-xs` | `0 1px 2px 0 rgb(14 16 20 / .05)` | Outline buttons, segmented thumb |
| `--shadow-sm` | `0 1px 3px 0 rgb(14 16 20 / .08), 0 1px 2px -1px rgb(14 16 20 / .06)` | Card hover, board card hover |
| `--shadow-md` | `0 4px 12px -2px rgb(14 16 20 / .08), 0 2px 4px -2px rgb(14 16 20 / .05)` | Popover, menu, select, hover card, bulk bar |
| `--shadow-lg` | `0 12px 32px -6px rgb(14 16 20 / .14), 0 4px 8px -4px rgb(14 16 20 / .06)` | Dialog, palette, tablet sidebar peek |
| `--shadow-xl` | `0 24px 64px -12px rgb(14 16 20 / .24)` | Sheet |

Dark values add `0 0 0 1px rgb(255 255 255 / .06)` to md and up (05 §4.7).

**Resolved (card hover):** 02 wanted a 1px lift, 04 and 06 said no lift. Final: no movement on hover; border to `--border-strong` and `--shadow-sm` in 100ms.

### 4.6 Motion

Adopted from 06 (motion owner), replacing 05's 80/120/160/200/240 set.

```css
--duration-fast: 100ms;      /* hover colour, press, check, tooltip */
--duration-base: 150ms;      /* menus, popovers, select, tab indicator */
--duration-moderate: 200ms;  /* dialog, toast, sidebar width, row collapse */
--duration-slow: 300ms;      /* sheet enter, number count */
--duration-exit-base: 100ms; --duration-exit-moderate: 150ms; --duration-exit-slow: 200ms;
--duration-highlight: 1200ms;/* "just changed" fade, the one long timing */
--ease-standard: cubic-bezier(0.2, 0, 0, 1);
--ease-enter: cubic-bezier(0.16, 1, 0.3, 1);
--ease-exit: cubic-bezier(0.4, 0, 1, 1);
--ease-spring: linear(0, 0.058, 0.191, 0.353, 0.514, 0.658, 0.776, 0.867, 0.933, 0.978, 1.006, 1.021, 1.027, 1.028, 1.026, 1.021, 1);
--motion-shift: 4px; --motion-scale-in: 0.97; --motion-press: 0.98; --motion-press-icon: 0.94; --motion-lift: 1.02;
```

Reduced motion keeps 100 to 150ms fades and zeroes travel and scale (06 §4.2). In-app setting `html[data-motion="system|reduce|off"]`. Raya runs at motion intensity 3: state changes only, nothing ambient, no stagger, no count-up on load.

**Resolved (durations):** 300ms sheets exceed 05's 240 cap, but `--ease-enter` reaches 90% of travel in about 40% of the time, so the sheet visually lands near 120ms. Exits are always shorter.

### 4.7 Z-index (roles)

| Token | Value | Layer |
|---|---|---|
| `--z-base` / `--z-raised` | 0 / 1 | Page / inside a component |
| `--z-sticky` | 10 | Sticky table header, toolbar, pinned column |
| `--z-topbar` | 20 | Top bar |
| `--z-sidebar` | 30 | Docked sidebar, docked Ask panel |
| `--z-peek` | 40 | Tablet sidebar peek, floating bulk bar |
| `--z-overlay` | 50 | Scrim |
| `--z-sheet` | 60 | Sheet, mobile nav sheet |
| `--z-dialog` | 70 | Dialog, alert dialog, command palette, shortcut sheet |
| `--z-popover` | 80 | Menus, selects, popovers, hover cards (above dialogs so menus open inside them) |
| `--z-toast` | 90 | Toasts |
| `--z-tooltip` | 100 | Tooltips |
| `--z-skip` | 110 | Skip link |

**Resolved:** 01 put the palette (70) above popovers (60); 05 put popovers above dialogs. Final is 05's order, because the palette and every dialog host selects and menus that must render on top.

### 4.8 Breakpoints and density

Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`, `3xl 1920`. The 20 legacy widths die with the legacy CSS. Components respond to their container (`@container`), pages to these tiers:

| Width | Sidebar | Gutter | Header actions | Ask panel | Record rail |
|---|---|---|---|---|---|
| >= 1280 | Docked, expanded or rail (persisted) | 24 | 2 labelled + More | Docked 400 card; at 1280 to 1439 it collapses the sidebar to rail while open | Inline 380 |
| 1024 to 1279 | Rail by default, peek overlay on toggle | 24 | 2 labelled + More | Right sheet | Inline 340 |
| 768 to 1023 | Rail, peek overlay | 20 | Secondary icon-only | Right sheet | Sheet |
| < 768 | Left sheet (288) | 16 | Primary only (icon if title would truncate), rest in More | Full-screen sheet | Tabs after Overview |

Density: `:root` default (controls 28/32/36, table rows 40, header 36, cell-x 12); `[data-density="compact"]` (24/28/32, rows 32, header 32, cell-x 8, card 12). Per-view table row height (Compact 32, Default 40, Relaxed 52) lives in the Display menu and is stored with the view; it overrides only `--table-row-h` for that table and wins over the app density.

**Resolved (density names, critic):** the plan used "comfortable" for the app default (rows 40) and for a per-view row height (52), and 05 Q8 used it for the default too. Final names: app density `default | compact` (attribute absent or `data-density="compact"`), per-view row height `compact | default | relaxed`. "Comfortable" is not a token name anywhere. Open question 5 is answered in these words. `(pointer: coarse)`: controls 40, rows 48, sidebar rows 40; 44px hit areas via `::after` insets.

---

## 5. Icons: Iconsax Pro

### 5.1 Consumption plan

1. **Manifest is the source.** `src/components/icons/manifest.ts` maps each Raya **semantic name** (today's 125 names plus entity names from `src/ontology.js`) to an Iconsax Pro `{ family: "rounded", category, name }`. Product code always uses semantic names (`deal`, `company`, `inbox`), never Iconsax names, so `data-icon` and `tests/icon-ontology.test.mjs` keep working and a glyph swaps in one line.
2. **Export.** The Icon agent connects to the Iconsax MCP (once the user connects it) and pulls `linear`, `bulk` and `bold` SVGs for every manifest entry (about 130 names, about 390 files) into `assets/iconsax/rounded/<variant>/<category>/<name>.svg`. Without the MCP, the same files come from the user's Iconsax Pro download.
3. **Build.** `scripts/build-icons.mjs` is rewritten: normalise to a 24x24 viewBox, strip width and height, `stroke`/`fill` to `currentColor`, keep bulk's secondary `opacity` layer, emit `icons.generated.ts` with three maps and an `IconName` union. A missing name or variant fails the build.
4. **Fallback.** If the Pro export is blocked by licence, use the free `iconsax-reactjs` package read at build time only (same drawing language, different names), recorded per name in the manifest. Never mix Fluent and Iconsax on one screen. Never the Tesseract icon CDN.
5. **Verification.** Every "glyph check" row in 05 §4.13 is confirmed visually through the MCP before Phase 2 closes; misses get the closest linear glyph and a note in the manifest. Exceptions with no Pro equivalent: the 6-dot drag handle (custom glyph, like Tesseract's justified exception).

Full name mapping (Fluent today to Iconsax Pro): `audit/05-foundations-components.md` §4.13. Sidebar and settings names in 01 §4.3 and 04 §4.11 are proposals that the manifest owns; nav config references semantic names only.

**Resolved (icon names in nav):** 01 wrote Iconsax names (`home-2`, `cpu-charge`) straight into `nav.config`; 05 wrote category paths. Final: nav config uses semantic names; only the manifest knows Iconsax names.

### 5.2 Icon API

```tsx
type IconSize = "xs" | "sm" | "md" | "lg";          // 14 | 16 | 20 | 24
type IconVariant = "linear" | "bulk" | "bold";      // default linear
interface IconProps extends React.SVGProps<SVGSVGElement> {
  name: IconName;           // Raya semantic name, typed from the manifest
  size?: IconSize;          // default "md" (20) in nav, "sm" (16) in buttons and toolbars
  variant?: IconVariant;    // explicit override
  active?: boolean;         // true -> bulk (current nav row, selected tab, on chip)
  label?: string;           // set -> role="img" + aria-label; unset -> aria-hidden
}
<Icon name="deal" />                         // linear
<Icon name="home" active={isCurrent} />      // bulk when current
<Icon name="pin" variant="bold" size="sm" /> // bold only for 16px on-states (pinned, starred)
```

Stroke and sizing (critic addition): Iconsax linear is drawn at 1.5px on a 24 grid, so it renders 1.25px at 20 and 1px at 16. Keep the native stroke (no `vector-effect`, no rescaled stroke). Size `xs` 14 is allowed only for decorative glyphs inside badges and meta lines (stroke 0.875px is too faint for a control); any clickable icon is at least 16 in a 28 or 32 hit area. Icons align to text with `size-4`/`size-5` boxes and `shrink-0`, never by baseline nudges; the 2px "icon nudge" spacing step exists only for optical alignment inside 20px badges.

One `<svg>` per icon (today renders two, `icons.jsx:24-25`), `data-icon` and `data-variant` kept for tests. House rule encoded: linear by default, bulk for selected or active, bold only for small on-states where bulk's two tones are illegible. Every shadcn component installed with `lucide-react` imports is rewritten to `<Icon>` on install; ESLint blocks `lucide-react`, `iconsax-reactjs` and `@iconify/*` outside `src/components/icons/`. `BrandMark` is the only place the Raya spark renders.

---

## 6. App shell

### 6.1 Decision summary

- `AppShell` on shadcn sidebar-07 primitives: `SidebarProvider` (controlled `open`/`onOpenChange`, cookie write removed), `Sidebar collapsible="icon" variant="inset"`, `SidebarInset` holding `TopBar` and `<main id="main">`.
- One `nav.config.ts` feeds the sidebar, the mobile sheet, the command palette, the G-keys, the shortcut sheet, breadcrumbs and document titles (HMS `sidebarMenuConfig` pattern). Pure `buildNav(ctx)` and `resolveActiveNav(route, nav)` are unit-tested against every route in `routes.ts`.
- Sizes: expanded 256, rail 56, mobile sheet `min(85vw, 288px)`, top bar 48 (56 on phones), nav rows 32 (40 coarse), icons 20, 12px between groups, no hairlines.
- Rows are `<a href>` links (`SidebarMenuButton asChild`), so Cmd-click, middle-click and copy link work.

**Resolved (sidebar width):** 01 said 256, 05 and 04 248, 02 240. Final 256 (`16rem`, shadcn's default constant), because it fits "Automations" plus a two-digit badge plus a 4px gutter at 14px Manrope without truncation; rail 56 (04's 64 rejected). Mobile 288 (`18rem`) over 01's 300 to keep rem steps.

### 6.2 Sidebar IA

```
[R] Ben's workspace           v      header 56 (aligns with top bar line)
[Search                      ⌘K]     32px row, opens palette

Home                                  G H
Inbox                          13     G I   opens the Inbox sheet (attention badge)

Records
Deals                                 G D
Companies                             G C
People                                G P
Leads                                       (only when the Leads object is on)
Events                                G E
<custom objects with inSidebar>             max 6 rows visible in Records, then "More" row with a menu

Raya
Agents                          2     G A   neutral badge: agents waiting on you
Automations                           G U
Knowledge                             G K
Artifacts                             G R

Favorites                       v           collapsible, hidden when empty, max 7 then "Show all"
Threads                     +   v           pinned, then recent (max 8), "All threads"
-------------------------------------- footer
[status: Acme review in 12 min | sync 64%]  one card at a time
Connectors                            G O
Settings                              G ,
(B) Ben Morgan                  ^
```

- Group labels `text-meta` 600, sentence case, at least 4.5:1.
- Badges only on Inbox (attention soft tone: `--primary` text on 14% primary fill) and Agents (neutral). Everything else is a dot or nothing. Counts Geist Mono, max "99+".
- Settings mode: on `#/settings/*` the sidebar content swaps to `settings-nav.config.ts` groups (Workspace, Approvals and safety, CRM, Billing, Your account; 04 §4.2 table), header becomes "Back to app", which runs the shared `back()` with `from` set at the first settings entry (6.10.3), replacing the `raya_settings_back` sessionStorage key.
- Dead code removed: `WORK_NAV`, `NAV_SECTIONS`, `NavSection`, the "Show more" beginner row (`Shell.jsx:46-52,174-182,197-202`).

**Resolved (Companies hub):** 03 asked whether People, Leads, Renewals should be sidebar rows (so a list page never stacks module tabs over view tabs); 01 kept them as tabs under Companies. Final: every record object with `inSidebar: true` is its own Records row (Deals, Companies, People, Leads, Events, then custom objects), and the Records group shows at most 6 rows before a "More" row. Meetings and Attendance are `inSidebar: false` and reachable from Home, records, the palette and their parent's More menu. Reason: one tab grammar per list page (view pills), and custom objects finally have a scalable home. Confirm in open question 3.

**Resolved (notifications entry):** 02 wanted a top-bar bell, 01 a sidebar row. Final: "Inbox" sidebar row at >= 768 (rail shows the icon with a dot), and the bell with count in the mobile top bar. The top bar stays free of global badges on desktop.

#### 6.2.1 Sidebar scalability rules (critic addition)

The user's core complaint is "small and not scalable". These rules make growth a config change, not a redesign.

1. **Two levels, never three.** Group > row. A module's sub-pages are `PageTabs` on its page, never nested sidebar rows (the HMS tree needed a second panel; Raya does not). The only expandable rows are the Favorites and Threads groups.
2. **Adding a place is one config row.** `nav.config.ts` row: `{ id, label, icon (semantic), href, match[], keys?, badge?, badgeTone?, requires?: { plan?, role?, flag? }, action? }`. There is no `stage` filter: the sidebar never grows or shrinks as a new account unlocks features (10 §4.2, heuristic 4); first-run disclosure happens inside pages. `buildNav(ctx)` filters by `requires` (HMS `sidebarFeatureFilter.js` pattern, pure, unit-tested) and appends dynamic rows (custom objects with `inSidebar`, favorites, threads).
3. **Group budgets.** Top block 2 rows (Home, Inbox). Records 6 visible then a "More" row whose menu lists the rest with their icons and a "Customize" item. Raya group 4 rows (fixed). Favorites 7 then "Show all". Threads 8 then "All threads". Footer 3 rows plus status card. Worst case visible rows: 2 + 7 + 4 + 8 + 9 + 3 = 33.
4. **Scroll regions.** Header (workspace switcher + Search, 56 + 40) and footer (status card + Connectors + Settings + user, about 172) are pinned; only the middle nav scrolls (`SidebarContent` with `overflow-y: auto`, `overscroll-behavior: contain`, 12px top and bottom fade masks when scrolled). At 1440x900 with seed data nothing scrolls; at 1366x768 and 1024x768 the middle scrolls and the active row is scrolled into view (`block: "nearest"`) on navigation.
5. **Customize sidebar** (Phase 7, scoped now so the config supports it): row context menu (right click or `.` on a focused row) with "Hide from sidebar", "Move up", "Move down"; "Customize" in the Records More menu opens a 480 sheet with a checklist and drag order per group. Stored in `raya:sidebar:layout:v1` as `{ hidden: string[], order: Record<groupId, string[]> }`; Home, Inbox, Settings cannot be hidden. Hidden places stay in the palette and G keys.
6. **Labels never truncate in seed data.** 256 fits "Automations" + 2-digit badge. Longer custom object names truncate with `TruncatedText` (tooltip only when truncated); user-made names are capped at 24 characters in the object editor.
7. **Rail parity.** Every expanded row has a rail icon with a tooltip carrying label and keys; no row exists only in one state. Group labels become a 12px gap plus a 16px hairline. The "More" row becomes an icon button opening the same menu to the right.
8. **Keyboard.** Rows stay ordinary links in Tab order (screen readers expect that; the skip link bypasses them), and arrows, Home and End also move between rows inside `<nav aria-label="Main">`; Enter follows the link; `[` toggles. Tested in `tests/keymap.test.mjs`.

Sidebar icon excerpt (semantic name to Iconsax Pro rounded, from 05 §4.13; linear at rest, bulk when the row is current):

| Row | Semantic | Iconsax Pro | Row | Semantic | Iconsax Pro |
|---|---|---|---|---|---|
| Home | `home` | `essential/home-2` | Agents | `agent` | `ai/ai-chatbot` |
| Search | `search` | `search/search-normal` | Automations | `flow` | `ui-design/flow` |
| Inbox | `inbox` | `emails-messages/direct-inbox` | Knowledge | `knowledge` | `school-learning/book-open` |
| Deals | `deal` | `essential/briefcase` (glyph check) | Artifacts | `artifact` | `content-edit/document-text-2` |
| Companies | `company` | `building/building` | Threads | `chat` | `emails-messages/message-text` |
| People | `person` | `users/profile-2user` | Connectors | `connector` | `energy/plug` (glyph check) |
| Events | `event` | `time/calendar` | Settings | `settings` | `settings/setting-2` |
| Sidebar toggle | `sidebar` | `programming/sidebar-left` | Favorite on | `star` | `support-like-question/star` (bold) |

### 6.3 Wireframes

Desktop 1440, expanded, Ask closed:

```
+--------------------------+-------------------------------------------------------------------------------+
| [R] Ben's workspace    v | +---------------------------------------------------------------------------+ |
|                          | | [|] | Deals                                 [Search ⌘K]   [Ask ⌘J]          | | top bar 48, sticky
| [o] Search          ⌘K   | |---------------------------------------------------------------------------| |
|                          | | Deals  12                                  [Review 9] [+ New deal] [...]  | | page header 56
| [h] Home                 | |---------------------------------------------------------------------------| |
| [i] Inbox           13   | | (All 12)(Open 9)(Closing 30d 3)[+]   [Search][Filter][Sort][Display][T|B]| | toolbar 48
|                          | | Stage is Proposal x   Owner is me x   + Filter      Clear  [Save view]    | | chips 40 (only if any)
| Records                  | |===========================================================================| |
| [$] Deals       (active) | | [ ] Deal                     Company       Stage        Amount  Close date | | table head 36
| [#] Companies            | | [ ] Acme Corp, Platform ex.  [] Acme Corp  Negotiation $420,000 Dec 24     | | rows 40
| [p] People               | |  ...  (only this region scrolls, both axes)                               | |
| [e] Events               | |                                                                           | |
| Raya                     | |                                                                           | |
| [a] Agents           2   | |                                                                           | |
| [f] Automations          | |                                                                           | |
| [k] Knowledge            | |                                                                           | |
| [d] Artifacts            | |                                                                           | |
| Favorites             v  | |                                                                           | |
| Threads           +   v  | |                                                                           | |
|--------------------------| |                                                                           | |
| [Acme review · 12 min]   | |                                                                           | |
| [l] Connectors           | |                                                                           | |
| [g] Settings             | |                                                                           | |
| (B) Ben Morgan        ^  | +---------------------------------------------------------------------------+ |
+--------------------------+-------------------------------------------------------------------------------+
   256, canvas tone            8px inset gap, content card radius 12, 1px border
```

Collapsed rail (56): icons centred in 36px buttons, tooltip "Deals  G D" on hover and focus (`TooltipProvider delayDuration={300} skipDelayDuration={150}`, side right, 8px offset), badges become 6px dots, group boundaries are a 12px gap with a 16px centred hairline, Favorites hidden, Threads collapses to one icon linking `#/chats`, status card becomes an icon with a live dot.

```
+------+--------------------------------------------------------------+
| [R]  | [|] | Companies › Acme Corp        1/11 [^][v]  [Ask ⌘J]     |
| [o]  |--------------------------------------------------------------|
| [h]  |  record header ...                                           |
| [i]• |                    +---------------+                          |
|  --  |   (hover on [$]) > | Deals     G D |                          |
| [$]  |                    +---------------+                          |
| [#]  |                                                              |
| [p]  |                                                              |
| [e]  |                                                              |
|  --  |                                                              |
| [a]• |                                                              |
| [f]  |                                                              |
| [k]  |                                                              |
| [d]  |                                                              |
|  --  |                                                              |
| [m]  |  Threads icon                                                |
| [l]  |                                                              |
| [g]  |                                                              |
| (B)  |                                                              |
+------+--------------------------------------------------------------+
```

Tablet 768 to 1279: rail by default; the trigger opens a 256 peek over content (`position: fixed`, `--z-peek`, `--shadow-lg`, no scrim, content does not reflow); closes on Esc, outside pointerdown, navigation or the toggle. Not persisted.

Phone < 768: top bar 56 `[=] Deals  [search] [ask] [bell 13]`; the menu opens the same sidebar content as a left sheet (focus trapped, closes on navigate). No separate mobile menu and no separate item list.

### 6.4 Collapse and persistence

| Width | Default | Toggle (`[`, `⌘B`, trigger, `SidebarRail`) | Persisted |
|---|---|---|---|
| >= 1280 | Expanded on first visit | Expanded and rail, pushes content, width 200ms `--ease-standard`, labels fade out first (100ms) | `raya:sidebar:v1` = `{"open":true}` (migrated once from `raya_side_mini`) |
| 768 to 1279 | Rail | Peek overlay | No |
| < 768 | Hidden | Left sheet | No |

The trigger lives in one place in both states: the top bar's left edge (`SidebarTrigger`, `sidebar` icon, tooltip "Toggle sidebar  [ "). The sidebar header never carries a toggle. Group fold state in `raya:sidebar:groups:v1`. All storage through `lib/storage.ts` (try/catch, in-memory fallback, HMS `readPinned` pattern).

Edits to the owned `components/ui/sidebar.tsx`: width constants read from tokens; cookie write removed; `⌘B` skipped inside `contenteditable` or `[data-rich-text]`; `isTablet` in context with `data-peek="true"` rendering; coarse-pointer row heights.

### 6.5 Top bar and page header

**Resolved (one layer or two):** 01 made the top bar the page header row (title as the current crumb, page actions in the bar, first row at 140px); 02 and 04 wanted a 48px top bar plus a separate page header with a 20/28 title (188px). Final: **two layers**, because (a) the user asked for a top bar on every page and a page header as distinct parts, (b) a 20/28 H1 is the hierarchy the type audit says is missing, (c) putting 2 page actions, More, Search and Ask in one 48px bar is exactly the overflow that wraps today at 1024. 196px (188 plus the 8px inset gap) is still 9 to 41px better than today. To keep it calm: the breadcrumb is small (14/20) and the H1 is the only large title; on scrolling pages the top bar shows a condensed title and the primary once the page header leaves the viewport.

`TopBar` (shell-owned, 48px, sticky, `--z-topbar`), left to right:
1. `SidebarTrigger` (32px ghost icon button).
2. 1px x 16px separator. On record pages and other pages below the module index (7.J depth 2 and 3), a 28px back chevron follows at every width, running `back()` (6.10.3), tooltip "Back to {from title}".
3. `Breadcrumbs` from `routes.ts`: ancestors as links (14/20 500 muted), current crumb 14/20 500 foreground. At most 3 visible; deeper trails collapse the middle into `BreadcrumbEllipsis`. On record pages the `RecordPager` follows ("3 of 7", previous and next, `J`/`K`).
4. Flexible gap. When the page header has scrolled out: condensed title (14/20 600) and the page primary (sm).
5. Search trigger (ghost, "Search" + `⌘K` kbd; icon-only under 1024).
6. `AskButton` (ghost, label "Ask" + `⌘J`; icon-only under 1024; `aria-pressed` while open). Hidden on Home and in conversations, which have their own composer.
7. Phone only: Inbox bell with count.

`PageHeader` (in the page, 56px band, padding-top 20, `--space-page-x`): H1 `text-title`; optional count in Geist Mono 13/20 muted right after the title; optional meta `text-small` muted, a live fact of at most 60 characters ("6 running, 2 drafts"), never a description, rendered **inline on the title's baseline** 12px after the count (not a second line, so the band stays 56 and P10 holds), hidden under 1024 (the fact is still in the content); right: at most 2 actions (the primary last, rightmost) then More. The Dashboard archetype is the one two-line header (94, section 4.4.1). Record headers use the record block in 7.D, padding-top 20 like every page (the 24 in 7.D was a slice value, superseded). It publishes `{ title, primary }` to the shell for the condensed state and the phone title.

```tsx
<PageHeader
  title="Deals" count={12} meta={null}
  actions={[{ id: 'review', label: 'Review', count: 9, icon: 'task', variant: 'outline', onSelect }]}
  primary={{ id: 'new', label: 'New deal', icon: 'plus', keys: 'n', onSelect }}
  more={[{ id: 'import', label: 'Import', icon: 'upload' }, { id: 'cycle', label: 'Sales cycle' }]}
/>
```

Overflow is the component's job, measured on its container: >= 1024 two labelled actions; 768 to 1023 secondary icon-only with tooltip; < 768 everything except the primary goes into More, and the H1 moves into the top bar (the band then holds only the actions row, 44px). No band ever wraps.

Search inputs, view switchers and filters are never header actions: they live in the toolbar.

#### 6.5.1 Shell banner slot (critic addition)

`AdminBanner` (`src/pages/Admin.jsx:355-367`: writes paused, sandbox connection, prototype "viewing as" role) renders today inside `<main>` above every page (`App.jsx:390`) and was not placed by any audit. Final: `ShellBanner` in `layouts/shell/`, a 36px band **above** the `TopBar` inside the inset card, full width, one banner at a time (priority: writes paused > view-as > sandbox; the others are listed in its More), `Alert`-styled tone (warning, info, neutral) on the soft token, icon 16 + one sentence `text-small` + one link-button action right. It is part of the band budget (P1 adds 36 when shown) and is the only global banner; page-level warnings use an `Alert` under the page's last header band. `role="status"`, not dismissible (state banners clear when the state clears).

**Resolved (descriptions):** 04 allowed a 3 to 6 word description; 01, 02 and 06 remove them. Final: no descriptions anywhere; their content moves to empty states. Only live facts are allowed in the meta line.

### 6.6 Page tabs

`PageTabs` for route-level sections inside one module (Agents: Agents, Jobs, Activity, Skills, Library). Route tabs are `<nav aria-label="Agents sections">` with links and `aria-current="page"`; in-page tabs (record sections, sheet tabs) are Radix `Tabs` with real panels and arrow keys. Look: 40px row, sentence case, `text-body` 500 muted, 600 foreground when selected, 2px `--foreground` indicator that slides (150ms), 20px gap, count badge after every label including 0 (Geist Mono 12/16, neutral, radius 6). Overflow: More dropdown at >= 768, horizontal scroll with edge fades below. Sticky under the top bar on scrolling pages.

`ViewTabs` (saved views of one list) are a different, deliberate grammar: 28px pills in the toolbar's left half (03 §4.3). A page never shows `PageTabs` and `ViewTabs` with the same meaning; list pages use only `ViewTabs`.

**Resolved (tab indicator colour):** 03 proposed a `primary` underline; 01, 02, 05 neutral. Final: `--foreground`, so green stays the action colour. The 2px indicator is the one allowed exception to `tests/lines.test.mjs` (1px lines), whitelisted by `data-slot=tab-indicator`.

### 6.7 Command palette

shadcn `CommandDialog` on cmdk, 640 wide, 12vh from top, radius 16, `--shadow-lg`. Replaces `GlobalSearch.jsx` and keeps its `hit`/`score` ranking (`GlobalSearch.jsx:37-52`) as the cmdk `filter`.

```
+----------------------------------------------------------------+
| [search] Search or run a command                           esc |
|----------------------------------------------------------------|
| On this page                                                   |
|   New deal                                                  N  |
|   Switch to table                                     Shift T  |
| Go to                                                          |
|   Home                                                   G H   |
|   Deals                                                  G D   |
| Recent                                                         |
|   Acme Corp, Platform expansion                         Deal   |
|----------------------------------------------------------------|
|   Ask Raya: "acme renewal"                                  ↵  |
+----------------------------------------------------------------+
```

Empty query: On this page (from the page's `PageHeader` and toolbar registrations), Go to (every `nav.config` row, no extra spliced pages), Recent (5, `raya:recent:v1`). With a query: records per object (5 each, "Show all N" opens the list with `?q=`), then commands, then "Ask Raya" last. Enter opens the full page, `Shift Enter` opens a record as a peek over the current page, `⌘Enter` opens in a new tab, close is instant, focus returns to the opener, the query survives 30s after close. Indexing, prefixes (`>`, `@`, `#`), scopes, ranking and states: 9.7.

### 6.8 Ask Raya and Inbox

- The floating `AskPill` and its `NO_PILL` allowlist are deleted (`SideChat.jsx:74-89`). All four page specialists agreed.
- Ask opens from the top bar, `⌘J`, the palette, and "Ask Raya about {record}" in record More menus. At >= 1280 it docks as a second inset card (400, 8px gap, `--z-sidebar`); at 1280 to 1439 opening it collapses the sidebar to the rail while open (not persisted); below 1280 it is a right sheet. Composer keeps dictation and the record context chip. Focus to composer on open, back to the opener on close.
- `InboxSheet` (from `ApprovalsDrawer`): right sheet 480, modal, tabs "Needs you" and "Updates" (in-page tab spec), body of `ApprovalGroup` and `ApprovalItem` (section 8.2), sticky footer with "Decisions" link left and the one primary "Approve all N" right. **It is the only approval surface** (07 §0 rule 7): the Deals "Review 9" button, the found-in-email line, the agent card's Approve, meeting "Send agenda" toasts and every "Open" toast open it, scoped (`?inbox=needs&scope=deal`, `?inbox=needs~batch:<agentId>`). Records and agent batches open as level 2 inside it. Its header has "Open full page", which goes to `/inbox` (tabs Needs you, Updates, Decided), the page form that replaces `#/review`, `#/activity` and `#/for-review` (6.10).

### 6.9 Menus

- Workspace switcher (sidebar header; the 24px tile alone in the rail): name 14/20 600, plan line `text-meta`; menu 260px: Workspaces list (rendered from an array), Workspace settings, Invite people, Plans and billing.
- User menu (sidebar footer): name and email; Profile; Settings; Set up Raya (only while incomplete, with ring and "2 / 5", the same count as the Home pill, 10.7); Theme submenu; Help submenu (Help center, Keyboard shortcuts `?`, What's new, Show getting started (only while hidden), Report a problem); Prototype submenu (only when `import.meta.env.DEV` or `?prototype=1`); Log out last. No item appears in both menus (today about 20 items, `Shell.jsx:74-95`).

### 6.10 Navigation, surfaces and URLs (from 07)

The user's complaint: in Deals a card opens a subpage, actions branch from it, and it is never clear where each one goes or how to get back. One rule set fixes it everywhere. Full per-object and per-action table (about 90 rows), the current route map and the 40 legacy redirects: `audit/07-navigation-ia.md` §1 and §3.

#### 6.10.1 Surface decision framework

| Surface | Use when | Size |
|---|---|---|
| Full page | The object is a workspace you stay in (agent, automation, event, artifact, thread, journey, skill, questionnaire), or the task is long: more than 6 fields, more than 3 steps, a canvas, a data table, a document; or the user asked for it (Open full page, `⌘Enter`, `⌘`-click, palette Enter) | Main column |
| Side sheet | Preview or quick work on one object while the list or page behind it still matters | Record peek `--sheet-peek` 560; queue 480 (Inbox, connector); document preview 720 (email thread, file, knowledge item) |
| Dialog | Create with up to 6 fields, confirm, rename, one searchable pick, a short consent step. Never a read view of an existing object, never a link that navigates | 400 / 560 / 720 |
| Popover or menu | One value, committed on pick or Enter (stage, owner, due date, role, view name, filter) | Anchored |
| Inline expansion | More of the same row (reasoning, participants, done items, "See N more"); never changes the URL | In flow |
| Command palette | Go somewhere or start a verb; never hosts work. Every palette action resolves to one of the five surfaces above | 640 |

Testable rules (07 §2.3; each has a unit, lint or e2e check named there):
- **S1 to S7, choosing.** One registry, `surfaces.ts`, declares `defaultSurface` per object kind; every opener calls `openObject(kind, id, { intent })`; lint bans `go(recordPath(`. A CRM record (deal, company, person, lead, meeting, task, attendance, custom object) clicked from any list, board, queue, feed, related list or related link opens as a **peek sheet**; the same kind opens as a full page from every explicit "open". `Dialog` content may not import `RecordHeader`, `PropertyList` or `Link` (no `[role=dialog] a[href]`).
- **N1 One sheet at a time.** Opening a sheet replaces the open one (the Inbox replaces a peek and the reverse).
- **N2 Two levels inside a sheet.** An object or action opened from inside a sheet replaces the sheet body with level 2 and a back chevron labelled with the level 1 title; level 1 stays mounted (state and scroll kept).
- **N3 No level 3.** Any link from level 2 that opens another object promotes to that object's full page and closes the sheet.
- **N4** A dialog may open over a sheet; a dialog never opens over a dialog (except the guard `AlertDialog`, 9.6).
- **N5** Popovers open in any layer; Esc closes the popover first.
- **N6** At most 3 crumbs (module › list or tab › record). Sub-objects of a record (its meetings, emails, files, people) are never nested pages; they open as a sheet over it.
- **N7** Related links on a full page open a sheet, so following a relation never switches module by accident. Every opener is a real `<a href>`, so `⌘`-click and middle-click open the full page in a new tab.

Compose is the one judgement call: a long body, and the user wants to see the deal while writing, so compose is a sheet (level 1 on a record page, level 2 inside a peek), never a modal. `MessageModal` (`RecordHero.jsx:77`) moves to it.

**Click model in lists (Resolved (lead), ruling 1).** On a CRM record in a list or board: click or tap on the card or row opens the peek sheet; `Space` toggles the peek; `Enter` or `O` opens the peek (same as click); `⌘Enter` or the sheet's "Open full page" opens the record page; `⌘`-click or middle-click opens the record page in a new tab; `X` selects (Shift J/K extends). Clicking another card while a peek is open swaps it (replace); clicking empty list space or Esc closes it. Workspace objects (agents, automations, events, artifacts, threads) still open their page on click. Reason: 07 wins over 03 ("click opens the record, Space peeks") and over this plan's old "Space to peek" only rule, because the list is the context a rep keeps returning to and the peek keeps it in place; the full page is one key away.

**Peek modality.** A peek over a list or board is **non-modal** (`Sheet modal={false}`): no scrim, no focus trap, the sidebar and list stay usable, focus moves into the sheet on open and back to the card on close, `F6` moves focus between the list and the sheet (12.1 R13). Sheets opened over a full page (compose, related records, previews) and the Inbox sheet are **modal**: scrim, focus trap, scroll lock.

Per-object summary (compressed; full rows in 07 §3.3 and §3.4):

| Object or action | From a list, board, feed or related link | Explicit open | URL |
|---|---|---|---|
| Deal, company, person, lead, meeting, task, attendance, custom record | Peek 560 | Record page | `?peek=deal:<id>`; `/deals/<id>[/<tab>]` |
| Email thread, file, knowledge item | Sheet 720 on a page; level 2 in a peek | | `?peek=email:<t>`, `~email:<t>` |
| Compose, reply | Sheet (level 1 on a page, level 2 in a peek) | | `?peek=compose`, `~compose`, `~reply` |
| Job | Peek 560 (status, schedule, last runs, pause) | Job settings page | `?peek=job:<id>` |
| Run (job, automation, journey) | `RunSheet` 560, one component replacing 4 run views | Page for long runs | `?peek=run:<id>` |
| Template (agent, skill, automation) | Sheet 560 | | `?peek=template:<id>` |
| Connector | `ConnectorSheet` 480 | | `?peek=app:<name>` |
| Connect or reconnect an app | Dialog 560 over whatever is open (N4) | | `?connect=<app>` |
| Create a record, event, automation, source | Dialog (`?new=<kind>`); on create the dialog closes and the new record opens as a peek (replace) | | `?new=deal` |
| Import | Page (4 steps with a mapping table, S1) | | `/deals/import?step=2` |
| Approvals and notifications | Inbox sheet 480, scoped | `/inbox`, `/inbox/updates`, `/inbox/decided` | `?inbox=needs&scope=deal`, `?inbox=needs~batch:<agentId>` |
| Agent, automation, event, artifact, thread, journey, skill, questionnaire | Page | Page | `/agents/<id>`, `/automations/<id>/<tab>` |
| Stage change, property edit, role, owner | Popover; stage gate is a dialog over the sheet or page | | none |
| Confirm, rename, merge, share, stage gate | Dialog, no URL (a refresh lands on the safe page underneath) | | none |
| Palette result | Enter: page. Shift Enter: peek | | as the object |

**Resolved (lead), approvals:** 07 retires the Review page; PLAN 7.J kept `#/review` as a List page and `#/activity` as a Decisions page, and PLAN 10.4 and 08 §7.6 gave Deals its own `ReviewSheet` 560. Final: the Inbox sheet is the single approval place, scoped by `scope=` and `~batch:`; `/inbox` (Needs you, Updates, Decided) is its full-page form; `#/review`, `#/for-review` and `#/activity` redirect there; there is no separate `ReviewSheet` (the Deals "Review 9" button opens the Inbox scoped to deals with Updates and Found in email groups). Reason: P9 (one container per object) and the user's question "where does each action go".

**Resolved (lead), import:** PLAN 10.4 and 03 used an `ImportSheet` 720; 10 used an Import dialog 720; 07 a page. Final: a Focus page per object (`/deals/import`, step 1 hash form `#/import?object=deal`) with the step in `?step=` and the session saved as a Draft (9.6), because 4 steps with a column-mapping table is long work by rule S1.

**Resolved (lead), connect:** 8.3.1 put Connect as a step inside `ConnectorSheet`; 07 and 10 make it a dialog. Final: consent and connect are one `ConnectDialog` (`DialogShell` 560, `?connect=<app>`, deep-linkable from "Reconnect Gmail" emails) that opens over the connector sheet, a draft or Home; `ConnectorSheet` 480 keeps app detail and manage.

#### 6.10.2 URL schema

Overlays live in search params (07 §3.1): `peek=<node>[~<node>]` (node is `<kind>:<id>` or a verb), `inbox=<tab>[~<node>]` with optional `scope=`, `new=<kind>`, `connect=<app>`, `panel=` for docked in-page panels. `peek` and `inbox` never appear together (N1); one `new` at a time; sheet params survive tab switches on the page beneath. List state lives in params written with replace: `view`, `layout`, `q`, `f` (filter tree), `s` (sort), `g` (group). Record and module tabs are path segments, not `?tab=`.

Target paths (step 2 of 6.10.4; step 1 keeps today's hash paths of 7.J and adds only the params above):

| Module | Index and tabs | Records | Tools |
|---|---|---|---|
| Home | `/home` | | `/tasks`, `/brief`, `/meetings` (lit as Home, crumbs Home › Meetings) |
| Inbox | sheet; `/inbox`, `/inbox/updates`, `/inbox/decided` | | |
| Deals | `/deals`; homed custom objects `/deals/o/<object>` | `/deals/<id>[/<tab>]` | `/deals/cycle`, `/deals/review` (pipeline review), `/deals/import` |
| Companies, People, Leads | `/companies` (`?view=customers` replaces `#/customers`), `/people`, `/leads`, each its own sidebar row (6.2) | `/companies/<id>`, `/people/<id>`, `/leads/<id>`, `/meetings/<id>` | `/companies/import` |
| Events | `/events`, `/events/attendance` | `/events/<id>[/<tab>]`, `/events/attendance/<id>` | |
| Custom object in the sidebar | `/o/<object>` | `/o/<object>/<id>` | |
| Agents | `/agents`, `/agents/jobs`, `/agents/activity`, `/agents/library`, `/agents/library/skills` | `/agents/<agentId>`, `/agents/<agentId>/jobs/<jobId>`, `/agents/jobs/<journeyId>`, `/agents/runs/<runId>`, `/agents/library/skills/<id>` | `/agents/new` |
| Automations | `/automations`, `/automations/signals`, `/automations/templates` | `/automations/<id>[/<tab>]` | |
| Knowledge, Artifacts, Threads, Connectors, Settings | `/knowledge/<tab>`, `/artifacts`, `/threads[/loops|/archived]`, `/connectors?cat=`, `/settings/<section>` | `/knowledge/questionnaires/<id>`, `/artifacts/<id>`, `/threads/<id>` (Raya chats and team threads, one route) | |

Reserved words (`new`, `import`, `cycle`, `review`, `jobs`, `activity`, `library`, `runs`, `attendance`, `o`) win over ids by route ranking; agent ids are validated against them at hire.

**Resolved (lead), 07 hub table vs 6.2:** 07 §5.2 kept People, Leads and Meetings as tabs under Companies. This plan already resolved every record object as its own sidebar row (6.2), and 7.J already made `#/meetings` a Home tool. Final: People and Leads are their own modules with their own crumb roots; Meetings and Tasks are Home tools (this answers 07 Q3 with the existing decision; confirmed with the IA question in 13).

History rules (07 §3.2):

| Change | History |
|---|---|
| Open a page, a sheet (level 1) or a level 2 | push |
| Close a sheet or level 2 | `history.back()` if this session pushed it (`history.state.overlay` set), else replace without the param (deep link) |
| J/K inside a sheet, record pager on a page | replace |
| Record tab, module tab, view, layout, search, filter, sort | replace |
| Promote (Open full page) | replace the sheet entry with the page |
| Redirect | replace, always |

Esc, the X, the scrim and browser back all end in the same state. Dirty content asks first through the guard (9.6).

#### 6.10.3 Back model, wayfinding and restore

- **Breadcrumbs are canonical, Back is personal.** Crumbs show where the object lives (module › tab when not the first › record), never the path taken: a meeting opened from a deal reads Home › Meetings › Acme security review. Record tabs are not crumbs. Crumbs are links; clicking the parent crumb when the previous history entry is that parent runs `history.back()` so state restores.
- **`back()`**: if `history.state.from` exists and history can go back, `history.back()`; else `navigate(parentCrumb.href, { replace: true })` (a deep link goes up, never out of the app). `from` is written on every in-app push. The guard runs first. Settings "Back to app" uses the same function.
- **Browser back equals in-app back** because every place (page, sheet, level 2) is one entry and every setting of a place replaces. Esc never navigates; it closes the top layer only (9.3).
- **Restore on return** (07 §4.3): list state from the URL; scroll of `#main`, `table-<id>` and `board-col-<stage>` by router scroll restoration keyed per entry; selection from sessionStorage for 30 minutes on back and forward only; the row you opened (`history.state.openedId`) is scrolled into view, focused and highlighted for 2s (the 1200ms `--duration-highlight` fade after 800ms hold).
- **Pager.** J/K and the record pager walk the list the user opened from, in its filter and sort (`ListContext`, keyed by list URL, mirrored to sessionStorage, `?from=<list key>`). With no list (deep link, related link) the pager hides; it never falls back to all records. At the ends it announces "Last deal in this view".
- **Recently viewed**: `raya:recent:v1`, every page view and level 1 record peek, deduped, 20 kept; shown in the palette Recent group.
- **Sidebar active state** follows the page, never the overlay: a company peek over Deals keeps Deals lit. Tool pages light their parent (`/deals/cycle` lights Deals; `/tasks`, `/brief`, `/meetings` light Home). While the Inbox sheet is open, Inbox lights and the page's row drops to its parent style so the user still sees where the sheet sits.

#### 6.10.4 Router and redirects

**Resolved (lead), router:** move to TanStack Router in two steps, replacing 05 §4.15's hand-written hash table (same single table, now TanStack route definitions in `app/router/routes.ts`). Step 1, **Phase 3**: `createHashHistory()`, the route tree mirrors today's hash paths, the store's `route` and `go` become thin adapters over the router so legacy pages run untouched, and `replace`, `back`, overlay params, scroll restoration and `useBlocker` become available. Step 2, **Phase 6 and only if the host serves `index.html` for every path** (open question 2): `createBrowserHistory()` with the clean paths of 6.10.2 and a boot shim that converts any `#/` URL through the redirect table with `history.replace`, so old links work forever. Reason: the target model is search-param heavy, and TanStack validates and types search params per route and restores scroll on custom containers; React Router would need hand-written equivalents.

Redirect strategy (07 §5.4): one ordered file `redirects.ts`, rows `{ id, from, to, since, why }`; the 40 legacy rules move in verbatim, then are flattened so every `to` is a final target; they run in the root route's `beforeLoad` (`redirect({ to, replace: true })`), so the old page never renders a frame. Tests: every legacy fixture resolves to a rendering route; no chain longer than one hop; every redirect is a replace; no `navigate`, `Link` or `href` in `src/` targets a `from` pattern (fixes the 61 live links into redirects); the step 2 shim maps every `#/` fixture to the same final page as step 1. A new rule needs an id, a date and a reason, and a path renamed once may not be renamed again without a design review. Current to target mapping: 07 §5.4 table.

#### 6.10.5 Wireframes

List with a non-modal peek (1440, sidebar expanded):

```
+----------+------------------------------------------------------------------------------------------+
| SIDEBAR  | [|] | Deals                                                       [Search ⌘K]  [Ask ⌘J] |  top bar 48
|          +------------------------------------------------------------------------------------------+
| Home     | Deals  12                                            [Review 9] [+ New deal] [...]       |  header 56
| Inbox 13 | (All 12)(Open 9)(Closing 30d 3)[+]          [Search /][Filter][Sort][Display][T|B]      |  toolbar 48
| Records  +----------------------------------------------------+-------------------------------------+
| >Deals   | Discovery 2   Evaluation 1   Proposal 2   Negot... | < Deals    [^][v]  [Open page] ... X |  sheet head 56
| Companies| +---------+   +---------+    +---------+   +-----+ | Acme Corp, Platform expansion       |
| People   | | Helix   |   |Northstar|    | Limon   |   |#Acme| | Acme Corp | Negotiation v | $420K   |
| Events   | | $260K   |   | $180K   |    | $1.2M   |   |$420K| | Close Dec 24 | (A) Alex Morgan      |
| Raya     | +---------+   +---------+    +---------+   +-----+ +-------------------------------------+
| Agents 2 | | Quarry  |                  |Brightln |   ^ open  | Raya's read   At risk               |
| ...      | | $45K    |                  | $640K   |   card is | Suggested (1)                       |
|          | +---------+                  +---------+   marked  |  Close date Dec 10 -> Dec 24 [v][x] |
|          |                                                    | Next meeting  Today 16:00         > |
|          |  board stays usable: no scrim, no focus trap;      | Roles  Ron B. (Champion)  Priya N.> |
|          |  click another card = the peek swaps (replace)     | Recent emails 3                   > |
|          |                                                    +-------------------------------------+
|          |                                                    | [Email]                 [Open page] |  footer, 1 primary
+----------+----------------------------------------------------+-------------------------------------+
URL: #/pipeline?view=open&peek=deal:006RAYA00000001YDA     (step 2: /deals?view=open&peek=deal:006RAYA...)
Click or Space or Enter: peek. ⌘Enter / Open page: record page (replaces the sheet entry). ⌘-click: new tab.
J/K or [^][v]: next or previous card in this view (replace). Esc, X, browser back: close; focus returns to the card.
```

Nested action inside a sheet (compose from a peek):

```
Level 1 (peek)                                  Level 2 (replaces the body, same sheet, same width)
+-------------------------------------+         +-------------------------------------+
| < Deals   [^][v]  [Open page] ... X |         | < Acme Corp, Platform expansion   X |
| Acme Corp, Platform expansion       |         | New email                           |
| Acme Corp | Negotiation | $420K     | [Email] | To    Ron Blankfield v              |
| ...                                 | ------> | Subj  Security pack                 |
| Roles  Ron B.  Priya N.             |  push   | +---------------------------------+ |
| Recent emails 3                     |         | | Hi Ron, ...                     | |
+-------------------------------------+         | +---------------------------------+ |
| [Email]                 [Open page] |         | [ai] Draft with Raya   3 signals    |
+-------------------------------------+         +-------------------------------------+
URL: ?peek=deal:006X                            | Nothing is sent until you approve.  |
                                                |             [Discard]  [Save draft] |
                                                +-------------------------------------+
                                                URL: ?peek=deal:006X~compose
< or browser back: level 1 (the body autosaves as a draft; a failed save asks, 9.6).
Save draft: back to level 1, toast "Waiting in Inbox." with Open -> ?inbox=needs~draft:<id> (the Inbox replaces the peek, N1).
Any link inside level 2 (a quoted meeting) promotes to that page (N3). On the deal page, the same compose is level 1: ?peek=compose.
Under 768: each level is a full-screen page with the back chevron where X was (07 §6.4).
```

---

## 7. Page archetypes

Eight archetypes and three overlays. Raya's own architecture: no hero banner with a card over it, no 94vw flow drawers (both are Tesseract/HMS patterns). What we take from the godbook is the discipline: one header per layer, counts on every tab, one toolbar row, only content scrolls, side tasks in a drawer, every icon control with a tooltip.

Every archetype sits inside the shell frame: `TopBar` 48, then the archetype's bands. Values reference section 4 tokens.

### 7.A Dashboard (Home, Brief)

```
TOP BAR   Home                                                   [Search ⌘K]
HEADER    Good morning, Ben                       (text-display 28/36)
          Monday, 7 December                      (text-small muted)          pt 20, pb 16
CONTENT   centred, --width-dashboard 1112 = main 760 + 32 + rail 320
          +--------------------------------------------+   +-------------------------+
          | (o) Ask Raya or type / for a command  [mic]|   | Next meeting      16:00 |
          +--------------------------------------------+   | Acme security review    |
                    32 (--space-section)                    | (R)(P) Ron, Priya       |
          Needs you  13                      [Review all]   | Record [on]             |
          +--------------------------------------------+   | [   Prep brief   ]      |
          | (av) Outbound Prospector: 3 emails  [3 to approve] >| +-------------------------+
          |      NY AI Startup CTOs. 1 has no email.   |   | Agents at work          |
          |--------------------------------------------|   | (av) Forecast  Running  |
          | ...                                        |   | (av) Outbound  Needs you|
          +--------------------------------------------+   | All agents >            |
                    32                                      +-------------------------+
          Today  3                   [+ Task] [Tasks] [Meetings]
          +--------------------------------------------+
          | [ ] Call Lena about the cancelled review  Urgent |
```
Scroll: whole content column under the sticky top bar. Rows: 12px 16px padding, 1px dividers inside one `ListCard`, 2 lines max. Below 1280 the rail drops under the main column. No KPI tiles unless a tile changes a decision.

### 7.B Collection (grid of things you pick)

```
HEADER    Agents  3                                             [+ New job v] [...]
TABS      Agents 3   Jobs 2   Activity 12   Skills 23   Library             (PageTabs, only if the module has sections)
TOOLBAR   [Search /]  [Facet v] [Facet v]                     [Sort v] [grid|list]   48 (only when > 8 items or a catalog)
CHIPS     Category: CRM x   Clear all                                                  40 (only when set)
CONTENT   max --width-collection 1280, centred; group headers 32 sticky (text-meta + mono count)
          +----------------+ +----------------+ +----------------+
          | card           | | card           | | + Add an agent |   owned sets: fixed columns 1/2/3 by container + Add tile
          +----------------+ +----------------+ +----------------+   catalogs: repeat(auto-fill, minmax(280px, 1fr)); previews 300px
```
Gap 16. `CollectionCard` base: radius 12, 1px border, padding 16, fixed height per variant so rows align, footer pinned, whole card is one link, secondary actions layered above, More on hover and focus and always via `.`. Roving focus with arrows (one Tab stop per grid).

**Resolved (grid sizing):** 02's fixed columns plus Add tile for small owned sets (agents), 05's `auto-fill minmax(280px)` for open-ended catalogs (connectors, library, templates), 300px for preview cards (artifacts).

### 7.C List (table and board)

```
HEADER    Deals  12                                     [Review 9] [+ New deal] [...]     56
TOOLBAR   (All 12)(Open 9)(Closing in 30 days 3)[+]      [Search][Filter 2][Sort][Display][Table|Board]  48
CHIPS     [Stage][is any of][Proposal, Negotiation] x   [Owner][is][me] x   + Filter   Clear  Reset  [Save view]  40
DATA      full-bleed, the only scroller (x and y); head 36 sticky; select + name columns pinned
          | [ ] Deal                      Company        Stage         Amount   Close date  Owner |
          | [ ] Acme Corp, Platform ex... [] Acme Corp   (Negotiation) $420,000  Dec 24     (A)   |  40
          | + New deal                                                                         |
FOOTER    totals row 36 only when a calculation is on
BULK      floating bar bottom-centre (44, radius 12, --shadow-md): 3 selected  Update  Assign  Move stage  Export  Merge | Delete
```
Filters follow the four levels in 7.C.1. First data row at 1440x900: 8 (inset gap) + 48 + 56 + 48 + 36 = 196px, 236 with chips (P1). Fallback to whole-page scroll when the data region would be under 240px tall. The first cell's text sits at `--space-page-x`. No band wraps: controls lose labels, then fold into More. Under 768 the default layout is List (64px two-line rows) and view pills become a `View: All v` dropdown. Details: 03 §4.2 to §4.9.

Opening a row or card (6.10.1 click model): click, `Enter`, `O` or `Space` opens the `PeekSheet` (`--sheet-peek`, non-modal) and marks the row; `⌘Enter` or "Open full page" goes to the record page; `⌘`-click opens it in a new tab; `X` selects. The row's name cell is a real `<a href>` to the record page so the browser's own link behaviour works, and the row click handler intercepts plain clicks for the peek. List state (view, search, filters, sort, layout) lives in the URL with replace (6.10.2), so Back from a record restores it.

`BulkActionBar` values (critic, reconciling 03 §4.6 with sections 4.5 to 4.7): height 44, radius 12, padding x 8, gap 4, 16 above the data region's bottom edge, centred on the data region (not the viewport), surface `--surface-inverse` with `--surface-inverse-foreground` text in light, `--popover` with border in dark, `--shadow-md`, `--z-peek`. Enter: opacity 0 to 1 and translateY(`--motion-shift`) in `--duration-base` `--ease-enter`; exit opacity in `--duration-exit-base`. Not the 160ms / 8px / `shadow-lg` / z popover of 03, which are off-token. The data scroller gets 76px bottom padding while the bar shows, so it never covers the last row (P10). Toolbar search expands to 240 in `--duration-base` (03's 120ms is off-token).

### 7.C.1 Multi-level filters (critic addition; the user named this goal, the plan only linked 03 §4.5)

One filter grammar for every list and collection, in four levels. A page uses the levels it needs, always in this order and in these places; it never invents a fifth control.

| Level | What | Where | Control | Persisted |
|---|---|---|---|---|
| L1 Saved view | A named bundle of L2 to L4 plus sort, group, columns, layout, row height | Toolbar left | `ViewTabs` pills (28, counts, dirty dot, More overflow; under 768 a `View: All v` dropdown) | In the view (`crmViews.js` model) |
| L2 Quick facet | 1 to 3 high-frequency, single-field filters the page owns (Jobs: status; Collections: category; Activity: agent, date range) | Toolbar right, before Filter | `ToggleGroup` (up to 5 options) or `FacetSelect` (popover + command, counts per option) | In the view as ordinary conditions |
| L3 Field conditions | Any field: `[field] [operator] [value]` | Created from Filter (`F`), shown as editable chips in the chips band | `FilterMenu` (command list of fields, grouped Common, Raya fields, Dates, Custom; then the value step) + `FilterChip` (3 targets + remove) | In the view |
| L4 Groups | AND/OR groups, root plus one nested level | `Advanced filter` in the Filter popover footer, 560 popover | `FilterBuilder` | In the view as `FilterTree` |

Rules:
- Everything applies live; there is no Apply button. Result count is announced once per change (`announce`, polite).
- Date ranges are an L2 control when the page is time-based (Activity, Decided, Usage), otherwise an L3 condition with presets (Today, Next 7 days, Next 30 days, This quarter, Overdue, Custom range, Is empty).
- Search is not a filter level: it is the toolbar search (`/`), and a non-empty query shows as the first chip "Search: acme x".
- Chips band order: Search chip, L2 values that differ from the view default, L3 chips, one "Advanced filter: 5 conditions v" chip when any L4 group exists, then `+ Filter`, `Clear` (removes L2 to L4 and search), `Reset` (back to the saved view, only when dirty), `Save view` (secondary, only when dirty). Never in the tab row.
- Removing a chip moves focus to the next chip, else to the Filter button.
- Depth is capped at one nested group (03 §4.5). The user asked for "multi-level"; L1 to L4 is the multi-level system, and a second nested group level is rejected because it cannot be shown as chips or explained in one line.
- Collections (Agents library, Connectors, Templates, Artifacts) use L1 tabs, L2 facets and search only; L3 and L4 appear only on object lists (Deals, Companies, People, Leads, Events, Tasks, Meetings, custom objects, Jobs, Automations, the Inbox page).

```
TOOLBAR  (All 12)(Open 9)(Closing 30d 3)[+]          [Search /] [Owner: Me v] [Filter 3] [Sort] [Display] [T|B]
CHIPS    [Search: acme x] [Stage][is any of][Proposal, Negotiation +1] x  [Advanced filter: 2 groups v]  + Filter   Clear  Reset  [Save view]

Filter popover (320)                         Advanced filter (560)
+-------------------------------+            +-----------------------------------------------------------+
| [search] Filter by...         |            | Match [all v] of the following                            |
| Common                        |            |  Where [Stage v]  [is any of v] [Proposal, Negotiation] . |
|   Stage             (stage)   |            |  and   [Close date v] [is in next v] [30 days]          . |
|   Owner                       |            |  and   +- Match [any v] of --------------------------+  . |
|   Amount                      |            |        | Where [Owner v] [is v] [Me]                 |    |
| Raya fields                   |            |        | or    [Amount v] [greater than v] [100,000] |    |
|   Health, ICP fit             |            |        | + Add condition                             |    |
| Dates                         |            |        +---------------------------------------------+    |
|   Close date, Created         |            |  + Add condition   + Add group             Done  ⌘Enter   |
|-------------------------------|            +-----------------------------------------------------------+
| Advanced filter           ⇧F  |
+-------------------------------+
```

The `[Owner: Me v]` facet in the wireframe shows where an L2 control sits; Deals ships with no L2 facet (10.4), Jobs ships status, Activity ships agent and date range.

Keys: `F` opens Filter, `⇧F` opens Advanced filter (scope list; `⌘⇧F` is not used because browsers own it in some locales), `Backspace` on a focused chip removes it, `⌘Enter` closes the builder. Model and migration: 03 §4.5 (`{ filters, conj }` to `{ conj, items }`, `applyView` recursive, `opsOf` reused).

### 7.D Record (company, person, lead, deal, event, meeting, custom objects; job settings, skill, journey in light mode)

```
TOP BAR   Deals › Acme Corp, Platform expansion          3 of 7 [^][v]   [Ask ⌘J]
          +------------------------------------------------------+---------------------------------+
HEADER    | [logo40] Acme Corp, Platform expansion  (title-lg)   | [Activity] [Details]       [>]  | rail head 48
          |          Acme Corp | Owner (A) Alex Morgan           |---------------------------------|
          |                     [Review 1] [Message] [...]       | [Log call] [Note] [Task]        |
KEY STRIP | Stage       Amount     Close date   Next step  Owner | Today                           |
          | Negotiation $420,000   Dec 24       Send sec...  (A) |  Raya changed Close date ...    |
TABS      | Overview  Qualification 2  Emails 3  Meetings 1 ...  |  Ron Blankfield replied ...     |
CONTENT   | Raya's read / Suggested updates / Roles / Related    |                                 |
          | main max 880, sections 32 apart                      | rail 380 (320 to 480), ] toggles |
          +------------------------------------------------------+---------------------------------+
```
Header padding-top 20 (`--space-page-top`), gap 16; meta parts split by a 1x12 divider, never middots. Key-field strip: 4 to 6 inline-editable fields from the object schema (`keyFields`), `repeat(auto-fit, minmax(140px, 1fr))`, label `text-meta` muted above value. Tabs in the URL (`?tab=`). Rail: Activity (default) or Details; autonomy shown once as a legend, provenance on hover only. Light mode (job settings, skill page, journey): same layout without key strip and with a facts rail only at >= 1280.

**Resolved (record rail default):** 03 asked Activity for all or Details for companies and people. Final: Activity for every object, because "what happened last" is the first question on every record; Details is one click and `]` away.

### 7.E Conversation (agent chat, `#/chat/:id`, team threads)

Compact header in the page band (back, 28px avatar, name `text-subheading`, `StatusBadge`; right: "3 waiting" attention badge-button that focuses the decision card, side-panel toggle, More). Thread column max 720 centred, messages 14/22. Decision cards use `InlineDecisionCard`. Composer docked at the column bottom (56 collapsed, grows to 200), and the scroll region reserves its height. Optional side panel 360: pushes the thread at >= 1280, overlays below. No AskButton in the top bar on this archetype.

**Chat experience: see `docs/frontend-foundation/chat/` (in progress).** A separate chat-experience workflow owns the turn states, the signature loader, micro-interactions and the prototype (`chat/01-inventory.md`, `02-research.md`, `03-states.md`, `05-micro-interactions.md` so far). This plan fixes only the base (Resolved (lead), ruling 5): plain shadcn chat components (`MessageScroller`, `Message`, `Bubble`, `Attachment`, `Marker`, `Trace`, `CodeBlock`) restyled to tokens; AI Elements patterns (Chat, Message, Prompt Input, Reasoning, Tool, Confirmation, Sources, Inline Citation, Suggestion, Plan or Task, Checkpoint) copied in as references with `useChat`, `motion/react`, shimmer and `lucide-react` stripped; one Raya chat store whose message parts follow the AI SDK `UIMessage` part vocabulary (`text`, `reasoning`, `tool-*` with input, output and approval states, `source-url`, `file`, `data-*`), so a later move to the AI SDK or assistant-ui is an adapter swap. No AI SDK and no assistant-ui now (09 C.4). The composer follows L11 (3.3) and the AI colour rules of 8.5.

### 7.F Workspace (automation editor, artifact viewer)

```
HEADER    Follow-up draft after external meetings  (Live v3) (Draft v4)  [v4 v]  [Test draft] [...]
TABS      Steps  Test  Runs 8  Settings  Versions 3                                   [9 cr / run]
BODY      +---------------------------------------------------------+------------------+
          | canvas, edge to edge, dot grid 16px, fitView(48)        | inspector 360    |
          +---------------------------------------------------------+------------------+
```
No outer bordered box. Artifact viewer: same header grammar, body max 1200, details in a 480 sheet. Read-only versions show one `Alert` under the tabs.

### 7.G Settings

Sidebar in settings mode, then a centred column `--width-settings` 960 with `--space-page-x` padding. H1 once (the first section never repeats it). Section heading outside its card (`text-heading`, optional one-line muted description, optional section action right), card radius 12 with hairline-separated rows. Row grid: label column 280 (label 14/20 500 + 2-line muted description), 24 gap, control column `1fr` with inputs capped at 480. Inline rows (switch, select, segmented, copy) right-align the control; field rows fill the column. Under 768 rows stack. Save model: discrete controls save on change with an Undo toast; text fields collect into one `SaveBar` (Discard, Save `⌘S`) shown only when dirty; leaving a dirty page asks "Discard changes?". No disabled Save buttons at rest. Full per-page table: 04 §4.2.

### 7.H Focus (Get started, Build, Welcome, New outbound job, Sign in, Not found)

One task, one column: `--width-read` 720 centred (Sign in: 400 card, padding 32, radius 16). Header with one primary. Get started: one 4px progress bar plus "2 of 5 done" (the 5-item checklist of 10.7); the next step's row expands in place (no separate Up next card). Import (per object) is a Focus page with a stepper in the header and `?step=`. Prototype controls live in a dev-only bottom-left menu.

### 7.I Overlays

| Overlay | Sizes | Anatomy | Used for |
|---|---|---|---|
| `SideSheet` | 480 (Inbox, connector, question comments), 560 `--sheet-peek` (record peek, job, run, template, compose), 720 (email thread, file, knowledge item preview), 960 (rare: call sheet); full screen below 768 | Header 56: (level 2: back chevron + level 1 title) title `text-heading`, count or status badge, previous and next (peeks), Open full page (peeks), max 2 actions + More, close; optional tabs; scroll body; sticky footer for the one primary. Peek over a list is non-modal; every other sheet is modal (focus trap). Esc closes the top layer only, focus returns to trigger. One sheet at a time, two levels, no third (6.10.1) | Side tasks that keep list context |
| `DialogShell` | 400 (confirm), 560 (default, connect and consent), 720 (New automation, describe it, merge) | Title, body that scrolls, sticky footer, guard through `useGuardedClose` (9.6) | Create with up to 6 fields, consent, previews, creation starters |
| `ConfirmDialog` / `useConfirm` | 400 | Title is the question, body max 2 lines with numbers, buttons name the action ("Delete 3 deals"), focus on the safe action | Destructive and bulk actions |
| Phone bottom sheet | full width | `vaul` Drawer, drag to dismiss | Dialogs below 768 (side sheets go full screen instead) |

### 7.J Screen to archetype assignment (every route)

Paths below are today's hash paths, which router step 1 keeps; the clean step 2 paths are in 6.10.2 and every row here gets a `redirects.ts` row when step 2 ships.

| Route | Screen | Archetype | Notes |
|---|---|---|---|
| `#/home` | Home | A Dashboard | New accounts see the first-run card in the content column (10.7) |
| `#/welcome` | | Redirect to `#/home` | The 9-question Welcome chat is deleted; its answers are inferred or asked later (10.7, open question 11) |
| `#/brief` | Morning brief | A Dashboard | |
| `#/for-review`, bell, `G I` | Inbox | Sheet 480 (`?inbox=needs`) | The single approval surface (6.8, 6.10.1) |
| `#/inbox` (new; `/inbox/updates`, `/inbox/decided`) | Inbox full page | C List (grouped approvals, tabs Needs you, Updates, Decided) | Opened from the Inbox sheet's "Open full page" |
| `#/review` | | Redirect to `#/inbox` | Review page retired (6.10.1) |
| `#/activity` | | Redirect to `#/inbox/decided` | Decisions is the Inbox's Decided tab |
| `#/agents`, `#/team` | Agents | B Collection (owned, fixed columns) | |
| `#/agents/jobs` (+ `outbound`, `inbound`, `custom` aliases) | Jobs | C List | Kind becomes a filter |
| `#/agents/activity` (alias `runs`) | Activity (runs) | C List grouped by day | |
| `#/agents/skills`, `#/skills` | Skills | B Collection (grid or table) | |
| `#/skills/:id`, `#/skills/new` | Skill | D Record (light) / H Focus | |
| `#/agents/library` (alias `marketplace`, `explore`, `connectors`) | Library | B Collection (catalog) | |
| `#/agents/new` | New outbound or inbound job | H Focus | |
| `#/agents/a/:id/settings` | Job settings | D Record (light) | |
| `#/agents/a/:id`, `#/team/:id`, `#/team/new` | Agent conversation | E Conversation | |
| `#/team-thread/new`, `#/team-thread/:id` | New team thread, team thread | E Conversation (new: empty thread with a "To:" picker in the header) | `#/team-thread` with no id redirects to `#/chats` (`App.jsx:237`) |
| `#/team/new` | New message | E Conversation | "To:" picks a teammate or opens Hire (`NewChat`) |
| `#/chats` | Threads | C List | |
| `#/chat/:id` | Chat | E Conversation | |
| `#/pipeline`, `?layout=table`, `?tab=<custom>` | Deals | C List (board default) | |
| `#/crm/deals/:id`, `#/opportunities/:id` | Deal | D Record | |
| `#/accounts` | Companies | C List | `?tab=people|leads|meetings` redirect to their own rows |
| `#/accounts/:id`, `#/crm/companies/:id` | Company | D Record | |
| `#/crm/people`, `#/contacts` | People | C List | |
| `#/crm/people/:id` | Person | D Record | |
| `#/crm/leads`, `#/crm/leads/:id` | Leads / Lead | C List / D Record | |
| `#/crm/<custom>`, `#/crm/<custom>/:id` | Custom objects | C List / D Record | |
| `#/events` | Events | C List (views Upcoming, Past, All) | |
| `#/events/:id` | Event | D Record (tabs Invite, Outreach, Booth, Follow-ups, Results) | |
| `#/crm/attendance` | Attendance | C List | Reached from Events More and event records |
| `#/meetings`, `#/meetings/:id` | Meetings / Meeting | C List / D Record | Today `#/meetings` redirects to `#/accounts?tab=meetings` (`App.jsx:238`). Final: `#/meetings` is its own list route (no sidebar row; reached from Home "Today", company records, Events More and the palette), and `#/accounts?tab=meetings` redirects to it. Breadcrumb parent: Home |
| `#/tasks` | Tasks | C List grouped by due | |
| `#/import?object=` | Import | H Focus (stepper, `?step=`) | Opened from the object list's More; step 2 path `/deals/import` (6.10.1) |
| `#/pipeline-review` | Pipeline review | A Dashboard | |
| `#/cycle` | Sales cycle | A Dashboard | Opened from Deals More |
| `#/customers` | Customers | C List | |
| `#/signals` | Signals | C List (tab of Automations) | |
| `#/automations` | Automations | C List | |
| `#/automations/templates` | Templates | B Collection (catalog) | New route id |
| `#/automations/new` | New automation | Dialog 720 over Automations | |
| `#/automations/:id` | Automation editor | F Workspace | |
| `#/journeys/:id`, `#/journeys/r/:id`, `#/plays/:id`, `#/plays/new` | Journey, run, shared play, new shared play | D Record (light); `#/plays/new` H Focus | `JourneyList` deleted (unreachable). `#/journeys` with no id keeps redirecting to `#/agents/jobs` (`App.jsx:221`), so it is not a page; `#/plays/signal-new` keeps redirecting to `#/automations?templates=signals` |
| `#/autofill/:id` | Questionnaire | F Workspace | |
| `#/knowledge` (`?tab=facts|files|sources`) | Knowledge | B Collection with tabs (Facts list, Files list, Sources table) | |
| `#/knowledge?tab=made` | Made by Raya | Redirect to `#/artifacts` | |
| `#/artifacts` | Artifacts | B Collection (preview) | |
| `#/artifacts/:id` | Artifact | F Workspace | |
| `#/connectors` | Connectors | B Collection (entity) | |
| `#/settings`, `#/settings/:id` (30 ids) | Settings | G Settings | Phone: `#/settings` is an index list |
| `#/get-started` | Set up Raya | H Focus | |
| `#/build`, `#/setup` | Build your CRM | H Focus | |
| `#/signin` (`?mode=signin`), `#/invite/:code` | Sign in or Start free, invite landing (`InviteLanding`, works signed in or out) | H Focus (auth card) | Rendered without the app shell (no sidebar, no top bar); the only routes that skip `AppShell` besides `#/demo` |
| `#/chat` (no id), `#/onboarding`, `#/` | | Redirect to `#/home` (`App.jsx:189`) | |
| `#/tokens` | Design system | `#/ds` (new) | Replaced |
| `#/demo` | Demo (`OutboundDemo`, `Demo.jsx:76`) | H Focus, rendered without `AppShell` (as today, `App.jsx:307`) | Prototype only; Close returns to the previous route or Agents > Jobs |
| unknown | Not found | H Focus | |

---

## 8. Component library

### 8.1 Primitives (`src/components/ui/`, shadcn, owned)

Install list: `button`, `button-group`, `input`, `input-group`, `textarea`, `label`, `field`, `select`, `command`, `popover`, `dropdown-menu`, `context-menu`, `hover-card`, `tooltip`, `dialog`, `alert-dialog`, `sheet`, `drawer`, `tabs`, `toggle`, `toggle-group`, `switch`, `checkbox`, `radio-group`, `badge`, `avatar`, `card`, `item`, `separator`, `scroll-area`, `skeleton`, `spinner`, `progress`, `table`, `calendar`, `breadcrumb`, `sidebar`, `kbd`, `empty`, `collapsible`, `accordion`, `resizable`, `sonner`, `chart`, `alert`.

Every installed file is restyled to tokens before use: focus as outline (section 4.2), `lucide-react` replaced by `<Icon>`, motion classes from `motion.css`, hover inside `@media (hover: hover)`.

| Legacy | Uses | New primitive | Path | Notes |
|---|---|---|---|---|
| `.btn` class strings | ~679 | `Button` | `ui/button.tsx` | variants `default` (one per view), `secondary`, `outline`, `ghost`, `link` (never for row actions), `destructive`; sizes `sm 28`, `md 32`, `lg 36`, `icon-sm 28`, `icon 32`; props `loading` (spinner after 300ms, width locked), `disabledReason` (tooltip on disabled), `keys` (Kbd in tooltip + `aria-keyshortcuts`) |
| `.icon-button` | many | `IconButton` | `ui/icon-button.tsx` | required `label`, tooltip built in, press scale 0.94 |
| `Modal` (`ui.jsx:82`), `useDialogFocus` | 72 | `Dialog` | `ui/dialog.tsx` | Radix focus scope replaces the hand trap |
| `BlastConfirm`, `TurnOn` confirm, `DisconnectConfirm` | | `AlertDialog` | `ui/alert-dialog.tsx` | |
| `SidePanel.jsx`, approvals drawer, explore panel | | `Sheet`, `Drawer` (phones) | `ui/sheet.tsx`, `ui/drawer.tsx` | |
| `Menu`, `MoreMenu` (`ui.jsx:146-232`) | 42 + 25 | `DropdownMenu` | `ui/dropdown-menu.tsx` | typeahead, submenus, `DropdownMenuShortcut` with Kbd |
| `Select` (`ui.jsx`) | 120 | `Select`, `Combobox` (popover + command) when searchable | `ui/select.tsx` | |
| `Tabs` (`ui.jsx:237`) | 20 | `Tabs` with sliding indicator | `ui/tabs.tsx` | arrow roving |
| `Segmented` (`ui.jsx:331`) | 24 | `ToggleGroup` (single) | `ui/toggle-group.tsx` | radiogroup semantics |
| `Toggle` | 46 | `Switch` | `ui/switch.tsx` | |
| native `title=` | 508 | `Tooltip` (delay 400, skip 300) | `ui/tooltip.tsx` | opens on focus too. One `TooltipProvider` at the root with 400/300; the sidebar rail wraps its rows in a nested provider with 300/150 (6.3), because in the rail the tooltip is the only label. No other overrides |
| raw `<kbd>` | 8 | `Kbd`, `KbdSequence` | `ui/kbd.tsx` | Geist Mono 11/16, radius 4 |
| `Avatar` | 14 | `Avatar` | `ui/avatar.tsx` | keep the 6-tone name hash; sizes 20, 24, 32, 40, 48 only |
| `Empty`, `TableEmpty` | 33 | `Empty` | `ui/empty.tsx` | |
| 5 spinner keyframes | | `Spinner` | `ui/spinner.tsx` | 14px, 800ms |
| `PageSkeleton` | | `Skeleton` | `ui/skeleton.tsx` | 1.6s pulse |
| toast in `store.jsx:1464-1474`, `App.jsx:303` | | `Toaster` (sonner) | `ui/sonner.tsx` | stack max 3, bottom-right desktop, bottom-centre phones, 4s plain, 8s with Undo (9.6, replacing 6s), 10s for the Sending window, pause on hover and focus; a new toast never removes an older toast's Undo. Collision rules (critic): offset 16 from the content card edge; when the Ask panel is docked the stack sits left of it (offset right = 400 + 8 + 16); when the `BulkActionBar` is visible the stack's bottom offset becomes 44 + 16 + 16 = 76 on phones (centred) and stays 16 on desktop (right, no overlap with a centred 44px bar narrower than the content minus 380). Render with `unstyled` + token classes, because sonner injects its default CSS unlayered and it would beat the layered tokens (section 12 risk R3) |
| `Meter` | | `Progress` | `ui/progress.tsx` | |
| `Charts.jsx` | | `chart` | `ui/chart.tsx` | Recharts 3; palette validated with the dataviz validator |

### 8.2 Patterns (`src/components/patterns/`, Raya composites from `ui/` + `icons/` only)

| Pattern | Replaces (file:line) | Notes |
|---|---|---|
| `PageHeader` | `PageHead.jsx` (both modes), `.page-hero`, `Automations.jsx:81,155,347`, `Skills.jsx:109` | section 6.5 |
| `PageTabs` | `SectionTabs.jsx`, `ModuleTabs.jsx`, route use of `Tabs` | links + `aria-current`; sizes 40 and 36 (sheets) |
| `Toolbar`, `SearchToggle`, `FacetSelect`, `ViewToggle` | `crm-search`, `files-tools`, `knowledge-base-tools`, `plugin-catalog-hero-row`, `ViewControls` (`RecordViews.jsx:168-200`) | folds by container width; one search shape (input-group, radius 8, `/`) |
| `ViewTabs` | `ViewTabs` (`RecordViews.jsx:55-73`) | pills, counts, dirty dot, More overflow, view menu replaces star and dots |
| `FilterMenu`, `FilterChip`, `ActiveFilterBar`, `FilterBuilder` | `FilterSheet`, `FilterForm`, `chipText` (`RecordViews.jsx:112-142`) | live apply; segmented editable chips; one level of groups; `FilterTree` model |
| `SortMenu`, `DisplayMenu` | Sort popover, `ColumnPicker`, Group `Select`, `LayoutSwitch` | Form leaves layouts |
| `DataTable` (+ `cells/*`, `ColumnHeaderMenu`, `TableSkeleton`) | `RecordTable.jsx`, `DataTable.jsx` | TanStack 8; sticky, pinning, resize, virtual > 100 rows; densities; inline edit keeps `RecordTable.jsx:78-88` model |
| `BulkActionBar` | `BulkBar` (`RecordViews.jsx:209-272`) | floats, never replaces the toolbar |
| `Board`, `BoardColumn`, `BoardCard` | `Board` (`RecordViews.jsx:328-354`) | dnd-kit, keyboard move, announcements |
| `RecordList` | none | phone list rows |
| `StatusBadge`, `StatusDot`, `CountBadge`, `OptionBadge` | `StateDot`, presence dot in `Face.jsx`, `CHIP_OF` (`Automations.jsx:18`), `read-chip` (`Today.jsx:88`), `approval-feed-status`, `kb-status`, `plugin-catalog-state`, `.crm-field-pill.tone-*` | one tone map `toneFor()`; status = dot + word, 20px, radius full; option = soft fill, no dot; count = mono, radius 6 |
| `AgentAvatar` | `Face.jsx` (55 uses) | keeps the face drawing at 24/32/48, no presence dot |
| `SectionHeader` | `SectionLabel` | title + count + one action, no hairline |
| `ListCard`, `ListRow` | `List.jsx` | 2 lines max, trailing badge, chevron |
| `CollectionGrid`, `GroupHeader`, `CollectionCard` (Entity, Preview, File, Agent, Action variants) | `CardGrid` (`Cards.jsx:11`), `ActionCard`, `PreviewCard`, `ConnectedRow`, `mate-card`, `lead-card`, `spec-card`, `kb-card`, `files-card` | one base, fixed heights per variant |
| `AddTile` | none | dashed tile that completes an owned grid |
| `EmptyState` | `Empty` (`ui.jsx:391`) ghost card | kinds first-run, cleared, no results, error, permission locked, plan locked, not found (8.6); sizes page, card, table body, sheet, inline; no ghost rows; top-aligned in the content region |
| `Skeleton` variants (`TableSkeleton`, `BoardSkeleton`, `RecordSkeleton`, `GridSkeleton`, `ThreadSkeleton`, `SettingsSkeleton`, `DashboardSkeleton`, `SheetSkeleton`) | `PageSkeleton` (`PageGuard.jsx:76-85`) | real chrome with placeholder data only, per 8.6; built on `ui/skeleton.tsx` |
| `StateBanner` (offline, partial data, stale sync, view only, sample data) | `.draft-bar`, ad-hoc alerts | `Alert` under the page's last header band, 36px, counts in the P1 budget like chips (8.6, 10.7) |
| AI components: `AiValue`, `AiSuggestion`, `AiFrame`, `ChangeRow`, `AiWorking`, `AiSourceCard`, `AiBadge`, `AiColumn` cells | `Suggestion.jsx`, `ProvMark`, `Reasoning.jsx`, `Grounding.jsx`, `AgentState.jsx` working parts, `RecordTable` suggestion dot | `components/patterns/ai/`; treatments A1 to A11 in 8.5 |
| `KpiStrip`, `StatTile` | `.kpis`, record hero numbers | mono values, dividers, max 4 |
| `KeyValue`, `PropertyList` | deal Properties aside, `ProfileSide` | label 120 or 72 column |
| `ApprovalItem`, `ApprovalGroup`, `ChangeDiff` | `ReviewTable.jsx:19-54`, `ApprovalCard.jsx`, `Suggestion.jsx` | about 64px rows, A/R, 600ms decided state; the row body is a `ChangeRow` (8.5 A5) |
| `PeekSheet`, `ComposeSheet`, `RunSheet` | `SidePanel.jsx` uses, `MessageModal` (`RecordHero.jsx:77`), automation run `Drawer` (`Automations.jsx:784`), `/journeys/r/:id` | 560, levels and URL params per 6.10 |
| `InlineDecisionCard` | `OutboundApproval` (`OutboundRun.jsx:236-283`) | fix-first primary when every email is held |
| `AgentStatus`, `StepList` | `AgentState.jsx`, `RayaMark` variants | one dot, steps, mono elapsed time |
| `SideSheet` | `SidePanel.jsx` | sizes 480/560/720/960 |
| `DialogShell`, `ConfirmDialog` + `useConfirm` | `Modal`, `BlastConfirm` | |
| `SaveBar`, `useDirtyForm`, `SaveStatus` ("Saving", "Saved 10:42", "Not saved" + Retry), `RestoredStrip`, `useAutosaveSetting` | `SectionSave` (`ui.jsx:313`), `useAutosave` (`Preferences.jsx:22`) | consume `lib/unsaved` and `lib/persist` (9.6); the guard dialog itself lives in `lib/unsaved` |
| `CopyField`, `TagInput`, `PictureField` | `CopyField` (`ui.jsx:317`), `PillPicker`, `PictureRow` | |
| `Num`, `Money`, `RelativeTime` | `money` (`ui.jsx:582`) | `lib/format.ts`, one date formatter |
| `TruncatedText` | native titles on truncation | tooltip only when truncated |
| `ProgressRing`, `Meter` | `Ring.jsx`, `Meter` | |
| `ShareDialog` | `Share.jsx` | one share model for all artifacts |
| `ArtifactPoster` | `ArtifactThumb` iframe (`Artifacts.jsx:72-84`) | data-driven, no iframe |
| `AskBar`, `Composer` | `Composer` (`ui.jsx:438`), `ChatHero` | lives in `features/chat/components` (domain) |

### 8.3 Layouts and shell (`src/layouts/`)

| Legacy | New | Path |
|---|---|---|
| `App.jsx:366-406` layout | `AppShell` | `layouts/shell/app-shell.tsx` |
| `Shell.jsx:187-239` Sidebar, `data.js:81-101` NAV, `ROW_OF`/`navOf`/`SECTION_OF` | `AppSidebar`, `NavGroup`, `nav.config.ts`, `resolve-active-nav.ts` | `layouts/shell/`, `app/nav/` |
| `Shell.jsx:244-260` WorkspaceMenu, `:62-105` UserMenu | `WorkspaceSwitcher`, `UserMenu` | `layouts/shell/` |
| `Shell.jsx:113-146` UpcomingMeeting, SideSync | `SidebarStatus` | `layouts/shell/` |
| `Shell.jsx:151-161` FavViews, `RecentChats.jsx` | `FavoritesGroup`, `ThreadsGroup` | `layouts/shell/` |
| `Shell.jsx:276-433` Thread | `ChatThread` | `features/chat/components/` (moved first, no visual change) |
| `App.jsx:373-384` mobile menu | mobile `TopBar` + sidebar `Sheet` | `layouts/shell/` |
| `App.jsx:88-142` viewTitle, KNOWN_ROUTES; `:189-283` redirects | `routes.ts`, `redirects.ts` | `app/router/` |
| `GlobalSearch.jsx` | `CommandPalette` | `layouts/overlays/` |
| `Shortcuts.jsx` | `keymap.ts`, `KeyboardProvider`, `ShortcutSheet`, `SequenceChip` | `lib/keyboard/`, `layouts/overlays/` |
| `ReviewTable.jsx:67-137` | `InboxSheet` | `features/inbox/` |
| `SideChat.jsx:33-70`, `:74-89` AskPill | `AskPanel` (pill deleted) | `features/chat/`, slot in `layouts/shell/` |
| `SettingsNav.jsx`, `Settings.jsx:58-92` | settings mode of `AppSidebar` + `SettingsLayout` | `app/nav/`, `layouts/archetypes/` |
| `PageGuard.jsx` `useRouteLoad`, `RouteProgress`, `RouteHold` | deleted; `RouteBoundary`, `NotFound` kept | `app/router/` |
| archetype scaffolds | `DashboardPage`, `CollectionPage`, `ListPage`, `RecordLayout`, `ConversationLayout`, `WorkspaceLayout`, `SettingsLayout`, `FocusLayout` | `layouts/archetypes/` |
| `Shell.jsx:54-56` Logo (name clash with `ui.jsx:262`) | `BrandMark` | `components/icons/` |

Domain composites (`AccountOverview`, `OutboundRun`, `Qualify`, `RfpCard`, `SegmentCard`, ... full list 05 §5.4) move to `features/<domain>/components/` with logic verbatim and only their markup re-skinned with primitives.

#### 8.3.1 Mapping addendum: global overlays and unplaced pieces (critic addition)

These render today from `App.jsx:290-301` and `:386-405` or are page-level parts no slice placed.

| Legacy (file:line) | New | Container and size | Path |
|---|---|---|---|
| `ConnectSheet` (`App.jsx:292`, `ConnectSheet.jsx`), opened from any connect entry point | `ConnectDialog` (consent and connect; "Simulate" control moves to the dev menu) | `DialogShell` 560, `?connect=<app>`, over the current page or the `ConnectorSheet` (6.10.1) | `features/connectors/` |
| `StageGateHost` / `StageGateModal` (`RecordViews.jsx`, `Crm.jsx:54-76` `useStageGate`) | `StageGateDialog` | `DialogShell` 560; a held board drop snaps back first, then the dialog opens | `features/deals/components/` |
| `InviteModal` (`App.jsx:297`, `Invite.jsx`) | `InviteDialog` | `DialogShell` 560, opened from the workspace switcher, Members and `N` on Members | `features/settings/` |
| `ClearConfirm`, `DisconnectConfirm` (`App.jsx:299-300`), `DeleteAccountModal` (`Preferences.jsx:163`) | `useConfirm()` calls | `ConfirmDialog` 400; Delete account keeps its typed confirmation inside a `DialogShell` 400 | `features/chat/`, `features/connectors/`, `features/settings/` |
| `AdminBanner` (`Admin.jsx:355`) | `ShellBanner` | 36 band (6.5.1) | `layouts/shell/` |
| `SyncDriver`, `SyncToast` (`App.jsx:403-404`, `Sync.jsx`) | Driver logic kept verbatim in `features/connectors/hooks/use-sync-driver.ts`; progress in `SidebarStatus`; completion as one sonner toast | | `features/connectors/` |
| `PageError` (`App.jsx:393`) | `RouteBoundary` | Inline error in the content region with "Reload page" and "Go home" | `app/router/` |
| `Welcome` overlay (`App.jsx:401`), `Build` gate on Home (`Workspace.jsx:147`), `ConnectFirst` (`Sync.jsx:53-89`) | `FirstRunCard` (one question, 10.7); Welcome deleted, Build reached from "Nowhere yet" at `#/build` | Inline card in Home's content column | `features/onboarding/` |
| `NameModal`, `MergeModal`, `NewRecordModal` (`RecordViews.jsx`) | `NameViewPopover`, `MergeDialog`, `NewRecordDialog` | popover 320 / `DialogShell` 720 / `DialogShell` 560 | `features/records/components/` |
| `FormView` layout (`RecordViews.jsx`) | "Intake form" from the list More | `SideSheet` 560 preview | `features/records/components/` |
| `CallScreen.jsx` (a `Modal` today) | `CallSheet` | `SideSheet` 960 (two columns: person 360, script) | `features/people/components/` |
| `RailPanels.jsx` (What's new, Help) | `WhatsNewSheet`, `HelpSheet` | `SideSheet` 480 from the user menu | `features/settings/` |
| `Onboarding.jsx` (`JobGrid`, `GettingStarted`) | `JobGrid` (Collection variant), Get started rows | inside 7.H Focus | `features/onboarding/` |

Page files to feature folders (no page file was mapped as a whole; each moves only in the PR that rewrites it):

| Legacy page | Feature folder | Legacy page | Feature folder |
|---|---|---|---|
| `Workspace.jsx` (`Home`, `Chat`, `Connectors`, `ContactCard`) | `home/`, `chat/`, `connectors/`, `people/` | `Today.jsx` (`YourDay`, `Tasks`) | `home/`, `tasks/` |
| `Brief.jsx`, `PipelineReview.jsx`, `Cycle.jsx` | `home/` (brief), `deals/` (review, cycle) | `Review.jsx` | `inbox/` |
| `Agents.jsx`, `AgentChat.jsx`, `Outbound.jsx`, `TeamSetup.jsx`, `Skills.jsx` | `agents/` | `TeamThread.jsx`, `Chats.jsx` | `chat/` |
| `Automations.jsx`, `Signals.jsx`, `SignalPlays.jsx`, `Journeys.jsx`, `Plays.jsx`, `Sequences.jsx` | `automations/` | `Autofill.jsx` | `knowledge/` |
| `Crm.jsx` | `deals/` + `records/` | `AccountsHub.jsx` | `companies/` (People, Leads, Meetings tabs split to their own features) |
| `Events.jsx`, `Meetings.jsx` | `events/`, `meetings/` (new folder) | `Customers.jsx` | `companies/` |
| `Import.jsx` | `import/` | `Vault.jsx`, `Files.jsx` | `knowledge/` (`Memory` to `settings/`), `artifacts/` |
| `Artifacts.jsx` | `artifacts/` | `Settings.jsx`, `Preferences.jsx`, `Billing.jsx`, `Admin.jsx`, `CrmSettings.jsx`, `Platform.jsx` | `settings/` (one sub-folder per settings group) |
| `Guide.jsx`, `Build.jsx`, `Welcome.jsx` | `onboarding/` | `Auth.jsx` | `auth/` |
| `Demo.jsx` | `demo/` (dev only) | `Tokens.jsx` | deleted, replaced by `features/ds/` (`#/ds`) |

`meetings/` and `demo/` are added to the feature list in 3.2.

**Resolved (05 §5.4 paths vs this plan):** 05 mapped `RecordTable.jsx` to a separate `RecordGrid`, `ReviewTable.jsx` to `features/notifications/`, `RecentChats.jsx` to `layouts/sidebar/NavRecents`, `GlobalSearch.jsx` to `patterns/command-palette` and the keymap to `lib/keymap.ts`. This plan wins in each case: one `DataTable` pattern (03), `features/inbox/` (the place is called Inbox), `layouts/shell/ThreadsGroup`, `layouts/overlays/command-palette`, `lib/keyboard/keymap.ts`. Agents reading 05 §5.4 for anything else follow 05.

#### 8.3.2 Pattern API contract (critic addition, from Tesseract `qa-rubric.md` §1 to §6)

Every file in `components/ui/` and `components/patterns/` meets these, checked by the Primitives and Patterns owners and the critic:
1. Ref as a prop (React 19), `...rest` spread to the root, `className` merged with `cn()` (appended, never replaced), `data-slot="<name>"` on the root and on each part.
2. Controlled and uncontrolled pairs for every stateful prop: `value`/`defaultValue`/`onValueChange`, `open`/`defaultOpen`/`onOpenChange`. No control prop ships without its `default*` partner.
3. Compound parts for anything with structure (`PageHeader.Title`, `.Count`, `.Meta`, `.Actions`; `Toolbar.Start`, `.End`; `DataTable` with `slots` for `toolbar`, `empty`, `footer`, `rowActions`) and a flat convenience API on top (the `PageHeader` props shown in 6.5).
4. State as data attributes (`data-state`, `data-variant`, `data-size`, `data-density`, `data-active`), styled with Tailwind data variants, never with extra class names.
5. Only tier 2 and 3 tokens, even pixel dimensions only (odd values fail stylelint), no raw hex, no element selectors.
6. One look per component: no variant zoo. New variants need a row in `build/decisions.md`.
7. Each primitive and pattern has a `#/ds` entry with every state and a usage note (what, when, when not, key props). The `#/ds` page is Raya's Storybook; no Storybook is added.
8. Size limits from the godbook: view components under 300 lines, hooks under 400 (ESLint `max-lines` on `src/features/**` and `src/components/patterns/**`).

### 8.4 Build order

1. Tokens, fonts, `cn`, `lib/format.ts`, `lib/storage.ts` (no visual dependency).
2. Icon registry and `Icon`.
3. Primitives in dependency order: `button`, `kbd`, `tooltip`, `icon-button`, `badge`, `avatar`, `separator`, `input`, `input-group`, `textarea`, `label`, `field`, `checkbox`, `switch`, `radio-group`, `toggle-group`, `select`, `popover`, `command`, `dropdown-menu`, `context-menu`, `hover-card`, `dialog`, `alert-dialog`, `sheet`, `drawer`, `tabs`, `skeleton`, `spinner`, `progress`, `sonner`, `table`, `calendar`, `breadcrumb`, `collapsible`, `scroll-area`, `empty`, `alert`, `resizable`, `sidebar`, `chart`.
4. `#/ds` page showing every primitive, state, variant, both themes, both densities.
5. Keyboard, feedback and state layer: `keymap.ts`, `KeyboardProvider`, `useHotkey`, `useRovingList`, `announce`, `toast.undo`, undo stack, `useJustChanged`, `useDelayedFlag`, `useMinDuration`; `lib/persist` (keys, recovery copies, debounced store writer, cross-tab channel); `lib/unsaved` (registry, baseline, guarded close, `GuardDialog`); `lib/search` (index and ranking).
6. Patterns, frame first: `PageHeader`, `PageTabs`, `Toolbar`, `StatusBadge` family, `EmptyState` (all kinds and sizes), `Skeleton` variants, `StateBanner`, `SectionHeader`, `ListCard`, `CollectionCard`, `SideSheet`, `DialogShell`, `ConfirmDialog`; then the AI components (8.5), `SaveStatus`, `RestoredStrip`.
7. Shell: `routes.ts`, `nav.config.ts` (tests first), `AppShell`, `AppSidebar`, `TopBar`, `CommandPalette`, `ShortcutSheet`, `InboxSheet`, `AskPanel` slot.
8. Data patterns: `DataTable` and cells, `ViewTabs`, `FilterMenu`, `ActiveFilterBar`, `SortMenu`, `DisplayMenu`, `BulkActionBar`, `Board`, `RecordList`, `PeekSheet`.
9. Record patterns: `RecordLayout`, `RecordHeader`, `KeyFieldStrip`, `PropertyList`, `ActivityTimeline`, `FieldEditor`.
10. Domain patterns: `ApprovalItem`, `InlineDecisionCard`, `AgentStatus`, `KpiStrip`, `SaveBar` family, `ArtifactPoster`, `FilterBuilder`.

### 8.5 AI visual language (from 08 §7)

Today AI output cannot be told apart from ordinary UI: AI marks use the brand green, the `spark` glyph means six things, raw indigo, info blue and amber leak in, and some AI output is not marked at all (08 §7.1). The fix: one AI hue, used sparingly, always through a component, so the rule is enforced by reuse (P9). Full inventory of the 53 AI surfaces today, each with its target treatment: `audit/08-flows-state-ai.md` §7.7.

**Tokens** (names final, values provisional until `color/`, 4.2): `--ai-fg` (AI labels, the AI mark, entry-point icons, working step label; text contrast in both themes), `--ai-solid` (non-text marks: 6px suggestion dot, dotted underline, working dot; 3:1 non-text), `--ai-bg-subtle` (suggestion chip, draft header band, AI column answer chip, "Made by Raya" badge), `--ai-border` (1px frame of AI drafts and proposed changes, quote left rule; decorative, never the only signal), `--ai-ring` (focus ring inside AI-owned inputs only: Ask composer, a suggestion's inline editor), `--ai-gradient` (one use: the Ask composer border while focused or answering; static; OKLCH interpolation), `--state-working` (alias of `--ai-solid`). The AI hue must stay distinct from primary green, info blue and amber by hue under deuteranopia and protanopia; info blue is never used for AI, amber stays "needs attention". Every AI mark also carries a glyph and a word (WCAG 1.4.1).

**The AI mark:** a new 12/16px semantic icon `ai-mark` (Iconsax "magic-star" linear, added to the 5.1 manifest), drawn in `--ai-fg`, allowed only inside the components below and AI entry-point icons. The brand `spark` stays inside `BrandMark`. The palette's "Ask Raya" row uses `ai-mark`, not the brand mark.

| # | Surface | Treatment | Component |
|---|---|---|---|
| A1 | AI-proposed value waiting for a decision | Table cell: 6px `--ai-solid` dot top right. Field: current value stays; under it a chip "Suggested: Dec 24" (`--ai-bg-subtle`, mark, `--ai-fg` label, value in `--foreground`) with Accept, Edit, Reject | `AiSuggestion` |
| A2 | AI-applied value nobody has reviewed (field autonomy "Raya updates") | Value in `--foreground`, 1px dotted `--ai-solid` underline (offset 3px), 12px mark after it, until a person reviews or edits it | `AiValue` |
| A3 | AI-prefilled form fields (new deal from email, AI-fill field, Build proposal) | A2 inside the input; editing the field or submitting the form counts as acceptance and removes the marks | `AiValue` in `Field` |
| A4 | AI drafts (emails, follow-ups, plans, skills, questionnaire answers) | 1px `--ai-border`, 32px header band in `--ai-bg-subtle` with the mark and "Draft by Raya" or "Written by {agent}"; body plain `--foreground` | `AiFrame` |
| A5 | Agent-proposed record changes (suggestion cards, Inbox rows) | Compact frame: mark + "{Agent} suggests", old value struck in `--muted-foreground`, new value in `--foreground`, quote with an `--ai-border` left rule | `ChangeRow` |
| A6 | AI entry points (Ask Raya, Describe it, Add AI column, Draft with Raya, Ask about this record) | Icon only in `--ai-fg`; the button stays neutral (secondary or ghost) | `Button` + `Icon tone="ai"` |
| A7 | Count of things Raya proposes ("Review 9") | Neutral outline button; the count badge in `--ai-bg-subtle` / `--ai-fg` | `CountBadge tone="ai"` |
| A8 | AI working state | Step list in an `AiFrame`; current step's dot `--ai-solid` (8.6) | `AiWorking` |
| A9 | Provenance on hover or focus | `AiSourceCard` (popover 320) with the mark in its header | `AiSourceCard` |
| A10 | AI columns | Header icon `--ai-fg`; answer chips `--ai-bg-subtle`; each cell shows the working dot until its answer arrives | `AiColumn` cells |
| A11 | Generated artifacts and "Made by Raya" knowledge | `AiBadge` "Made by Raya" in the card meta | `AiBadge` |

**Four value states** (08 §7.4): S0 human (plain); S1 proposed (current value plain plus A1); S2 applied, unreviewed (A2 until "Looks right", an edit, or Undo); S3 AI, confirmed (plain forever; History says "Suggested by Raya from an email Dec 3, approved by you"). Hover or focus on any S1 or S2 value opens `AiSourceCard` after 300ms (or `Enter` on a focused cell; touch: tap the mark), showing the quote, the source with "Open email" (opens as level 2, never a module switch), old and new value, and Accept, Edit, Reject with `A`, `E`, `R`. Confidence is a word (High, Medium, Low), never a percentage; Low never auto-applies. A value with no source says "No source. Raya inferred this from {field}."

**Accept, edit, reject** (08 §7.5): Accept is the primary (green), Edit and Reject are ghosts; dense rows use icon buttons with tooltips "Accept (A)", "Edit (E)", "Reject (R)". Accept commits as model U with an Undo toast ("Close date updated."). Edit opens the inline editor prefilled with Raya's value (`--ai-ring`); `Enter` saves as "You edited Raya's suggestion", `Esc` returns to the proposal, not the old value. Reject removes the proposal at once with Undo; History logs it with "Bring back" and an optional one-tap reason (Wrong value, Out of date, Wrong record, Not useful). Bulk: "Approve all 9" in the Inbox footer; above 25 a confirm stating per-field counts, then Undo for the batch. Conflict: "You changed this since" with "Keep mine" and "Use Raya's". Nothing is ever accepted by closing, blurring or navigating away.

**Never:**
1. On a primary CTA. Approve, Send, Publish, Accept stay `--primary` even on AI work (the decision is the human's).
2. On a destructive action. Reject is a neutral ghost; Delete is red.
3. On confirmed data. Once accepted, edited or typed, a value is plain forever; provenance moves to History and hover.
4. As a status colour. Running, Paused, Needs you, Failed use `--state-*`; only Working maps to `--ai-solid`.
5. In navigation or chrome: nav rows, links, tabs, the Inbox count, focus rings outside AI inputs.
6. In data visualisation, skeletons or empty-state icons.
7. As a large fill or effect: no AI area larger than a card header band, no page tint, glow, blur, shimmer (H1), animated gradient or sparkle on a button.
8. In the content of a draft: email body, plan steps and answer text are plain; only the frame says it is AI.

### 8.6 Empty, loading and error states (from 08 §8)

**Taxonomy** (08 §8.1): first-run empty (never had data: say what fills it, one fastest way in), cleared empty (all handled: calm, no praise, optional link to what happened), no results (name the cause, give the undo), error (what did not load and what still works, Try again), permission locked (who can help, Request access), plan locked (which plan, See plans, no upsell copy), offline (what still works), partial data (what stopped and since when, Reconnect), not found (where it went: Restore from Trash or back to the list). Two anti-lying rules: an error is never rendered as an empty state, and a cleared state never shows before the first load finished. First-run and cleared differ by history, not count: first-run means no record of that kind was ever created, synced or decided in this account (10 §4.5).

**Anatomy:** a 40px `--muted` tile (radius 12) with one Iconsax linear icon at 20px in `--muted-foreground` that names the object (never `spark` or `ai-mark`); title `text-heading`, a fact of at most 6 words, no full stop; one optional line at most 80 characters; one primary action (if the page header already shows that action as its primary, the empty state offers the other fast path as an outline button so the view keeps one filled button, P2); at most one ghost link. Top-aligned 48px below the last band, left-aligned with the first content column, max width 480. No illustrations, no ghost rows. Smaller containers (card, table body under its real header, board column, sheet, dropdown, inline field) use the size table in 08 §8.2.

**Copy:** cross-cutting states (no results, error and repeated error with an error ID, permission, plan, offline banner, partial and stale banners, not found, page crash) use the shared copy in 08 §8.3. Per-screen copy for about 50 screens: `audit/08-flows-state-ai.md` §8.4, except first-run empty copy on Deals, Companies, People, Inbox, Agents, Threads, Morning brief, Automations and Knowledge, which comes from `audit/10-onboarding-first-run.md` §4.5 (centred on connecting deals). Offline, partial data, stale sync, view only and sample data render through `StateBanner` (8.2).

**Loading timing** (extends 9.1):

| Wait | Show |
|---|---|
| Under 300ms | Nothing new, ever: no spinner, no skeleton. The pressed state holds |
| Over 300ms, layout known (first load of a list, record, grid, chat history, settings) | Skeleton of that layout (`useDelayedFlag(300)`) |
| Over 300ms, layout unknown or result small | Spinner inside the control that caused it; the label changes to "Saving" only above 1s |
| Count known (import, export, bulk over 100 rows, upload) | Determinate bar with words: "Importing 120 of 400 rows" |
| AI producing something | The AI working state, at once, not delayed |
| Refetch with data on screen | Keep the data; only a pressed Refresh spins; changed rows highlight 1200ms |
| Once shown | Any skeleton or spinner stays at least 400ms (`useMinDuration(400)`) so it never flickers |
| Over 10s | Moves to the background; completion lands in the Inbox and a toast |

Never a full-page spinner, never a skeleton for in-memory data, never a fake delay before a synchronous result. Loaders exist only for first load, OAuth, import parse and write, export, upload, artifact refresh, remote search and AI runs; everything else is optimistic (9.1).

**Skeleton rules:** real chrome (headers, tabs, column labels, stage names, settings section headings, a record title the opener already knows), placeholder data only. Bars in `--muted`, radius 4 for text bars, the element's own radius otherwise, never the AI hue. Table: 8 rows at the current row height (40 default, 32 compact), bar widths fixed per column index, not random per render. Pulse, not shimmer: opacity 1 to 0.55, 1.6s ease-in-out, all bars in sync; static at 0.7 under reduced motion. The region gets `aria-busy="true"`, bars are `aria-hidden`, and one polite "Loading deals" announcement fires only after 1s. Per-archetype skeleton anatomy: 08 §8.5.

**AI working is not loading** (08 §8.6): it appears at once (the user asked for work), as an `AiFrame` step list: done steps with a check in `--muted-foreground` and a past-tense label ("Read 7 open deals"); the current step with the 6px `--ai-solid` dot pulsing 1.6s and a present-tense `--ai-fg` label with real numbers ("Comparing close dates with 42 emails"); next steps hollow; elapsed time after 10s; Stop as a ghost. Output streams into place as finished A4 and A5 cards, never as a skeleton of the answer. Over 10s or on leaving it moves to the background ("Working" on the agent row, a toast "Pipeline review ready." with Open). "Thinking" is never a label, and internal routing ("Chief of Staff sent this to...") never shows.

---

## 9. Interaction, motion and keyboard system

### 9.1 Loading and feedback

| Wait | Show |
|---|---|
| < 300ms | Nothing new; the pressed state holds |
| > 300ms | Spinner inside the control that caused it (`useDelayedFlag(300)`) |
| > 300ms, first load of a known layout | Skeleton at real size (table rows, cards) |
| > 2s | Step label ("Reading 42 emails") |
| > 10s | Moves to the background; the agent row shows Working; completion lands in Inbox and a toast |
| Refetch | Keep data; only a pressed Refresh spins |

Full timing, the 400ms minimum display, skeleton anatomy and the AI working state: 8.6.

Optimistic UI for every local mutation (stage change, approve, reject, toggle, rename, reorder, star, assign): change in the same frame, toast with Undo, `⌘Z` runs it (undo stack, 9.6). Failure restores the value, flashes the row `--destructive-soft` for 1200ms, toast with Retry, focus stays.

Fake latency removed: `PageGuard.jsx:44-89` (hold and bar), `Automations.jsx:149`, `Skills.jsx:168`, `Plays.jsx:103,197`, `Import.jsx:408`, `Report.jsx:36`, `Welcome.jsx:86,98`. Agent run beats (`outbound.js:406` `POST_BEATS`) and chat reply timing stay, with real step labels instead of "thinking" (open question 6).

### 9.2 Motion per component (summary; full table 06 §4.3)

| Component | Motion |
|---|---|
| Button | colour 100ms; `:active` scale 0.98 (icon 0.94) |
| Row, cell hover | instant, no transition |
| Card | border + `--shadow-sm` 100ms, no movement |
| Tabs | indicator slides 150ms `--ease-standard`; content never animates |
| Popover, menu, select, tooltip | opacity + scale 0.97 from the Radix origin + 4px travel from `data-side`, 150ms enter, 100ms exit opacity only |
| Dialog, palette | 200ms enter (palette 150ms), palette close instant |
| Sheet | translate 300ms `--ease-enter`, exit 200ms |
| Toast | 200ms enter from below, 150ms exit |
| Sidebar | labels fade 100ms, width 200ms |
| List insert / remove | `grid-template-rows` 0fr to 1fr 200ms + 1200ms highlight / fade 100ms then collapse 200ms, focus to next row |
| Board drag | lift scale 1.02 + `--shadow-md`; drop 200ms `--ease-spring`; column totals count 300ms |
| Agent working | one 6px dot opacity pulse 1.6s; Raya mark never animates |

Never animate: route and tab content, sort, filter and search results, text, focus rings, page backgrounds, anything on first paint. No `backdrop-filter: blur` on scrims. No `transition: all`.

### 9.3 Keyboard

One file: `src/lib/keyboard/keymap.ts`, rows `{ id, keys, scope, group, label, allowInInput? }`. `KeyboardProvider` owns one tinykeys listener and a scope stack `overlay > review > list > page > global`. The `?` sheet, tooltips, `DropdownMenuShortcut`, palette rows and `aria-keyshortcuts` all read from it.

| Keys | Scope | Action |
|---|---|---|
| `⌘K` / `Ctrl K` | global, also in inputs | Command palette |
| `/` | global | Focus the page search (palette if none) |
| `?` | global | Shortcut sheet |
| `[` and `⌘B` | global (`⌘B` skipped in rich text) | Toggle sidebar |
| `]` | record | Toggle right rail |
| `⌘J` | global | Toggle Ask Raya |
| `G` then `H I D C P E A U K R O ,` | global, 1000ms window, `SequenceChip` feedback | Home, Inbox, Deals, Companies, People, Events, Agents, Automations, Knowledge, Artifacts, Connectors, Settings |
| `N` | page | The page primary New action (`data-shortcut="new"`) |
| `F` / `S` / `D` | list | Filter / Sort / Display |
| `Shift F` | list | Advanced filter builder (7.C.1) |
| `Backspace` | focused filter chip | Remove the chip, focus the next one |
| `Shift T` / `Shift B` | list | Table / Board |
| `1` to `9` | list | Switch to saved view N |
| `J` `K` (and arrows) | list, board, Home sections, Inbox | Next / previous row or card; on records, next / previous record |
| `Home` / `End` | list | First / last |
| `Enter` or `O` | list, board | Open the peek (same as click) |
| `Space` | list, board | Toggle the peek (`--sheet-peek`) |
| `⌘Enter` | list, board, peek | Open the full record page ("Open full page") |
| `F6` | list with a non-modal peek | Move focus between the list and the peek (12.1 R13) |
| `X` (`Shift J/K` extends) | list, board | Select |
| `E` | list, review | Edit |
| `.` | list, card | Row or card actions menu |
| `M` then arrows, `Enter` drop, `Esc` cancel | board card | Keyboard move (dnd-kit keyboard sensor bound to `M`) |
| `A` / `R` | review scope only | Approve / reject the active item |
| `⌘Enter` | form, composer, filter builder, form sheet (compose, connect) | Submit, send, apply, next (a form scope wins over the peek scope) |
| `⌘S` | settings, sheet, editor | Save |
| `⌘Z` | global (browser wins in text fields) | Undo the newest undoable action, even after its toast closed, for 10 minutes (9.6) |
| `Esc` | any | Close the top layer only; in a list clear selection, then blur search |

Conflict rules (06 §4.6): bare keys never fire in text fields, during IME composition or on key repeat for writes; when an overlay is open only its scope plus `Esc` and `⌘K` are live; never bind browser-owned combos (`⌘` + N T W L R P F D H Q M U, `⌘1..9`, `⌘⇧` + I J C, `F5`, `F12`, `Alt` arrows); every shortcut has a visible control.

**Resolved (G sequences vs single keys, critic):** the earlier rule "a `G` second key is never also a single-key binding in the same scope" cannot hold, because global G sequences are live together with list keys and `D`, `E`, `O`, `K`, `A`, `R` are both. Final rule: `G` itself is never a single-key binding in any scope; after `G` the provider is in sequence mode for 1000ms and consumes the next key (the `SequenceChip` shows "G then..."), so `G D` never triggers Display; an unknown second key cancels silently; single keys fire only when no sequence is pending. `tests/keymap.test.mjs` asserts that `G` is unbound as a single key and that every `G x` resolves while a list scope is active.

**Risk (Ctrl J on Windows, critic):** `⌘J` is free on macOS Chrome, but `Ctrl J` opens Downloads in Chrome and Edge on Windows and Linux. The provider calls `preventDefault` on it; QA verifies on Windows Chrome and Edge in Phase 3. If the browser still wins, the Windows binding becomes `Ctrl Shift Space` with `⌘J` unchanged on macOS, and keymap rows carry per-platform keys (tinykeys `$mod` alone does not cover this).

**Resolved (keyboard clashes):**
- Create key: 03 used `C`, others `N`. Final `N` (godbook convention, matches "New").
- Sidebar: 01 `⌘B`, 06 `[`. Final both, `[` documented first (no browser conflict; pairs with `]` for the record rail).
- Space: 03 peek, today select, dnd-kit default lift. Final: Space toggles the peek everywhere; `X` selects; board keyboard move is `M`. One meaning per key across lists and boards.
- **Resolved (lead), click and Enter (ruling 1):** click, `Enter`, `O` and `Space` on a record in a list open the peek; `⌘Enter` or "Open full page" opens the record page; `⌘`-click opens a new tab (6.10.1). `⌘Enter` has two meanings by scope: in a form or composer it submits, elsewhere in a list or peek it opens the full page. The scope stack decides (a focused form field is the inner scope).
- Inbox and Connectors letters: 06 had `G N` Notifications and `G I` Connectors; 01 `G I` Inbox and `G O` Connectors. Final 01's, matching the "Inbox" label. People gets `G P` (old `G P` Deals becomes `G D`; old letters are not kept as aliases).
- Settings: 01 and 04 proposed `⌘,`, which Chrome on macOS owns. Final: `G ,` only.
- Esc on a settings page: 04 proposed Esc to go back to the app. Rejected: Esc never navigates, it only closes layers.
- A and R are the one bare-key write, scoped to an active review item, no repeat, always with Undo. This departs from the godbook's "no bare-key writes"; open question 6.

### 9.4 Focus, announcements, reduced motion

- Ring: `*:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px }`; `data-ring="inset"` for tabs, cells and anything inside an overflow clip. Fields: border turns `--ring` plus the outline only from keyboard. Delete `main.jsx:32-37` modality hack and most of `focus.css`.
- After in-app navigation (sidebar, palette, G sequence) focus moves to the page `h1` (`tabIndex=-1`, no visible ring on programmatic focus). Keep `#route-announcer` and `document.title` (last crumb + " · Raya").
- One `announce(message, politeness)` with a single polite and a single assertive region for result counts, approvals ("Approved. 9 waiting."), drag results, copy, bulk results and save errors. Toasts use sonner's region and are not double-announced.
- Hover styles only under `@media (hover: hover)`; row actions always visible under `(hover: none)`.
- Motion setting in Settings > Profile > Appearance: System, Reduced, Off (`html[data-motion]`), stored with the theme. The global `.001s` kill switch (`styles.css:1668`) and 15 local blocks are deleted.

### 9.5 Copy caps (enforced by the critic)

Page title 1 to 3 words; meta line at most 60 characters and a fact; section header label + count; button at most 3 words, verb first; tooltip at most 6 words + Kbd; menu item at most 4 words; toast one sentence at most 60 characters, past tense, names the object, max 1 action; empty state title at most 6 words + one line at most 80 characters + one CTA; error says what happened and what to do; confirm dialog title is the question and buttons name the action. No sparkle on actions ("6 suggestions" becomes "Review 6" with the `task` icon). The "Raya can make mistakes" line moves into the composer's info popover. House rules H1 to H4 (2.1) apply to all copy and controls: no shimmer text, sentence case, submit enabled.

### 9.6 Flows, state and persistence (from 08 §1 to §5)

The biggest hidden risk today is data loss, not looks: two tabs overwrite each other's whole state, composer text and the import wizard vanish on navigation, and no page guards a dirty form (08 G1 to G16). The full 41-flow catalogue with file references: `audit/08-flows-state-ai.md` §1; every flow's model and gap: §2.2.

**Four save models, no fifth** (08 §2.1):

| Model | When | Behaviour | Indicator | Guard |
|---|---|---|---|---|
| U: Instant commit + Undo | One discrete action on something that exists: approve, reject, toggle, stage move, field commit, tick, pin, archive, soft delete | Writes in the same frame; toast "{Object} {past verb}." with Undo 8s; `⌘Z`; pushed on the undo stack | The changed element flashes `--accent` 1200ms | None (Undo, not confirm) |
| A: Autosave | Long text inside an object that exists and is not live-running: a fact, an answer, a pending email body, a follow-up, a composer | Debounce 800ms; flush on blur, `Enter`, route change, `visibilitychange: hidden`, `pagehide` | Nothing at rest; "Saving" only past 300ms; "Saved" 2s then "Saved 10:42"; failure "Not saved" with Retry (`role="alert"`) | Only when a save failed |
| D: Draft object | Anything that runs on its own (jobs, automations, skills, journeys, signal plays) and multi-step setups (new job, new automation, import) | The object exists with status Draft from the first meaningful input (a name or 20 typed characters); content autosaves; one explicit action makes it live (Turn on, Publish, Apply changes, Import). **Live things are never edited live**: a live object edits through a draft version and keeps running until Publish | "Draft" badge plus the A indicator; "Draft v4" beside "Live v3" | None on leave; first leave toasts "Draft saved." with Open |
| S: Explicit save + guard | Create dialogs, settings text fields, merge, convert, filter builder | Nothing writes until Save, Create or Apply (`⌘S` or `⌘Enter`); a local recovery copy is written on every change | `SaveBar` "Unsaved changes" with Discard and Save | Registry guard on close, navigation, Back and refresh |

Choosing rule: if Undo can fully restore it, U; prose inside something that exists, A; a thing that acts on its own when finished, D; S only when a half-written state would be wrong to store. "No persistence" is reserved for search queries and ephemeral popovers.

Per flow (compressed; full table 08 §2.2):

| Model | Flows |
|---|---|
| U | Approve, reject, edit and bulk-approve CRM changes (F2, F5); tasks (F7); hire (F8, now with Undo); pause, resume, remove agent (F11, remove becomes Undo with jobs paused and history kept 30 days); field edits everywhere, with the Undo toast on table and record edits too (F17); bulk update, trash, merge (F20, confirm above 25 rows then Undo); AI column (F21); restore from history (F24, confirm dropped); event delete (F25); artifact share, cadence, delete (F29); remove file (F30); manage and clear chats (F34); discrete settings (F37); data model edits (F38) |
| A | Email batch body edits (F1) and chat draft edits (F3); meeting follow-up (F6); team thread, Home, Ask and agent composers (F16, F31 to F33); Autofill answers (F26); knowledge fact text (F30); onboarding step answers (F40); artifact title (F29) |
| D | New job (F9); tune a live job (F10, "Draft changes" with Apply and Discard); describe and edit an automation (F12, F13, with a header save indicator); custom skill (F14); journey goal (F15); import session (F22, IndexedDB, `?step=`); data model "Build from a description" (F38) |
| S | Found in email create (F4); create record (F18, guard is "changed" not "touched"); saved view Save (F19, no guard: exploration is never blocked, unsaved view state lives in the URL with a dirty dot); convert lead (F23); event dialog (F25); text settings (F36); invite (F39) |
| Confirm only | Approve and send batches above 10 (then the Sending window); disconnect connector (F28, keeps its consequence list); Forget all from a source (F30, irreversible); publish an automation version (states cost); delete account (F41, typed workspace name) |

**Unsaved-changes guard** (08 §3.2, the HMS V3 `useUnsavedChanges` design): one registry in `lib/unsaved` (`Map<key, { label, scope, dirty(), save?, saveDraft?, kind: 'form' | 'draft' | 'autosave' }>`), `useUnsavedChanges` registering on mount, `useBaseline` so a freshly loaded record never reads dirty, `useGuardedClose` wrapping every overlay's `onOpenChange(false)`, one `GuardDialog` mounted once in `AppShell`, and `RouterBlocker` on TanStack `useBlocker({ shouldBlockFn, withResolver: true, enableBeforeUnload })` so in-app links, browser Back and forward and refresh go through one path (HMS cannot guard browser Back; Raya can).
- Dirty means changed, not touched: `!isEqual(normalize(current), normalize(baseline))`, trimmed, so typing and deleting returns to clean. Programmatic fills re-base only if the user has not touched the field.
- What registers: S forms; A and D editors only while a save is in flight or has failed (on exit the registry flushes first and asks only if the flush fails). Drafts never ask when autosave succeeded.
- Scopes `page`, `overlay:<id>`, `sheet-level:<n>`: closing an overlay checks its own scope; navigating checks all; stacked levels ask top-down. One ask per exit; a second close request while the dialog is open is ignored.
- Exits covered: links, sidebar, palette, `G` sequences, record pager J/K, browser Back and forward, overlay X, scrim, Esc, the level 2 back chevron, page tabs that unmount content (tabs holding a dirty form stay mounted and hidden instead), workspace switch, sign out, session expiry re-auth, `beforeunload` (attached only while an S form is dirty; the recovery copy is already written).

Exact dialog copy (one `AlertDialog`, 400 wide; initial focus and Esc and scrim mean **Keep editing**; Discard is a red outline button on the left; the save action is the single primary on the right):

| Exit | Title | Body | Buttons (left to right) |
|---|---|---|---|
| Close a dialog or sheet with an S form | Discard changes? | Your changes to {New deal} will be lost. | Discard · Keep editing · **{Create, Save or Apply}** (only when valid) |
| Leave a page with an S form | Discard changes? | You have unsaved changes in {Workspace settings}. | Discard · Keep editing · **Save and leave** (only when valid) |
| Same, form invalid | Discard changes? | You have unsaved changes in {Profile}. 1 field needs a fix before it can be saved. | Discard · **Keep editing** |
| Autosave or draft whose last save failed | Changes not saved | Raya could not save your last changes to {Follow-up after demo}. | Discard · Keep editing · **Try again** |
| Inline edit open when its container closes | Discard changes? | Your edit to {Close date} will be lost. | Discard · Keep editing · **Save** |
| Refresh or close tab with an S form dirty | Browser's own dialog | | |

**Drafts and recovery** (08 §3.4, §3.5): a **Draft** is an object with status Draft in the store, listed where its kind lives (Jobs "Drafts" filter, Automations "Draft" chip, Skills "Drafts" filter, job and journey header badges, Import page resume card, Inbox group "Your drafts" for emails, sidebar thread row "Draft" label for composer text) plus a "Your drafts" palette group (5) and one Home "Needs you" row; no Drafts page. Drafts older than 30 days get a "Stale" badge and are never deleted silently. A **recovery copy** is different: local, private, 24 hours, for S forms and composers, restored automatically with a full-width strip under the header: "Unsaved changes from 2:43 PM restored." with Discard, or, when the saved record changed after the copy, "Your unsaved changes from 2:43 PM are older than this deal." with Restore and Discard. Only Draft objects are called drafts.

**Refresh restoration** (08 §4.1; keys `raya:<area>:v<n>:<userId>[:<id>]`, all user-scoped):

| State | Survives refresh via | Scope and TTL |
|---|---|---|
| Route, record, record tab, open sheet and its level 2, open create dialog, Inbox tab, list view, layout, search, filters, sort, group, settings section, wizard step | URL (6.10.2) | Shareable |
| Unsaved edits to a saved view when returning by the sidebar | sessionStorage `raya:viewdraft:v1:<user>:<object>:<viewId>` | Tab, until Save or Reset |
| Row selection | sessionStorage | Tab, 30 min |
| Scroll of main, table, board columns; last opened row | Router scroll restoration; `history.state.openedId` | History entry |
| Chat thread scroll (when scrolled up), automation canvas viewport, Ask panel open state | sessionStorage | Tab |
| Composer text | localStorage `raya:composer:v1:<user>:<thread>` | Device, 7 days, cleared on send and sign out |
| S form input | localStorage recovery copy `raya:recover:v1:<user>:<formKey>:<recordId>` | Device, 24 h, cleared on save, discard, sign out; password, token and card fields never written |
| Import session (file and mapping) | IndexedDB `raya` / `import-sessions` | Device, 7 days |
| Drafts | Store, status `draft` | Account |
| Preferences (sidebar, theme, density, motion, rail, column widths, folded groups), recently viewed | localStorage `raya:pref:v1:<user>:<name>`, `raya:recent:v1` | Device |
| Palette query | Memory | 30 s after close |
| Undo stack | Memory | Session (after reload, record History and the Decided tab's per-row Undo remain) |
| Open menus, popovers, tooltips | Not restored | |

All 20-odd legacy keys (three naming styles, none user-scoped, list in 08 §4.3) migrate once through `lib/persist/migrate.ts`: read old, write new, delete old.

**Undo model** (08 §5): Undo over confirm whenever the effect is internal and reversible; confirm only when the effect leaves Raya, cascades out of sight, or cannot be reversed; a large reversible bulk action gets both (a confirm stating numbers, then Undo). Toasts: "{Object} {past verb}." at most 60 characters, naming the object, never "Success"; Undo toast 8s, plain toast 4s, pausing on hover and focus; Undo runs the inverse and shows "{Change} undone."; if the value changed since, "Can't undo. Close date changed since." The stack holds the newest 20 entries `{ id, label, at, undo(), canUndo() }` in session memory; `⌘Z` outside text fields undoes the newest undoable entry for up to 10 minutes, even after its toast closed; no redo. Soft delete: records, chats, artifacts, automations, skills, views and agents go to Trash for 30 days, and Undo means restore. **Delayed send:** approve puts an email into "Sending" for the send window (10s recommended, open question 6) with a countdown ring and Undo; batches get one toast ("Sending 9 emails."); the reducer window (`draftUnsend`) equals the toast lifetime. Every destructive and bulk action with today versus target: 08 §5.5.

**Two-tab conflict fix** (08 §4.4, §3.2; fixes the worst data-loss bug): store writes are debounced 250ms and coalesced with `requestIdleCallback` (timeout 1000ms), flushed synchronously on `pagehide` and `visibilitychange: hidden`; after each write the tab posts `{ rev, by: tabId }` on `BroadcastChannel('raya')`; other tabs reload and merge **by entity** (`id` + `updatedAt`, newest wins per entity, not per blob). Until per-entity merge ships, a tab that receives a newer `rev` while holding unsynced changes shows "Raya is open in another tab. Reload to see the latest." with Reload. A draft open in two tabs shows "This draft changed in another tab." with Load latest in the tab that did not write. On `QuotaExceededError`, the oldest run logs go first, then a persistent alert "This browser is out of space for Raya. Older activity was removed."; never silent. The blob stays under 2 MB (dev warning at 1.5 MB).

### 9.7 Search (from 08 §6)

Two tools with different jobs: `⌘K` goes **somewhere** (jump or act); `/` **narrows what is here** (filter). Page search is a filter, never a picker with suggestions (godbook AR-05).

**`⌘K` palette** (shell component in 6.7, index and ranking in `lib/search`):

| Group | Items | Opens |
|---|---|---|
| On this page | Actions the page registers (PageHeader primary, toolbar, More) | Runs |
| Recent | `raya:recent:v1`, 5 | Page (Enter) or peek (Shift Enter) |
| Your drafts | Draft objects and composer drafts, 5, "Draft, 2:43 PM" | Resumes |
| Deals, Companies, People, Leads, Events, Meetings, Tasks, custom objects | Every visible record, permission-filtered at index time, with 1 key fact | Peek or page |
| Agents and jobs; Automations, Skills, Journeys; Artifacts and Knowledge; Chats and threads | All, with status word or owner | Page or sheet |
| Settings | Every settings page and its named rows ("Time zone", "Approval rules") | `/settings/<page>#<row>`, scrolled and focused |
| Pages | `nav.config` rows with their `G` sequence | Page |
| Actions | Global command registry (New deal, New automation, Import, Invite, Pause all agents, Toggle theme, Keyboard shortcuts) | Runs |
| Ask Raya | "Ask Raya: {query}" with `ai-mark` (A6) | New chat |

- **Prefixes:** `>` actions only ("Run a command"), `@` people and agents ("Find a person or agent"), `#` records only ("Find a record"). A scope shows as a chip at the start of the input; Backspace on an empty input removes it; Tab on a highlighted group heading scopes to that group. Prefixes are listed in the palette footer.
- **Ranking:** today's name-start, word-start, inside-word order (`GlobalSearch.jsx:37-52`), then a recency boost (opened in the last 7 days), then the current module's object first. With a query, groups run: exact-name hit, On this page, Records, Agents, Automations and skills, Knowledge and artifacts, Chats, Settings, Pages, Actions, Ask Raya last; when the query reads like a question (a question word, a "?", or more than 5 words) the Ask row moves to the top, and it never runs without an explicit Enter. Max 5 per group with "Show all N" (to the list with `?q=`).
- **Keys:** `⌘K` opens from anywhere, inside inputs too; arrows move and wrap; Enter opens the page; Shift Enter opens a peek; `⌘Enter` opens a new tab; Esc closes and returns focus to the opener.
- **States:** empty query shows On this page, Recent, Your drafts, Go to (a brand-new account sees Go to and 3 starter actions only); local results render in the same frame with no debounce; remote groups (live product) debounce 150ms and show 3 skeleton rows after 300ms; no results says "No results for “acme widgets”." and offers "Ask Raya: acme widgets", "> Create deal “acme widgets”" and "Search help", never a dead end; a remote error keeps local groups and says "Records could not load. Pages and actions still work." with Retry; items the user cannot see are never indexed. Performance: the index rebuilds once per state change; search under 16ms for 10,000 records.

**`/` page search:** focuses the toolbar search of the page (the palette if the page has none; only one search per page owns `/`); filters the current list in the same frame for local data, writes `?q=` with replace after 150ms, shows the "Search: acme x" chip first in the chips band (7.C.1) and announces "12 deals" once per change. It indexes visible columns plus the primary field, email, domain and owner name, not notes or email bodies (those belong to the palette and Ask Raya). Esc clears, a second Esc blurs, `↓` moves into the first row. No results shows the filtered empty state with "Clear search" and a link "Search all of Raya for “acme”" that opens the palette with the query. Collections search name, description and category; Settings has a page search that filters rows across sections.

---

## 10. Per-screen change list

Each row is the build ticket's scope. Parity floor (godbook): every tab, filter, column, row action, shortcut, empty state and toast that exists today stays reachable; relocating is allowed, dropping is not.

### 10.1 Shell-wide

| Change | Detail |
|---|---|
| New shell | `AppShell` + `AppSidebar` + `TopBar` on every route except Sign in, the invite landing and `#/demo` |
| Shell banner | `AdminBanner` becomes `ShellBanner` (6.5.1) |
| Pill removed | `AskPill` and `NO_PILL` deleted; Ask via top bar, `⌘J`, palette |
| Fake loading removed | `useRouteLoad`, `RouteProgress`, `RouteHold` deleted |
| Toasts | sonner stack, bottom-right, Undo with `⌘Z` |
| Palette | `CommandPalette` replaces `GlobalSearch` |
| Titles | `routes.ts` drives breadcrumbs and `document.title` |

### 10.2 Home, Inbox (sheet and page)

| Screen | Changes |
|---|---|
| Home `#/home` | Dashboard archetype. Greeting as `text-display` page title ("Good morning, Ben", no full stop), date as meta. Composer becomes a 48px `AskBar` (grows to 120 on focus), placeholder "Ask Raya or type / for a command". Starter pills and the disclaimer removed. Main: "Needs you" `ListCard` rows with labelled counts as `StatusBadge` ("3 to approve") replacing bare numbers; "Today" merged meetings and tasks, max 8 rows then "Show all 12", priority badge only for Urgent and High, meetings lead with a mono time. Rail 320 at >= 1280: Next meeting card (Record switch, primary "Prep brief" when within 2 hours) and Agents at work (5 rows). 20vh padding (`styles.css:1835`) gone. Keys `/`, `J/K`, `X` toggles task done with Undo. New accounts: the `FirstRunCard` and the Getting started pill under the composer (10.7); day 2 puts the brief row first and the approvals row second. Needs you rows open the Inbox scoped (never `/review`). "Needs you" empty and cleared states per 8.6 |
| Inbox sheet | 480 sheet, semantic tokens only (drop `--gray-*`, `--white` in `crm.css:303-309`), header 56 without the sentence, tabs "Needs you 13" / "Updates 2", borderless groups per record with "Approve 3" ghost, `ApprovalItem` rows about 64px (field, old to new pill, 1-line quote, source with mono time, 28px Reject and Approve icon buttons), sticky footer "Decisions" (opens `/inbox/decided`) + primary "Approve all 10" (confirm when it includes sends or over 10). Scoped opens (`scope=deal`, `~batch:<agentId>`) show a scope chip in the header with "Show all". Records and agent batches open as level 2 (6.10.1). Header "Open full page" goes to `/inbox`. Held emails: Approve disabled with the reason. Keys J/K, A, R, E, Enter expand, `⌘Enter` approve all. Focus trapped and restored. Estimated 900px for 13 decisions instead of 1,700 |
| Inbox page `#/inbox` (replaces Review) | List archetype over the same `ApprovalGroup`/`ApprovalItem`, tabs Needs you, Updates, Decided; today's Review sections become groups inside Needs you; `#/review` redirects here |
| Decided tab `#/inbox/decided` (was Decisions `#/activity`) | List with filter chips for `?f=` and per-row Undo; `#/activity` redirects here |

### 10.3 Agents and automations

| Screen | Changes |
|---|---|
| Agents tab `#/agents` | PageHeader "Agents" + primary "New job" menu (`N`) + More. PageTabs Agents, Jobs, Activity, Skills, Library with counts (Library and Skills become siblings; the nested segmented row at `Agents.jsx:103` goes). Fixed-column grid (1/2/3 by container) of 168px `AgentCard` (32px `AgentAvatar`, name, role, `StatusBadge` word, 2-line latest result, pinned footer action as outline sm or "Last run" mono meta) ending in an `AddTile`. Recent activity rail 320 at >= 1280. No toolbar until more than 8 agents. The dark Approve pill becomes the card's outline action |
| Jobs `#/agents/jobs` | One toolbar: search, status `ToggleGroup` (Needs me, Running, Paused, Drafts, All), Filters popover for Kind and Owner; chips for applied ones. "2 rows" caption and its More removed. `DataTable`: Job (avatar + name + agent), State (`StatusBadge` with word, replacing the dot-only column at `Agents.jsx:508`), Trigger, Owner, Runs (mono right), Created, More. Bulk Pause, Resume, Delete. `DemoEntry` card moves into the New job menu |
| Activity `#/agents/activity` | Route id `activity`, `runs` alias kept. Toolbar: search, Agent select with counts, date range (default 7 days). Table grouped by day with sticky day rows: time (mono), agent + job, result (1 line), credits (mono right). Plain `EmptyState`. Seed data must give agents runs so this agrees with Home (data owner) |
| Skills `#/agents/skills` | Toolbar: search, Source facet, "Used this week" toggle, grid or table. Header primary switches to "New skill" on this tab. Explanatory sentence removed. Skill card: title, 2-line description, "Used 2 this week" mono meta, Run ghost on hover and focus; "From Raya" removed, "Yours" badge for user-made |
| Library `#/agents/library` | Catalog Collection: one search with goal scope in the toolbar (no 64px gap), sections Recommended (merges "From how you work"), Lead agents, Specialists, Browse by goal (chips with counts). One `AgentCard` catalog variant (Add or "On your team"). Self-link "Find an agent" removed. `TemplateModal` becomes a 560 sheet (`?peek=template:`) whose close goes back, not push. Each card gets a direct "Hire" on hover and focus; the sheet primary reads "Hire" or "Connect and hire"; "Try on sample data" stays secondary (10 §3.4) |
| Agent conversation `#/team/:id` | Conversation archetype. Header: back, 28 avatar, name, `StatusBadge`, "3 waiting" attention badge-button, side-panel toggle, More (Settings moves here). `InlineDecisionCard`: pager "1 of 3" mono inline, confidence badge, `KeyValue` 72px labels, body clamped to 4 lines, reasoning collapsed; footer Skip ghost + More (Send test, Remove, Daily limit) left, Edit outline + primary right. When all held, primary is the fix ("Add email for Aisha") and Approve is disabled with the reason. One amber `Alert` row replaces the two warning lines. Keys A, E, S, arrows. An agent hired from the first-run offer skips the "Good to meet you" page and the rename question (rename lives in agent Settings); its thread starts with the work it already did (10 §3.4). Agent settings stay a docked in-page panel (`?panel=settings`) |
| Job settings `#/agents/a/:id/settings` | Record (light): breadcrumb Agents › agent › job, header 48 avatar, `StatusBadge`, primary "Run now", More (Pause, Show on Home, Delete). Tabs Overview, Steps, Runs (count), Settings. `KpiStrip` (max 4, one bordered row). Missing id: `EmptyState` "Back to Jobs" |
| New job `#/agents/new` | Focus archetype; logic unchanged |
| Automations `#/automations` | Header meta "6 running, 2 drafts, 4 changes to review", primary "New automation" menu (Describe it, Start blank, From a template), More (Pause all). Tabs Automations 9, Templates 10, Signals. Toolbar: search, status chips, Trigger filter. Cards become a `DataTable`: Name (trigger icon tile + name), Trigger, State, Last run (relative, absolute in tooltip), Runs 30d, Credits 30d (mono right), Owner, state action column (Review, Finish setup, Resume) as outline sm. Pause-all banner becomes an `Alert` with "Resume all" |
| Templates `#/automations/templates` | Catalog Collection; template groups become a `ToggleGroup` facet; card footer "4 steps, about 7 cr a run" + Use or "In use" |
| New automation | Dialog 720 over the list: textarea, live "Starts: ..." line, idea chips (max 6), drafted steps replace ideas, footer cost + Start over + primary "Open draft", Start blank as ghost left. 1400ms fake delay removed. "How it works" aside becomes the Steps tab empty state |
| Automation editor `#/automations/:id` | Workspace archetype: name inline-rename, Live and Draft badges, version select, primary per state, tabs with counts, cost as a mono badge on the tab row (fixes truncation), canvas edge to edge with `fitView({ padding: 48 })`, 360 inspector, read-only `Alert`, "Add a goal" as a dashed ghost node under the last step. React Flow attribution stays unless a Pro licence exists |
| Journeys, plays, runs | Record (light), tabs with count badges (no "(3)" in labels), `KpiStrip`. `JourneyList` deleted |
| Signals | List archetype as the Automations Signals tab |

### 10.4 CRM data

| Screen | Changes |
|---|---|
| Deals `#/pipeline` | List archetype. Header "Deals 12", "Review 9" (merges "N suggestions" and the found-in-email banner; opens the Inbox sheet scoped to deals, `?inbox=needs&scope=deal`, with Updates and Found in email groups, 6.10.1; the count badge is A7), primary "New deal", More (Import, Export CSV, Sales cycle, Intake form, Object settings). Toolbar: `ViewTabs` with counts + `[+]` left; Search, Filter, Sort, Display, Table/Board right. Fix "Save view" on load (`Crm.jsx:96,117`: apply the route default layout to the saved view, not a draft; seeds drop `layout` at `crmViews.js:70-72`). Live filters with editable chips, `FilterTree` migration. Bulk bar floats. Banner left-edge bug disappears with the banner |
| Deals board | dnd-kit `Board`: columns 288 (264 at <= 1600), full height, `--muted` background radius 12, sticky column header (tone dot, name, mono count and compact sum, More), closed stages collapsed to 44px strips. Card: deal name (company prefix dropped when repeated), logo + company, amount mono, close date, owner avatar; no label/value rows. Keyboard move `M`; click, Enter or Space opens the peek and `⌘Enter` the page (6.10.1); announcements. Empty column shows a ghost "+ New deal" on hover |
| Deals table and every record table | `DataTable`: row dividers only, no gridlines, no type icons, no row numbers (Display toggle), header 36 sentence case, rows 40 default, numbers mono right, `OptionBadge` for stages, empty cells blank, one 6px `--ai-solid` suggestion dot (A1), provenance only on hover or focus, one date formatter, sticky header and pinned select + name, column menu, resize persisted per view, `+ New deal` ghost row. Fixes `RecordTable.jsx:154` hard-coded href via `recordPath(object, id)` |
| Deal record `#/crm/deals/:id` | Record archetype: top bar pager, header with company logo, title-lg, meta line, key strip (Stage, Amount, Close date, Next step, Owner), tabs sentence case with counts (8 tabs overflow into More), Overview order Raya's read, Suggested updates (only when > 0), Roles, Risks, Related. Activity leaves Overview for the rail. Details tab in the rail replaces the Properties aside; per-property "Raya suggests" captions and permanent clock icons removed (legend once, history on hover). Header gains "Email" (compose sheet, `?peek=compose`). Dead ends fixed (07 D1 to D3): Emails tab threads open a 720 sheet with Reply as level 2; Roles names open a person sheet; Files open a 720 preview; company, meetings and people links open sheets over the page, never a module switch. Field values follow the four AI states (8.5). No horizontal overflow at 390 |
| Companies `#/accounts` | List archetype titled "Companies" (People, Leads, Meetings tabs leave for their own sidebar rows; `?tab=` links redirect). Board and Form removed from the people layout switch |
| Company, person, lead records | Same `RecordLayout`; `RecordHero` 4-number strip becomes the key strip (Company: Open pipeline, People, Last touch, Health, Tier, ICP fit; Person: Company, Title, Stance, Last contacted); left `ProfileSide` column moves into the rail Details |
| People, Leads, custom objects | List archetype each, own sidebar row, same toolbar |
| Events `#/events` | List archetype with views Upcoming, Past, All in one table (Event, Date, City, Cost, Invited, Booth leads, Followed up, Pipeline, Next step as a text button in the actions column). Description removed. Totals via the totals row. Attendance under More |
| Event `#/events/:id` | Record archetype; custom tabs become record tabs; key strip Date, City, Cost, Invited, Booth leads |
| Meetings, meeting page | List and Record; reachable from Home, company records and the palette |
| Tasks `#/tasks` | List archetype full width: views My open, Overdue, This week, Done; grouped by due bucket with sticky group rows; columns Done, Task, Related, Owner, Due; "+ New task" ghost row. The 880px centred column goes |
| Import `#/import?object=` | Focus page (6.10.1) from the list's More: object select in the header, stepper Source, Map, Dry run, Import, step in `?step=`, sticky Back / Next (`⌘Enter`), 900ms fake delay removed. The session is a Draft (file and mapping in IndexedDB 7 days) with a "Resume import of deals.csv. 8 of 12 columns mapped." card (9.6). Back returns to the list |
| Pipeline review, Sales cycle, Customers | Dashboard / List archetypes on the same frame |

### 10.5 Knowledge, artifacts, connectors, threads

| Screen | Changes |
|---|---|
| Knowledge `#/knowledge` | Header "Knowledge" (no lead sentence), tabs Facts "3 of 5", Files n, Sources n; toolbar search on every tab replaces the bottom "Search your knowledge" block. Facts: one bordered list of 5 rows (label, Added or Missing badge, 2-line preview, Edit ghost), edit expands in place with `⌘Enter` / `Esc`. Files: `FileRow` list by default, drop zone on drag, remove via row menu with Undo. Sources: read-only freshness table whose actions open the `ConnectorSheet` directly (no `/agents/connectors` hop). Delete `KnowledgeDocs.jsx`, dead `Vault.jsx:45` branches, `knowledge.css:1-9`, 96px pill padding |
| Artifacts `#/artifacts` | Collection (preview): primary "New artifact" menu, tabs All, Created by me, Shared with me, toolbar search, Type, Sort, grid or list. `ArtifactPoster` from data (first 3 KPIs at readable size), zero iframes. Meta shows real type, access and updated time. "Made by Raya" (`Files.jsx`) merges in with redirects; one share model |
| Artifact `#/artifacts/:id` | Workspace archetype: H1 at real size, meta line, Share primary, Refresh icon, More (Copy link, Download, Details, Delete last); body max 1200; Details in a 480 sheet with "Replay" under a Technical disclosure |
| Connectors `#/connectors` | Header "Connectors" only (second hero "Connect your apps" removed), one `Alert` for expired apps, tabs All apps 35, Connected 5, Needs you 1; toolbar search + Category select (replaces "All goals"); Recommended group (max 4) then 11 categories with sticky headers; `EntityCard` 176px everywhere (`ConnectedRow` deleted); `AppDetail` modal and `AppDrawer` merge into `ConnectorSheet` 480 (`?peek=app:`); connect and reconnect open the `ConnectDialog` 560 (`?connect=`) with the read, write and never rows of 10 §3.3 and the sync result closing itself into the user's next step |
| Threads `#/chats` | List archetype: primary "New thread", tabs Active, Loops, Archived with counts including 0 (fix `ui.jsx:241`), search, 56px rows with J/K, Enter, `.`; empty state top-aligned; "⋮" glyph removed from copy |
| Chat, team threads | Conversation archetype |

### 10.6 Settings, onboarding, auth

| Screen | Changes |
|---|---|
| Settings frame | Sidebar settings mode from `settings-nav.config.ts` (Workspace, Approvals and safety, CRM, Billing, Your account); in-page section tabs (`Settings.jsx:72-73`) and `set-top` removed; one back ("Back to app" in the sidebar header); H1 once; centred 960 column; `SettingsSection` heading outside the card; label-left rows; SaveBar for text, autosave + Undo for discrete controls; no disabled Save at rest; tabs survive only inside one object (Data model > object: Fields, Stages, Change log) |
| General `workspace` | SetupSteps and the Needs you strip removed (Get started and Connectors own them). Sections Workspace (picture, Name, Billing email, User ID copy row), Currency and regions |
| Members `team` | Primary "Invite" (`N`); Members table, Pending invites, Invite links. Team chat block moves out (open question 3 confirms Threads) |
| Profile | Profile, Appearance (theme segmented, density, motion), Sign-in methods; Delete account link to Data and privacy. No leading icons in inputs |
| Notifications, Writing style, Data and privacy | Same content on the row anatomy; Delete account last as the danger section |
| Memory | List inside the column: search, Kind and From facets, 56px rows with source logo + "From Salesforce", Confirmed or Not confirmed badge with a word, mono date; actions on hover, focus and `.` |
| Data model | PageHeader actions New object (primary), Build from a description; Objects table; Change log section with an `EmptyState` line |
| Plan, Credits and usage | 4 plan cards in the column (no per-feature info icons, explanations in the compare table); 3 stat tiles, usage table, payment history; "Add credits" primary |
| Admin pages | Same section and row anatomy; tables via `DataTable`; Pause writes as one danger section |
| Support | Help sheet from the user menu; route redirects to open it |
| Phone settings | `#/settings` index list of groups and rows replaces the Select picker (`Settings.jsx:82`) |
| Get started `#/get-started` | Focus archetype 720: "Set up Raya" + "2 of 5 done", one 4px bar, the same 5 items as the Home pill (10.7), next item expands in its row (Up next card removed), blocked items keep their reason. The 10-step list is replaced (ruling 4) |
| Build `#/build`, Welcome | Build: Focus archetype, reached from the first-run card's "Nowhere yet" and Settings > CRM setup > "Build from a description", no longer Home for everyone (open question 11). Welcome: deleted, `#/welcome` redirects to Home. Fake 450/1200ms timers removed |
| Sign in `#/signin`, invite | 400 card, logo mark above the 24/32 H1, Google primary full width 40px, trust line "Nothing sends or writes without your approval."; copy from 10 §7.1 and §7.2; no time claims; "This browser has your account" only when a saved account exists; the invite landing names the workspace and signs in directly (no sign-out Accept step); prototype controls in the dev-only bottom-left menu |
| Design system `#/ds` | New: every primitive and pattern, both themes, both densities; replaces `#/tokens` |

### 10.7 Onboarding and first run (from 10)

Today three different first runs exist, none as designed: the sign-up route guard skips Welcome (10 P1), an invited Member is asked to build the CRM as an Admin (P2), an empty account shows fabricated finds and unlabelled seed companies (P3), and up to 6 progress indicators disagree (P8). Full problem list with screenshots: `audit/10-onboarding-first-run.md` §1; all copy, exact: §7.

**Activation model.** Aha for a revenue leader: approving a change to a deal in their own CRM with the buyer's words or the activity gap shown beside it (it proves Raya read the pipeline correctly, explains itself, and changed nothing until approved). **Activation = the first approval on real data (not sample) within 24 hours of sign-up** (`first_approval`, derived from `APPROVAL_EVENTS`), replacing `first_win` as the headline metric. Ruling 4 adopts it; it is listed as needing the user's confirmation (open question 10), together with the engineering prerequisite that "Check my deals" can draft approvable next-step and close-date updates from CRM activity without an email source. Time-to-value targets (sign-up to first AI work p50 under 2 minutes; to first approval p50 under 10 minutes on the CRM path, under 5 on the public-data path) are hypotheses for the interviews and never appear as UI copy; every time claim is removed from the UI until a p50 from real sessions exists.

**Target flow** (CRM path, 5 actions): Start free (Continue with Google) › pick where deals live on the Home card (HubSpot) › Allow access in the consent dialog (sync runs; the dialog closes itself into the result) › "Check my deals" (the primary on the sync result) › Approve the first update, its evidence inside the card. Fallback (public data, no connection): Start free › "Try sample deals" or "Research Acme Corp" › Run › Approve and send › Allow email access just in time, then the Sending window.

- **One first-run surface, on Home:** the Welcome chat, the Build gate, "What do you use today?" and "Start by connecting your tools" collapse into one inline `FirstRunCard` with one question, "Where do your deals live?" (Salesforce, HubSpot, Another CRM, A spreadsheet, Nowhere yet; keys 1 to 5), plus "Try sample deals" and "Skip for now". It is the only question asked before value, because it is the only answer that changes the product (overlay on a CRM, or Raya as the CRM). "A spreadsheet" opens the Deals Import page; "Nowhere yet" opens the Build chat at `#/build`.
- **Infer, then skip:** name and workspace from the identity (workspace named from the email domain, personal domains fall back to "Ben's workspace"); role inferred and asked once after the first win only if still unknown; size, industry, seats and sales motion only inside the Build chat; goals are the first task picked; the brief delivery channel at the foot of the first brief.
- **Connect just in time:** email, calendar and every other app are asked for when an action needs them, by a `ConnectDialog` that names the action it serves ("Connect your email to send this from your address."). The CRM is offered at the first-run card because the aha needs deals, and it stays skippable. The consent dialog shows "Raya can read", "Raya can write" (off until write-back is on) and "Raya never" rows; it never claims job counts.
- **First hire is the second step of the first task:** after the first approval Raya asks "Want me to check your deals every morning?" (A: "Yes, every morning at 8:00", B: "Not now"); A hires the owning agent with that job in one action, with Undo.
- **Celebrate in place, once:** the card commits (Undo 8s, or the Sending window for email), its status mark morphs to a check after 300ms (the one animation; instant under reduced motion), Raya posts "Done. That's your first approved update.", the checklist ticks and screen readers hear "Approved. 2 of 5 done." No modal, confetti, sound, streak or second toast. The invite line waits for the next Home visit.

**Checklist (ruling 4: replaces the 10-step list of the old 10.6).** One `guideOf` with 5 items, read by the Home pill, `#/get-started`, the user-menu "Set up Raya 2 / 5" row and nothing else (the Settings `SetupSteps` section and the brief's "Your first brief" list are removed):

| # | Item | Done when | Action when open | Blocked |
|---|---|---|---|---|
| 1 | Connect your deals | A CRM connected, a deals import done, or a Build finished | Connect | "Waiting on Taylor. Asked 2 h ago." with Remind |
| 2 | Approve your first update | First non-sample approval | Check my deals | never: sample and public-data tasks are always available |
| 3 | Give an agent a job | First agent with a schedule | Pick a job | |
| 4 | Bring your team | An invite link made or an admin request sent | Invite | |
| 5 | Read your first brief | `brief_opened` | Set brief time | "Your first brief comes after your first approval." |

No endowed fake step: 0 of 5 is honest. Only the next open item carries a secondary button; done items show a 1-line result. "Hide" stores `gettingStartedHidden` on the account (not the browser); the pill also hides 14 days after sign-up or when all 5 are done; Help > "Show getting started" brings it back. On phones the pill sits under the greeting, above the fold. An invited Member gets 3 items (Connect your email, Approve your first update, Read your first brief).

**Sample data rules:** never silent (a new account shows no seed record as its own; Companies, People and Deals are empty with first-run copy unless sample was chosen); opt-in per object set; every page showing sample records carries a 36px `StateBanner` "Sample deals. Not your pipeline." with "Use my CRM" and "Clear sample" (info tone, never the AI hue); every sample row shows a "Sample" chip and opens read-only; Approve on sample reads "Approve sample", changes only sample data and never counts toward activation; when the real source connects, sample records leave in the same commit with one toast "Sample deals removed. 7 deals from HubSpot." (no Undo); the 11 research seed companies appear only in that job's picker, labelled "Sample companies"; "Raya found N possible deals in email" shows only with email connected and real counts.

**Day 2:** Home puts "Your morning brief" first (with its counts and "Open brief") and "2 updates wait for you" second; nothing else new. The first brief's H1 is "Your first brief" with meta "Since yesterday, 6:40 PM"; sections that need an unconnected app collapse to one line each at the bottom ("Meetings today needs your calendar." Connect); a quiet day still says something true ("No deals moved since yesterday. 7 open, none going quiet."); the reach question "Where should Raya send this each morning?" (Slack, Email, Only here) appears once at its foot. With no CRM on day 1, day 2 shows overnight email work or the compact first-run line "Connect your deals to get a morning brief."

**Help only on signal:** no tours, coach-mark sequences or card decks. Tips are pull only (after a signal: a third sidebar trip to the same page suggests `⌘K`, a second skip of a similar update suggests Edit, a fast first approval suggests Undo), one popover line of at most 80 characters with at most one action and an X; none in the first 60 seconds of a session or while a dialog, sheet or the checklist is open; at most 1 a day and 3 a week; each tip at most twice, 7 days apart, never again after X or after its action is used; memory on the account; a "Show tips" switch in Notifications settings; a tip used under 10% after 200 shows is removed. What's new lives in Help as a 480 sheet, never badges a brand-new account (seen time starts at sign-up) and shows its avatar dot only after the first approval. Navigation stays stable: the sidebar never changes as features unlock (6.2.1 rule 2).

**Edge cases** (10 §5): skip everything (composer, 4 chips including "Research a company", the pill; the next ask comes from an action); abandon mid-setup (autosaved per step with `?step=`; at most one resume line on Home, the most recent: "Finish connecting HubSpot." Continue); consent cancelled, denied, provider error, Google admin approval needed and expired token (each says "Nothing was shared." where true and offers sample deals at equal weight; copy in 10 §5.3); non-admin picks Salesforce ("Your admin connects Salesforce for the whole team." with "Ask your admin", which creates a real request in the admin's Inbox); invited Member joining an existing workspace (no first-run card, no Build; "Taylor added you to Acme on Raya.", chips Check my deals, Draft my follow-ups, Meet the agents, CRM row "Connected by your admin"); mobile (card as 5 full-width 48px rows, consent as a bottom sheet, OAuth in the same tab, Build and import open with "Easier on a computer. Your place is saved."); website `next` wins over the card for the first screen; two tabs during onboarding use the 9.6 broadcast.

**Measurement:** the funnel `signin_viewed` › `signup_completed` › `first_run_shown` › `deals_source_picked` (or `sample_used`, skipped) › `connect_success` › `job_output_shown` › `first_approval` (activated, 24 h) › `agent_created` › `brief_opened` on day 1 or later (habit) › `invite_created` › `invite_accepted` (team), split by source and by seat. Every event carries `stage`, `day_index` and `seat`. Event list with new versus existing names: 10 §6.1.

**Parity floor:** every capability of today's first run stays reachable (10 §1.4): the Build chat behind "Nowhere yet" and in Settings; Welcome answers inferred or asked later; the seat switch and "Simulate" controls in the dev-only prototype menu; `#/get-started` with blocked reasons; Hide and Show getting started.

---

## 11. Multi-agent execution flow (BUILD phase)

### 11.1 Roles and ownership

Ownership is by file glob. An agent writes only inside its globs; anything else is a request to the owner (11.3).

| Agent | Owns (writes) | Inputs | Outputs |
|---|---|---|---|
| **Lead (orchestrator)** | `docs/frontend-foundation/PLAN.md`, `docs/frontend-foundation/build/decisions.md`, `build/board.md` | This plan, critic and QA reports | Phase kick-offs, task assignment, conflict rulings, merge approvals |
| **Foundations** | `src/tokens/**`, `src/app/styles/**`, `public/fonts/**`, `scripts/build-font-fallbacks.mjs`, lint and Tailwind config, `package.json` deps | Section 4, 05 §4, `color/` | Layered legacy CSS, tokens (AI token names and `--sheet-peek` included; colour values swapped in from `color/PALETTE.md` when it lands), fonts, Tailwind bridge, lint rules, `color-scheme`, ported `tests/tokens.test.mjs` with WCAG and APCA pairs |
| **Icons** | `src/components/icons/**`, `assets/iconsax/**`, `scripts/build-icons.mjs` | Section 5, 05 §4.13, Iconsax MCP | Manifest (adds `ai-mark`, 8.5), exported SVGs, registry, `Icon`, glyph-check log |
| **Primitives** | `src/components/ui/**`, `src/features/ds/**` (`#/ds`) | Section 8.1 | Restyled shadcn primitives, `#/ds` page, `tests/ds.test.mjs` |
| **Patterns** | `src/components/patterns/**` (including `patterns/ai/`) | Sections 8.2, 8.5, 8.6, page agents' requests | Composites with `#/ds` stories, unit tests; the AI components `AiValue`, `AiFrame`, `AiSuggestion`, `AiWorking`, `ChangeRow` (plus `AiSourceCard`, `AiBadge`, `AiColumn` cells); `EmptyState` in every kind and size, the `Skeleton` variants per archetype, `StateBanner`, `SaveStatus`, `RestoredStrip`, `PeekSheet`, `ComposeSheet`, `RunSheet` frames |
| **Shell** | `src/layouts/shell/**`, `src/layouts/overlays/**`, `src/app/nav/**`, `src/app/router/**`, `src/app/App.tsx` | Section 6 (6.10), 01, 07 | AppShell, sidebar, top bar, palette, nav with tests, `features/inbox` sheet frame; **navigation and router**: TanStack Router (hash step 1), `routes.ts`, flattened `redirects.ts` with its 5 tests, `surfaces.ts` and `openObject`, overlay params and history rules, `back()`, `ListContext` pager, scroll restoration, `RouterBlocker` mount, sidebar active state; mounts `GuardDialog` |
| **Interaction** | `src/lib/keyboard/**`, `src/lib/a11y/**`, `src/lib/feedback/**`, `src/lib/unsaved/**`, `src/lib/persist/**`, `src/lib/search/**`, `src/tokens/motion.css` (co-owned with Foundations), guard tests | Sections 9 (9.6, 9.7), 06, 08 §2 to §6 | Keymap, provider, roving lists, announce, toast helpers, `motion-tokens.test.mjs`, `keymap.test.mjs`, fake-latency removal PRs; **persistence**: namespaced keys and migration, recovery copies, debounced store writer with the `BroadcastChannel` two-tab fix and quota handling, IndexedDB import session; **unsaved-changes registry** and `GuardDialog`; **undo stack** and the Sending window; **search** index, ranking, prefixes and scopes for the palette and the `/` contract |
| **Archetypes** | `src/layouts/archetypes/**` | Section 7 | Eight scaffolds with slots, each shown on `#/ds` with dummy content |
| **Page agent: List** | `src/features/{deals,companies,people,events,tasks,records,import}/**` | 7.C, 7.D, 10.4, 6.10, 03, 07 | Deals, Companies, People, Leads, Events, Tasks, Meetings, records, the Import page, peek contents per object |
| **Page agent: Agents and automations** | `src/features/{agents,automations}/**` | 10.3, 02 | Agents tabs, conversation, job settings, automations, editor |
| **Page agent: Collections** | `src/features/{knowledge,artifacts,connectors}/**` | 7.B, 10.5, 04 | Knowledge, Artifacts, Connectors |
| **Page agent: Home and conversation** | `src/features/{home,inbox,chat}/**` (inbox body) | 7.A, 7.E, 10.2, 8.5, `chat/` | Home (with the first-run slot), Inbox body and the `/inbox` page with its Decided tab, Threads, chat on the 7.E base |
| **Page agent: Settings and focus** | `src/features/{settings,onboarding,auth}/**` | 7.G, 7.H, 10.6, 10.7, 04, 10 | Settings pages, Get started, Build, Sign in, invite landing; **onboarding**: `FirstRunCard` (mounted in Home's slot), the 5-item checklist (`guideOf`, pill, panel, `#/get-started`), `ConnectDialog` consent copy, sample-data band and swap, first-approval moment and hire offer copy, Member first run, day 2 brief changes, tips framework, What's new seen state, activation events |
| **QA / visual regression** | `tests/**` (new suites and selector migration), `docs/frontend-foundation/shots/after-*`, `build/qa/*.md` | `tests/run.mjs`, this plan | Screenshots, overflow and frame tests, axe runs, PASS/FAIL report per PR |
| **Parity reviewer** | `build/parity/<screen>.md` | Legacy page file, new page | Godbook parity checklist: every tab, filter, column, row action (condition and order), shortcut, toast text, empty state kept or relocated |
| **Design critic** | `build/critique/<screen>-<n>.md` | Screenshots, principles (section 2), Tesseract `qa-rubric.md` sections 1 to 5, godbook `design-judgement.md`, copy caps | Findings with severity S1 (blocks), S2 (unpremium), S3 (polish), each with file:line and the principle broken |

### 11.1.1 Personas, scenarios and the screen spec (critic addition, godbook `applying-to-a-new-module.md` §2 to §4)

The godbook's definition of done needs personas and walked scenarios; no audit wrote them for Raya. Personas decide hierarchy, defaults and what is one key away; they never justify dropping a feature.

| Persona | Goal | Device and pace | Must be one click or key away |
|---|---|---|---|
| Account executive (primary) | Move deals, prep meetings, approve what agents drafted | Laptop 1366 to 1440, many short sessions between calls | Inbox approve (A/R), deal stage move, Prep brief, Ask about this record (`⌘J`) |
| SDR | Run outbound jobs, fix held emails, work Tasks | 1440 desktop, long keyboard sessions | Jobs list, `InlineDecisionCard` fix-first primary, J/K through Tasks |
| Sales leader | Pipeline health, forecast, team activity | 1440 or iPad landscape, weekly reviews | Deals board with sums, Pipeline review, saved views |
| RevOps admin | Data model, connectors, automations, approvals policy | 1440+ desktop, occasional deep sessions | Settings sidebar mode, Data model, Automation editor, Connectors "Needs you" |

Scenarios every UX walk covers on the preview (persona, start, steps, expected):
1. AE Monday 9:00: Home, open "Needs you", approve 3 changes with A, undo one with `⌘Z`; Inbox count drops in the sidebar in the same frame.
2. AE before a call: `G D`, `/` "acme", Enter, `]` opens the rail, `⌘J` asks about the deal; nothing floats over the record.
3. SDR held emails: Agents > Jobs, open the job, the decision card's primary is the fix ("Add email for Aisha"), Approve is disabled with the reason.
4. Leader review on iPad 1180x820: Deals board, collapse closed stages, Shift F builds "Owner is Ana or Amount > 100,000", Save view, the view tab shows the count.
5. RevOps: Settings > Data model, add a custom object with `inSidebar`, it appears under Records (or in More past 6 rows) without a reload; `G` keys unchanged.
6. Phone 390: menu opens the same sidebar as a left sheet, Inbox bell shows the count, a deal opens with tabs after Overview, nothing scrolls sideways.
7. Short laptop 1366x768: Deals table with chips shows at least 10 rows (first row <= 236 + 8); sidebar middle scrolls and the active row is visible.
8. Keyboard only: Tab from the skip link to the first row, `?` lists every key, Esc closes one layer at a time, focus returns to the opener every time.
9. AE in Deals (07's core case): filter the board, click a card (peek, board still usable), J twice, Email (level 2 compose), browser back to level 1, browser back to the board with filters, scroll and the card focused; then `⌘Enter` to the page and the back chevron returns to the same board state.
10. New CRO on HubSpot at 9:50 (10 §2.1): Start free, pick HubSpot, Allow access, Check my deals, Approve; the pill reads 2 of 5, no toast covers the Undo, nothing claims a time; refresh mid-consent resumes with "Finish connecting HubSpot."
11. Two tabs: edit a job brief in tab A, approve in tab B; neither loses work, and tab A shows the reload strip (9.6).

Before a page agent builds a screen it writes `build/specs/<screen>.md` (godbook template, trimmed): A parity list from the legacy file (tabs, filters, columns, row actions with condition and order, header actions, dialogs, toasts with exact text, empty states, keys), B persona and the scenarios above that touch the screen, C archetype and band list with heights from 4.4.1, D states (first load, empty, filtered empty, error, long names, 0 and 1000 rows), E open questions. The Lead approves the spec before code.

### 11.2 Reuse, not fork

- Page agents compose only `components/ui`, `components/patterns`, `layouts/archetypes` and their own feature folder. ESLint `no-restricted-imports` blocks `features/a` importing `features/b` (except via `index.ts`), any new import of `components/ui.jsx`, `pages/*`, legacy `components/*.jsx`, `lucide-react`.
- `tests/component-reuse.test.mjs` is extended: a JSX element whose class list matches a pattern's anatomy (`page-header`, `status-badge`, `toolbar`, `collection-card`, `empty-state`) outside `components/patterns` fails; `.btn` strings in `src/features/**` fail; a second detail container for one object fails.
- Legacy domain logic (`crm.js`, `crmViews.js`, `store.jsx`, `ia.js`, `outbound.js`) is imported, never copied. Godbook rule applies: behaviour moves verbatim into `use<X>Controller` hooks with JSDoc naming the legacy line range; only the view is rewritten.
- Component-level fixes: when the critic flags a pattern-level defect on one screen, the fix lands in the pattern, and QA re-captures every screen that uses it.
- Tests that encode an intentionally changed behaviour (at least 14 suites reference old IA, `PageHead`/`page-hero`, uppercase tabs, the Ask pill, `raya_side_mini` or `#05A64D`: a11y, agents-happy, artifact-pages, artifacts, artifacts-dash, artifacts-uat, build, flows-records, flows-work, principles, record-profile, record-sweep, system, tabs-jump) are updated in the same PR as the change, each edited assertion carrying `// PLAN §<section>`, and the change logged in `build/decisions.md`. A test is never deleted or skipped to get green; while a page flag is off, the old assertion still runs against the legacy page.

### 11.3 Component requests

A page agent that needs a missing or changed shared component writes a row in `build/requests.md` (`id`, requester, component, the screen and evidence, proposed API). The owning agent (Patterns, Primitives or Archetypes) builds it, adds it to `#/ds`, and marks it done. The page agent may stub locally only inside its feature folder with a `// REQUEST: <id>` marker, which `tests/component-reuse.test.mjs` flags until removed. The Lead rules on contested APIs within one cycle and records it in `build/decisions.md`.

### 11.4 Refine loop (per PR)

```
build (owner agent)
  -> QA: npm run build; tests/run.mjs (affected suites + frame, overflow, a11y, keymap, motion);
         screenshots light + dark at 1440x900, 1366x768, 1280x800, 1180x820 (iPad landscape), 1024x768, 768x1024, 390x844
         (puppeteer setViewport; 1366x768 is the short-height check for the band budget and sidebar scroll),
         plus states: empty, filtered empty, loading (forced), error, sheet open, palette open, sidebar rail
  -> Parity reviewer: checklist PASS or a list of dropped items
  -> Design critic: findings S1/S2/S3 against section 2 and qa-rubric
  -> owner fixes at component level, re-runs
  -> repeat until "dry": zero S1 and zero S2 on two consecutive critic passes, parity PASS, QA PASS
  -> max 4 loops; then the Lead decides (accept with logged S2, or re-scope)
```

Screens are captured from `vite preview` builds, never the shared dev browser. `PUPPETEER_CORE` must be set (`tests/lib.mjs:3` defaults to another user's path). Capture script: `tests/grid-shots.mjs` extended to the seven widths above and both themes, writing `docs/frontend-foundation/shots/after-<route>-<width>-<theme>.png`.

### 11.5 Branches, worktrees, merge order

- Each agent works in its own git worktree on a branch `fdn/<phase>-<agent>` cut from `Shyam_Design`; each runs `vite preview` on its own port (4176 upward). Nothing is pushed anywhere without the user's go-ahead; merges into `Shyam_Design` are local.
- Merge order inside a phase: Foundations, then Icons, then Primitives, then Interaction, then Patterns, then Archetypes, then Shell, then page agents in the wave order of section 12. A later agent rebases on the merged result before its QA run.
- Flags keep the app running: `flags.shell` and `flags.pages.<id>` (`?ui=shell,deals` or `localStorage.raya_ui`). A page merges flag-off by default and is flipped on only after its loop is dry.

### 11.6 Verification gates

| Gate | When | Pass condition |
|---|---|---|
| G0 Zero diff | End of Phase 0 | `tests/colour-snapshot.mjs` and `tests/layout-snapshot.mjs` before/after diff empty; full `npm test` green (all suites in `tests/run.mjs`: flows, sweep, migrate, tiers, a11y, controls, system, flows-records, flows-work, flows-data, flows-footer, tabs-jump, agents-happy, focus-rings); the other 34 `tests/*.test.mjs` files outside `run.mjs` ALL (48 in total) (lines, principles, component-reuse, icon-ontology, scroll, ui-integrity, code-hygiene, tokens and the rest) run once on the untouched baseline and their PASS/FAIL list is committed as `build/qa/baseline.md`, so a pre-existing failure is never blamed on the migration and a new failure always is; `npm run density` unchanged; `tsc --noEmit` clean from here on |
| G1 Tokens | End of Phase 1 | Contrast pair test green for every tier-2 pair in both themes (WCAG 2.2: text 4.5:1, UI 3:1, ring 3:1 on `--background`, `--muted`, `--accent`, `--sidebar`, `--sidebar-accent`; APCA thresholds of 4.2), re-run when `color/` values land; lint and stylelint zero errors; truncation sweep reviewed |
| G2 Primitives | End of Phase 2 | `#/ds` axe clean in both themes and densities; every overlay: Esc closes one layer, focus returns; every icon-only control has a tooltip; critic dry on `#/ds`; the AI components, `EmptyState` kinds and `Skeleton` variants each shown in every state; `lib/unsaved`, `lib/persist` (two-tab test: two puppeteer pages on one origin) and the undo stack pass their unit tests |
| G3 Shell | End of Phase 3 | `nav.test`, `resolve-active-nav.test` (every route lights exactly one row or is listed unlit), `keymap.test` green; shell screenshots at the 7 widths of 11.4; overflow test on every route with `flags.shell` on; existing suites green with the flag on and off; router tests: the 5 redirect tests of 6.10.4, history rules of 6.10.2 (board, peek, level 2, browser back twice lands on the board with no params; page, J five times, browser back lands on the list; deep link `?peek=` then Esc leaves no fake entry), the guard blocks in-app links, browser Back and refresh while an S form is dirty; palette prefixes, scopes and the no-results rows |
| G4 Page | Every page PR | Parity PASS; critic dry; affected suites + `frame`, `overflow`, `a11y`, `motion-tokens` green with the page flag on; layout snapshot for that route reviewed; light and dark screenshots attached to the PR notes; every list and record shows its first-run, cleared, no-results and error states (8.6) and every AI value its state treatment (8.5) in the screenshots; surfaces match the `surfaces.ts` registry |
| G5 Cutover | Phase 6 | All flags on for one full test cycle; legacy deleted; full `npm test` green; palette audit and colour snapshot reviewed |

---

## 12. Phased roadmap

| Phase | Scope | Definition of done |
|---|---|---|
| **0. Plumbing and safety net** | Baseline screenshots and snapshots; React 19; TypeScript config (`allowJs`); `@tailwindcss/vite`; every CSS import from `main.jsx:5-46` and `pageStyles.js` moved into `app/styles/legacy.css` as `@import ... layer(legacy)` in today's order; `@xyflow/react/dist/style.css` in `layer(vendor)`; layer order declared; Tailwind theme + utilities without preflight; role-first selector helpers in `tests/lib.mjs` (`sel.dialog`, `sel.menu`, `sel.toast`, `sel.pageHeader`); `flags.ts` | G0: zero visual change, every suite green |
| **1. Foundations** | `src/tokens/*` with the section 4 values (provisional colour values; AI token names of 8.5 and `--sheet-peek`; `color-scheme`, L6); `@theme inline` bridge with resets; Manrope and Geist Mono self-hosted with the computed fallback; legacy `--font` and `--font-mono` re-pointed; motion tokens; lint and stylelint; Iconsax export and registry (needs the MCP or the Pro download, adds `ai-mark`). Merge-pass additions land in Phase 1 if it has not merged, else as the first Phase 2 commit; the `color/` palette lands as a value-only swap whenever it is ready | G1; font swap screenshots reviewed by the critic; icon glyph checks logged |
| **2. Primitives and `#/ds`** | Section 8.1 primitives restyled; `#/ds` page; keyboard, feedback and state layer (`keymap.ts`, provider, `announce`, `toast.undo` with 8s Undo, the undo stack and `⌘Z` for 10 minutes, `useRovingList`, `useMinDuration`); **persistence foundations** (`lib/persist`: keys and migration, recovery copies, debounced store writer with the `BroadcastChannel` two-tab fix and quota alert); **unsaved-changes registry** (`lib/unsaved`, `useGuardedClose` for overlays, `GuardDialog` with the exact copy of 9.6; router blocking waits for Phase 3); `lib/search` index; frame patterns (`PageHeader`, `PageTabs`, `Toolbar`, `StatusBadge` family, `EmptyState` all kinds and sizes, `Skeleton` variants, `StateBanner`, `SideSheet` with levels, `DialogShell`, `ConfirmDialog`, `SaveStatus`, `RestoredStrip`); **AI components** (`AiValue`, `AiFrame`, `AiSuggestion`, `AiWorking`, `ChangeRow`, `AiSourceCard`, `AiBadge`); chat base components installed and restyled (7.E); archetype scaffolds | G2; every primitive and pattern on `#/ds` in both themes and densities; P0 gaps 1, 2 (overlay part), 3, 5, 7 and 39 have their mechanism (12.2) |
| **3. Shell** | `Thread` moved out of `Shell.jsx`; **router move**: TanStack Router with hash history, legacy `route` and `go` as adapters, `routes.ts`, the flattened `redirects.ts` table with its tests (every legacy link one replace hop, no live link into a redirect), overlay params (`peek`, `inbox`, `new`, `connect`), history rules, `back()`, scroll restoration, `ListContext`, `surfaces.ts` and `openObject`; `RouterBlocker` wiring the unsaved guard to links, Back and refresh; `nav.config.ts` with tests; old sidebar reads `nav.config` first (proves the config); then `AppShell`, `AppSidebar` (expanded, rail, peek, sheet), `TopBar` with the back chevron, `CommandPalette` with prefixes and scopes, `ShortcutSheet`, `SequenceChip`, `InboxSheet` frame with scopes and level 2, `AskPanel` dock, AskPill deleted, route focus, offline and agents-paused `ShellBanner`; all behind `flags.shell`; fake route loading removed | G3; every route renders in the new shell at the 7 widths of 11.4 with legacy page bodies; P0 gaps 2 (navigation part) and 8 closed |
| **4. Pilot pages** | Agents (Collection + List tabs) and Deals (List: table, board, toolbar, filters, the click and peek model with `PeekSheet`, compose as level 2, "Review 9" opening the scoped Inbox, sample data band and empty first-run state) plus the deal record (Record, dead ends D1 to D3 fixed, AI value states). Data patterns built for real here (`DataTable`, `ViewTabs`, `FilterMenu`, `Board`, `RecordLayout`) | G4 on the three pilots; scenario 9 (11.1.1) walks clean; the Lead reviews whether patterns need changes before the waves start (one API change window); P0 gap 31 closed for Deals |
| **5. Page waves** | Wave A lists: Companies, People, Leads, custom objects, Events, Attendance, Tasks, Meetings, Jobs, Activity, Automations, Threads. Wave B records: company, person, lead, event, meeting, custom, job settings, journeys, `RunSheet`, the Import page (Draft session, `?step=`). Wave C collections: Connectors (`ConnectorSheet` and `ConnectDialog`), Artifacts (list and viewer), Knowledge. Wave D: Home (with the first-run slot), Inbox body and `/inbox` page (Decided tab replaces Decisions; Review retired), agent conversation, chat (per `chat/`), automation editor, new automation dialog, credits feedback, revert a run. Wave E: Settings (all 30 ids), onboarding (first-run card, 5-item checklist and `#/get-started`, consent copy, sample-data swap, first-approval moment and hire offer, Member first run, day 2 brief, activation events), Build, Sign in, invite landing. Waves A to C can run in parallel worktrees after their patterns are merged | G4 per page; each wave ends with a cross-screen critic pass on consistency (same header, tab, toolbar, card and table look across the wave); Wave D closes P0 gaps 4 and 6; Wave E closes P0 gaps 32 and 33 and scenario 10 walks clean with every funnel event firing once |
| **6. Cutover and delete** | All flags on for a full cycle; delete legacy CSS (79 files), `ui.jsx`, Fluent icons and `@iconify-json/fluent`, `@layer legacy`, `pageStyles.js`, `PageGuard` leftovers, `focus.css`; enable Tailwind preflight; remove flags; router step 2 (browser history, clean paths, `#/` boot shim) only if the host serves `index.html` for every path (open question 2); update `docs/design-system.md` to point at `src/tokens/README.md` | G5; bundle size and first render compared to the Phase 0 baseline (no regression); performance budgets of 12.2 row 23 met; no `!important` left in `src/` |
| **7. Polish** | Critic sweep across every screen in both themes and at the 7 widths of 11.4; Customize sidebar (6.2.1 rule 5); motion tuning against the per-component table; dark mode audit; keyboard walkthrough of every page (Tab never lost, Esc one layer); mobile pass on device emulation; empty, loading and error states for every list and record; contextual tips framework; copy audit against the caps; P2 gaps of 12.2 | Zero S1/S2 findings app-wide; axe clean on every route in default, rail, sheet-open and palette-open states; the user signs off on the after-screenshots |

### 12.1 Migration risks and their guards (critic addition)

| # | Risk | Where it bites | Guard |
|---|---|---|---|
| R1 | Cascade layers invert `!important`: an important declaration in an earlier layer beats every later layer. Legacy has 84 `!important` in 15 files (05 §3.1), all in `layer(legacy)`, so they beat any token or utility `!important`, while normal legacy rules lose to every utility | Phase 0 to 6, any element styled by both generations (legacy page inside the new shell, new primitive inside a legacy page) | New code never uses `!important` (stylelint). Before a page flag flips, grep the legacy selectors that match its DOM; any legacy `!important` that still matches is removed in that PR, not fought. G0 snapshots prove the layer move alone changes nothing |
| R2 | Preflight is off until Phase 6, so the 32 global element rules in legacy CSS (`styles.css:281-289`: `* { margin:0; padding:0 }`, `button { background:none; border:0 }`, `button:disabled { opacity:.4 }`, `svg { flex:none }`) reach new primitives wherever a utility does not set the property | Phases 2 to 5 | New roots (`AppShell`, `#/ds`, every rebuilt page root) carry `data-ui="v2"`; `app/styles/index.css` ships a scoped preflight `@layer base { :where([data-ui="v2"]) :where(*) {...} }` copied from Tailwind's preflight. Primitives are verified on `#/ds` inside a legacy page as well as alone (Tesseract `qa-rubric.md` §2, host-proof) |
| R3 | Unlayered third-party CSS beats all layered tokens: sonner injects its default stylesheet, React Flow's CSS if imported outside `layer(vendor)`, any lazy chunk that imports a `.css` directly | Toasts, automation canvas, any late import | `Toaster unstyled` with token classes; React Flow CSS only via `layer(vendor)`; ESLint rule: `.css` imports allowed only in `app/styles/index.css` |
| R4 | Two shells alive at once (`flags.shell`) double the keyboard listeners (`Shortcuts.jsx` and `KeyboardProvider`) and two toasters | Phase 3 | The flag selects one provider tree at the root; `Shortcuts.jsx` and the legacy toast are not mounted when `flags.shell` is on. `keymap.test` runs with the flag on and off |
| R5 | Font swap re-flows every legacy page at once (Manrope is wider than Plus Jakarta) | Phase 1, before pages are rebuilt | Truncation sweep (`tests/sweep.test.mjs`) plus the 1366 and 1024 captures are reviewed by the critic in G1; known truncations are logged, not patched in legacy CSS unless they hide data |
| R6 | React 19 changes Suspense sibling pre-rendering and fallback timing; the lazy routes and `PageSkeleton` hold depend on it | Phase 0 | Upgrade lands in its own commit before the CSS move; G0 snapshots compare after a settle of `document.fonts.ready` plus two animation frames; no API removals apply (no `defaultProps`, `findDOMNode`, string refs or `ReactDOM.render` in `src/`, checked) |
| R7 | Iconsax Pro licence or MCP not available when Phase 1 starts | Phase 1 to 2 | Phase 1 ships the registry against `iconsax-reactjs` names behind the same manifest; the Pro export later only swaps files; Fluent and Iconsax never share a screen, so the Fluent registry stays on legacy pages until each is rebuilt |
| R8 | Route ids change (`#/agents/runs` to `activity`, Companies tabs to rows, `#/meetings`) and break deep links, favorites stored in `localStorage`, and `raya_settings_back` | Phase 3 | Every old path is a row in `redirects.ts` with a unit test; stored favorites are migrated once on load (`raya:favorites:v1`), unknown ones dropped with a console warning only in dev |
| R9 | Merge order puts Shell after Patterns and Archetypes, but `PageHeader` publishes `{ title, primary }` to the shell (6.5) | Phases 2 and 3 | The publishing contract (`usePageChrome()` context, type in `layouts/shell/page-chrome.ts`) is defined by the Shell owner in Phase 2 as a stub before Patterns build `PageHeader` |
| R10 | Ten parallel worktrees share one `node_modules` cache and ports | Phases 4 and 5 | One `npm ci` per worktree, ports 4176 upward assigned in `build/board.md`, `vite preview` only (no dev servers), one capture run at a time per machine |
| R11 | Two routers alive during the move: the legacy `hashchange` listener (`store.jsx:1461`) and TanStack's hash history both react to one URL change, so a page can render twice or a redirect can fire twice | Phase 3 | The legacy listener is removed in the same commit that installs the router; `route` and `go` become read and write adapters over the router; one boot test asserts a single render per navigation with `flags.shell` on and off |
| R12 | Per-entity cross-tab merge needs `updatedAt` on every entity, which the prototype store does not have everywhere | Phase 2 | Ship the reload strip first (9.6), then per-entity merge entity by entity as `updatedAt` lands; the two-tab test runs in G2 from day one |
| R13 | `F6` (focus between a list and its non-modal peek) is browser-owned in some browsers and may never reach the page | Phase 4 | QA checks Chrome, Safari, Firefox and Edge; if the browser wins, the sheet follows the list in Tab order and `⌘.` (not browser-bound) is the fallback, recorded in `keymap.ts` |

### 12.2 SaaS completeness backlog (merge pass)

08 §9's 30 gaps merged with 10's findings (rows 31 to 44). P0 blocks a trustworthy v1 with real data; P1 is expected within the first months of real use; P2 is polish or scale. Every row has a phase; P0 rows are also named in the 12 table's definitions of done.

| # | Gap | Source | Pri | Phase |
|---|---|---|---|---|
| 1 | Multi-tab data safety (two tabs erase each other's work) | 08 #1, G2 | P0 | 2 (writer and reload strip), per-entity merge by 5 |
| 2 | Unsaved-changes guard and recovery copies on every exit | 08 #2 | P0 | 2 (registry, overlays), 3 (router, Back, refresh) |
| 3 | Real empty, error, offline and partial states; an error never shows as empty | 08 #3 | P0 | 2 (patterns), every G4 |
| 4 | AI audit trail with "Revert this run" | 08 #4 | P0 | 5 Wave D (`RunSheet`) |
| 5 | Explainability on every AI value (`AiSourceCard`, no value without a source) | 08 #5 | P0 | 2 (components), 4 and 5 (wired per page) |
| 6 | Credits and rate-limit feedback before and during runs | 08 #6 | P0 | 5 Wave D |
| 7 | Delayed send with one window (reducer equals toast) | 08 #7, G13 | P0 | 2 (mechanism), 5 Wave D (Inbox, chat) |
| 8 | Session expiry without data loss | 08 #8 | P0 | 3 (guard covers re-auth) |
| 9 | Roles and permission visibility (disabled controls say why) | 08 #9 | P1 | 2 (`disabledReason`), 5 Wave E |
| 10 | Undo stack and soft delete (Trash 30 days) everywhere | 08 #10 | P1 | 2 (stack), 5 Wave E (Trash page) |
| 11 | Optimistic updates with rollback | 08 #11 | P1 | 2 (`lib/feedback`), 4 |
| 12 | Bulk selection across pages ("Select all 1,240 matching") and bulk edit of any field | 08 #12 | P1 | 4 (`DataTable`) |
| 13 | Shared saved views (private or team, default per role) | 08 #13 | P1 | 5 Wave A |
| 14 | Notification preferences per event and channel, digest, quiet hours | 08 #14 | P1 | 5 Wave E |
| 15 | Inline validation (house rule H3) | 08 #15 | P1 | 2 (`Field`) |
| 16 | Keyboard-first grid editing (type to edit, Tab across, paste a column) | 08 #16 | P1 | 4 |
| 17 | Import with dedupe preview for every object; export for every list, Decided and audit | 08 #17 | P1 | 5 Wave B |
| 18 | One formatter for time zone, currency and dates | 08 #18 | P1 | 1 (`lib/format.ts`, after open question 5) |
| 19 | Stale data indicators on connector-fed data | 08 #19 | P1 | 5 Wave C |
| 20 | Global "Agents paused" banner from the kill switch | 08 #20 | P1 | 3 (`ShellBanner`) |
| 21 | Onboarding with progressive disclosure | 08 #21 | P1 | merged into rows 33, 36, 43 |
| 22 | AI feedback with a reason | 08 #22 | P1 | 5 Wave D |
| 23 | Performance budgets: Home JS at most 200 KB gzip, route chunks at most 80 KB, INP under 200ms at 4x CPU for approve, stage move, cell edit; blob under 2 MB | 08 #23 | P1 | 3 (measure), 6 (gate) |
| 24 | i18n readiness (string catalogue, ICU plurals) | 08 #24 | P2 | 7 |
| 25 | Comments and mentions on records | 08 #25 | P2 | after 7 |
| 26 | Presence and edit-conflict notice | 08 #26 | P2 | after 7 |
| 27 | Contextual help on complex settings | 08 #27 | P2 | merged into row 43 |
| 28 | Draft staleness ("Stale" after 30 days, weekly digest line) | 08 #28 | P2 | 5 Wave E |
| 29 | Data retention and export of everything | 08 #29 | P2 | 5 Wave E |
| 30 | Accessibility statement and axe in CI | 08 #30 | P2 | 6 |
| 31 | Sample data is never silent; fabricated finds removed; seed records never appear as the user's own | 10 P3, §3.9 | P0 | 4 (Deals), 5 Wave A (Companies, People) |
| 32 | An invited Member gets a Member first run, not the Admin Build chat | 10 P2, §5.5 | P0 | 5 Wave E |
| 33 | One first-run surface that sign-up actually reaches (the route guard bug), one question before value | 10 P1, P8, P9 | P0 | 5 Wave E |
| 34 | Activation funnel events and `first_approval` | 10 §6 | P1 | 5 Wave E |
| 35 | Admin requests as real objects ("Waiting on Taylor", Remind) | 10 §5.4 | P1 | 5 Wave E |
| 36 | One 5-item checklist on every surface, dismissal stored on the account | 10 P8, §3.7 | P1 | 5 Wave E |
| 37 | No unmeasured time claims; one price line | 10 P6, P7 | P1 | 5 Wave E (open question 12) |
| 38 | Prototype controls (seat switch, "Simulate", "Start as new user") only in the dev menu | 10 P18 | P1 | 3 (menu), 5 Wave E |
| 39 | A new toast never erases an older toast's Undo | 10 P5, 08 G11 | P0 | 2 (sonner stack) |
| 40 | Mobile first run with the next step above the fold | 10 P20 | P1 | 5 Waves D and E |
| 41 | Library direct hire; a first hire without the rename question | 10 P11, P12 | P1 | 4 (Agents pilot) |
| 42 | First result without internal routing lines and with one primary per draft | 10 P13, P14 | P1 | 5 Wave D |
| 43 | Help only on signal: tips with caps and account memory | 10 §4.3, 08 #21, #27 | P2 | 7 |
| 44 | What's new never badges a brand-new account | 10 P19 | P2 | 5 Wave E |

---

## 13. Open questions for the user

One deduplicated list across this plan's original 8 and the open questions in 07, 08 and 10. Dropped because the lead's rulings or this merge already answered them: 07 Q1 (click opens the peek, ruling 1), 07 Q3 (Meetings and Tasks under Home, 6.10.2), 08 Q1 (AI mark and the one static gradient, ruling 3), 10 Q3 (one checklist of 5, ruling 4), React 19 (ruling 5), Space and `X` (ruling 1). Each question has a recommended default that the build follows until the user says otherwise.

1. **Visual direction and chrome removals.** Light sidebar on the canvas tone (dark stays a one-attribute switch); a primary fill that is an accessible step of the `#05A64D` brand family (that hex itself never carries white text, 3.20:1); final colours from the `color/` pass; no floating Ask pill (top bar Ask, `⌘J`, docked panel at 1280 and up); no page description lines; "Raya can make mistakes" moves into the composer info popover. This supersedes `docs/design-system.md` (Plus Jakarta Sans, 40px margin, uppercase tabs, 12px radius everywhere, 3:1 text floor). **Default: yes to all.**
2. **Stack, router and URLs.** TypeScript for new code, Tailwind 4 alongside the legacy CSS until cutover, and TanStack Router in hash mode in Phase 3. Clean URLs (`/deals/006X` instead of `#/crm/deals/006X`) need the host to serve `index.html` for every path: is that available where the prototype is deployed? **Default: yes to the stack; stay on hash URLs until you confirm the host, then switch in Phase 6.**
3. **IA and renames.** Every record object is its own row under "Records"; a "Raya" group for Agents, Automations, Knowledge, Artifacts; the Inbox (sheet plus `/inbox`) is the only approval place, retiring the Review page and folding Decisions into its Decided tab; the agent card's Approve opens the Inbox scoped to that agent instead of the chat; Meetings and Tasks are Home tools; "Made by Raya" merges into Artifacts; Skills stays a tab under Agents; Team chat moves to Threads; paths are renamed once to match labels (`/pipeline` to `/deals`, `/accounts` to `/companies`, `/chats` to `/threads`, `/agents/runs` to `/agents/activity`, `/agents/marketplace` to `/agents/library`), every old link redirecting, and later renames need a design review. **Default: yes.**
4. **Iconsax Pro.** Does the licence allow committing about 390 exported SVGs and shipping them in Vercel builds? Rounded or straight? Can you connect the Iconsax MCP? **Default: rounded; ship the free `iconsax-reactjs` set behind the same manifest until the licence is confirmed.**
5. **Formats and density.** Dates month-first ("Dec 24, 2026", matches the USD demo data) or day-first ("24 Dec 2026", matches `time.js` and the India ICP)? App density default (32px controls, 40px rows) with Compact as a setting, and per-table Compact, Default or Relaxed rows? **Default: day-first with the India ICP; density as proposed.**
6. **Interaction changes.** Remove simulated delays in synchronous UI (agent run beats stay, with real step labels); allow `A` and `R` as bare-key approve and reject in the review scope only (active item, no repeat, Undo), which departs from the godbook rule; new `G` letters with no old aliases; and the email send window: 10 seconds (08), 5 (earlier plan) or 15 (today's reducer)? **Default: yes to all, with a 10 second window.**
7. **Agent identity.** Keep the generated geometric faces (24/32/48, state as a word badge) or move to initials on a tint? Should the seed give agents real runs so Agents > Activity agrees with Home? **Default: keep the faces; yes to seeded runs.**
8. **Local copies and drafts.** Composer text (7 days) and form recovery copies (24 hours) live in `localStorage`, user-scoped and cleared on sign out, rather than `sessionStorage` (lost when the tab closes); drafts live where their kind lives plus a palette group and one Home row, with no Drafts page. **Default: yes.**
9. **Auto-applied AI values.** Keep the dotted AI underline on a value Raya wrote under "Raya updates" until a person reviews it (no expiry), or drop it after 7 days? **Default: no expiry, so nothing unreviewed ever looks human.**
10. **Activation.** Activation = the first approval on real data within 24 hours of sign-up, and for the CRM path the prototype drafts approvable next-step and close-date updates from CRM activity alone (no email source needed). **Default: yes to both (ruling 4 adopted the definition pending your confirmation).**
11. **First run.** Build your CRM stops being everyone's first screen (your 11 Nov decision) and moves behind the "Nowhere yet" answer and Settings, because the ICP buyer already runs Salesforce or HubSpot; the unreachable 9-question Welcome chat is deleted, its answers inferred or asked later. **Default: yes to both.**
12. **Pricing line at sign-up.** "14-day free trial", "Starter, free to start" and a paid Starter all exist today. Which should the sign-up card say? **Default: say nothing about price until pricing is set; the card keeps only "Nothing sends or writes without your approval."**

---

## 14. Critic pass (7 Dec 2026)

Checked PLAN.md and audits 01 to 06 against the user's goals, the godbook short checklist and definition of done, Tesseract `qa-rubric.md`, the 67 captures in `shots/` and every route branch in `src/App.jsx:189-364`.

**Changed in this file**
- P1 and 7.C: the 188px budget ignored the 8px inset gap and the page tabs band, and "max 4 bands" contradicted the Collection wireframe (5 bands). Now 196 / 236 / 276 with a 5-band cap, and a single band table (4.4.1).
- 4.4.1 (new): band heights, content rhythm and five testable void and cluster rules (no empty run over 64px, top-aligned empty states, only declared width tokens may centre a column, cluster spacing, one left edge).
- 4.8: density naming collision ("comfortable" meant rows 40 and rows 52). Now app density `default | compact`, per-table `compact | default | relaxed`; open question 6 reworded.
- 4.2: `--border-strong` was used but never defined; values added.
- 5.2: Iconsax stroke and minimum size rules (no clickable icon under 16).
- 6.2.1 (new): sidebar scalability rules (two levels only, one config row per place, group budgets, pinned header and footer with a scrolling middle, Customize sidebar scoped for Phase 7, rail parity, keyboard) and a sidebar Iconsax excerpt.
- 6.5: page meta line moved inline on the title baseline so the 56px header never grows; Dashboard is the one 94px two-line header; record header top padding unified at 20.
- 6.5.1 (new): `ShellBanner` for `AdminBanner` (writes paused, sandbox, view-as), which no audit placed.
- 7.C.1 (new): the multi-level filter system the user asked for, as four levels (saved view, quick facet, field chips, AND/OR groups) with placement, rules, wireframes and keys (`Shift F`, `Backspace` on a chip).
- 7.C: `BulkActionBar` values reconciled to motion, z and elevation tokens; search expand on `--duration-base`.
- 7.J: `#/meetings` redirect conflict resolved (own list route); `#/journeys` and `#/team-thread` marked as redirects; `#/team/new`, `#/team-thread/new`, `#/plays/new`, `#/invite/:code`, `#/chat`, `#/onboarding` added; shell-less routes named.
- 8.1: tooltip delay contradiction (400/300 vs 300/150) resolved; toast collision rules with the Ask dock and bulk bar; sonner rendered `unstyled`.
- 8.3.1 (new): mapping for every global overlay in `App.jsx` (ConnectSheet, StageGate, Invite, Clear and Disconnect confirms, Delete account, Sync, PageError, Welcome) and for every legacy page file to its feature folder; 05 §5.4 path conflicts resolved in favour of this plan.
- 8.3.2 (new): pattern API contract from the Tesseract rubric (ref, rest, className merge, controlled and uncontrolled pairs, compound parts and slots, data attributes, even pixels, `#/ds` usage notes, godbook line limits).
- 9.3: the G-sequence rule was self-contradictory (`D`, `E`, `O`, `K`, `A`, `R` are both list keys and G second keys); replaced with sequence-mode-wins. `Ctrl J` on Windows logged as a risk with a fallback.
- 11.1.1 (new): four personas, eight scenarios, and a per-screen spec that page agents write before code.
- 11.2: rule for tests that assert intentionally changed behaviour (14 suites named).
- 11.4, 11.6, P10, phase 7: QA widths now include 1366x768 and 1180x820; G0 baselines all 48 test files, not only the 14 in `run.mjs`; `tsc --noEmit` added.
- 12.1 (new): ten migration risks with guards (layer `!important` inversion, legacy element rules bleeding into new primitives, unlayered vendor CSS, double keyboard providers, font reflow, React 19 Suspense timing, Iconsax licence, route id changes, `PageHeader` to shell contract ordering, parallel worktrees).

**Checked and fine**
- Every route in `App.jsx` and every capture in `shots/` now has an archetype row in 7.J.
- Manrope and Geist Mono setup, stacks, fallbacks and the mono usage rule are concrete (4.3). No reason found to argue for another font.
- Iconsax Pro consumption avoids the Tesseract CDN, keeps semantic names and has a free-package fallback (5.1).
- Token tiers follow Tesseract's file layout with Raya names; page architecture is Raya's own (no hero banner, no 94vw flow drawers, no TatvaPractice shell). Nothing copied from Tesseract or TatvaPractice page structure was found.
- No em dashes in this file.

**Still open (needs the user or a later phase)**
- Iconsax Pro licence, family (rounded or straight) and MCP connection (open question 5); the "glyph check" rows in 05 §4.13 (about 15) cannot be verified until then.
- Date format and default density (open question 6) block `lib/format.ts` and the table geometry sign-off.
- `Ctrl J` on Windows needs a real browser check in Phase 3.
- The Records group "More" row and Customize sidebar are specified but untested against a workspace with 10+ custom objects; seed data has none, so QA needs a fixture.
- Audit 04 §4.2 is the only source for the 30 settings ids; this pass did not re-verify each row against `Settings.jsx`.
- Agent identity (faces or initials, open question 8) affects `AgentAvatar` sizes on Agents, Home and conversations.

---

## 15. Merge pass (7 Dec 2026)

Merged audits 07 (navigation and IA), 08 (flows, state, search, AI visual language, states), 09 (skills vetting, lean code rules, chat base) and 10 (onboarding and first run) into this plan, applying the lead's six rulings. Long tables stay in the audits and are linked.

**Added**
- 2.1 house rules H1 to H4 over agent skills (no shimmer text, sentence case, submit enabled with `:user-invalid`, native and Radix keyboard semantics).
- 3.1 stack rows for TanStack Router and the chat base; 3.2 folders `app/router/{surfaces,overlay-params,back,list-context,router-blocker}`, `lib/{unsaved,persist,search}`, `patterns/ai/`; 3.3 lean code rules L1 to L14 with the browser support policy and the Radix stance.
- 4.2 colour rule (all values provisional until `color/PALETTE.md`; tuned light and dark pairs; WCAG 2.2 and APCA) and final AI token names; 4.4 `--sheet-peek` token.
- 6.10 navigation, surfaces and URLs: the surface framework with testable rules S1 to S7 and N1 to N7, the click and peek model, peek modality, a compressed per-object table, URL schema and target paths, history rules, Back and restore model, router decision and redirect strategy, two wireframes (list with peek, compose as level 2).
- 7.E chat pointer to `chat/` and the chat base; 7.I sheet sizes and modality; 7.J redirects for Welcome, Review, Activity and the Import page.
- 8.2 rows for `Skeleton` variants, `StateBanner`, AI components, `PeekSheet`, `ComposeSheet`, `RunSheet`, `SaveStatus`, `RestoredStrip`; 8.3.1 `ConnectDialog` and `FirstRunCard`; 8.5 AI visual language (tokens, `ai-mark`, A1 to A11, four value states, accept, edit and reject, eight never-rules); 8.6 empty, loading and error states (taxonomy, anatomy, timing, skeleton rules, AI working state, links to per-screen copy).
- 9.3 keys for click, Space, Enter and `⌘Enter`, `F6`, the 10-minute `⌘Z`; 9.6 save models, per-flow table, guard spec with exact dialog copy, drafts and recovery strip, refresh restoration table, undo model, delayed send, two-tab fix; 9.7 search (`⌘K` groups, prefixes, ranking, keys, states; `/` contract).
- 10.2 to 10.6 row updates (Inbox page, scoped review, dead ends D1 to D3, Import page, Connect dialog, Get started 5 items, Build and Welcome, Sign in copy); 10.7 onboarding and first run (activation model, target flow, checklist, sample data rules, day 2, help on signal, edge cases, measurement, parity).
- 11.1 owners: navigation and router to Shell; persistence, unsaved guard, undo and search to Interaction; AI components, `EmptyState` and `Skeleton` variants to Patterns; onboarding to the Settings and focus agent; `ai-mark` to Icons; AI token names, `--sheet-peek` and the `color/` swap to Foundations. 11.1.1 scenarios 9 to 11. 11.6 gates G1 to G4 extended.
- 12 roadmap rows rewritten with the new areas and P0 gaps in their definitions of done; 12.1 risks R11 to R13; 12.2 SaaS completeness backlog (44 rows, P0 to P2, each with a phase).
- 13 rewritten as one list of 12 with defaults.

**Conflicts resolved (each marked "Resolved (lead)" where it lives)**
- Click model (ruling 1): click, Enter, O and Space open the peek; `⌘Enter` or Open full page opens the page; `⌘`-click opens a new tab; `X` selects. 07 over 03 and the old Space-only rule (6.10.1, 7.C, 9.3). `⌘Enter` is scoped: submit inside a form, open full page elsewhere.
- Peek width (ruling 2): `--sheet-peek` 560, tablet `100vw - 48`, full-screen page on phones; 03's 480 superseded (4.4). Phone rule unified at 768 for every side sheet; dialogs become bottom sheets (7.I). 07's 440 sheet and 440 dialog sizes mapped to 480 and 400.
- AI colour (ruling 3): 08 token names final, values provisional, gradient one static use in OKLCH (4.2, 8.5, P4). P4 now allows `ai-mark` inside AI components and the one gradient. The palette's Ask row uses `ai-mark`, not the brand mark.
- Onboarding (ruling 4): the 5-item checklist replaces the 10-step list (7.H, 10.6, 10.7, 6.9 "2 / 5"); activation = first approval on real data within 24 h, pending the user (Q10).
- Chat base (ruling 5): plain shadcn chat components plus AI Elements patterns as copied references; React 19 required; `trace` and `code-block` taken from `radix-nova` and restyled (3.1, 7.E). No chat states, loader or micro-interactions were invented here.
- Skills conflicts (ruling 6): H1 to H4 in 2.1; Button keeps `loading` against the shadcn skill (3.3).
- Single approval place: the Inbox sheet scoped by `scope=` and `~batch:`, `/inbox` with a Decided tab; the Review page, the Decisions page and the Deals `ReviewSheet` are gone (6.8, 6.10.1, 7.J, 10.2, 10.4).
- Import: a Focus page with `?step=` and a Draft session, not a 720 sheet (07 over 03, PLAN 10.4 and 10).
- Connect: one `ConnectDialog` 560 with `?connect=`, separate from `ConnectorSheet` 480 (07 and 10 over 8.3.1).
- IA: People and Leads keep their own sidebar rows (6.2 over 07 §5.2); Meetings and Tasks are Home tools (7.J over 07 Q3).
- Settings back: shared `back()` from history replaces `raya_settings_back` (6.2, 6.10.3).
- Nav config: no `stage` filter; the sidebar never changes as features unlock (6.2.1, 10 §4.2).
- Toasts: Undo 8s and plain 4s (08) replace 6s and 4s; no toast removes another's Undo (8.1).
- Empty states: 08's anatomy wins (no ghost rows, against 10 §4.5's "Example" rows); 10's first-run copy wins on the 9 pages it covers, 08's copy everywhere else (8.6).
- Virtualisation: `DataTable` above 100 rows (PLAN, 08), `content-visibility` for everything else (09) (3.3).
- Route animation: 09's view-transitions rule not adopted; route content never animates (3.3 L9, 9.2).
- 07's wireframes used a sparkle glyph on Ask and a hand-drawn header; redrawn on this plan's frame with `[ai]` (P4).

**Left inconsistent or open**
- §14 cites the old open-question numbers (its 5, 6 and 8 are now 4, 5 and 7); §14 is kept as a dated record.
- `build/decisions.md` line 4 still lists 08's violet hexes; line 5 and 4.2 supersede them. The 4.2 table still shows starter hexes for neutrals, primary and status, all provisional until `color/` lands; `#0A7A45` is a placeholder step of the brand family, not a final value.
- The P1 band budget does not yet count the 36px page-level `StateBanner` (sample data, offline, partial); like `ShellBanner`, it should add 36 when shown. `tests/frame.test.mjs` needs that allowance before Phase 4.
- The Inbox is 480 wide but hosts record level 2 views; the Phase 4 pilot checks whether a record at 480 reads well, and if not the Inbox widens to `--sheet-peek` while a record is open at level 2.
- Phase 1 is running now: AI token names, `--sheet-peek`, `color-scheme` and `ai-mark` may land as the first Phase 2 commit instead.
- House rules H1 to H4 and the browser support policy must be copied into Raya's `AGENTS.md`; installing the vetted `web-design-guidelines` and hardened `shadcn` skills is the user's call (09 Summary). Neither was done in this pass (PLAN only).
- `docs/messaging-and-lifecycle.md` §4 still lists the old onboarding chain; it should follow the 5-item checklist (10 Q3).
- Example dates across the plan read month-first ("Dec 24, 2026") while the Q5 default is day-first; examples change with `lib/format.ts`.
- User asked for A1 to A10; 08 defines A11 (`AiBadge`, "Made by Raya"), kept.
- `F6` between a list and its peek may be browser-owned (R13).
- Chat states, the signature loader and micro-interactions belong to `chat/` (in progress) and are not specified here.
- Audit 03 still describes a 480 peek and an Import sheet, and audit 07 still shows 440 sizes and People and Leads as Companies tabs; the audits are not edited, and where they differ from this plan, this plan wins.
