# Raya Phase 2 registry staging

The working draft is /private/tmp/raya-phase2-registry. It is separate from the main repository and the G0 and G1 gates. This draft stages component source and dependency changes. It does not mount new routes or replace existing app pages.

## Registry sources

The installed shadcn 4.24.1 CLI ran with npm lifecycle scripts disabled. `info.before-add.json` records Vite, Tailwind v4, Radix, New York, TypeScript and the resolved aliases. The recovered handoff skill and its Radix, composition, icons and CLI guidance informed the source review.

Initialization first detected Vite and Tailwind v4 but did not recognize the layered split CSS imports. For the disposable init only, a temporary standard Tailwind import made detection succeed. Full dependency extraction stalled, so the exact pinned CLI finished with npm's package-lock-only mode. The staged app stylesheet was restored byte-for-byte. `init.log` and the saved before and after styles record that sequence.

- `calendar-popover.*` records view, dry-run, diff and apply for Button, Calendar, Popover and the utility.
- `new-york-primitives.*` records the same sequence for all other compatible New York components. The CLI inserted stock sidebar colors during apply. Their diff is in `index.after-new-york-primitives.css`. The Raya entry stylesheet remains unchanged.
- `radix-nova-local.*` records separate view, dry-run, diff and apply for Code block, Questionnaire and Trace. Only those official items and the highlighter support files were added. The `use-highlighted-code` dependency needed its exact official Radix Nova item URL. Existing New York Button and Collapsible met the other two dependencies, so the local metadata excluded those redundant re-adds. The successful dry-run showed five new files and no overwrite.
- `shell-blocks.*` records view, dry-run and diff for Sidebar 07, Dashboard 01, Login 02 and Signup 05. Their reviewed upstream sources are under `references/`. Sidebar 07 uses `collapsible="icon"` and is available to the shell owner.
- `coverage.json` records the status, detected primitive library, files and dependencies of the inspected official registry addresses. Source review found no Base UI imports in the staged files.

The 62 installed UI items cover 58 direct New York component names, the three Radix Nova additions, and Sonner for Toast. There are four documentation or composition entries. The current official Combobox imports Base UI in both styles, so the Raya Radix version should compose Popover and Command. Date picker composes Popover and Calendar. The data-table documentation composes the Table primitive with TanStack. The current official guide uses TanStack v9, while Raya's approved implementation targets the pinned v8 API. Typography is a documented presentation recipe. Typeset is copy-in CSS for prose, not an item in the style registry. [Data table](https://ui.shadcn.com/docs/components/radix/data-table) · [Date picker](https://ui.shadcn.com/docs/components/radix/date-picker) · [Typeset](https://ui.shadcn.com/docs/typeset)

## Prepared source

- `src/components/ui/` contains the staged primitives. Icons use the existing Raya semantic registry. Positions supplied through shadcn's inline icon prop are exposed as `data-icon-position` so `data-icon` can carry the ontology identity. Sonner reads the Raya theme provider.
- `src/lib/utils.ts` provides the Plan's local `clsx` and `twMerge` helper. Registry-only `cn`, `lucide-react` and `next-themes` are removed from the staged dependency proposal.
- Button retains upstream variant aliases and supports Raya solid, tonal, outline, ghost and link variants in six themes. Tag and alert roles use the semantic palette. Dialog and sheet have padded header, body and footer slots, scoped tokenized portals, and a boxed close. Card splits the header, body and footer with one divider token and no stock padding utility conflict. Spinner uses the approved spark and comet implementation.
- Import `src/components/ui/raya-primitives.css` and `src/components/ui/raya-loader.css` through the one app CSS entry after declaring layer order. Per-component CSS imports allow legacy resets to win if Vite orders the chunks ahead of the CSS entry. The proof catches this. Add the UI directory to Tailwind's explicit source list at integration.
- Exact new runtime packages in the staged lockfile: `@shadcn/react@0.3.1`, `date-fns@4.4.0`, `embla-carousel-react@8.6.0`, `input-otp@1.5.0`, `react-day-picker@9.14.0`, `react-resizable-panels@4.27.1` and `shiki@4.6.1`. The CLI proposed DayPicker 10.0.2 and Recharts 3.8.0. The draft restores the planned DayPicker 9.14.0 and Recharts 3.10.1.

## Verification

The isolated Vite fixture exercises action variants, status tags, card chrome, an alert, the loading mark, form controls, tooltip, dialog, sheet and Calendar popover. `tsc.log`, `proof-build.log` and `proof-browser.log` hold the machine results. Captures are under `shots/`. This is a representative review of the shared primitives. Route integration, the remaining composed recipes, and G2 are separate work.

The final browser run passed in light and dark at 1440 and 390px, with additional overflow checks at 1280 and 1024px. The proof measured the 2px focus ring and 2px offset, verified the tooltip arrow, opened the dialog, sheet and Calendar popover, and confirmed that Escape restores focus to each trigger. The Calendar keeps an 8px gutter when it shifts against the viewport. I inspected the recaptured desktop and mobile layouts in both themes after correcting the layer order.
