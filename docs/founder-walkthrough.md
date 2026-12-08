# Founder walkthrough: what Raya is, who it is for, how it is designed

8 Dec 2026. For Shyam to present before the build starts. About 12 minutes, then questions.

Sources, and nothing else:
- the PRD (docs/prd, docs/PRD-raya-v1.md);
- the public site, raya.works;
- this prototype.

Where the site and the PRD differ, this doc says so rather than picking one quietly.

---

## 0. Open with one line (say it, then pause)

> "Raya is the CRM that follows up on every trade show lead. Agents do the work, and a person approves every change and every send."

Everything else in this talk explains that sentence.

---

## 1. What Raya is, in plain words (2 min)

Say it without the word "AI". If someone only hears this paragraph, they should still get it:

> Raya is a sales follow-up tool and a CRM in one. You meet buyers at an event and take a photo of their business card.
> Raya turns the card, your notes and your emails into a customer record. It then writes each follow-up in your voice.
> A person reads it and approves it before anything is sent. Nothing changes and nothing leaves without that approval.

The three things it replaces, from raya.works: **your CRM, your card scanner, and your booth spreadsheet.**

What it does, day to day (from the site and the PRD):
- **Captures.**
  - A card photo plus a short note (typed, or sent on Telegram) becomes a record with a score.
  - Gmail and Calendar are recorded on their own.
  - Existing data imports from HubSpot, Pipedrive, Salesforce or a CSV.
- **Follows up.**
  - Drafts each follow-up in the rep's voice, learned from about 50 sent emails.
  - After 2 unanswered follow-ups, it makes a call task instead of sending a third email.
- **Prepares.** Writes a short brief before each meeting and drafts the next email after it.
- **Watches.** Checks 10 deal signals every 15 minutes and flags what slipped.
- **Asks first.**
  - Each field can be set to Off, Suggest or Auto.
  - Every change shows its source and can be undone.
  - Email always waits for a person.

The idea the site uses, and the one to repeat: **"Agents do the work. You keep the keys."**
In product language, that is **human in the loop**: agents suggest, a person decides, every time.

---

## 2. Who it is for (2 min)

**The company.** Mid-market and enterprise B2B SaaS teams, AI-native companies included, that sell at
trade shows and conferences. The PRD adds that the first buyers are Indian companies with no AI team of their own.

**Who it is not for.** Field sales and high-volume cold outbound. The site says this plainly, and so should we.

**The people inside that company.**

| Role | Who | What they need from Raya |
|---|---|---|
| Buyer | Sales leaders and founders | Event leads followed up while they are still warm, a pipeline they can believe |
| Runs it | RevOps and CRM admins | Clean records, control over what agents may touch, an audit trail |
| Can block it | Security reviewers | Proof that nothing writes or sends without a person |
| Uses it daily | AEs, SDRs, AMs, CSMs | Less typing; they approve drafts instead of writing from scratch |

---

## 3. The problem (2 min)

Use the site's and the PRD's own words. Do not add statistics we cannot source.

- **Event leads go cold.** "Cards sit in a bag until Thursday." By the time someone types them in, the buyer has moved on.
- **The CRM drifts.** Nobody keeps it up to date, so nobody trusts it.
- **Bolted-on bots without controls.** Teams will not let software write to the CRM or email buyers if they cannot see, approve and undo it.
- **Reps lose time to admin.** Logging, follow-ups and updates take time away from selling.

---

## 4. The agent team (1 min)

Agents are named, each with one job, each with its own chat. You hire them like teammates.

- **raya.works shows 4 agents:**
  - Outbound Prospector;
  - Inbound Responder;
  - Forecast Analyst;
  - Renewals Manager (shown as Deal Manager in some screenshots).
- **The PRD and this prototype go further, with 11.** Say that the site shows the first 4 and that the product plans more.

None of them can change a record or send anything without a person's approval.

---

## 5. Design principles: human in the loop, always (2 min)

Six principles come from Nielsen Norman Group's 10 usability heuristics, and the seventh is Raya's own.
One idea runs through all of them: **a human in the loop**. The full version, with NN/g citations and answers to cross-questions,
is in the Start here section of the foundations page.

1. **One clear next step.** Each screen asks for one thing (NN/g #8 Aesthetic and minimalist design, #6 Recognition over recall).
2. **Always show what is happening.** Agents show status, steps and results, in words (#1 Visibility of system status).
3. **Speak the seller's language.** Deals, follow-ups and renewals, not model jargon (#2 Match with the real world).
4. **Same thing, same way.** One design system, one set of controls (#4 Consistency and standards).
5. **You stay in control: human in the loop.** Every dialog closes, setup can wait, and every change has undo. A person's edit always beats an agent's (#3 User control and freedom).
6. **Stop mistakes before they happen: a human approves.** One approval gate. First emails, LinkedIn messages, deletes and stage moves are never automatic (#5 Error prevention).
7. **Trust you can check.** Every value and draft shows where it came from, and the audit shows who changed what and who approved it (Raya's own).

Enforced, not hoped for:
- everything is a token;
- stylelint rejects raw values;
- the rules live in docs/frontend-foundation/build/USER-RULES.md and are updated after every review round.

---

## 6. The brand (1 min)

**We created Raya, the agent mascot**: a soft violet squircle with two eyes, the face of Raya and of every agent on the team.
Agents are teammates, so they get a face. The mascot shows status (idle blinks and follows the pointer; thinking and working
turn and morph through shapes; sleeping means paused). Violet is Raya, green is you. Each agent has its own colour and silhouette.

| Piece | Choice | Why |
|---|---|---|
| Raya, the character | A soft violet squircle with 2 eyes that follow the pointer; idle, thinking, working, sleeping states | Agents feel like teammates. Warm, not cute, never a robot |
| Wordmark | Pixel type "RAYA" | Distinct at small size |
| Colour | Green = the action you take. Violet = Raya and its agents | You always know what is yours and what Raya did |
| Type | Manrope for UI, Geist Mono for numbers and keys | Calm, legible, numbers line up |
| Icons | Iconsax: linear by default, bulk when selected | 1 family, 1 rule |
| Mode | Dark first, light fully supported | Sales teams live in it all day |

---

## 7. Where it stands (1 min). Say this before anyone asks

- **Built today:** a working prototype of the whole product on one design system:
  - sign-in and first-run setup;
  - Home and Ask Raya;
  - the deal and company boards;
  - the inbox with approvals;
  - agents and their chats;
  - settings.
- **Simulated:** CRM, email and calendar connections. The data is sample data.
- **Honest gaps:**
  - only some agent templates are real;
  - no SOC 2, ISO or GDPR certification yet;
  - no customer logos on the site yet.
- **Pricing:** the site offers a 14-day trial with no card. The PRD prices agent runs in credits, with caps.

---

## 8. Demo route (live, in this order)

Keep 1 browser tab, dark mode, desktop size. Practise the clicks twice.

1. **Foundations, Start here** (3 min). Walk the 7 chapters: product understanding in one minute, why NN/g, the 7 principles, Raya the mascot, competitors, vision, where it stands.
   The read-aloud script is in docs/start-here-script.md.
2. **#/signin** (30 s). One card, the Raya character, Start free or Sign in. Use **New user** under the card.
3. **Welcome dialog** (1 min).
   - The steps to bring deals in.
   - The trust strip: Read only, You approve, Undo anything, Fully logged.
   - Click **Do this later**. The setup strip stays on Home, so progress is never lost.
4. **Home** (1 min).
   - The empty state shows four suggestion cards under the ask box.
   - Sign in as **Repeat user** to show the full day: suggestions turn into chips, and Your day lists what waits for approval.
5. **Inbox, an approval card** (1 min). What will change, where it came from, and the approve button. This is the human in the loop.
6. Close on the one line from section 0.

To reset to a new user: profile menu, Prototype only, **Start as new user**.

---

## 9. Questions to expect, and short answers

| Question | Answer |
|---|---|
| "What is Raya, in one line?" | A CRM that turns event leads and emails into records and drafts every follow-up, with a person approving each one before it goes. |
| "Isn't this just another sales bot?" | Bots are bolted on and act on their own. Raya is the CRM itself, and a human is always in the loop: nothing writes or sends without approval. |
| "Who should not buy it?" | Field sales and high-volume cold outbound. It is built for teams that sell at events. |
| "Why would the admin let it write?" | It starts read only. Each field is set to Off, Suggest or Auto, every change has undo, and the audit shows who approved what. |
| "Why do you say 4 agents on the site and 11 here?" | The site shows the first 4. The PRD plans the rest; the prototype shows the full team. |
| "What is real today?" | A prototype. Connections are simulated and the data is sample data. The design system, flows and rules are real and ready to build on. |
| "Is approving everything slow?" | Approvals are batched, low-risk fields can earn Auto, and only risky actions always wait: first emails, LinkedIn, deletes and stage moves. |

---

## 10. Delivery tips

- Lead with the one line, end with it. Say "approve" and "human in the loop" often; it is the product.
- Explain Raya without the word "AI" first. Add it only if asked how the drafts are written.
- Name what is not built before anyone asks. It reads as confidence.
- If the demo breaks, stay on the foundations page: it shows the system without depending on data.
