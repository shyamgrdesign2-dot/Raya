import fs from 'fs'
import {T,ratio,lc,R} from './tokens.mjs'
import A from './matrix.mjs'; import B from './matrix2.mjs'
const ALL=[...A,...B]
const STATES=[['default','Default'],['hover','Hover'],['pressed','Pressed'],['focus','Focus-visible'],['selected','Selected or active'],['disabled','Disabled'],['loading','Loading or working'],['success','Success or applied'],['warning','Warning or needs-you'],['error','Error'],['ai','AI-proposed'],['edited','Human-edited'],['readonly','Read-only']]
const hx=(n,m)=>{const v=T[n][m].hex; return v.includes('gradient')?'gradient':v}
const cell=n=>{ if(!n) return 'none'; if(n==='ring') return '`ring` 2px, 2px offset<br>'+hx('ring','l')+' / '+hx('ring','d'); const t=T[n]; if(!t) return n; if(t.l.hex.includes('gradient')) return '`'+n+'`<br>3 stops'; return '`'+n+'`<br>'+t.l.hex+' / '+t.d.hex }
const f=x=>x==null?'':(x>=10?x.toFixed(1):x.toFixed(2))
let pairs=0
function row(c,r){
  const under=r.bg||c.on
  let txt='n/a', non='n/a'
  if(r.tx){ const l=ratio(r.tx,under,'l'), d=ratio(r.tx,under,'d'); pairs+=2; const ex=r.tx==='fg-subtle'?' (disabled, exempt)':''; txt=`${f(l)} / ${f(d)}<br>Lc ${lc(r.tx,under,'l').toFixed(0)} / ${lc(r.tx,under,'d').toFixed(0)}${ex}` }
  const parts=[]
  if(r.ic){ const base=r.el||under; parts.push(`icon ${f(ratio(r.ic,base,'l'))} / ${f(ratio(r.ic,base,'d'))}`); pairs+=2 }
  const b=r.bd||r.el||r.bg
  if(b){ const l=ratio(b,c.on,'l'), d=ratio(b,c.on,'d'); pairs+=2; parts.push(`${r.br===3?'edge':'deco'} ${f(l)} / ${f(d)}`) }
  if(parts.length) non=parts.join('<br>')
  const icon = r.el ? (r.ic? cell(r.ic)+'<br>on '+cell(r.el) : cell(r.el)) : cell(r.ic)
  return `| ${r.s} | ${cell(r.bg)} | ${cell(r.bd)} | ${cell(r.tx)} | ${icon} | ${txt} | ${non} | ${r.why} |`
}
let out=[]
for(const c of ALL){
  out.push(`### ${c.id}. ${c.name}`,'',`Sits on \`${c.on}\` (${T[c.on].l.hex} / ${T[c.on].d.hex}).`,'')
  out.push('| State | Background | Border or stroke | Text | Icon, mark or indicator | Text WCAG L / D, APCA Lc | Non-text L / D | Why |','|---|---|---|---|---|---|---|---|')
  for(const r of c.rows) out.push(row(c,r))
  const cov=STATES.map(([k,lab])=>{ const rs=c.rows.filter(r=>r.k.includes(k)).map(r=>r.s); if(rs.length) return `${lab}: ${rs.join(', ')}`; const why=(c.na||{})[k]; return `${lab}: not applicable (${why||'no such state'})` })
  out.push('',`Coverage: ${cov.join('. ')}.`,'')
}
// ramp table
let ramp=['| Token | Role | Light: source | Light | Dark: source | Dark |','|---|---|---|---|---|---|']
const roleDesc={subtle:'wash: banners, row tints, header bands, tonal button rest',soft:'chip and tag fill, tonal hover',
 'soft-hover':'chip hover, icon button pressed (text only on neutral, brand, ai, warning)',line:'tag stroke, hairlines in hue (decorative)',edge:'interactive boundary, at least 3:1 on card and canvas',wash:'AI gradient fill (AI chips, AI band)',solid:'dots, glyphs, rings, at least 3:1',fg:'text in hue, at least 4.5:1 on subtle, soft and card','fg-grad':'AI gradient text, 12px/700 and up',fill:'solid control fill','fill-hover':'solid control hover','on-fill':'text and glyph on fill'}
for(const [h,roles] of Object.entries(R)) for(const r of Object.keys(roles)){ const n=`tone-${h}-${r}`, t=T[n]; ramp.push(`| \`--${n}\` | ${roleDesc[r]} | \`${t.l.src}\` | ${t.l.hex.includes('gradient')?'`'+t.l.hex+'`':t.l.hex} | \`${t.d.src}\` | ${t.d.hex.includes('gradient')?'`'+t.d.hex+'`':t.d.hex} |`) }
for(const n of ['src-meeting-subtle','src-meeting-line','src-meeting-fg','src-file-subtle','src-file-line','src-file-fg']){ const t=T[n]; ramp.push(`| \`--${n}\` | citation tint | \`${t.l.src}\` | ${t.l.hex} | \`${t.d.src}\` | ${t.d.hex} |`) }
// proof table
let proof=['| Hue | fg on card | fg on subtle | fg on soft | solid on card | edge on card | on-fill on fill | fill on card |','|---|---|---|---|---|---|---|---|']
const pr=(a,b)=>`${f(ratio(a,b,'l'))} / ${f(ratio(a,b,'d'))}`
for(const h of Object.keys(R)){ const p=`tone-${h}-`; proof.push(`| ${h} | ${pr(p+'fg','chat-card')} | ${pr(p+'fg',p+'subtle')} | ${pr(p+'fg',p+'soft')} | ${pr(p+'solid','chat-card')} | ${pr(p+'edge','chat-card')} | ${pr(p+'on-fill',p+'fill')} | ${pr(p+'fill','chat-card')} |`); pairs+=14 }
// css block
let css=[':root {']
const allNames=Object.keys(T).filter(n=>n.startsWith('tone-')||n.startsWith('src-'))
for(const n of allNames) css.push(`  --${n}: ${T[n].l.src.startsWith('--')?'var('+T[n].l.src+')':T[n].l.src};`)
css.push('}','.dark, :root[data-theme="dark"] {')
for(const n of allNames){ const s=T[n].d.src, l=T[n].l.src; if(s!==l) css.push(`  --${n}: ${s.startsWith('--')?'var('+s+')':s};`) }
css.push('}')
fs.writeFileSync('gen-matrix.md',out.join('\n')); fs.writeFileSync('gen-ramp.md',ramp.join('\n')); fs.writeFileSync('gen-proof.md',proof.join('\n')); fs.writeFileSync('gen-css.css',css.join('\n'))
console.log('components',ALL.length,'rows',ALL.reduce((a,c)=>a+c.rows.length,0),'pairs',pairs)
