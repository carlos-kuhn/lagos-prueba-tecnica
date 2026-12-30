import { useState } from 'react'
import HowItWorks from './components/HowItWorks'
import ProductSearch from './components/ProductSearch'
import ShoppingList from './components/ShoppingList'
import { useTheme } from './theme'

const TABS = [
  { id: 'list', label: 'Armar mi lista', icon: '🛒' },
  { id: 'search', label: 'Analizar producto', icon: '🔍' },
  { id: 'how', label: '¿Cómo funciona?', icon: '💡' },
]

export default function App() {
  const [tab, setTab] = useState('list')
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  function goTo(id) {
    setTab(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const showHelp = () => goTo('how')

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand-row">
          <div className="logo">
            <LeafIcon />
            <div>
              <h1>
                Liqui<span>Verde</span>
              </h1>
              <p className="tagline">Compra mejor, gasta menos</p>
            </div>
          </div>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            title={isDark ? 'Tema claro' : 'Tema oscuro'}
          >
            {isDark ? '☀️' : '🌙'}
          </button>
        </div>

        <nav className="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={tab === t.id ? 'tab active' : 'tab'}
              onClick={() => goTo(t.id)}
            >
              <span aria-hidden="true">{t.icon}</span> {t.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Los dos paneles quedan montados: al cambiar de pestaña no se pierde la lista ni la búsqueda */}
      <main>
        <div hidden={tab !== 'list'}>
          <ShoppingList onShowHelp={showHelp} />
        </div>
        <div hidden={tab !== 'search'}>
          <ProductSearch onShowHelp={showHelp} />
        </div>
        <div hidden={tab !== 'how'}>
          <HowItWorks onStart={() => goTo('list')} />
        </div>
      </main>

      <footer className="app-footer">
        Datos de sostenibilidad: Open Food Facts · Precios y tiendas simulados para la demostración
      </footer>
    </div>
  )
}

function LeafIcon() {
  return (
    <svg className="logo-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" />
      <path d="M24 7c-9 0-15 4.5-15 11.5 0 2.2.7 4 1.9 5.5C13 17.5 17 14 21 12c-3.6 2.6-6.6 6.2-8.2 10.6 1.2.6 2.5.9 3.9.9C23 23.5 25 15 24 7z" />
    </svg>
  )
}
