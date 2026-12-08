#!/usr/bin/env node
// Renders ai-gradient-v42.html: v4 vs v4.2 AI gradient on a 1px AI card stroke, an AI chip, gradient text and the Ask composer, light and dark.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const V = JSON.parse(readFileSync(join(HERE, 'directions-v42.json'), 'utf8'));
const vars = (T) => Object.entries(T).filter(([, v]) => typeof v === 'string').map(([k, v]) => `--${k}:${v}`).join(';');
const MARK = '<svg class="mk" viewBox="0 0 16 16"><path d="M8 1.5c.5 3.2 1.9 4.9 5.3 5.5v.1c-3.4.6-4.8 2.3-5.3 5.4h-.1C7.4 9.4 6 7.7 2.7 7.1V7C6 6.4 7.4 4.7 7.9 1.5z" fill="currentColor"/></svg>';
const panel = (T, label) => `<div class="pn" style="${vars(T)}"><div class="lb">${label}</div>
  <div class="card"><div class="band">${MARK}<span class="gt">Draft by Raya</span><span class="meta">Renewal follow-up</span></div><div class="body">Hi Priya, I moved the signature to Dec 24 and attached the revised order form.</div></div>
  <div class="row"><button class="chip">${MARK}Move to Negotiation</button><button class="chip">${MARK}Close date Dec 24</button><span class="prov">${MARK}<span class="gt">Made by Raya</span></span></div>
  <div class="ask">${MARK}<span>Ask Raya about this pipeline</span></div>
  <div class="bar" style="background:var(--ai-gradient)"></div></div>`;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AI gradient v4.2</title>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--page:#F4F3F1}*{box-sizing:border-box}body{margin:0;background:var(--page);font-family:Manrope,system-ui,sans-serif;font-size:13px;color:#1D1B19}
.wrap{max-width:1400px;margin:0 auto;padding:24px 20px}h1{font-size:22px;margin:0 0 4px;font-weight:800}p{margin:0 0 14px;color:#5D5852}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pn{background:var(--background);color:var(--foreground);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:12px;border:1px solid var(--border)}
.lb{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted-foreground)}
.mk{width:12px;height:12px;flex:none}.gt{color:var(--ai-fg)}@supports (background-clip:text){.gt{background:var(--ai-gradient-text);-webkit-background-clip:text;background-clip:text;color:transparent}}
.card{border:var(--stroke-1,1px) solid transparent;border-radius:11px;overflow:hidden;background:linear-gradient(var(--card),var(--card)) padding-box,var(--ai-gradient) border-box}
.band{display:flex;align-items:center;gap:6px;padding:8px 11px;background:var(--ai-gradient-fill);font-weight:800;font-size:12.5px;border-bottom:1px solid var(--ai-border)}.band .mk{color:var(--ai-solid)}.meta{margin-left:auto;color:var(--muted-foreground);font-weight:600;font-size:11.5px}
.body{padding:10px 11px;line-height:1.5;color:var(--card-foreground)}
.row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.chip{font:inherit;font-size:12px;font-weight:700;display:inline-flex;gap:5px;align-items:center;border-radius:99px;padding:4px 11px 4px 9px;border:1px solid var(--ai-border);background:var(--ai-gradient-fill);color:var(--ai-fg)}.chip .mk{color:var(--ai-solid)}
.prov{display:inline-flex;gap:4px;align-items:center;font-size:12px;font-weight:800;padding:2px 8px 2px 6px;border-radius:6px;background:var(--ai-bg-subtle);box-shadow:inset 0 0 0 1px var(--ai-border)}.prov .mk{color:var(--ai-solid)}
.ask{display:flex;gap:8px;align-items:center;border:var(--stroke-1,1px) solid transparent;border-radius:12px;padding:11px 12px;background:linear-gradient(var(--card),var(--card)) padding-box,var(--ai-gradient) border-box;color:var(--foreground-placeholder)}.ask .mk{color:var(--ai-solid)}
.bar{height:10px;border-radius:99px}
</style></head><body><div class="wrap"><h1>AI gradient: v4 vs v4.2</h1><p>Same components, 1px strokes. v4.2: berry, violet, luminous blue, interpolated in OKLCH at 118 degrees; solids at the berry-violet bridge.</p>
<div class="grid">${panel(V.prev.light, 'Light, v4 (before)')}${panel(V.light, 'Light, v4.2 (new)')}${panel(V.prev.dark, 'Dark, v4 (before)')}${panel(V.dark, 'Dark, v4.2 (new)')}</div></div></body></html>`;
writeFileSync(join(HERE, 'ai-gradient-v42.html'), html);
console.log('wrote ai-gradient-v42.html');
