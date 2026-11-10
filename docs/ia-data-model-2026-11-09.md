# Data model: custom objects, Events, Attendance, attribution

9 Nov 2026. Mothi: "should events be part of data model? think like systems thinker", then "do step by step".

## Principle

The data model holds the nouns and how they relate. Modules hold the verbs.

Events were a module with its own private nouns. The workflow was right. The data was trapped. So a deal could not point at an event, a person's event history lived in 2 places, and nobody could add a field to an event.

## What was built

### Step 1: custom objects are real

- An object made in Settings > Data model joins `crm.js OBJECTS` (`setCustomObjects`). Every view that reads `OBJECTS` handles it: grid, board, form, record page, related lists.
- It opens at `/crm/<id>`, with a tab beside the built-in objects.
- New object asks for a name, a description, an icon and "Show in sidebar". The icon list leaves out every entity icon (`src/ontology.js`), so an icon means 1 thing.
- Records: its seed, plus the ones made in Raya (`data/crmViews.js` local store).
- Relation fields point at any object (`target`) and list that object's records.
- Renewals, the seeded example, now has 3 demo records.

### Step 2: Event is a built-in object

- `OBJECTS.event`: name, date, days, city, region, audience, cost, goal, booth team.
- Its records are `state.events`, the same list the Events page plans from. There is 1 source.
- A grid edit writes to the event itself and logs history, the same way a deal edit does.
- A field an admin adds to Event shows on the event's Details panel and edits in place.
- An event's record page is its Events page (`recordPath('event')` goes to `/events/<id>`).

### Step 3: Attendance (Person × Event)

- `OBJECTS.attendance`: person, event, status, source, meeting booked, company, email.
- The value of an event lives here, not on the event.
- Rows are read from what Events already holds, so nothing is typed twice:

| From | Status |
|---|---|
| Invite draft | Invite drafted, then Invited once sent |
| Booth lead | Attended, or Met when a meeting came of it |

- A booth lead that matches only a Lead has no person yet. It shows email and company.

### Step 4: attribution

- Deal has **Sourced by event**, a relation to Event.
- Event Results show 2 numbers, side by side and never added together:
  - **Sourced**: deals that name this event, any date.
  - **Influenced**: open deals at the accounts met at the booth, within 90 days.
- Seed: Quarry Labs, Starter is sourced by SaaS Sales Week Austin ($45,000).

### Related lists, for every object

A record page lists every record of another object whose relation field points at it:

- A company lists its Renewals.
- A person lists their Attendance.
- `AccountId` links are left out, since the company and deal pages already show those.

## Meeting vs Event

| | Meeting | Event |
|---|---|---|
| What | A calendar interaction, few people | A program for many people that you plan |
| From | Calendar sync | Created in Raya |
| Link | Booked out of an Attendance | Produces Attendance and meetings |

They stay 2 objects.

## Follow-ups built

Same day. Mothi: "build all 5".

| Gap | Now |
|---|---|
| Trash from the grid left the event on the Events page | `eventsOf` leaves out trashed events. The toast's Undo brings it back. Settings > Trash does not list events yet (tests/model-map.test.mjs). |
| Hand-made Attendance was hidden | The event page has a People tab: invites, booth scans and rows made by hand, marked By hand. |
| Sourced by event was never suggested | A booth lead who replied or met, at an account with an open deal and no event, makes Raya suggest the event in Approvals, with the lead's note as the quote. It is made once per deal and event. |
| Custom objects missing from Import, search, Automations | Import takes a file for any custom object, creates and updates its records, and Undo removes them. Search lists Events and each custom object. A Record changes trigger can start on any object. |
| A custom object could not be renamed or deleted | Edit object renames it, its icon, description and sidebar place. Its address stays. Delete object asks first, with Undo. It is blocked while a field on another object points at it. |

Event and Attendance stay out of Import: events are planned on the Events page and Attendance is read from it.

## Tested

`tests/data-model.test.mjs`: 29 of 29 pass. It covers the 4 steps and the 5 follow-ups above.

## Not built yet

- Deleting a custom object keeps its records in this browser, so Undo can bring them back. Nothing clears them later.
- A trigger on a custom object starts the automation, but its dry run still tests on the automation's own object (Deals by default).
