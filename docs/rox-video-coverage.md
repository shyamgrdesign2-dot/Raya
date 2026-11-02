# Rox videos vs Raya: coverage by video

Updated 18 Oct 2026, after the fine re-cut and 5 build rounds (agents A to I plus integration). 37 links given. 36 processed, 1 not available (1OnovjeSWsM).
Status key: **Covered** (the video's main flow works in Raya), **Partial** (some of it works, the rest is listed), **Not built**, **No product** (a talk or an ad).
Re-read: "fine" means the video was re-cut at threshold 1.5 (coarse cut unioned in) and every sheet was read again, with corrections in its notes file. "pending" means that re-read has not reported yet.
Evidence: "checked" means the Raya code was read or clicked today. "notes only" means the call comes from the notes plus Raya's README.
Per-video notes: `../../rox-research/video-study/notes/<id>.md`. Gap list with file references: `rox-video-study-gap.md`.

## Summary

| Status | Videos |
|---|---|
| Covered | 25 |
| Partial | 7 |
| Not built | 1 |
| No product | 3 |
| Not available | 1 |

Built today from these videos: trust layer (6 items), Sequences (setup, tuning, people, run), check who joins, unsubscribe footer and send gap, Raya's read on deals, research columns with an answer filter, suggested next, risk popover, send test, brief Ask, sequence count, worked-for time. All on sample data, all Proposed.

## By video

| Video | What it shows | Status | In Raya | Missing | Re-read | Evidence |
|---|---|---|---|---|---|---|
| vkhdyzBliWk | Sequence setup | Covered | `pages/Sequences.jsx` | 500-contact cap, Tasks/Outbox tabs | fine (main session) | checked |
| 2jsXI8BrhW8 | Nightly meeting prep | Covered | Morning brief, meeting prep | Rox's own demo uses 5 invented meetings (10.3s) | fine | notes only |
| hY8du0Sg1O0 | Meeting prep email | Covered | Morning brief, pre-meeting brief | Same Acme text on every meeting (README gap) | first cut only | notes only |
| z3V5y_zkB7w | Revenue jobs story | Covered | Home chips by pillar, teammates by job | A "1 / 27" pager through finished work | fine | notes only |
| LkZVpDM0QhQ | Multi-touch sequences | Partial | Steps, paused auto steps, Run confirm, check who joins, unsubscribe footer, send gap, send test | Calendar timezone default | fine | checked |
| 6qDqpVk16uQ | Signal outbound | Covered | Signal plays (website visit, usage, job change, CRM event), sequence count on People, signal-grounded drafts | Real visitor and usage feeds | fine | notes only |
| mKk4glxynss | Outbound prospecting | Covered | Reasoning panel, named loader steps, company-filter search, check who joins | Real provider search | fine | checked |
| TPrHqqD_zTg | Parallel outbound | Covered | Dismiss and re-propose with constraints, sample draft for a named person | In the chat thread itself (on the job page today) | fine | notes only |
| bBZ1bg7xifw | Parallel mailboxes | Covered | Mailboxes with caps and Primary, groups with warm-up and assigned user, sequence mailbox or group rotation | Real mailbox connection | fine | checked |
| QcB8AyMTFzg | Weekly revenue review | Covered | Raya's read vs CRM stage, Publish, Export PDF, saved prompts and Skills in the composer | Engagement score chart | fine | checked |
| OMPhKYQD3lw | Stage gating | Covered | Approval phases, approvals tab and log, risk popover, gate, Review moves routed to approvers | A settings screen for the approval rules | fine | checked |
| 896ksTtIX20 | Opportunity management | Partial | Board, gates, risks, risk popover, full-height deal panel | Editable risk severity, sources menu to the email | first cut + transcript | checked |
| SECfT2o7ixY | Governance | Covered | Record privacy rules, access trace, filtered lists, search, brief and chat answers | Meetings not filtered yet | fine | checked |
| pdaihEpy5Jc | Slack digest builder | Partial | Custom job builder, Slack mention demo | Delivery to Slack is a setting only. Rox never shows its config either | fine | notes only |
| mUIc275qbC4 | Org chart from calls | Covered | Org chart tree, single-threaded warning, intro and direct drafts to Review | Chat pre-scoped to the account from the chart | fine | checked |
| KPLTVjuo5bQ | Org chart workflow | Covered | Org chart tab with tree, engaged colour, provenance; builder test run shows trigger data | Real calls and email feeding the chart | fine | notes only |
| 1O76ZwInJCc | Cold calls | Covered | Live call screen with timer, End call, script (Why you, Why now, Value prop, questions), log call | Real dialing | fine | notes only |
| zkX9cK7HI3c | Inbound routing | Partial | Webhook trigger with schema in the builder; "Route my inbound leads" in chat | Inbound stage board with typed verdict and end stages | fine | notes only |
| lzdEAqML-u8 | Upsell before meeting | Covered | Before-meeting trigger fires on the seed calendar with a Stop if false gate; upsell strategy brief with 9 sections | Real calendar and usage data | fine | checked |
| 7-J8iw8O0wE | Workflow builder | Covered | Workflow builder: vertical flow, staged New/Modified changes, failed run, Autofix fixing 1 of 2 | A real engine (backend owns it) | fine | checked |
| yRh52t8_a0E | Qualify demo leads | Covered | If/Else, For each, Human approval in a loop, 7 triggers incl. webhook with schema, insert between steps | A real engine (backend owns it) | fine | notes only |
| ygHKdlfqsdg | Research grid | Partial | Research columns: types, 5-row preview, cell state, sources, answer filter | Alerts on change, View prompt in a column menu, filter on the column header | fine | checked |
| 8TYKB1Qw76o | Territory prioritising | Covered | Research columns with types, preview, cell state, sources, answer filter | Answer saved into the account report | first cut only | checked |
| q0NCMsJlOo4 | Account monitoring | Covered | Raya noticed, sources, suggested next, brief Ask opens a scoped chat, Publish on the brief | Digest email delivery (simulated) | first cut + transcript | checked |
| qDAnsbXKNvI | Monitor accounts | Partial | Signals on accounts, signal plays | Topic chips per signal, insight inbox | first cut only | notes only |
| vg2xfi2bucs | Account research | Partial | Account page, signals, org chart, research columns | Report sections with sources, Add section | first cut only | notes only |
| UMiPGZ15ALg | Command chat | Covered | Sources, draft cards, suggested next, worked-for time in every chat | Sentence-level citations | first cut only | checked |
| cdA0ywcHCrA | Files | Covered | Knowledge base > Made by Raya: grouped by type, previews, search, Use in chat, 3 share levels, download | Version history (Raya keeps no versions), PPTX and DOCX export | fine | checked |
| GefvL2XtDEI | Plays | Covered | Plays: 7-step wizard, suggested columns and filters with reasons, edit lock, expiry, rep view, funnel | Web research for competitor columns | first cut + transcript | notes only |
| _rO6_8N9gQ8 | iOS app | Not built | Phone layout of the web app | Native app patterns | first cut + transcript | checked |
| 82KLSJ1IlEQ | RFP autofill | Covered | RFP as a chat job (card, then review table); docs in Knowledge base > Docs; AI and Human columns, evidence-based confidence, sources, 2 progress bars, comments | Real file parsing, xlsx rewrite | first cut only | checked |
| OMx3hSFOSyU | Voice rundown | Covered | Voice rundown: speech synthesis, typed interruptions, transcript with sources | Spoken interruptions | first cut only | checked |
| L55nLuleCdo | Devin x Rox (concept film) | Covered | Hand off to another assistant: brief with sources, approval, results rows (simulated) | A real external assistant | first cut only | notes only |
| JMY9IqtJl2I | Enrichment pricing ad | No product | Billing is simulated | Pricing is `<TBD: pricing>` | fine | notes only |
| rSzXSM0kHho | CTO lightboard talk | No product | n/a | n/a | coarse only, by choice: 164 sheets of handwriting | notes only |
| aVGGHRCV_j0 | RevOps talk | No product | n/a | n/a | first cut only (10 frames, static) | notes only |
| 1OnovjeSWsM | Unknown | Not available | n/a | YouTube returns "not available" | n/a | checked |

## Frame coverage behind these calls

- 135,427 frames at 24fps. Fine re-cut: 1,288 sheets across 21 videos, read by 16 agents. vkhdyzBliWk read in the main session.
- 12 videos from the second batch were cut at threshold 3, not re-cut. The filter can still drop a slow pan: KPLTVjuo5bQ's org chart shot was found only in raw frames.
- The disk filled once during the re-read. One agent's notes were written by the main session from its report (lzdEAqML-u8).
