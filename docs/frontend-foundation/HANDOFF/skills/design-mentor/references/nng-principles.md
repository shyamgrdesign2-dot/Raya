# NN/g Corpus — The Reviewer's Evidence Base

What to cite, when, and how — drawn from Nielsen Norman Group publications.
Use this to anchor critiques of UX decisions, research rigor, and usability
claims inside a case study. Cite principles by name; it teaches the mentee the
vocabulary panels expect.

## Contents
1. The 10 Usability Heuristics (with violation examples)
2. Severity ratings (the 0–4 scale)
3. Heuristic evaluation — how it's properly done (to audit claimed evaluations)
4. NN/g portfolio & case-study guidance
5. Research methodology — the landscape, sample sizes, rigor errors
6. Load-bearing NN/g frameworks (usability components, Jakob's Law, information
   scent, F-pattern, aesthetic-usability effect, UX vs UI vs usability)
7. Quick-reference: what to cite when

---

## 1. Jakob Nielsen's 10 Usability Heuristics

Source: nngroup.com/articles/ten-usability-heuristics/ (1994, updated 2020).
These are heuristics — broad rules of thumb, not a checklist.

| # | Name | Definition | Typical violations |
|---|------|------------|--------------------|
| 1 | **Visibility of system status** | Keep users informed about what is going on, through appropriate feedback within reasonable time. | Button with no loading state so users tap twice; upload with no progress; no confirmation after submit. |
| 2 | **Match between system and the real world** | Speak the users' language; follow real-world conventions; natural, logical order. | "SKU_VALIDATION_FAILED" shown to shoppers; internal org jargon as nav labels. |
| 3 | **User control and freedom** | Users perform actions by mistake; give a clearly marked emergency exit, undo and redo. | No cancel in a wizard; delete with no undo; modal with no close affordance. |
| 4 | **Consistency and standards** | Users shouldn't wonder whether different words/situations/actions mean the same thing. Follow platform and industry conventions. (Jakob's Law underwrites this.) | "Save" here, "Apply" there; cart icon in a strange place; screens that disagree with each other. |
| 5 | **Error prevention** | Best designs prevent problems before they occur. Distinguish **slips** (attention failures) from **mistakes** (mental-model mismatches). | Free-text date field; unguarded destructive bulk actions; Delete adjacent to Save. |
| 6 | **Recognition rather than recall** | Minimize memory load; make elements, actions, options visible or easily retrievable. | Remembering a code across screens; icon-only toolbar with unguessable icons. |
| 7 | **Flexibility and efficiency of use** | Shortcuts (hidden from novices) speed up experts; allow personalization. | No keyboard shortcuts/bulk actions in a daily tool; every user forced through the novice flow. |
| 8 | **Aesthetic and minimalist design** | No irrelevant or rarely needed information; every extra unit competes with the relevant ones. (About signal-to-noise, not flat design.) | Dashboards cramming every metric; banners competing with the primary task. |
| 9 | **Help users recognize, diagnose, and recover from errors** | Plain-language messages that state the problem precisely and suggest a solution. | "Error 402x-b"; "Invalid input" with no field or reason; errors that wipe entered data. |
| 10 | **Help and documentation** | Best if the system needs no explanation; otherwise help must be searchable, contextual, task-focused, concrete. | Help only as a monolithic PDF; no contextual tooltip at the point of confusion; feature lists instead of task steps. |

## 2. Severity ratings (0–4)

Source: nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/

- 0 = not a problem · 1 = cosmetic · 2 = minor (low priority) · 3 = major
  (high priority) · 4 = usability catastrophe — imperative to fix before release.
- Severity = **frequency × impact × persistence** (plus market impact).
- Ratings from a single evaluator are unreliable; NN/g uses the mean of ~3.
- Reviewer use: when a case study lists usability findings with no
  prioritization, this is the missing framework. The skill's own
  🔴/🟠/🟡/⚪ scale maps to 4/3/2/1.

## 3. Heuristic evaluation, properly done

Source: nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/

- **3–5 evaluators, working independently** — findings consolidated only after
  each finishes. One expert misses problems.
- Two passes: familiarize, then log violations against named heuristics.
- Narrow scope, 1–2 hours per evaluator, affinity-map, prioritize by severity.
- NN/g's own caveat: "Heuristic evaluations cannot replace user research."
- Audit use: when a study says "I did a heuristic evaluation," probe — how many
  evaluators, independent or not, were findings severity-rated, and did it
  substitute for testing (a rigor flag)?

## 4. NN/g portfolio & case-study guidance

Sources: nngroup.com/articles/ux-design-portfolios/ ·
/articles/ux-researcher-portfolio/ · /videos/ux-portfolios-hiring/

- **3–5 detailed case studies**, curated for the target role — never a dump of
  everything. Consistent template across studies.
- A case study must contain: **the problem** (specific challenge/hypothesis) ·
  **your role** (and collaborators — solo-hero narratives read as suspicious) ·
  **process** including research methods used and what was learned, iterations,
  rejected directions · **results and impact** with metrics where possible
  (reduced support calls, decreased bounce, increased conversion) and user
  quotes · **challenges and constraints** (paths not pursued and why —
  acknowledged limits read as resourcefulness, not weakness) · **learnings**.
- Hiring is a **business decision** — reviewers need confidence your value
  offsets the cost of hiring you. Lead with impact.
- Managers explicitly want the "messy process," not just polished screens, and
  are as interested in **what is NOT in the design and why** as in what shipped.
- NDA paralysis is a solvable problem: show process artifacts, blur identifying
  details, or recreate generically — never just "sorry, NDA."

## 5. Research methodology

### The landscape (nngroup.com/articles/which-ux-research-methods/)
Three dimensions classify every method:
- **Attitudinal vs behavioral** — what people **say** vs what people **do**.
  Say and do diverge significantly; weight behavior. Surveys, focus groups,
  interviews, card sorting = attitudinal. A/B tests, analytics, eyetracking =
  behavioral. Usability testing and field studies sit in the middle.
- **Qualitative vs quantitative** — qual answers *why* and *how to fix*;
  quant answers *how many / how much*. Percentages from a qual n is a category
  error.
- **Context of use** — natural / scripted / not-using-the-product / hybrid.
- **Phase fit**: discovery → field studies, diary studies, interviews.
  Design → qualitative usability testing. Post-launch → benchmarks, surveys,
  A/B, analytics. Red flag: one favorite method applied to every question.

### Sample sizes (nngroup.com/articles/why-you-only-need-to-test-with-5-users/)
- Qualitative usability testing: **5 users find ~85%** of problems
  (N(1−(1−L)^n), L≈31%). Better: 3 iterative rounds of 5 than one of 15.
- Quantitative studies: **~20 users**. Card sorting: **~15**. Eyetracking
  heatmaps: **~39**. Multiple distinct user groups: 3–4 per group.
- The classic misuse to catch: "85% of users preferred X (n=5)" — the 5-user
  rule justifies qualitative insight-finding ONLY, never quantitative claims.

### Rigor errors to flag in case studies
- **Leading questions** and priming ("Would you use this feature?" — say-data
  answering a do-question).
- **Task wording that contains the interface's words** — that tests word-
  matching, not navigation.
- Facilitation bias: nodding, rescuing users, insufficient probing.
- Focus groups cited as usability evidence; testing once instead of
  iteratively; findings with no severity triage.

## 6. Load-bearing NN/g frameworks

- **Usability = 5 components** (nngroup.com/articles/usability-101…):
  learnability, efficiency, memorability, errors, satisfaction — plus
  **utility** (does it do what users need?). Useful = usability + utility.
  Easy-but-useless fails the same as useful-but-hard.
- **UX ⊃ usability ⊃ UI** (Norman & Nielsen definition): UX is "all aspects of
  the end-user's interaction with the company, its services, and its products."
  A perfect UI on a product that lacks what users want is still bad UX. Catch
  case studies that conflate the three.
- **Jakob's Law**: users spend 95–99% of their time on OTHER sites/products, so
  they expect yours to work like the ones they know. Deviation from convention
  is a cost that must buy something.
- **Information scent** (information foraging): users weigh likely value
  against time cost from link labels, summaries, context. Jargon labels and
  thin pages kill scent → pogo-sticking, abandonment.
- **F-shaped scanning**: the default eye pattern over unformatted text — a
  symptom of bad formatting, not a target. Counters: front-load key points,
  meaningful first-2-words of headings/links, subheads, bullets. (Applies to
  the case study document itself — reviewers scan it in an F too.)
- **Aesthetic-usability effect**: attractive UIs are perceived as more usable
  and forgiven minor flaws — so (a) pretty screenshots are not evidence of
  usability, (b) participants' praise of visuals can mask failed tasks, and
  (c) polish genuinely buys tolerance, so it isn't worthless either.
- **UX maturity model** (6 levels: absent → limited → emergent → structured →
  integrated → user-driven): useful when a mentee blames their org — helps
  frame "what could you realistically have done at this maturity level," which
  is itself great case-study material.

## 7. Quick-reference: what to cite when

| Observation in the study | Cite |
|---|---|
| No loading/progress/confirmation states | Heuristic 1 |
| Jargon in UI or in the case study itself | Heuristic 2 + information scent |
| No undo / trapped flows | Heuristic 3 |
| Convention broken without reason | Heuristic 4 + Jakob's Law |
| Destructive action unguarded | Heuristic 5 (slips vs mistakes) |
| User must remember things across screens | Heuristic 6 |
| No accelerators in an expert tool | Heuristic 7 |
| Cluttered screens or cluttered case study | Heuristic 8 (+ F-pattern) |
| Cryptic error handling | Heuristic 9 |
| "It looks polished so it's usable" | Aesthetic-usability effect |
| "Users said they liked it / would use it" | Say/do gap, attitudinal vs behavioral |
| Percentages from tiny samples | 5-user rule scope; quant needs ~20 |
| Unprioritized findings list | 0–4 severity ratings |
| Missing problem/role/process/impact/learnings | NN/g case-study anatomy (§4) |
