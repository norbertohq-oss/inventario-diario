import { useMemo, useState } from 'react'
import type { BarStore } from '../hooks/useBarStore'
import { stockStatus } from '../services/calculations'
import { Panel, SectionTitle } from './ui'

export function ProductsView({ store }: { store: BarStore }) {
  const [query, setQuery] = useState('')
  const [importMessage, setImportMessage] = useState('')
  const isManager = store.session?.user.rol === 'gerente'
  const products = useMemo(() => {
    const q = query.toLowerCase()
    return store.products.filter((product) => `${product.codigo} ${product.nombre} ${product.subcategoria}`.toLowerCase().includes(q))
  }, [query, store.products])

  return (
    <div>
      <SectionTitle title="Productos" subtitle="Catalogo importado desde el Excel del bar." />
      <Panel className="mb-4 grid gap-3 md:grid-cols-[1fr_auto]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar producto"
          className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3 font-semibold"
        />
        {isManager && (
          <label className="grid cursor-pointer place-items-center rounded bg-[var(--brand-blue)] px-4 py-3 font-black text-white shadow-sm shadow-[#007fa933]">
            Importar Excel
            <input
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0]
                if (!file) return
                const count = await store.importProducts(file)
                setImportMessage(`${count} productos importados`)
              }}
            />
          </label>
        )}
        {importMessage && <p className="md:col-span-2 rounded bg-[#e4f9ed] p-2 font-bold text-[var(--brand-green-dark)]">{importMessage}</p>}
      </Panel>

      <div className="grid gap-2">
        {products.map((product) => {
          const status = stockStatus(product)
          return (
            <div key={product.id} className="grid gap-2 rounded border border-[var(--brand-line)] bg-white p-3 shadow-sm shadow-[#007fa90d] md:grid-cols-[84px_1fr_110px_90px_90px] md:items-center">
              <p className="font-mono text-sm font-bold text-[var(--brand-muted)]">{product.codigo}</p>
              <div>
                <p className="font-black">{product.nombre}</p>
                <p className="text-sm font-bold text-[var(--brand-muted)]">{product.subcategoria}</p>
              </div>
              <span className={`rounded px-3 py-2 text-center font-black ${status === 'correcto' ? 'bg-[#e4f9ed] text-[var(--brand-green-dark)]' : status === 'bajo' ? 'bg-[#fff3d6] text-[#9a6500]' : 'bg-[#fde7e8] text-[var(--brand-danger)]'}`}>
                {status}
              </span>
              <p className="font-bold">Min {product.minimo}</p>
              <p className="font-bold">Max {product.maximo}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
