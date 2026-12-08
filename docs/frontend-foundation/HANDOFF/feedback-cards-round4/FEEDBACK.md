# Card gallery feedback, round 4 (binding; applies to the chat card gallery and every card in the app)

Screenshots 67.png to 75.png in this folder. Fix all of these, then re-verify round 3 (../feedback-chat-round3/FEEDBACK.md) still holds.

1. Header color: stop flooding the whole header with a status color (yellow partial, pink failed, purple AI). It camouflages the tonal tiles and chips. Use ONE shell for all cards: same outer stroke, plain surface, and a very subtle gradient wash that bleeds in from the top-left or top-right corner (tinted by status or AI, low opacity), fading out before the body.
2. Tonal tiles and chips must stay visible on whatever sits behind them; never tile-on-same-tint.
3. Overflow is the VERTICAL three dots. Still horizontal in the gallery; fix everywhere.
4. Footer must be its own zone: a clear divider in the SAME color as the header divider (consistent dividers), proper padding, its own structure (meta left, actions right). Currently it reads as an afterthought.
5. Text inside CTAs that is not the label (counts, timers like "8s", "2") goes in a nested tonal tag component inside the button (or brackets), not loose text.
6. Undo: replace the current ring icon with a proper undo glyph (Iconsax undo / arrow-rotate-left) plus the countdown as a nested tag; Open record uses a secondary (outline or tonal neutral) button with a trailing arrow, not a link with a leading arrow.
7. Footers overall look weak: redesign CTA pairs (secondary + primary) with the CTA hierarchy in USER-RULES §1, hugging, aligned, consistent heights.
8. Icon choices: review every icon in the gallery and pick semantically better Iconsax icons (e.g. a proper record/document icon, mail, people group, warning, refresh), solid on tiles, linear on clickables.
9. Overall aesthetic of the card gallery must rise: one consistent shell, calm headers, crisp footers, subtle corner gradients, good spacing.

Generalize: add a rule to build/USER-RULES.md ("Card shell v2": single shell, corner gradient wash by status, consistent dividers, nested tags in CTAs, vertical overflow) and apply it to components/ specimens too. Verify in light and dark with screenshots, loop until clean.
