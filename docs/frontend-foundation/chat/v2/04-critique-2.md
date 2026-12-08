# Chat v2 review after rounds three to five

The prototype uses the [card architecture](10-card-architecture.md) and the final [palette](../../color/palette.css). The examples run locally. Recorded microphone input uses browser permission and Web Audio, and the scene picker supplies named sample and permission-denied states. Speech transcription uses the browser's speech recognition capability where available. Source documents and CRM actions in this prototype use seeded data.

## Round three

| Point | Verdict | Evidence |
|---:|---|---|
| 1 | Pass | Fixed card header and footer with the shared typed body kit. |
| 2 | Pass | One quiet subtext line below the title. The later-round rule keeps a single status tag beside the title. |
| 3 | Pass | Quiet author and source disclosure in the card footer. |
| 4 | Pass | Include, Field, Current, Proposed and Source render as a semantic table. |
| 5 | Pass | Current and proposed use the same horizontal row. Mobile keeps all columns and compacts long values and source targets. |
| 6 | Pass | Vertical solid dots and 36px tonal header tiles with 20px solid glyphs. |
| 7 | Pass | Shared 1px signature stroke. The later-round wash is confined to the header corner. |
| 8 | Pass | Compact body rhythm and separate footer divider. |
| 9 | Pass | Unembellished table rules and a simple metric line with labeled endpoints. |
| 10 | Pass | Summary value, risk group and timeline sit in reading order. Approval is categorical status. |
| 11 | Pass | Email refinement prompts appear after the card. |
| 12 | Pass | Text-first Apply, error-toned dismissal, trailing arrows for navigation. |
| 13 | Pass | Distinct turn footer and grouped composer controls. |
| 14 | Pass | Follow-up prompts use 1px AI edges and fully round outlines. |
| 15 | Pass | Plain composer interior. The later-round AI edge and external glow appear on focus. |
| 16 | Pass | Recording takes over the footer, including while paused and while transcribing. |
| 17 | Pass | Borderless tonal teammate pill with local original Raya faces. |
| 18 | Pass | One toolbar row with stable groups and split mic control. |
| 19 | Pass | Contextual welcome groups a primary brief, task starters and recent threads. Home closes the gap to its composer. |
| 20 | Pass | Four full capture sets for all 14 families in light and dark at 1440 and 390. |

## Round four

| Point | Verdict | Evidence |
|---:|---|---|
| 1 | Pass | Plain card surface, same signature stroke and a low-opacity corner tint that ends inside the header. |
| 2 | Pass | Tiles and categorical status keep distinct tonal treatments on the neutral shell. |
| 3 | Pass | Vertical solid dots in card overflow. |
| 4 | Pass | Matching hairline divider tokens, padding and distinct metadata and action zones. |
| 5 | Pass | Apply count and Undo timer each use a nested tonal tag. |
| 6 | Pass | Undo arrow, countdown tag and an outlined Open record with trailing arrow. |
| 7 | Pass | Hugging 32px tonal primary and secondary actions, aligned as a pair. |
| 8 | Pass | Document, mail, people, chart, warning and refresh glyphs identify the relevant family or action. |
| 9 | Pass | Same color and geometry contract across the four gallery states. |

## Round five

| Point | Verdict | Evidence |
|---:|---|---|
| 1 | Pass | Decision table in the card architecture. |
| 2 | Pass | Negotiation and other categorical states follow the title. |
| 3 | Pass | Owner, update time and connector sit on a separate line with thin vertical rules. |
| 4 | Pass | Header tags represent categories. Counts have separate treatment. |
| 5 | Pass | Architecture lists field treatment and placement for header and footer values. |
| 6 | Pass | Selected mode shows icon and label. Other mode keeps its accessible name and tooltip. |
| 7 | Pass | Teammate menu lists face, name and role. Arrow keys and Enter select and preserve draft. |
| 8 | Pass | Attach, mode and teammate anchor the left. Voice and send share the right. |
| 9 | Pass | Idle, focused, typing, sending, working, recording and Talk have separate Chrome captures. |
| 10 | Pass | Focus within styles the full composer with no second textarea ring. |
| 11 | Pass | Clicking inert padding places focus in the textarea. |
| 12 | Pass | Resting neutral hairline, focused 1px stroke and soft external glow. |
| 13 | Pass | Raya spark and question bubble provide distinct mode icons. |
| 14 | Pass | One compact toolbar row and an integrated microphone split button. |
| 15 | Pass | 12px tertiary helper appears for mode changes or while the mode control is in use. |
| 16 | Pass | Tonal scope shows a remove affordance on hover and keyboard focus. |
| 17 | Pass | 17px borderless tonal citation numbers, 11px Geist Mono, source preview and seeded document activation. The turn’s source list repeats the same numbers. |

## Evidence and remaining limits

- [Full gallery, light](shots/round-five/gallery-pending-light-1440.png), [full gallery, dark](shots/round-five/gallery-partial-dark-1440.png), [phone gallery, dark](shots/round-five/gallery-pending-dark-390.png).
- [Home, light](shots/round-five/home-light-1440.png), [phone composer focus, dark](shots/round-five/focus-agent-dark-390.png), [phone Talk recording, light](shots/round-five/talk-light-390.png), [applied receipt, light](shots/round-five/applied-light-1440.png).
- [Citation preview](shots/round-five/citation-preview-light-1440.png), [source document](shots/round-five/citation-document-light-1440.png), [number map](shots/round-five/citation-list-dark-1440.png).
- [Browser assertions](shots/round-five/verification.json) record 745 checks across four viewport widths and both palettes. [The 336-combination layout run](shots/round-five/layout.json) found zero violations or browser errors. [The focused source recheck](shots/round-five/targeted-final.json) passed 20 checks, including modal width, focus restoration, local portraits and axe. Run the broader scene layout check with `node docs/frontend-foundation/chat/v2/tools/verify-browser.mjs`, using the Chrome environment in [the QA harness](../../build/qa/HARNESS.md). Run the tonal matrix check with `node docs/frontend-foundation/chat/v2/tools/contrast/check.mjs`.
- Record-bound writes, live model streaming and provider-backed voice turns remain application integration work. The chat prototype exercises their local transitions and recovers from stopped, denied, offline and partial scenes.

The independent final review spotted an earlier capture with a clipped close tooltip and a citation number on its own line. The refreshed document opens with the title focused. Escape returns focus to the source number. The reply now groups each number with its preceding phrase, and the phone document sheet spans the viewport. Rechecked in light and dark at 1440 and 390.
