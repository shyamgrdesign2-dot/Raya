# Salesforce switchers: first principles (24 Oct 2026)

Who: revenue reps and managers who used Salesforce before Raya. They will judge Raya against it on day 1.

## 1. What a rep needs from any CRM

Three questions, every day:

1. **What needs me now?** Approvals, meetings today, deals at risk, tasks due.
2. **What happened on this account?** Calls, emails, meetings, who owns what, what the agent did.
3. **What do I do next?** The next step on each deal and person.

Salesforce answers these with objects, list views, reports and record pages. Reps put up with the data entry because the record is the only place that answers them. Raya should answer them without the entry.

## 2. Keep their words where the meaning matches

| Salesforce | Raya today | Action |
|---|---|---|
| Account | Accounts (Companies tab) | Keep. Same word. |
| Contact | People | Keep. Same job. |
| Lead | People, with the Lead status | Keep. Confirm the conversion path. |
| Opportunity | Pipeline (deals) | Search for "opportunity" must return Pipeline. Show "Opportunities are in Pipeline" once, on first visit. |
| Activity, Task | Today, Meetings | Tasks in Today. Activities come from sync, not typing. |
| Report, Dashboard | Pipeline views, Today | No report builder needed for v1. Saved views cover the list case. |
| Flow, Process Builder | Automations, Agents and Jobs | Name the trigger and the action in the job, the way Flow does. |
| AppExchange | Connectors | Keep the word "Connectors". |

Rule: a rep should never have to learn a word to find a thing that Salesforce already taught them.

## 3. Keep the habits, drop the cost

Keep:
- Saved list views with filters, columns and sort. The views on Pipeline and Accounts already work this way.
- The record page with related lists. The account page shows deals, people, meetings and agent runs (AccountOverview).
- Kanban for stages. The board view on Pipeline.
- Keyboard search, Cmd+K.

Drop:
- Typing calls, emails and notes after a meeting. Sync fills them in. The rep confirms.
- Building reports to see what needs attention. Today answers that.
- Click-through to find the next step. The next step shows on the deal row.

## 4. Earn trust the way Salesforce users check

Salesforce users check field history and the audit trail before they believe a change. Raya's checks:

- **Who or what changed it.** Target: every agent write names the agent, the job and the run. Not yet checked in code.
- **The old value.** Field history keeps the previous value for each change.
- **An approval they can see.** Nothing writes to an account without an approval in the approvals drawer.
- **The source.** Target: each suggestion links to the meeting, email or record it came from. Not yet checked in code.

Test: a rep should be able to answer "why did this change?" in under 30 seconds, from the record, without asking anyone.

## 5. Switching

The switch is the moment they decide. Current state, checked in code on 24 Oct 2026:

- **Import has a Salesforce template.** The deal template reads Opportunity Name, Account Name, Amount, Stage, Close Date, Opportunity Owner and Next Step (src/pages/Import.jsx:94).
- **Column mapping is automatic with a confidence score.** Salesforce headers map through a synonym list (src/pages/Import.jsx:133-138). Each column shows its match and reason.
- **Unmapped columns can be skipped or made a custom field** (src/pages/Import.jsx:187).
- **Failing rows can be skipped, or the import stops.** Existing values are kept, or overwritten on request (src/pages/Import.jsx:500).

Gaps to close before a Salesforce switch is sold as easy:

- **Contacts from Salesforce.** The template covers deals. Confirm that a Salesforce Contact export maps to People with AccountId, and that its Account matches an existing company.
- **Leads.** A Salesforce Lead export carries Company as text. The import must match it to an Account, or it stays a Lead with no Account. Test this with a real export.
- **Owner matching.** Opportunity Owner must match a user in Raya by name or email. Check what happens when no user matches.
- **Stage mapping.** Salesforce stage names differ by org. Check that the Stage column maps to Raya's stages, and that unknown stages are flagged, not dropped.
- **Close date format.** Salesforce exports dates as MM/DD/YYYY or DD/MM/YYYY depending on locale. Test both.

## 6. Decisions

1. **Opportunity alias in search.** Recommended: yes, now. It costs one line.
2. **Keep "Pipeline" for the deals row.** Recommended: yes. The word "Opportunity" lives in search and import only.
3. **Show a Salesforce import checklist before the first import.** Recommended: yes. It lists the gaps above that the org has.

## 7. How to check this works

- Five reps who used Salesforce, each given the same 3 tasks: find a deal at risk, prepare for a call, check who changed a field and why. Time each one. Note every word they look for that is not on screen.
- Import one real Salesforce export of 200 rows per object (Opportunity, Account, Contact, Lead). Count rows matched, rows skipped and the reason for each.
- Record the result in a new QA doc with the export's date and row counts.
