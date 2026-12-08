# Settings review

The settings flag enables a searchable directory, a grouped workspace sidebar with a pinned exit and a full-page version of each setting. The same detail frame opens in the top-bar drawer. On phones, All settings returns to the directory and narrower forms stack labels above their controls.

General and Profile show one Save bar only when dirty. The General save applies name, billing email, and region updates without discarding another section’s changes. Profile keeps draft recovery, validation, keyboard Save and the navigation guard. Notification toggles retain Undo. The Memory menu labels each source and status and pairs Forget with confirmation and Undo.

Members see one managed Salesforce entry. Administrative controls retain their existing role checks. Developer tools is reachable for admins. Credits, Mailguard, Salesforce and other provider controls use the existing preview stores and service fallbacks.

## Verification

- The compiled preview passed 120/120 layout cases across 30 surfaces at 1440 and 390 px in light and dark with zero console errors. [Layout results](screens.json) · [Layout log](screens.log)
- All 13 workflow checks passed with zero console errors. They cover directory search, Profile validation and keyboard Save, drawer keep/discard and focus return at both widths, page navigation guards, combined General Save, object creation entry and details, credits overlay, notification Undo, Member access, Memory Undo, and deep links. [Workflow results](flows.json) · [Workflow log](flows.log)
- Visual review corrected the mobile data model columns, drawer focus outline and profile avatar treatment. The settled captures show the complete object counts at 390 px. Large domain tables retain their contained horizontal scrolling.

## Captures

| Surface | Desktop light | Desktop dark | Mobile light | Mobile dark |
|---|---|---|---|---|
| Settings directory | [Light](screens/index-1440-light.png) | [Dark](screens/index-1440-dark.png) | [Light](screens/index-390-light.png) | [Dark](screens/index-390-dark.png) |
| General | [Light](screens/workspace-1440-light.png) | [Dark](screens/workspace-1440-dark.png) | [Light](screens/workspace-390-light.png) | [Dark](screens/workspace-390-dark.png) |
| Members | [Light](screens/team-1440-light.png) | [Dark](screens/team-1440-dark.png) | [Light](screens/team-390-light.png) | [Dark](screens/team-390-dark.png) |
| Territories | [Light](screens/territories-1440-light.png) | [Dark](screens/territories-1440-dark.png) | [Light](screens/territories-390-light.png) | [Dark](screens/territories-390-dark.png) |
| Quotas | [Light](screens/quotas-1440-light.png) | [Dark](screens/quotas-1440-dark.png) | [Light](screens/quotas-390-light.png) | [Dark](screens/quotas-390-dark.png) |
| Lead routing | [Light](screens/routing-1440-light.png) | [Dark](screens/routing-1440-dark.png) | [Light](screens/routing-390-light.png) | [Dark](screens/routing-390-dark.png) |
| Write rules | [Light](screens/rules-1440-light.png) | [Dark](screens/rules-1440-dark.png) | [Light](screens/rules-390-light.png) | [Dark](screens/rules-390-dark.png) |
| Pause writes | [Light](screens/pause-1440-light.png) | [Dark](screens/pause-1440-dark.png) | [Light](screens/pause-390-light.png) | [Dark](screens/pause-390-dark.png) |
| Audit log | [Light](screens/audit-1440-light.png) | [Dark](screens/audit-1440-dark.png) | [Light](screens/audit-390-light.png) | [Dark](screens/audit-390-dark.png) |
| Mail and calendar | [Light](screens/capture-1440-light.png) | [Dark](screens/capture-1440-dark.png) | [Light](screens/capture-390-light.png) | [Dark](screens/capture-390-dark.png) |
| Data model | [Light](screens/data-model-1440-light.png) | [Dark](screens/data-model-1440-dark.png) | [Light](screens/data-model-390-light.png) | [Dark](screens/data-model-390-dark.png) |
| Deal fields | [Light](screens/data-model-deals-1440-light.png) | [Dark](screens/data-model-deals-1440-dark.png) | [Light](screens/data-model-deals-390-light.png) | [Dark](screens/data-model-deals-390-dark.png) |
| Field mapping | [Light](screens/mapping-1440-light.png) | [Dark](screens/mapping-1440-dark.png) | [Light](screens/mapping-390-light.png) | [Dark](screens/mapping-390-dark.png) |
| Salesforce org | [Light](screens/org-1440-light.png) | [Dark](screens/org-1440-dark.png) | [Light](screens/org-390-light.png) | [Dark](screens/org-390-dark.png) |
| Access | [Light](screens/access-1440-light.png) | [Dark](screens/access-1440-dark.png) | [Light](screens/access-390-light.png) | [Dark](screens/access-390-dark.png) |
| Access trace | [Light](screens/trace-1440-light.png) | [Dark](screens/trace-1440-dark.png) | [Light](screens/trace-390-light.png) | [Dark](screens/trace-390-dark.png) |
| Trash and duplicates | [Light](screens/trash-1440-light.png) | [Dark](screens/trash-1440-dark.png) | [Light](screens/trash-390-light.png) | [Dark](screens/trash-390-dark.png) |
| Developer tools | [Light](screens/developers-1440-light.png) | [Dark](screens/developers-1440-dark.png) | [Light](screens/developers-390-light.png) | [Dark](screens/developers-390-dark.png) |
| Plan | [Light](screens/plans-1440-light.png) | [Dark](screens/plans-1440-dark.png) | [Light](screens/plans-390-light.png) | [Dark](screens/plans-390-dark.png) |
| Credits and usage | [Light](screens/billing-1440-light.png) | [Dark](screens/billing-1440-dark.png) | [Light](screens/billing-390-light.png) | [Dark](screens/billing-390-dark.png) |
| Profile | [Light](screens/profile-1440-light.png) | [Dark](screens/profile-1440-dark.png) | [Light](screens/profile-390-light.png) | [Dark](screens/profile-390-dark.png) |
| Notifications | [Light](screens/notifications-1440-light.png) | [Dark](screens/notifications-1440-dark.png) | [Light](screens/notifications-390-light.png) | [Dark](screens/notifications-390-dark.png) |
| Writing style | [Light](screens/writing-1440-light.png) | [Dark](screens/writing-1440-dark.png) | [Light](screens/writing-390-light.png) | [Dark](screens/writing-390-dark.png) |
| Memory | [Light](screens/memory-1440-light.png) | [Dark](screens/memory-1440-dark.png) | [Light](screens/memory-390-light.png) | [Dark](screens/memory-390-dark.png) |
| Data and privacy | [Light](screens/privacy-1440-light.png) | [Dark](screens/privacy-1440-dark.png) | [Light](screens/privacy-390-light.png) | [Dark](screens/privacy-390-dark.png) |
| Support | [Light](screens/support-1440-light.png) | [Dark](screens/support-1440-dark.png) | [Light](screens/support-390-light.png) | [Dark](screens/support-390-dark.png) |
| CRM sync | [Light](screens/sync-1440-light.png) | [Dark](screens/sync-1440-dark.png) | [Light](screens/sync-390-light.png) | [Dark](screens/sync-390-dark.png) |
| Sending | [Light](screens/sending-1440-light.png) | [Dark](screens/sending-1440-dark.png) | [Light](screens/sending-390-light.png) | [Dark](screens/sending-390-dark.png) |
| Settings drawer | [Light](screens/drawer-index-1440-light.png) | [Dark](screens/drawer-index-1440-dark.png) | [Light](screens/drawer-index-390-light.png) | [Dark](screens/drawer-index-390-dark.png) |
| Profile drawer | [Light](screens/drawer-profile-1440-light.png) | [Dark](screens/drawer-profile-1440-dark.png) | [Light](screens/drawer-profile-390-light.png) | [Dark](screens/drawer-profile-390-dark.png) |

## Unsaved changes

- [Desktop Save bar](screens/profile-dirty-1440-light.png) · [Mobile Save bar](screens/profile-dirty-390-dark.png)
- [Desktop discard confirmation](screens/drawer-discard-1440-light.png) · [Mobile discard confirmation](screens/drawer-discard-390-dark.png)
