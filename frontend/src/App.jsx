import { useState } from 'react'
import ProductSearch from './components/ProductSearch'
import ShoppingList from './components/ShoppingList'

const TABS = [
  { id: 'list', label: 'Lista optimizada' },
  { id: 'search', label: 'Analizar producto' },
]

export default function App() {
  const [tab, setTab] = useState('list')

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          Liqui<span>Verde</span>
        </h1>
        <p>Ahorra en tu compra eligiendo productos más sostenibles.</p>
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main>{tab === 'list' ? <ShoppingList /> : <ProductSearch />}</main>
    </div>
  )
}
