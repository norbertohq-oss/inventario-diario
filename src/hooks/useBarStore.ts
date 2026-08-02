import { useCallback, useEffect, useMemo, useState } from 'react'
import { defaultStaffSeed } from '../data/defaultStaff'
import { reconcile } from '../services/calculations'
import { exportInventoryDay, exportInventoryMonth } from '../services/excelExport'
import { loadBundledProducts, parseInventoryWorkbook } from '../services/excelImport'
import { createId } from '../services/ids'
import { createSalt, hashPin, isValidPin, verifyPin } from '../services/pin'
import { defaultTipConfig, readStore, writeStore } from '../services/storage'
import { calculateTipAllocations, percentageTotal, tipAreasForShift } from '../services/tipCalculations'
import type {
  AppView,
  AuditEvent,
  InventoryShift,
  Product,
  Role,
  SaleEntry,
  Session,
  StaffUser,
  StoreState,
  TipArea,
  TipConfig,
  TipParticipant,
  TipShift,
  TipStaffMember,
  UnitMeasure,
} from '../types/domain'

async function createDefaultStaff(): Promise<StaffUser[]> {
  const now = new Date().toISOString()
  return Promise.all(
    defaultStaffSeed.map(async (seed) => {
      const salt = createSalt()
      return {
        id: createId('usr'),
        nombre: seed.nombre,
        apellidos: seed.apellidos,
        rol: seed.rol,
        pinHash: await hashPin(seed.pin, salt),
        pinSalt: salt,
        activo: true,
        color: seed.color,
        failedAttempts: 0,
        createdAt: now,
        updatedAt: now,
      }
    }),
  )
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function deviceLabel() {
  return navigator.userAgent.slice(0, 160)
}

export function useBarStore() {
  const [state, setState] = useState<StoreState>({ products: [], staff: [], shifts: [], sales: [], audit: [], tipConfig: defaultTipConfig, tipStaff: [], tipPools: [] })
  const [session, setSession] = useState<Session | null>(null)
  const [view, setView] = useState<AppView>('dashboard')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    async function bootstrap() {
      const saved = readStore()
      if (saved) {
        if (mounted) setState(saved)
        setLoading(false)
        return
      }

      const [staff, products] = await Promise.all([createDefaultStaff(), loadBundledProducts()])
      if (!mounted) return
      setState({ products, staff, shifts: [], sales: [], audit: [], tipConfig: defaultTipConfig, tipStaff: [], tipPools: [] })
      setLoading(false)
    }

    bootstrap()
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    if (!loading) writeStore(state)
  }, [loading, state])

  const activeShift = useMemo(
    () => state.shifts.find((shift) => shift.estado === 'abierto') ?? state.shifts.at(-1),
    [state.shifts],
  )

  const reconciliation = useMemo(() => reconcile(state.products, activeShift, state.sales), [activeShift, state.products, state.sales])

  const audit = useCallback((event: AuditEvent['event'], userId: string | undefined, failedAttempts: number) => {
    setState((current) => ({
      ...current,
      audit: [
        { id: createId('audit'), userId, event, at: new Date().toISOString(), device: deviceLabel(), failedAttempts },
        ...current.audit,
      ].slice(0, 250),
    }))
  }, [])

  const login = useCallback(
    async (userId: string, pin: string) => {
      const user = state.staff.find((item) => item.id === userId)
      if (!user || !isValidPin(pin)) return { ok: false, message: 'PIN incorrecto' }
      if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
        return { ok: false, message: 'Usuario bloqueado por 5 minutos' }
      }

      const ok = await verifyPin(pin, user.pinSalt, user.pinHash)
      if (ok) {
        const cleanUser = { ...user, failedAttempts: 0, lockedUntil: undefined, updatedAt: new Date().toISOString() }
        setState((current) => ({ ...current, staff: current.staff.map((item) => (item.id === user.id ? cleanUser : item)) }))
        setSession({ user: cleanUser, startedAt: new Date().toISOString() })
        audit('login_ok', user.id, 0)
        setView('dashboard')
        return { ok: true, message: '' }
      }

      const failedAttempts = user.failedAttempts + 1
      const lockedUntil = failedAttempts >= 5 ? new Date(Date.now() + 5 * 60 * 1000).toISOString() : undefined
      setState((current) => ({
        ...current,
        staff: current.staff.map((item) =>
          item.id === user.id ? { ...item, failedAttempts, lockedUntil, updatedAt: new Date().toISOString() } : item,
        ),
      }))
      audit(lockedUntil ? 'locked' : 'login_failed', user.id, failedAttempts)
      return { ok: false, message: lockedUntil ? 'Usuario bloqueado por 5 minutos' : 'PIN incorrecto' }
    },
    [audit, state.staff],
  )

  const logout = useCallback(() => {
    audit('logout', session?.user.id, 0)
    setSession(null)
    setView('dashboard')
  }, [audit, session?.user.id])

  const openShift = useCallback((fecha: string, bar: string, responsableId: string) => {
    const shift: InventoryShift = {
      id: createId('shift'),
      fecha,
      turno: 'Dia completo',
      bar,
      responsableId,
      estado: 'abierto',
      observaciones: '',
      initialCounts: {},
      finalCounts: {},
      createdAt: new Date().toISOString(),
    }
    setState((current) => {
      const existingDay = current.shifts.find((item) => item.fecha === fecha && item.bar === bar && item.estado === 'abierto')
      if (existingDay) return current

      return {
        ...current,
        shifts: [
          ...current.shifts.map((item) => ({ ...item, estado: 'cerrado' as const })),
          shift,
        ],
      }
    })
    setView('initial')
  }, [])

  const updateCount = useCallback((mode: 'initial' | 'final', productId: string, value: number) => {
    setState((current) => {
      const shift = current.shifts.find((item) => item.estado === 'abierto')
      if (!shift) return current
      if (mode === 'initial' && shift.initialClosedAt) return current
      const key = mode === 'initial' ? 'initialCounts' : 'finalCounts'
      const updatedShift = { ...shift, [key]: { ...shift[key], [productId]: value } }
      const products =
        mode === 'final'
          ? current.products.map((product) =>
              product.id === productId ? { ...product, existencia_actual: value, fecha_actualizacion: new Date().toISOString() } : product,
            )
          : current.products
      return { ...current, products, shifts: current.shifts.map((item) => (item.id === shift.id ? updatedShift : item)) }
    })
  }, [])

  const closeInitialInventory = useCallback(() => {
    setState((current) => ({
      ...current,
      shifts: current.shifts.map((shift) =>
        shift.estado === 'abierto' && !shift.initialClosedAt
          ? {
              ...shift,
              finalCounts: { ...shift.initialCounts, ...shift.finalCounts },
              initialClosedAt: new Date().toISOString(),
            }
          : shift,
      ),
    }))
    setView(session?.user.rol === 'bartender' ? 'final' : 'sales')
  }, [session?.user.rol])

  const closeShift = useCallback(() => {
    setState((current) => ({
      ...current,
      shifts: current.shifts.map((shift) =>
        shift.estado === 'abierto' ? { ...shift, estado: 'cerrado', closedAt: new Date().toISOString() } : shift,
      ),
    }))
    setView('reconciliation')
  }, [])

  const addSale = useCallback(
    (productId: string, cantidad: number, unidad: UnitMeasure) => {
      const shift = activeShift
      if (!shift) return
      const sale: SaleEntry = { id: createId('sale'), shiftId: shift.id, productId, cantidad, unidad, fecha: shift.fecha, turno: shift.turno }
      setState((current) => ({ ...current, sales: [sale, ...current.sales] }))
    },
    [activeShift],
  )

  const upsertProduct = useCallback((product: Product) => {
    setState((current) => {
      const exists = current.products.some((item) => item.id === product.id)
      return {
        ...current,
        products: exists
          ? current.products.map((item) => (item.id === product.id ? product : item))
          : [{ ...product, id: createId('prod') }, ...current.products],
      }
    })
  }, [])

  const importProducts = useCallback(async (file: File) => {
    const products = parseInventoryWorkbook(await file.arrayBuffer())
    setState((current) => ({ ...current, products }))
    return products.length
  }, [])

  const createStaff = useCallback(async (input: { nombre: string; apellidos: string; rol: Role; pin: string }) => {
    if (!isValidPin(input.pin)) return false
    const now = new Date().toISOString()
    const salt = createSalt()
    const staff: StaffUser = {
      id: createId('usr'),
      nombre: input.nombre,
      apellidos: input.apellidos,
      rol: input.rol,
      pinHash: await hashPin(input.pin, salt),
      pinSalt: salt,
      activo: true,
      failedAttempts: 0,
      createdAt: now,
      updatedAt: now,
    }
    setState((current) => ({ ...current, staff: [staff, ...current.staff] }))
    return true
  }, [])

  const toggleStaff = useCallback((userId: string) => {
    setState((current) => ({
      ...current,
      staff: current.staff.map((item) =>
        item.id === userId ? { ...item, activo: !item.activo, updatedAt: new Date().toISOString() } : item,
      ),
    }))
  }, [])

  const updateTipConfig = useCallback((config: TipConfig) => {
    if (session?.user.rol !== 'gerente' || Math.abs(percentageTotal(config) - 100) > 0.001) return false
    if (config.caja !== config.areas_publicas) return false
    if (Object.values(config).some((value) => !Number.isFinite(value) || value < 0 || value > 100)) return false
    setState((current) => ({ ...current, tipConfig: config }))
    return true
  }, [session?.user.rol])

  const createTipStaff = useCallback((input: { nombre: string; area: TipArea }) => {
    if (session?.user.rol !== 'gerente' || !input.nombre.trim()) return false
    const duplicate = state.tipStaff.some((person) => person.activo && person.area === input.area && person.nombre.trim().toLocaleLowerCase('es-MX') === input.nombre.trim().toLocaleLowerCase('es-MX'))
    if (duplicate) return false
    const now = new Date().toISOString()
    const person: TipStaffMember = { id: createId('tip_staff'), nombre: input.nombre.trim(), area: input.area, activo: true, createdAt: now, updatedAt: now }
    setState((current) => ({ ...current, tipStaff: [...current.tipStaff, person] }))
    return true
  }, [session?.user.rol, state.tipStaff])

  const toggleTipStaff = useCallback((personId: string) => {
    if (session?.user.rol !== 'gerente') return false
    setState((current) => ({
      ...current,
      tipStaff: current.tipStaff.map((person) => person.id === personId ? { ...person, activo: !person.activo, updatedAt: new Date().toISOString() } : person),
    }))
    return true
  }, [session?.user.rol])

  const deleteTipStaff = useCallback((personId: string) => {
    if (session?.user.rol !== 'gerente') return false
    setState((current) => ({ ...current, tipStaff: current.tipStaff.filter((person) => person.id !== personId) }))
    return true
  }, [session?.user.rol])

  const saveTipPool = useCallback((input: { id?: string; fecha: string; turno: TipShift; totalPesos: number; totalDolares: number; participants: TipParticipant[] }) => {
    if (!session || !['gerente', 'capitan'].includes(session.user.rol)) return { ok: false, message: 'No tienes permiso para guardar este prorrateo.' }
    if (!input.fecha || !['Matutino', 'Vespertino'].includes(input.turno) || !Number.isFinite(input.totalPesos) || !Number.isFinite(input.totalDolares) || input.totalPesos < 0 || input.totalDolares < 0 || (input.totalPesos === 0 && input.totalDolares === 0)) return { ok: false, message: 'Captura fecha, turno y propinas en pesos, dolares o ambas monedas.' }
    if (Math.abs(percentageTotal(state.tipConfig) - 100) > 0.001) return { ok: false, message: 'Los porcentajes deben sumar exactamente 100%.' }
    if (input.participants.length === 0 || input.participants.some((person) => !person.nombre.trim() || person.horas <= 0)) {
      return { ok: false, message: 'Selecciona al personal del turno y captura horas validas.' }
    }
    const shiftAreas = tipAreasForShift(input.turno)
    const invalidParticipant = input.participants.find((person) => !shiftAreas.includes(person.area))
    if (invalidParticipant) return { ok: false, message: 'El personal seleccionado no corresponde al turno capturado.' }
    const fundedAreas = (Object.entries(state.tipConfig) as Array<[TipArea, number]>).filter(([area, percentage]) => shiftAreas.includes(area) && percentage > 0).map(([area]) => area)
    const representedAreas = new Set<TipArea>(input.participants.map((person) => person.area))
    const missingArea = fundedAreas.find((area) => !representedAreas.has(area))
    if (missingArea) return { ok: false, message: 'Cada area con porcentaje mayor a 0% debe tener al menos un participante.' }

    const now = new Date().toISOString()
    const existing = input.id ? state.tipPools.find((pool) => pool.id === input.id) : undefined
    const pool = {
      id: input.id ?? createId('tips'),
      fecha: input.fecha,
      turno: input.turno,
      totalPesos: input.totalPesos,
      totalDolares: input.totalDolares,
      config: { ...state.tipConfig },
      participants: input.participants,
      allocations: calculateTipAllocations(input.totalPesos, input.totalDolares, state.tipConfig, input.participants, input.turno),
      createdBy: existing?.createdBy ?? session.user.id,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }
    setState((current) => ({ ...current, tipPools: [pool, ...current.tipPools.filter((item) => item.id !== pool.id)] }))
    return { ok: true, message: 'Prorrateo guardado correctamente.', poolId: pool.id }
  }, [session, state.tipConfig, state.tipPools])

  const exportDay = useCallback((shiftId: string) => {
    const shift = state.shifts.find((item) => item.id === shiftId)
    if (!shift) return false
    exportInventoryDay({ shift, products: state.products, sales: state.sales, staff: state.staff })
    return true
  }, [state.products, state.sales, state.shifts, state.staff])

  const exportMonth = useCallback((month: string) => {
    exportInventoryMonth({
      month,
      shifts: state.shifts,
      products: state.products,
      sales: state.sales,
      staff: state.staff,
    })
  }, [state.products, state.sales, state.shifts, state.staff])

  const closeMonth = useCallback((month: string) => {
    exportInventoryMonth({
      month,
      shifts: state.shifts,
      products: state.products,
      sales: state.sales,
      staff: state.staff,
    })
    setState((current) => {
      const monthShiftIds = new Set(current.shifts.filter((shift) => shift.fecha.startsWith(month)).map((shift) => shift.id))
      return {
        ...current,
        shifts: current.shifts.filter((shift) => !monthShiftIds.has(shift.id)),
        sales: current.sales.filter((sale) => !monthShiftIds.has(sale.shiftId)),
      }
    })
    setView('dashboard')
  }, [state.products, state.sales, state.shifts, state.staff])

  return {
    ...state,
    session,
    view,
    loading,
    activeShift,
    reconciliation,
    today: today(),
    setView,
    login,
    logout,
    openShift,
    updateCount,
    closeInitialInventory,
    closeShift,
    addSale,
    upsertProduct,
    importProducts,
    createStaff,
    toggleStaff,
    updateTipConfig,
    createTipStaff,
    toggleTipStaff,
    deleteTipStaff,
    saveTipPool,
    exportDay,
    exportMonth,
    closeMonth,
  }
}

export type BarStore = ReturnType<typeof useBarStore>
