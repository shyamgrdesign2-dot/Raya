# Review call distilled (Mothi, Praveen, Shyam; 9 Dec 2026)

The source of truth for what the client expects. Read before any design decision. Distilled from the 1-hour transcript, plus Shyam's written follow-up.

## What Raya is

- **A smarter CRM.** One line, no buzzwords. It works like a human CRM admin for the sales team.
- **Vertical, not horizontal.** Grok, Gemini and Claude are generic. Raya ships deep, pre-built sales skills and end-to-end flows from lead generation to revenue.
- Human-in-the-loop and transparency (sources, citations, visible thinking) are table stakes. Every AI product has them, so they are not the pitch.
- Example of the vertical harness: import an events calendar (or CSV), then ask "who should I meet at this event". Raya answers by location, deal stage and lookalike accounts. At the event, a photo of a business card plus a voice note syncs straight into the CRM.

## How it should feel

- **Chat is the product.** Anything can be done in the chat; dashboards are only for viewing. Operations will mostly run through Telegram (later WhatsApp). About 90% of use will be by voice.
- **Like Grok, Gemini, Claude:** a central chat. Open Gemini or Grok and the template is the same: greeting, input, a few starters.
- **Layout: sidebar, then chat, then the object or artifact** (Claude's pattern). Information flows left to right. Do not dock the chat on the far right like a SaaS assistant.
- **Not SaaS-heavy.** The current UX patterns keep reinforcing a typical SaaS feel. From sign-up onwards it must not feel like SaaS: no forms in onboarding.
- **Subtle, rounded, bento.** Threads-style B2C polish: rounded edges, generous space, cards, an ink-blue accent with strong contrast. No sharp containers.
- **Kill the moving gradient wave** around the composer. A subtle AI gradient is acceptable for AI-only elements; neutral or green for normal clickables.
- **Remove the Agent / Ask switch.** One input; the agent decides.
- Icons: Mothi likes Fluent-style (Microsoft Teams, at 1.25x) or snappy icons; the current set felt stock. "Not a major thing today." (Decision for now: Lucide line set, see USER-RULES.)
- Act like a Swiss army knife: specific patterns and components, not lots of generated text.

## What the client valued

- **Agent blocks** (the chat cards with one header, content and footer anatomy; approve green, reject red, skip yellow; JSON per card). Mothi compares them to Microsoft Teams app cards and wants to keep and extend them. Group the card types into buckets: platform capabilities (credits, invites, workspace notices), agent capabilities, multiplayer.
- The email-drafts card: several drafts, each with Copy, Edit, Skip, Approve, plus Approve all, and a one-line reason for the confidence level.

## Priorities this month (UX first, cosmetics last)

1. **Onboarding**, mission critical for activation. Chat-led, like Perplexity's "Create your first teammate". Connect CRM, email, calendar, calls; trust markers (read only, you approve, undo, fully logged); "Do this later" always available.
2. **Import.** After onboarding, ask separately for import. Entry points: in chat (the + menu) and in Settings. Manual upload works too.
3. **Records and meetings** with far less text. Events and meetings as simple lists. Remove the clutter that generated copy added.
4. Knowledge base works like a notebook: what is dropped in the chat lands there. Scheduled tasks are simple.

## From Shyam's written follow-up (9 Dec 2026)

- No top bar at all.
- Neutral colours like Claude; no violet background or gradients.
- Minimal, well-sorted lists instead of big boxy cards (for example Connectors); collapsible sections.
- Remove the composer intro animation; plain chat box.
- Chat cards: keep them, slightly more compact, use the new icons.
- Use the Raya logo decided earlier instead of the plain word.
- Study competitor first-run UX: zero.inc, Attio, Lightfield, Clarify, Day.ai; Grok, Gemini, Meta, Perplexity for agent flows.
- Starter chips must change with what is connected, and the chat should guide the user through setup.
- Check the latest `main` of github.com/rayatech01/raya-app for every existing flow so nothing stops working. (Access pending: the local GitHub account cannot see that repo.)
