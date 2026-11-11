# Raya against DreamTeam: system design and product design

11 Nov 2026. Mothi: "firstly think from system design architecture, product design pov".

This doc comes first. The row-by-row match is in `dreamteam-compare-2026-11-11.md`.

Evidence. DreamTeam: 5 marketing screenshots and 1 video of 31.2 seconds, read as 625 frames. Raya: the code in `src`. DreamTeam's internals are not public to me. Every line about how their system works is **inferred from what the screens must need**, and is marked so.

## 1. The 1-line read

DreamTeam is built narrative-first: agents write sentences, and the screens are lists of those sentences. Raya is built governance-first: rules read records, and the screens show the proof. Each has what the other lacks. The gap is in 3 system primitives, not in screens.

## 2. System design

### 2.1 What their screens need underneath (inferred)

| Screen | What it must have underneath |
|---|---|
| My Day, 1 list of 15 items of mixed type | 1 work item object for every kind of work: type, title, reason, priority, assignee, creator, due, linked records |
| "Created by: Sally, 19h ago" on each item | Every item is written by an agent run and keeps its author and time |
| Agent cards with linked counts ("50 leads", "26 high-impact") | Each agent run stores typed outputs that can be counted and filtered |
| Sally's Analysis beside a draft, the same card on a lead | 1 stored insight object per record: summary, priority, sentiment, points, related records. 1 side panel draws it for any record type |
| Raj's page: a paragraph, 3 watch items, 3 actions, 3 groups | A scheduled job that writes a structured report: sections, each with a count, an amount and prose |
| Alex: sentence to New Member card to Confirm | A command registry. Each command has a schema, a preview card, an edit form from the same schema, an executor, and follow-up suggestions |
| Settings: pipelines, lifecycle stages, teams, routing, quota | DreamTeam is the system of record. It is its own CRM |

### 2.2 How Raya is built today

| Layer | Raya | File |
|---|---|---|
| System of record | Sits over Salesforce. Writes go through a gate: connection, write-back, object, field, pause | `src/admin.js` `gate` |
| Work waiting on a person | 6 separate queues: email drafts, CRM updates from email and meetings, field suggestions, the Team queue, stage approvals, tasks | `src/store.jsx`, `src/crm.js`, `src/approvals.js` |
| Agent output | Runs with counts per agent. Automation runs keep a decision record | `src/record.js` |
| Why a thing is suggested | Stored per item: source, quote, confidence level. Derived at read time for Home and Review | `src/jobs.js`, `src/context.js` |
| Reports | Recipes: pure functions over state, versioned, with a saved input and Replay | `src/artifacts.js` |
| Commands | Typed store actions. Each write is checked for role where it runs, logged, and can be undone | `src/admin.js`, `src/crm.js` |
| Access | Roles, record privacy, org chart | `src/access.js` |

### 2.3 The 3 primitives Raya is missing

**A. 1 work item.** Raya has 6 queues and no shared shape. Proof from today: Home's chip said 13 and Review said 6, because they count different queues. I joined them by hand in `waitingByTeammate`. DreamTeam's single list is only possible with 1 shape.

Design: a derived index, not a new store. 1 selector reads the 6 queues and returns `{ id, kind, subject, by, for, priority, why, due, open }`. Home, the bell, Review and the brief all read it. Counts then agree by construction. The queues stay the source of truth, so approval logic does not move.

**B. 1 insight record.** Today a reason is either stored on its item (a quote on a CRM update) or worked out on read (`context.js`). Neither can hold a sentence a model wrote. DreamTeam's analysis card is exactly that.

Design: `{ subject, claims: [{ text, evidence }], level, by, specVersion, input, at }`, written through `capture` and `hashOf` in `record.js`. Each claim points at the email, meeting or field behind it. A claim with no evidence is not shown. This keeps Raya's rule and still allows prose. Until a live model exists, the derived lines from today fill the same slot.

**C. 1 command registry for chat.** Raya's writes are already typed, gated, logged and undoable. What is missing is the front half: a sentence to a typed command, a preview card from the command's schema, and next-step suggestions after it runs. The CRM side has this shape already (suggest, approval card, approve, history, undo). Admin does not.

Design: `{ name, schema, preview, run, next }` per command. The approval card draws the preview. `gate` and the role check stay where they are. Teams, territories and quotas are not modelled in Raya, so "add a member to a team with a quota" has nothing to write to yet.

### 2.4 Where Raya's design is ahead

| Property | Raya | DreamTeam's screens |
|---|---|---|
| Same input, same output | Recipes and automation runs replay | Not shown |
| Every suggestion names its source | Quote, sender, time | Not shown |
| Doubt is stated | Level with a reason. Low goes to a person | 1 "High" chip, an "85% ICP match" |
| Who asked, who approved | Stored and shown | "Created by" only |
| Writes can be stopped | Kill switch, per-field rules | Not shown |

"Not shown" is about the screens. It is not a claim about their product.

### 2.5 The trade

Their design needs a model in the loop for every sentence, so cost and drift scale with items. A wrong sentence looks as sure as a right one. Raya's design costs nothing per row and cannot be wrong about a record, but it can only say what a rule can say: "At risk. Sponsor has gone quiet." It cannot say "Brian wants to see ticketing in action".

The right end state is theirs on the surface and Raya's underneath: written sentences, each one a claim with evidence, stored as a versioned record.

## 3. Product design

| Lens | DreamTeam | Raya | Read |
|---|---|---|---|
| Organising unit | The agent. "Your team surfaced", a photo and name on every item | The object. Meetings, Tasks, Deals | Raya has 12 teammates with faces, but Home does not speak through them |
| Voice | First person. "I researched 50 leads for you" | Third person facts. "3 first emails to Aisha Rahman" | Raya's teammates already have first-person sample lines in `teammates.js`. Home does not use them |
| Daily page | 1 ranked list, mixed types | 3 lists by type | 1 list needs primitive A |
| Row anatomy | 3 lines: type tag, title, priority / reason / assignee, date, creator | 2 lines: title, priority, date / reason | Close. Creator and assignee are missing |
| Disclosure | Card, then a linked count, then a filtered list, then the record with analysis | Row, then Review, unfiltered | Raya's counts are not links to a filtered view |
| Reused pattern | 1 agent card on every record: says, priority, points, 1 action | 1 approval card on every approval: what, why, approve, not now | Raya's pattern is as consistent. It is about deciding, theirs is about understanding |
| After an action | "Member created", then 3 next steps | A toast with Undo. The card folds | Raya stops. It does not chain to the next step |
| Record page | Details and Chat tabs, same on every type | Sections per type, side chat | Comparable |
| Settings | 7 cards plus a chat that does the job | Pages | Raya has no settings chat |
| Numbers | Percent fit, open counts, ARR per group | Levels, never a percent. Amounts from the CRM | Raya's rule is stricter by choice |
| Navigation | 7 icons, no labels | 10 labelled items | Different bets. Not a gap |

3 product design moves follow, in order of cost:

1. **Speak as the teammate.** Home's rows become "I drafted 3 first emails. 1 approval sends them." Same data, the teammate's voice. Small.
2. **Make counts links.** Each number opens Review filtered to that teammate. Small.
3. **Chain the next step.** After Approve, the card offers the next thing on the same deal. Medium, and it needs primitive A.

## 4. Order of work

| # | Work | Why this order |
|---|---|---|
| 1 | Work item index (A) | Fixes count drift now. Unlocks 1 ranked list, linked counts and next-step chaining |
| 2 | Home as 1 ranked list in the teammate's voice | Uses A. This is the visible match to My Day |
| 3 | Insight record (B), filled by rules first | Gives the analysis card a home before a model exists |
| 4 | Pipeline review in prose | A recipe plus B. The data and Replay exist |
| 5 | Lead page summary | B plus the fit data from outbound runs |
| 6 | Command registry (C) and settings chat | Largest. Needs teams, territories and quotas modelled first |

Not built: any of A, B or C. Today's build is the derived version of B for Home and Review (`src/context.js`).
