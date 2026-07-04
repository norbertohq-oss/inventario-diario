import * as XLSX from 'xlsx'
import type { Product, UnitMeasure } from '../types/domain'
import { createId } from './ids'

function cellText(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function toNumber(value: unknown, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function normalizeUnit(value: string): UnitMeasure {
  const lower = value.toLowerCase()
  if (lower.includes('pieza')) return 'pieza'
  if (lower.includes('paquete')) return 'paquete'
  if (lower.includes('litro')) return 'litro'
  if (lower.includes('botella')) return 'botella'
  return 'otro'
}

function categoryGroup(sheetName: string, subcategory: string) {
  const name = `${sheetName} ${subcategory}`.toLowerCase()
  if (name.includes('licor')) return 'Licores'
  if (name.includes('cerveza')) return 'Cervezas'
  if (name.includes('vino') || name.includes('champagne') || name.includes('bajamar')) return 'Vinos'
  return 'Otros'
}

export function parseInventoryWorkbook(buffer: ArrayBuffer): Product[] {
  const workbook = XLSX.read(buffer, { type: 'array' })
  const now = new Date().toISOString()
  const products: Product[] = []

  for (const sheetName of workbook.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
      header: 1,
      blankrows: false,
      defval: null,
    })

    let subcategory = ''
    let unit: UnitMeasure = 'botella'
    let factorLabel = ''

    for (const row of rows) {
      const [first, second, third, fourth, fifth] = row
      const name = cellText(second)
      const maybeMin = toNumber(fourth, Number.NaN)
      const maybeMax = toNumber(fifth, Number.NaN)
      const factor = toNumber(third, 1)

      if (name && Number.isFinite(maybeMin) && Number.isFinite(maybeMax)) {
        const codigo = first == null || first === '' ? `AUTO-${products.length + 1}` : String(first).trim()
        products.push({
          id: createId('prod'),
          codigo,
          nombre: name,
          categoria: categoryGroup(sheetName, subcategory),
          subcategoria: subcategory || 'General',
          unidad_medida: unit,
          factor_conversion: factor,
          tragos_por_botella: factorLabel.toLowerCase().includes('trago') ? factor : null,
          minimo: maybeMin,
          maximo: maybeMax,
          existencia_actual: maybeMax,
          activo: true,
          fecha_creacion: now,
          fecha_actualizacion: now,
        })
        continue
      }

      if (cellText(first).toLowerCase().startsWith('codigo')) {
        factorLabel = cellText(third)
        continue
      }

      if (!first && name && third == null && fourth) {
        subcategory = name
        unit = normalizeUnit(cellText(fourth))
      }
    }
  }

  return products
}

export async function loadBundledProducts() {
  const response = await fetch('/data/Inventario%20Bar%20La%20Trampa.xlsx')
  const buffer = await response.arrayBuffer()
  return parseInventoryWorkbook(buffer)
}
