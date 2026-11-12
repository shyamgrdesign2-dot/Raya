# Teams, territories, quotas and lead routing: the data model

11 Nov 2026. Mothi: "in settings add lead routing, territory management, quota etc. plan full data model e2e make everything with strong dry principle, oops modular design, headless design".

Prototype. Demo data in the browser. No server. This doc is the plan. What was built, with evidence, is in `revops-build-2026-11-11.md`.

## 1. Rules of the design

| Rule | What it means here |
|---|---|
| Headless | `src/revops/` holds every rule. It imports no React, no store, no CRM data. A screen, the chat and a test all call the same functions |
| 1 schema | `schema.js` names each record and its fields once. Validation, the form, the preview card, the list row and the chat card are all drawn from it |
| 1 write path | Every change is a command: `{ name, fields }`. A form and a sentence produce the same command. 1 reducer case runs it, checks the role, and logs it |
| Classes with 1 job | `Collection` (1 kind of record), `RevOps` (the whole model), `TerritoryMap`, `QuotaBook`, `Router`, `Strategy`, `Command` |
| Plain data | Classes hold no hidden state. The model is 1 JSON object, so it saves, replays and tests as data |
| Nothing guessed | A missing field fails a condition. No quota means no number. No rule and no fallback means unassigned, with the reason |

## 2. Records

Stored at `state.admin.team`, version 2. The old shape (teams as a list, territories as names, quota on the member) is upgraded on read.

| Record | Fields | Notes |
|---|---|---|
| Team | name, parentId, leadId | A team can sit inside a team |
| Member | name, email, title, teamId, territoryIds, userId | userId links a member to a signed-in person. Without it the member is a record only |
| Territory | name, parentId, rules | rules: conditions on a lead. A territory with no rule matches nothing |
| Quota | ownerId, period, amount | Owner is a member or a team. Period is a year (`FY2026`) or a quarter (`2026-Q4`). 1 quota per owner per period |
| Routing rule | name, when, toId, method, on, order | when: conditions. toId: a member, a team, a territory, or "the lead's territory". Rules run in order. The first match wins |
| Assignment | lead id, memberId, ruleId, territoryId, at, why | 1 per lead. The log that round robin counts from |
| Settings | fallbackId | Who gets a lead no rule claims. Empty by default |

```
Team 1 ── n Member n ── n Territory
 │            │              │ rules: Condition[]
 └── Quota ───┘              │
RoutingRule ── when: Condition[] ── to: Member | Team | Territory | matched
Assignment ── Lead, Member, RoutingRule, Territory
```

Condition, shared by territories and routing rules: `{ field, op, value }`.

| Field | Type | Ops |
|---|---|---|
| state, country, industry | text | is (1 or more values) |
| employees | number | at least, at most |

## 3. Modules

| File | Class or export | Job |
|---|---|---|
| `src/chain.js` | `chain` | Facts and steps. Shared with `reason.js` |
| `src/revops/conditions.js` | `FIELDS`, `OPS`, `test`, `describe`, `parse` | 1 condition language |
| `src/revops/schema.js` | `ENTITIES` | Every record and field, once |
| `src/revops/Collection.js` | `Collection` | List, find, clean, check 1 kind. Generic over the schema |
| `src/revops/RevOps.js` | `RevOps` | Upgrade, resolve names to ids, save, remove, referential checks |
| `src/revops/TerritoryMap.js` | `TerritoryMap` | Which territory a lead falls in. Who covers it |
| `src/revops/QuotaBook.js` | `QuotaBook` | Periods, quota by owner, team roll-up, coverage |
| `src/revops/Router.js` | `Router`, `Strategy`, `RoundRobin`, `Fewest` | Who gets a lead, as facts and steps |
| `src/revops/commands.js` | `Command`, `COMMANDS`, `runCommand` | The registry. Save and remove for each record are generated from the schema |
| `src/revops/parse.js` | `parseCommand` | A sentence to a command |
| `src/teamSetup.js` | `revOf`, `leadSubjects`, `attainment` | The only bridge to app state and CRM data |
| `src/components/RevOps.jsx` | `EntityForm`, `EntityList` | Draws any record from the schema |

## 4. Behaviour

**Save.** Names become ids. A team or territory named in a sentence that does not exist is created, and the card says so before Confirm. Required, unique, email, amount, period, parent loop and condition checks all come from the schema.

**Remove.** Blocked while another record points at it. The message names the count: "2 members are on this team."

**Territory match.** Every rule must pass. The most specific territory wins: most conditions, then deepest. Coverage climbs to the parent when nobody covers the child.

**Quota.** Current quota for a person: this quarter's if set, else this year's, else none. A team's quota: its own if set, else the sum of its members only when every member has one.

**Routing.** Rules on, in order. A rule that matches but has nobody to give the lead to is skipped, and the step says so. Round robin picks by the count of that rule's past assignments, so it needs no counter. Fewest picks the member with the fewest leads. The decision comes back in the same shape as every other read: facts, steps, level, next.

**Guard.** Admin only, checked in the reducer. Every command writes 1 line to the admin log.

**CRM write.** Added 11 Nov 2026. A routed lead is also a write of Lead.OwnerId through the same gate as every other write: Access, write-back, the approval rule, the kill switch. A closed gate leaves the assignment in Raya and the row says why. This lives in `admin.js`, not in `src/revops`, so the model stays headless.

## 5. Screens

Settings > People and approvals. 4 pages, each a table from the schema, a form from the schema, and the chat.

| Page | Shows |
|---|---|
| Invite your team | Chat, teams, members |
| Territories | Each territory, its rules in words, who covers it, how many leads fall in it |
| Quotas | Each person and team for a period, the quota, and closed-won against it |
| Lead routing | Rules in order with on and off, the fallback, a test on any lead, and the leads not yet routed |

## 6. Not in this plan

- Fiscal years that do not start in January.
- Territory rules on fields the demo leads lack: postcode, revenue, source.
- Capacity, working hours, time off, and SLAs in routing.
- Quota by product or by new and renewal.
- Account routing and deal routing. Leads only.
