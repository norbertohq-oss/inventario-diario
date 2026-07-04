import type { BarStore } from '../hooks/useBarStore'
import { suggestedOrder } from '../services/calculations'
import { EmptyState, Panel, SectionTitle } from './ui'

export function SuggestedOrder({ store }: { store: BarStore }) {
  const rows = store.products
    .filter((product) => product.activo)
    .map((product) => ({ product, order: suggestedOrder(product) }))
    .filter((row) => row.order > 0)

  return (
    <div>
      <SectionTitle title="Pedido sugerido" subtitle="Solo se muestra cuando la existencia esta por debajo del minimo." />
      {rows.length === 0 ? (
        <EmptyState>No hay productos debajo del minimo.</EmptyState>
      ) : (
        <Panel>
          <div className="grid gap-2">
            {rows.map(({ product, order }) => (
              <div key={product.id} className="grid gap-2 rounded border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] p-3 sm:grid-cols-[1fr_90px_90px_110px] sm:items-center">
                <div>
                  <p className="font-black">{product.nombre}</p>
                  <p className="text-sm font-bold text-[var(--brand-muted)]">{product.subcategoria}</p>
                </div>
                <p>Min {product.minimo}</p>
                <p>Final {product.existencia_actual}</p>
                <p className="rounded bg-[#e4f6fb] px-3 py-2 text-center text-xl font-black text-[var(--brand-blue-dark)]">{order}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  )
}
