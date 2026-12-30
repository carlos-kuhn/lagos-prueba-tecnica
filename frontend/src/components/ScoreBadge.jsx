import { scoreLevel } from '../format'

// Círculo con el scoring total (0 a 100), coloreado según qué tan bueno es
export default function ScoreBadge({ value, size = 'normal' }) {
  if (value == null) return null
  return <span className={`score-badge ${scoreLevel(value)} ${size}`}>{Math.round(value)}</span>
}
