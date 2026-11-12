# Build your CRM: the first liquid slice

11 Nov 2026. Mothi: "yes, build improve raya based on suraj's conversation", then "to make it liquid saas".

List this comes from: `suraj-notes-build-list-2026-11-11.md`. This build covers B2, B3, B5, B9 and D1 from that list, each in a first, rule-based form.

Prototype. Demo data in the browser. No live model. Nothing is committed.

## 1. What it is

A Raya chat. It uses the same parts as every other chat in the app: the thread, your bubbles, Raya's answers, the work steps, the suggestions above the box, and 1 approval card. No side panel, no form, no step pills.

How it got here, all Mothi, 11 Nov 2026:
- "make it clean & purposeful progressing onboarding", after first.new.
- "too cliche saas onboarding not like chatgpt, and u put ask raya in bottom", on seeing the old 4-step screen.
- "improve ux 100 times like airbnb, claude code level, for each step".
- "think conversational first", and "show followup nudges like this and wisely utilize the steps for truly agentic ui", with Attio's chat as the picture.

| Step | What you see |
|---|---|
| Start | 1 line, 1 box, 3 example chips. The box has no attach menu and no mode menu |
| Raya's plan | 4 steps under your first message: read, ask, draft, build. The one it is on is marked, the ones behind are ticked |
| What Raya took | 1 line per thing it read: the words it came from, and what it adds. Each has Change, which opens the other answers in place |
| A question | A card in the thread. Each option says what picking it does. Tap, or press its letter, then Enter. Or type in the box |
| Your answer | Joins the thread as your message. Raya replies with what that answer adds |
| A reply Raya cannot read | "I did not catch that." The question stays |
| The setup | A list in the thread, 1 line per change. Untick what you do not want, and the card recounts. Then 1 card: Build it, Not now |
| Building | The plan's last step runs. Each thing ticks as it is made, with a count and a bar |
| After | Each line says Added and links to what was made. Nudges above the box: open the list, open the job, bring my data, go to Home |
| Your data | Tap "Bring my data", then paste the rows into the same box. Their changes join the same list and card |

Where it lives:
- **A new workspace's Home.** It is Home until built or skipped. Someone who typed an ask on the landing page gets that ask first.
- `#/build`, from Settings > Data model.
- `#/setup`. The 4-step wizard is removed. Its links open this chat.

The bottom "Ask Raya" box is hidden on these screens.

## 1a. Generative UI

Mothi, 11 Nov 2026: "use this for more generative agentic ui to show interactive experience instead of plain text", with CopilotKit's generative-ui repo and its A2UI page.

What those 2 pages say, read that day. The repo is a guide with examples, not a library. It names 3 kinds: the app's own components picked by the agent, a UI the agent describes as data and the app draws, and a UI the agent ships whole. A2UI is the second kind: a declarative spec from Google, in JSON Lines, built for streaming. The A2UI page shows the backend switch and no message format.

What Raya does now. Every reply of Raya's in this chat is a surface: data that names components from a catalog and the action each control sends back.

| Part | File | Job |
|---|---|---|
| The agent's replies, as data | `src/blueprint/surfaces.js` | Pure. Plan, what it read, a question, the proposal. A model would return these same shapes |
| The renderer and catalog | `src/genui/Surface.jsx` | Draws a surface with Raya's parts. 7 types: Column, Text, Steps, Facts, Choice, Checklist, Approval |
| The actions | `src/pages/Build.jsx` `act` | 9 named actions. A surface can ask for nothing else |

Why this kind. The agent cannot draw off-brand or offer something the app does not do, because it only picks from the catalog. And the 1 consent card stays the only way anything is written.

What is not done:
- **CopilotKit is not installed.** Its renderer needs a runtime route and a model. The prototype has neither, so the package would draw nothing. Adding it is Mothi's call: it means a backend and a model key.
- **Not checked against the A2UI spec.** The shape follows the idea: a surface, components by id, a root, named actions. The page I read does not give the format, so I did not copy one.
- **No streaming.** A surface arrives whole.
- **The agent is rules.** The surfaces are generated from your answers, not by a model.

2 design system parts gained an option: `Composer` has `plain` (no attach menu, no mode menu), and `Choices` has `multi` (several answers, sent together).

## 1b. The 3 seats

Added 11 Nov 2026, Mothi: "create a demo onboarding flow to see this as user/admin/account manager, sdr". The start has a switch: See it as Admin, Account manager, SDR. It is a demo switch. It does not read the signed-in person's role.

| Seat | Opening line | Questions | What Build it adds | What it only shows |
|---|---|---|---|---|
| Admin | Say how your business runs. Raya builds your CRM | 4: how customers find you, how they pay, who sells, what slips | Lists, fields, follow-up jobs, a sheet's rows | Pages Raya already has |
| Account manager | Say which customers you look after. Raya watches them with you | 2: how they pay, what to catch early | Follow-up jobs: renewal reminders, failed payment chase, usage change | Your customers, Review. A list or field it would need: "Needs an admin" |
| SDR | Say where your leads come from. Raya keeps every follow-up going | 2: where leads come from, what to chase | Follow-up jobs: every new lead, people met at events, trials ending, deals going quiet | Your leads, Review. A list or field it would need: "Needs an admin" |

Rule: only an admin changes what the team shares. For the other 2 seats the card names what needs an admin and does not add it. No request is sent to the admin yet.

"User" in the ask is read as the person in each seat. There is no 4th, generic seat.

## 2. What Raya writes

Raya writes the setup. It does not write screens or code. The screens already draw from the setup.

| Change | Where it lands | What you see after |
|---|---|---|
| A new list (Subscriptions, Trials, Usage accounts, or a list from a sheet) | Data model, as a custom object | In the sidebar. Opens as the same grid, board and form as Companies |
| A new field on deals, people or companies | Data model | A column, a filter, a board group, a form input |
| Renewals in the sidebar | Data model | The seeded Renewals list shows in the sidebar |
| A follow-up job | Automations, as a draft | Listed in Automations. It runs only after a dry run and Publish |
| Rows from a sheet | Records | In People, Companies, or the new list |

The follow-up job has the shape Suraj described: write, wait 3 days, write again, wait, then a call task for a person. Every email waits for approval.

## 3. The 4 questions

| Question | Answers | What each adds |
|---|---|---|
| How do customers find you? | They come to us, we reach out, events, a free trial | A free trial adds Trials. The other 3 are already in Raya, and the row says so |
| How do they pay? | Subscription, by usage, one time | Subscriptions with Plan and Seats on deals. Or Usage accounts. Or Project type and Start date on deals |
| Who sells? | Founders, a small team, a sales team | A pointer to Team or to Lead routing. Founders: nothing |
| What slips through? | Trials, failed payments, renewals, leads, deals going quiet | 1 follow-up job each, plus the list the job needs |

## 4. How it is built

| Part | File | Job |
|---|---|---|
| Questions, and reading a description | `src/blueprint/questions.js` | Pure. Returns what was heard, the phrase, and what is still open |
| The proposal | `src/blueprint/generate.js` | Pure. Answers in, items out. Each item is 1 command as plain data |
| Sheet reading | `src/blueprint/ingest.js` | Pure. Headers pick the list. Values pick each column's type |
| Apply and undo | `src/blueprintApply.js` | The only writer. Knows the 3 stores: data model, automations, records |
| The page | `src/pages/Build.jsx` | Draws it with the chat's parts: thread, bubble, answer, work steps, nudges, Composer, ApprovalCard. No new CSS |

`src/blueprint` imports nothing outside itself. A model can replace the 3 rule files and return the same items. The page, the apply layer and Undo do not change.

Shared, not copied: `fieldsOf`, `putFields`, `builtIn` and `logLine` moved from the settings page into `data/crmSettings.js`, so Settings and Build use 1 copy. Every change Build makes is a line in the data model's change log.

## 5. Where it is strict

| Case | What happens |
|---|---|
| The description answers nothing | No proposal. All 4 questions are asked, 1 at a time |
| A plan name, a price, a stage | Never made up. Plan is a text field, not a list of invented plans |
| A sheet column's type | Read from its values. Every value must fit. Else it is text |
| Which list a sheet belongs to | Decided by a header, and the row names the header |
| A sheet of deals | The import is blocked: "A deal needs a stage, and Raya will not pick one." |
| Something Raya already has | Shown as "Already there". Not added twice |
| Rows before their list exists | Blocked: "Add the list first, then import its rows." |

## 6. Evidence

`BASE=http://localhost:5175/ node tests/build.test.mjs`, 11 Nov 2026: 45 of 45 passed, 0 console errors.

| Area | Checks |
|---|---|
| Headless: reading, the proposal, honesty rules, sheets, the 3 seats | 14 |
| The chat: start, what Raya took, its plan steps, the question card, no nudges during a question, a fact changed in place, a reply it cannot read, a letter key, the answer, the proposal, unticking a change, building step by step, built, the next-move nudges, data pasted in the box | 17 |
| What was made: the list, the job, Not now, Undo | 4 |
| The other 2 seats in the app | 5 |
| On a new workspace's Home, Skip for now, and the old wizard's link | 5 |

Same day: `data-model` 30 of 30, `revops` 46 of 46, `reasoning` 31 of 31, `code-hygiene` 7 of 7. Screens viewed as images: the start, a question step, the ready card and the built state. Imported rows were seen in People.

## 6b. Design system alignment

Mothi, 11 Nov 2026: "test for design system alignment with padding etc".

`BASE=http://localhost:5175/ node tests/build-system.test.mjs`, 11 Nov 2026: 14 of 14 passed, 0 console errors.

It walks 11 states of the onboarding at 1440 and at 375, 22 in all: the start, a question with 1 answer, a question with several, the setup and its card, 1 change unticked, building, built, a sheet read, put off, the SDR start, and the SDR state that needs an admin. The thresholds are the ones in `tests/system.test.mjs`.

| Rule | What is measured | Result |
|---|---|---|
| Spacing | Every padding, margin and gap is a multiple of 4 | Pass |
| Type | Every text on the scale: 12/16, 14/20, 16/24, 20/28 | Pass |
| Icons | 16, 20 or 24px | Pass |
| Controls | 32px tall or more, 12px radius | Pass |
| Contrast | Every text 3:1 or more | Pass |
| Lines | At most 3 divider lines | Pass |
| No inline styles | No element carries its own style | Pass |
| Rhythm | The thread's blocks are spaced by the column's gap and nothing else | Pass |
| Alignment | 1 left edge for Raya, 1 right edge for you, the box and nudges inside the column | Pass |
| Fit | Nothing wider than the screen | Pass |
| Targets | Every control 32px or more, every text link a 38px tap area | Pass, after 2 fixes |
| Focus | Tab shows a ring on every stop | Pass |
| Can it fail | 6 faults put in on purpose, each caught by its rule | Pass |

What the suite found, and what was done:
- **The setup's tick boxes were 16px.** The control rule lets a checkbox by, so the first run passed. Measured on a phone they were the smallest target on the page. They are now the design system's 40px option rows, the same as a question's, and a Targets rule was added.
- **Icons read as 9 to 13px.** The step Raya is on pulses its icon. The test now reads the laid-out size. No product change.

- **Text links were 20px tall.** Mothi: "Yes, enlarge them". A text link in a chat thread now has a 44px tap area, with no layout shift: padding and an equal negative margin. 1 rule in `src/styles.css`, on the thread, so it also covers the agent chats. The Targets rule now asks 38px of every text link. "Skip for now" on the start became a button.

Still 32px, Raya's own standard for controls: the mic and back icon buttons.

Where 2 text links sit on lines 28px apart, their 44px areas overlap by 16px. The lower one wins the overlap.

Same day, after this change: `build` 45 of 45, `code-hygiene` 7 of 7, `tokens` 5 of 5, `component-reuse` 7 of 7, `agents-happy` 37 of 37, `flows` 61 of 61.

## 7. Honesty ledger

| Built | Not built |
|---|---|
| A description read by patterns | A model. A sentence outside the patterns is not understood, and the 4 questions catch it |
| 4 fixed questions | Questions that follow from the business. No web research on a domain |
| 3 lists, 5 deal fields, 5 follow-up jobs to choose from | Anything outside that set. A model would write new ones |
| Lists and fields on existing screens | Deal stages. They are fixed in the prototype, so no pipeline is proposed |
| Jobs as drafts | A job that runs. The chase on a failed payment needs a real payment event |
| A pasted sheet | A file upload, a CRM export, a mailbox. Deal rows |
| Undo of the whole build | Undo puts the data model back as it was when the build began, so a field you added by hand after the build goes too. Team setup is a pointer, so it is not part of Undo |
| First on a new workspace's Home | Connecting mail and calendar inside the chat. That is still Home's own step, after the chat |
| Typed replies read by patterns and option words | A model reading free text. "Mostly referrals" is not understood |
| The wizard removed | Its capture step (what Raya reads from mail) now lives only in Settings > Mail and calendar |
| A seat switch for the demo | The seat taken from the person's real role. A request to the admin for what a seat cannot add. A seat for an account executive or a manager |

Removed with the wizard: `src/pages/Setup.jsx`, its styles, and 6 helpers in `src/setup.js`. They are in git history at commit 3275b03.

Open question for Mothi:
- Which 1 job leads the pitch for a SaaS buyer: trials, failed payments or renewals?
