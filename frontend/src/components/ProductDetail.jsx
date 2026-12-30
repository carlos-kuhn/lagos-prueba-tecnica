import { useEffect, useState } from 'react'
import { api } from '../api'
import Alternatives from './Alternatives'
import { categoryIcon, categoryLabel, clp, letter, scoreLabel } from '../format'
import Message from './Message'
import OpenFoodFactsDetails from './OpenFoodFactsDetails'
import ScoreBadge from './ScoreBadge'
import ScoreBars from './ScoreBars'
import ScoreHelp from './ScoreHelp'

// Análisis completo de un producto: scoring, indicadores, precios por tienda y la ficha de Open Food Facts
export default function ProductDetail({
  barcode,
  onBack,
  backLabel = '← Volver a los resultados',
  onShowHelp,
  onSelectProduct,
}) {
  const [product, setProduct] = useState(null)
  const [error, setError] = useState(null)

  // El padre usa key={barcode}: al cambiar de producto el componente se recrea con el estado limpio
  useEffect(() => {
    api.product(barcode).then(setProduct).catch((e) => setError(e.message))
  }, [barcode])

  if (error) return <Message type="error" text={error} onBack={onBack} />
  if (!product) return <p className="muted center loading">Cargando análisis…</p>

  const isEstimated = (field) => product.estimated.includes(field)
  const cheapest = product.prices[0]?.price

  return (
    <article className="card product-detail">
      <button className="link" onClick={onBack}>
        {backLabel}
      </button>

      <header className="product-header">
        <div>
          <p className="eyebrow">
            <span aria-hidden="true">{categoryIcon(product.category)}</span> {categoryLabel(product.category)}
          </p>
          <h2>{product.name}</h2>
          <p className="brand">
            {product.brand} · {product.quantity} {product.unit}
          </p>
          <p className="muted small">Código de barras {product.barcode}</p>
        </div>
        <div className="total-score">
          <ScoreBadge value={product.scores.total} size="large" />
          <span className="muted">{scoreLabel(product.scores.total)}</span>
        </div>
      </header>

      <ScoreBars scores={product.scores} />

      <div className="indicators">
        <Indicator label="Green-Score" hint="Impacto ambiental" estimated={isEstimated('green_score')}>
          <Grade value={product.green_score} />
        </Indicator>
        <Indicator label="Nutri-Score" hint="Calidad nutricional" estimated={isEstimated('nutriscore')}>
          <Grade value={product.nutriscore} />
        </Indicator>
        <Indicator label="NOVA" hint="1 sin procesar · 4 ultraprocesado" estimated={isEstimated('nova')}>
          <span className={`grade nova-${product.nova}`}>{product.nova ?? '—'}</span>
        </Indicator>
        <Indicator label="CO₂" hint="kg por kg de producto" estimated={isEstimated('co2_per_kg')}>
          <span className="co2">{product.co2_per_kg?.toLocaleString('es-CL') ?? '—'}</span>
        </Indicator>
      </div>
      {product.estimated.length > 0 && (
        <p className="note">* Valor estimado con la mediana de productos de su misma categoría o marca.</p>
      )}

      <h3>Dónde comprarlo</h3>
      <ul className="price-list">
        {product.prices.map((p) => (
          <li key={p.store} className={p.price === cheapest ? 'cheapest' : ''}>
            <span>{p.store}</span>
            <strong>{clp(p.price)}</strong>
            <span className="muted">{p.price === cheapest ? 'Más barato' : `+${clp(p.price - cheapest)}`}</span>
          </li>
        ))}
      </ul>

      <Alternatives
        barcode={product.barcode}
        quantity={product.quantity}
        unit={product.unit}
        onSelect={onSelectProduct}
      />
      <OpenFoodFactsDetails barcode={product.barcode} />
      <ScoreHelp onShowHelp={onShowHelp} />
    </article>
  )
}

function Grade({ value }) {
  const text = letter(value)
  return <span className={value == null ? 'grade na' : `grade grade-${text.toLowerCase()}`}>{text}</span>
}

function Indicator({ label, hint, estimated, children }) {
  return (
    <div className="indicator">
      <span className="indicator-label">
        {label}
        {estimated && (
          <abbr className="estimated" title="Valor estimado">
            *
          </abbr>
        )}
      </span>
      {children}
      <small className="muted">{hint}</small>
    </div>
  )
}
