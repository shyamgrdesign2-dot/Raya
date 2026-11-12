/* Workspace currency and regions (9 Nov 2026, Mothi: "why do you predefine region, city, currency in dollars. Admin should configure
   this in settings"). An admin sets both in Settings > Workspace (state.workspace.currency, state.workspace.regions). Deal amounts,
   event costs and Raya's answers use the currency; Events uses the regions to suggest a region from a city and to find people near
   an event. Raya's own plan prices stay in dollars: that is what Raya charges (billing.js, data.js PLANS).
   Imports nothing, so any module can use it without a cycle. The store sets the current currency on every render (setCurrency),
   so formatters that take only a number (money(n) in jobs.js, ui.jsx and the answer text) follow the workspace. */

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'SGD', 'AUD', 'CAD', 'JPY']
// The regions a new workspace starts with: the seed's US regions, so the demo's people and events keep matching. An admin edits them.
const DEFAULT_REGIONS = [
  { name: 'Midwest', places: ['Chicago', 'Detroit'] },
  { name: 'Northeast', places: ['Boston', 'New York'] },
  { name: 'West', places: ['San Francisco Bay Area', 'Seattle', 'Portland', 'Los Angeles', 'Denver'] },
  { name: 'South', places: ['Austin', 'Dallas'] },
]

export const currencyOf = s => CURRENCIES.includes(s?.workspace?.currency) ? s.workspace.currency : 'USD'
export const regionsOf = s => Array.isArray(s?.workspace?.regions) ? s.workspace.regions : DEFAULT_REGIONS
// The places in a region, and the region a place is in. A place matches on its first part: "Chicago, Illinois" is Chicago.
export const placesOf = (s, region) => regionsOf(s).find(r => r.name === region)?.places || []
const town = place => String(place || '').split(',')[0].trim().toLowerCase()
export const regionFor = (s, place) => regionsOf(s).find(r => r.places.some(x => x.trim().toLowerCase() === town(place)))?.name || ''

let CUR = 'USD'
export const setCurrency = code => { CUR = CURRENCIES.includes(code) ? code : 'USD' }
export const currencyCode = () => CUR
const fmts = {}
const fmt = (key, opts) => (fmts[CUR + key] ||= new Intl.NumberFormat('en-US', { style: 'currency', currency: CUR, ...opts }))
// $12,000 (full, no cents). $45K, $1.2M (short, for tight cells and sentences).
export const fmtMoney = n => fmt('full', { maximumFractionDigits: 0 }).format(Number(n) || 0)
export const fmtMoneyShort = n => { const v = Number(n) || 0
  return Math.abs(v) < 1e3 ? fmt('full', { maximumFractionDigits: 0 }).format(v)
    : Math.abs(v) >= 1e6 ? fmt('m', { notation: 'compact', maximumFractionDigits: 1 }).format(v) : fmt('k', { notation: 'compact', maximumFractionDigits: 0 }).format(v) }
