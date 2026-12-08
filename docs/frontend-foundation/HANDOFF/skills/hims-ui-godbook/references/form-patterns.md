# Form patterns (owner-approved, 23-Nov-2026)

The final form rules from the Admission Request / New Admission redesign (PR #570). They supersede
anything older in `forms-and-drawers.md` where the two disagree. Apply them to every form in every
module (Registration, Appointments, OPD, Nursing, OT, ER...). Use existing fields only; never invent data.

## 1. Who first

- Find the persona (front desk, billing, nurse, doctor). Their fields come first; reference-only blocks
  (history, previous admissions) go LAST and collapsed.
- Patient-scoped forms open with the shared `PatientPickerCard`: search when empty, the card once picked,
  "Change patient" in place. A form opened from a patient shows it locked.

## 2. Structure

- Two forms that hand data to each other share ONE section order and the SAME section components
  (Request -> Admission: Patient, Admission Details, Admission Under, Diagnosis & Clinical Notes,
  Bed & Care, Referral, Insurance, Medico-Legal Case, Attender, Attachments, Advance Payment,
  Cost Estimation, Previous Admissions last). Reuse, never copy: `MlcSection`, `AttenderSection`,
  `AdmissionUnderSwitch`, `AdmissionConsultantDoctorTable`, `DiagnosisPicker` / `ClinicalNoteFields`,
  `AdvancePaymentRow` + `DepositTotal`, `CheckboxBox`, `FieldTable`, `CancelAdmissionDialog`.
- A section title is said once. No inner label repeating it. Full words ("Medico-Legal Case").
- A cluster inside a section (diagnosis | notes) is split by a dashed divider (`.kit-dashed-divider`)
  with breathing room, each cluster with its own short label.
- Repeating groups of input boxes that are not tabular (Surgery 1, Surgery 2) are soft clusters:
  `--tesseract-slate-50` fill, `--tesseract-border-soft` 1px outline, radius 10, "Surgery n" title,
  Remove only from two on. NOT a table.

## 3. Choosing the control

| Need | Control |
|---|---|
| 2 to 4 exclusive options | DS `SegmentedControl` (size sm, variant pill) inside a kit `Field`, wrapper `data-kit="segmented-field"`; input-box radius (kit.css makes every segmented control radius 10 / items 8) |
| A question that must be answered on purpose (MLC) | `YesNoField` (No / Yes segmented), starts UNANSWERED, no "Choose one" |
| An on/off flag | Checkbox in an input-shaped outlined box (`CheckboxBox`), box on the LEFT, label after; same for a flag that reveals more fields (Isolation reveals its type) |
| Two flags that can never both be on | One segmented choice (Standard / Cashless / Patient Pays at Plan Rate) |
| 5+ options or long lists | `SelectField` (searchable) |
| Phone | kit `PhoneField`: DS InputBox `leftAddon={{ type: "select" }}` with the calling code ("+91"), digits only, length per country, libphonenumber check on blur |
| Amount + currency | DS InputBox `leftAddon` select for the currency inside the Amount box (no Currency column) |
| Doctor(s) | `AdmissionConsultantDoctorTable` (S.No, Department, Specialty, Consultant Doctor): list opens on focus, a pick fills department and specialty, "Add doctor" bar under it |
| Diagnosis | `DiagnosisPicker`: ICD table (S.No, ICD Code, Diagnosis), always-visible search, Make primary as a tonal button |

Before building any input-like control, query the Tesseract MCP (`get_component`) for a built-in variant
(add-ons, seamless, radius). Custom look-alikes get rejected.

## 4. Repeaters

- Tabular repeaters (payments, procedures, attachments, policy validity rows): one outer stroke for the
  whole table (`.kit-table-frame`), header strip, S.No, cells are the inputs with column dividers.
- No Add bar: a new empty row appears once the last row gets a value; Remove only with two or more rows.
  Exception: the doctor table keeps one "Add doctor" bar (the owner asked for it there).
- View mode locks every row (`disabled`), no remove, no auto row.

## 5. Layout and density

- `FieldGrid` 4 columns on a wide drawer, 3 medium, 2 small, 1 phone. Attender-like groups sit on ONE row
  (name, relationship, mobile, email). Long text, tables and pickers full row.
- No dead bottom padding in entries or cards.
- A switch row (Yes/No) sits on its own line with the dependent fields starting under it from the left,
  so nothing floats far from its trigger.
- Totals are a neutral line: label left, amount right, no amount-in-words.

## 6. Behaviour

- Smart defaults: Doctor for Admission Under; today where it is rarely changed; the only option; the base
  currency. Never a forced choice, never "Choose one".
- Carry, do not retype: what a request holds fills the admission (diagnosis, notes, MLC, attender,
  doctors, surgery procedure). Read the full record once on convert.
- A side task never waits for a manual save: "Create estimate" saves the draft itself, then opens.
- A draft never demands what only the final step needs (bed only at Admit).
- Lifecycle CTAs: new / draft = Save draft + Confirm; confirmed = Update + the next step (Convert);
  a confirmed record never returns to draft.
- Cancel = a dialog (one decision, one field), size md, record + status summary, required 3-line reason;
  the reason is stored AND shown on the record and the list row.

## 7. Patient card and header bits

- Identity line under the name: the UHID (copy) ONLY. Mobile (with VIP reveal), email, identifiers are
  labelled facts. Blood only when recorded, never "N/A".
- Top-bar user chip: bulk user icon (no tile, no initials, no chevron), name 13px semibold over role
  9.5px uppercase, 3px gap.
- Empty states: bulk icon, 36px (26px in small cards).
- Shortcuts in tooltips only.

## 8. Lists that a form feeds

- Tabs by status, exact: a draft is never also Pending; after an action the row leaves its tab and every
  count refreshes.
- Errors show the kit error state with Retry; a list never spins forever.
- A cancelled row shows its reason and offers View only.
