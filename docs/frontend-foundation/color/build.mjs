#!/usr/bin/env node
// Raya colour directions: OKLCH specs -> detector-constrained hex -> semantic tokens (light + dark) -> checks.
// node build.mjs   writes directions.json, tables/<id>.md, palette-<id>.css (and palette.css for the recommendation)
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REFS, hexToOklab, hexToOklch, oklchToHex, lchToLab, maxChroma, contrast, apcaLc, simulateCVD, deltaEOK, nearestRef, neutralTintDistance, fmtOklch } from './detector.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const RECOMMENDED = 'jamun';
const MIN_D = 0.042; // a hair over the 0.04 bar so rounding to hex never lands under it
const REF_LAB = REFS.map((r) => r.lab);
const minDist = (lab) => { let d = 9; for (const r of REF_LAB) { const x = Math.hypot(lab[0] - r[0], lab[1] - r[1], lab[2] - r[2]); if (x < d) d = x; } return d; };
const clears = (lab, bar) => { for (const r of REF_LAB) { const dx = lab[0] - r[0], dy = lab[1] - r[1], dz = lab[2] - r[2]; if (dx * dx + dy * dy + dz * dz < bar * bar) return false; } return true; };

// One lightness ladder for every chromatic ramp (OKLab L). 600 is the first step that carries white text.
export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
export const LADDER = { 50: 0.972, 100: 0.944, 200: 0.895, 300: 0.835, 400: 0.755, 500: 0.672, 600: 0.57, 700: 0.482, 800: 0.405, 900: 0.322, 950: 0.25 };

// Nearest point to the OKLCH target (inside a tolerance box) that clears the detector. Tints near white and shades near black
// cannot clear 0.04 at any hue (every system ships one), so those are kept on target and marked exempt.
function solve([L, C, h], { dL = 0.02, cRel = 0.45, dh = 14, exempt = false, wide = false, bar = MIN_D, lockHue = false } = {}) {
  const exact = oklchToHex([L, C, h]);
  if (exempt) { const d = minDist(hexToOklab(exact)); return { hex: exact, d, status: d >= 0.04 ? 'clear' : 'exempt', moved: false }; }
  const cands = [];
  for (let l = L - dL; l <= L + dL + 1e-9; l += 0.003)
    for (let c = Math.max(0, C * (1 - cRel)); c <= C * (1 + Math.min(cRel, 0.15)) + 1e-9; c += wide ? 0.006 : 0.005)
      for (let hh = h - dh; hh <= h + dh + 1e-9; hh += wide ? 2 : 1.5) {
        const cost = 4 * (l - L) ** 2 + (c - C) ** 2 + (((c + C) / 2) * ((hh - h) * Math.PI) / 180) ** 2;
        cands.push([cost, l, c, hh]);
      }
  cands.sort((a, b) => a[0] - b[0]);
  let best = null, k = 0;
  for (const [, l, c, hh] of cands) {
    if (c > maxChroma(l, hh) + 0.0005) continue;
    const hex = oklchToHex([l, c, hh]);
    const lab = hexToOklab(hex);
    if (clears(lab, bar)) return { hex, d: minDist(lab), status: bar < 0.04 ? 'identity' : 'clear', moved: hex !== exact };
    if (k++ % 9 === 0) { const d = minDist(lab); if (!best || d > best.d) best = { hex, d }; }
  }
  if (!wide) { const w = solve([L, C, h], { dL: lockHue ? dL : 0.03, cRel: lockHue ? cRel : 0.75, dh: lockHue ? dh : 16, wide: true, bar, lockHue }); if (w.status === 'clear' || w.status === 'identity') return w; if (w.d > best.d) best = w; }
  return { hex: best.hex, d: best.d, status: best.d >= 0.04 ? 'clear' : 'NEAR', moved: true };
}

// Tint and shade band: chroma under 0.06, or lightness above 0.93 or below 0.30. Kept on target, judged separately.
const isTint = (L, C) => C < 0.06 || L > 0.93 || L < 0.3;
// ramp(spec): spec.C and spec.h are per-step arrays (11). Steps 50/100/950 are exempt by rule (tint/shade band).
function ramp(name, { C, h, dl = [], box = {}, bar }) {
  const out = {};
  const L = STEPS.map((s, i) => LADDER[s] + (dl[i] || 0));
  STEPS.forEach((s, i) => {
    const exempt = isTint(L[i], C[i]);
    const r = solve([L[i], C[i], h[i]], { ...box, exempt, ...(bar ? { bar, lockHue: true } : {}) });
    out[s] = { ...r, target: [L[i], C[i], h[i]] };
  });
  return { name, steps: out };
}
// neutral: defined exactly (no solver), judged by tint at matched lightness
function neutral(name, { h, C, L = STEPS.map((s) => LADDER[s]) }) {
  const steps = {};
  STEPS.forEach((s, i) => { const hex = oklchToHex([L[i], C[i], h[i]]); steps[s] = { hex, target: [L[i], C[i], h[i]], d: minDist(hexToOklab(hex)), tint: neutralTintDistance(hex), status: 'neutral' }; });
  return { name, steps };
}
// dark-mode sets: tuned on their own, never the light ramp reversed
function darkSet(spec, opt = {}) {
  const o = {};
  for (const [k, lch] of Object.entries(spec)) {
    const exempt = k === 'subtle' || k === 'subtleHover' || isTint(lch[0], lch[1]);
    o[k] = { ...solve(lch, { exempt, dL: 0.012, ...opt }), target: lch };
  }
  return o;
}
const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
const interp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const lchOf = (hex) => hexToOklch(hex);

// ---------------- the three directions ----------------
// Dark sets: subtle (tinted surface), border, fill (deep, carries off-white text), solid (marks and dots, 3:1 on dark surfaces), fg (text).
const dset = (h, { sub = 0.042, bor = 0.07, fill = 0.13, solid = 0.13, fg = 0.09, fillL = 0.5, solidL = 0.7, fgL = 0.82, hs = 0 } = {}) => ({
  subtle: [0.268, sub, h], subtleHover: [0.302, sub * 1.2, h], border: [0.4, bor, h],
  fill: [fillL, fill, h], fillHover: [fillL + 0.045, fill * 1.02, h], solid: [solidL, solid, h + hs], fg: [fgL, fg, h + hs * 1.5],
});
// Raya green, refined. Identity band: hue locked to 146-152 (legacy #05A64D is 150). Inside that band no green at button
// lightness can clear 0.04 (Tailwind, Untitled success, Radix green and GitHub tile it), so green alone uses a 0.03 bar
// with the hue held, rather than drifting to the gamut-edge lime pocket at hue 141 that clears 0.04 but stops reading as Raya.
const GREEN = {
  C: [0.03, 0.062, 0.105, 0.145, 0.17, 0.185, 0.168, 0.145, 0.12, 0.095, 0.062],
  h: [156, 154, 152, 151, 150, 150, 150, 150, 151, 152, 154],
  dl: [0, 0, 0, 0, 0, -0.01, -0.03, -0.007, 0, 0, 0], bar: 0.03, box: { dh: 3, cRel: 0.12, dL: 0.008 },
};
const GREEN_DARK = dset(151, { sub: 0.045, bor: 0.075, fill: 0.12, solid: 0.12, fg: 0.115, fillL: 0.5, solidL: 0.78, fgL: 0.85 }); // dot lightness from a dark-mode CVD search
const WARN_DL = [0, 0, 0, 0.01, 0.02, 0.03, 0.05, 0.02, 0, 0, 0]; // ochre runs lighter at 500/600 so warning dots sit above success in lightness (CVD)

export const DIRECTIONS = [
  {
    id: 'jamun', name: 'Jamun', tagline: 'Berry intelligence on khadi paper',
    story: 'Jamun is the purple-black summer fruit that grows among green leaves. The AI hue is a deep berry (OKLCH hue about 340), close to the complement of Raya green, so it reads as "someone else is speaking" without the violet cliche. It sits in the largest empty region of the reference map: no agent default lives here. Neutrals are a warm khadi ink with a faint blush toward the berry (hue 50 to 56), paper rather than screen-grey, and kept off the yellow ivory of Claude (hue 95).',
    neutral: { h: [56, 56, 55, 54, 53, 52, 51, 50, 50, 50, 50], C: [0.008, 0.01, 0.012, 0.014, 0.017, 0.02, 0.021, 0.021, 0.019, 0.017, 0.015] },
    neutralDark: { h: 52, C: 0.014, fgC: 0.009 },
    ai: { C: [0.018, 0.036, 0.062, 0.084, 0.11, 0.136, 0.148, 0.14, 0.122, 0.096, 0.066], h: [346, 346, 345, 344, 343, 342, 341, 340, 338, 336, 334] },
    aiDark: { ...dset(343, { sub: 0.042, bor: 0.075, fill: 0.12, fgL: 0.835, fg: 0.085 }), solid: [0.76, 0.15, 340] },
    error: { C: [0.016, 0.034, 0.065, 0.105, 0.15, 0.18, 0.185, 0.165, 0.14, 0.11, 0.075], h: [40, 40, 39, 38, 37, 36, 35, 34, 34, 33, 33], dl: [0, 0, 0, 0, 0, 0, -0.01, -0.025, 0, 0, 0] },
    errorDark: { ...dset(34, { sub: 0.05, bor: 0.09, fill: 0.14 }), solid: [0.71, 0.118, 44], fg: [0.825, 0.055, 28] },
    warning: { C: [0.025, 0.055, 0.1, 0.13, 0.14, 0.135, 0.125, 0.1, 0.085, 0.07, 0.05], h: [92, 90, 88, 84, 78, 70, 62, 58, 56, 54, 52], dl: WARN_DL },
    warningDark: { ...dset(78, { sub: 0.04, bor: 0.07, fill: 0.1, fg: 0.11, fgL: 0.86, fillL: 0.48 }), solid: [0.72, 0.14, 88], pale: [0.9, 0.09, 86] },
    info: { C: [0.016, 0.03, 0.055, 0.085, 0.105, 0.115, 0.115, 0.108, 0.068, 0.058, 0.045], h: [243, 244, 245, 246, 247, 248, 249, 250, 238, 240, 240] },
    infoDark: { ...dset(246, { sub: 0.042, bor: 0.058, fill: 0.11, fg: 0.085 }), solid: [0.74, 0.08, 246] },
    // solid steps chosen by an exhaustive CVD search over the ramp steps that clear 3:1 (min pair 0.065)
    roles: { brand: { fg: 700, solid: 700, fill: 700 }, ai: { fg: 700, solid: 700, fill: 600 }, destructive: { fg: 700, solid: 800, fill: 700 }, warning: { fg: 700, solid: 600, fill: 700 }, info: { fg: 700, solid: 600, fill: 700 } },
    grad: [[0.6, 0.14, 8], [0.73, 0.11, 10]], gradNote: 'jamun to rose-sindoor: a short warm arc, no rainbow',
    chart: [[0.54, 0.16, 148], [0.46, 0.1, 258], [0.56, 0.13, 78], [0.48, 0.095, 200], [0.44, 0.14, 38], [0.52, 0.11, 300], [0.64, 0.09, 118], [0.6, 0.08, 236]], // L chosen by CVD search
    chartDark: [[0.71, 0.15, 148], [0.8, 0.1, 262], [0.85, 0.12, 84], [0.85, 0.09, 200], [0.76, 0.11, 42], [0.7, 0.1, 302], [0.85, 0.08, 118], [0.76, 0.07, 236]],
  },
  {
    id: 'neel', name: 'Neel', tagline: 'Indigo-dye ink with peacock info',
    story: 'Neel is the indigo dye that made Indian cloth famous: a dusty, ink-like blue-violet, far from the electric indigo of Tailwind, Linear and Stripe because its chroma is half of theirs. Neutrals are a cool monsoon grey with a blue-green cast. Info moves to peacock teal so blue never means two things.',
    neutral: { h: [210, 210, 212, 214, 216, 218, 220, 222, 224, 226, 228], C: [0.008, 0.01, 0.012, 0.014, 0.017, 0.019, 0.02, 0.02, 0.019, 0.017, 0.015] },
    neutralDark: { h: 226, C: 0.017, fgC: 0.009 },
    ai: { C: [0.018, 0.034, 0.06, 0.09, 0.115, 0.125, 0.122, 0.112, 0.098, 0.08, 0.058], h: [284, 284, 284, 283, 282, 282, 281, 280, 279, 278, 277] },
    aiDark: dset(283, { sub: 0.045, bor: 0.075, fill: 0.11, solid: 0.11, fg: 0.075, solidL: 0.75 }),
    error: { C: [0.016, 0.034, 0.065, 0.105, 0.15, 0.18, 0.185, 0.165, 0.14, 0.11, 0.075], h: [30, 30, 30, 29, 29, 29, 29, 29, 29, 28, 28], dl: [0, 0, 0, 0, 0, 0, -0.01, -0.025, 0, 0, 0] },
    errorDark: dset(29, { sub: 0.05, bor: 0.09, fill: 0.14, solid: 0.15, fg: 0.1, solidL: 0.79 }),
    warning: { C: [0.025, 0.055, 0.1, 0.13, 0.14, 0.135, 0.125, 0.1, 0.085, 0.07, 0.05], h: [92, 90, 88, 84, 78, 70, 62, 58, 56, 54, 52], dl: WARN_DL },
    warningDark: dset(78, { sub: 0.04, bor: 0.07, fill: 0.1, solid: 0.135, fg: 0.11, solidL: 0.86, fgL: 0.86, fillL: 0.48 }),
    info: { C: [0.016, 0.03, 0.055, 0.08, 0.1, 0.105, 0.1, 0.09, 0.078, 0.064, 0.048], h: [205, 205, 206, 207, 208, 210, 212, 214, 216, 218, 220] },
    infoDark: dset(210, { sub: 0.04, bor: 0.065, fill: 0.09, solid: 0.1, fg: 0.075, solidL: 0.79 }),
    roles: { brand: { fg: 700, solid: 600, fill: 700 }, ai: { fg: 700, solid: 600, fill: 600 }, destructive: { fg: 700, solid: 700, fill: 700 }, warning: { fg: 700, solid: 600, fill: 700 }, info: { fg: 700, solid: 700, fill: 700 } },
    grad: [[0.6, 0.095, 228], [0.74, 0.08, 226]], gradNote: 'neel to peacock: ink turning to water',
    chart: [[0.54, 0.16, 148], [0.44, 0.14, 34], [0.44, 0.095, 208], [0.56, 0.13, 80], [0.48, 0.13, 345], [0.64, 0.09, 118], [0.6, 0.08, 240], [0.64, 0.06, 190]],
    chartDark: [[0.71, 0.15, 148], [0.76, 0.12, 36], [0.76, 0.09, 208], [0.85, 0.12, 82], [0.7, 0.11, 347], [0.85, 0.08, 118], [0.7, 0.07, 240], [0.82, 0.06, 190]],
  },
  {
    id: 'tamra', name: 'Tamra', tagline: 'Copper vessel on sage ink',
    story: 'Tamra is copper, the metal of the lota and the temple lamp: a warm, burnished AI hue (OKLCH hue about 48) with an Indian reference that is not saffron (saffron, green and white together read as the national flag). Neutrals are a sage ink that leans into the green. It is the warmest and most human direction, and the riskiest: copper sits between warning and error, and next to Claude clay.',
    neutral: { h: [178, 178, 180, 181, 182, 183, 184, 185, 186, 187, 188], C: [0.008, 0.01, 0.012, 0.014, 0.017, 0.019, 0.02, 0.02, 0.019, 0.017, 0.015] },
    neutralDark: { h: 184, C: 0.016, fgC: 0.009 },
    ai: { C: [0.018, 0.036, 0.062, 0.088, 0.105, 0.11, 0.108, 0.1, 0.088, 0.072, 0.052], h: [52, 52, 51, 50, 49, 48, 47, 46, 45, 44, 44] },
    aiDark: dset(50, { sub: 0.04, bor: 0.07, fill: 0.1, solid: 0.1, fg: 0.07, solidL: 0.76 }),
    error: { C: [0.016, 0.034, 0.065, 0.105, 0.15, 0.18, 0.19, 0.17, 0.145, 0.115, 0.08], h: [12, 12, 13, 14, 15, 16, 17, 18, 18, 18, 18], dl: [0, 0, 0, 0, 0, 0, -0.01, -0.025, 0, 0, 0] },
    errorDark: dset(16, { sub: 0.05, bor: 0.09, fill: 0.14, solid: 0.15, fg: 0.1, solidL: 0.79 }),
    warning: { C: [0.028, 0.06, 0.105, 0.135, 0.145, 0.14, 0.13, 0.105, 0.09, 0.074, 0.054], h: [100, 98, 96, 94, 92, 90, 88, 86, 84, 82, 80], dl: WARN_DL },
    warningDark: dset(92, { sub: 0.04, bor: 0.07, fill: 0.1, solid: 0.13, fg: 0.1, solidL: 0.87, fgL: 0.87, fillL: 0.48 }),
    info: { C: [0.016, 0.03, 0.055, 0.085, 0.105, 0.115, 0.115, 0.108, 0.068, 0.058, 0.045], h: [243, 244, 245, 246, 247, 248, 249, 250, 238, 240, 240] },
    infoDark: dset(246, { sub: 0.042, bor: 0.058, fill: 0.11, solid: 0.11, fg: 0.085, solidL: 0.79 }),
    roles: { brand: { fg: 700, solid: 600, fill: 700 }, ai: { fg: 700, solid: 600, fill: 700 }, destructive: { fg: 700, solid: 700, fill: 700 }, warning: { fg: 700, solid: 600, fill: 700 }, info: { fg: 700, solid: 700, fill: 700 } },
    grad: [[0.66, 0.11, 78], [0.78, 0.1, 80]], gradNote: 'copper to brass: one metal, two tempers',
    chart: [[0.54, 0.16, 148], [0.44, 0.13, 258], [0.44, 0.13, 342], [0.64, 0.095, 198], [0.44, 0.12, 98], [0.52, 0.11, 296], [0.64, 0.08, 125], [0.6, 0.08, 232]],
    chartDark: [[0.71, 0.15, 148], [0.82, 0.12, 258], [0.7, 0.11, 342], [0.85, 0.09, 198], [0.85, 0.11, 98], [0.7, 0.1, 296], [0.79, 0.08, 125], [0.76, 0.07, 232]],
  },
];

// ---------------- build one direction ----------------
const SURFACES = ['background', 'card', 'popover', 'muted', 'accent', 'sidebar', 'sidebar-accent'];

function buildDirection(D) {
  const N = neutral('neutral', D.neutral);
  const G = ramp('green', GREEN), A = ramp('ai', D.ai), E = ramp('error', D.error), W = ramp('warning', D.warning), I = ramp('info', D.info);
  const nd = D.neutralDark; // dark surfaces: layered, tinted, never pure black
  const dk = (L, C = nd.C) => oklchToHex([L, C, nd.h]);
  const ND = {
    d1: dk(0.178), d2: dk(0.2), d3: dk(0.224), d4: dk(0.25), d5: dk(0.278), d6: dk(0.318), d7: dk(0.375), d8: dk(0.45),
    d9: dk(0.705, nd.C * 1.25), d10: dk(0.79, nd.C * 0.85), d11: dk(0.875, nd.fgC), d12: dk(0.94, nd.fgC),
  };
  const GD = darkSet(GREEN_DARK, { bar: 0.03, lockHue: true, dh: 3, cRel: 0.15 }), AD = darkSet(D.aiDark), ED = darkSet(D.errorDark), WD = darkSet(D.warningDark), ID = darkSet(D.infoDark);
  const chart = D.chart.map((t) => solve(t));
  const chartDark = D.chartDark.map((t) => solve(t));
  const gradLight = solve(D.grad[0]), gradDark = solve(D.grad[1]);
  const n = (s) => N.steps[s].hex;
  const WHITE = '#FFFFFF';
  const n25 = oklchToHex(interp(N.steps[50].target, [1, 0, N.steps[50].target[2]], 0.5));
  const n450 = oklchToHex(interp(N.steps[400].target, N.steps[500].target, 0.5));
  const n850 = oklchToHex(interp(N.steps[800].target, N.steps[900].target, 0.5));

  const light = {
    background: WHITE, foreground: n(900), card: WHITE, 'card-foreground': n(900), popover: WHITE, 'popover-foreground': n(900),
    'surface-raised': WHITE, 'surface-sunken': n(50),
    muted: n(50), 'muted-foreground': n(700), accent: n(100), 'accent-foreground': n(900),
    secondary: n(100), 'secondary-foreground': n(800),
    border: n(200), 'border-strong': n(300), input: n(300), 'control-line': n(600), 'foreground-subtle': n(600),
    sidebar: n(50), 'sidebar-foreground': n(800), 'sidebar-accent': n(100), 'sidebar-accent-foreground': n(950), 'sidebar-border': n(200),
    'surface-inverse': n(900), 'surface-inverse-foreground': n(50), overlay: `rgb(${hexRgb(n(950))} / 0.4)`,
  };
  const dark = {
    background: ND.d2, foreground: ND.d12, card: ND.d3, 'card-foreground': ND.d12, popover: ND.d4, 'popover-foreground': ND.d12,
    'surface-raised': ND.d5, 'surface-sunken': ND.d1,
    muted: ND.d3, 'muted-foreground': ND.d10, accent: ND.d5, 'accent-foreground': ND.d12,
    secondary: ND.d4, 'secondary-foreground': ND.d11,
    border: ND.d6, 'border-strong': ND.d7, input: ND.d7, 'control-line': ND.d9, 'foreground-subtle': ND.d9,
    sidebar: ND.d1, 'sidebar-foreground': ND.d11, 'sidebar-accent': ND.d4, 'sidebar-accent-foreground': ND.d12, 'sidebar-border': ND.d5,
    'surface-inverse': ND.d12, 'surface-inverse-foreground': ND.d2, overlay: `rgb(${hexRgb(ND.d1)} / 0.64)`,
  };
  const rampOf = { brand: G, ai: A, destructive: E, warning: W, info: I };
  const darkOf = { brand: GD, ai: AD, destructive: ED, warning: WD, info: ID };
  const hueLight = (k) => { const R = rampOf[k].steps, r = D.roles[k]; const nx = (s) => R[{ 600: 700, 700: 800, 800: 900 }[s]].hex;
    return { fg: R[r.fg].hex, solid: R[r.solid].hex, fill: R[r.fill].hex, fillHover: nx(r.fill), subtle: R[50].hex, subtleHover: R[100].hex, border: R[200].hex, ring: R[r.solid].hex }; };
  const hueDark = (k) => { const S = darkOf[k]; return { fg: S.fg.hex, solid: S.solid.hex, fill: S.fill.hex, fillHover: S.fillHover.hex, subtle: S.subtle.hex, subtleHover: S.subtleHover.hex, border: S.border.hex, ring: S.solid.hex }; };
  const Hl = Object.fromEntries(Object.keys(rampOf).map((k) => [k, hueLight(k)])); Hl.success = Hl.brand;
  const Hd = Object.fromEntries(Object.keys(rampOf).map((k) => [k, hueDark(k)])); Hd.success = Hd.brand;

  const assign = (tok, H, mode) => {
    const onFill = mode === 'light' ? WHITE : ND.d12; // dark mode fills are deep, so they carry off-white text (no glow, no dark-on-neon)
    const t = {};
    for (const k of ['success', 'warning', 'info', 'destructive']) {
      const h = H[k];
      t[k] = h.fill; t[`${k}-foreground`] = onFill; t[`${k}-hover`] = h.fillHover; t[`${k}-solid`] = h.solid;
      if (k === 'warning') { // haldi: a light turmeric fill with dark ink in both modes (a deep amber fill reads as mud brown)
        t[k] = mode === 'light' ? W.steps[400].hex : WD.fg.hex; t[`${k}-hover`] = mode === 'light' ? W.steps[500].hex : (WD.pale || WD.fg).hex;
        t[`${k}-foreground`] = mode === 'light' ? n(950) : ND.d1;
      }
      t[`${k}-soft`] = h.subtle; t[`${k}-soft-foreground`] = h.fg; t[`${k}-line`] = h.border; t[`${k}-ring`] = h.ring;
    }
    t.primary = H.brand.fill; t['primary-foreground'] = onFill; t['primary-hover'] = H.brand.fillHover;
    t.ring = H.brand.ring; t['sidebar-primary'] = H.brand.fill; t['sidebar-primary-foreground'] = onFill; t['sidebar-ring'] = H.brand.ring;
    t.brand = mode === 'light' ? G.steps[500].hex : GD.solid.hex; // logo mark only (WCAG-exempt); dots use --brand-solid
    t['brand-solid'] = H.brand.solid; t['brand-fg'] = H.brand.fg; t['brand-soft'] = H.brand.subtle; t['brand-line'] = H.brand.border;
    t['ai-fg'] = H.ai.fg; t['ai-solid'] = H.ai.solid; t['ai-fill'] = H.ai.fill; t['ai-on-fill'] = onFill;
    t['ai-bg-subtle'] = H.ai.subtle; t['ai-bg-subtle-hover'] = H.ai.subtleHover; t['ai-border'] = H.ai.border; t['ai-ring'] = H.ai.ring;
    const s2 = mode === 'light' ? gradLight.hex : gradDark.hex;
    t['ai-gradient'] = `linear-gradient(135deg in oklch, ${H.ai.solid} 0%, ${s2} 100%)`;
    t['ai-gradient-stops'] = [H.ai.solid, s2];
    t['state-ready'] = H.brand.solid; t['state-working'] = H.ai.solid; t['state-needs-you'] = H.warning.solid; t['state-done'] = H.success.solid; t['state-paused'] = tok['control-line']; t['state-failed'] = H.destructive.solid;
    (mode === 'light' ? chart : chartDark).forEach((c, k) => { t[`chart-${k + 1}`] = c.hex; });
    t['chart-1'] = H.brand.solid;
    return { ...tok, ...t };
  };
  const semLight = assign(light, Hl, 'light');
  const semDark = assign(dark, Hd, 'dark');
  return { D, ramps: { neutral: N, green: G, ai: A, error: E, warning: W, info: I }, neutralExtras: { 0: WHITE, 25: n25, 450: n450, 850: n850 }, neutralDark: ND, darkSets: { green: GD, ai: AD, error: ED, warning: WD, info: ID }, chart, chartDark, grad: { light: gradLight, dark: gradDark }, light: semLight, dark: semDark, picks: D.roles };
}

// ---------------- checks ----------------
function checks(B) {
  const rows = [];
  for (const mode of ['light', 'dark']) {
    const T = B[mode];
    const surf = SURFACES.map((s) => [s, T[s]]);
    const add = (fgTok, role, bgs) => {
      for (const [bn, bh] of bgs) {
        const fg = T[fgTok]; if (!fg || !bh) continue;
        const cr = contrast(fg, bh), lc = Math.abs(apcaLc(fg, bh));
        const need = { body: [4.5, 75], label: [4.5, 60], ui: [3, 45], disabled: [3, 30] }[role];
        rows.push({ mode, fg: fgTok, bg: bn, fgHex: fg, bgHex: bh, role, wcag: +cr.toFixed(2), apca: +lc.toFixed(1), pass: cr >= need[0] && lc >= need[1], need });
      }
    };
    ['foreground', 'card-foreground', 'popover-foreground', 'accent-foreground'].forEach((t) => add(t, 'body', surf));
    ['muted-foreground', 'sidebar-foreground', 'secondary-foreground'].forEach((t) => add(t, 'label', surf));
    add('secondary-foreground', 'label', [['secondary', T.secondary]]);
    add('foreground-subtle', 'disabled', surf);
    for (const h of ['ai-fg', 'brand-fg', 'success-soft-foreground', 'warning-soft-foreground', 'destructive-soft-foreground', 'info-soft-foreground']) {
      const own = { 'ai-fg': 'ai-bg-subtle', 'brand-fg': 'brand-soft', 'success-soft-foreground': 'success-soft', 'warning-soft-foreground': 'warning-soft', 'destructive-soft-foreground': 'destructive-soft', 'info-soft-foreground': 'info-soft' }[h];
      add(h, 'label', [...surf, [own, T[own]]]);
    }
    for (const [fg, bg] of [['primary-foreground', 'primary'], ['ai-on-fill', 'ai-fill'], ['success-foreground', 'success'], ['warning-foreground', 'warning'], ['destructive-foreground', 'destructive'], ['info-foreground', 'info'], ['sidebar-primary-foreground', 'sidebar-primary'], ['surface-inverse-foreground', 'surface-inverse']])
      add(fg, 'label', [[bg, T[bg]]]);
    for (const u of ['ring', 'ai-ring', 'ai-solid', 'control-line', 'brand-solid', 'state-ready', 'state-working', 'state-needs-you', 'state-done', 'state-failed', 'state-paused', 'success-solid', 'warning-solid', 'destructive-solid', 'info-solid'])
      add(u, 'ui', surf);
    add('ai-solid', 'ui', [['ai-bg-subtle', T['ai-bg-subtle']]]);
    T['ai-gradient-stops'].forEach((s, k) => { T[`ai-gradient-stop-${k + 1}`] = s; add(`ai-gradient-stop-${k + 1}`, 'ui', [['background', T.background], ['card', T.card], ['popover', T.popover]]); });
    for (let k = 1; k <= 8; k++) add(`chart-${k}`, 'ui', [['card', T.card], ['background', T.background]]);
  }
  return rows;
}

function cvd(B) {
  const out = [];
  for (const mode of ['light', 'dark']) {
    const T = B[mode];
    const set = { brand: T['brand-solid'], ai: T['ai-solid'], success: T['success-solid'], warning: T['warning-solid'], error: T['destructive-solid'], info: T['info-solid'] };
    const fgSet = { brand: T['brand-fg'], ai: T['ai-fg'], warning: T['warning-soft-foreground'], error: T['destructive-soft-foreground'], info: T['info-soft-foreground'] };
    for (const [kind, S] of [['solid', set], ['fg', fgSet]]) {
      const keys = Object.keys(S);
      for (const type of ['normal', 'deuteranopia', 'protanopia', 'tritanopia']) {
        const sim = Object.fromEntries(keys.map((k) => [k, type === 'normal' ? S[k] : simulateCVD(S[k], type)]));
        for (let x = 0; x < keys.length; x++) for (let y = x + 1; y < keys.length; y++) {
          const [p, q] = [keys[x], keys[y]];
          if ((p === 'brand' && q === 'success') || (p === 'success' && q === 'brand')) continue; // same family by design
          out.push({ mode, kind, type, pair: `${p}/${q}`, d: +deltaEOK(hexToOklab(sim[p]), hexToOklab(sim[q])).toFixed(3) });
        }
      }
    }
    // chart: min pairwise distance per CVD type
    const ch = Array.from({ length: 8 }, (_, k) => T[`chart-${k + 1}`]);
    for (const type of ['normal', 'deuteranopia', 'protanopia', 'tritanopia']) {
      const sim = ch.map((c) => (type === 'normal' ? c : simulateCVD(c, type)));
      let min = 9, pair = '';
      for (let x = 0; x < 8; x++) for (let y = x + 1; y < 8; y++) { const d = deltaEOK(hexToOklab(sim[x]), hexToOklab(sim[y])); if (d < min) { min = d; pair = `chart-${x + 1}/chart-${y + 1}`; } }
      out.push({ mode, kind: 'chart', type, pair, d: +min.toFixed(3) });
    }
  }
  return out;
}

function detectorSummary(B) {
  const rows = [];
  const add = (group, name, hex, kind) => {
    const n = nearestRef(hex); const [, C] = hexToOklch(hex);
    const tint = C < 0.03 ? neutralTintDistance(hex) : null;
    rows.push({ group, name, hex, oklch: fmtOklch(hex), d: +n.d.toFixed(4), near: `${n.set} ${n.name} ${n.hex}`, kind, tint: tint ? +tint.d.toFixed(4) : null, tintRef: tint?.id });
  };
  for (const [rn, R] of Object.entries(B.ramps)) for (const s of STEPS) {
    const st = R.steps[s];
    const [l0, c0] = hexToOklch(st.hex);
    const kind = rn === 'neutral' ? 'neutral' : isTint(l0, c0) ? 'tint/shade' : rn === 'green' ? 'identity' : 'chromatic';
    add(rn, `${rn}-${s}`, st.hex, kind);
  }
  for (const [k, v] of Object.entries(B.neutralDark)) add('neutral-dark', `neutral-${k}`, v, 'neutral');
  for (const [rn, S] of Object.entries(B.darkSets)) for (const [k, v] of Object.entries(S)) { const [l0, c0] = hexToOklch(v.hex); add(`${rn}-dark`, `${rn}-d-${k}`, v.hex, k.startsWith('subtle') || isTint(l0, c0) ? 'tint/shade' : rn === 'green' ? 'identity' : 'chromatic'); }
  B.chart.forEach((c, k) => k && add('chart', `chart-${k + 1}`, c.hex, 'chromatic'));
  B.chartDark.forEach((c, k) => k && add('chart-dark', `chart-d-${k + 1}`, c.hex, 'chromatic'));
  add('gradient', 'ai-gradient-light-2', B.grad.light.hex, 'chromatic'); add('gradient', 'ai-gradient-dark-2', B.grad.dark.hex, 'chromatic');
  return rows;
}

// ---------------- CSS ----------------
function css(B) {
  const L = [];
  const pr = (name, hex) => `  --${name}: ${hex}; /* ${fmtOklch(hex)} */`;
  L.push(`/* Raya palette, direction "${B.D.name}". Generated by docs/frontend-foundation/color/build.mjs. Do not hand-edit; change the OKLCH spec and rebuild. */`);
  L.push('/* ---- paste into src/tokens/primitives.css (tier 1: the only place hex lives) ---- */', ':root {');
  L.push(pr('neutral-0', '#FFFFFF'), pr('neutral-25', B.neutralExtras[25]));
  for (const s of STEPS) { L.push(pr(`neutral-${s}`, B.ramps.neutral.steps[s].hex)); if (s === 400) L.push(pr('neutral-450', B.neutralExtras[450])); if (s === 800) L.push(pr('neutral-850', B.neutralExtras[850])); }
  L.push('  /* dark-mode neutral surfaces: their own scale, never the light ramp reversed */');
  for (const [k, v] of Object.entries(B.neutralDark)) L.push(pr(`neutral-${k}`, v));
  for (const rn of ['green', 'ai', 'error', 'warning', 'info']) {
    const prefix = rn === 'ai' ? B.D.id : rn === 'error' ? 'red' : rn === 'warning' ? 'amber' : rn === 'info' ? (B.D.id === 'neel' ? 'peacock' : 'blue') : 'green';
    for (const s of STEPS) L.push(pr(`${prefix}-${s}`, B.ramps[rn].steps[s].hex));
    for (const [k, v] of Object.entries(B.darkSets[rn])) L.push(pr(`${prefix}-d-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}`, v.hex));
  }
  B.chart.forEach((c, k) => k && L.push(pr(`chart-hue-${k + 1}`, c.hex)));
  B.chartDark.forEach((c, k) => k && L.push(pr(`chart-hue-d-${k + 1}`, c.hex)));
  L.push('}', '', '/* ---- paste into src/tokens/semantic.css (tier 2). Values are resolved hex here for review; the build should point them at the primitives above. ---- */');
  const keys = Object.keys(B.light).filter((k) => !k.endsWith('-stops') && !k.startsWith('ai-gradient-stop'));
  const block = (T) => keys.map((k) => `  --${k}: ${T[k]};`).join('\n');
  L.push(':root {', block(B.light), '  --ai: var(--ai-fg); --ai-soft: var(--ai-bg-subtle); --ai-line: var(--ai-border); /* PLAN 4.2 aliases */', '}');
  L.push('.dark, :root[data-theme="dark"] {', block(B.dark), '}');
  L.push('/* Fallback for engines without gradient interpolation spaces */', '@supports not (background: linear-gradient(in oklch, red, blue)) {',
    `  :root { --ai-gradient: linear-gradient(135deg, ${B.light['ai-gradient-stops'][0]} 0%, ${B.light['ai-gradient-stops'][1]} 100%); }`,
    `  .dark, :root[data-theme="dark"] { --ai-gradient: linear-gradient(135deg, ${B.dark['ai-gradient-stops'][0]} 0%, ${B.dark['ai-gradient-stops'][1]} 100%); }`, '}');
  return L.join('\n') + '\n';
}

// ---------------- markdown tables ----------------
function tables(B, C, V, X) {
  const o = [];
  o.push(`### Primitive ramps (light-mode ramps, OKLCH first)\n`);
  o.push('| Step | ' + ['neutral', 'green', 'ai', 'error', 'warning', 'info'].join(' | ') + ' |');
  o.push('|---|' + '---|'.repeat(6));
  for (const s of STEPS) o.push(`| ${s} | ` + ['neutral', 'green', 'ai', 'error', 'warning', 'info'].map((r) => { const h = B.ramps[r].steps[s].hex; return `\`${h}\` ${fmtOklch(h).replace('oklch', '')}`; }).join(' | ') + ' |');
  o.push(`\nNeutral extras: 0 \`#FFFFFF\`, 25 \`${B.neutralExtras[25]}\`, 450 \`${B.neutralExtras[450]}\`, 850 \`${B.neutralExtras[850]}\`.\n`);
  o.push('### Dark-mode primitives (tuned separately)\n');
  o.push('| Neutral surface | Hex | OKLCH |', '|---|---|---|');
  for (const [k, v] of Object.entries(B.neutralDark)) o.push(`| ${k} | \`${v}\` | ${fmtOklch(v)} |`);
  o.push('\n| Hue | subtle | subtle-hover | border | fill | fill-hover | solid | fg |', '|---|---|---|---|---|---|---|---|');
  for (const [rn, S] of Object.entries(B.darkSets)) o.push(`| ${rn} | ` + ['subtle', 'subtleHover', 'border', 'fill', 'fillHover', 'solid', 'fg'].map((k) => `\`${S[k].hex}\``).join(' | ') + ' |');
  o.push('\n### Semantic tokens\n', '| Token | Light | Dark |', '|---|---|---|');
  for (const k of Object.keys(B.light)) { if (k.endsWith('-stops') || k.startsWith('ai-gradient-stop')) continue; o.push(`| \`--${k}\` | \`${B.light[k]}\` | \`${B.dark[k]}\` |`); }
  o.push('\n### Contrast (WCAG 2.x ratio and APCA Lc, every pair on every surface it can sit on)\n');
  o.push('Targets: body text 4.5:1 and Lc 75; labels and hue text 4.5:1 and Lc 60; non-text (rings, dots, control edges, chart marks) 3:1 and Lc 45; disabled (advisory, WCAG-exempt) 3:1 and Lc 30.\n');
  o.push('| Mode | Foreground | On | Role | WCAG | APCA Lc | Pass |', '|---|---|---|---|---|---|---|');
  for (const r of C) o.push(`| ${r.mode} | \`${r.fg}\` ${r.fgHex} | \`${r.bg}\` ${r.bgHex} | ${r.role} | ${r.wcag.toFixed(2)} | ${r.apca.toFixed(1)} | ${r.pass ? 'yes' : '**NO**'} |`);
  o.push('\n### Colour-vision deficiency separation (deltaE OK between simulated colours, Machado 2009 severity 1.0)\n');
  o.push('Brand and success are the same green by design and are separated by form (filled action vs soft badge with a check glyph), so that pair is not scored.\n');
  const groups = {};
  for (const r of V) { const k = `${r.mode} ${r.kind}`; (groups[k] ||= []).push(r); }
  o.push('| Mode | Set | Pair | Normal | Deuteranopia | Protanopia | Tritanopia |', '|---|---|---|---|---|---|---|');
  for (const [k, rs] of Object.entries(groups)) {
    const pairs = [...new Set(rs.map((r) => r.pair))];
    if (rs[0].kind === 'chart') { const by = Object.fromEntries(rs.map((r) => [r.type, r])); o.push(`| ${rs[0].mode} | chart min pair | | ${by.normal.d} (${by.normal.pair}) | ${by.deuteranopia.d} (${by.deuteranopia.pair}) | ${by.protanopia.d} (${by.protanopia.pair}) | ${by.tritanopia.d} (${by.tritanopia.pair}) |`); continue; }
    for (const p of pairs) { const by = Object.fromEntries(rs.filter((r) => r.pair === p).map((r) => [r.type, r.d])); o.push(`| ${rs[0].mode} | ${rs[0].kind} | ${p} | ${by.normal} | ${by.deuteranopia} | ${by.protanopia} | ${by.tritanopia} |`); }
  }
  o.push('\n### Generic-palette detector (nearest of ' + REFS.length + ' reference colours)\n');
  o.push('Chromatic colours must clear deltaE OK 0.04. Tints (50, 100, dark subtle bgs), shades (950) and neutrals cannot clear it at any hue because every system ships a near-white and a near-black; they are judged by tint distance at matched lightness instead (a/b plane, target at least 0.008).\n');
  const rampMin = {};
  for (const r of X) { const k = `${r.group}|${r.kind}`; if (!rampMin[k] || r.d < rampMin[k].d) rampMin[k] = r; }
  const tintMinBy = {};
  for (const r of X.filter((r) => r.kind === 'neutral' && r.tint !== null)) if (!tintMinBy[r.group] || r.tint < tintMinBy[r.group].tint) tintMinBy[r.group] = r;
  o.push('#### Minimum distance per ramp and class\n', '| Ramp | Class | Min dE OK | At | Nearest reference | Bar |', '|---|---|---|---|---|---|');
  for (const [k, r] of Object.entries(rampMin)) { const [g, kind] = k.split('|'); o.push(`| ${g} | ${kind} | ${r.d.toFixed(3)} | ${r.name} \`${r.hex}\` | ${r.near} | ${kind === 'chromatic' ? '0.040' : kind === 'identity' ? '0.030 (green identity band)' : kind === 'neutral' ? `tint ${tintMinBy[g] ? tintMinBy[g].tint.toFixed(3) + ' at ' + tintMinBy[g].name : 'n/a'}` : 'exempt band'} |`); }
  o.push('\n#### Every colour\n');
  o.push('| Group | Token | Hex | OKLCH | Nearest reference | dE OK | Class | Verdict |', '|---|---|---|---|---|---|---|---|');
  for (const r of X) {
    const v = r.kind === 'identity' ? (r.d >= 0.03 ? 'identity band ok' : '**under 0.03**') : r.kind === 'chromatic' ? (r.d >= 0.04 ? 'clear' : '**NEAR-COPY**') : r.kind === 'neutral' ? (r.tint !== null ? (r.tint >= 0.008 ? `tint ${r.tint.toFixed(3)} ok` : `tint ${r.tint.toFixed(3)} low`) : 'n/a') : (r.d >= 0.04 ? 'clear' : 'exempt band');
    o.push(`| ${r.group} | ${r.name} | \`${r.hex}\` | ${r.oklch} | ${r.near} | ${r.d.toFixed(3)} | ${r.kind} | ${v} |`);
  }
  return o.join('\n') + '\n';
}

// ---------------- run ----------------
const all = [];
mkdirSync(join(HERE, 'tables'), { recursive: true });
for (const D of DIRECTIONS) {
  const B = buildDirection(D);
  const C = checks(B), V = cvd(B), X = detectorSummary(B);
  const minByGroup = {};
  for (const r of X) { const k = r.group; if (!minByGroup[k] || r.d < minByGroup[k].d) minByGroup[k] = r; }
  const chromaticMin = {};
  for (const r of X.filter((r) => r.kind === 'chromatic')) { const k = r.group; if (!chromaticMin[k] || r.d < chromaticMin[k].d) chromaticMin[k] = r; }
  const tintMin = X.filter((r) => r.kind === 'neutral' && r.tint !== null).reduce((m, r) => (m && m.tint <= r.tint ? m : r), null);
  const fails = C.filter((r) => !r.pass);
  const nearCopies = X.filter((r) => r.kind === 'chromatic' && r.d < 0.04);
  writeFileSync(join(HERE, 'tables', `${D.id}.md`), tables(B, C, V, X));
  writeFileSync(join(HERE, `palette-${D.id}.css`), css(B));
  // palette.css is now written by build-v2.mjs (Jamun v2); v1 stays in palette-jamun.css
  all.push({ id: D.id, name: D.name, tagline: D.tagline, story: D.story, ramps: Object.fromEntries(Object.entries(B.ramps).map(([k, R]) => [k, Object.fromEntries(STEPS.map((s) => [s, R.steps[s].hex]))])), neutralExtras: B.neutralExtras, neutralDark: B.neutralDark, darkSets: Object.fromEntries(Object.entries(B.darkSets).map(([k, S]) => [k, Object.fromEntries(Object.entries(S).map(([q, v]) => [q, v.hex]))])), light: B.light, dark: B.dark, picks: B.picks, summary: { identityMin: Math.min(...X.filter((r) => r.kind === 'identity').map((r) => r.d)), contrastPairs: C.length, contrastFails: fails, nearCopies, chromaticMin, minByGroup, tintMin, cvdMin: V.reduce((m, r) => (!m || r.d < m.d ? r : m), null), cvd: V } });
  console.log(`\n== ${D.name}: ${C.length} contrast pairs, ${fails.length} fail; ${nearCopies.length} chromatic near-copies; neutral min tint ${tintMin?.tint} (${tintMin?.name})`);
  for (const f of fails) console.log(`  FAIL ${f.mode} ${f.fg} ${f.fgHex} on ${f.bg} ${f.bgHex} ${f.role}: ${f.wcag} / Lc ${f.apca}`);
  for (const nc of nearCopies) console.log(`  NEAR ${nc.name} ${nc.hex} ${nc.oklch} -> ${nc.near} ${nc.d}`);
  console.log('  chromatic min per group:', Object.entries(chromaticMin).map(([k, r]) => `${k} ${r.d.toFixed(3)}`).join(', '));
  console.log('  green:', STEPS.map((s) => `${s}:${B.ramps.green.steps[s].hex}(${B.ramps.green.steps[s].d.toFixed(3)})`).join(' '), Object.entries(B.darkSets.green).map(([k, v]) => `${k}:${v.hex}(${v.d.toFixed(3)})`).join(' '));
  console.log('  neutral tint:', X.filter((r) => r.kind === 'neutral').map((r) => `${r.name.replace('neutral-', '')}:${r.tint?.toFixed(3)}`).join(' '));
  console.log('  key:', ['brand', 'brand-solid', 'primary', 'ai-fg', 'ai-solid', 'background', 'foreground', 'muted-foreground'].map((k) => `${k} ${B.light[k]}/${B.dark[k]}`).join(' | '));
  const low = V.filter((r) => r.kind !== 'chart' && r.d < 0.08); for (const r of low) console.log(`  CVD low ${r.mode} ${r.kind} ${r.type} ${r.pair} ${r.d}`);
  const lowc = V.filter((r) => r.kind === 'chart' && r.d < 0.06); for (const r of lowc) console.log(`  CVD chart low ${r.mode} ${r.type} ${r.pair} ${r.d}`);
}
writeFileSync(join(HERE, 'directions.json'), JSON.stringify(all, null, 1));
