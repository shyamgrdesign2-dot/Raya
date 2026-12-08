# Automations review

The module uses one Automations heading and a full-width underline tab row. The list keeps the complete actions column and a readable name column at 1097px. The phone table uses three columns, with trigger and last run below the name. The row menu provides run history at all widths. Recorded 30-day metrics use persisted runs. Credits come from replaying the saved inputs and version, which excludes simulated sample history. The actor column is labelled Runs as.

Templates use a shared card frame with the trigger below the title, in-use status beside the title, and estimates and actions in one footer. The existing Signals template alias retains the active category while searching. Signals uses the same module frame, keeps source attribution on each item, and still offers approval drafts and Ask Raya. The existing provider data is simulated.

New automation preserves the list underneath, including its query, search and opener focus. The form starts as a full-width bottom dialog on phones. The editor changes cover the title, version and state controls, URL sections, credit estimate, and read-only notice. The existing flow canvas and zoom controls remain. The detailed run trace uses its existing bounded horizontal scroll on phones so all columns remain available.

## Layout and accessibility

The list, templates, signals, new dialog, editor, and runs passed all 36 checks across 1440, 1097 and 390 in light and dark. Scoped axe found zero violations in 20 scans covering the first five surfaces.

- [1097 light table](list-1097-light.png) and [390 dark table](list-390-dark.png)
- [1097 dark templates](templates-1097-dark.png) and [390 dark Signals](signals-390-dark.png)
- [390 light New automation](new-390-light.png) and [1440 light drafted steps](draft-ready-1440-light.png)
- [1440 dark editor](editor-1440-dark.png) and [390 dark run trace](runs-390-dark.png)
- [Layout results](layout.json) and [Accessibility results](a11y.json)

## Workflows

The browser checks cover search and filters, global pause and resume, legacy routes, reopening and closing the draft dialog with keyboard focus, draft creation and inline renaming, dry-run isolation and gated publishing, template creation and split-menu focus, Signals approval and chat actions, and recorded run totals. [Interaction results](interactions.json)
