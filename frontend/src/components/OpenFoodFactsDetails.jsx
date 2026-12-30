import { useEffect, useState } from 'react'
import { api } from '../api'

// Ficha del producto consultada en vivo a Open Food Facts (a través del backend).
// Se carga aparte del análisis: si la API externa falla o tarda, el resto de la página sigue funcionando.
export default function OpenFoodFactsDetails({ barcode }) {
  const [details, setDetails] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.productDetails(barcode).then(setDetails).catch((e) => setError(e.message))
  }, [barcode])

  return (
    <section className="off-details">
      <h3>Ficha del producto</h3>
      {error && <p className="muted">No pudimos cargar la ficha en este momento ({error}).</p>}
      {!error && !details && <p className="muted loading">Consultando Open Food Facts…</p>}
      {details && !details.found && <p className="muted">Este producto no tiene ficha en Open Food Facts.</p>}

      {details?.found && (
        <div className="off-grid">
          {details.image_url && <img src={details.image_url} alt="Envase del producto" loading="lazy" />}
          <div className="off-info">
            {details.ingredients && (
              <div>
                <h4>Ingredientes</h4>
                <p>{details.ingredients}</p>
              </div>
            )}
            {details.allergens.length > 0 && (
              <div>
                <h4>Alérgenos</h4>
                <div className="allergens">
                  {details.allergens.map((allergen) => (
                    <span key={allergen} className="allergen">
                      ⚠️ {allergen}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {details.nutrition.length > 0 && (
              <div>
                <h4>Información nutricional (por 100 g o 100 ml)</h4>
                <table className="nutrition">
                  <tbody>
                    {details.nutrition.map((n) => (
                      <tr key={n.name}>
                        <td>{n.name}</td>
                        <td className="number">
                          {n.value.toLocaleString('es-CL')} {n.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {details && (
        <p className="note">
          Fuente:{' '}
          <a href={details.source_url} target="_blank" rel="noreferrer">
            Open Food Facts
          </a>
        </p>
      )}
    </section>
  )
}
