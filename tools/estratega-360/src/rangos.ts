/**
 * Rangos de las palancas (TAR-11 de la spec 017): entre qué valores puede mover el estratega cada término. Salen de un
 * catálogo versionado que firma el laboratorio: por giro lo que es mercado (regalías, honorarios, comisiones) y para
 * todos los giros lo que es política suya (multiplicadores de la cap table, participación virtual). Un caso puede
 * estrecharlos con un motivo, nunca ensancharlos. Lo que el catálogo no fija usa el supuesto del motor, y la estrategia
 * lo dice: un rango sin fuente no se presenta como si fuera de mercado.
 */
import { z } from 'zod'

export const TIPOS_PALANCA = [
  'mult-efectivo', 'mult-tiempo', 'mult-ip', 'rev-share', 'factor-jv', 'honorario-setup', 'comision-origen', 'pct-ingresos',
  'tope-mensual', 'participacion-virtual', 'fee-mensual', 'fee-contable', 'fee-marketing', 'fee-ti', 'honorario-especialista',
  'sueldo-director', 'regalia-red', 'regalia-unidad',
] as const
export type TipoPalanca = (typeof TIPOS_PALANCA)[number]
export const tipoPalancaEsquema = z.enum(TIPOS_PALANCA)

/**
 * `absoluta`: el valor tal cual. `relativa`: veces el valor vigente del caso (un fee de 0.5× a 1.6× el que tiene).
 * `por-empresa`: por cada empresa que lleva la parte (el fee de un despacho contable que lleva tres empresas).
 */
export type Escala = 'absoluta' | 'relativa' | 'por-empresa'
export interface Rango { min: number; max: number; escala: Escala }

/** Los supuestos del motor: los rangos con que nació el prototipo (2026-11-19), sin fuente de mercado. */
export const RANGOS_MOTOR: Readonly<Record<TipoPalanca, Rango>> = {
  'mult-efectivo': { min: 1, max: 2.5, escala: 'absoluta' },
  'mult-tiempo': { min: 1.5, max: 3, escala: 'absoluta' },
  'mult-ip': { min: 1, max: 2.5, escala: 'absoluta' },
  'rev-share': { min: 0, max: 0.2, escala: 'absoluta' },
  'factor-jv': { min: 0.4, max: 2, escala: 'absoluta' },
  'honorario-setup': { min: 0, max: 0.5, escala: 'absoluta' },
  'comision-origen': { min: 0, max: 0.25, escala: 'absoluta' },
  'pct-ingresos': { min: 0, max: 0.02, escala: 'absoluta' },
  'tope-mensual': { min: 5000, max: 60000, escala: 'absoluta' },
  'participacion-virtual': { min: 0, max: 0.01, escala: 'absoluta' },
  'fee-mensual': { min: 0.5, max: 1.6, escala: 'relativa' },
  'fee-contable': { min: 0.5, max: 1.6, escala: 'relativa' },
  'fee-marketing': { min: 0.5, max: 1.6, escala: 'relativa' },
  'fee-ti': { min: 0.5, max: 1.6, escala: 'relativa' },
  'honorario-especialista': { min: 0.18, max: 0.4, escala: 'absoluta' },
  'sueldo-director': { min: 0.6, max: 1.8, escala: 'relativa' },
  'regalia-red': { min: 0.04, max: 0.1, escala: 'absoluta' },
  'regalia-unidad': { min: 0.03, max: 0.1, escala: 'absoluta' },
}

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'fecha AAAA-MM-DD')
export const giroEsquema = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/, 'giro en minúsculas y guiones')
const ordenado = <T extends { min: number; max: number }>(r: T) => r.min <= r.max
const rangoCatalogoEsquema = z.strictObject({
  min: z.number(), max: z.number(), escala: z.enum(['absoluta', 'relativa', 'por-empresa']).default('absoluta'),
  fuente: z.string().min(1).max(400), fecha,
}).refine(ordenado, 'el mínimo pasa del máximo')
const rangosPorTipo = z.partialRecord(tipoPalancaEsquema, rangoCatalogoEsquema)

/** Tipos de eslabón de la cadena (las partes que no están en la mesa por defecto). */
export const tipoEslabonEsquema = z.enum(['aliado_vertical', 'aliado_transversal', 'especialista', 'franquiciatario'])
/**
 * Referencia de mercado de lo que gana un eslabón en otra parte por el mismo aporte (spec 017, RF-61). Va por hora de
 * aporte y se multiplica por las horas al mes del eslabón: un monto al mes por giro y tipo no escala, porque dentro de
 * un tipo hay eslabones de tamaños muy distintos. Si el eslabón todavía no pone su capital (entra, o abre su libro,
 * después del corte), `tasaCapital` es lo que ese dinero rendiría al año sin arriesgarlo, y el capital vuelve al final;
 * el que ya está invertido no cuenta (decidido por el laboratorio el 2026-11-24). Solo se usa si el
 * catálogo está firmado, y la estrategia la dice como referencia, no como dato del eslabón.
 */
const referenciaEsquema = z.strictObject({
  porHora: z.number().nonnegative(), tasaCapital: z.number().min(0).max(1).optional(),
  fuente: z.string().min(1).max(400), fecha,
})

export const catalogoRangosEsquema = z.strictObject({
  catalogo: z.literal(1),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'versión X.Y.Z'),
  descripcion: z.string().min(1),
  /** quién lo firmó y cuándo; null mientras el laboratorio no lo firme */
  firma: z.strictObject({ nombre: z.string().min(1), fecha }).nullable(),
  /** lo que es política del laboratorio y vale para todos los giros */
  politica: rangosPorTipo,
  /** lo que es mercado, por giro */
  giros: z.record(giroEsquema, z.strictObject({
    nombre: z.string().min(1), rangos: rangosPorTipo,
    referencias: z.partialRecord(tipoEslabonEsquema, referenciaEsquema).default({}),
  })),
})
export type CatalogoRangos = z.infer<typeof catalogoRangosEsquema>
/** Lo que se escribe en `laboratorio/rangos.json`: lo que tiene valor por defecto puede faltar. */
export type CatalogoRangosEntrada = z.input<typeof catalogoRangosEsquema>

/** Lo que un caso estrecha: el rango que pacta y por qué. */
export const rangoCasoEsquema = z.strictObject({ min: z.number(), max: z.number(), motivo: z.string().min(1).max(400) })
  .refine(ordenado, 'el mínimo pasa del máximo')

export function validaCatalogoRangos(x: unknown): { ok: true; catalogo: CatalogoRangos } | { ok: false; problemas: string[] } {
  const r = catalogoRangosEsquema.safeParse(x)
  return r.success ? { ok: true, catalogo: r.data } : { ok: false, problemas: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) }
}

export type OrigenRango = 'motor' | 'politica' | 'giro' | 'caso'
export interface RangoResuelto {
  min: number; max: number; origen: OrigenRango
  /** la fuente del catálogo, o el motivo del caso; null en un supuesto del motor */
  fuente: string | null
  /** versión del catálogo de donde salió, y si esa versión está firmada */
  version: string | null; firmado: boolean
  /** si el caso pidió un rango más ancho que el del catálogo: no se aplica y se dice */
  aviso: string | null
}

/** Lo que el resolvedor necesita del caso: su giro y lo que estrecha. */
export interface RangosDelCaso { giro?: string | undefined; rangos?: Partial<Record<TipoPalanca, { min: number; max: number; motivo: string }>> | undefined }

/**
 * El rango de una palanca: el del giro si el catálogo lo fija, si no el de su política, si no el supuesto del motor;
 * y encima, lo que estreche el caso. `actual` es el valor vigente (para los rangos relativos), `empresas` las que lleva
 * la parte (para los rangos por empresa), y en pesos se redondea. Un rango por empresa sin saber cuántas lleva no se
 * aplica: vale el supuesto del motor, y se avisa.
 */
export function resuelveRango(tipo: TipoPalanca, actual: number, formato: 'pct' | 'factor' | 'pesos', c: RangosDelCaso, cat: CatalogoRangos | null, empresas?: number): RangoResuelto {
  const deGiro = c.giro ? cat?.giros[c.giro]?.rangos[tipo] : undefined
  const dePolitica = cat?.politica[tipo]
  if ((deGiro ?? dePolitica)?.escala === 'por-empresa' && !(empresas && empresas > 0)) {
    const motor = resuelveRango(tipo, actual, formato, c, null)
    return { ...motor, aviso: motor.aviso ?? `${tipo}: el catálogo ${cat!.version} lo fija por empresa y la parte no dice cuántas lleva; vale el supuesto del motor` }
  }
  const r = deGiro ?? dePolitica ?? RANGOS_MOTOR[tipo]
  const origen: OrigenRango = deGiro ? 'giro' : dePolitica ? 'politica' : 'motor'
  const por = r.escala === 'relativa' ? actual : r.escala === 'por-empresa' ? empresas! : 1
  const valor = (x: number) => (r.escala === 'absoluta' ? x : formato === 'pesos' ? Math.round(por * x) : por * x)
  const base: RangoResuelto = {
    min: valor(r.min), max: valor(r.max), origen, fuente: deGiro?.fuente ?? dePolitica?.fuente ?? null,
    version: origen === 'motor' ? null : (cat?.version ?? null), firmado: origen !== 'motor' && !!cat?.firma, aviso: null,
  }
  const o = c.rangos?.[tipo]
  if (!o) return base
  if (o.min < base.min || o.max > base.max) return { ...base, aviso: `${tipo}: el caso pide ${o.min} a ${o.max}, más ancho que ${base.min} a ${base.max} (${origen}); no se aplica` }
  return { ...base, min: o.min, max: o.max, origen: 'caso', fuente: o.motivo }
}
