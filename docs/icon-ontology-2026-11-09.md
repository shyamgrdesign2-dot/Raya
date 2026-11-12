# Icon ontology: 1 entity, 1 icon

9 Nov 2026. Mothi: "test each icon & components for contextual, ontology and entity relationships".

## Rule

- An entity has 1 icon. It shows wherever the screen names that entity: sidebar, tabs, section labels, table columns, cards, chips, search.
- An entity's icon is never borrowed by another entity.
- An attribute keeps its type icon. A date column shows calendar. A time column shows clock.
- A relation column shows the icon of the entity it points to. The Company column on People shows building, not a link glyph.
- An affordance means an action, not a thing: +, chevrons, arrows, ⋯.

The map lives in `src/ontology.js` (`ENTITY_ICON`). `crm.js OBJECTS`, the skill pages and the table headers read from it or match it.

## Map

| Entity | Icon | Entity | Icon |
|---|---|---|---|
| Company | building | Agent | agents |
| Person | people | Job | loop |
| Lead | personAdd | Skill | brain |
| Deal | handshake | App | apps |
| Meeting | meet | Thread | chat |
| Event | calendar | Approval | checkCircle |
| Signal | signals (Fluent communication) | Activity | history |
| Task | task | Notification | bell |
| Knowledge | bookOpen | Email | mail |
| Automation | flow (Fluent flow) | | |

Signal and Automation changed 10 Nov 2026 at Mothi's ask (were bolt and webhook). Bolt stays for credits and workflow actions; webhook stays for the webhook trigger.

## What the audit found

Before the fix, 1 run over 70 routes found 9 conflicts:

| Entity | Was showing | Where |
|---|---|---|
| Company | building, accounts, link glyph | Sidebar vs Accounts tab vs Company column |
| Deal | handshake, opps | Sidebar vs record tabs, Deals column, skill pages, search |
| Meeting | calendar (shared with Events), meet | Home card, Accounts tab, chat chip vs account page |
| Activity | clock (shared with time) | Record Activity section |
| Approval | bell (the Notifications icon) | Approvals button in the drawer |
| Job | agents (the Agent icon), botAdd | Job column, New job button |
| Person | people, user | Journey people column |
| Knowledge | vault | Skill "reads" list |
| App | connectors | Search results |

All 9 are fixed. After the fix: 4 of 4 checks pass.

## How it is tested

`tests/icon-ontology.test.mjs` walks every route at 1440px. Every icon now carries `data-icon` with its name (`src/icons.jsx`). For each icon, the test reads the short label of its own control and checks both rules above.

Run it:

```
BASE=http://localhost:5175/ node tests/icon-ontology.test.mjs
```

2 exceptions are named in the test, each with its reason:

- Settings > Account is your login, not a company.
- The Pipeline stat on an event is money, so it shows the amount icon.

## Not covered yet

- Phone width. The test runs at 1440px only.
- Icons inside rendered chat answers. Their labels are sentences, so the 4-word rule skips them.
- Colour per entity. Today tone classes (deal, meet) are set per card, not from the map.
