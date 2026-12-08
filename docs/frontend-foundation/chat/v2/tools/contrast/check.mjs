import {T,ratio,lc} from './tokens.mjs'
import A from './matrix.mjs'; import B from './matrix2.mjs'
const ALL=[...A,...B]; let fails=[]
for(const c of ALL) for(const r of c.rows){
  const under = r.bg||c.on
  for (const m of ['l','d']){
    if(r.tx && r.tx!=='fg-subtle'){ const v=ratio(r.tx,under,m); if(v<4.5) fails.push(`${c.id} ${r.s} text ${m} ${v.toFixed(2)} (${r.tx} on ${under})`) }
    if(r.ic && r.ic!=='fg-subtle'){ const v=ratio(r.ic,r.el||under,m); if(v<3) fails.push(`${c.id} ${r.s} icon ${m} ${v.toFixed(2)} (${r.ic} on ${under})`) }
    if(r.br===3){ const b=r.bd||r.el||r.bg; const v=ratio(b,c.on,m); if(v<3) fails.push(`${c.id} ${r.s} boundary ${m} ${v.toFixed(2)} (${b} on ${c.on})`) }
  }
}
console.log(fails.join('\n')||'no fails', fails.length)
if (fails.length) process.exitCode = 1
