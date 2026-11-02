# Dynamic CRM data: design (24 Oct 2026)

Scope: how every CRM table in Raya gets its columns, and how a person or Raya adds one. Modelled on how Drivetrain generates its
tables, built on docs/design-system.md. Status: design, not built.

## 1. What Drivetrain does (read on drivetrain.ai, 24 Oct 2026)

Drivetrain's tables are not fixed column lists. They are generated from a model:

- **Metrics** are formulas over source data. "Numbers are computed, never made up": AI writes the logic, a calculation engine computes
  every value, and every number traces to its source (drive-ai page).
- **Dimensions** slice any table. "Slice the data by any dimension and drill all the way down to the transaction level"
  (use-cases/financial-reporting).
- **Time and scenarios** are columns: periods across the top, actuals beside budget beside a scenario (home page hero).
- **A question generates a report.** The reporting agent "generates live dashboards using plain English": KPI tiles, a chart and a
  table from one ask, each tile with a delta (home page hero, financial-reporting micro demos).
- **Fields come from connectors**, then AI "classifies accounts, cleans messy data" so raw columns become model-ready.
- **Templates seed the model**: ARR waterfall, pipeline movement, headcount, 3-statement.

Caveat: this comes from marketing pages and small screenshots, not the product. The product's field editor was not seen.

## 2. What Raya does today

- Columns per object are a fixed list in `src/crm.js` (`OBJECTS`), with `key`, `label`, `type`, `def` and `autonomy`.
- Custom objects and field overrides live in `src/data/crmSettings.js` (`customs`, `objects`), edited in Settings > CRM setup.
- 3 computed columns exist for deals only, hard-coded in `src/data/crmViews.js` (`VIRTUAL`: renewal date, days open, days in stage),
  worked out per row in `RecordIndex` (`src/pages/Crm.jsx`).
- Saved views hold filters, sorts, `groupBy` and layout (`applyView`). Group by is in the shape and not in the UI.
- Provenance and field history exist per value (`ProvMark`, history on the record page).

So: adding a column means a code change, computed columns are special cases, and nothing on a table says where a number came from
unless it is a synced field.

## 3. Principles

1. **One registry, every column.** Synced, custom, computed and metric fields share one shape. Tables, filters, sorts, group by, the
   board, the record page and the import mapper all read it.
2. **Computed, never typed.** A number that can be worked out (days since last reply, open pipeline, last meeting) is a field with a
   formula, not a value someone keys in.
3. **Every value cites its source.** A computed cell shows the records behind it on hover. The same mark the synced fields use.
4. **A question makes a view.** "Deals closing this quarter with no meeting in 14 days" becomes a saved view: object, columns,
   filters, sort, group. Raya proposes it; the person keeps or edits it.
5. **Adding a column is a write.** Raya may suggest a field; it is created on approval, like any CRM write (approvals model).
6. **The design system draws it.** No new table, no new cell types outside the list in section 6.

## 4. The field registry

```
Field = { key, label, type, def, autonomy, source, formula?, dimension?, period? }
source:   'synced' | 'custom' | 'computed' | 'metric'
type:     text | number | currency | date | select | relation | owner | email | url | metric
formula:  computed and metric only. A small expression over fields and activity, for example
          daysSince(lastTouch) or count(deals where IsClosed = false) or sum(deals.Amount where StageName in open)
dimension: a relation or select field other tables may group or slice by (company, owner, stage, tier, region)
period:   metric only: 'all' | 'month' | 'quarter' | 'last30'
```

- Synced fields arrive from the connector's schema at connect time, not from code. Salesforce, HubSpot and the import mapper feed
  the same registry.
- Custom fields come from Settings > CRM setup, as today.
- Computed fields replace `VIRTUAL`. The 3 deal columns become registry entries with formulas.
- Metric fields roll up related records onto a row: open deals on a company, pipeline value on an owner, meetings this month on a
  person. A metric field can carry a period, so "Pipeline created" can show one column per month.

## 5. How a table is generated

A view is `{ object, columns[], filters, sorts, groupBy, period?, layout }`. The table renders:

1. The primary column (name) on the margin, as today.
2. One column per entry in `columns`, drawn by the field's type.
3. If `groupBy` names a dimension: group rows with a count and, for metric columns, a subtotal.
4. If `period` is set: metric columns repeat per period under one header group (months across the top, as Drivetrain does).
5. A metric tile row above the table when the view carries `tiles`: up to 4 metrics with a delta against the previous period.

Paths to a view:
- **Pick:** the fields menu (hide and show columns), as today, now listing computed and metric fields too.
- **Ask:** the search box accepts a question. Raya answers with a proposed view and its columns, named from the question. Keep
  saves it. Every column it added is marked Suggested until kept.
- **Template:** seeded views per object (Tier 1, Open deals, Renewals in 120 days) stay, now built on registry fields.

## 6. On the design system

- Table: unchanged. 16px inset, first column carries the margin, sortable headers, 12px radius controls, 32px rows.
- Cells by type: text, number (right-aligned, tabular figures), currency, date, select pill, relation chip, owner avatar.
  New: **metric** (number, with a small delta in Green 700 or Pink 800 when a period is set) and **computed** (any type, with the
  provenance mark the synced values use).
- Header group for periods: one 12px caption row over the period columns, slate text, 1px rule under it. No fills.
- Group rows: 14px medium, Neutral 50 fill, count in slate, subtotals in the metric columns. Fold and unfold with the caret.
- Metric tiles: the existing `.kpis` tile, 1px border, no shadow, 20px number, 12px label, delta beside the number.
- Provenance popover: the existing popover, white, 1px border, shadow-3. Lists the records behind the value with their dates, each
  a link. For a formula field it shows the formula in words first ("Days since the last email or meeting").
- Suggested column: the header carries the Suggested pill (Green 50) and a Keep button, 32px, in the header's menu.
- Focus, type scale and spacing: as docs/design-system.md. Nothing new.

## 7. Data and route map

| Today | Proposed |
|---|---|
| `OBJECTS[x].fields` in `src/crm.js` | the registry's seed for synced fields; a connector can extend it |
| `VIRTUAL` in `src/data/crmViews.js` | computed entries in the registry with formulas |
| `customs`, `objects` in `src/data/crmSettings.js` | the registry's custom entries, same editor |
| `applyView(rows, view, fields)` | unchanged signature; `fields` is the registry for the object |
| `RecordIndex` computing `__daysOpen` by hand | a `compute(registry, row, state)` pass before `applyView` |
| Fields menu | lists all 4 sources, grouped |
| `#/crm/<object>?view=` | unchanged; a view can carry `period` and `tiles` |

## 8. Build order

1. Registry module: `src/crmFields.js` with `fieldsFor(state, object)` merging synced, custom, computed. Move `VIRTUAL` into it as
   formula entries. No UI change. Flows tests stay green.
2. Metric fields with periods for deals and companies: open deals, open pipeline, last touch. Fields menu lists them.
3. Group by in the view bar, with group rows and subtotals.
4. Provenance on computed and metric cells.
5. Ask makes a view: the question to view mapping, Suggested columns, Keep.
6. Metric tiles on a view.

Each step ships alone with a flows test. Step 5 needs the Ask engine's mapping checked on 10 real questions before it shows.

## 9. How to check it

- 5 revenue people: "show me companies with no meeting in 30 days, by owner". Count clicks to a kept view. Pass: under 1 minute,
  no help.
- Every computed value on a page can be traced to its records in 2 clicks.
- Tables, filters and the board behave the same for a computed column as for a synced one (flows-records).

## 10. Open decisions

1. Formula language: a fixed set of functions (count, sum, daysSince, last) or free expressions. Recommended: the fixed set.
2. Where Ask lives: the table's search box, or the page's New chat. Recommended: the search box, since the result is a view.
3. Whether a connector's schema creates fields on its own or proposes them. Recommended: proposes, kept on approval.
