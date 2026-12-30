import { scoreLevel } from '../format'

const AXES = [
  { key: 'economic', label: 'Económico' },
  { key: 'environmental', label: 'Ambiental' },
  { key: 'social', label: 'Social' },
]

// Barras con el puntaje de cada eje del scoring
export default function ScoreBars({ scores }) {
  return (
    <div className="score-bars">
      {AXES.map(({ key, label }) => {
        const value = scores[key]
        return (
          <div key={key} className="score-bar">
            <span className="score-bar-label">{label}</span>
            <div className="score-bar-track">
              <div className={`score-bar-fill ${scoreLevel(value ?? 0)}`} style={{ width: `${value ?? 0}%` }} />
            </div>
            <span className="score-bar-value">{value == null ? '—' : Math.round(value)}</span>
          </div>
        )
      })}
    </div>
  )
}
