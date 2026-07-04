import type { InventoryShift, Product, ReconciliationRow, SaleEntry } from '../types/domain'

export function stockStatus(product: Product, value = product.existencia_actual) {
  if (value <= 0) return 'critico'
  if (value < product.minimo) return 'bajo'
  return 'correcto'
}

export function suggestedOrder(product: Product, finalStock = product.existencia_actual) {
  if (finalStock >= product.minimo) return 0
  return Math.max(product.maximo - finalStock, 0)
}

export function reconcile(products: Product[], shift: InventoryShift | undefined, sales: SaleEntry[]) {
  if (!shift) return []

  return products
    .filter((product) => product.activo)
    .map<ReconciliationRow>((product) => {
      const initial = shift.initialCounts[product.id] ?? product.existencia_actual
      const final = shift.finalCounts[product.id] ?? initial
      const physicalConsumption = Math.max(initial - final, 0)
      const sold = sales
        .filter((sale) => sale.shiftId === shift.id && sale.productId === product.id)
        .reduce((sum, sale) => sum + sale.cantidad, 0)
      const difference = physicalConsumption - sold
      const absolute = Math.abs(difference)
      const status =
        absolute === 0
          ? 'correcto'
          : absolute <= Math.max(1, product.factor_conversion * 0.1)
            ? 'diferencia_menor'
            : 'diferencia_critica'

      return { product, initial, final, physicalConsumption, sold, difference, status }
    })
}
