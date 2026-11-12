# RBAC and traceability test

11 Nov 2026. Mothi: "test rbac, traceability e2e".

Suite: `tests/rbac-trace.test.mjs`. Run: `BASE=http://localhost:5175/ node tests/rbac-trace.test.mjs`.

First run on 11 Nov 2026: 39 of 47 passed. The 8 that failed were findings in the product. All 8 were fixed the same day, 2 checks were added for finding 3, and the suite now passes 49 of 49.

Prototype. Every rule here runs in the browser. A real build must enforce them on a server.

## What was tested

2 questions, asked of every path that changes or shows a record.

1. RBAC: who may do it, and is the rule enforced where the action happens, not only where the button is drawn?
2. Trace: afterwards, can you say who asked, who approved, what changed from what to what, when, and take it back?

Part 1 runs the rules directly against seeded state: 32 checks. Part 2 drives the app as 3 people, a member (Alex), their manager (Taylor) and the admin (Ben): 15 checks.

## What holds

| Area | Rule | Result |
|---|---|---|
| Approval matrix | Member approves rep-level writes. Manager adds manager-level. Admin approves all | Pass |
| Write gate | 5 closed doors, each with its own reason: no Salesforce, write-back off, object read-only, field read-only, paused | Pass |
| Member write | Kept in Raya, waits in the Team queue, writes nothing | Pass |
| Self-approval | The member cannot approve their own queued write. A peer cannot either | Pass |
| Manager approval | Written once, even if approved twice | Pass |
| Admin rule | A manager's change under an admin rule waits for an admin | Pass |
| Kill switch | Paused: nothing queued, nothing written, nothing approvable | Pass |
| Roles | An admin changes a role and it is logged. The last admin cannot step down | Pass |
| View as member | Acts as a member. The real role stays admin | Pass |
| Record privacy | 7 rule sets across 5 people: owner, manager, org chart, team, private, view-only, inherited | Pass |
| No-access reply | Says why to the admin. Raya's reply never names the record | Pass |
| Stage approvals | A named manager decides. Not the sender, not twice, not a member, not after the deal moved | Pass |
| Audit entry | Every field present. Requester and approver are 2 different people | Pass |
| Undo | Adds a reversing line, marks the first, keeps its values, puts the deal back | Pass |
| Undo limits | Not twice, not an undo, not a create. Each with a reason | Pass |
| Admin events | Pause, resume, rule change and role change are logged with who and when | Pass |
| Record history | From, to, by, when. Each change starts from the last value. Append-only | Pass |
| App, member | No Team tab, no queue card, even by its address. Admin pages offer no control | Pass |
| App, manager | Approve writes it. The audit line names the member and the manager | Pass |
| App, admin | The audit log shows record, field, old to new, approver. Undo adds a second line | Pass |
| AI change | The suggestion carries source, quote and reason. Approval writes 1 change by Raya. Undo is a new change by you | Pass |

## Findings

| # | Severity | Finding | Evidence |
|---|---|---|---|
| 1 | High | 6 admin actions have no role check where they run. A member or a manager can pause writes, change who approves, change access, change mapping, switch environment and undo a write. The pages hide the controls. The rule itself is missing | `src/admin.js` `adminCore`: only `admRole` and `admRecords` check the role |
| 2 | High | Record privacy is not enforced in artifacts. A rep who can see 2 of 7 deals makes a pipeline artifact that reads all 7 and names all 5 hidden deals. Sharing it spreads them further | `src/artifacts.js` recipes read `state.opps` unfiltered |
| 3 | Medium | Record privacy is enforced in 3 places only: the brief, insights and global search. Deal lists, deal pages, automations and artifacts do not call it. Only artifacts were tested here | `filterVisible` has 3 callers |
| 4 | Medium | A peer can skip someone else's queued write. Skip has no role or ownership check | `src/admin.js` `admQueueSkip` |
| 5 | Medium | An approved AI change does not store who approved it. The screen says "approved by you" from a fixed string. With 2 approvers it would be wrong | Suggestion has `decidedAt`, no `decidedBy` |
| 6 | Low | A change does not point back at the suggestion that made it. It keeps the source and quote | Change has no suggestion id |
| 7 | Low | The audit log shows "Approved by" and not who asked. The requester is stored, not shown | `src/pages/Admin.jsx` columns |
| 8 | Low | A change queued by an automation run does not carry the run's decision record id. You cannot walk from the record change back to the run | `src/pages/Automations.jsx` `crmSuggest` |

## What was fixed

| # | Fix | Where |
|---|---|---|
| 1 | Every admin action needs the Admin role where it runs. Asking for a connection and the Team queue stay open, with their own rules | `src/admin.js` `adminCore` |
| 2 | A recipe reads only the deals its maker may see. The saved input holds those deals and no others | `src/artifacts.js` `readRecipe` |
| 3 | The CRM reader filters deals by privacy. Lists, record pages and automation runs follow. A hidden deal opens as not found | `src/crm.js` `visibleDeals` |
| 4 | Skip needs the person who asked, or a role that could approve | `src/admin.js` `admQueueSkip` |
| 5 | A decided suggestion stores who decided. The change stores who approved. History names them when it is not you | `src/crm.js`, `src/store.jsx` |
| 6 | The change stores the suggestion id | `src/crm.js` `withEdit` |
| 7 | The audit log has an "Asked by" column | `src/pages/Admin.jsx` |
| 8 | A suggestion from an automation run, and the change it becomes, store the run's decision record id | `src/pages/Automations.jsx`, `src/store.jsx` |

Still open after the fixes:
- Privacy covers deals. Companies and events are not filtered in lists.
- Screens that read deals straight from state, not through the CRM reader, are not filtered. 12 files do. The pipeline board is 1 of them.
- An editor who refreshes a shared artifact reads it with their own access, so the numbers can differ from the owner's.

## Not covered

- Artifact sharing levels and roles. `tests/artifacts-model.test.mjs` covers them: 22 of 22 on 10 Nov 2026.
- Privacy on deal lists, deal pages and automations in the app. Finding 3 is from reading the code.
- The automation-to-record chain in the app. No seeded automation that is live and has no draft writes a record field. Finding 8 is checked in the source.
- A real server, real sign-in, or 2 browsers at once. Roles are switched by rewriting the saved workspace.
