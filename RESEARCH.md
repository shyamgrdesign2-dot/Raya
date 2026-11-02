# Rox teardown

Captured 9 Oct 2026. Sources:

1. 10 product screenshots shared by the user: Agents > Templates, Agents > Custom table, custom-agent prompt box, Tools list, Test Run card, outbound prompt modal, Agent tuning + step editor, prospect list and the Performance chart.
2. 7 rox.com platform pages, read on 9 Oct 2026: agent-workflows, sales-intelligence, sales-engagement, conversation-intelligence, revenue-intelligence, account-intelligence and outbound-agent.

We did not log in to the Rox app. Apart from the screenshot, every screen is reconstructed from marketing copy and is tagged **Proposed** or **Demo**.

## 1. Captured from the screenshot (high confidence)

- **Shell**: 3 columns. Left sidebar (ROX wordmark with a sparkle, collapse button), centre white panel, right chat panel.
- **Sidebar nav**: Home, Chat, Agents, then a divider, then Accounts, People, Sequences, Meetings, Opportunities, Apps. The active item is a white pill with a soft shadow. The Agents icon is red. The user block at the bottom shows "Ben" and "Rox".
- **Agents header**: icon + "Agents", a "+ New agent ▾" button and a square icon button.
- **Agents tabs**: Outbound, Inbound, Custom, Templates. The active tab has a blue underline.
- **12 templates**: titles, category chips and descriptions are verbatim in `src/data.js`. Categories: Pipeline Generation, Pipeline Management, Pipeline, Account Research, Productivity.
- **Template icon**: a dot matrix in the category colour (blue, teal, pink).
- **Chat panel**: "New chat ▾", a ⋮ menu, the composer placeholder "Ask a question, type @ to add context", a model chip with chevron, +, mic, voice and a blue round send button. Below it, a collapsed "Saved prompts" section.

## 1b. Captured from the later screenshots (high confidence)

- **Custom agent prompt**: a large box with an "Add to Home" toggle and a blue send button. Underneath, a grey tray holds 3 template cards (Lookalike Accounts, Top Net-New Accounts to Work, Weekly Account Prioritization) and "See all templates →".
- **Agents table**: Search, Filter ▾, Sort ▾, pill filters My agents / Shared / Active, checkboxes, a 3x3 dot icon, an "On Home" badge, a green "Active" status and an Owner column. Agent names: Update Org Chart, CRO Summit RSVP Form Intake, Deal Update, Upsell Opportunity Demo Report.
- **Tools**: Add tool ▾. The 4 tools: Plan and Execute Rox Query (Data), Search Rox Catalog (Data), Get insights (Action in Rox / Home / Insights) and Generate HTML interactive report (AI Generation / Artifacts).
- **Test Run card**: Trigger "On a schedule", plus a "Save and start" button.
- **Outbound prompt**: floats over the agents table. Placeholder "Find me CEOs at AI startups and draft outreach". Toggle "Limit prospecting to my accounts". 3 cards: ICP and Persona, Skills-based Search, New Accounts. The card text is truncated in the source.
- **Agent tuning**: a summary with an Edit button. Settings: Social personalization On, Account clever columns 1, People columns 0, Documents 0, Reply handling On, Meeting scheduling Off.
- **Step editor**: "Step 1: Agent Email | Automatic Send" with a drag handle, an Auto-send toggle with info, and duplicate and more buttons. An orange Preview card shows To chip, Subject "Quick idea for GTM", Add Cc/Bcc, Saved and a grey body.
- **Prospect rows**: avatar, name with LinkedIn badge, company logo with underlined link, title over location, and a thumbs-up "Good Fit". The source shows real founders. The clone uses invented people.
- **Performance**: "last 30 days" with 3 series (Prospects found, Active sequences, Active sequences with reply). Values for Jul 16 to Aug 13 were read off the chart.

## 1c. Sales Intelligence page, full animation (read 9 Oct 2026 in the browser)

- **Hero loop, about 4 seconds**: (1) 2 question bubbles appear, "Has this company hired a new CRO this year?" and "What data warehouse are they running on?" (2) An empty "Enriching" sheet appears with headers Account, CRO change, Date and ICP?. The ICP? header has a blue toggle icon. The others have a text icon. (3) 9 rows fill in, and the last row reads "Import or connect".
- **Rows captured**: Acme Corp, Limon Industries, Northstar Bio, HarborGrid, Valeo Systems, Kinetic Foods, Orbitline, then Acme Corp and Limon Industries again.
- **How it works**: all 4 steps show one image, a "Contact (14)" table. Columns are Contact + LinkedIn, Account link, Title + location, a highlighted Fit column ("Good Fit") and Reasoning. The clone's People page uses this layout.
- **Videos on the page**: 6 mp4 loops, all customer testimonials. None shows the product.

## 2. Captured from rox.com (medium confidence: copy is real, layout is not)

| Page | UI evidence used |
|---|---|
| Sales Intelligence | Table "Enriching". Columns Account, CRO change, Date, ICP?, plus an "Add column" button. Rows Acme Corp, Limon Industries, Northstar Bio |
| Sales Engagement | Prompt "Find CTOs of AI startups in NYC and draft a personalized sequence", "Thought through answer", "Outbound Agent", card "NY AI Startup CTOs", button "Start Prospecting" |
| Outbound Agent | Matched or rejected with a reason, 17+ enrichment providers, email verification, "Agent tuning" brief (target, goal, positioning), manual send per step, pausable autopilot, unsaved drafts with save and discard, a "Monitor" section with booked meetings |
| Agents | 4 steps: describe in plain English, clarifying questions, preview and test, let it run. Example: "Every Monday at 9am, generate a weekly sales forecast and send it via Slack." |
| Conversation Intelligence | Live insight at 00:29: "What challenges did he just mention?" and its answer. Pre-meeting briefs, commitment tracking, drafted follow-ups |
| Revenue Intelligence | "All oportunities" $68.4M (287), sic. Owner rows: Alex Morgan, Taylor Reed, Jordan Blake, Casey Nolan, Riley Parker. Panel "Lead Staging", $6.4M, "Technology / Software Company". Deal risk with evidence. CRM write-back |
| Account Intelligence | One account view, buying committee (support, neutral, changed role), external signals tied to a next step, recommended actions with the signal shown |

Rox's copy uses em dashes. The clone replaces them with commas (house style). The words are otherwise verbatim.

## 3. Honesty ledger

| Item | Status |
|---|---|
| Templates page, sidebar, chat panel | Captured |
| Template detail modal (steps, apps, schedule) | Demo. Not observed |
| Agents table, prompt boxes, Tools, Test Run, tuning, step editor, prospect rows, Performance | Captured layout. People and email copy are Demo |
| Clarifying questions, wizard steps, Add tool options beyond the 4 shown | Proposed |
| Outbound and custom builder screens | Proposed. Built from the How it works steps |
| Accounts sheet, questions-to-columns flow, rows 1 to 7 | Captured. Fit column, rows 8+ and new-column answers are Demo |
| Account view, People, Sequences, Meetings, Apps, Home | Proposed layout with Demo data |
| Opportunities owner roll-up | Captured. Stage board, deals and risks are Demo |
| Chat replies | Mocked by keyword |
| Rox customer stats (140M pipeline, 18%, $78M) | Not used in the UI. They are vendor claims |

## 4. Open questions to close with a real login

1. What does the square icon button next to New agent do? The clone treats it as a chat panel toggle.
6. What does "Add to Home" put on Home? The clone shows the agent's latest output as a card.
7. Do Add tool and Trigger open menus? The clone uses a menu for tools and leaves Trigger read-only.
2. Does a template open a detail view or go straight to a builder?
3. What does the Home page show?
4. How does the real Accounts table look beyond the marketing crop: views, filters, list switcher?
5. How does Opportunities render, as a list or as a board?
