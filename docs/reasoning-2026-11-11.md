# Reasoning in Raya, and the 5 reference screens

11 Nov 2026. Mothi: "cover fully", then "be super strong in reasoning".

Before this build: `dreamteam-compare-2026-11-11.md` (2 of 5 screens covered in part). Design view: `dreamteam-architecture-2026-11-11.md`.

Prototype. Demo data in the browser. No live model.

## The rule

The reference product shows a written analysis beside each record. Raya's rule is that nothing is guessed. So a read in Raya is a chain a person can check, not a paragraph.

| Layer | What it is | Rule |
|---|---|---|
| Facts | What a record says | Each names its record and date: an email, a meeting, a CRM field, a task |
| Steps | What follows from the facts | Each names its rule in plain words and the facts it used. No fact, no step |
| Next | The 1 thing to do | With the reason and the amount it protects |
| Level | High, Medium, Low | High: a person said it. Medium: inferred. Low: nothing backs it. The reason is shown |
| Points | A checklist | What the buyer asked and whether the draft answers it |

1 shape, 4 builders, 1 card. `src/reason.js`: `dealInsight`, `draftInsight`, `personInsight`, `pipelineInsight`. `src/components/Reasoning.jsx` draws all 4. "How Raya got here" opens every step and every fact. It is the whole argument, not a summary.

## What was built

| Reference screen | Raya now | Where |
|---|---|---|
| My Day | From your team: 1 row per teammate and 1 for record changes, first person, with a count. Prioritized for you: meetings and tasks as 1 ranked list, each with a type, a reason, a priority, who it is on, when, and who put it there | `src/pages/Today.jsx`, `src/context.js` `workItems` |
| Email with analysis | Why this email: who wrote last, what they asked, which asks the draft answers, whether it will send, and the next step. Show messages opens the email it replies to | `src/components/DraftWhy.jsx` |
| Lead page | Summary: every fact held, 1 row each, with its source. Raya recommends: the read, points to address, Compose email | `src/components/PersonRead.jsx` |
| Revops page | `#/pipeline-review`: 1 paragraph, the on-track call, 3 things to watch, 3 actions with what each protects, 3 groups with count and amount | `src/pages/PipelineReview.jsx` |
| Settings by chat | Settings > People: a sentence becomes 1 command, shown as a card before it is saved. Edit details, Confirm, then next steps. Teams, territories and quotas now exist | `src/components/TeamChat.jsx`, `src/adminChat.js` |
| Deal page | The read now opens into its steps and facts | `src/components/DealSignals.jsx` |

Parts used: ListCard, ListRow, SectionLabel, ApprovalCard, Composer, PillPicker, Select, the read chip, the key-value list. No new colour, no new type size, no new CSS file.

## Where the reasoning is strict

| Case | What Raya does | Seen |
|---|---|---|
| A draft that cannot send | Low confidence. Next step is the fix, not Approve | "Fix first: No email on file. Approve sends nothing until this is fixed." |
| A draft with no signal | Says it is the plain template | "Nothing in it is specific to this person." |
| A buyer's email on a deal | Becomes a fact, and lifts the read to High | "Ron Blankfield wrote: Procurement needs 2 more weeks after the security review." |
| CRM date against the buyer's words | 1 step that cites both | "The close date should move to 12 Dec 2026. The CRM is 14 days early." |
| On-track call with no quota | Makes no call | "No on-track call. 0 of 5 deal owners have a quota." |
| A quota for 1 owner of 5 | Still no call. A partial quota would flatter the number | Tested |
| Fit | A word with its reason. Never a percent | "Fit: Current CRO at Acme Corp, hired in February." |
| A sentence with no email or quota | Both stay empty on the card | "Not set. Raya does not guess a quota." |
| A new team named in a sentence | The card warns before Confirm | "Mid-Market is a new team. Confirm creates it." |
| A member tries to change the team | Nothing changes | Tested in the reducer |

The reference fills an email and a $500,000 quota from a sentence that gave neither (video, frames 251 to 300). Raya does not.

Priority rule on Home. Urgent: a meeting on now or within 30 minutes, or a late task on a deal that is at risk or stalled. High: late, or the deal is at risk, stalled or waiting on a stage move. Medium: due today, or the deal has gaps. Low: the rest.

## Evidence

`BASE=http://localhost:5175/ node tests/reasoning.test.mjs`, 11 Nov 2026: 31 of 31 passed.

| Check | Result |
|---|---|
| Every step cites facts that exist and name a source: 7 deal reads, 3 draft reads, 1 person, the pipeline | Pass |
| The same state gives the same read twice | Pass |
| Every read has a level, its reason, and 1 next step | Pass |
| A held draft is Low confidence and its next step is the fix | Pass |
| No quota, or a quota for some owners: no on-track call. All owners: a call | Pass |
| The at-risk amount equals the sum of its deals | Pass |
| "Add Ross Taylor to the US mid-market sales team" gives 1 command; email and quota stay empty | Pass |
| A member cannot change the team. An admin can, and it is logged | Pass |
| Home's email rows per teammate add up to the pending drafts | Pass |
| In the app: Home, Review, a person, the pipeline review, settings chat from sentence to saved | Pass, 11 checks |

Screens were also viewed as images on 11 Nov 2026: Home, a person page, and the settings card in edit mode.

## Honesty ledger: not covered

| Reference shows | Raya | Why |
|---|---|---|
| A sentence on what the buyer wants in this meeting | The deal's stage, amount and read | Needs a model. Then each sentence must be a claim with evidence |
| Points addressed, judged by meaning | Matched by shared words of 5 letters or more | A rule. It can miss a paraphrase and can match by accident |
| The full thread, 4 messages | The last incoming email only | Demo data holds 2 incoming emails |
| Sentiment face | None | No source for it |
| Topic tags on a thread | 3 buckets from triage | Not built |
| Emails opened, links clicked | Emails in, emails sent, meetings | Open tracking is not built |
| Education, certifications | None | Not in the data |
| "Created by: Sally" on every item | "From your CRM" on seeded tasks, "From you" on tasks added here | Seeded tasks hold no creator |
| Set up pipeline, configure routing by chat | 4 commands: add member, create team, set quota, assign territories | The rest is not built |
| A member created by chat can sign in | A team record only. No invite is sent | Invite stays a separate step |
| The chat keeps its history | The thread lives on the page until you leave | Not saved |

Also open:
- The ranked list feeds Home only. The bell and Review still count their own queues.
- A read is worked out when the page draws. It is not stored with a fingerprint and Replay, unlike artifacts.
- The pipeline review is not an artifact, so it has no version or record yet.
- The Urgent rule for a meeting within 30 minutes depends on the clock. It is not covered by a test.
- Resolved 11 Nov 2026: Home's ranked list broke the 3 divider line rule. Mothi: "Yes, exempt it". A ranked list (`<ListCard ranked>`) now counts as a data table in `tests/system.test.mjs`. Only lists whose order is the point carry the flag: Home's Prioritized for you, and Leads to route.
- Settings chat moved to the command registry on 11 Nov 2026. See `revops-build-2026-11-11.md`. The "4 commands only" row above is out of date: it now reads 8 sentence shapes.
