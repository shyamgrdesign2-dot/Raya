# Signal provider for roadmap row 3

26 Oct 2026. Draft. The question from the roadmap: which live source covers DevOps hires and leader moves at target accounts, at what price, through an API Raya can call.

"DevOps hires" means job postings for DevOps roles at a target account. "Leader moves" means a leader joins, leaves or is promoted. Champion job changes (a contact in the CRM moves company) are a third, separate signal.

## Evidence

| Provider | Price | DevOps hires | Leader moves | API |
|---|---|---|---|---|
| PredictLeads | Published. First 100 credits a month free, then $0.04 a credit from 101 to 5,000, with a $40 monthly minimum. 1 request = 1 credit. Following a company for webhooks = 1 credit a month. Enterprise flat files: quote ([pricing](https://predictleads.com/pricing), read 26 Oct 2026) | Yes. Job Openings dataset, sourced from company sites | Yes, at company level. News events include leadership hires, per its own description ([LinkedIn](https://linkedin.com/company/predictleads)). Exact category names: `<TBD: confirm in PredictLeads docs>` | REST API, webhooks on followed companies, flat files |
| TheirStack | Published. API from $49 a month for 1,500 credits up to $5,500 for 5M. 1 job = 1 credit, 1 company = 3 credits ([pricing](https://theirstack.com/en/pricing), read 26 Oct 2026) | Yes, the best filters: `job_title_or`, title regex, `company_domain_or`, `posted_at_gte`, `job_seniority_or` ([API docs](https://theirstack.com/en/docs/api-reference/jobs/search_jobs_v1)) | No. Job postings only | REST API, webhooks for new and closed jobs, MCP server |
| Coresignal | Published. Self-serve $49 a month (2,500 credits) to $5,000 (10M). 1 job posting = 1 credit, 1 full employee record = 20 credits ([pricing](https://coresignal.com/pricing/), read 26 Oct 2026) | Yes. 482M+ job postings | Possible from employee records. The pricing page does not say job changes are flagged: `<TBD: confirm with Coresignal>` | REST API |
| People Data Labs | Published. Pro from $98 a month for 350 credits; free 100 credits a month with contact fields hidden ([pricing](https://www.peopledatalabs.com/pricing/person), read 26 Oct 2026) | No | Person records only; the pricing page does not mention job-change monitoring | REST API |
| Champify | Published. Lite $500 a month (5k contacts), Pro $2,500 (40k, adds Executive New Hires on 2k+ accounts), Enterprise $5,000 ([pricing](https://www.champify.io/pricing), read 26 Oct 2026) | No | Champion job changes; executive new hires from Pro | Salesforce package. "No native integration with HubSpot." No public API described |
| UserGems | Quote only. Third-party guide: $2,750 a month plus $3,000 setup for 30k records ([Salesmotion](https://salesmotion.io/blog/usergems-pricing), unverified) | No | Champion job changes | `<TBD: confirm API terms>` |
| Crunchbase | Quote only. Third-party: median $20,000 a year across 70 deals ([Fundable, Aug 2026](https://www.tryfundable.ai/blog/crunchbase-api-alternatives)), "from $30,000 a year" ([Multiples](https://multiples.vc/compare/crunchbase-api-alternatives)). Both unverified | Jobs entity on the Enterprise tier | `key_employee_changes` endpoint ([API reference](https://data.crunchbase.com/reference/searchkeyemployeechanges)), Enterprise tier per third parties | REST API, read only, no webhooks, 200 calls a minute ([ZoomInfo review](https://pipeline.zoominfo.com/sales/crunchbase-api)) |
| G2 Buyer Intent | Quote only. Needs the G2 Core module first ([G2 pricing guide](https://learn.g2.com/hubfs/g2-pricing-guide.pdf)). Third-party: $10,000 to $40,000+ a year ([Komo](https://komo.ai/glossary/g2-intent-data), unverified) | No | No. Account-level research on G2 pages: profile, pricing, alternatives, category, competitive ([G2 docs](https://documentation.g2.com/docs/buyer-intent-data-reference)) | G2 API endpoints |

## What the evidence says

- Only PredictLeads covers both DevOps hires and leader moves in 1 feed, at a published self-serve price, with webhooks.
- TheirStack has the sharpest job-title filters for DevOps roles, but no leader moves.
- Crunchbase covers both on paper, but only on a quote-only Enterprise tier with no webhooks. Raya would poll.
- G2 answers a different question: who is researching the category. It has no hires and no moves, and needs a G2 vendor subscription first.
- Champify and UserGems track champions leaving or joining. That is a different signal (roadmap row 15, Right-Time Revive, from the CRM side). Champify is Salesforce only.

## Cost at Raya's scale

Worked from the published PredictLeads price, not a quote. Following 300 target accounts by webhook: 300 credits a month. First 100 are free, then 200 × $0.04 = $8, so the $40 minimum applies: $40 a month. Following 2,000 accounts: 100 free, 1,900 × $0.04 = $76 a month. Lookups on top cost 1 credit each.

How many accounts a design partner tracks: `<TBD: ask Manuel>`.

## Recommendation

Use PredictLeads for row 3.

- It is the only option that covers both asks in 1 feed: job openings for DevOps hires, and leadership news for leader moves.
- Price is published and self-serve. Expect about $40 to $80 a month at design-partner scale, against $20,000+ a year quoted for Crunchbase.
- Webhooks on followed companies fit how Raya's Signals feed works: a signal arrives, it lands on the account, Right-Time Revive drafts the email for approval.
- The money-back offer on their pricing page lowers the risk of a trial.

Before committing:

1. Confirm the exact leadership news categories and how fast they land (hours or days). If they are slow or thin, add TheirStack for DevOps postings ($49 a month) and keep PredictLeads for leadership news.
2. Run both on 20 of Manuel's real target accounts for 2 weeks. Count signals that led to a conversation (the roadmap's proof: 1 revived conversation a week).
3. Leave Crunchbase and G2 as optional connectors, not the default source.

Not covered by this pick: champion job changes. If design partners ask for them, price Champify (Salesforce only) or UserGems separately.

## In Raya

Built 26 Oct: PredictLeads is a Signals connector (`APPS` and `NEEDS.signals` in `src/data.js`), first in the list and marked Recommended on the Signals page. Connecting it (simulated, like every connector here) adds its signals to the feed: a DevOps hiring post at Helix Data and a new Head of Platform Engineering at Brightline Health, each with Draft revive. Checked in the browser. Buying the real API and wiring the webhook is the next step after the 2-week test.
