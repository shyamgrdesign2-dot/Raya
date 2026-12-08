# Import, Journeys and Event attendance

## Verification

Headless Chrome verified 107 of 107 checks on the compiled preview. These include 60 screenshots across both themes and two viewport widths, step and result recovery after refresh, real preview writes and undo, journey outcome confirmation and audit, and attendee creation from the event. [Results](screens/results.json)

Twelve additional browser checks passed for within-file duplicate detection, Undo after leaving Import, Journey save and focus restoration, and attendee validation and discard. Three scoped WCAG scans found no violations. [Edge results](edge-results.json)

- Import uses URL-backed steps, per-user seven-day browser drafts, and a reviewed import result. CRM examples are labeled as samples. Company, person, lead and custom imports use the existing browser data stores. The sticky action bar leaves the last mapping visible when scrolled.
- Journeys use the shared header and status chips, linked Board and List views, protected access to company runs, and a confirmation for closing a run. Undo reopens the run and appends an audit entry. On phones, stage lanes stack and run metadata wraps inside its card.
- The event Attendance panel shows status next to the person and source beneath. The existing guarded record sheet adds attendees directly to the current event and shared Attendance list. On phones the active event tab scrolls into view.

## Screenshots

| Surface | 1440 light | 1440 dark | 390 light | 390 dark |
| --- | --- | --- | --- | --- |
| Import source | [Light](screens/import-source-1440-light.png) | [Dark](screens/import-source-1440-dark.png) | [Light](screens/import-source-390-light.png) | [Dark](screens/import-source-390-dark.png) |
| Import source preview | [Light](screens/import-loaded-1440-light.png) | [Dark](screens/import-loaded-1440-dark.png) | [Light](screens/import-loaded-390-light.png) | [Dark](screens/import-loaded-390-dark.png) |
| Import mapping | [Light](screens/import-mapping-1440-light.png) | [Dark](screens/import-mapping-1440-dark.png) | [Light](screens/import-mapping-390-light.png) | [Dark](screens/import-mapping-390-dark.png) |
| Import dry run | [Light](screens/import-dry-run-1440-light.png) | [Dark](screens/import-dry-run-1440-dark.png) | [Light](screens/import-dry-run-390-light.png) | [Dark](screens/import-dry-run-390-dark.png) |
| Import result | [Light](screens/import-result-1440-light.png) | [Dark](screens/import-result-1440-dark.png) | [Light](screens/import-result-390-light.png) | [Dark](screens/import-result-390-dark.png) |
| Journey board | [Light](screens/journey-board-1440-light.png) | [Dark](screens/journey-board-1440-dark.png) | [Light](screens/journey-board-390-light.png) | [Dark](screens/journey-board-390-dark.png) |
| Journey list | [Light](screens/journey-list-1440-light.png) | [Dark](screens/journey-list-1440-dark.png) | [Light](screens/journey-list-390-light.png) | [Dark](screens/journey-list-390-dark.png) |
| Journey instructions | [Light](screens/journey-instructions-1440-light.png) | [Dark](screens/journey-instructions-1440-dark.png) | [Light](screens/journey-instructions-390-light.png) | [Dark](screens/journey-instructions-390-dark.png) |
| Journey run | [Light](screens/journey-run-1440-light.png) | [Dark](screens/journey-run-1440-dark.png) | [Light](screens/journey-run-390-light.png) | [Dark](screens/journey-run-390-dark.png) |
| Journey outcome confirmation | [Light](screens/journey-outcome-confirmation-1440-light.png) | [Dark](screens/journey-outcome-confirmation-1440-dark.png) | [Light](screens/journey-outcome-confirmation-390-light.png) | [Dark](screens/journey-outcome-confirmation-390-dark.png) |
| Journey outcome | [Light](screens/journey-outcome-1440-light.png) | [Dark](screens/journey-outcome-1440-dark.png) | [Light](screens/journey-outcome-390-light.png) | [Dark](screens/journey-outcome-390-dark.png) |
| Event overview | [Light](screens/event-overview-1440-light.png) | [Dark](screens/event-overview-1440-dark.png) | [Light](screens/event-overview-390-light.png) | [Dark](screens/event-overview-390-dark.png) |
| Event attendance | [Light](screens/event-people-1440-light.png) | [Dark](screens/event-people-1440-dark.png) | [Light](screens/event-people-390-light.png) | [Dark](screens/event-people-390-dark.png) |
| Add attendee sheet | [Light](screens/event-attendee-sheet-1440-light.png) | [Dark](screens/event-attendee-sheet-1440-dark.png) | [Light](screens/event-attendee-sheet-390-light.png) | [Dark](screens/event-attendee-sheet-390-dark.png) |
| Workspace attendance | [Light](screens/attendance-table-1440-light.png) | [Dark](screens/attendance-table-1440-dark.png) | [Light](screens/attendance-table-390-light.png) | [Dark](screens/attendance-table-390-dark.png) |
