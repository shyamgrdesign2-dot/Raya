# Round 5 feedback (binding): header and meta logic, composer toolbar

Screenshots 76.png (record header), 77.png and 78.png (composer toolbar).

## A. Header and meta logic (write as a USER-RULES rule, apply everywhere: record pages, cards, action cards, card galleries, sheets, rows)
1. For any block with a heading, decide deliberately what is the TITLE, what is the SUBTEXT and what is a TAG.
2. Status-like values (stage such as "Negotiation", state such as "Failed") are tags and sit on the title line, right after the title.
3. Secondary facts (owner, "Updated today", source) are plain subtext on the line below, separated by a thin divider, never wrapped in tags or brackets, never mixed with tags on the same line.
4. Tags are only for categorical status, with the tag radius; never use a tag just to make text look different.
5. Write a decision table in the rule: value type to treatment (status = tag on title line, metadata = subtext, counts = nested tag in buttons, timestamps = subtext or trailing meta).

## B. Composer toolbar (it is messed up; rebuild it)
6. Mode control: Agent and Ask only as an icon-first segmented control. The SELECTED option shows icon + label, the unselected one shows icon only (with tooltip), to save space. Agent uses the Raya spark icon; Ask only gets a better, clearer icon (e.g. a speech-bubble question icon).
7. The agent/teammate selector dropdown does not work: fix it (opens a menu with agent face, name, role, keyboard navigable).
8. Remove the stray gradient and visual noise the toolbar picked up; keep it calm: attach, mode, agent selector on the left; mic and send on the right; consistent 32px heights, tonal fills, no outer strokes on toolbar controls.
9. Re-check every toolbar state: idle, typing, mic active (others disabled), sending, agent working (send becomes stop), focused.

Verify with light and dark screenshots, check each point pass or fail, loop until clean.

## C. Composer focus and polish (screenshots 79.png, 80.png)
10. Focus bug: clicking anywhere in the composer must give the WHOLE composer the focused state (use :focus-within on the composer container; the textarea itself has no own focus ring or outline). Today only the textarea area shows a selected state.
11. Clicking empty composer space (padding, between chips and toolbar) focuses the textarea.
12. Focused composer: 1px stroke in the focus or AI tone plus a soft outer glow; resting: hairline neutral stroke (not the current dark grey border).
13. Mode segmented control: icon-first per point 6 (selected = icon + label, unselected = icon only); Agent uses the Raya spark, Ask only a clear speech-bubble or question icon, not an info "i".
14. Toolbar spacing and alignment: one 32px row, consistent gaps (8px within groups, 12px between groups), mic and send right-aligned as one group, the stray standalone chevron next to the mic either becomes part of a mic split-button or is removed.
15. The helper line under the composer ("Ask only uses read-only access.") is quieter (12px, tertiary) and appears only while the mode changes or on hover of the mode control.
16. Scope chip ("About Northstar Bio"): tonal tag style per USER-RULES §13, with a remove control on hover.

## D. Citations (screenshots 81.png, 82.png)
17. Inline citations are small tonal NUMBERS (1, 2, 3), not labeled tags with icons and strokes. Model them on the Doctor Agent citations the designer built in TatvaPractice (search /Users/shyamsundar/Documents/work-tp/Pm-Doctor-Portal-copilot-only/src/components/dr-copilot and Pm-Doctor-Portal-combined-demo/src/components/dr-agent for citation/source/reference components). Small rounded tonal pill or circle (about 16 to 18px tall, 11px Geist Mono), no stroke, sits on the text baseline, tint by source type is optional and subtle. Hover or focus opens a hover card with the source name, type icon, quote and date; click opens the source. A sources list at the end of the turn maps numbers to sources.
