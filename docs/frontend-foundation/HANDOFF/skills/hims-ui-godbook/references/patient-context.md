# Patient context: ID card, sticky strip, picker, short format

Paths relative to `HIMS-Frontend/radt-frontend/src/`; `kit/` = `tesseract-kit/`, `IP/` = `features/Inpatient/`. Patient details matter most to users: make them accessible, usable and prominent.

## 1. Components (keep them separate)

| Component | File | Role |
|---|---|---|
| `PatientPickerCard` | `IP/shared/PatientPickerCard.jsx` | The ONE patient block at the top of a record form (AR, PA, Patient Policy, Cost Estimation, policy drawer). Replaces live's "Demographic Details" section and the read-only Name / Gender / Age boxes; no section card or title around it. States: empty ("Select patient" heading, required mark, info tip "Search by name, UHID or mobile", full-width search), selected (ID card + "Change patient" blue tonal sm with `edit-2`), changing (back arrow + "Change patient" + search; Escape = back), locked (`canChange` false, View mode) |
| `usePatientSwap` | `IP/shared/usePatientSwap.js` | While changing, the search types into its own query; form values untouched until a pick; focus to search on start, back to "Change patient" on cancel/pick |
| `UniversalPatientBanner` (compat) | `kit/compat/banner/UniversalPatientBanner.jsx` + `useUniversalBannerController.js` | Same orchestration as legacy (logic moved verbatim; same `patientHeaderStore`); `hideEncounterTag` when the patient matches the host flow; `admissionLabels` for `IP_*` contexts ("Adm No"). Hosts inside dialogs pass `sticky={false}` |
| `BannerPolished` (the ID card) | `kit/compat/banner/BannerPolished.jsx` | One section in three zones. Identity: avatar, `Name (F, 18y 1m)`, tonal encounter tag, one secondary line with `UHID: x` + copy, divider, mobile with the `call/call` icon. Facts: Adm No / IP No, Bed, Consultant, Department, dates, LOS, "Blood: B+" or NA, care summary. Actions. Then a footer band with allergies, risk alerts, coverage. Facts with no value are not drawn; short dates ("6 Jul 24") with the full value in the title |
| `StickyPatientStrip` | `kit/compat/banner/StickyPatientStrip.jsx` | Separate component. Pins at the top of the scroll area once the whole card has scrolled out. One line (~40px), never wraps |
| `StripDetailsPanel` | strip internals | "More" on the strip (click, Enter, Space, right-click; Escape closes) shows the rest (allergies etc.) |
| `RecordSubtitle` | `kit/feedback/RecordSubtitle.jsx` | Drawer subtitle; drops patient parts when the card is shown (`patientCardContext`) |
| `PatientCell` | `kit/table/PatientCell.jsx` | Table cell (see `tables.md`) |
| `usePatientIdentity(patientId)` | | Shown name = VIP alias / masked name / registered name, the server rule the banner uses |

Rule (memory `patient-card-strip-separate.md`): never couple the card and the strip or leak styles between them; strip-only styling lives in the strip CSS; shared data goes through the common fact model; do not build Header Configuration wiring beyond show/hide until the owner asks.

## 2. Short format (owner rule, exact)

- `Name (M, 45y)`, `(F, 22y 10m)`, infants `10m`, newborns `12d`. Gender = one capital letter (M / F / O), comma, age with lowercase units, in brackets right after the name.
- Never `45Y`, `22Y 10M`, `22 Y, 10 M`, never gender after age.
- Build it with `genderShort` + `ageShort` (`kit/utils/patientShort.js`) or the banner's `compactAge`. Never hand-build the bracket. Leave the bracket out when gender/age are missing or gender is a numeric lookup id.
- Applies to cards, strips, lists, search suggestions, drawer subtitles, dialogs.
- When a long name wraps, the bracket stays visible at the end of the second line.

## 3. ID card visual rules

- Blue family, never violet: card outer stroke is the primary-blue section-card edge stroke (`kit-edge-stroke`), left and right edges faded toward the middle; avatar blue tint or neutral, never blending with its background. The encounter tag (IPD) may keep its colour and is tonal.
- No thick left accent stroke, no heavy outer strokes, no background pattern; a subtle gradient from the top-left corner.
- No divider below the name line and no top-level divider inside the card.
- Avatar initials: ignore the salutation; one-word name -> first two letters; two or more words -> first letter of the first and the last word. Never a single letter (`auth-frontend/src/utils/avatarInitials.js` has the shell version).
- Compact card; it collapses to the one-line strip on scroll. Doctor-critical data on the strip, the rest behind "More".
- Allergy load failure: drop the "Allergies" label and tag, show only the compact retry message.
- Labels with colons ("UHID:").
- Copy icon: bulk variant in primary blue.
- Narrow card: facts wrap under the identity block.

## 4. Sticky strip rules

- Content, divider-separated (`Sep`): 24px initials avatar, name (semibold, darker) + `(F, 18y 1m)` directly after the name, NO encounter tag after the name (only when it differs from the host flow), then `UHID: x` | `Bed: number + ward` (when allocated; bed matters most) | `Adm No: x` (never "IP No") | `Consultant: x`, alert tags, host action (28px), "More".
- No allergy count tag on the strip (allergies are in More).
- No bottom stroke; a very subtle drop shadow as the scroll cue. End to end, with colour, avatar and status badge.
- In a drawer it is portalled end to end under the drawer header (or under the next sticky element such as the drawer toolbar or draft strip); on a page it is fixed at the card's left and width.
- One line, per-fact truncation by `data-fit` (`bannerHelpers.factFit`); on a narrow strip labels drop and values stay (container query).
- `role="region" aria-label="Patient"`, not a live region.
- Every patient summary block inside a drawer collapses to the strip on scroll (Allocate Bed drawer included).
- Do NOT make a patient header sticky when the patient was already chosen from a side list on the same screen (Cost Estimation editor).

## 5. Patient Header Configuration (master)

- Honour ONLY each element's enabled/disabled (show/hide) from the master Patient Header Configuration (e.g. allergies disabled -> hide allergies). Ignore zones, positions, order, colours, sizes and label variants; our fixed layout and brand tokens always apply.
- No configuration -> today's defaults. Name, UHID and age/sex are always on.
- Implementation: `kit/compat/banner/headerVisibility.js`, fixed regions `CARD_FACT_REGIONS` (IDENTITY / ENCOUNTER / SUMMARY). Tests: `kit/compat/banner/__tests__/headerVisibility.test.jsx`, `PatientIdCard.headerConfig.test.jsx`.
- The card stays on Admission pages (team call) because the card customisation feature exists; removing it would make that feature useless.

## 6. Patient inside forms: two patterns

1. The record's subject patient at the top of a form -> `PatientPickerCard` (ID card + "Change patient"; locked in View; changeable in New / Draft).
2. A Patient input among other fields (a field, not the record header) -> a search input that shows the selected `Name (M, 45y)` in the box itself, with a cross that clears it so the user searches again. No separate change step and no top edit for this case (owner [241]).
