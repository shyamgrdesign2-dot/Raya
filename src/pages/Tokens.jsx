/* Design tokens (#/tokens, 23 Oct 2026). Shows what the app actually uses: values are read live from the CSS variables, and every
   ratio is computed in the browser. Sections: the method, the 5 scales, each family's tokens with its states and its contrast test,
   then layers (z-index) and elevation (shadows). Definitions: src/tokens.js. Test: tests/tokens.test.mjs. */
import { useEffect, useState } from 'react'
import Icon from '../icons'
import { COLOR, Z, SHADOW } from '../tokens'
import SCALES from '../tokens.generated.json'
import '../styles/tokens-page.css'
import '../styles/tokens-page.generated.css'

// A computed colour (rgb(), or color(srgb …) from color-mix) as #RRGGBB. Read from the swatches the page already draws.
const hexOf = css => { const m = css.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/), n = m ? m.slice(1, 4).map(v => v * 255) : (css.match(/[\d.]+/g) || []).slice(0, 3).map(Number)
  return n.length === 3 ? '#' + n.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase() : css }
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
const varOf = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()

// Live states for each family, drawn with the family's own tokens. The buttons are specimens (spans), not controls.
function States({ group }) {
  const F = group.toLowerCase()
  if (group === 'Neutral') return (
    <div className="tokens-page-states">
      <span className="tokens-page-status"><b className="tokens-page-text-default">Default text</b><small>--text-default</small></span>
      <span className="tokens-page-status"><b className="tokens-page-text-secondary">Secondary</b><small>--text-secondary</small></span>
      <span className="tokens-page-status"><b className="tokens-page-text-muted">Muted</b><small>--text-muted</small></span>
      <span className="tokens-page-status"><b className="tokens-page-text-disabled">Disabled</b><small>--text-disabled</small></span>
      <span className="tokens-page-status tokens-page-row tokens-page-row-hover"><b>Hover row</b><small>--bg-hover</small></span>
      <span className="tokens-page-status tokens-page-row tokens-page-row-selected"><b>Selected row</b><small>--bg-selected</small></span>
      <span className="tokens-page-status tokens-page-row tokens-page-row-disabled"><b>Disabled</b><small>--bg-disabled</small></span>
      <span className="tokens-page-status tokens-page-row tokens-page-edge tokens-page-row-focus"><b>Focus</b><small>--border-focus</small></span>
    </div>)
  if (group === 'Secondary') return (
    <div className="tokens-page-states">
      <span className="tokens-page-button sec">Default</span><span className="tokens-page-button sec hov">Hover</span><span className="tokens-page-button sec prs">Pressed</span>
      <span className="tokens-page-button sec is-disabled">Disabled</span><span className="tokens-page-button ghost">Ghost</span>
    </div>)
  return (
    <div className={'tokens-page-states family-states-' + F}>
      <span className="tokens-page-button fam">{group === 'Danger' ? 'Delete' : 'Default'}</span><span className="tokens-page-button fam hov">Hover</span>
      <span className="tokens-page-button fam prs">Pressed</span><span className="tokens-page-button fam is-disabled">Disabled</span>
      <span className="tokens-page-badge">{group} badge</span>
      <span className="tokens-page-callout"><Icon name={group === 'Danger' ? 'warn' : group === 'Warning' ? 'warn' : group === 'Info' ? 'info' : 'checkCircle'} />{group} callout, text and icon</span>
      <span className="tokens-page-selected">Selected option</span>
    </div>)
}

export function Tokens() {
  const [vals, setVals] = useState({})
  // Values are read from the page's own swatches once they render (data-token), so every hex is what the browser really draws.
  useEffect(() => {
    const v = {}
    for (const el of document.querySelectorAll('[data-token]')) v[el.dataset.token] = hexOf(getComputedStyle(el).backgroundColor)
    for (const [n] of Z) v[n] = varOf(n)
    for (const [n] of SHADOW) v[n] = varOf(n)
    setVals(v)
  }, [])
  const bgHex = on => on === 'white' ? '#FFFFFF' : vals[on]
  return (
    <div className="tokens-page">
      <div className="page-hero"><h1>Design tokens</h1></div>
      <div className="tokens-page-body">
        <section className="tokens-page-intro">
          <p>Peerlist's palette, built as Stripe builds accessible colour systems. 5 scales share 1 lightness curve, so a step means the same contrast in every colour. <b>Any 2 steps 5 levels apart reach 4.5:1</b> (text); <b>4 levels apart reach 3:1</b> (icons, large text, edges that carry meaning). Components use the semantic tokens below, never a step or a hex.</p>
          <p className="tokens-page-src">Defined in <code>src/tokens.js</code>, scales in <code>scripts/build-tokens.mjs</code>, checked by <code>tests/tokens.test.mjs</code> and <code>tests/palette-audit.mjs</code>.</p>
        </section>

        <section aria-labelledby="tokens-page-scales"><h2 id="tokens-page-scales">Scales</h2>
          <div className="tokens-page-scales">{Object.entries(SCALES.scales).map(([name, sc]) => (
            <div key={name} className="tokens-page-scale"><b className="tokens-page-scale-count">{name}</b>
              {SCALES.steps.map(s => { const h = sc[s], onW = ratio(h, '#FFFFFF')
                return <span key={s} className={`tokens-page-swatch scale-swatch-${name}-${s}`} title={`--${name}-${s} ${h}`}>
                  <b>{s}</b><small>{h}</small><small>{onW.toFixed(1)}:1 on white</small></span> })}
            </div>))}</div>
        </section>

        {Object.entries(COLOR).map(([group, list]) => (
          <section key={group} aria-labelledby={'tk-' + group}><h2 id={'tk-' + group}>{group}</h2>
            <States group={group} />
            <table className="tokens-page-table">
              <thead><tr><th scope="col">Token</th><th scope="col">Value</th><th scope="col">Use</th><th scope="col">Contrast test</th></tr></thead>
              <tbody>{list.map(([name, value, use, on, min]) => { const h = vals[name], bg = on && bgHex(on), r = h && bg ? ratio(h, bg) : null
                return <tr key={name}>
                  <td><span className={'tokens-page-chip token-swatch-' + name.slice(2)} data-token={name} /><code>{name}</code></td>
                  <td><code>{value}</code><small>{h}</small></td>
                  <td>{use}</td>
                  <td>{on ? <span className={'tokens-page-test ' + (r >= min ? 'pass' : 'fail')}><span className={'tokens-page-pair token-pair-' + name.slice(2)}>Aa</span>
                    {r ? r.toFixed(2) : '…'}:1 on <code>{on}</code> · needs {min}:1<b>{r >= min ? 'Pass' : 'Fail'}</b></span> : <span className="tokens-page-not-applicable">Background or decorative</span>}</td>
                </tr> })}</tbody>
            </table>
          </section>))}

        <section aria-labelledby="tk-z"><h2 id="tk-z">Layers (z-index)</h2>
          <table className="tokens-page-table"><thead><tr><th scope="col">Token</th><th scope="col">Value</th><th scope="col">Use</th></tr></thead>
            <tbody>{Z.map(([n, v, use]) => <tr key={n}><td><code>{n}</code></td><td>{vals[n] ?? v}</td><td>{use}</td></tr>)}</tbody></table>
        </section>

        <section aria-labelledby="tk-sh"><h2 id="tk-sh">Elevation (shadows)</h2>
          <div className="tokens-page-shadows">{SHADOW.map(([n, v, use]) => <div key={n} className={'tokens-page-shadow shadow-preview-' + n.slice(2)}><code>{n}</code><small>{use}</small></div>)}</div>
        </section>
      </div>
    </div>
  )
}
