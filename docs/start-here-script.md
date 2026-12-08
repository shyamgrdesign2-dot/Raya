# Start here: talk script (about 10 minutes)

## 0. Open (20 s)

"You asked for three things: the principles I picked, my product understanding, and the vision. I'll keep the product part to a minute, since you know it best. Most of the time goes to the principles: why I chose them and how they shape Raya. Then where Raya stands against others, and where it goes."

## 1. Product understanding, in one minute (1 min)

"Here's how I understood Raya from the PRDs. Sales teams spend a lot on events and calls, but the moment the show ends, the CRM starts going stale. Notes sit in someone's phone, follow-ups slip, and the pipeline stops being true. The obvious answer is to let software do that work, but sales leaders won't allow it unless they can see what it did and take it back. That's the gap Raya fills. It's built for mid-market and enterprise SaaS teams that sell at events, where the sales leader buys it, RevOps runs it, security has to sign off, and reps live in it every day. Raya isn't a tool on top of the CRM. It is the CRM, and it fills itself from email, calendar, business cards and calls, then drafts the next step for a person to approve. That work is done by a team of eleven named agents, each with one job, and none of them can change a record or send anything without a human saying yes. So the trust rules are simple: one place to approve, a source behind every value, undo for everything, and agents earn more freedom field by field, only as they prove themselves. If any part of that is off, tell me now, because every design decision after this stands on it."

## 2. Why Nielsen Norman Group (1 min)

"Before the principles: whose research they stand on. Nielsen Norman Group is a UX research firm started in 1998 by Jakob Nielsen and Don Norman. Norman wrote *The Design of Everyday Things*. Nielsen wrote the 10 usability heuristics, which are among the most used rules for judging any interface.

I used them for three reasons:
- design decisions point to research, not my taste;
- product, design and engineering get one vocabulary for reviews;
- you can check every claim yourself on nngroup.com.

The heuristics are broad on purpose. So I picked the 7 that matter most when software acts for you, and turned each into a rule the build can check. Shortcuts, error recovery and help are covered too, as build rules. They're just not what makes Raya different."

## 3. The design principles (about 4 min)

"One idea runs through all seven: **a human in the loop.** Agents do the work; a person sees it, approves it and can undo it. For each principle I'll say why we used it, how Raya uses it, what it costs, and how it shapes the brand."

**01 One clear next step** (NN/g #8 Aesthetic and minimalist design, #6 Recognition rather than recall)

"Why we used it: a busy sales rep should see the next step, not search for it or remember it.
Every extra element competes with the important one. So each screen has one solid green button: the step most people take next. The cost is that power actions sit one click away, in menus and ⌘K. For the brand, green always means 'your move', which keeps Raya calm and premium."

**02 Always show what is happening** (NN/g #1 Visibility of system status)

"Why we used it: agents work in the background for minutes, so people must always see what they are doing, or they will not trust them.
Agent runs take minutes, not seconds, so we show the steps and the result, and the price before the run starts. The cost is more states to design. For the brand, the Raya character is status you can see: idle, thinking, working."

**03 Speak the seller's language** (NN/g #2 Match between system and the real world)

"Why we used it: sellers think in deals, follow-ups and lakhs, so the product should speak that, not database words.
Deals, next step, close date, never 'entity' or 'sync job'. Rupees in lakhs and crores, because the first buyers are Indian. The cost is copy that has to be written and reviewed screen by screen. This is Raya's voice: short, first person, plain."

**04 Same thing, same way** (NN/g #4 Consistency and standards)

"Why we used it: one approval or one button looks the same everywhere, so people learn it once and trust it everywhere.
Every colour, size and gap is a named token, and the build rejects one-off values. One prompt box on every page. The cost is that a one-off needs a new token first. For the brand, Raya looks like Raya on every screen."

**05 You stay in control: human in the loop** (NN/g #3 User control and freedom)

"Why we used it: when software acts for you, you need an exit and an undo, or you will never let it act.
Every dialog closes. Setup can wait. Every change has undo, and a person's edit always beats an agent's. The cost is that every write needs an undo path. This is the brand promise, in the site's own words: 'Agents do the work. You keep the keys.'"

**06 Stop mistakes before they happen: a human approves** (NN/g #5 Error prevention)

"Why we used it: a wrong email to a buyer cannot be unsent, so we stop the mistake before it happens instead of apologising after.
There is one approval gate. First emails, LinkedIn messages, deletes and stage moves are never automatic. The cost is an extra step, which earned autonomy keeps small. For the brand, safety is part of the look: the same approval card everywhere, and the trust strip at first run."

**07 Trust you can check** (Raya's own)

"Why we added it: NN/g covers usability, not agents. When software writes for you, you need to see where every claim came from.
If you cannot check it, you should not have to trust it. Every value and draft shows its source, and the audit shows who changed what and who approved it. The cost is that some drafts are shorter or held back. For the brand, it's evidence over magic: no sparkles, a careful colleague."

## 4. Raya, the agent mascot (40 s)

"We created Raya, the agent mascot: a soft violet squircle with two eyes. It is the face of Raya and of every agent on the team.

- **Why a mascot:** agents are teammates, so they get a face. Warm, never cute, never a robot.
- **What it tells you:** it is status you can see. Idle, it blinks and its eyes follow you. Thinking and working, it turns and morphs through shapes, as on the loading screen.
- **Colour logic:** violet is Raya, green is you, so you always know who acted.
- **One family:** each agent has its own colour and silhouette, so every draft shows who made it."

## 5. Competitive landscape (1.5 min)

"The PRD names three: Rox, Nevara and Grok Bot. A buyer will also look at three more groups:
- AI-native CRMs: Attio, Day.ai, Lightfield;
- the agent layers on Salesforce and HubSpot;
- event-capture tools: Popl, Captello, Cvent.

The honest picture:
- **The white space:** event tools capture the lead and hand it to a CRM, and AI CRMs don't start at the event. Going from the business card to an approved follow-up in one tool looks open.
- **Not unique on its own:** human in the loop. Day.ai, Lightfield, HubSpot and Salesforce all have review modes. What we can own is the strict version: email never sends on its own, and every field has its own setting, source and undo.
- **Where we're weaker:** Popl and Captello have deeper event hardware. Salesforce and HubSpot already hold the record, so 'replace the CRM' is a big ask. Day.ai's named agents overlap with ours."

## 6. Vision (1 min)

"A sales team where the CRM keeps itself true, agents do the busywork, and people only decide.

- **Now:** capture, records and approvals, which is what the prototype shows.
- **Next:** autonomy that's earned. A field runs on its own only after 10 decisions with 90% approved unedited. Plus the forecast as a range, and commitment chasing.
- **Later:** Raya wherever the team works: Slack, Telegram, iMessage, apps from one request, and a Raya MCP.
- **Always:** the human stays in the loop. There is no switch that removes approval."

## 7. Where it stands, and close (30 s)

"To be clear about what's real:
- this is a prototype of the whole product on a real design system;
- connections are simulated and the data is sample data;
- only some agent templates run for real;
- we claim no certifications we don't have.

Raya is the CRM that fills itself. Agents do the work, and a human stays in the loop on every change. Everything below this is the design system that makes that look and behave the same on every screen.

Which of these do you want to go deeper on?"
