export type Role = 'gerente' | 'capitan' | 'bartender'
export type AppView = 'dashboard' | 'initial' | 'sales' | 'final' | 'reconciliation' | 'order' | 'history' | 'products' | 'tips' | 'staff'
export type ShiftName = 'Dia completo'
export type UnitMeasure = 'botella' | 'pieza' | 'paquete' | 'litro' | 'otro'

export type StaffUser = {
  id: string
  nombre: string
  apellidos: string
  rol: Role
  pinHash: string
  pinSalt: string
  activo: boolean
  fotografia?: string
  color?: string
  lockedUntil?: string
  failedAttempts: number
  createdAt: string
  updatedAt: string
}

export type Product = {
  id: string
  codigo: string
  nombre: string
  categoria: string
  subcategoria: string
  unidad_medida: UnitMeasure
  factor_conversion: number
  tragos_por_botella: number | null
  minimo: number
  maximo: number
  existencia_actual: number
  activo: boolean
  fecha_creacion: string
  fecha_actualizacion: string
}

export type InventoryShift = {
  id: string
  fecha: string
  turno: ShiftName
  bar: string
  responsableId: string
  estado: 'abierto' | 'cerrado'
  observaciones: string
  initialCounts: Record<string, number>
  finalCounts: Record<string, number>
  createdAt: string
  initialClosedAt?: string
  closedAt?: string
}

export type SaleEntry = {
  id: string
  shiftId: string
  productId: string
  cantidad: number
  unidad: UnitMeasure
  fecha: string
  turno: ShiftName
}

export type AuditEvent = {
  id: string
  userId?: string
  event: 'login_ok' | 'login_failed' | 'locked' | 'logout'
  at: string
  ip?: string
  device: string
  failedAttempts: number
}

export type TipArea = 'cocina' | 'caja' | 'areas_publicas' | 'meseros_capitanes'
export type TipShift = 'Matutino' | 'Vespertino'

export type TipConfig = Record<TipArea, number>

export type TipParticipant = {
  id: string
  nombre: string
  area: TipArea
  horas: number
}

export type TipAllocation = TipParticipant & {
  montoPesos: number
  montoDolares: number
}

export type TipStaffMember = {
  id: string
  nombre: string
  area: TipArea
  activo: boolean
  createdAt: string
  updatedAt: string
}

export type TipPool = {
  id: string
  fecha: string
  turno: TipShift
  totalPesos: number
  totalDolares: number
  config: TipConfig
  participants: TipParticipant[]
  allocations: TipAllocation[]
  createdBy: string
  createdAt: string
  updatedAt: string
}

export type Session = {
  user: StaffUser
  startedAt: string
}

export type ReconciliationRow = {
  product: Product
  initial: number
  final: number
  physicalConsumption: number
  sold: number
  difference: number
  status: 'correcto' | 'diferencia_menor' | 'diferencia_critica'
}

export type StoreState = {
  products: Product[]
  staff: StaffUser[]
  shifts: InventoryShift[]
  sales: SaleEntry[]
  audit: AuditEvent[]
  tipConfig: TipConfig
  tipStaff: TipStaffMember[]
  tipPools: TipPool[]
}
