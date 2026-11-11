/* Quota periods (11 Nov 2026). A period is a key: 'FY2026' (a calendar year) or '2026-Q4' (a quarter). Pure.
   The year starts in January. A fiscal year that starts elsewhere is not modelled. */
const RE = /^(?:FY(\d{4})|(\d{4})-Q([1-4]))$/
export const isPeriod = p => RE.test(String(p || ''))
export const yearOf = p => Number((RE.exec(p) || [])[1] || (RE.exec(p) || [])[2]) || null
export const isYear = p => /^FY/.test(String(p || ''))
export const periodOf = (at, grain = 'year') => { const d = new Date(at); return grain === 'year' ? `FY${d.getFullYear()}` : `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}` }
export const periodLabel = p => { const m = RE.exec(p || ''); return !m ? '' : m[1] ? `FY ${m[1]}` : `Q${m[3]} ${m[2]}` }
// The periods a quota can be set for around a date: this year, its 4 quarters, next year.
export const periodsNear = at => { const y = new Date(at).getFullYear(); return [`FY${y}`, ...[1, 2, 3, 4].map(q => `${y}-Q${q}`), `FY${y + 1}`] }
export const quartersOf = year => [1, 2, 3, 4].map(q => `${year}-Q${q}`)
// Is a 'YYYY-MM-DD' date inside the period?
export const inPeriod = (ymd, p) => { const m = RE.exec(p || ''), d = String(ymd || ''); if (!m || d.length < 7) return false
  return m[1] ? d.slice(0, 4) === m[1] : d.slice(0, 4) === m[2] && Math.floor((Number(d.slice(5, 7)) - 1) / 3) + 1 === Number(m[3]) }
// 'Q4 2026', '2026 Q4', 'FY2026', 'FY 26', '2026' in a sentence. null when the sentence names none.
export const parsePeriod = text => { const t = String(text || '')
  let m = /\bq([1-4])\s*(?:of\s*)?(?:fy\s*)?'?(\d{4}|\d{2})\b/i.exec(t) || null; if (m) return `${m[2].length === 2 ? '20' + m[2] : m[2]}-Q${m[1]}`
  m = /\b(\d{4})\s*-?\s*q([1-4])\b/i.exec(t); if (m) return `${m[1]}-Q${m[2]}`
  m = /\b(?:fy\s*'?|for\s+|in\s+)(\d{4}|\d{2})\b/i.exec(t); return m ? `FY${m[1].length === 2 ? '20' + m[1] : m[1]}` : null }
