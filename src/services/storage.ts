import type { StoreState, TipAllocation, TipArea, TipConfig, TipParticipant, TipPool, TipShift, TipStaffMember } from '../types/domain'

const key = 'la-trampa-inventory-v2'

export const defaultTipConfig: TipConfig = {
  cocina: 20,
  caja: 5,
  areas_publicas: 5,
  meseros_capitanes: 70,
}

function normalizeTipConfig(config: TipConfig | undefined): TipConfig {
  if (!config) return defaultTipConfig
  if (config.caja === config.areas_publicas) return config
  const meserosCapitanes = 100 - config.cocina - (config.caja * 2)
  if (meserosCapitanes < 0) return defaultTipConfig
  return { ...config, areas_publicas: config.caja, meseros_capitanes: meserosCapitanes }
}

type LegacyParticipant = Omit<TipParticipant, 'area'> & { area?: TipArea; puesto?: string; factor?: number }
type LegacyAllocation = LegacyParticipant & Partial<Pick<TipAllocation, 'montoPesos' | 'montoDolares'>> & { monto?: number }
type LegacyPool = Omit<TipPool, 'turno' | 'totalPesos' | 'totalDolares' | 'participants' | 'allocations'> & {
  turno: string
  total?: number
  totalPesos?: number
  totalDolares?: number
  participants: LegacyParticipant[]
  allocations: LegacyAllocation[]
}
type LegacyStore = Omit<Partial<StoreState>, 'tipPools'> & { tipPools?: LegacyPool[] }

function normalizeArea(person: { area?: TipArea; puesto?: string }): TipArea {
  if (person.area) return person.area
  if (person.puesto === 'mesero' || person.puesto === 'capitan') return 'meseros_capitanes'
  if (person.puesto === 'cocina' || person.puesto === 'caja' || person.puesto === 'areas_publicas') return person.puesto
  return 'meseros_capitanes'
}

function normalizeShift(turno: string): TipShift {
  return turno === 'Vespertino' ? 'Vespertino' : 'Matutino'
}

export function readStore(): StoreState | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    const saved = JSON.parse(raw) as LegacyStore
    const tipPools: TipPool[] = (saved.tipPools ?? []).map((pool) => ({
      ...pool,
      turno: normalizeShift(pool.turno),
      totalPesos: pool.totalPesos ?? pool.total ?? 0,
      totalDolares: pool.totalDolares ?? 0,
      participants: pool.participants.map((person) => ({ id: person.id, nombre: person.nombre, area: normalizeArea(person), horas: person.horas })),
      allocations: pool.allocations.map((person) => ({
        id: person.id,
        nombre: person.nombre,
        area: normalizeArea(person),
        horas: person.horas,
        montoPesos: person.montoPesos ?? person.monto ?? 0,
        montoDolares: person.montoDolares ?? 0,
      })),
    }))
    const rosterByKey = new Map<string, TipStaffMember>()
    for (const person of saved.tipStaff ?? []) rosterByKey.set(`${person.nombre.toLocaleLowerCase('es-MX')}|${person.area}`, person)
    for (const pool of tipPools) {
      for (const person of pool.participants) {
        const rosterKey = `${person.nombre.toLocaleLowerCase('es-MX')}|${person.area}`
        if (!rosterByKey.has(rosterKey)) {
          const now = pool.createdAt
          rosterByKey.set(rosterKey, { id: person.id, nombre: person.nombre, area: person.area, activo: true, createdAt: now, updatedAt: now })
        }
      }
    }
    return {
      products: saved.products ?? [],
      staff: saved.staff ?? [],
      shifts: saved.shifts ?? [],
      sales: saved.sales ?? [],
      audit: saved.audit ?? [],
      tipConfig: normalizeTipConfig(saved.tipConfig),
      tipStaff: [...rosterByKey.values()],
      tipPools,
    }
  } catch {
    localStorage.removeItem(key)
    return null
  }
}

export function writeStore(state: StoreState) {
  localStorage.setItem(key, JSON.stringify(state))
}
