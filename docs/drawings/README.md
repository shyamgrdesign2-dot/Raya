# Dimensional drawings

30 Oct 2026. Spec sheets for Raya's geometry, drawn with the dimensional-drawing skill: monochrome, slots instead of copy, every dimension a variable.
Open the HTML files in a browser. Code: `src/styles/geometry.css` holds the same variables.

| Sheet | Covers |
|---|---|
| `ui-card-001.html` | Containers: list card, padded card, nested corner, every radius, hit area |
| `ui-page-001.html` | Page frame: sidebar, top bar, margin, tabs, tables, record and reading pages, type roles |

## How the values were found

A survey walked all 97 test routes at 1440 and read computed styles for every button, input, tab, chip, card, dialog and page title.
No value on a sheet is estimated.

## What the survey found, and what changed

| Finding | Before | After |
|---|---|---|
| Container corners | 8, 10, 12, 14 and 16 on 55 routes | 12 everywhere (R1). Composer 16 (R5) and chat answers 20 (R6) stay their own roles |
| Container insets | 10 to 24 | 16 (S1) or 12 for compact boxes (S2) |
| Settings sections | 16 corner, 24 inset | 12 and 16, like every other container |
| Inset box on Today | 10 corner inside a 12 card at 4px | 7, from R2 = R1 − B − S6 |
| Settings tabs | 40 tall | 32, like every other tab |
| Record values, table totals | 30 and 28 tall | 32 |
| Inline links, row edit buttons | 16 to 20 hit area | 32 hit area, box unchanged |
| Journey step day field | 8 side inset | 10, like every input |
| Empty team-thread heading | 16.38px | 16/24 |
| Signals page | Cards on a 16 margin, gaps 12 and 16, flush under the header | M margin, G gap, 16 body top, R1 and S2 from the variables |
| Events page | Content on 24 against 40 tabs, 10 inner corner in a 12 card, mid-word breaks in tables | M margin, R2 = 7, tables break at spaces only |

Kept on purpose: avatar initials off the type scale (documented exception), 6px icon-to-label gaps in buttons, 10px input side inset.

## Open

- `events.css`, `signals.css`, `side-chat.css` and `your-day.css` load only with their lazy page, so they land after theme.css and every later sheet. Events and Signals now use the variables, so the late load no longer changes their geometry.
  `pageStyles.js` says every page sheet must be listed there. Moving them changes the cascade for 4 pages, so it needs a visual pass first.
- The next-meeting card on Meetings has a 3px green top stripe. The design system bans coloured stripes. Colour lives in theme.css, so it was left.
- The sidebar renders dark. The 23 Oct theme notes call for an all-white app. Colour was out of scope here.

## Re-measure

```
BASE=http://localhost:5175/ node tests/geometry-survey.mjs tests/.artifacts/geometry.json 1440
```

It writes 1 JSON with every measured box per route. It reports, it does not pass or fail.
