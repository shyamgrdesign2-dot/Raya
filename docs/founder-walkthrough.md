# Founder walkthrough: what Raya is, how it is designed, where it goes

8 Dec 2026. For Shyam to present before the build starts. About 12 minutes, then questions.
Sources: docs/positioning-unique.md, docs/product-principles.md, docs/design-principles-2026-11-10.md,
docs/frontend-foundation/PLAN.md, docs/icp-india-revenue-leaders.md.

---

## 0. Open with one line (say it, then pause)

> "Raya keeps the CRM true after every call, and the person who owns the CRM approves every write."

Everything else in this talk explains that sentence.

---

## 1. My product understanding (3 min)

**The problem, in the CRO's words.**
- "I can't trust my forecast." Only 7% of teams reach 90% forecast accuracy, and stale CRM records are a named cause.
- "My reps don't sell." Reps sell about 40% of their week. The rest is logging, follow-ups and updates.
- "We bought AI and can't prove it paid back." More than 60% of sales teams use GenAI, about 1 in 3 see gains.

**Who buys, who runs it, who can block it.**

| Role | Person | Why they care |
|---|---|---|
| Buyer | CRO or Head of Business, India-built B2B (fintech, SaaS), 30 to 300 in revenue | Forecast trust, rep time, proof of AI ROI |
| Operator | RevOps | Runs Raya day to day |
| Gatekeeper | CRM admin and security | Decides if any AI may write to production |
| Daily users | AEs, SDRs, AMs, CSMs | Approve what Raya drafted |

**The gap we take.** No single feature is unique, and I will not pretend it is. The market has 3 lanes:
Rox helps reps sell. Von explains the number. Nex does the work for founders.
Nobody sells to the person accountable for the CRM's truth, with an agent that writes the record
and lets that person govern every write. That is Raya.

**Why it holds.** The admin goes from blocker to champion (read only by default, approve per field,
undo, 1 pause switch). Every approved write is a line in the audit log: field, old, new, agent, approver.
That is the CRO's ROI number, countable, not a vibe.

---

## 2. Product principles (2 min)

Internal north star: **"Grok for revenue teams"**. How it should feel, never what we say outside.
Outside, the pitch is: **"Hire AI teammates for pipeline, renewals and the CRM."**

1. **Chat first.** Home is 1 question and a composer. Threads are the main surface.
2. **Fast and plain.** Short replies, first person, calm. No exclamation marks.
3. **Little chrome.** 1 primary action per view. Everything else is secondary or in a menu.
4. **Agents as people.** Named, with faces, each with their own chat.
5. **Consent first.** Say what will be read and what will not change, before doing it.

---

## 3. Design principles (2 min)

A screen exists to help a person do 1 thing next. Every screen passes 5 checks:

1. **Can I see what to do?** 1 primary action per view.
2. **Can I do it without fighting the UI?** Same controls everywhere, text never clips.
3. **Can I get out?** Every dialog has an exit, every guided flow can be skipped.
4. **Can I take it back?** Every write has an undo or a confirm.
5. **Can I see who did it?** Raya's own check: every AI change names its author, its source and its approver.

How that shows up in the build (pick 4 to say aloud):
- **Data gets the space.** Chrome is a small fixed budget; content owns the rest.
- **Instant by default.** No fake loaders. The app never pretends to work.
- **Quiet intelligence.** AI work looks like any job: a status, steps, a result. No sparkles everywhere.
- **State in words.** Colour supports a word, never replaces it. Every coloured tag explains itself on hover.
- **Every width is designed.** Desktop, tablet, phone. Nothing floats over the work.

And they are enforced, not hoped for: everything is a token, stylelint rejects raw values,
and the rules live in docs/frontend-foundation/build/USER-RULES.md, updated after every review round.

---

## 4. The brand (1 min)

| Piece | Choice | Why |
|---|---|---|
| Raya, the character | A soft violet squircle with 2 eyes that follow the pointer; idle, thinking, working, sleeping states | Agents as people. Warm, never cute, never a robot |
| Wordmark | Pixel type "RAYA" | Distinct at small size, a nod to software craft |
| Colour | Green = the action you take. Violet = AI and Raya | You always know what is yours and what is Raya's |
| Type | Manrope for UI, Geist Mono for numbers and keys | Calm, legible, numbers line up |
| Icons | Iconsax: linear by default, bulk when selected | 1 family, 1 weight logic |
| Mode | Dark first, light fully supported | Revenue teams live in it all day |

---

## 5. The vision (1 min)

- **Now:** keep the record true. Follow-up logged, next step and close date current, renewal risk on the deal.
- **Next:** close the loop. Each next step carries a date and is marked kept or missed, so the forecast learns.
- **Later:** a team of governed agents across pipeline, renewals and the CRM, priced on approved writes,
  not seats. Any CRM: Salesforce, HubSpot, Zoho, Pipedrive and more.

### Help and self-learning (proposed, not built)

- **Live support chat.** An in-product assistant that answers "how do I" questions and hands off to a person when it cannot help.
- **Video tours on every page.** A short product demo per page, opened from the page header, so people learn by watching instead of reading.
- **Reach a human.** Support already lists an email and a phone line beside the request form.

---

## 6. Demo route (live, in this order)

Keep 1 browser tab, dark mode, desktop size. Practise the clicks twice.

1. **#/ds/foundations** (1 min). "Every screen is built from these parts." Show the 3 token tiers
   (raw, meaning, component) and the do and avoid examples. Message: this is a system, not screens.
2. **#/ds/characters** (30 s). Raya idle, then click Thinking and Working. Move the pointer, the eyes follow.
3. **#/ds** (2 min). Scroll to **Agent blocks**. Open **Email approval**: the drafts, "Why this" with
   confidence, Approve all 3. Message: consent first, and every AI action explains itself.
   Then **Raya work states** and **Status banners**: states in words.
4. **#/home** as a new user (2 min). The greeting, then the setup card: step 1 of 5, real logos,
   what each choice costs, the 3 beats (you connect, Raya checks, you approve). Hide it with the X,
   point at the orange **Setup 0/5** tag: progress never gets lost.
5. **A board, e.g. Deals or Companies** (1 min). Hover a coloured tag or date: it explains itself.
6. Close on the one line from section 0.

To reset to a new user before the demo: profile menu, Prototype only, **Start as new user**.

---

## 7. Questions to expect, and short answers

| Question | Answer |
|---|---|
| "Isn't this just Nex or Rox?" | Same parts, different buyer and job. They sell to reps or founders. We sell to whoever owns the CRM's truth, and every write is approved and audited. |
| "Why would the admin let AI write?" | It starts read only, approval is per field, there is undo and 1 pause switch. The admin keeps control, so the admin says yes. |
| "How do we prove ROI?" | Count approved writes in the audit log, and forecast accuracy before and after. |
| "What is real today?" | Be honest: this is a prototype. CRM connections are simulated, data is mock. The design system, flows and rules are real and ready to build on. |
| "Why dark mode, why a character?" | Teams live in this all day; agents are people we hire, so they get a face. Both are tokens, so both can change cheaply. |
| "What is still open?" | Pricing unit (approved writes vs workspace), landing page test of the pitch, real CRM connectors and the security page. |

---

## 8. Delivery tips

- Lead with the one line, end with it. Say "approve" often; it is the product.
- Name what is not built before he asks. It reads as confidence, not weakness.
- Never say "Grok for revenue teams" as the pitch; call it the internal north star.
- If the demo breaks, stay on #/ds: it shows the system without depending on data.
