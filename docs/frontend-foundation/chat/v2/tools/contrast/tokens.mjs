import {prim,light,dark,cr,apca,mix,stops} from './lib.mjs'
const L=n=>{const v=light[n]??prim[n]; if(!v) throw new Error('L missing '+n); return v}
const D=n=>{const v=dark[n]??prim[n]; if(!v) throw new Error('D missing '+n); return v}
// token: name -> {l:{src,hex}, d:{src,hex}, grad?:true}
export const T={}
function def(name, ls, ds){ // ls/ds: palette token name, or {mix:[a,b,p], label}
  const res=(s,get)=>{ if(typeof s==='object'){ const a=get(s.mix[0]).startsWith('#')?get(s.mix[0]):s.mix[0]; const b=get(s.mix[1]); return {src:`color-mix(in srgb, var(--${s.mix[0]}) ${Math.round(s.mix[2]*100)}%, var(--${s.mix[1]}))`, hex:mix(a,b,s.mix[2])} }
    const v=get(s); return {src:'--'+s, hex:v} }
  T[name]={l:res(ls,L), d:res(ds,D)}
  if(T[name].l.hex.includes('gradient')) T[name].grad=true
}
// surfaces
def('chat-canvas','card','card')
def('chat-card','card','surface-raised')
def('chat-overlay','popover','popover')
def('chat-raised','surface-raised','surface-raised')
def('fg','foreground','foreground')
def('fg-muted','muted-foreground','muted-foreground')
def('fg-subtle','foreground-subtle','foreground-subtle')
def('heading','heading','heading')
def('ring','ring','ring')
def('input','input','input')
def('border','border','border')
def('border-strong','border-strong','border-strong')
def('inverse','surface-inverse','toast')
def('inverse-fg','surface-inverse-foreground','toast-foreground')
def('brand-mark','brand','brand')
// tonal ramps
const R={
 neutral:{subtle:['accent','muted'],soft:['muted','selected'],'soft-hover':['muted-line','border'],line:['muted-line','muted-line'],edge:['control-line','control-line'],solid:['foreground-tertiary','foreground-tertiary'],fg:['muted-foreground','muted-foreground'],fill:['surface-inverse','surface-inverse'],'fill-hover':['neutral-800','neutral-d-body'],'on-fill':['surface-inverse-foreground','surface-inverse-foreground']},
 brand:{subtle:['brand-soft','brand-soft'],soft:['green-100','green-d-subtle-hover'],'soft-hover':['brand-line','green-d-border'],line:['brand-line','brand-line'],edge:['brand-solid','green-d-fill-hover'],solid:['brand-solid','brand-solid'],fg:['brand-fg','brand-fg'],fill:['primary','green-600'],'fill-hover':['primary-hover','primary'],'on-fill':['primary-foreground','neutral-0']},
 ai:{subtle:['ai-bg-subtle','ai-bg-subtle'],soft:['ai-bg-subtle-hover','ai-bg-subtle-hover'],'soft-hover':['ai-border','ai-border'],line:['ai-border','ai-border'],edge:['ai-gradient','ai-gradient'],wash:['ai-gradient-fill','ai-gradient-fill'],solid:['ai-solid','ai-solid'],fg:['ai-fg','ai-fg'],'fg-grad':['ai-gradient-text','ai-gradient-text'],fill:['ai-fill','ai-fill'],'fill-hover':['ai-fill-hover','ai-fill-hover'],'on-fill':['ai-on-fill','ai-on-fill']},
 success:{subtle:['success-50','success-d-subtle'],soft:['success-100','success-d-subtle-hover'],'soft-hover':['success-200','success-d-border'],line:['success-line','success-line'],edge:['success-600','success-600'],solid:['success-solid','success-solid'],fg:['success-soft-foreground','success-soft-foreground'],fill:['success','success'],'fill-hover':['success-hover','success-hover'],'on-fill':['success-foreground','success-foreground']},
 warning:{subtle:['warning-soft','warning-soft'],soft:['warning-100','warning-d-subtle-hover'],'soft-hover':['warning-line','warning-line'],line:['warning-line','warning-line'],edge:['warning-solid','warning-600'],solid:['warning-solid','warning-solid'],fg:['warning-soft-foreground','warning-soft-foreground'],fill:['warning','warning'],'fill-hover':['warning-hover','warning-hover'],'on-fill':['warning-foreground','warning-foreground']},
 error:{subtle:['destructive-soft','destructive-soft'],soft:['error-100','error-d-subtle-hover'],'soft-hover':['destructive-line','destructive-line'],line:['destructive-line','destructive-line'],edge:['destructive-solid','error-500'],solid:['destructive-solid','destructive-solid'],fg:['destructive-soft-foreground','destructive-soft-foreground'],fill:['destructive','destructive'],'fill-hover':['destructive-hover','destructive-hover'],'on-fill':['destructive-foreground','destructive-foreground']},
 action:{subtle:['info-soft','info-soft'],soft:['info-100','info-d-subtle-hover'],'soft-hover':['info-line','info-line'],line:['info-line','info-line'],edge:['info-ring','info-400'],solid:['info-ring','info-solid'],fg:['info-soft-foreground','info-soft-foreground'],fill:['info','info'],'fill-hover':['info-hover','info-hover'],'on-fill':['info-foreground','info-foreground']},
}
for(const [h,roles] of Object.entries(R)) for(const [r,[l,d]] of Object.entries(roles)) def(`tone-${h}-${r}`,l,d)
// citation source-type extras (derived by color-mix from palette tokens only)
def('src-meeting-subtle',{mix:['chart-4',  'card', .08]},{mix:['chart-4','card',.12]})
def('src-meeting-line',{mix:['chart-4','card',.32]},{mix:['chart-4','card',.38]})
def('src-meeting-fg','chart-4','chart-4')
def('src-file-subtle',{mix:['chart-5','card',.08]},{mix:['chart-5','card',.07]})
def('src-file-line',{mix:['chart-5','card',.30]},{mix:['chart-5','card',.38]})
def('src-file-fg','chart-5','chart-5')
// the color-mix in dark must resolve dark chart values: fix by recomputing
for (const k of ['src-meeting-subtle','src-meeting-line','src-file-subtle','src-file-line']){
  const base = k.startsWith('src-meeting')? 'chart-4':'chart-5'
  const p = {'src-meeting-subtle':.12,'src-meeting-line':.38,'src-file-subtle':.07,'src-file-line':.38}[k]
  T[k].d={src:`color-mix(in srgb, var(--${base}) ${Math.round(p*100)}%, var(--card))`, hex:mix(D(base),D('card'),p)}
}
export function hexes(name, mode){ const t=T[name]; if(!t) throw new Error('no token '+name); const v=t[mode].hex; return v.includes('gradient')?stops(v):[v] }
function resolveColor(color, base) {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color;
  const alpha = /^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)$/.exec(color);
  if (alpha) {
    const opaque = '#' + alpha.slice(1, 4).map(channel => Number(channel).toString(16).padStart(2, '0')).join('');
    return mix(opaque, base, Number(alpha[4]));
  }
  throw new Error('Unsupported contrast color: ' + color);
}
function minContrast(foreground, background, mode, measure) {
  if (!foreground || !background) return null;
  const canvas = mode === 'l' ? light.background : dark.background;
  let minimum = Infinity;
  for (const color of hexes(background, mode)) {
    const surface = resolveColor(color, canvas);
    for (const ink of hexes(foreground, mode)) {
      minimum = Math.min(minimum, measure(resolveColor(ink, surface), surface));
    }
  }
  return minimum;
}
export function ratio(foreground, background, mode) {
  return minContrast(foreground, background, mode, cr);
}
export function lc(foreground, background, mode) {
  return minContrast(foreground, background, mode, apca);
}
export {R}
