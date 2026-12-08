#!/usr/bin/env node
// Renders directions-v4.html from directions-v4.json (node build-v4.mjs first).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hexToOklch } from './detector.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const V = JSON.parse(readFileSync(join(HERE, 'directions-v4.json'), 'utf8'));
const vars = (T) => Object.entries(T).filter(([, v]) => typeof v === 'string').map(([k, v]) => `--${k}:${v}`).join(';');
const textOn = (hex) => (hexToOklch(hex)[0] > 0.62 ? '#1a1a1a' : '#ffffff');
const MARK = `<svg class="mk" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c.5 3.2 1.9 4.9 5.3 5.5v.1c-3.4.6-4.8 2.3-5.3 5.4h-.1C7.4 9.4 6 7.7 2.7 7.1V7C6 6.4 7.4 4.7 7.9 1.5z" fill="currentColor"/></svg>`;
const G = { check: 'M3.5 8.5l3 3 6-7', bang: 'M8 3.5v5.5M8 11.6v.4', x: 'M4.5 4.5l7 7M11.5 4.5l-7 7', info: 'M8 7.2v4.6M8 4.4v.4', up: 'M8 12.5v-9M4 7.5l4-4 4 4' };
const ic = (k) => `<svg viewBox="0 0 16 16" class="gl"><path d="${G[k]}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const toast = (k, title, body, glyph) => `<div class="toast"><span class="tic" style="background:var(--toast-${k}-icon);color:var(--toast)">${ic(glyph)}</span><div><b>${title}</b> <span>${body}</span></div><span class="undo">Undo</span></div>`;

function mock(T) {
  return `<div class="mock" style="${vars(T)}">
  <aside class="side">
    <div class="logo"><span class="logomark"></span>Raya</div>
    <div class="nav"><span class="ic"></span>Home</div>
    <div class="nav"><span class="ic"></span>Inbox<span class="count">9</span></div>
    <div class="nav on"><span class="ic"></span>Deals</div>
    <div class="navlabel">Teammates</div>
    <div class="nav"><span class="working"></span>Pipeline agent<span class="st gt">Working</span></div>
    <div class="nav"><span class="dot" style="background:var(--state-needs-you)"></span>Renewals agent</div>
    <div class="nav"><span class="dot" style="background:var(--state-ready)"></span>CRM hygiene</div>
    <div class="nav"><span class="dot" style="background:var(--state-failed)"></span>Enrichment</div>
  </aside>
  <main class="main">
    <div class="ph"><div><div class="h">Deals</div><div class="sub">Q1 pipeline, India West</div></div>
      <div class="btns"><button class="b aiact">${MARK}<span>Draft with Raya</span></button><button class="b sec">Export</button><button class="b pri">Approve 3</button></div></div>
    <div class="chips"><span class="lbl">Raya suggests</span>
      <button class="aichip">${MARK}Move Kestrel to Negotiation</button><button class="aichip">${MARK}Close date Dec 24</button><button class="aichip">${MARK}Add Priya as champion</button></div>
    <table class="tbl"><thead><tr><th>Company</th><th>Stage</th><th>Close date</th><th>Value</th><th>Source</th></tr></thead><tbody>
      <tr><td>Kestrel Payments</td><td>Proposal</td><td class="aicell">Dec 10<span class="aidot"></span></td><td>₹42L</td><td><span class="prov">${MARK}<span class="gt">Made by Raya</span></span></td></tr>
      <tr class="sel"><td>Hevolve Data</td><td>Negotiation</td><td><span class="applied">Jan 08</span></td><td>₹18L</td><td><span class="tonal">Imported</span></td></tr>
      <tr class="hov"><td>Northwind Cloud <span class="meta">· edited 2h ago</span></td><td>Discovery</td><td>Feb 02</td><td>₹9L</td><td><span class="muted">You</span></td></tr>
    </tbody></table>
    <div class="row2">
      <div class="aicard"><div class="band">${MARK}<span class="gt">Draft by Raya</span><span class="bandmeta">Renewal follow-up</span></div>
        <div class="body">Hi Priya, thanks for the call. As agreed, I have moved the signature to Dec 24 and attached the revised order form.</div>
        <div class="foot"><button class="b pri sm">Accept</button><button class="b ghost sm">Edit</button><button class="b ghost sm">Reject</button></div></div>
      <div class="col">
        <div class="badges">
          <span class="bd" style="background:var(--success-soft);color:var(--success-soft-foreground);border-color:var(--success-line)">${ic('check')}Approved</span>
          <span class="bd" style="background:var(--warning-soft);color:var(--warning-soft-foreground);border-color:var(--warning-line)">${ic('bang')}Needs you</span>
          <span class="bd" style="background:var(--destructive-soft);color:var(--destructive-soft-foreground);border-color:var(--destructive-line)">${ic('x')}Sync failed</span>
          <span class="bd" style="background:var(--info-soft);color:var(--info-soft-foreground);border-color:var(--info-line)">${ic('info')}3 new fields</span>
        </div>
        <div class="fills"><button class="b sm" style="background:var(--success);color:var(--success-foreground)">Mark won</button><button class="b sm" style="background:var(--warning);color:var(--warning-foreground)">Review</button><button class="b sm" style="background:var(--info);color:var(--info-foreground)">Learn more</button><button class="b sm aifill">${MARK}Apply 3</button><button class="b sm" style="background:var(--destructive);color:var(--destructive-foreground)">Delete</button><span class="focus">Focus</span><button class="b sm disabled" disabled>Disabled</button></div>
        </div></div>
    <div class="toasts">
          ${toast('success', 'Close date updated', 'Raya suggested, approved by you', 'check')}
          ${toast('warning', 'Renewal needs you', 'Northwind replied with a question', 'bang')}
          ${toast('destructive', 'Sync failed', 'Salesforce rejected 2 fields', 'x')}
          ${toast('info', 'Import running', '1,240 of 3,000 contacts', 'info')}
    </div>
    <div class="ask"><span class="askmark">${MARK}</span><span class="ph2">Ask Raya about this pipeline</span><span class="kbd">⌘K</span><span class="send">${ic('up')}</span></div>
  </main></div>`;
}
const sw = (hex, label) => `<div class="sw" style="background:${hex};color:${textOn(hex)}"><span>${label}</span><span>${hex.slice(1)}</span></div>`;
const L = V.light, D = V.dark;
const gradRow = (label, css, note) => `<div class="grow"><div class="gbar" style="background:${css}"></div><div><b>${label}</b><br><code>${css}</code>${note ? `<br><span class="note">${note}</span>` : ''}</div></div>`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Raya v4 palette</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--page:#F4F3F1;--ink:#1D1B19;--ink2:#5D5852;--line:#E2DFDA}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--page:#F4F3F1}}
:root[data-theme="dark"]{--page:#F4F3F1}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink);font-family:Manrope,system-ui,sans-serif;font-size:13px;-webkit-font-smoothing:antialiased}
.wrap{max-width:1400px;margin:0 auto;padding:28px 20px 60px}h1{font-size:28px;letter-spacing:-.02em;margin:0 0 4px;font-weight:800}
.lede{color:var(--ink2);max-width:980px;line-height:1.5;margin:0 0 16px}.ml{font-size:11px;font-weight:700;color:var(--ink2);text-transform:uppercase;letter-spacing:.06em;margin:0 0 6px}
.pairmock{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.panel{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:16px 0}
.grow{display:grid;grid-template-columns:260px 1fr;gap:12px;align-items:center;margin:6px 0;font-size:11.5px}.gbar{height:30px;border-radius:8px}.grow code{font-size:10.5px;color:var(--ink2)}.note{color:var(--ink2)}
.ramps{display:flex;flex-direction:column;gap:3px}.rrow{display:flex;gap:3px}.rl{width:150px;font-size:11px;font-weight:700;color:var(--ink2);display:flex;align-items:center}
.sw{width:86px;height:34px;border-radius:5px;padding:3px 6px;display:flex;flex-direction:column;justify-content:space-between;font-size:9.5px;font-weight:600;line-height:1.1}
/* mock */
.mock{display:grid;grid-template-columns:160px 1fr;background:var(--background);color:var(--foreground);border-radius:14px;overflow:hidden;border:1px solid var(--border);font-size:12.5px}
.side{background:var(--sidebar);border-right:1px solid var(--sidebar-border);padding:12px 8px;color:var(--sidebar-foreground)}
.logo{display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px;color:var(--heading);padding:2px 8px 12px}.logomark{width:16px;height:16px;border-radius:5px;background:var(--brand)}
.nav{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:7px;font-weight:600;margin-bottom:1px}.nav .ic{width:13px;height:13px;border-radius:4px;border:1.6px solid currentColor;opacity:.75}
.nav.on{background:var(--sidebar-accent);color:var(--sidebar-accent-foreground)}.nav.hv{background:var(--accent)}
.count{margin-left:auto;background:var(--ai-gradient-fill);color:var(--ai-fg);font-size:10.5px;font-weight:800;border-radius:99px;padding:0 6px;line-height:17px;box-shadow:inset 0 0 0 1px var(--ai-border)}
.navlabel{font-size:10.5px;font-weight:700;color:var(--muted-foreground);padding:12px 8px 4px;text-transform:uppercase;letter-spacing:.05em}
.st{margin-left:auto;font-size:10.5px;font-weight:800}.dot{width:8px;height:8px;border-radius:99px;flex:none}
.working{width:10px;height:10px;border-radius:99px;flex:none;background:conic-gradient(from 200deg,var(--ai-gradient-stop-1,transparent),var(--ai-solid));-webkit-mask:radial-gradient(circle,transparent 2.2px,#000 2.6px);mask:radial-gradient(circle,transparent 2.2px,#000 2.6px);background:var(--ai-gradient)}
.gt{color:var(--ai-fg)}
@supports (background-clip:text){.gt{background:var(--ai-gradient-text);-webkit-background-clip:text;background-clip:text;color:transparent}}
.main{padding:14px 16px;display:flex;flex-direction:column;gap:11px;min-width:0}
.ph{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.h{font-weight:800;font-size:17px;color:var(--heading)}.sub{color:var(--muted-foreground);font-size:12px;margin-top:2px}
.btns{display:flex;gap:6px}.b{font:inherit;font-weight:700;border:1px solid transparent;border-radius:8px;padding:6px 11px;cursor:pointer;font-size:12px;display:inline-flex;align-items:center;gap:5px}.b.sm{padding:4px 9px;font-size:11.5px}
.b.pri{background:var(--primary);color:var(--primary-foreground)}.b.sec{background:var(--card);color:var(--secondary-foreground);border-color:var(--border-strong)}.b.ghost{background:transparent;color:var(--foreground)}
.b.destr{background:var(--destructive);color:var(--destructive-foreground);margin-left:auto}
.aiact{border:1.5px solid transparent;background:linear-gradient(var(--card),var(--card)) padding-box,var(--ai-gradient) border-box;color:var(--ai-fg)}.aiact .mk{color:var(--ai-solid)}
.aifill{background:var(--ai-fill);color:var(--ai-on-fill)}
.mk{width:12px;height:12px;flex:none}.gl{width:12px;height:12px;flex:none}
.chips{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.lbl{font-size:11px;font-weight:700;color:var(--muted-foreground)}
.aichip{font:inherit;font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;gap:5px;border-radius:99px;padding:3px 10px 3px 8px;border:1px solid var(--ai-border);background:var(--ai-gradient-fill);color:var(--ai-fg);cursor:pointer}.aichip .mk{color:var(--ai-solid)}
.tbl{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--border);border-radius:10px;overflow:hidden;background:var(--card)}
.tbl th{background:var(--muted);color:var(--muted-foreground);font-size:11px;text-align:left;font-weight:700;padding:6px 10px;border-bottom:1px solid var(--border)}
.tbl td{padding:7px 10px;border-bottom:1px solid var(--border);color:var(--card-foreground)}.tbl tr:last-child td{border-bottom:0}.tbl tr.sel td{background:var(--selected);color:var(--selected-foreground)}.tbl tr.hov td{background:var(--accent)}.meta{color:var(--foreground-tertiary);font-size:11px}.tonal{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;padding:1px 7px;border-radius:6px;background:var(--muted);border:1px solid var(--muted-line);color:var(--secondary-foreground)}.b.disabled{background:var(--disabled);color:var(--foreground-subtle)}
.aicell{position:relative}.aidot{position:absolute;top:6px;right:6px;width:6px;height:6px;border-radius:9px;background:var(--ai-solid)}.applied{text-decoration:underline dotted var(--ai-solid) 1.5px;text-underline-offset:3px}.muted{color:var(--muted-foreground)}
.prov{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:800;padding:1px 7px 1px 5px;border-radius:6px;background:var(--ai-bg-subtle);box-shadow:inset 0 0 0 1px var(--ai-border)}.prov .mk{color:var(--ai-solid)}
.row2{display:grid;grid-template-columns:1fr 1.08fr;gap:12px}
.aicard{border:1.5px solid transparent;border-radius:11px;overflow:hidden;background:linear-gradient(var(--card),var(--card)) padding-box,var(--ai-gradient) border-box}
.band{background:var(--ai-gradient-fill);font-weight:800;font-size:11.5px;display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px solid var(--ai-border)}.band .mk{color:var(--ai-solid)}.bandmeta{margin-left:auto;color:var(--muted-foreground);font-weight:600}
.aicard .body{padding:9px 10px;line-height:1.5}.aicard .foot{display:flex;gap:4px;padding:0 10px 10px}
.col{display:flex;flex-direction:column;gap:8px}.badges{display:flex;flex-wrap:wrap;gap:5px}.bd{display:inline-flex;align-items:center;gap:4px;border:1px solid;border-radius:99px;padding:1px 8px 1px 5px;font-size:11px;font-weight:700}
.fills{display:flex;gap:5px;align-items:center;flex-wrap:wrap}
.focus{display:inline-block;padding:3px 9px;border-radius:8px;border:1px solid var(--input);outline:2px solid var(--ring);outline-offset:2px;font-weight:600;font-size:11.5px;background:var(--card)}
.toasts{display:grid;grid-template-columns:1fr 1fr;gap:6px}.toast{display:flex;align-items:center;gap:8px;border-radius:9px;padding:7px 10px;font-size:11.5px;line-height:1.3;background:var(--toast);color:var(--toast-foreground);border:1px solid var(--toast-border)}.toast b{font-weight:800}.toast span{opacity:.86}
.tic{width:18px;height:18px;border-radius:99px;display:grid;place-items:center;flex:none}.tic .gl{width:11px;height:11px}.undo{margin-left:auto;font-weight:800;opacity:1!important;text-decoration:underline;text-underline-offset:2px}
.ask{display:flex;align-items:center;gap:8px;border:1.5px solid transparent;border-radius:12px;padding:9px 10px;background:linear-gradient(var(--card),var(--card)) padding-box,var(--ai-gradient) border-box;box-shadow:0 0 0 3px color-mix(in oklch,var(--ai-ring) 14%,transparent)}
.askmark{color:var(--ai-solid)}.ph2{color:var(--foreground-placeholder);flex:1}.kbd{font-size:10.5px;color:var(--muted-foreground);border:1px solid var(--border);border-radius:5px;padding:0 5px}.send{width:24px;height:24px;border-radius:7px;background:var(--primary);color:var(--primary-foreground);display:grid;place-items:center}
@media (max-width:900px){.pairmock{grid-template-columns:1fr}.mock{grid-template-columns:1fr}.side{display:none}.ramps{overflow-x:auto}.grow{grid-template-columns:1fr}}
</style></head><body><div class="wrap">
<h1>Raya v4</h1>
<p class="lede">Light mode unchanged: cool slate neutrals, page canvas slate-50, white cards, slate-100 tonal chips. Dark mode is now achromatic neutral black (chroma 0): page #0A0A0A, cards and popovers #171717, hover #262626, selected #2E2E2E, sidebar #0E0E0E, edges in translucent white (10% borders, 15% inputs) with solid twins, text #FAFAFA / #E5E5E5 / #A1A1A1. Raya green, the AI gradient and the semantic ramps are unchanged. ${V.rows} pairs checked in both modes (WCAG 2.2 and APCA): ${V.fails.length} fail; ${V.ruled} use the ruled muted text #A1A1A1, which passes WCAG AA but sits at APCA Lc 47 to 51.</p>
<div class="pairmock"><div><div class="ml">Light</div>${mock(L)}</div><div><div class="ml">Dark</div>${mock(D)}</div></div>
<div class="panel"><div class="ml">AI gradient: reference vs Raya</div>
${gradRow('Reference AI gradient (not used)', 'linear-gradient(91deg, #d565ea 3.04%, #673aac 66.74%, #1a1994 130.45%)', 'pink, violet, indigo; sRGB; 91deg; last stop outside the box')}
${gradRow('Raya --ai-gradient, light', L['ai-gradient'], 'strokes: Ask composer, AI card, AI action button. Every stop 3:1 and Lc 45 on every surface')}
${gradRow('Raya --ai-gradient-text, light', L['ai-gradient-text'], 'short labels only, 12px/700 and up; every stop 4.5:1 and Lc 60; solid fallback --ai-fg')}
${gradRow('Raya --ai-gradient-fill, light', L['ai-gradient-fill'], 'chip and band wash; --ai-fg text passes on every stop')}
${gradRow('Raya --ai-gradient, dark', D['ai-gradient'], '')}
${gradRow('Raya --ai-gradient-text, dark', D['ai-gradient-text'], '')}
${gradRow('Raya --ai-gradient-fill, dark', D['ai-gradient-fill'], '')}
</div>
<div class="panel"><div class="ml">Neutrals: light slate and achromatic dark</div><div class="ramps">
<div class="rrow"><div class="rl">Slate, light</div>${Object.entries(V.slate).map(([s, h]) => sw(h, s)).join('')}</div>
<div class="rrow"><div class="rl">Dark 1</div>${Object.entries(V.slateDark).slice(0, 8).map(([s, h]) => sw(h, s.replace('d-', ''))).join('')}</div>
<div class="rrow"><div class="rl">Dark 2</div>${Object.entries(V.slateDark).slice(8).map(([s, h]) => sw(h, s.replace('d-', ''))).join('')}</div>
</div><div class="ml" style="margin-top:12px">Semantic ramps and dark sets</div><div class="ramps">
${[['Success', V.tess.success], ['Warning', V.tess.warning], ['Error', V.tess.error], ['Info', V.tess.blue]].map(([l, r]) => `<div class="rrow"><div class="rl">${l}</div>${Object.entries(r).map(([s, h]) => sw(h, s)).join('')}</div>`).join('')}
${Object.entries(V.dark_sets).map(([k, d]) => `<div class="rrow"><div class="rl">${k} dark</div>${Object.entries(d).map(([q, h]) => sw(h, q.replace('Hover', '+'))).join('')}</div>`).join('')}
<div class="rrow"><div class="rl">AI light</div>${['fg', 'solid', 'fill', 'fillHover', 'subtle', 'subtleHover', 'border'].map((k) => sw(V.ai.light[k], k.replace('Hover', '+'))).join('')}</div>
<div class="rrow"><div class="rl">AI dark</div>${['fg', 'solid', 'fill', 'fillHover', 'subtle', 'subtleHover', 'border'].map((k) => sw(V.ai.dark[k], k.replace('Hover', '+'))).join('')}</div>
</div></div>
</div></body></html>`;
writeFileSync(join(HERE, 'directions-v4.html'), html);
console.log('wrote directions-v4.html');
