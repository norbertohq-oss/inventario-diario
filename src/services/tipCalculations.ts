import type { TipAllocation, TipArea, TipConfig, TipParticipant, TipPosition } from '../types/domain'

export const tipAreaLabels: Record<TipArea, string> = {
  cocina: 'Cocina',
  caja: 'Caja',
  areas_publicas: 'Areas publicas',
  meseros_capitanes: 'Meseros y capitanes',
}

export const tipPositionLabels: Record<TipPosition, string> = {
  cocina: 'Cocina',
  caja: 'Caja',
  areas_publicas: 'Areas publicas',
  mesero: 'Mesero',
  capitan: 'Capitan',
}

export function areaForPosition(position: TipPosition): TipArea {
  if (position === 'mesero' || position === 'capitan') return 'meseros_capitanes'
  return position
}

export function percentageTotal(config: TipConfig) {
  return Object.values(config).reduce((sum, value) => sum + value, 0)
}

export function calculateTipAllocations(totalPesos: number, totalDolares: number, config: TipConfig, participants: TipParticipant[]): TipAllocation[] {
  const pesosByParticipant = calculateCurrency(totalPesos, config, participants)
  const dollarsByParticipant = calculateCurrency(totalDolares, config, participants)

  return participants.map((person, index) => ({
    ...person,
    area: areaForPosition(person.puesto),
    unidades: person.horas * person.factor,
    montoPesos: pesosByParticipant[index],
    montoDolares: dollarsByParticipant[index],
  }))
}

function calculateCurrency(total: number, config: TipConfig, participants: TipParticipant[]) {
  const totalCents = Math.round(total * 100)
  const areas = Object.keys(config) as TipArea[]
  const exactAreaCents = areas.map((area) => ({ area, exact: (totalCents * config[area]) / 100 }))
  const areaCents = allocateCents(totalCents, exactAreaCents.map((item) => item.exact))

  const amounts = new Map<string, number>()
  areas.forEach((area, areaIndex) => {
    const members = participants.map((person, index) => ({ person, index })).filter(({ person }) => areaForPosition(person.puesto) === area)
    const units = members.map(({ person }) => person.horas * person.factor)
    const unitTotal = units.reduce((sum, value) => sum + value, 0)
    if (unitTotal <= 0) return

    const memberCents = allocateCents(
      areaCents[areaIndex],
      units.map((value) => (areaCents[areaIndex] * value) / unitTotal),
    )

    members.forEach(({ person }, index) => amounts.set(person.id, memberCents[index] / 100))
  })
  return participants.map((person) => amounts.get(person.id) ?? 0)
}

function allocateCents(target: number, exactValues: number[]) {
  if (exactValues.length === 0) return []
  const base = exactValues.map(Math.floor)
  let remaining = target - base.reduce((sum, value) => sum + value, 0)
  const order = exactValues
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index)
  for (let index = 0; index < remaining; index += 1) base[order[index % order.length].index] += 1
  return base
}
