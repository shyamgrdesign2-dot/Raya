# Raya palette

Status: **Raya v4.2**, current recommendation, 7 Dec 2026. v4 neutrals and semantics unchanged; the AI gradient is cooler (USER-RULES 38) and stroke-width tokens are added. Built by `build-v42.mjs`; comparison `ai-gradient-v42.html` and `shots/ai-gradient-v42.png` (v4 vs v4.2, light and dark: 1px AI card stroke, AI chips, gradient text, Ask composer). Drop-in CSS: `palette.css` (changes marked `/* v4.2 */`).

## AI gradient v4.2

v4 read too pink (berry, orchid, violet). v4.2 keeps berry as the warm anchor and ends on a cool luminous blue, so the stroke moves warm to cool. Interpolated in OKLCH, 118deg, stops at 0 / 46 / 100. The blue end (hue about 252 to 258) sits about 20 degrees off the info blue (hue 276) and much lighter than info text `#3C3BB5`; every AI colour is held at least 0.05 deltaE OK from the info blues and the reference AI colours, and at least 0.042 from the stock palettes, so it matches no stock gradient.

| Token | Light | Dark | v4 light (before) |
|---|---|---|---|
| `--ai-gradient` | `linear-gradient(118deg in oklch, #B9417F 0%, #7F3CBA 46%, #437FD7 100%)` | `linear-gradient(118deg in oklch, #F588BB 0%, #BB9FDB 46%, #8EB0E2 100%)` | `linear-gradient(118deg in oklch, #C0407C 0%, #A62D98 46%, #562972 100%)` |
| `--ai-gradient-fill` | `linear-gradient(118deg in oklch, #FFF0F6 0%, #F4F0FF 46%, #EBF3FF 100%)` | `linear-gradient(118deg in oklch, #3A1D2A 0%, #291E3E 46%, #112542 100%)` | `linear-gradient(118deg in oklch, #FFF0F6 0%, #FCEDFD 46%, #F4F0FF 100%)` |
| `--ai-gradient-text` | `linear-gradient(100deg in oklch, #952F74 0%, #652D91 46%, #015AB9 100%)` | `linear-gradient(100deg in oklch, #FEB0D1 0%, #CCB6FD 46%, #ABCDFF 100%)` | `linear-gradient(100deg in oklch, #952F74 0%, #7B3182 46%, #491E74 100%)` |
| `--ai-fg` | `#702E92` | `#E7BCF1` | `#823182` |
| `--ai-solid` | `#863CC1` | `#EF8ED4` | `#A62D98` |
| `--ai-fill` | `#8237B8` | `#7D3A9C` | `#992594` |
| `--ai-fill-hover` | `#702D92` | `#67378D` | `#792F80` |
| `--ai-on-fill` | `#FFFFFF` | `#FAFAFA` | `#FFFFFF` |
| `--ai-bg-subtle` | `#F8F0FF` | `#2F1E3A` | `#FDEFFD` |
| `--ai-bg-subtle-hover` | `#F4E7FF` | `#3A2649` | `#FAE5FA` |
| `--ai-border` | `#E1C9F8` | `#5E3B75` | `#EDC5ED` |
| `--ai-ring` | `#863CC1` | `#EF8ED4` | `#A62D98` |

Solids moved from orchid (hue 324 to 332) to the berry-violet bridge (hue about 306 light, 326 dark), so dots and labels sit between the two ends of the gradient.

**Stroke widths** (new): `--stroke-hairline: 0.5px` (hairline dividers; one device pixel on 2x screens, so pair it with a 1px fallback where 1x screens matter) and `--stroke-1: 1px` (default borders and the AI gradient stroke). The comparison board draws every AI stroke at `--stroke-1`.

**Checks:** 606 pairs in both modes, 0 fail (every gradient stop checked as a solid on every surface; 21 pairs are the ruled dark muted text from v4). Dark violet stop raised to stay above APCA Lc 45 on `#262626`; the dark AI dot leans orchid (hue 326) so it stays apart from the info dot. Worst colour-blind dot pair: light brand/warning deuteranopia 0.046, dark ai/warning tritanopia 0.038.

**Detector, new AI colours:**

| Mode | Token | Hex | Nearest stock colour | dE OK | Nearest reference AI or info colour | dE OK |
|---|---|---|---|---|---|---|
| light | ai-fg | `#702E92` | tailwind-v3 purple-800 #6B21A8 | 0.044 | ref ai-violet | 0.050 |
| light | ai-solid | `#863CC1` | vercel-geist violet #7928CA | 0.045 | ref ai-violet | 0.066 |
| light | ai-fill | `#8237B8` | vercel-geist violet #7928CA | 0.042 | ref ai-violet | 0.054 |
| light | ai-bg-subtle | `#F8F0FF` | radix violet-3 #F4F0FE | 0.006 | ref ai-card-1 | 0.251 |
| light | ai-border | `#E1C9F8` | radix violet-6 #D4CAFE | 0.019 | ref ai-card-1 | 0.149 |
| light | gradient stop 1 | `#B9417F` | radix pink-11 #C2298A | 0.043 | ref ai-card-2 | 0.135 |
| light | gradient stop 2 | `#7F3CBA` | vercel-geist violet #7928CA | 0.043 | ref ai-violet | 0.050 |
| light | gradient stop 3 | `#437FD7` | untitled-ui blue-light-600 #0086C9 | 0.043 | ref ai-card-2 | 0.118 |
| light | gradient-text stop 1 | `#952F74` | untitled-ui pink-800 #9E165F | 0.042 | ref ai-violet | 0.130 |
| light | gradient-text stop 2 | `#652D91` | tailwind-v3 purple-800 #6B21A8 | 0.042 | ref ai-violet | 0.050 |
| light | gradient-text stop 3 | `#015AB9` | vercel-geist blue-800 #0062D1 | 0.042 | ref ai-card-3 | 0.077 |
| dark | ai-fg | `#E7BCF1` | radix plum-6 #E9C2EC | 0.019 | ref ai-card-1 | 0.120 |
| dark | ai-solid | `#EF8ED4` | radix pink-8 #DD93C2 | 0.043 | ref ai-card-1 | 0.051 |
| dark | ai-fill | `#7D3A9C` | radix plum-11 #953EA3 | 0.049 | ref ai-violet | 0.051 |
| dark | ai-bg-subtle | `#2F1E3A` | radix violet-dark-3 #291F43 | 0.020 | ref ai-indigo | 0.163 |
| dark | ai-border | `#5E3B75` | radix violet-dark-7 #56468B | 0.044 | ref ai-violet | 0.091 |
| dark | gradient stop 1 | `#F588BB` | radix pink-8 #DD93C2 | 0.044 | ref ai-card-1 | 0.084 |
| dark | gradient stop 2 | `#BB9FDB` | radix violet-8 #AA99EC | 0.042 | ref ai-card-1 | 0.083 |
| dark | gradient stop 3 | `#8EB0E2` | radix indigo-8 #8DA4EF | 0.042 | ref ai-card-1 | 0.148 |
| dark | gradient-text stop 1 | `#FEB0D1` | tailwind-v3 pink-300 #F9A8D4 | 0.024 | ref ai-card-1 | 0.125 |
| dark | gradient-text stop 2 | `#CCB6FD` | tailwind-v3 violet-300 #C4B5FD | 0.012 | ref ai-card-1 | 0.101 |
| dark | gradient-text stop 3 | `#ABCDFF` | untitled-ui blue-dark-200 #B2CCFF | 0.009 | ref ai-card-1 | 0.168 |

Stroke and solid colours clear 0.042. The pale ones (wash, border, dark text stops, dark `--ai-fg`) are tints and sit near stock pastels, as every tint does.

---

# Raya v4 (neutrals current; AI gradient superseded by v4.2)

Status: v4, 7 Dec 2026. Built by `build-v4.mjs`; board `directions-v4.html`, screenshot `shots/raya-v4.png` (light and dark side by side). Drop-in CSS: `palette.css`; tokens changed since v3 carry `/* v4 */`.

## What v4 changes

- **Dark mode is achromatic** (USER-RULES 36): pure neutral black on the shadcn neutral dark base, chroma 0 everywhere, no brown and no blue-grey. Edges are translucent white (borders 10%, soft 6%, inputs and strong 15%) with opaque twins (`--border-solid`, `--border-strong-solid`, `--input-solid`) for places that cannot blend.
- **Light mode is unchanged** (slate, v3). Raya green, the AI gradient, AI tokens and the semantic ramps are unchanged.
- **Re-verified:** 606 pairs in both modes, **0 fail**. No accent token (green, AI, success, warning, error, info, toast icons, rings) failed on the new black surfaces, so none were adjusted.
- **Ruled exception:** dark muted text **#A1A1A1** (as specified) passes WCAG 2.2 AA on every dark surface (5.26:1 on selected to 7.66:1 on the page) but reads APCA **Lc 47 to 51**, under the Lc 60 target for labels (21 pairs). Kept per the ruling. If APCA Lc 60 is required everywhere, the smallest change is `oklch(0.78 0 0)` `#B7B7B7` (Lc 58.8 to 62.5).
- **Disabled text** is `#868686` (oklch 0.62) rather than shadcn's `#737373`: `#737373` on the `#262626` disabled fill is APCA Lc 25.7, under the advisory Lc 30.
- **Hover vs selected** differ by one step: hover `#262626` (oklch 0.269), selected `#2E2E2E` (oklch 0.30).

## Dark neutral table

| Role | Token | Dark | OKLCH |
|---|---|---|---|
| Page canvas | `--background` | `#0A0A0A` | oklch(14.5% 0.000 0.0) |
| Sidebar | `--sidebar` | `#0E0E0E` | oklch(16.4% 0.000 0.0) |
| Page subtle | `--background-subtle` | `#121212` | oklch(18.2% 0.000 0.0) |
| Card | `--card` | `#171717` | oklch(20.5% 0.000 0.0) |
| Popover, menus | `--popover` | `#171717` | oklch(20.5% 0.000 0.0) |
| Raised (toasts, floating) | `--surface-raised` | `#262626` | oklch(26.9% 0.000 0.0) |
| Hover | `--accent` | `#262626` | oklch(26.9% 0.000 0.0) |
| Selected, active | `--selected` | `#2E2E2E` | oklch(30.1% 0.000 0.0) |
| Tonal chip fill | `--muted` | `#262626` | oklch(26.9% 0.000 0.0) |
| Tonal chip border | `--muted-line` | `#333333` | oklch(32.1% 0.000 0.0) |
| Sidebar current row | `--sidebar-accent` | `#262626` | oklch(26.9% 0.000 0.0) |
| Border | `--border` | `rgb(255 255 255 / 0.10)` | translucent |
| Border, opaque twin | `--border-solid` | `#2E2E2E` | oklch(30.1% 0.000 0.0) |
| Border soft | `--border-soft` | `rgb(255 255 255 / 0.06)` | translucent |
| Border strong | `--border-strong` | `rgb(255 255 255 / 0.15)` | translucent |
| Border strong, opaque twin | `--border-strong-solid` | `#393939` | oklch(34.5% 0.000 0.0) |
| Input edge | `--input` | `rgb(255 255 255 / 0.15)` | translucent |
| Input edge, opaque twin | `--input-solid` | `#393939` | oklch(34.5% 0.000 0.0) |
| Heading | `--heading` | `#FAFAFA` | oklch(98.5% 0.000 0.0) |
| Body | `--foreground` | `#E5E5E5` | oklch(92.2% 0.000 0.0) |
| Secondary, tertiary, placeholder | `--muted-foreground` | `#A1A1A1` | oklch(70.9% 0.000 0.0) |
| Disabled text | `--foreground-subtle` | `#868686` | oklch(62.0% 0.000 0.0) |
| Disabled fill | `--disabled` | `#262626` | oklch(26.9% 0.000 0.0) |
| Control edge | `--control-line` | `#A1A1A1` | oklch(70.9% 0.000 0.0) |
| Toast | `--toast` | `#262626` | oklch(26.9% 0.000 0.0) |
| Toast border | `--toast-border` | `#333333` | oklch(32.1% 0.000 0.0) |
| Inverse surface | `--surface-inverse` | `#FAFAFA` | oklch(98.5% 0.000 0.0) |
| Overlay | `--overlay` | `rgb(0 0 0 / 0.6)` | translucent |

Tokens changed since v3 (51): `--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--surface-raised`, `--surface-sunken`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--secondary`, `--secondary-foreground`, `--border`, `--border-strong`, `--input`, `--control-line`, `--foreground-subtle`, `--sidebar`, `--sidebar-foreground`, `--sidebar-accent`, `--sidebar-accent-foreground`, `--sidebar-border`, `--surface-inverse`, `--surface-inverse-foreground`, `--overlay`, `--success-foreground`, `--warning-foreground`, `--info-foreground`, `--destructive-foreground`, `--primary-foreground`, `--sidebar-primary-foreground`, `--ai-on-fill`, `--state-paused`, `--background-subtle`, `--heading`, `--foreground-tertiary`, `--foreground-placeholder`, `--disabled`, `--muted-line`, `--selected`, `--selected-foreground`, `--border-soft`, `--border-solid`, `--border-strong-solid`, `--input-solid`, `--toast`, `--toast-foreground`, `--toast-border`, `--toast-info-icon`.

## v4 tables (generated)

### Semantic tokens, Raya v4 (light / dark; v4 marks a change from v3)

| Token | Light | Dark | |
|---|---|---|---|
| `--background` | `#FAFAFB` | `#0A0A0A` | v4 |
| `--foreground` | `#454551` | `#E5E5E5` | v4 |
| `--card` | `#FFFFFF` | `#171717` | v4 |
| `--card-foreground` | `#454551` | `#E5E5E5` | v4 |
| `--popover` | `#FFFFFF` | `#171717` | v4 |
| `--popover-foreground` | `#454551` | `#E5E5E5` | v4 |
| `--surface-raised` | `#FFFFFF` | `#262626` | v4 |
| `--surface-sunken` | `#F1F1F5` | `#0A0A0A` | v4 |
| `--muted` | `#F1F1F5` | `#262626` | v4 |
| `--muted-foreground` | `#545460` | `#A1A1A1` | v4 |
| `--accent` | `#FAFAFB` | `#262626` | v4 |
| `--accent-foreground` | `#171725` | `#FAFAFA` | v4 |
| `--secondary` | `#F1F1F5` | `#262626` | v4 |
| `--secondary-foreground` | `#454551` | `#FAFAFA` | v4 |
| `--border` | `#E2E2EA` | `rgb(255 255 255 / 0.10)` | v4 |
| `--border-strong` | `#D0D5DD` | `rgb(255 255 255 / 0.15)` | v4 |
| `--input` | `#D0D5DD` | `rgb(255 255 255 / 0.15)` | v4 |
| `--control-line` | `#717179` | `#A1A1A1` | v4 |
| `--foreground-subtle` | `#717179` | `#868686` | v4 |
| `--sidebar` | `#FAFAFB` | `#0E0E0E` | v4 |
| `--sidebar-foreground` | `#454551` | `#E5E5E5` | v4 |
| `--sidebar-accent` | `#F1F1F5` | `#262626` | v4 |
| `--sidebar-accent-foreground` | `#171725` | `#FAFAFA` | v4 |
| `--sidebar-border` | `#E2E2EA` | `rgb(255 255 255 / 0.10)` | v4 |
| `--surface-inverse` | `#171725` | `#FAFAFA` | v4 |
| `--surface-inverse-foreground` | `#FAFAFB` | `#0A0A0A` | v4 |
| `--overlay` | `rgb(23 23 37 / 0.4)` | `rgb(0 0 0 / 0.6)` | v4 |
| `--success` | `#047857` | `#067553` |  |
| `--success-foreground` | `#FFFFFF` | `#FAFAFA` | v4 |
| `--success-hover` | `#065F46` | `#006748` |  |
| `--success-solid` | `#059669` | `#60D8A7` |  |
| `--success-soft` | `#ECFDF5` | `#0E2E21` |  |
| `--success-soft-foreground` | `#047857` | `#89E4BB` |  |
| `--success-line` | `#A7F3D0` | `#18573F` |  |
| `--success-ring` | `#059669` | `#60D8A7` |  |
| `--warning` | `#FBBF24` | `#FCA942` |  |
| `--warning-foreground` | `#171725` | `#0A0A0A` | v4 |
| `--warning-hover` | `#FCD34D` | `#FFC07A` |  |
| `--warning-solid` | `#B45309` | `#F3AA36` |  |
| `--warning-soft` | `#FFFBEB` | `#35220C` |  |
| `--warning-soft-foreground` | `#92400E` | `#F7C56D` |  |
| `--warning-line` | `#FDE68A` | `#664111` |  |
| `--warning-ring` | `#D97706` | `#F3AA36` |  |
| `--info` | `#3C3BB5` | `#5255B6` |  |
| `--info-foreground` | `#FFFFFF` | `#FAFAFA` | v4 |
| `--info-hover` | `#2E2D96` | `#4648A7` |  |
| `--info-solid` | `#6C6BDE` | `#99A3F6` |  |
| `--info-soft` | `#EEEEFF` | `#202344` |  |
| `--info-soft-foreground` | `#3C3BB5` | `#BBC3F8` |  |
| `--info-line` | `#B5B4F2` | `#3F437F` |  |
| `--info-ring` | `#4B4AD5` | `#99A3F6` |  |
| `--destructive` | `#C8102E` | `#AF283D` |  |
| `--destructive-foreground` | `#FFFFFF` | `#FAFAFA` | v4 |
| `--destructive-hover` | `#9F1239` | `#9F1430` |  |
| `--destructive-solid` | `#E11D48` | `#F77D84` |  |
| `--destructive-soft` | `#FFF1F2` | `#3F191C` |  |
| `--destructive-soft-foreground` | `#C8102E` | `#FCABAF` |  |
| `--destructive-line` | `#FECDD3` | `#773035` |  |
| `--destructive-ring` | `#E11D48` | `#F77D84` |  |
| `--primary` | `#097028` | `#0D762F` |  |
| `--primary-foreground` | `#FFFFFF` | `#FAFAFA` | v4 |
| `--primary-hover` | `#075B22` | `#166634` |  |
| `--ring` | `#097028` | `#7BCA93` |  |
| `--sidebar-primary` | `#097028` | `#0D762F` |  |
| `--sidebar-primary-foreground` | `#FFFFFF` | `#FAFAFA` | v4 |
| `--sidebar-ring` | `#097028` | `#7BCA93` |  |
| `--brand` | `#04B049` | `#7BCA93` |  |
| `--brand-solid` | `#098630` | `#84D799` |  |
| `--brand-fg` | `#097028` | `#95E3A8` |  |
| `--brand-soft` | `#E7FCED` | `#142C1A` |  |
| `--brand-line` | `#A3F1B0` | `#2C4F31` |  |
| `--ai-fg` | `#823182` | `#EEB7E8` |  |
| `--ai-solid` | `#A62D98` | `#EE89CF` |  |
| `--ai-fill` | `#992594` | `#85398C` |  |
| `--ai-on-fill` | `#FFFFFF` | `#FAFAFA` | v4 |
| `--ai-bg-subtle` | `#FDEFFD` | `#371E37` |  |
| `--ai-bg-subtle-hover` | `#FAE5FA` | `#432542` |  |
| `--ai-border` | `#EDC5ED` | `#663A67` |  |
| `--ai-ring` | `#A62D98` | `#EE89CF` |  |
| `--ai-gradient` | `linear-gradient(118deg in oklch, #C0407C 0%, #A62D98 46%, #562972 100%)` | `linear-gradient(118deg in oklch, #F78DBD 0%, #EE89CF 46%, #BA9DD7 100%)` |  |
| `--state-ready` | `#098630` | `#84D799` |  |
| `--state-working` | `#A62D98` | `#EE89CF` |  |
| `--state-needs-you` | `#B45309` | `#F3AA36` |  |
| `--state-done` | `#059669` | `#60D8A7` |  |
| `--state-paused` | `#717179` | `#A1A1A1` | v4 |
| `--state-failed` | `#E11D48` | `#F77D84` |  |
| `--chart-1` | `#097028` | `#7BCA93` |  |
| `--chart-2` | `#356288` | `#9FB9DE` |  |
| `--chart-3` | `#947100` | `#F1CB8C` |  |
| `--chart-4` | `#2C686D` | `#A7CECF` |  |
| `--chart-5` | `#724639` | `#D9A7A0` |  |
| `--chart-6` | `#775997` | `#AA8ED1` |  |
| `--chart-7` | `#889453` | `#CBD596` |  |
| `--chart-8` | `#5487A7` | `#87B9D7` |  |
| `--background-subtle` | `#F1F1F5` | `#121212` | v4 |
| `--heading` | `#171725` | `#FAFAFA` | v4 |
| `--foreground-tertiary` | `#717179` | `#A1A1A1` | v4 |
| `--foreground-placeholder` | `#717179` | `#A1A1A1` | v4 |
| `--disabled` | `#E2E2EA` | `#262626` | v4 |
| `--muted-line` | `#E2E2EA` | `#333333` | v4 |
| `--selected` | `#F1F1F5` | `#2E2E2E` | v4 |
| `--selected-foreground` | `#171725` | `#FAFAFA` | v4 |
| `--border-soft` | `#F1F1F5` | `rgb(255 255 255 / 0.06)` | v4 |
| `--border-solid` | `#E2E2EA` | `#2E2E2E` | v4 |
| `--border-strong-solid` | `#D0D5DD` | `#393939` | v4 |
| `--input-solid` | `#D0D5DD` | `#393939` | v4 |
| `--success-border` | `#10B981` | `#60D8A7` |  |
| `--warning-border` | `#F59E0B` | `#F3AA36` |  |
| `--destructive-border` | `#E11D48` | `#F77D84` |  |
| `--info-border` | `#4B4AD5` | `#99A3F6` |  |
| `--toast` | `#171725` | `#262626` | v4 |
| `--toast-foreground` | `#FAFAFB` | `#FAFAFA` | v4 |
| `--toast-border` | `#171725` | `#333333` | v4 |
| `--toast-success-icon` | `#34D399` | `#60D8A7` |  |
| `--toast-warning-icon` | `#FBBF24` | `#F3AA36` |  |
| `--toast-destructive-icon` | `#FDA4AF` | `#FCABAF` |  |
| `--toast-info-icon` | `#FAFAFB` | `#FAFAFA` | v4 |
| `--ai-fill-hover` | `#792F80` | `#76317D` |  |
| `--ai-gradient-fill` | `linear-gradient(118deg in oklch, #FFF0F6 0%, #FCEDFD 46%, #F4F0FF 100%)` | `linear-gradient(118deg in oklch, #3D1F2D 0%, #381E36 46%, #2C213E 100%)` |  |
| `--ai-gradient-text` | `linear-gradient(100deg in oklch, #952F74 0%, #7B3182 46%, #491E74 100%)` | `linear-gradient(100deg in oklch, #FEB0D1 0%, #EEAFE4 46%, #CEBAF5 100%)` |  |

### Dark-mode semantic sets (tuned, not inverted)

| Hue | subtle | subtle-hover | border | fill | fill-hover | solid | fg |
|---|---|---|---|---|---|---|---|
| success | `#0E2E21` | `#0F3728` | `#18573F` | `#067553` | `#006748` | `#60D8A7` | `#89E4BB` |
| warning | `#35220C` | `#41290D` | `#664111` | `#FCA942` | `#FFC07A` | `#F3AA36` | `#F7C56D` |
| error | `#3F191C` | `#4D1E21` | `#773035` | `#AF283D` | `#9F1430` | `#F77D84` | `#FCABAF` |
| info | `#202344` | `#272A52` | `#3F437F` | `#5255B6` | `#4648A7` | `#99A3F6` | `#BBC3F8` |

### Neutral scale

| Step | Light (verbatim) | | Dark role | Hex | OKLCH |
|---|---|---|---|---|---|
| 0 | `#FFFFFF` | oklch(100.0% 0.000 0.0) | d-page | `#0A0A0A` | oklch(14.5% 0.000 0.0) |
| 50 | `#FAFAFB` | oklch(98.5% 0.001 286.4) | d-sidebar | `#0E0E0E` | oklch(16.4% 0.000 0.0) |
| 100 | `#F1F1F5` | oklch(95.9% 0.005 286.3) | d-page-subtle | `#121212` | oklch(18.2% 0.000 0.0) |
| 200 | `#E2E2EA` | oklch(91.5% 0.011 286.2) | d-surface | `#171717` | oklch(20.5% 0.000 0.0) |
| 300 | `#D0D5DD` | oklch(87.2% 0.012 259.8) | d-hover | `#262626` | oklch(26.9% 0.000 0.0) |
| 400 | `#A2A2A8` | oklch(71.4% 0.009 286.2) | d-tonal | `#262626` | oklch(26.9% 0.000 0.0) |
| 500 | `#717179` | oklch(55.1% 0.012 286.0) | d-raised | `#262626` | oklch(26.9% 0.000 0.0) |
| 600 | `#545460` | oklch(45.0% 0.019 285.6) | d-selected | `#2E2E2E` | oklch(30.1% 0.000 0.0) |
| 700 | `#454551` | oklch(39.5% 0.020 285.4) | d-border-solid | `#2E2E2E` | oklch(30.1% 0.000 0.0) |
| 800 | `#2C2C35` | oklch(29.7% 0.016 285.4) | d-chip-line | `#333333` | oklch(32.1% 0.000 0.0) |
| 900 | `#171725` | oklch(21.2% 0.027 283.8) | d-border-strong-solid | `#393939` | oklch(34.5% 0.000 0.0) |
| | | | d-disabled-text | `#868686` | oklch(62.0% 0.000 0.0) |
| | | | d-muted | `#A1A1A1` | oklch(70.9% 0.000 0.0) |
| | | | d-body | `#E5E5E5` | oklch(92.2% 0.000 0.0) |
| | | | d-heading | `#FAFAFA` | oklch(98.5% 0.000 0.0) |

### Contrast, v4 tokens (WCAG 2.x and APCA Lc)

Targets: body 4.5:1 and Lc 75; labels and hue text 4.5:1 and Lc 60; non-text 3:1 and Lc 45. Every gradient stop is checked as if it were a solid.

| Mode | Foreground | On | Role | WCAG | APCA Lc | Pass |
|---|---|---|---|---|---|---|
| light | `foreground` #454551 | `background` #FAFAFB | body | 9.06 | 88.9 | yes |
| light | `foreground` #454551 | `background-subtle` #F1F1F5 | body | 8.39 | 83.7 | yes |
| light | `foreground` #454551 | `card` #FFFFFF | body | 9.45 | 91.9 | yes |
| light | `foreground` #454551 | `popover` #FFFFFF | body | 9.45 | 91.9 | yes |
| light | `foreground` #454551 | `muted` #F1F1F5 | body | 8.39 | 83.7 | yes |
| light | `foreground` #454551 | `accent` #FAFAFB | body | 9.06 | 88.9 | yes |
| light | `foreground` #454551 | `selected` #F1F1F5 | body | 8.39 | 83.7 | yes |
| light | `foreground` #454551 | `sidebar` #FAFAFB | body | 9.06 | 88.9 | yes |
| light | `foreground` #454551 | `sidebar-accent` #F1F1F5 | body | 8.39 | 83.7 | yes |
| light | `heading` #171725 | `background` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `heading` #171725 | `background-subtle` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `heading` #171725 | `card` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `heading` #171725 | `popover` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `heading` #171725 | `muted` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `heading` #171725 | `accent` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `heading` #171725 | `selected` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `heading` #171725 | `sidebar` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `heading` #171725 | `sidebar-accent` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `muted-foreground` #545460 | `background` #FAFAFB | label | 7.15 | 83.0 | yes |
| light | `muted-foreground` #545460 | `background-subtle` #F1F1F5 | label | 6.62 | 77.8 | yes |
| light | `muted-foreground` #545460 | `card` #FFFFFF | label | 7.46 | 86.0 | yes |
| light | `muted-foreground` #545460 | `popover` #FFFFFF | label | 7.46 | 86.0 | yes |
| light | `muted-foreground` #545460 | `muted` #F1F1F5 | label | 6.62 | 77.8 | yes |
| light | `muted-foreground` #545460 | `accent` #FAFAFB | label | 7.15 | 83.0 | yes |
| light | `muted-foreground` #545460 | `selected` #F1F1F5 | label | 6.62 | 77.8 | yes |
| light | `muted-foreground` #545460 | `sidebar` #FAFAFB | label | 7.15 | 83.0 | yes |
| light | `muted-foreground` #545460 | `sidebar-accent` #F1F1F5 | label | 6.62 | 77.8 | yes |
| light | `sidebar-foreground` #454551 | `background` #FAFAFB | label | 9.06 | 88.9 | yes |
| light | `sidebar-foreground` #454551 | `background-subtle` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `sidebar-foreground` #454551 | `card` #FFFFFF | label | 9.45 | 91.9 | yes |
| light | `sidebar-foreground` #454551 | `popover` #FFFFFF | label | 9.45 | 91.9 | yes |
| light | `sidebar-foreground` #454551 | `muted` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `sidebar-foreground` #454551 | `accent` #FAFAFB | label | 9.06 | 88.9 | yes |
| light | `sidebar-foreground` #454551 | `selected` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `sidebar-foreground` #454551 | `sidebar` #FAFAFB | label | 9.06 | 88.9 | yes |
| light | `sidebar-foreground` #454551 | `sidebar-accent` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `accent-foreground` #171725 | `background` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `accent-foreground` #171725 | `background-subtle` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `accent-foreground` #171725 | `card` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `accent-foreground` #171725 | `popover` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `accent-foreground` #171725 | `muted` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `accent-foreground` #171725 | `accent` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `accent-foreground` #171725 | `selected` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `accent-foreground` #171725 | `sidebar` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `accent-foreground` #171725 | `sidebar-accent` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `selected-foreground` #171725 | `background` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `selected-foreground` #171725 | `background-subtle` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `selected-foreground` #171725 | `card` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `selected-foreground` #171725 | `popover` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `selected-foreground` #171725 | `muted` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `selected-foreground` #171725 | `accent` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `selected-foreground` #171725 | `selected` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `selected-foreground` #171725 | `sidebar` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `selected-foreground` #171725 | `sidebar-accent` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `foreground-tertiary` #717179 | `background` #FAFAFB | label | 4.64 | 70.6 | yes |
| light | `foreground-tertiary` #717179 | `card` #FFFFFF | label | 4.84 | 73.6 | yes |
| light | `foreground-tertiary` #717179 | `popover` #FFFFFF | label | 4.84 | 73.6 | yes |
| light | `foreground-tertiary` #717179 | `accent` #FAFAFB | label | 4.64 | 70.6 | yes |
| light | `foreground-tertiary` #717179 | `sidebar` #FAFAFB | label | 4.64 | 70.6 | yes |
| light | `foreground-placeholder` #717179 | `card (input)` #FFFFFF | label | 4.84 | 73.6 | yes |
| light | `foreground-placeholder` #717179 | `background` #FAFAFB | label | 4.64 | 70.6 | yes |
| light | `foreground-placeholder` #717179 | `popover` #FFFFFF | label | 4.84 | 73.6 | yes |
| light | `foreground-subtle` #717179 | `disabled` #E2E2EA | disabled | 3.76 | 56.8 | yes |
| light | `foreground-subtle` #717179 | `card` #FFFFFF | disabled | 4.84 | 73.6 | yes |
| light | `foreground-subtle` #717179 | `background` #FAFAFB | disabled | 4.64 | 70.6 | yes |
| light | `secondary-foreground` #454551 | `secondary` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `primary-foreground` #FFFFFF | `primary` #097028 | label | 6.25 | 85.7 | yes |
| light | `primary-foreground` #FFFFFF | `primary-hover` #075B22 | label | 8.31 | 92.8 | yes |
| light | `sidebar-primary-foreground` #FFFFFF | `sidebar-primary` #097028 | label | 6.25 | 85.7 | yes |
| light | `surface-inverse-foreground` #FAFAFB | `surface-inverse` #171725 | label | 16.98 | 103.5 | yes |
| light | `brand-fg` #097028 | `background` #FAFAFB | label | 5.99 | 77.6 | yes |
| light | `brand-fg` #097028 | `background-subtle` #F1F1F5 | label | 5.55 | 72.4 | yes |
| light | `brand-fg` #097028 | `card` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `brand-fg` #097028 | `popover` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `brand-fg` #097028 | `muted` #F1F1F5 | label | 5.55 | 72.4 | yes |
| light | `brand-fg` #097028 | `accent` #FAFAFB | label | 5.99 | 77.6 | yes |
| light | `brand-fg` #097028 | `selected` #F1F1F5 | label | 5.55 | 72.4 | yes |
| light | `brand-fg` #097028 | `sidebar` #FAFAFB | label | 5.99 | 77.6 | yes |
| light | `brand-fg` #097028 | `sidebar-accent` #F1F1F5 | label | 5.55 | 72.4 | yes |
| light | `brand-fg` #097028 | `brand-soft` #E7FCED | label | 5.82 | 75.6 | yes |
| light | `control-line` #717179 | `background` #FAFAFB | ui | 4.64 | 70.6 | yes |
| light | `control-line` #717179 | `background-subtle` #F1F1F5 | ui | 4.29 | 65.4 | yes |
| light | `control-line` #717179 | `card` #FFFFFF | ui | 4.84 | 73.6 | yes |
| light | `control-line` #717179 | `popover` #FFFFFF | ui | 4.84 | 73.6 | yes |
| light | `control-line` #717179 | `muted` #F1F1F5 | ui | 4.29 | 65.4 | yes |
| light | `control-line` #717179 | `accent` #FAFAFB | ui | 4.64 | 70.6 | yes |
| light | `control-line` #717179 | `selected` #F1F1F5 | ui | 4.29 | 65.4 | yes |
| light | `control-line` #717179 | `sidebar` #FAFAFB | ui | 4.64 | 70.6 | yes |
| light | `control-line` #717179 | `sidebar-accent` #F1F1F5 | ui | 4.29 | 65.4 | yes |
| light | `brand-solid` #098630 | `background` #FAFAFB | ui | 4.51 | 69.1 | yes |
| light | `brand-solid` #098630 | `background-subtle` #F1F1F5 | ui | 4.18 | 63.9 | yes |
| light | `brand-solid` #098630 | `card` #FFFFFF | ui | 4.70 | 72.0 | yes |
| light | `brand-solid` #098630 | `popover` #FFFFFF | ui | 4.70 | 72.0 | yes |
| light | `brand-solid` #098630 | `muted` #F1F1F5 | ui | 4.18 | 63.9 | yes |
| light | `brand-solid` #098630 | `accent` #FAFAFB | ui | 4.51 | 69.1 | yes |
| light | `brand-solid` #098630 | `selected` #F1F1F5 | ui | 4.18 | 63.9 | yes |
| light | `brand-solid` #098630 | `sidebar` #FAFAFB | ui | 4.51 | 69.1 | yes |
| light | `brand-solid` #098630 | `sidebar-accent` #F1F1F5 | ui | 4.18 | 63.9 | yes |
| light | `success-soft-foreground` #047857 | `background` #FAFAFB | label | 5.26 | 73.9 | yes |
| light | `success-soft-foreground` #047857 | `background-subtle` #F1F1F5 | label | 4.87 | 68.7 | yes |
| light | `success-soft-foreground` #047857 | `card` #FFFFFF | label | 5.48 | 76.8 | yes |
| light | `success-soft-foreground` #047857 | `popover` #FFFFFF | label | 5.48 | 76.8 | yes |
| light | `success-soft-foreground` #047857 | `muted` #F1F1F5 | label | 4.87 | 68.7 | yes |
| light | `success-soft-foreground` #047857 | `accent` #FAFAFB | label | 5.26 | 73.9 | yes |
| light | `success-soft-foreground` #047857 | `selected` #F1F1F5 | label | 4.87 | 68.7 | yes |
| light | `success-soft-foreground` #047857 | `sidebar` #FAFAFB | label | 5.26 | 73.9 | yes |
| light | `success-soft-foreground` #047857 | `sidebar-accent` #F1F1F5 | label | 4.87 | 68.7 | yes |
| light | `success-soft-foreground` #047857 | `success-soft` #ECFDF5 | label | 5.21 | 73.2 | yes |
| light | `success-foreground` #FFFFFF | `success` #047857 | label | 5.48 | 82.2 | yes |
| light | `success-foreground` #FFFFFF | `success-hover` #065F46 | label | 7.68 | 91.0 | yes |
| light | `success-solid` #059669 | `background` #FAFAFB | ui | 3.61 | 61.7 | yes |
| light | `success-solid` #059669 | `background-subtle` #F1F1F5 | ui | 3.34 | 56.5 | yes |
| light | `success-solid` #059669 | `card` #FFFFFF | ui | 3.77 | 64.6 | yes |
| light | `success-solid` #059669 | `popover` #FFFFFF | ui | 3.77 | 64.6 | yes |
| light | `success-solid` #059669 | `muted` #F1F1F5 | ui | 3.34 | 56.5 | yes |
| light | `success-solid` #059669 | `accent` #FAFAFB | ui | 3.61 | 61.7 | yes |
| light | `success-solid` #059669 | `selected` #F1F1F5 | ui | 3.34 | 56.5 | yes |
| light | `success-solid` #059669 | `sidebar` #FAFAFB | ui | 3.61 | 61.7 | yes |
| light | `success-solid` #059669 | `sidebar-accent` #F1F1F5 | ui | 3.34 | 56.5 | yes |
| light | `success-solid` #059669 | `success-soft` #ECFDF5 | ui | 3.58 | 61.0 | yes |
| light | `warning-soft-foreground` #92400E | `background` #FAFAFB | label | 6.80 | 81.0 | yes |
| light | `warning-soft-foreground` #92400E | `background-subtle` #F1F1F5 | label | 6.29 | 75.8 | yes |
| light | `warning-soft-foreground` #92400E | `card` #FFFFFF | label | 7.09 | 83.9 | yes |
| light | `warning-soft-foreground` #92400E | `popover` #FFFFFF | label | 7.09 | 83.9 | yes |
| light | `warning-soft-foreground` #92400E | `muted` #F1F1F5 | label | 6.29 | 75.8 | yes |
| light | `warning-soft-foreground` #92400E | `accent` #FAFAFB | label | 6.80 | 81.0 | yes |
| light | `warning-soft-foreground` #92400E | `selected` #F1F1F5 | label | 6.29 | 75.8 | yes |
| light | `warning-soft-foreground` #92400E | `sidebar` #FAFAFB | label | 6.80 | 81.0 | yes |
| light | `warning-soft-foreground` #92400E | `sidebar-accent` #F1F1F5 | label | 6.29 | 75.8 | yes |
| light | `warning-soft-foreground` #92400E | `warning-soft` #FFFBEB | label | 6.84 | 81.4 | yes |
| light | `warning-foreground` #171725 | `warning` #FBBF24 | label | 10.61 | 73.1 | yes |
| light | `warning-foreground` #171725 | `warning-hover` #FCD34D | label | 12.28 | 81.2 | yes |
| light | `warning-solid` #B45309 | `background` #FAFAFB | ui | 4.81 | 71.1 | yes |
| light | `warning-solid` #B45309 | `background-subtle` #F1F1F5 | ui | 4.46 | 65.9 | yes |
| light | `warning-solid` #B45309 | `card` #FFFFFF | ui | 5.02 | 74.0 | yes |
| light | `warning-solid` #B45309 | `popover` #FFFFFF | ui | 5.02 | 74.0 | yes |
| light | `warning-solid` #B45309 | `muted` #F1F1F5 | ui | 4.46 | 65.9 | yes |
| light | `warning-solid` #B45309 | `accent` #FAFAFB | ui | 4.81 | 71.1 | yes |
| light | `warning-solid` #B45309 | `selected` #F1F1F5 | ui | 4.46 | 65.9 | yes |
| light | `warning-solid` #B45309 | `sidebar` #FAFAFB | ui | 4.81 | 71.1 | yes |
| light | `warning-solid` #B45309 | `sidebar-accent` #F1F1F5 | ui | 4.46 | 65.9 | yes |
| light | `warning-solid` #B45309 | `warning-soft` #FFFBEB | ui | 4.84 | 71.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `background` #FAFAFB | label | 8.10 | 85.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `background-subtle` #F1F1F5 | label | 7.50 | 80.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `card` #FFFFFF | label | 8.45 | 88.4 | yes |
| light | `info-soft-foreground` #3C3BB5 | `popover` #FFFFFF | label | 8.45 | 88.4 | yes |
| light | `info-soft-foreground` #3C3BB5 | `muted` #F1F1F5 | label | 7.50 | 80.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `accent` #FAFAFB | label | 8.10 | 85.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `selected` #F1F1F5 | label | 7.50 | 80.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `sidebar` #FAFAFB | label | 8.10 | 85.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `sidebar-accent` #F1F1F5 | label | 7.50 | 80.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `info-soft` #EEEEFF | label | 7.37 | 79.1 | yes |
| light | `info-foreground` #FFFFFF | `info` #3C3BB5 | label | 8.45 | 93.1 | yes |
| light | `info-foreground` #FFFFFF | `info-hover` #2E2D96 | label | 10.87 | 98.4 | yes |
| light | `info-solid` #6C6BDE | `background` #FAFAFB | ui | 4.20 | 67.1 | yes |
| light | `info-solid` #6C6BDE | `background-subtle` #F1F1F5 | ui | 3.89 | 61.9 | yes |
| light | `info-solid` #6C6BDE | `card` #FFFFFF | ui | 4.38 | 70.1 | yes |
| light | `info-solid` #6C6BDE | `popover` #FFFFFF | ui | 4.38 | 70.1 | yes |
| light | `info-solid` #6C6BDE | `muted` #F1F1F5 | ui | 3.89 | 61.9 | yes |
| light | `info-solid` #6C6BDE | `accent` #FAFAFB | ui | 4.20 | 67.1 | yes |
| light | `info-solid` #6C6BDE | `selected` #F1F1F5 | ui | 3.89 | 61.9 | yes |
| light | `info-solid` #6C6BDE | `sidebar` #FAFAFB | ui | 4.20 | 67.1 | yes |
| light | `info-solid` #6C6BDE | `sidebar-accent` #F1F1F5 | ui | 3.89 | 61.9 | yes |
| light | `info-solid` #6C6BDE | `info-soft` #EEEEFF | ui | 3.82 | 60.7 | yes |
| light | `destructive-soft-foreground` #C8102E | `background` #FAFAFB | label | 5.64 | 74.2 | yes |
| light | `destructive-soft-foreground` #C8102E | `background-subtle` #F1F1F5 | label | 5.22 | 69.0 | yes |
| light | `destructive-soft-foreground` #C8102E | `card` #FFFFFF | label | 5.88 | 77.1 | yes |
| light | `destructive-soft-foreground` #C8102E | `popover` #FFFFFF | label | 5.88 | 77.1 | yes |
| light | `destructive-soft-foreground` #C8102E | `muted` #F1F1F5 | label | 5.22 | 69.0 | yes |
| light | `destructive-soft-foreground` #C8102E | `accent` #FAFAFB | label | 5.64 | 74.2 | yes |
| light | `destructive-soft-foreground` #C8102E | `selected` #F1F1F5 | label | 5.22 | 69.0 | yes |
| light | `destructive-soft-foreground` #C8102E | `sidebar` #FAFAFB | label | 5.64 | 74.2 | yes |
| light | `destructive-soft-foreground` #C8102E | `sidebar-accent` #F1F1F5 | label | 5.22 | 69.0 | yes |
| light | `destructive-soft-foreground` #C8102E | `destructive-soft` #FFF1F2 | label | 5.36 | 70.6 | yes |
| light | `destructive-foreground` #FFFFFF | `destructive` #C8102E | label | 5.88 | 82.4 | yes |
| light | `destructive-foreground` #FFFFFF | `destructive-hover` #9F1239 | label | 8.02 | 90.7 | yes |
| light | `destructive-solid` #E11D48 | `background` #FAFAFB | ui | 4.50 | 67.6 | yes |
| light | `destructive-solid` #E11D48 | `background-subtle` #F1F1F5 | ui | 4.17 | 62.3 | yes |
| light | `destructive-solid` #E11D48 | `card` #FFFFFF | ui | 4.70 | 70.5 | yes |
| light | `destructive-solid` #E11D48 | `popover` #FFFFFF | ui | 4.70 | 70.5 | yes |
| light | `destructive-solid` #E11D48 | `muted` #F1F1F5 | ui | 4.17 | 62.3 | yes |
| light | `destructive-solid` #E11D48 | `accent` #FAFAFB | ui | 4.50 | 67.6 | yes |
| light | `destructive-solid` #E11D48 | `selected` #F1F1F5 | ui | 4.17 | 62.3 | yes |
| light | `destructive-solid` #E11D48 | `sidebar` #FAFAFB | ui | 4.50 | 67.6 | yes |
| light | `destructive-solid` #E11D48 | `sidebar-accent` #F1F1F5 | ui | 4.17 | 62.3 | yes |
| light | `destructive-solid` #E11D48 | `destructive-soft` #FFF1F2 | ui | 4.28 | 64.0 | yes |
| light | `toast-foreground` #FAFAFB | `toast` #171725 | label | 16.98 | 103.5 | yes |
| light | `toast-success-icon` #34D399 | `toast` #171725 | ui | 9.21 | 65.0 | yes |
| light | `toast-warning-icon` #FBBF24 | `toast` #171725 | ui | 10.61 | 72.5 | yes |
| light | `toast-destructive-icon` #FDA4AF | `toast` #171725 | ui | 9.37 | 65.6 | yes |
| light | `toast-info-icon` #FAFAFB | `toast` #171725 | ui | 16.98 | 103.5 | yes |
| light | `ai-fg` #823182 | `background` #FAFAFB | label | 7.43 | 83.3 | yes |
| light | `ai-fg` #823182 | `background-subtle` #F1F1F5 | label | 6.88 | 78.1 | yes |
| light | `ai-fg` #823182 | `card` #FFFFFF | label | 7.75 | 86.2 | yes |
| light | `ai-fg` #823182 | `popover` #FFFFFF | label | 7.75 | 86.2 | yes |
| light | `ai-fg` #823182 | `muted` #F1F1F5 | label | 6.88 | 78.1 | yes |
| light | `ai-fg` #823182 | `accent` #FAFAFB | label | 7.43 | 83.3 | yes |
| light | `ai-fg` #823182 | `selected` #F1F1F5 | label | 6.88 | 78.1 | yes |
| light | `ai-fg` #823182 | `sidebar` #FAFAFB | label | 7.43 | 83.3 | yes |
| light | `ai-fg` #823182 | `sidebar-accent` #F1F1F5 | label | 6.88 | 78.1 | yes |
| light | `ai-fg` #823182 | `ai-bg-subtle` #FDEFFD | label | 6.99 | 79.1 | yes |
| light | `ai-fg` #823182 | `ai-bg-subtle-hover` #FAE5FA | label | 6.51 | 74.5 | yes |
| light | `ai-fg` #823182 | `ai-gradient-fill stop 1` #FFF0F6 | label | 7.03 | 79.5 | yes |
| light | `ai-fg` #823182 | `ai-gradient-fill stop 2` #FCEDFD | label | 6.89 | 78.2 | yes |
| light | `ai-fg` #823182 | `ai-gradient-fill stop 3` #F4F0FF | label | 6.92 | 78.5 | yes |
| light | `ai-on-fill` #FFFFFF | `ai-fill` #992594 | label | 6.89 | 87.7 | yes |
| light | `ai-on-fill` #FFFFFF | `ai-fill-hover` #792F80 | label | 8.30 | 92.7 | yes |
| light | `ai-solid` #A62D98 | `background` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-solid` #A62D98 | `background-subtle` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-solid` #A62D98 | `card` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-solid` #A62D98 | `popover` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-solid` #A62D98 | `muted` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-solid` #A62D98 | `accent` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-solid` #A62D98 | `selected` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-solid` #A62D98 | `sidebar` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-solid` #A62D98 | `sidebar-accent` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-solid` #A62D98 | `ai-bg-subtle` #FDEFFD | ui | 5.49 | 72.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `background` #FAFAFB | ui | 4.72 | 70.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `background-subtle` #F1F1F5 | ui | 4.37 | 65.0 | yes |
| light | `ai-gradient stop 1` #C0407C | `card` #FFFFFF | ui | 4.92 | 73.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `popover` #FFFFFF | ui | 4.92 | 73.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `muted` #F1F1F5 | ui | 4.37 | 65.0 | yes |
| light | `ai-gradient stop 1` #C0407C | `accent` #FAFAFB | ui | 4.72 | 70.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `selected` #F1F1F5 | ui | 4.37 | 65.0 | yes |
| light | `ai-gradient stop 1` #C0407C | `sidebar` #FAFAFB | ui | 4.72 | 70.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `sidebar-accent` #F1F1F5 | ui | 4.37 | 65.0 | yes |
| light | `ai-gradient stop 2` #A62D98 | `background` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `background-subtle` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-gradient stop 2` #A62D98 | `card` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `popover` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `muted` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-gradient stop 2` #A62D98 | `accent` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `selected` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-gradient stop 2` #A62D98 | `sidebar` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `sidebar-accent` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-gradient stop 3` #562972 | `background` #FAFAFB | ui | 10.29 | 91.5 | yes |
| light | `ai-gradient stop 3` #562972 | `background-subtle` #F1F1F5 | ui | 9.53 | 86.3 | yes |
| light | `ai-gradient stop 3` #562972 | `card` #FFFFFF | ui | 10.74 | 94.4 | yes |
| light | `ai-gradient stop 3` #562972 | `popover` #FFFFFF | ui | 10.74 | 94.4 | yes |
| light | `ai-gradient stop 3` #562972 | `muted` #F1F1F5 | ui | 9.53 | 86.3 | yes |
| light | `ai-gradient stop 3` #562972 | `accent` #FAFAFB | ui | 10.29 | 91.5 | yes |
| light | `ai-gradient stop 3` #562972 | `selected` #F1F1F5 | ui | 9.53 | 86.3 | yes |
| light | `ai-gradient stop 3` #562972 | `sidebar` #FAFAFB | ui | 10.29 | 91.5 | yes |
| light | `ai-gradient stop 3` #562972 | `sidebar-accent` #F1F1F5 | ui | 9.53 | 86.3 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `background` #FAFAFB | label | 6.86 | 81.0 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `background-subtle` #F1F1F5 | label | 6.35 | 75.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `card` #FFFFFF | label | 7.15 | 83.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `popover` #FFFFFF | label | 7.15 | 83.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `muted` #F1F1F5 | label | 6.35 | 75.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `accent` #FAFAFB | label | 6.86 | 81.0 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `selected` #F1F1F5 | label | 6.35 | 75.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `sidebar` #FAFAFB | label | 6.86 | 81.0 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `sidebar-accent` #F1F1F5 | label | 6.35 | 75.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-bg-subtle` #FDEFFD | label | 6.45 | 76.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-gradient-fill stop 1` #FFF0F6 | label | 6.49 | 77.2 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-gradient-fill stop 2` #FCEDFD | label | 6.36 | 75.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-gradient-fill stop 3` #F4F0FF | label | 6.39 | 76.2 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `background` #FAFAFB | label | 7.73 | 84.4 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `background-subtle` #F1F1F5 | label | 7.16 | 79.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `card` #FFFFFF | label | 8.06 | 87.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `popover` #FFFFFF | label | 8.06 | 87.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `muted` #F1F1F5 | label | 7.16 | 79.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `accent` #FAFAFB | label | 7.73 | 84.4 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `selected` #F1F1F5 | label | 7.16 | 79.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `sidebar` #FAFAFB | label | 7.73 | 84.4 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `sidebar-accent` #F1F1F5 | label | 7.16 | 79.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-bg-subtle` #FDEFFD | label | 7.27 | 80.2 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-gradient-fill stop 1` #FFF0F6 | label | 7.31 | 80.6 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-gradient-fill stop 2` #FCEDFD | label | 7.17 | 79.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-gradient-fill stop 3` #F4F0FF | label | 7.20 | 79.6 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `background` #FAFAFB | label | 11.70 | 94.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `background-subtle` #F1F1F5 | label | 10.83 | 89.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `card` #FFFFFF | label | 12.20 | 97.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `popover` #FFFFFF | label | 12.20 | 97.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `muted` #F1F1F5 | label | 10.83 | 89.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `accent` #FAFAFB | label | 11.70 | 94.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `selected` #F1F1F5 | label | 10.83 | 89.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `sidebar` #FAFAFB | label | 11.70 | 94.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `sidebar-accent` #F1F1F5 | label | 10.83 | 89.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-bg-subtle` #FDEFFD | label | 11.00 | 90.1 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-gradient-fill stop 1` #FFF0F6 | label | 11.07 | 90.4 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-gradient-fill stop 2` #FCEDFD | label | 10.85 | 89.1 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-gradient-fill stop 3` #F4F0FF | label | 10.90 | 89.4 | yes |
| light | `ring` #097028 | `background` #FAFAFB | ui | 5.99 | 77.6 | yes |
| light | `ring` #097028 | `background-subtle` #F1F1F5 | ui | 5.55 | 72.4 | yes |
| light | `ring` #097028 | `card` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `popover` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `muted` #F1F1F5 | ui | 5.55 | 72.4 | yes |
| light | `ring` #097028 | `accent` #FAFAFB | ui | 5.99 | 77.6 | yes |
| light | `ring` #097028 | `selected` #F1F1F5 | ui | 5.55 | 72.4 | yes |
| light | `ring` #097028 | `sidebar` #FAFAFB | ui | 5.99 | 77.6 | yes |
| light | `ring` #097028 | `sidebar-accent` #F1F1F5 | ui | 5.55 | 72.4 | yes |
| light | `ai-ring` #A62D98 | `background` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-ring` #A62D98 | `background-subtle` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-ring` #A62D98 | `card` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-ring` #A62D98 | `popover` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-ring` #A62D98 | `muted` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-ring` #A62D98 | `accent` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-ring` #A62D98 | `selected` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-ring` #A62D98 | `sidebar` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-ring` #A62D98 | `sidebar-accent` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| dark | `foreground` #E5E5E5 | `background` #0A0A0A | body | 15.72 | 90.9 | yes |
| dark | `foreground` #E5E5E5 | `background-subtle` #121212 | body | 14.87 | 90.4 | yes |
| dark | `foreground` #E5E5E5 | `card` #171717 | body | 14.23 | 90.0 | yes |
| dark | `foreground` #E5E5E5 | `popover` #171717 | body | 14.23 | 90.0 | yes |
| dark | `foreground` #E5E5E5 | `muted` #262626 | body | 12.01 | 87.9 | yes |
| dark | `foreground` #E5E5E5 | `accent` #262626 | body | 12.01 | 87.9 | yes |
| dark | `foreground` #E5E5E5 | `selected` #2E2E2E | body | 10.78 | 86.4 | yes |
| dark | `foreground` #E5E5E5 | `sidebar` #0E0E0E | body | 15.32 | 90.7 | yes |
| dark | `foreground` #E5E5E5 | `sidebar-accent` #262626 | body | 12.01 | 87.9 | yes |
| dark | `heading` #FAFAFA | `background` #0A0A0A | body | 18.97 | 104.4 | yes |
| dark | `heading` #FAFAFA | `background-subtle` #121212 | body | 17.95 | 104.0 | yes |
| dark | `heading` #FAFAFA | `card` #171717 | body | 17.18 | 103.6 | yes |
| dark | `heading` #FAFAFA | `popover` #171717 | body | 17.18 | 103.6 | yes |
| dark | `heading` #FAFAFA | `muted` #262626 | body | 14.50 | 101.5 | yes |
| dark | `heading` #FAFAFA | `accent` #262626 | body | 14.50 | 101.5 | yes |
| dark | `heading` #FAFAFA | `selected` #2E2E2E | body | 13.01 | 99.9 | yes |
| dark | `heading` #FAFAFA | `sidebar` #0E0E0E | body | 18.50 | 104.3 | yes |
| dark | `heading` #FAFAFA | `sidebar-accent` #262626 | body | 14.50 | 101.5 | yes |
| dark | `muted-foreground` #A1A1A1 | `background` #0A0A0A | label | 7.66 | 51.2 | WCAG yes, APCA below 60 (ruled value) |
| dark | `muted-foreground` #A1A1A1 | `background-subtle` #121212 | label | 7.25 | 50.8 | WCAG yes, APCA below 60 (ruled value) |
| dark | `muted-foreground` #A1A1A1 | `card` #171717 | label | 6.94 | 50.4 | WCAG yes, APCA below 60 (ruled value) |
| dark | `muted-foreground` #A1A1A1 | `popover` #171717 | label | 6.94 | 50.4 | WCAG yes, APCA below 60 (ruled value) |
| dark | `muted-foreground` #A1A1A1 | `muted` #262626 | label | 5.86 | 48.3 | WCAG yes, APCA below 60 (ruled value) |
| dark | `muted-foreground` #A1A1A1 | `accent` #262626 | label | 5.86 | 48.3 | WCAG yes, APCA below 60 (ruled value) |
| dark | `muted-foreground` #A1A1A1 | `selected` #2E2E2E | label | 5.26 | 46.7 | WCAG yes, APCA below 60 (ruled value) |
| dark | `muted-foreground` #A1A1A1 | `sidebar` #0E0E0E | label | 7.47 | 51.1 | WCAG yes, APCA below 60 (ruled value) |
| dark | `muted-foreground` #A1A1A1 | `sidebar-accent` #262626 | label | 5.86 | 48.3 | WCAG yes, APCA below 60 (ruled value) |
| dark | `sidebar-foreground` #E5E5E5 | `background` #0A0A0A | label | 15.72 | 90.9 | yes |
| dark | `sidebar-foreground` #E5E5E5 | `background-subtle` #121212 | label | 14.87 | 90.4 | yes |
| dark | `sidebar-foreground` #E5E5E5 | `card` #171717 | label | 14.23 | 90.0 | yes |
| dark | `sidebar-foreground` #E5E5E5 | `popover` #171717 | label | 14.23 | 90.0 | yes |
| dark | `sidebar-foreground` #E5E5E5 | `muted` #262626 | label | 12.01 | 87.9 | yes |
| dark | `sidebar-foreground` #E5E5E5 | `accent` #262626 | label | 12.01 | 87.9 | yes |
| dark | `sidebar-foreground` #E5E5E5 | `selected` #2E2E2E | label | 10.78 | 86.4 | yes |
| dark | `sidebar-foreground` #E5E5E5 | `sidebar` #0E0E0E | label | 15.32 | 90.7 | yes |
| dark | `sidebar-foreground` #E5E5E5 | `sidebar-accent` #262626 | label | 12.01 | 87.9 | yes |
| dark | `accent-foreground` #FAFAFA | `background` #0A0A0A | body | 18.97 | 104.4 | yes |
| dark | `accent-foreground` #FAFAFA | `background-subtle` #121212 | body | 17.95 | 104.0 | yes |
| dark | `accent-foreground` #FAFAFA | `card` #171717 | body | 17.18 | 103.6 | yes |
| dark | `accent-foreground` #FAFAFA | `popover` #171717 | body | 17.18 | 103.6 | yes |
| dark | `accent-foreground` #FAFAFA | `muted` #262626 | body | 14.50 | 101.5 | yes |
| dark | `accent-foreground` #FAFAFA | `accent` #262626 | body | 14.50 | 101.5 | yes |
| dark | `accent-foreground` #FAFAFA | `selected` #2E2E2E | body | 13.01 | 99.9 | yes |
| dark | `accent-foreground` #FAFAFA | `sidebar` #0E0E0E | body | 18.50 | 104.3 | yes |
| dark | `accent-foreground` #FAFAFA | `sidebar-accent` #262626 | body | 14.50 | 101.5 | yes |
| dark | `selected-foreground` #FAFAFA | `background` #0A0A0A | body | 18.97 | 104.4 | yes |
| dark | `selected-foreground` #FAFAFA | `background-subtle` #121212 | body | 17.95 | 104.0 | yes |
| dark | `selected-foreground` #FAFAFA | `card` #171717 | body | 17.18 | 103.6 | yes |
| dark | `selected-foreground` #FAFAFA | `popover` #171717 | body | 17.18 | 103.6 | yes |
| dark | `selected-foreground` #FAFAFA | `muted` #262626 | body | 14.50 | 101.5 | yes |
| dark | `selected-foreground` #FAFAFA | `accent` #262626 | body | 14.50 | 101.5 | yes |
| dark | `selected-foreground` #FAFAFA | `selected` #2E2E2E | body | 13.01 | 99.9 | yes |
| dark | `selected-foreground` #FAFAFA | `sidebar` #0E0E0E | body | 18.50 | 104.3 | yes |
| dark | `selected-foreground` #FAFAFA | `sidebar-accent` #262626 | body | 14.50 | 101.5 | yes |
| dark | `foreground-tertiary` #A1A1A1 | `background` #0A0A0A | label | 7.66 | 51.2 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-tertiary` #A1A1A1 | `background-subtle` #121212 | label | 7.25 | 50.8 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-tertiary` #A1A1A1 | `card` #171717 | label | 6.94 | 50.4 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-tertiary` #A1A1A1 | `popover` #171717 | label | 6.94 | 50.4 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-tertiary` #A1A1A1 | `muted` #262626 | label | 5.86 | 48.3 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-tertiary` #A1A1A1 | `accent` #262626 | label | 5.86 | 48.3 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-tertiary` #A1A1A1 | `selected` #2E2E2E | label | 5.26 | 46.7 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-tertiary` #A1A1A1 | `sidebar` #0E0E0E | label | 7.47 | 51.1 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-tertiary` #A1A1A1 | `sidebar-accent` #262626 | label | 5.86 | 48.3 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-placeholder` #A1A1A1 | `card (input)` #171717 | label | 6.94 | 50.4 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-placeholder` #A1A1A1 | `background` #0A0A0A | label | 7.66 | 51.2 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-placeholder` #A1A1A1 | `popover` #171717 | label | 6.94 | 50.4 | WCAG yes, APCA below 60 (ruled value) |
| dark | `foreground-subtle` #868686 | `disabled` #262626 | disabled | 4.16 | 34.6 | yes |
| dark | `foreground-subtle` #868686 | `card` #171717 | disabled | 4.92 | 36.6 | yes |
| dark | `foreground-subtle` #868686 | `background` #0A0A0A | disabled | 5.44 | 37.5 | yes |
| dark | `secondary-foreground` #FAFAFA | `secondary` #262626 | label | 14.50 | 101.5 | yes |
| dark | `primary-foreground` #FAFAFA | `primary` #0D762F | label | 5.51 | 80.2 | yes |
| dark | `primary-foreground` #FAFAFA | `primary-hover` #166634 | label | 6.74 | 85.6 | yes |
| dark | `sidebar-primary-foreground` #FAFAFA | `sidebar-primary` #0D762F | label | 5.51 | 80.2 | yes |
| dark | `surface-inverse-foreground` #0A0A0A | `surface-inverse` #FAFAFA | label | 18.97 | 102.9 | yes |
| dark | `brand-fg` #95E3A8 | `background` #0A0A0A | label | 13.04 | 79.0 | yes |
| dark | `brand-fg` #95E3A8 | `background-subtle` #121212 | label | 12.34 | 78.6 | yes |
| dark | `brand-fg` #95E3A8 | `card` #171717 | label | 11.81 | 78.1 | yes |
| dark | `brand-fg` #95E3A8 | `popover` #171717 | label | 11.81 | 78.1 | yes |
| dark | `brand-fg` #95E3A8 | `muted` #262626 | label | 9.97 | 76.1 | yes |
| dark | `brand-fg` #95E3A8 | `accent` #262626 | label | 9.97 | 76.1 | yes |
| dark | `brand-fg` #95E3A8 | `selected` #2E2E2E | label | 8.94 | 74.5 | yes |
| dark | `brand-fg` #95E3A8 | `sidebar` #0E0E0E | label | 12.71 | 78.8 | yes |
| dark | `brand-fg` #95E3A8 | `sidebar-accent` #262626 | label | 9.97 | 76.1 | yes |
| dark | `brand-fg` #95E3A8 | `brand-soft` #142C1A | label | 9.84 | 75.8 | yes |
| dark | `control-line` #A1A1A1 | `background` #0A0A0A | ui | 7.66 | 51.2 | yes |
| dark | `control-line` #A1A1A1 | `background-subtle` #121212 | ui | 7.25 | 50.8 | yes |
| dark | `control-line` #A1A1A1 | `card` #171717 | ui | 6.94 | 50.4 | yes |
| dark | `control-line` #A1A1A1 | `popover` #171717 | ui | 6.94 | 50.4 | yes |
| dark | `control-line` #A1A1A1 | `muted` #262626 | ui | 5.86 | 48.3 | yes |
| dark | `control-line` #A1A1A1 | `accent` #262626 | ui | 5.86 | 48.3 | yes |
| dark | `control-line` #A1A1A1 | `selected` #2E2E2E | ui | 5.26 | 46.7 | yes |
| dark | `control-line` #A1A1A1 | `sidebar` #0E0E0E | ui | 7.47 | 51.1 | yes |
| dark | `control-line` #A1A1A1 | `sidebar-accent` #262626 | ui | 5.86 | 48.3 | yes |
| dark | `brand-solid` #84D799 | `background` #0A0A0A | ui | 11.47 | 71.5 | yes |
| dark | `brand-solid` #84D799 | `background-subtle` #121212 | ui | 10.85 | 71.1 | yes |
| dark | `brand-solid` #84D799 | `card` #171717 | ui | 10.38 | 70.7 | yes |
| dark | `brand-solid` #84D799 | `popover` #171717 | ui | 10.38 | 70.7 | yes |
| dark | `brand-solid` #84D799 | `muted` #262626 | ui | 8.76 | 68.6 | yes |
| dark | `brand-solid` #84D799 | `accent` #262626 | ui | 8.76 | 68.6 | yes |
| dark | `brand-solid` #84D799 | `selected` #2E2E2E | ui | 7.86 | 67.0 | yes |
| dark | `brand-solid` #84D799 | `sidebar` #0E0E0E | ui | 11.18 | 71.3 | yes |
| dark | `brand-solid` #84D799 | `sidebar-accent` #262626 | ui | 8.76 | 68.6 | yes |
| dark | `success-soft-foreground` #89E4BB | `background` #0A0A0A | label | 13.08 | 79.2 | yes |
| dark | `success-soft-foreground` #89E4BB | `background-subtle` #121212 | label | 12.38 | 78.8 | yes |
| dark | `success-soft-foreground` #89E4BB | `card` #171717 | label | 11.85 | 78.4 | yes |
| dark | `success-soft-foreground` #89E4BB | `popover` #171717 | label | 11.85 | 78.4 | yes |
| dark | `success-soft-foreground` #89E4BB | `muted` #262626 | label | 10.00 | 76.3 | yes |
| dark | `success-soft-foreground` #89E4BB | `accent` #262626 | label | 10.00 | 76.3 | yes |
| dark | `success-soft-foreground` #89E4BB | `selected` #2E2E2E | label | 8.97 | 74.7 | yes |
| dark | `success-soft-foreground` #89E4BB | `sidebar` #0E0E0E | label | 12.76 | 79.1 | yes |
| dark | `success-soft-foreground` #89E4BB | `sidebar-accent` #262626 | label | 10.00 | 76.3 | yes |
| dark | `success-soft-foreground` #89E4BB | `success-soft` #0E2E21 | label | 9.70 | 75.7 | yes |
| dark | `success-foreground` #FAFAFA | `success` #067553 | label | 5.47 | 80.0 | yes |
| dark | `success-foreground` #FAFAFA | `success-hover` #006748 | label | 6.63 | 85.1 | yes |
| dark | `success-solid` #60D8A7 | `background` #0A0A0A | ui | 11.20 | 70.3 | yes |
| dark | `success-solid` #60D8A7 | `background-subtle` #121212 | ui | 10.60 | 69.9 | yes |
| dark | `success-solid` #60D8A7 | `card` #171717 | ui | 10.14 | 69.5 | yes |
| dark | `success-solid` #60D8A7 | `popover` #171717 | ui | 10.14 | 69.5 | yes |
| dark | `success-solid` #60D8A7 | `muted` #262626 | ui | 8.56 | 67.4 | yes |
| dark | `success-solid` #60D8A7 | `accent` #262626 | ui | 8.56 | 67.4 | yes |
| dark | `success-solid` #60D8A7 | `selected` #2E2E2E | ui | 7.68 | 65.8 | yes |
| dark | `success-solid` #60D8A7 | `sidebar` #0E0E0E | ui | 10.92 | 70.2 | yes |
| dark | `success-solid` #60D8A7 | `sidebar-accent` #262626 | ui | 8.56 | 67.4 | yes |
| dark | `success-solid` #60D8A7 | `success-soft` #0E2E21 | ui | 8.30 | 66.8 | yes |
| dark | `warning-soft-foreground` #F7C56D | `background` #0A0A0A | label | 12.41 | 76.1 | yes |
| dark | `warning-soft-foreground` #F7C56D | `background-subtle` #121212 | label | 11.74 | 75.6 | yes |
| dark | `warning-soft-foreground` #F7C56D | `card` #171717 | label | 11.24 | 75.2 | yes |
| dark | `warning-soft-foreground` #F7C56D | `popover` #171717 | label | 11.24 | 75.2 | yes |
| dark | `warning-soft-foreground` #F7C56D | `muted` #262626 | label | 9.49 | 73.1 | yes |
| dark | `warning-soft-foreground` #F7C56D | `accent` #262626 | label | 9.49 | 73.1 | yes |
| dark | `warning-soft-foreground` #F7C56D | `selected` #2E2E2E | label | 8.51 | 71.5 | yes |
| dark | `warning-soft-foreground` #F7C56D | `sidebar` #0E0E0E | label | 12.10 | 75.9 | yes |
| dark | `warning-soft-foreground` #F7C56D | `sidebar-accent` #262626 | label | 9.49 | 73.1 | yes |
| dark | `warning-soft-foreground` #F7C56D | `warning-soft` #35220C | label | 9.50 | 73.0 | yes |
| dark | `warning-foreground` #0A0A0A | `warning` #FCA942 | label | 10.27 | 67.1 | yes |
| dark | `warning-foreground` #0A0A0A | `warning-hover` #FFC07A | label | 12.32 | 76.4 | yes |
| dark | `warning-solid` #F3AA36 | `background` #0A0A0A | ui | 10.01 | 64.3 | yes |
| dark | `warning-solid` #F3AA36 | `background-subtle` #121212 | ui | 9.47 | 63.9 | yes |
| dark | `warning-solid` #F3AA36 | `card` #171717 | ui | 9.06 | 63.4 | yes |
| dark | `warning-solid` #F3AA36 | `popover` #171717 | ui | 9.06 | 63.4 | yes |
| dark | `warning-solid` #F3AA36 | `muted` #262626 | ui | 7.65 | 61.4 | yes |
| dark | `warning-solid` #F3AA36 | `accent` #262626 | ui | 7.65 | 61.4 | yes |
| dark | `warning-solid` #F3AA36 | `selected` #2E2E2E | ui | 6.86 | 59.8 | yes |
| dark | `warning-solid` #F3AA36 | `sidebar` #0E0E0E | ui | 9.76 | 64.1 | yes |
| dark | `warning-solid` #F3AA36 | `sidebar-accent` #262626 | ui | 7.65 | 61.4 | yes |
| dark | `warning-solid` #F3AA36 | `warning-soft` #35220C | ui | 7.66 | 61.3 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `background` #0A0A0A | label | 11.57 | 71.9 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `background-subtle` #121212 | label | 10.95 | 71.5 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `card` #171717 | label | 10.48 | 71.0 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `popover` #171717 | label | 10.48 | 71.0 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `muted` #262626 | label | 8.85 | 69.0 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `accent` #262626 | label | 8.85 | 69.0 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `selected` #2E2E2E | label | 7.94 | 67.4 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `sidebar` #0E0E0E | label | 11.28 | 71.7 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `sidebar-accent` #262626 | label | 8.85 | 69.0 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `info-soft` #202344 | label | 8.86 | 68.9 | yes |
| dark | `info-foreground` #FAFAFA | `info` #5255B6 | label | 6.04 | 82.9 | yes |
| dark | `info-foreground` #FAFAFA | `info-hover` #4648A7 | label | 7.33 | 87.7 | yes |
| dark | `info-solid` #99A3F6 | `background` #0A0A0A | ui | 8.41 | 55.6 | yes |
| dark | `info-solid` #99A3F6 | `background-subtle` #121212 | ui | 7.96 | 55.2 | yes |
| dark | `info-solid` #99A3F6 | `card` #171717 | ui | 7.62 | 54.7 | yes |
| dark | `info-solid` #99A3F6 | `popover` #171717 | ui | 7.62 | 54.7 | yes |
| dark | `info-solid` #99A3F6 | `muted` #262626 | ui | 6.43 | 52.6 | yes |
| dark | `info-solid` #99A3F6 | `accent` #262626 | ui | 6.43 | 52.6 | yes |
| dark | `info-solid` #99A3F6 | `selected` #2E2E2E | ui | 5.77 | 51.1 | yes |
| dark | `info-solid` #99A3F6 | `sidebar` #0E0E0E | ui | 8.20 | 55.4 | yes |
| dark | `info-solid` #99A3F6 | `sidebar-accent` #262626 | ui | 6.43 | 52.6 | yes |
| dark | `info-solid` #99A3F6 | `info-soft` #202344 | ui | 6.44 | 52.6 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `background` #0A0A0A | label | 10.92 | 68.8 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `background-subtle` #121212 | label | 10.33 | 68.4 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `card` #171717 | label | 9.89 | 68.0 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `popover` #171717 | label | 9.89 | 68.0 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `muted` #262626 | label | 8.35 | 65.9 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `accent` #262626 | label | 8.35 | 65.9 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `selected` #2E2E2E | label | 7.49 | 64.3 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `sidebar` #0E0E0E | label | 10.65 | 68.7 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `sidebar-accent` #262626 | label | 8.35 | 65.9 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `destructive-soft` #3F191C | label | 8.47 | 65.9 | yes |
| dark | `destructive-foreground` #FAFAFA | `destructive` #AF283D | label | 6.30 | 83.0 | yes |
| dark | `destructive-foreground` #FAFAFA | `destructive-hover` #9F1430 | label | 7.69 | 87.5 | yes |
| dark | `destructive-solid` #F77D84 | `background` #0A0A0A | ui | 7.75 | 52.3 | yes |
| dark | `destructive-solid` #F77D84 | `background-subtle` #121212 | ui | 7.33 | 51.8 | yes |
| dark | `destructive-solid` #F77D84 | `card` #171717 | ui | 7.02 | 51.4 | yes |
| dark | `destructive-solid` #F77D84 | `popover` #171717 | ui | 7.02 | 51.4 | yes |
| dark | `destructive-solid` #F77D84 | `muted` #262626 | ui | 5.92 | 49.3 | yes |
| dark | `destructive-solid` #F77D84 | `accent` #262626 | ui | 5.92 | 49.3 | yes |
| dark | `destructive-solid` #F77D84 | `selected` #2E2E2E | ui | 5.32 | 47.7 | yes |
| dark | `destructive-solid` #F77D84 | `sidebar` #0E0E0E | ui | 7.56 | 52.1 | yes |
| dark | `destructive-solid` #F77D84 | `sidebar-accent` #262626 | ui | 5.92 | 49.3 | yes |
| dark | `destructive-solid` #F77D84 | `destructive-soft` #3F191C | ui | 6.01 | 49.3 | yes |
| dark | `toast-foreground` #FAFAFA | `toast` #262626 | label | 14.50 | 101.5 | yes |
| dark | `toast-success-icon` #60D8A7 | `toast` #262626 | ui | 8.56 | 67.4 | yes |
| dark | `toast-warning-icon` #F3AA36 | `toast` #262626 | ui | 7.65 | 61.4 | yes |
| dark | `toast-destructive-icon` #FCABAF | `toast` #262626 | ui | 8.35 | 65.9 | yes |
| dark | `toast-info-icon` #FAFAFA | `toast` #262626 | ui | 14.50 | 101.5 | yes |
| dark | `ai-fg` #EEB7E8 | `background` #0A0A0A | label | 11.85 | 73.3 | yes |
| dark | `ai-fg` #EEB7E8 | `background-subtle` #121212 | label | 11.22 | 72.9 | yes |
| dark | `ai-fg` #EEB7E8 | `card` #171717 | label | 10.73 | 72.5 | yes |
| dark | `ai-fg` #EEB7E8 | `popover` #171717 | label | 10.73 | 72.5 | yes |
| dark | `ai-fg` #EEB7E8 | `muted` #262626 | label | 9.06 | 70.4 | yes |
| dark | `ai-fg` #EEB7E8 | `accent` #262626 | label | 9.06 | 70.4 | yes |
| dark | `ai-fg` #EEB7E8 | `selected` #2E2E2E | label | 8.13 | 68.8 | yes |
| dark | `ai-fg` #EEB7E8 | `sidebar` #0E0E0E | label | 11.56 | 73.2 | yes |
| dark | `ai-fg` #EEB7E8 | `sidebar-accent` #262626 | label | 9.06 | 70.4 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-bg-subtle` #371E37 | label | 8.96 | 70.1 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-bg-subtle-hover` #432542 | label | 7.95 | 68.3 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.78 | 69.8 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-gradient-fill stop 2` #381E36 | label | 8.94 | 70.1 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-gradient-fill stop 3` #2C213E | label | 9.02 | 70.3 | yes |
| dark | `ai-on-fill` #FAFAFA | `ai-fill` #85398C | label | 6.79 | 85.7 | yes |
| dark | `ai-on-fill` #FAFAFA | `ai-fill-hover` #76317D | label | 8.03 | 89.6 | yes |
| dark | `ai-solid` #EE89CF | `background` #0A0A0A | ui | 8.59 | 56.8 | yes |
| dark | `ai-solid` #EE89CF | `background-subtle` #121212 | ui | 8.13 | 56.4 | yes |
| dark | `ai-solid` #EE89CF | `card` #171717 | ui | 7.78 | 55.9 | yes |
| dark | `ai-solid` #EE89CF | `popover` #171717 | ui | 7.78 | 55.9 | yes |
| dark | `ai-solid` #EE89CF | `muted` #262626 | ui | 6.57 | 53.9 | yes |
| dark | `ai-solid` #EE89CF | `accent` #262626 | ui | 6.57 | 53.9 | yes |
| dark | `ai-solid` #EE89CF | `selected` #2E2E2E | ui | 5.89 | 52.3 | yes |
| dark | `ai-solid` #EE89CF | `sidebar` #0E0E0E | ui | 8.38 | 56.6 | yes |
| dark | `ai-solid` #EE89CF | `sidebar-accent` #262626 | ui | 6.57 | 53.9 | yes |
| dark | `ai-solid` #EE89CF | `ai-bg-subtle` #371E37 | ui | 6.50 | 53.6 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `background` #0A0A0A | ui | 8.96 | 58.8 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `background-subtle` #121212 | ui | 8.47 | 58.4 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `card` #171717 | ui | 8.11 | 57.9 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `popover` #171717 | ui | 8.11 | 57.9 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `muted` #262626 | ui | 6.85 | 55.9 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `accent` #262626 | ui | 6.85 | 55.9 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `selected` #2E2E2E | ui | 6.14 | 54.3 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `sidebar` #0E0E0E | ui | 8.73 | 58.6 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `sidebar-accent` #262626 | ui | 6.85 | 55.9 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `background` #0A0A0A | ui | 8.59 | 56.8 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `background-subtle` #121212 | ui | 8.13 | 56.4 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `card` #171717 | ui | 7.78 | 55.9 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `popover` #171717 | ui | 7.78 | 55.9 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `muted` #262626 | ui | 6.57 | 53.9 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `accent` #262626 | ui | 6.57 | 53.9 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `selected` #2E2E2E | ui | 5.89 | 52.3 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `sidebar` #0E0E0E | ui | 8.38 | 56.6 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `sidebar-accent` #262626 | ui | 6.57 | 53.9 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `background` #0A0A0A | ui | 8.38 | 55.4 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `background-subtle` #121212 | ui | 7.93 | 54.9 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `card` #171717 | ui | 7.59 | 54.5 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `popover` #171717 | ui | 7.59 | 54.5 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `muted` #262626 | ui | 6.41 | 52.4 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `accent` #262626 | ui | 6.41 | 52.4 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `selected` #2E2E2E | ui | 5.75 | 50.9 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `sidebar` #0E0E0E | ui | 8.17 | 55.2 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `sidebar-accent` #262626 | ui | 6.41 | 52.4 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `background` #0A0A0A | label | 11.64 | 72.4 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `background-subtle` #121212 | label | 11.01 | 71.9 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `card` #171717 | label | 10.54 | 71.5 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `popover` #171717 | label | 10.54 | 71.5 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `muted` #262626 | label | 8.90 | 69.4 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `accent` #262626 | label | 8.90 | 69.4 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `selected` #2E2E2E | label | 7.98 | 67.8 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `sidebar` #0E0E0E | label | 11.35 | 72.2 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `sidebar-accent` #262626 | label | 8.90 | 69.4 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-bg-subtle` #371E37 | label | 8.80 | 69.1 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.62 | 68.8 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-gradient-fill stop 2` #381E36 | label | 8.77 | 69.1 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-gradient-fill stop 3` #2C213E | label | 8.85 | 69.3 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `background` #0A0A0A | label | 11.21 | 70.2 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `background-subtle` #121212 | label | 10.60 | 69.8 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `card` #171717 | label | 10.15 | 69.3 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `popover` #171717 | label | 10.15 | 69.3 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `muted` #262626 | label | 8.57 | 67.3 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `accent` #262626 | label | 8.57 | 67.3 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `selected` #2E2E2E | label | 7.69 | 65.7 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `sidebar` #0E0E0E | label | 10.93 | 70.0 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `sidebar-accent` #262626 | label | 8.57 | 67.3 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-bg-subtle` #371E37 | label | 8.47 | 67.0 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.30 | 66.7 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-gradient-fill stop 2` #381E36 | label | 8.45 | 66.9 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-gradient-fill stop 3` #2C213E | label | 8.53 | 67.1 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `background` #0A0A0A | label | 11.28 | 70.5 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `background-subtle` #121212 | label | 10.68 | 70.1 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `card` #171717 | label | 10.22 | 69.6 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `popover` #171717 | label | 10.22 | 69.6 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `muted` #262626 | label | 8.62 | 67.6 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `accent` #262626 | label | 8.62 | 67.6 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `selected` #2E2E2E | label | 7.74 | 66.0 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `sidebar` #0E0E0E | label | 11.00 | 70.3 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `sidebar-accent` #262626 | label | 8.62 | 67.6 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-bg-subtle` #371E37 | label | 8.53 | 67.3 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.35 | 67.0 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-gradient-fill stop 2` #381E36 | label | 8.50 | 67.2 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-gradient-fill stop 3` #2C213E | label | 8.58 | 67.4 | yes |
| dark | `ring` #7BCA93 | `background` #0A0A0A | ui | 10.10 | 64.7 | yes |
| dark | `ring` #7BCA93 | `background-subtle` #121212 | ui | 9.56 | 64.2 | yes |
| dark | `ring` #7BCA93 | `card` #171717 | ui | 9.14 | 63.8 | yes |
| dark | `ring` #7BCA93 | `popover` #171717 | ui | 9.14 | 63.8 | yes |
| dark | `ring` #7BCA93 | `muted` #262626 | ui | 7.72 | 61.7 | yes |
| dark | `ring` #7BCA93 | `accent` #262626 | ui | 7.72 | 61.7 | yes |
| dark | `ring` #7BCA93 | `selected` #2E2E2E | ui | 6.93 | 60.1 | yes |
| dark | `ring` #7BCA93 | `sidebar` #0E0E0E | ui | 9.85 | 64.5 | yes |
| dark | `ring` #7BCA93 | `sidebar-accent` #262626 | ui | 7.72 | 61.7 | yes |
| dark | `ai-ring` #EE89CF | `background` #0A0A0A | ui | 8.59 | 56.8 | yes |
| dark | `ai-ring` #EE89CF | `background-subtle` #121212 | ui | 8.13 | 56.4 | yes |
| dark | `ai-ring` #EE89CF | `card` #171717 | ui | 7.78 | 55.9 | yes |
| dark | `ai-ring` #EE89CF | `popover` #171717 | ui | 7.78 | 55.9 | yes |
| dark | `ai-ring` #EE89CF | `muted` #262626 | ui | 6.57 | 53.9 | yes |
| dark | `ai-ring` #EE89CF | `accent` #262626 | ui | 6.57 | 53.9 | yes |
| dark | `ai-ring` #EE89CF | `selected` #2E2E2E | ui | 5.89 | 52.3 | yes |
| dark | `ai-ring` #EE89CF | `sidebar` #0E0E0E | ui | 8.38 | 56.6 | yes |
| dark | `ai-ring` #EE89CF | `sidebar-accent` #262626 | ui | 6.57 | 53.9 | yes |

### CVD separation, solids (deltaE OK after simulation)

| Mode | Pair | Normal | Deuteranopia | Protanopia | Tritanopia |
|---|---|---|---|---|---|
| light | brand/ai | 0.353 | 0.154 | 0.248 | 0.254 |
| light | brand/warning | 0.230 | 0.046 | 0.083 | 0.269 |
| light | brand/error | 0.348 | 0.061 | 0.130 | 0.349 |
| light | brand/info | 0.305 | 0.253 | 0.270 | 0.070 |
| light | ai/success | 0.329 | 0.127 | 0.243 | 0.274 |
| light | ai/warning | 0.215 | 0.196 | 0.222 | 0.062 |
| light | ai/error | 0.172 | 0.180 | 0.150 | 0.147 |
| light | ai/info | 0.177 | 0.114 | 0.143 | 0.230 |
| light | success/warning | 0.233 | 0.093 | 0.150 | 0.282 |
| light | success/error | 0.335 | 0.058 | 0.167 | 0.352 |
| light | success/info | 0.255 | 0.206 | 0.224 | 0.067 |
| light | warning/error | 0.128 | 0.048 | 0.077 | 0.093 |
| light | warning/info | 0.287 | 0.288 | 0.288 | 0.250 |
| light | error/info | 0.297 | 0.261 | 0.236 | 0.327 |
| dark | brand/ai | 0.272 | 0.104 | 0.193 | 0.231 |
| dark | brand/warning | 0.171 | 0.098 | 0.118 | 0.216 |
| dark | brand/error | 0.260 | 0.072 | 0.182 | 0.284 |
| dark | brand/info | 0.225 | 0.189 | 0.207 | 0.091 |
| dark | ai/success | 0.282 | 0.078 | 0.179 | 0.269 |
| dark | ai/warning | 0.221 | 0.192 | 0.224 | 0.044 |
| dark | ai/error | 0.102 | 0.101 | 0.109 | 0.065 |
| dark | ai/info | 0.142 | 0.086 | 0.058 | 0.189 |
| dark | success/warning | 0.199 | 0.120 | 0.131 | 0.256 |
| dark | success/error | 0.276 | 0.067 | 0.178 | 0.320 |
| dark | success/info | 0.218 | 0.164 | 0.190 | 0.107 |
| dark | warning/error | 0.153 | 0.108 | 0.151 | 0.086 |
| dark | warning/info | 0.269 | 0.275 | 0.262 | 0.190 |
| dark | error/info | 0.208 | 0.179 | 0.165 | 0.235 |

### Detector, for information (semantic colours and the light neutrals are adopted, so exempt)

| Group | Token | Hex | OKLCH | Nearest generic reference | dE OK | Nearest Tesseract AI colour | dE OK |
|---|---|---|---|---|---|---|---|
| ai light | ai-fg | `#823182` | oklch(46.0% 0.151 327.7) | tailwind-v3 fuchsia-800 #86198F | 0.043 | tesseract ai-violet | 0.088 |
| ai light | ai-solid | `#A62D98` | oklch(52.2% 0.195 333.1) | radix plum-11 #953EA3 | 0.042 | tesseract ai-card-2 | 0.112 |
| ai light | ai-fill | `#992594` | oklch(49.3% 0.194 329.9) | radix plum-11 #953EA3 | 0.043 | tesseract ai-violet | 0.108 |
| ai light | ai-bg-subtle | `#FDEFFD` | oklch(96.7% 0.024 325.8) | untitled-ui pink-50 #FDF2FA | 0.010 | tesseract ai-card-1 | 0.251 |
| ai light | ai-border | `#EDC5ED` | oklch(87.0% 0.069 326.2) | radix plum-6 #E9C2EC | 0.010 | tesseract ai-card-1 | 0.146 |
| ai light | gradient stop 1 | `#C0407C` | oklch(56.9% 0.173 355.1) | radix pink-11 #C2298A | 0.044 | tesseract ai-card-2 | 0.146 |
| ai light | gradient stop 2 | `#A62D98` | oklch(52.2% 0.195 333.1) | radix plum-11 #953EA3 | 0.042 | tesseract ai-card-2 | 0.112 |
| ai light | gradient stop 3 | `#562972` | oklch(37.8% 0.125 310.2) | tailwind-v3 purple-900 #581C87 | 0.043 | tesseract ai-violet | 0.105 |
| ai light | gradient-text stop 1 | `#952F74` | oklch(48.0% 0.156 343.1) | untitled-ui pink-800 #9E165F | 0.042 | tesseract ai-violet | 0.130 |
| ai light | gradient-text stop 2 | `#7B3182` | oklch(45.0% 0.147 324.1) | tailwind-v3 fuchsia-800 #86198F | 0.045 | tesseract ai-violet | 0.080 |
| ai light | gradient-text stop 3 | `#491E74` | oklch(34.7% 0.140 302.4) | untitled-ui primary-900 #42307D | 0.042 | tesseract ai-indigo | 0.104 |
| semantic light (info only) | success | `#047857` | oklch(50.8% 0.105 165.6) | tailwind-v3 emerald-700 #047857 | 0.000 | tesseract ai-card-2 | 0.250 |
| semantic light (info only) | success-solid | `#059669` | oklch(59.6% 0.127 163.2) | tailwind-v3 emerald-600 #059669 | 0.000 | tesseract ai-card-2 | 0.265 |
| semantic light (info only) | success-soft-foreground | `#047857` | oklch(50.8% 0.105 165.6) | tailwind-v3 emerald-700 #047857 | 0.000 | tesseract ai-card-2 | 0.250 |
| semantic light (info only) | warning | `#FBBF24` | oklch(83.7% 0.164 84.4) | tailwind-v3 amber-400 #FBBF24 | 0.000 | tesseract ai-card-1 | 0.300 |
| semantic light (info only) | warning-solid | `#B45309` | oklch(55.5% 0.146 49.0) | tailwind-v3 amber-700 #B45309 | 0.000 | tesseract ai-card-2 | 0.241 |
| semantic light (info only) | warning-soft-foreground | `#92400E` | oklch(47.3% 0.125 46.2) | tailwind-v3 amber-800 #92400E | 0.000 | tesseract ai-card-2 | 0.241 |
| semantic light (info only) | destructive | `#C8102E` | oklch(53.0% 0.207 22.3) | tailwind-v3 rose-700 #BE123C | 0.027 | tesseract ai-card-2 | 0.240 |
| semantic light (info only) | destructive-soft-foreground | `#C8102E` | oklch(53.0% 0.207 22.3) | tailwind-v3 rose-700 #BE123C | 0.027 | tesseract ai-card-2 | 0.240 |
| semantic light (info only) | info | `#3C3BB5` | oklch(43.7% 0.187 275.7) | tailwind-v3 indigo-700 #4338CA | 0.035 | tesseract ai-card-3 | 0.000 |
| semantic light (info only) | info-solid | `#6C6BDE` | oklch(58.7% 0.171 280.2) | radix iris-dark-10 #6E6ADE | 0.003 | tesseract ai-card-2 | 0.066 |
| semantic light (info only) | info-soft-foreground | `#3C3BB5` | oklch(43.7% 0.187 275.7) | tailwind-v3 indigo-700 #4338CA | 0.035 | tesseract ai-card-3 | 0.000 |
| ai dark | ai-fg | `#EEB7E8` | oklch(84.4% 0.090 330.0) | radix plum-6 #E9C2EC | 0.026 | tesseract ai-card-1 | 0.114 |
| ai dark | ai-solid | `#EE89CF` | oklch(75.9% 0.149 339.6) | radix pink-8 #DD93C2 | 0.043 | tesseract ai-card-1 | 0.053 |
| ai dark | ai-fill | `#85398C` | oklch(48.0% 0.150 324.2) | radix plum-11 #953EA3 | 0.048 | tesseract ai-violet | 0.080 |
| ai dark | ai-bg-subtle | `#371E37` | oklch(27.9% 0.056 327.0) | radix violet-dark-3 #291F43 | 0.036 | tesseract ai-indigo | 0.173 |
| ai dark | ai-border | `#663A67` | oklch(42.0% 0.090 326.2) | radix violet-dark-6 #473876 | 0.065 | tesseract ai-violet | 0.113 |
| ai dark | gradient stop 1 | `#F78DBD` | oklch(77.0% 0.139 352.3) | radix pink-8 #DD93C2 | 0.044 | tesseract ai-card-1 | 0.086 |
| ai dark | gradient stop 2 | `#EE89CF` | oklch(75.9% 0.149 339.6) | radix pink-8 #DD93C2 | 0.043 | tesseract ai-card-1 | 0.053 |
| ai dark | gradient stop 3 | `#BA9DD7` | oklch(74.2% 0.088 307.1) | radix plum-8 #CF91D8 | 0.042 | tesseract ai-card-1 | 0.085 |
| ai dark | gradient-text stop 1 | `#FEB0D1` | oklch(84.1% 0.099 352.4) | tailwind-v3 pink-300 #F9A8D4 | 0.024 | tesseract ai-card-1 | 0.125 |
| ai dark | gradient-text stop 2 | `#EEAFE4` | oklch(82.9% 0.100 332.1) | untitled-ui pink-300 #FAA7E0 | 0.025 | tesseract ai-card-1 | 0.098 |
| ai dark | gradient-text stop 3 | `#CEBAF5` | oklch(82.6% 0.084 300.1) | material-3 dark-primary #D0BCFF | 0.014 | tesseract ai-card-1 | 0.113 |
| semantic dark (info only) | success | `#067553` | oklch(49.9% 0.104 164.3) | tailwind-v3 emerald-700 #047857 | 0.010 | tesseract ai-card-3 | 0.253 |
| semantic dark (info only) | success-solid | `#60D8A7` | oklch(80.0% 0.130 163.9) | untitled-ui success-300 #75E0A7 | 0.030 | tesseract ai-card-1 | 0.292 |
| semantic dark (info only) | success-soft-foreground | `#89E4BB` | oklch(85.0% 0.106 163.7) | tailwind-v3 emerald-300 #6EE7B7 | 0.025 | tesseract ai-card-1 | 0.281 |
| semantic dark (info only) | warning | `#FCA942` | oklch(79.9% 0.150 68.0) | vercel-geist warning #F5A623 | 0.022 | tesseract ai-card-1 | 0.256 |
| semantic dark (info only) | warning-solid | `#F3AA36` | oklch(79.0% 0.150 74.0) | vercel-geist warning #F5A623 | 0.011 | tesseract ai-card-1 | 0.265 |
| semantic dark (info only) | warning-soft-foreground | `#F7C56D` | oklch(85.0% 0.120 80.1) | shadcn v3-chart-4 #E8C468 | 0.024 | tesseract ai-card-1 | 0.263 |
| semantic dark (info only) | destructive | `#AF283D` | oklch(50.0% 0.170 17.8) | tailwind-v3 rose-700 #BE123C | 0.031 | tesseract ai-card-2 | 0.211 |
| semantic dark (info only) | destructive-soft-foreground | `#FCABAF` | oklch(82.0% 0.096 16.1) | radix red-7 #F4A9AA | 0.015 | tesseract ai-card-1 | 0.148 |
| semantic dark (info only) | info | `#5255B6` | oklch(49.9% 0.150 278.1) | radix iris-dark-8 #5958B1 | 0.016 | tesseract ai-violet | 0.068 |
| semantic dark (info only) | info-solid | `#99A3F6` | oklch(74.0% 0.120 277.8) | radix iris-8 #9B9EF0 | 0.014 | tesseract ai-card-1 | 0.115 |
| semantic dark (info only) | info-soft-foreground | `#BBC3F8` | oklch(82.9% 0.075 277.9) | untitled-ui blue-dark-200 #B2CCFF | 0.024 | tesseract ai-card-1 | 0.140 |


---

# Raya v3 (light mode carried into v4; dark neutrals superseded by v4)

Status: v3, 7 Dec 2026. Built by `build-v3.mjs` (board `directions-v3.html`, screenshot `shots/jamun-v3.png`, light and dark side by side). Drop-in CSS: `palette.css`; tokens changed since v2 carry a `/* v3 */` comment. Earlier versions: v2 below and in `directions-v2.html`, v1 in `palette-jamun.css`.

## What v3 changes

- **Neutrals.** The warm khadi neutrals are dropped (they read as a pinkish beige background). Light neutrals are the user's reference slate, verbatim: 0 `#FFFFFF`, 50 `#FAFAFB`, 100 `#F1F1F5`, 200 `#E2E2EA`, 300 `#D0D5DD`, 400 `#A2A2A8`, 500 `#717179`, 600 `#545460`, 700 `#454551`, 800 `#2C2C35`, 900 `#171725` (source: `tesseract-design-system/src/tesseract-tokens.css` lines 60 to 70 and the role list at 110 to 146).
- **Dark neutrals** are designed here as the cool counterpart: the hue of slate-900 (OKLCH 284), chroma 0.018 to 0.021 on surfaces, layered by lightness, never warm, with off-white text.
- **Unchanged:** Raya green primary, the AI gradient and AI tokens, the semantic ramps and their dark sets. Everything was re-checked against the new neutrals: **606 pairs, 0 fail** (WCAG 2.2 and APCA, both modes).
- **Adjusted because they failed or no longer fit:** dark `--primary-hover` goes deeper (`#166634`) so off-white text holds 4.5:1; the dark error dot moves to `#F77D84` (Lc 45 on the selected row); the dark green dot moves to `#84D799` so it stays apart from the error dot for deuteranopes; toasts become slate-900 in light and the dark raised surface in dark.
- **New neutral role tokens:** `--heading`, `--background-subtle`, `--foreground-tertiary`, `--foreground-placeholder`, `--disabled`, `--muted-line`, `--selected`, `--selected-foreground`, `--border-soft`.

Worst colour-blind pair of dots: light brand/warning deuteranopia 0.046, dark ai/warning tritanopia 0.044.

## Neutral roles

| Role | Token | Light | Dark |
|---|---|---|---|
| Page canvas | `--background` | `#FAFAFB` | `#10101A` |
| Page subtle (alt sections, tonal backgrounds) | `--background-subtle` | `#F1F1F5` | `#15151F` |
| Surface (cards) | `--card` | `#FFFFFF` | `#191924` |
| Popover, menus | `--popover` | `#FFFFFF` | `#20202B` |
| Raised | `--surface-raised` | `#FFFFFF` | `#20202B` |
| Sunken | `--surface-sunken` | `#F1F1F5` | `#0C0C15` |
| Surface hover | `--accent` | `#FAFAFB` | `#252631` |
| Surface active, selected row | `--selected` | `#F1F1F5` | `#2A2A36` |
| Tonal fill (chips, tags, icon tiles) | `--muted` | `#F1F1F5` | `#23232E` |
| Tonal fill stroke | `--muted-line` | `#E2E2EA` | `#2F2F3A` |
| Sidebar | `--sidebar` | `#FAFAFB` | `#0C0C15` |
| Sidebar current row | `--sidebar-accent` | `#F1F1F5` | `#252631` |
| Heading | `--heading` | `#171725` | `#EFF0F4` |
| Body | `--foreground` | `#454551` | `#DBDCE2` |
| Secondary | `--muted-foreground` | `#545460` | `#C8C8D0` |
| Tertiary, meta | `--foreground-tertiary` | `#717179` | `#B9BAC2` |
| Placeholder | `--foreground-placeholder` | `#717179` | `#B9BAC2` |
| Disabled text | `--foreground-subtle` | `#717179` | `#8C8D96` |
| Disabled fill | `--disabled` | `#E2E2EA` | `#2F2F3A` |
| Border soft | `--border-soft` | `#F1F1F5` | `#252631` |
| Border | `--border` | `#E2E2EA` | `#2F2F3A` |
| Border strong | `--border-strong` | `#D0D5DD` | `#40404B` |
| Input edge | `--input` | `#D0D5DD` | `#40404B` |
| Control edge (checkbox, radio, switch) | `--control-line` | `#717179` | `#A3A4AE` |
| Inverse surface | `--surface-inverse` | `#171725` | `#EFF0F4` |
| Toast | `--toast` | `#171725` | `#2A2A36` |
| Focus ring | `--ring` | `#097028` | `#7BCA93` |

Notes on the reference roles:
- **Placeholder slate-300 fails** (1.47:1 on white), so placeholder uses **slate-500** `#717179` (4.84:1 on white, 4.64:1 on slate-50).
- **Tertiary slate-500 fails on slate-100** (4.29:1). Meta text in slate-500 is allowed on white, slate-50 and hover; on tonal slate-100 fills (chips, selected rows, page-subtle) use slate-600 (`--muted-foreground`).
- **Disabled slate-200 is a fill.** Disabled text on it is slate-500 (3.75:1, advisory, WCAG exempts disabled); slate-400 on slate-200 is 1.97:1 and is not used for text.
- **Input edge slate-300 is 1.47:1** on white: inputs keep a label and a white fill on the slate-50 canvas as their other cue; checkbox, radio and switch edges use `--control-line` slate-500 (4.84:1).
- **Surface hover slate-50 on white is 1.04:1**, a deliberately quiet hover; selection uses slate-100 plus the heading colour, never hover alone.

## Key values

| | Light | Dark |
|---|---|---|
| Canvas / surface / raised | `#FAFAFB` / `#FFFFFF` / `#FFFFFF` | `#10101A` / `#191924` / `#20202B` |
| Heading / body / secondary / tertiary | `#171725` / `#454551` / `#545460` / `#717179` | `#EFF0F4` / `#DBDCE2` / `#C8C8D0` / `#B9BAC2` |
| Border soft / default / strong | `#F1F1F5` / `#E2E2EA` / `#D0D5DD` | `#252631` / `#2F2F3A` / `#40404B` |
| Primary (green) | `#097028` | `#0D762F` |
| AI fg / solid | `#823182` / `#A62D98` | `#EEB7E8` / `#EE89CF` |
| AI gradient | `linear-gradient(118deg in oklch, #C0407C 0%, #A62D98 46%, #562972 100%)` | `linear-gradient(118deg in oklch, #F78DBD 0%, #EE89CF 46%, #BA9DD7 100%)` |

Tokens changed since v2 (55): `--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--surface-raised`, `--surface-sunken`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--secondary`, `--secondary-foreground`, `--border`, `--border-strong`, `--input`, `--control-line`, `--foreground-subtle`, `--sidebar`, `--sidebar-foreground`, `--sidebar-accent`, `--sidebar-accent-foreground`, `--sidebar-border`, `--surface-inverse`, `--surface-inverse-foreground`, `--overlay`, `--success-foreground`, `--warning-foreground`, `--info-foreground`, `--destructive-foreground`, `--destructive-solid`, `--destructive-ring`, `--primary-foreground`, `--primary-hover`, `--sidebar-primary-foreground`, `--brand-solid`, `--ai-on-fill`, `--state-ready`, `--state-paused`, `--state-failed`, `--background-subtle`, `--heading`, `--foreground-tertiary`, `--foreground-placeholder`, `--disabled`, `--muted-line`, `--selected`, `--selected-foreground`, `--border-soft`, `--destructive-border`, `--toast`, `--toast-foreground`, `--toast-border`, `--toast-info-icon`.

## v3 tables (generated)

### Semantic tokens, Raya v3 (light / dark; v3 marks a change from v2)

| Token | Light | Dark | |
|---|---|---|---|
| `--background` | `#FAFAFB` | `#10101A` | v3 |
| `--foreground` | `#454551` | `#DBDCE2` | v3 |
| `--card` | `#FFFFFF` | `#191924` | v3 |
| `--card-foreground` | `#454551` | `#DBDCE2` | v3 |
| `--popover` | `#FFFFFF` | `#20202B` | v3 |
| `--popover-foreground` | `#454551` | `#DBDCE2` | v3 |
| `--surface-raised` | `#FFFFFF` | `#20202B` | v3 |
| `--surface-sunken` | `#F1F1F5` | `#0C0C15` | v3 |
| `--muted` | `#F1F1F5` | `#23232E` | v3 |
| `--muted-foreground` | `#545460` | `#C8C8D0` | v3 |
| `--accent` | `#FAFAFB` | `#252631` | v3 |
| `--accent-foreground` | `#171725` | `#EFF0F4` | v3 |
| `--secondary` | `#F1F1F5` | `#23232E` | v3 |
| `--secondary-foreground` | `#454551` | `#DBDCE2` | v3 |
| `--border` | `#E2E2EA` | `#2F2F3A` | v3 |
| `--border-strong` | `#D0D5DD` | `#40404B` | v3 |
| `--input` | `#D0D5DD` | `#40404B` | v3 |
| `--control-line` | `#717179` | `#A3A4AE` | v3 |
| `--foreground-subtle` | `#717179` | `#8C8D96` | v3 |
| `--sidebar` | `#FAFAFB` | `#0C0C15` | v3 |
| `--sidebar-foreground` | `#454551` | `#DBDCE2` | v3 |
| `--sidebar-accent` | `#F1F1F5` | `#252631` | v3 |
| `--sidebar-accent-foreground` | `#171725` | `#EFF0F4` | v3 |
| `--sidebar-border` | `#E2E2EA` | `#252631` | v3 |
| `--surface-inverse` | `#171725` | `#EFF0F4` | v3 |
| `--surface-inverse-foreground` | `#FAFAFB` | `#10101A` | v3 |
| `--overlay` | `rgb(23 23 37 / 0.4)` | `rgb(8 8 16 / 0.62)` | v3 |
| `--success` | `#047857` | `#067553` |  |
| `--success-foreground` | `#FFFFFF` | `#EFF0F4` | v3 |
| `--success-hover` | `#065F46` | `#006748` |  |
| `--success-solid` | `#059669` | `#60D8A7` |  |
| `--success-soft` | `#ECFDF5` | `#0E2E21` |  |
| `--success-soft-foreground` | `#047857` | `#89E4BB` |  |
| `--success-line` | `#A7F3D0` | `#18573F` |  |
| `--success-ring` | `#059669` | `#60D8A7` |  |
| `--warning` | `#FBBF24` | `#FCA942` |  |
| `--warning-foreground` | `#171725` | `#0C0C15` | v3 |
| `--warning-hover` | `#FCD34D` | `#FFC07A` |  |
| `--warning-solid` | `#B45309` | `#F3AA36` |  |
| `--warning-soft` | `#FFFBEB` | `#35220C` |  |
| `--warning-soft-foreground` | `#92400E` | `#F7C56D` |  |
| `--warning-line` | `#FDE68A` | `#664111` |  |
| `--warning-ring` | `#D97706` | `#F3AA36` |  |
| `--info` | `#3C3BB5` | `#5255B6` |  |
| `--info-foreground` | `#FFFFFF` | `#EFF0F4` | v3 |
| `--info-hover` | `#2E2D96` | `#4648A7` |  |
| `--info-solid` | `#6C6BDE` | `#99A3F6` |  |
| `--info-soft` | `#EEEEFF` | `#202344` |  |
| `--info-soft-foreground` | `#3C3BB5` | `#BBC3F8` |  |
| `--info-line` | `#B5B4F2` | `#3F437F` |  |
| `--info-ring` | `#4B4AD5` | `#99A3F6` |  |
| `--destructive` | `#C8102E` | `#AF283D` |  |
| `--destructive-foreground` | `#FFFFFF` | `#EFF0F4` | v3 |
| `--destructive-hover` | `#9F1239` | `#9F1430` |  |
| `--destructive-solid` | `#E11D48` | `#F77D84` | v3 |
| `--destructive-soft` | `#FFF1F2` | `#3F191C` |  |
| `--destructive-soft-foreground` | `#C8102E` | `#FCABAF` |  |
| `--destructive-line` | `#FECDD3` | `#773035` |  |
| `--destructive-ring` | `#E11D48` | `#F77D84` | v3 |
| `--primary` | `#097028` | `#0D762F` |  |
| `--primary-foreground` | `#FFFFFF` | `#EFF0F4` | v3 |
| `--primary-hover` | `#075B22` | `#166634` | v3 |
| `--ring` | `#097028` | `#7BCA93` |  |
| `--sidebar-primary` | `#097028` | `#0D762F` |  |
| `--sidebar-primary-foreground` | `#FFFFFF` | `#EFF0F4` | v3 |
| `--sidebar-ring` | `#097028` | `#7BCA93` |  |
| `--brand` | `#04B049` | `#7BCA93` |  |
| `--brand-solid` | `#098630` | `#84D799` | v3 |
| `--brand-fg` | `#097028` | `#95E3A8` |  |
| `--brand-soft` | `#E7FCED` | `#142C1A` |  |
| `--brand-line` | `#A3F1B0` | `#2C4F31` |  |
| `--ai-fg` | `#823182` | `#EEB7E8` |  |
| `--ai-solid` | `#A62D98` | `#EE89CF` |  |
| `--ai-fill` | `#992594` | `#85398C` |  |
| `--ai-on-fill` | `#FFFFFF` | `#EFF0F4` | v3 |
| `--ai-bg-subtle` | `#FDEFFD` | `#371E37` |  |
| `--ai-bg-subtle-hover` | `#FAE5FA` | `#432542` |  |
| `--ai-border` | `#EDC5ED` | `#663A67` |  |
| `--ai-ring` | `#A62D98` | `#EE89CF` |  |
| `--ai-gradient` | `linear-gradient(118deg in oklch, #C0407C 0%, #A62D98 46%, #562972 100%)` | `linear-gradient(118deg in oklch, #F78DBD 0%, #EE89CF 46%, #BA9DD7 100%)` |  |
| `--state-ready` | `#098630` | `#84D799` | v3 |
| `--state-working` | `#A62D98` | `#EE89CF` |  |
| `--state-needs-you` | `#B45309` | `#F3AA36` |  |
| `--state-done` | `#059669` | `#60D8A7` |  |
| `--state-paused` | `#717179` | `#A3A4AE` | v3 |
| `--state-failed` | `#E11D48` | `#F77D84` | v3 |
| `--chart-1` | `#097028` | `#7BCA93` |  |
| `--chart-2` | `#356288` | `#9FB9DE` |  |
| `--chart-3` | `#947100` | `#F1CB8C` |  |
| `--chart-4` | `#2C686D` | `#A7CECF` |  |
| `--chart-5` | `#724639` | `#D9A7A0` |  |
| `--chart-6` | `#775997` | `#AA8ED1` |  |
| `--chart-7` | `#889453` | `#CBD596` |  |
| `--chart-8` | `#5487A7` | `#87B9D7` |  |
| `--background-subtle` | `#F1F1F5` | `#15151F` | v3 |
| `--heading` | `#171725` | `#EFF0F4` | v3 |
| `--foreground-tertiary` | `#717179` | `#B9BAC2` | v3 |
| `--foreground-placeholder` | `#717179` | `#B9BAC2` | v3 |
| `--disabled` | `#E2E2EA` | `#2F2F3A` | v3 |
| `--muted-line` | `#E2E2EA` | `#2F2F3A` | v3 |
| `--selected` | `#F1F1F5` | `#2A2A36` | v3 |
| `--selected-foreground` | `#171725` | `#EFF0F4` | v3 |
| `--border-soft` | `#F1F1F5` | `#252631` | v3 |
| `--success-border` | `#10B981` | `#60D8A7` |  |
| `--warning-border` | `#F59E0B` | `#F3AA36` |  |
| `--destructive-border` | `#E11D48` | `#F77D84` | v3 |
| `--info-border` | `#4B4AD5` | `#99A3F6` |  |
| `--toast` | `#171725` | `#2A2A36` | v3 |
| `--toast-foreground` | `#FAFAFB` | `#EFF0F4` | v3 |
| `--toast-border` | `#171725` | `#40404B` | v3 |
| `--toast-success-icon` | `#34D399` | `#60D8A7` |  |
| `--toast-warning-icon` | `#FBBF24` | `#F3AA36` |  |
| `--toast-destructive-icon` | `#FDA4AF` | `#FCABAF` |  |
| `--toast-info-icon` | `#FAFAFB` | `#EFF0F4` | v3 |
| `--ai-fill-hover` | `#792F80` | `#76317D` |  |
| `--ai-gradient-fill` | `linear-gradient(118deg in oklch, #FFF0F6 0%, #FCEDFD 46%, #F4F0FF 100%)` | `linear-gradient(118deg in oklch, #3D1F2D 0%, #381E36 46%, #2C213E 100%)` |  |
| `--ai-gradient-text` | `linear-gradient(100deg in oklch, #952F74 0%, #7B3182 46%, #491E74 100%)` | `linear-gradient(100deg in oklch, #FEB0D1 0%, #EEAFE4 46%, #CEBAF5 100%)` |  |

### Dark-mode semantic sets (tuned, not inverted)

| Hue | subtle | subtle-hover | border | fill | fill-hover | solid | fg |
|---|---|---|---|---|---|---|---|
| success | `#0E2E21` | `#0F3728` | `#18573F` | `#067553` | `#006748` | `#60D8A7` | `#89E4BB` |
| warning | `#35220C` | `#41290D` | `#664111` | `#FCA942` | `#FFC07A` | `#F3AA36` | `#F7C56D` |
| error | `#3F191C` | `#4D1E21` | `#773035` | `#AF283D` | `#9F1430` | `#F77D84` | `#FCABAF` |
| info | `#202344` | `#272A52` | `#3F437F` | `#5255B6` | `#4648A7` | `#99A3F6` | `#BBC3F8` |

### Neutral scale

| Step | Light (verbatim) | | Dark role | Hex | OKLCH |
|---|---|---|---|---|---|
| 0 | `#FFFFFF` | oklch(100.0% 0.000 0.0) | d-sunken | `#0C0C15` | oklch(15.9% 0.019 284.0) |
| 50 | `#FAFAFB` | oklch(98.5% 0.001 286.4) | d-page | `#10101A` | oklch(17.8% 0.021 284.1) |
| 100 | `#F1F1F5` | oklch(95.9% 0.005 286.3) | d-page-subtle | `#15151F` | oklch(20.1% 0.020 284.5) |
| 200 | `#E2E2EA` | oklch(91.5% 0.011 286.2) | d-surface | `#191924` | oklch(21.9% 0.021 284.5) |
| 300 | `#D0D5DD` | oklch(87.2% 0.012 259.8) | d-hover | `#252631` | oklch(27.2% 0.020 280.9) |
| 400 | `#A2A2A8` | oklch(71.4% 0.009 286.2) | d-raised | `#20202B` | oklch(24.9% 0.021 284.8) |
| 500 | `#717179` | oklch(55.1% 0.012 286.0) | d-tonal | `#23232E` | oklch(26.1% 0.020 284.9) |
| 600 | `#545460` | oklch(45.0% 0.019 285.6) | d-border-soft | `#252631` | oklch(27.2% 0.020 280.9) |
| 700 | `#454551` | oklch(39.5% 0.020 285.4) | d-active | `#2A2A36` | oklch(29.0% 0.022 285.0) |
| 800 | `#2C2C35` | oklch(29.7% 0.016 285.4) | d-border | `#2F2F3A` | oklch(31.0% 0.020 285.2) |
| 900 | `#171725` | oklch(21.2% 0.027 283.8) | d-border-strong | `#40404B` | oklch(37.6% 0.019 285.5) |
| | | | d-disabled-text | `#8C8D96` | oklch(64.5% 0.013 280.9) |
| | | | d-control | `#A3A4AE` | oklch(72.1% 0.014 281.5) |
| | | | d-tertiary | `#B9BAC2` | oklch(79.1% 0.011 280.4) |
| | | | d-secondary | `#C8C8D0` | oklch(83.5% 0.011 286.2) |
| | | | d-body | `#DBDCE2` | oklch(89.5% 0.008 278.6) |
| | | | d-heading | `#EFF0F4` | oklch(95.6% 0.005 275.0) |

### Contrast, v3 tokens (WCAG 2.x and APCA Lc)

Targets: body 4.5:1 and Lc 75; labels and hue text 4.5:1 and Lc 60; non-text 3:1 and Lc 45. Every gradient stop is checked as if it were a solid.

| Mode | Foreground | On | Role | WCAG | APCA Lc | Pass |
|---|---|---|---|---|---|---|
| light | `foreground` #454551 | `background` #FAFAFB | body | 9.06 | 88.9 | yes |
| light | `foreground` #454551 | `background-subtle` #F1F1F5 | body | 8.39 | 83.7 | yes |
| light | `foreground` #454551 | `card` #FFFFFF | body | 9.45 | 91.9 | yes |
| light | `foreground` #454551 | `popover` #FFFFFF | body | 9.45 | 91.9 | yes |
| light | `foreground` #454551 | `muted` #F1F1F5 | body | 8.39 | 83.7 | yes |
| light | `foreground` #454551 | `accent` #FAFAFB | body | 9.06 | 88.9 | yes |
| light | `foreground` #454551 | `selected` #F1F1F5 | body | 8.39 | 83.7 | yes |
| light | `foreground` #454551 | `sidebar` #FAFAFB | body | 9.06 | 88.9 | yes |
| light | `foreground` #454551 | `sidebar-accent` #F1F1F5 | body | 8.39 | 83.7 | yes |
| light | `heading` #171725 | `background` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `heading` #171725 | `background-subtle` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `heading` #171725 | `card` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `heading` #171725 | `popover` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `heading` #171725 | `muted` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `heading` #171725 | `accent` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `heading` #171725 | `selected` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `heading` #171725 | `sidebar` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `heading` #171725 | `sidebar-accent` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `muted-foreground` #545460 | `background` #FAFAFB | label | 7.15 | 83.0 | yes |
| light | `muted-foreground` #545460 | `background-subtle` #F1F1F5 | label | 6.62 | 77.8 | yes |
| light | `muted-foreground` #545460 | `card` #FFFFFF | label | 7.46 | 86.0 | yes |
| light | `muted-foreground` #545460 | `popover` #FFFFFF | label | 7.46 | 86.0 | yes |
| light | `muted-foreground` #545460 | `muted` #F1F1F5 | label | 6.62 | 77.8 | yes |
| light | `muted-foreground` #545460 | `accent` #FAFAFB | label | 7.15 | 83.0 | yes |
| light | `muted-foreground` #545460 | `selected` #F1F1F5 | label | 6.62 | 77.8 | yes |
| light | `muted-foreground` #545460 | `sidebar` #FAFAFB | label | 7.15 | 83.0 | yes |
| light | `muted-foreground` #545460 | `sidebar-accent` #F1F1F5 | label | 6.62 | 77.8 | yes |
| light | `sidebar-foreground` #454551 | `background` #FAFAFB | label | 9.06 | 88.9 | yes |
| light | `sidebar-foreground` #454551 | `background-subtle` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `sidebar-foreground` #454551 | `card` #FFFFFF | label | 9.45 | 91.9 | yes |
| light | `sidebar-foreground` #454551 | `popover` #FFFFFF | label | 9.45 | 91.9 | yes |
| light | `sidebar-foreground` #454551 | `muted` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `sidebar-foreground` #454551 | `accent` #FAFAFB | label | 9.06 | 88.9 | yes |
| light | `sidebar-foreground` #454551 | `selected` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `sidebar-foreground` #454551 | `sidebar` #FAFAFB | label | 9.06 | 88.9 | yes |
| light | `sidebar-foreground` #454551 | `sidebar-accent` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `accent-foreground` #171725 | `background` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `accent-foreground` #171725 | `background-subtle` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `accent-foreground` #171725 | `card` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `accent-foreground` #171725 | `popover` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `accent-foreground` #171725 | `muted` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `accent-foreground` #171725 | `accent` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `accent-foreground` #171725 | `selected` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `accent-foreground` #171725 | `sidebar` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `accent-foreground` #171725 | `sidebar-accent` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `selected-foreground` #171725 | `background` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `selected-foreground` #171725 | `background-subtle` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `selected-foreground` #171725 | `card` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `selected-foreground` #171725 | `popover` #FFFFFF | body | 17.71 | 104.5 | yes |
| light | `selected-foreground` #171725 | `muted` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `selected-foreground` #171725 | `accent` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `selected-foreground` #171725 | `selected` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `selected-foreground` #171725 | `sidebar` #FAFAFB | body | 16.98 | 101.6 | yes |
| light | `selected-foreground` #171725 | `sidebar-accent` #F1F1F5 | body | 15.72 | 96.3 | yes |
| light | `foreground-tertiary` #717179 | `background` #FAFAFB | label | 4.64 | 70.6 | yes |
| light | `foreground-tertiary` #717179 | `card` #FFFFFF | label | 4.84 | 73.6 | yes |
| light | `foreground-tertiary` #717179 | `popover` #FFFFFF | label | 4.84 | 73.6 | yes |
| light | `foreground-tertiary` #717179 | `accent` #FAFAFB | label | 4.64 | 70.6 | yes |
| light | `foreground-tertiary` #717179 | `sidebar` #FAFAFB | label | 4.64 | 70.6 | yes |
| light | `foreground-placeholder` #717179 | `card (input)` #FFFFFF | label | 4.84 | 73.6 | yes |
| light | `foreground-placeholder` #717179 | `background` #FAFAFB | label | 4.64 | 70.6 | yes |
| light | `foreground-placeholder` #717179 | `popover` #FFFFFF | label | 4.84 | 73.6 | yes |
| light | `foreground-subtle` #717179 | `disabled` #E2E2EA | disabled | 3.76 | 56.8 | yes |
| light | `foreground-subtle` #717179 | `card` #FFFFFF | disabled | 4.84 | 73.6 | yes |
| light | `foreground-subtle` #717179 | `background` #FAFAFB | disabled | 4.64 | 70.6 | yes |
| light | `secondary-foreground` #454551 | `secondary` #F1F1F5 | label | 8.39 | 83.7 | yes |
| light | `primary-foreground` #FFFFFF | `primary` #097028 | label | 6.25 | 85.7 | yes |
| light | `primary-foreground` #FFFFFF | `primary-hover` #075B22 | label | 8.31 | 92.8 | yes |
| light | `sidebar-primary-foreground` #FFFFFF | `sidebar-primary` #097028 | label | 6.25 | 85.7 | yes |
| light | `surface-inverse-foreground` #FAFAFB | `surface-inverse` #171725 | label | 16.98 | 103.5 | yes |
| light | `brand-fg` #097028 | `background` #FAFAFB | label | 5.99 | 77.6 | yes |
| light | `brand-fg` #097028 | `background-subtle` #F1F1F5 | label | 5.55 | 72.4 | yes |
| light | `brand-fg` #097028 | `card` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `brand-fg` #097028 | `popover` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `brand-fg` #097028 | `muted` #F1F1F5 | label | 5.55 | 72.4 | yes |
| light | `brand-fg` #097028 | `accent` #FAFAFB | label | 5.99 | 77.6 | yes |
| light | `brand-fg` #097028 | `selected` #F1F1F5 | label | 5.55 | 72.4 | yes |
| light | `brand-fg` #097028 | `sidebar` #FAFAFB | label | 5.99 | 77.6 | yes |
| light | `brand-fg` #097028 | `sidebar-accent` #F1F1F5 | label | 5.55 | 72.4 | yes |
| light | `brand-fg` #097028 | `brand-soft` #E7FCED | label | 5.82 | 75.6 | yes |
| light | `control-line` #717179 | `background` #FAFAFB | ui | 4.64 | 70.6 | yes |
| light | `control-line` #717179 | `background-subtle` #F1F1F5 | ui | 4.29 | 65.4 | yes |
| light | `control-line` #717179 | `card` #FFFFFF | ui | 4.84 | 73.6 | yes |
| light | `control-line` #717179 | `popover` #FFFFFF | ui | 4.84 | 73.6 | yes |
| light | `control-line` #717179 | `muted` #F1F1F5 | ui | 4.29 | 65.4 | yes |
| light | `control-line` #717179 | `accent` #FAFAFB | ui | 4.64 | 70.6 | yes |
| light | `control-line` #717179 | `selected` #F1F1F5 | ui | 4.29 | 65.4 | yes |
| light | `control-line` #717179 | `sidebar` #FAFAFB | ui | 4.64 | 70.6 | yes |
| light | `control-line` #717179 | `sidebar-accent` #F1F1F5 | ui | 4.29 | 65.4 | yes |
| light | `brand-solid` #098630 | `background` #FAFAFB | ui | 4.51 | 69.1 | yes |
| light | `brand-solid` #098630 | `background-subtle` #F1F1F5 | ui | 4.18 | 63.9 | yes |
| light | `brand-solid` #098630 | `card` #FFFFFF | ui | 4.70 | 72.0 | yes |
| light | `brand-solid` #098630 | `popover` #FFFFFF | ui | 4.70 | 72.0 | yes |
| light | `brand-solid` #098630 | `muted` #F1F1F5 | ui | 4.18 | 63.9 | yes |
| light | `brand-solid` #098630 | `accent` #FAFAFB | ui | 4.51 | 69.1 | yes |
| light | `brand-solid` #098630 | `selected` #F1F1F5 | ui | 4.18 | 63.9 | yes |
| light | `brand-solid` #098630 | `sidebar` #FAFAFB | ui | 4.51 | 69.1 | yes |
| light | `brand-solid` #098630 | `sidebar-accent` #F1F1F5 | ui | 4.18 | 63.9 | yes |
| light | `success-soft-foreground` #047857 | `background` #FAFAFB | label | 5.26 | 73.9 | yes |
| light | `success-soft-foreground` #047857 | `background-subtle` #F1F1F5 | label | 4.87 | 68.7 | yes |
| light | `success-soft-foreground` #047857 | `card` #FFFFFF | label | 5.48 | 76.8 | yes |
| light | `success-soft-foreground` #047857 | `popover` #FFFFFF | label | 5.48 | 76.8 | yes |
| light | `success-soft-foreground` #047857 | `muted` #F1F1F5 | label | 4.87 | 68.7 | yes |
| light | `success-soft-foreground` #047857 | `accent` #FAFAFB | label | 5.26 | 73.9 | yes |
| light | `success-soft-foreground` #047857 | `selected` #F1F1F5 | label | 4.87 | 68.7 | yes |
| light | `success-soft-foreground` #047857 | `sidebar` #FAFAFB | label | 5.26 | 73.9 | yes |
| light | `success-soft-foreground` #047857 | `sidebar-accent` #F1F1F5 | label | 4.87 | 68.7 | yes |
| light | `success-soft-foreground` #047857 | `success-soft` #ECFDF5 | label | 5.21 | 73.2 | yes |
| light | `success-foreground` #FFFFFF | `success` #047857 | label | 5.48 | 82.2 | yes |
| light | `success-foreground` #FFFFFF | `success-hover` #065F46 | label | 7.68 | 91.0 | yes |
| light | `success-solid` #059669 | `background` #FAFAFB | ui | 3.61 | 61.7 | yes |
| light | `success-solid` #059669 | `background-subtle` #F1F1F5 | ui | 3.34 | 56.5 | yes |
| light | `success-solid` #059669 | `card` #FFFFFF | ui | 3.77 | 64.6 | yes |
| light | `success-solid` #059669 | `popover` #FFFFFF | ui | 3.77 | 64.6 | yes |
| light | `success-solid` #059669 | `muted` #F1F1F5 | ui | 3.34 | 56.5 | yes |
| light | `success-solid` #059669 | `accent` #FAFAFB | ui | 3.61 | 61.7 | yes |
| light | `success-solid` #059669 | `selected` #F1F1F5 | ui | 3.34 | 56.5 | yes |
| light | `success-solid` #059669 | `sidebar` #FAFAFB | ui | 3.61 | 61.7 | yes |
| light | `success-solid` #059669 | `sidebar-accent` #F1F1F5 | ui | 3.34 | 56.5 | yes |
| light | `success-solid` #059669 | `success-soft` #ECFDF5 | ui | 3.58 | 61.0 | yes |
| light | `warning-soft-foreground` #92400E | `background` #FAFAFB | label | 6.80 | 81.0 | yes |
| light | `warning-soft-foreground` #92400E | `background-subtle` #F1F1F5 | label | 6.29 | 75.8 | yes |
| light | `warning-soft-foreground` #92400E | `card` #FFFFFF | label | 7.09 | 83.9 | yes |
| light | `warning-soft-foreground` #92400E | `popover` #FFFFFF | label | 7.09 | 83.9 | yes |
| light | `warning-soft-foreground` #92400E | `muted` #F1F1F5 | label | 6.29 | 75.8 | yes |
| light | `warning-soft-foreground` #92400E | `accent` #FAFAFB | label | 6.80 | 81.0 | yes |
| light | `warning-soft-foreground` #92400E | `selected` #F1F1F5 | label | 6.29 | 75.8 | yes |
| light | `warning-soft-foreground` #92400E | `sidebar` #FAFAFB | label | 6.80 | 81.0 | yes |
| light | `warning-soft-foreground` #92400E | `sidebar-accent` #F1F1F5 | label | 6.29 | 75.8 | yes |
| light | `warning-soft-foreground` #92400E | `warning-soft` #FFFBEB | label | 6.84 | 81.4 | yes |
| light | `warning-foreground` #171725 | `warning` #FBBF24 | label | 10.61 | 73.1 | yes |
| light | `warning-foreground` #171725 | `warning-hover` #FCD34D | label | 12.28 | 81.2 | yes |
| light | `warning-solid` #B45309 | `background` #FAFAFB | ui | 4.81 | 71.1 | yes |
| light | `warning-solid` #B45309 | `background-subtle` #F1F1F5 | ui | 4.46 | 65.9 | yes |
| light | `warning-solid` #B45309 | `card` #FFFFFF | ui | 5.02 | 74.0 | yes |
| light | `warning-solid` #B45309 | `popover` #FFFFFF | ui | 5.02 | 74.0 | yes |
| light | `warning-solid` #B45309 | `muted` #F1F1F5 | ui | 4.46 | 65.9 | yes |
| light | `warning-solid` #B45309 | `accent` #FAFAFB | ui | 4.81 | 71.1 | yes |
| light | `warning-solid` #B45309 | `selected` #F1F1F5 | ui | 4.46 | 65.9 | yes |
| light | `warning-solid` #B45309 | `sidebar` #FAFAFB | ui | 4.81 | 71.1 | yes |
| light | `warning-solid` #B45309 | `sidebar-accent` #F1F1F5 | ui | 4.46 | 65.9 | yes |
| light | `warning-solid` #B45309 | `warning-soft` #FFFBEB | ui | 4.84 | 71.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `background` #FAFAFB | label | 8.10 | 85.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `background-subtle` #F1F1F5 | label | 7.50 | 80.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `card` #FFFFFF | label | 8.45 | 88.4 | yes |
| light | `info-soft-foreground` #3C3BB5 | `popover` #FFFFFF | label | 8.45 | 88.4 | yes |
| light | `info-soft-foreground` #3C3BB5 | `muted` #F1F1F5 | label | 7.50 | 80.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `accent` #FAFAFB | label | 8.10 | 85.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `selected` #F1F1F5 | label | 7.50 | 80.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `sidebar` #FAFAFB | label | 8.10 | 85.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `sidebar-accent` #F1F1F5 | label | 7.50 | 80.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `info-soft` #EEEEFF | label | 7.37 | 79.1 | yes |
| light | `info-foreground` #FFFFFF | `info` #3C3BB5 | label | 8.45 | 93.1 | yes |
| light | `info-foreground` #FFFFFF | `info-hover` #2E2D96 | label | 10.87 | 98.4 | yes |
| light | `info-solid` #6C6BDE | `background` #FAFAFB | ui | 4.20 | 67.1 | yes |
| light | `info-solid` #6C6BDE | `background-subtle` #F1F1F5 | ui | 3.89 | 61.9 | yes |
| light | `info-solid` #6C6BDE | `card` #FFFFFF | ui | 4.38 | 70.1 | yes |
| light | `info-solid` #6C6BDE | `popover` #FFFFFF | ui | 4.38 | 70.1 | yes |
| light | `info-solid` #6C6BDE | `muted` #F1F1F5 | ui | 3.89 | 61.9 | yes |
| light | `info-solid` #6C6BDE | `accent` #FAFAFB | ui | 4.20 | 67.1 | yes |
| light | `info-solid` #6C6BDE | `selected` #F1F1F5 | ui | 3.89 | 61.9 | yes |
| light | `info-solid` #6C6BDE | `sidebar` #FAFAFB | ui | 4.20 | 67.1 | yes |
| light | `info-solid` #6C6BDE | `sidebar-accent` #F1F1F5 | ui | 3.89 | 61.9 | yes |
| light | `info-solid` #6C6BDE | `info-soft` #EEEEFF | ui | 3.82 | 60.7 | yes |
| light | `destructive-soft-foreground` #C8102E | `background` #FAFAFB | label | 5.64 | 74.2 | yes |
| light | `destructive-soft-foreground` #C8102E | `background-subtle` #F1F1F5 | label | 5.22 | 69.0 | yes |
| light | `destructive-soft-foreground` #C8102E | `card` #FFFFFF | label | 5.88 | 77.1 | yes |
| light | `destructive-soft-foreground` #C8102E | `popover` #FFFFFF | label | 5.88 | 77.1 | yes |
| light | `destructive-soft-foreground` #C8102E | `muted` #F1F1F5 | label | 5.22 | 69.0 | yes |
| light | `destructive-soft-foreground` #C8102E | `accent` #FAFAFB | label | 5.64 | 74.2 | yes |
| light | `destructive-soft-foreground` #C8102E | `selected` #F1F1F5 | label | 5.22 | 69.0 | yes |
| light | `destructive-soft-foreground` #C8102E | `sidebar` #FAFAFB | label | 5.64 | 74.2 | yes |
| light | `destructive-soft-foreground` #C8102E | `sidebar-accent` #F1F1F5 | label | 5.22 | 69.0 | yes |
| light | `destructive-soft-foreground` #C8102E | `destructive-soft` #FFF1F2 | label | 5.36 | 70.6 | yes |
| light | `destructive-foreground` #FFFFFF | `destructive` #C8102E | label | 5.88 | 82.4 | yes |
| light | `destructive-foreground` #FFFFFF | `destructive-hover` #9F1239 | label | 8.02 | 90.7 | yes |
| light | `destructive-solid` #E11D48 | `background` #FAFAFB | ui | 4.50 | 67.6 | yes |
| light | `destructive-solid` #E11D48 | `background-subtle` #F1F1F5 | ui | 4.17 | 62.3 | yes |
| light | `destructive-solid` #E11D48 | `card` #FFFFFF | ui | 4.70 | 70.5 | yes |
| light | `destructive-solid` #E11D48 | `popover` #FFFFFF | ui | 4.70 | 70.5 | yes |
| light | `destructive-solid` #E11D48 | `muted` #F1F1F5 | ui | 4.17 | 62.3 | yes |
| light | `destructive-solid` #E11D48 | `accent` #FAFAFB | ui | 4.50 | 67.6 | yes |
| light | `destructive-solid` #E11D48 | `selected` #F1F1F5 | ui | 4.17 | 62.3 | yes |
| light | `destructive-solid` #E11D48 | `sidebar` #FAFAFB | ui | 4.50 | 67.6 | yes |
| light | `destructive-solid` #E11D48 | `sidebar-accent` #F1F1F5 | ui | 4.17 | 62.3 | yes |
| light | `destructive-solid` #E11D48 | `destructive-soft` #FFF1F2 | ui | 4.28 | 64.0 | yes |
| light | `toast-foreground` #FAFAFB | `toast` #171725 | label | 16.98 | 103.5 | yes |
| light | `toast-success-icon` #34D399 | `toast` #171725 | ui | 9.21 | 65.0 | yes |
| light | `toast-warning-icon` #FBBF24 | `toast` #171725 | ui | 10.61 | 72.5 | yes |
| light | `toast-destructive-icon` #FDA4AF | `toast` #171725 | ui | 9.37 | 65.6 | yes |
| light | `toast-info-icon` #FAFAFB | `toast` #171725 | ui | 16.98 | 103.5 | yes |
| light | `ai-fg` #823182 | `background` #FAFAFB | label | 7.43 | 83.3 | yes |
| light | `ai-fg` #823182 | `background-subtle` #F1F1F5 | label | 6.88 | 78.1 | yes |
| light | `ai-fg` #823182 | `card` #FFFFFF | label | 7.75 | 86.2 | yes |
| light | `ai-fg` #823182 | `popover` #FFFFFF | label | 7.75 | 86.2 | yes |
| light | `ai-fg` #823182 | `muted` #F1F1F5 | label | 6.88 | 78.1 | yes |
| light | `ai-fg` #823182 | `accent` #FAFAFB | label | 7.43 | 83.3 | yes |
| light | `ai-fg` #823182 | `selected` #F1F1F5 | label | 6.88 | 78.1 | yes |
| light | `ai-fg` #823182 | `sidebar` #FAFAFB | label | 7.43 | 83.3 | yes |
| light | `ai-fg` #823182 | `sidebar-accent` #F1F1F5 | label | 6.88 | 78.1 | yes |
| light | `ai-fg` #823182 | `ai-bg-subtle` #FDEFFD | label | 6.99 | 79.1 | yes |
| light | `ai-fg` #823182 | `ai-bg-subtle-hover` #FAE5FA | label | 6.51 | 74.5 | yes |
| light | `ai-fg` #823182 | `ai-gradient-fill stop 1` #FFF0F6 | label | 7.03 | 79.5 | yes |
| light | `ai-fg` #823182 | `ai-gradient-fill stop 2` #FCEDFD | label | 6.89 | 78.2 | yes |
| light | `ai-fg` #823182 | `ai-gradient-fill stop 3` #F4F0FF | label | 6.92 | 78.5 | yes |
| light | `ai-on-fill` #FFFFFF | `ai-fill` #992594 | label | 6.89 | 87.7 | yes |
| light | `ai-on-fill` #FFFFFF | `ai-fill-hover` #792F80 | label | 8.30 | 92.7 | yes |
| light | `ai-solid` #A62D98 | `background` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-solid` #A62D98 | `background-subtle` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-solid` #A62D98 | `card` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-solid` #A62D98 | `popover` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-solid` #A62D98 | `muted` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-solid` #A62D98 | `accent` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-solid` #A62D98 | `selected` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-solid` #A62D98 | `sidebar` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-solid` #A62D98 | `sidebar-accent` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-solid` #A62D98 | `ai-bg-subtle` #FDEFFD | ui | 5.49 | 72.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `background` #FAFAFB | ui | 4.72 | 70.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `background-subtle` #F1F1F5 | ui | 4.37 | 65.0 | yes |
| light | `ai-gradient stop 1` #C0407C | `card` #FFFFFF | ui | 4.92 | 73.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `popover` #FFFFFF | ui | 4.92 | 73.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `muted` #F1F1F5 | ui | 4.37 | 65.0 | yes |
| light | `ai-gradient stop 1` #C0407C | `accent` #FAFAFB | ui | 4.72 | 70.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `selected` #F1F1F5 | ui | 4.37 | 65.0 | yes |
| light | `ai-gradient stop 1` #C0407C | `sidebar` #FAFAFB | ui | 4.72 | 70.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `sidebar-accent` #F1F1F5 | ui | 4.37 | 65.0 | yes |
| light | `ai-gradient stop 2` #A62D98 | `background` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `background-subtle` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-gradient stop 2` #A62D98 | `card` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `popover` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `muted` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-gradient stop 2` #A62D98 | `accent` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `selected` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-gradient stop 2` #A62D98 | `sidebar` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `sidebar-accent` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-gradient stop 3` #562972 | `background` #FAFAFB | ui | 10.29 | 91.5 | yes |
| light | `ai-gradient stop 3` #562972 | `background-subtle` #F1F1F5 | ui | 9.53 | 86.3 | yes |
| light | `ai-gradient stop 3` #562972 | `card` #FFFFFF | ui | 10.74 | 94.4 | yes |
| light | `ai-gradient stop 3` #562972 | `popover` #FFFFFF | ui | 10.74 | 94.4 | yes |
| light | `ai-gradient stop 3` #562972 | `muted` #F1F1F5 | ui | 9.53 | 86.3 | yes |
| light | `ai-gradient stop 3` #562972 | `accent` #FAFAFB | ui | 10.29 | 91.5 | yes |
| light | `ai-gradient stop 3` #562972 | `selected` #F1F1F5 | ui | 9.53 | 86.3 | yes |
| light | `ai-gradient stop 3` #562972 | `sidebar` #FAFAFB | ui | 10.29 | 91.5 | yes |
| light | `ai-gradient stop 3` #562972 | `sidebar-accent` #F1F1F5 | ui | 9.53 | 86.3 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `background` #FAFAFB | label | 6.86 | 81.0 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `background-subtle` #F1F1F5 | label | 6.35 | 75.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `card` #FFFFFF | label | 7.15 | 83.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `popover` #FFFFFF | label | 7.15 | 83.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `muted` #F1F1F5 | label | 6.35 | 75.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `accent` #FAFAFB | label | 6.86 | 81.0 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `selected` #F1F1F5 | label | 6.35 | 75.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `sidebar` #FAFAFB | label | 6.86 | 81.0 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `sidebar-accent` #F1F1F5 | label | 6.35 | 75.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-bg-subtle` #FDEFFD | label | 6.45 | 76.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-gradient-fill stop 1` #FFF0F6 | label | 6.49 | 77.2 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-gradient-fill stop 2` #FCEDFD | label | 6.36 | 75.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-gradient-fill stop 3` #F4F0FF | label | 6.39 | 76.2 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `background` #FAFAFB | label | 7.73 | 84.4 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `background-subtle` #F1F1F5 | label | 7.16 | 79.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `card` #FFFFFF | label | 8.06 | 87.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `popover` #FFFFFF | label | 8.06 | 87.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `muted` #F1F1F5 | label | 7.16 | 79.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `accent` #FAFAFB | label | 7.73 | 84.4 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `selected` #F1F1F5 | label | 7.16 | 79.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `sidebar` #FAFAFB | label | 7.73 | 84.4 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `sidebar-accent` #F1F1F5 | label | 7.16 | 79.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-bg-subtle` #FDEFFD | label | 7.27 | 80.2 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-gradient-fill stop 1` #FFF0F6 | label | 7.31 | 80.6 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-gradient-fill stop 2` #FCEDFD | label | 7.17 | 79.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-gradient-fill stop 3` #F4F0FF | label | 7.20 | 79.6 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `background` #FAFAFB | label | 11.70 | 94.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `background-subtle` #F1F1F5 | label | 10.83 | 89.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `card` #FFFFFF | label | 12.20 | 97.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `popover` #FFFFFF | label | 12.20 | 97.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `muted` #F1F1F5 | label | 10.83 | 89.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `accent` #FAFAFB | label | 11.70 | 94.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `selected` #F1F1F5 | label | 10.83 | 89.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `sidebar` #FAFAFB | label | 11.70 | 94.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `sidebar-accent` #F1F1F5 | label | 10.83 | 89.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-bg-subtle` #FDEFFD | label | 11.00 | 90.1 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-gradient-fill stop 1` #FFF0F6 | label | 11.07 | 90.4 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-gradient-fill stop 2` #FCEDFD | label | 10.85 | 89.1 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-gradient-fill stop 3` #F4F0FF | label | 10.90 | 89.4 | yes |
| light | `ring` #097028 | `background` #FAFAFB | ui | 5.99 | 77.6 | yes |
| light | `ring` #097028 | `background-subtle` #F1F1F5 | ui | 5.55 | 72.4 | yes |
| light | `ring` #097028 | `card` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `popover` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `muted` #F1F1F5 | ui | 5.55 | 72.4 | yes |
| light | `ring` #097028 | `accent` #FAFAFB | ui | 5.99 | 77.6 | yes |
| light | `ring` #097028 | `selected` #F1F1F5 | ui | 5.55 | 72.4 | yes |
| light | `ring` #097028 | `sidebar` #FAFAFB | ui | 5.99 | 77.6 | yes |
| light | `ring` #097028 | `sidebar-accent` #F1F1F5 | ui | 5.55 | 72.4 | yes |
| light | `ai-ring` #A62D98 | `background` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-ring` #A62D98 | `background-subtle` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-ring` #A62D98 | `card` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-ring` #A62D98 | `popover` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-ring` #A62D98 | `muted` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-ring` #A62D98 | `accent` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-ring` #A62D98 | `selected` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| light | `ai-ring` #A62D98 | `sidebar` #FAFAFB | ui | 5.84 | 76.3 | yes |
| light | `ai-ring` #A62D98 | `sidebar-accent` #F1F1F5 | ui | 5.40 | 71.1 | yes |
| dark | `foreground` #DBDCE2 | `background` #10101A | body | 13.81 | 85.0 | yes |
| dark | `foreground` #DBDCE2 | `background-subtle` #15151F | body | 13.24 | 84.6 | yes |
| dark | `foreground` #DBDCE2 | `card` #191924 | body | 12.73 | 84.2 | yes |
| dark | `foreground` #DBDCE2 | `popover` #20202B | body | 11.78 | 83.3 | yes |
| dark | `foreground` #DBDCE2 | `muted` #23232E | body | 11.36 | 82.8 | yes |
| dark | `foreground` #DBDCE2 | `accent` #252631 | body | 10.96 | 82.3 | yes |
| dark | `foreground` #DBDCE2 | `selected` #2A2A36 | body | 10.35 | 81.5 | yes |
| dark | `foreground` #DBDCE2 | `sidebar` #0C0C15 | body | 14.22 | 85.3 | yes |
| dark | `foreground` #DBDCE2 | `sidebar-accent` #252631 | body | 10.96 | 82.3 | yes |
| dark | `heading` #EFF0F4 | `background` #10101A | body | 16.60 | 97.6 | yes |
| dark | `heading` #EFF0F4 | `background-subtle` #15151F | body | 15.91 | 97.2 | yes |
| dark | `heading` #EFF0F4 | `card` #191924 | body | 15.29 | 96.8 | yes |
| dark | `heading` #EFF0F4 | `popover` #20202B | body | 14.15 | 95.8 | yes |
| dark | `heading` #EFF0F4 | `muted` #23232E | body | 13.65 | 95.4 | yes |
| dark | `heading` #EFF0F4 | `accent` #252631 | body | 13.17 | 94.9 | yes |
| dark | `heading` #EFF0F4 | `selected` #2A2A36 | body | 12.44 | 94.1 | yes |
| dark | `heading` #EFF0F4 | `sidebar` #0C0C15 | body | 17.09 | 97.8 | yes |
| dark | `heading` #EFF0F4 | `sidebar-accent` #252631 | body | 13.17 | 94.9 | yes |
| dark | `muted-foreground` #C8C8D0 | `background` #10101A | label | 11.37 | 73.1 | yes |
| dark | `muted-foreground` #C8C8D0 | `background-subtle` #15151F | label | 10.90 | 72.7 | yes |
| dark | `muted-foreground` #C8C8D0 | `card` #191924 | label | 10.47 | 72.3 | yes |
| dark | `muted-foreground` #C8C8D0 | `popover` #20202B | label | 9.69 | 71.4 | yes |
| dark | `muted-foreground` #C8C8D0 | `muted` #23232E | label | 9.35 | 70.9 | yes |
| dark | `muted-foreground` #C8C8D0 | `accent` #252631 | label | 9.02 | 70.4 | yes |
| dark | `muted-foreground` #C8C8D0 | `selected` #2A2A36 | label | 8.52 | 69.6 | yes |
| dark | `muted-foreground` #C8C8D0 | `sidebar` #0C0C15 | label | 11.70 | 73.4 | yes |
| dark | `muted-foreground` #C8C8D0 | `sidebar-accent` #252631 | label | 9.02 | 70.4 | yes |
| dark | `sidebar-foreground` #DBDCE2 | `background` #10101A | label | 13.81 | 85.0 | yes |
| dark | `sidebar-foreground` #DBDCE2 | `background-subtle` #15151F | label | 13.24 | 84.6 | yes |
| dark | `sidebar-foreground` #DBDCE2 | `card` #191924 | label | 12.73 | 84.2 | yes |
| dark | `sidebar-foreground` #DBDCE2 | `popover` #20202B | label | 11.78 | 83.3 | yes |
| dark | `sidebar-foreground` #DBDCE2 | `muted` #23232E | label | 11.36 | 82.8 | yes |
| dark | `sidebar-foreground` #DBDCE2 | `accent` #252631 | label | 10.96 | 82.3 | yes |
| dark | `sidebar-foreground` #DBDCE2 | `selected` #2A2A36 | label | 10.35 | 81.5 | yes |
| dark | `sidebar-foreground` #DBDCE2 | `sidebar` #0C0C15 | label | 14.22 | 85.3 | yes |
| dark | `sidebar-foreground` #DBDCE2 | `sidebar-accent` #252631 | label | 10.96 | 82.3 | yes |
| dark | `accent-foreground` #EFF0F4 | `background` #10101A | body | 16.60 | 97.6 | yes |
| dark | `accent-foreground` #EFF0F4 | `background-subtle` #15151F | body | 15.91 | 97.2 | yes |
| dark | `accent-foreground` #EFF0F4 | `card` #191924 | body | 15.29 | 96.8 | yes |
| dark | `accent-foreground` #EFF0F4 | `popover` #20202B | body | 14.15 | 95.8 | yes |
| dark | `accent-foreground` #EFF0F4 | `muted` #23232E | body | 13.65 | 95.4 | yes |
| dark | `accent-foreground` #EFF0F4 | `accent` #252631 | body | 13.17 | 94.9 | yes |
| dark | `accent-foreground` #EFF0F4 | `selected` #2A2A36 | body | 12.44 | 94.1 | yes |
| dark | `accent-foreground` #EFF0F4 | `sidebar` #0C0C15 | body | 17.09 | 97.8 | yes |
| dark | `accent-foreground` #EFF0F4 | `sidebar-accent` #252631 | body | 13.17 | 94.9 | yes |
| dark | `selected-foreground` #EFF0F4 | `background` #10101A | body | 16.60 | 97.6 | yes |
| dark | `selected-foreground` #EFF0F4 | `background-subtle` #15151F | body | 15.91 | 97.2 | yes |
| dark | `selected-foreground` #EFF0F4 | `card` #191924 | body | 15.29 | 96.8 | yes |
| dark | `selected-foreground` #EFF0F4 | `popover` #20202B | body | 14.15 | 95.8 | yes |
| dark | `selected-foreground` #EFF0F4 | `muted` #23232E | body | 13.65 | 95.4 | yes |
| dark | `selected-foreground` #EFF0F4 | `accent` #252631 | body | 13.17 | 94.9 | yes |
| dark | `selected-foreground` #EFF0F4 | `selected` #2A2A36 | body | 12.44 | 94.1 | yes |
| dark | `selected-foreground` #EFF0F4 | `sidebar` #0C0C15 | body | 17.09 | 97.8 | yes |
| dark | `selected-foreground` #EFF0F4 | `sidebar-accent` #252631 | body | 13.17 | 94.9 | yes |
| dark | `foreground-tertiary` #B9BAC2 | `background` #10101A | label | 9.78 | 64.9 | yes |
| dark | `foreground-tertiary` #B9BAC2 | `background-subtle` #15151F | label | 9.38 | 64.5 | yes |
| dark | `foreground-tertiary` #B9BAC2 | `card` #191924 | label | 9.01 | 64.0 | yes |
| dark | `foreground-tertiary` #B9BAC2 | `popover` #20202B | label | 8.34 | 63.1 | yes |
| dark | `foreground-tertiary` #B9BAC2 | `muted` #23232E | label | 8.04 | 62.6 | yes |
| dark | `foreground-tertiary` #B9BAC2 | `accent` #252631 | label | 7.76 | 62.2 | yes |
| dark | `foreground-tertiary` #B9BAC2 | `selected` #2A2A36 | label | 7.33 | 61.3 | yes |
| dark | `foreground-tertiary` #B9BAC2 | `sidebar` #0C0C15 | label | 10.07 | 65.1 | yes |
| dark | `foreground-tertiary` #B9BAC2 | `sidebar-accent` #252631 | label | 7.76 | 62.2 | yes |
| dark | `foreground-placeholder` #B9BAC2 | `card (input)` #191924 | label | 9.01 | 64.0 | yes |
| dark | `foreground-placeholder` #B9BAC2 | `background` #10101A | label | 9.78 | 64.9 | yes |
| dark | `foreground-placeholder` #B9BAC2 | `popover` #20202B | label | 8.34 | 63.1 | yes |
| dark | `foreground-subtle` #8C8D96 | `disabled` #2F2F3A | disabled | 4.01 | 36.2 | yes |
| dark | `foreground-subtle` #8C8D96 | `card` #191924 | disabled | 5.28 | 40.0 | yes |
| dark | `foreground-subtle` #8C8D96 | `background` #10101A | disabled | 5.73 | 40.8 | yes |
| dark | `secondary-foreground` #DBDCE2 | `secondary` #23232E | label | 11.36 | 82.8 | yes |
| dark | `primary-foreground` #EFF0F4 | `primary` #0D762F | label | 5.05 | 73.7 | yes |
| dark | `primary-foreground` #EFF0F4 | `primary-hover` #166634 | label | 6.18 | 79.2 | yes |
| dark | `sidebar-primary-foreground` #EFF0F4 | `sidebar-primary` #0D762F | label | 5.05 | 73.7 | yes |
| dark | `surface-inverse-foreground` #10101A | `surface-inverse` #EFF0F4 | label | 16.60 | 96.5 | yes |
| dark | `brand-fg` #95E3A8 | `background` #10101A | label | 12.45 | 78.6 | yes |
| dark | `brand-fg` #95E3A8 | `background-subtle` #15151F | label | 11.93 | 78.2 | yes |
| dark | `brand-fg` #95E3A8 | `card` #191924 | label | 11.47 | 77.8 | yes |
| dark | `brand-fg` #95E3A8 | `popover` #20202B | label | 10.62 | 76.9 | yes |
| dark | `brand-fg` #95E3A8 | `muted` #23232E | label | 10.24 | 76.4 | yes |
| dark | `brand-fg` #95E3A8 | `accent` #252631 | label | 9.88 | 75.9 | yes |
| dark | `brand-fg` #95E3A8 | `selected` #2A2A36 | label | 9.33 | 75.1 | yes |
| dark | `brand-fg` #95E3A8 | `sidebar` #0C0C15 | label | 12.82 | 78.9 | yes |
| dark | `brand-fg` #95E3A8 | `sidebar-accent` #252631 | label | 9.88 | 75.9 | yes |
| dark | `brand-fg` #95E3A8 | `brand-soft` #142C1A | label | 9.84 | 75.8 | yes |
| dark | `control-line` #A3A4AE | `background` #10101A | ui | 7.63 | 52.8 | yes |
| dark | `control-line` #A3A4AE | `background-subtle` #15151F | ui | 7.32 | 52.4 | yes |
| dark | `control-line` #A3A4AE | `card` #191924 | ui | 7.03 | 51.9 | yes |
| dark | `control-line` #A3A4AE | `popover` #20202B | ui | 6.51 | 51.0 | yes |
| dark | `control-line` #A3A4AE | `muted` #23232E | ui | 6.27 | 50.5 | yes |
| dark | `control-line` #A3A4AE | `accent` #252631 | ui | 6.06 | 50.1 | yes |
| dark | `control-line` #A3A4AE | `selected` #2A2A36 | ui | 5.72 | 49.2 | yes |
| dark | `control-line` #A3A4AE | `sidebar` #0C0C15 | ui | 7.86 | 53.0 | yes |
| dark | `control-line` #A3A4AE | `sidebar-accent` #252631 | ui | 6.06 | 50.1 | yes |
| dark | `brand-solid` #84D799 | `background` #10101A | ui | 10.95 | 71.2 | yes |
| dark | `brand-solid` #84D799 | `background-subtle` #15151F | ui | 10.49 | 70.8 | yes |
| dark | `brand-solid` #84D799 | `card` #191924 | ui | 10.09 | 70.3 | yes |
| dark | `brand-solid` #84D799 | `popover` #20202B | ui | 9.33 | 69.4 | yes |
| dark | `brand-solid` #84D799 | `muted` #23232E | ui | 9.00 | 68.9 | yes |
| dark | `brand-solid` #84D799 | `accent` #252631 | ui | 8.69 | 68.4 | yes |
| dark | `brand-solid` #84D799 | `selected` #2A2A36 | ui | 8.20 | 67.6 | yes |
| dark | `brand-solid` #84D799 | `sidebar` #0C0C15 | ui | 11.27 | 71.4 | yes |
| dark | `brand-solid` #84D799 | `sidebar-accent` #252631 | ui | 8.69 | 68.4 | yes |
| dark | `success-soft-foreground` #89E4BB | `background` #10101A | label | 12.49 | 78.9 | yes |
| dark | `success-soft-foreground` #89E4BB | `background-subtle` #15151F | label | 11.98 | 78.5 | yes |
| dark | `success-soft-foreground` #89E4BB | `card` #191924 | label | 11.51 | 78.1 | yes |
| dark | `success-soft-foreground` #89E4BB | `popover` #20202B | label | 10.65 | 77.1 | yes |
| dark | `success-soft-foreground` #89E4BB | `muted` #23232E | label | 10.27 | 76.7 | yes |
| dark | `success-soft-foreground` #89E4BB | `accent` #252631 | label | 9.91 | 76.2 | yes |
| dark | `success-soft-foreground` #89E4BB | `selected` #2A2A36 | label | 9.36 | 75.4 | yes |
| dark | `success-soft-foreground` #89E4BB | `sidebar` #0C0C15 | label | 12.86 | 79.1 | yes |
| dark | `success-soft-foreground` #89E4BB | `sidebar-accent` #252631 | label | 9.91 | 76.2 | yes |
| dark | `success-soft-foreground` #89E4BB | `success-soft` #0E2E21 | label | 9.70 | 75.7 | yes |
| dark | `success-foreground` #EFF0F4 | `success` #067553 | label | 5.01 | 73.5 | yes |
| dark | `success-foreground` #EFF0F4 | `success-hover` #006748 | label | 6.08 | 78.6 | yes |
| dark | `success-solid` #60D8A7 | `background` #10101A | ui | 10.69 | 70.0 | yes |
| dark | `success-solid` #60D8A7 | `background-subtle` #15151F | ui | 10.25 | 69.6 | yes |
| dark | `success-solid` #60D8A7 | `card` #191924 | ui | 9.85 | 69.2 | yes |
| dark | `success-solid` #60D8A7 | `popover` #20202B | ui | 9.12 | 68.2 | yes |
| dark | `success-solid` #60D8A7 | `muted` #23232E | ui | 8.79 | 67.8 | yes |
| dark | `success-solid` #60D8A7 | `accent` #252631 | ui | 8.48 | 67.3 | yes |
| dark | `success-solid` #60D8A7 | `selected` #2A2A36 | ui | 8.01 | 66.5 | yes |
| dark | `success-solid` #60D8A7 | `sidebar` #0C0C15 | ui | 11.01 | 70.2 | yes |
| dark | `success-solid` #60D8A7 | `sidebar-accent` #252631 | ui | 8.48 | 67.3 | yes |
| dark | `success-solid` #60D8A7 | `success-soft` #0E2E21 | ui | 8.30 | 66.8 | yes |
| dark | `warning-soft-foreground` #F7C56D | `background` #10101A | label | 11.85 | 75.7 | yes |
| dark | `warning-soft-foreground` #F7C56D | `background-subtle` #15151F | label | 11.36 | 75.3 | yes |
| dark | `warning-soft-foreground` #F7C56D | `card` #191924 | label | 10.92 | 74.9 | yes |
| dark | `warning-soft-foreground` #F7C56D | `popover` #20202B | label | 10.10 | 73.9 | yes |
| dark | `warning-soft-foreground` #F7C56D | `muted` #23232E | label | 9.74 | 73.5 | yes |
| dark | `warning-soft-foreground` #F7C56D | `accent` #252631 | label | 9.40 | 73.0 | yes |
| dark | `warning-soft-foreground` #F7C56D | `selected` #2A2A36 | label | 8.88 | 72.2 | yes |
| dark | `warning-soft-foreground` #F7C56D | `sidebar` #0C0C15 | label | 12.20 | 75.9 | yes |
| dark | `warning-soft-foreground` #F7C56D | `sidebar-accent` #252631 | label | 9.40 | 73.0 | yes |
| dark | `warning-soft-foreground` #F7C56D | `warning-soft` #35220C | label | 9.50 | 73.0 | yes |
| dark | `warning-foreground` #0C0C15 | `warning` #FCA942 | label | 10.09 | 66.9 | yes |
| dark | `warning-foreground` #0C0C15 | `warning-hover` #FFC07A | label | 12.12 | 76.3 | yes |
| dark | `warning-solid` #F3AA36 | `background` #10101A | ui | 9.55 | 64.0 | yes |
| dark | `warning-solid` #F3AA36 | `background-subtle` #15151F | ui | 9.16 | 63.5 | yes |
| dark | `warning-solid` #F3AA36 | `card` #191924 | ui | 8.80 | 63.1 | yes |
| dark | `warning-solid` #F3AA36 | `popover` #20202B | ui | 8.15 | 62.2 | yes |
| dark | `warning-solid` #F3AA36 | `muted` #23232E | ui | 7.85 | 61.7 | yes |
| dark | `warning-solid` #F3AA36 | `accent` #252631 | ui | 7.58 | 61.2 | yes |
| dark | `warning-solid` #F3AA36 | `selected` #2A2A36 | ui | 7.16 | 60.4 | yes |
| dark | `warning-solid` #F3AA36 | `sidebar` #0C0C15 | ui | 9.84 | 64.2 | yes |
| dark | `warning-solid` #F3AA36 | `sidebar-accent` #252631 | ui | 7.58 | 61.2 | yes |
| dark | `warning-solid` #F3AA36 | `warning-soft` #35220C | ui | 7.66 | 61.3 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `background` #10101A | label | 11.05 | 71.6 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `background-subtle` #15151F | label | 10.59 | 71.1 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `card` #191924 | label | 10.18 | 70.7 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `popover` #20202B | label | 9.42 | 69.8 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `muted` #23232E | label | 9.08 | 69.3 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `accent` #252631 | label | 8.77 | 68.8 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `selected` #2A2A36 | label | 8.28 | 68.0 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `sidebar` #0C0C15 | label | 11.38 | 71.8 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `sidebar-accent` #252631 | label | 8.77 | 68.8 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `info-soft` #202344 | label | 8.86 | 68.9 | yes |
| dark | `info-foreground` #EFF0F4 | `info` #5255B6 | label | 5.53 | 76.4 | yes |
| dark | `info-foreground` #EFF0F4 | `info-hover` #4648A7 | label | 6.72 | 81.3 | yes |
| dark | `info-solid` #99A3F6 | `background` #10101A | ui | 8.03 | 55.2 | yes |
| dark | `info-solid` #99A3F6 | `background-subtle` #15151F | ui | 7.70 | 54.8 | yes |
| dark | `info-solid` #99A3F6 | `card` #191924 | ui | 7.40 | 54.4 | yes |
| dark | `info-solid` #99A3F6 | `popover` #20202B | ui | 6.85 | 53.5 | yes |
| dark | `info-solid` #99A3F6 | `muted` #23232E | ui | 6.60 | 53.0 | yes |
| dark | `info-solid` #99A3F6 | `accent` #252631 | ui | 6.37 | 52.5 | yes |
| dark | `info-solid` #99A3F6 | `selected` #2A2A36 | ui | 6.02 | 51.7 | yes |
| dark | `info-solid` #99A3F6 | `sidebar` #0C0C15 | ui | 8.27 | 55.5 | yes |
| dark | `info-solid` #99A3F6 | `sidebar-accent` #252631 | ui | 6.37 | 52.5 | yes |
| dark | `info-solid` #99A3F6 | `info-soft` #202344 | ui | 6.44 | 52.6 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `background` #10101A | label | 10.43 | 68.5 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `background-subtle` #15151F | label | 9.99 | 68.1 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `card` #191924 | label | 9.61 | 67.6 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `popover` #20202B | label | 8.89 | 66.7 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `muted` #23232E | label | 8.57 | 66.2 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `accent` #252631 | label | 8.27 | 65.8 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `selected` #2A2A36 | label | 7.81 | 64.9 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `sidebar` #0C0C15 | label | 10.73 | 68.7 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `sidebar-accent` #252631 | label | 8.27 | 65.8 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `destructive-soft` #3F191C | label | 8.47 | 65.9 | yes |
| dark | `destructive-foreground` #EFF0F4 | `destructive` #AF283D | label | 5.77 | 76.5 | yes |
| dark | `destructive-foreground` #EFF0F4 | `destructive-hover` #9F1430 | label | 7.05 | 81.0 | yes |
| dark | `destructive-solid` #F77D84 | `background` #10101A | ui | 7.40 | 51.9 | yes |
| dark | `destructive-solid` #F77D84 | `background-subtle` #15151F | ui | 7.09 | 51.5 | yes |
| dark | `destructive-solid` #F77D84 | `card` #191924 | ui | 6.82 | 51.1 | yes |
| dark | `destructive-solid` #F77D84 | `popover` #20202B | ui | 6.31 | 50.1 | yes |
| dark | `destructive-solid` #F77D84 | `muted` #23232E | ui | 6.08 | 49.7 | yes |
| dark | `destructive-solid` #F77D84 | `accent` #252631 | ui | 5.87 | 49.2 | yes |
| dark | `destructive-solid` #F77D84 | `selected` #2A2A36 | ui | 5.54 | 48.4 | yes |
| dark | `destructive-solid` #F77D84 | `sidebar` #0C0C15 | ui | 7.62 | 52.1 | yes |
| dark | `destructive-solid` #F77D84 | `sidebar-accent` #252631 | ui | 5.87 | 49.2 | yes |
| dark | `destructive-solid` #F77D84 | `destructive-soft` #3F191C | ui | 6.01 | 49.3 | yes |
| dark | `toast-foreground` #EFF0F4 | `toast` #2A2A36 | label | 12.44 | 94.1 | yes |
| dark | `toast-success-icon` #60D8A7 | `toast` #2A2A36 | ui | 8.01 | 66.5 | yes |
| dark | `toast-warning-icon` #F3AA36 | `toast` #2A2A36 | ui | 7.16 | 60.4 | yes |
| dark | `toast-destructive-icon` #FCABAF | `toast` #2A2A36 | ui | 7.81 | 64.9 | yes |
| dark | `toast-info-icon` #EFF0F4 | `toast` #2A2A36 | ui | 12.44 | 94.1 | yes |
| dark | `ai-fg` #EEB7E8 | `background` #10101A | label | 11.32 | 73.0 | yes |
| dark | `ai-fg` #EEB7E8 | `background-subtle` #15151F | label | 10.85 | 72.6 | yes |
| dark | `ai-fg` #EEB7E8 | `card` #191924 | label | 10.43 | 72.1 | yes |
| dark | `ai-fg` #EEB7E8 | `popover` #20202B | label | 9.65 | 71.2 | yes |
| dark | `ai-fg` #EEB7E8 | `muted` #23232E | label | 9.30 | 70.7 | yes |
| dark | `ai-fg` #EEB7E8 | `accent` #252631 | label | 8.98 | 70.3 | yes |
| dark | `ai-fg` #EEB7E8 | `selected` #2A2A36 | label | 8.48 | 69.4 | yes |
| dark | `ai-fg` #EEB7E8 | `sidebar` #0C0C15 | label | 11.65 | 73.2 | yes |
| dark | `ai-fg` #EEB7E8 | `sidebar-accent` #252631 | label | 8.98 | 70.3 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-bg-subtle` #371E37 | label | 8.96 | 70.1 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-bg-subtle-hover` #432542 | label | 7.95 | 68.3 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.78 | 69.8 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-gradient-fill stop 2` #381E36 | label | 8.94 | 70.1 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-gradient-fill stop 3` #2C213E | label | 9.02 | 70.3 | yes |
| dark | `ai-on-fill` #EFF0F4 | `ai-fill` #85398C | label | 6.23 | 79.2 | yes |
| dark | `ai-on-fill` #EFF0F4 | `ai-fill-hover` #76317D | label | 7.36 | 83.2 | yes |
| dark | `ai-solid` #EE89CF | `background` #10101A | ui | 8.20 | 56.5 | yes |
| dark | `ai-solid` #EE89CF | `background-subtle` #15151F | ui | 7.86 | 56.1 | yes |
| dark | `ai-solid` #EE89CF | `card` #191924 | ui | 7.56 | 55.6 | yes |
| dark | `ai-solid` #EE89CF | `popover` #20202B | ui | 7.00 | 54.7 | yes |
| dark | `ai-solid` #EE89CF | `muted` #23232E | ui | 6.74 | 54.2 | yes |
| dark | `ai-solid` #EE89CF | `accent` #252631 | ui | 6.51 | 53.7 | yes |
| dark | `ai-solid` #EE89CF | `selected` #2A2A36 | ui | 6.15 | 52.9 | yes |
| dark | `ai-solid` #EE89CF | `sidebar` #0C0C15 | ui | 8.45 | 56.7 | yes |
| dark | `ai-solid` #EE89CF | `sidebar-accent` #252631 | ui | 6.51 | 53.7 | yes |
| dark | `ai-solid` #EE89CF | `ai-bg-subtle` #371E37 | ui | 6.50 | 53.6 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `background` #10101A | ui | 8.55 | 58.4 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `background-subtle` #15151F | ui | 8.20 | 58.0 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `card` #191924 | ui | 7.88 | 57.6 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `popover` #20202B | ui | 7.29 | 56.7 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `muted` #23232E | ui | 7.03 | 56.2 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `accent` #252631 | ui | 6.78 | 55.7 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `selected` #2A2A36 | ui | 6.41 | 54.9 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `sidebar` #0C0C15 | ui | 8.80 | 58.7 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `sidebar-accent` #252631 | ui | 6.78 | 55.7 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `background` #10101A | ui | 8.20 | 56.5 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `background-subtle` #15151F | ui | 7.86 | 56.1 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `card` #191924 | ui | 7.56 | 55.6 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `popover` #20202B | ui | 7.00 | 54.7 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `muted` #23232E | ui | 6.74 | 54.2 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `accent` #252631 | ui | 6.51 | 53.7 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `selected` #2A2A36 | ui | 6.15 | 52.9 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `sidebar` #0C0C15 | ui | 8.45 | 56.7 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `sidebar-accent` #252631 | ui | 6.51 | 53.7 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `background` #10101A | ui | 8.00 | 55.0 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `background-subtle` #15151F | ui | 7.67 | 54.6 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `card` #191924 | ui | 7.37 | 54.2 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `popover` #20202B | ui | 6.82 | 53.3 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `muted` #23232E | ui | 6.58 | 52.8 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `accent` #252631 | ui | 6.35 | 52.3 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `selected` #2A2A36 | ui | 6.00 | 51.5 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `sidebar` #0C0C15 | ui | 8.24 | 55.3 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `sidebar-accent` #252631 | ui | 6.35 | 52.3 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `background` #10101A | label | 11.11 | 72.0 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `background-subtle` #15151F | label | 10.65 | 71.6 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `card` #191924 | label | 10.24 | 71.2 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `popover` #20202B | label | 9.47 | 70.2 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `muted` #23232E | label | 9.14 | 69.8 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `accent` #252631 | label | 8.82 | 69.3 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `selected` #2A2A36 | label | 8.32 | 68.5 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `sidebar` #0C0C15 | label | 11.44 | 72.2 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `sidebar-accent` #252631 | label | 8.82 | 69.3 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-bg-subtle` #371E37 | label | 8.80 | 69.1 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.62 | 68.8 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-gradient-fill stop 2` #381E36 | label | 8.77 | 69.1 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-gradient-fill stop 3` #2C213E | label | 8.85 | 69.3 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `background` #10101A | label | 10.70 | 69.8 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `background-subtle` #15151F | label | 10.26 | 69.4 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `card` #191924 | label | 9.86 | 69.0 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `popover` #20202B | label | 9.12 | 68.1 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `muted` #23232E | label | 8.80 | 67.6 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `accent` #252631 | label | 8.49 | 67.1 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `selected` #2A2A36 | label | 8.02 | 66.3 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `sidebar` #0C0C15 | label | 11.02 | 70.1 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `sidebar-accent` #252631 | label | 8.49 | 67.1 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-bg-subtle` #371E37 | label | 8.47 | 67.0 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.30 | 66.7 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-gradient-fill stop 2` #381E36 | label | 8.45 | 66.9 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-gradient-fill stop 3` #2C213E | label | 8.53 | 67.1 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `background` #10101A | label | 10.77 | 70.1 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `background-subtle` #15151F | label | 10.33 | 69.7 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `card` #191924 | label | 9.92 | 69.3 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `popover` #20202B | label | 9.18 | 68.4 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `muted` #23232E | label | 8.86 | 67.9 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `accent` #252631 | label | 8.55 | 67.4 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `selected` #2A2A36 | label | 8.07 | 66.6 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `sidebar` #0C0C15 | label | 11.09 | 70.4 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `sidebar-accent` #252631 | label | 8.55 | 67.4 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-bg-subtle` #371E37 | label | 8.53 | 67.3 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.35 | 67.0 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-gradient-fill stop 2` #381E36 | label | 8.50 | 67.2 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-gradient-fill stop 3` #2C213E | label | 8.58 | 67.4 | yes |
| dark | `ring` #7BCA93 | `background` #10101A | ui | 9.64 | 64.3 | yes |
| dark | `ring` #7BCA93 | `background-subtle` #15151F | ui | 9.24 | 63.9 | yes |
| dark | `ring` #7BCA93 | `card` #191924 | ui | 8.88 | 63.5 | yes |
| dark | `ring` #7BCA93 | `popover` #20202B | ui | 8.22 | 62.5 | yes |
| dark | `ring` #7BCA93 | `muted` #23232E | ui | 7.93 | 62.1 | yes |
| dark | `ring` #7BCA93 | `accent` #252631 | ui | 7.65 | 61.6 | yes |
| dark | `ring` #7BCA93 | `selected` #2A2A36 | ui | 7.22 | 60.8 | yes |
| dark | `ring` #7BCA93 | `sidebar` #0C0C15 | ui | 9.93 | 64.5 | yes |
| dark | `ring` #7BCA93 | `sidebar-accent` #252631 | ui | 7.65 | 61.6 | yes |
| dark | `ai-ring` #EE89CF | `background` #10101A | ui | 8.20 | 56.5 | yes |
| dark | `ai-ring` #EE89CF | `background-subtle` #15151F | ui | 7.86 | 56.1 | yes |
| dark | `ai-ring` #EE89CF | `card` #191924 | ui | 7.56 | 55.6 | yes |
| dark | `ai-ring` #EE89CF | `popover` #20202B | ui | 7.00 | 54.7 | yes |
| dark | `ai-ring` #EE89CF | `muted` #23232E | ui | 6.74 | 54.2 | yes |
| dark | `ai-ring` #EE89CF | `accent` #252631 | ui | 6.51 | 53.7 | yes |
| dark | `ai-ring` #EE89CF | `selected` #2A2A36 | ui | 6.15 | 52.9 | yes |
| dark | `ai-ring` #EE89CF | `sidebar` #0C0C15 | ui | 8.45 | 56.7 | yes |
| dark | `ai-ring` #EE89CF | `sidebar-accent` #252631 | ui | 6.51 | 53.7 | yes |

### CVD separation, solids (deltaE OK after simulation)

| Mode | Pair | Normal | Deuteranopia | Protanopia | Tritanopia |
|---|---|---|---|---|---|
| light | brand/ai | 0.353 | 0.154 | 0.248 | 0.254 |
| light | brand/warning | 0.230 | 0.046 | 0.083 | 0.269 |
| light | brand/error | 0.348 | 0.061 | 0.130 | 0.349 |
| light | brand/info | 0.305 | 0.253 | 0.270 | 0.070 |
| light | ai/success | 0.329 | 0.127 | 0.243 | 0.274 |
| light | ai/warning | 0.215 | 0.196 | 0.222 | 0.062 |
| light | ai/error | 0.172 | 0.180 | 0.150 | 0.147 |
| light | ai/info | 0.177 | 0.114 | 0.143 | 0.230 |
| light | success/warning | 0.233 | 0.093 | 0.150 | 0.282 |
| light | success/error | 0.335 | 0.058 | 0.167 | 0.352 |
| light | success/info | 0.255 | 0.206 | 0.224 | 0.067 |
| light | warning/error | 0.128 | 0.048 | 0.077 | 0.093 |
| light | warning/info | 0.287 | 0.288 | 0.288 | 0.250 |
| light | error/info | 0.297 | 0.261 | 0.236 | 0.327 |
| dark | brand/ai | 0.272 | 0.104 | 0.193 | 0.231 |
| dark | brand/warning | 0.171 | 0.098 | 0.118 | 0.216 |
| dark | brand/error | 0.260 | 0.072 | 0.182 | 0.284 |
| dark | brand/info | 0.225 | 0.189 | 0.207 | 0.091 |
| dark | ai/success | 0.282 | 0.078 | 0.179 | 0.269 |
| dark | ai/warning | 0.221 | 0.192 | 0.224 | 0.044 |
| dark | ai/error | 0.102 | 0.101 | 0.109 | 0.065 |
| dark | ai/info | 0.142 | 0.086 | 0.058 | 0.189 |
| dark | success/warning | 0.199 | 0.120 | 0.131 | 0.256 |
| dark | success/error | 0.276 | 0.067 | 0.178 | 0.320 |
| dark | success/info | 0.218 | 0.164 | 0.190 | 0.107 |
| dark | warning/error | 0.153 | 0.108 | 0.151 | 0.086 |
| dark | warning/info | 0.269 | 0.275 | 0.262 | 0.190 |
| dark | error/info | 0.208 | 0.179 | 0.165 | 0.235 |

### Detector, for information (semantic colours and the light neutrals are adopted, so exempt)

| Group | Token | Hex | OKLCH | Nearest generic reference | dE OK | Nearest Tesseract AI colour | dE OK |
|---|---|---|---|---|---|---|---|
| ai light | ai-fg | `#823182` | oklch(46.0% 0.151 327.7) | tailwind-v3 fuchsia-800 #86198F | 0.043 | tesseract ai-violet | 0.088 |
| ai light | ai-solid | `#A62D98` | oklch(52.2% 0.195 333.1) | radix plum-11 #953EA3 | 0.042 | tesseract ai-card-2 | 0.112 |
| ai light | ai-fill | `#992594` | oklch(49.3% 0.194 329.9) | radix plum-11 #953EA3 | 0.043 | tesseract ai-violet | 0.108 |
| ai light | ai-bg-subtle | `#FDEFFD` | oklch(96.7% 0.024 325.8) | untitled-ui pink-50 #FDF2FA | 0.010 | tesseract ai-card-1 | 0.251 |
| ai light | ai-border | `#EDC5ED` | oklch(87.0% 0.069 326.2) | radix plum-6 #E9C2EC | 0.010 | tesseract ai-card-1 | 0.146 |
| ai light | gradient stop 1 | `#C0407C` | oklch(56.9% 0.173 355.1) | radix pink-11 #C2298A | 0.044 | tesseract ai-card-2 | 0.146 |
| ai light | gradient stop 2 | `#A62D98` | oklch(52.2% 0.195 333.1) | radix plum-11 #953EA3 | 0.042 | tesseract ai-card-2 | 0.112 |
| ai light | gradient stop 3 | `#562972` | oklch(37.8% 0.125 310.2) | tailwind-v3 purple-900 #581C87 | 0.043 | tesseract ai-violet | 0.105 |
| ai light | gradient-text stop 1 | `#952F74` | oklch(48.0% 0.156 343.1) | untitled-ui pink-800 #9E165F | 0.042 | tesseract ai-violet | 0.130 |
| ai light | gradient-text stop 2 | `#7B3182` | oklch(45.0% 0.147 324.1) | tailwind-v3 fuchsia-800 #86198F | 0.045 | tesseract ai-violet | 0.080 |
| ai light | gradient-text stop 3 | `#491E74` | oklch(34.7% 0.140 302.4) | untitled-ui primary-900 #42307D | 0.042 | tesseract ai-indigo | 0.104 |
| semantic light (info only) | success | `#047857` | oklch(50.8% 0.105 165.6) | tailwind-v3 emerald-700 #047857 | 0.000 | tesseract ai-card-2 | 0.250 |
| semantic light (info only) | success-solid | `#059669` | oklch(59.6% 0.127 163.2) | tailwind-v3 emerald-600 #059669 | 0.000 | tesseract ai-card-2 | 0.265 |
| semantic light (info only) | success-soft-foreground | `#047857` | oklch(50.8% 0.105 165.6) | tailwind-v3 emerald-700 #047857 | 0.000 | tesseract ai-card-2 | 0.250 |
| semantic light (info only) | warning | `#FBBF24` | oklch(83.7% 0.164 84.4) | tailwind-v3 amber-400 #FBBF24 | 0.000 | tesseract ai-card-1 | 0.300 |
| semantic light (info only) | warning-solid | `#B45309` | oklch(55.5% 0.146 49.0) | tailwind-v3 amber-700 #B45309 | 0.000 | tesseract ai-card-2 | 0.241 |
| semantic light (info only) | warning-soft-foreground | `#92400E` | oklch(47.3% 0.125 46.2) | tailwind-v3 amber-800 #92400E | 0.000 | tesseract ai-card-2 | 0.241 |
| semantic light (info only) | destructive | `#C8102E` | oklch(53.0% 0.207 22.3) | tailwind-v3 rose-700 #BE123C | 0.027 | tesseract ai-card-2 | 0.240 |
| semantic light (info only) | destructive-soft-foreground | `#C8102E` | oklch(53.0% 0.207 22.3) | tailwind-v3 rose-700 #BE123C | 0.027 | tesseract ai-card-2 | 0.240 |
| semantic light (info only) | info | `#3C3BB5` | oklch(43.7% 0.187 275.7) | tailwind-v3 indigo-700 #4338CA | 0.035 | tesseract ai-card-3 | 0.000 |
| semantic light (info only) | info-solid | `#6C6BDE` | oklch(58.7% 0.171 280.2) | radix iris-dark-10 #6E6ADE | 0.003 | tesseract ai-card-2 | 0.066 |
| semantic light (info only) | info-soft-foreground | `#3C3BB5` | oklch(43.7% 0.187 275.7) | tailwind-v3 indigo-700 #4338CA | 0.035 | tesseract ai-card-3 | 0.000 |
| ai dark | ai-fg | `#EEB7E8` | oklch(84.4% 0.090 330.0) | radix plum-6 #E9C2EC | 0.026 | tesseract ai-card-1 | 0.114 |
| ai dark | ai-solid | `#EE89CF` | oklch(75.9% 0.149 339.6) | radix pink-8 #DD93C2 | 0.043 | tesseract ai-card-1 | 0.053 |
| ai dark | ai-fill | `#85398C` | oklch(48.0% 0.150 324.2) | radix plum-11 #953EA3 | 0.048 | tesseract ai-violet | 0.080 |
| ai dark | ai-bg-subtle | `#371E37` | oklch(27.9% 0.056 327.0) | radix violet-dark-3 #291F43 | 0.036 | tesseract ai-indigo | 0.173 |
| ai dark | ai-border | `#663A67` | oklch(42.0% 0.090 326.2) | radix violet-dark-6 #473876 | 0.065 | tesseract ai-violet | 0.113 |
| ai dark | gradient stop 1 | `#F78DBD` | oklch(77.0% 0.139 352.3) | radix pink-8 #DD93C2 | 0.044 | tesseract ai-card-1 | 0.086 |
| ai dark | gradient stop 2 | `#EE89CF` | oklch(75.9% 0.149 339.6) | radix pink-8 #DD93C2 | 0.043 | tesseract ai-card-1 | 0.053 |
| ai dark | gradient stop 3 | `#BA9DD7` | oklch(74.2% 0.088 307.1) | radix plum-8 #CF91D8 | 0.042 | tesseract ai-card-1 | 0.085 |
| ai dark | gradient-text stop 1 | `#FEB0D1` | oklch(84.1% 0.099 352.4) | tailwind-v3 pink-300 #F9A8D4 | 0.024 | tesseract ai-card-1 | 0.125 |
| ai dark | gradient-text stop 2 | `#EEAFE4` | oklch(82.9% 0.100 332.1) | untitled-ui pink-300 #FAA7E0 | 0.025 | tesseract ai-card-1 | 0.098 |
| ai dark | gradient-text stop 3 | `#CEBAF5` | oklch(82.6% 0.084 300.1) | material-3 dark-primary #D0BCFF | 0.014 | tesseract ai-card-1 | 0.113 |
| semantic dark (info only) | success | `#067553` | oklch(49.9% 0.104 164.3) | tailwind-v3 emerald-700 #047857 | 0.010 | tesseract ai-card-3 | 0.253 |
| semantic dark (info only) | success-solid | `#60D8A7` | oklch(80.0% 0.130 163.9) | untitled-ui success-300 #75E0A7 | 0.030 | tesseract ai-card-1 | 0.292 |
| semantic dark (info only) | success-soft-foreground | `#89E4BB` | oklch(85.0% 0.106 163.7) | tailwind-v3 emerald-300 #6EE7B7 | 0.025 | tesseract ai-card-1 | 0.281 |
| semantic dark (info only) | warning | `#FCA942` | oklch(79.9% 0.150 68.0) | vercel-geist warning #F5A623 | 0.022 | tesseract ai-card-1 | 0.256 |
| semantic dark (info only) | warning-solid | `#F3AA36` | oklch(79.0% 0.150 74.0) | vercel-geist warning #F5A623 | 0.011 | tesseract ai-card-1 | 0.265 |
| semantic dark (info only) | warning-soft-foreground | `#F7C56D` | oklch(85.0% 0.120 80.1) | shadcn v3-chart-4 #E8C468 | 0.024 | tesseract ai-card-1 | 0.263 |
| semantic dark (info only) | destructive | `#AF283D` | oklch(50.0% 0.170 17.8) | tailwind-v3 rose-700 #BE123C | 0.031 | tesseract ai-card-2 | 0.211 |
| semantic dark (info only) | destructive-soft-foreground | `#FCABAF` | oklch(82.0% 0.096 16.1) | radix red-7 #F4A9AA | 0.015 | tesseract ai-card-1 | 0.148 |
| semantic dark (info only) | info | `#5255B6` | oklch(49.9% 0.150 278.1) | radix iris-dark-8 #5958B1 | 0.016 | tesseract ai-violet | 0.068 |
| semantic dark (info only) | info-solid | `#99A3F6` | oklch(74.0% 0.120 277.8) | radix iris-8 #9B9EF0 | 0.014 | tesseract ai-card-1 | 0.115 |
| semantic dark (info only) | info-soft-foreground | `#BBC3F8` | oklch(82.9% 0.075 277.9) | untitled-ui blue-dark-200 #B2CCFF | 0.024 | tesseract ai-card-1 | 0.140 |


---

# Jamun v2 (superseded by v3 for neutrals; semantic and AI layers carried into v3)

Status: v2, 7 Dec 2026. Built by `build-v2.mjs` on top of Jamun v1 (`build.mjs`). Board: `directions-v2.html`, screenshot `shots/jamun-v2.png` (light and dark side by side). Drop-in CSS: `palette.css` (v2; tokens changed since v1 carry a `/* v2 */` comment). v1 CSS is kept as `palette-jamun.css`.

## What v2 changes, in one screen

| Layer | v1 | v2 |
|---|---|---|
| Neutrals, dark surfaces | Khadi ink, espresso surfaces | **Unchanged.** No clash with Tesseract semantics; the only effect is that Tesseract's lighter text steps fail on the tinted hover surface, so fg moves one step darker (below) |
| Primary | Raya green-700 `#097028` | **Unchanged** |
| Semantic ramps | Invented sindoor, haldi, steel blue | **Tesseract ramps, verbatim**: success `#10B981` family, warning `#F59E0B` family, error `#E11D48` / `#C8102E` family, info = Tesseract blue `#4B4AD5` family (Tesseract's Alert maps info to blue-600 on blue-50; its Toast keeps info neutral ink, and so does Raya) |
| Semantic dark mode | Tuned sets | New tuned sets per Tesseract hue (Tesseract ships none): subtle, subtle-hover, border, fill, fill-hover, solid, fg |
| AI colour | Jamun berry solids, 2-stop berry to rose gradient | **Raya AI gradient**: berry > orchid > jamun-skin violet, 118deg, OKLCH, three stops inside the box; solids sit at the orchid midpoint (hue ~322 to 332) |
| AI tokens | fg, solid, bg-subtle, border, ring, fill, on-fill, gradient | Same names plus **`--ai-gradient-fill`**, **`--ai-gradient-text`**, `--ai-fill-hover` |
| Toasts | none | `--toast`, `--toast-foreground`, `--toast-border`, `--toast-{success,warning,destructive,info}-icon` (Tesseract pattern: dark ink, only the icon is coloured) |

Checks: **348 pairs, 0 fail** (WCAG 2.2 and APCA, both modes, every surface each token can sit on, every gradient stop treated as a solid). Worst colour-blind pair of dots: light brand/warning deuteranopia 0.046, dark ai/warning tritanopia 0.044 (dots always carry a word or glyph).

## Semantic mapping (Tesseract source, Raya deviations marked)

| Role | Tesseract | Raya v2 light | Why it differs |
|---|---|---|---|
| Success text | fg-success = success-700 `#047857` | success-700 `#047857` | same |
| Success fill (white text) | n/a | success-700 `#047857` | 600 is 3.8:1 with white |
| Success dot | n/a | success-600 `#059669` | colour-blind search |
| Warning text | fg-warning = warning-600 `#D97706` | **warning-800** `#92400E` | 600 is 3.19:1 on white; 700 is 4.26:1 on Raya's hover surface |
| Warning fill | n/a | warning-400 `#FBBF24` with **dark ink** `#28201B` | amber cannot carry white text |
| Warning dot | n/a | warning-700 `#B45309` | 500 and 600 fail 3:1 |
| Error text | fg-error = error-500 `#E11D48` | **error-600** `#C8102E` | 500 is 3.98:1 on Raya's hover surface |
| Destructive fill | --destructive `#C8102E` | `#C8102E` | same |
| Error dot | n/a | error-500 `#E11D48` | colour-blind search |
| Info text and fill | Alert: blue-600 `#3C3BB5` on blue-50 | `#3C3BB5` on `#EEEEFF`; fill `#3C3BB5` | same |
| Info toast | neutral ink, no blue | `#3B312C` with a neutral icon | same |
| Soft badge edge | border-* = 500 (field states) | `--*-line` = 200; `--*-border` = 500 kept for field validation | 500 is too loud around a pill |

Success and Raya green are now different hues (emerald 163 vs green 150), but still the same family: the v1 rule stands. A filled green surface is an action, success is a soft badge or a dot with a word.

## AI: Raya's own gradient

| Token | Light | Dark |
|---|---|---|
| `--ai-gradient` (1.5px strokes: Ask composer, AI card, AI action button) | `linear-gradient(118deg in oklch, #C0407C 0%, #A62D98 46%, #562972 100%)` | `linear-gradient(118deg in oklch, #F78DBD 0%, #EE89CF 46%, #BA9DD7 100%)` |
| `--ai-gradient-fill` (chips, draft band, count badge) | `linear-gradient(118deg in oklch, #FFF0F6 0%, #FCEDFD 46%, #F4F0FF 100%)` | `linear-gradient(118deg in oklch, #3D1F2D 0%, #381E36 46%, #2C213E 100%)` |
| `--ai-gradient-text` (short labels, 12px/700 and up) | `linear-gradient(100deg in oklch, #952F74 0%, #7B3182 46%, #491E74 100%)` | `linear-gradient(100deg in oklch, #FEB0D1 0%, #EEAFE4 46%, #CEBAF5 100%)` |

Reference, not copied: Tesseract `linear-gradient(91deg, #d565ea 3.04%, #673aac 66.74%, #1a1994 130.45%)`. Raya differs in every axis: berry start instead of pink, ends on a deep jamun-skin violet instead of indigo (indigo is Tesseract's info blue, so an AI stroke must never end there), 118deg instead of 91deg, OKLCH instead of sRGB, stops at 0/46/100 inside the box instead of 3/67/130. Every AI colour is at least 0.05 deltaE OK from every Tesseract AI colour (closest: ai-solid dark, 0.053 from tesseract ai-card-1).

| Solid token | Light | Dark |
|---|---|---|
| `--ai-fg` | `#823182` | `#EEB7E8` |
| `--ai-solid` | `#A62D98` | `#EE89CF` |
| `--ai-fill` | `#992594` | `#85398C` |
| `--ai-fill-hover` | `#792F80` | `#76317D` |
| `--ai-on-fill` | `#FFFFFF` | `#F0EAE6` |
| `--ai-bg-subtle` | `#FDEFFD` | `#371E37` |
| `--ai-bg-subtle-hover` | `#FAE5FA` | `#432542` |
| `--ai-border` | `#EDC5ED` | `#663A67` |
| `--ai-ring` | `#A62D98` | `#EE89CF` |

Why the solids moved off berry: Jamun berry (hue 340) sits 30 degrees from Tesseract's rose error (hue 18). Orchid (322 light, 332 dark) is 50 degrees from error and 45 from info blue, so the three never read as one. Berry stays as the gradient's first stop.

**Where the AI colour shows (the user's ask: AI-clickable and AI-representing elements carry it):**
- Suggestion chips: `--ai-gradient-fill` background, `--ai-border` edge, `--ai-fg` text, mark in `--ai-solid`.
- AI actions ("Draft with Raya", "Ask about this record"): secondary button with a 1.5px `--ai-gradient` stroke and `--ai-fg` label. A solid `--ai-fill` with `--ai-on-fill` is allowed for an AI-scoped confirm ("Apply 3 suggestions"). Primary approve stays green (audit 08 N1).
- Provenance tags ("Made by Raya"): `--ai-bg-subtle` pill, mark, label in `--ai-gradient-text`.
- Working marks: a ring in `--ai-gradient` (or the `--ai-solid` dot) next to the word "Working".
- AI cards and drafts: 1.5px `--ai-gradient` stroke, header band in `--ai-gradient-fill`, title in `--ai-gradient-text`; body stays plain `--foreground`.
- Never: confirmed data, navigation, status, charts, page tints, animated gradients (audit 08 N3 to N7 unchanged).

**Gradient text rule.** Only for labels of 12px/700 or larger, only on `--background`, `--card`, `--popover`, `--muted`, `--accent`, `--sidebar`, `--ai-bg-subtle` or the gradient fill (all checked per stop). The `.ai-gradient-text` helper in `palette.css` sets `color: var(--ai-fg)` first and only clips the gradient where `background-clip: text` is supported; forced-colors mode drops it.

## Detector (for information; semantic colours are exempt in v2)

- The Tesseract semantic ramps are themselves stock: success is Tailwind emerald exactly, warning is Tailwind amber exactly, error is Tailwind rose except `#C8102E` (0.027 from rose-700). Min distance across the semantic tokens: 0.000. That is the price of adopting the TatvaPractice semantics, and it is accepted.
- AI light: every solved stroke, text and solid colour clears 0.042 from the generic set; the pale wash and border tints do not (closest ai-bg-subtle 0.010).
- AI dark: strokes and solids clear 0.04; the pale text-gradient stops and `--ai-fg` are tints near Radix plum, Tailwind pink-300 and Material dark-primary (closest gradient-text stop 3 0.014).

## v2 tables (generated)

### Semantic tokens, Jamun v2 (light / dark; v2 marks a change from v1)

| Token | Light | Dark | |
|---|---|---|---|
| `--background` | `#FFFFFF` | `#1B1410` |  |
| `--foreground` | `#3B312C` | `#F0EAE6` |  |
| `--card` | `#FFFFFF` | `#211A16` |  |
| `--card-foreground` | `#3B312C` | `#F0EAE6` |  |
| `--popover` | `#FFFFFF` | `#27201C` |  |
| `--popover-foreground` | `#3B312C` | `#F0EAE6` |  |
| `--surface-raised` | `#FFFFFF` | `#2E2722` |  |
| `--surface-sunken` | `#FAF4F1` | `#160F0B` |  |
| `--muted` | `#FAF4F1` | `#211A16` |  |
| `--muted-foreground` | `#685B54` | `#C1B9B4` |  |
| `--accent` | `#F2EBE6` | `#2E2722` |  |
| `--accent-foreground` | `#3B312C` | `#F0EAE6` |  |
| `--secondary` | `#F2EBE6` | `#27201C` |  |
| `--secondary-foreground` | `#524640` | `#DBD4D0` |  |
| `--border` | `#E3DAD5` | `#38302C` |  |
| `--border-strong` | `#D1C7C1` | `#473F3A` |  |
| `--input` | `#D1C7C1` | `#473F3A` |  |
| `--control-line` | `#82746C` | `#A99D96` |  |
| `--foreground-subtle` | `#82746C` | `#A99D96` |  |
| `--sidebar` | `#FAF4F1` | `#160F0B` |  |
| `--sidebar-foreground` | `#524640` | `#DBD4D0` |  |
| `--sidebar-accent` | `#F2EBE6` | `#27201C` |  |
| `--sidebar-accent-foreground` | `#28201B` | `#F0EAE6` |  |
| `--sidebar-border` | `#E3DAD5` | `#2E2722` |  |
| `--surface-inverse` | `#3B312C` | `#F0EAE6` |  |
| `--surface-inverse-foreground` | `#FAF4F1` | `#1B1410` |  |
| `--overlay` | `rgb(40 32 27 / 0.4)` | `rgb(22 15 11 / 0.64)` |  |
| `--success` | `#047857` | `#067553` | v2 |
| `--success-foreground` | `#FFFFFF` | `#F0EAE6` |  |
| `--success-hover` | `#065F46` | `#006748` | v2 |
| `--success-solid` | `#059669` | `#60D8A7` | v2 |
| `--success-soft` | `#ECFDF5` | `#0E2E21` | v2 |
| `--success-soft-foreground` | `#047857` | `#89E4BB` | v2 |
| `--success-line` | `#A7F3D0` | `#18573F` | v2 |
| `--success-ring` | `#059669` | `#60D8A7` | v2 |
| `--warning` | `#FBBF24` | `#FCA942` | v2 |
| `--warning-foreground` | `#28201B` | `#160F0B` |  |
| `--warning-hover` | `#FCD34D` | `#FFC07A` | v2 |
| `--warning-solid` | `#B45309` | `#F3AA36` | v2 |
| `--warning-soft` | `#FFFBEB` | `#35220C` | v2 |
| `--warning-soft-foreground` | `#92400E` | `#F7C56D` | v2 |
| `--warning-line` | `#FDE68A` | `#664111` | v2 |
| `--warning-ring` | `#D97706` | `#F3AA36` | v2 |
| `--info` | `#3C3BB5` | `#5255B6` | v2 |
| `--info-foreground` | `#FFFFFF` | `#F0EAE6` |  |
| `--info-hover` | `#2E2D96` | `#4648A7` | v2 |
| `--info-solid` | `#6C6BDE` | `#99A3F6` | v2 |
| `--info-soft` | `#EEEEFF` | `#202344` | v2 |
| `--info-soft-foreground` | `#3C3BB5` | `#BBC3F8` | v2 |
| `--info-line` | `#B5B4F2` | `#3F437F` | v2 |
| `--info-ring` | `#4B4AD5` | `#99A3F6` | v2 |
| `--destructive` | `#C8102E` | `#AF283D` | v2 |
| `--destructive-foreground` | `#FFFFFF` | `#F0EAE6` |  |
| `--destructive-hover` | `#9F1239` | `#9F1430` | v2 |
| `--destructive-solid` | `#E11D48` | `#F0767E` | v2 |
| `--destructive-soft` | `#FFF1F2` | `#3F191C` | v2 |
| `--destructive-soft-foreground` | `#C8102E` | `#FCABAF` | v2 |
| `--destructive-line` | `#FECDD3` | `#773035` | v2 |
| `--destructive-ring` | `#E11D48` | `#F0767E` | v2 |
| `--primary` | `#097028` | `#0D762F` |  |
| `--primary-foreground` | `#FFFFFF` | `#F0EAE6` |  |
| `--primary-hover` | `#075B22` | `#458450` |  |
| `--ring` | `#097028` | `#7BCA93` |  |
| `--sidebar-primary` | `#097028` | `#0D762F` |  |
| `--sidebar-primary-foreground` | `#FFFFFF` | `#F0EAE6` |  |
| `--sidebar-ring` | `#097028` | `#7BCA93` |  |
| `--brand` | `#04B049` | `#7BCA93` |  |
| `--brand-solid` | `#098630` | `#7BCA93` | v2 |
| `--brand-fg` | `#097028` | `#95E3A8` |  |
| `--brand-soft` | `#E7FCED` | `#142C1A` |  |
| `--brand-line` | `#A3F1B0` | `#2C4F31` |  |
| `--ai-fg` | `#823182` | `#EEB7E8` | v2 |
| `--ai-solid` | `#A62D98` | `#EE89CF` | v2 |
| `--ai-fill` | `#992594` | `#85398C` | v2 |
| `--ai-on-fill` | `#FFFFFF` | `#F0EAE6` |  |
| `--ai-bg-subtle` | `#FDEFFD` | `#371E37` | v2 |
| `--ai-bg-subtle-hover` | `#FAE5FA` | `#432542` | v2 |
| `--ai-border` | `#EDC5ED` | `#663A67` | v2 |
| `--ai-ring` | `#A62D98` | `#EE89CF` | v2 |
| `--ai-gradient` | `linear-gradient(118deg in oklch, #C0407C 0%, #A62D98 46%, #562972 100%)` | `linear-gradient(118deg in oklch, #F78DBD 0%, #EE89CF 46%, #BA9DD7 100%)` | v2 |
| `--state-ready` | `#098630` | `#7BCA93` | v2 |
| `--state-working` | `#A62D98` | `#EE89CF` | v2 |
| `--state-needs-you` | `#B45309` | `#F3AA36` | v2 |
| `--state-done` | `#059669` | `#60D8A7` | v2 |
| `--state-paused` | `#82746C` | `#A99D96` |  |
| `--state-failed` | `#E11D48` | `#F0767E` | v2 |
| `--chart-1` | `#097028` | `#7BCA93` |  |
| `--chart-2` | `#356288` | `#9FB9DE` |  |
| `--chart-3` | `#947100` | `#F1CB8C` |  |
| `--chart-4` | `#2C686D` | `#A7CECF` |  |
| `--chart-5` | `#724639` | `#D9A7A0` |  |
| `--chart-6` | `#775997` | `#AA8ED1` |  |
| `--chart-7` | `#889453` | `#CBD596` |  |
| `--chart-8` | `#5487A7` | `#87B9D7` |  |
| `--success-border` | `#10B981` | `#60D8A7` | v2 |
| `--warning-border` | `#F59E0B` | `#F3AA36` | v2 |
| `--destructive-border` | `#E11D48` | `#F0767E` | v2 |
| `--info-border` | `#4B4AD5` | `#99A3F6` | v2 |
| `--toast` | `#3B312C` | `#38302C` | v2 |
| `--toast-foreground` | `#FAF4F1` | `#F0EAE6` | v2 |
| `--toast-border` | `#3B312C` | `#473F3A` | v2 |
| `--toast-success-icon` | `#34D399` | `#60D8A7` | v2 |
| `--toast-warning-icon` | `#FBBF24` | `#F3AA36` | v2 |
| `--toast-destructive-icon` | `#FDA4AF` | `#FCABAF` | v2 |
| `--toast-info-icon` | `#FAF4F1` | `#F0EAE6` | v2 |
| `--ai-fill-hover` | `#792F80` | `#76317D` | v2 |
| `--ai-gradient-fill` | `linear-gradient(118deg in oklch, #FFF0F6 0%, #FCEDFD 46%, #F4F0FF 100%)` | `linear-gradient(118deg in oklch, #3D1F2D 0%, #381E36 46%, #2C213E 100%)` | v2 |
| `--ai-gradient-text` | `linear-gradient(100deg in oklch, #952F74 0%, #7B3182 46%, #491E74 100%)` | `linear-gradient(100deg in oklch, #FEB0D1 0%, #EEAFE4 46%, #CEBAF5 100%)` | v2 |

### Dark-mode semantic sets (tuned, not inverted)

| Hue | subtle | subtle-hover | border | fill | fill-hover | solid | fg |
|---|---|---|---|---|---|---|---|
| success | `#0E2E21` | `#0F3728` | `#18573F` | `#067553` | `#006748` | `#60D8A7` | `#89E4BB` |
| warning | `#35220C` | `#41290D` | `#664111` | `#FCA942` | `#FFC07A` | `#F3AA36` | `#F7C56D` |
| error | `#3F191C` | `#4D1E21` | `#773035` | `#AF283D` | `#9F1430` | `#F0767E` | `#FCABAF` |
| info | `#202344` | `#272A52` | `#3F437F` | `#5255B6` | `#4648A7` | `#99A3F6` | `#BBC3F8` |

### Contrast, v2 tokens (WCAG 2.x and APCA Lc)

Targets: body 4.5:1 and Lc 75; labels and hue text 4.5:1 and Lc 60; non-text 3:1 and Lc 45. Every gradient stop is checked as if it were a solid.

| Mode | Foreground | On | Role | WCAG | APCA Lc | Pass |
|---|---|---|---|---|---|---|
| light | `foreground` #3B312C | `background` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `foreground` #3B312C | `card` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `foreground` #3B312C | `popover` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `foreground` #3B312C | `muted` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `foreground` #3B312C | `accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `foreground` #3B312C | `sidebar` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `foreground` #3B312C | `sidebar-accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `muted-foreground` #685B54 | `background` #FFFFFF | label | 6.54 | 82.4 | yes |
| light | `muted-foreground` #685B54 | `card` #FFFFFF | label | 6.54 | 82.4 | yes |
| light | `muted-foreground` #685B54 | `popover` #FFFFFF | label | 6.54 | 82.4 | yes |
| light | `muted-foreground` #685B54 | `muted` #FAF4F1 | label | 6.00 | 76.5 | yes |
| light | `muted-foreground` #685B54 | `accent` #F2EBE6 | label | 5.54 | 71.2 | yes |
| light | `muted-foreground` #685B54 | `sidebar` #FAF4F1 | label | 6.00 | 76.5 | yes |
| light | `muted-foreground` #685B54 | `sidebar-accent` #F2EBE6 | label | 5.54 | 71.2 | yes |
| light | `success-soft-foreground` #047857 | `background` #FFFFFF | label | 5.48 | 76.8 | yes |
| light | `success-soft-foreground` #047857 | `card` #FFFFFF | label | 5.48 | 76.8 | yes |
| light | `success-soft-foreground` #047857 | `popover` #FFFFFF | label | 5.48 | 76.8 | yes |
| light | `success-soft-foreground` #047857 | `muted` #FAF4F1 | label | 5.03 | 70.9 | yes |
| light | `success-soft-foreground` #047857 | `accent` #F2EBE6 | label | 4.65 | 65.7 | yes |
| light | `success-soft-foreground` #047857 | `sidebar` #FAF4F1 | label | 5.03 | 70.9 | yes |
| light | `success-soft-foreground` #047857 | `sidebar-accent` #F2EBE6 | label | 4.65 | 65.7 | yes |
| light | `success-soft-foreground` #047857 | `success-soft` #ECFDF5 | label | 5.21 | 73.2 | yes |
| light | `success-foreground` #FFFFFF | `success` #047857 | label | 5.48 | 82.2 | yes |
| light | `success-foreground` #FFFFFF | `success-hover` #065F46 | label | 7.68 | 91.0 | yes |
| light | `success-solid` #059669 | `background` #FFFFFF | ui | 3.77 | 64.6 | yes |
| light | `success-solid` #059669 | `card` #FFFFFF | ui | 3.77 | 64.6 | yes |
| light | `success-solid` #059669 | `popover` #FFFFFF | ui | 3.77 | 64.6 | yes |
| light | `success-solid` #059669 | `muted` #FAF4F1 | ui | 3.46 | 58.7 | yes |
| light | `success-solid` #059669 | `accent` #F2EBE6 | ui | 3.19 | 53.5 | yes |
| light | `success-solid` #059669 | `sidebar` #FAF4F1 | ui | 3.46 | 58.7 | yes |
| light | `success-solid` #059669 | `sidebar-accent` #F2EBE6 | ui | 3.19 | 53.5 | yes |
| light | `success-solid` #059669 | `success-soft` #ECFDF5 | ui | 3.58 | 61.0 | yes |
| light | `warning-soft-foreground` #92400E | `background` #FFFFFF | label | 7.09 | 83.9 | yes |
| light | `warning-soft-foreground` #92400E | `card` #FFFFFF | label | 7.09 | 83.9 | yes |
| light | `warning-soft-foreground` #92400E | `popover` #FFFFFF | label | 7.09 | 83.9 | yes |
| light | `warning-soft-foreground` #92400E | `muted` #FAF4F1 | label | 6.51 | 78.0 | yes |
| light | `warning-soft-foreground` #92400E | `accent` #F2EBE6 | label | 6.01 | 72.8 | yes |
| light | `warning-soft-foreground` #92400E | `sidebar` #FAF4F1 | label | 6.51 | 78.0 | yes |
| light | `warning-soft-foreground` #92400E | `sidebar-accent` #F2EBE6 | label | 6.01 | 72.8 | yes |
| light | `warning-soft-foreground` #92400E | `warning-soft` #FFFBEB | label | 6.84 | 81.4 | yes |
| light | `warning-foreground` #28201B | `warning` #FBBF24 | label | 9.58 | 71.6 | yes |
| light | `warning-foreground` #28201B | `warning-hover` #FCD34D | label | 11.10 | 79.6 | yes |
| light | `warning-solid` #B45309 | `background` #FFFFFF | ui | 5.02 | 74.0 | yes |
| light | `warning-solid` #B45309 | `card` #FFFFFF | ui | 5.02 | 74.0 | yes |
| light | `warning-solid` #B45309 | `popover` #FFFFFF | ui | 5.02 | 74.0 | yes |
| light | `warning-solid` #B45309 | `muted` #FAF4F1 | ui | 4.61 | 68.1 | yes |
| light | `warning-solid` #B45309 | `accent` #F2EBE6 | ui | 4.26 | 62.9 | yes |
| light | `warning-solid` #B45309 | `sidebar` #FAF4F1 | ui | 4.61 | 68.1 | yes |
| light | `warning-solid` #B45309 | `sidebar-accent` #F2EBE6 | ui | 4.26 | 62.9 | yes |
| light | `warning-solid` #B45309 | `warning-soft` #FFFBEB | ui | 4.84 | 71.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `background` #FFFFFF | label | 8.45 | 88.4 | yes |
| light | `info-soft-foreground` #3C3BB5 | `card` #FFFFFF | label | 8.45 | 88.4 | yes |
| light | `info-soft-foreground` #3C3BB5 | `popover` #FFFFFF | label | 8.45 | 88.4 | yes |
| light | `info-soft-foreground` #3C3BB5 | `muted` #FAF4F1 | label | 7.76 | 82.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `accent` #F2EBE6 | label | 7.16 | 77.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `sidebar` #FAF4F1 | label | 7.76 | 82.5 | yes |
| light | `info-soft-foreground` #3C3BB5 | `sidebar-accent` #F2EBE6 | label | 7.16 | 77.3 | yes |
| light | `info-soft-foreground` #3C3BB5 | `info-soft` #EEEEFF | label | 7.37 | 79.1 | yes |
| light | `info-foreground` #FFFFFF | `info` #3C3BB5 | label | 8.45 | 93.1 | yes |
| light | `info-foreground` #FFFFFF | `info-hover` #2E2D96 | label | 10.87 | 98.4 | yes |
| light | `info-solid` #6C6BDE | `background` #FFFFFF | ui | 4.38 | 70.1 | yes |
| light | `info-solid` #6C6BDE | `card` #FFFFFF | ui | 4.38 | 70.1 | yes |
| light | `info-solid` #6C6BDE | `popover` #FFFFFF | ui | 4.38 | 70.1 | yes |
| light | `info-solid` #6C6BDE | `muted` #FAF4F1 | ui | 4.02 | 64.2 | yes |
| light | `info-solid` #6C6BDE | `accent` #F2EBE6 | ui | 3.71 | 58.9 | yes |
| light | `info-solid` #6C6BDE | `sidebar` #FAF4F1 | ui | 4.02 | 64.2 | yes |
| light | `info-solid` #6C6BDE | `sidebar-accent` #F2EBE6 | ui | 3.71 | 58.9 | yes |
| light | `info-solid` #6C6BDE | `info-soft` #EEEEFF | ui | 3.82 | 60.7 | yes |
| light | `destructive-soft-foreground` #C8102E | `background` #FFFFFF | label | 5.88 | 77.1 | yes |
| light | `destructive-soft-foreground` #C8102E | `card` #FFFFFF | label | 5.88 | 77.1 | yes |
| light | `destructive-soft-foreground` #C8102E | `popover` #FFFFFF | label | 5.88 | 77.1 | yes |
| light | `destructive-soft-foreground` #C8102E | `muted` #FAF4F1 | label | 5.40 | 71.2 | yes |
| light | `destructive-soft-foreground` #C8102E | `accent` #F2EBE6 | label | 4.99 | 65.9 | yes |
| light | `destructive-soft-foreground` #C8102E | `sidebar` #FAF4F1 | label | 5.40 | 71.2 | yes |
| light | `destructive-soft-foreground` #C8102E | `sidebar-accent` #F2EBE6 | label | 4.99 | 65.9 | yes |
| light | `destructive-soft-foreground` #C8102E | `destructive-soft` #FFF1F2 | label | 5.36 | 70.6 | yes |
| light | `destructive-foreground` #FFFFFF | `destructive` #C8102E | label | 5.88 | 82.4 | yes |
| light | `destructive-foreground` #FFFFFF | `destructive-hover` #9F1239 | label | 8.02 | 90.7 | yes |
| light | `destructive-solid` #E11D48 | `background` #FFFFFF | ui | 4.70 | 70.5 | yes |
| light | `destructive-solid` #E11D48 | `card` #FFFFFF | ui | 4.70 | 70.5 | yes |
| light | `destructive-solid` #E11D48 | `popover` #FFFFFF | ui | 4.70 | 70.5 | yes |
| light | `destructive-solid` #E11D48 | `muted` #FAF4F1 | ui | 4.31 | 64.6 | yes |
| light | `destructive-solid` #E11D48 | `accent` #F2EBE6 | ui | 3.98 | 59.3 | yes |
| light | `destructive-solid` #E11D48 | `sidebar` #FAF4F1 | ui | 4.31 | 64.6 | yes |
| light | `destructive-solid` #E11D48 | `sidebar-accent` #F2EBE6 | ui | 3.98 | 59.3 | yes |
| light | `destructive-solid` #E11D48 | `destructive-soft` #FFF1F2 | ui | 4.28 | 64.0 | yes |
| light | `toast-foreground` #FAF4F1 | `toast` #3B312C | label | 11.60 | 95.5 | yes |
| light | `toast-success-icon` #34D399 | `toast` #3B312C | ui | 6.57 | 60.3 | yes |
| light | `toast-warning-icon` #FBBF24 | `toast` #3B312C | ui | 7.57 | 67.8 | yes |
| light | `toast-destructive-icon` #FDA4AF | `toast` #3B312C | ui | 6.68 | 60.9 | yes |
| light | `toast-info-icon` #FAF4F1 | `toast` #3B312C | ui | 11.60 | 95.5 | yes |
| light | `ai-fg` #823182 | `background` #FFFFFF | label | 7.75 | 86.2 | yes |
| light | `ai-fg` #823182 | `card` #FFFFFF | label | 7.75 | 86.2 | yes |
| light | `ai-fg` #823182 | `popover` #FFFFFF | label | 7.75 | 86.2 | yes |
| light | `ai-fg` #823182 | `muted` #FAF4F1 | label | 7.11 | 80.3 | yes |
| light | `ai-fg` #823182 | `accent` #F2EBE6 | label | 6.57 | 75.0 | yes |
| light | `ai-fg` #823182 | `sidebar` #FAF4F1 | label | 7.11 | 80.3 | yes |
| light | `ai-fg` #823182 | `sidebar-accent` #F2EBE6 | label | 6.57 | 75.0 | yes |
| light | `ai-fg` #823182 | `ai-bg-subtle` #FDEFFD | label | 6.99 | 79.1 | yes |
| light | `ai-fg` #823182 | `ai-bg-subtle-hover` #FAE5FA | label | 6.51 | 74.5 | yes |
| light | `ai-fg` #823182 | `ai-gradient-fill stop 1` #FFF0F6 | label | 7.03 | 79.5 | yes |
| light | `ai-fg` #823182 | `ai-gradient-fill stop 2` #FCEDFD | label | 6.89 | 78.2 | yes |
| light | `ai-fg` #823182 | `ai-gradient-fill stop 3` #F4F0FF | label | 6.92 | 78.5 | yes |
| light | `ai-on-fill` #FFFFFF | `ai-fill` #992594 | label | 6.89 | 87.7 | yes |
| light | `ai-on-fill` #FFFFFF | `ai-fill-hover` #792F80 | label | 8.30 | 92.7 | yes |
| light | `ai-solid` #A62D98 | `background` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-solid` #A62D98 | `card` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-solid` #A62D98 | `popover` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-solid` #A62D98 | `muted` #FAF4F1 | ui | 5.59 | 73.3 | yes |
| light | `ai-solid` #A62D98 | `accent` #F2EBE6 | ui | 5.16 | 68.1 | yes |
| light | `ai-solid` #A62D98 | `sidebar` #FAF4F1 | ui | 5.59 | 73.3 | yes |
| light | `ai-solid` #A62D98 | `sidebar-accent` #F2EBE6 | ui | 5.16 | 68.1 | yes |
| light | `ai-solid` #A62D98 | `ai-bg-subtle` #FDEFFD | ui | 5.49 | 72.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `background` #FFFFFF | ui | 4.92 | 73.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `card` #FFFFFF | ui | 4.92 | 73.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `popover` #FFFFFF | ui | 4.92 | 73.2 | yes |
| light | `ai-gradient stop 1` #C0407C | `muted` #FAF4F1 | ui | 4.52 | 67.3 | yes |
| light | `ai-gradient stop 1` #C0407C | `accent` #F2EBE6 | ui | 4.17 | 62.0 | yes |
| light | `ai-gradient stop 1` #C0407C | `sidebar` #FAF4F1 | ui | 4.52 | 67.3 | yes |
| light | `ai-gradient stop 1` #C0407C | `sidebar-accent` #F2EBE6 | ui | 4.17 | 62.0 | yes |
| light | `ai-gradient stop 2` #A62D98 | `background` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `card` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `popover` #FFFFFF | ui | 6.09 | 79.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `muted` #FAF4F1 | ui | 5.59 | 73.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `accent` #F2EBE6 | ui | 5.16 | 68.1 | yes |
| light | `ai-gradient stop 2` #A62D98 | `sidebar` #FAF4F1 | ui | 5.59 | 73.3 | yes |
| light | `ai-gradient stop 2` #A62D98 | `sidebar-accent` #F2EBE6 | ui | 5.16 | 68.1 | yes |
| light | `ai-gradient stop 3` #562972 | `background` #FFFFFF | ui | 10.74 | 94.4 | yes |
| light | `ai-gradient stop 3` #562972 | `card` #FFFFFF | ui | 10.74 | 94.4 | yes |
| light | `ai-gradient stop 3` #562972 | `popover` #FFFFFF | ui | 10.74 | 94.4 | yes |
| light | `ai-gradient stop 3` #562972 | `muted` #FAF4F1 | ui | 9.86 | 88.5 | yes |
| light | `ai-gradient stop 3` #562972 | `accent` #F2EBE6 | ui | 9.10 | 83.3 | yes |
| light | `ai-gradient stop 3` #562972 | `sidebar` #FAF4F1 | ui | 9.86 | 88.5 | yes |
| light | `ai-gradient stop 3` #562972 | `sidebar-accent` #F2EBE6 | ui | 9.10 | 83.3 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `background` #FFFFFF | label | 7.15 | 83.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `card` #FFFFFF | label | 7.15 | 83.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `popover` #FFFFFF | label | 7.15 | 83.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `muted` #FAF4F1 | label | 6.56 | 78.0 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `accent` #F2EBE6 | label | 6.06 | 72.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `sidebar` #FAF4F1 | label | 6.56 | 78.0 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `sidebar-accent` #F2EBE6 | label | 6.06 | 72.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-bg-subtle` #FDEFFD | label | 6.45 | 76.8 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-gradient-fill stop 1` #FFF0F6 | label | 6.49 | 77.2 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-gradient-fill stop 2` #FCEDFD | label | 6.36 | 75.9 | yes |
| light | `ai-gradient-text stop 1` #952F74 | `ai-gradient-fill stop 3` #F4F0FF | label | 6.39 | 76.2 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `background` #FFFFFF | label | 8.06 | 87.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `card` #FFFFFF | label | 8.06 | 87.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `popover` #FFFFFF | label | 8.06 | 87.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `muted` #FAF4F1 | label | 7.40 | 81.4 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `accent` #F2EBE6 | label | 6.84 | 76.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `sidebar` #FAF4F1 | label | 7.40 | 81.4 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `sidebar-accent` #F2EBE6 | label | 6.84 | 76.1 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-bg-subtle` #FDEFFD | label | 7.27 | 80.2 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-gradient-fill stop 1` #FFF0F6 | label | 7.31 | 80.6 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-gradient-fill stop 2` #FCEDFD | label | 7.17 | 79.3 | yes |
| light | `ai-gradient-text stop 2` #7B3182 | `ai-gradient-fill stop 3` #F4F0FF | label | 7.20 | 79.6 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `background` #FFFFFF | label | 12.20 | 97.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `card` #FFFFFF | label | 12.20 | 97.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `popover` #FFFFFF | label | 12.20 | 97.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `muted` #FAF4F1 | label | 11.20 | 91.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `accent` #F2EBE6 | label | 10.34 | 86.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `sidebar` #FAF4F1 | label | 11.20 | 91.2 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `sidebar-accent` #F2EBE6 | label | 10.34 | 86.0 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-bg-subtle` #FDEFFD | label | 11.00 | 90.1 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-gradient-fill stop 1` #FFF0F6 | label | 11.07 | 90.4 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-gradient-fill stop 2` #FCEDFD | label | 10.85 | 89.1 | yes |
| light | `ai-gradient-text stop 3` #491E74 | `ai-gradient-fill stop 3` #F4F0FF | label | 10.90 | 89.4 | yes |
| light | `ring` #097028 | `background` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `card` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `popover` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `muted` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `ring` #097028 | `accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `ring` #097028 | `sidebar` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `ring` #097028 | `sidebar-accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| dark | `foreground` #F0EAE6 | `background` #1B1410 | body | 15.26 | 94.0 | yes |
| dark | `foreground` #F0EAE6 | `card` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `foreground` #F0EAE6 | `popover` #27201C | body | 13.45 | 92.5 | yes |
| dark | `foreground` #F0EAE6 | `muted` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `foreground` #F0EAE6 | `accent` #2E2722 | body | 12.32 | 91.3 | yes |
| dark | `foreground` #F0EAE6 | `sidebar` #160F0B | body | 15.91 | 94.4 | yes |
| dark | `foreground` #F0EAE6 | `sidebar-accent` #27201C | body | 13.45 | 92.5 | yes |
| dark | `muted-foreground` #C1B9B4 | `background` #1B1410 | label | 9.41 | 64.5 | yes |
| dark | `muted-foreground` #C1B9B4 | `card` #211A16 | label | 8.88 | 63.9 | yes |
| dark | `muted-foreground` #C1B9B4 | `popover` #27201C | label | 8.30 | 63.1 | yes |
| dark | `muted-foreground` #C1B9B4 | `muted` #211A16 | label | 8.88 | 63.9 | yes |
| dark | `muted-foreground` #C1B9B4 | `accent` #2E2722 | label | 7.60 | 61.9 | yes |
| dark | `muted-foreground` #C1B9B4 | `sidebar` #160F0B | label | 9.81 | 64.9 | yes |
| dark | `muted-foreground` #C1B9B4 | `sidebar-accent` #27201C | label | 8.30 | 63.1 | yes |
| dark | `success-soft-foreground` #89E4BB | `background` #1B1410 | label | 12.02 | 78.5 | yes |
| dark | `success-soft-foreground` #89E4BB | `card` #211A16 | label | 11.34 | 77.9 | yes |
| dark | `success-soft-foreground` #89E4BB | `popover` #27201C | label | 10.60 | 77.1 | yes |
| dark | `success-soft-foreground` #89E4BB | `muted` #211A16 | label | 11.34 | 77.9 | yes |
| dark | `success-soft-foreground` #89E4BB | `accent` #2E2722 | label | 9.71 | 75.9 | yes |
| dark | `success-soft-foreground` #89E4BB | `sidebar` #160F0B | label | 12.53 | 78.9 | yes |
| dark | `success-soft-foreground` #89E4BB | `sidebar-accent` #27201C | label | 10.60 | 77.1 | yes |
| dark | `success-soft-foreground` #89E4BB | `success-soft` #0E2E21 | label | 9.70 | 75.7 | yes |
| dark | `success-foreground` #F0EAE6 | `success` #067553 | label | 4.79 | 70.3 | yes |
| dark | `success-foreground` #F0EAE6 | `success-hover` #006748 | label | 5.81 | 75.4 | yes |
| dark | `success-solid` #60D8A7 | `background` #1B1410 | ui | 10.29 | 69.6 | yes |
| dark | `success-solid` #60D8A7 | `card` #211A16 | ui | 9.70 | 69.0 | yes |
| dark | `success-solid` #60D8A7 | `popover` #27201C | ui | 9.07 | 68.2 | yes |
| dark | `success-solid` #60D8A7 | `muted` #211A16 | ui | 9.70 | 69.0 | yes |
| dark | `success-solid` #60D8A7 | `accent` #2E2722 | ui | 8.31 | 67.0 | yes |
| dark | `success-solid` #60D8A7 | `sidebar` #160F0B | ui | 10.73 | 70.0 | yes |
| dark | `success-solid` #60D8A7 | `sidebar-accent` #27201C | ui | 9.07 | 68.2 | yes |
| dark | `success-solid` #60D8A7 | `success-soft` #0E2E21 | ui | 8.30 | 66.8 | yes |
| dark | `warning-soft-foreground` #F7C56D | `background` #1B1410 | label | 11.40 | 75.3 | yes |
| dark | `warning-soft-foreground` #F7C56D | `card` #211A16 | label | 10.75 | 74.7 | yes |
| dark | `warning-soft-foreground` #F7C56D | `popover` #27201C | label | 10.05 | 73.9 | yes |
| dark | `warning-soft-foreground` #F7C56D | `muted` #211A16 | label | 10.75 | 74.7 | yes |
| dark | `warning-soft-foreground` #F7C56D | `accent` #2E2722 | label | 9.21 | 72.7 | yes |
| dark | `warning-soft-foreground` #F7C56D | `sidebar` #160F0B | label | 11.89 | 75.7 | yes |
| dark | `warning-soft-foreground` #F7C56D | `sidebar-accent` #27201C | label | 10.05 | 73.9 | yes |
| dark | `warning-soft-foreground` #F7C56D | `warning-soft` #35220C | label | 9.50 | 73.0 | yes |
| dark | `warning-foreground` #160F0B | `warning` #FCA942 | label | 9.84 | 66.6 | yes |
| dark | `warning-foreground` #160F0B | `warning-hover` #FFC07A | label | 11.81 | 76.0 | yes |
| dark | `warning-solid` #F3AA36 | `background` #1B1410 | ui | 9.20 | 63.6 | yes |
| dark | `warning-solid` #F3AA36 | `card` #211A16 | ui | 8.67 | 62.9 | yes |
| dark | `warning-solid` #F3AA36 | `popover` #27201C | ui | 8.10 | 62.1 | yes |
| dark | `warning-solid` #F3AA36 | `muted` #211A16 | ui | 8.67 | 62.9 | yes |
| dark | `warning-solid` #F3AA36 | `accent` #2E2722 | ui | 7.43 | 60.9 | yes |
| dark | `warning-solid` #F3AA36 | `sidebar` #160F0B | ui | 9.59 | 64.0 | yes |
| dark | `warning-solid` #F3AA36 | `sidebar-accent` #27201C | ui | 8.10 | 62.1 | yes |
| dark | `warning-solid` #F3AA36 | `warning-soft` #35220C | ui | 7.66 | 61.3 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `background` #1B1410 | label | 10.64 | 71.2 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `card` #211A16 | label | 10.03 | 70.5 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `popover` #27201C | label | 9.37 | 69.7 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `muted` #211A16 | label | 10.03 | 70.5 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `accent` #2E2722 | label | 8.59 | 68.5 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `sidebar` #160F0B | label | 11.09 | 71.6 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `sidebar-accent` #27201C | label | 9.37 | 69.7 | yes |
| dark | `info-soft-foreground` #BBC3F8 | `info-soft` #202344 | label | 8.86 | 68.9 | yes |
| dark | `info-foreground` #F0EAE6 | `info` #5255B6 | label | 5.28 | 73.2 | yes |
| dark | `info-foreground` #F0EAE6 | `info-hover` #4648A7 | label | 6.42 | 78.0 | yes |
| dark | `info-solid` #99A3F6 | `background` #1B1410 | ui | 7.73 | 54.9 | yes |
| dark | `info-solid` #99A3F6 | `card` #211A16 | ui | 7.29 | 54.2 | yes |
| dark | `info-solid` #99A3F6 | `popover` #27201C | ui | 6.81 | 53.4 | yes |
| dark | `info-solid` #99A3F6 | `muted` #211A16 | ui | 7.29 | 54.2 | yes |
| dark | `info-solid` #99A3F6 | `accent` #2E2722 | ui | 6.24 | 52.2 | yes |
| dark | `info-solid` #99A3F6 | `sidebar` #160F0B | ui | 8.06 | 55.3 | yes |
| dark | `info-solid` #99A3F6 | `sidebar-accent` #27201C | ui | 6.81 | 53.4 | yes |
| dark | `info-solid` #99A3F6 | `info-soft` #202344 | ui | 6.44 | 52.6 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `background` #1B1410 | label | 10.04 | 68.1 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `card` #211A16 | label | 9.46 | 67.5 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `popover` #27201C | label | 8.84 | 66.6 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `muted` #211A16 | label | 9.46 | 67.5 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `accent` #2E2722 | label | 8.10 | 65.5 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `sidebar` #160F0B | label | 10.46 | 68.5 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `sidebar-accent` #27201C | label | 8.84 | 66.6 | yes |
| dark | `destructive-soft-foreground` #FCABAF | `destructive-soft` #3F191C | label | 8.47 | 65.9 | yes |
| dark | `destructive-foreground` #F0EAE6 | `destructive` #AF283D | label | 5.52 | 73.3 | yes |
| dark | `destructive-foreground` #F0EAE6 | `destructive-hover` #9F1430 | label | 6.73 | 77.8 | yes |
| dark | `destructive-solid` #F0767E | `background` #1B1410 | ui | 6.58 | 48.1 | yes |
| dark | `destructive-solid` #F0767E | `card` #211A16 | ui | 6.21 | 47.5 | yes |
| dark | `destructive-solid` #F0767E | `popover` #27201C | ui | 5.80 | 46.7 | yes |
| dark | `destructive-solid` #F0767E | `muted` #211A16 | ui | 6.21 | 47.5 | yes |
| dark | `destructive-solid` #F0767E | `accent` #2E2722 | ui | 5.32 | 45.5 | yes |
| dark | `destructive-solid` #F0767E | `sidebar` #160F0B | ui | 6.86 | 48.5 | yes |
| dark | `destructive-solid` #F0767E | `sidebar-accent` #27201C | ui | 5.80 | 46.7 | yes |
| dark | `destructive-solid` #F0767E | `destructive-soft` #3F191C | ui | 5.56 | 45.9 | yes |
| dark | `toast-foreground` #F0EAE6 | `toast` #38302C | label | 10.83 | 89.3 | yes |
| dark | `toast-success-icon` #60D8A7 | `toast` #38302C | ui | 7.30 | 65.0 | yes |
| dark | `toast-warning-icon` #F3AA36 | `toast` #38302C | ui | 6.52 | 59.0 | yes |
| dark | `toast-destructive-icon` #FCABAF | `toast` #38302C | ui | 7.12 | 63.5 | yes |
| dark | `toast-info-icon` #F0EAE6 | `toast` #38302C | ui | 10.83 | 89.3 | yes |
| dark | `ai-fg` #EEB7E8 | `background` #1B1410 | label | 10.89 | 72.6 | yes |
| dark | `ai-fg` #EEB7E8 | `card` #211A16 | label | 10.27 | 72.0 | yes |
| dark | `ai-fg` #EEB7E8 | `popover` #27201C | label | 9.60 | 71.2 | yes |
| dark | `ai-fg` #EEB7E8 | `muted` #211A16 | label | 10.27 | 72.0 | yes |
| dark | `ai-fg` #EEB7E8 | `accent` #2E2722 | label | 8.80 | 70.0 | yes |
| dark | `ai-fg` #EEB7E8 | `sidebar` #160F0B | label | 11.36 | 73.0 | yes |
| dark | `ai-fg` #EEB7E8 | `sidebar-accent` #27201C | label | 9.60 | 71.2 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-bg-subtle` #371E37 | label | 8.96 | 70.1 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-bg-subtle-hover` #432542 | label | 7.95 | 68.3 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.78 | 69.8 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-gradient-fill stop 2` #381E36 | label | 8.94 | 70.1 | yes |
| dark | `ai-fg` #EEB7E8 | `ai-gradient-fill stop 3` #2C213E | label | 9.02 | 70.3 | yes |
| dark | `ai-on-fill` #F0EAE6 | `ai-fill` #85398C | label | 5.95 | 75.9 | yes |
| dark | `ai-on-fill` #F0EAE6 | `ai-fill-hover` #76317D | label | 7.03 | 79.9 | yes |
| dark | `ai-solid` #EE89CF | `background` #1B1410 | ui | 7.90 | 56.1 | yes |
| dark | `ai-solid` #EE89CF | `card` #211A16 | ui | 7.45 | 55.4 | yes |
| dark | `ai-solid` #EE89CF | `popover` #27201C | ui | 6.96 | 54.6 | yes |
| dark | `ai-solid` #EE89CF | `muted` #211A16 | ui | 7.45 | 55.4 | yes |
| dark | `ai-solid` #EE89CF | `accent` #2E2722 | ui | 6.38 | 53.4 | yes |
| dark | `ai-solid` #EE89CF | `sidebar` #160F0B | ui | 8.23 | 56.5 | yes |
| dark | `ai-solid` #EE89CF | `sidebar-accent` #27201C | ui | 6.96 | 54.6 | yes |
| dark | `ai-solid` #EE89CF | `ai-bg-subtle` #371E37 | ui | 6.50 | 53.6 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `background` #1B1410 | ui | 8.23 | 58.1 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `card` #211A16 | ui | 7.76 | 57.4 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `popover` #27201C | ui | 7.25 | 56.6 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `muted` #211A16 | ui | 7.76 | 57.4 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `accent` #2E2722 | ui | 6.65 | 55.4 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `sidebar` #160F0B | ui | 8.58 | 58.5 | yes |
| dark | `ai-gradient stop 1` #F78DBD | `sidebar-accent` #27201C | ui | 7.25 | 56.6 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `background` #1B1410 | ui | 7.90 | 56.1 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `card` #211A16 | ui | 7.45 | 55.4 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `popover` #27201C | ui | 6.96 | 54.6 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `muted` #211A16 | ui | 7.45 | 55.4 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `accent` #2E2722 | ui | 6.38 | 53.4 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `sidebar` #160F0B | ui | 8.23 | 56.5 | yes |
| dark | `ai-gradient stop 2` #EE89CF | `sidebar-accent` #27201C | ui | 6.96 | 54.6 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `background` #1B1410 | ui | 7.70 | 54.7 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `card` #211A16 | ui | 7.26 | 54.0 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `popover` #27201C | ui | 6.79 | 53.2 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `muted` #211A16 | ui | 7.26 | 54.0 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `accent` #2E2722 | ui | 6.22 | 52.0 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `sidebar` #160F0B | ui | 8.03 | 55.0 | yes |
| dark | `ai-gradient stop 3` #BA9DD7 | `sidebar-accent` #27201C | ui | 6.79 | 53.2 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `background` #1B1410 | label | 10.70 | 71.6 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `card` #211A16 | label | 10.09 | 71.0 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `popover` #27201C | label | 9.43 | 70.2 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `muted` #211A16 | label | 10.09 | 71.0 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `accent` #2E2722 | label | 8.64 | 69.0 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `sidebar` #160F0B | label | 11.15 | 72.0 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `sidebar-accent` #27201C | label | 9.43 | 70.2 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-bg-subtle` #371E37 | label | 8.80 | 69.1 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.62 | 68.8 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-gradient-fill stop 2` #381E36 | label | 8.77 | 69.1 | yes |
| dark | `ai-gradient-text stop 1` #FEB0D1 | `ai-gradient-fill stop 3` #2C213E | label | 8.85 | 69.3 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `background` #1B1410 | label | 10.30 | 69.5 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `card` #211A16 | label | 9.71 | 68.8 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `popover` #27201C | label | 9.08 | 68.0 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `muted` #211A16 | label | 9.71 | 68.8 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `accent` #2E2722 | label | 8.32 | 66.8 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `sidebar` #160F0B | label | 10.74 | 69.9 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `sidebar-accent` #27201C | label | 9.08 | 68.0 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-bg-subtle` #371E37 | label | 8.47 | 67.0 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.30 | 66.7 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-gradient-fill stop 2` #381E36 | label | 8.45 | 66.9 | yes |
| dark | `ai-gradient-text stop 2` #EEAFE4 | `ai-gradient-fill stop 3` #2C213E | label | 8.53 | 67.1 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `background` #1B1410 | label | 10.37 | 69.8 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `card` #211A16 | label | 9.78 | 69.1 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `popover` #27201C | label | 9.14 | 68.3 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `muted` #211A16 | label | 9.78 | 69.1 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `accent` #2E2722 | label | 8.37 | 67.1 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `sidebar` #160F0B | label | 10.81 | 70.2 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `sidebar-accent` #27201C | label | 9.14 | 68.3 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-bg-subtle` #371E37 | label | 8.53 | 67.3 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-gradient-fill stop 1` #3D1F2D | label | 8.35 | 67.0 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-gradient-fill stop 2` #381E36 | label | 8.50 | 67.2 | yes |
| dark | `ai-gradient-text stop 3` #CEBAF5 | `ai-gradient-fill stop 3` #2C213E | label | 8.58 | 67.4 | yes |
| dark | `ring` #7BCA93 | `background` #1B1410 | ui | 9.28 | 63.9 | yes |
| dark | `ring` #7BCA93 | `card` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `ring` #7BCA93 | `popover` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `ring` #7BCA93 | `muted` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `ring` #7BCA93 | `accent` #2E2722 | ui | 7.49 | 61.3 | yes |
| dark | `ring` #7BCA93 | `sidebar` #160F0B | ui | 9.67 | 64.3 | yes |
| dark | `ring` #7BCA93 | `sidebar-accent` #27201C | ui | 8.18 | 62.5 | yes |

### CVD separation, solids (deltaE OK after simulation)

| Mode | Pair | Normal | Deuteranopia | Protanopia | Tritanopia |
|---|---|---|---|---|---|
| light | brand/ai | 0.353 | 0.154 | 0.248 | 0.254 |
| light | brand/warning | 0.230 | 0.046 | 0.083 | 0.269 |
| light | brand/error | 0.348 | 0.061 | 0.130 | 0.349 |
| light | brand/info | 0.305 | 0.253 | 0.270 | 0.070 |
| light | ai/success | 0.329 | 0.127 | 0.243 | 0.274 |
| light | ai/warning | 0.215 | 0.196 | 0.222 | 0.062 |
| light | ai/error | 0.172 | 0.180 | 0.150 | 0.147 |
| light | ai/info | 0.177 | 0.114 | 0.143 | 0.230 |
| light | success/warning | 0.233 | 0.093 | 0.150 | 0.282 |
| light | success/error | 0.335 | 0.058 | 0.167 | 0.352 |
| light | success/info | 0.255 | 0.206 | 0.224 | 0.067 |
| light | warning/error | 0.128 | 0.048 | 0.077 | 0.093 |
| light | warning/info | 0.287 | 0.288 | 0.288 | 0.250 |
| light | error/info | 0.297 | 0.261 | 0.236 | 0.327 |
| dark | brand/ai | 0.260 | 0.086 | 0.164 | 0.225 |
| dark | brand/warning | 0.169 | 0.106 | 0.099 | 0.214 |
| dark | brand/error | 0.251 | 0.056 | 0.166 | 0.284 |
| dark | brand/info | 0.208 | 0.171 | 0.186 | 0.064 |
| dark | ai/success | 0.282 | 0.078 | 0.179 | 0.269 |
| dark | ai/warning | 0.221 | 0.192 | 0.224 | 0.044 |
| dark | ai/error | 0.109 | 0.107 | 0.120 | 0.079 |
| dark | ai/info | 0.142 | 0.086 | 0.058 | 0.189 |
| dark | success/warning | 0.199 | 0.120 | 0.131 | 0.256 |
| dark | success/error | 0.283 | 0.086 | 0.200 | 0.331 |
| dark | success/info | 0.218 | 0.164 | 0.190 | 0.107 |
| dark | warning/error | 0.163 | 0.120 | 0.166 | 0.100 |
| dark | warning/info | 0.269 | 0.275 | 0.262 | 0.190 |
| dark | error/info | 0.210 | 0.179 | 0.178 | 0.245 |

### Detector, for information (semantic colours are exempt in v2)

| Group | Token | Hex | OKLCH | Nearest generic reference | dE OK | Nearest Tesseract AI colour | dE OK |
|---|---|---|---|---|---|---|---|
| ai light | ai-fg | `#823182` | oklch(46.0% 0.151 327.7) | tailwind-v3 fuchsia-800 #86198F | 0.043 | tesseract ai-violet | 0.088 |
| ai light | ai-solid | `#A62D98` | oklch(52.2% 0.195 333.1) | radix plum-11 #953EA3 | 0.042 | tesseract ai-card-2 | 0.112 |
| ai light | ai-fill | `#992594` | oklch(49.3% 0.194 329.9) | radix plum-11 #953EA3 | 0.043 | tesseract ai-violet | 0.108 |
| ai light | ai-bg-subtle | `#FDEFFD` | oklch(96.7% 0.024 325.8) | untitled-ui pink-50 #FDF2FA | 0.010 | tesseract ai-card-1 | 0.251 |
| ai light | ai-border | `#EDC5ED` | oklch(87.0% 0.069 326.2) | radix plum-6 #E9C2EC | 0.010 | tesseract ai-card-1 | 0.146 |
| ai light | gradient stop 1 | `#C0407C` | oklch(56.9% 0.173 355.1) | radix pink-11 #C2298A | 0.044 | tesseract ai-card-2 | 0.146 |
| ai light | gradient stop 2 | `#A62D98` | oklch(52.2% 0.195 333.1) | radix plum-11 #953EA3 | 0.042 | tesseract ai-card-2 | 0.112 |
| ai light | gradient stop 3 | `#562972` | oklch(37.8% 0.125 310.2) | tailwind-v3 purple-900 #581C87 | 0.043 | tesseract ai-violet | 0.105 |
| ai light | gradient-text stop 1 | `#952F74` | oklch(48.0% 0.156 343.1) | untitled-ui pink-800 #9E165F | 0.042 | tesseract ai-violet | 0.130 |
| ai light | gradient-text stop 2 | `#7B3182` | oklch(45.0% 0.147 324.1) | tailwind-v3 fuchsia-800 #86198F | 0.045 | tesseract ai-violet | 0.080 |
| ai light | gradient-text stop 3 | `#491E74` | oklch(34.7% 0.140 302.4) | untitled-ui primary-900 #42307D | 0.042 | tesseract ai-indigo | 0.104 |
| semantic light (info only) | success | `#047857` | oklch(50.8% 0.105 165.6) | tailwind-v3 emerald-700 #047857 | 0.000 | tesseract ai-card-2 | 0.250 |
| semantic light (info only) | success-solid | `#059669` | oklch(59.6% 0.127 163.2) | tailwind-v3 emerald-600 #059669 | 0.000 | tesseract ai-card-2 | 0.265 |
| semantic light (info only) | success-soft-foreground | `#047857` | oklch(50.8% 0.105 165.6) | tailwind-v3 emerald-700 #047857 | 0.000 | tesseract ai-card-2 | 0.250 |
| semantic light (info only) | warning | `#FBBF24` | oklch(83.7% 0.164 84.4) | tailwind-v3 amber-400 #FBBF24 | 0.000 | tesseract ai-card-1 | 0.300 |
| semantic light (info only) | warning-solid | `#B45309` | oklch(55.5% 0.146 49.0) | tailwind-v3 amber-700 #B45309 | 0.000 | tesseract ai-card-2 | 0.241 |
| semantic light (info only) | warning-soft-foreground | `#92400E` | oklch(47.3% 0.125 46.2) | tailwind-v3 amber-800 #92400E | 0.000 | tesseract ai-card-2 | 0.241 |
| semantic light (info only) | destructive | `#C8102E` | oklch(53.0% 0.207 22.3) | tailwind-v3 rose-700 #BE123C | 0.027 | tesseract ai-card-2 | 0.240 |
| semantic light (info only) | destructive-soft-foreground | `#C8102E` | oklch(53.0% 0.207 22.3) | tailwind-v3 rose-700 #BE123C | 0.027 | tesseract ai-card-2 | 0.240 |
| semantic light (info only) | info | `#3C3BB5` | oklch(43.7% 0.187 275.7) | tailwind-v3 indigo-700 #4338CA | 0.035 | tesseract ai-card-3 | 0.000 |
| semantic light (info only) | info-solid | `#6C6BDE` | oklch(58.7% 0.171 280.2) | radix iris-dark-10 #6E6ADE | 0.003 | tesseract ai-card-2 | 0.066 |
| semantic light (info only) | info-soft-foreground | `#3C3BB5` | oklch(43.7% 0.187 275.7) | tailwind-v3 indigo-700 #4338CA | 0.035 | tesseract ai-card-3 | 0.000 |
| ai dark | ai-fg | `#EEB7E8` | oklch(84.4% 0.090 330.0) | radix plum-6 #E9C2EC | 0.026 | tesseract ai-card-1 | 0.114 |
| ai dark | ai-solid | `#EE89CF` | oklch(75.9% 0.149 339.6) | radix pink-8 #DD93C2 | 0.043 | tesseract ai-card-1 | 0.053 |
| ai dark | ai-fill | `#85398C` | oklch(48.0% 0.150 324.2) | radix plum-11 #953EA3 | 0.048 | tesseract ai-violet | 0.080 |
| ai dark | ai-bg-subtle | `#371E37` | oklch(27.9% 0.056 327.0) | radix violet-dark-3 #291F43 | 0.036 | tesseract ai-indigo | 0.173 |
| ai dark | ai-border | `#663A67` | oklch(42.0% 0.090 326.2) | radix violet-dark-6 #473876 | 0.065 | tesseract ai-violet | 0.113 |
| ai dark | gradient stop 1 | `#F78DBD` | oklch(77.0% 0.139 352.3) | radix pink-8 #DD93C2 | 0.044 | tesseract ai-card-1 | 0.086 |
| ai dark | gradient stop 2 | `#EE89CF` | oklch(75.9% 0.149 339.6) | radix pink-8 #DD93C2 | 0.043 | tesseract ai-card-1 | 0.053 |
| ai dark | gradient stop 3 | `#BA9DD7` | oklch(74.2% 0.088 307.1) | radix plum-8 #CF91D8 | 0.042 | tesseract ai-card-1 | 0.085 |
| ai dark | gradient-text stop 1 | `#FEB0D1` | oklch(84.1% 0.099 352.4) | tailwind-v3 pink-300 #F9A8D4 | 0.024 | tesseract ai-card-1 | 0.125 |
| ai dark | gradient-text stop 2 | `#EEAFE4` | oklch(82.9% 0.100 332.1) | untitled-ui pink-300 #FAA7E0 | 0.025 | tesseract ai-card-1 | 0.098 |
| ai dark | gradient-text stop 3 | `#CEBAF5` | oklch(82.6% 0.084 300.1) | material-3 dark-primary #D0BCFF | 0.014 | tesseract ai-card-1 | 0.113 |
| semantic dark (info only) | success | `#067553` | oklch(49.9% 0.104 164.3) | tailwind-v3 emerald-700 #047857 | 0.010 | tesseract ai-card-3 | 0.253 |
| semantic dark (info only) | success-solid | `#60D8A7` | oklch(80.0% 0.130 163.9) | untitled-ui success-300 #75E0A7 | 0.030 | tesseract ai-card-1 | 0.292 |
| semantic dark (info only) | success-soft-foreground | `#89E4BB` | oklch(85.0% 0.106 163.7) | tailwind-v3 emerald-300 #6EE7B7 | 0.025 | tesseract ai-card-1 | 0.281 |
| semantic dark (info only) | warning | `#FCA942` | oklch(79.9% 0.150 68.0) | vercel-geist warning #F5A623 | 0.022 | tesseract ai-card-1 | 0.256 |
| semantic dark (info only) | warning-solid | `#F3AA36` | oklch(79.0% 0.150 74.0) | vercel-geist warning #F5A623 | 0.011 | tesseract ai-card-1 | 0.265 |
| semantic dark (info only) | warning-soft-foreground | `#F7C56D` | oklch(85.0% 0.120 80.1) | shadcn v3-chart-4 #E8C468 | 0.024 | tesseract ai-card-1 | 0.263 |
| semantic dark (info only) | destructive | `#AF283D` | oklch(50.0% 0.170 17.8) | tailwind-v3 rose-700 #BE123C | 0.031 | tesseract ai-card-2 | 0.211 |
| semantic dark (info only) | destructive-soft-foreground | `#FCABAF` | oklch(82.0% 0.096 16.1) | radix red-7 #F4A9AA | 0.015 | tesseract ai-card-1 | 0.148 |
| semantic dark (info only) | info | `#5255B6` | oklch(49.9% 0.150 278.1) | radix iris-dark-8 #5958B1 | 0.016 | tesseract ai-violet | 0.068 |
| semantic dark (info only) | info-solid | `#99A3F6` | oklch(74.0% 0.120 277.8) | radix iris-8 #9B9EF0 | 0.014 | tesseract ai-card-1 | 0.115 |
| semantic dark (info only) | info-soft-foreground | `#BBC3F8` | oklch(82.9% 0.075 277.9) | untitled-ui blue-dark-200 #B2CCFF | 0.024 | tesseract ai-card-1 | 0.140 |


---

# Jamun v1 (base layer; superseded where v2 says so)

Status: v1 recommendation, 7 Dec 2026. v2 keeps v1's khadi neutrals, dark surfaces, Raya green, charts and method; it replaces the semantic colours and the AI colour. Source of truth is the OKLCH spec in `build.mjs`; every hex in this file and in `palette.css` is generated from it. Board: `directions.html` (screenshots `directions.png`, `shots/*.png`).

## 1. Recommendation: Jamun

1. Keep Raya green as the only brand colour, held at its own hue (OKLCH 150), and give AI its own voice in **jamun**, a deep berry at hue 340 that no agent default palette occupies.
2. Neutrals become a warm **khadi ink** (hue 50 to 56, chroma up to 0.021): paper, not screen-grey, so the product stops looking like slate/zinc shadcn.
3. Status colours are renamed in spirit, not in tokens: **sindoor** red for error, **haldi** turmeric for warning (a light fill with dark ink), a calm **steel blue** for info.
4. Dark mode is its own scale: espresso surfaces from `#160F0B` to `#2E2722`, off-white text `#F0EAE6`, deep fills with off-white text, and lighter, quieter hue tones for text and dots.
5. Every one of the 482 text and UI pairs passes WCAG 2.2 and APCA in both modes; 1 chromatic step (info-800, unused by any semantic token) sits under the 0.04 detector bar.

Key values: neutral 50 / 500 / 900 `#FAF4F1` / `#A0938B` / `#3B312C`; green 500 (mark) `#04B049`, 600 `#098630`, 700 (primary fill) `#097028`; AI fg `#903778` light / `#D7B6C9` dark; AI solid `#903778` / `#EF88D0`; gradient `linear-gradient(135deg in oklch, #903778 0%, #C55771 100%)` (dark `linear-gradient(135deg in oklch, #EF88D0 0%, #E5819C 100%)`).

## 2. What was wrong with the current proposal

`node detector.mjs --current` (output in `current-proposal-detector.md`): **67 of 67** colours in PLAN 4.2, audit 05 4.2 to 4.3 and audit 08 7.2 are within deltaE OK 0.04 of a palette agents copy, and **31 are exact Untitled UI values** (dE 0.000): the whole AI family (`#7A5AF8`, `#6941C6`, `#F4F3FF`, `#D9D6FE`, `#9B8AFB` are Untitled "Purple" and "Primary"; `#6172F3`, `#8098F9` are Untitled "Indigo"), all of red, amber and blue (Untitled error, warning, blue), and `#0A7A45` sits 0.004 from Untitled success-700. The neutral ramp is Radix slate / Tailwind gray within 0.003 to 0.013. The legacy brand `#05A64D` is 0.008 from Tailwind green-600 `#16A34A`. `#3DD68C` is Radix green-dark-11 exactly. `src/tokens/` did not exist when this was written, so the plan documents were the full inventory.

## 3. Method

- **Detector** (`detector.mjs`, no dependencies): OKLab and OKLCH conversion, deltaE OK, WCAG 2.x contrast, APCA 0.0.98G-4g, Machado 2009 CVD simulation. 1,353 reference colours: Tailwind v3 (22 families) and v4 / shadcn v4 (OKLCH), shadcn theme and chart tokens (v3 HSL and v4 OKLCH), Radix light and dark (gray, mauve, slate, sage, olive, sand, violet, iris, indigo, blue, teal, grass, green, jade, amber, tomato, red, plum, crimson, pink, cyan), Untitled UI (grays, primary, purple, violet, indigo, blues, cyan, teal, success v3 and v4, green, green light, moss, warning, error, orange, yellow, rose, pink, fuchsia), Material 3 baseline light and dark, Vercel Geist (approximate), Linear `#5E6AD2`, Stripe `#635BFF`, Anthropic clay, ivory and slate, OpenAI `#10A37F`, GitHub Primer and Bootstrap. Pure white and black are excluded.
- **Map first.** Before choosing hues, the free space was mapped (every hue, chroma 0.03 to 0.25, four lightness levels). The references tile almost every saturated region. What is left is the mid-chroma band, and by far the largest empty chromatic region is **berry and magenta, hue 305 to 355**. Muted violet (chroma under 0.10), olive and dusty brown are smaller pockets. That map is why the recommendation is a berry and not another violet.
- **One lightness ladder** for every chromatic ramp: 50 0.972, 100 0.944, 200 0.895, 300 0.835, 400 0.755, 500 0.672, 600 0.570, 700 0.482, 800 0.405, 900 0.322, 950 0.250 (OKLab L), with small documented offsets (green 600 at 0.54 so it carries white text; warning 500 to 600 run lighter, because ochre is naturally light and it keeps warning above green for colour-blind users).
- **Solver.** Each step is authored in OKLCH, then moved to the nearest point (lightness weighted four times) that clears 0.042 from every reference, inside a small box. Chroma may fall freely but rise at most 15%, so escaping a reference never makes a colour louder.
- **Classes.** Near-white tints, near-black shades and anything under chroma 0.06 cannot clear 0.04 at any hue, because every system ships a 50 step and a 950 step. Those are kept on target and judged as a tint band. Neutrals are judged by tint at matched lightness (a/b distance to every reference neutral ramp interpolated to the same L). Green is judged by its own identity band (next point).
- **Green identity band.** Inside hue 146 to 153, no green at button lightness can clear 0.04: Tailwind green, Untitled success and green, Radix green and grass, GitHub and Bootstrap tile it completely. The only greens that clear are a gamut-edge pocket at hue 141 to 145 (`#1CB43C`, `#178A00`), which read lime and cheap next to `#05A64D` (see the board). So green is held at hue 150 with chroma locked, solved to a 0.03 bar where possible, and reported honestly. It is the one fixed input, and it is the only ramp allowed to sit closer than 0.04.

## 4. The three directions

| Direction | AI fg (light / dark) | Neutral 50 / 500 / 900 | Contrast pairs pass | Chromatic near-copies | Worst CVD pair, solids (light / dark) |
|---|---|---|---|---|---|
| Jamun | `#903778` / `#D7B6C9` | `#FAF4F1` `#A0938B` `#3B312C` | 482/482 | 1 (info-800) | brand/error deuteranopia 0.065 / brand/info tritanopia 0.044 |
| Neel | `#545897` / `#B7B5E0` | `#F0F7F9` `#89999E` `#2A353A` | 482/482 | 3 (ai-800, ai-d-border, ai-d-fg) | brand/warning protanopia 0.005 / brand/error deuteranopia 0.007 |
| Tamra | `#884D3B` / `#E5BA9C` | `#F0F8F6` `#8A9A97` `#2A3635` | 482/482 | 3 (info-800, chart-2, chart-d-2) | brand/warning protanopia 0.03 / brand/ai deuteranopia 0.015 |

- **Jamun (recommended).** Berry AI on khadi ink. The berry is near the complement of green, so an AI mark is never mistaken for a brand or success mark, and it sits in the emptiest part of the reference map (AI ramp min 0.042, gradient 0.043). Calm because the chroma is moderate (0.14 at the fg step) and the berry only ever appears as text, a dot, a 1px line or a pale band.
- **Neel.** Indigo-dye AI (hue 282, chroma half of Tailwind indigo) on monsoon grey, with info moved to peacock teal. Clean and safe, but on screen it still reads as "muted periwinkle", the family a reviewer already associates with Linear and Untitled; three AI steps (800, dark border, dark fg) land under 0.04 next to Radix violet and iris. Keep it as the fallback if berry tests badly with buyers.
- **Tamra.** Copper AI on sage ink. The Indian reference is the strongest, but copper sits between haldi warning and red error, collides with error in dark mode for deuteranopes, reads as Claude clay, and forces error toward crimson. The board shows "Suggested" and "Needs you" chips reading as the same family. Rejected. Saffron was not tried as a full direction: saffron with green on white is the national flag.

## 5. Why Jamun

- **Distinctive without being loud.** No SaaS agent default lives at hue 340; the detector and the map agree. Berry with green is a natural pairing (the fruit and its leaves), and the khadi neutral makes the whole product feel printed rather than generated.
- **It keeps the AI rules in PLAN 4.2 and audit 08 section 7 working unchanged**: one family, marks and bands only, never a CTA, never a page tint, one gradient use. Only the hue changes.
- **Separation from everything else that carries meaning.** Brand green (hue 150) and AI (340) are opposite on the wheel; error is sindoor (hue 22 to 40). The dot colours (brand, AI, warning, error, info solids) were picked by an exhaustive colour-blind search over the ramp steps that clear 3:1, so error dots are maroon (L 0.41), AI dots deep berry (L 0.48), green dots deep green, warning dots ochre (L 0.62): they separate by lightness when hue is lost.
- **Indian buyers, global product.** The names are a vocabulary for the team (jamun, khadi, haldi, sindoor), never shown in the UI. Nothing reads as a flag or a festival.

## 6. Usage rules

- **Green.** `--primary` is green-700 `#097028` (white text 6.25:1, Lc 86). Green-500 `#04B049` is the logo mark only (`--brand`, WCAG-exempt as a logo); live dots, "ready" and the focus ring use `--brand-solid` / `--ring` (green-700, the same deep green as the fill). Green text uses `--brand-fg`.
- **Success is the brand green, separated by form.** Primary is a filled action; success is a soft badge (`--success-soft` with `--success-soft-foreground`) with a check glyph, or a dot with a word. A filled green surface is always an action, never a status.
- **AI.** `--ai-fg` for AI labels and the AI mark; `--ai-solid` for 6px suggestion dots, dotted underlines and the working dot; `--ai-bg-subtle` for chips and the draft header band; `--ai-border` for 1px frames; `--ai-ring` only inside AI-owned inputs. `--ai-fill` and `--ai-on-fill` exist for completeness (a solid AI count badge) but audit 08 rule N1 still applies: no AI-coloured buttons.
- **Gradient: one use.** `--ai-gradient` is the 1.5px border of the focused Ask composer (and while Raya answers in it), drawn as `background: linear-gradient(var(--card), var(--card)) padding-box, var(--ai-gradient) border-box`. It interpolates in OKLCH from jamun to rose-sindoor (a short warm arc, never through blue). Static, never animated. A fallback without `in oklch` is in `palette.css`.
- **Warning is haldi.** The filled warning control is a light turmeric with dark ink in both modes (a deep amber fill reads as mud). Warning text uses `--warning-soft-foreground`, dots use `--warning-solid`.
- **Status is never colour-only.** Every state dot sits next to its word, and soft badges carry a glyph (check, !, x, i, AI mark). Colour-blind separation between brand green and haldi under protanopia is the weakest pair (see section 8); the glyph and the word carry it.
- **Placeholder text uses `--muted-foreground`** (it is text and needs 4.5:1). `--foreground-subtle` is for disabled controls only (advisory 3:1 and Lc 30; WCAG exempts disabled).
- **Focus.** `--ring` is drawn as a 2px solid outline with a 2px offset (PLAN 4.2); it clears 3:1 and Lc 45 on every surface in both modes.
- **Dark mode.** Never re-use a light value. Surfaces step up in lightness (sidebar `#160F0B` < background `#1B1410` < card `#211A16` < popover `#27201C` < raised `#2E2722`). Fills are deep (L about 0.5) with off-white text; dots and rings are lighter (L 0.7 to 0.86); hue text is pale and low-chroma (L about 0.82). Body text is `#F0EAE6`, not white.
- **Charts.** `--chart-1` is Raya green itself (the brand solid). Eight hues are provided with lightness chosen by a colour-blind search, but eight series cannot all separate for dichromats at 3:1 contrast. Use direct labels beyond four series, and never encode meaning in AI berry (audit 08 N6: the chart palette contains no berry).

## 7. Changes to the token contract (for the tokens build)

All PLAN names are kept. Added:
- `--brand-solid`, `--brand-fg`, `--brand-soft`, `--brand-line` (green dots, text, surfaces, edges). `--brand` narrows to the logo mark.
- Per feedback hue: `--{success|warning|info|destructive}-solid` (dots, 3:1), `-hover`, `-ring`, beside the existing fill, `-foreground`, `-soft`, `-soft-foreground`, `-line`.
- `--ai-fill`, `--ai-on-fill`, `--ai-bg-subtle-hover`, `--primary-hover`, `--surface-raised`, `--surface-sunken`.
- `--state-ready` now points at `--brand-solid` (green-500 is under 3:1 on white).
- `--control-line` moves to neutral-600 in light (3:1 on the hover surface too, not only on white).
- Primitive families: `--neutral-*` (plus 0, 25, 450, 850 and dark-only `--neutral-d1` to `d12`), `--green-*`, `--jamun-*`, `--red-*`, `--amber-*`, `--blue-*`, each with dark-only `-d-subtle`, `-d-subtle-hover`, `-d-border`, `-d-fill`, `-d-fill-hover`, `-d-solid`, `-d-fg`; `--chart-hue-2..8` and `--chart-hue-d-2..8`. `--violet-*` and `--indigo-*` are retired.

## 8. Files

| File | What |
|---|---|
| `detector.mjs` | The generic-palette detector and colour maths (CLI and library) |
| `build.mjs` | OKLCH specs for the three directions, solver, semantic mapping, all checks; writes the JSON, tables and CSS |
| `render.mjs`, `shoot.sh` | Board HTML and headless Chrome screenshots |
| `palette-doc.mjs` | Writes this file |
| `directions.html`, `directions.png`, `shots/` | Swatch board with light and dark mocks per direction |
| `palette.css` | Drop-in primitives and semantic tokens for Jamun (`palette-neel.css`, `palette-tamra.css` for the others) |
| `tables/*.md` | Full generated tables for every direction |
| `current-proposal-detector.md` | Detector run on the current proposal |

Rebuild: `node build.mjs && node render.mjs && for d in jamun neel tamra; do node render.mjs $d; done && sh shoot.sh && node palette-doc.mjs`.

## 9. Jamun: full tables (generated)

### 9.x Primitive ramps (light-mode ramps, OKLCH first)

| Step | neutral | green | ai | error | warning | info |
|---|---|---|---|---|---|---|
| 50 | `#FAF4F1` (97.1% 0.008 48.7) | `#E7FCED` (97.2% 0.030 154.7) | `#FFF1F8` (97.1% 0.018 345.6) | `#FFF3EF` (97.2% 0.014 39.4) | `#FCF6E3` (97.3% 0.026 92.4) | `#EEF7FF` (97.2% 0.014 244.7) |
| 100 | `#F2EBE6` (94.4% 0.010 58.2) | `#CDF9DA` (94.3% 0.061 154.4) | `#FFE4F1` (94.4% 0.034 347.0) | `#FFE7DE` (94.5% 0.029 41.7) | `#FBECC3` (94.5% 0.056 90.3) | `#DDEFFF` (94.4% 0.029 244.9) |
| 200 | `#E3DAD5` (89.4% 0.012 51.3) | `#A3F1B0` (89.1% 0.118 148.8) | `#E7CAD1` (86.5% 0.034 1.5) | `#ECCBB6` (86.5% 0.047 54.4) | `#E3D99B` (87.9% 0.081 100.1) | `#BFE1FF` (89.5% 0.055 245.1) |
| 300 | `#D1C7C1` (83.6% 0.014 53.3) | `#78E38B` (83.0% 0.158 148.0) | `#D6B5BF` (80.5% 0.040 357.9) | `#E2B79C` (81.1% 0.062 53.7) | `#E9C790` (84.6% 0.081 79.3) | `#A5CDE3` (82.7% 0.052 232.3) |
| 400 | `#B9ADA6` (75.6% 0.017 52.5) | `#51CD67` (75.5% 0.180 146.9) | `#CBA0BF` (75.5% 0.065 336.5) | `#DC9263` (72.4% 0.109 52.6) | `#D7B459` (78.3% 0.117 88.5) | `#84B5E2` (75.5% 0.083 246.8) |
| 500 | `#A0938B` (67.2% 0.019 53.8) | `#04B049` (66.1% 0.188 148.4) | `#CD72AE` (67.2% 0.136 341.4) | `#D66C6B` (65.5% 0.134 22.0) | `#D0914D` (70.6% 0.114 66.2) | `#599CD8` (67.4% 0.113 247.3) |
| 600 | `#82746C` (56.9% 0.021 51.8) | `#098630` (54.1% 0.158 146.9) | `#AE5092` (57.1% 0.146 340.2) | `#B35A56` (57.4% 0.116 24.0) | `#BB732B` (62.1% 0.124 61.4) | `#467AB6` (57.1% 0.109 253.2) |
| 700 | `#685B54` (48.2% 0.020 50.1) | `#097028` (47.6% 0.138 147.0) | `#903778` (48.3% 0.143 339.6) | `#A13439` (48.7% 0.144 21.7) | `#8F5436` (50.7% 0.090 46.9) | `#39628A` (48.4% 0.080 249.2) |
| 800 | `#524640` (40.4% 0.019 48.2) | `#075B22` (41.2% 0.116 147.8) | `#712960` (40.6% 0.123 338.0) | `#723838` (41.6% 0.082 21.2) | `#5F402F` (40.2% 0.051 49.5) | `#2B5077` (42.3% 0.078 251.3) |
| 900 | `#3B312C` (32.2% 0.017 48.2) | `#033F18` (32.2% 0.088 149.2) | `#4E1F45` (32.3% 0.089 335.4) | `#472929` (31.9% 0.045 19.9) | `#432A22` (31.3% 0.040 38.5) | `#13374E` (32.3% 0.058 240.1) |
| 950 | `#28201B` (25.1% 0.015 53.8) | `#012A13` (25.1% 0.062 153.7) | `#34142E` (25.1% 0.065 335.0) | `#3E1007` (25.0% 0.074 33.3) | `#341A09` (25.0% 0.050 51.7) | `#0A2435` (25.0% 0.045 240.7) |

Neutral extras: 0 `#FFFFFF`, 25 `#FDFAF8`, 450 `#ACA098`, 850 `#463B36`.

### 9.x Dark-mode primitives (tuned separately)

| Neutral surface | Hex | OKLCH |
|---|---|---|
| d1 | `#160F0B` | oklch(17.6% 0.014 51.2) |
| d2 | `#1B1410` | oklch(19.9% 0.014 51.3) |
| d3 | `#211A16` | oklch(22.5% 0.013 51.5) |
| d4 | `#27201C` | oklch(25.0% 0.013 51.6) |
| d5 | `#2E2722` | oklch(27.9% 0.014 57.7) |
| d6 | `#38302C` | oklch(31.6% 0.014 48.3) |
| d7 | `#473F3A` | oklch(37.4% 0.014 54.2) |
| d8 | `#5C534E` | oklch(44.9% 0.014 51.1) |
| d9 | `#A99D96` | oklch(70.4% 0.017 52.5) |
| d10 | `#C1B9B4` | oklch(79.1% 0.011 54.5) |
| d11 | `#DBD4D0` | oklch(87.4% 0.009 52.1) |
| d12 | `#F0EAE6` | oklch(94.1% 0.008 56.3) |

| Hue | subtle | subtle-hover | border | fill | fill-hover | solid | fg |
|---|---|---|---|---|---|---|---|
| green | `#142C1A` | `#183620` | `#2C4F31` | `#0D762F` | `#458450` | `#7BCA93` | `#95E3A8` |
| ai | `#341D2B` | `#402435` | `#633653` | `#904476` | `#9F5083` | `#EF88D0` | `#D7B6C9` |
| error | `#3B1C15` | `#482219` | `#673A35` | `#A33C3A` | `#9E5E43` | `#DC8A62` | `#E7B9B2` |
| warning | `#31230E` | `#3C2B10` | `#564A2B` | `#7A5B01` | `#77673A` | `#CA9E19` | `#F1CB8C` |
| info | `#132839` | `#173146` | `#2C4B65` | `#416590` | `#3876A8` | `#81B0DA` | `#A6CEE3` |

### 9.x Semantic tokens

| Token | Light | Dark |
|---|---|---|
| `--background` | `#FFFFFF` | `#1B1410` |
| `--foreground` | `#3B312C` | `#F0EAE6` |
| `--card` | `#FFFFFF` | `#211A16` |
| `--card-foreground` | `#3B312C` | `#F0EAE6` |
| `--popover` | `#FFFFFF` | `#27201C` |
| `--popover-foreground` | `#3B312C` | `#F0EAE6` |
| `--surface-raised` | `#FFFFFF` | `#2E2722` |
| `--surface-sunken` | `#FAF4F1` | `#160F0B` |
| `--muted` | `#FAF4F1` | `#211A16` |
| `--muted-foreground` | `#685B54` | `#C1B9B4` |
| `--accent` | `#F2EBE6` | `#2E2722` |
| `--accent-foreground` | `#3B312C` | `#F0EAE6` |
| `--secondary` | `#F2EBE6` | `#27201C` |
| `--secondary-foreground` | `#524640` | `#DBD4D0` |
| `--border` | `#E3DAD5` | `#38302C` |
| `--border-strong` | `#D1C7C1` | `#473F3A` |
| `--input` | `#D1C7C1` | `#473F3A` |
| `--control-line` | `#82746C` | `#A99D96` |
| `--foreground-subtle` | `#82746C` | `#A99D96` |
| `--sidebar` | `#FAF4F1` | `#160F0B` |
| `--sidebar-foreground` | `#524640` | `#DBD4D0` |
| `--sidebar-accent` | `#F2EBE6` | `#27201C` |
| `--sidebar-accent-foreground` | `#28201B` | `#F0EAE6` |
| `--sidebar-border` | `#E3DAD5` | `#2E2722` |
| `--surface-inverse` | `#3B312C` | `#F0EAE6` |
| `--surface-inverse-foreground` | `#FAF4F1` | `#1B1410` |
| `--overlay` | `rgb(40 32 27 / 0.4)` | `rgb(22 15 11 / 0.64)` |
| `--success` | `#097028` | `#0D762F` |
| `--success-foreground` | `#FFFFFF` | `#F0EAE6` |
| `--success-hover` | `#075B22` | `#458450` |
| `--success-solid` | `#097028` | `#7BCA93` |
| `--success-soft` | `#E7FCED` | `#142C1A` |
| `--success-soft-foreground` | `#097028` | `#95E3A8` |
| `--success-line` | `#A3F1B0` | `#2C4F31` |
| `--success-ring` | `#097028` | `#7BCA93` |
| `--warning` | `#D7B459` | `#F1CB8C` |
| `--warning-foreground` | `#28201B` | `#160F0B` |
| `--warning-hover` | `#D0914D` | `#E3DB9B` |
| `--warning-solid` | `#BB732B` | `#CA9E19` |
| `--warning-soft` | `#FCF6E3` | `#31230E` |
| `--warning-soft-foreground` | `#8F5436` | `#F1CB8C` |
| `--warning-line` | `#E3D99B` | `#564A2B` |
| `--warning-ring` | `#BB732B` | `#CA9E19` |
| `--info` | `#39628A` | `#416590` |
| `--info-foreground` | `#FFFFFF` | `#F0EAE6` |
| `--info-hover` | `#2B5077` | `#3876A8` |
| `--info-solid` | `#467AB6` | `#81B0DA` |
| `--info-soft` | `#EEF7FF` | `#132839` |
| `--info-soft-foreground` | `#39628A` | `#A6CEE3` |
| `--info-line` | `#BFE1FF` | `#2C4B65` |
| `--info-ring` | `#467AB6` | `#81B0DA` |
| `--destructive` | `#A13439` | `#A33C3A` |
| `--destructive-foreground` | `#FFFFFF` | `#F0EAE6` |
| `--destructive-hover` | `#723838` | `#9E5E43` |
| `--destructive-solid` | `#723838` | `#DC8A62` |
| `--destructive-soft` | `#FFF3EF` | `#3B1C15` |
| `--destructive-soft-foreground` | `#A13439` | `#E7B9B2` |
| `--destructive-line` | `#ECCBB6` | `#673A35` |
| `--destructive-ring` | `#723838` | `#DC8A62` |
| `--primary` | `#097028` | `#0D762F` |
| `--primary-foreground` | `#FFFFFF` | `#F0EAE6` |
| `--primary-hover` | `#075B22` | `#458450` |
| `--ring` | `#097028` | `#7BCA93` |
| `--sidebar-primary` | `#097028` | `#0D762F` |
| `--sidebar-primary-foreground` | `#FFFFFF` | `#F0EAE6` |
| `--sidebar-ring` | `#097028` | `#7BCA93` |
| `--brand` | `#04B049` | `#7BCA93` |
| `--brand-solid` | `#097028` | `#7BCA93` |
| `--brand-fg` | `#097028` | `#95E3A8` |
| `--brand-soft` | `#E7FCED` | `#142C1A` |
| `--brand-line` | `#A3F1B0` | `#2C4F31` |
| `--ai-fg` | `#903778` | `#D7B6C9` |
| `--ai-solid` | `#903778` | `#EF88D0` |
| `--ai-fill` | `#AE5092` | `#904476` |
| `--ai-on-fill` | `#FFFFFF` | `#F0EAE6` |
| `--ai-bg-subtle` | `#FFF1F8` | `#341D2B` |
| `--ai-bg-subtle-hover` | `#FFE4F1` | `#402435` |
| `--ai-border` | `#E7CAD1` | `#633653` |
| `--ai-ring` | `#903778` | `#EF88D0` |
| `--ai-gradient` | `linear-gradient(135deg in oklch, #903778 0%, #C55771 100%)` | `linear-gradient(135deg in oklch, #EF88D0 0%, #E5819C 100%)` |
| `--state-ready` | `#097028` | `#7BCA93` |
| `--state-working` | `#903778` | `#EF88D0` |
| `--state-needs-you` | `#BB732B` | `#CA9E19` |
| `--state-done` | `#097028` | `#7BCA93` |
| `--state-paused` | `#82746C` | `#A99D96` |
| `--state-failed` | `#723838` | `#DC8A62` |
| `--chart-1` | `#097028` | `#7BCA93` |
| `--chart-2` | `#356288` | `#9FB9DE` |
| `--chart-3` | `#947100` | `#F1CB8C` |
| `--chart-4` | `#2C686D` | `#A7CECF` |
| `--chart-5` | `#724639` | `#D9A7A0` |
| `--chart-6` | `#775997` | `#AA8ED1` |
| `--chart-7` | `#889453` | `#CBD596` |
| `--chart-8` | `#5487A7` | `#87B9D7` |

### 9.x Contrast (WCAG 2.x ratio and APCA Lc, every pair on every surface it can sit on)

Targets: body text 4.5:1 and Lc 75; labels and hue text 4.5:1 and Lc 60; non-text (rings, dots, control edges, chart marks) 3:1 and Lc 45; disabled (advisory, WCAG-exempt) 3:1 and Lc 30.

| Mode | Foreground | On | Role | WCAG | APCA Lc | Pass |
|---|---|---|---|---|---|---|
| light | `foreground` #3B312C | `background` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `foreground` #3B312C | `card` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `foreground` #3B312C | `popover` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `foreground` #3B312C | `muted` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `foreground` #3B312C | `accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `foreground` #3B312C | `sidebar` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `foreground` #3B312C | `sidebar-accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `card-foreground` #3B312C | `background` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `card-foreground` #3B312C | `card` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `card-foreground` #3B312C | `popover` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `card-foreground` #3B312C | `muted` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `card-foreground` #3B312C | `accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `card-foreground` #3B312C | `sidebar` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `card-foreground` #3B312C | `sidebar-accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `popover-foreground` #3B312C | `background` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `popover-foreground` #3B312C | `card` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `popover-foreground` #3B312C | `popover` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `popover-foreground` #3B312C | `muted` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `popover-foreground` #3B312C | `accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `popover-foreground` #3B312C | `sidebar` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `popover-foreground` #3B312C | `sidebar-accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `accent-foreground` #3B312C | `background` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `accent-foreground` #3B312C | `card` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `accent-foreground` #3B312C | `popover` #FFFFFF | body | 12.64 | 98.7 | yes |
| light | `accent-foreground` #3B312C | `muted` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `accent-foreground` #3B312C | `accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `accent-foreground` #3B312C | `sidebar` #FAF4F1 | body | 11.60 | 92.7 | yes |
| light | `accent-foreground` #3B312C | `sidebar-accent` #F2EBE6 | body | 10.71 | 87.5 | yes |
| light | `muted-foreground` #685B54 | `background` #FFFFFF | label | 6.54 | 82.4 | yes |
| light | `muted-foreground` #685B54 | `card` #FFFFFF | label | 6.54 | 82.4 | yes |
| light | `muted-foreground` #685B54 | `popover` #FFFFFF | label | 6.54 | 82.4 | yes |
| light | `muted-foreground` #685B54 | `muted` #FAF4F1 | label | 6.00 | 76.5 | yes |
| light | `muted-foreground` #685B54 | `accent` #F2EBE6 | label | 5.54 | 71.2 | yes |
| light | `muted-foreground` #685B54 | `sidebar` #FAF4F1 | label | 6.00 | 76.5 | yes |
| light | `muted-foreground` #685B54 | `sidebar-accent` #F2EBE6 | label | 5.54 | 71.2 | yes |
| light | `sidebar-foreground` #524640 | `background` #FFFFFF | label | 9.10 | 90.9 | yes |
| light | `sidebar-foreground` #524640 | `card` #FFFFFF | label | 9.10 | 90.9 | yes |
| light | `sidebar-foreground` #524640 | `popover` #FFFFFF | label | 9.10 | 90.9 | yes |
| light | `sidebar-foreground` #524640 | `muted` #FAF4F1 | label | 8.35 | 85.0 | yes |
| light | `sidebar-foreground` #524640 | `accent` #F2EBE6 | label | 7.71 | 79.8 | yes |
| light | `sidebar-foreground` #524640 | `sidebar` #FAF4F1 | label | 8.35 | 85.0 | yes |
| light | `sidebar-foreground` #524640 | `sidebar-accent` #F2EBE6 | label | 7.71 | 79.8 | yes |
| light | `secondary-foreground` #524640 | `background` #FFFFFF | label | 9.10 | 90.9 | yes |
| light | `secondary-foreground` #524640 | `card` #FFFFFF | label | 9.10 | 90.9 | yes |
| light | `secondary-foreground` #524640 | `popover` #FFFFFF | label | 9.10 | 90.9 | yes |
| light | `secondary-foreground` #524640 | `muted` #FAF4F1 | label | 8.35 | 85.0 | yes |
| light | `secondary-foreground` #524640 | `accent` #F2EBE6 | label | 7.71 | 79.8 | yes |
| light | `secondary-foreground` #524640 | `sidebar` #FAF4F1 | label | 8.35 | 85.0 | yes |
| light | `secondary-foreground` #524640 | `sidebar-accent` #F2EBE6 | label | 7.71 | 79.8 | yes |
| light | `secondary-foreground` #524640 | `secondary` #F2EBE6 | label | 7.71 | 79.8 | yes |
| light | `foreground-subtle` #82746C | `background` #FFFFFF | disabled | 4.50 | 71.3 | yes |
| light | `foreground-subtle` #82746C | `card` #FFFFFF | disabled | 4.50 | 71.3 | yes |
| light | `foreground-subtle` #82746C | `popover` #FFFFFF | disabled | 4.50 | 71.3 | yes |
| light | `foreground-subtle` #82746C | `muted` #FAF4F1 | disabled | 4.13 | 65.4 | yes |
| light | `foreground-subtle` #82746C | `accent` #F2EBE6 | disabled | 3.82 | 60.1 | yes |
| light | `foreground-subtle` #82746C | `sidebar` #FAF4F1 | disabled | 4.13 | 65.4 | yes |
| light | `foreground-subtle` #82746C | `sidebar-accent` #F2EBE6 | disabled | 3.82 | 60.1 | yes |
| light | `ai-fg` #903778 | `background` #FFFFFF | label | 6.99 | 83.6 | yes |
| light | `ai-fg` #903778 | `card` #FFFFFF | label | 6.99 | 83.6 | yes |
| light | `ai-fg` #903778 | `popover` #FFFFFF | label | 6.99 | 83.6 | yes |
| light | `ai-fg` #903778 | `muted` #FAF4F1 | label | 6.42 | 77.6 | yes |
| light | `ai-fg` #903778 | `accent` #F2EBE6 | label | 5.93 | 72.4 | yes |
| light | `ai-fg` #903778 | `sidebar` #FAF4F1 | label | 6.42 | 77.6 | yes |
| light | `ai-fg` #903778 | `sidebar-accent` #F2EBE6 | label | 5.93 | 72.4 | yes |
| light | `ai-fg` #903778 | `ai-bg-subtle` #FFF1F8 | label | 6.39 | 77.3 | yes |
| light | `brand-fg` #097028 | `background` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `brand-fg` #097028 | `card` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `brand-fg` #097028 | `popover` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `brand-fg` #097028 | `muted` #FAF4F1 | label | 5.74 | 74.7 | yes |
| light | `brand-fg` #097028 | `accent` #F2EBE6 | label | 5.30 | 69.4 | yes |
| light | `brand-fg` #097028 | `sidebar` #FAF4F1 | label | 5.74 | 74.7 | yes |
| light | `brand-fg` #097028 | `sidebar-accent` #F2EBE6 | label | 5.30 | 69.4 | yes |
| light | `brand-fg` #097028 | `brand-soft` #E7FCED | label | 5.82 | 75.6 | yes |
| light | `success-soft-foreground` #097028 | `background` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `success-soft-foreground` #097028 | `card` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `success-soft-foreground` #097028 | `popover` #FFFFFF | label | 6.25 | 80.6 | yes |
| light | `success-soft-foreground` #097028 | `muted` #FAF4F1 | label | 5.74 | 74.7 | yes |
| light | `success-soft-foreground` #097028 | `accent` #F2EBE6 | label | 5.30 | 69.4 | yes |
| light | `success-soft-foreground` #097028 | `sidebar` #FAF4F1 | label | 5.74 | 74.7 | yes |
| light | `success-soft-foreground` #097028 | `sidebar-accent` #F2EBE6 | label | 5.30 | 69.4 | yes |
| light | `success-soft-foreground` #097028 | `success-soft` #E7FCED | label | 5.82 | 75.6 | yes |
| light | `warning-soft-foreground` #8F5436 | `background` #FFFFFF | label | 6.02 | 79.8 | yes |
| light | `warning-soft-foreground` #8F5436 | `card` #FFFFFF | label | 6.02 | 79.8 | yes |
| light | `warning-soft-foreground` #8F5436 | `popover` #FFFFFF | label | 6.02 | 79.8 | yes |
| light | `warning-soft-foreground` #8F5436 | `muted` #FAF4F1 | label | 5.52 | 73.9 | yes |
| light | `warning-soft-foreground` #8F5436 | `accent` #F2EBE6 | label | 5.10 | 68.7 | yes |
| light | `warning-soft-foreground` #8F5436 | `sidebar` #FAF4F1 | label | 5.52 | 73.9 | yes |
| light | `warning-soft-foreground` #8F5436 | `sidebar-accent` #F2EBE6 | label | 5.10 | 68.7 | yes |
| light | `warning-soft-foreground` #8F5436 | `warning-soft` #FCF6E3 | label | 5.57 | 74.4 | yes |
| light | `destructive-soft-foreground` #A13439 | `background` #FFFFFF | label | 6.85 | 82.7 | yes |
| light | `destructive-soft-foreground` #A13439 | `card` #FFFFFF | label | 6.85 | 82.7 | yes |
| light | `destructive-soft-foreground` #A13439 | `popover` #FFFFFF | label | 6.85 | 82.7 | yes |
| light | `destructive-soft-foreground` #A13439 | `muted` #FAF4F1 | label | 6.29 | 76.8 | yes |
| light | `destructive-soft-foreground` #A13439 | `accent` #F2EBE6 | label | 5.81 | 71.6 | yes |
| light | `destructive-soft-foreground` #A13439 | `sidebar` #FAF4F1 | label | 6.29 | 76.8 | yes |
| light | `destructive-soft-foreground` #A13439 | `sidebar-accent` #F2EBE6 | label | 5.81 | 71.6 | yes |
| light | `destructive-soft-foreground` #A13439 | `destructive-soft` #FFF3EF | label | 6.30 | 77.0 | yes |
| light | `info-soft-foreground` #39628A | `background` #FFFFFF | label | 6.39 | 81.6 | yes |
| light | `info-soft-foreground` #39628A | `card` #FFFFFF | label | 6.39 | 81.6 | yes |
| light | `info-soft-foreground` #39628A | `popover` #FFFFFF | label | 6.39 | 81.6 | yes |
| light | `info-soft-foreground` #39628A | `muted` #FAF4F1 | label | 5.86 | 75.7 | yes |
| light | `info-soft-foreground` #39628A | `accent` #F2EBE6 | label | 5.41 | 70.4 | yes |
| light | `info-soft-foreground` #39628A | `sidebar` #FAF4F1 | label | 5.86 | 75.7 | yes |
| light | `info-soft-foreground` #39628A | `sidebar-accent` #F2EBE6 | label | 5.41 | 70.4 | yes |
| light | `info-soft-foreground` #39628A | `info-soft` #EEF7FF | label | 5.90 | 76.1 | yes |
| light | `primary-foreground` #FFFFFF | `primary` #097028 | label | 6.25 | 85.7 | yes |
| light | `ai-on-fill` #FFFFFF | `ai-fill` #AE5092 | label | 4.81 | 78.3 | yes |
| light | `success-foreground` #FFFFFF | `success` #097028 | label | 6.25 | 85.7 | yes |
| light | `warning-foreground` #28201B | `warning` #D7B459 | label | 8.05 | 62.5 | yes |
| light | `destructive-foreground` #FFFFFF | `destructive` #A13439 | label | 6.85 | 87.8 | yes |
| light | `info-foreground` #FFFFFF | `info` #39628A | label | 6.39 | 86.7 | yes |
| light | `sidebar-primary-foreground` #FFFFFF | `sidebar-primary` #097028 | label | 6.25 | 85.7 | yes |
| light | `surface-inverse-foreground` #FAF4F1 | `surface-inverse` #3B312C | label | 11.60 | 95.5 | yes |
| light | `ring` #097028 | `background` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `card` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `popover` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `ring` #097028 | `muted` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `ring` #097028 | `accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `ring` #097028 | `sidebar` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `ring` #097028 | `sidebar-accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `ai-ring` #903778 | `background` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `ai-ring` #903778 | `card` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `ai-ring` #903778 | `popover` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `ai-ring` #903778 | `muted` #FAF4F1 | ui | 6.42 | 77.6 | yes |
| light | `ai-ring` #903778 | `accent` #F2EBE6 | ui | 5.93 | 72.4 | yes |
| light | `ai-ring` #903778 | `sidebar` #FAF4F1 | ui | 6.42 | 77.6 | yes |
| light | `ai-ring` #903778 | `sidebar-accent` #F2EBE6 | ui | 5.93 | 72.4 | yes |
| light | `ai-solid` #903778 | `background` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `ai-solid` #903778 | `card` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `ai-solid` #903778 | `popover` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `ai-solid` #903778 | `muted` #FAF4F1 | ui | 6.42 | 77.6 | yes |
| light | `ai-solid` #903778 | `accent` #F2EBE6 | ui | 5.93 | 72.4 | yes |
| light | `ai-solid` #903778 | `sidebar` #FAF4F1 | ui | 6.42 | 77.6 | yes |
| light | `ai-solid` #903778 | `sidebar-accent` #F2EBE6 | ui | 5.93 | 72.4 | yes |
| light | `control-line` #82746C | `background` #FFFFFF | ui | 4.50 | 71.3 | yes |
| light | `control-line` #82746C | `card` #FFFFFF | ui | 4.50 | 71.3 | yes |
| light | `control-line` #82746C | `popover` #FFFFFF | ui | 4.50 | 71.3 | yes |
| light | `control-line` #82746C | `muted` #FAF4F1 | ui | 4.13 | 65.4 | yes |
| light | `control-line` #82746C | `accent` #F2EBE6 | ui | 3.82 | 60.1 | yes |
| light | `control-line` #82746C | `sidebar` #FAF4F1 | ui | 4.13 | 65.4 | yes |
| light | `control-line` #82746C | `sidebar-accent` #F2EBE6 | ui | 3.82 | 60.1 | yes |
| light | `brand-solid` #097028 | `background` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `brand-solid` #097028 | `card` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `brand-solid` #097028 | `popover` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `brand-solid` #097028 | `muted` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `brand-solid` #097028 | `accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `brand-solid` #097028 | `sidebar` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `brand-solid` #097028 | `sidebar-accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `state-ready` #097028 | `background` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `state-ready` #097028 | `card` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `state-ready` #097028 | `popover` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `state-ready` #097028 | `muted` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `state-ready` #097028 | `accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `state-ready` #097028 | `sidebar` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `state-ready` #097028 | `sidebar-accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `state-working` #903778 | `background` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `state-working` #903778 | `card` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `state-working` #903778 | `popover` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `state-working` #903778 | `muted` #FAF4F1 | ui | 6.42 | 77.6 | yes |
| light | `state-working` #903778 | `accent` #F2EBE6 | ui | 5.93 | 72.4 | yes |
| light | `state-working` #903778 | `sidebar` #FAF4F1 | ui | 6.42 | 77.6 | yes |
| light | `state-working` #903778 | `sidebar-accent` #F2EBE6 | ui | 5.93 | 72.4 | yes |
| light | `state-needs-you` #BB732B | `background` #FFFFFF | ui | 3.75 | 64.7 | yes |
| light | `state-needs-you` #BB732B | `card` #FFFFFF | ui | 3.75 | 64.7 | yes |
| light | `state-needs-you` #BB732B | `popover` #FFFFFF | ui | 3.75 | 64.7 | yes |
| light | `state-needs-you` #BB732B | `muted` #FAF4F1 | ui | 3.44 | 58.8 | yes |
| light | `state-needs-you` #BB732B | `accent` #F2EBE6 | ui | 3.18 | 53.6 | yes |
| light | `state-needs-you` #BB732B | `sidebar` #FAF4F1 | ui | 3.44 | 58.8 | yes |
| light | `state-needs-you` #BB732B | `sidebar-accent` #F2EBE6 | ui | 3.18 | 53.6 | yes |
| light | `state-done` #097028 | `background` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `state-done` #097028 | `card` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `state-done` #097028 | `popover` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `state-done` #097028 | `muted` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `state-done` #097028 | `accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `state-done` #097028 | `sidebar` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `state-done` #097028 | `sidebar-accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `state-failed` #723838 | `background` #FFFFFF | ui | 8.98 | 90.3 | yes |
| light | `state-failed` #723838 | `card` #FFFFFF | ui | 8.98 | 90.3 | yes |
| light | `state-failed` #723838 | `popover` #FFFFFF | ui | 8.98 | 90.3 | yes |
| light | `state-failed` #723838 | `muted` #FAF4F1 | ui | 8.24 | 84.4 | yes |
| light | `state-failed` #723838 | `accent` #F2EBE6 | ui | 7.61 | 79.1 | yes |
| light | `state-failed` #723838 | `sidebar` #FAF4F1 | ui | 8.24 | 84.4 | yes |
| light | `state-failed` #723838 | `sidebar-accent` #F2EBE6 | ui | 7.61 | 79.1 | yes |
| light | `state-paused` #82746C | `background` #FFFFFF | ui | 4.50 | 71.3 | yes |
| light | `state-paused` #82746C | `card` #FFFFFF | ui | 4.50 | 71.3 | yes |
| light | `state-paused` #82746C | `popover` #FFFFFF | ui | 4.50 | 71.3 | yes |
| light | `state-paused` #82746C | `muted` #FAF4F1 | ui | 4.13 | 65.4 | yes |
| light | `state-paused` #82746C | `accent` #F2EBE6 | ui | 3.82 | 60.1 | yes |
| light | `state-paused` #82746C | `sidebar` #FAF4F1 | ui | 4.13 | 65.4 | yes |
| light | `state-paused` #82746C | `sidebar-accent` #F2EBE6 | ui | 3.82 | 60.1 | yes |
| light | `success-solid` #097028 | `background` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `success-solid` #097028 | `card` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `success-solid` #097028 | `popover` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `success-solid` #097028 | `muted` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `success-solid` #097028 | `accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `success-solid` #097028 | `sidebar` #FAF4F1 | ui | 5.74 | 74.7 | yes |
| light | `success-solid` #097028 | `sidebar-accent` #F2EBE6 | ui | 5.30 | 69.4 | yes |
| light | `warning-solid` #BB732B | `background` #FFFFFF | ui | 3.75 | 64.7 | yes |
| light | `warning-solid` #BB732B | `card` #FFFFFF | ui | 3.75 | 64.7 | yes |
| light | `warning-solid` #BB732B | `popover` #FFFFFF | ui | 3.75 | 64.7 | yes |
| light | `warning-solid` #BB732B | `muted` #FAF4F1 | ui | 3.44 | 58.8 | yes |
| light | `warning-solid` #BB732B | `accent` #F2EBE6 | ui | 3.18 | 53.6 | yes |
| light | `warning-solid` #BB732B | `sidebar` #FAF4F1 | ui | 3.44 | 58.8 | yes |
| light | `warning-solid` #BB732B | `sidebar-accent` #F2EBE6 | ui | 3.18 | 53.6 | yes |
| light | `destructive-solid` #723838 | `background` #FFFFFF | ui | 8.98 | 90.3 | yes |
| light | `destructive-solid` #723838 | `card` #FFFFFF | ui | 8.98 | 90.3 | yes |
| light | `destructive-solid` #723838 | `popover` #FFFFFF | ui | 8.98 | 90.3 | yes |
| light | `destructive-solid` #723838 | `muted` #FAF4F1 | ui | 8.24 | 84.4 | yes |
| light | `destructive-solid` #723838 | `accent` #F2EBE6 | ui | 7.61 | 79.1 | yes |
| light | `destructive-solid` #723838 | `sidebar` #FAF4F1 | ui | 8.24 | 84.4 | yes |
| light | `destructive-solid` #723838 | `sidebar-accent` #F2EBE6 | ui | 7.61 | 79.1 | yes |
| light | `info-solid` #467AB6 | `background` #FFFFFF | ui | 4.45 | 70.7 | yes |
| light | `info-solid` #467AB6 | `card` #FFFFFF | ui | 4.45 | 70.7 | yes |
| light | `info-solid` #467AB6 | `popover` #FFFFFF | ui | 4.45 | 70.7 | yes |
| light | `info-solid` #467AB6 | `muted` #FAF4F1 | ui | 4.08 | 64.8 | yes |
| light | `info-solid` #467AB6 | `accent` #F2EBE6 | ui | 3.77 | 59.5 | yes |
| light | `info-solid` #467AB6 | `sidebar` #FAF4F1 | ui | 4.08 | 64.8 | yes |
| light | `info-solid` #467AB6 | `sidebar-accent` #F2EBE6 | ui | 3.77 | 59.5 | yes |
| light | `ai-solid` #903778 | `ai-bg-subtle` #FFF1F8 | ui | 6.39 | 77.3 | yes |
| light | `ai-gradient-stop-1` #903778 | `background` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `ai-gradient-stop-1` #903778 | `card` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `ai-gradient-stop-1` #903778 | `popover` #FFFFFF | ui | 6.99 | 83.6 | yes |
| light | `ai-gradient-stop-2` #C55771 | `background` #FFFFFF | ui | 4.22 | 68.6 | yes |
| light | `ai-gradient-stop-2` #C55771 | `card` #FFFFFF | ui | 4.22 | 68.6 | yes |
| light | `ai-gradient-stop-2` #C55771 | `popover` #FFFFFF | ui | 4.22 | 68.6 | yes |
| light | `chart-1` #097028 | `card` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `chart-1` #097028 | `background` #FFFFFF | ui | 6.25 | 80.6 | yes |
| light | `chart-2` #356288 | `card` #FFFFFF | ui | 6.45 | 81.9 | yes |
| light | `chart-2` #356288 | `background` #FFFFFF | ui | 6.45 | 81.9 | yes |
| light | `chart-3` #947100 | `card` #FFFFFF | ui | 4.54 | 71.3 | yes |
| light | `chart-3` #947100 | `background` #FFFFFF | ui | 4.54 | 71.3 | yes |
| light | `chart-4` #2C686D | `card` #FFFFFF | ui | 6.35 | 81.4 | yes |
| light | `chart-4` #2C686D | `background` #FFFFFF | ui | 6.35 | 81.4 | yes |
| light | `chart-5` #724639 | `card` #FFFFFF | ui | 7.92 | 87.3 | yes |
| light | `chart-5` #724639 | `background` #FFFFFF | ui | 7.92 | 87.3 | yes |
| light | `chart-6` #775997 | `card` #FFFFFF | ui | 5.74 | 78.6 | yes |
| light | `chart-6` #775997 | `background` #FFFFFF | ui | 5.74 | 78.6 | yes |
| light | `chart-7` #889453 | `card` #FFFFFF | ui | 3.28 | 60.1 | yes |
| light | `chart-7` #889453 | `background` #FFFFFF | ui | 3.28 | 60.1 | yes |
| light | `chart-8` #5487A7 | `card` #FFFFFF | ui | 3.89 | 66.2 | yes |
| light | `chart-8` #5487A7 | `background` #FFFFFF | ui | 3.89 | 66.2 | yes |
| dark | `foreground` #F0EAE6 | `background` #1B1410 | body | 15.26 | 94.0 | yes |
| dark | `foreground` #F0EAE6 | `card` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `foreground` #F0EAE6 | `popover` #27201C | body | 13.45 | 92.5 | yes |
| dark | `foreground` #F0EAE6 | `muted` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `foreground` #F0EAE6 | `accent` #2E2722 | body | 12.32 | 91.3 | yes |
| dark | `foreground` #F0EAE6 | `sidebar` #160F0B | body | 15.91 | 94.4 | yes |
| dark | `foreground` #F0EAE6 | `sidebar-accent` #27201C | body | 13.45 | 92.5 | yes |
| dark | `card-foreground` #F0EAE6 | `background` #1B1410 | body | 15.26 | 94.0 | yes |
| dark | `card-foreground` #F0EAE6 | `card` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `card-foreground` #F0EAE6 | `popover` #27201C | body | 13.45 | 92.5 | yes |
| dark | `card-foreground` #F0EAE6 | `muted` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `card-foreground` #F0EAE6 | `accent` #2E2722 | body | 12.32 | 91.3 | yes |
| dark | `card-foreground` #F0EAE6 | `sidebar` #160F0B | body | 15.91 | 94.4 | yes |
| dark | `card-foreground` #F0EAE6 | `sidebar-accent` #27201C | body | 13.45 | 92.5 | yes |
| dark | `popover-foreground` #F0EAE6 | `background` #1B1410 | body | 15.26 | 94.0 | yes |
| dark | `popover-foreground` #F0EAE6 | `card` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `popover-foreground` #F0EAE6 | `popover` #27201C | body | 13.45 | 92.5 | yes |
| dark | `popover-foreground` #F0EAE6 | `muted` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `popover-foreground` #F0EAE6 | `accent` #2E2722 | body | 12.32 | 91.3 | yes |
| dark | `popover-foreground` #F0EAE6 | `sidebar` #160F0B | body | 15.91 | 94.4 | yes |
| dark | `popover-foreground` #F0EAE6 | `sidebar-accent` #27201C | body | 13.45 | 92.5 | yes |
| dark | `accent-foreground` #F0EAE6 | `background` #1B1410 | body | 15.26 | 94.0 | yes |
| dark | `accent-foreground` #F0EAE6 | `card` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `accent-foreground` #F0EAE6 | `popover` #27201C | body | 13.45 | 92.5 | yes |
| dark | `accent-foreground` #F0EAE6 | `muted` #211A16 | body | 14.39 | 93.3 | yes |
| dark | `accent-foreground` #F0EAE6 | `accent` #2E2722 | body | 12.32 | 91.3 | yes |
| dark | `accent-foreground` #F0EAE6 | `sidebar` #160F0B | body | 15.91 | 94.4 | yes |
| dark | `accent-foreground` #F0EAE6 | `sidebar-accent` #27201C | body | 13.45 | 92.5 | yes |
| dark | `muted-foreground` #C1B9B4 | `background` #1B1410 | label | 9.41 | 64.5 | yes |
| dark | `muted-foreground` #C1B9B4 | `card` #211A16 | label | 8.88 | 63.9 | yes |
| dark | `muted-foreground` #C1B9B4 | `popover` #27201C | label | 8.30 | 63.1 | yes |
| dark | `muted-foreground` #C1B9B4 | `muted` #211A16 | label | 8.88 | 63.9 | yes |
| dark | `muted-foreground` #C1B9B4 | `accent` #2E2722 | label | 7.60 | 61.9 | yes |
| dark | `muted-foreground` #C1B9B4 | `sidebar` #160F0B | label | 9.81 | 64.9 | yes |
| dark | `muted-foreground` #C1B9B4 | `sidebar-accent` #27201C | label | 8.30 | 63.1 | yes |
| dark | `sidebar-foreground` #DBD4D0 | `background` #1B1410 | label | 12.42 | 80.4 | yes |
| dark | `sidebar-foreground` #DBD4D0 | `card` #211A16 | label | 11.72 | 79.7 | yes |
| dark | `sidebar-foreground` #DBD4D0 | `popover` #27201C | label | 10.95 | 78.9 | yes |
| dark | `sidebar-foreground` #DBD4D0 | `muted` #211A16 | label | 11.72 | 79.7 | yes |
| dark | `sidebar-foreground` #DBD4D0 | `accent` #2E2722 | label | 10.03 | 77.7 | yes |
| dark | `sidebar-foreground` #DBD4D0 | `sidebar` #160F0B | label | 12.95 | 80.8 | yes |
| dark | `sidebar-foreground` #DBD4D0 | `sidebar-accent` #27201C | label | 10.95 | 78.9 | yes |
| dark | `secondary-foreground` #DBD4D0 | `background` #1B1410 | label | 12.42 | 80.4 | yes |
| dark | `secondary-foreground` #DBD4D0 | `card` #211A16 | label | 11.72 | 79.7 | yes |
| dark | `secondary-foreground` #DBD4D0 | `popover` #27201C | label | 10.95 | 78.9 | yes |
| dark | `secondary-foreground` #DBD4D0 | `muted` #211A16 | label | 11.72 | 79.7 | yes |
| dark | `secondary-foreground` #DBD4D0 | `accent` #2E2722 | label | 10.03 | 77.7 | yes |
| dark | `secondary-foreground` #DBD4D0 | `sidebar` #160F0B | label | 12.95 | 80.8 | yes |
| dark | `secondary-foreground` #DBD4D0 | `sidebar-accent` #27201C | label | 10.95 | 78.9 | yes |
| dark | `secondary-foreground` #DBD4D0 | `secondary` #27201C | label | 10.95 | 78.9 | yes |
| dark | `foreground-subtle` #A99D96 | `background` #1B1410 | disabled | 6.89 | 49.6 | yes |
| dark | `foreground-subtle` #A99D96 | `card` #211A16 | disabled | 6.50 | 48.9 | yes |
| dark | `foreground-subtle` #A99D96 | `popover` #27201C | disabled | 6.07 | 48.1 | yes |
| dark | `foreground-subtle` #A99D96 | `muted` #211A16 | disabled | 6.50 | 48.9 | yes |
| dark | `foreground-subtle` #A99D96 | `accent` #2E2722 | disabled | 5.56 | 46.9 | yes |
| dark | `foreground-subtle` #A99D96 | `sidebar` #160F0B | disabled | 7.18 | 49.9 | yes |
| dark | `foreground-subtle` #A99D96 | `sidebar-accent` #27201C | disabled | 6.07 | 48.1 | yes |
| dark | `ai-fg` #D7B6C9 | `background` #1B1410 | label | 9.90 | 67.2 | yes |
| dark | `ai-fg` #D7B6C9 | `card` #211A16 | label | 9.33 | 66.6 | yes |
| dark | `ai-fg` #D7B6C9 | `popover` #27201C | label | 8.72 | 65.8 | yes |
| dark | `ai-fg` #D7B6C9 | `muted` #211A16 | label | 9.33 | 66.6 | yes |
| dark | `ai-fg` #D7B6C9 | `accent` #2E2722 | label | 7.99 | 64.6 | yes |
| dark | `ai-fg` #D7B6C9 | `sidebar` #160F0B | label | 10.32 | 67.6 | yes |
| dark | `ai-fg` #D7B6C9 | `sidebar-accent` #27201C | label | 8.72 | 65.8 | yes |
| dark | `ai-fg` #D7B6C9 | `ai-bg-subtle` #341D2B | label | 8.42 | 65.2 | yes |
| dark | `brand-fg` #95E3A8 | `background` #1B1410 | label | 11.98 | 78.3 | yes |
| dark | `brand-fg` #95E3A8 | `card` #211A16 | label | 11.30 | 77.6 | yes |
| dark | `brand-fg` #95E3A8 | `popover` #27201C | label | 10.56 | 76.8 | yes |
| dark | `brand-fg` #95E3A8 | `muted` #211A16 | label | 11.30 | 77.6 | yes |
| dark | `brand-fg` #95E3A8 | `accent` #2E2722 | label | 9.68 | 75.6 | yes |
| dark | `brand-fg` #95E3A8 | `sidebar` #160F0B | label | 12.49 | 78.7 | yes |
| dark | `brand-fg` #95E3A8 | `sidebar-accent` #27201C | label | 10.56 | 76.8 | yes |
| dark | `brand-fg` #95E3A8 | `brand-soft` #142C1A | label | 9.84 | 75.8 | yes |
| dark | `success-soft-foreground` #95E3A8 | `background` #1B1410 | label | 11.98 | 78.3 | yes |
| dark | `success-soft-foreground` #95E3A8 | `card` #211A16 | label | 11.30 | 77.6 | yes |
| dark | `success-soft-foreground` #95E3A8 | `popover` #27201C | label | 10.56 | 76.8 | yes |
| dark | `success-soft-foreground` #95E3A8 | `muted` #211A16 | label | 11.30 | 77.6 | yes |
| dark | `success-soft-foreground` #95E3A8 | `accent` #2E2722 | label | 9.68 | 75.6 | yes |
| dark | `success-soft-foreground` #95E3A8 | `sidebar` #160F0B | label | 12.49 | 78.7 | yes |
| dark | `success-soft-foreground` #95E3A8 | `sidebar-accent` #27201C | label | 10.56 | 76.8 | yes |
| dark | `success-soft-foreground` #95E3A8 | `success-soft` #142C1A | label | 9.84 | 75.8 | yes |
| dark | `warning-soft-foreground` #F1CB8C | `background` #1B1410 | label | 11.84 | 77.5 | yes |
| dark | `warning-soft-foreground` #F1CB8C | `card` #211A16 | label | 11.16 | 76.8 | yes |
| dark | `warning-soft-foreground` #F1CB8C | `popover` #27201C | label | 10.43 | 76.0 | yes |
| dark | `warning-soft-foreground` #F1CB8C | `muted` #211A16 | label | 11.16 | 76.8 | yes |
| dark | `warning-soft-foreground` #F1CB8C | `accent` #2E2722 | label | 9.56 | 74.8 | yes |
| dark | `warning-soft-foreground` #F1CB8C | `sidebar` #160F0B | label | 12.34 | 77.9 | yes |
| dark | `warning-soft-foreground` #F1CB8C | `sidebar-accent` #27201C | label | 10.43 | 76.0 | yes |
| dark | `warning-soft-foreground` #F1CB8C | `warning-soft` #31230E | label | 9.92 | 75.3 | yes |
| dark | `destructive-soft-foreground` #E7B9B2 | `background` #1B1410 | label | 10.38 | 69.9 | yes |
| dark | `destructive-soft-foreground` #E7B9B2 | `card` #211A16 | label | 9.79 | 69.2 | yes |
| dark | `destructive-soft-foreground` #E7B9B2 | `popover` #27201C | label | 9.15 | 68.4 | yes |
| dark | `destructive-soft-foreground` #E7B9B2 | `muted` #211A16 | label | 9.79 | 69.2 | yes |
| dark | `destructive-soft-foreground` #E7B9B2 | `accent` #2E2722 | label | 8.38 | 67.2 | yes |
| dark | `destructive-soft-foreground` #E7B9B2 | `sidebar` #160F0B | label | 10.82 | 70.2 | yes |
| dark | `destructive-soft-foreground` #E7B9B2 | `sidebar-accent` #27201C | label | 9.15 | 68.4 | yes |
| dark | `destructive-soft-foreground` #E7B9B2 | `destructive-soft` #3B1C15 | label | 8.79 | 67.7 | yes |
| dark | `info-soft-foreground` #A6CEE3 | `background` #1B1410 | label | 10.88 | 72.5 | yes |
| dark | `info-soft-foreground` #A6CEE3 | `card` #211A16 | label | 10.26 | 71.9 | yes |
| dark | `info-soft-foreground` #A6CEE3 | `popover` #27201C | label | 9.59 | 71.0 | yes |
| dark | `info-soft-foreground` #A6CEE3 | `muted` #211A16 | label | 10.26 | 71.9 | yes |
| dark | `info-soft-foreground` #A6CEE3 | `accent` #2E2722 | label | 8.79 | 69.9 | yes |
| dark | `info-soft-foreground` #A6CEE3 | `sidebar` #160F0B | label | 11.34 | 72.9 | yes |
| dark | `info-soft-foreground` #A6CEE3 | `sidebar-accent` #27201C | label | 9.59 | 71.0 | yes |
| dark | `info-soft-foreground` #A6CEE3 | `info-soft` #132839 | label | 9.03 | 70.2 | yes |
| dark | `primary-foreground` #F0EAE6 | `primary` #0D762F | label | 4.83 | 70.5 | yes |
| dark | `ai-on-fill` #F0EAE6 | `ai-fill` #904476 | label | 5.38 | 73.5 | yes |
| dark | `success-foreground` #F0EAE6 | `success` #0D762F | label | 4.83 | 70.5 | yes |
| dark | `warning-foreground` #160F0B | `warning` #F1CB8C | label | 12.34 | 78.3 | yes |
| dark | `destructive-foreground` #F0EAE6 | `destructive` #A33C3A | label | 5.40 | 73.3 | yes |
| dark | `info-foreground` #F0EAE6 | `info` #416590 | label | 5.05 | 72.1 | yes |
| dark | `sidebar-primary-foreground` #F0EAE6 | `sidebar-primary` #0D762F | label | 4.83 | 70.5 | yes |
| dark | `surface-inverse-foreground` #1B1410 | `surface-inverse` #F0EAE6 | label | 15.26 | 93.0 | yes |
| dark | `ring` #7BCA93 | `background` #1B1410 | ui | 9.28 | 63.9 | yes |
| dark | `ring` #7BCA93 | `card` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `ring` #7BCA93 | `popover` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `ring` #7BCA93 | `muted` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `ring` #7BCA93 | `accent` #2E2722 | ui | 7.49 | 61.3 | yes |
| dark | `ring` #7BCA93 | `sidebar` #160F0B | ui | 9.67 | 64.3 | yes |
| dark | `ring` #7BCA93 | `sidebar-accent` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `ai-ring` #EF88D0 | `background` #1B1410 | ui | 7.89 | 56.0 | yes |
| dark | `ai-ring` #EF88D0 | `card` #211A16 | ui | 7.44 | 55.4 | yes |
| dark | `ai-ring` #EF88D0 | `popover` #27201C | ui | 6.95 | 54.6 | yes |
| dark | `ai-ring` #EF88D0 | `muted` #211A16 | ui | 7.44 | 55.4 | yes |
| dark | `ai-ring` #EF88D0 | `accent` #2E2722 | ui | 6.37 | 53.4 | yes |
| dark | `ai-ring` #EF88D0 | `sidebar` #160F0B | ui | 8.22 | 56.4 | yes |
| dark | `ai-ring` #EF88D0 | `sidebar-accent` #27201C | ui | 6.95 | 54.6 | yes |
| dark | `ai-solid` #EF88D0 | `background` #1B1410 | ui | 7.89 | 56.0 | yes |
| dark | `ai-solid` #EF88D0 | `card` #211A16 | ui | 7.44 | 55.4 | yes |
| dark | `ai-solid` #EF88D0 | `popover` #27201C | ui | 6.95 | 54.6 | yes |
| dark | `ai-solid` #EF88D0 | `muted` #211A16 | ui | 7.44 | 55.4 | yes |
| dark | `ai-solid` #EF88D0 | `accent` #2E2722 | ui | 6.37 | 53.4 | yes |
| dark | `ai-solid` #EF88D0 | `sidebar` #160F0B | ui | 8.22 | 56.4 | yes |
| dark | `ai-solid` #EF88D0 | `sidebar-accent` #27201C | ui | 6.95 | 54.6 | yes |
| dark | `control-line` #A99D96 | `background` #1B1410 | ui | 6.89 | 49.6 | yes |
| dark | `control-line` #A99D96 | `card` #211A16 | ui | 6.50 | 48.9 | yes |
| dark | `control-line` #A99D96 | `popover` #27201C | ui | 6.07 | 48.1 | yes |
| dark | `control-line` #A99D96 | `muted` #211A16 | ui | 6.50 | 48.9 | yes |
| dark | `control-line` #A99D96 | `accent` #2E2722 | ui | 5.56 | 46.9 | yes |
| dark | `control-line` #A99D96 | `sidebar` #160F0B | ui | 7.18 | 49.9 | yes |
| dark | `control-line` #A99D96 | `sidebar-accent` #27201C | ui | 6.07 | 48.1 | yes |
| dark | `brand-solid` #7BCA93 | `background` #1B1410 | ui | 9.28 | 63.9 | yes |
| dark | `brand-solid` #7BCA93 | `card` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `brand-solid` #7BCA93 | `popover` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `brand-solid` #7BCA93 | `muted` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `brand-solid` #7BCA93 | `accent` #2E2722 | ui | 7.49 | 61.3 | yes |
| dark | `brand-solid` #7BCA93 | `sidebar` #160F0B | ui | 9.67 | 64.3 | yes |
| dark | `brand-solid` #7BCA93 | `sidebar-accent` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `state-ready` #7BCA93 | `background` #1B1410 | ui | 9.28 | 63.9 | yes |
| dark | `state-ready` #7BCA93 | `card` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `state-ready` #7BCA93 | `popover` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `state-ready` #7BCA93 | `muted` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `state-ready` #7BCA93 | `accent` #2E2722 | ui | 7.49 | 61.3 | yes |
| dark | `state-ready` #7BCA93 | `sidebar` #160F0B | ui | 9.67 | 64.3 | yes |
| dark | `state-ready` #7BCA93 | `sidebar-accent` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `state-working` #EF88D0 | `background` #1B1410 | ui | 7.89 | 56.0 | yes |
| dark | `state-working` #EF88D0 | `card` #211A16 | ui | 7.44 | 55.4 | yes |
| dark | `state-working` #EF88D0 | `popover` #27201C | ui | 6.95 | 54.6 | yes |
| dark | `state-working` #EF88D0 | `muted` #211A16 | ui | 7.44 | 55.4 | yes |
| dark | `state-working` #EF88D0 | `accent` #2E2722 | ui | 6.37 | 53.4 | yes |
| dark | `state-working` #EF88D0 | `sidebar` #160F0B | ui | 8.22 | 56.4 | yes |
| dark | `state-working` #EF88D0 | `sidebar-accent` #27201C | ui | 6.95 | 54.6 | yes |
| dark | `state-needs-you` #CA9E19 | `background` #1B1410 | ui | 7.29 | 52.3 | yes |
| dark | `state-needs-you` #CA9E19 | `card` #211A16 | ui | 6.88 | 51.7 | yes |
| dark | `state-needs-you` #CA9E19 | `popover` #27201C | ui | 6.43 | 50.9 | yes |
| dark | `state-needs-you` #CA9E19 | `muted` #211A16 | ui | 6.88 | 51.7 | yes |
| dark | `state-needs-you` #CA9E19 | `accent` #2E2722 | ui | 5.89 | 49.7 | yes |
| dark | `state-needs-you` #CA9E19 | `sidebar` #160F0B | ui | 7.60 | 52.7 | yes |
| dark | `state-needs-you` #CA9E19 | `sidebar-accent` #27201C | ui | 6.43 | 50.9 | yes |
| dark | `state-done` #7BCA93 | `background` #1B1410 | ui | 9.28 | 63.9 | yes |
| dark | `state-done` #7BCA93 | `card` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `state-done` #7BCA93 | `popover` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `state-done` #7BCA93 | `muted` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `state-done` #7BCA93 | `accent` #2E2722 | ui | 7.49 | 61.3 | yes |
| dark | `state-done` #7BCA93 | `sidebar` #160F0B | ui | 9.67 | 64.3 | yes |
| dark | `state-done` #7BCA93 | `sidebar-accent` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `state-failed` #DC8A62 | `background` #1B1410 | ui | 6.81 | 49.3 | yes |
| dark | `state-failed` #DC8A62 | `card` #211A16 | ui | 6.42 | 48.7 | yes |
| dark | `state-failed` #DC8A62 | `popover` #27201C | ui | 6.00 | 47.8 | yes |
| dark | `state-failed` #DC8A62 | `muted` #211A16 | ui | 6.42 | 48.7 | yes |
| dark | `state-failed` #DC8A62 | `accent` #2E2722 | ui | 5.49 | 46.7 | yes |
| dark | `state-failed` #DC8A62 | `sidebar` #160F0B | ui | 7.09 | 49.7 | yes |
| dark | `state-failed` #DC8A62 | `sidebar-accent` #27201C | ui | 6.00 | 47.8 | yes |
| dark | `state-paused` #A99D96 | `background` #1B1410 | ui | 6.89 | 49.6 | yes |
| dark | `state-paused` #A99D96 | `card` #211A16 | ui | 6.50 | 48.9 | yes |
| dark | `state-paused` #A99D96 | `popover` #27201C | ui | 6.07 | 48.1 | yes |
| dark | `state-paused` #A99D96 | `muted` #211A16 | ui | 6.50 | 48.9 | yes |
| dark | `state-paused` #A99D96 | `accent` #2E2722 | ui | 5.56 | 46.9 | yes |
| dark | `state-paused` #A99D96 | `sidebar` #160F0B | ui | 7.18 | 49.9 | yes |
| dark | `state-paused` #A99D96 | `sidebar-accent` #27201C | ui | 6.07 | 48.1 | yes |
| dark | `success-solid` #7BCA93 | `background` #1B1410 | ui | 9.28 | 63.9 | yes |
| dark | `success-solid` #7BCA93 | `card` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `success-solid` #7BCA93 | `popover` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `success-solid` #7BCA93 | `muted` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `success-solid` #7BCA93 | `accent` #2E2722 | ui | 7.49 | 61.3 | yes |
| dark | `success-solid` #7BCA93 | `sidebar` #160F0B | ui | 9.67 | 64.3 | yes |
| dark | `success-solid` #7BCA93 | `sidebar-accent` #27201C | ui | 8.18 | 62.5 | yes |
| dark | `warning-solid` #CA9E19 | `background` #1B1410 | ui | 7.29 | 52.3 | yes |
| dark | `warning-solid` #CA9E19 | `card` #211A16 | ui | 6.88 | 51.7 | yes |
| dark | `warning-solid` #CA9E19 | `popover` #27201C | ui | 6.43 | 50.9 | yes |
| dark | `warning-solid` #CA9E19 | `muted` #211A16 | ui | 6.88 | 51.7 | yes |
| dark | `warning-solid` #CA9E19 | `accent` #2E2722 | ui | 5.89 | 49.7 | yes |
| dark | `warning-solid` #CA9E19 | `sidebar` #160F0B | ui | 7.60 | 52.7 | yes |
| dark | `warning-solid` #CA9E19 | `sidebar-accent` #27201C | ui | 6.43 | 50.9 | yes |
| dark | `destructive-solid` #DC8A62 | `background` #1B1410 | ui | 6.81 | 49.3 | yes |
| dark | `destructive-solid` #DC8A62 | `card` #211A16 | ui | 6.42 | 48.7 | yes |
| dark | `destructive-solid` #DC8A62 | `popover` #27201C | ui | 6.00 | 47.8 | yes |
| dark | `destructive-solid` #DC8A62 | `muted` #211A16 | ui | 6.42 | 48.7 | yes |
| dark | `destructive-solid` #DC8A62 | `accent` #2E2722 | ui | 5.49 | 46.7 | yes |
| dark | `destructive-solid` #DC8A62 | `sidebar` #160F0B | ui | 7.09 | 49.7 | yes |
| dark | `destructive-solid` #DC8A62 | `sidebar-accent` #27201C | ui | 6.00 | 47.8 | yes |
| dark | `info-solid` #81B0DA | `background` #1B1410 | ui | 7.93 | 56.1 | yes |
| dark | `info-solid` #81B0DA | `card` #211A16 | ui | 7.48 | 55.4 | yes |
| dark | `info-solid` #81B0DA | `popover` #27201C | ui | 6.99 | 54.6 | yes |
| dark | `info-solid` #81B0DA | `muted` #211A16 | ui | 7.48 | 55.4 | yes |
| dark | `info-solid` #81B0DA | `accent` #2E2722 | ui | 6.41 | 53.4 | yes |
| dark | `info-solid` #81B0DA | `sidebar` #160F0B | ui | 8.27 | 56.5 | yes |
| dark | `info-solid` #81B0DA | `sidebar-accent` #27201C | ui | 6.99 | 54.6 | yes |
| dark | `ai-solid` #EF88D0 | `ai-bg-subtle` #341D2B | ui | 6.71 | 54.0 | yes |
| dark | `ai-gradient-stop-1` #EF88D0 | `background` #1B1410 | ui | 7.89 | 56.0 | yes |
| dark | `ai-gradient-stop-1` #EF88D0 | `card` #211A16 | ui | 7.44 | 55.4 | yes |
| dark | `ai-gradient-stop-1` #EF88D0 | `popover` #27201C | ui | 6.95 | 54.6 | yes |
| dark | `ai-gradient-stop-2` #E5819C | `background` #1B1410 | ui | 6.89 | 49.9 | yes |
| dark | `ai-gradient-stop-2` #E5819C | `card` #211A16 | ui | 6.50 | 49.3 | yes |
| dark | `ai-gradient-stop-2` #E5819C | `popover` #27201C | ui | 6.07 | 48.4 | yes |
| dark | `chart-1` #7BCA93 | `card` #211A16 | ui | 8.75 | 63.3 | yes |
| dark | `chart-1` #7BCA93 | `background` #1B1410 | ui | 9.28 | 63.9 | yes |
| dark | `chart-2` #9FB9DE | `card` #211A16 | ui | 8.55 | 62.0 | yes |
| dark | `chart-2` #9FB9DE | `background` #1B1410 | ui | 9.07 | 62.6 | yes |
| dark | `chart-3` #F1CB8C | `card` #211A16 | ui | 11.16 | 76.8 | yes |
| dark | `chart-3` #F1CB8C | `background` #1B1410 | ui | 11.84 | 77.5 | yes |
| dark | `chart-4` #A7CECF | `card` #211A16 | ui | 10.11 | 71.0 | yes |
| dark | `chart-4` #A7CECF | `background` #1B1410 | ui | 10.72 | 71.6 | yes |
| dark | `chart-5` #D9A7A0 | `card` #211A16 | ui | 8.16 | 59.6 | yes |
| dark | `chart-5` #D9A7A0 | `background` #1B1410 | ui | 8.65 | 60.3 | yes |
| dark | `chart-6` #AA8ED1 | `card` #211A16 | ui | 6.13 | 46.5 | yes |
| dark | `chart-6` #AA8ED1 | `background` #1B1410 | ui | 6.50 | 47.1 | yes |
| dark | `chart-7` #CBD596 | `card` #211A16 | ui | 11.03 | 76.1 | yes |
| dark | `chart-7` #CBD596 | `background` #1B1410 | ui | 11.69 | 76.7 | yes |
| dark | `chart-8` #87B9D7 | `card` #211A16 | ui | 8.13 | 59.5 | yes |
| dark | `chart-8` #87B9D7 | `background` #1B1410 | ui | 8.62 | 60.1 | yes |

### 9.x Colour-vision deficiency separation (deltaE OK between simulated colours, Machado 2009 severity 1.0)

Brand and success are the same green by design and are separated by form (filled action vs soft badge with a check glyph), so that pair is not scored.

| Mode | Set | Pair | Normal | Deuteranopia | Protanopia | Tritanopia |
|---|---|---|---|---|---|---|
| light | solid | brand/ai | 0.279 | 0.108 | 0.177 | 0.215 |
| light | solid | brand/warning | 0.229 | 0.158 | 0.075 | 0.261 |
| light | solid | brand/error | 0.206 | 0.065 | 0.145 | 0.2 |
| light | solid | brand/info | 0.219 | 0.194 | 0.206 | 0.097 |
| light | solid | ai/success | 0.279 | 0.108 | 0.177 | 0.215 |
| light | solid | ai/warning | 0.223 | 0.211 | 0.23 | 0.146 |
| light | solid | ai/error | 0.119 | 0.098 | 0.107 | 0.072 |
| light | solid | ai/info | 0.195 | 0.104 | 0.162 | 0.24 |
| light | solid | success/warning | 0.229 | 0.158 | 0.075 | 0.261 |
| light | solid | success/error | 0.206 | 0.065 | 0.145 | 0.2 |
| light | solid | success/info | 0.219 | 0.194 | 0.206 | 0.097 |
| light | solid | warning/error | 0.221 | 0.222 | 0.218 | 0.209 |
| light | solid | warning/info | 0.237 | 0.231 | 0.204 | 0.237 |
| light | solid | error/info | 0.231 | 0.201 | 0.244 | 0.253 |
| light | fg | brand/ai | 0.279 | 0.108 | 0.177 | 0.215 |
| light | fg | brand/warning | 0.18 | 0.036 | 0.046 | 0.197 |
| light | fg | brand/error | 0.25 | 0.018 | 0.105 | 0.266 |
| light | fg | brand/info | 0.173 | 0.146 | 0.157 | 0.027 |
| light | fg | ai/warning | 0.139 | 0.114 | 0.138 | 0.041 |
| light | fg | ai/error | 0.103 | 0.105 | 0.108 | 0.062 |
| light | fg | ai/info | 0.164 | 0.04 | 0.069 | 0.209 |
| light | fg | warning/error | 0.076 | 0.019 | 0.061 | 0.074 |
| light | fg | warning/info | 0.168 | 0.154 | 0.132 | 0.195 |
| light | fg | error/info | 0.206 | 0.144 | 0.133 | 0.264 |
| light | chart min pair | | 0.054 (chart-2/chart-4) | 0.04 (chart-2/chart-6) | 0.024 (chart-2/chart-6) | 0.011 (chart-2/chart-4) |
| dark | solid | brand/ai | 0.263 | 0.087 | 0.165 | 0.228 |
| dark | solid | brand/warning | 0.148 | 0.108 | 0.134 | 0.188 |
| dark | solid | brand/error | 0.192 | 0.071 | 0.138 | 0.237 |
| dark | solid | brand/info | 0.144 | 0.128 | 0.135 | 0.044 |
| dark | solid | ai/success | 0.263 | 0.087 | 0.165 | 0.228 |
| dark | solid | ai/warning | 0.241 | 0.187 | 0.221 | 0.067 |
| dark | solid | ai/error | 0.158 | 0.138 | 0.157 | 0.055 |
| dark | solid | ai/info | 0.177 | 0.045 | 0.049 | 0.224 |
| dark | solid | success/warning | 0.148 | 0.108 | 0.134 | 0.188 |
| dark | solid | success/error | 0.192 | 0.071 | 0.138 | 0.237 |
| dark | solid | success/info | 0.144 | 0.128 | 0.135 | 0.044 |
| dark | solid | warning/error | 0.095 | 0.054 | 0.079 | 0.05 |
| dark | solid | warning/info | 0.218 | 0.218 | 0.22 | 0.181 |
| dark | solid | error/info | 0.193 | 0.166 | 0.169 | 0.229 |
| dark | fg | brand/ai | 0.162 | 0.069 | 0.12 | 0.138 |
| dark | fg | brand/warning | 0.121 | 0.047 | 0.044 | 0.159 |
| dark | fg | brand/error | 0.151 | 0.028 | 0.09 | 0.161 |
| dark | fg | brand/info | 0.117 | 0.094 | 0.106 | 0.037 |
| dark | fg | ai/warning | 0.118 | 0.115 | 0.118 | 0.062 |
| dark | fg | ai/error | 0.042 | 0.043 | 0.039 | 0.033 |
| dark | fg | ai/info | 0.083 | 0.036 | 0.053 | 0.11 |
| dark | fg | warning/error | 0.08 | 0.073 | 0.08 | 0.037 |
| dark | fg | warning/info | 0.142 | 0.141 | 0.124 | 0.143 |
| dark | fg | error/info | 0.104 | 0.073 | 0.07 | 0.137 |
| dark | chart min pair | | 0.031 (chart-2/chart-8) | 0.011 (chart-1/chart-5) | 0.01 (chart-2/chart-8) | 0.026 (chart-1/chart-8) |

### 9.x Generic-palette detector (nearest of 1353 reference colours)

Chromatic colours must clear deltaE OK 0.04. Tints (50, 100, dark subtle bgs), shades (950) and neutrals cannot clear it at any hue because every system ships a near-white and a near-black; they are judged by tint distance at matched lightness instead (a/b plane, target at least 0.008).

#### Minimum distance per ramp and class

| Ramp | Class | Min dE OK | At | Nearest reference | Bar |
|---|---|---|---|---|---|
| neutral | neutral | 0.006 | neutral-50 `#FAF4F1` | untitled-ui error-50 #FEF3F2 | tint 0.007 at neutral-50 |
| green | tint/shade | 0.009 | green-100 `#CDF9DA` | untitled-ui success-v3-100 #D1FADF | exempt band |
| green | identity | 0.017 | green-600 `#098630` | tailwind-v4/shadcn-v4 green-700 #00813A | 0.030 (green identity band) |
| ai | tint/shade | 0.004 | ai-50 `#FFF1F8` | tailwind-v3 pink-50 #FDF2F8 | exempt band |
| ai | chromatic | 0.042 | ai-900 `#4E1F45` | untitled-ui fuchsia-950 #47104C | 0.040 |
| error | tint/shade | 0.004 | error-50 `#FFF3EF` | untitled-ui error-50 #FEF3F2 | exempt band |
| error | chromatic | 0.042 | error-700 `#A13439` | material-3 error #B3261E | 0.040 |
| warning | tint/shade | 0.011 | warning-100 `#FBECC3` | untitled-ui warning-100 #FEF0C7 | exempt band |
| warning | chromatic | 0.042 | warning-200 `#E3D99B` | untitled-ui orange-200 #F9DBAF | 0.040 |
| info | tint/shade | 0.003 | info-50 `#EEF7FF` | tailwind-v3 blue-50 #EFF6FF | exempt band |
| info | chromatic | 0.034 | info-800 `#2B5077` | tailwind-v3 sky-800 #075985 | 0.040 |
| neutral-dark | neutral | 0.005 | neutral-d7 `#473F3A` | tailwind-v4/shadcn-v4 stone-700 #44403B | tint 0.003 at neutral-d10 |
| green-dark | tint/shade | 0.011 | green-d-subtle `#142C1A` | radix green-dark-3 #132D21 | exempt band |
| green-dark | identity | 0.025 | green-d-border `#2C4F31` | radix grass-dark-5 #25482D | 0.030 (green identity band) |
| ai-dark | tint/shade | 0.035 | ai-d-fg `#D7B6C9` | radix crimson-7 #EAACC3 | exempt band |
| ai-dark | chromatic | 0.046 | ai-d-solid `#EF88D0` | radix pink-8 #DD93C2 | 0.040 |
| error-dark | tint/shade | 0.015 | error-d-subtle `#3B1C15` | radix tomato-dark-3 #391714 | exempt band |
| error-dark | chromatic | 0.042 | error-d-border `#673A35` | radix tomato-dark-6 #6E2920 | 0.040 |
| warning-dark | tint/shade | 0.011 | warning-d-subtle `#31230E` | radix amber-dark-3 #302008 | exempt band |
| warning-dark | chromatic | 0.042 | warning-d-fg `#F1CB8C` | shadcn v3-chart-4 #E8C468 | 0.040 |
| info-dark | tint/shade | 0.014 | info-d-subtleHover `#173146` | tailwind-v3 cyan-950 #083344 | exempt band |
| info-dark | chromatic | 0.042 | info-d-fillHover `#3876A8` | radix blue-dark-8 #2870BD | 0.040 |
| chart | chromatic | 0.042 | chart-4 `#2C686D` | radix jade-dark-7 #246854 | 0.040 |
| chart-dark | chromatic | 0.042 | chart-d-3 `#F1CB8C` | shadcn v3-chart-4 #E8C468 | 0.040 |
| gradient | chromatic | 0.043 | ai-gradient-dark-2 `#E5819C` | radix red-8 #EB8E90 | 0.040 |

#### Every colour

| Group | Token | Hex | OKLCH | Nearest reference | dE OK | Class | Verdict |
|---|---|---|---|---|---|---|---|
| neutral | neutral-50 | `#FAF4F1` | oklch(97.1% 0.008 48.7) | untitled-ui error-50 #FEF3F2 | 0.006 | neutral | tint 0.007 low |
| neutral | neutral-100 | `#F2EBE6` | oklch(94.4% 0.010 58.2) | anthropic ivory #F0EEE6 | 0.008 | neutral | tint 0.008 ok |
| neutral | neutral-200 | `#E3DAD5` | oklch(89.4% 0.012 51.3) | radix sand-6 #DAD9D6 | 0.013 | neutral | tint 0.008 low |
| neutral | neutral-300 | `#D1C7C1` | oklch(83.6% 0.014 53.3) | vercel-geist gray-500 #C9C9C9 | 0.014 | neutral | tint 0.007 low |
| neutral | neutral-400 | `#B9ADA6` | oklch(75.6% 0.017 52.5) | radix sand-dark-11 #B5B3AD | 0.016 | neutral | tint 0.007 low |
| neutral | neutral-500 | `#A0938B` | oklch(67.2% 0.019 53.8) | vercel-geist gray-700 #8F8F8F | 0.029 | neutral | tint 0.008 low |
| neutral | neutral-600 | `#82746C` | oklch(56.9% 0.021 51.8) | untitled-ui gray-warm-500 #79716B | 0.017 | neutral | tint 0.008 ok |
| neutral | neutral-700 | `#685B54` | oklch(48.2% 0.020 50.1) | radix sand-dark-8 #62605B | 0.017 | neutral | tint 0.010 ok |
| neutral | neutral-800 | `#524640` | oklch(40.4% 0.019 48.2) | radix sand-dark-7 #494844 | 0.016 | neutral | tint 0.010 ok |
| neutral | neutral-900 | `#3B312C` | oklch(32.2% 0.017 48.2) | radix sand-dark-5 #31312E | 0.018 | neutral | tint 0.009 ok |
| neutral | neutral-950 | `#28201B` | oklch(25.1% 0.015 53.8) | radix sand-12 #21201C | 0.014 | neutral | tint 0.009 ok |
| green | green-50 | `#E7FCED` | oklch(97.2% 0.030 154.7) | untitled-ui success-50 #ECFDF3 | 0.011 | tint/shade | exempt band |
| green | green-100 | `#CDF9DA` | oklch(94.3% 0.061 154.4) | untitled-ui success-v3-100 #D1FADF | 0.009 | tint/shade | exempt band |
| green | green-200 | `#A3F1B0` | oklch(89.1% 0.118 148.8) | untitled-ui success-v3-200 #A6F4C5 | 0.027 | identity | **under 0.03** |
| green | green-300 | `#78E38B` | oklch(83.0% 0.158 148.0) | untitled-ui green-300 #73E2A3 | 0.031 | identity | identity band ok |
| green | green-400 | `#51CD67` | oklch(75.5% 0.180 146.9) | untitled-ui green-400 #3CCB7F | 0.031 | identity | identity band ok |
| green | green-500 | `#04B049` | oklch(66.1% 0.188 148.4) | untitled-ui green-500 #16B364 | 0.030 | identity | identity band ok |
| green | green-600 | `#098630` | oklch(54.1% 0.158 146.9) | tailwind-v4/shadcn-v4 green-700 #00813A | 0.017 | identity | **under 0.03** |
| green | green-700 | `#097028` | oklch(47.6% 0.138 147.0) | untitled-ui green-700 #087443 | 0.032 | identity | identity band ok |
| green | green-800 | `#075B22` | oklch(41.2% 0.116 147.8) | untitled-ui green-800 #095C37 | 0.027 | identity | **under 0.03** |
| green | green-900 | `#033F18` | oklch(32.2% 0.088 149.2) | radix green-dark-4 #113B29 | 0.035 | identity | identity band ok |
| green | green-950 | `#012A13` | oklch(25.1% 0.062 153.7) | tailwind-v4/shadcn-v4 green-950 #032E15 | 0.016 | tint/shade | exempt band |
| ai | ai-50 | `#FFF1F8` | oklch(97.1% 0.018 345.6) | tailwind-v3 pink-50 #FDF2F8 | 0.004 | tint/shade | exempt band |
| ai | ai-100 | `#FFE4F1` | oklch(94.4% 0.034 347.0) | tailwind-v4/shadcn-v4 pink-100 #FCE7F3 | 0.007 | tint/shade | exempt band |
| ai | ai-200 | `#E7CAD1` | oklch(86.5% 0.034 1.5) | untitled-ui gray-warm-300 #D7D3D0 | 0.031 | tint/shade | exempt band |
| ai | ai-300 | `#D6B5BF` | oklch(80.5% 0.040 357.9) | radix mauve-8 #BCBAC7 | 0.038 | tint/shade | exempt band |
| ai | ai-400 | `#CBA0BF` | oklch(75.5% 0.065 336.5) | radix pink-8 #DD93C2 | 0.042 | chromatic | clear |
| ai | ai-500 | `#CD72AE` | oklch(67.2% 0.136 341.4) | tailwind-v3 pink-400 #F472B6 | 0.070 | chromatic | clear |
| ai | ai-600 | `#AE5092` | oklch(57.1% 0.146 340.2) | radix plum-10 #A144AF | 0.065 | chromatic | clear |
| ai | ai-700 | `#903778` | oklch(48.3% 0.143 339.6) | untitled-ui pink-800 #9E165F | 0.057 | chromatic | clear |
| ai | ai-800 | `#712960` | oklch(40.6% 0.123 338.0) | tailwind-v3 fuchsia-900 #701A75 | 0.048 | chromatic | clear |
| ai | ai-900 | `#4E1F45` | oklch(32.3% 0.089 335.4) | untitled-ui fuchsia-950 #47104C | 0.042 | chromatic | clear |
| ai | ai-950 | `#34142E` | oklch(25.1% 0.065 335.0) | radix red-dark-3 #3B1219 | 0.042 | tint/shade | clear |
| error | error-50 | `#FFF3EF` | oklch(97.2% 0.014 39.4) | untitled-ui error-50 #FEF3F2 | 0.004 | tint/shade | exempt band |
| error | error-100 | `#FFE7DE` | oklch(94.5% 0.029 41.7) | untitled-ui error-100 #FEE4E2 | 0.011 | tint/shade | exempt band |
| error | error-200 | `#ECCBB6` | oklch(86.5% 0.047 54.4) | radix tomato-5 #FFCDC2 | 0.034 | tint/shade | exempt band |
| error | error-300 | `#E2B79C` | oklch(81.1% 0.062 53.7) | material-3 dark-error #F2B8B5 | 0.043 | chromatic | clear |
| error | error-400 | `#DC9263` | oklch(72.4% 0.109 52.6) | anthropic kraft #D4A27F | 0.042 | chromatic | clear |
| error | error-500 | `#D66C6B` | oklch(65.5% 0.134 22.0) | anthropic book-cloth #CC785C | 0.042 | chromatic | clear |
| error | error-600 | `#B35A56` | oklch(57.4% 0.116 24.0) | radix red-dark-8 #B54548 | 0.042 | chromatic | clear |
| error | error-700 | `#A13439` | oklch(48.7% 0.144 21.7) | material-3 error #B3261E | 0.042 | chromatic | clear |
| error | error-800 | `#723838` | oklch(41.6% 0.082 21.2) | radix tomato-dark-6 #6E2920 | 0.043 | chromatic | clear |
| error | error-900 | `#472929` | oklch(31.9% 0.045 19.9) | untitled-ui orange-950 #511C10 | 0.043 | tint/shade | clear |
| error | error-950 | `#3E1007` | oklch(25.0% 0.074 33.3) | tailwind-v3 orange-950 #431407 | 0.017 | tint/shade | exempt band |
| warning | warning-50 | `#FCF6E3` | oklch(97.3% 0.026 92.4) | untitled-ui yellow-50 #FEFBE8 | 0.013 | tint/shade | exempt band |
| warning | warning-100 | `#FBECC3` | oklch(94.5% 0.056 90.3) | untitled-ui warning-100 #FEF0C7 | 0.011 | tint/shade | exempt band |
| warning | warning-200 | `#E3D99B` | oklch(87.9% 0.081 100.1) | untitled-ui orange-200 #F9DBAF | 0.042 | chromatic | clear |
| warning | warning-300 | `#E9C790` | oklch(84.6% 0.081 79.3) | shadcn v3-chart-4 #E8C468 | 0.043 | chromatic | clear |
| warning | warning-400 | `#D7B459` | oklch(78.3% 0.117 88.5) | radix amber-8 #E2A336 | 0.043 | chromatic | clear |
| warning | warning-500 | `#D0914D` | oklch(70.6% 0.114 66.2) | shadcn v3-dark-chart-3 #E88C30 | 0.042 | chromatic | clear |
| warning | warning-600 | `#BB732B` | oklch(62.1% 0.124 61.4) | radix amber-11 #AB6400 | 0.051 | chromatic | clear |
| warning | warning-700 | `#8F5436` | oklch(50.7% 0.090 46.9) | tailwind-v3 yellow-800 #854D0E | 0.042 | chromatic | clear |
| warning | warning-800 | `#5F402F` | oklch(40.2% 0.051 49.5) | radix amber-dark-6 #5C3D05 | 0.042 | tint/shade | clear |
| warning | warning-900 | `#432A22` | oklch(31.3% 0.040 38.5) | radix sand-dark-5 #31312E | 0.039 | tint/shade | exempt band |
| warning | warning-950 | `#341A09` | oklch(25.0% 0.050 51.7) | radix amber-dark-3 #302008 | 0.021 | tint/shade | exempt band |
| info | info-50 | `#EEF7FF` | oklch(97.2% 0.014 244.7) | tailwind-v3 blue-50 #EFF6FF | 0.003 | tint/shade | exempt band |
| info | info-100 | `#DDEFFF` | oklch(94.4% 0.029 244.9) | tailwind-v4/shadcn-v4 sky-100 #DFF2FE | 0.009 | tint/shade | exempt band |
| info | info-200 | `#BFE1FF` | oklch(89.5% 0.055 245.1) | radix blue-5 #C2E5FF | 0.012 | tint/shade | exempt band |
| info | info-300 | `#A5CDE3` | oklch(82.7% 0.052 232.3) | untitled-ui gray-cool-300 #B9C0D4 | 0.039 | tint/shade | exempt band |
| info | info-400 | `#84B5E2` | oklch(75.5% 0.083 246.8) | radix blue-dark-11 #70B8FF | 0.044 | chromatic | clear |
| info | info-500 | `#599CD8` | oklch(67.4% 0.113 247.3) | tailwind-v3 sky-500 #0EA5E9 | 0.043 | chromatic | clear |
| info | info-600 | `#467AB6` | oklch(57.1% 0.109 253.2) | tailwind-v3 sky-600 #0284C7 | 0.042 | chromatic | clear |
| info | info-700 | `#39628A` | oklch(48.4% 0.080 249.2) | untitled-ui gray-cool-600 #4A5578 | 0.044 | chromatic | clear |
| info | info-800 | `#2B5077` | oklch(42.3% 0.078 251.3) | tailwind-v3 sky-800 #075985 | 0.034 | chromatic | **NEAR-COPY** |
| info | info-900 | `#13374E` | oklch(32.3% 0.058 240.1) | radix cyan-12 #0D3C48 | 0.023 | tint/shade | exempt band |
| info | info-950 | `#0A2435` | oklch(25.0% 0.045 240.7) | untitled-ui gray-800 #182230 | 0.018 | tint/shade | exempt band |
| neutral-dark | neutral-d1 | `#160F0B` | oklch(17.6% 0.014 51.2) | radix amber-dark-1 #16120C | 0.011 | neutral | tint 0.008 ok |
| neutral-dark | neutral-d2 | `#1B1410` | oklch(19.9% 0.014 51.3) | untitled-ui gray-warm-950 #171412 | 0.009 | neutral | tint 0.008 low |
| neutral-dark | neutral-d3 | `#211A16` | oklch(22.5% 0.013 51.5) | tailwind-v3 stone-900 #1C1917 | 0.011 | neutral | tint 0.007 low |
| neutral-dark | neutral-d4 | `#27201C` | oklch(25.0% 0.013 51.6) | radix sand-12 #21201C | 0.012 | neutral | tint 0.007 low |
| neutral-dark | neutral-d5 | `#2E2722` | oklch(27.9% 0.014 57.7) | radix sand-dark-4 #2A2A28 | 0.013 | neutral | tint 0.007 low |
| neutral-dark | neutral-d6 | `#38302C` | oklch(31.6% 0.014 48.3) | radix sand-dark-5 #31312E | 0.013 | neutral | tint 0.006 low |
| neutral-dark | neutral-d7 | `#473F3A` | oklch(37.4% 0.014 54.2) | tailwind-v4/shadcn-v4 stone-700 #44403B | 0.005 | neutral | tint 0.005 low |
| neutral-dark | neutral-d8 | `#5C534E` | oklch(44.9% 0.014 51.1) | tailwind-v4/shadcn-v4 stone-600 #57534D | 0.008 | neutral | tint 0.006 low |
| neutral-dark | neutral-d9 | `#A99D96` | oklch(70.4% 0.017 52.5) | tailwind-v4/shadcn-v4 stone-400 #A6A09B | 0.009 | neutral | tint 0.006 low |
| neutral-dark | neutral-d10 | `#C1B9B4` | oklch(79.1% 0.011 54.5) | radix sand-8 #BCBBB5 | 0.008 | neutral | tint 0.003 low |
| neutral-dark | neutral-d11 | `#DBD4D0` | oklch(87.4% 0.009 52.1) | untitled-ui gray-warm-300 #D7D3D0 | 0.006 | neutral | tint 0.004 low |
| neutral-dark | neutral-d12 | `#F0EAE6` | oklch(94.1% 0.008 56.3) | vercel-geist gray-200 #EBEBEB | 0.009 | neutral | tint 0.006 low |
| green-dark | green-d-subtle | `#142C1A` | oklch(26.8% 0.045 150.5) | radix green-dark-3 #132D21 | 0.011 | tint/shade | exempt band |
| green-dark | green-d-subtleHover | `#183620` | oklch(30.3% 0.054 150.7) | radix grass-dark-4 #1D3A24 | 0.016 | tint/shade | exempt band |
| green-dark | green-d-border | `#2C4F31` | oklch(39.2% 0.065 147.6) | radix grass-dark-5 #25482D | 0.025 | identity | **under 0.03** |
| green-dark | green-d-fill | `#0D762F` | oklch(49.5% 0.139 147.9) | untitled-ui green-700 #087443 | 0.027 | identity | **under 0.03** |
| green-dark | green-d-fillHover | `#458450` | oklch(55.7% 0.103 148.0) | radix green-11 #218358 | 0.027 | identity | **under 0.03** |
| green-dark | green-d-solid | `#7BCA93` | oklch(77.3% 0.111 152.8) | radix grass-7 #94CE9A | 0.032 | identity | identity band ok |
| green-dark | green-d-fg | `#95E3A8` | oklch(85.0% 0.113 151.1) | untitled-ui success-300 #75E0A7 | 0.032 | identity | identity band ok |
| ai-dark | ai-d-subtle | `#341D2B` | oklch(26.7% 0.042 343.1) | radix red-dark-3 #3B1219 | 0.038 | tint/shade | exempt band |
| ai-dark | ai-d-subtleHover | `#402435` | oklch(30.3% 0.050 343.3) | radix mauve-dark-5 #323035 | 0.044 | tint/shade | clear |
| ai-dark | ai-d-border | `#633653` | oklch(39.9% 0.076 341.9) | material-3 on-surface-variant #49454F | 0.063 | chromatic | clear |
| ai-dark | ai-d-fill | `#904476` | oklch(50.0% 0.120 342.2) | material-3 tertiary #7D5260 | 0.065 | chromatic | clear |
| ai-dark | ai-d-fillHover | `#9F5083` | oklch(54.4% 0.122 342.5) | radix plum-11 #953EA3 | 0.076 | chromatic | clear |
| ai-dark | ai-d-solid | `#EF88D0` | oklch(75.9% 0.152 339.4) | radix pink-8 #DD93C2 | 0.046 | chromatic | clear |
| ai-dark | ai-d-fg | `#D7B6C9` | oklch(81.1% 0.045 342.6) | radix crimson-7 #EAACC3 | 0.035 | tint/shade | exempt band |
| error-dark | error-d-subtle | `#3B1C15` | oklch(26.8% 0.051 33.8) | radix tomato-dark-3 #391714 | 0.015 | tint/shade | exempt band |
| error-dark | error-d-subtleHover | `#482219` | oklch(30.2% 0.060 34.4) | untitled-ui warning-950 #4E1D09 | 0.021 | tint/shade | exempt band |
| error-dark | error-d-border | `#673A35` | oklch(40.2% 0.065 27.1) | radix tomato-dark-6 #6E2920 | 0.042 | chromatic | clear |
| error-dark | error-d-fill | `#A33C3A` | oklch(50.0% 0.137 24.5) | material-3 error #B3261E | 0.043 | chromatic | clear |
| error-dark | error-d-fillHover | `#9E5E43` | oklch(54.8% 0.093 43.3) | radix tomato-dark-8 #AC4D39 | 0.042 | chromatic | clear |
| error-dark | error-d-solid | `#DC8A62` | oklch(71.0% 0.114 46.4) | radix tomato-8 #EC8E7B | 0.042 | chromatic | clear |
| error-dark | error-d-fg | `#E7B9B2` | oklch(82.5% 0.054 28.3) | material-3 dark-error #F2B8B5 | 0.018 | tint/shade | exempt band |
| warning-dark | warning-d-subtle | `#31230E` | oklch(26.8% 0.040 75.8) | radix amber-dark-3 #302008 | 0.011 | tint/shade | exempt band |
| warning-dark | warning-d-subtleHover | `#3C2B10` | oklch(30.3% 0.048 76.7) | radix amber-dark-4 #3F2700 | 0.017 | tint/shade | exempt band |
| warning-dark | warning-d-border | `#564A2B` | oklch(41.3% 0.049 89.0) | radix amber-dark-6 #5C3D05 | 0.042 | tint/shade | clear |
| warning-dark | warning-d-fill | `#7A5B01` | oklch(49.0% 0.100 85.3) | radix amber-dark-7 #714F19 | 0.043 | chromatic | clear |
| warning-dark | warning-d-fillHover | `#77673A` | oklch(51.8% 0.066 90.4) | radix amber-dark-8 #8F6424 | 0.042 | chromatic | clear |
| warning-dark | warning-d-solid | `#CA9E19` | oklch(72.0% 0.142 87.7) | radix amber-8 #E2A336 | 0.046 | chromatic | clear |
| warning-dark | warning-d-fg | `#F1CB8C` | oklch(86.1% 0.091 79.7) | shadcn v3-chart-4 #E8C468 | 0.042 | chromatic | clear |
| warning-dark | warning-d-pale | `#E3DB9B` | oklch(88.3% 0.083 101.9) | untitled-ui orange-200 #F9DBAF | 0.042 | chromatic | clear |
| info-dark | info-d-subtle | `#132839` | oklch(26.8% 0.042 244.7) | tailwind-v4/shadcn-v4 gray-800 #1E2939 | 0.015 | tint/shade | exempt band |
| info-dark | info-d-subtleHover | `#173146` | oklch(30.3% 0.050 244.9) | tailwind-v3 cyan-950 #083344 | 0.014 | tint/shade | exempt band |
| info-dark | info-d-border | `#2C4B65` | oklch(40.1% 0.058 245.2) | untitled-ui cyan-900 #164C63 | 0.020 | tint/shade | exempt band |
| info-dark | info-d-fill | `#416590` | oklch(49.9% 0.081 253.6) | tailwind-v3 sky-700 #0369A1 | 0.043 | chromatic | clear |
| info-dark | info-d-fillHover | `#3876A8` | oklch(54.8% 0.101 245.5) | radix blue-dark-8 #2870BD | 0.042 | chromatic | clear |
| info-dark | info-d-solid | `#81B0DA` | oklch(73.9% 0.079 246.1) | radix blue-8 #5EB1EF | 0.043 | chromatic | clear |
| info-dark | info-d-fg | `#A6CEE3` | oklch(83.0% 0.052 231.0) | radix cyan-6 #9DDDE7 | 0.039 | tint/shade | exempt band |
| chart | chart-2 | `#356288` | oklch(48.1% 0.079 245.9) | untitled-ui cyan-700 #0E7090 | 0.043 | chromatic | clear |
| chart | chart-3 | `#947100` | oklch(56.8% 0.116 87.0) | radix amber-dark-8 #8F6424 | 0.044 | chromatic | clear |
| chart | chart-4 | `#2C686D` | oklch(48.0% 0.062 202.7) | radix jade-dark-7 #246854 | 0.042 | chromatic | clear |
| chart | chart-5 | `#724639` | oklch(44.2% 0.065 37.2) | tailwind-v3 yellow-900 #713F12 | 0.042 | chromatic | clear |
| chart | chart-6 | `#775997` | oklch(52.1% 0.100 305.5) | radix violet-dark-8 #6958AD | 0.043 | chromatic | clear |
| chart | chart-7 | `#889453` | oklch(64.1% 0.090 117.6) | untitled-ui moss-500 #669F2A | 0.074 | chromatic | clear |
| chart | chart-8 | `#5487A7` | oklch(60.0% 0.073 237.3) | untitled-ui cyan-600 #088AB2 | 0.044 | chromatic | clear |
| chart-dark | chart-d-2 | `#9FB9DE` | oklch(77.9% 0.060 257.2) | radix indigo-7 #ABBDF9 | 0.043 | chromatic | clear |
| chart-dark | chart-d-3 | `#F1CB8C` | oklch(86.1% 0.091 79.7) | shadcn v3-chart-4 #E8C468 | 0.042 | chromatic | clear |
| chart-dark | chart-d-4 | `#A7CECF` | oklch(82.4% 0.041 198.3) | radix teal-6 #A1DED2 | 0.042 | chromatic | clear |
| chart-dark | chart-d-5 | `#D9A7A0` | oklch(77.2% 0.060 27.7) | anthropic kraft #D4A27F | 0.043 | chromatic | clear |
| chart-dark | chart-d-6 | `#AA8ED1` | oklch(69.7% 0.100 303.1) | radix violet-8 #AA99EC | 0.043 | chromatic | clear |
| chart-dark | chart-d-7 | `#CBD596` | oklch(85.0% 0.083 115.5) | radix grass-6 #B2DDB5 | 0.044 | chromatic | clear |
| chart-dark | chart-d-8 | `#87B9D7` | oklch(76.1% 0.068 235.2) | radix blue-7 #8EC8F6 | 0.054 | chromatic | clear |
| gradient | ai-gradient-light-2 | `#C55771` | oklch(60.2% 0.142 7.6) | shadcn v3-dark-chart-5 #E23670 | 0.068 | chromatic | clear |
| gradient | ai-gradient-dark-2 | `#E5819C` | oklch(71.9% 0.126 3.4) | radix red-8 #EB8E90 | 0.043 | chromatic | clear |

