# Artifacts: test report

10 Nov 2026. Mothi: "ui / uat test the entire artifact module and do data model testing as well from systems thinker pov".

Scope: the Artifacts module end to end. The data model (`src/artifacts.js`), the UI (`pages/Artifacts.jsx`, `components/Share.jsx`, `components/Cards.jsx`), and its joins with chat, connectors, the brief's Publish, deals and sign-in.

## Result

| Suite | What it covers | Result |
|---|---|---|
| `artifacts-model` | Data model, run on the module directly | 22 of 22 |
| `artifacts-uat` | 5 user journeys through the UI | 30 of 30 |
| `artifact-pages` | Conversation to page to refresh to share | 20 of 20 |
| `artifacts` | Scorecard, access matrix, share dialog, delete | 15 of 15 |
| Accessibility and type scale | Every artifact screen, 2 widths, light and dark | 0 violations |

87 checks. All run in a real browser against the dev server on 10 Nov 2026.

## Defects found and fixed

| # | Found by | Defect | Fix |
|---|---|---|---|
| 1 | UAT, new user | With no CRM connected, Raya made an empty page and said "I read Salesforce" | It now says what it needs and offers to connect. No artifact is made |
| 2 | Type-scale check | Text inside the frame was 12% too small: 18px titles, 11px labels | The size was set on the frame's root, which shrank every rem. It is on the body now |
| 3 | Accessibility, phone | The notification count on the phone top bar was 3.19:1 in light and 4.11:1 in dark | Green-500 with white text: 4.87:1 in both |
| 4 | Fit and finish | A table's text column was right-aligned like a number | Only number columns sit right |
| 5 | Fit and finish | The lineage card was squeezed to 1 row under a tall page | The page body no longer shrinks its children |
| 6 | Fit and finish | In the share dialog, a role picker took the whole row and cut off names | Pickers in a row keep their own width |
| 7 | Chat | "List the promises we made in meetings" made nothing | The match was too strict |
| 8 | Model test itself | The safety check flagged escaped text as unsafe | It now parses the HTML and looks at real elements and attributes |

## The system, link by link

What was tested at each join, and what happens when the thing on the other side changes or goes away.

| Link | Normal case | When it breaks |
|---|---|---|
| Chat to artifact | Each recipe's own ask makes that artifact, private, linked to the chat and prompt | An ordinary line makes nothing. Ask only makes nothing. The same ask twice makes 2 |
| Artifact to chat | The chat reply names the page and opens it | Artifact deleted: the reply says "This page was deleted", no dead button. Chat deleted: the artifact still opens and keeps the prompt |
| Artifact to connectors | The apps read are recorded and match the recipe's needs | App disconnected: refresh is refused and names the app. Nothing connected: no artifact is made |
| Artifact to data | Totals agree across the deals, pipeline page, forecast, reps, risk review and scorecard | A deal closes: the page keeps its old numbers until Refresh, then follows. No deals at all: every recipe still gives a valid page |
| Artifact to people | Owner, Editor and Viewer each get exactly their powers | A named person leaves the org: refused. Access removed: the same link is refused, with a reason and nothing else |
| Artifact to storage | Every artifact survives a JSON round trip and a reload | A newer format is refused. An old one (no version, "workspace") reads as version 1, org level |
| Artifact to Publish | Publishing the brief puts it in Artifacts, shared with the org | It opens with a link to the brief and no page tools |
| Artifact to the page HTML | No script, handler, link, image or outside request, even with hostile deal names | Checked by parsing the HTML |

## Access table, as tested

| Sharing | Owner | Named person | Other teammate | Outside the org | Signed out |
|---|---|---|---|---|---|
| Private | Owner | Refused: private | Refused: private | Refused: outside | Refused: sign in |
| Named, Viewer | Owner | Viewer | Refused: not named | Refused: outside | Refused: sign in |
| Named, Editor | Owner | Editor | Refused: not named | Refused: outside | Refused: sign in |
| Org, Viewer | Owner | Viewer | Viewer | Refused: outside | Refused: sign in |
| Org, Editor | Owner | Editor | Editor | Refused: outside | Refused: sign in |
| Org Viewer, plus a named Editor | Owner | Editor | Viewer | Refused: outside | Refused: sign in |

## Risks that tests cannot close

1. **Access runs in the browser.** Every rule above is a function in the page. A real product must run the same rules on a server. Until then this is a design, not security.
2. **A shared page shows the owner's data.** A viewer may see deals their own access would hide. The Sharing row says so. A real fix is to rebuild the page per viewer, or to check each row.
3. **A downloaded file has no access control.** It is a copy.
4. **Scheduled refresh is on open.** No server runs it overnight, so a daily page nobody opens goes stale.
5. **Signed-out refusal is not reached in the browser.** The app sends a signed-out visitor to sign in first. The rule is tested on the module.
6. **2 editors at once.** Not tested. The last save wins.
7. **Growth.** Each artifact stores its HTML and data in the browser. Every page is under 20KB. There is no limit on how many.
8. **A named person on a private artifact.** The people list wins over the 1-word level. The dialog always saves both together, but data edited by hand could disagree.

## Not tested

- Real users. These are scripted journeys.
- Browsers other than Chrome.
- Screen readers beyond the automated accessibility rules.
- Print.
