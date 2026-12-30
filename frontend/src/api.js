// Cliente de la API de LiquiVerde. La URL se configura con VITE_API_URL (ver .env.example).
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    throw new Error('No se pudo conectar con la API. ¿Está corriendo el backend?')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    // FastAPI devuelve { detail: "mensaje" } en los errores 404 y 422 propios
    const detail = data?.detail
    throw new Error(typeof detail === 'string' ? detail : 'Los datos enviados no son válidos')
  }
  return data
}

export const api = {
  categories: () => request('/categories'),
  searchProducts: (q) => request(`/products?q=${encodeURIComponent(q)}`),
  product: (barcode) => request(`/products/${encodeURIComponent(barcode)}`),
  // Sustitución inteligente: alternativas de la misma categoría que son una mejor compra
  alternatives: (barcode) => request(`/products/${encodeURIComponent(barcode)}/alternatives`),
  // Foto, ingredientes y tabla nutricional: el backend los consulta en vivo a Open Food Facts
  productDetails: (barcode) => request(`/products/${encodeURIComponent(barcode)}/details`),
  optimizeList: (body) => request('/lists/optimize', { method: 'POST', body: JSON.stringify(body) }),
}
