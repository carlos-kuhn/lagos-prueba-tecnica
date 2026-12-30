import { useEffect, useState } from 'react'
import { api } from '../api'
import { capitalize } from '../format'
import ListResult from './ListResult'
import Message from './Message'

// Generador de listas: el usuario elige categorías, cantidades y presupuesto
export default function ShoppingList() {
  const [categories, setCategories] = useState([])
  const [items, setItems] = useState([{ category: 'leche', quantity: 2 }])
  const [budget, setBudget] = useState(15000)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.categories().then(setCategories).catch((e) => setError(e.message))
  }, [])

  const used = new Set(items.map((item) => item.category))
  const available = categories.filter((c) => !used.has(c.category))

  function updateItem(index, changes) {
    setItems(items.map((item, i) => (i === index ? { ...item, ...changes } : item)))
  }

  function addItem() {
    if (available.length > 0) setItems([...items, { category: available[0].category, quantity: 1 }])
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      setResult(await api.optimizeList({ budget: Number(budget), items }))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section>
      <form className="card list-form" onSubmit={handleSubmit}>
        <h2>¿Qué necesitas comprar?</h2>
        <p className="muted">
          Elige categorías y cantidades. LiquiVerde busca la combinación más sostenible que cabe en tu presupuesto.
        </p>

        {items.map((item, index) => (
          <div key={index} className="list-row">
            <select
              value={item.category}
              onChange={(e) => updateItem(index, { category: e.target.value })}
              aria-label="Categoría"
            >
              {categories
                .filter((c) => c.category === item.category || !used.has(c.category))
                .map((c) => (
                  <option key={c.category} value={c.category}>
                    {capitalize(c.category)}
                  </option>
                ))}
            </select>
            <input
              type="number"
              min="1"
              max="50"
              value={item.quantity}
              onChange={(e) => updateItem(index, { quantity: Number(e.target.value) })}
              aria-label="Cantidad"
            />
            <button
              type="button"
              className="link danger"
              onClick={() => setItems(items.filter((_, i) => i !== index))}
              disabled={items.length === 1}
            >
              Quitar
            </button>
          </div>
        ))}

        <button type="button" className="secondary" onClick={addItem} disabled={available.length === 0}>
          + Agregar categoría
        </button>

        <label className="budget">
          Presupuesto (CLP)
          <input type="number" min="10" step="10" value={budget} onChange={(e) => setBudget(e.target.value)} />
        </label>

        <button type="submit" disabled={loading || items.length === 0}>
          {loading ? 'Optimizando…' : 'Generar lista optimizada'}
        </button>
      </form>

      {error && <Message type="error" text={error} />}
      {result && <ListResult result={result} />}
    </section>
  )
}
