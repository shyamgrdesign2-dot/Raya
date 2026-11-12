# Raya schema: fields, views, formulas

9 Nov 2026. Raya is schema-driven. Fields and views are data. The grid, the board and the form read them.

## 3 layers

| Layer | Where | What it holds |
|---|---|---|
| Field types | `src/schema.js` `TYPES` | Per type: icon, column width, alignment, editable, can total, how it sorts. |
| Fields | `src/crm.js` `OBJECTS` (built in), Settings > Data model (added) | `{ key, label, type, options?, formula?, format? }` |
| Views | `src/data/crmViews.js`, saved in `state.crmViews` | `{ layout: 'table' \| 'board' \| 'form', filters, sorts, groupBy, columns, formFields }` |

`crm.js fieldsAllOf(object)` is every field of an object: built in, then added. `fieldOf` finds both, so an added field can be edited, filtered, grouped and approved like a built-in one.

The data model is kept in the browser (`raya_crm_settings_v1`). It used to reset on reload.

## Adding a field type

1. Add it to `TYPES` in `schema.js`: icon, width, and the flags.
2. Teach `crm.js display()` to show it, and `components/CrmField.jsx` to edit it.
3. Add it to `FIELD_TYPES` in `data/crmSettings.js` so an admin can pick it.

The grid, board, form, filters and exports pick it up from there.

## Formulas

A formula field is worked out per record by `schema.js withFormulas`, before filters, sorts and totals run. So it filters, sorts, groups and totals like any field.

It is never written. No person, approval or Raya suggestion can set it.

`src/formula.js` parses the formula itself and never runs it as JavaScript, so a formula can only read its own record.

- References: `{Amount}`, `{Close date}` (label, any case, or key).
- Values: `12`, `3.5`, `"text"`, `TRUE`, `FALSE`.
- Operators: `+ - * /`, `&` joins text, `= != < > <= >=`, `( )`.
- Functions: `IF AND OR NOT ROUND ABS MIN MAX SUM CONCAT LEN UPPER LOWER BLANK TODAY DAYS DATEADD`.
- Errors are plain words, shown as you type: `Unknown field {Amout}`.
- A formula cannot use another formula. That rules out loops.
- Dividing by 0 is empty, not an error.

Its result shows as Number, Currency, Date or Text (`format`).

Example: `{Amount} * 0.3` as Currency gives a weighted amount.

## Views

- **Table**: the grid (`components/RecordTable.jsx`, `styles/grid.css`, after Airtable). It has resizable columns (saved per object), row numbers that turn into checkboxes, an expand button on the name, and totals per number column.
- **Board**: kanban by a select field (`RecordViews.jsx Board`).
- **Form**: adds records (`RecordViews.jsx FormView`).
  - Its fields are `formFields` on the view, else every field a person can type.
  - Formula and computed fields are never asked.
  - Submit creates the record the same way New does.

## Not built yet

- Calendar and gallery views.
- Formulas across linked records (lookups, rollups).
- Drawing only the rows on screen in the grid, for tables past a few thousand rows.
- A form someone outside the workspace can fill in by link. Today the form view is for signed-in users.
