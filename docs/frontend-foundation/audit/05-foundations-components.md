# 05. Foundations and component system

Slice owner: foundations (tokens, type, icons), the component system, folder structure and the migration path.
Branch: `Shyam_Design`. Planning only: nothing under `src/`, `tests/`, `package.json` or config was changed.
Evidence screenshots: the user's light-mode captures `1.png` to `11.png` (session images folder) and the route captures in `docs/frontend-foundation/shots/`.

---

## 1. Summary

Raya already has more token discipline than it looks: no inline styles in JSX, colour pairs tested for contrast, a z-index list, a shadow list. The sloppiness the user sees does not come from missing tokens. It comes from **the wrong tokens and a cascade nobody can reason about**:

1. **The scale has no range.** Four type sizes (12, 14, 16, 20) with aliases that collapse into each other (`--fs-h1` = `--fs-display` = 20px, `--fs-h2` = `--fs-h3` = `--fs-lead` = 16px, `--fs-small` = `--fs-body` = 14px). One radius (12px) on every button, field, card and menu. Spacing "tokens" are 71 px aliases from 4px to 1200px (`--s-190: 760px`). Hierarchy has nowhere to come from, so every screen reads flat and equally loud.
2. **The cascade is a stack of 79 stylesheets (6,868 lines) where each file claims to be "loaded last, so it wins".** 84 `!important`, 75 `html`-prefixed selectors added only to win specificity, light theme re-pointed three times (`light.css`, `palette.css`, `theme.css`). Any fix lands in one place and loses to another.
3. **Dark mode is a mirror, not a design.** Every scale is inverted step for step and re-inverted inside the sidebar (`src/styles/tokens.generated.css:84-123`), so `--white` becomes `#06080D` and the "Approve" button becomes a white slab in dark mode (`shots/extra-agents-1200-light.png`).
4. **Primitives are missing.** There is no `Button` component: the `.btn` class string is hand-typed about 679 times. Tooltips are 508 native `title` attributes. `ui.jsx` (593 lines) mixes hooks, primitives and business composites (Composer, Choices, money).

**Decision.** Rebuild the foundation as a three-tier token system (primitive, semantic, component) expressed in shadcn's CSS-variable contract, consumed through Tailwind v4 `@theme inline` with every default palette, radius, shadow and font reset to `initial` so only Raya tokens exist. Components are shadcn primitives owned in `src/components/ui`, Raya composites in `src/components/patterns`, page code in `src/features/<domain>`. Manrope for UI, Geist Mono for numbers and keys, Iconsax Pro (rounded family) exported to a local generated registry behind one `<Icon>` API. Legacy CSS goes into a `@layer legacy` first (zero visual change, verified with the repo's own `colour-snapshot` and `layout-snapshot` diff tools), then pages cut over one at a time behind a flag.

---

## 2. Current state (evidence)

### 2.1 Where the foundations live

| File | Lines | What it holds |
|---|---|---|
| `src/tokens.js` | 77 | Source for semantic colour (44 tokens in 7 families), z-index (17), shadows (8). Built by `scripts/build-tokens.mjs` |
| `src/tokens.generated.json` | 87 | 5 scales x 10 steps (gray, green, red, amber, blue), one shared luminance curve |
| `src/styles/tokens.generated.css` | ~123 | Scales + semantic vars, dark mode by inverting scales (`:84-123`) |
| `src/theme.js` | 9 | `data-theme` on `<html>`: system, light, dark |
| `src/styles.css` | 1,848 | `:root` block `:4-246`: type, spacing, radius, button, card, face, tree, tab tokens; then base and most component rules |
| `src/styles/theme.css` | 205 | Re-points legacy names, sidebar dark rules, button variants, tab and menu colours |
| `src/styles/geometry.css` | 48 | Radius rule ("2 values only"), card insets, hit areas |
| `src/styles/borders.css` | 11 | 1px borders, no shadow on cards |
| `src/styles/controls.css` | 213 | Switch, line tabs, checkbox, section label, table empty |
| `src/styles/light.css`, `palette.css`, `linear.css`, `devrev.css` | 25, 20, 137, 66 | Earlier theme generations still loaded and still re-pointing tokens |

Load order lives in `src/main.jsx:5-46` and `src/pageStyles.js`. Comments in at least ten files claim "loaded last, so it wins" (`main.jsx` x5, `borders.css`, `controls.css` x2, `geometry.css`, `focus.css`, `grid.css`, `light.css`, `palette.css` x2, `content-area.css`, `meetings.css`).

### 2.2 Measured values

Counts from `src/styles.css` + `src/styles/*.css` (generated token files excluded where noted).

| Measure | Count | Notes |
|---|---|---|
| Stylesheets | 79 | 78 in `src/styles/` + `styles.css` |
| CSS lines | 6,868 | |
| `!important` | 84 | |
| `html`-prefixed selectors (specificity hacks) | 75 | e.g. `controls.css:6-11`, `controls.css:96-105`, `system.css:511` |
| Raw `px` values (non-generated) | 1,609 | 536 are `1px`, 249 are `2px`; `gap: 2px` raw 50 times |
| Raw hex in CSS (non-generated) | 44 (86 unique incl. faces) | `styles.css:52` `--action-ring` hard-codes `#05A64D`; `:214` `--shadow-3` hard-codes `#E0E6EF` (does not theme) |
| `rgba(` in CSS | 32 | |
| Distinct spacing tokens in use | 71 | `--s-1` (4px) to `--s-300` (1200px). Widths masquerade as spacing: `--s-190` (760px) used 16x, `--s-140` (560px) 13x |
| Distinct `@media` widths | 20 | 640 (71x), 900 (19x), 720, 600, 480, 700, 1100, 860, 760, 960, 520, 420, 1500, 1800 ... |
| Motion | ad hoc | `.12s`, `.15s`, `.16s`, `.25s`, `.3s`, `120ms`; no easing tokens; 16 reduced-motion blocks |
| JSX inline styles | 0 | Enforced by `tests/code-hygiene.test.mjs`. Good, keep it |
| JSX hex values | 2 | |
| Native `title=` tooltips | 508 | Godbook rule: never native title on icon-only controls |
| `.btn` class strings | ~679 | No Button component exists |
| `<Icon>` usages | 1,013 | Each renders two SVGs (`src/icons.jsx:24-25`) so ~2,026 SVG nodes |

**Type in use** (`font-size` declarations): `--fs-body` 369, `--fs-caption` (12px) 293+, `--fs-small` 120, `--fs-lead` 50, `--fs-h1` 39, `--fs-h3`/`--fs-h4` 13 each. Twelve-pixel text is the second most used size, so meta outweighs content. Line tabs are 12px uppercase semibold (`styles.css:48` `--tab-line-case: uppercase`), visible as "AGENTS JOBS ACTIVITY LIBRARY" in `1.png`/`5.png` and "OVERVIEW EMAILS • 3" in `shots/accounts_001RAYA00000001YDA-1440.png`.

**Radius in use**: `var(--radius-12)` on 419+ rules, `--radius-pill` 150, `--check-radius` 4px the single exception (`geometry.css:3-5` codifies "2 values only").

**Fonts**: `--font: 'Plus Jakarta Sans'` (`styles.css:94`), repeated in `light.css`. `--font-mono` is the system stack (`styles.css:95`). History in `docs/type-and-lines-2026-11-11.md`: DM Sans, Geist, Work Sans, Inter, Plus Jakarta in three weeks; `docs/design-system.md` section 2 still says Work Sans. `tabular-nums` appears in only 21 rules.

**Colour**: gray, green, red, amber, blue scales (`tokens.generated.json`). Primary fill is green-400 `#05A64D`; white on it is **3.20:1** (documented as a known gap in `theme.css:59` and `docs/design-system.md` section 1). Selected line tab text uses `--primary-text`.

**Shadows**: `--shadow-0..4`, `--shadow-btn-1/2`, `--shadow-lift`, `--shadow-focus`, plus legacy aliases `--l-shadow-pop`, `--dv-card-shadow`, `--action-ring`, `--ds-ring` (`theme.css:17-25`).

**Z-index**: 17 tokens named by number, not role (`tokens.js:56-62`: `--z-0` to `--z-1000`, with `--z-45` for "above a drawer").

**Icons**: Microsoft Fluent (`scripts/build-icons.mjs`, `@iconify-json/fluent`), 125 Raya names, 20px grid, regular plus filled, fill switched by CSS on `aria-current`/`aria-selected`. `data-icon` attribute feeds `tests/icon-ontology.test.mjs`, entity map in `src/ontology.js:6-11`.

### 2.3 What the screenshots show (foundation causes)

| Screenshot | What the user sees | Foundation cause |
|---|---|---|
| `1.png`, `5.png` (Agents) | Three 205px cards on a 1,100px canvas, 50% empty; 12px uppercase green tabs | No grid token (cards sized by content), one type size for tabs, uppercase tab token |
| `2.png`, `3.png`, `4.png` (sidebar) | Fixed 240px dark rail; collapsed rail shows "⌘K" and a "15" badge but no nav icons | `devrev.css:7` fixed `--s-60`; collapse hides labels with `font-size: 0` (`styles.css:1774`) and per-element `display:none` patches (`:1772-1776`, `:1813-1814`); hides entirely at 900px (`styles.css:595`) |
| `6.png` (Home) | Dense 12px meta lines, red date inline, controls at different heights | 12px overuse, no "meta vs body" role split, no mono/tabular rule |
| `7.png` (Notifications) | An outlined Reject/Approve pair under every change, all equal weight; 12px quotes and sources | No button size/variant hierarchy beyond one look; no `ghost`/`link` tier in practice |
| `8.png`, `9.png`, `11.png` (Deals) | Header actions, view pills, Filter/Sort and the "Raya found" banner sit on three different left edges; banner is full-bleed while toolbar is inset | No page-x token; `--ds-margin: 40px` (`styles.css:86`) applied per component |
| `10.png`, `11.png` (Board) | `$6,400,000` in proportional sans, column totals misalign | No numeric font rule |
| `pipeline-390.png` | Header actions overflow off-screen; toolbar wraps to 5 rows (~350px) before data | No responsive control tiers, no overflow menu pattern |
| `extra-agents-1200-light.png` (rendered dark) | "Approve" button is a white slab in dark mode | Inverted-scale dark theme flips `--bg-inverse` |
| `pipeline_layout_table-1440.png` | Stage pills white with dark text in dark mode, monospace-less money column, row height 32 | Same inversion; no table density tokens |

---

## 3. Problems (ranked)

1. **Cascade order is the architecture.** 79 files, each overriding the last, 84 `!important`, 75 `html` hacks. Why it hurts: no change is local, so polish never sticks; every fix needs a test to prove it was not undone. This is the reason the UI feels sloppy after many careful passes.
2. **No hierarchy in the type scale.** 4 sizes, aliases collapsed, 12px used 293+ times, uppercase 12px tabs. Why it hurts: titles, sections, rows and meta all look the same weight; pages read as walls of small text (`6.png`, `7.png`).
3. **One radius and one control height for everything.** 12px radius on 32px buttons and inputs makes controls look bubbly and toy-like next to 12px cards; nothing nests concentrically (menus inside popovers).
4. **Spacing tokens are px aliases, not decisions.** 71 tokens with names like `--s-190`, raw `gap: 2px` 50 times, 40px page margin applied per component. Why it hurts: you cannot express "section gap" or "inline gap", so sections either void out (Agents) or cluster (Deals toolbar).
5. **Dark mode by inversion.** Three copies of every primitive (light, inverted, sidebar re-inverted). Why it hurts: semantic intent is lost (inverse surfaces flip to white), and the sidebar needs its own token family (`--side-*`) plus scoped re-pointing in `theme.css:33-53`.
6. **Primary fill fails contrast.** White on `#05A64D` is 3.20:1, below WCAG AA 4.5:1 for 14px text. It is the most-clicked control in the app.
7. **Missing primitives.** No Button, Tooltip, Badge, Kbd, Sheet, Command components; 679 `.btn` strings, 508 native titles. Why it hurts: variants cannot evolve centrally, accessibility is per call site.
8. **Breakpoints and motion are ad hoc.** 20 media widths, 6 durations, no easing. Why it hurts: responsive behaviour differs per page (`pipeline-390.png`), motion feels inconsistent rather than snappy.
9. **Icon set is not the product's.** Fluent at 20px with CSS-driven fill and a double SVG per icon. Why it hurts: the user's house set is Iconsax; Fluent's 1px regular strokes read thin at 16px and the double DOM costs render time.
10. **Font churn.** Five families in three weeks; docs disagree with code. Why it hurts: every metric tuned (button padding, truncation) was tuned for a different face.

---

## 4. Target spec

### 4.1 Token architecture (three tiers, mirrors Tesseract's file layout)

```
src/tokens/
  primitives.css      tier 1: raw scales (neutral, green, red, amber, blue, violet), never used by components
  semantic.css        tier 2: shadcn contract + Raya extensions, :root (light) and .dark / [data-theme=dark]
  components.css      tier 3: per-component tokens (button, input, table, sidebar, tabs, badge, card, dialog)
  typography.css      @font-face (self-hosted), font stacks, type roles (like tesseract-typography.css)
  motion.css          durations, easings, reduced-motion overrides
  layout.css          spacing roles, radius, elevation, z-index, density, layout widths
  theme.css           Tailwind v4 bridge: @theme inline { --color-*: var(--*) ... } with defaults reset
  index.ts            JS mirror (generated) for Recharts, React Flow and tests
  README.md           rules: who may reference which tier
```

Rules (from `tesseract-design-system/src/design-system/qa-rubric.md` section 3, adapted):
- Components and features reference **tier 2 or tier 3 only**. Tier 1 (`--neutral-500`) is referenced only inside `semantic.css`.
- `primitives.css` is the only file allowed to contain hex. Enforced by stylelint (section 4.11).
- Dark mode redefines **tier 2 only**. Primitives never invert.
- New semantic aliases go in `semantic.css`, never in a component file.

### 4.2 Tier 1: primitives (hex, with OKLCH for the key steps)

Neutral is a cool graphite (hue ~260, chroma under 0.02), so surfaces stay calm and the green brand carries the colour.

```css
/* src/tokens/primitives.css */
:root {
  --neutral-0:   #FFFFFF;
  --neutral-25:  #FBFBFC;
  --neutral-50:  #F6F7F9;  /* oklch(0.976 0.003 264.5) */
  --neutral-100: #EEF0F3;  /* oklch(0.954 0.005 258.3) */
  --neutral-200: #E3E6EA;  /* oklch(0.924 0.006 255.5) */
  --neutral-300: #D0D4DA;  /* oklch(0.869 0.009 258.3) */
  --neutral-400: #A2A8B1;  /* oklch(0.730 0.015 258.4) */
  --neutral-450: #868D99;  /* oklch(0.642 0.020 261.3) control edges, 3.34:1 on white */
  --neutral-500: #747B86;  /* oklch(0.581 0.019 259.4) */
  --neutral-600: #575E69;  /* oklch(0.480 0.020 259.4) */
  --neutral-700: #3F454F;  /* oklch(0.389 0.019 260.7) */
  --neutral-800: #2A2F37;  /* oklch(0.304 0.016 259.8) */
  --neutral-850: #1F232A;  /* oklch(0.255 0.014 261.7) */
  --neutral-900: #16191F;  /* oklch(0.213 0.013 264.3) */
  --neutral-950: #0E1014;  /* oklch(0.173 0.009 264.3) */

  --green-50:  #EDFCF3;  --green-100: #D4F7E3;  --green-200: #A8EDC6;  --green-300: #6EDCA2;
  --green-400: #34C27D;  --green-450: #3DD68C;  /* dark-mode primary */
  --green-500: #12A660;  /* brand mark: logo, live dots, meters. oklch(0.638 0.154 154.9) */
  --green-600: #0A7A45;  /* primary fill + green text. oklch(0.510 0.123 154.8), white 5.41:1 */
  --green-700: #086A3C;  /* primary hover. white 6.69:1 */
  --green-800: #0B5232;  --green-900: #0A3F28;

  --red-50: #FEF3F2;  --red-100: #FEE4E2;  --red-200: #FECDCA;  --red-400: #FF8A80;
  --red-600: #C9342C;  /* destructive fill, white 5.24:1 */
  --red-700: #B42318;  /* danger text, 6.57:1 on white */

  --amber-50: #FFFAEB;  --amber-100: #FEF0C7;  --amber-200: #FEDF89;  --amber-400: #F5B547;
  --amber-500: #DC6803;  /* warning dot/icon */
  --amber-700: #B54708;  /* warning text 5.43:1, white on it 5.43:1 */

  --blue-50: #EFF8FF;  --blue-100: #D1E9FF;  --blue-200: #B2DDFF;  --blue-400: #7CB4FF;
  --blue-500: #2E90FA;  /* info dot, "working" pulse */
  --blue-700: #175CD3;  /* info text 5.99:1 */

  --violet-50: #F4F3FF;  --violet-200: #D9D6FE;  --violet-400: #B9A6FF;
  --violet-500: #7A5AF8;  --violet-700: #6941C6;  /* AI provenance text 6.62:1 */
}
```

The Peerlist green `#05A64D` is retired as a fill. The brand stays green: `--green-500` for marks, `--green-600` for anything with text on it.

### 4.3 Tier 2: semantic tokens on the shadcn contract

Contrast ratios computed for every text pair below (WCAG 2.x relative luminance).

| shadcn token | Light | Dark | Pair check |
|---|---|---|---|
| `--background` | `--neutral-0` #FFFFFF | `--neutral-950` #0E1014 | |
| `--foreground` | `--neutral-900` #16191F | #E6E8EB | 17.6:1 / 15.5:1 |
| `--card` | #FFFFFF | `--neutral-900` #16191F | |
| `--card-foreground` | #16191F | #E6E8EB | 17.6 / 14.3 |
| `--popover` | #FFFFFF | `--neutral-850` #1F232A | |
| `--popover-foreground` | #16191F | #E6E8EB | 17.6 / 12.8 |
| `--primary` | `--green-600` #0A7A45 | `--green-450` #3DD68C | |
| `--primary-foreground` | #FFFFFF | #0E1014 | 5.41 / 10.15 |
| `--secondary` | `--neutral-100` #EEF0F3 | `--neutral-850` #1F232A | |
| `--secondary-foreground` | `--neutral-700` #3F454F | #E6E8EB | 8.45 / 12.8 |
| `--muted` | `--neutral-50` #F6F7F9 | `--neutral-850` #1F232A | |
| `--muted-foreground` | `--neutral-600` #575E69 | #9BA1AB | 6.10 / 6.07 |
| `--accent` (hover, selected row) | `--neutral-100` #EEF0F3 | `--neutral-800` #2A2F37 | |
| `--accent-foreground` | #16191F | #F3F4F6 | 15.4 / ~13 |
| `--destructive` | `--red-600` #C9342C | `--red-400` #FF8A80 | white 5.24 / dark text 8.34 |
| `--destructive-foreground` (Raya adds it back) | #FFFFFF | #0E1014 | |
| `--border` | `--neutral-200` #E3E6EA | `--neutral-800` #2A2F37 | decorative |
| `--input` (text-field edge) | `--neutral-300` #D0D4DA | #343A44 | fields also carry fill and label |
| `--ring` | `--green-600` #0A7A45 | `--green-450` #3DD68C | 5.41 on white |
| `--chart-1..5` | #12A660, #2E90FA, #7A5AF8, #DC6803, #E04F8A | #3DD68C, #7CB4FF, #B9A6FF, #F5B547, #F38DB8 | validate with the `dataviz` skill validator before use |
| `--sidebar` | `--neutral-50` #F6F7F9 | `--neutral-950` #0E1014 | |
| `--sidebar-foreground` | `--neutral-700` #3F454F | #C4CAD3 | 9.01 / ~11 |
| `--sidebar-primary` | `--green-600` | `--green-450` | |
| `--sidebar-primary-foreground` | #FFFFFF | #0E1014 | |
| `--sidebar-accent` (hover/current) | `--neutral-200` #E3E6EA | `--neutral-850` #1F232A | fg 14.06 on light |
| `--sidebar-accent-foreground` | #16191F | #F3F4F6 | |
| `--sidebar-border` | `--neutral-200` | `--neutral-850` | |
| `--sidebar-ring` | `--green-600` | `--green-450` | |

Light sidebar in light mode is the recommendation (see Open questions): it removes the `--side-*` family, the scoped re-inversion and the `.side-dark` rules in `theme.css:33-53`, and lets the content own the contrast.

**Raya extensions** (names chosen to avoid the legacy `--warning-bg`, `--warning-border`, `--info-text` names that stay alive until cutover):

```css
:root {
  /* feedback: fill / text on fill / soft surface / text on soft / edge of soft */
  --success: var(--green-600);  --success-foreground: #FFFFFF;
  --success-soft: var(--green-50);  --success-soft-foreground: var(--green-700);  --success-line: var(--green-200);
  --warning: var(--amber-700);  --warning-foreground: #FFFFFF;
  --warning-soft: var(--amber-50);  --warning-soft-foreground: var(--amber-700);  --warning-line: var(--amber-200);
  --info: var(--blue-700);  --info-foreground: #FFFFFF;
  --info-soft: var(--blue-50);  --info-soft-foreground: var(--blue-700);  --info-line: var(--blue-200);
  --destructive-soft: var(--red-50);  --destructive-soft-foreground: var(--red-700);  --destructive-line: var(--red-200);

  /* brand mark (no text on it) and AI provenance */
  --brand: var(--green-500);
  --ai: var(--violet-700);  --ai-soft: var(--violet-50);  --ai-line: var(--violet-200);

  /* agent and run states (Face.jsx:8-10, AgentState.jsx:40-50) */
  --state-ready: var(--green-500);     /* resting / active / idle */
  --state-working: var(--blue-500);    /* pulses */
  --state-needs-you: var(--amber-500); /* waiting, needs approval */
  --state-done: var(--green-600);
  --state-paused: var(--neutral-400);  /* hollow ring */
  --state-failed: var(--red-600);

  /* surfaces Raya needs that shadcn lacks */
  --surface-inverse: var(--neutral-900);  --surface-inverse-foreground: #FFFFFF;   /* toasts, tooltips */
  --overlay: rgb(14 16 20 / 0.40);       /* scrim */
  --control-line: var(--neutral-450);    /* checkbox, radio, switch-off track: 3.34:1 (WCAG 1.4.11) */
  --foreground-subtle: var(--neutral-500); /* placeholder and disabled only: 4.27:1, never body text */
}
.dark, :root[data-theme="dark"] {
  --success: var(--green-450); --success-foreground: #0E1014; --success-soft: #0B2A1B; --success-soft-foreground: #6EDCA2; --success-line: #13452D;
  --warning: var(--amber-400); --warning-foreground: #0E1014; --warning-soft: #2B1D06; --warning-soft-foreground: #F5B547; --warning-line: #4A3209;
  --info: var(--blue-400); --info-foreground: #0E1014; --info-soft: #0C1E36; --info-soft-foreground: #7CB4FF; --info-line: #16365E;
  --destructive-soft: #2E0F0D; --destructive-soft-foreground: #FDA29B; --destructive-line: #4F1A16;
  --brand: var(--green-450); --ai: var(--violet-400); --ai-soft: #1E1838; --ai-line: #352B66;
  --state-working: var(--blue-400); --state-needs-you: var(--amber-400); --state-paused: #5E6672;
  --surface-inverse: #E6E8EB; --surface-inverse-foreground: #0E1014;
  --overlay: rgb(0 0 0 / 0.60); --control-line: #767E8B; --foreground-subtle: #767E8B;
}
```

Dark-mode soft surfaces above are hand-picked starting values; run them through the existing pair checker (`tests/tokens.test.mjs`, ported to the new names) before sign-off.

Theme switching keeps `src/theme.js` behaviour (system, light, dark per browser) but sets `class="dark"` plus `data-theme` on `<html>`, so shadcn's `dark:` variant works: `@custom-variant dark (&:where(.dark, .dark *));`.

### 4.4 Typography

**Families and setup.**

```css
/* src/tokens/typography.css: self-hosted, like styles.css:275-279 does today */
@font-face { font-family: "Manrope Variable"; src: url("/fonts/manrope-latin-wght-normal.woff2") format("woff2-variations");
  font-weight: 200 800; font-style: normal; font-display: swap; unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
/* + latin-ext file with its own unicode-range */
@font-face { font-family: "Geist Mono Variable"; src: url("/fonts/geist-mono-latin-wght-normal.woff2") format("woff2-variations");
  font-weight: 100 900; font-style: normal; font-display: swap; }
:root {
  --font-sans: "Manrope Variable", "Manrope", "Manrope Fallback", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
  --font-mono: "Geist Mono Variable", "Geist Mono", ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
}
```

- Source: `@fontsource-variable/manrope@5.3.2` and `@fontsource-variable/geist-mono@5.3.1` (OFL). Copy the latin and latin-ext `wght` woff2 files into `public/fonts/` with their licences, delete the Plus Jakarta and Work Sans files.
- Preload only Manrope latin in `index.html`: `<link rel="preload" href="/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>`. Geist Mono loads on first use.
- `Manrope Fallback`: generate with `scripts/build-font-fallbacks.mjs` using `@capsizecss/metrics@4.5.0` (Manrope vs Arial `xWidthAvg`, ascent, descent) to emit `size-adjust`, `ascent-override`, `descent-override`, `line-gap-override` on `local("Arial")`. Computed, not guessed; it removes the layout shift on swap.
- Body: `font-feature-settings: "cv11" 0; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;` and `font-variant-numeric: tabular-nums` on any element marked numeric.
- No alternative argued: Manrope's wide set and large x-height read well at 13px, and it has true `tnum`. The one cost is width: labels that fit Plus Jakarta may truncate. Re-run the truncation sweep after the swap.

**Type roles** (Tailwind v4 `--text-*` with `--line-height`, `--font-weight`, `--letter-spacing` sub-keys, so `text-title` sets all four). Weights allowed: 400, 500, 600. Nothing under 12px; 12px is meta only.

| Role (class) | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `text-display` | 28 / 36 | 600 | -0.025em | Home greeting, first-run hero. Max one per page |
| `text-title` | 20 / 28 | 600 | -0.02em | Page title (h1) in the page header |
| `text-heading` | 16 / 24 | 600 | -0.015em | Section titles, dialog and sheet titles |
| `text-subheading` | 14 / 20 | 600 | -0.01em | Card titles, group headers, board column titles |
| `text-body` | 14 / 20 | 400 | -0.006em | Default UI text, paragraphs, inputs, nav rows (500) |
| `text-ui` | 13 / 20 | 500 | -0.003em | Buttons md, tabs, table cells, menu items, field labels |
| `text-small` | 13 / 18 | 400 | 0 | Secondary lines, descriptions, helper text |
| `text-meta` | 12 / 16 | 500 | 0.005em | Timestamps, counts, badges, sidebar section labels. Never a sentence |
| `num` (utility) | inherits size | 450 | -0.01em | Geist Mono + `tabular-nums slashed-zero` |
| `text-kpi` | 24 / 32 mono | 500 | -0.02em | KPI tiles, record hero amounts |
| `text-code` | 13 / 20 mono | 400 | 0 | Code, API keys, webhook URLs, IDs |
| `kbd` | 12 / 16 mono | 500 | 0 | Key caps |

Tabs are sentence case (no uppercase). Weight hierarchy: titles 600, row primary name 500, values 400, labels 500 in `--muted-foreground`.

**Geist Mono usage rule.** Mono for values compared down a column or across a row: money, numbers, percentages, durations, timers, record counts in table footers, KPI values, IDs, keys, code, key caps. Not for dates with words ("Dec 24, 2026": Manrope with `tabular-nums`), not for prose numbers, not for 12px badges (mono at 12px reads heavy).

### 4.5 Spacing (4px base, named roles)

Tailwind v4: `--spacing: 4px` so `p-1` = 4, `p-4` = 16. Allowed steps (lint enforces): 0, 0.5 (2px, icon nudges only), 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20. Named roles live in the `--spacing-*` namespace, which generates `gap-inline-sm`, `py-section` etc.

| Token | Value | Use |
|---|---|---|
| `--spacing-inline-xs` | 4px | Icon to text in badges and meta; avatar stack overlap |
| `--spacing-inline-sm` | 8px | Icon to label in buttons; buttons inside one group |
| `--spacing-inline-md` | 12px | Between toolbar controls |
| `--spacing-inline-lg` | 16px | Between toolbar clusters (search group / view group / actions) |
| `--spacing-stack-xs` | 4px | Title to subtitle; label to helper |
| `--spacing-stack-sm` | 8px | Label to control; rows in a compact list |
| `--spacing-stack-md` | 12px | Blocks inside a card body |
| `--spacing-stack-lg` | 16px | Form fields; card grid gap |
| `--spacing-stack-xl` | 24px | Field groups in a form |
| `--spacing-section` | 24px | Between page sections |
| `--spacing-section-lg` | 32px | Between major regions (Home hero to first list) |
| `--spacing-page-x` | 24px (lg+), 20px (md), 16px (base) | Left/right page gutter: every bar, banner, table and grid aligns to it |
| `--spacing-card` | 16px (compact 12px) | Card inset |

Rule: one left edge per page. Header, tabs, toolbar, banner and content all start at `--spacing-page-x` (fixes `8.png`/`11.png`, where the banner, toolbar and pills start at three x positions). Full-bleed tables keep cell padding equal to the page gutter on their first column.

Layout widths are their own tokens, not spacing: `--width-read: 720px`, `--width-form: 640px`, `--width-wide: 1200px`, `--width-panel: 400px` (record side panel), `--width-sheet-sm/md/lg/xl: 400/560/720/960px`.

### 4.6 Radius

shadcn base `--radius: 8px`, derived steps:

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | 4px | Checkbox, kbd, tag inside a dense cell |
| `--radius-md` | 6px | Badge (square kind), tooltip, sm buttons |
| `--radius-lg` | 8px | Buttons md/lg, inputs, selects, segmented, menu items |
| `--radius-xl` | 12px | Cards, popovers, menus, toasts |
| `--radius-2xl` | 16px | Dialogs, command palette, composer |
| `--radius-full` | 9999px | Status badges, avatars, status dots, switches |

Concentric rule: inner radius = outer radius minus inset. Popover 12 with 4px inset gives 8px menu items. Sheets are square on the attached edge.

### 4.7 Elevation

| Level | Token | Light | Dark | Use |
|---|---|---|---|---|
| 0 | none | | | Page, full-bleed tables |
| 1 | `--shadow-xs` | `0 1px 2px 0 rgb(14 16 20 / 0.05)` | `0 1px 2px 0 rgb(0 0 0 / 0.4)` | Outline and secondary buttons, segmented thumb |
| 2 | `--shadow-sm` | `0 1px 3px 0 rgb(14 16 20 / 0.08), 0 1px 2px -1px rgb(14 16 20 / 0.06)` | `0 1px 3px 0 rgb(0 0 0 / 0.5)` | Card hover lift, selected card, board card |
| 3 | `--shadow-md` | `0 4px 12px -2px rgb(14 16 20 / 0.08), 0 2px 4px -2px rgb(14 16 20 / 0.05)` | `0 4px 12px -2px rgb(0 0 0 / 0.5), 0 0 0 1px rgb(255 255 255 / 0.06)` | Popover, menu, select, hover card |
| 4 | `--shadow-lg` | `0 12px 32px -6px rgb(14 16 20 / 0.14), 0 4px 8px -4px rgb(14 16 20 / 0.06)` | `0 12px 32px -6px rgb(0 0 0 / 0.6), 0 0 0 1px rgb(255 255 255 / 0.06)` | Dialog, command palette |
| 5 | `--shadow-xl` | `0 24px 64px -12px rgb(14 16 20 / 0.24)` | `0 24px 64px -12px rgb(0 0 0 / 0.7)` | Sheet, drawer |
| focus | `--ring` | `0 0 0 2px var(--background), 0 0 0 4px var(--ring)` via `focus-visible:ring-2 ring-offset-2` | same tokens | Keyboard focus only |

Cards at rest: 1px `--border`, no shadow. Floating layers always get border + shadow so they read in both themes. Replaces `--shadow-0..4`, `--shadow-btn-*`, `--shadow-lift`, `--l-shadow-pop`, `--dv-card-shadow`, `--action-ring`, `--ds-ring`.

### 4.8 Z-index (roles, not numbers)

| Token | Value | Layer |
|---|---|---|
| `--z-base` | 0 | Page |
| `--z-raised` | 1 | Above a sibling inside a component |
| `--z-sticky` | 10 | Sticky table header, sticky toolbar, sticky first column |
| `--z-topbar` | 20 | Top bar, page header when stuck |
| `--z-sidebar` | 30 | Sidebar, inline side panel |
| `--z-overlay` | 40 | Scrim |
| `--z-sheet` | 50 | Sheet / drawer |
| `--z-dialog` | 60 | Dialog, alert dialog, command palette |
| `--z-popover` | 70 | Menus, selects, popovers, hover cards (above dialogs, so menus open inside them) |
| `--z-toast` | 80 | Toasts |
| `--z-tooltip` | 90 | Tooltips |
| `--z-skip` | 100 | Skip link |

### 4.9 Motion ("snappy, non-AI")

```css
:root {
  --duration-instant: 80ms;   /* press feedback, colour */
  --duration-fast: 120ms;     /* hover, toggles, checkbox */
  --duration-base: 160ms;     /* popover, menu, tooltip enter */
  --duration-moderate: 200ms; /* dialog enter, tab indicator, sidebar width */
  --duration-slow: 240ms;     /* sheet enter */
  --duration-exit: 120ms;     /* every exit; sheets 180ms */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);   /* enters: fast start, soft landing */
  --ease-in: cubic-bezier(0.4, 0, 1, 1);       /* exits */
}
@media (prefers-reduced-motion: reduce) { :root { --duration-base: 0ms; --duration-moderate: 0ms; --duration-slow: 0ms } }
```

Rules: nothing over 240ms; exits shorter than enters; popovers fade + 4px slide from their side (`data-[side=bottom]:slide-in-from-top-1`); buttons `active:scale-[0.98]` at 80ms; no perpetual animation except the agent "working" pulse (`--state-working`), stopped under reduced motion. Hover styles only inside `@media (hover: hover)`. MOTION_INTENSITY about 3 on the taste skill's scale, not 6: no magnetic buttons, no staggered reveals, no springs on data.

### 4.10 Density, controls and breakpoints

```css
:root {                         /* comfortable: default */
  --control-h-sm: 28px; --control-h: 32px; --control-h-lg: 36px;
  --row-h: 40px; --row-h-header: 36px; --cell-px: 12px;
  --icon-sm: 16px; --icon-md: 20px; --icon-lg: 24px;
}
:root[data-density="compact"] { --control-h-sm: 24px; --control-h: 28px; --control-h-lg: 32px; --row-h: 32px; --row-h-header: 32px; --cell-px: 8px; --spacing-card: 12px }
@media (pointer: coarse) { :root { --control-h: 40px; --control-h-lg: 44px; --row-h: 48px } }
```

Density is a per-user choice (Settings > Appearance), default comfortable. Touch: hit areas reach 44px through `::after` insets, never by changing visible size (keeps the current `controls.css:14` idea).

Breakpoints (Tailwind defaults, plus one): `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`, `3xl 1920`. Behaviour tiers:

| Width | Sidebar | Page | Toolbar | Side panels |
|---|---|---|---|---|
| < 768 | Sheet from left, opened by top bar menu | Gutter 16, single column | Search becomes an icon; filters and secondary actions fold into one "More" menu; primary stays | Full-screen sheet / vaul drawer |
| 768 to 1023 | Icon rail (56px), expands as overlay | Gutter 20 | Secondary actions icon-only | Sheet over content |
| 1024 to 1279 | Expanded (248px) or rail, user choice | Gutter 24 | Full | Sheet over content |
| >= 1280 | Same | Gutter 24, `--width-wide` caps reading content | Full | Record panel inline (`--width-panel`) |

Cards and panels respond to their container, not the viewport: `@container` with Tailwind's container sizes. Card grids use `grid-cols-[repeat(auto-fill,minmax(280px,1fr))]` so the Agents page fills the row instead of leaving half of it empty (`5.png`).

### 4.11 Tier 3: component tokens (examples)

```css
/* src/tokens/components.css */
:root {
  --button-h: var(--control-h); --button-px: 12px; --button-gap: var(--spacing-inline-sm); --button-radius: var(--radius-lg);
  --input-h: var(--control-h); --input-px: 10px; --input-bg: var(--background); --input-line: var(--input); --input-radius: var(--radius-lg);
  --table-row-h: var(--row-h); --table-head-h: var(--row-h-header); --table-cell-px: var(--cell-px);
  --table-head-fg: var(--muted-foreground); --table-row-hover: var(--muted); --table-row-selected: var(--accent);
  --tab-h: 40px; --tab-gap: 24px; --tab-indicator: 2px; --tab-indicator-color: var(--foreground);
  --badge-h: 20px; --badge-px: 8px;
  --card-radius: var(--radius-xl); --card-pad: var(--spacing-card);
  --dialog-radius: var(--radius-2xl); --dialog-w-sm: 400px; --dialog-w-md: 560px; --dialog-w-lg: 720px;
  --sidebar-width: 248px; --sidebar-width-icon: 56px; --sidebar-width-mobile: 288px; --sidebar-row-h: 32px;
  --topbar-h: 48px;
  --kbd-h: 20px; --kbd-px: 6px;
}
```

### 4.12 Tailwind v4 bridge (only tokens exist)

```css
/* src/app/styles/index.css: the single CSS entry */
@layer theme, base, vendor, legacy, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
/* Phase 0 to 4: no preflight (legacy reset stays authoritative). Phase 5: @import "tailwindcss/preflight.css" layer(base); */
@import "tailwindcss/utilities.css" layer(utilities);
@import "tw-animate-css";
@import "../../tokens/primitives.css";
@import "../../tokens/semantic.css";
@import "../../tokens/layout.css";
@import "../../tokens/motion.css";
@import "../../tokens/typography.css";
@import "../../tokens/components.css";
@import "./legacy.css";                 /* every old stylesheet, in today's order, each with layer(legacy) */
@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
  --color-*: initial;  --radius-*: initial;  --shadow-*: initial;  --font-*: initial;  --text-*: initial;  --breakpoint-*: initial;
  --color-background: var(--background);  --color-foreground: var(--foreground);
  --color-card: var(--card);  --color-card-foreground: var(--card-foreground);
  --color-primary: var(--primary);  --color-primary-foreground: var(--primary-foreground);
  /* ... every tier-2 token, including success/warning/info/ai/state-* and sidebar-* */
  --radius-sm: 4px; --radius-md: 6px; --radius-lg: 8px; --radius-xl: 12px; --radius-2xl: 16px; --radius-full: 9999px;
  --shadow-xs: var(--shadow-xs); /* ... */
  --font-sans: var(--font-sans); --font-mono: var(--font-mono);
  --text-title: 20px; --text-title--line-height: 28px; --text-title--font-weight: 600; --text-title--letter-spacing: -0.02em;
  /* ... every role in 4.4 */
  --breakpoint-sm: 640px; --breakpoint-md: 768px; --breakpoint-lg: 1024px; --breakpoint-xl: 1280px; --breakpoint-2xl: 1536px; --breakpoint-3xl: 1920px;
  --spacing: 4px;
  --spacing-inline-xs: 4px; /* ... every role in 4.5 */
}
@utility num { font-family: var(--font-mono); font-variant-numeric: tabular-nums slashed-zero; letter-spacing: -0.01em; }
```

Resetting the namespaces to `initial` means `bg-red-500`, `rounded-3xl`, `shadow-2xl` and `text-[13px]` style shortcuts either do not exist or are caught by lint. Name collisions checked against legacy CSS: none for `--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--chart-*`, `--sidebar-*`. One deliberate overlap: `--font-mono` (legacy mono becomes Geist Mono, an improvement). New feedback tokens avoid the legacy `-bg`, `-text`, `-border` suffixes (`--warning-bg`, `--info-text` and friends stay alive until Phase 5).

**Lint rules that stop raw values**

| Tool | Rule | Effect |
|---|---|---|
| ESLint `eslint-plugin-better-tailwindcss@4.11.0` | `no-unregistered-classes`, `no-unnecessary-arbitrary-value`, `no-restricted-classes` with patterns `\[#`, `\[\d+px\]`, `-\[(rgb|oklch|hsl)`, and spacing steps outside the allowed list | No arbitrary hex/px in className |
| ESLint core | `no-restricted-imports`: `lucide-react`, `iconsax-reactjs`, `@iconify/*` outside `src/components/icons/`; `**/components/ui.jsx`, `**/pages/*` from `src/features/**`; `features/<a>` from `features/<b>` except via `index.ts` | One icon path; no new code on legacy; feature boundaries |
| ESLint core | `no-restricted-syntax` for JSX `style` objects with non `--` keys | Keeps the current code-hygiene rule |
| ESLint `max-lines` | view `.tsx` 300 warn, hook/module 400 warn (godbook `architecture.md` section 2) | Splits monoliths |
| Stylelint `stylelint@18.2.0` + `stylelint-declaration-strict-value` | `color`, `background-color`, `border-color`, `fill`, `stroke`, `box-shadow`, `z-index`, `font-size`, `border-radius`, `gap`, `padding`, `margin` must be `var()`/keyword in `src/**/*.css` except `src/tokens/primitives.css`; `unit-allowed-list` forbids `px` except `1px` borders in component CSS | No raw hex or px outside tier 1 |
| Test | port `tests/tokens.test.mjs` pair list to tier 2 names; extend `tests/code-hygiene.test.mjs` to fail on `.btn` strings in `src/features/**` | Contrast and reuse stay enforced |

### 4.13 Icons: Iconsax Pro

**Consumption: export to a local generated registry, no runtime npm icon dependency.**

1. Source of truth: `src/components/icons/manifest.ts` maps each **Raya semantic name** (today's 125 names plus entity names from `src/ontology.js`) to an Iconsax Pro `{ category, name }` in the **rounded** family. Semantic names stay, so `data-icon` and `tests/icon-ontology.test.mjs` keep working and a glyph can be swapped in one line.
2. Export: once the Iconsax MCP server is connected, a script asks it for `rounded/{linear,bulk,bold}/<category>/<name>.svg` for every manifest entry (about 130 names x 3 variants, about 390 SVGs) into `assets/iconsax/` (committed; license question in section 6). Without the MCP, the same files come from the Iconsax Pro download.
3. Build: `scripts/build-icons.mjs` (replaces the Fluent builder) normalises each SVG (24x24 viewBox, strip width/height, `stroke="currentColor"`/`fill="currentColor"`, keep bulk's secondary `opacity` layer) and writes `src/components/icons/icons.generated.ts` with three maps and a `IconName` union type. Missing name or variant fails the build, as today.
4. Fallback source if Pro export is blocked: the free `iconsax-reactjs@0.0.8` package (same drawing language, about 1,000 icons, different PascalCase names) read at build time only. Never Fluent and Iconsax on the same screen; never the Tesseract icon CDN.

**Icon API**

```tsx
// src/components/icons/icon.tsx
type IconSize = "sm" | "md" | "lg";            // 16 | 20 | 24 (tokens --icon-sm/md/lg)
type IconVariant = "linear" | "bulk" | "bold"; // default linear
interface IconProps extends React.SVGProps<SVGSVGElement> {
  name: IconName;            // Raya semantic name, typed from the manifest
  size?: IconSize;           // default "md"
  variant?: IconVariant;     // explicit override
  active?: boolean;          // shorthand: true -> "bulk" (selected nav row, selected tab, on filter chip)
  label?: string;            // set -> role="img" aria-label; unset -> aria-hidden
}
<Icon name="deal" />                                // linear 20
<Icon name="home" active={isCurrent} />             // bulk when current page
<Icon name="pin" variant="bold" size="sm" />        // 16px on-state toggle where bulk's two tones are illegible
<Icon name="warn" size="sm" label="Overdue" />
```

House rule encoded: linear by default; `bulk` for selected/active state of navigation, tabs and toggled chips; `bold` only for on-state glyphs at 16px (pinned, starred) where bulk is unreadable. One `<svg>` per icon (today renders two), `data-icon={name}` and `data-variant` kept for tests. shadcn components generated with `lucide-react` imports are rewritten to `<Icon>` on install (checklist item in Phase 2; ESLint blocks `lucide-react`).

**Mapping: today's names (src/icons.jsx via scripts/build-icons.mjs) to Iconsax Pro rounded.** Category/name pairs verified against the Pro catalog names; rows marked "glyph check" have the right name but need a visual check through the MCP before sign-off.

| Raya name (uses) | Fluent today | Iconsax Pro | Note |
|---|---|---|---|
| home | home | essential/home-2 | |
| search (21) | search | search/search-normal | |
| bell (3) / notification | alert | notifications/notification | |
| handshake, opps (deal entity) | handshake | essential/briefcase | No handshake in Pro rounded; `hand/handtohand` is the alternative, glyph check |
| building, accounts (company) | building | building/building | |
| orgs | building-multiple | building/buildings-2 | |
| people (person) | people | users/profile-2user | |
| personAdd (lead) | person-add | users/user-add | |
| user | person | users/user | |
| role | contact-card | business/personalcard | |
| agents (agent) | bot | ai/ai-chatbot | |
| botAdd | bot-add | ai/ai-add | glyph check |
| botSparkle | bot-sparkle | ai/ai-sparkle | |
| spark (43, Raya mark, AI) | sparkle | support-like-question/magic-star | |
| brain (skill) | brain-circuit | ai/ai-thinking | glyph check |
| flow (automation) | flow | ui-design/flow | |
| loop (job) | arrow-repeat-all | arrow/repeat | |
| artifact | document-data | content-edit/document-text-2 | |
| bookOpen (knowledge) | book-open | school-learning/book-open | |
| connectors | plug-connected | energy/plug | glyph check |
| apps | data-bar-vertical | business/chart | |
| calendar (event) | calendar-ltr | time/calendar | |
| agenda | calendar-agenda | time/calendar-tick | |
| meet (meeting) | video | video-audio-image/video | |
| signals | communication | business/signal | |
| signal | arrow-trending | business/trend-up | |
| task (3) | checkmark-circle | content-edit/task-square | Fluent reused checkmark-circle for task and checkCircle; split now |
| checkCircle (32, approval) | checkmark-circle | essential/tick-circle | |
| check (57) | checkmark | arrow2/check-mark---tick | |
| history (activity) | history | arrow/reverse-time-arrow | |
| chat (thread) | chat | emails-messages/message-text | |
| newChat | chat-add | emails-messages/message-add | |
| reply | chat-multiple | emails-messages/messages-2 | |
| mail (email) | mail | emails-messages/sms | |
| unread | mail-unread | email/unread-mail | |
| inbox | mail-inbox | emails-messages/direct-inbox | |
| compose | compose | emails-messages/sms-edit | |
| send | send | essential/send-2 | |
| call | call | call/call | |
| ribbon (attendance) | ribbon | school-learning/award | |
| gear (settings) | settings | settings/setting-2 | |
| brief | weather-sunny | weather/sun | |
| plus (60) | add | essential/add | |
| minus | subtract | essential/minus | |
| x (36) | dismiss | arrow2/close | Plain X everywhere: chips, clear, close |
| chev (29) | chevron-down | arrow2/down | glyph check |
| chevUp | chevron-up | arrow2/up | glyph check |
| right (49) | chevron-right | arrow2/right | glyph check |
| prev | chevron-left | arrow2/left | glyph check |
| left (back) | arrow-left | arrow/arrow-left3 | Same back glyph as HMS |
| arrowR (23) | arrow-right | arrow/arrow-right | |
| up / down | arrow-up / arrow-down | arrow/arrow-up / arrow/arrow-down | |
| dotsH (10) | more-horizontal | settings/3-dots-more | One kebab glyph |
| dots (5) | more-vertical | settings/3-dots-more | Drop vertical; one menu glyph app-wide |
| menu | navigation | essential/menu-burger | |
| sidebar / sidebarOpen | panel-left-contract/expand | programming/sidebar-left | `active` when expanded |
| edit (19) | edit | content-edit/edit-2 | |
| trash (15) | delete | essential/trash | |
| copy (13) | copy | design-tools/copy | |
| dup | copy | ui-design/duplicate | Distinct from copy |
| upload (13) | arrow-upload | arrow/upload-arrow | |
| download | arrow-download | arrow/download-arrow | |
| link (open external) | open | arrow/export | glyph check |
| chain (link) | link | type-paragraph-character/link-2 | |
| fLink | people-link | type-paragraph-character/link-circle | |
| refresh (10) | arrow-counterclockwise | arrow/refresh-arrow | Same as HMS |
| sync (6) | arrow-sync | essential/data-transfer | |
| undo (8) | arrow-undo | arrow/undo-arrow | |
| enter | arrow-enter-left | arrow/enter-arrow | |
| filter (8) | filter | essential/filter | |
| tune | options | grid/slider-horizontal | |
| column (Columns menu) | column-triple | grid/row-vertical | glyph check |
| pipeline (Board view) | board | grid/left-bar-grid | glyph check |
| sheet (Table view) | table | grid/grid-6 | glyph check |
| expand | arrow-expand | grid/maximize-4 | |
| drag | re-order-dots-vertical | custom 6-dot glyph | No Pro equivalent; justified exception (like Tesseract rubric) |
| lock (23) | lock-closed | security/lock | |
| shield (7) | shield | security/shield-tick | |
| key | key | security/key | |
| info (35) | info | essential/info-circle | |
| help | question-circle | support-like-question/message-question | |
| warn (19) | warning | essential/warning | |
| lightbulb (7) | lightbulb | notifications/lamp-on | |
| clock (9) | clock | time/clock | |
| alarm | clock-alarm | essential/alarm | |
| hourglass | hourglass | time/hourglass | |
| checklist | task-list-square-ltr | content-edit/clipboard-tick | |
| notes | notebook | content-edit/note-2 | |
| file (15) | document-text | content-edit/document-text | |
| form | form | essential/form | |
| record | database | programming2/database | |
| source | flow | programming/1-way-data | glyph check |
| webhook | cloud-flow | computers-devices-electronics/cloud-connection | |
| journey (6) | branch | programming/hierarchy-2 | glyph check |
| code | code | programming/code | |
| vault | archive | archive/archive | |
| wallet (4) | wallet | money/wallet-2 | |
| amount | money | money/money-2 | |
| star | star | support-like-question/star | `bold` when starred |
| pin | pin | essential/pin | `bold` when pinned |
| flag | flag | essential/flag | |
| tag | tag | money/tag | glyph check |
| bolt (6) | flash | essential/flash | |
| play / pause / stop | play / pause / stop | video-audio-image/play, pause, stop-circle | |
| movie | video-clip | video-audio-image/video-play | |
| mic | mic | essential/microphone-2 | |
| speaker | speaker-2 | video-audio-image/volume-high | |
| thumbUp / thumbDown | thumb-like / thumb-dislike | business/thumbsup, business/thumbsdown | |
| globe | globe | location/global | |
| screen | desktop | computers-devices-electronics/monitor | |
| metrics | pulse | business/activity | |
| news (What's new) | megaphone | essential/gift | No megaphone in Pro rounded |
| logout | sign-out | arrow/logout | |
| toggleIc | toggle-right | settings/toggle-on | |
| fText / fNumber / fSelect / fCheck | text-t / number-symbol / chevron-circle-down / checkbox-checked | type-paragraph-character/text, programming/hashtag, arrow/arrow-circle-down, essential/tick-square | Field-type icons |
| function | math-formula | money/math | glyph check |
| linkedin | share | brand logo from `logos.generated.js` | Brands are logos, not icons |

### 4.14 Recommended stack

| Piece | Choice (pin exact versions at install) | Why |
|---|---|---|
| React | upgrade 18.3.1 to 19.2.x | Current shadcn components drop `forwardRef` and rely on React 19 ref-as-prop; on 18, `asChild` triggers (Tooltip on Button) silently lose refs. `@xyflow/react` 12 and `recharts` 3 support 19 |
| Language | TypeScript 5.9.3 for all new files, `allowJs: true`, `strict: true`, `checkJs: false` | Variant props (cva), the `IconName` union and token names become compile-time checked; old `.jsx` keeps running untouched. TS 7 is too new for the eslint ecosystem |
| Styling | `tailwindcss` + `@tailwindcss/vite` 4.3.x (peer: Vite ^5.2, fine on 5.4.11) | CSS-first config, `@theme inline`, container queries built in |
| Components | `shadcn@4.24.1` CLI, style `new-york`, `cssVariables: true`, `tsx: true`, aliases below | Components owned in-repo |
| Primitives | `radix-ui@1.8.3` (unified), `class-variance-authority@0.7.1`, `clsx@2.1.1`, `tailwind-merge@3.7.3`, `tw-animate-css@1.4.0` | shadcn defaults |
| Overlays and inputs | `cmdk@1.1.1` (Command), `sonner@2.0.8` (toasts with Undo, pause on hover), `vaul@1.1.2` (mobile bottom sheet), `react-day-picker@9.14.0` + `date-fns@4.4.0` (Calendar) | shadcn's own dependencies |
| Tables | `@tanstack/react-table@8.21.3` | shadcn data-table pattern targets v8; v9 is a fresh major |
| Keyboard | `tinykeys@4.0.1` behind `src/lib/keymap.ts` | 1 KB, sequences (G then D) like today's `Shortcuts.jsx` |
| Charts | keep `recharts@3.10.1` under shadcn `chart` styling | Check shadcn chart's Recharts 3 compatibility at install |

`components.json`:

```json
{ "style": "new-york", "tsx": true, "rsc": false,
  "tailwind": { "css": "src/app/styles/index.css", "cssVariables": true, "baseColor": "neutral" },
  "aliases": { "components": "@/components", "ui": "@/components/ui", "utils": "@/lib/utils", "lib": "@/lib", "hooks": "@/hooks" },
  "iconLibrary": "none" }
```

Path aliases (`vite.config.js` `resolve.alias` and `tsconfig.json` `paths`): `@/*` to `src/*`, plus `@ui/*` to `src/components/ui/*`, `@patterns/*`, `@features/*`, `@tokens/*`.

### 4.15 Folder structure

```
src/
  app/
    App.tsx                  providers + router outlet (replaces App.jsx when the last page moves)
    routes.ts                hash route table: id -> { v2 lazy component, legacy lazy component, flag }
    flags.ts                 ui flags (see 4.16)
    providers/               ThemeProvider (class + data-theme), DensityProvider, TooltipProvider, Toaster, HotkeysProvider
    styles/index.css         the one CSS entry (4.12), legacy.css (layered imports)
  tokens/                    4.1
  components/
    ui/                      shadcn primitives, owned: button.tsx, input.tsx, dialog.tsx ...
    icons/                   icon.tsx, manifest.ts, icons.generated.ts, brand-logo.tsx
    patterns/                Raya composites built only from ui/ + icons/ (section 5)
    *.jsx, ui.jsx            LEGACY, untouched until each is replaced, then deleted
  layouts/
    app-shell.tsx            SidebarProvider + Sidebar + main column
    sidebar/                 app-sidebar.tsx, sidebar-config.ts, sidebar-routes.ts, nav-user.tsx, nav-recents.tsx
    top-bar.tsx
    page/                    list-page.tsx, detail-page.tsx, board-page.tsx, settings-page.tsx, chat-page.tsx (archetype scaffolds)
  features/
    home/ agents/ deals/ companies/ people/ events/ automations/ knowledge/ artifacts/ connectors/ notifications/ settings/ chat/ records/
      <feature>/pages/ components/ hooks/ index.ts   (index.ts is the only cross-feature import surface)
  lib/                       utils.ts (cn), format.ts (money, number, dates), keymap.ts, announce.ts, storage.ts
  hooks/                     use-media-query.ts, use-hotkey.ts, use-local-storage.ts, use-foot-space.ts
  pages/, styles/, styles.css   LEGACY until Phase 5
  *.js domain modules (crm.js, deals.js, store.jsx ...)   untouched; move to src/domain/ only when a file is edited anyway
```

No mass `git mv` of legacy files (godbook: move a file only when editing it). `src/components/ui/` and `src/components/ui.jsx` can coexist: extension resolution picks `ui.jsx` for legacy `../components/ui` imports and shadcn imports use `@/components/ui/<name>`; ESLint stops new code from importing `ui.jsx`.

### 4.16 Migration strategy (prototype keeps running)

| Phase | What | Visual change | Verify with |
|---|---|---|---|
| 0. Plumbing | React 19; TS config; Tailwind v4 plugin; move every CSS import from `main.jsx:5-46` and `pageStyles.js` into `src/app/styles/legacy.css` as `@import "...css" layer(legacy)` in the same order; `@xyflow/react/dist/style.css` (`AutomationMap.jsx:10`) into `layer(vendor)` before legacy; declare layer order; Tailwind theme + utilities only, no preflight | None. Unlayered legacy (`* { margin:0; padding:0 }`, `styles.css:281`) would otherwise beat every Tailwind utility, so this step is mandatory | `node tests/colour-snapshot.mjs before` / `after` then `--diff`; same with `tests/layout-snapshot.mjs`; `npm test` (all 14 suites in `tests/run.mjs`); `npm run density` |
| 1. Tokens | Add `src/tokens/*` and the `@theme inline` bridge. Fonts swapped (Manrope, Geist Mono). Legacy `--font` and `--font-mono` re-pointed to the new stacks | Font only | Port `tests/tokens.test.mjs` to tier 2 pairs; truncation sweep (`tests/sweep.test.mjs`) at 1440 and 390 |
| 2. Primitives | `shadcn add` the list in section 5.1; restyle to tokens; swap lucide for `<Icon>`; build the Iconsax registry; new `#/ds` route showing every primitive, state, variant, both themes, both densities (replaces `#/tokens`, `pages/Tokens.jsx`) | None on existing pages | New `tests/ds.test.mjs`: axe on `#/ds`, focus ring walk, Esc/focus return per overlay, every variant at 32/28 heights |
| 3. Shell | `layouts/app-shell.tsx` with the new sidebar and top bar behind `flags.shell` (default off). Legacy pages render inside the new `<main>` | Shell only when flag on | `flows`, `tabs-jump`, `a11y`, `focus-rings` with flag on and off |
| 4. Pages | One page per PR behind `flags.pages.<id>`. Order: Agents, Deals (table, board, toolbar, filters), Companies list and record, Home, Notifications sheet, Events, Automations, Knowledge, Artifacts, Connectors, Settings, chat thread. Each PR: godbook parity checklist (every tab, filter, column, row action, shortcut, empty state kept), then its tests updated | Per page | `node tests/run.mjs flows sweep a11y controls system tabs-jump agents-happy flows-records flows-work flows-data` with the page flag on; layout snapshot for that route |
| 5. Delete | All flags on for a full test cycle: delete legacy CSS, `ui.jsx`, Fluent icons, `@layer legacy`, `pageStyles.js`; enable Tailwind preflight; remove flags | Reset differences only | Full `npm test`, palette audit, colour snapshot |

Flags: `src/app/flags.ts` reads `localStorage.raya_ui` (JSON) and `?ui=` in the hash query (like the existing `prompt` handling in `main.jsx:51-60`), e.g. `#/deals?ui=shell,deals`. Tests set the flag through the URL.

Test coupling: the suites use about 1,197 distinct class selectors (`.modal` 92 times, `.menu` 49, `.toast` 29, `.page-hero` 24). Do not fake legacy classes on new components. Add role-first helpers to `tests/lib.mjs` (`sel.dialog = '[role=dialog], .modal'`, `sel.menu = '[role=menu], .menu'`, `sel.toast = '[data-sonner-toast], .toast'`, `sel.pageHeader = '[data-slot=page-header], .page-hero'`) so both generations pass during migration, and move each page's selectors to roles and `data-slot` in the PR that moves the page. Rules that change on purpose and need their tests updated: `tests/system.test.mjs` type scale (adds 13/18, 13/20, 28/36, mono roles) and 40px page margin (becomes 24px); `tests/lines.test.mjs` (2px tab indicator, see Open questions); `tests/palette-audit.mjs` palette list; `tests/component-reuse.test.mjs` points at `components/ui` and `components/patterns`.

---

## 5. Component needs

### 5.1 shadcn primitives (`src/components/ui/`)

button, button-group, input, input-group, textarea, label, field, select, command, combobox (popover + command), dropdown-menu, context-menu (row right-click), popover, hover-card (person and company preview), tooltip, dialog, alert-dialog, sheet, drawer (vaul, phones), tabs, toggle, toggle-group, switch, checkbox, radio-group, badge, avatar, card, item, separator, scroll-area, skeleton, spinner, progress, table, calendar, breadcrumb, sidebar, kbd, empty, collapsible, accordion, resizable (inline side panel), sonner, chart.

Button variants (cva): `default` (primary, one per view), `secondary`, `outline`, `ghost`, `link`, `destructive`; sizes `sm` 28 / `md` 32 / `lg` 36 / `icon-sm` 28 / `icon` 32; props `loading`, `disabledReason` (renders a tooltip on a disabled control), `shortcut` (renders `<Kbd>` in the tooltip and sets `aria-keyshortcuts`).

### 5.2 Raya patterns (`src/components/patterns/`)

| Pattern | Built from | Replaces |
|---|---|---|
| `PageHeader` (title, subtitle, actions with overflow "More", back, breadcrumb) | button, dropdown-menu, breadcrumb | `PageHead.jsx`, `.page-hero`, `.topbar` |
| `PageTabs` (line tabs with icon, count, overflow menu) | tabs, badge, dropdown-menu | `Tabs` line variant, `SectionTabs.jsx`, `ModuleTabs.jsx` |
| `Toolbar` (search, filter trigger, sort, view switch, actions; folds by container width) | input-group, button, toggle-group, dropdown-menu | Deals toolbar rows (`8.png`) |
| `FilterBuilder` (field, operator, value, AND/OR groups, nested one level) + `ActiveFilters` chips with Clear all | popover, command, select, calendar, badge | `ViewControls` in `RecordViews.jsx` |
| `SavedViews` (view pills, star, Save view) | toggle-group, dropdown-menu | `ViewTabs` |
| `DataTable` (sort, select, column visibility, sticky header and first column, row actions, footer aggregates, density) | table, checkbox, dropdown-menu, TanStack | `DataTable.jsx`, parts of `RecordTable.jsx` |
| `RecordGrid` (inline edit cells) | DataTable + field editors | `RecordTable.jsx` |
| `BoardColumn`, `BoardCard` | card, badge, `Num` | `Board` in `RecordViews.jsx` |
| `BulkActionBar` | button-group | `BulkBar` |
| `SectionHeader` (title, count, action) | | `SectionLabel` |
| `ListCard`, `ListRow` | card, item | `List.jsx` |
| `CardGrid` (auto-fill minmax 280px) | card | `Cards.jsx` `CardGrid` |
| `StatTile`, `KpiStrip` | card, `Num` | `.kpis`, record hero stats |
| `EmptyState` (kinds empty, filtered, error, first-run) | empty, button | `Empty`, `TableEmpty` |
| `StatusBadge` (tone map: neutral, info, success, warning, destructive, ai) | badge | `.crm-field-pill.tone-*`, stage pills |
| `StatusDot` (agent states 4.3) | | `StateDot` in `Face.jsx` |
| `AgentAvatar` (face + state dot) | avatar, StatusDot | `Face.jsx` (keep its drawing) |
| `RecordHeader` (avatar/logo, name, type badge, facts row, actions) | avatar, badge, button | `RecordHero.jsx` |
| `PropertyList` (label/value rows, edit in place, provenance mark) | field editors, tooltip | record side "Details" card |
| `SideSheet` (sizes 400/560/720/960, header grammar, max 2 CTAs + More) | sheet | `SidePanel.jsx`, approvals drawer |
| `ConfirmDialog` + `useConfirm()` | alert-dialog | `BlastConfirm`, `TurnOn` confirm, `DisconnectConfirm` |
| `DialogShell` (sizes sm/md/lg, footer slot, dirty-close guard) | dialog | `Modal` (72 uses) |
| `CommandPalette` (Cmd/Ctrl K, recents, entities, actions) | command, dialog | `GlobalSearch.jsx` |
| `ShortcutSheet` + `Kbd` + `ShortcutHint` | dialog, kbd, tooltip | `Shortcuts.jsx` |
| `IconTip` (tooltip for icon-only controls) | tooltip | 508 native titles |
| `TruncatedText` (tooltip only when truncated) | tooltip | native titles on truncation |
| `Num`, `Money`, `RelativeTime` | `num` utility, `lib/format.ts` | `money` in `ui.jsx:582` |
| `CopyField`, `SaveBar`, `TagInput` | input-group, button, command, badge | `CopyField`, `SectionSave`, `PillPicker` |
| `Meter`, `ProgressRing` | progress | `Meter`, `Ring.jsx` |
| `ApprovalItem`, `ChangeDiff` (before, arrow, after, source quote, Approve/Reject) | card, button, badge | `ReviewTable.jsx`, `Suggestion.jsx`, `ApprovalCard.jsx` (`7.png`) |

### 5.3 Shell (`src/layouts/`)

**Sidebar**, after HMS (`radt-frontend/src/layouts/Dashboard/sidebarMenuConfig.js`, `sidebarRouteUtils.js`, `SidebarSection.jsx`): config-driven, route-derived selection, never hand-maintained `on` classes.

```
Expanded (248px)                         Collapsed rail (56px)
+--------------------------------+       +------+
| [R] Raya workspace  v   [<|]   |       | [R]  |
| [/] Search            Cmd K    |       | [/]  |  hover: tooltip "Search  Cmd K"
|                                |       |      |
| [h] Home                       |       | [h]  |
| [b] Inbox                  15  |       | [b]• |  count becomes a dot
|                                |       |  --  |
| REVENUE                        |       | [d]  |
| [d] Deals                      |       | [c]> |  hover: flyout with children
| [c] Companies              v   |       | [e]  |
|     People                     |       |  --  |
|     Leads                      |       | [a]  |
| [e] Events                     |       | [f]  |
| AGENTS                         |       |  --  |
| [a] Agents                     |       | [k]  |
| [f] Automations                |       | [t]  |
| LIBRARY                        |       |      |
| [k] Knowledge                  |       |      |
| [t] Artifacts                  |       |      |
| RECENT                    v    |       |      |
|   Prep for Acme review         |       |      |
| ------------------------------ |       |------|
| [p] Connectors                 |       | [p]  |
| [g] Settings                   |       | [g]  |
| (B) Ben                    ^   |       | (B)  |
+--------------------------------+       +------+
```

- Primitive: shadcn `Sidebar` with `collapsible="icon"`, `SidebarProvider` persisting to `localStorage` key `raya_sidebar` (the existing per-browser choice), toggle `Cmd/Ctrl + B` (shadcn default; not in the godbook's reserved list) plus the header button.
- `sidebar-config.ts`: groups `{ id, label?, items: [{ id, label, icon, path, badge?, children?, feature? }] }`, built from `src/ia.js` so nav and IA never drift; custom objects append as children of Companies (today's `customRows` in `Shell.jsx:199`).
- `sidebar-routes.ts`: `findActiveItem(pathname)`, `itemOwnsPath(item, pathname)`, unit-tested like `sidebarRouteUtils.test.js`.
- Row: 32px (`--sidebar-row-h`), 20px icon, `text-body` 500; current page = `--sidebar-accent` fill, `--sidebar-accent-foreground` text and `Icon active` (bulk); hover = `--sidebar-accent` fill only; counts in `text-meta` (Manrope, tabular).
- Rail: icon centred, tooltip with label + shortcut, parents open a hover flyout (HMS keeps a hover flyout, justified in Tesseract `qa-rubric.md`), counts become a 6px dot, Recent group hidden.
- Widths by tier (4.10). Phones: sheet.

**Top bar** (48px, `--z-topbar`): breadcrumb or page title on detail pages, global search trigger, notifications, record pager on detail pages; lives in the shell so every page has one.

### 5.4 Component mapping: current to new

`ui.jsx` exports (91 importers):

| Current | Uses | New | Location | Notes |
|---|---|---|---|---|
| `useFootSpace` | | hook | `hooks/use-foot-space.ts` | Composer overlap |
| `useMedia` | | hook | `hooks/use-media-query.ts` | |
| `useDialogFocus` | | removed | | Radix handles trap and return |
| `Modal` | 72 | Dialog + `DialogShell` | `ui/dialog`, `patterns/dialog-shell` | Sizes sm/md/lg, foot slot, dirty-close guard |
| `BlastConfirm` | | AlertDialog + `ConfirmDialog` | `patterns/confirm-dialog` | `useConfirm()` |
| `Select` | 120 | Select; Combobox when searchable | `ui/select`, `patterns/combobox` | |
| `Menu` | 42 | DropdownMenu | `ui/dropdown-menu` | Disabled items keep a reason |
| `MoreMenu` | 25 | DropdownMenu + `RowActions` | `patterns/row-actions` | One kebab glyph |
| `Tabs` | 20 | Tabs | `ui/tabs`, `patterns/page-tabs` | Line and pill variants |
| `Toggle` | 46 | Switch | `ui/switch` | |
| `Avatar` | 14 | Avatar | `ui/avatar` | Keep the name-hash tone (6 tones) |
| `Logo` | | `BrandLogo` | `components/icons/brand-logo` | `logos.generated.js` |
| `Rich` | | `RichText` | `features/chat/components` | |
| `cssVars` | | removed | | Tailwind + data attributes |
| `SettingsSection` | | `SettingsSection` | `features/settings/components` | On `SectionHeader` |
| `SectionSave` | | `SaveBar` | `patterns/save-bar` | Sticky, Cmd/Ctrl S |
| `CopyField` | | `CopyField` | `patterns/copy-field` | |
| `Segmented` | 24 | ToggleGroup | `ui/toggle-group` | |
| `PillPicker` | | `TagInput` | `patterns/tag-input` | |
| `SectionLabel` | | `SectionHeader` | `patterns/section-header` | |
| `TableEmpty`, `Empty` | 33 | Empty + `EmptyState` | `ui/empty`, `patterns/empty-state` | |
| `useDictation` | | hook | `features/chat/hooks` | |
| `Composer` | | `Composer` | `features/chat/components` | input-group + textarea |
| `Choices` | | `Choices` | `features/chat/components` | radio-group / checkbox |
| `money` | | `formatMoney`, `<Money>` | `lib/format.ts`, `patterns/num` | Mono |
| `Meter`, `MeterStack` | | Progress + `Meter` | `ui/progress`, `patterns/meter` | |

Component files:

| Current | New | Location |
|---|---|---|
| `Shell.jsx` (Sidebar, UserMenu, Logo, Thread, navFor) | AppShell, AppSidebar, NavUser, ChatThread | `layouts/`, `layouts/sidebar/`, `features/chat/` |
| `PageHead.jsx` (38 uses) | `PageHeader` | `patterns/page-header` |
| `SectionTabs.jsx`, `ModuleTabs.jsx` | `PageTabs` | `patterns/page-tabs` |
| `SettingsNav.jsx` | SettingsNav | `features/settings/components` |
| `GlobalSearch.jsx` | `CommandPalette` | `patterns/command-palette` |
| `Shortcuts.jsx` | keymap + `ShortcutSheet` | `lib/keymap.ts`, `patterns/shortcut-sheet` |
| `DataTable.jsx` (11 importers) | `DataTable` | `patterns/data-table/` |
| `RecordTable.jsx` | `RecordGrid` | `features/records/components` |
| `RecordViews.jsx` (ViewTabs, ViewControls, BulkBar, Board, NameModal, MergeModal, NewRecordModal, FormView, RecordTabs, Emails/Meetings/Notes/Tasks/Files tabs, AiChip, StageGateModal) | `SavedViews`, `FilterBuilder`, `BulkActionBar`, `BoardColumn`, dialogs, record tab panels | `patterns/*`, `features/records/*` |
| `RecordHero.jsx` | `RecordHeader` | `patterns/record-header` |
| `CrmField.jsx` | FieldValue, FieldInput | `features/records/fields/` |
| `List.jsx` (9) | `ListCard`, `ListRow` | `patterns/list-card` |
| `Cards.jsx` | `CardGrid`, `ActionCard` | `patterns/card-grid` |
| `Charts.jsx` | chart wrappers | `patterns/charts/` on `ui/chart` |
| `SidePanel.jsx` | `SideSheet` | `patterns/side-sheet` |
| `ReviewTable.jsx` (Notifications bell, Approvals drawer, Activity page) | NotificationsSheet, `ApprovalItem` | `features/notifications/`, `patterns/approval-item` |
| `Notifications.jsx` | updates feed | `features/notifications/` |
| `Suggestion.jsx` (16), `ApprovalCard.jsx`, `Outputs.jsx`, `DraftWhy.jsx`, `Reasoning.jsx`, `Grounding.jsx`, `Insights.jsx` | `ChangeDiff`, `ApprovalItem`, agent output cards | `patterns/`, `features/agents/components/` |
| `Face.jsx` (55 uses), `AgentState.jsx` | `AgentAvatar`, `StatusDot`, AgentStateChip | `features/agents/components`, `patterns/status-dot` |
| `Ring.jsx` | `ProgressRing` | `patterns/progress-ring` |
| `PageGuard.jsx` | RouteBoundary, NotFound, PageSkeleton | `app/` + `ui/skeleton` |
| `Share.jsx` | ShareDialog | `patterns/share-dialog` |
| `Invite.jsx` | InviteDialog | `features/settings/` |
| `ConnectSheet.jsx` | ConnectSheet | `features/connectors/` |
| `Sync.jsx` (SyncToast) | sonner toast + SyncPanel | `features/connectors/` |
| `TurnOn.jsx` | `useConfirm` | `features/automations/` |
| `RecentChats.jsx` | NavRecents | `layouts/sidebar/` |
| `RailPanels.jsx` (What's new, Help) | sheets from the user menu | `features/settings/` |
| `ComposerPlus.jsx` | DropdownMenu + file chips | `features/chat/` |
| `OrgTree.jsx` | OrgTree | `features/companies/` |
| `WeekCalendar.jsx` | WeekCalendar | `features/events/` |
| `AutomationMap.jsx` (React Flow) | AutomationCanvas | `features/automations/` |
| `Report.jsx` | ReportBar | `features/artifacts/` |
| `KnowledgeBase.jsx`, `KnowledgeDocs.jsx` | knowledge views | `features/knowledge/` |
| Domain composites ported verbatim, re-skinned with primitives only: `AccountOverview`, `Assist`, `AutoStart`, `Cadence`, `CallScreen`, `DealSignals`, `DealWork`, `EmailCheck`, `FoundInEmail`, `JourneySequence`, `Loop`, `OutboundRun`, `PersonRead`, `Qualify`, `RecordAccess`, `ReplyBar`, `RevOps`, `RfpCard`, `SegmentCard`, `Sending`, `SeqTrigger`, `SideChat`, `SkillRun`, `SlackMention`, `TeamChat`, `UpsellBrief`, `VoiceProfile` | same names | `features/<domain>/components/` |

Toasts: `store.notify` becomes a thin wrapper over sonner (`toast(message, { action: { label: "Undo", onClick } })`), keeping Cmd/Ctrl Z for Undo and pause on hover (today's rules in `docs/design-system.md` section 3).

---

## 6. Open questions (only the owner can answer)

1. **Sidebar colour.** Recommend a light sidebar (`--neutral-50`) in light mode instead of the dark rail the earlier stakeholder chose (`theme.css:33`). Keep dark?
2. **Primary green.** Replace the Peerlist fill `#05A64D` (white 3.20:1) with `#0A7A45` (5.41:1), keeping `#12A660` for the logo and marks. Approved?
3. **AI colour.** Use violet (`--ai`) for "Raya suggests / Raya filled this" provenance, so green keeps meaning success, or keep AI marks green?
4. **Tab indicator.** A 2px foreground underline on the active page tab conflicts with the "1px lines only" rule enforced by `tests/lines.test.mjs`. Allow this one exception?
5. **Iconsax Pro.** Does the licence allow committing about 390 exported SVGs to this repo and shipping them in Vercel builds? Rounded family (recommended) or straight?
6. **Earlier rules.** Do this rebuild's choices override the earlier stakeholder decisions recorded in `docs/design-system.md` (3:1 text contrast floor, Plus Jakarta Sans, 40px page margin, uppercase line tabs, 12px radius everywhere)?
7. **React 19 and TypeScript.** OK to upgrade React and write new code in TypeScript?
8. **Default density.** Comfortable (32px controls, 40px rows) by default, compact as a user setting. Or compact by default for tables?
