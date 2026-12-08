# Activity, Automations and Threads review

The Activity pages use their source records and retain their existing actions. Automations, Templates and Signals use one section frame. Threads groups existing conversations into searchable views with stable routes.

## Compiled preview captures

Every surface below was captured at 1440, 1097 and 390 pixels in both themes. The full layouts and narrower state captures are available in the review links.

| Surface | 1440 light | 1440 dark | 390 light | 390 dark |
| --- | --- | --- | --- | --- |
| Inbox Decided | [Light](screens/decided-1440-light.png) | [Dark](screens/decided-1440-dark.png) | [Light](screens/decided-390-light.png) | [Dark](screens/decided-390-dark.png) |
| Approved decisions | [Light](screens/approved-1440-light.png) | [Dark](screens/approved-1440-dark.png) | [Light](screens/approved-390-light.png) | [Dark](screens/approved-390-dark.png) |
| Standalone Activity | [Light](screens/standalone-activity-1440-light.png) | [Dark](screens/standalone-activity-1440-dark.png) | [Light](screens/standalone-activity-390-light.png) | [Dark](screens/standalone-activity-390-dark.png) |
| Agent Activity | [Light](screens/agent-activity-1440-light.png) | [Dark](screens/agent-activity-1440-dark.png) | [Light](screens/agent-activity-390-light.png) | [Dark](screens/agent-activity-390-dark.png) |
| Automations | [Light](screens/automations-1440-light.png) | [Dark](screens/automations-1440-dark.png) | [Light](screens/automations-390-light.png) | [Dark](screens/automations-390-dark.png) |
| Templates | [Light](screens/automation-templates-1440-light.png) | [Dark](screens/automation-templates-1440-dark.png) | [Light](screens/automation-templates-390-light.png) | [Dark](screens/automation-templates-390-dark.png) |
| Signals | [Light](screens/automation-signals-1440-light.png) | [Dark](screens/automation-signals-1440-dark.png) | [Light](screens/automation-signals-390-light.png) | [Dark](screens/automation-signals-390-dark.png) |
| New automation | [Light](screens/automation-new-1440-light.png) | [Dark](screens/automation-new-1440-dark.png) | [Light](screens/automation-new-390-light.png) | [Dark](screens/automation-new-390-dark.png) |
| Automation editor | [Light](screens/automation-editor-1440-light.png) | [Dark](screens/automation-editor-1440-dark.png) | [Light](screens/automation-editor-390-light.png) | [Dark](screens/automation-editor-390-dark.png) |
| Threads | [Light](screens/threads-1440-light.png) | [Dark](screens/threads-1440-dark.png) | [Light](screens/threads-390-light.png) | [Dark](screens/threads-390-dark.png) |
| Loops | [Light](screens/thread-loops-1440-light.png) | [Dark](screens/thread-loops-1440-dark.png) | [Light](screens/thread-loops-390-light.png) | [Dark](screens/thread-loops-390-dark.png) |
| Archived | [Light](screens/thread-archived-1440-light.png) | [Dark](screens/thread-archived-1440-dark.png) | [Light](screens/thread-archived-390-light.png) | [Dark](screens/thread-archived-390-dark.png) |

## Verification

- Build, TypeScript, lint and all six navigation unit checks passed. The compiled preview passed 72 screen checks, 96 layout-lint checks, and nine route, focus and permission checks. [Layout results](screens/layout.json) · [Layout lint](release-layout-lint.log) · [Integration checks](integration.json)
- Activity passed 21 checks and eight scoped accessibility scans. The mobile date field retains the full selected range. Long decision provenance wraps within the card. [Activity review and screenshots](activity/REVIEW.md)
- Automations passed 36 layouts, 20 scoped accessibility scans, and 10 workflows. The 1097px table keeps complete row actions and readable names. On phones the New automation dialog uses a bottom sheet. The detailed run trace retains its bounded horizontal table. [Automation review and screenshots](automations/REVIEW.md)
- Threads passed 38 layout and scoped accessibility cases and 10 workflows. A truncated mobile title exposes the full name on focus. Owner filtering applies to the new list, recent names and direct thread links. [Threads review and screenshots](threads/REVIEW.md)

## Compatibility

Modern screens use their page flags. The legacy activation paths were exercised with those flags disabled. The full compatibility runner is in progress on its own local preview. [Current runner checkpoint](legacy-summary.log) · [Recorded baseline](../baseline.md)

[Flag-off Automations suite](legacy-automations.log)
