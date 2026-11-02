# Settings, from first principles (23 Oct 2026)

Scope: every page under Settings: Workspace settings, CRM, Salesforce admin, and Account settings. Earlier review:
docs/workspace-settings-review.md. This one asks what settings are for, then checks the current structure against that.

## 1. What a setting is for

A setting exists for one of four reasons. Anything else is a page that should not exist.

1. **Who may do what.** People, roles, and who approves a write.
2. **What Raya may see.** Connected sources and the rules for what it reads.
3. **What Raya may change, and how.** Write rules, autonomy, approvals, the kill switch.
4. **Who you are and what it costs.** Identity, reach, billing, and your own data.

Raya's knowledge (facts, files, memory) is a fifth thing: what Raya knows and uses to act. It is a shared object, not a setting, but
it is set up in Settings today.

## 2. Principles

1. **One object, one home.** Each object lives in one place. Scope (org or personal) is a filter on that place, not a second place.
2. **Guardrails sit next to what they guard.** A write rule belongs next to roles and the approval queue, not in a group only admins see.
3. **Name by the user's job.** "Who can approve" beats "Admin console". "Credits and usage" beats "Billing" plus "Usage".
4. **Safe by default.** Approvals on, writes paused until set, no source read without a connection. Nobody has to turn safety on.
5. **Show the effect.** A setting that changes Raya shows what it touches: "Affects 12 runs this week", "Used in 3 drafts".
6. **Describe only what exists.** No page describes a feature that is simulated, removed or on the roadmap, without saying so.
7. **Few pages.** A page earns its place if it changes a decision. Otherwise it is a row in another page.

## 3. What exists today

Workspace settings (8): Workspace, Invite your team, Plugins, Sending, CRM sync, Plan, Credits and billing, Usage.
CRM (4): Data model, Mail and calendar, API and webhooks, Trash and duplicates.
Salesforce admin (6): Org access, Field mapping, Write rules, Kill switch, Audit, Roles.
Account (5): Account, Notifications, Writing style, Memory, Data and privacy.

Total: 23 pages. Shown to a member: about 14, since the Salesforce admin group becomes one locked row.

## 4. Check against the principles

| Finding | Principle broken | Where |
|---|---|---|
| Write rules, kill switch and audit sit in a Salesforce admin group that members see as locked | 2 (guardrails next to what they guard) | Admin group |
| Roles are on the Team page, approval rules are in the admin group. Both answer "who may approve" | 1 and 2 | Team, Admin group |
| Memory (in Account) and Knowledge base (its own page) both hold what Raya knows | 1 (one object, one home) | Account, Knowledge |
| Credits and billing and Usage show the same balance | 1 and 3 | Workspace group |
| Sending and CRM sync describe live features that are simulated | 6 (describe only what exists) | Workspace group |
| API and webhooks shows MCP after MCP was removed from beta | 6 | CRM group |
| Delete workspace is a disabled button | 6 and 7 | Workspace |
| Plan lists benefits the app doesn't have, and its FAQ contradicts its price | 6 | Plan |
| Notifications and quiet hours sit in Account, but reach is set in Plugins (channels) | 1 | Account, Plugins |
| Team copy says invitees see the Knowledge base; org facts are now editors only | 6 | Team |
| Settings do not show what a change affects | 5 | everywhere |
| Default for write approvals is set in the admin group, so a new member can't see it | 4 | Admin group |

## 5. The structure I would build

Five areas, each named for what the user is trying to do.

**1. Team and approvals** (who may do what)
- People and roles (Admin, Manager, Member). Invite.
- Who approves writes, by field and by object. The current Write rules page.
- Kill switch: pause all writes, with who may pull it.
- Audit: every write, who approved it, and its source.
- Visible to all, editable by admins. Members see their own approval rights.

**2. Sources** (what Raya may read)
- Connected apps: Gmail, Calendar, Slack, CRM, call recordings.
- Per source: scope (who can see it), freshness, and ingestion rules (Capture today).
- Not connected and simulated sources show as "Not connected", never as live.

**3. Knowledge** (what Raya knows and uses)
- Org facts (editors only), files, and memory the team has approved.
- Personal memory sits beside org facts, filtered by scope, not on another page.
- Usage on each item: "Used in 4 drafts this week".

**4. Credits and plan** (what it costs)
- Plan, seats, credits, top-ups, usage by teammate and job. One page.
- One price unit, stated once.

**5. Me** (who I am and how Raya reaches me)
- Profile, sign-in, timezone, currency.
- Channels and notifications, with quiet hours in the same place as channels.
- Writing style.
- My data: export, and delete my account.

Also in the workspace: name and logo. Remove delete until it works. Trash stays with Data, since undo is a data concern.

## 6. What moves, and what goes

| Today | Goes to | Note |
|---|---|---|
| Workspace (name, logo) | Workspace header | Billing email: remove unless it sends receipts |
| Workspace > Delete | Removed | Show when it works |
| Invite your team | Team and approvals | Fix Knowledge copy |
| Plugins | Sources | Show "simulated" where it is |
| Sending | Hidden | Returns when a mail provider is live |
| CRM sync | Hidden | Returns when two-way sync is real |
| Plan | Credits and plan | Fix units, FAQ, benefits |
| Credits and billing + Usage | Credits and plan | One page |
| Data model | CRM setup (stays) | Fields and stages, with the Auto dial |
| Mail and calendar (Capture) | Sources | The ingestion rules |
| API and webhooks | Removed | MCP is out of beta |
| Trash and duplicates | Data (in Me or CRM) | Keep, simplify |
| Admin: Org access, Field mapping, Roles | Team and approvals or CRM setup | Roles belong with people |
| Admin: Write rules, Kill switch, Audit | Team and approvals | Visible to all, editable by admins |
| Account > Account | Me | Keep |
| Account > Notifications | Me, with channels | Quiet hours here |
| Account > Writing style | Me | Keep |
| Account > Memory | Knowledge | Personal scope |
| Account > Data and privacy | Me | Export, delete account |

Count: 23 pages become 5 areas with about 12 pages. Admin-only pages stop being hidden behind a locked row.

## 7. Decisions (23 Oct 2026)

1. **Do members see write rules?** No, not as a settings page. Pipedrive works this way: permission settings are open only to users
   with account settings access, and regular users see access limits where they hit them. Pipedrive's permission sets page says
   "only those users" can change permissions, and its admin set "can't be changed by default"
   ([Permission sets](https://support.pipedrive.com/en/article/permission-sets)). Its visibility page limits visibility changes to
   admins too ([Visibility and permissions](https://support.pipedrive.com/en/article/visibility-and-permissions-overview)).
   For Raya: members never open the rules page. Each item that needs approval says why it waits, in the same place ("Needs an admin's
   approval", the text that already exists in admin.js). The rules themselves are admin-only.
2. **Who may pull the kill switch?** Admins only.
3. **Can a person see what Raya remembers about them?** Yes. Revised 23 Oct 2026 to follow the DPDP Act, 2023. Under the Act a person
   can ask for a summary of their personal data being processed and who it was shared with (section 11), and can have data corrected
   or erased (section 12). Sources: [DPDP Act summary, dpdpa.com](https://www.dpdpa.com/dpdpa2023/chapter-3/section11.html) and
   [DPDP timeline, Taxmann](https://www.taxmann.com/post/blog/govt-notifies-commencement-dates-for-dpdp-act/). These are secondary
   summaries. The official gazette text was not retrievable, so the wording is `<TBD: verify against the Act>`.
   - **Timing:** the rights take effect in the 18-month phase, around May 2027. The Rules were published 13 Nov 2025. Build before then.
   - **Not legal advice.** Legal confirms the scope before launch.
4. **Redirect old links when the navigation changes?** Yes. Build the redirect map in section 6 first.

What the decisions change in section 5:
- **Team and approvals:** members see only their own approval status on each item. Rules, kill switch and audit are admin-only.
- **Me > Memory:** each person sees what Raya remembers about them, can confirm, correct or forget it. This page already exists
  (`Memory` in Vault.jsx). It moves under Me, with an export.
- **Knowledge:** org facts stay editor-only, as already decided.

## 7a. DPDP gaps to close before the rights take effect

| Right | What exists | Gap |
|---|---|---|
| Summary of personal data processed (s.11) | Memory list | No summary of what is processed, or from which source |
| Who the data was shared with (s.11) | Nothing | No list of connectors, processors or third parties per item |
| Correction (s.12) | Edit inline on each memory | Works |
| Erasure (s.12) | Forget, with Undo | Undo makes it reversible. Erasure must be final once requested, with a record kept |
| Export | Nothing | Add a download of all personal data held about the person |
| Request handling | Support page (saved locally, sent nowhere) | Needs a real request queue and a deadline |

Build order: export and sharing list first (they feed the summary), then erasure without undo, then the request queue.


## 8. Next step

A new structure touches links, tests and copy. Before any change:
1. Confirm DPDP scope with legal, and check the official Act text for sections 11 and 12.
2. Write the redirect map from section 6.
3. Build the five areas behind the current pages, then remove the old pages once links point to the new ones.

## 9. Status after the change (23 Oct 2026)

Built:
- Navigation in five areas, named by job: Workspace, Team and approvals, Sources, CRM, Credits and plan, Me. Salesforce admin stays a locked group for members.
- Sending and CRM sync are hidden from the nav. Their routes still open, so links from Sequences keep working.
- API and webhooks is out of the nav. Its old link lands on Workspace. The MCP panel no longer renders.
- Usage is part of Credits and usage. Old usage links open it.
- Delete workspace removed.
- Team copy: org facts are for managers and admins.
- Plan benefits: Dashboards, SSO and two-way CRM sync removed from the cards.
- Memory: forgetting needs a second click and clears the text. There is no Undo.
- Data and privacy: "Download my data" saves what Raya remembers about the person as a JSON file. Forgotten items are left out.

Not built yet:
- Plan FAQ still says new runs stop when credits run out, while the table says $0.01 per run beyond credits. The pricing decision comes first.
- Erasure clears the text in the store, but the memory items are derived from state. A purge across all stores is still open.
- The summary of who received the data (section 7a) is not shown.
- Enrichment is still listed. Its meaning is not defined in the app.
- 23 Oct: shared workspace credits, priority support, GTM engineer and forward-deployed engineer removed from the cards. Pro shows a dedicated account manager in place of the customer success manager.

## 10. Calls taken (23 Oct 2026)

1. **Runs beyond credits.** Runs stop at zero credits. Top-ups cost $1 per 100 credits. The per-run charge is removed. This matches the FAQ and avoids surprise bills. Basis: the app already caps spend (journey cost ceiling, run caps per account).
2. **One unit for all plans.** Starter is $267 per workspace per month (3 users at $89), with 300 credits (3 seats at 100). Largest teams pay the same as before. A solo user now pays $267 instead of $89. This is a price rise for small teams and needs a decision on whether to keep it.
3. **Enrichment removed** from Growth. The app has no definition for it.
4. **Forgetting** marks the memory as forgotten and drops Raya's stored text. It does not delete the source record (email, call, CRM). The earlier claim that text was cleared in every store was wrong: derived text remains in the source until the source changes.
5. **Who received your data.** Not shipped. Model and hosting providers are not confirmed in the app, so the list cannot be written yet. Gate: confirm processors with legal and vendor contracts.
6. **Notebook** deleted with its stylesheet. Dead Notebook selectors remain in theme.css and should be removed in a cleanup pass.

## 11. Built (23 Oct 2026)

- **Seven sections** in the nav: Workspace, People and approvals, Connections, CRM setup, Plan and credits, Account, Your data.
  Pages inside a section show as tabs. Every page keeps its route, so old links still open it.
- **Setup steps** on the Workspace page: connect email, choose who approves writes, pick a plan. Done steps stay visible.
- **Admin pages** show as tabs for admins only. Members see only the pages they can use.
- **Today approval test** now checks the approved value in the record's history, not the screen text. The records suite passes 109 of 109.
