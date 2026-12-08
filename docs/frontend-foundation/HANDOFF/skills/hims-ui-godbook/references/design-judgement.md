# Design judgement: how to think, not what to copy

The owner reviews screens by asking questions, not by checking rules. Their examples (OT Reservation Desk, OT Live
Board, OT Clearance, ER Boarding, Registration, Import / Export, New dossier, 21-Nov-2026) are illustrations of the
questions below. Apply the questions to every screen, drawer and form, including ones nobody has named. When a rule
elsewhere in the godbook and these questions disagree, the question wins only if you can say in one sentence why the
user is better off; then record the choice for the owner.

## 1. Start from the job, not the live layout
- Who opens this screen, how often, in what hurry (front desk at peak hour, nurse at the bedside, OT coordinator at
  7 AM, charge nurse on a wall board)? What do they do in the first five seconds?
- Is what we show the right thing for that job? What does the user need that is missing (a count, a wait time, a
  search, a filter the data already supports)? What is on screen that nobody acts on?
- Live parity means every capability stays reachable, not that every element keeps its weight or its place.

## 2. Space is a budget; data gets it first
- Rank everything on the screen by how often it is used. Data the user reads all day gets the width; actions used
  occasionally go into a kebab; rarely used controls go behind a button.
- A row of controls that holds one control is wasted: move the control to a place that already exists (Refresh into
  the hero banner as a secondary action) and remove the row.
- Summary tiles earn their place only if they change a decision. Fewer, shorter tiles in balanced rows; a tile that
  filters the list is a tab with a count.
- Rows as tall as their content needs and no taller. Columns merged when they describe one thing (room + slot,
  surgeon under procedure). Nothing important under a sticky column at 1440.

## 3. One clear next step
- Every row, card and drawer has one primary action, visibly primary. Everything else is secondary or in a menu.
  Three equal buttons in a row means nobody decided what matters.
- Disabled actions say why. Destructive actions are last, red, and confirmed.

## 4. Container follows the task
- A side task (transfer a boarded patient, record a session, raise a request, register a walk-in) opens in a drawer
  over the list, so the user keeps their place. A page is for a workspace the user lives in.
- The size of the container follows the content: three fields are a compact drawer or a dialog, not a full-height
  empty sheet. A long form is sectioned with sticky actions.
- The same task opens the same component everywhere it appears (page in one module, drawer in another, same code).

## 5. Pick controls by the shape of the choice
- One of two to five: segmented control or radio cards. One of many: select with search. Many of: checkbox group or
  chips. A yes / no: switch or single checkbox. Dates: one date control with its arrows inside, presets inside the
  picker. Never checkboxes behaving as radios, never four loose buttons around one date.
- Group fields by how the user thinks (identity, contact, clinical, billing), most used first, optional collapsed.
  Defaults are the common case. Enter moves forward, Ctrl / Cmd + S or Enter submits, Esc closes.

- Filters scale with their count: one filter sits inline on the toolbar; a Filters button with a panel appears
  only for two or more. Choose multi-select where several values are a natural question ("which registration
  types?"), single-select where only one makes sense.

- A date filter's default answers "what does this user look at first?": a work queue opens on Today, a registry or
  history opens on everything with the date filter empty. The field reads in words: Today, Yesterday, one date,
  "21 to 23 Nov'26".

- Checkbox or Yes / No? A checkbox is an optional flag where unticked simply means no (Isolation
  required, High risk). A Yes / No switch is a question to answer on purpose (MLC case, COVID verified):
  it starts with neither side selected, a visible divider between the two, and "Choose one" under it
  until answered; an unanswered switch saves what "no" saved before. Default an answer only where live
  deliberately did and it is safe.

## 6. Hierarchy and rhythm
- One header per layer: hero banner (title, page actions), then tabs on their own row, then the toolbar row, then
  the content card overlapping the banner. Nothing shares a line with the tabs.
- Calm by default, colour only for meaning. Tones say "needs attention" or "done", not decoration. Icons bold where
  they mark a card, linear inside text.
- Server text is cleaned on screen (no dashes as punctuation, no raw codes): users read words, not enums.

## 7. Navigation is part of the design
- Back returns to where the user came from, with the tab, filters, search, page and scroll they left. Never to a
  hard-coded list.
- Lists remember their state across a sub-flow (`usePersistedListState`); page hand-offs register a return target
  (`useReturnTo`); typed input is never lost silently (`useFormGuard`, `NavigationGuard`); a pristine form never
  asks to discard.
- Scroll has one owner per region and actually scrolls; sticky parts stay visible while the content moves. Decide
  per page what is fixed (banner, tabs, toolbar, table header, pager, patient strip, form actions) and what moves
  (table rows, form body); a table page never scrolls as a whole.

## 8. Prove it with real states
- Look at the screen empty, with one row, with a hundred rows, with long names, with a failed read, at 1440, 1366
  and iPad landscape. Use fixtures when UAT has no data. A design that only works with three tidy rows is not done.

## 9. Reuse before you build
- Before creating a component, look for it: Admission first (approved), then the kit, then other modules. Import,
  never copy. If two modules solve the same job differently, converge on the better one and say so.
- Admission and Transaction Log are frozen: reuse them, never change them. Kit changes for other modules are opt-in.
