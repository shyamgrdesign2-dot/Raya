# Raya against what Suraj described: the match today

11 Nov 2026. Mothi: "now re-read suraj's conversation and see how raya is matching the expectation, like just by signing up with business email fetch the company domain and understand the business with web research agent and show the summary in onboarding, and ask for suggestion, and progress with specific flows as per business requirements".

Source: the call with Suraj Sharma, 11 Nov 2026, 18:28 IST. Computer transcript, may hold errors. Raya: the code and tests as of this evening.

Prototype. Demo data in the browser. No backend, no model. Nothing is committed.

Earlier docs: the build list is `suraj-notes-build-list-2026-11-11.md`. The onboarding itself is `build-your-crm-2026-11-11.md`.

## 1. The onboarding now, start to end

| # | Step | What happens | Real or stand-in |
|---|---|---|---|
| 1 | Sign up | The sign-up email gives the company's domain. A personal address gives none | Real |
| 2 | Research | Raya shows what a research agent found on the company's pages, each fact with its page | Stand-in. 1 sample result for the demo's own domain. The prototype cannot open a website, and the screen says so |
| 3 | Check | 1 card: "Is this your business?" Yes, or Not quite | Real |
| 4 | What Raya took | Each thing it works from, the words and the page it came from, what it adds, and Change | Real, read by patterns |
| 5 | Ask | Only what the pages did not answer. With the sample, 1 question of 4 is left | Real |
| 6 | Suggest | The question opens with ticks for this kind of business. A subscription with a free trial ticks 3 of 5 | Real, by rule |
| 7 | Propose | The setup as a list to untick from, then 1 card: Build it | Real |
| 8 | Build | Lists, fields and follow-up jobs are made 1 by 1. Undo takes it all back | Real, in the browser |
| 9 | Next | Nudges: open what was made, bring my data, go to Home | Real |

It is on a new workspace's Home. With no company site to read, it starts with 1 line and 1 prompt box.

## 2. Point by point

Status words. **Match**: Raya does it, and a test covers it. **Partial**: some of it. **Stand-in**: the shape is there, the real thing is not. **Not built**.

| # | What Suraj said | Raya today | Status |
|---|---|---|---|
| 1 | "can it ingest all the data, understand ... the workflow and then customize this entire UI" | Reads the company's pages (sample), asks, then builds lists, fields and jobs. Reads a pasted sheet. It does not rebuild screens | Partial |
| 2 | Mothi on the call: onboarding is "just a prompt box", a "web research agent" reads the business, then questions | The flow is exactly this. The research agent is a sample | Stand-in |
| 3 | "ask me questions like okay what is this workflow, is this how you do or is there some changes" | The check card, Change on every fact, and only the unanswered questions | Match |
| 4 | "it builds those components for you" | Subscriptions, Trials, Usage accounts, 5 deal fields, 7 follow-up jobs to draw from | Partial. A fixed set, not written per business |
| 5 | Level 2 against "liquid": "it builds the entire thing for you in one go" | 1 Build it makes the whole setup. Home, the sidebar's fixed items and the 40 other page files do not change | Partial. This is still level 2 |
| 6 | The beer distributor: an unpaid invoice is chased "two times, three times, make a call" | "Chase a failed payment": email, wait 3 days, email, wait 3 days, call task | Partial. It is a draft. Nothing triggers it, because there is no payment event |
| 7 | "people want the agent to automatically follow based on whatever the customer context is" | Every email a job writes waits for approval. That is Raya's rule, and it differs from what he described | Partial, by choice |
| 8 | "activation, retention, conversion ... if you solve any one of these three problems, they'll be happy to pay" | Each thing Raya can chase is tagged with 1 of the 3, on the question card | Match |
| 9 | "think of a command center ... very customized to what this user does" | The onboarding is a chat with cards. Home after it is the same Home for everyone | Partial |
| 10 | "he does not need to know it's a tool call" | No model or tool words on screen. Facts say which page they came from | Match |
| 11 | "this should be custom built for what the use case is", on Events and Companies | New lists appear in the sidebar. Deals, Events, Companies stay for every business | Not built |
| 12 | "you build your entire tool with us for free. What you pay for is ... the CRM components" | No price in the onboarding. Billing is the older credits demo | Not built |
| 13 | "we have a dialer, CRM, all of those things built in" | Calls, sending and booking are simulated. `goschedule` is not read | Not built |
| 14 | "you describe it to us. FD will build it for you" | The chat does a narrow version of this for 4 questions | Partial |
| 15 | 2 buyers: agencies and small local businesses | Raya's buyer is SaaS and AI-native companies, Mothi's call. 3 seats: admin, account manager, SDR | Different on purpose |

Count: 3 match, 7 partial, 1 stand-in, 3 not built, 1 different on purpose.

## 3. The 3 things that keep it from "liquid"

1. **The research is a sample.** Row 2. A real one needs a backend that can fetch pages and a model to read them. Until then every domain but the demo's gets the plain prompt box.
2. **The set is fixed.** Row 4. Raya picks from 3 lists, 5 fields and 7 jobs. A business that fits none of them gets nothing built. A model would write new ones through the same commands.
3. **The product around it does not move.** Rows 5, 9 and 11. After the build, Home and the sidebar are the same for a usage-based API company and a per-seat tool.

## 4. Evidence, 11 Nov 2026

| Suite | Result | Covers |
|---|---|---|
| `tests/build.test.mjs` | 53 of 53 | Research, the check, what Raya took with its page, suggestions, the 3 problems, the build, seats, Home |
| `tests/build-system.test.mjs` | 14 of 14 | 24 states at 2 widths against the design system, the research step included |
| `tests/flows.test.mjs` | 61 of 61 | 1 check reworded: a landing prompt is still filled once, now checked in whatever box Home shows |
| `tests/get-started.test.mjs` | 33 of 33 | |
| `tests/code-hygiene.test.mjs` | 7 of 7 | |

Not run on this build: system, a11y, controls, and the full regression. `controls` reported 5 console errors on an earlier build today. I reran it and it did not finish, so the cause is not known.

## 5. A wrong read, caught while building

The first sample said "Pipeline software for B2B sales teams". Raya read "sales teams" as who sells. It describes the customer. I changed the sample line, and a test now holds that case. The reader is still patterns, so the same kind of mistake can happen on other words. This is the strongest reason for a model, and for the check card staying in the flow.

## 6. Open for Mothi

- Which comes first: a real research agent (a backend and a model), or a wider set of lists and jobs?
- Should a job that needs a list be unticked when its list is unticked? Today it is still built.
