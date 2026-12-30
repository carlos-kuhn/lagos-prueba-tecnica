import { useEffect, useState } from 'react'

const STORAGE_KEY = 'liquiverde-theme'

// Tema claro u oscuro. El valor inicial lo define el script de index.html
// (elección guardada del usuario o preferencia del sistema); aquí se lee y se actualiza.
export function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Navegación privada o almacenamiento bloqueado: el tema funciona igual, solo no se recuerda
    }
  }, [theme])

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  return { theme, toggleTheme }
}
