/**
 * El motor: simula el caso mes a mes, libro por libro, en los tres relojes. Puro, sin dependencias de plataforma;
 * corre igual en Node y en el navegador. Cada mes de cada libro verifica activo = pasivo + capital.
 */
import type { Caso, Registro } from '../caso.js'
import type { Opciones, Simulacion } from './tipos.js'
import { aliadoSeFue, creaMundo, politicaT, segmentoT, type EstadoLibro, type Mundo } from './mundo.js'
import { entraTramo } from './choques.js'
import { operaLineas, type Factores, type TotLineas } from './lineas.js'
import { cobra, cobraRegistrado, siembraSaldo } from './cobranza.js'
import { pagaPartes } from './partes.js'
import { cargosQuePaga, gastosDelMes } from './intercompania.js'
import { bonoYResultado, ebitdaMes, impuestos, minoritarios, type MesLibro } from './resultados.js'
import { aportaciones, capitalTrabajo, dividendos, revolvente } from './caja.js'
import { Bufer } from './contable.js'
import { asientaCapitalYDeuda, asientaCobros, asientaIntercompania, asientaOperacion, asientaProveedores, entidadDe } from './asientos.js'
import { balance, filaFinanzas } from './fila.js'
import { valorTerminal } from './terminal.js'
import { anioDe, meses, mesDe, miles, ord, r2 } from './util.js'

function factores(M: Mundo, mes: string, real: boolean): Factores {
  const P = politicaT(M, real)
  const anioIdx = anioDe(mes) - anioDe(M.S.inicio)
  return {
    fPrecio: Math.pow(1 + P.inflPrecio, anioIdx) * (real ? 1 : M.esc.precio * M.aj.precio),
    fCosto: Math.pow(1 + P.inflCostos, anioIdx), real,
    ruido: () => (real && M.ruido ? 0.85 + 0.3 * M.rng() : 1),
  }
}

/** Al entrar en vigor los términos negociados, una JV ya detonada se formaliza con el factor acordado. */
function formalizaJV(M: Mundo, mes: string): void {
  for (const v of M.segs.values()) {
    if (!v.convertido) continue
    const nuevo = v.tramoPct * (segmentoT(M, v.id, false)?.jvFactor || 1)
    if (Math.abs(nuevo - v.jvPct) > 1e-9) M.eventos.push({ mes, tipo: 'jv_formaliza', ref: v.id, valor: nuevo, texto: `${v.nombre}: la JV se formaliza con ${(nuevo * 100).toFixed(1)}% para el aliado (terminos negociados)` })
    v.jvPct = nuevo
  }
}

/** Derecho de conversión: un segmento que sostiene el umbral de MRR los meses pactados convierte su rev share en JV. */
function convierteJV(M: Mundo, libro: string, mes: string, T: TotLineas, real: boolean): void {
  const P = politicaT(M, real)
  for (const vv of M.S.segmentos.filter((s) => s.libro === libro)) {
    const v = M.segs.get(vv.id)!
    if (!v.aliado || v.convertido || aliadoSeFue(M, v.id, mes, real)) continue
    const mrr = T.porSeg.get(v.id)?.mrr ?? 0
    v.sobreUmbral = mrr >= P.jvUmbralMrr ? v.sobreUmbral + 1 : 0
    if (v.sobreUmbral < P.jvMesesSostenidos) continue
    v.convertido = true; v.mesConversion = mes
    const tramo = P.jvTramos.find((x) => mrr >= x.mrr)
    v.tramoPct = tramo ? tramo.pct : P.jvTramos[P.jvTramos.length - 1]!.pct
    v.jvPct = v.tramoPct * (segmentoT(M, v.id, real)?.jvFactor || 1)
    M.eventos.push({ mes, tipo: 'conversion_jv', ref: v.id, valor: v.jvPct, texto: `${v.nombre}: el aliado convierte su rev share en ${(v.jvPct * 100).toFixed(1)}% del vehiculo de la vertical (MRR ${miles(Math.round(mrr))} sostenido ${P.jvMesesSostenidos} meses)` })
  }
}

function avanzaFase(M: Mundo, L: EstadoLibro, mes: string, T: TotLineas): void {
  const F = M.S.fases
  while (L.fase < F.length - 1 && T.mrr >= F[L.fase + 1]!.umbralMrr) {
    L.fase++
    M.eventos.push({ mes, tipo: 'fase', ref: F[L.fase]!.id, valor: F[L.fase]!.umbralMrr, texto: `Retribucion de socios pasa a ${F[L.fase]!.id} (${F[L.fase]!.nombre}): MRR del grupo ${miles(Math.round(T.mrr))}` })
  }
}

const VARIABLES = ['costo_directo', 'laboratorio', 'insumos', 'materiales']
/** Un mes registrado (cierre contable): sus hechos sustituyen a la simulación del libro, y los términos se aplican igual. */
function aplicaRegistro(M: Mundo, libro: string, T: TotLineas, r: Registro): void {
  const ic = r.produccionBruta - r.ajustesContractuales
  const escala = T.ingresos > 0 ? ic / T.ingresos : 0
  // las filas de línea del mes también llevan los hechos del cierre: IC escalado y producción y ajustes del registro, en proporción
  for (const f of (M.filasPorMes.get(r.mes) ?? []).filter((x) => x.libro === libro)) {
    const peso = T.ingresos > 0 ? f.ingresos / T.ingresos : 0
    f.ingresos = r2(f.ingresos * escala); f.mrr = r2(f.mrr * escala); f.setup = r2(f.setup * escala)
    const variables = Object.entries(r.costos).filter(([k]) => VARIABLES.includes(k)).reduce((a, [, v]) => a + v, 0)
    f.produccion_bruta = r2(r.produccionBruta * peso); f.ajustes_contractuales = r2(r.ajustesContractuales * peso); f.costo_directo = r2(variables * peso)
    f.adquisicion = r2((r.costos.adquisicion ?? 0) * peso); f.comision_origen = r2(f.comision_origen * escala); f.comision_cro = r2(f.comision_cro * escala); f.revshare = r2(f.revshare * escala); f.honorario_setup = r2(f.honorario_setup * escala)
  }
  for (const [k, v] of T.porCobrar) T.porCobrar.set(k, v * escala)
  if (T.porCobrar.size === 0) T.porCobrar.set('__registro', ic)
  T.porSeg.forEach((pv) => { pv.ingresos *= escala; pv.mrr *= escala; pv.directo = 0 })
  T.mrr *= escala; T.setup *= escala; T.ingresos = ic; T.comOrigen *= escala; T.comCRO *= escala; T.revShare *= escala; T.produccion = r.produccionBruta; T.ajustes = r.ajustesContractuales
  T.costoPorCat = Object.fromEntries(Object.entries(r.costos).filter(([k]) => VARIABLES.includes(k)))
  T.costoDirecto = Object.values(T.costoPorCat).reduce((a, v) => a + v, 0)
  T.adquisicion = r.costos.adquisicion ?? 0
  T.anticiposRecibidos = r.anticiposRecibidos; T.anticiposAplicados = r.anticiposAplicados
  const conAnticipo = M.S.lineas.filter((l) => M.S.segmentos.find((g) => g.id === l.segmento)?.libro === libro).flatMap((l) => l.monetizacion).find((m) => m.anticipoPct > 0)
  T.anticiposPorPagador = new Map(conAnticipo ? [[conAnticipo.pagador, r.anticiposRecibidos]] : [])
}

/**
 * En un mes registrado los contratos que simuló el embudo no existen (los hechos los sustituyen) y se quitan de la cola.
 * Lo recibido abre contratos con el anticipo y el calendario de devengo de su monetización (su parte no anticipada va a
 * CxC); lo aplicado sale del saldo de anticipos que ya había, cuyo calendario se reescala a lo que queda.
 */
function anticipoRegistrado(M: Mundo, libro: string, mes: string, t: number, r: Registro): void {
  const lineas = M.S.lineas.filter((l) => M.S.segmentos.find((g) => g.id === l.segmento)?.libro === libro)
  for (const l of lineas) { const s = M.lineas.get(l.id)!; s.cola = s.cola.filter((c) => c.mesServicio !== mes) }
  const linea = lineas.find((l) => l.monetizacion.some((m) => m.anticipoPct > 0))
  const m = linea?.monetizacion.find((x) => x.anticipoPct > 0)
  if (!linea || !m) return
  const s = M.lineas.get(linea.id)!
  const n = Math.max(1, m.devengo.meses)
  const contrato = r.anticiposRecibidos / m.anticipoPct
  const plan = m.devengo.tipo === 'lineal' ? Array.from({ length: n }, () => contrato / n) : m.devengo.tipo === 'entrega' ? [...Array(m.devengo.meses).fill(0), contrato] : [contrato]
  plan.forEach((ic, k) => { if (ic > 0) s.cola.push({ t: t + 1 + k, ic, anticipoPct: m.anticipoPct, pagador: m.pagador, mesServicio: mes, mon: m.id }) })
  const L = M.libros.get(libro)!
  const restoViejo = L.anticipos + r.anticiposRecibidos - r.anticiposAplicados - r.anticiposRecibidos
  const viejos = s.cola.filter((c) => c.mesServicio !== mes && c.anticipoPct === 1)
  const suma = viejos.reduce((a, c) => a + c.ic, 0)
  for (const c of viejos) c.ic = suma > 0 ? c.ic * Math.max(0, restoViejo) / suma : 0
}

/** El saldo inicial de anticipos se aplica con el calendario de la monetización que los cobra, como servicio ya pagado. */
function siembraAnticipos(M: Mundo, libro: string, monto: number, previo: string): void {
  if (monto <= 0) return
  const linea = M.S.lineas.find((l) => M.S.segmentos.find((g) => g.id === l.segmento)?.libro === libro && l.monetizacion.some((m) => m.anticipoPct > 0))
  const m = linea?.monetizacion.find((x) => x.anticipoPct > 0)
  if (!linea || !m) return
  const n = m.devengo.tipo === 'lineal' ? Math.max(1, m.devengo.meses) : Math.max(1, m.devengo.meses || 1)
  const s = M.lineas.get(linea.id)!
  for (let k = 0; k < n; k++) s.cola.push({ t: k, ic: monto / n, anticipoPct: 1, pagador: m.pagador, mesServicio: previo, mon: m.id })
}

function nuevoMes(M: Mundo, libro: string, mes: string, t: number, real: boolean, T: TotLineas, reg: Registro | null): MesLibro {
  const capex = reg ? reg.capex : M.S.capex.filter((c) => c.mes === mes && c.libro === libro).reduce((a, c) => a + c.monto, 0)
  const capexMant = reg ? reg.capex : M.S.capex.filter((c) => c.mes === mes && c.libro === libro && c.mantenimiento).reduce((a, c) => a + c.monto, 0)
  return {
    mes, t, real, registrado: !!reg, libro, T, castigos: 0, cobrosAplicados: 0, cxc: 0, cxcPrev: 0,
    partes: { retribSocios: 0, costoSocios: 0, nominaEquipo: 0, nominaAdquisicion: 0, costoTransv: 0, honorariosAtencion: 0, retenciones: 0, sueldos: 0, fte: {} },
    gastosGenerales: 0, gastoFijo: 0, comisiones: 0, cargos: [], recibidos: [], ingresosInter: 0, cargosInter: 0, gastoFondo: 0, devengoDiferido: 0,
    ebitdaPreBono: 0, bono: 0, ebitda: 0, da: 0, intereses: reg ? reg.intereses : 0, uai: 0, isr: 0, ptu: 0, utilidadNeta: 0, minoritarioAnual: 0,
    capex, capexMant, amortizacionReg: reg ? reg.amortizacion : null, isrPagadoReg: reg ? reg.isrPagado : 0,
    dCxpReg: reg ? reg.dCxp : null, dInvReg: reg ? reg.dInventario : null, redondeo: 0, ivaEnterado: 0,
  }
}

/** Ingresos de un libro que vienen de otro: regalías, fees y fondo en el mes; la cuota inicial se difiere. */
function recibeIntercompania(M: Mundo, L: EstadoLibro, x: MesLibro): void {
  x.recibidos = M.recibos.get(x.libro) ?? []
  x.ivaEnterado = L.ivaPorPagar; L.ivaPorPagar = x.recibidos.reduce((a, c) => a + c.iva, 0)
  for (const c of x.recibidos) {
    if (c.concepto === 'cuota_inicial') { L.diferidos.push({ t: x.t, monto: c.monto, meses: c.devengoMeses ?? 1 }); L.ingresoDiferido += c.monto }
    else x.ingresosInter += c.monto
  }
  x.devengoDiferido = L.diferidos.filter((d) => x.t > d.t && x.t <= d.t + d.meses).reduce((a, d) => a + d.monto / d.meses, 0)
  L.ingresoDiferido -= x.devengoDiferido
  x.gastoFondo = L.fondoRecaudadoPrev
  L.fondoRecaudadoPrev = x.recibidos.filter((c) => c.restringido).reduce((a, c) => a + c.monto, 0)
}

function pasoLibro(M: Mundo, libro: string, mes: string, t: number, real: boolean): void {
  const L = M.libros.get(libro)!
  const f = factores(M, mes, real)
  const reg = M.S.registros.find((r) => r.mes === mes && r.libro === libro) ?? null
  const T = operaLineas(M, libro, mes, t, f)
  if (reg) aplicaRegistro(M, libro, T, reg)
  convierteJV(M, libro, mes, T, real)
  avanzaFase(M, L, mes, T)
  if (reg) anticipoRegistrado(M, libro, mes, t, reg)
  const cob = reg ? cobraRegistrado(M, L, mes, t, T.ingresos, reg.castigos, reg.dCxc, T.porCobrar, T.anticiposAplicados) : cobra(M, L, mes, t, T.porCobrar, T.anticiposAplicados)
  const x = nuevoMes(M, libro, mes, t, real, T, reg)
  x.castigos = cob.castigos; x.cobrosAplicados = cob.cobrosAplicados; x.cxc = cob.cxc; x.cxcPrev = cob.cxcPrev
  x.partes = pagaPartes(M, libro, mes, L, T, cob.cobrosAplicados, f)
  const g = gastosDelMes(M.S, libro, mes, f)
  x.gastosGenerales = g.total
  x.cargos = cargosQuePaga(M, libro, mes, T, cob.cobrosAplicados, real)
  for (const c of x.cargos.filter((y) => !y.mismoLibro)) {
    if (c.concepto === 'cuota_inicial') { L.intangible += c.monto + c.iva; L.amortHist.push({ t, monto: c.monto + c.iva, meses: c.devengoMeses ?? 1 }) } else x.cargosInter += c.monto + c.iva
    M.recibos.set(c.a, [...(M.recibos.get(c.a) ?? []), c])
  }
  recibeIntercompania(M, L, x)
  cierraMes(M, L, x, cob, g.partidas)
}

function cierraMes(M: Mundo, L: EstadoLibro, x: MesLibro, cob: ReturnType<typeof cobra>, partidas: ReturnType<typeof gastosDelMes>['partidas']): void {
  ebitdaMes(M, L, x); bonoYResultado(M, L, x); impuestos(M, L, x)
  const k = capitalTrabajo(M, L, x)
  L.resultados += x.utilidadNeta
  minoritarios(M, L, x)
  aportaciones(M, L, x, k)
  dividendos(M, L, x, k)
  L.resultados -= k.dividendo + k.divMinor; L.minoritario -= k.divMinor
  const b = new Bufer(x.mes, M.conMovimientos)
  const anticipos = x.T.anticiposRecibidos
  asientaCobros(M, x, cob, b, anticipos)
  asientaProveedores(M, L, x, k, b)
  asientaOperacion(M, x, k, b, partidas)
  asientaIntercompania(M, x, b)
  asientaCapitalYDeuda(M, x, k, b)
  L.cajaCent += b.neto(false); L.caja = L.cajaCent / 100
  L.cajaRestringidaCent += b.neto(true); L.cajaRestringida = L.cajaRestringidaCent / 100
  const d = revolvente(M, L, x, b, entidadDe(M.S, x.libro))
  L.cxpPrev = k.cxp; L.inventario = k.inventario
  L.anticipos += x.T.anticiposRecibidos - x.T.anticiposAplicados
  L.retencionesPorEnterar = x.partes.retenciones
  // la caja va en centavos y lo devengado no: el residuo del redondeo (≤ 1 peso) va a resultados; más que eso es un error y queda a la vista
  const bal = balance(L, x.cxc, k.cxp)
  const residuo = bal.activos - bal.pasivos - bal.capital
  if (Math.abs(residuo) <= 1) { L.resultados += residuo; x.redondeo = residuo }
  M.finanzas.push(filaFinanzas(M, L, x, k, cob, d, b))
  M.movimientos.push(...b.movs)
  if (Number(x.mes.slice(5, 7)) === 12) {
    // las filas se escriben solo aquí y mes a mes, así que las del año son las últimas: se suman en su orden, sin recorrer las demás
    const anio = anioDe(x.mes)
    let i = M.finanzas.length, un = 0
    while (i > 0 && anioDe(M.finanzas[i - 1]!.mes) === anio) i--
    for (; i < M.finanzas.length; i++) if (M.finanzas[i]!.libro === x.libro) un += M.finanzas[i]!.utilidad_neta
    L.ultimoAnual = { anio, utilidadNeta: un, minoritario: x.minoritarioAnual }
    L.resultadosCierre = L.resultados - L.minoritario
  }
}

/** Corre un caso. Las palancas (`ajustes`) solo cambian la proyección: los meses reales no se mueven. */
export function simula(caso: Caso, o: Opciones = {}): Simulacion {
  const M = creaMundo(caso, o)
  const previo = mesDe(ord(M.S.inicio) - 1)
  for (const l of M.S.libros) siembraLibro(M, M.libros.get(l.id)!, l, previo)
  meses(M.S.inicio, M.S.fin).forEach((mes, t) => {
    const real = ord(mes) <= M.corte
    if (!real) entraTramo(M, mes)
    if (ord(mes) === M.corte + 1) formalizaJV(M, mes)
    M.recibos = new Map()
    for (const id of M.orden) pasoLibro(M, id, mes, t, real)
  })
  return {
    caso: M.S, escenario: M.escenario, capTable: M.cap, dilucion: M.dilucion, pctSocioFinal: { ...M.pctSocio },
    lineas: M.filasLinea, finanzas: M.finanzas, pagos: M.pagos, eventos: M.eventos, movimientos: M.movimientos,
    terminal: valorTerminal(M), aportacionesSocios: M.aportSocios,
    segmentos: Object.fromEntries([...M.segs.values()].map((v) => [v.id, { convertido: v.convertido, jvPct: v.jvPct, mesConversion: v.mesConversion }])),
  }
}

/** Saldos iniciales de un libro: CxC por pagador, activo fijo por depreciar, ingreso diferido y utilidades acumuladas (cuadre). */
function siembraLibro(M: Mundo, L: EstadoLibro, l: Caso['libros'][number], previo: string): void {
  const s = l.saldosIniciales
  siembraSaldo(L, M.S, l.id, 0, previo)
  if (s.activoFijo > 0) L.capexHist.push({ t: -1, monto: s.activoFijo })
  if (s.intangible > 0) L.amortHist.push({ t: -1, monto: s.intangible, meses: M.S.politica.calendario.vidaActivoMeses })
  if (s.ingresoDiferido > 0) L.diferidos.push({ t: -1, monto: s.ingresoDiferido, meses: M.S.politica.calendario.vidaActivoMeses })
  siembraAnticipos(M, l.id, s.anticipos, previo)
  const activos = s.caja + s.fondoRestringido + s.cxc + s.inventario + s.activoFijo + s.intangible
  const pasivos = s.cxp + s.deuda + s.anticipos + s.ingresoDiferido
  L.resultados = activos - pasivos - s.capitalSocial
}
