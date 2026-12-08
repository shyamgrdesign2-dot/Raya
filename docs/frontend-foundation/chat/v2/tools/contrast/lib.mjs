import fs from 'fs'
const css = fs.readFileSync(new URL('../../../../color/palette.css', import.meta.url),'utf8').split('/* Engines without')[0]
// split blocks
const blocks = css.split(/\n(?=:root|\.dark)/)
export const prim = {}, light = {}, dark = {}
let i = 0
for (const m of css.matchAll(/(:root|\.dark, :root\[data-theme="dark"\])\s*\{([\s\S]*?)\n\}/g)) {
  const body = m[2]
  const target = m[1].startsWith('.dark') ? dark : (i++ === 0 ? prim : light)
  for (const d of body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) target[d[1]] = d[2].trim()
}
// resolve primitives into light for convenience
export function hexToRgb(h){h=h.replace('#','');return [0,2,4].map(k=>parseInt(h.slice(k,k+2),16))}
export function rgbToHex(r){return '#'+r.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('').toUpperCase()}
function lin(c){c/=255;return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4)}
export function lum(h){const [r,g,b]=hexToRgb(h).map(lin);return 0.2126*r+0.7152*g+0.0722*b}
export function cr(a,b){const A=lum(a),B=lum(b);const [hi,lo]=A>B?[A,B]:[B,A];return (hi+0.05)/(lo+0.05)}
// APCA-W3 0.0.98G-4g
export function apca(txt,bg){
  const sRGBtrc=2.4, Rco=0.2126729,Gco=0.7151522,Bco=0.0721750
  const Y=h=>{const [r,g,b]=hexToRgb(h).map(v=>Math.pow(v/255,sRGBtrc));return Rco*r+Gco*g+Bco*b}
  let Yt=Y(txt),Yb=Y(bg)
  const blkThrs=0.022,blkClmp=1.414
  Yt=Yt>blkThrs?Yt:Yt+Math.pow(blkThrs-Yt,blkClmp)
  Yb=Yb>blkThrs?Yb:Yb+Math.pow(blkThrs-Yb,blkClmp)
  let S
  if(Yb>Yt){S=(Math.pow(Yb,0.56)-Math.pow(Yt,0.57))*1.14; S = S<0.1?0:S-0.027}
  else {S=(Math.pow(Yb,0.65)-Math.pow(Yt,0.62))*1.14; S = S>-0.1?0:S+0.027}
  return Math.abs(S*100)
}
export function mix(a,b,p){const A=hexToRgb(a),B=hexToRgb(b);return rgbToHex(A.map((v,k)=>v*p+B[k]*(1-p)))}
export function stops(v){return [...v.matchAll(/#[0-9A-Fa-f]{6}/g)].map(x=>x[0].toUpperCase())}
