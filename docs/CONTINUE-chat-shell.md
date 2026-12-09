# Continue: Raya chat-shell onboarding (as of 9 Dec 2026)

This file is everything a new Claude session needs to continue the work. Read it fully before touching code. The longer history is in `docs/HANDOFF-chat-shell.md` (rounds 1 to 14). This file supersedes it where they differ.

## Where things are
- Repo: `~/Documents/work-tp/raya-app`, branch `design` (was raya-chat-shell). All work is committed locally. Nothing is pushed.
- Preview: http://localhost:5175. Another chat may own the dev server: do not start a second one. The user also clicks in the preview, so re-check the page state (hash, what is on screen) before acting.
- Main files:
  - `src/features/onboarding-thread/index.jsx`: the setup thread.
    - Steps: `ORDER = scan, about, crm, email, found, import, teammate, done`.
    - Item list: `buildItems`. Actions: `onAction`. Pacing: `PacedReply`. Suggestions: `followUps`.
  - `src/features/onboarding-thread/onboarding-thread.css`: the setup thread's styles.
  - `src/features/agent-blocks/*`: chat cards and blocks.
    - `agent-blocks.jsx` holds the BLOCKS map. Also `about-block.jsx`, `import-block.jsx` and `phone-block.jsx`.
    - Styles in `agent-blocks.css`.
  - `src/layouts/thread-shell/thread-shell.css` and `canvas.tsx`: the shell. `canvas.tsx` is the side panel beside the chat (`openCanvas`, the `kind: 'slot'` live portal).
  - `src/features/phone-entry/*`: the sidebar "Raya on your phone" card and pop-up.
  - `src/store.jsx`: state. Saved in localStorage `raya_state_v1`; generic setter `dispatch({type:'set',key,value})`.

## Standing rules (from the user; follow exactly)
- Change only the thread shell, scoped with `[data-thread-shell]`. The legacy shell stays behind `?shell=legacy`.
- Design tokens only:
  - no hex colours;
  - no raw font sizes;
  - stylelint must pass (`npx stylelint <file>`).
- No em dashes in UI copy.
- Neutral greys, no violet tint; the wordmark is silver.
- Icons come only from the icon set (`@/components/icons`). Linear by default, bulk when selected.
- Verify every UI change in the browser, as a new user and as a repeat user, before committing.
  - Preview at desktop size.
  - Radix tabs need real clicks: a scripted `.click()` doesn't switch them.
- Commit locally with explicit file paths only. Never push.
  - Never commit `.impeccable/`, `docs/session-record-2026-12-08.md` or `docs/raya-explained.md`.
  - End every commit message with: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
- After each item:
  - append a short line to `docs/HANDOFF-chat-shell.md`;
  - copy it to `~/Desktop/HANDOFF-chat-shell.md`;
  - check usage, and stop at about 85 to 90% of the 5-hour limit with the handoff complete.
- Build check: `npx vite build --logLevel error`.

## Testing tips
- **New user:** in the profile menu `[aria-label^="Ben, profile menu"]`, choose "Start as new user", then "Start fresh". This keeps the current sign-in method. To test a path, set `session.via` to `'google'`, `'slack'` or `'telegram'` in localStorage `raya_state_v1`, reload, then Start fresh.
  - Google: the first look starts at once, and the email step is skipped.
  - Slack and Telegram: the user has to connect an inbox first.
  - Invite: open `#/invite/RAYADEMO`. The team's HubSpot is pre-connected.
- **Import test files:** feed a `DataTransfer` into the card's `input[type=file]`. Include:
  - a `.pdf` (rejected);
  - an empty file;
  - a messy CSV with a blank row (skipped) and an odd stage (fixed).

## What is done (do not redo)
- Setup thread:
  - the first look starts by itself;
  - an About card (role, company, size, industry);
  - the CRM card goes green with the CRM's logo once connected;
  - one "Bring in your deals" card, with sample data as a button;
  - the import review opens in the side panel; the chat card is a short summary;
  - the import result and Undo sit on one line;
  - the teammate step recommends a job by role;
  - the phone card is back to the earlier layout the user prefers: a centred hint over two tiles with the name above a large code. **Do not shrink it again.**
- Ending: a new Raya reply, "You're all set, Ben 🎉 Here's what I can do for you next.", then 4 short suggestions in one row that sticks above the composer.
- No Copy, thumbs or time bar anywhere in the setup thread. Answers to typed questions keep theirs.
- Thread column = the composer's width (704px), with avatars in the left margin.
- 8px corners on inset panels.
- The orange setup strip above the composer.
- Toasts at the top.
- The Google sign-in opens as a pop-up.

## Tasks, in order (updated 9 Dec, 8th session)
Tasks 1 to 6 are DONE (see HANDOFF Round 15). Client changes since: a connected CRM card is the green "connected" header again (no dimmed list); the first look keeps its 4-step timeline open; no Helix Health brief line. One CRM in setup.

### 0. Deploy (blocked on the user)
Repo pushed to git@github.com:shyamgrdesign2-dot/Raya.git (`main`). The user deploys the GitHub repo to Vercel themselves (9 Dec). A clean clone builds (npm ci + vite build, Node 26). Once their URL is live, test on the hosted URL, as a new and a repeat user: Google, Slack, Telegram and invite paths; CRM connect, No CRM and Later; import combinations (pdf, empty, messy CSV, duplicates, undo); the all-set suggestions.

### 7. Google sign-in pop-up
Test it with real clicks: log out, Start free, Continue with Google. Check that it looks right and the flow continues.

### 8. Older open items
- Meetings and Events as simple lists.
- Follow-up chips in ordinary chat threads.

## When finishing
Update `docs/HANDOFF-chat-shell.md` and this file's task list, copy both to the Desktop, and commit them with explicit paths.
