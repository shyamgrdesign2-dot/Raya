# What Raya can take from LeadSquared

Draft, 25 Oct 2026. Filtered for Raya's v1 buyer: B2B sales teams, events-led (Manuel).
Source: general product knowledge of LeadSquared plus its homepage (leadsquared.com, read 25 Oct 2026). Not a hands-on review. Check details in a trial account before copying any UX.

## Why look at LeadSquared

- It is lead-centric and activity-first. 1 lead record lives through the whole funnel, and every call, visit and form fill is a typed activity on that record.
- Its top verticals today: financial services, healthcare, education, automotive, manufacturing (homepage, 25 Oct 2026).
- It wins on high-volume sales floors. Raya does not compete there in v1, but several patterns carry over.

## Take now

| # | LeadSquared pattern | How it looks in Raya | Why it matters |
|---|---|---|---|
| 1 | Custom activity types with their own fields | "Booth visit" (booth, interest, badge scan), "Demo done" (outcome, next step), "Pricing sent" (amount) | Agents, scoring and journeys read structured events instead of guessing from notes. Fits `raw_events` |
| 2 | 1 person record that never converts | 1 Person in Raya, mapped to Lead or Contact only at Salesforce sync | Avoids lossy Lead conversion. Conversion is not built yet, so nothing to undo |
| 3 | Lead routing | Round-robin, territory, account owner or capacity after an event. Rule approved once | Manuel's booth list must reach the right rep the same day |
| 4 | 2 scores: fit and engagement | Fit (`fitScore` today) beside engagement (replies, meetings, visits) | Separates "good account" from "warm now". Feeds the ranked My Day queue |
| 5 | Smart Views as a work queue | Saved views that are task lists: "Booth leads, no reply in 3 days", "Demos with no next step" | Pairs with "a question makes a view" in `dynamic-crm-data-design.md`. Reps work top down |

## Take later

| # | Pattern | When |
|---|---|---|
| 6 | Field and booth quick capture: phone-first, badge or card scan, offline | When event volume grows. A light web form first, not a native app |
| 7 | Rules for leads nobody worked: no touch in X hours moves to the next rep or the manager | Once routing exists |
| 8 | Telephony with auto-logged calls: duration, recording, outcome as an activity | When India-first buyers or Tier 2 industries come in |
| 9 | WhatsApp as a captured channel | Before selling to India-first companies. Meta business API rules are a known risk |
| 10 | Manager view by rep: activities, response time, leads not worked | Supports the CRO pitch on rep consistency |

## Leave

- Built-in marketing automation, landing pages and forms. Turns Raya into a marketing suite.
- Customer-facing portals (student or loan applications). B2C pattern.
- Vertical packs built for B2C funnels (admissions, lending).
- Approving at volume by default. Human approval of AI writes is Raya's edge. Add rule-level approval only where volume needs it.

## Build order

1 -> 4 -> 3 -> 5 -> 2.

- Typed activities come first. Scoring, routing and queue views all read them.
- Item 2 changes how Raya syncs to Salesforce. Promote it to an ADR before building.

## Depends on

- The backend in `mvp-backend-design.md` (metadata-driven schema, `raw_events`, field history). Designed, not built.
- The field registry in `dynamic-crm-data-design.md`. Designed, not built.

## Open questions

1. Is Person-not-Lead worth the Salesforce mapping cost in v1, or only once a non-Salesforce customer signs? `<TBD: decision>`
2. Which routing rules does Manuel's team use today? `<TBD: ask Manuel>`
3. Engagement score inputs and weights. `<TBD: define with first design partner>`
