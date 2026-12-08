# Chat inventory: every surface, message, action and loading state today

Status: audit of branch `Shyam_Design` as running on `localhost:5175`, 7 Dec 2026. Planning only: nothing under `src/` was changed.
Screenshots: `shots/` next to this file, captured with headless Chrome driven over the DevTools protocol (1440 x 900, light unless the name says dark). Timed shots are named by milliseconds after Enter; capture itself costs about 50 to 150ms, so treat the numbers as "about".

Related: `../PLAN.md` (P4 "Quiet intelligence", violet `--ai` for AI provenance, primary green `#0A7A45`), `../audit/06-interaction-motion.md` (motion audit for the whole app; this file goes deeper on chat only). `../audit/08-flows-state-ai.md` does not exist yet, so the AI accent follows PLAN.md: violet (`#6941C6` light, `#B9A6FF` dark), never the brand green.

---

## 1. The short version

- **8 chat surfaces, 4 different thread renderers.** Home and `#/chat/:id` and the side panel share `Thread` (`Shell.jsx:283`). The agent chat (`AgentChat.jsx:80`), team threads (`TeamThread.jsx:70`) and the Build onboarding (`Build.jsx`, generative UI) each draw their own thread with their own loading language.
- **Nothing streams.** Every reply is a whole object that lands after a fixed `setTimeout` (700, 900, 1100, 1500, 2600 or 4200ms). "Streaming" is faked twice: bubbles that fade in 320ms apart after the reply is already complete (`agent-state.css:38-41`), and step lists that tick on a clock (`STEP_MS = 800`, `jobs.js:22`).
- **The first frame after Send on Home is not the chat.** Home navigates to `#/chat/:id`, and the route guard holds a generic list skeleton (avatar rows) for 400ms with a green top bar (`PageGuard.jsx:49-66`). The user's own line is not on screen until about 400ms (`shots/10-chat-run-a-120ms-thinking.png`). That alone fails the "something within 100ms" rule.
- **At least 11 different "working" visuals** in chat alone: typing dots (2 kinds), breathing mark, shimmering mark, orbiting ring, 2 spinners, pulsing dot, ping dot, blurred shimmer ghosts, blur-in bubbles, a ticking 4-phase trace ("Thinking, Spawning, Scaffolding, Working"). All green or grey. No AI hue, no shared token, no shared timing.
- **State is told in 3 places that disagree.** The header badge (`AgentBadge`), the topic chip and the composer's Send/Stop slot each compute "working" differently. During an outbound run the badge says **Done** and the composer shows **Send**, while 3 tools are visibly running (`shots/70-outbound-b-2200ms-tools.png`).

---

## 2. Surfaces

| # | Surface | Route / where it lives | Entry points | Component (file:line) | Thread renderer | Composer | Stop | Live region |
|---|---|---|---|---|---|---|---|---|
| S1 | **Home composer (ChatHero)** | `#/home` | Sidebar Home, `G H`, logo, "New thread" on `#/chats`, website hero prompt prefill (`sessionStorage raya_hero_prompt`) | `Workspace.jsx:109-136` (ChatHero), `:138` Home, `:102` RecentChatLine | none on Home; Send navigates to S2 | `Composer big autoFocus` `Workspace.jsx:124` | n/a | none |
| S2 | **Chat page** | `#/chat/:id` | S1 send, Recents row, `#/chats` row, side panel "Open full page", Cmd K "Ask Raya: ..." (`GlobalSearch.jsx:126,146`), toast "Open" from a loop | `Workspace.jsx:185-206` (Chat), gone-chat state `:193` | `Thread` `Shell.jsx:283-360` | `Workspace.jsx:203`, `disabled={chat.pending}`, `running`, `onStop` | yes, composer slot (`ui.jsx:536`) + per-run Stop (`Outputs.jsx:98`) | badge `role=status` (`AgentState.jsx:69`); thread has none |
| S3 | **Side chat panel** | right column, 400px (`side-chat.css:2`); full screen under 900px | Ask pill Enter, pill empty Enter (opens empty), panel "New chat" | `SideChat.jsx:33-70` | `Thread` (same as S2) | `SideChat.jsx:66`, record chip above it (`:65`) | yes, composer slot | `role=log aria-live=polite` (`SideChat.jsx:57`) |
| S4 | **Floating Ask pill** | bottom centre of every page not in `NO_PILL` (`SideChat.jsx:74`); hidden under 900px | always visible on lists and records | `SideChat.jsx:75-89`, mounted `App.jsx:394` | none; opens S3 | own `<input>` + mic (`:84-86`); no +, no mode, no Send button | no | `role=search` |
| S5 | **Agent (teammate) chat** | `#/team/:id` (old `#/agents/a/:id` redirects, `AgentChat.jsx:49-55`) | Agents list, Home "From your team" rows, notifications, RouteChip "Switch" (`Shell.jsx:375`), `#/team/new` picker (`AgentChat.jsx:332`) | `AgentChat.jsx:57-233` (TeammateChat, Thread) | own: rows + `live` blocks (`AgentChat.jsx:93-123, 210-216`) | `AgentChat.jsx:220`, `disabled={typing}`, suggestion chips above (`:219`) | **no** (no `running`/`onStop`) | `role=log aria-live=polite` (`:210`), WorkTrace `role=status` (`:567`) |
| S6 | **Team threads** | `#/team-thread/new`, `#/team-thread/:id`, listed in `#/chats` and Recents | Home goal that `isTeamGoal` (`Workspace.jsx:117`), playbook choices, Loop in (`store.jsx:2133`) | `TeamThread.jsx:30-68` (list/new), `:70-131` (thread) | own: Status, MateMsg, Outcome (`TeamThread.jsx:94-103, 134-180`) | `TeamThread.jsx:125`, `disabled={t.status !== 'done'}` | **no** | `role=log` (`:117`) |
| S7 | **Voice dictation** | inside every composer and the Ask pill | mic button | `useDictation` `ui.jsx:408-424`; composer mic `:534`; pill mic `SideChat.jsx:86` | n/a | fills the box, never sends | mic again | `micNote role=status` (`ui.jsx:539`) |
| S8 | **Generative UI cards** | `#/build` onboarding (only consumer) | Get started, sign-up flow | `genui/Surface.jsx:22-73` (catalog: Column, Text, Steps, Profile, Files, Facts, Choice, Checklist, Approval); used `Build.jsx:78-188` | own (Build) | `Build.jsx` plain composer | no | `Build.jsx:77,171` |
| S9 | **Approvals that come from chat** | inline in S2, S3, S5, S6; mirrored in Review and the Approvals drawer | a draft or CRM change produced by a run, skill or teammate | `ApprovalCard.jsx:11-40` (shell); `DraftCard` `Outputs.jsx:158-247`; `UpdateCard` `Outputs.jsx:309`; outbound batch `OutboundRun.jsx:205`; agent chat `Waiting` `AgentChat.jsx:449-547`; team `Outcome` `TeamThread.jsx:172-179`; genui `Approval` `Surface.jsx:63-65` | n/a | n/a | n/a | none |
| S10 | **Threads list and Recents** (status only, no composer) | `#/chats`, sidebar "Threads" group | sidebar | `Chats.jsx:21-72`, `RecentChats.jsx:67-122`, status logic `chatLife.js:22-30` | n/a | n/a | n/a | row `aria-label` carries status |

Not a chat but routes into one: Cmd K (`GlobalSearch.jsx:126`) and `RecordHero` "Message company" (opens a draft, not chat).

---

## 3. Message types

What each type is, where it is drawn, and whether it exists on each surface. S2 and S3 share one renderer, so they share one column.

| Type (brief's name) | What it is in code | S2/S3 Thread | S5 Agent chat | S6 Team thread | S8 Build |
|---|---|---|---|---|---|
| User | `UserLine` `Assist.jsx:21-31`: plain bubble; variants with record chip (`m.context`), file chips (`m.files`), "Masked" note (`m.masked`) | yes | yes | yes | own `.bubble` |
| Agent text | `Bubbles` `AgentState.jsx:112-120` (split every 2 sentences), plus `m.lines` checklist | yes | `AgentMsg` `AgentChat.jsx:419-438` as plain `<p>` in a grey card, no bubbles | `MateMsg` `TeamThread.jsx:147-168`, face + name + `<p>` | `Text` |
| Streamed text | **none**. Faked by bubble stagger (`agent-state.css:38-40`) and by `PersonalizingLine` (`Grounding.jsx:60-75`, 2.4s "Personalizing email for each prospect") | fake | no | no | no |
| Step / trace | `PendingReply` thinking then ghosts (`AgentState.jsx:87-98`); `RunCard` "Running 4 steps" (`Outputs.jsx:52-131`); `WorkTrace` 4 phases (`AgentChat.jsx:560-578`); `ShowWork` "Worked for 3s" (`:580-593`); team `Status` lines (`TeamThread.jsx:134-144`); genui `Steps` (`Surface.jsx:26-30`) | yes (2 kinds) | yes (WorkTrace, ShowWork) | yes (Status) | yes (Steps) |
| Tool call | `ToolRow`/`ToolCard` "Using 3 tools" (`OutboundRun.jsx:128-158`): Search the web, Enrich leads, Read Salesforce | outbound only | no | no | no |
| Citation / source | `Sources` chips (`Insights.jsx:16`); skill line cite (`SkillRun.jsx:42`); quote in `DocAnswer` (`Assist.jsx:106-112`); `GroundingBar` on drafts; "How Raya got here" (`Reasoning.jsx:29`, in `DraftWhy` on outbound drafts) | yes | skill runs only | no | `Facts` "from ..." |
| Generated card | insight, triage, slots, booked, doc, rfp, files, skillRun, journeyProposal, segmentProposal, artifact link, FileCard CSV, run outputs (Brief, List, Signals, Risks, Template, Upsell) (`Shell.jsx:322-350`, `Outputs.jsx:118-128`) | yes | `RunMsg` + `AgentOutput` (`AgentChat.jsx:405-416`), SkillRunCard | no | Profile, Files, Checklist |
| Draft email | `DraftCard` (`Outputs.jsx:158`) inside ApprovalCard; outbound batch `ApprovalCard` (`OutboundRun.jsx:205`) | yes | batch, singles (`AgentChat.jsx:482-547`) | `DraftCard mode="review"` | no |
| CRM change proposal | `UpdateCard` (`Outputs.jsx:309`); skill runs queue `crmSuggest` to Approvals, not inline (`store.jsx:1648, 2074`) | via skill (count only) | via skill | `UpdateCard` | `Checklist` proposal |
| Approval request | `ApprovalCard` shell (`ApprovalCard.jsx`) with Approve / Not now / Decline; Choices questions (`ui.jsx:566`) for "which company", "which job", hire | yes | yes | yes (hire, who) | `Approval`, `Choice` |
| Job progress | `RunCard` steps on `STEP_MS`; outbound chapters "1 Finds leads, 2 Qualifies, 3 Books meetings" (`OutboundRun.jsx:107-126`); header badge "Working 2 of 4" | yes | run button spinner (`AgentChat.jsx:173-175`), WorkTrace | Status + writing dots | `Steps` + Meter |
| Error | run failed `run-end role=alert` "Fix the sign-in, then try again" (`Outputs.jsx:105-110`); connect ask `ConnectReply` (`Shell.jsx:405-433`); chat gone (`Workspace.jsx:193`); out of credits (`AgentChat.jsx:121`, team `stop` `TeamThread.jsx:162`); mic errors (`ui.jsx:418`) | yes | credits, need | credits stop | no |
| System notice | "Stopped. I did nothing more." (`store.jsx:1154`); Ask only decline (`store.jsx:1491`); loop marks "Run n" (`Loop.jsx:105`), loopSet, loopDone; RouteChip "X is on this" (`Shell.jsx:365-379`); team `system` lines; SuccessStrip | yes | decline | `team-thread-system` | no |

---

## 4. Actions

| Action | Where it exists today (file:line) | Gaps |
|---|---|---|
| Send | Enter or round button, all composers (`ui.jsx:469-475, 537`); pill Enter only (`SideChat.jsx:81`) | Home send leaves the page; S5/S6 disable the box while busy instead of queueing |
| Stop | composer slot turns to Stop while `chatRunning` (`ui.jsx:536`, `jobs.js:932`); run card Stop (`Outputs.jsx:98`); `chatStop` drops late replies for 4s (`store.jsx:1143-1156`) | none in S5, S6, pill; `chatRunning` ignores outbound runs, so no Stop during one |
| Retry | ReplyBar "Try again" re-sends the previous ask (`ReplyBar.jsx:85`); failed run "Try again" / "Reconnect" (`Outputs.jsx:108-109`); "Run again" after stop (`:114`) | re-send posts a **second copy** of the user's line |
| Edit (user message) | none | no edit of a sent line anywhere |
| Copy | ReplyBar copy (`ReplyBar.jsx:81`); draft Copy (`Outputs.jsx:244`); FileCard "Copy as table" (`ReplyBar.jsx:56`) | toast only, no inline confirmation |
| Regenerate | same as Retry | no "different answer" variant |
| Rate | Good / Bad (`ReplyBar.jsx:83-84`) | |
| Read aloud | `speechSynthesis` (`ReplyBar.jsx:73-77`) | |
| Approve | ApprovalCard primary (`ApprovalCard.jsx:31`); batch Approve (`AgentChat.jsx:492`); `updateApprove` | decided state swaps instantly, no transition |
| Reject | "Decline" (draft, `Outputs.jsx:210-215`, with Undo toast), "Not now" / "Skip" (update, batch) | 3 different words for no |
| Edit before approve | draft Edit / Done editing (`Outputs.jsx:244`, `forceOpen`); update "Edit the value" (`Outputs.jsx:381`); outbound Edit (`OutboundRun.jsx:228`); "Pitching: ... Change" | |
| Attach | + menu: Upload, Sample files, Saved prompts, Skills (`ComposerPlus.jsx:19-43`); drop and paste (`ui.jsx:478-487`); chips `FileChips` | |
| Mention | `@` picker of accounts, people, agents, files (`ui.jsx:461-464, 518-523`) | popover opens upward and is clipped at the top of the viewport on Home (`shots/04-home-mention-picker.png`) |
| Slash command | `/help /clear /disconnect /delete_me` (`assist.js:66-71`, popover `ui.jsx:514-517`) | same clipping (`shots/03-home-slash-commands.png`) |
| Switch mode Agent / Ask only | mode pill menu (`ui.jsx:432-435, 532-533`); note under box (`:540`); decline reply after 700ms (`store.jsx:1489-1492`) | mode resets to Agent on every mount; no visual difference in the box beyond the pill text |
| Voice | dictation (`ui.jsx:408-424`), "Listening" placeholder in pill | no level meter, no interim styling; the only feedback is the mic button colour and a caption |
| Quick replies | Yes / No / Not now after a reply ending in "?" (`AgentState.jsx:123-131`); suggested next chips; agent chips (`AgentChat.jsx:39-46`) | |
| Repeat (loop) | header "Repeat" (`Loop.jsx:29-34`) | |
| Switch teammate | RouteChip "Switch" (`Shell.jsx:375`) | |
| Pin, rename, archive, delete, mark unread | `chatActions` (`RecentChats.jsx:50-64`) | |

---

## 5. Every loading and progress indicator in chat

| ID | Indicator | Where (file:line) | Animation | Duration / loop | Colour | Reduced motion |
|---|---|---|---|---|---|---|
| L1 | Route skeleton (list rows with avatars) + 2px top bar | `PageGuard.jsx:49-66`, `page-guard.css:8-27` | `sk-pulse`, `route-progress-run/done` | 400ms hold + 250ms | grey, green bar | skipped (good) |
| L2 | Typing dots in a bubble | `AgentState.jsx:94`, `agent-state.css:45-48` | `ab-dot` translateY -2px + opacity | 1.2s infinite, 150ms stagger | `--text-muted` | stopped, static |
| L3 | Ghost bubbles (scaffold) | `AgentState.jsx:95`, `agent-state.css:49-52` | `rm-shimmer` gradient sweep + `filter: blur(1px)` | 1.3s infinite | grey | static |
| L4 | Raya mark: breathe | `agent-state.css:8` | scale .88, opacity .75 | 1.4s infinite | brand green fill | static |
| L5 | Raya mark: shimmer | `agent-state.css:9` | gradient `background-position` | 1.2s infinite | green to green-300 | static |
| L6 | Raya mark: icon spin + orbit ring | `agent-state.css:10-11` | rotate | 2.4s and 1s infinite | green | static |
| L7 | Topic chip spinner | `agent-state.css:31` | rotate ring | 0.8s infinite | green top border | static |
| L8 | Bubble land | `agent-state.css:38-41` | opacity + blur(6px) + translateY | 420ms each, 320ms apart, up to 8 (2.66s) | n/a | instant |
| L9 | WorkTrace "Thinking / Spawning / Scaffolding / Working" | `AgentChat.jsx:559-578` | `.pulse` scale .55 (`styles.css:445,452`) and `.work-steps li.on` icon pulse (`styles.css:1521`) | ticks every `ms / 7` (370ms for a reply, 600ms for a run) | `--primary-text` green | pulse off (`styles.css:749`) |
| L10 | Run card rows Waiting / Running / Done | `Outputs.jsx:100-103`, `OutboundRun.jsx:128-146` | `tool-call-dot` (ping), ring | 800ms per step | green dot, grey ring | off |
| L11 | Header badge (AgentBadge) | `AgentState.jsx:65-74` | uses L4 to L6; re-renders every 250ms (`useTick`) | | green | static |
| L12 | Recents and Threads row spinner | `RecentChats.jsx:77,107`, `recents.css:28` | `rc-spin` | infinite | | |
| L13 | Team thread writing dots | `TeamThread.jsx:120`, `styles.css:1590-1592` | `tt-in`-style dots | infinite | `--text-disabled` | off |
| L14 | Face / state dot ping | `styles.css:1110-1115` | `dot-pulse` scale 2.4 fade | 1.4s infinite | green | hidden |
| L15 | Run now button spinner | `AgentChat.jsx:173-175`, `styles.css:1269` | `btn-spin` | 0.7s infinite | currentColor | |
| L16 | Outbound blocks rise | `styles.css:755` | `orun-rise` translateY 6px | 300ms each, on beats | | off |
| L17 | "Personalizing email for each prospect" | `Grounding.jsx:60-75` | tool dot | 2.4s window | green | |
| L18 | Composer rotating tips | `ui.jsx:431, 445-449` | text swap | every 4s | | first tip stays |
| L19 | Run flash on deep link | `styles.css:1551` | box-shadow | 1.6s | green | |
| L20 | genui `Steps` live pulse + Meter | `Surface.jsx:26-30` | `.pulse` | infinite | green | off |

Count: 20 indicators, 9 distinct keyframes, 5 rotations, 3 kinds of "dots", 2 blur effects. Spinner speeds: 0.7s, 0.8s, 1s, 2.4s. Pulse speeds: 1s, 1.2s, 1.4s. None uses a shared duration or easing token.

---

## 6. Every timer that fakes latency in chat

| Path | Delay | Defined at | Then |
|---|---|---|---|
| Home send to chat page (route hold) | 400ms + 250ms bar | `PageGuard.jsx:49` | chat page mounts; pending clock restarts at mount (`AgentState.jsx:27-32`) |
| Thinking to scaffolding switch | 500ms | `THINK_MS`, `AgentState.jsx:17` | ghosts replace dots |
| Default routed reply (`reply`) | 1100ms | `store.jsx:1618-1626` | whole reply lands, bubbles then stagger up to 2.66s |
| Reminder, event invites | 1100ms | `store.jsx:1565-1592` | |
| Artifact page reply, file reply | 900ms | `store.jsx:1494-1507, 1606-1615` | |
| Ask only decline, loop "what should I repeat" | 700ms | `store.jsx:1489-1492, 1529` | |
| Loop confirm line | 600 or 1300ms | `store.jsx:1533` | |
| Loop run diff | 1500ms | `store.jsx:1546-1556` | |
| Job run steps | 800ms per step (4 steps = 3.2s) + 300ms fold | `STEP_MS` `jobs.js:22`, `COLLAPSE_MS` `Outputs.jsx:49` | output cards appear, then smooth scroll to them |
| Agent chat reply | 2600ms | `AGENT_REPLY_MS` `store.jsx:70`, used `:2087-2105` | WorkTrace runs for the whole time |
| Agent run (Run now) | 4200ms | `AGENT_RUN_MS` `store.jsx:68`, `:2023-2036` | toast + RunMsg |
| Teammate (multi job) reply | 2600ms | `store.jsx:2114-2124` | |
| Team thread steps | per-step `wait` (default 600ms), 250ms tick | `handoff.js:111`, `store.jsx:2141-2152` | |
| Outbound run | 300ms ack to 8.4s approval; post-approval to 5.4s | `RUN_BEATS`, `POST_BEATS` `outbound.js:404-406` | |
| Personalizing line | 2400ms | `Grounding.jsx:60` | |
| Stop guard | 4000ms | `store.jsx:1152` | late replies dropped |
| Bubbles count as fresh | 4000ms | `isFresh` `AgentState.jsx:133` | animation only within 4s of createdAt |

Note: `store.jsx:1458` saves every chat with `pending: false`, and a reload "answers the open line once" (`store.jsx:2220-2232`), so a reload mid-wait silently loses the thinking state.

---

## 7. State table

The chat as one state machine, as it behaves today. "Seen" points at a screenshot in `shots/`.

| # | State | Trigger | What the user sees today | Duration today | Code | Seen |
|---|---|---|---|---|---|---|
| 1 | Idle, empty (Home) | land on `#/home` | greeting, big composer, "Agent" pill, mic, grey Send, 2 chips, "From your team" | | `Workspace.jsx:109-136` | `01-home-idle` |
| 2 | Idle, empty (side panel) | pill Enter with no text, "New chat" | Raya face (renders as an empty pale circle in headless), "How can I help?", 3 asks | | `SideChat.jsx:58-62` | `25-side-chat-empty` |
| 3 | Idle, agent chat | `#/team/:id` | last approval card, suggestion chips over the composer | | `AgentChat.jsx:198-233` | `30-agent-chat-idle` |
| 4 | Typing | text in box | Send turns green; on Home, `JobSuggest` replaces the chips while the text matches a job | instant | `ui.jsx:537`, `Workspace.jsx:127` | `02-home-typing-send-ready` |
| 5 | Slash popover | `/` first word | list of 4 commands above the box | instant | `ui.jsx:514` | `03-home-slash-commands` (clipped) |
| 6 | Mention popover | `@` | 6 matches with faces | instant | `ui.jsx:518` | `04-home-mention-picker` (clipped) |
| 7 | + menu | + | Upload, Sample files, Saved prompts, Skills | instant | `ComposerPlus.jsx:34` | `06-home-plus-menu` |
| 8 | Files attached | upload, drop, paste | chips above text, note line | | `ComposerPlus.jsx:46-54` | |
| 9 | Drag over | file dragged | "Drop files to attach" overlay | | `ui.jsx:512` | |
| 10 | Mode menu / Ask only | mode pill | menu; then "Ask only: Raya answers and changes nothing." under the box; pill outlined green | | `ui.jsx:532-540` | `05-home-mode-menu`, `13a-ask-only-note` |
| 11 | Dictating | mic | mic tinted, caption "Listening. Click the mic again to stop."; error captions | until stop | `ui.jsx:408-424` | `07-home-dictation` (mic blocked) |
| 12 | Sending (Home) | Enter on Home | **list skeleton + green top bar, no user line, no chat** | 400ms | `PageGuard.jsx:49-66` | `10-chat-run-a-120ms-thinking`, `11-chat-text-a-300ms` |
| 13 | Sending (in chat, side panel, agent) | Enter | user bubble at once, then 13 or 14 | 1 frame | `store.jsx:1483-1487` | `22-side-chat-120ms` |
| 14 | Thinking | `pending` under 500ms | topic chip (green mark) repeating the question, dot bubble; badge "Thinking" with breathing mark; composer Send becomes black Stop | 500ms (restarts after the route hold) | `AgentState.jsx:45, 94` | `10-chat-run-b-700ms-scaffold`, `60-run-a-900ms` |
| 15 | Scaffolding | `pending` after 500ms | 2 blurred shimmering ghost bars + dots; badge "Shaping the answer" | until the reply (600ms on a 1100ms reply) | `AgentState.jsx:95` | `90-side-chat-650ms-scaffold`, `93-dark-a-1000ms` |
| 16 | Reply landing | reply dispatched | bubbles blur in 320ms apart; buttons and links below appear at once, before the text above them | 420ms + 320ms x (n-1) | `agent-state.css:38-40` | `11-chat-text-b-1200ms-bubble1`, `91-side-chat-1000ms-scaffold` |
| 17 | Answered | after landing | topic chip check, ReplyBar (copy, read, good, bad, try again, "1 min ago"), quick replies or suggested next; badge "Done" | | `Shell.jsx:313-353` | `11-chat-text-d-3500ms-settled`, `10-chat-run-e-5200ms-done` |
| 18 | Routed to a teammate | reply ran a teammate's job | RouteChip "Meeting Coordinator is on this · Switch" | | `Shell.jsx:365-379` | `60-run-b-1500ms-run-start` |
| 19 | Job running | `run` message | "Running 4 steps" card, rows Waiting / Running / Done every 800ms, Stop button; badge "Working · 2 of 4 · step text"; topic chip spinner; ReplyBar already visible under a run that has no output | 3.2s for 4 steps | `Outputs.jsx:52-102` | `60-run-c-2600ms-step2`, `60-run-d-3800ms-step3` |
| 20 | Job done, folding | last step | rows stay 300ms then fold to "Ran 4 steps"; output cards (brief, draft) appear; smooth scroll to output | 300ms | `Outputs.jsx:49, 61, 78` | `60-run-e-6000ms-output` |
| 21 | Job failed | `result.fail` | "Stopped at step 1 of 4" with warn icon, alert "Fix the sign-in, then try again. Nothing was charged.", Reconnect + Try again | | `Outputs.jsx:105-111` | code only |
| 22 | Job stopped | Stop | "Stopped after n of 4 steps", "Nothing was saved.", Run again | | `Outputs.jsx:112-115` | code only |
| 23 | Pending stopped | composer Stop during pending | "Stopped. I did nothing more." bubble; late reply dropped for 4s | instant | `store.jsx:1149-1156` | `67-pending-stopped` |
| 24 | Tools running (outbound) | outbound job | chapter chips, "On it..." line, Reasoning toggle, "Using 3 tools" rows Running; **badge says Done, composer shows Send** | 300ms to 8.4s on beats | `OutboundRun.jsx:343-400`, `outbound.js:404` | `70-outbound-b-2200ms-tools` |
| 25 | Results streaming in (outbound) | beats | lead table rows 200ms apart, fit scores 175ms apart, highlight, verdict | 3.3s to 7.3s | `OutboundRun.jsx:161-190` | `70-outbound-d-6500ms-fit` |
| 26 | Approval pending | draft, batch, update | ApprovalCard: title, sub, "Waits for you", "Read the email" row, Approve and send (green), Save for later, Decline, Edit, Copy | until acted | `ApprovalCard.jsx`, `Outputs.jsx:239-245` | `61-draft-approval-card`, `62-draft-detail-open`, `70-outbound-e-9800ms-approval` |
| 27 | Edit before approve | Edit | detail forced open, subject and body fields, "Done editing" | | `Outputs.jsx:221-225` | `63-draft-edit-before-approve` |
| 28 | Approval decided | Approve / Decline / Save | card snaps to 1 line + badge "Sent 12:33" / "Declined" / "Saved for later", Undo where possible; "Sending is simulated." | instant, no transition | `ApprovalCard.jsx:14-29` | `64-draft-approved-or-connect` |
| 29 | Needs you (question) | pick, skillAsk, connect, slots, Choices | chips or lettered choices; badge "Needs you" (amber dot); Recents amber dot | until answered | `chatLife.js:9, 26`, `AgentState.jsx:49` | `65-run-midway` |
| 30 | Needs an app | missing connection | "I need your CRM..." + Connect button; after connect becomes the retry | | `Shell.jsx:405-433` | code only |
| 31 | Ask only declined | Ask only + action ask | "Ask only is on, so I changed nothing..." | 700ms | `store.jsx:1489-1492` | `13-ask-only-c-declined` |
| 32 | Agent chat working | line in `#/team/:id` | WorkTrace card: Thinking, Spawning 2 helpers: Inbox reader, Writer, Scaffolding 4 steps, Working with 4 sub steps; composer disabled | 2600ms | `AgentChat.jsx:560-578` | `31-agent-reply-a-200ms-thinking` to `-d-2300ms-working` |
| 33 | Agent reply landed | timer | grey card with text + "Worked for 3s · Show work"; **lands above the pending approval card, so the viewport keeps showing the old card** | | `AgentChat.jsx:115, 211-214` | `31-agent-reply-e-3200ms-reply` |
| 34 | Agent run in progress | Run now | header button spinner "Running", WorkTrace with run steps | 4200ms | `AgentChat.jsx:117, 173` | code only |
| 35 | Team thread asking | hire or who question | lettered choices, composer placeholder "Answer the question above first", disabled | until answered | `TeamThread.jsx:107, 159` | `41-team-thread-a-600ms` |
| 36 | Team thread handing off | status lines | 2 faces with arrow, text, live green ping dot; or face + 3 dots "is writing" | per-step waits | `TeamThread.jsx:94-121, 134-144` | code only (thread stopped at the hire question) |
| 37 | Team thread stopped (credits) | blockedByCredits | "Add credits" + "Resume" | | `TeamThread.jsx:162-165` | code only |
| 38 | Unread / working / needs (lists) | chat state | Recents: spinner, amber dot, blue/green dot; Threads: "New reply", "Waiting on you" | | `RecentChats.jsx:77, 107`, `Chats.jsx:52, 63` | `83-threads-list-after` |
| 39 | Chat gone | bad id | info line + Home hero | | `Workspace.jsx:193` | code only |
| 40 | Loop running | schedule | "Run n" mark, answer, "n new since last run", toast if away | 1500ms diff | `store.jsx:1537-1557` | code only |
| 41 | Reduced motion | OS setting | no route hold (good), static dots and ghosts, bubbles appear at once, pulses off; spinners in Recents not covered | | `agent-state.css:61-63`, `styles.css:749` | `92-reduced-motion-a-150ms`, `92-reduced-motion-b-800ms` |
| 42 | Dark | OS or theme | same states; blurred ghosts read as smudges on dark | | tokens | `93-dark-a-1000ms`, `93-dark-b-2400ms` |
| 43 | Generative UI plan | Build | "Raya's plan · step 2 of 5" checklist with pulse, research facts, Approval card "Is this your business?" | | `Surface.jsx`, `Build.jsx:78-188` | `51-build-genui` |

---

## 8. Problems

Ranked by how much they hurt "fast, unique, trustworthy". Each has evidence.

### Speed and perceived latency

1. **Home send shows a fake list skeleton instead of the chat.** Enter on Home counts as a hand-made navigation, so `useRouteLoad` holds `PageSkeleton` (avatar list rows, not even a chat shape) for 400ms and runs the 2px bar (`PageGuard.jsx:49-66`). The user's line and the thinking state appear only after it. This is the most-used path in the product. Evidence: `shots/10-chat-run-a-120ms-thinking.png`, `shots/11-chat-text-a-300ms.png`. Under reduced motion the hold is skipped and the user line is on screen at 150ms (`92-reduced-motion-a-150ms`), which proves the hold is pure cost.
2. **Nothing streams; every reply waits for a fixed timer, then fakes a stream after the fact.** 1100ms of dots and ghosts, then a complete reply revealed over up to 2.66s by bubble stagger (`agent-state.css:40`). Time to the last word of a 4-bubble answer is about 2.1s after Send for content that existed at 1100ms. The stagger delays reading; it does not show progress.
3. **The pending clock restarts after the route hold.** `usePendingSince` starts when `PendingReply` mounts (`AgentState.jsx:27-32`), not at send, so Thinking and Shaping are timed from the wrong origin and the 500ms phase change can fall after the reply.
4. **Agent chat makes every reply take 2.6s and every run 4.2s** (`store.jsx:68-70`) and narrates fake internals for that whole time ("Spawning 2 helpers: Inbox reader, Writer"). The comment at `AgentChat.jsx:549-552` admits nothing is timed for real. It reads as slow and as AI theatre.
5. **Composer locks while Raya works** in the chat page (`disabled={chat.pending}`, `Workspace.jsx:203`), agent chat (`disabled={typing}`, `AgentChat.jsx:220`) and team threads (`TeamThread.jsx:125`). You cannot type your next thought while waiting. "Never block" fails.
6. **Bubble stagger hides text but not the actions under it.** Buttons such as "Open brief" and "Open the invite list" render immediately below empty, invisible bubble slots, so the call to action appears before the sentence that explains it (`11-chat-text-b-1200ms-bubble1.png`, `91-side-chat-1000ms-scaffold.png`).

### State truth and consistency

7. **Three indicators disagree about "working".** `AgentBadge` (`AgentState.jsx:44-51`) knows pending and job runs; `chatRunning` (`jobs.js:932`) knows pending and job runs; neither knows outbound runs (`kind: 'outbound'`, no `jobId`). During an outbound run the badge says **Done**, the topic chip is absent and the composer offers **Send** instead of Stop (`70-outbound-b-2200ms-tools.png`). Agent chat and team threads have no badge at all.
8. **Four thread renderers, four loading languages.** Thread (dots, ghosts, bubbles), agent chat (WorkTrace card, grey answer cards, no bubbles), team thread (status lines, writing dots, faces), Build (genui Steps with Meter). Same product, same agents, different "Raya is working" every time.
9. **20 indicators, 9 keyframes, 4 spinner speeds** (section 5), all hand-timed, none tokenised. Raya's own mark has 4 animated personalities (breathe, shimmer, spin, orbit) for 3 states. `06-interaction-motion.md` already flags this app-wide; chat is the worst concentration.
10. **The topic chip repeats the user's question right under the user's bubble** (`Shell.jsx:294-295`, `AgentState.jsx:93`), so every turn shows the question twice (`11-chat-text-d-3500ms-settled.png`).
11. **ReplyBar shows on unfinished work.** Copy, Read aloud, Good, Bad, Try again and "1 min ago" sit under a run that is still on step 1 (`60-run-b-1500ms-run-start.png`). "1 min ago" is also shown for a reply 1 second old (`time.js:107`, floor to minimum 1).
12. **A new agent reply lands out of view.** Live blocks (approvals, needs, traces) always render after all timeline rows (`AgentChat.jsx:211-214`), and the scroll target is the end, so a fresh answer is inserted above a tall approval card and the viewport keeps showing the old card (`31-agent-reply-e-3200ms-reply.png`).
13. **Decisions snap.** An approved draft collapses from a full card to 1 line with a badge in a single frame (`ApprovalCard.jsx:16`); the run card folds the same way (`Outputs.jsx:61`). No acknowledgment beat, no sense of "this went out".
14. **No Stop where the longest waits are.** Agent chat (2.6s, 4.2s), team threads (multi-step) and outbound runs (8.4s) have no composer Stop. The Ask pill has none either.
15. **Retry duplicates the question.** "Try again" calls `send(ask, chat.id)`, which posts the user's line again (`ReplyBar.jsx:85`, `store.jsx:1483`). There is no regenerate-in-place, no edit of a sent message.

### Visual identity ("not a generic AI chat")

16. **Every AI motion is brand green**, the same green as Approve, success checks and the primary button (`--primary-brand`, `--primary-text`). PLAN.md resolves AI provenance to violet `--ai`; chat does not use it anywhere. "Working" and "Done" and "Approve" are one colour.
17. **The idea set is borrowed and generic:** three bouncing dots (`ab-dot`), shimmer skeleton bars, blur-in text, a spinning sparkle, a "Thinking / Shaping the answer" label pair. Comments credit Claude Duet, Grok, Rox, Clarify, Peerlist. Nothing in the loading says "sales teammate doing CRM work"; the one honest, specific pattern (steps that name the real record: "Read acme.com: Industrial software, 1,200 employees") is buried in a grey card.
18. **Blur is used as motion** (`filter: blur(6px)` on every landing bubble, `blur(1px)` on ghosts, `agent-state.css:41, 52`). Costly to paint, looks smudged in dark mode (`93-dark-a-1000ms.png`), and is the signature of generic AI chat UIs.
19. **The composer has no identity in its states.** Ask only versus Agent differs only by the pill text and a caption; dictating differs only by mic tint; Stop is a black square. No state is legible at a glance from across the screen.

### Layout and micro-interaction defects

20. **Slash and mention popovers clip off the top of the viewport** on Home because they open upward from a composer near the top (`03-home-slash-commands.png`, `04-home-mention-picker.png`).
21. **The mode menu covers the greeting** and opens above the box (`05-home-mode-menu.png`); fine on the chat page, wrong on Home where the box sits high.
22. **Side panel empty state shows an empty avatar circle** (Chief of Staff face, `SideChat.jsx:59`) in the capture (`25-side-chat-empty.png`); worth checking whether the face asset loads late in real Chrome too.
23. **Voice has no visual life.** No input level, no interim text styling, no recording timer; errors are a caption only (`ui.jsx:418`).
24. **Reload mid-reply loses the working state.** Chats are saved with `pending: false` (`store.jsx:1458`) and replies are re-answered on load, so a refresh during thinking shows a finished-looking chat with a dangling question for up to 1.1s.

### Routing and copy (not motion, but they break trust in the chat)

25. "Book a meeting with Acme next week" answered with today's meeting brief (`14-chat-followup-b-1500ms.png`). "Find companies similar to Acme" asked "Which company?" though Acme was named (`65-run-midway.png`). "What changed in my pipeline this week?" answered with a Boston event invite list (`91-side-chat-1000ms-scaffold.png`). "Win back Brightline Health before renewal" opened a thread titled "Save the Brightline renewal" and stopped on a hire question (`41-team-thread-a-600ms.png`). A motion system cannot make a wrong answer feel fast.
26. Three words for "no" across approval cards (Decline, Not now, Skip) and three for "yes" (Approve and send, Approve, Send for approval). The loading spec needs one decided-state vocabulary to animate into.

---

## 9. What the next docs need from this inventory

- One working-state source of truth: `pending`, job runs (`runStatus`), outbound beats, agent typing, team thread status, all folded into one `chatPhase(chat)` that the badge, topic marker, composer slot, Recents and the screen reader all read.
- Send must render the user line and a working marker in the same frame on every surface, Home included (no route hold for chat routes, or no route change on send).
- Every timer in section 6 becomes either a real event (prototype: a scripted event stream with token-sized chunks) or is removed. Bubble stagger and blur go.
- One motion vocabulary over the 20 indicators in section 5, using the 100/150/200/300ms tokens, with violet reserved for "Raya is acting" and green kept for "approved, sent, done".
- Reduced-motion alternatives already exist as "animation: none"; they need a designed equivalent (static progress text, step counts, a non-moving state mark), not just removal. Recents and Threads spinners (`recents.css:28`) are not covered at all.

## Appendix: screenshot index

Home and composer: `01-home-idle`, `02-home-typing-send-ready`, `03-home-slash-commands`, `04-home-mention-picker`, `05-home-mode-menu`, `06-home-plus-menu`, `07-home-dictation`.
Chat page, text reply: `11-chat-text-a-300ms` to `11-chat-text-d-3500ms-settled`. Insight reply: `10-chat-run-a-120ms-thinking` to `10-chat-run-e-5200ms-done`.
Stop and Ask only: `12-chat-stopped` (stop clicked during the route hold, missed), `67-pending-stopped`, `13a-ask-only-note`, `13-ask-only-b-pending`, `13-ask-only-c-declined`. Follow-up: `14-chat-followup-a-200ms`, `14-chat-followup-b-1500ms`.
Job run with draft approval: `60-run-a-900ms` to `60-run-f-7000ms-collapsed`, `61-draft-approval-card`, `62-draft-detail-open`, `63-draft-edit-before-approve`, `64-draft-approved-or-connect`. Pick question: `65-run-midway`, `66-run-stopped`.
Outbound run: `70-outbound-a-1200ms` to `70-outbound-e-9800ms-approval`.
Ask pill and side panel: `20-ask-pill-on-pipeline`, `21-ask-pill-typed`, `22-side-chat-120ms`, `23-side-chat-landed`, `24-side-chat-settled`, `25-side-chat-empty`, `80-record-with-pill`, `81-side-chat-record-pending`, `82-side-chat-record-answer`, `90-side-chat-650ms-scaffold`, `91-side-chat-1000ms-scaffold`.
Agent chat: `30-agent-chat-idle`, `31-agent-reply-a-200ms-thinking`, `31-agent-reply-b-900ms-spawning`, `31-agent-reply-c-1600ms-scaffolding`, `31-agent-reply-d-2300ms-working`, `31-agent-reply-e-3200ms-reply`, `32-agent-chat-isha`.
Team threads: `40-team-thread-new`, `41-team-thread-a-600ms`, `41-team-thread-b-2500ms`, `41-team-thread-c-5000ms`.
Lists, genui, review: `50-threads-list`, `83-threads-list-after`, `51-build-genui`, `52-review-approvals`.
Reduced motion and dark: `92-reduced-motion-a-150ms`, `92-reduced-motion-b-800ms`, `92-reduced-motion-c-1600ms`, `93-dark-a-1000ms`, `93-dark-b-2400ms`.
