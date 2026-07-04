import type { Role } from '../types/domain'

export const defaultStaffSeed: Array<{
  nombre: string
  apellidos: string
  rol: Role
  pin: string
  color: string
}> = [
  { nombre: 'Norberto', apellidos: 'Hernandez', rol: 'gerente', pin: '1008', color: '#078fc3' },
]
