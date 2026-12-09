# Handoff: chat-first thread shell (updated 9 Dec 2026)

Read this first if you are continuing this work in a new Claude session or account.

## Where things are

- Repo: `~/Documents/work-tp/raya-app`, branch **`raya-chat-shell`** (cut from `raya-new-ui` at `82557af`). Nothing is pushed. Never push.
- Dev server: `npm run dev` → http://localhost:5175 (launch name `raya-app` in `.claude/launch.json`).
- The plan, with all decisions: `docs/chat-first-shell-plan.md`. Read it fully.
- The older full record of the previous UI work: `docs/session-record-2026-12-08.md` (local only, not committed) and `docs/HANDOFF-codex.md`.
- Decision log: `docs/frontend-foundation/build/USER-RULES.md` (append a dated line for every decision).

## What the client asked for (review call, 9 Dec 2026)

- Scrap the current UI shell. Keep the chat interaction, chat cards (agent blocks), chat animation and the agent characters.
- The app should work like Claude and Codex: an agentic thread app. Threads are the centre. Sidebar with Projects, Artifacts and Plugins like Claude / Codex. The agent asks its questions inside the thread (option cards, recommended first, "Other").
- Copy Claude's UX closely: Connectors (settings list, Browse dialog, per-tool permissions), Artifacts (side panel + gallery), the chat turn (thinking timer folding to "Thought for Ns", tool steps, streaming, Stop, Copy / Retry).
- zero.inc is the style and layout reference: object on the left, chat docked on the right, minimal and serious.
- Perplexity / Grok / Meta: "Create your first teammate" as a guided agentic flow.
- Minimal, realistic, serious UI. Not playful. Crack the UX first; aesthetics second.
- Answers given: Lucide icons; new branch with a legacy flag; the product stays Raya's CRM data under a Claude / Codex interaction model.

## Standing rules

- Commit locally with explicit paths, never `git commit -a`, never push. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Do not commit `docs/raya-explained.md` or `docs/session-record-2026-12-08.md`.
- No "Tesseract" in UI copy. No em dashes in copy. Wordmark "Raya".
- Tokens only. Stylelint bans raw colour, radius, z-index, font-size, gap, margin, padding, multi-value box-shadow and `!important`. Defined spacing tokens: `--space-2xs` 2, `--space-inline-xs` 4, `--space-1-5` 6, `--space-inline-sm` 8, `--space-2-5` 10, `--space-inline-md` 12, `--space-3-5` 14, `--space-card` 16, `--space-5` 20, `--space-stack-xl` 24, `--space-8` 32, `--space-10` 40. (`--space-1`, `--space-2` do NOT exist.)
- Icons: new shell uses Lucide via `src/components/icons/line.ts` only (eslint bans `lucide-react` elsewhere). Add icons there first.
- When the 5-hour usage limit reaches 90%, stop and bring this file up to date.

## Done so far on `raya-chat-shell`

1. Plan committed (`docs/chat-first-shell-plan.md`).
2. Step 1 of the build order, the new shell:
   - `src/layouts/thread-shell/thread-shell.tsx` + `.css`: sidebar (New thread → `/home`, Search → command palette, Inbox with count → approvals drawer, Projects, Artifacts → `/apps`, Plugins → `/connectors`, Records → `/pipeline`), Running group (chats with `pending`), threads by day with Rename / Delete (store actions `chatPatch`, `chatDelete`), collapse to rail (⌘.), new thread ⌘⇧O, phone drawer with scrim, inert when closed.
   - `src/layouts/thread-shell/projects-page.tsx` + `.css`: `/projects`, stored in `state.projects` via the generic `set` action. Cards link to `/projects/<id>` (no detail page yet).
   - `src/app/flags.ts`: `threadShell` (default true; `?shell=legacy` / `?shell=thread`, stored in localStorage `raya_shell`).
   - `src/App.jsx`: renders `ThreadShell` instead of `AppShell` when `threadShell`; the glass AskDock is not rendered in the new shell; route `projects`; title "Projects".
   - Verified in the browser: desktop, collapsed rail, phone drawer, Running → Today on a real chat turn, project create, legacy flag. No console errors.

## Next, in order (from the plan's build order)

1. **Thread home and composer**: remove the Agent / Ask switch from the home and chat composer (`src/pages/Workspace.jsx` Home/Chat, composer components `src/components/ComposerPlus.jsx`), remove the moving gradient border, add the `+` menu (Add files, Connectors toggles, Research) and an Auto picker (Auto, Fast, Deep). Keep greeting + composer + 3 or 4 starters; move "Your day" off the home.
2. **Chat turn like Claude**: live "Thinking" timer folding to "Thought for Ns" (`src/components/Reasoning.jsx`, `src/features/conversations/work-log.jsx`), compact tool-step list, Stop, Copy / Retry / thumbs under replies. Keep the existing cards and characters.
3. **Questions in the thread**: a question card (2 to 4 options, recommended first, multi-select, Other, stepper for several). The run shows "Waiting on you" in the sidebar Running group.
4. **Connectors like Claude**: settings list with status and ⋯, Browse connectors dialog with search and categories, detail view, per-tool permissions (Always allow, Needs approval, Never). Existing code: `src/features/connectors/connector-catalog.jsx`, `Connectors` in `src/pages/Workspace.jsx`.
5. **Artifacts**: rename visible "Apps" to "Artifacts" in the new shell's page, Claude-like gallery, artifact side panel from a thread (Preview, Data, Copy, Download, Publish). Existing: `src/features/artifacts`, `src/pages/Artifacts.jsx`.
6. **Records in object + chat layout** (Zero pattern): object left, side chat (`src/components/SideChat.jsx`) docked right.
7. **Plugins page**: one place for Connectors, Skills and Teammates (Claude "Customize" style); "Create your first teammate" guided chat.
8. **Project detail page** (`/projects/<id>`): instructions, files, threads, and "Move to project" on thread rows.
9. Remove the legacy shell and dead pages once covered.

## Known gaps

- A chat's `pending` flag clears before a job run finishes ("Working 2 of 3"), so a thread can leave Running early. Running should also include chats with an active job run.
- Settings is reached through the profile menu only (the old top-bar gear is gone in the new shell).
- Mobile shows both the shell top bar and the chat header; merge them later.
