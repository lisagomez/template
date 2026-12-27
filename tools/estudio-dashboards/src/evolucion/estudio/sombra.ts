/**
 * Las dos pruebas de una cápsula del Estudio antes de que una persona la apruebe (spec 022, RF-6 y RF-7):
 *
 *   benchmark del paquete  aplicada a las respuestas esperadas del set de referencia, no cambia ninguna que no
 *                          admita ya una alternativa del set. No llama al modelo: lee lo esperado.
 *   sombra del cliente     en su historia, ninguna vuelta que la persona aplicó sin corregir cambia, y la vuelta que
 *                          corrigió sale como la dejó. Sin historia suficiente, la activación ESPERA (no se rechaza).
 *
 * El mínimo de historia es una duda abierta de la spec; el del laboratorio son 20 vueltas aplicadas, más la corregida.
 */
import { planEsquema, type Plan } from '../../agente/plan.js'
import type { Catalogo } from '../../catalogo.js'
import type { Pregunta } from '../../evaluacion.js'
import type { Capsula, Gene } from '../nucleo/esquemas.js'
import type { Vuelta } from '../nucleo/libro.js'
import { aplicaCapsula } from './aplica.js'

export const MINIMO_LABORATORIO = { vueltas: 20 } as const
export interface Minimo { readonly vueltas: number }

export interface Cambio { readonly id: string; readonly antes: readonly string[]; readonly despues: readonly string[] }

export type Benchmark = { readonly estado: 'pasa' | 'falla'; readonly revisadas: number; readonly cambia: readonly Cambio[] }

export type Sombra =
  | { readonly estado: 'pasa'; readonly revisadas: number }
  | { readonly estado: 'falla'; readonly revisadas: number; readonly cambia: readonly Cambio[]; readonly corregida: string | null }
  | { readonly estado: 'espera_historia'; readonly motivo: string }

const conjunto = (xs: readonly string[]) => JSON.stringify([...new Set(xs)].sort())

/** Un plan mínimo con lo que el set espera: lo único que la cápsula mira son sus métricas. */
const planEsperado = (metricas: readonly string[]): Plan => planEsquema.parse({ tipo: 'crear', responde: true, entendi: { metricas } })

/** Basta con los parámetros: así se mide igual una cápsula que una aplicación de un gene del paquete. */
export function benchmarkPaquete(c: Pick<Capsula, 'parametros'>, gene: Gene, preguntas: readonly Pregunta[], cat: Catalogo): Benchmark {
  const cambia: Cambio[] = []
  let revisadas = 0
  for (const q of preguntas) {
    if (!q.esperado.responde || !q.esperado.metricas?.length) continue
    revisadas++
    const r = aplicaCapsula(planEsperado(q.esperado.metricas), q.instruccion, c, gene, cat)
    if (!r.dispara) continue
    const admitidas = [q.esperado, ...(q.alternativas ?? [])].map((e) => conjunto(e.metricas ?? []))
    if (!admitidas.includes(conjunto(r.despues))) cambia.push({ id: q.id, antes: r.antes, despues: r.despues })
  }
  return { estado: cambia.length ? 'falla' : 'pasa', revisadas, cambia }
}

/** La aplicación sobre una vuelta: `null` si su plan no se puede leer. */
function sobre(v: Vuelta, c: Capsula, gene: Gene, cat: Catalogo) {
  const p = planEsquema.safeParse(v.salida)
  return p.success ? aplicaCapsula(p.data, v.instruccion, c, gene, cat) : null
}

export function sombraCliente(c: Capsula, gene: Gene, historia: readonly Vuelta[], cat: Catalogo, minimo: Minimo = MINIMO_LABORATORIO): Sombra {
  const corregida = historia.find((v) => v.huella === c.evidencia.vuelta)
  if (!corregida) return { estado: 'espera_historia', motivo: 'la vuelta corregida no está en la historia del cliente' }
  const aplicadas = historia.filter((v) => v.aplicada && v.huella !== corregida.huella)
  if (aplicadas.length < minimo.vueltas) return { estado: 'espera_historia', motivo: `${aplicadas.length} vueltas aplicadas sin corregir; hacen falta ${minimo.vueltas}` }
  const cambia: Cambio[] = []
  for (const v of aplicadas) {
    const r = sobre(v, c, gene, cat)
    if (r === null) cambia.push({ id: v.huella, antes: [], despues: ['(plan ilegible)'] })
    else if (r.dispara) cambia.push({ id: v.huella, antes: r.antes, despues: r.despues })
  }
  const r = sobre(corregida, c, gene, cat)
  const esperado = c.evidencia.despues['metricas'] ?? []
  const corregidaMal = !r?.dispara
    ? 'la cápsula no cambia la vuelta que la persona corrigió'
    : conjunto(r.despues) !== conjunto(esperado) ? `la vuelta corregida sale con ${r.despues.join(', ')}, no con ${esperado.join(', ')}` : null
  if (cambia.length || corregidaMal) return { estado: 'falla', revisadas: aplicadas.length, cambia, corregida: corregidaMal }
  return { estado: 'pasa', revisadas: aplicadas.length }
}
