# Deal record pilot QA

The flag combination is `?ui=shell,deals,records` and the sample route is `#/crm/deals/006RAYA00000003YDA`. The pilot uses the existing RecordPage edit guard, overview, activity, details, and CRM-backed record tabs under the new header, editable key fields and route tabs.

## Verified flows

- Light and dark at 390 and 1440 rendered without horizontal page overflow. All four successful runs recorded zero Chrome console warnings or errors and zero uncaught page errors.
- Opening Maya Reeves from Roles uses the existing person record sheet and keeps the deal as the background. Email opens the seeded source in a sheet on the same deal. Reply and a new compose each create a real pending draft in the existing store. The reply returns to the thread and the compose returns to the record.
- Discard confirmation retained an unfinished reply when canceled. Browser Back showed the existing navigation guard and Keep editing preserved the draft. Enter on the Next step editor persisted through the existing CRM write operation. An Inbox person peek on the deal route did not produce a second pilot sheet.
- The Files tab opens the existing Northstar Bio company brief with its actual contents. An uploaded text file opened with the original bytes from the current session.
- Mobile More closes after switching tabs. This keeps the menu from intercepting the first row click in the new tab. Current and proposed stage badges use the existing field renderer; the key strip's dot has a separate data attribute.

## Available content

Original attachment rows with metadata alone open a details preview. The app retains newly uploaded file metadata through the existing store. The uploaded bytes remain available for preview during the current pilot session. Library-backed sample documents supply their existing text and downloads. The existing approval workflow handles sending separately from this draft interface.

## Evidence

[Summary](summary.json) · [Light captures](final-light/) · [Dark captures](mobile-fix/) · [Browser Back check](browser-back-kept-draft.png) · [Focused behavioral results](depth.json).

The final stage selector check confirmed that Evaluation and Proposal fit their own badges without overlap or page overflow. I inspected both captures. [Dark 1440](dark-1440-stage-proof.png) · [Light 390](light-390-stage-proof.png) · [Measured layout](stage-layout.json).
