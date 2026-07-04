import * as XLSX from 'xlsx'
import { reconcile, suggestedOrder } from './calculations'
import type { InventoryShift, Product, SaleEntry, StaffUser } from '../types/domain'

function downloadWorkbook(workbook: XLSX.WorkBook, filename: string) {
  XLSX.writeFile(workbook, filename, { compression: true })
}

function userName(users: StaffUser[], id: string) {
  const user = users.find((item) => item.id === id)
  return user ? `${user.nombre} ${user.apellidos}` : ''
}

function sheetName(value: string) {
  return value.slice(0, 31).replace(/[\\/?*[\]:]/g, '-')
}

export function exportInventoryDay(input: {
  shift: InventoryShift
  products: Product[]
  sales: SaleEntry[]
  staff: StaffUser[]
}) {
  const { shift, products, sales, staff } = input
  const daySales = sales.filter((sale) => sale.shiftId === shift.id)
  const rows = products
    .filter((product) => product.activo)
    .map((product) => {
      const initial = shift.initialCounts[product.id] ?? ''
      const final = shift.finalCounts[product.id] ?? ''
      const sold = daySales.filter((sale) => sale.productId === product.id).reduce((sum, sale) => sum + sale.cantidad, 0)
      const physicalConsumption = Number(initial || 0) - Number(final || 0)
      const difference = physicalConsumption - sold

      return {
        Codigo: product.codigo,
        Producto: product.nombre,
        Categoria: product.categoria,
        Subcategoria: product.subcategoria,
        Unidad: product.unidad_medida,
        'Tragos por botella': product.tragos_por_botella ?? '',
        Minimo: product.minimo,
        Maximo: product.maximo,
        'Inventario inicial 7 AM': initial,
        'Inventario final 11 PM': final,
        'Consumo fisico': physicalConsumption,
        'Ventas registradas': sold,
        Diferencia: difference,
        'Pedido sugerido': suggestedOrder(product, Number(final || product.existencia_actual)),
      }
    })

  const salesRows = daySales.map((sale) => {
    const product = products.find((item) => item.id === sale.productId)
    return {
      Fecha: sale.fecha,
      Producto: product?.nombre ?? '',
      Codigo: product?.codigo ?? '',
      Cantidad: sale.cantidad,
      Unidad: sale.unidad,
      Fuente: 'manual',
    }
  })

  const reconciliationRows = reconcile(products, shift, sales).map((row) => ({
    Codigo: row.product.codigo,
    Producto: row.product.nombre,
    Inicial: row.initial,
    Final: row.final,
    'Consumo fisico': row.physicalConsumption,
    Ventas: row.sold,
    Diferencia: row.difference,
    Estado: row.status,
  }))

  const summary = [
    ['Bar', shift.bar],
    ['Fecha', shift.fecha],
    ['Responsable', userName(staff, shift.responsableId)],
    ['Inventario inicial', shift.initialClosedAt ? 'Cerrado' : 'Pendiente'],
    ['Inventario final', shift.closedAt ? 'Cerrado' : 'Pendiente'],
    ['Apertura', '7:00 AM'],
    ['Cierre', '11:00 PM'],
  ]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(summary), 'Resumen')
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Inventario')
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(salesRows), 'Ventas')
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(reconciliationRows), 'Conciliacion')
  downloadWorkbook(workbook, `Inventario-La-Trampa-${shift.fecha}.xlsx`)
}

export function exportInventoryMonth(input: {
  month: string
  shifts: InventoryShift[]
  products: Product[]
  sales: SaleEntry[]
  staff: StaffUser[]
}) {
  const { month, shifts, products, sales, staff } = input
  const workbook = XLSX.utils.book_new()
  const monthShifts = shifts.filter((shift) => shift.fecha.startsWith(month)).sort((a, b) => a.fecha.localeCompare(b.fecha))

  const summaryRows = monthShifts.map((shift) => {
    const rows = reconcile(products, shift, sales)
    return {
      Fecha: shift.fecha,
      Bar: shift.bar,
      Responsable: userName(staff, shift.responsableId),
      'Inicial cerrado': shift.initialClosedAt ? 'Si' : 'No',
      'Final cerrado': shift.closedAt ? 'Si' : 'No',
      Ventas: sales.filter((sale) => sale.shiftId === shift.id).reduce((sum, sale) => sum + sale.cantidad, 0),
      Diferencias: rows.reduce((sum, row) => sum + Math.abs(row.difference), 0),
    }
  })

  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summaryRows), 'Resumen mensual')
  for (const shift of monthShifts) {
    const rows = products
      .filter((product) => product.activo)
      .map((product) => ({
        Codigo: product.codigo,
        Producto: product.nombre,
        Categoria: product.categoria,
        Subcategoria: product.subcategoria,
        'Inicial 7 AM': shift.initialCounts[product.id] ?? '',
        'Final 11 PM': shift.finalCounts[product.id] ?? '',
        Ventas: sales.filter((sale) => sale.shiftId === shift.id && sale.productId === product.id).reduce((sum, sale) => sum + sale.cantidad, 0),
      }))
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), sheetName(shift.fecha))
  }

  downloadWorkbook(workbook, `Inventarios-La-Trampa-${month}.xlsx`)
}
