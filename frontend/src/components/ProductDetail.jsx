import { useEffect, useState } from 'react'
import { api } from '../api'
import { capitalize, clp, letter } from '../format'
import Message from './Message'
import ScoreBadge from './ScoreBadge'
import ScoreBars from './ScoreBars'

const FIELD_NAMES = { green_score: 'Green-Score', nutriscore: 'Nutri-Score', nova: 'NOVA', co2_per_kg: 'CO₂' }

// Análisis completo de un producto: scoring, indicadores de sostenibilidad y precios por tienda
export default function ProductDetail({ barcode, onBack }) {
  const [product, setProduct] = useState(null)
  const [error, setError] = useState(null)

  // El padre usa key={barcode}: al cambiar de producto el componente se recrea con el estado limpio
  useEffect(() => {
    api.product(barcode).then(setProduct).catch((e) => setError(e.message))
  }, [barcode])

  if (error) return <Message type="error" text={error} onBack={onBack} />
  if (!product) return <p className="muted">Cargando análisis…</p>

  const estimated = product.estimated.map((field) => FIELD_NAMES[field]).join(', ')
  return (
    <article className="card">
      <button className="link" onClick={onBack}>← Volver</button>

      <header className="product-header">
        <div>
          <p className="muted">
            {capitalize(product.category)} · {product.quantity} {product.unit} · código {product.barcode}
          </p>
          <h2>{product.name}</h2>
          <p className="brand">{product.brand}</p>
        </div>
        <div className="total-score">
          <ScoreBadge value={product.scores.total} size="large" />
          <span className="muted">Scoring total</span>
        </div>
      </header>

      <ScoreBars scores={product.scores} />

      <div className="indicators">
        <Indicator label="Green-Score" value={letter(product.green_score)} hint="Impacto ambiental" />
        <Indicator label="Nutri-Score" value={letter(product.nutriscore)} hint="Calidad nutricional" />
        <Indicator label="NOVA" value={product.nova ?? '—'} hint="1 = sin procesar · 4 = ultraprocesado" />
        <Indicator label="CO₂" value={`${product.co2_per_kg} kg`} hint="por kg de producto" />
      </div>
      {estimated && <p className="note">* Valores estimados a partir de su categoría o marca: {estimated}.</p>}

      <h3>Precios por tienda</h3>
      <table>
        <tbody>
          {product.prices.map((p, i) => (
            <tr key={p.store} className={i === 0 ? 'best-row' : ''}>
              <td>{p.store}</td>
              <td className="number">{clp(p.price)}</td>
              <td className="muted">{i === 0 ? 'Más barato' : `+${clp(p.price - product.prices[0].price)}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  )
}

function Indicator({ label, value, hint }) {
  return (
    <div className="indicator">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
      <small className="muted">{hint}</small>
    </div>
  )
}
