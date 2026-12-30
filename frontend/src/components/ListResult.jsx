import { useState } from 'react'
import { categoryIcon, categoryLabel, clp, kg, scoreLabel } from '../format'
import ProductModal from './ProductModal'
import ScoreBadge from './ScoreBadge'
import ScoreHelp from './ScoreHelp'

// Resultado de la mochila: la mejor lista, su ahorro e impacto, y la comparación entre tiendas.
// El usuario puede elegir otra tienda en la comparación y abrir el detalle de cada producto.
// Si el presupuesto no alcanza, la lista sugerida se puede editar ahí mismo y se recalcula sola.
export default function ListResult({
  result,
  items,
  budget,
  updating,
  onShowHelp,
  onChangeQuantity,
  onRemove,
  onSetBudget,
}) {
  const [selectedStoreId, setSelectedStoreId] = useState(null)
  const [openBarcode, setOpenBarcode] = useState(null)

  const modal = openBarcode && <ProductModal barcode={openBarcode} onClose={() => setOpenBarcode(null)} />

  if (!result.feasible) {
    const missing = result.min_budget - budget
    return (
      <div className={`card result ${updating ? 'is-updating' : ''}`}>
        {updating && <UpdatingBadge />}
        <div className="message warning over-budget">
          <p>
            <strong>Tu presupuesto no alcanza.</strong> La lista más barata posible cuesta{' '}
            <strong>{clp(result.min_budget)}</strong>
            {missing > 0 && (
              <>
                {' '}
                y tienes {clp(budget)}: te faltan <strong>{clp(missing)}</strong>
              </>
            )}
            .
          </p>
          <p>Quita productos o baja cantidades aquí abajo: la lista se recalcula sola.</p>
          {missing > 0 && (
            <button className="secondary" onClick={() => onSetBudget(result.min_budget)}>
              O usa {clp(result.min_budget)} como presupuesto
            </button>
          )}
        </div>

        <h3>Lista más barata posible · {result.suggestion.store.name}</h3>
        <EditableItems
          list={result.suggestion}
          items={items}
          onOpen={setOpenBarcode}
          onChangeQuantity={onChangeQuantity}
          onRemove={onRemove}
        />
        {modal}
      </div>
    )
  }

  const best = result.best
  const lists = [best, ...result.alternatives] // una lista óptima por tienda, la mejor primero
  const shown = lists.find((list) => list.store.id === selectedStoreId) ?? best
  const isBest = shown === best
  const budgetUsed = Math.min(100, (shown.total_price / result.budget) * 100)
  const saves = shown.savings >= 0
  const lessCo2 = shown.co2_avoided_kg >= 0

  return (
    <div className={`card result ${updating ? 'is-updating' : ''}`}>
      {updating && <UpdatingBadge />}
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
        {/* Comparación con una compra promedio: se dice en palabras, sin signos negativos.
            Pagar más no es un error: es el precio de elegir productos más sostenibles. */}
        <Stat
          icon="💰"
          label="Frente a una compra promedio"
          value={saves ? `Ahorras ${clp(shown.savings)}` : `Pagas ${clp(-shown.savings)} más`}
          hint={saves ? 'eligiendo mejor en cada categoría' : 'a cambio de productos más sostenibles'}
          tone={saves ? 'positive' : undefined}
        />
        <Stat
          icon="🌍"
          label="Huella de carbono"
          value={lessCo2 ? `Evitas ${kg(shown.co2_avoided_kg)}` : `${kg(-shown.co2_avoided_kg)} más`}
          hint={lessCo2 ? 'de CO₂ frente a una compra promedio' : 'de CO₂ que una compra promedio'}
          tone={lessCo2 ? 'positive' : undefined}
        />
      </div>

      <p className="hint">Toca un producto para ver su detalle.</p>
      <ListItems list={shown} onOpen={setOpenBarcode} />
      <ScoreHelp onShowHelp={onShowHelp} />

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
                  <th className="number">vs. compra promedio</th>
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
                    <td className={`number ${list.savings >= 0 ? 'positive-text' : 'muted'}`}>
                      {list.savings >= 0 ? `ahorras ${clp(list.savings)}` : `${clp(-list.savings)} más`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {modal}
    </div>
  )
}

function ListItems({ list, onOpen }) {
  return (
    <ul className="result-items">
      {list.items.map((item) => (
        <li key={item.category}>
          <button className="result-item" onClick={() => onOpen(item.barcode)}>
            <span className="result-icon" aria-hidden="true">
              {categoryIcon(item.category)}
            </span>
            <span className="result-product">
              <strong>{item.name}</strong>
              <span className="muted">
                {item.brand} · {categoryLabel(item.category)}
              </span>
            </span>
            <span className="result-price">
              <strong>{clp(item.subtotal)}</strong>
              <span className="muted">
                {item.quantity} × {clp(item.unit_price)}
              </span>
            </span>
            <ScoreBadge value={item.score} size="small" />
            <span className="chevron" aria-hidden="true">
              ›
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

// Lista editable (cuando no alcanza el presupuesto): la cantidad que se muestra es la que el usuario
// acaba de elegir, aunque el recálculo todavía no haya terminado
function EditableItems({ list, items, onOpen, onChangeQuantity, onRemove }) {
  const current = new Map(items.map((item) => [item.category, item.quantity]))
  const lines = list.items.filter((line) => current.has(line.category)) // oculta lo que ya se quitó

  return (
    <ul className="result-items editable">
      {lines.map((line) => {
        const quantity = current.get(line.category)
        return (
          <li key={line.category}>
            <button className="result-item" onClick={() => onOpen(line.barcode)}>
              <span className="result-icon" aria-hidden="true">
                {categoryIcon(line.category)}
              </span>
              <span className="result-product">
                <strong>{line.name}</strong>
                <span className="muted">
                  {line.brand} · {clp(line.unit_price)} c/u
                </span>
              </span>
              <span className="result-price">
                <strong>{clp(line.unit_price * quantity)}</strong>
              </span>
            </button>
            <div className="stepper" role="group" aria-label={`Cantidad de ${categoryLabel(line.category)}`}>
              <button
                type="button"
                onClick={() => onChangeQuantity(line.category, -1)}
                disabled={quantity <= 1}
                aria-label="Quitar una unidad"
              >
                −
              </button>
              <span aria-live="polite">{quantity}</span>
              <button type="button" onClick={() => onChangeQuantity(line.category, 1)} aria-label="Agregar una unidad">
                +
              </button>
            </div>
            <button
              type="button"
              className="icon-button"
              onClick={() => onRemove(line.category)}
              aria-label={`Quitar ${categoryLabel(line.category)} de la lista`}
              title="Quitar de la lista"
            >
              ✕
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function UpdatingBadge() {
  return (
    <span className="updating-badge" role="status">
      Actualizando…
    </span>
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
