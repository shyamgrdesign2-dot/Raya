# Raya account and workspace collections regression

## Account and Settings

The modern profile menu opens Settings, reveals real Help and release notes, keeps unread state across reload, and shares the current appearance setting with Profile. Its Getting started progress now follows the active checklist, including the separate member count. Hiding, showing and restoring Getting started persists across reload. The Settings team table keeps member actions visible while the data remains horizontally scrollable. Visual review confirmed the full mobile account menu and unread badge.

- 69/69 account workflow checks across 1440 and 390, light and dark, with zero browser errors. [Account test log](account/flows-footer.log)
- 4/4 keyboard checks moved from System through Light and Dark, selected Dark, and returned focus to the profile trigger. [Keyboard test log](account/keyboard.log)
- 13/13 Settings workflow checks and 120/120 Settings captures. [Settings workflow log](settings/flows.log) · [Settings capture log](settings/screens.log)
- 68 entry layouts and 52 workflow checks with no failures. Sign-in, invitation, Home onboarding, first approval, and Build exercised simulated data and providers. [Entry results](entry/results.json)
- [Mobile account menu](account/profile-menu-390-dark.png) · [Desktop Settings profile](settings/screens/profile-1440-light.png) · [Mobile Settings members](account/member-actions-390-light.png) · [Mobile member checklist](entry/screens/member-checklist-390-dark.png)

## Collections

Connectors, Artifacts and Knowledge passed 28/28 layout checks, 24/24 overlay captures and 12/12 workflow checks with zero browser errors. Workflows covered category/search navigation, connection and reconnect focus return, artifact visibility and private creation, authorized viewer actions, Knowledge edits, uploads, Undo, and legacy URLs. A dedicated keyboard pass independently verified focus on the original HubSpot control after both dialogs dismissed in all four mode/width combinations.

- [Layout report](collections/layout-report.json) · [Overlay report](collections/states-report.json) · [Interaction report](collections/interaction-report.json) · [HubSpot keyboard log](collections/focus-before.log)
- [Desktop Knowledge sources](collections/knowledge-sources-1440-light.png) · [Mobile Connectors attention](collections/connectors-attention-390-dark.png) · [Mobile Artifact viewer](collections/artifact-viewer-390-dark.png)

## Contrast

| Surface | Previous dark | Corrected dark | Corrected light |
|---|---:|---:|---:|
| Made by Raya slide preview label | 1.52:1 | 13.08:1 | 4.87:1 |
| Privacy delete account heading | 2.72:1 | 9.89:1 | 5.88:1 |

All eight contrast checks passed at 1440 and 390, with no scoped axe violations. [Measurements](contrast.json) · [Desktop Knowledge dark](knowledge-made-1440-dark.png) · [Mobile Privacy dark](settings-delete-390-dark.png)

## Baseline and independent review

The documented legacy `flows-footer` baseline was 66/70. The preserved legacy branch and the 69/69 all-flags suite exercise their respective surfaces. The modern path covers account navigation and Getting started restoration. The standalone keyboard check covers the documented Appearance arrow-key failure. An independent visual pass found no serious layout issue in the desktop light Deals table or the mobile dark Automation editor.
