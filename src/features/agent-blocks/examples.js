/* What agents emit. Each entry is plain data: the same renderer draws every one. These are the permutations found across Raya's
   agent replies (outbound approvals, record changes, questions, plans, held sends, lists), so a new agent only writes data. */
export const AGENT_BLOCK_EXAMPLES = [
  { id: 'email-approval', label: 'Email approval', items: [
    { type: 'carousel', title: 'Drafts waiting for you', hint: 'Approve each, or all at once.',
      items: [
        { name: 'Aisha Rahman', company: 'Northstar Bio', subject: 'Your AI needs clean pipeline data', conf: 'high',
          body: 'Hi Aisha,\nClean pipeline data so your AI acts on the right leads. Worth a 30 minute call next week?\nBen',
          why: ['Aisha posted about pipeline hygiene on 2 Dec.', 'Her team uses Salesforce, which Raya syncs.'] },
        { name: 'Leo Park', company: 'Limon Industries', subject: 'Forecasts your board will trust', conf: 'medium',
          body: 'Hi Leo,\nYour Q4 board deck leans on the forecast. Raya keeps it current from email and calls. Open to a look?\nBen',
          why: ['Limon is hiring a RevOps lead.', 'No direct signal on forecasting pain.'] },
        { name: 'Lina Ortiz', company: 'Brightline Health', subject: 'Renewals without the spreadsheet', conf: 'low',
          body: 'Hi Lina,\nRenewal season is close. Raya drafts each renewal from the account history. Worth 20 minutes?\nBen',
          why: ['Brightline renews in January.', 'Lina is new in role; her priorities are unclear.'] },
      ].map((d, i) => ({ type: 'card', id: 'd' + i, tone: 'ai', icon: 'mail', title: d.name, sub: d.company,
        menu: [{ label: 'Send a test to me', icon: 'send', name: 'test', context: { draft: i } }, { label: 'Remove', icon: 'trash', name: 'remove', context: { draft: i } }],
        blocks: [
          { type: 'message', from: 'ben@raya.ai', via: 'Gmail', subject: d.subject, body: d.body },
          { type: 'why', confidence: d.conf, points: d.why },
        ],
        footer: { actions: [
          { label: 'Skip', icon: 'x', kind: 'skip', name: 'skip', context: { draft: i } },
          { label: 'Edit', icon: 'edit', kind: 'neutral', name: 'edit', context: { draft: i } },
          { label: 'Approve', icon: 'check', kind: 'primary', name: 'approve', context: { draft: i } },
        ] } })),
      actions: [{ label: 'Approve all 3', icon: 'check', kind: 'tonal', name: 'approveAll' }] },
  ] },
  { id: 'variants', label: 'Pick a variant', items: [
    { type: 'text', text: 'I wrote 3 openers for Aisha. Pick the one that sounds like you.' },
    { type: 'carousel', title: 'Openers', hint: 'Swipe to compare.', numbered: true, items: [
      ['Direct', 'Your AI needs clean pipeline data', 'Clean pipeline data so your AI acts on the right leads.'],
      ['Curious', 'A question about your 2 Dec post', 'You wrote about pipeline hygiene. How are you fixing it today?'],
      ['Proof first', 'How Limon cut forecast misses by 30%', 'Limon fixed forecast drift by keeping CRM data current from email.'],
    ].map(([kind, subject, body], i) => ({ type: 'card', id: 'v' + i, tone: i === 0 ? 'ai' : 'neutral', title: kind, recommended: i === 0,
      blocks: [{ type: 'message', subject, body, copy: false }],
      footer: { actions: [{ label: 'Use this', icon: 'check', kind: i === 0 ? 'primary' : 'tonal', name: 'pick', context: { variant: kind } }] } })) },
  ] },
  { id: 'held', label: 'Held send', items: [
    { type: 'card', tone: 'warning', icon: 'warn', title: 'Send 3 emails', status: { label: 'Held', tone: 'warning' },
      blocks: [
        { type: 'banner', tone: 'warning', title: 'Nothing will send yet.', text: 'All 3 leads have no verified email. Add one, or skip them.' },
        { type: 'rows', items: [
          { icon: 'person', title: 'Aisha Rahman', meta: 'Northstar Bio', tag: { label: 'No email', tone: 'warning' }, action: { label: 'Find email', kind: 'neutral', icon: 'search', name: 'find', context: { id: 'a' } } },
          { icon: 'person', title: 'Leo Park', meta: 'Limon Industries', tag: { label: 'No email', tone: 'warning' }, action: { label: 'Find email', kind: 'neutral', icon: 'search', name: 'find', context: { id: 'b' } } },
        ] },
      ],
      footer: { actions: [{ label: 'Skip all', icon: 'x', kind: 'skip', name: 'skip' }, { label: 'Connect Apollo', icon: 'connector', kind: 'tonal', name: 'connect' }] } },
  ] },
  { id: 'record-change', label: 'Record change', items: [
    { type: 'card', tone: 'info', icon: 'record', title: 'Northstar Bio, Pilot', sub: 'From an email from Maya Reeves, yesterday',
      status: { label: '2 changes', tone: 'info' },
      blocks: [
        { type: 'change', items: [{ label: 'Close date', from: '24 Dec 2026', to: '7 Jan 2027' }, { label: 'Stage', from: 'Proposal', to: 'Negotiation' }] },
        { type: 'why', confidence: 'medium', points: ['Maya wrote: "Procurement needs until 7 January to sign."'] },
      ],
      footer: { meta: 'Changes apply to the record and its timeline', actions: [
        { label: 'Reject', icon: 'x', kind: 'danger', name: 'reject' }, { label: 'Approve 2', icon: 'check', kind: 'primary', name: 'approve' },
      ] } },
  ] },
  { id: 'question', label: 'Question', items: [
    { type: 'text', text: 'Hey Ben. Good to meet you.' },
    { type: 'choice', question: 'Want to call me something else?', options: [
      { value: 'leo', label: 'Leo' }, { value: 'lina', label: 'Lina' }, { value: 'keep', label: 'Keep Outbound Prospector', sub: 'You can rename me later' },
    ], value: 'keep', submit: { label: 'Continue' }, action: { name: 'rename' } },
  ] },
  { id: 'multi', label: 'Pick many', items: [
    { type: 'card', tone: 'neutral', icon: 'filter', title: 'Who should I look for?', blocks: [
      { type: 'choice', multi: true, options: [
        { value: 'cto', label: 'CTOs', icon: 'person' }, { value: 'vpe', label: 'VPs of Engineering', icon: 'person' },
        { value: 'founder', label: 'Founders', icon: 'person', sub: 'Companies under 50 people' },
      ], value: ['cto'], submit: { label: 'Use these' }, action: { name: 'roles' } },
    ] },
  ] },
  { id: 'plan', label: 'Plan', items: [
    { type: 'card', tone: 'ai', icon: 'flow', title: 'Find, qualify and book', sub: 'NY AI startup CTOs', status: { label: 'Running', tone: 'ai', running: true }, blocks: [
      { type: 'steps', items: [{ text: 'Found 40 companies', state: 'done' }, { text: 'Checked fit for 40', state: 'done' },
        { text: 'Writing 12 emails', state: 'run' }, { text: 'Wait for your approval', state: 'wait' }] },
      { type: 'fields', items: [{ label: 'Cadence', value: '3 emails over 9 days' }, { label: 'Cap', value: '50 a day', mono: true }] },
    ], footer: { actions: [{ label: 'Stop', icon: 'stop', kind: 'danger', name: 'stop' }, { label: 'Open the run', icon: 'right', kind: 'neutral', name: 'open' }] } },
  ] },
  { id: 'rfp', label: 'Progress', items: [
    { type: 'card', tone: 'info', icon: 'file', title: 'Northstar security questionnaire', sub: 'Demo Engineer, 48 questions',
      status: { label: 'Answering', tone: 'info', running: true },
      blocks: [
        { type: 'progress', items: [
          { label: 'Answered', value: 31, of: 48, tone: 'info', note: '22 high, 7 medium, 2 low confidence' },
          { label: 'You approved', value: 12, of: 31 },
        ] },
        { type: 'sources', label: 'Answers come from', items: [{ icon: 'file', label: 'SOC 2 report 2026', meta: 'p. 14' }, { icon: 'file', label: 'Security whitepaper', meta: 'p. 3' }, { icon: 'knowledge', label: 'Past RFP, Limon' }] },
      ],
      footer: { actions: [{ label: 'Pause', icon: 'pause', kind: 'danger', name: 'pause' }, { label: 'Review 31 answers', icon: 'right', kind: 'primary', name: 'review' }] } },
  ] },
  { id: 'forecast', label: 'Forecast range', items: [
    { type: 'card', tone: 'neutral', icon: 'metrics', title: 'Q1 forecast', sub: 'As of Mon 7 Dec, 14 commit deals tested',
      blocks: [
        { type: 'range', label: 'Closing this quarter', min: 0, max: 1200, low: { value: 420, label: '$420k' }, likely: { value: 610, label: '$610k' },
          high: { value: 780, label: '$780k' }, target: { value: 900, label: '$900k' }, delta: { label: 'Down $40k from last week', tone: 'warning' } },
        { type: 'rows', items: [
          { icon: 'deal', title: 'Northstar Bio, Pilot', meta: 'Slipped to Feb. "Procurement needs until 7 January."', tag: { label: 'Slipped', tone: 'warning' } },
          { icon: 'deal', title: 'Limon Industries', meta: 'Moved up. Signed order form attached.', tag: { label: 'Moved up', tone: 'success' } },
        ] },
        { type: 'why', title: 'How I tested commits', points: ['A commit needs a meeting or a reply in the last 14 days.', '3 commits had neither and count at half.'] },
      ],
      footer: { meta: 'Charts open in Apps', actions: [{ label: 'Open in Apps', icon: 'right', kind: 'neutral', name: 'apps' }] } },
  ] },
  { id: 'evidence', label: 'Signal with evidence', items: [
    { type: 'card', tone: 'warning', icon: 'signal', title: 'Brightline Health is going quiet', sub: 'Closes in 21 days, no reply in 16',
      status: { label: 'At risk', tone: 'warning' },
      blocks: [
        { type: 'quote', text: 'We are pausing new vendor reviews until the new CFO starts.', author: 'Lina Ortiz', where: 'Email, 24 Nov', n: 1 },
        { type: 'sources', items: [{ icon: 'mail', label: 'Re: Renewal timing', meta: '24 Nov' }, { icon: 'meet', label: 'QBR call', meta: '12 Nov, 18:40' }] },
        { type: 'message', to: 'Lina Ortiz', subject: 'Before the new CFO starts', body: 'Hi Lina,\nHappy to send a 1 page summary your new CFO can read in 5 minutes. Useful?\nBen' },
      ],
      footer: { actions: [{ label: 'Snooze 7 days', icon: 'clock', kind: 'skip', name: 'snooze' }, { label: 'Not at risk', kind: 'ghost', name: 'clear' },
        { label: 'Edit', icon: 'edit', kind: 'neutral', name: 'edit' }, { label: 'Approve nudge', icon: 'check', kind: 'primary', name: 'approve' }] } },
  ] },
  { id: 'merge', label: 'Duplicate merge', items: [
    { type: 'card', tone: 'info', icon: 'dup', title: 'These look like the same company', status: { label: 'Duplicate', tone: 'info' },
      blocks: [
        { type: 'compare', columns: [{ label: 'Northstar Bio', tag: { label: 'Keep', tone: 'success' } }, { label: 'Northstar Bio Inc' }],
          rows: [
            { label: 'Domain', values: ['northstar.bio', 'northstar.bio'] },
            { label: 'Owner', values: ['Anika Rao', 'Ben Cole'], keep: 0 },
            { label: 'Phone', values: ['', '+1 415 555 0142'], keep: 1 },
            { label: 'Deals', values: ['2', '1'] },
          ], reason: 'Same domain, name matches ignoring Inc.' },
        { type: 'banner', tone: 'info', text: '1 deal, 3 people and 14 activities move to the kept record. Undo splits them back.' },
      ],
      footer: { actions: [{ label: 'Not a duplicate', icon: 'x', kind: 'danger', name: 'notDup' }, { label: 'Merge', icon: 'check', kind: 'primary', name: 'merge' }] } },
  ] },
  { id: 'rule', label: 'Rule to confirm', items: [
    { type: 'text', text: 'Got it. Here is the rule. It only saves once you confirm it.' },
    { type: 'card', tone: 'ai', icon: 'writeRules', title: 'Skip small deals', status: { label: 'Not saved yet', tone: 'neutral' },
      blocks: [{ type: 'rule', when: 'A deal is under 10 lakh', then: 'Deal Manager does not draft nudges or flag risk', scope: 'Your deals only' }],
      footer: { actions: [{ label: 'Dismiss', kind: 'skip', icon: 'x', name: 'dismiss' }, { label: 'Edit', icon: 'edit', kind: 'neutral', name: 'edit' }, { label: 'Save rule', icon: 'check', kind: 'primary', name: 'save' }] } },
  ] },
  { id: 'failed', label: 'Failed run', items: [
    { type: 'card', tone: 'error', icon: 'warn', title: 'Weekly forecast did not finish', sub: 'Mon 9:00, stopped at step 2 of 4', status: { label: 'Failed', tone: 'error' },
      blocks: [
        { type: 'banner', tone: 'error', title: 'HubSpot stopped answering.', text: 'The token expired. Nothing was changed in your CRM.' },
        { type: 'steps', items: [{ text: 'Pulled 214 deals', state: 'done' }, { text: 'Tested commits against email', state: 'failed' }, { text: 'Write next steps', state: 'wait' }] },
      ],
      footer: { meta: 'No credits used for the failed step', actions: [{ label: 'Reconnect HubSpot', icon: 'connector', kind: 'neutral', name: 'reconnect' }, { label: 'Retry', icon: 'refresh', kind: 'primary', name: 'retry' }] } },
  ] },
  { id: 'resolved', label: 'Decided with Undo', items: [
    { type: 'card', tone: 'success', icon: 'mail', title: 'Aisha Rahman', sub: 'Northstar Bio',
      blocks: [{ type: 'message', subject: 'Your AI needs clean pipeline data', body: 'Hi Aisha,\nClean pipeline data so your AI acts on the right leads. Worth a 30 minute call next week?\nBen', copy: false }],
      resolved: { tone: 'success', text: 'Approved. Sends at 10:42 from ben@raya.ai', undo: { name: 'undo' } } },
    { type: 'card', tone: 'neutral', icon: 'record', title: 'Northstar Bio, Pilot', sub: 'Close date change',
      resolved: { tone: 'neutral', icon: 'x', text: 'Rejected. The record keeps 24 Dec 2026' } },
  ] },
  { id: 'delete', label: 'Destructive', items: [
    { type: 'card', tone: 'error', icon: 'trash', title: 'Delete 38 stale leads', sub: 'No touch in 180 days, no open deal',
      blocks: [
        { type: 'fields', items: [{ label: 'Leads', value: '38', mono: true }, { label: 'Owner', value: 'Unassigned' }, { label: 'Undo', value: 'Not possible', flag: { label: 'Permanent', tone: 'error' } }] },
      ],
      footer: { actions: [{ label: 'Keep them', kind: 'skip', name: 'keep' }, { label: 'Archive instead', icon: 'archive', kind: 'neutral', name: 'archive' }, { label: 'Delete 38', icon: 'trash', kind: 'destructive', name: 'delete' }] } },
  ] },
  // Plan C (9 Dec 2026): rich blocks. Each state is its own example, so every state is reachable from data alone.
  { id: 'connect', label: 'Connect an app', items: [
    { type: 'text', text: 'HubSpot is where your deals live. Here is exactly what I get.' },
    { type: 'card', icon: 'connector', title: 'Connect HubSpot', blocks: [
      { type: 'connect', app: 'HubSpot', state: 'idle', read: 'Companies, people, open deals and activity.', can: 'Suggest updates. Nothing is written until you approve.', never: 'Delete or merge records, or email anyone on my own.',
        tools: [{ id: 'read', label: 'Read records', permission: 'always' }, { id: 'update', label: 'Update a deal field', permission: 'ask' }, { id: 'delete', label: 'Delete a record', permission: 'never' }],
        action: { name: 'connect', context: { app: 'HubSpot' } } },
    ] },
  ] },
  { id: 'connect-states', label: 'Connect: other states', items: ['connecting', 'connected', 'admin', 'failed'].map(state => ({ type: 'card', id: state, icon: 'connector', title: `Salesforce, ${state}`, blocks: [
    { type: 'connect', app: 'Salesforce', state, account: 'ben@raya.ai', read: 'Accounts, contacts, opportunities and activity.', can: 'Suggest updates for your approval.', never: 'Delete records or change permissions.', action: { name: 'connect', context: { app: 'Salesforce' } } },
  ] })) },
  { id: 'upload', label: 'Upload files', items: [
    { type: 'text', text: 'Drop the RFP and anything that helps me answer it. I will read them before I start.' },
    { type: 'card', icon: 'attachment', title: 'Add files', sub: 'For the Northstar security questionnaire', blocks: [
      { type: 'upload', action: { name: 'upload' }, hint: 'PDF, Word, CSV or images · up to 10 files',
        files: [{ name: 'Northstar RFP 2027.pdf', size: 2400000 }, { name: 'SOC 2 report 2026.pdf', size: 5100000 }] },
    ] },
  ] },
  { id: 'import', label: 'Import a list', items: [
    { type: 'text', text: 'Send me a list and I will map it. Nothing is saved until you press Import.' },
    { type: 'card', icon: 'deal', title: 'Import deals', blocks: [
      { type: 'import', object: 'deals', apps: ['HubSpot'], duplicates: 1, fields: [
        { value: 'account', label: 'Company', match: 'company|account' }, { value: 'name', label: 'Deal name', match: 'deal|name' },
        { value: 'amount', label: 'Amount', match: 'value|amount' }, { value: 'stage', label: 'Stage', match: 'stage' }, { value: 'owner', label: 'Owner', match: 'owner' },
      ], action: { name: 'import' } },
    ] },
  ] },
  { id: 'teammate', label: 'Create a teammate', items: [
    { type: 'card', icon: 'agent', title: 'Your first teammate', blocks: [
      { type: 'teammate', state: 'draft', name: 'Meeting prep', job: 'A one-page brief before each external meeting', trigger: '30 min before each meeting', tools: ['Google Workspace', 'HubSpot'], asks: ['sending anything', 'changing a deal'], action: { name: 'teammate' } },
    ] },
    { type: 'card', icon: 'agent', title: 'Created', blocks: [
      { type: 'teammate', state: 'created', character: 'raya', name: 'Pipeline hygiene', job: 'Flags stale deals and missing next steps', trigger: 'Weekdays at 8:00', tools: ['HubSpot'], asks: ['changing a deal'], action: { name: 'teammate' } },
    ] },
  ] },
  // Plan D: analytics. The answer in one line first, then the numbers, then one chart, then the source.
  { id: 'analytics', label: 'Analytics answer', items: [
    { type: 'text', text: 'Pipeline grew 18% in 6 weeks, mostly from Proposal. Two deals carry a third of it.' },
    { type: 'card', icon: 'quotas', title: 'Pipeline, last 6 weeks', blocks: [
      { type: 'stats', items: [{ label: 'Open pipeline', value: '$412k' }, { label: 'Open deals', value: 23 }, { label: 'Win rate', value: '27%' }] },
      { type: 'trend', label: 'Open pipeline by week', unit: '$', series: [{ key: 'open', label: 'Open pipeline' }, { key: 'target', label: 'Target' }],
        points: [{ x: '28 Oct', open: 349000, target: 360000 }, { x: '4 Nov', open: 352000, target: 370000 }, { x: '11 Nov', open: 371000, target: 380000 },
          { x: '18 Nov', open: 366000, target: 390000 }, { x: '25 Nov', open: 395000, target: 400000 }, { x: '2 Dec', open: 412000, target: 410000 }], source: 'HubSpot, updated today' },
    ] },
  ] },
  { id: 'charts', label: 'Bars, funnel, table', items: [
    { type: 'card', icon: 'quotas', title: 'Where the pipeline sits', blocks: [
      { type: 'bars', label: 'Open pipeline by stage and source', unit: '$', series: [{ key: 'in', label: 'Inbound' }, { key: 'out', label: 'Outbound' }, { key: 'ref', label: 'Referral' }],
        items: [{ label: 'Discovery', in: 28000, out: 21000, ref: 12000 }, { label: 'Proposal', in: 64000, out: 52000, ref: 32000 },
          { label: 'Negotiation', in: 70000, out: 30000, ref: 22000 }, { label: 'Qualification', in: 31000, out: 38000, ref: 12000 }], source: 'HubSpot' },
    ] },
    { type: 'card', icon: 'quotas', title: 'Where new pipeline comes from', blocks: [
      { type: 'donut', label: 'New pipeline this quarter, by source', unit: '$', items: [{ label: 'Inbound', value: 193000 }, { label: 'Outbound', value: 141000 },
        { label: 'Referral', value: 78000 }, { label: 'Partners', value: 46000 }, { label: 'Events', value: 22000 }], source: 'HubSpot, Q4' },
    ] },
    { type: 'card', icon: 'quotas', title: 'Conversion this quarter', blocks: [
      { type: 'funnel', label: 'Deals by stage reached', items: [{ label: 'Created', value: 120 }, { label: 'Qualified', value: 74 }, { label: 'Proposal', value: 41 }, { label: 'Won', value: 19 }], source: 'HubSpot, Q4' },
    ] },
    { type: 'card', icon: 'quotas', title: 'Largest open deals', blocks: [
      { type: 'table', columns: ['Deal', 'Stage', 'Amount', 'Close'], rows: [['Helix renewal', 'Negotiation', '$61k', '19 Dec'], ['Northstar expansion', 'Proposal', '$48k', '8 Jan'], ['Brightline renewal', 'Proposal', '$39k', '15 Jan'], ['Limon pilot', 'Discovery', '$22k', '30 Jan'], ['Acme new team', 'Qualification', '$15k', '6 Feb']], more: 18, source: 'HubSpot' },
    ] },
  ] },
  // Onboarding (9 Dec 2026): the blocks the Getting started thread uses.
  { id: 'first-look', label: 'First look (live steps)', items: [
    { type: 'text', text: "Hi Ben, I'm **Raya**. Let me take a quick look at your week." },
    { type: 'card', icon: 'search', title: 'Your week at a glance', titleMeta: '5s', blocks: [
      { type: 'live', startedAt: 0, items: [
        { text: 'Checking your calendar', done: '9 meetings this week, 4 with customers', ms: 900 },
        { text: 'Reading 90 days of email', done: '1,240 emails, 312 with customers', ms: 1500 },
        { text: 'Matching people to companies', done: '61 people at 24 companies', ms: 1200 },
        { text: 'Sketching your pipeline', done: '7 open deals worth $412k', ms: 1100 },
      ] },
      { type: 'found', title: 'What I found', items: [{ value: '$412k', label: 'moving across 7 deals', tone: 'success' }, { value: '3', label: 'deals gone quiet', tone: 'warning' }] },
    ] },
  ] },
  { id: 'about', label: 'About you', items: [
    { type: 'text', text: 'From your email, here is what I think you do. Did I get this right?' },
    { type: 'card', icon: 'people', title: 'About you', blocks: [
      { type: 'about', guess: { role: 'ae', company: 'Northwind', size: '11 to 50', industry: 'Software and SaaS' }, action: { name: 'about' } },
    ] },
  ] },
  { id: 'phone', label: 'Raya on your phone', items: [
    { type: 'card', icon: 'chat', title: 'Raya on your phone', blocks: [{ type: 'phone' }] },
  ] },
]
