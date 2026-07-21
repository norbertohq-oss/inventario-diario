# Arquitectura Fase 1 - Inventario Bar La Trampa

## Enfoque

La primera version prioriza captura rapida en tablet/celular. La UI evita formularios largos y sigue el flujo diario:

1. Abrir dia operativo
2. Capturar inventario inicial
3. Registrar ventas
4. Capturar inventario final
5. Revisar diferencias
6. Consultar pedido sugerido
7. Consultar historial y exportar Excel

La app actual usa `localStorage` para poder probarse sin credenciales. La capa `services` deja preparada la migracion a Supabase.

## Tablas SQL

- `staff_users`: usuarios internos con rol, PIN hasheado, sal, estado, bloqueo y datos visuales.
- `access_audit`: auditoria de login, intentos fallidos, dispositivo e IP.
- `products`: catalogo de productos importado desde Excel.
- `inventory_shifts`: dia operativo abierto/cerrado por fecha, bar y responsable.
- `inventory_shifts.initial_closed_at`: candado del inventario inicial; una vez definido ya no debe aceptar cambios.
- `inventory_shifts.turno`: se conserva por compatibilidad interna, pero la app usa siempre `Dia completo`.
- `inventory_counts`: conteos por producto y etapa (`initial`, `final`).
- `sales_entries`: ventas manuales o importadas por CSV; lista para fuente futura `lightspeed`.
- `inventory_adjustments`: ajustes autorizados por gerente para Fase 2.
- `monthly_closures` (Fase Supabase): registro de meses exportados/cerrados por gerente.
- `tip_distribution_settings`: porcentajes vigentes por area; solo el gerente puede modificarlos y siempre deben sumar 100%.
- Caja y Areas Publicas mantienen porcentajes iguales; la configuracion inicial es 20% Cocina, 5% Caja, 5% Areas Publicas y 70% Meseros/Capitanes.
- `tip_staff_members`: catalogo permanente del personal que participa en propinas, separado de los usuarios con acceso y PIN.
- `tip_pools` y `tip_pool_participants`: prorrateos matutinos o vespertinos en MXN y USD, sin conversion forzada, con fotografia de porcentajes, horas y montos individuales.

## Relaciones

- `inventory_shifts.responsable_id -> staff_users.id`
- `inventory_counts.shift_id -> inventory_shifts.id`
- `inventory_counts.product_id -> products.id`
- `sales_entries.shift_id -> inventory_shifts.id`
- `sales_entries.product_id -> products.id`
- `inventory_adjustments.authorized_by -> staff_users.id`

`products.codigo` no debe ser llave unica global porque el Excel contiene codigos repetidos y algunas filas sin codigo.

## RLS Supabase

Con PIN tipo POS no conviene exponer verificacion del hash en cliente. La recomendacion de produccion es:

- Verificar PIN en una Edge Function o RPC `verify_staff_pin`.
- Emitir una sesion corta en `staff_sessions`.
- Guardar `staff_user_id` y `role` en contexto seguro para las politicas.

Politicas propuestas:

- Gerente: CRUD de productos, usuarios, ajustes y lectura total.
- Capitan: lectura de productos, escritura del dia operativo/conteos/ventas/observaciones, lectura de diferencias, pedido e historial.
- Bartender: lectura de productos activos, escritura de conteos, lectura de minimos/maximos/alertas/pedido.

## Estructura

- `src/types`: tipos TypeScript del dominio.
- `src/services`: importacion Excel, PIN/hash, calculos, storage y cliente Supabase.
- `src/hooks`: `useBarStore` como fachada de estado de Fase 1.
- `src/components`: pantallas de acceso, dashboard, inventario, ventas, diferencias, pedido, productos y usuarios.
- `supabase/migrations`: SQL inicial para Supabase/PostgreSQL.
- `public/data`: Excel base usado para precargar catalogo.

## Componentes React

- `AccessScreen`: entrada POS por usuario + PIN.
- `Dashboard`: indicadores y apertura del dia operativo.
- `InventoryCapture`: captura inicial/final agrupada por subcategoria.
- `SalesCapture`: ventas manuales por producto.
- `ReconciliationView`: consumo fisico vs ventas.
- `SuggestedOrder`: maximo - existencia final cuando baja del minimo.
- `HistoryView`: consulta dias pasados, exporta Excel diario/mensual y permite cierre mensual al gerente.
- `ProductsView`: busqueda e importacion Excel.
- `StaffManager`: alta/activacion de usuarios por gerente.
- `TipsView`: catalogo permanente, seleccion del personal presente, prorrateo por horas e impresion nativa compatible con impresoras configuradas en la tablet.

## Hooks

- `useBarStore`: sesion, carga inicial, acciones del dia operativo, conteos, ventas, productos, usuarios y auditoria.

## Servicios

- `excelImport`: parsea hojas con bloques categoria/encabezado/productos.
- `pin`: PBKDF2 SHA-256 con sal para PIN local.
- `calculations`: stock, pedido sugerido y conciliacion.
- `excelExport`: genera libros `.xlsx` con resumen, conteos inicial/final, ventas y conciliacion.
- `storage`: persistencia temporal.
- `supabaseClient`: cliente preparado con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

## Fase 2

- Reportes por fecha/rango.
- Exportacion Excel/PDF.
- Historial por fecha.
- Ajustes autorizados por gerente.
- Importador CSV de ventas.
- Integracion Lightspeed mediante adaptador `salesProvider`.
