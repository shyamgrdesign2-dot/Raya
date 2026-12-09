import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { iconFallbackNotes, iconManifest } from '../src/components/icons/manifest.ts';

const require = createRequire(import.meta.url);
const pack = require('iconsax-reactjs');
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const variants = { linear: 'Linear', bulk: 'Bulk', bold: 'Bold' };
const registryDirectory = new URL('../src/components/icons/', import.meta.url);
const reviewDirectory = new URL('../docs/frontend-foundation/build/', import.meta.url);

const core = 'M7.398 12.809a1.04 1.04 0 0 0 1.204-.003c.178-.13.313-.31.387-.518l.447-1.373a2.34 2.34 0 0 1 1.477-1.479l1.391-.45a1.045 1.045 0 0 0-.044-1.98l-1.375-.448a2.34 2.34 0 0 1-1.48-1.477l-.452-1.388a1.044 1.044 0 0 0-1.973.017l-.457 1.4a2.34 2.34 0 0 1-1.44 1.45l-1.39.447a1.045 1.045 0 0 0 .016 1.974l1.374.445a2.33 2.33 0 0 1 1.481 1.488l.452 1.391c.072.204.206.38.382.504Z';
const satellite = 'M13.535 16.851a.806.806 0 0 0 1.226-.398l.248-.762a1.1 1.1 0 0 1 .26-.42c.118-.12.262-.208.42-.26l.772-.252a.8.8 0 0 0-.023-1.52l-.764-.25a1.08 1.08 0 0 1-.68-.678l-.252-.773a.8.8 0 0 0-1.518.01l-.247.762a1.07 1.07 0 0 1-.665.679l-.773.252a.8.8 0 0 0 .008 1.518l.763.247c.16.054.304.143.422.261c.119.119.207.263.258.422l.253.774a.8.8 0 0 0 .292.388Z';

function line(path) {
  return `<path d="${path}" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"></path>`;
}

function fill(path, opacity = 1) {
  return `<path d="${path}" fill="currentColor"${opacity === 1 ? '' : ` opacity="${opacity}"`}></path>`;
}

function dots(points, variant) {
  const radius = variant === 'linear' ? 1.25 : 1.6;
  return points.map(([x, y], index) => {
    const body = `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 -${radius * 2} 0Z`;
    return variant === 'linear' ? line(body) : fill(body, variant === 'bulk' && index % 2 === 0 ? 0.4 : 1);
  }).join('');
}

const customGlyphs = {
  'drag-handle': (variant) => dots([[9, 6], [15, 6], [9, 12], [15, 12], [9, 18], [15, 18]], variant),
  'more-vertical': (variant) => dots([[12, 5], [12, 12], [12, 19]], variant),
  'plain-close': (variant) => variant === 'linear'
    ? line('M6 6l12 12M18 6 6 18')
    : fill('m6 4.94 6 6 6-6L19.06 6l-6 6 6 6L18 19.06l-6-6-6 6L4.94 18l6-6-6-6Z'),
  'plain-tick': (variant) => variant === 'linear'
    ? line('m5 12 4.5 4.5L19 7')
    : fill('M4.42 11.46a.75.75 0 0 1 1.06 0l4.02 4.02 9-9a.75.75 0 0 1 1.06 1.06l-9.53 9.53a.75.75 0 0 1-1.06 0l-4.55-4.55a.75.75 0 0 1 0-1.06Z'),
  // The client's own pin (pin-2 from the TatvaPractice icon set, seventh session): linear unpinned, bold pinned.
  'tp-pin': (variant) => variant === 'linear'
    ? line('M16.53 2.73 21.26 7.46c.53.53.79 1.27.72 2.01-.07.75-.48 1.42-1.1 1.83l-3.44 2.3c-.52.35-.89.87-1.04 1.47l-1.49 5.97c-.11.44-.44.78-.88.9-.43.12-.9 0-1.22-.32L2.37 11.18c-.32-.32-.44-.78-.32-1.22.12-.43.46-.77.9-.88l5.97-1.49c.6-.15 1.13-.52 1.47-1.04l2.3-3.44c.42-.62 1.09-1.03 1.83-1.1.74-.07 1.48.19 2.01.72Z') + line('M7.59 16.41 2 22') + line('M16.89 14.11 9.89 7.11')
    : fill('M21.35 7.74 16.27 2.66c-.47-.47-1.13-.71-1.8-.64-.67.07-1.27.43-1.64.98l-2.31 3.47c-.41.62-1.04 1.07-1.77 1.25l-5.9 1.48c-.39.1-.7.4-.8.78-.11.39 0 .8.29 1.09l4.78 4.78-5.65 5.62c-.29.29-.29.77 0 1.06.15.15.34.22.53.22.19 0 .38-.07.53-.22l5.63-5.63 4.78 4.78c.28.28.7.39 1.09.29.39-.11.69-.41.79-.81l1.47-5.9c.18-.72.63-1.35 1.25-1.77l3.47-2.31c.56-.37.92-.97.98-1.64.06-.67-.17-1.33-.64-1.8Z', variant === 'bulk' ? 0.4 : 1),
  'raya-spark': (variant) => `<g transform="scale(1.2)">${variant === 'linear'
    ? line(core) + line(satellite)
    : fill(core) + fill(satellite, variant === 'bulk' ? 0.4 : 1)}</g>`,
};

function renderGlyph(source, variant) {
  if (Object.hasOwn(customGlyphs, source)) return customGlyphs[source](variant);

  const Component = pack[source];
  if (!Component) throw new Error(`Missing Iconsax export ${source}`);
  const svg = renderToStaticMarkup(createElement(Component, {
    variant: variants[variant],
    size: 24,
    color: 'currentColor',
  }));
  const match = /^<svg\b[^>]*\bviewBox="0 0 24 24"[^>]*>([\s\S]+)<\/svg>$/.exec(svg);
  if (!match) throw new Error(`Invalid viewBox or empty glyph for ${source} (${variant})`);
  const body = match[1];
  if (/<(?:script|foreignObject)\b|\son\w+=|\b(?:href|id)=|url\(/i.test(body)) {
    throw new Error(`Unsupported markup for ${source} (${variant})`);
  }
  // The source Data2 linear SVG paints an open connector white under its stroke.
  // Remove that fill so it works on neutral dark surfaces as well.
  return body
    .replaceAll('fill="#fff"', 'fill="none"')
    .replace(/\b(fill|stroke)="(?!none")([^"]+)"/g, '$1="currentColor"')
    .replace(/stroke-width="([\d.]+)"/g, (_, width) => `stroke-width="${Math.min(1, Math.max(0.5, Number(width)))}"`);
}

const names = Object.keys(iconManifest);
const sources = [...new Set(Object.values(iconManifest))];
const bodies = [];
const references = new Map();
const sourcePaths = {};
for (const source of sources) {
  const variantBodies = Object.fromEntries(Object.keys(variants).map((variant) => [variant, renderGlyph(source, variant)]));
  if (!Object.hasOwn(customGlyphs, source) && new Set(Object.values(variantBodies)).size !== Object.keys(variants).length) {
    throw new Error(`Iconsax variants collapse to the same glyph for ${source}`);
  }
  sourcePaths[source] = variantBodies;
  for (const body of Object.values(variantBodies)) {
    if (references.has(body)) continue;
    references.set(body, bodies.length);
    bodies.push(body);
  }
}

const block = (values) => values.map((value) => `  ${value},`).join('\n');
const maps = Object.keys(variants).map((variant) => {
  const map = block(names.map((name) => {
    const body = sourcePaths[iconManifest[name]][variant];
    return `${JSON.stringify(name)}: bodies[${references.get(body)}]`;
  }));
  return `  ${variant}: {\n${map.split('\n').map((row) => `  ${row}`).join('\n')}\n  },`;
}).join('\n');

const registry = `// Generated by scripts/build-iconsax.mjs from Iconsax and local Raya glyphs. Do not edit.
export const iconNames = [
${block(names.map((name) => JSON.stringify(name)))}
] as const;

export type IconName = (typeof iconNames)[number];
export type IconVariant = 'linear' | 'bulk' | 'bold';

const bodies = [
${block(bodies.map((body) => JSON.stringify(body)))}
] as const;

export const iconPaths = {
${maps}
} as const satisfies Record<IconVariant, Record<IconName, string>>;
`;

const reviewTiles = names.map((name) => {
  const source = iconManifest[name];
  const note = iconFallbackNotes[name];
  const swatches = Object.keys(variants).map((variant) => {
    return `<figure><svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">${sourcePaths[source][variant]}</svg><figcaption>${variant}</figcaption></figure>`;
  }).join('');
  return `<article data-icon="${name}"${note ? ` title="${note}"` : ''}><h2>${name}</h2><p class="source">${source}</p><div class="variants">${swatches}</div></article>`;
}).join('\n');

const review = `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Raya icon registry</title>
<link rel="stylesheet" href="../color/palette.css">
<script>
const theme = new URLSearchParams(location.search).get('theme');
document.documentElement.dataset.theme = theme === 'dark' ||
  (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
</script>
<style>
@font-face { font-family: Manrope; src: url("../foundations/fonts/manrope-latin-wght-normal.woff2") format("woff2"); font-weight: 200 800; font-display: swap; }
@font-face { font-family: "Geist Mono"; src: url("../foundations/fonts/geist-mono-latin-wght-normal.woff2") format("woff2"); font-weight: 100 900; font-display: swap; }
* { box-sizing: border-box; }
:root { color-scheme: light; }
:root[data-theme="dark"] { color-scheme: dark; }
body { margin: 0; background: var(--background); color: var(--foreground); font: 500 14px/1.5 Manrope, ui-sans-serif, system-ui, sans-serif; }
main { width: min(calc(100% - 64px), 1280px); margin: auto; padding-block: 48px; }
header { margin-block-end: 24px; }
h1, h2, p, figure { margin: 0; }
h1 { color: var(--heading); font: 750 clamp(36px, 5vw, 64px)/1.1 Manrope, ui-sans-serif, system-ui, sans-serif; letter-spacing: -.055em; margin-block-end: 6px; }
h2 { color: var(--heading); font-size: 14px; font-weight: 700; overflow-wrap: anywhere; }
.source, figcaption { color: var(--muted-foreground); font: 500 11px/1.5 "Geist Mono", ui-monospace, monospace; overflow-wrap: anywhere; }
.grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
article { position: relative; min-width: 0; padding: 14px; border-radius: 12px; background: var(--card); }
article::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: var(--stroke-1); background: linear-gradient(var(--border-solid) 0%, var(--border-solid) 12%, transparent 30%, transparent 70%, var(--border-solid) 88%, var(--border-solid) 100%); mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; pointer-events: none; }
.variants { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-block-start: 12px; }
figure { display: grid; justify-items: center; gap: 4px; }
figure svg { color: var(--heading); }
@media (max-width: 1024px) { .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 660px) { main { width: calc(100% - 32px); padding-block: 24px; } .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } article { padding: 10px; } }
@media (min-resolution: 2dppx) { article::before { padding: var(--stroke-hairline); } }
</style>
</head>
<body>
<main>
<header><h1>Raya icon registry</h1><p>${names.length} semantic names in linear, bulk and bold.</p></header>
<section class="grid" aria-label="Icon variants">
${reviewTiles}
</section>
</main>
</body>
</html>
`;

await mkdir(registryDirectory, { recursive: true });
await mkdir(reviewDirectory, { recursive: true });
await writeFile(new URL('icons.generated.ts', registryDirectory), registry);
await writeFile(new URL('icons-contact-sheet.html', reviewDirectory), review);
console.log(`Wrote ${names.length} names and ${bodies.length} distinct variant bodies to ${fileURLToPath(registryDirectory)}`);
