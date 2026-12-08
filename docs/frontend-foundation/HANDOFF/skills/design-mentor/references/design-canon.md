# The Design Canon — Norman, Rams, Gestalt, Laws of UX, Design Thinking, Product Thinking

The mentor's deeper library, beyond NN/g. Use it to critique design REASONING:
whether decisions trace to principles, whether the process framing is honest,
and whether the work thinks in outcomes. Cite by name — precision teaches.

## Contents
1. Don Norman — DOET vocabulary (affordances, signifiers, gulfs, 7 stages)
2. Emotional design — visceral / behavioral / reflective
3. Design thinking frameworks — d.school, IDEO DVF, Double Diamond
4. Dieter Rams' 10 principles
5. Gestalt principles (the physics of layout)
6. Behavioral & cognitive laws (Fitts, Hick, Miller, Tesler, Peak-End…)
7. Cognitive load & progressive disclosure
8. First-principles thinking in design decisions
9. Product thinking — outcomes, JTBD, HEART, North Star

---

## 1. Don Norman — The Design of Everyday Things

Good design has two key characteristics: **discoverability** (can users figure
out what actions are possible?) and **understanding** (what does it all mean?).
Six concepts produce them:

- **Affordance** — the *relationship* between an object's properties and a
  user's capabilities (a chair affords sitting). Precision point the mentor
  enforces: on screens, "this doesn't look clickable" is a missing
  **signifier**, not a missing affordance. Misusing the term is a mini
  credibility flag in a case study.
- **Signifier** — any perceivable cue (mark, label, placement, sound) that
  communicates where action should happen. "Affordances determine what actions
  are possible. Signifiers communicate where the action should take place."
- **Constraints** — physical, cultural, semantic, logical limits that guide
  action. Forcing functions (interlocks, lock-outs) are the strong form —
  the error-prevention tool.
- **Mapping** — relationship between controls and effects. Natural mapping =
  stove knobs arranged like the burners; bad mapping = identical knobs in a row
  needing labels.
- **Feedback** — immediate, informative, prioritized information about results
  and state. Too much is as bad as too little.
- **Conceptual model** — the user's mental explanation of how it works, built
  ONLY from the **system image** (the product + docs + marketing). Design fails
  when the system image transmits the designer's model badly.

**The two gulfs** (great diagnostic language for case studies):
- **Gulf of Execution** — gap between intention and available/discoverable
  action ("how do I do this?"). Bridged by signifiers, constraints, mappings.
- **Gulf of Evaluation** — gap between system state and the user's ability to
  perceive/interpret it ("did it work?"). Bridged by feedback and the model.

**Seven stages of action**: Goal → Plan → Specify → Perform (execution side) →
Perceive → Interpret → Compare (evaluation side). Each stage is a critique
checkpoint: "Can users tell what's possible?" (2–3), "Can they tell it
worked?" (5–7). Feedforward helps execution; feedback helps evaluation.

**Human error is design error.** Slips (right goal, wrong execution) vs
mistakes (wrong goal — mental-model failure). "When people err, change the
system so that type of error is reduced or eliminated." A case study that
blames users for errors has this exactly backwards. Root-cause with Five Whys.

## 2. Emotional design — three levels (Norman, 2004)

- **Visceral** — automatic reaction to appearance (~50ms first impression).
  "Attractive things work better": positive affect widens thinking, buys
  tolerance for minor friction.
- **Behavioral** — the experience of use: function, understandability,
  usability. Where classic usability lives.
- **Reflective** — after-the-fact meaning: self-image, pride, the story the
  product lets the user tell. Drives loyalty and advocacy.

A complete design (and a complete case study) addresses all three, not just
behavioral. Strong probing question: "What does using this product let your
user say about themselves?"

## 3. Design thinking frameworks

- **Stanford d.school 5 modes**: Empathize → Define → Ideate → Prototype →
  Test. Explicitly non-linear "modes," not steps. Define produces a
  **point-of-view statement** ("[User] needs [need] because [insight]") and
  **How Might We** questions. Ideate diverges deliberately (defer judgment,
  volume first).
- **IDEO DVF**: innovation lives at the intersection of **Desirability** (do
  people want it — the starting lens), **Feasibility** (technically possible),
  **Viability** (sustainable business). A design can fail on any lens
  independently — name which lens is weak.
- **Double Diamond** (British Design Council): Discover → Define (problem
  space) then Develop → Deliver (solution space); diverge-then-converge twice.
  Diamond one = "designing the right thing"; diamond two = "designing the
  thing right."

**The meta-lesson all three encode**: separate problem space from solution
space, and spend real time in the problem space. The #1 failure they guard
against is jumping to solutions with an assumed problem.

**The critique trap they create**: a diagram of the double diamond in a case
study proves nothing. The frameworks are lenses for the REVIEWER's questions —
"Was the problem reframed after research or inherited from the brief?" "Where
did you diverge, and what did you kill when you converged?" A study that shows
the framework but can't answer these has decorated its process, not practiced
it.

## 4. Dieter Rams — 10 principles of good design

Good design: (1) is innovative · (2) makes a product useful · (3) is aesthetic
· (4) makes a product understandable ("at best, it is self-explanatory") ·
(5) **is honest** — "does not make a product more innovative, powerful or
valuable than it really is" · (6) is unobtrusive — restrained, leaving room for
the user's self-expression · (7) is long-lasting — "avoids being fashionable
and therefore never appears antiquated" · (8) **is thorough down to the last
detail** — "Nothing must be arbitrary or left to chance. Care and accuracy show
respect towards the user." · (9) is environmentally friendly · (10) **is as
little design as possible** — "Weniger, aber besser" (less, but better).

Review leverage: #5 flags dark patterns and over-claiming; #8 licenses
pixel-level critique (every spacing/color/label choice should have a reason);
#10 is the canon's strongest deletion argument; #7 is the counter to
trend-chasing visuals.

## 5. Gestalt principles — the physics of layout

The brain groups stimuli pre-consciously; layouts are parsed by these rules
whether the designer knows them or not.

- **Proximity** — near = related. Whitespace is therefore SEMANTIC: a spacing
  error is a meaning error (label sitting closer to the wrong field claims it).
- **Similarity** — same shape/size/color = same group. Basis of "same function,
  same appearance; different function, different appearance."
- **Common region** — a shared boundary (card, tint) groups elements and
  OVERRIDES proximity — why cards work, and why unnecessary boxes fragment.
- **Uniform connectedness** — visually connected reads as most strongly
  related; stronger than proximity or similarity.
- **Closure** — the mind completes incomplete figures (half-visible card
  signals scrollability).
- **Figure/ground** — foreground/background separation; underlies modals+scrim
  and ambiguous-hierarchy bugs.
- **Common fate** — moving together = grouped (motion design).
- **Prägnanz** — complex images are perceived in their simplest form.

## 6. Behavioral & cognitive laws (canonical one-liners: lawsofux.com)

- **Fitts's Law** (1954): time to acquire a target is a function of distance
  and size. → Big, near primary targets; screen edges are infinite targets;
  tiny close buttons are violations; put destructive far from frequent.
- **Hick's Law** (1952): decision time grows with the number and complexity of
  choices. → Trim menus, stage onboarding, smart defaults.
- **Miller's Law** (1956): working memory ≈ 7±2 items. Mentor-grade nuance:
  it's an argument for **chunking**, NOT a literal "max 7 menu items" rule —
  citing it literally is itself a rigor flag.
- **Tesler's Law** (conservation of complexity): some complexity is
  irreducible — the question is who absorbs it, the system or the user. Lens
  for forms (can the system infer this field?), settings sprawl, and
  "simplified" UIs that just relocate complexity onto users.
- **Peak-End Rule** (Kahneman): experiences are judged by their peak and their
  end, not the average. → Find each journey's emotional peak and ending
  (confirmation, empty state, error, offboarding) and invest there.
- **Doherty Threshold**: keep response under ~400ms to sustain flow.
- **Von Restorff**: the one that differs is remembered — why the primary CTA
  is visually distinct (and why two competing "distinct" elements cancel out).
- **Serial position effect**: first and last items remembered best.
- **Goal-gradient / Zeigarnik**: motivation rises near a goal; incomplete
  tasks stick in memory — progress bars, completion meters.
- **Postel's Law**: liberal in what you accept, conservative in what you send
  — forgiving input parsing.

## 7. Cognitive load & progressive disclosure

Sweller's three loads: **intrinsic** (the task's inherent difficulty — can only
be sequenced/chunked, not removed), **extraneous** (effort wasted on
presentation: clutter, inconsistency, gratuitous novelty — the designer's job
is minimizing this), **germane** (productive schema-building — good design
supports it). Every inconsistency and non-standard pattern is a tax paid in
extraneous load.

**Progressive disclosure** (Nielsen): show only what the current step needs;
defer advanced options behind an explicit, well-signified step. The standard
resolution of the simplicity-vs-power tension.

## 8. First-principles thinking in design decisions

The mark of a strong designer: every decision justifies itself from a
principle, a user insight, or evidence — never from "the trend is X" or
"competitor Y does it."

- **Decompose to fundamental truths**: who the user is, what job they're
  doing, the cognitive/physical physics (Fitts, Miller, Gestalt), what the
  business needs. Rebuild from those — don't reason by analogy.
- **Interrogate inherited patterns**: does this element solve our users'
  problem, or was it copied? Is the workflow shaped by user needs or by a
  legacy system's convenience?
- **Principles as tie-breakers** (NN/g on design principles): a good principle
  takes a side and decides trade-offs ("simple over complete"; GOV.UK's "do
  the hard work to make it simple"). "Be simple and delightful" decides
  nothing and is useless.
- **Convention is also a first principle**: users' prior knowledge is a real,
  load-bearing fact (Jakob's Law). The mature synthesis: innovate on the
  differentiating core where you have evidence; follow convention everywhere
  else. Deviation must buy more than the unlearning cost.
- **Reviewer's question set**: "Why is this here?" · "What supports this over
  the alternative?" · "What would you have designed if you'd never seen a
  competitor?" · "Which decisions are load-bearing vs inherited?"
  "That's the standard pattern" is acceptable only when consistency IS the
  justification. "That's what [competitor] does" is never sufficient alone.

## 9. Product thinking

- **Outcome vs output** (Josh Seiden): an output is the thing you make; an
  outcome is "a change in human behavior that drives business results."
  Outputs matter only insofar as they cause outcomes; outcomes ladder to
  impact (revenue, retention). Ask of any design: "what behavior change was
  this supposed to produce, and how would you know?"
- **Jobs-to-be-Done** (Christensen): people hire products to make progress in
  a circumstance; jobs have functional + emotional + social dimensions. The
  milkshake study: the shake was hired to make a boring commute interesting —
  competitors were bagels, not other milkshakes. Job story format: "When
  [situation], I want to [motivation], so I can [outcome]."
- **HEART** (Google — Rodden, Hutchinson & Fu, CHI 2010): Happiness ·
  Engagement · Adoption · Retention · Task success — choose the relevant
  categories, not all five. Operationalized via **Goals → Signals → Metrics**:
  exactly the machinery that turns "make it better" into measurable success
  criteria. A Google-based mentor cites HEART/GSM naturally.
- **North Star framework** (Amplitude): one metric capturing the core value
  users receive (leading, value-reflecting, e.g. "weekly active learners" not
  "revenue"), driven by 3–5 input metrics teams can directly move. Design work
  should trace to an input metric.

**The synthesis — four review gates**: (1) is the problem real and correctly
framed (JTBD, Discover/Define)? (2) is the solution justified from principles
and evidence, not trends (first principles + Norman + the laws)? (3) can the
team tell whether it worked (outcomes, HEART/GSM)? (4) does it pass all three
emotional levels and all three DVF lenses? A design can pass usability review
and still fail as a product.
