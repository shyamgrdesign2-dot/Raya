# Activity review

Agents Activity uses the existing job run log, accessible team handoffs, and workspace credit ledger. Its date range starts with the last seven days. The agent filter counts both sides of accessible handoffs. Persisted charges keep their recorded amounts. Known zero credit events show zero and an unmatched charge shows Unknown. An empty workspace has a working link to Jobs and does not acquire sample outcomes when the Activity page opens.

Inbox Decided reads approved and rejected record changes, sent and rejected mail, and rejected draft batches. Decision status appears next to the title. Record, source, and time provide the context. Source evidence expands in the row. Existing Undo and Bring back actions use the same state transitions as before. The filters, search, date range, and resolved legacy routes use the current URL.

## Review captures

| Surface | 1440 light | 1440 dark | 390 light | 390 dark |
| --- | --- | --- | --- | --- |
| Agent Activity | [Desktop](agent-activity-1440-light.png) | [Desktop](agent-activity-1440-dark.png) | [Phone](agent-activity-390-light.png) | [Phone](agent-activity-390-dark.png) |
| Inbox Decided | [Desktop](decisions-1440-light.png) | [Desktop](decisions-1440-dark.png) | [Phone](decisions-390-light.png) | [Phone](decisions-390-dark.png) |

- [Agent list at 1097 light](agent-activity-1097-light.png) and [1097 dark](agent-activity-1097-dark.png)
- [Decided at 1097 light](decisions-1097-light.png) and [1097 dark](decisions-1097-dark.png)
- [Mobile date picker light](agent-date-picker-390-light.png) and [mobile date picker dark](agent-date-picker-390-dark.png)
- [Expanded source evidence](decision-evidence-1440-light.png) and [agent filter options](agent-filter-1440-light.png)
- [Default run history](agents-activity-empty-1440-light.png) and [default Decisions](decisions-empty-1440-light.png)

## Verification

The final Chromium check passed 21 of 21 cases. The capture matrix includes 12 populated light and dark page layouts plus the mobile date picker in both themes. Eight WCAG axe scans passed. A second visual pass confirmed that source text wraps on mobile and that desktop filters and the count have room.

The primary screenshot states came from an ordinary Weekly Forecast run and existing Inbox approve and reject actions in an isolated browser profile. The QA profile introduced test-only rows to exercise unknown charges, zero charges, and another user’s private handoff. [Browser verification](results.json)
