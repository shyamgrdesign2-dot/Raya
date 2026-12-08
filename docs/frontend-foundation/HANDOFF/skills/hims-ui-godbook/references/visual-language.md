# Visual language: tokens, type, colour, icons, copy

Paths relative to `HIMS-Frontend/radt-frontend/src/`; `kit/` = `tesseract-kit/`.

## 1. Tokens and styling

- Tokens only: `var(--tesseract-*)`; `--tp-*` only when no Tesseract token exists. Never hex, rgb or odd px values (1px borders fine). Never edit the Tesseract tokens CSS.
- Kit-owned tokens (`kit/kit.css:14-47`): motion `--kit-dur-instant` 80ms, `--kit-dur-fast` 120ms, `--kit-dur-base` 150ms, `--kit-dur-overlay` 180ms, `--kit-dur-panel` 240ms, `--kit-dur-panel-exit` 180ms, eases `--kit-ease-standard|enter|exit`; `--kit-control-h` 36px (40px coarse pointer); `--kit-tap` 36px (44px touch); `--kit-label-offset`; `--kit-z-popover` 610; focus ring `--tesseract-focus-primary`. Never write a raw ms duration outside `kit.css`.
- CSS Modules + `data-*` state attributes (`.card[data-tone="warning"]`); no conditional class soup; no Tailwind, no uilibrary, no MUI, no antd, no lucide-react in redesigned code (`kitRules.test.js` enforces).
- Hover styles only inside `@media (hover: hover)`; reduced motion turns slides into fades (`kit.css:236`).
- Avoid `density="compact"` on Tesseract components inside RADT (`App.css` has an unlayered `[data-density="compact"] input` rule).

## 2. Typography

- Tesseract typography; inside drawers use Tesseract typography, not raw `h1`..`h6` (overlays render under `<body>`, outside `[data-tp-theme]`).
- Never bold. Tables: regular, light, medium; semibold rarely (strip patient name is semibold and darker; labelled two-line cells regular).
- Labels lighter, values darker. Equal-priority lines share size and weight.
- Field label 14px medium slate-700; value 14px.
- Primary lines one style, secondary lines one style, across every table.

## 3. Colour has one meaning

| Colour | Meaning |
|---|---|
| Blue (primary) | Primary action, selection, links, structural accents (patient card stroke, avatar, edit, copy, policy CTA "New Policy for this patient") |
| Violet | AI only, plus the form section shade and specific category tags (Cashless, Elective / Planned priority). Never for patient data or structural accents |
| Neutral | Counts on tabs, kebab open state, refresh, collapse/expand chevron (tonal neutral) |
| Warm / warning | "Clear" form reset CTA (no stroke), overdue, expiring |
| Status | Always colour + text via `StatusBadge` + `toneForStatus` (`kit/statusTones.js`) |

Status tones (add new backend values to `kit/statusTones.js`, never per screen; unknown = neutral):

| Tone | Meaning | Examples |
|---|---|---|
| neutral | Not started, informational, closed out | Draft, Scheduled, Reserved, Discharged |
| warning | In progress, needs attention | Pending, In Progress, In OT, Partial, Overdue |
| success | Done, good, active | Approved, Completed, Active, Admitted, Available |
| error | Failed, rejected, critical, cancelled | Rejected, Failed, Blocked, Critical, Expired, Cancelled (always red) |

Priority: Routine grey, Elective / Planned violet, Urgent amber, Emergency red, soft tonal pill.

Tags: rounded pill, size md, medium weight, no dots, no square corners.

## 4. Icons

- `TPIcon` / `kitIcon(name, size)` from `kit/icons.js`; validated names in `KIT_ICONS`. An unknown name renders blank: check new names with the Tesseract MCP `get_icons`. Icon slots on `Button`, `InputBox`, `Dropdown`, `Badge` need a node (`kitIcon`), not a string.
- `KIT_ICONS`: add `essential:add`, back `arrow-left3`, search `search-normal`, filter `filter`, more `3-dots-more` (rotated vertical by `kebabIcon`), close `close-square`, clear `close-circle`, check `check-mark---tick`, edit `edit-2`, trash `trash`, view `eye`, refresh `refresh-arrow`, export `export-arrow`, download `download-arrow`, empty `clipboard-text`, error `danger`, info `info-circle`, calendar, clock, patient `profile-2user`, user, bed, doctor `stethoscope`, document `document-text`, note `note-text`, sort `essential:sort`, sortAsc `arrow:sort-ascending`, sortDesc `arrow:sort-descending`.
- Close / cross controls (dialogs, drawers, popovers, search clear, chips, toasts, upload remove): ALWAYS the bold close-square (`https://pmdoctorportal.tatvacare.in/tp-icons/rounded/bold/essential/close-square.svg`). `kitIcon` renders `close-square` bold; `App.css` swaps Tesseract's internal close glyphs; the shell uses `auth-frontend/src/components/common/CloseSquareIcon.jsx`. Status icons (a "Cancelled" tab's close-circle) are not close controls.
- Cancel menu items: `close-circle`, red. Approve / confirm: `check-mark---tick` (arrow2), never tick-circle. Convert: `arrow/login`. Open admission: `hospital-bed`. Open row: `arrow-right4`. Move to IP Care: no icon or `arrow2/double-arrow-right`. Phone: `call/call` (never WhatsApp). Draft strip: `essential/danger`. Sign out: `arrow/logout`. Notes: `note-2` (school-learning set), not content-edit. Clinical: `medical/clipboard-activity` in place of profile-add. Copy: bulk variant, primary blue. Admitted status may carry a bed icon.
- Never emoji or emoji-style pictographs as icons, anywhere.
- Sidebar: distinct Tesseract icon per module/submodule, never repeated; Admission icons are settled.

## 5. Copy rules

- No emoji. No em dashes in any user-facing string (labels, subtitles, empty states, placeholders, tooltips, toasts). Use commas, colons, or "-" for empty values. Server text is cleaned at display time with `cleanCopy`. When sweeping, edit string literals and JSX text only, not comments.
- Every static string through `useT()` (`i18n/useT.js`); lookup and server names are never translated and are shown as the admin entered them.
- Labels with values take a colon: "UHID:", "Ward:", "Bed:", "Expected:", "Adm No:".
- Drop labels the context makes obvious ("Raised"); add short labels where meaning is unclear ("ID:").
- Buttons say what happens; "New <full object name>" for create; keep live wording for row actions and dialogs ("Move to IP Care", "Apply Filters", "Clear All").
- Dates: forms and prints `dd-MMM-yyyy` (`formatDate`); dense cells `12 Nov'26, 2:22 PM` (`formatDateTimeShort`); times always 12-hour with AM/PM. Branch time zone via `getBranchTimeZone` (`src/config/branchTimeZone.js`).
- Inline separators: `Sep` / `withSeps` thin vertical divider; never middle dots, bullets, brackets or commas between values (exception kept for live parity: doctor meta "Dept • Spec").
- Subtitles: 3-4 word purpose line, never counts.
- Empty states are context-specific ("No discharges scheduled today").
- No instructional filler the UI already makes obvious ("Drag one onto an available bed to allocate it..." was removed).
- Toast channel unchanged per screen: `notify` where the screen used react-toastify `toast`, `useNotify()` where it used `useToast()`. Never render the Tesseract `<Toast>` for app notifications. Keep live toast texts exactly.
