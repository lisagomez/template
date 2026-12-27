/**
 * Una persona corrige una vuelta del Estudio con su código de razón (spec 022, RF-2, RF-14, RF-23). De aquí sale la
 * cápsula candidata; quien la registra en el libro es el departamento `evolucion` del trío, al recibirla.
 *
 *   - La vuelta corregida entra a la historia del cliente con `aplicada: false`: la evidencia de la cápsula la cita.
 *   - El código de razón sale de la lista del dominio, nunca de texto libre.
 *   - Si un gene del paquete atiende ese código, la cápsula lo llena; si ninguno, queda con `gene: null` y no es
 *     activable (RF-23).
 *   - `metrica_equivocada`: la persona dice qué métrica quería (`a`); `de` es la del plan (si el plan trae varias, la
 *     persona la elige), y el término se sugiere de la instrucción: las palabras que comparte con la etiqueta de `de`.
 */
import { planEsquema } from '../../agente/plan.js'
import { metrica, type Catalogo } from '../../catalogo.js'
import type { Capsula, Dominio, Gene } from '../nucleo/esquemas.js'
import { huellaVuelta, type LibroCapa, type Vuelta, type VueltaNueva } from '../nucleo/libro.js'
import { entidadDe, revisaCapsula } from '../nucleo/revisa.js'
import { aplicaCapsula, normaliza } from './aplica.js'

export interface Correccion {
  readonly cliente: string
  /** La vuelta tal como salió del agente. `aplicada` la pone esta función: una vuelta corregida no se aplicó. */
  readonly vuelta: Omit<VueltaNueva, 'aplicada'>
  readonly razon: string
  /** `metrica_equivocada`: la métrica que la persona quería. */
  readonly a?: string
  /** `metrica_equivocada`: la del plan que estaba mal (obligatoria si el plan trae más de una). */
  readonly de?: string
  /** El término del cliente; sin él, se sugiere. */
  readonly termino?: string
  /** Un seudónimo, nunca un nombre. */
  readonly autor: string
}

export class CorreccionInvalida extends Error {
  override readonly name = 'CorreccionInvalida'
}

/** Las palabras (hasta 3, seguidas) de la instrucción que también están en la etiqueta de la métrica. */
export function terminoSugerido(instruccion: string, de: string, cat: Catalogo): string | null {
  const etiqueta = ` ${normaliza(metrica(cat, de)?.etiqueta ?? de.replace(/_/g, ' '))} `
  const palabras = normaliza(instruccion).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  for (const largo of [3, 2, 1]) {
    for (let i = 0; i + largo <= palabras.length; i++) {
      const frase = palabras.slice(i, i + largo).join(' ')
      if (frase.length >= 3 && etiqueta.includes(` ${frase} `)) return frase
    }
  }
  return null
}

/** El gene del paquete que atiende ese código de razón, si lo hay. */
export const geneDeRazon = (genes: ReadonlyMap<string, Gene>, razon: string): Gene | undefined =>
  [...genes.values()].find((g) => g.senales.razon.includes(razon))

function parametrosMetrica(k: Correccion, metricas: readonly string[], cat: Catalogo): Record<string, string> {
  const de = k.de ?? (metricas.length === 1 ? metricas[0] : undefined)
  if (!de || !metricas.includes(de)) throw new CorreccionInvalida(`di cuál de ${metricas.join(', ') || '(ninguna)'} estaba mal`)
  if (!k.a) throw new CorreccionInvalida('di qué métrica querías')
  const termino = k.termino ?? terminoSugerido(k.vuelta.instruccion, de, cat)
  if (!termino) throw new CorreccionInvalida(`no encuentro en la instrucción la palabra que usaste para ${de}: escríbela`)
  return { termino, de, a: k.a }
}

/** Registra la vuelta corregida y arma la cápsula candidata. No la propone: eso lo hace el trío. */
export async function corrige(libro: LibroCapa, genes: ReadonlyMap<string, Gene>, dominio: Dominio, cat: Catalogo, k: Correccion, reloj: () => number = Date.now): Promise<{ vuelta: Vuelta; capsula: Capsula }> {
  if (!dominio.razones.includes(k.razon)) throw new CorreccionInvalida(`código de razón fuera de la lista: ${k.razon}`)
  if (libro.cliente !== k.cliente) throw new CorreccionInvalida('la vuelta es de otro cliente')
  const plan = planEsquema.safeParse(k.vuelta.salida)
  if (!plan.success) throw new CorreccionInvalida('la vuelta no trae un plan legible')
  const metricas = plan.data.entendi.metricas
  const gene = geneDeRazon(genes, k.razon)
  const parametros = gene ? parametrosMetrica(k, metricas, cat) : {}
  const huella = huellaVuelta(k.vuelta)
  const despues = gene ? [...new Set(metricas.map((m) => (m === parametros['de'] ? parametros['a']! : m)))] : []
  const crudo = {
    id: `cap-${huella.slice(7, 23)}`, cliente: k.cliente, gene: gene ? `${gene.id}@${gene.version}` : null, razon: k.razon,
    entidad: gene ? entidadDe(gene, parametros) : null, parametros,
    evidencia: { vuelta: huella, antes: { metricas: [...metricas] }, despues: gene ? { metricas: despues } : {} },
    autor: k.autor, vigente_desde: k.vuelta.fecha, registrado: new Date(reloj()).toISOString(), activable: !!gene,
  }
  // Primero se valida y después se escribe: una corrección que no sirve no deja una vuelta suelta en la historia.
  const r = revisaCapsula(crudo, genes, dominio)
  if (!r.ok) throw new CorreccionInvalida(r.errores.map((e) => `${e.ruta}: ${e.mensaje}`).join(' · '))
  // La cápsula tiene que cambiar la vuelta que corrige. Si la persona nombró la métrica, el agente hizo lo que pidió con
  // nombre: ninguna cápsula lo arregla. El Supervisor lo vuelve a comprobar en la sombra; aquí se dice claro y antes.
  const prueba = gene ? aplicaCapsula(plan.data, k.vuelta.instruccion, r.valor, gene, cat) : null
  if (prueba && !prueba.dispara) throw new CorreccionInvalida(`esta corrección no cambiaría la vuelta que corriges: ${prueba.motivo}`)
  const vuelta = await libro.agregaVuelta({ ...k.vuelta, aplicada: false })
  return { vuelta, capsula: r.valor }
}
