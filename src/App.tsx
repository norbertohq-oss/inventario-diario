import { AlertTriangle, BarChart3, ClipboardCheck, Coins, History, Package, ScanLine, ShoppingCart, Users } from 'lucide-react'
import { AccessScreen } from './components/AccessScreen'
import { Dashboard } from './components/Dashboard'
import { InventoryCapture } from './components/InventoryCapture'
import { HistoryView } from './components/HistoryView'
import { ProductsView } from './components/ProductsView'
import { ReconciliationView } from './components/ReconciliationView'
import { SalesCapture } from './components/SalesCapture'
import { StaffManager } from './components/StaffManager'
import { SuggestedOrder } from './components/SuggestedOrder'
import { TipsView } from './components/TipsView'
import { useBarStore } from './hooks/useBarStore'
import type { AppView, Role } from './types/domain'

const views: Array<{ id: AppView; label: string; icon: typeof BarChart3; roles: Role[] }> = [
  { id: 'dashboard', label: 'Inicio', icon: BarChart3, roles: ['gerente', 'capitan', 'bartender'] },
  { id: 'initial', label: 'Inventario inicial', icon: ClipboardCheck, roles: ['gerente', 'capitan', 'bartender'] },
  { id: 'sales', label: 'Ventas', icon: ScanLine, roles: ['gerente', 'capitan'] },
  { id: 'final', label: 'Inventario final', icon: Package, roles: ['gerente', 'capitan', 'bartender'] },
  { id: 'reconciliation', label: 'Diferencias', icon: AlertTriangle, roles: ['gerente', 'capitan'] },
  { id: 'order', label: 'Pedido', icon: ShoppingCart, roles: ['gerente', 'capitan', 'bartender'] },
  { id: 'history', label: 'Historial', icon: History, roles: ['gerente', 'capitan'] },
  { id: 'products', label: 'Productos', icon: Package, roles: ['gerente', 'capitan'] },
  { id: 'tips', label: 'Propinas', icon: Coins, roles: ['gerente', 'capitan'] },
  { id: 'staff', label: 'Usuarios', icon: Users, roles: ['gerente'] },
]

function App() {
  const store = useBarStore()

  if (!store.session) return <AccessScreen store={store} />

  const user = store.session.user
  const allowedViews = views.filter((view) => view.roles.includes(user.rol))

  return (
    <div className="min-h-screen text-[var(--brand-ink)]">
      <header className="sticky top-0 z-20 border-b border-[var(--brand-line)] bg-white/95 shadow-sm shadow-[#007fa914] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <button type="button" onClick={() => store.setView('dashboard')} className="flex items-center gap-3 text-left">
            <div className="grid h-12 w-[104px] place-items-center rounded bg-white p-1 shadow-sm ring-1 ring-[var(--brand-line)]">
              <img src="/bajamar-logo.png" alt="Bajamar Ocean Front" className="max-h-10 w-full object-contain" />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand-blue-dark)]">La Trampa</p>
              <h1 className="text-lg font-black sm:text-2xl">Inventario diario</h1>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="font-bold">{user.nombre} {user.apellidos}</p>
              <p className="text-sm capitalize text-[var(--brand-muted)]">{user.rol}</p>
            </div>
            <button type="button" onClick={store.logout} className="rounded bg-[var(--brand-ink)] px-4 py-3 font-bold text-white shadow-sm">
              Cerrar sesion
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-4 lg:grid-cols-[220px_1fr]">
        <nav className="grid grid-cols-2 gap-2 self-start lg:sticky lg:top-24 lg:grid-cols-1">
          {allowedViews.map((item) => {
            const Icon = item.icon
            const active = store.view === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => store.setView(item.id)}
                className={`flex min-h-14 items-center gap-2 rounded border px-3 text-left font-bold transition ${
                  active ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white shadow-sm shadow-[#007fa933]' : 'border-[var(--brand-line)] bg-white text-[var(--brand-ink)] hover:border-[var(--brand-blue)]'
                }`}
              >
                <Icon size={21} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <section>
          {store.view === 'dashboard' && <Dashboard store={store} />}
          {store.view === 'initial' && <InventoryCapture mode="initial" store={store} />}
          {store.view === 'sales' && <SalesCapture store={store} />}
          {store.view === 'final' && <InventoryCapture mode="final" store={store} />}
          {store.view === 'reconciliation' && <ReconciliationView store={store} />}
          {store.view === 'order' && <SuggestedOrder store={store} />}
          {store.view === 'history' && <HistoryView store={store} />}
          {store.view === 'products' && <ProductsView store={store} />}
          {store.view === 'tips' && <TipsView store={store} />}
          {store.view === 'staff' && <StaffManager store={store} />}
        </section>
      </main>
    </div>
  )
}

export default App
