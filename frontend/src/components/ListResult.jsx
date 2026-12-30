import { useState } from 'react'
import { categoryIcon, categoryLabel, clp, scoreLabel } from '../format'
import ScoreBadge from './ScoreBadge'
import ScoreHelp from './ScoreHelp'

// Resultado de la mochila: la mejor lista, su ahorro e impacto, y la comparación entre tiendas.
// El usuario puede elegir otra tienda en la comparación para ver la lista óptima de esa tienda.
export default function ListResult({ result }) {
  const [selectedStoreId, setSelectedStoreId] = useState(null)

  if (!result.feasible) {
    return (
      <div className="card result">
        <div className="message warning">
          <p>
            <strong>Tu presupuesto no alcanza para todas las categorías.</strong> Necesitas al menos{' '}
            <strong>{clp(result.min_budget)}</strong>. Esta es la lista más barata posible, en{' '}
            {result.suggestion.store.name}:
          </p>
        </div>
        <ListTable list={result.suggestion} />
      </div>
    )
  }

  const best = result.best
  const lists = [best, ...result.alternatives] // una lista óptima por tienda, la mejor primero
  const shown = lists.find((list) => list.store.id === selectedStoreId) ?? best
  const isBest = shown === best
  const budgetUsed = Math.min(100, (shown.total_price / result.budget) * 100)

  return (
    <div className="card result">
      <div className="result-header">
        <div>
          <p className="eyebrow">{isBest ? '★ Recomendada para ti' : 'Lista en otra tienda'}</p>
          <h2>{shown.store.name}</h2>
          <p className="muted">📍 {shown.store.address}</p>
        </div>
        {!isBest && (
          <button className="link" onClick={() => setSelectedStoreId(null)}>
            ← Volver a la recomendada
          </button>
        )}
      </div>

      <div className="budget-meter" aria-label={`Usas ${Math.round(budgetUsed)}% de tu presupuesto`}>
        <div className="budget-meter-labels">
          <span>
            Total <strong>{clp(shown.total_price)}</strong>
          </span>
          <span className="muted">
            te sobran {clp(result.budget - shown.total_price)} de {clp(result.budget)}
          </span>
        </div>
        <div className="budget-meter-track">
          <div className="budget-meter-fill" style={{ width: `${budgetUsed}%` }} />
        </div>
      </div>

      <div className="summary">
        <Stat
          icon="🌿"
          label="Score promedio"
          value={<ScoreBadge value={shown.average_score} />}
          hint={scoreLabel(shown.average_score)}
        />
        <Stat
          icon="💰"
          label={shown.savings >= 0 ? 'Ahorro' : 'Sobrecosto'}
          value={clp(Math.abs(shown.savings))}
          hint="vs. una compra promedio"
          tone={shown.savings >= 0 ? 'positive' : 'negative'}
        />
        <Stat
          icon="🌍"
          label={shown.co2_avoided_kg >= 0 ? 'CO₂ evitado' : 'CO₂ adicional'}
          value={`${Math.abs(shown.co2_avoided_kg)} kg`}
          hint="vs. una compra promedio"
          tone={shown.co2_avoided_kg >= 0 ? 'positive' : 'negative'}
        />
      </div>

      <ListTable list={shown} />
      <ScoreHelp />

      {result.alternatives.length > 0 && (
        <>
          <h3>Compara con otras tiendas</h3>
          <p className="hint">Toca una tienda para ver su lista optimizada.</p>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tienda</th>
                  <th className="number">Total</th>
                  <th className="number">Score</th>
                  <th className="number">Ahorro</th>
                </tr>
              </thead>
              <tbody>
                {lists.map((list) => (
                  <tr
                    key={list.store.id}
                    className={`selectable-row ${list === shown ? 'selected-row' : ''}`}
                    onClick={() => setSelectedStoreId(list.store.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelectedStoreId(list.store.id)}
                    tabIndex={0}
                    aria-selected={list === shown}
                  >
                    <td>
                      {list.store.name} {list === best && <span className="tag">★ Recomendada</span>}
                    </td>
                    <td className="number">{clp(list.total_price)}</td>
                    <td className="number">{list.average_score}</td>
                    <td className="number">{clp(list.savings)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

function ListTable({ list }) {
  return (
    <ul className="result-items">
      {list.items.map((item) => (
        <li key={item.category}>
          <span className="result-icon" aria-hidden="true">
            {categoryIcon(item.category)}
          </span>
          <div className="result-product">
            <strong>{item.name}</strong>
            <span className="muted">
              {item.brand} · {categoryLabel(item.category)}
            </span>
          </div>
          <div className="result-price">
            <strong>{clp(item.subtotal)}</strong>
            <span className="muted">
              {item.quantity} × {clp(item.unit_price)}
            </span>
          </div>
          <ScoreBadge value={item.score} size="small" />
        </li>
      ))}
    </ul>
  )
}

function Stat({ icon, label, value, hint, tone }) {
  return (
    <div className={`stat ${tone ?? ''}`}>
      <span className="stat-label">
        <span aria-hidden="true">{icon}</span> {label}
      </span>
      <strong>{value}</strong>
      <small className="muted">{hint}</small>
    </div>
  )
}
