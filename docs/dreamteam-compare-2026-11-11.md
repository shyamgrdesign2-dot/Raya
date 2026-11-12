# Raya against DreamTeam: agent by agent, feature by feature

11 Nov 2026. Mothi: "compare this too, see how raya matches these capabilities with this detailing for each agent & feature capabilities".

Superseded later on 11 Nov 2026: the rows below are the state before "cover fully". For what is built now, read `reasoning-2026-11-11.md`.

Read `dreamteam-architecture-2026-11-11.md` first. It holds the system design and product design view. This doc is the row-by-row match.

## Sources

| Source | What it is | Read on |
|---|---|---|
| 5 product screenshots from dreamteam.ai | My Day, Settings with Alex, Revops Assistant, email with Sally's Analysis, lead page | 11 Nov 2026 |
| `reasoning-demo` video from dreamteam.ai | 31.2 seconds, 1268 by 720. Read as 625 frames at 20 per second. 51 frames change. 12 distinct screens viewed at full size | 11 Nov 2026 |
| Raya | Code in `src`, and Home and Review as rendered on 11 Nov 2026 | 11 Nov 2026 |

Limits. DreamTeam is judged from marketing screens with sample data, not from a live account. Every number on their screens is theirs and unverified. Raya is a prototype: demo data in the browser, no live model.

Status words. **Built**: in Raya and seen on screen on 11 Nov 2026. **In code**: in Raya, read in the source, not re-opened on screen today. **Partial**: some of it. **Not built**: absent.

## 1. Agents

DreamTeam shows 4 assistants. Raya has 12 teammates (`src/teammates.js`).

### Rachel, Research Assistant

| What DreamTeam shows | Raya | Status |
|---|---|---|
| "I researched 50 leads for you. 26 high-impact" on My Day | Outbound Prospector and List Builder find and qualify leads. Home now has 1 line per teammate with a count | Partial. No "researched N, M high-impact" line |
| Lead page: Executive Summary with a fit score ("85% ICP match") | Outbound run gives each lead a fit word and a reason. Raya shows no percentage, by rule: confidence is a level from evidence | Partial. Fit is on the run's lead table, not on the lead's own page |
| Company size, growth, hiring, current stack, each as 1 line with an icon | Account research card: "a 1 page brief on any company". Signals on drafts carry source and date | In code. Not laid out as a summary block on the lead page |
| Email engagement: "8/10 emails opened, clicked pricing calculator 3 times" | Not tracked | Not built |
| Contact Profile: experience, education, certifications | Name, title, company, location only | Not built |
| Company Intelligence section | Account brief artifact: deals, people, meetings, risks, next steps | Partial. CRM facts only, no outside research |
| "Excellent fit" chip and LinkedIn link on the lead | Fit word in the run. No LinkedIn link | Partial |

### Sally, Sales Assistant

| What DreamTeam shows | Raya | Status |
|---|---|---|
| "6 emails ready to send, 2 outreaches drafted, 7 meetings prepped, 6 deals to review" | Home, "Waiting for you": 1 row per teammate with what it prepared and a count | **Built today**. No "meetings prepped" count |
| Sally's Analysis on a drafted reply: who went quiet, for how long, what the draft offers | Review: each email now has Why, Replies to (the buyer's last email, quoted), Before this, and Deal | **Built today**. Raya's lines are record facts, not a written analysis |
| "Points Addressed" checklist on the draft | Signals used in the email, marked in the body, each with source and date | Partial. No checklist of the buyer's asks |
| Sentiment face and a High chip on the analysis | Confidence level (High, Medium, Low) with its reason on CRM updates. No sentiment | Partial |
| Thread tags: Awaiting Response, Migration Risk, Pricing Negotiated | Inbox triage sorts threads into Needs you, Drafted, FYI, each with a reason | Partial. 3 buckets, no topic tags |
| "Show Messages (4)" above the draft | The last incoming email is quoted on the card. The full thread is not shown | Partial |
| "Sally recommends: Email to Nancy" with Points to address, Compose Email, Dismiss Lead | Deal page: suggested changes with the buyer's quote. Review: drafts wait for approval | Partial. No next-step card on a lead page |
| Meeting rows written as a brief: who wants what, what to prepare | Home: each meeting now shows its deal's stage, amount and Raya's read. The meeting page has the full brief | **Built today**. Raya's line is about the deal, not about what the buyer wants in this meeting |
| "Created by: Sally, 19h ago" on each item | Changes store who asked, who approved, and the run they came from. Tasks do not store their creator | Partial |

### Raj, Revops Assistant

| What DreamTeam shows | Raya | Status |
|---|---|---|
| "Flagged 6 deals at risk ($459k). 7 in your commit pipeline look solid" | Deal risk review and Forecast by confidence artifacts hold both numbers | Partial. Not said as 1 line on Home |
| 1 summary paragraph: pipeline total, at-risk, committed, gaps, actions queued | Dashboards with charts and tables | Not built as a narrative |
| Pipeline Review for a week: "On track", % closed, coverage | Forecast by confidence: Commit, Best case, Pipeline bands | Partial. No on-track verdict, no coverage ratio |
| "3 things to watch" | Risk table: deal, amount, risk, why Raya flagged it, next step | Partial. A table, not a ranked 3 |
| "3 actions this week", each with what it unlocks | Next step per deal in the risk table. Morning brief has priorities | Partial. No "unlocks $X" |
| At-Risk, Committed, Unidentified Gaps groups with deal count and ARR | Risk review (count and amount). Qualification tab shows gaps per deal | Partial. Gaps are per deal, not rolled up |
| "Raj updated Dec 7" | Every artifact keeps a record: recipe, version, time, fingerprints, and Replay | **Built. Raya leads**: the number can be replayed |
| "You can customize how I respond below" | Agent settings: prompt, rules from chat, tools, with versions | In code |

### Alex, Admin Assistant (the video)

The video is 1 flow: add a team member by chat.

| Step in the video | Raya | Status |
|---|---|---|
| A chat panel beside Settings. 4 starter chips: Add member, Create team, Set up pipeline, Configure routing | Settings pages. Ask Raya exists on Home, not for settings | Not built |
| "Add a new member". Alex answers with an example sentence to copy | None | Not built |
| "Add Ross Taylor to the US mid-market sales team" | Invite by link from a dialog | Not built by chat |
| A New Member card: name, email, role, team, annual quota, filled from the sentence | Approval card pattern exists for emails and CRM changes | Not built for settings |
| Cancel, Edit Details, Confirm & Create | Approve, Not now, Edit on every approval card | Same pattern, different subject |
| Edit Details opens a form: role, team, territories (multi-select), quota | No teams, territories or quotas in Raya | Not built |
| "Member created", then 3 next-step chips and 2 links | Toasts with Undo. No next-step chips after an admin action | Not built |

Raya's admin side is deeper where it exists: roles, an approval matrix, a Team queue, an audit log with Asked by and Approved by, Undo, and a kill switch. It is all pages. None of it is driven by chat.

## 2. Features

| Feature | DreamTeam | Raya on 11 Nov 2026 | Status |
|---|---|---|---|
| Daily page | Date, "A few priorities your team surfaced for you", 3 agent cards, 15 prioritised items | Greeting, ask box, Waiting for you, Meetings, Tasks | Built, smaller |
| Reason on every item | 1 written sentence per item | 1 line per task and meeting, from the deal's read | **Built today** |
| Priority chip | Urgent, High | High, Medium, Low, by a stated rule | **Built today**. No Urgent |
| Item types | Meeting, Email Follow-up, mixed in 1 list with a type tag | Meetings and Tasks in 2 lists. Emails sit in Review | Partial |
| Assigned to and Created by | Both on every item | Neither on Home | Not built |
| "Meeting in 30m" tag | Yes | Dot for now, next, done, with the time | Partial |
| Agent summary on the daily page | 3 cards with linked counts | 1 row per teammate with a count | **Built today** |
| Draft with reasoning | Analysis card beside the thread | Why rows inside the approval card | **Built today** |
| Related records beside a draft | Deal and person cards | Deal link with stage, amount and read | **Built today** |
| Lead research page | Executive Summary, Contact Profile, Company Intelligence, Next Steps | Record page with fields and history | Not built |
| Pipeline review as prose | Yes | Dashboards | Not built |
| Settings by chat | Yes | No | Not built |
| Details and Chat tabs on a record | Yes | Side chat on records | In code |
| Source and quote behind a suggestion | Not shown on these screens | On every CRM update and field | **Raya leads** |
| Confidence with its reason | A High chip, no reason shown | Level plus why | **Raya leads** |
| Replay of a number | Not shown | Artifacts and automation runs | **Raya leads** |
| Who approved, and Undo | Not shown | Audit log, history, Undo | **Raya leads** |
| Privacy by role | Not shown | Roles, record privacy, Team queue | **Raya leads** |

"Not shown" means these screens do not show it. It does not mean DreamTeam lacks it.

## 3. What was built today

| Change | Where |
|---|---|
| 1 module that works out "why is this here" from records | `src/context.js` |
| Home: Waiting for you, 1 row per teammate, total matches the Review chip (13) | `src/pages/Today.jsx` |
| Home: each meeting carries its deal's stage, amount and read | `src/pages/Today.jsx` |
| Home: each task carries a priority chip and its reason | `src/pages/Today.jsx` |
| Review: Why, Replies to, Before this, Deal on every email card | `src/components/DraftWhy.jsx` |
| The deal page and Home now share 1 read rule | `src/components/DealSignals.jsx` |

Rule kept: every line is read from a record. Nothing is written by a model. A row with no record behind it is left out. Parts used: ListCard, ListRow, SectionLabel, the read chip, the key-value list. No new colour, no new type size.

Priority rule. High: the task is late, or its deal is at risk, stalled, or waiting on a stage move. Medium: due today, or the deal has gaps. Low: the rest.

Seen on screen, 11 Nov 2026:
- Task "Call Lena about the cancelled review" reads "5 days late. Stalled. No activity in 21 days. The CRM still says Proposal." with a High chip.
- Meeting "Acme security review prep" reads "Negotiation, $420K. At risk. Close date can't survive approvals ahead."
- The email to Aisha Rahman reads "Why: Aisha is Co-founder & CTO at Parallax AI. Step 1 of NY AI Startup CTOs." and "Before this: No earlier email from Raya."

## 4. The gap that remains

DreamTeam writes sentences. Raya reads records. That is the real difference, and it cuts both ways.

- Their lines say what the buyer wants in this meeting. Raya's say where the deal stands. Raya can only close this with a live model, and then each sentence needs its source.
- 4 things are absent in Raya: a lead research page, a pipeline review in prose, settings by chat, and creator and assignee on Home.
- 5 things Raya shows that these screens do not: source and quote, confidence with a reason, replay, approver and Undo, privacy by role.

## 5. Next, in order

1. Pipeline review in prose on the forecast artifact. The data and the record exist. It is a layout job plus 3 ranked risks and 3 next steps.
2. Lead page summary: fit word and reason, signals, and a next-step card. The data exists in the outbound run.
3. Creator on tasks, so Home can say who added each one.
4. Settings by chat. The largest job. It needs teams, territories and quotas first, which Raya does not model.
