// Utilidades de formato para mostrar datos al usuario.
export const clp = (value) => `$${Math.round(value).toLocaleString('es-CL')}`

// Green-Score y Nutri-Score se guardan como 1..5 (1 = A)
export const letter = (value) => (value == null ? 'No aplica' : 'ABCDE'[value - 1])

export const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

export const scoreLevel = (score) => (score >= 70 ? 'good' : score >= 45 ? 'medium' : 'bad')
