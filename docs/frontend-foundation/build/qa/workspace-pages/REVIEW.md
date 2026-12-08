# Workspace page review

The Raya mark anchors the left. Search sits immediately before Ask Raya in the right-side control group. The top bar has a faint gradient wash, Ask Raya has a soft gradient and animated spark, and the other utilities use neutral tones. Connectors and Settings open right-side drawers with their live controls. They dock beside the workspace from 1280px and use an overlay at smaller widths. The sidebar starts with the collapse control and uses centered icons and labels, visible counts and the primary green selected state. The workspace uses the neutral page token in both themes, with white chrome in light mode. Table surfaces, card surfaces and overlays use their own neutral elevation tokens. New job opens the existing outbound setup by default, with alternatives under the divided chevron.

The Deals, Companies, People, Leads and Attendance lists share an icon-led saved view strip, a table with sorting in column headers, and a Customize control for display choices. Saved views sit above search, filters and layout controls. Tables use one rounded frame, left-aligned text and right-aligned numeric values. The result summary remains available while the rows scroll. Dismissed email discovery notices remain available from Deals More. Table and Board are the view switch options. Intake form lives in the page menu, and its back action restores the records view. New record forms use a right side sheet with field validation and a discard confirmation. The Board keeps the configured lanes and supports pointer, keyboard and menu moves. Dropdown labels use neutral ink and bulk icons, with the approved accent reserved for AI. Home aligns the greeting and composer with the work sections. The work grid stacks as the available space shrinks. Notifications keeps its tabs and decisions visible at phone widths, and the chat drawer keeps the conversation when opened full page.

## Review captures

[1440 light](pages/review-contact-1440-light.png) · [1440 dark](pages/review-contact-1440-dark.png) · [390 light](pages/review-contact-390-light.png) · [390 dark](pages/review-contact-390-dark.png)

| Area | Light | Dark |
| --- | --- | --- |
| Sidebar and header at 1097px | [Collapsed sidebar](navigation/navigation-rail-1097-light.png) | [Collapsed sidebar](navigation/navigation-rail-1097-dark.png) |
| Home | [Desktop](pages/home-1440-light.png) | [Desktop with chat docked](home/dark-1440-home-ask-docked.png) |
| Inbox | [Phone](pages/inbox-390-light.png) | [Desktop](pages/inbox-1440-dark.png) |
| Deals | [Review width](deals-review/deals-1097-light-collapsed.png) | [Review width](deals-review/deals-1097-dark-collapsed.png) |
| Companies | [Table](pages/accounts-layout-table-1440-light.png) | [Table](pages/accounts-layout-table-390-dark.png) |
| Board | [Desktop](pages/accounts-layout-board-1440-light.png) | [Phone](pages/accounts-layout-board-390-dark.png) |
| New company | [Creation sheet](new-record/light-1440-new-company.png) | [Creation sheet](new-record/dark-390-new-company.png) |
| Ask Raya | [Open chat](ask/ask-1440-light-thread.png) | [Phone chat](ask/ask-390-dark-empty.png) |
| Connectors and Settings | [Connectors drawer](utilities/connectors-drawer-1440-light.png) | [Settings drawer](utility-details/settings-list-390-dark.png) |
| Events | [Desktop](pages/events-1440-light.png) | [Desktop](pages/events-1440-dark.png) |
| Agents | [Split action](navigation/navigation-rail-1097-light.png) | [Menu](agent-menus/dark-390-card-more.png) |

## Interaction and layout evidence

- [Settings, Connectors and Notifications interactions](utility-interactions.json) · [Ask Raya drawer](ask/report.json) · [Home workflows](home/workflows.json)
- [Combined layout check](raya-pages-review.log) · [Navigation geometry](raya-nav-neutral-final.log) · [Shell behavior](raya-shell-priority.log)
- [Home and Inbox behavior](home-inbox-interactions.json) · [Home and Inbox accessibility](home-inbox-accessibility.json) · [Events check](events-layout.log) · [Attendance workflows](attendance-check.log)
- [Saved-view and board menu review](record-menu-critic.log) · [Event menu and AI accent](events-menu-check.log)
- [Attendance Yes and No fields](attendance-fields/report.json) · [Mobile Inbox drawer](raya-workspace-inbox-polish.log)
- [Shared table matrix](record-tools/full-matrix.json) · [Pinned total at 156 rows](record-tools/virtual-report.json) · [Events table checks](events-table-check.log)
- [Deals table keyboard and virtualization](raya-workspace-virtual-table.log) · [Deals email discovery](deals-ai/report.json)
- [Board interactions](record-board-interactions.log) · [Creation sheet interactions](new-record/report.json) · [Agents split action](agents/report.json)

## Legacy compatibility

The aggregate legacy run reached Controls and encountered the detached Chrome frame recorded in the original baseline. Separate runs completed the later suites. The documented failures still include legacy contrast, settings table focus, saved views, and older settings and skill flows. The scoped Events and record-table checks cover the fixes for the new spacing, dark status contrast, and inline display findings. [Baseline](../baseline.md) · [Earlier checkout samples](raya-workspace-previous-a11y.log) · [Release samples](raya-workspace-release-a11y.log)

## Next phase

- [Tasks and Meetings](next-wave/tasks-meetings.md)
- [Company, Person and Lead records](next-wave/record-detail.md)
- [Connectors, Artifacts and Knowledge](next-wave/collections.md)
