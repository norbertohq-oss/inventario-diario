import { useMemo, useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import type { BarStore } from '../hooks/useBarStore'
import { createId } from '../services/ids'
import { areaForPosition, calculateTipAllocations, percentageTotal, tipAreaLabels, tipPositionLabels } from '../services/tipCalculations'
import type { TipArea, TipConfig, TipParticipant, TipPosition } from '../types/domain'
import { EmptyState, Panel, SectionTitle } from './ui'

const areas: TipArea[] = ['cocina', 'caja', 'areas_publicas', 'meseros_capitanes']
const positions: TipPosition[] = ['cocina', 'caja', 'areas_publicas', 'mesero', 'capitan']

function newParticipant(position: TipPosition = 'mesero'): TipParticipant {
  return { id: createId('tip_person'), nombre: '', puesto: position, horas: 8, factor: position === 'capitan' ? 1.1 : 1 }
}

const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function TipsView({ store }: { store: BarStore }) {
  const isManager = store.session?.user.rol === 'gerente'
  const [config, setConfig] = useState<TipConfig>({ ...store.tipConfig })
  const [fecha, setFecha] = useState(store.today)
  const [turno, setTurno] = useState('Turno completo')
  const [totalPesos, setTotalPesos] = useState(0)
  const [totalDolares, setTotalDolares] = useState(0)
  const [participants, setParticipants] = useState<TipParticipant[]>([
    newParticipant('cocina'),
    newParticipant('caja'),
    newParticipant('mesero'),
    newParticipant('capitan'),
  ])
  const [editingId, setEditingId] = useState<string>()
  const [message, setMessage] = useState('')
  const allocations = useMemo(() => calculateTipAllocations(totalPesos, totalDolares, store.tipConfig, participants), [participants, store.tipConfig, totalDolares, totalPesos])
  const configTotal = percentageTotal(config)

  function updateParticipant(id: string, patch: Partial<TipParticipant>) {
    setParticipants((current) => current.map((person) => {
      if (person.id !== id) return person
      const updated = { ...person, ...patch }
      if (patch.puesto && !('factor' in patch)) updated.factor = patch.puesto === 'capitan' ? 1.1 : 1
      return updated
    }))
  }

  function loadPool(poolId: string) {
    const pool = store.tipPools.find((item) => item.id === poolId)
    if (!pool) return
    setEditingId(pool.id)
    setFecha(pool.fecha)
    setTurno(pool.turno)
    setTotalPesos(pool.totalPesos)
    setTotalDolares(pool.totalDolares)
    setParticipants(pool.participants)
    setMessage('Prorrateo cargado para consulta o actualizacion.')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div>
      <SectionTitle title="Prorrateo de propinas" subtitle="Distribucion auditable por turno, horas efectivamente trabajadas y factor del puesto." />

      <Panel className="mb-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-black">Porcentajes por area</h3>
            <p className="text-sm font-medium text-[var(--brand-muted)]">Solo el gerente puede modificar esta configuracion.</p>
          </div>
          <span className={`rounded px-3 py-2 font-black ${Math.abs(configTotal - 100) < 0.001 ? 'bg-[#e4f9ed] text-[var(--brand-green-dark)]' : 'bg-[#fde7e8] text-[var(--brand-danger)]'}`}>
            Total: {configTotal.toFixed(2)}%
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {areas.map((area) => (
            <label key={area} className="grid gap-1 font-bold">
              {tipAreaLabels[area]}
              <div className="flex items-center rounded border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] pr-3">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  disabled={!isManager}
                  value={config[area]}
                  onChange={(event) => setConfig((current) => ({ ...current, [area]: Number(event.target.value) }))}
                  className="brand-focus h-12 min-w-0 flex-1 rounded bg-transparent px-3 font-black disabled:text-[var(--brand-muted)]"
                />
                <span className="font-black">%</span>
              </div>
            </label>
          ))}
        </div>
        {isManager && (
          <button
            type="button"
            disabled={Math.abs(configTotal - 100) > 0.001}
            onClick={() => setMessage(store.updateTipConfig(config) ? 'Porcentajes actualizados.' : 'No fue posible guardar: verifica que sumen 100%.')}
            className="mt-3 inline-flex items-center gap-2 rounded bg-[var(--brand-blue)] px-4 py-3 font-black text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save size={18} /> Guardar porcentajes
          </button>
        )}
      </Panel>

      <Panel className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="grid gap-1 font-bold">Fecha<input type="date" value={fecha} onChange={(event) => setFecha(event.target.value)} className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3" /></label>
          <label className="grid gap-1 font-bold">Turno<input value={turno} onChange={(event) => setTurno(event.target.value)} className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3" /></label>
          <label className="grid gap-1 font-bold">Propinas en pesos (MXN)<input type="number" min="0" step="0.01" value={totalPesos || ''} onChange={(event) => setTotalPesos(Number(event.target.value))} placeholder="0.00" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3 text-lg font-black" /></label>
          <label className="grid gap-1 font-bold">Propinas en dolares (USD)<input type="number" min="0" step="0.01" value={totalDolares || ''} onChange={(event) => setTotalDolares(Number(event.target.value))} placeholder="0.00" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3 text-lg font-black" /></label>
        </div>
      </Panel>

      <Panel className="mb-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="text-lg font-black">Personal del turno</h3><p className="text-sm text-[var(--brand-muted)]">Unidades = horas trabajadas x factor.</p></div>
          <button type="button" onClick={() => setParticipants((current) => [...current, newParticipant()])} className="inline-flex items-center gap-2 rounded bg-[var(--brand-green)] px-4 py-3 font-black text-white"><Plus size={18} /> Agregar persona</button>
        </div>
        <div className="grid gap-2">
          {participants.map((person) => (
            <div key={person.id} className="grid gap-2 rounded border border-[var(--brand-line)] p-3 md:grid-cols-[1.5fr_1.2fr_.7fr_.7fr_auto] md:items-end">
              <label className="grid gap-1 text-sm font-bold">Nombre<input value={person.nombre} onChange={(event) => updateParticipant(person.id, { nombre: event.target.value })} placeholder="Nombre del colaborador" className="brand-focus h-11 rounded border border-[var(--brand-line)] px-3" /></label>
              <label className="grid gap-1 text-sm font-bold">Puesto<select value={person.puesto} onChange={(event) => updateParticipant(person.id, { puesto: event.target.value as TipPosition })} className="brand-focus h-11 rounded border border-[var(--brand-line)] px-3">{positions.map((position) => <option key={position} value={position}>{tipPositionLabels[position]}</option>)}</select></label>
              <label className="grid gap-1 text-sm font-bold">Horas<input type="number" min="0.25" step="0.25" value={person.horas} onChange={(event) => updateParticipant(person.id, { horas: Number(event.target.value) })} className="brand-focus h-11 rounded border border-[var(--brand-line)] px-3" /></label>
              <label className="grid gap-1 text-sm font-bold">Factor<input type="number" min="0.1" step="0.05" value={person.factor} onChange={(event) => updateParticipant(person.id, { factor: Number(event.target.value) })} className="brand-focus h-11 rounded border border-[var(--brand-line)] px-3" /></label>
              <button type="button" aria-label={`Eliminar ${person.nombre || 'persona'}`} onClick={() => setParticipants((current) => current.filter((item) => item.id !== person.id))} className="grid h-11 w-11 place-items-center rounded border border-[#efb8bc] text-[var(--brand-danger)]"><Trash2 size={19} /></button>
            </div>
          ))}
        </div>
      </Panel>

      <Panel className="mb-4">
        <h3 className="mb-3 text-lg font-black">Resultado del prorrateo</h3>
        {allocations.length === 0 ? <EmptyState>Captura el total y el personal para ver el reparto.</EmptyState> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] border-collapse text-left">
              <thead><tr className="border-b border-[var(--brand-line)] text-sm text-[var(--brand-muted)]"><th className="p-2">Colaborador</th><th className="p-2">Area / puesto</th><th className="p-2 text-right">Horas</th><th className="p-2 text-right">Factor</th><th className="p-2 text-right">Unidades</th><th className="p-2 text-right">MXN</th><th className="p-2 text-right">USD</th></tr></thead>
              <tbody>{allocations.map((row) => <tr key={row.id} className="border-b border-[var(--brand-line)]"><td className="p-2 font-black">{row.nombre || 'Sin nombre'}</td><td className="p-2"><span className="font-bold">{tipAreaLabels[areaForPosition(row.puesto)]}</span><span className="block text-sm text-[var(--brand-muted)]">{tipPositionLabels[row.puesto]}</span></td><td className="p-2 text-right">{row.horas.toFixed(2)}</td><td className="p-2 text-right">{row.factor.toFixed(2)}</td><td className="p-2 text-right">{row.unidades.toFixed(2)}</td><td className="p-2 text-right text-lg font-black text-[var(--brand-green-dark)]">{pesos.format(row.montoPesos)}</td><td className="p-2 text-right text-lg font-black text-[var(--brand-blue-dark)]">{dollars.format(row.montoDolares)}</td></tr>)}</tbody>
              <tfoot><tr><td colSpan={5} className="p-2 text-right font-black">Total distribuido</td><td className="p-2 text-right text-xl font-black">{pesos.format(allocations.reduce((sum, row) => sum + row.montoPesos, 0))}</td><td className="p-2 text-right text-xl font-black">{dollars.format(allocations.reduce((sum, row) => sum + row.montoDolares, 0))}</td></tr></tfoot>
            </table>
          </div>
        )}
        <button type="button" onClick={() => { const result = store.saveTipPool({ id: editingId, fecha, turno, totalPesos, totalDolares, participants }); setMessage(result.message); if (result.ok) setEditingId(result.poolId) }} className="mt-4 inline-flex items-center gap-2 rounded bg-[var(--brand-blue)] px-4 py-3 font-black text-white"><Save size={18} /> {editingId ? 'Actualizar prorrateo' : 'Guardar prorrateo'}</button>
        {message && <p role="status" className="mt-3 rounded bg-[#e4f6fb] p-3 font-bold text-[var(--brand-blue-dark)]">{message}</p>}
      </Panel>

      <div>
        <h3 className="mb-3 text-lg font-black">Historial de turnos</h3>
        {store.tipPools.length === 0 ? <EmptyState>Aun no hay prorrateos guardados.</EmptyState> : <div className="grid gap-2">{store.tipPools.map((pool) => <button key={pool.id} type="button" onClick={() => loadPool(pool.id)} className="grid gap-1 rounded border border-[var(--brand-line)] bg-white p-3 text-left shadow-sm sm:grid-cols-[1fr_auto] sm:items-center"><span><span className="block font-black">{pool.fecha} · {pool.turno}</span><span className="text-sm text-[var(--brand-muted)]">{pool.participants.length} colaboradores · Actualizado {new Date(pool.updatedAt).toLocaleString('es-MX')}</span></span><span className="text-right"><span className="block text-xl font-black text-[var(--brand-green-dark)]">{pesos.format(pool.totalPesos)}</span><span className="block text-lg font-black text-[var(--brand-blue-dark)]">{dollars.format(pool.totalDolares)}</span></span></button>)}</div>}
      </div>
    </div>
  )
}
