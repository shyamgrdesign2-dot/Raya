# Raya: data model

For the engineers building Raya, and the founder. Built 13 Oct 2026 (section 7).
Salesforce facts come from the Object Reference, Winter '27 (API 68.0). Sources and read dates are in section 8. Anything not confirmed in an official source reads `<TBD: verify>`. Items marked "Proposed" are this doc's suggestions.

## 1. Why Salesforce-shaped

Most target customers run Salesforce. Records that already carry Salesforce object and field API names sync as a copy, with no translation layer. Other CRMs translate into the same shape on import (section 6).
Raya-owned objects keep camelCase fields and prefixed ids, so CRM data and Raya data never look alike.

## 2. Objects

Decisions already made:
- CRM objects use Salesforce API field names exactly: `Id`, `Name`, `AccountId`, `OwnerId`, `StageName`, `Amount`, `CloseDate`, `NextStep`.
- CRM ids are 18-character case-safe Salesforce ids with the real 3-character key prefix. Store and compare all 18 characters exactly. To join a 15-character id, compare the first 15 characters, case-sensitive.
- Built: prefixes still `<TBD: verify>` (Task, Event, Note, both history objects, OpportunityStage, AccountContactRelation and others) use a placeholder in seed and temporary ids: `~` + 2 letters (`PLACEHOLDER_PREFIX` in `src/model.js`, e.g. Event `~EV`). `~` is outside base 62, so a placeholder never equals a real prefix.
- People split in 2. Contact sits at a known Account (`AccountId` set). Lead has no `AccountId` field. It holds `Company` as text until converted (section 3).
- Meetings become Event. Calls become Task. Sent emails become EmailMessage or Task (section 5). Owners become User. Deal roles become OpportunityContactRole.
- Raya objects use prefixed ULID ids and camelCase fields. They point at CRM records with `whoId` and `whatId`, the way Task and Event do.

Built: Raya-only attributes on a CRM record sit under 1 `raya` key (`Account.raya.fitScore`). Write-back is simulated. When built, it sends writable Salesforce fields only, never `raya`, and sends contact roles and activity as their own records. Decided: a `raya` field that must reach Salesforce maps to a per-org custom field (nothing to build now). Custom field API names end in `__c`. The name per org is `<TBD: verify>`.

| Object | Source | Prefix | Key fields | Links |
|---|---|---|---|---|
| Account | CRM | 001 | Name, Website, Industry, NumberOfEmployees, Type, BillingCity, BillingState, BillingCountry, AnnualRevenue, LastActivityDate | OwnerId -> User, ParentId -> Account |
| Contact | CRM | 003 | FirstName, LastName (required), Name (read-only), Title, Email, Phone, MobilePhone, MailingCity, MailingState, LeadSource, HasOptedOutOfEmail | AccountId -> Account, OwnerId -> User |
| Lead | CRM | 00Q | FirstName, LastName and Company (required), Title, Email, Website, Industry, NumberOfEmployees, City, State, Status, LeadSource, IsConverted | ConvertedAccountId, ConvertedContactId, ConvertedOpportunityId, OwnerId. No AccountId |
| Opportunity | CRM | 006 | Name, StageName, CloseDate (all required), Amount, NextStep (255 chars), Description, Probability, ForecastCategoryName, IsClosed and IsWon (set only via StageName), LastStageChangeDate, PushCount | AccountId -> Account, OwnerId -> User |
| OpportunityContactRole | CRM | 00K | Role (picklist), IsPrimary (1 per opportunity) | OpportunityId, ContactId |
| OpportunityStage | CRM | `<TBD: verify>` | ApiName, MasterLabel, DefaultProbability, ForecastCategoryName, IsClosed, IsWon, SortOrder. Read-only | StageName to ApiName or MasterLabel: `<TBD: verify>` |
| OpportunityHistory | CRM | `<TBD: verify>` | StageName, Amount, CloseDate, Probability, ForecastCategory, PrevAmount, PrevCloseDate. Read-only | OpportunityId |
| OpportunityFieldHistory | CRM | `<TBD: verify>` | Field, OldValue, NewValue, DataType. Read-only. Both history objects carry system CreatedDate, CreatedById. Raya reads them, never writes them | OpportunityId |
| User | CRM | 005 | FirstName, LastName, Name (read-only), Email, Title, IsActive, TimeZoneSidKey | ManagerId -> User |
| Task | CRM | `<TBD: verify>` | Subject, ActivityDate (due date), Status, TaskSubtype, Description, Priority, IsClosed, CompletedDateTime, CallType, CallDurationInSeconds | WhoId, WhatId, OwnerId, AccountId (derived) |
| Event | CRM | `<TBD: verify>` | Subject, StartDateTime, EndDateTime, DurationInMinutes (int), IsAllDayEvent, Location, Description, ShowAs | WhoId, WhatId, OwnerId |
| EventRelation | CRM | 0RE | Status, IsInvitee | EventId, RelationId -> Contact, Lead or User |
| EmailMessage | CRM | 02s | Subject, TextBody, HtmlBody, FromAddress, ToAddress, MessageDate, Status (3 = Sent), Incoming, ActivityId (auto-created for non-case email) | RelatedToId (WhatId role) |
| EmailMessageRelation | CRM | `<TBD: verify>` | RelationType, RelationAddress | EmailMessageId, RelationId -> Contact, Lead or User |
| Note | CRM | `<TBD: verify>` | Title, Body (32 KB), IsPrivate | ParentId (polymorphic), OwnerId |
| Case | CRM | 500 | CaseNumber, Subject, Status, Priority, IsClosed, IsEscalated | AccountId, ContactId |
| Contract | CRM | 800 | StartDate, ContractTerm (months), EndDate (read-only, StartDate + ContractTerm), Status | AccountId |
| AccountContactRelation | CRM | `<TBD: verify>` | Roles (multi-select picklist), IsActive | AccountId, ContactId |
| Agent, Teammate, Run, Draft, Review item, Signal, Brief, Chat, Message, Connection, Keep, Column, Change, EmailThread, TeamThread, Handoff, Doc | Raya | agt_ run_ drf_ rvw_ sig_ brf_ cht_ msg_ cxn_ kep_ col_ chg_ thr_ hof_ doc_ | Section 4 | whoId, whatId, typed Raya ids |
| Sequence, Enrollment | Raya | seq_ enr_ | Section 5 | whoId, whatId |

Not modelled now: Campaign (701) and CampaignMember (`<TBD: verify>`), attribution only. OpportunityLineItem (`<TBD: verify>`), only if we forecast by product. Lightning orgs keep notes as ContentNote, linked by ContentDocumentLink (ContentDocumentId, LinkedEntityId). Seed ids: hand-written constants in data.js. Prefix + 12 base-62 characters, then a 3-character suffix that encodes the case of the first 15 (Field Types page). The suffix algorithm has no official source yet (`<TBD: verify>`), so seed ids never go to Salesforce. Code never reads meaning past the prefix. The object type comes from a prefix map built on connect from REST describeGlobal `keyPrefix`. The decoder article says it is not updated every release.

## 3. Polymorphic links

| Field | On | Points to | Rule |
|---|---|---|---|
| WhoId | Task, Event | Contact or Lead | 1 person. With Shared Activities on, WhoId is the primary and the rest sit in TaskRelation (0RT) or EventRelation (0RE). WhoCount counts them. |
| WhatId | Task, Event | Non-human record: Account, Opportunity, Campaign, Case, Contract, Order, Asset, Product2, custom objects | 1 record. Task and Event each allow 106 types in API 68.0. |
| AccountId | Task | Derived, read-only | From WhatId when it is an Account, Opportunity, Contract or Account-child custom object. Else from the WhoId Contact. |
| RelatedToId | EmailMessage | Same role as WhatId | EmailMessage.ParentId is for Case only. |
| RelationId | EventRelation, EmailMessageRelation | Contact, Lead or User | 1 row per person. |
| ParentId | Note | Any parent record, required | |

Read an id's type from its prefix. In SOQL, filter with `What.Type IN ('Account','Opportunity')` or use `TYPEOF`.

How Raya objects reuse the rules:
- A person is always `whoId` (Contact or Lead Id). A business record is always `whatId` (Account or Opportunity Id). Lists use `whoIds[]` and `whatIds[]`.
- `accountId` on a Raya object is a cache for filters, derived like Task.AccountId. It is never the source of truth.
- Raya-to-Raya links use typed keys: `agentId`, `runId`, `draftId`, `chatId`, `messageId`, `sequenceId`. No untyped `ref`. Never store a display name as a link.

Lead conversion. Raya has none today: no "convert" in src, and the new-deal form (Opportunities.jsx) only offers Accounts.
- Salesforce converts with `convertLead()`. Required: `leadId` and `convertedStatus`, a LeadStatus value with IsConverted true. Pass `accountId` and `contactId` to merge into existing records. An Opportunity is created unless `doNotCreateOpportunity` is true. New records go to `ownerId`, else the Lead owner. Afterwards the Lead has IsConverted true and its 3 Converted*Id fields set.
- Proposed UI: a Convert action on a Lead row. Match an Account by Website domain, then Company. Raya then moves `whoId` from the Lead Id to the new Contact Id on Drafts, Enrollments and Review items, and sets `whatId` to the Account. What Salesforce does to the Lead's activities is `<TBD: verify>`.

## 4. Raya-owned objects

Ids: prefix + `_` + ULID (26 characters, time-sortable), from `newId(prefix)` in `src/model.js`. Seeded Raya objects use prefix + `_0000000000RAYASEED` + 8 digits. Also built: `rsk_` (deal risk), `stp_` (sequence step).
Every object in this table and in section 5 has `id` and `createdAt`. A seed that never gave a creation time keeps `createdAt` null (`<TBD: source>`): seeded enrollments, New CRO welcome, lead and social signals. Every one but Signal and Message also has `ownerId` (User Id). Risks and steps live inside their parent and carry `id` only. Datetimes are ISO 8601 UTC and end in `At`.

| Object | Prefix | Fields | Links | Was |
|---|---|---|---|---|
| Agent (a job, shown to users as a teammate's job) | agt_ | name, kind (outbound, inbound, custom), status (running, paused), visibility (private, shared), schedule, templateId, prompt, tools[], instructions[] (rules from its chat), sendMode, autopilot, brief, tuning, counts {prospects, sent, replies, meetings, runs} | teammateId, sequenceId, lastRunId | state.agents |
| Teammate (Proposed) | the slug, fixed: gagan, neel, tara, sachin, vad, isha, kabir, meera, arjun, zoya, rohan, naina | name, role, look traits, persona, voice. Fixed content in `src/teammates.js`, never stored. State is derived from its jobs (needs you > working > active > paused) | Agent.teammateId points here. Set on create; old blobs backfill on load (role owner, then kind, then keywords, then gagan) | src/teammates.js |
| Teammate chat line (Proposed) | msg_ | role (user, agent), text, intent, ask (the line 'Which job?' waits on), pickedId (the job picked), lines | teammate id | state.team[id].thread[] |
| Run | run_ | kind (outbound, enroll, job), status, prompt, startedAt, readyAt, approvedAt, decidedAt, output {headline, lines}, leads {found, fresh, qualified, low, held}, skipped [{whoId, why}], dest | agentId, sequenceId, chatId, messageId, draftIds[], eventIds[] | state.outboundRuns, agent.runLog |
| Draft | drf_ | toAddress, subject, body, pitch, status (saved, pending, sent, skipped), step, edited, sentAt, decidedAt, origin (agent, run, enroll, job, meeting, triage, team) | whoId, whatId, agentId, runId, sequenceId, eventId, threadId (triage), teamThreadId and teammateId (team), emailMessageId or taskId (after send) | state.drafts |
| Review item | rvw_ | kind (crmUpdate), field (StageName, CloseDate, Role), value, appliedValue, status (pending, applied, skipped), edited, decidedAt, quote | whatId (Opportunity), whoId (Contact), evidenceId (EmailMessage or Event), teamThreadId (filed by a team thread) | state.updates |
| Signal | sig_ | type, text, nextStep, detectedAt, sourceUrl | whatId (Account), whoId (optional) | SIGNALS, SOCIAL |
| Brief | brf_ | issuedAt, windowFrom, readAt, channels {slack, email} | ownerId | state.brief |
| Chat | cht_ | title, pending | ownerId | state.chats |
| Message (agent thread) | msg_ | role (user, assistant in chats; user, agent in agent.thread), kind (adds triage, slots, booked, doc, help), text, masked ({ card, bank, code, password } counts, on user lines), retry ({ label, text }), lines, jobId, input, result, thought, intent, nextAt, runAt | chatId or agentId, runId, whatIds[], draftIds[], threadIds[], whoId, eventId, docId | chat.messages[], agent.thread[] |
| Connection | cxn_ | app (the APPS display name, e.g. 'Google Calendar'; state.conn is keyed by it), status (connected, admin, expired), accountEmail, connectedAt, lastSyncAt, writeBack, requestedAt, failedAt | ownerId. Tokens live in the secret store, never here. | state.conn, state.connected |
| Keep | kep_ | kind, action, label, sample | whatIds[], draftId or runId, chatId, messageId | state.kept |
| Column | col_ | name, prompt, type (text, bool). Answers sit in `state.answers[AccountId][colId]`, not on the Account. | none | state.columns, state.cells |
| Session | ses_ | via (slack, telegram), device. state.session is this browser's; null when signed out | ownerId | new |
| Invite | ivt_ | name, code, uses, maxUses (5), revokedAt. 3 live links per person (Proposed, `<TBD: source>`). inv_ is Investor | ownerId | new |
| Reminder | rem_ | text (masked), masked, dueAt, status (open, done), nudgedAt, heldForQuiet, doneAt | chatId | new |
| EmailThread (Proposed, derived, never stored) | thr_ (seed) | from, subject, snippet, at, incoming, bucket (needs, draft, fyi), why, reply. Read from the EmailMessage or email Task it points at (`INBOX_THREADS`, `src/inbox.js`) | whoId, whatId, messageId or taskId | new |
| Doc (Proposed, Demo seed) | doc_ | name, kind (pdf, doc, sheet), app (Google Drive, Google Docs), pages [{ n, title, keys[], text }]. Read only, from the `docs` need (Google Workspace) | whatId | new |
| MemoryItem | mem_ | key, tab, source (crm, email, calendar, calls, thread, you; thread items come from state.memory.learned[key] = { key, text, teammateId, threadId, at }), text, status (unconfirmed, confirmed), corrected, mine ('This is mine'), masked, forgottenAt. state.memory.kept[source] = { app, at }: kept after a disconnect. Derived from seed data and connected sources (`src/memory.js`); state.memory keeps only the user's choices and forgotten sources. Id is the seed format from a hash of key | whoId, whatId | new |
| TeamThread (Proposed, 16 Oct 2026) | thr_ (ULID; seed EmailThreads use the RAYASEED format) | title, goal, playbook (brightline, acme, pipeline, free), memberIds[] (teammate slugs, lead first), leadId, accountId, status (asking, working, stopped, done), messages[] (msg_: role user, mate, status, system; k plan, piece, outcome, learn, hire, who, stop, context; from, to, text, lines, options, picked, outcome {kind draft or update, id}, memory), script[] (the scripted steps), step, nextAt, working[], live {from, to, what}. `src/handoff.js` | ownerId, accountId, the draft or review item it filed | state.threads[] (new) |
| Handoff (Proposed) | hof_ | from ('user' or a teammate slug), to, what, credits (RUN_COST when a teammate starts, else 0). Embedded in its thread; Teammates > Runs lists them | TeamThread, CreditLedger entry (jobId 'handoff', teamThreadId) | thread.handoffs[] (new) |
| Change | chg_ | field (Opportunity field, 'created', or null for roles, risks and notes), oldValue, newValue, text, change {type, from, to}. A logged change Raya makes on a deal. Sits in the deal's activity. Never written back | whatId (Opportunity) | system activity rows |
| Plan (Proposed, fixed content) | the slug: starter, pro, team | name, who, allowance (Demo credits), benefits[], popular. Price is `<TBD: pricing>`. In `data.js` PLANS with RUN_COST (1, Demo), LOW_CREDITS (20), CREDIT_PACKS, never stored | Subscription.plan | data.js |
| Subscription (Proposed, simulated) | sub_ | plan, seats, period (monthly, yearly), status (active), simulated. 1 per account, set by Confirm upgrade | ownerId | state.billing.subscription |
| CreditLedger entry (Proposed, Demo) | crl_ | delta (+ or -), balance after, reason (run, plan, topup, auto_topup). Newest first, last 500 | teammateId, agentId or jobId (runs), paymentId | state.billing.ledger[] |
| Payment (Proposed, simulated) | pay_ | kind (upgrade, topup, auto_topup), credits, plan, seats, period, amount (null: `<TBD: pricing>`), status (simulated). No card or bank field exists anywhere | Subscription via plan | state.billing.payments[] |
| Team request (Proposed, Demo) | req_ | plan (team), from, status (requested). Nothing is sent | ownerId | state.billing.teamRequests[] |
| Support request (Proposed, Demo) | tkt_ | topic, message (masked), route (what the user was looking at, when attached), status (sent). Nothing is sent | ownerId | state.support[] |
| AdminSettings (Proposed) | adm_ | 1 per workspace: roles, viewAs (prototype role view, never saved as a role), org {env (sandbox, production), connectedAt, connectedBy, user (integration user)}, access, accessAt, mapping {stages, owners, recordTypes, required, confirmedAt}, rules, paused {on, at, by}, setup {doneAt, test, auditSeenAt}, audit[], queue[], requests[] (arq_), events[] (ade_, admin activity) | connectedBy, by -> User | state.admin |
| Role (Proposed) | none, keyed by User Id | admin, manager or member, in `admin.roles[userId]`. Repeat seed: Ben admin, Taylor Reed manager, rest member. New workspace: its first user is admin. Invite sign-in: member. The last admin cannot step down | User | new |
| AccessRule (Proposed) | none, keyed by object | `admin.access[object] = {read, write, fields: {[field]: {read, write}}}` for Account, Contact, Lead, Opportunity, OpportunityContactRole, Task, Event. Default read on, write off. Write needs read | none | new |
| WriteRule (Proposed) | none, keyed `Object.Field` | `admin.rules['Opportunity.StageName']` = rep, manager or admin (who must approve). Missing means rep. No auto-apply value exists | none | new |
| WriteRequest (Proposed) | wrq_ | status (pending, approved, skipped), approver, op (update, create), object, recordId, recordName, field, oldValue, newValue, edited, decidedAt. Waits in Review > Team | requestedBy, decidedBy -> User, teammateId, reviewItemId | admin.queue[] |
| AuditEntry (Proposed) | aud_ | env, op, object, recordId, recordName, field, oldValue, newValue, result (success, failed; writes are simulated), test, undoOf, undoneBy, undoneAt. Newest first, last 1000 | requestedBy, approvedBy -> User, teammateId | admin.audit[] |

An Event booked from chat (Proposed) is a `tempId('Event')` in state.bookings with WhoId, WhatId and `raya { bookedAt, chatId }`. Connection needs gain `docs` (Google Workspace only); Google Workspace also serves email (pick 1) and calendar. Per-user settings sit on `User.raya`: `org`, `myAccountIds[]` (was state.myAccounts), `brief {time, slack, email}`, `prefs {timezone, currency, quiet {on, from, until}, reach, ownTone, savedAt}` and `channels {slack, telegram: {linked, handle, linkedAt, saidHiAt}}`.
Billing (Proposed) sits on `state.billing { plan, credits, subscription, ledger[], payments[], teamRequests[], autoTopUp {on, threshold, amount} }` (`src/billing.js`). A blob saved before it loads with plan starter, credits 100 (or the old `user.raya.credits`), empty lists and auto top-up off. Every run spends RUN_COST; a run at 0 is blocked. Usage is derived, never stored: runs this month in `state.runs` and chat run messages x RUN_COST. `state.returnTo` is the page a sign-out left. `prefs.notify {drafts, runs, lowCredits}` holds the per-event switches. Admin console (Proposed, 15 Oct 2026, `src/admin.js`): a Salesforce write runs only when Salesforce is connected, write-back is on, Access allows the field and writes are not paused. A rule above the user's role queues a WriteRequest; every write adds an AuditEntry. A blob saved before it loads with Ben as admin, production, kill switch off and read-only access.

## 5. Sequences

What Salesforce offers:
- Sequences are Sales Engagement cadences. ActionCadence and ActionCadenceTracker are API 45.0+. ActionCadenceStep, ActionCadenceRule and ActionCadenceStepTracker are API 48.0+. All prefixes `<TBD: verify>`. Sales Engagement is included in Performance, Unlimited and Einstein 1. Professional and Enterprise pay extra.
- ActionCadence lists no `create()` call. Cadences are built only in the Sales Engagement app. ActionCadenceTracker lists no `create()` either. A tracker appears when a target is assigned. TargetId is a Contact or Lead.
- Targets enrol through the invocable action `assignTargetToSalesCadence` (salesCadenceNameOrId, targetId). Seen only in a Help sample on API v45.0.
- Task.TaskSubtype `Cadence` is internal and cannot be set by hand. `LinkedIn` needs API 56.0+.
- CampaignMember has Status and HasResponded, and no step, schedule or channel fields.

Recommendation:
1. Raya owns Sequence and Enrollment. It works in every edition with no extra licence.
2. Call and LinkedIn steps write back as a Task (TaskSubtype Call or LinkedIn) with WhoId and WhatId. A sent email writes an EmailMessage (Status 3, RelatedToId). Its ActivityId is auto-created for non-case email, so an extra Email Task may duplicate it. Test on a dev org first.
3. Optional mode, only for orgs that already license Sales Engagement: enrol into an existing ActionCadence with `assignTargetToSalesCadence` and read ActionCadenceTracker state. Raya never creates cadences.
4. CampaignMember is for marketing attribution only. Never for sequencing.

| Object | Prefix | Fields | Links |
|---|---|---|---|
| Sequence | seq_ | name, active, steps [{id, channel (Email, LinkedIn, Call), day (from enrolment), mode (auto, manual), subject}], counts {enrolled, replies, meetings}. Steps live here only. Agents stop copying them | ownerId, agentId |
| Enrollment | enr_ | status (active, paused, replied, booked, finished, removed), currentStepId, nextAt, enrolledAt, endedAt | sequenceId, whoId (Contact or Lead), whatId (optional Opportunity), runId, trackerId (optional mode) |

## 6. Other CRMs

Decided import rule: a record from another CRM keeps its native id in `raya.source {crm, objectType, id}`, as a string. Raya mints no Salesforce-shaped Id for it. Write-back reads `raya.source`. Salesforce records keep their real Id. Every native owner id maps to a Raya User by email. Not built: there is no real import yet. Exception in the demo: connecting any CRM (HubSpot, Pipedrive and the rest) imports the same Salesforce-shaped seed deals, with seed ids and no `raya.source`.

| CRM | Account / Contact / Lead / Deal | Deal role | Activity | Native ids | Gaps, and how Raya fills them |
|---|---|---|---|---|---|
| HubSpot | companies 0-2 / contacts 0-1 / leads 0-136 / deals 0-3 | Association labels, USER_DEFINED (default deal-to-contact typeId 3) | calls 0-48, emails 0-49, meetings 0-47, notes 0-46, tasks 0-27 | String, unique per object only | No role picklist: map labels to Role. Ids repeat across objects: key on objectTypeId + id. A lead needs an existing contact. |
| HighLevel | Businesses / Contacts / none / Opportunities | None. 1 contactId per opportunity. Custom associations cover contact-contact and contact-custom object only | Tasks and notes under a contact, appointments, Conversations | Opaque strings | No Lead: a contact with no businessId maps to Lead (Proposed). Business has no industry, size or owner. OwnerId comes from `assignedTo` (a HighLevel user id) on contacts, opportunities and tasks: map via GET /users/. Tasks hang off contacts: Raya sets WhatId. |
| Zoho CRM | Accounts / Contacts / Leads / Deals | Contact_Roles related list | Tasks, Events (shown as Meetings), Calls, Notes | Numeric strings, 19 digits in samples | Closest match. Fetching Notes records is admin-only. |
| Pipedrive | Organizations / Persons / Leads / Deals | Participants, person_id only | Activities (type field), Notes | Integers. Leads are UUIDs | No role: Raya keeps roles. Owner is `owner_id`. A lead needs a person_id or organization_id. Store every id as a string. |
| Attio | companies / people / none / deals | associated_people, no role | Notes, tasks, meetings | UUID | No Lead: people with no company map to Lead (Proposed). Deals are off by default and need an admin. Deal owner is an actor reference (workspace-member). Attio `users` are users of the customer's product. |

## 7. What changed (done 13 Oct 2026)

The plan in this section is built. The screen looks and behaves as before, except the product name, the user's org and email (Raya, ben@raya.ai), ids in URLs and the removed reference-product credits. Open for a lead call: events logged after the migration show the new ids in the Activation metrics event log, a debug panel.

| Area | What changed |
|---|---|
| Files | New `src/model.js`: ids, resolvers by id, display helpers, storage keys, `remapRoute`. data.js, store.jsx, connect.js, calendar.js, time.js and every reader (jobs, outbound, agentChat, brief, metrics, components, pages) find records by id. Text joins left: `companyProfile()`, and the brief's quote opener, which matches a seed email Subject because seed email Tasks carry no WhoId |
| Seeds | Account, Contact, Lead, Opportunity, User, Event, EventRelation, Task, Note, Contract, Case and AccountContactRelation records with Salesforce field names; Raya-only fields under `raya`. `SEED_IDS` maps every old seed id. SEED_VERSION 6 (17 Oct 2026: the pending close date sample moved from Acme to Northstar Bio, Pilot), schemaVersion 2 |
| State | events to `analytics`, updates to `reviewItems`, outboundRuns to `runs` (agent job runs too; lists use `outboundRuns(state)`), cells to `answers`, myAccounts and brief settings to `user.raya`. New: `enrollments`, `idRemap`, `schemaVersion` |
| Raya objects | Prefixed ULID ids. Drafts carry `origin` plus typed ids and are never relabelled on approval. Agents link their sequence by `sequenceId`; steps live on the Sequence only |
| Deals | StageName holds open and closed stages; IsClosed and IsWon follow it. A closed deal keeps the stage it reopens at in `raya.lastOpenStage`. Contact roles and activity (Task, Event, Note) nest on the deal; each is its own record on write-back. Changes Raya logs are Raya Change objects, never written back. The CRM's own OpportunityFieldHistory rows (the seeded OPP_MOVES) are read only. LastStageChangeDate moves when the deal lands on a different open stage, as before, so a deal reopened where it was reads the same |
| Storage | `raya_state_v1`, `raya_cols_<table>`, `raya_handoff_tags`. `migrate()` converts an older build's blob once, writes the new key, then removes the old one. A failed migration keeps the old key and the session never saves |
| Routes | `remapRoute` sends old links (`#/accounts/acme`, `#/opportunities/o1`, `?o=`, `#/meetings/m1`, old agent, sequence, chat, run and booking ids) to the new ids, through `SEED_IDS` then `state.idRemap` |

Decisions and deviations:
- Records Raya creates before write-back get `tempId(type)`: `tmp` + prefix + `_` + ULID, never 15 or 18 characters. The remap after a real sync is not built: sync is simulated.
- 'Champion' stays Raya-only: `raya.role` on OpportunityContactRole and AccountContactRelation, with Role null.
- Sam Whitaker is 1 Contact (CTO, New York) for People, the CTO search and the run. The CEO search keeps its own Lead for him (Co-Founder & CEO, San Francisco), so the default wizard prompt still keeps 6 and rejects 3. That Lead holds no Email; its draft goes to the Contact's address, as before. The 8 invented people in both the CTO and CEO searches stay separate Leads: different titles, no email to merge.
- Leads the simulated searches and the run find are seed Lead records with seed ids, a demo shortcut. A live build gives a found lead a `tempId` until write-back. 'In Salesforce' and the run's write-back are simulated. Noah Brennan (Vantage Freight) and Jada Fox (Orbitline) are Leads with `raya.accountId`, not Contacts as first planned, so the People page keeps 8 rows.
- A blob with no sequences list takes the seeded ones, plus 1 sequence per outbound or inbound agent that kept its own steps. The older build kept those steps on the agent, off the Sequences page.
- Signal times are timestamps relative to page load. A seeded signal's age is read at page load too, so it reads as before all session.
- Unknown values stay null with `<TBD: source>`: past deals' Amount, CloseDate and OwnerId, ContractTerm, seeded open tasks' CreatedDate, Ben's LastName, other users' emails.
- Not built: Enrollment records from an approved enroll batch, an outbound run's approval or the wizard's launch (each only raises the sequence's enrolled count). Replies as incoming EmailMessage records (they stay `run.replies` and SEED_REPLIES). An EmailMessage or Task from a sent draft. Lead conversion. Imports from other CRMs.

Fixed from the inconsistency list: names used as links (owners, attendees, companies, sequences), ids parsed from ids, `draft.source` overwritten on approval, rows with no id, 5 shapes of fit, numbers as strings, mixed date formats, 3 `uid()` copies and the 'c' prefix used 3 ways.

## 8. Sources (all read 13 Oct 2026)

- Salesforce Object Reference, Winter '27, API 68.0: https://developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/ + `sforce_api_objects_<name>.htm` for account, contact, lead, leadstatus, opportunity, opportunitystage, opportunitycontactrole, opportunityhistory, opportunityfieldhistory, opportunitylineitem, user, task, taskrelation, event, eventattendee (EventRelation), emailmessage, emailmessagerelation, note, contentnote, contentdocumentlink, case, contract, accountcontactrelation, campaignmember, actioncadence, actioncadencestep, actioncadencerule, actioncadencetracker, actioncadencesteptracker, custom_objects. Also field_types.htm, system_fields.htm and custom_fields.htm.
- Salesforce SOAP API, convertLead(): https://developer.salesforce.com/docs/atlas.en-us.api.meta/api/sforce_api_calls_convertlead.htm
- Salesforce Help: Entity Key Prefix Decoder (published 30 May 2026) https://help.salesforce.com/s/articleView?id=000385203&type=1, default picklist values (published 1 Jul 2026) https://help.salesforce.com/s/articleView?id=000384457&type=1, object type from id prefix (published 3 Jun 2026) https://help.salesforce.com/s/articleView?id=000388019&type=1
- REST describeGlobal: https://developer.salesforce.com/docs/atlas.en-us.api_rest.meta/api_rest/dome_describeGlobal.htm. SOQL polymorphic keys: https://developer.salesforce.com/docs/atlas.en-us.soql_sosl.meta/soql_sosl/sforce_api_calls_soql_relationships_and_polymorph_keys.htm
- Sales Engagement: https://help.salesforce.com/s/articleView?id=sales.hvs_setup_assign.htm&type=5 and https://help.salesforce.com/s/articleView?id=sales.hvs_cadences_auto_add_targets.htm&type=5
- HubSpot: https://developers.hubspot.com/docs/guides/crm/understanding-the-crm, https://developers.hubspot.com/docs/guides/api/crm/associations/associations-v4, https://developers.hubspot.com/docs/guides/api/crm/objects/leads
- HighLevel: https://github.com/GoHighLevel/highlevel-api-docs, `apps/` businesses, contacts, opportunities, associations and users .json (official OpenAPI specs, last commit 19 Jun 2026), https://marketplace.gohighlevel.com/docs/
- Zoho CRM: https://www.zoho.com/crm/developer/docs/api/v8/get-records.html, https://www.zoho.com/crm/developer/docs/api/v8/get-contact-roles-of-a-specific-deal.html, https://www.zoho.com/crm/developer/docs/api/v8/modules-api.html
- Pipedrive: https://developers.pipedrive.com/docs/api/v1/Deals, https://developers.pipedrive.com/docs/api/v1/Leads, https://developers.pipedrive.com/docs/api/v1/Activities
- Attio: https://docs.attio.com/docs/standard-objects/standard-objects, https://docs.attio.com/docs/standard-objects/standard-objects-deals, https://docs.attio.com/docs/standard-objects/standard-objects-users, https://docs.attio.com/docs/attribute-types/attribute-types-actor-reference, https://docs.attio.com/llms.txt

## 9. Open questions

Decided 13 Oct 2026: records Raya creates before write-back get a temporary id and are remapped after sync. Raya-only fields that must sync become per-org custom fields (nothing to build now). 'Champion' stays Raya-only in `raya.role`. Other CRMs keep their native ids in `raya.source`, with no minted Salesforce ids.

1. Prefixes for Task, Event, Note, OpportunityStage, the 2 history objects, AccountContactRelation, EmailMessageRelation, CampaignMember and ActionCadence*. The decoder lists only "Activity 007". Run 1 describeGlobal on a developer org before seeding Task and Event ids. Owner: backend.
2. `assignTargetToSalesCadence` inputs and outputs in API 68.0. Only the v45.0 sample was seen.
3. HubSpot deal owner: Owners API id or the users object (0-115)?
4. The 18-character suffix algorithm needs an official source before any seed id could go to Salesforce.
5. Sent email: does a non-case EmailMessage create a Task on its own? Decides EmailMessage only vs EmailMessage + Task.
6. Does Opportunity.StageName join OpportunityStage on ApiName or MasterLabel?
7. On convertLead, what happens to the Lead's Tasks, Events and CampaignMember rows?
8. HighLevel Businesses have no owner. Use the connecting user, or the owner of the newest opportunity?
9. A record from another CRM: what its `Id` holds in Raya (a Raya id or the native id), and how code reads its object type with no Salesforce prefix.
10. The CEO search: merge the 8 people who appear in both searches, or give it its own names? Product call.
11. TeamThread shares `thr_` with the seeded EmailThreads (`INBOX_THREADS`, RAYASEED ids). Rename 1 of them before thread ids reach a server.
