// Full-page screenshots at 1440 for a grid and margin review (22 Oct 2026). Run: BASE=http://localhost:5175/ node tests/grid-shots.mjs
import fs from 'fs'
import { launch, page, go, ART } from './lib.mjs'
const dir = ART + 'grid/'; fs.mkdirSync(dir, { recursive: true })
const b = await launch(), p = await page(b, 1440, 900)
const routes = ['/home', '/today', '/crm/deals', '/crm/deals/006RAYA00000001YDA', '/meetings', '/meetings/m1', '/skills', '/skills/deal-review', '/automations', '/automations/a1', '/import', '/knowledge', '/review', '/agents', '/team/isha', '/settings/capture', '/settings/data-model?object=deal', '/brief', '/customers']
for (const r of routes) { await go(p, r, 700); await p.screenshot({ path: dir + r.replace(/[/?=&]+/g, '_').replace(/^_/, '') + '.png' }) }
await b.close(); console.log(routes.length, 'shots in', dir)
