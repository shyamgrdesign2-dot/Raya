// Shared helpers for the browser suites. BASE comes from tests/run.mjs (vite preview); default is the dev server.
import fs from 'fs'
import { PAGE_FLAGS } from '../src/app/flags.ts'
const PPTR = process.env.PUPPETEER_CORE || '/Users/mothi.venkatesh/.npm/_npx/0f94ee7615faf582/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js'
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const { default: puppeteer } = await import(PPTR)
export const ALL_FLAGS = ['shell', ...PAGE_FLAGS].join(',')
export const TEST_UI = process.env.RAYA_TEST_UI === 'all' ? ALL_FLAGS : process.env.RAYA_TEST_UI
export const BASE = process.env.BASE || 'http://localhost:5175/'
export const K = 'raya_state_v1'
const artifacts = process.env.RAYA_TEST_ARTIFACTS || new URL('./.artifacts/', import.meta.url).pathname
export const ART = artifacts.endsWith('/') ? artifacts : artifacts + '/'
fs.mkdirSync(ART, { recursive: true })
export const wt = ms => new Promise(r => setTimeout(r, ms))
export const errs = []

export const sel = {
  dialog: '[role="dialog"], [role="alertdialog"], dialog[open]',
  menu: '[role="menu"], [role="listbox"]',
  toast: '[role="status"][data-sonner-toast], [data-sonner-toast], .toast',
  pageHeader: 'main h1, [role="main"] h1',
}
// RenderDocument and the back/forward cache off (26 Oct 2026): Chrome 155 swaps the frame on every full page load, and puppeteer-core
// 24 sometimes lost the swap ("Attempted to use detached Frame") at a random route in a random long suite. One frame per tab is stable.
export const launch = () => puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-first-run', '--disable-features=RenderDocument,BackForwardCache'] })
export async function page(b, w, h = 900) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 })
  if (TEST_UI !== undefined) {
    await p.evaluateOnNewDocument((origin, flags) => {
      if (location.origin === origin && !new URLSearchParams(location.search).has('ui')) {
        localStorage.setItem('raya_ui', flags)
      }
    }, new URL(BASE).origin, TEST_UI)
  }
  // Light unless a suite asks for dark (10 Nov 2026): the app follows the system appearance, and a dark Mac must not change results.
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
  p.on('console', m => { if (m.type() === 'error') errs.push(w + ' ' + p.url() + ' ' + m.text()) })
  p.on('pageerror', e => errs.push(w + ' ' + p.url() + ' ' + String(e)))
  // A renderer crash (26 Oct 2026): name the page, so a later "detached frame" points at its cause.
  p.on('error', e => console.log(`PAGE CRASH ${w} ${p.url()} ${String(e).slice(0, 160)}`))
  // The tab leaving the app (a link to another site) swaps Chrome's process and detaches the frame: name where it went.
  p.on('framenavigated', f => { if (f === p.mainFrame() && !f.url().startsWith(BASE.replace(/\/$/, '')) && f.url() !== 'about:blank') console.log(`LEFT APP ${w} -> ${f.url().slice(0, 160)}`) })
  // Hermetic (26 Oct 2026): requests to other hosts (Google Fonts, logo CDNs) get an empty answer instead of the network. A dropping
  // network made fonts fail to load (console errors) and aborted page loads mid-flight (detached frames), failing suites at random routes.
  // The app's own files still load from BASE; Plus Jakarta Sans falls back to the system sans in tests, which no check measures.
  const own = new URL(BASE).origin
  await p.setRequestInterception(true)
  p.on('request', r => { const u = r.url(); if (u.startsWith(own) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); r.respond({ status: 200, contentType: /\.css|css2/.test(u) ? 'text/css' : 'text/plain', body: '' }) })
  // Name the URL behind a 4xx or 5xx (21 Oct 2026): the console line alone says only "Failed to load resource", or a chrome-error page.
  p.on('response', r => { if (r.status() >= 400) console.log(`HTTP ${r.status()} ${r.request().method()} ${r.url()} (page ${w} ${p.url()}, nav ${r.request().isNavigationRequest()})`) })
  return p
}
// A navigation that never goes network-idle (a flake, 21 Oct 2026) is named and retried once, so 1 slow load does not crash a whole suite.
export async function go(p, route, ms = 600) {
  const url = () => BASE + '?z=' + Math.random() + '#' + route
  try { await p.goto(url(), { waitUntil: 'networkidle0' }) }
  catch (e) { if (!/timeout|detached/i.test(String(e))) throw e; console.log(`SLOW ${route}: ${String(e).split('\n')[0]}. Retrying once.`); await p.goto(url(), { waitUntil: 'networkidle0' }) }
  await wt(ms)
}
export const st = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), K)
// A pure app module in Node (23 Oct 2026): bundled with Vite's esbuild, so a suite can call the real selector on the page's state.
// The browser cannot import /src under vite preview, only on the dev server. CSS imports are dropped.
export async function loadSrc(rel) {
  const { build } = await import('esbuild')
  const out = ART + rel.replace(/[/.]/g, '_') + '.bundle.mjs'
  await build({ entryPoints: [new URL('../' + rel, import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node', outfile: out, loader: { '.css': 'empty' }, jsx: 'automatic', logLevel: 'error' })
  return import(out + '?t=' + Date.now())
}
export const put = (p, f) => p.evaluate((k, src) => { const s = JSON.parse(localStorage.getItem(k)); const out = new Function('s', src)(s) || s; localStorage.setItem(k, JSON.stringify(out)) }, K, f)
export const clickText = (p, sel, re) => p.evaluate((sel, re) => { const el = [...document.querySelectorAll(sel)].find(x => new RegExp(re).test(x.textContent.trim())); if (!el) return false; el.click(); return true }, sel, re)
// raya_no_starters (10 Nov 2026): the Artifacts page makes starter artifacts on a first visit. Suites start from an empty page, so
// fresh() switches that off; tests/artifacts-starters.test.mjs removes the key to test it.
export async function fresh(p, route = '/home') { await go(p, '/home', 100); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('raya_no_starters', '1') }); await go(p, route, 900) }
// A new account through Start free with Google: stage 'new', Starter plan. Home opens on the onboarding (11 Nov 2026, pages/Build.jsx);
// the suites that use this test what comes after it, so it is skipped here. tests/build.test.mjs covers the onboarding on Home.
export async function newUser(p, { onboarding = false } = {}) {
  await fresh(p, '/signin')
  await clickText(p, '.auth-button, .raya-entry-actions button', '^Continue with Google$')
  await wt(1200)
  if (!onboarding) {
    await p.evaluate(() => [...document.querySelectorAll('main button')].find(button => /^(Skip for now|Decide later)$/.test(button.textContent.trim()))?.click())
    await wt(500)
  }
}
export function suite(name) {
  const res = []
  const ok = (n, c, info = '') => { res.push({ n, c: !!c, info }); console.log((c ? 'PASS ' : 'FAIL ') + n + (info && !c ? '  ' + info : '')) }
  const done = async b => { if (b) await b.close(); const f = res.filter(r => !r.c).length; console.log(`${name}: ${res.length - f}/${res.length} passed, console errors ${errs.length}`); if (errs.length) console.log(errs.slice(0, 5).join('\n')); process.exit(f || errs.length ? 1 : 0) }
  return { ok, done }
}
// Every hash route the suites visit (sweep, a11y).
export const ROUTES = ['/home', '/brief', '/review', '/review?tab=saved', '/review?tab=approved', '/review?tab=skipped', '/review?tab=team',
  '/agents', '/agents/explore', '/agents/jobs', '/agents/runs', '/agents/new/outbound', '/agents/new/outbound?kind=inbound',
  '/agents/explore?a=renewals', '/agents/explore?a=outbound', '/agents/explore?a=crm-hygiene', '/team/new', '/team/isha', '/team/sachin', '/team/vad', '/team/arjun',
  '/chats', '/team-thread/new', '/chat', '/accounts', '/accounts/001RAYA00000001YDA', '/contacts', '/sequences', '/sequences/seq_0000000000RAYASEED00000001', '/opportunities', '/opportunities?o=006RAYA00000001YDA', '/opportunities/006RAYA00000001YDA', '/knowledge',
  // 18 Oct 2026 (Rox video study): Sequences tabs, Plays, access trace. Knowledge base tabs (Docs, Memory, Made by Raya).
  '/sequences/new', '/sequences/seq_0000000000RAYASEED00000001?tab=tuning', '/sequences/seq_0000000000RAYASEED00000001?tab=people', '/sequences/seq_0000000000RAYASEED00000001?tab=settings', '/settings/memory', '/knowledge?tab=made', '/sequences/seq_0000000000RAYASEED00000001?tab=trigger',
  '/settings', ...['profile', 'signin', 'team', 'connectors', 'sending', 'notifications', 'writing', 'org', 'access', 'mapping', 'rules', 'pause', 'audit', 'plans', 'billing', 'usage', 'privacy', 'support', 'trace', 'sync'].map(x => '/settings/' + x), '/sequences/seq_0000000000RAYASEED00000002',
  // 19 Oct 2026: Customers (health). Meetings and Recordings pages were removed the same day.
  '/customers',
  // 21 Oct 2026: inbox-first setup for a team new to CRM (pages/Setup.jsx).
  '/setup',
  // 22 Oct 2026: agentic CRM layer and Lightfield parity screens.
  '/today', '/today?tab=tasks', '/for-review', '/activity', '/activity?f=approved', '/crm/companies', '/crm/people', '/crm/deals', '/crm/deals/006RAYA00000001YDA', '/crm/deals/006RAYA00000001YDA?tab=emails',
  '/meetings', '/meetings/m1', '/meetings/m3', '/skills', '/skills/deal-review', '/skills/new', '/automations', '/automations/new', '/automations/a1',
  '/import', '/import?object=deal',
  // 25 Oct 2026: Clarify modules (docs/clarify-ux-by-roadmap.md): Events, Signals.
  '/artifacts', '/connectors', '/events', '/events/ev-chicago', '/events/ev-chicago?tab=invites', '/events/ev-chicago?tab=draft', '/events/ev-austin', '/signals',
  ...['data-model', 'data-model?object=deal', 'capture', 'developers', 'trash'].map(x => '/settings/' + x)]
