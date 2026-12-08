# Start here: the talk script (about 10 minutes)

He asked to hear three things: **the design principles you picked, your product understanding, and the vision.**
This script covers exactly those, in that spirit. Product understanding is kept to one minute, because it is his product.

Open `localhost:5175/#/ds/foundations`. It opens on **Start here**. Dark mode, full screen.
Read the lines in quotes out loud. The lines in [brackets] tell you what to do on screen.
Sources: the Raya PRD (7 Dec 2026), raya.works, the prototype, and vendor websites for competitors (checked 8 Dec 2026).

---

## 0. Open (20 s)

[Stay on the top banner.]

"You asked for three things: the principles I picked, my product understanding, and the vision. I'll keep the product part to a minute, since you know it best. Most of the time goes to the principles: why I chose them and how they shape Raya. Then where Raya stands against others, and where it goes."

---

## 1. Product understanding, in one minute (1 min)

[Scroll to chapter 1. Point at each row; do not open them unless he asks.]

"From the PRDs, this is what I took, in five lines. It is the base for every design decision after this.

- **The problem:** the CRM goes stale after every show and call, follow-ups slip, and leaders won't let software act unless they can see and undo it.
- **Who it's for:** mid-market and enterprise SaaS sales teams that sell at events. Sales leaders buy, RevOps runs it, security has to say yes, reps use it daily.
- **What Raya does:** it is the CRM itself. It fills itself from email, calendar, cards and calls, and drafts the next step for a person to approve.
- **The agent team:** eleven named agents, one job each. None can change a record or send without approval.
- **The trust rules:** one approval gate, a source for every value, undo for everything, autonomy earned field by field.

If one line is wrong, tell me now, because everything after this stands on it."

[Pause. This invites correction early and shows you listened.]

---

## 2. Why Nielsen Norman Group (1 min)

[Scroll to chapter 2.]

"Before the principles: whose research they stand on. Nielsen Norman Group is a UX research firm started in 1998 by Jakob Nielsen and Don Norman. Norman wrote *The Design of Everyday Things*. Nielsen wrote the 10 usability heuristics, which are among the most used rules for judging any interface.

I used them for three reasons:
- design decisions point to research, not my taste;
- product, design and engineering get one vocabulary for reviews;
- you can check every claim yourself on nngroup.com.

The heuristics are broad on purpose. So I picked the 7 that matter most when software acts for you, and turned each into a rule the build can check. Shortcuts, error recovery and help are covered too, as build rules. They're just not what makes Raya different."

[Point at the list: the green rows are used, the grey rows are build rules.]

---

## 3. The design principles (about 4 min, roughly 30 s each)

[Scroll to chapter 3.]

[Each principle starts with a one-line "why we used it" (quoted block). Say that line first, then the rest.]

"One idea runs through all seven: **a human in the loop.** Agents do the work; a person sees it, approves it and can undo it. For each principle I'll say what it is, how Raya uses it, what it costs, and how it shapes the brand."

**01 One clear next step** (NN/g #8, #6)
> **Why we used #8 Aesthetic and minimalist design and #6 Recognition rather than recall:** a busy sales rep should see the next step, not search or remember it.

"Every extra element competes with the important one. So each screen has one solid green button: the step most people take next. The cost is that power actions sit one click away, in menus and ⌘K. For the brand, green always means 'your move', which keeps Raya calm and premium."

**02 Always show what is happening** (NN/g #1, and NN/g response times)
> **Why we used #1 Visibility of system status:** agents work in the background for minutes, so people must always see what they are doing, or they will not trust them.

"People should always know what the system is doing. Agent runs take minutes, not seconds, so we show the steps and the result, and the price before the run starts. The cost is more states to design. For the brand, the Raya character is status you can see: idle, thinking, working."

**03 Speak the seller's language** (NN/g #2)
> **Why we used #2 Match between system and the real world:** sellers think in deals, follow-ups and lakhs, so the product should speak that, not database words.

"Use the user's words. Deals, next step, close date, never 'entity' or 'sync job'. Rupees in lakhs and crores, because the first buyers are Indian. The cost is copy that has to be written and reviewed screen by screen. This is Raya's voice: short, first person, plain."

**04 Same thing, same way** (NN/g #4)
> **Why we used #4 Consistency and standards:** one approval or one button looks the same everywhere, so people learn it once and trust it everywhere.

"Every colour, size and gap is a named token, and the build rejects one-off values. One prompt box on every page. The cost is that a one-off needs a new token first. For the brand, Raya looks like Raya on every screen."

**05 You stay in control: human in the loop** (NN/g #3)
> **Why we used #3 User control and freedom:** when software acts for you, you need an exit and an undo, or you will never let it act.

"Every dialog closes. Setup can wait. Every change has undo, and a person's edit always beats an agent's. The cost is that every write needs an undo path. This is the brand promise, in the site's own words: 'Agents do the work. You keep the keys.'"

**06 Stop mistakes before they happen: a human approves** (NN/g #5)
> **Why we used #5 Error prevention:** a wrong email to a buyer cannot be unsent, so we stop the mistake before it happens instead of apologising after.

"Preventing a mistake beats a good error message. So there is one approval gate. First emails, LinkedIn messages, deletes and stage moves are never automatic. The cost is an extra step, which earned autonomy keeps small. For the brand, safety is part of the look: the same approval card everywhere, and the trust strip at first run."

**07 Trust you can check** (Raya's own)
> **Why we added our own:** NN/g covers usability, not agents; when software writes for you, you need to see where every claim came from.

"NN/g covers usability in general. For agents I added one rule: if you cannot check it, you should not have to trust it. Every value and draft shows its source, and the audit shows who changed what and who approved it. The cost is that some drafts are shorter or held back. For the brand, it's evidence over magic: no sparkles, a careful colleague."

[If he asks a cross-question, open "Likely cross-questions" under that principle. The answers are there.]

---

## 4. Raya, the agent mascot (40 s)

[Scroll to chapter 4. Point at the character.]

"We created Raya, the agent mascot: a soft violet squircle with two eyes. It is the face of Raya and of every agent on the team.

- **Why a mascot:** agents are teammates, so they get a face. Warm, never cute, never a robot.
- **What it tells you:** it is status you can see. Idle, it blinks and its eyes follow you. Thinking and working, it turns and morphs through shapes. You saw that on the loading screen.
- **Colour logic:** violet is Raya, green is you, so you always know who acted.
- **One family:** each agent has its own colour and silhouette, so every draft shows who made it."

---

## 5. Competitive landscape (1.5 min)

[Scroll to chapter 5.]

"The PRD names three: Rox, Nevara and Grok Bot. A buyer will also look at three more groups:
- AI-native CRMs: Attio, Day.ai, Lightfield;
- the agent layers on Salesforce and HubSpot;
- event-capture tools: Popl, Captello, Cvent.

Here is the honest picture:
- **The white space:** event tools capture the lead and hand it to a CRM, and AI CRMs don't start at the event. Going from the business card to an approved follow-up in one tool looks open.
- **Not unique on its own:** human in the loop. Day.ai, Lightfield, HubSpot and Salesforce all have review modes. What we can own is the strict version. Email never sends on its own, and every field has its own setting, source and undo.
- **Where we're weaker:** Popl and Captello have deeper event hardware. Salesforce and HubSpot already hold the record, so 'replace the CRM' is a big ask. Day.ai's named agents overlap with ours."

---

## 6. Vision (1 min)

[Scroll to chapter 6. Read the big line first.]

"A sales team where the CRM keeps itself true, agents do the busywork, and people only decide.

- **Now:** capture, records and approvals, which is what the prototype shows.
- **Next:** autonomy that's earned. A field runs on its own only after 10 decisions with 90% approved unedited. Plus the forecast as a range, and commitment chasing.
- **Later:** Raya wherever the team works. Slack, Telegram, iMessage, apps from one request, and a Raya MCP.
- **Always:** the human stays in the loop. There is no switch that removes approval."

---

## 7. Where it stands, and close (30 s)

[Scroll to chapter 7, then to the closing card.]

"To be clear about what's real:
- this is a prototype of the whole product on a real design system;
- connections are simulated and the data is sample data;
- only some agent templates run for real;
- we claim no certifications we don't have.

Raya is the CRM that fills itself. Agents do the work, and a human stays in the loop on every change. Everything below this is the design system that makes that look and behave the same on every screen."

[Stop. Ask: "Which of these do you want to go deeper on?"]

---

## The 4-minute cut

If time is short, keep these:

| Section | Time |
|---|---|
| 0. Open | 20 s |
| 1. Product understanding | 40 s |
| 2. Why NN/g | 30 s (who they are and why, one breath) |
| 3. Principles | 1.5 min: 05 and 06 in full, the others one line each |
| 4. Mascot | 15 s: "violet is Raya, green is you" |
| 5. Competitors | 30 s: white space and "not unique on its own" |
| 6. Vision | 20 s: the big line and "Always" |
