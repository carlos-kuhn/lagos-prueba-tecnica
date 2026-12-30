import { useState } from 'react'
import { api } from '../api'
import { categoryIcon, categoryLabel } from '../format'
import Message from './Message'
import ProductDetail from './ProductDetail'
import ScoreBadge from './ScoreBadge'

const BARCODE = /^\d{8,14}$/ // un código de barras EAN tiene entre 8 y 14 dígitos
const SUGGESTIONS = ['Leche', 'Colun', 'Quinoa', 'Aceite de oliva', '7802920777542']

// Búsqueda por nombre, marca o código de barras, y análisis del producto elegido
export default function ProductSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  async function search(text) {
    setError(null)
    if (BARCODE.test(text)) {
      setSelected(text) // un código escaneado o escrito va directo al análisis
      return
    }
    setSelected(null)
    setLoading(true)
    try {
      const found = await api.searchProducts(text)
      setResults([...found].sort((a, b) => b.scores.total - a.scores.total)) // los más sostenibles primero
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    const text = query.trim()
    if (text) search(text)
  }

  function applySuggestion(text) {
    setQuery(text)
    search(text)
  }

  return (
    <section>
      <form className="card search-card" onSubmit={handleSubmit}>
        <h2>Analiza cualquier producto</h2>
        <p className="hint">Escribe un nombre, una marca o el código de barras del envase.</p>
        <div className="search">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej.: leche, Colun o 7802920777542"
            aria-label="Buscar producto"
          />
          <button type="submit" disabled={loading || !query.trim()}>
            {loading ? 'Buscando…' : 'Analizar'}
          </button>
        </div>
        <div className="suggestions">
          <span className="hint">Prueba con:</span>
          {SUGGESTIONS.map((text) => (
            <button key={text} type="button" className="chip small" onClick={() => applySuggestion(text)}>
              {text}
            </button>
          ))}
        </div>
      </form>

      {error && <Message type="error" text={error} />}

      {selected && <ProductDetail key={selected} barcode={selected} onBack={() => setSelected(null)} />}

      {!selected && results?.length === 0 && (
        <Message type="info" text="No encontramos productos con esa búsqueda. Prueba con otra palabra." />
      )}

      {!selected && results?.length > 0 && (
        <>
          <p className="hint">
            {results.length} {results.length === 1 ? 'producto' : 'productos'}, ordenados del más al menos sostenible
          </p>
          <ul className="product-list">
            {results.map((p) => (
              <li key={p.id}>
                <button className="product-item" onClick={() => setSelected(p.barcode)}>
                  <ScoreBadge value={p.scores.total} />
                  <span className="product-item-name">
                    <strong>{p.name}</strong>
                    <span className="muted">
                      {p.brand} · {p.quantity} {p.unit}
                    </span>
                  </span>
                  <span className="tag">
                    <span aria-hidden="true">{categoryIcon(p.category)}</span> {categoryLabel(p.category)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
