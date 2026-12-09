// Generates src/logos.generated.js from open-licence icon sets, bundled locally (no runtime CDN).
// Same pipeline as ../indus-clone/scripts/build-logos.mjs.
//   1. public/logos/<slug>.svg|.png  override: an official file from the brand (see public/logos/SOURCES.md).
//      <slug>.tile.* = the file has its own background tile, shown edge to edge
//   2. @iconify-json/logos      original multi-colour marks (square marks only, wordmarks skipped)
//   3. simple-icons (CC0)       single-colour mark in the brand colour
//   4. none                     the UI falls back to a letter tile
// Run: npm run logos
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const L = require('@iconify-json/logos/icons.json')
const si = require('simple-icons')

// Connector name -> [iconify ids in preference order, simple-icons slug]
const MAP = {
  'Salesforce': [['salesforce'], null], 'HubSpot': [['hubspot'], 'hubspot'], 'HighLevel': [[], null], 'Gmail': [['google-gmail'], 'gmail'],
  'Outlook': [[], null], 'Google Calendar': [['google-calendar'], 'googlecalendar'], 'Zoom': [['zoom-icon'], 'zoom'],
  'Gong': [[], 'gong'], 'Crunchbase': [[], 'crunchbase'], 'G2': [[], 'g2'], 'Apollo': [[], null], 'Meeting bot': [[], null], 'Fathom': [[], 'fathom'], 'Fireflies': [[], null], 'Otter': [[], null], 'Microsoft Teams': [['microsoft-teams'], null], 'Slack': [['slack-icon'], null], 'LinkedIn': [['linkedin-icon'], 'linkedin'],
  'Snowflake': [['snowflake-icon'], 'snowflake'], 'Zendesk': [['zendesk-icon'], 'zendesk'], 'Outreach': [[], null], 'Instantly': [[], null], 'Smartlead': [[], null],
  // Pipedrive and Attio have no open-licence square mark: their official files in public/logos (SOURCES.md) win as overrides.
  'Zoho CRM': [[], 'zoho'], 'Pipedrive': [[], null], 'Attio': [[], null], 'Mixpanel': [[], 'mixpanel'], 'PostHog': [['posthog-icon'], 'posthog'],
  // Cashfree has no open-licence mark. It is not a connector today, so no file ships; add its official icon to public/logos if it becomes one.
  'Cashfree': [[], null], 'Razorpay': [[], 'razorpay'], 'Stripe': [[], 'stripe'],
  'X': [['x'], 'x'], 'Reddit': [['reddit-icon'], 'reddit'],
  // Not a connector: a channel Raya reaches the user on (account.js CHANNELS).
  'Telegram': [['telegram'], 'telegram'],
  // A channel to come (seventh session: shown as Coming soon beside Slack and Telegram).
  'WhatsApp': [['whatsapp-icon'], 'whatsapp'],
  // Google Workspace: the Google G (the Workspace mark in the pack is a wordmark, skipped). Its scope chips use the product marks below.
  'Google Workspace': [['google-icon'], 'google'],
  'Google Drive': [['google-drive'], 'googledrive'], 'Google Docs': [[], 'googledocs'], 'Google Sheets': [[], 'googlesheets'],
  'Google Tasks': [[], 'googletasks'], 'Google Meet': [['google-meet'], 'googlemeet'],
}

const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const iconify = id => {
  const i = L.icons[id]; if (!i) return null
  const w = i.width ?? L.width ?? 256, h = i.height ?? L.height ?? 256
  const wideOk = id.endsWith('-icon') || id === 'salesforce'
  if (h / w > 1.6 || w / h > (wideOk ? 2.3 : 1.35)) return null
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${i.left ?? 0} ${i.top ?? 0} ${w} ${h}">${i.body}</svg>`
}
const simple = s => { const i = s && Object.values(si).find(x => x.slug === s); return i ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${i.hex}" d="${i.path}"/></svg>` : null }

// Every connector named in the APPS list.
const src = readFileSync(new URL('../src/data.js', import.meta.url), 'utf8')
// Plus the channel brands that are not connectors (Telegram), and the Google product marks on Google Workspace's scope chips.
const names = [...[...src.split('export const APPS')[1].split('\n]')[0].matchAll(/name: '([^']+)'/g)].map(m => m[1]), 'Telegram', 'WhatsApp', 'Google Drive', 'Google Docs', 'Google Sheets', 'Google Tasks', 'Google Meet']

const OFFICIAL_ONLY = true
const out = {}, report = { override: [], original: [], mono: [], none: [] }
for (const n of names) {
  const s = slug(n)
  const file = [`${s}.tile.svg`, `${s}.tile.png`, `${s}.svg`, `${s}.png`].find(f => existsSync(new URL(`../public/logos/${f}`, import.meta.url)))
  if (file) { out[n] = { src: `/logos/${file}`, kind: file.includes('.tile.') ? 'tile' : 'override' }; report.override.push(n); continue }
  // Official files only (Mothi, 22 Oct 2026: "use only official logos"). The icon-set fallbacks below stay for reference but are off:
  // a brand with no official file shows its letter tile, never a community-drawn mark.
  if (OFFICIAL_ONLY) { report.none.push(n); continue }
  const [ids = [], siSlug] = MAP[n] || []
  const col = ids.map(iconify).find(Boolean)
  if (col) { out[n] = { svg: col, kind: 'original' }; report.original.push(n); continue }
  const mono = simple(siSlug)
  if (mono) { out[n] = { svg: mono, kind: 'mono' }; report.mono.push(n); continue }
  report.none.push(n)
}

const toUri = svg => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
const body = Object.entries(out).map(([n, v]) => `  ${JSON.stringify(n)}: { src: ${JSON.stringify(v.src || toUri(v.svg))}, kind: '${v.kind}' },`).join('\n')
writeFileSync(new URL('../src/logos.generated.js', import.meta.url),
`// GENERATED by scripts/build-logos.mjs. Do not edit. Run: npm run logos
// Sources: official files in public/logos only (see public/logos/SOURCES.md).
// Brand marks remain trademarks of their owners.
export const LOGOS = {\n${body}\n}\n`)
console.log(Object.fromEntries(Object.entries(report).map(([k, v]) => [k, `${v.length}: ${v.join(', ')}`])))
