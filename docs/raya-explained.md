# Raya, explained simply

Everything here comes from the PRDs in `docs/prd` and from what the prototype has today.

## The whole product in one story

Priya is a sales rep at a SaaS company. She meets 40 people at a trade show, has 6 calls a day, and gets 80 emails. Normally she would type all of that into Salesforce at night, and most of it never gets typed.

With Raya, she doesn't type anything. Raya reads her email, calendar, call notes and the business card photos she takes. It builds the CRM by itself: the companies, people and deals. Then a team of AI agents notices what needs doing ("this deal has gone quiet for 14 days", "this lead came from the booth, send a follow-up") and drafts the work. Priya only reviews and says yes or no. Nothing is sent and no record changes until a person approves it.

So Raya is three things at once:
1. **The CRM** (the records).
2. **A team of agents** that do the busy work.
3. **One approval gate** where a human says yes.

## Each section

### Home
Your day in one place. It shows what the agents did for you, what's waiting for your approval, your next meeting and your top tasks. When you're new and there's no data yet, it shows starter cards to get you going.

### Ask Raya (the purple button and the box on every page)
A chat box that works everywhere. You type "which deals slipped last week?" or "draft a follow-up to Acme" and Raya answers or does it. Behind it is the Chief of Staff agent, which hands your request to the right agent.

### Inbox
Everything that is waiting for a human. Agents put their drafts here: emails, record changes, stage moves. You approve, edit or reject. This is the "human in the loop" in practice. The number on the bell is how many items are waiting.

### Records: Deals, Companies, People, Leads, Events
The CRM itself. Raya fills it automatically.
- **Deals:** the opportunities you're trying to win, on a board by stage (like a Kanban) or in a table.
- **Companies:** the businesses you sell to, with an ICP fit score (how well they match your ideal customer). The "Lookalike" tag means the company looks like the ones you already won.
- **People:** the contacts at those companies.
- **Leads:** new people who aren't qualified yet, for example from a form or a booth.
- **Events:** trade shows and webinars. Who registered, who came, who you met, and how much pipeline the event made.

Each record shows where every value came from (an email, a meeting, a card), and every change can be undone.

### Agents
The AI team. There are 11 named agents, each with one job: Deal Manager keeps deals moving, Inbound Responder answers new leads fast, Forecast Analyst predicts the quarter, and so on. You "hire" an agent and give it jobs, like "review every open deal each Monday". Each agent has a face (the mascot) that shows whether it's idle, working or needs you.

### Automations
Your own rules, in the form "when this happens, do these steps". For example: "When a meeting ends, draft the recap and a follow-up email."
- **Trigger:** what starts it (a schedule, a meeting ending, a record changing, a signal).
- **Steps:** what it does. You can describe it in words and Raya writes the steps, or you build them yourself.
- **Test:** a dry run on a real record that shows each step and the cost. Nothing is sent.
- **Publish:** it goes live. Whatever it drafts still waits in the Inbox for approval.

Agents vs Automations: an agent is a teammate with judgement and a set of jobs. An automation is a fixed recipe you write. The tabs are:
- **Templates:** ready-made automations.
- **Signals:** outside events that can start one, like a company raising funding or visiting your pricing page.

### Knowledge
The files the agents may use when they answer or write: pitch decks, pricing, case studies, security documents. If it isn't in Knowledge, the agent shouldn't claim it.

### Artifacts
The things Raya makes for you: reports, dashboards, decks and briefs, built from one request ("make me a Q4 pipeline report").

### Connectors (called Plugins in the PRD)
Where you connect your tools once: Gmail or Outlook, calendar, Salesforce or HubSpot, LinkedIn, Slack, the website form. This is how Raya gets the data to fill the CRM.

### Threads
Your past conversations with Raya and the team, including "loops": a question Raya repeats on a schedule, like "every Monday, tell me which deals slipped".

### Settings
Members and roles, credit limits, notifications, and the trust controls. That includes the kill switch that pauses all AI work at once.

### Credits
Every agent run costs credits, like a prepaid balance. Raya always shows the price before a run starts, and there are monthly caps so the bill never surprises anyone.

## The Telegram idea, explained

### What the founder means
Reps live in their phones, not in the CRM. So instead of making them open Raya, Raya comes to them in a chat app they already use. Telegram is one of three, along with Slack and iMessage. It's the same Raya with the same agents and memory, just in a chat.

### What a rep can do from Telegram (from the PRD)
1. **Ask anything:** "What's happening with Acme?" Raya answers in the chat.
2. **Get nudges:** "Your 3pm with Limon is in 30 minutes. Here's the brief."
3. **Capture at a booth:** take a photo of a business card and send it to Raya. It becomes a proposed lead, with unsure fields flagged and nothing guessed. You confirm with one tap.
4. **Approve, carefully:** chat apps can read and suggest, but normally can't approve or send. Telegram is the one exception: it can approve when an Admin turns that on. The PRD isn't settled on how far this goes (record suggestions only, or emails too).

### How you link it
In Raya, you get a 1-time code that lasts 10 minutes. You send it to the Raya bot in Telegram, and your account is linked. Each person has one link.

### Why this fits the design
This is the WhatsApp point: the chat is the simplest possible screen. The Raya app is where you look closer. Telegram is where you just answer "yes", "no" or "what's next".

### How we could build it in the prototype
The prototype already has the plumbing: linking Slack or Telegram at sign-in, a "say hi" first message, quiet hours, and a "Where Raya talks to you" row under Connectors. What's missing is a visible Telegram experience. To show it, I'd build:

1. **A phone-frame Telegram preview:** a mock Telegram chat inside Raya, driven by the same sample data.
   - a morning nudge with the day's 3 priorities;
   - a card photo becoming a proposed lead, with Confirm and Edit buttons;
   - an approval message ("Send follow-up to Aisha?") with Approve and Open in Raya buttons, shown only when the Admin switch is on;
   - an ask and answer ("What's the status of Acme?").
2. **The Admin switch** in Settings: "Allow approvals from Telegram", with a clear note on what it covers.
3. **Automations:** "Telegram" as a place an automation can notify ("when a deal goes quiet, message me in Telegram"), and later "a message in Telegram" as a trigger.
4. **Rule kept everywhere:** whatever is approved in Telegram shows up in the app's history with "Approved from Telegram", and can be undone.

This would be a prototype screen with simulated messages. The real bot would be backend work.
