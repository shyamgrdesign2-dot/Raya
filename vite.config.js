import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// /mailguard goes to the local mailguard API (github.com/mothivenkatesh/mailguard), which validates recipient emails before a send.
// Start it with: ../mailguard-service/.venv/bin/uvicorn mailguard.api:app --port 8017. Override with MAILGUARD_URL.

// /raya goes to the Raya API on the Mavis backend (mavis-backend: `uv run mavis raya serve`, 127.0.0.1:8020). Override with RAYA_API_URL.
// When it is not running, the brief page stays on seed data. The page only checks /raya/health until the API answers, so a down API
// answers health with 200 {"status":"off"}: any 4xx or 5xx would log "Failed to load resource" in the browser console, even when caught.
// Other /raya routes answer a plain 503; the page calls them only after health says the API is up.
const rayaOff = (err, req, res) => {
  if (!res || typeof res.writeHead !== 'function' || res.headersSent) return
  const health = /^\/raya\/health\b/.test(req.url || '')
  res.writeHead(health ? 200 : 503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(health ? { status: 'off' } : { detail: 'Raya API is not running' }))
}
const raya = { '/raya': { target: process.env.RAYA_API_URL || 'http://127.0.0.1:8020', changeOrigin: true, configure: p => p.on('error', rayaOff) } }
// Same rule for mailguard (21 Oct 2026): a down mailguard answered /mailguard/health with a 500, which logged a console error on every
// page and failed every test suite. Health now answers 200 {"status":"off"} (mailguard.js health() reads anything but "ok" as off).
// req.url may already be rewritten ('/health') or not ('/mailguard/health'): both count as health.
const mailguardOff = (err, req, res) => rayaOff(err, { url: /^(\/mailguard)?\/health\b/.test(req.url || '') ? '/raya/health' : '/raya/other' }, res)
const mailguard = { '/mailguard': { target: process.env.MAILGUARD_URL || 'http://127.0.0.1:8017', changeOrigin: true, rewrite: p => p.replace(/^\/mailguard/, ''), configure: p => p.on('error', mailguardOff) } }
const proxy = { ...mailguard, ...raya }

const sourcePath = relative => fileURLToPath(new URL(relative, import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss({ optimize: false })],
  resolve: {
    alias: {
      '@': sourcePath('./src'),
      '@ui': sourcePath('./src/components/ui'),
      '@patterns': sourcePath('./src/components/patterns'),
      '@features': sourcePath('./src/features'),
      '@tokens': sourcePath('./src/tokens'),
    },
  },
  server: { proxy },
  preview: { proxy },
})
