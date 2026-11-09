# SaaS UX patterns beyond the 20 (8 Nov 2026)

TL;DR: Ramp and Mercury solve the problem Raya has: a machine proposes, a human approves. Raya already has the bones (approvals drawer, per-field autonomy, quotes behind suggestions, Activity log, daily caps on automations). The gaps are a 3-state label on each suggestion, a recorded rule version, notification digests per user, roles, and separation of duties.

Evidence note: only Mercury's roles page was read in full. Ramp, growth.design and Grok come from search summaries of the cited pages. Vendor figures (Ramp accuracy, growth.design conversion lifts) are their own claims and not used here.

## Sources by product

### Ramp (Policy Agent, expense approvals)
- 3-state recommendation: approve, review required, reject recommended. https://support.ramp.com/policy-agent-overview
- Rationale with the cited policy text and policy version. https://support.ramp.com/use-policy-agent-for-approvals
- Hover the label to see which rule applied. Same page.
- Unsure means "requires review", never auto. Same overview page.
- Auto-approval is opt-in per org. Same overview page.
- Activity feed logs the recommendation, the rationale, human overrides and thumbs feedback. Same approvals page.
- Names the inputs it read (receipt, memo, attendees). https://support.ramp.com/policy-agent-full-expense-checks

### Mercury (banking roles and approvals)
- Admin, limited and custom roles. Some admin powers cannot be delegated. https://support.mercury.com/hc/en-us/articles/30494148154900-Managing-roles-and-permissions (read in full)
- Editing a role changes it for everyone who holds it. Same page.
- The Save button says "Request Approval" when the change needs one. Same page.
- A Needs Approval tab plus an action bar on the dashboard. https://support.mercury.com/hc/en-us/articles/28776049990548-Navigating-approvals
- Separation of duties: you cannot approve your own payment. https://support.mercury.com/hc/en-us/articles/45985054591508-Enforcing-separation-of-duties-for-per-payment-approvals
- Stacked threshold rules with a daily cap as the safety net. Navigating approvals page.
- Per-user channels for "Tasks and approvals" alerts. https://support.mercury.com/hc/en-us/articles/47493071225748-Managing-your-notification-settings

### growth.design (case studies)
- Progress pulls people back to unfinished setup (Duolingo). https://growth.design/case-studies/duolingo-user-retention
- Fewer exits during signup (Trello). https://growth.design/case-studies/trello-user-onboarding
- Sniper link: the confirm message opens the exact next step. https://growth.design/case-studies/sniper-link
- Fewer answer options beat 11-point scales (NPS). https://growth.design/case-studies/nps-surveys
- 1 highlighted action per screen (Duolingo). Same page.

### Grok (xAI)
- A reasoning summary, not the raw trace. https://docs.x.ai/developers/model-capabilities/text/reasoning
- Citations attached after the answer. https://docs.x.ai/developers/tools/web-search
- A deeper research mode you switch on. Third-party guide, unverified: https://suprmind.ai/hub/grok/features/
- Gap seen by reviewers: sources not labelled by type. Same guide, unverified.

## Raya today against the top 10

Status comes from a code search on 8 Nov 2026 (file names below). "Partial" means a piece exists, not the whole pattern.

| # | Pattern | Raya now | Where |
|---|---|---|---|
| 1 | Rationale, cited inputs and rule version on each AI suggestion | Partial: suggestions carry the quote they came from; no rule or prompt version stored | crm.js, components/Suggestion |
| 2 | 3-state label (safe, needs review, do not apply) | Missing | <TBD: confirm in Review UI> |
| 3 | Unsure goes to review, never auto | Partial: autonomy off, suggest or auto per field; no confidence gate | crm.js autonomy |
| 4 | 1 inbox for everything waiting | Built: approvals drawer from the bell, Today card, Review | ReviewTable.jsx |
| 5 | Audit log with human overrides | Partial: Activity logs approved and rejected; edits before approve are not recorded as overrides | ReviewTable.jsx ActivityPage |
| 6 | Opt-in autonomy per field | Built | crm.js OBJECTS autonomy |
| 7 | Approval alerts per user, instant or digest | Partial: notification settings and the morning brief exist; no per-user digest choice for approvals | settings/notifications, Brief.jsx |
| 8 | Roles with locked owner powers | Partial: access rules exist; no custom roles | access.js, admin.js |
| 9 | Setup checklist with progress, deep link to the 1st approval | Partial: "Set up Raya" ring with done of total; no deep link from the invite or confirm message | Shell.jsx |
| 10 | Separation of duties and daily caps on AI writes | Partial: automations have maxPerDay; no "you cannot approve your own job's writes" | data/automations.js |

## Recommended next 3

1. **3-state label plus "why" on every suggestion.** Safe, needs review, do not apply, with a hover that names the rule, the inputs and the version. This is the trust layer for an AI that writes to a CRM.
2. **Overrides in Activity.** When a person edits a suggestion before approving, log "Raya said X, Priya changed it to Y". That gives you a quality score per teammate for free.
3. **Unsure always waits for review.** Even on fields set to auto, a low-confidence change goes to review. This needs a confidence value on suggestions first.

Each one is a product call before code. None is built.
