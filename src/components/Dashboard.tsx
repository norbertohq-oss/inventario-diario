import { AlertTriangle, CalendarDays, CheckCircle2, Clock, Package, ShoppingCart } from 'lucide-react'
import type { BarStore } from '../hooks/useBarStore'
import { stockStatus, suggestedOrder } from '../services/calculations'
import { Panel, SectionTitle } from './ui'

export function Dashboard({ store }: { store: BarStore }) {
  const low = store.products.filter((product) => stockStatus(product) === 'bajo').length
  const empty = store.products.filter((product) => stockStatus(product) === 'critico').length
  const criticalDiffs = store.reconciliation.filter((row) => row.status === 'diferencia_critica').length
  const orderItems = store.products.filter((product) => suggestedOrder(product) > 0).length
  const openDay = store.shifts.filter((shift) => shift.estado === 'abierto').length

  const cards = [
    { label: 'Productos', value: store.products.length, icon: Package, tone: 'bg-[#e4f6fb] text-[var(--brand-blue-dark)]' },
    { label: 'Bajo minimo', value: low, icon: AlertTriangle, tone: 'bg-[#fff3d6] text-[#9a6500]' },
    { label: 'Agotados', value: empty, icon: AlertTriangle, tone: 'bg-[#fde7e8] text-[var(--brand-danger)]' },
    { label: 'Diferencias', value: criticalDiffs, icon: CheckCircle2, tone: 'bg-[#e4f9ed] text-[var(--brand-green-dark)]' },
    { label: 'Pedido sugerido', value: orderItems, icon: ShoppingCart, tone: 'bg-[#e4f6fb] text-[var(--brand-blue-dark)]' },
    { label: 'Pendientes de cierre', value: openDay, icon: CalendarDays, tone: 'bg-[#f1fbf5] text-[var(--brand-green-dark)]' },
  ]

  return (
    <div>
      <SectionTitle title="Inicio" subtitle="Flujo diario: apertura 7:00 AM, ventas, cierre 11:00 PM y conciliacion." />
      {!store.activeShift || store.activeShift.estado === 'cerrado' ? (
        <Panel className="mb-4">
          <OpenDayForm store={store} />
        </Panel>
      ) : (
        <Panel className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase text-[var(--brand-blue-dark)]">Inventario del dia abierto</p>
            <p className="text-xl font-black">{store.activeShift.bar} - {store.activeShift.fecha}</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-bold text-[var(--brand-muted)]">
              <Clock size={16} aria-hidden="true" />
              Inicial 7:00 AM - Final 11:00 PM
            </p>
          </div>
          <button type="button" onClick={() => store.setView('initial')} className="rounded bg-[var(--brand-blue)] px-4 py-3 font-black text-white shadow-sm shadow-[#007fa933]">
            Continuar captura
          </button>
        </Panel>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Panel key={card.label} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-[var(--brand-muted)]">{card.label}</p>
                <p className="text-3xl font-black text-[var(--brand-ink)]">{card.value}</p>
              </div>
              <span className={`grid h-12 w-12 place-items-center rounded ${card.tone}`}>
                <Icon size={24} />
              </span>
            </Panel>
          )
        })}
      </div>
    </div>
  )
}

function OpenDayForm({ store }: { store: BarStore }) {
  return (
    <form
      className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto]"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        store.openShift(String(form.get('fecha')), String(form.get('bar')), store.session?.user.id ?? '')
      }}
    >
      <label className="grid gap-1 font-bold">
        Fecha
        <input name="fecha" type="date" defaultValue={store.today} className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3" />
      </label>
      <label className="grid gap-1 font-bold">
        Bar
        <input name="bar" defaultValue="Bar La Trampa" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3" />
      </label>
      <button type="submit" className="self-end rounded bg-[var(--brand-green)] px-4 py-3 font-black text-white shadow-sm shadow-[#00ad4933]">
        Abrir dia
      </button>
      <p className="rounded bg-[#e4f6fb] p-3 text-sm font-bold text-[var(--brand-blue-dark)] md:col-span-3">
        Inventario inicial unico a las 7:00 AM e inventario final unico a las 11:00 PM.
      </p>
    </form>
  )
}
