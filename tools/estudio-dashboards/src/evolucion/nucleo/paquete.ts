/**
 * La regla de tres (spec 022, RF-8, RF-18, RF-19): cuando tres clientes distintos tienen verificada una cápsula
 * equivalente, sale una propuesta de gene del paquete con la evidencia de cada uno ANONIMIZADA EN SU CAPA.
 *
 *   evidencia   la da la capa del cliente: su cápsula activa con esa clave, con los términos pasados por su
 *               anonimizador, las métricas de antes y después y un seudónimo por clave, hecho con una sal secreta que
 *               solo tiene la capa: quien tenga la lista de clientes no lo puede recalcular, y no se cruza entre claves.
 *               Sin anonimizador o sin sal, o si el anonimizador deja un término en cuarentena, la capa no da nada y
 *               ese cliente no cuenta (C4 de la spec). La instrucción de la persona NO viaja: es texto libre, y `anonimiza` (afinado
 *               para tickets de SAP) deja pasar datos sensibles como uno de salud. El laboratorio no la necesita para
 *               juzgar una sustitución de métrica: minimizar es la mitigación.
 *   propuesta   la declaración del paquete: el gene con sus parámetros fijos (`GenePaquete` de `estudio/capa.ts`), una
 *               por cada juego de parámetros distinto, porque el término es vocabulario de cada cliente y la clave no
 *               lo lleva. La firma el laboratorio; hasta entonces no se aplica a nadie.
 *
 * Este módulo no importa nada del Estudio.
 */
import { z } from 'zod'
import { claveEquivalencia } from './clave.js'
import { RE_HUELLA, type Gene } from './esquemas.js'
import { activas, type LibroCapa } from './libro.js'
import { canonico, erroresDeParametros, firmado, sha256 } from './revisa.js'
import type { ErrorFormato, Revision } from './esquemas.js'
import { erroresZod } from './esquemas.js'

const slug = z.string().regex(/^[a-z][a-z0-9_]{0,40}$/)
const idGene = z.string().regex(/^[a-z][a-z0-9-]{0,40}@\d+$/)
const lista = z.record(slug, z.array(z.string().max(80)).max(10))

export const esquemaEvidencia = z.strictObject({
  /** Seudónimo del cliente PARA ESTA CLAVE, con la sal secreta de su capa: distingue clientes sin decir quiénes son. */
  cliente: z.string().regex(/^cli-[0-9a-f]{12}$/),
  clave: z.string().regex(RE_HUELLA),
  gene: idGene,
  razon: slug,
  entidad: z.string().min(1).max(200),
  /** Los de la cápsula; los de tipo término, ya anonimizados. */
  parametros: z.record(slug, z.string().max(80)),
  antes: lista,
  despues: lista,
  /** Desde cuándo está activa en ese cliente. */
  desde: z.iso.datetime({ offset: true }),
})
export type Evidencia = z.infer<typeof esquemaEvidencia>

export const esquemaAplicacion = z.strictObject({ gene: idGene, parametros: z.record(slug, z.string().max(80)) })

export const esquemaPropuesta = z.strictObject({
  clave: z.string().regex(RE_HUELLA),
  gene: idGene,
  razon: slug,
  entidad: z.string().min(1).max(200),
  aplicaciones: z.array(esquemaAplicacion).min(1).max(10),
  evidencias: z.array(esquemaEvidencia).min(1).max(50),
})
export type Propuesta = z.infer<typeof esquemaPropuesta>

/** Lo que hace el anonimizador de la capa (el `anonimiza` de Soporte SAP, por ejemplo). */
export type AnonimizadorCapa = (texto: string) => { readonly texto: string; readonly veredicto: 'entra' | 'cuarentena' }

/** Una sal que no llega a 16 caracteres no protege el seudónimo: la capa no da evidencia. */
const SAL_MINIMA = 16

export const seudonimoDe = (cliente: string, clave: string, sal: string): string => `cli-${sha256(`${sal}|${clave}|${cliente}`).slice(0, 12)}`

export interface CapaParaEvidencia {
  readonly genes: ReadonlyMap<string, Gene>
  readonly anonimiza?: AnonimizadorCapa
  /** El secreto de la capa para el seudónimo; no sale de ella. */
  readonly sal?: string
}

/** La evidencia que da la capa de un cliente para una clave, o `null` si no la tiene o no la puede anonimizar. */
export async function evidenciaDeCapa(libro: LibroCapa, clave: string, o: CapaParaEvidencia): Promise<Evidencia | null> {
  if (!o.anonimiza || !o.sal || o.sal.length < SAL_MINIMA) return null
  const eventos = await libro.eventos()
  const c = activas(eventos).find((x) => claveEquivalencia(x) === clave)
  const gene = c?.gene ? o.genes.get(c.gene) : undefined
  if (!c || !c.gene || !c.entidad || !gene) return null
  const parametros: Record<string, string> = {}
  for (const [k, v] of Object.entries(c.parametros)) {
    const r = gene.parametros[k] === 'termino' ? o.anonimiza(v) : { texto: v, veredicto: 'entra' as const }
    if (r.veredicto !== 'entra') return null
    parametros[k] = r.texto
  }
  const activacion = eventos.filter((e) => e.capsula === c.id && e.tipo === 'activacion').at(-1)
  return esquemaEvidencia.parse({
    cliente: seudonimoDe(libro.cliente, clave, o.sal), clave, gene: c.gene, razon: c.razon, entidad: c.entidad, parametros,
    antes: c.evidencia.antes, despues: c.evidencia.despues, desde: activacion?.vigente_desde ?? c.vigente_desde,
  })
}

/** La propuesta, determinista: evidencias por seudónimo y una aplicación por juego de parámetros distinto. */
export function armaPropuesta(clave: string, evidencias: readonly Evidencia[]): Propuesta {
  const orden = [...evidencias].sort((a, b) => a.cliente.localeCompare(b.cliente))
  const primera = orden[0]
  if (!primera) throw new Error('sin evidencias no hay propuesta')
  const aplicaciones = new Map(orden.map((e) => [canonico(e.parametros), { gene: e.gene, parametros: e.parametros }]))
  return esquemaPropuesta.parse({
    clave, gene: primera.gene, razon: primera.razon, entidad: primera.entidad,
    aplicaciones: [...aplicaciones].sort(([a], [b]) => a.localeCompare(b)).map(([, x]) => x),
    evidencias: orden,
  })
}

/** La propuesta contra los genes del paquete: el gene firmado, la clave que de verdad le toca y aplicaciones válidas. */
export function revisaPropuesta(crudo: unknown, genes: ReadonlyMap<string, Gene>): Revision<Propuesta> {
  const r = esquemaPropuesta.safeParse(crudo)
  if (!r.success) return { ok: false, errores: erroresZod(r.error) }
  const p = r.data
  const errores: ErrorFormato[] = []
  const gene = genes.get(p.gene)
  if (!gene) return { ok: false, errores: [{ ruta: 'gene', mensaje: `gene desconocido en el paquete: ${p.gene}` }] }
  if (!firmado(gene)) errores.push({ ruta: 'gene', mensaje: `el gene ${p.gene} no tiene la firma vigente del laboratorio` })
  if (claveEquivalencia(p) !== p.clave) errores.push({ ruta: 'clave', mensaje: 'no es la clave de su gene, su razón y su entidad' })
  p.evidencias.forEach((e, i) => {
    if (e.clave !== p.clave || e.gene !== p.gene || e.razon !== p.razon || e.entidad !== p.entidad) errores.push({ ruta: `evidencias.${i}`, mensaje: 'es de otra cápsula' })
  })
  p.aplicaciones.forEach((a, i) => {
    if (a.gene !== p.gene) errores.push({ ruta: `aplicaciones.${i}.gene`, mensaje: 'otro gene que el de la propuesta' })
    errores.push(...erroresDeParametros(a.parametros, p.entidad, gene, `aplicaciones.${i}.parametros`))
  })
  return errores.length ? { ok: false, errores } : { ok: true, valor: p }
}
