/**
 * Asienta en el libro de efectivo todo lo que el mes de un libro movió en banco, cada partida con su actividad
 * (gerencial y NIF), su contraparte y, si viene de un servicio, su mes de servicio.
 */
import type { ContraparteTipo } from '../metodo/contrato.js'
import type { Caso } from '../caso.js'
import type { EstadoLibro, Mundo } from './mundo.js'
import type { MesLibro } from './resultados.js'
import type { CajaMes } from './caja.js'
import type { Cobranza } from './cobranza.js'
import type { Bufer } from './contable.js'

const TIPO_COBRO: Record<string, { categoria: string; tipo: ContraparteTipo }> = {
  cliente: { categoria: 'cobro_cliente', tipo: 'cliente' }, empresa: { categoria: 'cobro_cliente', tipo: 'cliente' },
  constructora: { categoria: 'cobro_cliente', tipo: 'cliente' }, distribuidor: { categoria: 'cobro_cliente', tipo: 'cliente' },
  aseguradora: { categoria: 'cobro_aseguradora', tipo: 'aseguradora' }, paciente: { categoria: 'cobro_paciente', tipo: 'paciente' },
}

/** Los pagadores que pagan por cápita en alguna línea: se calcula una vez por corrida, no una vez por cobro. */
const CAPITA = new WeakMap<Caso, Set<string>>()
function pagaPorCapita(c: Caso): Set<string> {
  let s = CAPITA.get(c)
  if (!s) { s = new Set(c.lineas.flatMap((l) => l.monetizacion.filter((m) => m.modalidad === 'capita').map((m) => m.pagador))); CAPITA.set(c, s) }
  return s
}

export const entidadDe = (c: Caso, libro: string): string => c.libros.find((l) => l.id === libro)!.entidad

export function asientaCobros(M: Mundo, x: MesLibro, cob: Cobranza, b: Bufer, anticipos: number): void {
  const ent = entidadDe(M.S, x.libro)
  for (const k of cob.cobros) {
    const pg = M.S.pagadores.find((p) => p.id === k.pagador)!
    const capita = pagaPorCapita(M.S).has(pg.id)
    const t = TIPO_COBRO[pg.tipo] ?? { categoria: 'cobro_cliente', tipo: 'cliente' as const }
    b.entra({ categoria: capita ? 'cobro_capita' : t.categoria, actividad: 'operacion', contraparte: pg.id, contraparteTipo: t.tipo, entidad: ent, mesServicio: k.mesServicio }, k.monto)
  }
  for (const [pagador, monto] of x.T.anticiposPorPagador) {
    const pg = M.S.pagadores.find((p) => p.id === pagador)
    const t = (pg && TIPO_COBRO[pg.tipo]) ?? { categoria: 'cobro_cliente', tipo: 'cliente' as const }
    b.entra({ categoria: t.tipo === 'paciente' ? 'anticipo_paciente' : 'anticipo_cliente', actividad: 'operacion', contraparte: pagador, contraparteTipo: t.tipo, entidad: ent, esAnticipoNoAplicado: true }, monto)
  }
  void anticipos
}

/** Lo que se compra a crédito: costo variable por categoría (más la variación de inventario), adquisición y comisiones. */
export function asientaProveedores(M: Mundo, L: EstadoLibro, x: MesLibro, k: CajaMes, b: Bufer): void {
  const ent = entidadDe(M.S, x.libro)
  const inventariable = Object.keys(x.T.costoPorCat).find((c) => c === 'insumos' || c === 'materiales') ?? 'costo_directo'
  // lo comprado por categoría: lo devengado, más la reposición de inventario en la categoría que se inventaría
  const dev: Record<string, number> = { ...x.T.costoPorCat, adquisicion: x.T.adquisicion, comisiones: x.comisiones }
  dev[inventariable] = (dev[inventariable] ?? 0) + k.dInv
  // las categorías de lo devengado y, detrás, las que traían CxP del mes anterior: el mismo orden que un Set de las dos
  const cats = Object.keys(dev)
  let base = 0
  for (const c of cats) base += dev[c]!
  for (const c of Object.keys(L.cxpPrevPorCat)) if (!Object.hasOwn(dev, c)) cats.push(c)
  const nuevo: Record<string, number> = {}
  for (const c of cats) nuevo[c] = base > 0 ? k.cxp * (dev[c] ?? 0) / base : 0
  if (x.registrado) {
    // un cierre registrado solo da la ΔCxP total: el pago se reparte en proporción a lo devengado
    const total = base - (k.cxp - L.cxpPrev)
    for (const [c, v] of Object.entries(dev)) b.sale({ categoria: c === 'comisiones' ? 'comisiones_partes' : c, actividad: 'operacion', contraparte: c === 'comisiones' ? 'partes' : 'proveedores', contraparteTipo: c === 'comisiones' ? 'parte' : 'proveedor', entidad: ent }, base > 0 ? total * v / base : 0)
    L.cxpPrevPorCat = Object.fromEntries(Object.entries(dev).filter(([, v]) => v > 0).map(([c, v]) => [c, k.cxp * v / base]))
    return
  }
  for (const c of cats) {
    const pagado = (dev[c] ?? 0) - ((nuevo[c] ?? 0) - (L.cxpPrevPorCat[c] ?? 0))
    const tipo: ContraparteTipo = c === 'comisiones' ? 'parte' : 'proveedor'
    b.sale({ categoria: c === 'comisiones' ? 'comisiones_partes' : c, actividad: 'operacion', contraparte: c === 'comisiones' ? 'partes' : 'proveedores', contraparteTipo: tipo, entidad: ent }, pagado)
  }
  const sigue: Record<string, number> = {}
  for (const c of Object.keys(nuevo)) if (Math.abs(nuevo[c]!) > 1e-9) sigue[c] = nuevo[c]!
  L.cxpPrevPorCat = sigue
}

/** Nómina, transversales, honorarios, gastos fijos, bono, impuestos y retenciones. */
export function asientaOperacion(M: Mundo, x: MesLibro, k: CajaMes, b: Bufer, partidas: { id: string; categoria: string; entidad: string; monto: number }[]): void {
  const ent = entidadDe(M.S, x.libro)
  const p = x.partes
  const o = (categoria: string, contraparte: string, tipo: ContraparteTipo, monto: number, entidad = ent) => b.sale({ categoria, actividad: 'operacion', contraparte, contraparteTipo: tipo, entidad }, monto)
  o('nomina_socios', 'socios', 'parte', p.costoSocios)
  o('nomina_equipo', 'equipo', 'empleado', p.nominaEquipo)
  o('fee_transversales', 'transversales', 'parte', p.costoTransv)
  o('sueldo_operador', 'operadores', 'parte', p.sueldos)
  const retencion = p.retenciones
  o('honorarios', 'especialistas', 'especialista', p.honorariosAtencion - retencion)
  for (const g of partidas) b.sale({ categoria: g.categoria === 'general' ? 'gastos_generales' : g.categoria, actividad: 'operacion', actividadNif: g.categoria === 'renta' ? 'financiamiento' : 'operacion', contraparte: 'proveedores', contraparteTipo: 'proveedor', entidad: g.entidad }, g.monto)
  o('bono_socios', 'socios', 'parte', k.bonoPagado)
  o('isr', 'sat', 'sat', k.isrPagado)
  o('ptu', 'equipo', 'empleado', k.ptuPagada)
  o('retencion_isr', 'sat', 'sat', k.retencionEnterada)
}

/** Intercompañía: cargos que paga el libro y cargos que recibe de otros libros; el fondo va a caja restringida. */
export function asientaIntercompania(M: Mundo, x: MesLibro, b: Bufer): void {
  for (const c of x.cargos) {
    const inversion = c.concepto === 'cuota_inicial'
    const tipo = M.S.entidades.find((e) => e.id === c.aEntidad)?.tipo === 'franquiciante' ? 'franquiciante' : 'intercompania'
    b.sale({ categoria: c.concepto, actividad: inversion ? 'inversion' : 'operacion', contraparte: c.aEntidad, contraparteTipo: tipo, entidad: c.deEntidad, esIntercompania: true }, c.monto)
    b.sale({ categoria: 'iva_intercompania', actividad: inversion ? 'inversion' : 'operacion', contraparte: c.aEntidad, contraparteTipo: tipo, entidad: c.deEntidad, esIntercompania: true }, c.iva)
    if (c.mismoLibro) b.entra({ categoria: c.concepto, actividad: 'operacion', contraparte: c.deEntidad, contraparteTipo: 'intercompania', entidad: c.aEntidad, esIntercompania: true, restringido: c.restringido }, c.monto)
  }
  for (const c of x.recibidos) {
    b.entra({ categoria: c.concepto, actividad: 'operacion', contraparte: c.deEntidad, contraparteTipo: 'intercompania', entidad: entidadDe(M.S, x.libro), esIntercompania: true, restringido: c.restringido }, c.monto)
    // para quien cobra, el IVA trasladado es flujo de paso operativo (lo entera al SAT el mes siguiente), aunque quien paga lo invierta
    b.entra({ categoria: 'iva_intercompania', actividad: 'operacion', contraparte: c.deEntidad, contraparteTipo: 'intercompania', entidad: entidadDe(M.S, x.libro), esIntercompania: true }, c.iva)
  }
  b.sale({ categoria: 'iva_enterado', actividad: 'operacion', contraparte: 'sat', contraparteTipo: 'sat', entidad: entidadDe(M.S, x.libro) }, x.ivaEnterado)
  b.sale({ categoria: 'gasto_fondo_medios', actividad: 'operacion', contraparte: 'medios', contraparteTipo: 'medios', entidad: entidadDe(M.S, x.libro), restringido: true }, x.gastoFondo)
}

export function asientaCapitalYDeuda(M: Mundo, x: MesLibro, k: CajaMes, b: Bufer): void {
  const ent = entidadDe(M.S, x.libro)
  const principal = M.S.libros.find((l) => l.id === x.libro)!.principal
  b.sale({ categoria: x.capexMant > 0 ? 'capex_mantenimiento' : 'capex', actividad: 'inversion', contraparte: 'proveedores', contraparteTipo: 'proveedor', entidad: ent }, x.capex)
  b.sale({ categoria: 'intereses', actividad: 'financiamiento', contraparte: 'banco', contraparteTipo: 'banco', entidad: ent }, x.intereses)
  b.sale({ categoria: principal ? 'dividendos' : 'distribuciones', actividad: 'financiamiento', contraparte: 'accionistas', contraparteTipo: 'parte', entidad: ent }, k.dividendo)
  b.sale({ categoria: 'dividendos_minoritarios', actividad: 'financiamiento', contraparte: 'aliados', contraparteTipo: 'parte', entidad: ent }, k.divMinor)
  b.entra({ categoria: 'aportacion_socios', actividad: 'financiamiento', contraparte: 'socios', contraparteTipo: 'parte', entidad: ent }, k.aportaciones - (principal && M.ronda && M.ronda.mes === x.mes ? M.ronda.monto : 0))
  if (principal && M.ronda && M.ronda.mes === x.mes) b.entra({ categoria: 'ronda', actividad: 'financiamiento', contraparte: 'INV', contraparteTipo: 'inversionista', entidad: ent }, M.ronda.monto)
}
