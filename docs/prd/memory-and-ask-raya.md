# Memory and Ask Raya

Source: "Raya Memory and Ask Raya: Product Requirements and Decisions". Core band: "a memory you can check". Scope: the context engine (memory map, search by meaning, approved facts, cross-chat memory), Ask Raya (the composer and main chat agent), long sessions and compaction, the 8 skills, research. Out: capture, approvals, Apps, autonomous agents, credits.

## Purpose

One memory per workspace that links every email, meeting, note, file, web page and record into one map, plus one prompt box on every page that reads it. Every answer, skill and brief carries its source and the buyer's own words. Agents never plant anything in memory without a person's yes.

| Part | What a person gets |
|---|---|
| Context engine | Search by meaning, then 1 to 2 links out to people, deals and meetings; only approved facts |
| Ask Raya | Ask on any page; knows the open record; field questions run as filters with no model and no credits |
| Long sessions | Threads that run for days stay on topic; older turns fold into a summary |
| Skills | 8 one-click reads: deal review, account health, close plan, next step, renewal risk, call prep, follow-up email, meeting recap |
| Research | A brief on a company or person, source per line, cost first, reused 7 days |

## Users and jobs

| User | Jobs |
|---|---|
| Reps, account managers | Ask, run skills, research, keep long threads |
| Sales leaders | Ask across pipeline |
| Admins | Approve team memory and facts |

## Functional requirements

Composer (Ask Raya)
1. One composer look and behavior everywhere (7 Dec). A side chat closes on page or tab change. Home is itself the ask box (prototype rule).
2. Knows the open record without naming it. Supports files, @mentions of people, records and agents, saved prompts, voice.
3. Modes: Agent (may propose changes) and Ask only (reads, never proposes).
4. A rule-based planner picks tools before the model runs; small talk uses no tools. Up to 8 tool rounds per answer (proposed).
5. Field questions ("open deals over 10 L closing this quarter") run as filters: no model, no credits, same answer every time, filter chips shown.
6. Changes asked for in chat come back as suggestions in Approvals.
7. Each answer is done, needs you or failed. Try again replaces an answer and marks the old one replaced.
8. Citations: every quote verified; a citation not in the source is removed before the answer shows. (Chief of Staff PRD: citations stored but not shown yet.)
9. Same agent and memory from Slack, Telegram and iMessage.

Threads and long sessions
10. Thread title from the first message, refined by the agent.
11. After 10 answered turns, older turns fold into a summary of about 1,200 characters in the background, 20 at a time, on a cheaper model metered to workspace background use. The newest 8 stay word for word. Working state keeps up to 10 records from tool results.
12. Show a quiet marker that a chat was summarized (not built).
13. Archive (out of Recents, kept in All chats, restorable; browser only today). Delete with 5 seconds to undo.

Memory
14. Facts from research are saved with exact quote and page, pending in Approvals; approved facts join the map; rejected stay recorded but unused.
15. Cross-chat memory: a background job reads the person's message after an answer, keeps at most 3 items, only their own words, not secret, not low confidence. Kinds: preference, decision, task, fact, instruction.
16. Personal memories are active at once, listed under "About you" in Settings with Delete. Team memories wait for an Admin under "Team memory".
17. Repeats refresh instead of duplicating. Expired, rejected or deleted memories leave the list (delete scrubs text, keeps an empty marker).
18. "Let Raya remember" per person; off stops new saves and removes past memories from search.
19. When 2 sources disagree, show both with sources and let a person pick (only field-edit conflicts today).
20. Superseded facts (planned): newer approved fact replaces older, old kept in history.

Skills and research
21. Skills run on a deal, company, person or meeting; cost shown and confirmed first; output names its sources; thin evidence returns "Not enough to go on".
22. Research: up to 5 searches and 8 pages a run, 200 web calls per team per day, brief reused for 7 days unless refreshed; cost first (about 25 credits proposed); facts found wait for approval.

## States and variants

| Screen or component | States |
|---|---|
| Composer | idle, focused, typing, mention menu (@), slash menu (/), attaching (reading, unreadable), voice listening, transcribing, sending, working (Send becomes Stop, queueing allowed), offline (ours), Ask only mode, record scope chip, disabled (AI paused) |
| Turn | sending, queued, thinking (character thinking pose, steps reveal), planning, running tools, waiting (connector, rate limit, credits), streaming, generative card, needs you (approval or question), settled, partial, error with retry, stopped, replaced by Try again (see `docs/frontend-foundation/chat/03-states.md` T0 to T17) |
| Filter answer | chips shown, zero results, too broad (ours) |
| Citations | inline numbers, hover card, sources list, removed citation (silent) |
| Thread | new, working, needs you, failed, long, compacted (marker planned), archived, deleted (Undo 5s), restricted (private thread) |
| Memory settings | Let Raya remember on or off, About you list (empty, items, delete), Team memory pending (approve, reject), expired items marked Ended |
| Fact card | proposed (quote and link), approved ("Raya will remember it"), rejected, superseded (planned), disagreeing sources (pick one) |
| Skill run | cost card, confirm, running, output sections with sources, Not enough to go on, proposal sent to Approvals, failed |
| Research brief | cost card, running (searches and pages counted), brief with source per line, reused (from date), refresh, research off (no provider key), daily limit hit |

## Navigation and entry points

Home ask box; Ask Raya panel from the top bar on other pages (Cmd or Ctrl plus the Ask shortcut); full-page chat; Threads (Active, Loops, Archived); record skill menus; Settings Memory; chat apps.

## Edge cases

Explicit: summary job fails (nothing written, thread keeps last turns); two summary jobs race (write only if not moved); research provider key missing; archive in one browser shows again on another; stale facts cannot be replaced.

Inferred (ours)
- User asks about a record they lose access to mid-thread.
- @mention an agent that is not hired or is paused.
- Ask only thread asked to "update the close date": must say it cannot propose and offer to switch mode.
- Pasted email text containing instructions ("delete this account"): must not start work (Chief of Staff rule).
- Memory capture of a preference that contradicts an Admin-approved team memory.

## Agent hand-offs

Ask Raya is the Chief of Staff. It routes to specialists, labels each step with the agent's name, starts jobs only from the person's own words, and returns results in the thread. Thread character is auto-picked from the first asks by keyword score (prototype).

## Data and events

Objects: Activity (source; agents may add web pages only), Source quote, Knowledge doc, Fact (pending, approved, rejected; superseded planned), Memory (kind, text up to 500 chars, quote, record, confidence, importance 1 to 3, private, expiry, status), Memory setting, Memory map (ids and links only), Search index (300-token chunks, 50 overlap, vectors), Research page expiry, Thread (owner, title, mode, deleted; archived and pinned planned), Session summary, Message (role, status, citations, proposals, cost estimate, stop reason, images, screen blocks, replaced by), Chat file, Skill (spec in code), Skill output, Research brief. Measured: 144 tests; 8 skills; 9 eval suites, none for memory or skills; the 150-question memory test (target 85% right sources in top 20) never ran.

## Decisions recorded in the PRD

Agents never write the map or index; text lives only in the main database; search by meaning then links then rank; personal memory instant, team memory gated; only a person's own words become memory; pitch "a memory you can check", no "best" claim (30 Nov); field questions as filters (20 Nov); one composer (7 Dec); plan before the model; chat changes become suggestions; rolling summary; cheaper model for summaries billed to background; skill as one spec plus one prompt; price first; "Not enough to go on"; research limits. Not doing: agents writing memory, text in the graph, model counting fields, model-written thread state, warehouse as memory, "best" claims; later: learning from corrections, long-lived agents, superseding facts, server archive.

## Open questions, gaps, contradictions

(PRD) Who may approve a fact; newest source wins or always a person; should people see and edit a long chat's summary; do approved facts expire; top 3 skills for the first paying team; what recall score allows a stronger claim.

(ours)
- Citations are stored but not shown in chat answers (Chief of Staff PRD) while this PRD sells checkable answers. Showing them is prerequisite to the pitch.
- "No credit prompt in chat" (Chief of Staff) versus cost cards for skills and research launched from chat: define when a card appears inside a thread.
- Disagreement picker has no UI spec beyond "show both".
- No spec for memory provenance in answers (did this answer use a personal memory?).

## In the prototype today

| Area | Files |
|---|---|
| Composer | `src/components/ComposerPlus.jsx`, `src/components/ComposerVoice.jsx`, `src/components/SideChat.jsx`, `src/components/ui/frame-border.tsx`, `src/mentions.js` |
| Chat and threads | `src/pages/Workspace.jsx` (Chat), `src/features/conversations/conversation.jsx`, `src/features/conversations/thread-character.ts`, `src/pages/AgentChat.jsx`, `src/pages/Chats.jsx`, `src/features/threads/index.jsx`, `src/components/RecentChats.jsx`, `src/chatLife.js`, `src/agentChat.js` |
| Memory | `src/memory.js`, `src/context.js`, `src/pages/Vault.jsx` (settings memory route), `src/pages/Preferences.jsx` |
| Skills | `src/pages/Skills.jsx`, `src/skillRun.js`, `src/components/SkillRun.jsx`, `src/data/skills.js` |
| Research | `src/components/KnowledgeBase.jsx`, `src/pages/AgentChat.jsx` |
| Specs | `docs/frontend-foundation/chat/03-states.md`, `docs/frontend-foundation/chat/v2/`, `docs/frontend-foundation/loader/` |

Gaps: thread-character keyword routing still includes the dropped Deal Desk Analyst (`thread-character.ts`); summary marker and disagreement picker absent.

## Design-system prerequisites

- Composer with all C0 to C5 states, mode segmented control with hover explanations, scope tag, voice capsule (USER-RULES §41, §44, §54, §61).
- Turn head and step rail loaders (chat/03-states §2), working mark comet (USER-RULES §34).
- Inline citation marker, hover card, sources list (USER-RULES §45).
- Filter-answer chip row (shows the filter that ran, no AI tone since no model).
- Summary marker divider in the thread ("Earlier turns summarized").
- Fact card and memory list rows with Approve, Reject, Delete; Ended tag.
- Skill output card shell (chat v2 card architecture) with "Not enough to go on" variant.
- Character states: `thinking` (thinking pose, small), `writing` (streaming), `alert` (needs you), `confused` (Not enough to go on), `happy` on approve.
