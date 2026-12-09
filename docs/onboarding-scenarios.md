# Onboarding scenarios (thread shell)

Written 9 Dec 2026, fifth session. What a brand-new user sees, by how they arrive. "Getting started" is the onboarding chat;
the setup steps run across its top: 1 First look, 2 CRM, 3 Email and calendar, 4 Your pipeline, 5 First teammate.

Rule for every scenario: Raya speaks first, in one line, then shows one card. No forms. Each card has a clear yes, a Not now
(warning tonal), and Undo once done. Every Raya turn ends with Copy, Good, Bad and its time. Follow-up chips above the composer
always offer the next sensible thing.

## 1. Sign up with Google (Gmail) — built

1. Auth: Continue with Google → Google account picker → consent screen listing **Gmail (read), Calendar (read), Contacts (read)**
   → back in Raya. (Auth.jsx simulates the consent; a visible picker and consent screen is still to build, see plan item 3.)
2. Getting started opens. "Hi Ben 👋 I'm **Raya**. I keep your pipeline moving while you sell. Let me show you."
3. **Step 1, First look** card: "Want me to take a first look?" · Not now / Take a look.
   Take a look → a live timeline checks off: calendar (9 meetings, 4 with customers), 90 days of email (1,240, 312 with
   customers), people to companies (61 at 24), pipeline (7 open deals, $412k). Card ends "Your week, at a glance".
4. **What I found** highlight: $412k moving across 7 deals · 3 gone quiet · next call Helix Health tomorrow 10:00.
5. **Step 2, CRM**: "I also spotted **HubSpot** in your inbox. Is that where your deals live?" HubSpot first, "Spotted in
   your email". Step 3 (email) is already done by the Google sign-in, so it folds as connected.
6. Steps 4 and 5 as today (pipeline, first teammate). Then normal chat with follow-up chips.

## 2. Sign in from Telegram — to build

1. Auth: Continue with Telegram → Raya sends a sign-in link to the Telegram bot (exists: 10-minute link, Auth.jsx).
2. Opening the link signs in **and links Telegram as the reach channel** (Preferences → Where Raya reaches you).
3. Getting started opens with a different first line: "Hi Ben 👋 I'm **Raya**. I'll message you on Telegram when something
   needs you. First, let me see your work." Step 1 is **Connect Google or Outlook** (no Google sign-in to reuse), then the
   first look runs as in scenario 1.
4. A small confirmation card: "Telegram linked. Try it: send 'my day' to @RayaBot." with the bot's QR.

## 3. Sign in from Slack — to build

1. Auth: Continue with Slack → sign-in link in Slack DM (exists in Auth.jsx).
2. Signing in links Slack. First line: "Hi Ben 👋 I'm **Raya**. Mention **@Raya** in any Slack thread and I'll pick it up.
   First, let me see your work."
3. Step 1 is Connect Google or Outlook, then the first look. Extra card: "Add Raya to a channel" (choose #sales-deals etc.),
   reusing the SlackMention demo from Preferences.

## 4. First-time intro (any method) — partly built

- The intro is one line plus the first-look card. Value is said once, in that line. Trust is one shield line at the end of
  the CRM turn.
- If the user types instead of clicking: "yes", "go", "take a look" start the look; "not now", "later", "skip" pass it.
- Not now on the first look → "Sure. Then let's start with where your deals live." and the CRM card.
- UAT's 3 sign-up questions (role, company, goals): infer from the first look and confirm in one card ("You look like an
  AE at a 50-person SaaS company, selling mid-market. Right?" · Change / Looks right). Change opens the UAT choices inline.

## 5. Phone entry point (Slack and Telegram) — to build

A sticky tile at the sidebar bottom, above Getting started: "Raya on your phone" with Telegram and Slack logos. Click →
popover with a Telegram QR (scan to open @RayaBot), "Add to Slack", and "Message me on" choice. Dismiss hides it for 7 days;
it stays in Settings → Notifications.
