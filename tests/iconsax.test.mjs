import assert from 'node:assert/strict';
import { ICONS } from '../src/icons.generated.js';
import { ENTITY_ICON } from '../src/ontology.js';
import { iconNames, iconPaths } from '../src/components/icons/icons.generated.ts';
import { iconManifest } from '../src/components/icons/manifest.ts';

const navigationNames = [
  'home', 'search', 'inbox', 'deal', 'company', 'person', 'lead', 'event',
  'agent', 'flow', 'knowledge', 'artifact', 'chat', 'connector', 'settings',
  'sidebar', 'star', 'threads', 'customObject',
];

assert.deepEqual(iconNames, Object.keys(iconManifest), 'Generated name union is stale');
for (const name of [...Object.keys(ICONS), ...Object.values(ENTITY_ICON), ...navigationNames, 'ai-mark']) {
  assert(Object.hasOwn(iconManifest, name), `Missing semantic mapping for ${name}`);
}

assert.deepEqual(Object.keys(iconPaths), ['linear', 'bulk', 'bold']);
for (const [variant, paths] of Object.entries(iconPaths)) {
  assert.deepEqual(Object.keys(paths), iconNames, `Incomplete ${variant} map`);
  for (const [name, body] of Object.entries(paths)) {
    assert.match(body, /<path\b/, `${name} ${variant} lost its geometry`);
    assert.doesNotMatch(body, /<svg\b|<script\b|\son\w+=|(?:fill|stroke)="(?!none"|currentColor")/i);
    for (const match of body.matchAll(/stroke-width="([\d.]+)"/g)) {
      const width = Number(match[1]);
      assert(width >= 0.5 && width <= 1, `${name} ${variant} has an out-of-range stroke`);
    }
  }
}

assert.match(iconPaths.bulk.home, /opacity="\.4"/, 'Bulk opacity layer is missing');
assert.equal(iconPaths.bold.spark, iconPaths.bold['ai-mark'], 'AI mark must match the brand spark');
assert.equal((iconPaths.bold.more.match(/<path /g) ?? []).length, 3, 'Overflow must have three separate dots');
assert.match(iconPaths.bold.more, /M10\.4 5[^M]+M10\.4 12[^M]+M10\.4 19/, 'Overflow dots must be vertical');
assert.equal(iconManifest['close-square'], 'CloseSquare');

console.log(`${iconNames.length} names × 3 variants pass Iconsax registry checks`);
