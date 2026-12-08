export const ADMIN_NAV = [
  ['org', 'connectors', 'Org connection', 'Salesforce, sandbox or production, API use'],
  ['access', 'lock', 'Access', 'What Raya can read and write, who sees which records'],
  ['trace', 'search', 'Access trace', 'Why can this person see this?'],
  ['mapping', 'tune', 'Field mapping', 'Stages, owners, record types, required fields'],
  ['rules', 'checklist', 'Write rules', 'Who approves each write'],
  ['pause', 'pause', 'Kill switch', 'Pause all writes to Salesforce'],
  ['audit', 'history', 'Audit log', 'Every write Raya made'],
]
export const ADMIN_IDS = ADMIN_NAV.map(x => x[0])
