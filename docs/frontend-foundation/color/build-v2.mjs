#!/usr/bin/env node
// Jamun v2: Tesseract semantic ramps + Raya's own AI gradient, on Jamun's khadi neutrals and Raya green.
// Reads directions.json (Jamun v1 neutrals, dark surfaces, green) and writes directions-v2.json, tables/jamun-v2.md, palette.css.
// node build.mjs (once) && node build-v2.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { oklchToHex, hexToOklab, hexToOklch, contrast, apcaLc, simulateCVD, deltaEOK, nearestRef, fmtOklch, maxChroma, REFS, lchToLab } from './detector.mjs';
// AI colours must stay clear of the generic references (0.04) and of Tesseract's own AI colours (0.05): similar spirit, not a copy.
const TESS_AI_HEX = ['#D565EA', '#673AAC', '#1A1994', '#E08BF0', '#8A5DC2', '#3C3BB5'];
const GEN = REFS.map((r) => r.lab), TAI = TESS_AI_HEX.map(hexToOklab);
const far = (lab, set, bar) => set.every((r) => Math.hypot(lab[0] - r[0], lab[1] - r[1], lab[2] - r[2]) >= bar);
function solveAI([L, C, h]) {
  const c = [];
  for (let l = L - 0.03; l <= L + 0.03 + 1e-9; l += 0.003) for (let k = C * 0.6; k <= C * 1.15 + 1e-9; k += 0.005) for (let hh = h - 12; hh <= h + 12; hh += 1.5)
    c.push([4 * (l - L) ** 2 + (k - C) ** 2 + (((k + C) / 2) * ((hh - h) * Math.PI) / 180) ** 2, l, k, hh]);
  c.sort((a, b) => a[0] - b[0]);
  for (const [, l, k, hh] of c) { if (k > maxChroma(l, hh) + 0.0005) continue; const hex = oklchToHex([l, k, hh]); const lab = hexToOklab(hex); if (far(lab, GEN, 0.042) && far(lab, TAI, 0.05)) return hex; }
  return oklchToHex([L, C, h]);
}
const ai = (L, C, h) => solveAI([L, Math.min(C, maxChroma(L, h)), h]);

const HERE = dirname(fileURLToPath(import.meta.url));
const V1 = JSON.parse(readFileSync(join(HERE, 'directions.json'), 'utf8')).find((d) => d.id === 'jamun');
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const ok = (L, C, h) => oklchToHex([L, Math.min(C, maxChroma(L, h)), h]);

// ---------- 1. Semantic primitives: adopted verbatim from Tesseract (src/tesseract-tokens.css) ----------
const ramp = (s) => Object.fromEntries(s.split(' ').map((h, i) => [STEPS[i], '#' + h]));
const TESS = {
  success: ramp('ECFDF5 D1FAE5 A7F3D0 6EE7B7 34D399 10B981 059669 047857 065F46 064E3B'),
  warning: ramp('FFFBEB FEF3C7 FDE68A FCD34D FBBF24 F59E0B D97706 B45309 92400E 78350F'),
  error: ramp('FFF1F2 FFE4E6 FECDD3 FDA4AF FB7185 E11D48 C8102E 9F1239 881337 4C0519'),
  blue: ramp('EEEEFF D8D8FA B5B4F2 8E8DE8 6C6BDE 4B4AD5 3C3BB5 2E2D96 212077 161558'), // Tesseract info (Alert uses blue-600 fg, blue-50 soft)
};
// Tesseract's own role mapping, for the record (fg / soft / border):
const TESS_ROLES = { success: ['700', '50', '500'], warning: ['600', '50', '500'], error: ['500', '50', '500'], info: ['blue-600 (Alert)', 'blue-50', 'blue-500 at 22%'] };

// ---------- 2. Dark-mode semantic sets: tuned per hue in OKLCH (Tesseract ships no dark values) ----------
// subtle (badge / toast surface), subtleHover, border, fill (deep, carries off-white text) or light fill (warning, dark ink),
// solid (dots and rings, 3:1 and Lc 45 on every dark surface), fg (pale text, Lc 60+).
const darkSet = (h, o) => ({
  subtle: ok(0.272, o.sub, h), subtleHover: ok(0.305, o.sub * 1.2, h), border: ok(0.41, o.bor, h),
  fill: ok(o.fillL ?? 0.5, o.fill, h), fillHover: ok((o.fillL ?? 0.5) + ((o.fillL ?? 0.5) > 0.7 ? 0.05 : -0.045), o.fill, h),
  solid: ok(o.solidL ?? 0.74, o.solid, o.solidH ?? h), fg: ok(o.fgL ?? 0.83, o.fg, o.fgH ?? h),
});
const DARK = {
  success: darkSet(164, { sub: 0.045, bor: 0.075, fill: 0.105, solid: 0.13, solidL: 0.8, fg: 0.105, fgL: 0.85 }),
  warning: darkSet(68, { sub: 0.045, bor: 0.08, fill: 0.15, fillL: 0.8, solid: 0.15, solidL: 0.79, solidH: 74, fg: 0.12, fgL: 0.85, fgH: 80 }),
  error: darkSet(18, { sub: 0.06, bor: 0.1, fill: 0.17, fillL: 0.5, solid: 0.15, solidL: 0.71, fg: 0.095, fgL: 0.82, fgH: 16 }),
  info: darkSet(278, { sub: 0.06, bor: 0.1, fill: 0.15, solid: 0.12, solidL: 0.74, fg: 0.075, fgL: 0.83 }),
};

// ---------- 3. AI: Raya's own gradient (berry -> orchid -> deep violet), solids at the orchid midpoint ----------
// Tesseract AI: linear-gradient(91deg, #d565ea 3.04%, #673aac 66.74%, #1a1994 130.45%), sRGB, pink -> violet -> indigo, the
// indigo end overshooting the box. Raya: 118deg, interpolated in OKLCH, three stops inside the box (0 / 46 / 100), starting on
// Jamun berry (hue 350) and ending on deep violet (hue 294), never reaching indigo, because indigo is Tesseract's info blue.
// Solids sit at the orchid midpoint (hue ~322): 30 degrees from berry was too close to the rose error (hue 18).
const AI_H = { berry: 352, orchid: 324, violet: 294 };
const AI = {
  light: {
    stops: [ai(0.57, 0.18, AI_H.berry), ai(0.52, 0.2, AI_H.orchid), ai(0.38, 0.15, 298)],               // strokes: 3:1+ on every surface; ends on jamun skin
    textStops: [ai(0.48, 0.17, AI_H.berry), ai(0.45, 0.18, AI_H.orchid), ai(0.36, 0.14, 298)],         // gradient text: 4.5:1+ per stop
    fillStops: [ok(0.968, 0.022, AI_H.berry), ok(0.962, 0.026, AI_H.orchid), ok(0.962, 0.024, 300)],
    fg: ai(0.46, 0.17, 326), solid: ai(0.52, 0.2, AI_H.orchid), fill: ai(0.5, 0.19, AI_H.orchid), fillHover: ai(0.44, 0.18, AI_H.orchid),
    subtle: ok(0.966, 0.024, 326), subtleHover: ok(0.945, 0.036, 326), border: ai(0.87, 0.07, 326),
  },
  dark: {
    stops: [ai(0.77, 0.14, AI_H.berry), ai(0.76, 0.14, 332), ai(0.735, 0.13, 300)],
    textStops: [ai(0.84, 0.1, AI_H.berry), ai(0.83, 0.1, 332), ai(0.825, 0.085, 300)],
    fillStops: [ok(0.285, 0.05, AI_H.berry), ok(0.28, 0.055, 330), ok(0.275, 0.055, 300)],
    fg: ai(0.845, 0.09, 330), solid: ai(0.76, 0.14, 332), fill: ai(0.48, 0.15, AI_H.orchid), fillHover: ai(0.44, 0.14, AI_H.orchid),
    subtle: ok(0.28, 0.055, 328), subtleHover: ok(0.315, 0.065, 328), border: ai(0.42, 0.09, 326),
  },
};
const grad = (s, angle = 118) => `linear-gradient(${angle}deg in oklch, ${s[0]} 0%, ${s[1]} 46%, ${s[2]} 100%)`;
const gradSrgb = (s, angle = 118) => `linear-gradient(${angle}deg, ${s[0]} 0%, ${s[1]} 46%, ${s[2]} 100%)`;

// ---------- 4. Semantic tokens ----------
function build(mode) {
  const base = Object.fromEntries(Object.entries(V1[mode]).filter(([k]) => !k.startsWith('ai-gradient-stop'))); // drop v1 check artefacts
  const L = mode === 'light';
  const OFF = V1.dark.foreground, INK = L ? V1.ramps.neutral[950] : V1.neutralDark.d1;
  const t = base;
  // success: Tesseract emerald. Fill 700 with white (fill 600 is 3.8:1); fg 700 (Tesseract fg-success); dots 600 (700 on tinted surfaces).
  const S = TESS.success, W = TESS.warning, E = TESS.error, B = TESS.blue;
  const set = (k, v) => Object.assign(t, Object.fromEntries(Object.entries(v).map(([a, b]) => [a ? `${k}-${a}` : k, b])));
  if (L) {
    set('success', { '': S[700], foreground: '#FFFFFF', hover: S[800], solid: S[600], soft: S[50], 'soft-foreground': S[700], line: S[200], ring: S[600], border: S[500] });
    // warning: Tesseract fg-warning is 600 (#D97706, 3.2:1 on white). Raya text needs 4.5:1 on khadi hover surfaces too, so text = 800.
    set('warning', { '': W[400], foreground: INK, hover: W[300], solid: W[700], soft: W[50], 'soft-foreground': W[800], line: W[200], ring: W[600], border: W[500] });
    // error: Tesseract fg-error is 500 (#E11D48: 4.7 on white, 3.98 on Raya's accent). Raya text = 600 (#C8102E, Tesseract --destructive).
    set('destructive', { '': E[600], foreground: '#FFFFFF', hover: E[700], solid: E[500], soft: E[50], 'soft-foreground': E[600], line: E[200], ring: E[500], border: E[500] });
    // info: Tesseract Alert mapping (fg blue-600, soft blue-50); line blue-200 stands in for blue-500 at 22%.
    set('info', { '': B[600], foreground: '#FFFFFF', hover: B[700], solid: B[400], soft: B[50], 'soft-foreground': B[600], line: B[200], ring: B[500], border: B[500] });
  } else {
    for (const [k, src] of [['success', 'success'], ['warning', 'warning'], ['destructive', 'error'], ['info', 'info']]) {
      const d = DARK[src];
      set(k, { '': d.fill, foreground: k === 'warning' ? INK : OFF, hover: d.fillHover, solid: d.solid, soft: d.subtle, 'soft-foreground': d.fg, line: d.border, ring: d.solid, border: d.solid });
    }
  }
  if (L) { t['brand-solid'] = V1.ramps.green[600]; t['state-ready'] = V1.ramps.green[600]; } // CVD search: green-600 dots separate from error-500
  // Toasts: Tesseract style (dark ink surface, only the icon is coloured, info icon is neutral). Dark mode uses the raised surface, not an off-white slab.
  t.toast = L ? t['surface-inverse'] : V1.neutralDark.d6; t['toast-foreground'] = L ? t['surface-inverse-foreground'] : OFF; t['toast-border'] = L ? t['surface-inverse'] : V1.neutralDark.d7;
  t['toast-success-icon'] = L ? S[400] : DARK.success.solid; t['toast-warning-icon'] = L ? W[400] : DARK.warning.solid; t['toast-destructive-icon'] = L ? E[300] : DARK.error.fg; t['toast-info-icon'] = t['toast-foreground'];
  const A = AI[mode];
  Object.assign(t, {
    'ai-fg': A.fg, 'ai-solid': A.solid, 'ai-fill': A.fill, 'ai-fill-hover': A.fillHover, 'ai-on-fill': L ? '#FFFFFF' : OFF,
    'ai-bg-subtle': A.subtle, 'ai-bg-subtle-hover': A.subtleHover, 'ai-border': A.border, 'ai-ring': A.solid,
    'ai-gradient': grad(A.stops), 'ai-gradient-fill': grad(A.fillStops), 'ai-gradient-text': grad(A.textStops, 100),
    'ai-gradient-stops': A.stops, 'ai-gradient-text-stops': A.textStops, 'ai-gradient-fill-stops': A.fillStops,
    'state-working': A.solid, 'state-needs-you': t['warning-solid'], 'state-done': t['success-solid'], 'state-failed': t['destructive-solid'],
  });
  return t;
}
const light = build('light'), dark = build('dark');

// ---------- 5. Checks ----------
const SURF = ['background', 'card', 'popover', 'muted', 'accent', 'sidebar', 'sidebar-accent'];
const NEED = { body: [4.5, 75], label: [4.5, 60], ui: [3, 45], disabled: [3, 30] };
const rows = [];
for (const [mode, T] of [['light', light], ['dark', dark]]) {
  const surf = SURF.map((s) => [s, T[s]]);
  const add = (name, fg, role, bgs) => { for (const [bn, bh] of bgs) { const cr = contrast(fg, bh), lc = Math.abs(apcaLc(fg, bh)); rows.push({ mode, fg: name, fgHex: fg, bg: bn, bgHex: bh, role, wcag: cr, apca: lc, pass: cr >= NEED[role][0] && lc >= NEED[role][1] }); } };
  ['foreground', 'muted-foreground'].forEach((k) => add(k, T[k], k === 'foreground' ? 'body' : 'label', surf));
  for (const k of ['success', 'warning', 'info', 'destructive']) {
    add(`${k}-soft-foreground`, T[`${k}-soft-foreground`], 'label', [...surf, [`${k}-soft`, T[`${k}-soft`]]]);
    add(`${k}-foreground`, T[`${k}-foreground`], 'label', [[k, T[k]], [`${k}-hover`, T[`${k}-hover`]]]);
    add(`${k}-solid`, T[`${k}-solid`], 'ui', [...surf, [`${k}-soft`, T[`${k}-soft`]]]);
  }
  add('toast-foreground', T['toast-foreground'], 'label', [['toast', T.toast]]);
  for (const k of ['success', 'warning', 'destructive', 'info']) add(`toast-${k}-icon`, T[`toast-${k}-icon`], 'ui', [['toast', T.toast]]);
  add('ai-fg', T['ai-fg'], 'label', [...surf, ['ai-bg-subtle', T['ai-bg-subtle']], ['ai-bg-subtle-hover', T['ai-bg-subtle-hover']], ...T['ai-gradient-fill-stops'].map((s, i) => [`ai-gradient-fill stop ${i + 1}`, s])]);
  add('ai-on-fill', T['ai-on-fill'], 'label', [['ai-fill', T['ai-fill']], ['ai-fill-hover', T['ai-fill-hover']]]);
  add('ai-solid', T['ai-solid'], 'ui', [...surf, ['ai-bg-subtle', T['ai-bg-subtle']]]);
  T['ai-gradient-stops'].forEach((s, i) => add(`ai-gradient stop ${i + 1}`, s, 'ui', surf));
  T['ai-gradient-text-stops'].forEach((s, i) => add(`ai-gradient-text stop ${i + 1}`, s, 'label', [...surf, ['ai-bg-subtle', T['ai-bg-subtle']], ...T['ai-gradient-fill-stops'].map((f, j) => [`ai-gradient-fill stop ${j + 1}`, f])]));
  add('ring', T.ring, 'ui', surf);
}
const fails = rows.filter((r) => !r.pass);

const cvd = [];
for (const [mode, T] of [['light', light], ['dark', dark]]) {
  const set = { brand: T['brand-solid'], ai: T['ai-solid'], success: T['success-solid'], warning: T['warning-solid'], error: T['destructive-solid'], info: T['info-solid'] };
  const keys = Object.keys(set);
  for (const type of ['normal', 'deuteranopia', 'protanopia', 'tritanopia']) {
    const sim = Object.fromEntries(keys.map((k) => [k, type === 'normal' ? set[k] : simulateCVD(set[k], type)]));
    for (let a = 0; a < keys.length; a++) for (let b = a + 1; b < keys.length; b++) {
      if (keys[a] === 'brand' && keys[b] === 'success') continue;
      cvd.push({ mode, type, pair: `${keys[a]}/${keys[b]}`, d: deltaEOK(hexToOklab(sim[keys[a]]), hexToOklab(sim[keys[b]])) });
    }
  }
}

// detector, for information only on semantic colours
const TESS_AI = { 'tesseract ai-pink': '#D565EA', 'tesseract ai-violet': '#673AAC', 'tesseract ai-indigo': '#1A1994', 'tesseract ai-card-1': '#E08BF0', 'tesseract ai-card-2': '#8A5DC2', 'tesseract ai-card-3': '#3C3BB5' };
const det = [];
const addDet = (group, name, hex) => { const n = nearestRef(hex); const tl = hexToOklab(hex); let tn = null; for (const [k, v] of Object.entries(TESS_AI)) { const d = deltaEOK(tl, hexToOklab(v)); if (!tn || d < tn.d) tn = { k, d }; } det.push({ group, name, hex, oklch: fmtOklch(hex), d: n.d, near: `${n.set} ${n.name} ${n.hex}`, tess: tn }); };
for (const m of ['light', 'dark']) {
  const T = m === 'light' ? light : dark;
  for (const k of ['ai-fg', 'ai-solid', 'ai-fill', 'ai-bg-subtle', 'ai-border']) addDet(`ai ${m}`, k, T[k]);
  T['ai-gradient-stops'].forEach((s, i) => addDet(`ai ${m}`, `gradient stop ${i + 1}`, s));
  T['ai-gradient-text-stops'].forEach((s, i) => addDet(`ai ${m}`, `gradient-text stop ${i + 1}`, s));
  for (const k of ['success', 'success-solid', 'success-soft-foreground', 'warning', 'warning-solid', 'warning-soft-foreground', 'destructive', 'destructive-soft-foreground', 'info', 'info-solid', 'info-soft-foreground']) addDet(`semantic ${m} (info only)`, k, T[k]);
}

// ---------- 6. Outputs ----------
const clean = (T) => Object.fromEntries(Object.entries(T).filter(([k]) => !k.endsWith('-stops')));
writeFileSync(join(HERE, 'directions-v2.json'), JSON.stringify({ id: 'jamun-v2', name: 'Jamun v2', light, dark, tess: TESS, dark_sets: DARK, ai: AI, rows: rows.length, fails, cvd, det, v1: V1 }, null, 1));

const changed = new Set(Object.keys(light).filter((k) => typeof light[k] === 'string' && (light[k] !== V1.light[k] || dark[k] !== V1.dark[k])));
const pr = (n, h) => `  --${n}: ${h}; /* ${fmtOklch(h)} */`;
const css = [];
css.push('/* Raya palette, direction "Jamun v2" (7 Dec 2026). Generated by docs/frontend-foundation/color/build-v2.mjs. Do not hand-edit.',
  '   v2: semantic ramps adopted from Tesseract (tesseract-tokens.css), dark semantic sets tuned here, Raya AI gradient (berry > orchid > violet, OKLCH).',
  '   Tokens marked "v2" changed since Jamun v1; v1 is kept in palette-jamun.css. */');
css.push('/* ---- paste into src/tokens/primitives.css ---- */', ':root {');
css.push(pr('neutral-0', '#FFFFFF'), pr('neutral-25', V1.neutralExtras[25]));
for (const s of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) { css.push(pr(`neutral-${s}`, V1.ramps.neutral[s])); if (s === 400) css.push(pr('neutral-450', V1.neutralExtras[450])); if (s === 800) css.push(pr('neutral-850', V1.neutralExtras[850])); }
for (const [k, v] of Object.entries(V1.neutralDark)) css.push(pr(`neutral-${k}`, v));
for (const s of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) css.push(pr(`green-${s}`, V1.ramps.green[s]));
for (const [k, v] of Object.entries(V1.darkSets.green)) css.push(pr(`green-d-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}`, v));
css.push('  /* v2: semantic ramps from Tesseract, verbatim (success = emerald, warning = amber, error = rose/crimson, info = Tesseract blue) */');
for (const [fam, name] of [['success', 'success'], ['warning', 'warning'], ['error', 'error'], ['blue', 'info']]) for (const s of STEPS) css.push(pr(`${name}-${s}`, TESS[fam][s]));
css.push('  /* v2: dark-mode semantic sets, tuned in OKLCH (Tesseract has none) */');
for (const [fam, d] of Object.entries(DARK)) for (const [k, v] of Object.entries(d)) css.push(pr(`${fam}-d-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}`, v));
css.push('  /* v2: AI, Raya gradient stops and solids */');
for (const m of ['light', 'dark']) { const A = AI[m]; const p = m === 'light' ? 'ai' : 'ai-d';
  ['berry', 'orchid', 'violet'].forEach((n, i) => { css.push(pr(`${p}-stroke-${n}`, A.stops[i]), pr(`${p}-text-${n}`, A.textStops[i]), pr(`${p}-wash-${n}`, A.fillStops[i])); });
}
for (const k of [1, 2, 3, 4, 5, 6, 7, 8]) { css.push(pr(`chart-hue-${k}`, V1.light[`chart-${k}`]), pr(`chart-hue-d-${k}`, V1.dark[`chart-${k}`])); }
css.push('}', '', '/* ---- paste into src/tokens/semantic.css (resolved hex shown for review; point them at the primitives in the build) ---- */');
const keys = Object.keys(clean(light));
const blk = (T) => keys.map((k) => `  --${k}: ${T[k]};${changed.has(k) ? ' /* v2 */' : ''}`).join('\n');
css.push(':root {', blk(light), '  --ai: var(--ai-fg); --ai-soft: var(--ai-bg-subtle); --ai-line: var(--ai-border); /* PLAN 4.2 aliases */', '}');
css.push('.dark, :root[data-theme="dark"] {', blk(dark), '}');
css.push('/* Engines without gradient interpolation spaces: sRGB stops, same geometry */', '@supports not (background: linear-gradient(in oklch, red, blue)) {',
  `  :root { --ai-gradient: ${gradSrgb(AI.light.stops)}; --ai-gradient-fill: ${gradSrgb(AI.light.fillStops)}; --ai-gradient-text: ${gradSrgb(AI.light.textStops, 100)}; }`,
  `  .dark, :root[data-theme="dark"] { --ai-gradient: ${gradSrgb(AI.dark.stops)}; --ai-gradient-fill: ${gradSrgb(AI.dark.fillStops)}; --ai-gradient-text: ${gradSrgb(AI.dark.textStops, 100)}; }`, '}',
  '/* Gradient text helper: short AI labels only (12px/600 and up), solid fallback first */',
  '.ai-gradient-text { color: var(--ai-fg); }',
  '@supports (-webkit-background-clip: text) or (background-clip: text) {',
  '  .ai-gradient-text { background: var(--ai-gradient-text); -webkit-background-clip: text; background-clip: text; color: transparent; }',
  '}',
  '@media (forced-colors: active) { .ai-gradient-text { background: none; color: CanvasText; } }');
writeFileSync(join(HERE, 'palette.css'), css.join('\n') + '\n');

// tables
const o = [];
o.push('### Semantic tokens, Jamun v2 (light / dark; v2 marks a change from v1)\n', '| Token | Light | Dark | |', '|---|---|---|---|');
for (const k of keys) o.push(`| \`--${k}\` | \`${light[k]}\` | \`${dark[k]}\` | ${changed.has(k) ? 'v2' : ''} |`);
o.push('\n### Dark-mode semantic sets (tuned, not inverted)\n', '| Hue | subtle | subtle-hover | border | fill | fill-hover | solid | fg |', '|---|---|---|---|---|---|---|---|');
for (const [k, d] of Object.entries(DARK)) o.push(`| ${k} | ` + ['subtle', 'subtleHover', 'border', 'fill', 'fillHover', 'solid', 'fg'].map((q) => `\`${d[q]}\``).join(' | ') + ' |');
o.push('\n### Contrast, v2 tokens (WCAG 2.x and APCA Lc)\n', 'Targets: body 4.5:1 and Lc 75; labels and hue text 4.5:1 and Lc 60; non-text 3:1 and Lc 45. Every gradient stop is checked as if it were a solid.\n');
o.push('| Mode | Foreground | On | Role | WCAG | APCA Lc | Pass |', '|---|---|---|---|---|---|---|');
for (const r of rows) o.push(`| ${r.mode} | \`${r.fg}\` ${r.fgHex} | \`${r.bg}\` ${r.bgHex} | ${r.role} | ${r.wcag.toFixed(2)} | ${r.apca.toFixed(1)} | ${r.pass ? 'yes' : '**NO**'} |`);
o.push('\n### CVD separation, solids (deltaE OK after simulation)\n', '| Mode | Pair | Normal | Deuteranopia | Protanopia | Tritanopia |', '|---|---|---|---|---|---|');
for (const mode of ['light', 'dark']) for (const p of [...new Set(cvd.filter((r) => r.mode === mode).map((r) => r.pair))]) {
  const by = Object.fromEntries(cvd.filter((r) => r.mode === mode && r.pair === p).map((r) => [r.type, r.d.toFixed(3)]));
  o.push(`| ${mode} | ${p} | ${by.normal} | ${by.deuteranopia} | ${by.protanopia} | ${by.tritanopia} |`);
}
o.push('\n### Detector, for information (semantic colours are exempt in v2)\n', '| Group | Token | Hex | OKLCH | Nearest generic reference | dE OK | Nearest Tesseract AI colour | dE OK |', '|---|---|---|---|---|---|---|---|');
for (const r of det) o.push(`| ${r.group} | ${r.name} | \`${r.hex}\` | ${r.oklch} | ${r.near} | ${r.d.toFixed(3)} | ${r.tess.k} | ${r.tess.d.toFixed(3)} |`);
writeFileSync(join(HERE, 'tables', 'jamun-v2.md'), o.join('\n') + '\n');

console.log(`v2: ${rows.length} pairs, ${fails.length} fail`);
for (const f of fails) console.log(`  FAIL ${f.mode} ${f.fg} ${f.fgHex} on ${f.bg} ${f.bgHex} ${f.role} ${f.wcag.toFixed(2)} / Lc ${f.apca.toFixed(1)}`);
for (const mode of ['light', 'dark']) { const w = cvd.filter((r) => r.mode === mode && r.type !== 'normal').sort((a, b) => a.d - b.d).slice(0, 4); console.log(`  CVD ${mode}:`, w.map((r) => `${r.pair} ${r.type} ${r.d.toFixed(3)}`).join(' | ')); }
console.log('  AI light', AI.light, '\n  AI dark', AI.dark);
for (const r of det.filter((r) => r.group.startsWith('ai'))) console.log(`  det ${r.group} ${r.name} ${r.hex} generic ${r.d.toFixed(3)} (${r.near}) tesseract ${r.tess.k} ${r.tess.d.toFixed(3)}`);
