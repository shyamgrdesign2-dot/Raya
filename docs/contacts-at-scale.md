# Contacts at scale

19 Oct 2026. For the backend engineer. Status: proposal. The prototype does all of this in the browser on sample data; this note says what changes when a workspace has 50,000 contacts or more.

## What the prototype does today (verified 19 Oct)

| Area | Prototype | Checked |
|---|---|---|
| Table | 1 page in the DOM (25 to 250 rows), pager, select all matching, batch bar | 2,400 rows: 50 rendered, 48 pages |
| Import | CSV in the browser: parse, match columns, validate, dedupe by email, link to accounts | 520-row file: 500 new, 10 duplicates skipped, 10 invalid with reasons |
| Search | Every word must match name, title, company, email or location. Deferred, so typing never waits on the list | "vp acme" on 508 contacts: 22 rows |
| Segments | Saved descriptions, re-read on every view | Up to a few thousand rows in the browser |

Past about 10,000 contacts, the browser approach stops being fast. Everything below moves to the server.

## 1. Read path: the server pages, filters and searches

- `GET /contacts?segment=&q=&status=&fit=&email=&source=&account=&sort=&cursor=&limit=50`. Cursor pagination on (sort key, id), never offset, so page 900 costs the same as page 1.
- Returns `{ rows, next_cursor, total_estimate }`. The pager shows "about 48,200" when the count is an estimate.
- Postgres: `pg_trgm` GIN index on a generated `search_text` (name, title, company, email, location) for typo-tolerant search. B-tree indexes on `(workspace_id, source)`, `(workspace_id, status)`, `(workspace_id, account_id)`.
- Debounce search 250 ms on the client and cancel the previous request.
- Select all matching sends the filter, not the ids: `POST /contacts/bulk { filter, action }`. The server applies the action to whatever matches when it runs.

## 2. Segments compile to queries

- A segment stays words ("decision makers not contacted yet"). The server compiles the words to a SQL filter with the same rules as `segments.js`, and caches the count for 5 minutes.
- Later, a model can replace the word rules. The contract does not change: words in, filter plus "Raya reads this as" chips out.

## 3. Import is a background job

1. Upload goes straight to object storage (signed URL). Limit 100 MB or 500,000 rows per file.
2. A worker parses in streaming chunks of 5,000 rows. The UI shows progress: rows read, new, duplicates, errors.
3. Column matching runs on the first 50 rows before the job starts, so the user confirms it first.
4. Dedupe by normalised email (lowercase, trimmed). Without an email, by name plus company domain, flagged "possible duplicate" for review, never merged silently.
5. Account linking uses entity resolution (`../../mavis/20-system-architecture.md` section 4): company name, then email domain, never free-mail domains.
6. Writes in batches with an import id on every row, so a whole import can be undone in 1 click.
7. When the job finishes: a notification, the error file to download, and Contacts filtered to that import.

## 4. Limits and safety

- Every imported email starts unverified. The send check (mailguard) runs before any email leaves.
- Imported people are never enrolled automatically. A journey always goes through the start confirm.
- Rate limits: 1 running import per workspace, 10 per day `<TBD: confirm with backend>`.
- The do-not-contact list is checked at import and again at send.

## Open questions

1. Do we update existing contacts from an import (fill blanks), or only skip? The prototype only skips.
2. Should a CRM-connected workspace write imported contacts back to Salesforce? If so, it goes through the write rules and approvals.
3. Retention of the uploaded file: delete after the job, or keep 30 days for audit `<TBD: decide>`.
