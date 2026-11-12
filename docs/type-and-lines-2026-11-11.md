# Typeface and line weight

11 Nov 2026. 3 asks from Mothi, in order:
1. "replace work sans to inter for entire app"
2. "replace to plus jakarta sans"
3. "strictly avoid 2px borderline everywhere"

Prototype. Nothing is committed.

## 1. Typeface: Plus Jakarta Sans

| Item | Now |
|---|---|
| Font | Plus Jakarta Sans, variable, weights 200 to 800. The app uses 400, 500 and 600 |
| Source | `@fontsource-variable/plus-jakarta-sans` 5.3.0, from npm. Licence OFL 1.1 |
| Files | `public/fonts/PlusJakartaSans-Variable.woff2`, `-LatinExt.woff2`, `-Italic.woff2`, and the licence text |
| Where it is set | 1 token, `--font`, in `src/styles.css`, and its copy in `src/styles/light.css` |

Inter was in place for about an hour and is fully removed, files included. The Work Sans files are still in `public/fonts`. Nothing loads them. They were there before this session, so I left them.

History: DM Sans from 22 Oct, Geist from 4 Nov, Work Sans from 10 Nov, Plus Jakarta Sans from 11 Nov.

Checked in the real browser, 11 Nov 2026: on 14 routes the computed font is Plus Jakarta Sans, the font file loads, no Work Sans or Inter face is registered, and no page is wider than the screen.

Not checked: the test suites block font files, so they measure the system fallback, not this font. Plus Jakarta Sans is wider than Work Sans. A label that fitted before may now be cut. I looked for cut buttons on those 14 routes and found none. The other 81 routes are not looked at.

## 2. Lines: 1px

Rule: no line in the app is thicker than 1px. `tests/lines.test.mjs` holds it.

What was 2px or more, and what it is now:

| What | Was | Now |
|---|---|---|
| A selected option, card or node: 10 rules | A 1px border with a 1px ring around it, which read as 2px | The 1px border changes colour. No ring |
| Accent bars: a quote, an approval phase, a board card, an upsell ask, the next meeting | 3px | 1px |
| A field with an error | A 1px border and a 1px ring | The 1px border only |
| The popular plan | A ring around a bordered card | The border changes colour |
| 4 popovers | A border inside a hairline shadow | The hairline only |

Left as they are, because they are not lines:

| What | Why |
|---|---|
| Spinners, 5 of them | A turning arc drawn with a 2px border. It is a glyph |
| The keyboard focus ring | A 2px outline, shown only when you Tab. `tests/system.test.mjs` and `tests/focus-rings.test.mjs` ask for it |
| The soft glow on a focused box or a field with an error | A pale 3px halo, not a line |
| Radio dots and status dots | Drawn with a border. Under 24px, so glyphs |
| A white gap between a dot and a face | It is a gap |

If the focus ring should also be 1px, that changes 2 test rules and how visible focus is for keyboard users. Not done.

## 3. Evidence, 11 Nov 2026

`BASE=http://localhost:5175/ node tests/lines.test.mjs`: 3 of 3.

| Check | Result |
|---|---|
| No stylesheet sets a border wider than 1px | Pass |
| No rule rings its own border | Pass |
| On 95 routes, nothing drawn is thicker than 1px | Pass, after 5 fixes it found: the popular plan and 4 popovers |

Same day, after both changes: `tokens` 5 of 5, `component-reuse` 7 of 7, `focus-rings` 3 of 3, `code-hygiene` 7 of 7, `ia-home` 32 of 32, `artifact-pages` 20 of 20, `build` 58 of 58, `build-system` 14 of 14.

Limit: the route sweep measures each page as it opens. A hover, an open menu or a state reached by clicking is covered by the stylesheet check only.

Not run: system, a11y, and the full regression.
