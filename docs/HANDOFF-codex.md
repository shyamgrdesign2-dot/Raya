# Handoff to Codex (8 Dec 2026)

Repo: `~/Documents/work-tp/raya-app`, branch `raya-new-ui`. Everything below is committed locally. **Nothing is pushed. Do not push.**

## How to run

- Dev server: `npm run dev` on port 5175 (`.claude/launch.json` config "raya-app"). Older builds for comparison run on 5176 and 5177. Leave those running.
- Lint before committing: `npx stylelint <css files>`.

## House rules (full list: `docs/frontend-foundation/build/USER-RULES.md`, one bullet per decision)

- Commit locally with explicit file paths. Never `git commit -a`, never push. Do not commit `docs/raya-explained.md` (the user's own file).
- Never write "Tesseract" or use em dashes in UI copy.
- Everything uses tokens. Stylelint bans raw colours, radius, z-index, font-size, gap, margin, padding, multi-value box-shadow and `!important`.
- `--tonal-bg` is NOT defined. Use `color-mix(in oklab, var(--foreground) N%, transparent)` or `--ai-*` tokens.
- Icons come only from `src/components/icons/manifest.ts`.
- Content follows the PRD in `docs/prd` (read section by section), raya.works and the build. Don't invent stories.
- `data-artifact-bar` is already taken (chart bars). Check attribute names before reusing them.
- Add a bullet to USER-RULES.md for every new decision.

## Done in this stretch (newest first)

| Commit | What |
|---|---|
| 0310070 | Apps: Templates tab (no auto-made starters), title, tabs and toolbar pinned, card ⋯ menu (Open, Download, Copy link, Delete) and an Open arrow in the heading, access tag at the bottom right. All Open CTAs tonal neutral with an arrow. Visible fills on the dock's + and mic. |
| c8e7b16 | Record pages (company, person, lead): 1-row header (back icon, name, subtext, pager), key facts in a bordered profile card, Score and Raya cards on a plain card surface with an AI gradient top line. |
| 2215719 | Ask dock: + beside the mic. |
| 26c84ef | Artifacts renamed to **Apps** (the PRD says "Apps, was Artifacts"); sidebar item under Home; `#/apps` route (old `#/artifacts/:id` links still work; `#/apps` no longer redirects to Connectors). |
| 42788ef | Lead score (`src/leadScore.js`): Fit 50 + Engagement 50, MQL at 60, signed lines that sum exactly ("Why this score" in `src/features/lead-score/score-panel.jsx`). Mark as MQL sets the new `raya.lifecycle` field. Score column after Name on Leads and People, filterable. Sales cycle moved from ⋯ to a header button on Deals. |
| 804ae21 | ⌘K palette opens on Pages first. |
| f214d80 | Ask dock attach files. |

## Still open (asked for, not done)

1. ~~Open app header~~ done (400c3d0). PageHeader now shows up to 2 actions beside the primary on every page.
2. ~~Lead page spacing~~ done (292fe8a).
3. ~~Meetings top-level~~ done: its own Records item (`meetingsUnderHome: false` in `src/App.jsx`).
4. **Live-build gaps** (the live build is a teammate's unpushed local copy on ngrok, so it isn't on GitHub). Not built yet:
   - Library as one file home (ours is Knowledge plus "Made by Raya").
   - Chats list in the sidebar.
   - Person tabs Research, Messages and Campaigns.
   - Property provenance labels ("Raya suggests", "You only", "Raya updates").
   - Lists side panel and "Lookalikes of closed-won" on Companies.
   - Agent templates with personas, and Skills/Apps in the agent modal.
   - "Ask first" toggle and @teammate in the ask.
5. `origin/claude/raya-agents-reports-query` (unmerged, 390 files) holds an Agents library with templates and an apps filter. Merging it is a big decision. Ask the user first.

## Where things live

- Sidebar: `src/app/nav/nav.config.ts`. Palette: `src/layouts/shell/command-palette.tsx`.
- Ask dock: `src/features/ask-dock/`. Board cards: `src/features/records-board/card-select.jsx` (`CardHeadActions`).
- Record pages: `src/features/record-details/record-frame.jsx`, `src/pages/Crm.jsx` (`SCORE_COL`, `CYCLE_COLS`), `src/components/PersonRead.jsx`.
- Deal page: `src/features/deal-record-pilot/`. Shared stage path: `src/components/patterns/stage-path.jsx`.
- Apps: `src/pages/Artifacts.jsx` (data and actions), `src/features/artifacts/` (UI), `src/artifacts.js` (recipes = templates).
