import { useMemo, useState } from 'react'
import { Download, FileSpreadsheet, Trash2 } from 'lucide-react'
import type { BarStore } from '../hooks/useBarStore'
import { reconcile } from '../services/calculations'
import { EmptyState, Panel, SectionTitle } from './ui'

export function HistoryView({ store }: { store: BarStore }) {
  const [month, setMonth] = useState(store.today.slice(0, 7))
  const [selectedShiftId, setSelectedShiftId] = useState('')
  const isManager = store.session?.user.rol === 'gerente'
  const days = useMemo(
    () => store.shifts.filter((shift) => shift.fecha.startsWith(month)).sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [month, store.shifts],
  )
  const selectedShift = days.find((shift) => shift.id === selectedShiftId) ?? days[0]
  const rows = selectedShift ? reconcile(store.products, selectedShift, store.sales) : []
  const monthLabel = month || store.today.slice(0, 7)

  return (
    <div>
      <SectionTitle title="Historial" subtitle="Consulta inventarios pasados y exporta archivos Excel para analisis." />

      <Panel className="mb-4 grid gap-3 lg:grid-cols-[180px_1fr_auto_auto]">
        <label className="grid gap-1 font-bold">
          Mes
          <input
            type="month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value)
              setSelectedShiftId('')
            }}
            className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3"
          />
        </label>

        <label className="grid gap-1 font-bold">
          Dia
          <select
            value={selectedShift?.id ?? ''}
            onChange={(event) => setSelectedShiftId(event.target.value)}
            className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3"
          >
            {days.map((shift) => (
              <option key={shift.id} value={shift.id}>
                {shift.fecha} - {shift.bar} - {shift.closedAt ? 'cerrado' : 'pendiente'}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={!selectedShift}
          onClick={() => selectedShift && store.exportDay(selectedShift.id)}
          className="flex items-center justify-center gap-2 self-end rounded bg-[var(--brand-blue)] px-4 py-3 font-black text-white disabled:opacity-50"
        >
          <FileSpreadsheet size={20} />
          Exportar dia
        </button>

        <button
          type="button"
          disabled={days.length === 0}
          onClick={() => store.exportMonth(monthLabel)}
          className="flex items-center justify-center gap-2 self-end rounded border border-[var(--brand-line)] bg-white px-4 py-3 font-black text-[var(--brand-blue-dark)] disabled:opacity-50"
        >
          <Download size={20} />
          Exportar mes
        </button>
      </Panel>

      {isManager && (
        <Panel className="mb-4 border-[#f3c2c5] bg-[#fff8f8]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-black text-[var(--brand-danger)]">Cierre mensual</p>
              <p className="text-sm font-semibold text-[var(--brand-muted)]">
                Exporta el mes y limpia los inventarios diarios de ese mes para iniciar el siguiente.
              </p>
            </div>
            <button
              type="button"
              disabled={days.length === 0}
              onClick={() => {
                const ok = window.confirm(`Se exportara ${monthLabel} y despues se borraran esos inventarios de la app. ¿Continuar?`)
                if (ok) store.closeMonth(monthLabel)
              }}
              className="flex items-center gap-2 rounded bg-[var(--brand-danger)] px-4 py-3 font-black text-white disabled:opacity-50"
            >
              <Trash2 size={20} />
              Cerrar mes
            </button>
          </div>
        </Panel>
      )}

      {!selectedShift ? (
        <EmptyState>No hay inventarios guardados para este mes.</EmptyState>
      ) : (
        <div className="grid gap-4">
          <Panel>
            <div className="grid gap-2 sm:grid-cols-4">
              <SummaryItem label="Fecha" value={selectedShift.fecha} />
              <SummaryItem label="Bar" value={selectedShift.bar} />
              <SummaryItem label="Inicial 7 AM" value={selectedShift.initialClosedAt ? 'Cerrado' : 'Pendiente'} />
              <SummaryItem label="Final 11 PM" value={selectedShift.closedAt ? 'Cerrado' : 'Pendiente'} />
            </div>
          </Panel>

          <Panel>
            <h3 className="mb-3 text-xl font-black">Conteo inicial y final</h3>
            <div className="grid gap-2">
              {rows.slice(0, 80).map((row) => (
                <div key={row.product.id} className="grid gap-2 rounded border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] p-3 md:grid-cols-[1fr_90px_90px_90px_90px] md:items-center">
                  <div>
                    <p className="font-black">{row.product.nombre}</p>
                    <p className="text-sm font-bold text-[var(--brand-muted)]">{row.product.codigo} - {row.product.subcategoria}</p>
                  </div>
                  <p><b>Inicial</b> {row.initial}</p>
                  <p><b>Final</b> {row.final}</p>
                  <p><b>Ventas</b> {row.sold}</p>
                  <p className="font-black">Dif {row.difference}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}
    </div>
  )
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded bg-[var(--brand-surface-soft)] p-3">
      <p className="text-sm font-bold text-[var(--brand-muted)]">{label}</p>
      <p className="font-black">{value}</p>
    </div>
  )
}
