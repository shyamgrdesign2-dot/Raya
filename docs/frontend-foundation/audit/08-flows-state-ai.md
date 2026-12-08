# 08. Flows, state, search and the AI visual language

Owner: flows-and-state specialist. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: planning only. Nothing under `src/`, `tests/`, `package.json` or config was changed.

Scope: what happens to the user's work and attention inside a flow. Which surface an object opens in, breadcrumbs and the Back model belong to 07 (`audit/07-navigation-ia.md`); this file plugs into its URL grammar (07 §3.1), history rules (07 §3.2) and list restoration (07 §4.3), and owns everything 07 hands over: unsaved-changes guards, drafts, refresh recovery, undo, the search model, the AI visual language, and empty, loading and error states.

Inputs read: `README.md`, `DATA_MODEL.md`, `docs/PRD-raya-v1.md`, `docs/PRD-raya-v1-engineering.md`, `docs/product-principles.md`, `docs/messaging-and-lifecycle.md`, `docs/ux-e2e-happy-flow-2026-11-09.md`, `docs/screen-inventory-2026-11-08.md`, `docs/drawings/README.md`, `PLAN.md` (§2, §4.2, §6.7, §7.C.1, §9), audits 01 to 07, the user's `images/12.png` (Deals with "6 suggestions" and "Raya found 3 possible deals in email"), the HIMS UI godbook (`~/.claude/skills/hims-ui-godbook/SKILL.md`, `references/forms-and-drawers.md`, `form-patterns.md`, `interaction-accessibility.md`, `owner-rules-log.md`, `module-learnings.md`) and the HMS V3 code in `gen-hims-v3-admission-ui/HIMS-Frontend/radt-frontend/src` and `auth-frontend/src`.

House rules for this file and every string it specifies: no em dashes, sentence case, no emoji, digits for numbers, toasts one sentence at most 60 characters, buttons at most 3 words (PLAN §9.5).

NN/g heuristic tags used below: **H1** visibility of system status, **H2** match with the real world, **H3** user control and freedom, **H4** consistency and standards, **H5** error prevention, **H6** recognition over recall, **H7** flexibility and efficiency, **H8** aesthetic and minimalist design, **H9** recognise, diagnose and recover from errors, **H10** help and documentation.

---

## 0. Decisions in one screen

1. **Four save models, no fifth.** Instant commit with Undo (discrete actions), Autosave (long text inside something that already exists), Draft object (anything that runs on its own: jobs, automations, skills, journeys, imports), Explicit save with a guard (create dialogs and settings text). Every flow in §1 is assigned one in §2.
2. **Live things are never edited live.** A running job, automation, journey or skill changes only through a draft version that autosaves and is applied with one explicit action (Publish, Apply). Automations already work this way (`Automations.jsx:324-392`); everything else follows.
3. **One unsaved-changes registry** (HMS `useUnsavedChanges`, `radt-frontend/src/navigation/useNavigation.js:204`) guards in-app navigation, browser Back, overlay close, workspace switch, sign out and `beforeunload`, with one dialog: "Discard changes?" with Keep editing, Discard, and Save or Save draft.
4. **Nothing typed is lost to a refresh.** Composer text, open dialogs and explicit-save forms keep a local recovery copy and come back with a "Restored" strip; list state lives in the URL (07); drafts live in the store.
5. **Undo over confirm.** Every reversible action commits at once with an 8 second Undo toast, `⌘Z`, and a 20-entry session undo stack. Confirms stay only for irreversible or external effects (send to many, disconnect, forget memory, delete account). Single emails send after a 10 second "Sending" window.
6. **Search is two tools.** `⌘K` palette jumps anywhere (records, pages, actions, drafts, recent) with `>` actions and `@` people prefixes; `/` filters the list on screen and writes `?q=`.
7. **AI has its own colour, used sparingly.** Violet `--ai-*` (light fg `#6941C6`, dark `#B9A6FF`, both above 6:1), never on a primary or destructive button, never on confirmed data. A pending AI value carries a 12px AI mark and a dotted violet underline until a person accepts it.
8. **Every list has five designed states** (first-run empty, cleared, no results, error, locked) plus offline and partial-data banners, written per screen in §8.
9. **Skeletons only for known layouts after 300ms**, shown at least 400ms, pulse not shimmer, neutral colour. The AI working state is a separate thing: violet step list with real step labels, never a skeleton.
10. **The biggest hidden risk today is data loss, not looks:** two tabs overwrite each other's whole state (`store.jsx:1458`, no `storage` listener), composer text and the import wizard vanish on navigation, and no page guards a dirty form.

---

## 1. Flow catalogue

Every user flow with input, in the order a user meets them. "Saved today" is what the prototype does now. Paths are under `src/`. The persisted blob is `raya_state_v1` (`model.js:314`), written whole on every state change (`store.jsx:1458`); module stores keep their own keys (listed in §4.3).

### 1.1 Review and approve (the daily loop)

| # | Flow | Steps | Screens and components | User enters | Saved today |
|---|---|---|---|---|---|
| F1 | Approve a batch of agent emails | Open agent chat or Review, read batch, remove or edit drafts, Approve all | `pages/Review.jsx:37-100`, `pages/AgentChat.jsx:449-552`, `components/OutboundRun.jsx:128-290`, `pages/Plays.jsx:262` (BlastConfirm "Send N emails?") | Edits to email bodies, removals | `state.drafts` (`store.jsx:1217-1226` `draftBatchApprove`, `:1374-1419` remove, skip, restore). Edits are component state until approve |
| F2 | Decide one CRM change in the approvals drawer | Bell or "N suggestions", read quote, Approve, Edit (pencil) or Reject, or Approve all | `components/ReviewTable.jsx:19-57` rows, `:80-135` drawer; `components/Suggestion.jsx:54` toast | Edited value | `state.crm.suggestions`; Undo via `crmUndo` (`store.jsx:1104-1112`); bulk Undo `ReviewTable.jsx:94` |
| F3 | Approve one email draft from chat | Draft card in chat, Edit, Approve and send, Save for later or Decline | `components/Outputs.jsx:158-247` (DraftCard), `components/DraftWhy.jsx:11-21` | Subject, body | `state.drafts` (`draftCreate`/`draftUpdate` `store.jsx:1172-1174`, `draftApprove` `:1178-1190`, `draftUnsend` 15s `:1192-1200`) |
| F4 | Review deals found in email | Deals page line, Review, Create deal (prefilled) or Not a deal | `components/FoundInEmail.jsx:35-55`, `pages/Crm.jsx:172`, `NewDealModal` | Deal fields | Deal via `oppCreate`; dismissals in the inbox-deal store with Undo (`FoundInEmail.jsx:47`) |
| F5 | Morning brief decisions | Open brief, Approve, Edit, Reject, Approve with edits | `pages/Brief.jsx:87-170,258`, `Outputs.jsx:309-384` (UpdateCard) | Edited values | `state.drafts`, `state.crm.suggestions` |
| F6 | Meeting prep and follow-up | Open meeting, read brief, approve suggested field changes, edit follow-up draft, Queue to Approvals | `pages/Meetings.jsx:141-353` | Follow-up text, task picks | Draft via store; tasks; suggestions (`Meetings.jsx:294,314,352`) |
| F7 | Tasks | Tick a task done, Undo | `pages/Today.jsx:67,114` | None | `oppTask` toggle with Undo |

### 1.2 Agents, automations, skills, journeys

| # | Flow | Steps | Screens and components | User enters | Saved today |
|---|---|---|---|---|---|
| F8 | Hire an agent for a job | Library, open template sheet (`?a=`), Hire, land on job settings or agent chat | `pages/Agents.jsx:239-263` (Explore), `:444` (template detail), `components/Outputs.jsx:504` ("Hire {name}") | Choice only | `state.agents` via store `pickJob`/`startTemplate` |
| F9 | Set up a new outbound or inbound job | `#/agents/new?kind=`, describe ICP, review plan, turn on in review mode | `pages/Outbound.jsx:332-363`, `components/OutboundRun.jsx`, `outboundPlan.js` | Brief, ICP, settings | Component state until "turn on" (`Outbound.jsx:363`) |
| F10 | Tune a live job | Job settings, Edit brief, "Unsaved draft" bar, Save or Discard | `pages/Outbound.jsx:93-100`, `pages/Agents.jsx:657-734` ("Tuning saved") | Brief text, settings | Component state; written on Save |
| F11 | Pause, resume, remove an agent | Agent menu or chat header | `pages/Agents.jsx:149-150,183-186`, `pages/AgentChat.jsx:227-230` | None | Store; Remove has a confirm and no Undo |
| F12 | Create an automation by describing it | `#/automations/new`, type, "Draft it" (1400ms fake wait), review plan, "Open draft" | `pages/Automations.jsx:144-205` | Description | Description in component state (`:144`); plan becomes a draft automation in `raya.automations.v1` |
| F13 | Edit, test and publish an automation | Editor, edit steps (into a draft version), Test draft, Publish v(n) with BlastConfirm | `pages/Automations.jsx:323-392`, `components/AutomationMap.jsx` | Step config, name | Every `patch` writes `raya.automations.v1` (`data/automations.js:284-291`), no saved indicator |
| F14 | Create or edit a skill | Skills, Describe it or Upload, edit markdown, Save | `pages/Skills.jsx:46-67,70,204-238,278-373,436` | Markdown, name | `raya.skills.v1` (`data/skills.js:154-157`); edit is dirty-tracked (`Skills.jsx:278`) but unguarded |
| F15 | Edit a journey goal | Journey, edit name and goal, Save | `pages/Journeys.jsx:285-291` | Name, goal text | Store on Save; dirty unguarded |
| F16 | Start a team thread | Threads, describe a goal, agents reply, approve outcomes | `pages/TeamThread.jsx:38,84-125`, `components/TeamChat.jsx:40-60` | Goal text | `state.threads`; composer text is component state |

### 1.3 CRM data

| # | Flow | Steps | Screens and components | User enters | Saved today |
|---|---|---|---|---|---|
| F17 | Edit a deal field | Table cell (Enter, type, Enter or blur), board drag, record field, stage gate dialog when required fields are missing | `components/RecordTable.jsx:13-19,75`, `components/CrmField.jsx:38` (commit on blur), `pages/Crm.jsx:120-124` (`write`, `useStageGate`), `components/RecordViews.jsx:630` | Value | `crmEdit` into `state.crm.edits` and history; toast on board move only |
| F18 | Create a record | "New deal" (or company, person, lead, custom), dialog, Create | `components/RecordViews.jsx:284` (NewRecordModal), `NewDealModal`, `ui.jsx:82-98` Modal | Fields | Store on Create; Modal discard guard while open |
| F19 | Build a list (saved view) | Filter, Sort, Group, Columns, Layout; Save view, Save as, Rename, Delete, Pin | `pages/Crm.jsx:80-117,157-166`, `components/RecordViews.jsx:55-62,129` | Conditions | `state.crmViews` on Save; the unsaved draft view is component state (`Crm.jsx:96`); search `q` is component state (`:86`) |
| F20 | Bulk edit, trash, merge | Select rows, BulkBar, Update N, Move to trash, Merge 2 | `RecordViews.jsx:233,251`, `pages/Crm.jsx:120-134,192` | Field value, merge picks | Store and `raya.crm.local.v1`; trash and merge have Undo |
| F21 | Add an AI column | View More, Add AI column, question, 3-row dry run, Add | `RecordViews.jsx:594-615`, `pages/Crm.jsx:129-133` | Question | In the view (`setAi`) with Undo on remove |
| F22 | Import contacts, companies or deals | Pick object, upload or paste, map columns, map stages, dry run, import, Undo within 24h | `pages/Import.jsx:258-348` (4 steps), `:357-407` | File, mapping, stage map, overwrite flag | All wizard state in component state (`:260-268`); only the result log persists (`raya.imports.v1`, `:249-251`) |
| F23 | Convert a lead | Lead, Convert, dialog, Undo | `pages/Crm.jsx:299,430` | Deal fields | Store with Undo |
| F24 | Restore a field from history | Field history, Restore, confirm | `RecordViews.jsx:495` | None | Store (`crmEdit`) |
| F25 | Create or edit an event; import booth leads | Events, New event dialog; event page, Import booth leads | `pages/Events.jsx:118-133,176,241-242,353-382` | Event fields, CSV | Store; event delete has Undo (`:176`) |
| F26 | Fill a questionnaire (Autofill) | Open questionnaire, review each AI answer, edit, approve toggle, comment, mark complete, export | `pages/Autofill.jsx:50-132` | Answer edits, comments | Store on each change |

### 1.4 Knowledge, artifacts, connectors, chat

| # | Flow | Steps | Screens and components | User enters | Saved today |
|---|---|---|---|---|---|
| F27 | Connect a connector | Connectors, open sheet, Connect (simulated OAuth), first sync; write-back toggle | `components/ConnectSheet.jsx:173-238` | Account choice | `state.conn` |
| F28 | Disconnect a connector | Sheet, Disconnect, confirm listing paused jobs and memory to forget | `components/ConnectSheet.jsx:199,256-291` | Keep-memory and remove-deals choices | Store; no Undo |
| F29 | Create an artifact | Ask in chat ("make a pipeline dashboard"), artifact appears, open, share, refresh, delete | `store.jsx` `send` artifact branch (after `:1484`), `pages/Artifacts.jsx:45-176`, `artifacts.js` | Prompt, access level, refresh cadence | `state.published`; delete has Undo (`Artifacts.jsx:120`) |
| F30 | Edit knowledge facts, upload files, forget a source | Knowledge, edit fact in place, upload, remove; Memory, Forget all | `components/KnowledgeBase.jsx:47-133`, `pages/Vault.jsx:119,152-158` | Fact text, files | Store; Forget has a confirm and no Undo |
| F31 | Chat with Raya | Home composer, send, reply, follow-ups; mode Agent or Ask only; attachments; `/` commands; `@` mentions | `pages/Workspace.jsx:111-124,203`, `components/ui.jsx:438-475` (Composer), `components/ComposerPlus.jsx` | Message text, files | `state.chats` on send; unsent text is component state (`ui.jsx:439`) |
| F32 | Ask Raya beside a page | Ask pill, side chat with record context chip | `components/SideChat.jsx:33-95` | Text | As F31 (`SideChat.jsx:77`) |
| F33 | Chat with an agent | Agent page, message, see work trace, approve drafts | `pages/AgentChat.jsx:138-230,449-595` | Text | As F31 |
| F34 | Manage chats | Pin, rename, archive, delete (Undo 5s), clear (confirm) | `components/RecentChats.jsx:8,61-62`, `components/Assist.jsx:120-134`, `store.jsx:1267-1273` | New title | Store |
| F35 | Global search | `⌘K`, type, arrows, Enter; "Ask Raya: q" | `components/GlobalSearch.jsx:105-196`, `App.jsx:157-170` | Query | Not saved |

### 1.5 Settings, account, onboarding

| # | Flow | Steps | Screens and components | User enters | Saved today |
|---|---|---|---|---|---|
| F36 | Change a text setting (workspace name, billing email, profile, time zone) | Settings section, edit, Save or Discard | `pages/Settings.jsx:135-233`, `components/ui.jsx:311-314` (SectionSave) | Text | Store on Save; dirty is not guarded on leave |
| F37 | Change a discrete setting (toggles, selects, brief time, qualification mode, approval rules) | Flip, toast with Undo | `pages/Preferences.jsx:28,44`, `pages/Admin.jsx:262,305,333`, `pages/CrmSettings.jsx:44` | Choice | Store or `raya_crm_settings_v1` with Undo |
| F38 | Change the data model | Objects, fields, stages; Build from a description; AI-fill fields with dry run | `pages/CrmSettings.jsx:75-334,556` | Field definitions | `raya_crm_settings_v1` (`data/crmSettings.js:165-182`) |
| F39 | Invite people | Invite modal, emails, copy link, revoke | `components/Invite.jsx:27-35` | Emails | Store |
| F40 | Sign in, first-run setup | `#/signin`, Start free, Welcome proposal, Build your CRM, Get started | `pages/Auth.jsx`, `pages/Welcome.jsx:86-138`, `pages/Build.jsx:78-195`, `components/Onboarding.jsx` | Company description, picks | Store; website prompt via `sessionStorage raya_hero_prompt` (`main.jsx:49-57`, `Workspace.jsx:112-114`) |
| F41 | Delete account | Profile, Delete account, confirm | `pages/Preferences.jsx:155-170` | None | Store reset |

---

## 2. Persistence decisions per flow

### 2.1 The four models

| Model | When | Behaviour | Indicator | Guard |
|---|---|---|---|---|
| **U: Instant commit + Undo** | One discrete action on something that exists: approve, reject, toggle, stage move, field commit, tick, pin, archive, soft delete | Writes in the same frame (optimistic, PLAN §9.1); toast "{Object} {past verb}." with Undo 8s; `⌘Z`; pushed on the undo stack (§5) | The changed element flashes `--accent` 1200ms (`useJustChanged`, PLAN §8.4) | None (H3 by Undo, not by confirm) |
| **A: Autosave** | Long text inside an object that already exists and is not live-running: a fact, an answer, a pending email body, a meeting follow-up draft, a chat composer | Debounce 800ms after the last keystroke; flush at once on blur, `Enter`, route change, `visibilitychange: hidden`, `pagehide` | Status text beside the title or footer: nothing at rest, "Saving" only if the write takes more than 300ms, "Saved" for 2s then "Saved 10:42"; on failure "Not saved" with Retry (red, `role="alert"`) | None while saves succeed; a failed save registers as dirty (§3.2) |
| **D: Draft object** | Anything that runs on its own once on (jobs, automations, skills, journeys, signal plays) and multi-step setups (new job, new automation, import) | The object exists with status Draft from the first meaningful input (a name or 20 typed characters); content autosaves as in A; one explicit action makes it live (Turn on, Publish, Apply changes, Import). Live objects edit through a draft version; the live version keeps running until Publish (`Automations.jsx:336-340` pattern) | Status badge "Draft" plus the A indicator; a live object with a pending draft shows "Draft v4" next to "Live v3" (PLAN §7.F) | None on leave (nothing is lost); toast on first leave "Draft saved." with Open |
| **S: Explicit save + guard** | Create dialogs (the record does not exist yet), settings text fields (changing them half-typed would be wrong), merge, convert, filter builder | Nothing writes until Save, Create or Apply; `⌘S` or `⌘Enter`; Save is a plain button at rest and becomes primary when dirty (`ui.jsx:311-314` rule, kept); a local recovery copy is written on every change (§4.2) | SaveBar (PLAN §7.G) with "Unsaved changes", Discard, Save | Registry guard (§3.2) on close, navigation, Back, refresh |

Choosing rule (H5, H3): if Undo can fully restore it, use U. If the user is writing prose into something that already exists, use A. If the thing will act on its own when finished, use D. Use S only when a half-written state would be wrong to store (a record without its required fields, a billing email mid-edit). "No persistence" is reserved for search queries and ephemeral popovers.

### 2.2 Per flow

| # | Flow | Model | Detail | Where it lives (target) | Today | Gap |
|---|---|---|---|---|---|---|
| F1 | Batch emails | U for approve, remove, skip; A for body edits | Approve all goes through BlastConfirm only above 10 emails (numbers stated), then a 10s "Sending" window with Undo (§5.4). Body edits autosave into the pending draft and mark it "Edited" | `state.drafts` | Edits are lost if the user navigates before approving | Edits unsaved; no send window on batches |
| F2 | Drawer CRM change | U | Inline edit: `Enter` commits and approves, `Esc` cancels; closing the drawer while an inline edit is open asks (§3.3, overlay variant) | `state.crm.suggestions` | Drawer closes on scrim or Esc and drops the edit (`ReviewTable.jsx:96`) | Unguarded inline edit |
| F3 | Chat draft | A for edits, U for approve and decline | Approve enters the send window (§5.4) | `state.drafts` | Unsend allowed 15s in the reducer (`store.jsx:1197`) but the toast lives 5s (`store.jsx:1472`) | Window mismatch |
| F4 | Found in email | S (create dialog), U (Not a deal) | Prefilled values carry the AI mark until edited or created (§7.4) | `oppCreate` | Prefill looks human-entered | AI provenance lost on create |
| F5 | Brief decisions | U | Same as F2 | store | OK | None |
| F6 | Meeting follow-up | A then U | Follow-up body autosaves; Queue to Approvals is U | `state.drafts` (status `saved`) | Component state | Lost on navigation |
| F7 | Tasks | U | Exists (`Today.jsx:67`) | store | OK | None |
| F8 | Hire | U | Hire creates the job in review mode at once; toast "Renewals Manager hired." with Undo (removes job, keeps nothing sent) | `state.agents` | No Undo | Add Undo |
| F9 | New job setup | D | Draft job appears in Jobs with status Draft once named; resumes at the step left; Turn on is the explicit action | `state.agents` (status `draft`) | Component state | Lost on navigation or refresh |
| F10 | Tune a live job | D (draft version) | Edits autosave into `draftOf(job)`; header shows "Draft changes" with Apply changes and Discard (Discard is U with Undo) | `state.agents[].draft` | "Unsaved draft" bar in component state (`Outbound.jsx:100`) | Lost on navigation; the copy says "draft" but nothing is saved |
| F11 | Pause, resume, remove agent | U | Remove becomes U: jobs stop, chat and history kept 30 days, Undo restores (§5.3) | store | Confirm, no Undo | Replace confirm with Undo |
| F12 | Describe an automation | A to recovery, then D | Description text keeps a recovery copy; "Open draft" creates the Draft automation. Remove the 1400ms fake delay (PLAN §9.1) | recovery `raya:recover:v1:…:automation-new`, then `raya.automations.v1` | Component state (`Automations.jsx:144`) | Lost on navigation |
| F13 | Edit automation | D (exists) | Keep; add the A indicator ("Saved 10:42") to the header | `raya.automations.v1` | Silent writes on every patch | No indicator (H1) |
| F14 | Skill | D | Built-in skills read-only; custom skill edits autosave as a draft; Save publishes ("Raya uses it in chat now") | `raya.skills.v1` (`draft` field) | Dirty with Save, no guard (`Skills.jsx:278,358`) | Edits lost on leave |
| F15 | Journey goal | D | As F14 | `state.journeys[].draft` | Dirty with Save, no guard (`Journeys.jsx:285-291`) | Edits lost on leave |
| F16 | Team thread | A (composer) | As F31 | composer store | Component state | Lost |
| F17 | Field edit | U | Commit on `Enter` or blur, `Esc` cancels (keep `RecordTable.jsx:13`); every commit gets the Undo toast "Close date updated." (today only board moves toast) | `crmEdit` | Inconsistent toast | Undo missing on table and record edits |
| F18 | Create record | S | Recovery copy; on create the dialog closes and the record opens as a peek (07 §3.3) | store | Modal guard exists (`ui.jsx:80-97`) but marks dirty on first keystroke and never clears | Guard is "touched", not "changed" |
| F19 | Saved view | Live state in the URL; Save view is S without a guard | Unsaved view edits survive refresh (URL, 07 §4.3) and return (sessionStorage, §4.1); the tab shows a dirty dot with Reset and Save view; leaving never asks (exploration should not be blocked, H3, H8) | URL + `state.crmViews` | Draft view in component state (`Crm.jsx:96`); "Save view" shows on load (`images/12.png`, PLAN §10.4 bug) | Lost on refresh; false dirty on load |
| F20 | Bulk | U | Bulk above 25 rows: BlastConfirm stating counts, then still Undo | store | Trash and merge have Undo; bulk Update has none (`Crm.jsx:120-124`) | Add Undo to bulk Update |
| F21 | AI column | U | Exists | view | OK | None |
| F22 | Import | D (import session) | The session (file, mapping, stage map, step) autosaves; leaving mid-way keeps it; Import page and palette show "Resume import of deals.csv"; the dry run is the confirm; result keeps Undo 24h (`Import.jsx:311`) | IndexedDB `raya-import` (files can be MBs), step in `?step=` | All component state (`Import.jsx:260-268`) | A refresh at step 3 loses the file and mapping |
| F23 | Convert lead | S then U | Exists | store | OK | None |
| F24 | Restore from history | U | Restore commits at once with Undo; drop the confirm dialog (`RecordViews.jsx:495`) | store | Confirm | Swap to Undo |
| F25 | Event | S (dialog), U (delete) | Exists | store | OK; dialog guard as F18 | Guard quality |
| F26 | Autofill | A per answer, U for approve toggle | Saved indicator per answer row | store | Writes on change, no indicator | Indicator |
| F27 | Connect | None (external OAuth) | State machine: Connecting, Connected, Needs attention; a failed OAuth returns to the sheet with the reason (H9) | `state.conn` | Simulated | Error state |
| F28 | Disconnect | Confirm (external effect, cascades) | Keep the consequence list (`ConnectSheet.jsx:256-291`, a good blast-radius pattern) | store | OK | None |
| F29 | Artifact | U (share level, refresh cadence, delete); A (title rename) | Exists | `state.published` | OK | None |
| F30 | Knowledge | A (fact text), U (remove file), confirm (Forget all, irreversible) | Fact edit autosaves; `Esc` reverts to the value at edit start | store | Explicit save per fact (`KnowledgeBase.jsx:54`) | Indicator; Forget stays confirm |
| F31 to F33 | Composer | A to local storage | Per conversation key; restored when the conversation opens; cleared on send; threads with unsent text show "Draft" in the sidebar and palette (Slack pattern, H6) | `raya:composer:v1:<user>:<thread>` | Component state (`ui.jsx:439`, `SideChat.jsx:77`) | Lost on every navigation |
| F34 | Manage chats | U | Clear chat becomes U (soft clear, Undo) instead of a confirm (`Assist.jsx:120-134`) | store | Confirm | Swap |
| F35 | Search | None | Query kept 30s after close (PLAN §6.7) | memory | None | OK |
| F36 | Text settings | S | SaveBar, guard, recovery copy | store | SectionSave without guard | Unguarded |
| F37 | Discrete settings | U | Exists | store | OK | None |
| F38 | Data model | U for edits, S for the new-field dialog, D for "Build from a description" | Exists for edits (`CrmSettings.jsx:44`) | `raya_crm_settings_v1` | OK | Builder draft |
| F39 | Invite | S | Dialog with recovery copy; revoke link is U | store | No guard on typed emails | Guard |
| F40 | Onboarding | A per step | Step answers autosave; reload returns to the same step with answers (`?step=`) | store | Partial | Step state |
| F41 | Delete account | Confirm, type the workspace name | Irreversible | store | Plain confirm (`Preferences.jsx:169-170`) | Typed confirm |

---

## 3. Unsaved-changes and draft system

### 3.1 What the code does today

| ID | Finding | Evidence |
|---|---|---|
| G1 | **No `beforeunload` anywhere.** The only window listener on navigation is `hashchange`. | `store.jsx:1461`; grep for `beforeunload`, `useBlocker`: 0 hits |
| G2 | **Two tabs overwrite each other.** The whole state is written on every change and nothing listens to the `storage` event, so the last tab to change anything wins and silently erases the other tab's work. | `store.jsx:1458`; grep `addEventListener('storage'`: 0 hits |
| G3 | **Every dispatch stringifies the whole blob** (chats, drafts, runs, history) synchronously; write errors, including quota, are swallowed. | `store.jsx:1458` (`try { ... } catch {}`) |
| G4 | **Only `Modal` has a discard guard**, and it is "touched" not "changed": one keystroke marks it dirty forever, even after the user deletes what they typed. | `ui.jsx:80-97` (`dirty` ref set in `typed`, never reset) |
| G5 | **Side panels and the approvals drawer close with no guard** on Esc or scrim. | `SidePanel.jsx:10-14`, `ReviewTable.jsx:96` |
| G6 | **Pages with dirty state are never guarded**: settings sections, skill editor, journey goal, job brief "Unsaved draft" bar. | `Settings.jsx:135,169,227`; `Skills.jsx:278`; `Journeys.jsx:285`; `Outbound.jsx:97-100` |
| G7 | **Composer text is lost on every navigation and refresh** (Home, chat, Ask Raya, agent chat, team thread). | `ui.jsx:439`, `SideChat.jsx:77`, `TeamChat.jsx:40` |
| G8 | **The import wizard keeps file, mapping and step only in memory.** | `Import.jsx:260-268` |
| G9 | **List search, unsaved view edits and selection are component state**; a refresh resets them, and the view shows "Save view" on load. | `Crm.jsx:86,96-97,117`; `images/12.png` |
| G10 | **Confirm infrastructure is ad hoc**: one `confirmAsk` slot for 3 kinds (`store.jsx:1789`, `App.jsx:299-301`), and about 12 hand-built danger modals with different copy ("Cancel" / "Remove", "Back" / "Delete"). | `Agents.jsx:183`, `AgentChat.jsx:227`, `Vault.jsx:155`, `Assist.jsx:130`, `ConnectSheet.jsx:276`, `Preferences.jsx:169` |
| G11 | **One toast at a time, 5s with an action, 2s without**; a second toast replaces the first and its Undo is gone. | `store.jsx:1466-1474` |
| G12 | **`⌘Z` only undoes while the toast is visible.** | `App.jsx:175-180` |
| G13 | **Send undo window mismatch**: the reducer allows unsend for 15s, the toast disappears at 5s. | `store.jsx:1197`, `:1472` |
| G14 | **Drafts exist only for automations.** "Draft" means three different things: an agent email waiting (`state.drafts`), an automation draft version, and a UI bar that saves nothing (`Outbound.jsx:100`). | as cited |
| G15 | **Settings back uses its own sessionStorage key**, unrelated to history. | `App.jsx:259`, `Settings.jsx:54`, `Shell.jsx:165-168` (07 B5 owns the fix) |
| G16 | **Fake latency** hides real status: 400ms route hold, 1400ms automation draft. | `PageGuard.jsx:45-66`, `Automations.jsx:149` |

### 3.2 The registry (one mechanism for every exit)

Reuses HMS V3's design: a central store of dirty forms (`radt-frontend/src/navigation/useNavigation.js:204` `useUnsavedChanges({dirty, label, save})`), one app-level dialog (`navigation/NavigationGuard.jsx:93-112`, copy in `navigation/useGuardText.js:26-34`), a single `beforeunload` listener active only while something is dirty (`navigation/navigationStore.js:645-650`), baseline comparison so a freshly loaded record never reads as dirty (`useNavigation.js:241-262` `useBaselineDirty`), and dirtiness counted only after a user gesture (`tesseract-kit/README.md:537` `useFormGuard`). Raya improves on one HMS gap: HMS cannot guard browser Back because it uses `BrowserRouter` (`tesseract-kit/flows/FlowRoute.jsx:18-20`, "Back on a dirty drawer discards"). Raya moves to TanStack Router (07 §5.3), whose `useBlocker({ shouldBlockFn, withResolver: true, enableBeforeUnload })` blocks Back, forward and in-app navigation through one code path.

```
src/lib/unsaved/
  registry.ts          Map<key, { label, scope, dirty(), save?, saveDraft?, kind: 'form' | 'draft' | 'autosave' }>
  useUnsavedChanges.ts register on mount, unregister on unmount; dirty = !isEqual(current, baseline)
  useBaseline.ts       baseline set on load and after save; re-based when a different record loads
  useGuardedClose.ts   wraps an overlay's onOpenChange(false): asks when its scope is dirty
  GuardDialog.tsx      the one AlertDialog (copy below), rendered once in AppShell
  RouterBlocker.tsx    useBlocker({ shouldBlockFn: ({ next }) => registry.blocks(next), withResolver: true,
                                    enableBeforeUnload: () => registry.hasUnsavedForm() })
```

Rules:
- **Dirty means changed, not touched.** `dirty = !isEqual(normalize(current), normalize(baseline))`, trimmed strings, so typing and deleting returns to clean (fixes G4). Programmatic changes (prefill, AI suggestion insert) re-base only when the user did not touch the field yet.
- **What registers:** S forms (`kind: 'form'`), D and A editors while a save is in flight or has failed (`kind: 'autosave'`; on exit the registry first flushes, and asks only if the flush fails). Drafts never ask when their autosave succeeded.
- **Scopes:** each registration has a scope (`page`, `overlay:<id>`, `sheet-level:<n>`). Closing an overlay checks its own scope only; navigating checks all. Stacked sheets ask top-down, each with its own dialog (HMS `forms-and-drawers.md:26-27`).
- **Exits covered:** in-app links, sidebar, palette, `G` sequences, record pager J/K, browser Back and forward, overlay X, scrim, Esc, sheet level-2 back chevron (07 N2), page tabs that unmount content, workspace switch, sign out, session expiry re-auth, `beforeunload` (refresh, close tab, external link in the same tab).
- **Page tabs keep forms mounted** (hidden, not unmounted) when they hold a dirty form, so switching record tabs never asks and never loses input.
- **One ask per exit.** A second close request while the dialog is open is ignored (HMS `tesseract-kit/overlays/FloatingDrawer.jsx:278-302`).
- **`beforeunload`** is attached only while an S form is dirty (browsers show their own text; ours is not shown). Autosave and drafts flush on `pagehide` and never trigger it. Before the browser prompt, the recovery copy is already written, so even "Leave" loses nothing within 24 hours (§4.2).
- **Cross-tab.** Drafts and the store broadcast on a `BroadcastChannel('raya')`. A draft open in two tabs: the tab that did not write shows a strip "This draft changed in another tab." with "Load latest" (H1, H5). Fixes G2 together with §4.4.

### 3.3 Dialog copy (exact)

One `GuardDialog` (AlertDialog, 400 wide, PLAN `--dialog-sm`). Initial focus on **Keep editing** (the safe choice, H5). `Esc` and the scrim mean Keep editing. Destructive is a red outline button on the left; the save action is the single primary on the right (PLAN P2: an overlay is its own view).

| Exit | Title | Body | Buttons (left to right) |
|---|---|---|---|
| Close a dialog or sheet with an S form (New deal, New event, Invite, Convert lead, Merge, filter builder) | Discard changes? | Your changes to {New deal} will be lost. | Discard · Keep editing · **Save** (only when valid; label is the form's own verb: Create, Save, Apply) |
| Leave a page with an S form (settings section, profile) by link, Back, palette, sign out | Discard changes? | You have unsaved changes in {Workspace settings}. | Discard · Keep editing · **Save and leave** (only when valid) |
| Same, but the form is invalid | Discard changes? | You have unsaved changes in {Profile}. 1 field needs a fix before it can be saved. | Discard · **Keep editing** (primary, focus) |
| An autosave or draft whose last save failed | Changes not saved | Raya could not save your last changes to {Follow-up after demo}. | Discard · Keep editing · **Try again** |
| An inline edit open in the approvals drawer or a table cell when the container closes | Discard changes? | Your edit to {Close date} will be lost. | Discard · Keep editing · **Save** |
| Refresh or close tab with an S form dirty | Browser's own dialog | (not customisable) | Browser's own |

Rejected alternatives: HMS's three-button "Stay on this screen / Discard and continue / Save and continue" (`useGuardText.js:26-34`) is clear but long; PLAN §9.5 caps buttons at 3 words. HMS's drawer body "Are you sure you want to close?" (`floatingDrawerContext.js:41-46`) asks a question the title already asks (P8 say it once).

### 3.4 Drafts: what they are, where they live, how they resume

Godbook owner rule AR-04 (`owner-rules-log.md:246`): "Drafts = server Draft status, not local autosave". Raya adopts it: a **Draft is an object with status Draft** in the store (server later), visible to its owner, listed where its kind lives. A **recovery copy** is a different thing (§4.2): a local, private, 24-hour safety net for S forms and composers. The two never share a name in the UI: only Draft objects are called drafts; a recovery copy says "Restored".

Draft kinds and entry points (H6: recognition over recall, no new sidebar row):

| Kind | Becomes a draft when | Listed in | Resumes at | Made live by |
|---|---|---|---|---|
| Job (new) | Named, or 20 characters of brief | Agents > Jobs, status filter "Drafts" (PLAN §10.3 ToggleGroup) | The step left (`?step=`) | Turn on |
| Job (live, changed) | First edit | Job page header "Draft changes" badge | Job settings, draft view | Apply changes |
| Automation | "Open draft" or Start blank | Automations, status chip "Draft" (exists, `Automations.jsx:67`) | Editor, draft version | Publish v(n) |
| Skill (custom) | First edit | Agents > Skills, "Drafts" filter | Skill editor | Save |
| Journey (changed) | First edit of goal or steps | Journey header badge | Journey instructions tab | Save |
| Import session | A file is loaded | Import page top card "Resume import of deals.csv, 8 of 12 columns mapped"; palette | The step left | Import |
| Email (user-written or edited) | Saved for later, or edited and left | Inbox "Needs you", group "Your drafts" | The compose sheet (`?peek=compose`) | Approve and send |
| Composer text (not a Draft object) | Any unsent text | Sidebar thread row "Draft" label; palette | The conversation, caret at end | Send |

Cross-type entry points: the palette's empty state shows a **Your drafts** group (up to 5, newest first) when any exist; Home "Needs you" shows one row "3 drafts to finish" linking to the palette with `>drafts`. Drafts older than 30 days get a "Stale" badge and a weekly digest line; they are never deleted silently.

Copy:
- First leave of a new draft: toast "Draft saved." with Open (one per draft per session).
- Discard draft (menu item, never a button at rest): U with toast "Draft discarded." Undo.
- Draft badge: "Draft"; with time on hover "Draft, saved 2:43 PM" (godbook DR-17 single tag, `owner-rules-log.md:173`).

### 3.5 Recovery strip (after refresh, crash or tab close)

Pattern from HMS `NurshingWorkbench/PatientCare/autosave/DraftRestoredBanner.jsx:41-59` and layout rule DR-11 (`forms-and-drawers.md:63`: full-width sticky strip under the header, never in the header). Raya restores **automatically** (the user wanted their text) and offers a way out, instead of HMS's Restore/Discard question (H3 without an extra decision, H8).

| Case | Strip text | Action |
|---|---|---|
| Recovery copy newer than the saved data | Unsaved changes from 2:43 PM restored. | Discard (link) |
| Saved data changed after the copy (someone else edited the record) | Your unsaved changes from 2:43 PM are older than this deal. | Restore · Discard |
| Composer restored | none (the text is simply there; the thread row says "Draft") | |
| Import session | card on Import: Resume import of deals.csv. 8 of 12 columns mapped. | Resume · Discard |

---

## 4. Refresh and return restoration

### 4.1 What survives, and how

Principle: the URL holds what is shareable and defines the place (07 owns it); `sessionStorage` holds what belongs to this tab's visit; `localStorage` holds what belongs to this person on this device; the store holds what belongs to the account. Every key is user-scoped and namespaced `raya:<area>:v<n>:<userId>[:<id>]`.

| State | Survives refresh via | Key or param | Scope and TTL | Owner |
|---|---|---|---|---|
| Route, record, record tab | URL path | `/deals/<id>/<tab>` | Shareable | 07 |
| Open sheet and its level 2 | URL | `?peek=deal:006X~compose` | Shareable | 07 |
| Open create dialog | URL | `?new=deal` (+ recovery copy for typed fields) | Shareable | 07 + 08 |
| Inbox sheet and its tab | URL | `?inbox=needs` or `?inbox=updates` | Shareable | 07 |
| List view, layout, search, filters, sort, group | URL, replace | `?view=open&layout=table&q=acme&f=…&s=-amount` | Shareable | 07 |
| Unsaved edits to a saved view, when returning by sidebar (no params) | sessionStorage | `raya:viewdraft:v1:<user>:<object>:<viewId>` | Tab, until Save or Reset | 08 |
| Row selection | sessionStorage | 07 §4.3 | Tab, 30 min | 07 |
| Scroll of main, table, board columns | Router scroll restoration | element ids `main`, `table-<id>`, `board-col-<stage>` | History entry | 07 |
| Chat thread scroll | Bottom-anchored unless the user scrolled up; then sessionStorage | `raya:scroll:v1:<user>:<chatId>` | Tab | 08 |
| Last opened row focus | `history.state.openedId` | | Entry | 07 |
| Settings section, Knowledge tab, Automations editor tab | URL path or param | `/settings/profile`, `?tab=facts`, `/automations/<id>/test` | Shareable | 07 |
| Wizard step (Import, New job, onboarding) | URL | `?step=2` | Shareable within the user | 08 |
| Composer text | localStorage | `raya:composer:v1:<user>:<thread>` (`home`, `ask:<record>`, `chat:<id>`, `agent:<id>`, `thread:<id>`) | Device, 7 days, cleared on send and sign out | 08 |
| S form input (dialog, settings) | localStorage recovery copy | `raya:recover:v1:<user>:<formKey>:<recordId>` | Device, 24 h (HMS local TTL, `autosave/draftKeys.js:4,10`), cleared on save, discard, sign out | 08 |
| Import session (file and mapping) | IndexedDB | db `raya`, store `import-sessions` | Device, 7 days | 08 |
| Drafts (jobs, automations, skills, journeys, emails) | Store | status `draft` | Account | 08 |
| Automation canvas viewport (zoom, pan) | sessionStorage | `raya:canvas:v1:<user>:<automationId>` | Tab | 08 |
| Ask Raya panel open, its chat | sessionStorage | `raya:ask:v1:<user>` | Tab | 08 (01 owns the panel) |
| Sidebar collapsed, theme, density, motion, record rail, column widths, folded sections | localStorage | today `raya_side_mini`, `raya_theme`, `raya_rp_props`, `colsKey(id)`, widthKey, `raya_recents_folded`, `raya_journey_view`; target `raya:pref:v1:<user>:<name>` | Device | 01, 05 |
| Recently viewed | localStorage | `raya:recent:v1` (07 §4.5) | Device, 20 items | 07 |
| Palette query | Memory | | 30 s after close (PLAN §6.7) | 08 |
| Undo stack | Memory only | | Session; after reload, Decisions rows keep their own Undo (`Admin.jsx:333`) | 08 |
| Open menus, popovers, tooltips, filter popover | Not restored | | | |

### 4.2 Recovery copy format

```ts
// src/lib/persist/recover.ts
type Recovery<T> = { v: 1; at: string; baselineAt: string; route: string; label: string; data: T }
writeRecovery(formKey, recordId, data)   // throttled 500ms, on every change while dirty
readRecovery(formKey, recordId)          // on mount, before first paint of the form
clearRecovery(formKey, recordId)         // on save, discard, sign out
```

`baselineAt` is the saved record's `updatedAt` when editing began; it decides between the two strip texts in §3.5. Passwords, tokens and card fields are never written (`autocomplete="off"` fields are excluded by a `persist={false}` prop on the field).

### 4.3 Every storage key in the app today (to migrate)

`raya_state_v1` (`model.js:314`), `raya_theme` (`theme.js:4`), `raya_side_mini` (`App.jsx:147`), `raya_notif_seen` (`Notifications.jsx:14`), news seen (`RailPanels.jsx:21`), `raya_recents_folded` (`RecentChats.jsx:21`), meeting record pref (`data/meetings.js:197`), `raya_crm_settings_v1` (`data/crmSettings.js:165`), `raya.skills.v1` (`data/skills.js:154`), `raya.automations.v1` and `raya.backup.stepJobs.v1` (`data/automations.js:284,305`), `raya.crm.local.v1` (`data/crmViews.js:92`), `raya_journey_view` (`Journeys.jsx:153`), `raya_no_starters` (`Artifacts.jsx:45`), table widths (`RecordTable.jsx:32`), DataTable columns (`DataTable.jsx:28-41`), `raya_rp_props` (`Crm.jsx:317`), `raya.imports.v1` (`Import.jsx:249`); sessionStorage `raya_hero_prompt` (`main.jsx:57`, `Workspace.jsx:113`, `KnowledgeDocs.jsx:69`), `raya_settings_back` (`App.jsx:259`), Guide keys (`Guide.jsx:16-17`). Three naming styles (`raya_`, `raya.`, none), none user-scoped: on a shared browser a second sign-in sees the first person's preferences and composer text. Migration: one `src/lib/persist/` module, read old key once, write new key, delete old (the pattern `model.js:321-326` already uses).

### 4.4 Store persistence (fixes G2, G3)

- Write on change, **debounced 250ms and coalesced** with `requestIdleCallback` (timeout 1000ms); flush synchronously on `pagehide` and `visibilitychange: hidden`.
- **Cross-tab:** after each write, post `{ rev, by: tabId }` on `BroadcastChannel('raya')`; other tabs reload the blob and merge by entity (`id` + `updatedAt`, newest wins per entity, not per blob). Until per-entity merge exists, a tab that receives a newer `rev` while it has unsynced changes shows "Raya is open in another tab. Reload to see the latest." with Reload (H1, H5).
- **Quota:** on `QuotaExceededError`, drop the oldest run logs first (`RUN_LOG_CAP`), then show a persistent alert "This browser is out of space for Raya. Older activity was removed." (H9). Never fail silently.
- Size budget: the blob stays under 2 MB; a dev-only console warning above 1.5 MB.

---

## 5. Undo model

### 5.1 Principle

Undo instead of a confirm whenever the effect is internal and reversible (H3, H5: confirms that fire on every action train people to click through). Confirm only when the effect leaves Raya, cascades into things the user cannot see, or cannot be reversed. A bulk action that is reversible but large gets both: a blast-radius confirm stating numbers (`ui.jsx:100-112` BlastConfirm, kept) and Undo after.

### 5.2 Toast spec

- sonner stack bottom-right, at most 3 visible, newest on top (PLAN §8.1); lifted above the Ask bar (e2e problem 11, `ux-e2e-happy-flow-2026-11-09.md`).
- Text: "{Object} {past verb}." at most 60 characters, names the object ("Acme Corp moved to Negotiation."), never "Success".
- Undo toast lives **8 seconds** (today 5s, `store.jsx:1472`); pauses on hover and focus (keep `holdToast`, `store.jsx:1473`); a toast without an action lives 4s (today 2s, too short to read 60 characters).
- Undo runs the inverse, then a 4s toast "{Change} undone." with no action. If the inverse is no longer valid (the field changed since), the toast says "Can't undo. Close date changed since." (rule from `store.jsx:1104-1105`, kept).
- Every Undo is also announced politely (PLAN §9.4).

### 5.3 Undo stack

- Session memory, newest 20 entries, each `{ id, label, at, undo(), canUndo() }`, pushed by every U action.
- `⌘Z` (outside text fields) undoes the newest entry whose `canUndo()` is true, **even after its toast closed**, for up to 10 minutes (fixes G12). No redo; `⌘⇧Z` stays the browser's.
- After 10 minutes or a reload, record-level history (field History, Restore) and the Decisions log per-row Undo (`Admin.jsx:333`, e2e fix 4) remain the way back.
- Soft delete: records, chats, artifacts, automations, skills, views and agents go to Trash for 30 days (Settings > Trash and duplicates exists); Undo is "restore from Trash".

### 5.4 Delayed send

Email is the one irreversible external action on the daily path. Approve puts the email into **Sending** for 10 seconds: the toast reads "Sending to Maya Patel." with Undo and a 10s countdown ring; the row shows "Sending" with the AI-neutral status colour. Undo returns it to pending with edits intact. Batches use one toast for the batch ("Sending 9 emails." Undo). The reducer window (`draftUnsend`, 15s at `store.jsx:1197`) must equal the toast lifetime. PLAN open question 7 proposes 5s; 10s is recommended because Raya users approve in quick runs and notice a wrong recipient on the next row, not in the same breath (Gmail offers 5 to 30s). Sequence steps (`origin: 'step'`) get the same window before the step advances.

### 5.5 Every destructive or bulk action: today and target

| Action | Where | Today | Target | Why |
|---|---|---|---|---|
| Approve, reject, edit a CRM change (single, all) | `ReviewTable.jsx:94`, `Suggestion.jsx:54` | Undo (single and bulk) | Keep, 8s, stack | |
| Approve and send email (single) | `Outputs.jsx:214`, `ReviewTable.jsx:126` | Sends; unsend 15s, toast 5s | 10s Sending window | H3, G13 |
| Approve and send batch | `Plays.jsx:262`, Review | BlastConfirm | BlastConfirm above 10, then Sending window | H5 |
| Decline draft | `Outputs.jsx:214` | Undo | Keep | |
| Move records to trash, merge | `Crm.jsx:134,192,418` | Undo | Keep | |
| Bulk update field | `Crm.jsx:120-124` | No Undo | Undo restores each row's old value | H3 |
| Field edit (cell, record) | `RecordTable.jsx:75`, `CrmField.jsx:38` | No toast | Undo toast | H1, H3 |
| Stage move on board | `Crm.jsx:177` | Toast, no Undo | Undo | H3 |
| Delete saved view, remove AI column | `Crm.jsx:133,164` | Undo | Keep | |
| Restore old value | `RecordViews.jsx:495` | Confirm | Commit + Undo | H3 |
| Delete event | `Events.jsx:176` | Undo | Keep | |
| Delete artifact | `Artifacts.jsx:120` | Undo | Keep | |
| Delete automation | `Automations.jsx:113,392` | BlastConfirm, no Undo | Commit + Undo (Trash); BlastConfirm only if it has runs in the next 24h, stating them | H3 |
| Pause all automations | `Automations.jsx:120` | BlastConfirm | Commit + Undo; persistent "All automations paused" alert with Resume all | H1, H3 |
| Publish automation version | `Automations.jsx:385` | BlastConfirm with credits | Keep (it states cost, a real blast radius) | H5 |
| Delete skill | `Skills.jsx:130,371` | BlastConfirm | Commit + Undo | |
| Delete jobs (bulk) | `Agents.jsx:542-543` | BlastConfirm | BlastConfirm above 5, then Undo | |
| Remove agent | `Agents.jsx:183`, `AgentChat.jsx:227` | Confirm | Commit + Undo; jobs paused, history kept 30 days | H3 |
| Pause, resume agent or journey | `Agents.jsx:149`, `Journeys.jsx:166` | Toast (journey has Undo) | Undo on both | H4 |
| Delete chat | `RecentChats.jsx:62` | Undo 5s | Undo 8s | |
| Clear chat | `Assist.jsx:120-134` | Confirm | Commit + Undo (soft clear) | H3 |
| Delete saved prompt | `ComposerPlus.jsx:88` | Undo | Keep | |
| Remove knowledge file | `KnowledgeBase.jsx:133`, `KnowledgeDocs.jsx:73` | Inline confirm | Commit + Undo | H3 |
| Forget all from a source | `Vault.jsx:152-158` | Confirm | Keep confirm (irreversible: Raya cannot relearn without a re-read) | H5 |
| Disconnect connector | `ConnectSheet.jsx:256-291` | Confirm with consequences | Keep | H5 |
| Revoke invite link | `Invite.jsx:35` | Toast | Undo (re-issue the same link) | |
| Import | `Import.jsx:311` | Dry run, then Undo 24h | Keep; this is the model for any bulk write | |
| Undo an import, revert a run | | | "Revert this run" on a run sheet: undoes every field change the run applied, listing them first (BlastConfirm) | H3 for AI (§9) |
| Delete account | `Preferences.jsx:155-170` | Confirm | Confirm with typed workspace name | H5 |

---

## 6. Search model

Two tools with different jobs (H4, H7): the palette goes **somewhere** (jump or act), page search **narrows what is here** (filter). Godbook owner rule AR-05 (`owner-rules-log.md:247`, "list search is a filter, not a picker with suggestions") is adopted for page search; the palette is the picker.

### 6.1 Global: the `⌘K` palette

Builds on PLAN §6.7 (shadcn `CommandDialog`, 640 wide, keeps the ranking of `GlobalSearch.jsx:37-52`) and 07 §4.5 (recents). Today's palette (`GlobalSearch.jsx:53-102`) already indexes pages, team, explore jobs, companies, people, deals, events, custom objects, journeys, chats and connectors, with "Show all N" to the list's `?q=` and an "Ask Raya: q" last row. Missing: actions, meetings, tasks, leads, automations, skills, artifacts, knowledge, settings, drafts, recents of records, prefixes.

**What it indexes**

| Group | Items | Row: lead, label, secondary, right | Opens |
|---|---|---|---|
| On this page | Actions the current page registers (PageHeader primary, toolbar, More) | icon, verb label, none, shortcut | Runs |
| Recent | `raya:recent:v1`, 5 | object icon, title, object kind | Page (Enter) or peek (Shift Enter, 07 S6) |
| Your drafts | Draft objects + composer drafts, 5 | icon, title, "Draft, 2:43 PM" | Resumes (§3.4) |
| Deals, Companies, People, Leads, Events, Meetings, Tasks, custom objects | Every visible record (`filterVisible`, permission-filtered at index time) | favicon or avatar, name, 1 key fact (stage and amount, title and company, date) | Peek or page |
| Agents and jobs | Hired agents, their jobs | face 24, name, role or job | Agent page |
| Automations, Skills, Journeys | All | icon, name, status word | Page |
| Artifacts, Knowledge | Artifacts, files, facts | icon, title, "Made by Raya" or owner | Page or sheet |
| Chats and threads | All non-deleted | chat icon, title, last activity | Thread |
| Settings | Every settings page and its named rows ("Time zone", "Approval rules", "Write-back") | gear, row label, page name | `/settings/<page>#<row>` scrolled and focused |
| Pages | `nav.config` rows | icon, label, `G` sequence | Page |
| Actions | Global command registry (New deal, New automation, Import, Invite, Pause all agents, Toggle theme, Keyboard shortcuts) | icon, verb, scope, shortcut | Runs |
| Ask Raya | "Ask Raya: {query}" | Raya mark in `--ai-fg` (AI entry point, §7.3) | New chat |

**Prefixes and scopes**

| Typed first | Scope | Placeholder after it |
|---|---|---|
| `>` | Actions only (page and global) | Run a command |
| `@` | People and agents (contacts, leads, teammates, agents) | Find a person or agent |
| `#` | Records only (all objects) | Find a record |
| none | Everything, grouped | Search or run a command |

A scope shows as a chip at the start of the input ("Actions"); Backspace on an empty input removes it. Tab on a highlighted group heading scopes to that group ("Deals"). Prefixes are listed in the palette footer (H6, H10).

**Ranking:** within a group, today's rank (name start, word start, inside word, then secondary and hidden fields; `GlobalSearch.jsx:37-52`), then recency boost (opened in the last 7 days), then object weight for the current module (on Deals, deals first). Group order with a query: exact-name hit group first, then On this page, Records, Agents, Automations and skills, Knowledge and artifacts, Chats, Settings, Pages, Actions, Ask Raya last. Max 5 per group with "Show all N" (to the list with `?q=`, or expand in place where there is no list).

**Keyboard:** `⌘K` opens from anywhere, even inside inputs (PLAN §9.3); `↑` `↓` move (wrap); `Enter` opens; `Shift Enter` opens as a peek; `⌘Enter` new tab; `Tab` scopes to the highlighted group; `Backspace` on empty removes the scope; `Esc` closes and returns focus to the opener (today's behaviour, `App.jsx:157-170`). HMS ignores `⌘K` while typing in another field (`auth-frontend/src/components/GlobalSearch/GlobalSearchBox.jsx:239-256`); Raya keeps it global (PLAN decision) because the composer is where people most want to jump from.

**States**

| State | Shows |
|---|---|
| Empty query | On this page, Recent, Your drafts (if any), Go to (core pages); for a new user, Go to and 3 starter actions only |
| Typing, local index | Results in the same frame; no debounce for local data |
| Typing, remote index (live product) | Local groups at once; remote groups show 3 skeleton rows after 300ms (debounce 150ms; HMS uses 180ms, `useGlobalSearch.js:41`) |
| No results | Line "No results for “acme widgets”." then rows: "Ask Raya: acme widgets", "> Create deal “acme widgets”", "Search help" (H9, never a dead end; HMS no-result copy suggests rephrasing, `auth-frontend/src/i18n/locales/en.json:512`) |
| Remote error | Inline line "Records could not load. Pages and actions still work." with Retry; local groups stay |
| Locked item | Never shown (indexed with permissions, `filterVisible`); a settings row the user cannot change shows "View only" on the right |

### 6.2 Page search on `/`

- `/` focuses the toolbar search of the page; if the page has none, `/` opens the palette (PLAN §9.3). Only one search per page owns `/` (HMS `tesseract-kit/filters/ListToolbar.jsx:16-19,51-58`).
- Filters the current list in the same frame (local data); writes `?q=` with replace after 150ms (07 §4.3); shows the "Search: acme x" chip first in the chips band (PLAN §7.C.1); announces "12 deals" politely once per change.
- Indexes the visible columns plus the primary field, email, domain and owner name of each row; not notes or email bodies (those are the palette's and Ask Raya's).
- `Esc` clears the query, a second `Esc` blurs (PLAN §9.3). `↓` from the search moves into the first row.
- No results: filtered empty state (§8.3) with "Clear search" and a secondary link "Search all of Raya for “acme”" that opens the palette with the query (H3, H6).
- Collections (Library, Connectors, Artifacts, Templates) search by name, description and category. Settings has a page search that filters rows across sections.
- HMS commits list search after 250ms (`useAdmissionRequestListController.js:82`) because its data is remote; Raya's list data is local, so the list updates per keystroke and only the URL write is debounced.

### 6.3 Ask Raya vs search

The palette's last row and the `/` no-result link hand off to Ask Raya when the query reads like a question (starts with a question word, ends with "?", or has more than 5 words): the Ask row then moves to the top of the list (H7). Ask Raya never runs from search without an explicit Enter on that row.

---

## 7. AI visual language

### 7.1 The problem today

AI output cannot be told apart from ordinary UI, and in places it is louder than the user's own data:
- **AI marks use the brand green.** Suggestion dots, provenance marks, grounding pills and confidence chips use `--primary-solid`, `--primary-brand` (`#05A64D`) or `--primary-text`, the same green that means approved, connected, running and primary (`RecordTable.jsx:146,163`, `crm.css:57`, `RecordViews.jsx:529-580`, `Grounding.jsx:30-55`, `theme.css:88`).
- **The `spark` icon is not reserved.** It is the AI marker, the app logo (`Shell.jsx:55`), the default `Empty` icon (`ui.jsx:391`), the email channel icon (`Outbound.jsx:134`) and the enrich step icon (`signalPlays.js:24`), filled and in three colours.
- **Three other colours already leak in:** raw indigo `lch(… 288)` hard-coded at `crm.css:29,32,45,74` and `automations.css:14` (comments at `crm.css:2`, `RecordTable.jsx:14` still say "indigo dot"); blue `--info-text` for "Filled by Raya" (`qualify.css:18`); amber for pending AI items (`.draft-bar`, `.qualification-chip-suggested`, outbound "Needs approval").
- **Some AI output is not marked at all:** the found-in-email line (`FoundInEmail.jsx:35-55`), Artifacts cards, "Made by Raya" files (`Files.jsx:29-91`), the approval row's suggested-value chip (`ReviewTable.jsx:19-57`), and `.reasoning`, which has no CSS rule (`Reasoning.jsx:15-45`).
- In `images/12.png` the "6 suggestions" button (spark, neutral outline) and the "Raya found 3 possible deals in email" banner (neutral, black Review button) read as two unrelated system messages, not as one AI queue.

PLAN §4.2 already resolved the colour family (violet `--ai`, `--ai-soft`) and P4 asks for quiet intelligence. This section completes the token set, the rules and the per-surface treatment.

### 7.2 Hue and tokens

Violet (OKLCH hue about 290) sits far from the brand green (about 155) and the info blue (about 255 for `#175CD3`), reads as "not data, not status" without the rainbow gradient cliché, and keeps its hue in dark mode. One family, two stops only for the single gradient.

New primitives (05 owns the ramp file): `violet-50 #F4F3FF`, `violet-200 #D9D6FE`, `violet-400 #B9A6FF`, `violet-450 #9B8AFB`, `violet-500 #7A5AF8`, `violet-700 #6941C6`, `indigo-450 #8098F9`, `indigo-500 #6172F3`; dark-only `violet-950 #1E1838`, `violet-900 #3D3470`.

| Token | Light | Dark | Use | Contrast (computed, WCAG 2.x) |
|---|---|---|---|---|
| `--ai-fg` (PLAN alias `--ai`) | `#6941C6` | `#B9A6FF` | AI labels ("Suggested by Raya"), the AI mark glyph, AI entry-point icons, working step label | Light 6.62:1 on `#FFFFFF`, 6.02 on `--ai-bg-subtle`, 5.80 on `--accent` `#EEF0F3`. Dark 8.35 on card `#16191F`, 8.01 on `--ai-bg-subtle`, 7.48 on popover `#1F232A`, 6.38 on `--accent` `#2A2F37`. All AA text |
| `--ai-solid` | `#7A5AF8` | `#9B8AFB` | Non-text marks: 6px suggestion dot, dotted underline, working dot, count-badge dot | Light 4.52 on white, 4.11 on subtle; dark 6.22 on card, 5.97 on subtle (WCAG 1.4.11 needs 3:1) |
| `--ai-bg-subtle` (PLAN alias `--ai-soft`) | `#F4F3FF` | `#1E1838` | Suggestion chip, draft header band, AI column answer chip, "Made by Raya" badge | Body text on it 16.02 / 13.76; muted text 5.95 / 6.50 |
| `--ai-border` | `#D9D6FE` | `#3D3470` | 1px border of proposed-change cards and AI drafts, quote left rule | Decorative (1.40 / 1.61): never the only signal, always paired with the mark and a word |
| `--ai-ring` | `#7A5AF8` | `#9B8AFB` | Focus ring inside AI-owned inputs only (Ask composer, the inline editor of a suggestion) | 4.52 / 6.22 |
| `--ai-gradient` | `linear-gradient(135deg, #7A5AF8 0%, #6172F3 100%)` | `linear-gradient(135deg, #9B8AFB 0%, #8098F9 100%)` | **One use only:** the 1px border of the Ask Raya composer while it is focused or while Raya answers in it. Static, never animated | Each stop at least 3:1: 4.52 and 4.03 light, 6.22 and 6.52 dark |
| `--state-working` | alias of `--ai-solid` | alias | Agent "Working" dot and word (PLAN §4.2 agent state tokens) | as `--ai-solid` |

Separation checks: `--ai-fg` vs `--primary` `#0A7A45` is 1.22:1 in luminance, so the two differ by hue only; under deuteranopia and protanopia violet reads blue and green reads olive, which stay distinct, and every AI mark also carries a glyph and a word (WCAG 1.4.1). `--ai-solid` vs info blue is 1.32:1, so **info blue is never used for AI** (fix `qualify.css:18`), and amber stays "needs attention", never "AI".

The **AI mark** is a new 12/16px glyph, `ai-mark` (Iconsax "magic-star" linear, 1.5px stroke), drawn in `--ai-fg`. The brand `spark` stays inside `BrandMark` only (PLAN P4 test). `ai-mark` is allowed only inside `AiValue`, `AiBadge`, `AiSourceCard`, `AiFrame` and AI entry-point icons; `tests/icon-ontology.test.mjs` gains that allowlist.

### 7.3 Where the AI accent appears, and where it never does

Appears (each one a component, so the rule is enforced by reuse, PLAN P9):

| # | Surface | Treatment | Component |
|---|---|---|---|
| A1 | AI-proposed value waiting for a decision | Cell: 6px `--ai-solid` dot at the cell's top right (PLAN §10.4). Field: the current value stays; under it a chip "Suggested: Dec 24" (`--ai-bg-subtle`, mark, `--ai-fg` label, value in `--foreground`) with Accept, Edit, Reject | `AiSuggestion` |
| A2 | AI-applied value nobody has reviewed (field autonomy "Raya updates", `Crm.jsx:198-220`) | Value in `--foreground` with a 1px dotted underline in `--ai-solid` (offset 3px) and a 12px mark after it, until a person reviews or edits it | `AiValue` |
| A3 | AI-prefilled form fields (New deal from email, AI-fill field, Build your CRM proposal) | Same as A2 inside the input; editing a field or submitting the form counts as acceptance and removes the marks | `AiValue` in `Field` |
| A4 | AI drafts (emails, follow-ups, automation plans, skills from a description, questionnaire answers) | `AiFrame`: 1px `--ai-border`, a 32px header band in `--ai-bg-subtle` with the mark and "Draft by Raya" or "Written by {agent}"; the body is plain `--foreground` | `AiFrame` |
| A5 | Agent-proposed record changes (suggestion cards, Inbox rows) | `AiFrame` compact: mark + "{Agent} suggests", old value struck in `--muted-foreground`, new value in `--foreground`, quote with `--ai-border` left rule | `ChangeRow` |
| A6 | AI entry points (Ask Raya, Describe it, Add AI column, Draft with Raya, Ask about this record) | Icon only in `--ai-fg`; the button itself stays neutral (secondary, ghost) | `Button` + `icon tone="ai"` |
| A7 | Count of things Raya proposes ("Review 9") | Neutral outline button; the count badge uses `--ai-bg-subtle` / `--ai-fg` | `CountBadge tone="ai"` |
| A8 | Working state | Step list in `AiFrame`, current dot `--ai-solid` (§8.6) | `AiWorking` |
| A9 | Provenance on hover or focus | `AiSourceCard` header with the mark | `AiSourceCard` |
| A10 | AI columns | Header icon `--ai-fg`; answer chips `--ai-bg-subtle` (today green `--green-600`, `crm.css:240-244`) | `AiColumn` |
| A11 | Generated artifacts and "Made by Raya" knowledge | `AiBadge` "Made by Raya" in the card meta | `AiBadge` |

Never:
- **N1 Primary CTAs.** Approve, Send, Publish, Accept stay `--primary` green even when they act on AI work (the decision is the human's, H4).
- **N2 Destructive actions.** Reject is a neutral ghost; Delete is red.
- **N3 Confirmed data.** Once a person accepts, edits or types a value, it is plain `--foreground` forever. Provenance moves to History and hover (PLAN "provenance only on hover or focus"). No permanent violet residue on a CRM.
- **N4 Status.** Running, Paused, Needs you, Failed use `--state-*`; only "Working" maps to `--ai-solid`.
- **N5 Navigation and chrome.** Selected nav rows, links, tabs, the bell count, focus rings outside AI inputs.
- **N6 Data visualisation, skeletons, empty-state icons.**
- **N7 Large fills and effects.** No violet area larger than a card header band, no page tint, no glow, no blur, no shimmer, no animated gradient, no sparkle on buttons (PLAN §9.5).
- **N8 The content of a draft.** The email body, the plan steps and the answer text are plain text; only the frame says it is AI.

### 7.4 AI-proposed vs human-confirmed: the four value states

| State | Meaning | Looks like | Leaves the state when |
|---|---|---|---|
| S0 Human | Typed, imported or approved by a person | Plain | |
| S1 Proposed | Raya or an agent suggests a value; nothing changed yet | Current value plain + A1 chip or cell dot | Accepted (to S3), edited (to S0, "You edited Raya's suggestion"), rejected (stays S0, logged with Bring back) |
| S2 Applied, unreviewed | Raya wrote it under an autonomy rule | A2 dotted underline + mark | "Looks right" (to S3), edit (to S0), Undo (back to the old value) |
| S3 AI, confirmed | A person accepted it | Plain; History says "Suggested by Raya from an email Dec 3, approved by you" | |

Hover or focus on any marked value (S1, S2) opens `AiSourceCard` (popover 320, opens on hover after 300ms or on `Enter` from a focused cell; touch: tap the mark):

```
+--------------------------------------------------+
| [ai] Suggested by Raya            High confidence |
| "Procurement needs 2 more weeks, so let's say    |
|  Dec 24 for signature."                           |
| Email from Maya Patel, Dec 3          Open email |
| Close date  Dec 10  ->  Dec 24                    |
| [Accept]  Edit  Reject                    A  E  R |
+--------------------------------------------------+
```
- Confidence is a word (High, Medium, Low), never a percentage (H2: a percentage implies a calibration Raya does not have). Low confidence suggestions show "Low confidence" in `--warning-soft-foreground` and never auto-apply.
- Source opens in place (07 level 2 `~email:<thread>`), never a module switch.
- Every AI value has a source; a value without one is shown as "No source. Raya inferred this from {field}" so the user can judge it (H9, PRD "refuses to replace a known value with a weaker guess").

### 7.5 Accept, edit, reject

- **Order and weight:** Accept (primary, green), Edit (ghost), Reject (ghost). Dense rows use icon buttons (check, pencil, x) with tooltips "Accept (A)", "Edit (E)", "Reject (R)" (PLAN §9.3 review scope keys).
- **Accept** commits as U: toast "Close date updated." with Undo (8s, stack). Attribution "Raya suggested, approved by you".
- **Edit** opens the inline editor prefilled with Raya's value (ring `--ai-ring`); `Enter` saves as "You edited Raya's suggestion and set …" (e2e fix 5, keep); `Esc` returns to the proposal, not to the old value.
- **Reject** removes the proposal at once: toast "Suggestion rejected." with Undo. The record's History shows "You rejected …" with Bring back (e2e fix 6). An optional reason row appears inline in History, not in a dialog: "Wrong value", "Out of date", "Wrong record", "Not useful" (one tap, feeds PRD KR2 per field).
- **Bulk:** Inbox footer "Approve all 9" (primary); above 25, a BlastConfirm stating per-field counts; Undo covers the batch (exists, `ReviewTable.jsx:94`).
- **Conflict:** when a person changed the field after the suggestion, the card says "You changed this since" with "Keep mine" and "Use Raya's" (exists, `Suggestion.jsx:66-100`).
- Nothing is ever accepted by closing, blurring or navigating away.

### 7.6 Wireframes

Deals header after the change (`images/12.png` today). The two AI entry points merge into one queue (PLAN §10.4 `ReviewSheet`):
```
Deals 12                                     [Review (9)]  [New deal]   ...
                                                  ^ ai badge: --ai-bg-subtle / --ai-fg, button neutral
(All 12)(Open 9)(Closing 30d 3)(Renewals 4)[+]        [Search /] [Filter] [Sort] [Display] [T|B]
```
Review sheet (560), opened by "Review":
```
+-------------------------------------------------------------+
| Review                                                   x  |
| (Updates 6) (Found in email 3)                              |
|-------------------------------------------------------------|
| Acme Corp, Platform expansion                               |
|  [ai] Arjun suggests                                        |
|  Close date   Dec 10 -> Dec 24        [v] [pencil] [x]      |
|  | "Procurement needs 2 more weeks"  Maya Patel, Dec 3      |
|-------------------------------------------------------------|
| [ai] Found in email: Quarry Labs, Starter      $45,000      |
|  | "Can you send the Starter quote for 12 seats?"           |
|                                [Not a deal]  [Create deal]  |
|-------------------------------------------------------------|
| Decisions                                [Approve all 6]    |
+-------------------------------------------------------------+
```
Record field, four states:
```
Close date     Dec 10                                   S0 human
Close date     Dec 10                                   S1 proposed
               [ai Suggested: Dec 24]  [v] [x]
Close date     Dec 24 [ai]                              S2 applied, unreviewed
               ''''''''  (dotted --ai-solid underline)
Close date     Dec 24                                   S3 confirmed (History has the source)
```
Table cell with a pending suggestion:
```
| Acme Corp, Platform ex... | Negotiation    | $420,000 | Dec 10 .|   <- 6px --ai-solid dot, cell focus + Enter opens AiSourceCard
```
AI email draft:
```
+-------------------------------------------------------------+
| [ai] Draft by Sachin, Outbound Prospector     Waits for you |  <- band --ai-bg-subtle, border --ai-border
|-------------------------------------------------------------|
| To  Maya Patel <maya@acme.com>                              |
| Subject  Pricing and a CFO summary                          |
| Hi Maya, ...                                (plain text)    |
| 3 signals used  v                                           |
|-------------------------------------------------------------|
| Decline   Save for later                 Edit  [Approve and send] |
+-------------------------------------------------------------+
```
Working state (vs a neutral skeleton, §8.6):
```
| [ai] Raya is preparing your pipeline review       1m 12s  Stop |
|  v Read 7 open deals                                           |
|  v Checked 42 emails from the last 14 days                     |
|  * Comparing close dates with what buyers said                 |  <- dot --ai-solid pulse, label --ai-fg
|  o Write the summary                                           |
```
Ask Raya composer:
```
+-------------------------------------------------------------+   <- 1px --ai-gradient border only while focused
| Ask Raya or type / for a command                            |
| [+] (Agent v)                                   [mic] [send]|
+-------------------------------------------------------------+
```

### 7.7 Inventory of every AI surface

Paths under `src/`. Kind: VS value suggestion, PC proposed change, D draft, EP entry point, WS working state, GA generated output, EX explanation or source. Target uses the components in §7.3.

| # | Surface | File:line | Kind | Today | Target |
|---|---|---|---|---|---|
| 1 | Deals "N suggestions" button | `pages/Crm.jsx:151` | EP | Outline, `spark` | "Review 9", AI count badge (A7), merged with 2 |
| 2 | "Raya found N possible deals in email" | `components/FoundInEmail.jsx:35-55`, `Crm.jsx:172` | PC | Neutral banner, `mail` icon, black Review | Tab "Found in email" in the Review sheet; rows A5 |
| 3 | Saved-view note | `Crm.jsx:170` | EX | `spark`, `--primary-text` | Removed (P8) or plain muted |
| 4 | Add AI column menu item, modal, dry run | `RecordViews.jsx:66,594-615` | EP | `spark` | A6 icon; dry run rows in A4 frame |
| 5 | AI column header and answer chips | `RecordTable.jsx:124-129,167-171` | VS | Green chips | A10 |
| 6 | Suggestion dot in a cell | `RecordTable.jsx:146,163`, `crm.css:57` | VS | 8px green dot | 6px `--ai-solid` dot (A1) |
| 7 | Provenance mark ("Set by Raya", "Raya answer") | `RecordViews.jsx:529-580` | EX | Green `spark` | `AiSourceCard` (A9); hover or focus only for S3 |
| 8 | Record "N suggestions" pill, "Suggested updates" section | `Crm.jsx:444,475-476` | EP, PC | Green text, `spark` | A7 badge; section rows A5 |
| 9 | SuggestionCard | `components/Suggestion.jsx:66-100` | PC | Neutral card, green `spark`, raw indigo quote border | A5 with Accept, Edit, Reject (§7.5) |
| 10 | Stage gate from an AI stage move | `Suggestion.jsx:108-118`, `App.jsx:296` | PC | Modal | Dialog with A3 prefilled fields |
| 11 | Field autonomy marks | `Crm.jsx:198-220,358` | permission | `spark` muted or green | Neutral lock or person icons; AI only for "Raya updates" with `ai-mark` |
| 12 | Record history rows by Raya | `Crm.jsx:236-254` | EX | `spark` | `ai-mark` + source link |
| 13 | Approvals drawer and rows | `components/ReviewTable.jsx:19-135` | PC, D | Neutral rows, neutral chip for the new value | Inbox sheet; rows A5; footer primary green |
| 14 | Review page batches, ApprovalCard | `pages/Review.jsx:23-100`, `components/ApprovalCard.jsx:11-40` | D, PC | Neutral; done badge green | A4 frame; done badge `--success` |
| 15 | DraftCard (chat) | `components/Outputs.jsx:158-247` | D | ApprovalCard, "Waits for you" | A4 |
| 16 | UpdateCard with Diff and Confidence chip | `Outputs.jsx:305-384`, `theme.css:88` | PC, EX | Confidence chip green | A5; confidence as a word |
| 17 | RunCard tool steps | `Outputs.jsx:52-130` | WS | Green dot | A8 |
| 18 | Brief, list, signals, risks output cards | `Outputs.jsx:134,389-516` | GA | Neutral | `AiBadge` in the card meta; content plain |
| 19 | DraftWhy, Reasoning ("How Raya got here") | `components/DraftWhy.jsx:11-21`, `components/Reasoning.jsx:15-45` | EX | No CSS for `.reasoning` | `AiSourceCard` body pattern; collapsible "Why" |
| 20 | GroundingBar, highlighted personalised sentences | `components/Grounding.jsx:14-55` | EX | Green pill, green `mark` underline | Pill A7 style; personalised sentences: dotted `--ai-solid` underline on hover of "3 signals used" only |
| 21 | PersonalizingLine | `Grounding.jsx:61-79` | WS | Green | A8 |
| 22 | Tab-to-accept ghost text | `Grounding.jsx:81+` | VS | `--text-muted` | Keep muted ghost; `Tab` hint chip `--ai-bg-subtle` |
| 23 | Insights answers, Sources, Suggested next | `components/Insights.jsx:16-60` | GA, EX, EP | Neutral chips | Source chips neutral; "Suggested next" A6 |
| 24 | "Generated by Raya" report footer | `components/Report.jsx:87-93` | EX | `spark` | `AiBadge` "Made by Raya" + method link |
| 25 | Deal "Raya's read", risks | `components/DealSignals.jsx:27-110` | EX, GA | Green, amber, red chips | Header `ai-mark`; risk severity keeps state colours |
| 26 | Qualification rows | `components/Qualify.jsx:17-70`, `qualify.css:18` | VS | Amber suggested, blue "Filled by Raya" | S1 and S2 treatment (A1, A2) |
| 27 | PersonRead "Raya recommends" | `components/PersonRead.jsx:22-28` | GA | `spark` label | `ai-mark` label |
| 28 | RayaMark, AgentBadge, PendingReply | `components/AgentState.jsx:54-130`, `agent-state.css:9` | WS | Green shimmer, orbit | Static mark; working dot A8; shimmer removed (P4) |
| 29 | Face working dot | `components/Face.jsx:16-19,163`, `styles.css:1107-1113` | WS | Green pulse | `--state-working` |
| 30 | WorkTrace "Worked for…" | `pages/AgentChat.jsx:560-595` | WS | Green pulse, `spark` | A8 |
| 31 | Agent draft batches | `AgentChat.jsx:449-552` | D | Neutral | A4 |
| 32 | Home composer, job suggestions, "Review N changes" chip | `pages/Workspace.jsx:43-52,76-124` | EP | `spark`, green | Composer A6 + `--ai-gradient` on focus; chip A7 |
| 33 | Side chat and Ask pill | `components/SideChat.jsx:33-95` | EP | Pill | Ask panel (PLAN §6.8); A6 |
| 34 | Composer plus (saved prompts, skills) | `components/ComposerPlus.jsx:19-30,93` | EP | `spark` | Neutral menu icons |
| 35 | "Ask Raya" buttons elsewhere | `GlobalSearch.jsx:126`, `Brief.jsx:71`, `Cycle.jsx:62`, `Signals.jsx:91` | EP | `spark` or `chat` | A6 |
| 36 | Automation "Describe it", "Draft it", plan | `pages/Automations.jsx:86,160-185` | EP, D | Green busy border, pulse | A6 entry; plan in A4; busy A8 |
| 37 | Skills Describe it, Change it | `pages/Skills.jsx:46,138,204,237,309,459` | EP, D, PC | `spark` | A6, A4, A5 |
| 38 | SkillRunCard | `components/SkillRun.jsx:29-53` | GA | Green lightbulb | `AiBadge`; citations neutral |
| 39 | Artifacts cards and page | `pages/Artifacts.jsx:15-170`, `artifacts.js:110` | GA | No AI mark | `AiBadge` "Made by Raya" (A11) |
| 40 | Knowledge "Made by Raya" | `pages/Vault.jsx:34`, `pages/Files.jsx:29-91` | GA | Tab label only | `AiBadge` per item (merges into Artifacts per PLAN Q4) |
| 41 | Morning brief rows | `pages/Brief.jsx:87-170,258` | GA, D, PC | Neutral | A4, A5 |
| 42 | Meeting prep brief, summary, "What Raya suggests", follow-up | `pages/Meetings.jsx:141-380` | GA, PC, D | `spark` grey, `.suggestion-*` | `AiBadge` on brief; A5; A4 |
| 43 | Meeting list chips "Brief ready", "N to approve" | `Meetings.jsx:52-55` | status | Green | Neutral status; count A7 |
| 44 | Autofill answers and confidence | `pages/Autofill.jsx:72-115` | D | Green or red confidence | A4 per answer; confidence words |
| 45 | Build your CRM, Welcome proposal | `pages/Build.jsx:78-195`, `genui/Surface.jsx:23-70`, `pages/Welcome.jsx:138` | WS, PC | Green `spark` | A8 then A3 |
| 46 | Signals next step and Draft | `pages/Signals.jsx:81-92` | VS, EP | Muted arrow | A6 |
| 47 | Today "From your team", notifications feed | `pages/Today.jsx:34-58`, `components/Notifications.jsx:24-50` | status | Faces, `spark` | Neutral rows; `ai-mark` only on brief-ready |
| 48 | Import mapping note | `pages/Import.jsx:438`, `dashboards.css:8` | EX | `spark`, green | `ai-mark` + "Raya matched 8 columns"; matched selects A3 |
| 49 | AI-fill field, Build from a description | `pages/CrmSettings.jsx:89,270-278` | EP | `spark` | A6; dry run A4 |
| 50 | Outbound run, approval batch, reasoning | `components/OutboundRun.jsx:128-290,513-530`, `pages/Outbound.jsx:93,226,306` | WS, D | Green steps, amber pill | A8, A4 |
| 51 | Team threads, team chat outcomes | `pages/TeamThread.jsx:154,176`, `components/TeamChat.jsx:51-54` | D, PC | `spark` | A4, A5 |
| 52 | Call script, voice profile, loop runs, reply feedback | `CallScreen.jsx:68`, `VoiceProfile.jsx:21`, `Loop.jsx:116`, `ReplyBar.jsx:80` | GA, EX | `spark` | `AiBadge` where generated; feedback buttons neutral |
| 53 | Palette "Ask Raya: q" | `GlobalSearch.jsx:126` | EP | `spark` | A6 |

---

## 8. Empty, loading and error states

### 8.1 Taxonomy

| State | When | Tone | Primary action |
|---|---|---|---|
| **First-run empty** | The list has never had data for this workspace | Say what fills it, offer the fastest way in | Create, import or connect (the path that fills it fastest) |
| **Cleared empty** | Everything is done (Inbox zero, no tasks left) | Calm confirmation, no praise, no exclamation | None, or a quiet link to what happened ("Decisions") |
| **No results** | Filters or search exclude everything | Name the cause, give the undo | Clear filters or clear search |
| **Error** | A load failed | Say what did not load and what still works | Try again |
| **Permission locked** | The user's role cannot see or change it | Say who can help | Request access |
| **Plan locked** | The plan does not include it | Say which plan; one link, no upsell copy | See plans |
| **Offline** | No network | Say what still works | None (automatic) |
| **Partial data** | A connector is disconnected or a sync is stale | Say what stopped and since when | Reconnect |
| **Not found** | Deleted record or bad link | Say where it went | Restore (if in Trash) or back to the list |

Two rules that prevent lying states (H1, H9): an error is never rendered as an empty state ("Nothing to approve" when the load failed is the worst bug in this class), and a cleared state never shows before the first load finished.

### 8.2 Anatomy

```
[tile]  Title in 6 words or fewer
        One optional line, 80 characters or fewer.
        [Primary action]   Secondary link
```
- **Icon:** one Iconsax linear icon (PLAN §5) at 20px in `--muted-foreground`, inside a 40px tile `--muted`, radius 12. The icon names the object (deals: `dollar-circle`, people: `profile-2user`, tasks: `task-square`), never the brand spark or `ai-mark`. No illustrations, no stock art, no ghost skeleton rows (today's `Empty` draws three ghost rows that read as loading, `ui.jsx:391-397`, 02 P14).
- **Title:** `text-heading`, sentence case, a fact ("No deals yet"), no full stop.
- **Line:** optional, `text-body` `--muted-foreground`, one sentence that says what fills it or what to do. Never an explanatory paragraph (P8); what a page's old description said moves here (PLAN "descriptions move to empty states").
- **Primary action:** one. If the page header already shows the same action as its primary (New deal), the empty state offers the other fast path (Import deals) as an outline button, so the view still has one filled button (P2).
- **Secondary:** at most one ghost link.
- **Placement:** top-aligned, 48px below the last band, left-aligned with the content's first column (PLAN §4.4, 04), max width 480.

Sizing per container:

| Container | Tile / icon | Title | Line | Button | Padding |
|---|---|---|---|---|---|
| Page region | 40 / 20 | 16/24 600 | 14/20 | md | 48 top |
| Card (dashboard card, record tab panel) | 32 / 16 | 14/20 600 | 13/18 | sm | 24 |
| Table body (header stays visible) | none | 14/20 600 at the first cell's x | 13/18 | sm | 3 rows tall |
| Board column (one empty column) | none | "No deals" 13/18 muted | none | none | dashed drop zone 64 tall only while dragging |
| Sheet or drawer | 32 / 16 | 14/20 600 | 13/18 | sm | 24 |
| Dropdown, combobox, palette | none | one line 13/18 muted "No matches" | none | optional action row ("Create “acme”") | 8 |
| Inline related field | none | "None" muted | none | "+ Add" ghost link | 0 |

### 8.3 Shared copy for cross-cutting states

| State | Title | Line | Action |
|---|---|---|---|
| No results (filters) | No {deals} match | Try fewer filters. | Clear filters |
| No results (search) | No {deals} match “acme” | Check the spelling or search all of Raya. | Clear search · Search all of Raya (link) |
| Error, region | {Deals} didn't load | Check your connection, then try again. | Try again |
| Error, region, third failure | {Deals} still didn't load | Error ID 7F3A. Support can look it up. | Try again · Contact support |
| Error, card or row | Couldn't load. Try again (inline link) | | |
| Error, action (toast) | Couldn't move Acme Corp. Try again. | | Retry (value restored, row flashes `--destructive-soft` 1200ms, PLAN §9.1) |
| Permission | You can't open this | {Ana Rao} can give you access. | Request access |
| Permission, view only | banner: You can view this. Only admins can change it. | | none |
| Plan | {Approval rules} are on Team | Upgrade to use them with your whole team. | See plans |
| Offline (global banner under the top bar) | You're offline. Changes save on this device and sync when you're back. | | none; send, connect and run controls disable with the tooltip "Needs a connection" |
| Partial (inline alert at the top of the affected region) | Gmail disconnected on Dec 3. Deals from email stopped. | | Reconnect |
| Stale sync | HubSpot last synced 3 hours ago. | | Sync now |
| Not found (deleted) | This deal was deleted | It stays in Trash for 27 more days. | Restore |
| Not found (bad link) | Deal not found | The link may be old or mistyped. | Back to Deals |
| Page crash (`PageGuard.jsx:10-27`) | This page hit a problem | Your work is saved on this device. | Reload page · Go home (today "Back to Today", a page that is gone) |

### 8.4 Per screen

Filtered, search, error and not-found states use §8.3 unless a row says otherwise. "None" means the state cannot occur.

| Screen | First-run empty | Cleared empty | Other states |
|---|---|---|---|
| Home, Needs you | **Nothing needs you yet** · Drafts and changes from your agents wait here. · [Explore agents] | **You're caught up** · New work lands here as agents finish. · (none) | Error must not show as cleared |
| Home, Today | **Nothing scheduled today** · · [Add task] | same | Partial: Calendar disconnected. Meetings stopped updating. [Reconnect] |
| Home, Agents at work (rail) | **No agents working** · · [Explore agents] (link) | **All agents idle** | |
| Inbox sheet, Needs you | **Nothing to approve** · When an agent drafts an email or a change, it waits here. · [Explore agents] | **All decided** · 9 decisions today. · Open Decisions (link) | Error: Approvals didn't load. Nothing was approved or sent. [Try again] |
| Inbox sheet, Updates | **No updates yet** · Runs and syncs from agents and apps show here. | **No new updates** · Older ones are in Decisions. | |
| Agents (team) | **No agents on your team** · Hire one for pipeline, renewals or the CRM. · [Explore agents] | None | |
| Jobs | **No jobs yet** · Give an agent a job to start. · [New job] | Needs me: **Nothing needs you** · Jobs waiting for approval show here. | Drafts filter: **No drafts** · Jobs you start and leave show here. |
| Activity (runs) | **No runs yet** · Each run lists its steps and what changed. · [Go to jobs] | None | Date filter: **No runs in the last 7 days** · · [Show all time] (02) |
| Library | None (catalogue) | None | Search: **No agents match “x”** · Try a job like renewals or follow-ups. · [Clear search] · Describe a custom job (link) |
| Automations | **No automations yet** · Describe what should happen and Raya drafts the steps. · [New automation] | None | Paused all: alert All automations are paused. [Resume all] |
| Automation, Steps (new blank) | **Add a trigger** · Pick what starts this automation. · [Add trigger] | None | |
| Automation, Runs | **No runs yet** · Test the draft to see a dry run here. · [Test draft] | None | |
| Automations, Templates | None (catalogue) | None | Search standard |
| Skills | **No custom skills** · Describe a skill and Raya writes it. · [New skill] | None | |
| Journeys | **No journeys yet** · Start one from a template. · [New journey] | None | |
| Deals, board | **No deals yet** · Import a spreadsheet, or connect Gmail and Raya finds them. · [Import deals] · Connect Gmail (link, only when not connected) | None | Empty column: "No deals"; filtered: standard (today `Crm.jsx:173`); partial: Gmail alert replaces the found-in-email line |
| Deals, table | Same copy inside the table body under the real header; the "+ New deal" ghost row stays | None | Same |
| Companies | **No companies yet** · Raya adds them as it reads your email, or import a list. · [Import companies] · Connect Gmail (link) | None | |
| People | **No people yet** · People come from email threads and meetings. · [Import people] | None | |
| Leads | **No leads yet** · Leads come from forms, events and outbound jobs. · [Import leads] | **No open leads** · Converted leads are in Deals. | |
| Meetings | No calendar: **Connect your calendar** · Raya preps a brief before each meeting. · [Connect calendar] | **No meetings in the next 14 days** | Partial: calendar alert |
| Events | **No events yet** · Add a conference or webinar to track invites and leads. · [New event] | None | |
| Event, Leads tab | **No booth leads yet** · Import the scanner export after the event. · [Import leads] | None | |
| Event, Follow-ups tab | **No follow-ups yet** · Raya drafts them once leads are in. · [Draft follow-ups] | **All follow-ups sent** | |
| Tasks | **No tasks yet** · Tasks from you and your agents show here. · [Add task] | **All tasks done** · · Show completed (link) | |
| Knowledge, Facts | **Teach Raya your business** · Start with what you sell, to whom and at what price. · [Add a fact] | None | Progress "3 of 5" stays in the tab |
| Knowledge, Files | **No files yet** · Upload decks, pricing or case studies Raya can quote. · [Upload files] | None | Upload error per file row: Couldn't upload. [Retry] |
| Knowledge, Sources | **No sources connected** · Connect Drive or Notion so Raya can read your docs. · [Connect a source] | None | Stale: per-row "Last read 3 days ago" |
| Artifacts | **No artifacts yet** · Ask Raya for a dashboard or report. · [Ask Raya] | None | Shared with me: **Nothing shared with you**; locked: **You can't open this** · {Owner} chooses who can. · [Request access] (04) |
| Connectors, Connected | **No apps connected** · Most teams start with email and calendar. · [Connect Gmail] | None | Per card: "Needs attention" with the reason and Reconnect |
| Threads (chats) | **No chats yet** · Ask Raya anything from Home. · [New chat] | Archived: **No archived chats** | |
| Team threads | **No team threads** · Describe a goal and agents work on it together. · [New thread] | None | |
| Signals | **No signals yet** · Signals appear when tracked companies hire, raise or change. · [Track companies] | None | Partial: enrichment app off alert |
| Decisions (`#/activity` today) | **No decisions yet** · Approvals and rejections are logged here, with Undo. | None | |
| Record, Activity | **No activity yet** · Emails, meetings and changes show here. · [Log a note] | None | |
| Record, Emails | No mailbox: **Connect email to see threads** · · [Connect Gmail]; connected: **No emails with Acme Corp** · · [Write email] | None | |
| Record, Meetings | **No meetings with Acme Corp** · · [Log a meeting] | None | |
| Record, Tasks | **No open tasks** · · [Add task] | **All tasks done** | |
| Record, Files | **No files** · Drop files here or attach them in an email. · [Upload] | None | |
| Record, People or Roles | **No people on this deal** · Add the champion and the decision maker. · [Add person] | None | |
| Company, Deals tab | **No deals with Acme Corp** · · [New deal] | None | |
| Record, Suggested updates | Section hidden when empty (absence is the state) | Hidden | |
| Field history popover | **No changes yet** | None | |
| Settings, Members | **Only you so far** · Invite your team to share pipeline and approvals. · [Invite people] | None | Pending invites section hidden when empty |
| Settings, Approval rules | **No rules yet** · Every AI change waits for you until you add one. · [Add rule] | None | Locked for non-admins: view-only banner |
| Settings, Audit log | **No events yet** · Every write and approval is logged here. | None | Date filter standard |
| Settings, Trash | **Trash is empty** · Deleted items stay here for 30 days. | same | |
| Settings, Memory | **Raya hasn't learned anything yet** · It learns from your approvals and edits. | None | |
| Settings, Data model objects | **No custom objects** · Add one for what deals don't cover, like partners. · [New object] | None | |
| Settings, Mailboxes | **No mailbox connected** · · [Connect Gmail] | None | |
| Settings, Billing invoices | **No invoices yet** · Invoices appear after your first paid month. | None | |
| Settings, Usage | **No credits used this month** | None | |
| Command palette | Empty query shows groups (§6.1) | None | No results and error per §6.1 |

### 8.5 Loading

Timing (extends PLAN §9.1):

| Wait | Show |
|---|---|
| Under 300ms | Nothing new. The pressed state holds; the page renders with what it has. No spinner and no skeleton, ever, for this band |
| Over 300ms, layout known (first load of a list, record, grid, chat history, settings) | Skeleton of that layout (`useDelayedFlag(300)`) |
| Over 300ms, layout unknown or result small (a button's action, a row refresh) | Spinner inside the control that caused it, label kept ("Saving" replaces "Save" only above 1s) |
| Count known (import rows, export, bulk over 100 rows, file upload) | Determinate bar with words: "Importing 120 of 400 rows" |
| AI producing something | The AI working state (§8.6), shown at once, not delayed |
| Refetch with data on screen | Keep the data; no skeleton; only a pressed Refresh spins its icon; changed rows highlight 1200ms |
| Once shown | Keep any skeleton or spinner at least 400ms (`useMinDuration(400)`) so it never flickers |
| Over 10s | Background it (PLAN §9.1): the row shows the state word, completion arrives in the Inbox and a toast |

Never: a full-page spinner, a skeleton for in-memory data (delete the 400ms route hold and the 2px bar, `PageGuard.jsx:45-89`), a fake delay before a synchronous result (`Automations.jsx:149`, `Skills.jsx:168`, `Import.jsx:408`, `Welcome.jsx:86,98`).

Skeleton anatomy per archetype (real chrome, placeholder data only):

| Archetype | Skeleton |
|---|---|
| Table | Real header (labels, sort marks, sticky); 8 rows at the current density height (40 comfortable, 32 compact); bars by column type: text 40 to 70% of the column (fixed pattern per column index, not random per render), number 48px right-aligned, badge 64x20 full radius, avatar 20 circle + 96px bar, date 72px; checkbox column blank |
| Board | Real column headers (stages are schema, known); count and total as 24px bars; cards at real card height (title bar 70% + 3 label and value rows), 3, 2, 1, 2, 1 cards across columns |
| Record page | Breadcrumb and title real when the opener passed the name (rows always do); else title bar 240x24; meta bar 160x14; tabs real; properties rail 8 label and value pairs (80 and 120px); main 3 activity items |
| Card grid (Library, Artifacts, Connectors) | 6 cards at final size: tile 32, title bar 60%, 2 line bars (04) |
| Chat thread | Last 2 turns: user bubble bar 40% right, assistant 3 lines (80, 90, 60%); the composer is real and usable while history loads |
| Settings form | Section headings real (from config); rows: label bar 120 + 2 description bars 200 left, control bar 240x32 right |
| Dashboard (Home) | Greeting real; Needs you 3 rows (avatar 24 + 2 bars); Today 4 rows (time bar 40 mono + title bar) |
| Sheet (peek) | Header real; 6 label and value pairs |
| Palette, remote groups | 3 rows (icon 16 + bar 50%) |
| Sidebar Threads, Favorites | 3 rows 28px (01 `SidebarMenuSkeleton`) |

Visual and motion: bars `--muted`, radius 4 for text bars, the element's own radius otherwise; never the AI accent. **Pulse, not shimmer** (P4): opacity 1 to 0.55 and back, 1.6s ease-in-out, all bars in sync. Under `prefers-reduced-motion` or `html[data-motion="reduced"|"off"]` the bars are static at 0.7 opacity. The region gets `aria-busy="true"`; bars are `aria-hidden`; one polite "Loading deals" announcement only if loading passes 1s.

### 8.6 AI working is not loading

| | Loading | AI working |
|---|---|---|
| Means | Fetching data that exists | Raya or an agent is making something new |
| Appears | After 300ms, at least 400ms | At once (the user asked for work, H1) |
| Looks | Neutral skeleton or spinner in the final layout | `AiFrame` with a step list: done steps with a check in `--muted-foreground` and past tense ("Read 7 open deals"); current step with the 6px `--ai-solid` dot pulsing 1.6s and a present-tense label in `--ai-fg` with real numbers ("Comparing close dates with 42 emails"); next steps hollow; elapsed time after 10s; Stop (ghost) |
| Output | Fills the layout in place | Text streams into the answer area; drafts and changes appear as finished A4 and A5 cards; no skeleton of the answer |
| Over 10s or on leaving | Same | Moves to the background: the agent row says "Working", completion lands in the Inbox with a toast "Pipeline review ready." Open |
| Reduced motion | Static bars | Static dot; labels still update |
| Today | `PageSkeleton` (`PageGuard.jsx:76-85`) | Green dots and shimmer: `Outputs.jsx:52-130`, `AgentChat.jsx:560-595`, `Grounding.jsx:61-79`, `AgentState.jsx:54-130`, `Automations.jsx:149` busy border |

Step labels come from the run's real steps (PLAN §9.1, Q7); "Thinking" is never a label, and internal routing ("Chief of Staff sent this to Meeting Coordinator", e2e problem 8) never shows: the label names the task.

### 8.7 Optimistic updates (no loader at all)

Change in the same frame, no spinner, Undo toast where §5.5 says so: approve, reject, edit a value, stage move, toggle, tick a task, rename, pin, star, archive, delete with Undo, reorder, assign, select, view, filter, sort and search changes, send a chat message (the message appears at once; the reply shows the AI working state), mark read, write-back on or off, share level, add an AI column (the header appears at once; each cell shows a 6px working dot until its answer arrives), save a prompt.

Failure: restore the old value, flash the row `--destructive-soft` 1200ms, toast "Couldn't move Acme Corp. Try again." with Retry, focus stays (PLAN §9.1).

Loaders are allowed only for: first load, connector OAuth, import parse and write, export, file upload, artifact refresh, remote search, AI runs.

---

## 9. SaaS completeness gaps

What a mature B2B SaaS of this kind needs that Raya lacks or handles weakly. P0 blocks a trustworthy v1 with real data; P1 is expected within the first months of real use; P2 is polish or scale.

| # | Gap | Why it matters | Today | Priority | Serves |
|---|---|---|---|---|---|
| 1 | Multi-tab data safety | Two tabs silently erase each other's work | `store.jsx:1458`, no `storage` listener | P0 | H5 |
| 2 | Unsaved-changes guard and recovery copies | Typed work disappears on navigation or refresh | G1, G4 to G8 | P0 | H3, H5 |
| 3 | Real empty, error, offline and partial states | With a backend, failures will show as "nothing to approve" | Generic `Empty` with ghost rows; no error or offline states | P0 | H1, H9 |
| 4 | AI audit trail with a "Revert this run" | Admins must answer "what did the AI change last Tuesday, and undo it" (PRD trust promise, messaging "every write approved and audited") | Per-field history and Decisions Undo exist; no per-run revert, no model or rule recorded per write | P0 | H3, H9 |
| 5 | AI explainability on every value | Trust is the product (PRD §3); a value without a visible source is a guess | Quotes on approval rows; missing on AI columns' hover, auto-filled fields, artifacts | P0 | H1, H2 |
| 6 | Credits and rate-limit feedback before and during runs | Users must not discover cost after the fact | Automation cost lines exist (`Automations.jsx:183,387`); chat, AI columns, skills show none; no 429 handling | P0 | H1, H5 |
| 7 | Delayed send with one window | Email is the irreversible action on the daily path | 15s reducer vs 5s toast (G13) | P0 | H3 |
| 8 | Session expiry without data loss | A token expiring mid-edit must not lose the form | Not modelled | P0 | H3, H9 |
| 9 | Roles and permission visibility | A disabled control with no reason reads as a bug | `filterVisible` hides records; controls do not say why they are off | P1 | H1, H10 |
| 10 | Undo stack and soft delete everywhere | Confirms train click-through; Undo is safer | Mixed (§5.5) | P1 | H3 |
| 11 | Optimistic updates with rollback | Instant feel with honest failure | Local only; no failure path | P1 | H1, H9 |
| 12 | Bulk selection across pages ("Select all 1,240 matching") and bulk edit of any field | CRM hygiene is bulk work | BulkBar on loaded rows; limited fields | P1 | H7 |
| 13 | Saved views: share, private or team, default per role | Teams run on shared views ("My pipeline", "Forecast call") | Personal only, in local state | P1 | H4, H7 |
| 14 | Notification preferences per event and channel, digest, quiet hours | Agents generate a lot; noise kills the habit loop | 3 switches in Settings > Notifications (`store.jsx:759`) | P1 | H8 |
| 15 | Inline validation (on blur, summary on submit, first error focused and announced) | Errors found late cost a retype | Ad hoc `ok` flags (`Settings.jsx:143`) | P1 | H5, H9 |
| 16 | Keyboard-first editing in tables (type to edit, Tab across, paste a column) | Revenue ops lives in grids | Arrows and Enter exist (`RecordTable.jsx:13`) | P1 | H7 |
| 17 | Import with dedupe preview for companies, people, leads; export for every list, Decisions and audit | Getting data in and out is the first and last trust test | Import strong for deals; CSV export of views | P1 | H3, H5 |
| 18 | Time zone and currency formatting from one formatter | Mixed date formats and USD on India ICP data | Several formatters; PLAN Q6 open | P1 | H2, H4 |
| 19 | Stale data indicators ("Last synced 3 hours ago") on connector-fed data | Users must know when the CRM stopped listening | Status only in Connectors | P1 | H1 |
| 20 | Global "Agents paused" banner from the kill switch | The admin's one switch must be visible to everyone | Pause in Settings; no app-wide banner | P1 | H1 |
| 21 | Onboarding with progressive disclosure (checklist that ends, contextual first-use tips) | 76 screens; new users need the next step, not everything | Get started pill, Welcome, Build | P1 | H6, H10 |
| 22 | AI feedback with a reason | "Bad" with no reason cannot improve a field's autonomy | Good, Bad, Retry (`ReplyBar.jsx:80`) | P1 | H9 |
| 23 | Performance budgets | A CRM grows to thousands of rows | No virtualisation; whole-state stringify per action | P1 | H1 |
| 24 | i18n readiness (string catalogue, ICU plurals, no string building) | India-first, more markets later; 3-word button caps need a catalogue to enforce | Strings inline, hand plurals (`nounOf`, `plural`) | P2 | H4 |
| 25 | Comments and mentions on records with notifications | Deals are team work | Mentions in composers only; Autofill comments notify nobody (`Autofill.jsx:132`) | P2 | H7 |
| 26 | Presence ("Ana is viewing this deal") and edit conflict notice | Prevents two people editing the same field | None | P2 | H5 |
| 27 | Contextual help (? on complex settings, docs links) | Approval rules and autonomy need explaining once, not on every screen | Help submenu (PLAN §6.9) | P2 | H10 |
| 28 | Draft staleness | Drafts older than 30 days pile up and mislead | None | P2 | H1 |
| 29 | Data retention and export of everything (GDPR style) | Enterprise reviews ask | Delete account only | P2 | H3 |
| 30 | Accessibility statement and regular axe runs in CI | Already a strength; make it a promise | Tests exist (`docs/accessibility.md`) | P2 | H4 |

Performance budgets (row 23): initial JS at most 200 KB gzip for Home; route chunks at most 80 KB; INP under 200ms on a 4x CPU slowdown for approve, stage move and cell edit; lists virtualise above 100 rows (PLAN §8.3 TanStack Virtual); persisted blob under 2 MB with debounced writes (§4.4); palette index built once per state change, search under 16ms for 10,000 records.

---

## 10. Open questions

1. **AI mark and gradient vs PLAN P4 and §9.5.** This spec adds an `ai-mark` glyph (only on values, AI frames and AI entry-point icons, never on buttons) and one static `--ai-gradient` (the focused Ask Raya composer border). P4 currently bans gradients and reserves the spark for the brand mark. Accept the two narrow exceptions?
2. **Send window length.** 10 seconds (recommended here), 5 seconds (PLAN Q7), or 15 seconds (today's reducer)?
3. **Local copies on shared machines.** Composer text (7 days) and form recovery copies (24 hours) are stored in `localStorage`, user-scoped and cleared on sign out. OK, or restrict both to `sessionStorage` (lost when the tab closes)?
4. **Auto-applied AI values.** Keep the dotted underline on a value Raya wrote under "Raya updates" until a person reviews it (no expiry), or drop the mark after 7 days?
5. **Drafts entry point.** Drafts live where their kind lives (Jobs, Automations, Skills filters) plus a "Your drafts" palette group and one Home "Needs you" row, with no Drafts page in the sidebar. OK?
