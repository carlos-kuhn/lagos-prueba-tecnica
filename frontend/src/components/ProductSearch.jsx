import { useEffect, useId, useState } from 'react'
import { api } from '../api'
import { categoryIcon, categoryLabel, normalize } from '../format'
import Message from './Message'
import ProductDetail from './ProductDetail'
import ScoreBadge from './ScoreBadge'

const BARCODE = /^\d{8,14}$/ // un código de barras EAN tiene entre 8 y 14 dígitos
const TYPE_LABELS = { category: 'Categoría', brand: 'Marca', product: 'Producto' }
const LIMITS = { category: 3, brand: 3, product: 6 } // máximo de sugerencias de cada tipo

// Búsqueda con autocompletado (categorías, marcas y productos) y análisis del producto elegido.
// El catálogo se carga una vez y se filtra en el navegador: las sugerencias aparecen al instante.
export default function ProductSearch({ onShowHelp }) {
  const [catalog, setCatalog] = useState([])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [results, setResults] = useState(null) // { title, products }
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(null)
  const listId = useId()

  useEffect(() => {
    api.searchProducts('').then(setCatalog).catch((e) => setError(e.message))
  }, [])

  const suggestions = buildSuggestions(catalog, query)
  const showList = open && suggestions.length > 0

  function showProducts(title, products) {
    setSelected(null)
    setResults({ title, products: [...products].sort((a, b) => b.scores.total - a.scores.total) })
  }

  function choose(suggestion) {
    setOpen(false)
    setActive(-1)
    setQuery(suggestion.label)
    if (suggestion.type === 'product') {
      setSelected(suggestion.barcode)
    } else if (suggestion.type === 'brand') {
      showProducts(`Productos de ${suggestion.label}`, catalog.filter((p) => p.brand === suggestion.value))
    } else {
      showProducts(categoryLabel(suggestion.value), catalog.filter((p) => p.category === suggestion.value))
    }
  }

  function searchText(text) {
    setOpen(false)
    if (BARCODE.test(text)) {
      setSelected(text) // un código escaneado o escrito va directo al análisis
      return
    }
    const q = normalize(text)
    showProducts(
      `Resultados para "${text}"`,
      catalog.filter((p) => normalize(`${p.name} ${p.brand} ${categoryLabel(p.category)}`).includes(q)),
    )
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown' && suggestions.length > 0) {
      event.preventDefault()
      setOpen(true)
      setActive((i) => (i + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp' && suggestions.length > 0) {
      event.preventDefault()
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
    } else if (event.key === 'Escape') {
      setOpen(false)
      setActive(-1)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (showList && active >= 0) choose(suggestions[active])
    else if (query.trim()) searchText(query.trim())
  }

  return (
    <section>
      <form className="card search-card" onSubmit={handleSubmit} role="search">
        <h2>Analiza cualquier producto</h2>
        <p className="hint">Escribe un producto, una marca, una categoría o el código de barras del envase.</p>

        <div className="search">
          <div className="combobox">
            <span className="search-icon" aria-hidden="true">
              🔍
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setOpen(true)
                setActive(-1)
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onKeyDown={handleKeyDown}
              placeholder={catalog.length ? 'Ej.: leche, Colun, quinoa o 7802920777542' : 'Cargando productos…'}
              role="combobox"
              aria-label="Buscar producto, marca o categoría"
              aria-expanded={showList}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
              autoComplete="off"
            />
            {showList && (
              <ul className="suggestion-list" id={listId} role="listbox">
                {suggestions.map((s, i) => (
                  <li
                    key={`${s.type}-${s.value}`}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={i === active ? 'active' : ''}
                    onMouseDown={(e) => e.preventDefault()} // evita que el input pierda el foco antes del clic
                    onClick={() => choose(s)}
                    onMouseEnter={() => setActive(i)}
                  >
                    <span className="suggestion-icon" aria-hidden="true">
                      {s.icon}
                    </span>
                    <span className="suggestion-text">
                      <Highlight text={s.label} query={query} />
                      {s.detail && <small className="muted">{s.detail}</small>}
                    </span>
                    <span className={`type-tag ${s.type}`}>{TYPE_LABELS[s.type]}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button type="submit" disabled={!query.trim()}>
            Buscar
          </button>
        </div>
      </form>

      {error && <Message type="error" text={error} />}

      {selected && (
        <ProductDetail
          key={selected}
          barcode={selected}
          onBack={() => setSelected(null)}
          onShowHelp={onShowHelp}
          onSelectProduct={(barcode) => {
            setSelected(barcode)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      )}

      {!selected && results?.products.length === 0 && (
        <Message type="info" text="No encontramos productos con esa búsqueda. Prueba con otra palabra." />
      )}

      {!selected && results?.products.length > 0 && (
        <>
          <div className="results-title">
            <h3>{results.title}</h3>
            <p className="hint">
              {results.products.length} {results.products.length === 1 ? 'producto' : 'productos'}, del más al menos
              sostenible
            </p>
          </div>
          <ul className="product-list">
            {results.products.map((p) => (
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

// Sugerencias para el texto escrito: primero categorías, luego marcas y luego productos
function buildSuggestions(catalog, query) {
  const q = normalize(query.trim())
  if (!q) return []

  const count = (key, value) => catalog.filter((p) => p[key] === value).length
  const plural = (n) => `${n} ${n === 1 ? 'producto' : 'productos'}`

  const categories = [...new Set(catalog.map((p) => p.category))]
    .filter((c) => normalize(categoryLabel(c)).includes(q))
    .slice(0, LIMITS.category)
    .map((c) => ({ type: 'category', value: c, label: categoryLabel(c), icon: categoryIcon(c), detail: plural(count('category', c)) }))

  const brands = [...new Set(catalog.map((p) => p.brand))]
    .filter((b) => normalize(b).includes(q))
    .slice(0, LIMITS.brand)
    .map((b) => ({ type: 'brand', value: b, label: b, icon: '🏷️', detail: plural(count('brand', b)) }))

  const products = catalog
    .filter((p) => normalize(`${p.name} ${p.brand}`).includes(q) || p.barcode.startsWith(q))
    .slice(0, LIMITS.product)
    .map((p) => ({
      type: 'product',
      value: p.barcode,
      barcode: p.barcode,
      label: p.name,
      icon: categoryIcon(p.category),
      detail: `${p.brand} · ${p.quantity} ${p.unit}`,
    }))

  return [...categories, ...brands, ...products]
}

// Resalta en negrita la parte del texto que coincide con lo escrito (sin importar tildes ni mayúsculas)
function Highlight({ text, query }) {
  const q = normalize(query.trim())
  const chars = [...text]
  // Solo se resalta si cada carácter normalizado ocupa una posición (así los índices coinciden)
  if (!q || !chars.every((c) => normalize(c).length === 1)) return <span>{text}</span>
  const start = normalize(text).indexOf(q)
  if (start < 0) return <span>{text}</span>
  return (
    <span>
      {chars.slice(0, start).join('')}
      <mark>{chars.slice(start, start + q.length).join('')}</mark>
      {chars.slice(start + q.length).join('')}
    </span>
  )
}
