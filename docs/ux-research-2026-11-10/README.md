# UX research: Deals, Events, Companies

10 Nov 2026. Mothi: "do deep ux research on deals, events, companies ux mapping, ia flow, user journeys".

## Read in this order

1. [ia-map.md](ia-map.md): modules, objects, screens, entry points, naming.
2. [journeys.md](journeys.md): 9 journeys with click counts and where each breaks.
3. [findings.md](findings.md): 22 findings ranked P0 to P3, with a fix order.

## How it was done

- 3 read-only code maps, 1 per module, every claim tied to a file and line.
- A browser walk of each list, record page and tab at 1440px.
- The 4 claims that would matter most if wrong were checked again by hand. All 4 hold:
  - New deals skip the deal list.
  - Events have a 2nd generic page.
  - Search "See all" drops the search.
  - Approve skips the stage gate.

These are journeys traced in the product, not user interviews or analytics. They show where the product breaks. They do not show how often users hit each break.

## What holds up

- 1 list per object, as a tab of its module (src/ia.js).
- Every record change is traced: who, what, from, to, when.
- Raya suggests, a person approves. Each field states who may change it.
- The same grid on every list.

## The 5 that matter most

1. **New deals are invisible.** A deal made with New deal lives in the browser store. Search, Home and the brief never see it.
2. **Approve skips the rules.** A Raya suggestion can close a deal as lost with no reason.
3. **Event data does not flow back.** Attendance edits never reach Results. Booth leads never reach the CRM.
4. **4 kinds of person never meet.** Person, Lead, outbound run lead and booth lead live apart.
5. **Search finds, then forgets.** A person opens their company. "See all" opens a list that ignores the search.

## The shape of the fix

- **1 store per object.** Every create path writes the same list.
- **1 gate per rule.** Drag, edit and approve all pass the same stage gate.
- **1 page per record.** 1 layout for every record page, and no 2nd page for events.
- **1 person model.** Every lead, from any source, enters the CRM as a Lead and links to its source.

The full order is in findings.md.
