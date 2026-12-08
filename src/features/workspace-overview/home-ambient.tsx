import { useEffect, useRef } from 'react'
import './home-ambient.css'

/* Home ambient (8 Dec 2026, fourth review): after the stipple-gradient reference. A slow, domain-warped flow of the agent
   colours (violet, blue, a little coral) drawn small in WebGL, then blurred heavily in CSS so it reads as light, not shapes.
   Seventh review: no dot texture, only the soft colour flow (the #5227FF into #FF9FFC pair). The pointer stirs the flow a little and leaves a soft glow.
   Paused when the tab is hidden; one still frame with reduced motion; plain CSS glow if WebGL is missing. */

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`

const FRAGMENT = `
precision mediump float;
uniform vec2 uSize;
uniform float uTime;
uniform vec2 uPointer;
uniform float uStir;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 q = vec2(uv.x * uSize.x / uSize.y, uv.y);
  float t = uTime * 0.035;
  vec2 warp = vec2(fbm(q * 1.4 + vec2(t, -t)), fbm(q * 1.4 + vec2(-t * 0.8, t * 1.1) + 4.0));
  vec2 pointer = vec2(uPointer.x * uSize.x / uSize.y, uPointer.y);
  float near = exp(-dot(q - pointer, q - pointer) * 9.0);
  warp += (q - pointer) * near * uStir * 0.6;
  float f = fbm(q * 1.1 + warp * 1.6);
  float g = fbm(q * 0.8 - warp + vec2(t * 0.5, 0.0));
  vec3 col = mix(uA, uB, smoothstep(0.25, 0.75, f));
  col = mix(col, uC, smoothstep(0.45, 0.85, g) * smoothstep(0.2, 0.9, uv.x) * 0.8);
  float top = smoothstep(-0.1, 0.85, uv.y);
  float alpha = smoothstep(0.3, 0.85, f) * top * 0.7 + near * 0.18;
  gl_FragColor = vec4(col * alpha, alpha);
}
`

function readColor(element: Element, name: string, fallback: [number, number, number]): [number, number, number] {
  const value = getComputedStyle(element).getPropertyValue(name).trim()
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(value)
  return match ? [parseInt(match[1], 16) / 255, parseInt(match[2], 16) / 255, parseInt(match[3], 16) / 255] : fallback
}

export function HomeAmbient() {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const root = host.current
    const surface = canvas.current
    if (!root || !surface) return
    const gl = surface.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true })
    if (!gl || gl.isContextLost()) { root.dataset.ambientFallback = ''; return }
    delete root.dataset.ambientFallback

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      return shader
    }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { root.dataset.ambientFallback = ''; return }
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'p')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    const at = (name: string) => gl.getUniformLocation(program, name)
    const uSize = at('uSize'), uTime = at('uTime'), uPointer = at('uPointer'), uStir = at('uStir')
    const uA = at('uA'), uB = at('uB'), uC = at('uC')

    const paint = () => {
      gl.uniform3fv(uA, readColor(root, '--agent-1', [0.32, 0.15, 1]))
      gl.uniform3fv(uB, readColor(root, '--agent-2', [0.69, 0.4, 1]))
      gl.uniform3fv(uC, readColor(root, '--agent-3', [1, 0.62, 0.99]))
    }
    paint()

    // Drawn small on purpose: the CSS blur turns it into light, and it costs almost nothing.
    const resize = () => {
      const width = Math.max(1, Math.round(root.clientWidth / 8))
      const height = Math.max(1, Math.round(root.clientHeight / 8))
      surface.width = width
      surface.height = height
      gl.viewport(0, 0, width, height)
      gl.uniform2f(uSize, width, height)
    }
    resize()

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: 0.5, y: 0.75, tx: 0.5, ty: 0.75, stir: 0, tstir: 0 }
    const onMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const x = (event.clientX - rect.left) / rect.width
      const y = 1 - (event.clientY - rect.top) / rect.height
      pointer.tstir = Math.min(1, pointer.tstir + Math.hypot(x - pointer.tx, y - pointer.ty) * 6)
      pointer.tx = x
      pointer.ty = y
    }

    let frame = 0
    let last = performance.now()
    let time = 12
    // The light drifts slowly, so 24 frames a second looks the same as 60 and leaves the frosted cards above it (which re-blur
    // whatever moves behind them) far less work. It also waits 1.5s after load so the page and the composer settle first.
    const born = performance.now()
    let drawn = 0
    const draw = (now: number) => {
      if (!reduced && !document.hidden) frame = requestAnimationFrame(draw)
      if (!reduced && drawn && (now - born < 1500 || now - drawn < 1000 / 24)) return
      drawn = now
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      time += dt
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 2.5)
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 2.5)
      pointer.tstir *= Math.exp(-dt * 1.2)
      pointer.stir += (pointer.tstir - pointer.stir) * Math.min(1, dt * 3)
      gl.uniform1f(uTime, time)
      gl.uniform2f(uPointer, pointer.x, pointer.y)
      gl.uniform1f(uStir, pointer.stir)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    frame = requestAnimationFrame(draw)

    const onVisible = () => {
      cancelAnimationFrame(frame)
      if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw) }
    }
    const observer = new ResizeObserver(() => { resize(); if (reduced) draw(performance.now()) })
    observer.observe(root)
    // Theme or palette changes: re-read the colours.
    const theme = root.closest('[data-ui]')
    const themeWatch = new MutationObserver(() => { paint(); if (reduced) draw(performance.now()) })
    if (theme) themeWatch.observe(theme, { attributes: true, attributeFilter: ['data-theme', 'data-agent-palette'] })
    if (!reduced) window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      themeWatch.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisible)
      // No loseContext(): StrictMode runs this effect twice on the same canvas, and a lost context cannot draw again.
      gl.deleteProgram(program)
      gl.deleteBuffer(buffer)
    }
  }, [])

  return (
    <div ref={host} data-home-ambient="" aria-hidden="true">
      <canvas ref={canvas} data-home-ambient-flow="" />
    </div>
  )
}
