# 09. Skills vetting, modern web rules and the chat component base

Date: 7 Dec 2026. Status: research only. Nothing was installed, no `npx` was run, no script from any reviewed repo was executed. Every repo was read through the read-only GitHub API (`gh api .../contents`, `.../git/trees`) at the commit SHA quoted, and docs pages were read with a web fetch. House rules: no em dashes, sentence case, numbers as digits.

Three parts:

- **Part A**: vet 8 third-party agent skills, plus the official shadcn and Chrome skills.
- **Part B**: "lean code rules" from Chrome's Modern Web Guidance for a React + Vite + Tailwind v4 + shadcn/Radix frontend.
- **Part C**: the chat component base. AI Elements vs assistant-ui vs plain shadcn, including a vetting of the assistant-ui skills repo.

---

## Summary verdicts

| # | Skill | Source and SHA read | Verdict | One line |
|---|---|---|---|---|
| 1 | `nielsen-heuristics-audit` | mastepanoski/claude-skills @ `ac30238` | SKIP | Safe and tidy, but generic. Impeccable `critique` already scores all 10 heuristics 0 to 4 |
| 2 | `ux-heuristic` | asgard-ai-platform/skills @ `4e7f4f8` | SKIP | Short. Its WCAG reference has 2 factual errors; example file is in Chinese with a stray LLM preamble |
| 3 | `usability-heuristics` | RoleModel/skills @ `e108d75` (last version before it was removed) | SKIP | Deleted upstream on 8 Oct 2026; Rails, Turbo and Stimulus specific |
| 4 | `ux-heuristics` | wondelai/skills @ `436074a` | SKIP | Best of the heuristic set (Krug, conflicts, dark patterns), but redundant with impeccable and design-mentor; WCAG 2.1 only; affiliate links |
| 5 | `design-ux` | sickn33/agentic-awesome-skills @ `5480446` | SKIP | Good render-first, separate-judge idea, but depends on 3 sibling skills and duplicates gstack `design-review` |
| 6 | `shadcn-best-practices` | moderndegree/agent-skills | SKIP (cannot vet) | Repo returns 404 on the GitHub API and on github.com. Source unreadable, so not installable. The official shadcn skill (8a) covers the same ground better |
| 7 | `web-design-guidelines` | laguagu/claude-code-nextjs-skills @ `5ca7f4a` | **INSTALL** | Pinned, offline, hash-verified copy of Vercel's guidelines; concrete `file:line` code review. Fills a gap the local skills leave |
| 8a | `shadcn` (official) | shadcn-ui/ui `skills/shadcn` @ `e4734c7` | **INSTALL, harden 2 lines first** | Excellent and current, including the new chat primitives. Ships an `!` shell directive and a wildcard `allowed-tools` grant that must be narrowed |
| 8b | `modern-web-guidance` (official Chrome) | GoogleChrome/modern-web-guidance @ `9eb7c28` | SKIP as packaged | High-quality content. But every lookup runs `npx -y modern-web-guidance@latest` over the network, and the trigger is "MANDATORY ... FIRST" for all HTML/CSS/JS. Read the guides offline instead (Part B) |
| 8c | `ai-elements` (legacy) | vercel/ai-elements `skills/ai-elements` @ `ca8be60` | SKIP | Project deprecated end of Nov 2026, moved into shadcn. Assumes Next.js + AI SDK and promotes an AI Gateway key |
| C | assistant-ui skills (17) | assistant-ui/skills @ `5823f99` | SKIP all for now | Safe and well maintained. Only useful if Raya adopts assistant-ui, and Part C recommends against that for now. Per-skill table in C.6 |

Vetted exact copies of the INSTALL skills are saved at `/private/tmp/claude-501/-Users-shyamsundar-Documents-work-tp-Pm-Doctor-Portal/dbf8d3f2-7448-4cec-9fd9-3efa66aa7b60/scratchpad/vetted-skills/`. `PROVENANCE.txt` there records the SHAs and the hardening steps. The scratchpad can be cleared by a reboot, so move them somewhere durable before you rely on them.

**Overlap baseline used for every verdict.** These local skills were read for coverage:

- **impeccable 4.4.0**
  - `reference/critique.md` (806 lines) has a full Nielsen 10-heuristic 0 to 4 scoring guide with n/a renormalisation.
  - `reference/audit.md` covers WCAG contrast, keyboard, motion, forms and P0 to P3 severity.
- **design-mentor**: `references/nng-principles.md` covers the 10 heuristics and NN/g methods, aimed at case studies.
- **ui-ux-pro-max 2.5.0**: "99 UX guidelines" plus a 61-row shadcn stack CSV. Hits include `aria-live`, `autocomplete`, `touch-action`, `prefers-reduced-motion` and `transition: all`.
- **gstack `design-review` and `plan-design-review`**: render-based visual QA.
- **hims-ui-godbook**: HIMS/Tesseract only, no overlap with Raya.

Result: heuristic evaluation is already covered twice. Code-level web interface linting and shadcn API correctness are not.

---

## Part A. Skill by skill

### A.1 mastepanoski/claude-skills: `nielsen-heuristics-audit`

- **Repo**: https://github.com/mastepanoski/claude-skills, SHA `ac3023830834f9c7c181649f31fbfd48c91837d3`, 75 stars.
- **Files (3)**:
  - `skills/nielsen-heuristics-audit/SKILL.md` (207 lines)
  - `references/heuristics.md` (199)
  - `references/report-template.md` (133)
- **What it instructs**: a 4-step expert review procedure, from preparation to a full report. It uses the 0 to 4 Nielsen severity scale, per-heuristic "check for" and "common violations" lists, and a long report template with a usability score out of 10.
- **Risk scan**:
  - No shell commands, no `!` directives, no scripts, no hooks, no network fetches.
  - It includes a defensive "Security Notice" telling the agent to treat screenshots, links and bug reports as untrusted data and to flag phrases like "ignore previous instructions". That is a positive.
- **Quality**:
  - Accurate but generic: the heuristics restated with checklists. Nothing about code, components or a stack.
  - Its claim "Heuristic evaluation finds ~75% of issues" leaves out Nielsen's condition of 3 to 5 evaluators. One evaluator finds about a third.
- **Overlap**: near total with impeccable `critique` (same scale, same 10 heuristics, plus personas and cognitive load).
- **Verdict**: SKIP.

### A.2 asgard-ai-platform/skills: `ux-heuristic`

- **Repo**: https://github.com/asgard-ai-platform/skills, SHA `4e7f4f8e389847757a5a4236c2f1ed9813359179`, 250 stars.
- **Files (3)**:
  - `ux-heuristic/SKILL.md` (105 lines)
  - `references/wcag-checklist.md` (274)
  - `examples/sample_scenario.md` (117)
- **What it instructs**: the 10 heuristics as a question table, an "IRON LAW: every violation gets a severity rating", output tables sorted by severity, and a parallel WCAG pass.
- **Risk scan**:
  - No `!` directives, scripts, hooks or fetches.
  - It suggests pasting DevTools console one-liners (`document.querySelectorAll(...)`) to audit labels. Harmless.
- **Quality problems found**:
  - **Contrast arithmetic is wrong.** The worked example says `#767676` on white is "≈ 3.96:1 ... FAILS normal text". The correct value is 4.54:1: `#767676` is the classic lightest grey that passes AA on white. An agent following this would flag passing colours.
  - **WCAG 2.2 numbering is wrong.** It says the minimum focus indicator is "3:1 ... (WCAG 2.4.11, Level AA, WCAG 2.2)". In the final WCAG 2.2, 2.4.11 is Focus Not Obscured (Minimum). Focus Appearance is 2.4.13, at AAA.
  - **Inconsistent find rates**: "finds 40-60% of usability issues" in the overview vs "one evaluator finds ~35%" in Gotchas.
  - **Leftover generation artefact**: `examples/sample_scenario.md` opens with the stray LLM preamble "直接建立 `ux-heuristic/examples/sample_scenario.md`：", and the whole example is in Traditional Chinese about a Taiwanese SaaS.
- **Overlap**: impeccable `critique` and `audit`.
- **Verdict**: SKIP (redundant, with factual errors).

### A.3 RoleModel/rolemodel-skills: `usability-heuristics`

- **Repo**: `RoleModel/rolemodel-skills` redirects to https://github.com/RoleModel/skills. HEAD is `81cf2f22f35c44a867f16af5ea621a6c076426f9`, where the skill no longer exists.
  - Its README says: "`laws-of-ux`, `usability-heuristics`, `ai-ux-enhancements` | Use instead: `ux-review`".
  - It was removed in commit `6da79e0` on 8 Oct 2026 ("Prune, merge, and scrub skills").
  - I read the last version at the parent commit `e108d758ffdd32a66de403553294bc2222182b45`.
- **Files**:
  - `skills/usability-heuristics/SKILL.md` (797 lines, no references).
  - Its replacement, `skills/ux-review/SKILL.md` (79 lines), read at HEAD.
- **What it instructs**: an issue log format (Critical, Major, Minor, Advisory), a code-oriented audit checklist, and good/bad HTML pairs per heuristic. The examples are tied to Rails: `data-turbo-confirm`, `data-disable-with`, Stimulus controllers, BEM, and the RoleModel "Optics" design system and `--op-` tokens. It cross-references sibling skills (`laws-of-ux`, `optics-context`, `bem-structure`) that are not part of it.
- **Risk scan**: none. No shell, `!`, scripts, hooks or fetches. Note that sibling skills in the same repo (not reviewed here) do ship shell scripts, such as `rm-sentry-issue-fixer/scripts/*.sh`, which is a reason not to install the whole plugin.
- **Quality**:
  - Concrete, but for the wrong stack.
  - One rule conflicts with the Vercel and Chrome guidance: "Flag submit buttons ... disabled until required fields are complete". Both Vercel and Chrome say keep submit enabled and validate on submit.
- **Verdict**: SKIP (deprecated upstream, Rails specific).

### A.4 wondelai/skills: `ux-heuristics`

- **Repo**: https://github.com/wondelai/skills, SHA `436074a61568d7805e94607bdedec4a73784a6da`, 3,090 stars. The same skill is duplicated under `plugins/ux-design/...` and `plugins/wondelai-skills/...`, with symlinks in `.claude`, `.cursor` and similar folders.
- **Files (8)**:
  - `ux-heuristics/SKILL.md` (241 lines)
  - `references/audit-template.md` (257)
  - `references/cultural-ux.md` (358)
  - `references/dark-patterns.md` (373)
  - `references/heuristic-conflicts.md` (296)
  - `references/krug-principles.md` (289)
  - `references/nielsen-heuristics.md` (372)
  - `references/wcag-checklist.md` (318)
- **What it instructs**:
  - Krug's laws and the Trunk Test, plus Nielsen's 10.
  - A 10/10 scoring rule and a quick diagnostic table.
  - Heuristic conflict resolution, for example "prefer undo over confirmation dialogs".
  - A dark-pattern taxonomy with GDPR, FTC and CPRA context, and a cultural UX reference.
- **Risk scan**:
  - No shell, `!`, scripts, hooks or fetches.
  - Book links carry an Amazon affiliate tag (`?tag=wondelai00-20`). Not a safety issue, but it is monetised content inside a skill.
- **Quality**:
  - The best written of the heuristic skills, and the conflicts and dark-pattern references are genuinely useful.
  - Weaknesses:
    - The WCAG reference is 2.1 only: no 2.5.8 target size, no 2.4.11. It still lists 4.1.1 Parsing, which WCAG 2.2 made obsolete.
    - It applies "7 plus/minus 2" to menu length, a common misuse of Miller.
    - It recommends a "44x44 px" minimum without the WCAG 24px nuance.
- **Overlap**: impeccable `critique` (heuristics, personas), design-mentor (NN/g), ui-ux-pro-max (UX guidelines).
- **Verdict**: SKIP. If one heuristic skill is ever wanted, this is the one, and `references/heuristic-conflicts.md` plus `dark-patterns.md` are worth reading once by hand.

### A.5 sickn33/agentic-awesome-skills: `design-ux`

- **Repo**: https://github.com/sickn33/agentic-awesome-skills, SHA `548044633bf7c1b2b426447cb79cb27139df3cd7`, 50,958 stars. It is an aggregator of 3,000+ skills; this one is copied from `connerkward/ckw-design-skill` (MIT).
- **Files (1)**: `skills/design-ux/SKILL.md` (81 lines).
- **What it instructs**:
  - "Rule 0, fresh eyes": render the live UI in its default first-load state, trace the primary task, and have a separate judge that did not build it score the result.
  - Then the 10 heuristics plus interaction add-ons: Fitts, gesture discoverability, tooltip delay groups, scroll restore, and idempotency keys on submit. The last 3 are credited to Vercel's guidelines at an older SHA.
- **Risk scan**:
  - No shell, `!`, scripts or fetches.
  - The frontmatter carries an aggregator label `risk: critical`. That is metadata only, but it shows the aggregator itself rates it high risk, presumably because it drives rendering and subagents.
  - It depends on sibling skills `design-spatial` (which ships `scripts/layout-audit.js`), `design-system` and `design-thinking`, none of which is in this skill folder.
- **Quality**: short and opinionated. The render-then-separate-judge rule is the most valuable idea in this whole batch.
- **Overlap**: gstack `design-review` and `qa` already render and judge; impeccable `critique` scores heuristics.
- **Verdict**: SKIP. Adopt its rule as a process note instead: "an interactive surface is reviewed on the rendered default state by an agent that did not build it".

### A.6 moderndegree/agent-skills: `shadcn-best-practices`

- **Listing**: skills.sh shows `npx skills add https://github.com/moderndegree/agent-skills --skill shadcn-best-practices`, with a single `SKILL.md` covering imports, `cn()`, validated forms, theming and data tables.
- **Repo**: `gh api repos/moderndegree/agent-skills` returns 404, and https://github.com/moderndegree/agent-skills returns 404. It is deleted or private, and no SHA is obtainable.
- **Copies elsewhere**: GitHub code search finds same-named copies whose own text says they are "Vendored from `openai/plugins` → `plugins/build-web-apps/skills/shadcn-best-practices`. That repo ships no LICENSE file". These are a different lineage and a licence risk.
- **Verdict**: SKIP. Unreviewable source, not installable. The official shadcn skill (8a) supersedes it.

### A.7 laguagu/claude-code-nextjs-skills: `web-design-guidelines` (and the Vercel upstream)

- **Repo**: https://github.com/laguagu/claude-code-nextjs-skills, SHA `5ca7f4a53bca1084af62502e3caa83f89d563134`.
- **Files (3)**:
  - `skills/web-design-guidelines/SKILL.md` (52 lines)
  - `references/command.md` (191)
  - `references/LICENSE` (21, MIT, Vercel)
- **Upstream read directly**: https://github.com/vercel-labs/web-interface-guidelines @ `434b7f91364665f2f733b310ec54809bf8f37937`
  - `command.md` (191 lines)
  - `AGENTS.md` (156)
  - `README.md` (198)
  - `install.sh` (143)
  - `LICENSE` (21)
- **Also compared**: Vercel's official skill at `vercel-labs/agent-skills` @ `5a37a63`.
- **Integrity**:
  - `references/command.md` is byte-identical to upstream `command.md` at the pinned SHA.
  - Its SHA-256 `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234` matches the hash written in `SKILL.md`.
  - laguagu's `SKILL.md` equals Vercel's official one plus one added accessibility line: WCAG 2.2 AA contrast, colour not sole signal, 2.5.8 target size 24px with 44px advisory, 16px mobile inputs, and the APG dialog focus pattern. The line is accurate.
- **The brief assumed this skill fetches upstream at run time. It does not.** It says "Read that file before each review. Do not fetch rules from the network." The only commands are in an "Updating the Guidelines" section a maintainer runs by hand: `gh api ... --jq .sha`, `curl -fsSL https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/<SHA>/command.md -o references/command.md`, and `shasum -a 256`.
- **Upstream `install.sh` (not part of the skill, do not run)**:
  - It runs `curl -sL ... /main/command.md` from the unpinned `main` branch into `~/.claude/commands`, `~/.cursor/commands` and others.
  - It appends to rules files with `curl -sL "$REPO_URL/$COMMAND_FILE" >> "$RULES_FILE"`.
  - Unpinned remote content written into agent config is exactly what the pinned skill avoids.
- **What it instructs**:
  - About 100 terse rules: accessibility, focus, forms, animation, typography, content handling, images, performance, URL state, touch, dark mode, i18n, hydration, copy.
  - An anti-pattern list.
  - Output grouped by file in `file:line` format.
- **Quality**: concrete and mostly accurate for React. Points to override in Raya's AGENTS.md:
  - "Title Case for headings/buttons (Chicago style)" conflicts with Raya's sentence-case house rule.
  - "Curly quotes" and "`…` not `...`" are fine, but note them for copy.
  - "Interactive elements need keyboard handlers (`onKeyDown`/`onKeyUp`)" is wrong for native `<button>`/`<a>`. Chrome's accessibility guide says no keyboard handlers on `<button>`. Read it as "custom interactive elements".
  - "Hydration Safety" and `priority` (next/image) are Next.js specific and irrelevant to a Vite SPA.
  - "`autocomplete="off"` on non-auth fields" is debatable; Chrome's forms guide prefers correct `autocomplete` tokens.
- **Overlap**: partial with ui-ux-pro-max (a11y and motion lines) and impeccable `harden`/`audit`. Neither produces a code-level `file:line` lint pass, and `beforeunload`, `tabular-nums` and `overscroll-behavior` rules appear in neither.
- **Verdict**: **INSTALL**. Saved exactly as reviewed.

### A.8a shadcn official skill: `shadcn`

- **Repo**: https://github.com/shadcn-ui/ui, `skills/shadcn`, SHA `e4734c7c1a09272e5fad0713cee2b35979eedad4`. A second skill, `skills/migrate-radix-to-base`, exists and is not needed: Raya stays on Radix.
- **Files (22)**, with line counts:

| File | Lines |
|---|---|
| `SKILL.md` | 299 |
| `cli.md` | 291 |
| `customization.md` | 211 |
| `design-system.md` | 395 |
| `design-system-page.md` | 268 |
| `mcp.md` | 105 |
| `registry.md` | 277 |
| `rules/base-vs-radix.md` | 306 |
| `rules/chat.md` | 507 |
| `rules/composition.md` | 222 |
| `rules/forms.md` | 192 |
| `rules/icons.md` | 101 |
| `rules/styling.md` | 185 |
| `rules/ui-sdk.md` | 332 |
| `evals/evals.json` | 156 |
| `agents/openai.yml` | 5 |
| `scripts/showcase-coverage.mjs` | 53 |
| `assets/showcase/color-pair.tsx` | 126 |
| `assets/showcase/state-matrix.tsx` | 72 |
| `assets/showcase/preview-states.css` | 14 |
| 2 PNG icons | |

- **What it instructs**:
  - Use existing components first, compose rather than reinvent, built-in variants before custom styles, semantic colours only.
  - Critical rules with incorrect/correct pairs:
    - No `space-y-*`. Use `size-*`. Use `cn()`.
    - No manual `dark:` overrides, no manual z-index on overlays.
    - Forms use `FieldGroup` + `Field`, with `data-invalid` + `aria-invalid`.
    - Items always inside their Group.
    - Dialog, Sheet and Drawer always have a Title.
    - Button has no `isLoading`; icons in buttons use `data-icon`.
  - The full new chat set: `MessageScroller`, `Message`, `Bubble`, `Attachment`, `Marker`, `Trace`, `CodeBlock`.
  - Base vs Radix API differences.
  - Safe update flow: `--dry-run`, `--diff`, never `--overwrite` without approval.
  - "Registry must be explicit": never guess a registry.
- **Risk findings (quoted)**:
  1. **Wildcard command grant** in the frontmatter: `allowed-tools: Bash(npx shadcn@latest *), Bash(pnpm dlx shadcn@latest *), Bash(bunx --bun shadcn@latest *)`.
     - This pre-approves every shadcn CLI call without a permission prompt.
     - That includes `add <any URL or owner/repo>`, which writes third-party code into `src/`. The skill's own examples include `npx shadcn@latest add https://api.npoint.io/abc123 --dry-run`.
     - It also includes `init --force`, `apply <preset>` (overwrites components, fonts and CSS variables) and `--overwrite`.
  2. **`!` dynamic-context directive** that runs a shell command every time the skill loads: ``!`npx shadcn@latest info --json` ``. This downloads and executes the latest npm release of `shadcn` on each load, unpinned.
  3. **Fetch instruction**: "always run `npx shadcn@latest docs` and fetch the URLs first". These are official ui.shadcn.com and raw.githubusercontent.com docs, which is acceptable.
  4. No instructions that override user or system rules, and nothing that sends project data anywhere. `mcp.md` documents `${VAR}` env resolution for private registry auth headers, which only matters if private registries are configured.
- **Quality**: the most concrete and current skill reviewed. It encodes APIs agents usually get wrong (`data-icon`, `FieldGroup`, `ToggleGroup`, `asChild` vs `render`) and is the only source documenting the chat primitives Part C relies on.
- **Points that conflict with Raya's PLAN**, to write into Raya's AGENTS.md so they win:
  - `rules/styling.md`: "For a live 'thinking…' or loading-text shimmer, apply the `shimmer` utility". Raya bans shimmer text (PLAN P4, chat research section 7).
  - `rules/icons.md`: "Always use the project's configured `iconLibrary`". Raya sets `iconLibrary: none` and uses its own `<Icon>`, so registry icon imports must be rewritten.
  - The skill defaults new projects to `base` (Base UI) and the `nova` styles. Raya is `radix` + `new-york`. The skill reads `base` from `components.json`, so it adapts, but `init --defaults` would pick the wrong base.
- **Overlap**: ui-ux-pro-max has a generic shadcn stack CSV. This skill is far deeper and authoritative.
- **Verdict**: **INSTALL after hardening**. Exact copy saved. Before installing:
  - Delete the `allowed-tools` line, or narrow it to `info`, `docs`, `search`, `view`, `add --dry-run` and `add --diff`.
  - Pin `shadcn@latest` to the version in `package.json` inside the `!` line, or replace that block with a plain instruction to run `info` on demand.
  - Keep `user-invocable: false` as shipped.

### A.8b Chrome / web.dev official skill: `modern-web-guidance`

- **What exists**: https://developer.chrome.com/docs/modern-web-guidance is Chrome's official, agent-facing guidance (1.0, guides dated 1 Dec 2026).
  - It is distributed as an agent skill from https://github.com/GoogleChrome/modern-web-guidance (Apache-2.0), SHA `9eb7c2884b645e85d6da1731fcaa96f5146f01a6`.
  - It ships two skills, `modern-web-guidance` (SKILL.md 83 lines, 215 files including the bundled guide markdown) and `chrome-extensions`.
  - Source: `GoogleChrome/modern-web-guidance-src`. Demos: `GoogleChromeLabs/modern-web-guidance-demos`.
- **llms.txt**:
  - `https://developer.chrome.com/docs/llms.txt` exists (an index of all Chrome docs).
  - `https://developer.chrome.com/llms.txt` and `https://web.dev/llms.txt` return 404.
  - The guides page links its own `/docs/modern-web-guidance/guides/llms.txt`.
- **Install commands advertised** (not run): `npx modern-web-guidance@latest install`, `npx skills add GoogleChrome/modern-web-guidance`, `claude plugin marketplace add GoogleChrome/modern-web-guidance`, and per-agent equivalents.
- **What SKILL.md makes the agent run**:
  - `npx -y modern-web-guidance@latest search "<query>" --skill-version 2026_11_26-0b45137d`
  - `npx -y modern-web-guidance@latest retrieve "<id>"`
  - Optionally `legacy-scan <path> --json`
  - It asks the user to allowlist `npx -y modern-web-guidance@latest *` and to grant network access "BEFORE the first execution".
- **Trigger wording**: "MANDATORY: Execute FIRST for all HTML/CSS and clientside JS tasks. Do NOT skip". That would fire on most Raya frontend turns.
- **Assessment**:
  - The content is excellent and is the basis of Part B.
  - The delivery means an unpinned npm package is fetched and executed on most frontend tasks. Even though it is Google's own, that is a standing supply-chain exposure.
  - The guides are plain markdown in the repo, so the value is available with no execution at all.
- **Verdict**: SKIP as packaged. If wanted later:
  - Vendor `skills/modern-web-guidance/guides/` at a pinned SHA after a review pass.
  - Write a 10-line local skill that greps those files.
  - Put a browser support policy in Raya's AGENTS.md, as the skill itself recommends.

### A.8c vercel/ai-elements legacy skill: `ai-elements`

- **Repo**: https://github.com/vercel/ai-elements @ `ca8be600bfd01b3131f9bf6134b51602a71f4374`, Apache-2.0.
- **Files**: `skills/ai-elements/SKILL.md` (160 lines) plus 128 reference files. They are generated by a workflow (`.github/workflows/generate-skills.yml`).
- **Status**: the README says "AI Elements is moving to shadcn/ui. This project will be deprecated at the end of November 2026", and today is past that date.
- **What it instructs**:
  - Prerequisites: "A Next.js project with the AI SDK installed".
  - Run `npx ai-elements@latest`.
  - It "highly recommends" adding `AI_GATEWAY_API_KEY` for Vercel AI Gateway, which is a vendor upsell.
- **Verdict**: SKIP (deprecated, Next.js and AI SDK specific).

---

## Part B. Lean code rules from Chrome's Modern Web Guidance

### B.1 What the source is

- The `/guides` catalog lists 200+ guides grouped as Visual Design, UI Atoms, UI Components, UI Behaviors, UX, Forms, HTML, CSS, JS, Performance, Accessibility, Security, Privacy, PWA, Built-in AI and WebMCP.
- Each guide gives do's and don'ts, then fallback strategies with Baseline data.
- The rule it sets for agents: Baseline Widely available is safe; anything newer needs the guide's fallback unless the project states its own browser policy.
- Guide text was read as the markdown bundled in `GoogleChrome/modern-web-guidance` (the same text as `https://developer.chrome.com/docs/modern-web-guidance/guides/<path>`).
- Baseline status was checked in `web-platform-dx/web-features`.
- About 45 guides were read; the list is in B.6.

**Stack baseline note.** Tailwind v4 already requires Safari 16.4+, Chrome 111+ and Firefox 128+, because it relies on cascade layers, `@property` and `color-mix()`. Raya's floor is therefore already modern. The caveats below matter only for features newer than that floor.

### B.2 Rules (30)

All 30 come from Modern Web Guidance (MWG) pages. The base URL is `https://developer.chrome.com/docs/modern-web-guidance/guides/`, and the Source column gives the path after it. "Raya stance" notes are mine.

**Overlays and interaction**

| # | Rule | Why | Platform feature instead of a library or JS | Support caveat | Source (path) |
|---|---|---|---|---|---|
| 1 | Never lock page scroll with `overflow: hidden` or `position: fixed` on `html`/`body` | Causes scrollbar shift, scroll jumps, broken sticky | `overscroll-behavior: contain` on the modal and `::backdrop` | Containment on non-scrollable elements is Limited (Chrome 144, Firefox 150, no Safari). Progressive only. Radix's `react-remove-scroll` does the body lock, see B.3 | `ui-behaviors/prevent-page-scroll-under-modal-dialog` |
| 2 | One overlay system per app; never mix native top-layer `<dialog>`/`popover` with portal-based overlays | A body portal opened from inside a native modal is inert and paints under the top layer | Pick one: native `<dialog>` + `popover`, or Radix portals | n/a. Raya stance: Radix everywhere, see B.3 | `ui-components/dialog` |
| 3 | Animate overlay enter and exit in CSS: `@starting-style`, `transition-behavior: allow-discrete`, `display`/`overlay` | No JS presence logic, no animation library | `@starting-style`, discrete transitions | `@starting-style` Newly (Aug 2024). `overlay` Chrome only, so keep the `data-[state=closed]` exit that Radix already provides | `ui-behaviors/animate-to-from-top-layer`, `animate-element-entry-exit` |
| 4 | Simple disclosure and FAQ accordions use `<details name="...">` | Zero JS, find-in-page works | Exclusive `<details>` | Newly (Sep 2024); degrades to non-exclusive | `ui-components/accordion` |
| 5 | Keep JS-driven menus, tabs, selects and tooltips on Radix until `focusgroup`, interest invokers and customizable select reach Baseline | Native replacements still need script or are Chrome only | (keep Radix) | `focusgroup` Chrome 150 only; `interestfor` Chrome/Edge 149 only; `appearance: base-select` has no Firefox | `ui-components/menu`, `ui-components/tabs`, `ui-behaviors/interest-triggered-tooltips`, `forms/branded-select-styling` |

**Styling and layout**

| # | Rule | Why | Platform feature instead of a library or JS | Support caveat | Source (path) |
|---|---|---|---|---|---|
| 6 | Style parents and siblings from child state with `:has()` and Radix `data-state`, not React state that exists only for styling | Fewer re-renders, less code | `:has()` (Tailwind `has-[...]`, `group-has-*`) | Widely (Jun 2026). Don't nest `:has()` | `css/child-state-based-styling`, `css/style-parent-with-has` |
| 7 | Make reusable components respond to their container, not the viewport | Components work in sidebar, sheet and main column alike | Container queries, `cqi` units (Tailwind `@container`, `@md:`) | Widely (Aug 2025) | `css/size-aware-styling`, `css/responsive-design` |
| 8 | Put custom CSS inside declared cascade layers; no `!important`, no `*` resets | Predictable cascade next to Tailwind's layers | `@layer`, `:where()` | Widely. Tailwind v4 already emits `theme, base, components, utilities` | `css/css` |
| 9 | Use native CSS nesting; use `@scope` only for proximity theming (card inside card) | No preprocessor | Nesting, `@scope` | Nesting Widely (Jun 2026); `@scope` Newly (Mar 2026) | `css/css` |
| 10 | Register custom properties with `@property` only for animated per-element values, never for design tokens | Tokens must stay plain and live | `@property` | Newly (Jul 2024) | `ui-atoms/component-specific-light-dark-theme` |
| 11 | Set `color-scheme` so native UI (scrollbars, inputs, `<select>`) follows the theme | No dark scrollbar or white input flashes | `color-scheme`, `<meta name="color-scheme">`; `light-dark()` optional | `light-dark()` Widely (Nov 2026). Raya stance: keep shadcn's `.dark` token contract and add `.dark { color-scheme: dark }` | `visual-design/dark-mode` |
| 12 | Size text in `rem`, never fix the height of text boxes, and use `text-wrap: balance` on headings and `pretty` on body | Zoom, reflow, fewer widows | `text-wrap`, `min-block-size` | `balance` Widely (Nov 2026); `pretty` has no Firefox (harmless) | `visual-design/typography` |
| 13 | Reserve media space with `width`/`height` or `aspect-ratio`; use `dvh`/`svh`, never `vh`, for full-height shells | Prevents CLS and mobile URL-bar jumps | `aspect-ratio`, dynamic viewport units | Widely | `css/responsive-design` |

**Motion**

| # | Rule | Why | Platform feature instead of a library or JS | Support caveat | Source (path) |
|---|---|---|---|---|---|
| 14 | Animate only `transform` and `opacity`; opt in with `prefers-reduced-motion: no-preference`; no global `0.01ms` kill switch | Compositor-only and accessible | CSS transitions, media queries | Widely | `ui-behaviors/motion` |
| 15 | Morph route and layout changes with `document.startViewTransition`; few `view-transition-name`s, removed after use; move focus after | Shared-element transitions without a motion library | Same-document view transitions | Newly (Oct 2025). Without support, run the update unanimated | `ui-behaviors/same-document-transitions`, `performance/faster-spa-view-transitions` |
| 16 | Scroll-linked effects use `animation-timeline: scroll()/view()` behind `@supports`, decorative only, no polyfill | Off main thread, no scroll listeners | Scroll-driven animations | Newly (Oct 2026) | `ui-behaviors/scroll-entry-exit-effects` |

**Forms**

| # | Rule | Why | Platform feature instead of a library or JS | Support caveat | Source (path) |
|---|---|---|---|---|---|
| 17 | Show validation styling only after interaction | No errors on untouched fields | `:user-invalid` / `:user-valid`; keep `aria-invalid` and `aria-describedby` in sync | Widely (May 2026) | `forms/validate-input-after-interaction` |
| 18 | Use native constraints and hints: `required`, correct `type`, `pattern`, `autocomplete`, `inputmode`, `enterkeyhint`; visible `<label>`, never placeholder-only | Autofill, right keyboards, accessibility for free | HTML form attributes | Widely | `forms/forms` |
| 19 | Auto-grow textareas (the chat composer) with `field-sizing: content` plus `max-block-size` | Drops autosize libraries and resize listeners | `field-sizing` | Newly (Jun 2026). Attach a tiny JS fallback only when `CSS.supports('field-sizing','content')` is false | `forms/form-fields-automatically-fit-contents` |
| 20 | Keep submit enabled until the request starts; validate on submit and focus the first error | Users learn what is missing | Native validation plus `:user-invalid` | Widely | `forms/forms` |

**Rendering and performance**

| # | Rule | Why | Platform feature instead of a library or JS | Support caveat | Source (path) |
|---|---|---|---|---|---|
| 21 | Off-screen heavy sections and long lists get `content-visibility: auto` + `contain-intrinsic-size: auto <estimate>`; never above the fold | Skips layout and paint; keeps find-in-page and accessibility | `content-visibility` | Newly (Sep 2025), ignored where unsupported. Virtualize only at thousands of rows | `performance/defer-rendering-heavy-content` |
| 22 | Code-split every route and heavy library (`@xyflow/react`, `recharts`, markdown and highlighter) with `React.lazy` / `import()`; set Vite manual chunks for vendors | Less parse and execute time, faster LCP | Dynamic `import()` | Widely. Speculation rules are MPA-only and Chromium-only, so skip them in an SPA | `performance/performance`, `performance/improve-next-page-load-performance` |
| 23 | Break up any task over 50ms with `scheduler.yield()`; move work over 250ms (parsing, big filters) to a Worker | INP | Scheduler API, Web Workers | `scheduler.yield` Chrome 129, Firefox 142, no Safari; fall back to `setTimeout(0)` | `performance/break-up-long-tasks` |
| 24 | Measure INP, LCP and CLS in the field with `web-vitals` attribution plus Long Animation Frames | Fix the real slow interaction | Event Timing, LoAF | Event Timing Newly (Dec 2025); LoAF Chromium only | `performance/identify-inp-causes` |
| 25 | Batch DOM reads, then writes; no layout reads during render | Avoids forced synchronous layout | n/a | n/a | `performance/performance` |
| 26 | The LCP image is in the HTML with `fetchpriority="high"` and never lazy; every other image is lazy with dimensions and `srcset`/`sizes` | LCP and bandwidth contention | `fetchpriority`, `loading="lazy"` | `fetchpriority` Newly (Oct 2024) | `performance/optimize-script-priority`, `performance/performance` |
| 27 | Fonts: self-host and subset woff2; preload only the 1 or 2 critical files with `crossorigin`; no CSS `@import`; tune fallbacks with `font-size-adjust: from-font` | Fewer render blocks, no layout shift on swap | `font-size-adjust`, `font-display` | `font-size-adjust` Newly (Jul 2024) | `visual-design/visually-stable-font-fallbacks`, `performance/performance` |

**Accessibility**

| # | Rule | Why | Platform feature instead of a library or JS | Support caveat | Source (path) |
|---|---|---|---|---|---|
| 28 | Native elements before ARIA: no redundant roles, no positive `tabindex`, no key handlers on `<button>`, never `outline: none` without a replacement | Correct semantics for free | Native HTML | Widely | `accessibility/accessibility` |
| 29 | One polite live region per page for async status (toasts, "Saved"); errors linked with `aria-describedby` | Screen readers hear outcomes once | `aria-live` | Widely | `forms/validate-input-after-interaction`, `accessibility/accessibility` |
| 30 | When a new HTML attribute is missing from React types (`commandfor`, `interestfor`, `closedby`), spread it with a cast instead of dropping the feature | Keeps the platform feature | Attribute spread | n/a | MWG skill guidelines (`skills/modern-web-guidance/SKILL.md`) |

### B.3 Where the guidance conflicts with Radix and shadcn, and the stance for Raya

| Area | What Radix/shadcn does | What native covers today | Stance for Raya |
|---|---|---|---|
| Dialog, AlertDialog, Sheet | Portal, FocusScope, DismissableLayer (Esc, outside click, `onInteractOutside`), body scroll lock via `react-remove-scroll`, Presence for exit animation | `showModal()` gives focus containment, inert page, top layer, Esc, focus return. Gaps: `closedby` (no Safari), overscroll containment (no Safari), `overlay` exit animation (Chrome only). The guide explicitly bans the body scroll lock Radix applies | **Keep Radix for every overlay.** PLAN already chose Radix Dialog to replace the hand-rolled trap, and one consistent system beats mixing (rule 2). Accept the body lock; reserve the scrollbar gutter with `scrollbar-gutter: stable` to avoid layout shift. Revisit native `<dialog>` when `closedby` and overscroll containment reach Baseline |
| Popover, HoverCard | `@floating-ui` collision detection, sticky and hide-when-detached, managed focus | `popover` + anchor positioning covers top layer and flip fallbacks. Anchor positioning as a whole is not Baseline | Keep Radix |
| Tooltip | Delay groups (`delayDuration`, `skipDelayDuration`), positioning, ARIA wiring | `popover="hint"` + `interestfor`, Chrome only | Keep Radix (PLAN already sets 300/150ms delay groups) |
| DropdownMenu, ContextMenu, Tabs | Roving focus, typeahead, submenus, RTL | `focusgroup` Chrome only | Keep Radix |
| Select | Typeahead, custom items, portal | `appearance: base-select` (no Firefox; loses the iOS wheel) | Radix Select or `Combobox` for rich lists; shadcn `native-select` for plain short lists |
| Accordion, Collapsible | Arrow-key navigation, height animation | `<details name>`; no arrow keys; `interpolate-size` Chrome only | Radix where keyboard navigation between headers matters; `<details>` for static FAQ and help |
| Motion libraries | shadcn uses `tw-animate-css` plus `data-[state]` | `@starting-style`, view transitions | Already aligned: PLAN says "CSS only ... No Framer Motion" |
| Styling state | Radix exposes `data-state`, `data-side`, `data-disabled` | `:has()` | Style via `data-[state=open]:`, `has-[...]`, `group-has-*`; delete styling-only React state |
| Virtualization | shadcn data-table has none | `content-visibility` | Use `content-visibility` first (long threads, boards, record tables); add TanStack Virtual only past a few thousand rows |
| Composer autosize | assistant-ui pulls `react-textarea-autosize` | `field-sizing: content` | CSS first, small feature-detected fallback |

**Guideline conflicts between installed skills**, to settle once in Raya's AGENTS.md:

- Vercel "interactive elements need keyboard handlers" vs Chrome "no keyboard handlers on `<button>`". Chrome is right; the Vercel rule means custom widgets.
- Vercel "Title Case for headings/buttons" vs Raya sentence case. Raya wins.
- shadcn skill "use the `shimmer` utility" vs Raya P4 "no shimmer". Raya wins.
- RoleModel and asgard "disable submit until valid" vs Vercel and Chrome "keep submit enabled". Vercel and Chrome win.

### B.4 Top 10 rules by impact for Raya

1. **Rule 22**: code-split routes and heavy libraries; manual vendor chunks. Biggest bundle and LCP win in a Vite SPA that ships `@xyflow/react` and `recharts`.
2. **Rule 23**: yield inside long tasks, workers for heavy work. Main INP lever on boards, record tables and chat streaming.
3. **Rule 6**: `:has()` and `data-state` styling instead of styling-only React state.
4. **Rule 21**: `content-visibility` on long threads, boards and tables before virtualization.
5. **Rule 2** (one overlay system) with the B.3 stance: Radix everywhere, no native/portal mixing.
6. **Rule 7**: container queries so components work in the 360 side panel, sheets and the main column.
7. **Rules 17, 18, 20**: native constraints, `:user-invalid`, submit stays enabled.
8. **Rule 19**: `field-sizing: content` for the composer (56 to 200px).
9. **Rules 13 and 27**: CLS hygiene (dimensions, `dvh`, font fallback metrics).
10. **Rules 3 and 14**: CSS-only enter/exit and reduced-motion opt-in. Already PLAN policy; now with sources.

### B.5 Browser support policy to put in Raya's AGENTS.md

> Browser support: Baseline Widely available is free to use. Baseline Newly available is allowed when it degrades gracefully or is feature-detected. Any fallback must be 20 lines or fewer with no new dependency. Limited-availability features (anchor positioning, interest invokers, `focusgroup`, customizable select, `closedby`) are not used in product code yet.

### B.6 Pages read for Part B

- https://developer.chrome.com/docs/modern-web-guidance
- https://developer.chrome.com/docs/modern-web-guidance/guides
- https://developer.chrome.com/docs/modern-web-guidance/get-started
- https://developer.chrome.com/blog/top-10-things-ai-gets-wrong-in-web-dev
- https://developer.chrome.com/docs/llms.txt
- Guide paths under `https://developer.chrome.com/docs/modern-web-guidance/guides/`:
  - **css**: `css`, `css-layout`, `responsive-design`, `size-aware-styling`, `child-state-based-styling`, `style-parent-with-has`, `design-token-reactivity`, `selector-atrule-combinations`
  - **performance**: `performance`, `defer-rendering-heavy-content`, `identify-inp-causes`, `break-up-long-tasks`, `improve-next-page-load-performance`, `optimize-script-priority`, `faster-spa-view-transitions`
  - **ui-components**: `dialog`, `menu`, `accordion`, `tabs`
  - **ui-behaviors**: `declarative-dialog-popover-control`, `light-dismiss-a-dialog`, `prevent-page-scroll-under-modal-dialog`, `interest-triggered-tooltips`, `same-document-transitions`, `scoped-component-transitions`, `animate-to-from-top-layer`, `animate-element-entry-exit`, `scroll-entry-exit-effects`, `motion`
  - **ui-atoms**: `viewport-aware-dropdowns`, `position-aware-tooltips`, `component-specific-light-dark-theme`
  - **forms**: `forms`, `validate-input-after-interaction`, `form-fields-automatically-fit-contents`, `branded-select-styling`, `rich-media-picker`
  - **visual-design**: `dark-mode`, `color`, `typography`, `visually-stable-font-fallbacks`
  - **accessibility**: `accessibility`
- Baseline data: https://github.com/web-platform-dx/web-features (`features/*.yml`)
- Radix: https://www.radix-ui.com/primitives/docs/components/dialog and `/popover`; `radix-ui/primitives` package manifests (confirming `react-remove-scroll` and `@floating-ui/react-dom` are dependencies)

---

## Part C. Chat component base: AI Elements vs assistant-ui vs plain shadcn

### C.1 What changed in late 2026

The landscape moved under the earlier research. `chat/02-research.md` cites "Vercel AI Elements" as a reference; that library is now deprecated.

1. **shadcn now ships chat primitives in core.**
   - The components are `message-scroller`, `message`, `bubble`, `attachment`, `marker`, `trace` and `code-block`, plus the headless `@shadcn/react` package (MessageScroller hooks), `scroll-fade` and `shimmer` utilities, and a "Typeset" CSS file for rendered markdown.
   - `MessageScroller` covers streaming follow, user-turn anchoring and jump-to-latest. The official skill documents all of it in `rules/chat.md`.
2. **AI Elements became shadcn "patterns".**
   - https://ui.shadcn.com/docs/ai-elements: "There is no package to install. The code is yours."
   - It lists 21 patterns: Chain of Thought, Chat, Checkpoint, Confirmation, Context, File Tree, Inline Citation, Message, Model Selector, Plan, Prompt Input, Queue, Reasoning, Sources, Stack Trace, Subagent, Suggestion, Task, Terminal, Test Results, Tool.
   - They are compositions of the core components above, documented under `/docs/ai-elements/base/*`, each with a `.md` version for agents.
   - The old `vercel/ai-elements` library (Apache-2.0; elements.ai-sdk.dev) is deprecated. Artifact, canvas, sandbox and web-preview have no replacement and are "built from existing components".
3. **assistant-ui** (MIT, 13.6k stars, `@assistant-ui/react` 0.15.38) is now a full runtime plus primitives plus a styled elements registry, with its own agent skills (C.6).

### C.2 Facts per option

| | Plain shadcn chat components | shadcn AI Elements (patterns) | assistant-ui |
|---|---|---|---|
| What you get | Owned TSX: `MessageScroller`, `Message`, `Bubble`, `Attachment`, `Marker`, `Trace`, `CodeBlock`, plus core `InputGroup`, `Empty`, `HoverCard` | Copy-paste compositions of the left column wired to a data source: chat, reasoning, tool, confirmation, sources, inline citation, prompt input, suggestion, plan, queue, checkpoint | Runtime (thread state, send, cancel, edit, reload, branching, attachments, tool calls, approvals, queue, resume) + unstyled Radix-style primitives (`ThreadPrimitive`, `ComposerPrimitive`, `MessagePrimitive`, `ActionBarPrimitive`, `BranchPickerPrimitive`, `ThreadListPrimitive`, mentions and slash popovers) + styled elements via its own registry |
| State model | None. Bring your own | Patterns call `useChat` from `@ai-sdk/react` with `UIMessage` from `ai`. The Chat pattern imports `useChat`, `motion/react`, `lucide-react` and a local `Markdown` component | Its own `aui` client (`useAui`, `useAuiState`) over a runtime. `useExternalStoreRuntime` takes your messages + `onNew` / `onEdit` / `onReload` / `onCancel` / `setMessages` and enables UI features per handler |
| Mock without a model | Trivial (your store) | `@shadcn/helpers` 0.3.0 `createChat` scripts conversations through `useChat` with "no model, API route, network request, or API key". Peer `ai >=7 <8` | `useExternalStoreRuntime` on the local store, or `useLocalRuntime` with a fake `ChatModelAdapter` |
| Runtime deps | `cn` (shadcn's MIT clsx+tailwind-merge replacement), `@shadcn/react` 0.3.1 (peer `react >=19`), `radix-ui`; `code-block` adds `use-highlighted-code` | Left column + `ai`, `@ai-sdk/react`, `motion`, a markdown renderer. The legacy library also pulled `streamdown`, `shiki`, `use-stick-to-bottom`, `katex`, `@xyflow/react`, Rive, `tokenlens` | `@assistant-ui/react` depends on `@assistant-ui/core`, `@assistant-ui/store`, `@assistant-ui/tap`, `assistant-cloud`, `assistant-stream`, `radix-ui`, `react-textarea-autosize`, `safe-content-frame`, `zod`, `zustand`. Peer React 18 or 19. Markdown via `@assistant-ui/react-markdown` or `react-streamdown` |
| React / Next | React 19 required (`@shadcn/react`). No Next dependency | `"use client"` only; works in Vite | React 18 or 19; Vite plugin `@assistant-ui/vite` exists |
| Style availability | `message`, `bubble`, `marker`, `attachment`, `message-scroller` exist for `new-york-v4`. **`trace` and `code-block` return 404 for `new-york-v4`** and exist only for newer styles such as `radix-nova` (registry checked 7 Dec 2026) | Same as left | Elements served per style; non-`base-*` styles get the Radix flavour |
| Licence | MIT (shadcn) | MIT (shadcn); legacy Apache-2.0 | MIT |
| Agent skill / llms.txt | Official `shadcn` skill (`rules/chat.md`), INSTALL after hardening (A.8a). `ui.shadcn.com/llms.txt` exists but is stale: no AI Elements or chat entries | Covered by the same skill. Each pattern has a `.md` URL for agents | `assistant-ui/skills` (17 skills) plus `https://www.assistant-ui.com/llms.txt` |
| Maturity risk | New (Nov/Dec 2026), small surface, code is owned | Patterns only; nothing to break | Fast-moving 0.x. A dedicated `update` skill exists for codemods and breaking changes |

### C.3 Fit against Raya's constraints

Constraints from PLAN and `chat/02-research.md`:

- React 19.2 (Phase 0), Vite 5, Tailwind v4, shadcn `new-york` on Radix.
- `iconLibrary: none` with Raya's own `<Icon>`.
- Motion CSS only, "No Framer Motion"; P4 bans shimmer text.
- Local mock store, no AI SDK.
- Principles C1 to C14 for the chat turn.

| Need | Plain shadcn | AI Elements patterns | assistant-ui |
|---|---|---|---|
| C1 commit in one frame | Raya store does it | `useChat` does it | Runtime does it |
| C6 rAF-batched streaming | Raya store (one place) | Inside `useChat`, not controllable | Inside the runtime, or in the store via external store |
| C7 follow only near bottom, jump to latest | `MessageScroller autoScroll` + `MessageScrollerButton` (built in) | Same | `ThreadPrimitive.Viewport` + `.ScrollToBottom` (built in) |
| C8 no half-rendered markdown | Choose a renderer that handles incomplete markdown (`streamdown`, or buffer per block in the store) | Same | `react-streamdown` adapter available |
| Work mark and steps (direction A + B) | `Trace` + `TraceLine status="running|error|pending"` maps 1:1 to "a chain a person can check" | Reasoning, Task, Plan, Tool patterns on `Trace` | `ChainOfThoughtPrimitive`, `GroupedParts`; styled with your own components |
| C9 approval inside the stream | Own `Item` with Approve/Deny | Confirmation pattern: "a pending approval is a prompt, not a row", rendered outside `Trace` | `onRespondToToolApproval`, human-in-the-loop tools |
| C10 stop keeps work | Own | `useChat` `stop` | `onCancel` |
| Edit, regenerate, branches | Build if needed | `setMessages` (Checkpoint pattern) | First-class (`onEdit`, `onReload`, `BranchPicker`) |
| No motion library, no shimmer | Yes, after removing `shimmer` from attachment and thinking text | Must strip `motion/react` `MESSAGE_ANIMATIONS` and shimmer | Elements use `tw-shimmer`; primitives are unstyled, so fine |
| Own icons | Swap imports | Swap `lucide-react` | Swap `lucide-react` in elements |
| Extra state layer | None | AI SDK `UIMessage` state | `aui` store + zustand alongside Raya's store |

### C.4 Recommendation for Raya

**Build on plain shadcn chat components, use AI Elements patterns as copy references, and do not adopt the AI SDK or assistant-ui now.**

1. **Install the core chat components**:
   - `message-scroller`, `message`, `bubble`, `attachment` and `marker` from the `new-york-v4` registry.
   - `trace` and `code-block` from the `radix-nova` registry: same Radix base, different visual style. Restyle them to Raya tokens like every other `ui/` file.
   - Use `--dry-run` / `--diff` first.
   - React 19 is now a hard requirement for chat (`@shadcn/react` peer `>=19`), which PLAN already schedules for Phase 0.
2. **Keep one Raya chat store as the single source of truth.** Shape its message parts after the AI SDK `UIMessage` part vocabulary: `text`, `reasoning`, `tool-*` with input, output and approval states, `source-url`, `file`, `data-*`. Then:
   - AI Elements patterns copy over with a thin adapter in place of `useChat`.
   - A later move to the real AI SDK is an adapter swap. `@shadcn/helpers/ai-sdk` `createChat` can then replace the mock script.
   - A later move to assistant-ui is `useExternalStoreRuntime({ messages, convertMessage, onNew, onCancel })` over the same store, not a rewrite.
3. **Copy these AI Elements patterns as references, not dependencies**: Chat, Message, Prompt Input, Reasoning, Tool, Confirmation, Sources, Inline Citation, Suggestion, Plan or Task, Checkpoint. When copying:
   - Remove `motion/react`, `shimmer` and `lucide-react`.
   - Replace `useChat` with the Raya store hook.
4. **Revisit assistant-ui** only if Raya needs edit, regenerate and branching, multi-thread runtime semantics, resumable streams and human-in-the-loop tool resumption all at once, and the team prefers to adopt a runtime rather than own it. Its external store runtime is the right entry point then.
5. **Why not assistant-ui now**:
   - It adds a second state system (`aui` + zustand) next to Raya's store.
   - It brings about 10 runtime packages, including `assistant-cloud` and `safe-content-frame` that Raya does not use.
   - Its styled elements carry their own look, shimmer and lucide, which Raya would restyle anyway.
   - It is on a fast 0.x track with codemod-driven upgrades.
   - The pieces Raya needs most (scroll behaviour, trace rows, approvals) now exist in shadcn core with owned code.

### C.5 What this means for `docs/frontend-foundation/chat/`

Edits to fold into `chat/02-research.md` and the coming chat spec:

| Research item | Implementation mapping |
|---|---|
| Section 9 sources cite "Vercel AI Elements" | Replace with shadcn AI Elements (https://ui.shadcn.com/docs/ai-elements) and note the Vercel library was deprecated end of Nov 2026. The section 7 anti-pattern "AI Elements `Shimmer`" still applies: shadcn's `rules/styling.md` actively tells agents to use `shimmer`, so Raya's AGENTS.md must ban it explicitly |
| C7 auto-scroll and "Jump to latest" | `MessageScrollerProvider autoScroll`, `scrollAnchor` on the user's turn, `MessageScrollerButton` with the label "Jump to latest". Do not write a scroll hook. Check that its "yields the moment the user scrolls up" behaviour meets the 60px rule and adjust through `useMessageScroller` if not |
| Direction A work mark + direction B rail | Rail rows are `TraceLine`s in one `Trace` per run of parts. `status` running, error or pending drives the work mark. Done rows are still (C4, C5). Replace `TraceIcon`'s default spinner with the work mark. Never dim with opacity (also a shadcn rule) |
| C8 structure lands whole | Pick the markdown renderer now: `streamdown` (incomplete-markdown aware) or store-side block buffering, plus shadcn Typeset CSS. Lazy-load the renderer and highlighter (Part B rule 22) |
| C9 nothing approvable while incomplete; open question 4 | The Confirmation pattern renders a pending approval outside `Trace` as an `Item` with Approve/Deny. Combine with "Still writing" disabled reasons |
| C10 Stop keeps work | Store-level abort plus a `Marker` reading "Stopped" after the partial turn |
| C12 honest time | `TraceDescription` holds the elapsed clock (Geist Mono tabular numbers) |
| Composer 56 to 200px | `InputGroup` + `InputGroupTextarea` with `field-sizing: content` and `max-block-size: 200px` (Part B rule 19); attachments as `Attachment` chips with `state`, without shimmer |
| Code and tool output | `CodeBlock` (`size="sm"`, `wrap`, `max-h-64` inside trace rows); `variant="destructive"` for failed tools (C11) |
| Long threads | `content-visibility: auto` on settled turns (Part B rule 21) before any virtualization |
| Open question for the architect | Approve adding `trace` and `code-block` from the `radix-nova` style into a `new-york` project, or switch the project style. Approve React 19 as a chat blocker, not only a nice-to-have |

### C.6 assistant-ui skills: per-skill vetting

- **Repo**: https://github.com/assistant-ui/skills, SHA `5823f991af77df7b89d4540d1e35ce36775b5aba`, 30 stars, plugin version 0.0.3.
- **Size**: 112 files, 20,411 lines; each skill is a `SKILL.md` plus a `references/` folder.
- **Licence**: no LICENSE file in the repo; the README and `plugin.json` say MIT. The library repo `assistant-ui/assistant-ui` is MIT.
- **How it was reviewed**:
  - Every file was downloaded and scanned for `!` directives, `allowed-tools`, hooks, `curl`/`wget`, pipes to a shell, override and injection phrases, credential handling and outbound domains.
  - The router (`assistant-ui/SKILL.md`), `runtime/references/external-store.md`, and the heads of `primitives` and `elements` were read in full.
  - The rest was read at heading and instruction level.
- **Shared findings**:
  - **Clean**: no `!` directives, no `allowed-tools`, no hooks, no scripts loaded by any skill. `scripts/check-skills.mjs` is a maintainer-only validator that reads a local assistant-ui checkout.
  - **Network**: every skill opens with "Always consult assistant-ui.com/llms.txt for the latest API". This is an outbound fetch to the vendor's docs on most uses. It returns HTTP 200 and is benign, but it is a network dependency.
  - **Commands documented**: `npx assistant-ui@latest ...` appears 127 times in `elements`, 23 in `setup` and 10 in `update`. `add` wraps `npx shadcn@latest add` against the `r.assistant-ui.com` registry, which writes remote code into the project. Run with `--dry-run` style review only.
  - **One risky suggestion**: `setup/references/providers.md` proposes `npx @openai/codex login` plus the unofficial community package `openai-oauth-provider`, which "reads [~/.codex/auth.json] automatically" to bill a ChatGPT subscription. It carries the vendor's own "personal, local-machine use only" warning. Treat it as a credential-handling hazard and never follow it in Raya.

| Skill | SKILL.md lines (total with refs) | What it covers | Verdict now | If Raya adopts assistant-ui |
|---|---|---|---|---|
| `assistant-ui` (router) | 166 (402) | Layers, picking a runtime, packages | SKIP | INSTALL |
| `primitives` | 295 (1,998) | Thread, Composer, Message, ActionBar, BranchPicker, mentions | SKIP | INSTALL |
| `runtime` | 205 (2,223) | `useExternalStoreRuntime`, `useLocalRuntime`, adapters, state hooks | SKIP | INSTALL (most relevant: external store on Raya's store) |
| `markdown` | 128 (553) | MarkdownText, Shiki/Prism, KaTeX, Mermaid, streamdown | SKIP | INSTALL |
| `tools` | 259 (1,843) | Toolkits, tool UI, approvals, MCP, multi-agent | SKIP | INSTALL when real tools land |
| `thread-list` | 226 (793) | Multi-thread lists | SKIP | INSTALL if threads move to the runtime |
| `elements` | 141 (2,728) | Styled registry via `npx assistant-ui@latest add` | SKIP | SKIP (Raya owns styling) |
| `streaming` | 152 (942) | assistant-stream protocols, resumable streams | SKIP | Backend phase only |
| `setup` | 197 (2,297) | CLI scaffolding, every backend adapter | SKIP | SKIP (contains the Codex OAuth suggestion) |
| `generative-ui` | 177 (1,003) | Model-composed UI, Slack/Teams renderers | SKIP | Later, compare with Raya `src/genui` |
| `copilots` | 123 (1,030) | Instructions, context, visible components | SKIP | Later |
| `cloud` | 235 (991) | Assistant Cloud persistence and telemetry | SKIP | SKIP (vendor cloud) |
| `react-mcp` | 212 (654) | Browser MCP server management | SKIP | SKIP |
| `observability` | 93 (483) | Langfuse, LangSmith, Helicone | SKIP | Backend only |
| `react-native` | 228 (816) | Expo | SKIP | SKIP |
| `ink` | 181 (642) | Terminal chat | SKIP | SKIP |
| `update` | 215 (706) | Codemods and migrations | SKIP | INSTALL at first upgrade |

No assistant-ui skill was copied to `vetted-skills/`, because none is INSTALL today. The raw snapshot used for this review sits in the session scratchpad (`raw/assistant-ui-skills/`) and must be re-reviewed in full against a fresh SHA before any install.

### C.7 Sources for Part C

- https://ui.shadcn.com/docs/ai-elements
- https://ui.shadcn.com/docs/ai-elements/base/chat.md
- https://ui.shadcn.com/docs/helpers/ai-sdk
- https://ui.shadcn.com/llms.txt
- shadcn registry JSON for `message-scroller`, `message`, `bubble`, `marker`, `attachment`, `trace` and `code-block` under `https://ui.shadcn.com/r/styles/{new-york-v4,radix-nova}/<name>.json`
- npm registry metadata for `cn`, `@shadcn/react` and `@shadcn/helpers`
- https://github.com/shadcn-ui/ui @ `e4734c7`: `skills/shadcn/rules/chat.md`
- https://github.com/vercel/ai-elements @ `ca8be60`: `README.md`, `LICENSE`, `packages/elements/package.json`, `skills/ai-elements/SKILL.md`
- https://github.com/assistant-ui/assistant-ui @ `c6ea035`: `packages/react/package.json`
- https://github.com/assistant-ui/skills @ `5823f99`, all files
- https://www.assistant-ui.com/llms.txt (existence check)
- Raya: `docs/frontend-foundation/PLAN.md` (sections 1, 4.6, 7.E, 8, 9) and `docs/frontend-foundation/chat/02-research.md`
