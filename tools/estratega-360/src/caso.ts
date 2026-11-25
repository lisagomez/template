/**
 * Un caso es CONFIGURACIÓN, no código: el negocio entero (estructura, partes, líneas de ingreso, pagadores, costos,
 * política) se declara aquí y el motor lo simula. Ningún caso concreto vive en `src/`: los del laboratorio están en
 * `laboratorio/casos/*.json`. Toda cifra de un caso es un supuesto declarado y editable.
 */
import { z } from 'zod'
import { mesEsquema, modalidadEsquema } from './metodo/contrato.js'
import { giroEsquema, rangoCasoEsquema, tipoPalancaEsquema } from './rangos.js'
import { alternativaEsquema, escenarioEsquema, MAX_ESCENARIOS } from './choques.js'

const id = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,39}$/)
const pct = z.number().min(0).max(1)
const monto = z.number().nonnegative()
const texto = z.string().min(1).max(400)

const curva = z.array(z.number().min(0).max(1)).min(1).max(24)
  .refine((c) => Math.abs(c.reduce((a, b) => a + b, 0) - 1) < 1e-9, 'la curva de cobranza suma 1')

export const pagadorEsquema = z.strictObject({
  id, nombre: texto,
  tipo: z.enum(['cliente', 'aseguradora', 'paciente', 'empresa', 'constructora', 'distribuidor']),
  /** fracción del IC cobrada k meses después del servicio (k = 0 es el mismo mes) */
  curva,
  /** denegaciones definitivas e incobrables, sobre el IC */
  castigoPct: pct.default(0),
})

export const devengoEsquema = z.strictObject({
  tipo: z.enum(['inmediato', 'lineal', 'entrega']),
  meses: z.number().int().min(0).max(240).default(0),
})

export const monetizacionEsquema = z.strictObject({
  id, nombre: texto, modalidad: modalidadEsquema,
  recurrencia: z.enum(['mensual', 'unica']),
  /** precio de lista por cliente (mensual) o por contrato (única), en el año de inicio, sin IVA */
  precio: monto,
  /** tabulador: lo que el convenio descuenta del precio de lista (contra-ingreso, NIF D-1) */
  ajustePct: pct.default(0),
  /** privado: descuento sobre lista */
  descuentoPct: pct.default(0),
  pagador: id,
  /** costo variable sobre el IC de esta monetización (se devenga con el servicio) */
  costoVarPct: pct.default(0),
  costoCategoria: z.enum(['costo_directo', 'laboratorio', 'insumos', 'materiales']).default('costo_directo'),
  /** días de inventario del costo variable (compras = consumo + ΔInventario) */
  inventarioDias: z.number().min(0).max(365).default(0),
  /** más costos variables sobre el IC (p. ej. laboratorio e insumos con inventario) */
  costosExtra: z.array(z.strictObject({
    categoria: z.enum(['costo_directo', 'laboratorio', 'insumos', 'materiales']), pct, inventarioDias: z.number().min(0).max(365).default(0),
  })).default([]),
  /** fracción del contrato que se cobra al firmar, antes del servicio (pasivo por anticipos) */
  anticipoPct: pct.default(0),
  devengo: devengoEsquema.default({ tipo: 'inmediato', meses: 0 }),
  /** cuenta para el equipo de implementación */
  implementacion: z.boolean().default(false),
})
export type Monetizacion = z.infer<typeof monetizacionEsquema>

export const lineaEsquema = z.strictObject({
  id, segmento: id, nombre: texto, lanz: mesEsquema,
  activos0: monto, leads0: monto,
  /** crecimiento mensual de prospectos, conversión, mercado alcanzable y bajas mensuales */
  crec: z.number().min(-0.5).max(1), conv: pct, mercado: z.number().positive(), churn: pct,
  /** costo de adquisición por cliente nuevo (la A de NOVA) */
  cac: monto,
  /** parte de los nuevos que origina el aliado del segmento */
  shareAliado: pct.default(0),
  monetizacion: z.array(monetizacionEsquema).min(1),
})
export type Linea = z.infer<typeof lineaEsquema>

export const segmentoEsquema = z.strictObject({
  id, nombre: texto, libro: id, entidad: id,
  aliado: id.nullable().default(null),
  revShare: pct.default(0),
  jvFactor: z.number().min(0).max(5).default(1),
})

export const entidadEsquema = z.strictObject({
  id, nombre: texto,
  tipo: z.enum(['holding', 'opco', 'vertical', 'franquiciante', 'unidad', 'taller']),
  padre: id.optional(), pct: pct.optional(),
  rol: texto, responsabilidad: texto,
  figura: z.enum(['sapi', 'sa', 'sas', 'sc', 'pf', 'unidad_de_negocio']),
  iva: z.enum(['traslada', 'exento', 'mixto']),
})

const saldosEsquema = z.strictObject({
  caja: monto.default(0), cxc: monto.default(0), cxp: monto.default(0), deuda: monto.default(0),
  anticipos: monto.default(0), inventario: monto.default(0), activoFijo: monto.default(0),
  intangible: monto.default(0), ingresoDiferido: monto.default(0), fondoRestringido: monto.default(0),
  capitalSocial: monto.default(0),
  /** CxC inicial por pagador; si falta, todo el saldo es del primer pagador del libro */
  cxcPagadores: z.record(z.string(), monto).default({}),
})
export type Saldos = z.infer<typeof saldosEsquema>

export const libroEsquema = z.strictObject({
  id, nombre: texto, entidad: id,
  /** el libro principal es el que tiene la cap table de socios internos (la holding) */
  principal: z.boolean(),
  /** dueños fijos (p. ej. un franquiciatario dueño de su unidad); vacío = cap table de los socios */
  accionistas: z.array(z.strictObject({ parte: id, pct })).default([]),
  reservaLegal: z.boolean().default(true),
  saldosIniciales: saldosEsquema.prefault({}),
  /** mes de apertura: antes no opera ni dispone de la línea revolvente */
  desde: mesEsquema.optional(),
  /** caja mínima operativa propia (si no, la de la política) */
  cajaMinOperativa: monto.optional(),
  /** cómo se valúa al final del horizonte */
  salida: z.strictObject({ base: z.enum(['arr', 'ebitda12']), multiplo: z.number().positive() }),
})

export type Libro = z.infer<typeof libroEsquema>

const fijoPorFase = z.array(monto).min(1).max(6)

export const parteEsquema = z.strictObject({
  id, nombre: texto,
  tipo: z.enum(['socio_interno', 'aliado_vertical', 'aliado_transversal', 'especialista', 'franquiciatario']),
  rol: texto, libro: id.optional(), segmento: id.optional(),
  /** horas al mes (un colectivo de especialistas puede sumar varias personas) */
  horasMes: z.number().min(0).max(2000), tarifa: monto,
  efectivo: monto.default(0), ip: monto.default(0), red: monto.default(0),
  /** quien arriesga capital se compara contra el grupo que arriesga; quien no, contra el mercado de su tiempo (1.0) */
  arriesgaCapital: z.boolean(),
  retrib: fijoPorFase.optional(), pesoBono: pct.default(0), comisionCRO: z.boolean().default(false),
  fee: monto.default(0), pct: pct.default(0), topeMensual: monto.default(0), phantom: pct.default(0),
  /** aliado transversal: el servicio que presta; con él, su fee toma el rango de mercado de ese servicio (TAR-11) */
  servicio: z.enum(['contable', 'marketing', 'ti']).optional(),
  /** despacho contable: cuántas empresas lleva, porque su rango de mercado va por empresa */
  empresas: z.number().int().min(1).max(200).optional(),
  /** primer mes en que participa; si falta, el de apertura de su libro (`entradaDe`) */
  desde: mesEsquema.optional(),
  /** primer mes en que ya no participa (un eslabón que se va); su tiempo aportado termina el mes anterior */
  hasta: mesEsquema.optional(),
  /** lo que ganaría en otra parte por el mismo aporte, con su fuente (spec 017, RF-60): de aquí sale su piso */
  alternativa: alternativaEsquema.optional(),
  /** si negocia y firma; por defecto solo los socios internos están en la mesa */
  enLaMesa: z.boolean().optional(),
  /** honorario sobre una base de su segmento (o de su libro): setup devengado o cobros aplicados */
  honorarioPct: pct.default(0),
  honorarioBase: z.enum(['setup', 'cobros_aplicados']).default('setup'),
  honorarioCategoria: z.enum(['comision', 'costo_atencion']).default('comision'),
  /** retención de ISR que el libro entera al SAT el mes siguiente (honorarios de persona física) */
  retencionIsrPct: pct.default(0),
  /** sueldo fijo de operador (p. ej. el franquiciatario que dirige su unidad) */
  sueldo: monto.default(0),
})
export type Parte = z.infer<typeof parteEsquema>

export const gastoEsquema = z.strictObject({
  id, concepto: texto, libro: id, entidad: id.optional(), monto,
  /** sin mes = mensual; con mes = una vez al año en ese mes (1-12) */
  mes: z.number().int().min(1).max(12).optional(),
  categoria: z.enum(['general', 'renta', 'nomina', 'marketing', 'otros', 'gasto_fondo_medios']),
  desde: mesEsquema.optional(),
})

export const rolEquipoEsquema = z.strictObject({
  id, libro: id, entidad: id.optional(), costo: monto,
  metrica: z.enum(['activos', 'nuevos', 'implementaciones', 'fijo']),
  cada: z.number().positive().optional(), base: z.number().int().min(0).default(0),
  redondeo: z.enum(['techo', 'piso']).default('techo'), minimo: z.number().int().min(0).default(0),
  /** la métrica por debajo o igual a este umbral no pide gente (p. ej. 0.5 implementaciones) */
  umbral: z.number().min(0).default(0),
  porFase: z.array(z.number().int().min(0)).optional(),
  adquisicion: z.boolean().default(false),
})

export const intercompaniaEsquema = z.strictObject({
  id, concepto: z.enum(['regalia', 'fondo_marketing', 'fee_tecnologico', 'licencia_ip', 'cuota_inicial']),
  /** quien paga: un libro (unidad) o un segmento (vertical dentro del libro) */
  de: id, a: id,
  base: z.enum(['cobros_aplicados', 'ingresos', 'fijo', 'unica']),
  pct: pct.default(0), monto: monto.default(0),
  /** el dinero que recibe queda restringido (fondo): solo cuenta su gasto externo */
  restringido: z.boolean().default(false),
  /** cuota inicial: mes de firma y meses del contrato (se difiere en devengo) */
  mes: mesEsquema.optional(), devengoMeses: z.number().int().min(1).max(240).optional(),
  desde: mesEsquema.optional(),
})

export const registroEsquema = z.strictObject({
  mes: mesEsquema, libro: id,
  produccionBruta: monto, ajustesContractuales: monto, castigos: monto,
  dCxc: z.number(), anticiposRecibidos: monto, anticiposAplicados: monto,
  costos: z.record(z.string(), monto), dCxp: z.number(), dInventario: z.number(),
  isrPagado: monto, capex: monto, intereses: monto, amortizacion: monto,
  nota: texto,
})
export type Registro = z.infer<typeof registroEsquema>

export const ajustesEsquema = z.strictObject({
  multiplicadores: z.record(z.string(), z.number()).optional(),
  segmentos: z.record(z.string(), z.record(z.string(), z.number())).optional(),
  partes: z.record(z.string(), z.record(z.string(), z.union([z.number(), z.boolean()]))).optional(),
  politica: z.record(z.string(), z.number()).optional(),
  /** términos de un flujo intercompañía (p. ej. el % de una regalía o el monto de un fee) */
  intercompania: z.record(z.string(), z.record(z.string(), z.number())).optional(),
})
export type Ajustes = z.infer<typeof ajustesEsquema>

export const politicaEsquema = z.strictObject({
  isr: pct, ptu: pct, isrDividendo: pct, reservaPct: pct, reservaTopePct: pct, payout: pct, cajaMinMeses: z.number().min(0),
  dpo: z.number().min(0).max(30), inflPrecio: z.number(), inflCostos: z.number(), tasaDeuda: pct, wacc: pct,
  cargaSocios: z.number().min(1), cargaEquipo: z.number().min(1),
  comisionOrigenAliado: pct, comisionCRO: pct, ventanaComisionMeses: z.number().int().min(1).max(36),
  bonoPctEbitda: pct, bonoUmbralMargen: z.number(),
  jvUmbralMrr: monto, jvMesesSostenidos: z.number().int().min(1),
  jvTramos: z.array(z.strictObject({ mrr: monto, pct })).min(1),
  ventanaRiesgoMeses: z.number().int().min(1), pool: pct,
  multiplicadores: z.strictObject({ efectivo: z.number(), ip: z.number(), tiempo: z.number(), red: z.number() }),
  banda: z.strictObject({ min: z.number(), max: z.number() }),
  calendario: z.strictObject({ pagoIsr: z.number().int(), pagoPtu: z.number().int(), pagoBono: z.number().int(), asamblea: z.number().int(), vidaActivoMeses: z.number().int().min(1) }),
  cajaMinOperativa: monto,
  /** 1 = el IVA de la intercompañía entra al flujo: lo que una entidad exenta paga a una que traslada lleva 16 % no acreditable (costo); 0 = fuera, como el ejemplo de la fuente */
  ivaEnFlujo: z.number().int().min(0).max(1).default(0),
})
export type Politica = z.infer<typeof politicaEsquema>

const novaEsquema = z.strictObject({
  ofertas: z.array(z.strictObject({ id, nombre: texto, tipo: z.string(), modulos: z.string(), reuso: pct })),
  vehiculos: z.array(z.strictObject({ id, nombre: texto, comisionCanal: pct })),
  canales: z.array(z.strictObject({ id, nombre: texto })),
  lineaOferta: z.array(z.tuple([id, id, pct, id])),
  lineaCanal: z.record(z.string(), z.record(z.string(), pct)),
})

export const casoEsquema = z.strictObject({
  caso: z.literal(1),
  id, nombre: texto, ficticio: z.literal(true), moneda: z.literal('MXN'),
  descripcion: texto, semilla: z.number().int(),
  /** el giro del catálogo de rangos de las palancas (`laboratorio/rangos.json`) */
  giro: giroEsquema.optional(),
  /** lo que este caso estrecha de los rangos del catálogo, con su motivo; nunca los ensancha */
  rangos: z.partialRecord(tipoPalancaEsquema, rangoCasoEsquema).optional(),
  inicio: mesEsquema, corte: mesEsquema, fin: mesEsquema,
  politica: politicaEsquema,
  escenarios: z.record(z.string(), escenarioEsquema)
    .refine((e) => Object.keys(e).length <= MAX_ESCENARIOS, `a lo más ${MAX_ESCENARIOS} escenarios`),
  fases: z.array(z.strictObject({ id, nombre: texto, umbralMrr: monto })).min(1),
  entidades: z.array(entidadEsquema).min(1),
  libros: z.array(libroEsquema).min(1),
  segmentos: z.array(segmentoEsquema).min(1),
  pagadores: z.array(pagadorEsquema).min(1),
  lineas: z.array(lineaEsquema).min(1),
  partes: z.array(parteEsquema).min(1),
  planVida: z.array(z.strictObject({
    id, objetivoHoy: monto, objetivo3a: monto, patrimonio10a: monto, salidaAnios: z.number(),
    riesgo: z.enum(['bajo', 'medio', 'alto']), prioridad: z.string(), dedicacion: z.enum(['completa', 'parcial']), nota: texto,
  })),
  areas: z.array(z.strictObject({ id, nombre: texto, base: monto, por100Clientes: monto, por10Nuevos: monto })),
  asignaciones: z.array(z.tuple([id, id, monto, z.enum(['R', 'A', 'C', 'I'])])),
  gastos: z.array(gastoEsquema),
  equipo: z.array(rolEquipoEsquema),
  capex: z.array(z.strictObject({ mes: mesEsquema, libro: id, monto, concepto: texto, mantenimiento: z.boolean() })),
  aportaciones: z.array(z.strictObject({ mes: mesEsquema, libro: id, parte: id, monto })),
  ronda: z.strictObject({ mes: mesEsquema, monto, pct, nombre: texto }).nullable(),
  intercompania: z.array(intercompaniaEsquema),
  registros: z.array(registroEsquema),
  nova: novaEsquema,
  propuestaReferencia: z.strictObject({
    origen: texto, ajustes: ajustesEsquema,
    razones: z.array(z.strictObject({ palanca: texto, quien: z.array(id), porque: texto })),
  }).nullable(),
})
export type Caso = z.infer<typeof casoEsquema>
export type CasoEntrada = z.input<typeof casoEsquema>

/** Valida un caso y sus referencias cruzadas. Un caso mal referido no corre: dice qué falta. */
export function validaCaso(x: unknown): { ok: true; caso: Caso } | { ok: false; problemas: string[] } {
  const r = casoEsquema.safeParse(x)
  if (!r.success) return { ok: false, problemas: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) }
  const c = r.data
  const problemas: string[] = []
  const ids = (xs: readonly { id: string }[]) => new Set(xs.map((x) => x.id))
  const libros = ids(c.libros), segs = ids(c.segmentos), pags = ids(c.pagadores), partes = ids(c.partes), ents = ids(c.entidades)
  const exige = (conjunto: Set<string>, v: string | null | undefined, donde: string) => { if (v && !conjunto.has(v)) problemas.push(`${donde}: «${v}» no existe`) }
  c.libros.forEach((l) => { exige(ents, l.entidad, `libro ${l.id}.entidad`); l.accionistas.forEach((a) => exige(partes, a.parte, `libro ${l.id}.accionistas`)) })
  if (c.libros.filter((l) => l.principal).length !== 1) problemas.push('libros: hace falta exactamente un libro principal')
  c.segmentos.forEach((s) => { exige(libros, s.libro, `segmento ${s.id}.libro`); exige(ents, s.entidad, `segmento ${s.id}.entidad`); exige(partes, s.aliado, `segmento ${s.id}.aliado`) })
  c.lineas.forEach((l) => { exige(segs, l.segmento, `linea ${l.id}.segmento`); l.monetizacion.forEach((m) => exige(pags, m.pagador, `linea ${l.id}.${m.id}.pagador`)) })
  c.partes.forEach((p) => { exige(libros, p.libro, `parte ${p.id}.libro`); exige(segs, p.segmento, `parte ${p.id}.segmento`) })
  for (const p of c.partes) {
    if (p.servicio && p.tipo !== 'aliado_transversal') problemas.push(`parte ${p.id}: el servicio solo va en un aliado transversal`)
    if (p.empresas !== undefined && p.servicio !== 'contable') problemas.push(`parte ${p.id}: las empresas que lleva solo van con el servicio contable`)
  }
  c.gastos.forEach((g) => exige(libros, g.libro, `gasto ${g.id}.libro`))
  c.equipo.forEach((e) => exige(libros, e.libro, `equipo ${e.id}.libro`))
  c.intercompania.forEach((i) => { if (!libros.has(i.de) && !segs.has(i.de)) problemas.push(`intercompania ${i.id}.de: «${i.de}» no existe`); if (!libros.has(i.a) && !ents.has(i.a)) problemas.push(`intercompania ${i.id}.a: «${i.a}» no existe`) })
  c.registros.forEach((r) => exige(libros, r.libro, `registro ${r.mes}.libro`))
  problemas.push(...problemasDeChoques(c))
  return problemas.length ? { ok: false, problemas } : { ok: true, caso: c }
}

/** Las partes que negocian y firman: por defecto los socios internos; el caso lo puede declarar por parte. */
export const enLaMesa = (p: Parte): boolean => p.enLaMesa ?? p.tipo === 'socio_interno'

/**
 * El mes en que una parte empieza a participar: el suyo si el caso lo dice, y si no, la apertura de su libro. Antes de
 * que su libro abra el motor no le paga nada, así que tampoco cuentan su tiempo ni lo que ganaría en otra parte. Un
 * `desde` propio anterior a la apertura vale: es quien trabaja en abrirlo. Sin ninguno de los dos, participa desde antes
 * del corte.
 */
export function entradaDe(c: Pick<Caso, 'libros'>, p: Pick<Parte, 'desde' | 'libro'>): string | undefined {
  return p.desde ?? c.libros.find((l) => l.id === p.libro)?.desde
}

const MARGEN_DE = new Set(['aliado_vertical', 'aliado_transversal', 'especialista'])

/** Los choques valen en la proyección (después del corte y hasta el fin) y refieren lo que existe. */
function problemasDeChoques(c: Caso): string[] {
  const out: string[] = []
  const parte = (id: string) => c.partes.find((p) => p.id === id)
  for (const p of c.partes) if (p.hasta && p.desde && p.hasta <= p.desde) out.push(`parte ${p.id}: hasta (${p.hasta}) no va después de desde (${p.desde})`)
  for (const [esc, e] of Object.entries(c.escenarios)) {
    const vistos = new Set<string>()
    for (const ch of e.choques) {
      const donde = `escenario ${esc}.choque ${ch.id}`
      if (vistos.has(ch.id)) out.push(`${donde}: id repetido`)
      vistos.add(ch.id)
      if (ch.mes <= c.corte || ch.mes > c.fin) out.push(`${donde}: el mes ${ch.mes} cae fuera de la proyección (${c.corte} < mes ≤ ${c.fin})`)
      if (ch.tipo === 'sale-aliado') {
        const p = parte(ch.parte)
        if (!p) out.push(`${donde}: la parte «${ch.parte}» no existe`)
        else if (p.tipo !== 'aliado_vertical' || !p.segmento) out.push(`${donde}: el motor modela la salida de un aliado vertical con segmento; «${ch.parte}» es ${p.tipo} (para los demás eslabones, pide-margen)`)
      }
      if (ch.tipo === 'pide-margen') {
        const p = parte(ch.parte)
        if (!p) out.push(`${donde}: la parte «${ch.parte}» no existe`)
        else if (!MARGEN_DE.has(p.tipo)) out.push(`${donde}: «${ch.parte}» es ${p.tipo}; pide margen un aliado o un especialista`)
      }
      if (ch.tipo === 'paga-tarde') {
        const pg = c.pagadores.find((x) => x.id === ch.pagador)
        if (!pg) out.push(`${donde}: el pagador «${ch.pagador}» no existe`)
        else if (pg.curva.length + ch.meses > 36) out.push(`${donde}: la curva de «${ch.pagador}» corrida ${ch.meses} meses pasa de 36`)
      }
      if (ch.tipo === 'pierde-cliente' && !c.segmentos.some((x) => x.id === ch.segmento)) out.push(`${donde}: el segmento «${ch.segmento}» no existe`)
    }
  }
  return out
}
