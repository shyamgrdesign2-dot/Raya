// Screenshots of interaction states for review (22 Oct 2026): input focus, row hover and selected, button hover, tab selected, toggle on.
// Run: BASE=http://localhost:5175/ node tests/states-shots.mjs. Writes tests/.artifacts/states/*.png.
import fs from 'fs'
import { launch, page, go, wt, ART } from './lib.mjs'
const dir = ART + 'states/'; fs.mkdirSync(dir, { recursive: true })
const b = await launch(), p = await page(b, 1440, 900)
const shot = async (name, sel) => { const el = await p.$(sel); const box = el && await el.boundingBox(); await p.screenshot({ path: dir + name + '.png', clip: box ? { x: Math.max(0, box.x - 24), y: Math.max(0, box.y - 24), width: Math.min(1440, box.width + 48), height: Math.min(900, box.height + 48) } : undefined }) }
await go(p, '/crm/deals', 700)
await p.click('.crm-search input'); await wt(150); await shot('01-search-focus', '.crm-bar')
const rows = await p.$$('.record-table tbody tr'); await rows[1].hover(); await wt(150)
await (await rows[2].$('input[type=checkbox]')).click(); await wt(150); await shot('02-row-hover-and-selected', '.record-table')
await go(p, '/settings/profile', 700)
const inp = await p.$('.set-input input'); await inp.click(); await wt(150); await shot('03-field-focus', '.set-input')
await shot('04-disabled-save', '.set-main')
await go(p, '/today', 700)
const pri = await p.$('.btn.primary'); await pri.hover(); await wt(150); await shot('05-primary-hover', '.suggestion')
await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await wt(150); await p.screenshot({ path: dir + '06-tab-focus.png' })
await go(p, '/meetings/m3', 700); await shot('07-toggles', '.mt-toggles, main')
await go(p, '/skills', 700); await shot('08-tabs-selected', '.tabs, main')
await b.close(); console.log('saved to', dir)
