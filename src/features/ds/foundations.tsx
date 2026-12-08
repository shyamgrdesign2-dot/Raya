import { useEffect, useMemo, useRef, useState } from 'react'
import approvedFoundations from '../../../docs/frontend-foundation/foundations/index.html?raw'
import primitivesCss from '@/tokens/primitives.css?raw'
import semanticCss from '@/tokens/semantic.css?raw'
import { RayaThemeScope, useTheme } from '@/app/providers/raya-theme-provider'

const plainPalette = [primitivesCss, semanticCss].join('\n')
  .replaceAll(':where([data-ui="v2"])', ':root')
  .replaceAll(':where([data-ui="v2"][data-theme="dark"], .dark [data-ui="v2"], [data-ui="v2"] .dark)', '.dark, :root[data-theme="dark"]')

const bridge = `
window.addEventListener('message', function (e) {
  if (e.source !== window.parent || e.origin !== window.origin || e.data.type !== 'raya:foundations:apply') return;
  setTheme(e.data.scheme, false);
  setDensity(e.data.density, false);
  setMotion(e.data.motion === 'off' ? 'reduce' : e.data.motion, false);
});
document.addEventListener('click', function (e) {
  if (!e.target.closest('[data-ctl="theme"], [data-ctl="density"], [data-ctl="motion"], #rm-try')) return;
  window.parent.postMessage({
    type: 'raya:foundations:change',
    scheme: d.getAttribute('data-theme-pref'),
    density: d.getAttribute('data-density') || 'default',
    motion: d.getAttribute('data-motion')
  }, window.origin);
});
document.addEventListener('keydown', function (e) {
  if (!e.key.startsWith('Arrow') || !e.target.closest('[data-ctl="theme"], [data-ctl="density"]')) return;
  window.parent.postMessage({
    type: 'raya:foundations:change',
    scheme: d.getAttribute('data-theme-pref'),
    density: d.getAttribute('data-density') || 'default',
    motion: d.getAttribute('data-motion')
  }, window.origin);
});
`

export default function Foundations() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)
  const { scheme, density, resolvedMotion, setScheme, setDensity, setMotion } = useTheme()
  const markup = useMemo(() => {
    const fonts = new URL(`${import.meta.env.BASE_URL}fonts/`, window.location.origin)
    return approvedFoundations
      .replace(/<style id="palette">[\s\S]*?<\/style>/, () => `<style id="palette">${plainPalette}</style>`)
      .replaceAll('url("fonts/', `url("${fonts.href}`)
      .replace(/\}\)\(\);\s*<\/script>\s*<\/body>/, () => `${bridge}})();</script></body>`)
  }, [])

  useEffect(() => {
    document.title = 'Raya foundations'
  }, [])

  useEffect(() => {
    if (!ready) return
    frame.current?.contentWindow?.postMessage({
      type: 'raya:foundations:apply', scheme, density, motion: resolvedMotion,
    }, window.location.origin)
  }, [ready, scheme, density, resolvedMotion])

  useEffect(() => {
    const handleChange = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== window.location.origin) return
      const data = event.data
      if (data?.type !== 'raya:foundations:change') return
      if (data.scheme === 'dark' || data.scheme === 'light' || data.scheme === 'system') setScheme(data.scheme)
      if (data.density === 'default' || data.density === 'compact') setDensity(data.density)
      if (data.motion === 'reduce' || data.motion === 'full') setMotion(data.motion === 'reduce' ? 'reduce' : 'system')
    }
    window.addEventListener('message', handleChange)
    return () => window.removeEventListener('message', handleChange)
  }, [setScheme, setDensity, setMotion])

  return <RayaThemeScope id="raya-foundations">
    <iframe ref={frame} srcDoc={markup} title="Raya foundations" onLoad={() => setReady(true)} />
  </RayaThemeScope>
}
