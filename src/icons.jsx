// Microsoft Fluent UI System Icons (22 Oct 2026, Mothi: "use fluenticons.co" for every icon in the app), 20px grid. Was Lucide,
// before that Material Symbols Rounded. The names below are Raya's; scripts/build-icons.mjs maps each to a Fluent icon and writes
// icons.generated.js (npm run icons). No size prop on purpose; the .icon-glyph span still sizes and colours every icon.
// Regular (outline) is the default. Its strokes are drawn about 1.5px wide at 16px (linear.css .icon-glyph.reg), not Fluent's 1px.
// Fill rule (strict, 22 Oct 2026, Mothi: "use fill icons wherever required, follow strict guidelines, for consistency"):
//   1. Filled means state, never decoration. An icon is filled when its control is ON: the current page (aria-current), the
//      selected tab or option (aria-selected), a pressed toggle (aria-pressed), a checked item (aria-checked), or .on.
//      That happens in CSS (linear.css, "Fill rule"), so no screen has to remember it.
//   2. Status and media glyphs are always filled: warn, checkCircle, verified, play, pause, and Raya's spark (FILL_BY_DEFAULT).
//   3. Everything else is Regular: actions, inputs, list rows, menus, empty states.
//   fill={true|false} still forces 1 icon either way; use it only for rule 1 cases the CSS cannot see (e.g. a liked reply).
import { ICONS, FILLED } from './icons.generated'
import { flags } from './app/flags'
import { Icon as RayaIcon } from './components/icons'

const FILL_BY_DEFAULT = new Set(['warn', 'checkCircle', 'verified', 'play', 'pause', 'spark'])

// title: a tooltip of 6 words or fewer. With title (or aria-label) the icon is read as an image with that label; else it is hidden.
export default function Icon({ name, fill, className = '', title, 'aria-label': label }) {
  const named = label || title
  if (flags.shell && (name === 'dotsH' || name === 'dots')) return <RayaIcon name="more" size="sm" className={className} label={named} />
  const key = ICONS[name] ? name : 'dotsH'
  const solid = fill ?? FILL_BY_DEFAULT.has(key)
  // data-icon names the glyph (9 Nov 2026) so tests/icon-ontology.test.mjs can check 1 icon per entity across the app.
  // Both shapes render; CSS shows the filled one when the icon is forced (fill) or its control is ON (rule 1).
  return <span data-icon={key} className={'icon-glyph ' + (solid ? 'fill ' : fill === false ? 'reg keep-regular ' : 'reg ') + className} {...(named ? { role: 'img', 'aria-label': named, title: title || label } : { 'aria-hidden': true })}>
    <svg className="icon-glyph-regular" viewBox="0 0 20 20" width="100%" height="100%" focusable="false" dangerouslySetInnerHTML={{ __html: ICONS[key] }} />
    <svg className="icon-glyph-filled" viewBox="0 0 20 20" width="100%" height="100%" focusable="false" dangerouslySetInnerHTML={{ __html: FILLED[key] || ICONS[key] }} />
  </span>
}
