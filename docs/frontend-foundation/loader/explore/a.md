# Direction A. Spark accelerator

Owner: motion and interaction design. Date: 7 Dec 2026. Status: explored and prototyped, ready for review against directions B and C. Nothing under `src/`, `tests/` or `package.json` was touched.

House rules for this file: no em dashes, sentence case, digits for numbers.

Files in this folder:

- `a.html`: self-contained prototype. One clock drives every loader on the page. Renders 12, 16, 24, 32, 64 and 96px on light and dark surfaces; a tag chip ("Working"), two buttons ("Applying" on primary green, "Drafting" on AI tonal), a chat turn header ("Reading the Northstar deal" with three dots), a long job header with the sweep ("Drafting 3 emails"), and a first load card at 64px that hands off to content. Controls: play and pause, 1x and 0.25x, reduced motion, state (Working, Done, Waiting on you, Error), replay, and a phase scrubber. A 13 frame storyboard, the micro loop and the end states are drawn by the same functions as the live loader.
- URL parameters for review captures: `?state=done|waiting|error`, `?rm=1`, `?speed=0.25`, `?phase=1200` (freezes the loop at that phase).
- Frames: `a-600.png`, `a-1200.png`, `a-1800.png` (headless Chrome, `--virtual-time-budget`, 1280 by 900), `a-full-1500.png` (whole page), `a-done-1600.png`, `a-waiting-1000.png`, `a-error-1000.png`, `a-rm-1200.png`.

Inputs: `../01-references.md` part D (principles), `../../build/USER-RULES.md` §34 (magic comet round the spark, never bars), §29 (fonts), §36 (dark surfaces), `../../color/palette.css` (tokens).

---

## 1. The idea in one line

The spark is the engine. Each loop it pulls its small spark in, fires it round the core faster and faster, swallows it at top speed, then blooms back into the Raya mark and hands the small spark back. Gather, accelerate, collapse, bloom: a teammate takes the task in, works it hard, and gives it back resolved.

Why this direction: it keeps §34 literally (the small spark is the comet, it orbits the spark, it lands, the spark settles) and adds the "accelerator" the user asked for (the comet's speed and tail visibly build, the core spins up with it). Every shape in the loop is the spark or a form the spark compresses into (diamond, square, circle), so the morph never leaves the brand.

---

## 2. Cast and geometry

Everything is drawn in one 24 unit `viewBox` and sized only by `width` and `height`.

| Part | Rest pose | Notes |
|---|---|---|
| Core (big spark) | centre (11.5, 11.5), tip radius 6.6 | Same proportions as the big spark in the `spark` glyph (fitted by overlay, section 2.1) |
| Small spark | at 45deg from the core, distance 8.6, tip radius 2.9 | Nestles into the core's lower right valley, as in the glyph. It is also the comet. |
| Orbit | radius 8.6 round the core centre | Passes exactly through the small spark's slot, so launch and return need no jump |
| Comet head | circle, radius 1.45 | 2.4px across at 20px, 2.9px at 24px, so it never drops under 2px in the medium tier |
| Box use | orbit plus head spans 1.55 to 21.45 | Stays inside the 92% inset; nothing clips in chips or rows; the box never changes size |

The rest pose re-centres the logo: the core sits at the centre and the small spark is its satellite, because the orbit has to be centred. At rest it still reads as the Raya mark.

### 2.1 One shape model, so everything morphs into everything

Every form is a closed path of 8 anchors (4 tips at 0, 90, 180, 270deg and 4 valleys at 45deg between them), one cubic per segment, handles tangential to the radius. A form is 4 numbers: tip radius `rt`, valley radius `rv`, tip handle `ht`, valley handle `hv` (all as a fraction of the part's size). Because the command list never changes, any two forms interpolate cleanly as an SVG `d` morph, and because the forms are four-fold symmetric, a 90deg turn returns an identical pose.

| Form | rt | rv | ht | hv | Reads as |
|---|---|---|---|---|---|
| Spark | 1 | 0.50 | 0.30 | 0.16 | The brand spark: rounded pill tips, concave sides (fitted over the `spark` glyph) |
| Diamond | 0.84 | 0.594 | 0.13 | 0.22 | Straight sides, softened tips. At 45deg it is a square. |
| Circle | r | r | 0.2652 r | 0.2652 r | 8 arc circle (core at r = 0.56, comet head at 1.45 units) |

A squircle was tried for the spinning core and rejected: in the frames it read as a soft blob. The crisp diamond reads as a crystal or turbine and gives the turn something to show.

---

## 3. The story loop (medium and large)

One loop is **2200ms**, the shared heartbeat from `01-references.md` D.3. Micro runs a 1100ms half loop, so every Raya loader on screen meets at the same instant.

| Beat | ms | Core (big spark) | Small spark and comet | Meaning |
|---|---|---|---|---|
| 1. Gather | 0 to 300 | Spark to diamond, symmetric in-out | Spark folds into a round comet head; draws back 10deg against the orbit (anticipation) | The teammate takes the task in |
| 2. Launch, accelerate | 300 to 1280 | Diamond spins 0 to 70deg on an ease-in (speeds up with the comet), shrinks to 94% | Leaves the slot and accelerates round the core. Tail grows with speed; at large, 3 tiny sparks shed from it | Working, building momentum |
| 3. Collapse | 1280 to 1700 | Diamond holds to 1450, then compresses to a circle (r 0.56) 1450 to 1700 while the turn reaches 90deg | At top speed the orbit spirals into the core; head shrinks 40%, fades over the last 1.4 units | The work is drawn in and resolved |
| 4. Bloom | 1700 to 1950 | Circle blooms to the spark with overshoot (back ease, s 2.2, peaks near 1.1), turn is now 90deg, which equals 0deg | At large, 4 tiny sparks fly off the 4 tips (1700 to 2000) | The answer arrives |
| 5. Return | 1760 to 2020 | Spark | The small spark is thrown out of the lower right valley (radius 4.2 to 8.6, ease-out) and grows from a dot to the spark with a back ease (s 1.8) | The result is handed back |
| 6. Rest | 2020 to 2200 | Still | Still | Calm. Every loop ends on the full Raya mark. |

Rules met: no beat shorter than 150ms or longer than 1.4s; the orbit (300 to 1700) is the §34 1.4s; the loop is seamless because the last frame equals the first.

### 3.1 Comet motion (the accelerator)

- Progress `u` runs 0 to 1 over 300 to 1700ms. Angle = 35deg + 560deg x u², clockwise. About 1.55 laps, angular speed rising linearly to 800deg/s.
- Radius holds at 8.6 until u = 0.70 (1280ms), then falls as 8.6 x (1 - k^2.2), k running 0 to 1 over the rest. Because the angle keeps accelerating while the radius falls, the end is a tight spiral, like water down a drain.
- Tail: a tapered ribbon through the head's own positions over the last 110ms (medium, 12 samples) or 140ms (large, 20 samples). Width starts at 82% of the head and tapers with power 0.85. Fill is a radial fade centred on the head (opacity 0.9, 0.45 at mid, 0 at the end) in `--mk-tail`. Because the tail samples time, not angle, its length follows speed: a stub at launch, about 60deg at the start of the collapse at medium, 78deg at large, never past 90deg.
- The head and the core share one user-space gradient across the box, so the comet shifts from berry to orchid to violet as it travels. That colour drift is the "magic"; no filter or glow is needed.

### 3.2 Large-only detail (48 to 96px)

- Shed sparks: 3 tiny four-point sparks are left behind at 40%, 56% and 69% of the orbit. Each lives 420ms: grows and shrinks (max radius 0.9 units), turns 45 to 135deg, and drifts 0.5 to 1.8 units inward, as if feeding the core.
- Bloom burst: 4 tiny sparks leave the core's tips at the bloom, travel 5.4 to 10 units in 300ms and fade.
- A shock ring was tried and rejected: in the frames it read as a circular badge drawn round the mark. A white highlight on the comet head was tried and rejected: at 64px it made the head look like a hollow ring.

Medium (20 to 32px) plays the same story with no shed sparks and no burst. Under 48px they are sub-pixel noise.

---

## 4. Micro (12 to 16px): squeeze and bloom

Below 16px a comet head is under 2px, so micro drops the small spark and the comet and draws the core alone, larger (tip radius 10.4 units, centred). Two beats, 1100ms:

| Beat | ms | What moves |
|---|---|---|
| Squeeze | 0 to 450 | Spark to diamond and a 0 to 45deg turn, symmetric in-out. At 45deg the diamond is a square. |
| Bloom | 450 to 750 | Square back to spark with overshoot (back ease, s 2), turn 45 to 90deg (ease-out). 90deg equals 0deg. |
| Glint | 470 to 870 | A 3.4 unit light band, tilted 25deg, sweeps across inside the spark (clip path is the live spark path) |
| Rest | 750 to 1100 | Still spark |

The turn is hidden inside the soft square, so it reads as breathing, not spinning (the `morphing square` lesson in `01-references.md` A.3). §34 asks for "the spark with a single sweeping glint" at this size; the squeeze and bloom give the glint a reason to happen.

Glint colour: `--glint` (white 85% on light, 90% on dark). On a filled primary button the mark is `currentColor` and the glint becomes `--primary` at 55%, so it reads as a passing shade instead of disappearing.

---

## 5. Sizes

| Tier | Sizes | Where | Plays |
|---|---|---|---|
| Micro | 12 to 16px | Tag chips, buttons, table headers, inline status | Squeeze, bloom, glint (1.1s) |
| Medium | 20 to 32px | Rows, cards, chat turn headers, agent status | Full story, tail, no extras (2.2s) |
| Large | 48 to 96px | First load, long jobs, empty to working | Full story, tail, shed sparks, bloom burst (2.2s), with a Geist Mono label under it |

In the prototype: chip 12px, buttons 16px, chat turn headers 24px, first load 64px. Arrive beat (once per job, not looped): scale 0.9 to 1 with opacity 0 to 1, 200ms medium and micro, 300ms large, enter ease.

---

## 6. End states

All three hold still once they arrive. Tints change the gradient stops (`stop-color` transition, 220ms), never the shape.

### 6.1 Done: land, settle, hand off

The current lap fast-forwards; nothing waits for the loop to finish.

| ms after done | What happens |
|---|---|
| 0 to 180 | Land. The comet keeps its direction, turns 160deg more while its radius falls to 0 (ease-in), and fades in the last 30%. The core compresses to the circle. Absorbed within 180ms (D.11 asks for 250ms or less). |
| 180 to 420 | Bloom. Circle to spark (back ease, s 1.6). The small spark returns to its slot (220 to 420). Large: bloom burst 180 to 480. |
| 420 to 580 | Settle, §34: the whole mark scales 1 to 0.96 to 1. |
| 420 | Labels become receipts: "Working" to "Done", "Applying" to "Applied", "Reading the Northstar deal" to "Read the Northstar deal in 4s"; the turn body fades in under the head (150ms). |
| 900 | First load card only: mark and label fade out (100ms), the content fades in, in the same box (150ms). Nothing pops, nothing collapses. |

If done arrives after 1700ms in a loop (the comet has already landed), the loop just finishes and the settle plays at 2200.

After done the mark stays as a static spark in the AI gradient: it is the provenance icon in turn heads, rows and the content header. Micro done: to the spark in 200ms, settle 200 to 360ms, one last glint 120 to 480ms.

### 6.2 Waiting on you

280ms ease-out, then still. The core returns to the spark and its turn snaps to the nearest 0 or 90deg. The comet glides to its slot the short way (180deg at most) and **stays a round dot** (1.08 x head): the task is parked, not landed. The tail dissipates in place. Everything tints to `--state-needs-you` (#B45309 light, #F3AA36 dark); the label says what is needed ("Waiting on you: approve 1 CRM change"). Micro: the spark, amber, still.

### 6.3 Error

220ms ease-out, then still. The comet fades where it is (no landing, because nothing landed) and the small spark is not given back. The core returns to the spark and tints to `--state-failed` (#E11D48 light, #F77D84 dark). The label states it ("Couldn't read the Northstar deal"); the button becomes "Retry". Micro: the spark, red, still.

The three end poses are distinct at 64px by shape alone (two sparks, spark plus dot, one spark) and by colour at 16px.

---

## 7. Reduced motion, designed for every variant

| Variant | Full motion | Reduced motion |
|---|---|---|
| Micro | Squeeze, bloom, glint | The spark pulses opacity 0.55 to 1 on the 2.2s heartbeat (cosine). No turn, no morph, no glint. |
| Medium and large | Gather, orbit, collapse, bloom | Both sparks static in the rest pose; the small spark alone pulses opacity 0.4 to 1 on 2.2s |
| Done | Land, bloom, settle | Static mark, 150ms opacity crossfade (0.6 to 1); labels and content swap at once |
| Waiting, error | Glide, fade | Final pose at once |
| Three dots | Wave | Dots static at 0.6 |
| Sweep | Band | No band, static label |

The toggle in `a.html` mirrors `prefers-reduced-motion` on load and can be flipped for review. Forced colours: stops become `CanvasText`, the glint is hidden.

---

## 8. Text loaders

**Three dots** (chat turns, first load label): a real label plus 3 dots that always occupy space. Each dot 3px, opacity 0.25 to 1 to 0.25 with a 1px lift, 1100ms loop (half the heartbeat), 140ms stagger, never to 0. Labels change with a 150ms fade and lift. The dots go away when the label becomes a receipt.

**Sweep** (long job headers only, transient labels only): the base label is `--muted-foreground` and meets 4.5:1 on its own. A 34px window with soft masked edges moves across with `translateX` over 900ms (linear), then rests 1300ms (2.2s total). Inside it a copy of the label filled with `--ai-gradient-text` moves the opposite way by the same amount, so the letters stay still and a short magenta glimmer travels through them. Transform only; no `background-position` animation. Never on content. If the user does not confirm the shimmer exception (`01-references.md` D.12 question 1), the sweep header uses the dots instead.

One loop per region: a header shows the mark plus either dots or sweep, never both.

---

## 9. Colour

| Use | Token | Light | Dark |
|---|---|---|---|
| Core, small spark, comet head (one gradient, 118deg across the box) | `--ai-gradient` stops | #C0407C, #A62D98, #562972 | #F78DBD, #EE89CF, #BA9DD7 |
| Comet tail | `--ai-solid` (radial fade) | #A62D98 | #EE89CF |
| Labels | `--ai-fg` (first load), `--muted-foreground` (turns) | #823182, #545460 | #EEB7E8, #B7B7B7 |
| Waiting | `--state-needs-you` | #B45309 | #F3AA36 |
| Error | `--state-failed` | #E11D48 | #F77D84 |
| On a filled primary button | `currentColor` (`--primary-foreground`) | white | #FAFAFA |

Brand green never colours a working mark; it appears only on the button the mark sits in. Dark surfaces are pure neutral (§36); the gradient carries all colour.

---

## 10. Build notes

- Animated properties: SVG `d` (the shape morphs), `transform` (group scale for arrive and settle, glint band), `opacity`, gradient `cx`, `cy`, `r` (tail fade), `stop-color` (tints, transition only). No filters, no blur, no `box-shadow`, `background-position`, `border-radius`, `height` or `stroke-dashoffset`. Nothing triggers layout: the host box is fixed and every change is inside the SVG.
- One clock: a single ticker computes `T` from `performance.now()` (rebased on pause and speed changes) and renders every visible loader from pure functions of `T % 2200` (or `% 1100` for micro). That is the phase lock: two working rows always breathe together. A 40ms interval backs up `requestAnimationFrame` when it is throttled.
- Cost per loader per frame: micro 1 path; medium 3 paths (core, comet, tail); large up to 7 (plus 4 spark motes). All coordinates are computed, then written as attributes; nothing is read back from the DOM.
- Offscreen loaders are skipped (`IntersectionObserver`). In the app, also pause on `visibilitychange` and keep to one loop per region.
- Gradients are defined per instance so `stop-color: var(--mk-1)` resolves in the theme of the surface the loader sits on (a light panel inside a dark page and the reverse both work). In the app this can drop to one set per theme scope.
- Ports to production as one `<SparkLoader size state />` component plus one shared ticker; the pose functions in `a.html` (`poseWork`, `poseMicro`, `poseDone`, `poseHold`, `poseReduced`) are the spec in code. A pure CSS version is possible for micro only (`d: path()` keyframes), but Safari does not animate the CSS `d` property, so the shared ticker is the safer default.
- Timing system from `01-references.md` D.3 still applies: 300ms show delay, 400ms minimum visible.

## 11. Accessibility

The mark is `aria-hidden`. Each turn and card has one polite `role="status"` label (a chip relies on the status of the row it sits in), announced on start, on a label change and on done, never per loop. Buttons set `aria-busy` while working. Determinate progress, when known, uses a real progress element; the spark never fakes progress.

---

## 12. Checklist (`01-references.md` D.11)

| # | Check | Result |
|---|---|---|
| 1 | Reads as Raya, not Gemini, at 16 and 64px | Pass. The two-spark pose opens and closes every loop; the mark never spins whole; the travelling element is Raya's own small spark. |
| 2 | Transform, opacity or matched path `d` only; no filters on loops | Pass |
| 3 | One heartbeat (2.2s, micro 1.1s), phase locked, one loop per region | Pass |
| 4 | Land within 250ms of done | Pass, comet absorbed at 180ms, bloom done at 420ms |
| 5 | Micro has no comet; medium head at least 2px; nothing clips | Pass, head 2.4px at 20px; orbit inside 1.55 to 21.45 |
| 6 | Reduced motion and forced colours for every variant | Pass, section 7 |
| 7 | Light and dark on the §36 surfaces | Pass, every specimen shown on both |
| 8 | No em dashes; specific labels with digits that end as receipts | Pass |

## 13. Risks and what to watch in review

1. Brand time: at medium the full two-spark mark is on screen for about a quarter of each loop; the rest is the diamond and comet. If the mark needs to be more present, shorten the launch by 200ms and lengthen rest, or stop the core at a fat spark (rv 0.62) instead of a full diamond.
2. Micro turn: 90deg per 1.1s is hidden inside the square, but on a busy table header 3 or more micro loaders in a column may read as spinners. Watch it at 1x in the app; the fallback is the same squeeze and bloom with no turn.
3. Sweep exception: needs the user's confirmation (D.12 question 1).
4. Fonts: Manrope and Geist Mono are not bundled in this folder; the prototype uses them when installed and falls back to system sans and system mono, never serif.
