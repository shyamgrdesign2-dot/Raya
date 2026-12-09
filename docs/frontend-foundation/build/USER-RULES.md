# User rules for every component (binding)

Collected from the product designer's reviews on 7 Dec 2026. Every agent that designs, builds or critiques a component reads this first. Each rule applies app-wide, not only where the example was found. A component that breaks one of these fails its gate.

## 1. CTA hierarchy (one system, everywhere)

The Button follows the reference design system's model: 5 variants x 6 themes x 3 sizes, plus split button, loading and icon slots.

| Variant | Use | Example |
|---|---|---|
| solid | the one primary action of a view or footer | Save, Apply 3, Send |
| tonal | strong secondary that is still an action, or a primary inside a card where solid would shout | Review, Draft with Raya (AI theme) |
| outline | secondary | Export, Edit |
| ghost | tertiary in toolbars and rows | Cancel in a toolbar, row actions |
| link | inline or low-emphasis text action, underlined on hover or always for destructive-adjacent choices | Discard, Learn more |

Themes: primary (Raya green), neutral, error (destructive), success, warning, ai (AI gradient stroke or fill). Sizes sm 28, md 32, lg 40.

- Save-type primaries are solid with a solid (bold or bulk) icon and an optional kbd hint chip that sits inside the button with enough contrast.
- Discard is a link-style secondary (underlined), never a ghost that looks disabled.
- Max one solid per view region. Card footers: one solid or tonal primary plus at most one secondary.
- Every CTA must look clickable at rest in both themes (contrast 3:1 for the boundary or fill, 4.5:1 for the label).

## 2. Selected state

- Icons switch from linear to bulk when selected or active. Always.
- Selected cards and radio cards get a subtle tonal gradient background plus a 1.5px brand (or AI) stroke and a check indicator in the corner. Unselected stays quiet. The selected state must be obvious without relying on the stroke alone.
- Radio cards: title on 1 line, description up to 2 lines, icon in a soft tile, equal heights in a row, enough padding (12 to 16px). Never cramped.

## 3. Anything suggested by AI uses the AI color system

- Every AI suggestion (suggested value, suggested setting, suggestion chips, "Suggested 40", provenance tags, AI actions) carries the AI gradient: gradient stroke, gradient fill, or gradient text where contrast allows, with the AI mark icon.
- AI suggestions must look and behave clickable: a tonal gradient chip with hover, press and focus states, a clear apply affordance ("Use 40"), aligned with the control it refers to (left aligned with the control's start, or as a ghost marker on a slider track that is itself clickable), never floating text.
- After applying, the value shows the AI-applied marker until a person edits it.

## 4. Action rows in menus

"Create new", "Add company", "Invite", "Manage options" rows use the action color (blue family, `--action-fg`) with a leading icon, separated from options by a divider.

## 5. Avatars

Initials on a deterministic tint (8 curated tints, light and dark), user glyph only when no name exists, photos when available, agents keep their identity treatment. Sizes 16, 20, 24, 32, 40 and a stacked group. No generic patient or placeholder icons.

## 6. Stage and status colors

Open pipeline stages use one calm sequential scale (early to late). Won uses success, Lost a muted error, On hold neutral. Always paired with the label.

## 7. Date and range pickers

Follow the reference date range picker: single, range with 2 months and quick presets on the left, month mode, month and year drill-down, min and max, disabled days, en-IN formats. Keep cognitive load low: no natural-language input box, no parse line and no keyboard legend inside the popover by default (typing a date stays possible in the trigger field). Clear visual hierarchy: presets, then calendar, then a footer with the selected range and Apply for ranges. Selected days use the brand solid; in-range days a soft brand tint with rounded range ends.

## 8. No congestion, no overlap

Automated layout lint at 1440, 1280, 1024 and 390 on every specimen and page: no overlapping text or controls, no text overflow or clipping, no raw markup rendered as content, buttons and chips 1 line, choice-card titles 1 line and descriptions up to 2, minimum 8px between sibling controls and 12px between groups, rows in a settings card at least 56px tall with 16px vertical padding.

## 9. Message and media controls

Like and dislike fill to bulk or bold on click with a micro-interaction and are mutually exclusive. Copy morphs to a check with "Copied" then returns. Retry shows in-progress and done. Transport controls (record, pause, resume, play, stop) morph icons with defined timing.

## 10. General

- Visual aesthetics in every element, not only behavior. Nothing may look like default library output.
- Micro-interactions for every state change, with a reduced-motion alternative.
- Each component is checked for what else is missing, not only for what was flagged.
- shadcn/ui is the component base, customized for Raya. The reference design system is used for organization, use cases and the customization API, and its name never appears in Raya.

## 11. Dialog and drawer anatomy (modeled on the reference Drawer and ConfirmDialog)

Both are built on shadcn Dialog and Sheet (Radix) and share one chrome: HEADER, scrollable BODY, pinned FOOTER, each a distinct zone separated by hairline dividers that appear only when the body scrolls under them.

Dialog
- Sizes sm 400, md 480 (default), lg 640, xl 800; max height 85vh; body scrolls, header and footer stay pinned.
- Header: optional leading icon in a soft tile (bulk icon; tone by intent: neutral, warning, error, AI), title (16/600), optional one-line description (13, muted), close button top right (32px hit area, Esc).
- Body: any content, 20px side padding, 16px rhythm between groups.
- Footer: up to 3 CTAs, right aligned: tertiary (link or ghost) far left or before secondary, secondary (outline), primary (solid, or error solid for destructive). Primary is rightmost and the default focus for confirms; destructive confirms focus Cancel. Optional left slot for meta ("3 of 3 selected", a checkbox like "Don't ask again").
- Confirm dialog variant: icon tile, title as a question ("Discard changes?"), one line body, footer Keep editing (secondary) and Discard (error solid), plus Save draft where drafts apply.
- Mobile under 768: dialog becomes a bottom sheet with the footer pinned above the safe area.

Drawer (side sheet)
- Widths: peek 560, md 640, lg 800, full; right side by default.
- Header (56 to 64px): close (or back chevron when nested) on the left, a hairline divider, title and optional subtitle or record meta, and a right-aligned action slot for at most 2 quick actions (icon buttons or one tonal button) such as Open full page, overflow menu. Next and previous record arrows live here for peek sheets (J/K).
- Body: scrollable, 24px side padding, sections with 24px between them; sticky section tabs allowed for records.
- Footer: pinned band, only when the drawer edits or commits something: primary solid on the right (Save, Apply), secondary outline or link (Discard) to its left, meta on the left (unsaved indicator, totals). Read-only drawers have no footer; their actions live in the header action slot.
- CTA placement rule: commit actions (Save, Apply, Send) go in the footer; navigation and utility actions (open full page, copy link, more) go in the header. Never duplicate the same action in both.
- Unsaved changes: closing a dirty drawer triggers the confirm dialog above.
- Mobile under 768: full screen page with the header as a top bar and the footer pinned above the safe area.

## 12. Icon states by role (overrides any earlier icon rule where they differ)

- Informative icons (they label, they are not clicked: domain icons in card headers, notification leads, banner icons, empty-state icons, toast status icons, settings row icons) are BULK, sitting on a TONAL tile (soft tinted square, radius 8, 24 to 32px) in the hue of their meaning.
- Clickable icons (icon buttons, toolbar actions, row actions, close, overflow, nav arrows) are LINEAR. They switch to bulk only when that control is selected or active.
- Never mix both roles in one icon: if it is clickable, it is not on a tile.

## 13. Tags, badges and status chips

One tag style: a tonal fill plus a subtle outer stroke in the same hue (stroke about 1 step darker than the fill in light, 1 step lighter in dark), radius 6, 20 or 24px tall, 12/500 text, optional leading 6px dot or 12px bulk icon. Stage tags use the stage sequence tones. Neutral tags use the neutral tonal pair, never a white box with a grey border.

## 14. Inline banners

Tonal, not stroke-led: a soft tinted background in the intent hue (info, success, warning, error, AI), no heavy border (at most a hairline in the same hue), a bulk icon on a slightly stronger tile, title in 13/600, one line of body, actions as tonal or link buttons on the right, dismiss as a linear icon button. Shell-level banners span the content width with the same treatment.

## 15. Notification and feed rows

Redesign for calm scanning: leading informative tile (bulk icon or avatar with a small state badge), title line with the actor in 600 weight and the rest in 400, a second line in muted meta (source and time together, e.g. "Forecast Analyst · 2m"), unread shown with a 6px dot plus a stronger title weight and a very soft tinted row background, read rows plain. Actions appear on hover or focus only, as linear icon buttons plus at most one tonal action, and never push or overlap the text. Rows 64 to 72px, grouped by day with quiet sticky group headers ("Today", "Yesterday"). Keyboard J/K, E, Enter, Backspace as before.

## 16. Headers (page, sheet, drawer, card, sidebar sections)

Hierarchy first, few controls:
- Line 1: title (and at most one status tag). Line 2 (optional): quiet meta such as owner, amount, updated time.
- At most 3 visible controls on the right. Group related controls into one compound control (e.g. record position "3 of 5" with up and down arrows as one segmented stepper). Everything else goes into the overflow menu. Close is always last and visually separated.
- Sidebar section headers: small, quiet labels (12/600, muted, sentence case) with at most one action that appears on hover (add or collapse). No counts or buttons crowding the label.
- Keep 16px or more between the title block and the control group; never let controls touch the title.

## 17. Anti-sloppy self-audit (run on every component before handing off)

Reject and fix if any are true: default library look; white boxes with grey borders used as tags or chips; linear icons used decoratively; more than 3 controls crowding a header; actions always visible on every row; borders doing the work a tonal fill should do; mismatched radii or heights in one row; text and icon misaligned by a pixel; inconsistent icon sizes in a group; hover states missing; gradient or color used without meaning; anything that looks generated rather than designed.

## 18. Focus rings and outlines never break the layout

- Focus-visible is one ring everywhere: 2px ring in --ring with a 2px offset, following the element's own radius (outline with outline-offset, or a box-shadow ring), never an inset ring that reads as a border and never a ring that collides with the container.
- Any container that holds focusable children (cards, banners, rows, toasts, chips groups) keeps at least 4px of inner padding around them so a focused child's ring never touches, clips into or overlaps the container edge. Banners with an action: the action sits inside the banner's padding with its own radius one step smaller than the banner's.
- Row focus (J/K cursor) is a soft tinted row background plus a 2px leading accent bar or a ring that sits fully inside the row with matched radius. It never draws over neighbouring rows or the list border.
- Overflow hidden on a container must never clip a focus ring; test every focusable element with keyboard in light and dark.

## 19. Dismiss and close controls are always visible

- Floating dismiss buttons (toast close, chip remove on dark surfaces, popover close) use a frosted "liquid glass" disc: 20 to 24px, translucent surface with backdrop blur, a hairline light border, soft shadow, and an icon with at least 3:1 contrast against whatever sits behind it in both themes. Hover brightens the disc, press scales to 0.94.
- Inline close icons use the clickable-icon style (linear, 16px, in a 28px hit area with a hover tint). Never a dark disc on a dark surface or a light disc on a light surface.

## 20. Row and card actions are tonal and color-coded by intent

- Row and card quick actions are small tonal buttons or tonal icon buttons whose tone matches the action's intent: open or review in the primary or action tone, mark done or approve in the success tone (a plain tick glyph, never a tick inside a circle), dismiss or remove in the neutral tone, destructive in the error tone, AI actions in the AI gradient tone.
- Glyphs inside these buttons are plain (tick, close, arrow), not wrapped in their own circles; the tonal button itself is the container.
- Hit area at least 28px, visual 24 to 28px, 4px apart, tooltips with keyboard hints.

## 21. Tooltips have a pointer arrow

Every tooltip (and hover card where it is anchored to a small trigger) has a solid arrow pointing at its trigger, like the reference design system's tooltip: same fill as the tooltip body, 10 to 12px wide and 5 to 6px tall, centered on the trigger and shifted toward it when the tooltip is collision-shifted (Radix TooltipArrow handles placement). 8px gap between arrow tip and trigger. Inverse surface in light mode, raised surface with a hairline in dark mode; text 12/500, max width 240 with wrapping at 2 lines, kbd chips inside in Geist Mono. Truncation tooltips appear only when the text is actually cut.

## 22. Dialog chrome (refines §11)

- Header is its own zone with its own bottom divider (hairline --border), always: optional informative icon, title, optional one-line description, close.
- Body sits on the surface color. Footer is the SAME plain surface color (no tinted or grey footer band) with only a subtle top divider.
- Close is the solid boxed cross: Iconsax "close-square" in the bold variant, 20 to 24px, foreground color (near-black in light, near-white in dark), muted at rest and full strength on hover, 32px hit area. Same close in dialogs, confirm dialogs, drawers and sheets.
- Confirm dialogs get the full chrome too: header with the icon, title and close; body with the one-line consequence; footer with the CTAs. Not a bare stack.
- CTAs in the footer are vertically centered, same height (md 32 or lg 40), labels fully visible (no clipping, no low-contrast text on fills), spinner swaps inside a width-locked button.

## 23. Informative icon tiles never have a stroke

Informative icons are either a bare bulk icon or a bulk icon on a tonal tile with NO border (supersedes any stroked tile). Applies to dialog icons, card header icons, banner icons, empty states, settings rows.

## 24. Overflow and header icon controls

- Use solid vertical three dots for overflow controls everywhere. Keep the same glyph in cards, menus and the app shell.
- Header controls other than close sit in tonal icon buttons (soft neutral fill at rest, stronger on hover), grouped tightly. Ask whether each one is needed; prefer overflow for secondary actions. Close stays the boxed cross and is visually separated from the group.

## 25. Sheets and drawers (refines §11 and §16)

- No outer stroke on the sheet or its inner sections; separation comes from elevation (shadow on the attached edge) and surface tone, and inner groups use spacing and tonal surfaces, not boxes with borders.
- Header: line 1 title plus at most one tonal status tag; line 2 quiet meta. Right side: the position stepper ("3 of 5" with up and down as one compound tonal control), then at most one or two tonal icon buttons (open full page, more), then the boxed cross.
- Commit CTAs live in the footer; quick actions in the header are tonal.

## 26. Selected and focused states never draw an end-to-end colored outline

A selected row, card or banner action never gets a full-width green stroke. Selection is a tonal fill (plus a leading accent bar or a corner check for cards). Focus is the standard ring from §18 hugging the element, not the container. Applies to every list, menu, card, banner and table.

## 27. Shell banners (sandbox, paused writes, view-as, offline)

Full-width tonal band under the top bar, 40px tall, with a bulk icon, one short sentence, one primary action as a tonal button ("Exit sandbox", "Resume writes", "Stop viewing as") and a secondary as a link ("Learn more"), plus a dismiss when allowed. Color by intent (info, warning, AI). Overflow actions in a "+2" chip only if truly needed; avoid stacking more than one shell banner (combine into one with a count).

## 28. Neutrals and backgrounds come from the reference system (supersedes the warm khadi neutrals)

Cool slate neutrals: 0 #FFFFFF, 50 #FAFAFB, 100 #F1F1F5, 200 #E2E2EA, 300 #D0D5DD, 400 #A2A2A8, 500 #717179, 600 #545460, 700 #454551, 800 #2C2C35, 900 #171725. Page canvas slate-50, alt and tonal neutral backgrounds slate-100, surfaces white, hover slate-50, active slate-100, text heading/body/secondary/meta slate-900/700/600/500, borders slate-100/200/300, tonal neutral chips and icon tiles slate-100. Dark mode uses the cool blue-grey counterpart (final values in color/palette.css). No beige, pink or warm-tinted page backgrounds anywhere.

## 29. Fonts never fall back to serif

Stacks: "Manrope, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif" and "'Geist Mono', ui-monospace, 'SF Mono', Menlo, monospace". Fonts are self-hosted (public/fonts from @fontsource-variable) so previews without network still render correctly. Specimens and prototypes load fonts locally, not from Google Fonts.

## 30. Scenes and specimens must actually render

Any demo scene that shows empty cards, empty panels or missing rows is a blocking defect. QA checks every scene for empty containers before handoff.

## 31. Component source order: shadcn first, the reference system for gaps

1. If shadcn/ui has the component, use it (added via the CLI into src/components/ui) and customize it for Raya.
2. If shadcn has no equivalent, port the component from the user's reference design system (/Users/shyamsundar/Documents/work-tp/tesseract-design-system/src/components), rewritten in TypeScript on Raya tokens and Radix where relevant, renamed with no trace of the reference name.
3. Only if neither has it, build it new.

Mapping (verify against the current shadcn registry at build time):
| Need | Source |
|---|---|
| Button, ButtonGroup, Badge, Avatar, Checkbox, RadioGroup, Switch, Toggle, ToggleGroup, Slider, Progress, Skeleton, Spinner, Separator, Input, InputGroup, InputOTP, Textarea, Select, Combobox, Field, Label, Kbd, Calendar, Popover, HoverCard, Tooltip, Dialog, AlertDialog, Sheet, Drawer (vaul), DropdownMenu, ContextMenu, Command, Tabs, Accordion, Collapsible, Breadcrumb, Pagination, Table, Card, Item, Empty, Sidebar, ScrollArea, Resizable, Sonner, Chart (Bar, Line, Area, Pie/Donut, Radar), chat components | shadcn |
| SegmentedControl (animated sliding indicator, icon + label segments) | port from reference |
| Chip (selectable, removable, filter chip) | port from reference |
| DateRangePicker (presets, 2 months, month mode, drill-down) | port from reference, on shadcn Calendar |
| Filter (multi-level filter bar) | port from reference, composed with shadcn Popover and Command |
| SectionCard / card shell with header, body, footer | port from reference (and the Doctor Agent CardShell) |
| ConfirmDialog anatomy (icon tile, 3 CTA slots) | reference anatomy on shadcn AlertDialog |
| Page Header, SecondarySidebar | port from reference |
| StatCard, GaugeChart, Sparkline | port from reference, on shadcn Chart where possible |
| Tooltip arrow, Toast styling | shadcn components styled to the reference look |
| Medical icons, clinical table, Rx pad, decorative AnimatedGrid and LightRays | out of scope |

## 32. shadcn coverage, verified 7 Dec 2026 (refines §31)

Source: https://ui.shadcn.com/docs/components (66 components) plus its AI Elements section (23 items), code at https://github.com/shadcn-ui/ui (registry under apps/v4). Pull components with the shadcn CLI from the registry; read the GitHub source when customizing.

Use from shadcn (all 66): Accordion, Alert, Alert Dialog, Aspect Ratio, Attachment, Avatar, Badge, Breadcrumb, Bubble, Button, Button Group, Calendar, Card, Carousel, Chart, Checkbox, Code Block, Collapsible, Combobox, Command, Context Menu, Data Table, Date Picker, Dialog, Direction, Drawer, Dropdown Menu, Empty, Field, Hover Card, Input, Input Group, Input OTP, Item, Kbd, Label, Marker, Menubar, Message, Message Scroller, Native Select, Navigation Menu, Pagination, Popover, Progress, Questionnaire, Radio Group, Resizable, Scroll Area, Select, Separator, Sheet, Sidebar, Skeleton, Slider, Spinner, Switch, Table, Tabs, Textarea, Toast, Toggle, Toggle Group, Tooltip, Trace, Typography. Chat also uses AI Elements patterns (Prompt Input, Reasoning, Tool, Sources and the rest) as copy-in references per audit 09 Part C.

Not in shadcn, so port from the reference system (renamed) or build: Segmented control, Chip and tags input, Date range picker with presets and month mode (on shadcn Calendar), Filter bar (multi-level), Stat card, Gauge, Sparkline, Stepper, Timeline, Multi-select, Number and currency input, Avatar group, Banner (shell and inline, on shadcn Alert), Notification and inbox rows (on shadcn Item), Kanban board (dnd-kit), Section card / card shell.

Primitive base: keep Radix (style new-york, radix-ui package) as planned; shadcn also ships Base UI variants (docs paths under /base/). Do not mix the two in one project.

## 33. shadcn resources to use (verified 7 Dec 2026)

- Shell: Blocks sidebar-07 (collapsible="icon" rail) as the base of the Raya sidebar; dashboard-01 as the base of Home's dashboard layout (section cards, interactive chart, data table); login-02 / signup-05 for auth screens. Restyle all of them with Raya tokens and rules.
- Charts: the shadcn Chart component (Recharts v3, ChartContainer, ChartTooltip, ChartLegend, chartConfig with light/dark theme values, accessibilityLayer on, min-h on every container). Chart colors come from --chart-1..8 in palette.css. Sparkline and gauge are built on it (Line/Area stripped, RadialBar). AI chat cards use the same chart stack.
- Typeset: use shadcn typeset only for prose (AI chat replies, notes, docs) with --typeset-font-body = Manrope and --typeset-font-mono = Geist Mono. UI chrome keeps the Tailwind @theme type roles.
- CLI: always `shadcn view`, `add --dry-run` and `add --diff` before adding into customized code; never `--overwrite` an edited component; lock base library (radix) and record it via `shadcn info --json`.
- Registries: for gaps, search the shadcn directory first (for example @dsikeres1 date range picker, @drift-ui or @data-table-filters filter builder, @dashboardcn KPI cards, @creance timeline, @better-upload uploads), review the source, then adopt or fall back to the reference system port per §31.
- Theme presets: Raya's tokens can be expressed as a shadcn preset (`shadcn apply <code> --only theme,font`) once the palette is final; the source of truth stays src/tokens.

## 34. The "working" mark is a magic comet, never bars

No voice-wave or equalizer bars as a working or loading indicator anywhere (tags, chips, buttons, rows, turns). Raya's working state is an animated magic mark: the Raya spark with a small comet that orbits it (a bright head with a short fading tail in the AI gradient), one orbit about 1.4s, ease-in-out; at 12 to 16px inside tags and chips it reduces to the spark with a single sweeping glint. Done state: the comet lands into the spark and the spark settles with a tiny scale pulse (0.96 to 1). Reduced motion: the spark gently pulses opacity. Bars are allowed only for real audio levels in the voice recorder.

## 35. Signature card stroke: faded side middles

Section and collection cards that carry an outer stroke (AI gradient stroke, state strokes, neutral strokes) use Raya's signature treatment: the stroke is full along the top and bottom edges and around the corners, and fades out toward the vertical middle of the left and right edges. Implementation: the stroke is a ::before layer with padding = stroke width, the gradient or color as background, masked with the border mask (`linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)` with `mask-composite: exclude`), intersected with a vertical fade mask (`linear-gradient(to bottom, #000 0%, #000 22%, transparent 50%, #000 78%, #000 100%)`). Stroke width 1px (1.5px for selected or AI). Inner content never relies on the stroke for separation.

## 36. Dark mode surfaces are pure neutral black, shadcn style (supersedes any tinted dark surface)

Dark backgrounds, cards, popovers, sidebar, hover and borders are ACHROMATIC (chroma 0), never brown, warm, blue or purple tinted. Base them on shadcn's neutral dark scale: background oklch(0.145 0 0) about #0A0A0A, card and popover oklch(0.205 0 0) about #171717, raised/hover oklch(0.269 0 0) about #262626, sidebar #0F0F0F or the card tone, border white at 10% alpha, input white at 15%, foreground oklch(0.985 0 0) #FAFAFA, muted foreground oklch(0.708 0 0) #A1A1A1. Color only lives in accents (green, AI gradient, semantics), never in the surfaces. Re-verify every text and accent pair on these surfaces.

## 37. Card footers and CTA sizing

- Footer meta (state, time, count) leads with a small bulk icon on a tonal tile or a tonal icon (e.g. step progress, "Since 10:42", "From 8 sources"), never a bare linear glyph.
- Every actionable control in a card footer is a real button: tonal fill with a leading icon (Pause, Resume, Connect, Review 3, Use draft), with hover, press, focus and the in-place state morph (Connect, Connecting, Connected). Never a bare icon plus text that reads as a label.
- Buttons HUG their content (width = padding + icon + label). Never stretch or sit in an oversized hit box; the footer's empty space stays on the left between meta and actions. When a card has one action, it hugs at the right edge; two actions sit together with 8px gap.
- Choose the CTA type by role (§1): the card's main action tonal (theme by intent: primary, AI, warning), secondary outline or ghost, destructive in error tone, pause/resume neutral tonal with bulk pause/play glyphs.
- Premium card checklist: consistent 16px padding, header and footer on the same baseline grid, footer separated by a hairline only if the body is long, signature faded stroke (§35), avatar or tile sizes consistent across a row of cards, no orphan empty space larger than 40% of the footer.

## 38. Refinements after the foundations review (supersede earlier values where they differ)

- Stroke weight: Raya never uses bold outer strokes. Card, AI and selected strokes are 0.5px to 1px (0.5px on 2x screens via a hairline technique, 1px otherwise), never 1.5px.
- Signature fade (§35): much stronger. The left and right edges fade to fully transparent across their middle 60% (mask stops about #000 0%, #000 12%, transparent 30%, transparent 70%, #000 88%, #000 100%), so the stroke reads as top and bottom arcs that wrap the corners.
- Informative icons (§12): use the SOLID (Iconsax bold) variant on the tonal tile instead of bulk. Linear stays for clickable icons. Selected and active states also switch to solid.
- AI gradient: keep the berry family but add a cool contrasting stop so it reads premium and magical rather than pink, e.g. berry to violet to a luminous indigo-blue (OKLCH interpolation), tuned separately for light and dark, with contrast verified. AI strokes are 0.5 to 1px; an optional very slow animated sheen (conic rotation about 6s, paused when reduced motion is on, only on the focused Ask composer or an actively working AI card) is the only motion allowed on strokes.
- Quick action icon buttons (open, approve tick, dismiss cross, and similar): tonal or solid backgrounds with NO outer stroke.
- Button icons: md buttons use 18px icons (lg 20, sm 16) so the icon holds its weight next to the label; inline kbd chips in buttons are smaller and quieter (height 16, 11px Geist Mono, tonal fill at low contrast) so they never outweigh the icon.
- Keep looking for page-structure improvements on every page: section rhythm, a sticky in-page nav where pages are long, clear section intros of one line, and grouping related specimens.

## 39. System-owned card slots

- Cards with generated content have one fixed header and footer owned by the system. The body uses the approved block kit. The card system chooses action permissions, placement, and status.
- Header: title and at most one status on the first line, plus one quiet metadata line. Separate metadata with a slash or a thin rule. The metadata stays subtle as room shrinks. Provenance belongs once in the footer metadata, with any relevant source count.
- Informative card header tiles are 32 to 36px with 18 to 20px solid glyphs. Use the vertical solid three-dot overflow on all surfaces. This supersedes the horizontal overflow direction in §24.
- Use a faint neutral wash on neutral cards and a faint AI gradient wash on AI-authored cards. Keep the 0.5 to 1px signature stroke. Give the body a compact rhythm and separate the footer with a hairline or extra top padding.
- Proposed field changes use a table with include, field, current, proposed, and source columns. Keep old and new values horizontally aligned on one line. For small screens, use compact date formatting and accessible compact source controls. Use simple table rules and analytical lines. Record summaries lead with key numbers, followed by grouped risk flags and a compact timeline.
- Place contextual follow-up suggestions immediately below the card, outside its body and footer.

## 40. Footer actions and suggestion pills

- Commit CTAs can be text-only. Use a trailing chevron or arrow for navigation actions such as Open record. Use the error tone for rejection actions. Show an icon where it clarifies the action.
- Prompt and follow-up suggestions use a fully rounded pill and a subtle AI gradient hairline. Their hover, press and focus states follow §3 and §18.

## 41. Composer mode and recording

- Give the active Agent composer a 1px AI gradient stroke and soft outer glow on a plain interior surface. The teammate selector uses a tonal fill without an outer stroke.
- Keep model, scope and attachment controls grouped separately from send and voice. While the microphone is recording or paused, the recording controls own the composer footer. Hide or disable the regular controls until the user finishes or cancels.
- A chat welcome state gives the person a meaningful starting point with the current context, distinct prompt pills and relevant recent threads where they exist.

## 42. Card shell v2

- Every card uses the same shell, plain card surface and 1px signature stroke. When tone adds meaning, let a faint radial tint leak from one spot along the top edge. Use up to 6% of the intent color at its strongest point. Fade it fully before the body and preserve the contrast of the icon tile and status tag. This supersedes the card-wide wash in §39.
- Keep the tone of an informative tile or status tag distinct from its surrounding surface. Use a solid, semantically matched icon on the informative tile and a linear icon on an ordinary control. Overflow uses the vertical solid three-dot glyph everywhere.
- Header and footer dividers use the same hairline and color. The footer has its own padding, metadata on the left, and one primary plus at most one secondary action on the right. Use equal-height, content-width controls with an 8px action gap. On narrow cards, metadata can stack above the right-aligned controls.
- Numbers, durations and shortcut hints inside a button use a small nested tonal tag. Preserve the complete button name for assistive technology.
- Undo uses the linear undo or rotate-left glyph and a nested countdown tag when it expires. Open record uses an outline or neutral tonal secondary button with a trailing arrow. Its placement and tone stay consistent across card families.

## 43. Header and meta logic

Use this hierarchy for record headers, cards, action cards, galleries, sheets and titled rows. Keep the title and at most one true status tag in the title group. Move owner, source and update information to a plain, muted subtext line. Separate those facts with thin vertical rules. At narrow widths, keep the status beside its title and give the heading group room before the controls.

| Value | Treatment |
|---|---|
| Record, card or action name | Title |
| Stage, state or other categorical status | Tonal status tag immediately after the title |
| Owner, source or secondary fact | Plain subtext below the title |
| Count or duration attached to a button | Nested tonal tag inside the action |
| Timestamp | Plain subtext or quiet trailing metadata |

## 44. Composer toolbar and focus

- Use one 32px toolbar row. Group attach, mode, and teammate on the left. Group microphone and send on the right. Use 8px within groups and 12px between groups. Controls use tonal fills. Integrate the microphone options into a split control.
- Mode is icon-first. The selected segment shows its icon and label. The other segment shows its icon with a tooltip and an accessible name. Use Raya's spark for Agent and a question bubble for Ask only.
- The teammate control opens a keyboard-navigable menu with face, name, and role. Show the quiet 12px mode helper while changing or hovering the mode. Scope uses the §13 tonal tag and exposes remove on hover and keyboard focus.
- The composer shell owns focus through `:focus-within`. Clicking inert padding focuses the textarea. Native editor and toolbar interactions keep their intended focus. Use a neutral hairline at rest and a 1px focus or AI tone with a soft glow when focused. Keep the editor surface plain and its own outline invisible.
- Verify idle, typing, focused, recording, sending and working. Recording owns the footer while active. During agent work, Send changes to Stop and the typing area stays available for queuing.

## 45. Inline citations

- Cite a source within prose using its number. The marker is 16 to 18px tall with fully rounded, borderless tonal fill, 11px Geist Mono and baseline alignment. Source type can use a subtle tint. The accessible name includes the number and source name.
- Hover or keyboard focus shows an anchored card with the source name, type icon, quote and date. Activation opens the source. Research and generated items keep source details available in both themes.
- A sources list at the end of the turn maps each number to its source. Repeated references to the same source use the same number within the turn.

## 46. Workspace frame and section tabs

- Use one sticky top bar across the workspace, above both the sidebar and the content. Keep the Raya mark, workspace search and profile controls in stable positions. The sidebar contains navigation and begins below the top bar.
- Give each page one content heading. Place local breadcrumbs, record navigation, metadata and page actions with the content they belong to. Keep global chrome free of route titles and omit hero banners from application pages.
- Where a page has sibling sections, use a full-width, text-first tab toolbar with one divider and a 1px underline on the active section. Keep the active tab visible when the row scrolls or uses an overflow menu. Use segmented controls for changes to the same view, such as Table and Board.
- Preserve keyboard navigation and visible focus in the header, sidebar and tab toolbar. At narrow widths, collapse navigation through its existing sidebar control and keep page tabs and actions within the content width.

## 47. Sidebar control and collapsed rail

- Put the expand or collapse button first in the sidebar. Keep the workspace top bar for the Raya mark and global tools.
- Align icons and labels on one vertical center in expanded rows. Center the icon above its label in collapsed rows. Use a compact tonal icon tile at both widths and the primary accent for the current route. Use the primary palette for the selected row and keep section dividers and meaningful counts. Give truncated items a hover and focus label. Preserve a visible expand control and keyboard focus during the change.
- On phones, open the navigation drawer from a Menu control below the workspace bar. Place Close navigation first in the drawer and restore focus to Menu when closing it.

## 48. Workspace surfaces and overflow

- Use the neutral page background token for the workspace canvas in both themes. Use white for the light-mode global top bar and sidebar. A table toolbar can share the canvas or the table surface. Reserve color for selected, semantic and AI states.
- Group the title, local metadata and its actions on a compact row. Align the next section or view-control row to the same content gutter. Use the underline for sections and a compact selected surface for view switches. Status and AI colors retain their semantic uses.
- An overflow trigger shows the vertical three-dot glyph in a compact button with a transparent background. Keep the focus outline, accessible name and a deliberately placed menu.

## 49. Workspace utilities and split actions

- Keep the Raya mark on the left. Search comes first in the right-side control group, followed by Ask Raya. Use a subtle gradient at the top of the workspace bar and the approved gradient on Ask Raya, with a gently animated spark that respects reduced motion. Notifications, Connectors and Settings use neutral tonal fills.
- Use the solid primary button for the main creation action. When it has alternatives, use one joined group with a primary segment for the default action and a chevron segment for the dropdown. Separate them with a 1px divider and give each segment its own accessible name.
- Keep saved views in a dedicated row. Put record search, filters and the view switch in the tools row below. Group display options in one control and let the compact toolbar adapt before controls spill into an isolated row. Follow the local table pattern for headers, cells, selected rows and focus.
- In record and page overflow menus, use neutral labels, bulk icons and dividers between distinct groups of actions.
- Use column headings to sort and a named Customize control for display choices. Keep Table and Board as record layouts and expose the Intake form as a separate action. Open new-record forms in a side sheet to retain the list context.
- On saved-view tabs, pair the label with a linear icon at rest and a bulk icon when selected. Use the approved gradient for AI suggestions and AI-specific actions.

## 50. Workspace drawers and content hierarchy

- Open Connectors and Settings from the top bar in right-side drawers. Keep the current workspace page available, use the existing forms and connections, protect unsaved work, and return focus to the opening control.
- Give AI chat a tonal identity at the heading, keep its conversation surface neutral, and make the composer and contextual actions easy to find. Preserve the same thread when expanding to the full page.
- Use consistent content gutters and one first-level heading. Keep the Home greeting and composer together and let the work grid respond to its available width, including when chat is open. Keep a list's toolbar beside its table or board.

## 51. Record table framing and review notices

- Give the table one continuous rounded outer stroke and calm row surfaces. Lead with selection. Align text and its headings to the left and numeric values and their headings to the right. Keep numeric values readable without truncation.
- Keep the record count and computed summary available while the rows scroll. The summary describes the current filtered results. Keep record creation available in the header and at the end of applicable tables.
- Show actionable discovery notices with a quiet tonal surface, a bulk informative icon, a visible Review action and a compact Close. Dismissing the notice preserves the review queue and its entry in page actions.

## 52. Agent characters and appearance

- Treat each agent as one consistent character across its roster card, teammate picker, conversation and work state. Use the same solid rounded hexagon for every agent. Distinguish agents by color, expression and equipment. Stretch and Settle deform that shared silhouette briefly. Keep the two eyes readable at compact sizes.
- Use solid character silhouettes without outer strokes. Give the fill a subtle directional tone for depth and use restrained details and 2D motion. Keep surrounding workspace surfaces neutral and preserve the existing AI treatment on the Ask Raya button.
- Keep motion states independent of appearance. The studio previews all 25 named eyes and face expressions and supports separate hex colors for the body, eyes and accessories. Use a still pose when reduced motion is enabled and allow people to pause studio playback. Keep worn accessories aligned during motion. Comet uses short, angular tonal facets that trail the character. Keep the tail consistent with the solid shape language. Show the agent's real work status in words where it affects a decision. Character motion does not replace focused or pending status text.
- Layer eyes and antennas, headwear, eyewear, audio and face accessories, neckwear, and small pins. One slot can change without resetting other slots. Save the active appearance for the current agent and let named looks be reused.
- Keep access to the contextual Ask Raya panel in the workspace header. Preserve the current record and thread, and return keyboard focus when the panel closes. A full-page conversation keeps its own composer.

## 53. Premium surfaces, Home and the composer (8 Dec 2026 review)

- Every card is premium in light and dark: a frosted fill (`--surface-glass` / `--surface-glass-strong` with `--surface-blur`), a 1px inner highlight (`--surface-edge`) and a long, soft, negative-spread drop (`--shadow-premium`, `--shadow-premium-hover` on hover). Flat cards with only a border are not finished.
- Surfaces sit on a canvas with depth: a faint brand and AI glow and a dot grid that fades out down the page. Keep it subtle enough that text contrast never depends on it.
- Home's start is centred: greeting, date, composer and suggestions on 1 column. The work sits below as cluster cards.
- A cluster card has 1 header (tonal bulk icon tile, title, count pill, 1 action). Extra actions go in a `⋯` menu, never a row of buttons. No rule lines beside section titles.
- A cluster row is 1 title line and 1 meta line, with 1 tag on the right. Longer reasoning belongs on the record or in Inbox, not on Home.
- AI suggestions are gradient-edged pills with AI ink, so they read as Raya's ideas and never as navigation.
- The composer is 1 frosted surface. Mode is 1 pill with a menu that explains each mode, never an icon toggle. Tools are quiet until hover; Send is the only filled control. Focus lights the edge with the AI gradient.

## 54. Agent Home states, composer glow and voice (8 Dec 2026 review)

- Home has 3 states, set by `data-home-state`: `new` (first visit: Raya introduces itself and offers 4 starter prompts), `busy` (prompts made from what waits: next meeting, changes to review, the most overdue task, deals at risk) and `clear` (all caught up, starters return).
- The Raya character (hero mode, 104px) opens Home: it rises in, floats and blinks. Its aura stays low so the character reads crisply over the background. Never an outer white circle behind a character, here or on Ask Raya. No date line: greeting, 1 summary line, then the composer.
- The agent colour is the agent palette (`--agent-*`): jade, teal and a warm gold. Never pink blended with blue, never the generic violet AI look. `data-agent-palette="ember"` or `"pearl"` swaps it for review.
- Home's background is an aurora spread from the top edge across the full width, never a centred glow. 3 wide, low fields drift sideways very slowly and fade out by mid-page. Reduced motion stops the drift.
- The composer edge is an animated agent-colour stroke with a soft halo. Idle is quiet, focus is full, thinking is a bright comet running round the edge with a breathing halo, listening follows the voice level.
- Composer controls sit in 1 inset tray of tactile, raised buttons: Add, the mode as a segmented control (Agent or Ask, each explained in its tooltip, after the HMS reference) and a small button to pick a teammate. Mic and Send sit apart on the right; Send is the only filled control.
- The mic grows into a tonal agent-gradient pill with a white waveform that always moves (the voice level sets its height) and the time. Around it: Cancel (a quiet round button), the language, and Done (a solid round button). Other tools hide while listening. Words fill the box as you speak; Done keeps them, Cancel restores what was there. Esc cancels.
- Suggestion cards are tonal liquid glass: a soft agent-wash tint, a white top highlight, a light pool that drifts on hover, no gradient border.
- Home is chat-first: the day's clusters rest faded and come to full as they scroll into view, or on hover. Cluster headers sit on their own faint band with a hairline, apart from the rows.
- Characters read as 3D through gradient shading (light top-left, deep edge, a specular highlight), not through outlines or drop shadows alone.
- Ask Raya in light mode is a tonal agent-gradient fill with a full-strength gradient border and gradient label, never a flat or white button.

## 55. Chat thread (8 Dec 2026 review)

- Thinking state: the thread's character in its thinking pose (small, not hero), a shimmering "Thinking" then "Writing" label in the agent colours, and the steps so far revealed 1 by 1 (reading the ask, checking the character's focus, shaping the answer). Under reduced motion the shimmer and step animation stop and the label is plain agent ink.
- No echoed topic line and no green check above an answer. The answer starts with the character avatar (28px) and a quiet label with its name. A state stays only when it is real (a run still working, or one that needs you), and then as a small dot and a word.
- Assistant replies read as plain prose next to the avatar, never in a tinted bubble.
- User messages: right aligned, neutral tonal fill, radius 18 with a 6px tail corner at the bottom right.
- Suggested follow-ups: compact tonal pills on the agent washes, no outline, a small bulk icon tile; hover lifts 1px and deepens the tone. A vertical list of 3 at most, the rest behind "Show more".
- Reply actions (copy, read aloud, good, bad, try again, time): the app's icon family only, 32px targets, 16px icons, muted ink, a surface tint and a tooltip on hover, bulk icon when pressed. Half strength until the answer is hovered; the last answer always shows them at full strength.
- Thread header: 1 slim frosted bar (52px, hairline) over the thread: back arrow, truncated title, a small status dot and word, and 1 ⋯ menu that holds Repeat and every other action. Nothing floats above the conversation; no tall header block.
- The thread is a centred reading column of about 760px with a steady vertical rhythm.
- The answering character is picked automatically from the first 1 or 2 asks by a plain keyword score (pipeline and forecast: Forecast Analyst; outbound and leads: Outbound Prospector; meetings: Meeting Coordinator; renewals: Renewals Manager; pricing and quotes: Deal Desk Analyst; otherwise Raya). It does not change later in the thread.
- AI colour in the thread is the agent palette (jade, teal, warm gold and their washes); never the old berry, violet or blue AI gradient. Icons are the app's icon set; linear by default, bulk only when selected or active.

## 56. Calm AI surfaces, tonal controls and state colours (8 Dec 2026, third review)

- Shadows are rare. Cards, clusters, headers and Ask Raya have no drop shadow and no outer stroke; they are tonal. Only the segmented control's thumb and the Send button may carry a soft shadow.
- AI cards are frosted glass: a translucent white (light) or faint white (dark) fill, a 1px white edge, a soft blur and a very faint agent glow inside. Icons sit without a tile and are filled with the agent gradient.
- Corners are curvy and smooth everywhere: large radii with `corner-shape: squircle`.
- The agent gradient (jade, teal, warm gold) is subtle on the page: a slow, animated aura across the whole canvas at low strength, never a harsh band. Strong gradient is kept for Send, Done and the wordmark.
- Composer: Attach is its own round tonal button with a paper clip, separate from the mode control. Agent and Ask sit in a segmented control. Only Agent has a dropdown (opening upward) to choose which agent works on the ask; Raya is the default and picks per ask. Mic and every secondary icon button are tonal; Send uses the agent gradient and is tonal grey when disabled.
- State colours: rest is tonal (`--tonal-bg` or `--agent-tonal`), hover deepens the tone (`-hover`), selected uses the raised thumb or the bulk icon, disabled is neutral grey, listening and thinking use the moving agent edge, errors use the danger tone.
- Device errors (microphone blocked, no permission) are shown as a toast with a retry action, never as text inside the input.
- Home sections are stacked in one centred column and separated by a dotted divider with a small uppercase label ("Your day"). Text is sized for shorter laptop screens.
- The Raya wordmark is written in brand colours (brand into agent teal), never flat grey.
- Agent characters are a pill, not a hexagon: brand or agent colours with sober 3D lighting and our own surface texture as the signature. No lilac, nothing childish.

## 57. Calm AI colour, explained modes and the capsule face (8 Dec 2026, fourth review)

- The AI colour must feel calm and magical, never pink or harsh. Default palette "dusk": soft violet, indigo and a touch of sky (`--agent-*`). The TatvaPractice orchid gradient stays available as `raya_agent_palette=tatva`, plus aurora, ember and pearl. The page glow is barely there; strong colour is kept for Send, Done and the wordmark.
- Every mode explains itself on hover: a hover card says what Agent and Ask do and what they never do. The agent picker opens on hover or click of its arrow, with a short header, each agent's character and what they are best at, Raya marked Recommended, and a reminder that changes wait for approval.
- The composer has 1 clean edge that follows its curve (no legacy border or white leaking past the stroke). When focused, a soft agent glow rises behind the whole box. Mic uses the bulk icon; Send the gradient.
- Suggestions under the composer share its centre line and say why they exist and where they came from (calendar, email, overdue task, pipeline risk).
- Home shows at least the first Your day card above the fold; the page fades out softly at the bottom. Your day clusters are full width with 1 header pattern (icon tile, title, count, 1 action) and a one-line explainer.
- Sidebar: a hairline divider under the collapse control. Collapsed, the selected item is a full soft tile with a short marker on the rail edge.
- Characters: a capsule face with only eyes (and a mouth when an expression needs it). No hats, glasses or other accessories. Eyes follow the pointer and carry the expressions.

## 58. Colour discipline, liquid glass, the frame light and real keycaps (8 Dec 2026, fifth to seventh reviews)

Supersedes the palette lines in rules 55 to 57.

- AI colour is the FrameBorder "Aurora" pair the user chose: `#5227FF` into `#FF9FFC`, blended in OKLCH (`--agent-1` violet, `--agent-2` the true midpoint `#B167FF`, `--agent-3` soft pink). No blue cast, no jade. Other palettes stay behind `raya_agent_palette`.
- The Raya wordmark is brand colour only: green, black or a metallic black gradient (silver in dark). Never the AI palette.
- Colour discipline: if a header uses the accent (for example the "Open Inbox" link), everything in the content below is neutral. Content icons are neutral always (`--content-icon-ink`), bulk variant. Accent goes to header links and the 1 primary action only.
- Header actions in cards ("Open Inbox", "Open tasks") are plain accent text links with a chevron, underlined on hover. Not tonal pills.
- Surfaces are the TatvaPractice Dr. Agent liquid glass (`--glass-*`): white gradient pane, 14px blur, 1px white edge, inner highlights on every side, a bright sheen line on top. Used on the composer, suggestion cards and Your day clusters.
- The composer edge is the FrameBorder light (ported to plain WebGL2 in `src/components/ui/frame-border.tsx`), kept subtle: a fine line, a narrow inner glow, 2 slow swells; a click sends a pulse; it flows faster while Raya works. No blurred halo blob inside the glass.
- No dotted textures anywhere (no stipple background, no dotted dividers). Dividers are plain hairlines that fade at the ends.
- Composer toolbar: the left holds only the mode (Agent or Ask). Attach sits beside the mic on the right. Attach and mic are quiet neutral icon buttons; Send is the only filled control.
- Search in the top bar reads as a field: very quiet fill, no stroke, placeholder ink. Shortcuts are always drawn as real keys, 1 keycap per key (`<Keycaps keys="⌘ K" />`), in the search field and in sidebar tooltips. Never plain "⌘K" text.
- Light mode CTAs carry no shadow; they are tonal like TatvaPractice. The top bar controls are tonal.
- Profile avatar: 2 initials with a thin gradient ring ending in gold.
- Sidebar counts are right sticky badges (after the HMS reference Badge sticky="right").
- Sidebar selected item: the whole tile takes a firm brand tint with a bulk brand icon, and a tall marker (most of the tile height) on the rail edge. No outline or ring around the tile.
- Suggestion cards: icon on top, the full heading and a 2 to 3 line explanation, never truncated; the row may be wider than the composer.
- Type follows the TatvaPractice scale: nothing under 10px, 12px for secondary text, 13 to 14px for body, titles 16 to 20px. Neither everything large nor everything small.
- Every value is a token. New surfaces add tokens in `src/tokens/components.css` first.
- The Ask Raya side panel follows the Dr. Agent panel: glassy body with a faint texture, a clean header, a centred greeting with the character, and a 2x2 grid of quick-action cards.

## 59. AI colour only for AI, focus glow, Your day as 1 panel, premium light mode (8 Dec 2026, eighth and ninth reviews)

- The primary violet (agent palette) is for AI features only. Links, CTAs, avatars, tags and counts use the brand green or neutrals.
- The composer shows only its fine frame line at rest; the inner glow appears only while it is focused or running. Attach and mic sit beside Send, on the same tonal plate.
- The logo is always green, black or a metallic black (silver in dark). Never the AI palette.
- Sidebar: 44px tiles, 22px icons, 12px corners, more gap between items; the selected marker is a short centred pill on the rail edge, not a tall line.
- Collapsed rail counts overlap the icon tile's top-right corner as a neutral pill ringed in the rail colour. Never let a count hang past the rail edge.
- Banners keep their action legible in both themes: the action carries the banner's own ink, underlined.
- Home first screen: the idle ask box is 1 text line tall, the hero reads centred, and Your day shows in the lower part of the first screen. Keep enough air between greeting, sub-line and ask box.
- Under the ask box, 1 quiet line holds the last chat (left) and the safety note "Raya can make mistakes..." (right). Both stay.
- Suggestion cards: icon and title on 1 line (title written to fit, about 24 characters), the explanation at most 2 lines (about 70 characters), and a source tag ("From your calendar") as a small neutral pill. No dots.
- Your day is 1 tabbed panel (Needs you, Today, Pipeline), each tab with its count, the stream's action on the right and 1 line on what it is. A new stream is a new tab, not a new stacked block.
- Light mode must feel as finished as dark: clean cool-white canvas, colour only in the aurora behind the hero, glass with a cool hairline edge, inner white highlight and a 3-layer lift (contact, near, faint violet drop). White-on-white edges are not allowed.

## 60. Calm idle light, teaching placeholder, Continue tag, defined suggestions (8 Dec 2026, tenth review)

- At rest the composer light is only a faint edge (lower intensity, 1 soft swell). Full light and inner glow only on focus or while Raya works.
- The empty composer teaches: its placeholder rotates every 4 seconds through tips built from the user's day (a "Try:" ask, @ for agents and people, / for commands). Reduced motion keeps the first.
- The last chat sits above the composer as a tonal "Continue" tag with its title and an arrow. Never a row of links under the box.
- The safety note sits centred under the composer, small and faint, with the bulk AI shield (TatvaPractice icon set). The user should not focus on it.
- Suggestion cards: the signal is a tag in the card's top-right corner that takes the card's corner radius (Calendar, Email and calls, Tasks, Pipeline, Starter). Icon row, then a 1-line title, a 2-line why, and the action the click takes ("Open the brief", "Review and approve", "Draft the follow-up", "Run the risk check").
- Suggestion logic, in order, at most 4: next meeting today (opens its brief), changes and drafts waiting (opens Approvals), most overdue task (drafts a follow-up in a chat), deals at risk (runs the risk job). Empty slots take the starter jobs. Every action either opens something or drafts for review; nothing is sent from a card.
- Your day is 1 scroll of sections (Needs you, Today, Pipeline). Not tabs.

## 61. Eleventh and twelfth reviews (8 Dec 2026): Home, composer and Your day

These supersede the older lines in rules 59 and 60 where they disagree.

- Suggestions are what Raya can do (calendar, tasks, pipeline, email) and Your day is what waits on you (Needs you, Today). Never show the same thing in both. Approvals never become a suggestion.
- Suggestion chips: one line (bulk icon and label), fully rounded, quiet glass with a subtle animated agent layer, gradient text, and an animated gradient edge. The why goes in the tooltip, never on the chip. They sit below the composer.
- Continue strip: tucked behind the top of the composer, full width, same radius, warning-orange tonal, no stroke, with a close. Copy: "Pick up where you left off:". It must not tint the input.
- Composer: rotating human tips that flip up, with `/` and `@` shown as keys. Text grows to 4 lines, then scrolls. No agent picker (Raya picks the agent); the Agent/Ask toggle stays, and its selected pill has crisp ink, a bright AI icon and a soft shadow. Mode tooltips use the HMS reference style: no stroke, pointing arrow.
- Voice: no violet fill or halo, no language picker, a moving foreground wave, and tonal Done (green) and Cancel (red) with bold strokes.
- The safety note lives in the sticky bottom fade, tiny and centred. Not under the composer.
- Your day: a plain label between faded side rules with a bobbing chevron right beside it. Never a pill (it reads as clickable).
- Day cards: every header uses the product primary (green) as a wash from the top, with a green icon tile. Row leads are neutral tiles. Company and app logos keep their own colours; agent initials are foreground and semibold.
- Rows never act on a click by accident. The priority flag sits beside the title; the 1 action sits at the right end as a real CTA from the button set (square corners, equal widths like data-table CTAs): tonal primary "Mark as done", and AI tonal for AI actions ("Prep brief"). Done slides the row out to the left and folds it, with Undo in the toast.
- Add a task: its own line under a dotted rule, centred, in primary green. Only 1 kind of action per line.
- Light mode gets soft colour fields behind the canvas so the frosted cards read as glass.
- Rail count: a round badge floating half over the icon's top-right corner.
- Motion must stay smooth on an ordinary laptop: throttle ambient backgrounds behind glass, never read computed styles per frame, and start intro animations once the page is idle.

## 62. Shell, search, tables and the Ask panel (8 Dec 2026)

- The shell is 1 inverted L: the top bar and the rail share 1 surface with no line between them; the page sits inside as a panel with a hairline and a curved top-left corner.
- No expand button and no empty band at the top: the rail starts with Home. Hovering the rail (or tabbing into it) opens the full sidebar over the page with a soft shadow. "Pin sidebar" (a thumbtack, filled when pinned) sits at the foot of the open sidebar and keeps it open, pushing the page; double-click on the rail does the same.
- Search: ⌘K (Ctrl K) searches everything and shows as 1 joined keycap. / searches the page you are on, and falls back to global search where the page has no search box.
- The top-bar search has a 0.5px edge so faint it is felt more than seen.
- Table sorting uses the HMS reference icons in 3 states: lines (unsorted, quiet), lines with an up arrow, lines with a down arrow. Filters use the HMS funnel.
- Ask Raya panel: the header uses the same animated Raya character as the top bar (never the spark tile), the title in the AI ink, tonal neutral icon buttons, and bulk icons on the starter cards.
- The selected nav marker runs the full height of the item (collapsed and open), so bar and tile read as 1 shape.
- The profile in the top bar is a plain round green tonal chip, no gradient ring, the same height as the icon buttons beside it.
- Home's animated chevron sits in the middle of the empty band between the suggestion chips and the Your day label, faint (55%), never touching the label.
- Home is itself the ask box: no Ask Raya in the top bar and no side panel there.

## 63. Chat replies, thread bar, toasts, sidebar pin (8 Dec 2026, thirteenth review)

- Every new piece is a component with its own stylesheet and tokens (ShimmerStatus, Toast); no raw values in feature CSS.
- A reply never shows the agent's name. The character (30px, animated, so it blinks at rest) leads, and the reply's first line sits beside it, centred on it. A name shows only when another teammate took the ask (hand-off).
- Reply text is a step above body (--thread-reply-size / --thread-reply-line); character to text, text to chips, chips to actions are 8px apart.
- While a reply is pending the head is the character acting out the step (thinking: eyes up, searching: scanning, writing: eyes down) and a shimmering status word with 3 pulsing dots.
- Follow-up chips are the Home suggestion chip in a wrapping row (2 lines for a full set): short job labels (JOB_CHIP, full title on hover), label and bulk icon both in the AI ink, no icon tile.
- Thread bar: back is a chevron, never an arrow. Buttons are square. Quick actions (Repeat, New conversation) are primary tonal with bulk icons; New conversation uses the chat icon. Primary tonal in dark mode is strong enough to read as clickable (--primary-tonal-*).
- Toasts drop in from the top, under the top bar, in the HMS reference style: solid dark surface, only the status icon coloured (success, warning, error; white for info), optional action, dismiss, hover pauses. They carry their own theme scope.
- Sidebar pin: on the floor of the open sidebar behind a faint dotted line, icon aligned with the nav icons. Off: linear, muted, "Pin sidebar". Pinned: bulk in primary, "Pinned", "Unpin" on hover. Double-click on the sidebar pins and unpins; the hint shows on hover.
- No unread dot on the top bar profile.
- Pin anywhere (sidebar, thread ⋯ menu, threads list) is the thumbtack: linear to pin, bulk once pinned. Never the bookmark.
- New conversation uses the user-supplied square chat-plus icon (chatAdd), bulk.
- Agent/Ask switch in dark mode: a recessed dark track (inner shadow), a liquid-glass thumb with a violet tint and a top highlight, white text and a glowing icon on the picked option, dimmed text on the other (--seg-track-*, --seg-off-ink).
- Segmented options keep equal padding on both sides; a side is trimmed only to make room for a real trailing control (the agent-picker chevron).
- Tab counts are small pill tags everywhere (TabCount / tab-count.css, after the HMS reference): neutral tonal at rest, the active tab ink on a tonal fill when selected. No bare numbers, no bullet separators.
- Home chevron: centred in the gap between the suggestion chips and the Your day divider (equal space above and below), at 35% opacity. It never overlaps the chips.
- A chat reply in the shell thinks for about 5 s: Thinking, then Searching, then Writing, about 1.6 s each, the character changing pose with each step. Demo pacing, so every state is seen.
- Light mode gets the same premium treatment as dark, not a flat white copy: the chat and Home sit on the soft colour field (--home-field-*, --ambient-canvas) so glass has colour behind it; AI chips use a visible violet-to-pink wash and edge with a glass lift (--ai-chip-lift); the Agent/Ask thumb is violet-tinted glass in agent ink on a recessed track.
- The pending reply's character is the loader (CharacterLoader): the body morphs through petal silhouettes and turns slowly while the eyes act out the step. Thinking: soft blooms. Searching: busier 8 and 10 petal rings, faster. Writing: settles back to the resting shape before the reply lands.
- Line tabs everywhere (tab-line.css): the selected tab's text and icon take the selected ink over a 3px underline with rounded top corners; the baseline is a touch stronger (--tab-line-rule) in both themes. No weight change, so tabs never shift.
- Thread bar head: plain chevron back (tonal only on hover), a short hairline divider, then the character stack at 28px.
- Multi-agent threads: every reply wears the face of the agent that wrote it; the name shows only where the agent changes. The bar shows the cast (CharacterStack): the agent that answered last leads, up to 2 others small behind it, then +N; the full list is in the label. A reply's face is fixed when it lands. Any agent id works, user-made ones get a stable generated look.
- Every reply that does work has 1 anatomy: who (the answer head), how (1 collapsed work log line), what (the answer). The work log (features/conversations/work-log.jsx) sits in the head slot, shimmers while working, says "Waiting for your approval" when it waits on you, "Worked through N steps" when done. Opened, the steps run 1 below another on a rail with their reasoning lines and tool calls nested under each step. No chapter chips, loose Reasoning or Used N tools blocks, and no second agent header inside the run. Job runs and the outbound run use the same component; new agent runs must too.
- Section landing pages (Inbox, Agents, records, Events, Tasks, Meetings, Threads, Knowledge, Artifacts, Automations, Activity, Connectors, Settings) open with PageHeader variant="section": a compact sticky band in 1 plain shade (--masthead-bg, a clear step off the page), the section icon in a primary tonal tile (bulk), actions on the right. No gradients or patterns on it. The tab strip right after it takes the same shade, pins under it, and is separated only by a hairline, with no gap. A page that wraps its header with actions marks the wrapper data-page-masthead. Detail pages keep the plain header.
- Conversation heads (thread bar, agent chat) share 1 pattern: chevron back (20px glyph in a 32px square), a 24px divider that fades at both ends with equal space either side, then the avatar. Header actions are primary tonal squares with bulk icons; a pressed one takes the stronger fill. A count that waits on you ("3 waiting") is a warning tag, not a text button.
- A multi-agent avatar stack shows every agent centred in a round tile tinted with its own colour, overlapping, lead on top. A single agent shows bare.
- A character always sits centred in its tile, sized to fit it; the presence dot anchors to the tile's corner.
- The sidebar rail never opens on a pass of the pointer. It opens on a click on empty rail space, on keyboard focus, or after resting on it for 2.5s (PEEK_DWELL_MS). Clicking a nav item never opens it.
- The safety note under every chat box is 1 component (FallibleNote): the faint AI shield and the line, the same on Home, in a thread and in an agent chat.
- Top bar search is sized by content, not viewport: --topbar-search-min/max (15rem/22rem) and it grows into free space; the shortcut hides only when the bar is truly narrow, the label never overlaps it.
- Thread and agent chat header divider runs the full header height, edge to edge, with only a short fade at each end.
- Section tabs always carry their own icon (linear at rest, bulk when selected) and sit a full spacing step apart.
- Apart from chat, every section page uses the standard page padding edge to edge. No centred or capped reading columns on section landing pages.
- Agent cards take their agent's colour (characterFor(id).color): a wash leaking from the top, a liquid-glass gradient edge in that colour, radius-2xl corners. Counts like "1 job" are tags, never loose mono text.
- Icons inside buttons are optically centred with the label (the wrapper span is a centred grid, not a baseline inline box).
- Toolbars: compact search on the left (max 22rem), every other filter on the right. All filter controls are neutral tonal (no stroke), icons linear at rest and bulk only when selected or active.
- Lists with many items get a SectionToolbar (search, segmented type filter with counts, date range, live count) under the tabs; it stays visible when the filter returns nothing and shows "Nothing matches".
- Section landing pages, Approval cards and chat cards: tonal wells inside a card, never inner strokes.
- Section header and its tabs never scroll away: both stay pinned for the full page, share one liquid-glass surface (--masthead-glass + --masthead-blur, both themes), and are split only by a hairline with no seam.
- Agent replies are data: one AgentCard (tone, lead, title, status, pager, menu, blocks, footer actions) plus typed blocks (text, banner, fields, message, choice, rows, change, why, steps, actions). Agents emit the JSON; the app draws it. See features/agent-blocks and the /ds gallery.
- Questions are radio (or checkbox) rows on tonal wells, the chosen row in primary tonal; letter keys are a faint hint, never the main marker.
- Anything AI-authored inside a card uses the shared AI surface ([data-ai-surface]): quiet well, blurred drifting agent gradient layer, title in the agent gradient, body text in normal foreground. Never a flat plum or lavender fill.
- Toggles that open and close use the accordion chevron; pagers use chevrons. Straight arrows only mean "go to".
- Light mode wells must read as surfaces: --card-well is 5.5% foreground, and option rows carry a soft lift so they look clickable. Nothing inside a card may camouflage into it.
- AI reasoning is subtle: folded, it is a quiet row (gradient title, no wash); only when opened does the faint AI surface appear.
- Several cards of the same kind (drafts, variants) are never hidden behind a "1 of 3" header pager. Show the count in the open above them and lay the cards side by side in a snapping horizontal carousel with chevron controls, each card with its own decision, plus an "all" action below.
- Skip is a step back, not a decision: warning (orange) ink, always at the far left of a card footer.
- A confidence tag sits right beside the "Why this" title. Folded, "Why this" rests on a subtle tonal tint (--ai-rest-bg), never plain.
- CTA colours carry meaning: primary solid for the 1 decision (last on the right); tonal green for a positive second step; neutral tonal for side steps (Edit, Open); red tonal with its icon for a reversible no (Reject, Stop, Pause, Remove); solid red plus a confirm click for an irreversible delete. Footers run quiet to loud.
- Direction icons (chevron, arrow) trail the label and stay linear. All action icons are linear at rest.
- Agent cards hug their content: compact header and footer padding, the body takes any spare height, and the footer never grows a dead band.
- When an agent offers several options side by side, each card is tagged "Option 1, 2, 3", and the suggested one carries a Recommended tag.
- Agent blocks cover every PRD permutation as data: progress meters, forecast range, evidence quote, numbered sources, compare (duplicates), rule to confirm, failed run with retry, decided with Undo, destructive with confirm.
- Filter toolbars are always 1 line: search on the left, filters on the right. They have no box of their own and no result count, and sit on the page padding. More than 4 segments, or a narrow page, fold the segments into 1 dropdown filter.
- Scrolled, the filter toolbar pins under the section tabs as full-bleed glass. The drop shadow moves from the tabs to the lowest pinned band.
- "/" focuses the section search from anywhere. The hint is a real keycap, like the top bar's ⌘K.
- Fields never get a darker bottom edge or a lifted, 3D look. Segmented thumbs have no shadow.
- Light toolbar controls follow the HMS reference: a white field with a hairline outer stroke, darker on hover, the ring on focus (--tool-* tokens). Dark keeps tonal fields.
- Light mode uses 3 surface steps: a cool grey canvas, tinted chrome (top bar and rail), and the white masthead and cards on top. The header must read brighter than the page, never duller.
- Summaries like Today are 1 quiet line (what waits, a thin bar, the count), never a boxed card of bars.

## Dec 2026 review, Inbox structure and decision cards

- Toolbar segments carry no icons. Text and a count only.
- The date field hugs its content between a min and a max width and truncates past the max.
- The html `data-theme` always follows the shell theme (provider effect), so legacy CSS never paints dark text on dark.
- One page padding everywhere: `--space-page` (16px) for x, top and bottom. No breakpoint bumps.
- Pinned bands (masthead, tabs, the pinned toolbar) keep a divider between them, but as a hairline whose ends fade (`--masthead-rule-fade`) over 1 shared glass background. Never remove the divider.
- Segmented control follows the HMS reference: a tonal grey track with no stroke and a white selected pill with a soft shadow (`--segmented-track`, `--segmented-thumb`, `--segmented-thumb-shadow`).
- No progress strip on Inbox. The Needs you tab already shows the count; never repeat a count the page shows elsewhere.
- Inbox is clustered by what you decide: Emails to send, Record changes, Agent requests. Each cluster opens with a dotted section divider, the name centred with its count (`SectionDivider`). Cards inside sit close; clusters keep air between them.
- Section names in lists use the dotted divider with the label in the middle, the same language as Your day on Home.
- Cards follow Home's day cards: a header band with a soft primary wash, a tinted tile, and a faded hairline under it. Then the body, then a footer under a faded hairline.
- Field tiles are coloured by field kind: money green, stage and stance amber, dates and next steps blue, people, links and text teal. Violet stays AI only.
- Decision cards (record change, CRM update, email batch) share 1 anatomy. Header: tile, title and context left, then a right aside with the Raya tag and the time centred on 1 line. Body: the change on 1 line (field, old struck, arrow, new), then 1 quiet "Why this change" or "Why this email" fold (spark, AI title, a confidence chip, the source, chevron). Footer: Skip or Not now, Edit, Approve.
- Skip and Not now are tonal warning buttons with an x, at the far left. Never bare coloured text.
- Edit is tonal neutral with a linear edit icon, labelled "Edit", everywhere. Approve is solid primary, last. No green Edit in one card and grey in another.
- A batch's links out (Open job, Open the run) sit in the batch header at the right, beside the count. No loose button row above a card.
- A batch of emails shows as 1 horizontal strip, each email about 80% wide so the next one peeks in. Scrolling or clicking picks the email; the pager arrows scroll the strip.
- Section headings are tags, after the TatvaPractice Doctor Agent section tags (Vitals and so on): a soft primary tag at the left with an icon, the name and a count, then 1 hairline that starts at the tag and fades out to the right (`SectionDivider`). No centred uppercase label between dotted rules.
- Card header washes stay faint (`--card-head-wash`, 4% primary in both themes). Too many tints read as noise.
- Confidence and evidence tags in a Why fold carry no dot. They are tonal text on their own tint (green quoted/high, amber inferred/medium, red no quote/low) and sit right beside the chevron at the right end.
- Collapsible card headers: title with its count as a tag right beside it, meta under it, and only the chevron at the right end. Links out (Open job, Open the run) and progress live inside, on the first row once open.
- Counts sit beside the heading they count, never pushed to the far edge.
- AI attribution is said once, not per row: a record card's tile is Raya's face on an AI tint. No "Raya" tag on every row or card.
- AI titles use `--ai-text-strong`, a gradient that stays readable end to end in both themes.
- Inbox cards are built like Home's Your day cards: squircle `--raya-radius-soft`, glass surface, edge, shadow and top sheen, and a neutral grey header wash (`--card-head-wash`), never green.
- Give section tags, cards and clusters room: tag to cards `--space-stack-md`, card to card `--space-stack-md`, cluster to cluster `--space-stack-lg`.
- In a Why fold: a hairline after the AI title, then the source, then its time as a small neutral tag.
- Every list tab (Needs you, Updates, Decided, activity) uses the one SectionToolbar: `/` search left, segments and dates right, no result count.

## Loading, toolbars, filters and Deals (Dec 2026 review)

- Pinned bands (masthead, tabs, section toolbar) are near-opaque (`--masthead-glass` 96%). Content must never show through a pinned bar.
- No backdrop blur on in-flow cards that sit on a flat canvas; nested blurs leave black, unpainted tiles while scrolling.
- Every Inbox tab keeps the same air (`--space-stack-lg`) between its pinned toolbar and the content below.
- Loading states copy the page's own shape (`page-skeletons.tsx`): Inbox = section tag + decision cards, Deals board = lanes of deal cards, tables = header + rows. The route fallback picks the shape from the hash.
- Long lists reveal progressively (`ProgressiveList`): a page-shaped skeleton sits at the end while the next items load on scroll. Focusing the loader reveals everything (keyboard users never wait).
- Acting on an Inbox update never strands the user on another page. Reconnect runs in place, admin-waiting connectors open their drawer, and the brief, jobs, loops and threads open in a side sheet with "Back to Inbox" and "Open full page" as an explicit second step.
- Updates read like Needs you: day sections under section tags, 1 glass card per update with a tile, the text, a kind label, a tonal time tag and 1 action.
- CRM update cards follow the record-card anatomy: the record is the header, and the change (coloured field tile, field, old struck, new) is the body row. Never put the diff in the header.
- Search inputs are 1 component (`SearchField`) with every HMS reference state: rest, hover, focus, filled (clear), disabled, loading, error, warning, success. Sizes match the toolbar controls (sm 28, md 32).
- Every control in a toolbar is the same height (`--button-md`). Table/Board uses the shared `SegmentedControl`, not a separate toggle group.
- Icons inside tabs sit in a fixed tile that is centred with the label.
- Applied filters show in a `FilterBar` card under the toolbar: "Filtered by", every filter, sort and grouping as a removable chip, Match all/any, and Clear all at the far right (HMS reference Filter pattern). Popover lists sit on the popover surface, with no darker well.
- Tables fill the rest of the screen, so the header pins at the top and the totals row pins at the bottom.
- Deal cards: the whole card is the target (1 click = side panel, double click = full record). The menu shows on hover/focus with Open in side panel, Open full record, Select and Move to.
- Deal card anatomy: title, then the company (logo on a light tile, else its initial on a teal tile, readable in dark), then a footer with the amount, the close date as a tag coloured by urgency (overdue red, 30 days amber), and the owner avatar with an "Owner: name" tooltip.
- A board lane adds at its top only (+ beside the lane menu). An empty lane says "No deals in <stage>", with no second add button. Lane count and sum stay in the sticky lane header.

## Inbox polish and Deals revamp (8 Dec 2026 review)

- Tonal fills must be visible to the eye in light mode. Use the `--tonal-*-bg` tokens (a full step stronger than the old soft fills), never a tint that matches its surface.
- The open "Why this change" is a neutral well, never the pink AI surface. Its body (WhyBody) is structured: evidence card (kind, who, time, the quote), "Raya's read" (1 sentence), then tonal notes. It never repeats the header's confidence tag or the value change.
- Card headers carry the common full-bleed faded hairline. A record link in a title reads as the title (heading ink, no underline); action colour and underline only on hover or focus.
- Section divider labels are plain text (heading ink, muted icon, neutral count chip), never a boxed tag with a stroke.
- Sidebar count badges are a solid indigo chip in every state, never black and never brand green. The ring matches whatever sits behind it.
- Section mastheads open roomy (larger title and tile) and condense on scroll; they expand again at the top. Anything pinned under them measures the band live.
- Ask Raya and every AI tonal button use 1 AI gradient in both themes: `--ai-text-strong` for the label, `--ai-tonal-fill` for the fill.
- Shadows are subtle only (`--glass-shadow`, `--shadow-premium` are a 1 to 2px lift). No wide or coloured glows on cards. The edge does the separating.
- Every close or dismiss uses the same plain linear X. No boxed close-square.
- Record lists (Deals first) use the Inbox frame: pinned masthead, saved views as the white tab band, a pinned search and filter row on the canvas. Board: canvas, lane well, card are 3 readable steps in both themes (`--deal-lane-bg`, `--deal-card-bg`). Notices on the canvas are cards, not faint tints.

## Fifteenth review: fields, drawers, AI surfaces, tables, Deals (8 Dec 2026)

**Fields**
- Every input type (text, select, native select, input group, OTP, search, date, legacy inputs) shares 1 active state: a stroke in the product green (`--field-accent: var(--ring)`) plus a 3px halo. Hover darkens the stroke. Status strokes (error, warning, success) show at rest and keep their own halo when active. Disabled never glows. (`patterns/field-states.css`)
- Table cells: the active cell is a field in waiting, a faint green fill plus an inset green ring (`--field-cell-*`). It shows only while the table has focus; switching views or tabs never leaves a cell looking selected.

**Drawers** (every Sheet; supersedes "plain X everywhere" for overlays, which stays only for inline dismisses)
- Own header: optional icon tile, title, and the description as an info tip beside the title, never a subtext line (`SheetDescription` defaults to `variant="tip"`).
- Close is the exact Close Square bold icon on a tonal tile. An optional linear expand tile sits beside it when the drawer has a full page; no "Open full page" button inside the body. Not every drawer has expand.
- Modal, full height over the top bar, dark blurred scrim (`--overlay` + `--overlay-blur`). Scrim click closes.
- Width follows content: Connectors and the full Inbox take 90% (`--sheet-wide`), the scoped Inbox 60% (`--sheet-roomy`). The Inbox drawer embeds the Inbox page itself (tabs, toolbar, cards); tabs switch in place.

**Popovers**: header band (icon + title, hairline), structured body, footer band (sunken, hairline, CTAs at the end, primary last). Errors and warnings are a warning-tonal note with the warn icon; plain hints stay muted. (`patterns/popover-panel.css`)

**AI surfaces** (`patterns/ai-surface.css`)
- 1 AI fill in both themes: the Ask Raya gradient (`--ai-tonal-fill`). AI notices, Why folds, Home suggestion chips and AI tonal buttons all use it.
- AI notices (`data-ai-notice`): drifting agent-gradient edge, faint agent wash, gradient title, a soft solid AI icon tile (`--ai-tile-bg`, white glyph), primary action as an inverted pill (white on dark, ink on light).
- Nested AI folds (Why this change): hairline gradient edge at reduced strength. The Why body has 12px between blocks; evidence meta sits on its own line above the quote; Raya's read is a labelled block with the same inset.
- No AI wash leaking from the top bar in either theme.
- Raya's character is always alive: blinks and follows the pointer, cycles small expressions every few seconds, greets with wide eyes on entering view, plays while hovered. Reduced motion keeps it still.

**Tables** (`patterns/record-table.css`)
- Sticky columns cast a soft shadow onto rows scrolling under them (Name on its right once scrolled, Actions on its left while more is hidden). No drawn strokes.
- The summary row is the table's floor: header's sunken fill, figures in heading ink, pinned to the bottom of the table's scroll area.
- Sticky Actions column: Open as a tonal button up front, the rest in ⋯.
- Selection bar: info-tonal band docked on top of the table (top corners only, no gap). Count as an info pill, actions info-tonal, Move to trash destructive tonal, Clear a neutral ghost. All on 1 centre line.

**Records list frame**
- Saved-view tabs are their own band, separate from the search toolbar; the selected tab uses the shared line-tab bar (never clipped). The toolbar starts a page gutter below the tabs.
- Sections stack 12px apart (`--space-stack-md`): toolbar, filter bar, AI notice, selection bar, results.
- The filter bar is a tonal band (no stroke), lead, chips and Clear all on 1 centre line. A saved view's note is an info tip in the filter bar, not a loose line.
- The page title's count is a count tag.

**Avatars**: 1 look everywhere: name-picked tonal tint, bold initials sized to fit, no outer stroke. Stacks cut faces out with the surface colour. (`patterns/avatars.css`)

**Deals board**: the lane header is always 1 line at every width (dot, name truncating first, count pill, money tag, tonal add tile, ⋯); lanes have a min width that fits it. The header band has a faint wash and a faded rule.

**Sidebar**: the rail never opens on its own (no dwell, no empty-click, no focus peek). It opens only via the pin on the rail floor, a double-click, or the shortcut.

## Sixteenth review: tables, boards, chrome, header actions (8 Dec 2026)

- **Row actions.** The sticky Actions column holds a tonal "Open" with a trailing arrow, then a vertical ⋮ with 8px between them, inside the column's side padding. The column is sized to fit both and never ellipsizes (no stray "…").
- **Open on a hovered row.** The row hover fill and the neutral tonal fill are the same grey, so in a hovered, picked or focused row the Open button lifts to the card surface with a hairline ring. Any tonal control in a tinted row follows this rule: the control must always be a step off the row behind it.
- **Sticky edges are one strip.** A pinned column never casts a shadow per cell, because that breaks at every row. The table frame draws a single full-height linear-gradient strip at the Name column's right edge (shown once the table scrolls sideways) and one at the Actions column's left edge (shown while more table sits under it). Token: `--sticky-strip-ink`.
- **Footers earn their place.** An integrated table has no "+ New x" row, since the page header has the CTA, and no "N records" row. The summary row shows only while a column is being totalled (Deals' Sum).
- **Avatars fit their initials.** Owner chips are 24px. People rows that stack name over title use 32px faces with initials one size up. Never shrink an avatar until the initials touch the edge; if it cannot be that size, drop the avatar.
- **Suggestions are a control, not a dot.** A pending Raya suggestion on a cell is a 20px AI-tonal chip with a spark at the cell's end. Its tooltip names the suggested value and where it waits, and a click goes to the Inbox.
- **Editing a row.** While a cell is being edited, the whole row takes a soft primary tint and a 2px primary rail on its leading edge; the cell keeps its green ring. A focused row gets a fainter tint.
- **Chrome edges.** The top bar's bottom edge and the sidebar's end edge get a subtle hairline (`--chrome-edge`) in both themes, so the chrome never merges with a page masthead. Dark keeps a glass surface with an inner highlight. No colour wash on the chrome in either theme: it changes the product's art.
- **One or two actions are never hidden.** A page header's ⋯ menu appears only for three or more leftover actions. One or two show as tonal neutral buttons before the primary. Destructive actions always stay in the menu.
- **Add tiles invite.** "Hire an agent" and similar add tiles use a transparent info-blue wash, a dashed info edge, a plain linear plus and a blue label. On hover the wash deepens and the edge goes solid.
- **Board is primary.** Every record list opens on the Board on desktop; Table is the secondary view, and the switch lists Board first.
- **Board cards map fields to shapes.**
  - Tags for categorical values, tone-coded (health, stance, status, tier, industry, source). Leave out the field the board is grouped by.
  - A scale for 0 to 100 scores (ICP fit as a meter with its number, toned 85+ success, 60+ warning).
  - One-line facts with leading icons (headcount, company, city, email, next step).
  - An owner footer under a hairline.
  - Skip missing values: a sparse record gives a short card, never an empty row.
- **Board geometry.** Lanes are 20px squircles that use the page height. Cards are concentric 14px squircles (`--board-card-radius`) with 32px identity faces. Lane heads are one line (title, count pill, menu) on a faint wash with a faded rule. On hover a card lifts 1px with a soft shadow; no lift under reduced motion.

## Seventeenth review: board card structure and drawers (8 Dec 2026)

- **Board card body is a property list.** Under the name, values sit in a two-column list: a fixed label column (`--record-board-label-w`) and a value column, so tags, meters and text all start on the same edge. Status-like values (health, tier, stance, lead status) stay as tags above it. Never mix a loose tag, a labelled meter and an icon line with different left edges.
- **No truncation on the second line.** Card names, subtitles, deal names, company names and text values wrap to 2 lines before they clamp, with `overflow-wrap: anywhere` for emails and URLs. A facts row (amount, date, owner) wraps instead of squeezing.
- **Next step lives in the footer.** No boxed callout in the card body: the footer shows the owner's avatar, then the next step (a meta label over 2 lines of text) or, when there is none, the owner's name. The owner's name stays in the avatar's tooltip.
- **Card avatars align to the top** of the name block, not its middle, so a 2-line name doesn't leave the avatar floating.
- **Record peek** shows its fields in a sunken well and ends in a footer: tonal Close and a primary "Open full record".
- **Drawer Cancel is a tonal neutral button**, never outline, next to the solid primary.
- **No colons after property labels.** In label/value lists (board cards, peeks, drawers) the fixed label column and muted label ink do the separating; a colon only adds noise.
- **Footer hierarchy in every sheet and modal:** one solid primary on the right; every other footer action (Cancel, Close, Start over, Revert, a fallback) is tonal neutral, never outline and never bare text. When the footer's only action is Done, Done is primary. Legacy `.modal-foot .btn` gets the same tonal treatment.
- **Inline edits get the full row and a key hint.** An inline value editor (e.g. Inbox record changes) stretches to the row's width and says how to finish: "Enter saves and approves. Esc cancels."
- **No stray scrollbars.** A strip that may scroll sideways on narrow screens (saved-view tabs) is `overflow: auto hidden` with its scrollbar hidden; it never scrolls vertically. Sweep pages for 1 to 12px overflows after layout changes.

## Eighteenth review: drawers, navigation and reading (8 Dec 2026)

- **One drawer header everywhere (`SheetNavHeader`).** A bare accordion chevron back button (no tonal tile, no background), a strong vertical divider, the section icon, the title and an info tip. No close X and no expand button: back is the way out. Applies to Settings, Inbox, record peek, deal, library, update, job-run and side-panel drawers.
- **Settings is a 90% drawer, never a page with its own sidebar.** It opens over the current page at `--sheet-wide`. Picking a setting slides the index out and the section in at the same width (one Settings layer on screen at a time); back slides the index back, back again closes. `#/settings/<section>` deep links open the stack over the page you came from.
- **Inbox lives in the top bar only.** One Inbox button with a count badge (99+ cap) opens the 90% Inbox drawer. It is not repeated in the sidebar, and there is no separate notifications bell doing the same job.
- **Connectors is a sidebar page, below Artifacts.** Not a top-bar utility and no expand control. It has a filter bar (search, goal, status), section headings, and states colour-coded like the agentic flow.
- **Sections become clusters.** Group content into tinted section cards (like board lanes and HMS section cards) instead of bare headings: Recommended gets an info-blue wash, Needs attention a warning wash, the rest neutral.
- **No backdrop blur on cards.** Blur on many cards creates GPU layers that render black tiles and lag while scrolling. Keep blur for chrome and overlays only.
- **Emphasis in muted text is medium, never bold.** In subtexts and paragraphs, wrap the key part (counts, deadlines, the actual change) in `<strong data-emph>`: medium weight and foreground colour. Never bold, never a colour other than the foreground.
- **Slim drawer header.** 8px block padding, no title icon, a semibold title. Back chevron, divider, title, info tip, end actions.
- **Inbox button is a bell** with a count badge. The inbox icon is not repeated in drawer headers.
- **Profile menu.** Initials avatar like the top bar; no Settings row (the gear is in the top bar). Appearance is the segmented control with System, Light and Dark icons. Right-side values are tags: counts and credits as neutral tags, "New" as a success tag. Every icon comes from the shared icon set.
- **Set up Raya opens a drawer** over the current page (`#/get-started` redirects back with the drawer open), never a page without a way back.
- **Sticky toolbars show their surface only once stuck**, in pages and in drawers alike.
- **Portaled menus carry the v2 token scope** (`data-ui="v2"`), or tokens resolve to nothing.
- **Dark is the default appearance.** With nothing stored, Raya opens dark; System is an explicit choice.
- **Profile avatar is a green-to-teal gradient disc** with bold initials, in the top bar and the menu, so it never reads as another green CTA.
- **Menu tags and controls follow the app's scheme**: tonal neutral tags, a soft green gradient "New" tag, and the same tonal segmented control as the filter bars.
- **Credits tag is gold** with the supplied coin glyph and reads "N credits". The billing row is "Plan and credits". Appearance sits between Report a problem and Prototype only, with no heading; the selected segment is inset with its own padding. No keycap tags in the menu.
- **Menu shortcuts open their target directly.** "Plan and credits" opens the billing section drawer, not the Settings index first; Back from a directly opened section closes it.
- **Drawers slide in from the right and slide back out to the right** on close, with a fading scrim. Off under reduced motion.
- **Compact page header.** Title at the title size, a medium icon tile, medium block padding. Saved-view tabs are one step taller.
- **Search and date inputs are outlined**, not tonal fills.
- **Filters that pick a slice of one list are a segmented control in the toolbar** (Events: All, Upcoming, Past with counts), not a row of view tabs. 
- **A lone saved view is not a tab.** With only "All", the view strip is hidden and its actions menu sits next to Filter and Customize.
- **Top-bar search hint is a vertical carousel, one hint at a time**: the old hint leaves before the next rises in, never overlapping. Hints teach what the palette does (Search workspace, Type > to run a command, Type @ to find a person, Type # to open a record). No caret.
- **Record lists switch Board and Table, never Calendar.** The switch is the labelled Board / Table segmented control on every list. Events' board groups by stage (On now, Upcoming, Past), its cards are not draggable because the stage comes from the dates, and the All / Upcoming / Past filter shows only in Table.
- **Loading shimmer covers the page header.** Every page with a header loads into a skeleton of its masthead (icon tile, title, count, actions), its tabs and toolbar, then the body's own shape (table, board, inbox). Bars shimmer in step; Home and chats keep their outline.
- **Board corners are concentric.** The lane clips its header wash to its own squircle; cards inside are the lane radius minus the 8px inset.
- **Money on a board card is a tag**: a success-tonal chip in tabular figures (Events cost and pipeline, Deals amount).
- **A card's next step is 1 line**: "Next step" as a meta label, then the step, truncated.
- **Connectors.** Clusters keep a toned edge but only a wash from the top that fades into the plain surface. Connected is 1 grid (no Team and Personal split) and its status is a subtle green pill with a softly pulsing dot. Connect and Reconnect are solid buttons. Every tag on the page is a pill with no stroke. Logos draw at the tile's size. The filter bar pins under the header like every section toolbar.
- **Every tag in the app is a pill with no stroke.** The base tag, card status tags, deal stages, table pills, page tags (Agents, Blocks, Knowledge), money and date chips and menu tags are fully rounded; the tonal fill carries the meaning.
- **A colour-coded value explains itself on hover.** Deal close dates show a tooltip with the date, how far off or overdue it is, and what to do (red: past and still open; amber: within 30 days).
- **No decorative dots before lane names.** The title and count say enough.
- **Empty board lanes say what is missing and what to do**: the object's icon on a round tonal tile, "No people in Champion", and "Drag a card here to move it to Champion" (or when records will appear, if cards cannot move).
- **Every colour-coded value on a board explains itself on hover**: health, tier, stance, lead and attendance status say what the value means; the ICP fit meter gives its score and the 85 / 60 bands; money tags say what the figure is.
- **Scrolling never hides or delays content.** No tall sticky fades over content (Home's bottom fade is a 40px hint), and no backdrop blur on large scrolling panels.
- **First run hand-holds.** The setup card says which step this is ("Step 1 of 5"), shows real logos with what each choice costs, and the 3 beats that follow (you connect, Raya checks, you approve). It always has an X; hiding it never loses progress.
- **Setup progress lives in the top bar, not on Home**: a pill tag with a small ring ("Setup 0/5") beside the avatar. No progress ring on the avatar itself: the tag says it once. No "Getting started" button under the Home card.
- **Pending setup reads as a warning**: the Setup tag is warning-toned and sized like the tonal top-bar buttons (same height, same radius).

- **Home suggestions depend on the day.** Empty Home shows the 4 Ask Raya sidebar grid cards under the ask box; once Your day has items, they shrink back to short chips. In a card line the fact (first sentence) reads brighter than the hint.
- **Sign-in is one centred card**: Raya character and wordmark inside, no story text, a larger corner radius, an animated soft green aura behind the whole page. The Start free / Sign in segment uses a subtle moving brand gradient, never a solid fill that competes with the Google button.
- **The boot screen ("Setting things up") is a plain page**, no background effects.
- **Say "human in the loop".** Principles, trust copy and talk material use it: agents suggest, a person approves every change and send. No switch takes the human out of the loop.
- **Explain Raya without "AI" first.** Lead with what it does (event leads and emails become records, follow-ups drafted for approval) and who it is for (mid-market and enterprise SaaS teams that sell at events), as raya.works does.

- **Start here leads with what the founder asked for**: product understanding in one minute (5 rows, detail on demand), then why NN/g (who they are, why we use them), then each principle as What it is / How we use it / Trade-off / Shapes the brand, then competitors beyond the PRD's three (sourced, with weak spots), then vision (Now / Next / Later / Always). No on-screen lines that only make sense when spoken.
- **Sign-in background is the green stipple**, softened across the whole page; `?bg=silk` shows the silk waves alternative.
- **Loading uses the mascot.** The boot screen is Raya turning and morphing (CharacterLoader) above 1 line of carousel text with 3 bouncing dots; index.html paints a matching loader before the bundle loads, so there is never an empty page.
- **Foundations header is the mascot plus the RAYA wordmark, then "Foundations"**, not a generic spark icon. Start here has a chapter introducing Raya, the agent mascot.
- **The wordmark is always "Raya"**: capital R, the rest lowercase, in the pixel font everywhere (top bar, sign-in, foundations). Never "RAYA".
- **A saved-view tab must earn its place.** No tab that repeats the board grouping (Tier 1, Champions, Open leads) or a one-click filter (one company); filters do that. AI judgements such as "Lookalike of closed-won" are a violet tag on the card, not a tab. Deals keep time-based views (Closing in 30 days, Renewals in 120 days).
- Boards and tables fill the page width on big screens. Lanes keep a minimum width and grow to share any extra space; on narrow screens they keep the minimum and the board scrolls inside itself (8 Dec 2026).
- AI tags sit beside the record name, not buried in the card body, so they are seen first (Lookalike on company cards) (8 Dec 2026).
- Any tooltip that explains Raya's own judgement (an AI tag, a score) uses the AI tooltip: gradient fill, gradient edge, spark and gradient title. Use `data-tone="ai"` on TooltipContent (8 Dec 2026).
- Automations list has Cards (default) and Table views, like records. Cards reuse the template card. Rare, workspace-wide switches like Pause all live in the ⋯ menu, not up front (8 Dec 2026).
- Automations explain themselves: a dismissible "How automations work" guide on the list (trigger, steps, dry run, publish then approve) and a Build, Test, Publish, Runs bar in the editor that names the next thing to do. An enabled automation reads "On", not "Running" (PRD naming gap) (8 Dec 2026).
- Settings that are set up by chat (Lead routing, Territories, Quotas) explain the concept first, list what exists, and put "Or set it up by asking" at the bottom. Starters are outline buttons on their own row. The ask box is styled the same inside the Settings sheet as in the app (8 Dec 2026).
- AI finds that can be many (deals found in email) open in a side sheet, not a dialog. Each find is an AI card: header (who, when), What we found (the evidence), Raya suggests (spec list), then Not a deal and Create deal. Closing the banner collapses it to a small "Raya found N" AI chip beside Filter so it is never lost (8 Dec 2026).
- Board cards: a 6-dot grip (hover) says the card drags; a checkbox selects it. Press and hold (450 ms, mouse) also selects. Once anything is selected, every card shows its checkbox and a click selects instead of opening. The card ⋯ menu is Open in side panel, Open full record, Select, each with an icon; no "Move to stage" list, since moving is a drag or M (8 Dec 2026).
- Ask Raya is a glass ask box docked at the bottom centre, not a top-bar button. Short by default, it widens on focus. The hint changes per page (and names the open record). The mic turns into a send button once there is text; sending opens the side chat (8 Dec 2026).
- Every board card has the same head row: grip (solid dots, on hover), checkbox, title, then at the right end a tonal "Open" that always opens the full record, and a ⋯ menu with Quick view (side panel) and Select. All of it lines up with the first line of the title. One shared component (CardHeadActions) so new boards get it for free (8 Dec 2026).
- Anything with a status flow (deals, leads, events, any object with a status or stage) opens on the Board by default, with Board selected. Table is the second view (8 Dec 2026).
- New record forms: an amount is a typed box with its currency as a prefix, ₹ by default and switchable ($, €, £); the deal keeps its currency and its card shows it. A company is a search box that can create the company on the spot ("Create “Name”") (8 Dec 2026).
- The Ask box wears the AI look: a 1 px agent-gradient stroke turning slowly, a faint agent tint over the glass, and an inner smoky glow (the home composer's) that rises on focus. Placeholder text is a step smaller than typed text so the whole hint fits (8 Dec 2026).
- The full deal page is minimal: title row, then a stage path (every stage as a step, the current one coloured; click a step to move the deal, gates still apply) with "Step N of 5, closes in N days", then 4 quiet facts (Amount, Close date, Next step, Owner) with no boxes. Raya's read is 1 AI card: verdict chip, how sure, 1 line on why, the next step with "Make it the next step", the reasoning folded, and where the deal came from as a footer. Never repeat the same sentence twice (8 Dec 2026).
- Nothing hides behind the floating Ask box: every page scroll (and boards that scroll on their own) ends with a clear band the height of the box, so the last item always scrolls above it (8 Dec 2026).
- Every record page follows the deal page: title row, a status path where the record has a flow (leads: New, Contacted, Qualified, Converted; Converted runs Convert to deal; Unqualified shows on the right), quiet key facts with no boxes, and Raya's card in the AI look (tint, edge, spark, gradient title). No section repeats the header: the person and lead Summary list is gone (its facts sit under "How Raya got here"), and the company strip drops Tier because the chip shows it. One shared StagePath component (8 Dec 2026).
- The floating Ask box has a + to attach files (up to 5). Each file shows as a removable chip in the box, Send lights up even with no text, and the files open in the side chat with the question (8 Dec 2026).
- Search (⌘K) opens on Pages first, like the live build: every page with its shortcut, then page actions, Recent, Your drafts and commands. Typing still searches everything (8 Dec 2026).
- Deals: Sales cycle is a button in the page header beside Review, not hidden in the ⋯ menu (8 Dec 2026).
- Leads and people carry a score, 0 to 100, as the PRD and the live build show it: Fit out of 50 (company ICP fit, size, seniority; unknown counts half) plus Engagement out of 50 (replies, meetings, website form; halves every 14 days; 30 quiet days cost 5). MQL ready at 60. The record page shows a Score card with both parts and "Why this score", whose signed lines add up exactly to the score, with the rules version. Mark as MQL sets Lifecycle stage and is always the person's call. Leads and People tables show Score right after Name, and it can be filtered and sorted (8 Dec 2026).
- Apps, not Artifacts: the PRD renamed Artifacts to Apps (docs/prd/apps.md, "was Artifacts, before that Reports") and the live build shows Apps. Apps sits at the top of the sidebar under Home, opens at #/apps (old #/artifacts links still work), and the page starts with "Make something new": Dashboard, Scorecard (made at once, no AI cost) and Brief. Every visible "artifact" word reads "app" (8 Dec 2026).
- The Ask box keeps + (attach) and the mic together at the right, each on its own tonal round fill (mic in the AI tint, solid icon), like the home composer. Send replaces the mic once there is text (8 Dec 2026).
- Record pages (company, person, lead): the name and its subtext lead the page in 1 row, with back as an icon beside the name and the "1 / 8" pager at the right of the same row. The key facts sit under it in 1 bordered profile card (like the HMS patient card). Raya's card and the Score card use the plain card surface and border with a thin AI gradient line on top, no purple wash; tags are real pills with readable contrast, and the Next step sits in a lightly tinted, bordered box (8 Dec 2026).
- Apps page: no "Make something new" row and no apps made in your name on first visit. Tabs are All, Created by me, Shared with me and Templates (every recipe plus the scorecard, each with "Use template"). Empty state offers New app and Browse templates. The title row, tabs and toolbar stay pinned while the list scrolls. Each app card has a real Open arrow button at the right of its heading and a ⋯ menu (Open, Download, Copy link, Delete); who can open it is a quiet tag at the bottom right (8 Dec 2026).
- Every "Open" CTA (board cards, app cards, automations) is tonal neutral, never green, with a right arrow after it (8 Dec 2026).
- The Ask box + and mic sit on clearly visible fills (neutral for +, AI tint for mic); never use the undefined --tonal-bg token (8 Dec 2026).
- An open app has a 1-row header like the record pages: back icon, title and facts, then Refresh data, Download and Share as buttons; Copy link, Details and Delete in ⋯. Page headers show up to 2 actions as buttons beside the primary (8 Dec 2026).
- Meetings is its own Records item in the sidebar (after Events), like the live build, not folded under Home or Events (8 Dec 2026).
- Chat-first thread shell (9 Dec 2026, review call): the old shell is scrapped for a Claude / Codex-style one. Threads are the core. Sidebar: New thread, Search (⌘K), Inbox, then Projects, Artifacts, Plugins, Records, then Running (live spinner) and Threads grouped by day (Today, Yesterday, Previous 7 days, Previous 30 days, Older) with rename and delete on hover. Collapses to an icon rail (⌘.), a drawer on phones. The old shell stays behind ?shell=legacy (kept per browser; ?shell=thread returns). Plan: docs/chat-first-shell-plan.md (9 Dec 2026).
- Icons in the new shell are Lucide line icons at 1.75 stroke, imported only through src/components/icons/line.ts (9 Dec 2026).
- Projects (Claude-style): a project groups threads under shared instructions; created by answering "What are you working on?" and "What are you trying to achieve?" (9 Dec 2026).
- Inputs (9 Dec 2026, client): the chat composer keeps its soft 22px curve (--raya-radius-composer); every other single-line input, search field and select is fully rounded (--radius-pill). Note --radius-full is not defined at runtime; use --radius-pill.
- No effort picker (Auto, Fast, Deep) in the composer (9 Dec 2026): one input, Raya decides how deep to go. Research in the + menu is the only explicit "go deeper" switch.
- Home in the thread shell does not show the "Pick up where you left off" band: recent threads live in the sidebar, as in Claude (9 Dec 2026).
- Thread-shell home (9 Dec 2026): greeting, composer and up to 4 neutral starter chips that follow what is connected (nothing connected: connect CRM, connect email and calendar, import a list, ask what Raya does). Your day is not on the home; it lives in Inbox.
- Thread shell (9 Dec 2026, client round 3): dark-mode buttons are whitish (solid = white fill, tonal = white wash), not green; agent-card Approve stays green. Thread header is back + title + ⋯ only (no character, status pill or quick buttons). Sidebar foot is the avatar only; setup lives in the profile menu and reopens the onboarding thread. Composer text, placeholder and + share one left edge.
- No sharp corners anywhere (9 Dec 2026, client). The Tailwind --radius-* tokens are not emitted at runtime; thread-shell.css defines them on :root:has([data-thread-shell]) (6/8/10/12/16/20/9999). Never ship a radius that resolves to 0.
- Onboarding is a real chat (9 Dec 2026, plan A): a new workspace lands in a "Getting started" thread (chat.kind 'onboarding'), pinned atop the sidebar with its setup ring; Raya's lines stream word by word; the composer answers the open step; finishing closes setup and the thread stays as an ordinary chat. The home never renders onboarding inline.
- Onboarding fallbacks (9 Dec 2026, plan B): every branch ends in a next action. No CRM offers email, import or a typed deal; nothing connected offers Import or Sample data (always labelled Sample, one click to remove); admin approval drafts a request and the thread goes on; a failed or cancelled sign-in stays in its card with Try again. The setup ring counts only real outcomes, so skipped steps keep nudging.
- Rich agent blocks (9 Dec 2026, plan C): connect, import and teammate are agent blocks rendered from JSON (rich-blocks.jsx), with every state reachable from data. Per-tool permissions use Claude's three levels (Always allow, Needs approval, Never). Import never saves before the user presses Import, and every import has Undo.
- 2026-12-09: Agent chart blocks use neutral ink only (one measure each, no series colours), a source line under every chart, and HTML labels over a stretched SVG line so text stays at text size.
- 2026-12-09: Thread shell record lists: Table default, one vertical ⋮ (Table/Board, Customize, view actions), search alone on the left, Filter visible; no heading icons; Records sidebar group with icons; footer setup strip + named profile; onboarding v2 = no pre-made thread, chips always present (docs/onboarding-script.md); agent opens beside any page, chat left of the page (plan L).
- Setup ring is warning orange in the thread shell (9 Dec 2026, client): --warning-500 dark, --warning-600 light, on footer strip, rail, pinned row and menu.
- 2026-12-09 (fifth session, client): side panels follow docs/side-panel-headers.md (tonal icon actions, one tonal labelled action, solid × beside a thread). Skip CTAs are warning tonal. Upload/paste/copy icons stay linear; card and row tiles are bulk. Charts use the validated --viz-1..5 categorical palette (no violet), with legends, hover and a table. Stop and Pause change a running card's state, never fold it. Each reply shows the face of the agent doing the work. New users get a step-by-step Showcase tour with next-step pills; repeat users see the use cases as ordinary threads. Segmented controls: padded track, raised selected pill. Connectors always show their real logos; toggles sit on the right.
