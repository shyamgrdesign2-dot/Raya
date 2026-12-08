# First run and account entry

The owner Home asks one source question. Salesforce, HubSpot, and the connector picker use the existing connection flow. A spreadsheet opens Deals Import. Nowhere yet opens Build. An invited member gets the workspace welcome and personal email controls. The same account checklist selector drives the Home summary and setup page.

| Screen | 1440 light | 1440 dark | 390 light | 390 dark |
| --- | --- | --- | --- | --- |
| Start free | [Light](screens/signup-1440-light.png) | [Dark](screens/signup-1440-dark.png) | [Light](screens/signup-390-light.png) | [Dark](screens/signup-390-dark.png) |
| Returning sign-in | [Light](screens/signin-1440-light.png) | [Dark](screens/signin-1440-dark.png) | [Light](screens/signin-390-light.png) | [Dark](screens/signin-390-dark.png) |
| Owner Home | [Light](screens/owner-home-1440-light.png) | [Dark](screens/owner-home-1440-dark.png) | [Light](screens/owner-home-390-light.png) | [Dark](screens/owner-home-390-dark.png) |
| Owner checklist | [Light](screens/owner-checklist-1440-light.png) | [Dark](screens/owner-checklist-1440-dark.png) | [Light](screens/owner-checklist-390-light.png) | [Dark](screens/owner-checklist-390-dark.png) |
| HubSpot consent | [Light](screens/hubspot-consent-1440-light.png) | [Dark](screens/hubspot-consent-1440-dark.png) | [Light](screens/hubspot-consent-390-light.png) | [Dark](screens/hubspot-consent-390-dark.png) |
| Consent cancelled | [Light](screens/consent-cancelled-1440-light.png) | [Dark](screens/consent-cancelled-1440-dark.png) | [Light](screens/consent-cancelled-390-light.png) | [Dark](screens/consent-cancelled-390-dark.png) |
| Connected result | [Light](screens/connection-result-1440-light.png) | [Dark](screens/connection-result-1440-dark.png) | [Light](screens/connection-result-390-light.png) | [Dark](screens/connection-result-390-dark.png) |
| Build prompt | [Light](screens/build-1440-light.png) | [Dark](screens/build-1440-dark.png) | [Light](screens/build-390-light.png) | [Dark](screens/build-390-dark.png) |
| Build draft | [Light](screens/build-draft-1440-light.png) | [Dark](screens/build-draft-1440-dark.png) | [Light](screens/build-draft-390-light.png) | [Dark](screens/build-draft-390-dark.png) |
| Forecast offer | [Light](screens/first-approval-next-1440-light.png) | [Dark](screens/first-approval-next-1440-dark.png) | [Light](screens/first-approval-next-390-light.png) | [Dark](screens/first-approval-next-390-dark.png) |
| Signed-in invite | [Light](screens/invite-1440-light.png) | [Dark](screens/invite-1440-dark.png) | [Light](screens/invite-390-light.png) | [Dark](screens/invite-390-dark.png) |
| Invite provider chooser | [Light](screens/invite-methods-1440-light.png) | [Dark](screens/invite-methods-1440-dark.png) | [Light](screens/invite-methods-390-light.png) | [Dark](screens/invite-methods-390-dark.png) |
| Member Home | [Light](screens/member-home-1440-light.png) | [Dark](screens/member-home-1440-dark.png) | [Light](screens/member-home-390-light.png) | [Dark](screens/member-home-390-dark.png) |
| Member checklist | [Light](screens/member-checklist-1440-light.png) | [Dark](screens/member-checklist-1440-dark.png) | [Light](screens/member-checklist-390-light.png) | [Dark](screens/member-checklist-390-dark.png) |

## Verification

- Headless Chrome passed 68 screen checks, 32 scoped accessibility scans, and 52 workflow checks across both themes at 1440 and 390 pixels. Keyboard shortcuts choose the source and closing consent restores focus. The mobile sheet keeps actions visible while other notifications are present. Signed-in alternate account selection reaches the invite provider chooser without ending the current session.
- The sample risks job keeps fixture deals in its own chat. Completing the simulated HubSpot setup feeds the existing CRM risks job. Build restores its existing draft after leaving and returning. The first-approval offer was verified using an approved-account fixture and opens the existing Forecast library review without scheduling a job.
- Independent review found a mobile consent toast overlapping Cancel. The scoped notification positioning and removal of the redundant welcome toast cleared that overlap. The second mobile review also moved background sync into the Home reading column, where it remains available alongside the composer.

The preview uses local account and provider fixtures. Sign-in links and connector consent are simulated. [Check results](results.json)
