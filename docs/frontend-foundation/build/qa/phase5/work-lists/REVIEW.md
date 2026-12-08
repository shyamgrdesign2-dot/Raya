# Tasks and Meetings review

Tasks uses live deal activity. My open filters to the signed-in assignee. Overdue and This week include visible team tasks. Done excludes logged calls and emails. New task uses the current deal reducer. It is available in the page header and in the framed list footer. The date picker validates typed dates before Add task becomes available. Completing or reopening a task offers Undo and retains keyboard context.

Meetings has a standalone route and preserves the legacy Accounts link. External only is the default. All includes internal meetings. Saved views and searches are URL-backed. The highlighted prepared meeting uses a subtle AI surface and retains Open brief. Meeting approvals keep the list in place. Meeting details share the Raya heading frame and retain the recorder, agenda, transcript evidence, action items and draft flows. Calendar entries without a prepared brief have participants and recording settings drawn from their actual event and Home recording preference.

The approved work-list form accepts only open deals the signed-in user can edit. Dashboard and list navigation keep Back and opener focus. Trashed or restricted source records are excluded from the lists and flagged meeting detail.

## Review captures

- Tasks at the user review width. [Light](tasks-overdue-1097-light.png) · [Dark](tasks-overdue-1097-dark.png)
- Tasks on a phone. [Light](tasks-overdue-390-light.png) · [Dark](tasks-overdue-390-dark.png)
- Meetings on desktop. [Light](meetings-all-1440-light.png) · [Dark](meetings-all-1440-dark.png)
- Meetings on a phone. [Light](meetings-all-390-light.png) · [Dark](meetings-all-390-dark.png)
- Prepared meeting. [Desktop light](meeting-prep-1440-light.png) · [Phone dark](meeting-prep-390-dark.png)
- Calendar-only meeting. [Desktop light](meeting-calendar-1440-light.png) · [Phone dark](meeting-calendar-390-dark.png)
- Transcript detail. [Desktop light](meeting-transcript-1440-light.png) · [Phone dark](meeting-transcript-390-dark.png)
- Ask Raya docked. [Tasks light](tasks-docked-1440-light.png) · [Meetings dark](meetings-docked-1440-dark.png)
- Long task list while scrolled. [Light](tasks-long-1097-light.png) · [Dark](tasks-long-1097-dark.png)

## Verification

- The dedicated browser matrix passed 42 checks. This covers 30 screenshot states, 16 axe route scans across four theme and width groups, and eight interaction cases. [Matrix results](interaction-results.json)
- After the final text wrapping change, the 16 layout cases at 1097 and 390 passed again. The six exact task table captures at 1440, 1097, and 390 had no text collisions. The narrowest adjacent text gap at 1097 was 29.875px in both themes. [Focused layout results](final-layout/layout.json)
- Both lists also passed the 1440 layout check with Ask Raya docked in light and dark. The 784px content pane ended exactly at the panel edge, with no overflow.
- With 56 tasks loaded, the table header and summary remained flush with the scroll frame in both themes at 1097px.
- The legacy Tasks and Meetings entry points were exercised with page flags off. Component and page lint passed.
