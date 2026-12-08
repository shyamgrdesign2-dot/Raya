# Interaction and accessibility

Paths relative to `HIMS-Frontend/radt-frontend/src/`; `kit/` = `tesseract-kit/`. Staff do routine, repetitive work all day: shortcuts speed it up, but never overload or steal typing.

## 1. Keyboard map (single source: `kit/keyboard/keymap.js`)

The Help panel's Keyboard section renders from `KEYMAP`; a shortcut that is not a `KEYMAP` row does not exist for the user.

| Keys | Scope | Does | Target |
|---|---|---|---|
| F1 | global | Help for the current screen | |
| ? | global | Help on the Keyboard section | |
| Ctrl/Cmd+K | global | Global search | |
| Ctrl/Cmd+P | global | Print the current document or list | |
| / | list | Focus the search box | `data-shortcut="search"` (`SearchInput`, `ListToolbar`) |
| N | list | Click the New CTA | `data-shortcut="new"` (`HeaderActions` `shortcut: "new"`) |
| Up / Down, Home / End | list | Move between rows (one tab stop per table) | `kit/table/useRowNavigation.js` |
| Enter | list | Open the selected row (View or `onRowClick`), never the next step | `data-row-primary` |
| . / Shift+F10 / ContextMenu | list | Open the row menu | |
| Ctrl/Cmd+S | form | Save in the topmost layer | `data-shortcut="save"` (`FlowDrawer` `save: true`, `FormPage`, `FormDrawer`) |
| Enter | form | Next field | `data-field-flow`, `kit/keyboard/fieldFlow.js` |
| Tab / Shift+Tab | form | Fields and buttons | |
| Ctrl/Cmd+Enter | filters | Apply the filters | `FilterPopover` |
| Esc | overlay | Close the top layer only | `hasOpenLayer`, `watchEscapeLayers` (`kit/overlays/layers.js`) |

- Reserved, never bind: Ctrl/Cmd + N, T, W, L, R, P (except print), F, D, H, J, Q, M, U; Ctrl/Cmd+Shift+I/J/C; F5, F12; Alt+Left/Right.
- No bare key runs a write action (no key for a row's next step). Lists carry no `data-shortcut="save"`. Destructive confirms never carry the save shortcut.
- Opt-in attributes: `data-autofocus` (first field a drawer focuses), `data-error-anchor` (first-error target for non-native widgets), `data-enter="submit"` (Enter submits here), `data-shortcuts="off"` (shortcut runtimes stand aside).
- `ShortcutHint` adds the key cap to a tooltip and `aria-keyshortcuts` to its child.
- Keep live's existing shortcuts and the iPad queue button.
- Form keyboard flow must match live: Tab and Enter advance to the next input in every form. Verify on each new form, not just the one reported.
- Compat `InputSearch` and the upload preview swallow Escape while open, so they never close a host drawer.

## 2. Focus

- Drawers: DS Drawer focus trap, scroll lock, focus restore. Initial focus "auto": `[data-autofocus]` -> first enabled field -> title; title on a coarse pointer or in view mode so the iPad keyboard does not pop up (`kit/overlays/FloatingDrawer.jsx:380-410`).
- Covered / closing panels are `inert` + `aria-hidden`.
- Closing a child drawer returns focus to its trigger. Closing a menu returns focus to the trigger (avatar menu included).
- Removing a filter chip moves focus sensibly (next chip or the Filters trigger).
- Change-patient: focus to search on start, back to "Change patient" on cancel or pick.
- First-error focus after failed save (`focusFirstError`, `useErrorFocus`).
- On-screen keyboard (iPad): body bottom padded by the `visualViewport` inset (`--kit-keyboard-inset`) and the focused field scrolled into view.

## 3. ARIA and announcements

- One page-wide polite/assertive live-region pair: `announce(msg, { politeness, id })` (`kit/feedback/announce.js`), installed by `installKitAnnouncer()` in `App.jsx`. Use it for result counts, saves, copies ("Request number copied"), child-flow results ("Policy attached").
- `FlowAnnouncer`: "<title>, layer n of m" when a child flow opens.
- Field errors: `aria-invalid` + `aria-describedby` via kit `Field`; not a live region per field; the first-error announcement is assertive.
- Close: `aria-label="Close"`, `aria-keyshortcuts="Escape"`.
- Sort: `aria-sort` on sortable `th` (`none` when neutral).
- Clickable summary cards: `button` with `aria-pressed`.
- Strip: `role="region" aria-label="Patient"`. Bed tiles named "<bed>, <status>".
- `ConfirmDialog` is an `alertdialog` (tests query `getByRole("alertdialog")`).

## 4. Disabled reasons and tooltips

- A disabled control says why: `disabledReason` (translated string) on `RowAction`, `RowKebab` items, `RecordRowActions` `next`, `HeaderActions` actions, `SelectField`, `MultiSelectField`, `TextField`, `TextAreaField`, `DateField`, `TimeField`, `CheckboxField`, `ToggleField`, FlowDrawer actions, `DateRangeField`. Bare Tesseract `Button`: wrap in `<DisabledReason reason="...">`. Menu items: `MenuItemReason`.
- Every icon-only control has a Tesseract Tooltip on hover and keyboard focus, never native `title`: wrap in `<IconTip>` (`kit/feedback/IconTip.jsx`). Kit icon buttons (row actions, kebabs, pagination, drawer and filter close, back, copy) already do it. Header icons get black explanatory tooltips.
- Never add a blocking gate. A missing privilege disables with a reason or opens read-only; it never hides the control.

## 5. Screen sizes

- iPad runs LANDSCAPE ONLY (even when held in portrait). Targets: 1024x768, 1133x744 (mini), 1180x820, 1194, 1366. Portrait iPad widths are not a target. Also check 1440 and larger desktops.
- Container tiers (`kit/utils/useContainerTier.js`): xs 0, sm 560, md 760, lg 1000, xl 1240, measured on the card. CSS container queries use only these widths (`kitRules.test.js`). 1024x768 and 1133x744 are md.
- Controls degrade with space: segmented control when wide, dropdown when tight; status tabs overflow into a More dropdown; header secondary becomes icon-only at md and moves into More at sm/xs; drawer CTAs fold into a kebab below 640px; split views become tabs below lg.
- Tables never drop columns; they scroll horizontally. Fit at 1024 through denser cells and widths without crunching; avoid heavy truncation.
- Touch: `--kit-control-h` 40px and `--kit-tap` 44px on coarse pointers; `.kit-tap` grows hit areas without moving layout; hover only under `@media (hover: hover)`.
- Drawers: 94vw at >= 1024, 100vw below; body padding 24/16/12px by panel width (container query).
- Dropdowns, menus and popovers reposition to stay fully in the viewport; nothing is clipped.

## 6. Loading, empty, error (all screens)

- Lists: shimmer rows only (see `tables.md` section 6). Tab count badges shimmer while loading and never disappear. Forms: `FormSectionsSkeleton` with real section titles. Rails: `Skeleton` cards. Boards: skeleton on first load, `BusyRegion` on refetch.
- Only the Refresh the user pressed spins. A busy row action spins on its control and disables the rest.
- Empty: `EmptyState` kinds `empty` / `filtered` / `scoped` / `error`, context-specific copy, create CTA in primary blue.
- Errors: inline error state with Retry; plain language; keep live's toasts where live had them.
- Long or missing data: identifiers never cut (`fit="id"`), names wrap to 2 lines keeping `(M, 45y)`, missing values "-" or not drawn (card facts), never an em dash or "N/A" placeholder.

## 7. Micro-interactions and motion

- Use kit motion tokens; drawers slide with `--kit-dur-panel`, exit `--kit-dur-panel-exit`; reduced motion -> fades.
- Stacked drawers share the same motion and dim/hide the background; no zoom/scale on the page behind an overlay.
- Drag-to-allocate: fast auto-scroll near edges; optionally highlight available beds while a card is grabbed.
- Selected cards (summary or rail) are raised with a shadow; rows open in a drawer are highlighted (`rowOpenId`).
- Performance: minimal, fast-rendering code; mount heavy panels only while open (e.g. `BedBrowserDialog` mounts `BedBrowser` only while open); prefetch flows on intent (`prefetchAdmissionFlow`).
