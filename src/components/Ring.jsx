import '../styles/guide.css'

// The setup progress ring. Moved from pages/Guide.jsx (23 Oct 2026, performance pass): the sidebar shows it on every page.
export function Ring({ n, total, size = 24 }) {
  const r = (size - 4) / 2, c = 2 * Math.PI * r, part = total ? n / total : 0
  return (
    <svg className={'setup-guide-ring' + (n === total ? ' full' : '')} width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} className="setup-guide-ring-track" />
      <circle cx={size / 2} cy={size / 2} r={r} className="setup-guide-ring-progress" strokeDasharray={`${Math.max(part * c, n ? 0 : 2)} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  )
}
