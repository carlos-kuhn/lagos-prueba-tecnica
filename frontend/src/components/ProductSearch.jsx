import { useState } from 'react'
import { api } from '../api'
import { capitalize } from '../format'
import Message from './Message'
import ProductDetail from './ProductDetail'
import ScoreBadge from './ScoreBadge'

const BARCODE = /^\d{8,14}$/ // un código de barras EAN tiene entre 8 y 14 dígitos

// Búsqueda por nombre, marca o código de barras, y análisis del producto elegido
export default function ProductSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const text = query.trim()
    if (!text) return
    setError(null)
    if (BARCODE.test(text)) {
      setSelected(text) // un código escaneado o escrito va directo al análisis
      return
    }
    setSelected(null)
    setLoading(true)
    try {
      setResults(await api.searchProducts(text))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section>
      <form className="search" onSubmit={handleSubmit}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nombre, marca o código de barras (ej.: leche, Colun, 7802920777542)"
          aria-label="Buscar producto"
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Buscando…' : 'Analizar'}
        </button>
      </form>

      {error && <Message type="error" text={error} />}

      {selected && <ProductDetail key={selected} barcode={selected} onBack={() => setSelected(null)} />}

      {!selected && results?.length === 0 && (
        <Message type="info" text="No encontramos productos con esa búsqueda." />
      )}

      {!selected && results?.length > 0 && (
        <ul className="product-list">
          {results.map((p) => (
            <li key={p.id}>
              <button className="product-item" onClick={() => setSelected(p.barcode)}>
                <ScoreBadge value={p.scores.total} />
                <span className="product-item-name">
                  <strong>{p.name}</strong>
                  <span className="muted">
                    {' '}
                    · {p.brand} · {p.quantity} {p.unit}
                  </span>
                </span>
                <span className="tag">{capitalize(p.category)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
