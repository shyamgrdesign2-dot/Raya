# Independent shell review

Rechecked the immutable `index-DnoTnG6H.js` build at port 4179. Chrome used isolated demo data. No browser errors occurred in the targeted retest. The earlier results are saved under [prior-b4](prior-b4/REVIEW.md).

## Corrected flows

- At 390 in both themes, Navigation opens by keyboard and arrow keys move visible focus. A single Escape closes the sheet and returns focus to Toggle sidebar. The links are neutral and have no underline. Choosing Deals renders the board and focuses the main region. [Mobile report](report-mobile.json) · [Light navigation](mobile-focus-390-light.png) · [Dark navigation](mobile-focus-390-dark.png)
- At 1440, the ordinary Settings link renders Workspace. Browser Back from a dirty New deal opens the central guard. Keep editing restores the Deals route with the typed name. Discard closes the modal and continues to Home. [Workspace](settings-ordinary-link-1440-light.png) · [New deal guard](new-deal-after-back-1440-light.png) · [Guard trace](scoped-forms.json)
- The 1024 record peek uses the approved tablet width of 976px, from `100vw - 48px`. It opens on the specified record and Escape removes the query. [Tablet proof](tablet-record-peek-1024-light.png)

## Composer

The 390 toolbar fits in Agent and Ask only in both themes, without page overflow. Both mode labels remain visible. Rule 44 calls for the label on the selected mode and an icon with an accessible name on the other mode. [Chrome measurement](mobile-composer.json) · [Light](mobile-composer-agent-390-light.png) · [Dark](mobile-composer-agent-390-dark.png)

The earlier 1440 Home and record-composer checks passed in the prior build. Clicking the shell focused Message, and removing the record context preserved the draft and restored focus to Message. Profile Keep and Discard, browser Back, native refresh protection and unrelated-sheet closure also passed. [Desktop Home](desktop-home-1440-dark.png) · [Profile checks](report-guard.json)
