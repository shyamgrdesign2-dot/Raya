# Agent card spec

Raya's agent replies are data. An agent emits JSON; the app draws it with its own parts, so nothing an agent says can draw
off-brand. This file is the contract. The renderer is `src/features/agent-blocks/agent-blocks.jsx` (core blocks) and
`rich-blocks.jsx` (connect, import, teammate). Live examples: `#/ds` → Agent blocks. Data for every example:
`src/features/agent-blocks/examples.js`.

## 1. Message anatomy

A Raya message is a list of **items**. An item is a **block** on its own (a line of text, a steps list, a row of actions) or a
**card** that holds blocks.

```
reply   = [ item, item, … ]
item    = block | card | carousel
card    = { type:'card', id?, tone?, icon | lead, title, sub?, status?, recommended?, option?, pager?, menu?:[action],
            blocks:[block], footer?:{ meta?, actions:[action] }, resolved?:{ tone, icon?, text, undo?:action } }
action  = { label, name, context?, kind, icon?, trail?, disabled?, why? }   →   onAction(name, context)
```

### Card: header / body / footer

| Zone | Holds | Rules |
|---|---|---|
| Header | icon (or app logo, or character), title, optional status tag, optional sub line, optional pager (1 of 3) and ⋯ menu | Title is the decision or the object, in sentence case, no full stop. Status tag is one or two words. |
| Body | one or more blocks, top to bottom | Tonal wells inside the card, never inner strokes. Most cards have one to three blocks. |
| Footer | meta text on the left, actions on the right; or a **resolved** line with Undo | Order: skip (far left) → neutral → tonal → primary (last). One solid primary per card. |

A decided card folds: its footer becomes one resolved line (`resolved.text`, tone icon) with **Undo** when the decision can be
reversed. The body stays, so the record of what was decided is still readable.

### Action kinds

| kind | Look | Use for |
|---|---|---|
| `primary` | solid; green inside agent cards | The decision the card exists for (Approve, Send, Connect, Import). One per card. |
| `tonal` | soft fill, primary ink | A strong second choice (Try again, Approve all). |
| `neutral` | soft fill, neutral ink | Ordinary options (Edit, Copy, Disconnect). |
| `ghost` | text only | Low-weight extras (Simulate approval, Keep them). |
| `skip` | text only, warning ink, far left | Later, Skip, Not now. Never a dead end: the thread offers the step again. |
| `danger` | soft fill, error ink | A reversible risky action. |
| `destructive` | solid error; arms on first click ("Confirm delete") | Permanent actions. Always says what is lost. |

Icons are linear at rest and bulk when chosen. Copy is short and plain, with no em dashes.

## 2. Blocks

| Block | JSON | Use when |
|---|---|---|
| text | `{ type:'text', text, tone?:'muted' }` | Raya speaks. One idea per line; muted for the quiet promise or a caveat. |
| banner | `{ type:'banner', tone, title?, text }` | Something went wrong or needs attention inside a card (failed sign-in, missing data). |
| fields | `{ type:'fields', items:[{ label, value, flag?, mono? }], copy? }` | A record's key facts (a created deal, a draft's settings). |
| message | `{ type:'message', to?, from?, via?, subject?, body, flag?, copy? }` | An email or chat message Raya drafted, before it is sent. |
| choice | `{ type:'choice', question?, options:[{ value, label, sub?, icon? }], multi?, submit?, action }` | Raya asks a question in the thread (pick a job, pick a company). Keyboard: letters and Enter. |
| rows | `{ type:'rows', items:[{ icon? | logo?, title, meta?, tag?, action? }] }` | A short list to act on (apps to connect, sources, options). `logo` draws the app's own mark. |
| change | `{ type:'change', items:[{ label, from, to }] }` | A record update waiting for approval. |
| why | `{ type:'why', confidence?, points:[text], next? }` | Evidence behind a suggestion. Confidence high / medium / low. |
| steps | `{ type:'steps', items:[{ text, state:'done'|'run'|'wait'|'failed' }] }` | What Raya did or is doing ("Reading HubSpot…"). |
| actions | `{ type:'actions', items:[action] }` | Buttons outside a card (suggestion pills after setup). |
| progress | `{ type:'progress', items:[{ label, value, of, tone?, note? }] }` | Quota, completion, coverage. |
| range | `{ type:'range', label, min, max, low, likely, high, target? }` | A forecast band. |
| quote | `{ type:'quote', text, author, where?, n? }` | A customer's own words from a call or email. |
| sources | `{ type:'sources', label?, items:[{ icon?, label, meta?, action? }] }` | Where an answer came from. |
| compare | `{ type:'compare', columns, rows, reason? }` | Two or three options side by side (duplicate merge, plans). |
| rule | `{ type:'rule', when, then, scope? }` | An automation or teammate rule to confirm. |
| stats | `{ type:'stats', items:[{ label, value, note? }], source? }` | Two to four headline numbers, then where they came from. |
| trend | `{ type:'trend', label, unit?, points:[{ x, y }], source? }` | One measure over time (pipeline by week). Line, neutral ink, last point labelled. |
| bars | `{ type:'bars', label, unit?, items:[{ label, value }], source? }` | A measure across categories (pipeline by stage, by owner). Sorted, value at the bar end. |
| funnel | `{ type:'funnel', label, items:[{ label, value }], source? }` | Stage-to-stage conversion. Each step shows its count and the share kept from the step before. |
| table | `{ type:'table', label?, columns:[label], rows:[[cell]], more?, source? }` | A short table summary (top 5 deals). Five rows at most; `more` says how many are hidden. |
| connect | see `rich-blocks.jsx` | Connect one app: what it reads, can do, never does; per-tool permissions; every state. |
| import | see `rich-blocks.jsx` | Bring in a list: source, column mapping, preview, duplicates, result with Undo. |
| teammate | see `rich-blocks.jsx` | A teammate draft (edit, create) or a created teammate (character, schedule, tools, asks-before). |

Charts follow the house rules: neutral greys with a single accent at most, no gradients, numbers in tabular figures, a source line
under every chart, and a text equivalent for screen readers.

## 3. By scenario

| Scenario | Shape |
|---|---|
| Approve a change | card (record icon, deal name) → `change` + `why` → footer: Skip · Edit · **Approve**; folds to "Updated · Undo". |
| Send a draft | card (mail) → `message` + `why` → footer: Skip · Edit · **Send**; carousel for several drafts with "Approve all". |
| Choose an option | text question → `choice` (submit in the block) or card with `choice`; answered state folds to the picked option. |
| Connect an app | text lead-in → card with `connect` (idle → connecting → connected / admin / failed). |
| Import a list | text lead-in → card with `import`; result line with Undo. |
| Create a teammate | text lead-in → card with `teammate` (draft) → created state with Undo. |
| Show analytics | text summary first (the answer in one sentence) → card with `stats` and one chart block → `sources`. |
| Explain why | `why` inside the card that makes the suggestion; never a separate card. |
| Show sources | `sources` at the end of the answer, one row per source with its app logo. |
| Run steps | `steps` while working (`run` state on the active step), then the result card. |

## 4. Streaming (A2UI / AG-UI style)

Messages stream as JSON chunks. The renderer is incremental:

1. **Item boundaries.** Each item is drawn as soon as its `type` is known. Text blocks stream word by word into place.
2. **Partial blocks.** A block whose required fields have not arrived draws a skeleton of its own shape (lines for text, rows
   for `rows`, tiles for `stats`, an axis for charts), never a spinner. Neutral, no shimmer gradient.
3. **Cards.** The header draws first (icon, title), then blocks as they complete, then the footer. Actions are disabled until the
   card's `footer` chunk has arrived, so nothing can be approved half-drawn.
4. **Patches.** A later chunk may patch an item by `id` (status tag, a block's `state`, `resolved`). The card updates in place;
   the thread does not re-pace already shown items.
5. **Unknown types** are ignored (forward compatible); unknown action kinds fall back to `tonal`.

The onboarding thread (`src/features/onboarding-thread/`) is the reference consumer: items paced one by one, text streamed, cards
appearing after the line that introduces them, decisions folding with Undo.
