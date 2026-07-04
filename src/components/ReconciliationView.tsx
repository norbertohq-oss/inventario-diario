import type { BarStore } from '../hooks/useBarStore'
import { EmptyState, Panel, SectionTitle } from './ui'

export function ReconciliationView({ store }: { store: BarStore }) {
  if (!store.activeShift) return <EmptyState>No hay dia abierto para conciliar.</EmptyState>
  const rows = store.reconciliation.filter((row) => row.physicalConsumption > 0 || row.sold > 0 || row.difference !== 0)

  return (
    <div>
      <SectionTitle title="Diferencias" subtitle="Consumo fisico menos ventas registradas." />
      <Panel>
        <div className="grid gap-2">
          {(rows.length ? rows : store.reconciliation.slice(0, 20)).map((row) => (
            <div key={row.product.id} className="grid gap-2 rounded border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] p-3 md:grid-cols-[1fr_90px_90px_90px_110px] md:items-center">
              <div>
                <p className="font-black">{row.product.nombre}</p>
                <p className="text-sm font-bold text-[var(--brand-muted)]">{row.product.subcategoria}</p>
              </div>
              <p><b>Inicial</b> {row.initial}</p>
              <p><b>Final</b> {row.final}</p>
              <p><b>Venta</b> {row.sold}</p>
              <span className={`rounded px-3 py-2 text-center font-black ${
                row.status === 'correcto' ? 'bg-[#e4f9ed] text-[var(--brand-green-dark)]' : row.status === 'diferencia_menor' ? 'bg-[#fff3d6] text-[#9a6500]' : 'bg-[#fde7e8] text-[var(--brand-danger)]'
              }`}>
                {row.difference}
              </span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}
