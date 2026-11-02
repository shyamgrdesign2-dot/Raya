# Workspace and CRM settings: keep, merge or remove (23 Oct 2026)

Scope: Settings > Workspace settings (8 pages) and Settings > CRM (4 pages). Account and Salesforce admin are not covered here.
"Linked to" counts the source files that read the setting's state or helpers (grep, 23 Oct 2026). A high count means the setting
drives other features. A low count means it stands alone.

Verdicts: **Keep** (core, works), **Trim** (keep, remove parts), **Merge** (fold into another page), **Hide** (not in the beta until
it is real), **Remove** (delete the page).

## Summary

| Page | Verdict | Why, in one line |
|---|---|---|
| Workspace | Trim | Name and logo are used. Billing email goes nowhere yet. Delete is a disabled button. |
| Invite your team | Keep | Roles decide who approves writes (8 files). Copy must match the new Knowledge rule. |
| Plugins | Keep | Connected apps drive every feature (memory, sources, Home). Most of it is simulated. |
| Sending | Hide | Outbound sending is simulated. Keep the page out until a mail provider is connected. |
| CRM sync | Hide | Page says "everything here is simulated". Two-way sync is still proposed. |
| Plan | Trim | Prices, billing unit and FAQ disagree with each other and with the cards. |
| Credits and billing | Merge | Shows the same credits as Usage. Merge into one "Credits and usage" page. |
| Usage | Merge | See Credits and billing. |
| Data model | Keep | Fields and stages feed records, the brief and qualification (13 files). |
| Mail and calendar | Keep | Decides what Raya reads (20 files). Needed for Gmail first. |
| API and webhooks | Remove | API and MCP were removed from beta on 19 Oct, but the page still shows MCP. |
| Trash and duplicates | Keep | Needed to undo mistakes. Two files use it, so it can be simpler. |

## 1. Workspace

- **What it is:** workspace name, billing email, logo, and "Delete workspace".
- **Linked to:** name and logo are read in 2 files (sidebar header, settings). Billing email is read in 1 file: this page. Nothing sends receipts to it.
- **Keep:** name and logo, since they show in the sidebar and in shared links.
- **Trim:** remove "Delete workspace". The button is disabled with "Not built in the prototype". Show it only when it works.
- **Fix:** the billing email is shown as a receipt address, but no receipt is ever sent. Either hide the field or wire it to the plan page.

## 2. Invite your team

- **What it is:** invite by email, the roles table (Admin, Manager, Member), and invite links.
- **Linked to:** roles drive who may approve writes (`canApprove` in admin.js, 8 files). This is the most important setting on the list.
- **Keep.**
- **Fix, now:** the Team page says invitees "see shared jobs, plays and the Knowledge base". Under the new rule, only managers and admins see org facts. Change the copy to match.

## 3. Plugins (Connectors)

- **What it is:** the connection hub. Gmail, Calendar, Slack, CRM, call recorders and external sources all connect here.
- **Linked to:** `connect.js` (needs and apps), Home sync, memory sources, Knowledge base sources. Almost every feature reads it.
- **Keep.** It is the hub for the Gmail-first plan.
- **Caveat:** connections are seed data. "Connected" means the prototype says so, not that a real account is linked. The page should show that, or it overstates the product.

## 4. Sending

- **What it is:** sending domains, mailboxes, warm-up, daily limits, and email validation.
- **Linked to:** `sendCap` and `sendingOf` in 5 files, mostly Outbound. The limits are real in the prototype. Sending is not.
- **Hide** until a mail provider is connected. A user who sets a domain and a warm-up schedule will expect real sending.

## 5. CRM sync

- **What it is:** two-way sync with Salesforce or HubSpot, conflicts, duplicates, and field matching.
- **Linked to:** `crmSync.js` in 6 files. The page header says "Everything here is simulated".
- **Hide.** The README lists two-way CRM sync as proposed. A page that looks live and is not is a trust risk.

## 6. Plan

- **What it is:** the four tiers, the compare table, and the FAQ.
- **Linked to:** `planOf` and `planCredits` in 9 files. Plan gates credits, seats and features.
- **Trim, three fixes:**
  1. Units: Starter is per seat ($89/user/month). The others are per workspace. The compare table states it, but the price should be on one unit before launch.
  2. FAQ conflict: "New runs stop until you add credits" contradicts "$0.01 per run" beyond credits. Pick one.
  3. Benefits not built: Dashboards (removed 22 Oct), SSO (roadmap, 19 Oct), two-way CRM sync (not built). Remove from the cards.

## 7. Credits and billing

- **What it is:** credit balance, top-ups (100 credits for $1), auto top-up, and payment history.
- **Linked to:** credits are spent on every run (`RUN_COST`). Plan allowance adds to the balance.
- **Merge with Usage** (below). Keep the top-up and the history here.

## 8. Usage

- **What it is:** credits used this month, split by teammate and job.
- **Linked to:** `usageOf` in billing.js. Same data as Credits and billing.
- **Merge** into one page called "Credits and usage". Two pages with the same balance invite confusion.

## 9. Data model

- **What it is:** custom objects, fields, field types, stage names and the autonomy setting on each field.
- **Linked to:** fields and stages are read by records, the brief, qualification and approvals (13 files). The autonomy setting is the Auto dial from 21 Oct.
- **Keep.** This is where a RevOps admin defines what Raya may write.

## 10. Mail and calendar (Capture)

- **What it is:** which mail and calendar items Raya reads, the creation rule, history length (30 or 365 days), do-not-track domains, and skipped senders.
- **Linked to:** 20 files. Capture decides what enters memory, Up next and the Knowledge base.
- **Keep.** It is the ingestion rule set the knowledge-base design needs (docs/knowledge-base-design.md, section 4). It is also the first page to check for Gmail.
- **Gap:** the knowledge-base design wants per-source rules and a skipped count. Capture has the rules; the skipped count is not shown.

## 11. API and webhooks (Developers)

- **What it is:** API keys, webhooks, SDK snippets, and an MCP tool panel.
- **Linked to:** 4 files. No live API server exists.
- **Remove.** The README says "API, MCP and SSO were built and removed the same day (beta scope)" on 19 Oct. This page still shows MCP tools, an MCP URL and a "copy the MCP URL" action. Those contradict the beta scope and would mislead a developer.
- Keep only if the public API is on the roadmap with a date. Then rebuild it on the real backend, not a mock.

## 12. Trash and duplicates

- **What it is:** deleted records you can restore, and duplicate merging.
- **Linked to:** 2 files (store and records).
- **Keep.** Undo matters for records people trust. Make the list simpler: deleted items, then duplicates, one list each.

## What to do, in order

1. **Remove now:** API and webhooks page (MCP is removed from beta). Delete button on Workspace.
2. **Hide now:** CRM sync and Sending, until they are real. Their pages overstate the product.
3. **Fix copy now:** Team page's Knowledge base line; Plan FAQ vs per-run price; Plan benefits that are not built.
4. **Merge:** Credits and billing with Usage.
5. **Decide:** per-seat or per-workspace pricing (see the Plan page compare table).
6. **Later:** real Gmail connection, which makes Plugins and Capture real.

## Not checked in this review

- Account and Salesforce admin groups (outside the request).
- Mobile layout of each page.
- Whether each page works end to end in the browser. The verdicts come from the code and the product rules, not from clicking through every page.
