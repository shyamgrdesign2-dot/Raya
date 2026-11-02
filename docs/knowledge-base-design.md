# Knowledge base: design (23 Oct 2026)

Status: proposal. The page in `src/components/KnowledgeBase.jsx` is the prototype. Nothing below is built yet except the 5 facts,
the source list, file upload and the Ask box with usage logging.

## 1. What it is for

Raya learns from the knowledge base. It answers questions and writes drafts and records from it. A person should be able to see,
in one place: what Raya knows, where each piece came from, how fresh it is, and what it was used for.

Four rules, taken from the Rox study and our own rules:

1. Link every item to the account, person or deal it is about. A flat list cannot answer "what do we know about Acme?".
2. Filter what gets ingested. Each source has rules. Automated senders and bulk mail are skipped, as FoundInEmail already does.
3. Answer only from what the asking user may see. No item may leak across people.
4. Show freshness. A source that has not synced recently is shown as stale, never silently used.

Writes stay gated: anything Raya writes from these items goes through approval (Notifications), as now.

## 2. Data model

Three record types. Names are plain so they can go in the UI as they are.

**Source**: where items come from.
- `id`, `kind` (`crm`, `email`, `calendar`, `calls`, `chat`, `file`, `fact`, `external`)
- `provider` (Gmail, Salesforce, Gong, Upload, You, ...)
- `status`: `connected`, `expired`, `not_connected`, `no_connector`
- `lastSyncAt`
- `ownerId`, `scope`: `org` (everyone) or `owner` (only the person who connected it)
- `rules`: list of ingestion rules (section 4)

**Item**: one fact, email thread, call, file or note.
- `id`, `sourceId`, `kind`, `title`, `text` (or passages), `occurredAt`, `addedAt`
- `links`: list of `{ type: 'account' | 'person' | 'deal', id, how, confidence }`
  - `how`: `domain`, `email`, `name`, `manual`. Manual links always win.
  - `confidence`: 1 for a domain or email match, lower for a name match.
- `scope`: inherited from its source. `org` items are visible to all. `owner` items only to the owner.

**Usage**: one row each time Raya reads an item.
- `itemId`, `where` (`ask`, `draft`, `record`, `brief`), `entity` (the account or deal it was used for), `at`
- Today only `ask` logs. Drafts and records must log before "Used in N drafts" can be shown.

Facts stay as today (five fixed keys). They become items with `kind: 'fact'` and `scope: 'org'`, so usage and links work the same way.

## 3. Entity links and the unlinked queue

- Resolve by domain first (`acme.com`), then by email address, then by exact company name.
- Anything that does not match goes into **Needs a link**: a count on the page, and a list with "Link to account" for each item.
- A person can link an item by hand. A manual link is never overwritten by the matcher.
- Account pages (later) show the items linked to that account: emails, calls, files, facts that apply.

## 4. Ingestion rules

Rules are per source, written as plain conditions, not code.
- Email: include threads where a known contact or account is on the thread. Skip automated senders, newsletters and bulk mail.
- Calls: include calls with an external attendee. Skip internal-only calls.
- Files: include anything uploaded. Show "Can't read yet" for unreadable types, as now.
- Facts: always included.

A rule that drops an item records how many were dropped, so the page can say "Skipped 42 automated emails this week".

## 5. Answers and citations

1. Take the question. Find items the asking user may see (section 2, scope).
2. Rank by word match now, by embedding later. Prefer items linked to the account named in the question.
3. Answer from the top items only. Each answer names every item it used, with source and date.
4. If nothing in scope matches, say so and point to **Needs a link** or to the fact to add. Never guess.
5. Log one usage row per item used.

The prototype's Ask box does step 1 with no scope check. That is fine for one user. It must not ship for teams before step 1 is real.

## 6. Permissions

- Each source has a scope. Each item inherits it.
- The Ask box and the drafting code call one function, `visibleItems(user, query)`, so no path can skip the check.
- The prototype has one user, so the check always passes. Mark that in the UI until real accounts exist.
- Rox's governance layer is the model: every AI read goes through one check. We do not yet have a permission model, so this is a required build step before any second user.

## 7. The page

One column, plain words:

1. **About your business**: the five facts, each with its status and its usage line ("Used in 3 answers this week").
2. **Where Raya learns from**: each source with a status and last sync. "Synced 2 hours ago" or "Stale: 9 days" when older than 3 days.
   - Each connected source shows how many items it added and how many it skipped.
3. **Needs a link**: count and list. Hidden when empty.
4. **Your files**: uploads, with Add file.
5. **Ask**: one box. Each answer shows its sources.

Words to avoid on the page: "items", "ingest", "ontology", "graph", "external".

## 8. Build order

1. **Data model and usage log.** Facts and uploads become items with links and scope. Ask logs usage. No connectors. Checks: unit tests on the link matcher and the scope check.
2. **Needs a link and freshness.** Show stale sources and the unlinked queue. Uses the existing sources list.
3. **One real connector**, Gmail or Gong, end to end: sync, rules, links, scope. Only after 1 and 2.
4. **Drafts and records log usage.** Only then the "used in N drafts" line is real.
5. **Real permissions** before a second user.
6. **Retrieval upgrade** (embeddings, or a graph of entity links). Decide after measuring against step 1's word match on real questions.

Not in scope now: LinkedIn, Apollo, Seamless. Each needs its own API terms and data rules.

## 9. Evidence and open questions

Evidence:
- Rox's context-capture article and its "CRM is where context goes to die" article are vendor positioning. Use them for design ideas only.
- Rox's knowledge-graph study ([source](https://www.rox.com/articles/knowledge-graphs-vs-relational-schemas)) is a vendor post. It reports 8.9% vs 99.9% accuracy and 103.6k vs 5.0k tokens on 10 questions from Rox's own production CRM, graded by an LLM judge. Treat as unverified. Do not use the numbers in product copy or sales material.

Open questions for Mothi:
1. Should Ask answer in full sentences (needs a model call) or show the matched passage (no model)? The prototype shows the passage.
2. Who can see an org fact? Everyone in the workspace, or only the people who edit it?
3. How long before a source counts as stale: 3 days, as proposed, or 1?
4. Which connector first: Gmail (email on every account) or Gong (calls, if the team uses it)?
