# Model map audit: entities, discovery, CRUD, trace

9 Nov 2026. Mothi asked for 3 things:
- "test all new components are rightly mapped to respective modules with right point of discovery and IA, from data model pov, ontologies & entities mapped rightly"
- "think of crud for these"
- "everything has to be auditable, traceable more deterministic in nature", with Kognitos's deterministic AI page as the reference.

Test: `tests/model-map.test.mjs`. Result: 105 of 124 checks pass, 0 console errors. The 19 that fail are product gaps, listed below. 2 checks that passed on the first run were false passes. Both were tightened and are now honest: the Trash "by" check and the data-model log check.

## The bar (from Kognitos, applied to Raya)

| Principle | What it means in Raya |
|---|---|
| Repeatable | The same record and the same rule give the same change. AI fills a field only through a suggestion. |
| Traceable | Every write leaves a line on the record: who, what, from what, when. |
| Replayable | A past change can be undone or restored from field history. |
| Honest about doubt | Each field has its own policy (You only, Raya suggests, Raya updates). Unsure changes wait in Approvals with the words they came from. |
| AI at build, rules at run | A person approves; approved rules run as written. |

Raya already meets 4 of these for record fields: suggestions with quotes, Approvals, per-field autonomy, and field history with restore. The gaps below are the writes that skip that path.

## Matrix

✓ works · ✗ gap · – left out on purpose · blank = not checked for that row

| Entity | Icon | Relations | Sidebar | Tab | Search | Settings | Import | Automation | Create | List | Page | Update | Delete | Restore | Trace |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Company | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ delete |
| Person | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ rename |
| Deal | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | |
| Lead | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | |
| Event | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ |
| Attendance | ✓ | ✓ | ✓ | ✓ | – | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | |
| Renewals (custom) | ✓ | ✓ | ✗ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ |

| Feature | In data model | Create | List | Page | Update | Delete | Trace |
|---|---|---|---|---|---|---|---|
| Tags | ✗ | ✓ | ✗ | ✓ | ✗ | ✓ | ✗ |
| Notes | ✗ | ✓ | ✗ | ✓ | ✗ | ✗ | ✓ |
| Record messages | uses drafts | ✓ | ✓ Approvals | ✗ | ✗ | ✓ Reject | ✗ |

Related lists pass for the 4 relations checked:
- renewal.company: the company lists its Renewals.
- attendance.person: the person lists their Attendance.
- attendance.event: the event's People tab lists it.
- deal.SourceEventId: the event lists its sourced deals.

The data-model change log failed: nothing records object renames, deletes or new fields.

## Gaps, grouped

### Data model
1. Tags are not a field. They sit in the Records store per record, so the grid, filters, board, Import and Automations cannot see them.
2. Notes are not an object. A note belongs to exactly 1 record. There is no list of notes. Seeded notes are hard-coded per company.

### CRUD
3. A tag cannot be renamed.
4. A note cannot be edited or deleted.
5. A record message cannot be edited in Approvals. It offers Reject and Send only.
6. Settings > Trash lists leads, companies, people and deals only. A trashed event, attendance or custom record can come back only through the toast's Undo.

### Discovery
7. Search does not find CRM leads by name. Only leads from outbound runs are searchable.
8. Renewals (a custom object set to stay out of the sidebar) lights no sidebar row on its list. Nothing marks where you are.
9. A message drafted from a person is not shown on that person. Their Emails tab lists inbox mail only.

### Trace
10. Adding or removing a tag leaves no line in Activity.
11. A message drafted from a record leaves no line on the record.
12. A field edit on a custom object record is not logged. Records made in Raya write straight to the store and skip field history.
13. An edit to an event leaves no history. The Events page has none.
14. Changes to the data model are not logged: a new object, a rename, a delete or a field added.

## Order to build

1. **Trace first (10 to 14).** 1 write path for every record change: actor, field, from, to, source and time. Local and custom records go through it too. Add a change log to Settings > Data model.
2. **Data model (1, 2).** Tags become a built-in multi-select field on Company and Person. Notes become an object with relations to Company, Person and Deal.
3. **CRUD (3 to 6).** Note edit and delete, with both logged. Tag rename. Edit in Approvals for record messages. Trash covers every object.
4. **Discovery (7 to 9).** Leads in search under Leads. A lit row for objects outside the sidebar, either Records or a breadcrumb. Drafts on the person's Emails tab, marked Waiting.

## Not covered

- Phone width. The audit runs at 1440px.
- Permissions: who may create, edit or delete each entity.
- Replay of an automation run against a past rule version. Raya keeps automation versions, but replay was not tested.
