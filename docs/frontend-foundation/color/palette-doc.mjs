#!/usr/bin/env node
// Writes PALETTE.md from directions.json + tables/<id>.md (run node build.mjs first). Prose lives here; numbers come from the build.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fmtOklch, contrast, apcaLc } from './detector.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const dirs = JSON.parse(readFileSync(join(HERE, 'directions.json'), 'utf8'));
const J = dirs.find((d) => d.id === 'jamun');
const T = readFileSync(join(HERE, 'tables', 'jamun.md'), 'utf8');
const L = J.light, D = J.dark;
const c = (hex) => `\`${hex}\``;
const worst = (d, mode) => d.summary.cvd.filter((r) => r.kind === 'solid' && r.type !== 'normal' && r.mode === mode).reduce((m, r) => (!m || r.d < m.d ? r : m), null);
const ratio = (a, b) => `${contrast(a, b).toFixed(2)}:1, Lc ${Math.abs(apcaLc(a, b)).toFixed(0)}`;

const cmp = dirs.map((d) => {
  const w1 = worst(d, 'light'), w2 = worst(d, 'dark');
  return `| ${d.name} | ${c(d.light['ai-fg'])} / ${c(d.dark['ai-fg'])} | ${c(d.ramps.neutral[50])} ${c(d.ramps.neutral[500])} ${c(d.ramps.neutral[900])} | ${d.summary.contrastPairs - d.summary.contrastFails.length}/${d.summary.contrastPairs} | ${d.summary.nearCopies.length} (${d.summary.nearCopies.map((n) => n.name).join(', ') || 'none'}) | ${w1.pair} ${w1.type} ${w1.d} / ${w2.pair} ${w2.type} ${w2.d} |`;
}).join('\n');

const md = `# Jamun v1 (base layer; superseded where v2 says so)

Status: v1 recommendation, 7 Dec 2026. v2 keeps v1's khadi neutrals, dark surfaces, Raya green, charts and method; it replaces the semantic colours and the AI colour. Source of truth is the OKLCH spec in \`build.mjs\`; every hex in this file and in \`palette.css\` is generated from it. Board: \`directions.html\` (screenshots \`directions.png\`, \`shots/*.png\`).

## 1. Recommendation: Jamun

1. Keep Raya green as the only brand colour, held at its own hue (OKLCH 150), and give AI its own voice in **jamun**, a deep berry at hue 340 that no agent default palette occupies.
2. Neutrals become a warm **khadi ink** (hue 50 to 56, chroma up to 0.021): paper, not screen-grey, so the product stops looking like slate/zinc shadcn.
3. Status colours are renamed in spirit, not in tokens: **sindoor** red for error, **haldi** turmeric for warning (a light fill with dark ink), a calm **steel blue** for info.
4. Dark mode is its own scale: espresso surfaces from ${c(D.sidebar)} to ${c(D['surface-raised'])}, off-white text ${c(D.foreground)}, deep fills with off-white text, and lighter, quieter hue tones for text and dots.
5. Every one of the ${J.summary.contrastPairs} text and UI pairs passes WCAG 2.2 and APCA in both modes; ${J.summary.nearCopies.length} chromatic step (${J.summary.nearCopies.map((n) => n.name).join(', ')}, unused by any semantic token) sits under the 0.04 detector bar.

Key values: neutral 50 / 500 / 900 ${c(J.ramps.neutral[50])} / ${c(J.ramps.neutral[500])} / ${c(J.ramps.neutral[900])}; green 500 (mark) ${c(J.ramps.green[500])}, 600 ${c(J.ramps.green[600])}, 700 (primary fill) ${c(J.ramps.green[700])}; AI fg ${c(L['ai-fg'])} light / ${c(D['ai-fg'])} dark; AI solid ${c(L['ai-solid'])} / ${c(D['ai-solid'])}; gradient \`${L['ai-gradient']}\` (dark \`${D['ai-gradient']}\`).

## 2. What was wrong with the current proposal

\`node detector.mjs --current\` (output in \`current-proposal-detector.md\`): **67 of 67** colours in PLAN 4.2, audit 05 4.2 to 4.3 and audit 08 7.2 are within deltaE OK 0.04 of a palette agents copy, and **31 are exact Untitled UI values** (dE 0.000): the whole AI family (\`#7A5AF8\`, \`#6941C6\`, \`#F4F3FF\`, \`#D9D6FE\`, \`#9B8AFB\` are Untitled "Purple" and "Primary"; \`#6172F3\`, \`#8098F9\` are Untitled "Indigo"), all of red, amber and blue (Untitled error, warning, blue), and \`#0A7A45\` sits 0.004 from Untitled success-700. The neutral ramp is Radix slate / Tailwind gray within 0.003 to 0.013. The legacy brand \`#05A64D\` is 0.008 from Tailwind green-600 \`#16A34A\`. \`#3DD68C\` is Radix green-dark-11 exactly. \`src/tokens/\` did not exist when this was written, so the plan documents were the full inventory.

## 3. Method

- **Detector** (\`detector.mjs\`, no dependencies): OKLab and OKLCH conversion, deltaE OK, WCAG 2.x contrast, APCA 0.0.98G-4g, Machado 2009 CVD simulation. 1,353 reference colours: Tailwind v3 (22 families) and v4 / shadcn v4 (OKLCH), shadcn theme and chart tokens (v3 HSL and v4 OKLCH), Radix light and dark (gray, mauve, slate, sage, olive, sand, violet, iris, indigo, blue, teal, grass, green, jade, amber, tomato, red, plum, crimson, pink, cyan), Untitled UI (grays, primary, purple, violet, indigo, blues, cyan, teal, success v3 and v4, green, green light, moss, warning, error, orange, yellow, rose, pink, fuchsia), Material 3 baseline light and dark, Vercel Geist (approximate), Linear \`#5E6AD2\`, Stripe \`#635BFF\`, Anthropic clay, ivory and slate, OpenAI \`#10A37F\`, GitHub Primer and Bootstrap. Pure white and black are excluded.
- **Map first.** Before choosing hues, the free space was mapped (every hue, chroma 0.03 to 0.25, four lightness levels). The references tile almost every saturated region. What is left is the mid-chroma band, and by far the largest empty chromatic region is **berry and magenta, hue 305 to 355**. Muted violet (chroma under 0.10), olive and dusty brown are smaller pockets. That map is why the recommendation is a berry and not another violet.
- **One lightness ladder** for every chromatic ramp: 50 0.972, 100 0.944, 200 0.895, 300 0.835, 400 0.755, 500 0.672, 600 0.570, 700 0.482, 800 0.405, 900 0.322, 950 0.250 (OKLab L), with small documented offsets (green 600 at 0.54 so it carries white text; warning 500 to 600 run lighter, because ochre is naturally light and it keeps warning above green for colour-blind users).
- **Solver.** Each step is authored in OKLCH, then moved to the nearest point (lightness weighted four times) that clears 0.042 from every reference, inside a small box. Chroma may fall freely but rise at most 15%, so escaping a reference never makes a colour louder.
- **Classes.** Near-white tints, near-black shades and anything under chroma 0.06 cannot clear 0.04 at any hue, because every system ships a 50 step and a 950 step. Those are kept on target and judged as a tint band. Neutrals are judged by tint at matched lightness (a/b distance to every reference neutral ramp interpolated to the same L). Green is judged by its own identity band (next point).
- **Green identity band.** Inside hue 146 to 153, no green at button lightness can clear 0.04: Tailwind green, Untitled success and green, Radix green and grass, GitHub and Bootstrap tile it completely. The only greens that clear are a gamut-edge pocket at hue 141 to 145 (\`#1CB43C\`, \`#178A00\`), which read lime and cheap next to \`#05A64D\` (see the board). So green is held at hue 150 with chroma locked, solved to a 0.03 bar where possible, and reported honestly. It is the one fixed input, and it is the only ramp allowed to sit closer than 0.04.

## 4. The three directions

| Direction | AI fg (light / dark) | Neutral 50 / 500 / 900 | Contrast pairs pass | Chromatic near-copies | Worst CVD pair, solids (light / dark) |
|---|---|---|---|---|---|
${cmp}

- **Jamun (recommended).** Berry AI on khadi ink. The berry is near the complement of green, so an AI mark is never mistaken for a brand or success mark, and it sits in the emptiest part of the reference map (AI ramp min 0.042, gradient 0.043). Calm because the chroma is moderate (0.14 at the fg step) and the berry only ever appears as text, a dot, a 1px line or a pale band.
- **Neel.** Indigo-dye AI (hue 282, chroma half of Tailwind indigo) on monsoon grey, with info moved to peacock teal. Clean and safe, but on screen it still reads as "muted periwinkle", the family a reviewer already associates with Linear and Untitled; three AI steps (800, dark border, dark fg) land under 0.04 next to Radix violet and iris. Keep it as the fallback if berry tests badly with buyers.
- **Tamra.** Copper AI on sage ink. The Indian reference is the strongest, but copper sits between haldi warning and red error, collides with error in dark mode for deuteranopes, reads as Claude clay, and forces error toward crimson. The board shows "Suggested" and "Needs you" chips reading as the same family. Rejected. Saffron was not tried as a full direction: saffron with green on white is the national flag.

## 5. Why Jamun

- **Distinctive without being loud.** No SaaS agent default lives at hue 340; the detector and the map agree. Berry with green is a natural pairing (the fruit and its leaves), and the khadi neutral makes the whole product feel printed rather than generated.
- **It keeps the AI rules in PLAN 4.2 and audit 08 section 7 working unchanged**: one family, marks and bands only, never a CTA, never a page tint, one gradient use. Only the hue changes.
- **Separation from everything else that carries meaning.** Brand green (hue 150) and AI (340) are opposite on the wheel; error is sindoor (hue 22 to 40). The dot colours (brand, AI, warning, error, info solids) were picked by an exhaustive colour-blind search over the ramp steps that clear 3:1, so error dots are maroon (L 0.41), AI dots deep berry (L 0.48), green dots deep green, warning dots ochre (L 0.62): they separate by lightness when hue is lost.
- **Indian buyers, global product.** The names are a vocabulary for the team (jamun, khadi, haldi, sindoor), never shown in the UI. Nothing reads as a flag or a festival.

## 6. Usage rules

- **Green.** \`--primary\` is green-700 ${c(J.ramps.green[700])} (white text ${ratio('#FFFFFF', J.ramps.green[700])}). Green-500 ${c(J.ramps.green[500])} is the logo mark only (\`--brand\`, WCAG-exempt as a logo); live dots, "ready" and the focus ring use \`--brand-solid\` / \`--ring\` (green-700, the same deep green as the fill). Green text uses \`--brand-fg\`.
- **Success is the brand green, separated by form.** Primary is a filled action; success is a soft badge (\`--success-soft\` with \`--success-soft-foreground\`) with a check glyph, or a dot with a word. A filled green surface is always an action, never a status.
- **AI.** \`--ai-fg\` for AI labels and the AI mark; \`--ai-solid\` for 6px suggestion dots, dotted underlines and the working dot; \`--ai-bg-subtle\` for chips and the draft header band; \`--ai-border\` for 1px frames; \`--ai-ring\` only inside AI-owned inputs. \`--ai-fill\` and \`--ai-on-fill\` exist for completeness (a solid AI count badge) but audit 08 rule N1 still applies: no AI-coloured buttons.
- **Gradient: one use.** \`--ai-gradient\` is the 1.5px border of the focused Ask composer (and while Raya answers in it), drawn as \`background: linear-gradient(var(--card), var(--card)) padding-box, var(--ai-gradient) border-box\`. It interpolates in OKLCH from jamun to rose-sindoor (a short warm arc, never through blue). Static, never animated. A fallback without \`in oklch\` is in \`palette.css\`.
- **Warning is haldi.** The filled warning control is a light turmeric with dark ink in both modes (a deep amber fill reads as mud). Warning text uses \`--warning-soft-foreground\`, dots use \`--warning-solid\`.
- **Status is never colour-only.** Every state dot sits next to its word, and soft badges carry a glyph (check, !, x, i, AI mark). Colour-blind separation between brand green and haldi under protanopia is the weakest pair (see section 8); the glyph and the word carry it.
- **Placeholder text uses \`--muted-foreground\`** (it is text and needs 4.5:1). \`--foreground-subtle\` is for disabled controls only (advisory 3:1 and Lc 30; WCAG exempts disabled).
- **Focus.** \`--ring\` is drawn as a 2px solid outline with a 2px offset (PLAN 4.2); it clears 3:1 and Lc 45 on every surface in both modes.
- **Dark mode.** Never re-use a light value. Surfaces step up in lightness (sidebar ${c(D.sidebar)} < background ${c(D.background)} < card ${c(D.card)} < popover ${c(D.popover)} < raised ${c(D['surface-raised'])}). Fills are deep (L about 0.5) with off-white text; dots and rings are lighter (L 0.7 to 0.86); hue text is pale and low-chroma (L about 0.82). Body text is ${c(D.foreground)}, not white.
- **Charts.** \`--chart-1\` is Raya green itself (the brand solid). Eight hues are provided with lightness chosen by a colour-blind search, but eight series cannot all separate for dichromats at 3:1 contrast. Use direct labels beyond four series, and never encode meaning in AI berry (audit 08 N6: the chart palette contains no berry).

## 7. Changes to the token contract (for the tokens build)

All PLAN names are kept. Added:
- \`--brand-solid\`, \`--brand-fg\`, \`--brand-soft\`, \`--brand-line\` (green dots, text, surfaces, edges). \`--brand\` narrows to the logo mark.
- Per feedback hue: \`--{success|warning|info|destructive}-solid\` (dots, 3:1), \`-hover\`, \`-ring\`, beside the existing fill, \`-foreground\`, \`-soft\`, \`-soft-foreground\`, \`-line\`.
- \`--ai-fill\`, \`--ai-on-fill\`, \`--ai-bg-subtle-hover\`, \`--primary-hover\`, \`--surface-raised\`, \`--surface-sunken\`.
- \`--state-ready\` now points at \`--brand-solid\` (green-500 is under 3:1 on white).
- \`--control-line\` moves to neutral-600 in light (3:1 on the hover surface too, not only on white).
- Primitive families: \`--neutral-*\` (plus 0, 25, 450, 850 and dark-only \`--neutral-d1\` to \`d12\`), \`--green-*\`, \`--jamun-*\`, \`--red-*\`, \`--amber-*\`, \`--blue-*\`, each with dark-only \`-d-subtle\`, \`-d-subtle-hover\`, \`-d-border\`, \`-d-fill\`, \`-d-fill-hover\`, \`-d-solid\`, \`-d-fg\`; \`--chart-hue-2..8\` and \`--chart-hue-d-2..8\`. \`--violet-*\` and \`--indigo-*\` are retired.

## 8. Files

| File | What |
|---|---|
| \`detector.mjs\` | The generic-palette detector and colour maths (CLI and library) |
| \`build.mjs\` | OKLCH specs for the three directions, solver, semantic mapping, all checks; writes the JSON, tables and CSS |
| \`render.mjs\`, \`shoot.sh\` | Board HTML and headless Chrome screenshots |
| \`palette-doc.mjs\` | Writes this file |
| \`directions.html\`, \`directions.png\`, \`shots/\` | Swatch board with light and dark mocks per direction |
| \`palette.css\` | Drop-in primitives and semantic tokens for Jamun (\`palette-neel.css\`, \`palette-tamra.css\` for the others) |
| \`tables/*.md\` | Full generated tables for every direction |
| \`current-proposal-detector.md\` | Detector run on the current proposal |

Rebuild: \`node build.mjs && node render.mjs && for d in jamun neel tamra; do node render.mjs $d; done && sh shoot.sh && node palette-doc.mjs\`.

## 9. Jamun: full tables (generated)

${T.replace(/^### /gm, '### 9.x ')}
`;
const V2 = JSON.parse(readFileSync(join(HERE, 'directions-v2.json'), 'utf8'));
const T2 = readFileSync(join(HERE, 'tables', 'jamun-v2.md'), 'utf8');
const l2 = V2.light, d2 = V2.dark;
const row2 = (k, note = '') => `| \`--${k}\` | ${c(l2[k])} | ${c(d2[k])} | ${note} |`;
const cvdW = (m) => V2.cvd.filter((r) => r.mode === m && r.type !== 'normal').sort((a, b) => a.d - b.d)[0];
const detMin = (g, f) => V2.det.filter((x) => x.group === g && f(x)).reduce((a, x) => (x.d < a.d ? x : a));
const tessMin = (g) => V2.det.filter((x) => x.group === g).reduce((a, x) => (x.tess.d < a.tess.d ? x : a));
const v2 = `# Jamun v2 (superseded by v3 for neutrals; semantic and AI layers carried into v3)

Status: v2, 7 Dec 2026. Built by \`build-v2.mjs\` on top of Jamun v1 (\`build.mjs\`). Board: \`directions-v2.html\`, screenshot \`shots/jamun-v2.png\` (light and dark side by side). Drop-in CSS: \`palette.css\` (v2; tokens changed since v1 carry a \`/* v2 */\` comment). v1 CSS is kept as \`palette-jamun.css\`.

## What v2 changes, in one screen

| Layer | v1 | v2 |
|---|---|---|
| Neutrals, dark surfaces | Khadi ink, espresso surfaces | **Unchanged.** No clash with Tesseract semantics; the only effect is that Tesseract's lighter text steps fail on the tinted hover surface, so fg moves one step darker (below) |
| Primary | Raya green-700 ${c(l2.primary)} | **Unchanged** |
| Semantic ramps | Invented sindoor, haldi, steel blue | **Tesseract ramps, verbatim**: success \`#10B981\` family, warning \`#F59E0B\` family, error \`#E11D48\` / \`#C8102E\` family, info = Tesseract blue \`#4B4AD5\` family (Tesseract's Alert maps info to blue-600 on blue-50; its Toast keeps info neutral ink, and so does Raya) |
| Semantic dark mode | Tuned sets | New tuned sets per Tesseract hue (Tesseract ships none): subtle, subtle-hover, border, fill, fill-hover, solid, fg |
| AI colour | Jamun berry solids, 2-stop berry to rose gradient | **Raya AI gradient**: berry > orchid > jamun-skin violet, 118deg, OKLCH, three stops inside the box; solids sit at the orchid midpoint (hue ~322 to 332) |
| AI tokens | fg, solid, bg-subtle, border, ring, fill, on-fill, gradient | Same names plus **\`--ai-gradient-fill\`**, **\`--ai-gradient-text\`**, \`--ai-fill-hover\` |
| Toasts | none | \`--toast\`, \`--toast-foreground\`, \`--toast-border\`, \`--toast-{success,warning,destructive,info}-icon\` (Tesseract pattern: dark ink, only the icon is coloured) |

Checks: **${V2.rows} pairs, ${V2.fails.length} fail** (WCAG 2.2 and APCA, both modes, every surface each token can sit on, every gradient stop treated as a solid). Worst colour-blind pair of dots: light ${cvdW('light').pair} ${cvdW('light').type} ${cvdW('light').d.toFixed(3)}, dark ${cvdW('dark').pair} ${cvdW('dark').type} ${cvdW('dark').d.toFixed(3)} (dots always carry a word or glyph).

## Semantic mapping (Tesseract source, Raya deviations marked)

| Role | Tesseract | Raya v2 light | Why it differs |
|---|---|---|---|
| Success text | fg-success = success-700 \`#047857\` | success-700 ${c(l2['success-soft-foreground'])} | same |
| Success fill (white text) | n/a | success-700 ${c(l2.success)} | 600 is 3.8:1 with white |
| Success dot | n/a | success-600 ${c(l2['success-solid'])} | colour-blind search |
| Warning text | fg-warning = warning-600 \`#D97706\` | **warning-800** ${c(l2['warning-soft-foreground'])} | 600 is 3.19:1 on white; 700 is 4.26:1 on Raya's hover surface |
| Warning fill | n/a | warning-400 ${c(l2.warning)} with **dark ink** ${c(l2['warning-foreground'])} | amber cannot carry white text |
| Warning dot | n/a | warning-700 ${c(l2['warning-solid'])} | 500 and 600 fail 3:1 |
| Error text | fg-error = error-500 \`#E11D48\` | **error-600** ${c(l2['destructive-soft-foreground'])} | 500 is 3.98:1 on Raya's hover surface |
| Destructive fill | --destructive \`#C8102E\` | ${c(l2.destructive)} | same |
| Error dot | n/a | error-500 ${c(l2['destructive-solid'])} | colour-blind search |
| Info text and fill | Alert: blue-600 \`#3C3BB5\` on blue-50 | ${c(l2['info-soft-foreground'])} on ${c(l2['info-soft'])}; fill ${c(l2.info)} | same |
| Info toast | neutral ink, no blue | ${c(l2.toast)} with a neutral icon | same |
| Soft badge edge | border-* = 500 (field states) | \`--*-line\` = 200; \`--*-border\` = 500 kept for field validation | 500 is too loud around a pill |

Success and Raya green are now different hues (emerald 163 vs green 150), but still the same family: the v1 rule stands. A filled green surface is an action, success is a soft badge or a dot with a word.

## AI: Raya's own gradient

| Token | Light | Dark |
|---|---|---|
| \`--ai-gradient\` (1.5px strokes: Ask composer, AI card, AI action button) | \`${l2['ai-gradient']}\` | \`${d2['ai-gradient']}\` |
| \`--ai-gradient-fill\` (chips, draft band, count badge) | \`${l2['ai-gradient-fill']}\` | \`${d2['ai-gradient-fill']}\` |
| \`--ai-gradient-text\` (short labels, 12px/700 and up) | \`${l2['ai-gradient-text']}\` | \`${d2['ai-gradient-text']}\` |

Reference, not copied: Tesseract \`linear-gradient(91deg, #d565ea 3.04%, #673aac 66.74%, #1a1994 130.45%)\`. Raya differs in every axis: berry start instead of pink, ends on a deep jamun-skin violet instead of indigo (indigo is Tesseract's info blue, so an AI stroke must never end there), 118deg instead of 91deg, OKLCH instead of sRGB, stops at 0/46/100 inside the box instead of 3/67/130. Every AI colour is at least 0.05 deltaE OK from every Tesseract AI colour (closest: ${tessMin('ai dark').name} dark, ${tessMin('ai dark').tess.d.toFixed(3)} from ${tessMin('ai dark').tess.k}).

| Solid token | Light | Dark |
|---|---|---|
${['ai-fg', 'ai-solid', 'ai-fill', 'ai-fill-hover', 'ai-on-fill', 'ai-bg-subtle', 'ai-bg-subtle-hover', 'ai-border', 'ai-ring'].map((k) => `| \`--${k}\` | ${c(l2[k])} | ${c(d2[k])} |`).join('\n')}

Why the solids moved off berry: Jamun berry (hue 340) sits 30 degrees from Tesseract's rose error (hue 18). Orchid (322 light, 332 dark) is 50 degrees from error and 45 from info blue, so the three never read as one. Berry stays as the gradient's first stop.

**Where the AI colour shows (the user's ask: AI-clickable and AI-representing elements carry it):**
- Suggestion chips: \`--ai-gradient-fill\` background, \`--ai-border\` edge, \`--ai-fg\` text, mark in \`--ai-solid\`.
- AI actions ("Draft with Raya", "Ask about this record"): secondary button with a 1.5px \`--ai-gradient\` stroke and \`--ai-fg\` label. A solid \`--ai-fill\` with \`--ai-on-fill\` is allowed for an AI-scoped confirm ("Apply 3 suggestions"). Primary approve stays green (audit 08 N1).
- Provenance tags ("Made by Raya"): \`--ai-bg-subtle\` pill, mark, label in \`--ai-gradient-text\`.
- Working marks: a ring in \`--ai-gradient\` (or the \`--ai-solid\` dot) next to the word "Working".
- AI cards and drafts: 1.5px \`--ai-gradient\` stroke, header band in \`--ai-gradient-fill\`, title in \`--ai-gradient-text\`; body stays plain \`--foreground\`.
- Never: confirmed data, navigation, status, charts, page tints, animated gradients (audit 08 N3 to N7 unchanged).

**Gradient text rule.** Only for labels of 12px/700 or larger, only on \`--background\`, \`--card\`, \`--popover\`, \`--muted\`, \`--accent\`, \`--sidebar\`, \`--ai-bg-subtle\` or the gradient fill (all checked per stop). The \`.ai-gradient-text\` helper in \`palette.css\` sets \`color: var(--ai-fg)\` first and only clips the gradient where \`background-clip: text\` is supported; forced-colors mode drops it.

## Detector (for information; semantic colours are exempt in v2)

- The Tesseract semantic ramps are themselves stock: success is Tailwind emerald exactly, warning is Tailwind amber exactly, error is Tailwind rose except \`#C8102E\` (0.027 from rose-700). Min distance across the semantic tokens: ${Math.min(...V2.det.filter((x) => x.group.startsWith('semantic')).map((x) => x.d)).toFixed(3)}. That is the price of adopting the TatvaPractice semantics, and it is accepted.
- AI light: every solved stroke, text and solid colour clears 0.042 from the generic set; the pale wash and border tints do not (closest ${detMin('ai light', () => true).name} ${detMin('ai light', () => true).d.toFixed(3)}).
- AI dark: strokes and solids clear 0.04; the pale text-gradient stops and \`--ai-fg\` are tints near Radix plum, Tailwind pink-300 and Material dark-primary (closest ${detMin('ai dark', () => true).name} ${detMin('ai dark', () => true).d.toFixed(3)}).

## v2 tables (generated)

${T2}

---

`;
const V3 = JSON.parse(readFileSync(join(HERE, 'directions-v3.json'), 'utf8'));
const T3 = readFileSync(join(HERE, 'tables', 'jamun-v3.md'), 'utf8');
const l3 = V3.light, d3 = V3.dark;
const r3 = (k, role) => `| ${role} | \`--${k}\` | ${c(l3[k])} | ${c(d3[k])} |`;
const cw3 = (m) => V3.cvd.filter((r) => r.mode === m && r.type !== 'normal').sort((a, b) => a.d - b.d)[0];
const changed3 = Object.keys(l3).filter((k) => typeof l3[k] === 'string' && (l3[k] !== V2.light[k] || d3[k] !== V2.dark[k]));
const v3 = `# Raya v3 (light mode carried into v4; dark neutrals superseded by v4)

Status: v3, 7 Dec 2026. Built by \`build-v3.mjs\` (board \`directions-v3.html\`, screenshot \`shots/jamun-v3.png\`, light and dark side by side). Drop-in CSS: \`palette.css\`; tokens changed since v2 carry a \`/* v3 */\` comment. Earlier versions: v2 below and in \`directions-v2.html\`, v1 in \`palette-jamun.css\`.

## What v3 changes

- **Neutrals.** The warm khadi neutrals are dropped (they read as a pinkish beige background). Light neutrals are the user's reference slate, verbatim: 0 \`#FFFFFF\`, 50 \`#FAFAFB\`, 100 \`#F1F1F5\`, 200 \`#E2E2EA\`, 300 \`#D0D5DD\`, 400 \`#A2A2A8\`, 500 \`#717179\`, 600 \`#545460\`, 700 \`#454551\`, 800 \`#2C2C35\`, 900 \`#171725\` (source: \`tesseract-design-system/src/tesseract-tokens.css\` lines 60 to 70 and the role list at 110 to 146).
- **Dark neutrals** are designed here as the cool counterpart: the hue of slate-900 (OKLCH 284), chroma 0.018 to 0.021 on surfaces, layered by lightness, never warm, with off-white text.
- **Unchanged:** Raya green primary, the AI gradient and AI tokens, the semantic ramps and their dark sets. Everything was re-checked against the new neutrals: **${V3.rows} pairs, ${V3.fails.length} fail** (WCAG 2.2 and APCA, both modes).
- **Adjusted because they failed or no longer fit:** dark \`--primary-hover\` goes deeper (${c(d3['primary-hover'])}) so off-white text holds 4.5:1; the dark error dot moves to ${c(d3['destructive-solid'])} (Lc 45 on the selected row); the dark green dot moves to ${c(d3['brand-solid'])} so it stays apart from the error dot for deuteranopes; toasts become slate-900 in light and the dark raised surface in dark.
- **New neutral role tokens:** \`--heading\`, \`--background-subtle\`, \`--foreground-tertiary\`, \`--foreground-placeholder\`, \`--disabled\`, \`--muted-line\`, \`--selected\`, \`--selected-foreground\`, \`--border-soft\`.

Worst colour-blind pair of dots: light ${cw3('light').pair} ${cw3('light').type} ${cw3('light').d.toFixed(3)}, dark ${cw3('dark').pair} ${cw3('dark').type} ${cw3('dark').d.toFixed(3)}.

## Neutral roles

| Role | Token | Light | Dark |
|---|---|---|---|
${[['Page canvas', 'background'], ['Page subtle (alt sections, tonal backgrounds)', 'background-subtle'], ['Surface (cards)', 'card'], ['Popover, menus', 'popover'], ['Raised', 'surface-raised'], ['Sunken', 'surface-sunken'], ['Surface hover', 'accent'], ['Surface active, selected row', 'selected'], ['Tonal fill (chips, tags, icon tiles)', 'muted'], ['Tonal fill stroke', 'muted-line'], ['Sidebar', 'sidebar'], ['Sidebar current row', 'sidebar-accent'], ['Heading', 'heading'], ['Body', 'foreground'], ['Secondary', 'muted-foreground'], ['Tertiary, meta', 'foreground-tertiary'], ['Placeholder', 'foreground-placeholder'], ['Disabled text', 'foreground-subtle'], ['Disabled fill', 'disabled'], ['Border soft', 'border-soft'], ['Border', 'border'], ['Border strong', 'border-strong'], ['Input edge', 'input'], ['Control edge (checkbox, radio, switch)', 'control-line'], ['Inverse surface', 'surface-inverse'], ['Toast', 'toast'], ['Focus ring', 'ring']].map(([r, k]) => r3(k, r)).join('\n')}

Notes on the reference roles:
- **Placeholder slate-300 fails** (1.47:1 on white), so placeholder uses **slate-500** \`#717179\` (4.84:1 on white, 4.64:1 on slate-50).
- **Tertiary slate-500 fails on slate-100** (4.29:1). Meta text in slate-500 is allowed on white, slate-50 and hover; on tonal slate-100 fills (chips, selected rows, page-subtle) use slate-600 (\`--muted-foreground\`).
- **Disabled slate-200 is a fill.** Disabled text on it is slate-500 (3.75:1, advisory, WCAG exempts disabled); slate-400 on slate-200 is 1.97:1 and is not used for text.
- **Input edge slate-300 is 1.47:1** on white: inputs keep a label and a white fill on the slate-50 canvas as their other cue; checkbox, radio and switch edges use \`--control-line\` slate-500 (4.84:1).
- **Surface hover slate-50 on white is 1.04:1**, a deliberately quiet hover; selection uses slate-100 plus the heading colour, never hover alone.

## Key values

| | Light | Dark |
|---|---|---|
| Canvas / surface / raised | ${c(l3.background)} / ${c(l3.card)} / ${c(l3['surface-raised'])} | ${c(d3.background)} / ${c(d3.card)} / ${c(d3['surface-raised'])} |
| Heading / body / secondary / tertiary | ${c(l3.heading)} / ${c(l3.foreground)} / ${c(l3['muted-foreground'])} / ${c(l3['foreground-tertiary'])} | ${c(d3.heading)} / ${c(d3.foreground)} / ${c(d3['muted-foreground'])} / ${c(d3['foreground-tertiary'])} |
| Border soft / default / strong | ${c(l3['border-soft'])} / ${c(l3.border)} / ${c(l3['border-strong'])} | ${c(d3['border-soft'])} / ${c(d3.border)} / ${c(d3['border-strong'])} |
| Primary (green) | ${c(l3.primary)} | ${c(d3.primary)} |
| AI fg / solid | ${c(l3['ai-fg'])} / ${c(l3['ai-solid'])} | ${c(d3['ai-fg'])} / ${c(d3['ai-solid'])} |
| AI gradient | \`${l3['ai-gradient']}\` | \`${d3['ai-gradient']}\` |

Tokens changed since v2 (${changed3.length}): ${changed3.map((k) => '\`--' + k + '\`').join(', ')}.

## v3 tables (generated)

${T3}

---

`;
const V4 = JSON.parse(readFileSync(join(HERE, 'directions-v4.json'), 'utf8'));
const T4 = readFileSync(join(HERE, 'tables', 'raya-v4.md'), 'utf8');
const l4 = V4.light, d4 = V4.dark;
const changed4 = Object.keys(l4).filter((k) => typeof l4[k] === 'string' && (l4[k] !== V3.light[k] || d4[k] !== V3.dark[k]));
const DROWS = [['Page canvas', 'background'], ['Sidebar', 'sidebar'], ['Page subtle', 'background-subtle'], ['Card', 'card'], ['Popover, menus', 'popover'], ['Raised (toasts, floating)', 'surface-raised'], ['Hover', 'accent'], ['Selected, active', 'selected'], ['Tonal chip fill', 'muted'], ['Tonal chip border', 'muted-line'], ['Sidebar current row', 'sidebar-accent'], ['Border', 'border'], ['Border, opaque twin', 'border-solid'], ['Border soft', 'border-soft'], ['Border strong', 'border-strong'], ['Border strong, opaque twin', 'border-strong-solid'], ['Input edge', 'input'], ['Input edge, opaque twin', 'input-solid'], ['Heading', 'heading'], ['Body', 'foreground'], ['Secondary, tertiary, placeholder', 'muted-foreground'], ['Disabled text', 'foreground-subtle'], ['Disabled fill', 'disabled'], ['Control edge', 'control-line'], ['Toast', 'toast'], ['Toast border', 'toast-border'], ['Inverse surface', 'surface-inverse'], ['Overlay', 'overlay']];
const oklchCell = (v) => (/^#/.test(v) ? fmtOklch(v) : 'translucent');
const v4 = `# Raya v4 (neutrals current; AI gradient superseded by v4.2)

Status: v4, 7 Dec 2026. Built by \`build-v4.mjs\`; board \`directions-v4.html\`, screenshot \`shots/raya-v4.png\` (light and dark side by side). Drop-in CSS: \`palette.css\`; tokens changed since v3 carry \`/* v4 */\`.

## What v4 changes

- **Dark mode is achromatic** (USER-RULES 36): pure neutral black on the shadcn neutral dark base, chroma 0 everywhere, no brown and no blue-grey. Edges are translucent white (borders 10%, soft 6%, inputs and strong 15%) with opaque twins (\`--border-solid\`, \`--border-strong-solid\`, \`--input-solid\`) for places that cannot blend.
- **Light mode is unchanged** (slate, v3). Raya green, the AI gradient, AI tokens and the semantic ramps are unchanged.
- **Re-verified:** ${V4.rows} pairs in both modes, **${V4.fails.length} fail**. No accent token (green, AI, success, warning, error, info, toast icons, rings) failed on the new black surfaces, so none were adjusted.
- **Ruled exception:** dark muted text **#A1A1A1** (as specified) passes WCAG 2.2 AA on every dark surface (5.26:1 on selected to 7.66:1 on the page) but reads APCA **Lc 47 to 51**, under the Lc 60 target for labels (${V4.ruled} pairs). Kept per the ruling. If APCA Lc 60 is required everywhere, the smallest change is \`oklch(0.78 0 0)\` \`#B7B7B7\` (Lc 58.8 to 62.5).
- **Disabled text** is \`#868686\` (oklch 0.62) rather than shadcn's \`#737373\`: \`#737373\` on the \`#262626\` disabled fill is APCA Lc 25.7, under the advisory Lc 30.
- **Hover vs selected** differ by one step: hover \`#262626\` (oklch 0.269), selected \`#2E2E2E\` (oklch 0.30).

## Dark neutral table

| Role | Token | Dark | OKLCH |
|---|---|---|---|
${DROWS.map(([r, k]) => `| ${r} | \`--${k}\` | \`${d4[k]}\` | ${oklchCell(d4[k])} |`).join('\n')}

Tokens changed since v3 (${changed4.length}): ${changed4.map((k) => '\`--' + k + '\`').join(', ')}.

## v4 tables (generated)

${T4}

---

`;
const V42 = JSON.parse(readFileSync(join(HERE, 'directions-v42.json'), 'utf8'));
const l42 = V42.light, d42 = V42.dark;
const aiKeys = ['ai-gradient', 'ai-gradient-fill', 'ai-gradient-text', 'ai-fg', 'ai-solid', 'ai-fill', 'ai-fill-hover', 'ai-on-fill', 'ai-bg-subtle', 'ai-bg-subtle-hover', 'ai-border', 'ai-ring'];
const aiDet = (m) => V42.det.filter((x) => x.group === `ai ${m}`);
const cw42 = (m) => V42.cvd.filter((r) => r.mode === m && r.type !== 'normal').sort((a, b) => a.d - b.d)[0];
const v42 = `# Raya palette

Status: **Raya v4.2**, current recommendation, 7 Dec 2026. v4 neutrals and semantics unchanged; the AI gradient is cooler (USER-RULES 38) and stroke-width tokens are added. Built by \`build-v42.mjs\`; comparison \`ai-gradient-v42.html\` and \`shots/ai-gradient-v42.png\` (v4 vs v4.2, light and dark: 1px AI card stroke, AI chips, gradient text, Ask composer). Drop-in CSS: \`palette.css\` (changes marked \`/* v4.2 */\`).

## AI gradient v4.2

v4 read too pink (berry, orchid, violet). v4.2 keeps berry as the warm anchor and ends on a cool luminous blue, so the stroke moves warm to cool. Interpolated in OKLCH, 118deg, stops at 0 / 46 / 100. The blue end (hue about 252 to 258) sits about 20 degrees off the info blue (hue 276) and much lighter than info text \`#3C3BB5\`; every AI colour is held at least 0.05 deltaE OK from the info blues and the reference AI colours, and at least 0.042 from the stock palettes, so it matches no stock gradient.

| Token | Light | Dark | v4 light (before) |
|---|---|---|---|
${aiKeys.map((k) => `| \`--${k}\` | \`${l42[k]}\` | \`${d42[k]}\` | \`${V42.prev.light[k]}\` |`).join('\n')}

Solids moved from orchid (hue 324 to 332) to the berry-violet bridge (hue about 306 light, 326 dark), so dots and labels sit between the two ends of the gradient.

**Stroke widths** (new): \`--stroke-hairline: 0.5px\` (hairline dividers; one device pixel on 2x screens, so pair it with a 1px fallback where 1x screens matter) and \`--stroke-1: 1px\` (default borders and the AI gradient stroke). The comparison board draws every AI stroke at \`--stroke-1\`.

**Checks:** ${V42.rows} pairs in both modes, ${V42.fails.length} fail (every gradient stop checked as a solid on every surface; ${V42.ruled} pairs are the ruled dark muted text from v4). Dark violet stop raised to stay above APCA Lc 45 on \`#262626\`; the dark AI dot leans orchid (hue 326) so it stays apart from the info dot. Worst colour-blind dot pair: light ${cw42('light').pair} ${cw42('light').type} ${cw42('light').d.toFixed(3)}, dark ${cw42('dark').pair} ${cw42('dark').type} ${cw42('dark').d.toFixed(3)}.

**Detector, new AI colours:**

| Mode | Token | Hex | Nearest stock colour | dE OK | Nearest reference AI or info colour | dE OK |
|---|---|---|---|---|---|---|
${['light', 'dark'].flatMap((m) => aiDet(m).map((x) => `| ${m} | ${x.name} | \`${x.hex}\` | ${x.near} | ${x.d.toFixed(3)} | ${x.tess.k.replace('tesseract ', 'ref ')} | ${x.tess.d.toFixed(3)} |`)).join('\n')}

Stroke and solid colours clear 0.042. The pale ones (wash, border, dark text stops, dark \`--ai-fg\`) are tints and sit near stock pastels, as every tint does.

---

`;
writeFileSync(join(HERE, 'PALETTE.md'), v42 + v4 + v3 + v2 + md);
console.log('wrote PALETTE.md', md.length);
