# Where Raya is unique, and where it is not

17 Oct 2026. Built from `../../rox-research/` (rox, rattle/von, landscape, pricing, research teardowns, all fetched 2026-10-17 or 2026-08-22), the CRO problems note (17 Oct), and `benchmark-rox-nex.md`. Competitor claims are their own. [P] = primary source, [2nd] = secondary, check before external use.

## 1. The honest answer first

Raya is not unique on any single feature today. Each piece exists somewhere:

| Raya feature | Who already has it | Evidence |
|---|---|---|
| Named teammates with job titles | Nex (27 agents), Oliv (14 per role), Day.ai (job titles and a manager) | nex.ai homepage; landscape doc B, C |
| "Approve before it sends" | Nex ("You approve every email", CRM Admin changes "require approval"), Rattle (approvals) | nex.ai homepage; rattle teardown |
| Field-level governance and audit | Rox Pods: object, field, record access, 2 admin audit views; activity log per action | rox-teardown "Governance", pricing teardown |
| Renewals agent | Momentum Customer Retention Agent (now Salesforce), Oliv Portfolio Manager | landscape doc, pattern 4 |
| CRM hygiene agent | Nex CRM Admin, Von "Salesforce admin cleanup", Rattle data hygiene | nex.ai; rattle teardown V1 |
| Free start, self-serve | Rox Free + "launch agents within 2 minutes", Nex Start free | pricing teardown; nex.ai |
| Human setup help | Rox Forward Deployed Engineers, Nex free expert session | rox ICP teardown; nex.ai |

So "unique" has to come from the combination, the buyer, and the job, not from a feature list.

## 2. What is actually unclaimed

The market splits into 3 buyer lanes (landscape doc, pattern 3):

| Lane | Players | What the agent does |
|---|---|---|
| CRO and field | Rox, Actively, Backstory | Helps reps sell: research, outbound, account plans |
| RevOps analyst | Von, Momentum, Oliv | Answers questions: forecast analysis, win/loss, deal intelligence |
| Founder | Nex, Day.ai, Monaco, Lightfield | Does GTM work for a team without one, or replaces the CRM |

The gap: **nobody sells to the person who owns the CRM's truth and is accountable when it is wrong, with an agent that writes the record and lets that person govern every write.**
- Rox writes to Salesforce, but sells to the CRO and governs access for IT (Pods), not writes for the admin.
- Von answers questions about the CRM. It does not keep the CRM current. Its own pitch is "AI data scientist" (rattle teardown).
- Nex approves emails, but sells to founders who have no admin and no write policy to protect.
- Rox's own engineering ranks the CRM as the least reliable source in the building (calendar 4, recorder 3, CRM 2; rox-research teardown 5). The market's leader is telling buyers the record is broken and is not selling the fix.

## 3. Raya's unique position

**Raya keeps the CRM true after every call, and the CRM owner approves every write.**

| | Rox | Von | Nex | Raya |
|---|---|---|---|---|
| Buyer | CRO, CIO | Head of RevOps | Founder | Head of RevOps or CRM admin, 20 to 200 reps `<TBD: validate>` |
| Agent's job | Sell more | Explain the number | Do GTM work | Keep the record current: activity, next step, close date, renewal risk |
| Trust model | IT access governance | Read-mostly analysis | Approve the email | Approve each write, per field; undo; sandbox first; 1 pause switch |
| CRM stance | Salesforce plus warehouse | Salesforce plus Gong plus Snowflake | HubSpot-friendly, small teams | Any CRM: Salesforce, HubSpot, HighLevel, Pipedrive, Zoho, Attio |
| Unit of value | Agent actions | Answers | Agents hired | Approved writes in the audit log |

Why this holds:
1. **It owns a job, not a lane overlap.** "Pipeline, renewals and the CRM" touches all 3 lanes; the landscape doc warns each player picks 1 buyer. The job "keep the record true" serves 1 buyer and still covers pipeline (follow-ups, next steps) and renewals (risk on the deal).
2. **It answers the CRO's hardest problem without selling to the CRO.** Forecast trust: only 7% of orgs reach 90%+ accuracy [2nd, attributed to Gartner], root causes include stale CRM records and inconsistent stages. RevOps feels that pain daily and owns the fix.
3. **It makes AI ROI provable.** More than 60% of sales teams use GenAI, only 1/3 see productivity gains, and CSOs must prove ROI [P, Gartner 2026 CSO priorities]. Every Raya write is a line in the audit log: field, old, new, teammate, approver. That is a countable output, not a vibe.
4. **It removes the admin's veto.** Most AI tools stall at "who lets this write to production?". Raya is built for that person: read-only by default, write per field, sandbox first, undo. The admin becomes the champion instead of the blocker.
5. **It is CRM-agnostic.** Rox, Von and Rattle case studies are Salesforce-first (rattle teardown: "every titled case study names Salesforce"). HubSpot, HighLevel and Pipedrive teams with a RevOps owner are underserved.
6. **It avoids the outreach backlash.** 73% of buyers avoid suppliers who send irrelevant outreach [P, Gartner 2025-06-25]. Raya's lead job is the follow-up a buyer asked for, logged correctly, not volume outbound.

## 4. Packaging that would make it unique, not just positioning

| Package element | Why | Status |
|---|---|---|
| Lead with 3 jobs, not 12 teammates: follow-up logged, deal fields current, renewal risk flagged | Nex wins on breadth; Raya should win on depth of 1 loop | Homepage does this |
| Sandbox-first self-serve: connect a sandbox, approve 1 write, read the audit log | The admin's own evaluation path; Rox's free tier targets reps, not admins | Built in prototype (simulated connection) |
| Admin console as a product surface, shown on the homepage | Rox monetises governance in Enterprise; Raya gives it to everyone | Built in prototype |
| Price on approved writes or per workspace, not per seat | Rox killed per-seat (unlimited seats); a write-based unit matches the audit log and is honest "outcome-ish" pricing (pricing teardown, read 4) | `<TBD: pricing decision>` |
| Close the outcome loop: each follow-up or next step carries a date and is marked kept or missed | Rox admits its eval loop is "open loop" (rox-teardown); a self-labelling commitment is a real outcome signal | Not built in Raya. Idea from the earlier commitment-agent PRD |
| Raya Experts: certified CRM admins who set it up | Rox uses its own FDEs (expensive); a partner network scales to mid-market | Page built; programme not started |
| India-built, US mid-market via RevOps | Rattle proved the path (Qualified, Rippling, ClickUp); no India-HQ logo at Rox | Founder decision `<TBD>` |

## 5. Where Raya must change to earn this

1. **Stop looking like Nex.** "Hire AI teammates" plus job names copied from Nex's list (CRM Admin, Pipeline Manager, Inbound SDR, Renewals Manager, Revenue Recovery, Churn Prevention) puts Raya in the founder lane by association. Rename jobs by the record they keep current, or present them only as work a named teammate does.
2. **Say the job in the headline area.** Founder chose "Hire AI teammates for pipeline, renewals and the CRM." Keep it, but the subhead should carry the unique part: the record stays current and every write is approved. Test a control-led variant. `<TBD: landing test>`
3. **Build the proof the admin trusts.** Real CRM connection (today simulated), field-permission checks, measured API use, a security page. Without these the position is a promise. Leadership-visible docs must flag these as not built.
4. **Watch Oliv.** Role agents, public per-user pricing, India-origin logos, renewals agent. Closest analog; needs a full teardown (landscape doc recommendation).

## 6. One line

Rox helps reps sell. Von explains the number. Nex does the work for founders. **Raya keeps the CRM true, with the admin's approval on every write.**
