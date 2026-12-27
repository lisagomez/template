/**
 * El trío de la evolución en un solo proceso (spec 022): Orquestador con el departamento `evolucion`, Ejecutor con el
 * motor determinista y Supervisor con los chequeos de `reglas/evolucion.json`. Para las pruebas y para el lienzo del
 * laboratorio. Es lo ÚNICO de `./evolucion` que carga el trío en tiempo de ejecución; el índice no lo exporta.
 *
 * Aprobar sigue siendo de una persona, sobre la huella exacta, y aprobar no es activar (fase 3). `asienta` lleva al
 * libro del cliente lo que decidió el Supervisor (RF-3), para que el libro no dependa de la memoria del trío.
 */
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AlmacenMemoria, creaEjecutor, creaOrquestador, creaSupervisor, LibroDeGasto, validaReglas,
  type Orquestador, type PuertoEjecutor, type PuertoSupervisor, type ReglasDepartamento, type Topes as TopesGasto,
} from '../../../../trio/dist/index.js'
import type { Capsula, Dominio, Gene } from '../nucleo/esquemas.js'
import type { LibroCapa } from '../nucleo/libro.js'
import { sha256 } from '../nucleo/revisa.js'
import { CHEQUEOS, creaChequeos, EXIGIDAS, type ReferenciaEvolucion } from './chequeos.js'
import { DEPARTAMENTO, departamentoEvolucion, inquilinoDe } from './departamento.js'
import { motorEvolucion } from './motor.js'

export const RUTA_REGLAS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'reglas', 'evolucion.json')
/** El motor no llama a ningún modelo: el tope de gasto es un cerrojo, no un presupuesto. */
const TOPES_GASTO: TopesGasto = { porTareaUsd: 0.01, porInquilinoUsd: 0.01, totalUsd: 0.01, ventana: { ms: 3_600_000, usd: 0.01 }, supuestoSinDatoUsd: 0 }

export function cargaReglasEvolucion(ruta = RUTA_REGLAS): ReglasDepartamento {
  const texto = readFileSync(ruta, 'utf8')
  return validaReglas(JSON.parse(texto), { chequeos: new Set(CHEQUEOS), exigidas: { [DEPARTAMENTO]: [...EXIGIDAS] } }, sha256(texto))
}

export interface OpcionesTrioEvolucion {
  /** Carpeta de trabajo: volumen, gasto y datos del ejecutor. */
  readonly raiz: string
  readonly genes: ReadonlyMap<string, Gene>
  readonly dominio: Dominio
  /** Los clientes que este trío atiende; el inquilino de cada uno sale de `inquilinoDe`. */
  readonly clientes: readonly string[]
  readonly libroDe: (cliente: string) => LibroCapa
  /** Lo que el Supervisor lee de cada cliente, además de su libro, los genes y el dominio. */
  readonly referenciaDe: (cliente: string) => Omit<ReferenciaEvolucion, 'libro' | 'genes' | 'dominio'>
  readonly estrategiaDe?: (cliente: string) => unknown
  readonly reglas?: ReglasDepartamento
  readonly reloj?: () => number
  readonly dormir?: (ms: number) => Promise<void>
}

export interface TrioEvolucion {
  readonly orq: Orquestador
  readonly volumen: string
  /** Propone una cápsula: abre la solicitud en el inquilino de su cliente. */
  propone(c: Capsula): ReturnType<Orquestador['pide']>
  /** Lleva al libro lo que decidió el Supervisor sobre la tarea de una cápsula. Devuelve el tipo de evento, o null. */
  asienta(c: Capsula, taskId: string): Promise<'rechazo' | 'escalada' | null>
}

export function armaTrioEvolucion(o: OpcionesTrioEvolucion): TrioEvolucion {
  const volumen = join(o.raiz, 'volumen')
  mkdirSync(volumen, { recursive: true })
  const porInquilino = new Map(o.clientes.map((c) => [inquilinoDe(c), c]))
  const ejecutor = creaEjecutor({ motor: motorEvolucion(), volumen, datos: join(o.raiz, 'ejecutor'), libro: new LibroDeGasto(join(o.raiz, 'gasto.jsonl')), topes: TOPES_GASTO, departamentos: [DEPARTAMENTO], ...(o.dormir ? { dormir: o.dormir } : {}) })
  const referencia = (inquilino: string | null): ReferenciaEvolucion | null => {
    const cliente = inquilino ? porInquilino.get(inquilino) : undefined
    return cliente ? { ...o.referenciaDe(cliente), libro: o.libroDe(cliente), genes: o.genes, dominio: o.dominio } : null
  }
  const supervisor = creaSupervisor({ reglas: new Map([[DEPARTAMENTO, o.reglas ?? cargaReglasEvolucion()]]), chequeos: creaChequeos(), volumen, referencia })
  const puertoE: PuertoEjecutor = { async encarga(t) { ejecutor.encola(t) }, async estado(i, t, n) { return ejecutor.estado(i, t, n) } }
  const puertoS: PuertoSupervisor = { async juzga(_i, r) { return supervisor.juzga(r) }, async huella(_i, w) { return supervisor.huella(w) } }
  const departamento = departamentoEvolucion({ libroDe: o.libroDe, genes: o.genes, dominio: o.dominio, ...(o.estrategiaDe ? { estrategiaDe: o.estrategiaDe } : {}), ...(o.reloj ? { reloj: o.reloj } : {}) })
  const orq = creaOrquestador({ almacen: new AlmacenMemoria(), ejecutor: puertoE, supervisor: puertoS, departamentos: [departamento], pausaMs: 20, ...(o.dormir ? { dormir: o.dormir } : {}), ...(o.reloj ? { reloj: o.reloj } : {}) })
  return {
    orq, volumen,
    propone: (c) => orq.pide(inquilinoDe(c.cliente), DEPARTAMENTO, { capsula: c }),
    async asienta(c, taskId) {
      const f = await orq.lee(inquilinoDe(c.cliente), taskId)
      if (!f || (f.estado !== 'rechazada' && f.estado !== 'escalada')) return null
      const tipo = f.veredicto?.hallazgos.some((h) => h.escalar) ? 'escalada' : 'rechazo'
      const libro = o.libroDe(c.cliente)
      if ((await libro.eventos()).some((e) => e.capsula === c.id && e.tipo === tipo && e.datos['tarea'] === taskId)) return tipo
      const hallazgos = (f.veredicto?.hallazgos ?? []).map((h) => `${h.regla}: ${h.evidencia}`)
      await libro.agregaEvento({ tipo, capsula: c.id, actor: 'supervisor-evolucion', vigente_desde: c.vigente_desde, registrado: new Date((o.reloj ?? Date.now)()).toISOString(), datos: { tarea: taskId, motivo: f.motivo ?? '', hallazgos, reglas: f.veredicto?.reglas_huella ?? null } })
      return tipo
    },
  }
}
