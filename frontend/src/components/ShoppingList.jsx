import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { categoryIcon, categoryLabel, clp } from '../format'
import ListResult from './ListResult'
import Message from './Message'

const QUICK_BUDGETS = [10000, 20000, 30000, 50000]
const MAX_QUANTITY = 50
const UPDATE_DELAY_MS = 400 // espera antes de recalcular: varios clics seguidos generan una sola petición

// Generador de listas: el usuario elige categorías, cantidades y presupuesto.
// Después de generar la primera lista, cualquier cambio la recalcula automáticamente.
export default function ShoppingList({ onShowHelp }) {
  const [categories, setCategories] = useState([])
  const [items, setItems] = useState([
    { category: 'leche', quantity: 2 },
    { category: 'pan de molde', quantity: 1 },
  ])
  const [budget, setBudget] = useState(15000)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [liveUpdate, setLiveUpdate] = useState(false) // se activa al generar la primera lista
  const lastRequest = useRef(0)

  useEffect(() => {
    api.categories().then(setCategories).catch((e) => setError(e.message))
  }, [])

  const selected = new Set(items.map((item) => item.category))
  const units = items.reduce((sum, item) => sum + item.quantity, 0)

  async function optimize(currentItems, currentBudget) {
    // Si llegan respuestas en desorden, solo vale la de la última petición
    const requestId = ++lastRequest.current
    setError(null)
    setLoading(true)
    try {
      const response = await api.optimizeList({ budget: Number(currentBudget), items: currentItems })
      if (requestId === lastRequest.current) setResult(response)
    } catch (e) {
      if (requestId === lastRequest.current) setError(e.message)
    } finally {
      if (requestId === lastRequest.current) setLoading(false)
    }
  }

  // Recalcula la lista cuando cambian los productos o el presupuesto (solo si ya hay una lista)
  useEffect(() => {
    if (!liveUpdate || items.length === 0 || !Number(budget)) return
    const timer = setTimeout(() => optimize(items, budget), UPDATE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [items, budget, liveUpdate])

  function updateItems(newItems) {
    setItems(newItems)
    if (newItems.length === 0) setResult(null) // sin productos no hay lista que mostrar
  }

  function toggleCategory(category) {
    updateItems(
      selected.has(category)
        ? items.filter((item) => item.category !== category)
        : [...items, { category, quantity: 1 }],
    )
  }

  function changeQuantity(category, delta) {
    updateItems(
      items.map((item) =>
        item.category === category
          ? { ...item, quantity: Math.min(MAX_QUANTITY, Math.max(1, item.quantity + delta)) }
          : item,
      ),
    )
  }

  function removeCategory(category) {
    updateItems(items.filter((item) => item.category !== category))
  }

  function handleSubmit(event) {
    event.preventDefault()
    setLiveUpdate(true)
    optimize(items, budget)
  }

  return (
    <section className="planner">
      <form className="card" onSubmit={handleSubmit}>
        <Step number="1" title="¿Qué necesitas comprar?" hint="Toca una categoría para agregarla o quitarla." />
        <div className="chips">
          {categories.map(({ category }) => (
            <button
              key={category}
              type="button"
              className={selected.has(category) ? 'chip selected' : 'chip'}
              onClick={() => toggleCategory(category)}
              aria-pressed={selected.has(category)}
            >
              <span aria-hidden="true">{categoryIcon(category)}</span> {categoryLabel(category)}
            </button>
          ))}
        </div>

        <Step number="2" title="¿Cuántas unidades?" hint="Elegimos el mejor producto de cada categoría por ti." />
        {items.length === 0 ? (
          <p className="empty">Aún no agregas categorías. Elige al menos una arriba.</p>
        ) : (
          <ul className="selected-list">
            {items.map((item) => (
              <li key={item.category}>
                <span className="selected-name">
                  <span aria-hidden="true">{categoryIcon(item.category)}</span> {categoryLabel(item.category)}
                </span>
                <div className="stepper" role="group" aria-label={`Cantidad de ${categoryLabel(item.category)}`}>
                  <button
                    type="button"
                    onClick={() => changeQuantity(item.category, -1)}
                    disabled={item.quantity <= 1}
                    aria-label="Quitar una unidad"
                  >
                    −
                  </button>
                  <span aria-live="polite">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => changeQuantity(item.category, 1)}
                    disabled={item.quantity >= MAX_QUANTITY}
                    aria-label="Agregar una unidad"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => removeCategory(item.category)}
                  aria-label={`Quitar ${categoryLabel(item.category)}`}
                  title="Quitar"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}

        <Step number="3" title="¿Cuánto quieres gastar?" />
        <div className="budget-row">
          <label className="budget-input">
            <span>$</span>
            <input
              type="number"
              min="10"
              step="10"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              aria-label="Presupuesto en pesos"
            />
          </label>
          <div className="quick-budgets">
            {QUICK_BUDGETS.map((amount) => (
              <button
                key={amount}
                type="button"
                className={Number(budget) === amount ? 'chip selected' : 'chip'}
                onClick={() => setBudget(amount)}
              >
                {clp(amount)}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" className="primary-action" disabled={loading || items.length === 0 || !budget}>
          {loading && !result
            ? 'Buscando la mejor combinación…'
            : `Generar lista optimizada · ${items.length} ${items.length === 1 ? 'categoría' : 'categorías'}, ${units} ${units === 1 ? 'unidad' : 'unidades'}`}
        </button>
        {loading && !result && (
          <p className="hint center">Si es la primera visita, el servidor puede tardar unos segundos en despertar.</p>
        )}
      </form>

      {error && <Message type="error" text={error} />}
      {result && (
        <ListResult
          result={result}
          items={items}
          budget={Number(budget)}
          updating={loading}
          onShowHelp={onShowHelp}
          onChangeQuantity={changeQuantity}
          onRemove={removeCategory}
          onSetBudget={setBudget}
        />
      )}
    </section>
  )
}

function Step({ number, title, hint }) {
  return (
    <div className="step">
      <span className="step-number">{number}</span>
      <div>
        <h2>{title}</h2>
        {hint && <p className="hint">{hint}</p>}
      </div>
    </div>
  )
}
