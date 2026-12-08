# Chat card architecture

Rounds three to five, 7 December 2026. Applies to the chat v2 prototype, its card gallery and the in-app implementation.

## One shell

The client owns three zones in a fixed order. The renderer accepts a card family, references to application data, a status and a list of validated body blocks. An AI response can supply content for those blocks and reference source IDs. The client resolves the title, status, actions, failure messages and permissions from the family and state.

| Zone | Slots |
|---|---|
| Header | A 36px borderless tonal tile with a 20px solid informative icon. The title and at most one categorical status tag share line one. Quiet 11px owner, update and source facts sit on line two with thin vertical rules between independently readable facts. Vertical bold overflow dots and a collapse control sit in a separate 32px control group. |
| Body | One compact stack of typed blocks with 8 to 12px between them. Block data can change as the turn progresses while the shell keeps its structure. |
| Footer | A hairline separates the body from a metadata row and up to two hugging actions. The AI author and source count live together here once, for example “Sachin suggested this, from 3 sources”. One expandable footer source button can carry this phrase when sources exist. Lifecycle state appears by the title. Receipt text and sources are plain footer metadata. |

All card variants share the plain card surface and a neutral 1px signature stroke with transparent side midpoints. AI, partial and failed cards get a restrained radial tint from one top corner of the header. The tint peaks at 6% opacity and fades out within the header. Header and footer dividers use the same stroke and color token, and tonal tiles remain distinct from the tint.

Keep four pixels of focus clearance. The default rhythm is 12 to 16px shell padding, an 8px gap between related controls and a 12px gap between groups. On narrow cards, the footer metadata can take a full line above the right-aligned actions. The header gives the title room to wrap without moving controls into the text column. Only the card's own body and footer collapse.

## The body block kit

| Block | Content |
|---|---|
| Field changes | Semantic table with Include, Field, Current, Proposed and Source column headers. A checkbox selects each change. Current and proposed stay on the same row, with a strike on the old value and an AI treatment on the proposal. Details can live in a source disclosure. A narrow layout can use abbreviated dates, compact currency and an icon with the full source name in its accessible label. |
| Key and value | A labeled fact. Important numbers use Geist Mono. |
| Record list | A linked record name, identity and one value per row. |
| Comparison table | Named columns and unembellished hairline row rules. |
| Email draft | Recipient, subject and message. Follow-up prompts appear after the card. |
| Metric and chart | Primary number and comparison first. One simple data line with labeled endpoints. |
| Timeline | Compact date and event pairs in chronological order. |
| Checklist | Selectable items with a clear group label. |
| Evidence quote | Excerpt and source link. |
| Banner | A short semantic status. |
| Job steps | The standard progress rail and shared loader. |
| Choices | A question with selectable options. |
| Empty or partial | A short explanation and the next available action. |
| Risk flags | A grouped list beside the summary facts and above its timeline. |

A record summary begins with the number or decision the user needs first. Structure a risk as a named finding with evidence, followed by its dated timeline. Approval uses a categorical tag by the title. The footer shows a separate factual receipt. Applied values retain their provenance until a person edits them.

## Actions and follow-ups

Use a tonal primary and same-height hugging secondary when available. “Apply” holds the selection count in a nested tonal tag, and the shared loader appears while applying. Open uses a neutral secondary button, with an arrow after the label. Reject or “Not now” uses the error tone and a text label. Undo uses the undo arrow and a nested countdown tag, with an accessible action label.

Show sources once per context. A generated card footer enumerates its own sources, and each turn’s numbered inline references map to a disclosure at the end of the turn. A 17px borderless tonal number in 11px Geist Mono previews on hover or focus and opens the prototype source document on click or key activation. The toolbar keeps copy, like, dislike and retry. Follow-up suggestions appear outside the card with a fully rounded shape and the subtle 1px AI edge.

## Composer and welcome

The composer has one neutral interior. The resting composer has a neutral hairline. Focus within gives the whole composer a 1px AI outline in Agent mode or a standard focus color in Ask only, with a soft outer shadow. Empty padding focuses the textarea. The 32px footer places attach, mode and teammate at left with a mic split control and send at right. Mode shows icon and label for the selected segment and icon plus tooltip for the other. The teammate selector uses a borderless tonal pill and displays face, name and role in the keyboard-operable menu. The mode helper appears temporarily and on hover or focus, and the tonal scope exposes a remove action on hover or focus. Active recording replaces the normal footer with its own label, timer, audio meter and transport. It hands content back to the draft when recording finishes.

The welcome uses one branded introduction, grouped starter routes with a solid icon on a soft tile, and a separate recent-context section where there is history. Doctor Agent's welcome groups starters around tasks and VoiceRx's welcome separates the mode entry from the feature intro. Raya carries those patterns into research, prep and follow-up using original copy, its mark and its palette. The system exposes one primary starting action in each route.

## Header and meta decisions

| Value | Treatment |
|---|---|
| Record, result or action name | Title on the first line |
| Stage, approval state, error or draft | One tonal category tag after the title |
| Owner, updated time, source or connector | Plain subtext with thin separators on line two |
| Selected count or undo time inside an action | Nested tonal tag inside the button |
| Source count with AI author | One quiet footer disclosure |
| Receipt time or record timestamp | Plain subtext or trailing metadata |

## Gallery and verification

The gallery renders each family with the same shell and selectable pending, applied, partial and error states. Thread and gallery use the same field table markup. The layout check covers 1440, 1280, 1024 and 390px in light and dark. Screenshots cover each family, composer state and the desktop and mobile welcome before the round-three verdict is recorded.

The Northstar Bio wash and the partial and error washes were compared before and after in light and dark at 1440 and 390. The rendered change ends within the header in all 12 pairs. Every visible body pixel matches. [Capture directory](shots/header-wash/) · [Pixel comparison](shots/header-wash/pixels.json).
