import type { StoreState } from '../types/domain'

const key = 'la-trampa-inventory-v2'

export function readStore(): StoreState | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as StoreState
  } catch {
    localStorage.removeItem(key)
    return null
  }
}

export function writeStore(state: StoreState) {
  localStorage.setItem(key, JSON.stringify(state))
}
