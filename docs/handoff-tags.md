# Handoff tags inventory

Removed from the UI on 15 Oct 2026 at the founder's request. To add to README.md later as a captured-vs-designed note.
Proposed = designed for Raya, not observed in the reference product (65). Demo = seed or placeholder data (78).
Line numbers are from before removal. Expressions in braces were computed text.

| Tag | File | Line | Why |
|---|---|---|---|
| Proposed | src/components/Assist.jsx | 16 | Designed for Raya after the earlier live app's chat jobs. Replies are keyword rules, not a model. |
| Demo | src/components/Assist.jsx | 38 | Seed mail from the sample data. Sending is simulated. |
| Demo | src/components/Assist.jsx | 84 | Free times come from your calendar in this prototype: seeded meetings, internal events and bookings. |
| Demo | src/components/Assist.jsx | 96 | Booking and the invite are simulated. |
| Demo | src/components/Assist.jsx | 109 | Demo document written for this prototype. It is not a real security pack. |
| Proposed | src/components/Assist.jsx | 127 | Clear confirm designed for Raya after the earlier live app's /clear. |
| Proposed | src/components/ConnectSheet.jsx | 74 | The reference product's connect flow was not observed. Designed for Raya. Sign-in is simulated. |
| Demo | src/components/ConnectSheet.jsx | 110 | Sign-in is simulated. No account leaves this browser. |
| Demo | src/components/ConnectSheet.jsx | 121 | Pick the sign-in outcome to try. Real sign-in is out of scope for this prototype. |
| Proposed | src/components/ConnectSheet.jsx | 201 | The reference product's connector settings were not observed. Designed for Raya. |
| Demo | src/components/ConnectSheet.jsx | 225 | Simulates connection events. Nothing outside this browser changes. |
| Proposed | src/components/ConnectSheet.jsx | 260 | Disconnect confirm designed for Raya. No silent toggle. |
| Proposed | src/components/GlobalSearch.jsx | 186 | Global search designed for Raya. |
| Proposed | src/components/Invite.jsx | 14 | Invite links designed for Raya after the earlier live app. The limit of 3 links and 5 uses each is a Proposed setting. |
| Proposed | src/components/Metrics.jsx | 57 | Instrumentation designed for Raya. |
| Proposed | src/components/Onboarding.jsx | 25 | The reference product's first run was not observed. Designed for Raya: jobs replace a setup wizard, so the first output needs 0 connections. |
| Demo | src/components/Onboarding.jsx | 25 | Research is simulated from sample data. |
| Proposed | src/components/Onboarding.jsx | 154 | Getting started checklist designed for Raya. Each item ticks itself from what you did in this browser. |
| Proposed | src/components/OutboundRun.jsx | 330 | Outbound run in chat, designed for Raya from the outbound SDR teardown. Not captured from the reference product. |
| Demo | src/components/OutboundRun.jsx | 331 | Leads, fit scores, replies and bookings are seed data. Search, sending, booking and the CRM write are simulated. |
| Proposed | src/components/Outputs.jsx | 22 | Approvals in Slack or Telegram follow the earlier live app. Chat delivery is simulated. |
| Demo | src/components/Outputs.jsx | 72 | Research is simulated from sample data. |
| Demo | src/components/Outputs.jsx | 288 | Found in sample email and meetings. |
| Demo | src/components/Outputs.jsx | 380 | Seed deals that ship with Raya. Not read from a CRM. |
| Demo | src/components/Outputs.jsx | 381 | Risk flags and evidence are invented seed data on the imported deals. |
| Demo | src/components/Outputs.jsx | 433 | Seed data that ships with Raya. Not read from your apps. |
| Proposed | src/components/Outputs.jsx | 465 | First-win moment designed for Raya. The time is measured in this browser. |
| Proposed | src/components/RailPanels.jsx | 23 | What's new panel designed for Raya. Entries list what this prototype shipped. |
| Proposed | src/components/RailPanels.jsx | 42 | Help panel designed for Raya. |
| Proposed | src/components/Shell.jsx | 109 | Team list designed for Raya after the AI teammates design (draft v2): 1 row per teammate, state shown as the dot under the face. |
| Proposed | src/components/Shell.jsx | 230 | Chat replies routed to the jobs Raya can run. Designed for Raya. No model is connected. |
| Demo | src/pages/AgentChat.jsx | 96 | Seeded run count. The output of these runs was not recorded. |
| Proposed | src/pages/AgentChat.jsx | 141 | Teammate chat designed for Raya: 1 thread per teammate across their jobs, after the AI teammates design (draft v2). |
| Demo | src/pages/AgentChat.jsx | 142 | Mocked replies. No model is connected. Personas and voice are drafts. |
| Proposed | src/pages/AgentChat.jsx | 174 | Remove confirm designed for Raya. |
| Demo | src/pages/AgentChat.jsx | 201 | o.why // (r.seeded ? 'Seeded run output.' : o.lines?.length ? 'Reads Demo seed data.' : 'No seed data behind this output.') |
| Demo | src/pages/AgentChat.jsx | 241 | Seeded job and drafts. |
| Demo | src/pages/AgentChat.jsx | 242 | Leads and emails are seed data. Sending and the CRM write are simulated. |
| Demo | src/pages/AgentChat.jsx | 243 | People and the facts in each email are seed data. Sending is simulated. |
| Proposed | src/pages/Agents.jsx | 65 | Demo entry card designed for Raya. |
| Proposed | src/pages/Agents.jsx | 125 | Teammates as people, after the AI teammates design (draft v2): 1 card per teammate, state shown on the face and its dot. |
| Demo | src/pages/Agents.jsx | 125 | Personas and faces are drafts. Results are seed data or simulated runs. |
| Proposed | src/pages/Agents.jsx | 178 | Job sections, the Picked for you or Start here row, search, the job dropdown and the teammate who does each job designed for Raya. |
| Demo | src/pages/Agents.jsx | 179 | SRC_WHY |
| Demo | src/pages/Agents.jsx | 247 | t.src === 'nex' ? 'Name from nex.ai, 13 Oct 2026. Description rewritten from its summary. Job, steps, needs and schedule written for Raya.' : "Name captured from the reference product's Agents screenshot. Description shortened from the captured line. Job detail not captured: steps, needs and schedule written for Raya. |
| Proposed | src/pages/Agents.jsx | 252 | Needs check designed for Raya. Raya asks for a connector when a job needs one. |
| Proposed | src/pages/Agents.jsx | 449 | Prompt box, Tools list and Test Run card are captured. The step order and clarifying questions are reconstructed. |
| Demo | src/pages/Agents.jsx | 473 | out.lines?.length ? 'Reads Demo seed data.' : 'No seed data matches this prompt.' |
| Proposed | src/pages/Agents.jsx | 508 | Run counts designed for Raya, read from the same run as the chat. |
| Demo | src/pages/Agents.jsx | 509 | Seed leads and replies. Sending and booking are simulated. |
| Demo | src/pages/Agents.jsx | 561 | last.seeded ? 'Seeded run output.' : last.output?.lines?.length ? 'Reads Demo seed data.' : 'No seed data behind this output.' |
| Proposed | src/pages/Agents.jsx | 561 | Job output on the Monitor tab is designed for Raya. Runs are simulated from seed data. |
| Demo | src/pages/Agents.jsx | 566 | (default text) |
| Demo | src/pages/Agents.jsx | 567 | Seeded run count. The output of these runs was not recorded. |
| Demo | src/pages/Agents.jsx | 578 | (default text) |
| Demo | src/pages/Agents.jsx | 578 | Seed replies. Booking is simulated. |
| Proposed | src/pages/Agents.jsx | 587 | Instructions given in the teammate's chat, designed for Raya. |
| Demo | src/pages/Agents.jsx | 587 | RULES_DEMO |
| Proposed | src/pages/Agents.jsx | 594 | Instructions given in the teammate's chat, designed for Raya. |
| Demo | src/pages/Agents.jsx | 594 | RULES_DEMO |
| Demo | src/pages/Agents.jsx | 600 | last.output.lines?.length ? 'Reads Demo seed data.' : 'No seed data behind this output.' |
| Proposed | src/pages/Auth.jsx | 41 | Invite landing designed for Raya after the earlier live app's invite links. |
| Demo | src/pages/Auth.jsx | 41 | Demo invite from a seed teammate. Any link you make in Invite your team works here too. |
| Proposed | src/pages/Auth.jsx | 63 | Sign in with Telegram or Slack, after the earlier live app. Sign-in is simulated. |
| Demo | src/pages/Auth.jsx | 77 | Prototype controls. They skip sign-in and load a user stage. |
| Demo | src/pages/Auth.jsx | 107 | A mock of the message Raya sends. Nothing is sent. |
| Demo | src/pages/Auth.jsx | 114 | Skips the 10 minute wait to show the expired link. |
| Proposed | src/pages/Billing.jsx | 47 | Plans page designed for Raya after Indus's Settings > Plans and pricing. |
| Demo | src/pages/Billing.jsx | 51 | DEMO_PAY |
| Proposed | src/pages/Billing.jsx | 66 | TBD_WHY |
| Demo | src/pages/Billing.jsx | 70 | Run counts, credit amounts and limits are Demo placeholders, not decided. |
| Demo | src/pages/Billing.jsx | 103 | DEMO_PAY |
| Demo | src/pages/Billing.jsx | 127 | The request is saved in this browser only. Nothing is sent anywhere. |
| Proposed | src/pages/Billing.jsx | 148 | Billing page designed for Raya after Indus's Settings > Billing. |
| Demo | src/pages/Billing.jsx | 148 | DEMO_PAY |
| Demo | src/pages/Billing.jsx | 190 | DEMO_PAY |
| Proposed | src/pages/Billing.jsx | 209 | Usage page designed for Raya after Indus's Settings > Usage. |
| Demo | src/pages/Billing.jsx | 209 | `Cost per run is a Demo constant: ${RUN_COST} credit. Counts come from the runs in this browser.` |
| Proposed | src/pages/Brief.jsx | 90 | PROPOSED |
| Demo | src/pages/Brief.jsx | 141 | COMPUTED |
| Proposed | src/pages/Brief.jsx | 282 | Delivery settings designed for Raya. |
| Demo | src/pages/Brief.jsx | 294 | Nothing is posted or sent. These are settings only. |
| Proposed | src/pages/Brief.jsx | 352 | PROPOSED |
| Demo | src/pages/Brief.jsx | 353 | COMPUTED |
| Demo | src/pages/Brief.jsx | 367 | Seeded totals. |
| Demo | src/pages/Brief.jsx | 384 | Check-in messages to Slack and Telegram are simulated. |
| Proposed | src/pages/Demo.jsx | 210 | Autoplay demo designed for Raya from the outbound SDR teardown. |
| Demo | src/pages/Demo.jsx | 211 | `Sample workspace with ${namesList(apps)} connected. Seed data. Nothing is sent.` |
| Proposed | src/pages/Opportunities.jsx | 103 | Loop designed for Raya. UI after Twenty CRM, stage rules after Salesforce. Stage names captured from the reference product. |
| Demo | src/pages/Opportunities.jsx | 104 | Seed deals, activity and risk flags are invented for Raya. |
| Proposed | src/pages/Opportunities.jsx | 155 | Record page designed for Raya after Twenty CRM and Salesforce. |
| Demo | src/pages/Opportunities.jsx | 355 | Risk + evidence pattern from the Revenue Intelligence page. Deals invented. |
| Demo | src/pages/Opportunities.jsx | 358 | Risk flags and evidence are invented seed data. |
| Proposed | src/pages/Opportunities.jsx | 372 | Write-back consent designed for Raya. CRM access is read only until it is allowed. |
| Proposed | src/pages/Outbound.jsx | 229 | Prompt box, prospect rows, tuning card and step editor are captured. The 2-step wizard around them is reconstructed. |
| Demo | src/pages/Outbound.jsx | 236 | People are invented. Row layout is from the prospect list screenshot. |
| Proposed | src/pages/Preferences.jsx | 65 | Per-event switches designed for Raya. The prototype sends nothing; it stores the choice. |
| Proposed | src/pages/Preferences.jsx | 159 | Rules card designed for Raya after the earlier live app's privacy policy. |
| Demo | src/pages/Preferences.jsx | 164 | r.why |
| Proposed | src/pages/Preferences.jsx | 164 | r.why |
| Proposed | src/pages/Records.jsx | 55 | Accounts follow the connected CRM, else the accounts kept from research. Designed for Raya. |
| Proposed | src/pages/Records.jsx | 72 | `Rows follow the connected CRM, else the accounts kept from research. The ICP fit filter shows ICP fit ${ICP.fitMin} or above.` |
| Demo | src/pages/Records.jsx | 73 | Rows 1 to 7, the 4 columns, column icons and the Import or connect row are captured from the reference product's Sales Intelligence animation. Rows 8+, the Fit column and answers to new questions are invented. |
| Proposed | src/pages/Records.jsx | 120 | Questions-to-columns is captured from the reference product's animation. This dialog around it is designed for Raya. |
| Proposed | src/pages/Records.jsx | 145 | One Account View is described on the Account Intelligence page. Layout not observed. |
| Demo | src/pages/Records.jsx | 152 | (default text) |
| Demo | src/pages/Records.jsx | 187 | Activity on the sample deals in this browser. |
| Proposed | src/pages/Records.jsx | 215 | People follow the visible accounts and the leads your outbound runs emailed. Designed for Raya. |
| Demo | src/pages/Records.jsx | 225 | (default text) |
| Proposed | src/pages/Records.jsx | 277 | Enrolling from People, designed for Raya. Raya writes step 1 for each person and waits for your approval in Review. |
| Proposed | src/pages/Review.jsx | 46 | Review queue designed for Raya. The reference product's own approval surface was not observed. |
| Demo | src/pages/Review.jsx | 119 | Leads and emails are seed data. Sending and the CRM write are simulated. |
| Proposed | src/pages/Review.jsx | 163 | Enrolling from People, designed for Raya. Not observed in the reference product. |
| Demo | src/pages/Review.jsx | 165 | People and the facts in each email are seed data. Sending is simulated. |
| Demo | src/pages/Review.jsx | 198 | Seeded job and drafts. |
| Demo | src/pages/Review.jsx | 222 | Seeded job and drafts. |
| Proposed | src/pages/Review.jsx | 257 | Autopilot offer designed for Raya. The threshold is a Proposed setting, not a benchmark. |
| Proposed | src/pages/Review.jsx | 360 | Review summary on Home designed for Raya. |
| Proposed | src/pages/Settings.jsx | 49 | Settings hub designed for Raya after Indus's settings sidebar. |
| Demo | src/pages/Settings.jsx | 131 | No other member accounts exist in this prototype. |
| Demo | src/pages/Settings.jsx | 157 | Requests are saved in this browser only. Nothing is sent anywhere. |
| Proposed | src/pages/Vault.jsx | 40 | Vault designed for Raya after the earlier live app's Vault screen. |
| Demo | src/pages/Vault.jsx | 41 | Every item is built from the sample data and your connected sources in this browser. Nothing is learned from real mail or calls. |
| Proposed | src/pages/Workspace.jsx | 47 | Job suggestions while you type are designed for Raya. Matching is keyword rules, not a model. |
| Proposed | src/pages/Workspace.jsx | 123 | List of kept outputs designed for Raya. |
| Proposed | src/pages/Workspace.jsx | 155 | Home below the composer was not captured. Designed for Raya from the reference product's next-best-action and meeting prep copy. |
| Demo | src/pages/Workspace.jsx | 178 | (default text) |
| Demo | src/pages/Workspace.jsx | 212 | last.output?.why // (last.seeded ? 'Seeded run output.' : last.output?.lines?.length ? 'Reads Demo seed data.' : 'No seed data behind this output.') |
| Demo | src/pages/Workspace.jsx | 250 | Mocked replies. No model is connected. |
| Demo | src/pages/Workspace.jsx | 302 | seqWhy(state, seq) |
| Demo | src/pages/Workspace.jsx | 314 | (default text) |
| Proposed | src/pages/Workspace.jsx | 342 | Week view designed for Raya after the outbound demo teardown. Internal events are Demo. |
| Proposed | src/pages/Workspace.jsx | 342 | Meetings follow the connected calendar. Designed for Raya. |
| Demo | src/pages/Workspace.jsx | 343 | (default text) |
| Proposed | src/pages/Workspace.jsx | 402 | Booked meeting page designed for Raya. |
| Demo | src/pages/Workspace.jsx | 402 | Leads, replies and bookings are seed data. Booking is simulated. |
| Demo | src/pages/Workspace.jsx | 476 | Brief sections follow the reference product's Pre-Meeting Briefs copy. Content invented. |
| Demo | src/pages/Workspace.jsx | 485 | (default text) |
| Demo | src/pages/Workspace.jsx | 495 | (default text) |
| Demo | src/pages/Workspace.jsx | 498 | Follow-up copy is seed text. Sending is simulated. |
| Proposed | src/pages/Workspace.jsx | 585 | Connectors page redesigned for non-technical founders, 14 Oct 2026. Rows, Manage panel and groups designed for Raya. |
| Demo | src/pages/Workspace.jsx | 585 | Connector list reconstructed. The reference product names a CRM, email, meetings and Slack but not this exact list. |
| Proposed | src/pages/Workspace.jsx | 649 | Reminders designed for Raya after the earlier live app's nudges. Set them in chat. |
