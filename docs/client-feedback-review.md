# Client call feedback vs the build (9 Dec 2026)

Source: the review call with Mothi (client) and Praveen (partner), pasted by Shyam on 9 Dec 2026.
Status is checked against branch `raya-chat-shell` (thread shell, `?shell=legacy` keeps the old one).

## What Mothi wants, in one line

Raya is **a smarter CRM that works like a human CRM admin**. Chat is the product; pages are only for looking.
He values **UX over UI**, wants **no SaaS feel and no forms**, and wants us to **stay specific** (a Swiss army knife,
few patterns and components, not everything Claude can generate).

## Priority he set for this month

1. **Onboarding** (mission critical, activation). In chat, from sign-up on, no forms.
2. **Import**. Asked for separately after onboarding; reachable from chat (+ menu) and from Settings.
3. **Records**, mainly meetings and events: too much text today; simple lists.

Cosmetics wait.

## Feedback, item by item

| # | What he said | Status | Where it stands / what is left |
|---|---|---|---|
| 1 | Chat is the main surface (like Claude, Grok, Gemini); dashboards are only for viewing; artifacts open beside the chat | Done | Thread shell, centred chat, artifact canvas beside the thread |
| 2 | Composer gradient "wave" feels heavy and powerful; make it subtle | Done | Thread-shell composer has no animated border (`quiet` in `ui.jsx`) |
| 3 | Remove the Agent / Ask only switch from the input; Raya should tell the difference | Done | Thread-shell composer has no mode pill; legacy still has it |
| 4 | Onboarding in chat from sign-up, **no forms at all** | Partial | Getting started chat with step cards. Left: UAT's 3 sign-up questions asked as chat cards (not the Welcome form); Google sign-in mock; Later and No CRM branches; free text that gets "I can help once setup is done" needs a real answer |
| 5 | Import after onboarding as its own ask; via chat and via Settings | Partial | + menu Import submenu and the onboarding import card (UAT sources) are done. Left: the separate "now import your lists" ask after setup ends; check the Settings entry in the thread shell |
| 6 | Records (meetings, events) are cluttered and wordy; show simple lists | Not started | No thread-shell pass on Meetings or Events yet |
| 7 | Agent blocks: liked (like Teams app cards); one header, content, footer pattern | Done | Agent blocks and the Showcase thread |
| 8 | Group blocks into buckets: **platform** (credits, invites, workspace notices), **agent** capabilities, **multiplayer** | Not started | Showcase groups by answer type, not by these 3 buckets |
| 9 | Bento feel, rounded everywhere; a sharp-edged box behind "All / Created by me" was a bug | Partial | Rounded cards and bubbles in the thread shell; the Artifacts page box needs a re-check |
| 10 | Icons: wants something more playful (Fluent-like, 1.25x); "not a major thing" | Open | Still Iconsax. Decide later, after UX |
| 11 | Voice is how people will use it most of the time | Partial | Mic and dictation exist; nothing voice-first yet |
| 12 | Vertical harness, sales only: events flow (import an events calendar or CSV, "who should I meet" by location and deal stage, lookalike accounts), business-card photo plus a voice note syncs to the CRM | Not started | The clearest proof of "why not just Grok"; good Showcase candidates once onboarding is done |
| 13 | Knowledge base like a notebook; scheduled tasks | Not checked | Exists in the legacy app; not reviewed in the thread shell |
| 14 | Placeholder that suggests what to do next on each page | Done | Composer tips per page |
| 15 | Study competitors as a product designer: Attio, Lightfield and the others he named, plus Grok and Gemini | Not started | No write-up yet |
| 16 | Keep it specific; fewer patterns; Claude over-generates | Risk | The Showcase now has many variants (charts, donut, run states). Keep them as a catalogue; don't add more until onboarding, import and records are done |

## Also from the call

- Projects is not in UAT and has no page (see handoff). Ask before building it.
- He said HITL and guardrails are table stakes, not the pitch. Trust lines stay short and quiet (now one shield line at the end of a turn).

## Suggested next order

1. Onboarding: UAT questions in chat, Google mock, every branch defined, no dead-end replies.
2. Import as its own step after setup, plus the Settings entry.
3. Meetings and Events as simple lists in the thread shell.
4. Bucket the agent blocks (platform, agent, multiplayer).
5. Events flow and the business-card capture as the first "vertical" demos.
