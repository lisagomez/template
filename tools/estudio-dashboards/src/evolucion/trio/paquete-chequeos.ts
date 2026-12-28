/**
 * Los chequeos del Supervisor del departamento `evolucion-paquete` (spec 022, RF-8): deciden qué propuesta de gene del
 * paquete llega al laboratorio. Recalculan de su lado: vuelven a pedir la evidencia a las capas y vuelven a leer el
 * conteo central. Lo que diga el Ejecutor no cuenta.
 *
 *   esquema              la propuesta valida, su gene está firmado, su clave es la suya y es la que arman las evidencias
 *                        que las capas dan AHORA
 *   solo_lo_suyo         el workspace trae `propuesta.json` y nada más
 *   sin_codigo           ninguna cadena parece SQL
 *   sin_datos_personales ni los términos de la evidencia ni las aplicaciones traen datos personales (detector inyectado;
 *                        sin él, no se ejecuta y es rechazo)
 *   tres_clientes        tres seudónimos distintos en la evidencia, y el conteo central en 3 o más
 *   benchmark_paquete    cada aplicación, sobre las respuestas esperadas del set, no cambia ninguna
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Chequeo, ContextoChequeo, Hallazgo, SalidaChequeo } from '../../../../trio/dist/index.js'
import type { Catalogo } from '../../catalogo.js'
import type { Pregunta } from '../../evaluacion.js'
import { buscaSql } from '../../valida.js'
import { benchmarkPaquete } from '../estudio/sombra.js'
import type { Gene } from '../nucleo/esquemas.js'
import { armaPropuesta, revisaPropuesta, type Propuesta } from '../nucleo/paquete.js'
import { canonico } from '../nucleo/revisa.js'
import { ARCHIVO_PROPUESTA, MINIMO_CLIENTES, reuneEvidencias, type FuentesPaquete } from './paquete.js'

export interface ReferenciaPaquete {
  readonly fuentes: FuentesPaquete
  readonly genes: ReadonlyMap<string, Gene>
  readonly cat: Catalogo
  readonly preguntas: readonly Pregunta[]
  readonly detectaPersonales?: (texto: string) => readonly string[]
}

export const CHEQUEOS_PAQUETE = ['esquema', 'solo_lo_suyo', 'sin_codigo', 'sin_datos_personales', 'tres_clientes', 'benchmark_paquete'] as const
export const EXIGIDAS_PAQUETE = ['esquema', 'sin_codigo', 'sin_datos_personales'] as const

const pasa = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia })
const falla = (regla: string, evidencia: string): SalidaChequeo => ({ hallazgos: [{ regla, evidencia } as Hallazgo], evidencia })
const noSe = (evidencia: string): SalidaChequeo => ({ hallazgos: [], evidencia, noEjecutable: true })

function referencia(ctx: ContextoChequeo): ReferenciaPaquete {
  const r = ctx.referencia as Partial<ReferenciaPaquete> | null
  if (!r?.fuentes || !r.genes || !r.cat || !r.preguntas) throw new Error('sin referencia del laboratorio: el Supervisor no juzga a ciegas')
  return r as ReferenciaPaquete
}

const crudoDe = (ctx: ContextoChequeo): unknown => JSON.parse(readFileSync(join(ctx.raiz, ARCHIVO_PROPUESTA), 'utf8')) as unknown

/** La propuesta del disco, revisada. Lanza si no valida: el chequeo queda «no ejecutable». */
function propuestaDe(ctx: ContextoChequeo): { p: Propuesta; ref: ReferenciaPaquete } {
  const ref = referencia(ctx)
  const r = revisaPropuesta(crudoDe(ctx), ref.genes)
  if (!r.ok) throw new Error(`la propuesta no valida: ${r.errores.map((e) => `${e.ruta}: ${e.mensaje}`).join(' · ')}`)
  return { p: r.valor, ref }
}

const esquema: Chequeo = async (ctx) => {
  const ref = referencia(ctx)
  const r = revisaPropuesta(crudoDe(ctx), ref.genes)
  if (!r.ok) return falla('esquema', r.errores.map((e) => `${e.ruta}: ${e.mensaje}`).join(' · '))
  const evidencias = await reuneEvidencias(ref.fuentes, r.valor.clave)
  if (!evidencias.length || canonico(armaPropuesta(r.valor.clave, evidencias)) !== canonico(r.valor)) {
    return falla('esquema', 'no es la propuesta que arman las evidencias que dan las capas ahora: cambió en el camino')
  }
  return pasa(`valida, ${r.valor.gene} está firmado y es la que arman las ${evidencias.length} evidencias de las capas`)
}

const soloLoSuyo: Chequeo = (ctx) =>
  ctx.archivos.length === 1 && ctx.archivos[0] === ARCHIVO_PROPUESTA ? pasa(`solo ${ARCHIVO_PROPUESTA}`) : falla('solo_lo_suyo', `el workspace trae ${ctx.archivos.join(', ') || 'nada'}`)

const sinCodigo: Chequeo = (ctx) => {
  const sql = buscaSql(crudoDe(ctx))
  return sql.length ? falla('sin_codigo', sql.map((e) => `${e.ruta}: ${e.mensaje}`).join(' · ')) : pasa('sin SQL ni código')
}

/** Todo texto libre pasa por el detector, salvo el que es EXACTAMENTE el nombre de una métrica del catálogo. */
const sinDatosPersonales: Chequeo = (ctx) => {
  const { p, ref } = propuestaDe(ctx)
  if (!ref.detectaPersonales) return noSe('sin detector de datos personales: no se puede afirmar que no los hay')
  const textos: [string, string][] = [
    ...p.evidencias.flatMap((e, i) => Object.entries(e.parametros).map(([k, v]) => [`evidencias.${i}.parametros.${k}`, v] as [string, string])),
    ...p.aplicaciones.flatMap((a, i) => Object.entries(a.parametros).map(([k, v]) => [`aplicaciones.${i}.parametros.${k}`, v] as [string, string])),
  ].filter(([, t]) => !ref.cat.metricas.has(t))
  const con = textos.flatMap(([ruta, t]) => { const tipos = ref.detectaPersonales!(t); return tipos.length ? [`${ruta}: ${tipos.join(', ')}`] : [] })
  return con.length ? falla('sin_datos_personales', `datos personales en ${con.join(' · ')}`) : pasa(`${textos.length} textos libres sin datos personales`)
}

const tresClientes: Chequeo = async (ctx) => {
  const { p, ref } = propuestaDe(ctx)
  const distintos = new Set(p.evidencias.map((e) => e.cliente)).size
  const conteo = await ref.fuentes.cuentaClientes(p.clave)
  if (distintos < MINIMO_CLIENTES || conteo < MINIMO_CLIENTES) return falla('tres_clientes', `${distintos} clientes en la evidencia y ${conteo} en el conteo central; hacen falta ${MINIMO_CLIENTES} en los dos`)
  return pasa(`${distintos} clientes distintos en la evidencia; ${conteo} en el conteo central`)
}

const benchmark: Chequeo = (ctx) => {
  const { p, ref } = propuestaDe(ctx)
  const gene = ref.genes.get(p.gene)!
  const cambios = p.aplicaciones.flatMap((a) => benchmarkPaquete(a, gene, ref.preguntas, ref.cat).cambia.map((x) => `${a.parametros['termino'] ?? '—'}: ${x.id} ${x.antes.join('+')}→${x.despues.join('+')}`))
  return cambios.length ? falla('benchmark_paquete', `cambia ${cambios.length} respuestas esperadas del set: ${cambios.slice(0, 8).join(', ')}`) : pasa(`${p.aplicaciones.length} aplicaciones; ninguna cambia una respuesta esperada del set`)
}

export const creaChequeosPaquete = (): Record<(typeof CHEQUEOS_PAQUETE)[number], Chequeo> => ({
  esquema, solo_lo_suyo: soloLoSuyo, sin_codigo: sinCodigo, sin_datos_personales: sinDatosPersonales, tres_clientes: tresClientes, benchmark_paquete: benchmark,
})
