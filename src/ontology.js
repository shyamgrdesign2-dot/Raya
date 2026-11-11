/* Entity icons (9 Nov 2026, Mothi: "test each icon & components for contextual, ontology and entity relationships").
   1 entity, 1 icon, everywhere it names that entity: the sidebar, tabs, section labels, table columns, cards, chips and search.
   An entity's icon is never borrowed by another entity. Attributes keep their type icon (a date column shows calendar, a time
   column shows clock), and affordances (+, chevrons, arrows) mean an action, not a thing. tests/icon-ontology.test.mjs checks it.
   Imports nothing, so crm.js, data.js and any page can use it. */
export const ENTITY_ICON = {
  company: 'building', person: 'people', lead: 'personAdd', deal: 'handshake',
  meeting: 'meet', event: 'calendar', signal: 'signals', task: 'task',
  agent: 'agents', job: 'loop', automation: 'flow', artifact: 'artifact', skill: 'brain', app: 'apps', thread: 'chat',
  attendance: 'ribbon', approval: 'checkCircle', activity: 'history', notification: 'bell', knowledge: 'bookOpen', email: 'mail',
  home: 'home', search: 'search', settings: 'gear', brief: 'brief',
}
