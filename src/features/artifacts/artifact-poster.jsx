import { Icon } from '@/components/icons'
import { accessLabel, levelOf, RECIPES, typeOf } from '@/artifacts'
import { userName } from '@/admin'

export function artifactFacts(state, artifact) {
  return [
    { key: 'type', text: typeOf(artifact).label },
    { key: 'owner', text: artifact.byId === state.user?.Id ? 'You' : userName(state, artifact.byId) },
    { key: 'access', text: accessLabel(artifact) },
  ]
}

/* Who can open it, as the card's status tag: private is neutral, named people info, the whole org success. */
const ACCESS_TONE = { me: 'neutral', people: 'info', org: 'success' }
export function artifactStatus(artifact) {
  return { label: accessLabel(artifact), tone: ACCESS_TONE[levelOf(artifact)] || 'neutral' }
}

/* Each card carries a tone from what it reads (the Agents cards' own-colour move): risk reads amber, people blue, an account teal,
   the rest the product green. Never violet: that stays AI only. */
const RECIPE_TONE = { risks: 'warning', reps: 'info', team: 'info', account: 'teal', promises: 'teal' }
export function artifactTone(artifact) {
  if (artifact.kind === 'scorecard') return 'info'
  return RECIPE_TONE[artifact.recipe] || 'primary'
}

// The same series tones the full dashboard uses (components/Charts.jsx), as CSS tones for the mini chart.
const BAR_TONE = { 0: 'muted', 1: 'primary', 2: 'info', 3: 'warning' }
const BAR_MAX = 7

function specOf(artifact) {
  if (!artifact.data) return null
  try {
    if (artifact.kind === 'scorecard') return { tiles: artifact.data.rows || [], charts: [] }
    const recipe = artifact.kind === 'page' ? RECIPES[artifact.recipe] : undefined
    return recipe?.view?.(artifact.data) || null
  } catch {
    return null
  }
}

// The first chart that is plain bars or columns over numbers, as up to 7 columns scaled to the tallest.
function miniChart(spec) {
  const chart = (spec?.charts || []).find(c => (!c.kind || ['cols', 'stack'].includes(c.kind)) && (c.rows || []).some(r => Number(r.v) > 0))
  if (!chart) return null
  const keys = (chart.series || []).map(s => s.key)
  const sumOf = row => (keys.length ? keys : ['v']).reduce((t, k) => t + (Number(row[k]) || 0), 0)
  const rows = chart.rows.slice(0, BAR_MAX)
  const max = Math.max(1, ...rows.map(sumOf))
  const seriesTone = chart.series?.[0]?.tone ?? 1
  return {
    title: chart.title,
    bars: rows.map((row, index) => ({
      key: `${row.name}-${index}`, name: row.name,
      share: Math.max(6, Math.round(sumOf(row) / max * 100)),
      tone: BAR_TONE[chart.mark ? (row.name === chart.mark ? 1 : 0) : row.tone ?? seriesTone] || 'primary',
    })),
  }
}

/* The artifact, small: its own KPI tiles and its first chart, drawn from the saved data, in a framed stage. It is a picture of the
   page, so it is hidden from assistive tech; the card's title link is the control. */
export function ArtifactPreview({ artifact }) {
  const spec = specOf(artifact)
  const tiles = (spec?.tiles || []).filter(tile => tile?.label && ['string', 'number'].includes(typeof tile.value)).slice(0, 3)
  const chart = miniChart(spec)
  if (!tiles.length && !chart) return <div data-artifact-stage="" data-empty="" aria-hidden="true">
    <div data-artifact-page="">
      <span data-artifact-doc-tile=""><Icon name={typeOf(artifact).icon} size="md" variant="bulk" /></span>
      <span data-artifact-doc-line="" />
      <span data-artifact-doc-line="" data-short="" />
      <span data-artifact-doc-line="" />
    </div>
  </div>
  return <div data-artifact-stage="" aria-hidden="true">
    <div data-artifact-page="">
      {tiles.length > 0 && <div data-artifact-kpis="" data-count={tiles.length}>
        {tiles.map(({ label, value }, index) => <div key={`${label}-${index}`} data-artifact-kpi="">
          <span>{label}</span><b>{value}</b>
        </div>)}
      </div>}
      {chart ? <div data-artifact-chart="">
        <span data-artifact-chart-title="">{chart.title}</span>
        <div data-artifact-bars="">
          {chart.bars.map(bar => <span key={bar.key} data-artifact-bar={bar.tone} title={bar.name} style={{ '--bar-share': `${bar.share}%` }} />)}
        </div>
      </div> : <div data-artifact-rows="">
        {(spec?.tiles || []).slice(3, 6).map(({ label, value }, index) => <div key={`${label}-${index}`}><span>{label}</span><b>{value}</b></div>)}
      </div>}
    </div>
  </div>
}

// Kept for the list layout and any older caller: the type poster or the saved metrics, now the visual preview.
export const ArtifactPoster = ArtifactPreview
