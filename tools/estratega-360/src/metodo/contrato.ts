/**
 * El contrato del método de los tres relojes, en marca blanca.
 *
 *   producción  → lo que se entregó, a precio de lista (`produccion_bruta`)
 *   devengo     → el derecho de cobro a tarifa contratada (`ingreso_contratado` = producción − ajustes)
 *   caja        → el dinero en banco, por fecha valor (`movimiento` con `mes` = fecha valor)
 *
 * Todo movimiento de caja se liga a su origen devengado por `mesServicio`, y así cada cifra se lee de dos formas:
 * por periodo de caja (manda para liquidez) y por cohorte de servicio (mide la calidad de cobranza).
 * Inflow y outflow son magnitudes positivas; el signo lo da `direccion`.
 */
import { z } from 'zod'

export const mesEsquema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'mes AAAA-MM')
export type Mes = z.infer<typeof mesEsquema>

export const actividadEsquema = z.enum(['operacion', 'inversion', 'financiamiento'])
export type Actividad = z.infer<typeof actividadEsquema>

export const direccionEsquema = z.enum(['entrada', 'salida'])
export type Direccion = z.infer<typeof direccionEsquema>

/** Gerencial (four-wall: la renta es operación) o NIF B-2 (los pagos de arrendamiento van a financiamiento, NIF D-5). */
export const vistaEsquema = z.enum(['gerencial', 'nif'])
export type Vista = z.infer<typeof vistaEsquema>

/** Las formas de ganar que el método sabe valorizar a tarifa contratada. */
export const modalidadEsquema = z.enum([
  'suscripcion', // cuota recurrente por cliente activo
  'setup', // implementación o alta, por única vez
  'tabulador', // convenio con un pagador: tarifa de convenio sobre precio de lista
  'capita', // miembros × PMPM: se cobra con o sin uso
  'privado', // pago directo: lista × (1 − descuento)
  'proyecto', // contrato por proyecto, con anticipo y entrega
  'venta', // venta de producto (con inventario)
])
export type Modalidad = z.infer<typeof modalidadEsquema>

export const contraparteTipoEsquema = z.enum([
  'cliente', 'aseguradora', 'paciente', 'parte', 'especialista', 'franquiciante', 'proveedor', 'empleado', 'banco', 'sat', 'intercompania', 'inversionista', 'medios',
])
export type ContraparteTipo = z.infer<typeof contraparteTipoEsquema>

/** Un movimiento del libro de efectivo: una entrada o salida de banco, con su origen devengado. */
export const movimientoEsquema = z.strictObject({
  mes: mesEsquema, // fecha valor (estado de cuenta)
  mesServicio: mesEsquema.nullable(), // mes del servicio de origen; null si no tiene origen clínico/comercial
  entidad: z.string().min(1),
  direccion: direccionEsquema,
  actividad: actividadEsquema, // en la vista gerencial
  actividadNif: actividadEsquema, // en la vista NIF B-2
  categoria: z.string().regex(/^[a-z][a-z0-9_]*$/),
  contraparte: z.string().min(1),
  contraparteTipo: contraparteTipoEsquema,
  esIntercompania: z.boolean(),
  esAnticipoNoAplicado: z.boolean(),
  restringido: z.boolean(), // efectivo restringido (p. ej. un fondo de marketing)
  monto: z.number().nonnegative(),
})
export type Movimiento = z.infer<typeof movimientoEsquema>

/** Lo que entra al puente de un mes de una entidad (las variaciones se leen del balance). */
export const insumosMesEsquema = z.strictObject({
  ic: z.number(), // ingreso contratado devengado
  castigos: z.number().nonnegative(), // denegaciones definitivas e incobrables
  dCxc: z.number(), // variación de cuentas por cobrar
  dAnticipos: z.number(), // variación del pasivo por anticipos (cobros antes del servicio)
  costoAtencion: z.number().nonnegative(), // honorarios, laboratorio, insumos (devengado)
  opex: z.number().nonnegative(), // gasto de operación devengado, sin partidas sin efectivo
  dCxp: z.number(),
  dInventario: z.number(),
  dPrepagos: z.number(),
  impuestosPagados: z.number().nonnegative(),
  capexMantenimiento: z.number().nonnegative(),
  servicioDeuda: z.number().nonnegative(),
})
export type InsumosMes = z.infer<typeof insumosMesEsquema>
