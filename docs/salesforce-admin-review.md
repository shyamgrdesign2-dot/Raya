# Raya through a Salesforce admin's eyes

Draft, 15 Oct 2026. Product design review of the Raya app prototype. Recommendations are Proposed until the founder approves them.

## TL;DR

Raya is designed for the rep. The person who decides whether Raya touches the org is the Salesforce admin, and today the app gives them nothing to say yes to. They cannot see what Raya reads or writes, cannot scope it, cannot test it in a sandbox, cannot audit it and cannot switch it off. Add 1 admin surface (Admin console) and make every write-back reviewable, scoped and reversible. Reps keep the simple app.

## Who the admin is and what they fear

- Owns data quality, security and the org's limits. Answers to RevOps and IT.
- Fears: a tool writing junk into Opportunity fields, breaking validation rules or flows, burning API limits, seeing data it should not (field-level security), creating duplicates, and changes nobody can trace or undo.
- Wins: fewer stale records, clean next steps, CRM hygiene without chasing reps.

## What the admin hits today (gaps)

| Area | Today in Raya | Admin reaction |
|---|---|---|
| Connect Salesforce | Any user connects with their own login, pick-1 CRM | "Who approved this? Which user does it run as?" |
| What Raya can see | Scope chips: Accounts, Contacts, Leads, Opportunities, Tasks | "Which fields? Does it respect field-level security?" |
| Write-back | 1 toggle per connector | "Which objects and fields? On whose records?" |
| CRM updates | Review queue per rep | "Can I see every change Raya made across the team?" |
| Stages, owners, picklists | Fixed demo stages and names | "My org has its own stages and record types" |
| Testing | None | "I test everything in a sandbox first" |
| Limits | None shown | "How many API calls a day?" |
| Turning it off | Disconnect per user | "I need 1 switch that stops all writes now" |
| Users and roles | Everyone is the same | "Who can hire teammates, approve writes, connect apps?" |

## Recommendations

### 1. Admin console (new, for admins only)
A Settings group "Admin" visible to users with the Admin role:
- **Org connection:** connect Salesforce once for the workspace with an integration user (Connected App), environment switch Sandbox / Production, last sync, API calls used today against the org's daily limit.
- **Access:** which objects and fields Raya can read and write, per object, defaulting to read-only. Respect field-level security and sharing of the integration user.
- **Field mapping:** stage picklist to Raya stages, owner mapping (Salesforce users to Raya users by email), record types, required fields Raya must fill or skip.
- **Write rules:** what teammates may write (Next Step, Close Date, Stage, Contact Roles, Tasks), with "needs approval from" per field (the rep, a manager, or the admin).
- **Kill switch:** "Pause all writes to Salesforce" at the top. 1 click, logged, visible to every user as a banner.

### 2. Audit log
Every read batch and write Raya made: who approved it, which teammate, which record, field, old value, new value, time, Salesforce response. Filters by teammate, user, object. Export CSV. Undo for a single write where Salesforce allows it.

### 3. Approvals that scale beyond the rep
- Review keeps working for the rep. Add a team view for managers and admins: all pending CRM updates across the team.
- Policy per field: auto-apply low-risk fields (Next Step text) after earned trust, always ask for Stage and Amount.

### 4. Sandbox first
Onboarding for admins starts in a sandbox: connect, run 3 teammates on sample records, read the audit log, then promote to production. A "This is a sandbox" banner while connected to one.

### 5. Roles and permissions in Raya
Admin, Manager, Member. Admins connect the org and set rules. Managers approve team updates and hire shared teammates. Members hire personal teammates and approve their own drafts. Settings > Team members shows roles.

### 6. Data hygiene as a feature the admin buys
Arjun (RevOps) and the CRM Admin jobs report to the admin: duplicates found, stale opportunities, missing next steps, each as a proposed fix batch that goes through the audit log. This is the admin's reason to champion Raya.

### 7. Trust copy where the admin looks
On the connect sheet and the Admin console: "Raya runs as your integration user. It only reads the objects and fields you allow. Every write needs approval and is logged." Plain, 1 place, no marketing.

## What changes in the current screens

| Screen | Change |
|---|---|
| Connectors | Salesforce row shows "Connected by your admin" for members; Manage opens a read-only view for members, full controls for admins |
| ConnectSheet | For CRMs: "Ask your admin to connect" path for members (exists as admin approval, make it the default for Salesforce) |
| Review | Tab "Team" for managers and admins |
| Settings | New "Admin" group: Org connection, Access, Field mapping, Write rules, Audit log, Roles |
| Teammate chat | A write to Salesforce shows the field, old to new value, and "Needs approval" inline |
| Global banner | "Writes to Salesforce are paused by your admin" when the kill switch is on |

## Decisions (founder chose the defaults, 15 Oct 2026)

1. Buyer: the sales leader buys, the Salesforce admin approves. The Admin console ships in v1.
2. 1 integration user per workspace (Connected App). Reps never connect Salesforce themselves; members see "Connected by your admin".
3. No managed package for now. Raya-only data stays in Raya; per-org custom fields only when a customer asks.
4. Every write to Salesforce needs approval. No field auto-applies, earned trust or not.

Evidence note: Salesforce concepts named here (Connected App, integration user, field-level security, sandbox, API request limits, permission sets) are standard platform features. Per-org limits and behaviour must be checked against the customer's org. Nothing above has been tested with a real admin. `<TBD: 3 admin interviews>`.
