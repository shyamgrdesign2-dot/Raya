# Skills, tools and references used (Codex: read and apply these)

All skill folders are copied into HANDOFF/skills/. Each has a SKILL.md entry point plus references. Before designing or critiquing, read the SKILL.md of the skills listed for that task and follow them like instructions.

| Skill (HANDOFF/skills/...) | What it was used for | When to use it |
|---|---|---|
| hims-ui-godbook | The designer's own revamp playbook (HMS V3): page anatomy, tables, filters, drawers, forms, interaction and accessibility, design judgement, parity | Every page, table, filter, drawer, form; read references/page-anatomy.md, tables.md, forms-and-drawers.md, interaction-accessibility.md, design-judgement.md |
| ui-ux-pro-max | 99 UX guidelines, styles, palettes, font pairing, charts | Any UI decision and review |
| design-taste-frontend-v1, design-taste-frontend | Anti-slop direction, audit-first redesigns | Every visual pass and critic |
| frontend-design | Distinctive, non-templated aesthetic direction | New screens and components |
| high-end-visual-design, minimalist-ui, redesign-existing-projects | Premium visual polish, restraint, redesign method | Polish and redesign passes |
| impeccable | Critique, audit, polish, animate, clarify, harden | Critic loops (scores Nielsen heuristics) |
| design-mentor | NN/g and Don Norman grounded review | UX reasoning, heuristics review |
| design-review | Designer's-eye QA of spacing, hierarchy, slow interactions | Visual QA |
| shadcn (official, hardened: no pre-approved commands) | shadcn CLI, theming, registries, composition rules | All component work; run `npx shadcn@<pinned> info --json` first |
| web-design-guidelines (Vercel guidelines, pinned) | Code-level UI review rules | Reviewing component code |
| hyperframes-animation | Atomic motion rules, easing, choreography | Motion and micro-interactions, loader |
| react-bits-pro | Animated component ideas | Motion inspiration only |

Other sources used:
- Reference design system (organization, theming API and gap components only, never named in Raya): /Users/shyamsundar/Documents/work-tp/tesseract-design-system/src (tokens, foundations stories, theme/createTheme.js, components/atoms, molecules, charts, design-system/qa-rubric.md).
- Doctor Agent card shell and chat input (card and composer structure): /Users/shyamsundar/Documents/work-tp/Pm-Doctor-Portal-copilot-only/src/components/dr-copilot (cards/CardShell.jsx, chat/ChatInput.jsx), /Users/shyamsundar/Documents/work-tp/Pm-Doctor-Portal-combined-demo/src/components/dr-agent (cards, chat/ChatInput.module.scss, voicerx/ShineBorder.module.scss for the masked gradient stroke).
- HMS sidebar (scalable nav): /Users/shyamsundar/Documents/gen-hims-v3-admission-ui/HIMS-Frontend/radt-frontend/src/layouts/Dashboard/.
- shadcn: https://ui.shadcn.com/docs/components, /blocks (sidebar-07, dashboard-01, login-02, signup-05), /docs/components/base/chart, /docs/typeset, /docs/cli, /docs/directory, /docs/skills; repo https://github.com/shadcn-ui/ui.
- Chrome modern web guidance: https://developer.chrome.com/docs/modern-web-guidance/guides (lean-code rules in audit/09 Part B).
- Loader references: 21st.dev glass-robot-loader, diamond, morphing-square; loading-ui morphing-infinity, text-dots, text-shimmer, wandering-eyes, comet-spinner (analysis in loader/01-references.md).
- Chat references: Claude, ChatGPT, Gemini, Codex, Perplexity, Linear, Notion AI, Intercom (chat/v2/01-reference.md, 08-reference-library.md, refs/index.html).
- Iconsax Pro: MCP at https://app.iconsax.io/api/mcp (the user must add their own key to Codex's MCP config; never write the key into files). Fallback npm `iconsax-reactjs`.
- shadcn MCP: `npx -y shadcn@4.24.1 mcp`.

Method used (replicate in Codex): specialist agents in parallel with strict file ownership, each writing a spec plus a live HTML specimen, self-verifying with headless Chrome screenshots in light and dark; then an independent critic per area judging against USER-RULES and references, fixing S1/S2 issues, looping until two clean passes; then a unify pass for consistency. Prompts: HANDOFF/workflow-scripts/*.js.
