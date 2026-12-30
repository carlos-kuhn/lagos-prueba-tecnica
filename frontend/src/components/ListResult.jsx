import { useState } from 'react'
import { capitalize, clp } from '../format'
import ScoreBadge from './ScoreBadge'

// Resultado de la mochila: la mejor lista, su ahorro e impacto, y la comparación entre tiendas.
// El usuario puede elegir otra tienda en la comparación para ver la lista óptima de esa tienda.
export default function ListResult({ result }) {
  const [selectedStoreId, setSelectedStoreId] = useState(null)

  if (!result.feasible) {
    return (
      <div className="card">
        <div className="message warning">
          <p>
            Tu presupuesto no alcanza para todas las categorías. Necesitas al menos{' '}
            <strong>{clp(result.min_budget)}</strong>. Esta es la lista más barata posible:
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

  return (
    <div className="card">
      <div className="result-header">
        <h2>{isBest ? 'Tu lista optimizada' : `Lista optimizada en ${shown.store.name}`}</h2>
        {isBest ? (
          <span className="tag">★ Recomendada</span>
        ) : (
          <button className="link" onClick={() => setSelectedStoreId(null)}>
            ← Volver a la recomendada
          </button>
        )}
      </div>
      <p className="muted">
        Compra todo en <strong>{shown.store.name}</strong> · {shown.store.address}
      </p>

      <div className="summary">
        <Stat label="Total" value={clp(shown.total_price)} hint={`de ${clp(result.budget)} de presupuesto`} />
        <Stat label="Score promedio" value={<ScoreBadge value={shown.average_score} />} hint="0 a 100" />
        <Stat
          label={shown.savings >= 0 ? 'Ahorro' : 'Sobrecosto'}
          value={clp(Math.abs(shown.savings))}
          hint="frente a una compra promedio"
        />
        <Stat
          label={shown.co2_avoided_kg >= 0 ? 'CO₂ evitado' : 'CO₂ adicional'}
          value={`${Math.abs(shown.co2_avoided_kg)} kg`}
          hint="frente a una compra promedio"
        />
      </div>

      <ListTable list={shown} />

      {result.alternatives.length > 0 && (
        <>
          <h3>Comparación con otras tiendas</h3>
          <p className="muted">Haz clic en una tienda para ver su lista optimizada.</p>
          <table>
            <thead>
              <tr>
                <th>Tienda</th>
                <th className="number">Total</th>
                <th className="number">Score promedio</th>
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
        </>
      )}
    </div>
  )
}

function ListTable({ list }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Categoría</th>
          <th>Producto</th>
          <th className="number">Cant.</th>
          <th className="number">Precio</th>
          <th className="number">Subtotal</th>
          <th className="number">Score</th>
        </tr>
      </thead>
      <tbody>
        {list.items.map((item) => (
          <tr key={item.category}>
            <td>{capitalize(item.category)}</td>
            <td>
              {item.name} <span className="muted">· {item.brand}</span>
            </td>
            <td className="number">{item.quantity}</td>
            <td className="number">{clp(item.unit_price)}</td>
            <td className="number">{clp(item.subtotal)}</td>
            <td className="number">
              <ScoreBadge value={item.score} size="small" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Stat({ label, value, hint }) {
  return (
    <div className="stat">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
      <small className="muted">{hint}</small>
    </div>
  )
}
