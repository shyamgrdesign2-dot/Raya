# Peerlist patterns in Raya

10 Nov 2026. What Peerlist does, what Raya does, and what moved. Peerlist values were measured in Chrome on 10 Nov 2026, signed out, on `peerlist.io/mothi/resume`, `/scroll`, `/login` and `/search` (computed styles and class names). Raya values come from `docs/design-system.md` and the stylesheets named in each row.

Rule used: copy the pattern, keep Raya's tokens. Where a Peerlist value breaks a Raya rule, Raya's rule wins and the row says which.

## 1. Copied on 10 Nov 2026

| Pattern | Peerlist | Raya now | Where |
|---|---|---|---|
| Route bar | NProgress. 2px bar fixed to the top, green `rgb(39,174,96)`, with a glow under it. Seen on the move to `/scroll`. | 2px bar, `--primary-brand`, trickles to 80%, then fills and fades in 250ms. Runs on every path change that follows a click or key press. No glow: shadows are for popovers and modals. | `RouteProgress` in `src/components/PageGuard.jsx`, `.route-progress` in `src/styles/page-guard.css` |
| Skeleton shape | A 40px circle, a darker 8px bar for the name, then 4 lighter 8px bars at 75%, 33%, 100% and 83% width. Pill radius. 3 blocks. | Same shape and widths. Bars `--gray-200`, name bar `--gray-300`. A title bar and a button outline stay on top, so it reads as a Raya page. | `PageSkeleton` |
| Skeleton motion | `pulse`: opacity to 0.5 at 50%, 2s, `cubic-bezier(.4, 0, .6, 1)`, forever. | Same keyframes and timing. Replaces the moving gradient. | `@keyframes sk-pulse` |
| Buttons | 32px, 14px semibold, 16px side padding, 12px radius. Primary `rgb(0,170,69)` with a `rgb(30,135,75)` edge. Dark `rgb(15,23,42)` for the second action. White with a `rgb(226,232,240)` line for the rest. 2 or 3 soft shadow layers at 3% black. | Same build on Raya tokens: primary `--green-400` with a `--green-500` edge, `.btn.secondary` on `--gray-800`, default white. Shadows `--shadow-btn-1` and `--shadow-btn-2`. White on the green is 3.2:1; the contrast checks accept 3:1 on it. | `src/styles/components.css`, `src/styles/theme.css` |
| Timed hold | Skeletons stay until the feed request lands. About 1.2s on `/scroll` in this session. | Raya's data is already in the browser, so the hold is timed: 400ms when you move to another section by click or key. Redirects, pasted links, Back and reduced motion skip it. | `useRouteLoad`, `RouteHold` |

## 2. Already the same

| Pattern | Peerlist | Raya |
|---|---|---|
| Tag | 24px tall, 12px medium, 1px border, white fill, 4px by 8px padding | `.chip`: 24px tall, 12px medium, border `--border-default`, 8px side padding (`src/styles/linear.css`, `src/styles/theme.css`) |
| Picked-value pill | Skills picker with remove and add buttons | `.pill` and `PillPicker`, built from the same picker on 9 Nov 2026 (`src/styles/pill.css`) |
| Text input | 32px tall, 14px, 1px border, darker border on hover, darker neutral border on focus, no green ring | Same on every point (`docs/design-system.md` section 4) |
| Search box | 1 bordered box with an icon. The inner input is bare and the box takes focus. | Same (`.search.row`, `:focus-within`) |
| Button spinner | 16px ring, 2px line, 1 quarter in another tone, spins | `.btn-spin`: 16px ring, 2px line, 1 quarter clear (`src/styles.css`) |
| Checkbox | 16px, 4px radius | 16px |
| "Upto 10" limit beside a field label | 12px grey text on the right | `.pill-field-limit` |

## 3. Looked at, not copied

| Peerlist | Why Raya keeps its own |
|---|---|
| Tag and input radius of 8px | Raya controls use 12px or the pill radius. 2 radii, no third. |
| Soft shadow on tag hover and on inputs | `src/styles/borders.css`: shadows only on popovers and modals. Hover is a darker border. |
| Disabled at 50% opacity | Raya rule: disabled is a Neutral 100 fill with Neutral 500 text. Text never fades with opacity. |
| Form label at 14px semibold | Raya labels are medium. |
| Selected tab as a green underline at 12px | Raya tabs are 14px with a Neutral 200 fill. |
| Selected segment as a black fill | Same reason. |
| Empty state: an 80px drawing and 1 grey 12px line | Raya's `Empty` shows 3 ghost rows, a title and 1 action. `TableEmpty` shows an icon, a title and a reason. Both say more than Peerlist's line, and Raya has no drawing set. |
| Pulsing green "live" dot (`ping`, 2s) | Fits Raya's running states. Not added yet: it needs a pass on which states count as live. |

## 4. Checks

- Skeleton and bar on a click from Home to Deals, read from the DOM at 150ms: skeleton shown, 3 blocks, bars 8px, circle 40px, bar 2px in brand green. At 500ms: page shown, bar in its fade. At 1000ms: bar gone.
- `node tests/code-hygiene.test.mjs`: 6 of 6 passed on 10 Nov 2026.
- `tests/system.test.mjs`: 19 of 19 passed on 10 Nov 2026, 0 console errors.
- `tests/a11y.test.mjs`: ran, printed no result line. `<TBD: rerun and read the full output>`.
- `docs/design-system.html`: both components added on 10 Nov 2026, with the fresh app stylesheet. Screens and the state matrix are still the 9 Nov 2026 captures.

## 5. Open

- Hold length. 400ms is a guess. Kill switch: set `HOLD_MS` to 0 in `PageGuard.jsx`. Owner: Mothi.
- The live dot, if wanted.
- Primary green: decided 10 Nov 2026. `--primary-solid` is the Peerlist green for every green fill. White text on it is 3.2:1; the contrast rule is now 3:1 for all text.
- Text styles: 12 named styles in `docs/design-system.html#type`, held by check 4 in `tests/code-hygiene.test.mjs`.
