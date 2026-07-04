import { useMemo, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import type { BarStore } from '../hooks/useBarStore'
import { stockStatus } from '../services/calculations'
import { EmptyState, NumberInput, Panel, SectionTitle } from './ui'

export function InventoryCapture({ store, mode }: { store: BarStore; mode: 'initial' | 'final' }) {
  const [query, setQuery] = useState('')
  const shift = store.activeShift
  const title = mode === 'initial' ? 'Inventario inicial' : 'Inventario final'
  const filteredProducts = useMemo(() => {
    const text = query.trim().toLowerCase()
    return store.products.filter((product) => {
      if (!product.activo) return false
      if (!text) return true

      return `${product.codigo} ${product.nombre} ${product.categoria} ${product.subcategoria}`.toLowerCase().includes(text)
    })
  }, [query, store.products])

  if (!shift || shift.estado !== 'abierto') {
    return <EmptyState>Abre el dia desde Inicio para capturar inventario.</EmptyState>
  }

  if (mode === 'final' && !shift.initialClosedAt) {
    return <EmptyState>Primero cierra el inventario inicial para capturar el inventario final.</EmptyState>
  }

  const categories = Array.from(new Set(filteredProducts.map((product) => product.subcategoria)))
  const counts = mode === 'initial' ? shift.initialCounts : shift.finalCounts
  const initialLocked = mode === 'initial' && Boolean(shift.initialClosedAt)

  return (
    <div id={`${mode}-inventory-top`}>
      <SectionTitle title={title} subtitle={`${shift.bar} - ${shift.fecha} - ${mode === 'initial' ? '7:00 AM' : '11:00 PM'}`} />
      {initialLocked && (
        <div className="mb-4 rounded border border-[var(--brand-line)] bg-[#e4f6fb] p-3 font-black text-[var(--brand-blue-dark)]">
          Inventario inicial cerrado. Ya no se puede modificar.
        </div>
      )}

      <Panel className="sticky top-[82px] z-10 mb-4">
        <label className="grid gap-1 font-bold">
          Buscar producto
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Escribe codigo, nombre o categoria"
            className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3 font-semibold"
          />
        </label>
        {query && (
          <p className="mt-2 text-sm font-bold text-[var(--brand-muted)]">
            {filteredProducts.length} producto{filteredProducts.length === 1 ? '' : 's'} encontrado{filteredProducts.length === 1 ? '' : 's'}
          </p>
        )}
      </Panel>

      <div className="grid gap-3">
        {categories.map((category) => {
          const products = filteredProducts.filter((product) => product.subcategoria === category)
          return (
            <Panel key={category}>
              <h3 className="mb-3 text-xl font-black">{category}</h3>
              <div className="grid gap-2">
                {products.map((product) => {
                  const value = counts[product.id] ?? (mode === 'final' ? shift.initialCounts[product.id] : undefined) ?? product.existencia_actual
                  const status = stockStatus(product, value)
                  const canCountShots = product.unidad_medida === 'botella' && Boolean(product.tragos_por_botella)

                  return (
                    <div key={product.id} className="grid gap-2 rounded border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] p-3 lg:grid-cols-[92px_1fr_86px_86px_260px] lg:items-center">
                      <p className="font-mono text-sm font-bold text-[var(--brand-muted)]">{product.codigo}</p>
                      <div>
                        <p className="font-black">{product.nombre}</p>
                        <p className="text-xs font-bold uppercase text-[var(--brand-blue-dark)]">
                          {product.unidad_medida}
                          {product.tragos_por_botella ? ` - ${product.tragos_por_botella} tragos por botella` : ''}
                        </p>
                      </div>
                      <p className="font-bold">Min {product.minimo}</p>
                      <p className="font-bold">Max {product.maximo}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`h-3 w-3 rounded-full ${status === 'correcto' ? 'bg-[var(--brand-success)]' : status === 'bajo' ? 'bg-[var(--brand-warning)]' : 'bg-[var(--brand-danger)]'}`} />
                        {canCountShots ? (
                          <BottleShotInput
                            disabled={initialLocked}
                            shotsPerBottle={product.tragos_por_botella ?? 1}
                            value={value}
                            onChange={(next) => store.updateCount(mode, product.id, next)}
                          />
                        ) : (
                          <NumberInput disabled={initialLocked} value={value} onChange={(next) => store.updateCount(mode, product.id, next)} />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </Panel>
          )
        })}
        {filteredProducts.length === 0 && <EmptyState>No encontramos productos con esa busqueda.</EmptyState>}
      </div>

      {mode === 'initial' && !shift.initialClosedAt && (
        <button type="button" onClick={store.closeInitialInventory} className="mt-4 w-full rounded bg-[var(--brand-green)] px-4 py-4 text-xl font-black text-white shadow-sm shadow-[#00ad4933]">
          Cerrar inventario inicial
        </button>
      )}

      {mode === 'final' && (
        <button type="button" onClick={store.closeShift} className="mt-4 w-full rounded bg-[var(--brand-danger)] px-4 py-4 text-xl font-black text-white">
          Cerrar captura final
        </button>
      )}

      <button
        type="button"
        onClick={() => document.getElementById(`${mode}-inventory-top`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        className="fixed bottom-5 right-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-[var(--brand-blue)] text-white shadow-lg shadow-[#007fa933]"
        aria-label="Volver arriba"
        title="Volver arriba"
      >
        <ArrowUp size={26} />
      </button>
    </div>
  )
}

function BottleShotInput({
  value,
  shotsPerBottle,
  disabled,
  onChange,
}: {
  value: number
  shotsPerBottle: number
  disabled: boolean
  onChange: (value: number) => void
}) {
  const safeValue = Number.isFinite(value) ? Math.max(value, 0) : 0
  const bottles = Math.floor(safeValue)
  const shots = Math.round((safeValue - bottles) * shotsPerBottle)

  function update(nextBottles: number, nextShots: number) {
    const normalizedShots = Math.max(0, Math.min(nextShots, shotsPerBottle - 1))
    onChange(Number((Math.max(nextBottles, 0) + normalizedShots / shotsPerBottle).toFixed(3)))
  }

  return (
    <div className="grid grid-cols-[1fr_1fr] gap-2">
      <label className="grid gap-1 text-xs font-black uppercase text-[var(--brand-muted)]">
        Botellas
        <input
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          disabled={disabled}
          value={bottles}
          onChange={(event) => update(Number(event.target.value), shots)}
          className="brand-focus h-12 w-full rounded border border-[var(--brand-line)] bg-white px-2 text-center text-lg font-black disabled:bg-[#e5edf0]"
        />
      </label>
      <label className="grid gap-1 text-xs font-black uppercase text-[var(--brand-muted)]">
        Tragos
        <input
          type="number"
          inputMode="numeric"
          min="0"
          max={shotsPerBottle - 1}
          step="1"
          disabled={disabled}
          value={shots}
          onChange={(event) => update(bottles, Number(event.target.value))}
          className="brand-focus h-12 w-full rounded border border-[var(--brand-line)] bg-white px-2 text-center text-lg font-black disabled:bg-[#e5edf0]"
        />
      </label>
    </div>
  )
}
