import type { TipAllocation, TipArea, TipConfig, TipParticipant } from '../types/domain'

export const tipAreaLabels: Record<TipArea, string> = {
  cocina: 'Cocina',
  caja: 'Caja',
  areas_publicas: 'Areas publicas',
  meseros_capitanes: 'Meseros y capitanes',
}

export function percentageTotal(config: TipConfig) {
  return Object.values(config).reduce((sum, value) => sum + value, 0)
}

export function calculateTipAllocations(totalPesos: number, totalDolares: number, config: TipConfig, participants: TipParticipant[]): TipAllocation[] {
  const pesosByParticipant = calculateCurrency(totalPesos, config, participants)
  const dollarsByParticipant = calculateCurrency(totalDolares, config, participants)

  return participants.map((person, index) => ({
    ...person,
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
    const members = participants.filter((person) => person.area === area)
    const totalHours = members.reduce((sum, person) => sum + person.horas, 0)
    if (totalHours <= 0) return

    const memberCents = allocateCents(
      areaCents[areaIndex],
      members.map((person) => (areaCents[areaIndex] * person.horas) / totalHours),
    )

    members.forEach((person, index) => amounts.set(person.id, memberCents[index] / 100))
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
