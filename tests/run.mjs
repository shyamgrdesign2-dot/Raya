// npm test: build, serve dist with vite preview on PORT (default 4175), run every suite against it, stop the server.
// node tests/run.mjs flows tiers   runs only those suites. Exit code 1 if any suite fails.
import { spawn, spawnSync } from 'child_process'
import { fileURLToPath } from 'url'
import path from 'path'
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const PORT = process.env.PORT || '4175', BASE = `http://localhost:${PORT}/`
// 22 Oct 2026: design-system checks and the 3 feature happy-flow suites joined the run.
const ALL = ['flows', 'sweep', 'migrate', 'tiers', 'a11y', 'controls', 'system', 'flows-records', 'flows-work', 'flows-data', 'flows-footer', 'tabs-jump', 'agents-happy', 'focus-rings']
const pick = process.argv.slice(2).filter(x => ALL.includes(x))
const suites = pick.length ? pick : ALL
const b = spawnSync('npx', ['vite', 'build'], { cwd: root, stdio: 'inherit' })
if (b.status) process.exit(b.status)
const srv = spawn('npx', ['vite', 'preview', '--port', PORT, '--strictPort'], { cwd: root, stdio: 'ignore' })
const up = async () => { for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) return true } catch {} await new Promise(r => setTimeout(r, 250)) } return false }
const results = []
try {
  if (!await up()) throw new Error('vite preview did not start on ' + BASE)
  for (const s of suites) {
    console.log(`\n=== ${s} ===`)
    const r = spawnSync('node', [path.join(root, 'tests', s + '.test.mjs')], { cwd: root, stdio: 'inherit', env: { ...process.env, BASE } })
    results.push([s, r.status === 0])
  }
} finally { srv.kill() }
console.log('\n' + results.map(([s, ok]) => `${ok ? 'PASS' : 'FAIL'} ${s}`).join('\n'))
process.exit(results.every(([, ok]) => ok) ? 0 : 1)
