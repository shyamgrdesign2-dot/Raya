// Seed data for Raya. Sources are in RESEARCH.md. Shapes follow DATA_MODEL.md.
// `captured` = seen in the reference product or its screenshots. Everything else is Demo data, designed for Raya.
// CRM records use Salesforce object and field API names. Raya-only attributes sit under 1 `raya` key and never go to the CRM.
// Raya objects (agents, runs, drafts, review items, signals, sequences, enrollments) use camelCase fields and prefixed ids.
// Seed ids are fixed, hand-written constants. CRM seed ids: real key prefix + 'RAYA' + 8 digits + a 3-character case suffix.
// Prefixes DATA_MODEL marks <TBD: verify> use the '~' placeholders in model.js PLACEHOLDER_PREFIX. Seed ids never go to Salesforce.
import { addWorkdays, dayMonth, daysAgo, fmtShortDay, hoursAgo, hoursBefore, lastDelivery, workdayAt, ymd } from './time'

// Bump when seed-owned text changes. load() refreshes seed-owned fields in older blobs.
export const SEED_VERSION = 7
// The persisted state shape. A blob without schemaVersion is version 1 (store.jsx migrate).
export const SCHEMA_VERSION = 2

// 'YYYY-MM-DD' n days from today. Relative to now.
export const inDays = n => ymd(daysAgo(-n))

/* ---------- Seed ids ---------- */
// Raya object seed ids: prefix + a fixed 26-character ULID-shaped body (time part 0, so seeds sort first).
const sid = (prefix, n) => prefix + '_0000000000RAYASEED' + String(n).padStart(8, '0')

export const USER_IDS = {
  ben: '005RAYA00000001YDA', alex: '005RAYA00000002YDA', taylor: '005RAYA00000003YDA',
  jordan: '005RAYA00000004YDA', casey: '005RAYA00000005YDA', riley: '005RAYA00000006YDA',
}
// The demo user. state.user.Id is this id. 'shared' agents and sequences belong to Taylor Reed (DATA_MODEL section 4: ownerId).
export const CURRENT_USER_ID = USER_IDS.ben
export const SHARED_OWNER_ID = USER_IDS.taylor

export const ACCOUNT_IDS = {
  acme: '001RAYA00000001YDA', limon: '001RAYA00000002YDA', northstar: '001RAYA00000003YDA', harbor: '001RAYA00000004YDA',
  valeo: '001RAYA00000005YDA', kinetic: '001RAYA00000006YDA', orbit: '001RAYA00000007YDA', helix: '001RAYA00000008YDA',
  brightline: '001RAYA00000009YDA', vantage: '001RAYA00000010YDA', quarry: '001RAYA00000011YDA',
  ridgeview: '001RAYA00000012YDA', corvid: '001RAYA00000013YDA', pellam: '001RAYA00000014YDA', sable: '001RAYA00000015YDA', tidewater: '001RAYA00000016YDA',
}
const A = ACCOUNT_IDS
export const CONTACT_IDS = {
  ron: '003RAYA00000001YDA', priya: '003RAYA00000002YDA', dan: '003RAYA00000003YDA', lena: '003RAYA00000004YDA',
  maya: '003RAYA00000005YDA', sam: '003RAYA00000006YDA', ines: '003RAYA00000007YDA', kai: '003RAYA00000008YDA',
  paula: '003RAYA00000009YDA', elliot: '003RAYA00000010YDA', nora: '003RAYA00000011YDA', marta: '003RAYA00000012YDA',
}
const C = CONTACT_IDS
const LEAD_IDS = {
  // The outbound run's leads (l1 to l8, l10). l9 Sam Whitaker is Contact sam: 1 person per email.
  dana: '00QRAYA000000012DA', marcus: '00QRAYA000000022DA', elena: '00QRAYA000000032DA', tom: '00QRAYA000000042DA',
  grace: '00QRAYA000000052DA', owen: '00QRAYA000000062DA', rachel: '00QRAYA000000072DA', chris: '00QRAYA000000082DA', noah: '00QRAYA000000092DA',
  // The CTO search (MATCHES) and the agent booking with Omar Haddad.
  aisha: '00QRAYA000000102DA', leo: '00QRAYA000000112DA', mira: '00QRAYA000000122DA', victor: '00QRAYA000000132DA',
  hannah: '00QRAYA000000142DA', ravi: '00QRAYA000000152DA', julia: '00QRAYA000000162DA', omar: '00QRAYA000000172DA',
  // The CEO search (PROSPECTS). Same invented names as the CTO search, different titles and cities, no email: separate records (see PROSPECTS).
  aishaCeo: '00QRAYA000000182DA', leoCeo: '00QRAYA000000192DA', miraCeo: '00QRAYA000000202DA', juliaCeo: '00QRAYA000000212DA',
  anil: '00QRAYA000000222DA', victorCeo: '00QRAYA000000232DA', hannahCeo: '00QRAYA000000242DA', raviCeo: '00QRAYA000000252DA', samCeo: '00QRAYA000000332DA',
  // Inbound demo requests and waitlist signups.
  ari: '00QRAYA000000262DA', jada: '00QRAYA000000272DA', mia: '00QRAYA000000282DA',
  lila: '00QRAYA000000292DA', rosa: '00QRAYA000000302DA', gavin: '00QRAYA000000312DA', ethan: '00QRAYA000000322DA',
}
const L = LEAD_IDS
export const OPPORTUNITY_IDS = {
  o1: '006RAYA00000001YDA', o2: '006RAYA00000002YDA', o3: '006RAYA00000003YDA', o4: '006RAYA00000004YDA',
  o5: '006RAYA00000005YDA', o6: '006RAYA00000006YDA', o7: '006RAYA00000007YDA',
  h1: '006RAYA00000008YDA', h2: '006RAYA00000009YDA', h3: '006RAYA00000010YDA', h4: '006RAYA00000011YDA', h5: '006RAYA00000012YDA',
}
const O = OPPORTUNITY_IDS
const EVENT_IDS = {
  m1: '~EVRAYA000000014DA', m2: '~EVRAYA000000024DA', m3: '~EVRAYA000000034DA', m4: '~EVRAYA000000044DA',
  bkNy1: '~EVRAYA000000054DA', bkNy2: '~EVRAYA000000064DA', o2Review: '~EVRAYA000000074DA', o5Qbr: '~EVRAYA000000084DA',
  cePipe: '~EVRAYA000000094DA', ce11: '~EVRAYA000000104DA', ceLunch: '~EVRAYA000000114DA', ceFc: '~EVRAYA000000124DA', ceBoard: '~EVRAYA000000134DA', ceHire: '~EVRAYA000000144DA',
}
const EV = EVENT_IDS
const TK = {
  o1Email: '~TKRAYA000000014DA', o1Call: '~TKRAYA000000024DA', o1Task: '~TKRAYA000000034DA', o2Email: '~TKRAYA000000044DA', o2Task: '~TKRAYA000000054DA',
  o3Call: '~TKRAYA000000064DA', o4Email: '~TKRAYA000000074DA',
  m1a: '~TKRAYA000000084DA', m1b: '~TKRAYA000000094DA', m1c: '~TKRAYA000000104DA', m2a: '~TKRAYA000000114DA', m3a: '~TKRAYA000000124DA', m4a: '~TKRAYA000000134DA',
  c1: '~TKRAYA000000144DA', c2: '~TKRAYA000000154DA', c3: '~TKRAYA000000164DA', c4: '~TKRAYA000000174DA', c5: '~TKRAYA000000184DA', c6: '~TKRAYA000000194DA',
}
export const AGENT_IDS = {
  ny: sid('agt', 1), inbound: sid('agt', 2), org: sid('agt', 3), rsvp: sid('agt', 4), deal: sid('agt', 5), upsell: sid('agt', 6), forecast: sid('agt', 7),
}
export const SEQUENCE_IDS = { s1: sid('seq', 1), s2: sid('seq', 2), s3: sid('seq', 3) }

/* ---------- Navigation, templates, catalog (UI content, not records) ---------- */
export const NAV = [
  // Six rows, in the order of the day (24 Oct 2026, sidebar IA). Each one is a job a revenue person does: ask, start, work the pipeline,
  // prepare for accounts, delegate to agents, keep Raya's knowledge right. Settings sits at the bottom with the profile.
  { id: 'home', label: 'New', icon: 'plus', core: true },
  { id: 'today', label: 'Today', icon: 'agenda', core: true },
  { id: 'pipeline', label: 'Pipeline', icon: 'handshake', core: true },
  // Events (25 Oct 2026, roadmap 1): events are Manuel's main channel, so they get a row of their own.
  { id: 'events', label: 'Events', icon: 'calendar', core: true },
  // Signals (25 Oct 2026, roadmap 3, after Clarify's Signals page): job changes, hiring and funding at your accounts.
  { id: 'signals', label: 'Signals', icon: 'bolt' },
  { id: 'accounts', label: 'Accounts', icon: 'building', core: true },
  { id: 'agents', label: 'Agents', icon: 'agents', core: true },
  { id: 'knowledge', label: 'Knowledge', icon: 'bookOpen', core: true },
  { id: 'settings', label: 'Settings', icon: 'gear', group: 'you' },
]

// Dot-matrix palette per category (screenshot: blue, teal, pink, indigo).
export const CAT_COLOR = {
  'Pipeline Generation': '#3b9cf0',
  'Pipeline Management': '#14a8a8',
  'Pipeline': '#3b9cf0',
  'Account Research': '#e8679a',
  'Productivity': '#9b6cf0',
  // The 4 categories the nex.ai agents add. Same saturation, hues the captured 5 leave free.
  'Social Selling': '#ef6f5e',
  'Customer Success': '#5b6df0',
  'CRM Operations': '#e8913b',
  'Founder': '#c65fd8',
  // From a design partner call (21 Oct 2026).
  'Events': '#d9a23b', 'Signals': '#3b9cf0', 'Engagement': '#14a8a8', 'Analytics': '#5b6df0',
}

// Explore groups agents by the job they do (display only, Proposed). cat stays as captured or assigned, so provenance holds.
// 'Pipeline' (1 captured agent, meeting prep) joins Run meetings; Churn Risk Monitor (captured as Pipeline Management) joins Keep customers.
export const AGENT_GROUPS = [
  { id: 'find', label: 'Find pipeline', cats: ['Pipeline Generation', 'Signals'] },
  // Events (22 Oct 2026, from a design partner call): for teams whose best pipeline comes from events.
  { id: 'events', label: 'Run events', cats: ['Events'] },
  { id: 'social', label: 'Sell on social', cats: ['Social Selling'] },
  { id: 'research', label: 'Research accounts', cats: ['Account Research'] },
  { id: 'deals', label: 'Manage deals', cats: ['Pipeline Management', 'Engagement', 'Analytics'] },
  { id: 'meetings', label: 'Run meetings', cats: ['Productivity', 'Pipeline'] },
  { id: 'customers', label: 'Keep customers', cats: ['Customer Success'], ids: ['churn'] },
  { id: 'crm', label: 'Clean the CRM', cats: ['CRM Operations'] },
  { id: 'founders', label: 'Raise and find early users', cats: ['Founder'] },
]
export const groupOf = t => AGENT_GROUPS.find(g => g.ids?.includes(t.id)) || AGENT_GROUPS.find(g => g.cats.includes(t.cat))

// 12 agents, titles and tags captured from the Agents screenshot. Descriptions shortened to 1 outcome line (13 Oct 2026).
// `does`, `needs`, `optional` and `schedule` are reconstructed (Demo). Needs are NEEDS keys, not app names:
// the app shown for a need is whichever 1 the user connected (connect.js appFor).
// outbound runs the 1-approval run (OUTBOUND_RUN): on demand, email and calendar to send and book, the CRM to skip open deals.
// Its desc is shortened from the captured line: signals in, sequence out still holds.
export const TEMPLATES = [
  { id: 'outbound', title: 'Find, qualify and book', cat: 'Pipeline Generation', kind: 'outbound', desc: 'Adds buyers showing fresh signals to your outreach journey.', schedule: 'On demand', needs: ['email', 'calendar'], optional: ['crm'], does: ['Finds companies hiring RevOps (sample leads)', 'Scores each lead with a 3-word reason', 'Writes 1 email per lead that fits', 'Waits for 1 approval, then books the times people pick'] },
  { id: 'risk', title: 'Pipeline Risk Report', cat: 'Pipeline Management', desc: 'Finds the deals most likely to slip, before they do.', schedule: 'Every Friday at 16:00', needs: ['crm'], optional: ['email', 'calls', 'chat'], does: ['Inspects every open deal', 'Flags stalled engagement and quiet sponsors', 'Links each flag to the emails and meetings behind it', 'Posts a ranked list to Slack'] },
  { id: 'churn', title: 'Churn Risk Monitor', cat: 'Pipeline Management', desc: 'Spots customers at risk of churning before renewal.', schedule: 'Every day at 8:00', needs: ['crm', 'data'], optional: ['chat'], does: ['Tracks usage drops and support escalations', 'Flags renewals inside 90 days', 'Notes champion role changes', 'Suggests a save journey per account'] },
  { id: 'prioritize', title: 'Weekly Account Prioritization', cat: 'Pipeline Generation', desc: 'Picks 5 accounts to focus on each week, and says why.', schedule: 'Every Monday at 8:00', needs: ['crm'], optional: ['social'], does: ['Scores your book against ICP fit', 'Weighs fresh buying signals', 'Picks the top 5 accounts', 'Explains the signal behind each pick'] },
  { id: 'themes', title: 'Weekly Customer Themes', cat: 'Account Research', desc: 'Shows what your customers asked for this week.', schedule: 'Every Friday at 15:00', needs: ['calls'], optional: ['email', 'support'], does: ['Reads calls, emails and tickets from the week', 'Clusters requests into themes', 'Counts mentions per theme', 'Quotes the strongest examples'] },
  { id: 'lookalike', title: 'Lookalike Accounts', cat: 'Pipeline Generation', desc: 'Finds new companies like the ones in your account list.', schedule: 'On demand', needs: ['crm'], optional: [], does: ['Learns from your best closed-won accounts', 'Finds companies with the same profile', 'Marks the ones already in your CRM', 'Adds results to a new list'] },
  { id: 'competitor', title: 'Competitor Mention & Objections', cat: 'Account Research', desc: 'Spots the competitors and objections raised in your calls.', schedule: 'Every Friday at 17:00', needs: ['calls'], optional: [], does: ['Scans call transcripts for competitor names', 'Extracts objections with timestamps', 'Groups by deal stage', 'Suggests counters from past wins'] },
  { id: 'news', title: 'Daily Industry News Brief', cat: 'Account Research', desc: 'Brings the news that matters to your accounts each morning.', schedule: 'Every day at 7:30', needs: [], optional: ['email', 'chat'], does: ['Monitors news for every account you own', 'Filters out noise', 'Ties each story to a next step', 'Sends 1 brief before your day starts'] },
  { id: 'followup', title: 'Post-Meeting Follow-up', cat: 'Productivity', desc: 'Writes a summary and a follow-up email after every meeting.', schedule: 'After every meeting', needs: ['calls'], optional: ['email', 'crm'], does: ['Summarizes the call', 'Extracts action items with owners', 'Drafts the follow-up email', 'Writes notes back to the CRM'] },
  { id: 'netnew', title: 'Top Net-New Accounts to Work', cat: 'Pipeline Generation', desc: 'Ranks your best untouched accounts and who to contact.', schedule: 'Every Monday at 8:30', needs: ['crm'], optional: ['social'], does: ['Finds accounts with no recent activity', 'Ranks them by ICP fit and signals', 'Picks the top contacts at each', 'Drafts a first touch'] },
  { id: 'movement', title: 'Pipeline movement tracker', cat: 'Pipeline', desc: 'Preps you for every deal meeting in the next 24 hours.', schedule: 'Every day at 7:00', needs: ['calendar', 'crm'], optional: [], does: ['Reads tomorrow’s calendar', 'Pulls deal history for each meeting', 'Lists open questions and objections', 'Sends a brief per meeting'] },
  { id: 'forecast', title: 'Weekly Forecast', cat: 'Pipeline Management', desc: 'Shows what changed in your pipeline and what to do.', schedule: 'Every Monday at 9:00', needs: ['crm'], optional: ['chat'], does: ['Compares pipeline to last week', 'Calls out moved, slipped and new deals', 'Rolls up commit and best case', 'Sends it via Slack'] },
  // 40 more, src 'nex': names, categories and summaries from nex.ai/templates (13 Oct 2026). Descriptions rewritten.
  // `does`, `needs`, `optional` and `schedule` reconstructed for Raya (Demo). Anything an agent drafts or sends waits for approval.
  { id: 'fundraise', src: 'nex', title: 'Fundraising Associate', cat: 'Founder', desc: 'Keeps your raise moving: investors, warm intros, prep and follow-up.', schedule: 'Every 4 hours', needs: ['email', 'calendar'], optional: ['chat', 'calls'], does: ['Updates your fundraising tracker every few hours', 'Finds investors and who can intro you', 'Preps a brief before each investor meeting', 'Drafts intro asks and follow-ups, then waits for your approval'] },
  { id: 'outbound-sdr', src: 'nex', title: 'Outbound SDR', cat: 'Pipeline Generation', desc: 'Turns a raw list into verified, personal email campaigns.', schedule: 'On demand', needs: ['email'], optional: ['crm', 'engagement'], does: ['Cleans and enriches your prospect list', 'Verifies every email address', 'Writes a personal first email per prospect', 'Waits for your approval, then sends and routes replies to you'] },
  { id: 'founder-brand', src: 'nex', title: 'Founder Brand Manager', cat: 'Social Selling', desc: 'Drafts posts in your voice and spots buyers in the comments.', schedule: 'Every Monday at 9:00', needs: ['social'], optional: ['x', 'reddit'], does: ['Learns your voice from past posts', 'Drafts a post per platform and waits for your approval', 'Reads the comments on your posts', 'Flags commenters who look like buyers'] },
  { id: 'design-partners', src: 'nex', title: 'Design Partner Recruiter', cat: 'Founder', desc: 'Recruits design partners who fit, and tracks each to active.', schedule: 'Every Monday at 8:00', needs: [], optional: ['email', 'crm'], does: ['Finds companies that match your ideal design partner', 'Researches fit and the right person at each', 'Drafts outreach and waits for your approval', 'Tracks each one until 10 are active'] },
  { id: 'social-seller', src: 'nex', title: 'Social Seller', cat: 'Social Selling', desc: 'Finds buyers in LinkedIn threads and drafts your replies.', schedule: 'Every day at 9:00', needs: ['social'], optional: ['crm'], does: ['Monitors the LinkedIn topics and accounts you approve', 'Spots posts where someone has a real need', 'Drafts a reply and waits for your approval', 'Saves each person to a list'] },
  { id: 'account-plan', src: 'nex', title: 'Account Planner', cat: 'Account Research', desc: 'Keeps a living plan for every key account.', schedule: 'Every Monday at 8:00', needs: ['crm'], optional: ['email', 'calls'], does: ['Reads CRM history for the account', 'Researches priorities and pains in public sources', 'Maps the people and the risks', 'Updates the plan with next moves'] },
  { id: 'account-intel', src: 'nex', title: 'Account Intelligence Analyst', cat: 'Account Research', desc: 'Flags leadership, funding and strategy changes at accounts.', schedule: 'Every day at 8:00', needs: [], optional: ['crm', 'chat'], does: ['Watches the accounts you approve', 'Catches leadership, product, tool and funding changes', 'Alerts the account owner', 'Updates the account plan'] },
  { id: 'expansion', src: 'nex', title: 'Expansion Manager', cat: 'Customer Success', desc: 'Shows where each customer can grow next.', schedule: 'Every Monday at 9:00', needs: ['crm', 'data'], optional: ['support'], does: ['Reads usage and outcomes per customer', 'Finds teams not using you yet', 'Flags relationship gaps and renewal risk', 'Suggests an expansion path per account'] },
  { id: 'buying-committee', src: 'nex', title: 'Deal Strategist', cat: 'Pipeline Management', desc: 'Maps who decides on each deal, and who to engage next.', schedule: 'On demand', needs: ['crm'], optional: ['email', 'calls'], does: ['Reads contacts, emails and meetings on the deal', 'Gives each person a role and stance, with evidence', 'Flags roles nobody covers', 'Recommends who to engage next'] },
  { id: 'single-thread', src: 'nex', title: 'Deal Risk Analyst', cat: 'Pipeline Management', desc: 'Finds deals that hang on 1 contact or a quiet champion.', schedule: 'Every Friday at 15:00', needs: ['crm'], optional: ['email', 'calendar'], does: ['Audits every open deal and account', 'Flags single-threaded deals', 'Spots dormant champions and weak executive access', 'Shows where too much rests on 1 owner'] },
  { id: 'discovery', src: 'nex', title: 'Customer Researcher', cat: 'Founder', desc: 'Turns customer interviews into patterns, with the quotes behind them.', schedule: 'After every meeting', needs: ['calls'], optional: ['calendar'], does: ['Preps questions for each interview', 'Pulls quotes with their source', 'Groups what you heard into patterns', 'Counts how often each pattern comes up'] },
  { id: 'hubspot-admin', src: 'nex', title: 'HubSpot Admin', cat: 'CRM Operations', desc: 'Audits HubSpot and fixes what you approve.', schedule: 'Every Monday at 7:00', needs: ['hubspot'], optional: [], does: ['Audits the HubSpot portal', 'Lists issues and missing data', 'Fixes each issue after you approve it', 'Proposes hygiene rules and reports for your approval'] },
  { id: 'attio-admin', src: 'nex', title: 'Attio Admin', cat: 'CRM Operations', desc: 'Audits Attio and fixes what you approve.', schedule: 'Every Monday at 7:00', needs: ['attio'], optional: [], does: ['Audits the Attio workspace', 'Lists issues and missing data', 'Fixes each issue after you approve it', 'Proposes hygiene rules and reports for your approval'] },
  { id: 'pipedrive-admin', src: 'nex', title: 'Pipedrive Admin', cat: 'CRM Operations', desc: 'Audits Pipedrive and fixes what you approve.', schedule: 'Every Monday at 7:00', needs: ['pipedrive'], optional: [], does: ['Audits the Pipedrive account', 'Lists issues and missing data', 'Fixes each issue after you approve it', 'Proposes hygiene rules and reports for your approval'] },
  { id: 'salesforce-admin', src: 'nex', title: 'Salesforce Admin', cat: 'CRM Operations', desc: 'Audits Salesforce and fixes what you approve.', schedule: 'Every Monday at 7:00', needs: ['salesforce'], optional: [], does: ['Audits the Salesforce org', 'Lists issues and missing data', 'Fixes each issue after you approve it', 'Proposes hygiene rules and reports for your approval'] },
  { id: 'linkedin-leads', src: 'nex', title: 'LinkedIn Lead Researcher', cat: 'Pipeline Generation', desc: 'Finds ICP prospects on LinkedIn and drafts the first note.', schedule: 'Every Monday at 8:00', needs: ['social'], optional: ['crm'], does: ['Searches LinkedIn for people who fit your ICP', 'Enriches each profile', 'Scores fit with a reason', 'Drafts a message and waits for your approval'] },
  { id: 'linkedin-visitors', src: 'nex', title: 'LinkedIn Visitor SDR', cat: 'Pipeline Generation', desc: 'Turns your LinkedIn Page visitors into warm leads.', schedule: 'Every day at 9:00', needs: ['social'], optional: ['crm'], does: ['Lists visible visitors and new followers of your Page', 'Checks each against your ICP', 'Drafts a timely message', 'Waits for your approval before anything sends'] },
  { id: 'meeting-content', src: 'nex', title: 'Content Marketer', cat: 'Social Selling', desc: 'Turns great call moments into posts, with consent checked.', schedule: 'Every Friday at 14:00', needs: ['calls'], optional: ['social'], does: ['Reads your recorded meetings', 'Picks moments worth sharing', 'Checks consent and confidentiality', 'Drafts posts and waits for your approval'] },
  { id: 'icp-list', src: 'nex', title: 'ICP List Builder', cat: 'Pipeline Generation', desc: 'Builds scored ICP lists from public data or your files.', schedule: 'On demand', needs: [], optional: ['crm'], does: ['Pulls companies from public sources or a file you upload', 'Enriches each one', 'Scores fit and removes duplicates', 'Saves the list'] },
  { id: 'lead-magnet', src: 'nex', title: 'Lead Magnet Manager', cat: 'Social Selling', desc: 'Runs keyword-comment posts and saves qualified leads.', schedule: 'Every day at 10:00', needs: ['social'], optional: ['x'], does: ['Drafts a keyword-comment post', 'Prepares the resource reply for each commenter', 'Waits for your approval before anything posts or sends', 'Saves responders who fit your ICP'] },
  { id: 'reddit-scout', src: 'nex', title: 'Reddit Buyer Scout', cat: 'Social Selling', desc: 'Finds buyers asking for help on Reddit and drafts replies.', schedule: 'Every day at 9:00', needs: ['reddit'], optional: ['crm'], does: ['Watches the subreddits you approve', 'Surfaces posts about a real problem', 'Drafts a helpful reply and waits for your approval', 'Saves people who fit'] },
  { id: 'x-scout', src: 'nex', title: 'X Buyer Scout', cat: 'Social Selling', desc: 'Finds buyers with clear needs on X and drafts replies.', schedule: 'Every day at 9:00', needs: ['x'], optional: ['crm'], does: ['Monitors the topics, accounts and lists you approve', 'Reads replies for clear needs', 'Drafts a response and waits for your approval', 'Saves people who fit'] },
  { id: 'demo-requests', src: 'nex', title: 'Enterprise SDR', cat: 'Pipeline Generation', desc: 'Qualifies demo requests and preps the right next step.', schedule: 'When a form is submitted', needs: ['crm'], optional: ['email'], does: ['Qualifies each demo request against your ICP', 'Researches the account and buying committee', 'Checks open deals and the owner', 'Drafts outreach and a demo path, then waits for your approval'] },
  { id: 'notetaker', src: 'nex', title: 'Meeting Notetaker', cat: 'Productivity', desc: 'Captures decisions, risks and next steps from every call.', schedule: 'After every meeting', needs: ['calls'], optional: ['crm'], does: ['Reads the call transcript', 'Captures decisions, risks and commitments', 'Notes stakeholder signals and next steps', 'Proposes CRM updates and waits for your approval'] },
  { id: 'waitlist', src: 'nex', title: 'Waitlist Manager', cat: 'Founder', desc: 'Ranks your waitlist and drafts founder-style outreach.', schedule: 'Every day at 8:00', needs: [], optional: ['email', 'crm'], does: ['Researches each person and company on the waitlist', 'Ranks the strongest opportunities', 'Saves people and companies', 'Drafts founder-style outreach and waits for your approval'] },
  { id: 'qbr', src: 'nex', title: 'QBR Manager', cat: 'Customer Success', desc: 'Preps each QBR: a pack for the customer, a runbook for you.', schedule: 'On demand', needs: ['crm'], optional: ['data', 'support', 'calls'], does: ['Pulls account history, usage and open risks', 'Builds the executive QBR pack', 'Writes the internal runbook', 'Waits for your approval before anything is shared'] },
  { id: 'demo-plan', src: 'nex', title: 'Solutions Engineer', cat: 'Pipeline Management', desc: 'Plans each demo: story, questions, proof and a fallback.', schedule: 'Before every demo', needs: ['crm'], optional: ['calls'], does: ['Reads the deal and discovery notes', 'Plans the demo story and workflow order', 'Lists questions, proof points and objection handling', 'Adds a fallback path'] },
  { id: 'exec-assistant', src: 'nex', title: 'Executive Assistant', cat: 'Productivity', desc: 'Preps meetings, takes notes and tracks every commitment.', schedule: 'Every day at 7:30', needs: ['calendar'], optional: ['email', 'calls'], does: ['Preps you before each meeting', 'Sends you reminders', 'Takes notes and drafts follow-ups for your approval', 'Checks that commitments get done'] },
  { id: 'closed-lost', src: 'nex', title: 'Revenue Recovery', cat: 'Pipeline Generation', desc: 'Finds closed-lost deals worth reviving and drafts the email.', schedule: 'Every Tuesday at 9:00', needs: ['crm'], optional: ['email'], does: ['Reviews closed-lost deals', 'Picks the ones worth another try', 'Pulls the context of each loss', 'Drafts a reconnection email and waits for your approval'] },
  { id: 'crm-hygiene', src: 'nex', title: 'CRM Admin', cat: 'CRM Operations', desc: 'Cleans up CRM records that are doubled, half-filled or out of date.', schedule: 'Every Friday at 18:00', needs: ['crm'], optional: [], does: ['Scans every CRM record', 'Finds duplicates and missing fields', 'Flags stale records', 'Proposes fixes and waits for your approval'] },
  { id: 'meeting-brief', src: 'nex', title: 'Meeting Prep', cat: 'Productivity', desc: 'Writes a short brief before every call.', schedule: 'Before every meeting', needs: ['calendar', 'crm'], optional: ['email', 'calls'], does: ['Reads who is attending', 'Pulls account, email and CRM history', 'Adds notes from past calls', 'Has a short brief ready before the call'] },
  { id: 'dark-deals', src: 'nex', title: 'Pipeline Manager', cat: 'Pipeline Management', desc: 'Catches deals going quiet and drafts the nudge.', schedule: 'Every day at 8:00', needs: ['crm'], optional: ['email'], does: ['Watches activity on every open deal', 'Flags deals losing momentum', 'Pulls the last touch and next step', 'Drafts a follow-up and waits for your approval'] },
  { id: 'lead-scoring', src: 'nex', title: 'Inbound SDR', cat: 'Pipeline Generation', desc: 'Ranks new inbound leads by ICP fit and flags who to call.', schedule: 'When a lead comes in', needs: ['crm'], optional: [], does: ['Checks each new inbound lead against your ICP', 'Scores its ICP fit', 'Gives the reason behind each score', 'Flags the leads worth a call today'] },
  { id: 'rev-cos', src: 'nex', title: 'Revenue Chief of Staff', cat: 'Pipeline Management', desc: 'Preps your weekly revenue review and chases open commitments.', schedule: 'Every Monday at 7:00', needs: ['crm'], optional: ['chat'], does: ['Pulls the week of pipeline, wins and losses', 'Prepares the revenue review', 'Drafts board updates and waits for your approval', 'Tracks each commitment until it is done'] },
  { id: 'forecast-range', src: 'nex', title: 'Forecast Manager', cat: 'Pipeline Management', desc: 'Tests each commit against evidence and gives a range.', schedule: 'Every Thursday at 16:00', needs: ['crm'], optional: ['email', 'calls', 'chat'], does: ['Reads every committed deal', 'Tests each commit against emails, meetings and stage', 'Flags deals likely to slip', 'Gives the forecast as a low to high range'] },
  { id: 'win-loss', src: 'nex', title: 'Win/Loss Analyst', cat: 'Pipeline Management', desc: 'Shows why you win and lose, by stage and competitor.', schedule: 'Every month on the 1st at 9:00', needs: ['crm'], optional: ['calls', 'email'], does: ['Reads closed deals with their calls and emails', 'Finds the reasons behind each win and loss', 'Groups them by stage and competitor', 'Reports what to repeat and what to fix'] },
  { id: 'onboarding', src: 'nex', title: 'Customer Onboarding Manager', cat: 'Customer Success', desc: 'Plans each new customer’s first 90 days and flags stalls.', schedule: 'Every day at 8:00', needs: ['crm'], optional: ['data', 'support'], does: ['Picks up each new closed-won deal', 'Builds a 90-day plan to first value', 'Tracks milestones against the plan', 'Flags onboarding that stalls'] },
  { id: 'renewals', src: 'nex', title: 'Renewals Manager', cat: 'Customer Success', desc: 'Preps every renewal 120 days out, with outreach to approve.', schedule: 'Every Monday at 8:00', needs: ['crm'], optional: ['data', 'email'], does: ['Lists renewals in the next 120 days', 'Checks usage and open risks', 'Scores readiness per account', 'Drafts renewal outreach and waits for your approval'] },
  { id: 'churn-save', src: 'nex', title: 'Churn Prevention', cat: 'Customer Success', desc: 'Catches churn signals early, with save journeys to approve.', schedule: 'Every day at 8:00', needs: ['crm', 'data'], optional: ['support', 'calls'], does: ['Watches usage, tickets and sentiment', 'Notes when a champion leaves or goes quiet', 'Ranks accounts by churn risk', 'Drafts a save journey and waits for your approval'] },
  { id: 'compete', src: 'nex', title: 'Competitive Intel Analyst', cat: 'Account Research', desc: 'Keeps tabs on rivals in your deals and the objections they raise.', schedule: 'Every Friday at 16:00', needs: ['calls'], optional: ['crm', 'chat'], does: ['Finds competitor mentions in deals and calls', 'Tracks wins and losses against each competitor', 'Updates the battlecards', 'Notes what changed since last week'] },
  // 7 from a design partner call (21 Oct 2026): proactive timing, warm intros, events, channels by region, cycle time and results.
  // Demo: LinkedIn moves, hiring and news are not a live feed yet; WhatsApp is not connected. Anything drafted waits for approval.
  { id: 'timing-scout', src: 'field', title: 'Right-Time Scout', cat: 'Signals', desc: 'Watches your accounts for new leaders, hiring and news, and tells you when to reach out again.', schedule: 'Every day at 8:00', needs: ['crm'], optional: ['social', 'email', 'signals'], does: ['Watches LinkedIn moves, hiring and news on the accounts you own', 'Matches each change to your past threads with that company', 'Says who to contact and why now', 'Drafts the first note for your approval'] },
  { id: 'warm-intros', src: 'field', title: 'Warm Intro Finder', cat: 'Pipeline Generation', desc: 'Finds who on your team knows someone at your target accounts.', schedule: 'Every Monday at 9:00', needs: ['email'], optional: ['social', 'crm'], does: ['Maps who your team has emailed or met at each account', 'Checks the LinkedIn connections you allow', 'Ranks the warmest path in', 'Drafts the intro ask to your teammate'] },
  { id: 'event-prospector', src: 'field', title: 'Event Prospector', cat: 'Events', desc: 'Before each event, picks past prospects in that city and drafts personal invites.', schedule: '2 weeks before each event', needs: ['crm', 'email'], optional: ['calendar'], does: ['Reads your event calendar', 'Finds prospects and customers near the venue', 'Prefers people who spoke with you in the last 6 months', 'Drafts an invite for each, waiting for your approval'] },
  { id: 'event-followup', src: 'field', title: 'Event Lead Follow-up', cat: 'Events', desc: 'Turns booth conversations and event leads into booked demos.', schedule: 'The day after each event', needs: ['email'], optional: ['crm', 'calendar'], does: ['Takes your event lead list', 'Matches each lead to what was said at the booth', 'Drafts a follow-up with the right next step', 'Books demos from the replies'] },
  { id: 'multichannel', src: 'field', title: 'Multichannel Follow-up', cat: 'Engagement', desc: 'Follows up by email, call or WhatsApp, using the channel each region replies on.', schedule: 'Every weekday at 10:00', needs: ['email'], optional: ['calls', 'chat', 'crm'], does: ['Tracks every open follow-up', 'After 2 emails with no reply, suggests a call with a short script', 'Uses WhatsApp where buyers reply there', 'Logs every touch to your CRM'] },
  { id: 'cycle-coach', src: 'field', title: 'Sales Cycle Coach', cat: 'Analytics', desc: 'Tracks how long deals take, where they stall, and what shortens them.', schedule: 'Every Monday at 9:00', needs: ['crm'], optional: ['calls', 'email'], does: ['Measures days from first touch to close', 'Finds the stage where deals sit longest', 'Compares deals that closed fast with slow ones', 'Suggests 1 change per stalled deal'] },
  { id: 'outreach-results', src: 'field', title: 'Outreach Results Analyst', cat: 'Analytics', desc: 'Shows what you sent, what got replies and meetings, and what to change.', schedule: 'Every Friday at 16:00', needs: ['email'], optional: ['crm'], does: ['Counts sends, replies and meetings by sequence and segment', 'Finds the lines that got replies', 'Flags sequences that stopped working', 'Suggests 1 change for next week'] },
]

/* ---------- Users ---------- */
// Owners as User records (DATA_MODEL section 2: owners become User; was OWNERS, 'Ben', 'Taylor Reed', TEAM). Roll-up amounts and counts are computed, not stored.
// Last names and emails the seed never gave stay null. Ben has no last name in the seed (Salesforce requires one: <TBD: source>).
const user = (Id, FirstName, LastName, Email = null) => ({ Id, FirstName, LastName, Name: [FirstName, LastName].filter(Boolean).join(' '), Email, IsActive: true })
export const USERS = [
  user(USER_IDS.ben, 'Ben', null, 'ben@raya.ai'),
  user(USER_IDS.alex, 'Alex', 'Morgan'),
  user(USER_IDS.taylor, 'Taylor', 'Reed'),
  user(USER_IDS.jordan, 'Jordan', 'Blake'),
  user(USER_IDS.casey, 'Casey', 'Nolan'),
  user(USER_IDS.riley, 'Riley', 'Parker'),
]

/* ---------- Accounts ---------- */
// The Accounts page: rows 1 to 7 (name, CRO change, date, ICP?) captured from the Sales Intelligence hero animation of the reference product.
// Rows 8 and 9 repeat Acme Corp and Limon Industries in the source; we gave them distinct names. Rows 10+ are Demo.
// raya.fitScore is Demo (not captured). Every captured ICP? yes row has fitScore ICP.fitMin or above, so the ICP? column and the 'ICP fit' filter agree.
// raya.croSince is the captured 'Date' column (shown as '1.3.2026.', time.js fmtDayDotDate). raya.lastFunding answers the funding column question.
// raya.warehouse answers 'What data warehouse are they running on?' (was WAREHOUSE).
const acct = (Id, Name, Website, Industry, NumberOfEmployees, OwnerId, raya, more = {}) => ({ Id, Name, Website, Industry, NumberOfEmployees, OwnerId, ...more, raya })
export const ACCOUNTS = [
  acct(A.acme, 'Acme Corp', 'acme.com', 'Industrial software', 1200, USER_IDS.alex, { cro: 'Yes, hired Ron Blankfield in February', croSince: '2026-03-01', icp: true, fitScore: 92, warehouse: 'Snowflake', captured: true }),
  acct(A.limon, 'Limon Industries', 'limon.io', 'Manufacturing', 3400, USER_IDS.taylor, { cro: 'Yes, hired Lena Morris in March', croSince: '2026-03-01', icp: true, fitScore: 88, warehouse: 'BigQuery', captured: true }),
  acct(A.northstar, 'Northstar Bio', 'northstarbio.com', 'Biotech', 640, USER_IDS.jordan, { cro: 'Yes, hired Maya Reeves in January', croSince: '2026-02-28', icp: true, fitScore: 81, warehouse: 'Redshift', lastFunding: 'Series C, $85M', captured: true }),
  acct(A.harbor, 'HarborGrid', 'harborgrid.com', 'Energy software', 820, USER_IDS.casey, { cro: 'No recent CRO change', croSince: '2026-02-28', icp: true, fitScore: 79, warehouse: 'Snowflake', captured: true }),
  acct(A.valeo, 'Valeo Systems', 'valeosystems.com', 'Industrial IoT', 1900, USER_IDS.riley, { cro: 'No recent CRO change', croSince: '2026-02-28', icp: true, fitScore: 76, warehouse: 'Databricks', captured: true }),
  acct(A.kinetic, 'Kinetic Foods', 'kineticfoods.com', 'Consumer goods', 4600, USER_IDS.taylor, { cro: 'Regional Manager', croSince: '2026-02-27', icp: true, fitScore: 75, warehouse: 'SAP BW', captured: true }),
  acct(A.orbit, 'Orbitline', 'orbitline.io', 'Satellite data', 310, USER_IDS.jordan, { cro: 'No recent CRO change', croSince: '2026-02-28', icp: true, fitScore: 75, warehouse: 'BigQuery', lastFunding: 'Series A, $18M', captured: true }),
  acct(A.helix, 'Helix Data', 'helixdata.ai', 'Data infrastructure', 410, USER_IDS.casey, { cro: 'No CRO change found', croSince: '2026-02-27', icp: true, fitScore: 77, warehouse: 'Snowflake', lastFunding: 'Series B, $40M' }),
  // Brightline Health is also a customer (CUSTOMERS): it renews with its open deal. Type: the org's picklist value is <TBD: verify>.
  acct(A.brightline, 'Brightline Health', 'brightline.health', 'Health technology', 2100, USER_IDS.taylor, { cro: 'No recent CRO change', croSince: '2026-02-27', icp: true, fitScore: 84, warehouse: 'Redshift', lastFunding: 'Series D, $120M',
    usage: { seats: 60, activeLastMonth: 52, activeThisMonth: 41 }, onboarding: { milestonesDone: 5 }, teamsNotOnRaya: ['Customer Success'] }, { Type: 'Customer' }),
  acct(A.vantage, 'Vantage Freight', 'vantagefreight.com', 'Logistics', 5800, USER_IDS.alex, { cro: 'No recent CRO change', croSince: null, icp: false, fitScore: 71, warehouse: 'Snowflake' }),
  acct(A.quarry, 'Quarry Labs', 'quarrylabs.com', 'Developer tools', 95, USER_IDS.riley, { cro: 'No recent CRO change', croSince: null, icp: false, fitScore: 54, warehouse: 'Postgres' }),
]
// Accounts behind the customers and the closed past deals (Demo). Not on the Accounts page. Fields the seed never gave stay null.
export const OTHER_ACCOUNTS = [
  acct(A.ridgeview, 'Ridgeview Analytics', null, null, null, null, { usage: { seats: 40, activeLastMonth: 34, activeThisMonth: 39 }, onboarding: { milestonesDone: 5 }, teamsNotOnRaya: ['Marketing', 'Customer Success'] }, { Type: 'Customer' }),
  acct(A.corvid, 'Corvid Health', null, null, null, null, { usage: { seats: 25, activeLastMonth: 22, activeThisMonth: 14 }, onboarding: { milestonesDone: 5 }, teamsNotOnRaya: [] }, { Type: 'Customer' }),
  acct(A.pellam, 'Pellam Logistics', null, null, null, null, {}),
  acct(A.sable, 'Sable Robotics', null, null, null, null, { usage: { seats: 15, activeLastMonth: 6, activeThisMonth: 9 }, onboarding: { milestonesDone: 2 }, teamsNotOnRaya: ['RevOps'] }, { Type: 'Customer' }),
  acct(A.tidewater, 'Tidewater Media', null, null, null, null, {}),
]

// The 2 questions that turn into columns at the start of the hero animation.
export const COLUMN_QUESTIONS = ['Has this company hired a new CRO this year?', 'What data warehouse are they running on?']

// 1 ICP for all of Raya: the Accounts 'ICP fit' filter, deal risks, people fit and the outbound run all read it.
// fitMin and minSize are Proposed settings, not benchmarks. Source: <TBD: source>. The line names no industry.
export const ICP = { minSize: 200, fitMin: 75, line: '200 people or more, a sales team, hiring RevOps now.' }

/* ---------- People: Contacts and Leads ---------- */
// 1 Contact or Lead per email. A Contact sits at an Account (AccountId). A Lead holds Company as text; raya.accountId is the
// Account it matches (used on conversion), never a Salesforce field.
const split = full => { const i = full.indexOf(' '); return i < 0 ? { FirstName: null, LastName: full } : { FirstName: full.slice(0, i), LastName: full.slice(i + 1) } }
const place = (loc, city = 'MailingCity', state = 'MailingState') => { if (!loc) return { [city]: null, [state]: null }; const [c, s = null] = loc.split(', '); return { [city]: c, [state]: s } }
const contact = (Id, Name, Title, loc, AccountId, Email, raya = {}) => ({ Id, ...split(Name), Name, Title, Email, ...place(loc), AccountId, raya })
const lead = (Id, Name, Title, Company, loc, Email, more = {}, raya = {}) => ({ Id, ...split(Name), Name, Title, Company, Email, ...place(loc, 'City', 'State'), IsConverted: false, ...more, raya })

// Contacts at the target accounts (was PEOPLE): the People page set, same order. raya.fit: Good Fit. raya.fitReason: the Reasoning column.
// Sequence membership moved to Enrollment (SEED_ENROLLMENTS).
export const CONTACTS = [
  contact(C.ron, 'Ron Blankfield', 'Chief Revenue Officer', 'Chicago, Illinois', A.acme, 'ron@acme.com', { fit: true, fitReason: 'Current CRO at Acme Corp, hired in February', emailVerified: true, stance: 'Supporter' }),
  contact(C.priya, 'Priya Natarajan', 'VP Sales Operations', 'Chicago, Illinois', A.acme, 'priya.n@acme.com', { fit: true, fitReason: 'Current VP Sales Ops, owns the buying process', emailVerified: true, stance: 'Neutral' }),
  contact(C.dan, 'Dan Okafor', 'CFO', 'Chicago, Illinois', A.acme, 'dokafor@acme.com', { fit: false, fitReason: 'Finance, not a revenue leader', emailVerified: false, stance: 'Changed role' }),
  contact(C.lena, 'Lena Morris', 'Chief Revenue Officer', 'Detroit, Michigan', A.limon, 'lena.morris@limon.io', { fit: true, fitReason: 'Current CRO at Limon Industries, hired in March', emailVerified: true, stance: 'Supporter' }),
  contact(C.maya, 'Maya Reeves', 'Chief Revenue Officer', 'Boston, Massachusetts', A.northstar, 'maya@northstarbio.com', { fit: true, fitReason: 'Current CRO at Northstar Bio, hired in January', emailVerified: true, stance: 'Neutral' }),
  // Sam Whitaker: 1 record for PEOPLE, MATCHES and OUTBOUND_LEADS l9 (CTO, New York in all 3). The CEO search's Sam Whitaker is Lead samCeo.
  contact(C.sam, 'Sam Whitaker', 'CTO', 'New York, New York', A.helix, 'sam@helixdata.ai', { fit: true, fitReason: 'Current CTO, Series B just closed', emailVerified: true, stance: 'Neutral' }),
  contact(C.ines, 'Ines Duarte', 'Head of RevOps', 'San Francisco Bay Area', A.brightline, 'ines.d@brightline.health', { fit: true, fitReason: 'Current Head of RevOps, recently promoted', emailVerified: true, stance: 'Supporter' }),
  contact(C.kai, 'Kai Lindqvist', 'VP Engineering', 'Austin, Texas', A.quarry, 'kai@quarrylabs.com', { fit: false, fitReason: `Company below ${ICP.minSize} employees`, emailVerified: false, stance: 'Neutral' }),
]
// Champions and call contacts at the customer and past-deal accounts (Demo). Not on the People page. Titles and emails unknown.
export const OTHER_CONTACTS = [
  contact(C.paula, 'Paula Hart', null, null, A.ridgeview, null),
  contact(C.elliot, 'Elliot Shaw', null, null, A.corvid, null),
  contact(C.nora, 'Nora Vance', null, null, A.sable, null),
  contact(C.marta, 'Marta Ruiz', null, null, A.pellam, null),
]

// LeadSource for inbound demo requests and waitlist signups. 'Web' is a default picklist value; read the org's values on connect (<TBD: verify>).
const WEB = { LeadSource: 'Web' }
export const LEADS = [
  // The outbound run's leads. Industry and size are the company's. raya.fitScore: ICP fit 0 to 100. raya.fitReason: exactly 3 words.
  lead(L.dana, 'Dana Whitfield', 'VP Revenue', 'Fernhill Software', 'Austin, Texas', 'dana@fernhill.io', { Industry: 'B2B software', NumberOfEmployees: 220 }, { fitScore: 94, fitReason: 'First RevOps hire' }),
  lead(L.marcus, 'Marcus Hale', 'CRO', 'Copperline', 'Denver, Colorado', 'marcus@copperline.com', { Industry: 'B2B software', NumberOfEmployees: 240 }, { fitScore: 91, fitReason: 'Sales team doubling' }),
  lead(L.elena, 'Elena Vasquez', 'Head of Sales', 'Wrenfield Analytics', 'Chicago, Illinois', 'elena@wrenfield.com', { Industry: 'B2B software', NumberOfEmployees: 310 }, { fitScore: 88, fitReason: 'Forecasts in spreadsheets' }),
  lead(L.tom, 'Tom Avery', 'VP Sales', 'Halden Cloud', 'Boston, Massachusetts', 'tom@haldencloud.com', { Industry: 'B2B software', NumberOfEmployees: 260 }, { fitScore: 84, fitReason: 'New sales leader' }),
  lead(L.grace, 'Grace Liu', 'COO', 'Kestrel Data', 'Seattle, Washington', 'grace@kestreldata.com', { Industry: 'B2B software', NumberOfEmployees: 400 }, { fitScore: 79, fitReason: 'Fit, longer cycle' }),
  lead(L.owen, 'Owen Price', 'CEO', 'Saltmarsh', 'Portland, Oregon', 'owen@saltmarsh.io', { Industry: 'B2B software', NumberOfEmployees: 35 }, { fitScore: 58, fitReason: 'Too small, founder-led' }),
  lead(L.rachel, 'Rachel Ortiz', 'CRO', 'Ironbridge Group', 'Dallas, Texas', 'rachel@ironbridge.com', { Industry: 'B2B software', NumberOfEmployees: 4800 }, { fitScore: 52, fitReason: 'Role likely filled' }),
  lead(L.chris, 'Chris Doyle', 'Head of Growth', 'Brindle Studios', 'Los Angeles, California', 'chris@brindle.app', { Industry: 'B2B software', NumberOfEmployees: 220 }, { fitScore: 47, fitReason: 'No sales team' }),
  // Noah Brennan works at Vantage Freight, an Account with no Contact for him yet. A Lead keeps the People page as it was;
  // industry, size and fit come from the Account (model.js icpFitOf), so a lead never disagrees with its account.
  lead(L.noah, 'Noah Brennan', 'Head of Sales', 'Vantage Freight', 'Chicago, Illinois', 'noah@vantagefreight.com', {}, { accountId: A.vantage, fitReason: 'Logistics, scaling RevOps' }),
  // The CTO search (MATCHES). Cities as that search shows them.
  lead(L.aisha, 'Aisha Rahman', 'Co-founder & CTO', 'Parallax AI', 'New York, New York', null),
  lead(L.leo, 'Leo Brandt', 'CTO', 'Fennel Labs', 'New York, New York', null),
  lead(L.mira, 'Mira Chen', 'Co-founder & CTO', 'Tensorloop', 'New York, New York', null),
  lead(L.victor, 'Victor Osei', 'VP Engineering', 'Gridwise', 'New York, New York', null),
  lead(L.hannah, 'Hannah Kim', 'CTO', 'Lumen Retail', 'New York, New York', null),
  lead(L.ravi, 'Ravi Menon', 'CTO', 'Stackwise', 'Austin, Texas', null),
  lead(L.julia, 'Julia Novak', 'Co-founder & CTO', 'Quillmark', 'New York, New York', null),
  // Booked by the seeded NY AI Startup CTOs agent (AGENT_BOOKINGS). Demo name. Title and city unknown.
  lead(L.omar, 'Omar Haddad', null, 'Kiln Robotics', null, null),
  // The CEO search (PROSPECTS). Invented people, not the real founders shown in the source.
  lead(L.aishaCeo, 'Aisha Rahman', 'Founder & CEO', 'Parallax AI', 'San Francisco, California', null),
  lead(L.leoCeo, 'Leo Brandt', 'CEO & Co-Founder', 'Fennel Labs', 'San Francisco, California', null),
  lead(L.miraCeo, 'Mira Chen', 'Co-founder and CEO', 'Tensorloop', 'San Francisco, California', null),
  lead(L.juliaCeo, 'Julia Novak', 'CEO', 'Quillmark', 'San Francisco Bay Area', null),
  lead(L.anil, 'Anil Dharni', 'Co-Founder & CEO', 'Northbeam Labs', 'San Francisco, California', null),
  lead(L.victorCeo, 'Victor Osei', 'VP Engineering', 'Gridwise', 'San Francisco, California', null),
  lead(L.hannahCeo, 'Hannah Kim', 'CEO', 'Lumen Retail', 'San Francisco, California', null),
  lead(L.raviCeo, 'Ravi Menon', 'CEO', 'Stackwise', 'Austin, Texas', null),
  // The CEO search's Sam Whitaker, as that search shows him. No Email: the address belongs to Contact sam (1 record per email).
  lead(L.samCeo, 'Sam Whitaker', 'Co-Founder & CEO', 'Helix Data', 'San Francisco, California', null, {}, { accountId: A.helix }),
  // Inbound demo requests (INBOUND). Jada Fox works at Orbitline, an Account with no Contact for her yet.
  lead(L.ari, 'Ari Cole', 'Director of Sales', 'Halden Cloud', null, null, WEB),
  lead(L.jada, 'Jada Fox', 'Head of Sales', 'Orbitline', null, null, WEB, { accountId: A.orbit }),
  lead(L.mia, 'Mia Torres', 'Ops Lead', 'Saltmarsh', null, null, WEB),
  // Waitlist signups (WAITLIST). NumberOfEmployees is checked against ICP.minSize.
  lead(L.lila, 'Lila Moreno', 'Head of RevOps', 'Tallwater', null, null, { ...WEB, NumberOfEmployees: 900 }),
  lead(L.rosa, 'Rosa Delgado', 'VP Sales', 'Corbel Systems', null, null, { ...WEB, NumberOfEmployees: 450 }),
  lead(L.gavin, 'Gavin Ellis', 'Sales Manager', 'Grainline', null, null, { ...WEB, NumberOfEmployees: 150 }),
  lead(L.ethan, 'Ethan Park', 'Founder', 'Smallbatch', null, null, { ...WEB, NumberOfEmployees: 12 }),
]
// Inbound demo requests, in seed order: whoIds. Priya Natarajan is Contact priya (same email domain, same title).
export const INBOUND = [C.priya, L.ari, L.jada, L.mia]
// Waitlist signups, in seed order: whoIds.
export const WAITLIST = [L.lila, L.rosa, L.gavin, L.ethan]

/* ---------- Opportunities ---------- */
// OpportunityStage (read-only in Salesforce). StageName joins on ApiName or MasterLabel: <TBD: verify>; here both are equal.
// Open stage names captured from the reference product. Probability and forecast categories are Proposed (Demo).
// raya.guidance and raya.need (key fields to leave the stage, NEED_LABEL keys) are Raya-only.
const stage = (n, name, DefaultProbability, ForecastCategoryName, raya, closed = null) => ({
  Id: `~OSRAYA0000000${n}4DA`, ApiName: name, MasterLabel: name, DefaultProbability, ForecastCategoryName,
  IsClosed: !!closed, IsWon: closed === 'won', SortOrder: n, IsActive: true, raya,
})
export const OPPORTUNITY_STAGES = [
  stage(1, 'Lead Staging', 10, 'Pipeline', { guidance: 'Confirm a real problem and a person who owns it.', need: ['nextStep'] }),
  stage(2, 'Discovery', 20, 'Pipeline', { guidance: 'Map the pain, current tools and how they buy.', need: ['nextStep', 'contact'] }),
  stage(3, 'Evaluation', 40, 'Pipeline', { guidance: 'Run the demo or pilot against agreed success criteria.', need: ['amount', 'close', 'q_criteria'] }),
  stage(4, 'Proposal', 60, 'Best Case', { guidance: 'Send pricing. Make sure the economic buyer has seen it.', need: ['economic', 'q_metrics'] }),
  stage(5, 'Negotiation', 80, 'Commit', { guidance: 'Clear security, legal and procurement. Lock the close date.', need: ['decision', 'q_paper'] }),
  stage(6, 'Closed Won', 100, 'Closed', { guidance: '', need: [] }, 'won'),
  stage(7, 'Closed Lost', 0, 'Omitted', { guidance: '', need: [] }, 'lost'),
]
// The open stages, in order.
export const STAGES = OPPORTUNITY_STAGES.filter(s => !s.IsClosed).map(s => s.MasterLabel)
export const CLOSED_WON = 'Closed Won', CLOSED_LOST = 'Closed Lost'
export const NEED_LABEL = { nextStep: 'Next step', contact: 'At least 1 contact role', amount: 'Amount', close: 'Close date', economic: 'An Economic Buyer contact role', decision: 'A Decision Maker contact role', q_criteria: 'Decision criteria', q_metrics: 'Metrics', q_paper: 'Paper process' }
// Role picker values. 'Champion' is not a default OpportunityContactRole.Role value: it stays Raya-only (OCR raya.role, RAYA_ONLY_ROLES).
export const CONTACT_ROLES = ['Decision Maker', 'Economic Buyer', 'Champion', 'Influencer', 'Technical Buyer']
export const RAYA_ONLY_ROLES = ['Champion']
export const LOSS_REASONS = ['Price', 'Lost to competitor', 'No decision', 'Timing', 'Missing feature', 'Other']

// Close dates: days from today. Relative to now. The offsets are the seed dates as seen on 13 Oct 2026.
// store.jsx reanchor moves a seeded close date on every load, unless the user approved or edited it.
export const CLOSE_IN = { [O.o1]: 17, [O.o2]: 33, [O.o3]: 17, [O.o4]: 99, [O.o5]: 19, [O.o6]: 169, [O.o7]: 63 }

// Morning brief (Proposed). Demo seed. Relative to now.
// Changes since the last brief, `hours` before the delivery anchor (the latest 8:00). The seeded Deal Update run names them.
// Each becomes 1 OpportunityFieldHistory row in the deal's activity (seedOpps).
export const OPP_MOVES = [
  { id: '~FHRAYA000000014DA', opportunityId: O.o4, hours: 6, byId: USER_IDS.casey, field: 'StageName', oldValue: 'Lead Staging', newValue: 'Discovery', change: { type: 'stage', from: 'Lead Staging', to: 'Discovery' }, text: 'Stage changed from Lead Staging to Discovery', short: 'Helix Data moved to Discovery' },
  { id: '~FHRAYA000000024DA', opportunityId: O.o6, hours: 9, byId: USER_IDS.riley, field: 'created', oldValue: null, newValue: null, change: { type: 'created', to: 'Lead Staging' }, text: 'Created at Lead Staging', short: 'Vantage Freight is new' },
  { id: '~FHRAYA000000034DA', opportunityId: O.o5, hours: 10, byId: USER_IDS.taylor, field: 'Amount', oldValue: 520000, newValue: 640000, change: { type: 'amount', from: 520000, to: 640000 }, text: 'Amount changed from $520K to $640K', short: 'Brightline Health amount now $640K' },
]

/* Seed opportunities (Demo). Modelled on the Salesforce opportunity: Path with guidance and key fields, contact roles, activity,
   close won or lost. Relative to now: activity dates, task due dates and the stage date. Risk text names dates, never a day count:
   the text is saved with the deal, so a count would go stale. Risk evidence: { kind: 'mail' | 'meet' | 'record', text, id?, source? }.
   id: the activity record behind it. source: 'crm' (shown as the connected CRM's name), or a named source ('LinkedIn').
   Activity `days` = days ago, task `dueDays` = days from due date to today (negative = future), `stageDays` = days in the current stage.
   o4 and o6 take their stage date from OPP_MOVES. */
const OPP_SEED = [
  { Id: O.o1, Name: 'Acme Corp, Platform expansion', AccountId: A.acme, OwnerId: USER_IDS.alex, StageName: 'Negotiation', Amount: 420000, NextStep: 'Send the security pack to Priya', stageDays: 12,
    roles: [['00KRAYA000000012DA', C.ron, 'Champion', true], ['00KRAYA000000022DA', C.priya, 'Decision Maker']],
    activity: [
      { Id: TK.o1Email, type: 'Task', TaskSubtype: 'Email', Subject: 'Priya: "Procurement will need the full security pack."', days: 11 },
      { Id: TK.o1Call, type: 'Task', TaskSubtype: 'Call', Subject: 'Pricing call with Ron. Agreed on 3-year term.', days: 14 },
      { Id: TK.o1Task, type: 'Task', TaskSubtype: 'Task', Subject: 'Send security pack', dueDays: 0 }],
    risks: [{ id: sid('rsk', 1), title: 'Close date can’t survive approvals ahead', why: 'Security review and procurement are both still open.',
      evidence: [{ kind: 'mail', id: TK.o1Email, text: `Email from Priya, ${dayMonth(daysAgo(11))}: “Procurement will need the full security pack.”` }, { kind: 'record', source: 'crm', text: 'Security review stage not started' }] }] },
  { Id: O.o2, Name: 'Limon Industries, New logo', AccountId: A.limon, OwnerId: USER_IDS.taylor, StageName: 'Proposal', Amount: 1200000, NextStep: 'Re-engage Lena with the forecasting case study', stageDays: 30,
    roles: [['00KRAYA000000032DA', C.lena, 'Economic Buyer', true]],
    activity: [
      { Id: EV.o2Review, type: 'Event', Subject: 'Meeting "Proposal review" cancelled', days: 21 },
      { Id: TK.o2Email, type: 'Task', TaskSubtype: 'Email', Subject: '3 emails to Lena Morris, no reply', days: 23 },
      { Id: TK.o2Task, type: 'Task', TaskSubtype: 'Task', Subject: 'Call Lena about the cancelled review', dueDays: 5 }],
    risks: [{ id: sid('rsk', 2), title: 'Sponsor has gone quiet', why: `No reply from the economic buyer since ${dayMonth(daysAgo(23))}. Last meeting was cancelled.`,
      evidence: [{ kind: 'meet', id: EV.o2Review, text: `Meeting “Proposal review” cancelled, ${dayMonth(daysAgo(21))}` }, { kind: 'mail', id: TK.o2Email, text: `3 emails to Lena Morris unanswered since ${dayMonth(daysAgo(23))}` }] }] },
  { Id: O.o3, Name: 'Northstar Bio, Pilot', AccountId: A.northstar, OwnerId: USER_IDS.jordan, StageName: 'Evaluation', Amount: 180000, NextStep: 'Agree pilot success criteria', stageDays: 9,
    roles: [['00KRAYA000000042DA', C.maya, 'Champion', true]],
    activity: [{ Id: TK.o3Call, type: 'Task', TaskSubtype: 'Call', Subject: 'Discovery recap with Maya', days: 7 }], risks: [] },
  { Id: O.o4, Name: 'Helix Data, Enterprise', AccountId: A.helix, OwnerId: USER_IDS.casey, StageName: 'Discovery', Amount: 260000, NextStep: 'Book technical deep dive',
    roles: [['00KRAYA000000052DA', C.sam, 'Decision Maker', true]],
    activity: [{ Id: TK.o4Email, type: 'Task', TaskSubtype: 'Email', Subject: 'Congrats on the Series B, intro sent', days: 4 }], risks: [] },
  { Id: O.o5, Name: 'Brightline Health, Renewal + upsell', AccountId: A.brightline, OwnerId: USER_IDS.taylor, StageName: 'Proposal', Amount: 640000, NextStep: 'Confirm new budget owner after Ines promotion', stageDays: 16,
    roles: [['00KRAYA000000062DA', C.ines, 'Champion', true]],
    activity: [
      { Id: '~NTRAYA000000014DA', type: 'Note', Title: 'Ines promoted to Head of RevOps', days: 15 },
      { Id: EV.o5Qbr, type: 'Event', Subject: 'QBR with Ines Duarte', days: 7 }],
    risks: [{ id: sid('rsk', 3), title: 'Champion changed roles', why: 'Ines Duarte moved from Director to Head of RevOps. Budget owner may have changed.',
      evidence: [{ kind: 'record', source: 'LinkedIn', text: `title change detected ${dayMonth(daysAgo(15))}` }] }] },
  { Id: O.o6, Name: 'Vantage Freight, Lead', AccountId: A.vantage, OwnerId: USER_IDS.riley, StageName: 'Lead Staging', Amount: 6400000, NextStep: '', roles: [], activity: [], risks: [], captured: true },
  { Id: O.o7, Name: 'Quarry Labs, Starter', AccountId: A.quarry, OwnerId: USER_IDS.riley, StageName: 'Discovery', Amount: 45000, NextStep: 'Decide whether to disqualify', stageDays: 20,
    roles: [['00KRAYA000000072DA', C.kai, 'Influencer']], activity: [],
    risks: [{ id: sid('rsk', 4), title: 'Outside ICP', why: `Company size 95. ICP floor is ${ICP.minSize} employees.`, evidence: [{ kind: 'record', source: 'Enrichment', text: 'employee count 95' }] }] },
]
// The seed risks by opportunity, for store.jsx refreshSeed (seeded risk text is seed-owned).
export const SEED_RISKS = Object.fromEntries(OPP_SEED.map(o => [o.Id, o.risks]))
// Seed next steps by opportunity, for store.jsx refreshSeed.
export const SEED_NEXT_STEP = Object.fromEntries(OPP_SEED.map(o => [o.Id, o.NextStep]))

// An OpportunityContactRole. 'Champion' sits in raya.role with Role null (RAYA_ONLY_ROLES).
const ocr = (Id, OpportunityId, ContactId, role, IsPrimary = false) => RAYA_ONLY_ROLES.includes(role)
  ? { Id, OpportunityId, ContactId, Role: null, IsPrimary, raya: { role } }
  : { Id, OpportunityId, ContactId, Role: role, IsPrimary }

/* Opportunities as live records (state.opps): Salesforce fields, 2 child-record containers and raya.
   contactRoles: OpportunityContactRole records. activity: Task, Event, Note and OpportunityFieldHistory records, newest change first.
   Neither container is an Opportunity field: on write-back each item is its own record. raya: risks, lossReason, closeNote,
   closedAt, lastOpenStage (the stage to reopen at), captured. IsClosed and IsWon follow StageName (OPPORTUNITY_STAGES).
   Demo seed. Relative to now. OPP_MOVES rows are added as logged changes, `hours` before anchor (the latest morning brief delivery). */
export const seedOpps = (anchor = lastDelivery('8:00')) => OPP_SEED.map(o => {
  const { stageDays, roles, activity, risks, captured, ...fields } = o
  const acts = activity.map(({ type, days, dueDays, ...x }) => {
    const base = { ...x, OwnerId: o.OwnerId }
    if (type === 'Task' && dueDays != null) return { ...base, WhatId: o.Id, ActivityDate: ymd(daysAgo(dueDays)), Status: 'Not Started', IsClosed: false }
    const ts = daysAgo(days)
    if (type === 'Task') return { ...base, WhatId: o.Id, Status: 'Completed', IsClosed: true, ActivityDate: ymd(ts), CreatedDate: ts }
    if (type === 'Event') return { ...base, WhatId: o.Id, StartDateTime: ts, CreatedDate: ts }
    return { ...base, Body: null, IsPrivate: false, ParentId: o.Id, CreatedDate: ts } // Note
  })
  let stageAt = stageDays != null ? daysAgo(stageDays) : undefined
  for (const m of OPP_MOVES.filter(x => x.opportunityId === o.Id)) {
    const ts = hoursBefore(anchor, m.hours)
    acts.unshift({ Id: m.id, OpportunityId: o.Id, Field: m.field, OldValue: m.oldValue, NewValue: m.newValue, CreatedDate: ts, CreatedById: m.byId, raya: { text: m.text, change: m.change } })
    if (m.change.type === 'stage' || m.change.type === 'created') stageAt = ts
  }
  return {
    ...fields, CloseDate: inDays(CLOSE_IN[o.Id]), Description: '', IsClosed: false, IsWon: false, LeadSource: SEED_LEAD_SOURCE[o.Id], ...(stageAt ? { LastStageChangeDate: stageAt } : {}),
    contactRoles: roles.map(([id, who, role, primary]) => ocr(id, o.Id, who, role, !!primary)),
    activity: acts,
    raya: { risks: risks.map(r => ({ ...r, resolved: false })), ...(captured ? { captured: true } : {}) },
  }
})
// The seed deals as the CRM imports them, at load time. Use seedOpps() for a fresh copy.
/* Lead source (22 Oct 2026, Mothi: "events should be part of lead sources"). Salesforce's standard LeadSource picklist, with Event and
   Outbound added as most orgs do; read the org's own values on connect (<TBD: verify>). Seeded deals get a source so the sales cycle can
   be split by it (cycle.js). Demo data. Seed 7 fills it on saved seeded deals that have none (store.jsx refreshSeed). */
export const LEAD_SOURCES = ['Event', 'Web', 'Outbound', 'Referral', 'Partner', 'Other']
export const SEED_LEAD_SOURCE = { [O.o1]: 'Event', [O.o2]: 'Outbound', [O.o3]: 'Web', [O.o4]: 'Event', [O.o5]: 'Referral', [O.o6]: 'Web', [O.o7]: 'Outbound' }
export const OPPORTUNITIES = seedOpps()

// 5 closed past deals (was DEAL_HISTORY), for stage norms and the win/loss and closed-lost agents. Demo seed. Not in state.opps.
// raya.stageDays: days spent in each stage (a live product reads them from OpportunityHistory, whose dates the seed never gave).
// Amount, CloseDate and OwnerId were never given: null (<TBD: source>). CloseDate is required in Salesforce.
const past = (Id, Name, AccountId, won, stageDays, LeadSource) => ({ Id, Name, AccountId, OwnerId: null, StageName: won ? CLOSED_WON : CLOSED_LOST, IsClosed: true, IsWon: won, Amount: null, CloseDate: null, LeadSource,
  raya: { stageDays, lastOpenStage: Object.keys(stageDays).pop() } })
export const PAST_OPPS = [
  past(O.h1, 'Ridgeview Analytics, Platform', A.ridgeview, true, { Discovery: 10, Evaluation: 16, Proposal: 12, Negotiation: 22 }, 'Event'),
  past(O.h2, 'Corvid Health, Expansion', A.corvid, true, { Discovery: 14, Evaluation: 20, Proposal: 15, Negotiation: 28 }, 'Outbound'),
  past(O.h3, 'Pellam Logistics, New logo', A.pellam, false, { 'Lead Staging': 30, Discovery: 9, Evaluation: 21, Proposal: 13 }, 'Outbound'),
  past(O.h4, 'Sable Robotics, Pilot', A.sable, true, { Discovery: 15, Evaluation: 15, Proposal: 16, Negotiation: 25 }, 'Event'),
  past(O.h5, 'Tidewater Media, Starter', A.tidewater, false, { 'Lead Staging': 26, Discovery: 12 }, 'Web'),
]

/* ---------- Morning brief ---------- */
// 5 sections in brief order. A section shows live when its needs are met; anyOf needs at least 1 of its needs.
export const BRIEF_SECTIONS = [
  { key: 'moves', title: 'Pipeline movements', needs: ['crm'] },
  { key: 'updates', title: 'Updates Raya found', needs: ['crm'], anyOf: ['email', 'calendar'] },
  { key: 'stalled', title: 'Stalled deals', needs: ['crm'] },
  { key: 'meetings', title: 'Meeting intel', needs: ['calendar'] },
  { key: 'priorities', title: 'Top 3 priorities', needs: ['crm'] },
]
export const BRIEF_TIMES = ['7:00', '7:30', '8:00', '8:30', '9:00']
// Proposed setting. Not a benchmark. A stage needs this many past deals before Raya judges a stall in it.
export const STALL_MIN_HISTORY = 3

/* ---------- Signals (Raya objects) ---------- */
// Account signals (was SIGNALS). detectedAt: ISO, relative to page load (SEED_AT); precision 'month' means only the month is known
// (the day is a placeholder mid-month). Shown with model.js signalWhen: 'in February', '4h ago', '1d ago'. A seeded signal's age is
// read against SEED_AT, so it reads the same all session, as the seed's fixed labels did. createdAt: detectedAt.
export const SEED_AT = Date.now()
const ago = h => new Date(SEED_AT - h * 3600e3).toISOString()
const withCreated = x => ({ ...x, createdAt: x.detectedAt ?? null })
export const SIGNALS = [
  { id: sid('sig', 1), type: 'Leadership change', text: 'Hired Ron Blankfield as CRO.', nextStep: 'Add Ron to the New CRO welcome journey', detectedAt: '2026-02-15T12:00:00.000Z', precision: 'month', whatId: A.acme, whoId: C.ron, sourceUrl: null },
  { id: sid('sig', 2), type: 'Funding', text: 'Raised a $40M Series B led by Index.', nextStep: 'Enroll the CTO and VP Eng in outbound', detectedAt: ago(4), whatId: A.helix, sourceUrl: null },
  { id: sid('sig', 3), type: 'Headcount', text: 'Sales team grew 32% in 90 days.', nextStep: 'Pitch the rep-ramp use case', detectedAt: ago(24), whatId: A.brightline, sourceUrl: null },
  { id: sid('sig', 4), type: 'Earnings', text: 'CFO cited “forecast accuracy” as a 2027 priority on the Q3 call.', nextStep: 'Share the forecasting case study with Lena', detectedAt: ago(72), whatId: A.limon, sourceUrl: null },
  { id: sid('sig', 5), type: 'Hiring', text: '6 open RevOps roles posted this month.', nextStep: 'Book discovery with Head of Sales', detectedAt: ago(120), whatId: A.vantage, sourceUrl: null },
].map(withCreated)

/* ---------- Meetings: Event + EventRelation ---------- */
// Demo seed. StartDateTime is relative to now on workdays (time.js workdayAt), so no seeded meeting lands on a weekend.
// The meeting's state is derived (calendar.js meetingRows): done once its day has passed, live on its day when raya.live, else upcoming.
// raya.followUp: the promises made in the follow-up email and its closing ask. Its action items are Tasks (MEETING_TASKS).
// raya.bookedByAgentId: the agent that booked it (credited only while that agent exists).
const M_AT = { m1: workdayAt(0, '11:00'), m2: workdayAt(0, '15:30'), m3: workdayAt(1, '10:00'), m4: workdayAt(-5, '14:00') }
const dueAfter = (key, n) => addWorkdays(M_AT[key], n)
const by = (key, n) => fmtShortDay(dueAfter(key, n))
const plusMin = (iso, min) => new Date(Date.parse(iso) + min * 60e3).toISOString()
const event = (Id, Subject, StartDateTime, min, WhatId, WhoId, raya = {}) => ({ Id, Subject, StartDateTime, EndDateTime: plusMin(StartDateTime, min), DurationInMinutes: min, IsAllDayEvent: false, ShowAs: 'Busy', WhatId, WhoId, OwnerId: CURRENT_USER_ID, raya })
export const MEETINGS = [
  // m1's security pack is due the day of the meeting, the same day as the Acme deal's 'Send security pack' task.
  event(EV.m1, 'Acme Corp, Security review prep', M_AT.m1, 30, A.acme, C.ron, { live: true,
    followUp: { lines: ['I will send the security pack today.', `I will intro you to our manufacturing reference by ${by('m1', 3)}.`], next: `Next step: 30 minutes with Priya on ${by('m1', 4)} to confirm SSO.` } }),
  event(EV.m2, 'Limon Industries, Proposal walk-through', M_AT.m2, 45, A.limon, C.lena, { followUp: { lines: [`I will send the forecasting case study by ${by('m2', 3)}.`], next: 'Next step: 30 minutes to agree the rollout plan.' } }),
  // Booked by the seeded NY AI Startup CTOs agent (Sam Whitaker's enrollment is 'booked'). Credited only while that agent exists.
  event(EV.m3, 'Helix Data, Discovery', M_AT.m3, 30, A.helix, C.sam, { bookedByAgentId: AGENT_IDS.ny, followUp: { lines: [], next: 'Next step: a technical deep dive with your team.' } }),
  event(EV.m4, 'Brightline Health, QBR', M_AT.m4, 60, A.brightline, C.ines, { followUp: { lines: [], next: 'Can you confirm who owns the renewal budget now that you lead RevOps?' } }),
]
// Meetings the seeded NY AI Startup CTOs agent booked (Demo). Shown only while that agent exists (calendar.js meetingRows).
// Julia Novak is the only CTO search person with no pending draft. Omar Haddad is a Demo name.
export const AGENT_BOOKINGS = [
  event(EV.bkNy1, 'Quillmark intro', workdayAt(2, '10:00'), 30, null, L.julia, { bookedByAgentId: AGENT_IDS.ny }),
  event(EV.bkNy2, 'Kiln Robotics intro', workdayAt(3, '09:30'), 30, null, L.omar, { bookedByAgentId: AGENT_IDS.ny }),
]
// Attendees, 1 row per person (EventRelation). Order is the order the meeting lists them. model.js attendeesOf reads them.
const rel = (Id, EventId, RelationId) => ({ Id, EventId, RelationId, IsInvitee: true })
export const EVENT_RELATIONS = [
  rel('0RERAYA000000014DA', EV.m1, C.ron), rel('0RERAYA000000024DA', EV.m1, C.priya), rel('0RERAYA000000034DA', EV.m2, C.lena),
  rel('0RERAYA000000044DA', EV.m3, C.sam), rel('0RERAYA000000054DA', EV.m4, C.ines),
  rel('0RERAYA000000064DA', EV.bkNy1, L.julia), rel('0RERAYA000000074DA', EV.bkNy2, L.omar),
]
// The meetings' action items (was MEETINGS follow.items): Tasks owned by the user. An item the customer owns keeps the user as
// OwnerId (a Task owner is always a User) and names the person in raya.assigneeWhoId. raya.eventId: the meeting.
const item = (Id, eventKey, Subject, n, WhatId, assigneeWhoId) => ({ Id, Subject, TaskSubtype: 'Task', Status: 'Not Started', IsClosed: false, ActivityDate: ymd(dueAfter(eventKey, n)), OwnerId: CURRENT_USER_ID, WhatId,
  raya: { eventId: EV[eventKey], ...(assigneeWhoId ? { assigneeWhoId } : {}) } })
export const MEETING_TASKS = [
  item(TK.m1a, 'm1', 'Send security pack', 0, A.acme), item(TK.m1b, 'm1', 'Intro to manufacturing reference', 3, A.acme), item(TK.m1c, 'm1', 'Confirm SSO requirement', 4, A.acme, C.priya),
  item(TK.m2a, 'm2', 'Send the forecasting case study', 3, A.limon),
  item(TK.m3a, 'm3', 'Book the technical deep dive', 3, A.helix),
  item(TK.m4a, 'm4', 'Confirm the new budget owner', 3, A.brightline),
]
// The user's own internal events (Demo), weekly. raya.weekday: 1 = Monday. raya.time: local 'HH:MM'. Recurrence fields are Raya-only
// here (Salesforce recurrence fields are not modelled). Placed clear of every MEETINGS time (10:00 to 10:30, 11:00 to 11:30,
// 15:30 to 16:15) and of each other, so no weekday has 2 overlapping busy events whatever day today is.
const internal = (Id, Subject, weekday, time, min) => ({ Id, Subject, DurationInMinutes: min, IsAllDayEvent: false, ShowAs: 'Busy', OwnerId: CURRENT_USER_ID, raya: { weekday, time } })
export const CAL_EVENTS = [
  internal(EV.cePipe, 'Pipeline review', 1, '13:00', 60),
  internal(EV.ce11, '1:1 with Taylor', 2, '09:00', 30),
  internal(EV.ceLunch, 'Team lunch', 3, '12:30', 60),
  internal(EV.ceFc, 'Forecast call', 4, '13:30', 60),
  internal(EV.ceBoard, 'Board prep', 5, '13:00', 60),
  internal(EV.ceHire, 'Hiring sync', 5, '15:00', 30),
]

/* ---------- Sequences and enrollments (Raya objects, DATA_MODEL section 5) ---------- */
// Steps live on the sequence only. step: { id, channel: 'Email' | 'LinkedIn' | 'Call', day, mode: 'auto' | 'manual', subject }.
// agentKind: the kind of agent that runs it ('outbound' | 'inbound'), so the owner reads 'Outbound agent' even after that agent is deleted
// (model.js sequenceOwner). counts: { enrolled, replies, meetings }. createdAt: the day its agent was made (store.jsx SEED_AGENTS),
// null for New CRO welcome, whose creation time the seed never gave (<TBD: source>).
const steps = (seq, list) => list.map(([channel, day, mode, subject], i) => ({ id: sid('stp', seq * 10 + i + 1), channel, day, mode, subject }))
export const SEQUENCES = [
  // Step 1 is manual (Demo seed): the agent runs 'Autopilot for follow-ups', so first emails wait in Review.
  { id: SEQUENCE_IDS.s1, createdAt: daysAgo(30), name: 'NY AI Startup CTOs', active: true, ownerId: CURRENT_USER_ID, agentId: AGENT_IDS.ny, agentKind: 'outbound', counts: { enrolled: 48, replies: 9, meetings: 3 }, steps: steps(1, [
    ['Email', 1, 'manual', 'Your AI needs clean pipeline data'],
    ['LinkedIn', 2, 'auto', 'Connection request with note'],
    ['Call', 4, 'manual', 'Dialer task with generated script'],
    ['Email', 7, 'auto', 'Re: clean pipeline data'],
  ]) },
  { id: SEQUENCE_IDS.s2, createdAt: null, name: 'New CRO welcome', active: true, ownerId: CURRENT_USER_ID, counts: { enrolled: 12, replies: 4, meetings: 2 }, steps: steps(2, [
    ['Email', 1, 'manual', 'Congrats on the new role'],
    ['LinkedIn', 3, 'auto', 'Comment on announcement post'],
    ['Email', 6, 'auto', 'First 90 days playbook'],
  ]) },
  { id: SEQUENCE_IDS.s3, createdAt: daysAgo(33), name: 'Inbound demo requests', active: false, ownerId: SHARED_OWNER_ID, agentId: AGENT_IDS.inbound, agentKind: 'inbound', counts: { enrolled: 131, replies: 64, meetings: 22 }, steps: steps(3, [
    ['Email', 1, 'auto', 'Thanks for reaching out'],
    ['Call', 1, 'manual', 'Speed-to-lead call'],
  ]) },
]
// The repeat user's seeded sequence statuses (was PEOPLE seq and status). Status enum: active, paused, replied, booked, finished, removed.
// 'Step k of n' on People = the index of currentStepId in the sequence's steps. Enrolment dates were never given (null), so
// createdAt is null too (<TBD: source>). ownerId: the sequence's owner.
const enr = x => ({ ...x, createdAt: null, ownerId: CURRENT_USER_ID })
export const SEED_ENROLLMENTS = [
  { id: sid('enr', 1), sequenceId: SEQUENCE_IDS.s1, whoId: C.ron, status: 'replied', currentStepId: null, nextAt: null, enrolledAt: null, endedAt: null },
  { id: sid('enr', 2), sequenceId: SEQUENCE_IDS.s2, whoId: C.lena, status: 'active', currentStepId: sid('stp', 22), nextAt: null, enrolledAt: null, endedAt: null },
  { id: sid('enr', 3), sequenceId: SEQUENCE_IDS.s2, whoId: C.maya, status: 'active', currentStepId: sid('stp', 21), nextAt: null, enrolledAt: null, endedAt: null },
  { id: sid('enr', 4), sequenceId: SEQUENCE_IDS.s1, whoId: C.sam, status: 'booked', currentStepId: null, nextAt: null, enrolledAt: null, endedAt: null },
].map(enr)

/* ---------- Connectors ---------- */
export const APPS = [
  { name: 'Salesforce', cat: 'CRM', line: 'Your customers, deals and activity', desc: 'Sync accounts, contacts, opportunities and write activity back.', color: '#00a1e0' },
  { name: 'HubSpot', cat: 'CRM', line: 'Your companies, contacts and deals', desc: 'Sync companies, contacts and deals.', color: '#ff7a59' },
  { name: 'HighLevel', cat: 'CRM', line: 'Your contacts and sales pipelines', desc: 'Sync contacts, opportunities and pipelines.', color: '#188bf6' },
  { name: 'Zoho CRM', cat: 'CRM', line: 'Your accounts, contacts and deals', desc: 'Sync accounts, contacts and deals.', color: '#e42527' },
  { name: 'Pipedrive', cat: 'CRM', line: 'Your people, companies and deals', desc: 'Sync organizations, people and deals.', color: '#017737' },
  { name: 'Attio', cat: 'CRM', line: 'Your companies, people and deals', desc: 'Sync companies, people and deals.', color: '#000000' },
  // Google Workspace (Proposed, after the earlier live app's Workspace screen): 1 sign-in for mail, calendar and docs. Gmail and Google
  // Calendar stay as single-scope rows: the repeat user's seed reads them, and connecting Workspace replaces Gmail (email is pick 1).
  { name: 'Google Workspace', cat: 'Email', line: 'Mail, calendar and docs in 1 sign-in', desc: 'Mail, calendar, Drive, Docs and Sheets in 1 sign-in.', color: '#4285f4' },
  { name: 'Gmail', cat: 'Email', line: 'Read and send email from your inbox', desc: 'Read threads and send journey emails from your inbox.', color: '#ea4335' },
  { name: 'Outlook', cat: 'Email', line: 'Your Microsoft email and calendar', desc: 'Read threads and send journey emails.', color: '#0a64d8' },
  { name: 'Google Calendar', cat: 'Calendar', line: 'Prep before every meeting', desc: 'Find meetings to prep for and record.', color: '#1a73e8' },
  { name: 'Zoom', cat: 'Meetings', line: 'Record and summarize your calls', desc: 'Capture and transcribe calls.', color: '#2d8cff' },
  { name: 'Gong', cat: 'Meetings', line: 'Bring in your call recordings', desc: 'Import call recordings and transcripts.', color: '#8039df' },
  // More call recorders (Proposed, 15 Oct 2026, after the Rox tour: it plugs into the recorder you already use). Connecting is simulated.
  { name: 'Fathom', cat: 'Meetings', line: 'Bring in your Fathom calls', desc: 'Import Fathom recordings, transcripts and summaries.', color: '#00beff' },
  // Google Meet recordings (Proposed, 19 Oct 2026): recordings and transcripts Meet saves to Drive. Connecting is simulated.
  { name: 'Google Meet', cat: 'Meetings', line: 'Bring in your Meet recordings', desc: 'Import Google Meet recordings and transcripts saved to Drive.', color: '#00897b' },
  { name: 'Fireflies', cat: 'Meetings', line: 'Bring in your Fireflies calls', desc: 'Import Fireflies recordings and transcripts.', color: '#e22a85' },
  { name: 'Otter', cat: 'Meetings', line: 'Bring in your Otter notes', desc: 'Import Otter transcripts and notes.', color: '#3d5afe' },
  { name: 'Microsoft Teams', cat: 'Meetings', line: 'Record and summarize Teams calls', desc: 'Capture and transcribe Microsoft Teams calls.', color: '#5059c9' },
  { name: 'Slack', cat: 'Messaging', line: 'Post updates to your team channels', desc: 'Send teammate reports and alerts to channels.', color: '#4a154b' },
  { name: 'LinkedIn', cat: 'Social', line: 'Reach buyers on LinkedIn', desc: 'Run LinkedIn touches inside journeys.', color: '#0a66c2' },
  { name: 'X', cat: 'Social', line: 'Spot buyers and post on X', desc: 'Watch the topics and accounts you pick, and post what you approve.', color: '#000000' },
  { name: 'Reddit', cat: 'Social', line: 'Find people asking for help', desc: 'Watch the subreddits you pick, and post what you approve.', color: '#ff4500' },
  { name: 'Snowflake', cat: 'Data', line: 'Usage data from your data warehouse', desc: 'Bring product usage into the account view.', color: '#29b5e8' },
  { name: 'Mixpanel', cat: 'Analytics', line: 'See what customers do in your product', desc: 'Bring product events into the account view.', color: '#7856ff' },
  { name: 'PostHog', cat: 'Analytics', line: 'See how customers use your product', desc: 'Bring product usage and events into the account view.', color: '#1d4aff' },
  // Payments (Proposed, 15 Oct 2026): paid, failed and refunded payments per customer, read only.
  { name: 'Razorpay', cat: 'Payments', line: 'Payments, subscriptions and refunds', desc: 'Bring payments, subscriptions and refunds into the account view.', color: '#0c2451' },
  { name: 'Stripe', cat: 'Payments', line: 'Subscriptions, invoices and failed payments', desc: 'Bring subscriptions, invoices and refunds into the account view.', color: '#635bff' },
  { name: 'Zendesk', cat: 'Support', line: 'Bring in customer support tickets', desc: 'Pull tickets into account history.', color: '#03363d' },
  { name: 'Outreach', cat: 'Engagement', line: 'Bring in your email campaigns', desc: 'Import existing sequences.', color: '#5951ff' },
  // Cold email tools (Proposed, 20 Oct 2026). Connecting is simulated; no vendor API is called.
  { name: 'Instantly', cat: 'Engagement', line: 'Bring in your cold email campaigns', desc: 'Import campaigns, leads and replies from Instantly.', color: '#2563eb' },
  { name: 'Smartlead', cat: 'Engagement', line: 'Bring in your cold email campaigns', desc: 'Import campaigns, leads and replies from Smartlead.', color: '#5b3df5' },
  // Prototype only (15 Oct 2026, after the Rox tour). Connecting is simulated; no vendor API is called.
  { name: 'Apollo', cat: 'Prospect data', line: 'Find and enrich contacts', desc: 'Search people and companies, and fill in emails and titles.', color: '#1a1a1a' },
  { name: 'Crunchbase', cat: 'Signals', line: 'Funding and leadership changes', desc: 'Watch funding rounds, acquisitions and new leaders at your accounts.', color: '#146aff' },
  { name: 'G2', cat: 'Signals', line: 'Buyers researching your category', desc: 'See which companies compare tools like yours.', color: '#ff492c' },
  // PredictLeads (26 Oct 2026, roadmap row 3, docs/signal-provider-comparison.md): job openings and leadership news per company, by webhook.
  { name: 'PredictLeads', cat: 'Signals', line: 'Hiring and leadership changes', desc: 'Watch job openings and new leaders at your accounts, as they are posted.', color: '#1f6feb' },
  { name: 'Meeting bot', cat: 'Meetings', line: 'Raya joins your calls', desc: 'A bot joins Zoom, Meet and Teams calls and streams the transcript live. Built on Recall.ai.', color: '#141414' },
]

// Connection model (Proposed). 1 need = 1 kind of data Raya reads. pick1: Raya reads 1 app of the group at a time.
// tab: false = a single-app need inside a group (the CRM admins need their own CRM). It gets no Connectors tab and no consent of
// its own: the app's group need comes first in key order, so needsOf(app)[0] is the group and the group's consent applies.
export const NEEDS = {
  crm: { label: 'CRM', apps: ['Salesforce', 'HubSpot', 'HighLevel', 'Zoho CRM', 'Pipedrive', 'Attio'], pick1: true },
  email: { label: 'Email', apps: ['Google Workspace', 'Gmail', 'Outlook'], pick1: true },
  calendar: { label: 'Calendar', apps: ['Google Workspace', 'Google Calendar', 'Outlook'] },
  // Drive, Docs and Sheets: the files Raya answers questions from (Proposed). Only Google Workspace reads them today.
  docs: { label: 'Docs', word: 'documents', apps: ['Google Workspace'] },
  calls: { label: 'Call recording', apps: ['Meeting bot', 'Fathom', 'Google Meet', 'Zoom', 'Gong', 'Fireflies', 'Otter', 'Microsoft Teams'] },
  prospects: { label: 'Prospect data', word: 'a prospect data source', apps: ['Apollo'] },
  signals: { label: 'Signals', word: 'signal sources', apps: ['PredictLeads', 'Crunchbase', 'G2'] },
  chat: { label: 'Slack', apps: ['Slack'] },
  social: { label: 'LinkedIn', apps: ['LinkedIn'] },
  x: { label: 'X', apps: ['X'] },
  reddit: { label: 'Reddit', apps: ['Reddit'] },
  // word: how the need reads mid-sentence ('Connect your product usage data'), when the label alone reads clipped.
  data: { label: 'Product usage', word: 'product usage data', apps: ['Snowflake', 'Mixpanel', 'PostHog'] },
  // Not pick 1: many merchants run 2 payment gateways at once.
  payments: { label: 'Payments', apps: ['Razorpay', 'Stripe'] },
  support: { label: 'Support tickets', apps: ['Zendesk'] },
  engagement: { label: 'Sequences', apps: ['Outreach', 'Instantly', 'Smartlead'] },
  hubspot: { label: 'HubSpot', apps: ['HubSpot'], tab: false },
  salesforce: { label: 'Salesforce', apps: ['Salesforce'], tab: false },
  pipedrive: { label: 'Pipedrive', apps: ['Pipedrive'], tab: false },
  attio: { label: 'Attio', apps: ['Attio'], tab: false },
}
// Connectors page groups (display only, Proposed, 14 Oct 2026): plain-language section headers under Add more. Related needs share a
// group. Connect and consent still go by need. ?cat= takes a group id or any need in it (?cat=x opens Social). pick1: Raya uses 1 at a time.
export const CONNECTOR_GROUPS = [
  { id: 'crm', label: 'Your customer list (CRM)', needs: ['crm'], pick1: true },
  { id: 'email', label: 'Email and calendar', needs: ['email', 'calendar', 'docs'], pick1: true },
  { id: 'calls', label: 'Calls', needs: ['calls'] },
  { id: 'chat', label: 'Team chat', needs: ['chat'] },
  { id: 'social', label: 'Social', needs: ['social', 'x', 'reddit'] },
  { id: 'data', label: 'Product data', needs: ['data'] },
  // Payments was a 'bundle' package card (15 Oct 2026). Dropped 22 Oct 2026 (Mothi): Razorpay and Stripe are app cards like every other group.
  { id: 'payments', label: 'Payments', needs: ['payments'] },
  { id: 'support', label: 'Support', needs: ['support'] },
  { id: 'engagement', label: 'Outreach tools', needs: ['engagement'] },
  { id: 'prospects', label: 'Prospect data', needs: ['prospects'] },
  { id: 'signals', label: 'Signals', needs: ['signals'] },
]
export const connectorGroup = cat => CONNECTOR_GROUPS.find(t => t.id === cat || t.needs.includes(cat))
// A group's apps in need order, each once: Email and calendar reads Google Workspace, Gmail, Outlook, Google Calendar.
export const groupApps = g => [...new Set(g.needs.flatMap(k => NEEDS[k].apps))]

// What each connection lets Raya do, shown on the consent step. CRM is read only until write-back is turned on.
export const CONSENT = {
  crm: { read: 'Accounts, contacts, open deals and activity.', write: 'Nothing until you turn on write-back.', never: 'Delete or merge records without your approval.' },
  email: { read: 'Threads with people at your target accounts.', write: 'Emails you approve, and autopilot steps you turn on.', never: 'Delete or archive mail.' },
  // Calendar write matches what an approval does: the run books the times people pick. Nothing else on the calendar changes.
  calendar: { read: 'Meeting titles, times and attendees.', write: 'Meetings a teammate books after you approve the emails.', never: 'Move or decline meetings you already have.' },
  calls: { read: 'Recordings and transcripts of your calls.', write: 'Nothing.', never: 'Share recordings outside Raya.' },
  prospects: { read: 'People and companies that match your searches.', write: 'Nothing.', never: 'Email anyone without your approval.' },
  signals: { read: 'Funding, hiring, leadership and research signals at your accounts.', write: 'Nothing.', never: 'Share your account list.' },
  docs: { read: 'Drive files, Docs and Sheets you can open.', write: 'Nothing.', never: 'Share, move or delete your files.' },
  chat: { read: 'Channel names.', write: 'Agents report to channels you pick.', never: 'Read direct messages.' },
  // LinkedIn, X and Reddit agents draft posts and replies. Nothing goes out until you approve it.
  social: { read: 'Your profile, connections, Page visitors and the topics you approve.', write: 'Connection requests, replies and posts you approve.', never: 'Post or message without your approval.' },
  x: { read: 'Posts and replies in the topics and accounts you approve.', write: 'Posts and replies you approve.', never: 'Post, DM or follow without your approval.' },
  reddit: { read: 'Posts and replies in the subreddits you approve.', write: 'Posts and replies you approve.', never: 'Post, DM or follow without your approval.' },
  // Snowflake shares tables, Mixpanel and PostHog share events.
  data: { read: 'Product events and usage tables you share.', write: 'Nothing.', never: 'Change your data.' },
  payments: { read: 'Payments, refunds, subscriptions and settlements for your accounts.', write: 'Nothing.', never: 'Issue refunds, cancel subscriptions or change payment settings.' },
  support: { read: 'Tickets for your accounts.', write: 'Nothing.', never: 'Reply to tickets.' },
  engagement: { read: 'Your existing sequences.', write: 'Nothing.', never: 'Send from Outreach.' },
}

// The repeat user's connections (Demo seed), keyed by app name (Connection objects). The store and #/demo both read this, so they agree.
// Salesforce has write-back on. Zoom's token expired 2 days ago. No seeded agent needs call recordings, so nothing pauses because of it.
const SEED_CXN = { Salesforce: 1, Gmail: 2, 'Google Calendar': 3, Slack: 4, Zoom: 5 }
export const SEED_CONN = () => ({
  ...Object.fromEntries(['Salesforce', 'Gmail', 'Google Calendar', 'Slack'].map(n => [n, { id: sid('cxn', SEED_CXN[n]), createdAt: daysAgo(45), app: n, status: 'connected', accountEmail: 'ben@raya.ai', connectedAt: daysAgo(45), lastSyncAt: hoursAgo(2), writeBack: n === 'Salesforce', ownerId: CURRENT_USER_ID }])),
  Zoom: { id: sid('cxn', SEED_CXN.Zoom), createdAt: daysAgo(45), app: 'Zoom', status: 'expired', accountEmail: 'ben@raya.ai', connectedAt: daysAgo(45), writeBack: false, failedAt: daysAgo(2, 18), ownerId: CURRENT_USER_ID },
})

/* ---------- Outbound ---------- */
// Outbound flow: plan card captured from the Sales Engagement screenshot.
export const OUTBOUND_PLAN = {
  prompt: 'Find CTOs of AI startups in NYC and draft personalized outreach',
  title: 'NY AI Startup CTOs',
  desc: 'CTOs and co-founder CTOs of AI startups headquartered in New York. Targets companies with 10 to 500 employees that raised in the last 18 months.',
}

/* Simulated searches (Demo). A row is a search result: { whoId, ok, reason?, logo?, toAddress? }. Name, title, company and city come
   from the person record (model.js personById). ok false: the search rejected the person, with reason. toAddress: where the row's
   draft goes when the person record holds no Email (jobs.js prospectDraft).
   MATCHES is the CTO search (OUTBOUND_PLAN). PROSPECTS is the CEO search. They reuse 8 invented names at the same companies with
   other titles and cities, so they stay separate Lead records. The CEO search's Sam Whitaker (Lead samCeo, Co-Founder & CEO) drafts
   to the Helix Data Contact's address, as the older build did; the Lead keeps no Email (1 record per email). */
export const MATCHES = [
  { whoId: C.sam, ok: true },
  { whoId: L.aisha, ok: true },
  { whoId: L.leo, ok: true },
  { whoId: L.mira, ok: true },
  { whoId: L.victor, ok: false, reason: 'Not a CTO. Title is VP Engineering.' },
  { whoId: L.hannah, ok: false, reason: 'Company is not an AI startup.' },
  { whoId: L.ravi, ok: false, reason: 'Headquartered in Austin, not New York.' },
  { whoId: L.julia, ok: true },
]
// Prospect rows. Layout from the screenshot (avatar, LinkedIn, company link, title + location, Good Fit). The company tile is a neutral letter tile (styles.css .co-logo).
export const PROSPECTS = [
  { whoId: L.samCeo, ok: true, toAddress: CONTACTS.find(c => c.Id === C.sam).Email },
  { whoId: L.aishaCeo, ok: true },
  { whoId: L.leoCeo, ok: true },
  { whoId: L.miraCeo, ok: true },
  { whoId: L.juliaCeo, ok: true },
  { whoId: L.anil, ok: true },
  { whoId: L.victorCeo, ok: false, reason: 'Not a CEO' },
  { whoId: L.hannahCeo, ok: false, reason: 'Not an AI startup' },
  { whoId: L.raviCeo, ok: false, reason: 'Outside San Francisco' },
]
// The prospect list follows the prompt's target role (Demo: search is simulated). The first set whose match hits wins.
// No hit: PROSPECTS, and the prospect review says the list does not follow the prompt.
export const PROSPECT_SETS = [
  { match: /\bcto/i, rows: MATCHES },
  { match: /\b(ceo|founder)/i, rows: PROSPECTS },
  { match: /\b(cro|revenue)/i, rows: CONTACTS.filter(p => p.Title === 'Chief Revenue Officer').map(p => ({ whoId: p.Id, ok: true })) },
]

// Outbound run (Proposed), after the outbound SDR demo teardown. Leads, scores, replies and bookings are Demo seed.
// The prompt's 3 verbs are the 3 chapters. meetingMin is the length of every meeting the run books.
// color: the run agent's own mascot colour (styles.css --mascot-outbound, pink from the captured palette), never the blue of running.
export const OUTBOUND_RUN = { prompt: 'Find B2B software companies hiring RevOps, qualify them against my ICP, and book meetings with the best fits.', chapters: ['Finds leads', 'Qualifies', 'Books meetings'], agent: 'Outbound Prospector', job: 'Find, qualify and book', desc: 'Finds, qualifies and books meetings', seed: 'outbound', color: 'var(--mascot-outbound)', meetingMin: 30, match: /revops/i }
// The sequence the first approval starts (Proposed). Every step waits for review until autopilot is earned (AUTOPILOT_AFTER).
// Step 1 is the approved batch. The approval note counts these steps, so the '4-step' it names is this list's length.
// No step ids here: store.jsx gives each step an id when the sequence is created (model.js withStepIds).
export const OUTBOUND_STEPS = [
  { channel: 'Email', day: 1, mode: 'manual', subject: 'Your open RevOps role' },
  { channel: 'LinkedIn', day: 2, mode: 'manual', subject: 'Connection request with note' },
  { channel: 'Call', day: 4, mode: 'manual', subject: 'Dialer task with generated script' },
  { channel: 'Email', day: 7, mode: 'manual', subject: 'Re: Your open RevOps role' },
]

// Each run lead's hiring signal (was OUTBOUND_LEADS signal and posted). daysBeforeRun: the role was posted that many days before
// the run started (run.postedAt counts back from startedAt). No whatId, so they never show among an account's signals.
// createdAt: null, the seed gives a day count before the run, not a time (<TBD: source>).
const leadSignal = (n, whoId, text, daysBeforeRun) => ({ id: sid('sig', 100 + n), createdAt: null, type: 'Hiring', text, whoId, daysBeforeRun, sourceUrl: null })
export const LEAD_SIGNALS = [
  leadSignal(1, L.dana, 'Hiring a RevOps Manager', 3), leadSignal(2, L.marcus, 'Hiring a Head of RevOps', 7), leadSignal(3, L.elena, 'Hiring a RevOps Analyst', 5),
  leadSignal(4, L.tom, 'Hiring a RevOps Lead', 2), leadSignal(5, L.grace, 'Hiring a RevOps Manager', 14), leadSignal(6, L.owen, 'Hiring a RevOps Analyst', 4),
  leadSignal(7, L.rachel, 'Hiring a RevOps Director', 58), leadSignal(8, L.chris, 'Hiring a RevOps Analyst', 9), leadSignal(9, C.sam, 'Hiring a RevOps Manager', 2),
  leadSignal(10, L.noah, '6 open RevOps roles', 5),
]
/* The 10 leads the run finds, in seed order (was OUTBOUND_LEADS): { whoId, signalId, reason }. reason: the run's own 3 words.
   Low fits fail the ICP line, never on size above the floor: Saltmarsh is below ICP.minSize, Ironbridge's role is 58 days old,
   Brindle has no sales team. Sam Whitaker (Contact) and Noah Brennan (Lead at Vantage Freight) take industry, size and fit from
   their Account. model.js runLead builds the full view. */
export const RUN_LEADS = [
  [L.dana, 'First RevOps hire'], [L.marcus, 'Sales team doubling'], [L.elena, 'Forecasts in spreadsheets'], [L.tom, 'New sales leader'],
  [L.grace, 'Fit, longer cycle'], [L.owen, 'Too small, founder-led'], [L.rachel, 'Role likely filled'], [L.chris, 'No sales team'],
  [C.sam, 'Series B, scaling'], [L.noah, 'Logistics, scaling RevOps'],
].map(([whoId, reason]) => ({ whoId, signalId: LEAD_SIGNALS.find(s => s.whoId === whoId).id, reason }))
// The reply each lead sends after the step-1 email (Demo). {when} becomes the booked slot (outbound.js bookSlots), so the reply and
// the event always agree. workdays and at: the slot the lead asks for. A live product reads replies as incoming EmailMessage records.
export const SEED_REPLIES = [
  { whoId: L.dana, workdays: 3, at: '14:00', text: '{when} works. Send over an invite.' },
  { whoId: L.marcus, workdays: 1, at: '11:00', text: '{when} is good for me.' },
  { whoId: L.elena, workdays: 2, at: '15:30', text: 'Happy to talk. {when} suits me.' },
]

export const CLARIFY = [
  { q: 'Where should the forecast go?', options: ['#sales-leadership in Slack', 'Email to me', 'Both'] },
  { q: 'Which pipeline should it cover?', options: ['All opportunities', 'My team only', 'Enterprise segment'] },
  { q: 'What should it compare against?', options: ['Last week', 'Last month', 'Quarter target'] },
]

// Tools captured from the agent Tools screenshot of the reference product (name + category path), product name shown as Raya.
// need: the NEEDS key a tool reads or writes. An agent with that tool needs the app connected (Agents.jsx ToolsCard).
export const TOOL_CATALOG = [
  { id: 'query', name: 'Plan and Execute Raya Query', path: 'Data', icon: 'spark', captured: true },
  { id: 'catalog', name: 'Search Raya Catalog', path: 'Data', icon: 'search', captured: true },
  { id: 'insights', name: 'Get insights', path: 'Action in Raya / Home / Insights', icon: 'lightbulb', captured: true },
  { id: 'html', name: 'Generate HTML interactive report', path: 'AI Generation / Artifacts', icon: 'globe', captured: true },
  { id: 'seq', name: 'Add to a journey', path: 'Action in Raya / Journeys', icon: 'send' },
  { id: 'crm', name: 'Update CRM record', path: 'Action in Raya / CRM', icon: 'record', need: 'crm' },
  { id: 'slack', name: 'Send Slack message', path: 'Apps / Slack', icon: 'chat', need: 'chat' },
  { id: 'email', name: 'Send email', path: 'Apps / Gmail', icon: 'mail', need: 'email' },
  { id: 'web', name: 'Web search', path: 'Data', icon: 'globe' },
]
export const DEFAULT_TOOLS = ['query', 'catalog', 'insights', 'html']

// Prompt captured from the agent-creation screenshot, with its 3 suggested templates.
export const BUILD_PROMPT = 'Every Sunday, review my account list and identify accounts with no recent outreach activity and no open opportunity, rank the top 5 and create an outreach sequence'
export const BUILD_SUGGESTIONS = ['lookalike', 'netnew', 'prioritize']

// Outbound prompt modal: placeholder, toggle and 3 suggestion cards captured from the screenshot.
// Card text is truncated in the source; the endings after "..." are reconstructed.
export const OUTBOUND_PROMPT = 'Find me CEOs at AI startups and draft outreach'
export const OUTBOUND_SUGGESTIONS = [
  { title: 'ICP and Persona', prompt: 'Find me CIOs in the Global 2000, and then reach out to them to introduce our AI platform.' },
  { title: 'Skills-based Search', prompt: 'Find me engineers in the Bay Area who use MongoDB, and then reach out about our data migration tool.' },
  { title: 'New Accounts', prompt: 'Find me new accounts in B2B SaaS that have raised funding in the last 90 days.' },
]

// Agent tuning card: the 6 settings captured from the screenshot. The summary restates each agent's own prompt (jobs.js tuningSummary).
export const TUNING_SETTINGS = [
  { id: 'social', label: 'Social personalization', icon: 'linkedin', kind: 'bool', value: true },
  { id: 'cols', label: 'Account clever columns', icon: 'column', kind: 'num', value: 1 },
  { id: 'people', label: 'People columns', icon: 'people', kind: 'num', value: 0 },
  { id: 'docs', label: 'Documents', icon: 'file', kind: 'num', value: 0 },
  { id: 'reply', label: 'Reply handling', icon: 'reply', kind: 'bool', value: true },
  { id: 'meet', label: 'Meeting scheduling', icon: 'calendar', kind: 'bool', value: false },
]

// Performance chart, last 30 days. Values read off the screenshot. Dates: relative to now, the last point is today.
export const PERF = {
  dates: [28, 25, 22, 19, 16, 13, 10, 7, 4, 0].map(n => dayMonth(daysAgo(n))),
  series: [
    { name: 'Prospects found', values: [2, 3, 4, 3, 5, 4, 6, 6, 7, 8] },
    { name: 'Active journeys', values: [1, 2, 2, 3, 4, 3, 4, 5, 5, 6] },
    { name: 'Active journeys with a reply', values: [0, 0, 1, 1, 2, 1, 2, 2, 3, 4] },
  ],
}

// Autonomy bar (Proposed): autopilot is offered per agent after this many approvals with no edits.
// Proposed setting to tune with data. Not a benchmark. Source: <TBD: source>.
export const AUTOPILOT_AFTER = 5
// How an outbound agent sends, picked on the unlock card in Review. Every new agent starts on 'review'.
export const SEND_MODES = [
  { id: 'review', label: 'Keep reviewing everything', desc: 'Most control. You see every email first.' },
  { id: 'followups', label: 'Autopilot for follow-ups', desc: 'First emails wait for you. Follow-ups send on their own.' },
  { id: 'all', label: 'Autopilot for all steps', desc: 'Most volume. You review replies only.' },
]

/* ---------- Review items: CRM updates found in email and meetings (Demo) ---------- */
// Incoming emails behind 2 of the updates. Quotes are seed text. MessageDate is relative to now.
// Northstar Bio's procurement line (seed 6, 17 Oct 2026): the close date change sample moved from Acme to Northstar Bio, Pilot, so the
// website's running story (pilot call, follow-up, close date 3 Nov to 17 Nov approved by a manager) matches the app. Relative to now.
const NORTHSTAR_PROCUREMENT = `Procurement needs until ${dayMonth(daysAgo(-(CLOSE_IN[O.o3] + 14)))}.`
export const EMAIL_MESSAGES = [
  { Id: '02sRAYA00000001YDA', Subject: null, TextBody: 'Procurement needs 2 more weeks after the security review.', FromAddress: 'ron@acme.com', ToAddress: 'ben@raya.ai', Incoming: true, MessageDate: hoursAgo(16), RelatedToId: O.o1 },
  { Id: '02sRAYA00000002YDA', Subject: null, TextBody: `We are happy with the pilot. Please send pricing for the full rollout. ${NORTHSTAR_PROCUREMENT}`, FromAddress: 'maya@northstarbio.com', ToAddress: 'ben@raya.ai', Incoming: true, MessageDate: hoursAgo(14), RelatedToId: O.o3 },
]
// field: 'StageName' | 'CloseDate' | 'Role'. value: the proposed value. whatId: the Opportunity. whoId: the Contact whose role changes.
// evidenceId: the EmailMessage or Event behind it. A calendar gives titles, times and attendees only, so a meeting source carries a
// note built from those and the deal, never a spoken quote. Relative to now: the first update moves Northstar Bio's close date by
// 14 days (seed 6; it was Acme's until 17 Oct 2026). Both Northstar updates quote Maya's 1 email, 1 sentence each, different fields.
// store.jsx makeReviewItem turns each into a state.reviewItems row.
export const SEED_REVIEW_ITEMS = [
  { id: sid('rvw', 1), field: 'CloseDate', value: inDays(CLOSE_IN[O.o3] + 14), whatId: O.o3, evidenceId: EMAIL_MESSAGES[1].Id, quote: NORTHSTAR_PROCUREMENT },
  { id: sid('rvw', 2), field: 'Role', value: 'Economic Buyer', whatId: O.o5, whoId: C.ines, evidenceId: EV.m4, note: 'Ines Duarte attended as Head of RevOps. The deal’s next step is to confirm the new budget owner.' },
  { id: sid('rvw', 3), field: 'StageName', value: 'Proposal', whatId: O.o3, evidenceId: EMAIL_MESSAGES[1].Id, quote: 'We are happy with the pilot. Please send pricing for the full rollout.' },
]

// The line every first draft pitches with. The user can change it from a Draft card.
export const PITCH = 'Raya gives each rep AI teammates that prep accounts, draft outreach and keep the CRM current.'

// Optional role, asked after the first win. jobs orders the Home JobGrid; picks orders the agent templates.
// The outbound run is last in every order: the 5th Home card spans the grid (styles.css .job-grid).
export const ROLES = [
  { id: 'ae', label: 'Account executive', jobs: ['brief_email', 'pipeline_risk', 'signals', 'lookalike', 'outbound'], picks: ['followup', 'movement', 'risk'] },
  { id: 'sdr', label: 'SDR or BDR', jobs: ['brief_email', 'lookalike', 'signals', 'pipeline_risk', 'outbound'], picks: ['outbound', 'netnew', 'lookalike'] },
  { id: 'leader', label: 'Sales leader', jobs: ['pipeline_risk', 'brief_email', 'signals', 'lookalike', 'outbound'], picks: ['forecast', 'risk', 'churn'] },
  { id: 'revops', label: 'RevOps', jobs: ['pipeline_risk', 'signals', 'brief_email', 'lookalike', 'outbound'], picks: ['risk', 'forecast', 'themes'] },
  { id: 'founder', label: 'Founder', jobs: ['brief_email', 'lookalike', 'signals', 'pipeline_risk', 'outbound'], picks: ['outbound', 'prioritize', 'forecast'] },
]
export const DEFAULT_JOBS = ['brief_email', 'lookalike', 'signals', 'pipeline_risk', 'outbound']

// First-run jobs (Proposed). Each runs on public seed data with 0 connections, except pipeline_risk, which needs a CRM.
// suggest: Account ids offered as chips when the job asks 'Which company?'.
export const JOBS = [
  { id: 'brief_email', icon: 'mail', title: 'Research a company and draft a first email', outcome: 'A brief, the best contact and a draft you can send.', chip: 'Public data', input: 'company', inputLabel: 'Company you want to sell to', suggest: [A.helix, A.acme, A.brightline], recommended: true },
  { id: 'lookalike', icon: 'search', title: 'Find companies like your best customer', outcome: 'A ranked list of similar accounts, with the reason for each.', chip: 'Public data', input: 'company', inputLabel: 'Your best customer', suggest: [A.acme, A.limon, A.northstar] },
  { id: 'signals', icon: 'signal', title: 'Show buying signals on target accounts', outcome: 'Funding, hiring and leadership changes, with a next step each.', chip: 'Public data' },
  { id: 'pipeline_risk', icon: 'flag', title: 'Find deals likely to slip', outcome: 'Deals at risk, with the evidence behind each flag.', chip: 'Needs your CRM', needs: ['crm'] },
  // The outbound run (OUTBOUND_RUN). Finding and scoring run with 0 connections; sending needs email and calendar. Last in every role order.
  { id: 'outbound', icon: 'send', title: 'Find leads, qualify them and book meetings', outcome: 'Leads that fit your ICP and the meetings they book. You approve once before anything sends.', chip: 'Needs email and calendar to send' },
]

/* ---------- Demo seed for the agent outputs (jobs.js OUT) in domains the seed above does not cover. Fictional people and companies.
   Company names reuse the accounts, leads and past deals above where they fit, so fit, deals and owners come from the same rows. ---------- */

/* Customers (was CUSTOMERS): Accounts with Type 'Customer' (<TBD: verify> picklist value). Brightline Health renews with its open deal;
   the other 3 are the won past deals. Per customer: 1 Contract (StartDate: the day the deal was won; EndDate: the renewal date),
   open escalated Cases (1 per escalation), 1 champion (AccountContactRelation, raya.role 'Champion', not a Salesforce Roles value),
   and Account.raya usage (active seats last month and this month), onboarding (ONBOARDING_PLAN milestones done) and teamsNotOnRaya.
   model.js customerOf builds 1 view per customer. */
export const CUSTOMERS = [A.brightline, A.ridgeview, A.corvid, A.sable]
// ContractTerm (months) was never given, and the seed's renewal and won days give no whole number of months: null (<TBD: source>).
// EndDate is read-only in Salesforce (StartDate + ContractTerm); here it is seeded as the renewal date. Status value: <TBD: verify>.
const contract = (Id, AccountId, wonDays, renewIn) => ({ Id, AccountId, StartDate: ymd(daysAgo(wonDays)), ContractTerm: null, EndDate: inDays(renewIn), Status: 'Activated' })
export const CONTRACTS = [
  contract('800RAYA00000001YDA', A.brightline, 400, CLOSE_IN[O.o5]),
  contract('800RAYA00000002YDA', A.ridgeview, 220, 140),
  contract('800RAYA00000003YDA', A.corvid, 300, 64),
  contract('800RAYA00000004YDA', A.sable, 40, 320),
]
// Open escalations. Subjects were never given. Status 'Escalated' is a default picklist value (<TBD: verify>).
const escalation = (Id, AccountId) => ({ Id, AccountId, ContactId: null, Subject: null, Status: 'Escalated', Priority: null, IsClosed: false, IsEscalated: true })
export const CASES = [escalation('500RAYA00000001YDA', A.brightline), escalation('500RAYA00000002YDA', A.corvid), escalation('500RAYA00000003YDA', A.corvid)]
// Champions. raya.changedRole: changed role at the company. IsActive false: left the company.
export const ACCOUNT_CONTACT_RELATIONS = [
  { Id: '~ARRAYA000000014DA', AccountId: A.brightline, ContactId: C.ines, Roles: null, IsActive: true, raya: { role: 'Champion', changedRole: true } },
  { Id: '~ARRAYA000000024DA', AccountId: A.ridgeview, ContactId: C.paula, Roles: null, IsActive: true, raya: { role: 'Champion' } },
  { Id: '~ARRAYA000000034DA', AccountId: A.corvid, ContactId: C.elliot, Roles: null, IsActive: false, raya: { role: 'Champion' } },
  { Id: '~ARRAYA000000044DA', AccountId: A.sable, ContactId: C.nora, Roles: null, IsActive: true, raya: { role: 'Champion' } },
]
// Onboarding plan (Proposed): [milestone, plan day]. The last day is the plan length.
export const ONBOARDING_PLAN = [['Kickoff call', 7], ['CRM connected', 14], ['First teammate live', 30], ['Team trained', 60], ['First value review', 90]]

// Recorded calls (was CALL_NOTES): completed Tasks, TaskSubtype 'Call'. The Northstar, Acme and Brightline calls are the calls on
// those deals and the QBR (MEETINGS). raya.theme: what the customer talked about. raya.share: a moment worth posting.
// raya.consent: the speaker agreed to be quoted.
const call = (Id, Subject, WhoId, WhatId, raya) => ({ Id, Subject, TaskSubtype: 'Call', Status: 'Completed', IsClosed: true, WhoId, WhatId, OwnerId: CURRENT_USER_ID, raya })
export const CALL_NOTES = [
  call(TK.c1, 'Northstar Bio, Discovery recap', C.maya, A.northstar, { theme: 'Forecast accuracy', quote: 'Our forecast lives in spreadsheets and nobody trusts it.', competitor: 'Quotaline', objection: 'Quotaline already gives us a forecast roll-up.', share: true, consent: true }),
  call(TK.c2, 'Acme Corp, Pricing call', C.ron, A.acme, { theme: 'Security and SSO', quote: 'Procurement will not move until security signs off.', objection: 'We need SSO before any rollout.' }),
  call(TK.c3, 'Brightline Health, QBR', C.ines, A.brightline, { theme: 'Rep ramp', quote: 'Our new reps take a full quarter to ramp.', share: true, consent: false }),
  call(TK.c4, 'Corvid Health, Check-in', C.elliot, A.corvid, { theme: 'Forecast accuracy', quote: 'We still export to spreadsheets for the Monday forecast.', competitor: 'Quotaline', objection: 'Quotaline costs less per seat.' }),
  call(TK.c5, 'Pellam Logistics, Proposal review', C.marta, A.pellam, { theme: 'CRM data quality', quote: 'Our CRM contacts go stale the week after we import them.', competitor: 'Pipewise', objection: 'Pipewise bundles call recording.' }),
  call(TK.c6, 'Sable Robotics, Kickoff', C.nora, A.sable, { theme: 'Rep ramp', quote: 'We want new reps sending real emails in week 1.', share: true, consent: true }),
]
// Fundraising tracker (Raya demo seed). viaWhoId: a seed contact who can make a warm intro.
export const INVESTORS = [
  { id: sid('inv', 1), firm: 'Northgate Ventures', who: 'Clara Holt', stage: 'Partner meeting' },
  { id: sid('inv', 2), firm: 'Pinecrest Partners', who: 'Theo Lam', stage: 'First meeting held', next: 'Send the data room' },
  { id: sid('inv', 3), firm: 'Harbor Lane Capital', who: 'Imani Brooks', stage: 'Intro to ask for', viaWhoId: C.sam },
  { id: sid('inv', 4), firm: 'Foundry Row', who: 'Mateo Silva', stage: 'Intro to ask for', viaWhoId: C.ron },
  { id: sid('inv', 5), firm: 'Westbrook Fund', who: 'Hana Ito', stage: 'Passed', next: 'Too early for their fund' },
]
// Design partners (Raya demo seed).
export const DESIGN_PARTNERS = [
  { id: sid('dpt', 1), co: 'Lanternfish', who: 'Rhea Kapoor', title: 'Head of Sales', status: 'Active' },
  { id: sid('dpt', 2), co: 'Mosswood Labs', who: 'Felix Grant', title: 'CRO', status: 'Active' },
  { id: sid('dpt', 3), co: 'Kitestring', who: 'Noor Saleh', title: 'VP Revenue', status: 'Active' },
  { id: sid('dpt', 4), co: 'Oakvale Systems', who: 'Ian Brody', title: 'COO', status: 'Pilot agreed' },
  { id: sid('dpt', 5), co: 'Brightwave Ops', who: 'Selma Berg', title: 'Head of RevOps', status: 'New fit', why: 'Hiring RevOps now' },
  { id: sid('dpt', 6), co: 'Juniper Freight', who: 'Cal Ortega', title: 'VP Sales', status: 'New fit', why: 'New sales leader' },
]
/* LinkedIn, X and Reddit (Signals). posts: other people's posts the scouts watch, need: a real problem. comments: on your last
   LinkedIn post. visitors: visible Page visitors and new followers (action 'visited' | 'followed'). whoId when the person is a
   record; author { name, title, company } or { handle, where } when they are not. keyword and resource: the lead magnet post
   (the playbook in the New CRO welcome sequence). createdAt: null, the seed gives no times (<TBD: source>). */
const post = (n, channel, who, text, need) => ({ id: sid('sig', 200 + n), createdAt: null, type: 'Social post', channel, text, need, ...who })
export const SOCIAL = {
  posts: [
    post(1, 'LinkedIn', { whoId: L.dana }, 'Hiring our first RevOps manager. What should they own in month 1?', true),
    post(2, 'LinkedIn', { author: { name: 'Paul Becker', title: 'Sales Manager', company: 'Kestrel Data' } }, 'Our CRM notes are always a week behind the deals.', true),
    post(3, 'LinkedIn', { author: { name: 'Sofia Marin', title: 'Recruiter', company: 'Copperline' } }, 'We are hiring AEs in Denver. DM me.', false),
    post(4, 'X', { whoId: L.elena }, 'Forecast call in 1 hour and our numbers still live in a spreadsheet.', true),
    post(5, 'X', { author: { name: 'Jo Adeyemi', title: 'RevOps consultant', company: null } }, 'Most pipeline reviews are status theatre.', false),
    post(6, 'Reddit', { author: { handle: 'u/quota_ghost', where: 'r/sales' } }, 'How do you keep the CRM updated without losing every Friday to it?', true),
    post(7, 'Reddit', { author: { handle: 'u/ops_pilot', where: 'r/salesops' } }, 'Any tool that flags deals going quiet before the forecast call?', true),
  ],
  comments: [
    { id: sid('sig', 211), createdAt: null, type: 'Comment', channel: 'LinkedIn', whoId: L.tom, text: 'PLAYBOOK' },
    { id: sid('sig', 212), createdAt: null, type: 'Comment', channel: 'LinkedIn', whoId: L.owen, text: 'PLAYBOOK' },
    { id: sid('sig', 213), createdAt: null, type: 'Comment', channel: 'LinkedIn', whoId: L.gavin, text: 'PLAYBOOK' },
    { id: sid('sig', 214), createdAt: null, type: 'Comment', channel: 'LinkedIn', whoId: C.priya, text: 'This matches what we see in procurement.' },
    { id: sid('sig', 215), createdAt: null, type: 'Comment', channel: 'LinkedIn', whoId: L.rachel, text: 'We moved our forecast out of spreadsheets last quarter.' },
  ],
  visitors: [
    { id: sid('sig', 221), createdAt: null, type: 'Page visit', channel: 'LinkedIn', whoId: L.marcus, action: 'followed' },
    { id: sid('sig', 222), createdAt: null, type: 'Page visit', channel: 'LinkedIn', whoId: L.grace, action: 'visited' },
    { id: sid('sig', 223), createdAt: null, type: 'Page visit', channel: 'LinkedIn', whoId: C.maya, action: 'visited' },
    { id: sid('sig', 224), createdAt: null, type: 'Page visit', channel: 'LinkedIn', whoId: L.chris, action: 'visited' },
  ],
  keyword: 'PLAYBOOK', resource: 'First 90 days playbook',
}

/* ---------- Old seed ids to new ids (store.jsx migrate, model.js remapRoute) ---------- */
// Namespaced by what the old id named, so 'c1' (a call) and 'c0' (a column) never meet. Names map to ids for owners and attendees.
export const SEED_IDS = {
  account: { acme: A.acme, limon: A.limon, northstar: A.northstar, harbor: A.harbor, valeo: A.valeo, kinetic: A.kinetic, orbit: A.orbit, helix: A.helix, brightline: A.brightline, vantage: A.vantage, quarry: A.quarry },
  person: { p1: C.ron, p2: C.priya, p3: C.dan, p4: C.lena, p5: C.maya, p6: C.sam, p7: C.ines, p8: C.kai,
    l1: L.dana, l2: L.marcus, l3: L.elena, l4: L.tom, l5: L.grace, l6: L.owen, l7: L.rachel, l8: L.chris, l9: C.sam, l10: L.noah },
  opp: { o1: O.o1, o2: O.o2, o3: O.o3, o4: O.o4, o5: O.o5, o6: O.o6, o7: O.o7 },
  event: { m1: EV.m1, m2: EV.m2, m3: EV.m3, m4: EV.m4, 'bk-ny-1': EV.bkNy1, 'bk-ny-2': EV.bkNy2, 'ce-pipe': EV.cePipe, 'ce-11': EV.ce11, 'ce-lunch': EV.ceLunch, 'ce-fc': EV.ceFc, 'ce-board': EV.ceBoard, 'ce-hire': EV.ceHire },
  agent: { 'a-ny': AGENT_IDS.ny, 'a-inbound': AGENT_IDS.inbound, 'a-org': AGENT_IDS.org, 'a-rsvp': AGENT_IDS.rsvp, 'a-deal': AGENT_IDS.deal, 'a-upsell': AGENT_IDS.upsell, 'a-forecast': AGENT_IDS.forecast },
  sequence: { s1: SEQUENCE_IDS.s1, s2: SEQUENCE_IDS.s2, s3: SEQUENCE_IDS.s3 },
  reviewItem: { u1: SEED_REVIEW_ITEMS[0].id, u2: SEED_REVIEW_ITEMS[1].id, u3: SEED_REVIEW_ITEMS[2].id },
  draft: { 'd-seed-1': sid('drf', 1), 'd-seed-2': sid('drf', 2), 'd-seed-3': sid('drf', 3) },
  user: { Ben: USER_IDS.ben, me: USER_IDS.ben, 'Alex Morgan': USER_IDS.alex, 'Taylor Reed': USER_IDS.taylor, shared: USER_IDS.taylor, 'Jordan Blake': USER_IDS.jordan, 'Casey Nolan': USER_IDS.casey, 'Riley Parker': USER_IDS.riley },
}
// The 3 seeded NY AI Startup CTOs drafts: fixed ids, to these people (CTO search Leads).
export const SEED_DRAFTS = [
  { id: SEED_IDS.draft['d-seed-1'], whoId: L.aisha }, { id: SEED_IDS.draft['d-seed-2'], whoId: L.leo }, { id: SEED_IDS.draft['d-seed-3'], whoId: L.mira },
]
// Seeded agent runs (Deal Update and Upsell report on Home): fixed run ids.
export const SEED_RUN_IDS = { deal: sid('run', 1), upsell: sid('run', 2) }

/* ---------- Inbox, calendar and documents (Proposed, after the earlier live app, 14 Oct 2026) ---------- */
// The threads inbox triage reads (Demo seed). Each points at mail that already exists in the seed: an incoming EmailMessage
// (messageId) or an email Task logged on a seed deal (taskId). Text, sender and date are read from that record, never copied here.
// bucket: 'needs' (a human decides), 'draft' (Raya drafts a reply that waits for your yes), 'fyi' (nothing to do).
// why: 1 line on why it sits in that bucket. reply: the drafted reply's body lines (Demo copy, no numbers or promises Raya cannot back).
// subject: the thread's subject line (Demo: the seed mail has none). Missing: the account name.
export const INBOX_THREADS = [
  { id: sid('thr', 1), messageId: EMAIL_MESSAGES[0].Id, whoId: C.ron, whatId: O.o1, subject: 'Procurement timing', bucket: 'needs', why: 'Moves the Acme close date. Your call.' },
  { id: sid('thr', 2), taskId: TK.o1Email, whoId: C.priya, whatId: O.o1, subject: 'Security pack', bucket: 'draft', why: 'Asks for the security pack.',
    reply: ['Thanks for the note. I will send the security pack today.', 'Happy to walk your team through the SSO section on a call.'] },
  { id: sid('thr', 3), messageId: EMAIL_MESSAGES[1].Id, whoId: C.maya, whatId: O.o3, subject: 'Pilot pricing', bucket: 'draft', why: 'Asks for rollout pricing.',
    reply: ['Glad the pilot went well.', 'I will send pricing for the full rollout once it is approved on our side.'] },
  { id: sid('thr', 4), taskId: TK.o2Email, whoId: C.lena, whatId: O.o2, bucket: 'fyi', why: 'Your emails, no reply yet.' },
  { id: sid('thr', 5), taskId: TK.o4Email, whoId: C.sam, whatId: O.o4, bucket: 'fyi', why: 'Your intro went out. Nothing to do.' },
]
// Documents Raya can answer from once Docs is connected (Demo). Written for this prototype: not a real security pack or plan.
// Doc: { id (doc_), name, kind ('pdf' | 'doc' | 'sheet'), app (where it lives), whatId, pages: [{ n, title, keys[], text }] }.
// keys: the words a question must share with the page for Raya to answer from it (src/docs.js).
export const DOCS = [
  { id: sid('doc', 1), name: 'Acme security pack.pdf', kind: 'pdf', app: 'Google Drive', whatId: A.acme, pages: [
    { n: 1, title: 'Overview', keys: ['overview', 'summary'], text: 'This pack answers the security questions Acme procurement asked for.' },
    { n: 2, title: 'Data handling', keys: ['data', 'storage', 'encryption', 'encrypted', 'retention', 'delete'], text: 'Customer data is encrypted in transit and at rest. You can ask Raya to delete your data at any time.' },
    { n: 3, title: 'Single sign-on', keys: ['sso', 'single', 'sign-on', 'saml', 'okta', 'login', 'identity'], text: 'Single sign-on with SAML is on the roadmap. It is not available yet. Today, people sign in with Google, Slack or Telegram, and admins can remove a user at any time.' },
    // 19 Oct 2026: SSO moved to the roadmap (beta scope, Mothi). This page used to say Raya supports SAML SSO.
    { n: 4, title: 'Access reviews', keys: ['access', 'review', 'roles', 'permissions', 'admin'], text: 'Admins see who has access and can remove a user at any time.' },
  ] },
  { id: sid('doc', 2), name: 'Northstar pilot plan', kind: 'doc', app: 'Google Docs', whatId: A.northstar, pages: [
    { n: 1, title: 'Success criteria', keys: ['success', 'criteria', 'pilot', 'goal', 'goals'], text: 'The pilot succeeds when the Northstar team agrees the success criteria are met at the end of the pilot.' },
  ] },
]

/* ---------- Plans and credits (Proposed) ----------
   Prices set by founder 23 Oct 2026, matched to Lightfield (lightfield.app/pricing, read 21 Oct 2026): Starter $89 per user a month,
   up to 3 users; Pro $999 and Growth $1,999 per workspace a month, billed annually; Enterprise custom. Extra users $200 a month.
   Credit allowances, START_CREDITS, LOW_CREDITS and top-up packs are still Demo placeholders. No payment is ever taken. */
export const PRICE_TBD = '<TBD: pricing>'
export const PROMISE = 'Teammates do the busywork on your deals, accounts and CRM. You approve what goes out.'
export const TRUST = 'Nothing sends or writes without your approval.'
// Under every chat composer (Proposed, 18 Oct 2026, after Rox's 'can make mistakes' footer, UMiPGZ15ALg @ 0:36).
export const FALLIBLE = 'Raya can make mistakes. Check the sources before you approve.'
// Demo: credits 1 teammate run spends. Applies to job runs, chat job runs and outbound runs.
export const RUN_COST = 1
// Demo: under this many credits Home shows 'Low on credits'.
export const LOW_CREDITS = 20
// Demo: the balance a new account starts with.
export const START_CREDITS = 100
// allowance: credits (runs) added each month, Demo placeholders. price: { amount, period, currency, per: 'user' | 'workspace', billed }.
// users: users a workspace price includes (extra users at EXTRA_USER); maxUsers caps a per-user plan. No price: Enterprise, talk to us.
export const PLANS = [
  { id: 'starter', name: 'Starter', who: 'For a small team trying Raya. 14-day free trial.', allowance: START_CREDITS * 3, maxUsers: 3, cta: 'Current plan',
    price: { amount: 267, period: 'month', currency: 'USD', per: 'workspace', billed: 'monthly' },
    benefits: ['Up to 3 users', '50,000 records', 'Updates from email and meetings', 'Gmail and Calendar sync', 'Raya on Slack or Telegram'] },
  { id: 'pro', name: 'Pro', who: 'For a revenue team that follows up every day.', allowance: 10000, users: 5, popular: true, cta: 'Upgrade to Pro',
    price: { amount: 999, period: 'month', currency: 'USD', per: 'workspace', billed: 'annually' },
    benefits: ['5 users, unlimited viewers', '250,000 records', 'A dedicated account manager'] },
  { id: 'team', name: 'Growth', who: 'For a growing team with more reps and channels.', allowance: 15000, users: 10, cta: 'Upgrade to Growth',
    price: { amount: 1999, period: 'month', currency: 'USD', per: 'workspace', billed: 'annually' },
    benefits: ['Everything in Pro', '10 users, unlimited viewers', '750,000 records'] },
  { id: 'enterprise', name: 'Enterprise', who: 'For larger teams with security and admin needs.', allowance: 15000, cta: 'Talk to us',
    benefits: ['Everything in Growth', 'Custom users and records'] },
]
// An extra user on Pro or Growth, a month, billed annually (Lightfield's add-on seat).
export const EXTRA_USER = { amount: 200, period: 'month', currency: 'USD' }
// Usage pricing (founder, 18 Oct 2026: "charge per teammate run basis, per completed task basis"). perRun: the rate for runs beyond a
// plan's allowance. perCompletedTask (an approved CRM write or a sent email): not set yet, so null; no surface
// mentions a task fee while it is null. The app bills extra runs only as credits the user adds (top-ups, auto top-up off by default).
export const USAGE = { perRun: 0.01, perCompletedTask: null, currency: 'USD' }
export const planById = id => PLANS.find(p => p.id === id) || PLANS[0]
// '$89/user/month' for a per-user plan, '$999/month' for a workspace plan, 'Custom pricing' for Enterprise.
export const priceText = p => p?.price ? `${p.price.currency === 'USD' ? '$' : p.price.currency + ' '}${p.price.amount.toLocaleString('en-US')}/${p.price.per === 'user' ? 'user/' : ''}${p.price.period}` : 'Custom pricing'
// 'Per workspace, billed annually' under a workspace price.
export const priceNote = p => p?.price?.per === 'workspace' ? `Per workspace, billed ${p.price.billed}` : p?.price ? `Billed ${p.price.billed}` : 'Talk to us'
// Credits an upgrade adds: the allowance per user on a per-user plan, or once for a workspace plan.
export const planCredits = (p, seats = 1) => p.allowance * (p.price?.per === 'user' ? seats || 1 : 1)
// Top-up packs on Billing. Prices approved by the founder, 18 Oct 2026, at the per-run rate: credits x USAGE.perRun, derived here
// so they cannot drift from the rate (100 = $1, 500 = $5, 2,000 = $20).
export const CREDIT_PACKS = [100, 500, 2000]
const packPrice = credits => Math.round(credits * RUN_COST * USAGE.perRun * 100) / 100
export const packPriceText = credits => { const n = packPrice(credits); return '$' + (Number.isInteger(n) ? n : n.toFixed(2)) }
// Demo: auto top-up choices.
export const TOPUP_THRESHOLDS = [10, 20, 50]
// Where an upgrade link can come from (?from=), and the page 'Back to' returns to.
export const FROM_PLACES = {
  rail_card: { label: 'where you were' }, rail_credits: { label: 'where you were' }, rail_icon: { label: 'where you were' },
  user_menu: { label: 'where you were' }, preferences: { label: 'Settings', to: '/settings' }, low_credits: { label: 'Home', to: '/home' },
  out_of_credits: { label: 'your teammate' }, plans: { label: 'Plans', to: '/settings/plans' }, billing: { label: 'Billing', to: '/settings/billing' },
  usage: { label: 'Usage', to: '/settings/usage' },
}
// Support topics (Settings > Support).
export const SUPPORT_TOPICS = ['Billing', 'Connectors', 'Teammates', 'Something broke', 'Other']
