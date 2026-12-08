import { useEffect, useRef } from 'react'

/* Slow silk waves on a WebGL canvas, tinted from a CSS colour token (default --primary).
   Used very subtly behind the sign-in card (user, 8 Dec 2026). Plain WebGL, no library.
   Stops on reduced motion (draws 1 still frame) and when the tab is hidden. */
const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`
const FRAG = `precision mediump float;
uniform vec2 res; uniform float t; uniform vec3 tint;
float noise(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = gl_FragCoord.xy / res;
  float a = -0.35; mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
  vec2 q = r * (uv * vec2(res.x / res.y, 1.0) * 1.4);
  q.y += 0.035 * sin(7.0 * q.x - t);
  float silk = 0.6 + 0.4 * sin(5.0 * (q.x + q.y + cos(3.0 * q.x + 5.0 * q.y) + 0.02 * t) + sin(18.0 * (q.x + q.y - 0.1 * t)));
  vec3 c = tint * silk - noise(gl_FragCoord.xy) / 18.0;
  gl_FragColor = vec4(c, 1.0);
}`

function tokenRgb(el, token) {
  const probe = document.createElement('i')
  probe.style.color = `var(${token})`
  el.appendChild(probe)
  const m = getComputedStyle(probe).color.match(/[\d.]+/g) || ['0', '0', '0']
  probe.remove()
  return m.slice(0, 3).map(v => Number(v) / 255)
}

export function SilkWaves({ token = '--primary', speed = 0.35, className }) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const gl = canvas?.getContext('webgl', { antialias: false, premultipliedAlpha: false })
    if (!gl) return
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
    const prog = gl.createProgram()
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const uRes = gl.getUniformLocation(prog, 'res'), uT = gl.getUniformLocation(prog, 't'), uTint = gl.getUniformLocation(prog, 'tint')
    gl.uniform3fv(uTint, tokenRgb(canvas.parentElement || document.body, token))

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr * 0.5))
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr * 0.5))
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uRes, canvas.width, canvas.height)
    }
    const ro = new ResizeObserver(resize); ro.observe(canvas); resize()

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, start = performance.now()
    const draw = now => {
      gl.uniform1f(uT, ((now - start) / 1000) * speed * 4)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (!still && !document.hidden) raf = requestAnimationFrame(draw)
    }
    const onVis = () => { if (!document.hidden && !still) { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw) } }
    document.addEventListener('visibilitychange', onVis)
    raf = requestAnimationFrame(draw)
    canvas.dataset.ready = ''
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis) }
  }, [token, speed])
  return <canvas ref={ref} className={className} aria-hidden="true" />
}
