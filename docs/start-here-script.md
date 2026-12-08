# Start here: the 8-minute talk script

Open `localhost:5175/#/ds/foundations`. It opens on **Start here**. Dark mode, full screen.
Read the lines in quotes out loud. The lines in [brackets] tell you what to do on screen.
Everything here comes from the Raya PRD (7 Dec 2026). Nothing is made up.

---

## 0. Open (30 s)

[Stay on the top banner.]

"Raya is the AI CRM where agents do the work and people approve it.
It is one system of record for revenue teams. It fills itself from email, calendar, notetakers, LinkedIn and events.
A team of named AI agents drafts the follow-ups, bookings and renewals.
Anything that changes a record or leaves Raya waits for a person, and every value links back to the words it came from."

[Point at the 4 numbers.]

"One approval gate. Eleven agents. Eight product areas. And zero switches that turn approval off. That last one matters most."

---

## 1. The problem (1 min)

[Click "1. The problem".]

"Five things break for sales teams today.
Reps don't type into the CRM, so it's stale the day after a call or an event.
The same fact gets typed in three places, and nobody knows who changed a deal stage.
Deals slip between meetings because follow-ups never get written.
Leaders won't let AI touch the CRM or email a buyer unless they can see what it did and undo it.
And simple pipeline questions take days, because someone has to wait for an analyst."

"So the real problem isn't missing AI. It's trust."

---

## 2. Who it's for (1 min)

[Click "2. Who it is for".]

"We sell to mid-market and enterprise sales teams. We start with SaaS teams that sell at events, and our first buyers are Indian.
Most important: these companies have no AI team of their own. So the safety has to come built in."

"Five people decide whether Raya works in a company.
Sales leaders and founders buy it.
RevOps runs it, and RevOps answers for every write.
Security reviewers have to say yes. This is the person we design to convince.
Reps, SDRs, account managers, CSMs and sales engineers use it every day to approve what agents drafted."

---

## 3. What Raya does (1 min)

[Click "3. What Raya does".]

"One thing to be clear on: Raya is the CRM itself. It doesn't sit on top of Salesforce.
You start with a read-only sync beside your old CRM, and then the team moves over."

"There are eight areas. I'll name the four that matter most.
Records is the CRM: companies, people and deals, with the history and source of every value.
Capture fills it for you: email, calendar, notetakers, LinkedIn, even booth photos.
Selling: rules spot the moment, like a renewal date or a buying signal, and an agent drafts the next step.
Apps: ask for a report or a dashboard in one line, and every number links back to its records."

---

## 4. The agent team (45 s)

[Click "4. The agent team". Let them scan the list.]

"You hire agents the way you hire teammates. Each one has a name, one job and its own chat.
The Chief of Staff is the one place to ask; it routes the work to the others.
The Deal Manager flags deals going quiet. The Renewals Manager starts reaching out 120 days before a renewal.
None of them can change a record without approval."

---

## 5. Trust rules (1 min)

[Click "5. Trust rules".]

"This is what makes AI safe enough to let in.
One: there is one gate, and the database enforces it. Agents have no write permission at all.
Two: every claim has a source. Quotes are checked against stored text, and lines without a source are cut.
Three: rules decide and AI writes, so the same deal always takes the same path.
Four: autonomy is earned. A field can run on its own only after 10 decisions with 90% approved unedited.
Five: first emails, LinkedIn messages, deletes and stage moves are never automatic.
And every change can be undone, with a kill switch for admins."

---

## 6. Design principles (2 min)

[Click "6. Design principles".]

"Our design principles come from Nielsen Norman Group's 10 usability heuristics, which is the standard reference in UX. We added one rule of our own, for AI."

[Scroll slowly. Say one line per card.]

"1. One clear next step. Every screen has one solid green button. NN/g calls this minimalist design: every extra element competes with the important one.
2. Always show what's happening. Agents show their status, their steps and their price before they run. No fake spinners.
3. Speak the seller's language. Deals, next steps, close dates. Money in lakhs and crores.
4. Same thing, same way, everywhere. Every colour and spacing is a token, so all screens behave alike.
5. You stay in control. Every dialog closes, setup can wait, and every change has undo.
6. Stop mistakes before they happen. Risky actions always wait for a person.
7. Trust you can check. This one is ours. If you can't check where an answer came from, you shouldn't have to trust it."

[If someone pushes back, open "Likely cross-questions" under that card and answer from it.]

---

## 7. How we compare (30 s)

[Click "7. How we compare".]

"Rox sits on top of Salesforce and has an Autopilot switch.
Nevara writes into a CRM you keep, and assumes you have an AI team.
Raya is the record itself, built for teams without an AI team, and its approval gate never switches off."

---

## 8. Where it stands (45 s)

[Click "8. Where it stands".]

"To be honest about where we are: this is a working prototype of the whole product on a real design system.
Connections and data are simulated today. Ten of 73 agent job templates run for real.
We don't claim SOC 2 or ISO certification yet.
Next up: learning from edits and rejections, the forecast as a range, and a Raya MCP.
Pricing is credits, with the price shown before every run."

---

## Close (15 s)

[Scroll to the closing card.]

"Raya is the CRM that fills itself, with agents that do the work and people who approve it.
Everything below this point is the design system that keeps that promise the same on every screen."

[Stop. Take questions.]

---

### If you run short on time
Keep 0, 1, 3, 5 and the close. That's about 4 minutes.
