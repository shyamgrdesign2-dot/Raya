# Build log 03. Icons

Implemented the Phase 1 icon registry in the isolated draft (PLAN 5, 6.2.1 and 12.1 R7). The manifest covers 164 semantic names, including every legacy key, entity icon, required sidebar role, and the AI mark. The fallback package is Iconsax React 0.0.8. The manifest records where its catalog differs from the planned Pro glyphs.

- `src/components/icons/manifest.ts` owns semantic names and fallback notes.
- `scripts/build-iconsax.mjs` generates typed linear, bulk and bold maps on a 24px grid. It retains the bulk opacity layer and uses 0.5 to 1px strokes. Shared variant bodies are deduplicated in the generated registry. This replaces hundreds of separate SVG copies. Runtime code reads the generated paths without importing the icon package.
- `Icon` renders one SVG and supports 14, 16, 20 and 24px sizes. Linear is the resting variant. Active and selected states use bold per USER-RULES 38. The boxed close and three-dot overflow use bold by default. Round 3, item 6 sets the overflow dots vertically, including the compatibility aliases. `BrandMark` uses the two-spark Raya shape.
- The Fluent generator and its runtime are left in the legacy path for G0 parity. The new registry is ready for the foundations and migrated pages once G0 permits integration.

## Checks

- `node scripts/build-iconsax.mjs` generated all variants using the pinned dependencies. `node tests/iconsax.test.mjs` passed 492 mappings, the legacy and entity coverage checks, stroke bounds, bulk opacity, vertical overflow and brand parity.
- TypeScript 5.9.3 strict no-emit passed for the registry and exports. A React 19 render check passed for single SVG output, sizes, variant overrides, labels, decorative hiding, and default artwork on the overlay controls.
- Headless Chrome checked both themes at 1440, 1280, 1024 and 390px. All glyphs rendered at 24px. The contact sheet loaded local Manrope and Geist Mono and passed the viewport and tile overflow checks.
- The first capture exposed ambiguous start chat, external link, favorite, signals and warning glyphs. The manifest now uses the chat bubble with a plus, the arrow leaving a square, the filled star, the radar and the warning triangle. The final captures below use these choices.

## Contact sheet

[HTML](icons-contact-sheet.html) · [Light desktop](icons-contact-sheet.png) · [Dark desktop](icons-contact-sheet-dark.png) · [Light 390px](icons-contact-sheet-light-390.png) · [Dark 390px](icons-contact-sheet-dark-390.png)

The Pro review is pending. The closest free glyphs are documented in the manifest, so a later source swap does not change the consuming API.
