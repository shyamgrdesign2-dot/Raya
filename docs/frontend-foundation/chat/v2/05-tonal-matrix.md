# 05. Chat v2 tonal colour matrix

[Current chat architecture](10-card-architecture.md) governs the generated card chrome, five-column field tables, composer controls, welcome and gallery.

Owner: chat v2, colour and states. Date: 7 Dec 2026. Branch: `Shyam_Design`. Status: spec, binding for the chat build. Nothing under `src/`, `tests/` or config was touched.

Every color resolves to the final v4.2.1 palette. The matrix keeps 52 components and 430 state rows. Values, WCAG ratios and APCA Lc are generated from the palette. The calculation composites translucent colors against their backdrop and checks every gradient stop. The contrast checker found zero failures across the specified WCAG text, icon and boundary checks. APCA values are recorded for design review.

## 1. The tonal discipline

### 1.1 Seven hues, one meaning each

| Hue | Means | Never used for |
|---|---|---|
| **neutral** (cool slate) | structure, the person's own content, quiet controls, stopped, skipped, queued, offline | status that needs attention |
| **brand** (Raya green) | the primary action and the person's selection; Raya's own records as a citation type | success (success has its own emerald), decoration |
| **ai** (berry, violet, blue gradient) | anything Raya made, proposes, is doing, or that invokes Raya: suggestion chips, AI actions, provenance, the working ring, AI-proposed values, skills, the Agent mode | confirmed data, navigation, status of non-AI work, charts, page tints |
| **success** (emerald) | done and applied, as a badge, a tick or a dot with a word | filled buttons (a green fill is always an action) |
| **warning** (amber) | waiting on you, conflicts, partial results, near limits | meetings or calls (those use teal) |
| **error** (rose and crimson) | failed, destructive, blocked | dislike, rejected (a choice, not a failure), stopped |
| **action** (info blue) | links, "Create new" rows, scope (what the chat is about), email as a source type | AI (AI has its own three-stop gradient) |

Source-type tints for citations add two derived tints: **meeting** (teal, `--chart-4`) and **file** (clay, `--chart-5`). Web uses neutral, CRM records use brand, email uses action blue.

### 1.2 Roles inside a hue

Every hue has the same roles, tuned separately for light and dark (dark values are never a light value reused, except where the palette itself gives one value for both, such as `--success-600` as an edge). Neutral roles follow the v4.2.1 scale: `subtle` is the quiet surface hover (`--accent` light, `--muted` dark), `soft` the tonal fill for chips, tags and tiles (`--muted` light, `--selected` dark), so the order of lightness is monotonic in both modes:

| Role | Job | Contrast it must meet |
|---|---|---|
| `subtle` | the wash: inline banners, row tints, card header bands, tonal button rest | none on its own (decorative); text on it 4.5:1 |
| `soft` | chips and tags, tonal hover | text on it 4.5:1 |
| `soft-hover` | chip hover and pressed icon buttons | text on it only for neutral, brand, ai and warning (success, error and action fall under 4.5:1 here, so their hovers use `soft`) |
| `line` | tag stroke one step from the fill (rule 13), hairlines in hue | decorative |
| `edge` | the boundary of anything clickable that is not solid: tonal buttons, AI chips, approval toggles | 3:1 on card and canvas, both modes |
| `wash` (ai only) | `--ai-gradient-fill` for AI chips, AI actions and the AI card band | text on it 4.5:1 at every stop |
| `solid` | dots, glyphs, rings, determinate progress | 3:1 on card and canvas |
| `fg` | text in hue | 4.5:1 on card, subtle and soft |
| `fg-grad` (ai only) | `--ai-gradient-text`, labels 12px/700 and up only | 4.5:1 at every stop |
| `fill`, `fill-hover`, `on-fill` | solid controls | on-fill 4.5:1 on fill and fill-hover; fill 3:1 on the surface at rest |

### 1.3 Rules (testable)

1. **Tone carries meaning, never decoration.** A component may change hue only when its state changes meaning. Hover and press change tone step (subtle to soft to soft-hover), never hue.
2. **One step per interaction.** Rest, hover, pressed move one tonal step each (subtle, soft, soft-hover, or fill, fill-hover). Pressed also scales 0.94 to 0.97, so state is never colour alone.
3. **Text is ink unless the text is the state.** Data (values, names, prose) stays `--foreground` on every tint. Only labels that *are* the state (status chips, receipts, link text) take `fg` in hue.
4. **Clickable means an edge or a fill at 3:1.** Tonal buttons, AI chips, approval toggles and the provenance tag carry an `edge` (or the AI gradient) at 3:1 or better. Static tags never get an edge and never react to hover (01 principle 7), so the two never look alike.
5. **AI wears the gradient only where it acts or proposes.** Stroke (1px chips, 1px cards and the composer), wash (chips, AI actions, card band) or gradient text (12px/700 and up). Once a person edits or approves, the AI treatment leaves (Carbon AI presence, ref 4.4).
6. **One focus ring everywhere.** `--ring` 2px at 2px offset, following the element's radius, on every hue, including AI controls (USER-RULES 18). It measures 6.25:1 on light card and 8.22:1 on dark card.
7. **Success is a badge, brand is a button.** A green fill always means "press me"; success shows as an emerald soft chip, a tick or a dot with a word.
8. **Status never by colour alone.** Every state chip has a glyph and a word; every dot sits next to its word; every flagged value has an arrow glyph.
9. **Dark is tuned, not inverted.** Dark fills sit near L 0.5 with off-white text; dots, rings and hue text are lighter (L 0.7 to 0.86). The places where a light pattern would fail in dark are fixed in the tokens: the solid brand fill uses `--green-600` in dark (3.43:1 on the dark chat card, where the palette's dark `--primary` is under 3:1), and the AI and error solid fills keep their edge stroke in dark (each under 3:1 alone).
10. **APCA as a readability floor.** Body prose and data reach Lc 75 or more; labels and hue text Lc 60 or more. The one exception in the whole matrix is the dark file citation chip (clay on clay wash, Lc 58 at 7.3:1), which is set in 12px/600 and always carries its document glyph; every other text pair clears Lc 60 in both modes.

## 2. Elevation and tint

| Layer | Palette source | Separation |
|---|---|---|
| Thread | Page uses `--background`. Docked thread uses `--card`. | Vertical rhythm and a single reading column |
| Generated card | `--card` or `--surface-raised` where the layout needs elevation. | 1px semantic or AI edge with a faded side midpoint |
| Card header | A faint card-level AI wash or a faint neutral surface. | Hairline at the body edge |
| Card footer | Same quiet surface as the body. Provenance and source count appear once here. | Hairline at the body edge |
| Menus and hover cards | `--popover` with a hairline and local shadow. | Visible surface and pointer at the trigger |
| Tooltip | Inverse in light, raised in dark. | 8px gap and a 12 × 6px pointer |
| Recording bar | `--muted` with audio and semantic indicators. | Recording status, elapsed time and controls |

## 3. Tone ramp (component tier)

| Token | Role | Light: source | Light | Dark: source | Dark |
|---|---|---|---|---|---|
| `--tone-neutral-subtle` | wash: banners, row tints, header bands, tonal button rest | `--accent` | #FAFAFB | `--muted` | #262626 |
| `--tone-neutral-soft` | chip and tag fill, tonal hover | `--muted` | #F1F1F5 | `--selected` | #2E2E2E |
| `--tone-neutral-soft-hover` | chip hover, icon button pressed (text only on neutral, brand, ai, warning) | `--muted-line` | #E2E2EA | `--border` | rgb(255 255 255 / 0.10) |
| `--tone-neutral-line` | tag stroke, hairlines in hue (decorative) | `--muted-line` | #E2E2EA | `--muted-line` | #333333 |
| `--tone-neutral-edge` | interactive boundary, at least 3:1 on card and canvas | `--control-line` | #717179 | `--control-line` | #A1A1A1 |
| `--tone-neutral-solid` | dots, glyphs, rings, at least 3:1 | `--foreground-tertiary` | #717179 | `--foreground-tertiary` | #A1A1A1 |
| `--tone-neutral-fg` | text in hue, at least 4.5:1 on subtle, soft and card | `--muted-foreground` | #545460 | `--muted-foreground` | #B7B7B7 |
| `--tone-neutral-fill` | solid control fill | `--surface-inverse` | #171725 | `--surface-inverse` | #FAFAFA |
| `--tone-neutral-fill-hover` | solid control hover | `--neutral-800` | #2C2C35 | `--neutral-d-body` | #E5E5E5 |
| `--tone-neutral-on-fill` | text and glyph on fill | `--surface-inverse-foreground` | #FAFAFB | `--surface-inverse-foreground` | #0A0A0A |
| `--tone-brand-subtle` | wash: banners, row tints, header bands, tonal button rest | `--brand-soft` | #E7FCED | `--brand-soft` | #142C1A |
| `--tone-brand-soft` | chip and tag fill, tonal hover | `--green-100` | #CDF9DA | `--green-d-subtle-hover` | #183620 |
| `--tone-brand-soft-hover` | chip hover, icon button pressed (text only on neutral, brand, ai, warning) | `--brand-line` | #A3F1B0 | `--green-d-border` | #2C4F31 |
| `--tone-brand-line` | tag stroke, hairlines in hue (decorative) | `--brand-line` | #A3F1B0 | `--brand-line` | #2C4F31 |
| `--tone-brand-edge` | interactive boundary, at least 3:1 on card and canvas | `--brand-solid` | #098630 | `--green-d-fill-hover` | #458450 |
| `--tone-brand-solid` | dots, glyphs, rings, at least 3:1 | `--brand-solid` | #098630 | `--brand-solid` | #84D799 |
| `--tone-brand-fg` | text in hue, at least 4.5:1 on subtle, soft and card | `--brand-fg` | #097028 | `--brand-fg` | #95E3A8 |
| `--tone-brand-fill` | solid control fill | `--primary` | #097028 | `--green-600` | #098630 |
| `--tone-brand-fill-hover` | solid control hover | `--primary-hover` | #075B22 | `--primary` | #0D762F |
| `--tone-brand-on-fill` | text and glyph on fill | `--primary-foreground` | #FFFFFF | `--neutral-0` | #FFFFFF |
| `--tone-ai-subtle` | wash: banners, row tints, header bands, tonal button rest | `--ai-bg-subtle` | #F8F0FF | `--ai-bg-subtle` | #2F1E3A |
| `--tone-ai-soft` | chip and tag fill, tonal hover | `--ai-bg-subtle-hover` | #F4E7FF | `--ai-bg-subtle-hover` | #3A2649 |
| `--tone-ai-soft-hover` | chip hover, icon button pressed (text only on neutral, brand, ai, warning) | `--ai-border` | #E1C9F8 | `--ai-border` | #5E3B75 |
| `--tone-ai-line` | tag stroke, hairlines in hue (decorative) | `--ai-border` | #E1C9F8 | `--ai-border` | #5E3B75 |
| `--tone-ai-edge` | interactive boundary, at least 3:1 on card and canvas | `--ai-gradient` | `linear-gradient(118deg in oklch, #B9417F 0%, #7F3CBA 46%, #437FD7 100%)` | `--ai-gradient` | `linear-gradient(118deg in oklch, #F588BB 0%, #BB9FDB 46%, #8EB0E2 100%)` |
| `--tone-ai-wash` | AI gradient fill (AI chips, AI band) | `--ai-gradient-fill` | `linear-gradient(118deg in oklch, #FFF0F6 0%, #F4F0FF 46%, #EBF3FF 100%)` | `--ai-gradient-fill` | `linear-gradient(118deg in oklch, #3A1D2A 0%, #291E3E 46%, #112542 100%)` |
| `--tone-ai-solid` | dots, glyphs, rings, at least 3:1 | `--ai-solid` | #863CC1 | `--ai-solid` | #EF8ED4 |
| `--tone-ai-fg` | text in hue, at least 4.5:1 on subtle, soft and card | `--ai-fg` | #702E92 | `--ai-fg` | #E7BCF1 |
| `--tone-ai-fg-grad` | AI gradient text, 12px/700 and up | `--ai-gradient-text` | `linear-gradient(100deg in oklch, #952F74 0%, #652D91 46%, #5A33A3 100%)` | `--ai-gradient-text` | `linear-gradient(100deg in oklch, #FEB0D1 0%, #CCB6FD 46%, #ABCDFF 100%)` |
| `--tone-ai-fill` | solid control fill | `--ai-fill` | #8237B8 | `--ai-fill` | #7D3A9C |
| `--tone-ai-fill-hover` | solid control hover | `--ai-fill-hover` | #702D92 | `--ai-fill-hover` | #67378D |
| `--tone-ai-on-fill` | text and glyph on fill | `--ai-on-fill` | #FFFFFF | `--ai-on-fill` | #FAFAFA |
| `--tone-success-subtle` | wash: banners, row tints, header bands, tonal button rest | `--success-50` | #ECFDF5 | `--success-d-subtle` | #0E2E21 |
| `--tone-success-soft` | chip and tag fill, tonal hover | `--success-100` | #D1FAE5 | `--success-d-subtle-hover` | #0F3728 |
| `--tone-success-soft-hover` | chip hover, icon button pressed (text only on neutral, brand, ai, warning) | `--success-200` | #A7F3D0 | `--success-d-border` | #18573F |
| `--tone-success-line` | tag stroke, hairlines in hue (decorative) | `--success-line` | #A7F3D0 | `--success-line` | #18573F |
| `--tone-success-edge` | interactive boundary, at least 3:1 on card and canvas | `--success-600` | #059669 | `--success-600` | #059669 |
| `--tone-success-solid` | dots, glyphs, rings, at least 3:1 | `--success-solid` | #059669 | `--success-solid` | #60D8A7 |
| `--tone-success-fg` | text in hue, at least 4.5:1 on subtle, soft and card | `--success-soft-foreground` | #047857 | `--success-soft-foreground` | #89E4BB |
| `--tone-success-fill` | solid control fill | `--success` | #047857 | `--success` | #067553 |
| `--tone-success-fill-hover` | solid control hover | `--success-hover` | #065F46 | `--success-hover` | #006748 |
| `--tone-success-on-fill` | text and glyph on fill | `--success-foreground` | #FFFFFF | `--success-foreground` | #FAFAFA |
| `--tone-warning-subtle` | wash: banners, row tints, header bands, tonal button rest | `--warning-soft` | #FFFBEB | `--warning-soft` | #35220C |
| `--tone-warning-soft` | chip and tag fill, tonal hover | `--warning-100` | #FEF3C7 | `--warning-d-subtle-hover` | #41290D |
| `--tone-warning-soft-hover` | chip hover, icon button pressed (text only on neutral, brand, ai, warning) | `--warning-line` | #FDE68A | `--warning-line` | #664111 |
| `--tone-warning-line` | tag stroke, hairlines in hue (decorative) | `--warning-line` | #FDE68A | `--warning-line` | #664111 |
| `--tone-warning-edge` | interactive boundary, at least 3:1 on card and canvas | `--warning-solid` | #B45309 | `--warning-600` | #D97706 |
| `--tone-warning-solid` | dots, glyphs, rings, at least 3:1 | `--warning-solid` | #B45309 | `--warning-solid` | #F3AA36 |
| `--tone-warning-fg` | text in hue, at least 4.5:1 on subtle, soft and card | `--warning-soft-foreground` | #92400E | `--warning-soft-foreground` | #F7C56D |
| `--tone-warning-fill` | solid control fill | `--warning` | #FBBF24 | `--warning` | #FCA942 |
| `--tone-warning-fill-hover` | solid control hover | `--warning-hover` | #FCD34D | `--warning-hover` | #FFC07A |
| `--tone-warning-on-fill` | text and glyph on fill | `--warning-foreground` | #171725 | `--warning-foreground` | #0A0A0A |
| `--tone-error-subtle` | wash: banners, row tints, header bands, tonal button rest | `--destructive-soft` | #FFF1F2 | `--destructive-soft` | #3F191C |
| `--tone-error-soft` | chip and tag fill, tonal hover | `--error-100` | #FFE4E6 | `--error-d-subtle-hover` | #4D1E21 |
| `--tone-error-soft-hover` | chip hover, icon button pressed (text only on neutral, brand, ai, warning) | `--destructive-line` | #FECDD3 | `--destructive-line` | #773035 |
| `--tone-error-line` | tag stroke, hairlines in hue (decorative) | `--destructive-line` | #FECDD3 | `--destructive-line` | #773035 |
| `--tone-error-edge` | interactive boundary, at least 3:1 on card and canvas | `--destructive-solid` | #E11D48 | `--error-500` | #E11D48 |
| `--tone-error-solid` | dots, glyphs, rings, at least 3:1 | `--destructive-solid` | #E11D48 | `--destructive-solid` | #F77D84 |
| `--tone-error-fg` | text in hue, at least 4.5:1 on subtle, soft and card | `--destructive-soft-foreground` | #C8102E | `--destructive-soft-foreground` | #FCABAF |
| `--tone-error-fill` | solid control fill | `--destructive` | #C8102E | `--destructive` | #AF283D |
| `--tone-error-fill-hover` | solid control hover | `--destructive-hover` | #9F1239 | `--destructive-hover` | #9F1430 |
| `--tone-error-on-fill` | text and glyph on fill | `--destructive-foreground` | #FFFFFF | `--destructive-foreground` | #FAFAFA |
| `--tone-action-subtle` | wash: banners, row tints, header bands, tonal button rest | `--info-soft` | #EEEEFF | `--info-soft` | #202344 |
| `--tone-action-soft` | chip and tag fill, tonal hover | `--info-100` | #D8D8FA | `--info-d-subtle-hover` | #272A52 |
| `--tone-action-soft-hover` | chip hover, icon button pressed (text only on neutral, brand, ai, warning) | `--info-line` | #B5B4F2 | `--info-line` | #3F437F |
| `--tone-action-line` | tag stroke, hairlines in hue (decorative) | `--info-line` | #B5B4F2 | `--info-line` | #3F437F |
| `--tone-action-edge` | interactive boundary, at least 3:1 on card and canvas | `--info-ring` | #4B4AD5 | `--info-400` | #6C6BDE |
| `--tone-action-solid` | dots, glyphs, rings, at least 3:1 | `--info-ring` | #4B4AD5 | `--info-solid` | #99A3F6 |
| `--tone-action-fg` | text in hue, at least 4.5:1 on subtle, soft and card | `--info-soft-foreground` | #3C3BB5 | `--info-soft-foreground` | #BBC3F8 |
| `--tone-action-fill` | solid control fill | `--info` | #3C3BB5 | `--info` | #5255B6 |
| `--tone-action-fill-hover` | solid control hover | `--info-hover` | #2E2D96 | `--info-hover` | #4648A7 |
| `--tone-action-on-fill` | text and glyph on fill | `--info-foreground` | #FFFFFF | `--info-foreground` | #FAFAFA |
| `--src-meeting-subtle` | citation tint | `color-mix(in srgb, var(--chart-4) 8%, var(--card))` | #EEF3F3 | `color-mix(in srgb, var(--chart-4) 12%, var(--card))` | #282D2D |
| `--src-meeting-line` | citation tint | `color-mix(in srgb, var(--chart-4) 32%, var(--card))` | #BBCFD0 | `color-mix(in srgb, var(--chart-4) 38%, var(--card))` | #4E5D5D |
| `--src-meeting-fg` | citation tint | `--chart-4` | #2C686D | `--chart-4` | #A7CECF |
| `--src-file-subtle` | citation tint | `color-mix(in srgb, var(--chart-5) 8%, var(--card))` | #F4F0EF | `color-mix(in srgb, var(--chart-5) 7%, var(--card))` | #252121 |
| `--src-file-line` | citation tint | `color-mix(in srgb, var(--chart-5) 30%, var(--card))` | #D5C8C4 | `color-mix(in srgb, var(--chart-5) 38%, var(--card))` | #614E4B |
| `--src-file-fg` | citation tint | `--chart-5` | #724639 | `--chart-5` | #D9A7A0 |

## 4. Ramp proof (WCAG ratio, light / dark)

| Hue | fg on card | fg on subtle | fg on soft | solid on card | edge on card | on-fill on fill | fill on card |
|---|---|---|---|---|---|---|---|
| neutral | 7.46 / 7.55 | 7.15 / 7.55 | 6.62 / 6.77 | 4.84 / 5.86 | 4.84 / 5.86 | 17.0 / 19.0 | 17.7 / 14.5 |
| brand | 6.25 / 9.97 | 5.82 / 9.84 | 5.40 / 8.71 | 4.70 / 8.76 | 4.70 / 3.36 | 6.25 / 4.70 | 6.25 / 3.22 |
| ai | 8.42 / 9.27 | 7.58 / 9.40 | 7.10 / 8.28 | 6.12 / 6.84 | 4.00 / 6.55 | 6.59 / 6.80 | 6.59 / 2.13 |
| success | 5.48 / 10.0 | 5.21 / 9.70 | 4.84 / 8.69 | 3.77 / 8.56 | 3.77 / 4.02 | 5.48 / 5.47 | 5.48 / 2.65 |
| warning | 7.09 / 9.49 | 6.84 / 9.50 | 6.37 / 8.50 | 5.02 / 7.65 | 5.02 / 4.75 | 10.6 / 10.3 | 1.67 / 7.85 |
| error | 5.88 / 8.35 | 5.36 / 8.47 | 4.90 / 7.60 | 4.70 / 5.92 | 4.70 / 3.22 | 5.88 / 6.30 | 5.88 / 2.30 |
| action | 8.45 / 8.85 | 7.37 / 8.86 | 6.09 / 7.97 | 6.48 / 6.43 | 6.48 / 3.46 | 8.45 / 6.04 | 8.45 / 2.40 |

## 5. Component by state matrix

### M1. User message bubble

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default (sent) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 1.13 / 1.32 | Soft neutral fill marks "you" without a border; the agent turn has no container, so the two never read alike (01 §1.12 Claude rhythm). |
| Hover | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.13 / 1.32 | Bubble does not change; Edit and Copy fade in below it as linear icon buttons (rule 15: actions on hover only). |
| Focus-visible | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | edge 6.25 / 9.14 | Bubbles are focusable for Edit (Up arrow); one 2px ring with 2px offset follows the 16px radius (rule 18). |
| Editing (active) | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.84 / 6.94 | Turns into an input on the card surface with the control-line border so it reads as editable, not as a message. |
| Queued "Sends next" | `chat-canvas`<br>#FFFFFF / #171717 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 9.45 / 14.2<br>Lc 92 / 90 | icon 7.46 / 8.94<br>edge 4.84 / 6.94 | Dashed control-line outline and no fill: present but not sent yet (03 T1). The dash and the "Sends next" tag carry it, not colour. |
| Steer "Added to this run" | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 8.39 / 10.8<br>Lc 84 / 86 | icon 5.43 / 6.14<br>deco 1.13 / 1.32 | Same bubble plus an AI status tag below; the tag, not the bubble, says Raya folded it into the live run. |
| Not sent (failed) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-error-edge`<br>#E11D48 / #E11D48 | `fg`<br>#454551 / #E5E5E5 | `tone-error-solid`<br>#E11D48 / #F77D84 | 8.39 / 10.8<br>Lc 84 / 86 | icon 4.17 / 5.32<br>edge 4.70 / 3.82 | 1px error edge plus "Not sent. Retry" in error-fg below. Text stays ink: the words are fine, the delivery failed. |
| Ask only stamp | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.13 / 1.32 | Neutral "Ask only" tag under the bubble; no colour change (mode is a fact, not a state). |

Coverage: Default: Default (sent). Hover: Hover. Pressed: not applicable (no such state). Focus-visible: Focus-visible. Selected or active: Editing (active). Disabled: Ask only stamp. Loading or working: Queued "Sends next". Success or applied: not applicable (sent is the default; no tick on every bubble). Warning or needs-you: not applicable (a person's message never needs them). Error: Not sent (failed). AI-proposed: Steer "Added to this run". Human-edited: Editing (active). Read-only: Default (sent).

### M2. Agent turn header (one line)

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Working (live status) | none | none | `fg`<br>#454551 / #E5E5E5 | `tone-ai-edge`<br>3 stops | 9.45 / 14.2<br>Lc 92 / 90 | icon 4.00 / 7.76 | Status in full ink 13/500 so it is readable at a glance; the AI ring on the mark, not the text, says Raya is working (ref 1.1 Claude mark, 1.8 Linear plain activity text). |
| Live clock | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | n/a | Geist Mono, muted one step so the verb leads and the number supports (ref 2.5 Codex "Working for"). |
| Waiting on time (rate, external) | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-neutral-solid`<br>#717179 / #A1A1A1 | 7.46 / 8.94<br>Lc 86 / 62 | icon 4.84 / 6.94 | Muted: nothing for you to do; a mono countdown replaces motion (03 T6). |
| Waiting on you | none | none | `tone-warning-fg`<br>#92400E / #F7C56D | `tone-warning-solid`<br>#B45309 / #F3AA36 | 7.09 / 11.2<br>Lc 84 / 75 | icon 5.02 / 9.06 | Amber text plus the amber dot on the mark: the only place the line turns a hue, because it asks for the person (03 §8). |
| Streaming | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-ai-edge`<br>3 stops | 7.46 / 8.94<br>Lc 86 / 62 | icon 4.00 / 7.76 | Status steps back to muted: the words being written are the progress (01 §1.3 Claude; ref 3.5 AI Elements Reasoning). |
| Done, collapsed (receipt) | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-neutral-fg`<br>#545460 / #B7B7B7 | 7.46 / 8.94<br>Lc 86 / 62 | icon 7.46 / 8.94 | "Updated Northstar Bio · 5.7s" in muted with the object in ink 500; quiet, one line (feedback 5; 01 §1.11 Claude collapse, 2.5 Codex receipt). |
| Hover (whole line is the disclosure) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 9.06 / 12.0<br>Lc 89 / 88 | icon 9.06 / 12.0<br>deco 1.04 / 1.18 | A subtle row tint and the chevron chip darkening say the line opens; no underline (it is not a link). |
| Pressed | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 8.39 / 10.8<br>Lc 84 / 86 | icon 8.39 / 10.8<br>deco 1.13 / 1.32 | One step stronger tint for 100ms; the chip scales 0.94 (ref 5 approvals press). |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 14.2<br>Lc 92 / 90 | edge 6.25 / 9.14 | Ring hugs the line button (radius 8), never the whole turn (rule 18, 26). |
| Expanded | `chat-canvas`<br>#FFFFFF / #171717 | none | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 9.45 / 14.2<br>Lc 92 / 90 | icon 9.45 / 14.2<br>deco 1.00 / 1.00 | Text returns to ink while open, chevron rotates 180, chip stays in its hover tone so "open" is visible without colour. |
| Error | none | none | `tone-error-fg`<br>#C8102E / #FCABAF | `tone-error-solid`<br>#E11D48 / #F77D84 | 5.88 / 9.89<br>Lc 77 / 68 | icon 4.70 / 7.02 | Reason sentence in error-fg with the red dot on the mark; no shake (ref 11.4, 11.5). |
| Partial | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-warning-solid`<br>#B45309 / #F3AA36 | 7.46 / 8.94<br>Lc 86 / 62 | icon 5.02 / 9.06 | "3 of 4 done" muted, "Calendar didn't answer" in warning-fg: what worked stays calm, the gap is marked. |
| Stopped | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-neutral-solid`<br>#717179 / #A1A1A1 | 7.46 / 8.94<br>Lc 86 / 62 | icon 4.84 / 6.94 | "Stopped after 2 of 3 steps" in muted; stopped is a choice, not a failure (01 §1.9 Claude stop; ref 11.6 Linear stop). |
| Offline (frozen) | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | 7.46 / 8.94<br>Lc 86 / 62 | icon 4.84 / 6.94 | Ring turns neutral, clock keeps counting with "Last update 14s ago" (03 T15). |

Coverage: Default: Done, collapsed (receipt), Stopped. Hover: Hover (whole line is the disclosure). Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Expanded. Disabled: Offline (frozen). Loading or working: Working (live status), Live clock, Waiting on time (rate, external), Streaming. Success or applied: Done, collapsed (receipt). Warning or needs-you: Waiting on you, Partial. Error: Error. AI-proposed: Working (live status). Human-edited: not applicable (a person cannot edit a turn header). Read-only: Done, collapsed (receipt).

### M3. Working mark (BrandMark + AI ring)

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Rest (Raya identity) | none | none | none | `brand-mark`<br>#04B049 / #7BCA93 | n/a | deco 2.87 / 9.14 | Green logo box, logo-exempt from contrast; the spark is identity, not status (PLAN P4, BrandMark only). |
| Working ring | none | `tone-ai-edge`<br>3 stops | none | `brand-mark`<br>#04B049 / #7BCA93 | n/a | edge 4.00 / 7.76 | The shared Raya loader uses the AI gradient on the 1.4s work cycle. The visible turn label describes the current step. |
| Waiting on you | none | none | none | `tone-warning-solid`<br>#B45309 / #F3AA36 | n/a | edge 5.02 / 9.06 | Spark stops; 6px amber dot top right with a 2px canvas ring (ref 1 pattern "waiting on you"). |
| Done | none | none | none | `brand-mark`<br>#04B049 / #7BCA93 | n/a | deco 2.87 / 9.14 | Ring fades out (opacity 200ms), spark settles; nothing else changes: completion is the motion stopping (01 §1.11). |
| Error | none | none | none | `tone-error-solid`<br>#E11D48 / #F77D84 | n/a | edge 4.70 / 7.02 | Static spark, 6px error dot; the dot always sits next to the reason sentence. |
| Stopped or offline | none | `tone-neutral-edge`<br>#717179 / #A1A1A1 | none | `brand-mark`<br>#04B049 / #7BCA93 | n/a | edge 4.84 / 6.94 | Ring swaps to 1px control-line (neutral) and stays still; offline adds no dot. |

Coverage: Default: Rest (Raya identity). Hover: not applicable (not interactive). Pressed: not applicable (not interactive). Focus-visible: not applicable (not focusable; the turn header is the control). Selected or active: not applicable (n/a). Disabled: Stopped or offline. Loading or working: Working ring. Success or applied: Done. Warning or needs-you: Waiting on you. Error: Error. AI-proposed: Working ring. Human-edited: not applicable (n/a). Read-only: Rest (Raya identity).

### M4. Disclosure chevron chip

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg-muted`<br>#545460 / #B7B7B7 | n/a | icon 6.62 / 6.77<br>deco 1.13 / 1.32 | 20px soft tonal chip with a 12px linear chevron beside the duration: quiet but findable (feedback round 2). Identified by its icon (6.6:1 light, 8.5:1 dark) not its fill. |
| Hover | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.32 | Fill one step deeper and icon to full ink, 100ms. |
| Pressed | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.32 | scale 0.94 for 100ms (ref 5 press). |
| Focus-visible | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>edge 6.25 / 9.14 | Focus lands on the whole line; the chip shows the ring only when the line is too long to ring (narrow panel). |
| Expanded | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.32 | Chevron rotates 180deg (transform, 150ms) and keeps the deeper fill while open. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Expanded. Disabled: not applicable (hidden when there is no detail). Loading or working: not applicable (the chip appears only after completion). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Expanded.

### M5. Status line (rolling live text)

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Live (present tense) | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 14.2<br>Lc 92 / 90 | n/a | Verb plus object ("Reading the Northstar deal"), never a gerund alone. No shimmer (PLAN 2.1); swaps by opacity and 4px translate (ref 1 status line). |
| Count tick | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | n/a | Mono tabular count "12 of 30" one step muted; digits swap, never count up (ref 2 result count). |
| Stall (8s no event) | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | n/a | "Still waiting on Gmail" stays neutral at 8s; at 30s the Stop and Retry buttons appear (ref 11 stall). |
| Done (past tense) | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | n/a | Tense flips "Reading" to "Read" at completion (ref 2.4 Linear tense change). |
| Error | none | none | `tone-error-fg`<br>#C8102E / #FCABAF | none | 5.88 / 9.89<br>Lc 77 / 68 | n/a | Replaced by the reason sentence in error-fg. |

Coverage: Default: Live (present tense). Hover: not applicable (not interactive). Pressed: not applicable (n/a). Focus-visible: not applicable (n/a). Selected or active: not applicable (n/a). Disabled: not applicable (n/a). Loading or working: Live (present tense), Count tick. Success or applied: Done (past tense). Warning or needs-you: Stall (8s no event). Error: Error. AI-proposed: not applicable (the mark carries AI, the text stays ink). Human-edited: not applicable (n/a). Read-only: not applicable (becomes the receipt (M2)).

### M6. Work detail: step rail nodes

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Pending | none | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | edge 4.84 / 6.94 | 8px hollow ring in control-line; future steps are quiet and imperative ("Draft a nudge") (ref 2.2 AI Elements Tool pending). |
| Running | `tone-ai-subtle`<br>#F8F0FF / #2F1E3A | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | `fg`<br>#454551 / #E5E5E5 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 8.50 / 12.2<br>Lc 85 / 88 | icon 5.51 / 6.94<br>edge 6.12 / 8.10 | AI-subtle disc holds the shared 16px work glint. The turn label and step name identify the running action. |
| Done | `tone-success-soft`<br>#D1FAE5 / #0F3728 | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-success-fg`<br>#047857 / #89E4BB | 6.58 / 6.55<br>Lc 77 / 58 | icon 4.84 / 8.69<br>deco 1.13 / 1.36 | Success-soft disc with a tick drawn in success-fg: tonal, not a bare tick (feedback round 2). Label flips to past tense and steps back to muted. |
| Failed | `tone-error-soft`<br>#FFE4E6 / #4D1E21 | none | `fg`<br>#454551 / #E5E5E5 | `tone-error-fg`<br>#C8102E / #FCABAF | 7.87 / 10.9<br>Lc 80 / 86 | icon 4.90 / 7.60<br>deco 1.20 / 1.30 | 16px error-soft disc with an 8px bold cross; label stays ink and gets the reason in error-fg. |
| Skipped | none | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 7.46 / 8.94<br>Lc 86 / 62 | icon 7.46 / 8.94<br>edge 4.84 / 6.94 | Dashed 1px control-line ring with a 8px skip arrow; the word "Skipped" follows the label. |
| Waiting on you | `tone-warning-soft`<br>#FEF3C7 / #41290D | none | `fg`<br>#454551 / #E5E5E5 | `tone-warning-fg`<br>#92400E / #F7C56D | 8.48 / 10.8<br>Lc 84 / 86 | icon 6.37 / 8.50<br>deco 1.11 / 1.32 | 16px warning-soft disc with a user glyph; label ink plus "Needs you" in warning-fg (03 T6 auth, T9). |
| Waiting on time | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 6.62 / 6.77<br>Lc 78 / 59 | icon 6.62 / 6.77<br>deco 1.13 / 1.32 | Neutral disc with a clock glyph and a mono countdown: time, not you (03 T6 rate, external). |
| Stopped | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-neutral-solid`<br>#717179 / #A1A1A1 | 6.62 / 6.77<br>Lc 78 / 59 | icon 4.29 / 5.26<br>deco 1.13 / 1.32 | Neutral disc with a 6px rounded square: halted, nothing failed (03 T14). |
| Connector (future) | none | none | none | `tone-neutral-line`<br>#E2E2EA / #333333 | n/a | deco 1.29 / 1.42 | 2px rail in the neutral line tone; decorative, state is on the node and the word. |
| Connector (done) | none | none | none | `tone-success-line`<br>#A7F3D0 / #18573F | n/a | deco 1.28 / 2.11 | Segment above a finished node fills success-line by scaleY from the top, 200ms (ref 2 steps, transform only). |
| Connector (running) | none | none | none | `tone-ai-line`<br>#E1C9F8 / #5E3B75 | n/a | deco 1.51 / 2.01 | Segment into the running node in ai-line so the eye follows to "now". |

Coverage: Default: Pending, Connector (future). Hover: not applicable (nodes are not targets; the row is (M7)). Pressed: not applicable (n/a). Focus-visible: not applicable (see M7). Selected or active: not applicable (see M7). Disabled: Skipped. Loading or working: Running, Waiting on time. Success or applied: Done, Connector (done). Warning or needs-you: Waiting on you. Error: Failed. AI-proposed: Running, Connector (running). Human-edited: not applicable (n/a). Read-only: Stopped.

### M7. Work detail: step row and thinking summary

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Row default | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 7.46 / 8.94<br>Lc 86 / 62 | icon 7.46 / 8.94 | 13/20, one step down from prose and muted, so the eye drops to the answer (01 §1.12 Claude rhythm). |
| Row hover (expandable) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 9.06 / 12.0<br>Lc 89 / 88 | icon 9.06 / 12.0<br>deco 1.04 / 1.18 | Rows with inputs or results get a subtle tint and a trailing chevron chip on hover only. |
| Row pressed | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 1.13 / 1.32 | One step deeper for 100ms. |
| Row focus-visible | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | edge 6.25 / 9.14 | Ring sits inside the row with matched radius 6 (rule 18). |
| Row expanded | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 1.13 / 1.32 | Query and results show in a nested well on the subtle tint; one row open at a time while live (ref 2 "only the live step is expanded"). |
| Row running | none | none | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 9.45 / 14.2<br>Lc 92 / 90 | icon 9.45 / 14.2 | The live row is ink 500 with its mono count; done rows go muted (ref 2.4 tense). |
| Row failed | none | none | `tone-error-fg`<br>#C8102E / #FCABAF | `tone-error-solid`<br>#E11D48 / #F77D84 | 5.88 / 9.89<br>Lc 77 / 68 | icon 4.70 / 7.02 | Reason inline in error-fg plus "Retry this step" link; other rows keep their state (ref 11.1). |
| Row disabled (not yet runnable) | none | none | `fg-subtle`<br>#717179 / #868686 | none | 4.84 / 4.92<br>Lc 74 / 37 (disabled, exempt) | n/a | Future steps blocked by an approval read "After you approve" in subtle ink. |
| Thinking summary | none | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | deco 1.29 / 1.42 | Labelled "Summary of Raya's reasoning", 13/20 muted with a hairline left rule (01 §1.4 Claude thinking block). |
| Warning row (connector needs you) | `tone-warning-subtle`<br>#FFFBEB / #35220C | none | `fg`<br>#454551 / #E5E5E5 | `tone-warning-solid`<br>#B45309 / #F3AA36 | 9.11 / 12.0<br>Lc 89 / 88 | icon 4.84 / 7.66<br>deco 1.04 / 1.18 | Warning-subtle row with "Reconnect" tonal button; only this row tints (03 T6 auth). |
| Success row (object produced) | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-success-fg`<br>#047857 / #89E4BB | 7.46 / 8.94<br>Lc 86 / 62 | icon 5.48 / 11.8 | Past tense plus a "View" link to the card below; the object lives in the card, not the trace (01 §1.5 Claude). |

Coverage: Default: Row default, Thinking summary. Hover: Row hover (expandable). Pressed: Row pressed. Focus-visible: Row focus-visible. Selected or active: Row expanded. Disabled: Row disabled (not yet runnable). Loading or working: Row running. Success or applied: Success row (object produced). Warning or needs-you: Warning row (connector needs you). Error: Row failed. AI-proposed: Thinking summary. Human-edited: not applicable (n/a). Read-only: Row default.

### M8. Streaming prose and inline elements

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Streaming word | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 14.2<br>Lc 92 / 90 | n/a | Each word fades in at final colour, 150ms opacity, no stagger, no caret, no blur (ref 3.1 Streamdown; 01 §1.6 Claude). |
| Final prose | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 14.2<br>Lc 92 / 90 | n/a | 15/24 on page, 14/22 in the panel; no container (01 §1.12). |
| Inline link | none | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 8.45 / 10.5<br>Lc 88 / 71 | n/a | Action blue, 1px underline at 3px offset at rest so a link is not colour-only (WCAG 1.4.1). |
| Inline link hover | none | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 8.45 / 10.5<br>Lc 88 / 71 | n/a | One step deeper, underline 2px. |
| Inline link pressed | none | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 8.45 / 10.5<br>Lc 88 / 71 | n/a | Same as hover; navigation is instant. |
| Inline link focus | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 8.45 / 10.5<br>Lc 88 / 71 | edge 6.25 / 9.14 | Standard ring hugging the text run. |
| Inline code | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 1.13 / 1.32 | Geist Mono 13 on the soft neutral, radius 4. |
| Just updated (retry patched a paragraph) | `tone-ai-subtle`<br>#F8F0FF / #2F1E3A | none | `fg`<br>#454551 / #E5E5E5 | none | 8.50 / 12.2<br>Lc 85 / 88 | deco 1.11 / 1.17 | AI-subtle wash fades out over 1200ms after an 800ms hold (ref 4 "field updated later"). |
| Stopped tag | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.13 / 1.32 | "Stopped here" neutral tag at the end of the partial paragraph (03 T14). |

Coverage: Default: Final prose, Inline link, Inline code. Hover: Inline link hover. Pressed: Inline link pressed. Focus-visible: Inline link focus. Selected or active: not applicable (text selection uses the system highlight). Disabled: not applicable (n/a). Loading or working: Streaming word. Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: Stopped tag. AI-proposed: Streaming word, Just updated (retry patched a paragraph). Human-edited: not applicable (n/a). Read-only: Final prose.

### M9a. Inline number: CRM record or field

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-brand-subtle`<br>#E7FCED / #142C1A | none | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.82 / 9.84<br>Lc 76 / 76 | deco 1.07 / 1.20 | Borderless 17px tonal number in 11px Geist Mono, brand tint for a Raya record. |
| Hover | `tone-brand-subtle`<br>#E7FCED / #142C1A | none | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.82 / 9.84<br>Lc 76 / 76 | deco 1.07 / 1.20 | The tint deepens and shows the source preview. |
| Pressed | `tone-brand-subtle`<br>#E7FCED / #142C1A | none | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.82 / 9.84<br>Lc 76 / 76 | deco 1.07 / 1.20 | Opens the source document. |
| Focus-visible | `tone-brand-subtle`<br>#E7FCED / #142C1A | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.82 / 9.84<br>Lc 76 / 76 | edge 6.25 / 9.14 | Focus opens the preview. The focus ring follows the number pill. |
| Open preview | `tone-brand-subtle`<br>#E7FCED / #142C1A | none | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.82 / 9.84<br>Lc 76 / 76 | deco 1.07 / 1.20 | Source details show type, name, excerpt and date. |
| Unavailable | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-subtle`<br>#717179 / #868686 | none | 4.29 / 3.73<br>Lc 65 / 33 (disabled, exempt) | deco 1.13 / 1.32 | Neutral text and an explanation when a source cannot be opened. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Open preview. Disabled: Unavailable. Loading or working: not applicable (numbers arrive with the claim). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: Unavailable. AI-proposed: not applicable (source records carry their own type). Human-edited: not applicable (n/a). Read-only: Default.

### M9b. Inline number: email

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-action-subtle`<br>#EEEEFF / #202344 | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 7.37 / 8.86<br>Lc 79 / 69 | deco 1.15 / 1.18 | The action tint identifies email correspondence. |
| Hover | `tone-action-subtle`<br>#EEEEFF / #202344 | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 7.37 / 8.86<br>Lc 79 / 69 | deco 1.15 / 1.18 | The tint deepens and shows the source preview. |
| Pressed | `tone-action-subtle`<br>#EEEEFF / #202344 | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 7.37 / 8.86<br>Lc 79 / 69 | deco 1.15 / 1.18 | Opens the source document. |
| Focus-visible | `tone-action-subtle`<br>#EEEEFF / #202344 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 7.37 / 8.86<br>Lc 79 / 69 | edge 6.25 / 9.14 | Focus opens the preview. The focus ring follows the number pill. |
| Open preview | `tone-action-subtle`<br>#EEEEFF / #202344 | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 7.37 / 8.86<br>Lc 79 / 69 | deco 1.15 / 1.18 | Source details show type, name, excerpt and date. |
| Unavailable | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-subtle`<br>#717179 / #868686 | none | 4.29 / 3.73<br>Lc 65 / 33 (disabled, exempt) | deco 1.13 / 1.32 | Neutral text and an explanation when a source cannot be opened. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Open preview. Disabled: Unavailable. Loading or working: not applicable (numbers arrive with the claim). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: Unavailable. AI-proposed: not applicable (source records carry their own type). Human-edited: not applicable (n/a). Read-only: Default.

### M9c. Inline number: meeting or call

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `src-meeting-subtle`<br>#EEF3F3 / #282D2D | none | `src-meeting-fg`<br>#2C686D / #A7CECF | none | 5.67 / 8.23<br>Lc 74 / 68 | deco 1.12 / 1.28 | Teal tint identifies conversation evidence. |
| Hover | `src-meeting-subtle`<br>#EEF3F3 / #282D2D | none | `src-meeting-fg`<br>#2C686D / #A7CECF | none | 5.67 / 8.23<br>Lc 74 / 68 | deco 1.12 / 1.28 | The tint deepens and shows the source preview. |
| Pressed | `src-meeting-subtle`<br>#EEF3F3 / #282D2D | none | `src-meeting-fg`<br>#2C686D / #A7CECF | none | 5.67 / 8.23<br>Lc 74 / 68 | deco 1.12 / 1.28 | Opens the source document. |
| Focus-visible | `src-meeting-subtle`<br>#EEF3F3 / #282D2D | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `src-meeting-fg`<br>#2C686D / #A7CECF | none | 5.67 / 8.23<br>Lc 74 / 68 | edge 6.25 / 9.14 | Focus opens the preview. The focus ring follows the number pill. |
| Open preview | `src-meeting-subtle`<br>#EEF3F3 / #282D2D | none | `src-meeting-fg`<br>#2C686D / #A7CECF | none | 5.67 / 8.23<br>Lc 74 / 68 | deco 1.12 / 1.28 | Source details show type, name, excerpt and date. |
| Unavailable | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-subtle`<br>#717179 / #868686 | none | 4.29 / 3.73<br>Lc 65 / 33 (disabled, exempt) | deco 1.13 / 1.32 | Neutral text and an explanation when a source cannot be opened. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Open preview. Disabled: Unavailable. Loading or working: not applicable (numbers arrive with the claim). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: Unavailable. AI-proposed: not applicable (source records carry their own type). Human-edited: not applicable (n/a). Read-only: Default.

### M9d. Inline number: web page

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `tone-neutral-fg`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.13 / 1.32 | Neutral tint on web references. |
| Hover | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `tone-neutral-fg`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.13 / 1.32 | The tint deepens and shows the source preview. |
| Pressed | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `tone-neutral-fg`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.13 / 1.32 | Opens the source document. |
| Focus-visible | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-neutral-fg`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | edge 6.25 / 9.14 | Focus opens the preview. The focus ring follows the number pill. |
| Open preview | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `tone-neutral-fg`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.13 / 1.32 | Source details show type, name, excerpt and date. |
| Unavailable | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-subtle`<br>#717179 / #868686 | none | 4.29 / 3.73<br>Lc 65 / 33 (disabled, exempt) | deco 1.13 / 1.32 | Neutral text and an explanation when a source cannot be opened. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Open preview. Disabled: Unavailable. Loading or working: not applicable (numbers arrive with the claim). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: Unavailable. AI-proposed: not applicable (source records carry their own type). Human-edited: not applicable (n/a). Read-only: Default.

### M9e. Inline number: file

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `src-file-subtle`<br>#F4F0EF / #252121 | none | `src-file-fg`<br>#724639 / #D9A7A0 | none | 7.00 / 7.58<br>Lc 79 / 59 | deco 1.13 / 1.13 | Clay tint identifies a workspace file. |
| Hover | `src-file-subtle`<br>#F4F0EF / #252121 | none | `src-file-fg`<br>#724639 / #D9A7A0 | none | 7.00 / 7.58<br>Lc 79 / 59 | deco 1.13 / 1.13 | The tint deepens and shows the source preview. |
| Pressed | `src-file-subtle`<br>#F4F0EF / #252121 | none | `src-file-fg`<br>#724639 / #D9A7A0 | none | 7.00 / 7.58<br>Lc 79 / 59 | deco 1.13 / 1.13 | Opens the source document. |
| Focus-visible | `src-file-subtle`<br>#F4F0EF / #252121 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `src-file-fg`<br>#724639 / #D9A7A0 | none | 7.00 / 7.58<br>Lc 79 / 59 | edge 6.25 / 9.14 | Focus opens the preview. The focus ring follows the number pill. |
| Open preview | `src-file-subtle`<br>#F4F0EF / #252121 | none | `src-file-fg`<br>#724639 / #D9A7A0 | none | 7.00 / 7.58<br>Lc 79 / 59 | deco 1.13 / 1.13 | Source details show type, name, excerpt and date. |
| Unavailable | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-subtle`<br>#717179 / #868686 | none | 4.29 / 3.73<br>Lc 65 / 33 (disabled, exempt) | deco 1.13 / 1.32 | Neutral text and an explanation when a source cannot be opened. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Open preview. Disabled: Unavailable. Loading or working: not applicable (numbers arrive with the claim). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: Unavailable. AI-proposed: not applicable (source records carry their own type). Human-edited: not applicable (n/a). Read-only: Default.

### M10. Citation hover card

Sits on `chat-overlay` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Surface | `chat-overlay`<br>#FFFFFF / #171717 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 14.2<br>Lc 92 / 90 | deco 1.29 / 1.42 | Overlay elevation: hairline plus --shadow-md, 320 wide, arrow pointing at the chip (rule 21). |
| Type tile | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg-muted`<br>#545460 / #B7B7B7 | n/a | icon 6.62 / 6.77<br>deco 1.13 / 1.32 | Bulk type icon on a tonal tile in the type tint (rule 12, 23: no stroke on tiles). |
| Quote block | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 4.84 / 6.94 | The exact passage, with a 2px left rule in the type colour; attribution and date in muted mono. |
| Meta line | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | n/a | "Maya Reeves · email · Dec 3" one line, muted. |
| Open link | none | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 8.45 / 10.5<br>Lc 88 / 71 | n/a | "Open email" in action blue with an arrow; hover underline. |
| Paging 1 / 3 | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 7.46 / 8.94<br>Lc 86 / 62 | icon 7.46 / 8.94 | Mono "1 / 3" with ghost arrows; arrow keys page (ref 6.1 Perplexity, 6.2). |
| Loading preview | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | none | n/a | deco 1.13 / 1.32 | Two 10px bars pulse opacity 1 to 0.55 if the quote takes over 300ms (PLAN skeleton rule). |
| No access | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 6.62 / 6.77<br>Lc 78 / 59 | icon 6.62 / 6.77<br>deco 1.13 / 1.32 | "You don't have access to this email." in muted; no red, it is not a failure. |

Coverage: Default: Surface, Type tile, Quote block. Hover: Open link. Pressed: not applicable (see links inside). Focus-visible: Open link. Selected or active: Paging 1 / 3. Disabled: not applicable (n/a). Loading or working: Loading preview. Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: No access. AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Meta line.

### M11. CardShell: outer stroke and surface

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| AI-proposed (composing) | `chat-card`<br>#FFFFFF / #262626 | `tone-ai-edge`<br>3 stops | none | none | n/a | edge 4.00 / 7.76 | 1px static --ai-gradient stroke, rendered at final size with labelled empty slots (ref 4.1 A2UI, 4.4 Carbon AI presence, 4.7 Attio). No sweep: PALETTE forbids animated gradients. |
| AI-proposed (ready, awaiting decision) | `chat-card`<br>#FFFFFF / #262626 | `tone-ai-edge`<br>3 stops | none | none | n/a | edge 4.00 / 7.76 | Gradient means "made by Raya, not yours yet"; the "Waiting on you" chip carries the state (ref 4.4 Carbon). |
| Data (neutral) | `chat-card`<br>#FFFFFF / #262626 | `border-strong`<br>#D0D5DD / rgb(255 255 255 / 0.15) | none | none | n/a | deco 1.47 / 1.58 | 1px vertical neutral gradient, border-strong at top and bottom to border at mid-sides: framed, calm (02 §1 Doctor Agent stroke). |
| Hover | `chat-card`<br>#FFFFFF / #262626 | `border-strong`<br>#D0D5DD / rgb(255 255 255 / 0.15) | none | none | n/a | deco 1.47 / 1.58 | --shadow-sm and the neutral stroke to border-strong, 100ms; AI stroke unchanged (PLAN card hover). |
| Focus-visible (A/E/R target) | `chat-card`<br>#FFFFFF / #262626 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | none | n/a | edge 6.25 / 9.14 | Card takes focus for its keys; the ring sits 2px outside the stroke so both stay visible (rule 18). |
| Applied | `chat-card`<br>#FFFFFF / #262626 | `border-strong`<br>#D0D5DD / rgb(255 255 255 / 0.15) | none | none | n/a | deco 1.47 / 1.58 | Gradient fades to the neutral stroke over 200ms: it is yours now (ref 4.4 Carbon, ref 5 approvals). |
| Edited by you | `chat-card`<br>#FFFFFF / #262626 | `border-strong`<br>#D0D5DD / rgb(255 255 255 / 0.15) | none | none | n/a | deco 1.47 / 1.58 | Any human edit drops the AI stroke at once and adds "Edited by you"; Revert brings it back (ref 4.4 Carbon "Revert to AI"). |
| Needs attention (non-AI ask) | `chat-card`<br>#FFFFFF / #262626 | `tone-warning-edge`<br>#B45309 / #D97706 | none | none | n/a | edge 5.02 / 5.63 | 1px vertical gradient warning-edge at top to warning-line at mid-sides: used for reconnect, credits and questions only. |
| Failed | `chat-card`<br>#FFFFFF / #262626 | `tone-error-edge`<br>#E11D48 / #E11D48 | none | none | n/a | edge 4.70 / 3.82 | Same framing in the error hue, header band error-subtle; partial fields stay readable (ref 11 card failed mid-stream). |
| Rejected or stopped | `chat-card`<br>#FFFFFF / #262626 | `border`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | n/a | deco 1.29 / 1.32 | Plain hairline, body at 60% opacity, receipt line in the footer. |
| Read-only (history, demo) | `chat-card`<br>#FFFFFF / #262626 | `border-strong`<br>#D0D5DD / rgb(255 255 255 / 0.15) | none | none | n/a | deco 1.47 / 1.58 | Neutral stroke, no hover, footer shows the outcome line only. |

Coverage: Default: AI-proposed (ready, awaiting decision), Data (neutral). Hover: Hover. Pressed: not applicable (the card itself is not a button). Focus-visible: Focus-visible (A/E/R target). Selected or active: Focus-visible (A/E/R target). Disabled: Rejected or stopped. Loading or working: AI-proposed (composing). Success or applied: Applied. Warning or needs-you: AI-proposed (ready, awaiting decision), Needs attention (non-AI ask). Error: Failed. AI-proposed: AI-proposed (composing), AI-proposed (ready, awaiting decision). Human-edited: Edited by you. Read-only: Data (neutral), Read-only (history, demo).

### M12. CardShell: header, tile, title and context

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| AI title | `tone-ai-wash`<br>3 stops | none | `fg`<br>#454551 / #E5E5E5 | none | 8.44 / 12.0<br>Lc 84 / 88 | deco 1.10 / 1.00 | Faint AI wash shared by the card, with a hairline below the header. |
| AI context | `tone-ai-wash`<br>3 stops | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.66 / 7.54<br>Lc 78 / 60 | deco 1.10 / 1.00 | One muted context line uses slash separators. The footer owns provenance. |
| AI tile | `tone-ai-soft`<br>#F4E7FF / #3A2649 | none | none | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | n/a | icon 5.17 / 6.11<br>deco 1.19 / 1.12 | 36px tonal tile radius 8 with a solid 20px domain icon. |
| Neutral header | `chat-card`<br>#FFFFFF / #262626 | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | deco 1.00 / 1.00 | Data cards use a neutral wash, ink title and quiet context line. |
| Neutral tile | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg-muted`<br>#545460 / #B7B7B7 | n/a | icon 6.62 / 6.77<br>deco 1.13 / 1.11 | Bulk domain icon on the neutral tile. |
| Hover (collapsible header) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | deco 1.04 / 1.00 | Collapsible headers tint on hover; the chevron button is the target. |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 6.25 / 7.72 | Ring on the collapse button, never on the band. |
| Collapsed | `tone-ai-wash`<br>3 stops | none | `fg`<br>#454551 / #E5E5E5 | none | 8.44 / 12.0<br>Lc 84 / 88 | deco 1.10 / 1.00 | Header and the quiet context line remain. Body and footer collapse together. |
| Warning band | `tone-warning-subtle`<br>#FFFBEB / #35220C | none | `fg`<br>#454551 / #E5E5E5 | `tone-warning-solid`<br>#B45309 / #F3AA36 | 9.11 / 12.0<br>Lc 89 / 88 | icon 4.84 / 7.66<br>deco 1.04 / 1.00 | Attention cards use the warning tile, signature edge and quiet footer status. |
| Error band | `tone-error-subtle`<br>#FFF1F2 / #3F191C | none | `fg`<br>#454551 / #E5E5E5 | `tone-error-solid`<br>#E11D48 / #F77D84 | 8.60 / 12.2<br>Lc 85 / 88 | icon 4.28 / 6.01<br>deco 1.10 / 1.01 | Failed cards use semantic error framing. The title stays ink. |
| Success (applied) header | `chat-card`<br>#FFFFFF / #262626 | none | `fg`<br>#454551 / #E5E5E5 | `tone-success-fg`<br>#047857 / #89E4BB | 9.45 / 12.0<br>Lc 92 / 88 | icon 5.48 / 10.0<br>deco 1.00 / 1.00 | Card returns to the neutral wash. Applied is a footer status. |
| Edited header | `chat-card`<br>#FFFFFF / #262626 | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 9.45 / 12.0<br>Lc 92 / 88 | icon 7.46 / 7.55<br>deco 1.00 / 1.00 | The card returns to neutral. The footer says "Edited by you". |

Coverage: Default: AI title, Neutral header, Neutral tile. Hover: Hover (collapsible header). Pressed: not applicable (the header is not a button; collapse is (M13)). Focus-visible: Focus-visible. Selected or active: Collapsed. Disabled: not applicable (n/a). Loading or working: not applicable (title and icon are known from card.open, so the header never skeletons). Success or applied: Success (applied) header. Warning or needs-you: Warning band. Error: Error band. AI-proposed: AI title, AI context, AI tile. Human-edited: Edited header. Read-only: Neutral header.

### M13. CardShell: header controls (overflow, collapse)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg-muted`<br>#545460 / #B7B7B7 | n/a | icon 6.62 / 6.77<br>deco 1.13 / 1.11 | 32px tonal controls. Overflow uses vertical solid dots and collapse uses a linear chevron. |
| Hover | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.37 | Stronger fill, ink icon, tooltip with arrow (rule 21). |
| Pressed | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.37 | scale 0.94. |
| Focus-visible | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>edge 6.25 / 7.72 | Ring follows radius 6. |
| Open (menu showing) | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.37 | Holds the pressed tone while its menu is open. |
| Disabled | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | none | `fg-subtle`<br>#717179 / #868686 | n/a | icon 4.64 / 4.16<br>deco 1.04 / 1.00 | Only when the card is read-only; usually hidden instead. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Open (menu showing). Disabled: Disabled. Loading or working: not applicable (n/a). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Disabled.

### M14. CardShell: footer zone

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default (pending meta) | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | deco 1.29 / 1.20 | Same surface as the body, hairline on top (rule 22). The meta line carries selected count and one source disclosure. The CTA row has up to two buttons. |
| Still writing | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | deco 1.29 / 1.20 | CTAs visible but aria-disabled with "Still writing" (03 rule 7). |
| Applied receipt | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `tone-success-fg`<br>#047857 / #89E4BB | `tone-success-fg`<br>#047857 / #89E4BB | 5.48 / 10.0<br>Lc 77 / 76 | icon 5.48 / 10.0<br>deco 1.29 / 1.20 | "Applied 2 fields · 12:41" as plain meta; Undo uses its arrow and a nested tag (ref 5.2 AI Elements Confirmation in-place swap). |
| Rejected receipt | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | deco 1.29 / 1.20 | "Rejected. Nothing changed." muted, Undo for 8s. |
| Waiting on you | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `tone-warning-fg`<br>#92400E / #F7C56D | none | 7.09 / 9.49<br>Lc 84 / 73 | deco 1.29 / 1.20 | Left meta reads "Waiting on you" only when the card is the last thing blocking; otherwise counts. |
| Failed | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `tone-error-fg`<br>#C8102E / #FCABAF | none | 5.88 / 8.35<br>Lc 77 / 66 | deco 1.29 / 1.20 | "Couldn't write Stage. HubSpot timed out." with Retry this card (outline). |
| Edited meta | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | deco 1.29 / 1.20 | "Edited 1 field" muted; the edited row carries the marker. |

Coverage: Default: Default (pending meta). Hover: not applicable (zones are not targets; their buttons are). Pressed: not applicable (n/a). Focus-visible: not applicable (n/a). Selected or active: not applicable (n/a). Disabled: Still writing. Loading or working: Still writing. Success or applied: Applied receipt. Warning or needs-you: Waiting on you. Error: Failed. AI-proposed: Default (pending meta). Human-edited: Edited meta. Read-only: Rejected receipt.

### M15. Body block: field change table

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Field label | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | n/a | Five semantic columns keep field, current and proposed values on the same row. |
| Old value | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | n/a | Muted with a 1px line-through in control-line; still readable (7.4:1+) so a wrong old value can be spotted (02 R5). |
| New value, AI-proposed | `tone-ai-subtle`<br>#F8F0FF / #2F1E3A | `tone-ai-line`<br>#E1C9F8 / #5E3B75 | `fg`<br>#454551 / #E5E5E5 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 8.50 / 12.2<br>Lc 85 / 88 | icon 5.51 / 6.94<br>deco 1.51 / 1.70 | The proposed value in ink on an AI-subtle chip with a 6px ai-solid dot: data stays ink, provenance is the tint (rule 3). |
| Row hover | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | deco 1.04 / 1.00 | Subtle tint; per-row accept and reject tonal icon buttons fade in (rule 15, 20). |
| Row focus-visible (J/K) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | edge 6.25 / 7.72 | Tinted row plus 2px leading accent in --ring inside the row (rule 18, 26). |
| Accepted (selected) | `tone-brand-subtle`<br>#E7FCED / #142C1A | `tone-brand-solid`<br>#098630 / #84D799 | `fg`<br>#454551 / #E5E5E5 | `tone-brand-solid`<br>#098630 / #84D799 | 8.79 / 11.9<br>Lc 87 / 88 | icon 4.38 / 8.66<br>edge 4.70 / 8.76 | Brand-subtle fill with a 2px leading brand bar and a checked box; never an end-to-end outline (rule 26). |
| Rejected | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 7.46 / 7.55<br>Lc 86 / 60 | icon 7.46 / 7.55 | Row at 60% opacity, new value struck, "Won't change" in muted. |
| Edited by you | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.13 / 1.11 | Value chip turns neutral with a user glyph: the AI marker is gone because a person owns it now (rule 3). |
| Applied | none | none | `fg`<br>#454551 / #E5E5E5 | `tone-success-fg`<br>#047857 / #89E4BB | 9.45 / 12.0<br>Lc 92 / 88 | icon 5.48 / 10.0 | Value in ink, bold tick in success-fg, "was $120,000" muted below. |
| Write failed | `tone-error-subtle`<br>#FFF1F2 / #3F191C | none | `fg`<br>#454551 / #E5E5E5 | `tone-error-solid`<br>#E11D48 / #F77D84 | 8.60 / 12.2<br>Lc 85 / 88 | icon 4.28 / 6.01<br>deco 1.10 / 1.01 | Error-subtle row, reason in error-fg, Retry link. |
| Conflict (changed since) | `tone-warning-subtle`<br>#FFFBEB / #35220C | none | `fg`<br>#454551 / #E5E5E5 | `tone-warning-solid`<br>#B45309 / #F3AA36 | 9.11 / 12.0<br>Lc 89 / 88 | icon 4.84 / 7.66<br>deco 1.04 / 1.00 | "Changed by Dev 2m ago" in warning-fg; Approve shows both values. |
| Value streaming | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | none | n/a | deco 1.13 / 1.11 | The shared micro loader occupies the value slot while the row arrives. |
| No permission | none | none | `fg-subtle`<br>#717179 / #868686 | `fg-subtle`<br>#717179 / #868686 | 4.84 / 4.16<br>Lc 74 / 35 (disabled, exempt) | icon 4.84 / 4.16 | Lock glyph, "View only", no actions. |

Coverage: Default: Field label, Old value, New value, AI-proposed. Hover: Row hover. Pressed: not applicable (the row is not a button; its checkbox and actions are). Focus-visible: Row focus-visible (J/K). Selected or active: Accepted (selected). Disabled: Rejected. Loading or working: Value streaming. Success or applied: Applied. Warning or needs-you: Conflict (changed since). Error: Write failed. AI-proposed: New value, AI-proposed. Human-edited: Edited by you. Read-only: Old value, No permission.

### M16. Body block: key and value, metric, timeline, checklist, quote

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Key | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | n/a | Muted 12/16 key; value in ink; numbers in Geist Mono tabular (02 R9). |
| Value | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | n/a | Ink 13/20 500. |
| Flagged value (good) | none | none | `tone-success-fg`<br>#047857 / #89E4BB | `tone-success-fg`<br>#047857 / #89E4BB | 5.48 / 10.0<br>Lc 77 / 76 | icon 5.48 / 10.0 | Up arrow glyph plus word: colour only when meaning is known (02 K12). |
| Flagged value (risk) | none | none | `tone-warning-fg`<br>#92400E / #F7C56D | `tone-warning-solid`<br>#B45309 / #F3AA36 | 7.09 / 9.49<br>Lc 84 / 73 | icon 5.02 / 7.65 | Amber with arrow and word, e.g. "Usage down 22%". |
| Flagged value (critical) | none | none | `tone-error-fg`<br>#C8102E / #FCABAF | `tone-error-solid`<br>#E11D48 / #F77D84 | 5.88 / 8.35<br>Lc 77 / 66 | icon 4.70 / 5.92 | Red only for broken or overdue facts, with glyph. |
| AI-suggested value | `tone-ai-subtle`<br>#F8F0FF / #2F1E3A | `tone-ai-line`<br>#E1C9F8 / #5E3B75 | `fg`<br>#454551 / #E5E5E5 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 8.50 / 12.2<br>Lc 85 / 88 | icon 5.51 / 6.94<br>deco 1.51 / 1.70 | Same AiValue chip as the diff row, with "Use 40" when it can be applied (rule 3). |
| Copy on hover | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 9.06 / 12.0<br>Lc 89 / 88 | icon 7.15 / 7.55<br>deco 1.04 / 1.00 | Value row tints; copy icon button appears; click morphs to check. |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 6.25 / 7.72 | Ring on the copy button. |
| Metric big number | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | n/a | Geist Mono 24/32 600. |
| Timeline past dot | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-neutral-solid`<br>#717179 / #A1A1A1 | 7.46 / 7.55<br>Lc 86 / 60 | edge 4.84 / 5.86 | 6px neutral-solid dots on a hairline; time in muted mono. |
| Timeline now | none | none | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 9.45 / 12.0<br>Lc 92 / 88 | edge 9.45 / 12.0 | 8px ink dot with a 2px canvas ring and "Now". |
| Timeline next (AI-planned) | none | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | edge 6.12 / 6.84 | Hollow ai-solid ring: a step Raya plans to take. |
| Checklist unchecked | none | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.84 / 5.86 | 16px box, 1px control-line (3:1). |
| Checklist checked | none | none | `fg`<br>#454551 / #E5E5E5 | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF<br>on `tone-brand-fill`<br>#097028 / #098630 | 9.45 / 12.0<br>Lc 92 / 88 | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | Brand fill with on-fill check; label stays ink (no strike, it is a choice not a todo). |
| Checklist disabled | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-subtle`<br>#717179 / #868686 | none | 4.64 / 4.16<br>Lc 71 / 35 (disabled, exempt) | deco 1.29 / 1.20 | Muted, with reason in the tooltip. |
| Checklist human-edited | none | none | `fg`<br>#454551 / #E5E5E5 | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF<br>on `tone-brand-fill`<br>#097028 / #098630 | 9.45 / 12.0<br>Lc 92 / 88 | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | Same as checked plus "You" mono tag at the end. |
| Quote and evidence | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 4.84 / 5.86 | Neutral-subtle well, 2px left rule in the source-type colour, attribution muted (02 quote primitive). |
| Quote highlighted (jumped to) | `tone-ai-subtle`<br>#F8F0FF / #2F1E3A | none | `fg`<br>#454551 / #E5E5E5 | none | 8.50 / 12.2<br>Lc 85 / 88 | deco 1.11 / 1.01 | AI-subtle tint fades over 1200ms after 800ms hold (ref 6 "click opens source with highlight"). |
| Skeleton slot | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | none | n/a | deco 1.13 / 1.11 | Bars in neutral-soft, never the AI hue (PLAN skeleton rule). |

Coverage: Default: Key, Value, Metric big number, Timeline past dot, Checklist unchecked, Quote and evidence. Hover: Copy on hover. Pressed: Copy on hover. Focus-visible: Focus-visible. Selected or active: Timeline now, Checklist checked. Disabled: Checklist disabled. Loading or working: Skeleton slot. Success or applied: Flagged value (good), Checklist checked. Warning or needs-you: Flagged value (risk). Error: Flagged value (critical). AI-proposed: AI-suggested value, Timeline next (AI-planned), Quote highlighted (jumped to). Human-edited: Checklist human-edited. Read-only: Value, Quote and evidence.

### M17. Body block: record list and mini table

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Row default | none | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 9.45 / 12.0<br>Lc 92 / 88 | icon 7.46 / 7.55 | 40px rows: avatar or logo 24, name ink 500, one metric right-aligned mono muted. |
| Row hover | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | deco 1.04 / 1.00 | Tint plus a trailing Open arrow (rule 15). |
| Row pressed | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 1.13 / 1.11 | Opens the peek to the left of the panel (09 SF7). |
| Row focus-visible | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | edge 6.25 / 7.72 | Inner ring plus leading accent. |
| Row selected (add to list) | `tone-brand-subtle`<br>#E7FCED / #142C1A | `tone-brand-solid`<br>#098630 / #84D799 | `fg`<br>#454551 / #E5E5E5 | none | 8.79 / 11.9<br>Lc 87 / 88 | edge 4.70 / 8.76 | Brand-subtle plus 2px leading bar; corner check on the avatar. |
| Row new (AI-found) | none | none | `fg`<br>#454551 / #E5E5E5 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 9.45 / 12.0<br>Lc 92 / 88 | icon 6.12 / 6.84 | "New" AI tag after the name; no row tint. |
| Row no access | none | none | `fg-subtle`<br>#717179 / #868686 | none | 4.84 / 4.16<br>Lc 74 / 35 (disabled, exempt) | n/a | Lock glyph, no hover. |
| Table header | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.13 / 1.11 | 12/600 muted on neutral-soft; mono for numeric columns, right aligned. |
| Cell flagged | none | none | `tone-warning-fg`<br>#92400E / #F7C56D | `tone-warning-solid`<br>#B45309 / #F3AA36 | 7.09 / 9.49<br>Lc 84 / 73 | icon 5.02 / 7.65 | Only exceptions get colour plus glyph. |
| Row loading | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | none | n/a | deco 1.13 / 1.11 | Skeleton rows equal to the mono total in the header (03 T8). |
| Row success (added) | none | none | `fg`<br>#454551 / #E5E5E5 | `tone-success-fg`<br>#047857 / #89E4BB | 9.45 / 12.0<br>Lc 92 / 88 | icon 5.48 / 10.0 | Tick after "Added" for the undo window. |

Coverage: Default: Row default, Table header. Hover: Row hover. Pressed: Row pressed. Focus-visible: Row focus-visible. Selected or active: Row selected (add to list). Disabled: Row no access. Loading or working: Row loading. Success or applied: Row success (added). Warning or needs-you: Cell flagged. Error: Cell flagged. AI-proposed: Row new (AI-found). Human-edited: not applicable (n/a in a list; edits happen on the record). Read-only: Row default.

### M18. Body block: email draft

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Fields (To, Subject) | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | n/a | Label muted 12, values ink; recipient as an avatar chip. |
| Body, AI-written | `chat-card`<br>#FFFFFF / #262626 | `tone-ai-line`<br>#E1C9F8 / #5E3B75 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | deco 1.51 / 1.70 | Plain ink body with a 2px ai-line left rule: the stroke and band already say AI; body stays readable (PALETTE AI cards). |
| Hover (editable) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | deco 1.04 / 1.00 | Tint plus an "Edit" ghost button on the body. |
| Editing (focus) | `chat-card`<br>#FFFFFF / #262626 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 6.25 / 7.72 | Inline editor with the standard ring; refine presets (Shorter, Warmer, Add next step) as AI chips under it (ref 7.5 Superhuman). |
| Edited by you | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | deco 1.29 / 1.20 | Left rule goes neutral, "Edited by you" chip in header. |
| Writing (streaming) | `chat-card`<br>#FFFFFF / #262626 | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | deco 1.00 / 1.00 | Body streams like prose; Send stays disabled "Still writing". |
| Sending window | `chat-card`<br>#FFFFFF / #262626 | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | deco 1.00 / 1.00 | Body dims to 60%, footer "Sending to Maya Patel" with Undo and 10s ring (03 T10). |
| Sent | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `tone-success-fg`<br>#047857 / #89E4BB | 7.46 / 7.55<br>Lc 86 / 60 | icon 5.48 / 10.0 | Read-only muted body, "Sent 12:41". |
| Send failed | `tone-error-subtle`<br>#FFF1F2 / #3F191C | none | `fg`<br>#454551 / #E5E5E5 | `tone-error-solid`<br>#E11D48 / #F77D84 | 8.60 / 12.2<br>Lc 85 / 88 | icon 4.28 / 6.01<br>deco 1.10 / 1.01 | Banner block at top: "Gmail didn't send it." Retry. |
| Disabled (no mailbox) | none | none | `fg-subtle`<br>#717179 / #868686 | none | 4.84 / 4.16<br>Lc 74 / 35 (disabled, exempt) | n/a | "Connect Gmail to send" banner replaces Send. |

Coverage: Default: Fields (To, Subject), Body, AI-written. Hover: Hover (editable). Pressed: not applicable (n/a). Focus-visible: Editing (focus). Selected or active: Editing (focus). Disabled: Disabled (no mailbox). Loading or working: Writing (streaming). Success or applied: Sent. Warning or needs-you: Sending window. Error: Send failed. AI-proposed: Body, AI-written. Human-edited: Edited by you. Read-only: Sent.

### M19. Body block: inline banner (partial, empty, notice)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Info | `tone-action-subtle`<br>#EEEEFF / #202344 | none | `fg`<br>#454551 / #E5E5E5 | `tone-action-solid`<br>#4B4AD5 / #99A3F6 | 8.24 / 12.0<br>Lc 83 / 88 | icon 5.65 / 6.44<br>deco 1.15 / 1.00 | Tonal band, bulk icon on a slightly stronger tile, title 13/600, one line body (rule 14). |
| Partial (warning) | `tone-warning-subtle`<br>#FFFBEB / #35220C | none | `fg`<br>#454551 / #E5E5E5 | `tone-warning-solid`<br>#B45309 / #F3AA36 | 9.11 / 12.0<br>Lc 89 / 88 | icon 4.84 / 7.66<br>deco 1.04 / 1.00 | "Calendar didn't answer. Meetings after Dec 1 may be missing." plus Retry Calendar. |
| Error | `tone-error-subtle`<br>#FFF1F2 / #3F191C | none | `fg`<br>#454551 / #E5E5E5 | `tone-error-solid`<br>#E11D48 / #F77D84 | 8.60 / 12.2<br>Lc 85 / 88 | icon 4.28 / 6.01<br>deco 1.10 / 1.01 | What failed plus the fix; never "Something went wrong" (03 T12). |
| Success | `tone-success-subtle`<br>#ECFDF5 / #0E2E21 | none | `fg`<br>#454551 / #E5E5E5 | `tone-success-solid`<br>#059669 / #60D8A7 | 8.97 / 11.6<br>Lc 88 / 87 | icon 3.58 / 8.30<br>deco 1.05 / 1.03 | Rare in cards; only for a bulk result. |
| AI note | `tone-ai-subtle`<br>#F8F0FF / #2F1E3A | none | `fg`<br>#454551 / #E5E5E5 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 8.50 / 12.2<br>Lc 85 / 88 | icon 5.51 / 6.94<br>deco 1.11 / 1.01 | "Raya inferred the amount from the order form." |
| Empty | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 6.62 / 6.77<br>Lc 78 / 59 | icon 6.62 / 6.77<br>deco 1.13 / 1.11 | "No meetings in the last 30 days." Neutral, no illustration. |
| Loading | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.13 / 1.11 | Only when a block is re-fetched: "Refreshing" with the skeleton pulse. |
| Dismiss hover | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>deco 1.13 / 1.11 | Linear close in a 28 hit area (rule 19). |
| Focus | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 9.45 / 12.0<br>edge 6.25 / 7.72 | 4px inner padding keeps the ring off the banner edge (rule 18). |

Coverage: Default: Info. Hover: Dismiss hover. Pressed: not applicable (see its buttons). Focus-visible: Focus. Selected or active: not applicable (n/a). Disabled: Empty. Loading or working: Loading. Success or applied: Success. Warning or needs-you: Partial (warning). Error: Error. AI-proposed: AI note. Human-edited: not applicable (n/a). Read-only: Empty.

### M20. CTA: solid primary (Send, dialog confirm)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-brand-fill`<br>#097028 / #098630 | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | 6.25 / 4.70<br>Lc 86 / 78 | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | The one solid per region (rule 1). Dark uses green-600 so the fill clears 3:1 on the card (fixes the under-3:1 gap found in 06 §6.4). |
| Hover | `tone-brand-fill-hover`<br>#075B22 / #0D762F | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | none | 8.31 / 5.75<br>Lc 93 / 84 | deco 8.31 / 2.63 | One step darker in both modes (dark lands on --primary so white keeps 5.75:1); the rest state carries the 3:1 edge, 100ms. |
| Pressed | `tone-brand-fill-hover`<br>#075B22 / #0D762F | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | none | 8.31 / 5.75<br>Lc 93 / 84 | deco 8.31 / 2.63 | scale 0.97, 100ms (ref 5 button press). |
| Focus-visible | `tone-brand-fill`<br>#097028 / #098630 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | none | 6.25 / 4.70<br>Lc 86 / 78 | edge 6.25 / 7.72 | Ring 2px at 2px offset. |
| Disabled (empty) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-subtle`<br>#717179 / #868686 | `fg-subtle`<br>#717179 / #868686 | 4.29 / 3.73<br>Lc 65 / 33 (disabled, exempt) | icon 4.29 / 3.73<br>deco 1.13 / 1.11 | aria-disabled with a reason tooltip; exempt from contrast but still 4.3:1+. |
| Loading | `tone-brand-fill`<br>#097028 / #098630 | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | none | 6.25 / 4.70<br>Lc 86 / 78 | edge 6.25 / 3.22 | Width-locked; 14px spinner after 300ms only (useDelayedFlag). |
| Done | `tone-brand-fill`<br>#097028 / #098630 | none | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | Icon morphs to a check for 1200ms, then the button leaves with its card footer. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: not applicable (buttons are not selectable). Disabled: Disabled (empty). Loading or working: Loading. Success or applied: Done. Warning or needs-you: not applicable (n/a). Error: not applicable (errors show next to the button). AI-proposed: not applicable (AI actions use M25). Human-edited: not applicable (n/a). Read-only: not applicable (hidden when read-only).

### M21. CTA: tonal primary (card commit: Apply, Approve, Send)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-brand-subtle`<br>#E7FCED / #142C1A | `tone-brand-edge`<br>#098630 / #458450 | `tone-brand-fg`<br>#097028 / #95E3A8 | `tone-brand-solid`<br>#098630 / #84D799 | 5.82 / 9.84<br>Lc 76 / 76 | icon 4.38 / 8.66<br>edge 4.70 / 3.36 | Primary inside a card is tonal, not solid (rule 1; 02 R5): brand-subtle fill, 1px brand edge at 3:1+, label 13/600, bulk icon and kbd chip "A". |
| Hover | `tone-brand-soft`<br>#CDF9DA / #183620 | `tone-brand-edge`<br>#098630 / #458450 | `tone-brand-fg`<br>#097028 / #95E3A8 | `tone-brand-solid`<br>#098630 / #84D799 | 5.40 / 8.71<br>Lc 71 / 74 | icon 4.07 / 7.66<br>edge 4.70 / 3.36 | Fill one step deeper; label still 5.4:1+. |
| Pressed | `tone-brand-soft`<br>#CDF9DA / #183620 | `tone-brand-edge`<br>#098630 / #458450 | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.40 / 8.71<br>Lc 71 / 74 | edge 4.70 / 3.36 | scale 0.97. |
| Focus-visible | `tone-brand-subtle`<br>#E7FCED / #142C1A | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.82 / 9.84<br>Lc 76 / 76 | edge 6.25 / 7.72 | Ring outside the edge. |
| Disabled ("Still writing") | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-subtle`<br>#717179 / #868686 | none | 4.64 / 4.16<br>Lc 71 / 35 (disabled, exempt) | deco 1.29 / 1.20 | Neutral and flat, reason on hover and focus. |
| Loading ("Applying") | `tone-brand-subtle`<br>#E7FCED / #142C1A | `tone-brand-edge`<br>#098630 / #458450 | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.82 / 9.84<br>Lc 76 / 76 | edge 4.70 / 3.36 | Label swaps to the present tense, spinner after 300ms, width locked. |
| Success | none | none | `tone-success-fg`<br>#047857 / #89E4BB | `tone-success-fg`<br>#047857 / #89E4BB | 5.48 / 10.0<br>Lc 77 / 76 | icon 5.48 / 10.0 | The button leaves; the footer becomes the receipt (ref 5.2). |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: not applicable (n/a). Disabled: Disabled ("Still writing"). Loading or working: Loading ("Applying"). Success or applied: Success. Warning or needs-you: not applicable (n/a). Error: not applicable (see the footer failed state). AI-proposed: not applicable (see M25). Human-edited: not applicable (n/a). Read-only: not applicable (hidden).

### M22. CTA: outline secondary (Edit, Open record, Retry this card)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | none | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 9.45 / 12.0<br>Lc 92 / 88 | icon 9.45 / 12.0<br>edge 4.84 / 5.86 | Transparent fill, 1px control-line (4.84:1 light, 6.51:1 dark), ink label, linear icon. |
| Hover | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | edge 4.84 / 5.86 | Neutral-subtle fill. |
| Pressed | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | edge 4.84 / 5.86 | scale 0.97. |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 6.25 / 7.72 | Ring. |
| Disabled | none | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-subtle`<br>#717179 / #868686 | none | 4.84 / 4.16<br>Lc 74 / 35 (disabled, exempt) | deco 1.29 / 1.20 | Hairline edge, subtle label. |
| Loading | none | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.84 / 5.86 | Spinner after 300ms. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: not applicable (n/a). Disabled: Disabled. Loading or working: Loading. Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: not applicable (hidden).

### M23. CTA: link (sources and other low-emphasis text)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | none | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | 8.45 / 8.85<br>Lc 88 / 69 | icon 8.45 / 8.85 | Action blue with an arrow icon; destructive-adjacent links (Discard) are always underlined (rule 1). |
| Hover | none | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 8.45 / 8.85<br>Lc 88 / 69 | n/a | Underline appears (2px); colour holds so it stays 4.5:1 in both modes. |
| Pressed | none | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 8.45 / 8.85<br>Lc 88 / 69 | n/a | No scale for text links. |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 8.45 / 8.85<br>Lc 88 / 69 | edge 6.25 / 7.72 | Ring around the link box, radius 4. |
| Disabled | none | none | `fg-subtle`<br>#717179 / #868686 | none | 4.84 / 4.16<br>Lc 74 / 35 (disabled, exempt) | n/a | No underline, reason tooltip. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: not applicable (n/a). Disabled: Disabled. Loading or working: not applicable (navigation is instant). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: not applicable (shown in read-only).

### M24. CTA: destructive (Reject in cards, Delete chat in dialogs)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Tonal default (in cards) | `tone-error-subtle`<br>#FFF1F2 / #3F191C | `tone-error-edge`<br>#E11D48 / #E11D48 | `tone-error-fg`<br>#C8102E / #FCABAF | `tone-error-fg`<br>#C8102E / #FCABAF | 5.36 / 8.47<br>Lc 71 / 66 | icon 5.36 / 8.47<br>edge 4.70 / 3.22 | Reject is tonal error so it reads as a real choice, not grey text (feedback 3). |
| Tonal hover | `tone-error-soft`<br>#FFE4E6 / #4D1E21 | `tone-error-edge`<br>#E11D48 / #E11D48 | `tone-error-fg`<br>#C8102E / #FCABAF | none | 4.90 / 7.60<br>Lc 65 / 64 | edge 4.70 / 3.22 | Deeper fill. |
| Tonal pressed | `tone-error-soft`<br>#FFE4E6 / #4D1E21 | `tone-error-edge`<br>#E11D48 / #E11D48 | `tone-error-fg`<br>#C8102E / #FCABAF | none | 4.90 / 7.60<br>Lc 65 / 64 | edge 4.70 / 3.22 | scale 0.97. |
| Focus-visible | `tone-error-subtle`<br>#FFF1F2 / #3F191C | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-error-fg`<br>#C8102E / #FCABAF | none | 5.36 / 8.47<br>Lc 71 / 66 | edge 6.25 / 7.72 | Same ring as every control (rule 18). |
| Solid (confirm dialog) | `tone-error-fill`<br>#C8102E / #AF283D | `tone-error-edge`<br>#E11D48 / #E11D48 | `tone-error-on-fill`<br>#FFFFFF / #FAFAFA | none | 5.88 / 6.30<br>Lc 82 / 83 | edge 4.70 / 3.22 | Only in "Delete this chat?"; dark adds the 1px error edge because the fill alone is under 3:1 on the card. |
| Disabled | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-subtle`<br>#717179 / #868686 | none | 4.64 / 4.16<br>Lc 71 / 35 (disabled, exempt) | deco 1.29 / 1.20 | Flat neutral. |
| Loading | `tone-error-subtle`<br>#FFF1F2 / #3F191C | `tone-error-edge`<br>#E11D48 / #E11D48 | `tone-error-fg`<br>#C8102E / #FCABAF | none | 5.36 / 8.47<br>Lc 71 / 66 | edge 4.70 / 3.22 | "Rejecting" with spinner after 300ms. |

Coverage: Default: Tonal default (in cards). Hover: Tonal hover. Pressed: Tonal pressed. Focus-visible: Focus-visible. Selected or active: not applicable (n/a). Disabled: Disabled. Loading or working: Loading. Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: Solid (confirm dialog). AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: not applicable (hidden).

### M25. CTA: AI action (Draft with Raya, Ask why, Retry with fewer)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-ai-wash`<br>3 stops | `tone-ai-edge`<br>3 stops | `tone-ai-fg`<br>#702E92 / #E7BCF1 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 7.52 / 9.26<br>Lc 81 / 72 | icon 5.47 / 6.83<br>edge 4.00 / 6.55 | Gradient fill plus 1px gradient stroke, ai-fg label, ai-mark glyph (rule 3; PALETTE AI actions). |
| Hover | `tone-ai-soft`<br>#F4E7FF / #3A2649 | `tone-ai-edge`<br>3 stops | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.10 / 8.28<br>Lc 77 / 70 | edge 4.00 / 6.55 | Fill flattens to ai-soft so the hover reads. |
| Pressed | `tone-ai-soft`<br>#F4E7FF / #3A2649 | `tone-ai-edge`<br>3 stops | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.10 / 8.28<br>Lc 77 / 70 | edge 4.00 / 6.55 | scale 0.97. |
| Focus-visible | `tone-ai-wash`<br>3 stops | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.52 / 9.26<br>Lc 81 / 72 | edge 6.25 / 7.72 | The ring stays --ring green, one ring everywhere (rule 18). |
| Disabled | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-subtle`<br>#717179 / #868686 | none | 4.64 / 4.16<br>Lc 71 / 35 (disabled, exempt) | deco 1.29 / 1.20 | Loses the gradient: no AI offer, no AI colour. |
| Loading | `tone-ai-wash`<br>3 stops | `tone-ai-edge`<br>3 stops | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.52 / 9.26<br>Lc 81 / 72 | edge 4.00 / 6.55 | Label "Drafting" and a 14px ai-solid spinner after 300ms. |
| AI solid (Apply 3 suggestions) | `tone-ai-fill`<br>#8237B8 / #7D3A9C | `tone-ai-edge`<br>3 stops | `tone-ai-on-fill`<br>#FFFFFF / #FAFAFA | none | 6.59 / 6.80<br>Lc 87 / 86 | edge 4.00 / 6.55 | AI-scoped confirm only; keeps the gradient stroke because the dark fill is under 3:1 alone. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: AI solid (Apply 3 suggestions). Disabled: Disabled. Loading or working: Loading. Success or applied: not applicable (turns into the result). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: Default. Human-edited: not applicable (n/a). Read-only: not applicable (hidden).

### M26. Undo button with countdown tag

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default (counting) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 9.06 / 12.0<br>Lc 89 / 88 | icon 9.06 / 12.0<br>edge 4.84 / 5.86 | A real md button: undo icon, "Undo", mono "8s", 17px nested tonal tag (feedback 3). Neutral: undo is safe, not an error. |
| Countdown tag | `tone-success-soft`<br>#D1FAE5 / #0F3728 | none | `tone-success-fg`<br>#047857 / #89E4BB | none | 4.84 / 8.69<br>Lc 68 / 74 | deco 1.13 / 1.15 | Nested tonal tag in Geist Mono. The count stays legible beside the Undo glyph. |
| Hover | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | edge 4.84 / 5.86 | Countdown pauses while hovered or focused, so it never expires under the pointer. |
| Pressed | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | edge 4.84 / 5.86 | scale 0.97; card restores (reverse of the receipt swap). |
| Focus-visible | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | edge 6.25 / 7.72 | Countdown pauses on focus too; Cmd Z works from anywhere in the thread. |
| Done ("Restored") | none | none | `tone-success-fg`<br>#047857 / #89E4BB | `tone-success-fg`<br>#047857 / #89E4BB | 5.48 / 10.0<br>Lc 77 / 76 | icon 5.48 / 10.0 | Receipt reads "Restored" for 2s, then the card is back to awaiting. |
| Expired | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | n/a | Button fades out; meta keeps the time "Applied 12:41". |
| Undo failed | none | none | `tone-error-fg`<br>#C8102E / #FCABAF | `tone-error-solid`<br>#E11D48 / #F77D84 | 5.88 / 8.35<br>Lc 77 / 66 | icon 4.70 / 5.92 | "Couldn't undo. Stage was changed in HubSpot." with Open record. |

Coverage: Default: Default (counting). Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: not applicable (n/a). Disabled: Expired. Loading or working: Default (counting), Countdown tag. Success or applied: Done ("Restored"). Warning or needs-you: not applicable (n/a). Error: Undo failed. AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Expired.

### M27. Provenance and sources in the card footer

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `chat-card`<br>#FFFFFF / #262626 | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | deco 1.00 / 1.00 | A quiet underlined disclosure combines author and source count once. |
| Hover | `chat-card`<br>#FFFFFF / #262626 | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | deco 1.00 / 1.00 | Text deepens on hover and retains its underline. |
| Pressed | `chat-card`<br>#FFFFFF / #262626 | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | deco 1.00 / 1.00 | Press gives a short scale response. |
| Focus-visible | `chat-card`<br>#FFFFFF / #262626 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | edge 6.25 / 7.72 | Standard focus ring follows the control. |
| Open | `chat-card`<br>#FFFFFF / #262626 | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | deco 1.00 / 1.00 | Disclosure opens the source details. |
| Edited by you (replaces it) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 6.62 / 6.77<br>Lc 78 / 59 | icon 6.62 / 6.77<br>deco 1.29 / 1.20 | A person's edit swaps provenance to "Edited by you" with a user glyph. |
| Read-only | `chat-card`<br>#FFFFFF / #262626 | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | deco 1.00 / 1.00 | In exports the author appears as static footer text. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Open. Disabled: not applicable (n/a). Loading or working: not applicable (n/a). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: Default. Human-edited: Edited by you (replaces it). Read-only: Read-only.

### M28. Status chips (static)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Working | `tone-ai-soft`<br>#F4E7FF / #3A2649 | `tone-ai-line`<br>#E1C9F8 / #5E3B75 | `tone-ai-fg`<br>#702E92 / #E7BCF1 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 7.10 / 8.28<br>Lc 77 / 70 | icon 5.17 / 6.11<br>deco 1.51 / 1.70 | AI-soft with a 6px ai-solid dot: "Working". Static; the mark is the motion. |
| Waiting on you | `tone-warning-soft`<br>#FEF3C7 / #41290D | `tone-warning-line`<br>#FDE68A / #664111 | `tone-warning-fg`<br>#92400E / #F7C56D | `tone-warning-solid`<br>#B45309 / #F3AA36 | 6.37 / 8.50<br>Lc 77 / 71 | icon 4.51 / 6.86<br>deco 1.25 / 1.68 | Amber with a 12px bulk user glyph: the one chip that asks for the person. |
| Applied | `tone-success-soft`<br>#D1FAE5 / #0F3728 | `tone-success-line`<br>#A7F3D0 / #18573F | `tone-success-fg`<br>#047857 / #89E4BB | `tone-success-solid`<br>#059669 / #60D8A7 | 4.84 / 8.69<br>Lc 68 / 74 | icon 3.32 / 7.44<br>deco 1.28 / 1.78 | Emerald with a bold tick; success is a badge, never a fill (PALETTE usage). |
| Sent | `tone-success-soft`<br>#D1FAE5 / #0F3728 | `tone-success-line`<br>#A7F3D0 / #18573F | `tone-success-fg`<br>#047857 / #89E4BB | `tone-success-solid`<br>#059669 / #60D8A7 | 4.84 / 8.69<br>Lc 68 / 74 | icon 3.32 / 7.44<br>deco 1.28 / 1.78 | Emerald, "Sent 12:41" mono time. |
| Edited by you | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.29 / 1.20 | Neutral with a user glyph and ink text: ownership is human, not a status hue. |
| Draft | `tone-ai-soft`<br>#F4E7FF / #3A2649 | `tone-ai-line`<br>#E1C9F8 / #5E3B75 | `tone-ai-fg`<br>#702E92 / #E7BCF1 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 7.10 / 8.28<br>Lc 77 / 70 | icon 5.17 / 6.11<br>deco 1.51 / 1.70 | AI-soft "Draft": made by Raya, not sent. |
| Failed | `tone-error-soft`<br>#FFE4E6 / #4D1E21 | `tone-error-line`<br>#FECDD3 / #773035 | `tone-error-fg`<br>#C8102E / #FCABAF | `tone-error-solid`<br>#E11D48 / #F77D84 | 4.90 / 7.60<br>Lc 65 / 64 | icon 3.91 / 5.40<br>deco 1.41 / 1.63 | Rose with a cross glyph. |
| Stopped | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | `tone-neutral-solid`<br>#717179 / #A1A1A1 | 6.62 / 6.77<br>Lc 78 / 59 | icon 4.29 / 5.26<br>deco 1.29 / 1.20 | Neutral with a square glyph. |
| Skipped or rejected | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.29 / 1.20 | Neutral; nothing went wrong. |
| Queued "Sends next" | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 6.62 / 6.77<br>Lc 78 / 59 | icon 6.62 / 6.77<br>deco 1.29 / 1.20 | Neutral with a clock glyph, mono ordinal when more than one. |
| Offline "Sends when online" | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.29 / 1.20 | Neutral; it will happen by itself. |
| Stale "As of 10:42" | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.29 / 1.20 | Neutral with Refresh in the footer. |

Coverage: Default: Draft. Hover: not applicable (static chips do not react (01 principle 7)). Pressed: not applicable (static). Focus-visible: not applicable (not focusable). Selected or active: not applicable (n/a). Disabled: Stopped, Skipped or rejected, Offline "Sends when online". Loading or working: Working, Queued "Sends next". Success or applied: Applied, Sent. Warning or needs-you: Waiting on you. Error: Failed. AI-proposed: Working, Draft. Human-edited: Edited by you. Read-only: Sent, Skipped or rejected, Stale "As of 10:42".

### M29. Suggestion follow-up chips

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-ai-wash`<br>3 stops | `tone-ai-edge`<br>3 stops | `tone-ai-fg`<br>#702E92 / #E7BCF1 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 7.52 / 9.26<br>Lc 81 / 72 | icon 5.47 / 6.83<br>edge 4.00 / 7.76 | Fully rounded pill with a subtle wash, 1px AI edge and a spark: AI-clickable reads as AI and as clickable (rule 3; ref 10.2 Shape of AI suggestions). |
| Hover | `tone-ai-soft`<br>#F4E7FF / #3A2649 | `tone-ai-edge`<br>3 stops | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.10 / 8.28<br>Lc 77 / 70 | edge 4.00 / 7.76 | Flattens to ai-soft, 100ms (ref 10 suggestion hover). |
| Pressed | `tone-ai-soft`<br>#F4E7FF / #3A2649 | `tone-ai-edge`<br>3 stops | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.10 / 8.28<br>Lc 77 / 70 | edge 4.00 / 7.76 | scale 0.97, then fills the composer (never runs a write) and the chips leave. |
| Focus-visible | `tone-ai-wash`<br>3 stops | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.52 / 9.26<br>Lc 81 / 72 | edge 6.25 / 9.14 | Ring; arrow keys move along the chip row. |
| Disabled (run live) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-subtle`<br>#717179 / #868686 | none | 4.29 / 3.73<br>Lc 65 / 33 (disabled, exempt) | deco 1.29 / 1.42 | Older turns' chips go flat while a run is live, then hide. |
| Read-only (history) | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | n/a | Not shown on older turns; only the latest turn keeps its chips. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: not applicable (n/a). Disabled: Disabled (run live). Loading or working: not applicable (clicking fills the box instantly). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: Default. Human-edited: not applicable (n/a). Read-only: Read-only (history).

### M30. Message actions (copy, like, dislike, retry, versions)

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Icon default | none | none | none | `fg-muted`<br>#545460 / #B7B7B7 | n/a | icon 7.46 / 8.94 | 28px ghost icon buttons, 16px linear icons in muted (7.5:1 light, 10.5:1 dark); visible on the latest turn, on hover for older ones (01 §1.9 Claude action bar). |
| Icon hover | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>deco 1.13 / 1.32 | Neutral-soft disc, ink icon, tooltip with arrow and kbd (rule 21). |
| Icon pressed | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.32 | scale 0.92 for 100ms. |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 9.45 / 14.2<br>edge 6.25 / 9.14 | Ring radius 8. |
| Copy: copied | none | none | `tone-success-fg`<br>#047857 / #89E4BB | `tone-success-fg`<br>#047857 / #89E4BB | 5.48 / 11.8<br>Lc 77 / 78 | icon 5.48 / 11.8 | Copy morphs to a bold check plus "Copied" for 1500ms, then morphs back (rule 9). |
| Like: active | `tone-brand-subtle`<br>#E7FCED / #142C1A | none | none | `tone-brand-solid`<br>#098630 / #84D799 | n/a | icon 4.38 / 8.66<br>deco 1.07 / 1.20 | Fills to bulk in brand green with a 1 to 1.2 to 1 pop; dislike clears (mutually exclusive) (rule 9). |
| Dislike: active | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>deco 1.13 / 1.32 | Fills to bulk in ink, not red (feedback is not an error); a reason popover opens below. |
| Retry: in progress | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg`<br>#454551 / #E5E5E5 | 7.46 / 8.94<br>Lc 86 / 62 | icon 9.45 / 14.2 | Icon turns once per 800ms while the new turn starts, label "Retrying"; stops when the new mark appears. |
| Retry: done (versions) | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 7.46 / 8.94<br>Lc 86 / 62 | icon 7.46 / 8.94 | Mono "2 / 2" stepper with ghost arrows appears at full size (01 §1.9: avoid the tiny control). |
| Disabled (run live) | none | none | none | `fg-subtle`<br>#717179 / #868686 | n/a | icon 4.84 / 4.92 | Retry disabled while this turn is live: "Stop first". |
| Copy failed | none | none | `tone-error-fg`<br>#C8102E / #FCABAF | `tone-error-solid`<br>#E11D48 / #F77D84 | 5.88 / 9.89<br>Lc 77 / 68 | icon 4.70 / 7.02 | Rare: "Couldn't copy" in error-fg for 1500ms. |

Coverage: Default: Icon default. Hover: Icon hover. Pressed: Icon pressed. Focus-visible: Focus-visible. Selected or active: Like: active, Dislike: active. Disabled: Disabled (run live). Loading or working: Retry: in progress. Success or applied: Copy: copied, Retry: done (versions). Warning or needs-you: not applicable (n/a). Error: Copy failed. AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Icon default.

### M31. Turn notices: error, partial, stopped, stall, offline

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Error notice | `tone-error-subtle`<br>#FFF1F2 / #3F191C | none | `fg`<br>#454551 / #E5E5E5 | `tone-error-solid`<br>#E11D48 / #F77D84 | 8.60 / 12.2<br>Lc 85 / 88 | icon 4.28 / 6.01<br>deco 1.10 / 1.17 | Tonal banner in the turn: bulk icon on error-soft tile, "Gmail didn't answer. Nothing was sent." plus Try again (outline) and the fix (tonal) (ref 11.2 SAP, 11.3 MUI retryable). |
| Partial notice | `tone-warning-subtle`<br>#FFFBEB / #35220C | none | `fg`<br>#454551 / #E5E5E5 | `tone-warning-solid`<br>#B45309 / #F3AA36 | 9.11 / 12.0<br>Lc 89 / 88 | icon 4.84 / 7.66<br>deco 1.04 / 1.18 | "3 of 4 done. Calendar didn't answer." with Retry Calendar (ref 11.7 Shape of AI follow up). |
| Stopped notice | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `tone-neutral-solid`<br>#717179 / #A1A1A1 | 8.39 / 10.8<br>Lc 84 / 86 | icon 4.29 / 5.26<br>deco 1.13 / 1.32 | "Stopped. Nothing was sent." with Resume and Edit request (ref 11.6 Linear stop). |
| Stall notice (30s) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.13 / 1.32 | "Taking longer than usual." with Keep waiting and Stop; neutral (ref 11.4). |
| Offline strip | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.13 / 1.32 | Above the composer: "You're offline. Runs already started keep going." (03 T15). |
| Back online | `tone-success-subtle`<br>#ECFDF5 / #0E2E21 | none | `fg`<br>#454551 / #E5E5E5 | `tone-success-solid`<br>#059669 / #60D8A7 | 8.97 / 11.6<br>Lc 88 / 87 | icon 3.58 / 8.30<br>deco 1.05 / 1.22 | "Back online" for 2s, then leaves. |
| Hover on action | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 1.13 / 1.32 | Buttons inside follow M21 to M24. |
| Focus | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 14.2<br>Lc 92 / 90 | edge 6.25 / 9.14 | Focus moves to Try again on error (ref 11.4). |

Coverage: Default: Stopped notice. Hover: Hover on action. Pressed: not applicable (see buttons). Focus-visible: Focus. Selected or active: not applicable (n/a). Disabled: Offline strip. Loading or working: Stall notice (30s). Success or applied: Back online. Warning or needs-you: Partial notice. Error: Error notice. AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Stopped notice.

### M32. Approval row actions (per field accept and reject)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Accept default | `tone-success-subtle`<br>#ECFDF5 / #0E2E21 | `tone-success-edge`<br>#059669 / #059669 | none | `tone-success-fg`<br>#047857 / #89E4BB | n/a | icon 5.21 / 9.70<br>edge 3.77 / 4.02 | 24px tonal success icon button with a plain bold tick (rule 20: no tick in a circle). |
| Reject default | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 9.06 / 12.0<br>edge 4.84 / 5.86 | 24px tonal neutral icon button with a plain cross. |
| Hover | `tone-success-soft`<br>#D1FAE5 / #0F3728 | `tone-success-edge`<br>#059669 / #059669 | none | `tone-success-fg`<br>#047857 / #89E4BB | n/a | icon 4.84 / 8.69<br>edge 3.77 / 4.02 | Deeper fill, tooltip "Accept field A". |
| Pressed | `tone-success-soft`<br>#D1FAE5 / #0F3728 | `tone-success-edge`<br>#059669 / #059669 | none | `tone-success-fg`<br>#047857 / #89E4BB | n/a | icon 4.84 / 8.69<br>edge 3.77 / 4.02 | scale 0.94. |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | `tone-success-fg`<br>#047857 / #89E4BB | n/a | icon 5.48 / 10.0<br>edge 6.25 / 7.72 | Ring. |
| Accepted (on) | `tone-success-soft`<br>#D1FAE5 / #0F3728 | `tone-success-edge`<br>#059669 / #059669 | none | `tone-success-fg`<br>#047857 / #89E4BB | n/a | icon 4.84 / 8.69<br>edge 3.77 / 4.02 | Stays pressed (aria-pressed), bulk check; the other clears. |
| Rejected (on) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-edge`<br>#717179 / #A1A1A1 | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>edge 4.84 / 5.86 | Cross stays pressed; row dims (M15). |
| Disabled | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | none | `fg-subtle`<br>#717179 / #868686 | n/a | icon 4.64 / 4.16<br>deco 1.29 / 1.20 | While the card is still writing. |

Coverage: Default: Accept default, Reject default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Accepted (on). Disabled: Disabled. Loading or working: not applicable (n/a). Success or applied: Accepted (on). Warning or needs-you: not applicable (see M15 conflict). Error: Rejected (on). AI-proposed: not applicable (the row carries the AI marker). Human-edited: not applicable (see M15). Read-only: not applicable (hidden).

### M33. Utility pills: Jump to latest, 1 waiting, 1 queued

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Jump to latest | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 9.45 / 12.0<br>Lc 92 / 88 | icon 9.45 / 12.0<br>edge 4.84 / 6.94 | Card pill, control-line edge, --shadow-md, mono "12 new lines" (ref 3 scroll follow). |
| Hover | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 9.06 / 12.0<br>Lc 89 / 88 | edge 4.84 / 6.94 | Subtle fill. |
| Pressed | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | edge 4.84 / 6.94 | scale 0.97. |
| Focus | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 14.2<br>Lc 92 / 90 | edge 6.25 / 9.14 | Ring. |
| 1 waiting | `tone-warning-soft`<br>#FEF3C7 / #41290D | `tone-warning-edge`<br>#B45309 / #D97706 | `tone-warning-fg`<br>#92400E / #F7C56D | `tone-warning-solid`<br>#B45309 / #F3AA36 | 6.37 / 8.50<br>Lc 77 / 71 | icon 4.51 / 6.86<br>edge 5.02 / 5.63 | Amber pill when an awaiting card is off screen (03 T9). |
| 1 queued | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | edge 4.84 / 6.94 | Neutral pill when the queued bubble is off screen. |
| Disabled | none | none | `fg-subtle`<br>#717179 / #868686 | none | 4.84 / 4.92<br>Lc 74 / 37 (disabled, exempt) | n/a | n/a in practice: pills hide instead. |

Coverage: Default: Jump to latest. Hover: Hover. Pressed: Pressed. Focus-visible: Focus. Selected or active: not applicable (n/a). Disabled: Disabled. Loading or working: 1 queued. Success or applied: not applicable (n/a). Warning or needs-you: 1 waiting. Error: not applicable (n/a). AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: not applicable (n/a).

### M34. Tooltip (with arrow)

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `inverse`<br>#171725 / #262626 | none | `inverse-fg`<br>#FAFAFB / #FAFAFA | none | 17.0 / 14.5<br>Lc 103 / 101 | deco 17.7 / 1.18 | Inverse ink in light, raised with hairline in dark (rule 21); 12/500, kbd chips in Geist Mono. |

Coverage: Default: Default. Hover: not applicable (not interactive). Pressed: not applicable (n/a). Focus-visible: not applicable (n/a). Selected or active: not applicable (n/a). Disabled: not applicable (n/a). Loading or working: not applicable (n/a). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Default.

### K1. Composer container

Sits on `chat-canvas` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Rest, Agent | `chat-card`<br>#FFFFFF / #262626 | `tone-ai-edge`<br>3 stops | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | edge 4.00 / 7.76 | Plain surface with a 1px AI outline. The focus shadow stays outside. |
| Hover | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | edge 4.84 / 6.94 | Border to control-line so the whole box reads as one target. |
| Focus-within, Agent | `chat-card`<br>#FFFFFF / #262626 | `tone-ai-edge`<br>3 stops | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.00 / 7.76 | 1px static --ai-gradient border plus a blurred all-sides bloom at 12% (opacity only): Raya may act (PALETTE gradient use; ref 12.1 Doctor Agent prefilled border, rebuilt static). |
| Focus-within, Ask only | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.84 / 6.94 | No gradient: Ask only changes nothing, so no AI presence (06 §5.1). |
| Prefilled by Raya | `chat-card`<br>#FFFFFF / #262626 | `tone-ai-edge`<br>3 stops | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.00 / 7.76 | Gradient border without focus plus a "Suggested by Raya" tag in the context row; it stays until send even after edits (06 §5.5). |
| Agent working (live run) | `chat-card`<br>#FFFFFF / #262626 | `tone-ai-edge`<br>3 stops | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.00 / 7.76 | Stays enabled. The gradient border holds while Raya answers so presence lives on the composer edge, not an orb (ref 1.4 Apple edge glow; PALETTE "while Raya answers"). |
| Drag over | `tone-brand-subtle`<br>#E7FCED / #142C1A | `tone-brand-edge`<br>#098630 / #458450 | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.82 / 9.84<br>Lc 76 / 76 | edge 4.70 / 3.99 | Dashed 1px brand edge, "Drop to attach" in brand-fg; no full-page overlay (03 C3). |
| Recording | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.84 / 6.94 | Neutral edge: your voice is ink, not AI (06 §0.3). The tools row becomes the recording bar (K11). |
| Needs you (approval waiting) | `chat-card`<br>#FFFFFF / #262626 | `input`<br>#D0D5DD / rgb(255 255 255 / 0.15) | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | deco 1.47 / 1.58 | Composer stays neutral; the "1 waiting" pill sits above it (M33). |
| Send failed | `chat-card`<br>#FFFFFF / #262626 | `tone-error-edge`<br>#E11D48 / #E11D48 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.70 / 3.82 | Text and chips restored, 1px error edge, "Not sent. Try again." under the box (06 §5.6). |
| Offline | `chat-card`<br>#FFFFFF / #262626 | `input`<br>#D0D5DD / rgb(255 255 255 / 0.15) | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | deco 1.47 / 1.58 | Fully usable; placeholder "Offline. Sends when you're back". |
| Read-only (demo) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-subtle`<br>#717179 / #868686 | none | 4.64 / 4.16<br>Lc 71 / 35 (disabled, exempt) | deco 1.29 / 1.42 | Same layout, nothing focusable. |

Coverage: Default: Rest, Agent. Hover: Hover. Pressed: not applicable (n/a). Focus-visible: Focus-within, Agent, Focus-within, Ask only. Selected or active: Drag over, Recording. Disabled: Offline. Loading or working: Agent working (live run), Recording. Success or applied: not applicable (n/a). Warning or needs-you: Needs you (approval waiting). Error: Send failed. AI-proposed: Focus-within, Agent, Prefilled by Raya. Human-edited: Prefilled by Raya. Read-only: Read-only (demo).

### K2. Composer text

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Placeholder | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | n/a | "Ask about Northstar Bio" in muted (it is text, 4.5:1) (PALETTE usage). |
| Typed | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | n/a | 15/24 on page, 14/22 in the panel. |
| Interim dictation | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | n/a | Interim words muted, final words ink; the class flips instantly (ref 8.8 Granola grey until final). |
| Final dictation | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | n/a | Final words ink; new words enter with opacity and 4px rise (06 §6.3). |
| Landed transcript highlight | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 1.13 / 1.11 | Neutral-soft behind text that just landed, fading over 1200ms (03 C5). |
| Prefilled by Raya | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | n/a | Text stays ink; the border and tag carry provenance. |
| Mention token (record) | `tone-brand-subtle`<br>#E7FCED / #142C1A | `tone-brand-line`<br>#A3F1B0 / #2C4F31 | `tone-brand-fg`<br>#097028 / #95E3A8 | none | 5.82 / 9.84<br>Lc 76 / 76 | deco 1.33 / 1.64 | Atomic token in the same tint as a record citation, so "@Northstar Bio" and its citation look related. |

Coverage: Default: Placeholder. Hover: not applicable (n/a). Pressed: not applicable (n/a). Focus-visible: not applicable (see K1). Selected or active: Typed. Disabled: not applicable (see K1 read-only). Loading or working: Interim dictation. Success or applied: Final dictation. Warning or needs-you: not applicable (see K13 counter). Error: not applicable (see K1). AI-proposed: Prefilled by Raya. Human-edited: Landed transcript highlight. Read-only: Mention token (record).

### K3. Attach button (paperclip, opens the context menu)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>deco 1.13 / 1.11 | 32px round tonal button, 18px linear paperclip in ink (8.4:1 light, 10.3:1 dark): distinct from ghost icons, not a bare plus (feedback 8; ref 7.4 Raycast). |
| Hover | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.37 | Deeper fill, tooltip "Attach and add context ⌘U". |
| Pressed | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.37 | scale 0.94. |
| Focus-visible | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>edge 6.25 / 7.72 | Ring. |
| Open | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.37 | Paperclip swaps to bulk while the menu is open (rule 2). |
| Disabled (5 files) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | none | `fg-subtle`<br>#717179 / #868686 | n/a | icon 4.64 / 4.16<br>deco 1.04 / 1.00 | Reason "5 files at most" in the tooltip. |
| Error (drop rejected) | `tone-error-subtle`<br>#FFF1F2 / #3F191C | none | none | `tone-error-solid`<br>#E11D48 / #F77D84 | n/a | icon 4.28 / 6.01<br>deco 1.10 / 1.01 | Flashes error-subtle for 1200ms with the reason under the box. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Open. Disabled: Disabled (5 files). Loading or working: not applicable (uploads show on chips). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: Error (drop rejected). AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Disabled (5 files).

### K4. Mode segmented control (Agent | Ask only)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Track | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | none | none | n/a | deco 1.29 / 1.20 | 28px track radius 8 with 2px inset; two segments with icon and label (feedback round 2: a segmented control, not a dropdown). |
| Agent selected | `tone-ai-wash`<br>3 stops | `tone-ai-edge`<br>3 stops | `tone-ai-fg`<br>#702E92 / #E7BCF1 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 7.52 / 9.26<br>Lc 81 / 72 | icon 5.47 / 6.83<br>edge 4.00 / 6.55 | Thumb in the AI gradient fill with a 1px gradient stroke, bulk flash icon: Raya may act (rule 2, rule 3). |
| Ask only selected | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 9.45 / 12.0<br>Lc 92 / 88 | icon 9.45 / 12.0<br>edge 4.84 / 5.86 | Card-white thumb with a control-line edge and bulk message-question icon: neutral, nothing changes. |
| Unselected segment | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 7.46 / 7.55<br>Lc 86 / 60 | icon 7.46 / 7.55 | Muted label and linear icon. |
| Unselected hover | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 8.39 / 10.8<br>Lc 84 / 86 | icon 8.39 / 10.8<br>deco 1.13 / 1.11 | Soft fill on the segment only. |
| Pressed | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | `fg`<br>#454551 / #E5E5E5 | none | 7.33 / 12.5<br>Lc 75 / 88 | deco 1.29 / 1.37 | Thumb slides with transform (150ms --ease-standard). |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 6.25 / 7.72 | Radio group: arrows move, ring on the group (rule 18). |
| Disabled (recording, read-only) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg-subtle`<br>#717179 / #868686 | none | 4.64 / 4.16<br>Lc 71 / 35 (disabled, exempt) | deco 1.04 / 1.00 | Temporarily hidden while recording. The input and recording footer provide status. |

Coverage: Default: Track, Unselected segment. Hover: Unselected hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Agent selected, Ask only selected. Disabled: Disabled (recording, read-only). Loading or working: not applicable (n/a). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: Agent selected. Human-edited: not applicable (n/a). Read-only: Disabled (recording, read-only).

### K5. Agent picker (teammate face, name, role)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.13 / 1.11 | Borderless tonal teammate pill holds a 20px face and the current name. The picker lists roles. |
| Hover | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 7.33 / 12.5<br>Lc 75 / 88 | icon 7.33 / 12.5<br>deco 1.29 / 1.20 | Deeper fill; tooltip "Choose who handles this ⌘." |
| Pressed | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | `fg`<br>#454551 / #E5E5E5 | none | 7.33 / 12.5<br>Lc 75 / 88 | deco 1.29 / 1.37 | scale 0.97. |
| Focus-visible | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | edge 6.25 / 7.72 | Ring. |
| Open | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | `fg`<br>#454551 / #E5E5E5 | none | 7.33 / 12.5<br>Lc 75 / 88 | deco 1.29 / 1.37 | Open state deepens the tonal fill. |
| Locked (agent page) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.15 / 7.55<br>Lc 83 / 60 | deco 1.04 / 1.00 | No chevron on an agent page; "Messages go to Sachin" tooltip. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Open. Disabled: Locked (agent page). Loading or working: not applicable (n/a). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: not applicable (faces carry identity; no AI tint on the trigger). Human-edited: not applicable (n/a). Read-only: Locked (agent page).

### K6. Mic split button (mic + voice options)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>deco 1.13 / 1.11 | 32px tonal mic plus a 20px chevron segment: the mic has its own look, never a grey glyph (feedback 8). |
| Hover | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.37 | Tooltip "Dictate ⌘⇧M". |
| Pressed | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 7.33 / 12.5<br>deco 1.29 / 1.37 | scale 0.94; then the bar morphs (K11). |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 9.45 / 12.0<br>edge 6.25 / 7.72 | Ring on each segment. |
| Arming (permission prompt) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg`<br>#454551 / #E5E5E5 | 6.62 / 6.77<br>Lc 78 / 59 | icon 8.39 / 10.8<br>deco 1.13 / 1.11 | "Allow the mic to dictate" under the box while the browser prompt is open. |
| Recording (active) | `tone-error-subtle`<br>#FFF1F2 / #3F191C | none | none | `tone-error-solid`<br>#E11D48 / #F77D84 | n/a | icon 4.28 / 6.01<br>deco 1.10 / 1.01 | The recording controls replace the entire normal composer footer. |
| Blocked | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `tone-error-fg`<br>#C8102E / #FCABAF | `fg-subtle`<br>#717179 / #868686 | 5.64 / 8.35<br>Lc 74 / 66 | icon 4.64 / 4.16<br>deco 1.04 / 1.00 | Mic with a slash and "Mic is blocked. Allow it in site settings." No fake wave (06 C4b). |
| Read-only | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | none | `fg-subtle`<br>#717179 / #868686 | n/a | icon 4.64 / 4.16<br>deco 1.04 / 1.00 | Not focusable. |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Recording (active). Disabled: Blocked. Loading or working: Arming (permission prompt). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: Blocked. AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Read-only.

### K7. Send, Stop, Queue

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Empty | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg-subtle`<br>#717179 / #868686 | n/a | icon 4.29 / 3.73<br>deco 1.13 / 1.11 | aria-disabled with tooltip "Type a message"; arrow still 4.3:1 (06 §5.6). |
| Ready | `tone-brand-fill`<br>#097028 / #098630 | none | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | Brand fill, arrow-up bold; dark uses green-600 so ready vs empty clears 3:1. |
| Hover | `tone-brand-fill-hover`<br>#075B22 / #0D762F | none | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 8.31 / 5.75<br>deco 8.31 / 2.63 | Tooltip "Send ↵"; one step darker in both modes. |
| Pressed | `tone-brand-fill-hover`<br>#075B22 / #0D762F | none | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 8.31 / 5.75<br>deco 8.31 / 2.63 | scale 0.94, arrow springs up 2px (ref 7 send). |
| Focus-visible | `tone-brand-fill`<br>#097028 / #098630 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 6.25 / 4.70<br>edge 6.25 / 7.72 | Ring. |
| Stop (run live, box empty) | `tone-neutral-fill`<br>#171725 / #FAFAFA | none | none | `tone-neutral-on-fill`<br>#FAFAFB / #0A0A0A | n/a | icon 17.0 / 19.0<br>edge 17.7 / 14.5 | Ink disc with a rounded square, same slot (01 §1.1 Claude send becomes stop). |
| Stop hover | `tone-neutral-fill-hover`<br>#2C2C35 / #E5E5E5 | none | none | `tone-neutral-on-fill`<br>#FAFAFB / #0A0A0A | n/a | icon 13.3 / 15.7<br>edge 13.8 / 12.0 | Tooltip "Stop Esc". |
| Queue (run live, text typed) | `tone-brand-fill`<br>#097028 / #098630 | none | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | Send stays brand with a 10px clock badge; tooltip "Sends next ↵". A 28px Stop sits to its left. |
| Steer (planning or running) | `tone-brand-fill`<br>#097028 / #098630 | none | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | Tooltip "Add to this run ↵"; the sent bubble gets the AI steer tag (03 §6). |
| Sending (guard) | `tone-brand-fill`<br>#097028 / #098630 | none | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | One frame only; the button is Stop by the next frame. |
| Error (send failed) | `tone-brand-fill`<br>#097028 / #098630 | none | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | Button returns to Ready; the reason sits under the box. |
| Read-only | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | none | `fg-subtle`<br>#717179 / #868686 | n/a | icon 4.64 / 4.16<br>deco 1.04 / 1.00 | Inert. |

Coverage: Default: Empty, Ready. Hover: Hover, Stop hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: not applicable (n/a). Disabled: Empty. Loading or working: Stop (run live, box empty), Queue (run live, text typed). Success or applied: Sending (guard). Warning or needs-you: not applicable (n/a). Error: Error (send failed). AI-proposed: Steer (planning or running). Human-edited: not applicable (n/a). Read-only: Read-only.

### K8. Scope chip (Asking about Northstar Bio)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Default | `tone-action-subtle`<br>#EEEEFF / #202344 | `tone-action-line`<br>#B5B4F2 / #3F437F | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | `tone-action-solid`<br>#4B4AD5 / #99A3F6 | 7.37 / 8.86<br>Lc 79 / 69 | icon 5.65 / 6.44<br>deco 1.95 / 1.67 | Info tonal: record glyph (bulk), short name, chevron when switchable; never reads as AI or as an action (06 §6.2). |
| Hover | `tone-action-soft`<br>#D8D8FA / #272A52 | `tone-action-line`<br>#B5B4F2 / #3F437F | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 6.09 / 7.97<br>Lc 67 / 67 | deco 1.95 / 1.67 | Deeper fill. |
| Pressed | `tone-action-soft`<br>#D8D8FA / #272A52 | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 6.09 / 7.97<br>Lc 67 / 67 | deco 1.39 / 1.11 | Opens recent records plus search. |
| Focus-visible | `tone-action-subtle`<br>#EEEEFF / #202344 | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 7.37 / 8.86<br>Lc 79 / 69 | edge 6.25 / 7.72 | Ring. |
| Pinned | `tone-action-soft`<br>#D8D8FA / #272A52 | `tone-action-edge`<br>#4B4AD5 / #6C6BDE | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | `tone-action-solid`<br>#4B4AD5 / #99A3F6 | 6.09 / 7.97<br>Lc 67 / 67 | icon 4.67 / 5.80<br>edge 6.48 / 3.46 | Pin glyph bulk, edge strengthens: scope no longer follows the page. |
| Locked | `tone-action-subtle`<br>#EEEEFF / #202344 | `tone-action-line`<br>#B5B4F2 / #3F437F | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 7.37 / 8.86<br>Lc 79 / 69 | deco 1.95 / 1.67 | No chevron; "Scope follows this page" on click. |
| Changed by navigation | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | none | 7.50 / 7.94<br>Lc 80 / 67 | deco 1.13 / 1.11 | Accent highlight fades over 1200ms behind the chip (09 T11). |

Coverage: Default: Default. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: Pinned. Disabled: Locked. Loading or working: not applicable (n/a). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: not applicable (scope is a fact, not AI). Human-edited: Changed by navigation. Read-only: Locked.

### K9. Attachment chip

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Uploaded | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.29 / 1.20 | Neutral tonal chip (rule 17: never a white box with a grey border): type icon bulk, middle-truncated name, mono size. |
| Uploading | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg`<br>#454551 / #E5E5E5 | `tone-brand-solid`<br>#098630 / #84D799 | 8.39 / 10.8<br>Lc 84 / 86 | icon 4.18 / 7.86<br>deco 1.29 / 1.20 | 14px determinate ring in brand-solid driven by real progress, only after 300ms; mono % after 10s (03 C3). |
| Hover | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 7.33 / 12.5<br>Lc 75 / 88 | icon 7.33 / 12.5<br>deco 1.29 / 1.37 | Remove button shows as a frosted disc (rule 19). |
| Pressed (remove) | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | `fg`<br>#454551 / #E5E5E5 | none | 7.33 / 12.5<br>Lc 75 / 88 | deco 1.29 / 1.37 | Disc scales 0.94; chip leaves with opacity and scale, siblings FLIP (ref 7 chip removed). |
| Focus-visible | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | edge 6.25 / 7.72 | Ring; Backspace removes. |
| Too big or unreadable | `tone-error-subtle`<br>#FFF1F2 / #3F191C | `tone-error-line`<br>#FECDD3 / #773035 | `tone-error-fg`<br>#C8102E / #FCABAF | `tone-error-solid`<br>#E11D48 / #F77D84 | 5.36 / 8.47<br>Lc 71 / 66 | icon 4.28 / 6.01<br>deco 1.41 / 1.63 | "Too big. Max 25 MB" inline on the chip. |
| Over the 5 file limit | `tone-warning-subtle`<br>#FFFBEB / #35220C | `tone-warning-line`<br>#FDE68A / #664111 | `tone-warning-fg`<br>#92400E / #F7C56D | `tone-warning-solid`<br>#B45309 / #F3AA36 | 6.84 / 9.50<br>Lc 81 / 73 | icon 4.84 / 7.66<br>deco 1.25 / 1.68 | "5 files at most"; the sixth is not added. |
| In a sent bubble | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 9.45 / 12.0<br>Lc 92 / 88 | icon 7.46 / 7.55<br>deco 1.29 / 1.20 | Sits above the bubble on the card surface; opens a preview. |

Coverage: Default: Uploaded. Hover: Hover. Pressed: Pressed (remove). Focus-visible: Focus-visible. Selected or active: not applicable (n/a). Disabled: In a sent bubble. Loading or working: Uploading. Success or applied: Uploaded. Warning or needs-you: Over the 5 file limit. Error: Too big or unreadable. AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: In a sent bubble.

### K10. Skill, saved prompt and teammate tokens

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Skill chip (armed) | `tone-ai-subtle`<br>#F8F0FF / #2F1E3A | `tone-ai-line`<br>#E1C9F8 / #5E3B75 | `tone-ai-fg`<br>#702E92 / #E7BCF1 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 7.58 / 9.40<br>Lc 81 / 72 | icon 5.51 / 6.94<br>deco 1.51 / 1.70 | A skill is an AI capability, so it wears the AI tint with the ai-mark (rule 3). |
| Teammate mention | `tone-ai-subtle`<br>#F8F0FF / #2F1E3A | `tone-ai-line`<br>#E1C9F8 / #5E3B75 | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.58 / 9.40<br>Lc 81 / 72 | deco 1.51 / 1.70 | Face 16 plus name. |
| Saved prompt chip | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.29 / 1.20 | A person's saved text, so neutral. |
| Hover | `tone-ai-soft`<br>#F4E7FF / #3A2649 | none | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.10 / 8.28<br>Lc 77 / 70 | deco 1.19 / 1.12 | Remove disc appears. |
| Pressed | `tone-ai-soft`<br>#F4E7FF / #3A2649 | none | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.10 / 8.28<br>Lc 77 / 70 | deco 1.19 / 1.12 | Opens the skill details. |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 8.42 / 9.27<br>Lc 88 / 72 | edge 6.25 / 7.72 | Ring. |
| Disabled (skill unavailable) | `tone-neutral-subtle`<br>#FAFAFB / #262626 | none | `fg-subtle`<br>#717179 / #868686 | none | 4.64 / 4.16<br>Lc 71 / 35 (disabled, exempt) | deco 1.04 / 1.00 | "Needs Gmail" tooltip. |

Coverage: Default: Skill chip (armed), Saved prompt chip. Hover: Hover. Pressed: Pressed. Focus-visible: Focus-visible. Selected or active: not applicable (n/a). Disabled: Disabled (skill unavailable). Loading or working: not applicable (n/a). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: Skill chip (armed), Teammate mention. Human-edited: not applicable (n/a). Read-only: Disabled (skill unavailable).

### K11. Recording bar (Dictate and Talk)

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Bar surface | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 1.13 / 1.11 | Neutral-subtle band replacing the tools row, radius 10, no outline (06 "box in a box" rule). |
| Live waveform bars | none | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | edge 9.45 / 12.0 | Ink bars, 2.5px wide, scaleY from real RMS (ref 8.1 ElevenLabs live waveform, 12.3 VoiceRx analyser). |
| Silence and paused bars | none | none | none | `fg-subtle`<br>#717179 / #868686 | n/a | edge 4.84 / 4.16 | Ease flat to a 12% floor line; paused bars dim to subtle (ref 8 silence, pause). |
| Recording dot and ring | none | none | `fg`<br>#454551 / #E5E5E5 | `tone-error-solid`<br>#E11D48 / #F77D84 | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.70 / 5.92 | 6px dot with a pulsing ring (scale and opacity), always beside the word "Listening" (ref 12.4 VoiceRx ring). |
| Timer | none | none | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | n/a | Geist Mono tabular 0:07; stops while paused. |
| Pause and resume | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>deco 1.13 / 1.11 | 28px tonal icon; pause bars morph to the mic glyph and back (rotate and scale crossfade, 150ms) (rule 9). |
| Paused label | none | none | `fg-muted`<br>#545460 / #B7B7B7 | `fg-muted`<br>#545460 / #B7B7B7 | 7.46 / 7.55<br>Lc 86 / 60 | icon 7.46 / 7.55 | "Paused" muted; nothing is wrong. |
| Cancel | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 8.39 / 10.8<br>deco 1.13 / 1.11 | 28px tonal neutral cross (rule 20); Esc. Discard restores the box exactly. |
| Done (Dictate) | `tone-brand-fill`<br>#097028 / #098630 | none | none | `tone-brand-on-fill`<br>#FFFFFF / #FFFFFF | n/a | icon 6.25 / 4.70<br>edge 6.25 / 3.22 | Solid brand check: the one primary of the bar; Enter. Text is already in the box, nothing sends. |
| Focus-visible | none | `ring` 2px, 2px offset<br>#097028 / #7BCA93 | none | `fg`<br>#454551 / #E5E5E5 | n/a | icon 9.45 / 12.0<br>edge 6.25 / 7.72 | Ring on each control. |
| Mode switch Dictate or Talk | `chat-card`<br>#FFFFFF / #262626 | `tone-neutral-edge`<br>#717179 / #A1A1A1 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 12.0<br>Lc 92 / 88 | edge 4.84 / 5.86 | Mini segmented control, neutral thumb; Talk shows its AI tint only once Raya speaks. |
| No speech (8s) | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | n/a | "Didn't catch that." in muted; the bar stays. |
| Mic lost mid-take | `tone-error-subtle`<br>#FFF1F2 / #3F191C | none | `fg`<br>#454551 / #E5E5E5 | `tone-error-solid`<br>#E11D48 / #F77D84 | 8.60 / 12.2<br>Lc 85 / 88 | icon 4.28 / 6.01<br>deco 1.10 / 1.01 | "Mic disconnected. Your words so far are kept." with Resume. |
| Read-only | none | none | `fg-subtle`<br>#717179 / #868686 | none | 4.84 / 4.16<br>Lc 74 / 35 (disabled, exempt) | n/a | Never shown in demos. |

Coverage: Default: Bar surface, Timer, Cancel. Hover: Pause and resume. Pressed: Pause and resume. Focus-visible: Focus-visible. Selected or active: Recording dot and ring, Mode switch Dictate or Talk. Disabled: Silence and paused bars. Loading or working: Bar surface, Live waveform bars. Success or applied: Done (Dictate). Warning or needs-you: Paused label, No speech (8s). Error: Mic lost mid-take. AI-proposed: not applicable (your voice is ink; Raya's voice in Talk is K12). Human-edited: not applicable (n/a). Read-only: Read-only.

### K12. Talk mode: Raya speaking

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Listening to you | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | none | 8.39 / 10.8<br>Lc 84 / 86 | deco 1.13 / 1.11 | Same ink waveform as Dictate. |
| Sending your turn | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.13 / 1.11 | Bars collapse into a line that hands off to the turn mark. |
| Raya speaking | `tone-ai-subtle`<br>#F8F0FF / #2F1E3A | `tone-ai-edge`<br>3 stops | `tone-ai-fg`<br>#702E92 / #E7BCF1 | none | 7.58 / 9.40<br>Lc 81 / 72 | edge 4.00 / 6.55 | Bars switch to the AI gradient and follow the reply audio level: your voice is ink, Raya's voice is AI (ref 1.2 Gemini direction, 8.6 ChatGPT voice in chat). |
| Waiting on you (approval) | `tone-warning-subtle`<br>#FFFBEB / #35220C | none | `tone-warning-fg`<br>#92400E / #F7C56D | none | 6.84 / 9.50<br>Lc 81 / 73 | deco 1.04 / 1.00 | Talk never approves by voice: "Approve on screen to continue." |
| Turn done | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.13 / 1.11 | Returns to listening after 600ms. |
| Error | `tone-error-subtle`<br>#FFF1F2 / #3F191C | none | `fg`<br>#454551 / #E5E5E5 | `tone-error-solid`<br>#E11D48 / #F77D84 | 8.60 / 12.2<br>Lc 85 / 88 | icon 4.28 / 6.01<br>deco 1.10 / 1.01 | "Couldn't play the reply. It's in the thread." |

Coverage: Default: Listening to you. Hover: not applicable (see controls). Pressed: not applicable (see controls). Focus-visible: not applicable (see controls). Selected or active: Listening to you. Disabled: not applicable (n/a). Loading or working: Sending your turn. Success or applied: Turn done. Warning or needs-you: Waiting on you (approval). Error: Error. AI-proposed: Raya speaking. Human-edited: not applicable (n/a). Read-only: not applicable (n/a).

### K13. Counter, hint line, restored-draft strip

Sits on `chat-card` (#FFFFFF / #262626).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Hint line | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 7.55<br>Lc 86 / 60 | n/a | "Goes to Sachin, Outbound" 12/16 muted after 400ms idle (03 C2). |
| Counter near limit | none | none | `tone-warning-fg`<br>#92400E / #F7C56D | none | 7.09 / 9.49<br>Lc 84 / 73 | n/a | Mono "7,412 / 8,000" from 7,000 characters. |
| Counter over limit | none | none | `tone-error-fg`<br>#C8102E / #FCABAF | none | 5.88 / 8.35<br>Lc 77 / 66 | n/a | "412 over. Shorten or attach as a file." Send aria-disabled. |
| Restored draft strip | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 8.39 / 10.8<br>Lc 84 / 86 | icon 6.62 / 6.77<br>deco 1.13 / 1.11 | "Restored your draft" with a Discard link (underlined), 6s (08 recovery). |
| Disabled | none | none | `fg-subtle`<br>#717179 / #868686 | none | 4.84 / 4.16<br>Lc 74 / 35 (disabled, exempt) | n/a | Hidden in read-only. |

Coverage: Default: Hint line. Hover: not applicable (n/a). Pressed: not applicable (n/a). Focus-visible: not applicable (see links). Selected or active: not applicable (n/a). Disabled: Disabled. Loading or working: not applicable (n/a). Success or applied: Restored draft strip. Warning or needs-you: Counter near limit. Error: Counter over limit. AI-proposed: not applicable (n/a). Human-edited: not applicable (n/a). Read-only: Restored draft strip.

### K14. Menus: attach menu, agent menu, @ mentions, / commands

Sits on `chat-overlay` (#FFFFFF / #171717).

| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |
|---|---|---|---|---|---|---|---|
| Surface | `chat-overlay`<br>#FFFFFF / #171717 | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg`<br>#454551 / #E5E5E5 | none | 9.45 / 14.2<br>Lc 92 / 90 | deco 1.29 / 1.42 | Overlay: hairline, --shadow-md, radius 12, 4px inset rows radius 8 (PLAN concentric radius). |
| Group header | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | n/a | 12/600 muted sentence case: "Records", "Teammates", "Skills". |
| Row default | none | none | `fg`<br>#454551 / #E5E5E5 | `fg-muted`<br>#545460 / #B7B7B7 | 9.45 / 14.2<br>Lc 92 / 90 | icon 7.46 / 8.94 | Leading bulk icon on a 24px tonal tile (informative), name ink, one-line purpose muted. |
| Row active (keyboard or hover) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `fg`<br>#454551 / #E5E5E5 | 8.39 / 10.8<br>Lc 84 / 86 | icon 8.39 / 10.8<br>deco 1.13 / 1.32 | Tonal fill only; aria-activedescendant keeps focus in the textarea (06 §6.5). |
| Row pressed | `tone-neutral-soft-hover`<br>#E2E2EA / rgb(255 255 255 / 0.10) | none | `fg`<br>#454551 / #E5E5E5 | none | 7.33 / 12.5<br>Lc 75 / 88 | deco 1.29 / 1.32 | Picks on pointer up. |
| Row current (agent menu) | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | none | `fg`<br>#454551 / #E5E5E5 | `tone-brand-solid`<br>#098630 / #84D799 | 8.39 / 10.8<br>Lc 84 / 86 | icon 4.18 / 7.86<br>deco 1.13 / 1.32 | Check in brand-solid on the current teammate; never an outline (rule 26). |
| AI row (skills, "Ask Raya to find") | none | none | `tone-ai-fg`<br>#702E92 / #E7BCF1 | `tone-ai-solid`<br>#863CC1 / #EF8ED4 | 8.42 / 11.0<br>Lc 88 / 74 | icon 6.12 / 8.10 | Skill rows carry the ai-mark and ai-fg name. |
| Action row ("Create new", "Manage prompts") | none | none | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | `tone-action-fg`<br>#3C3BB5 / #BBC3F8 | 8.45 / 10.5<br>Lc 88 / 71 | icon 8.45 / 10.5 | Action blue with a leading icon, after a divider (rule 4). |
| Disabled row | none | none | `fg-subtle`<br>#717179 / #868686 | `fg-subtle`<br>#717179 / #868686 | 4.84 / 4.92<br>Lc 74 / 37 (disabled, exempt) | icon 4.84 / 4.92 | "Needs Gmail" as the purpose line. |
| Kbd chip | `tone-neutral-soft`<br>#F1F1F5 / #2E2E2E | `tone-neutral-line`<br>#E2E2EA / #333333 | `fg-muted`<br>#545460 / #B7B7B7 | none | 6.62 / 6.77<br>Lc 78 / 59 | deco 1.29 / 1.42 | Geist Mono 11, radius 4. |
| Empty | none | none | `fg-muted`<br>#545460 / #B7B7B7 | none | 7.46 / 8.94<br>Lc 86 / 62 | n/a | "No match for acm" plus "Ask Raya to find it" AI row. |

Coverage: Default: Surface, Row default, Action row ("Create new", "Manage prompts"). Hover: Row active (keyboard or hover). Pressed: Row pressed. Focus-visible: Row active (keyboard or hover). Selected or active: Row current (agent menu). Disabled: Disabled row. Loading or working: not applicable (remote results append without moving the highlight). Success or applied: not applicable (n/a). Warning or needs-you: not applicable (n/a). Error: not applicable (n/a). AI-proposed: AI row (skills, "Ask Raya to find"). Human-edited: not applicable (n/a). Read-only: Group header, Kbd chip, Empty.


## 6. CSS, component tier

```css
:root {
  --tone-neutral-subtle: var(--accent);
  --tone-neutral-soft: var(--muted);
  --tone-neutral-soft-hover: var(--muted-line);
  --tone-neutral-line: var(--muted-line);
  --tone-neutral-edge: var(--control-line);
  --tone-neutral-solid: var(--foreground-tertiary);
  --tone-neutral-fg: var(--muted-foreground);
  --tone-neutral-fill: var(--surface-inverse);
  --tone-neutral-fill-hover: var(--neutral-800);
  --tone-neutral-on-fill: var(--surface-inverse-foreground);
  --tone-brand-subtle: var(--brand-soft);
  --tone-brand-soft: var(--green-100);
  --tone-brand-soft-hover: var(--brand-line);
  --tone-brand-line: var(--brand-line);
  --tone-brand-edge: var(--brand-solid);
  --tone-brand-solid: var(--brand-solid);
  --tone-brand-fg: var(--brand-fg);
  --tone-brand-fill: var(--primary);
  --tone-brand-fill-hover: var(--primary-hover);
  --tone-brand-on-fill: var(--primary-foreground);
  --tone-ai-subtle: var(--ai-bg-subtle);
  --tone-ai-soft: var(--ai-bg-subtle-hover);
  --tone-ai-soft-hover: var(--ai-border);
  --tone-ai-line: var(--ai-border);
  --tone-ai-edge: var(--ai-gradient);
  --tone-ai-wash: var(--ai-gradient-fill);
  --tone-ai-solid: var(--ai-solid);
  --tone-ai-fg: var(--ai-fg);
  --tone-ai-fg-grad: var(--ai-gradient-text);
  --tone-ai-fill: var(--ai-fill);
  --tone-ai-fill-hover: var(--ai-fill-hover);
  --tone-ai-on-fill: var(--ai-on-fill);
  --tone-success-subtle: var(--success-50);
  --tone-success-soft: var(--success-100);
  --tone-success-soft-hover: var(--success-200);
  --tone-success-line: var(--success-line);
  --tone-success-edge: var(--success-600);
  --tone-success-solid: var(--success-solid);
  --tone-success-fg: var(--success-soft-foreground);
  --tone-success-fill: var(--success);
  --tone-success-fill-hover: var(--success-hover);
  --tone-success-on-fill: var(--success-foreground);
  --tone-warning-subtle: var(--warning-soft);
  --tone-warning-soft: var(--warning-100);
  --tone-warning-soft-hover: var(--warning-line);
  --tone-warning-line: var(--warning-line);
  --tone-warning-edge: var(--warning-solid);
  --tone-warning-solid: var(--warning-solid);
  --tone-warning-fg: var(--warning-soft-foreground);
  --tone-warning-fill: var(--warning);
  --tone-warning-fill-hover: var(--warning-hover);
  --tone-warning-on-fill: var(--warning-foreground);
  --tone-error-subtle: var(--destructive-soft);
  --tone-error-soft: var(--error-100);
  --tone-error-soft-hover: var(--destructive-line);
  --tone-error-line: var(--destructive-line);
  --tone-error-edge: var(--destructive-solid);
  --tone-error-solid: var(--destructive-solid);
  --tone-error-fg: var(--destructive-soft-foreground);
  --tone-error-fill: var(--destructive);
  --tone-error-fill-hover: var(--destructive-hover);
  --tone-error-on-fill: var(--destructive-foreground);
  --tone-action-subtle: var(--info-soft);
  --tone-action-soft: var(--info-100);
  --tone-action-soft-hover: var(--info-line);
  --tone-action-line: var(--info-line);
  --tone-action-edge: var(--info-ring);
  --tone-action-solid: var(--info-ring);
  --tone-action-fg: var(--info-soft-foreground);
  --tone-action-fill: var(--info);
  --tone-action-fill-hover: var(--info-hover);
  --tone-action-on-fill: var(--info-foreground);
  --src-meeting-subtle: color-mix(in srgb, var(--chart-4) 8%, var(--card));
  --src-meeting-line: color-mix(in srgb, var(--chart-4) 32%, var(--card));
  --src-meeting-fg: var(--chart-4);
  --src-file-subtle: color-mix(in srgb, var(--chart-5) 8%, var(--card));
  --src-file-line: color-mix(in srgb, var(--chart-5) 30%, var(--card));
  --src-file-fg: var(--chart-5);
}
.dark, :root[data-theme="dark"] {
  --tone-neutral-subtle: var(--muted);
  --tone-neutral-soft: var(--selected);
  --tone-neutral-soft-hover: var(--border);
  --tone-neutral-fill-hover: var(--neutral-d-body);
  --tone-brand-soft: var(--green-d-subtle-hover);
  --tone-brand-soft-hover: var(--green-d-border);
  --tone-brand-edge: var(--green-d-fill-hover);
  --tone-brand-fill: var(--green-600);
  --tone-brand-fill-hover: var(--primary);
  --tone-brand-on-fill: var(--neutral-0);
  --tone-success-subtle: var(--success-d-subtle);
  --tone-success-soft: var(--success-d-subtle-hover);
  --tone-success-soft-hover: var(--success-d-border);
  --tone-warning-soft: var(--warning-d-subtle-hover);
  --tone-warning-edge: var(--warning-600);
  --tone-error-soft: var(--error-d-subtle-hover);
  --tone-error-edge: var(--error-500);
  --tone-action-soft: var(--info-d-subtle-hover);
  --tone-action-edge: var(--info-400);
  --tone-action-solid: var(--info-solid);
  --src-meeting-subtle: color-mix(in srgb, var(--chart-4) 12%, var(--card));
  --src-meeting-line: color-mix(in srgb, var(--chart-4) 38%, var(--card));
  --src-file-subtle: color-mix(in srgb, var(--chart-5) 7%, var(--card));
  --src-file-line: color-mix(in srgb, var(--chart-5) 38%, var(--card));
}
```

## 7. How this file was produced

A script parsed `color/palette.css`, resolved every tone token to its palette source, and checked each matrix row: text against its background (4.5:1, plus APCA Lc), glyphs against what they sit on (3:1), and every interactive boundary, ring and indicator against the surface (3:1), in both modes, taking the worst stop of every gradient. A copy of the script is in `tools/contrast/` next to this file (`node tools/contrast/gen.mjs` regenerates sections 3 to 6; `node tools/contrast/check.mjs` lists failures). Any palette change re-runs the same checks; a row that fails blocks the chat gate. It should move to `tests/chat-contrast.mjs` in the build phase.
