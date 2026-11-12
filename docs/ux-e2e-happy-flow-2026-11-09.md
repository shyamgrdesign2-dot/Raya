# UX end-to-end happy flow, 9 Nov 2026

Test: `tests/e2e-ai-happy.test.mjs`. Run: `BASE=http://localhost:5175/ node tests/e2e-ai-happy.test.mjs`.
Screenshots: `tests/.artifacts/e2e-happy/` (1440 wide, plus `phone-*.png` at 390).

## Result

2 runs on the dev server, same result both times: **58 of 67 checks pass, 0 console errors.** The 9 fails are product problems, not selectors.
Every action showed feedback in 12ms to 46ms, so responsiveness passes everywhere. Nothing scrolls sideways at 1440 or 390.

## Fixed the same day

After the fixes: **67 of 67 checks pass, 0 console errors.** `flows-work` still passes 86 of 86.
1. Sidebar meeting card: shows only with a calendar on record, or a meeting an agent booked. Open brief opens the meeting it names.
2. Meetings: each calendar meeting is the Meetings page's meeting, same title, time and length. The link used to match by seed key, and the keys meant different meetings.
3. Prep answer: lists today's meetings with times, names the next one, and has Open brief.
4. Undo: the approve toast and each approved Activity row have Undo, 1 click. The field goes back to the value it replaced, logged as yours. It refuses if the field changed again since.
5. An edited approval reads "You edited Raya's suggestion and set ...".
6. A rejected suggestion shows on its record, with Bring back.
7. Job page: "Last run: before this log" and "5 earlier runs were before Raya kept outputs", not "No runs yet" beside "Runs 5".
Test changes: the undo step uses the new Undo; the edit check reads the new wording; the rejection check opens the record the suggestion was for (Limon company).
Not done: problems 8 to 11 below.

## The journey as run

Steps 1 and 2 run as a brand-new account. Steps 3 to 7 run on the seeded demo workspace, because a new account has no deals, approvals, meetings or runs to act on. The sample-deals answer in step 2 offers no changes to approve, so a new user cannot reach step 3 on their own.

| Step | What the test did | Result | Evidence |
|---|---|---|---|
| 1 Sign in | Start free with Google, land on Home | 5 pass, 1 fail | `step1-home-new-user.png`, `step1-new-user-meeting-card-opens.png` |
| 2 Ask | "Which deals are stalled?", then Try on sample deals | 8 pass | status 37ms, answer 1,120ms; sample run 31ms, result 2,438ms. `step2-*.png` |
| 3 Propose | "Research Acme Corp": email draft waits; Decline, then Undo | 7 pass | status 35ms, draft 4,320ms. `step3-proposal-waits.png` |
| 4 Approvals | Drawer: approve Acme close date, edit Northstar next step, reject Limon next step; open each record | 15 pass, 3 fail | drawer 46ms, approve 26ms, 13 waiting to 10. `step4-*.png` |
| 5 Meeting | Ask for prep, Today vs Meetings, open the brief, queue the follow-up | 8 pass, 2 fail | prep answer 1,124ms, brief 36ms. `step5-*.png` |
| 6 Agent | Run now on Weekly Forecast; dry run of an automation | 6 pass, 1 fail | Running 12ms, output 4,222ms; dry run 933ms. `step6-*.png` |
| 7 Undo | Restore the Acme close date from field history | 5 pass, 2 fail | 4 clicks. `step7-*.png` |
| 8 Phone, whole flow | Same screens at 390; sideways scroll at 1440; console errors | 4 pass | `phone-*.png` |

## What works

- Every AI write waits. The draft card says "Waits for you" and saves nothing. The drawer says "Nothing changes until you approve."
- Every waiting change shows the quote, who said it and when. All 10 drawer rows have Approve, Edit and Reject.
- Approve, edit and reject each land once. The drawer count drops by exactly 3 after 3 decisions. Today's card matches the drawer.
- The approved record shows the new value, "approved by you", and a field history with the source email and quote.
- The meeting brief cites its sources and offers Send agenda and Draft a note. The follow-up draft goes to Approvals and sends nothing.
- The sample run is labelled "Sample deals. Not your pipeline." Each flagged deal cites an email, meeting or CRM field.

## UX problems, ranked by impact on a first-time user

**1. A new user sees a meeting they do not have, and its button opens a different meeting.**
Route: sidebar on every page, then `#/meetings/~EVRAYA000000014DA`.
A new account with 0 apps connected and 0 bookings sees "Acme Corp, Security review prep, Live now, Open brief". Open brief opens "Northstar pilot check-in".
Fix: show the card only when a calendar is connected, and open the meeting the card names.

**2. "Prep me for my next meeting" is a dead end.**
Route: `#/chat/<id>` from Home.
The answer is "You have 2 meetings today." No brief, no link, no button besides copy and feedback.
Fix: answer with the next meeting's brief, or an Open brief button.

**3. Today and Meetings show different meetings.**
Route: `#/today` vs `#/meetings`.
Today lists "Acme Corp, Security review prep" at 11:00 and "Limon Industries, Proposal walk-through" at 15:30. Meetings lists neither. Its next meeting is "Acme security review prep" today at 16:00.
Fix: read both pages from 1 meeting source.

**4. Undoing an approved change takes 4 clicks and is hard to find.**
Route: approve toast, `#/activity`, `#/crm/deals/006RAYA00000001YDA`.
The toast says "Close date updated." with no Undo. Approved rows in Activity have no Undo. The only path is field History, Restore, Suggest restore, then Approve. The restore card repeats the original quote ("Procurement needs 2 more weeks") as its reason.
Fix: put Undo on the approve toast and on each approved Activity row, applied in 1 click.

**5. An edited approval is credited to Raya.**
Route: `#/crm/deals/006RAYA00000003YDA`.
Activity reads "Raya changed Next step ... to Send pricing and a CFO summary to Maya by Friday, approved by you". Those were the user's words, not Raya's.
Fix: say "You edited Raya's suggestion and approved it".

**6. A rejected change leaves no trace on the record.**
Route: `#/crm/deals/006RAYA00000002YDA`.
After rejecting the Limon next step, the deal page shows nothing. Only `#/activity` lists it, with Bring back.
Fix: add "You rejected ..." to the record's Activity, with Bring back.

**7. The job page contradicts itself before the first run.**
Route: `#/agents/a/agt_0000000000RAYASEED00000007/settings`.
It shows "Runs 5", "Last run Not recorded" and "No runs yet." on the same screen.
Fix: compute all 3 from the same run list.

**8. Internal routing shows in answers.**
Route: `#/chat/<id>` after "Research Acme Corp".
The answer opens with "Chief of Staff sent this to Meeting Coordinator". A first-time user does not know these roles, and a meeting role doing company research reads oddly.
Fix: show the task ("Researching Acme Corp"), not the hand-off.

**9. Home's headline does not say what Raya does.**
Route: `#/home`, new user.
The check passes only on the setup card line "Raya sets up your CRM from where you are." The headline is "Morning, Ben. What should we work on?"
Fix: 1 line under the headline that says what Raya does with your deals and inbox.

**10. The dry run reads like a charge.**
Route: `#/automations/a1`, Test tab.
It shows "9 credits this run". The balance stayed at 98.
Fix: "A live run costs about 9 credits".

**11. The toast covers the Ask pill.**
Route: `#/crm/deals/006RAYA00000001YDA`, seen in `step7-after-undo.png`.
"Close date updated." sits on top of the Ask bar at the bottom.
Fix: lift toasts above the Ask pill.

## Not tested

- Approve and send in chat: Decline and Undo were tested instead, so the test does not send an email.
- Edit inside the chat draft card: edit was tested in the Approvals drawer.
