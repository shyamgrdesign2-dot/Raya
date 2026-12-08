# Workflow regression review

The final full-flag candidate is served at http://127.0.0.1:4217/. Earlier compiled review builds used ports 4212 and 4216.

## Repairs

- Other people's private jobs stay out of the roster, job lists, library hire states, agent chat and Activity. Jobs without stored owners retain their existing visibility. Navigation and app-level search use the same visibility rule.
- Agent Activity joins billing rows to their run ID. It still matches older billing entries without a run ID by time. The regression fixture crosses the debit timestamps and checks both displayed totals.
- New thread opens the full chat composer when the chat flag is enabled.
- Draft skill fits on mobile. The helper text wraps and the shortcut is hidden at narrow widths.
- Empty Journey lane labels use the contrast-tested quiet text color.
- The old For review URL opens the modern Inbox drawer. The old job-idea URL opens Automation templates with modern Automations enabled.

## Browser and accessibility evidence

| Flow | Evidence | Result |
| --- | --- | --- |
| Private jobs and run charges | [Before](agents/private-before.log), [final](agents/private-4216.log) | 4 of 4 final checks |
| Agent happy path | [Compiled log](agents-happy-compiled.log), [final Library permission check](agents/library-4217.log) | 37 of 37, zero browser errors. Both Library permission states passed on the final candidate |
| Agent tiers | [All flags](tiers-4217.log), [flags off](tiers-legacy-4217.log) | 21 of 21 per mode, zero browser errors |
| Skill drafting | [Final log](agents/skill-draft-4216.log), [mobile light](agents/skill-draft-390-light.png), [mobile dark](agents/skill-draft-390-dark.png) | 4 of 4. Draft action stays within the composer and opens the review |
| Journeys | [Final log](focused/journey-4216.log), [visual review](focused/journey-critic.png) | 12 of 12. Board label passes axe contrast across both widths and themes |
| Automation layout and workflow | [Layout](automations/layout.log), [behavior](automations/workflows.log), [browser suite](automations-ux-final.log) | 24 of 24 layouts, 10 of 10 interactions, 31 of 31 browser suite checks |
| Threads | [Layout](threads/check.log), [behavior](threads-final.log) | 26 of 26 layouts, 11 of 11 interactions |
| Tasks and Meetings | [Interactions and layouts](work-lists/check.log) | 32 of 32 checks |
| Activity | [Final log](activity/check-4216.log), [mobile dark](activity/agent-activity-390-dark.png) | 17 of 17. Covers filtering, date range, result return focus, restricted handoffs, and ledger gaps |
| Shared workflow suite | [Final candidate run](flows-work-4217-final.log), [guard and mobile recheck](work-tail-4217.log) | 86 of 86 on the final candidate and 20 of 20 in the focused rerun, both with zero browser errors |
| Independent Records review | [Desktop and mobile light](records-review.png), [mobile and desktop dark](records-critic-final.png) | Reviewed Deals, Companies, the creation drawer and Import Review. Deals filter chips are contained in a keyboard-operable scrolling area |

The screenshot sets cover 1440 px desktop and 390 px mobile in light and dark. The final route matrix passed 160 of 160 workflow viewport and theme checks with no axe findings. [Workflow screenshot overview](workflow-review.png).
