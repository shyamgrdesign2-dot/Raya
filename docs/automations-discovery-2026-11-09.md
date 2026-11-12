# Automations: discovery and exit points

9 Nov 2026. Suite: `tests/e2e-automations.test.mjs` (run: `BASE=http://localhost:5175/ node tests/e2e-automations.test.mjs`).
Seeded demo workspace, 1 tab, 1440 wide, then 390. Judged against `docs/ia-home-2026-11-09.md`.
Result: 78 of 99 checks pass, 21 fail, 0 console errors, the same on 2 runs in a row. Timings below are from the last run. Screenshots: `tests/.artifacts/e2e-automations/`.

## What counts, and what we found: 15 automations

| # | Automation | Route | Runs when |
|---|---|---|---|
| 1 | Morning brief | `#/brief` | Every day at 8:00 (Brief delivery) |
| 2 | a1 Follow-up draft after external meetings | `#/automations/a1` | A meeting with an external guest ends |
| 3 | a2 At-risk flag | `#/automations/a2` | Every weekday at 8:00 |
| 4 | a3 Weekly pipeline hygiene (paused) | `#/automations/a3` | Every Friday at 16:00 |
| 5 | a4 Trial signups to the CRM (draft) | `#/automations/a4` | A webhook is received |
| 6 | Deal Update (job, "On Home") | `#/team/gagan?job=...05` | Every day at 7:00 |
| 7 | Update Org Chart (job) | `#/team/gagan?job=...03` | Every Monday at 8:00 |
| 8 | CRO Summit RSVP Form Intake (job) | `#/team/tara?job=...04` | A form is submitted |
| 9 | Weekly Forecast (job, paused) | `#/agents/a/...07/settings` | Every Monday at 9:00 |
| 10 | NY AI Startup CTOs (outbound job) | `#/team/sachin?job=...01` | Continuous, 50 sends a day cap |
| 11 | Meeting prep | `#/meetings/<id>` | Before every external meeting |
| 12 | Meeting follow-up drafts | `#/meetings/m1` | After every recorded meeting |
| 13 | Signals | `#/signals` | Job changes, hiring, funding (no schedule shown) |
| 14 | Event follow-ups | `#/events/ev-austin?tab=followups` | A call falls due 2 days after a follow-up with no reply |
| 15 | Morning check-in | `#/settings/notifications` | Every day at 8:00, on Slack |

Sources: Agents > Jobs table (9 rows), `src/data/automations.js` (a1 to a4), Settings > Notifications, Meetings, Signals, Events.

## Per automation

| Automation | Discovery from Home (clicks) | Preview | Output lands | Exits checked | Control |
|---|---|---|---|---|---|
| Morning brief | Priorities "Full brief" (1). Cmd+K "brief" (2). Notifications > Updates > Read (3). Sidebar: none | Publish, Export PDF | The `#/brief` document | Deal, Ask Raya, Open Review: all real, Back returns | Brief delivery: time, In Raya, Slack, Email |
| a1 to a4 | Agents > Jobs > row (3). Cmd+K: 0 hits. Home, Notifications, Settings: none | Test > Dry run, Run now | Approvals (suggestions); runs only on its own Runs tab | Breadcrumb "Automations" goes to `#/agents/jobs`, Back returns | Pause, Resume, Settings limits, History, Pause all in Agents menu |
| Agent jobs (6 to 9) | Agents > Jobs > row (3). Cmd+K "forecast" > Forecast Analyst (2) | Run now | Job page, Agents > Runs, Notifications > Updates | Updates "Open" is real, Back returns to Home | Resume, Steps (trigger) |
| Outbound job | Agents > Jobs > row (3) | Not run | Drafts held in its thread | Not checked | "3 of 3 held ... Nothing sends." |
| Meeting prep | Home meeting title (1) lands on the list, then "Open brief" (2) | Opens on "Open brief" | `#/meetings/m3` | Back returns to the list, not Home | None needed |
| Meeting follow-up | Home meeting > Meetings > past meeting (2) | Send to Approvals | 1 pending draft | "Northstar Bio" link is real, Back returns | Edit, Send to Approvals |
| Signals | Sidebar Signals (1) | Draft email | 1 pending draft, toast with Review | Company link is real, Back returns | None shown |
| Event follow-ups | Sidebar Events > "2 calls due" > Follow-ups tab (3) | Draft follow-ups | Pending drafts | Back button is real | Log call, Meeting booked |
| Morning check-in | Profile > Settings > Account > Notifications (4) | Not run ("Try it" posts to Slack) | Slack | Not checked | Time picker |

## Results with evidence

**Discovery** (PASS at 2 clicks or fewer):
- PASS: brief (1, "Full brief"; the "morning brief is ready" notification opens `#/brief`, Back returns Home), meeting prep (2), meeting follow-up (2), signals (1), Weekly Forecast via search (2).
- FAIL: automations (3, and search "automation", "Follow-up draft", "at-risk" all return 0 hits).
- FAIL: event follow-ups (3), check-in (4), outbound job (3).
- FAIL: `#/automations` redirects to `#/agents/jobs`. The list page with its templates and Pause all banner never shows.
- FAIL: the sidebar "Open brief" goes to `#/meetings/~EVRAYA000000014DA`, a meeting brief, not the morning brief.
- FAIL: Deal Update reads "On Home" in Jobs. Home names no job.

**Understand before turning on:**
- PASS a1: "When a meeting ends with an external guest. About 9 credits a run." 2 steps read "Waits for approval".
- PASS a1 Test: "A dry run shows what would happen. Nothing is written, sent or called."
- PASS a1 Run now: "Runs v3 once, about 9 credits. Changes and drafts wait in Approvals."
- PASS a1 Settings: "Emails always wait for your approval".
- FAIL a1 Settings: "When a limit is hit, runs stop and you get a note in Today." Today no longer exists.
- PASS brief Publish: "They see it as it is now. It does not update after you publish." and "Simulated."
- FAIL brief: the page never says when it comes. The schedule is a button reading "Mon 9 Nov, 08:00". Its tooltip: "Next: tomorrow 8:00, Raya".
- FAIL Weekly Forecast: the prompt says "send it via Slack". The page never says if that waits for approval.
- FAIL Weekly Forecast: paused in the data, but no word says Paused. Only a "Resume" button. The Jobs table State cell is empty.
- FAIL Weekly Forecast thread (`#/team/arjun?job=...07`): opens on "Hey Ben. Good to meet you." It never names the job or its schedule.
- PASS meeting follow-up: "Nothing sends until you approve it in Approvals."
- PASS event follow-ups: "A call is due 2 days after a follow-up with no reply."
- FAIL signals: no words on how often it checks, or if it acts alone.
- PASS check-in: "Your day in 1 message on Slack. Next: tomorrow 8:30."
- FAIL check-in: no line says how it differs from the brief, which also goes to Slack.

**Run or preview** (first feedback target 300ms):

| Action | First feedback | Result |
|---|---|---|
| Brief delivery opens | 37ms | Shows "Next brief", In Raya, Slack, Email |
| Publish opens | 13ms | Names who will see it |
| Export PDF | 24ms | Toast "Print view open. Choose Save as PDF." |
| a1 Dry run | 10ms | Result in 931ms |
| a1 Run live version now | 21ms | Done in 1630ms |
| Weekly Forecast Run now | 27ms | Output in 4231ms |
| Meeting Send to Approvals | 29ms | 1 pending draft |
| Signal Draft email | 13ms | 1 pending draft |
| Event Draft follow-ups | 20ms | Pending drafts |

All under 300ms. All results arrived.

**Output:**
- PASS: Weekly Forecast run shows in Agents > Runs and in Notifications > Updates.
- FAIL: a1 Run now toast says "Done. 2 items wait in Approvals." Only 1 suggestion and 0 drafts were queued.
- FAIL: automation runs never show in Agents > Runs. It reads "2 runs" and names no automation.
- FAIL: Meetings says "3 follow-up drafts" wait. "Open approvals" opens the drawer, and it names no follow-up draft.
- PASS: a failed a1 run says "The mailbox connection timed out. Nothing was drafted. Raya retries once, then stops."

**Exits:** every link out lands on a real page, and Back returns. Checked: brief deal link (`#/crm/deals/006...`), brief Ask Raya (`#/chat/<id>`), Open Review, a1 breadcrumb, Notifications "Open", meeting company link, signal company link, event Back. 1 miss against the IA doc: the meeting title on Home opens `#/meetings`, the list, not that meeting.

**Control:**
- PASS: a1 Pause then Resume from its menu. Toast: "Paused. Nothing runs until you resume."
- PASS: a3 shows Paused. "Pause all automations" sits in the Agents more-actions menu.
- PASS: brief time 8:30 saves. Toast names the next brief.
- PASS: a1 lists 8 past runs. A run opens step by step.
- PASS: no draft was sent during the suite.

**Robustness:** 0 console errors. No sideways scroll at 1440 or 390 on 13 automation screens.

## Problems, ranked by impact on a first-time user

1. **Automations have no front door.** `#/automations`, then Agents > Jobs. 3 clicks, 0 search hits for "automation". Fix: add "Automations" to search, and land `#/automations` on its own list.
2. **The sidebar "Open brief" opens a meeting brief.** Route `#/meetings/~EVRAYA000000014DA`. The IA doc says it opens `/brief`. Fix: name it "Open meeting brief", and add a "Morning brief" row.
3. **Follow-up drafts promised, not shown.** `#/meetings` says "3 follow-up drafts". The Approvals drawer lists none. Fix: queue each draft in Approvals, or say "3 drafts to send from each meeting".
4. **Run now miscounts.** `#/automations/a1`: "2 items wait in Approvals", 1 queued. The email step is counted, never queued. Fix: count only what was queued, or queue the email draft too.
5. **The brief never says when it comes.** `#/brief`: the schedule hides in a button reading "Mon 9 Nov, 08:00". Fix: add 1 line, "Next brief tomorrow 8:00, in Raya. Change".
6. **Paused looks like nothing.** Weekly Forecast: no "Paused" word on its page or in the Jobs State cell. Fix: show a Paused pill in both.
7. **A Slack send with no approval word.** Weekly Forecast prompt: "send it via Slack". Fix: say "Posts to Slack after you approve" or "Posts to Slack on its own".
8. **The meeting on Home opens the list.** Home > meeting title lands on `#/meetings`. Fix: open `#/meetings/<id>`, as the IA doc says.
9. **Runs live in 2 places.** Automation runs show only on each automation's Runs tab, not in Agents > Runs. Fix: list automation runs in Agents > Runs too.
10. **Stale page name.** a1 Settings: "you get a note in Today." Fix: "you get a note on Home".
11. **"On Home" is not on Home.** Deal Update in Jobs. Fix: show the job's latest run on Home, or drop the label.
12. **The job thread opens with a naming prompt.** `#/team/arjun?job=...07`: "Want to call me something else?" before the job. Fix: open the thread on the focused job's card, name and schedule.
13. **2 morning messages, no link.** Check-in at `#/settings/notifications` and brief delivery both post to Slack. 4 clicks to the check-in. Fix: put the check-in inside Brief delivery.
14. **Event follow-ups take 3 clicks.** "2 calls due" opens Overview. Fix: link it to `?tab=followups`.
15. **Missing count.** `#/events/ev-austin?tab=followups`: the button reads "Draft  follow-ups". Fix: fill in the count or drop the gap.
16. **Signals says nothing on cadence.** `#/signals`. Fix: 1 line, how often it checks and that drafts wait for approval.

## Not tested, and why

- Real schedules, webhooks and form triggers: they cannot be fired from the browser. Only Run now and Dry run were used.
- Slack and email delivery: simulated in the app. The check-in "Try it" posts to Slack, so it was not clicked.
- Outbound "Send test to me", Approve and Publish of a4: each would send or call outside the app.
- Deal Update, Update Org Chart and CRO Summit RSVP Run now: inventory and discovery only.
- a2 Dry run and a3 Resume: page text only.
