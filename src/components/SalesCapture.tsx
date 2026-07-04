import { useMemo, useState } from 'react'
import type { BarStore } from '../hooks/useBarStore'
import { EmptyState, Panel, SectionTitle } from './ui'

export function SalesCapture({ store }: { store: BarStore }) {
  const shift = store.activeShift
  const [query, setQuery] = useState('')
  const visibleProducts = useMemo(() => {
    const q = query.toLowerCase()
    return store.products.filter((product) => product.activo && `${product.codigo} ${product.nombre}`.toLowerCase().includes(q)).slice(0, 30)
  }, [query, store.products])

  if (!shift) return <EmptyState>Abre el dia para registrar ventas.</EmptyState>

  return (
    <div>
      <SectionTitle title="Ventas del dia" subtitle="Captura manual lista para sustituirse por integracion Lightspeed." />
      <Panel className="mb-4">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar producto por codigo o nombre"
          className="brand-focus h-12 w-full rounded border border-[var(--brand-line)] px-3 font-semibold"
        />
      </Panel>

      <div className="grid gap-2">
        {visibleProducts.map((product) => (
          <form
            key={product.id}
            className="grid gap-2 rounded border border-[var(--brand-line)] bg-white p-3 shadow-sm shadow-[#007fa90d] sm:grid-cols-[1fr_110px_120px]"
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              store.addSale(product.id, Number(data.get('cantidad')), product.unidad_medida)
              event.currentTarget.reset()
            }}
          >
            <div>
              <p className="font-black">{product.nombre}</p>
              <p className="font-mono text-sm text-[var(--brand-muted)]">{product.codigo}</p>
            </div>
            <input name="cantidad" type="number" inputMode="decimal" min="0" step="0.25" placeholder="0" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3 text-center font-black" />
            <button type="submit" className="rounded bg-[var(--brand-blue)] px-4 py-3 font-black text-white">Agregar</button>
          </form>
        ))}
      </div>

      <Panel className="mt-4">
        <h3 className="mb-2 font-black">Ventas capturadas</h3>
        <div className="grid gap-2">
          {store.sales.filter((sale) => sale.shiftId === shift.id).map((sale) => {
            const product = store.products.find((item) => item.id === sale.productId)
            return (
              <div key={sale.id} className="flex items-center justify-between rounded bg-[var(--brand-surface-soft)] p-2">
                <span className="font-bold">{product?.nombre}</span>
                <span className="font-black">{sale.cantidad} {sale.unidad}</span>
              </div>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}
