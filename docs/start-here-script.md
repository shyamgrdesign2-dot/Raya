# Start here: talk script (about 10 minutes)

## 0. Open (20 s)

"You asked for three things: the principles I picked, how I understand the product, and the vision. I'll keep the product part short, since you know it best, and spend most of the time on the principles and why they fit Raya."

## 1. Product understanding (40 s)

"Here's what I understood about Raya. Take a SaaS company whose sales team spends a lot on events and calls. The moment the show ends, the CRM starts going stale. Notes sit in someone's phone and follow-ups slip. Software could fix that, but no sales leader will let it act unless they can see what it did and undo it. Raya is the CRM itself, built primarily for these sales teams. It fills itself from email, calendar, cards and calls, and eleven agents draft the next steps, but nothing changes or sends until a person approves. Every value has a source, everything can be undone, and agents earn more freedom only as they prove themselves. If any of that is off, tell me now."

## 2. The idea behind the design (40 s)

"You've said Raya could do all of this from a single chat: a Telegram or WhatsApp agent that tells the rep what to do next, sends the reminders, and gets the work done inside one conversation. I agree, and that idea shaped every screen.

Think about WhatsApp. It could do a hundred things, but the screen stays simple: a list of chats and one box to type in. Nobody needs a manual. That simplicity is a decision, not a limit.

So I designed Raya the same way. The rep should feel they're talking to one helpful colleague, not operating a CRM. One box to ask anything, the next step already on the screen, and the agents doing the heavy work behind it. The other screens are there for when you want to look closer, not because you have to."

## 3. Telegram: Raya in your pocket (45 s)

"On the Telegram connection, here's how I understood it. Raya is the CRM, where all the data lives. Telegram is just another door into it, and it works both ways.

From Telegram into Raya: at a trade show, the rep snaps a business card and sends it to the Raya bot, and a proposed lead shows up in Raya with the photo attached. They can ask, 'What's happening with Acme?', and get the answer right there. When an agent wants to move a deal, the rep can tap Approve in Telegram, and the deal moves in Raya, with history and undo, the same as in the app.

From Raya out to Telegram: a brief before the next meeting, a note when a run finishes, and drafts waiting for a yes.

One rule stays: by default, chat can read and suggest. Approving from Telegram works only if an Admin turns it on. Linking takes a code that lasts 10 minutes.

So in one line: Raya is the CRM, and Telegram is the shortcut. Reps ask, capture and approve from their phone, and Raya keeps the record."

## 4. Why I based it on Nielsen Norman Group (30 s)

"To keep this from being my personal taste, I built the principles on Nielsen Norman Group. They're the best-known UX research firm, started by Jakob Nielsen and Don Norman, and their 10 usability heuristics are what most product teams use to judge an interface. I picked the ones that matter most when software works on your behalf, and turned each into a rule the build can check. One idea runs through all of them: a human in the loop. Agents do the work, and a person sees it, approves it and can undo it."

## 5. The design principles (about 4 min)

### Principle 1: One clear next step

Why I use it: a busy rep should never have to think about what to do next. The screen should already tell them.

"This is the WhatsApp idea in practice. Each screen has one green button, and it's the thing most people do next: approve the follow-up, send the draft, move the deal. Everything else stays quiet or sits one click away in a menu. Raya shows you the options instead of making you remember them. NN/g calls this minimal design, and recognition over recall. The trade-off is that power actions are a click further away. For the brand, green always means 'your move', which keeps Raya calm."

### Principle 2: Always show what's happening

Why I use it: when an agent works in the background, people trust it only if they can see what it's doing.

"An agent run can take minutes, not seconds. So Raya shows the steps as they happen and the result at the end, and tells you the cost before it starts. It's like 'typing...' in a chat: a small sign that someone is working on it. The trade-off is more states to design. For the brand, the Raya mascot itself shows status: it blinks when idle and moves when it's working."

### Principle 3: Speak the seller's language

Why I use it: sellers think in deals, follow-ups and meetings, so the product should talk the same way.

"You'll never see 'entity', 'object' or 'sync job' in Raya. It says deal, next step, close date. Money shows in lakhs and crores because our first buyers are in India. The agents write in first person, short and plain, like a colleague leaving you a note. The trade-off is that every screen's words need care. This is Raya's voice."

### Principle 4: Same thing, same way

Why I use it: if the approve button looks the same everywhere, people learn it once and trust it everywhere.

"An approval card on Home looks exactly like one in Deals or the Inbox. There's one ask box on every page. Behind that, every colour, size and gap comes from one shared set, and the build rejects one-off values. The trade-off is that anything new has to be added to the system first. The payoff is that Raya looks like Raya on every screen."

### Principle 5: You stay in control

Why I use it: people will only let software act for them if they can always stop it or take it back.

"Every window closes. Setup can wait. Every change an agent makes can be undone, and if a person edits something, the person's version wins. This is the human in the loop, in the site's own words: agents do the work, you keep the keys. The trade-off is that every action needs an undo path built for it."

### Principle 6: Stop mistakes before they happen

Why I use it: a wrong email to a buyer can't be unsent, so it's better to catch it before it goes out than to apologise after.

"There's one place where agents ask for approval. First emails, LinkedIn messages, deletes and stage moves never happen on their own. A person always says yes first. The trade-off is one extra click, and as agents prove themselves, they need fewer of them. For the brand, safety is part of the look: the same approval card everywhere."

### Principle 7: Trust you can check

Why I use it: when software writes for you, you should be able to see where every fact came from.

"This one is ours, because NN/g covers usability, not agents. Every value and every draft shows its source: the email, the meeting or the card it came from. The history shows who changed what and who approved it. If Raya isn't sure, it says so or holds the draft back. The trade-off is that some drafts come out shorter. For the brand, it's evidence over magic: Raya should feel like a careful colleague, not a trick."

## 6. Raya, the agent mascot (30 s)

"We also created Raya, the agent mascot: a soft violet shape with two eyes. It's the face of Raya and of every agent on the team. Agents are teammates, so they get a face, warm but never cute and never a robot. It also shows status: it blinks when idle, and turns and changes shape while it's thinking or working, like on the loading screen. Violet is Raya and green is you, so you always know who did what."

## 7. Where Raya stands against others (1 min)

"The PRD names Rox, Nevara and Grok Bot. A buyer will also look at AI-first CRMs like Attio, Day.ai and Lightfield, the agent add-ons inside Salesforce and HubSpot, and event tools like Popl, Captello and Cvent.

Here's the honest picture. Event tools capture the lead and hand it off to a CRM, and AI CRMs don't start at the event. Going from a business card to an approved follow-up in one tool looks like open space. Human approval on its own isn't unique, since others have review modes too. What we can own is the strict version: email never sends by itself, and every field has its own source and undo. Where we're weaker: Popl and Captello have deeper event hardware, and Salesforce and HubSpot already hold the customer's data, so replacing the CRM is a big ask."

## 8. Vision (1 min)

"The vision is a sales team where the CRM keeps itself true, agents do the busywork, and people only make the decisions.

Today, Raya does capture, records and approvals, which is what this prototype shows. Next, agents earn their freedom: a field runs on its own only after it's been approved, unedited, enough times. After that, Raya goes wherever the team already works, like Slack, Telegram and iMessage, which brings us back to your chat idea. The screens and the chat are the same Raya, with the same rules. And one thing never changes: the human stays in the loop. There's no switch that removes approval."

## 9. Close (20 s)

"To be clear about what's real: this is a prototype of the whole product on a real design system. The connections are simulated and the data is sample data. Raya is the CRM that fills itself, where agents do the work and a human approves every change. Which part would you like to go deeper on?"
