/**
 * La regla de tres en el trío del laboratorio, en un solo proceso (spec 022, RF-8): Orquestador con el departamento
 * `evolucion-paquete`, Ejecutor con su motor determinista y Supervisor con `reglas/evolucion-paquete.json`. Carga el
 * trío en tiempo de ejecución, como `laboratorio.ts`; el índice no lo exporta.
 *
 * Aprobar sigue siendo de una persona, sobre la huella exacta. `guardaAprobada` sigue el patrón de `copiaAprobada`: con
 * la aprobación vigente, escribe en `genes/paquete/` la DECLARACIÓN, para que entre por PR. No lleva las evidencias,
 * que se quedan en el workspace del trío para la revisión del laboratorio; solo cuántos clientes la verificaron. Se
 * aplica a los clientes cuando el laboratorio la firma; hasta entonces, a nadie.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AlmacenMemoria, creaEjecutor, creaOrquestador, creaSupervisor, LibroDeGasto, validaReglas,
  type Orquestador, type PuertoEjecutor, type PuertoSupervisor, type ReglasDepartamento, type Topes as TopesGasto,
} from '../../../../trio/dist/index.js'
import type { Gene } from '../nucleo/esquemas.js'
import { esquemaPropuesta } from '../nucleo/paquete.js'
import { sha256 } from '../nucleo/revisa.js'
import { ARCHIVO_PROPUESTA, DEPARTAMENTO_PAQUETE, departamentoPaquete, INQUILINO_LABORATORIO, motorPaquete, type FuentesPaquete } from './paquete.js'
import { CHEQUEOS_PAQUETE, creaChequeosPaquete, EXIGIDAS_PAQUETE, type ReferenciaPaquete } from './paquete-chequeos.js'

export const RUTA_REGLAS_PAQUETE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'reglas', 'evolucion-paquete.json')
/** El motor no llama a ningún modelo: el tope de gasto es un cerrojo, no un presupuesto. */
const TOPES_GASTO: TopesGasto = { porTareaUsd: 0.01, porInquilinoUsd: 0.01, totalUsd: 0.01, ventana: { ms: 3_600_000, usd: 0.01 }, supuestoSinDatoUsd: 0 }

export function cargaReglasPaquete(ruta = RUTA_REGLAS_PAQUETE): ReglasDepartamento {
  const texto = readFileSync(ruta, 'utf8')
  return validaReglas(JSON.parse(texto), { chequeos: new Set(CHEQUEOS_PAQUETE), exigidas: { [DEPARTAMENTO_PAQUETE]: [...EXIGIDAS_PAQUETE] } }, sha256(texto))
}

export interface OpcionesTrioPaquete {
  readonly raiz: string
  readonly fuentes: FuentesPaquete
  readonly genes: ReadonlyMap<string, Gene>
  readonly referencia: Omit<ReferenciaPaquete, 'fuentes' | 'genes'>
  readonly reglas?: ReglasDepartamento
  readonly dormir?: (ms: number) => Promise<void>
}

export interface TrioPaquete {
  readonly orq: Orquestador
  readonly volumen: string
  /** Abre la solicitud de la regla de tres para una clave. */
  propone(clave: string): ReturnType<Orquestador['pide']>
}

export function armaTrioPaquete(o: OpcionesTrioPaquete): TrioPaquete {
  const volumen = join(o.raiz, 'volumen')
  mkdirSync(volumen, { recursive: true })
  const ejecutor = creaEjecutor({ motor: motorPaquete(), volumen, datos: join(o.raiz, 'ejecutor'), libro: new LibroDeGasto(join(o.raiz, 'gasto.jsonl')), topes: TOPES_GASTO, departamentos: [DEPARTAMENTO_PAQUETE], ...(o.dormir ? { dormir: o.dormir } : {}) })
  const referencia = (inquilino: string | null): ReferenciaPaquete | null => (inquilino === INQUILINO_LABORATORIO ? { ...o.referencia, fuentes: o.fuentes, genes: o.genes } : null)
  const supervisor = creaSupervisor({ reglas: new Map([[DEPARTAMENTO_PAQUETE, o.reglas ?? cargaReglasPaquete()]]), chequeos: creaChequeosPaquete(), volumen, referencia })
  const puertoE: PuertoEjecutor = { async encarga(t) { ejecutor.encola(t) }, async estado(i, t, n) { return ejecutor.estado(i, t, n) } }
  const puertoS: PuertoSupervisor = { async juzga(_i, r) { return supervisor.juzga(r) }, async huella(_i, w) { return supervisor.huella(w) } }
  const orq = creaOrquestador({ almacen: new AlmacenMemoria(), ejecutor: puertoE, supervisor: puertoS, departamentos: [departamentoPaquete(o.fuentes)], pausaMs: 20, ...(o.dormir ? { dormir: o.dormir } : {}) })
  return { orq, volumen, propone: (clave) => orq.pide(INQUILINO_LABORATORIO, DEPARTAMENTO_PAQUETE, { clave }) }
}

/**
 * Copia a `destino` la propuesta que una persona aprobó. Sin aprobación vigente no copia nada y dice por qué: si cambió
 * un byte después de aprobarla, la aprobación ya no vale (RF-17).
 */
export async function guardaAprobada(t: Pick<TrioPaquete, 'orq' | 'volumen'>, destino: string, taskId: string): Promise<{ ok: true; ruta: string } | { ok: false; motivo: string }> {
  const vigencia = await t.orq.vigencia(INQUILINO_LABORATORIO, taskId)
  if (vigencia !== 'vigente') return { ok: false, motivo: `aprobación ${vigencia}: no se copia` }
  const fila = await t.orq.lee(INQUILINO_LABORATORIO, taskId)
  if (!fila?.resultado) return { ok: false, motivo: 'la tarea no dejó resultado' }
  const p = esquemaPropuesta.parse(JSON.parse(readFileSync(join(t.volumen, fila.resultado.worktree, ARCHIVO_PROPUESTA), 'utf8')))
  mkdirSync(destino, { recursive: true })
  const ruta = join(destino, `${p.gene.replace('@', '.v')}.${p.clave.slice(7, 19)}.json`)
  const declaracion = { clave: p.clave, gene: p.gene, razon: p.razon, entidad: p.entidad, aplicaciones: p.aplicaciones, clientes: p.evidencias.length, aprobada: { tarea: taskId, huella: `sha256:${fila.huella}` }, firma: null }
  writeFileSync(ruta, `${JSON.stringify(declaracion, null, 2)}\n`)
  return { ok: true, ruta }
}
