# Direction B: Gathering

Owner: motion and interaction design. Date: 7 Dec 2026. Status: exploration, prototype built and reviewed frame by frame. Nothing under `src/`, `tests/` or `package.json` was touched.

House rules: no em dashes, sentence case, digits for numbers.

Files:

- Prototype: `b.html` (self-contained: Manrope latin embedded as a data URL, Geist Mono falls back to the system mono, no network). Controls: Pause or Play, 1x or 0.25x, Reduced motion, and a Working / Done / Waiting on you / Error switch. URL helpers for review: `?t=1400` freezes the page clock at a phase, `?rate=0.25`, `?rm`, `?state=done&after=200`.
- Frames: `b-300.png`, `b-700.png`, `b-1000.png`, `b-1400.png`, `b-1700.png`, `b-2000.png` (headless Chrome, 1280 x 900, `--virtual-time-budget` in ms). Each page also carries two frozen filmstrips (full story at 64px, micro loop at 40px), so every screenshot shows every beat regardless of the live phase. Page load uses about 1.1s of virtual time in headless Chrome, so `b-1400.png` shows the live loaders near 300ms into a lap (call and early gather, sweep band over "Rea"), `b-700.png` and `b-2000.png` sit in the gather and glint range, and the filmstrips fix the rest.

Inputs: `../01-references.md` (parts C and D), `../../build/USER-RULES.md` §34 and §29, `../../color/palette.css`, the `spark` glyph in `src/icons.generated.js` (two sparks, the small one offset about (6, 6.2) from the big one).

---

## 1. The idea in one line

Signals are pulled in from around the spark, the spark fuses them into one bright orb, and a crisp glint releases the answer, which flies out as a comet and lands as Raya's small spark.

It keeps §34 at its heart: the working mark is the spark with comets, never bars, and it ends with a comet landing and the spark settling. It evolves §34 in one way: the comets do not orbit forever, they **converge** (gathering), then one comet **leaves** (the answer). The loop literally draws Raya's logo at the end of every lap, so the rest frame is the brand mark, untouched.

Why this reads as "gathering, thinking, resolving":

| Felt | What the eye sees | Reference lesson used |
|---|---|---|
| Gathering | 4 motes (8 at large) spiral in from the diagonals, slow at first then fast, tails stretching with speed | Comet spinner: tail length follows speed (A.8). Diamond: tail as staggered ghosts (A.2) |
| Thinking | The spark softens into a round orb, swells as the last signal lands, then compresses | Morphing square: the turn hides inside the round phase (A.3). Glass robot: anticipation before release (A.1) |
| Resolving | The orb snaps out into an overshooting spark with a cross of light, then a comet leaves and blooms into the small spark | Stripe and ChatGPT: the loader becomes the result (B.7, B.5). Wandering eyes: quick move, then hold (A.7) |

---

## 2. Cast and geometry

All drawn in one 24 unit viewBox. Size is set with `width` and `height` only.

| Part | Geometry | Notes |
|---|---|---|
| Big spark (the teammate) | centre K = (10.1, 10.1); tips 4.95, waists 2.65, tip handle 0.95, waist handle 1.25 | Matches the brand glyph when overlaid (checked at 300px against `spark`); the two spark mark is centred in the box |
| Small spark (the answer) | centre S = K + (6.15, 6.15) = (16.25, 16.25); tips 2.55, waists 1.35 | Same offset and proportion as the brand glyph |
| Signals (motes) | circles, radius 1.05 (medium) or 0.85 (large), at the 4 diagonals, start radius 9 (the bottom right one starts at the slot, 8.7) | Large adds 4 fainter motes (radius 0.55, start radius 7.4) on the axes |
| Ghosts (tails) | copies of a mote, delayed 26, 52, 78, 104ms, scale 0.80, 0.64, 0.50, 0.38, opacity 0.55, 0.36, 0.22, 0.12 | 2 ghosts under 28px, 3 up to 47px, 4 at 48px and up |
| Answer comet | one mote plus ghosts, travels from K to S along 45deg (8.7 units) | Born under the spark, so it emerges from inside it |
| Glint | a thin 4 ray cross (tips 8.2, waists 0.3) on the diagonals, plus a small white star at the centre | The bottom right ray points at the slot where the answer will land |
| Glow (large only) | one static radial gradient circle, radius 9.5, faded by opacity | No filter, no animated blur |
| Slot mark (held states) | solid dot (error) or open ring (waiting) at S | Shape differs, not only colour |

**One spark path, five shapes.** Every spark shape is the same path: a move plus 8 cubic segments (tip, waist, tip, waist...) with tangents perpendicular to the radius, so the `d` morph interpolates point by point:

| Shape | Tips | Waists | Tip handle | Waist handle | Used |
|---|---|---|---|---|---|
| Sharp (rest) | 4.95 | 2.65 | 0.95 | 1.25 | rest, land |
| Orb | 3.2 | 3.2 | 0.85 (0.2652 r, a true circle) | 0.85 | fuse |
| Flare | 6.1 | 2.15 | 0.45 | 1.25 | glint overshoot |
| Orb, micro | 2.9 | 2.9 | 0.77 | 0.77 | micro draw in |
| Flare, micro | 5.7 | 2.3 | 0.55 | 1.25 | micro glint |

**The rotation is baked into the path, not into a transform.** The spark turns 90deg per lap (four-fold symmetric, so the lap is seamless), but the turn is written as an angle offset on the path's anchors. Rotating the element would also rotate its gradient fill, and the colour would jump at the loop seam. Most of the turn happens while the spark is an orb, where it is invisible; the last 20deg happens during the snap, which reads as a twist into place.

---

## 3. The full story loop (24px and up)

One lap = **2200ms**, the shared heartbeat from `../01-references.md` D.3. Times are from the start of the lap.

| # | Beat | Time | What moves | Easing | Meaning |
|---|---|---|---|---|---|
| 1 | Call | 0 to 250ms | The small spark folds (scale 1 to 0.3, fades) into the bottom right signal; 3 more signals light up at the other diagonals (scale 0.4 to 1, fade in, 40 to 260ms) | out `cubic-bezier(0.16, 1, 0.3, 1)` | Raya reaches out |
| 2 | Gather | 250 to 1000ms | Each signal spirals 110deg inward to K, staggered 0, 60, 120, 180ms, each run 570ms. Ghosts lag in time, so tails grow as the signals speed up. The spark softens toward an orb and inhales to 0.9 | accel `cubic-bezier(0.55, 0, 0.9, 0.4)` for the spiral; in-out `cubic-bezier(0.65, 0, 0.35, 1)` for the spark | Pulling in signals, accelerating |
| 3 | Fuse | 1000 to 1300ms | The spark is a round orb; it swells to 1.06 as the last signal lands (1060ms), then compresses to 0.88 (1240ms). Large: the glow fades in to full (850 to 1150ms) | in-out | Thinking; anticipation |
| 4 | Glint | 1300 to 1460ms | The orb snaps out into the flare shape at 1.08, turning the last 20deg; the cross of light flashes (1330 to 1660ms, scale 0.3 to 1.12, peak at 1420ms) | snap `cubic-bezier(0.2, 0.9, 0.1, 1)` | The answer resolves |
| 5 | Answer | 1460 to 1900ms | The spark settles to sharp at 1 (1400 to 1600ms). The answer comet leaves at 1440ms, decelerates into the slot by 1760ms with its tail longest at launch; the small spark blooms out of it at 1700 to 1790ms (scale 0.3 to 1.18) and settles to 1 at 1900ms | settle `cubic-bezier(0.33, 1, 0.68, 1)`; launch `cubic-bezier(0.12, 0.8, 0.22, 1)` | Delivered, it lands |
| 6 | Rest | 1900 to 2200ms | Nothing moves. The full Raya mark | none | Calm; each lap ends |

Rules carried over from `../01-references.md` D.3: no beat under 150ms except the glint flash (160ms, a flash is meant to be short), no loop over 2.5s, every loop phase locked to the page clock, 300ms show delay, 400ms minimum visible, long jobs never speed up or slow down.

### 3.1 Per element keyframes (as built)

| Element | Property | Keyframes (ms: value) |
|---|---|---|
| Spark path | `d` | 0 sharp(0deg), 250 sharp(0), 1000 orb(45), 1240 orb(70), 1400 flare(90), 1600 sharp(90), 2200 sharp(90) |
| Spark group | `transform: scale()` | 0 1, 250 1, 800 0.9, 1060 1.06, 1240 0.88, 1400 1.08, 1600 1, 2200 1 |
| Signal i (stagger d) | `rotate() translateX()` | 0 and 250+d at (angle, r0); 820+d at (angle+110, 0) |
| Signal i head | opacity, scale | in at 40+d/3 to 200+d/3 (slot signal 140 to 250); out at 770+d to 820+d |
| Answer comet | `rotate(45deg) translateX()` | 0 to 1440: 0; 1760: 8.7 |
| Answer comet head | opacity, scale | in 1430 to 1480, out 1700 to 1770 |
| Small spark | opacity, scale | 0 to 140: 1; 250: 0, 0.3; 1700: 0, 0.3; 1790: 1, 1.18; 1900: 1, 1 |
| Glint | opacity, scale | 1330: 0, 0.3; 1420: 1, 0.85; 1660: 0, 1.12 |
| Glow (large) | opacity | 850: 0; 1150: 1; 1300: 1; 1700: 0 |

---

## 4. How it scales

| Tier | Sizes | Loop | What is drawn | Why |
|---|---|---|---|---|
| Micro | 12 to 16px | **1100ms, 2 beats** | The two spark mark only, viewBox cropped to `2.5 2.5 19 19` so the mark fills 70% of the box. No motes, no comet | A 1px mote is noise. Two readable beats: in, out |
| Medium | 17 to 47px (shown at 24 and 32) | 2200ms, full story | 4 signals, 2 ghosts (3 at 28px and up), answer comet, glint | Head 2.1px wide at 24px (D.4 rule: at least 2px) |
| Large | 48 to 96px (shown at 64 and 96) | 2200ms, full story | 8 signals (4 strong, 4 faint), 4 ghosts, answer comet, glint, static glow | Room for a richer gather; the faint ring adds depth without new motion types |

### 4.1 Micro loop (1100ms, half the heartbeat, so it meets the 2200ms loops every other lap)

| Beat | Time | What moves | Easing |
|---|---|---|---|
| Hold | 0 to 100ms | Nothing | none |
| Draw in | 100 to 480ms | The small spark is pulled into the big one (travels to K, scale 0.3, fades by 440ms); the big spark contracts into a bead (orb, scale 0.84) turning 45deg | accel for the small spark, in-out for the bead |
| Glint | 480 to 620ms | The bead snaps out into the micro flare at 1.06, turning to 90deg; a white star flashes at its centre (560 to 820ms) | snap |
| Settle | 620 to 860ms | The spark settles sharp at 1; the small spark blooms back in its slot (600 to 720ms, scale 0.3 to 1.15, then 1 at 840ms) | settle |
| Rest | 860 to 1100ms | The full mark | none |

This is the §34 micro idea ("the spark with a single glint") told as gathering: at 12px the eye sees "star pulls in, sparkles, star". It was checked at 40px in the micro filmstrip and at 12 and 16px in the chip, button and size rows.

### 4.2 Fit rules

- The outer box never changes. Every moving part stays inside it (motes start at radius 9 from K, the flare reaches 6.1, the answer overshoots to 2.55 x 1.18); nothing clips in a chip.
- On a filled primary (green) button the mark switches to `currentColor` (`.ld.mono`): spark, signals, comet and slot use the button text colour, the white glint core is dropped. Never the AI gradient on green.
- Forced colors: everything is `CanvasText` (muted parts `GrayText`), the glow is hidden.

---

## 5. Handoffs and held states

The answer slot carries the outcome. That gives every state one place to look, at every size.

| State | What happens | Timing |
|---|---|---|
| **Done** | The current lap fast-forwards to the landing (1900ms; micro 860ms) along its own path, so the viewer sees the story accelerate to its end: signals rush in, a quick glint, the comet lands. Then the whole mark settles 1 to 0.96 to 1 and holds as the static provenance mark (it is now exactly the brand glyph). The label rolls to its receipt | fast-forward at most 250ms with ease-out (if the lap is already resting, no fast-forward); settle 220ms; label 100ms out, 150ms in |
| **Waiting on you** | Holds still. Signals, comet and glint fade where they are; the spark settles sharp; the small spark fades and an **open amber ring** (`--state-needs-you`) appears in the slot: the answer is waiting for you to fill it | fades 120 to 150ms; spark settle 220ms; ring scale 0.5 to 1 and fade in 200ms at +120ms |
| **Error** | Holds still, as waiting, plus the spark crossfades to `--muted-foreground` and the slot shows a **solid red dot** (`--destructive-solid`): nothing landed | as waiting; spark crossfade 180ms at +200ms |
| **Back to working** | The mark is rebuilt and arrives: scale 0.9 to 1 with fade, then joins the shared clock mid lap | 200ms (large 300ms), out easing |

Labels used in the prototype (all specific, digits, receipts in past tense): chip "Working" to "Done", "Needs you", "Failed"; button "Applying" to "Applied", "Review first", "Try again"; chat turn "Reading the Northstar deal" to "Read the Northstar deal in 4s", "Needs your OK to open 3 private emails", "Could not open the Northstar deal"; long job "Reading 21 emails" to "Read 21 emails in 9s", "Waiting on you", "Stopped at email 14".

Two state changes in one region are at least 100ms apart (D.6). Colour is never tweened: the error spark is a crossfade between two layers, the slot mark swaps class while invisible.

---

## 6. Text loaders

**Three dots** (chat turns, first load label).

- A real label plus 3 dot spans, `aria-hidden`; no ellipsis character in the string.
- Each dot: opacity 0.25 to 1 to 0.25 and a 1px lift, 800ms pulse inside an 1100ms loop, stagger 140ms, so a wave is almost always visible and the floor never reaches 0.
- Dots always occupy space (0.34em each), so the line never reflows while looping. On a held state the dots go `visibility: hidden` and the label becomes the receipt.

**Sweep** (long job headers only; one per view; a label that sweeps has no dots).

- Transform only: a highlight copy of the label in `--ai-solid` sits in a narrow window (2.4em, soft edges from a static mask). The window moves right with `translateX` while the copy inside moves left by the same amount, so the light band travels and the letters stay put. No `background-position`, no repaint of the base text.
- The base text stays at full `--muted-foreground` contrast; the band only shifts toward the AI colour, never dims.
- 900ms sweep (in-out), 1300ms rest = the 2200ms heartbeat. Stops when the label becomes a receipt.
- `--loader-text-sweep: off` on `:root` turns every sweep off (the prototype reads it at start), so the exception can be withdrawn in one place. Open question 1 in `../01-references.md` D.12 still needs the user's ruling.

---

## 7. Reduced motion, designed per variant

| Variant | Full motion | Reduced motion |
|---|---|---|
| Micro | Draw in, glint, bloom | The whole mark breathes opacity 1 to 0.55 to 1 over 2200ms (§34) |
| Medium and large | Call, gather, fuse, glint, answer | Big spark still; only the small spark breathes opacity 1 to 0.4 to 1 over 2200ms. No travel, rotation, morph, glint or glow |
| Done | Fast-forward, settle | The mark fades 0.6 to 1 in 150ms; no scale |
| Waiting, error | Fade out, settle, slot mark in | Same, at 0.6x the durations; no scale on the spark |
| Dots | Wave | Static at 0.6 opacity |
| Sweep | Band | No band, static label |

The prototype honours `prefers-reduced-motion` at load and has a toggle.

---

## 8. Colour

| Use | Token | Light | Dark |
|---|---|---|---|
| Spark and answer spark | `--ai-gradient` (one shared `linearGradient` per theme, 118deg, user space) | #C0407C, #A62D98, #562972 | #F78DBD, #EE89CF, #BA9DD7 |
| Signals and answer comet | `--ai-solid` | #A62D98 | #EE89CF |
| Glint rays | `--ai-solid` (light), #FFD9F0 (dark) | | |
| Glint core | white | | |
| Glow (large) | radial, berry to orchid, 0.30 peak (0.34 dark) | | |
| Error spark | `--muted-foreground` | #545460 | #B7B7B7 |
| Error slot | `--destructive-solid` | #E11D48 | #F77D84 |
| Waiting slot | `--state-needs-you` | #B45309 | #F3AA36 |
| On a green button | `currentColor` | | |

Bug found and fixed on review: loader tokens that alias other tokens (`--ld-mote: var(--ai-solid)`) resolve where they are declared, so dark panels inherited the light values. They are re-declared inside `.dark`. The production token file must do the same.

---

## 9. Build notes

- **Web Animations API**, one keyframe list per element and property, each with per segment easing. Only `transform`, `opacity` and the SVG `d` property animate. No filters, no `box-shadow`, `background-position`, `stroke-dashoffset` or layout properties.
- **Ghosts are time, not geometry.** A ghost runs the same keyframes as its head, seated a few ms earlier on the clock, so its distance behind the head is speed times lag. That gives the velocity-linked tail of A.8 for free.
- **One clock.** Every animation is seated at `currentTime = 2,200,000 + clock - lag` (a common multiple of both loop lengths, so lagged copies never fall into the delay phase). Pause and 0.25x act on the clock and every animation together, so all loaders on the page stay in phase.
- **Fast-forward for done** pauses the lap and scrubs `currentTime` to the landing over at most 250ms. No second animation set is needed.
- **Held states** read the live computed `d` and `transform`, cancel the spark's loop, and animate from where it is to the sharp pose. Nothing jumps.
- **Safari risk.** Animating the CSS `d` property is solid in Chromium and Firefox; Safari support must be verified before shipping. Fallback: SMIL `<animate attributeName="d">` with the same keyTimes and keySplines (works in every engine), or freeze the spark sharp and keep only the transform and opacity parts of the story.
- **Cost.** Animation count per instance: micro 4, medium about 34, large about 95 (mostly tiny circles). SVG children are painted on the main thread, so the budget rules from `../01-references.md` D.5 apply: pause loops off screen (IntersectionObserver) and when the tab is hidden (built), at most one loop per region, and only one large loader on screen. If profiling shows strain, the large tier can drop to 3 ghosts.
- **Markup.** The mark is `aria-hidden`; each context label sits in one `role="status"` region; the mark never fakes progress.

---

## 10. What the frames showed, and what changed

| Pass | Seen in the frames | Change |
|---|---|---|
| 1 | The first spark was a thin, needle-pointed star: it read as a generic sparkle, and at 12 to 24px it nearly disappeared | Rebuilt the shape parameters against the real `spark` glyph overlaid at 300px: wider waists (2.65), rounded tips, small spark offset matched to the brand. At 24px the loader now reads as the same weight as the static icon |
| 1 | Micro loaders at 12px were about 7px of ink | Cropped the micro viewBox to `2.5 2.5 19 19` |
| 2 | Dark panels showed signals and the error spark in light theme colours | Re-declared aliasing loader tokens in `.dark` |
| 2 | Waiting and error differed only by colour (amber vs red dot) | Waiting is now an open ring, error a solid dot; error also greys the spark |
| 2 | The large error dot felt heavy at 96px | Slot radius by tier: 2.5 micro, 2.15 medium, 1.85 large |
| 3 | Dots spaced too wide after the label | 0.42em to 0.34em per dot |

Frame notes from the final pass: the rest frame is the exact brand mark in both themes; the call frame (4 signals around the spark) and the gather frames (tails stretching into an orb) read clearly at 64px and still read as "things flowing into the spark" at 24px; the glint frame is the brightest moment and the only one with rays; the answer comet is visible for about 300ms and lands on the slot without overlap.

---

## 11. Against the checklist in `../01-references.md` D.11

1. Reads as Raya at 16px and 64px: the rest frame is the brand glyph, the loop returns to it every lap. Not Gemini: the mark never spins as a whole, the turn hides inside the orb.
2. Transform, opacity and a structurally matched `d` only; no filters on loops: yes.
3. One heartbeat (2200ms, micro 1100ms), phase locked, one loop per region: yes.
4. Show delay 300ms and minimum visible 400ms are product rules (not exercised in the static prototype); land within 250ms of done: yes.
5. Micro has no comet; medium head 2.1px at 24px; nothing clips: yes.
6. Reduced motion and forced colours designed for every variant: yes (section 7, 4.2).
7. Light and dark verified on `--card` surfaces: yes, side by side in every screenshot.
8. No em dashes; labels specific, digits, receipts: yes.

---

## 12. Open questions

1. Is the "answer flies out and lands as the small spark" beat too literal for very frequent places (table rows with many working cells)? Option: rows use the micro loop even at 20px.
2. Should Done keep the gradient mark (provenance) or step down to `--muted-foreground` after a few seconds so finished items stop drawing attention?
3. Sweep exception (carried over from `../01-references.md` D.12 question 1).
