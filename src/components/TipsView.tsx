import { useMemo, useState } from 'react'
import { CircleHelp, Printer, Save, Trash2, UserCheck, UserPlus, UserX } from 'lucide-react'
import type { BarStore } from '../hooks/useBarStore'
import { calculateTipAllocations, percentageTotal, tipAreaLabels, tipAreasForShift } from '../services/tipCalculations'
import type { TipArea, TipConfig, TipParticipant, TipShift } from '../types/domain'
import { EmptyState, Panel, SectionTitle } from './ui'

const areas: TipArea[] = ['cocina', 'caja', 'areas_publicas', 'meseros_capitanes']
const shifts: TipShift[] = ['Matutino', 'Vespertino']
const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function TipsView({ store }: { store: BarStore }) {
  const isManager = store.session?.user.rol === 'gerente'
  const [config, setConfig] = useState<TipConfig>({ ...store.tipConfig })
  const [fecha, setFecha] = useState(store.today)
  const [turno, setTurno] = useState<TipShift>('Matutino')
  const [totalPesos, setTotalPesos] = useState(0)
  const [totalDolares, setTotalDolares] = useState(0)
  const [participants, setParticipants] = useState<TipParticipant[]>([])
  const [editingId, setEditingId] = useState<string>()
  const [message, setMessage] = useState('')
  const activeTipStaff = store.tipStaff.filter((person) => person.activo)
  const shiftAreas = tipAreasForShift(turno)
  const availableTipStaff = activeTipStaff.filter((person) => shiftAreas.includes(person.area))
  const allocations = useMemo(() => calculateTipAllocations(totalPesos, totalDolares, store.tipConfig, participants, turno), [participants, store.tipConfig, totalDolares, totalPesos, turno])
  const configTotal = percentageTotal(config)
  const representedAreas = new Set(participants.map((person) => person.area))
  const canPrint = (totalPesos > 0 || totalDolares > 0)
    && participants.length > 0
    && participants.every((person) => person.nombre.trim() && person.horas > 0)
    && shiftAreas.every((area) => store.tipConfig[area] === 0 || representedAreas.has(area))

  function toggleParticipant(personId: string) {
    const selected = participants.some((person) => person.id === personId)
    if (selected) {
      setParticipants((current) => current.filter((person) => person.id !== personId))
      return
    }
    const person = activeTipStaff.find((item) => item.id === personId)
    if (person) setParticipants((current) => [...current, { id: person.id, nombre: person.nombre, area: person.area, horas: 8 }])
  }

  function updatePercentage(area: TipArea, value: number) {
    setConfig((current) => {
      if (area === 'caja' || area === 'areas_publicas') {
        return { ...current, caja: value, areas_publicas: value }
      }
      return { ...current, [area]: value }
    })
  }

  function updateHours(personId: string, horas: number) {
    setParticipants((current) => current.map((person) => person.id === personId ? { ...person, horas } : person))
  }

  function loadPool(poolId: string) {
    const pool = store.tipPools.find((item) => item.id === poolId)
    if (!pool) return
    setEditingId(pool.id)
    setFecha(pool.fecha)
    setTurno(pool.turno)
    setTotalPesos(pool.totalPesos)
    setTotalDolares(pool.totalDolares)
    const poolAreas = tipAreasForShift(pool.turno)
    setParticipants(pool.participants.filter((person) => poolAreas.includes(person.area)))
    setMessage('Prorrateo cargado para consulta o actualizacion.')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="tips-view">
      <SectionTitle title="Prorrateo de propinas" subtitle="Selecciona al personal del turno y distribuye cada rubro de acuerdo con las horas trabajadas." />

      <Panel className="no-print mb-4 border-l-4 border-l-[var(--brand-blue)]">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded bg-[#e4f6fb] text-[var(--brand-blue-dark)]"><CircleHelp size={22} /></span>
          <div>
            <h3 className="text-lg font-black">Como utilizar el prorrateo</h3>
            <ol className="mt-2 grid gap-2 text-sm font-medium text-[var(--brand-muted)] sm:grid-cols-2">
              <li><strong className="text-[var(--brand-ink)]">1. Registra al personal una sola vez.</strong> El gerente guarda su nombre y rubro en el catalogo.</li>
              <li><strong className="text-[var(--brand-ink)]">2. Captura el turno.</strong> Elige Matutino o Vespertino e ingresa las propinas en MXN y USD.</li>
              <li><strong className="text-[var(--brand-ink)]">3. Selecciona quienes trabajaron.</strong> Marca solamente al personal presente y captura sus horas.</li>
              <li><strong className="text-[var(--brand-ink)]">4. Confirma y guarda.</strong> Revisa los resultados; despues guarda o imprime el formato.</li>
            </ol>
            <p className="mt-3 rounded bg-[var(--brand-surface-soft)] p-2 text-sm font-bold text-[var(--brand-blue-dark)]">No se utilizan factores. Cada bolsa se reparte proporcionalmente a las horas trabajadas. Meseros y capitanes pertenecen al mismo rubro.</p>
          </div>
        </div>
      </Panel>

      {isManager && (
        <Panel className="no-print mb-4">
          <div className="mb-3">
            <h3 className="text-lg font-black">Catalogo de personal</h3>
            <p className="text-sm text-[var(--brand-muted)]">Registra a cada colaborador una sola vez. Desactivalo cuando ya no deba aparecer en los turnos.</p>
          </div>
          <form
            className="grid gap-3 md:grid-cols-[1.5fr_1fr_auto]"
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              const ok = store.createTipStaff({ nombre: String(data.get('nombre')), area: data.get('area') as TipArea })
              setMessage(ok ? 'Colaborador registrado.' : 'Verifica el nombre; puede que ya exista en ese rubro.')
              if (ok) event.currentTarget.reset()
            }}
          >
            <label className="grid gap-1 font-bold">Nombre<input name="nombre" required placeholder="Nombre del colaborador" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3" /></label>
            <label className="grid gap-1 font-bold">Rubro<select name="area" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3">{areas.map((area) => <option key={area} value={area}>{tipAreaLabels[area]}</option>)}</select></label>
            <button type="submit" className="inline-flex items-center justify-center gap-2 self-end rounded bg-[var(--brand-green)] px-4 py-3 font-black text-white"><UserPlus size={19} /> Registrar</button>
          </form>
          {store.tipStaff.length > 0 && <div className="mt-4 grid gap-2 sm:grid-cols-2">{store.tipStaff.map((person) => <div key={person.id} className="flex items-center justify-between gap-3 rounded border border-[var(--brand-line)] p-3"><span><span className="block font-black">{person.nombre}</span><span className="text-sm text-[var(--brand-muted)]">{tipAreaLabels[person.area]}</span></span><span className="flex items-center gap-2"><button type="button" onClick={() => store.toggleTipStaff(person.id)} className={`inline-flex items-center gap-2 rounded px-3 py-2 font-bold ${person.activo ? 'bg-[#e4f9ed] text-[var(--brand-green-dark)]' : 'bg-[#e6eef2] text-[var(--brand-muted)]'}`}>{person.activo ? <UserCheck size={17} /> : <UserX size={17} />}{person.activo ? 'Activo' : 'Inactivo'}</button><button type="button" aria-label={`Eliminar a ${person.nombre}`} onClick={() => { if (window.confirm(`¿Eliminar a ${person.nombre} del catalogo? Sus prorrateos anteriores se conservaran.`)) { store.deleteTipStaff(person.id); setParticipants((current) => current.filter((item) => item.id !== person.id)); setMessage('Colaborador eliminado del catalogo.') } }} className="grid h-10 w-10 place-items-center rounded border border-[#efb8bc] text-[var(--brand-danger)]"><Trash2 size={18} /></button></span></div>)}</div>}
        </Panel>
      )}

      <Panel className="no-print mb-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div><h3 className="text-lg font-black">Porcentajes por rubro</h3><p className="text-sm font-medium text-[var(--brand-muted)]">Solo el gerente puede modificar esta configuracion.</p></div>
          <span className={`rounded px-3 py-2 font-black ${Math.abs(configTotal - 100) < 0.001 ? 'bg-[#e4f9ed] text-[var(--brand-green-dark)]' : 'bg-[#fde7e8] text-[var(--brand-danger)]'}`}>Total: {configTotal.toFixed(2)}%</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{areas.map((area) => <label key={area} className="grid gap-1 font-bold">{tipAreaLabels[area]}{area === 'areas_publicas' && <span className="text-xs font-medium text-[var(--brand-blue-dark)]">Siempre igual a Caja</span>}<div className="flex items-center rounded border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] pr-3"><input type="number" min="0" max="100" step="0.01" disabled={!isManager || area === 'areas_publicas'} value={config[area]} onChange={(event) => updatePercentage(area, Number(event.target.value))} className="brand-focus h-12 min-w-0 flex-1 rounded bg-transparent px-3 font-black disabled:text-[var(--brand-muted)]" /><span className="font-black">%</span></div></label>)}</div>
        {isManager && <button type="button" disabled={Math.abs(configTotal - 100) > 0.001} onClick={() => setMessage(store.updateTipConfig(config) ? 'Porcentajes actualizados.' : 'No fue posible guardar: verifica que sumen 100%.')} className="mt-3 inline-flex items-center gap-2 rounded bg-[var(--brand-blue)] px-4 py-3 font-black text-white disabled:cursor-not-allowed disabled:opacity-45"><Save size={18} /> Guardar porcentajes</button>}
      </Panel>

      <Panel className="no-print mb-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="grid gap-1 font-bold">Fecha<input type="date" value={fecha} onChange={(event) => setFecha(event.target.value)} className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3" /></label>
          <label className="grid gap-1 font-bold">Turno<select value={turno} onChange={(event) => { const nextShift = event.target.value as TipShift; setTurno(nextShift); const nextAreas = tipAreasForShift(nextShift); setParticipants((current) => current.filter((person) => nextAreas.includes(person.area))) }} className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3">{shifts.map((shift) => <option key={shift} value={shift}>{shift}</option>)}</select></label>
          <label className="grid gap-1 font-bold">Propinas en pesos (MXN)<input type="number" min="0" step="0.01" value={totalPesos || ''} onChange={(event) => setTotalPesos(Number(event.target.value))} placeholder="0.00" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3 text-lg font-black" /></label>
          <label className="grid gap-1 font-bold">Propinas en dolares (USD)<input type="number" min="0" step="0.01" value={totalDolares || ''} onChange={(event) => setTotalDolares(Number(event.target.value))} placeholder="0.00" className="brand-focus h-12 rounded border border-[var(--brand-line)] px-3 text-lg font-black" /></label>
        </div>
      </Panel>

      <Panel className="no-print mb-4">
        <div className="mb-3"><h3 className="text-lg font-black">Personal presente</h3><p className="text-sm text-[var(--brand-muted)]">Marca unicamente a quienes trabajaron en este turno y confirma sus horas.</p>{turno === 'Vespertino' && <p className="mt-1 text-sm font-bold text-[var(--brand-blue-dark)]">En el turno vespertino no se considera al mozo (Areas publicas); su porcentaje se distribuye proporcionalmente entre los rubros participantes.</p>}</div>
        {availableTipStaff.length === 0 ? <EmptyState>{isManager ? 'Registra primero al personal que participa en este turno.' : 'El gerente debe registrar al personal antes de realizar el prorrateo.'}</EmptyState> : <div className="grid gap-2 sm:grid-cols-2">{availableTipStaff.map((person) => {
          const selected = participants.find((item) => item.id === person.id)
          return <div key={person.id} className={`grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded border p-3 ${selected ? 'border-[var(--brand-green)] bg-[#f1fbf5]' : 'border-[var(--brand-line)]'}`}><input type="checkbox" checked={Boolean(selected)} onChange={() => toggleParticipant(person.id)} aria-label={`Seleccionar a ${person.nombre}`} className="h-6 w-6 accent-[var(--brand-green)]" /><button type="button" onClick={() => toggleParticipant(person.id)} className="text-left"><span className="block font-black">{person.nombre}</span><span className="text-sm text-[var(--brand-muted)]">{tipAreaLabels[person.area]}</span></button>{selected && <label className="grid gap-1 text-xs font-bold">Horas<input type="number" min="0.25" step="0.25" value={selected.horas} onChange={(event) => updateHours(person.id, Number(event.target.value))} className="brand-focus h-10 w-20 rounded border border-[var(--brand-line)] px-2 text-center font-black" /></label>}</div>
        })}</div>}
      </Panel>

      <Panel className="tip-print-area mb-4">
        <div className="print-only mb-4 border-b-2 border-black pb-3">
          <div className="flex items-center justify-between gap-4"><div><p className="text-sm font-bold uppercase">Bajamar Ocean Front Resort · Bar La Trampa</p><h1 className="text-2xl font-black">Prorrateo de propinas del turno</h1></div><img src="/bajamar-logo.png" alt="Bajamar Ocean Front" className="h-14 w-32 object-contain" /></div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm"><p><strong>Fecha:</strong> {fecha}</p><p><strong>Turno:</strong> {turno}</p><p><strong>Total MXN:</strong> {pesos.format(totalPesos)}</p><p><strong>Total USD:</strong> {dollars.format(totalDolares)}</p></div>
          <p className="mt-2 text-xs font-bold">Porcentajes: Cocina {store.tipConfig.cocina}% · Caja {store.tipConfig.caja}% · Areas publicas {turno === 'Vespertino' ? 'No aplica' : `${store.tipConfig.areas_publicas}%`} · Meseros y capitanes {store.tipConfig.meseros_capitanes}%</p>
          <p className="mt-2 text-xs">Metodo: cada bolsa se reparte entre el personal presente del rubro, proporcionalmente a sus horas trabajadas. MXN y USD se distribuyen por separado.</p>
        </div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-black">Resultado del prorrateo</h3><button type="button" disabled={!canPrint} onClick={() => window.print()} className="no-print inline-flex items-center gap-2 rounded border border-[var(--brand-blue)] px-4 py-3 font-black text-[var(--brand-blue-dark)] disabled:cursor-not-allowed disabled:opacity-45"><Printer size={19} /> Imprimir prorrateo</button></div>
        {allocations.length === 0 ? <EmptyState>Selecciona al personal del turno para ver el reparto.</EmptyState> : <div className="overflow-x-auto"><table className="w-full min-w-[600px] border-collapse text-left"><thead><tr className="border-b border-[var(--brand-line)] text-sm text-[var(--brand-muted)]"><th className="p-2">Colaborador</th><th className="p-2">Rubro</th><th className="p-2 text-right">Horas</th><th className="p-2 text-right">MXN</th><th className="p-2 text-right">USD</th></tr></thead><tbody>{allocations.map((row) => <tr key={row.id} className="border-b border-[var(--brand-line)]"><td className="p-2 font-black">{row.nombre}</td><td className="p-2 font-bold">{tipAreaLabels[row.area]}</td><td className="p-2 text-right">{row.horas.toFixed(2)}</td><td className="p-2 text-right text-lg font-black text-[var(--brand-green-dark)]">{pesos.format(row.montoPesos)}</td><td className="p-2 text-right text-lg font-black text-[var(--brand-blue-dark)]">{dollars.format(row.montoDolares)}</td></tr>)}</tbody><tfoot><tr><td colSpan={3} className="p-2 text-right font-black">Total distribuido</td><td className="p-2 text-right text-xl font-black">{pesos.format(allocations.reduce((sum, row) => sum + row.montoPesos, 0))}</td><td className="p-2 text-right text-xl font-black">{dollars.format(allocations.reduce((sum, row) => sum + row.montoDolares, 0))}</td></tr></tfoot></table></div>}
        <div className="print-only mt-12 grid grid-cols-2 gap-12 text-center text-sm"><div className="border-t border-black pt-2">Elaboro / entrego</div><div className="border-t border-black pt-2">Reviso / autorizo</div></div>
        <button type="button" onClick={() => { const result = store.saveTipPool({ id: editingId, fecha, turno, totalPesos, totalDolares, participants }); setMessage(result.message); if (result.ok) setEditingId(result.poolId) }} className="no-print mt-4 inline-flex items-center gap-2 rounded bg-[var(--brand-blue)] px-4 py-3 font-black text-white"><Save size={18} /> {editingId ? 'Actualizar prorrateo' : 'Guardar prorrateo'}</button>
        {message && <p role="status" className="no-print mt-3 rounded bg-[#e4f6fb] p-3 font-bold text-[var(--brand-blue-dark)]">{message}</p>}
      </Panel>

      <div className="no-print"><h3 className="mb-3 text-lg font-black">Historial de turnos</h3>{store.tipPools.length === 0 ? <EmptyState>Aun no hay prorrateos guardados.</EmptyState> : <div className="grid gap-2">{store.tipPools.map((pool) => <button key={pool.id} type="button" onClick={() => loadPool(pool.id)} className="grid gap-1 rounded border border-[var(--brand-line)] bg-white p-3 text-left shadow-sm sm:grid-cols-[1fr_auto] sm:items-center"><span><span className="block font-black">{pool.fecha} · {pool.turno}</span><span className="text-sm text-[var(--brand-muted)]">{pool.participants.length} colaboradores · Actualizado {new Date(pool.updatedAt).toLocaleString('es-MX')}</span></span><span className="text-right"><span className="block text-xl font-black text-[var(--brand-green-dark)]">{pesos.format(pool.totalPesos)}</span><span className="block text-lg font-black text-[var(--brand-blue-dark)]">{dollars.format(pool.totalDolares)}</span></span></button>)}</div>}</div>
    </div>
  )
}
