# Chat v2 feedback, round 3 (binding, applies to chat/prototypes/chat-v2.html, its card gallery and the composer)

Screenshots 55.png to 66.png in this folder show each problem. The designer's verdict: the generated cards and the composer look bad and need a real architecture pass, not tweaks. Apply every point app-wide where the same pattern exists.

## A. Generated card architecture (fix first)

1. Set ONE card architecture: a fixed HEADER and a fixed FOOTER that the system always decides, and a dynamic BODY that the AI fills from the block kit. Write it down as a spec (header slots, body block kit, footer slots, spacing) before restyling.
2. Header: title on line 1, ONE quiet subtext line under it (very subtle, muted, small). Never pile tag, provenance chip and subtext so they overlap. Separate meta with textual dividers (a thin vertical rule or a slash), not middle dots.
3. Provenance ("Suggested by Sachin") is not a header chip. Find a better home: a footer meta item ("Sachin suggested this, from 3 sources") or a quiet sticky strip at the card top edge. Pick one, apply everywhere.
4. Field changes (Close date, Stage, Amount with checkboxes) are a TABLE: use the table component (columns: include, field, current, proposed, source), not stacked rows.
5. Old to new values sit on ONE line ("~~Dec 20, 2026~~ to Jan 7, 2027"), using the horizontal space. Never stack old above new.
6. Overflow is the VERTICAL three dots (Iconsax more, bold, vertical) everywhere; tonal icon tiles a little larger, as in the reference system (32 to 36px tile, 18 to 20px icon).
7. Cards are not plain white: a very subtle background wash (a faint AI gradient fill for AI-authored cards, a faint neutral tone otherwise), plus the 1px signature stroke.
8. Too much white space inside cards: tighten the body rhythm. The footer always has a divider OR clear extra top padding; never crunch it against content.
9. Charts and lines inside cards: plain table rules for tables, simple lines for analytics, nothing decorative.
10. Record summary card: rework hierarchy (key numbers first, risk flags clearly grouped, timeline compact). The "approval" badge styling must be redone.
11. Suggested follow-up text that belongs to a card (e.g. under an email draft) sits BELOW the card, outside it, not inside.

## B. Footer CTAs and icons

12. Footer buttons: decide icon usage deliberately. Primary text action ("Apply 2") may have no icon. "Open record" style actions use a trailing chevron or arrow AFTER the text, not a random leading icon. Destructive ("Not now" or reject) in the error tone without an icon if cleaner. No icon that fails to render.
13. The whole chat footer and composer footer need a dedicated redesign pass.

## C. Suggestion chips

14. Suggestive text (follow-up suggestions, prompt chips) gets a distinct shape: fully rounded pill radius with a subtle AI hairline, so it is never confused with other text or buttons.

## D. Composer

15. Agent mode: remove the full gradient background wash on the composer. Use the 1px gradient stroke plus a soft outer glow or shadow for the active state; the inside stays the plain surface.
16. While the mic is active: send, attach and other footer controls are disabled or hidden; the recording UI owns the footer.
17. The teammate/agent selector: no outer stroke; use a tonal or subtle gradient fill instead.
18. Rework the composer footer as a whole (grouping, spacing, sizes, states).

## E. Empty state of the chat

19. Redesign the chat empty state using the Doctor Agent and VoiceRx empty states the designer built as reference (look under /Users/shyamsundar/Documents/work-tp/Pm-Doctor-Portal-copilot-only/src/components/dr-copilot and dr-agent/voicerx for their empty and welcome states). Avoid the plain "How can I help" plus button list look.

## F. Card gallery

20. The card gallery in the chat prototype must showcase the new architecture across all card families (field change table, email draft, record summary, list, metric/chart, research result, job progress, error, partial) in light and dark.

Verification: screenshot every card family and composer state in light and dark, check each numbered point pass/fail, run the layout lint, loop until clean.
