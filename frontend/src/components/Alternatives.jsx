import { useEffect, useState } from 'react'
import { api } from '../api'
import { clp, kg } from '../format'
import ScoreBadge from './ScoreBadge'

// Sustitución inteligente: alternativas de la misma categoría que son una mejor compra,
// con el motivo de cada sugerencia. Tocar una alternativa abre su análisis.
export default function Alternatives({ barcode, quantity, unit, onSelect }) {
  const amount = `${quantity} ${unit}` // las alternativas se comparan para esta misma cantidad
  const [alternatives, setAlternatives] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.alternatives(barcode).then(setAlternatives).catch((e) => setError(e.message))
  }, [barcode])

  return (
    <section className="alternatives">
      <h3>Alternativas mejores</h3>
      {error && <p className="muted">No pudimos cargar las alternativas ({error}).</p>}
      {!error && !alternatives && <p className="muted loading">Buscando alternativas…</p>}
      {alternatives?.length === 0 && (
        <p className="message info">🏆 Ya es una de las mejores opciones de su categoría.</p>
      )}

      {alternatives?.length > 0 && (
        <>
          <p className="hint">El ahorro y el CO₂ se calculan para la misma cantidad ({amount}).</p>
          <ul className="alternative-list">
            {alternatives.map((alt) => (
              <li key={alt.id}>
                <button className="alternative" onClick={() => onSelect?.(alt.barcode)} disabled={!onSelect}>
                  <ScoreBadge value={alt.scores.total} />
                  <span className="alternative-info">
                    <strong>{alt.name}</strong>
                    <span className="muted">
                      {alt.brand} · {alt.quantity} {alt.unit} · desde {clp(alt.best_price)}
                    </span>
                    <span className="reasons">
                      {alt.score_gain > 0 && (
                        <span className="reason good">+{alt.score_gain.toLocaleString('es-CL')} de score</span>
                      )}
                      {alt.score_gain < 0 && (
                        <span className="reason">{alt.score_gain.toLocaleString('es-CL')} de score</span>
                      )}
                      {alt.savings > 0 && (
                        <span className="reason good">
                          Ahorras {clp(alt.savings)} por {amount}
                        </span>
                      )}
                      {alt.savings < 0 && (
                        <span className="reason">
                          {clp(-alt.savings)} más por {amount}
                        </span>
                      )}
                      {alt.co2_saved_kg > 0 && (
                        <span className="reason good">{kg(alt.co2_saved_kg)} menos de CO₂</span>
                      )}
                    </span>
                  </span>
                  {onSelect && (
                    <span className="chevron" aria-hidden="true">
                      ›
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
