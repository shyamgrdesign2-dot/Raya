#!/usr/bin/env node
// Raya generic-palette detector. No dependencies.
// Reports, for every hex in a palette, the nearest colour from the palettes AI coding agents copy by default,
// with the distance in deltaE OK (Euclidean distance in OKLab, Ottosson 2020). Under 0.04 = near-copy.
//
// Usage:
//   node detector.mjs '#0A7A45' '#6941C6'          hexes as arguments
//   node detector.mjs palette.json                  {"name": "#hex", ...} or ["#hex", ...] or nested objects
//   node detector.mjs --current                     the PLAN 4.2 / audit 05 / audit 08 proposal
//   add --threshold 0.04 to change the near-copy bar, --json for machine output
//
// Library: import { hexToOklab, oklchToHex, deltaEOK, nearestRef, REFS, contrast, apcaLc, simulateCVD } from './detector.mjs'

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// ---------- colour maths ----------
const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const linearToSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToRgb(hex) {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export function rgbToHex([r, g, b]) {
  const to = (x) => Math.round(clamp01(x) * 255).toString(16).padStart(2, '0');
  return ('#' + to(r) + to(g) + to(b)).toUpperCase();
}
export function linRgbToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export function oklabToLinRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
export const hexToOklab = (hex) => linRgbToOklab(hexToRgb(hex).map(srgbToLinear));
export function labToLch([L, a, b]) {
  const C = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return [L, C, C < 1e-4 ? 0 : h];
}
export const lchToLab = ([L, C, h]) => [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)];
export const hexToOklch = (hex) => labToLch(hexToOklab(hex));
const inGamut = (rgb) => rgb.every((c) => c >= -1e-5 && c <= 1 + 1e-5);
// OKLCH -> hex with gamut mapping by chroma reduction at constant L and h (CSS Color 4 style, simplified)
export function oklchToHex([L, C, h]) {
  let rgb = oklabToLinRgb(lchToLab([L, C, h]));
  if (!inGamut(rgb)) {
    let lo = 0, hi = C;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklabToLinRgb(lchToLab([L, mid, h])))) lo = mid; else hi = mid;
    }
    rgb = oklabToLinRgb(lchToLab([L, lo, h]));
  }
  return rgbToHex(rgb.map((c) => linearToSrgb(clamp01(c))));
}
export const maxChroma = (L, h) => {
  let lo = 0, hi = 0.4;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (inGamut(oklabToLinRgb(lchToLab([L, mid, h])))) lo = mid; else hi = mid; }
  return lo;
};
export const deltaEOK = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const fmtOklch = (hex) => { const [L, C, h] = hexToOklch(hex); return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${h.toFixed(1)})`; };

// WCAG 2.x relative luminance and contrast
export const luminance = (hex) => { const [r, g, b] = hexToRgb(hex).map(srgbToLinear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// APCA 0.0.98G-4g (W3 SAPC). Returns Lc, signed (positive = dark text on light bg). Use Math.abs for thresholds.
export function apcaLc(textHex, bgHex) {
  const Y = (hex) => { const [r, g, b] = hexToRgb(hex).map((c) => c ** 2.4); return 0.2126729 * r + 0.7151522 * g + 0.072175 * b; };
  const clampY = (y) => (y > 0.022 ? y : y + (0.022 - y) ** 1.414);
  const yt = clampY(Y(textHex)), yb = clampY(Y(bgHex));
  if (Math.abs(yb - yt) < 0.0005) return 0;
  let out;
  if (yb > yt) { const s = (yb ** 0.56 - yt ** 0.57) * 1.14; out = s < 0.1 ? 0 : s - 0.027; }
  else { const s = (yb ** 0.65 - yt ** 0.62) * 1.14; out = s > -0.1 ? 0 : s + 0.027; }
  return out * 100;
}

// Colour-vision deficiency simulation: Machado, Oliveira, Fernandes 2009, severity 1.0, applied in linear sRGB
const CVD = {
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
export function simulateCVD(hex, type) {
  const m = CVD[type];
  const rgb = hexToRgb(hex).map(srgbToLinear);
  const out = m.map((row) => row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]);
  return rgbToHex(out.map((c) => linearToSrgb(clamp01(c))));
}

// ---------- reference palettes agents copy ----------
// Compact encoding: steps listed in order. Hex sets are exact public values; v4 / shadcn v4 values are the published OKLCH.
const TW_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const TW3 = {
  slate: 'f8fafc f1f5f9 e2e8f0 cbd5e1 94a3b8 64748b 475569 334155 1e293b 0f172a 020617',
  gray: 'f9fafb f3f4f6 e5e7eb d1d5db 9ca3af 6b7280 4b5563 374151 1f2937 111827 030712',
  zinc: 'fafafa f4f4f5 e4e4e7 d4d4d8 a1a1aa 71717a 52525b 3f3f46 27272a 18181b 09090b',
  neutral: 'fafafa f5f5f5 e5e5e5 d4d4d4 a3a3a3 737373 525252 404040 262626 171717 0a0a0a',
  stone: 'fafaf9 f5f5f4 e7e5e4 d6d3d1 a8a29e 78716c 57534e 44403c 292524 1c1917 0c0a09',
  red: 'fef2f2 fee2e2 fecaca fca5a5 f87171 ef4444 dc2626 b91c1c 991b1b 7f1d1d 450a0a',
  orange: 'fff7ed ffedd5 fed7aa fdba74 fb923c f97316 ea580c c2410c 9a3412 7c2d12 431407',
  amber: 'fffbeb fef3c7 fde68a fcd34d fbbf24 f59e0b d97706 b45309 92400e 78350f 451a03',
  yellow: 'fefce8 fef9c3 fef08a fde047 facc15 eab308 ca8a04 a16207 854d0e 713f12 422006',
  lime: 'f7fee7 ecfccb d9f99d bef264 a3e635 84cc16 65a30d 4d7c0f 3f6212 365314 1a2e05',
  green: 'f0fdf4 dcfce7 bbf7d0 86efac 4ade80 22c55e 16a34a 15803d 166534 14532d 052e16',
  emerald: 'ecfdf5 d1fae5 a7f3d0 6ee7b7 34d399 10b981 059669 047857 065f46 064e3b 022c22',
  teal: 'f0fdfa ccfbf1 99f6e4 5eead4 2dd4bf 14b8a6 0d9488 0f766e 115e59 134e4a 042f2e',
  cyan: 'ecfeff cffafe a5f3fc 67e8f9 22d3ee 06b6d4 0891b2 0e7490 155e75 164e63 083344',
  sky: 'f0f9ff e0f2fe bae6fd 7dd3fc 38bdf8 0ea5e9 0284c7 0369a1 075985 0c4a6e 082f49',
  blue: 'eff6ff dbeafe bfdbfe 93c5fd 60a5fa 3b82f6 2563eb 1d4ed8 1e40af 1e3a8a 172554',
  indigo: 'eef2ff e0e7ff c7d2fe a5b4fc 818cf8 6366f1 4f46e5 4338ca 3730a3 312e81 1e1b4b',
  violet: 'f5f3ff ede9fe ddd6fe c4b5fd a78bfa 8b5cf6 7c3aed 6d28d9 5b21b6 4c1d95 2e1065',
  purple: 'faf5ff f3e8ff e9d5ff d8b4fe c084fc a855f7 9333ea 7e22ce 6b21a8 581c87 3b0764',
  fuchsia: 'fdf4ff fae8ff f5d0fe f0abfc e879f9 d946ef c026d3 a21caf 86198f 701a75 4a044e',
  pink: 'fdf2f8 fce7f3 fbcfe8 f9a8d4 f472b6 ec4899 db2777 be185d 9d174d 831843 500724',
  rose: 'fff1f2 ffe4e6 fecdd3 fda4af fb7185 f43f5e e11d48 be123c 9f1239 881337 4c0519',
};
// Tailwind v4 (also shadcn/ui v4 base colours, which are these exact OKLCH values). "L C H" per step.
const TW4 = {
  slate: '98.4 .003 247.9|96.8 .007 247.9|92.9 .013 255.5|86.9 .022 252.9|70.4 .04 256.8|55.4 .046 257.4|44.6 .043 257.3|37.2 .044 257.3|27.9 .041 260|20.8 .042 265.8|12.9 .042 264.7',
  gray: '98.5 .002 247.8|96.7 .003 264.5|92.8 .006 264.5|87.2 .01 258.3|70.7 .022 261.3|55.1 .027 264.4|44.6 .03 256.8|37.3 .034 259.7|27.8 .033 256.8|21 .034 264.7|13 .028 261.7',
  zinc: '98.5 0 0|96.7 .001 286.4|92 .004 286.3|87.1 .006 286.3|70.5 .015 286.1|55.2 .016 285.9|44.2 .017 285.8|37 .013 285.8|27.4 .006 286|21 .006 285.9|14.1 .005 285.8',
  neutral: '98.5 0 0|97 0 0|92.2 0 0|87 0 0|70.8 0 0|55.6 0 0|43.9 0 0|37.1 0 0|26.9 0 0|20.5 0 0|14.5 0 0',
  stone: '98.5 .001 106.4|97 .001 106.4|92.3 .003 48.7|86.9 .005 56.4|70.9 .01 56.3|55.3 .013 58.1|44.4 .011 73.6|37.4 .01 67.6|26.8 .007 34.3|21.6 .006 56|14.7 .004 49.3',
  green: '98.2 .018 155.8|96.2 .044 156.7|92.5 .084 156|87.1 .15 154.4|79.2 .209 151.7|72.3 .219 149.6|62.7 .194 149.2|52.7 .154 150.1|44.8 .119 151.3|39.3 .095 152.5|26.6 .065 152.9',
  emerald: '97.9 .021 166.1|95 .052 163.1|90.5 .093 164.2|84.5 .143 165|76.5 .177 163.2|69.6 .17 162.5|59.6 .145 163.2|50.8 .118 165.6|43.2 .095 166.9|37.8 .077 168.9|26.2 .051 172.6',
  teal: '98.4 .014 180.7|95.3 .051 180.8|91 .096 180.4|85.5 .138 181.1|77.7 .152 181.9|70.4 .14 182.5|60 .118 184.7|51.1 .096 186.4|43.7 .078 188.2|38.6 .063 188.4|27.7 .046 192.5',
  cyan: '98.4 .019 200.9|95.6 .045 203.4|91.7 .08 205|86.5 .127 207.1|78.9 .154 211.5|71.5 .143 215.2|60.9 .126 221.7|52 .105 223.1|45 .085 224.3|39.8 .07 227.4|30.2 .056 229.7',
  sky: '97.7 .013 236.6|95.1 .026 236.8|90.1 .058 230.9|82.8 .111 230.3|74.6 .16 232.7|68.5 .169 237.3|58.8 .158 242|50 .134 242.7|44.3 .11 240.8|39.1 .09 240.9|29.3 .066 243.2',
  blue: '97 .014 254.6|93.2 .032 255.6|88.2 .059 254.1|80.9 .105 251.8|70.7 .165 254.6|62.3 .214 259.8|54.6 .245 262.9|48.8 .243 264.4|42.4 .199 265.6|37.9 .146 265.5|28.2 .091 267.9',
  indigo: '96.2 .018 272.3|93 .034 272.8|87 .065 274|78.5 .115 274.7|67.3 .182 276.9|58.5 .233 277.1|51.1 .262 277|45.7 .24 277|39.8 .195 277.4|35.9 .144 278.7|25.7 .09 281.3',
  violet: '96.9 .016 293.8|94.3 .029 294.6|89.4 .057 293.3|81.1 .111 293.6|70.2 .183 293.5|60.6 .25 292.7|54.1 .281 293|49.1 .27 292.6|43.2 .232 292.8|38 .189 293.7|28.3 .141 291.1',
  purple: '97.7 .014 308.3|94.6 .033 307.2|90.2 .063 306.7|82.7 .119 306.4|71.4 .203 305.5|62.7 .265 303.9|55.8 .288 302.3|49.6 .265 301.9|43.8 .218 303.7|38.1 .176 305|29.1 .149 302.7',
  fuchsia: '97.7 .017 320.1|95.2 .037 318.9|90.3 .076 319.6|83.3 .145 321.4|74 .238 322.2|66.7 .295 322.2|59.1 .293 322.9|51.8 .253 323.9|45.2 .211 324.6|40.1 .17 325.6|29.3 .136 325.7',
  pink: '97.1 .014 343.2|94.8 .028 342.3|89.9 .061 343.2|82.3 .12 346|71.8 .202 349.8|65.6 .241 354.3|59.2 .249 .6|52.5 .223 4|45.9 .187 3.8|40.8 .153 2.4|28.4 .109 3.9',
  rose: '96.9 .015 12.4|94.1 .03 12.6|89.2 .058 10|81 .117 11.6|71.2 .194 13.4|64.5 .246 16.4|58.6 .253 17.6|51.4 .222 16.9|45.5 .188 13.7|41 .159 10.3|27.1 .105 12.1',
  red: '97.1 .013 17.4|93.6 .032 17.7|88.5 .062 18.3|80.8 .114 19.6|70.4 .191 22.2|63.7 .237 25.3|57.7 .245 27.3|50.5 .213 27.5|44.4 .177 26.9|39.6 .141 25.7|25.8 .092 26',
  orange: '98 .016 73.7|95.4 .038 75.2|90.1 .076 70.7|83.7 .128 66.3|75 .183 55.9|70.5 .213 47.6|64.6 .222 41.1|55.3 .195 38.4|47 .157 37.3|40.8 .123 38.2|26.6 .079 36.3',
  amber: '98.7 .022 95.3|96.2 .059 95.6|92.4 .12 95.7|87.9 .169 91.6|82.8 .189 84.4|76.9 .188 70.1|66.6 .179 58.3|55.5 .163 49|47.3 .137 46.2|41.4 .112 45.9|27.9 .077 45.6',
};
// Radix Colors, light 1..12 and dark 1..12 where listed
const RADIX = {
  gray: 'fcfcfc f9f9f9 f0f0f0 e8e8e8 e0e0e0 d9d9d9 cecece bbbbbb 8d8d8d 838383 646464 202020',
  'gray-dark': '111111 191919 222222 2a2a2a 313131 3a3a3a 484848 606060 6e6e6e 7b7b7b b4b4b4 eeeeee',
  mauve: 'fdfcfd faf9fb f2eff3 eae7ec e3dfe6 dbd8e0 d0cdd7 bcbac7 8e8c99 84828e 65636d 211f26',
  'mauve-dark': '121113 1a191b 232225 2b292d 323035 3c393f 49474e 625f69 6f6d78 7c7a85 b5b2bc eeeef0',
  slate: 'fcfcfd f9f9fb f0f0f3 e8e8ec e0e1e6 d9d9e0 cdced6 b9bbc6 8b8d98 80838d 60646c 1c2024',
  'slate-dark': '111113 18191b 212225 272a2d 2e3135 363a3f 43484e 5a6169 696e77 777b84 b0b4ba edeef0',
  sage: 'fbfdfc f7f9f8 eef1f0 e6e9e8 dfe2e0 d7dad9 cbcfcd b8bcba 868e8b 7c8481 5f6563 1a211e',
  'sage-dark': '101211 171918 202221 272a29 2e3130 373b39 444947 5b625f 63706b 717d79 adb5b2 eceeed',
  olive: 'fcfdfc f8faf8 eff1ef e7e9e7 dfe2df d7dad7 cccfcc b9bcb8 898e87 7f847d 60655f 1d211c',
  'olive-dark': '111210 181917 212220 282a27 2f312e 383a36 454843 5c625b 687066 767d74 afb5ad eceeec',
  sand: 'fdfdfc f9f9f8 f1f0ef e9e8e6 e2e1de dad9d6 cfceca bcbbb5 8d8d86 82827c 63635e 21201c',
  'sand-dark': '111110 191918 222221 2a2a28 31312e 3b3a37 494844 62605b 6f6d66 7c7b74 b5b3ad eeeeec',
  violet: 'fdfcfe faf8ff f4f0fe ebe4ff e1d9ff d4cafe c2b5f5 aa99ec 6e56cf 654dc4 6550b9 2f265f',
  'violet-dark': '14121f 1b1525 291f43 33255b 3c2e69 473876 56468b 6958ad 6e56cf 7d66d9 baa7ff e2ddfe',
  iris: 'fdfdff f8f8ff f0f1fe e6e7ff dadcff cbcdff b8baf8 9b9ef0 5b5bd6 5151cd 5753c6 272962',
  'iris-dark': '13131e 171625 202248 262a65 303374 3d3e82 4a4a95 5958b1 5b5bd6 6e6ade b1a9ff e0dffe',
  indigo: 'fdfdfe f7f9ff edf2fe e1e9ff d2deff c1d0ff abbdf9 8da4ef 3e63dd 3358d4 3a5bc7 1f2d5c',
  'indigo-dark': '11131f 141726 182449 1d2e62 253974 304384 3a4f97 435db1 3e63dd 5472e4 9eb1ff d6e1ff',
  blue: 'fbfdff f4faff e6f4fe d5efff c2e5ff acd8fc 8ec8f6 5eb1ef 0090ff 0588f0 0d74ce 113264',
  'blue-dark': '0d1520 111927 0d2847 003362 004074 104d87 205d9e 2870bd 0090ff 3b9eff 70b8ff c2e6ff',
  teal: 'fafefd f3fbf9 e0f8f3 ccf3ea b8eae0 a1ded2 83cdc1 53b9ab 12a594 0d9b8a 008573 0d3d38',
  grass: 'fbfefb f5fbf5 e9f6e9 daf1db c9e8ca b2ddb5 94ce9a 65ba74 46a758 3e9b4f 2a7e3b 203c25',
  'grass-dark': '0e1511 141a15 1b2a1e 1d3a24 25482d 2d5736 366740 3e7949 46a758 53b365 71d083 c2f0c2',
  green: 'fbfefc f4fbf6 e6f6eb d6f1df c4e8d1 adddc0 8eceaa 5bb98b 30a46c 2b9a66 218358 193b2d',
  'green-dark': '0e1512 121b17 132d21 113b29 174933 20573e 28684a 2f7c57 30a46c 33b074 3dd68c b1f1cb',
  jade: 'fbfefd f4fbf7 e6f7ed d6f1e3 c3e9d7 acdec8 8bceb6 56ba9f 29a383 26997b 208368 1d3b31',
  'jade-dark': '0d1512 121c18 0f2e22 0b3b2c 114837 1b5745 246854 2a7e68 29a383 27b08b 1fd8a4 adf0d4',
  amber: 'fefdfb fefbe9 fff7c2 ffee9c fbe577 f3d673 e9c162 e2a336 ffc53d ffba18 ab6400 4f3422',
  'amber-dark': '16120c 1d180f 302008 3f2700 4d3000 5c3d05 714f19 8f6424 ffc53d ffd60a ffca16 ffe7b3',
  tomato: 'fffcfc fff8f7 feebe7 ffdcd3 ffcdc2 fdbdaf f5a898 ec8e7b e54d2e dd4425 d13415 5c271f',
  'tomato-dark': '181111 1f1513 391714 4e1511 5e1c16 6e2920 853a2d ac4d39 e54d2e ec6142 ff977d fbd3cb',
  red: 'fffcfc fff7f7 feebec ffdbdc ffcdce fdbdbe f4a9aa eb8e90 e5484d dc3e42 ce2c31 641723',
  'red-dark': '191111 201314 3b1219 500f1c 611623 72232d 8c333a b54548 e5484d ec5d5e ff9592 ffd1d9',
  plum: 'fefcff fdf7fd fbebfb f7def8 f2d1f3 e9c2ec ddade3 cf91d8 ab4aba a144af 953ea3 53195d',
  crimson: 'fffcfd fef7f9 ffe9f0 fedce7 facedd f3bed1 eaacc3 e093b2 e93d82 df3478 cb1d63 621639',
  pink: 'fffcfe fef7fb fee9f5 fbdcef f6cee7 efbfdd e7acd0 dd93c2 d6409f cf3897 c2298a 651249',
  cyan: 'fafdfe f2fafb def7f9 caf1f6 b5e9f0 9ddde7 7dcedc 3db9cf 00a2c7 0797b9 107d98 0d3c48',
};
// Untitled UI (v4 values; v3 values where they differ are added as -v3)
const UUI_STEPS = [25, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const UUI = {
  gray: 'FCFCFD F9FAFB F2F4F7 EAECF0 D0D5DD 98A2B3 667085 475467 344054 182230 101828 0C111D',
  'gray-cool': 'FCFCFD F9F9FB EFF1F5 DCDFEA B9C0D4 7D89B0 5D6B98 4A5578 404968 30374F 111322 0E101B',
  'gray-warm': 'FDFDFC FAFAF9 F5F5F4 E7E5E4 D7D3D0 A9A29D 79716B 57534E 44403C 292524 1C1917 171412',
  'gray-neutral': 'FCFCFD F9FAFB F3F4F6 E5E7EB D2D6DB 9DA4AE 6C737F 4D5761 384250 1F2A37 111927 0D121C',
  'gray-modern': 'FCFCFD F8FAFC EEF2F6 E3E8EF CDD5DF 9AA4B2 697586 4B5565 364152 202939 121926 0D121C',
  primary: 'FCFAFF F9F5FF F4EBFF E9D7FE D6BBFB B692F6 9E77ED 7F56D9 6941C6 53389E 42307D 2C1C5F',
  purple: 'FAFAFF F4F3FF EBE9FE D9D6FE BDB4FE 9B8AFB 7A5AF8 6938EF 5925DC 4A1FB8 3E1C96 27115F',
  violet: 'FBFAFF F5F3FF ECE9FE DDD6FE C3B5FD A48AFB 875BF7 7839EE 6927DA 5720B7 491C96 2E125E',
  indigo: 'F5F8FF EEF4FF E0EAFF C7D7FE A4BCFD 8098F9 6172F3 444CE7 3538CD 2D31A6 2D3282 1F235B',
  blue: 'F5FAFF EFF8FF D1E9FF B2DDFF 84CAFF 53B1FD 2E90FA 1570EF 175CD3 1849A9 194185 102A56',
  'blue-light': 'F5FBFF F0F9FF E0F2FE B9E6FE 7CD4FD 36BFFA 0BA5EC 0086C9 026AA2 065986 0B4A6F 062C41',
  'blue-dark': 'F5F8FF EFF4FF D1E0FF B2CCFF 84ADFF 528BFF 2970FF 155EEF 004EEB 0040C1 00359E 002266',
  cyan: 'F5FEFF ECFDFF CFF9FE A5F0FC 67E3F9 22CCEE 06AED4 088AB2 0E7090 155B75 164C63 0D2D3A',
  teal: 'F6FEFC F0FDF9 CCFBEF 99F6E0 5FE9D0 2ED3B7 15B79E 0E9384 107569 125D56 134E48 0A2926',
  success: 'F6FEF9 ECFDF3 DCFAE6 ABEFC6 75E0A7 47CD89 17B26A 079455 067647 085D3A 074D31 053321',
  'success-v3': 'F6FEF9 ECFDF3 D1FADF A6F4C5 6CE9A6 32D583 12B76A 039855 027A48 05603A 054F31 053321',
  green: 'F6FEF9 EDFCF2 D3F8DF AAF0C4 73E2A3 3CCB7F 16B364 099250 087443 095C37 084C2E 052E1C',
  'green-light': 'FAFEF5 F3FEE7 E3FBCC D0F8AB A6EF67 85E13A 66C61C 4CA30D 3B7C0F 326212 2B5314 15290A',
  moss: 'FBFDF8 F5FBEE E6F4D7 CEEAB0 ACDC79 86CB3C 669F2A 4F7A21 3F621A 335015 2B4212 1A280B',
  warning: 'FFFCF5 FFFAEB FEF0C7 FEDF89 FEC84B FDB022 F79009 DC6803 B54708 93370D 7A2E0E 4E1D09',
  error: 'FFFBFA FEF3F2 FEE4E2 FECDCA FDA29B F97066 F04438 D92D20 B42318 912018 7A271A 55160C',
  orange: 'FEFAF5 FEF6EE FDEAD7 F9DBAF F7B27A F38744 EF6820 E04F16 B93815 932F19 772917 511C10',
  'orange-dark': 'FFF9F5 FFF4ED FFE6D5 FFD6AE FF9C66 FF692E FF4405 E62E05 BC1B06 97180C 771A0D 57130A',
  yellow: 'FEFDF0 FEFBE8 FEF7C3 FEEE95 FDE272 FAC515 EAAA08 CA8504 A15C07 854A0E 713B12 542C0D',
  rose: 'FFF5F6 FFF1F3 FFE4E8 FECDD6 FEA3B4 FD6F8E F63D68 E31B54 C01048 A11043 89123E 510B24',
  pink: 'FEF6FB FDF2FA FCE7F6 FCCEEE FAA7E0 F670C7 EE46BC DD2590 C11574 9E165F 851651 4E0D30',
  fuchsia: 'FEFAFF FDF4FF FBE8FF F6D0FE EEAAFD E478FA D444F1 BA24D5 9F1AB1 821890 6F1877 47104C',
};
const MATERIAL3 = {
  'primary': '#6750A4', 'on-primary-container': '#21005D', 'primary-container': '#EADDFF', 'secondary': '#625B71',
  'secondary-container': '#E8DEF8', 'tertiary': '#7D5260', 'tertiary-container': '#FFD8E4', 'error': '#B3261E',
  'error-container': '#F9DEDC', 'surface': '#FEF7FF', 'surface-old': '#FFFBFE', 'on-surface': '#1D1B20', 'on-surface-old': '#1C1B1F',
  'surface-variant': '#E7E0EC', 'on-surface-variant': '#49454F', 'outline': '#79747E', 'outline-variant': '#CAC4D0',
  'surface-container': '#F3EDF7', 'surface-container-high': '#ECE6F0',
  'dark-primary': '#D0BCFF', 'dark-primary-container': '#4F378B', 'dark-secondary': '#CCC2DC', 'dark-tertiary': '#EFB8C8',
  'dark-error': '#F2B8B5', 'dark-surface': '#141218', 'dark-surface-old': '#1C1B1F', 'dark-surface-container': '#211F26', 'dark-outline': '#938F99',
};
const GEIST = { // Vercel Geist (approximate public values; Geist borrows Radix scales)
  'bg-100': '#FFFFFF', 'bg-200': '#FAFAFA', 'gray-100': '#F2F2F2', 'gray-200': '#EBEBEB', 'gray-300': '#E6E6E6', 'gray-500': '#C9C9C9',
  'gray-600': '#A8A8A8', 'gray-700': '#8F8F8F', 'gray-800': '#7D7D7D', 'gray-900': '#666666', 'gray-1000': '#171717',
  'dark-bg': '#0A0A0A', 'dark-gray-900': '#A1A1A1', 'dark-gray-1000': '#EDEDED', 'dark-gray-100': '#1A1A1A', 'dark-gray-200': '#1F1F1F',
  'blue-700': '#0070F3', 'blue-800': '#0062D1', 'blue-900': '#0067D6', 'success': '#0070F3', 'error': '#EE0000', 'warning': '#F5A623',
  'violet': '#7928CA', 'pink-highlight': '#FF0080', 'cyan': '#50E3C2', 'green-700': '#45A557', 'amber-700': '#FFB224', 'red-700': '#E5484D', 'teal-700': '#12A594',
};
const SHADCN_EXTRA = { // shadcn/ui theme tokens that are not plain Tailwind steps
  'v3-chart-1': '#E76E50', 'v3-chart-2': '#2A9D90', 'v3-chart-3': '#274754', 'v3-chart-4': '#E8C468', 'v3-chart-5': '#F4A462',
  'v3-dark-chart-1': '#2662D9', 'v3-dark-chart-2': '#2EB88A', 'v3-dark-chart-3': '#E88C30', 'v3-dark-chart-4': '#AF57DB', 'v3-dark-chart-5': '#E23670',
  'v3-destructive': '#EF4444', 'v3-dark-destructive': '#7F1D1D', 'v3-slate-background-dark': '#020817', 'v3-slate-primary': '#0F172A',
};
const SHADCN_OKLCH = {
  'v4-chart-1': '64.6 .222 41.1', 'v4-chart-2': '60 .118 184.7', 'v4-chart-3': '39.8 .07 227.4', 'v4-chart-4': '82.8 .189 84.4', 'v4-chart-5': '76.9 .188 70.1',
  'v4-dark-chart-1': '48.8 .243 264.4', 'v4-dark-chart-2': '69.6 .17 162.5', 'v4-dark-chart-3': '76.9 .188 70.1', 'v4-dark-chart-4': '62.7 .265 303.9', 'v4-dark-chart-5': '64.5 .246 16.4',
  'v4-destructive': '57.7 .245 27.3', 'v4-dark-destructive': '70.4 .191 22.2', 'v4-primary': '20.5 0 0', 'v4-secondary': '97 0 0',
  'v4-muted-foreground': '55.6 0 0', 'v4-border': '92.2 0 0', 'v4-ring': '70.8 0 0', 'v4-foreground': '14.5 0 0', 'v4-dark-card': '20.5 0 0',
  'v4-dark-border': '26.9 0 0', 'v4-dark-muted-foreground': '70.8 0 0', 'v4-dark-ring': '55.6 0 0',
};
const BRANDS = {
  'linear:purple': '#5E6AD2', 'linear:dark-bg': '#08090A', 'linear:text': '#F7F8F8',
  'stripe:blurple': '#635BFF', 'stripe:blurple-new': '#533AFD', 'stripe:navy': '#0A2540', 'stripe:cyan': '#00D4FF', 'stripe:light-cyan': '#80E9FF',
  'anthropic:clay': '#D97757', 'anthropic:claude-orange': '#DA7756', 'anthropic:book-cloth': '#CC785C', 'anthropic:kraft': '#D4A27F',
  'anthropic:clay-dark': '#C15F3C', 'anthropic:ivory': '#F0EEE6', 'anthropic:ivory-light': '#FAF9F5', 'anthropic:slate-dark': '#141413', 'anthropic:cloud': '#BFBFBA',
  'openai:green': '#10A37F', 'openai:green-2': '#19C37D', 'openai:sage': '#74AA9C',
  'github:green': '#1F883D', 'github:green-2': '#2DA44E', 'github:blue': '#0969DA', 'github:fg': '#1F2328', 'github:muted': '#59636E', 'github:dark-bg': '#0D1117',
  'bootstrap:primary': '#0D6EFD', 'bootstrap:success': '#198754', 'bootstrap:danger': '#DC3545', 'bootstrap:warning': '#FFC107', 'bootstrap:info': '#0DCAF0',
};

export const REFS = (() => {
  const out = [];
  const pushHex = (set, name, hex) => out.push({ set, name, hex: ('#' + hex.replace('#', '')).toUpperCase(), lab: hexToOklab(hex) });
  const pushLch = (set, name, s) => {
    const [L, C, h] = s.trim().split(/\s+/).map(Number);
    const lab = lchToLab([L / 100, C, h]);
    out.push({ set, name, hex: oklchToHex([L / 100, C, h]), lab });
  };
  for (const [k, v] of Object.entries(TW3)) v.split(' ').forEach((h, i) => pushHex('tailwind-v3', `${k}-${TW_STEPS[i]}`, h));
  for (const [k, v] of Object.entries(TW4)) v.split('|').forEach((s, i) => pushLch('tailwind-v4/shadcn-v4', `${k}-${TW_STEPS[i]}`, s));
  for (const [k, v] of Object.entries(RADIX)) v.split(' ').forEach((h, i) => pushHex('radix', `${k}-${i + 1}`, h));
  for (const [k, v] of Object.entries(UUI)) v.split(' ').forEach((h, i) => pushHex('untitled-ui', `${k}-${UUI_STEPS[i]}`, h));
  for (const [k, v] of Object.entries(MATERIAL3)) pushHex('material-3', k, v);
  for (const [k, v] of Object.entries(GEIST)) pushHex('vercel-geist', k, v);
  for (const [k, v] of Object.entries(SHADCN_EXTRA)) pushHex('shadcn', k, v);
  for (const [k, v] of Object.entries(SHADCN_OKLCH)) pushLch('shadcn', k, v);
  for (const [k, v] of Object.entries(BRANDS)) { const [set, name] = k.split(':'); pushHex(set, name, v); }
  // pure white and pure black are not "copied palettes"; they are excluded so the bar is meaningful
  return out.filter((r) => !['#FFFFFF', '#000000'].includes(r.hex));
})();

export function nearestRef(hex, refs = REFS) {
  const lab = hexToOklab(hex);
  let best = null;
  for (const r of refs) { const d = deltaEOK(lab, r.lab); if (!best || d < best.d) best = { ...r, d }; }
  return best;
}

// Neutral fingerprint: at the same lightness, how far is our tint from each reference neutral ramp (a/b plane only)?
// Euclidean deltaE cannot clear 0.04 for near-white and near-black surfaces (every system has one), so neutrals
// are judged by tint at matched lightness instead. Returns the smallest a/b distance over all reference neutral ramps.
const NEUTRAL_RAMPS = (() => {
  const keys = [['tailwind-v3', ['slate', 'gray', 'zinc', 'neutral', 'stone']], ['tailwind-v4/shadcn-v4', ['slate', 'gray', 'zinc', 'neutral', 'stone']],
    ['radix', ['gray', 'mauve', 'slate', 'sage', 'olive', 'sand', 'gray-dark', 'mauve-dark', 'slate-dark', 'sage-dark', 'olive-dark', 'sand-dark']],
    ['untitled-ui', ['gray', 'gray-cool', 'gray-warm', 'gray-neutral', 'gray-modern']]];
  const ramps = [];
  for (const [set, names] of keys) for (const n of names) {
    const pts = REFS.filter((r) => r.set === set && r.name.replace(/-(\d+)$/, '') === n).map((r) => r.lab).sort((a, b) => a[0] - b[0]);
    if (pts.length) ramps.push({ id: `${set}:${n}`, pts });
  }
  return ramps;
})();
export function neutralTintDistance(hex) {
  const lab = hexToOklab(hex);
  let best = null;
  for (const r of NEUTRAL_RAMPS) {
    const p = r.pts;
    if (lab[0] < p[0][0] - 0.03 || lab[0] > p[p.length - 1][0] + 0.03) continue;
    let i = 0; while (i < p.length - 2 && p[i + 1][0] < lab[0]) i++;
    const t = Math.max(0, Math.min(1, (lab[0] - p[i][0]) / ((p[i + 1][0] - p[i][0]) || 1)));
    const a = p[i][1] + t * (p[i + 1][1] - p[i][1]), b = p[i][2] + t * (p[i + 1][2] - p[i][2]);
    const d = Math.hypot(lab[1] - a, lab[2] - b);
    if (!best || d < best.d) best = { id: r.id, d };
  }
  return best;
}

// ---------- the current proposal (PLAN 4.2, audit 05 4.2/4.3, audit 08 7.2) ----------
export const CURRENT = {
  'neutral-25': '#FBFBFC', 'neutral-50': '#F6F7F9', 'neutral-100': '#EEF0F3', 'neutral-200': '#E3E6EA', 'neutral-300': '#D0D4DA',
  'neutral-400': '#A2A8B1', 'neutral-450': '#868D99', 'neutral-500': '#747B86', 'neutral-600': '#575E69', 'neutral-700': '#3F454F',
  'neutral-800': '#2A2F37', 'neutral-850': '#1F232A', 'neutral-900': '#16191F', 'neutral-950': '#0E1014',
  'dark-foreground': '#E6E8EB', 'dark-muted-foreground': '#9BA1AB', 'dark-sidebar-foreground': '#C4CAD3', 'dark-input': '#343A44', 'dark-control-line': '#767E8B',
  'brand-legacy-#05A64D': '#05A64D', 'green-50': '#EDFCF3', 'green-100': '#D4F7E3', 'green-200': '#A8EDC6', 'green-300': '#6EDCA2', 'green-400': '#34C27D',
  'green-450': '#3DD68C', 'green-500': '#12A660', 'green-600': '#0A7A45', 'green-700': '#086A3C', 'green-800': '#0B5232', 'green-900': '#0A3F28',
  'red-50': '#FEF3F2', 'red-100': '#FEE4E2', 'red-200': '#FECDCA', 'red-400': '#FF8A80', 'red-600': '#C9342C', 'red-700': '#B42318',
  'amber-50': '#FFFAEB', 'amber-100': '#FEF0C7', 'amber-200': '#FEDF89', 'amber-400': '#F5B547', 'amber-500': '#DC6803', 'amber-700': '#B54708',
  'blue-50': '#EFF8FF', 'blue-100': '#D1E9FF', 'blue-200': '#B2DDFF', 'blue-400': '#7CB4FF', 'blue-500': '#2E90FA', 'blue-700': '#175CD3',
  'violet-50': '#F4F3FF', 'violet-200': '#D9D6FE', 'violet-400': '#B9A6FF', 'violet-450': '#9B8AFB', 'violet-500': '#7A5AF8', 'violet-700': '#6941C6',
  'indigo-450': '#8098F9', 'indigo-500': '#6172F3', 'violet-900-dark': '#3D3470', 'violet-950-dark': '#1E1838',
  'chart-5': '#E04F8A', 'chart-5-dark': '#F38DB8',
  'dark-success-soft': '#0B2A1B', 'dark-success-soft-fg': '#6EDCA2', 'dark-warning-soft': '#2B1D06', 'dark-info-soft': '#0C1E36', 'dark-destructive-soft': '#2E0F0D', 'dark-destructive-soft-fg': '#FDA29B',
};

// ---------- CLI ----------
function flatten(obj, prefix = '', out = {}) {
  if (Array.isArray(obj)) obj.forEach((v, i) => flatten(v, `${prefix}${i}`, out));
  else if (typeof obj === 'object' && obj) for (const [k, v] of Object.entries(obj)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  else if (typeof obj === 'string' && /^#[0-9a-f]{6}$/i.test(obj)) out[prefix || obj] = obj;
  return out;
}
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const args = process.argv.slice(2);
  const ti = args.indexOf('--threshold');
  const threshold = ti >= 0 ? Number(args[ti + 1]) : 0.04;
  const asJson = args.includes('--json');
  const rest = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--threshold');
  let palette = {};
  if (args.includes('--current')) palette = CURRENT;
  for (const a of rest) {
    if (/^#?[0-9a-f]{6}$/i.test(a)) palette[a] = a.startsWith('#') ? a : '#' + a;
    else palette = { ...palette, ...flatten(JSON.parse(readFileSync(a, 'utf8'))) };
  }
  const rows = Object.entries(palette).map(([name, hex]) => {
    const n = nearestRef(hex);
    const [, C] = hexToOklch(hex);
    const tint = C < 0.03 ? neutralTintDistance(hex) : null;
    return { name, hex: hex.toUpperCase(), oklch: fmtOklch(hex), nearest: `${n.set} ${n.name} ${n.hex}`, d: +n.d.toFixed(4), nearCopy: n.d < threshold, neutralTint: tint ? +tint.d.toFixed(4) : null, neutralTintRef: tint?.id ?? null };
  });
  if (asJson) { console.log(JSON.stringify(rows, null, 2)); process.exit(0); }
  console.log(`References: ${REFS.length} colours. Near-copy bar: deltaE OK < ${threshold}.\n`);
  console.log('| Token | Hex | OKLCH | Nearest reference | dE OK | Verdict |');
  console.log('|---|---|---|---|---|---|');
  for (const r of rows) console.log(`| ${r.name} | ${r.hex} | ${r.oklch} | ${r.nearest} | ${r.d.toFixed(3)} | ${r.nearCopy ? 'NEAR-COPY' : 'ok'}${r.neutralTint !== null ? ` (tint vs ${r.neutralTintRef}: ${r.neutralTint.toFixed(3)})` : ''} |`);
  const n = rows.filter((r) => r.nearCopy).length;
  console.log(`\n${n} of ${rows.length} colours are near-copies (dE OK < ${threshold}).`);
}
