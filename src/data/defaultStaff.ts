import type { Role } from '../types/domain'

export const defaultStaffSeed: Array<{
  nombre: string
  apellidos: string
  rol: Role
  pin: string
  color: string
}> = [
  { nombre: 'Juan', apellidos: 'Perez', rol: 'bartender', pin: '4821', color: '#2f5d50' },
  { nombre: 'Maria', apellidos: 'Lopez', rol: 'capitan', pin: '1530', color: '#b05a2a' },
  { nombre: 'Carlos', apellidos: 'Ruiz', rol: 'gerente', pin: '9074', color: '#303f73' },
  { nombre: 'Ana', apellidos: 'Torres', rol: 'bartender', pin: '2468', color: '#7a3c6a' },
]
