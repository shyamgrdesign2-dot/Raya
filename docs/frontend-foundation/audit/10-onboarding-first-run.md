# 10. Onboarding and first run

Slice: everything a person meets between "Start free" and their second morning in Raya: sign up, sign in, invite acceptance, workspace creation, the first Home, the Getting started checklist, just-in-time connector consent, the first hire, the first approval, the first morning brief, the invite nudge and the empty pages a new account lands on.
Status: planning only. Nothing under `src/`, `tests/`, `package.json` or config was changed. Branch `Shyam_Design`, dev server `http://localhost:5175`, 7 Dec 2026.
Evidence: screenshots in `docs/frontend-foundation/onboarding/shots/` (light, 1440x900 and 390x844 through puppeteer `setViewport`, never `--window-size`, per the PLAN §1 capture caveat), made by the scripts in `docs/frontend-foundation/onboarding/scripts/` with their own throwaway Chrome profile. Raw run logs sit beside the shots (`capture-log*.txt`).
Coordinates with: `PLAN.md` (§6.9 user menu, §7.H Focus archetype, §9.5 copy caps, §10.6 onboarding rows), `audit/07-navigation-ia.md` (routes, `requires` filter), `audit/08-flows-state-ai.md` (save models, recovery strip, toast and Undo spec, AI colour, five list states; its §8 per-screen empty states was not written yet when this file was, so §4.5 below states the first-run rules 08 §8 should adopt), `chat/01-inventory.md` (chat surfaces S1 to S8).
House rules for this file and every string it proposes: no em dashes, sentence case, no emoji, no exclamation marks, numbers as digits, "Approve" never "OK", "agent" as the product word (`docs/product-principles.md:38`).

---

## 0. Decisions in one screen

1. **One first-run surface, on Home.** The 9-question Welcome chat, the Build your CRM gate, the "What do you use today?" card and the "Start by connecting your tools" card collapse into 1 inline Home card with 1 question: "Where do your deals live?" It is the only question asked before value, because it is the only answer that changes the product (overlay on a CRM vs Raya as the CRM).
2. **Infer, then skip.** Name and workspace come from the sign-in identity, company from the email domain. Role, company size, industry, seats, sales motion, goals and reach channel are not asked up front: each is asked at the moment it changes something, or inferred from what the person does.
3. **Aha for a revenue leader = approving a change to their own pipeline with the buyer's words beside it.** The minimum path is 5 actions from sign-up: Start free, pick the CRM, Allow access, open "Check my deals", Approve. The public-data path (research a company, approve a draft) stays as the zero-connection fallback.
4. **Connect just in time, with one deliberate exception.** Email, calendar and every other app are asked for when an action needs them. The CRM is offered at the first-run card because the CRO's first value needs their deals, and it stays skippable with sample deals.
5. **The first hire is the second step of the first task, not a library trip.** After the first approval Raya offers "Do this every morning", which hires the agent with that job. The library stays for browsing.
6. **One checklist, 5 items, 1 count.** The Home pill, `#/get-started`, the user-menu ring, the Settings "Set up Raya" section and the brief's "Your first brief" list read one `guideOf` with 5 items. Dismissal and progress live in the account, not the browser session.
7. **Celebrate in place, once.** The approved card turns into its result line with Undo, Raya says one line in the thread, the checklist ticks. No modal, no confetti, no second toast. The invite nudge waits for the next Home visit.
8. **Sample data is always labelled and swaps out in one step.** A "Sample" band on every page that shows it, a "Sample" chip on every sample record, and one toast when real data replaces it. Seed records never appear unlabelled in a new account.
9. **Day 2 starts with the brief.** The first brief is the first thing on Home the next morning, and the reach question ("Where should Raya send this each morning?") is asked there, not at sign-up.
10. **Pull, not push.** No tours, no coach-mark sequences, no deck of cards. Contextual tips appear only on a signal, at most 1 a day, each at most twice, dismissal remembered on the account. "What's new" never badges a brand-new account.

---

## 1. Current state

### 1.1 The first run as it actually runs today

Three different first runs exist, depending on how a person arrives. None of them matches the README's description (`README.md:42-47`, "No setup and no connect step").

```
A. Start free (the real sign-up path)
   #/signin  Start free tab, Continue with Google
     store.jsx:2195 replaces the hash with #/welcome
     App.jsx:277 sees session + p0 'signin' and replaces it again with #/home   <- Welcome never shows
   #/home    stage 'new' and build not closed: Home IS the Build chat (Workspace.jsx:147)
             research card "Is this your business?" + Admin / Account manager / SDR seat switch + Skip for now
   Skip for now
   #/home    "What do you use today?" card (Sync.jsx:58-67), 3 paths + "Skip for now. Raya asks when a job needs an app."
   Skip
   #/home    greeting, 1 line, composer, 3 cards, Getting started pill "0 of 5 done"

B. Invite link
   #/invite/RAYADEMO  "Taylor Reed invited you to Raya"  Accept invite
   #/signin?invite=   "Join Taylor Reed on Raya"         Continue with Google
   #/home             the same Build your CRM chat as the Admin of a new workspace   <- wrong person, wrong job

C. Prototype menu "Start as new user"
   #/home  straight to the Build chat (Shell.jsx:69, reset('new'), go('/home'))
```

`#/welcome` still renders the 9-question chat when opened directly (`21-welcome-direct-q1-1440.png`), so the code is live but unreachable from sign-up.

### 1.2 Every touchpoint

| # | Touchpoint | Where | Screenshot | What it does today |
|---|---|---|---|---|
| T1 | Sign up | `pages/Auth.jsx:66-110`; route guard `App.jsx:270-278`; reducer `store.jsx:985-992`; `signIn` `store.jsx:2189-2196` | `01-signin-start-1440.png`, `01-signin-start-390.png` | Card with Start free / Sign in tabs. H1 "Close more deals with AI agents", 2 ticks, "14-day free trial. No credit card.", Google (primary), Slack, Telegram, "Set up in about 2 minutes. No invite needed.", "This browser has an account. Sign in to get it back.", then the 2 prototype links. Start free creates stage `new`, Starter plan, Admin of a new workspace, logs `signup_started`, `signed_in`, `signup_completed`. |
| T2 | Sign in (returning) | `Auth.jsx:92-95`; `store.jsx:993-994`, `:2198` | (tab of T1) | "Sign in to Raya", "Use the way you signed up. No password." Lands on `returnTo` or Home. Slack and Telegram show a 10-minute link card (`Auth.jsx:113-148`). |
| T3 | Invite acceptance | `InviteLanding` `Auth.jsx:39-62`, `inviteOf` `:15-25`; joining copy `:85-87` | `15-invite-landing-signed-in-1440.png`, `16-invite-dead-1440.png`, `17-invite-landing-signed-out-1440.png`, `18-invite-join-signin-1440.png`, `19-invited-member-home-1440.png` | Landing names the inviter and "You join as a Member." Accept signs the current user out and opens the sign-in card in join mode. The joined account is a fresh `new` state (`store.jsx:987-991`) that lands on the Build chat as Admin. |
| T4 | Workspace creation | Implicit in `signIn` (`store.jsx:987`); name `Settings.jsx:131` ("Ben's workspace"); Welcome would infer company from the domain (`Welcome.jsx:76`) | `02-start-free-lands-on-build-1440.png` | No step. The workspace is named "<first name>'s workspace" and never asked about. |
| T5 | Welcome chat (unreachable) | `pages/Welcome.jsx:59-157`, mounted `App.jsx:401` | `21-welcome-direct-q1-1440.png` | 9 questions in a modal over the blurred app: role (5 options, no CRO or Head of Business), where customers live, company, size, industry, how you win customers, seats, goals, reach. Then a proposal of objects, lists and up to 3 agents, Approve, a 1200ms "Setting up" timer (`:98`), and routing by the data answer (`:93-95`). 450ms fake "typing" per answer (`:86`). |
| T6 | Home first run, Build gate | `Workspace.jsx:147` returns `<Build home />`; `pages/Build.jsx:43-200`, research card `:70-90`, seat switch `:71`, Skip `:74,:103,:167` | `02-start-free-lands-on-build-1440.png`, `08-home-build-390.png` | "Build your CRM" page as Home: "Raya's plan, step 2 of 5", 5 facts "from raya.ai" with "Sample research. This prototype cannot open a website", "Is this your business?" Yes / Not quite, composer, and a header with the demo seat switch and "Skip for now". On 390 the Yes / Not quite card is below the fold. |
| T7 | Home first run, connect card | `ConnectFirst` `components/Sync.jsx:53-89` | `09-home-connect-first-1440.png` | "What do you use today?" with No CRM yet / A simple CRM / Salesforce or HubSpot Pro, then "Skip for now. Raya asks when a job needs an app." No CRM yet sends to `#/setup`, which now renders Build again (`App.jsx:350`). |
| T8 | Home first run, settled | `Home` `Workspace.jsx:138-161`, `ChatHero` `:109-133`, `HomeCards` `:76-88` | `10-home-first-run-1440.png`, `10-home-first-run-390.png`, `26-home-cards-no-research-chip-1440.png` | "Good afternoon, Ben.", the line "Raya keeps your deals up to date from your email and meetings. Nothing changes until you approve." (`:123`), composer, 3 cards (Build pipeline, Save a renewal, Check CRM deals), the Getting started pill. |
| T9 | Getting started pill (5 items) | `useGettingStarted` and `GettingStarted` `components/Onboarding.jsx:107-187`, items `:125-142`, hide `:144` | `11-getting-started-open-1440.png`, `11-getting-started-open-390.png` | "0 of 5 done". Items: Connect email and calendar (Connect email), Add your first job (Explore jobs), Meet your agent (Explore jobs), Approve your first piece of work (Open Review), Come back to your morning brief (Connect CRM). Hide sets `gettingStartedHidden`; user menu "Show getting started" (`Shell.jsx:89`) brings it back. |
| T10 | Set up Raya page (10 items) | `pages/Guide.jsx:20-91`, `guide.js:10-46`; user-menu ring `Shell.jsx:78` | `12-empty-get-started-1440.png`, `32-get-started-full-1440.png` | "9 steps left, 1 of 10 done" (endowed "Create your workspace"). Up next card, 3 groups, blocked steps say what unlocks them, Skip for now in `sessionStorage`. |
| T11 | Settings setup steps (3 items) | `SetupSteps` `pages/Settings.jsx:118-130`, shown `:140` | (Settings > Workspace) | A third checklist: Connect your email, Choose who approves writes, Pick a plan. |
| T12 | Just-in-time consent | `ConnectSheet` `components/ConnectSheet.jsx:29-170`; consent rows `:114-136`; member Salesforce `:108-113`; admin pending `:158-166`; failure `:169`; opened by `openConnect` `store.jsx:1880` | `22-connect-pick-app-1440.png`, `23-consent-1440.png`, `24-connect-result-1440.png`, `33-approve-needs-email-1440.png`, `39-consent-crm-1440.png`, `40-crm-result-1440.png` | Why (pick an app) > replace > consent (Raya can read / can write / never, Google unverified note) > 1.2s sync > result ("Ready to start: 8 jobs, like ... Fundraising Associate"). A "Simulate: Allow / Admin approval needed / Cancelled" control sits inside the real consent dialog. |
| T13 | First agent hire | Library `#/agents/explore`; job panel `?a=`; Connect and add; first meeting `pages/AgentChat.jsx:294-309`, `meet.js` | `14-library-1440.png`, `30-library-detail-1440.png`, `31-library-job-panel-1440.png`, `38-connect-and-add-1440.png`, `41-first-meeting-1440.png` | Library opens on 2 "Lead agents" and 10 specialists with no Add on the cards; a card opens the agent page ("not on your team yet"); a job panel has "Try on sample data" and "Connect and add". After hiring, the first meeting opens with "Hey Ben. Good to meet you." and "Want to call me something else?" (rename) before any work. |
| T14 | First task and first win | Home composer or chip, chat `#/chat/:id`; `keep` reducer `store.jsx:1255-1264`; `SuccessStrip` `components/Outputs.jsx:518-560` | `27-research-result-1440.png`, `35-after-send-1440.png` | "Research Acme Corp" runs, shows "Meeting Coordinator is on this", a company card and a draft with 6 controls (Read the email, Approve and send, Save for later, Decline, Edit, Copy). Keeping it logs `first_win` with `ttfs_ms`. The strip under it reads "First result kept. 23 s from start." and asks for role ("Your role helps Raya pick your next jobs."). |
| T15 | First approval | `APPROVAL_EVENTS` `metrics.js:18`; Approve and send asks for email in place | `33-approve-needs-email-1440.png`, `34-after-allow-1440.png`, `36-connect-result-over-sent-draft-1440.png` | Approve and send with no email opens "Send from your inbox", connect, then "Back to your draft". In the captured run the result dialog stayed over the thread after the email was already marked Sent. |
| T16 | Invite nudge | `store.jsx:2203-2216` (toast 2.4s after the first approval), `InviteLine` `Workspace.jsx:164-176`, copy `store.jsx:1432` | `37-home-after-first-approval-1440.png` | Toast "Raya works better with your team. Invite a teammate." plus a Home line with "Invite your team" and X, until dismissed or a link exists. |
| T17 | First morning brief | `ensureBrief` `store.jsx:711-714`, `briefUnlocked` `connect.js:80`, `pages/Brief.jsx:180-185` | `12-empty-brief-1440.png`, `42-brief-after-crm-1440.png` | Prepared once a CRM with deals and a `first_win` exist. Before that `#/brief` shows "Your first brief" (Keep a first result, Connect your CRM) above 5 empty section cards, each with its own Connect button. |
| T18 | Empty pages a new user hits | `Agents.jsx:145`, `Review.jsx:85`, `Crm.jsx:173,181`, `FoundInEmail.jsx:15-35`, `Chats.jsx:68`, `#/accounts` | `12-empty-*.png` | See problems P3 and P15 to P17. |
| T19 | What's new | `components/RailPanels.jsx:10-21`, `newsUnseen` `:22`, user menu `Shell.jsx:85` | (avatar dot) | 8 entries from 13 to 16 Oct, badge "New" on the avatar for anyone whose browser has not opened it, including a brand-new account. |

### 1.3 Problems, ranked by harm to a first-time revenue leader

**Broken or untrue**

- **P1. The designed sign-up flow never runs.** `signIn` sends a fresh account to `#/welcome` (`store.jsx:2195`), and the route guard immediately replaces it with `#/home` because `p0` is still `signin` when the session appears (`App.jsx:277`). Observed in every run: Continue with Google lands on `#/home` (`capture-log.txt`, `02-start-free-lands-on-build-1440.png`). 157 lines of onboarding (`Welcome.jsx`) and the `onboarding_completed` event never fire.
- **P2. An invited Member is asked to build the CRM as an Admin.** `19-invited-member-home-1440.png`: after "Join Taylor Reed on Raya", the joiner sees "Build your CRM" with "I looked up raya.ai before asking you anything" and the Admin seat selected. The workspace already exists; the Member cannot change its data model (`docs/settings-first-principles.md:115-121`).
- **P3. Fabricated activity in an empty account.** Deals shows "Raya found 3 possible deals in email, after skipping 100 automated emails." with no email connected (`12-empty-pipeline-1440.png`); `FoundInEmail.jsx:15-17` never checks `has(state, 'email')`. Companies shows 11 seed companies with tiers, ICP scores and next steps, unlabelled, as if they were the user's (`12-empty-accounts-1440.png`). This breaks "Describe only what exists" (`settings-first-principles.md:25`) and the e2e doc's own sample label rule ("Sample deals. Not your pipeline.", `ux-e2e-happy-flow-2026-11-09.md:46`).
- **P4. "This browser has an account" shows to a first-time visitor.** A cleared browser loads `freshState('repeat')` with no session (`store.jsx:663`), so `had` is true (`Auth.jsx:81,102`). `01-signin-start-1440.png` shows it on the very first visit.
- **P5. The invite toast erases the Undo of the first send.** There is 1 toast slot (`store.jsx:1472`). The invite toast fires 2.4s after the first approval (`store.jsx:2209-2214`) and replaces the approval toast, whose Undo was meant to last 5s (08 G11, G13).
- **P6. Unmeasured time claims.** "Set up in about 2 minutes." (`Auth.jsx:101`), "Your first agent is ready in minutes" (`RailPanels.jsx:11`). `docs/get-started-ux-2026-11-10.md:81` says: needs measured times, do not ship a guess. The only measurement is `ttfs_ms` (23s in a scripted run, not a person).
- **P7. Price story contradicts itself on the first screen.** "14-day free trial. No credit card." (`Auth.jsx:91`), toast "You are on the Starter plan, free to start." (`store.jsx:2196`), Settings "Starter is a free trial." (`Settings.jsx:123`), and the 23 Oct call that Starter is a paid plan (`settings-first-principles.md:182`).

**Too much before value**

- **P8. Four stacked first-run surfaces and up to 6 progress indicators.** Build plan "step 2 of 5", Welcome dots "9", pill "0 of 5", Get started "1 of 10", Settings "Set up Raya 0 of 3", brief "Your first brief" 2 rows. Different counts, names ("Getting started", "Set up Raya", "Raya set up" tab title, `Guide.jsx` H1) and order (`get-started-ux-2026-11-10.md:69-70`). A person can be "2 of 5" and "1 of 10" at once (`37-home-after-first-approval-1440.png` vs `32-get-started-full-1440.png`).
- **P9. The first question is about building a CRM, asked of people who already have one.** The ICP is the CRO or Head of Business at a growth-stage company on Salesforce or HubSpot (`docs/icp-india-revenue-leaders.md:14`, `docs/messaging-and-lifecycle.md:9`). Build your CRM is the S1 path for teams with no CRM (`docs/mvp-data-onboarding.md:18`). It is shown to everyone first.
- **P10. The first value chip is hidden.** Messaging step 2 is "Research a company" on public data with 0 connections (`messaging-and-lifecycle.md:52`). `HomeCards` drops the first chip whenever there are 4 (`Workspace.jsx:78`), so a new account never sees it (`26-home-cards-no-research-chip-1440.png`); the remaining 3 cards are a team thread, an outbound run that needs email and calendar, and a CRM job.
- **P11. The first hire asks for a rename before doing anything.** "Want to call me something else?" with Omar / Noor / Keep (`41-first-meeting-1440.png`, `AgentChat.jsx:296`). It is customisation before value (NN/g, Kendrick 2020: customisation is justified only when the product is tailored by it).
- **P12. The library has no direct hire.** Cards open the agent page, which says the agent is not on your team and links back to a filtered job list (`30-library-detail-1440.png`); hiring needs the `?a=` job panel and "Connect and add" (`38-connect-and-add-1440.png`). 4 clicks to find the button.
- **P13. Internal routing in the first result.** "Meeting Coordinator is on this" above a company research result (`27-research-result-1440.png`), the same defect as e2e problem 8 (`ux-e2e-happy-flow-2026-11-09.md:85-88`) and chat inventory routing item (`chat/01-inventory.md:235`).
- **P14. Six equal controls on the first draft.** Approve and send, Save for later, Decline, Edit, Copy and Read the email (`27-research-result-1440.png`). PLAN P2 allows 1 primary per view; the rest belongs in More.

**Empty, wrong or dead-end states**

- **P15. Deals: "No deals match. Remove a filter or clear the search." with no filter** (`Crm.jsx:173`, `12-empty-pipeline-1440.png`). Same as `get-started-ux-2026-11-10.md:68`, still open.
- **P16. Brief before the first brief is 5 empty cards with 7 Connect buttons** (`12-empty-brief-1440.png`). After HubSpot connects, "Your first brief" still lists "Connect your CRM" as open while the sections below fill with deals (`42-brief-after-crm-1440.png`).
- **P17. Review says "All clear" to someone who has never had anything to review** (`Review.jsx:85`, `12-empty-review-1440.png`). Same words for "you cleared it" and "nothing has ever arrived".
- **P18. Prototype controls inside real surfaces.** The seat switch in the Build header (`Build.jsx:71`), "Simulate:" in the consent dialog (`23-consent-1440.png`), "Start as new user" on the sign-in card (`Auth.jsx:104-107`). PLAN §10.6 moves them to a dev-only menu; 01 §508 also puts "Show getting started" in that prototype submenu, which would hide a real user feature (see §3.7).
- **P19. "What's new" badges a brand-new account** with October entries it has no "before" for (`RailPanels.jsx:22`, keyed by browser, not account).
- **P20. Mobile first run puts the next step below the fold.** On 390 the Getting started pill and the research card's Yes button are below the fold (`10-home-first-run-390.png`, `08-home-build-390.png`); about 140px of empty space sits above the greeting.

**Copy drift**

- **P21.** Sign-in H1 "Close more deals with AI agents" vs the pitch "Hire AI teammates for pipeline, renewals and the CRM." (`messaging-and-lifecycle.md:12,51`). The invite landing uses a third version. The messaging doc still says "Teammate (never agent)" (`:78`) while product principles moved to "agent" on 23 Oct (`product-principles.md:38`): one source must be fixed.
- **P22.** The Welcome role list has no CRO or Head of Business (`data.js:877-883`), the ICP's buyer.

### 1.4 Parity floor (godbook: relocate, never drop)

Every capability the current first run offers stays reachable after the rebuild:

| Capability today | Where it goes |
|---|---|
| Build your CRM chat: describe the business, research card from the email domain, file and sheet drop, voice, proposal, Build it, Undo (`Build.jsx`) | The "Nowhere yet" answer on the first-run card, and Settings > CRM setup > "Build from a description" (`#/build` keeps its route) |
| Welcome answers: role, company, size, industry, seats, how you win, goals, reach (`Welcome.jsx:59-69`) | Role: inferred, then asked once after the first win (exists, `Outputs.jsx:550`). Company: inferred, editable in Settings > Workspace. Size, industry, seats, how you win: asked inside the Build chat only, where they change the build. Goals: the first task picked is the goal. Reach: asked with the first brief (§3.10) |
| Welcome agent proposal, off by default (`Welcome.jsx:143-146`) | "Do this every morning" after the first approval (§3.4), and Recommended for you in the library |
| Seat switch (Admin, Account manager, SDR) | Dev-only prototype menu |
| "What do you use today?" paths S1, S2, S3 (`Sync.jsx:60-66`) | The first-run card's 5 answers (§3.1) |
| `#/get-started` page, Skip for now, blocked reasons | Same route, same 5 items as the pill (§3.7); blocked reasons kept |
| Hide getting started, Show getting started | Kept; Show moves to Help, not the prototype submenu |
| Invite links, revoke (`Invite.jsx`) | Invite dialog (PLAN §8.3.1 `InviteDialog`) |

---

## 2. Activation model

### 2.1 Who, in what hurry (godbook personas)

| Persona | Goal on day 1 | Device and context | What a mistake costs | Must be one click away |
|---|---|---|---|---|
| CRO or Head of Business (buyer, `icp-india-revenue-leaders.md:21`) | See whether Raya tells the truth about their pipeline before the next forecast call | Laptop, 10 to 20 minutes between meetings, often evaluating alone first | A wrong write to the CRM in front of their team; time | "Check my deals" on their CRM, the evidence, Approve |
| RevOps or CRM admin (operator and gatekeeper, `:22-23`) | Connect a sandbox safely, see read and write scopes, set who approves | Desktop, careful, reads every consent line | Write access it did not grant | Consent detail, sandbox, write rules |
| AE or AM invited as Member | Get their own follow-ups drafted and logged | Laptop and phone, between calls | Embarrassing email to a buyer | Their deals, approve or edit a draft |
| Founder-led seller, no CRM (S1, `mvp-data-onboarding.md:18`) | A pipeline built from the inbox | Laptop | Personal mail pulled in | Build from the inbox, do-not-track |

Scenarios to walk on every build (godbook `applying-to-a-new-module.md` §3): (1) CRO on HubSpot signs up at 9:50 before a 10:00 call; (2) CRO on Salesforce who is not its admin; (3) RevOps connects a Salesforce sandbox first; (4) AE joins from Taylor's invite on a phone; (5) founder with only Gmail; (6) someone who skips everything and types a question; (7) someone who closes the tab during OAuth and comes back the next day.

### 2.2 The aha moment

The product's own docs agree on the shape: "Within your first session, a teammate hands you 1 real piece of work on your own data, ready to approve" (`messaging-and-lifecycle.md:20`), and the setup guide orders steps so "the aha moment (approve a change with its source)" follows data in (`src/guide.js:3-4`).

For a revenue leader the piece of work must be about the number they are judged on: forecast trust and deals slipping (`icp-india-revenue-leaders.md:32-38`). So:

**Aha = the person approves a change to a deal in their own CRM, with the buyer's words or the activity gap that justifies it shown beside the change.** It proves 3 things at once: Raya read my pipeline correctly, it explains itself, and nothing moved until I said so.

The public-data research draft (today's fastest first win) is a fallback aha for people who will not connect yet: real work, but not on their data.

### 2.3 Time to value

| Measure | Target (hypothesis) | Basis | Shown in the UI |
|---|---|---|---|
| Sign-up to first piece of AI work on screen | p50 under 2 minutes | Messaging step 2 "First value, 0 connections" and step 3; prototype `ttfs_ms` 22,660 ms scripted (`capture-log-4.txt`) | No |
| Sign-up to first approval, CRM path | p50 under 10 minutes, in session 1 | "Within your first session" (`messaging-and-lifecycle.md:20`); OAuth and first sync are most of it | No |
| Sign-up to first approval, public-data path | p50 under 5 minutes | Same | No |
| Second visit with something to approve | Next morning (day 2) | Habit row (`:21,:57`) | Brief time only |

These are targets to validate in the 5 planned interviews (`icp-india-revenue-leaders.md:66`), never copy. Remove every time claim from the UI until a p50 from real sessions exists (P6). `SuccessStrip` may keep showing the person's own measured time, which is a fact, not a promise.

### 2.4 Activation events

| Milestone | Event (exists or new) | Definition |
|---|---|---|
| Signed up | `signup_completed` (exists, `store.jsx:991`) | Account created |
| Source chosen | `deals_source_picked` {source: salesforce, hubspot, other_crm, sheet, none, sample, skipped} (new) | Answer on the first-run card |
| Connected the source | `connect_success` {app, need, origin} (exists, `ConnectSheet.jsx`) | First CRM or email connection |
| First work shown | `job_output_shown` (exists) | First result rendered |
| First win | `first_win` {ttfs_ms} (exists, `store.jsx:1263`) | First non-sample keep |
| **Activated** | `first_approval` {event, ms_from_signup, sample: false} (new, derived from the first of `APPROVAL_EVENTS`, `metrics.js:18`) | First approved write or send on real data |
| Hired | `agent_created` {template, from} (exists) | First agent with a job |
| Habit | `brief_opened` on a later day (exists) | Day 2 or later |
| Team | `invite_created` and invitee `signup_completed` {invite: true} | Second person in the workspace |

Activation rate = accounts with `first_approval` (not sample) within 24 hours of `signup_completed`. It replaces `first_win` as the headline metric, because a kept research draft does not prove the trust loop.

### 2.5 Minimum path to the first approved piece of AI work

CRM path (target), 5 actions:

```
1 Start free                      #/signin       Continue with Google
2 Pick where deals live           #/home card    HubSpot
3 Allow access                    consent sheet  Allow access        (sync runs, the sheet closes itself into the chat)
4 Check my deals                  chat           primary on the sync result; runs pipeline_risk on 7 open deals
5 Approve                         chat card      Approve on the first update, its evidence shown
```

Public-data path (fallback, 5 actions plus 1 consent):

```
1 Start free
2 Try sample deals  or  type "Research Acme Corp"
3 Research a company card: pick Acme Corp, Run
4 Approve and send               asks for email in place
5 Allow access                   then the send enters the 10 s Sending window (08 §5.4)
```

Today's shortest real path is 7 actions with 2 skips (Start free, Skip for now, Skip, type or find a chip, Run, Approve and send, Allow) and the Build chat in front of it.

What the CRM path needs that the prototype lacks: the `pipeline_risk` result must offer an approvable CRM update per deal (next step or close date with its evidence) instead of only a read-out, and review items must not require an email source when the evidence is CRM activity (`findReviewItems`, `store.jsx:718-721`). Flag for engineering; the UI spec below assumes it.

---

## 3. Target flows

Archetypes: sign-in and invite are the 400 card of PLAN §7.H; the first-run card lives inside Home (PLAN §7.A); consent is a `DialogShell` 560; the library job detail is a `SideSheet` 560; the checklist is a popover from the pill and the Focus page `#/get-started`.

### 3.1 Sign up and workspace setup

What to ask, infer and skip:

| Datum | Today | Target | Why |
|---|---|---|---|
| Name, email, avatar | From Google, Slack or Telegram | Same, never asked | Identity provider has it |
| Workspace name | "Ben's workspace" | Company name from the email domain ("Acme"), personal domains fall back to "Ben's workspace"; editable later | `Welcome.jsx:76` already infers it |
| Company facts | Research card before anything (Build) | Fetched quietly; shown once as a dismissible "Is this right?" row after the first result, and used by Build | Value before questions |
| Where deals live | Asked 2 to 3 times in different places | **Asked once**, the first-run card | Changes the product |
| Role | Welcome Q1 (unreachable), then SuccessStrip | Inferred from the first task and the identity title; asked once after the first win only if still unknown | Changes job order only (`data.js:877-883`) |
| Size, industry, seats, how you win | Welcome | Not asked in first run; asked in the Build chat when building a CRM | Changes only the CRM build |
| Goals | Welcome multi-select | The first task picked is the goal | Behaviour beats a survey |
| Reach channel | Welcome Q9 | Asked with the first brief (§3.10) | Only matters once there is something to deliver |
| Plan | Starter by default | Same, stated once, pricing TBD | |

Sign-in card (Focus archetype, 400 wide):

```
+--------------------------------------------+
|  [R] Raya                                  |
|  [ Start free ]  Sign in                   |
|                                            |
|  Start free                                |
|  Hire AI agents for pipeline, renewals     |
|  and the CRM.                              |
|                                            |
|  [ G  Continue with Google            ]    |  primary
|  [    Continue with Slack             ]    |
|  [    Continue with Telegram          ]    |
|                                            |
|  Free to start. No card needed.            |
+--------------------------------------------+
   Nothing sends or writes without your approval.
```

- Remove "Set up in about 2 minutes" (P6), the duplicate tick list, and "This browser has an account" unless a saved account exists (P4).
- `next` from the website still wins (`account.js safeNext`); a fresh account with no `next` lands on `#/home` with the first-run card. `#/welcome` redirects to `#/home` (route kept, P1 fixed by deletion rather than by racing the guard).
- One `toast` at most on arrival: none. The greeting is the welcome.

### 3.2 Role and goal capture

Decision: **no role or goal question before value.** The only upfront question is where deals live, because the answer switches between 2 products: an overlay that reads and writes a CRM through approvals, or Raya as the system of record built from the inbox (`mvp-data-onboarding.md:9`). Role only reorders jobs (`ROLES[].jobs`), which the first task already tells us. NN/g: ask for information up front only when the app cannot start without it or is tailored by it (Kendrick 2020).

After the first win, if role is still unknown, keep today's 1-line ask (`Outputs.jsx:550`) with the ICP's titles added: "Revenue leader" (CRO, Head of Business), "Sales manager", "Account executive", "SDR", "RevOps", "Founder". Skippable, never repeated.

### 3.3 Connecting email, calendar and CRM: just in time, with the CRM offered first

Decision: **just in time for everything, and the CRM is offered at the first-run card because it is the shortest road to the aha.** It is an offer, not a gate: "Try sample deals" is on the same card.

Why:
1. Consent first (`product-principles.md:28`): a consent sheet that names the action it serves ("so Raya can send this draft from your address") is easier to say yes to than "connect your tools" with nothing at stake. NN/g pull revelations: help and asks triggered by the user's own action land better than ones pushed out of context (Laubheimer 2023).
2. Gatekeeping is real in the ICP: Salesforce is connected once by an admin (`ConnectSheet.jsx:108-113`, `admin.js`). An upfront "connect everything" step is a dead end for a Member or a non-admin CRO; just in time lets them take a sample or public-data path while the request waits.
3. The CRO's aha needs deals. Asking for the CRM at the moment they choose where deals live is just in time for that goal.
4. Email and calendar serve later actions (send, meeting prep). Asking for them before a draft exists costs trust for no visible gain.

The first-run card:

```
 Good morning, Ben.
 Your agents keep deals and follow-ups current. You approve every change.
 +--------------------------------------------------------------+
 | Ask Raya                                            (+) (mic)|
 +--------------------------------------------------------------+

 +--------------------------------------------------------------+
 | Where do your deals live?                                    |
 | Raya reads first and changes nothing.                        |
 |                                                              |
 |  1 [SF] Salesforce          2 [HS] HubSpot                   |
 |  3      Another CRM         4      A spreadsheet             |
 |  5      Nowhere yet                                          |
 |                                                              |
 |  Try sample deals                     Skip for now  |
 +--------------------------------------------------------------+
   Getting started  0 of 5
```

- Number keys 1 to 5 pick (the existing `Choices` convention, `README.md:74`). Focus lands on the card heading on first paint.
- 1, 2: consent sheet for that CRM. A non-admin picking Salesforce gets "Ask your admin to connect" (§5.4).
- 3: a picker of the other CRM connectors (Zoho CRM, Pipedrive, HighLevel, Attio) with "Not listed? Import a spreadsheet".
- 4: Import dialog 720 (PLAN §7.I), object Deals.
- 5: "Set up your CRM in chat", the Build chat (today's `Build.jsx`), at `#/build`.
- Sample: Home and Deals switch to sample deals with the band (§3.9), and the first task offered is "Check sample deals".
- Skip for now: the card goes; the checklist item 1 keeps it reachable; the next ask comes when an action needs an app.

Consent sheet (CRM), `DialogShell` 560:

```
+------------------------------------------------------+
| Connect HubSpot                                   X  |
|                                                      |
| [HS] HubSpot   ben@acme.com                          |
|                                                      |
| Raya can read   Deals, companies, contacts, activity |
| Raya can write  Only changes you approve. Off until  |
|                 you turn on write-back.              |
| Raya never      Deletes records or changes owners.   |
|                                                      |
|                          [ Cancel ]  [ Allow access ]|
+------------------------------------------------------+
```

- Remove the "Simulate:" control from the dialog (dev menu only, P18). Keep the Google unverified note where it applies.
- On Allow: the sheet shows 1 progress row ("Reading HubSpot", counts as they arrive) and then closes itself into the result in place, never a second dialog on top of the next screen (`36-connect-result-over-sent-draft-1440.png`). The result is 1 line plus 1 primary that continues the user's own flow: "Check my deals" from the first-run card, "Back to your draft" from a draft, "Start the job" from a hire.
- Sync progress then lives in the sidebar status (PLAN §8.3.1 `SidebarStatus`), not in a Home panel that replaces the checklist.
- Never claim job counts ("Ready to start: 23 jobs") in the result: it reads as noise at the moment the person wants their deals.

### 3.4 Hiring the first teammate

Decision: **the first hire is offered as "do this every morning" right after the first approval, by the agent who owns that job.** The library stays the place to browse and to hire anything else.

```
 Raya
 Done. Limon Industries now has a next step in HubSpot.
 Want me to check your deals every morning?

   A  Yes, every morning at 8:00      -> hires Forecast Analyst with "Deals likely to slip", Home pin, brief section
   B  Not now
```

- A hires in 1 action (08 F8: instant commit with Undo; toast "Forecast Analyst hired." with Undo).
- The first meeting is shortened for an agent hired this way: no "Hey Ben. Good to meet you." page, no rename question (rename moves to the agent's Settings; P11). Its thread starts with the work it already did.
- Library fixes (for hires from browsing): each agent card gets a direct "Hire" on hover and focus; the job panel's primary reads "Hire" or "Connect and hire" (verb consistency with the pitch); "Try on sample data" stays secondary. The rename question survives only in Settings.

### 3.5 The guided first task, in chat

The first task is a normal chat (one renderer, `chat/01-inventory.md:12`), not a tutorial. "Guided" means the content is chosen and the next step is offered, not that the UI is annotated.

```
 Check my deals                                              Done  ...
 -------------------------------------------------------------------
  You  Check my deals

  Forecast Analyst                                    (AI working: violet steps, 08 #9)
   v Read 7 open deals in HubSpot
   v Compared each with past deals at the same stage
   v Checked the last activity on each
   v Drafted 3 updates

  3 deals are likely to slip.
   1  Limon Industries   $1.2M   Proposal   21 days quiet, usual 14
   2  Quarry Labs        $45K    Discovery  20 days quiet, usual 12
   3  Brightline Health  $384K   Proposal   champion changed roles

  +-------------------------------------------------------------+
  | Update next step  .  Limon Industries          Waits for you|
  | Next step   Follow up  ->  Send the forecasting case study   |
  |             to Lena by Friday                                |
  | "Can you send the forecasting case study first?"             |
  |  Lena Ortiz, email, 3 Dec                                    |
  |                                      [ Edit ]  [ Approve ]   |
  +-------------------------------------------------------------+
  2 more updates are waiting in your Inbox.
```

- Exactly 1 approval card expanded, the first one; the other 2 are a line to the Inbox (one primary per view, PLAN P2). The evidence sits inside the card, not behind "Read the email".
- The agent's name shows only as the message author. No "Vad sent this to..." or "Meeting Coordinator is on this" routing line in a first run (P13).
- Sample variant: the same layout with the band "Sample deals. Not your pipeline." on top and the card's Approve reading "Approve sample" (it changes nothing and logs `sample_kept`, never `first_approval`).
- No-CRM variant (public data): "Research a company" result with the draft card. Its controls: Approve and send (primary), Edit, and More (Save for later, Decline, Copy). "Read the email" becomes the card body itself, collapsed to 4 lines.

### 3.6 The first approval moment

Subtle, specific, once:

1. The card commits at once (08 §5 model U). For a CRM write: the card collapses to its result line "Next step updated in HubSpot." with "Undo" (8s, 08 §5.2). For an email: the 10s Sending window with Undo (08 §5.4).
2. 300ms after commit, the card's status mark morphs from "Waits for you" to a check (motion token, reduced motion: instant swap). This is the only animation.
3. Raya posts 1 line in the thread: "Done. That's your first approved update." followed by the §3.4 offer.
4. The checklist item ticks silently; the pill count changes; screen readers hear "Approved. 2 of 5 done." once (PLAN §9.4 `announce`).
5. No toast beyond the Undo toast, no modal, no confetti, no sound, no streak. The invite line appears on the next Home visit, never as a toast in the same minute (fixes P5).

`SuccessStrip` (`Outputs.jsx:518`) becomes the step 3 line: its measured time moves to analytics only.

### 3.7 The Getting started checklist

One list, 5 items, read by every surface (`guideOf` rewritten; `useGettingStarted` deleted):

| # | Item | Done when | Action when open | Blocked state |
|---|---|---|---|---|
| 1 | Connect your deals | A CRM connected, a deals import done, or a Build finished | Connect (opens the first-run card's choice as a popover) | Waiting on your admin (named) |
| 2 | Approve your first update | First non-sample `APPROVAL_EVENTS` event | Check my deals | none: sample and public-data tasks are always available |
| 3 | Give an agent a job | First agent with a schedule | Pick a job | none |
| 4 | Bring your team | An invite link made, or an admin request sent | Invite | none |
| 5 | Read your first brief | `brief_opened` | Set brief time | "Your first brief comes after your first approval." |

Why these 5: they are the messaging chain steps 3 to 7 (`messaging-and-lifecycle.md:49-57`) reordered by unlock (`get-started-ux-2026-11-10.md:78`), with "Meet your agent" folded into the hire, "Edit a field yourself" and "Edit or skip a suggestion" dropped (not activation), and "Bring your team" added because expansion is a lifecycle stage (`:70`). No endowed fake step: 0 of 5 is honest, and item 1 is usually done within a minute.

Placement and behaviour:

```
 Home, under the composer                Pill open (popover 400, anchored to the pill)
   ( o )  Getting started  2 of 5  v      +------------------------------------------+
                                          | Getting started             2 of 5       |
                                          | [====------]                             |
                                          | v Connect your deals                     |
                                          |   HubSpot connected.                     |
                                          | v Approve your first update              |
                                          |   Approved 3 min ago.                    |
                                          | o Give an agent a job        [ Pick a job ]|
                                          |   Check your deals every morning.        |
                                          | o Bring your team            [ Invite ]  |
                                          | o Read your first brief                  |
                                          |   Ready tomorrow at 8:00.                |
                                          |                                  Hide    |
                                          +------------------------------------------+
```

- Progress: 1 ring and "2 of 5", the same number in the pill, the user-menu "Set up Raya" row (PLAN §6.9) and `#/get-started`. The Settings `SetupSteps` section (`Settings.jsx:118`) and the brief's "Your first brief" list are removed (PLAN §10.6 already removes the former).
- Only the next open item has a button weight of secondary; done items show their 1-line result; blocked items show their reason without a button.
- `#/get-started` (Focus 720) shows the same 5 rows with the next row expanded in place, as PLAN §10.6 specifies, but with 5 items, not 10. **Amends PLAN §10.6** ("5 of 10 done").
- Dismiss: "Hide" in the panel. Stored on the account (`state.gettingStarted.hiddenAt`), not `sessionStorage`. The pill also hides itself 14 days after sign-up or when all 5 are done, whichever is first. Bring back: user menu Help > "Show getting started" (not the Prototype submenu, amends 01 §508).
- Resume: an item the person started and left shows "Continue" with what is left ("Allow access to HubSpot"), see §5.2.
- Finish: when item 5 ticks, the pill reads "Set up" with a check for that session, then goes. No finish card.
- On phones the pill sits directly under the greeting, above the composer's suggestion row, so it is above the fold (P20).

### 3.8 Invite teammates

Two moments, both pull:

1. **After the first approval**, on the next Home visit: 1 quiet line under the composer, "Raya works better with your team." with "Invite team" and X. Dismissal stored on the account; it never comes back as a toast. If the person is not an admin and the CRM is admin-owned, the line reads "Bring your admin in to connect Salesforce." with "Invite admin".
2. **Whenever the person meets something only a teammate can do**: a write rule that needs a manager, a Salesforce connect that needs the admin, a deal owned by someone else. The ask names the person and the reason.

Invite dialog (`DialogShell` 560, PLAN §8.3.1 `InviteDialog`):

```
+------------------------------------------------------+
| Invite your team                                  X  |
|                                                      |
| [ name@acme.com, name@acme.com              ]        |
| Role  [ Member v ]                                   |
|                                                      |
| Or share a link   ...k7Q2   [ Copy link ]            |
|                                                      |
|                         [ Cancel ]  [ Send invites ] |
+------------------------------------------------------+
```

- In the prototype sending stays simulated and says so in the toast ("2 invites sent. Sending is simulated."). Links keep their limit and revoke (`Invite.jsx`).
- The invitee's side is §5.5.

### 3.9 Sample data vs real data

| Rule | Spec |
|---|---|
| Never silent | A new account sees no seed record as if it were theirs. Companies, People and Deals for a new account are empty (first-run empty state, §4.5) unless the person chose sample. Fixes P3 |
| Opt-in | Sample is chosen ("Try sample deals", "Try on sample data", "Try on sample deals") and is per object set, never global by accident |
| Page band | Every page showing sample records gets 1 band under the page header: "Sample deals. Not your pipeline." with "Use my CRM" (connect) and "Clear sample" (link). 36px, info tone, never the AI violet (08 #7) |
| Record chip | Each sample row and card shows a "Sample" chip after its name; sample records open read-only with the same band |
| Writes | Approve on a sample change reads "Approve sample", changes only sample data, and logs `sample_kept`; it never counts toward activation |
| Swap | When the real source connects, sample records leave in the same commit: toast "Sample deals removed. 7 deals from HubSpot." with no Undo (the source of truth arrived). Agents set up on sample keep their jobs and run on the real data next |
| Seed for research | The 11 public-data companies used by "Research a company" stay reachable through that job's picker, labelled "Sample companies" there, and never fill the Companies list unless kept |
| Fabricated finds | "Raya found 3 possible deals in email" shows only with email connected and real counts (fixes `FoundInEmail.jsx:15-17`) |

### 3.10 Returning on day 2: the morning brief

Today the first brief is issued the moment CRM, deals and a first win exist (`store.jsx:711-714`), then each delivery time after (`store.jsx:685-686`). Target:

```
 Good morning, Ben.
 +--------------------------------------------------------------+
 | Ask Raya                                                     |
 +--------------------------------------------------------------+
 +--------------------------------------------------------------+
 | Your morning brief      3 changes . 2 deals going quiet      |
 |                                                [ Open brief ]|
 +--------------------------------------------------------------+
 | 2 updates wait for you                         Review 2      |
 +--------------------------------------------------------------+
   Getting started  2 of 5
```

- Day 2 Home puts the brief row first and the approvals row second (the existing day stack, `Today.jsx`), with nothing else new. The checklist stays as a pill.
- First brief page: H1 "Your first brief", meta "Since yesterday, 6:40 PM" (the window from the first approval). Sections numbered as today. Sections that need an app not connected collapse to 1 line each at the bottom ("Meetings today needs your calendar." with Connect), instead of 5 empty cards (fixes P16).
- The reach question appears once, at the foot of the first brief: "Where should Raya send this each morning?" with Slack, Email, Only here. It writes `user.raya.brief` (today set in Delivery). Opening the brief ticks item 5.
- If the person had no CRM on day 1: Home on day 2 shows what agents did overnight from email (drafted follow-ups) or, with nothing connected, the first-run card again in its compact 1-line form ("Connect your deals to get a morning brief." Connect).
- A first brief with nothing to say still shows ("No deals moved since yesterday. 7 open, none going quiet.") so the habit forms on a true statement.

---

## 4. Progressive disclosure across the first week

### 4.1 What appears when

| When | Revealed | Trigger | Stays hidden until then |
|---|---|---|---|
| Minute 0 | Greeting, composer, first-run card, pill | Sign-up | Brief row, approvals row, Today, recent chats |
| First result | Approval card, Inbox count, Threads group in the sidebar | First run of a job | Inbox badge |
| First approval | Hire offer, invite line (next Home visit), role ask if unknown | `first_approval` | Autopilot, write rules |
| First hire | Agent in the sidebar Team list, its schedule, Agents > Jobs | `agent_created` | Automations builder entry on Home |
| 5 unedited approvals for one agent | "Let her send these on her own?" (autopilot offer, exists, `README.md:116`) | Count | Autopilot switch in job settings stays visible but off |
| Day 2 | Brief row, reach question | Next delivery time | |
| Day 3 to 7 | Second-job suggestion from repeated asks ("You asked about stalled deals 3 times. Make it a job?") | 3 similar asks (the Rox RSI gap, `README.md:11`) | Library recommendations beyond the first 4 |
| Admin only, any day | Write rules, kill switch, audit | Role Admin and a CRM with write-back | Members see "Needs an admin's approval" where it applies (`settings-first-principles.md:120`) |

### 4.2 Navigation stays stable

The sidebar does not grow or shrink as features unlock. Moving navigation under a person breaks "Consistency and standards" and their spatial memory (Nielsen heuristic 4). Disclosure happens inside pages: first-run empty states teach, advanced controls sit in More, and admin pages are filtered by role through 07's `requires: { role }` only. `requires: { stage: 'new' }` is not used to hide places. Places with no meaning before data (Artifacts, Events) already sit under "Show more" (01).

### 4.3 Contextual tips

| Rule | Value |
|---|---|
| Kind | Pull only: shown after a signal that the person would benefit now (first hover on an unfamiliar control, a repeated action, an error they can fix). Never on page load, never as a sequence (Laubheimer 2023) |
| Form | 1 popover, 1 line at most 80 characters, at most 1 action, an X. No arrows across the page, no dimmed overlay, no "1 of 4" |
| Quiet start | None in the first 60 seconds of a session and none while a dialog, sheet or the checklist panel is open |
| Global cap | At most 1 tip per day, 3 per week, per person |
| Per-tip cap | Each tip at most twice, at least 7 days apart; never again after X or after its action is used once |
| Memory | `state.tips[tipId] = { shownAt[], dismissedAt, usedAt }` on the account (server later), so dismissal holds across devices. Not `localStorage` |
| Kill | Settings > Account > Notifications: "Show tips" switch, on by default |
| Measurement | `tip_shown`, `tip_dismissed`, `tip_used` {tip}; a tip with a used rate under 10% after 200 shows is removed |

Initial tip list (each tied to a signal): `⌘K` after the third sidebar trip to the same page in a session; Edit inside an approval after the second Skip of a similar update ("Edit to correct it. Raya learns from the change."); `@` mention after a chat names a teammate's account; Undo after the first approval made within 5 seconds of opening a card.

### 4.4 What's new

- Lives in the user menu Help submenu as a `SideSheet` 480 (PLAN §8.3.1 `WhatsNewSheet`). Entries: date, title at most 5 words, 1 line at most 80 characters, optional "Try it" that deep links.
- Seen state on the account: `whatsNewSeenAt` is set to sign-up time, so a new account has no badge (fixes P19). The badge is a dot on the avatar only for entries newer than the last open, and only after the person's first approval (no announcements before activation).
- Never a modal on launch, never a toast. An entry relevant to something the person uses may show as 1 tip under §4.3 rules, counted against the caps.

### 4.5 First-run empty vs later empty (for 08 §8)

08 #8 defines 5 list states. The first two differ by history, not by count:

| | First-run empty | Cleared (later) empty |
|---|---|---|
| Means | Nothing has ever been here for this person | Things were here, all handled |
| Detect | No record of that kind ever created, synced or decided in this account | At least 1 decided, deleted or archived |
| Content | Ghosted preview of what will appear (2 to 3 skeleton-like rows, labelled "Example", not real data), title, 1 line on where items come from, 1 primary that starts the source | Title in past tense, 1 line with the last decision time, no teaching, optional link to the history tab |
| Tone | Teaching, direct pathway (Kaplan 2021: system status, learning cue, direct pathway) | Calm confirmation |
| Example (Inbox) | "Nothing to review yet" / "Agents' drafts and CRM updates wait here for you." / Check my deals | "All caught up" / "Last decision 4:12 PM." / Approved |

Per page, first-run copy (title at most 6 words, line at most 80 characters, PLAN §9.5):

| Page | Title | Line | Primary |
|---|---|---|---|
| Deals | No deals yet | Connect your CRM or import a sheet. Raya reads first. | Connect deals |
| Companies | No companies yet | They come from your CRM, your email or a sheet. | Connect deals |
| People | No people yet | Raya adds people from your CRM and email threads. | Connect email |
| Inbox (Review) | Nothing to review yet | Agents' drafts and CRM updates wait here for you. | Check my deals |
| Agents | No agents yet | Give an agent a job, like checking deals every morning. | Pick a job |
| Threads | No threads yet | Ask Raya something on Home to start one. (exists) | Ask Raya |
| Morning brief | Your first brief is on its way | It comes the morning after your first approval. | Check my deals |
| Automations | No automations yet | Describe a routine and Raya drafts the steps. | New automation |
| Knowledge | Nothing here yet | Add files or facts Raya should use in drafts. | Add a file |

Filtered empty stays "No deals match" with "Clear filters", and shows only when a filter or search is applied (fixes P15).

---

## 5. Edge cases

### 5.1 Skip everything

The person presses Skip for now on the card and types a question. Home shows the composer, 4 chips including "Research a company" (fix P10), and the pill. Nothing nags: the next ask for an app comes from an action. The pill stays until hidden or day 14. Answering anything in chat that needs deals offers "Connect deals" or "Use sample deals" inline as lettered choices.

### 5.2 Abandon mid-setup and return

Persistence follows 08: onboarding answers are model A (autosave per step) and the step is in the URL (`?step=`, 08 §4.1, F40 row).

| Left during | What is saved | On return |
|---|---|---|
| First-run card, before picking | Nothing to save | Card shows again |
| Consent sheet, before Allow | Choice of app (store) | Pill item 1 reads "Continue" with "Allow access to HubSpot"; Home card in compact form "Finish connecting HubSpot." Continue |
| OAuth at the provider, tab closed | `conn[app]` not created (closing clears the timer, `ConnectSheet.jsx:58-67`) | Same as above |
| First sync | Sync resumes from its cursor (`mvp-data-onboarding.md:97`) | Sidebar status shows progress; nothing to redo |
| Build chat mid-answers | `state.build` (exists, `Build.jsx:37`) | `#/build` resumes at the open question; Home card line "Finish setting up your CRM." Continue (replaces the stale "Step 1 of 4", `Sync.jsx:56`) |
| Import mid-mapping | Import session, IndexedDB 7 days (08 §4.1) | Import card "Resume import of deals.csv. 8 of 12 columns mapped." (08 §3.5) |
| First task result not approved | Draft or review item pending (store) | Home approvals row "1 update waits for you" |
| Composer text | `raya:composer:v1:<user>:home` (08 §4.1) | Text is back in the box |

The resume line never stacks: at most 1 resume line on Home, the most recent unfinished thing.

### 5.3 Consent denied or failed

| Case | Copy | Actions | Then |
|---|---|---|---|
| Cancel in the sheet | (sheet closes) | | First-run card stays; no penalty, no second ask this session |
| Denied at the provider | HubSpot did not connect. Nothing was shared. | Try again, Use sample deals | Sample path is equal weight, never a dead end |
| Provider error | HubSpot is not responding. Nothing was shared. | Try again, Not now | Logs `connect_failed` {app, reason} |
| Admin approval needed (Google Workspace policy) | Your Google admin needs to approve Raya. Nothing was shared. | Copy request, Use sample deals | Item 1 shows "Waiting on your Google admin" |
| Token expires later | HubSpot needs reconnecting. Your deals stay. | Reconnect | Data kept (`holdsNeed`, `connect.js:21`) |

### 5.4 Admin-only permissions (waiting on admin)

- A non-admin picks Salesforce: the sheet says "Your admin connects Salesforce for the whole team." with "Ask your admin" (primary) and "Use sample deals". Asking needs a name or email if Raya cannot find the admin: "Who looks after Salesforce?" with an email field.
- The request is a real object (`admin.requests`): the admin gets an Inbox item "Ben asked you to connect Salesforce." with Connect; the requester's item 1 reads "Waiting on Taylor. Asked 2 h ago." and after 24 hours offers "Remind".
- While waiting, the requester's first task runs on sample deals or public data, and approvals that need a higher role say "Needs an admin's approval" in place (`admin.js`).
- An admin who connects a sandbox first sees the sandbox banner (existing) and the first task runs against it; first-run copy says "test workspace" where it applies.

### 5.5 Invited user joining an existing workspace

A different first run, because the workspace, CRM and agents already exist:

```
 Good morning, Priya.
 Taylor added you to Acme on Raya.
 +--------------------------------------------------------------+
 | Ask Raya                                                     |
 +--------------------------------------------------------------+
  [ Check my deals ]  [ Draft my follow-ups ]  [ Meet the agents ]

 Salesforce   Connected by your admin
 Email        Connect yours so drafts send from you.     [ Connect ]
```

- No first-run card about where deals live, no Build chat (fixes P2). The CRM row reads "Connected by your admin" (exists for Members, `README.md:64`).
- "Check my deals" is scoped to deals they own. The checklist for a Member has 3 items: Connect your email, Approve your first update, Read your first brief.
- The invite landing names the workspace, not only the inviter, and offers the sign-in methods directly (no Accept step that signs someone out): H1 "Taylor Reed invited you", line "Join Acme on Raya as a Member."
- If the visitor is signed in to another account, the landing says which: "You're signed in as Ben (Ben's workspace)." with "Join as Ben" and "Use another account". "Accepting starts a new account" (`Auth.jsx:58`) goes.
- Dead or used links keep today's copy (`Auth.jsx:19-24`) and add "Start free" only for signed-out visitors (exists).

### 5.6 Mobile first run

- Sign-up works at 390 today with no sideways scroll (`get-started-ux-2026-11-10.md:16`); keep it.
- Home: greeting with no 20vh pad (PLAN void rule 1), the first-run card as a list of 5 full-width rows (48px each), pill above the composer suggestions.
- Consent sheets become bottom sheets (PLAN §7.I `vaul`). OAuth opens the provider in the same tab and returns to the chat.
- The first task and first approval work fully on a phone; the approval card's 2 buttons are full width.
- Build chat, sheet import and mapping open on phones but show 1 line at the top: "Easier on a computer. Your place is saved." No block.
- Invited AEs on phones: the email connect uses the phone's account picker where the provider offers it.

### 5.7 Other

- **Returning to a signed-out browser**: Sign in tab opens by default only when this browser holds a saved account (fix P4).
- **Website deep link with `next`**: `next` wins over the first-run card for the first screen; the card waits on Home.
- **Two tabs during onboarding**: 08 #10 risk applies; onboarding writes go through the same store broadcast (08 §3.2 cross-tab).
- **Delete account and start over**: starts a fresh first run at next sign-in (exists, `store.jsx:1002`).

---

## 6. Measurement

### 6.1 Events per step

Existing events keep their names. New ones are marked.

| Step | Events | Key props |
|---|---|---|
| Sign-in viewed | `signin_viewed` (new) | mode, has_next, invite |
| Method picked | `signup_started` (exists) | method, next, invite |
| Account created | `signup_completed` (exists) | method, invite |
| First-run card shown | `first_run_shown` (new) | variant: owner, member |
| Source answered | `deals_source_picked` (new) | source, admin |
| Consent | `connect_prompt_shown`, `connect_success`, `connect_cancelled`, `connect_admin_pending`, `connect_admin_asked` (exist), `connect_failed` (new) | app, need, origin, ms_open |
| Sync done | `sync_completed` (new) | app, counts, ms |
| Sample chosen | `sample_used` (new) | object, from |
| First task | `job_run_start`, `job_output_shown` (exist) | job, source (crm, sample, public) |
| First win | `first_win` (exists) | ttfs_ms |
| First approval | `first_approval` (new, derived once per account) | event, ms_from_signup, source |
| Undo of first approval | `first_approval_undone` (new) | ms |
| Hire offer | `hire_offer_shown`, `hire_offer_answered` (new) | answer, template |
| Hired | `agent_created` (exists) | template, from: offer, library |
| Checklist | `checklist_opened`, `checklist_item_clicked`, `checklist_completed`, `getting_started_hidden` (exists) | item, done, total |
| Resume | `resume_shown`, `resume_clicked` (new) | what |
| Invite | `invite_prompt_shown`, `invite_prompt_clicked` (exist), `invite_created`, `invite_accepted` (new) | from, role |
| Admin request | `admin_request_sent`, `admin_request_fulfilled` (new) | app, hours |
| Role | `role_set` (exists) | role, inferred |
| Day 2 | `visit` (exists), `brief_issued` (exists), `brief_opened` (exists), `brief_reach_set` (new) | day_index, channel |
| Tips | `tip_shown`, `tip_dismissed`, `tip_used` (new) | tip |
| What's new | `whats_new_opened`, `whats_new_try` (new) | entry |

Every event carries `stage`, `day_index` (days since sign-up) and `seat` (owner, member). The prototype keeps them in `state.analytics`; the backend later.

### 6.2 Funnel

```
signin_viewed
 -> signup_completed                         (sign-up conversion)
 -> first_run_shown
 -> deals_source_picked  or  sample_used  or  skipped
 -> connect_success (crm)  [or sample/public branch]
 -> job_output_shown
 -> first_approval            <- ACTIVATED (within 24 h)
 -> agent_created
 -> brief_opened, day_index >= 1        <- HABIT
 -> invite_created -> invite_accepted   <- TEAM
```

Report each step as a share of the previous, split by source (CRM, sample, public data, skipped) and by seat (owner, invited member). The 3 drop points to watch first: card to source picked, consent shown to connect success, output shown to first approval.

### 6.3 Headline metrics

| Metric | Definition |
|---|---|
| Activation rate | Accounts with a non-sample `first_approval` within 24 h of `signup_completed` |
| Time to value | Median `ms_from_signup` on `first_approval` |
| Consent completion | `connect_success` / `connect_prompt_shown`, per app and origin |
| Sample-to-real | Accounts with `sample_used` that later `connect_success` a CRM within 7 days |
| Day 2 return | Accounts with `brief_opened` or `visit` on day_index 1 |
| Week 1 depth | Accounts with at least 3 non-sample approvals by day 7 |
| Team expansion | Workspaces with a second `signup_completed` {invite: true} by day 14 |
| Undo after first approval | `first_approval_undone` / `first_approval` (trust signal; high means the first change was wrong) |

---

## 7. Copy

All strings exact. Buttons at most 3 words, toasts at most 60 characters, titles at most 6 words, lines at most 80 characters (PLAN §9.5).

### 7.1 Sign in and sign up (`#/signin`)

| Element | Copy |
|---|---|
| Tabs | Start free · Sign in |
| Start free H1 | Start free |
| Start free line | Hire AI agents for pipeline, renewals and the CRM. |
| Methods | Continue with Google · Continue with Slack · Continue with Telegram |
| Under methods | Free to start. No card needed. *(pending the pricing call, §8 Q4)* |
| Foot | Nothing sends or writes without your approval. |
| Sign in H1 | Welcome back |
| Sign in line | Use the way you signed up. |
| Saved account note (only with a saved account) | This browser has your account. Sign in to get it back. |
| Link sent H1 | Check Slack |
| Link sent line | Link sent. It works once, for 10 minutes. |
| Link expired H1 | This link expired |
| Link expired buttons | Send new link · Use another way |

### 7.2 Invite landing (`#/invite/:code`)

| Element | Copy |
|---|---|
| H1 | Taylor Reed invited you |
| Line | Join Acme on Raya as a Member. |
| Signed in elsewhere | You're signed in as Ben (Ben's workspace). |
| Buttons, signed in elsewhere | Join as Ben · Use another account |
| Dead link H1 | This invite does not work |
| Dead link lines | This link was turned off. Ask Taylor for a new one. · This link has been used up. Ask for a new one. |
| Dead link button | Start free |

### 7.3 First Home and the first-run card

| Element | Copy |
|---|---|
| Greeting | Good morning, Ben. *(afternoon, evening by clock)* |
| Line under greeting (new account) | Your agents keep deals and follow-ups current. You approve every change. |
| Card title | Where do your deals live? |
| Card line | Raya reads first and changes nothing. |
| Options | Salesforce · HubSpot · Another CRM · A spreadsheet · Nowhere yet |
| Card links | Try sample deals · Skip for now |
| Another CRM picker title | Which CRM? |
| Another CRM footer | Not listed? Import a spreadsheet. |
| Nowhere yet confirm | Raya builds your pipeline from your inbox. You approve every record. · Set up in chat |
| Compact resume lines | Finish connecting HubSpot. · Finish setting up your CRM. · Connect your deals to get a morning brief. |
| Compact resume button | Continue |
| Chips (no source yet) | Research a company · Check sample deals · Build pipeline · Save a renewal |
| Chips (CRM connected) | Check my deals · Research a company · Build pipeline · Save a renewal |

### 7.4 Consent and connect

| Element | Copy |
|---|---|
| Title | Connect HubSpot |
| Rows | Raya can read · Raya can write · Raya never |
| Write-back off note | Only changes you approve. Off until you turn on write-back. |
| Buttons | Cancel · Allow access |
| Progress row | Reading HubSpot · 7 deals, 42 companies so far |
| Result line | HubSpot connected. 7 open deals. |
| Result primary (from the card) | Check my deals |
| Result primary (from a draft) | Back to draft |
| Result primary (from a hire) | Start the job |
| Member, Salesforce | Your admin connects Salesforce for the whole team. |
| Member buttons | Ask your admin · Use sample deals |
| Ask admin field | Who looks after Salesforce? |
| Asked line | Asked Taylor to connect Salesforce. Nothing was shared. |
| Denied | HubSpot did not connect. Nothing was shared. |
| Denied buttons | Try again · Use sample deals |
| Provider error | HubSpot is not responding. Nothing was shared. |
| Google admin | Your Google admin needs to approve Raya. Nothing was shared. |
| Google admin buttons | Copy request · Use sample deals |
| Expired | HubSpot needs reconnecting. Your deals stay. |
| Email asked at send | Connect your email to send this from your address. |
| Sample swap toast | Sample deals removed. 7 deals from HubSpot. |

### 7.5 First task, approval, hire

| Element | Copy |
|---|---|
| Chat title | Check my deals |
| Steps (AI working) | Read 7 open deals in HubSpot · Compared each with past deals at the same stage · Checked the last activity on each · Drafted 3 updates |
| Result heading | 3 deals are likely to slip. |
| No risk result | No open deal looks late. 7 checked. |
| Card status | Waits for you |
| Card buttons | Edit · Approve |
| Sample card button | Approve sample |
| More line | 2 more updates are waiting in your Inbox. |
| Committed line, CRM | Next step updated in HubSpot. |
| Committed line, email | Sending to Lena Ortiz. |
| Undo toast | Next step updated. *(with Undo, 8 s)* |
| Raya after first approval | Done. That's your first approved update. |
| Hire offer | Want me to check your deals every morning? |
| Hire options | A · Yes, every morning at 8:00 · B · Not now |
| Hire toast | Forecast Analyst hired. *(with Undo)* |
| Role ask (only if unknown) | What's your role? It sets which jobs Raya suggests. |
| Role options | Revenue leader · Sales manager · Account executive · SDR · RevOps · Founder |
| Library card action | Hire |
| Library panel primary | Hire · Connect and hire |
| Research draft buttons | Approve and send · Edit · More |

### 7.6 Getting started

| Element | Copy |
|---|---|
| Pill | Getting started · 2 of 5 |
| Panel title | Getting started |
| Item 1 | Connect your deals · done: HubSpot connected. · open: Raya reads first and changes nothing. · button: Connect · waiting: Waiting on Taylor. Asked 2 h ago. · button: Remind |
| Item 2 | Approve your first update · done: Approved 3 min ago. · open: Raya drafts the change. You approve it. · button: Check my deals |
| Item 3 | Give an agent a job · done: Forecast Analyst checks deals at 8:00. · open: Check your deals every morning. · button: Pick a job |
| Item 4 | Bring your team · done: 2 invites sent. · open: Invite your team, or your admin. · button: Invite |
| Item 5 | Read your first brief · done: Read today. · open: Ready tomorrow at 8:00. · blocked: Your first brief comes after your first approval. |
| Panel foot | Hide |
| Finished pill (that session) | Set up |
| User menu row | Set up Raya · 2 / 5 |
| Bring back | Show getting started |
| `#/get-started` H1 and meta | Set up Raya · 2 of 5 done |

### 7.7 Invite

| Element | Copy |
|---|---|
| Home line | Raya works better with your team. |
| Home line buttons | Invite team · X (Dismiss) |
| Home line, admin variant | Bring your admin in to connect Salesforce. · Invite admin |
| Dialog title | Invite your team |
| Fields | Work emails · Role |
| Link row | Or share a link · Copy link |
| Buttons | Cancel · Send invites |
| Toast | 2 invites sent. Sending is simulated. |
| Link copied toast | Link copied. |

### 7.8 Day 2 and the brief

| Element | Copy |
|---|---|
| Home brief row | Your morning brief · 3 changes · 2 deals going quiet · Open brief |
| Home approvals row | 2 updates wait for you · Review 2 |
| Brief H1 (first) | Your first brief |
| Brief meta | Since yesterday, 6:40 PM |
| Missing app line | Meetings today needs your calendar. · Connect |
| Quiet day | No deals moved since yesterday. 7 open, none going quiet. |
| Reach question | Where should Raya send this each morning? |
| Reach options | Slack · Email · Only here |
| Reach toast | Brief goes to Slack at 8:00. |
| Next brief line | Next brief tomorrow at 8:00. · Change time |

### 7.9 Sample data

| Element | Copy |
|---|---|
| Band | Sample deals. Not your pipeline. |
| Band actions | Use my CRM · Clear sample |
| Chip | Sample |
| Research picker label | Sample companies |
| Clear toast | Sample deals cleared. |

### 7.10 Empty states, tips, what's new

Empty states: §4.5 table. Tips (each at most 80 characters, 1 action):

| Tip | Copy | Action |
|---|---|---|
| Search | Jump anywhere with ⌘K. | Try it |
| Edit to teach | Edit to correct it. Raya learns from the change. | Edit |
| Autopilot (exists) | Isha's last 5 drafts went out unedited. Let her send these on her own? | Turn on |
| Repeated ask | You asked about stalled deals 3 times. Make it a job? | Make a job |

What's new: sheet title "What's new"; entry "Try it" link; no badge text other than the dot.

---

## 8. Open questions for the user

1. **Build your CRM on Home (founder decision, 11 Nov 2026, `Workspace.jsx:145-147`).** This plan moves it behind the "Nowhere yet" answer, because the ICP buyer already runs Salesforce or HubSpot. Keep Build as everyone's first screen, or route by the answer?
2. **The aha needs approvable CRM updates from "Check my deals".** Today `pipeline_risk` returns a read-out and review items need an email source (`store.jsx:718-721`). Is it acceptable for the prototype to draft next-step and close-date updates from CRM activity alone, so the CRM path can reach an approval without email?
3. **One checklist of 5.** This replaces the 10-step Get started page (and amends PLAN §10.6) and changes messaging doc §4 (step order, "Meet your teammate" folded into hire, "Bring your team" added). Agree, and should `docs/messaging-and-lifecycle.md` be updated as the single source?
4. **Pricing line at sign-up.** "14-day free trial", "Starter, free to start" and a paid Starter (`settings-first-principles.md:182`) all exist. Which one should the sign-up card say, or should it say nothing until pricing is set?
5. **Welcome chat.** It is unreachable today (P1). Delete it (its answers relocated per §1.4), or keep it as an optional "Tell Raya about your team" step inside Settings?

---

## Appendix A. Screenshot index (`docs/frontend-foundation/onboarding/shots/`)

| File | Shows |
|---|---|
| `01-signin-start-1440.png`, `-390.png` | Start free card, "This browser has an account" on a first visit (P4), prototype links |
| `02-start-free-lands-on-build-1440.png`, `-390.png` | Continue with Google lands on `#/home` as the Build chat, not Welcome (P1) |
| `08-home-build-1440.png`, `-390.png` | Build gate on Home; Yes button below the fold on 390 |
| `09-home-connect-first-1440.png`, `-390.png` | "What do you use today?" after skipping Build |
| `10-home-first-run-1440.png`, `-390.png` | Settled first Home; pill below the fold on 390 (P20) |
| `11-getting-started-open-1440.png`, `-390.png` | Pill panel, 5 equal buttons |
| `12-empty-*.png` | Empty pages for a new account: get-started, agents, agents_explore, review, brief, pipeline, accounts, connectors, chats, settings_team |
| `14-library-1440.png`, `30-library-detail-1440.png`, `31-library-job-panel-1440.png` | Library, no direct hire (P12) |
| `15` to `19` invite files | Invite landing signed in and out, dead link, join sign-in, invited Member on Build as Admin (P2) |
| `20-menu-new-user-home-1440.png` | Prototype "Start as new user" path |
| `21-welcome-direct-q1-1440.png` | Welcome chat when opened directly |
| `22-connect-pick-app-1440.png`, `23-consent-1440.png`, `24-connect-result-1440.png`, `25-home-after-connect-1440.png` | Email consent from the pill: pick app, consent with "Simulate:", result, Home syncing |
| `26-home-cards-no-research-chip-1440.png` | First value chip missing on new Home (P10) |
| `27-research-result-1440.png` | First result: routing line (P13), 6 controls (P14) |
| `33-approve-needs-email-1440.png`, `34-after-allow-1440.png`, `35-after-send-1440.png`, `36-connect-result-over-sent-draft-1440.png` | First approval through just-in-time email consent |
| `37-home-after-first-approval-1440.png` | Pill "2 of 5", invite line |
| `38-connect-and-add-1440.png`, `39-consent-crm-1440.png`, `40-crm-result-1440.png`, `41-first-meeting-1440.png` | Hire with CRM consent; first meeting rename question (P11) under the connect result |
| `42-brief-after-crm-1440.png`, `43-review-after-crm-1440.png` | Brief after HubSpot (stale "Connect your CRM", P16); Review "All clear" (P17) |

## Appendix B. Scripts (`docs/frontend-foundation/onboarding/scripts/`)

| Script | Covers |
|---|---|
| `capture-first-run.mjs` | Sign-up, Build gate, connect card, settled Home, pill, empty pages, invite paths, prototype new-user path, at 1440 and 390 |
| `capture-first-value.mjs` | Welcome opened directly, consent from the pill, library |
| `capture-first-value-2.mjs` | Consent with Google Workspace, first result from the composer |
| `capture-first-value-3.mjs` | Approve and send without email, just-in-time consent, first approval, event log |
| `capture-first-meeting.mjs` | Hire with Connect and add, CRM consent, first meeting, brief and review after the CRM |

Run any of them with `BASE=http://localhost:5175/ node <script>`; each uses `puppeteer-core` from the local npx cache (override with `PUPPETEER_CORE`) and a fresh Chrome profile, and clears `localStorage` only inside that profile.

## Appendix C. Sources

- Page Laubheimer, "Onboarding Tutorials vs. Contextual Help", Nielsen Norman Group, 12 Feb 2023: tutorials interrupt, are often skipped and quickly forgotten; push revelations are shown out of context, pull revelations are triggered by a signal that the user would benefit now.
- Alita Kendrick, "Mobile-App Onboarding: An Analysis of Components and Techniques", Nielsen Norman Group, 21 Jun 2020: deck-of-cards onboarding is not recommended; skip onboarding unless the app needs information to start, is tailored by it, or has unfamiliar features.
- Kate Kaplan, "Designing Empty States in Complex Applications: 3 Guidelines", Nielsen Norman Group, 19 Sep 2021: communicate system status, give learning cues, give direct pathways.
- Jakob Nielsen, "Progressive Disclosure", Nielsen Norman Group, 3 Dec 2006: show the few most important options first, the split must be right, the path to secondary options must be obvious.
- Jakob Nielsen, "10 Usability Heuristics for User Interface Design" (1994, reviewed 2024): used here as visibility of system status (sync, checklist), consistency and standards (stable nav), user control and freedom (Skip, Undo), recognition rather than recall (resume lines), aesthetic and minimalist design (1 question).
- HIMS UI godbook: `SKILL.md` principles 1 to 3 (simple, parity floor, UX upgrades are ours), `references/design-judgement.md` §1 (start from the job), §3 (one clear next step, disabled actions say why), §4 (container follows the task), §7 (back returns where you came from, typed input never lost), §8 (prove it with real states); `references/applying-to-a-new-module.md` §2 and §3 (personas, scenarios).
- Raya docs: `README.md:38-51`, `docs/messaging-and-lifecycle.md:20,47-73,78`, `docs/product-principles.md:22-38`, `docs/icp-india-revenue-leaders.md:5-38`, `docs/mvp-data-onboarding.md:14-38`, `docs/get-started-ux-2026-11-10.md`, `docs/onboarding-inputs-2026-11-11.md`, `docs/settings-first-principles.md:113-121,179-183`, `docs/ux-e2e-happy-flow-2026-11-09.md`.
