/* Where each object lives (9 Nov 2026, Mothi: "if i click #/crm/attendance, #/crm/renewal, #/crm/events the back option is not clear,
   the ia is bad", then "where all these tabs linked to, IA is not right, flows are incorrect I guess its creating temp screens").
   1 rule, the same answer every time, so the sidebar, the tabs, the breadcrumb and every link agree:
     1. A built-in object belongs to its module: Companies, People and Leads to Companies; Deals to Deals; Events and Attendance to Events.
     2. A custom object in the sidebar is its own home, with its own page.
     3. A custom object not in the sidebar belongs where the object it points at belongs (Renewals point at a company, so Companies).
     4. Anything else belongs to Settings > Data model, where it was made.
   Each object has exactly 1 list: a tab of its module (listPathOf). The generic Records grid with a tab per object is gone; its old
   address #/crm/<object> sends you to that tab. A record keeps its page at #/crm/<object>/<id>.
   home = { nav: the sidebar row id to light, label: the module's name, path: where Back goes }. */
import { OBJECTS, customObjectsList } from './crm'

const MODULES = {
  company: { nav: 'accounts', label: 'Companies', path: '/accounts' },
  person: { nav: 'accounts', label: 'Companies', path: '/accounts?tab=people' },
  lead: { nav: 'accounts', label: 'Companies', path: '/accounts?tab=leads' },
  deal: { nav: 'pipeline', label: 'Deals', path: '/pipeline' },
  event: { nav: 'events', label: 'Events', path: '/events' },
  attendance: { nav: 'events', label: 'Events', path: '/events?tab=attendance' },
}
const SETTINGS = { nav: null, label: 'Data model', path: '/settings/data-model' }

export function homeOf(object, seen = new Set()) {
  if (MODULES[object]) return MODULES[object]
  const o = OBJECTS[object]
  if (!o || seen.has(object)) return SETTINGS
  if (o.custom && o.inSidebar) return { nav: 'crm/' + object, label: o.label, path: '/crm/' + object }
  const target = (o.fields || []).find(f => f.type === 'relation' && f.target && f.target !== object)?.target
  if (!target) return SETTINGS
  const h = homeOf(target, new Set([...seen, object]))
  return h.nav && HUBS[h.nav] ? { ...h, path: HUBS[h.nav].path } : h
}

/* The module pages and their tabs. A tab is an object's list (object set) or a module view (Meetings). The first tab is the module's
   own address; the others add ?tab=<id>. Custom objects homed to a module (rule 3) join its tabs after the built-in ones. */
const HUBS = {
  accounts: { path: '/accounts', tabs: [['companies', 'company'], ['people', 'person'], ['leads', 'lead'], ['meetings', null, 'Meetings', 'meet']] },
  pipeline: { path: '/pipeline', tabs: [['deals', 'deal']] },
  events: { path: '/events', tabs: [['events', 'event'], ['attendance', 'attendance']] },
}
export const hubTabs = nav => !HUBS[nav] ? [] : [
  ...HUBS[nav].tabs.map(([id, object, label, icon]) => ({ id, object, label: object ? OBJECTS[object]?.label : label, icon: object ? OBJECTS[object]?.icon : icon })),
  ...customObjectsList().filter(o => !o.inSidebar && homeOf(o.id).nav === nav).map(o => ({ id: o.id, object: o.id, label: o.label, icon: o.icon })),
]
export const tabPath = (nav, id) => { const h = HUBS[nav], first = hubTabs(nav)[0]?.id; return !h ? '/' : !id || id === first ? h.path : `${h.path}?tab=${id}` }

// The 1 list of an object: its module tab, or its own page when it is in the sidebar. q: a search to carry along.
export function listPathOf(object, q) {
  const o = OBJECTS[object], h = homeOf(object)
  let path = o?.custom && o.inSidebar ? '/crm/' + object : h.nav && HUBS[h.nav] ? tabPath(h.nav, hubTabs(h.nav).find(t => t.object === object)?.id) : SETTINGS.path + '?object=' + object
  return q ? path + (path.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(q) : path
}

// The list's own name when it sits under a module of the same name: "Events › All events", not "Events › Events".
export const listTitle = (object, home = homeOf(object)) => { const o = OBJECTS[object]; return !o ? '' : home.label === o.label ? `All ${o.label.toLowerCase()}` : o.label }
