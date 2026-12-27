/**
 * Los chequeos del Supervisor del departamento `evolucion` (spec 022, RF-4 a RF-7, RF-21, RF-22). Recalculan todo de
 * su lado: la cápsula del disco, el gene del paquete, el catálogo, el libro y la historia del cliente, el set del
 * paquete. Lo que diga el Ejecutor no cuenta.
 *
 * Un hallazgo con `escalar` no se reintenta: va a una persona (el conflicto, «espera historia») o al laboratorio (el
 * radio sobre el tope, RF-5). Los datos personales se buscan con un detector INYECTADO; sin detector, el chequeo no se
 * puede ejecutar y el veredicto es rechazo. La evidencia nombra el tipo de dato, nunca el dato.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Chequeo, ContextoChequeo, Hallazgo, SalidaChequeo } from '../../../../trio/dist/index.js'
import type { Catalogo } from '../../catalogo.js'
import type { Pregunta } from '../../evaluacion.js'
import { buscaSql } from '../../valida.js'
import { OPERACIONES_ESTUDIO, precondicionesFallidas } from '../estudio/aplica.js'
import { contradiccion } from '../estudio/capa.js'
import { conteosDe, radioDe } from '../estudio/radio.js'
import { benchmarkPaquete, sombraCliente, type Minimo } from '../estudio/sombra.js'
import { excede, topeEfectivo, type Topes } from '../nucleo/estrategia.js'
import { esquemaCapsula, type Capsula, type Dominio, type Gene } from '../nucleo/esquemas.js'
import { activas, capsulaDe, type LibroCapa } from '../nucleo/libro.js'
import { canonico, revisaCapsula } from '../nucleo/revisa.js'
import { ARCHIVO_CAPSULA } from './departamento.js'

/** Lo que el Supervisor lee de su lado para un cliente. */
export interface ReferenciaEvolucion {
  readonly libro: LibroCapa
  readonly genes: ReadonlyMap<string, Gene>
  readonly dominio: Dominio
  readonly cat: Catalogo
  readonly preguntas: readonly Pregunta[]
  readonly tableros: readonly { readonly id: string; readonly tablero: unknown }[]
  readonly alertas: readonly { readonly id: string; readonly metrica: string }[]
  readonly topeAdmin?: Partial<Topes> | null
  readonly minimo?: Minimo
  /** Los tipos de dato personal que hay en un texto (vacío = ninguno). Lo pone quien arma el trío. */
  readonly detectaPersonales?: (texto: string) => readonly string[]
}

export const CHEQUEOS = ['esquema', 'solo_lo_suyo', 'sin_codigo', 'sin_datos_personales', 'precondiciones', 'radio_impacto', 'sin_conflicto', 'benchmark_paquete', 'sombra_cliente'] as const
/** Las que no se apagan: el código las exige aunque la config diga otra cosa. */
export const EXIGIDAS = ['esquema', 'sin_codigo', 'sin_datos_personales'] as const

const pasa = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia })
const falla = (regla: string, evidencia: string, escalar = false): SalidaChequeo => ({ hallazgos: [{ regla, evidencia, ...(escalar ? { escalar: true } : {}) } as Hallazgo], evidencia })
const noSe = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia, noEjecutable: true })

function referencia(ctx: ContextoChequeo): ReferenciaEvolucion {
  const r = ctx.referencia as Partial<ReferenciaEvolucion> | null
  if (!r?.libro || !r.genes || !r.cat || !r.preguntas) throw new Error('sin referencia del cliente: el Supervisor no juzga a ciegas')
  return r as ReferenciaEvolucion
}

function crudoDe(ctx: ContextoChequeo): unknown {
  return JSON.parse(readFileSync(join(ctx.raiz, ARCHIVO_CAPSULA), 'utf8')) as unknown
}

/** La cápsula del disco y su gene. Lanza si no se pueden leer: el chequeo queda «no ejecutable». */
function capsulaYGene(ctx: ContextoChequeo): { c: Capsula; gene: Gene; ref: ReferenciaEvolucion } {
  const ref = referencia(ctx)
  const c = esquemaCapsula.parse(crudoDe(ctx))
  const gene = c.gene ? ref.genes.get(c.gene) : undefined
  if (!gene) throw new Error(`la cápsula no trae un gene del paquete (${c.gene ?? 'ninguno'})`)
  return { c, gene, ref }
}

const esquema: Chequeo = async (ctx) => {
  const ref = referencia(ctx)
  const crudo = crudoDe(ctx)
  const r = revisaCapsula(crudo, ref.genes, ref.dominio, { exigeFirma: true })
  if (!r.ok) return falla('esquema', r.errores.map((e) => `${e.ruta}: ${e.mensaje}`).join(' · '))
  const propuesta = (await ref.libro.eventos()).map(capsulaDe).find((c) => c?.id === r.valor.id)
  if (!propuesta) return falla('esquema', `${r.valor.id} no está propuesta en el libro del cliente`)
  if (canonico(propuesta) !== canonico(r.valor)) return falla('esquema', `${r.valor.id} no es la que quedó en el libro: cambió en el camino`)
  return pasa(`${r.valor.id} valida, es la del libro y ${r.valor.gene} está firmado`)
}

const soloLoSuyo: Chequeo = (ctx) =>
  ctx.archivos.length === 1 && ctx.archivos[0] === ARCHIVO_CAPSULA ? pasa(`solo ${ARCHIVO_CAPSULA}`) : falla('solo_lo_suyo', `el workspace trae ${ctx.archivos.join(', ') || 'nada'}`)

const sinCodigo: Chequeo = (ctx) => {
  const { c, gene } = capsulaYGene(ctx)
  const sql = buscaSql(c)
  const ops = gene.pasos.map((p) => p.op).filter((op) => !OPERACIONES_ESTUDIO[op])
  if (sql.length || ops.length) return falla('sin_codigo', [...sql.map((e) => `${e.ruta}: ${e.mensaje}`), ...ops.map((op) => `operación fuera de la lista: ${op}`)].join(' · '))
  return pasa('sin SQL ni código; solo operaciones de la lista')
}

/**
 * Todo texto de la cápsula pasa por el detector, salvo el que es EXACTAMENTE el nombre de una métrica del catálogo
 * del cliente: ese no lo escribió nadie, lo eligió de una lista.
 */
const sinDatosPersonales: Chequeo = (ctx) => {
  const { c, ref } = capsulaYGene(ctx)
  if (!ref.detectaPersonales) return noSe('sin detector de datos personales: no se puede afirmar que no los hay')
  const textos: [string, string][] = [
    ...Object.entries(c.parametros).map(([k, v]) => [`parametros.${k}`, v] as [string, string]),
    ...(['antes', 'despues'] as const).flatMap((l) => Object.entries(c.evidencia[l]).flatMap(([k, vs]) => vs.map((v, i) => [`evidencia.${l}.${k}.${i}`, v] as [string, string]))),
  ].filter(([, t]) => !ref.cat.metricas.has(t))
  const con = textos.flatMap(([ruta, t]) => { const tipos = ref.detectaPersonales!(t); return tipos.length ? [`${ruta}: ${tipos.join(', ')}`] : [] })
  return con.length ? falla('sin_datos_personales', `datos personales en ${con.join(' · ')}`) : pasa(`${textos.length} textos libres sin datos personales`)
}

/** Los tipos de `anonimiza` (Soporte SAP) que cuentan como dato personal en un texto de cápsula. */
export const TIPOS_PERSONALES = ['RFC', 'CURP', 'NSS', 'CLABE', 'CORREO', 'TELEFONO', 'NUMERO', 'DATO_PERSONAL', 'USUARIO', 'DOMICILIO', 'NOMBRE'] as const
export type Anonimizador = (texto: string) => { readonly reemplazos: Readonly<Partial<Record<string, number>>>; readonly senales: readonly string[] }

/** El detector a partir de un anonimizador: los tipos personales que reemplazó, más una marca si quedó alguna señal. */
export const detectorDePersonales = (anonimiza: Anonimizador) => (texto: string): string[] => {
  const r = anonimiza(texto)
  const tipos = Object.keys(r.reemplazos).filter((t) => (TIPOS_PERSONALES as readonly string[]).includes(t))
  return r.senales.length ? [...tipos, 'SEÑAL_RESIDUAL'] : tipos
}

const precondiciones: Chequeo = (ctx) => {
  const { c, gene, ref } = capsulaYGene(ctx)
  const f = precondicionesFallidas(c, gene, ref.cat)
  return f.length ? falla('precondiciones', f.join(' · ')) : pasa(`${gene.precondiciones.join(', ')}: se cumplen`)
}

const radioImpacto: Chequeo = async (ctx) => {
  const { c, gene, ref } = capsulaYGene(ctx)
  const radio = radioDe(c, gene, { historia: await ref.libro.historia(), tableros: ref.tableros, alertas: ref.alertas, cat: ref.cat })
  const n = conteosDe(radio)
  const tope = topeEfectivo(gene.limites, ref.topeAdmin)
  const ex = excede(n, tope.tope)
  const texto = `radio: métricas ${n.metricas} (${radio.metricas.join(', ')}), tableros ${n.tableros}${radio.tableros.length ? ` (${radio.tableros.join(', ')})` : ''}, procesos ${n.procesos}, vueltas ${n.vueltas}; tope ${tope.tope.metricas}/${tope.tope.tableros}/${tope.tope.procesos}/${tope.tope.vueltas}${tope.rechazado ? ` (${tope.rechazado})` : ''}`
  return ex.length ? falla('radio_impacto', `RF-5, va al laboratorio: ${ex.join(', ')}. ${texto}`, true) : pasa(texto)
}

const COMO: Readonly<Record<NonNullable<ReturnType<typeof contradiccion>>, string>> = {
  sentido_contrario: 'en sentido contrario',
  mismo_origen: 'desde la misma métrica hacia otra',
}

/** Las dos formas de contradecirse (`estudio/capa.ts`), las mismas que mira el activador. */
const sinConflicto: Chequeo = async (ctx) => {
  const { c, ref } = capsulaYGene(ctx)
  for (const x of activas(await ref.libro.eventos())) {
    const forma = x.id === c.id ? null : contradiccion(x, c)
    if (forma) return falla('sin_conflicto', `contradice la cápsula activa ${x.id} (${x.entidad}) ${COMO[forma]}: decide una persona`, true)
  }
  return pasa('no contradice ninguna cápsula activa')
}

const benchmark: Chequeo = (ctx) => {
  const { c, gene, ref } = capsulaYGene(ctx)
  const b = benchmarkPaquete(c, gene, ref.preguntas, ref.cat)
  if (b.estado === 'pasa') return pasa(`${b.revisadas} respuestas esperadas del set: ninguna cambia`)
  return falla('benchmark_paquete', `cambia ${b.cambia.length} respuestas esperadas del set: ${b.cambia.slice(0, 8).map((x) => `${x.id} ${x.antes.join('+')}→${x.despues.join('+')}`).join(', ')}`)
}

const sombra: Chequeo = async (ctx) => {
  const { c, gene, ref } = capsulaYGene(ctx)
  const s = sombraCliente(c, gene, await ref.libro.historia(), ref.cat, ref.minimo)
  if (s.estado === 'pasa') return pasa(`${s.revisadas} vueltas aplicadas sin cambio y la corregida sale bien`)
  if (s.estado === 'espera_historia') return falla('sombra_cliente', `espera historia: ${s.motivo}`, true)
  return falla('sombra_cliente', [s.cambia.length ? `cambia ${s.cambia.length} vueltas aplicadas` : '', s.corregida ?? ''].filter(Boolean).join('; '))
}

export const creaChequeos = (): Record<(typeof CHEQUEOS)[number], Chequeo> => ({
  esquema, solo_lo_suyo: soloLoSuyo, sin_codigo: sinCodigo, sin_datos_personales: sinDatosPersonales, precondiciones,
  radio_impacto: radioImpacto, sin_conflicto: sinConflicto, benchmark_paquete: benchmark, sombra_cliente: sombra,
})
