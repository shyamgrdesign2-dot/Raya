# Raya onboarding: script and flow (v2, 9 Dec 2026)

Written after Shyam's round 7 notes. This replaces the plan A flow, where the "Getting started" thread was created before the user did
anything. Copy rules: short, plain, warm, no em dashes, never "Tesseract".

## 1. What Raya needs before it is useful

A CRM agent is only as good as the data it can see. In order of value:

| Need | Why | Fastest source | Fallback |
|---|---|---|---|
| Deals, companies, people | What every answer is about | Connect the CRM (Salesforce, HubSpot, Zoho, Pipedrive, Attio) | Import a file, or build from email, or type a deal |
| Email and calendar | Keeps the CRM current, finds deals, preps meetings | Google Workspace or Outlook | Forward emails later; Raya still works on CRM data |
| A first recurring job | Shows the agent working without being asked | One teammate from a 3-item shortlist | Skip; offer again after the first useful answer |
| Where they talk | Use Raya in Slack or Telegram too | QR / Add to Slack | Skip; the strip stays quiet until dismissed |

Everything in first-run drives the first two rows and then shows value **from the user's own data** within the same session.

## 2. Where onboarding lives

- **No pre-made thread.** A new user lands on the home (the new-thread surface): Raya's character, the greeting and the composer.
  Raya's opening lines stream in **on the home**, as the first turn of a thread that does not exist yet. No header, no sidebar row.
- **The thread is created on the first action** (a chip, a Connect, or anything typed). Its title is set from what happened
  ("Connected HubSpot", "Imported 240 contacts", or the user's own first question), not "Getting started".
- **Setup state is global** (`state.onboardingThread`), not tied to one thread. Any thread can carry the next step.
- **Where the steps are tracked:**
  1. Profile footer: "Setup 1 of 4" under the name, with the ring (built).
  2. A small **Setup tray** (same pattern as the Inbox tray, plan I): the 4 steps, each with its state (done, skipped, waiting on
     admin) and one action. Opened from the footer line and from "Finish setup" chips.
  3. A **resume chip** above the composer in any thread while setup is open: "Continue setup: connect email". One click posts the
     step's card into the current thread.
- **Chats that start other chats:** a step never opens a new thread. If the user asks something unrelated mid-setup, Raya answers in
  the same thread; the next setup step comes back as the resume chip, not as an interruption. If the user starts a new thread, setup
  follows them via the chip. A thread only splits off when the user picks "Open in new thread" on a card (artifact, long import).

## 3. Suggestion chips (always present)

- Under Raya's latest message, until the user acts: 2 to 3 chips, state-aware. They move to above the composer once the user scrolls
  away or after the next user turn.
- Chips are complete sentences that say what will happen: "Connect HubSpot", "Import a spreadsheet", "Show me deals at risk".
- With setup open, the first chip is always the next setup step. After setup, chips come from connected data (plan "starter chips").

## 4. The script

Timing: typing dots 600 ms, words stream at about 25 ms, one item at a time; reduced motion shows each item at once.

**Turn 1, on the home (no thread yet)**
> Hi Ben, I'm Raya. I keep your CRM up to date from your email, calls and meetings, so you never have to update it by hand.
> *(muted)* Nothing changes without your OK. You can undo anything, and every step is logged.
> Where do your deals live today?

Chips: `HubSpot` `Salesforce` `Another CRM` `A spreadsheet` `Nowhere yet`
(Typing an app name works too. Logos on the chips.)

**Turn 2a, a CRM picked → inline connect card** (thread is created here)
> Good. I'll only read until you tell me otherwise.

Connect card: what I read / what I can do / what I never do, per-tool permissions, Connect / Not now.
- Connected → "Reading your HubSpot now. This takes about a minute." Progress row (companies, people, deals counting up).
- Admin needed → drafted request card (Copy, Send to admin). Thread continues; step shows "Waiting for admin".
- Failed / cancelled → one-line reason, Try again, Pick another app.

**Turn 2b, "A spreadsheet" → import card in place**
> Drop the file here, or paste rows. I'll match the columns for you.

Import card: Upload / Paste / From a connected app → detected mapping → first 5 rows → duplicates (merge / skip) → Import → result with
Undo. Large files run in the background: the thread shows under "Running" in the sidebar and posts when done.

**Turn 2c, "Nowhere yet"**
> No problem. I can build your pipeline from your email, or you can tell me about a deal and I'll start there.

Chips: `Connect Google Workspace` `Connect Outlook` `Tell me about a deal` `Try with sample data`

**Turn 3, email and calendar**
> Now your inbox and calendar. This is how I keep deals current and prep your meetings.

Connect card (Google Workspace recommended, Outlook). Later → "Sure. I'll work from your CRM for now." (resume chip later).

**Turn 4, first look (the wow, from their own data)**
> Here's what I see so far.

Reading steps tick through ("Reading 214 deals", "Matching 1,102 emails to accounts", "Checking next steps"), then a stats card:
open pipeline, deals with no next step, deals going quiet, meetings this week (calendar only). Then **one concrete finding** with an
action card, for example:
> Acme Corp's $40k renewal has had no reply in 12 days. Want me to draft a follow-up?

Draft card → Approve / Edit / Skip. This is the first approval: it teaches the 4 promises by doing, not by telling.

**Turn 5, first teammate**
> I can do this every morning without being asked. Pick one to start.

3 teammate options (Deal watcher, Meeting prep, Inbox to CRM), each one line. Create → teammate card with character, schedule,
"asks before". Not now → offered again after the user's next approval.

**Turn 6, channels (optional)**
> I also work in Slack and Telegram. Same approvals, same undo.

Slack / Telegram strip with QR. Skip is one click.

**Turn 7, done**
> You're set up. Ask me anything about your deals, or try one of these.

3 chips from their data ("Which deals slipped this week?", "Prep my next meeting", "Who haven't I followed up with?").

## 5. Edge cases (completeness rule)

- Refresh mid-step: resume at the same item, no replay of streamed text.
- Already connected (e.g. invited to a team workspace): skip that step, say so in one line.
- Undo at any step reopens only that step; later steps keep their outcome.
- User types instead of clicking: app names open connect; "skip", "later", "not now" skip; "what is Raya" answers in 2 lines then
  re-asks the step.
- Closing the tab before the first action: no thread was created; the home shows the same opening next time.
- Team member joining an existing workspace: steps 2 and 3 are replaced by "Your team already connected HubSpot. Connect your own
  inbox so I can log your emails."

## 6. Build notes

- Move the onboarding opening from `OnboardingChat` (`src/features/onboarding-thread/index.jsx`) to the home (`ChatHero` in
  `src/pages/Workspace.jsx`), rendered with the same `PacedReply`.
- `ensureOnboardingChat` only on the first action; title from the action.
- Resume chip: one component above the composer, reading `onboardingProgress(state)`.
- Setup tray: reuse the Inbox tray shell from plan I.
