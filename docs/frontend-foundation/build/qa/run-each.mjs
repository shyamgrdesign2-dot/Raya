// Runs tests/*.test.mjs files one at a time against an already running server and records PASS/FAIL per file.
// Usage: node docs/frontend-foundation/build/qa/run-each.mjs <BASE> <outDir> [--only a,b] [--skip-runmjs] [--timeout-min 20]
//   BASE      e.g. http://localhost:4179/  (a vite preview of dist, never the shared dev server unless a suite needs /src)
//   outDir    gets one <suite>.log per file and results.json
//   --skip-runmjs  leaves out the 14 suites that tests/run.mjs already runs
// Needs PUPPETEER_CORE and CHROME in the environment (see HARNESS.md).
import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const [BASE, outArg, ...rest] = process.argv.slice(2)
if (!BASE || !outArg) { console.error('usage: run-each.mjs <BASE> <outDir> [--only a,b] [--skip-runmjs] [--timeout-min N]'); process.exit(2) }
const out = path.resolve(outArg); fs.mkdirSync(out, { recursive: true })
const flag = n => { const i = rest.indexOf(n); return i < 0 ? null : (rest[i + 1] ?? true) }
const RUNMJS = ['flows', 'sweep', 'migrate', 'tiers', 'a11y', 'controls', 'system', 'flows-records', 'flows-work', 'flows-data', 'flows-footer', 'tabs-jump', 'agents-happy', 'focus-rings']
let names = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.test.mjs')).map(f => f.replace('.test.mjs', '')).sort()
if (flag('--only')) names = String(flag('--only')).split(',')
if (flag('--skip-runmjs')) names = names.filter(n => !RUNMJS.includes(n))
const limit = Number(flag('--timeout-min') || 20) * 60000
const results = fs.existsSync(path.join(out, 'results.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'results.json'), 'utf8')) : {}
for (const n of names) {
  const t0 = Date.now(), log = fs.createWriteStream(path.join(out, n + '.log'))
  const code = await new Promise(res => {
    const c = spawn('node', [path.join(root, 'tests', n + '.test.mjs')], { cwd: root, env: { ...process.env, BASE } })
    const timer = setTimeout(() => { log.write('\nTIMEOUT after ' + limit / 60000 + ' min\n'); c.kill('SIGKILL') }, limit)
    c.stdout.pipe(log, { end: false }); c.stderr.pipe(log, { end: false })
    c.on('close', code => { clearTimeout(timer); res(code) })
  })
  await new Promise(r => log.end(r))
  const text = fs.readFileSync(path.join(out, n + '.log'), 'utf8')
  const fails = text.split('\n').filter(l => /^FAIL |TIMEOUT|Error:|PAGE CRASH/.test(l)).slice(0, 8)
  const summary = text.trim().split('\n').reverse().find(l => /passed|checks|PASS|FAIL/.test(l)) || ''
  results[n] = { status: code === 0 ? 'PASS' : 'FAIL', code, secs: Math.round((Date.now() - t0) / 1000), summary: summary.slice(0, 200), fails }
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1))
  console.log(`${results[n].status} ${n} (${results[n].secs}s) ${results[n].summary}`)
}
