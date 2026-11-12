# Teams, territories, quotas and lead routing: what was built

11 Nov 2026. Plan: `revops-data-model-2026-11-11.md`. This doc is the result and its evidence.

Prototype. Demo data in the browser. No server. Nothing is committed.

## 1. What exists now

Settings > People and approvals has 4 pages for the sales team. All 4 are for admins.

| Page | Route | What you can do |
|---|---|---|
| Invite your team | `#/settings/team` | Add a member, create a team, by sentence or by form. See each member's team, territories and quota |
| Territories | `#/settings/territories` | Name a territory and say which leads fall in it. See who covers it and how many leads land in it |
| Quotas | `#/settings/quotas` | Set a quota for a person or a team, for a year or a quarter. See open pipeline closing in that period |
| Lead routing | `#/settings/routing` | Write rules, order them, switch them on and off, set a fallback, see who would get each lead and why, then route |

A routed lead shows "Routed to Alex Morgan by the rule ..." in the Summary on its own page. The pipeline review reads quotas from the same model.

## 2. Is it headless, DRY and modular

| Claim | Evidence |
|---|---|
| Headless | `src/revops/` imports only its own files, `chain.js` and `locale.js`. Checked with `grep -h "^import" src/revops/*.js` on 11 Nov 2026. No React, no store, no CRM data |
| The model runs with no screen | Part 1 of `tests/revops.test.mjs`: 34 checks call the classes directly. 5 more run the reducer |
| 1 schema | `schema.js`, 5 records. The form, the table columns, the chat card and every check read it. A table's columns are the record's fields in schema order |
| Design system parts only | Record lists are the app's `DataTable`. Forms use `Modal`, `Select`, `PillPicker`, `Toggle`. No new CSS file, colour or type size |
| 1 write path | `admTeam` in `src/admin.js` runs `runCommand`. Forms, the chat and the toggle on a rule all send `{ name, fields }` |
| 1 reasoning shape | A routing decision is drawn by the same `Reasoning` card as a deal read. `chain.js` is shared with `reason.js` |
| 1 condition language | Territory rules and routing rules use the same `conditions.js`, the same input, the same parser |
| Classes with 1 job | `Collection`, `RevOps`, `TerritoryMap`, `QuotaBook`, `Router`, `Strategy` with `RoundRobin` and `Fewest`, `Command` with 6 kinds |
| Plain data | The model survives `JSON.stringify`. Ids are a prefix and a count: `tm_1`, `mem_1`. No clock, no random |

Size: the headless core is 10 files. The 3 screen files are 285 lines in total.

A new record or field is 1 schema entry. Save, remove, the form, the table column and the chat card follow from it. A new way to share leads is 1 `Strategy` class.

## 3. Where it is strict

| Case | What happens | Seen in |
|---|---|---|
| A lead with no state on record | Falls in no territory. A missing field is shown as a fact: "Country is not on the record." | Test, and the Why card |
| 2 territories match | The one with more conditions wins. Texas with 1,000 people beats Texas | Test |
| A rule applies but nobody covers the territory | Skipped. The step says "applies, but nobody covers North. Skipped." | Test |
| Nobody covers a child territory | The parent's members get it, and the step says "through Texas" | Test |
| No rule and no fallback | Unassigned, Low confidence, next step "Add a rule or set a fallback" | Test |
| A year with 3 of 4 quarters set | No yearly number | Test |
| A team where 1 of 2 members has a quota | "1 of 2 members have a quota, so there is no total" | Screen, 11 Nov 2026 |
| A quota sentence with no period | This year, and the card says "not given, so FY 2026" | Test |
| Territory rules Raya cannot read | It asks. "I could not read which leads fall in it." | Test |
| Remove a team that has members | Blocked: "1 member uses this team. Change it first." | Test |
| Remove a member | Their quota goes with them, and the log says so | Test |
| A member tries any of it | Nothing changes | Test, in the reducer |
| Routing while Salesforce writes are paused | The lead is routed in Raya. Nothing is written. The row says "Writes to Salesforce are paused by your admin." | Test |

## 4. Evidence

`BASE=http://localhost:5175/ node tests/revops.test.mjs`, 11 Nov 2026: 46 of 46 passed, 0 console errors.

| Area | Checks |
|---|---|
| Records, save, remove, ids | 7 |
| Territories | 4 |
| Quotas | 5 |
| Routing | 7 |
| Sentences and commands | 8 |
| Upgrade, guard, plain data | 3 |
| The CRM write: gate closed, gate open, paused, unassign, owner with no user | 5 |
| In the app: territory by sentence, assign, rule by sentence, Why, Route, quota by form | 7 |

Also on 11 Nov 2026:
- `tests/reasoning.test.mjs`: 31 of 31, after moving it to the new API.
- `tests/code-hygiene.test.mjs`: 7 of 7. No unused export, local or import.
- Screens viewed as images: Lead routing, Quotas, the new territory dialog.

Other suites: see the closing note of the session. Results are not copied here until they are run on the final tree.

## 5. Honesty ledger

| Built | Not built |
|---|---|
| Routing writes the lead's owner to Salesforce through the write gate, logged in the audit log | By default Access keeps Lead read-only, so nothing is written until an admin opens it. No retry for leads routed while the gate was closed |
| Each routed lead shows whether the owner was written, or why not | An owner who cannot sign in is never written. Undo in the audit log reverses the write, not the Raya assignment |
| Routing on Route | No automatic routing when a lead arrives. An admin presses Route |
| Rules on state, country, industry, employees | Postcode, revenue, source, score. The demo leads hold no country, so a country rule matches none |
| Round robin and fewest leads | Capacity, working hours, time off, weighting, SLAs |
| Quota per person or team, per year or quarter | Quota by product, by new and renewal, ramp, a fiscal year that does not start in January |
| Open pipeline closing in the period, per person | Closed-won against quota. The demo's won deals hold no amount, owner or date |
| Territories with a parent | Overlap warnings, effective dates, account and deal territories |
| 8 sentence shapes in the chat | Free-form asks. An unknown sentence gets an example |
| Members as records | No invite is sent. A member added here cannot sign in |
| Old team data is upgraded on read | No migration test against a real saved workspace |

Also open:
- The Why list on Lead routing is a dry run. It is exact for the current rules, and it changes when a rule changes.
- The 33 demo leads are a fixed list. Leads created in the CRM screens are a separate demo list and are not routed.
- `docs/design-system.html` is not updated with the schema-driven form.
