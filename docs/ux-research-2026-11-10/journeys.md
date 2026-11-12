# User journeys: Deals, Events, Companies

10 Nov 2026. 9 journeys, 3 per module. Clicks count from the sidebar and exclude typing. Each ends with where it breaks today.

People: **AE** (owns deals), **Sales manager** (runs the pipeline), **SDR** (works leads), **Event marketer** (runs shows).

## Deals

### D1. AE: log a call and move the deal to the next stage

1. Deals (1), the deal card (2).
2. Notes tab (3), type, Add note (4).
3. Stage property (5), pick the stage (6).
4. The gate asks for empty fields (7, 8).

8 clicks. **Breaks:** there is no "call" activity type, so a call is written as a note. Logging calls exists only in the old Opportunities page, which nothing reaches.

### D2. Sales manager: find deals at risk this week

1. Home: the "Closing in 30 days" card shows At risk chips (0 clicks).
2. Or Deals (1), the "Closing in 30 days" view (2).

2 clicks. **Breaks:** there is no At risk filter or view. The card's header opens the unfiltered board. 30 days is not this week.

### D3. AE: close a deal as lost, with a reason

1. Deals (1), drag the card to Closed Lost, or use Move to (2, 3).
2. Pick the reason (4), Move (5).

5 clicks. **Breaks:**
- The reason is saved but never shown again.
- There is no Reopen.
- Approving a Raya suggestion that sets Closed Lost skips the reason entirely (no stage gate on approve).

## Events

### E1. Event marketer: plan an event and invite the right accounts

1. Events (1), New event (2), fill, Add event (3).
2. Pick who to invite (4), Pick all High (5), Draft invites (6), Send for approval (7).
3. Review (8), approve in the drawer (9+).

9+ clicks. **Breaks:**
- The invite list needs the city to match a known region, or it is empty.
- The Reminder step says "Raya drafts it then". Nothing drafts it.
- Registered can only be set by hand in the Attendance grid.

### E2. AE at the booth: import leads the same day, follow up within 48 hours

1. Events (1), the event (2), Import booth leads (3).
2. Scanner (4), file (5), Match to the CRM (6), Add leads (7).
3. Follow up (8), Pick the best 20 (9), Draft (10), Send for approval (11).
4. Review (12), approve (13+).

13+ clicks. **Breaks:**
- A new booth lead is never added to the CRM as a person or lead.
- Nothing enforces 48 hours. No Home nudge after the event.
- A reply or meeting is logged by hand. A booked meeting is not put on the calendar.

### E3. Event marketer: show what the event returned

1. Events (1), a Done event (2), Results (3).

3 clicks. **Breaks:**
- Sourced stays "–" until a rep logs a reply or meeting and approves Raya's suggestion.
- A deal created before the event day is never suggested.
- The Events list compares influenced pipeline only. Won counts influenced deals only.

## Companies

### C1. AE: prepare for a call with a company

1. Companies (1), the company (2).
2. Header and Overview: deals, people, meetings.
3. The meeting brief is not reachable from Overview (meeting rows are not links). Meetings tab (3), the meeting (4), Open brief (5).

5 clicks. **Breaks:**
- No "Prep for call" on the company.
- Agent runs on the Overview are not links.
- The Notes card shows only the last note.

### C2. SDR: turn a qualified lead into a deal

1. Companies (1), Leads tab (2), the lead (3).
2. Convert to deal (4), Convert (5). Lands on the new deal.

5 clicks. **Breaks:**
- A lead from an outbound run or a booth cannot enter this flow.
- The lead page has no header, emails or meetings (a lead has no company link).
- The company match is exact name only.
- The new deal is saved to the browser store: it is missing from search and Home.

### C3. AE: find everyone at a company and who the champion is

1. Companies (1), the company (2). The People tree shows title, deal role and last contacted.
2. Stance (Champion) is not in the tree. Open each person (+2 per person).

2 clicks, plus 2 per person. **Breaks:**
- No stance in the org tree.
- People added or imported in Raya are missing from the tree (it reads seed contacts only).
- Searching a person's name lands on the company.

## Click summary

| Journey | Clicks | Fixes that cut it |
|---|---|---|
| D1 Log a call, move stage | 8 | Log call action on the deal, stage in the header |
| D2 Deals at risk | 2 | At risk view, card opens it |
| D3 Close lost | 5 | Same, plus reason shown and Reopen |
| E1 Plan and invite | 9+ | Region fallback, reminder drafted |
| E2 Booth follow-up | 13+ | Leads into CRM, 48-hour nudge on Home |
| E3 Results | 3 | Sourced without manual logging |
| C1 Call prep | 5 | Prep on the company, meeting rows as links |
| C2 Lead to deal | 5 | 1 lead list, deals in the main store |
| C3 Champion | 2 + 2 each | Stance in the org tree |
