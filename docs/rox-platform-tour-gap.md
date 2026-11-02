# Rox platform tour vs Raya

**TL;DR.** Every capability in the Rox tour now has a working prototype flow in Raya, except the Mac app. All of it runs on sample data in 1 browser. Nothing calls a model, a CRM, Apollo, a sending service or Recall.ai. Raya matches Rox's interface and flows, not its capabilities. Mothi decided on 16 Oct 2026: frontend prototype only, no backend.

Source: Rox, "Platform Tour", youtu.be/fyg6Ac5Lt2Q, 4:41. All 6,759 frames read at 24fps (122 distinct screens), 15 Oct 2026. Customer claims: rox.com/customers, read 15 Oct 2026.

## Capability by capability (prototype status, 16 Oct 2026)

| # | Rox capability | Where it is in Raya | What is simulated |
|---|---|---|---|
| 1 | Ask "what changed across my accounts", with sources | Chat answer (`insights.js`, `components/Insights.jsx`): ranked items, Action line, source chips to the deal, email, meeting or signal | Seed deals and signals |
| 2 | 1 agent per account | Account page: "{teammate} runs {account}", what it watches, top changes, Pause, Ask | Run by a named teammate, not a separate agent per account |
| 3 | Outbound agent from a prompt | Wizard and chat run (already built). Says "I'll search Apollo" when Apollo is connected | Leads are seed records |
| 4 | Status always on screen | Run chapters, live numbers, and a work trace in every teammate chat (Thinking, Spawning, Scaffolding, Working) | The trace is paced, not real reasoning |
| 5 | Inbound qualify and route | Chat: "Route my inbound leads". Rule shown on screen | Seed web leads |
| 6 | Template library | Teammates > Explore | Lookalike ranks sample accounts |
| 7 | Preview, clarify, turn on | Custom job builder | Test output is a template |
| 8 | Flows suggested from how you work | Explore > From how you work, each with its reason | Reads this browser's event log |
| 9 | Deal-trigger flows, who it runs for | Builder: Starts (no reply for 2 weeks, stage change, after a meeting) and Runs for (me, team, everyone) | Triggers are stored, never fired |
| 10 | CEO mode: forecast risk | Chat: concentration by stage and owner, exposed deals with evidence, recommendations, email the team | Sending is simulated |
| 11 | Slack mention starts work | Settings > Notifications > Try it: mock #deals thread, result lands in Gagan's chat | Nothing reaches Slack |
| 12 | Live call answers | Meeting > Live: send the meeting bot (Recall.ai-style), live transcript, questions answered with timestamps | Demo transcript |
| 13 | Post-call review | Meeting > Review: what was said, follow-ups, what it means for the deal | Demo transcript |
| 14 | Other call recorders | Connectors: Meeting bot, Zoom, Gong, Fathom, Fireflies, Otter, Teams | Connecting is simulated |
| 15 | Comes to you | Home > Raya noticed (top 3 changes) | Computed on page load |
| 16 | Outbound at volume | Settings > Sending: domains, warm-up, daily limits, rules. Connectors: Apollo | Nothing is sent. Health shows no rates until real sends |
| 17 | Smart signals | Connectors: Crunchbase, G2 | Seed signals only |
| 18 | Mac app | Not built | Out of scope |

## What a real build needs (not started, by decision)

Jai's `Mavis-AI` `feature/mavis-v2` already has the web API, sessions and multiuser access. A real build would add CRM, Apollo, sending and Recall.ai adapters there, then wire this prototype to `/api/v1`. The outcomes on rox.com/customers (time saved, emails per rep, adoption) can only be claimed after pilots measure them.
