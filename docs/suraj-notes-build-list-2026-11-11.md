# What Raya must build, repackage and redesign

11 Nov 2026. Mothi: "list what raya need to build, repackage, redesign based on suraj's notes".

Sources:
- Call with Suraj Sharma, 11 Nov 2026, 18:28 IST, 21 minutes. Computer transcript, may hold errors.
- HighLevel AI Studio post, gohighlevel.com, 2 Apr 2026.
- Raya code in `src`, read on 11 Nov 2026.

Limits. Suraj's numbers are his, from memory on a call. None is verified. Raya is a prototype: demo data in the browser, no live model in anything listed as built.

## 1. What Suraj said, in 10 lines

| # | Point | His words or number |
|---|---|---|
| 1 | The UI layer is close to dead. People want the tool shaped to them | "can it get customized to me instead of me customizing" |
| 2 | Ingest the data, ask about the workflow, then build the screens | "is this how you do or is there some changes" |
| 3 | A fixed core with some parts built is level 2. People pay for level 3: the whole thing built for them | "liquid SaaS" |
| 4 | Agents must finish the job alone. Unpaid invoice: follow up 2 or 3 times, then call | The beer distributor |
| 5 | A command center. The user never sees "knowledge" or "tool call" | "he does not need to know it's a tool call" |
| 6 | Building is free. People pay for what runs under it | Plans at $97, $297, $497 |
| 7 | 2 buyers: an agency serving small businesses, and 1 small business owner | Salon, gym, distributor |
| 8 | The moat is owned infrastructure: dialer, calendar, CRM, packaged | "Lovable does not have a phone integration" |
| 9 | Buyers want lower cost. An ugly UI is fine if the job gets done | "I don't care about what the UI looks like" |
| 10 | Forward-deployed work sells now. Describe it, someone builds it | His advice to Mothi: consult first |

## 2. Build

New work. Nothing in Raya does this today.

| # | Build | Why (Suraj point) | What exists to build on | Size |
|---|---|---|---|---|
| B1 | A live model behind the prompt box | 1, 2, 3 | `rayaLive.js` reads 1 test calendar and mailbox through a local backend. Nothing else calls a model | Large |
| B2 | Onboarding as 1 prompt box: domain in, web research, questions on the workflow, then a proposed setup | 2 | `setup.js` proposes a pipeline from keywords. Its comment calls it a stand-in | Large |
| B3 | A generator that writes schema, not code: objects, fields, views, routing rules, automations, each as a card to approve | 3 | Objects, fields and views are data (`schema.js`). The team model has 1 command path (`src/revops`) | Large |
| B4 | 1 command registry across the whole CRM, so a model emits commands and a person confirms | 3 | Registry covers teams, territories, quotas, routing only | Medium |
| B5 | Data ingest: a CRM export, a spreadsheet, a mailbox, mapped to the schema with a preview | 2 | `contactImport.js` parses CSV and guesses person fields, for event leads only | Medium |
| B6 | An agent loop that runs to the end: try, wait, try again, escalate, stop | 4 | Sequences have steps. Automations have wait and if/else. I have not checked that a run repeats on no reply | Medium |
| B7 | Real calling, calendar and sending | 8 | Calls, booking and sending are simulated. `goschedule` is Mothi's codebase. I have not read it | Large |
| B8 | An invoice or payment object with a due date and a paid state | 4 | Not in the data model | Small |
| B9 | Project-level rollback: go back to yesterday's setup | AI Studio "Time travel" | Undo per write, versions per automation. No snapshot of the whole setup | Medium |

## 3. Repackage

The capability exists. The offer around it changes.

| # | Repackage | From | To | Why |
|---|---|---|---|---|
| R1 | The pitch | "An AI CRM with 12 teammates" | "Tell Raya how your business runs. It builds your CRM and runs the follow-up" | 1, 3 |
| R2 | The price | Credits per run (`billing.js`, demo numbers) | Setup free. A flat plan for what runs. Suraj says buyers reject usage pricing | 6, 9 |
| R3 | The buyer | A B2B sales team with Salesforce | SaaS and AI-native companies, founder-led or with a small sales team. Many have no Salesforce, so the Salesforce admin pages are for the larger end only | 7 |
| R4 | The governance | An admin feature set: roles, write rules, audit, kill switch | The reason to trust a generated CRM: nothing writes without approval, everything can be undone | 8 |
| R5 | The reasoning | "How Raya got here", a panel | The proof that the agent did the job right. Sell it as the difference from a black-box agent | 4, 5 |
| R6 | The teammates | 12 named agents to hire | 1 job done, named by outcome: "chases unpaid invoices" | 4 |
| R7 | The first sale | Software | A done-for-you setup for 1 customer, built on Raya | 10 |

R3 is a decision, not a task. It changes B2, B5 and B8.

**Decided 11 Nov 2026.** Mothi first picked "Owner-run business", then corrected it the same day: "my TG/ICP are saas/ai-native companies". The second answer stands. Suraj's 2 buyers (agencies, and salons or gyms) are his market, not Raya's.

What follows from it:
- No conflict with the standing plan. Manuel is a GTM lead at a B2B software vendor, so the $999 pilot with the 30 Nov 2026 date is inside this ICP. R7 is that pilot.
- B2 asks about the sales motion: inbound, outbound, events or product-led, who sells, what a deal looks like.
- B5 ingests a CRM export, a spreadsheet, a mailbox and a calendar. The 3 setup paths by CRM type stay.
- B8 changes. For this buyer the paid-state object is a subscription or a trial, not an invoice. The chase is a failed payment, a trial about to end, a renewal. Not chosen.
- Today's teams, territories, quotas and lead routing are for this buyer once it has a sales team. A 3-person company will not open them, so they stay behind the chat.
- What still carries over from Suraj: build to the customer's workflow, the agent finishes the job, setup is free, sell done-for-you first, own the infrastructure.
- What does not carry over without proof: his prices, his retention figures, and "an ugly UI is fine". Those are from small local businesses.

## 4. Redesign

It exists and works. Its shape is wrong for what Suraj described.

| # | Redesign | Today | Change | Why |
|---|---|---|---|---|
| D1 | First run | 5 job cards on Home, 3 setup paths by CRM type | 1 prompt box. The setup appears as cards under it | 2 |
| D2 | Navigation | 10 fixed sidebar items, 41 page files | A sidebar made from the generated setup. Fixed pages stay only where the job is the same for every business: Home, Review, Settings | 1, 3 |
| D3 | Settings | Pages of controls, plus a chat on 4 of them | The chat first on every settings page. The controls stay as the way to check and correct | 1 |
| D4 | Language | Knowledge base, tools, skills, connectors, credits | Outcome words. "What Raya knows", "What Raya can do" | 5 |
| D5 | Home | A sales rep's day: meetings, tasks, deals | The same 2 lists, fed by whatever objects the business has | 1 |
| D6 | Screens that only show data | Companies, Events, Signals, Customers as hand-built hubs | Views over the schema. Suraj: "this should be custom built for what the use case is" | 3 |

Not a redesign: the look. Suraj says buyers do not pay for UI polish. The design system work is done and should stop growing.

## 5. Order

| Step | Do | Depends on |
|---|---|---|
| 1 | Decide R3, the buyer. Done: SaaS and AI-native companies. The Manuel pilot is inside it | Mothi |
| 2 | R7: sell 1 done-for-you setup. Build it by hand on Raya. Write down every question asked and every object made | R3 |
| 3 | B4, then B3 without a model: the questions from step 2 become a scripted onboarding that emits commands | Step 2 |
| 4 | D1, D2: the prompt box and the generated sidebar | Step 3 |
| 5 | B1, B2: put a model behind the same commands | Step 3 |
| 6 | B6, B8: 1 agent loop that finishes 1 job for that buyer | R3 |
| 7 | B7: real calling and calendar | Reading `goschedule` |
| 8 | R1, R2: the pitch and the price, from what the pilot paid for | Step 2 |

Step 2 comes before any build on purpose. It is Suraj's advice, and it produces the questions the generator needs.

## 6. Built so far

11 Nov 2026: `#/build`, a first rule-based form of B2, B3, B5, B9 and D1. See `build-your-crm-2026-11-11.md`. Not started: B1 (a model), B4, B6, B7, B8, all of Repackage, D2 to D6.

## 7. Open, and not checked

- Automations are plain data: a trigger and a list of steps. `defFrom` in `data/automations.js` builds one from that. Sequences are not checked.
- What `goschedule` covers.
- Whether AI Studio builds CRMs. The post names forms, calendars and widgets. The CRM claim is from the call.
- Suraj's figures: 117,000 weekly users, 93% on a custom CRM, 2 to 3% retention on the HighLevel UI. `<TBD: source>`.
- Sizes in section 2 are estimates from reading file headers, not from scoping.
