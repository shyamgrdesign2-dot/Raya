#!/usr/bin/env node
// Renders directions.html from directions.json (node build.mjs first).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nearestRef, CURRENT, fmtOklch, hexToOklch } from './detector.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const dirs = JSON.parse(readFileSync(join(HERE, 'directions.json'), 'utf8'));
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const RECOMMENDED = 'jamun';

const vars = (T) => Object.entries(T).filter(([k, v]) => typeof v === 'string').map(([k, v]) => `--${k}:${v}`).join(';');
const textOn = (hex) => (hexToOklch(hex)[0] > 0.62 ? '#1a1a1a' : '#ffffff');
const AI_MARK = `<svg class="aimark" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c.5 3.2 1.9 4.9 5.3 5.5v.1c-3.4.6-4.8 2.3-5.3 5.4h-.1C7.4 9.4 6 7.7 2.7 7.1V7C6 6.4 7.4 4.7 7.9 1.5z" fill="currentColor"/></svg>`;
const CHECK = `<svg viewBox="0 0 16 16" class="gl"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BANG = `<svg viewBox="0 0 16 16" class="gl"><path d="M8 3.5v5.5M8 11.6v.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const XX = `<svg viewBox="0 0 16 16" class="gl"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const INFO = `<svg viewBox="0 0 16 16" class="gl"><path d="M8 7.2v4.6M8 4.4v.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const SEND = `<svg viewBox="0 0 16 16" class="gl"><path d="M8 12.5v-9M4 7.5l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function mock(T, mode) {
  const bars = [62, 48, 36, 55, 30, 42, 24, 34];
  return `<div class="mock" style="${vars(T)}">
  <aside class="side">
    <div class="logo"><span class="logomark"></span>Raya</div>
    <div class="nav"><span class="ic"></span>Home</div>
    <div class="nav"><span class="ic"></span>Inbox<span class="count">9</span></div>
    <div class="nav on"><span class="ic"></span>Deals</div>
    <div class="nav"><span class="ic"></span>Renewals</div>
    <div class="navlabel">Teammates</div>
    <div class="nav"><span class="dot" style="background:var(--state-working)"></span>Pipeline agent<span class="st" style="color:var(--ai-fg)">Working</span></div>
    <div class="nav"><span class="dot" style="background:var(--state-needs-you)"></span>Renewals agent</div>
    <div class="nav"><span class="dot" style="background:var(--state-ready)"></span>CRM hygiene</div>
  </aside>
  <main class="main">
    <div class="ph"><div><div class="h">Deals</div><div class="sub">Q1 pipeline, India West</div></div>
      <div class="btns"><button class="b sec">Export</button><button class="b pri">Approve 3</button></div></div>
    <table class="tbl"><thead><tr><th>Company</th><th>Stage</th><th>Close date</th><th>Value</th></tr></thead><tbody>
      <tr><td>Kestrel Payments</td><td>Proposal</td><td class="aicell">Dec 10<span class="aidot"></span><div class="chip">${AI_MARK}<span>Suggested</span> <b>Dec 24</b></div></td><td>₹42L</td></tr>
      <tr class="sel"><td>Hevolve Data</td><td>Negotiation</td><td><span class="applied">Jan 08</span> <span style="color:var(--ai-fg)">${AI_MARK}</span></td><td>₹18L</td></tr>
      <tr><td>Northwind Cloud</td><td>Discovery</td><td>Feb 02</td><td>₹9L</td></tr>
    </tbody></table>
    <div class="row2">
      <div class="draft"><div class="band">${AI_MARK}<span>Draft by Raya</span><span class="bandmeta">Renewal follow-up</span></div>
        <div class="body">Hi Priya, thanks for the call. As agreed, I have moved the signature to Dec 24 and attached the revised order form.</div>
        <div class="foot"><button class="b pri sm">Accept</button><button class="b ghost sm">Edit</button><button class="b ghost sm">Reject</button></div></div>
      <div class="col">
        <div class="badges">
          <span class="bd" style="background:var(--success-soft);color:var(--success-soft-foreground);border-color:var(--success-line)">${CHECK}Approved</span>
          <span class="bd" style="background:var(--warning-soft);color:var(--warning-soft-foreground);border-color:var(--warning-line)">${BANG}Needs you</span>
          <span class="bd" style="background:var(--destructive-soft);color:var(--destructive-soft-foreground);border-color:var(--destructive-line)">${XX}Failed</span>
          <span class="bd" style="background:var(--info-soft);color:var(--info-soft-foreground);border-color:var(--info-line)">${INFO}Synced</span>
          <span class="bd" style="background:var(--ai-bg-subtle);color:var(--ai-fg);border-color:var(--ai-border)">${AI_MARK}Made by Raya</span>
        </div>
        <div class="states">
          ${[['ready', 'Ready'], ['working', 'Working'], ['needs-you', 'Needs you'], ['done', 'Done'], ['failed', 'Failed']].map(([k, l]) => `<span class="sx"><span class="dot" style="background:var(--state-${k})"></span>${l}</span>`).join('')}
          <span class="sx"><span class="dot hollow"></span>Paused</span>
        </div>
        <div class="fills"><button class="b sm" style="background:var(--destructive);color:var(--destructive-foreground)">Delete</button><button class="b sm" style="background:var(--warning);color:var(--warning-foreground)">Review</button><button class="b sm" style="background:var(--info);color:var(--info-foreground)">Sync</button><button class="b sm dis" disabled>Disabled</button><span class="focus">Focus</span></div>
        <div class="chart">${bars.map((h, i) => `<span style="height:${h}px;background:var(--chart-${i + 1})"></span>`).join('')}</div>
      </div>
    </div>
    <div class="ask"><span class="askmark">${AI_MARK}</span><span class="ph2">Ask Raya about this pipeline</span><span class="kbd">⌘K</span><span class="send">${SEND}</span></div>
  </main></div>`;
}

const sw = (hex, label, big = false) => `<div class="sw${big ? ' big' : ''}" style="background:${hex};color:${textOn(hex)}"><span>${label}</span><span>${hex.slice(1)}</span></div>`;

function rampBlock(d) {
  const names = { neutral: 'Neutral', green: 'Raya green', ai: `AI (${d.name})`, error: 'Error', warning: 'Warning', info: 'Info' };
  let h = '<div class="ramps">';
  for (const [k, label] of Object.entries(names)) h += `<div class="rrow"><div class="rl">${label}</div>${STEPS.map((s) => sw(d.ramps[k][s], s)).join('')}</div>`;
  h += `<div class="rrow"><div class="rl">Dark surfaces</div>${Object.entries(d.neutralDark).map(([k, v]) => sw(v, k)).join('')}</div>`;
  for (const [k, S] of Object.entries(d.darkSets)) h += `<div class="rrow"><div class="rl">${names[k]} dark</div>${Object.entries(S).map(([q, v]) => sw(v, q.replace('Hover', '+'))).join('')}</div>`;
  h += `<div class="rrow"><div class="rl">Chart light / dark</div>${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => sw(d.light[`chart-${i}`], i)).join('')}<span class="gap"></span>${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => sw(d.dark[`chart-${i}`], i)).join('')}</div>`;
  return h + '</div>';
}

function score(d) {
  const s = d.summary;
  const ramps = Object.entries(s.chromaticMin).map(([k, r]) => `<span>${k} <b>${r.d.toFixed(3)}</b></span>`).join('');
  const cvd = s.cvd.filter((r) => r.kind === 'solid' && r.type !== 'normal');
  const worst = cvd.reduce((m, r) => (!m || r.d < m.d ? r : m), null);
  return `<div class="score"><div><b>${s.contrastPairs - s.contrastFails.length}/${s.contrastPairs}</b> contrast pairs pass (WCAG 2.2 and APCA, both modes)</div>
  <div><b>${s.nearCopies.length}</b> chromatic near-copies (dE OK &lt; 0.04, ${s.nearCopies.map((n) => n.name).join(', ') || 'none'}); Raya green held at hue 150 (identity steps min ${s.identityMin.toFixed(3)})</div>
  <div>Worst CVD pair (solids): <b>${worst.pair}</b> ${worst.type} ${worst.mode} dE ${worst.d}</div>
  <div class="mins">Min dE OK per ramp: ${ramps}</div></div>`;
}

const currentRows = Object.entries(CURRENT).filter(([k]) => /violet|indigo|green-600|green-450|brand-legacy|red-700|amber-700|blue-700|neutral-500|neutral-900/.test(k)).map(([k, v]) => {
  const n = nearestRef(v);
  return `<div class="cur"><div class="pair"><span style="background:${v}"></span><span style="background:${n.hex}"></span></div><div><b>${k}</b> ${v}</div><div class="m">${n.set} ${n.name} ${n.hex}<br>dE ${n.d.toFixed(3)}</div></div>`;
}).join('');

const only = process.argv[2];
const list = only ? dirs.filter((d) => d.id === only) : dirs;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Raya colour directions</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--page:#F4F3F1;--ink:#1D1B19;--ink2:#5D5852;--line:#E2DFDA}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--page:#F4F3F1}}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink);font-family:Manrope,system-ui,sans-serif;font-size:13px;-webkit-font-smoothing:antialiased}
.wrap{max-width:1400px;margin:0 auto;padding:28px 20px 60px}
h1{font-size:28px;letter-spacing:-.02em;margin:0 0 4px;font-weight:800}h2{font-size:22px;margin:0;font-weight:800;letter-spacing:-.01em}
.lede{color:var(--ink2);max-width:860px;line-height:1.5;margin:0 0 18px}
.panel{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin-bottom:18px}
.curgrid{display:grid;grid-template-columns:repeat(6,1fr);gap:10px}.cur{font-size:11px;line-height:1.35}.cur .pair{display:flex;height:26px;border-radius:6px;overflow:hidden;margin-bottom:4px}.cur .pair span{flex:1}.cur .m{color:var(--ink2)}
.greens{display:flex;gap:10px;flex-wrap:wrap}.g{width:150px;font-size:11px;line-height:1.35}.g .s{height:44px;border-radius:8px;margin-bottom:4px;display:flex;align-items:flex-end;padding:6px 8px;color:#fff;font-weight:700}
.dir{margin:30px 0 10px}.dirhead{display:flex;align-items:baseline;gap:14px;margin-bottom:6px}.tag{color:var(--ink2);font-weight:600}.rec{background:#1D1B19;color:#fff;border-radius:99px;padding:3px 10px;font-size:11px;font-weight:700}
.story{max-width:980px;color:var(--ink2);line-height:1.5;margin:0 0 12px}
.pairmock{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ml{font-size:11px;font-weight:700;color:var(--ink2);text-transform:uppercase;letter-spacing:.06em;margin:0 0 6px}
.score{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;font-size:12px;color:var(--ink2);margin:10px 0}.score b{color:var(--ink)}.mins span{margin-right:10px;white-space:nowrap}
.ramps{display:flex;flex-direction:column;gap:3px;margin-top:10px}.rrow{display:flex;gap:3px;align-items:stretch}.rl{width:130px;font-size:11px;font-weight:700;color:var(--ink2);display:flex;align-items:center}
.sw{width:84px;height:34px;border-radius:5px;padding:3px 6px;display:flex;flex-direction:column;justify-content:space-between;font-size:9.5px;font-weight:600;line-height:1.1}.sw span:last-child{opacity:.8;font-weight:500}.gap{width:14px}
/* mock */
.mock{display:grid;grid-template-columns:168px 1fr;background:var(--background);color:var(--foreground);border-radius:14px;overflow:hidden;border:1px solid var(--border);font-size:12.5px;min-height:520px}
.side{background:var(--sidebar);border-right:1px solid var(--sidebar-border);padding:12px 8px;color:var(--sidebar-foreground)}
.logo{display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px;color:var(--foreground);padding:2px 8px 12px}.logomark{width:16px;height:16px;border-radius:5px;background:var(--brand)}
.nav{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:7px;font-weight:600;margin-bottom:1px;position:relative}.nav .ic{width:13px;height:13px;border-radius:4px;border:1.6px solid currentColor;opacity:.75}
.nav.on{background:var(--sidebar-accent);color:var(--sidebar-accent-foreground)}.nav.on .ic{border-color:var(--sidebar-accent-foreground);opacity:1}
.count{margin-left:auto;background:var(--ai-bg-subtle);color:var(--ai-fg);font-size:10.5px;font-weight:700;border-radius:99px;padding:0 6px;line-height:17px}
.navlabel{font-size:10.5px;font-weight:700;color:var(--muted-foreground);padding:12px 8px 4px;text-transform:uppercase;letter-spacing:.05em}
.st{margin-left:auto;font-size:10.5px;font-weight:700}.dot{width:8px;height:8px;border-radius:99px;display:inline-block;flex:none}.dot.hollow{border:1.8px solid var(--state-paused);background:transparent}
.main{padding:14px 16px;display:flex;flex-direction:column;gap:12px;min-width:0}
.ph{display:flex;justify-content:space-between;align-items:flex-start}.h{font-weight:800;font-size:17px;letter-spacing:-.01em}.sub{color:var(--muted-foreground);font-size:12px;margin-top:2px}
.btns{display:flex;gap:6px}.b{font:inherit;font-weight:700;border:1px solid transparent;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:12px}.b.sm{padding:4px 10px;font-size:11.5px}
.b.pri{background:var(--primary);color:var(--primary-foreground)}.b.sec{background:var(--card);color:var(--secondary-foreground);border-color:var(--border-strong)}.b.ghost{background:transparent;color:var(--foreground)}
.b.dis{background:var(--muted);color:var(--foreground-subtle);border-color:var(--border)}
.focus{display:inline-block;padding:4px 10px;border-radius:8px;border:1px solid var(--input);outline:2px solid var(--ring);outline-offset:2px;font-weight:600;font-size:11.5px;background:var(--card)}
.tbl{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--border);border-radius:10px;overflow:hidden;background:var(--card)}
.tbl th{background:var(--muted);color:var(--muted-foreground);font-size:11px;text-align:left;font-weight:700;padding:7px 10px;border-bottom:1px solid var(--border)}
.tbl td{padding:8px 10px;border-bottom:1px solid var(--border);color:var(--card-foreground);vertical-align:top}.tbl tr:last-child td{border-bottom:0}.tbl tr.sel td{background:var(--accent);color:var(--accent-foreground)}
.aicell{position:relative}.aidot{position:absolute;top:6px;right:6px;width:6px;height:6px;border-radius:9px;background:var(--ai-solid)}
.chip{display:inline-flex;align-items:center;gap:4px;margin-top:4px;background:var(--ai-bg-subtle);border:1px solid var(--ai-border);border-radius:6px;padding:1px 6px;font-size:11px}.chip span{color:var(--ai-fg);font-weight:700}.chip b{color:var(--foreground);font-weight:700}.chip .aimark{color:var(--ai-fg)}
.aimark{width:12px;height:12px;vertical-align:-2px}.applied{text-decoration:underline dotted var(--ai-solid) 1.5px;text-underline-offset:3px}
.row2{display:grid;grid-template-columns:1.05fr 1fr;gap:12px}
.draft{border:1px solid var(--ai-border);border-radius:10px;overflow:hidden;background:var(--card)}.band{background:var(--ai-bg-subtle);color:var(--ai-fg);font-weight:700;font-size:11.5px;display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px solid var(--ai-border)}.bandmeta{margin-left:auto;color:var(--muted-foreground);font-weight:600}
.draft .body{padding:9px 10px;line-height:1.5;color:var(--card-foreground)}.draft .foot{display:flex;gap:4px;padding:0 10px 10px}
.col{display:flex;flex-direction:column;gap:9px}.badges{display:flex;flex-wrap:wrap;gap:5px}.bd{display:inline-flex;align-items:center;gap:4px;border:1px solid;border-radius:99px;padding:1px 8px 1px 5px;font-size:11px;font-weight:700}.gl{width:12px;height:12px}
.states{display:flex;flex-wrap:wrap;gap:4px 10px;color:var(--muted-foreground);font-size:11px;font-weight:600}.sx{display:inline-flex;align-items:center;gap:5px}
.fills{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.chart{display:flex;align-items:flex-end;gap:5px;height:66px;padding:6px 8px 0;border:1px solid var(--border);border-radius:10px;background:var(--card)}.chart span{flex:1;border-radius:3px 3px 0 0}
.ask{display:flex;align-items:center;gap:8px;border:1.5px solid transparent;border-radius:12px;padding:9px 10px;background:linear-gradient(var(--card),var(--card)) padding-box,var(--ai-gradient) border-box;box-shadow:0 0 0 3px color-mix(in oklch,var(--ai-ring) 14%,transparent)}
.askmark{color:var(--ai-fg)}.ph2{color:var(--muted-foreground);flex:1}.kbd{font-size:10.5px;color:var(--muted-foreground);border:1px solid var(--border);border-radius:5px;padding:0 5px}.send{width:24px;height:24px;border-radius:7px;background:var(--primary);color:var(--primary-foreground);display:grid;place-items:center}
@media (max-width:900px){.pairmock{grid-template-columns:1fr}.curgrid{grid-template-columns:repeat(2,1fr)}.mock{grid-template-columns:1fr}.side{display:none}.ramps{overflow-x:auto}}
</style></head><body><div class="wrap">
${only ? '' : `<h1>Raya colour directions</h1>
<p class="lede">Three complete systems built in OKLCH, each with its own light and dark tokens, checked for WCAG 2.2 and APCA contrast on every surface, colour-vision separation, and distance from ${'1,353'} colours that AI coding agents copy by default (Tailwind v3 and v4, shadcn/ui, Radix, Untitled UI, Material 3, Geist, Linear, Stripe, Anthropic, OpenAI, GitHub, Bootstrap). Raya green is shared and held at its identity hue.</p>
<div class="panel"><div class="ml">Why change: the current proposal, next to its nearest reference (left half ours, right half theirs). 67 of 67 colours are near-copies; 31 are exact Untitled UI values.</div><div class="curgrid">${currentRows}</div></div>
<div class="panel"><div class="ml">Raya green: identity held, not moved to the free pocket</div><div class="greens">
${[['#05A64D', 'Legacy brand #05A64D', 'Tailwind green-600 dE 0.008'], ['#0A7A45', 'Plan fill #0A7A45', 'Untitled success-700 dE 0.004'], [dirs[0].ramps.green[500], `New mark ${dirs[0].ramps.green[500]}`, 'hue 150, dE 0.031'], [dirs[0].light.primary, `New fill ${dirs[0].light.primary}`, 'hue 150, white 6.6:1'], ['#1CB43C', 'Rejected #1CB43C', 'clears 0.04, hue 145'], ['#178A00', 'Rejected #178A00', 'clears 0.04 but reads lime']].map(([c, t, n]) => `<div class="g"><div class="s" style="background:${c}">Approve</div><b>${t}</b><br><span style="color:var(--ink2)">${n}</span></div>`).join('')}
</div></div>`}
${list.map((d) => `<section class="dir" id="${d.id}"><div class="dirhead"><h2>${d.name}</h2><span class="tag">${d.tagline}</span>${d.id === RECOMMENDED ? '<span class="rec">Recommended</span>' : ''}</div>
<p class="story">${d.story}</p>
<div class="pairmock"><div><div class="ml">Light</div>${mock(d.light, 'light')}</div><div><div class="ml">Dark</div>${mock(d.dark, 'dark')}</div></div>
${score(d)}
${rampBlock(d)}
</section>`).join('')}
</div></body></html>`;
writeFileSync(join(HERE, only ? `directions-${only}.html` : 'directions.html'), html);
console.log('wrote', only ? `directions-${only}.html` : 'directions.html');
