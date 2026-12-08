/* FrameBorder (8 Dec 2026, seventh review): a living light along the edge of a box, ported from the React Bits Pro FrameBorder the
   user licensed and chose (Aurora pair #5227FF into #FF9FFC, blended in OKLCH, a gradient that slowly travels round the frame, soft
   idle swells, a pulse that runs from where you click). Ported to plain WebGL2 so Raya needs no three.js.

   Colours come from CSS: --frame-a and --frame-b on the element (they default to --agent-1 and --agent-3), and the surface behind
   it from --frame-back (else the nearest ancestor background). They are re-read every second, so theme and palette switches follow.
   On light surfaces the shader draws a fine inked line with a tinted glow; on dark ones it glows. Reduced motion: 1 still frame.
   The frame never takes pointer events; it listens on its parent (the box it outlines) for hover and clicks. */
import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from 'react'

export interface FrameBorderHandle {
  pulse: (x?: number, y?: number) => void
  replay: () => void
}

export interface FrameBorderProps {
  radius?: number
  lineWidth?: number
  glow?: number
  glowWidth?: number
  noise?: number
  noiseScale?: number
  flowSpeed?: number
  pulseSpeed?: number
  idlePulses?: number
  idleSpeed?: number
  idleStrength?: number
  intensity?: number
  opacity?: number
  interactive?: boolean
  intro?: boolean
  paused?: boolean
  className?: string
  style?: CSSProperties
}

type Settings = Required<Omit<FrameBorderProps, 'className' | 'style'>> & { reduced: boolean }
type Triple = [number, number, number]

const MAX_PULSES = 8
const MAX_IDLE = 6
const INTRO_TIME = 2.6
const FLOW_RATE = 34

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const wrap = (v: number) => ((v % 1) + 1) % 1
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
const luminance = ([r, g, b]: Triple) => 0.2126 * r + 0.7152 * g + 0.0722 * b
const toOklab = ([r, g, b]: Triple): Triple => {
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b)
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
const toLch = ([l, a, b]: Triple): Triple => [l, Math.hypot(a, b), Math.atan2(b, a)]

/* Any CSS colour to sRGB 0..1 through a 1px canvas; null when transparent or unreadable. */
let probe: CanvasRenderingContext2D | null = null
function parseColor(value: string): Triple | null {
  const text = value.trim()
  if (!text || text === 'transparent' || text === 'none') return null
  if (!probe) probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!probe) return null
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = '#010203'
  probe.fillStyle = text
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data
  if (a < 13) return null
  return [r / 255, g / 255, b / 255]
}

const along = (x: number, y: number, hx: number, hy: number, bend: number) => {
  const quarter = Math.PI / 2, arc = quarter * bend, qx = Math.abs(x) - hx, qy = Math.abs(y) - hy
  if (qx > 0 && qy > 0) {
    const a = Math.atan2(qy, qx)
    if (x >= 0 && y >= 0) return 2 * hx + (quarter - a) * bend
    if (x >= 0) return 2 * hx + arc + 2 * hy + a * bend
    if (y < 0) return 4 * hx + 2 * arc + 2 * hy + (quarter - a) * bend
    return 4 * hx + 3 * arc + 4 * hy + a * bend
  }
  if (qy >= qx) return y >= 0 ? x + hx : 3 * hx + 2 * arc + 2 * hy - x
  return x >= 0 ? 2 * hx + arc + hy - y : 4 * hx + 3 * arc + 3 * hy + y
}

const vertexShader = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`

const fragmentShader = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uSize;
uniform float uDpr;
uniform vec2 uHalf;
uniform float uRadius;
uniform vec4 uPath;
uniform float uLine;
uniform float uGlow;
uniform float uReach;
uniform float uNoise;
uniform float uCells;
uniform float uGrains;
uniform vec4 uDrift;
uniform float uPhase;
uniform vec3 uLchA;
uniform vec3 uLchB;
uniform vec3 uBack;
uniform float uInk;
uniform float uIntensity;
uniform float uOpacity;
uniform float uLift;
uniform vec4 uIntro;
uniform vec4 uPulses[${MAX_PULSES}];
uniform vec2 uIdle[${MAX_IDLE}];
out vec4 fragColor;
const float TAU = 6.28318530718;
const float QUARTER = 1.57079632679;

float lattice(ivec2 c) {
  uvec2 q = uvec2(c) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  return float(n) * (TAU / 4294967296.0);
}
float ribbon(vec2 p, int period) {
  vec2 i = floor(p); vec2 f = p - i;
  vec2 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  ivec2 c = ivec2(i);
  int x0 = (c.x + period * 64) % period; int x1 = (x0 + 1) % period;
  float a = lattice(ivec2(x0, c.y)); float b = lattice(ivec2(x1, c.y));
  float e = lattice(ivec2(x0, c.y + 1)); float g = lattice(ivec2(x1, c.y + 1));
  float va = dot(vec2(cos(a), sin(a)), f);
  float vb = dot(vec2(cos(b), sin(b)), f - vec2(1.0, 0.0));
  float ve = dot(vec2(cos(e), sin(e)), f - vec2(0.0, 1.0));
  float vg = dot(vec2(cos(g), sin(g)), f - vec2(1.0, 1.0));
  return mix(mix(va, vb, w.x), mix(ve, vg, w.x), w.y) * 1.414;
}
float roundBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float along(vec2 p) {
  vec2 h = uPath.xy; float r = uPath.z; float arc = QUARTER * r; vec2 q = abs(p) - h;
  if (q.x > 0.0 && q.y > 0.0) {
    float a = atan(q.y, q.x);
    if (p.x >= 0.0 && p.y >= 0.0) return 2.0 * h.x + (QUARTER - a) * r;
    if (p.x >= 0.0) return 2.0 * h.x + arc + 2.0 * h.y + a * r;
    if (p.y < 0.0) return 4.0 * h.x + 2.0 * arc + 2.0 * h.y + (QUARTER - a) * r;
    return 4.0 * h.x + 3.0 * arc + 4.0 * h.y + a * r;
  }
  if (q.y >= q.x) return p.y >= 0.0 ? p.x + h.x : 3.0 * h.x + 2.0 * arc + 2.0 * h.y - p.x;
  return p.x >= 0.0 ? 2.0 * h.x + arc + h.y - p.y : 4.0 * h.x + 3.0 * arc + 3.0 * h.y + p.y;
}
float profile(float x, float reach) {
  float t = max(x, 0.0);
  float shape = 0.4 * exp(-t / (0.07 * reach)) + 0.6 * exp(-t / (0.28 * reach));
  return shape * (1.0 - smoothstep(0.35 * reach, reach, t));
}
vec3 fromLch(vec3 lch) {
  vec3 lab = vec3(lch.x, lch.y * cos(lch.z), lch.y * sin(lch.z));
  vec3 lms = mat3(1.0, 1.0, 1.0, 0.3963377774, -0.1055613458, -0.0894841775, 0.2158037573, -0.0638541728, -1.291485548) * lab;
  lms = lms * lms * lms;
  return max(mat3(4.0767416621, -1.2684380046, -0.0041960863, -3.3077115913, 2.6097574011, -0.7034186147, 0.2309699292, -0.3413193965, 1.707614701) * lms, 0.0);
}
vec3 encode(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

void main() {
  vec2 p = gl_FragCoord.xy / uDpr - 0.5 * uSize;
  float fw = 1.0 / uDpr;
  float d = roundBox(p, uHalf, uRadius);
  float hw = 0.5 * uLine;
  if (-d - hw > uReach * 1.75 + 2.0) { fragColor = vec4(0.0); return; }
  float perimeter = uPath.w; float halfP = 0.5 * perimeter;
  float s = along(p);
  int cells = int(uCells + 0.5);
  float n = ribbon(vec2((s - uDrift.x) / perimeter * uCells, uDrift.z), cells);
  float u2 = (s - uDrift.y) / perimeter * uCells * 2.0 + 3.0;
  n = (n + 0.45 * ribbon(vec2(u2, uDrift.z * 1.7 + 11.0), cells * 2)) / 1.45;
  float v = smoothstep(-0.55, 0.55, n) * 2.0 - 1.0;
  int grains = int(uGrains + 0.5);
  float depth = max(-roundBox(p, uHalf, uPath.z), 0.0);
  vec2 tp = vec2(s - uDrift.w, depth * 2.4) / perimeter * uGrains + vec2(0.0, uDrift.z * 0.8);
  float warp = ribbon(tp + vec2(0.0, 17.0), grains);
  float tex = ribbon(tp + vec2(0.6 * warp, 0.35 * warp), grains);
  float startDist = abs(mod(s - uIntro.x * perimeter + halfP, perimeter) - halfP);
  float drawn = 1.0 - smoothstep(uIntro.y - 4.0, uIntro.y + 4.0, startDist);
  float reveal = 1.0 - smoothstep(uIntro.z - 0.6 * halfP, uIntro.z, startDist);
  float swell = 0.0; float idleW = 0.022 * perimeter;
  for (int i = 0; i < ${MAX_IDLE}; i++) {
    vec2 bump = uIdle[i];
    if (bump.y <= 0.0) continue;
    float dist = abs(mod(s - bump.x * perimeter + halfP, perimeter) - halfP);
    swell += bump.y * exp(-dist * dist / (2.0 * idleW * idleW)) * (1.0 - smoothstep(2.0 * idleW, 3.0 * idleW, dist));
  }
  swell = min(swell, 1.5) * reveal;
  float inner = max(-d - hw, 0.0);
  float lineAmp = 1.0 + uNoise * 0.4 * v;
  float glowAmp = max(1.0 + uNoise * v, 0.0);
  float texture = max(1.0 + uNoise * tex * (0.45 + 0.55 * smoothstep(0.0, 0.4 * uReach, inner)), 0.0);
  float reach = uReach * (1.0 + uNoise * 0.25 * v) * (1.0 + uNoise * 0.15 * tex) * (1.0 + 0.2 * min(swell, 1.0));
  float width = max(uLine, fw);
  float line = clamp((0.5 * width - abs(d)) / fw + 0.5, 0.0, 1.0) * (uLine / width);
  float off = max(abs(d) - hw, 0.0);
  float spread = 1.5 + 1.2 * uLine;
  float halo = exp(-off / spread) * (1.0 - smoothstep(4.0 * spread, 10.0 * spread, off)) * min(uLine, 1.0);
  if (d > 0.0) halo *= 1.0 - smoothstep(0.0, 0.001, off);
  vec2 edge = uHalf - hw - abs(p);
  float fx = profile(edge.x, reach); float fy = profile(edge.y, reach);
  float body = fx + fy - fx * fy;
  float tx = profile(edge.x, reach * 0.32); float ty = profile(edge.y, reach * 0.32);
  float tight = tx + ty - tx * ty;
  float inside = clamp(-d / fw + 0.5, 0.0, 1.0);
  float headW = 14.0 + 2.0 * uLine; float tailL = 0.16 * halfP; float meetW = 0.06 * perimeter;
  float pulseLine = 0.0; float pulseGlow = 0.0;
  for (int i = 0; i < ${MAX_PULSES}; i++) {
    vec4 pulse = uPulses[i];
    if (pulse.z <= 0.0 && pulse.w <= 0.0) continue;
    float dist = abs(mod(s - pulse.x * perimeter + halfP, perimeter) - halfP);
    float delta = dist - pulse.y * halfP;
    float head = exp(-delta * delta / (headW * headW));
    float wide = exp(-delta * delta / (25.0 * headW * headW));
    float tail = exp(min(delta, 0.0) / tailL) * (1.0 - smoothstep(-headW, headW, delta));
    pulseLine += pulse.z * (head + 0.55 * tail);
    pulseGlow += pulse.z * (0.9 * wide + 0.35 * tail);
    float meet = halfP - dist;
    pulseGlow += pulse.w * exp(-meet * meet / (meetW * meetW));
  }
  float introDelta = startDist - uIntro.y;
  pulseLine += uIntro.w * exp(-introDelta * introDelta / (headW * headW));
  pulseGlow += uIntro.w * 0.7 * exp(-introDelta * introDelta / (25.0 * headW * headW));
  float hue = 0.5 + 0.5 * cos(TAU * s / perimeter - uPhase + 0.9 * uNoise * v);
  vec3 lch = mix(uLchA, uLchB, hue);
  float lift = 1.0 + 0.12 * uLift;
  float lineLight = line * ((1.25 * lineAmp + 0.9 * swell) * drawn + 2.2 * pulseLine);
  float haloLight = halo * ((0.25 * lineAmp + 0.3 * swell) * drawn + 0.7 * pulseLine);
  float glowLight = inside * (body * uGlow * (glowAmp + 0.8 * swell) * texture * reveal + tight * pulseGlow);
  vec3 color; float alpha;
  if (uInk > 0.5) {
    vec3 ink = encode(fromLch(vec3(clamp(lch.x * 0.8, 0.36, 0.6), lch.y * 1.12 + 0.02, lch.z)));
    vec3 tint = encode(fromLch(vec3(clamp(lch.x * 0.92 + 0.06, 0.55, 0.78), lch.y * 1.05 + 0.01, lch.z)));
    float aLine = clamp(line * ((0.55 + 0.35 * lineAmp + 0.35 * swell) * drawn + 0.9 * pulseLine) * min(uIntensity, 1.5), 0.0, 1.0);
    float soft = (glowLight + haloLight * 0.6) * uIntensity * lift;
    float aGlow = clamp(pow(soft, 1.3) * 0.6, 0.0, 0.7);
    alpha = aLine + aGlow * (1.0 - aLine);
    color = alpha > 0.0001 ? (ink * aLine + tint * aGlow * (1.0 - aLine)) / alpha : tint;
  } else {
    vec3 tone = encode(fromLch(lch));
    tone /= max(max(tone.r, max(tone.g, tone.b)), 0.45);
    vec3 deep = encode(fromLch(vec3(lch.x * 0.86, lch.y * 1.3 + 0.02, lch.z)));
    deep /= max(max(deep.r, max(deep.g, deep.b)), 0.45);
    vec3 emission = (tone * (lineLight + haloLight) + deep * glowLight) * uIntensity * lift;
    vec3 shown = 1.0 - exp(-emission * 1.5);
    alpha = max(shown.r, max(shown.g, shown.b));
    color = alpha > 0.0001 ? shown * (1.0 - uBack) / alpha + uBack : uBack;
  }
  if (alpha > 0.002) {
    float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    color += (ign - 0.5) / 255.0;
    alpha += (fract(ign + 0.618034) - 0.5) / 255.0;
  } else { alpha = 0.0; }
  fragColor = vec4(clamp(color, 0.0, 1.0), clamp(alpha, 0.0, 1.0) * uOpacity);
}
`

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null }
  return shader
}

function createFrame(root: HTMLDivElement, settingsRef: { current: Settings }) {
  const host = root.parentElement
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false })
  if (!gl || !host) return null
  const vs = compile(gl, gl.VERTEX_SHADER, vertexShader)
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentShader)
  const program = gl.createProgram()
  if (!vs || !fs || !program) return null
  gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  gl.clearColor(0, 0, 0, 0)
  root.appendChild(canvas)

  const loc = (name: string) => gl.getUniformLocation(program, name)
  const U = Object.fromEntries(['uSize', 'uDpr', 'uHalf', 'uRadius', 'uPath', 'uLine', 'uGlow', 'uReach', 'uNoise', 'uCells', 'uGrains', 'uDrift',
    'uPhase', 'uLchA', 'uLchB', 'uBack', 'uInk', 'uIntensity', 'uOpacity', 'uLift', 'uIntro', 'uPulses', 'uIdle'].map(n => [n, loc(n)]))
  const pulseData = new Float32Array(MAX_PULSES * 4)
  const idleData = new Float32Array(MAX_IDLE * 2)
  const settings = () => settingsRef.current

  let width = 0, height = 0, sized = false, colorsAt = -1e4
  let flowTime = 0, clock = 0, idleClock = 0, nextSwell = 0, introTime = INTRO_TIME
  let hover = 0, hoverVelocity = 0, hoverTarget = 0, raf = 0, last = 0, visible = false, destroyed = false, lost = false
  let path = { halfX: 1, halfY: 1, radius: 0, reach: 1, bend: 0, hx: 1, hy: 1, perimeter: 4, line: 1 }
  const pulses: { at: number; born: number }[] = []
  const swells: { at: number; rate: number; born: number; life: number; gain: number; fade: number }[] = []

  const readBack = (): Triple => {
    const own = parseColor(getComputedStyle(root).getPropertyValue('--frame-back'))
    if (own) return own
    let node: HTMLElement | null = host
    while (node) {
      const fill = parseColor(getComputedStyle(node).backgroundColor)
      if (fill) return fill
      node = node.parentElement
    }
    return [1, 1, 1]
  }
  const syncColors = () => {
    const style = getComputedStyle(root)
    const back = readBack()
    const a = parseColor(style.getPropertyValue('--frame-a')) ?? [0.32, 0.15, 1]
    const b = parseColor(style.getPropertyValue('--frame-b')) ?? [1, 0.62, 0.99]
    const first = toLch(toOklab(a)), second = toLch(toOklab(b))
    let turn = second[2] - first[2]
    turn = ((((turn + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
    gl.uniform3f(U.uBack, back[0], back[1], back[2])
    gl.uniform1f(U.uInk, luminance(back) > 0.55 ? 1 : 0)
    gl.uniform3f(U.uLchA, first[0], first[1], first[2])
    gl.uniform3f(U.uLchB, second[0], second[1], first[2] + turn)
  }
  const measure = () => {
    const s = settings()
    const line = clamp(s.lineWidth, 0, 12)
    const halfX = Math.max(width / 2 - line / 2, 1), halfY = Math.max(height / 2 - line / 2, 1)
    const limit = Math.min(halfX, halfY)
    const radius = clamp(s.radius - line / 2, 0, limit)
    const reach = clamp(s.glowWidth, 4, limit * 0.5)
    const bend = Math.min(Math.max(radius, reach * 1.75), limit)
    const hx = Math.max(halfX - bend, 0), hy = Math.max(halfY - bend, 0)
    return { line, halfX, halfY, radius, reach, bend, hx, hy, perimeter: Math.max(4 * (hx + hy) + 2 * Math.PI * bend, 1) }
  }
  const readSize = () => {
    const w = Math.round(root.clientWidth), h = Math.round(root.clientHeight)
    if (w < 2 || h < 2) { sized = false; return false }
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    if (sized && w === width && h === height && canvas.width === Math.round(w * ratio)) return false
    sized = true; width = w; height = h
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio)
    gl.viewport(0, 0, canvas.width, canvas.height)
    return true
  }
  const travelTime = () => 1.5 / clamp(settings().pulseSpeed, 0.2, 4)
  const render = () => {
    if (!sized) return
    const s = settings()
    // Colours are read only when they can have changed (first paint, theme or palette switch): reading them walks computed styles,
    // which forced a style flush every second while the stroke animated.
    if (colorsAt < 0) { colorsAt = performance.now(); syncColors() }
    path = measure()
    const p = path.perimeter
    gl.uniform2f(U.uSize, width, height)
    gl.uniform1f(U.uDpr, canvas.width / Math.max(width, 1))
    gl.uniform2f(U.uHalf, path.halfX, path.halfY)
    gl.uniform1f(U.uRadius, path.radius)
    gl.uniform4f(U.uPath, path.hx, path.hy, path.bend, p)
    gl.uniform1f(U.uLine, path.line)
    gl.uniform1f(U.uGlow, clamp(s.glow, 0, 3) * 0.6)
    gl.uniform1f(U.uReach, path.reach)
    gl.uniform1f(U.uNoise, clamp(s.noise, 0, 1))
    const scale = clamp(s.noiseScale, 0.2, 12)
    gl.uniform1f(U.uCells, Math.max(2, Math.round((p * scale) / 1800)))
    gl.uniform1f(U.uGrains, Math.max(3, Math.round((p * scale) / (3 * 1.3 * path.reach))))
    const travel = flowTime * FLOW_RATE
    gl.uniform4f(U.uDrift, travel % p, (travel * 1.6) % p, flowTime * 0.09, (travel * 1.3) % p)
    gl.uniform1f(U.uPhase, ((flowTime * Math.PI * 2) / 70) % (Math.PI * 2))
    gl.uniform1f(U.uIntensity, clamp(s.intensity, 0, 4))
    gl.uniform1f(U.uOpacity, clamp(s.opacity, 0, 1))
    gl.uniform1f(U.uLift, clamp(hover, 0, 1.2))
    const halfP = p / 2
    if (introTime < INTRO_TIME) {
      const lineK = easeInOut(clamp(introTime / 1.8, 0, 1)), glowK = easeInOut(clamp((introTime - 0.35) / 2.1, 0, 1))
      gl.uniform4f(U.uIntro, path.hx / p, lineK * (halfP + 60), glowK * (halfP * 1.6), smooth(0, 0.12, introTime) * (1 - smooth(1.3, 2.1, introTime)) * 0.9)
    } else gl.uniform4f(U.uIntro, 0, 1e6, 1e6, 0)
    const duration = travelTime()
    for (let i = 0; i < MAX_PULSES; i++) {
      const pulse = pulses[i]
      if (!pulse) { pulseData.set([0, 0, 0, 0], i * 4); continue }
      const age = clock - pulse.born, progress = Math.min(age / duration, 1)
      const amp = smooth(0, 0.05, age) * (1 - 0.3 * progress) * (1 - smooth(duration, duration + 0.8, age))
      const meet = 0.9 * smooth(0.7 * duration, duration, age) * (1 - smooth(duration, duration + 1.2, age))
      pulseData.set([pulse.at, 1 - Math.pow(1 - progress, 1.7), amp, meet], i * 4)
    }
    gl.uniform4fv(U.uPulses, pulseData)
    const strength = clamp(s.idleStrength, 0, 3)
    for (let i = 0; i < MAX_IDLE; i++) {
      const sw = swells[i]
      if (!sw) { idleData.set([0, 0], i * 2); continue }
      const envelope = Math.pow(Math.sin(Math.PI * clamp((idleClock - sw.born) / sw.life, 0, 1)), 2)
      idleData.set([sw.at, envelope * sw.gain * sw.fade * strength], i * 2)
    }
    gl.uniform2fv(U.uIdle, idleData)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const spawnSwell = () => {
    const offset = Math.random()
    let best = offset, bestGap = -1
    for (let i = 0; i < 16; i++) {
      const candidate = wrap(offset + i / 16)
      let gap = 1
      for (const other of swells) { const apart = Math.abs(candidate - other.at); gap = Math.min(gap, apart, 1 - apart) }
      if (gap > bestGap) { bestGap = gap; best = candidate }
    }
    swells.push({ at: best, rate: 0.7 + Math.random() * 0.6, born: idleClock, life: 8 + Math.random() * 4, gain: 0.75 + Math.random() * 0.25, fade: 1 })
  }
  let ready = false
  const schedule = () => { if (ready && !destroyed && !lost && visible && !raf) raf = requestAnimationFrame(frame) }
  const frame = (now: number) => {
    raf = 0
    if (destroyed || lost) return
    const s = settings()
    const dt = last && now - last < 100 ? clamp((now - last) / 1000, 0, 0.05) : 1 / 60
    last = now
    const moving = !s.reduced && !s.paused
    if (s.reduced || !s.interactive) hoverTarget = 0
    const k = 3.2
    hoverVelocity += (-k * k * (hover - hoverTarget) - 2 * k * hoverVelocity) * dt
    hover += hoverVelocity * dt
    if (moving) flowTime += dt * clamp(s.flowSpeed, 0, 6) * (1 + 1.1 * hover)
    clock += dt
    if (introTime < INTRO_TIME) introTime = s.reduced ? INTRO_TIME : introTime + dt
    const idleCount = s.reduced ? 0 : clamp(Math.round(s.idlePulses), 0, MAX_IDLE)
    if (moving) {
      const step = dt * (1 + 0.6 * hover)
      const drift = step * clamp(s.idleSpeed, 0, 5) * 0.012
      idleClock += step
      swells.forEach((sw, i) => {
        sw.at = wrap(sw.at + drift * sw.rate)
        sw.fade = i < swells.length - idleCount ? sw.fade * Math.exp(-step / 0.5) : Math.min(1, sw.fade + step * 2)
      })
      for (let i = swells.length - 1; i >= 0; i--) if (idleClock - swells[i].born > swells[i].life || swells[i].fade < 0.002) swells.splice(i, 1)
      if (introTime >= INTRO_TIME && swells.length < idleCount && idleClock >= nextSwell) {
        spawnSwell()
        nextSwell = idleClock + (10 / Math.max(idleCount, 1)) * (0.6 + Math.random() * 0.4)
      }
    }
    const duration = travelTime()
    for (let i = pulses.length - 1; i >= 0; i--) if (clock - pulses[i].born > duration + 1.25) pulses.splice(i, 1)
    render()
    const settling = Math.abs(hover - hoverTarget) > 0.001 || Math.abs(hoverVelocity) > 0.001
    if ((moving || settling || pulses.length > 0 || introTime < INTRO_TIME) && !document.hidden) raf = requestAnimationFrame(frame)
    else last = 0
  }
  const addPulse = (at: number) => { if (pulses.length >= MAX_PULSES) pulses.shift(); pulses.push({ at: wrap(at), born: clock }) }
  const pulseAt = (x: number, y: number) => {
    if (!sized) return
    path = measure()
    addPulse(along(x - width / 2, height / 2 - y, path.hx, path.hy, path.bend) / path.perimeter)
  }
  const onPointerDown = (event: PointerEvent) => {
    const s = settings()
    if (!event.isPrimary || !s.interactive || s.reduced || s.paused || event.button !== 0) return
    const box = root.getBoundingClientRect()
    pulseAt(event.clientX - box.left, event.clientY - box.top)
    schedule()
  }
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    const s = settings()
    hoverTarget = s.interactive && !s.reduced ? 1 : 0
    schedule()
  }
  const onPointerLeave = () => { hoverTarget = 0; schedule() }
  const onVisibility = () => { last = 0; schedule() }
  const onLost = (event: Event) => { event.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0 }
  const resize = new ResizeObserver(() => { if (readSize()) { render(); schedule() } })
  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; last = 0; schedule() }, { rootMargin: '120px' })
  host.addEventListener('pointerdown', onPointerDown)
  host.addEventListener('pointermove', onPointerMove)
  host.addEventListener('pointerleave', onPointerLeave)
  document.addEventListener('visibilitychange', onVisibility)
  canvas.addEventListener('webglcontextlost', onLost)
  resize.observe(root)
  seen.observe(root)
  const themeHost = root.closest('[data-ui]') ?? document.documentElement
  const themeWatch = new MutationObserver(() => { colorsAt = -1e4; if (!raf && visible && ready) { render(); schedule() } })
  themeWatch.observe(themeHost, { attributes: true, attributeFilter: ['data-theme', 'data-agent-palette', 'class'] })
  flowTime = settings().reduced ? 14 : 0
  readSize()
  // Start once the page is idle: on a cold load the main thread is busy for a while, and an intro that runs through those long
  // frames stutters. Waiting for idle (at most 1.2s) lets the draw-in run smoothly.
  const start = () => { if (destroyed) return; ready = true; if (settings().intro && !settings().reduced) introTime = 0; last = 0; schedule() }
  const idle = 'requestIdleCallback' in window
  const startId = idle ? window.requestIdleCallback(start, { timeout: 1200 }) : window.setTimeout(start, 300)

  return {
    sync: () => { readSize(); last = 0; if (!raf && visible && ready) { render(); schedule() } },
    pulse: (x?: number, y?: number) => {
      if (settings().reduced || !sized) return
      if (x === undefined || y === undefined) addPulse(Math.random()); else pulseAt(x, y)
      schedule()
    },
    replay: () => { if (settings().reduced) return; introTime = 0; swells.length = 0; nextSwell = idleClock; last = 0; schedule() },
    destroy: () => {
      destroyed = true
      cancelAnimationFrame(raf)
      resize.disconnect(); seen.disconnect(); themeWatch.disconnect()
      if (idle) window.cancelIdleCallback(startId); else window.clearTimeout(startId)
      host.removeEventListener('pointerdown', onPointerDown)
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('webglcontextlost', onLost)
      gl.deleteBuffer(buffer); gl.deleteProgram(program); gl.deleteShader(vs); gl.deleteShader(fs)
      canvas.remove()
    },
  }
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const FrameBorder = forwardRef<FrameBorderHandle, FrameBorderProps>(function FrameBorder({
  radius = 16, lineWidth = 1, glow = 0.5, glowWidth = 110, noise = 0.6, noiseScale = 3, flowSpeed = 1, pulseSpeed = 1,
  idlePulses = 3, idleSpeed = 1, idleStrength = 1, intensity = 1, opacity = 1, interactive = true, intro = true, paused = false,
  className, style,
}, ref) {
  const rootRef = useRef<HTMLDivElement>(null)
  const controller = useRef<ReturnType<typeof createFrame>>(null)
  const settings: Settings = { radius, lineWidth, glow, glowWidth, noise, noiseScale, flowSpeed, pulseSpeed, idlePulses, idleSpeed,
    idleStrength, intensity, opacity, interactive, intro, paused, reduced: reducedMotion() }
  const settingsRef = useRef(settings)
  // Re-sync only when a setting really changed; the composer re-renders on every keystroke and tip change.
  const key = JSON.stringify(settings)
  useEffect(() => { settingsRef.current = settings; controller.current?.sync() }, [key])
  useEffect(() => {
    if (!rootRef.current) return
    const made = createFrame(rootRef.current, settingsRef)
    controller.current = made
    if (!made) rootRef.current.setAttribute('data-frame-fallback', '')
    return () => { made?.destroy(); controller.current = null }
  }, [])
  useImperativeHandle(ref, () => ({
    pulse: (x?: number, y?: number) => controller.current?.pulse(x, y),
    replay: () => controller.current?.replay(),
  }), [])
  return <div ref={rootRef} data-frame-border="" aria-hidden="true" className={className} style={{ borderRadius: radius, ...style }} />
})
