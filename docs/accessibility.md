# Accessibility

18 Oct 2026. Raya app prototype (`raya-app`). Target: WCAG 2.2 Level AA.

## Why 2.2 AA

- EU: the European Accessibility Act applies EN 301 549, which references WCAG 2.1 AA.
- US: ADA Title III practice, Section 508 and the DOJ 2024 rule all reference WCAG 2.1 AA.
- WCAG 2.2 AA includes every 2.1 AA criterion except 4.1.1 Parsing, which 2.2 removed. Meeting 2.2 AA covers both regions.

This page reports what the tests show. It is not a conformance claim, a VPAT or an EN 301 549 statement. Those need a manual audit with assistive technology users. `<TBD: external audit>`

## Method

- **Automated.** axe-core 4.12 via puppeteer (`tests/a11y.test.mjs`), with tags wcag2a, wcag2aa, wcag21a, wcag21aa and wcag22aa. It covers 56 hash routes for the repeat and new user at 1440 and 390, plus 3 signed-out screens: 227 page states.
- **Scripted manual checks** in the same suite:
  - skip link, landmarks, 1 h1, `lang`, unique titles
  - route announcement
  - focus visibility
  - Esc and focus return on menus, dialogs and the side panel
  - dialog focus trap
  - reflow at 320 px and at 200% zoom (720 px)
  - text-spacing override
  - reduced motion
  - form labels, autocomplete and error wiring
  - Help placement
  - teammate face names, toast live region
  - non-drag stage change on the board
- **Not done:** screen reader passes (NVDA, JAWS, VoiceOver, TalkBack), Windows high contrast mode, and real users. See Known gaps.
- **Run it:** `npm test` (all suites) or `node tests/run.mjs a11y`. Violations are written to `tests/.artifacts/axe.json`.

## axe results

| | Rules violated | Nodes |
|---|---|---|
| Before (18 Oct 2026, start of pass) | 3 | 474 |
| After | 0 | 0 |

Before:
- `color-contrast` (332 nodes): the `--faint` grey #999 at 2.8:1; white initials on pink, teal, green and orange avatars; lead badges; the `.risk` chip at 4.39:1; the blue status chip at 4.49:1.
- `aria-required-children` (80): table header rows held inputs and buttons outside cells.
- `aria-allowed-attr` (62): `aria-sort` sat on a button.

## Fixes made

- **Tokens:** `--faint` #999 → #707070 (4.9:1 on white, 4.5:1 on #f5f5f5). `--bad` #c2410c → #b3380a. Placeholders #b3b3b3 → #737373. Rail icons and the off dot reach 3:1. The blue status chip and the lead badges were darkened. Brand blue and teammate colours are unchanged.
- **Avatars:** initials pick ink or white, whichever reaches 4.5:1 on the tile (`inkOn`, ui.jsx).
- **DataTable:** `columnheader` and `cell` roles, `aria-sort` on the header cell.
- **Shell (App.jsx):**
  - "Skip to main content" as the first Tab stop; it moves focus to `<main id="main">`.
  - `document.title` per view (`viewTitle`), for example "Isha · Raya" and "Settings: Write rules · Raya".
  - A polite `#route-announcer` reads the view name on every route change.
- **Headings:** detail pages use an `h1` in the top bar, styled as before. New message has a visually hidden `h1`.
- **Dialogs:** `useDialogFocus` (ui.jsx) moves focus in, traps Tab, and returns focus to the opener once the dialog is gone. It is used by `Modal` and the Explore side panel. Esc already closed them.
- **Forms:** Profile has `autocomplete="name"` and `"email"`. An error sets `aria-invalid` and points `aria-describedby` at a `role="alert"` message that says the fix.
- **Motion:** a global `prefers-reduced-motion: reduce` rule stops every animation and transition.
- **Label in name:** the Brief delivery button and Vault "Forget all" accessible names now contain their visible text.

## Results per criterion (A and AA)

Pass means the automated or scripted check shows no failure on the routes tested. Partial means some of it is covered and the rest is untested. N/a means the app has no such content.

| Criterion | Result | Evidence or note |
|---|---|---|
| 1.1.1 Non-text content | Pass | axe image-alt, svg names. Faces `role=img` with a name. Icons `aria-hidden` or labelled |
| 1.2.1 to 1.2.5 Time-based media | N/a | No audio or video in the app. The #/demo animation has no sound |
| 1.3.1 Info and relationships | Pass | axe. Table roles fixed. Landmarks, headings |
| 1.3.2 Meaningful sequence | Pass | DOM order matches visual order (Tab walk) |
| 1.3.3 Sensory characteristics | Partial | No "click the red button" copy found. Not reviewed line by line |
| 1.3.4 Orientation | Pass | Works at 390 portrait and 1440 landscape |
| 1.3.5 Identify input purpose | Pass | Profile name and email autocomplete. Sign-in has no fields |
| 1.4.1 Use of colour | Pass | State dots carry a text name or tooltip. Diffs use strike-through plus an arrow, not colour alone |
| 1.4.2 Audio control | N/a | No audio |
| 1.4.3 Contrast (minimum) | Pass | axe color-contrast 0 after token fixes. Placeholders 4.7:1 |
| 1.4.4 Resize text | Pass | No horizontal scroll at 200% (720 px) on 10 key views |
| 1.4.5 Images of text | Pass | None used |
| 1.4.10 Reflow | Pass | 320 px, no horizontal scroll on 10 key views; 390 px on all 56 routes |
| 1.4.11 Non-text contrast | Partial | Rail icons, off dot and the focus ring (solid #2155e8, 6:1) are 3:1 or more. Input borders (#e6e6e6) are below 3:1. The field is still identified by its label and fill |
| 1.4.12 Text spacing | Pass | Override applied on Home, no overflow. Other views not checked |
| 1.4.13 Content on hover or focus | Partial | Tooltips are native `title` attributes. Menus dismiss on Esc. Hover-revealed Vault actions also show on focus |
| 2.1.1 Keyboard | Partial | Tab walk on 6 views. Menus, dialogs, Choices (letter keys) and composer work by keyboard. The board drag has a non-drag path. Not every control walked |
| 2.1.2 No keyboard trap | Pass | Dialog trap is intentional and Esc releases it |
| 2.1.4 Character key shortcuts | Pass | Letter keys in Choices only act while that group has focus. Cmd or Ctrl K needs a modifier |
| 2.2.1 Timing adjustable | Partial | The sign-in link lasts 10 minutes. "Send a new link" restarts it; there is no extend option |
| 2.2.2 Pause, stop, hide | Pass | The rotating placeholder stops under reduced motion. Run pulses are status, under 5 s |
| 2.3.1 Three flashes | Pass | Nothing flashes |
| 2.4.1 Bypass blocks | Pass | Skip link, scripted |
| 2.4.2 Page titled | Pass | Unique title per view, scripted |
| 2.4.3 Focus order | Partial | Logical on the views walked. Focus returns to the opener after dialogs and menus |
| 2.4.4 Link purpose | Pass | axe. Links and buttons have names |
| 2.4.5 Multiple ways | Pass | Sidebar nav, global search (Cmd or Ctrl K), Home links |
| 2.4.6 Headings and labels | Pass | 1 h1 per view, labelled inputs |
| 2.4.7 Focus visible | Pass | Every focus stop in a 25-step walk on 6 views shows a ring |
| 2.4.11 Focus not obscured | Pass | Focused element in the viewport in the same walk |
| 2.5.1 Pointer gestures | Pass | No multipoint or path gestures required |
| 2.5.2 Pointer cancellation | Pass | Actions fire on click (up event) |
| 2.5.3 Label in name | Partial | 2 mismatches fixed. Not audited exhaustively |
| 2.5.4 Motion actuation | N/a | No device motion |
| 2.5.7 Dragging movements | Pass | Board cards: stage path and stage control in the deal panel |
| 2.5.8 Target size (minimum) | Pass | axe target-size 0. App rule is 38 px |
| 3.1.1 Language of page | Pass | `lang="en"` |
| 3.1.2 Language of parts | N/a | English only |
| 3.2.1 On focus / 3.2.2 On input | Pass | No context change on focus. Settings save on change with Undo, announced |
| 3.2.3 Consistent navigation | Pass | Same rail and sidebar on every view |
| 3.2.4 Consistent identification | Pass | Same icon and name for the same action |
| 3.2.6 Consistent help | Pass | Help in the rail at the same position on every view, scripted |
| 3.3.1 Error identification | Partial | Profile wired and tested. Other forms (support, invite) not tested |
| 3.3.2 Labels or instructions | Pass | axe label rules |
| 3.3.3 Error suggestion | Pass | Errors say the fix ("Add a valid email.") |
| 3.3.4 Error prevention | Pass | Sends and writes wait for approval. Delete account needs DELETE typed. Upgrade confirms |
| 3.3.7 Redundant entry | Pass | No multi-step form asks for the same data twice |
| 3.3.8 Accessible authentication | Pass | Magic link or Google: no password, no puzzle, no transcription |
| 4.1.2 Name, role, value | Pass | axe ARIA rules 0 |
| 4.1.3 Status messages | Pass | Toasts `role=status`. Route announcer. Run states in live text |

Totals: 50 rows, 38 pass, 8 partial, 0 known fail, 4 n/a. 1.2.1 to 1.2.5 share 1 row, as do 3.2.1 and 3.2.2.

## Known gaps

- No screen reader or switch-access testing.
- 1.4.11: input borders are under 3:1. A darker border changes the visual design; it needs a design call.
- 2.1.1 and 2.4.3: the full keyboard walk covered 6 views, not all 56. The board's drag and drop has no keyboard drag (the non-drag path covers it).
- 2.2.1: the sign-in link cannot be extended, only re-sent.
- Native `title` tooltips do not show on keyboard focus or touch. The same words are in accessible names where they carry meaning.
- The #/demo page runs a timed animation. It is outside the app shell and not covered by these checks.
- The landing site is not part of this audit.
