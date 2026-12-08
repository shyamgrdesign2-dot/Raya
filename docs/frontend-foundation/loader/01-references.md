# 01. Loader references and the principles for Raya's signature loader

Owner: motion and interaction design. Date: 7 Dec 2026. Status: research, input for the loader spec and prototype that follow in this folder. Nothing under `src/`, `tests/` or `package.json` was touched.

House rules for this file: no em dashes, sentence case, digits for numbers.

What this file does:

1. Documents the 8 references the designer shared, from their real source code where it could be reached (part A).
2. Adds 8 more loaders from outside the list, with the same analysis (part B).
3. Pulls out what to take and what to leave (part C).
4. Sets the design principles for Raya's loader: story loop, beats and durations, sizes, handoff to content, text loader rules (part D).

Binding inputs read for this file:

- `../build/USER-RULES.md` §34 (the working mark is a magic comet orbiting the spark, never bars; about 1.4s per orbit, ease-in-out; 12 to 16px reduces to the spark plus one sweeping glint; done = comet lands and the spark settles 0.96 to 1; reduced motion = the spark pulses opacity). Also §29 (Manrope and Geist Mono, never serif, fonts self-hosted, prototypes load fonts locally).
- `../color/palette.css` (final tokens; values quoted in D.9).
- `src/icons.generated.*` key `spark`: Raya's mark is **two four-point sparks**, a large one centred near (8, 8.5) and a small one near (14, 14.6) in a 24 box. The filled glyph is two closed paths. This matters: the small spark is the natural comet (D.2).
- `../chat/04-loader.md` (the earlier "Tally" spec). Where it conflicts with §34 (it said the spark never animates and chose strokes over a spark), §34 is the later user ruling and wins. Its timing system (show delay, minimum visible, phase lock, no pop) is still good and is reused in part D.

Conflict to rule on: `../build/decisions.md` (merge pass, item 6) and `../audit/06-interaction-motion.md` say "no shimmer text". The brief for this workshop allows a restrained sweep on transient loading labels only. Part D.7 scopes it tightly and makes it removable by one token. The user should confirm the exception (open question 1 in D.12).

---

## How the references were read

| Reference | Source reached | How |
|---|---|---|
| loading-ui: morphing infinity, text dots, text shimmer, wandering eyes, comet spinner, diamond | Full component source | shadcn registry JSON at `https://www.loading-ui.com/r/<name>.json` |
| Molecule UI: morphing square (Rushil Dhinoja) | Full component source | `molecule-lab/molecule-ui` on GitHub, `public/r/morphing-square.json` |
| Glass robot loader (Abir Mohanta) | Compiled demo bundle (source gated behind a 21st.dev account) plus the preview still | `cdn.21st.dev/.../glass-robot-loader/default/bundle...html`, read as text only |

The 21st.dev pages are client rendered and their install endpoints need an API key, so the docs pages alone gave only one-line summaries. All numbers in part A come from the code, not from guessing at a video. No reference code is copied into Raya; everything below is description and analysis.

---

## Part A. The 8 shared references

### A.1 Glass robot loader (21st.dev, @abirmediagroup)

**Looks like.** A dark glass tile (rounded rectangle, about 220 x 170 by default) with a bevelled rim, a soft top sheen and a face made of two bracket "cheeks" `(` `)` and two caret eyes `^ ^`. Under it, a mono uppercase label with three dots ("LOADING .."). A progress mode adds a light arc that runs around the rim and a percentage in the label ("UPLOADING .. 88%"). Smaller variants keep the same face.

**States it moves through (one loop, about 5.1s).**

| Beat | Time | What happens |
|---|---|---|
| Formation | 0 to 1.25s | The tile pops in as a small square (32% of its short side, out-back overshoot), then stretches to full width and height (in-out cubic, 0.24 to 0.48 of the beat). After about 0.46s it wobbles like jelly: x and y scale trade off by `sin(t * 19) * exp(-t * 5) * 0.045`. Eyes pop in (out-back), then two drops appear at the sides, grow into vertical bars, and the bars bend into the brackets. An RGB split (red, green, blue copies of the rim offset by up to 7px) flashes during formation and fades. |
| Alive | 1.25 to 3.65s (2.4s) | The face lives: eye expression changes every 1.1s through 5 poses (happy carets, closed line, flat, soft v, back to happy); a blink every 2.9s lasting 0.16s; the whole face floats (`sin`, 2.4px) and the eyes drift sideways (`sin`, 7px). A 20% dash travels around the rim. |
| Melt | 3.65 to 4.75s (1.1s) | Formation plays backwards (smoothstep) and the tile scales away. |
| Gap | 0.35s | Empty, then the loop restarts. |

In progress mode the loop does not melt: the tile forms once and the rim arc length follows `progress` (eased toward the target with `1 - exp(-dt * 7)`).

**How the morph is built.** All JavaScript, one `requestAnimationFrame` loop writing SVG attributes every frame: the tile is a rounded-rect path rebuilt from width, height and radius; eyes are 3-point polylines whose half width, end y, apex y and stroke width are lerped toward the target pose; brackets are a quadratic path whose bend is a parameter. The face sits inside a **gooey filter** (`feGaussianBlur` then an alpha `feColorMatrix` of `24 -10`), so drops and bars melt into each other, and the same filter splits R, G and B with `feOffset` for the chromatic flash. The rim arc is a `pathLength=100` stroke with `stroke-dasharray` and `stroke-dashoffset`. It pauses off screen with an `IntersectionObserver`. Reduced motion renders the final formed frame with no loop. Role is `progressbar` with `aria-valuenow` in progress mode.

**Size behavior.** Width, height and radius are props; the face scales by `min(max(w,h) * 0.5 / 100, w * 0.8 / 222, h * 0.78 / 112)`. The goo blur scales with it. Below about 64px the face turns into mush and the filter cost does not drop.

**Why it feels good, or not.** Good: it is a true story (form, live, melt) with real physics (overshoot, decaying wobble), and the progress mode reuses the same object. The face gives the wait a character. Not for Raya: it is heavy (SVG filter plus per-frame attribute writes on every instance), a 5s loop is too long for chat turns, the face reads as a mascot, and the RGB split is a glitch effect that fights a calm sales tool. **Take:** the beat structure (arrive, live, resolve), the decaying overshoot, and one object that serves indeterminate and determinate work.

### A.2 Diamond (loading-ui)

**Looks like.** 8 square pixels (4 x 4 units each in a 20 x 20 box) placed on a diamond ring: top, top right, right, bottom right, bottom, bottom left, left, top left. One pixel at a time is bright and the rest trail off behind it, so a pixel comet runs clockwise around the diamond.

**States.** One state, repeating: head lights, trail fades.

**How it is built.** Pure CSS opacity on SVG `rect`s. Keyframes: 0% opacity 0, 1% opacity 1, 100% opacity 0, so each pixel switches on instantly and fades for the rest of the cycle. Duration 0.8s, `ease-in-out`, delays 0, 0.1s, ... 0.7s (8 x 100ms = one cycle, so exactly one head at a time). `fill: currentColor`.

**Size behavior.** Vector, so it scales cleanly. At 12px each pixel is 2.4px: still legible. At 64px and up it looks deliberately chunky and retro.

**Why it feels good, or not.** Good: the cheapest possible build (opacity only, compositor friendly), crisp at tiny sizes, and the instant-on, slow-off curve gives a real sense of a head and a tail. 0.8s is fast and energetic. Not for Raya: the pixel style is a different brand voice, and a ring of equal parts is just a spinner. **Take:** a comet tail can be faked with staggered opacity on discrete "ghosts" instead of a blurred or dashed path, which keeps it on the compositor.

### A.3 Morphing square (21st.dev, Molecule UI)

**Looks like.** A 40px filled square in the foreground color. It rounds into a circle while it turns, then sharpens back into a square. An optional message sits below, above, left or right (`messagePlacement`).

**States.** Square (6% radius) to circle (50%) to square, with rotation 0 to 180 to 360deg.

**How it is built.** Motion (`motion/react`) keyframes on one `div`: `borderRadius: ["6%", "50%", "6%"]`, `rotate: [0, 180, 360]`, duration 2s, `easeInOut`, infinite. Variants via `class-variance-authority`.

**Size behavior.** Size is a class (`h-10 w-10`); works from 12px up because it is one solid shape. The message is plain text with no motion.

**Why it feels good, or not.** Good: it is the simplest possible "morph" and it reads at any size. A detail worth stealing: rotation is invisible while the shape is a circle, so the spin is only seen near the square phases. The eye reads it as "turn, soften, turn" rather than constant spinning. Not for Raya: generic, no brand, and animating `border-radius` repaints every frame (cheap at 16px, not free at 96px). **Take:** couple shape change with rotation so that the rotation hides inside the soft phase; that makes a loop feel like breathing, not spinning.

### A.4 Morphing infinity (loading-ui)

**Looks like.** A 1.5px line icon in a 24 box that cycles circle, infinity, circle, infinity. It inherits `currentColor`.

**States.** circle A, infinity, circle B, infinity, circle A. Circle B is the same circle drawn in the opposite direction, so each pass through infinity untwists the other way: the line looks like it folds through itself rather than just pinching.

**How it is built.** SVG path `d` morph with Motion. All three paths share the same command structure (a move, 4 cubic curves, close), which is what lets the path interpolate point by point. Keyframes at times 0, 0.25, 0.5, 0.75, 1 over 5s, `easeInOut` per segment, so each morph takes 1.25s and eases at both ends. `strokeLinecap` and `strokeLinejoin` round.

**Size behavior.** The stroke scales with the box (1.5 of 24 = 6.25%): 1px at 16px, a heavy 6px at 96px unless `vector-effect: non-scaling-stroke` is set. Meant for inline status rows and assistant panels.

**Why it feels good, or not.** Good: the most "thinking" of the set. A closed loop opening into a figure eight reads as considering two things and resolving them. The reversed circle is a clever touch. Not for Raya as is: 5s is slow (1.25s per beat feels sleepy at 16px), a line icon has no brand, and infinity is common AI iconography. **Take:** a figure eight path is a beautiful track for a comet. Raya's mark has two sparks; a lemniscate whose two lobes sit on the two sparks links them (D.2, story B). Keep morphing paths structurally identical so they interpolate.

### A.5 Text dots (loading-ui)

**Looks like.** A label followed by three periods: "Thinking..." with the periods fading in and out one after another.

**States.** Each dot: opacity 0, 1 at half way, 0.

**How it is built.** CSS keyframes on three `span`s, 1.4s, delays 0.2s, 0.4s, 0.6s (`--delay * (index + 1)`), default timing function. Dots are `aria-hidden`; the wrapper is `role="status"`.

**Size behavior.** Inherits the text size, since the dots are real characters.

**Why it feels good, or not.** Good: zero layout shift (the dots always occupy space), readable, cheap, accessible structure. Not quite right: the floor is opacity 0, so for part of each cycle the label shows no dots at all and reads as finished; 1.4s with 0.2s steps lets all three dots be dim at once; no reduced-motion rule. **Take:** keep the structure; raise the floor (0.25), tighten the stagger so a wave is always visible, and design a static reduced-motion state.

### A.6 Text shimmer (loading-ui)

**Looks like.** A label in a dimmed version of its own color with a brighter band sweeping across it from left to right.

**How it is built.** Two background layers clipped to the text (`background-clip: text`, transparent text fill): a band (`transparent, shimmer color, transparent`, spread = character count x 2px) over a flat base of `color-mix(currentColor 55%, transparent)`. Motion animates `backgroundPosition` from 100% to 0% on a 250% wide background, 2s, linear, infinite.

**Size behavior.** Inherits text size; the band width scales with string length so short and long labels sweep at a similar visual pace.

**Why it feels good, or not.** Good: it says "this text is in progress" without extra glyphs, and the length-based spread is smart. Not acceptable as built for Raya: (1) the base color at 55% of the text color drops a gray label to roughly 3:1 contrast, which fails reading; (2) `background-position` animation repaints the text every frame (not compositor); (3) it never stops and has no reduced-motion branch; (4) it is typically abused on content. **Take:** the idea, applied only to transient loading labels, with a full-contrast base, a transform-only build and a stop (D.7).

### A.7 Wandering eyes (loading-ui)

**Looks like.** Two soft circles (16% of the text color) with solid pupils that look left, then right, then down, then back to center, blinking now and then.

**States (10s loop).** Center (0 to 10%), look left (13 to 40%), look right (43 to 70%), look down (73 to 90%), center (93 to 100%); blinks at 11, 21, 41, 61, 71, 91 and 99% by squashing height to 37.5%.

**How it is built.** CSS keyframes on `background-position` (the pupil is a radial gradient inside the eye) and on `height` for the blink. Sizes are container query units (`cqmin`) so the eyes scale with the box. Glances take 3% of 10s, about 300ms, with holds of 2.7s.

**Size behavior.** Scales well from 16px up thanks to `cqmin`; at 12px the pupils become specks.

**Why it feels good, or not.** Good: personality, and the long holds with quick glances feel alive rather than mechanical. Not for Raya: a face watching you in a CRM is uncanny over long jobs, faces are already owned by other agent products, `height` and `background-position` are not compositor properties, and a 10s loop means most people see one glance. **Take:** quick moves separated by holds read as attention, not as machinery. Raya's comet should move fast and settle, not glide at constant speed.

### A.8 Comet spinner (loading-ui)

**Looks like.** A single dot travelling round a circle with a tail that stretches out behind it as it speeds up and snaps back into the head as it slows.

**States.** Head alone at the top (0 to 5%), tail grows and fans out (10 to 38%, widest around 20%), tail holds bent behind the head (to 59%), tail collapses back (to 95%), head alone again.

**How it is built.** One `span` rotating 360deg (`transform: rotate`) plus a `box-shadow` keyframe: 5 shadows all offset to the top of the ring, each with a more negative spread (head scale x -2 down to -2.385), so they are progressively smaller dots. During the move each shadow is placed a little further back along the arc (pre-computed sine and cosine offsets), forming a tapered tail. Both animations share 1.7s and `ease`, so the head accelerates and decelerates and the tail length follows the speed. Head and radius are `cqmin` props.

**Size behavior.** Container query units make it scale continuously; at 12px the five tail dots merge into a smear, which still reads as motion.

**Why it feels good, or not.** Good: this is the "accelerator" feeling the designer described. The tail is longest when the head is fastest, which makes the eye believe in momentum, and the pause at the top gives each lap a start and an end. Not as built: `box-shadow` animation repaints every frame, and it is a plain dot with no brand. **Take:** this is the closest reference to §34. Velocity-linked tail length, a visible start and end per lap, and an ease-in-out lap of about 1.4 to 1.7s.

---

## Part B. 8 more loaders worth learning from

These are from product knowledge, not re-measured today; numbers marked "about" are approximate.

### B.1 Apple activity indicator (UIKit, SwiftUI ProgressView), with Vercel Geist's spinner

**Looks like.** 8 (compact) or 12 short rounded spokes in gray. One spoke is darkest and the darkness steps round.

**Build.** Opacity ramp across spokes and a rotation that advances in discrete steps (one spoke per step, about 1s per turn), not a smooth spin. Geist's `Spinner` uses the same 12-bar idea with staggered opacity fades at about 1.2s.

**Why it works.** It is the most neutral loader there is: tiny, calm, no color, readable at 10px. The stepped motion looks crisp on any screen. **Lesson:** at micro sizes, less motion area is better; neutral I/O waits (save, upload) should not borrow the brand mark. Raya keeps a plain spinner for direct I/O and the spark for work done by an AI teammate (as `../chat/04-loader.md` decided).

### B.2 Material 3 Expressive loading indicator (Android, 2025)

**Looks like.** A filled shape that keeps changing between 7 Material shapes (soft burst, cookie, pentagon, pill, sunny, oval and so on) while slowly rotating, optionally inside a round container.

**Build.** Polygon to polygon morphing (matched vertex counts), spring driven. Ports of the Compose code report a morph about every 650ms and a full rotation about every 4.7s. A determinate variant morphs by progress.

**Why it works.** It is the strongest proof that a morph sequence can be a system loader at scale: each morph is short and springy, so it never feels slow, and the slow rotation underneath stitches the morphs together. **Lesson:** fast morph beats (300 to 650ms) over a slow continuous carrier motion. Not for Raya: generic shapes, no story; morphing for its own sake.

### B.3 Claude (Claude Code terminal and the claude.ai mark)

**Looks like.** In the terminal, a single glyph that cycles through star shapes (community captures list `·`, `✢`, `✳`, `✶`, `✻`, `✽`) next to a playful gerund ("Pondering", "Brewing") with a timer and token count; the verb has a soft highlight sweep. On the web, Claude's starburst mark animates while a reply streams.

**Build.** Frame by frame glyph swaps (a flipbook morph of one star growing more arms and back), plus a text sweep on the verb.

**Why it works.** The glyph morph is a story in about 6 frames: a dot becomes a star and the star blooms, then folds back. The verb gives the wait a personality and the timer and token count give it honesty. **Lesson:** the brand mark itself can be the loader if its shape changes meaningfully; pair it with a real, specific label. Raya's label must be real work ("Reading 21 emails"), not whimsy.

### B.4 Gemini sparkle

**Looks like.** Gemini's four-point sparkle in a blue to purple gradient, rotating and shifting its gradient while the model thinks, settling when the answer arrives.

**Why it matters for Raya.** It is the nearest neighbour: a four-point spark that spins is now read as "Gemini". **Lesson, and a hard rule for Raya:** never spin the whole spark as the main motion, and never use a blue-purple gradient. Raya's difference must be (1) the two-spark composition, (2) the comet that leaves and returns, (3) Raya's pink to plum gradient (`--ai-gradient`), and (4) the landing (D.2).

### B.5 ChatGPT thinking label and dot

**Looks like.** Before the first token, a small pulsing dot. During reasoning, a "Thinking" label (later a changing summary such as "Searching the web") in secondary text with a light sweep passing across it; it becomes "Thought for 12s" when done.

**Why it works.** The label changes as the work changes, and it turns into a receipt instead of disappearing. The sweep is short and the base text stays readable. **Lesson:** the label is the honest part of the loader; the receipt is the handoff. Raya's text loader follows the same arc: live label, then past tense receipt with a duration.

### B.6 Apple Intelligence: Siri edge glow and Writing Tools

**Looks like.** A soft animated multicolor glow around the screen edge while Siri listens; in Writing Tools, a shimmer passes across the text being rewritten.

**Why it works, and why not.** The glow is ambient and calm: color moves, geometry does not. But the Writing Tools shimmer sits on the content itself, so you cannot read the text while it runs. **Lesson:** ambient motion is fine at the edge of attention, never on top of content. Raya forbids shimmer on content, names, values or rows (D.7).

### B.7 Stripe payment button: spinner into check

**Looks like.** Pay button keeps its width; the label is replaced by a small spinner; on success the spinner draws into a check and the button turns green, then the page moves on.

**Why it works.** The loader does not end, it becomes the result. No pop, no layout shift, one object from wait to done. **Lesson:** Raya's done state is not "loader off, content on". The comet lands into the spark, the spark settles, then the content crossfades in the same box (D.6).

### B.8 Linear and Raycast: restraint

**Looks like.** Linear shows almost no loaders: local data and optimistic updates mean most actions finish before a loader could appear; when something waits, it is small and local. Raycast shows a thin indeterminate line sweeping under the search bar of the panel that is waiting, and nothing else moves.

**Why it works.** The best loader is the one you never see, and when you do see one it is scoped to the part that is waiting. **Lesson:** a 300ms show delay, a minimum visible time, one loop per region, and the loader lives where the result will appear.

---

## Part C. What to take, what to leave

### C.1 Build technique versus Raya's motion rules

Raya allows transform, opacity and SVG path or attribute morphs only, 60fps, GPU friendly.

| Reference | Technique | Main thread per frame | Compositor only | Fits Raya rules |
|---|---|---|---|---|
| Glass robot | rAF attribute writes, gooey and RGB split SVG filters | Yes, heavy | No | No |
| Diamond | CSS opacity stagger | No | Yes | Yes |
| Morphing square | `border-radius` plus rotate | Motion JS | Rotate yes, radius no | Partly |
| Morphing infinity | SVG `d` morph (Motion) | Yes, light | No (path morph) | Yes (path morph is allowed) |
| Text dots | CSS opacity | No | Yes | Yes |
| Text shimmer | `background-position` on clipped text | Motion JS | No, repaints text | No as built |
| Wandering eyes | `background-position`, `height` | No | No, `height` can reflow | No |
| Comet spinner | rotate plus `box-shadow` keyframes | No | Rotate yes, shadow no | Partly |

Rule that follows: comet heads and tails are built from small shapes moved by `transform` and faded by `opacity`; shape change on the spark is an SVG `d` morph (or a CSS `d: path()` transition where supported) between structurally identical paths; no SVG filters on anything that loops; no `box-shadow`, `background-position`, `border-radius`, `height` or `stroke-dashoffset` animation.

### C.2 Ideas to keep

1. A story in beats, not a constant spin (glass robot, M3 Expressive, Claude): arrive, work, resolve.
2. Velocity-linked tail (comet spinner): the tail is longest at top speed. This is the "accelerator".
3. Head and ghosts by staggered opacity (diamond): a tail without blur or dashes.
4. Rotation hidden inside a soft phase (morphing square): turns read as breaths.
5. A figure eight that links two points (morphing infinity): Raya has two sparks to link.
6. Quick move, then hold (wandering eyes, M3 Expressive): attention, not machinery.
7. The loader becomes the result (Stripe, ChatGPT receipt).
8. Show nothing for short waits; scope the loader to the waiting region (Linear, Raycast).

### C.3 Things to leave

Faces and mascots, RGB glitch, pixel art, whole-mark spinning (Gemini), generic shapes, multicolor ambient glow, shimmer on content, loops longer than about 2.5s, any loader that disappears and pops content in.

---

## Part D. Design principles for Raya's loader

### D.1 What the loader must say

"A Raya teammate is working on this for you, and it will land." Three words carry it: **magic** (the spark and its comet, the AI gradient), **momentum** (the comet accelerates and the tail stretches, the accelerator feel), **landing** (every loop and every job ends with the comet coming home). The spark is always the heart; the comet is the only thing that travels.

### D.2 The story loop

The spark glyph already contains the cast: a **big spark** (the teammate) and a **small spark** (the task). The loop tells one short story with them.

| Beat | Name | What moves | Meaning |
|---|---|---|---|
| 0 | Arrive (once per job, not looped) | Spark scales 0.9 to 1 and fades in | A teammate picked it up |
| 1 | Lift | The small spark lifts off its slot, shrinks into a bright round comet head; the big spark inhales (points soften, scale to 0.94) | Gathering |
| 2 | Orbit | The comet makes one lap round the big spark, ease-in-out, its tail stretching with speed; the big spark's points sharpen as the comet passes the far side and turn a quarter step while the comet is fastest (the turn hides inside the motion, as in A.3) | Thinking, accelerating |
| 3 | Land | The comet decelerates into the small spark's slot, overshoots a hair and unfolds back into the small spark; the big spark settles 0.96 to 1 | Resolved one pass |
| 4 | Rest | Nothing moves | Calm; gives each lap an end |

Because the big spark is four-fold symmetric, a quarter turn per lap returns it to an identical pose, so the loop is seamless with no snap.

Three candidate tracks for beat 2, to prototype side by side in the next step:

- **A. Orbit and land** (the §34 baseline): a circular or slightly elliptical lap round the big spark.
- **B. Relay** (recommended to explore first): the comet travels a figure eight whose lobes sit on the big and small spark (from A.4). It loops round the big spark (think), crosses between them (hand over), and lands home. It keeps the §34 orbit and adds meaning: the work travels between the teammate and the task.
- **C. Ignite**: 3 tiny motes converge onto the big spark from outside, it flares (points sharpen), the small spark blinks on. Best reserved for the large first-load size, where there is room, as an arrive beat rather than a loop.

Rejected for the loop: spinning the whole mark (reads as Gemini), changing the spark into unrelated shapes (generic, M3 territory), a face (mascot).

### D.3 Durations per beat

One loop = **2.2s**, built round the §34 orbit of about 1.4s.

| Beat | Medium (20 to 32px) | Large (48 to 96px) | Easing |
|---|---|---|---|
| Arrive (once) | 200ms | 300ms | enter, `cubic-bezier(0.16, 1, 0.3, 1)` |
| Lift | 250ms | 300ms | enter |
| Orbit | 1400ms | 1400ms | symmetric in-out, `cubic-bezier(0.65, 0, 0.35, 1)`; the tail follows angular speed |
| Land | 300ms | 300ms | out with small overshoot, about 4% |
| Rest | 250ms | 200ms | none |
| Loop total | 2.2s | 2.2s | |

Rules:

- One heartbeat. Every Raya loader on screen shares the 2.2s loop (micro uses a 1.1s half loop, so they still meet) and is phase locked to the document clock (`animation-delay` = minus `now % loop`), so two working rows breathe together. Reuse the phase lock mechanism from `../chat/04-loader.md` §4.3.
- No beat shorter than 150ms or longer than 1.4s. Nothing loops slower than 2.5s (A.4 and A.7 felt sleepy at 5s and 10s).
- Show delay 300ms: waits shorter than that show nothing. Minimum visible 400ms once shown, so it never flashes.
- Long jobs never speed up or slow down. Progress, when known, is shown by a separate determinate element (bar or count), not by changing the loop.

### D.4 Sizes

| Tier | Sizes | Where | What is drawn |
|---|---|---|---|
| Micro | 12 to 16px | Tags, chips, buttons, table headers, inline status | §34: the spark only, with one glint (a thin diagonal light band clipped to the spark) sweeping across, 450ms sweep then 650ms rest = 1.1s. No comet: below 16px a comet head is under 2px and turns into noise. The small spark may dim to 60% while the glint passes the big one, then back. |
| Medium | 20 to 32px | Rows, cards, chat turn heads, agent status | Full story with 3 tail ghosts. Comet head diameter at least 2px (about 10% of the box). Tail at most a 90deg arc. |
| Large | 48 to 96px | First load, long jobs, empty to working | Full story with a tapered tail (5 ghosts, or one tapered tail path whose length morphs), optional Ignite arrive beat (D.2 C), and a text loader under it (Geist Mono label, D.7). |

Geometry rules for every tier:

- Draw in one 24 unit viewBox; size with `width` and `height` only. Strokes, if any, use `vector-effect: non-scaling-stroke` (A.4 lesson).
- Pixel snap the spark centre at 12, 14 and 16px; test at 1x and 2x density.
- Keep the outer box fixed: the comet's orbit must stay inside the box (inset to about 92%), so nothing clips in chips and the layout never shifts.
- On a filled primary (green) button the mark uses `currentColor` (`--primary-foreground`), never the AI gradient on green.

### D.5 Building it within the motion rules

- Comet head and ghosts: small `circle`s in a `g` rotated by `transform: rotate()` about the big spark's centre (`transform-box: view-box`, explicit `transform-origin`). Each ghost lags by a few degrees and has lower opacity and scale; lag grows with speed by giving the ghosts the same keyframes with small negative delays (the A.2 trick). For the figure eight (track B), use `offset-path` with `offset-distance` (a transform under the hood) or a pre-computed keyframe list of `translate` values; prototype both and measure.
- Spark morph: SVG `d` morph between paths with the same command list (soft spark, sharp spark), as in A.4. Animate with CSS `d: path()` where supported, falling back to the Web Animations API on the `d` attribute; one morph per loop at most.
- Gradient: one `linearGradient` per page in `<defs>`, stops bound to the `--ai-gradient` token values (D.9), referenced by every instance. No per-instance filters; at large size a static soft glow (a blurred copy rendered once, faded by opacity) is allowed, never an animated blur.
- Pause loops when off screen (`IntersectionObserver`) or when the tab is hidden; at most one infinite loop per chat turn, card or row.

### D.6 Handoff to content

- Done: the current lap fast-forwards to the land beat along the shortest path, at most 250ms; the spark settles 0.96 to 1 (150ms); then either the spark stays as a static provenance icon (turn heads, rows) or the loader crossfades out (100ms exit) while the content crossfades in (150ms enter) in the same box. Nothing pops and nothing collapses.
- First token in chat: the turn head mark lands, the label turns into its receipt ("Read 21 emails in 4s"), the text fades in under it. The turn head that appeared in the first frame never leaves.
- Large first load: the mark sits where the content will be; on ready it lands, then crossfades into the content. No skeleton for AI work (audit 08 decision 9); skeletons stay for plain data fetches.
- Needs you: the comet stops at its slot (no landing pulse), the spark goes static, the label says what is needed. Colour follows `--state-needs-you` on the label or dot, not on the spark.
- Failed or stopped: the comet fades out where it is (150ms), the spark goes static in `--muted-foreground`, the label states it. No landing, because nothing landed.
- Respect the beat gap: two state changes in one turn are at least 100ms apart.

### D.7 Text loader rules

**Three dots.**

- Shape: a real label plus three dot spans: "Thinking", "Reading 21 emails", "Drafting 3 emails". The label is specific and true, uses digits, and becomes a past tense receipt when done. No ellipsis character in the string; the dots are the ellipsis.
- Motion: each dot opacity 0.25 to 1 to 0.25, plus a 1px lift at 14px and up, loop 1.1s (half the heartbeat), stagger 140ms, so a wave is always visible. Opacity never reaches 0 (A.5 lesson).
- Layout: dots always occupy space; width never changes while looping. Label changes crossfade in 150ms and hold at least 1.1s before the next change.
- Type: Manrope at the context size for chat and rows; Geist Mono uppercase only under the large mark. Self-hosted fonts (§29).
- Color: `--muted-foreground` or `--ai-fg` for the label; dots inherit.

**Shimmer sweep (only if the user confirms the exception, D.12 question 1).**

- Allowed only on transient loading labels ("Thinking", "Reading 21 emails"). Never on content, names, numbers, rows, table cells, buttons, headings or anything a person needs to read to act.
- The base text alone must meet 4.5:1 on its surface; the sweep only brightens toward `--foreground` or `--ai-solid`, it never dims the base (A.6 failed this).
- Build with transforms only: a highlight copy of the label sits on top in a narrow clipping window; the window moves right with `translateX` while the copy inside it moves left by the same amount, so the band travels and the letters stay still. Soft band edges come from a static mask on the window.
- Timing: 900ms sweep, linear, then 1.3s rest = 2.2s heartbeat. Band about 3 characters wide. Stops the moment the label turns into a receipt.
- One sweep per view at most: if a label sweeps, its own dots do not animate, and vice versa (pick one per context: dots for chat turns, sweep for long-job headers).
- A single token, for example `--loader-text-sweep: on`, turns every sweep into the dots variant, so the exception can be withdrawn in one place.

### D.8 Reduced motion, designed for every variant

| Variant | Full motion | Reduced motion |
|---|---|---|
| Micro | Glint sweep | §34: the spark pulses opacity 0.55 to 1, 2.2s, symmetric ease. No sweep. |
| Medium and large | Lift, orbit, land | The small spark pulses opacity 0.4 to 1 on the heartbeat; the big spark is still. No travel, no rotation, no morph. |
| Done | Fast-forward land, settle, crossfade | Instant swap to the static spark, 150ms opacity crossfade into content |
| Three dots | Wave | Dots static at 0.6 opacity; the label alone carries the state |
| Sweep | Band | No band; static label in its base color |

Also: a page level "Off" setting (from `../chat/04-loader.md`) shows the static spark and the label only. Forced colors: the spark uses `CanvasText`, the gradient is dropped.

### D.9 Color

From `../color/palette.css`:

| Use | Token | Light | Dark |
|---|---|---|---|
| Spark and comet while working | `--ai-gradient` | #C0407C, #A62D98, #562972 (118deg) | #F78DBD, #EE89CF, #BA9DD7 |
| Comet head (brightest point) | `--ai-solid` | #A62D98 | #EE89CF |
| Loader label | `--ai-fg` or `--muted-foreground` | #823182 | #EEB7E8 |
| On a filled primary button | `currentColor` (`--primary-foreground`) | white | per dark tokens |
| Logo box, not working | existing `spark` icon color | unchanged | unchanged |

Brand green (`--primary`, #097028 light, #0D762F dark) never colors a working mark; it appears only on the primary control the loader sits in. The comet tail fades from the head color to transparent, never to gray. Dark surfaces are pure neutral (§36), so the gradient carries all color.

### D.10 Accessibility

- The mark is `aria-hidden`. The label lives in one `role="status"` region per turn or card (polite), announced on start, on a label change and on done, never per loop or per dot.
- Determinate work uses a real progress element with `aria-valuenow`; the spark does not fake progress.
- Contrast: the label meets 4.5:1; the mark is non-text UI and meets 3:1 at its darkest point against its surface.

### D.11 Checklist the next steps must pass

1. Reads as Raya, not Gemini, at 16px and at 64px (side by side test).
2. Every loop element animates transform, opacity or a structurally matched path `d` only; no filters on loops.
3. One heartbeat (2.2s, micro 1.1s), phase locked; one infinite loop per region.
4. 300ms show delay, 400ms minimum visible, land within 250ms of done.
5. Micro has no comet; medium head at least 2px; nothing clips its box.
6. Reduced motion and forced colors designed and shown for every variant.
7. Light and dark verified on the §36 surfaces.
8. No em dashes in any string; labels are specific, use digits, end as receipts.

### D.12 Open questions for the user

1. Confirm the shimmer exception for transient loading labels only (D.7), which overrides the earlier "no shimmer text" house rule in `../build/decisions.md`.
2. Pick the beat 2 track to take forward: A orbit (the §34 baseline), B relay figure eight (recommended to explore first), or both shown at large size and A used at medium.
3. Should the Ignite arrive beat (D.2 C) be allowed on first load only, or not at all?

---

## Sources

- https://21st.dev/@abirmediagroup/components/glass-robot-loader (and its demo bundle on cdn.21st.dev, read as text)
- https://21st.dev/@loading-ui/components/diamond and https://www.loading-ui.com/r/diamond.json
- https://21st.dev/@molecule-lab-rushil/components/morphing-square and https://github.com/molecule-lab/molecule-ui (`public/r/morphing-square.json`)
- https://www.loading-ui.com/docs/components/morphing-infinity and `/r/morphing-infinity.json`
- https://www.loading-ui.com/docs/components/text-dots and `/r/text-dots.json`
- https://www.loading-ui.com/docs/components/text-shimmer and `/r/text-shimmer.json`
- https://www.loading-ui.com/docs/components/wandering-eyes and `/r/wandering-eyes.json`
- https://www.loading-ui.com/docs/components/comet-spinner and `/r/comet-spinner.json`
- Material 3 Expressive LoadingIndicator: https://developer.android.com/reference/kotlin/androidx/compose/material3/LoadingIndicator.composable and the port notes at https://pub.dev/documentation/loading_indicator_m3e/latest/
- Claude Code spinner glyphs (community capture): https://medium.com/@kyletmartinez/reverse-engineering-claudes-ascii-spinner-animation-eec2804626e0
