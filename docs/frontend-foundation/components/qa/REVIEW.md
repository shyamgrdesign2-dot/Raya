# Component verification

The eight workshop clusters share palette v4.2.1, locally served Manrope and Geist Mono, and the updated card shell. The last pass checked the faint tint inside the header corner, status beside the title, and provenance in the footer. It also checked the compact mobile navigation rail and the selected radio treatment. [Card feedback](../../HANDOFF/feedback-cards-round4/FEEDBACK.md) · [Latest designer feedback](../../HANDOFF/feedback-round5/FEEDBACK.md)

## Card header wash

The tint begins just above the header near the identity tile and reaches transparency by 40px. The tint peaks at 6% and the body and footer use the plain card surface. The tile, status and selection marker provide the visible state cues. The mobile approval row keeps both values on one line and places actions below the evidence. All 32 overview cases and 12 focused visual checks passed after this update. [Header wash layout results](layout-wash-results.json)

| Card | Desktop | Mobile |
|---|---|---|
| Northstar Bio inputs | [Light](../shots/c2-aura-1440-light.png) · [Dark](../shots/c2-aura-1440-dark.png) | [Light](../shots/c2-aura-390-light.png) · [Dark](../shots/c2-aura-390-dark.png) |
| Collection card | [Light](../shots/c7-aura-1440-light.png) · [Dark](../shots/c7-aura-1440-dark.png) | [Light](../shots/c7-aura-390-light.png) · [Dark](../shots/c7-aura-390-dark.png) |
| Northstar Bio approval | [Light](../shots/c8-aura-1440-light.png) · [Dark](../shots/c8-aura-1440-dark.png) | [Light](../shots/c8-aura-390-light.png) · [Dark](../shots/c8-aura-390-dark.png) |

## Chrome layout

The matrix checks all eight specimen pages at 1440, 1280, 1024 and 390 in light and dark. All 64 cases passed on the first full run and on the final rerun. The intermediate visual repeat passed all 32 desktop and mobile cases. After the separate critique, the States and Agentic clusters passed all 16 cases again. Intentional truncation in the long navigation example has an accessible tooltip. Labelled tables retain local horizontal scrolling on narrow screens. [Layout report](layout-results.json)

Set `PUPPETEER_CORE` and `CHROME` from the [browser harness](../../build/qa/HARNESS.md), then run the following from the repo root.

```sh
node docs/frontend-foundation/components/qa/review.mjs --shots
node docs/frontend-foundation/components/qa/interaction-check.mjs
```

Add `--visual` to the first command for a 1440 and 390 replay without replacing the full report. Add `--clusters=c1,c2` to isolate clusters.

## Independent review

The first review flagged the Pending suggestion crossing into its adjacent tile, the Working chip sitting beside the C6 action controls, and the C8 provenance pill in the card footer. The follow-up confirmed suggestion and focus clearance, the title-and-status row, plain footer provenance, and the visible citation arrow in the source preview.

## Interaction checks

The browser interaction checks passed at 1440 and 390 in both themes. They cover typed dates, range selection and presets, month and year views, unavailable dates, Apply and focus restoration, confirmation safe focus, receipt and Undo, composer mode and teammate selection, the full-shell focus state, recording takeover, citation preview, source opening and focus return, and the suggestion chip’s keyboard focus clearance. The recorder uses a fixture transcript.

## Screenshot review

| Cluster | Desktop | Mobile |
|---|---|---|
| Actions | [Light](../shots/c1-actions-rules-1440-light.png) · [Dark](../shots/c1-actions-rules-1440-dark.png) | [Light](../shots/c1-actions-rules-390-light.png) · [Dark](../shots/c1-actions-rules-390-dark.png) |
| Inputs | [Light](../shots/c2-inputs-rules-1440-light.png) · [Dark](../shots/c2-inputs-rules-1440-dark.png) | [Light](../shots/c2-inputs-rules-390-light.png) · [Dark](../shots/c2-inputs-rules-390-dark.png) |
| Navigation | [Light](../shots/c3-navigation-rules-1440-light.png) · [Dark](../shots/c3-navigation-rules-1440-dark.png) | [Light](../shots/c3-navigation-rules-390-light.png) · [Dark](../shots/c3-navigation-rules-390-dark.png) |
| Overlays | [Light](../shots/c4-overlays-rules-1440-light.png) · [Dark](../shots/c4-overlays-rules-1440-dark.png) | [Light](../shots/c4-overlays-rules-390-light.png) · [Dark](../shots/c4-overlays-rules-390-dark.png) |
| Data | [Light](../shots/c5-data-rules-1440-light.png) · [Dark](../shots/c5-data-rules-1440-dark.png) | [Light](../shots/c5-data-rules-390-light.png) · [Dark](../shots/c5-data-rules-390-dark.png) |
| States | [Light](../shots/c6-states-rules-1440-light.png) · [Dark](../shots/c6-states-rules-1440-dark.png) | [Light](../shots/c6-states-rules-390-light.png) · [Dark](../shots/c6-states-rules-390-dark.png) |
| Cards | [Light](../shots/c7-cards-rules-1440-light.png) · [Dark](../shots/c7-cards-rules-1440-dark.png) | [Light](../shots/c7-cards-rules-390-light.png) · [Dark](../shots/c7-cards-rules-390-dark.png) |
| Agentic | [Light](../shots/c8-agentic-rules-1440-light.png) · [Dark](../shots/c8-agentic-rules-1440-dark.png) | [Light](../shots/c8-agentic-rules-390-light.png) · [Dark](../shots/c8-agentic-rules-390-dark.png) |

Additional views include the [index](../shots/index-rules-1440-light.png), the [range picker](../shots/c2-picker-1440-light.png), the [discard confirmation](../shots/c4-confirm-390-light.png), the [focused composer](../shots/c1-composer-390-dark.png), the [recording takeover](../shots/c1-recording-390-dark.png), the [Undo receipt](../shots/c1-receipt-390-dark.png) and the [numbered source preview](../shots/c8-citation-390-dark.png), and the [focused suggestion](../shots/c8-suggestion-1440-dark.png). Each has light and dark captures at both widths.
