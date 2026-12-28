/**
 * La puerta de Hermes (spec 022, RF-12): una vertical de Hermes propone una cápsula candidata por A2A, y la cápsula pasa
 * por las MISMAS reglas que la corrección de una persona: el mismo `avanza` del departamento `evolucion`, el mismo
 * Supervisor, y el libro de la capa asienta lo que decidió, como en la app. Aprobar y activar siguen siendo de una
 * persona, fuera de esta puerta.
 *
 *   la vertical    sale de la credencial firmada: el token abre el servicio `evolucion-hermes-<vertical>` y ningún otro
 *   el inquilino   sale de la credencial (RF-29 de la 031), nunca de la petición
 *   el autor       la cápsula lleva `hermes-<vertical>`: una vertical no propone en nombre de una persona
 *   lo que abre    solo `pide`, solo al departamento `evolucion`. Ni responder la pregunta de una recurrencia (RF-11 la
 *                  manda a una persona), ni aprobar, ni decidir; y solo ve las solicitudes que abrió por esta puerta
 *   el tope        2 candidatas por vertical, cliente y día, dentro de las 20 del cliente: una vertical no agota el
 *                  tope de las personas
 *
 * Nada aquí escribe hacia Hermes: la puerta no importa `fs`, no abre conexiones de salida y no guarda a dónde responder.
 * Lo que se escribe es lo del departamento, en la capa del cliente. Su autoaprendizaje está apagado (CDC del
 * 2026-12-21): lo que una vertical aprenda entra por aquí como candidata, o no entra.
 *
 * Es LOCAL, como el servicio del trío: escucha en 127.0.0.1, y exponerlo es gate humano con C3 y C4.
 */
import type { KeyObject } from 'node:crypto'
import { creaServicioA2A, deSolicitud, emiteToken, type ManejadorA2A, type PeticionA2A, type RespuestaA2A } from '../../../../trio/dist/a2a/index.js'
import { ContratoInvalido } from '../../../../trio/dist/index.js'
import { esquemaCapsula, type Evento } from '../nucleo/esquemas.js'
import type { LibroCapa } from '../nucleo/libro.js'
import { DEPARTAMENTO, inquilinoDe } from './departamento.js'
import type { TrioEvolucion } from './laboratorio.js'

export const RE_VERTICAL = /^[a-z][a-z0-9-]{1,30}$/
/** Candidatas por vertical, cliente y día. */
export const TOPE_VERTICAL = 2
export const autorDeVertical = (vertical: string): string => `hermes-${vertical}`
export const servicioDeVertical = (vertical: string): string => `evolucion-hermes-${vertical}`
export const SKILLS_HERMES = [
  { id: 'pide', nombre: 'Proponer una cápsula', descripcion: 'Una vertical de Hermes propone una cápsula candidata a la evolución del cliente. Pasa las mismas reglas que la corrección de una persona. No aprueba ni activa.' },
] as const

const AJENO = 'tarea o recurso no encontrado'

/** Lo que la vertical ya metió hoy al libro: sus propuestas y sus recurrencias escaladas. */
const deLaVerticalHoy = (eventos: readonly Evento[], autor: string, dia: string): number =>
  eventos.filter((e) => e.registrado.slice(0, 10) === dia && ((e.tipo === 'propuesta' && e.actor === autor) || (e.tipo === 'escalada' && e.datos['autor'] === autor))).length

export interface OpcionesPuertaHermes {
  readonly trio: TrioEvolucion
  readonly vertical: string
  readonly libroDe: (cliente: string) => LibroCapa
  readonly topeDiario?: number
  readonly reloj?: () => number
}

export function puertaHermes(o: OpcionesPuertaHermes): ManejadorA2A {
  if (!RE_VERTICAL.test(o.vertical)) throw new Error(`vertical inválida: ${o.vertical}`)
  const autor = autorDeVertical(o.vertical)
  const tope = o.topeDiario ?? TOPE_VERTICAL
  const reloj = o.reloj ?? Date.now
  const { orq } = o.trio
  /** Las solicitudes que abrió esta puerta: lo demás, aunque sea del mismo inquilino, no existe para la vertical. */
  const suyas = new Set<string>()
  const clave = (inquilino: string, id: string) => `${inquilino}/${id}`

  async function pide(p: PeticionA2A): Promise<RespuestaA2A> {
    if (p.datos['departamento'] !== DEPARTAMENTO) throw new ContratoInvalido(`una vertical de Hermes solo propone al departamento ${DEPARTAMENTO}`)
    const crudo = ((p.datos['entrada'] ?? {}) as Record<string, unknown>)['capsula']
    if ((crudo as { autor?: unknown } | undefined)?.autor !== autor) throw new ContratoInvalido(`la cápsula de la vertical ${o.vertical} lleva autor ${autor}: una vertical no propone en nombre de una persona`)
    const c = esquemaCapsula.safeParse(crudo)
    if (c.success && inquilinoDe(c.data.cliente) === p.inquilino) {
      const n = deLaVerticalHoy(await o.libroDe(c.data.cliente).eventos(), autor, new Date(reloj()).toISOString().slice(0, 10))
      if (n >= tope) throw new ContratoInvalido(`tope de ${tope} candidatas por día para la vertical ${o.vertical}: no se anota`)
    }
    suyas.add(clave(p.inquilino, p.taskId))
    const v = await orq.pide(p.inquilino, DEPARTAMENTO, { capsula: crudo }, p.taskId)
    const taskId = v.tareas[0]?.task_id
    // Como la app: el motor es determinista y el juicio tarda milisegundos. El libro asienta lo que decidió el Supervisor.
    if (taskId && c.success) { await orq.quietas(); await o.trio.asienta(c.data, taskId) }
    return deSolicitud((await orq.vista(p.inquilino, p.taskId)) ?? v)
  }

  return {
    async atiende(p: PeticionA2A): Promise<RespuestaA2A> {
      if (p.skill !== 'pide') throw new ContratoInvalido(AJENO)
      return pide(p)
    },
    async vista(inquilino, id) {
      if (!suyas.has(clave(inquilino, id))) return null
      const v = await orq.vista(inquilino, id)
      return v ? deSolicitud(v) : null
    },
  }
}

export interface OpcionesServicioHermes extends OpcionesPuertaHermes {
  readonly base: string
  readonly secretoTokens: string
  readonly llaveFirma: KeyObject
  readonly kid: string
}

/** El servicio A2A de una vertical, con su Agent Card firmada. */
export function servicioHermes(o: OpcionesServicioHermes): ReturnType<typeof creaServicioA2A> {
  return creaServicioA2A({
    nombre: servicioDeVertical(o.vertical), descripcion: `La vertical ${o.vertical} de Hermes propone cápsulas candidatas a la evolución. No aprueba ni activa.`,
    base: o.base, skills: SKILLS_HERMES, manejador: puertaHermes(o), secretoTokens: o.secretoTokens, llaveFirma: o.llaveFirma, kid: o.kid,
    ...(o.reloj ? { reloj: o.reloj } : {}),
  })
}

/** La credencial de una vertical: su servicio, el inquilino de su cliente, solo `pide`, y nunca de persona. */
export const credencialVertical = (secreto: string, o: { readonly vertical: string; readonly cliente: string; readonly exp: number }): string =>
  emiteToken(secreto, { tenant: inquilinoDe(o.cliente), servicio: servicioDeVertical(o.vertical), skills: ['pide'], exp: o.exp })
