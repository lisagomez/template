/**
 * La capa vigente de un cliente en el Estudio (spec 022, fase 3): lo que se le aplica a cada plan del modelo por el
 * gancho `ajustaPlan` del agente. Nunca toca el prompt.
 *
 *   orden fijo   primero los genes del paquete y después las cápsulas del cliente, en el orden en que se activaron:
 *                lo del cliente va al final y es lo que queda
 *   conflicto    un gene del paquete que contradice una cápsula vigente del cliente no se le aplica a ese cliente:
 *                gana la del cliente en su capa (caso límite de la spec) y el conflicto queda en su libro, una vez
 *   contradecir  dos sustituciones se contradicen si van en sentido contrario (a→b y b→a) o si salen de la misma
 *                métrica hacia otra distinta (a→b y a→c). Las dos formas las ven esta capa, el activador y, desde la
 *                versión 2 de `reglas/evolucion.json`, el chequeo `sin_conflicto` del Supervisor
 *   firma        solo se aplica lo que tiene su gene firmado; lo demás se salta y la nota lo dice
 *
 * Un «gene del paquete» es aquí un gene con sus parámetros fijos, que el paquete aplica a todos sus clientes. Hoy no
 * hay ninguno: llegan con la regla de tres (fase 5), que decide dónde se declaran. Esta capa ya sabe cederle el paso
 * al cliente.
 */
import type { AjustePlan } from '../../agente/agente.js'
import type { Plan } from '../../agente/plan.js'
import type { Catalogo } from '../../catalogo.js'
import type { Capsula, Evento, Gene } from '../nucleo/esquemas.js'
import { activas, versionCapa, type LibroCapa } from '../nucleo/libro.js'
import { entidadDe, firmado } from '../nucleo/revisa.js'
import { aplicaCapsula } from './aplica.js'

/** Un gene que el paquete aplica a todos sus clientes, con sus parámetros fijos. */
export interface GenePaquete { readonly gene: string; readonly parametros: Readonly<Record<string, string>> }

export interface Conflicto { readonly capsula: string; readonly gene: string; readonly entidadCliente: string; readonly entidadPaquete: string }

export interface OpcionesCapa {
  readonly genes: ReadonlyMap<string, Gene>
  readonly cat: Catalogo
  readonly paquete?: readonly GenePaquete[]
}

export interface CapaEstudio {
  /** La versión de la capa: cuántas activaciones y reversiones lleva su libro. */
  readonly version: number
  readonly cliente: readonly Capsula[]
  /** Los genes del paquete que SÍ se le aplican a este cliente: sin los que pierden contra una cápsula suya. */
  readonly paquete: readonly GenePaquete[]
  readonly conflictos: readonly Conflicto[]
  ajusta(plan: Plan, instruccion: string): AjustePlan
}

export const ACTOR_CAPA = 'capa-evolucion'

type Sustitucion = Pick<Capsula, 'parametros'>

export type FormaContradiccion = 'sentido_contrario' | 'mismo_origen'

/** Cómo se contradicen dos sustituciones de métrica (arriba), o `null`. Sin `de` y `a`, no se comparan. */
export function contradiccion(x: Sustitucion, y: Sustitucion): FormaContradiccion | null {
  const [dx, ax, dy, ay] = [x.parametros['de'], x.parametros['a'], y.parametros['de'], y.parametros['a']]
  if (!dx || !ax || !dy || !ay) return null
  if (dx === ay && ax === dy) return 'sentido_contrario'
  return dx === dy && ax !== ay ? 'mismo_origen' : null
}

export const contradice = (x: Sustitucion, y: Sustitucion): boolean => contradiccion(x, y) !== null

interface Pieza { readonly nombre: string; readonly gene: string | null; readonly parametros: Readonly<Record<string, string>> }

function ajustaCon(piezas: readonly Pieza[], o: OpcionesCapa, plan: Plan, instruccion: string): AjustePlan {
  let actual = plan
  const notas: string[] = []
  for (const p of piezas) {
    const gene = p.gene ? o.genes.get(p.gene) : undefined
    if (!gene || !firmado(gene)) { notas.push(`${p.nombre}: su gene ${p.gene ?? '—'} no está firmado en el paquete; no se aplica`); continue }
    const r = aplicaCapsula(actual, instruccion, p, gene, o.cat)
    if (!r.dispara) continue
    actual = r.plan
    notas.push(`${p.nombre}: ${r.antes.join(', ')} → ${r.despues.join(', ')}`)
  }
  return { plan: actual, notas }
}

/** La capa a partir del libro ya leído. Pura: no escribe nada. */
export function capaEstudio(eventos: readonly Evento[], o: OpcionesCapa): CapaEstudio {
  const cliente = activas(eventos)
  const conflictos: Conflicto[] = []
  const paquete = (o.paquete ?? []).filter((g) => {
    const pierde = cliente.filter((c) => contradice(c, g))
    const gene = o.genes.get(g.gene)
    for (const c of pierde) conflictos.push({ capsula: c.id, gene: g.gene, entidadCliente: c.entidad ?? '', entidadPaquete: gene ? entidadDe(gene, g.parametros) : '?' })
    return pierde.length === 0
  })
  const piezas: Pieza[] = [
    ...paquete.map((g) => ({ nombre: `gene del paquete ${g.gene}`, gene: g.gene, parametros: g.parametros })),
    ...cliente.map((c) => ({ nombre: `cápsula ${c.id}`, gene: c.gene, parametros: c.parametros })),
  ]
  return { version: versionCapa(eventos), cliente, paquete, conflictos, ajusta: (plan, instruccion) => ajustaCon(piezas, o, plan, instruccion) }
}

/** Lee el libro, arma la capa y asienta los conflictos nuevos, uno por cápsula y gene del paquete. */
export async function capaVigente(libro: LibroCapa, o: OpcionesCapa & { readonly reloj?: () => number }): Promise<CapaEstudio> {
  const eventos = await libro.eventos()
  const capa = capaEstudio(eventos, o)
  const asentados = new Set(eventos.filter((e) => e.tipo === 'conflicto').map((e) => `${e.capsula}|${String(e.datos['gene'])}`))
  const ahora = new Date((o.reloj ?? Date.now)()).toISOString()
  for (const k of capa.conflictos) {
    if (asentados.has(`${k.capsula}|${k.gene}`)) continue
    await libro.agregaEvento({
      tipo: 'conflicto', capsula: k.capsula, actor: ACTOR_CAPA, vigente_desde: ahora, registrado: ahora,
      datos: { gene: k.gene, entidad_paquete: k.entidadPaquete, entidad_cliente: k.entidadCliente, gana: k.capsula, motivo: 'el gene del paquete contradice una cápsula vigente del cliente: gana la del cliente en su capa' },
    })
  }
  return capa
}
