# Raya messaging and lifecycle: the single source

Draft, 16 Oct 2026. Every surface copies from this doc: the landing page (`../landing`), the app's onboarding, empty states, teammate replies, emails and decks. If a surface needs a line that is not here, add it here first. Pitch decisions live in [product-principles.md](product-principles.md); this doc turns them into a chain that holds from the first ad to the renewal.

## 1. The chain in 1 line each

**Positioning statement (homepage, founder decisions 17 Oct 2026).**
- What it is: AI teammates that log pipeline follow-ups in your CRM.
- Who it is for: the CRO or Head of Business at a growth-stage B2B company (the buyer); RevOps and the CRM admin run it and approve it (founder, 17 Oct 2026; `icp-india-revenue-leaders.md`).
- Problem: the forecast runs on what reps remembered to log. Follow-ups happen off the record, next steps and close dates go stale, renewal risk surfaces on the renewal call, and no admin trusts a new tool with write access.
- Value: follow-ups logged on the right deal, fields that match what buyers said, every write approved and in the audit log.
- In 1 line: "Hire AI teammates for pipeline, renewals and the CRM." Subhead: "Every call gets a follow-up and a logged next step, so your forecast runs on what buyers actually said."

| Layer | Line |
|---|---|
| Category (optional, never alone) | AI teammates for revenue teams |
| Pitch | Hire AI teammates for pipeline, renewals and the CRM. |
| Promise (what you get) | Teammates do the busywork on your deals, accounts and CRM. You approve what goes out. |
| Proof of trust | Nothing sends or writes without your approval. Your CRM admin sets the rules. |
| First value (onboarding payoff) | Within your first session, a teammate hands you 1 real piece of work on your own data, ready to approve. |
| Habit | Every morning, your teammates have done overnight work waiting for your approval. |
| Expansion | Add a teammate for the next job. Bring your team. Hand the admin the keys. |

**Homepage audience (founder decision, 17 Oct 2026).** First reader: the CRO or Head of Business at a growth-stage B2B company, who buys on the forecast, follow-up consistency and renewals. Second reader: RevOps and the CRM admin, who run it and approve it (the admin controls are why they say yes). CRMs: Salesforce, HubSpot, Zoho CRM, HighLevel, Pipedrive or Attio (the app's CRM connectors), often with Outreach or Salesloft and Gong. Generic CRM words on every page: deal, activity, next step, close date, deal notes, 1 integration user, a sandbox or test workspace, field permissions. No object API names (Opportunity.NextStep) in visible copy. Examples rotate CRMs. Lead job: pipeline follow-ups logged on the right deal, every write approved and audited. Self-serve start: "Start in a sandbox". Founder-led startups get their own page later `<TBD: founders page>`.

## 2. The 3 pillars (they map 1:1 to the pitch)

| Pillar | Pitch words | Teammates (app) | Jobs to lead with | Proof in the product |
|---|---|---|---|---|
| Pipeline | "pipeline" | Sachin (SDR), Tara (Inbound SDR), Naina (Lead Scorer) | Find, qualify and book; Inbound SDR; Revenue Recovery | Outbound run ends in booked meetings after 1 approval |
| Renewals | "renewals" | Isha (Customer Success) | Renewals Manager, Churn Prevention, Expansion | Save plays drafted from usage and champion changes |
| The CRM | "the CRM" | Arjun (RevOps), Gagan (Account Manager) | CRM Admin, Pipeline Manager, Deal Update | CRM updates queued for approval, logged in the audit log |

Every surface uses these 3, in this order. A 4th theme (meetings, research, founder jobs) is supporting, never headline.

## 3. The narrative (for decks, the landing page and sales calls)

1. **The problem.** Revenue work is mostly busywork: researching accounts, chasing follow-ups, keeping the CRM honest, watching renewals. It eats the hours that should go to customers.
2. **The shift.** AI can now do that work, but tools that act on their own scare the people who own the CRM.
3. **Raya.** Hire AI teammates for pipeline, renewals and the CRM. Each is a named teammate with a job. They work while you are away and hand you finished work.
4. **Why trust it.** Nothing leaves Raya without your approval. Your Salesforce admin scopes access, sets who approves what, sees every write and can pause everything with 1 switch.
5. **How it starts.** Connect email and calendar, hire 1 teammate, approve your first piece of work today.
6. **Where it goes.** Add teammates as the work grows; they hand work to each other and learn your accounts.

Segment proof lines: see product-principles.md (YC: first SDR, AE and RevOps teammate; Global 2000: the admin can trust it).

## 4. Onboarding must pay off the promise

| Step | Landing page promise | In the app (screen, line) | Done when |
|---|---|---|---|
| 1. Get in | "Start free" | `#/signin` Start free: "Start free" "Hire AI teammates for pipeline, renewals and the CRM. Your first teammate is ready in minutes." Continue with Google, Slack or Telegram (Slack and Telegram send a link that lasts 10 minutes). No invite needed. `?next=` lands on the route the site linked to. Invite links still join a workspace as a Member. | Account created (`signup_completed`), Starter plan, lands on Ask Raya or `next` |
| 2. First value, 0 connections | "Hand you finished work" | Ask Raya: 4 chips; "Research a company" returns a brief and a draft on public data | First result kept (`first_win` event) |
| 3. Connect | "Connect Gmail, Calendar and your CRM" | Connectors: "Most founders start with email and calendar." | 1 email or calendar connected |
| 4. Hire for a pillar | "Hire AI teammates for pipeline, renewals and the CRM" | Explore, Recommended for you leads with 1 job per pillar | 1 teammate hired |
| 5. Meet the teammate | "Teammates do the busywork" | First meeting: "Hey Ben. Good to meet you." ... "Want me to find a first task? Nothing gets sent, written or changed." | First task suggested or run |
| 6. First approval | "You approve what goes out" | The blue Approve on a draft or CRM update | First approval (draft or update approved) |
| 7. Habit | "Overnight work waiting" | Morning brief row on Home and "Needs your approval" stack | 2nd visit with something approved |

Rule: the Getting started pill's items follow steps 3 to 7 in this order and use these words.

## 5. Lifecycle stages, moments and owners

| Stage | Goal | In-app moment | Message | Metric (from the app's events) |
|---|---|---|---|---|
| Aware | Understand the pitch in 5 seconds | Landing hero (A/B: 3 headlines) | Pitch | Hero CTA click rate per variant |
| Sign up | Get in with no friction | Open self-serve sign-up: Start free (Google, Slack, Telegram), Sign in for returning users, invite links for teams | "Start free." "Nothing to remember, no password." | `signup_started`, `signup_completed` {method, next} |
| Expand (loop) | Bring the team after first value | After the first approval: toast and 1 Home line | "Raya works better with your team. Invite a teammate." | `invite_prompt_shown`, `invite_prompt_clicked` {from} |
| Activate | First value in session 1 | First result kept, first teammate, first approval | "Within your first session…" | `first_win`, time to first value (`ttfs_ms`) |
| Habit | Come back for the queue | Morning brief, Needs your approval | "Your teammates did this overnight." | Return visits after first win (metrics.js) |
| Expand | More teammates, more people | Explore recommendations, Team threads, Invite your team | "Add a teammate for the next job." | Teammates per workspace, invites sent |
| Admin adoption (Global 2000) | Admin says yes | Admin console checklist, sandbox first | "Your admin sets the rules." | Sandbox to production |
| Monetise | Upgrade when value is felt | Low credits line, out of credits, Plans | "Upgrade for higher rate limits." | Upgrades by `from` source |
| Retain | Keep the habit | Weekly value recap, paused-teammate nudges | `<TBD: weekly recap copy>` | `<TBD: retention event>` |
| Win back | Bring back a quiet account | `<TBD>` | `<TBD>` | `<TBD>` |

## 6. Words that must match everywhere

Teammate (never agent). Approval and Approve (never OK). Hire, Add. Pipeline, renewals, the CRM. "You approve what goes out." "Nothing sends or writes without your approval." No em dashes, no exclamation marks, numbers as digits. Not on any external surface: Grok, xAI, Mavis, Rox.

**Website length rules (17 Oct 2026, hard; checked by script `lencheck.mjs`).** No paragraph blocks. Headlines (h1, h2): 8 words max. Subheads: 1 line, 1 sentence, 16 words max (the hero subhead that names the category may run to 20). Cards: title 2 to 5 words + 1 line of 12 words max. Bullets and check lines: 8 words max, no full stop needed. "Sound familiar?" lines: 10 words max, first person. Buttons: 2 to 4 words. FAQ answers: 2 short sentences, 30 words max. Demo chat bubbles: 2 short lines max. Explanations become labels, bullets, small tables or visuals. Customer quotes and metrics: none until real, slots only as code comments `<TBD: design partner quote>`, `<TBD: measured metric>`.

## 7. Landing page lines (v7, CRO first, 17 Oct 2026)

**Copy source: `../landing/COPY.md`, written by the founder (17 Oct 2026), implemented verbatim on the homepage. Its Rules apply to every page:** plain sentences a CRO would say in a pipeline review or a RevOps lead in Slack, lead with the outcome (forecast, follow-up, renewals), no market statistics on the website, no eyebrow labels, no "No X. No Y. No Z." triplets, no rotating lines, no coloured left stripes, no italics, "Book a demo" replaces "Talk to a human". Length check (`lencheck.mjs`): headlines 10 words, subheads and lines up to 24 words. The decisions below still hold; where a line below differs from COPY.md, COPY.md wins.

Founder decisions, 17 Oct 2026:
- **Reader (v7):** the homepage speaks to the CRO or Head of Business first, RevOps second. Hero sub, problem, tab headings ("What every rep gets on every deal"), "How a revenue team starts", "Built to pass RevOps and security review", "Questions revenue leaders ask" and the closing line follow COPY.md v7. The section structure below is v6 history; COPY.md has the current sections.
- **Headline:** b chosen by the founder. "Hire AI teammates for pipeline, renewals and the CRM." is the only h1; the headline A/B is retired (`?v=` is harmless, everyone sees and logs `b`). Headline = product category; specifics live in the subhead and below.
- **Product site, not a prototype:** the website reads as the product site. Removed: every "Prototype", "In the prototype today", "Before production" column, "simulated", "Illustrative. Sample data.", "We have no customer logos yet", "No revenue team runs Raya in production yet", "No setup time promised", the "Not built yet" section (#not-yet) and every link to it. Fabrication rules unchanged: no customer logos, quotes, metrics, counts, prices or certifications; `<TBD: logos>`, `<TBD: quote>`, `<TBD: SOC 2 status>` live only as HTML comments.
- **Generic CRM:** see section 1. CRM logos appear only as "Works with" (connector logos, never "Trusted by").
- **Short homepage (founder: "too long"):** 8 sections: hero (with "Works with" CRM logos), Sound familiar?, use cases (4 pillar tabs, 1 panel, 1 approval card), how it works (3 steps), control and trust (6 tiles), pricing band, FAQ (6), closing CTA with Talk to a human. Removed: What changed lately (now /changelog), reading list, separate product, why, proof, connectors and box sections. Old anchors (#trust, #connectors, #why, #proof, #product, #teams, #reading, #box, #how-*) are aliases inside the merged sections; #whats-new redirects to /changelog.
- **Spacing (founder: "posthog style"):** 1 system in `global.css`: `--section-y` 96/64/48px, hero 128/96 top, header block eyebrow, 8px, h2, 12px, subhead, 40px, content; dividers between sections; left-aligned headers, centred hero and closing CTA; 24px card padding and grid gaps (16px on phones).
- **Shared nav:** 1 source (`../landing/src/lib/nav.ts`, SiteNav, SiteFooter) on every page: Product, Use cases, Demo, Experts, Pricing, Resources (Changelog, About us, FAQ, Trust and admin controls), then "Talk to a human" and "Start in a sandbox". No desktop icons or window chrome.

Lines:
- Meta title: "Raya: Hire AI teammates for pipeline, renewals and the CRM". Pill: "For RevOps and CRM admins". Under the faces: "Works with Salesforce, HubSpot, HighLevel and more." with 6 CRM logos.
- Start card: "Start free in a test workspace". Connect your CRM as 1 integration user. Watch 3 teammates write to test records. Read every write in the audit log. Move to production with your rules.
- Pillars: Follow-ups "Every demo ends with a logged activity." (HubSpot example). Next steps and close dates "Deal fields that match what buyers said." (Salesforce example). Renewal signals "Renewal risk where the AE can see it." (HighLevel example). Control "Your approvers decide what reaches your CRM."
- Use cases: "4 pillars, written into your CRM." How: "Live in 3 steps." Control: "Your admin decides what Raya touches." (approval on every write, field permissions, audit log with undo, sandbox first, 1 pause switch, read-only tools) with a "Works with" logo row. Pricing: "Free sandbox. Team pricing from a human." FAQ: "What your admin will ask first." Close: "Meet your teammates in a test workspace."
- Forms: success "Request received. We will reply by email." Forms still save only in the browser: wire `<TBD: endpoint>` before deploy.

## 8. Open

- Retain and win-back stages have no in-app moments yet.
- No buyer has seen any of this. `<TBD: 5 YC founder sessions, 3 admin sessions, landing A/B results>`.
- Pricing and plan names: `<TBD: pricing>`.

## Pricing

Prices set by founder 18 Oct 2026, matched to Rox: Pro $100/mo 10,000 runs; Team $255/mo 15,000 runs, unlimited seats.
Extra runs $0.01 each (data.js USAGE.perRun). Per completed task: not set (USAGE.perCompletedTask null). Starter limits, top-up pack prices and yearly prices stay <TBD: pricing>.
