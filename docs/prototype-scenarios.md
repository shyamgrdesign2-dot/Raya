# Raya prototype: scenarios covered

The prototype runs fully in the browser on realistic sample data. Nothing is sent anywhere. To restart at any time, sign out and choose **Start free** for a new setup, or **Sign in** for the demo account. The **New user** and **Repeat user** buttons under the sign-in card skip straight to either one.

## Scenario 1: First visit

- Anyone opening the link for the first time lands signed out, on **Start free**.
- Sign-up works three ways: **Google**, **Slack** or **Telegram**.
  - Google shows its account picker and a consent screen first.
  - Slack and Telegram send a sign-in link to tap.

## Scenario 2: New user, the Getting started thread

- Raya greets the user in the centre of the page, then moves into the chat.
- **Getting started** is the only thread, pinned at the top with its progress (0 of 5). There is no showcase thread for a new user.
- **First look:** this runs on its own after Google access. Four steps run as a live timeline: calendar, email, people and companies, pipeline. The findings sit in the card footer: $412k across 7 deals, and 3 deals gone quiet.
- **About you:** Raya guesses the user's role, company, team size and industry. The user can confirm with **Looks right**, or use **Change** to pick from options. Once saved, the details stay on the card.

## Scenario 3: CRM connected

- Raya spots HubSpot in the inbox and suggests it first. Other CRMs can be picked instead.
- The connect step shows what Raya can read, what it can do, and what it never does.
- Once connected, the card turns green and says "HubSpot connected". Raya then reads the tools and shows a summary of deals, companies and meetings.

## Scenario 4: No CRM, start from a spreadsheet

- The user chooses "No CRM, start fresh", then drops in a spreadsheet. The review opens in a side panel with three parts: files, check and rows.
- Cases handled:
  - Clean file
  - Several files at once
  - PDF or other wrong file type rejected
  - Empty file flagged
  - Blank rows skipped
  - Unusual stage names fixed
  - Unmatched columns that ask for a decision
  - Duplicate deals
  - A column matched twice
- Nothing is saved until **Import**, and **Undo** is available right after.

## Scenario 5: Skipping steps

- The CRM, import and teammate steps can each be skipped with **Later**. Setup carries on, and progress shows what is left.

## Scenario 6: First teammate and finish

- Raya recommends a first teammate for the user's role (follow-ups for an account executive). Three other jobs are also offered.
- **Raya on your phone:** QR codes for Slack and Telegram.
- **All set:** four suggested questions above the message box. From here it is a normal chat.

## Scenario 7: Returning user

- **Sign in** (or **Repeat user**) opens the full workspace:
  - A greeting with what's waiting
  - Inbox (13 items)
  - Thread history
  - Showcase threads with every answer type
- A reload keeps the user signed in.

## Scenario 8: Sign out and back in

- Sign out returns to the sign-in page.
- **Sign in** brings the same account back as it was.
- **Start free** always begins a brand-new setup, so the first-time flow can be shown again at any time.
