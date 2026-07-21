import type { StoreState, TipConfig } from '../types/domain'

const key = 'la-trampa-inventory-v2'

export const defaultTipConfig: TipConfig = {
  cocina: 20,
  caja: 5,
  areas_publicas: 0,
  meseros_capitanes: 75,
}

export function readStore(): StoreState | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    const saved = JSON.parse(raw) as Partial<StoreState>
    return {
      products: saved.products ?? [],
      staff: saved.staff ?? [],
      shifts: saved.shifts ?? [],
      sales: saved.sales ?? [],
      audit: saved.audit ?? [],
      tipConfig: saved.tipConfig ?? defaultTipConfig,
      tipPools: (saved.tipPools ?? []).map((pool) => {
        const legacyPool = pool as typeof pool & { total?: number; allocations: Array<(typeof pool.allocations)[number] & { monto?: number }> }
        return {
          ...pool,
          totalPesos: pool.totalPesos ?? legacyPool.total ?? 0,
          totalDolares: pool.totalDolares ?? 0,
          allocations: legacyPool.allocations.map((allocation) => ({
            ...allocation,
            montoPesos: allocation.montoPesos ?? (allocation as typeof allocation & { monto?: number }).monto ?? 0,
            montoDolares: allocation.montoDolares ?? 0,
          })),
        }
      }),
    }
  } catch {
    localStorage.removeItem(key)
    return null
  }
}

export function writeStore(state: StoreState) {
  localStorage.setItem(key, JSON.stringify(state))
}
