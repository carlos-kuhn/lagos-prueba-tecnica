// Utilidades de formato para mostrar datos al usuario.
export const clp = (value) => {
  const amount = `$${Math.abs(Math.round(value)).toLocaleString('es-CL')}`
  return value < 0 ? `−${amount}` : amount
}

// Green-Score y Nutri-Score se guardan como 1..5 (1 = A)
export const letter = (value) => (value == null ? 'No aplica' : 'ABCDE'[value - 1])

// Kilos con coma decimal, como se escribe en Chile: 0.07 → "0,07 kg"
export const kg = (value) => `${value.toLocaleString('es-CL', { maximumFractionDigits: 2 })} kg`

// Para buscar sin importar mayúsculas ni tildes: "Atún" → "atun"
export const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

export const scoreLevel = (score) => (score >= 70 ? 'good' : score >= 45 ? 'medium' : 'bad')

export const scoreLabel = (score) => (score >= 70 ? 'Muy sostenible' : score >= 45 ? 'Aceptable' : 'Mejorable')

// Las categorías del dataset no llevan tildes: aquí se muestran con su nombre correcto y un ícono
const CATEGORIES = {
  aceite: ['Aceite', '🫒'],
  arroz: ['Arroz', '🍚'],
  atun: ['Atún', '🐟'],
  avena: ['Avena', '🥣'],
  azucar: ['Azúcar', '🍬'],
  fideos: ['Fideos', '🍝'],
  granola: ['Granola', '🌰'],
  leche: ['Leche', '🥛'],
  legumbres: ['Legumbres', '🫘'],
  manjar: ['Manjar', '🍯'],
  mantequilla: ['Mantequilla', '🧈'],
  margarina: ['Margarina', '🧈'],
  mayonesa: ['Mayonesa', '🥚'],
  mermelada: ['Mermelada', '🍓'],
  nectar: ['Néctar', '🧃'],
  'pan de molde': ['Pan de molde', '🍞'],
  'papas fritas': ['Papas fritas', '🍟'],
  queso: ['Queso', '🧀'],
  quinoa: ['Quinoa', '🌾'],
  sal: ['Sal', '🧂'],
  'salsa de tomate': ['Salsa de tomate', '🍅'],
  te: ['Té', '🍵'],
  yogur: ['Yogur', '🍶'],
}

export const categoryLabel = (category) => CATEGORIES[category]?.[0] ?? capitalize(category)
export const categoryIcon = (category) => CATEGORIES[category]?.[1] ?? '🛒'
