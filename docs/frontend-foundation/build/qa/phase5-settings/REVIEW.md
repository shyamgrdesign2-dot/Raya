# Settings and workspace flows

The Settings directory and drawer share the same settings, edit states and role checks. Owner and member first runs share the account progress model and have different entry paths. Import, Journeys, Attendance, custom records, job settings and conversations use the workspace frames and the existing local data actions.

## Workstream reviews

- [Settings screens and saved changes](settings/REVIEW.md)
- [Onboarding, Build, sign-in and invites](first-run/REVIEW.md)
- [Import, Journeys and Event attendance](focused/REVIEW.md)

## Job settings, conversations and custom records

| Screen | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Job overview | [Light](workspace/job-overview-1440-light.png) | [Dark](workspace/job-overview-1440-dark.png) | [Light](workspace/job-overview-390-light.png) | [Dark](workspace/job-overview-390-dark.png) |
| Run history | [Light](workspace/job-runs-1440-light.png) | [Dark](workspace/job-runs-1440-dark.png) | [Light](workspace/job-runs-390-light.png) | [Dark](workspace/job-runs-390-dark.png) |
| Job settings | [Light](workspace/job-settings-1440-light.png) | [Dark](workspace/job-settings-1440-dark.png) | [Light](workspace/job-settings-390-light.png) | [Dark](workspace/job-settings-390-dark.png) |
| Run detail sheet | [Light](workspace/job-run-1440-light.png) | [Dark](workspace/job-run-1440-dark.png) | [Light](workspace/job-run-390-light.png) | [Dark](workspace/job-run-390-dark.png) |
| New Ask Raya conversation | [Light](workspace/chat-empty-1440-light.png) | [Dark](workspace/chat-empty-1440-dark.png) | [Light](workspace/chat-empty-390-light.png) | [Dark](workspace/chat-empty-390-dark.png) |
| Raya conversation | [Light](workspace/chat-thread-1440-light.png) | [Dark](workspace/chat-thread-1440-dark.png) | [Light](workspace/chat-thread-390-light.png) | [Dark](workspace/chat-thread-390-dark.png) |
| Agent conversation | [Light](workspace/agent-conversation-1440-light.png) | [Dark](workspace/agent-conversation-1440-dark.png) | [Light](workspace/agent-conversation-390-light.png) | [Dark](workspace/agent-conversation-390-dark.png) |
| Renewals table | [Light](workspace/renewal-table-1440-light.png) | [Dark](workspace/renewal-table-1440-dark.png) | [Light](workspace/renewal-table-390-light.png) | [Dark](workspace/renewal-table-390-dark.png) |
| Renewals board | [Light](workspace/renewal-board-1440-light.png) | [Dark](workspace/renewal-board-1440-dark.png) | [Light](workspace/renewal-board-390-light.png) | [Dark](workspace/renewal-board-390-dark.png) |
| Renewal detail | [Light](workspace/renewal-record-1440-light.png) | [Dark](workspace/renewal-record-1440-dark.png) | [Light](workspace/renewal-record-390-light.png) | [Dark](workspace/renewal-record-390-dark.png) |

The workspace screenshots also cover 1097 px in both themes. Checks exercised the job run controller and ledger, reversible pending drafts, direct links, private job and chat visibility, opening a linked company from a renewal, active tab visibility, and flag-off chat and job views. [Screen results](workspace/layout.json) · [Interaction results](workspace/behavior.json)

## Build and layout

Build, TypeScript, lint, 11 regression tests, 96 production layout cases and the seven integrated browser workflows passed. The final live build also passed four contrast checks for the Undo action at 1440 and 390 px in both themes. [Unit tests](unit-final.log) · [Layout lint](layout-final.log) · [Undo contrast](toast.log)

## Compatibility

The targeted flag-off Settings and authentication suite recorded 90/90 passed, console errors 0. Older baseline suites have existing findings. Sign-in, connections and payments in the preview use the local prototype stores and provider fixtures. Removing the legacy layer belongs to the next cutover phase. [Compatibility output](legacy-settings.log) · [Baseline record](../baseline.md)
